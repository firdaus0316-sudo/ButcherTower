import type { ButcherCategory, ButcherDataset, ButcherRecord } from '../types';

const MONTHS_EN: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, mei: 4, jun: 5,
  jul: 6, aug: 7, agu: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, des: 11,
};

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function parseFlexibleDate(raw: string): { iso: string; monthKey: string; weekday: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Format: YYYY-MM-DD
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

  // Format: D-MMM-YY or D-MMM-YYYY
  const m = trimmed.match(/^(\d{1,2})[-/\s]([A-Za-z]{3})[-/\s](\d{2,4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const monthIdx = MONTHS_EN[m[2].toLowerCase()];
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

export function parseButcherCsv(csvText: string, baseMeta: ButcherDataset['meta']): ButcherDataset {
  const rows = parseCsvRows(csvText);
  // Find header row containing DATE and CATEGORY or ITEM NAME
  let headerIdx = rows.findIndex((r) =>
    r.some((c) => c.trim().toUpperCase() === 'DATE') &&
    r.some((c) => c.trim().toUpperCase().includes('ITEM'))
  );
  if (headerIdx === -1) headerIdx = 0;

  const headers = rows[headerIdx].map((h) => h.trim().toUpperCase());
  const idxDate = headers.findIndex((h) => h === 'DATE');
  const idxCat = headers.findIndex((h) => h === 'CATEGORY');
  const idxSku = headers.findIndex((h) => h === 'SKU');
  const idxItem = headers.findIndex((h) => h.includes('ITEM'));
  const idxCust = headers.findIndex((h) => h.includes('CUSTOMER'));
  const idxTotal = headers.findIndex((h) => h.includes('TOTAL'));
  const idxKet = headers.findIndex((h) => h.includes('KETERANGAN'));

  if (idxDate === -1 || idxItem === -1 || idxTotal === -1) {
    throw new Error('Format CSV tidak sesuai. Kolom wajib: DATE, ITEM NAME, dan TOTAL (KG).');
  }

  const records: ButcherRecord[] = [];
  let totalKg = 0;
  let minDate = '9999-99-99';
  let maxDate = '0000-00-00';

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length === 0) continue;
    const rawDate = (r[idxDate] ?? '').trim();
    const rawItem = (r[idxItem] ?? '').trim();
    const rawTotal = (r[idxTotal] ?? '').trim();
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
      category: normalizeCategory(idxCat >= 0 ? r[idxCat] ?? '' : ''),
      sku: idxSku >= 0 ? (r[idxSku] ?? '').trim() || '-' : '-',
      itemName: rawItem || '-',
      customer: idxCust >= 0 ? (r[idxCust] ?? '').trim() || '(Tanpa Customer / Internal)' : '(Tanpa Customer / Internal)',
      totalKg: roundedKg,
      keterangan: idxKet >= 0 ? (r[idxKet] ?? '').trim() : '',
    });
  }

  if (records.length === 0) {
    throw new Error('Tidak ada baris data valid yang ditemukan di file CSV.');
  }

  return {
    meta: {
      ...baseMeta,
      syncedAt: new Date().toISOString(),
      totalRecords: records.length,
      totalKg: Math.round(totalKg * 100) / 100,
      minDate,
      maxDate,
    },
    records,
  };
}
