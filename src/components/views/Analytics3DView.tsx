import React, { useMemo, useState } from 'react';
import { Calendar, Flame, Layers } from 'lucide-react';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  WEEKDAYS_SHORT_MON_FIRST,
  formatInt,
  formatKg,
  formatMonthShortID,
} from '../../utils/formatters';
import { MonthlyCategoryChart } from '../charts/MonthlyCategoryChart';
import { TopItemsChart } from '../charts/TopItemsChart';
import { WeekdayMonthHeatmap } from '../charts/WeekdayMonthHeatmap';

interface Analytics3DViewProps {
  records: ButcherRecord[];
  theme: ThemeMode;
  onToggleCategory: (cat: ButcherCategory) => void;
}

export const Analytics3DView: React.FC<Analytics3DViewProps> = ({
  records,
  theme,
  onToggleCategory,
}) => {
  const [metric, setMetric] = useState<'kg' | 'orders'>('kg');

  const highlights = useMemo(() => {
    const byMonth = new Map<string, number>();
    const byDay = new Map<number, number>();
    const byCat = new Map<ButcherCategory, number>();

    for (const r of records) {
      byMonth.set(r.monthKey, (byMonth.get(r.monthKey) ?? 0) + r.totalKg);
      const monFirst = (r.weekday + 6) % 7;
      byDay.set(monFirst, (byDay.get(monFirst) ?? 0) + r.totalKg);
      byCat.set(r.category, (byCat.get(r.category) ?? 0) + r.totalKg);
    }

    const peakMonth = [...byMonth.entries()].sort((a, b) => b[1] - a[1])[0];
    const peakDay = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
    const peakCat = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];

    return {
      peakMonth: peakMonth ? `${formatMonthShortID(peakMonth[0])} (${formatKg(peakMonth[1], 0)} kg)` : '-',
      peakDay: peakDay
        ? `${WEEKDAYS_SHORT_MON_FIRST[peakDay[0]]} (${formatKg(peakDay[1], 0)} kg)`
        : '-',
      peakCat: peakCat ? `${peakCat[0]} (${formatKg(peakCat[1], 0)} kg)` : '-',
    };
  }, [records]);

  return (
    <div className="space-y-6">
      {/* Control Banner */}
      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 min-w-[280px]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Bulan Puncak
              </div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                {highlights.peakMonth}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Hari Tersibuk
              </div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                {highlights.peakDay}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Kategori Dominan
              </div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                {highlights.peakCat}
              </div>
            </div>
          </div>
        </div>

        {/* Global Metric Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Metrik:
          </span>
          <div className="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMetric('kg')}
              className={`px-3 py-1 rounded-md transition-colors ${
                metric === 'kg'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Total Berat (KG)
            </button>
            <button
              type="button"
              onClick={() => setMetric('orders')}
              className={`px-3 py-1 rounded-md transition-colors ${
                metric === 'orders'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Jumlah Order ({formatInt(records.length)})
            </button>
          </div>
        </div>
      </div>

      {/* 2-Column Heatmap + Top Items */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <WeekdayMonthHeatmap records={records} theme={theme} metric={metric} />
        <TopItemsChart records={records} theme={theme} metric={metric} />
      </div>

      {/* Full Width Monthly x Category */}
      <MonthlyCategoryChart
        records={records}
        theme={theme}
        onSelectCategory={onToggleCategory}
      />
    </div>
  );
};
