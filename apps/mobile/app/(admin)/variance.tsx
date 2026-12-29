import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme, type AppTheme } from '../../theme';

export default function AdminVarianceScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const totalBudget = tasks.reduce((s, t) => s + t.budget, 0);
  const totalActual = tasks.reduce((s, t) => s + t.actualCost, 0);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.card}>
        <Text style={shared.cardTitle}>Budget vs Actual</Text>

        <View style={styles.tableHead}>
          <Text style={[styles.cellName, styles.headTxt]}>Task</Text>
          <Text style={[styles.cellNum, styles.headTxt]}>Budget</Text>
          <Text style={[styles.cellNum, styles.headTxt]}>Actual</Text>
          <Text style={[styles.cellNum, styles.headTxt]}>Variance</Text>
        </View>

        {tasks.map((t, idx) => {
          const diff = t.budget - t.actualCost;
          return (
            <View
              key={t.id}
              style={[styles.tableRow, idx === tasks.length - 1 && { borderBottomWidth: 0 }]}
            >
              <View style={styles.cellName}>
                <Text style={shared.itemTitle} numberOfLines={1}>
                  {t.name}
                </Text>
                <Text style={shared.subTxt}>{t.progress}% done</Text>
              </View>
              <Text style={[styles.cellNum, styles.monoTxt]}>฿{(t.budget / 1000).toFixed(0)}k</Text>
              <Text style={[styles.cellNum, styles.monoTxt]}>
                ฿{(t.actualCost / 1000).toFixed(0)}k
              </Text>
              <Text
                style={[
                  styles.cellNum,
                  styles.monoTxt,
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
          <Text style={styles.totalLabel}>Total</Text>
          <Text
            style={[
              styles.totalVal,
              { color: totalBudget - totalActual < 0 ? C.danger : C.ink },
            ]}
          >
            ฿{(totalBudget - totalActual).toLocaleString()}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    tableHead: {
      flexDirection: 'row',
      paddingBottom: 7,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    headTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.sub },
    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    cellName: { flex: 1.4, minWidth: 0, paddingRight: 8 },
    cellNum: {
      flex: 1,
      textAlign: 'right',
      fontSize: C.type.caption.size,
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
    monoTxt: { fontWeight: '600' },
    bold: { fontWeight: '700' },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      paddingTop: 12,
    },
    totalLabel: { fontSize: C.type.small.size, fontWeight: '600', color: C.sub },
    totalVal: { fontSize: C.type.h1.size, fontWeight: '700', fontVariant: ['tabular-nums'] },
  });
