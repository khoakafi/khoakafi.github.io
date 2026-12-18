/**
 * Máy chủ dữ liệu cho "Sổ chi tiêu nhà mình" (khoanguyeninvest.vn/chitieu/).
 * Cách cài: Google Sheet mới → Tiện ích mở rộng → Apps Script → xoá hết, dán file này → Lưu
 * → Triển khai → Tùy chọn triển khai mới → loại "Ứng dụng web":
 *     Thực thi dưới dạng: Tôi · Người có quyền truy cập: Bất kỳ ai
 * → Triển khai → cấp quyền → copy link Web App (…/exec) gửi lại.
 * Dữ liệu nằm trong các trang: GiaoDich (mỗi khoản 1 dòng), CaiDat, Quy.
 */
var TXH = ['id', 'Ngày', 'Loại', 'Số tiền', 'Hạng mục', 'Mục con', 'Ghi chú', 'Ai', 'Tháng', 'Khoản cố định', 'ts'];
var CAT = { an: 'Ăn uống', nha: 'Nhà cửa', xe: 'Đi lại', gd: 'Gia đình', yte: 'Sức khỏe', hoc: 'Học tập', ms: 'Mua sắm', gt: 'Giải trí', qh: 'Quan hệ', khac: 'Khác', tk: 'Tích lũy', thu: 'Thu nhập' };
var YM = /^\d{4}-\d{2}$/, ID = /^[A-Za-z0-9_-]{1,40}$/;

function sheet_(name, header) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.getRange('A:Z').setNumberFormat('@');
    if (header) { s.appendRow(header); s.setFrozenRows(1); s.getRange(1, 1, 1, header.length).setFontWeight('bold'); }
  }
  return s;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function str_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') : String(v); }
function isObj_(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function deep_(a, b) { var o = {}, k; a = isObj_(a) ? a : {}; for (k in a) o[k] = a[k]; for (k in b) o[k] = isObj_(b[k]) && isObj_(o[k]) ? deep_(o[k], b[k]) : b[k]; return o; }
function catId_(v) { v = String(v); if (CAT[v]) return v; for (var k in CAT) if (CAT[k] === v) return k; return 'khac'; }
function nguoi_(v) { v = String(v); return v === 'a' || v === 'b' || v === 'c' ? v : 'c'; }

function readCfg_() { var v = sheet_('CaiDat').getRange('A1').getValue(); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }

function doGet(e) {
  var ms = String((e && e.parameter && e.parameter.m) || '').split(',').filter(function (x) { return YM.test(x); }).slice(0, 14);
  var rows = sheet_('GiaoDich', TXH).getDataRange().getValues(); rows.shift();
  var tx = [];
  rows.forEach(function (r) {
    var m = str_(r[8]).slice(0, 7); if (!r[0] || ms.indexOf(m) < 0) return;
    var d = { d: str_(r[1]).slice(0, 10), t: (r[2] === 'Thu' || r[2] === 'in') ? 'in' : 'out', a: Number(r[3]) || 0, c: catId_(r[4]), s: String(r[5]), n: String(r[6]), w: nguoi_(r[7]), m: m, ts: Number(r[10]) || 0 };
    if (r[9]) d.f = String(r[9]);
    tx.push({ id: String(r[0]), doc: d });
  });
  var fund = {}, fr = sheet_('Quy', ['Tháng', 'Dữ liệu']).getDataRange().getValues(); fr.shift();
  ms.forEach(function (m) { fund[m] = null; });
  fr.forEach(function (r) { var m = str_(r[0]).slice(0, 7); if (m in fund) { try { fund[m] = JSON.parse(r[1]); } catch (e) {} } });
  return out_({ cfg: readCfg_(), tx: tx, fund: fund });
}

function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var body = JSON.parse(e.postData.contents || '{}'), ops = (body.ops || []).slice(0, 50);
    var sh = sheet_('GiaoDich', TXH), vals = sh.getDataRange().getValues(), idx = {}, del = [];
    for (var i = 1; i < vals.length; i++) idx[String(vals[i][0])] = i + 1;
    var up = {}; ops.forEach(function (o) { if (o.k === 'tx' && isObj_(o.doc)) up[o.id] = 1; });
    ops.forEach(function (o) {
      if (o.k === 'tx' && ID.test(o.id)) {
        var row = idx[o.id];
        if (isObj_(o.doc) && YM.test(o.doc.m)) {
          var d = o.doc, line = [o.id, d.d, d.t === 'in' ? 'Thu' : 'Chi', Number(d.a) || 0, CAT[d.c] || 'Khác', d.s || '', d.n || '', d.w || 'c', d.m, d.f || '', d.ts || Date.now()];
          if (row) sh.getRange(row, 1, 1, line.length).setValues([line]);
          else { sh.appendRow(line); idx[o.id] = sh.getLastRow(); }
        } else if (!o.doc && row && !up[o.id]) { del.push(row); delete idx[o.id]; }
      } else if (o.k === 'cfg' && isObj_(o.patch)) {
        var c = sheet_('CaiDat'); c.getRange('A1').setValue(JSON.stringify(deep_(readCfg_(), o.patch)));
      } else if (o.k === 'fund' && YM.test(o.ym) && isObj_(o.doc)) {
        var q = sheet_('Quy', ['Tháng', 'Dữ liệu']), qv = q.getDataRange().getValues(), done = false;
        for (var j = 1; j < qv.length; j++) if (str_(qv[j][0]).slice(0, 7) === o.ym) { q.getRange(j + 1, 2).setValue(JSON.stringify(o.doc)); done = true; break; }
        if (!done) q.appendRow([o.ym, JSON.stringify(o.doc)]);
      }
    });
    del.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally { lock.releaseLock(); }
}
