import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme } from '../../theme';

export default function OfficeScopeScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const tasks = useErpStore((s) => s.tasks);
  const addTask = useErpStore((s) => s.addTask);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');

  const save = () => {
    const b = Number(budget);
    if (!name.trim() || b <= 0) return;
    addTask(name.trim(), b);
    setName('');
    setBudget('');
  };

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.card}>
        <Text style={shared.cardTitle}>Add Task & Budget</Text>
        <View style={shared.row}>
          <TextInput
            style={[shared.input, { flex: 1.4, marginRight: 8 }]}
            placeholder="Task name"
            placeholderTextColor={C.subStrong}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={[shared.input, { flex: 1 }]}
            placeholder="Budget (฿)"
            placeholderTextColor={C.subStrong}
            keyboardType="numeric"
            value={budget}
            onChangeText={setBudget}
          />
        </View>
        <TouchableOpacity style={shared.primaryBtn} onPress={save}>
          <Text style={shared.primaryBtnTxt}>Add to Project</Text>
        </TouchableOpacity>
      </View>

      <View style={shared.card}>
        <Text style={shared.cardTitle}>Scope & BOQ</Text>
        {tasks.map((t, idx) => {
          const remaining = t.budget - t.actualCost;
          const used = t.budget > 0 ? Math.min(100, Math.round((t.actualCost / t.budget) * 100)) : 0;
          return (
            <View
              key={t.id}
              style={[shared.rowItem, idx === tasks.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={shared.itemTitle}>{t.name}</Text>
                <Text style={shared.subTxt}>
                  ฿{t.actualCost.toLocaleString()} / ฿{t.budget.toLocaleString()}
                </Text>
                <View style={shared.track}>
                  <View
                    style={[
                      shared.fill,
                      { width: `${used}%`, backgroundColor: remaining < 0 ? C.danger : C.accent },
                    ]}
                  />
                </View>
              </View>
              <Text
                style={{
                  fontSize: C.type.small.size,
                  fontWeight: '700',
                  color: remaining < 0 ? C.danger : C.ink,
                  fontVariant: ['tabular-nums'],
                }}
              >
                ฿{remaining.toLocaleString()}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
