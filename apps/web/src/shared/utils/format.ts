/**
 * Money crosses the API and is stored as integer satang (1 baht = 100 satang). Only display and
 * form inputs convert. Whole amounts print without decimals: ฿3,000 / ฿152.50 / -฿3,000.
 */
const NUMBER = new Intl.NumberFormat('en-US');
const TIME_FORMAT = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const DATE_FORMAT = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export const money = (satang: number) => {
  const abs = Math.abs(Math.round(satang));
  const baht = Math.floor(abs / 100);
  const rest = abs % 100;
  const fraction = rest === 0 ? '' : `.${String(rest).padStart(2, '0')}`;
  return `${satang < 0 ? '-' : ''}฿${NUMBER.format(baht)}${fraction}`;
};

export const moneyOrDash = (satang: number | null | undefined) =>
  satang === null || satang === undefined ? '–' : money(satang);

/** Reads a baht amount typed by a person ("150", "152.5", "152.50") as integer satang; null when invalid. */
export const bahtToSatang = (value: string): number | null => {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const satang = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(satang) ? satang : null;
};

/** Satang as a plain baht string for an input: 15_000 → "150", 15_250 → "152.50". */
export const satangToBahtInput = (satang: number) => {
  const baht = Math.floor(satang / 100);
  const rest = satang % 100;
  return rest === 0 ? String(baht) : `${baht}.${String(rest).padStart(2, '0')}`;
};

export const num = (n: number) => NUMBER.format(n);

export const qtyText = (q: number, unit: string) => `${num(q)}\u00A0${unit}`;

export const daysText = (n?: number) => `เหลือ ${n ?? '–'} วัน`.replace(/ /g, '\u00A0');

export const timeText = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : TIME_FORMAT.format(d);
};

/** Day, month and year only, for "created at" columns where the time adds nothing. */
export const dateText = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : DATE_FORMAT.format(d);
};

export const percent = (part: number, whole: number) =>
  whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;
