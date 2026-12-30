import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { useErpStore } from '../store/useErpStore';
import { useAppTheme, type AppTheme, type ThemeMode } from '../theme';

const OPTIONS: { id: ThemeMode; icon: IconName; label: string }[] = [
  { id: 'system', icon: 'monitor', label: 'ธีมตามระบบ' },
  { id: 'light', icon: 'sun', label: 'ธีมสว่าง' },
  { id: 'dark', icon: 'moon', label: 'ธีมมืด' },
];

const NEXT: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };

/** Three icon-only segments (system / light / dark). No visible words. */
export function ThemeSegmentedControl() {
  const C = useAppTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const mode = useErpStore((s) => s.themeMode);
  const setMode = useErpStore((s) => s.setThemeMode);

  return (
    <View
      style={styles.group}
      accessibilityRole="radiogroup"
      accessibilityLabel="ธีม"
    >
      {OPTIONS.map((opt) => {
        const on = mode === opt.id;
        return (
          <Pressable
            key={opt.id}
            onPress={() => setMode(opt.id)}
            accessibilityRole="button"
            accessibilityLabel={opt.label}
            accessibilityState={{ selected: on }}
            hitSlop={4}
            style={({ pressed }) => [
              styles.segment,
              on && styles.segmentOn,
              pressed && styles.pressed,
            ]}
          >
            <Icon
              name={opt.icon}
              size={18}
              color={on ? C.primary : C.sub}
              strokeWidth={on ? 1.9 : 1.6}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/** One icon-only button that cycles system -> light -> dark. Used in workspace headers. */
export function ThemeCycleButton() {
  const C = useAppTheme();
  const styles = useMemo(() => makeStyles(C), [C]);
  const mode = useErpStore((s) => s.themeMode);
  const setMode = useErpStore((s) => s.setThemeMode);
  const current = OPTIONS.find((o) => o.id === mode) ?? OPTIONS[0];

  return (
    <Pressable
      onPress={() => setMode(NEXT[mode])}
      accessibilityRole="button"
      accessibilityLabel={`${current.label} แตะเพื่อเปลี่ยนธีม`}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
    >
      <Icon name={current.icon} size={18} color={C.ink} strokeWidth={1.8} />
    </Pressable>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    group: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 3,
      borderRadius: 999,
      backgroundColor: C.raised,
      borderWidth: 1,
      borderColor: C.border,
    },
    segment: {
      width: 36,
      height: 32,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: 'transparent',
    },
    segmentOn: {
      backgroundColor: C.card,
      borderColor: C.border,
    },
    iconButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
    },
    iconButtonPressed: {
      backgroundColor: C.raised,
      opacity: 0.9,
    },
    pressed: { opacity: 0.7 },
  });
