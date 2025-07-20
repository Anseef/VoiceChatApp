import React, { useEffect } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import * as Speech from 'expo-speech';
import { useVoiceRecognition } from '../hooks/useVoiceRecognition';
import { useAppContext } from '../context/AppContext';

const ProfileScreen = ({ navigation }) => {
    const { isAccessibilityMode, setIsAuthenticated } = useAppContext();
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

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    headerBar: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: '#fff' },
    headerTitle: { fontSize: 32, fontWeight: 'bold' },
});

const profileStyles = StyleSheet.create({
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
    avatar: { width: 120, height: 120, borderRadius: 60, marginBottom: 20 },
    name: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    email: { fontSize: 16, color: '#666', marginTop: 5, marginBottom: 30 },
    logoutButton: { backgroundColor: '#ff3b30', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 30 },
    logoutButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default ProfileScreen;