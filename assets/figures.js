/* ABC PUZZZLE 図形の描画（テスト本体と解説ページで共通） */
(function (root) {
  const C = "#3fdcb8";
  const FILL = { outline: "none", light: "rgba(63,220,184,.32)", solid: C };

  function shape(type, cx, cy, s, fill = "outline", rot = 0) {
    const f = FILL[fill], st = `stroke="${C}" stroke-width="3" stroke-linejoin="round"`;
    const h = s / 2;
    switch (type) {
      case "circle":   return `<circle cx="${cx}" cy="${cy}" r="${h}" fill="${f}" ${st}/>`;
      case "square":   return `<rect x="${cx-h}" y="${cy-h}" width="${s}" height="${s}" fill="${f}" ${st}/>`;
      case "triangle": return `<polygon points="${cx},${cy-h} ${cx+h},${cy+h*0.85} ${cx-h},${cy+h*0.85}" fill="${f}" ${st}/>`;
      case "diamond":  return `<polygon points="${cx},${cy-h} ${cx+h},${cy} ${cx},${cy+h} ${cx-h},${cy}" fill="${f}" ${st}/>`;
      case "arrow":
        return `<g transform="rotate(${rot} ${cx} ${cy})" fill="none" stroke="${C}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
        <line x1="${cx}" y1="${cy+h}" x2="${cx}" y2="${cy-h}"/>
        <polyline points="${cx-h*0.55},${cy-h*0.4} ${cx},${cy-h} ${cx+h*0.55},${cy-h*0.4}"/></g>`;
    }
    return "";
  }
  const SHAPE_POS = {
    1: [[50,50]], 2: [[30,50],[70,50]], 3: [[20,50],[50,50],[80,50]],
    4: [[32,32],[68,32],[32,68],[68,68]]
  };
  const DOT_POS = {
    1:[[50,50]], 2:[[32,32],[68,68]], 3:[[28,28],[50,50],[72,72]],
    4:[[32,32],[68,32],[32,68],[68,68]], 5:[[30,30],[70,30],[50,50],[30,70],[70,70]],
    6:[[34,24],[66,24],[34,50],[66,50],[34,76],[66,76]],
    7:[[34,22],[66,22],[18,50],[50,50],[82,50],[34,78],[66,78]]
  };
  const SEG = { t:[22,22,78,22], r:[78,22,78,78], b:[22,78,78,78], l:[22,22,22,78], d1:[22,22,78,78], d2:[78,22,22,78] };

  function cellSVG(d) {
    let g = "";
    if (d.lines) {
      g += `<rect x="22" y="22" width="56" height="56" fill="none" stroke="#252c39" stroke-width="2" stroke-dasharray="3 4"/>`;
      d.lines.forEach(k => { const [a,b,c,e] = SEG[k]; g += `<line x1="${a}" y1="${b}" x2="${c}" y2="${e}" stroke="${C}" stroke-width="6" stroke-linecap="round"/>`; });
    } else if (d.dots) {
      DOT_POS[d.dots].forEach(([x,y]) => g += `<circle cx="${x}" cy="${y}" r="8" fill="${C}"/>`);
    } else if (d.nest) {            // 図形の中に図形 [外側, 内側]
      const [o, i] = d.nest;
      g += shape(o, 50, 50, 68) + shape(i, 50, o === "triangle" ? 62 : i === "triangle" ? 48 : 50, 22, d.fill);
    } else if (d.cells) {           // 3×3の小さなマス。cells＝濃い / light＝薄い
      for (let k = 0; k < 9; k++) {
        const f = d.cells.includes(k) ? C : (d.light || []).includes(k) ? FILL.light : "none";
        g += `<rect x="${17 + 23 * (k % 3)}" y="${17 + 23 * Math.floor(k / 3)}" width="20" height="20" rx="3" fill="${f}" stroke="${f === "none" ? "#3a4456" : C}" stroke-width="2"/>`;
      }
    } else {
      const n = d.n || 1, size = n === 1 ? 46 : n === 4 ? 26 : 22;
      SHAPE_POS[n].forEach(([x,y]) => g += shape(d.shape, x, y, size, d.fill, d.rot));
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${g}</svg>`;
  }

  const api = { cellSVG };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof window !== "undefined" ? window : globalThis);
