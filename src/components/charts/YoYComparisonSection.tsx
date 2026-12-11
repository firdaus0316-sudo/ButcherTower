import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { ArrowDownRight, ArrowUpRight, CalendarClock } from 'lucide-react';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_ORDER,
  formatInt,
  formatKg,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface YoYComparisonSectionProps {
  scopedRecords: ButcherRecord[];
  theme: ThemeMode;
}

const MONTH_LABELS_12 = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const YEAR_PALETTE = ['#BE123C', '#0F766E', '#D97706', '#2563EB', '#64748B'];

export const YoYComparisonSection: React.FC<YoYComparisonSectionProps> = ({
  scopedRecords,
  theme,
}) => {
  const [metric, setMetric] = useState<'kg' | 'orders'>('kg');
  const [processFilter, setProcessFilter] = useState<'ALL' | ButcherCategory>('ALL');

  const yoyData = useMemo(() => {
    const filtered =
      processFilter === 'ALL'
        ? scopedRecords
        : scopedRecords.filter((r) => r.category === processFilter);

    const yearSet = new Set<string>();
    const monthAgg = new Map<string, { kg: number; orders: number }>();

    for (const r of filtered) {
      const yr = r.monthKey.slice(0, 4);
      yearSet.add(yr);
      const prev = monthAgg.get(r.monthKey) ?? { kg: 0, orders: 0 };
      prev.kg += r.totalKg;
      prev.orders += 1;
      monthAgg.set(r.monthKey, prev);
    }

    const years = [...yearSet].sort();

    const byYear = years.map((yr, idx) => {
      const monthlyValues: (number | null)[] = [];
      let totalKg = 0;
      let totalOrders = 0;
      let activeMonths = 0;

      for (let m = 1; m <= 12; m++) {
        const key = `${yr}-${String(m).padStart(2, '0')}`;
        const cell = monthAgg.get(key);
        if (!cell) {
          monthlyValues.push(null);
        } else {
          activeMonths += 1;
          totalKg += cell.kg;
          totalOrders += cell.orders;
          monthlyValues.push(
            metric === 'kg' ? Math.round(cell.kg * 100) / 100 : cell.orders
          );
        }
      }

      return {
        year: yr,
        color: YEAR_PALETTE[idx % YEAR_PALETTE.length],
        monthlyValues,
        totalKg: Math.round(totalKg * 100) / 100,
        totalOrders,
        activeMonths,
        avgKgPerMonth: activeMonths > 0 ? totalKg / activeMonths : 0,
        avgOrdersPerMonth: activeMonths > 0 ? totalOrders / activeMonths : 0,
      };
    });

    return { years, byYear, hasRecords: filtered.length > 0 };
  }, [scopedRecords, processFilter, metric]);

  const [baseYear, setBaseYear] = useState<string>('');
  const [targetYear, setTargetYear] = useState<string>('');

  useEffect(() => {
    const yrs = yoyData.years;
    if (yrs.length >= 2) {
      setBaseYear((prev) => (yrs.includes(prev) ? prev : yrs[yrs.length - 2]));
      setTargetYear((prev) => (yrs.includes(prev) ? prev : yrs[yrs.length - 1]));
    } else if (yrs.length === 1) {
      setBaseYear(yrs[0]);
      setTargetYear(yrs[0]);
    }
  }, [yoyData.years]);

  const growthSummary = useMemo(() => {
    if (yoyData.years.length < 2) return null;
    const yBase = yoyData.byYear.find((y) => y.year === baseYear);
    const yTarget = yoyData.byYear.find((y) => y.year === targetYear);
    if (!yBase || !yTarget) return null;

    const valBase = metric === 'kg' ? yBase.totalKg : yBase.totalOrders;
    const valTarget = metric === 'kg' ? yTarget.totalKg : yTarget.totalOrders;
    const diff = valTarget - valBase;
    const pct = valBase > 0 ? (diff / valBase) * 100 : null;

    let overlapBase = 0;
    let overlapTarget = 0;
    let overlapMonths = 0;
    for (let i = 0; i < 12; i++) {
      const a = yBase.monthlyValues[i];
      const b = yTarget.monthlyValues[i];
      if (a !== null && b !== null) {
        overlapBase += a;
        overlapTarget += b;
        overlapMonths += 1;
      }
    }
    const overlapPct =
      overlapMonths > 0 && overlapBase > 0
        ? ((overlapTarget - overlapBase) / overlapBase) * 100
        : null;

    return {
      baseYear: yBase.year,
      targetYear: yTarget.year,
      valBase,
      valTarget,
      diff,
      pct,
      overlapMonths,
      overlapPct,
    };
  }, [yoyData, baseYear, targetYear, metric]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      const isDark = currentTheme === 'dark';
      const labelColor = isDark ? '#A1A1AA' : '#52525B';
      const gridLineColor = isDark ? 'rgba(161,161,170,0.12)' : 'rgba(24,24,27,0.07)';

      const series: echarts.SeriesOption[] = yoyData.byYear.map((yr) => ({
        name: `Tahun ${yr.year}`,
        type: 'line',
        smooth: 0.3,
        symbol: 'circle',
        symbolSize: 7,
        connectNulls: false,
        data: yr.monthlyValues,
        lineStyle: {
          width: 2.5,
          color: yr.color,
        },
        itemStyle: {
          color: yr.color,
          borderColor: isDark ? '#181A1F' : '#FFFFFF',
          borderWidth: 2,
        },
      }));

      return {
        textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
        tooltip: {
          trigger: 'axis',
          backgroundColor: isDark ? '#181A1F' : '#FFFFFF',
          borderColor: isDark ? '#27272A' : '#E4E4E7',
          textStyle: { color: isDark ? '#F4F4F5' : '#18181B', fontSize: 12 },
          formatter: (params: unknown) => {
            const list = (Array.isArray(params) ? params : []) as {
              axisValueLabel?: string;
              seriesName?: string;
              value?: number | null;
              color?: string;
            }[];
            if (list.length === 0) return '';
            const monthName = list[0].axisValueLabel ?? '';
            const rows = list
              .map((p) => {
                const v = p.value;
                const txt =
                  v === null || v === undefined
                    ? '<span style="opacity:0.5;">Belum ada data</span>'
                    : metric === 'kg'
                    ? `<b>${formatKg(Number(v))} kg</b>`
                    : `<b>${formatInt(Number(v))} order</b>`;
                return `<div style="display:flex;justify-content:space-between;gap:14px;align-items:center;">
                  <span style="display:inline-flex;align-items:center;gap:6px;">
                    <span style="width:8px;height:8px;border-radius:999px;background:${p.color};display:inline-block;"></span>
                    ${p.seriesName}
                  </span>
                  <span style="font-variant-numeric:tabular-nums;">${txt}</span>
                </div>`;
              })
              .join('');
            return `<div style="font-weight:600;margin-bottom:6px;">Bulan ${monthName}</div>${rows}`;
          },
        },
        legend: {
          top: 6,
          right: 16,
          textStyle: { color: labelColor, fontSize: 11 },
        },
        grid: {
          top: 42,
          left: 16,
          right: 20,
          bottom: 14,
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: MONTH_LABELS_12,
          axisLine: { lineStyle: { color: gridLineColor } },
          axisTick: { show: false },
          axisLabel: { color: labelColor, fontSize: 11, fontWeight: 500 },
        },
        yAxis: {
          type: 'value',
          name: metric === 'kg' ? 'Total (KG)' : 'Order',
          nameTextStyle: { color: labelColor, fontSize: 11 },
          splitLine: { lineStyle: { color: gridLineColor, type: 'dashed' } },
          axisLabel: {
            color: labelColor,
            fontSize: 11,
            formatter: (v: number) =>
              metric === 'kg' ? (v >= 1000 ? `${(v / 1000).toFixed(0)}t` : `${v}`) : `${v}`,
          },
        },
        series,
      };
    },
    [yoyData.byYear, metric]
  );

  return (
    <section className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Perbandingan Tahun ke Tahun (YoY)
            </h2>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
              {yoyData.years.length > 1
                ? `${yoyData.years[0]}–${yoyData.years[yoyData.years.length - 1]}`
                : `Baseline ${yoyData.years[0] ?? '2026'}`}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Kurva musiman Jan–Des lintas tahun; otomatis membandingkan tahun baru saat data ditambahkan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter proses YoY"
            value={processFilter}
            onChange={(e) => setProcessFilter(e.target.value as 'ALL' | ButcherCategory)}
            className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Semua Proses</option>
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                Proses: {c}
              </option>
            ))}
          </select>

          {yoyData.years.length >= 2 && (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2.5 py-1 text-xs">
              <select
                aria-label="Tahun pembanding awal"
                value={baseYear}
                onChange={(e) => setBaseYear(e.target.value)}
                className="bg-transparent font-semibold text-zinc-700 dark:text-zinc-200 focus:outline-none"
              >
                {yoyData.years.map((y) => (
                  <option key={y} value={y} className="bg-white dark:bg-zinc-900">
                    {y}
                  </option>
                ))}
              </select>
              <span className="text-zinc-400">vs</span>
              <select
                aria-label="Tahun target"
                value={targetYear}
                onChange={(e) => setTargetYear(e.target.value)}
                className="bg-transparent font-semibold text-zinc-700 dark:text-zinc-200 focus:outline-none"
              >
                {yoyData.years.map((y) => (
                  <option key={y} value={y} className="bg-white dark:bg-zinc-900">
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}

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

      <div className="p-5 space-y-5">
        {/* Annual Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {yoyData.byYear.map((yr) => (
            <div
              key={yr.year}
              className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: yr.color }}
                  />
                  Tahun {yr.year}
                </span>
                <span className="text-[11px] text-zinc-400">
                  {yr.activeMonths} bulan aktif
                </span>
              </div>
              <div className="mt-1.5 text-xl font-semibold text-zinc-900 dark:text-white tabular-nums">
                {metric === 'kg'
                  ? `${formatKg(yr.totalKg)} kg`
                  : `${formatInt(yr.totalOrders)} order`}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                Rata-rata:{' '}
                {metric === 'kg'
                  ? `${formatKg(yr.avgKgPerMonth)} kg/bln`
                  : `${formatKg(yr.avgOrdersPerMonth, 1)} order/bln`}
              </div>
            </div>
          ))}

          {growthSummary ? (
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  Pertumbuhan YoY ({growthSummary.targetYear} vs {growthSummary.baseYear})
                </span>
                {growthSummary.pct !== null && (
                  <span
                    className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums ${
                      growthSummary.pct >= 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {growthSummary.pct >= 0 ? (
                      <ArrowUpRight className="h-3 w-3" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3" />
                    )}
                    {growthSummary.pct >= 0 ? '+' : ''}
                    {growthSummary.pct.toFixed(1)}%
                  </span>
                )}
              </div>
              <div
                className={`mt-1.5 text-xl font-semibold tabular-nums ${
                  growthSummary.diff >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {growthSummary.diff >= 0 ? '+' : ''}
                {metric === 'kg'
                  ? `${formatKg(growthSummary.diff)} kg`
                  : `${formatInt(growthSummary.diff)} order`}
              </div>
              <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {growthSummary.overlapMonths > 0 && growthSummary.overlapPct !== null
                  ? `Bulan sejajar (${growthSummary.overlapMonths} bln): ${
                      growthSummary.overlapPct >= 0 ? '+' : ''
                    }${growthSummary.overlapPct.toFixed(1)}%`
                  : 'Perbandingan total tahunan'}
              </div>
            </div>
          ) : (
            <div className="md:col-span-2 rounded-lg bg-zinc-50/70 dark:bg-zinc-900/40 border border-dashed border-zinc-300 dark:border-zinc-700 p-4 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 shrink-0">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                  Siap Perbandingan Multi-Tahun (YoY)
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Dataset saat ini baru mencakup tahun <strong>2026</strong> (Apr–Des). Ketika data tahun berikutnya (misalnya <strong>2027</strong>) masuk ke Google Sheet dan diperbarui lewat menu <strong>Sinkronisasi Data</strong>, grafik ini otomatis menampilkan garis perbandingan tahun-ke-tahun dan persentase pertumbuhan YoY.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 12-Month Multi-Year Chart */}
        <ChartContainer
          title="Kurva Perbandingan 12 Bulan Lintas Tahun"
          subtitle={`Skala Jan–Des (${processFilter === 'ALL' ? 'Semua Proses' : `Proses ${processFilter}`})`}
          theme={theme}
          isEmpty={!yoyData.hasRecords}
          heightClass="h-[300px]"
          buildOption={buildOption}
          footerNote="Setiap tahun ditampilkan sebagai garis terpisah pada sumbu Jan–Des"
        />
      </div>
    </section>
  );
};
