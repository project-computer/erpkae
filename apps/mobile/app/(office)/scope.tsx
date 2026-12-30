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
import { formatTHB, isPositiveAmount, sanitizeAmountInput, summarizeBudget } from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function OfficeScopeScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const addTask = useErpStore((s) => s.addTask);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');

  const save = () => {
    const trimmedName = name.trim();
    const amount = Number(budget);
    if (!trimmedName || !isPositiveAmount(amount)) return;
    addTask(trimmedName, amount);
    setName('');
    setBudget('');
  };

  const {
    budget: totalBudget,
    actual: totalActual,
    remaining: totalLeft,
    usedPct,
  } = useMemo(() => summarizeBudget(tasks), [tasks]);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={shared.hero}>
        <View style={shared.heroTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>งบประมาณคงเหลือ</Text>
            <Text style={[shared.heroValue, totalLeft < 0 && { color: C.danger }]}>
              {formatTHB(totalLeft)}
            </Text>
            <Text style={shared.heroMeta}>
              ใช้ไป {formatTHB(totalActual)} จาก {formatTHB(totalBudget)}
            </Text>
          </View>
          <View style={shared.iconTile}>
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
            onChangeText={(text) => setBudget(sanitizeAmountInput(text))}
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
                  {formatTHB(t.actualCost)} / {formatTHB(t.budget)}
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
                  {formatTHB(remaining)}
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
