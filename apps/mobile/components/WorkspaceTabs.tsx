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
        <View style={styles.brandMark} accessibilityElementsHidden importantForAccessibility="no">
          <Text style={styles.brandMarkTxt}>E</Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.pills}>
          <TouchableOpacity
            style={styles.themePill}
            onPress={() => setThemeMode(NEXT[themeMode])}
            accessibilityRole="button"
            accessibilityLabel={`ธีม ${THEME_LABEL[themeMode]} แตะเพื่อเปลี่ยน`}
          >
            <Text style={styles.themeTxt}>{THEME_LABEL[themeMode]}</Text>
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
          tabBarIcon: () => null,
          tabBarLabelPosition: 'beside-icon',
          tabBarItemStyle: { justifyContent: 'center' },
          tabBarStyle: {
            backgroundColor: C.card,
            borderTopColor: C.border,
            height: 52,
            paddingBottom: 4,
            paddingTop: 4,
          },
          tabBarActiveTintColor: C.primary,
          tabBarInactiveTintColor: C.sub,
          tabBarLabelStyle: { fontSize: C.type.label.size, fontWeight: '600' },
        }}
      >
        {children}
      </Tabs>
    </SafeAreaView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.card },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 14,
      paddingVertical: 9,
      backgroundColor: C.card,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    brandMark: {
      width: 24,
      height: 24,
      borderRadius: C.radius.nav - 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primary,
    },
    brandMarkTxt: { color: C.onPrimary, fontSize: C.type.label.size, fontWeight: '700' },
    title: {
      flexShrink: 1,
      fontSize: C.type.h1.size,
      fontWeight: '600',
      color: C.ink,
    },
    pills: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' },
    themePill: {
      backgroundColor: C.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: C.radius.pill,
    },
    themeTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.onPrimarySoft },
    switchPill: {
      backgroundColor: C.raised,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: C.radius.pill,
    },
    switchTxt: { fontSize: C.type.label.size, fontWeight: '500', color: C.sub },
  });
