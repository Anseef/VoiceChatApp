// src/navigation/AppNavigator.js

import React from 'react';
import { View } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAppContext } from '../context/AppContext';

// Icons can be replaced with a proper library like react-native-vector-icons
const ChatIcon = ({ color }) => <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 4 }} />;
const ProfileIcon = ({ color }) => <View style={{ width: 24, height: 24, backgroundColor: color, borderRadius: 12 }} />;

// Import Screens
import ContactsScreen from '../screens/ContactsScreen';
import ChatScreen from '../screens/ChatScreen';
import AddChatScreen from '../screens/AddChatScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AuthScreen from '../screens/AuthScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// A Tab Navigator for only the screens that need a bottom bar
const HomeTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color }) => {
          // --- FIX: Updated the condition to match the new name ---
          if (route.name === 'Chats') {
            return <ChatIcon color={color} />;
          } else if (route.name === 'Profile') {
            return <ProfileIcon color={color} />;
          }
        },
        tabBarActiveTintColor: '#6074e0ff',
        tabBarInactiveTintColor: '#C7C9D9',
        tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#F0F0F0',
            height: 60,
        },
        tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
        },
      })}
    >
      {/* --- FIX: Renamed the screen to 'Chats' to avoid conflict --- */}
      <Tab.Screen name="Chats" component={ContactsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

// A Stack Navigator to manage the entire authenticated app flow
const MainAppStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* The "Home" screen contains our tab navigator */}
      <Stack.Screen name="Home" component={HomeTabs} />
      {/* The individual chat screen is still correctly named 'Chat' */}
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="AddChat" component={AddChatScreen} />
    </Stack.Navigator>
  );
}


export const AppNavigator = () => {
    const { isAuthenticated } = useAppContext();
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            {isAuthenticated ? (
                // The MainApp now points to our new stack navigator
                <Stack.Screen name="MainApp" component={MainAppStack} />
            ) : (
                <Stack.Screen name="Auth" component={AuthScreen} />
            )}
        </Stack.Navigator>
    );
};