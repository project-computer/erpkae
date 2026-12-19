import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';

export default function RootLayout() {
  const C = useAppTheme();
  return (
    <SafeAreaProvider>
      <StatusBar style={C.name === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  );
}
