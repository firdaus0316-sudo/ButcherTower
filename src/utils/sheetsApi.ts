import type { ButcherCategory, ButcherDataset, ButcherRecord } from '../types';

export const SYNC_SETTINGS_KEY = 'bw_sync_settings_v1';
export const DEFAULT_APPS_SCRIPT_URL = String(
  import.meta.env.VITE_APPS_SCRIPT_URL ??
    'https://script.google.com/macros/s/AKfycbzSSSirsYW8iJYH7VUySOk4usWkrYw5DMh08pgW3yWScetmrG5UFf9R4c887kb6kQZnhA/exec'
).trim();

export interface SyncSettings {
  appsScriptUrl: string;
  autoSync: boolean;
}

export interface NewButcherRecordInput {
  date: string; // YYYY-MM-DD
  category: ButcherCategory;
  sku: string;
  itemName: string;
  customer: string;
  totalKg: number;
  keterangan: string;
}

export const APPS_SCRIPT_CODE = `// Google Apps Script untuk "Resume Hasil Pekerjaan Butcher Warehouse"
const SHEET_NAME = 'Resume List';
const START_ROW = 4;

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
    const lastRow = sheet.getLastRow();
    if (lastRow < START_ROW) {
      return jsonResponse({ ok: true, title: ss.getName(), syncedAt: new Date().toISOString(), rows: [] });
    }
    const values = sheet.getRange(START_ROW, 1, lastRow - START_ROW + 1, 7).getDisplayValues();
    const rows = values.filter(function (r) {
      return Boolean(String(r[0] || '').trim() || String(r[3] || '').trim() || String(r[5] || '').trim());
    });
    return jsonResponse({ ok: true, title: ss.getName(), syncedAt: new Date().toISOString(), rows: rows });
  } catch (err) {
    return jsonResponse({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const dateStr = String(body.date || '').trim();
    const category = String(body.category || 'POTONG').trim().toUpperCase();
    const sku = String(body.sku || '-').trim() || '-';
    const itemName = String(body.itemName || '').trim();
    const customer = String(body.customer || '').trim();
    const totalKg = Number(body.totalKg);
    const keterangan = String(body.keterangan || '').trim();

    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dateStr)) return jsonResponse({ ok: false, error: 'Format tanggal tidak valid.' });
    if (!itemName) return jsonResponse({ ok: false, error: 'Nama Item wajib diisi.' });
    if (!isFinite(totalKg) || totalKg <= 0) return jsonResponse({ ok: false, error: 'Total KG harus > 0.' });

    const parts = dateStr.split('-').map(Number);
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
    const lastRow = sheet.getLastRow();

    let targetRow = lastRow >= START_ROW ? lastRow + 1 : START_ROW;
    if (lastRow >= START_ROW) {
      const scanValues = sheet.getRange(START_ROW, 1, lastRow - START_ROW + 1, 7).getDisplayValues();
      for (let i = 0; i < scanValues.length; i++) {
        if (!String(scanValues[i][0] || '').trim() && !String(scanValues[i][3] || '').trim() && !String(scanValues[i][5] || '').trim()) {
          targetRow = START_ROW + i;
          break;
        }
      }
    }

    sheet.getRange(targetRow, 1, 1, 7).setValues([[dateObj, category, sku, itemName, customer, Math.round(totalKg * 100) / 100, keterangan]]);
    sheet.getRange(targetRow, 1).setNumberFormat('d-mmm-yy');
    return jsonResponse({ ok: true, rowNumber: targetRow, message: 'Data berhasil disimpan ke Google Sheet baris ' + targetRow + '.' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}`;

const MONTHS_MAP: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, mei: 4, jun: 5,
  jul: 6, aug: 7, agu: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, des: 11,
};

const EN_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function parseFlexibleDate(raw: string): { iso: string; monthKey: string; weekday: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    const dt = new Date(Date.UTC(y, m, d));
    return {
      iso: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      monthKey: `${y}-${String(m + 1).padStart(2, '0')}`,
      weekday: dt.getUTCDay(),
    };
  }

  const m = trimmed.match(/^(\d{1,2})[-/\s]([A-Za-z]{3})[-/\s](\d{2,4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const monthIdx = MONTHS_MAP[m[2].toLowerCase()];
  if (monthIdx === undefined) return null;
  const rawYear = Number(m[3]);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  const dt = new Date(Date.UTC(year, monthIdx, day));
  return {
    iso: `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    monthKey: `${year}-${String(monthIdx + 1).padStart(2, '0')}`,
    weekday: dt.getUTCDay(),
  };
}

function normalizeCategory(raw: string): ButcherCategory {
  const val = raw.trim().toUpperCase();
  if (val === 'POTONG' || val === 'REPACK' || val === 'REVACUUM') return val;
  return 'LAINNYA';
}

export function datasetSignature(ds: ButcherDataset): string {
  let hash = 2166136261;
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) {
      hash ^= s.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
  };
  pushStr(`${ds.meta.totalRecords}|${ds.meta.totalKg}|${ds.meta.minDate}|${ds.meta.maxDate}`);
  for (const r of ds.records) {
    pushStr(`;${r.date}|${r.category}|${r.sku}|${r.itemName}|${r.customer}|${r.totalKg}|${r.keterangan}`);
  }
  return `${ds.meta.totalRecords}:${ds.meta.totalKg}:${hash >>> 0}`;
}

export function loadSyncSettings(): SyncSettings {
  try {
    const raw = localStorage.getItem(SYNC_SETTINGS_KEY);
    if (!raw) return { appsScriptUrl: DEFAULT_APPS_SCRIPT_URL, autoSync: true };
    const parsed = JSON.parse(raw) as Partial<SyncSettings>;
    const savedUrl = typeof parsed.appsScriptUrl === 'string' ? parsed.appsScriptUrl.trim() : '';
    return {
      appsScriptUrl: savedUrl || DEFAULT_APPS_SCRIPT_URL,
      autoSync: parsed.autoSync !== false,
    };
  } catch {
    return { appsScriptUrl: DEFAULT_APPS_SCRIPT_URL, autoSync: true };
  }
}

export function saveSyncSettings(settings: SyncSettings): void {
  localStorage.setItem(SYNC_SETTINGS_KEY, JSON.stringify(settings));
}

export function createLocalButcherRecord(input: NewButcherRecordInput, nextId: number): ButcherRecord {
  const parsed = parseFlexibleDate(input.date);
  const iso = parsed?.iso ?? input.date;
  const [y, m, d] = iso.split('-').map(Number);
  const dateLabel = `${d}-${EN_MONTHS_SHORT[(m || 1) - 1]}-${String(y).slice(2)}`;

  return {
    id: nextId,
    date: iso,
    dateLabel,
    monthKey: parsed?.monthKey ?? iso.slice(0, 7),
    weekday: parsed?.weekday ?? new Date().getDay(),
    category: input.category,
    sku: input.sku.trim() || '-',
    itemName: input.itemName.trim(),
    customer: input.customer.trim() || '(Tanpa Customer / Internal)',
    totalKg: Math.round(input.totalKg * 100) / 100,
    keterangan: input.keterangan.trim(),
  };
}

export async function fetchDatasetFromAppsScript(
  url: string,
  baseMeta: ButcherDataset['meta']
): Promise<ButcherDataset> {
  const cleanUrl = url.trim();
  if (!cleanUrl) throw new Error('URL Web App Apps Script belum diisi.');

  const res = await fetch(cleanUrl, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`Gagal menghubungi Google Apps Script (HTTP ${res.status}).`);
  }

  const json = (await res.json()) as {
    ok?: boolean;
    error?: string;
    title?: string;
    syncedAt?: string;
    rows?: string[][];
  };

  if (!json.ok || !Array.isArray(json.rows)) {
    throw new Error(json.error ?? 'Respons Apps Script tidak valid.');
  }

  const records: ButcherRecord[] = [];
  let totalKg = 0;
  let minDate = '9999-99-99';
  let maxDate = '0000-00-00';

  for (const row of json.rows) {
    if (!Array.isArray(row)) continue;
    const rawDate = String(row[0] ?? '').trim();
    const rawCat = String(row[1] ?? '').trim();
    const rawSku = String(row[2] ?? '').trim();
    const rawItem = String(row[3] ?? '').trim();
    const rawCust = String(row[4] ?? '').trim();
    const rawTotal = String(row[5] ?? '').trim();
    const rawKet = String(row[6] ?? '').trim();

    const kgVal = parseFloat(rawTotal.replace(/,/g, '')) || 0;
    if (!rawDate && !rawItem && kgVal === 0) continue;

    const parsedDate = parseFlexibleDate(rawDate);
    if (!parsedDate) continue;

    const roundedKg = Math.round(kgVal * 100) / 100;
    totalKg += roundedKg;
    if (parsedDate.iso < minDate) minDate = parsedDate.iso;
    if (parsedDate.iso > maxDate) maxDate = parsedDate.iso;

    records.push({
      id: records.length + 1,
      date: parsedDate.iso,
      dateLabel: rawDate,
      monthKey: parsedDate.monthKey,
      weekday: parsedDate.weekday,
      category: normalizeCategory(rawCat),
      sku: rawSku || '-',
      itemName: rawItem || '-',
      customer: rawCust || '(Tanpa Customer / Internal)',
      totalKg: roundedKg,
      keterangan: rawKet,
    });
  }

  if (records.length === 0) {
    throw new Error('Tidak ada data valid yang dikembalikan dari tab Resume List.');
  }

  return {
    meta: {
      ...baseMeta,
      title: json.title || baseMeta.title,
      syncedAt: json.syncedAt || new Date().toISOString(),
      totalRecords: records.length,
      totalKg: Math.round(totalKg * 100) / 100,
      minDate,
      maxDate,
    },
    records,
  };
}

export async function appendRecordToAppsScript(
  url: string,
  input: NewButcherRecordInput
): Promise<{ ok: boolean; rowNumber?: number; message?: string }> {
  const cleanUrl = url.trim();
  if (!cleanUrl) throw new Error('URL Web App Apps Script belum diisi.');

  // text/plain avoids CORS preflight OPTIONS request on Google Apps Script Web Apps
  const res = await fetch(cleanUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    throw new Error(`Gagal menyimpan ke Google Sheet (HTTP ${res.status}).`);
  }

  const json = (await res.json()) as {
    ok?: boolean;
    error?: string;
    rowNumber?: number;
    message?: string;
  };

  if (!json.ok) {
    throw new Error(json.error ?? 'Gagal menyimpan data ke Google Sheet.');
  }

  return {
    ok: true,
    rowNumber: json.rowNumber,
    message: json.message ?? 'Data berhasil disimpan ke Google Sheet.',
  };
}
