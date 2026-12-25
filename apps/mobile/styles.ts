import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme, type AppTheme } from './theme';

/**
 * Shared native styles, built from the current theme. Screens call
 * `const shared = useShared()` inside render so a theme change re-renders them.
 */
const makeShared = (C: AppTheme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: C.bg },
    content: { padding: 16, paddingBottom: 40 },
    card: {
      backgroundColor: C.card,
      borderRadius: C.radius.container,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    cardTitle: { fontSize: C.type.h2.size, fontWeight: '700', color: C.ink, marginBottom: 10 },
    kicker: {
      fontSize: C.type.label.size,
      fontWeight: '700',
      color: C.subStrong,
      marginBottom: 6,
    },
    rowItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    noBorder: { borderBottomWidth: 0, paddingBottom: 2 },
    itemTitle: { fontSize: C.type.body.size, fontWeight: '700', color: C.ink },
    subTxt: { fontSize: C.type.caption.size, color: C.subStrong, marginTop: 2 },
    empty: { fontSize: C.type.small.size, color: C.subStrong, textAlign: 'center', paddingVertical: 12 },
    issueBtn: {
      backgroundColor: C.positive,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: C.radius.control,
    },
    issueBtnTxt: { fontSize: C.type.label.size, fontWeight: '700', color: C.onPositive },
    primaryBtn: {
      backgroundColor: C.action,
      paddingVertical: 14,
      borderRadius: C.radius.control,
      alignItems: 'center',
    },
    primaryBtnTxt: { color: C.onAction, fontSize: C.type.label.size, fontWeight: '700' },
    stockPill: {
      fontSize: C.type.small.size,
      fontWeight: '700',
      color: C.ink,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: C.radius.control,
      fontVariant: ['tabular-nums'],
    },
    input: {
      backgroundColor: C.raised,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: C.radius.control,
      paddingHorizontal: 12,
      paddingVertical: 11,
      fontSize: C.type.body.size,
      color: C.ink,
      marginBottom: 10,
    },
    row: { flexDirection: 'row', alignItems: 'center' },
    chips: { marginBottom: 14 },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: C.radius.pill,
      backgroundColor: C.bg,
      marginRight: 8,
      borderWidth: 1,
      borderColor: C.border,
    },
    chipOn: { backgroundColor: C.action, borderColor: C.action },
    chipTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.subStrong },
    chipTxtOn: { color: C.onAction },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: C.bg,
      borderRadius: C.radius.control,
      padding: 6,
      marginBottom: 12,
    },
    stepBtn: {
      backgroundColor: C.card,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: C.radius.control,
      borderWidth: 1,
      borderColor: C.border,
    },
    stepTxt: { fontSize: C.type.small.size, fontWeight: '700', color: C.ink },
    qtyVal: { fontSize: C.type.h1.size, fontWeight: '700', color: C.ink, fontVariant: ['tabular-nums'] },
    qtyUnit: { fontSize: C.type.caption.size, fontWeight: '600', color: C.subStrong },
    bigNum: {
      fontSize: C.type.hero.size,
      fontWeight: '700',
      color: C.warm,
      marginTop: 4,
      fontVariant: ['tabular-nums'],
    },
    track: { height: 6, backgroundColor: C.muted, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
    fill: { height: '100%', backgroundColor: C.accent, borderRadius: 3 },
    num: {
      fontSize: C.type.small.size,
      fontWeight: '700',
      color: C.ink,
      fontVariant: ['tabular-nums'],
      marginLeft: 10,
    },
  });

export function useShared() {
  const C = useAppTheme();
  return useMemo(() => makeShared(C), [C]);
}
