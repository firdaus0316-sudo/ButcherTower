import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { ButcherDataset } from '../../types';
import { parseButcherCsv } from '../../utils/csvParser';
import { formatDateShortID, formatInt, formatKg } from '../../utils/formatters';
import { APPS_SCRIPT_CODE, type SyncSettings } from '../../utils/sheetsApi';

export type DataSourceMode = 'snapshot' | 'live' | 'custom';

interface SyncViewProps {
  dataset: ButcherDataset;
  dataSourceMode: DataSourceMode;
  syncSettings: SyncSettings;
  isSyncing: boolean;
  syncError: string | null;
  syncNotice: string | null;
  onUpdateSyncSettings: (next: SyncSettings) => void;
  onSyncFromSheet: (overrideUrl?: string) => Promise<void>;
  onApplyDataset: (next: ButcherDataset, mode?: DataSourceMode) => void;
  onResetSnapshot: () => void;
}

export const SyncView: React.FC<SyncViewProps> = ({
  dataset,
  dataSourceMode,
  syncSettings,
  isSyncing,
  syncError,
  syncNotice,
  onUpdateSyncSettings,
  onSyncFromSheet,
  onApplyDataset,
  onResetSnapshot,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [urlDraft, setUrlDraft] = useState(syncSettings.appsScriptUrl);
  const [urlSavedFlash, setUrlSavedFlash] = useState(false);
  const [showGuide, setShowGuide] = useState(!syncSettings.appsScriptUrl);
  const [copiedScript, setCopiedScript] = useState(false);

  const [showCsvFallback, setShowCsvFallback] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvSuccess, setCsvSuccess] = useState<string | null>(null);
  const [preview, setPreview] = useState<ButcherDataset | null>(null);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlDraft.trim();
    onUpdateSyncSettings({ ...syncSettings, appsScriptUrl: cleaned });
    setUrlSavedFlash(true);
    setTimeout(() => setUrlSavedFlash(false), 2000);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFile = async (file: File) => {
    setCsvError(null);
    setCsvSuccess(null);
    try {
      const text = await file.text();
      const parsed = parseButcherCsv(text, dataset.meta);
      setPreview(parsed);
    } catch (err) {
      setPreview(null);
      setCsvError(err instanceof Error ? err.message : 'Gagal membaca file CSV.');
    }
  };

  const applyPreview = () => {
    if (!preview) return;
    onApplyDataset(preview, 'custom');
    setCsvSuccess(
      `Berhasil memuat ${formatInt(preview.meta.totalRecords)} baris data (${formatKg(preview.meta.totalKg)} kg).`
    );
    setPreview(null);
  };

  const hasAppsScript = Boolean(syncSettings.appsScriptUrl.trim());

  const statusBadge =
    dataSourceMode === 'live'
      ? {
          label: 'Live Apps Script',
          cls: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
        }
      : dataSourceMode === 'custom'
      ? {
          label: 'Data Lokal / CSV',
          cls: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
        }
      : {
          label: 'Snapshot Terhubung',
          cls: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700',
        };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL: Status Sumber Data & Aksi */}
      <section className="xl:col-span-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
                {dataset.meta.title}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Tab aktif: <span className="font-mono font-medium">Resume List</span>
              </p>
            </div>
          </div>
          <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${statusBadge.cls}`}>
            {statusBadge.label}
          </span>
        </div>

        {/* Summary Boxes */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3.5">
            <div className="text-zinc-400 font-medium">Total Baris</div>
            <div className="text-lg font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
              {formatInt(dataset.meta.totalRecords)}
            </div>
          </div>
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3.5">
            <div className="text-zinc-400 font-medium">Total Berat</div>
            <div className="text-lg font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
              {formatKg(dataset.meta.totalKg)} kg
            </div>
          </div>
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3.5">
            <div className="text-zinc-400 font-medium">Rentang Tanggal</div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
              {formatDateShortID(dataset.meta.minDate)} – {formatDateShortID(dataset.meta.maxDate)}
            </div>
          </div>
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-3.5">
            <div className="text-zinc-400 font-medium">Sinkronisasi Terakhir</div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-white mt-1 tabular-nums">
              {new Date(dataset.meta.syncedAt).toLocaleString('id-ID')}
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!hasAppsScript || isSyncing}
            onClick={() => void onSyncFromSheet()}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-45 text-white dark:text-zinc-900 px-4 py-2 text-xs font-medium transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Menarik Data...' : 'Tarik Data Terbaru (Sync)'}
          </button>

          <a
            href={dataset.meta.spreadsheetUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 px-4 py-2 text-xs font-medium transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka Google Sheet Asli
          </a>

          {dataSourceMode !== 'snapshot' && (
            <button
              type="button"
              onClick={() => {
                onResetSnapshot();
                setPreview(null);
                setCsvSuccess(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 px-3 py-2 text-xs font-medium transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Pulihkan Snapshot Awal
            </button>
          )}
        </div>

        {syncError && (
          <div className="flex items-start gap-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{syncError}</span>
          </div>
        )}

        {syncNotice && (
          <div className="flex items-start gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{syncNotice}</span>
          </div>
        )}
      </section>

      {/* RIGHT PANEL: Koneksi Live Google Sheet (Apps Script) & Cadangan CSV */}
      <section className="xl:col-span-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-sm p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
            <Link2 className="h-4 w-4 text-zinc-400" />
            Koneksi Live Google Sheet (Apps Script)
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncSettings.autoSync}
              onChange={(e) =>
                onUpdateSyncSettings({ ...syncSettings, autoSync: e.target.checked })
              }
              className="rounded border-zinc-300 dark:border-zinc-700 text-zinc-900 focus:ring-zinc-900/20"
            />
            Auto-sync saat buka
          </label>
        </div>

        <form onSubmit={handleSaveUrl} className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="flex-1 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400 font-mono"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 px-3.5 py-2 text-xs font-medium text-white dark:text-zinc-900 shrink-0 transition-colors"
          >
            {urlSavedFlash ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Tersimpan
              </>
            ) : (
              'Simpan URL'
            )}
          </button>
        </form>

        {/* Collapsible 1x Setup Guide */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-900/60 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <span>Panduan Pasang Apps Script (Setup 1x · ±2 Menit)</span>
            {showGuide ? (
              <ChevronUp className="h-4 w-4 text-zinc-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-400" />
            )}
          </button>

          {showGuide && (
            <div className="p-3.5 space-y-3 text-xs text-zinc-600 dark:text-zinc-300 border-t border-zinc-200 dark:border-zinc-800">
              <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                <li>
                  Buka Google Sheet Anda lalu klik menu <strong>Extensions → Apps Script</strong>.
                </li>
                <li>
                  Salin kode di bawah dan tempel menggantikan isi default, lalu tekan <strong>Save</strong>.
                </li>
                <li>
                  Klik <strong>Deploy → New deployment</strong> → pilih tipe <strong>Web app</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>).
                </li>
                <li>
                  Salin <strong>Web app URL</strong> (berakhiran <code className="font-mono">/exec</code>), tempel di kolom di atas, lalu klik <strong>Simpan URL</strong>.
                </li>
              </ol>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyScript()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 transition-colors"
                >
                  {copiedScript ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Kode Code.gs Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Kode Code.gs
                    </>
                  )}
                </button>
                <span className="text-[11px] text-zinc-400">
                  Spreadsheet tetap privat; hanya Web App URL yang dipakai dashboard.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Collapsible CSV Fallback */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => setShowCsvFallback((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            {showCsvFallback ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            Opsi Cadangan: Upload CSV Manual
          </button>

          {showCsvFallback && (
            <div className="mt-3 space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-lg border border-dashed p-5 text-center transition-colors ${
                  dragging
                    ? 'border-zinc-900 dark:border-zinc-300 bg-zinc-100 dark:bg-zinc-800'
                    : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 bg-zinc-50/70 dark:bg-zinc-900/40'
                }`}
              >
                <Upload className="h-5 w-5 mx-auto text-zinc-400 mb-1.5" />
                <div className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                  Klik atau seret file CSV export tab Resume List ke sini
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFile(file);
                  }}
                />
              </div>

              {csvError && (
                <div className="flex items-start gap-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{csvError}</span>
                </div>
              )}

              {csvSuccess && (
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 p-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{csvSuccess}</span>
                </div>
              )}

              {preview && (
                <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="tabular-nums text-zinc-700 dark:text-zinc-200">
                    Siap: <strong>{formatInt(preview.meta.totalRecords)}</strong> baris (
                    {formatKg(preview.meta.totalKg)} kg)
                  </span>
                  <button
                    type="button"
                    onClick={applyPreview}
                    className="rounded-md bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900"
                  >
                    Terapkan CSV
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
