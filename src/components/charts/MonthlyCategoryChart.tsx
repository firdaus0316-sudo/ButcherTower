import React, { useCallback, useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_COLORS,
  CATEGORY_ORDER,
  formatInt,
  formatKg,
  formatMonthShortID,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface MonthlyCategoryChartProps {
  records: ButcherRecord[];
  theme: ThemeMode;
  onSelectCategory?: (category: ButcherCategory) => void;
}

export const MonthlyCategoryChart: React.FC<MonthlyCategoryChartProps> = ({
  records,
  theme,
  onSelectCategory,
}) => {
  const [metric, setMetric] = useState<'kg' | 'orders'>('kg');
  const [layout, setLayout] = useState<'stacked' | 'grouped'>('stacked');

  const aggregated = useMemo(() => {
    const monthSet = new Set<string>();
    const cellMap = new Map<string, { kg: number; orders: number }>();

    for (const r of records) {
      monthSet.add(r.monthKey);
      const key = `${r.monthKey}__${r.category}`;
      const prev = cellMap.get(key) ?? { kg: 0, orders: 0 };
      prev.kg += r.totalKg;
      prev.orders += 1;
      cellMap.set(key, prev);
    }

    const months = [...monthSet].sort();
    const monthLabels = months.map(formatMonthShortID);

    const activeCategories = CATEGORY_ORDER.filter((cat) =>
      months.some((m) => {
        const entry = cellMap.get(`${m}__${cat}`);
        return entry && (entry.kg > 0 || entry.orders > 0);
      })
    );

    const seriesByCat = activeCategories.map((cat) => ({
      category: cat,
      values: months.map((m) => {
        const val = cellMap.get(`${m}__${cat}`) ?? { kg: 0, orders: 0 };
        return metric === 'kg' ? Math.round(val.kg * 100) / 100 : val.orders;
      }),
    }));

    const totals = months.map((m) => {
      let sum = 0;
      for (const cat of CATEGORY_ORDER) {
        const val = cellMap.get(`${m}__${cat}`);
        if (val) sum += metric === 'kg' ? val.kg : val.orders;
      }
      return metric === 'kg' ? Math.round(sum * 100) / 100 : sum;
    });

    return { monthLabels, seriesByCat, totals };
  }, [records, metric]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      const isDark = currentTheme === 'dark';
      const labelColor = isDark ? '#A1A1AA' : '#52525B';
      const gridLineColor = isDark ? 'rgba(161,161,170,0.12)' : 'rgba(24,24,27,0.07)';
      const isStacked = layout === 'stacked';

      const barSeries: echarts.SeriesOption[] = aggregated.seriesByCat.map((item) => ({
        name: item.category,
        type: 'bar',
        stack: isStacked ? 'total' : undefined,
        barMaxWidth: isStacked ? 34 : 18,
        data: item.values,
        emphasis: { focus: 'series' },
        itemStyle: {
          borderRadius: isStacked ? [2, 2, 0, 0] : [4, 4, 0, 0],
          color: CATEGORY_COLORS[item.category],
        },
      }));

      const trendSeries: echarts.SeriesOption = {
        name: 'Total Tren',
        type: 'line',
        smooth: 0.3,
        symbol: 'circle',
        symbolSize: 7,
        data: aggregated.totals,
        lineStyle: {
          width: 2.5,
          color: isDark ? '#E4E4E7' : '#18181B',
          type: isStacked ? 'solid' : 'dashed',
        },
        itemStyle: {
          color: isDark ? '#E4E4E7' : '#18181B',
          borderColor: isDark ? '#181A1F' : '#FFFFFF',
          borderWidth: 2,
        },
      };

      return {
        textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'shadow',
            shadowStyle: {
              color: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(24, 24, 27, 0.04)',
            },
          },
          backgroundColor: isDark ? '#181A1F' : '#FFFFFF',
          borderColor: isDark ? '#27272A' : '#E4E4E7',
          textStyle: { color: isDark ? '#F4F4F5' : '#18181B', fontSize: 12 },
          formatter: (params: unknown) => {
            const list = (Array.isArray(params) ? params : []) as {
              axisValueLabel?: string;
              seriesName?: string;
              value?: number;
            }[];
            if (list.length === 0) return '';
            const title = list[0].axisValueLabel ?? '';
            const rows = list
              .map((p) => {
                const name = p.seriesName ?? '';
                const val = Number(p.value ?? 0);
                const dotColor =
                  name === 'Total Tren'
                    ? isDark
                      ? '#E4E4E7'
                      : '#18181B'
                    : CATEGORY_COLORS[name as ButcherCategory] ?? '#71717A';
                const formatted =
                  metric === 'kg' ? `${formatKg(val)} kg` : `${formatInt(val)} order`;
                const boldStyle =
                  name === 'Total Tren'
                    ? 'font-weight:600;border-top:1px solid rgba(113,113,122,0.2);padding-top:4px;margin-top:4px;'
                    : '';
                return `<div style="display:flex;justify-content:space-between;gap:16px;align-items:center;${boldStyle}">
                  <span style="display:inline-flex;align-items:center;gap:6px;">
                    <span style="width:8px;height:8px;border-radius:999px;background:${dotColor};display:inline-block;"></span>
                    ${name}
                  </span>
                  <span style="font-variant-numeric:tabular-nums;font-weight:600;">${formatted}</span>
                </div>`;
              })
              .join('');
            return `<div style="font-weight:600;margin-bottom:6px;">${title}</div>${rows}`;
          },
        },
        legend: {
          top: 6,
          right: 16,
          textStyle: { color: labelColor, fontSize: 11 },
          itemWidth: 10,
          itemHeight: 8,
        },
        grid: {
          top: 44,
          left: 16,
          right: 20,
          bottom: 14,
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: aggregated.monthLabels,
          axisLine: { lineStyle: { color: gridLineColor } },
          axisTick: { show: false },
          axisLabel: { color: labelColor, fontSize: 11, fontWeight: 500 },
        },
        yAxis: {
          type: 'value',
          name: metric === 'kg' ? 'Total (KG)' : 'Order',
          nameTextStyle: { color: labelColor, fontSize: 11, padding: [0, 0, 4, 0] },
          splitLine: { lineStyle: { color: gridLineColor, type: 'dashed' } },
          axisLabel: {
            color: labelColor,
            fontSize: 11,
            formatter: (v: number) =>
              metric === 'kg' ? (v >= 1000 ? `${(v / 1000).toFixed(0)}t` : `${v}`) : `${v}`,
          },
        },
        series: [...barSeries, trendSeries],
      };
    },
    [aggregated, metric, layout]
  );

  const handleClick = useCallback(
    (params: unknown) => {
      const p = params as { seriesName?: string };
      const name = p?.seriesName;
      if (name && CATEGORY_ORDER.includes(name as ButcherCategory) && onSelectCategory) {
        onSelectCategory(name as ButcherCategory);
      }
    },
    [onSelectCategory]
  );

  return (
    <ChartContainer
      title="Tren & Output Bulanan per Kategori"
      subtitle="Perbandingan volume POTONG, REPACK, REVACUUM, dan garis total tren tiap bulan"
      theme={theme}
      isEmpty={records.length === 0}
      heightClass="h-[380px]"
      buildOption={buildOption}
      onChartClick={handleClick}
      footerNote="Arahkan kursor untuk rincian bulanan · Klik batang kategori untuk memfilter"
      headerExtra={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setLayout('stacked')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                layout === 'stacked'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Tumpuk
            </button>
            <button
              type="button"
              onClick={() => setLayout('grouped')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                layout === 'grouped'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Grup
            </button>
          </div>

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
              Total KG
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
              Jumlah Order
            </button>
          </div>
        </div>
      }
    />
  );
};
