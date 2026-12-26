// 問題データの確認。使い方: node tools/verify-questions.js
// 正解（options[0]）を、規則の計算や総当たりで別に求めて突き合わせる。1つでも合わなければ終了コード1
const path = require("path");
const { QUESTIONS: Q, PLAN, pickQuestions } = require(path.join(__dirname, "../assets/questions.js"));
const { cellSVG } = require(path.join(__dirname, "../assets/figures.js"));
const bad = [];
const ok = (c, m) => { if (!c) bad.push(m); };
const last = (a, k = 1) => a[a.length - k];

/* 数列：その規則が並んでいる数すべてに当てはまることを確かめてから、次の数を求める */
const prime = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; };
const nextPrime = n => { do n++; while (!prime(n)); return n; };
const digits = n => String(n).split("").reduce((s, d) => s + +d, 0);
// [最初に必要な個数, それまでの並び a から次の数を返す関数]
const RULE = {
  1: [1, a => last(a) * 2], 3: [2, a => last(a) + last(a, 2)], 5: [1, a => nextPrime(last(a))],
  6: [1, a => last(a) * 2 - 1], 9: [0, a => (a.length + 1) * (a.length + 2)], 12: [1, a => last(a) * 2 - 1],
  15: [1, a => last(a) * (a.length + 1)], 18: [1, a => a.length % 2 ? last(a) - 3 : last(a) * 2],
  21: [1, a => last(a) - 3], 22: [0, a => (a.length + 1) ** 2], 23: [1, a => last(a) / 2], 24: [1, a => last(a) + 7],
  25: [1, a => last(a) + a.length], 26: [1, a => last(a) * 3], 27: [2, a => last(a, 2) + (a.length % 2 ? -3 : 3)],
  28: [0, a => (a.length + 1) ** 3], 29: [0, a => (a.length + 1) ** 2 + 1], 30: [1, a => last(a) * 3 - 1],
  31: [1, a => last(a) - a.length], 32: [3, a => last(a) + last(a, 2) + last(a, 3)], 33: [2, a => last(a) + last(a, 2)],
  34: [1, a => last(a) / (a.length + 1)], 35: [1, a => last(a) + a.length ** 2], 36: [1, a => last(a) + digits(last(a))],
};

/* 図形：規則を満たす選択肢がちょうど1つで、それが正解であること */
const same = (a, b) => key(a) === key(b);
const latin = f => m => { const base = m.slice(0, 3).map(f); return new Set(base).size === 3 && [0, 1, 2].every(r => same(base, [0, 1, 2].map(c => f(m[3 * r + c]))) && same(base, [0, 1, 2].map(c => f(m[3 * c + r])))); };
const byRow = f => m => [0, 1, 2].every(r => new Set(m.slice(3 * r, 3 * r + 3).map(f)).size === 1) && new Set([0, 3, 6].map(i => f(m[i]))).size === 3;
const byCol = f => m => [0, 1, 2].every(c => new Set([0, 3, 6].map(r => f(m[r + c]))).size === 1) && new Set([0, 1, 2].map(i => f(m[i]))).size === 3;
const rows = f => m => [0, 1, 2].every(r => f(m[3 * r], m[3 * r + 1], m[3 * r + 2]));
const step = (f, k, mod) => rows((a, b, c) => { const d = (x, y) => ((f(y) - f(x)) % mod + mod) % mod; return d(a, b) === k && d(b, c) === k; });
const both = (...fs) => m => fs.every(f => f(m));
const shape = d => d.shape, fill = d => d.fill || "outline", num = d => d.n || 1, out = d => d.nest && d.nest[0], inn = d => d.nest && d.nest[1];
const RING = [0, 1, 2, 5, 8, 7, 6, 3];
const key = a => a.slice().sort().join();
const setOp = f => rows((a, b, c) => key(c.lines) === key(["t", "r", "b", "l", "d1", "d2"].filter(k => f(a.lines.includes(k), b.lines.includes(k)))));
const FIG = {
  2: both(byRow(shape), m => m.every(d => fill(d) === "outline"), byCol(num)), 4: both(byCol(shape), byRow(fill)), 7: step(d => d.rot, 45, 360),
  10: both(latin(shape), latin(fill)), 13: rows((a, b, c) => a.dots + b.dots === c.dots), 17: setOp((a, b) => a !== b),
  37: both(m => m.every(d => d.shape === "circle"), byRow(fill), byCol(num)), 38: both(byRow(out), byCol(inn)),
  39: step(d => d.dots, 1, 99), 40: step(d => d.rot, 90, 360),
  41: both(m => m.every(d => RING.includes(d.cells[0])), step(d => RING.indexOf(d.cells[0]), 2, 8)),
  42: rows((a, b, c) => a.dots - b.dots === c.dots), 43: both(byCol(shape), byRow(fill), latin(num)),
  44: setOp((a, b) => a || b), 45: setOp((a, b) => a && b), 46: rows((a, b, c) => out(c) === a.shape && inn(c) === b.shape),
  47: both(step(d => RING.indexOf(d.cells[0]), 1, 8), step(d => RING.indexOf(d.light[0]), 6, 8)),
  48: both(latin(out), latin(inn), byCol(fill)),
};

/* 論理：条件を満たす場合をすべて調べ、答えが1通りに決まることを確かめる */
const perms = a => a.length ? a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])) : [[]];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const only = a => { const s = [...new Set(a)]; return s.length === 1 ? s[0] : `一意でない(${s})`; };
const P5 = perms(["A", "B", "C", "D", "E"]), P4 = perms(["A", "B", "C", "D"]);
// 3つの性質の有無（8通りの人）が、それぞれ「いる／いない」の全世界で、前提が正しいとき常に成り立つ文を返す
const always = (types, premise, claims) => {
  const worlds = range(1, 2 ** types.length - 1).map(b => types.filter((_, i) => b >> i & 1)).filter(premise);
  return claims.map(c => worlds.every(c));
};
const T3 = range(0, 7).map(b => ({ a: !!(b & 1), b: !!(b & 2), c: !!(b & 4) }));
const balance = n => n <= 1 ? 0 : 1 + Math.min(...range(1, Math.floor(n / 2)).map(k => Math.max(balance(k), balance(n - 2 * k))));
const matches = n => n === 1 ? 0 : Math.floor(n / 2) + matches(Math.ceil(n / 2));
const LOGIC = {
  8: () => only(P4.filter(p => { const i = x => p.indexOf(x); return i("A") < i("B") && i("C") < i("A") && i("D") > i("B"); }).map(p => p[3])),
  11: () => "日月火水木金土"[(3 + 100) % 7] + "曜日",
  14: () => String(only(range(-999, 999).filter(x => 3 * x - 7 === 2 * x + 5))),
  16: () => { const r = always(T3, w => w.every(p => !p.a || p.b) && w.some(p => p.b && p.c), [w => w.some(p => p.a && p.c), w => w.every(p => !p.a || p.c), w => !w.some(p => p.a && p.c)]); return r.some(x => x) ? "?" : "ほかの3つはどれも確実には言えない"; },
  19: () => only(T3.filter(t => t.a === !t.b && t.b === (t.a === t.c)).map(t => t.c ? "正直者" : "嘘つき")),
  20: () => balance(9) + "回",
  49: () => only(P5.filter(p => { const i = x => p.indexOf(x); return i("A") < i("B") && i("C") < i("A") && i("D") > i("B") && i("E") < i("C"); }).map(p => p[2])),
  50: () => only(range(1, 9999).filter(x => x / 2 / 2 === 40)) + "ページ",
  51: () => only(range(0, 100).filter(x => x + 28 + 4 === 3 * (x + 4))) + "歳",
  // a＝雨 b＝中止。日ごとに起こりうる組を「いる人」とみなす
  52: q => { const r = always(T3.filter(t => !t.c), w => w.every(d => !d.a || d.b), [w => w.every(d => d.b || !d.a), w => w.every(d => !d.b || d.a), w => w.every(d => d.a || !d.b), w => w.some(d => d.a && !d.b)]); return key(r.map(String)) === key(["true", "false", "false", "false"]) && r[0] ? q.options[0] : "?"; },
  53: () => only(perms(["犬", "猫", "鳥"]).filter(p => p[0] !== "犬" && p[1] === "鳥").map(p => "ABC"[p.indexOf("犬")])),
  54: () => 40 - (18 + 15 - 6) + "人",
  55: () => range(1, 30).find(n => !range(0, 1).some(r => range(0, 1).some(b => range(0, 1).some(w => r + b + w === n)))) + "枚",
  56: () => only(["A", "B", "C"].filter(x => [x !== "A", x === "A", x !== "C"].filter(t => t).length === 1)),
  57: () => matches(23) + "試合",
  58: () => only(P5.filter(p => { const i = x => p.indexOf(x); return i("C") === 0 && Math.abs(i("E") - i("C")) === 1 && Math.abs(i("A") - i("B")) === 1 && i("D") !== 4; }).map(p => p[2])),
  // a＝画家 b＝早起き c＝朝食を抜く
  59: q => { const r = always(T3, w => w.every(p => (!p.a || p.b) && !(p.b && p.c)), [w => w.every(p => !p.c || !p.a), w => w.every(p => !p.b || p.a), w => w.every(p => p.c || p.a), w => w.every(p => p.a || p.c)]); return r.join() === "true,false,false,false" ? q.options[0] : "?"; },
  60: () => String(only(range(10, 99).filter(x => { const a = Math.floor(x / 10), b = x % 10; return a + b === 9 && 10 * b + a === x + 27; }))),
};

Q.forEach((q, i) => {
  const no = i + 1, id = `Q${no}「${q.title}」`;
  ok(q.no === no, `${id} 番号がずれている`);
  ok(["title", "explain", "tip"].every(k => q[k]) && [1, 2, 3].includes(q.w), `${id} 項目が足りない`);
  ok(!/[上下左右][のから]*[0-9一二三四]つ目?の選択肢|[A-F]の選択肢|(上|下)の[0-9]つ/.test(q.options.join() + q.explain + q.tip), `${id} 選択肢の並び順に頼った文がある`);
  const looks = q.options.map(o => q.matrix ? cellSVG(o) : o);
  ok(new Set(looks).size === looks.length, `${id} 同じ見た目の選択肢がある`);
  if (q.series) {
    const a = q.series.split(", ").slice(0, -1).map(Number), [k, f] = RULE[no] || [];
    if (!f) return ok(false, `${id} 確認用の規則がない`);
    a.forEach((v, j) => j >= k && ok(f(a.slice(0, j)) === v, `${id} ${j + 1}番目が規則に合わない`));
    ok(String(f(a)) === q.options[0], `${id} 計算では ${f(a)}`);
  } else if (q.matrix) {
    if (!FIG[no]) return ok(false, `${id} 確認用の規則がない`);
    const hit = q.options.map((o, j) => FIG[no]([...q.matrix, o]) ? j : -1).filter(j => j >= 0);
    ok(q.matrix.length === 8 && q.options.length === 6 && hit.join() === "0", `${id} 規則に合う選択肢: ${hit}`);
    q.matrix.concat(q.options).forEach(d => ok(!/undefined|NaN/.test(cellSVG(d)), `${id} 図が描けない`));
  } else {
    const r = LOGIC[no] ? LOGIC[no](q) : "確認用の計算がない";
    ok(r === q.options[0], `${id} 計算では ${r}`);
  }
});
const text = q => JSON.stringify([q.series, q.matrix, q.prompt]);
ok(new Set(Q.map(text)).size === Q.length, "同じ問題が重複している");

/* 出題：毎回の内訳・配点が同じで、続けて挑戦しても一巡するまで重ならないこと */
const size = PLAN.reduce((s, p) => s + p.n, 0), rounds = Math.min(...PLAN.map(p => Math.floor(Q.filter(q => q.cat === p.cat && q.w === p.w).length / p.n)));
for (let t = 0; t < 2000; t++) {
  const seen = new Set(), all = [];
  for (let k = 0; k < rounds + 2; k++) {
    const s = pickQuestions(seen);
    ok(s.length === size && new Set(s).size === size, "出題数が違う、または1回の中で重複");
    ok(s.reduce((x, q) => x + q.w, 0) === 40, "配点の合計が40ではない");
    ok(s.every((q, i) => !i || s[i - 1].w <= q.w), "難易度の順になっていない");
    if (k < rounds) all.push(...s);
  }
  ok(new Set(all).size === size * rounds, "一巡する前に同じ問題が出た");
}
if (bad.length) { console.error([...new Set(bad)].join("\n")); process.exit(1); }
console.log(`OK：全${Q.length}問。1回${size}問、${rounds}回まで重複なし`);
