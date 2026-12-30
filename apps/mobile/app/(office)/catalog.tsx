import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Icon } from '../../components/Icon';
import {
  formatTHB,
  isPositiveAmount,
  isPositiveInt,
  sanitizeAmountInput,
  sanitizeIntInput,
} from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function OfficeCatalogScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const styles = useMemo(() => makeStyles(C), [C]);
  const inventory = useErpStore((s) => s.inventory);
  const addItem = useErpStore((s) => s.addItem);
  const setItemPrice = useErpStore((s) => s.setItemPrice);

  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [price, setPrice] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const { catalogValue, pendingPrice } = useMemo(() => {
    let value = 0;
    let pending = 0;
    for (const item of inventory) {
      value += item.stock * item.price;
      if (item.price <= 0) pending += 1;
    }
    return { catalogValue: value, pendingPrice: pending };
  }, [inventory]);

  const save = () => {
    const trimmedName = name.trim();
    const trimmedUnit = unit.trim();
    const stockQty = Number(stock);
    const unitPrice = Number(price);
    if (!trimmedName || !trimmedUnit) {
      Alert.alert('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกชื่อวัสดุและหน่วย');
      return;
    }
    if (!isPositiveInt(stockQty)) {
      Alert.alert('จำนวนไม่ถูกต้อง', 'จำนวนต้องเป็นจำนวนเต็มมากกว่า 0');
      return;
    }
    if (!isPositiveAmount(unitPrice)) {
      Alert.alert('ราคาไม่ถูกต้อง', 'ราคาต้องมากกว่า 0');
      return;
    }
    addItem(trimmedName, trimmedUnit, stockQty, unitPrice);
    setName('');
    setUnit('');
    setStock('');
    setPrice('');
  };

  const updatePriceDraft = (itemId: string, text: string) => {
    const next = sanitizeAmountInput(text);
    setPriceDrafts((drafts) => ({ ...drafts, [itemId]: next }));
  };

  const savePrice = (itemId: string) => {
    const nextPrice = Number(priceDrafts[itemId] ?? '');
    if (!isPositiveAmount(nextPrice)) {
      Alert.alert('ราคาไม่ถูกต้อง', 'กรุณากรอกราคามากกว่า 0');
      return;
    }
    if (!setItemPrice(itemId, nextPrice)) {
      Alert.alert('กำหนดราคาไม่สำเร็จ', 'ไม่พบวัสดุที่รอกำหนดราคา');
      return;
    }
    setPriceDrafts((drafts) => {
      const rest = { ...drafts };
      delete rest[itemId];
      return rest;
    });
  };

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
            <Text style={shared.heroKicker}>มูลค่าแคตตาล็อก</Text>
            <Text style={shared.heroValue}>{formatTHB(catalogValue)}</Text>
            <Text style={shared.heroMeta}>
              {inventory.length} รายการวัสดุ
              {pendingPrice > 0 ? ` · ${pendingPrice} รายการรอราคา` : ' · กำหนดราคาครบแล้ว'}
            </Text>
          </View>
          <View style={shared.iconTile}>
            <Icon name="catalog" size={22} color={C.primary} strokeWidth={1.8} />
          </View>
        </View>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="catalog" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>เพิ่มวัสดุและราคา</Text>
          </View>
        </View>
        <TextInput
          style={shared.input}
          placeholder="ชื่อวัสดุ"
          placeholderTextColor={C.faint}
          value={name}
          onChangeText={setName}
        />
        <View style={[shared.row, { marginBottom: 2 }]}>
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="หน่วย"
            placeholderTextColor={C.faint}
            value={unit}
            onChangeText={setUnit}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="จำนวน"
            placeholderTextColor={C.faint}
            keyboardType="numeric"
            value={stock}
            onChangeText={(text) => setStock(sanitizeIntInput(text))}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="฿ / หน่วย"
            placeholderTextColor={C.faint}
            keyboardType="numeric"
            value={price}
            onChangeText={(text) => setPrice(sanitizeAmountInput(text))}
          />
        </View>
        <TouchableOpacity style={shared.primaryBtn} activeOpacity={0.85} onPress={save}>
          <Icon name="add" size={18} color={C.onPrimary} strokeWidth={2.2} />
          <Text style={shared.primaryBtnTxt}>บันทึกวัสดุ</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="box" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>แคตตาล็อก</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{inventory.length}</Text>
          </View>
        </View>
        {inventory.length === 0 && (
          <View style={shared.emptyWrap}>
            <Icon name="box" size={24} color={C.faint} strokeWidth={1.6} />
            <Text style={shared.empty}>ยังไม่มีวัสดุ</Text>
          </View>
        )}
        {inventory.map((i, idx) => (
          <View
            key={i.id}
            style={[shared.rowItem, idx === inventory.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={shared.itemTitle}>{i.name}</Text>
              {i.price > 0 ? (
                <Text style={shared.subTxt}>
                  {formatTHB(i.price)} / {i.unit}
                </Text>
              ) : (
                <>
                  <View style={[shared.badge, { backgroundColor: C.warningSoft }]}>
                    <Text style={[shared.badgeTxt, { color: C.warning }]}>รอกำหนดราคา</Text>
                  </View>
                  <View style={styles.priceRow}>
                    <TextInput
                      style={[shared.input, styles.priceInput]}
                      placeholder="฿ / หน่วย"
                      placeholderTextColor={C.faint}
                      keyboardType="numeric"
                      value={priceDrafts[i.id] ?? ''}
                      onChangeText={(text) => updatePriceDraft(i.id, text)}
                      accessibilityLabel={`ราคาต่อหน่วย ${i.name}`}
                    />
                    <TouchableOpacity
                      style={styles.priceBtn}
                      activeOpacity={0.8}
                      onPress={() => savePrice(i.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`กำหนดราคา ${i.name}`}
                    >
                      <Text style={styles.priceBtnTxt}>กำหนดราคา</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
            <Text style={shared.stockPill}>
              {i.stock} {i.unit}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
    priceInput: {
      flex: 1,
      height: 36,
      minHeight: 36,
      paddingVertical: 6,
      paddingHorizontal: 10,
      marginBottom: 0,
      fontSize: 12,
    },
    priceBtn: {
      height: 36,
      paddingHorizontal: 10,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primarySoft,
    },
    priceBtnTxt: { fontSize: 12, fontFamily: FONT_BOLD, color: C.onPrimarySoft },
  });
