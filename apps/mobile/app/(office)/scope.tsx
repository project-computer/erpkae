import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Icon } from '../../components/Icon';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function OfficeScopeScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const addTask = useErpStore((s) => s.addTask);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');

  const save = () => {
    const b = Number(budget);
    if (!name.trim() || b <= 0) return;
    addTask(name.trim(), b);
    setName('');
    setBudget('');
  };

  const totalBudget = tasks.reduce((sum, t) => sum + t.budget, 0);
  const totalActual = tasks.reduce((sum, t) => sum + t.actualCost, 0);
  const totalLeft = totalBudget - totalActual;
  const usedPct =
    totalBudget > 0 ? Math.min(100, Math.round((totalActual / totalBudget) * 100)) : 0;

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>งบประมาณคงเหลือ</Text>
            <Text style={[styles.heroValue, totalLeft < 0 && { color: C.danger }]}>
              ฿{totalLeft.toLocaleString()}
            </Text>
            <Text style={shared.heroMeta}>
              ใช้ไป ฿{totalActual.toLocaleString()} จาก ฿{totalBudget.toLocaleString()}
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <Icon name="wallet" size={22} color={C.primary} strokeWidth={1.8} />
          </View>
        </View>
        <View style={[shared.track, { marginTop: 14 }]}>
          <View
            style={[
              shared.fill,
              {
                width: `${usedPct}%`,
                backgroundColor: usedPct > 85 ? C.danger : C.signal,
              },
            ]}
          />
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="clipboard" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>เพิ่มงานและงบประมาณ</Text>
          </View>
        </View>
        <View style={shared.row}>
          <TextInput
            style={[shared.input, { flex: 1.4 }]}
            placeholder="ชื่องาน"
            placeholderTextColor={C.faint}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="งบประมาณ (฿)"
            placeholderTextColor={C.faint}
            keyboardType="numeric"
            value={budget}
            onChangeText={setBudget}
          />
        </View>
        <TouchableOpacity style={shared.primaryBtn} activeOpacity={0.85} onPress={save}>
          <Icon name="add" size={18} color={C.onPrimary} strokeWidth={2.2} />
          <Text style={shared.primaryBtnTxt}>เพิ่มเข้างาน</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="document" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>ขอบเขตงาน & BOQ</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{tasks.length}</Text>
          </View>
        </View>
        {tasks.length === 0 && (
          <View style={shared.emptyWrap}>
            <Icon name="document" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ยังไม่มีงาน</Text>
          </View>
        )}
        {tasks.map((t, idx) => {
          const remaining = t.budget - t.actualCost;
          const used = t.budget > 0 ? Math.min(100, Math.round((t.actualCost / t.budget) * 100)) : 0;
          return (
            <View
              key={t.id}
              style={[shared.rowItem, idx === tasks.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={styles.rowTop}>
                  <Text style={shared.itemTitle}>{t.name}</Text>
                  <Text style={styles.pct}>{used}%</Text>
                </View>
                <Text style={shared.subTxt}>
                  ฿{t.actualCost.toLocaleString()} / ฿{t.budget.toLocaleString()}
                </Text>
                <View style={shared.track}>
                  <View
                    style={[
                      shared.fill,
                      {
                        width: `${used}%`,
                        backgroundColor: remaining < 0 ? C.danger : C.signal,
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.remainingWrap}>
                <Text style={styles.remainingLabel}>คงเหลือ</Text>
                <Text
                  style={[
                    styles.remainingValue,
                    { color: remaining < 0 ? C.danger : C.ink },
                  ]}
                >
                  {remaining < 0 ? '-' : ''}฿{Math.abs(remaining).toLocaleString()}
                </Text>
              </View>
            </View>
          );
        })}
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
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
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
    heroValue: {
      fontSize: 30,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.6,
      color: C.ink,
      marginTop: 4,
      fontVariant: ['tabular-nums'],
    },
    rowTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    pct: { fontSize: 12, fontFamily: FONT_BOLD, color: C.sub, fontVariant: ['tabular-nums'] },
    remainingWrap: { alignItems: 'flex-end', flexShrink: 0 },
    remainingLabel: {
      fontSize: 10.5,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.5,
      textTransform: 'uppercase',
      color: C.faint,
    },
    remainingValue: {
      fontSize: 13,
      fontFamily: FONT_BOLD,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
  });
