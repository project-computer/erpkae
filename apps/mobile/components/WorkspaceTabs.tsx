import { Tabs, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useErpStore } from '../store/useErpStore';
import { useAppTheme, type AppTheme, type ThemeMode } from '../theme';

type Props = {
  title: string;
  account: string;
  children: React.ReactNode;
};

const NEXT: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_LABEL: Record<ThemeMode, string> = { system: 'ระบบ', light: 'สว่าง', dark: 'มืด' };

export function WorkspaceTabs({ title, account, children }: Props) {
  const router = useRouter();
  const C = useAppTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const themeMode = useErpStore((s) => s.themeMode);
  const setThemeMode = useErpStore((s) => s.setThemeMode);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.top}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.pills}>
          <TouchableOpacity
            style={styles.switchPill}
            onPress={() => setThemeMode(NEXT[themeMode])}
            accessibilityRole="button"
            accessibilityLabel={`ธีม ${THEME_LABEL[themeMode]} แตะเพื่อเปลี่ยน`}
          >
            <Text style={styles.switchTxt}>{THEME_LABEL[themeMode]}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.switchPill}
            onPress={() => router.replace('/')}
            accessibilityRole="button"
            accessibilityLabel="สลับบัญชี"
          >
            <Text style={styles.switchTxt}>{account} · Switch</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: C.card,
            borderTopColor: C.border,
            height: 60,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarActiveTintColor: C.accentStrong,
          tabBarInactiveTintColor: C.subStrong,
          tabBarLabelStyle: { fontSize: C.type.label.size, fontWeight: '700' },
        }}
      >
        {children}
      </Tabs>
    </SafeAreaView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.bg },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    title: { flexShrink: 1, fontSize: C.type.h1.size, fontWeight: '700', color: C.ink },
    pills: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    switchPill: {
      backgroundColor: C.muted,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: C.radius.pill,
    },
    switchTxt: { fontSize: C.type.label.size, fontWeight: '700', color: C.ink },
  });
