import { Tabs, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type ColorValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from './BrandMark';
import { Icon, type IconName } from './Icon';
import { ThemeCycleButton } from './ThemeControl';
import { ROLE_META } from '../roles';
import type { Role } from '../store/useErpStore';
import { FONT_REGULAR, FONT_BOLD, useAppTheme, type AppTheme } from '../theme';

type Props = {
  title: string;
  role: Role;
  children: React.ReactNode;
};

/**
 * Shared workspace chrome: a compact app bar with the role-tinted mark,
 * workspace title, account line, icon-only theme cycle + switch-account buttons,
 * and an icon tab bar with a soft pill behind the active tab.
 */
export function WorkspaceTabs({ title, role, children }: Props) {
  const router = useRouter();
  const C = useAppTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const meta = ROLE_META[role];
  const tone = meta.tone(C);
  const account = `${meta.name} · ${meta.title}`;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.top}>
        <BrandMark size={36} icon={meta.icon} tone={tone} />
        <View style={styles.heading}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.account} numberOfLines={1}>
            {account}
          </Text>
        </View>
        <View style={styles.actions}>
          <ThemeCycleButton />
          <Pressable
            onPress={() => router.replace('/')}
            accessibilityRole="button"
            accessibilityLabel="สลับบัญชี"
            hitSlop={6}
            style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
          >
            <Icon name="transfer" size={18} color={C.ink} strokeWidth={1.8} />
          </Pressable>
        </View>
      </View>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: C.primary,
          tabBarInactiveTintColor: C.sub,
          tabBarStyle: {
            backgroundColor: C.card,
            borderTopColor: C.border,
            height: 64,
            paddingTop: 7,
            paddingBottom: 6,
          },
          tabBarItemStyle: { paddingVertical: 0 },
          tabBarLabelStyle: { fontSize: 11, fontFamily: FONT_BOLD, letterSpacing: 0.1 },
          tabBarIconStyle: { marginTop: 0 },
        }}
      >
        {children}
      </Tabs>
    </SafeAreaView>
  );
}

function TabBarIcon({
  name,
  color,
  focused,
}: {
  name: IconName;
  color: ColorValue;
  focused: boolean;
}) {
  const C = useAppTheme();
  return (
    <View style={[tabStyles.pill, focused && { backgroundColor: C.primarySoft }]}>
      <Icon
        name={name}
        size={20}
        color={typeof color === 'string' ? color : C.sub}
        strokeWidth={focused ? 2 : 1.6}
      />
    </View>
  );
}

/** Build a `tabBarIcon` option for `<Tabs.Screen>` using our semantic icon set. */
export function tabIcon(name: IconName) {
  return function WorkspaceTabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <TabBarIcon name={name} color={color} focused={focused} />;
  };
}

const tabStyles = StyleSheet.create({
  pill: {
    width: 46,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.bg },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: C.bg,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    heading: { flex: 1, minWidth: 0 },
    title: {
      fontSize: 17,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.2,
      color: C.ink,
    },
    account: { fontFamily: FONT_REGULAR,
      fontSize: 12, color: C.sub, marginTop: 1 },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    actionBtn: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
    },
    actionBtnPressed: { backgroundColor: C.raised, opacity: 0.9 },
  });
