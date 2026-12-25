import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';

export default function SiteRequestScreen() {
  const shared = useShared();
  const tasks = useErpStore((s) => s.tasks);
  const inventory = useErpStore((s) => s.inventory);
  const submitReq = useErpStore((s) => s.submitReq);

  const priced = inventory.filter((i) => i.price > 0);
  const [taskId, setTaskId] = useState(tasks[0]?.id ?? '');
  const [itemId, setItemId] = useState(priced[0]?.id ?? '');
  const [qty, setQty] = useState(10);

  useEffect(() => {
    if (!tasks.some((t) => t.id === taskId) && tasks[0]) setTaskId(tasks[0].id);
    if (!priced.some((i) => i.id === itemId) && priced[0]) setItemId(priced[0].id);
  }, [tasks, inventory, taskId, itemId]);

  const selectedItem = inventory.find((i) => i.id === itemId);

  const handleSend = () => {
    const res = submitReq(taskId, itemId, qty);
    if (res === 'invalid') return Alert.alert('Invalid Quantity');
    setQty(1);
    Alert.alert(res === 'over_budget' ? 'Sent for Approval' : 'Sent to Warehouse');
  };

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.card}>
        <Text style={shared.kicker}>1. TASK</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={shared.chips}>
          {tasks.map((t) => (
            <TouchableOpacity
              key={t.id}
              onPress={() => setTaskId(t.id)}
              style={[shared.chip, taskId === t.id && shared.chipOn]}
              accessibilityState={{ selected: taskId === t.id }}
            >
              <Text style={[shared.chipTxt, taskId === t.id && shared.chipTxtOn]}>{t.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={shared.kicker}>2. MATERIAL</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={shared.chips}>
          {priced.map((i) => (
            <TouchableOpacity
              key={i.id}
              onPress={() => setItemId(i.id)}
              style={[shared.chip, itemId === i.id && shared.chipOn]}
              accessibilityState={{ selected: itemId === i.id }}
            >
              <Text style={[shared.chipTxt, itemId === i.id && shared.chipTxtOn]}>
                {i.name} · {i.stock}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={shared.kicker}>3. QUANTITY</Text>
        <View style={shared.stepper}>
          <TouchableOpacity style={shared.stepBtn} onPress={() => setQty(Math.max(1, qty - 5))}>
            <Text style={shared.stepTxt}>-5</Text>
          </TouchableOpacity>
          <TouchableOpacity style={shared.stepBtn} onPress={() => setQty(Math.max(1, qty - 1))}>
            <Text style={shared.stepTxt}>-1</Text>
          </TouchableOpacity>
          <Text style={shared.qtyVal}>
            {qty} <Text style={shared.qtyUnit}>{selectedItem?.unit}</Text>
          </Text>
          <TouchableOpacity style={shared.stepBtn} onPress={() => setQty(qty + 1)}>
            <Text style={shared.stepTxt}>+1</Text>
          </TouchableOpacity>
          <TouchableOpacity style={shared.stepBtn} onPress={() => setQty(qty + 5)}>
            <Text style={shared.stepTxt}>+5</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={shared.primaryBtn} onPress={handleSend}>
          <Text style={shared.primaryBtnTxt}>Request Material</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
