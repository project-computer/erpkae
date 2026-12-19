import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme } from '../../theme';

export default function OfficeCatalogScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const inventory = useErpStore((s) => s.inventory);
  const addItem = useErpStore((s) => s.addItem);

  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [price, setPrice] = useState('');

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
    >
      <View style={shared.card}>
        <Text style={shared.cardTitle}>Add Material & Price</Text>
        <TextInput
          style={shared.input}
          placeholder="Material name"
          placeholderTextColor={C.subStrong}
          value={name}
          onChangeText={setName}
        />
        <View style={shared.row}>
          <TextInput
            style={[shared.input, { flex: 1, marginRight: 6 }]}
            placeholder="Unit"
            placeholderTextColor={C.subStrong}
            value={unit}
            onChangeText={setUnit}
          />
          <TextInput
            style={[shared.input, { flex: 1, marginRight: 6 }]}
            placeholder="Qty"
            placeholderTextColor={C.subStrong}
            keyboardType="numeric"
            value={stock}
            onChangeText={setStock}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="฿ / Unit"
            placeholderTextColor={C.subStrong}
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />
        </View>
        <TouchableOpacity style={shared.primaryBtn} onPress={save}>
          <Text style={shared.primaryBtnTxt}>Save Material</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <Text style={shared.cardTitle}>Catalog</Text>
        {inventory.map((i, idx) => (
          <View
            key={i.id}
            style={[shared.rowItem, idx === inventory.length - 1 && shared.noBorder]}
          >
            <View>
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
