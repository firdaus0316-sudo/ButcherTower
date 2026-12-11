import React, { useCallback, useMemo } from 'react';
import type * as echarts from 'echarts';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_COLORS,
  formatInt,
  formatKg,
  truncateText,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface TopItemsChartProps {
  records: ButcherRecord[];
  theme: ThemeMode;
  metric: 'kg' | 'orders';
}

export const TopItemsChart: React.FC<TopItemsChartProps> = ({
  records,
  theme,
  metric,
}) => {
  const topItems = useMemo(() => {
    const map = new Map<
      string,
      {
        itemName: string;
        sku: string;
        kg: number;
        orders: number;
        catKg: Record<ButcherCategory, number>;
      }
    >();

    for (const r of records) {
      let entry = map.get(r.itemName);
      if (!entry) {
        entry = {
          itemName: r.itemName,
          sku: r.sku,
          kg: 0,
          orders: 0,
          catKg: { POTONG: 0, REPACK: 0, REVACUUM: 0, LAINNYA: 0 },
        };
        map.set(r.itemName, entry);
      }
      entry.kg += r.totalKg;
      entry.orders += 1;
      entry.catKg[r.category] += r.totalKg;
    }

    return [...map.values()]
      .sort((a, b) => (metric === 'kg' ? b.kg - a.kg : b.orders - a.orders))
      .slice(0, 12)
      .map((item, idx) => {
        const domCat = (Object.entries(item.catKg).sort((a, b) => b[1] - a[1])[0]?.[0] ??
          'POTONG') as ButcherCategory;
        return {
          rank: idx + 1,
          itemName: item.itemName,
          shortName: truncateText(item.itemName, 24),
          sku: item.sku,
          kg: Math.round(item.kg * 100) / 100,
          orders: item.orders,
          domCat,
          color: CATEGORY_COLORS[domCat],
        };
      });
  }, [records, metric]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      const isDark = currentTheme === 'dark';
      const labelColor = isDark ? '#A1A1AA' : '#52525B';
      const gridLineColor = isDark ? 'rgba(161,161,170,0.12)' : 'rgba(24,24,27,0.07)';

      const reversed = [...topItems].reverse();
      const yLabels = reversed.map((i) => `#${i.rank} ${i.shortName}`);
      const data = reversed.map((item) => ({
        value: metric === 'kg' ? item.kg : item.orders,
        ...item,
        itemStyle: {
          borderRadius: [0, 5, 5, 0],
          color: item.color,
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
                rank: number;
                itemName: string;
                sku: string;
                kg: number;
                orders: number;
                domCat: string;
              };
            }[];
            const d = arr[0]?.data;
            if (!d) return '';
            return `
              <div style="font-weight:600;margin-bottom:4px;max-width:250px;white-space:normal;">#${d.rank} ${d.itemName}</div>
              <div>SKU: <b>${d.sku}</b></div>
              <div>Volume: <b>${formatKg(d.kg)} kg</b></div>
              <div>Pekerjaan: <b>${formatInt(d.orders)} order</b></div>
              <div>Kategori Dominan: <b>${d.domCat}</b></div>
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
            barWidth: 14,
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
    [topItems, metric]
  );

  return (
    <ChartContainer
      title="Top 12 Item / SKU Terbesar"
      subtitle="Produk daging dengan volume pemrosesan tertinggi pada filter aktif"
      theme={theme}
      isEmpty={records.length === 0}
      heightClass="h-[390px]"
      buildOption={buildOption}
      footerNote="Warna batang mengikuti kategori dominan item (POTONG / REPACK / REVACUUM)"
    />
  );
};
