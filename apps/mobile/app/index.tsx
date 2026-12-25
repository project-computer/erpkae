import { useRouter, type Href } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useErpStore, type Role } from '../store/useErpStore';
import { useAppTheme, type AppTheme, type ThemeMode } from '../theme';

type Account = { role: Role; name: string; title: string; route: Href };

const ACCOUNTS: Account[] = [
  { role: 'engineer', name: 'Somchai K.', title: 'Site Engineer', route: '/(site)/request' },
  { role: 'warehouse', name: 'Niran P.', title: 'Warehouse', route: '/(stock)/queue' },
  { role: 'office', name: 'Ploy S.', title: 'Office & BOQ', route: '/(office)/scope' },
  { role: 'admin', name: 'Krit T.', title: 'Admin', route: '/(admin)/overview' },
];

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'ระบบ' },
  { id: 'light', label: 'สว่าง' },
  { id: 'dark', label: 'มืด' },
];

export default function AccountSelectScreen() {
  const router = useRouter();
  const setRole = useErpStore((s) => s.setRole);
  const themeMode = useErpStore((s) => s.themeMode);
  const setThemeMode = useErpStore((s) => s.setThemeMode);
  const C = useAppTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const enterWorkspace = (acc: Account) => {
    setRole(acc.role);
    router.replace(acc.route);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.wrap} showsVerticalScrollIndicator={false}>
        <Text style={styles.brand}>ERPKAE</Text>
        <Text style={styles.kicker}>เลือกบัญชีใช้งาน</Text>

        <View style={styles.themes} accessibilityLabel="ธีม">
          {THEMES.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.themeChip, themeMode === t.id && styles.themeChipOn]}
              onPress={() => setThemeMode(t.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: themeMode === t.id }}
            >
              <Text style={[styles.themeTxt, themeMode === t.id && styles.themeTxtOn]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.list}>
          {ACCOUNTS.map((acc) => (
            <TouchableOpacity
              key={acc.role}
              style={styles.card}
              activeOpacity={0.8}
              onPress={() => enterWorkspace(acc)}
              accessibilityRole="button"
              accessibilityLabel={`เข้าใช้งานในชื่อ ${acc.name} (${acc.title})`}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarTxt}>{acc.name[0]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{acc.name}</Text>
                <Text style={styles.role}>{acc.title}</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.bg },
    wrap: { flexGrow: 1, padding: 24, justifyContent: 'center' },
    brand: { fontSize: C.type.display.size, fontWeight: '700', color: C.ink, letterSpacing: -0.8 },
    kicker: { fontSize: C.type.label.size, fontWeight: '600', color: C.subStrong, marginTop: 4 },
    themes: { flexDirection: 'row', gap: 6, marginTop: 16, marginBottom: 24 },
    themeChip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: C.radius.pill,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.bg,
    },
    themeChipOn: { backgroundColor: C.action, borderColor: C.action },
    themeTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.subStrong },
    themeTxtOn: { color: C.onAction },
    list: { gap: 12 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.card,
      padding: 16,
      borderRadius: C.radius.container,
      borderWidth: 1,
      borderColor: C.border,
      gap: 12,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: C.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.sageSoft,
    },
    avatarTxt: { color: C.accentStrong, fontSize: C.type.h2.size, fontWeight: '700' },
    name: { fontSize: C.type.body.size, fontWeight: '700', color: C.ink },
    role: { fontSize: C.type.caption.size, color: C.subStrong, marginTop: 2 },
    arrow: { fontSize: C.type.h1.size, fontWeight: '700', color: C.subStrong },
  });
