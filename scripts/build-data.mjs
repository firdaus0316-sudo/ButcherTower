import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const SPREADSHEET_ID = '1XwjeToXX-t6K_J2RgeIptImNdAa0BArp2D8mutwUwt8';
const RANGE = "'Resume List'!A1:G2022";
const MONTHS = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

function parseSheetDate(dateStr) {
  const m = String(dateStr || '').trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/);
  if (!m) return null;
  const day = Number(m[1]);
  const monthIdx = MONTHS[m[2]];
  if (monthIdx === undefined) return null;
  const rawYear = Number(m[3]);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dt = new Date(Date.UTC(year, monthIdx, day));
  return {
    iso,
    monthKey: `${year}-${String(monthIdx + 1).padStart(2, '0')}`,
    weekday: dt.getUTCDay(), // 0 Sun .. 6 Sat
  };
}

function normalizeCategory(raw) {
  const val = String(raw || '').trim().toUpperCase();
  if (val === 'POTONG' || val === 'REPACK' || val === 'REVACUUM') return val;
  return 'LAINNYA';
}

const rawJson = execSync(
  `gsheets readonly read ${SPREADSHEET_ID} "${RANGE}" --json`,
  { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
);

const rows = JSON.parse(rawJson);
// Rows 0..2 are title, blank row, header row
const dataRows = rows.slice(3);

const records = [];
let totalKg = 0;
let minDate = '9999-99-99';
let maxDate = '0000-00-00';

for (const row of dataRows) {
  if (!Array.isArray(row)) continue;
  const [rawDate = '', rawCat = '', rawSku = '', rawItem = '', rawCust = '', rawTotal = '', rawKet = ''] = row;
  const dateTrim = String(rawDate).trim();
  const itemTrim = String(rawItem).trim();
  const kgVal = parseFloat(String(rawTotal).replace(/,/g, '')) || 0;

  if (!dateTrim && !itemTrim && kgVal === 0) continue;
  const parsed = parseSheetDate(dateTrim);
  if (!parsed) continue;

  const customer = String(rawCust).trim() || '(Tanpa Customer / Internal)';
  const category = normalizeCategory(rawCat);
  const sku = String(rawSku).trim() || '-';
  const keterangan = String(rawKet).trim();
  const roundedKg = Math.round(kgVal * 100) / 100;

  totalKg += roundedKg;
  if (parsed.iso < minDate) minDate = parsed.iso;
  if (parsed.iso > maxDate) maxDate = parsed.iso;

  records.push({
    id: records.length + 1,
    date: parsed.iso,
    dateLabel: dateTrim,
    monthKey: parsed.monthKey,
    weekday: parsed.weekday,
    category,
    sku,
    itemName: itemTrim || '-',
    customer,
    totalKg: roundedKg,
    keterangan,
  });
}

const output = {
  meta: {
    spreadsheetId: SPREADSHEET_ID,
    title: 'Resume Hasil Pekerjaan Butcher Warehouse',
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit?gid=0#gid=0`,
    syncedAt: new Date().toISOString(),
    totalRecords: records.length,
    totalKg: Math.round(totalKg * 100) / 100,
    minDate,
    maxDate,
  },
  records,
};

const outPath = path.resolve(process.cwd(), 'src/data/butcherData.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');

console.log(`Wrote ${records.length} records, totalKg=${output.meta.totalKg}, range=${minDate}..${maxDate}`);
