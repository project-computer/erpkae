import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { FONT_REGULAR, FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function AdminVarianceScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const totalBudget = tasks.reduce((s, t) => s + t.budget, 0);
  const totalActual = tasks.reduce((s, t) => s + t.actualCost, 0);
  const usedPct = totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0;
  const net = totalBudget - totalActual;

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.summary}>
        <View style={styles.summaryTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>ส่วนต่างสุทธิ</Text>
            <Text style={[styles.summaryValue, net < 0 && { color: C.danger }]}>
              {net < 0 ? '-' : ''}฿{Math.abs(net).toLocaleString()}
            </Text>
            <Text style={shared.heroMeta}>
              {tasks.length} งาน · ใช้งบแล้ว {usedPct}%
            </Text>
          </View>
          <View style={styles.summaryIcon}>
            <Icon name="chart" size={22} color={C.primary} strokeWidth={1.8} />
          </View>
        </View>
        <View style={styles.statsRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.statLabel}>งบประมาณรวม</Text>
            <Text style={styles.statValue}>฿{totalBudget.toLocaleString()}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.statLabel}>ใช้จ่ายจริง</Text>
            <Text style={styles.statValue}>฿{totalActual.toLocaleString()}</Text>
          </View>
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="chart" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>งบประมาณเทียบใช้จริง</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>ใช้งบแล้ว {usedPct}%</Text>
          </View>
        </View>

        <View style={styles.usageRow}>
          <Text style={styles.usageLabel}>ใช้งบประมาณรวมแล้ว</Text>
          <Text style={[styles.usagePct, usedPct > 85 && { color: C.danger }]}>{usedPct}%</Text>
        </View>
        <View style={[shared.track, { marginTop: 6, marginBottom: 16 }]}>
          <View
            style={[
              shared.fill,
              {
                width: `${Math.min(100, usedPct)}%`,
                backgroundColor: usedPct > 85 ? C.danger : C.signal,
              },
            ]}
          />
        </View>

        {tasks.length === 0 ? (
          <View style={shared.emptyWrap}>
            <Icon name="chart" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ยังไม่มีงานให้เปรียบเทียบ</Text>
          </View>
        ) : (
          <>
            <View style={styles.tableHead}>
              <Text style={[styles.cellName, styles.headTxt]}>งาน</Text>
              <Text style={[styles.cellNum, styles.headTxt]}>งบประมาณ</Text>
              <Text style={[styles.cellNum, styles.headTxt]}>ใช้จริง</Text>
              <Text style={[styles.cellNum, styles.headTxt]}>ส่วนต่าง</Text>
            </View>

            {tasks.map((t, idx) => {
              const diff = t.budget - t.actualCost;
              return (
                <View
                  key={t.id}
                  style={[
                    styles.tableRow,
                    idx === tasks.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View style={styles.cellName}>
                    <Text style={styles.taskName} numberOfLines={1}>
                      {t.name}
                    </Text>
                    <Text style={styles.taskSub}>เสร็จ {t.progress}%</Text>
                  </View>
                  <Text style={[styles.cellNum, styles.monoTxt]}>
                    ฿{(t.budget / 1000).toFixed(0)}k
                  </Text>
                  <Text style={[styles.cellNum, styles.monoTxt]}>
                    ฿{(t.actualCost / 1000).toFixed(0)}k
                  </Text>
                  <Text
                    style={[
                      styles.cellNum,
                      styles.bold,
                      { color: diff < 0 ? C.danger : C.success },
                    ]}
                  >
                    {diff < 0 ? '-' : ''}฿{Math.abs(diff).toLocaleString()}
                  </Text>
                </View>
              );
            })}

            <View style={styles.totalRow}>
              <View>
                <Text style={styles.totalLabel}>ส่วนต่างสุทธิ</Text>
                <Text style={shared.subTxt}>
                  งบ ฿{totalBudget.toLocaleString()} · ใช้จริง ฿{totalActual.toLocaleString()}
                </Text>
              </View>
              <Text style={[styles.totalVal, { color: net < 0 ? C.danger : C.success }]}>
                {net < 0 ? '-' : ''}฿{Math.abs(net).toLocaleString()}
              </Text>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    summary: {
      backgroundColor: C.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    summaryTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    summaryIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primarySoft,
    },
    summaryValue: {
      fontSize: 30,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.6,
      color: C.ink,
      marginTop: 4,
      fontVariant: ['tabular-nums'],
    },
    statsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    statLabel: { fontFamily: FONT_REGULAR,
      fontSize: 11, color: C.sub },
    statValue: {
      fontSize: 15,
      fontFamily: FONT_BOLD,
      color: C.ink,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    statDivider: { width: 1, height: 30, backgroundColor: C.border },
    usageRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    usageLabel: { fontFamily: FONT_REGULAR,
      fontSize: 12, color: C.sub },
    usagePct: { fontSize: 12.5, fontFamily: FONT_BOLD, color: C.ink, fontVariant: ['tabular-nums'] },
    tableHead: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: C.raised,
    },
    headTxt: {
      fontSize: 10.5,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      color: C.sub,
    },
    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    cellName: { flex: 1.45, minWidth: 0, paddingRight: 8 },
    cellNum: {
      flex: 1,
      textAlign: 'right',
      fontFamily: FONT_REGULAR,
      fontSize: 12,
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
    taskName: { fontSize: 13.5, fontFamily: FONT_BOLD, color: C.ink },
    taskSub: { fontFamily: FONT_REGULAR,
      fontSize: 11, color: C.sub, marginTop: 1 },
    monoTxt: { fontFamily: FONT_BOLD },
    bold: { fontFamily: FONT_BOLD },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 8,
      paddingTop: 14,
    },
    totalLabel: { fontSize: 13, fontFamily: FONT_BOLD, color: C.ink },
    totalVal: { fontSize: 16, fontFamily: FONT_BOLD, fontVariant: ['tabular-nums'] },
  });
