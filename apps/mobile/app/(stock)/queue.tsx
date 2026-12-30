import React, { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { formatTHB } from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_REGULAR, FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function WarehouseQueueScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const styles = useMemo(() => makeStyles(C), [C]);
  const reqs = useErpStore((s) => s.reqs);
  const inventory = useErpStore((s) => s.inventory);
  const issueStock = useErpStore((s) => s.issueStock);

  const { pending, stockValue } = useMemo(() => {
    let value = 0;
    for (const item of inventory) value += item.stock * item.price;
    return {
      pending: reqs.filter((r) => r.status === 'pending_warehouse'),
      stockValue: value,
    };
  }, [reqs, inventory]);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroKicker}>รอจ่ายวัสดุ</Text>
          <Text style={styles.heroNum}>{pending.length}</Text>
          <Text style={styles.heroSub}>
            {pending.length === 0
              ? 'จ่ายครบทุกคำขอแล้ว'
              : 'คำขอที่รอจ่ายออกจากคลัง'}
          </Text>
        </View>
        <View style={styles.heroIcon}>
          <Icon name="inbox" size={24} color={C.primary} strokeWidth={1.8} />
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="clipboard" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>คิวจ่ายวัสดุ</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{pending.length}</Text>
          </View>
        </View>
        {pending.length === 0 ? (
          <View style={shared.emptyWrap}>
            <Icon name="checkCircle" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ไม่มีคำขอรอจ่าย</Text>
          </View>
        ) : (
          pending.map((r, idx) => (
            <View
              key={r.id}
              style={[shared.rowItem, idx === pending.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={shared.itemTitle}>
                  {r.itemName} · {r.qty} {r.unit}
                </Text>
                <Text style={shared.subTxt}>
                  {r.taskName} · {formatTHB(r.totalCost)}
                </Text>
              </View>
              <TouchableOpacity
                style={shared.issueBtn}
                activeOpacity={0.8}
                onPress={() => {
                  if (!issueStock(r.id)) Alert.alert('สต็อกไม่พอ');
                }}
                accessibilityRole="button"
                accessibilityLabel={`จ่ายวัสดุ ${r.itemName} จำนวน ${r.qty} ${r.unit}`}
              >
                <Icon name="check" size={14} color={C.onPositive} strokeWidth={2.2} />
                <Text style={shared.issueBtnTxt}>จ่าย</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="box" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>ระดับสต็อก</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{inventory.length} รายการ</Text>
          </View>
        </View>
        {inventory.length === 0 ? (
          <View style={shared.emptyWrap}>
            <Icon name="box" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ไม่มีวัสดุในสต็อก</Text>
          </View>
        ) : (
          inventory.map((i, idx) => (
            <View
              key={i.id}
              style={[shared.rowItem, idx === inventory.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={shared.itemTitle}>{i.name}</Text>
                <Text style={shared.subTxt}>
                  {formatTHB(i.price)} / {i.unit}
                </Text>
              </View>
              <Text style={shared.stockPill}>
                {i.stock} {i.unit}
              </Text>
            </View>
          ))
        )}
        <View style={styles.valueRow}>
          <Text style={styles.valueLabel}>มูลค่าสต็อกคงเหลือ</Text>
          <Text style={styles.valueAmount}>{formatTHB(stockValue)}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    hero: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: C.primarySoft,
      borderRadius: 16,
      padding: 18,
      marginBottom: 12,
    },
    heroKicker: {
      fontSize: 11,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      color: C.onPrimarySoft,
      opacity: 0.75,
    },
    heroNum: {
      fontSize: 40,
      fontFamily: FONT_BOLD,
      letterSpacing: -1,
      lineHeight: 46,
      color: C.onPrimarySoft,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    heroSub: {
      fontFamily: FONT_REGULAR,
      fontSize: 12.5,
      lineHeight: 17,
      color: C.onPrimarySoft,
      opacity: 0.8,
      marginTop: 2,
    },
    heroIcon: {
      width: 46,
      height: 46,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.card,
    },
    valueRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    valueLabel: { fontFamily: FONT_REGULAR,
      fontSize: 12, color: C.sub },
    valueAmount: {
      fontSize: 13.5,
      fontFamily: FONT_BOLD,
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
  });
