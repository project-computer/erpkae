import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { formatTHB, summarizeBudget } from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function SiteProgressScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const reqs = useErpStore((s) => s.reqs);
  const daysLeft = useErpStore((s) => s.daysLeft);
  const bumpProgress = useErpStore((s) => s.bumpProgress);

  const overall = useMemo(() => summarizeBudget(tasks).workPct, [tasks]);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.hero}>
        <View style={shared.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>ความคืบหน้ารวม</Text>
            <Text style={shared.heroValue}>{overall}%</Text>
            <Text style={shared.heroMeta}>
              {tasks.length} งาน · เหลือ {daysLeft} วัน
            </Text>
          </View>
          <View style={shared.iconTile}>
            <Icon name="progress" size={22} color={C.primary} strokeWidth={1.8} />
          </View>
        </View>
        <View style={[shared.track, { marginTop: 14 }]}>
          <View
            style={[
              shared.fill,
              {
                width: `${overall}%`,
                backgroundColor: overall >= 100 ? C.success : C.signal,
              },
            ]}
          />
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="clipboard" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>งาน</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{tasks.length} งาน</Text>
          </View>
        </View>
        {tasks.map((t, idx) => (
          <View
            key={t.id}
            style={[styles.taskRow, idx === tasks.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.taskTop}>
                <Text style={shared.itemTitle}>{t.name}</Text>
                <Text style={styles.pct}>{t.progress}%</Text>
              </View>
              <View style={shared.track}>
                <View
                  style={[
                    shared.fill,
                    {
                      width: `${t.progress}%`,
                      backgroundColor: t.progress >= 100 ? C.success : C.signal,
                    },
                  ]}
                />
              </View>
            </View>
            <TouchableOpacity
              style={styles.plusBtn}
              activeOpacity={0.75}
              onPress={() => bumpProgress(t.id, 10)}
              accessibilityRole="button"
              accessibilityLabel={`เพิ่มความคืบหน้า ${t.name} 10 เปอร์เซ็นต์`}
            >
              <Icon name="add" size={14} color={C.onPrimarySoft} strokeWidth={2.2} />
              <Text style={styles.plusTxt}>10%</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="cart" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>คำขอของฉัน</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{reqs.length}</Text>
          </View>
        </View>
        {reqs.length === 0 && (
          <View style={shared.emptyWrap}>
            <Icon name="clipboard" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ยังไม่มีคำขอ</Text>
          </View>
        )}
        {reqs.map((r, idx) => (
          <View
            key={r.id}
            style={[shared.rowItem, idx === reqs.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={shared.itemTitle}>
                {r.itemName} · {r.qty} {r.unit}
              </Text>
              <Text style={shared.subTxt}>
                {r.taskName} · {formatTHB(r.totalCost)}
              </Text>
            </View>
            <StatusBadge status={r.status} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    taskRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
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
    pct: {
      fontSize: 12,
      fontFamily: FONT_BOLD,
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
    plusBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      height: 36,
      paddingHorizontal: 10,
      borderRadius: 9,
      backgroundColor: C.primarySoft,
    },
    plusTxt: { fontSize: 12, fontFamily: FONT_BOLD, color: C.onPrimarySoft },
  });
