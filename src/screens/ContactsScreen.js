import React, { useState, useEffect } from 'react';
import {
  SafeAreaView, View, Text, StyleSheet, FlatList, TouchableOpacity, Switch, Image, BackHandler
} from 'react-native';
import * as Speech from 'expo-speech';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import { CONTACTS } from '../constants/mockData';
import { useAppContext } from '../context/AppContext';

const ContactsScreen = ({ navigation }) => {
  const { isAccessibilityMode, setAccessibilityMode, setIsAuthenticated } = useAppContext();
  const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();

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

    if (lowerCaseText.includes('exit app')) {
      Speech.speak("Goodbye!"); BackHandler.exitApp();
    } else if (lowerCaseText.includes('go to profile') || lowerCaseText.includes('open profile')) {
      Speech.speak("Navigating to profile.", { onDone: () => navigation.navigate('Profile') });
    } else if (lowerCaseText.includes('log out')) {
      Speech.speak("Logging you out. Goodbye!"); setIsAuthenticated(false);
    } else if (lowerCaseText.includes('add chat') || lowerCaseText.includes('new chat')) {
      Speech.speak("Opening new chat screen.", { onDone: () => navigation.navigate('AddChat') });
    } else {
      const match = lowerCaseText.match(/chat with (\w+)/);
      if (match && match[1]) {
        const contactName = match[1];
        const contact = CONTACTS.find(c => c.name.toLowerCase().startsWith(contactName.toLowerCase()));
        if (contact) {
          Speech.speak(`Opening chat with ${contact.name}`);
          navigation.navigate('Chat', { contact });
        } else {
          Speech.speak(`Sorry, could not find ${contactName}. Please try again.`, { onDone: startListening });
        }
      } else {
        Speech.speak("Sorry, I didn't understand.", { onDone: startListening });
      }
    }
    setRecognizedText('');
  }, [recognizedText, status, error, navigation, isAccessibilityMode]);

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
          <TouchableOpacity style={styles.contactItem} onPress={() => navigation.navigate('Chat', { contact: item })}>
            <Image 
                source={typeof item.image === 'number' ? item.image : { uri: item.image }} 
                style={styles.contactImage} 
            />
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
       <TouchableOpacity style={styles.newChatButton} onPress={() => navigation.navigate('AddChat')}>
           <Text style={styles.newChatButtonText}>+</Text>
       </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: '#fff' },
  headerTitle: { fontSize: 32, fontWeight: 'bold' },
  toggleOuterContainer: { paddingHorizontal: 20, paddingBottom: 10, backgroundColor: '#fff' },
  toggleContainer: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#dbe0f0ff', padding: 7, borderRadius: 10 },
  toggleLabel: { fontSize: 16, color: '#6074e0ff', fontWeight: '600' },
  contactItem: { flexDirection: 'row', padding: 14, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  contactImage: { width: 55, height: 55, borderRadius: 27.5, marginRight: 15,backgroundColor: '#fff' },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 17, fontWeight: 'bold' },
  contactMessage: { fontSize: 14, color: '#a5addcff', marginTop: 2 },
  contactMeta: { alignItems: 'flex-end' },
  contactTime: { fontSize: 13, color: '#888' },
  unreadBadge: { backgroundColor: '#586eebff', borderRadius: 10, width: 20, height: 20, justifyContent: 'center', alignItems: 'center', marginTop: 5 },
  unreadText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
  newChatButton: { position: 'absolute', bottom: 30, right: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84 },
  newChatButtonText: { color: '#fff', fontSize: 30, lineHeight: 30 },
});

export default ContactsScreen;