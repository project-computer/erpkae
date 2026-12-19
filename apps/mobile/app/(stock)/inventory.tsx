import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';

export default function StockInventoryScreen() {
  const shared = useShared();
  const inventory = useErpStore((s) => s.inventory);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.card}>
        <Text style={shared.cardTitle}>Inventory</Text>
        {inventory.map((i, idx) => (
          <View
            key={i.id}
            style={[shared.rowItem, idx === inventory.length - 1 && shared.noBorder]}
          >
            <Text style={shared.itemTitle}>{i.name}</Text>
            <Text style={shared.stockPill}>
              {i.stock} {i.unit}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
