/**
 * ABC PUZZZLE お問い合わせ受付（Google Apps Script）
 * サイトのフォームから送られた内容を、このスクリプトの持ち主の Gmail に送る。
 * 送り先はスクリプトを実行するアカウント自身。返信先アドレスはどこにも返さない。
 *
 * デプロイ設定：種類「ウェブアプリ」／次のユーザーとして実行「自分」／アクセスできるユーザー「全員」
 */

const LIMITS = { name: 50, email: 254, qno: 10, message: 3000 };
const MIN_FILL_MS = 3000;          // 表示から3秒未満の送信は自動送信とみなす
const MAX_PER_10MIN = 10;          // 10分あたりの受付上限（全体）

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // 自動送信よけ：人には見えない欄に入力がある／速すぎる送信は、成功を装って捨てる
    if (d.website) return reply_(true);
    if (!d.t || Date.now() - Number(d.t) < MIN_FILL_MS) return reply_(true);

    const name = clean_(d.name, LIMITS.name);
    const email = clean_(d.email, LIMITS.email);
    const qno = clean_(d.qno, LIMITS.qno);
    const message = String(d.message || "").replace(/\r\n?/g, "\n").trim().slice(0, LIMITS.message);

    if (!message) return reply_(false, "empty");
    if (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return reply_(false, "email");

    // 連続送信の制限
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get("count") || 0);
    if (n >= MAX_PER_10MIN) return reply_(false, "busy");
    cache.put("count", String(n + 1), 600);

    const to = Session.getEffectiveUser().getEmail();
    const body = [
      "ABC PUZZZLE のお問い合わせフォームから送信されました。",
      "",
      "お名前：" + (name || "（未入力）"),
      "返信先：" + (email || "（未入力）"),
      "問題番号：" + (qno || "（なし）"),
      "受信日時：" + Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy/MM/dd HH:mm"),
      "",
      "---- 内容 ----",
      message
    ].join("\n");
    const opts = { name: "ABC PUZZZLE お問い合わせ" };
    if (email) opts.replyTo = email;
    MailApp.sendEmail(to, "【ABC PUZZZLE】お問い合わせ" + (qno ? "（" + qno + "）" : ""), body, opts);
    return reply_(true);
  } catch (err) {
    return reply_(false, "error");
  }
}

// 外からURLを開かれても、何も情報を返さない
function doGet() {
  return ContentService.createTextOutput("ok");
}

function clean_(v, max) {
  return String(v || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, max);
}

function reply_(ok, reason) {
  return ContentService.createTextOutput(JSON.stringify(ok ? { ok: true } : { ok: false, reason: reason }))
    .setMimeType(ContentService.MimeType.JSON);
}
