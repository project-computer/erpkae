import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme, type AppTheme } from '../../theme';

export default function SiteProgressScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const tasks = useErpStore((s) => s.tasks);
  const reqs = useErpStore((s) => s.reqs);
  const bumpProgress = useErpStore((s) => s.bumpProgress);

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={shared.card}>
        <Text style={shared.cardTitle}>Progress</Text>
        {tasks.map((t, idx) => (
          <View
            key={t.id}
            style={[styles.taskRow, idx === tasks.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1 }}>
              <Text style={shared.itemTitle}>{t.name}</Text>
              <View style={shared.track}>
                <View style={[shared.fill, { width: `${t.progress}%` }]} />
              </View>
            </View>
            <Text style={shared.num}>{t.progress}%</Text>
            <TouchableOpacity
              style={styles.plusBtn}
              onPress={() => bumpProgress(t.id, 10)}
              accessibilityLabel={`เพิ่มความคืบหน้า ${t.name} 10 เปอร์เซ็นต์`}
            >
              <Text style={styles.plusTxt}>+10%</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={shared.card}>
        <Text style={shared.cardTitle}>My Requests</Text>
        {reqs.length === 0 && <Text style={shared.empty}>No requests yet</Text>}
        {reqs.map((r, idx) => (
          <View
            key={r.id}
            style={[shared.rowItem, idx === reqs.length - 1 && shared.noBorder]}
          >
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={shared.itemTitle}>
                {r.itemName} · {r.qty} {r.unit}
              </Text>
              <Text style={shared.subTxt}>{r.taskName}</Text>
            </View>
            <StatusBadge status={r.status} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    taskRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    plusBtn: {
      backgroundColor: C.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: C.radius.control,
      marginLeft: 10,
    },
    plusTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.onPrimarySoft },
  });
