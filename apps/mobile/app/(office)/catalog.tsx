import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { FONT_BOLD, useAppTheme, type AppTheme } from '../../theme';

export default function OfficeCatalogScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const inventory = useErpStore((s) => s.inventory);
  const addItem = useErpStore((s) => s.addItem);

  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [price, setPrice] = useState('');

  const catalogValue = inventory.reduce((sum, i) => sum + i.stock * i.price, 0);
  const pendingPrice = inventory.filter((i) => i.price <= 0).length;

  const save = () => {
    const p = Number(price);
    if (!name.trim() || !unit.trim() || p <= 0) return;
    addItem(name.trim(), unit.trim(), Number(stock) || 0, p);
    setName('');
    setUnit('');
    setStock('');
    setPrice('');
  };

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
            <Text style={shared.heroKicker}>มูลค่าแคตตาล็อก</Text>
            <Text style={styles.heroValue}>฿{catalogValue.toLocaleString()}</Text>
            <Text style={shared.heroMeta}>
              {inventory.length} รายการวัสดุ
              {pendingPrice > 0 ? ` · ${pendingPrice} รายการรอราคา` : ' · กำหนดราคาครบแล้ว'}
            </Text>
          </View>
          <View style={styles.heroIcon}>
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
            onChangeText={setStock}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="฿ / หน่วย"
            placeholderTextColor={C.faint}
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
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
              <Text style={shared.subTxt}>
                ฿{i.price.toLocaleString()} / {i.unit}
              </Text>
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
  });
