import React, { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useErpStore } from '../../store/useErpStore';
import { useShared } from '../../styles';
import { useAppTheme, type AppTheme } from '../../theme';

export default function WarehouseQueueScreen() {
  const C = useAppTheme();
  const shared = useShared();
  const styles = useMemo(() => makeStyles(C), [C]);
  const reqs = useErpStore((s) => s.reqs);
  const issueStock = useErpStore((s) => s.issueStock);
  const pending = reqs.filter((r) => r.status === 'pending_warehouse');

  return (
    <ScrollView
      style={shared.screen}
      contentContainerStyle={shared.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.kpiCard}>
        <Text style={shared.kicker}>PENDING ISSUE</Text>
        <Text style={shared.bigNum}>{pending.length}</Text>
      </View>

      <View style={shared.card}>
        {pending.length === 0 ? (
          <Text style={shared.empty}>No pending requests</Text>
        ) : (
          pending.map((r, idx) => (
            <View
              key={r.id}
              style={[shared.rowItem, idx === pending.length - 1 && shared.noBorder]}
            >
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={shared.itemTitle}>
                  {r.itemName} · {r.qty} {r.unit}
                </Text>
                <Text style={shared.subTxt}>{r.taskName}</Text>
              </View>
              <TouchableOpacity
                style={shared.issueBtn}
                onPress={() => {
                  if (!issueStock(r.id)) Alert.alert('Insufficient Stock');
                }}
                accessibilityLabel={`จ่ายของ ${r.itemName} จำนวน ${r.qty} ${r.unit}`}
              >
                <Text style={shared.issueBtnTxt}>Issue</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    kpiCard: {
      backgroundColor: C.card,
      borderRadius: C.radius.hero,
      padding: 20,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 12,
    },
  });
