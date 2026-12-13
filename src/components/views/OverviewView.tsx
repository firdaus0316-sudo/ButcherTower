import React, { useMemo } from 'react';
import { Beef, CalendarCheck2, Layers, Scale, Users } from 'lucide-react';
import type { ButcherCategory, ButcherRecord, ThemeMode } from '../../types';
import {
  CATEGORY_BADGE_CLASSES,
  CATEGORY_COLORS,
  CATEGORY_ORDER,
  formatInt,
  formatKg,
} from '../../utils/formatters';
import { CategoryDonutChart } from '../charts/CategoryDonutChart';
import { MoMComparisonSection } from '../charts/MoMComparisonSection';
import { MonthlyCategoryChart } from '../charts/MonthlyCategoryChart';
import { TopCustomersChart } from '../charts/TopCustomersChart';
import { YoYComparisonSection } from '../charts/YoYComparisonSection';

interface OverviewViewProps {
  records: ButcherRecord[];
  scopedRecords: ButcherRecord[];
  referenceEndDate: string;
  activeCategories: ButcherCategory[];
  theme: ThemeMode;
  onToggleCategory: (cat: ButcherCategory) => void;
  onSelectCustomer: (customer: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  records,
  scopedRecords,
  referenceEndDate,
  activeCategories,
  theme,
  onToggleCategory,
  onSelectCustomer,
}) => {
  const kpis = useMemo(() => {
    let totalKg = 0;
    const dates = new Set<string>();
    const customers = new Set<string>();
    const items = new Set<string>();
    const months = new Set<string>();
    const catKg: Record<ButcherCategory, number> = {
      POTONG: 0,
      REPACK: 0,
      REVACUUM: 0,
      LAINNYA: 0,
    };
    const monthSets = new Map<
      string,
      { days: Set<string>; customers: Set<string>; items: Set<string> }
    >();

    for (const r of records) {
      totalKg += r.totalKg;
      dates.add(r.date);
      customers.add(r.customer);
      items.add(r.itemName);
      months.add(r.monthKey);
      catKg[r.category] += r.totalKg;

      let mBucket = monthSets.get(r.monthKey);
      if (!mBucket) {
        mBucket = { days: new Set(), customers: new Set(), items: new Set() };
        monthSets.set(r.monthKey, mBucket);
      }
      mBucket.days.add(r.date);
      mBucket.customers.add(r.customer);
      mBucket.items.add(r.itemName);
    }

    const activeDays = dates.size || 1;
    const avgPerDay = records.length > 0 ? totalKg / activeDays : 0;
    const monthCount = months.size;
    const denom = monthCount || 1;

    let sumDaysAcrossMonths = 0;
    let sumCustsAcrossMonths = 0;
    let sumItemsAcrossMonths = 0;
    for (const m of monthSets.values()) {
      sumDaysAcrossMonths += m.days.size;
      sumCustsAcrossMonths += m.customers.size;
      sumItemsAcrossMonths += m.items.size;
    }

    const processAvgParts = CATEGORY_ORDER.filter((cat) => catKg[cat] > 0).map(
      (cat) => `${cat} ${formatKg(catKg[cat] / denom, 0)}`
    );

    const categoryShares = CATEGORY_ORDER.filter((cat) => catKg[cat] > 0).map((cat) => ({
      category: cat,
      kg: catKg[cat],
      pct: totalKg > 0 ? (catKg[cat] / totalKg) * 100 : 0,
      color: CATEGORY_COLORS[cat],
    }));

    return {
      totalKg,
      totalOrders: records.length,
      activeDays: dates.size,
      avgPerDay,
      uniqueCustomers: customers.size,
      uniqueItems: items.size,
      monthCount,
      avgKgPerMonth: records.length > 0 ? totalKg / denom : 0,
      avgOrdersPerMonth: records.length > 0 ? records.length / denom : 0,
      avgDaysPerMonth: monthCount > 0 ? sumDaysAcrossMonths / denom : 0,
      avgCustomersPerMonth: monthCount > 0 ? sumCustsAcrossMonths / denom : 0,
      avgItemsPerMonth: monthCount > 0 ? sumItemsAcrossMonths / denom : 0,
      processAvgSummary:
        processAvgParts.length > 0 ? `${processAvgParts.join(' · ')} kg/bln` : '-',
      categoryShares,
    };
  }, [records]);

  const topItems = useMemo(() => {
    const map = new Map<
      string,
      { itemName: string; sku: string; category: ButcherCategory; kg: number; orders: number }
    >();
    for (const r of records) {
      const prev = map.get(r.itemName);
      if (!prev) {
        map.set(r.itemName, {
          itemName: r.itemName,
          sku: r.sku,
          category: r.category,
          kg: r.totalKg,
          orders: 1,
        });
      } else {
        prev.kg += r.totalKg;
        prev.orders += 1;
      }
    }
    return [...map.values()].sort((a, b) => b.kg - a.kg).slice(0, 8);
  }, [records]);

  const maxItemKg = topItems[0]?.kg || 1;

  const kpiCards = [
    {
      label: 'Total Volume',
      value: `${formatKg(kpis.totalKg)} kg`,
      sub: `${formatKg(kpis.totalKg / 1000, 2)} Ton total terproses`,
      monthlyNote: `Rata-rata: ${formatKg(kpis.avgKgPerMonth)} kg/bln (${kpis.monthCount} bln)`,
      monthlyExtra: kpis.processAvgSummary,
      icon: Scale,
    },
    {
      label: 'Total Pekerjaan',
      value: formatInt(kpis.totalOrders),
      sub: `Dalam ${formatInt(kpis.activeDays)} hari kerja aktif`,
      monthlyNote: `Rata-rata: ${formatKg(kpis.avgOrdersPerMonth, 1)} order/bln`,
      icon: Layers,
    },
    {
      label: 'Rata-rata / Hari Kerja',
      value: `${formatKg(kpis.avgPerDay, 1)} kg`,
      sub: 'Produktivitas harian gudang',
      monthlyNote: `Rata-rata: ${formatKg(kpis.avgDaysPerMonth, 1)} hari kerja/bln`,
      icon: CalendarCheck2,
    },
    {
      label: 'Customer Aktif',
      value: formatInt(kpis.uniqueCustomers),
      sub: 'Pelanggan & unit internal',
      monthlyNote: `Rata-rata: ${formatKg(kpis.avgCustomersPerMonth, 1)} customer/bln`,
      icon: Users,
    },
    {
      label: 'Item / SKU Unik',
      value: formatInt(kpis.uniqueItems),
      sub: 'Varian produk daging',
      monthlyNote: `Rata-rata: ${formatKg(kpis.avgItemsPerMonth, 1)} SKU/bln`,
      icon: Beef,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid — Natural Enterprise Cards + Small Category Share Row */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {card.label}
                    </span>
                    <Icon className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
                  </div>
                  <div className="mt-2.5 text-lg xl:text-xl font-semibold text-zinc-900 dark:text-white tabular-nums break-words">
                    {card.value}
                  </div>
                  <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {card.sub}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 space-y-1">
                  <div className="text-[11px] leading-snug font-medium text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {card.monthlyNote}
                  </div>
                  {card.monthlyExtra && (
                    <div className="text-[10px] leading-snug text-zinc-400 dark:text-zinc-500 tabular-nums">
                      {card.monthlyExtra}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {kpis.categoryShares.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            <span className="font-medium text-zinc-400 dark:text-zinc-500">
              Persentase terhadap Total Volume:
            </span>
            {kpis.categoryShares.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => onToggleCategory(item.category)}
                title={`Filter kategori ${item.category}`}
                className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {item.category}
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatKg(item.pct, 1)}%
                </span>
                <span className="text-zinc-400 dark:text-zinc-500">
                  ({formatKg(item.kg, 1)} kg)
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Month-over-Month Comparison */}
      <MoMComparisonSection
        scopedRecords={scopedRecords}
        referenceEndDate={referenceEndDate}
        theme={theme}
      />

      {/* Future-Ready Year-over-Year Comparison */}
      <YoYComparisonSection scopedRecords={scopedRecords} theme={theme} />

      {/* Hero Full-Width Chart */}
      <MonthlyCategoryChart
        records={records}
        theme={theme}
        onSelectCategory={onToggleCategory}
      />

      {/* 2-Column Chart Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <CategoryDonutChart
          records={records}
          activeCategories={activeCategories}
          theme={theme}
          onToggleCategory={onToggleCategory}
        />
        <TopCustomersChart
          records={records}
          theme={theme}
          onSelectCustomer={onSelectCustomer}
        />
      </div>

      {/* Top 8 Items Quick Summary */}
      <section className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Top 8 Produk / Item Terproses
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Item dengan akumulasi berat (KG) tertinggi berdasarkan filter aktif
            </p>
          </div>
        </div>

        {topItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-400">
            Tidak ada item untuk ditampilkan pada filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-zinc-900/50 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                <tr>
                  <th className="px-5 py-3">#</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Nama Item</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3 text-right">Order</th>
                  <th className="px-5 py-3 text-right">Total (KG)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {topItems.map((item, idx) => {
                  const pct = (item.kg / maxItemKg) * 100;
                  return (
                    <tr
                      key={item.itemName}
                      className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="px-5 py-3 font-medium text-zinc-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-500 dark:text-zinc-400">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                        <div>{item.itemName}</div>
                        <div className="mt-1.5 h-1.5 w-44 max-w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: CATEGORY_COLORS[item.category],
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${CATEGORY_BADGE_CLASSES[item.category]}`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-zinc-600 dark:text-zinc-300 tabular-nums">
                        {formatInt(item.orders)}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-zinc-900 dark:text-white tabular-nums">
                        {formatKg(item.kg)} kg
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
