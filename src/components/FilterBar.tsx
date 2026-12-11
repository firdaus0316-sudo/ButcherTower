import React from 'react';
import { Filter, Menu, RefreshCw, RotateCcw, X } from 'lucide-react';
import type { ButcherCategory, FilterState, NavSection } from '../types';
import { CATEGORY_COLORS, CATEGORY_ORDER, formatInt } from '../utils/formatters';
import { CustomerFilter, type CustomerOption } from './CustomerFilter';
import { MiniCalendarRange } from './MiniCalendarRange';

interface FilterBarProps {
  activeSection: NavSection;
  filters: FilterState;
  minDate: string;
  maxDate: string;
  activeDates: Set<string>;
  customerOptions: CustomerOption[];
  filteredCount: number;
  totalCount: number;
  onUpdateFilters: (next: FilterState) => void;
  onResetAll: () => void;
  onOpenMobileSidebar: () => void;
  hasAppsScriptUrl?: boolean;
  isSyncing?: boolean;
  onQuickSync?: () => void;
}

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Ringkasan Dashboard',
    subtitle: 'Ringkasan KPI, perbandingan periode, dan tren operasional gudang',
  },
  analytics3d: {
    title: 'Analitik Lanjutan',
    subtitle: 'Pola harian mingguan dan peringkat produk terproses',
  },
  customers: {
    title: 'Performa Customer',
    subtitle: 'Peringkat volume, frekuensi order, dan rincian per pelanggan',
  },
  table: {
    title: 'Data Pekerjaan',
    subtitle: 'Daftar transaksi pemotongan, repack, dan revacuum',
  },
  input: {
    title: 'Input Data Pekerjaan Baru',
    subtitle: 'Tambahkan catatan pekerjaan baru langsung ke Google Sheet atau dashboard',
  },
  sync: {
    title: 'Sinkronisasi Data',
    subtitle: 'Sumber Google Sheets dan pembaruan data via CSV',
  },
};

export const FilterBar: React.FC<FilterBarProps> = ({
  activeSection,
  filters,
  minDate,
  maxDate,
  activeDates,
  customerOptions,
  filteredCount,
  totalCount,
  onUpdateFilters,
  onResetAll,
  onOpenMobileSidebar,
  hasAppsScriptUrl = false,
  isSyncing = false,
  onQuickSync,
}) => {
  const hasActiveFilter =
    filters.customers.length > 0 ||
    filters.categories.length > 0 ||
    filters.dateRange.start !== minDate ||
    filters.dateRange.end !== maxDate;

  const toggleCategory = (cat: ButcherCategory) => {
    const exists = filters.categories.includes(cat);
    const nextCats = exists
      ? filters.categories.filter((c) => c !== cat)
      : [...filters.categories, cat];
    onUpdateFilters({ ...filters, categories: nextCats });
  };

  const info = SECTION_TITLES[activeSection];

  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-white/95 dark:bg-[#16181D]/95 border-b border-zinc-200 dark:border-zinc-800 px-4 sm:px-6 py-3">
      <div className="flex flex-col gap-2.5">
        {/* Top Row: Title + Primary Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 dark:text-white">
                  {info.title}
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 tabular-nums">
                  {formatInt(filteredCount)} / {formatInt(totalCount)} data
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:block">
                {info.subtitle}
              </p>
            </div>
          </div>

          {/* Right Filter Triggers */}
          <div className="flex flex-wrap items-center gap-2">
            <CustomerFilter
              options={customerOptions}
              selected={filters.customers}
              onChange={(customers) => onUpdateFilters({ ...filters, customers })}
            />
            <MiniCalendarRange
              variant="popover"
              dateRange={filters.dateRange}
              minDate={minDate}
              maxDate={maxDate}
              activeDates={activeDates}
              onChange={(dateRange) => onUpdateFilters({ ...filters, dateRange })}
            />
            {hasAppsScriptUrl && onQuickSync && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={onQuickSync}
                title="Live Sync aktif · Klik untuk tarik data terbaru dari Google Sheet"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isSyncing ? 'Sync...' : 'Live Sync'}</span>
              </button>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Category Pills & Selected Customer Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mr-1">
              <Filter className="h-3 w-3" />
              Kategori:
            </span>
            <button
              type="button"
              onClick={() => onUpdateFilters({ ...filters, categories: [] })}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                filters.categories.length === 0
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
              }`}
            >
              Semua
            </button>
            {CATEGORY_ORDER.map((cat) => {
              const active = filters.categories.includes(cat);
              const dotColor = CATEGORY_COLORS[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                      : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />
                  {cat}
                </button>
              );
            })}
          </div>

          {filters.customers.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {filters.customers.slice(0, 3).map((cust) => (
                <span
                  key={cust}
                  className="inline-flex items-center gap-1 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200"
                >
                  <span className="max-w-[140px] truncate">{cust}</span>
                  <button
                    type="button"
                    aria-label={`Hapus ${cust}`}
                    onClick={() =>
                      onUpdateFilters({
                        ...filters,
                        customers: filters.customers.filter((c) => c !== cust),
                      })
                    }
                    className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {filters.customers.length > 3 && (
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  +{filters.customers.length - 3} lainnya
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
