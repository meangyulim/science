/* X16-03 부력과 배의 안정: ① 1 L 덩어리(위아래의 압력 차, 넘친 물, 밀도의 비, 되미는 힘, 속을 비운 쇠) ② 앞에서 자른 네모난 배(부력의 중심, 짝힘, 메타센터, 높은 짐, 폭).
   잠긴 모양은 각마다 실제로 셈한다. 갑판은 막혀 있고 짐은 단단히 묶여 있다고 본다. 계산은 X16-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X16_03;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, hypot, exp} = Math, TAU = PI * 2, RAD = PI / 180;
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '247,250,248') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* 되풀이할 때 옅게 나타나기. 단계에 처음 들어왔을 때는 곧바로 보인다 */
  const come = (m, q) => (m.t < 1 ? 1 : min(1, q / .25));
  /* 줄은 위쪽 차례표에 닿기 전의 도르래에 걸린다. 좁은 화면에서는 화면 끝까지 간다 */
  const roof = m => (m.A.y0 > 20 ? m.A.y0 + 3 : -12);
  const pulley = (g, m, x, c = '#5b666d') => { if (m.A.y0 > 20) { pen.box(g, x - 15, roof(m) - 5, 30, 6, 3, c); pen.dot(g, x, roof(m) + 2, 4.5, c); } };
  const rnd = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };

  /* ══ 1. 부력 ══ 길이는 cm. 물체는 한 변 10 cm 인 덩어리 */
  const DEN = '#8a5a14', LIQC = '#3f7f86', SUBC = C.plum, BUO = C.blue, RES = C.orange, REST = C.orangeT, INK = '#2f3b36';
  const LN = ['물', '소금물', '수은', '등유'], LL = s => M.LIQ[s.L], LC = [['#b9def5', '#7ab6e2'], ['#bbe5de', '#72b8b1'], ['#e6eaee', '#929ca7'], ['#f5e7b6', '#e2c883']];
  /* 막대는 밀도의 자릿수를 고르게 나눈다. 유효숫자 두 자리로 읽는다 */
  const D2 = x => +(10 ** x).toPrecision(2), DD = s => D2(s.x), dtx = d => (d >= 1 ? d.toFixed(1) : d.toFixed(2));
  const F1 = s => M.frac(DD(s), LL(s)), B1 = s => M.buoy(DD(s), LL(s)), R1 = s => M.rest(DD(s), LL(s)), nt = v => (v < 10 ? trim(v, 1) : num(v));
  const KIND = [[.36, '코르크', '#dcb98b'], [.8, '나무', '#cf9a5c'], [.96, '얼음', '#dcf0fb'], [1.7, '플라스틱', '#ea9a7c'], [4, '돌', '#a8a298'], [99, '쇠', '#8492a0']], kind = d => KIND.find(k => d < k[0]);
  const geoL = (m, W, H, o = {}) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 12), x1 = w - (small ? 4 : 18), top = A.y0 + (small ? 2 : 4), low = small ? 24 : 44, k = min((h - top - low) / H, (x1 - x0) / W), c = mix(x0, x1, o.c ?? .5), yb = h - low; return {k, x0, x1, top, yb, X: q => c + q * k, Y: q => yb - q * k}; };
  const lab = (g, w, h, m, G) => {
    const {small, A} = m, q = small ? 26 : 52; pen.fade(g, 0, 0, w, G.yb, '#dfeae4', '#f4f8f3'); g.strokeStyle = 'rgba(112,146,132,.16)'; g.lineWidth = 1.4; g.beginPath(); for (let y = G.yb - q; y > 0; y -= q) { g.moveTo(0, y); g.lineTo(w, y); } for (let x = A.x0 + q * .4; x < w; x += q) { g.moveTo(x, 0); g.lineTo(x, G.yb); } g.stroke();
    pen.fade(g, 0, G.yb, w, h - G.yb, '#b7c6bd', '#9fb1a6'); pen.box(g, 0, G.yb, w, small ? 3 : 5, 0, '#d5dfd8');
  };
  const base = (g, m, G, t, x, c = INK) => pen.text(g, t, x, G.yb + (m.small ? 13 : 24), m.small ? 13 : 16, {halo: 0, c, w: 600});
  /* 유리 물통. d 는 액체의 깊이, L 은 액체, inner 는 물에 잠기는 것을 그리는 함수. 액체가 그 앞을 옅게 덮는다 */
  const vat = (g, m, G, l, r, b, H, d, L, inner) => {
    const {X, Y, k} = G, {small, t} = m, a = X(l), W = (r - l) * k, yb = Y(b), ys = Y(b + d), rip = still ? 0 : small ? .5 : 1, n = max(8, round(W / 16)), P = Array.from({length: n + 1}, (_, i) => [a + W * i / n, ys + rip * sin(i * 1.1 + t * 3)]), c = LC[L], body = al => { const s = g.createLinearGradient(0, ys, 0, yb); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]); g.save(); g.globalAlpha *= al; pen.area(g, [...P, [a + W, yb], [a, yb]], s); g.restore(); };
    pen.box(g, a, Y(b + H), W, H * k, 2, 'rgba(255,255,255,.55)'); body(1); if (inner) inner(); body(L === 2 ? .62 : .34); pen.line(g, P, 'rgba(255,255,255,.95)', small ? 1.4 : 2.4);
    g.strokeStyle = '#8aa6ae'; g.lineWidth = small ? 2 : 3.6; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, Y(b + H)); g.lineTo(a, yb); g.lineTo(a + W, yb); g.lineTo(a + W, Y(b + H)); g.stroke();
  };
  /* 덩어리: 밀도에 따라 생김새가 다르다. (x, y) 는 아랫면의 가운데 */
  const block = (g, m, G, x, y, D, o = {}) => {
    const {X, Y, k} = G, s = (o.s || 10) * k, a = X(x) - s / 2, b = Y(y) - s, K = kind(D), q = s / 10, r = D > .8 && D < .96 ? s * .14 : s * .05; pen.box(g, a, b, s, s, r, K[2]); g.save(); g.beginPath(); g.rect(a, b, s, s); g.clip();
    if (D < .36) for (let i = 0; i < 22; i++) pen.dot(g, a + s * rnd(i, 1), b + s * rnd(i, 2), q * (.16 + .2 * rnd(i, 3)), 'rgba(140,95,45,.45)');
    else if (D < .8) { g.strokeStyle = 'rgba(122,76,28,.42)'; g.lineWidth = max(1, q * .22); for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(a + s * .16, b + s * .62, s * .17 * i, s * .12 * i, -.25, 0, 7); g.stroke(); } }
    else if (D < .96) { pen.area(g, [[a + s * .12, b + s * .55], [a + s * .5, b + s * .1], [a + s * .66, b + s * .1], [a + s * .12, b + s * .74]], 'rgba(255,255,255,.75)'); pen.line(g, [[a + s * .5, b + s * .9], [a + s * .64, b + s * .6], [a + s * .88, b + s * .5]], 'rgba(140,190,220,.7)', max(1, q * .2)); }
    else if (D < 1.7) pen.box(g, a + s * .1, b + s * .1, s * .8, s * .18, s * .06, 'rgba(255,255,255,.35)');
    else if (D < 4) for (let i = 0; i < 9; i++) oval(g, a + s * rnd(i, 4), b + s * rnd(i, 5), s * (.05 + .09 * rnd(i, 6)), s * .05, i % 2 ? 'rgba(90,86,78,.35)' : 'rgba(225,221,212,.5)', rnd(i, 7) * 3);
    else { const z = g.createLinearGradient(a, b, a + s, b + s); z.addColorStop(0, 'rgba(255,255,255,.55)'); z.addColorStop(.35, 'rgba(255,255,255,0)'); z.addColorStop(1, 'rgba(30,40,55,.4)'); g.fillStyle = z; g.fillRect(a, b, s, s); }
    g.restore(); g.strokeStyle = 'rgba(45,45,50,.55)'; g.lineWidth = m.small ? 1.2 : 2; g.beginPath(); if (g.roundRect) g.roundRect(a, b, s, s, r); else g.rect(a, b, s, s); g.stroke();
  };
  const wire = (g, m, G, x, y0, y1) => { const {X, Y, k} = G, far = y1 > 50; if (far) pulley(g, m, X(x)); pen.line(g, [[X(x), Y(y0)], [X(x), far ? roof(m) : Y(y1)]], '#5b666d', m.small ? 1.4 : 2.2); pen.dot(g, X(x), Y(y0), k * .55, '#5b666d'); };
  /* 숫자판이 달린 매다는 저울. (x, y) 는 아래 고리 */
  const meter = (g, m, G, x, y, v, o = {}) => { const {X, Y} = G, {small} = m, W = small ? 52 : 86, H = small ? 24 : 38, yy = Y(y) - H; pulley(g, m, X(x)); pen.line(g, [[X(x), yy], [X(x), roof(m)]], '#5b666d', small ? 1.6 : 2.6); pen.box(g, X(x) - W / 2, yy, W, H, small ? 5 : 8, '#3a4a55'); pen.box(g, X(x) - W / 2 + 3, yy + 3, W - 6, H - 6, small ? 3 : 5, '#e7f2e4'); pen.text(g, v, X(x), yy + H / 2 + .5, small ? 14 : 20, {halo: 0, w: 700, c: o.c || REST}); };
  /* 줄에 매달린 덩어리를 놓고, 다 본 뒤 다시 들어 올린다. T = 8 초, 놓은 뒤는 3배 느리게 */
  const DROP0 = -4, cycle = (t, D, L, floor0) => { const A = M.bob(D, L, DROP0, floor0, 4), q = still ? 5.4 : t % 8; if (q < .9) return {d: DROP0, hook: DROP0, on: 1}; if (q < 6.4) { const set = q > 3.4 && q < 6.2 ? 1 : 0; const d = M.at(A, (q - .9) / 2.6); return {d, hook: q < 5.5 ? DROP0 : mix(DROP0, d, ease((q - 5.5) / .8)), on: 0, set}; } const e = M.at(A, 3), d = mix(e, DROP0, ease((q - 6.4) / 1.3)); return {d, hook: d, on: 1}; };
  const pct = f => `${num(f * 100)}%`;
  /* 잠긴 부분을 재는 자 */
  const wet = (g, m, G, x, ys, d, f, side = -1) => { const {X, Y} = G, {small, w} = m, q = X(x) + side * (5 * G.k + (small ? 8 : 16)), e = min(d, 10); if (e < .15 || d > 10.6) return; pen.span(g, q, Y(ys), q, Y(ys - e), SUBC, small ? 2.4 : 3.6, small ? 4 : 6); if (f) pen.chip(g, f, q + side * (small ? 6 : 11), e < 2.5 ? Y(ys) + (small ? 9 : 16) : Y(ys - e / 2), small ? 13 : 16, {al: side < 0 ? 'right' : 'left', c: SUBC, W: w}); };

  /* 예상: 물속의 쇠와 수은 위의 쇠 */
  const iron = (g, w, h, m) => {
    const G = geoL(m, 58, 33), done = m.ui.iron > 1, {small} = m; lab(g, w, h, m, G); const AR = 22, c = done ? cycle(m.t, 7.9, 13.6, 15) : {d: still ? -2 : key(m.t, [[0, -4], [2.6, -1.2], [5.2, -4]]), on: 1}, sub1 = clamp(c.d, 0, 10), y0 = 15, ys = y0 + sub1 * .3;
    vat(g, m, G, -27, -3, 0, 22, 15, 0, () => block(g, m, G, -15, 0, 7.9)); const hk = done ? (c.on ? c.d : c.hook) : c.d, pb = ys - c.d;
    wire(g, m, G, 15, c.on ? pb + 10 : ys - hk + 10.4, 60); vat(g, m, G, 3, 27, 0, 22, ys, 2, () => block(g, m, G, 15, pb, 7.9)); if (done && c.d > 0) wet(g, m, G, 15, ys, c.d, c.set ? '58%' : ''); base(g, m, G, '물', G.X(-15)); base(g, m, G, '수은', G.X(15)); if (done && !small) pen.text(g, '약 3배 느리게 보여 줘요', w - 20, 78, 14, {al: 'right', c: '#4c5965', halo: 0}); veil(g, m.A.x0, h);
  };
  /* 윗면과 아랫면을 누르는 힘. 1 cm 깊어질 때마다 1 N 씩 는다 */
  const faces = (g, w, h, m) => {
    const {small} = m, px = small ? 13 : 16, G = geoL(m, small ? 70 : 62, 39), {X, Y, k} = G; lab(g, w, h, m, G); const u = still ? 12 : key(m.t, [[0, 2], [.9, 2], [3.4, 13], [5.6, 13], [7.6, 2]]), cx = small ? -19 : -14, ys = 35, top = ys - u, bot = top - 10, z = .46, aw = small ? 3.6 : 6.4, A = [cx - 2.8, cx + 2.8];
    vat(g, m, G, cx - 13, cx + 13, 0, 38, ys, 0, () => block(g, m, G, cx, bot, 1)); wire(g, m, G, cx, top, 60);
    for (const x of A) { pen.arrow(g, X(x), Y(top + u * z + .4), X(x), Y(top + .1), SUBC, aw); pen.arrow(g, X(x), Y(bot - (u + 10) * z), X(x), Y(bot - .1), BUO, aw); }
    for (const e of [-1, 1]) for (const j of [2.5, 7.5]) { const f = (u + j) * .2; pen.arrow(g, X(cx + e * (5.2 + f)), Y(top - j), X(cx + e * 5.1), Y(top - j), '#7d97a8', small ? 2 : 3.4); }
    const x = X(cx + 13) + (small ? 8 : 22), W = w - x - (small ? 5 : 22), y = Y(36), H = small ? 96 : 176, la = small ? 36 : 62, q = (W - la - (small ? 48 : 78)) / 23, bh = small ? 17 : 30; card(g, x, y, W, H);
    [['윗면', u, SUBC], ['아랫면', u + 10, BUO]].forEach(([n, v, c], i) => { const yy = y + H * (.27 + i * .46), a = x + la + (small ? 8 : 16); pen.text(g, n, x + (small ? 6 : 16), yy, px, {al: 'left', halo: 0, w: 600, c}); pen.box(g, a, yy - bh / 2, u * q, bh, 2, i ? '#9fc0e2' : SUBC); if (i) { pen.box(g, a + u * q, yy - bh / 2, 10 * q, bh, 2, BUO); if (10 * q > 34) pen.text(g, '10 N', a + (u + 5) * q, yy, px, {halo: 0, c: '#fff', w: 700}); } pen.text(g, `${num(v)} N`, a + v * q + (small ? 4 : 8), yy, px, {al: 'left', halo: 0, c, w: 600}); });
    if (!small) pen.text(g, '대기압은 네 면에 똑같이 더해져서 빼고 그렸어요', x + W / 2, y + H + 22, 14, {c: '#4c5965', halo: 0}); base(g, m, G, '물', X(cx)); veil(g, m.A.x0, h);
  };
  /* 가득 찬 통에 담그면 넘쳐 나온 물 */
  const spill = (g, w, h, m) => {
    const {small, t} = m, px = small ? 13 : 16, G = geoL(m, 56, 48, {c: .53}), {X, Y, k} = G, q = still ? 5 : t % 9, d = q < 8.3 ? key(q, [[0, -3], [1, -3], [4.2, 13], [20, 13]]) : 13, sub = clamp(d, 0, 10) / 10, al = still ? 1 : q > 8.3 ? max(0, 1 - (q - 8.3) / .45) : come(m, q), pour = still ? 0 : d > .1 && d < 10.4 && q < 4.4 ? 1 : 0, cx = -14, ys = 22; lab(g, w, h, m, G);
    /* 물받이 저울과 컵 */
    pen.box(g, X(2), Y(4.6), 19 * k, 4.6 * k, 4, '#3a4a55'); pen.box(g, X(6), Y(4), 11 * k, 3.4 * k, 3, '#e7f2e4'); g.save(); g.globalAlpha = al; pen.text(g, `${nt(10 * sub)} N`, X(11.5), Y(2.3), small ? 14 : 20, {halo: 0, w: 700, c: BUO}); g.restore();
    const lv = 9 * sub * (q > 8.3 ? al : 1); vat(g, m, G, 5, 18, 4.6, 13, max(.05, lv), 0); pen.line(g, [[X(-2.2), Y(ys - .4)], [X(5.6), Y(ys - 2.2)], [X(8), Y(ys - 2.9)]], '#8aa6ae', small ? 4 : 8); if (pour) { pen.line(g, [[X(-2), Y(ys - .1)], [X(5.6), Y(ys - 1.9)], [X(8.2), Y(ys - 2.8)]], '#8fc6ea', small ? 2.4 : 5); pen.line(g, [[X(8.2), Y(ys - 2.8)], [X(9), Y(ys - 4.6)], [X(9.3), Y(4.6 + lv)]], '#8fc6ea', small ? 2.6 : 5); for (let i = 0; i < 4; i++) { const e = (t * 2.3 + i / 4) % 1; pen.dot(g, X(9.3 + (i - 1.5) * 1.1 * e), Y(4.6 + lv + 1.6 * sin(e * PI)), k * .2, '#bfe0f4'); } }
    g.save(); g.globalAlpha = al; const yb = ys - d, draw = () => block(g, m, G, cx, yb, 7.9); draw(); wire(g, m, G, cx, yb + 10, yb + 16); meter(g, m, G, cx, yb + 16, `${num(79 - 10 * sub)} N`); g.restore();
    vat(g, m, G, -26, -2, 0, 23.4, ys, 0, () => { g.save(); g.globalAlpha = al; draw(); g.restore(); });
    if (sub > .98 && al === 1) { pen.chip(g, '10 N 줄었어요', X(cx) + (small ? 32 : 54), Y(yb + 16) - (small ? 12 : 19), px, {al: 'left', c: REST, W: w}); } base(g, m, G, '넘친 물의 무게', X(11.5)); veil(g, m.A.x0, h);
  };
  /* 같은 나무를 네 액체에 놓기 */
  const four = (g, w, h, m) => {
    const {small} = m, G = geoL(m, 70, 29), D = .6; lab(g, w, h, m, G);
    for (let i = 0; i < 4; i++) { const x = -25.8 + i * 17.2, L = [3, 0, 1, 2][i], c = cycle(m.t, D, M.LIQ[L], 13), sub = clamp(c.d, 0, 10), ys = 13 + sub * .32, f = M.frac(D, M.LIQ[L]); wire(g, m, G, x, (c.on ? ys - c.d : ys - c.hook) + (c.on ? 10 : 10.4), 60); vat(g, m, G, x - 7.8, x + 7.8, 0, 19, ys, L, () => block(g, m, G, x, ys - c.d, D)); if (c.set) pen.chip(g, i === 3 ? '약 4%' : pct(f), G.X(x), G.Y(4.2), small ? 13 : 18, {c: SUBC, W: w}); base(g, m, G, LN[L], G.X(x)); }
    if (!small) pen.text(g, '약 3배 느리게 보여 줘요', G.X(17.2), 78, 14, {c: '#4c5965', halo: 0}); veil(g, m.A.x0, h);
  };
  /* 저울 위의 물컵에 손가락 담그기 */
  const finger = (g, w, h, m) => {
    const {small} = m, px = small ? 13 : 16, G = geoL(m, 36, 35.5), {X, Y, k} = G, f = still ? 5 : key(m.t, [[0, -2.5], [.9, -2.5], [2.6, 5], [5.8, 5], [7.2, -2.5], [7.8, -2.5]]), sub = clamp(f, 0, 5), v = sub * 4, cy = 6, ys = cy + 9 + sub * .12; lab(g, w, h, m, G);
    pen.box(g, X(-9), Y(5), 18 * k, 4.4 * k, 8, '#3a4a55'); pen.box(g, X(-10), Y(6), 20 * k, 1.1 * k, 3, '#dfe6e2'); pen.box(g, X(-5), Y(4.3), 10 * k, 3.1 * k, 4, '#e7f2e4'); pen.text(g, `${num(500 + v)} g`, X(0), Y(2.75), small ? 16 : 26, {halo: 0, w: 700, c: REST}); for (const e of [-7, 7]) pen.box(g, X(e) - k * .7, Y(.6), 1.4 * k, .6 * k, 1, '#26323a');
    const tip = ys - f, skin = '#f1c7a4', line = '#d59c72', hand = () => { const z = small ? 1.2 : 2; pen.box(g, X(8.6), Y(tip + 17.1), w + 20 - X(8.6), 6.6 * k, 1.6 * k, '#6c9ac0'); pen.box(g, X(8.6), Y(tip + 17.5), 1.5 * k, 7.4 * k, .7 * k, '#557fa3'); pen.box(g, X(-.4), Y(tip + 17.5), 9.6 * k, 7.6 * k, 2.6 * k, skin); g.strokeStyle = line; g.lineWidth = z; for (let i = 0; i < 3; i++) { pen.box(g, X(2 + i * 2.2), Y(tip + 12.2), 2.1 * k, 4 * k, 1 * k, skin); g.beginPath(); g.moveTo(X(2 + i * 2.2), Y(tip + 11.4)); g.lineTo(X(2 + i * 2.2), Y(tip + 9)); g.stroke(); } pen.box(g, X(-1.1), Y(tip + 14), 2.3 * k, 14 * k, 1.1 * k, skin); g.beginPath(); g.moveTo(X(-1.1), Y(tip + 13)); g.lineTo(X(-1.1), Y(tip + 1.2)); g.moveTo(X(1.2), Y(tip + 9)); g.lineTo(X(1.2), Y(tip + 1.2)); g.stroke(); pen.box(g, X(-.7), Y(tip + 1.9), 1.5 * k, 1.5 * k, .7 * k, '#fbe3d2'); };
    hand(); vat(g, m, G, -5, 5, cy, 13, ys - cy, 0, hand); if (sub > 1.2) { const L = sub / 5 * 4.2, aw = small ? 4.4 : 7.6; pen.arrow(g, X(-2.6), Y(tip), X(-2.6), Y(tip + L), BUO, aw); pen.arrow(g, X(0), Y(tip - .3), X(0), Y(tip - .3 - min(L, tip - cy - .6)), RES, aw); }
    if (sub > 4.9) { pen.chip(g, '물이 손가락을 0.2 N', X(-5) - (small ? 7 : 16), Y(tip + 2.2), px, {al: 'right', c: BUO, W: w}); pen.chip(g, '손가락이 물을 0.2 N', X(5) + (small ? 7 : 16), Y(tip - 1.8), px, {al: 'left', c: REST, W: w}); } veil(g, m.A.x0, h);
  };
  /* 쇳덩이를 배 모양으로 펴기: 자른 넓이 100 cm² 는 그대로 */
  const hull = (g, m, G, x, y, W, H) => { const {X, Y, k} = G, s = W + 2 * H, t = (s - sqrt(max(0, s * s - 800))) / 4, a = X(x - W / 2), b = Y(y + H), P = (W - 2 * t < .5 ? [[0, 0], [W, 0], [W, H], [0, H]] : [[0, 0], [t, 0], [t, H - t], [W - t, H - t], [W - t, 0], [W, 0], [W, H], [0, H]]).map(([p, q]) => [a + p * k, b + q * k]), z = g.createLinearGradient(a, b, a + W * k, b + H * k); z.addColorStop(0, '#a3aebb'); z.addColorStop(.5, '#7d8a98'); z.addColorStop(1, '#5c6875'); pen.area(g, P, z); g.strokeStyle = 'rgba(40,48,60,.6)'; g.lineWidth = m.small ? 1 : 1.8; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.stroke(); };
  const boat = (g, w, h, m) => {
    const {small} = m, px = small ? 13 : 16, G = geoL(m, 64, 48), {X, Y} = G, q = still ? 7 : m.t % 9, EQ = 790 / 44; lab(g, w, h, m, G); const S = M.bob(7.9, 1, -2, 20, 2), u = ease((q - 2.9) / 1.3), W = mix(10, 44, u), H = mix(10, 26, u), al = still ? 1 : q > 8.4 ? max(0, 1 - (q - 8.4) / .5) : come(m, q);
    const d = q < 2.1 ? M.at(S, (q - .4) / 2) : q < 2.9 ? mix(20, -2, ease((q - 2.1) / .8)) : q < 4.5 ? -2 : EQ + (-2 - EQ) * exp(-1.9 * (q - 4.5)) * (cos(2.6 * (q - 4.5)) + .73 * sin(2.6 * (q - 4.5))), ys = 20 + clamp(d, 0, H) * W / 62 * (q > 2.9 ? 1 : 1) * .3, y = ys - d;
    const on = q > 2.05 && q < 4.6, draw = () => { g.save(); g.globalAlpha = al; hull(g, m, G, 0, y, W, H); g.restore(); }; if (on) { g.save(); g.globalAlpha = min(1, (q - 2.05) * 6, (4.6 - q) * 6); pen.line(g, [[X(-W / 2 + .5), Y(y + H)], [X(0), Y(y + H + 6)], [X(W / 2 - .5), Y(y + H)]], '#5b666d', small ? 1.4 : 2.2); pulley(g, m, X(0)); pen.line(g, [[X(0), Y(y + H + 6)], [X(0), roof(m)]], '#5b666d', small ? 1.4 : 2.2); g.restore(); }
    vat(g, m, G, -31, 31, 0, 31, ys, 0, draw); /* 물은 배 안으로 들어오지 않는다 */ if (u > .5) { g.save(); g.globalAlpha = al; const t = 1.1, k = G.k, a = X(-W / 2 + t), b = Y(y + H), W2 = (W - 2 * t) * k, H2 = (H - t) * k; if (y < ys) { pen.box(g, a, max(b, Y(ys) - 2), W2, b + H2 - max(b, Y(ys) - 2), 0, '#eef3ef'); } g.restore(); }
    g.save(); g.globalAlpha = al; const dn = 790 / (W * H), ty = u > .3 ? Y(y + H * .5) : Y(y + 5); pen.chip(g, `평균 밀도 ${dn < 1 ? num(dn, 2) : num(dn, 1)}`, u > .3 ? X(0) : X(W / 2) + (small ? 8 : 16), ty, px + 1, {al: u > .3 ? 'center' : 'left', c: dn < 1 ? BUO : DEN, W: w}); g.restore();
    if (!small) pen.text(g, '앞에서 자른 모습이에요', X(0), G.yb + 24, 14, {halo: 0, c: INK}); veil(g, m.A.x0, h);
  };
  /* 바꿔 보기와 맞추기 */
  const FREE = m => geoL(m, m.small ? 70 : 62, 36), FX = m => (m.small ? -19 : -14), FLD = 20;
  const free = (g, w, h, m) => {
    const {small, s, ui, mem} = m, px = small ? 13 : 16, G = FREE(m), {X, Y} = G, cx = FX(m), D = DD(s), L = LL(s), f = M.frac(D, L), goal = ui.goal, hang = goal && ui.wait !== 0, eq = D > L ? FLD : 10 * f, d = hang ? DROP0 : goal ? (still ? eq : M.at(M.bob(D, L, DROP0, FLD, 6), m.t / 2)) : still && !m.hold ? eq : mem.d ?? eq, ys = FLD + clamp(d, 0, 10) * .35, y = ys - d; lab(g, w, h, m, G);
    if (hang) wire(g, m, G, cx, y + 10, 60); vat(g, m, G, cx - 14, cx + 14, 0, 31, ys, s.L, () => block(g, m, G, cx, y, D)); if (goal) { const yy = Y(y + 7.5), a = X(cx - 5) - (small ? 7 : 13), b = X(cx + 5) + (small ? 7 : 13); pen.line(g, [[a, yy], [b, yy]], C.red, small ? 2.2 : 3.4, [6, 4]); pen.chip(g, '4분의 3', small ? a - 3 : b + 3, yy, px, {al: small ? 'right' : 'left', c: C.red, W: w}); }
    base(g, m, G, LN[s.L], X(cx)); if (!goal) wet(g, m, G, cx, ys, d, abs(d - eq) < .7 ? pct(f) : '');
    /* 무게와 부력의 막대. 무게가 막대의 끝이다 */
    const x = X(cx + 14) + (small ? 8 : 22), W = w - x - (small ? 5 : 22), y0 = Y(31), la = small ? 32 : 58, H = small ? 112 : 196, z = W - la - (small ? 20 : 34), wt = 10 * D, b = 10 * L * clamp(d, 0, 10) / 10, bh = small ? 18 : 32; card(g, x, y0, W, H); pen.text(g, `${kind(D)[1]} 1 L`, x + (small ? 7 : 18), y0 + (small ? 15 : 27), px + 1, {al: 'left', halo: 0, w: 700, c: DEN});
    [['무게', 1, '#6b7782', wt], ['부력', min(1.06, b / wt), BUO, b]].forEach(([n, v, c, N], i) => { const yy = y0 + H * (.43 + i * .32), a = x + la + (small ? 4 : 8); pen.text(g, n, x + (small ? 7 : 18), yy, px, {al: 'left', halo: 0, w: 600, c}); pen.box(g, a, yy - bh / 2, z, bh, 2, '#edf1ef'); pen.box(g, a, yy - bh / 2, max(0, z * v), bh, 2, c); const tx = `${nt(N)} N`, tw = pen.wide(g, tx, px, 600); if (z * v > tw + 12) pen.text(g, tx, a + z * v - 6, yy, px, {al: 'right', halo: 0, w: 600, c: '#fff'}); else pen.text(g, tx, a + z * v + 6, yy, px, {al: 'left', halo: 0, w: 600, c}); });
    if (ui.k) for (const K of block1.knobs(m)) pen.knob(g, K.x, K.y, DEN, 'y', m.hot === K.id || m.hold === K.id, small ? 10 : 13); if (!small) pen.text(g, '출렁임은 약 2배 느리게 보여 줘요', x + W / 2, y0 + H + 22, 14, {c: '#4c5965', halo: 0}); veil(g, m.A.x0, h);
  };
  /* 공기 · 물 · 이름 모를 액체 속의 같은 돌 */
  const three = (g, w, h, m, done) => {
    const {small} = m, px = small ? 13 : 16, G = geoL(m, 62, 44), {X, Y} = G, d = still ? 12 : key(m.t, [[0, -2.5], [.8, -2.5], [2.4, 12], [5.4, 12], [6.8, -2.5]]), sub = clamp(d, 0, 10) / 10, ys = 18; lab(g, w, h, m, G);
    [[-21, null, 0], [0, 1, 10], [21, 0, 8]].forEach(([x, L, b], i) => { const y = ys - (i ? d : -2.5), up = i ? ys + sub * .4 : ys, yy = y + (i ? sub * .4 : 0); wire(g, m, G, x, yy + 10, yy + 15.5); meter(g, m, G, x, yy + 15.5, `${num(27 - b * sub)} N`); if (!i) block(g, m, G, x, yy, 2.7); else vat(g, m, G, x - 8, x + 8, 0, 21, up, i === 1 ? 0 : 3, () => block(g, m, G, x, yy, 2.7)); base(g, m, G, ['공기', '물', '이 액체'][i], X(x)); if (done && i && sub > .98) pen.chip(g, `부력 ${b} N`, X(x), Y(3), px, {c: BUO, W: w}); }); veil(g, m.A.x0, h);
  };
  /* 연못의 배와 돌. 물의 양은 그대로이고 잠긴 만큼 수면이 오른다 */
  const pond = (g, w, h, m, done) => {
    const {small, t} = m, px = small ? 13 : 16, G = geoL(m, 66, 45), {X, Y, k} = G, T = 9, q = still ? 7 : t % T, AREA = 64, V = 22 * AREA - 420; lab(g, w, h, m, G);
    /* 들어 올려 뱃전을 넘긴 뒤(.9~2.4 초) 놓는다. 공중에서도 물속에서도 같은 모형으로 떨어진다 */
    const load = done ? 1 - ease((q - .9) / .8) : 1, al = still ? 1 : done ? (q > 8.5 ? max(0, 1 - (q - 8.5) / .45) : come(m, q)) : 1, draft = (150 + 270 * load) / 30 + (still ? 0 : .35 * sin(t * 1.7)), TOP = 33.8, L0 = (V + 150) / AREA, free = done && q > 2.4;
    const sd = free ? M.at(M.bob(2.7, 1, L0 - TOP, 99, 3), (q - 2.4) / 2.6) : 0, ys = (V + 150 + 270 * load + clamp(sd, 0, 10) * 10) / AREA, by = ys - draft, mv = done ? clamp((q - .9) / 1.5, 0, 1) : 0;
    const sx = mix(-9, 20, ease((mv - .25) / .55)), sy = free ? max(0, ys - sd) : mix(by + 1.4, TOP, ease(mv / .4));
    const ship = () => { const a = X(-24), z = 30 * k, b = Y(by), t2 = Y(by + 17); pen.area(g, [[a, t2], [a + z, t2], [a + z - k * .3, b - 2 * k], [a + z - 2.2 * k, b], [a + 2.2 * k, b], [a + k * .3, b - 2 * k]], '#a5673a'); pen.area(g, [[a + 1.4 * k, t2], [a + z - 1.4 * k, t2], [a + z - 1.6 * k, b - 2.4 * k], [a + z - 2.9 * k, b - 1.4 * k], [a + 2.9 * k, b - 1.4 * k], [a + 1.6 * k, b - 2.4 * k]], '#f0ddc4'); pen.box(g, a - k * .5, t2 - k * .5, z + k, 1.2 * k, 2, '#7f4a25'); };
    const stone = () => block(g, m, G, sx, sy, 2.7);
    vat(g, m, G, -32, 32, 0, 33, ys, 0, () => { g.save(); g.globalAlpha = al; ship(); if (free) stone(); g.restore(); });
    if (by < ys) { const k2 = X(-22.5); g.save(); g.globalAlpha = al; pen.box(g, k2, Y(ys) - 2, 27 * k, Y(by + 1.5) - Y(ys) + 2, 0, '#f0ddc4'); g.restore(); }
    /* 배 안에 있거나 들려 날아가는 돌은 배와 유리보다 앞에 또렷하게 그린다 */ if (!free) { g.save(); g.globalAlpha = al; stone(); g.restore(); }
    pen.line(g, [[X(-32), Y(22)], [X(32), Y(22)]], C.red, small ? 1.6 : 2.4, [7, 5]); { const v = !done || still ? 1 : min(al, q < 2 ? 1 - (q - .8) * 5 : (q - 4.6) * 4); if (v > 0) { g.save(); g.globalAlpha = min(1, v); pen.chip(g, done && q > 2 ? '낮아졌어요' : '처음 물 높이', X(20), Y(22) - (small ? 14 : 24), px, {c: C.red, W: w}); g.restore(); } } veil(g, m.A.x0, h);
  };
  /* 얼음이 녹는 두 컵 */
  const melt = (g, w, h, m, done) => {
    const {small, t} = m, px = small ? 13 : 16, G = geoL(m, 46, 25), {X, Y, k} = G, q = still ? 7 : t % 8.6, u = done ? clamp((q - .8) / 4.6, 0, 1) : 0, al = still ? 1 : done && q > 8.1 ? max(0, 1 - (q - 8.1) / .4) : come(m, q), z = 10 * sqrt(1 - u); lab(g, w, h, m, G);
    [[-11.5, 1, 1.2], [11.5, 0, 1]].forEach(([x, L, r], i) => { const A0 = 14, w0 = 11 * A0, dis = z * z * .92 / r, mel = .92 * (100 - z * z), y0 = (w0 + 92 / r) / A0, ys = (w0 + dis + mel) / A0, n = still ? 0 : t % 4.3, nud = .5 * min(1, n / .3) * exp(-.9 * n) * sin(4.6 * n) * (1 - u), d = z ? dis / z + nud : 0; vat(g, m, G, x - 7, x + 7, 0, 22, ys, L, () => { if (i === 0 && u > .02) { g.save(); g.globalAlpha = .55 * al; pen.box(g, X(x - 7), Y(ys), 14 * k, mel / A0 * k, 0, '#b9def5'); g.restore(); } if (z > .6) { g.save(); g.globalAlpha = al; block(g, m, G, x, ys - d, .92, {s: z}); g.restore(); } }); pen.line(g, [[X(x - 8.4), Y(y0)], [X(x + 8.4), Y(y0)]], C.red, small ? 1.6 : 2.4, [6, 4]); base(g, m, G, LN[L], X(x)); if (u === 1 && al === 1) pen.chip(g, i ? '그대로' : '높아졌어요', X(x), Y(5), px + 1, {c: i ? INK : C.red, W: w}); }); if (done && !small) pen.text(g, '녹는 모습은 빠르게 보여 줘요', w - 20, 78, 14, {al: 'right', c: '#4c5965', halo: 0}); veil(g, m.A.x0, h);
  };

  const block1 = {
    k: '부력', nick: '부력',
    s: {x: -.22, L: 0}, b: {x: -.22, L: 0}, act: 'x', cols: '1.15fr 1fr 1.25fr',
    n: {
      x: {i: 1, at: [0, 0], n: '물체의 밀도', u: 'g/cm³', fmt: x => dtx(D2(x)), min: -1, max: .9, step: .005, x0: -1, c: DEN, tag: (s, b) => { const k = DD(s) / D2(b.x); return abs(k - 1) < .005 ? '' : `${trim(k, k < 1 ? 2 : 1)}배`; }},
      L: {i: 1, at: [0, 1], n: '담그는 액체', opts: LN.slice(0, 3), c: LIQC},
      f: {at: [1, .5], n: '물체가 잠기는 비율', u: '%', c: SUBC, f: s => F1(s) * 100, lo: () => 0, hi: () => 105, e: s => (DD(s) > LL(s) ? '액체보다 무거워 가라앉아요' : `${tint(DEN, dtx(DD(s)))} ÷ ${tint(LIQC, trim(LL(s), 1))}`)},
      B: {at: [2, 0], n: '부력', u: 'N', fmt: nt, c: BUO, f: B1, lo: () => 0, e: s => `밀어낸 ${LN[s.L]} ${trim(F1(s), 2)} L의 무게`},
      R: {at: [2, 1], n: '담갔을 때의 무게', u: 'N', fmt: nt, c: RES, t: REST, f: R1, lo: () => 0, e: s => `무게 ${nt(10 * DD(s))} N − 부력 ${nt(B1(s))} N`},
    },
    l: [['x', 'f', '무거울수록 깊이 잠겨요'], ['L', 'f'], ['f', 'B'], ['f', 'R']],
    enter(m, st) { const q = (st && st.s) || m.s, D = DD(q), L = LL(q); m.mem.own = 0; m.mem.d = D > L ? FLD : 10 * M.frac(D, L); m.mem.v = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.goal) m.ui.wait = 1; },
    tick(m, e) {
      if (!m.ui.free) return; const {s, mem} = m; if (m.tw && !mem.own) return; const D = DD(s), L = LL(s), eq = D > L ? FLD : 10 * M.frac(D, L); if (mem.d === undefined) { mem.d = eq; mem.v = 0; }
      if (m.hold === 'p') { mem.d = mem.h ?? mem.d; mem.v = 0; return; } if (!e) return; const q = {d: mem.d, v: mem.v}; M.step(q, D, L, min(.05, e) / 2, FLD); mem.d = q.d; mem.v = q.v;
      /* 손대지 않을 때는 가끔 톡 건드려 출렁이게 한다 */ if (!mem.own && floor((m.t + 2) / 3) !== floor((m.t + 2 - e) / 3) && D <= L && abs(mem.d - eq) < 1) mem.v += 26;
    },
    knobs(m) { if (!m.ui.k) return []; const G = FREE(m), D = DD(m.s), L = LL(m.s), eq = D > L ? FLD : 10 * M.frac(D, L), d = still && !m.hold ? eq : m.mem.d ?? eq; return [{id: 'p', x: G.X(FX(m)), y: G.Y(FLD + clamp(d, 0, 10) * .35 - d + 5), r: m.small ? 28 : 40}]; },
    pull(m, id, x, y) { const G = FREE(m), c = (G.yb - y) / G.k; m.mem.own = 1; m.mem.h = clamp(FLD + 5 + 1.5 - c, -5, FLD); },
    steps: [
      {
        k: '예상', h: '쇳덩이를 수은에 넣으면<br>어떻게 될까요?', p: '물에서는 바닥까지 가라앉는 쇠예요. 이번에는 방 온도에서도 액체인 금속, 수은에 넣어 볼 거예요.',
        s: {x: .9, L: 2}, b: {x: .9, L: 0}, show: [], lit: [], fix: 1, ui: {iron: 1}, ask: ['바닥까지 가라앉는다', '반쯤 잠긴 채 뜬다', '조금도 잠기지 않는다'],
        a: {h: '반쯤 잠긴 채<br>둥둥 떠요', show: ['f'], lit: ['x', 'L', 'f'], ui: {iron: 2}, p: ['쇠는 무겁지만 수은은 더 무거워요. 7.9 ÷ 13.6이라서 58%만 잠겨요.', '맞아요. 쇠보다 수은이 더 무거워서 58%만 잠기고 떠요.', '뜨는 것은 맞아요. 다만 부력이 무게와 같아질 때까지 58%가 잠겨요.']},
        go: '무엇이 밀어 올릴까요?',
      },
      {
        k: '압력 차', h: '아랫면을 미는 힘이<br>늘 10 N 더 커요', p: '깊을수록 물이 세게 눌러요. 아랫면은 윗면보다 10 cm 더 깊어서 그만큼 세게 밀려 올라가요. 더 깊이 넣어도 두 힘의 차이는 그대로예요. <b>부력 = ρgV</b>',
        s: {x: 0, L: 0}, b: {x: 0, L: 0}, show: ['f', 'B'], lit: ['f', 'B'], fix: 1, ui: {faces: 1},
      },
      {
        k: '밀어낸 물', h: '넘친 물의 무게만큼<br>가벼워져요', p: '쇳덩이가 들어간 자리에서 물 1 L가 밀려났어요. 둘레의 물은 그 자리에 있던 물을 받치던 힘 10 N으로 이제 쇠를 받쳐요.',
        s: {x: .9, L: 0}, b: {x: .9, L: 0}, show: ['f', 'B', 'R'], fix: 1, ui: {spill: 1},
      },
      {
        k: '밀도의 비', h: '액체가 무거울수록<br>조금만 잠겨요', p: '떠 있을 때는 부력과 무게가 같아요. 무거운 액체는 조금만 밀어내도 무게가 채워져요. <b>잠긴 비율 = 물체의 밀도 ÷ 액체의 밀도</b>',
        s: {x: -.22, L: 0}, b: {x: -.22, L: 0}, act: 'L', show: ['f', 'B'], lit: ['x', 'L', 'f'], fix: 1, ui: {four: 1},
      },
      {
        k: '되미는 힘', h: '손가락만 담가도<br>저울이 무거워져요', p: '컵에 닿지 않게 담가도 20 g이 늘어요. 물이 손가락을 밀어 올린 만큼 손가락도 물을 내리누르기 때문이에요.',
        s: {x: 0, L: 0}, b: {x: 0, L: 0}, show: [], lit: [], fix: 1, ui: {finger: 1},
      },
      {
        k: '쇠배', h: '속을 비워 펴면<br>쇳덩이도 떠요', p: '같은 쇠 7.9 kg을 얇게 펴서 배 모양으로 만들었어요. 빈 속까지 합친 평균 밀도가 물보다 작아져서, 제 무게만큼 물을 밀어낼 수 있어요.',
        s: {x: .9, L: 0}, b: {x: .9, L: 0}, show: ['f', 'B', 'R'], lit: ['x', 'f'], fix: 1, ui: {boat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (DD(s) > LL(s) ? `${LN[s.L]}보다 무거워서<br>바닥까지 가라앉아요` : `${LN[s.L]}에서는<br>${F1(s) < .1 ? trim(F1(s) * 100, 1) : num(F1(s) * 100)}% 잠긴 채 떠요`), p: '밀도와 액체를 바꾸고, 덩어리를 눌렀다 놓아 보세요. 떠 있으면 부력이 무게와 같아지는 곳에서 멈춰요. <b>부력 = ρ(액체) × g × V(잠긴)</b>',
        s: {x: -.035, L: 0}, b: {x: -.22, L: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 액체의 밀도는<br>몇 g/cm³일까요?', p: '같은 돌을 매달아 쟀더니 공기 중에서는 27 N, 물속에서는 17 N, 이 액체 속에서는 19 N이에요.',
            s: {x: .43, L: 0}, b: {x: .43, L: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {three: 1}, after: {three: 2}, ask: ['약 0.7', '0.8', '약 0.9'], ok: 1,
            yes: '맞았어요. 0.8 g/cm³예요', yp: '같은 부피를 밀어냈을 때 물은 27 − 17 = 10 N, 이 액체는 27 − 19 = 8 N이에요. 부력은 밀도에 비례하니 8 ÷ 10 = 0.8배예요.',
            why: ['19 ÷ 27로 셈한 값이에요. 액체의 밀도는 줄어든 무게에 비례해요.', '', '17 ÷ 19로 셈한 값이에요. 액체의 밀도는 줄어든 무게에 비례해요.'],
          },
          {
            h: '소금물에서 4분의 3만<br>잠기게 밀도를 맞추세요', p: '소금물의 밀도는 1.2 g/cm³예요. 밀도를 정하고 놓아 보세요. 빨간 선이 수면에 오면 돼요.',
            s: {x: -.22, L: 1}, b: {x: -.22, L: 1}, show: [], lit: ['x'], fix: ['L'], ui: {goal: 1, wait: 1}, btn: '놓아 보기', throw: () => 4, after: {goal: 2},
            ok: ({s}) => abs(DD(s) - .9) < .016, yes: '맞았어요. 약 0.9 g/cm³예요', yp: '잠긴 비율은 두 밀도의 비예요. 0.75 × 1.2 = 0.9이니 물보다 조금 가벼운 물체예요.',
            no: ({s}) => (DD(s) > 1.2 ? '바닥까지 가라앉았어요. 소금물보다 가벼워야 해요.' : `${pct(F1(s))} 잠겼어요. ${DD(s) < .9 ? '더 무거워야 해요.' : '조금 가벼워야 해요.'}`),
          },
          {
            h: '배에 실은 돌을 물에 던지면<br>연못의 물 높이는?', p: '작은 연못에 돌을 실은 배가 떠 있어요. 돌을 물에 던져 가라앉힐 거예요.',
            s: {x: .43, L: 0}, b: {x: .43, L: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {pond: 1}, after: {pond: 2}, then: m => { m.t = 0; }, ask: ['올라간다', '그대로다', '내려간다'], ok: 2,
            yes: '맞았어요. 내려가요', yp: '배에 실린 돌은 제 무게만큼, 곧 제 부피의 2.7배나 되는 물을 밀어내요. 가라앉으면 제 부피만큼만 밀어내니 수면이 낮아져요.',
            why: ['돌이 물에 들어가면서 늘어난 몫만 보았어요. 가벼워진 배는 어떻게 될까요?', '돌이 배에 있을 때와 바닥에 있을 때 밀어내는 물의 양이 같을까요?', ''],
          },
          {
            h: '얼음이 다 녹으면<br>소금물 컵의 물 높이는?', p: '진한 소금물과 맹물에 똑같은 얼음을 띄웠어요. 얼음은 민물로 만들었어요.',
            s: {x: -.035, L: 1}, b: {x: -.035, L: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {melt: 1}, after: {melt: 2}, then: m => { m.t = 0; }, ask: ['올라간다', '그대로다', '내려간다'], ok: 0,
            yes: '맞았어요. 올라가요', yp: '떠 있는 얼음은 제 무게만큼 소금물을 밀어내요. 녹은 물은 소금물보다 가벼워서 같은 무게라도 부피가 더 커요. 맹물 컵은 그대로예요.',
            why: ['', '맹물 컵이라면 맞아요. 녹은 물 1 L와 소금물 1 L는 무게가 같을까요?', '얼음이 녹으면 부피가 주는 것은 맞아요. 물 밖으로 나와 있던 몫도 생각해 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.iron) return iron(g, w, h, m);
      if (ui.faces) return faces(g, w, h, m);
      if (ui.spill) return spill(g, w, h, m);
      if (ui.four) return four(g, w, h, m);
      if (ui.finger) return finger(g, w, h, m);
      if (ui.boat) return boat(g, w, h, m);
      if (ui.three) return three(g, w, h, m, ui.three > 1);
      if (ui.pond) return pond(g, w, h, m, ui.pond > 1);
      if (ui.melt) return melt(g, w, h, m, ui.melt > 1);
      free(g, w, h, m);
    },
  };

  /* ══ 2. 배의 균형 ══ 길이는 m. 앞에서 본 네모난 배. 오른쪽으로 기운 각이 + */
  const HGT = C.orange, HGTT = C.orangeT, WID = '#3d5f93', MET = C.plum, CEN = C.blue, TOR = C.green, ANG = '#47707a';
  const KG = s => M.kg(s.y), GM = s => M.gm(s.b, s.y), TQ = s => M.torque(s.b, s.y, s.th * RAD), FAST = 2.5;
  const geoS = (m, up, dn, W, c = .5) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 2 : 6), x1 = w - (small ? 2 : 10), top = A.y0 + (small ? 2 : 4), z = min((h - top) / (up + dn), (x1 - x0) / W), yw = top + up * z + (h - top - (up + dn) * z) * .55; return {z, x0, x1, top, yw, c: mix(x0, x1, c), X: q => mix(x0, x1, c) + q * z, Y: q => yw - q * z}; };
  const wave = (m, x, a) => (still ? 0 : a * (sin(x * .021 + m.t * 1.5) + .5 * sin(x * .047 - m.t * 2.1)));
  const harbor = (g, w, h, m, G) => {
    const {small, A} = m, yw = G.yw, q = small ? .5 : 1; pen.fade(g, 0, 0, w, yw, '#cfe0ec', '#fdf3e2'); pen.dot(g, w - 120 * q, yw - 118 * q, 24 * q, 'rgba(255,214,140,.75)');
    for (let i = 0; i < 7; i++) { const x = A.x0 + (w - A.x0) * (i + .4) / 7; oval(g, x, yw + 4, 92 * q, (26 + 20 * rnd(i, 1)) * q, 'rgba(158,182,196,.5)'); }
    for (const [u, s] of [[.12, 1], [.9, .8]]) { const x = A.x0 + (w - A.x0) * u, z = 62 * q * s, c = 'rgba(112,134,152,.55)', l = small ? 2 : 3.4; pen.line(g, [[x - z * .18, yw], [x - z * .1, yw - z]], c, l); pen.line(g, [[x + z * .18, yw], [x + z * .1, yw - z]], c, l); pen.line(g, [[x - z * .7, yw - z], [x + z * .5, yw - z]], c, l); pen.line(g, [[x, yw - z * 1.35], [x - z * .7, yw - z]], c, l * .6); pen.line(g, [[x, yw - z * 1.35], [x + z * .5, yw - z]], c, l * .6); pen.line(g, [[x, yw - z * 1.35], [x, yw - z]], c, l); }
    sea(g, w, h, m, G, 1);
  };
  const sea = (g, w, h, m, G, al) => { const P = [], a = m.small ? .9 : 1.7; for (let x = -10; x <= w + 14; x += 14) P.push([x, G.yw + wave(m, x, a)]); g.save(); g.globalAlpha *= al; const s = g.createLinearGradient(0, G.yw, 0, h); s.addColorStop(0, '#8fd0d6'); s.addColorStop(1, '#3f8c9e'); pen.area(g, [...P, [w + 14, h + 9], [-10, h + 9]], s); g.restore(); if (al < 1) pen.line(g, P, 'rgba(255,255,255,.9)', m.small ? 1.4 : 2.4); };
  /* 배의 자리. f(x, y)는 배에 붙은 점(m)을 화면으로 옮긴다. 무게중심의 가로 자리는 그대로이다 */
  const pose = (G, b, y, th, ox = 0) => { const s = sin(th), c = cos(th), k = M.kg(y), q = M.sub(b, th), f = (x, v) => [G.X(ox + x * c + (v - k) * s), G.Y(-x * s + v * c - q.lv)]; return {f, s, c, k, q, b, y, th, G: f(0, k), B: f(...q.B), M: f(0, M.km(b)), gz: q.B[0] * c + (q.B[1] - k) * s}; };
  const ship = (g, m, G, S, o = {}) => {
    const {f, b, y} = S, {small} = m, z = G.z, P = L => L.map(p => f(...p)), ln = (L, c, w) => pen.line(g, P(L), c, w), H = M.HULL;
    pen.area(g, P([[-b / 2, 0], [b / 2, 0], [b / 2, H], [-b / 2, H]]), '#f6f1e6'); { const Q = P(S.q.poly), xs = Q.map(p => p[0]), ys = Q.map(p => p[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), d = small ? 7 : 12; pen.area(g, Q, 'rgba(116,178,216,.36)'); g.save(); g.beginPath(); Q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); g.strokeStyle = 'rgba(52,112,170,.42)'; g.lineWidth = small ? 1 : 1.5; g.beginPath(); for (let x = x0 - (y1 - y0); x < x1; x += d) { g.moveTo(x, y1); g.lineTo(x + y1 - y0, y0); } g.stroke(); g.restore(); }
    pen.area(g, P([[-b / 2, 0], [b / 2, 0], [b / 2, .55], [-b / 2, .55]]), '#4d5f78'); for (const e of [-1, 1]) pen.area(g, P([[e * b / 2, 0], [e * (b / 2 - .22), 0], [e * (b / 2 - .22), H], [e * b / 2, H]]), '#4d5f78');
    /* 짐과 받침대 */
    const a = 1.15, r = '#9aa6b4', lo = .55, hi = y - 1, wd = max(1.2, z * .07); if (hi > lo + .1) { for (const e of [-1, 1]) ln([[e * a, lo], [e * a, hi]], r, wd * 1.3); const n = max(1, round((hi - lo) / 1.6)); for (let i = 0; i < n; i++) { const p = mix(lo, hi, i / n), q = mix(lo, hi, (i + 1) / n); ln([[-a, p], [a, q]], r, wd); ln([[a, p], [-a, q]], r, wd); ln([[-a, q], [a, q]], r, wd); } }
    const dk = [[-b / 2 - .12, H - .22], [b / 2 + .12, H - .22], [b / 2 + .12, H], [-b / 2 - .12, H]]; pen.area(g, P(dk), '#32435c'); pen.area(g, P([[-1.5, y - 1], [1.5, y - 1], [1.5, y + 1], [-1.5, y + 1]]), '#dd8a3c'); for (let i = -3; i <= 3; i++) ln([[i * .42, y - .82], [i * .42, y + .82]], 'rgba(150,80,20,.45)', max(1, z * .05)); for (const [p, q] of [[[-1.5, y - 1], [1.5, y - 1]], [[1.5, y - 1], [1.5, y + 1]], [[1.5, y + 1], [-1.5, y + 1]], [[-1.5, y + 1], [-1.5, y - 1]]]) ln([p, q], '#a65f1d', max(1.4, z * .07));
  };
  /* 점과 이름 */
  const spot = (g, m, p, t, c, dx, dy = 0) => { const {small} = m; pen.dot(g, p[0], p[1], small ? 5.4 : 9, '#fff'); pen.dot(g, p[0], p[1], small ? 4 : 6.8, c); pen.text(g, t, p[0] + dx * (small ? 11 : 19), p[1] + dy * (small ? 11 : 19), small ? 14 : 19, {w: 700, c, halo: small ? 4 : 5}); };
  const push = (g, m, G, S, o = {}) => { const {small} = m, z = G.z, L = (o.L || 1.5) * z, w = small ? 4.6 : 8; pen.arrow(g, S.G[0], S.G[1], S.G[0], S.G[1] + L, HGT, w); pen.arrow(g, S.B[0], S.B[1], S.B[0], S.B[1] - L, CEN, w); };
  const note = (g, m, t) => { if (!m.small && t) pen.text(g, t, m.w - 20, m.A.y0 > 20 ? 78 : 18, 14, {al: 'right', c: '#4c5965', halo: 0}); };
  const rock = (m, b, y, a) => (still ? 0 : a * sin(m.t * min(1.6, sqrt(max(.2, 10 * M.gm(b, y) / M.gyr(b, y))))));
  const LOOK = m => geoS(m, 4.7, 3, 12.5);

  /* 예상: 밧줄로 기울인 배를 놓는다 */
  const ropeShip = (g, w, h, m) => {
    const G = LOOK(m), {small} = m, done = m.ui.rope > 1, b = 8, y = 3, T = 8.4, q = m.t % T, th = (still ? (done ? 0 : 14) : done ? (q < 1 ? 14 : q < 7.2 ? M.tilt(M.roll(b, y, 14 * RAD), q - 1) / RAD : mix(M.tilt(M.roll(b, y, 14 * RAD), 6.2) / RAD, 14, ease((q - 7.2) / 1.1))) : key(m.t, [[0, 3], [2.4, 14], [4, 14], [6.4, 3]])) * RAD; harbor(g, w, h, m, G); const S = pose(G, b, y, th), on = !done || (!still && (q < 1 || q > 7.2));
    ship(g, m, G, S); if (on) { const p = S.f(b / 2, 4), e = [w + 20, p[1] - (small ? 4 : 10)]; pen.line(g, [p, e], '#8a6a3c', small ? 2 : 3.6); pen.dot(g, p[0], p[1], small ? 3 : 5, '#5f4826'); } sea(g, w, h, m, G, .28); spot(g, m, S.G, 'G', HGTT, 1); spot(g, m, S.B, 'B', CEN, 1); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 기울 때 잠긴 모양과 부력의 중심 */
  const shift = (g, w, h, m) => {
    const G = LOOK(m), {small} = m, b = 8, y = 3, th = (still ? 18 : key(m.t, [[0, 0], [.8, 0], [3, 18], [4.6, 18], [7.2, 0]])) * RAD; harbor(g, w, h, m, G); const S = pose(G, b, y, th), K = []; for (let i = 0; i <= 10; i++) K.push(S.f(...M.sub(b, th * i / 10).B)); ship(g, m, G, S); sea(g, w, h, m, G, .28);
    if (th > .01) { pen.line(g, K, CEN, small ? 2 : 3.2, [4, 4]); pen.dot(g, ...S.f(0, M.draft(b) / 2), small ? 3.6 : 6, 'rgba(255,255,255,.9)'); pen.dot(g, ...S.f(0, M.draft(b) / 2), small ? 2.6 : 4.4, 'rgba(38,98,190,.55)'); } spot(g, m, S.G, 'G', HGTT, -1); spot(g, m, S.B, 'B', CEN, .2, 1.1); if (th > 12 * RAD) { pen.chip(g, '더 잠겨요', S.f(b / 2, 0)[0], h - (small ? 14 : 24), small ? 13 : 16, {c: CEN, W: w}); pen.chip(g, '덜 잠겨요', S.f(-b / 2, 0)[0], h - (small ? 14 : 24), small ? 13 : 16, {c: '#5b6b77', W: w}); } veil(g, m.A.x0, h, '248,249,250');
  };
  /* 어긋난 두 힘 */
  const pairUp = (g, w, h, m) => {
    const G = LOOK(m), {small} = m, px = small ? 13 : 16, b = 8, y = 3, T = 8.4, q = m.t % T, A = M.roll(b, y, 18 * RAD), th = still ? 18 * RAD : q < 2.6 ? 18 * RAD : q < 7.2 ? M.tilt(A, q - 2.6) : mix(M.tilt(A, 4.6), 18 * RAD, ease((q - 7.2) / 1)); harbor(g, w, h, m, G); const S = pose(G, b, y, th); ship(g, m, G, S); sea(g, w, h, m, G, .28);
    const yy = G.Y(-2.55), d = S.B[0] - S.G[0]; pen.line(g, [[S.G[0], S.G[1]], [S.G[0], yy + 4]], HGT, 1.6, [5, 4]); pen.line(g, [[S.B[0], S.B[1]], [S.B[0], yy + 4]], CEN, 1.6, [5, 4]); push(g, m, G, S); if (abs(d) > (small ? 7 : 12)) { pen.span(g, S.G[0], yy, S.B[0], yy, TOR, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, `${num(abs(d) / G.z, 1)} m`, min(S.G[0], S.B[0]) - (small ? 8 : 16), yy - (small ? 2 : 4), px, {al: 'right', c: TOR, W: w}); }
    /* 되돌리는 쪽을 가리키는 굽은 화살표 */ if (abs(S.gz) > .18) { const e = S.gz > 0 ? -1 : 1, R = 3.9 * G.z, c = S.G, a0 = -PI / 2 - e * .42, a1 = -PI / 2 + e * .42, P = Array.from({length: 15}, (_, i) => { const a = mix(a0, a1, i / 14); return [c[0] + R * cos(a), c[1] + R * sin(a)]; }); pen.line(g, P, TOR, small ? 3.4 : 6); const p = P[14], a = a1 + e * PI / 2, k = small ? 11 : 19; pen.arrow(g, p[0] - cos(a) * 4, p[1] - sin(a) * 4, p[0] + cos(a) * k, p[1] + sin(a) * k, TOR, small ? 3.6 : 6.2); }
    spot(g, m, S.G, 'G', HGTT, -1); spot(g, m, S.B, 'B', CEN, 1); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 부력의 선들이 만나는 점 */
  const meta = (g, w, h, m) => {
    const G = LOOK(m), {small} = m, px = small ? 13 : 16, b = 8, y = 3, q = still ? 6.5 : m.t % 8.6, th = (still ? 0 : key(q, [[0, 0], [.6, 0], [3.4, 13], [4.2, 13], [5.6, 0], [8.6, 0]])) * RAD, al = still ? 1 : q > 8 ? (8.6 - q) / .6 : 1; harbor(g, w, h, m, G); const S = pose(G, b, y, th); ship(g, m, G, S); sea(g, w, h, m, G, .28);
    const ray = (a, c, wd, dash) => { const B = M.sub(b, a).B, L = 4.35 - a * 1.1; pen.line(g, [S.f(...B), S.f(B[0] - sin(a) * L, B[1] + cos(a) * L)], c, wd, dash); pen.dot(g, ...S.f(...B), small ? 2.6 : 4.4, c); };
    [0, 4, 8, 12].forEach((a, i) => { const on = still ? 1 : clamp((q - (a ? [0, 1.45, 2.1, 2.9][i] : .2)) * 4, 0, 1) * al; if (on > 0) { g.save(); g.globalAlpha = on * .8; ray(a * RAD, '#5c93cf', small ? 1.5 : 2.4, a ? [6, 4] : null); g.restore(); } }); if (th > .01) { g.save(); g.globalAlpha = al; ray(th, CEN, small ? 2.4 : 4); g.restore(); }
    spot(g, m, S.G, 'G', HGTT, -1); if (q > 2.3 || still) { g.save(); g.globalAlpha = still ? 1 : min(al, (q - 2.3) * 3); spot(g, m, S.M, 'M', MET, 1, -.3); if (q > 5.6) { const a = S.f(-2.3, M.km(b)), c = S.f(-2.3, S.k); pen.span(g, a[0], a[1], c[0], c[1], MET, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, `${num(M.gm(b, y), 1)} m`, a[0] - (small ? 7 : 13), G.Y(1.9), px, {al: 'right', c: MET, W: w}); } g.restore(); } if (q < 5.6 && !still) spot(g, m, S.B, 'B', CEN, 1, .5); veil(g, m.A.x0, h, '248,249,250');
  };
  const WIDE = m => geoS(m, 7.9, 5.4, 15);
  /* 짐이 올라간 배가 톡 밀려 뒤집힌다 */
  const high = (g, w, h, m) => {
    const G = WIDE(m), {small} = m, px = small ? 13 : 16, b = 6, q = still ? 5 : m.t % 9.2, y = mix(3, 7, ease((q - .6) / 2)), A = M.roll(b, 7, 3 * RAD, 24, .1), t0 = 3.4, th = still ? 24 * RAD : q < 3 ? 0 : q < t0 ? 3 * RAD * ease((q - 3) / .4) : M.tilt(A, (q - t0) * FAST), al = still ? 1 : q > 8.6 ? max(0, 1 - (q - 8.6) / .55) : come(m, q); harbor(g, w, h, m, G); g.save(); g.globalAlpha = al; const S = pose(G, b, y, th); ship(g, m, G, S); if (q < 2.9 && !still) { const p = S.f(0, y + 1); pulley(g, m, p[0]); pen.line(g, [p, [p[0], roof(m)]], '#5b666d', small ? 1.6 : 2.6); pen.line(g, [S.f(-1.4, y + 1), [p[0], p[1] - G.z * .9], S.f(1.4, y + 1)], '#5b666d', small ? 1.4 : 2.2); } g.restore(); sea(g, w, h, m, G, .28); g.save(); g.globalAlpha = al;
    if (q > 3 && !still && q < 4) pen.arrow(g, S.f(-b / 2, 3.4)[0] - G.z * 2, S.f(-b / 2, 3.4)[1], S.f(-b / 2, 3.4)[0] - G.z * .2, S.f(-b / 2, 3.4)[1], '#6b7782', small ? 4 : 7); if (th < 50 * RAD) { if (q > 3) push(g, m, G, S, {L: 1.9}); spot(g, m, S.G, 'G', HGTT, -1); spot(g, m, S.M, 'M', MET, 1); } if (th > 1.9) pen.chip(g, '뒤집혔어요', G.X(0), G.Y(3.4), px + 2, {c: C.red, W: w}); g.restore(); note(g, m, `흔들림은 약 ${FAST}배 빠르게 보여 줘요`); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 같은 짐을 실은 좁은 배와 넓은 배 */
  const width = (g, w, h, m) => {
    const {small} = m, px = small ? 13 : 16, G = geoS(m, 6.5, 5.6, 21.5), y = 5, q = still ? 2.6 : m.t % 8.8, al = still ? 1 : q > 8.2 ? max(0, 1 - (q - 8.2) / .5) : come(m, q); harbor(g, w, h, m, G); const L = [[5, -5.2], [8, 5]].map(([b, x]) => { const A = M.roll(b, y, 5 * RAD, 24, .1), th = q < 1 ? 0 : q < 1.5 ? 5 * RAD * ease((q - 1) / .5) : M.tilt(A, (q - 1.5) * FAST); return {S: pose(G, b, y, th, x), b, x, th}; }); g.save(); g.globalAlpha = al; for (const {S} of L) ship(g, m, G, S); g.restore(); sea(g, w, h, m, G, .28); g.save(); g.globalAlpha = al;
    for (const {S, b, x, th} of L) { if (q > .9 && q < 1.9 && !still) { const p = S.f(-b / 2, 3.3); pen.arrow(g, p[0] - G.z * 1.7, p[1], p[0] - G.z * .15, p[1], '#6b7782', small ? 4 : 7); } if (abs(th) < 50 * RAD) { spot(g, m, S.G, 'G', HGTT, -1); spot(g, m, S.M, 'M', MET, 1); } pen.chip(g, `폭 ${b} m`, G.X(x), h - (small ? 13 : 22), px, {c: WID, W: w}); if (th > 1.9) pen.chip(g, '뒤집혔어요', G.X(x), G.Y(3.2), px, {c: C.red, W: w}); } g.restore(); note(g, m, `흔들림은 약 ${FAST}배 빠르게 보여 줘요`); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 바꿔 보기: 기운 채 놓은 배와 되세우는 거리의 곡선 */
  const SEA = m => (m.small ? geoS(m, 7.7, 4.6, 24, .27) : geoS(m, 7.7, 4.6, 20, .3));
  const sway = m => { const {s, mem} = m, a = (s.th || .4) * RAD; if (still || m.hold) return {th: s.th * RAD, al: 1, q: 0}; const q = (m.t - (mem.t0 || 0)) % 9; return {th: q < 1.5 ? s.th * RAD : M.tilt(M.roll(s.b, s.y, a, 20), (q - 1.5) * FAST), al: q > 8.5 ? max(0, 1 - (q - 8.5) / .45) : mem.own && q === m.t - mem.t0 ? 1 : come(m, q), q}; };
  const play = (g, w, h, m) => {
    const {small, s, ui} = m, px = small ? 13 : 16, G = SEA(m), W = sway(m), S = pose(G, s.b, s.y, W.th); harbor(g, w, h, m, G); g.save(); g.globalAlpha = W.al; ship(g, m, G, S); g.restore(); sea(g, w, h, m, G, .28); g.save(); g.globalAlpha = W.al; if (abs(W.th) < 60 * RAD) { push(g, m, G, S, {L: 1.8}); const hi = abs(GM(s)) < .9 ? .55 : 0; spot(g, m, S.B, 'B', CEN, 1, .4); spot(g, m, S.G, 'G', HGTT, -1, hi * (GM(s) > 0 ? 1 : -1)); spot(g, m, S.M, 'M', MET, 1, -hi * (GM(s) > 0 ? 1 : -1)); } g.restore();
    /* 곡선 */
    const x = mix(G.x0, G.x1, small ? .55 : .6), y = small ? 6 : 96, X1 = w - (small ? 5 : 20), H = small ? 142 : 246, a0 = x + (small ? 12 : 22), a1 = X1 - (small ? 12 : 22), yt = y + (small ? 46 : 74), yb = y + H - (small ? 24 : 36), fx = d => mix(a0, a1, d / 60), N = 48, E = Array.from({length: N + 1}, (_, i) => M.quick(s.b, s.y, 60 * i / N * RAD)), lim = max(.45, ...E.map(abs)) * 1.12, lo = min(0, ...E) < -.02 || GM(s) < 0 ? -lim : -.12 * lim, fy = v => mix(yb, yt, (v - lo) / (lim - lo)); card(g, x, y, X1 - x, H);
    pen.text(g, small ? '두 힘의 간격' : '두 힘의 간격 (되세우면 +)', a0 - (small ? 4 : 6), y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 700, c: TOR}); pen.line(g, [[a0, fy(0)], [a1, fy(0)]], '#8b97a2', 1.6); pen.line(g, [[a0, yt], [a0, yb]], '#8b97a2', 1.6); for (const d of [20, 40, 60]) { pen.line(g, [[fx(d), fy(0) - 3], [fx(d), fy(0) + 3]], '#8b97a2', 1.4); if (!small || d !== 20) pen.text(g, `${d}°`, fx(d) - (d === 60 ? (small ? 8 : 4) : 0), yb + (small ? 12 : 17), px - (small ? 0 : 2), {halo: 0, c: C.soft}); }
    g.save(); g.beginPath(); g.rect(a0, yt, a1 - a0, yb - yt); g.clip(); pen.line(g, E.map((_, i) => [fx(60 * i / N), fy(GM(s) * sin(60 * i / N * RAD))]), '#8b97a2', small ? 1.8 : 2.6, [6, 5]); pen.line(g, E.map((v, i) => [fx(60 * i / N), fy(v)]), TOR, small ? 2.8 : 4.4); g.restore();
    const ly = y + (small ? 31 : 49); pen.line(g, [[a0 - 4, ly], [a0 + (small ? 12 : 20), ly]], TOR, small ? 2.8 : 4); pen.text(g, '정확한 셈', a0 + (small ? 16 : 27), ly, px - (small ? 0 : 1), {al: 'left', halo: 0, c: TOR}); { const q = a0 + (small ? 78 : 112); pen.line(g, [[q, ly], [q + (small ? 14 : 24), ly]], '#8b97a2', small ? 1.8 : 2.6, [5, 4]); pen.text(g, small ? '근사' : 'GM sinθ', q + (small ? 18 : 31), ly, px - (small ? 0 : 1), {al: 'left', halo: 0, c: C.soft}); }
    const ad = abs(W.th) / RAD; if (ad <= 60) { const p = [fx(ad), fy(M.quick(s.b, s.y, abs(W.th)))]; g.save(); g.globalAlpha = W.al; pen.dot(g, ...p, small ? 5.4 : 9, '#fff'); pen.dot(g, ...p, small ? 4 : 6.8, TOR); g.restore(); } else pen.chip(g, '뒤집혔어요', G.X(0), G.Y(4.2), px + 1, {c: C.red, W: w}); if (!small) pen.text(g, `흔들림은 약 ${FAST}배 빠르게 보여 줘요`, (x + X1) / 2, y + H + 20, 14, {c: '#3f4d58', halo: 0});
    if (ui.k) for (const K of balance.knobs(m)) pen.knob(g, K.x, K.y, K.id === 'y' ? HGT : ANG, K.id === 'y' ? 'y' : 'x', m.hot === K.id || m.hold === K.id, small ? 10 : 13); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 치수를 적은 배: M 은 얼마나 높을까 */
  const sizes = (g, w, h, m, done) => {
    const G = geoS(m, 4, 3.3, 13), {small} = m, px = small ? 13 : 16, b = 6, y = 3; harbor(g, w, h, m, G); const S = pose(G, b, y, rock(m, b, y, 2.2 * RAD)); ship(g, m, G, S); sea(g, w, h, m, G, .28); const e = b / 2 + .55; pen.span(g, G.X(-b / 2), G.Y(3.1), G.X(b / 2), G.Y(3.1), WID, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, '폭 6 m', G.X(0), G.Y(3.1) - (small ? 14 : 24), px, {c: WID, W: w}); pen.span(g, G.X(e), G.Y(0), G.X(e), G.Y(-2), LIQC, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, small ? '깊이 2 m' : '잠긴 깊이 2 m', G.X(e) + (small ? 7 : 13), G.Y(-1), px, {al: 'left', c: LIQC, W: w}); pen.span(g, G.X(-e), G.Y(0), G.X(-e), G.Y(-2), HGT, small ? 2.4 : 3.6, small ? 4 : 6); pen.chip(g, 'G 높이 2 m', G.X(-e) - (small ? 7 : 13), G.Y(-1), px, {al: 'right', c: HGTT, W: w}); spot(g, m, S.B, 'B', CEN, 1, .3); spot(g, m, S.G, 'G', HGTT, -1, .2);
    if (done) { spot(g, m, S.M, 'M', MET, -1, -.5); pen.chip(g, '0.5 m', S.M[0] + (small ? 11 : 20), (S.M[1] + S.G[1]) / 2, px, {al: 'left', c: MET, W: w}); } veil(g, m.A.x0, h, '248,249,250');
  };
  /* 폭 5 m 인 배에 실을 수 있는 가장 높은 짐 */
  const limit = (g, w, h, m) => {
    const G = WIDE(m), {small, s, ui} = m, px = small ? 13 : 16, a = 12 * RAD, held = ui.wait !== 0 && ui.goal < 2, A = M.roll(s.b, s.y, a, 40), t = m.t, th = held ? a + (still ? 0 : .9 * RAD * sin(t * 1.7)) : still ? A[A.length - 1] : M.tilt(A, max(0, t - .3) * 3), S = pose(G, s.b, s.y, th); harbor(g, w, h, m, G); ship(g, m, G, S); if (held || t < .3) { const p = S.f(s.b / 2, 4); pen.line(g, [p, [w + 20, p[1] - 6]], '#8a6a3c', small ? 2 : 3.6); pen.dot(g, ...p, small ? 3 : 5, '#5f4826'); } sea(g, w, h, m, G, .28); if (abs(th) < 1.2) { spot(g, m, S.G, 'G', HGTT, -1); if (ui.goal > 1) spot(g, m, S.M, 'M', MET, 1, -.4); } if (abs(th) > 1.9) pen.chip(g, '뒤집혔어요', G.X(0), G.Y(3.4), px + 2, {c: C.red, W: w}); if (ui.k && held) for (const K of balance.knobs(m)) pen.knob(g, K.x, K.y, HGT, 'y', m.hot === K.id || m.hold === K.id, small ? 10 : 13); note(g, m, '흔들림은 약 3배 빠르게 보여 줘요'); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 고른 통나무 */
  const log = (g, w, h, m, done) => {
    const G = geoS(m, 2.1, 1.7, 6.4), {small, t} = m, px = small ? 13 : 16, R = 1.2, q = still ? 5 : t % 7.6, th = done ? (still ? PI / 2 : PI / 2 * ease((q - .6) / 1.8) + .02 * sin(t * 2)) : (still ? .5 : .5 + .5 * sin(t * 1.3 - 1.57)), c = [G.X(0), G.Y(.03)], r = R * G.z; harbor(g, w, h, m, G); pen.dot(g, ...c, r, '#8d5a2c'); pen.dot(g, ...c, r * .93, '#e3b981'); for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(c[0], c[1], r * .155 * i, r * .15 * i, 0, 0, 7); g.strokeStyle = 'rgba(150,95,45,.6)'; g.lineWidth = small ? 1.3 : 2.2; g.stroke(); } const e = [c[0] + r * .96 * sin(th), c[1] - r * .96 * cos(th)]; pen.line(g, [c, e], C.red, small ? 3 : 5); pen.dot(g, ...e, small ? 5 : 8, C.red); sea(g, w, h, m, G, .3);
    /* 돌리는 손 대신 갈고리 */ if (!done || (q > .3 && q < 2.6 && !still)) { const p = [c[0] + r * 1.04 * sin(th), c[1] - r * 1.04 * cos(th)], d = [cos(th), sin(th)], k = small ? 26 : 46; pen.arrow(g, p[0] + sin(th) * 6 - d[0] * k, p[1] - cos(th) * 6 - d[1] * k, p[0] + sin(th) * 6 + 2, p[1] - cos(th) * 6, '#6b7782', small ? 4 : 7); }
    if (done) { const B = [c[0], G.Y(-4 * R / 3 / PI)], L = .62 * G.z, aw = small ? 4.4 : 7.6; pen.arrow(g, c[0] - (small ? 5 : 9), c[1], c[0] - (small ? 5 : 9), c[1] + L, HGT, aw); pen.arrow(g, c[0] + (small ? 5 : 9), B[1], c[0] + (small ? 5 : 9), B[1] - L, CEN, aw); spot(g, m, c, 'G = M', MET, -2.2, -.7); } else spot(g, m, c, 'G', HGTT, -1, -.4); if (done && q > 3 && !still) pen.chip(g, '그대로 있어요', G.X(0), G.Y(1.65), px, {c: C.red, W: w}); veil(g, m.A.x0, h, '248,249,250');
  };
  /* 바닥에 무거운 쇠를 단 요트 */
  const yacht = (g, w, h, m, done) => {
    const G = geoS(m, 7.6, 3.7, 17), {small, t} = m, px = small ? 13 : 16, z = G.z, A = M.pend(2.2, 86 * RAD, 20, .42), q = still ? 2.1 : t % 9, th = done ? (still ? 30 * RAD : q < 1.6 ? mix(0, 86, ease(q / 1.3)) * RAD : M.tilt(A, (q - 1.6) * 1.3)) : (still ? 30 : 24 + 9 * sin(t * .9) + 3 * sin(t * 2.3)) * RAD, s = sin(th), c = cos(th), O = [0, .35], f = (x, y) => [G.X(O[0] + x * c + y * s), G.Y(O[1] - x * s + y * c)]; harbor(g, w, h, m, G); const R = 1.35;
    /* 바람 */ if (!still) for (let i = 0; i < 5; i++) { const u = (t * .42 + i / 5) % 1, x = mix(-8.2, 7.5, u), y = 1.6 + i * 1.15, k = done ? clamp(1 - abs(q - .8) / .9, 0, 1) : .8; g.save(); g.globalAlpha = k * sin(u * PI); pen.line(g, [[G.X(x), G.Y(y)], [G.X(x + 1.7), G.Y(y)]], '#fff', small ? 2 : 3.6); g.restore(); }
    pen.line(g, [f(0, 0), f(0, 6.8)], '#5d6b7a', max(2, z * .13)); pen.area(g, [f(.07, .9), f(.75, 1.2), f(.55, 3.6), f(.07, 6.6)], '#fbfbf7'); pen.line(g, [f(.07, .9), f(.75, 1.2), f(.55, 3.6), f(.07, 6.6)], '#a8b4bf', small ? 1.2 : 2);
    pen.area(g, [f(-.13, -1.1), f(.13, -1.1), f(.16, -2.5), f(-.16, -2.5)], '#4d5f78'); { const p = f(0, -2.6); g.save(); g.translate(...p); g.rotate(th); oval(g, 0, 0, .46 * z, .26 * z, '#37424f'); g.restore(); } pen.area(g, Array.from({length: 19}, (_, i) => f(-R * cos(i / 18 * PI), -R * sin(i / 18 * PI))), '#f4f6f8'); pen.line(g, Array.from({length: 19}, (_, i) => f(-R * cos(i / 18 * PI), -R * sin(i / 18 * PI))), '#4d5f78', small ? 2.2 : 4); pen.line(g, [f(-R, 0), f(R, 0)], '#8a5a2c', small ? 3 : 5.4); sea(g, w, h, m, G, .4);
    if (done) { const gp = f(0, -1.75), L = 1.5 * z, aw = small ? 4.4 : 7.4, mp = f(0, 0); pen.arrow(g, ...gp, gp[0], gp[1] + L * .9, HGT, aw); pen.arrow(g, mp[0], G.Y(-.55), mp[0], G.Y(-.55) - L, CEN, aw); spot(g, m, gp, 'G', HGTT, -1); spot(g, m, mp, 'M', MET, -1.1); } else pen.chip(g, '무거운 쇠', f(0, -2.6)[0] + (small ? -14 : -26), f(0, -2.6)[1], px, {al: 'right', c: INK, W: w}); veil(g, m.A.x0, h, '248,249,250');
  };

  const balance = {
    k: '배의 균형', nick: '배의 균형',
    s: {y: 3, b: 8, th: 14}, b: {y: 3, b: 8, th: 14}, act: 'y', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      y: {i: 1, at: [0, 0], n: '짐의 높이', u: 'm', d: 1, fmt: x => trim(x, 1), min: 1, max: 8, step: .5, x0: 0, c: HGT, t: HGTT},
      b: {i: 1, at: [0, 1], n: '배의 폭', u: 'm', d: 1, fmt: x => trim(x, 1), min: 4, max: 10, step: .5, x0: 4, c: WID},
      d: {at: [1, 0], n: 'M이 G보다 높은 정도', u: 'm', d: 1, c: MET, f: GM, lo: () => -2.8, hi: () => 7.4, e: s => `M ${tint(WID, num(M.km(s.b), 1))} − G ${tint(HGTT, trim(KG(s), 2))}`, tag: () => ''},
      th: {i: 1, at: [1, 1], n: '기운 각', u: '°', min: 0, max: 40, step: 1, x0: 0, c: ANG},
      q: {at: [2, .5], n: '되세우는 돌림힘', u: 'kN·m', c: TOR, f: TQ, e: s => { const v = TQ(s); return abs(v) < 1 ? '두 힘이 한 줄 위에 있어요' : v < 0 ? '음수라서 더 뒤집는 쪽이에요' : `1200 kN × ${num(v / 1200, 2)} m`; }, tag: () => ''},
    },
    l: [['y', 'd', '높이면 G가 올라가요'], ['b', 'd'], ['d', 'q'], ['th', 'q']],
    enter(m) { m.mem.own = 0; m.mem.t0 = 0; },
    touch(m) { m.mem.own = 1; m.mem.t0 = m.t; if (m.ui.goal) m.ui.wait = 1; },
    knobs(m) {
      const {ui, s, small} = m; if (!ui.k) return []; const r = small ? 28 : 38; if (ui.goal) { if (ui.wait === 0) return []; const S = pose(WIDE(m), s.b, s.y, 12 * RAD), p = S.f(0, s.y + 1); return [{id: 'y', x: p[0], y: p[1], r}]; }
      const S = pose(SEA(m), s.b, s.y, sway(m).th), p = S.f(0, s.y + 1), q = S.f(s.b / 2, 3.89); return abs(sway(m).th) > 50 * RAD ? [] : [{id: 'y', x: p[0], y: p[1], r}, {id: 'th', x: q[0], y: q[1], r}];
    },
    pull(m, id, x, y) {
      const {s, ui} = m, G = ui.goal ? WIDE(m) : SEA(m); m.mem.own = 1; m.mem.t0 = m.t; if (ui.goal) ui.wait = 1;
      if (id === 'y') { const a = (ui.goal ? 12 : s.th) * RAD, p = pose(G, s.b, s.y, a).f(0, 0), v = ((x - p[0]) * sin(a) + (p[1] - y) * cos(a)) / G.z; m.set({y: clamp(round((v - 1) * 2) / 2, 1, 8)}, 'y'); } else { const c = pose(G, s.b, s.y, s.th * RAD).G, a = Math.atan2(y - c[1], x - c[0]) / RAD, a0 = Math.atan2(-(3.89 - KG(s)), s.b / 2) / RAD; m.set({th: clamp(round(a - a0), 0, 40)}, 'th'); }
    },
    steps: [
      {
        k: '예상', h: '기울인 배를 놓으면<br>어떻게 될까요?', p: '배를 앞에서 본 모습이에요. 배와 짐의 무게중심 G가 부력의 중심 B보다 높이 있어요. 밧줄로 기울였다가 놓을 거예요.',
        s: {y: 3, b: 8, th: 14}, show: [], lit: [], fix: 1, ui: {rope: 1}, ask: ['그대로 뒤집힌다', '기운 채로 멈춘다', '똑바로 되돌아온다'],
        a: {h: '흔들리다가<br>똑바로 되돌아와요', show: [], ui: {rope: 2}, p: ['G가 B보다 높으면 뒤집힐 것 같지요. 그런데 기울면 B의 자리가 바뀌어요.', '멈추지 않아요. 기울면 배를 되돌리는 돌림힘이 생겨요.', '맞아요. G가 B보다 높은데도 되돌아와요. 기울면 B의 자리가 바뀌기 때문이에요.']},
        go: '무엇이 되돌릴까요?',
      },
      {
        k: '부력의 중심', h: '기울면 부력의 중심이<br>더 잠긴 쪽으로 옮겨 가요', p: '부력의 중심 B는 물에 잠긴 부분의 한가운데예요. 배가 기울면 잠긴 모양이 달라져서 B도 따라 움직여요. G는 그대로예요. 여기서는 배를 네모 상자로 셈했어요.',
        s: {y: 3, b: 8, th: 18}, b: {y: 3, b: 8, th: 18}, show: [], lit: ['th'], fix: 1, ui: {shift: 1},
      },
      {
        k: '짝힘', h: '어긋난 두 힘이<br>배를 되세워요', p: '무게는 G에서 아래로, 부력은 B에서 위로 작용해요. 크기가 같은 두 힘이 옆으로 어긋나서 배를 돌려요. 똑바로 서면 간격이 사라져요. <b>돌림힘 = 무게 × 간격</b>',
        s: {y: 3, b: 8, th: 18}, b: {y: 3, b: 8, th: 18}, act: 'th', show: ['q'], lit: ['th', 'q'], fix: 1, ui: {pair: 1},
      },
      {
        k: '메타센터', h: '부력의 선은<br>한 점 M에서 만나요', p: '조금씩 기울이며 B를 지나는 부력의 선을 그으면 배의 가운데 줄 위 한 점 M(메타센터)에서 거의 만나요. M이 G보다 높으면 되돌아와요. <b>BM = (폭)² ÷ (12 × 잠긴 깊이)</b>',
        s: {y: 3, b: 8, th: 13}, b: {y: 3, b: 8, th: 13}, act: 'b', show: ['d', 'q'], lit: ['b', 'd'], fix: 1, ui: {meta: 1},
      },
      {
        k: '높은 짐', h: '짐을 높이 실으면<br>두 힘이 배를 뒤집어요', p: '배에 꽉 묶은 짐이 올라가면 G도 올라가요. G가 M보다 높아지면 조금만 기울어도 두 힘이 반대쪽으로 어긋나서 배를 더 기울여요.',
        s: {y: 7, b: 6, th: 10}, b: {y: 3, b: 6, th: 10}, act: 'y', show: ['d', 'q'], fix: 1, ui: {high: 1},
      },
      {
        k: '넓은 배', h: '폭이 넓으면<br>M이 높아져요', p: '무게와 짐의 높이가 같은 두 배예요. 넓은 배는 기울 때 B가 멀리 옮겨 가서 M이 훨씬 높아요. 그래서 높은 짐을 싣고도 되돌아와요.',
        s: {y: 5, b: 8, th: 10}, b: {y: 5, b: 5, th: 10}, act: 'b', show: ['d', 'q'], lit: ['b', 'd', 'q'], fix: 1, ui: {width: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (GM(s) < -.005 ? `M이 G보다 ${num(-GM(s), 1)} m 낮아서<br>똑바로 서지 못해요` : `M이 G보다 ${num(GM(s), 1)} m 높아서<br>조금 기울면 되돌아와요`), p: '짐과 배의 모서리를 끌어 보세요. 점선은 조금 기울 때의 근사이고, 갑판이 물에 잠기면 실제 곡선은 꺾여 내려가요. <b>돌림힘 ≈ W × GM × sinθ</b>',
        s: {y: 3, b: 6, th: 20}, b: {y: 3, b: 8, th: 20}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'M은 G보다<br>몇 m 높을까요?', p: '폭 6 m, 잠긴 깊이 2 m이고 G는 바닥에서 2 m 높이에 있어요. 부력의 중심 B에서 M까지의 거리는 (폭)² ÷ (12 × 잠긴 깊이)예요.',
            s: {y: 3, b: 6, th: 2}, b: {y: 3, b: 6, th: 2}, show: [], lit: ['y', 'b'], keep: 1, fix: 1, ui: {size: 1}, after: {size: 2}, ask: ['0.5 m', '1.5 m', '2.5 m'], ok: 0,
            yes: '맞았어요. 0.5 m예요', yp: 'B는 잠긴 부분의 한가운데라서 바닥에서 1 m 높이예요. BM = 36 ÷ 24 = 1.5 m이니 M은 2.5 m, G보다 0.5 m 높아요.',
            why: ['', 'B에서 M까지의 거리예요. G에서 재어야 해요.', '바닥에서 잰 M의 높이예요. G에서 재어야 해요.'],
          },
          {
            h: '되돌아올 수 있는<br>가장 높은 짐을 찾으세요', p: '폭 5 m인 좁은 배예요. 12° 기울인 채 밧줄로 붙잡아 두었어요. 짐의 높이를 정하고 밧줄을 놓아 보세요.',
            s: {y: 1.5, b: 5, th: 12}, b: {y: 1.5, b: 5, th: 12}, show: [], lit: ['y'], fix: ['b', 'th'], ui: {goal: 1, k: 1, wait: 1}, btn: '밧줄 놓기', throw: () => 5, after: {goal: 2, k: 0},
            ok: ({s}) => s.y === 3, yes: '맞았어요. 3 m예요', yp: 'M의 높이는 1.2 + 0.87 = 약 2.07 m예요. G = (1 + 짐의 높이) ÷ 2가 이보다 낮아야 하니 짐은 약 3.1 m까지예요.',
            no: ({s}) => (s.y < 3 ? '되돌아왔어요. 더 높이 실을 수 있어요.' : s.y < 4 ? '기운 채 똑바로 서지 못했어요. 짐을 낮춰야 해요.' : '뒤집혔어요. 짐을 낮춰야 해요.'),
          },
          {
            h: '물에 뜬 고른 통나무를<br>반의 반 바퀴 돌려 놓으면?', p: '빨간 표시가 위에 있던 둥근 통나무예요. 옆으로 90° 돌린 다음 손을 뗄 거예요.',
            s: {y: 3, b: 8, th: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {log: 1}, after: {log: 2}, then: m => { m.t = 0; }, ask: ['처음 자리로 되돌아온다', '돌린 자리에 그대로 있다', '혼자 계속 돌아간다'], ok: 1,
            yes: '맞았어요. 그대로 있어요', yp: '둥근 통나무는 돌려도 잠긴 모양이 같아서 B가 늘 G의 바로 아래에 있어요. M과 G가 같은 점이라 되세우는 힘도 뒤집는 힘도 없어요.',
            why: ['되돌아오려면 부력의 중심이 옆으로 옮겨 가야 해요. 둥근 통나무는 돌리면 잠긴 모양이 달라질까요?', '', '돌림힘이 계속 있어야 저절로 돌아가요. 두 힘이 옆으로 어긋나 있을까요?'],
          },
          {
            h: '요트가 돛이 물에 닿게 누워도<br>다시 일어서는 까닭은?', p: '바람에 크게 기울어 달리는 요트를 뒤에서 본 모습이에요. 배 밑의 긴 판 끝에는 무거운 쇠가 달려 있어요.',
            s: {y: 1, b: 4, th: 40}, show: [], lit: [], keep: 1, fix: 1, ui: {yacht: 1}, after: {yacht: 2}, then: m => { m.t = 0; }, ask: ['돛이 물을 밀어내서', '무게중심이 아주 낮아서', '배가 아주 가벼워서'], ok: 1,
            yes: '맞았어요. G가 아주 낮아요', yp: '무거운 쇠가 G를 배의 몸통보다 아래로 끌어내려요. 90° 누워도 무게가 오뚝이처럼 배를 되세우는 쪽으로 돌려요.',
            why: ['얇은 돛은 물을 거의 밀어내지 못해요. 배 밑에 무엇이 달려 있나요?', '', '가볍기만 한 배는 쉽게 넘어가요. 배 밑에 무엇이 달려 있나요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.rope) return ropeShip(g, w, h, m);
      if (ui.shift) return shift(g, w, h, m);
      if (ui.pair) return pairUp(g, w, h, m);
      if (ui.meta) return meta(g, w, h, m);
      if (ui.high) return high(g, w, h, m);
      if (ui.width) return width(g, w, h, m);
      if (ui.size) return sizes(g, w, h, m, ui.size > 1);
      if (ui.goal) return limit(g, w, h, m);
      if (ui.log) return log(g, w, h, m, ui.log > 1);
      if (ui.yacht) return yacht(g, w, h, m, ui.yacht > 1);
      play(g, w, h, m);
    },
  };
  Flow.add('X16-03', {parts: [block1, balance]});
})();
