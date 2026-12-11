// ============================================================================
// Google Apps Script untuk "Resume Hasil Pekerjaan Butcher Warehouse"
// Cara pasang (1x setup):
// 1. Buka Google Sheet -> Extensions -> Apps Script
// 2. Hapus kode default, tempel seluruh kode ini, lalu Save
// 3. Klik Deploy -> New deployment -> pilih tipe "Web app"
//    - Execute as: Me
//    - Who has access: Anyone
// 4. Salin Web App URL (/exec) dan tempel di menu "Sinkronisasi Data" dashboard
// ============================================================================

const SHEET_NAME = 'Resume List';
const START_ROW = 4; // Baris 1 = judul, baris 2 = kosong, baris 3 = header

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
      return jsonResponse({
        ok: true,
        title: ss.getName(),
        sheetName: sheet.getName(),
        syncedAt: new Date().toISOString(),
        rows: [],
      });
    }

    const numRows = lastRow - START_ROW + 1;
    const values = sheet.getRange(START_ROW, 1, numRows, 7).getDisplayValues();

    const rows = values.filter(function (r) {
      const dt = String(r[0] || '').trim();
      const item = String(r[3] || '').trim();
      const total = String(r[5] || '').trim();
      return Boolean(dt || item || total);
    });

    return jsonResponse({
      ok: true,
      title: ss.getName(),
      sheetName: sheet.getName(),
      syncedAt: new Date().toISOString(),
      rows: rows,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);

    const dateStr = String(body.date || '').trim();
    const category = String(body.category || 'POTONG').trim().toUpperCase();
    const sku = String(body.sku || '-').trim() || '-';
    const itemName = String(body.itemName || '').trim();
    const customer = String(body.customer || '').trim();
    const totalKg = Number(body.totalKg);
    const keterangan = String(body.keterangan || '').trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return jsonResponse({ ok: false, error: 'Format tanggal harus YYYY-MM-DD.' });
    }
    if (!itemName) {
      return jsonResponse({ ok: false, error: 'Nama Item wajib diisi.' });
    }
    if (!isFinite(totalKg) || totalKg <= 0) {
      return jsonResponse({ ok: false, error: 'Total (KG) harus lebih besar dari 0.' });
    }

    const parts = dateStr.split('-').map(Number);
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
    const lastRow = sheet.getLastRow();

    // Cari baris kosong pertama di area data agar tidak menulis di bawah baris kosong/format tabel
    let targetRow = lastRow >= START_ROW ? lastRow + 1 : START_ROW;
    if (lastRow >= START_ROW) {
      const scanValues = sheet.getRange(START_ROW, 1, lastRow - START_ROW + 1, 7).getDisplayValues();
      for (let i = 0; i < scanValues.length; i++) {
        const dt = String(scanValues[i][0] || '').trim();
        const item = String(scanValues[i][3] || '').trim();
        const total = String(scanValues[i][5] || '').trim();
        if (!dt && !item && !total) {
          targetRow = START_ROW + i;
          break;
        }
      }
    }

    const rowData = [
      dateObj,
      category,
      sku,
      itemName,
      customer,
      Math.round(totalKg * 100) / 100,
      keterangan,
    ];

    const range = sheet.getRange(targetRow, 1, 1, 7);
    range.setValues([rowData]);
    sheet.getRange(targetRow, 1).setNumberFormat('d-mmm-yy');

    return jsonResponse({
      ok: true,
      rowNumber: targetRow,
      message: 'Data berhasil disimpan ke Google Sheet baris ' + targetRow + '.',
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}
