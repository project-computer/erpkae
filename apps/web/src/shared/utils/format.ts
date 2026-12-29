export const money = (n: number) =>
  n < 0
    ? `-฿${Math.round(Math.abs(n)).toLocaleString('en-US')}`
    : `฿${Math.round(n).toLocaleString('en-US')}`;

export const moneyOrDash = (n: number | null | undefined) =>
  n === null || n === undefined ? '–' : money(n);

export const num = (n: number) => n.toLocaleString('en-US');

export const qtyText = (q: number, unit: string) => `${num(q)}\u00A0${unit}`;

export const daysText = (n?: number) => `เหลือ ${n ?? '–'} วัน`.replace(/ /g, '\u00A0');

export const timeText = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

/** Day, month and year only, for "created at" columns where the time adds nothing. */
export const dateText = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const percent = (part: number, whole: number) =>
  whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;
