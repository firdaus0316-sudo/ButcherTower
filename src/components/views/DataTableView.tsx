import React, { useMemo, useState } from 'react';
import { ArrowDownUp, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import type { ButcherRecord } from '../../types';
import {
  CATEGORY_BADGE_CLASSES,
  formatDateShortID,
  formatInt,
  formatKg,
} from '../../utils/formatters';

interface DataTableViewProps {
  records: ButcherRecord[];
}

type SortField = 'date' | 'category' | 'itemName' | 'customer' | 'totalKg';

export const DataTableView: React.FC<DataTableViewProps> = ({ records }) => {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const searched = q
      ? records.filter(
          (r) =>
            r.itemName.toLowerCase().includes(q) ||
            r.customer.toLowerCase().includes(q) ||
            r.sku.toLowerCase().includes(q) ||
            r.keterangan.toLowerCase().includes(q) ||
            r.dateLabel.toLowerCase().includes(q)
        )
      : records;

    return [...searched].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'totalKg') {
        cmp = a.totalKg - b.totalKg;
      } else {
        cmp = String(a[sortField]).localeCompare(String(b[sortField]));
      }
      if (cmp === 0) cmp = a.id - b.id;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [records, search, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safePage, pageSize]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'totalKg' || field === 'date' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '');
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const header = ['DATE', 'CATEGORY', 'SKU', 'ITEM NAME', 'CUSTOMER', 'TOTAL (KG)', 'KETERANGAN'];
    const lines = [
      header.join(','),
      ...filteredAndSorted.map((r) =>
        [
          escapeCsv(r.dateLabel),
          escapeCsv(r.category),
          escapeCsv(r.sku),
          escapeCsv(r.itemName),
          escapeCsv(r.customer),
          r.totalKg,
          escapeCsv(r.keterangan),
        ].join(',')
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `butcher-warehouse-filtered-${filteredAndSorted.length}-rows.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalFilteredKg = useMemo(
    () => filteredAndSorted.reduce((sum, r) => sum + r.totalKg, 0),
    [filteredAndSorted]
  );

  return (
    <section className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari item, SKU, customer, atau keterangan..."
            className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {formatInt(filteredAndSorted.length)} baris ·{' '}
            <strong className="text-zinc-900 dark:text-white">
              {formatKg(totalFilteredKg)} kg
            </strong>
          </span>

          <select
            aria-label="Baris per halaman"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200"
          >
            <option value={25}>25 / hal</option>
            <option value={50}>50 / hal</option>
            <option value={100}>100 / hal</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredAndSorted.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-40 px-3.5 py-1.5 text-xs font-medium text-white dark:text-zinc-900 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 dark:bg-zinc-900/50 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('date')}
                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white"
                >
                  Tanggal
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('category')}
                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white"
                >
                  Kategori
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('itemName')}
                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white"
                >
                  Item Name
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('customer')}
                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white"
                >
                  Customer
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('totalKg')}
                  className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white"
                >
                  Total (KG)
                  <ArrowDownUp className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3">Keterangan</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-zinc-400">
                  Tidak ada data pekerjaan yang sesuai.
                </td>
              </tr>
            ) : (
              pageRows.map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {formatDateShortID(r.date)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${CATEGORY_BADGE_CLASSES[r.category]}`}
                    >
                      {r.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-zinc-500 dark:text-zinc-400">
                    {r.sku}
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100 min-w-[200px]">
                    {r.itemName}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300 min-w-[180px]">
                    {r.customer}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right font-semibold text-zinc-900 dark:text-white tabular-nums">
                    {formatKg(r.totalKg)}
                  </td>
                  <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 min-w-[160px]">
                    {r.keterangan || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-4 sm:px-5 py-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
        <span className="text-zinc-500 dark:text-zinc-400">
          Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 disabled:opacity-40 text-zinc-700 dark:text-zinc-200 font-medium"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Sebelumnya
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 disabled:opacity-40 text-zinc-700 dark:text-zinc-200 font-medium"
          >
            Berikutnya
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
