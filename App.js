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
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system';

// --- Mock Data ---
const CONTACTS = [
  { id: '1', name: 'Angel', lastMessage: 'Please help me find a good monitor for t...', time: '02:11', unread: 2, image: 'https://placehold.co/100x100/E6E6E6/000?text=A' },
  { id: '2', name: 'Zaire', lastMessage: 'Gacor pisan kang', time: '02:11', unread: 0, image: 'https://placehold.co/100x100/E6E6E6/000?text=Z' },
  { id: '3', name: 'Kelas', lastMessage: 'Bima : No one can come today?', time: '02:11', unread: 2, image: 'https://placehold.co/100x100/E6E6E6/000?text=K' },
  { id: '4', name: 'Amal', lastMessage: "You're now an admin", time: '02:11', unread: 0, image: 'https://placehold.co/100x100/E6E6E6/000?text=J' },
  { id: '5', name: 'Jaylon', lastMessage: 'Buy back 10k gallons, top up credit, b...', time: '02:11', unread: 0, image: 'https://placehold.co/100x100/E6E6E6/000?text=J' },
];

const conversations = {
  'Angel': [{id: 'ac1', text: 'Please help me find a good monitor for t...', sender: 'Angel'}],
  'Zaire': [{id: 'zd1', text: 'Gacor pisan kang', sender: 'Zaire'}],
  'Kelas': [{id: 'km1', text: 'Bima : No one can come today?', sender: 'Kelas'}],
};

const getCurrentTimeInfo = () => new Date().toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true });

// ---------------------------------------------------
// Custom Hook: useVoiceRecognition
// ---------------------------------------------------
const useVoiceRecognition = () => {
  const [status, setStatus] = useState('idle');
  const [recognizedText, setRecognizedText] = useState('');
  const [error, setError] = useState('');
  const recognition = useRef(null);
  const isOperationInProgress = useRef(false);

  useEffect(() => {
    Audio.requestPermissionsAsync();
    return () => {
      if (recognition.current) {
        recognition.current.stopAndUnloadAsync();
      }
    };
  }, []);

  const startListening = async () => {
    if (isOperationInProgress.current) return;
    try {
      isOperationInProgress.current = true;
      setStatus('listening');
      setRecognizedText('');
      setError('');
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recognition.current = recording;
      setTimeout(() => stopAndTranscribe(), 4000);
    } catch (e) {
      console.error('Failed to start recording', e);
      setError('Failed to start recording.');
      setStatus('idle');
      isOperationInProgress.current = false;
    }
  };

  const stopAndTranscribe = async () => {
    if (!recognition.current) {
      isOperationInProgress.current = false;
      return;
    }
    setStatus('processing');
    try {
      await recognition.current.stopAndUnloadAsync();
      const uri = recognition.current.getURI();
      recognition.current = null;
      if (!uri) throw new Error("Audio URI not found.");
      
      const base64Audio = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) throw new Error("API key is missing. Set EXPO_PUBLIC_GEMINI_API_KEY in .env");
      
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
      const payload = {
        contents: [{ parts: [{ text: "Transcribe this user's voice command for a chat app. It could be a message, a contact name, or a command like 'what time is it', 'exit chat', 'exit app', 'go to profile', 'log out', or 'add chat'." }, { inlineData: { mimeType: 'audio/mp4', data: base64Audio } }] }],
      };
      const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!response.ok) throw new Error(`API call failed: ${response.status}`);
      
      const result = await response.json();
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
      setRecognizedText(text?.trim() || '');
    } catch (e) {
      console.error('Error during transcription:', e.message);
      setError('Sorry, I could not understand. Please try again.');
    } finally {
      setStatus('idle');
      isOperationInProgress.current = false;
    }
  };

  return { status, recognizedText, error, startListening, setRecognizedText };
};

// ---------------------------------------------------
// Screen: AuthScreen (Login and Sign Up)
// ---------------------------------------------------
const AuthScreen = ({ setIsAuthenticated }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleAuth = () => {
        if (email && password) {
            setIsAuthenticated(true);
        } else {
            Alert.alert('Validation Error', 'Please enter email and password.');
        }
    };

    return (
        <SafeAreaView style={authStyles.container}>
            <KeyboardAvoidingView behavior="padding" style={authStyles.keyboardView}>
                <Text style={authStyles.title}>{isLogin ? 'Welcome Back!' : 'Create Account'}</Text>
                <Text style={authStyles.subtitle}>{isLogin ? 'Log in to your account' : 'Sign up to get started'}</Text>
                <TextInput style={authStyles.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <TextInput style={authStyles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
                <TouchableOpacity style={authStyles.button} onPress={handleAuth}><Text style={authStyles.buttonText}>{isLogin ? 'Login' : 'Sign Up'}</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setIsLogin(!isLogin)}><Text style={authStyles.switchText}>{isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}</Text></TouchableOpacity>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

// ---------------------------------------------------
// Screen: ProfileScreen
// ---------------------------------------------------
const ProfileScreen = ({ navigation, isAccessibilityMode, setIsAuthenticated }) => {
    const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();

    useEffect(() => {
        const onFocus = () => {
            if (isAccessibilityMode) {
                const message = "You are on the profile screen. Say 'go to chats' to navigate, or 'log out'.";
                Speech.speak(message, { language: 'en-US', onDone: startListening });
            }
        };
        const unsubscribe = navigation.addListener('focus', onFocus);
        return unsubscribe;
    }, [navigation, isAccessibilityMode]);

    useEffect(() => {
        if (!isAccessibilityMode || status !== 'idle' || !recognizedText) return;

        const lowerCaseText = recognizedText.toLowerCase();
        if (lowerCaseText.includes('go to chats') || lowerCaseText.includes('open chats')) {
            Speech.speak("Navigating to chats.", { onDone: () => navigation.navigate('Chats') });
        } else if (lowerCaseText.includes('log out')) {
            handleLogout();
        } else {
            Speech.speak("Sorry, I didn't understand that command.", { onDone: startListening });
        }
        setRecognizedText('');
    }, [recognizedText, status, error, navigation, isAccessibilityMode]);

    const handleLogout = () => {
        if (isAccessibilityMode) {
            Speech.speak("Logging you out. Goodbye!");
        }
        setIsAuthenticated(false);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.headerBar}>
                <Text style={styles.headerTitle}>Profile</Text>
            </View>
            <View style={profileStyles.content}>
                <Image source={{ uri: 'https://placehold.co/150x150/333/fff?text=Me' }} style={profileStyles.avatar} />
                <Text style={profileStyles.name}>User Name</Text>
                <Text style={profileStyles.email}>user.name@example.com</Text>
                <TouchableOpacity style={profileStyles.logoutButton} onPress={handleLogout}>
                    <Text style={profileStyles.logoutButtonText}>Log Out</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

// ---------------------------------------------------
// Screen: AddChatScreen
// ---------------------------------------------------
const AddChatScreen = ({ navigation, route }) => {
    const { isAccessibilityMode } = route.params;
    const [contactName, setContactName] = useState('');

    const handleStartChat = (name) => {
        if (!name.trim()) {
            Alert.alert('Invalid Name', 'Please enter a contact name.');
            return;
        }
        const contact = CONTACTS.find(c => c.name.toLowerCase() === name.toLowerCase());
        if (contact) {
            navigation.replace('Chat', { contact, isAccessibilityMode });
        } else {
            Alert.alert('Contact Not Found', `${name} is not in your contacts.`);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.chatHeaderBar}>
                <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.backButton}>‹</Text></TouchableOpacity>
                <Text style={styles.chatHeaderTitle}>New Chat</Text>
            </View>
            <KeyboardAvoidingView behavior="padding" style={addChatStyles.keyboardView}>
                <Text style={addChatStyles.label}>Enter contact's name</Text>
                <TextInput
                    style={addChatStyles.input}
                    placeholder="e.g., Angel"
                    value={contactName}
                    onChangeText={setContactName}
                    onSubmitEditing={() => handleStartChat(contactName)}
                />
                <TouchableOpacity style={addChatStyles.button} onPress={() => handleStartChat(contactName)}>
                    <Text style={addChatStyles.buttonText}>Start Chat</Text>
                </TouchableOpacity>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};


// ---------------------------------------------------
// Screen: ContactsScreen
// ---------------------------------------------------
const ContactsScreen = ({ navigation, isAccessibilityMode, setAccessibilityMode, setIsAuthenticated }) => {
  const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();
  const [isAddingChat, setIsAddingChat] = useState(false);

  useEffect(() => {
    const onFocus = () => {
      if (isAccessibilityMode) {
        const message = "Welcome. Say 'Chat with' and a name, 'add chat', 'go to profile', or 'log out'.";
        Speech.speak(message, { language: 'en-US', onDone: startListening });
      }
    };
    const unsubscribe = navigation.addListener('focus', onFocus);
    return unsubscribe;
  }, [navigation, isAccessibilityMode]);

  useEffect(() => {
    if (!isAccessibilityMode || status !== 'idle' || !recognizedText) return;

    const lowerCaseText = recognizedText.toLowerCase();

    if (isAddingChat) {
        const contact = CONTACTS.find(c => c.name.toLowerCase() === lowerCaseText);
        if (contact) {
            Speech.speak(`Starting chat with ${lowerCaseText}`, { onDone: () => navigation.navigate('Chat', { contact, isAccessibilityMode }) });
        } else {
            Speech.speak(`Sorry, I could not find ${lowerCaseText}. Please say a command.`, { onDone: startListening });
        }
        setIsAddingChat(false);
        setRecognizedText('');
        return;
    }

    if (lowerCaseText.includes('exit app')) {
      Speech.speak("Goodbye!"); BackHandler.exitApp();
    } else if (lowerCaseText.includes('go to profile') || lowerCaseText.includes('open profile')) {
        Speech.speak("Navigating to profile.", { onDone: () => navigation.navigate('Profile') });
    } else if (lowerCaseText.includes('log out')) {
        Speech.speak("Logging you out. Goodbye!"); setIsAuthenticated(false);
    } else if (lowerCaseText.includes('add chat') || lowerCaseText.includes('new chat')) {
        setIsAddingChat(true);
        Speech.speak("Who would you like to chat with?", { onDone: startListening });
    } else {
        const match = lowerCaseText.match(/chat with (\w+)/);
        if (match && match[1]) {
          const contactName = match[1];
          const contact = CONTACTS.find(c => c.name.toLowerCase().startsWith(contactName.toLowerCase()));
          if (contact) {
            Speech.speak(`Opening chat with ${contact.name}`);
            navigation.navigate('Chat', { contact: contact, isAccessibilityMode });
          } else {
            Speech.speak(`Sorry, could not find ${contactName}. Please try again.`, { onDone: startListening });
          }
        } else {
          Speech.speak("Sorry, I didn't understand.", { onDone: startListening });
        }
    }
    setRecognizedText('');
  }, [recognizedText, status, error, navigation, isAccessibilityMode, isAddingChat]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}><Text style={styles.headerTitle}>Chats</Text></View>
      <View style={styles.toggleOuterContainer}>
        <View style={styles.toggleContainer}>
            <Text style={styles.toggleLabel}>Accessibility Mode</Text>
            <Switch trackColor={{ false: "#ccc", true: "#81b0ff" }} thumbColor={isAccessibilityMode ? "#333" : "#f4f3f4"} onValueChange={setAccessibilityMode} value={isAccessibilityMode} />
        </View>
      </View>
      <FlatList
        data={CONTACTS}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.contactItem} onPress={() => navigation.navigate('Chat', { contact: item, isAccessibilityMode })}>
            <Image source={{ uri: item.image }} style={styles.contactImage} />
            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{item.name}</Text>
              <Text style={styles.contactMessage}>{item.lastMessage}</Text>
            </View>
            <View style={styles.contactMeta}>
              <Text style={styles.contactTime}>{item.time}</Text>
              {item.unread > 0 && (<View style={styles.unreadBadge}><Text style={styles.unreadText}>{item.unread}</Text></View>)}
            </View>
          </TouchableOpacity>
        )}
      />
       <TouchableOpacity style={styles.newChatButton} onPress={() => navigation.navigate('AddChat', { isAccessibilityMode })}>
            <Text style={styles.newChatButtonText}>+</Text>
       </TouchableOpacity>
    </SafeAreaView>
  );
};

// ---------------------------------------------------
// Screen: ChatScreen
// ---------------------------------------------------
const ChatScreen = ({ route, navigation }) => {
  const { contact, isAccessibilityMode } = route.params;
  const [messages, setMessages] = useState(conversations[contact.name] || []);
  const [textInput, setTextInput] = useState('');
  const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();
  
  useEffect(() => {
    const onFocus = () => {
      if (isAccessibilityMode) {
        const message = `Chat with ${contact.name}. You can send a message, ask 'what time is it', or say 'exit chat'.`;
        Speech.speak(message, { onDone: startListening });
      }
    };
    const unsubscribe = navigation.addListener('focus', onFocus);
    return unsubscribe;
  }, [navigation, contact.name, isAccessibilityMode]);

  useEffect(() => {
    if (!isAccessibilityMode || status !== 'idle' || !recognizedText) return;

    const lowerCaseText = recognizedText.toLowerCase();
    if (lowerCaseText.includes('what time is it')) {
      Speech.speak(`The time is ${getCurrentTimeInfo()}`, { onDone: startListening });
    } else if (lowerCaseText.includes('exit chat') || lowerCaseText.includes('go back')) {
      Speech.speak("Exiting chat.", { onDone: () => navigation.goBack() });
    } else if (lowerCaseText.includes('exit app')) {
      Speech.speak("Goodbye!"); BackHandler.exitApp();
    } else {
      sendMessage(recognizedText);
    }
    setRecognizedText('');
  }, [recognizedText, status, error]);

  const sendMessage = (text) => {
    if (!text.trim()) return;
    const newMessage = { id: Date.now().toString(), text, sender: 'user' };
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    conversations[contact.name] = updatedMessages;
    setTextInput('');

    if (isAccessibilityMode) {
        Speech.speak(`You sent: ${text}`);
    }

    setTimeout(() => {
      const replyText = `This is a simulated reply.`;
      const replyMessage = { id: Date.now().toString(), text: replyText, sender: contact.name };
      setMessages(prev => [...prev, replyMessage]);
      conversations[contact.name] = [...updatedMessages, replyMessage];
      if (isAccessibilityMode) {
        Speech.speak(`New message from ${contact.name}: ${replyText}`, { onDone: startListening });
      }
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.container}>
       <View style={styles.chatHeaderBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.backButton}>‹</Text></TouchableOpacity>
        <Image source={{ uri: contact.image }} style={styles.chatHeaderImage} />
        <Text style={styles.chatHeaderTitle}>{contact.name}</Text>
      </View>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={60}>
        <FlatList
          style={styles.messageList}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.messageBubble, item.sender === 'user' ? styles.userMessage : styles.contactMessage]}>
              <Text style={[styles.messageText, { color: item.sender === 'user' ? '#fff' : '#000' }]}>{item.text}</Text>
            </View>
          )}
        />
        {!isAccessibilityMode && (
          <View style={styles.inputContainer}>
            <TextInput style={styles.textInput} value={textInput} onChangeText={setTextInput} placeholder="Type a message..." onSubmitEditing={() => sendMessage(textInput)} />
            <TouchableOpacity style={styles.sendButton} onPress={() => sendMessage(textInput)}><Text style={styles.sendButtonText}>➤</Text></TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// ---------------------------------------------------
// Main App Stacks and Tabs
// ---------------------------------------------------
const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const ChatStack = ({ isAccessibilityMode, setAccessibilityMode, setIsAuthenticated }) => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ContactsList">
        {(props) => <ContactsScreen {...props} isAccessibilityMode={isAccessibilityMode} setAccessibilityMode={setAccessibilityMode} setIsAuthenticated={setIsAuthenticated} />}
      </Stack.Screen>
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="AddChat" component={AddChatScreen} />
    </Stack.Navigator>
  );
};

const MainAppTabs = ({ isAccessibilityMode, setAccessibilityMode, setIsAuthenticated }) => {
  return (
    <Tab.Navigator
        screenOptions={{
            headerShown: false,
            tabBarStyle: { display: isAccessibilityMode ? 'none' : 'flex', backgroundColor: '#fff', borderTopColor: '#f0f0f0' },
            tabBarActiveTintColor: '#333',
            tabBarInactiveTintColor: '#999',
            tabBarLabelStyle: { fontSize: 12, fontWeight: 'bold' },
        }}
    >
      <Tab.Screen name="Chats">
        {(props) => <ChatStack {...props} isAccessibilityMode={isAccessibilityMode} setAccessibilityMode={setAccessibilityMode} setIsAuthenticated={setIsAuthenticated} />}
      </Tab.Screen>
      <Tab.Screen name="Profile">
        {(props) => <ProfileScreen {...props} isAccessibilityMode={isAccessibilityMode} setIsAuthenticated={setIsAuthenticated} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
};

// ---------------------------------------------------
// Root App Component with Authentication Flow
// ---------------------------------------------------
export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAccessibilityMode, setAccessibilityMode] = useState(true);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="MainApp">
            {() => <MainAppTabs isAccessibilityMode={isAccessibilityMode} setAccessibilityMode={setAccessibilityMode} setIsAuthenticated={setIsAuthenticated} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="Auth">
            {(props) => <AuthScreen {...props} setIsAuthenticated={setIsAuthenticated} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ---------------------------------------------------
// Styles
// ---------------------------------------------------
const authStyles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', padding: 20 },
    keyboardView: { width: '100%', alignItems: 'center' },
    title: { fontSize: 32, fontWeight: 'bold', color: '#333', marginBottom: 10 },
    subtitle: { fontSize: 16, color: '#666', marginBottom: 40 },
    input: { width: '100%', height: 50, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 15, fontSize: 16, marginBottom: 15, borderWidth: 1, borderColor: '#ddd' },
    button: { width: '100%', height: 50, backgroundColor: '#111', borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
    buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    switchText: { color: '#333', marginTop: 20, fontSize: 16 },
});

const profileStyles = StyleSheet.create({
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
    avatar: { width: 120, height: 120, borderRadius: 60, marginBottom: 20 },
    name: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    email: { fontSize: 16, color: '#666', marginTop: 5, marginBottom: 30 },
    logoutButton: { backgroundColor: '#ff3b30', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 30 },
    logoutButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

const addChatStyles = StyleSheet.create({
    keyboardView: { flex: 1, alignItems: 'center', padding: 20 },
    label: { fontSize: 18, color: '#333', marginBottom: 10, marginTop: 20 },
    input: { width: '100%', height: 50, backgroundColor: '#f0f0f0', borderRadius: 10, paddingHorizontal: 15, fontSize: 16, marginBottom: 20 },
    button: { width: '100%', height: 50, backgroundColor: '#111', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: '#fff' },
  headerTitle: { fontSize: 32, fontWeight: 'bold' },
  headerIcon: { fontSize: 28, fontWeight: 'bold' },
  toggleOuterContainer: { paddingHorizontal: 20, paddingBottom: 10, backgroundColor: '#fff' },
  toggleContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f0f0f0', padding: 8, borderRadius: 10 },
  toggleLabel: { fontSize: 16, color: '#555', fontWeight: '500' },
  contactItem: { flexDirection: 'row', padding: 15, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  contactImage: { width: 55, height: 55, borderRadius: 27.5, marginRight: 15 },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 17, fontWeight: 'bold' },
  contactMessage: { fontSize: 14, color: '#666', marginTop: 2 },
  contactMeta: { alignItems: 'flex-end' },
  contactTime: { fontSize: 13, color: '#888' },
  unreadBadge: { backgroundColor: '#facc15', borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center', marginTop: 5 },
  unreadText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  newChatButton: { position: 'absolute', bottom: 30, right: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 },
  newChatButtonText: { color: '#fff', fontSize: 30, lineHeight: 30 },
  chatHeaderBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 50, paddingBottom: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backButton: { fontSize: 30, color: '#333', marginRight: 10, fontWeight: 'bold' },
  chatHeaderImage: { width: 40, height: 40, borderRadius: 20 },
  chatHeaderTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
  messageList: { flex: 1, paddingHorizontal: 10, paddingTop: 10 },
  messageBubble: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, marginVertical: 4, maxWidth: '80%' },
  userMessage: { backgroundColor: '#333', alignSelf: 'flex-end' },
  contactMessage: { backgroundColor: '#f0f0f0', alignSelf: 'flex-start' },
  messageText: { fontSize: 16 },
  inputContainer: { flexDirection: 'row', padding: 10, borderTopWidth: 1, borderColor: '#f0f0f0', backgroundColor: '#fff' },
  textInput: { flex: 1, backgroundColor: '#f0f0f0', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, fontSize: 16 },
  sendButton: { marginLeft: 10, backgroundColor: '#333', paddingHorizontal: 15, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  sendButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 20 },
  statusContainer: { paddingVertical: 15, backgroundColor: '#e9e9e9', alignItems: 'center', justifyContent: 'center', minHeight: 60 },
  instruction: { textAlign: 'center', color: '#666', fontSize: 18, fontWeight: '500' },
});
