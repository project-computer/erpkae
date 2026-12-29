import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { typography } from '@erpkae/design-tokens';
import type { ReqStatus } from '../store/useErpStore';
import { useAppTheme, type AppTheme } from '../theme';

const statusMap = (C: AppTheme): Record<ReqStatus, { label: string; bg: string; fg: string }> => ({
  pending_admin: { label: 'Over Budget', bg: C.dangerSoft, fg: C.danger },
  pending_warehouse: { label: 'Pending', bg: C.warningSoft, fg: C.warning },
  approved: { label: 'Issued', bg: C.successSoft, fg: C.success },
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
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  text: { fontSize: typography.scale.label.size, fontWeight: '600' },
});
