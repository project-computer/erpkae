import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RingChart } from '../../components/RingChart';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme, type AppTheme } from '../../theme';

export default function AdminOverviewScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const reqs = useErpStore((s) => s.reqs);
  const daysLeft = useErpStore((s) => s.daysLeft);
  const approveAdmin = useErpStore((s) => s.approveAdmin);

  const { budget, spent, left, usedPct, workPct } = useMemo(() => {
    const b = tasks.reduce((sum, t) => sum + t.budget, 0);
    const sp = tasks.reduce((sum, t) => sum + t.actualCost, 0);
    const uPct = b > 0 ? Math.min(100, Math.round((sp / b) * 100)) : 0;
    const wPct =
      tasks.length > 0
        ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length)
        : 0;
    return { budget: b, spent: sp, left: b - sp, usedPct: uPct, workPct: wPct };
  }, [tasks]);

  const pending = reqs.filter((r) => r.status === 'pending_admin');

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <Text style={shared.kicker}>REMAINING BUDGET</Text>
        <Text style={[styles.big, left < 0 && { color: C.danger }]}>
          ฿{left.toLocaleString()}
        </Text>

        <View style={styles.ringsRow}>
          <RingChart
            pct={usedPct}
            value={`฿${Math.round(spent / 1000)}k / ${(budget / 1000).toFixed(0)}k`}
            label="BUDGET USED"
            color={usedPct > 85 ? C.danger : C.warning}
          />
          <View style={styles.vDivider} />
          <RingChart
            pct={workPct}
            value={`${daysLeft}d Left`}
            label="WORK PROGRESS"
            color={C.signal}
          />
        </View>
      </View>

      <View style={[shared.card, pending.length > 0 && { borderColor: C.warning }]}>
        <Text style={shared.cardTitle}>Over-Budget Approvals</Text>
        {pending.length === 0 ? (
          <Text style={shared.empty}>No pending approvals</Text>
        ) : (
          pending.map((r, idx) => (
            <View
              key={r.id}
              style={[shared.rowItem, idx === pending.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={shared.itemTitle}>
                  {r.itemName} · ฿{r.totalCost.toLocaleString()}
                </Text>
                <Text style={shared.subTxt}>{r.taskName}</Text>
              </View>
              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => approveAdmin(r.id)}
                accessibilityLabel={`อนุมัติใบเบิก ${r.itemName}`}
              >
                <Text style={styles.approveTxt}>Approve</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    hero: {
      backgroundColor: C.card,
      borderRadius: C.radius.hero,
      padding: 16,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 10,
    },
    big: {
      fontSize: C.type.hero.size,
      fontWeight: '700',
      color: C.ink,
      marginTop: 2,
      marginBottom: 14,
      fontVariant: ['tabular-nums'],
    },
    ringsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    vDivider: { width: 1, height: 84, backgroundColor: C.border, marginHorizontal: 10 },
    approveBtn: {
      backgroundColor: C.primary,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: C.radius.control,
    },
    approveTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.onPrimary },
  });
