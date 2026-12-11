import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import type { ButcherCategory, ButcherDataset } from '../../types';
import {
  CATEGORY_BADGE_CLASSES,
  CATEGORY_ORDER,
  formatDateShortID,
  formatKg,
} from '../../utils/formatters';
import type { NewButcherRecordInput } from '../../utils/sheetsApi';

interface InputRecordViewProps {
  dataset: ButcherDataset;
  hasAppsScript: boolean;
  onAddRecord: (
    input: NewButcherRecordInput
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onGoToSync: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const InputRecordView: React.FC<InputRecordViewProps> = ({
  dataset,
  hasAppsScript,
  onAddRecord,
  onGoToSync,
}) => {
  const [date, setDate] = useState(getTodayIso);
  const [category, setCategory] = useState<ButcherCategory>('POTONG');
  const [sku, setSku] = useState('');
  const [itemName, setItemName] = useState('');
  const [customer, setCustomer] = useState('');
  const [totalKg, setTotalKg] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const catalogs = useMemo(() => {
    const skuToItem = new Map<string, string>();
    const itemToSku = new Map<string, string>();
    const custSet = new Set<string>();
    const noteSet = new Set<string>();

    for (const r of dataset.records) {
      if (r.sku && r.sku !== '-' && r.itemName && r.itemName !== '-') {
        if (!skuToItem.has(r.sku)) skuToItem.set(r.sku, r.itemName);
        if (!itemToSku.has(r.itemName)) itemToSku.set(r.itemName, r.sku);
      }
      if (r.customer && r.customer !== '(Tanpa Customer / Internal)') {
        custSet.add(r.customer);
      }
      if (r.keterangan) noteSet.add(r.keterangan);
    }

    return {
      skuToItem,
      itemToSku,
      skus: [...skuToItem.keys()].sort(),
      items: [...itemToSku.keys()].sort(),
      customers: [...custSet].sort(),
      notes: [...noteSet].sort(),
    };
  }, [dataset.records]);

  const recentRecords = useMemo(() => {
    return [...dataset.records]
      .sort((a, b) => {
        const cmp = b.date.localeCompare(a.date);
        if (cmp !== 0) return cmp;
        return b.id - a.id;
      })
      .slice(0, 8);
  }, [dataset.records]);

  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const parsedKg = parseFloat(totalKg.replace(',', '.'));
    if (!date) {
      setFormError('Tanggal wajib diisi.');
      return;
    }
    if (!itemName.trim()) {
      setFormError('Nama Item wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedKg) || parsedKg <= 0) {
      setFormError('Total Berat (KG) harus berupa angka lebih dari 0.');
      return;
    }

    setSubmitting(true);
    const res = await onAddRecord({
      date,
      category,
      sku: sku.trim() || '-',
      itemName: itemName.trim(),
      customer: customer.trim(),
      totalKg: parsedKg,
      keterangan: keterangan.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menyimpan data.');
      return;
    }

    setFormSuccess(res.message ?? 'Data berhasil ditambahkan.');
    setTotalKg('');
    setKeterangan('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Input Form Card */}
      <section className="xl:col-span-7 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
              Input Data Pekerjaan Baru
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {hasAppsScript
                ? 'Data baru akan langsung dikirim ke tab Resume List di Google Sheet dan memperbarui dashboard.'
                : 'Saat ini data tersimpan secara lokal di browser.'}
            </p>
            {!hasAppsScript && (
              <button
                type="button"
                onClick={onGoToSync}
                className="mt-1.5 text-xs font-medium text-[#B91C1C] dark:text-rose-400 hover:underline"
              >
                Atur koneksi Apps Script di Sinkronisasi Data →
              </button>
            )}
          </div>
          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 shrink-0">
            {hasAppsScript ? 'Mode: Google Sheet' : 'Mode: Lokal'}
          </span>
        </div>

        {formError && (
          <div className="flex items-start gap-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {formSuccess && (
          <div className="flex items-start gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSubmitRecord} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="input-date" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Tanggal
              </label>
              <input
                id="input-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
            </div>

            <div>
              <label htmlFor="input-category" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Kategori Proses
              </label>
              <select
                id="input-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ButcherCategory)}
                className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              >
                {CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="input-sku" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                SKU
              </label>
              <input
                id="input-sku"
                type="text"
                list="bw-sku-list"
                value={sku}
                onChange={(e) => {
                  const val = e.target.value;
                  setSku(val);
                  const matchedItem = catalogs.skuToItem.get(val.trim());
                  if (matchedItem) setItemName(matchedItem);
                }}
                placeholder="Mis. 100236"
                className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
              <datalist id="bw-sku-list">
                {catalogs.skus.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="input-item" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Nama Item <span className="text-rose-600">*</span>
              </label>
              <input
                id="input-item"
                type="text"
                list="bw-item-list"
                required
                value={itemName}
                onChange={(e) => {
                  const val = e.target.value;
                  setItemName(val);
                  const matchedSku = catalogs.itemToSku.get(val.trim());
                  if (matchedSku) setSku(matchedSku);
                }}
                placeholder="Ketik atau pilih item (otomatis isi SKU)"
                className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
              <datalist id="bw-item-list">
                {catalogs.items.map((it) => (
                  <option key={it} value={it} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="input-customer" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Customer
              </label>
              <input
                id="input-customer"
                type="text"
                list="bw-customer-list"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="Kosongkan jika pekerjaan internal"
                className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
              />
              <datalist id="bw-customer-list">
                {catalogs.customers.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="input-kg" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Total Berat (KG) <span className="text-rose-600">*</span>
              </label>
              <input
                id="input-kg"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={totalKg}
                onChange={(e) => setTotalKg(e.target.value)}
                placeholder="Contoh: 25.5"
                className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="input-note" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Keterangan (Opsional)
            </label>
            <input
              id="input-note"
              type="text"
              list="bw-note-list"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: REPACK BUTCHER CIMUNING"
              className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            />
            <datalist id="bw-note-list">
              {catalogs.notes.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white dark:text-zinc-900 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {submitting
                ? 'Menyimpan...'
                : hasAppsScript
                ? 'Simpan ke Google Sheet'
                : 'Simpan ke Dashboard (Lokal)'}
            </button>

            <a
              href={dataset.meta.spreadsheetUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white underline-offset-2 hover:underline"
            >
              Atau input langsung di Google Sheet →
            </a>
          </div>
        </form>
      </section>

      {/* Right: Data Terbaru (8 Terakhir) */}
      <section className="xl:col-span-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Data Terbaru (8 Terakhir)
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Entri terbaru yang baru ditambahkan langsung muncul di sini
            </p>
          </div>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {recentRecords.map((r) => (
            <div
              key={r.id}
              className="px-5 py-3 flex items-start justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {formatDateShortID(r.date)}
                  </span>
                  <span
                    className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium border ${CATEGORY_BADGE_CLASSES[r.category]}`}
                  >
                    {r.category}
                  </span>
                </div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {r.itemName}
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {r.customer}
                </div>
              </div>

              <div className="text-xs font-semibold text-zinc-900 dark:text-white shrink-0 tabular-nums">
                {formatKg(r.totalKg)} kg
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
