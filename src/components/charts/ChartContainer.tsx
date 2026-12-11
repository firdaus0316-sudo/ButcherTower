import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { BarChart3 } from 'lucide-react';
import type { ThemeMode } from '../../types';

interface ChartContainerProps {
  title: string;
  subtitle: string;
  theme: ThemeMode;
  isEmpty: boolean;
  heightClass?: string;
  headerExtra?: React.ReactNode;
  footerNote?: string;
  buildOption: (theme: ThemeMode) => echarts.EChartsCoreOption;
  onChartClick?: (params: unknown) => void;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  theme,
  isEmpty,
  heightClass = 'h-[360px]',
  headerExtra,
  footerNote,
  buildOption,
  onChartClick,
}) => {
  const chartDivRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = chartDivRef.current;
    if (!el || isEmpty) {
      if (instanceRef.current) {
        instanceRef.current.dispose();
        instanceRef.current = null;
      }
      return;
    }

    let chart = instanceRef.current;
    if (!chart) {
      chart = echarts.init(el);
      instanceRef.current = chart;
    }

    const option = buildOption(theme);
    chart.setOption(option, { notMerge: true });

    chart.off('click');
    if (onChartClick) {
      chart.on('click', onChartClick);
    }

    const ro = new ResizeObserver(() => {
      chart?.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [buildOption, theme, isEmpty, onChartClick]);

  useEffect(() => {
    return () => {
      if (instanceRef.current) {
        instanceRef.current.dispose();
        instanceRef.current = null;
      }
    };
  }, []);

  return (
    <section className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
      {/* Card Header */}
      <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>
        </div>

        {headerExtra && <div className="flex flex-wrap items-center gap-2">{headerExtra}</div>}
      </div>

      {/* Chart Canvas */}
      <div className={`relative w-full ${heightClass}`}>
        {isEmpty ? (
          <div className="h-full w-full flex flex-col items-center justify-center text-center p-6">
            <BarChart3 className="h-9 w-9 text-zinc-300 dark:text-zinc-600 mb-2" />
            <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Tidak ada data untuk kombinasi filter ini
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              Ubah rentang tanggal atau reset filter customer untuk menampilkan grafik.
            </div>
          </div>
        ) : (
          <div ref={chartDivRef} className="w-full h-full" />
        )}
      </div>

      {/* Optional Footer Note */}
      {footerNote && (
        <div className="px-5 py-2.5 bg-zinc-50/70 dark:bg-zinc-900/40 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400">
          {footerNote}
        </div>
      )}
    </section>
  );
};
