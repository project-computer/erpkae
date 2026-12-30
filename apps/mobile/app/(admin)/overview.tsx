import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { RingChart } from '../../components/RingChart';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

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
        <View style={styles.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>งบประมาณคงเหลือ</Text>
            <Text style={[styles.big, left < 0 && { color: C.danger }]}>
              {left < 0 ? '-' : ''}฿{Math.abs(left).toLocaleString()}
            </Text>
            <Text style={shared.heroMeta}>
              ใช้ไป ฿{spent.toLocaleString()} จาก ฿{budget.toLocaleString()}
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <Icon name="wallet" size={22} color={C.primary} strokeWidth={1.8} />
          </View>
        </View>

        <View style={styles.ringsRow}>
          <RingChart
            pct={usedPct}
            value={`฿${Math.round(spent / 1000)}k / ${(budget / 1000).toFixed(0)}k`}
            label="ใช้งบแล้ว"
            color={usedPct > 85 ? C.danger : C.warning}
          />
          <View style={styles.vDivider} />
          <RingChart
            pct={workPct}
            value={`เหลือ ${daysLeft} วัน`}
            label="ความคืบหน้างาน"
            color={C.signal}
          />
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="alert" size={18} color={C.warning} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>รายการรออนุมัติ</Text>
          </View>
          <View
            style={[
              shared.countPill,
              pending.length > 0 && { backgroundColor: C.warningSoft, borderColor: C.warningSoft },
            ]}
          >
            <Text
              style={[
                shared.countPillTxt,
                pending.length > 0 && { color: C.warning },
              ]}
            >
              {pending.length}
            </Text>
          </View>
        </View>
        {pending.length === 0 ? (
          <View style={shared.emptyWrap}>
            <Icon name="checkCircle" size={26} color={C.success} strokeWidth={1.6} />
            <Text style={shared.empty}>ไม่มีรายการรออนุมัติ</Text>
          </View>
        ) : (
          pending.map((r, idx) => (
            <View
              key={r.id}
              style={[shared.rowItem, idx === pending.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={shared.itemTitle}>
                  {r.itemName} · ฿{r.totalCost.toLocaleString()}
                </Text>
                <Text style={shared.subTxt}>
                  {r.taskName} · {r.qty} {r.unit}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.approveBtn}
                activeOpacity={0.8}
                onPress={() => approveAdmin(r.id)}
                accessibilityRole="button"
                accessibilityLabel={`อนุมัติรายการ ${r.itemName}`}
              >
                <Icon name="check" size={14} color={C.onPrimary} strokeWidth={2.2} />
                <Text style={styles.approveTxt}>อนุมัติ</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="chart" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>งบประมาณตามงาน</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{tasks.length} งาน</Text>
          </View>
        </View>
        {tasks.length === 0 ? (
          <View style={shared.emptyWrap}>
            <Icon name="chart" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ยังไม่มีงาน</Text>
          </View>
        ) : (
          tasks.map((t, idx) => {
            const used = t.budget > 0 ? Math.round((t.actualCost / t.budget) * 100) : 0;
            return (
              <View
                key={t.id}
                style={[styles.taskRow, idx === tasks.length - 1 && shared.noBorder]}
              >
                <View style={styles.taskTop}>
                  <Text style={shared.itemTitle} numberOfLines={1}>
                    {t.name}
                  </Text>
                  <Text style={[styles.taskPct, used > 85 && { color: C.danger }]}>{used}%</Text>
                </View>
                <Text style={shared.subTxt}>
                  ฿{t.actualCost.toLocaleString()} / ฿{t.budget.toLocaleString()} · เสร็จ {t.progress}%
                </Text>
                <View style={shared.track}>
                  <View
                    style={[
                      shared.fill,
                      {
                        width: `${Math.min(100, used)}%`,
                        backgroundColor: used > 85 ? C.danger : C.signal,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    hero: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 12,
    },
    heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    heroIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primarySoft,
    },
    big: {
      fontSize: 30,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.6,
      color: C.ink,
      marginTop: 4,
      fontVariant: ['tabular-nums'],
    },
    ringsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: 14,
      marginTop: 14,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    vDivider: { width: 1, height: 84, backgroundColor: C.border, marginHorizontal: 10 },
    taskRow: {
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    taskTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    taskPct: {
      fontSize: 12,
      fontFamily: FONT_BOLD,
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
    approveBtn: {
      backgroundColor: C.primary,
      height: 36,
      paddingHorizontal: 12,
      borderRadius: 9,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    approveTxt: { fontSize: 12, fontFamily: FONT_BOLD, color: C.onPrimary },
  });
