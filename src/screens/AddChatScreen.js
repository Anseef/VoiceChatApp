import React, { useState, useEffect } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    KeyboardAvoidingView,
    Alert,
    Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
// import { CONTACTS } from '../constants/mockData'; // REMOVE THIS LINE
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import * as Speech from 'expo-speech';
import { useAppContext } from '../context/AppContext'; // Ensure useAppContext is available
import { FontAwesome } from "@expo/vector-icons";


const AddChatScreen = ({ navigation }) => {
    // Get both isAccessibilityMode AND contacts from the context
    const { isAccessibilityMode, contacts } = useAppContext();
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
    }, [navigation, isAccessibilityMode, startListening]);

    useEffect(() => {
        if (!isAccessibilityMode || status !== 'idle' || !recognizedText) return;

        const lowerCaseText = recognizedText.toLowerCase();

        if (lowerCaseText.includes('go back')) {
            Speech.speak("Going back.", { onDone: () => navigation.goBack() });
        } else {
            // Update local state for the TextInput AND call the chat handler
            setContactName(recognizedText);
            handleStartChat(recognizedText);
        }
        setRecognizedText('');
    }, [recognizedText, status, isAccessibilityMode, navigation, startListening, contacts]); // Added contacts to dependencies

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

        // Use the 'contacts' array from the global context
        const contact = contacts.find(c => c.name.toLowerCase() === trimmedName.toLowerCase());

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
            {/* Gradient Header */}
            <LinearGradient
                colors={['#586eeb', '#6074e0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerBar}
            >
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <FontAwesome name="chevron-left" size={24} color="#fff" />
                </TouchableOpacity>

                <Text style={styles.headerTitle}>Add Chat</Text>
            </LinearGradient>

            {/* Body */}
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
                <Text style={styles.label}>
                    {isAccessibilityMode ? `Listening for a contact's name...` : `Enter contact's name`}
                </Text>

                {/* Card-style Input */}
                <View style={styles.card}>
                    <TextInput
                        style={styles.input}
                        placeholder="e.g., Angel"
                        placeholderTextColor="#aaa"
                        value={contactName}
                        onChangeText={setContactName}
                        onSubmitEditing={() => handleStartChat(contactName)}
                        editable={!isAccessibilityMode}
                    />
                </View>

                {!isAccessibilityMode && (
                    <LinearGradient
                        colors={['#111', '#333']}
                        style={styles.button}
                    >
                        <TouchableOpacity onPress={() => handleStartChat(contactName)} style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={styles.buttonText}>Start Chat</Text>
                        </TouchableOpacity>
                    </LinearGradient>
                )}
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff'
    },

    // Fancy Header
    headerBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 50,
        paddingBottom: 20,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        elevation: 5,
    },
    headerTitle: {
        fontSize: 25,
        fontWeight: 'bold',
        marginLeft: 10,
        color: '#fff',
        marginTop: -3
    },

    // Body
    keyboardView: {
        flex: 1,
        padding: 20,
        justifyContent: 'flex-start'
    },
    label: {
        fontSize: 18,
        color: '#444',
        marginBottom: 22,
        fontWeight: '600'
    },

    // Card Input
    card: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 16,
        paddingHorizontal: 10,
        elevation: 4,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowRadius: 8,
        marginBottom: 25,
    },
    input: {
        height: 55,
        fontSize: 16,
        paddingHorizontal: 10,
        color: '#000',
    },

    // Button
    button: {
        width: '100%',
        height: 55,
        borderRadius: 16,
        overflow: 'hidden',
        elevation: 5,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold'
    },
});

export default AddChatScreen;