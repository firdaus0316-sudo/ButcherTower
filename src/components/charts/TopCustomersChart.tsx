import React, { useCallback, useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_COLORS,
  formatInt,
  formatKg,
  truncateText,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface TopCustomersChartProps {
  records: ButcherRecord[];
  theme: ThemeMode;
  onSelectCustomer?: (customer: string) => void;
}

export const TopCustomersChart: React.FC<TopCustomersChartProps> = ({
  records,
  theme,
  onSelectCustomer,
}) => {
  const [metric, setMetric] = useState<'kg' | 'orders'>('kg');

  const topCustomers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        kg: number;
        orders: number;
        catKg: Record<ButcherCategory, number>;
        itemKg: Map<string, number>;
      }
    >();

    for (const r of records) {
      let entry = map.get(r.customer);
      if (!entry) {
        entry = {
          name: r.customer,
          kg: 0,
          orders: 0,
          catKg: { POTONG: 0, REPACK: 0, REVACUUM: 0, LAINNYA: 0 },
          itemKg: new Map(),
        };
        map.set(r.customer, entry);
      }
      entry.kg += r.totalKg;
      entry.orders += 1;
      entry.catKg[r.category] += r.totalKg;
      entry.itemKg.set(r.itemName, (entry.itemKg.get(r.itemName) ?? 0) + r.totalKg);
    }

    return [...map.values()]
      .sort((a, b) => (metric === 'kg' ? b.kg - a.kg : b.orders - a.orders))
      .slice(0, 10)
      .map((c, idx) => {
        const domCat = (Object.entries(c.catKg).sort((a, b) => b[1] - a[1])[0]?.[0] ??
          'POTONG') as ButcherCategory;
        const topItem = [...c.itemKg.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';
        return {
          rank: idx + 1,
          name: c.name,
          shortName: truncateText(c.name, 22),
          kg: Math.round(c.kg * 100) / 100,
          orders: c.orders,
          domCat,
          topItem,
          color: CATEGORY_COLORS[domCat],
        };
      });
  }, [records, metric]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      const isDark = currentTheme === 'dark';
      const labelColor = isDark ? '#A1A1AA' : '#52525B';
      const gridLineColor = isDark ? 'rgba(161,161,170,0.12)' : 'rgba(24,24,27,0.07)';

      const reversed = [...topCustomers].reverse();
      const yLabels = reversed.map((c) => `#${c.rank} ${c.shortName}`);
      const data = reversed.map((c) => ({
        value: metric === 'kg' ? c.kg : c.orders,
        customer: c.name,
        rank: c.rank,
        kg: c.kg,
        orders: c.orders,
        domCat: c.domCat,
        topItem: c.topItem,
        itemStyle: {
          borderRadius: [0, 5, 5, 0],
          color: c.color,
        },
      }));

      return {
        textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          backgroundColor: isDark ? '#181A1F' : '#FFFFFF',
          borderColor: isDark ? '#27272A' : '#E4E4E7',
          textStyle: { color: isDark ? '#F4F4F5' : '#18181B', fontSize: 12 },
          formatter: (params: unknown) => {
            const arr = (Array.isArray(params) ? params : [params]) as {
              data?: {
                customer: string;
                rank: number;
                kg: number;
                orders: number;
                domCat: string;
                topItem: string;
              };
            }[];
            const d = arr[0]?.data;
            if (!d) return '';
            return `
              <div style="font-weight:600;margin-bottom:4px;">#${d.rank} ${d.customer}</div>
              <div>Volume: <b>${formatKg(d.kg)} kg</b></div>
              <div>Pekerjaan: <b>${formatInt(d.orders)} order</b></div>
              <div>Dominan: <b>${d.domCat}</b></div>
              <div style="max-width:240px;white-space:normal;margin-top:2px;opacity:0.8;">Item Utama: ${d.topItem}</div>
            `;
          },
        },
        grid: {
          top: 10,
          left: 12,
          right: 68,
          bottom: 10,
          containLabel: true,
        },
        xAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: gridLineColor, type: 'dashed' } },
          axisLabel: {
            color: labelColor,
            fontSize: 10,
            formatter: (v: number) =>
              metric === 'kg' ? (v >= 1000 ? `${(v / 1000).toFixed(0)}t` : `${v}`) : `${v}`,
          },
        },
        yAxis: {
          type: 'category',
          data: yLabels,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: labelColor, fontSize: 11, fontWeight: 500 },
        },
        series: [
          {
            type: 'bar',
            barWidth: 15,
            data,
            label: {
              show: true,
              position: 'right',
              color: labelColor,
              fontSize: 10,
              fontFamily: 'Inter, system-ui, sans-serif',
              formatter: (p: unknown) => {
                const d = (p as { data?: { kg: number; orders: number } })?.data;
                if (!d) return '';
                return metric === 'kg'
                  ? `${formatKg(d.kg, 0)} kg`
                  : `${formatInt(d.orders)}`;
              },
            },
          },
        ],
      };
    },
    [topCustomers, metric]
  );

  const handleClick = useCallback(
    (params: unknown) => {
      const p = params as { data?: { customer?: string } };
      if (p?.data?.customer && onSelectCustomer) {
        onSelectCustomer(p.data.customer);
      }
    },
    [onSelectCustomer]
  );

  return (
    <ChartContainer
      title="Top 10 Customer"
      subtitle="Peringkat pelanggan terbesar berdasarkan warna kategori dominan"
      theme={theme}
      isEmpty={records.length === 0}
      heightClass="h-[320px]"
      buildOption={buildOption}
      onChartClick={handleClick}
      footerNote="Klik batang customer untuk memfilter dashboard ke customer tersebut"
      headerExtra={
        <div className="inline-flex rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setMetric('kg')}
            className={`px-2 py-1 rounded-md transition-colors ${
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
            className={`px-2 py-1 rounded-md transition-colors ${
              metric === 'orders'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-semibold'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            Order
          </button>
        </div>
      }
    />
  );
};
