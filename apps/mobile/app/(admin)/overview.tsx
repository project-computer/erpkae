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
            color={usedPct > 85 ? C.danger : C.warm}
          />
          <View style={styles.vDivider} />
          <RingChart
            pct={workPct}
            value={`${daysLeft}d Left`}
            label="WORK PROGRESS"
            color={C.accent}
          />
        </View>
      </View>

      <View style={[shared.card, pending.length > 0 && { borderColor: C.warm }]}>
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
                style={[shared.issueBtn, { backgroundColor: C.warm }]}
                onPress={() => approveAdmin(r.id)}
                accessibilityLabel={`อนุมัติใบเบิก ${r.itemName}`}
              >
                <Text style={shared.issueBtnTxt}>Approve</Text>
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
      padding: 20,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 12,
    },
    big: {
      fontSize: C.type.hero.size,
      fontWeight: '700',
      color: C.ink,
      marginTop: 4,
      marginBottom: 18,
      fontVariant: ['tabular-nums'],
    },
    ringsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    vDivider: { width: 1, height: 90, backgroundColor: C.border, marginHorizontal: 12 },
  });
