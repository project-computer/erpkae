import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../components/Icon';
import { ThemeSegmentedControl } from '../components/ThemeControl';
import { ACCOUNTS, type RoleMeta } from '../roles';
import { useErpStore } from '../store/useErpStore';
import { FONT_REGULAR, FONT_BOLD, useAppTheme, type AppTheme } from '../theme';

export default function AccountSelectScreen() {
  const router = useRouter();
  const setRole = useErpStore((s) => s.setRole);
  const tasks = useErpStore((s) => s.tasks);
  const inventory = useErpStore((s) => s.inventory);
  const daysLeft = useErpStore((s) => s.daysLeft);
  const C = useAppTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const budget = tasks.reduce((sum, t) => sum + t.budget, 0);
  const spent = tasks.reduce((sum, t) => sum + t.actualCost, 0);
  const progress =
    tasks.length > 0 ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length) : 0;

  const enterWorkspace = (acc: RoleMeta) => {
    setRole(acc.role);
    router.replace(acc.route);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.wrap} showsVerticalScrollIndicator={false}>
        <View style={styles.topGroup}>
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <Image
                source={require('../assets/icon.png')}
                style={styles.brandIcon}
                accessibilityIgnoresInvertColors
              />
              <View>
                <Text style={styles.brand}>ERPKAE</Text>
                <Text style={styles.tagline}>Construction ERP</Text>
              </View>
            </View>
            <ThemeSegmentedControl />
          </View>

          <View style={styles.hero}>
            <Text style={styles.title}>เลือกบัญชีใช้งาน</Text>
            <Text style={styles.subtitle}>
              เข้าใช้งานตามบทบาทของคุณ เพื่อจัดการงานในโครงการ
            </Text>
          </View>
        </View>

        <View style={styles.midGroup}>
          <View style={[styles.project, { backgroundColor: C.card, borderColor: C.border }]}>
            <View style={styles.projectTop}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.projectKicker}>โครงการปัจจุบัน</Text>
                <Text style={styles.projectName} numberOfLines={1}>
                  โครงการบ้านท่าอากาศยาน A (บางนา)
                </Text>
              </View>
              <View style={[styles.daysPill, { backgroundColor: C.primarySoft }]}>
                <Text style={[styles.daysTxt, { color: C.onPrimarySoft }]}>
                  เหลือ {daysLeft} วัน
                </Text>
              </View>
            </View>

            <View style={styles.progressHeader}>
              <Text style={styles.statLabel}>ความคืบหน้ารวม</Text>
              <Text style={styles.progressPct}>{progress}%</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress}%` }]} />
            </View>

            <View style={styles.projectStats}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.statLabel}>งบประมาณคงเหลือ</Text>
                <Text style={styles.statValue}>
                  {budget - spent < 0 ? '-' : ''}฿{Math.abs(budget - spent).toLocaleString()}
                </Text>
              </View>
              <View style={styles.statDivider} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.statLabel}>วัสดุในคลัง</Text>
                <Text style={styles.statValue}>{inventory.length} รายการ</Text>
              </View>
            </View>
          </View>

          <View style={styles.list}>
            {ACCOUNTS.map((acc) => {
              const tone = acc.tone(C);
              return (
                <Pressable
                  key={acc.role}
                  onPress={() => enterWorkspace(acc)}
                  accessibilityRole="button"
                  accessibilityLabel={`เข้าใช้งานในชื่อ ${acc.name} (${acc.title})`}
                  android_ripple={{ color: C.muted }}
                  style={({ pressed }) => [
                    styles.card,
                    { backgroundColor: C.card, borderColor: C.border },
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={[styles.tile, { backgroundColor: tone.bg }]}>
                    <Icon name={acc.icon} size={22} color={tone.fg} strokeWidth={1.8} />
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.name}>{acc.name}</Text>
                    <Text style={styles.role}>{acc.title}</Text>
                    <Text style={styles.hint} numberOfLines={1}>
                      {acc.hint}
                    </Text>
                  </View>
                  <View style={[styles.chevron, { backgroundColor: C.raised }]}>
                    <Icon name="arrowRight" size={15} color={C.sub} strokeWidth={1.8} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.footer}>
          <Icon name="shield" size={14} color={C.faint} />
          <Text style={styles.footerTxt}>เดโมภายในเครื่อง · ข้อมูลตัวอย่างสำหรับทดลองใช้งาน</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (C: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: C.bg },
    wrap: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 20,
      gap: 18,
      justifyContent: 'space-between',
    },
    topGroup: { gap: 24 },
    midGroup: { gap: 16 },

    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
    brandIcon: { width: 40, height: 40, borderRadius: 11 },
    brand: {
      fontSize: 21,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.2,
      color: C.ink,
      lineHeight: 25,
    },
    tagline: { fontFamily: FONT_REGULAR,
      fontSize: 11.5, color: C.sub, marginTop: 1 },

    hero: { gap: 6 },
    title: {
      fontSize: 28,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.5,
      color: C.ink,
      lineHeight: 36,
    },
    subtitle: {
      fontFamily: FONT_REGULAR,
      fontSize: 13,
      lineHeight: 20,
      color: C.sub,
      maxWidth: 330,
    },

    project: {
      borderRadius: 16,
      borderWidth: 1,
      padding: 15,
    },
    projectTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    projectKicker: {
      fontSize: 10.5,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: C.sub,
    },
    projectName: {
      fontSize: 14,
      fontFamily: FONT_BOLD,
      color: C.ink,
      marginTop: 2,
    },
    daysPill: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 999,
    },
    daysTxt: { fontSize: 11, fontFamily: FONT_BOLD },
    progressHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    progressPct: {
      fontSize: 12,
      fontFamily: FONT_BOLD,
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
    track: {
      height: 6,
      borderRadius: 3,
      backgroundColor: C.muted,
      overflow: 'hidden',
      marginTop: 6,
    },
    fill: { height: '100%', borderRadius: 3, backgroundColor: C.primary },
    projectStats: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 13,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: C.border,
    },
    statLabel: { fontFamily: FONT_REGULAR,
      fontSize: 11, color: C.sub },
    statValue: {
      fontSize: 15,
      fontFamily: FONT_BOLD,
      color: C.ink,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    statDivider: { width: 1, height: 30, backgroundColor: C.border },

    list: { gap: 10 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 13,
      borderRadius: 16,
      borderWidth: 1,
      overflow: 'hidden',
    },
    cardPressed: { opacity: 0.82 },
    tile: {
      width: 46,
      height: 46,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardBody: { flex: 1, minWidth: 0 },
    name: { fontSize: 15.5, fontFamily: FONT_BOLD, color: C.ink, lineHeight: 20 },
    role: { fontSize: 12.5, fontFamily: FONT_REGULAR, color: C.sub, marginTop: 1 },
    hint: { fontFamily: FONT_REGULAR,
      fontSize: 11.5, color: C.faint, marginTop: 4 },
    chevron: {
      width: 28,
      height: 28,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
    },

    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    footerTxt: { fontFamily: FONT_REGULAR,
      fontSize: 11, color: C.faint },
  });
