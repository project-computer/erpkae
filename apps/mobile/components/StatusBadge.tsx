import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ReqStatus } from '../store/useErpStore';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../theme';

const statusMap = (C: AppTheme): Record<ReqStatus, { label: string; bg: string; fg: string }> => ({
  pending_admin: { label: 'รออนุมัติ', bg: C.dangerSoft, fg: C.danger },
  pending_warehouse: { label: 'รอจ่าย', bg: C.warningSoft, fg: C.warning },
  approved: { label: 'จ่ายแล้ว', bg: C.successSoft, fg: C.success },
});

export function StatusBadge({ status }: { status: ReqStatus }) {
  const C = useAppTheme();
  const s = statusMap(C)[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <View style={[styles.dot, { backgroundColor: s.fg }]} />
      <Text style={[styles.text, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 11, fontFamily: FONT_BOLD },
});
