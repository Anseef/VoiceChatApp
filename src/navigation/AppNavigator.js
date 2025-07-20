// src/navigation/AppNavigator.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Import Screens
import ContactsScreen from '../screens/ContactsScreen';
import ChatScreen from '../screens/ChatScreen';
import AddChatScreen from '../screens/AddChatScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AuthScreen from '../screens/AuthScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const ChatStack = ({ isAccessibilityMode, setAccessibilityMode, setIsAuthenticated }) => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ContactsList">
        {props => (
          <ContactsScreen 
            {...props} 
            isAccessibilityMode={isAccessibilityMode} 
            setAccessibilityMode={setAccessibilityMode} 
            setIsAuthenticated={setIsAuthenticated}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Chat">
          {props => <ChatScreen {...props} isAccessibilityMode={isAccessibilityMode} />}
      </Stack.Screen>
      <Stack.Screen name="AddChat">
          {props => <AddChatScreen {...props} isAccessibilityMode={isAccessibilityMode} />}
      </Stack.Screen>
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
        {props => (
          <ChatStack 
            {...props} 
            isAccessibilityMode={isAccessibilityMode} 
            setAccessibilityMode={setAccessibilityMode} 
            setIsAuthenticated={setIsAuthenticated}
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Profile">
        {props => (
          <ProfileScreen 
            {...props} 
            isAccessibilityMode={isAccessibilityMode} 
            setIsAuthenticated={setIsAuthenticated}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
};


export const AppNavigator = ({ isAuthenticated, isAccessibilityMode, setAccessibilityMode, setIsAuthenticated }) => {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            {isAuthenticated ? (
                <Stack.Screen name="MainApp">
                    {() => <MainAppTabs isAccessibilityMode={isAccessibilityMode} setAccessibilityMode={setAccessibilityMode} setIsAuthenticated={setIsAuthenticated} />}
                </Stack.Screen>
            ) : (
                <Stack.Screen name="Auth">
                    {props => <AuthScreen {...props} setIsAuthenticated={setIsAuthenticated} />}
                </Stack.Screen>
            )}
        </Stack.Navigator>
    );
};