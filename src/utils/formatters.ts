import type { ButcherCategory } from '../types';

export const CATEGORY_ORDER: ButcherCategory[] = ['POTONG', 'REPACK', 'REVACUUM', 'LAINNYA'];

export const CATEGORY_COLORS: Record<ButcherCategory, string> = {
  POTONG: '#BE123C',   // Deep Crimson
  REPACK: '#D97706',   // Warm Ochre
  REVACUUM: '#0F766E', // Steel Teal
  LAINNYA: '#64748B',  // Neutral Slate
};

export const CATEGORY_BADGE_CLASSES: Record<ButcherCategory, string> = {
  POTONG: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  REPACK: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  REVACUUM: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60',
  LAINNYA: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
};

const ID_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const ID_MONTHS_LONG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export const WEEKDAYS_SHORT_MON_FIRST = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function formatKg(value: number, decimals = 2): string {
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatInt(value: number): string {
  return value.toLocaleString('id-ID');
}

export function formatDateShortID(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '-';
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${ID_MONTHS_SHORT[m - 1]} ${y}`;
}

export function formatMonthShortID(monthKey: string): string {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  return `${ID_MONTHS_SHORT[m - 1]} '${String(y).slice(2)}`;
}

export function formatMonthLongID(year: number, monthIndex0: number): string {
  return `${ID_MONTHS_LONG[monthIndex0]} ${year}`;
}

export function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}
