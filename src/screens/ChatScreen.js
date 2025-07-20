import React, { useState, useEffect } from 'react';
import {
  SafeAreaView, View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Image, BackHandler, ActivityIndicator
} from 'react-native';
import * as Speech from 'expo-speech';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import { getCurrentTimeInfo } from '../constants/mockData';
import { useAppContext } from '../context/AppContext';

const ChatScreen = ({ route, navigation }) => {
  const { conversations, setConversations, isAccessibilityMode } = useAppContext();
  const contact = route?.params?.contact;

  if (!contact) {
    useEffect(() => {
      navigation.goBack();
    }, []);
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

  useEffect(() => {
    const onFocus = () => {
      if (isAccessibilityMode) {
        const currentMsgs = conversations[contact.name] || [];
        const unreadMsgs = currentMsgs.filter(m => !m.read && m.sender === contact.name);

        if (unreadMsgs.length > 0) {
          const unreadCount = unreadMsgs.length;
          let speechOutput = `You have ${unreadCount} unread message${unreadCount > 1 ? 's' : ''} from ${contact.name}.`;
          unreadMsgs.forEach(msg => {
            speechOutput += ` ${msg.text}.`;
          });
          Speech.speak(speechOutput, { onDone: startListening });
          const updatedMsgs = currentMsgs.map(m =>
            !m.read && m.sender === contact.name ? { ...m, read: true } : m
          );
          setConversations(prev => ({ ...prev, [contact.name]: updatedMsgs }));
        } else {
          const message = `Chat with ${contact.name}. You can send a message, ask 'what time is it', or say 'exit chat'.`;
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
    const newMessage = { id: Date.now().toString(), text, sender: 'user', read: true };
    const updatedMessages = [...(conversations[contact.name] || []), newMessage];
    setConversations(prev => ({ ...prev, [contact.name]: updatedMessages }));
    setTextInput('');

    if (isAccessibilityMode) {
      Speech.speak(`You sent: ${text}`);
    }

    setTimeout(() => {
      const replyText = `This is a simulated reply.`;
      const replyMessage = { id: Date.now().toString(), text: replyText, sender: contact.name, read: false };
      const messagesWithReply = [...updatedMessages, replyMessage];
      setConversations(prev => ({ ...prev, [contact.name]: messagesWithReply }));

      if (isAccessibilityMode) {
        Speech.speak(`New message from ${contact.name}: ${replyText}`, {
          onDone: () => {
            const finalMessages = messagesWithReply.map(m =>
              m.id === replyMessage.id ? { ...m, read: true } : m
            );
            setConversations(prev => ({ ...prev, [contact.name]: finalMessages }));
            startListening();
          }
        });
      }
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.chatHeaderBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.backButton}>‹</Text></TouchableOpacity>
        <Image 
          source={typeof contact.image === 'number' ? contact.image : { uri: contact.image }} 
          style={styles.chatHeaderImage} 
        />
        <Text style={styles.chatHeaderTitle}>{contact.name}</Text>
      </View>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={60}>
        <FlatList
          style={styles.messageList}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.messageBubble, item.sender === 'user' ? styles.userMessage : styles.contactMessage, !item.read && item.sender !== 'user' && styles.unreadMessage]}>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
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
  unreadMessage: { borderWidth: 2, borderColor: '#facc15' },
});

export default ChatScreen;