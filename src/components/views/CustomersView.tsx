import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Filter, Search, Users } from 'lucide-react';
import type { ButcherCategory, ButcherRecord } from '../../types';
import {
  CATEGORY_BADGE_CLASSES,
  CATEGORY_COLORS,
  CATEGORY_ORDER,
  formatInt,
  formatKg,
  formatMonthShortID,
} from '../../utils/formatters';

interface CustomersViewProps {
  records: ButcherRecord[];
  onFilterToCustomer: (customer: string) => void;
}

interface CustomerAgg {
  name: string;
  totalKg: number;
  orders: number;
  avgKg: number;
  domCategory: ButcherCategory;
  catKg: Record<ButcherCategory, number>;
  monthKg: Map<string, number>;
  itemMap: Map<string, { itemName: string; sku: string; kg: number; orders: number }>;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  records,
  onFilterToCustomer,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'kg' | 'orders' | 'avg'>('kg');
  const [selectedName, setSelectedName] = useState<string | null>(null);

  const customers = useMemo(() => {
    const map = new Map<string, CustomerAgg>();

    for (const r of records) {
      let agg = map.get(r.customer);
      if (!agg) {
        agg = {
          name: r.customer,
          totalKg: 0,
          orders: 0,
          avgKg: 0,
          domCategory: 'POTONG',
          catKg: { POTONG: 0, REPACK: 0, REVACUUM: 0, LAINNYA: 0 },
          monthKg: new Map(),
          itemMap: new Map(),
        };
        map.set(r.customer, agg);
      }
      agg.totalKg += r.totalKg;
      agg.orders += 1;
      agg.catKg[r.category] += r.totalKg;
      agg.monthKg.set(r.monthKey, (agg.monthKg.get(r.monthKey) ?? 0) + r.totalKg);

      const prevItem = agg.itemMap.get(r.itemName);
      if (!prevItem) {
        agg.itemMap.set(r.itemName, {
          itemName: r.itemName,
          sku: r.sku,
          kg: r.totalKg,
          orders: 1,
        });
      } else {
        prevItem.kg += r.totalKg;
        prevItem.orders += 1;
      }
    }

    const list = [...map.values()].map((c) => {
      const dom = (Object.entries(c.catKg).sort((a, b) => b[1] - a[1])[0]?.[0] ??
        'POTONG') as ButcherCategory;
      return {
        ...c,
        avgKg: c.orders > 0 ? c.totalKg / c.orders : 0,
        domCategory: dom,
      };
    });

    const q = search.trim().toLowerCase();
    const filtered = q ? list.filter((c) => c.name.toLowerCase().includes(q)) : list;

    return filtered.sort((a, b) => {
      if (sortBy === 'orders') return b.orders - a.orders;
      if (sortBy === 'avg') return b.avgKg - a.avgKg;
      return b.totalKg - a.totalKg;
    });
  }, [records, search, sortBy]);

  const activeCustomer = useMemo(() => {
    if (customers.length === 0) return null;
    return customers.find((c) => c.name === selectedName) ?? customers[0];
  }, [customers, selectedName]);

  const activeMonthly = useMemo(() => {
    if (!activeCustomer) return [];
    return [...activeCustomer.monthKg.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([monthKey, kg]) => ({ monthKey, label: formatMonthShortID(monthKey), kg }));
  }, [activeCustomer]);

  const activeTopItems = useMemo(() => {
    if (!activeCustomer) return [];
    return [...activeCustomer.itemMap.values()].sort((a, b) => b.kg - a.kg).slice(0, 8);
  }, [activeCustomer]);

  const maxCustKg = customers[0]?.totalKg || 1;
  const maxMonthKg = Math.max(...activeMonthly.map((m) => m.kg), 1);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left: Customer Leaderboard */}
      <section className="xl:col-span-7 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                Peringkat Customer ({formatInt(customers.length)})
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Klik baris customer untuk melihat rincian produk &amp; aktivitas bulanan
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs">
              <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400" />
              <select
                aria-label="Urutkan customer"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'kg' | 'orders' | 'avg')}
                className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none"
              >
                <option value="kg">Urut: Total KG</option>
                <option value="orders">Urut: Jumlah Order</option>
                <option value="avg">Urut: Rata-rata KG/Order</option>
              </select>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama customer..."
              className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
          </div>
        </div>

        <div className="max-h-[620px] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {customers.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-400">
              Tidak ada customer yang cocok dengan filter atau pencarian.
            </div>
          ) : (
            customers.map((c, idx) => {
              const isSelected = activeCustomer?.name === c.name;
              const barPct = (c.totalKg / maxCustKg) * 100;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedName(c.name)}
                  className={`w-full text-left px-4 sm:px-5 py-3.5 transition-colors flex items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-zinc-100/80 dark:bg-zinc-800/70 border-l-[3px] border-l-[#B91C1C]'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40 border-l-[3px] border-l-transparent'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-400 w-7 shrink-0 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                        {c.name}
                      </span>
                      <span
                        className={`hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-medium border ${CATEGORY_BADGE_CLASSES[c.domCategory]}`}
                      >
                        {c.domCategory}
                      </span>
                    </div>
                    <div className="mt-2 ml-9 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden max-w-md">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: CATEGORY_COLORS[c.domCategory],
                        }}
                      />
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-zinc-900 dark:text-white tabular-nums">
                      {formatKg(c.totalKg)} kg
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {formatInt(c.orders)} order · Ø {formatKg(c.avgKg, 1)} kg
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Right: Selected Customer Inspector */}
      <section className="xl:col-span-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm p-5 space-y-5 self-start">
        {!activeCustomer ? (
          <div className="py-16 text-center text-zinc-400">
            <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
            Pilih customer untuk melihat detail performa.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div>
                <div className="text-xs font-medium text-zinc-400">
                  Profil Customer
                </div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white mt-0.5">
                  {activeCustomer.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onFilterToCustomer(activeCustomer.name)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 transition-colors"
              >
                <Filter className="h-3.5 w-3.5" />
                Filter ke Customer Ini
              </button>
            </div>

            {/* Customer Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-[11px] font-medium text-zinc-400">Total KG</div>
                <div className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
                  {formatKg(activeCustomer.totalKg, 1)}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-[11px] font-medium text-zinc-400">Pekerjaan</div>
                <div className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
                  {formatInt(activeCustomer.orders)}
                </div>
              </div>
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-[11px] font-medium text-zinc-400">Rata-rata</div>
                <div className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
                  {formatKg(activeCustomer.avgKg, 1)} kg
                </div>
              </div>
            </div>

            {/* Category Breakdown */}
            <div>
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                Komposisi Kategori
              </div>
              <div className="space-y-2">
                {CATEGORY_ORDER.filter((cat) => activeCustomer.catKg[cat] > 0).map((cat) => {
                  const val = activeCustomer.catKg[cat];
                  const pct = activeCustomer.totalKg > 0 ? (val / activeCustomer.totalKg) * 100 : 0;
                  return (
                    <div key={cat}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-zinc-700 dark:text-zinc-200">{cat}</span>
                        <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {formatKg(val)} kg ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: CATEGORY_COLORS[cat] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Monthly Trend */}
            <div>
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                Aktivitas Bulanan
              </div>
              <div className="space-y-1.5">
                {activeMonthly.map((m) => (
                  <div key={m.monthKey} className="flex items-center gap-2 text-xs">
                    <span className="w-16 text-zinc-500 dark:text-zinc-400 shrink-0 tabular-nums">
                      {m.label}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-zinc-700 dark:bg-zinc-300"
                        style={{ width: `${(m.kg / maxMonthKg) * 100}%` }}
                      />
                    </div>
                    <span className="w-24 text-right font-medium text-zinc-700 dark:text-zinc-200 tabular-nums">
                      {formatKg(m.kg, 1)} kg
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Items for this Customer */}
            <div>
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                Item Terbanyak ({activeTopItems.length})
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {activeTopItems.map((it) => (
                  <div
                    key={it.itemName}
                    className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-zinc-800 dark:text-zinc-100 truncate">
                        {it.itemName}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400">
                        SKU: {it.sku} · {formatInt(it.orders)} order
                      </div>
                    </div>
                    <div className="font-semibold text-zinc-900 dark:text-white shrink-0 tabular-nums">
                      {formatKg(it.kg)} kg
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
