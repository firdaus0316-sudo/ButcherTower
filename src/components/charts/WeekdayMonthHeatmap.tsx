import React, { useCallback, useMemo } from 'react';
import type * as echarts from 'echarts';
import type { ButcherRecord, ThemeMode } from '../../types';
import {
  WEEKDAYS_SHORT_MON_FIRST,
  formatInt,
  formatKg,
  formatMonthShortID,
} from '../../utils/formatters';
import { ChartContainer } from './ChartContainer';

interface WeekdayMonthHeatmapProps {
  records: ButcherRecord[];
  theme: ThemeMode;
  metric: 'kg' | 'orders';
}

export const WeekdayMonthHeatmap: React.FC<WeekdayMonthHeatmapProps> = ({
  records,
  theme,
  metric,
}) => {
  const matrix = useMemo(() => {
    const monthSet = new Set<string>();
    const cellMap = new Map<string, { kg: number; orders: number }>();

    for (const r of records) {
      monthSet.add(r.monthKey);
      const monFirstIdx = (r.weekday + 6) % 7;
      const key = `${r.monthKey}__${monFirstIdx}`;
      const prev = cellMap.get(key) ?? { kg: 0, orders: 0 };
      prev.kg += r.totalKg;
      prev.orders += 1;
      cellMap.set(key, prev);
    }

    const months = [...monthSet].sort();
    const monthLabels = months.map(formatMonthShortID);
    const data: {
      value: [number, number, number];
      monthLabel: string;
      dayLabel: string;
      kg: number;
      orders: number;
    }[] = [];

    let maxZ = 0;
    months.forEach((mKey, xIdx) => {
      WEEKDAYS_SHORT_MON_FIRST.forEach((dayLabel, yIdx) => {
        const val = cellMap.get(`${mKey}__${yIdx}`) ?? { kg: 0, orders: 0 };
        const z = metric === 'kg' ? Math.round(val.kg * 100) / 100 : val.orders;
        if (z > maxZ) maxZ = z;
        data.push({
          value: [xIdx, yIdx, z],
          monthLabel: monthLabels[xIdx],
          dayLabel,
          kg: Math.round(val.kg * 100) / 100,
          orders: val.orders,
        });
      });
    });

    return { monthLabels, data, maxZ: maxZ || 1 };
  }, [records, metric]);

  const buildOption = useCallback(
    (currentTheme: ThemeMode): echarts.EChartsCoreOption => {
      const isDark = currentTheme === 'dark';
      const labelColor = isDark ? '#A1A1AA' : '#52525B';
      const tileBorder = isDark ? '#181A1F' : '#FFFFFF';
      const yDaysReversed = [...WEEKDAYS_SHORT_MON_FIRST].reverse();

      const heatmapData = matrix.data.map((d) => ({
        ...d,
        value: [d.value[0], 6 - d.value[1], d.value[2]],
      }));

      return {
        textStyle: { fontFamily: 'Inter, system-ui, sans-serif' },
        tooltip: {
          position: 'top',
          backgroundColor: isDark ? '#181A1F' : '#FFFFFF',
          borderColor: isDark ? '#27272A' : '#E4E4E7',
          textStyle: { color: isDark ? '#F4F4F5' : '#18181B', fontSize: 12 },
          formatter: (params: unknown) => {
            const p = params as {
              data?: { monthLabel: string; dayLabel: string; kg: number; orders: number };
            };
            if (!p?.data) return '';
            return `
              <div style="font-weight:600;margin-bottom:4px;">${p.data.dayLabel} · ${p.data.monthLabel}</div>
              <div>Volume: <b>${formatKg(p.data.kg)} kg</b></div>
              <div>Pekerjaan: <b>${formatInt(p.data.orders)} order</b></div>
            `;
          },
        },
        grid: {
          top: 14,
          left: 16,
          right: 20,
          bottom: 46,
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          data: matrix.monthLabels,
          splitArea: { show: false },
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: labelColor, fontSize: 11, fontWeight: 500 },
        },
        yAxis: {
          type: 'category',
          data: yDaysReversed,
          splitArea: { show: false },
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: labelColor, fontSize: 11, fontWeight: 500 },
        },
        visualMap: {
          min: 0,
          max: matrix.maxZ,
          calculable: false,
          orient: 'horizontal',
          left: 'center',
          bottom: 4,
          itemWidth: 10,
          itemHeight: 130,
          text: ['Tinggi', 'Rendah'],
          textStyle: { color: labelColor, fontSize: 10 },
          inRange: {
            color: isDark
              ? ['#27272A', '#3F3F46', '#B45309', '#DC2626']
              : ['#F4F4F5', '#FDE68A', '#F59E0B', '#BE123C'],
          },
        },
        series: [
          {
            type: 'heatmap',
            data: heatmapData,
            itemStyle: {
              borderRadius: 5,
              borderColor: tileBorder,
              borderWidth: 3,
            },
            label: {
              show: true,
              fontSize: 10,
              fontFamily: 'Inter, system-ui, sans-serif',
              color: isDark ? '#F4F4F5' : '#18181B',
              formatter: (params: unknown) => {
                const p = params as { data?: { value: [number, number, number] } };
                const v = p?.data?.value?.[2] ?? 0;
                if (v <= 0) return '';
                if (metric === 'kg') {
                  return v >= 1000 ? `${(v / 1000).toFixed(1)}t` : `${Math.round(v)}`;
                }
                return `${v}`;
              },
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 6,
                shadowColor: 'rgba(0, 0, 0, 0.18)',
              },
            },
          },
        ],
      };
    },
    [matrix, metric]
  );

  return (
    <ChartContainer
      title="Heatmap Beban Kerja (Bulan × Hari)"
      subtitle="Identifikasi hari operasional paling sibuk di gudang butcher setiap bulan"
      theme={theme}
      isEmpty={records.length === 0}
      heightClass="h-[390px]"
      buildOption={buildOption}
      footerNote="Gradasi warna menunjukkan intensitas beban kerja dari rendah hingga puncak"
    />
  );
};
