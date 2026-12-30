import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { formatTHB, remainingBudget, wouldExceedBudget } from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_REGULAR, FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function SiteRequestScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const inventory = useErpStore((s) => s.inventory);
  const reqs = useErpStore((s) => s.reqs);
  const submitReq = useErpStore((s) => s.submitReq);

  const priced = useMemo(() => inventory.filter((i) => i.price > 0), [inventory]);
  const [taskId, setTaskId] = useState(tasks[0]?.id ?? '');
  const [itemId, setItemId] = useState(priced[0]?.id ?? '');
  const [qty, setQty] = useState(10);

  // Derive the active selection during render instead of repairing state in an
  // effect, so a removed/renamed record can never leave a stale id behind.
  const selectedTask = tasks.find((t) => t.id === taskId) ?? tasks[0];
  const selectedItem = priced.find((i) => i.id === itemId) ?? priced[0];
  const activeTaskId = selectedTask?.id ?? '';
  const activeItemId = selectedItem?.id ?? '';

  const totalCost = (selectedItem?.price ?? 0) * qty;
  const remaining = selectedTask ? remainingBudget(selectedTask, reqs) : 0;
  const overBudget = selectedTask ? wouldExceedBudget(selectedTask, reqs, totalCost) : false;
  const insufficient = selectedItem ? qty > selectedItem.stock : false;

  const handleSend = () => {
    const res = submitReq(activeTaskId, activeItemId, qty);
    if (res === 'invalid') {
      Alert.alert('จำนวนไม่ถูกต้อง');
      return;
    }
    if (res === 'insufficient') {
      Alert.alert(
        'สต็อกไม่พอ',
        selectedItem
          ? `เหลือในสต็อกเพียง ${selectedItem.stock} ${selectedItem.unit}`
          : undefined
      );
      return;
    }
    setQty(1);
    Alert.alert(res === 'over_budget' ? 'ส่งขออนุมัติแล้ว' : 'ส่งให้คลังสินค้าแล้ว');
  };

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.hero}>
        <View style={styles.summaryTop}>
          <View style={shared.iconTile}>
            <Icon name="cart" size={21} color={C.onPrimarySoft} strokeWidth={1.8} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={shared.heroKicker}>ค่าใช้จ่ายประมาณการ</Text>
            <Text style={styles.summaryValue}>{formatTHB(totalCost)}</Text>
            <Text style={shared.heroMeta} numberOfLines={1}>
              {qty} {selectedItem?.unit ?? ''} · {selectedItem?.name ?? 'ยังไม่เลือกวัสดุ'}
            </Text>
          </View>
          <View
            style={[
              styles.budgetPill,
              { backgroundColor: overBudget ? C.dangerSoft : C.successSoft },
            ]}
          >
            <Icon
              name={overBudget ? 'alert' : 'checkCircle'}
              size={13}
              color={overBudget ? C.danger : C.success}
              strokeWidth={1.9}
            />
            <Text style={[styles.budgetPillTxt, { color: overBudget ? C.danger : C.success }]}>
              {overBudget ? 'เกินงบประมาณ' : 'อยู่ในงบประมาณ'}
            </Text>
          </View>
        </View>
        <View style={styles.budgetRow}>
          <Text style={styles.budgetLabel}>{selectedTask?.name ?? 'งาน'} · งบคงเหลือ</Text>
          <Text style={[styles.budgetAmount, { color: remaining < 0 ? C.danger : C.ink }]}>
            {formatTHB(remaining)}
          </Text>
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.stepRow}>
          <View style={shared.stepNum}>
            <Text style={shared.stepNumTxt}>1</Text>
          </View>
          <Text style={shared.stepLabel}>งาน</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={shared.chips}>
          {tasks.map((t) => (
            <TouchableOpacity
              key={t.id}
              activeOpacity={0.8}
              onPress={() => setTaskId(t.id)}
              style={[shared.chip, selectedTask?.id === t.id && shared.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedTask?.id === t.id }}
            >
              <Text style={[shared.chipTxt, selectedTask?.id === t.id && shared.chipTxtOn]}>
                {t.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={shared.stepRow}>
          <View style={shared.stepNum}>
            <Text style={shared.stepNumTxt}>2</Text>
          </View>
          <Text style={shared.stepLabel}>วัสดุ</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={shared.chips}>
          {priced.map((i) => (
            <TouchableOpacity
              key={i.id}
              activeOpacity={0.8}
              onPress={() => setItemId(i.id)}
              style={[shared.chip, selectedItem?.id === i.id && shared.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedItem?.id === i.id }}
            >
              <Text style={[shared.chipTxt, selectedItem?.id === i.id && shared.chipTxtOn]}>
                {i.name} · {i.stock}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={shared.stepRow}>
          <View style={shared.stepNum}>
            <Text style={shared.stepNumTxt}>3</Text>
          </View>
          <Text style={shared.stepLabel}>จำนวน</Text>
        </View>
        <View style={shared.stepper}>
          <TouchableOpacity
            style={shared.stepBtn}
            activeOpacity={0.7}
            onPress={() => setQty(Math.max(1, qty - 5))}
            accessibilityLabel="ลด 5"
          >
            <Text style={shared.stepTxt}>-5</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={shared.stepBtn}
            activeOpacity={0.7}
            onPress={() => setQty(Math.max(1, qty - 1))}
            accessibilityLabel="ลด 1"
          >
            <Icon name="minus" size={16} color={C.ink} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={shared.qtyVal}>
            {qty} <Text style={shared.qtyUnit}>{selectedItem?.unit}</Text>
          </Text>
          <TouchableOpacity
            style={shared.stepBtn}
            activeOpacity={0.7}
            onPress={() => setQty(qty + 1)}
            accessibilityLabel="เพิ่ม 1"
          >
            <Icon name="add" size={16} color={C.ink} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={shared.stepBtn}
            activeOpacity={0.7}
            onPress={() => setQty(qty + 5)}
            accessibilityLabel="เพิ่ม 5"
          >
            <Text style={shared.stepTxt}>+5</Text>
          </TouchableOpacity>
        </View>

        {selectedItem && (
          <View style={styles.stockHint}>
            <Icon
              name={insufficient ? 'alert' : 'box'}
              size={14}
              color={insufficient ? C.danger : C.sub}
              strokeWidth={1.8}
            />
            <Text style={[styles.stockHintTxt, insufficient && { color: C.danger }]}>
              {insufficient
                ? `เหลือในสต็อกเพียง ${selectedItem.stock} ${selectedItem.unit}`
                : `มีในสต็อก ${selectedItem.stock} ${selectedItem.unit} · หน่วยละ ${formatTHB(selectedItem.price)}`}
            </Text>
          </View>
        )}

        <TouchableOpacity style={shared.primaryBtn} activeOpacity={0.85} onPress={handleSend}>
          <Icon name="cartCheck" size={18} color={C.onPrimary} strokeWidth={1.9} />
          <Text style={shared.primaryBtnTxt}>ส่งคำขอเบิกวัสดุ</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="clipboard" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>คำขอล่าสุด</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{reqs.length}</Text>
          </View>
        </View>
        {reqs.length === 0 ? (
          <View style={shared.emptyWrap}>
            <Icon name="clipboard" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ยังไม่มีคำขอ</Text>
          </View>
        ) : (
          reqs.map((r, idx) => (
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
          ))
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    summaryValue: {
      fontSize: 24,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.4,
      color: C.ink,
      marginTop: 1,
      fontVariant: ['tabular-nums'],
    },
    budgetPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 999,
    },
    budgetPillTxt: { fontSize: 10.5, fontFamily: FONT_BOLD },
    budgetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    budgetLabel: { fontFamily: FONT_REGULAR, fontSize: 12, color: C.sub },
    budgetAmount: { fontSize: 13, fontFamily: FONT_BOLD, fontVariant: ['tabular-nums'] },
    stockHint: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: -4,
      marginBottom: 12,
    },
    stockHintTxt: { fontFamily: FONT_REGULAR, fontSize: 12, color: C.sub },
  });
