import React, { useState, useEffect, useRef } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Switch,
    Image,
    BackHandler,
    ActivityIndicator,
    TextInput
} from 'react-native';
import * as Speech from 'expo-speech';
import { useIsFocused } from '@react-navigation/native';
import { FontAwesome } from "@expo/vector-icons";
import { imageMap } from '../utils/imageMap';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import { useAppContext } from '../context/AppContext';

const ContactsScreen = ({ navigation }) => {
    const { isAccessibilityMode, setAccessibilityMode, setIsAuthenticated, contacts, setContacts } = useAppContext();
    const { status, recognizedText, error, startListening, setRecognizedText } = useVoiceRecognition();

    const [isLoading, setIsLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const isFocused = useIsFocused();
    const hasVisited = useRef(false);

    useEffect(() => {
        const fetchContacts = async () => {
            if (isLoading) {
                setFetchError(null);
                try {
                    const API_URL = 'http://10.180.131.188:3001';
                    const response = await fetch(`${API_URL}/contact`);

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.message || 'Failed to fetch contacts.');
                    }
                    const data = await response.json();
                    setContacts(data);
                } catch (error) {
                    console.error(error);
                    setFetchError(error.message);
                } finally {
                    setIsLoading(false);
                }
            }
        };

        if (isFocused) {
            fetchContacts();
        }
    }, [isFocused]);

    useEffect(() => {
        if (isFocused && isAccessibilityMode) {
            if (isLoading) {
                return;
            }

            if (fetchError) {
                Speech.speak(`There was an error loading contacts: ${fetchError}`);
                return;
            }
            let message;
            if (!hasVisited.current) {
              // This is the first time visiting the screen successfully
              message = "Welcome. Say 'Chat with' and a name, 'add chat', 'go to profile', or 'log out'.";
              // Set the flag so this block doesn't run again
              hasVisited.current = true;
            } else {
              // This is for all subsequent visits to the screen
              message = "Welcome. To open a chat, say 'chat with' and the person's name.";
            }
            Speech.speak(message, { onDone: startListening });
        }
    }, [isFocused, isLoading, fetchError, isAccessibilityMode]);

    useEffect(() => {
        if (!isAccessibilityMode || status !== 'idle' || !recognizedText || !isFocused) return;

        const lowerCaseText = recognizedText.toLowerCase();

        if (lowerCaseText.includes('exit app')) {
            Speech.speak("Goodbye!");
            BackHandler.exitApp();
        } else if (lowerCaseText.includes('go to profile')) {
            Speech.speak("Navigating to profile.", { onDone: () => navigation.navigate('Profile') });
        } else if (lowerCaseText.includes('log out')) {
            Speech.speak("Logging you out. Goodbye!", { onDone: () => setIsAuthenticated(false) });
        } else if (lowerCaseText.includes('add chat')) {
            Speech.speak("Opening new chat screen.", { onDone: () => navigation.navigate('AddChat') });
        } else {
            const match = lowerCaseText.match(/chat with (.*)/);

            if (match && match[1]) {
                let capturedName = match[1].trim();
                capturedName = capturedName.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").replace(/\s{2,}/g," ");
                const contact = contacts.find(c => c.name.toLowerCase() === capturedName);

                if (contact) {
                    Speech.speak(`Opening chat with ${contact.name}`);
                    navigation.navigate('Chat', { contact });
                } else {
                    console.log(capturedName)
                    Speech.speak(`Sorry, I could not find a contact named ${capturedName}.`, { onDone: startListening });
                }
            } else {
                Speech.speak("Sorry, I didn't understand that command.", { onDone: startListening });
            }
        }
        setRecognizedText('');
    }, [recognizedText, status, contacts]);


    if (isLoading) {
        return (
            <SafeAreaView style={styles.centeredContainer}>
                <ActivityIndicator size="large" color="#586eeb" />
            </SafeAreaView>
        );
    }

    if (fetchError) {
        return (
            <SafeAreaView style={styles.centeredContainer}>
                <Text style={styles.errorText}>Error fetching data:</Text>
                <Text style={styles.errorText}>{fetchError}</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
          <View style={styles.headerBar}>
            <Text style={styles.headerTitle}>Chats</Text>
            <TouchableOpacity
                style={styles.toggleIcon}
                onPress={() => setAccessibilityMode(!isAccessibilityMode)}
            >
                {isAccessibilityMode ? (
                    <FontAwesome name="low-vision" size={25} color="#586eeb" />
                ) : (
                    <FontAwesome name="eye" size={25} color="#000" />
                )}
            </TouchableOpacity>
          </View>
          <FlatList
            data={contacts}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => {
              const imageSource = imageMap[item.image] || { uri: item.image };
              return (
                <TouchableOpacity style={styles.contactItem} onPress={() => navigation.navigate('Chat', { contact: item })}>
                  <Image 
                    source={imageSource}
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
              );
            }}
          />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff'
    },
    centeredContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    errorText: {
        color: 'red',
        fontSize: 16,
        textAlign: 'center',
        paddingHorizontal: 20,
    },
    headerBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 50,
        paddingBottom: 30,
        backgroundColor: '#fff'
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: 'bold'
    },
    contactItem: {
        flexDirection: 'row',
        padding: 14,
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
    },
    contactImage: {
        width: 55,
        height: 55,
        borderRadius: 27.5,
        marginRight: 15,
        backgroundColor: '#fff'
    },
    contactInfo: {
        flex: 1
    },
    contactName: {
        fontSize: 17,
        fontWeight: 'bold'
    },
    contactMessage: {
        fontSize: 14,
        color: '#a5addcff',
        marginTop: 2
    },
    contactMeta: {
        alignItems: 'flex-end'
    },
    contactTime: {
        fontSize: 13,
        color: '#888'
    },
    unreadBadge: {
        backgroundColor: '#586eeb',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 5
    },
    unreadText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12
    },
});

export default ContactsScreen;