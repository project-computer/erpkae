import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FONT_BOLD, FONT_REGULAR, useAppTheme } from '../theme';

export default function RootLayout() {
  const C = useAppTheme();
  // LINE Seed Sans TH is bundled with the app (see assets/fonts) so Thai and
  // Latin text match the web console instead of system fallbacks.
  const [loaded, error] = useFonts({
    [FONT_REGULAR]: require('../assets/fonts/LINESeedSansTH_Rg.ttf'),
    [FONT_BOLD]: require('../assets/fonts/LINESeedSansTH_Bd.ttf'),
  });

  if (!loaded && !error) {
    return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={C.name === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: C.bg },
        }}
      />
    </SafeAreaProvider>
  );
}
