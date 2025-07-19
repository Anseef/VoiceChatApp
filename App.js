import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  BackHandler,
  ActivityIndicator,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system';

// Mock data for contacts
const CONTACTS = [
  { id: '1', name: 'Alice' },
  { id: '2', name: 'Bob' },
  { id: '3', name: 'Charlie' },
];

// A simple map to simulate conversations for each contact
const conversations = {
  Alice: [],
  Bob: [],
  Charlie: [],
};


// ---------------------------------------------------
// Custom Hook: useVoiceRecognition (Expo Version with Gemini API)
// ---------------------------------------------------
const useVoiceRecognition = () => {
  const [status, setStatus] = useState('idle'); // 'idle', 'listening', 'processing'
  const [recognizedText, setRecognizedText] = useState('');
  const [error, setError] = useState('');
  const recognition = useRef(null);
  const isOperationInProgress = useRef(false); // Lock to prevent race conditions

  useEffect(() => {
    (async () => {
      await Audio.requestPermissionsAsync();
    })();
    return () => {
      if (recognition.current) {
        recognition.current.stopAndUnloadAsync();
      }
    };
  }, []);

  const startListening = async () => {
    // Check if a full record-to-transcribe operation is already running
    if (isOperationInProgress.current) {
      console.log('Operation in progress. Skipping start request.');
      return;
    }

    try {
      isOperationInProgress.current = true; // Acquire lock for the entire operation
      setStatus('listening');
      setRecognizedText('');
      setError('');

      await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recognition.current = recording;
      console.log('Recording started...');

      // Automatically stop recording after 4 seconds and transcribe
      setTimeout(() => {
        stopAndTranscribe();
      }, 4000);

    } catch (e) {
      console.error('Failed to start recording', e);
      setError('Failed to start recording.');
      setStatus('idle');
      isOperationInProgress.current = false; // Release lock if starting fails
    }
  };

  const stopAndTranscribe = async () => {
    if (!recognition.current) {
        // If there's no recording, ensure the lock is released and exit.
        isOperationInProgress.current = false;
        return;
    }
    
    setStatus('processing');
    console.log('Stopping recording and starting transcription...');
    try {
      await recognition.current.stopAndUnloadAsync();
      const uri = recognition.current.getURI();
      recognition.current = null;

      if (!uri) {
        throw new Error("Audio URI not found.");
      }
      
      const base64Audio = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
      
      const payload = {
        contents: [{
          parts: [
            { text: "Transcribe this user's voice command from the audio. The command is likely for a chat application." },
            { inlineData: { mimeType: 'audio/mp4', data: base64Audio } },
          ],
        }],
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error(`API call failed: ${response.status}`);

      const result = await response.json();
      
      if (result.candidates && result.candidates[0]?.content?.parts[0]?.text) {
        const text = result.candidates[0].content.parts[0].text;
        console.log('Transcription result:', text);
        setRecognizedText(text.trim());
      } else {
        // This case handles successful API calls that return no transcription
        console.log('API returned no transcription.');
        setRecognizedText(''); // Ensure text is cleared
      }
    } catch (e) {
      console.error('Error during transcription:', e);
      setError('Sorry, I could not understand. Please try again.');
      Speech.speak('Sorry, I could not understand. Please try again.');
    } finally {
      setStatus('idle');
      isOperationInProgress.current = false; // Release the lock at the end of the entire operation
    }
  };

  return { status, recognizedText, error, startListening, setRecognizedText };
};


// ---------------------------------------------------
// Screen: ContactsScreen
// ---------------------------------------------------
const ContactsScreen = ({ navigation }) => {
  const { status, recognizedText, startListening, setRecognizedText } = useVoiceRecognition();

  useEffect(() => {
    const speakInstructions = () => {
      const message = "Welcome. Say a command like, 'Chat with Alice'. Or say 'exit app' to close.";
      Speech.speak(message, { language: 'en-US', onDone: startListening });
    };
    
    const unsubscribe = navigation.addListener('focus', () => {
        speakInstructions();
    });

    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    if (recognizedText) {
      const lowerCaseText = recognizedText.toLowerCase();

      if (lowerCaseText.includes('exit app')) {
        Speech.speak("Goodbye!");
        BackHandler.exitApp();
        return;
      }
      
      const match = lowerCaseText.match(/chat with (\w+)/);
      if (match && match[1]) {
        const contactName = match[1];
        const contact = CONTACTS.find(c => c.name.toLowerCase() === contactName.toLowerCase());
        
        if (contact) {
          Speech.speak(`Opening chat with ${contact.name}`);
          setRecognizedText('');
          navigation.navigate('Chat', { contactName: contact.name });
        } else {
          Speech.speak(`Sorry, I could not find a contact named ${contactName}. Please say a name again.`, { onDone: startListening });
          setRecognizedText('');
        }
      } else {
        Speech.speak("Sorry, I didn't understand. Please say 'chat with' and then a name.", { onDone: startListening });
        setRecognizedText('');
      }
    }
  }, [recognizedText, navigation]);

  const getInstructionText = () => {
    switch (status) {
      case 'listening': return '🎤 Listening...';
      case 'processing': return '🤔 Processing...';
      default: return 'Say a command to begin.';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Contacts</Text>
      <View style={styles.statusContainer}>
        <Text style={styles.instruction}>{getInstructionText()}</Text>
        {status === 'processing' && <ActivityIndicator size="large" color="#6200ee" />}
      </View>
      <FlatList
        data={CONTACTS}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.contactItem}>
            <Text style={styles.contactName}>{item.name}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};


// ---------------------------------------------------
// Screen: ChatScreen
// ---------------------------------------------------
const ChatScreen = ({ route, navigation }) => {
  const { contactName } = route.params;
  const [messages, setMessages] = useState(conversations[contactName]);
  const { status, recognizedText, startListening, setRecognizedText } = useVoiceRecognition();
  
  useEffect(() => {
    const onFocus = () => {
        const message = `Chat with ${contactName}. Say your message, or say 'go back'.`;
        Speech.speak(message, { onDone: startListening });
    };
    const unsubscribe = navigation.addListener('focus', onFocus);
    return unsubscribe;
  }, [navigation, contactName]);

  useEffect(() => {
    if (recognizedText) {
      const lowerCaseText = recognizedText.toLowerCase();
      if (lowerCaseText.includes('go back')) {
        Speech.speak("Going back to contacts.");
        setRecognizedText('');
        navigation.goBack();
        return;
      }
      sendMessage(recognizedText);
      setRecognizedText('');
    }
  }, [recognizedText]);

  const sendMessage = (text) => {
    const newMessage = { id: Date.now().toString(), text, sender: 'user' };
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    conversations[contactName] = updatedMessages;

    Speech.speak(`You sent: ${text}`);

    setTimeout(() => {
      const replyText = `This is a simulated reply to your message.`;
      const replyMessage = { id: Date.now().toString(), text: replyText, sender: contactName };
      const finalMessages = [...updatedMessages, replyMessage];
      setMessages(finalMessages);
      conversations[contactName] = finalMessages;
      Speech.speak(`New message from ${contactName}: ${replyText}`, {
          onDone: startListening // Listen for the next command after the reply is spoken
      });
    }, 2500);
  };
  
  const getInstructionText = () => {
    switch (status) {
      case 'listening': return '🎤 Listening for your message...';
      case 'processing': return '🤔 Processing...';
      default: return 'Say a message or "go back"';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
       <View style={styles.statusContainer}>
        <Text style={styles.instruction}>{getInstructionText()}</Text>
        {status === 'processing' && <ActivityIndicator size="large" color="#6200ee" />}
      </View>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[ styles.messageBubble, item.sender === 'user' ? styles.userMessage : styles.contactMessage ]}>
            <Text style={styles.messageText}>{item.text}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};


// ---------------------------------------------------
// Main App Component and Navigator
// ---------------------------------------------------
const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#6200ee' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        <Stack.Screen name="Contacts" component={ContactsScreen} />
        <Stack.Screen 
          name="Chat" 
          component={ChatScreen} 
          options={({ route }) => ({ title: `Chat with ${route.params.contactName}` })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ---------------------------------------------------
// Styles
// ---------------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 20,
    textAlign: 'center',
    backgroundColor: '#fff',
  },
  statusContainer: {
    paddingVertical: 12,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  instruction: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  contactItem: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    backgroundColor: '#fff',
  },
  contactName: {
    fontSize: 18,
  },
  messageBubble: {
    padding: 15,
    borderRadius: 20,
    marginVertical: 8,
    marginHorizontal: 10,
    maxWidth: '80%',
  },
  userMessage: {
    backgroundColor: '#d1e7ff',
    alignSelf: 'flex-end',
  },
  contactMessage: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#eee'
  },
  messageText: {
    fontSize: 16,
  },
});
