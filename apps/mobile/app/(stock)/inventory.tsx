import React, { useState } from 'react';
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
import { formatTHB, isPositiveInt, sanitizeIntInput } from '../../lib';
import { useErpStore } from '../../store/useErpStore';
import { getShared } from '../../styles';
import { FONT_REGULAR, useAppTheme } from '../../theme';

export default function StockInventoryScreen() {
  const C = useAppTheme();
  const shared = getShared(C);
  const inventory = useErpStore((s) => s.inventory);
  const receiveStock = useErpStore((s) => s.receiveStock);
  const addItem = useErpStore((s) => s.addItem);

  const [itemId, setItemId] = useState(inventory[0]?.id ?? '');
  const [qty, setQty] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [addStock, setAddStock] = useState('');

  const selectedId = inventory.some((i) => i.id === itemId)
    ? itemId
    : (inventory[0]?.id ?? '');

  const handleReceive = () => {
    const amount = Number(qty);
    if (!isPositiveInt(amount)) {
      Alert.alert('จำนวนไม่ถูกต้อง', 'กรุณากรอกจำนวนเป็นจำนวนเต็มมากกว่า 0');
      return;
    }
    if (!inventory.some((i) => i.id === selectedId)) {
      Alert.alert('ไม่พบวัสดุที่เลือก');
      return;
    }
    if (!receiveStock(selectedId, amount)) {
      Alert.alert('รับเข้าสต็อกไม่สำเร็จ');
      return;
    }
    setQty('');
  };

  const handleAdd = () => {
    const stock = Number(addStock);
    const trimmedName = name.trim();
    const trimmedUnit = unit.trim();
    if (!trimmedName || !trimmedUnit) {
      Alert.alert('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกชื่อวัสดุและหน่วย');
      return;
    }
    if (!isPositiveInt(stock)) {
      Alert.alert('จำนวนไม่ถูกต้อง', 'จำนวนต้องเป็นจำนวนเต็มมากกว่า 0');
      return;
    }
    addItem(trimmedName, trimmedUnit, stock, 0);
    setName('');
    setUnit('');
    setAddStock('');
  };

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="box" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>รับเข้าสต็อก</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{inventory.length} รายการ</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={shared.chips}>
          {inventory.map((i) => (
            <TouchableOpacity
              key={i.id}
              activeOpacity={0.8}
              onPress={() => setItemId(i.id)}
              style={[shared.chip, selectedId === i.id && shared.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedId === i.id }}
            >
              <Text style={[shared.chipTxt, selectedId === i.id && shared.chipTxtOn]}>
                {i.name} · {i.stock}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TextInput
          style={shared.input}
          placeholder="จำนวนที่รับเข้า"
          placeholderTextColor={C.faint}
          keyboardType="numeric"
          value={qty}
          onChangeText={(text) => setQty(sanitizeIntInput(text))}
        />
        <TouchableOpacity style={shared.primaryBtn} activeOpacity={0.85} onPress={handleReceive}>
          <Icon name="box" size={18} color={C.onPrimary} strokeWidth={1.9} />
          <Text style={shared.primaryBtnTxt}>รับเข้า</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="add" size={19} color={C.primary} strokeWidth={2} />
            <Text style={shared.cardTitle}>เพิ่มวัสดุใหม่</Text>
          </View>
        </View>
        <TextInput
          style={shared.input}
          placeholder="ชื่อวัสดุ"
          placeholderTextColor={C.faint}
          value={name}
          onChangeText={setName}
        />
        <View style={shared.row}>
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
            value={addStock}
            onChangeText={(text) => setAddStock(sanitizeIntInput(text))}
          />
        </View>
        <View style={styles.hintRow}>
          <Icon name="info" size={14} color={C.sub} strokeWidth={1.8} />
          <Text style={[styles.hintTxt, { color: C.sub }]}>
            ออฟฟิศกำหนดราคาก่อน จึงจะขอเบิกวัสดุนี้ได้
          </Text>
        </View>
        <TouchableOpacity
          style={[shared.softBtn, styles.fullBtn]}
          activeOpacity={0.8}
          onPress={handleAdd}
        >
          <Icon name="add" size={16} color={C.onPrimarySoft} strokeWidth={2.1} />
          <Text style={shared.softBtnTxt}>เพิ่มวัสดุ</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <View style={shared.cardTitleRow}>
          <View style={shared.cardTitleLeft}>
            <Icon name="box" size={18} color={C.primary} strokeWidth={1.8} />
            <Text style={shared.cardTitle}>คลังวัสดุ</Text>
          </View>
          <View style={shared.countPill}>
            <Text style={shared.countPillTxt}>{inventory.length}</Text>
          </View>
        </View>
        {inventory.map((i, idx) => (
          <View
            key={i.id}
            style={[shared.rowItem, idx === inventory.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={shared.itemTitle}>{i.name}</Text>
              {i.price <= 0 ? (
                <View style={[shared.badge, { backgroundColor: C.warningSoft }]}>
                  <Text style={[shared.badgeTxt, { color: C.warning }]}>รอกำหนดราคา</Text>
                </View>
              ) : (
                <Text style={shared.subTxt}>
                  {formatTHB(i.price)} / {i.unit}
                </Text>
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

const styles = StyleSheet.create({
  fullBtn: { alignSelf: 'stretch' },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 12,
    marginTop: -2,
  },
  hintTxt: {
    flex: 1,
    fontFamily: FONT_REGULAR,
    fontSize: 12,
    lineHeight: 17,
  },
});
