import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  BackHandler,
  Platform,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';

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
// Custom Hook: useVoiceRecognition (Expo Version)
// Manages voice recognition using expo-av
// ---------------------------------------------------
const useVoiceRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [error, setError] = useState('');
  const recognition = useRef(null);

  useEffect(() => {
    // Request microphone permissions when the hook is first used
    (async () => {
      await Audio.requestPermissionsAsync();
    })();
  }, []);

  const startListening = async () => {
    if (isListening) {
      await stopListening();
    }
    
    setRecognizedText('');
    setError('');
    setIsListening(true);

    try {
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recognition.current = recording;
      
      // Note: Expo AV does not have a direct speech-to-text stream like the bare workflow library.
      // This is a simplified simulation. For a real app, you would send the recorded audio
      // file to a cloud service (like Google Speech-to-Text) for transcription.
      // For this demo, we'll "pretend" by just stopping the recording after a few seconds
      // and using a placeholder command. In a real scenario, the result from the API would set the text.
      console.log('Recording started... Speak now.');
      
      // Simulate listening for 4 seconds
      setTimeout(() => {
        stopListening();
      }, 4000);

    } catch (e) {
      console.error('Failed to start recording', e);
      setError('Failed to start recording.');
      setIsListening(false);
    }
  };

  const stopListening = async () => {
    if (!recognition.current) {
        setIsListening(false);
        return;
    }
    
    console.log('Stopping recording...');
    setIsListening(false);
    try {
      await recognition.current.stopAndUnloadAsync();
      const uri = recognition.current.getURI();
      console.log('Recording stopped and stored at', uri);
      // In a real app, you would now upload this URI to a speech-to-text service.
      // For the demo, we won't implement the transcription part.
      // The command logic will be triggered manually or via a placeholder.
    } catch (e) {
      console.error('Failed to stop recording', e);
    }
    recognition.current = null;
  };

  // This function is a placeholder for the result from a speech-to-text API
  const mockRecognizeText = (text) => {
    setRecognizedText(text);
  };

  return { isListening, recognizedText, error, startListening, stopListening, mockRecognizeText, setRecognizedText };
};


// ---------------------------------------------------
// Screen: ContactsScreen
// ---------------------------------------------------
const ContactsScreen = ({ navigation }) => {
  const { recognizedText, startListening, mockRecognizeText, setRecognizedText } = useVoiceRecognition();

  useEffect(() => {
    const speakInstructions = () => {
      const message = "Welcome. Say a contact's name to start a chat. For example, 'Chat with Alice'. Or say 'exit app' to close.";
      Speech.speak(message, { language: 'en-US' });
    };
    
    const unsubscribe = navigation.addListener('focus', () => {
        speakInstructions();
        startListening();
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
        const contactName = match[1].charAt(0).toUpperCase() + match[1].slice(1);
        const contact = CONTACTS.find(c => c.name === contactName);
        if (contact) {
          Speech.speak(`Opening chat with ${contact.name}`);
          setRecognizedText('');
          navigation.navigate('Chat', { contactName: contact.name });
        } else {
          Speech.speak(`Sorry, I could not find a contact named ${contactName}. Please try again.`);
          startListening();
        }
      }
    }
  }, [recognizedText, navigation]);
  
  // --- Manual controls for demo since live transcription isn't available in Expo Go ---
  const manualCommand = (command) => {
    mockRecognizeText(command);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Contacts</Text>
      <Text style={styles.instruction}>🎤 Speak a command or use the buttons below for this demo.</Text>
      <FlatList
        data={CONTACTS}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.contactItem} onPress={() => manualCommand(`Chat with ${item.name}`)}>
            <Text style={styles.contactName}>{item.name}</Text>
          </TouchableOpacity>
        )}
      />
      <View style={styles.demoControls}>
        <Text style={styles.demoHeader}>Demo Voice Commands</Text>
        <TouchableOpacity style={styles.demoButton} onPress={() => manualCommand('Chat with Alice')}>
            <Text style={styles.demoButtonText}>"Chat with Alice"</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.demoButton} onPress={() => manualCommand('Exit app')}>
            <Text style={styles.demoButtonText}>"Exit app"</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};


// ---------------------------------------------------
// Screen: ChatScreen
// ---------------------------------------------------
const ChatScreen = ({ route, navigation }) => {
  const { contactName } = route.params;
  const [messages, setMessages] = useState(conversations[contactName]);
  const { recognizedText, startListening, mockRecognizeText, setRecognizedText } = useVoiceRecognition();
  
  useEffect(() => {
    const onFocus = () => {
        const message = `Chat with ${contactName}. Say your message, or say 'go back' to return to contacts.`;
        Speech.speak(message);
        startListening();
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
      Speech.speak(`New message from ${contactName}: ${replyText}`);
      startListening(); // Listen for the next command
    }, 2500);
  };
  
  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[ styles.messageBubble, item.sender === 'user' ? styles.userMessage : styles.contactMessage ]}>
            <Text style={styles.messageText}>{item.text}</Text>
          </View>
        )}
      />
      <View style={styles.demoControls}>
        <Text style={styles.demoHeader}>Demo Voice Commands</Text>
        <TouchableOpacity style={styles.demoButton} onPress={() => mockRecognizeText('Hello, how are you?')}>
            <Text style={styles.demoButtonText}>"Hello, how are you?"</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.demoButton} onPress={() => mockRecognizeText('Go back')}>
            <Text style={styles.demoButtonText}>"Go back"</Text>
        </TouchableOpacity>
      </View>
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
  instruction: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    padding: 10,
    backgroundColor: '#e0e0e0',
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
  demoControls: {
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderTopWidth: 1,
    borderColor: '#ddd',
  },
  demoHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  demoButton: {
    backgroundColor: '#6200ee',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  demoButtonText: {
    color: '#fff',
    fontSize: 16,
  },
});
