import React, { useState } from 'react';
import {
  SafeAreaView, View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Alert
} from 'react-native';
import { CONTACTS } from '../constants/mockData';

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  chatHeaderBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingTop: 50, paddingBottom: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backButton: { fontSize: 30, color: '#333', marginRight: 10, fontWeight: 'bold' },
  chatHeaderTitle: { fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
});

const addChatStyles = StyleSheet.create({
  keyboardView: { flex: 1, alignItems: 'center', padding: 20 },
  label: { fontSize: 18, color: '#333', marginBottom: 10, marginTop: 20 },
  input: { width: '100%', height: 50, backgroundColor: '#f0f0f0', borderRadius: 10, paddingHorizontal: 15, fontSize: 16, marginBottom: 20 },
  button: { width: '100%', height: 50, backgroundColor: '#111', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

export default AddChatScreen;