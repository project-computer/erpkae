import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme, type AppTheme } from './theme';

/**
 * Shared native styles, built from the current theme. Compact densities and
 * hairline surfaces mirror the web console. Screens call `const shared =
 * useShared()` inside render so a theme change re-renders them.
 */
const makeShared = (C: AppTheme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: C.bg },
    content: { padding: 16, paddingBottom: 36 },
    card: {
      backgroundColor: C.card,
      borderRadius: C.radius.container,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: C.border,
    },
    cardTitle: {
      fontSize: C.type.h2.size,
      fontWeight: '600',
      color: C.ink,
      marginBottom: 8,
    },
    kicker: {
      fontSize: C.type.label.size,
      fontWeight: '600',
      color: C.sub,
      marginBottom: 6,
    },
    rowItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    noBorder: { borderBottomWidth: 0, paddingBottom: 2 },
    itemTitle: { fontSize: C.type.small.size, fontWeight: '600', color: C.ink },
    subTxt: { fontSize: C.type.caption.size, color: C.sub, marginTop: 2 },
    empty: {
      fontSize: C.type.small.size,
      color: C.sub,
      textAlign: 'center',
      paddingVertical: 12,
    },
    issueBtn: {
      backgroundColor: C.positive,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: C.radius.control,
    },
    issueBtnTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.onPositive },
    primaryBtn: {
      backgroundColor: C.primary,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: C.radius.control,
      alignItems: 'center',
    },
    primaryBtnTxt: { color: C.onPrimary, fontSize: C.type.label.size, fontWeight: '600' },
    softBtn: {
      backgroundColor: C.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: C.radius.control,
    },
    softBtnTxt: { color: C.onPrimarySoft, fontSize: C.type.label.size, fontWeight: '600' },
    stockPill: {
      fontSize: C.type.label.size,
      fontWeight: '600',
      color: C.ink,
      backgroundColor: C.raised,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: C.radius.control,
      fontVariant: ['tabular-nums'],
      overflow: 'hidden',
    },
    input: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.borderStrong,
      borderRadius: C.radius.control,
      paddingHorizontal: 10,
      paddingVertical: 9,
      fontSize: C.type.small.size,
      color: C.ink,
      marginBottom: 8,
    },
    row: { flexDirection: 'row', alignItems: 'center' },
    chips: { marginBottom: 12 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: C.radius.control,
      backgroundColor: C.card,
      marginRight: 6,
      borderWidth: 1,
      borderColor: C.border,
    },
    chipOn: { backgroundColor: C.primary, borderColor: C.primary },
    chipTxt: { fontSize: C.type.label.size, fontWeight: '500', color: C.sub },
    chipTxtOn: { color: C.onPrimary, fontWeight: '600' },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: C.raised,
      borderRadius: C.radius.control,
      padding: 4,
      marginBottom: 12,
    },
    stepBtn: {
      backgroundColor: C.card,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: C.radius.sm,
      borderWidth: 1,
      borderColor: C.border,
    },
    stepTxt: { fontSize: C.type.label.size, fontWeight: '600', color: C.ink },
    qtyVal: {
      fontSize: C.type.h1.size,
      fontWeight: '600',
      color: C.ink,
      fontVariant: ['tabular-nums'],
    },
    qtyUnit: { fontSize: C.type.caption.size, fontWeight: '500', color: C.sub },
    bigNum: {
      fontSize: C.type.hero.size,
      fontWeight: '700',
      color: C.ink,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    track: {
      height: 4,
      backgroundColor: C.muted,
      borderRadius: 2,
      marginTop: 6,
      overflow: 'hidden',
    },
    fill: { height: '100%', backgroundColor: C.signal, borderRadius: 2 },
    num: {
      fontSize: C.type.small.size,
      fontWeight: '600',
      color: C.ink,
      fontVariant: ['tabular-nums'],
      marginLeft: 10,
    },
  });

export function useShared() {
  const C = useAppTheme();
  return useMemo(() => makeShared(C), [C]);
}
