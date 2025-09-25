import React, { useState, useEffect } from 'react';
import {
  SafeAreaView, View, Text, StyleSheet, FlatList,
  TouchableOpacity, TextInput, KeyboardAvoidingView,
  Platform, Image, BackHandler, ActivityIndicator
} from 'react-native';
import * as Speech from 'expo-speech';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import { useAppContext } from '../context/AppContext';
import { FontAwesome } from "@expo/vector-icons";
import { useHeaderHeight } from '@react-navigation/elements';
import { imageMap } from '../utils/imageMap';

const ChatScreen = ({ route, navigation }) => {
  const { conversations, setConversations, isAccessibilityMode } = useAppContext();
  const contact = route?.params?.contact;
  const headerHeight = useHeaderHeight();

  if (!contact) {
    useEffect(() => { navigation.goBack(); }, []);
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text>Contact data is missing.</Text>
        <ActivityIndicator size="large" style={{ marginTop: 20 }} />
      </SafeAreaView>
    );
  }

  const [messages, setMessages] = useState(conversations[contact.name] || []);
  const [textInput, setTextInput] = useState('');
  const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();

  useEffect(() => {
    setMessages(conversations[contact.name] || []);
  }, [conversations, contact.name]);

  // Re-integrated voice logic
  useEffect(() => {
    const onFocus = () => {
      if (isAccessibilityMode) {
        const currentMsgs = conversations[contact.name] || [];
        const unreadMsgs = currentMsgs.filter(m => !m.read && m.sender === contact.name);

        if (unreadMsgs.length > 0) {
          const unreadCount = unreadMsgs.length;
          let speechOutput = `You have ${unreadCount} unread message${unreadCount > 1 ? 's' : ''} from ${contact.name}.`;
          unreadMsgs.forEach(msg => { speechOutput += ` ${msg.text}.`; });
          Speech.speak(speechOutput, { onDone: startListening });
          const updatedMsgs = currentMsgs.map(m => !m.read && m.sender === contact.name ? { ...m, read: true } : m);
          setConversations(prev => ({ ...prev, [contact.name]: updatedMsgs }));
        } else {
          const message = `Chat with ${contact.name}. You can send a message, ask 'How are you!', or say 'exit chat'.`;
          Speech.speak(message, { onDone: startListening });
        }
      }
    };
    const unsubscribe = navigation.addListener('focus', onFocus);
    return unsubscribe;
  }, [navigation, contact.name, isAccessibilityMode]);

  useEffect(() => {
    if (!isAccessibilityMode || status !== 'idle' || !recognizedText) return;
    const lowerCaseText = recognizedText.toLowerCase();
    
    if (lowerCaseText.includes('exit chat') || lowerCaseText.includes('go back')) {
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
    const newMessage = { id: Date.now().toString(), text, sender: 'user', read: true };
    const updatedMessages = [...(conversations[contact.name] || []), newMessage];
    setConversations(prev => ({ ...prev, [contact.name]: updatedMessages }));
    setTextInput('');

    if (isAccessibilityMode) {
      Speech.speak(`You sent: ${text}`);
    }

    // --- SUGGESTION: Restore simulated replies ---
    setTimeout(() => {
      const replyText = `This is a simulated reply.`;
      const replyMessage = { id: Date.now().toString(), text: replyText, sender: contact.name, read: false };
      const messagesWithReply = [...updatedMessages, replyMessage];
      setConversations(prev => ({ ...prev, [contact.name]: messagesWithReply }));

      if (isAccessibilityMode) {
        Speech.speak(`New message from ${contact.name}: ${replyText}`, {
          onDone: () => {
            const finalMessages = messagesWithReply.map(m => m.id === replyMessage.id ? { ...m, read: true } : m);
            setConversations(prev => ({ ...prev, [contact.name]: finalMessages }));
            startListening();
          }
        });
      }
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.chatHeaderBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <FontAwesome name="chevron-left" size={18} color="#333" />
        </TouchableOpacity>
        <View style={styles.contactCardContainer}>
          <Image
            source={imageMap[contact.image] || { uri: contact.image }}
            style={styles.chatHeaderImage}
          />
          <Text style={styles.chatHeaderTitle}>{contact.name}</Text>
        </View>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={headerHeight} // 3. Use it here
      >
        <FlatList
          style={styles.messageList}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[
              styles.messageBubble,
              item.sender === 'user' ? styles.userMessage : styles.contactMessage
            ]}>
              <Text style={[
                styles.messageText,
                { color: item.sender === 'user' ? '#fff' : '#000' }
              ]}>{item.text}</Text>
            </View>
          )}
        />

        {/* Input */}
        {!isAccessibilityMode && (
          <View style={styles.inputContainer}>

            <TextInput
              style={styles.textInput}
              value={textInput}
              onChangeText={setTextInput}
              placeholder="Type a message..."
              placeholderTextColor="#999"
              onSubmitEditing={() => sendMessage(textInput)}
              multiline
            />

            <TouchableOpacity style={styles.sendButton} onPress={() => sendMessage(textInput)}>
              <FontAwesome name="paper-plane" size={21} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  chatHeaderBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    gap: 5
  },
  contactCardContainer: {
    flexDirection: 'row', alignItems: 'center'
  },
  backButton: { fontSize: 30, color: '#333', marginRight: 10, fontWeight: 'bold' },
  chatHeaderImage: { width: 45, height: 45, borderRadius: 22.5 },
  chatHeaderTitle: { fontSize: 20, fontWeight: 'bold', marginLeft: 10 },

  messageList: { flex: 1, paddingHorizontal: 15, paddingTop: 10 },
  messageBubble: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, marginVertical: 4, maxWidth: '75%' },
  userMessage: { backgroundColor: '#586eeb', alignSelf: 'flex-end' },
  contactMessage: { backgroundColor: '#f0f0f0', alignSelf: 'flex-start' },
  messageText: { fontSize: 16 },

  inputContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  padding: 11,
  // borderTopWidth: 1,
  // borderColor: '#ffffffff',
  },

  textInput: {
    flex: 1,
    minHeight: 50,
    maxHeight: 100,
    backgroundColor: '#f5f5f5',
    borderRadius: 25,
    paddingHorizontal: 15,
    fontSize: 16,
    marginHorizontal: 8,
  },

  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 24,
    backgroundColor: '#586eeb',
    justifyContent: 'center',
    alignItems: 'center',
  },

  });

export default ChatScreen;
