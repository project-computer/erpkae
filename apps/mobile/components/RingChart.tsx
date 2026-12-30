import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { typography } from '@erpkae/design-tokens';
import { FONT_BOLD, useAppTheme } from '../theme';

interface Props {
  pct: number;
  label: string;
  value: string;
  color?: string;
  size?: number;
}

export function RingChart({ pct, label, value, color, size = 84 }: Props) {
  const C = useAppTheme();
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, pct)) / 100) * circ;

  return (
    <View style={styles.wrap} accessible accessibilityLabel={`${label}: ${pct}%, ${value}`}>
      <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.muted} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? C.signal}
            strokeWidth={stroke}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
        <Text style={[styles.pct, { color: C.ink }]}>{pct}%</Text>
      </View>
      <Text style={[styles.val, { color: C.ink }]}>{value}</Text>
      <Text style={[styles.lbl, { color: C.sub }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', flex: 1 },
  pct: {
    position: 'absolute',
    fontSize: typography.scale.h2.size,
    fontFamily: FONT_BOLD,
    fontVariant: ['tabular-nums'],
  },
  val: {
    fontSize: typography.scale.caption.size,
    fontFamily: FONT_BOLD,
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  lbl: {
    fontSize: typography.scale.label.size,
    fontFamily: FONT_BOLD,
    letterSpacing: 0.2,
    marginTop: 2,
  },
});
