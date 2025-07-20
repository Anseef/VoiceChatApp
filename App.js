// App.js

import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAccessibilityMode, setAccessibilityMode] = useState(true);

  return (
    <NavigationContainer>
      <AppNavigator
        isAuthenticated={isAuthenticated}
        isAccessibilityMode={isAccessibilityMode}
        setIsAuthenticated={setIsAuthenticated}
        setAccessibilityMode={setAccessibilityMode}
      />
    </NavigationContainer>
  );
}