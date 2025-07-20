// src/hooks/useVoiceRecognition.js

import { useState, useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

export const useVoiceRecognition = () => {
  const [status, setStatus] = useState('idle');
  const [recognizedText, setRecognizedText] = useState('');
  const [error, setError] = useState('');
  const recognition = useRef(null);
  const isOperationInProgress = useRef(false);

  useEffect(() => {
    Audio.requestPermissionsAsync();
    return () => {
      if (recognition.current) {
        recognition.current.stopAndUnloadAsync();
      }
    };
  }, []);

  const startListening = async () => {
    if (isOperationInProgress.current) return;
    try {
      isOperationInProgress.current = true;
      setStatus('listening');
      setRecognizedText('');
      setError('');
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recognition.current = recording;
      setTimeout(() => stopAndTranscribe(), 4000);
    } catch (e) {
      console.error('Failed to start recording', e);
      setError('Failed to start recording.');
      setStatus('idle');
      isOperationInProgress.current = false;
    }
  };

  const stopAndTranscribe = async () => {
    if (!recognition.current) {
      isOperationInProgress.current = false;
      return;
    }
    setStatus('processing');
    try {
      await recognition.current.stopAndUnloadAsync();
      const uri = recognition.current.getURI();
      recognition.current = null;
      if (!uri) throw new Error("Audio URI not found.");
      
      const base64Audio = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) throw new Error("API key is missing. Set EXPO_PUBLIC_GEMINI_API_KEY in .env");
      
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      const payload = {
        contents: [{ parts: [{ text: "Transcribe this user's voice command for a chat app. It could be a message, a contact name, or a command like 'what time is it', 'exit chat', 'exit app', 'go to profile', 'log out', or 'add chat'." }, { inlineData: { mimeType: 'audio/mp4', data: base64Audio } }] }],
      };
      const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!response.ok) throw new Error(`API call failed: ${response.status}`);
      
      const result = await response.json();
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
      setRecognizedText(text?.trim() || '');
    } catch (e) {
      console.error('Error during transcription:', e.message);
      setError('Sorry, I could not understand. Please try again.');
    } finally {
      setStatus('idle');
      isOperationInProgress.current = false;
    }
  };

  return { status, recognizedText, error, startListening, setRecognizedText };
};