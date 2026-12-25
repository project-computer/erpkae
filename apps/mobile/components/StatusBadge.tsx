import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { typography } from '@erpkae/design-tokens';
import type { ReqStatus } from '../store/useErpStore';
import { useAppTheme, type AppTheme } from '../theme';

const statusMap = (C: AppTheme): Record<ReqStatus, { label: string; bg: string; fg: string }> => ({
  pending_admin: { label: 'Over Budget', bg: C.dangerSoft, fg: C.danger },
  pending_warehouse: { label: 'Pending', bg: C.warmSoft, fg: C.warm },
  approved: { label: 'Issued', bg: C.sageSoft, fg: C.accentStrong },
});

export function StatusBadge({ status }: { status: ReqStatus }) {
  const C = useAppTheme();
  const s = statusMap(C)[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  text: { fontSize: typography.scale.label.size, fontWeight: '700' },
});
