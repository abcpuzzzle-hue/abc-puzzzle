// ABC PUZZZLE: 解説ページと情報ページを静的に生成する
// 使い方: node tools/build.js .   （リポジトリ直下で実行）
const fs = require("fs");
const path = require("path");
const SITE = path.resolve(process.argv[2] || ".");
const { cellSVG } = require(path.join(SITE, "assets/figures.js"));
const { QUESTIONS, PLAN } = require(path.join(SITE, "assets/questions.js"));

const TOTAL = QUESTIONS.length;                        // 用意している問題の数
const PER_TEST = PLAN.reduce((s, p) => s + p.n, 0);   // 1回のテストで出す数
const UPDATED = "2026年12月26日";             // 「このサイトについて」の更新日
const PRIVACY_UPDATED = "2026年12月20日";     // プライバシーポリシーの更新日
const BASE_URL = "https://pazuuru.com/";      // 正規のURL（canonical・サイトマップ・SNS共有で使う）
const LASTMOD = "2026-12-26";                 // サイトマップの更新日。中身を変えたら直す
const CHANNEL_URL = "https://www.youtube.com/channel/UCmPdvICq0o0ZVACZN2dMMuw";
// お問い合わせの受付先（Google Apps Script のウェブアプリURL）。デプロイ後に設定する
const CONTACT_ENDPOINT = process.env.CONTACT_ENDPOINT || "https://script.google.com/macros/s/AKfycbyyA7d-EizCZMMQkrENGQzlTIXwjzehSe92wBCyK0YKQQCFPZ56sF0N2pvKbCJcXYsX/exec";

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pad = n => String(n).padStart(2, "0");

function page({ depth, title, description, body, active }) {
  const r = depth ? "../".repeat(depth) : "./";
  const nav = [["", "テスト"], ["explain/", "問題の解説"], ["about/", "このサイトについて"]]
    .map(([href, label]) => `<a href="${r}${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-NXGWN79C');</script>
<!-- End Google Tag Manager -->
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}｜ABC PUZZZLE</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}｜ABC PUZZZLE">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="ABC PUZZZLE">
<meta property="og:locale" content="ja_JP">
<meta property="og:url" content="{{URL}}">
<meta property="og:image" content="${BASE_URL}assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{{URL}}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='20' fill='%230b0d12'/%3E%3Ctext x='50' y='72' font-size='64' text-anchor='middle' font-family='Arial' font-weight='700' fill='%233fdcb8'%3E%3F%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}assets/site.css">
</head>
<body>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-NXGWN79C"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<header>
  <div class="wrap">
    <a class="brand" href="${r}">
      <svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#12161e"/><path d="M34 40V32l8-8h16l8 8v12L50 56v10" fill="none" stroke="#3fdcb8" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="44" y="72" width="12" height="12" rx="2" fill="#3fdcb8"/></svg>
      ABC PUZZZLE
    </a>
    <nav class="hnav">${nav}</nav>
  </div>
</header>
<main><div class="wrap">
${body}
</div></main>
<footer>
  <nav class="fnav"><a href="${r}">テスト</a><a href="${r}explain/">問題の解説</a><a href="${r}about/">このサイトについて</a><a href="${r}privacy/">プライバシーポリシー</a><a href="${r}contact/">お問い合わせ</a></nav>
  © ABC PUZZZLE ・ オリジナル問題によるIQパズルテスト<br><small>アクセス解析のためにGoogleアナリティクス（Cookieを使用）を利用しています。詳しくは<a href="${r}privacy/">プライバシーポリシー</a>をご覧ください。</small>
</footer>
</body>
</html>
`;
}

const urls = [BASE_URL];
function write(rel, html) {
  const f = path.join(SITE, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const url = BASE_URL + rel.replace(/index\.html$/, "");
  urls.push(url);
  fs.writeFileSync(f, html.split("{{URL}}").join(url));
}

/* ---------- 解説ページ ---------- */
// 選択肢の並びは固定（正解がいつも先頭にならないよう、問題ごとに決まった順に並べ替える）
function fixedOrder(n, seed) {
  const a = [...Array(n).keys()];
  let x = seed * 9301 + 49297;
  for (let i = n - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const KEYS = "ABCDEF";

function questionBlock(q) {
  if (q.series) return `<p class="prompt">次の「?」に入る数は？</p><p class="series mono">${esc(q.series).replace("?", "<em>?</em>")}</p>`;
  if (q.matrix) return `<p class="prompt">規則にしたがって、「?」に入る図を選んでください。</p>
<div class="matrix">${q.matrix.map(d => `<div class="cell">${cellSVG(d)}</div>`).join("")}<div class="cell q">?</div></div>`;
  return `<p class="prompt">${esc(q.prompt)}</p>`;
}

const N = c => QUESTIONS.filter(q => q.cat === c).length;
const STARS = w => "★".repeat(w) + "☆".repeat(3 - w);

QUESTIONS.forEach((q, i) => {
  const no = i + 1, order = fixedOrder(q.options.length, no);
  const ansKey = KEYS[order.indexOf(0)];
  const opt = o => q.matrix ? cellSVG(o) : `<span>${esc(o)}</span>`;
  const options = `<div class="options${q.matrix ? " fig" : ""}">${order.map((oi, k) =>
    `<div class="opt"><span class="key mono">${KEYS[k]}</span>${opt(q.options[oi])}</div>`).join("")}</div>`;
  const prev = no > 1 ? `<a class="btn ghost" href="q${pad(no - 1)}.html">← Q${no - 1}</a>` : `<span></span>`;
  const next = no < QUESTIONS.length ? `<a class="btn ghost" href="q${pad(no + 1)}.html">Q${no + 1} →</a>` : `<a class="btn ghost" href="./">一覧へ</a>`;
  const body = `<p class="crumb"><a href="./">問題の解説</a> ／ Q${no}</p>
<article>
  <div class="qhead"><span class="tag">${q.cat}</span><span class="qno mono">Q${no}</span><span class="lv" title="難易度">難易度 ${STARS(q.w)}</span></div>
  <h1>${esc(q.title)}</h1>
  ${questionBlock(q)}
  ${options}
  <details class="answer">
    <summary>答えと解説を見る</summary>
    <div class="body">
      <p class="ans">正解：<b class="mono">${ansKey}</b>${q.matrix ? "" : `（${esc(q.options[0])}）`}</p>
      <h2>解説</h2>
      <p>${esc(q.explain)}</p>
      <h2>考え方のコツ</h2>
      <p>${esc(q.tip)}</p>
    </div>
  </details>
  <div class="pager">${prev}${next}</div>
  <div class="cta"><p>「IQパズルテスト」では、この問題を含む全${TOTAL}問から毎回${PER_TEST}問を出題します（制限時間20分・無料）。</p><a class="btn" href="../">テストに挑戦する</a></div>
</article>`;
  write(`explain/q${pad(no)}.html`, page({
    depth: 1, active: "explain/",
    title: `Q${no} ${q.title}（${q.cat}）の解説`,
    description: `IQパズルテストの問題Q${no}「${q.title}」の問題と解説。${q.cat}の問題を解くための考え方のコツも紹介します。`,
    body
  }));
});

const cats = ["数列", "図形", "論理"];
const catText = {
  "数列": "並んだ数の規則を見つけ、次に来る数を答える問題です。差・比・数の性質の順に確かめるのが基本です。",
  "図形": "3×3に並んだ図形の規則を見つけ、空いたマスに入る図を選ぶ問題です。行と列の変化を分けて見るのがコツです。",
  "論理": "文章で与えられた条件から、確実に言えることを導く問題です。図や式に書き出すと整理できます。"
};
write("explain/index.html", page({
  depth: 1, active: "explain/",
  title: `問題の解説（全${TOTAL}問）`,
  description: `IQパズルテスト全${TOTAL}問（数列・図形・論理）の問題と解説の一覧。問題ごとに、答えと考え方のコツを紹介しています。`,
  body: `<h1>問題の解説（全${TOTAL}問）</h1>
<p class="lead">IQパズルテストの全${TOTAL}問について、答えと考え方のコツをまとめました。テストを受ける前に見ると答えが分かってしまうので、まだの方は先に<a href="../">テストに挑戦</a>してみてください。</p>
${cats.map(c => `<section class="catsec">
  <h2>${c}の問題</h2>
  <p>${catText[c]}</p>
  <ul class="qlist">${QUESTIONS.map((q, i) => q.cat === c ? `<li><a href="q${pad(i + 1)}.html"><span class="qno mono">Q${i + 1}</span><span class="t">${esc(q.title)}</span><span class="lv">${STARS(q.w)}</span></a></li>` : "").join("")}</ul>
</section>`).join("\n")}`
}));

/* ---------- このサイトについて ---------- */
write("about/index.html", page({
  depth: 1, active: "about/",
  title: "このサイトについて",
  description: "ABC PUZZZLEのIQパズルテストについて。運営者、問題の作り方、スコアの出し方、ご注意をまとめています。",
  body: `<article class="doc">
<h1>このサイトについて</h1>
<p>ABC PUZZZLE は、数列・図形・論理のオリジナル問題で思考力を試せる「IQパズルテスト」を公開しているサイトです。登録不要・無料で、ブラウザだけで受けられます。</p>

<h2>運営者</h2>
<table class="info">
  <tr><th>サイト名</th><td>ABC PUZZZLE</td></tr>
  <tr><th>運営</th><td>ABC PUZZZLE（YouTubeチャンネル「ぱずーる」）</td></tr>
  <tr><th>YouTube</th><td><a href="${CHANNEL_URL}" target="_blank" rel="noopener">ぱずーる</a></td></tr>
  <tr><th>お問い合わせ</th><td><a href="../contact/">お問い合わせページ</a>からご連絡ください</td></tr>
</table>
<p>YouTubeチャンネル「ぱずーる」では、アルゴリズムやIQテストに出るパズルを短い動画で紹介しています。このサイトは、動画で興味を持った方が実際に問題を解いてみられる場所として作りました。</p>

<h2>問題について</h2>
<p>問題はすべて当サイトのオリジナルです。IQテストでよく使われる3つの分野で全${TOTAL}問を用意し、テストのたびに${PER_TEST}問を選んで出題しています。</p>
<ul>
  <li><b>数列</b>：並んだ数の規則を見つける問題（${N("数列")}問）</li>
  <li><b>図形</b>：3×3に並んだ図形の規則を見つける問題（${N("図形")}問）</li>
  <li><b>論理</b>：文章の条件から結論を導く問題（${N("論理")}問）</li>
</ul>
<p>分野と難易度の内訳は毎回同じで、後半ほど難しい問題を置いています。すべての問題の答えと考え方は<a href="../explain/">問題の解説</a>で読めます。</p>

<h2>スコアの出し方</h2>
<p>問題ごとに難易度に応じた配点（1〜3点）があり、獲得した点数の割合から、100を中心とする70〜145の範囲のスコアに換算しています。正答数が同じでも、難しい問題に正解したほうがスコアは高くなります。</p>
<p>このスコアは、実際に受けた人の成績の分布から計算したものではありません。「上位○%」のような順位を示すものではなく、あくまで目安としてお楽しみください。</p>

<h2>ご注意</h2>
<ul>
  <li>このテストは、医療機関や教育機関で使われる正式な知能検査ではありません。診断や進路の判断などには使わないでください。</li>
  <li>回答はお使いのブラウザの中で採点し、当サイトのサーバーに回答内容を保存することはありません。サイト改善のため、正誤や回答時間などの統計をGoogleアナリティクスで集計しています（<a href="../privacy/">プライバシーポリシー</a>）。</li>
  <li>内容には注意を払っていますが、誤りが見つかった場合は予告なく修正することがあります。</li>
</ul>
<p class="updated">最終更新：${UPDATED}</p>
</article>`
}));

/* ---------- プライバシーポリシー ---------- */
write("privacy/index.html", page({
  depth: 1, active: "privacy/",
  title: "プライバシーポリシー",
  description: "ABC PUZZZLEのプライバシーポリシー。アクセス解析、Cookie、広告、お問い合わせで取得する情報の扱いについて。",
  body: `<article class="doc">
<h1>プライバシーポリシー</h1>
<p>ABC PUZZZLE（以下「当サイト」）は、利用者の情報を次のとおり取り扱います。</p>

<h2>1. テストの回答について</h2>
<p>IQパズルテストの回答は、お使いのブラウザの中で採点します。当サイトのサーバーに回答内容や結果を保存することはありません。また、テストを受けるために氏名やメールアドレスなどを入力していただく必要はありません。</p>

<h2>2. アクセス解析ツールについて</h2>
<p>当サイトでは、利用状況を把握してサイトを改善するために、Google LLC が提供するアクセス解析ツール「Googleアナリティクス」を、Googleタグマネージャーを通じて利用しています。Googleアナリティクスは、Cookie などを使って次のような情報を収集します。</p>
<ul>
  <li>閲覧したページ、閲覧日時、参照元（どのサイトやリンクから来たか）</li>
  <li>お使いの端末・ブラウザの種類、おおよその地域</li>
  <li>テストの利用状況（開始・終了、各問題の正誤と回答時間、スコア、途中で離れた問題、結果のシェア）</li>
</ul>
<p>これらの情報は匿名で集計され、個人を特定するものではありません。Googleによるデータの取り扱いは「<a href="https://policies.google.com/technologies/partner-sites?hl=ja" target="_blank" rel="noopener">Google のサービスを使用するサイトやアプリから収集した情報の Google による使用</a>」をご覧ください。</p>
<p>収集を望まない場合は、ブラウザの設定で Cookie を無効にするか、「<a href="https://tools.google.com/dlpage/gaoptout?hl=ja" target="_blank" rel="noopener">Google アナリティクス オプトアウト アドオン</a>」をご利用ください。</p>

<h2>3. 広告について</h2>
<p>当サイトでは、今後、第三者配信の広告サービス「Google AdSense」を利用する場合があります。その場合、Google などの第三者配信事業者は Cookie を使用して、利用者が当サイトや他のサイトに過去にアクセスした際の情報に基づいて広告を配信します。</p>
<p>パーソナライズ広告は、<a href="https://adssettings.google.com/" target="_blank" rel="noopener">広告設定</a>で無効にできます。詳しくは「<a href="https://policies.google.com/technologies/ads?hl=ja" target="_blank" rel="noopener">Google の広告に関するポリシー</a>」をご覧ください。広告の利用を始める際には、このポリシーを更新します。</p>

<h2>4. お問い合わせで受け取る情報について</h2>
<p>お問い合わせフォームに入力された内容（お名前、返信先メールアドレス、問題番号、本文）は、Google LLC の「Google Apps Script」を通じて、運営者のメール（Gmail）に届きます。当サイトのサーバーには保存しません。</p>
<p>いただいた情報は、ご連絡への返信と、問題・解説の修正のためだけに使い、法令に基づく場合を除いて第三者に提供することはありません。</p>

<h2>5. 外部サービスについて</h2>
<p>当サイトは表示のために Google Fonts を利用しており、ページを開くとフォントの配信元（Google）に接続します。また、結果の「X でシェア」を押すと、X（旧Twitter）の投稿画面が開きます。投稿するかどうかは利用者が選べます。</p>

<h2>6. 免責事項</h2>
<p>当サイトのテストや解説は、思考力を楽しく試すためのものです。掲載内容の正確性には注意を払っていますが、その利用によって生じた損害について、当サイトは責任を負いかねます。当サイトからリンクしている外部サイトの内容についても責任を負いません。</p>

<h2>7. 著作権</h2>
<p>当サイトの問題・解説・画像の著作権は ABC PUZZZLE に帰属します。引用の範囲を超える無断転載はご遠慮ください。</p>

<h2>8. このポリシーの変更</h2>
<p>このポリシーは、必要に応じて変更することがあります。変更後の内容は、このページに掲載した時点から効力を持ちます。</p>
<p class="updated">制定・最終更新：${PRIVACY_UPDATED}</p>
</article>`
}));

/* ---------- お問い合わせ ---------- */
write("contact/index.html", page({
  depth: 1, active: "contact/",
  title: "お問い合わせ",
  description: "ABC PUZZZLEへのお問い合わせ。問題の誤り、ご意見、ご感想などはフォームからお送りください。",
  body: `<article class="doc">
<h1>お問い合わせ</h1>
<p>問題や解説の誤りのご指摘、ご意見・ご感想などは、下のフォームからお送りください。</p>
<form class="cform" id="cform" novalidate>
  <label>お名前・ニックネーム<span class="opt-l">任意</span>
    <input type="text" name="name" maxlength="50" autocomplete="nickname"></label>
  <label>返信先メールアドレス<span class="opt-l">任意・返信が必要な場合のみ</span>
    <input type="email" name="email" maxlength="254" autocomplete="email" inputmode="email"></label>
  <label>問題番号<span class="opt-l">任意</span>
    <select name="qno"><option value="">選択しない</option>${QUESTIONS.map((_, i) => `<option>Q${i + 1}</option>`).join("")}</select></label>
  <label>内容<span class="req-l">必須</span>
    <textarea name="message" rows="7" maxlength="3000" required></textarea></label>
  <div class="hp" aria-hidden="true"><label>ウェブサイト<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <p class="fnote">送信内容の扱いは<a href="../privacy/">プライバシーポリシー</a>のとおりです。住所や電話番号など、返信に必要のない個人情報は書かないでください。</p>
  <div class="center"><button class="btn" type="submit" id="csend">送信する</button></div>
  <p class="cstatus" id="cstatus" role="status"></p>
</form>
<h2>お送りいただく前に</h2>
<ul>
  <li>問題についてのご連絡は、問題番号を選んでいただくと確認が早くなります。</li>
  <li>内容によっては、お返事できない場合や、お時間をいただく場合があります。</li>
</ul>
</article>
<script>
(function () {
  var ENDPOINT = ${JSON.stringify(CONTACT_ENDPOINT)};
  var f = document.getElementById("cform"), st = document.getElementById("cstatus"), btn = document.getElementById("csend");
  var shownAt = Date.now();
  function say(t, ok) { st.textContent = t; st.className = "cstatus " + (ok ? "ok" : "ng"); }
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var d = { name: f.elements["name"].value, email: f.elements["email"].value.trim(), qno: f.elements["qno"].value, message: f.elements["message"].value.trim(), website: f.elements["website"].value, t: shownAt };
    if (!d.message) { say("内容を入力してください。", false); f.elements["message"].focus(); return; }
    if (d.email && !/^[^\\s@<>]+@[^\\s@<>]+\\.[^\\s@<>]+$/.test(d.email)) { say("メールアドレスの形式を確認してください。", false); f.elements["email"].focus(); return; }
    if (!ENDPOINT) { say("現在フォームを準備中です。時間をおいてお試しください。", false); return; }
    btn.disabled = true; say("送信しています…", true);
    fetch(ENDPOINT, { method: "POST", body: JSON.stringify(d) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) {
          f.reset(); say("送信しました。ありがとうございます。", true);
          window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: "contact_submit", has_qno: d.qno ? "yes" : "no" });
        } else {
          say(j && j.reason === "busy" ? "ただいま混み合っています。時間をおいてお試しください。" : "送信できませんでした。入力内容を確認して、もう一度お試しください。", false);
        }
      })
      .catch(function () { say("送信できませんでした。通信環境を確認して、もう一度お試しください。", false); })
      .then(function () { btn.disabled = false; });
  });
})();
</script>`
}));

/* ---------- index.html が読むスクリプトの版 ----------
   中身が変わるとURLも変わるようにし、前回の訪問で残った古いファイルが新しい index.html と混ざるのを防ぐ。
   assets/ の .js を変えたら、公開前に必ずこのファイルを実行する */
const indexFile = path.join(SITE, "index.html");
fs.writeFileSync(indexFile, fs.readFileSync(indexFile, "utf8").replace(/(<script src="(assets\/[\w-]+\.js))(?:\?v=\w+)?"/g, (_, tag, file) =>
  `${tag}?v=${require("crypto").createHash("sha256").update(fs.readFileSync(path.join(SITE, file))).digest("hex").slice(0, 10)}"`));

/* ---------- サイトマップと robots.txt ---------- */
fs.writeFileSync(path.join(SITE, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls].sort().map(u => `  <url><loc>${u}</loc><lastmod>${LASTMOD}</lastmod></url>`).join("\n")}
</urlset>
`);
fs.writeFileSync(path.join(SITE, "robots.txt"), `User-agent: *
Allow: /

Sitemap: ${BASE_URL}sitemap.xml
`);

console.log("built", QUESTIONS.length, "explain pages + index, about, privacy, contact");
