import React, { createContext, useState, useContext } from 'react';
import { initialConversations } from '../constants/mockData';

// Create the context
export const AppContext = createContext();

// Create a custom hook for easy access to the context
export const useAppContext = () => {
    return useContext(AppContext);
};

// Create the provider component that will wrap your app
export const AppProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isAccessibilityMode, setAccessibilityMode] = useState(true);
    const [conversations, setConversations] = useState(initialConversations);
    const [contacts, setContacts] = useState([]);

    const value = {
        isAuthenticated,
        setIsAuthenticated,
        isAccessibilityMode,
        setAccessibilityMode,
        conversations,
        setConversations,
        contacts,
        setContacts
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};