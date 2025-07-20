import React, { useState, useEffect } from 'react';
import {
  SafeAreaView, View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Alert
} from 'react-native';
import { CONTACTS } from '../constants/mockData';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import * as Speech from 'expo-speech';
import { useAppContext } from '../context/AppContext';

const AddChatScreen = ({ navigation }) => {
  const { isAccessibilityMode } = useAppContext();
  const [contactName, setContactName] = useState('');
  
  const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();

  useEffect(() => {
    const onFocus = () => {
        if (isAccessibilityMode) {
            Speech.speak("Please say the name of the contact you want to chat with, or say 'go back'.", {
                onDone: startListening
            });
        }
    };
    const unsubscribe = navigation.addListener('focus', onFocus);
    return unsubscribe;
  }, [navigation, isAccessibilityMode]);

  useEffect(() => {
    if (!isAccessibilityMode || status !== 'idle' || !recognizedText) return;

    const lowerCaseText = recognizedText.toLowerCase();

    if (lowerCaseText.includes('go back')) {
        Speech.speak("Going back.", { onDone: () => navigation.goBack() });
    } else {
        handleStartChat(recognizedText);
    }
    setRecognizedText('');
  }, [recognizedText, status]);

  const handleStartChat = (name) => {
    const trimmedName = name.trim();
    if (!trimmedName) {
        if (isAccessibilityMode) {
            Speech.speak("Please say a name.", { onDone: startListening });
        } else {
            Alert.alert('Invalid Name', 'Please enter a contact name.');
        }
        return;
    }
    
    const contact = CONTACTS.find(c => c.name.toLowerCase() === trimmedName.toLowerCase());
    
    if (contact) {
        if (isAccessibilityMode) {
            Speech.speak(`Starting chat with ${contact.name}.`, {
                onDone: () => navigation.replace('Chat', { contact })
            });
        } else {
            navigation.replace('Chat', { contact });
        }
    } else {
        if (isAccessibilityMode) {
            Speech.speak(`Sorry, ${trimmedName} is not in your contacts. Please say another name.`, {
                onDone: startListening
            });
        } else {
            Alert.alert('Contact Not Found', `${trimmedName} is not in your contacts.`);
        }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.chatHeaderBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.backButton}>‹</Text></TouchableOpacity>
        <Text style={styles.chatHeaderTitle}>New Chat</Text>
      </View>
      <KeyboardAvoidingView behavior="padding" style={addChatStyles.keyboardView}>
        <Text style={addChatStyles.label}>
            {isAccessibilityMode ? `Listening for a contact's name...` : `Enter contact's name`}
        </Text>
        <TextInput
          style={addChatStyles.input}
          placeholder="e.g., Angel"
          value={contactName}
          onChangeText={setContactName}
          onSubmitEditing={() => handleStartChat(contactName)}
          editable={!isAccessibilityMode}
        />
        {!isAccessibilityMode && (
            <TouchableOpacity style={addChatStyles.button} onPress={() => handleStartChat(contactName)}>
                <Text style={addChatStyles.buttonText}>Start Chat</Text>
            </TouchableOpacity>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  chatHeaderBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  backButton: { fontSize: 32, color: '#3366FF', fontWeight: '400' },
  chatHeaderTitle: { fontSize: 18, fontWeight: '600', marginLeft: 10 },
});

const addChatStyles = StyleSheet.create({
  keyboardView: { flex: 1, alignItems: 'center', padding: 20 },
  label: { fontSize: 18, color: '#333', marginBottom: 10, marginTop: 20 },
  input: { width: '100%', height: 50, backgroundColor: '#F0F0F0', borderRadius: 10, paddingHorizontal: 15, fontSize: 16, marginBottom: 20 },
  button: { width: '100%', height: 50, backgroundColor: '#3366FF', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

export default AddChatScreen;