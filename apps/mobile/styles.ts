import { StyleSheet } from 'react-native';
import { FONT_REGULAR, FONT_BOLD, type AppTheme } from './theme';

/**
 * Shared native styles, built from the current theme. Compact densities, soft
 * tinted tiles and hairline surfaces mirror the web console and the md mobile
 * app. Screens call `getShared(C)` with the theme they already resolved, so
 * each theme owns one cached stylesheet and screens keep a single theme
 * subscription.
 */
const makeShared = (C: AppTheme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: C.bg },
    content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 36 },

    card: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    cardTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    cardTitleLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
    cardTitle: { fontSize: 15, fontFamily: FONT_BOLD, letterSpacing: -0.1, color: C.ink },

    stepRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    stepNum: {
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primarySoft,
    },
    stepNumTxt: { fontSize: 11, fontFamily: FONT_BOLD, color: C.onPrimarySoft },
    stepLabel: {
      fontSize: 11,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      color: C.sub,
    },

    rowItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      gap: 10,
    },
    noBorder: { borderBottomWidth: 0, paddingBottom: 2 },
    itemTitle: { fontSize: 14, fontFamily: FONT_BOLD, color: C.ink, lineHeight: 19 },
    subTxt: {
      fontFamily: FONT_REGULAR,
      fontSize: 12,
      color: C.sub,
      marginTop: 2,
      lineHeight: 16,
    },
    emptyWrap: { alignItems: 'center', paddingVertical: 18, gap: 8 },
    empty: {
      fontFamily: FONT_REGULAR,
      fontSize: 13,
      color: C.sub,
      textAlign: 'center',
      lineHeight: 18,
    },

    countPill: {
      minWidth: 26,
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: C.raised,
      borderWidth: 1,
      borderColor: C.border,
    },
    countPillTxt: {
      fontSize: 11,
      fontFamily: FONT_BOLD,
      color: C.sub,
      fontVariant: ['tabular-nums'],
    },

    primaryBtn: {
      height: 46,
      paddingHorizontal: 16,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: C.primary,
    },
    primaryBtnTxt: { color: C.onPrimary, fontSize: 14, fontFamily: FONT_BOLD, letterSpacing: 0.1 },
    softBtn: {
      height: 42,
      paddingHorizontal: 14,
      borderRadius: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: C.primarySoft,
    },
    softBtnTxt: { color: C.onPrimarySoft, fontSize: 13, fontFamily: FONT_BOLD },
    issueBtn: {
      height: 36,
      paddingHorizontal: 12,
      borderRadius: 9,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: C.positive,
    },
    issueBtnTxt: { fontSize: 12, fontFamily: FONT_BOLD, color: C.onPositive },

    input: {
      minHeight: 44,
      minWidth: 0,
      backgroundColor: C.bg,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontFamily: FONT_REGULAR,
      fontSize: 14,
      color: C.ink,
      marginBottom: 10,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },

    chips: { marginBottom: 14 },
    chip: {
      height: 36,
      paddingHorizontal: 13,
      justifyContent: 'center',
      borderRadius: 999,
      backgroundColor: C.card,
      marginRight: 8,
      borderWidth: 1,
      borderColor: C.border,
    },
    chipOn: { backgroundColor: C.primary, borderColor: C.primary },
    chipTxt: { fontSize: 13, fontFamily: FONT_BOLD, color: C.sub },
    chipTxtOn: { color: C.onPrimary, fontFamily: FONT_BOLD },

    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: C.raised,
      borderRadius: 12,
      padding: 5,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    stepBtn: {
      width: 44,
      height: 42,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
    },
    stepTxt: { fontSize: 13, fontFamily: FONT_BOLD, color: C.ink },
    qtyVal: {
      fontSize: 22,
      fontFamily: FONT_BOLD,
      color: C.ink,
      letterSpacing: -0.2,
      fontVariant: ['tabular-nums'],
    },
    qtyUnit: { fontSize: 12, fontFamily: FONT_REGULAR, color: C.sub },

    track: { height: 6, backgroundColor: C.muted, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
    fill: { height: '100%', backgroundColor: C.signal, borderRadius: 3 },

    stockPill: {
      fontSize: 12,
      fontFamily: FONT_BOLD,
      color: C.ink,
      backgroundColor: C.raised,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 8,
      fontVariant: ['tabular-nums'],
      overflow: 'hidden',
    },

    hero: {
      backgroundColor: C.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: C.border,
    },
    heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    iconTile: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.primarySoft,
    },
    heroKicker: {
      fontSize: 11,
      fontFamily: FONT_BOLD,
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      color: C.sub,
    },
    heroValue: {
      fontSize: 30,
      fontFamily: FONT_BOLD,
      letterSpacing: -0.6,
      color: C.ink,
      marginTop: 4,
      fontVariant: ['tabular-nums'],
    },
    heroMeta: { fontFamily: FONT_REGULAR, fontSize: 12, color: C.sub, marginTop: 2 },

    badge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 6,
      marginTop: 4,
    },
    badgeTxt: { fontSize: 10.5, fontFamily: FONT_BOLD },
  });

const sharedCache = new Map<AppTheme, ReturnType<typeof makeShared>>();

/** Shared stylesheet for `C`, created once per cached theme object. */
export function getShared(C: AppTheme) {
  let shared = sharedCache.get(C);
  if (!shared) {
    shared = makeShared(C);
    sharedCache.set(C, shared);
  }
  return shared;
}
