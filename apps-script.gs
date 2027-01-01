// Apps Script cho Google Sheet "DistCal – Users"
// Nhận thông tin đăng nhập từ app, hỏi Google xem token có thật không, rồi ghi 1 dòng vào Sheet.
const CLIENT_ID = '496068483901-6vqjrtcr1usct0q08d4fh3fkqdhsgqut.apps.googleusercontent.com';
const OLD_VISITS = 0; // app mới, bắt đầu đếm từ 0

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.visit) { // app vừa được mở: cộng 1 lượt, khóa lại để hai máy mở cùng lúc không đếm sót
      // Tối đa 30 lượt mỗi phút, để người lạ gửi dồn dập không làm số tăng ảo
      const cache = CacheService.getScriptCache(), key = 'v' + Math.floor(Date.now() / 60000);
      if (Number(cache.get(key)) >= 30) return reply('busy');
      const lock = LockService.getScriptLock(); lock.waitLock(10000);
      cache.put(key, String(Number(cache.get(key)) + 1), 120);
      const p = PropertiesService.getScriptProperties();
      p.setProperty('visits', String(Number(p.getProperty('visits') || 0) + 1));
      SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getRange('G1:H1').setValues([['Tổng lượt truy cập', totalVisits()]]);
      lock.releaseLock();
      return reply('ok');
    }
    // Google kiểm tra chữ ký token → chặn người gửi email giả vào Sheet
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(d.credential), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return reply('invalid');
    const t = JSON.parse(r.getContentText());
    if (t.aud !== CLIENT_ID) return reply('wrong app');

    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (!sh.getRange('A1').getValue()) sh.getRange('A1:E1').setValues([['Thời gian', 'Email', 'Tên', 'Ngôn ngữ', 'Thiết bị']]); // lượt truy cập có thể đã ghi G1:H1 trước
    sh.appendRow([new Date(), safe(t.email), safe(t.name), safe(d.lang), safe(d.ua)]);
    return reply('ok');
  } catch (err) {
    return reply('error');
  }
}

// App gọi GET → trả về số người đã đăng nhập (mỗi email tính 1 lần) và số lượt truy cập. Chỉ trả con số, không trả email.
function doGet() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const n = sh.getLastRow() - 1;
  const emails = n > 0 ? sh.getRange(2, 2, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()).filter(Boolean) : [];
  return ContentService.createTextOutput(JSON.stringify({ users: new Set(emails).size, visits: totalVisits() }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Chữ bắt đầu bằng = + - @ bị Sheets hiểu là công thức (kẻ xấu có thể lấy cắp danh sách email) → thêm ' để thành chữ thường
function safe(v) { const s = String(v || '').slice(0, 200); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; }

function totalVisits() { return OLD_VISITS + Number(PropertiesService.getScriptProperties().getProperty('visits') || 0); }

function reply(s) { return ContentService.createTextOutput(s); }
