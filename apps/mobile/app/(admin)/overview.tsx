import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { RingChart } from '../../components/RingChart';
import { formatTHB, summarizeBudget } from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function AdminOverviewScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const reqs = useErpStore((s) => s.reqs);
  const daysLeft = useErpStore((s) => s.daysLeft);
  const approveAdmin = useErpStore((s) => s.approveAdmin);

  const { budget, actual, remaining, usedPct, workPct } = useMemo(
    () => summarizeBudget(tasks),
    [tasks]
  );
  const pending = useMemo(() => reqs.filter((r) => r.status === 'pending_admin'), [reqs]);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.hero}>
        <View style={shared.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>งบประมาณคงเหลือ</Text>
            <Text style={[shared.heroValue, remaining < 0 && { color: C.danger }]}>
              {formatTHB(remaining)}
            </Text>
            <Text style={shared.heroMeta}>
              ใช้ไป {formatTHB(actual)} จาก {formatTHB(budget)}
            </Text>
          </View>
          <View style={shared.iconTile}>
            <Icon name="wallet" size={22} color={C.primary} strokeWidth={1.8} />
          </View>
        </View>

        <View style={styles.ringsRow}>
          <RingChart
            pct={usedPct}
            value={`฿${Math.round(actual / 1000)}k / ${(budget / 1000).toFixed(0)}k`}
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
                  {r.itemName} · {formatTHB(r.totalCost)}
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
                  {formatTHB(t.actualCost)} / {formatTHB(t.budget)} · เสร็จ {t.progress}%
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
