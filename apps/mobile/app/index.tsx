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
        <View style={styles.brandRow}>
          <View style={styles.brandMark} accessibilityElementsHidden importantForAccessibility="no">
            <Text style={styles.brandMarkTxt}>E</Text>
          </View>
          <View>
            <Text style={styles.brand}>ERPKAE</Text>
            <Text style={styles.kicker}>Construction ERP</Text>
          </View>
        </View>

        <Text style={styles.prompt}>เลือกบัญชีใช้งาน</Text>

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
    wrap: { flexGrow: 1, padding: 20, justifyContent: 'center' },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    brandMark: {
      width: 34,
      height: 34,
      borderRadius: C.radius.nav,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primary,
    },
    brandMarkTxt: { color: C.onPrimary, fontSize: C.type.h1.size, fontWeight: '700' },
    brand: {
      fontSize: C.type.display.size,
      fontWeight: '700',
      color: C.ink,
      letterSpacing: -0.4,
    },
    kicker: { fontSize: C.type.caption.size, color: C.sub, marginTop: 1 },
    themes: {
      flexDirection: 'row',
      gap: 2,
      marginTop: 4,
      marginBottom: 20,
      padding: 3,
      borderRadius: C.radius.container,
      backgroundColor: C.muted,
      alignSelf: 'flex-start',
    },
    themeChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: C.radius.nav,
    },
    themeChipOn: { backgroundColor: C.card },
    themeTxt: { fontSize: C.type.label.size, fontWeight: '500', color: C.sub },
    themeTxtOn: { color: C.ink, fontWeight: '600' },
    prompt: {
      fontSize: C.type.label.size,
      fontWeight: '600',
      color: C.sub,
      marginBottom: 8,
    },
    list: { gap: 8 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.card,
      padding: 12,
      borderRadius: C.radius.container,
      borderWidth: 1,
      borderColor: C.border,
      gap: 10,
    },
    avatar: {
      width: 36,
      height: 36,
      borderRadius: C.radius.nav,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primarySoft,
    },
    avatarTxt: { color: C.onPrimarySoft, fontSize: C.type.h2.size, fontWeight: '700' },
    name: { fontSize: C.type.small.size, fontWeight: '600', color: C.ink },
    role: { fontSize: C.type.caption.size, color: C.sub, marginTop: 1 },
    arrow: { fontSize: C.type.h1.size, fontWeight: '600', color: C.sub, marginRight: 2 },
  });
