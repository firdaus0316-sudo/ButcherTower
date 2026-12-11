import React, { useCallback, useMemo } from 'react';
import type * as echarts from 'echarts';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_COLORS,
  CATEGORY_ORDER,
  formatInt,
  formatKg,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface CategoryDonutChartProps {
  records: ButcherRecord[];
  activeCategories: ButcherCategory[];
  theme: ThemeMode;
  onToggleCategory: (cat: ButcherCategory) => void;
}

interface SliceSummary {
  category: ButcherCategory;
  kg: number;
  orders: number;
  pct: number;
  color: string;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  records,
  activeCategories,
  theme,
  onToggleCategory,
}) => {
  const { slices, totalKg, totalOrders } = useMemo(() => {
    const map = new Map<ButcherCategory, { kg: number; orders: number }>();
    let sumKg = 0;

    for (const r of records) {
      const prev = map.get(r.category) ?? { kg: 0, orders: 0 };
      prev.kg += r.totalKg;
      prev.orders += 1;
      map.set(r.category, prev);
      sumKg += r.totalKg;
    }

    const list: SliceSummary[] = CATEGORY_ORDER.map((cat) => {
      const found = map.get(cat) ?? { kg: 0, orders: 0 };
      const kg = Math.round(found.kg * 100) / 100;
      return {
        category: cat,
        kg,
        orders: found.orders,
        pct: sumKg > 0 ? (kg / sumKg) * 100 : 0,
        color: CATEGORY_COLORS[cat],
      };
    }).filter((s) => s.kg > 0 || s.orders > 0);

    return { slices: list, totalKg: sumKg, totalOrders: records.length };
  }, [records]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      const isDark = currentTheme === 'dark';
      const borderColor = isDark ? '#181A1F' : '#FFFFFF';
      const titleColor = isDark ? '#F4F4F5' : '#18181B';
      const subColor = isDark ? '#A1A1AA' : '#71717A';

      const seriesData = slices.map((s) => {
        const isSelected = activeCategories.includes(s.category);
        return {
          name: s.category,
          value: s.kg,
          orders: s.orders,
          pct: s.pct,
          itemStyle: {
            color: s.color,
            opacity: activeCategories.length === 0 || isSelected ? 1 : 0.35,
            borderRadius: 6,
            borderColor,
            borderWidth: 2,
          },
        };
      });

      const tonLabel =
        totalKg >= 1000
          ? `${formatKg(totalKg / 1000, 2)} t`
          : `${formatKg(totalKg, 1)} kg`;

      return {
        textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
        tooltip: {
          trigger: 'item',
          backgroundColor: isDark ? '#181A1F' : '#FFFFFF',
          borderColor: isDark ? '#27272A' : '#E4E4E7',
          textStyle: { color: isDark ? '#F4F4F5' : '#18181B', fontSize: 12 },
          formatter: (params: unknown) => {
            const p = params as {
              data?: { name: string; value: number; orders: number; pct: number };
            };
            if (!p?.data) return '';
            const d = p.data;
            return `
              <div style="font-weight:600;margin-bottom:4px;">${d.name}</div>
              <div>Volume: <b>${formatKg(d.value)} kg</b> (${d.pct.toFixed(2)}%)</div>
              <div>Pekerjaan: <b>${formatInt(d.orders)} order</b></div>
            `;
          },
        },
        title: {
          text: tonLabel,
          subtext: `${formatInt(totalOrders)} order`,
          left: 'center',
          top: '42%',
          textStyle: {
            fontSize: 19,
            fontWeight: 600,
            fontFamily: 'Inter, system-ui, sans-serif',
            color: titleColor,
          },
          subtextStyle: {
            fontSize: 11,
            color: subColor,
          },
        },
        series: [
          {
            name: 'Kategori',
            type: 'pie',
            radius: ['55%', '79%'],
            center: ['50%', '50%'],
            avoidLabelOverlap: true,
            minAngle: 6,
            padAngle: 1.5,
            label: {
              show: true,
              color: isDark ? '#D4D4D8' : '#3F3F46',
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: unknown) => {
                const p = params as { data?: { name: string; pct: number } };
                if (!p?.data) return '';
                return `${p.data.name}\n${p.data.pct.toFixed(1)}%`;
              },
            },
            labelLine: {
              length: 12,
              length2: 10,
              lineStyle: { color: isDark ? '#3F3F46' : '#D4D4D8' },
            },
            emphasis: {
              scale: true,
              scaleSize: 5,
            },
            data: seriesData,
          },
        ],
      };
    },
    [slices, activeCategories, totalKg, totalOrders]
  );

  const handleClick = useCallback(
    (params: unknown) => {
      const p = params as { name?: ButcherCategory };
      if (p?.name && CATEGORY_ORDER.includes(p.name)) {
        onToggleCategory(p.name);
      }
    },
    [onToggleCategory]
  );

  return (
    <ChartContainer
      title="Proporsi Kategori Pekerjaan"
      subtitle="Distribusi pangsa berat (KG) antar kategori proses warehouse"
      theme={theme}
      isEmpty={records.length === 0}
      heightClass="h-[320px]"
      buildOption={buildOption}
      onChartClick={handleClick}
      footerNote={`Total: ${formatKg(totalKg)} kg · Klik segmen atau badge untuk filter`}
      headerExtra={
        <div className="flex flex-wrap gap-1.5">
          {slices.map((s) => {
            const selected = activeCategories.includes(s.category);
            return (
              <button
                key={s.category}
                type="button"
                onClick={() => onToggleCategory(s.category)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  selected
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                    : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.category}</span>
                <span className="text-[10px] opacity-75 tabular-nums">
                  {s.pct.toFixed(1)}%
                </span>
              </button>
            );
          })}
        </div>
      }
    />
  );
};
