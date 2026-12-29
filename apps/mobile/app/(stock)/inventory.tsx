import React, { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme } from '../../theme';

export default function StockInventoryScreen() {
  const C = useAppTheme();
  const shared = useShared();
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
    if (!receiveStock(selectedId, Number(qty))) {
      Alert.alert('Invalid Quantity');
      return;
    }
    setQty('');
  };

  const handleAdd = () => {
    const stock = Number(addStock);
    if (!name.trim() || !unit.trim() || !Number.isInteger(stock) || stock <= 0) return;
    addItem(name.trim(), unit.trim(), stock, 0);
    setName('');
    setUnit('');
    setAddStock('');
  };

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.card}>
        <Text style={shared.cardTitle}>Receive Stock</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={shared.chips}>
          {inventory.map((i) => (
            <TouchableOpacity
              key={i.id}
              onPress={() => setItemId(i.id)}
              style={[shared.chip, selectedId === i.id && shared.chipOn]}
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
          placeholder="Quantity to receive"
          placeholderTextColor={C.faint}
          keyboardType="numeric"
          value={qty}
          onChangeText={setQty}
        />
        <TouchableOpacity style={shared.primaryBtn} onPress={handleReceive}>
          <Text style={shared.primaryBtnTxt}>Receive</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <Text style={shared.cardTitle}>Add New Material</Text>
        <TextInput
          style={shared.input}
          placeholder="Material name"
          placeholderTextColor={C.faint}
          value={name}
          onChangeText={setName}
        />
        <View style={shared.row}>
          <TextInput
            style={[shared.input, { flex: 1, marginRight: 6 }]}
            placeholder="Unit"
            placeholderTextColor={C.faint}
            value={unit}
            onChangeText={setUnit}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="Qty"
            placeholderTextColor={C.faint}
            keyboardType="numeric"
            value={addStock}
            onChangeText={setAddStock}
          />
        </View>
        <Text style={[shared.subTxt, { marginBottom: 10 }]}>
          Office sets the price before this material can be requested.
        </Text>
        <TouchableOpacity style={shared.primaryBtn} onPress={handleAdd}>
          <Text style={shared.primaryBtnTxt}>Add Material</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <Text style={shared.cardTitle}>Inventory</Text>
        {inventory.map((i, idx) => (
          <View
            key={i.id}
            style={[shared.rowItem, idx === inventory.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={shared.itemTitle}>{i.name}</Text>
              {i.price <= 0 && <Text style={shared.subTxt}>Pending price</Text>}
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
