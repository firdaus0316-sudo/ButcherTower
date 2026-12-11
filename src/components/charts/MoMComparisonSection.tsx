import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { ArrowDownRight, ArrowUpRight, Calendar, Minus } from 'lucide-react';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_BADGE_CLASSES,
  CATEGORY_ORDER,
  formatInt,
  formatKg,
  formatMonthShortID,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface MoMComparisonSectionProps {
  scopedRecords: ButcherRecord[];
  referenceEndDate: string;
  theme: ThemeMode;
}

function getPrevCalendarMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

interface PeriodBucket {
  totalKg: number;
  totalOrders: number;
  activeDays: number;
  byCat: Record<ButcherCategory, { kg: number; orders: number }>;
}

function summarizeRecords(list: ButcherRecord[]): PeriodBucket {
  const days = new Set<string>();
  const byCat: Record<ButcherCategory, { kg: number; orders: number }> = {
    POTONG: { kg: 0, orders: 0 },
    REPACK: { kg: 0, orders: 0 },
    REVACUUM: { kg: 0, orders: 0 },
    LAINNYA: { kg: 0, orders: 0 },
  };
  let totalKg = 0;

  for (const r of list) {
    days.add(r.date);
    totalKg += r.totalKg;
    byCat[r.category].kg += r.totalKg;
    byCat[r.category].orders += 1;
  }

  return {
    totalKg: Math.round(totalKg * 100) / 100,
    totalOrders: list.length,
    activeDays: days.size,
    byCat,
  };
}

function calcPctChange(curr: number, prev: number): number | null {
  if (prev === 0) return curr === 0 ? 0 : null;
  return ((curr - prev) / prev) * 100;
}

export const MoMComparisonSection: React.FC<MoMComparisonSectionProps> = ({
  scopedRecords,
  referenceEndDate,
  theme,
}) => {
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const r of scopedRecords) set.add(r.monthKey);
    return [...set].sort();
  }, [scopedRecords]);

  const defaultMonth = useMemo(() => {
    if (availableMonths.length === 0) return '';
    const refMonth = referenceEndDate.slice(0, 7);
    const eligible = availableMonths.filter((m) => m <= refMonth);
    return eligible[eligible.length - 1] ?? availableMonths[availableMonths.length - 1];
  }, [availableMonths, referenceEndDate]);

  const pickPrevFor = useCallback(
    (targetMonth: string) => {
      if (!targetMonth) return '';
      const idx = availableMonths.indexOf(targetMonth);
      if (idx > 0) return availableMonths[idx - 1];
      return getPrevCalendarMonth(targetMonth);
    },
    [availableMonths]
  );

  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth);
  const [compareMonth, setCompareMonth] = useState<string>(() => pickPrevFor(defaultMonth));
  const [compareMode, setCompareMode] = useState<'full' | 'mtd'>('full');
  const [metric, setMetric] = useState<'kg' | 'orders'>('kg');

  useEffect(() => {
    if (defaultMonth) {
      setSelectedMonth(defaultMonth);
      setCompareMonth(pickPrevFor(defaultMonth));
    }
  }, [defaultMonth, pickPrevFor]);

  const activeMonth = selectedMonth || defaultMonth;
  const activeCompareMonth = compareMonth || pickPrevFor(activeMonth);

  const comparison = useMemo(() => {
    if (!activeMonth || !activeCompareMonth) {
      return null;
    }

    const currAll = scopedRecords.filter((r) => r.monthKey === activeMonth);
    const prevAll = scopedRecords.filter((r) => r.monthKey === activeCompareMonth);

    let maxCurrDay = 31;
    if (currAll.length > 0) {
      maxCurrDay = Math.max(...currAll.map((r) => Number(r.date.slice(8, 10))));
      if (referenceEndDate.slice(0, 7) === activeMonth) {
        maxCurrDay = Math.min(maxCurrDay, Number(referenceEndDate.slice(8, 10)));
      }
    }

    const currList =
      compareMode === 'mtd'
        ? currAll.filter((r) => Number(r.date.slice(8, 10)) <= maxCurrDay)
        : currAll;

    const prevList =
      compareMode === 'mtd'
        ? prevAll.filter((r) => Number(r.date.slice(8, 10)) <= maxCurrDay)
        : prevAll;

    const curr = summarizeRecords(currList);
    const prev = summarizeRecords(prevList);

    const currVal = metric === 'kg' ? curr.totalKg : curr.totalOrders;
    const prevVal = metric === 'kg' ? prev.totalKg : prev.totalOrders;
    const delta = currVal - prevVal;
    const pct = calcPctChange(currVal, prevVal);

    const currDailyAvg = curr.activeDays > 0 ? curr.totalKg / curr.activeDays : 0;
    const prevDailyAvg = prev.activeDays > 0 ? prev.totalKg / prev.activeDays : 0;

    const rows = [
      {
        label: 'TOTAL',
        isTotal: true,
        currKg: curr.totalKg,
        prevKg: prev.totalKg,
        currOrders: curr.totalOrders,
        prevOrders: prev.totalOrders,
      },
      ...CATEGORY_ORDER.map((cat) => ({
        label: cat,
        isTotal: false,
        currKg: Math.round(curr.byCat[cat].kg * 100) / 100,
        prevKg: Math.round(prev.byCat[cat].kg * 100) / 100,
        currOrders: curr.byCat[cat].orders,
        prevOrders: prev.byCat[cat].orders,
      })),
    ].map((r) => {
      const cVal = metric === 'kg' ? r.currKg : r.currOrders;
      const pVal = metric === 'kg' ? r.prevKg : r.prevOrders;
      return {
        ...r,
        cVal,
        pVal,
        diff: cVal - pVal,
        pct: calcPctChange(cVal, pVal),
      };
    });

    return {
      currLabel: formatMonthShortID(activeMonth),
      prevLabel: formatMonthShortID(activeCompareMonth),
      scopeLabel: compareMode === 'mtd' ? `Tgl 1–${maxCurrDay}` : 'Bulan Penuh',
      maxCurrDay,
      curr,
      prev,
      currVal,
      prevVal,
      delta,
      pct,
      currDailyAvg,
      prevDailyAvg,
      rows,
    };
  }, [scopedRecords, activeMonth, activeCompareMonth, compareMode, metric, referenceEndDate]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      if (!comparison) return {};
      const isDark = currentTheme === 'dark';
      const labelColor = isDark ? '#A1A1AA' : '#52525B';
      const gridLineColor = isDark ? 'rgba(161,161,170,0.12)' : 'rgba(24,24,27,0.07)';

      const categories = comparison.rows.map((r) => r.label);
      const prevData = comparison.rows.map((r) => r.pVal);
      const currData = comparison.rows.map((r) => r.cVal);

      return {
        textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          backgroundColor: isDark ? '#181A1F' : '#FFFFFF',
          borderColor: isDark ? '#27272A' : '#E4E4E7',
          textStyle: { color: isDark ? '#F4F4F5' : '#18181B', fontSize: 12 },
          formatter: (params: unknown) => {
            const arr = (Array.isArray(params) ? params : []) as {
              axisValueLabel?: string;
            }[];
            if (arr.length === 0) return '';
            const row = comparison.rows.find((r) => r.label === arr[0].axisValueLabel);
            if (!row) return '';
            const fmt = (v: number) =>
              metric === 'kg' ? `${formatKg(v)} kg` : `${formatInt(v)} order`;
            const pctTxt =
              row.pct === null
                ? 'Baru'
                : `${row.pct >= 0 ? '+' : ''}${row.pct.toFixed(1)}%`;
            return `
              <div style="font-weight:600;margin-bottom:4px;">${row.label} (${comparison.scopeLabel})</div>
              <div>${comparison.prevLabel}: <b>${fmt(row.pVal)}</b></div>
              <div>${comparison.currLabel}: <b>${fmt(row.cVal)}</b></div>
              <div style="border-top:1px solid rgba(113,113,122,0.2);margin-top:4px;padding-top:4px;">
                Selisih: <b>${row.diff >= 0 ? '+' : ''}${fmt(row.diff)} (${pctTxt})</b>
              </div>
            `;
          },
        },
        legend: {
          top: 6,
          right: 12,
          textStyle: { color: labelColor, fontSize: 11 },
        },
        grid: {
          top: 40,
          left: 14,
          right: 14,
          bottom: 12,
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: categories,
          axisLine: { lineStyle: { color: gridLineColor } },
          axisTick: { show: false },
          axisLabel: { color: labelColor, fontSize: 11, fontWeight: 600 },
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: gridLineColor, type: 'dashed' } },
          axisLabel: {
            color: labelColor,
            fontSize: 10,
            formatter: (v: number) =>
              metric === 'kg' ? (v >= 1000 ? `${(v / 1000).toFixed(0)}t` : `${v}`) : `${v}`,
          },
        },
        series: [
          {
            name: `${comparison.prevLabel} (Pembanding)`,
            type: 'bar',
            barMaxWidth: 26,
            data: prevData,
            itemStyle: {
              borderRadius: [4, 4, 0, 0],
              color: isDark ? '#52525B' : '#CBD5E1',
            },
          },
          {
            name: `${comparison.currLabel} (Berjalan)`,
            type: 'bar',
            barMaxWidth: 26,
            data: currData,
            itemStyle: {
              borderRadius: [4, 4, 0, 0],
              color: '#BE123C',
            },
          },
        ],
      };
    },
    [comparison, metric]
  );

  const fmtVal = (v: number) =>
    metric === 'kg' ? `${formatKg(v)} kg` : `${formatInt(v)} order`;

  const renderPctBadge = (pct: number | null) => {
    if (pct === null) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
          Baru
        </span>
      );
    }
    if (pct > 0.05) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 tabular-nums">
          <ArrowUpRight className="h-3 w-3" />+{pct.toFixed(1)}%
        </span>
      );
    }
    if (pct < -0.05) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 tabular-nums">
          <ArrowDownRight className="h-3 w-3" />
          {pct.toFixed(1)}%
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 tabular-nums">
        <Minus className="h-3 w-3" />
        0,0%
      </span>
    );
  };

  const monthChoicesDesc = useMemo(() => [...availableMonths].reverse(), [availableMonths]);

  return (
    <section className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
      {/* Section Header & Two Independent Month Selectors */}
      <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Perbandingan Bulan Berjalan vs Bulan Lalu (MoM)
            </h2>
            {comparison && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                {comparison.currLabel} vs {comparison.prevLabel}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Pilih masing-masing bulan berjalan dan bulan pembanding secara bebas (Bulan Penuh atau MTD Adil)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Independent Dropdown 1: Bulan Berjalan */}
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span className="text-[11px] font-medium text-zinc-400">
              Berjalan:
            </span>
            <select
              aria-label="Pilih bulan berjalan"
              value={activeMonth}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedMonth(next);
                setCompareMonth(pickPrevFor(next));
              }}
              className="bg-transparent font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none cursor-pointer"
            >
              {monthChoicesDesc.map((m) => (
                <option
                  key={m}
                  value={m}
                  className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                >
                  {formatMonthShortID(m)}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs font-medium text-zinc-400">vs</span>

          {/* Independent Dropdown 2: Bulan Pembanding / Lalu */}
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span className="text-[11px] font-medium text-zinc-400">
              Lalu:
            </span>
            <select
              aria-label="Pilih bulan pembanding"
              value={activeCompareMonth}
              onChange={(e) => setCompareMonth(e.target.value)}
              className="bg-transparent font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none cursor-pointer"
            >
              {!monthChoicesDesc.includes(activeCompareMonth) && activeCompareMonth && (
                <option
                  value={activeCompareMonth}
                  className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                >
                  {formatMonthShortID(activeCompareMonth)}
                </option>
              )}
              {monthChoicesDesc.map((m) => (
                <option
                  key={m}
                  value={m}
                  className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                >
                  {formatMonthShortID(m)}
                </option>
              ))}
            </select>
          </div>

          {/* Full Month vs MTD Adil */}
          <div className="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setCompareMode('full')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                compareMode === 'full'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Bulan Penuh
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('mtd')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                compareMode === 'mtd'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              MTD Adil
            </button>
          </div>

          {/* Metric Toggle */}
          <div className="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setMetric('kg')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                metric === 'kg'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              KG
            </button>
            <button
              type="button"
              onClick={() => setMetric('orders')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                metric === 'orders'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Order
            </button>
          </div>
        </div>
      </div>

      {!comparison ? (
        <div className="p-10 text-center text-sm text-zinc-400">
          Tidak ada data untuk perbandingan bulan.
        </div>
      ) : (
        <div className="p-5 space-y-5">
          {/* 3 Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-4">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Bulan Berjalan ({comparison.currLabel} · {comparison.scopeLabel})
              </div>
              <div className="mt-1.5 text-xl font-semibold text-zinc-900 dark:text-white tabular-nums">
                {fmtVal(comparison.currVal)}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                {formatInt(comparison.curr.activeDays)} hari aktif · Ø {formatKg(comparison.currDailyAvg, 1)} kg/hari
              </div>
            </div>

            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-4">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Bulan Pembanding ({comparison.prevLabel} · {comparison.scopeLabel})
              </div>
              <div className="mt-1.5 text-xl font-semibold text-zinc-900 dark:text-white tabular-nums">
                {fmtVal(comparison.prevVal)}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                {formatInt(comparison.prev.activeDays)} hari aktif · Ø {formatKg(comparison.prevDailyAvg, 1)} kg/hari
              </div>
            </div>

            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Selisih MoM
                </span>
                {renderPctBadge(comparison.pct)}
              </div>
              <div
                className={`mt-1.5 text-xl font-semibold tabular-nums ${
                  comparison.delta >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {comparison.delta >= 0 ? '+' : ''}
                {fmtVal(comparison.delta)}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {compareMode === 'mtd'
                  ? `Perbandingan adil s.d. tanggal ${comparison.maxCurrDay}`
                  : 'Gunakan "MTD Adil" jika bulan berjalan belum penuh'}
              </div>
            </div>
          </div>

          {/* Chart + Breakdown Table */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-7">
              <ChartContainer
                title={`Grafik ${comparison.prevLabel} vs ${comparison.currLabel}`}
                subtitle={`Perbandingan per proses (${comparison.scopeLabel})`}
                theme={theme}
                isEmpty={false}
                heightClass="h-[290px]"
                buildOption={buildOption}
                footerNote="Batang abu-abu: Bulan Pembanding · Batang merah: Bulan Berjalan"
              />
            </div>

            <div className="xl:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Rincian Perubahan per Proses
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50/60 dark:bg-zinc-900/30 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    <tr>
                      <th className="px-3.5 py-2.5">Proses</th>
                      <th className="px-3 py-2.5 text-right">{comparison.prevLabel}</th>
                      <th className="px-3 py-2.5 text-right">{comparison.currLabel}</th>
                      <th className="px-3.5 py-2.5 text-right">MoM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {comparison.rows.map((r) => (
                      <tr
                        key={r.label}
                        className={
                          r.isTotal
                            ? 'bg-zinc-50/80 dark:bg-zinc-900/40 font-semibold'
                            : 'hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40'
                        }
                      >
                        <td className="px-3.5 py-2.5">
                          {r.isTotal ? (
                            <span className="text-zinc-900 dark:text-white font-semibold">
                              TOTAL
                            </span>
                          ) : (
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${
                                CATEGORY_BADGE_CLASSES[r.label as ButcherCategory]
                              }`}
                            >
                              {r.label}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {metric === 'kg' ? formatKg(r.pVal, 1) : formatInt(r.pVal)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-zinc-900 dark:text-white tabular-nums">
                          {metric === 'kg' ? formatKg(r.cVal, 1) : formatInt(r.cVal)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          {renderPctBadge(r.pct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
