export type ButcherCategory = 'POTONG' | 'REPACK' | 'REVACUUM' | 'LAINNYA';

export interface ButcherRecord {
  id: number;
  date: string;       // ISO YYYY-MM-DD
  dateLabel: string;  // e.g. 22-Apr-26
  monthKey: string;   // YYYY-MM
  weekday: number;    // 0=Sun..6=Sat
  category: ButcherCategory;
  sku: string;
  itemName: string;
  customer: string;
  totalKg: number;
  keterangan: string;
}

export interface DatasetMeta {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  syncedAt: string;
  totalRecords: number;
  totalKg: number;
  minDate: string;
  maxDate: string;
}

export interface ButcherDataset {
  meta: DatasetMeta;
  records: ButcherRecord[];
}

export interface DateRange {
  start: string; // ISO YYYY-MM-DD
  end: string;   // ISO YYYY-MM-DD
}

export interface FilterState {
  customers: string[];
  categories: ButcherCategory[];
  dateRange: DateRange;
}

export type NavSection = 'overview' | 'analytics3d' | 'customers' | 'table' | 'input' | 'sync';
export type ThemeMode = 'dark' | 'light';

export interface UserAccount {
  username: string;
  password: string;
  fullName: string;
  role: string;
}

export type PublicUser = Omit<UserAccount, 'password'>;
