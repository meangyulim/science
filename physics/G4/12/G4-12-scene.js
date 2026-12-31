/* G4-12 기본 입자와 표준 모형: 쿼크를 모아 전하를 맞춰 보고, 검출기의 자취로 어떤 입자인지 알아낸다.
   쿼크의 크기와 자리는 알아보기 쉽게 꾸몄다(실제로는 크기를 잴 수 없을 만큼 작다). 검출기의 크기와 자기장도 꾸민 것. 계산은 G4-12-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_12, L = Flow.light;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, log10, exp, atan2} = Math;
  const UP = '#d0402c', DN = '#2b62c0', GLU = '#c48a12', QC = C.plum, OKC = C.green, MASS = '#8a5c08', EN = C.orange, INK = '#33404c';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), run = (m, d, t0 = 0) => (still ? 1 : ease(clamp((m.t - t0) / d, 0, 1)));
  const ru = s => clamp(round(s.u), 0, 3), rd = s => clamp(round(s.d), 0, 3);
  const FR = ['', '⅓', '⅔'], frac = t => { const a = abs(t), n = floor(a / 3), r = a % 3; return (t < 0 ? '−' : t > 0 ? '+' : '') + (n || !r ? n : '') + FR[r]; };

  const bat = t => { const a = abs(t), r = a % 3; return r ? r === 1 : a !== 6; }, ye = t => frac(t) + (bat(t) ? '이에요' : '예요'), ira = t => frac(t) + (bat(t) ? '이라' : '라');   // 조사

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#fbf0e0', '#fffdfa');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 8, 0); s.addColorStop(0, 'rgba(255,253,250,1)'); s.addColorStop(1, 'rgba(255,253,250,0)'); g.fillStyle = '#fffdfa'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 78, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 14), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff') => { g.save(); g.shadowColor = 'rgba(110,70,20,.15)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, 12, c); g.restore(); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  /* 쿼크: 위 0, 아래 1. 반쿼크는 속이 빈 공이고 전하가 반대 */
  const quark = (g, x, y, r, k, o = {}) => {
    const c = k ? DN : UP;
    if (o.anti) { pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r - max(1, r * .1), 0, 7); g.strokeStyle = c; g.lineWidth = max(2, r * .2); g.setLineDash([]); g.stroke(); } else pen.ball(g, x, y, r, c);
    if (r > 9 && o.t !== 0) pen.text(g, o.t || (o.anti ? (k ? '+⅓' : '−⅔') : k ? '−⅓' : '+⅔'), x, y + 1, max(13, r * .92), {halo: 0, w: 700, c: o.anti ? c : '#fff'});
  };
  /* 글루온이 잇는 끈: 돌돌 말린 용수철 */
  const coil = (g, x1, y1, x2, y2, a, w = 2, c = GLU) => { const D = hypot(x2 - x1, y2 - y1), n = max(3, round(D / (a * 1.7))), u = [(x2 - x1) / D, (y2 - y1) / D], P = [], N = n * 14; for (let i = 0; i <= N; i++) { const q = i / N, f = q * n * 2 * PI, s = q * D + a * .75 * (cos(f) - 1) * (q < .97 ? 1 : (1 - q) / .03), v = a * sin(f); P.push([x1 + u[0] * s - u[1] * v, y1 + u[1] * s + u[0] * v]); } pen.line(g, P, c, w); };
  const bag = (g, x, y, r, c = '225,160,60') => { const s = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(.7, `rgba(${c},.13)`); s.addColorStop(1, `rgba(${c},.34)`); pen.dot(g, x, y, r, s); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = `rgba(${c},.75)`; g.lineWidth = max(1.4, r * .025); g.setLineDash([]); g.stroke(); };
  /* 쿼크 여러 개가 든 주머니 */
  const RING = {1: [0], 2: [.46], 3: [.52], 4: [.55], 5: [.6], 6: [.62]};
  const hadron = (g, x, y, r, list, t, o = {}) => {
    const n = list.length, R = r * (RING[n] || [0])[0], q = r * (n > 4 ? .24 : n > 3 ? .28 : .31), a0 = -PI / 2 + (o.fix ? 0 : still ? 0 : t * .5), P = list.map((k, i) => [x + R * cos(a0 + i * 2 * PI / n), y + R * sin(a0 + i * 2 * PI / n)]);
    if (o.bag !== 0) bag(g, x, y, r); if (n > 1 && o.glue !== 0) for (let i = 0; i < (n === 2 ? 1 : n); i++) { const a = P[i], b = P[(i + 1) % n]; coil(g, ...a, ...b, max(2, r * .055), max(1.3, r * .022)); }
    list.forEach((k, i) => quark(g, ...P[i], q, k, {t: o.t}));
    return P;
  };
  const listOf = (u, d) => { const l = []; for (let i = 0; i < 3; i++) { if (i < u) l.push(0); if (i < d) l.push(1); } return l; };

  /* ── 1-1. 전자로 양성자 두드려 보기 ── */
  const probe = (g, w, h, m, open) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, cx = x0 + T * .66, cy = y0 + H * .5, r = min(H * .4, T * .27), px = small ? 13 : 16; card(g, x0, y0, T, H);
    const gx = x0 + (small ? 6 : 18), gw = T * .17, gh = H * .3; pen.box(g, gx, cy - gh / 2, gw, gh, 8, '#4a5763'); pen.box(g, gx + gw - 2, cy - gh * .32, small ? 8 : 16, gh * .64, 3, '#37434e'); for (let i = 0; i < 3; i++) pen.box(g, gx + gw * (.18 + i * .24), cy - gh / 2 - 4, gw * .12, gh + 8, 2, '#c98a3a');
    if (open) hadron(g, cx, cy, r, [0, 0, 1], 0, {fix: 1}); else { bag(g, cx, cy, r); pen.text(g, '?', cx, cy, r * .8, {halo: 0, w: 700, c: 'rgba(138,92,8,.6)'}); }
    /* 전자: 대부분 곧게, 몇 개는 크게 튕긴다 */
    const ex = gx + gw + (small ? 10 : 20), Q = [[cx, cy - r * .52], [cx + r * .45, cy + r * .26], [cx - r * .45, cy + r * .26]], way = [[cy - r * .8, 0, 0], [Q[0][1], 0, -1.1], [cy - r * .05, 0, 0], [Q[2][1], 2, 2.2], [cy + r * .7, 0, 0]];
    way.forEach(([yy, hit, ang], i) => {
      const f = still ? .8 : ((m.t * .42 + i * .37) % 1), H0 = ang ? (Q[hit][0] - ex) : x1 - ex - 8, all = ang ? H0 + r * 1.25 : H0, s = f * all, X = !ang || s < H0 ? ex + s : Q[hit][0] + cos(ang) * (s - H0), Y = !ang || s < H0 ? yy : yy + sin(ang) * (s - H0), a = ang && s > H0 ? ang : 0;
      g.save(); g.globalAlpha = clamp((1 - f) * 5, 0, 1) * (ang ? 1 : .5); pen.line(g, ang && s > H0 ? [[ex, yy], [Q[hit][0], yy], [X, Y]] : [[ex, yy], [X, Y]], 'rgba(35,96,196,.35)', small ? 1.4 : 2.2); pen.ball(g, X, Y, small ? 3.6 : 6, C.blue); g.restore();
    });
    pen.text(g, small ? '전자' : '빠른 전자', gx + gw / 2 + (small ? 4 : 0), cy + gh / 2 + (small ? 15 : 26), px, {halo: 0, w: 600, c: C.blue}); pen.text(g, '양성자', cx, y1 - (small ? 10 : 18), px, {halo: 4, w: 600, c: MASS});
  };

  /* ── 1-2. 바꿔 가며 모으기: 주머니 · 전하 눈금 · 표 ── */
  const bgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .47 : .5), gap = small ? 5 : 14, X = x0 + a + gap, B = T - a - gap, u = min((B - (small ? 40 : 70)) / 4, (H - (small ? 40 : 78)) / 4); return {x0, x1, y0, y1, T, H, a, X, B, u, bx: X + (small ? 35 : 56) + (B - (small ? 40 : 70) - u * 4) / 2, by: y0 + (small ? 5 : 14)}; };
  const gauge = (g, m, x, y, w, t) => {
    const {small} = m, lo = -3, hi = 6, X = v => mix(x, x + w, (v - lo) / (hi - lo)), px = small ? 13 : 16; pen.line(g, [[X(lo), y], [X(hi), y]], '#8b97a2', small ? 1.6 : 2.4);
    for (let v = lo; v <= hi; v++) { const big = v % 3 === 0; pen.line(g, [[X(v), y - (big ? (small ? 6 : 10) : small ? 3 : 5)], [X(v), y + (big ? (small ? 6 : 10) : small ? 3 : 5)]], big ? OKC : '#a4afb9', big ? 3 : 1.6); if (big) pen.text(g, frac(v), X(v), y + (small ? 15 : 24), px, {halo: 0, w: 600, c: OKC}); }
    const q = X(clamp(t, lo, hi)), ok = abs(t % 3) < .01, c = ok ? OKC : QC; pen.area(g, [[q, y - (small ? 5 : 8)], [q - (small ? 6 : 10), y - (small ? 15 : 26)], [q + (small ? 6 : 10), y - (small ? 15 : 26)]], c);
  };
  const board = (g, m, o = {}) => {
    const {small, s, mem} = m, G = bgeo(m), {X, B, y0, H, u, bx, by} = G, px = small ? 13 : 16, seen = mem.seen || {}; card(g, X, y0, B, H);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = bx + i * u, y = by + (3 - j) * u, on = o.all || seen[`${i},${j}`], ok = M.whole(i, j), me = i === ru(s) && j === rd(s) && !o.quiet, none = !i && !j; pen.box(g, x + 1.5, y + 1.5, u - 3, u - 3, small ? 5 : 8, on ? (none ? '#eef1f4' : ok ? '#2a8a57' : '#f0e4d0') : '#f7f4ee');
      if (on) pen.text(g, frac(M.third(i, j)), x + u / 2, y + u / 2 + 1, small ? 13 : 19, {halo: 0, w: 600, c: none ? C.mute : ok ? '#fff' : '#8b7758'});
      if (me) { g.beginPath(); g.roundRect(x + 1.5, y + 1.5, u - 3, u - 3, small ? 5 : 8); g.strokeStyle = QC; g.lineWidth = small ? 2.6 : 4; g.setLineDash([]); g.stroke(); }
    }
    for (let i = 0; i < 4; i++) { pen.text(g, `${i}`, bx + u * (i + .5), by + u * 4 + (small ? 9 : 14), px, {halo: 0, w: 600, c: UP}); pen.text(g, `${i}`, bx - (small ? 8 : 14), by + u * (3.5 - i), px, {halo: 0, w: 600, c: DN}); }
    pen.text(g, small ? '위 쿼크' : '위 쿼크의 수', bx + u * 2, by + u * 4 + (small ? 26 : 38), px, {halo: 0, w: 600, c: UP}); g.save(); g.translate(bx - (small ? 25 : 38), by + u * 2); g.rotate(-PI / 2); pen.text(g, small ? '아래 쿼크' : '아래 쿼크의 수', 0, 0, px, {halo: 0, w: 600, c: DN}); g.restore();
  };
  const build = (g, w, h, m, o = {}) => {
    const {small, s, fs} = m, G = bgeo(m), {x0, y0, y1, a, H} = G, u = ru(s), d = rd(s), t = M.third(u, d), it = M.made(u, d), cx = x0 + a / 2, r = min(a * .4, H * .315), cy = y0 + r + (small ? 7 : 16); card(g, x0, y0, a, H);
    if (it) glow(g, cx, cy, r * 1.35, '60,170,110', .35); hadron(g, cx, cy, r, listOf(u, d), m.t); if (!u && !d) pen.text(g, '비어 있어요', cx, cy, small ? 14 : 18, {halo: 0, c: C.soft});
    const yy = y1 - (small ? 26 : 52); gauge(g, m, x0 + (small ? 16 : 44), yy, a - (small ? 32 : 88), t); pen.text(g, small ? `전하 ${frac(t)}` : `전하의 합 ${frac(t)}`, cx, yy - (small ? 27 : 46), small ? 14 : 20, {halo: 4, w: 600, c: it ? OKC : QC});
    if (o.name && it) pen.chip(g, it[0], x0 + (small ? 6 : 16), y0 + (small ? 14 : 28), small ? 13 : 17, {al: 'left', c: OKC});
    board(g, m, {all: o.all});
  };

  /* ── 1-3. 셋씩 모인 넷 ── */
  const four = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, cw = T / 4, px = small ? 13 : 16; card(g, x0, y0, T, H);
    [[3, 0], [2, 1], [1, 2], [0, 3]].forEach(([u, d], i) => {
      const cx = x0 + cw * (i + .5), r = min(cw * .43, H * .3), cy = y0 + H * .4, life = i === 1 || i === 2, fade = life ? 1 : still ? .5 : .28 + .5 * abs(sin(m.t * 5 + i)); if (life) pen.box(g, x0 + cw * i + (small ? 2 : 6), y0 + (small ? 3 : 8), cw - (small ? 4 : 12), H - (small ? 6 : 16), 9, '#eef7f0');
      g.save(); g.globalAlpha = fade; hadron(g, cx, cy, r, listOf(u, d), m.t); g.restore();
      pen.text(g, frac(M.third(u, d)), cx, y0 + H * .79, small ? 17 : 26, {halo: 0, w: 600, c: QC}); pen.text(g, life ? M.made(u, d)[0] : small ? '금방 부서져요' : '생기자마자 부서져요', cx, y0 + H * .915, life ? fs : small ? 13 : 15, {halo: 0, w: life ? 600 : 400, c: life ? OKC : C.soft});
    });
  };

  /* ── 1-4. 떼어 내려 하면 ── */
  const tug = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16, bh = small ? 48 : 92, cy = y0 + (H - bh) * .47, r = min((H - bh) * .115, T * .04), t = still ? 5.6 : m.t % 7.5, pull = clamp((t - .5) / 2.6, 0, 1), snap = t > 3.3, f = snap ? ease(clamp((t - 3.3) / 1.6, 0, 1)) : 0, amp = r * .3;
    card(g, x0, y0, T, H - bh - (small ? 5 : 12)); const ax = x0 + T * .24, L0 = T * .1, L1 = T * .42, X = ax + r * 1.1 + mix(L0, L1, pull), back = [[ax - r * .9, cy - r * 1.02, 0], [ax - r * .9, cy + r * 1.02, 1]];
    const hand = (x, y) => { pen.line(g, [[x + r * 1.05, y], [x + r * 2.5, y]], '#e0a878', r * .75); pen.box(g, x + r * 2.2, y - r * .62, r * 2.1, r * 1.24, 4, '#5a86b8'); };
    if (!snap) {
      bag(g, ax, cy, r * 2.5); coil(g, back[0][0], back[0][1], back[1][0], back[1][1], amp * .7, small ? 1.6 : 2.6); coil(g, ax, cy, X, cy, amp * mix(1, .8, pull), small ? 2 : 3.4); for (const [x, y, k] of back) quark(g, x, y, r, k); quark(g, X, cy, r, 0); hand(X, cy);
      pen.text(g, '양성자', ax, cy + r * 3.1 + (small ? 1 : 6), px, {halo: 4, w: 600, c: MASS}); if (pull > .15) pen.arrow(g, X + r * 4.6, cy, X + r * 4.6 + (small ? 22 : 46), cy, INK, small ? 3 : 6);
    } else {
      const mid = (ax + r * 1.1 + X) / 2, nx = mix(mid - r * .9, ax + r * .85, f), px2 = mix(mid + r * .9, X - r * 2.2, f); if (t < 3.75) glow(g, mid, cy, r * 5 * (1.2 - (t - 3.3)), '255,190,70', .8);
      bag(g, ax, cy, r * 2.5); coil(g, back[0][0], back[0][1], back[1][0], back[1][1], amp * .7, small ? 1.6 : 2.6); coil(g, ax - r * .5, cy, nx, cy, amp * .8, small ? 1.8 : 3); for (const [x, y, k] of back) quark(g, x, y, r, k); quark(g, nx, cy, r, 1);
      g.save(); g.globalAlpha = f; bag(g, (px2 + X) / 2, cy, r * 2.35); g.restore(); coil(g, px2, cy, X, cy, amp * .8, small ? 1.8 : 3); quark(g, px2, cy, r, 1, {anti: 1}); quark(g, X, cy, r, 0);
      if (f > .6) { pen.text(g, '중성자', ax, cy + r * 3.1 + (small ? 1 : 6), px, {halo: 4, w: 600, c: OKC}); pen.text(g, small ? '파이온' : '파이온: 쿼크와 반쿼크의 짝', (px2 + X) / 2, cy + r * 3.1 + (small ? 1 : 6), px, {halo: 4, w: 600, c: OKC}); }
      else pen.text(g, small ? '새 짝' : '새로 생긴 쿼크와 반쿼크', mid, cy - r * 1.9, px, {halo: 4, w: 600, c: EN});
    }
    /* 끈에 쌓인 에너지 */
    const by = y1 - bh, bx = x0 + (small ? 112 : 210), bw = x1 - bx - (small ? 74 : 130), e = snap ? 1 - f * .82 : pull; card(g, x0, by, T, bh); pen.text(g, small ? '끈의 에너지' : '끈에 쌓인 에너지', x0 + (small ? 10 : 24), by + bh * .5, px, {al: 'left', halo: 0, w: 600, c: MASS});
    pen.box(g, bx, by + bh * .32, bw, bh * .36, 4, '#f1ebe0'); pen.box(g, bx, by + bh * .32, max(3, bw * e * .86), bh * .36, 4, EN); pen.line(g, [[bx + bw * .86, by + bh * .2], [bx + bw * .86, by + bh * .8]], UP, small ? 2 : 3); pen.text(g, snap ? (small ? '새 짝!' : '새 짝이 됐어요') : `${round(M.STRING * pull / 10) * 10} MeV`, x1 - (small ? 8 : 20), by + bh * .5, px, {al: 'right', halo: 0, w: 600, c: C.orangeT});
  };

  /* ── 1-5. 몸무게는 어디서 오나 ── */
  const scale = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * .46, gap = small ? 5 : 14, px = small ? 13 : 16; card(g, x0, y0, a, H);
    const k = (H - (small ? 40 : 74)) / 172, cx = x0 + a * .42, yb = y1 - (small ? 31 : 58), S = [[-15, 0, 12, 82], [3, 0, 12, 82], [-20, 74, 40, 62], [-33, 78, 11, 56], [22, 78, 11, 56]];
    const fig = () => { g.beginPath(); for (const [x, y, ww, hh] of S) g.roundRect(cx + x * k, yb - (y + hh) * k, ww * k, hh * k, 5 * k); g.moveTo(cx + 17 * k, yb - 154 * k); g.arc(cx, yb - 154 * k, 17 * k, 0, 7); };
    fig(); g.fillStyle = '#f3bd74'; g.fill(); g.save(); fig(); g.clip(); for (let i = 0; i < 46; i++) { const u = ((i * .7549) % 1 - .5) * 66 * k, v = ((i * .5698) % 1) * 172 * k, q = still ? 0 : m.t * (1.2 + i % 3 * .5) + i; pen.dot(g, cx + u + cos(q) * 4 * k, yb - v + sin(q) * 4 * k, 2.2 * k, 'rgba(255,255,255,.55)'); } g.fillStyle = QC; g.fillRect(cx - 40 * k, yb - 172 * k * .0105 - 1.2, 80 * k, 12); g.restore();
    pen.box(g, cx - 48 * k, yb, 96 * k, 10 * k, 3, '#55606c'); pen.box(g, cx - 16 * k, yb + 1.6 * k, 32 * k, 7 * k, 2, '#d9f0e2'); pen.text(g, '60 kg', cx, y1 - (small ? 13 : 25), fs, {halo: 0, w: 600});
    const lx = cx + 40 * k; pen.line(g, [[cx + 15 * k, yb - 2], [lx + (small ? 6 : 14), yb - (small ? 14 : 26)]], QC, 1.8); pen.text(g, small ? '쿼크 0.6 kg' : '쿼크의 질량 0.6 kg', small ? lx + 1 : x0 + a - 14, yb - (small ? 23 : 40), px, {al: small ? 'center' : 'right', halo: 4, w: 600, c: QC});
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H); const pr = min(B * .3, H * .24), pcx = X + B / 2, pcy = y0 + H * .33, q = still ? 0 : m.t * 3; glow(g, pcx, pcy, pr * 1.5, '255,190,80', .55); bag(g, pcx, pcy, pr);
    for (let i = 0; i < 9; i++) { const f = i * .7 + q * .5, d = pr * (.25 + .6 * ((i * .618) % 1)), l = small ? 9 : 17; const p = [pcx + cos(f) * d, pcy + sin(f * 1.3) * d]; coil(g, p[0], p[1], p[0] + cos(f + 1) * l, p[1] + sin(f + 1) * l, small ? 1.8 : 3.4, small ? 1 : 1.8, 'rgba(196,138,18,.7)'); }
    for (let i = 0; i < 3; i++) { const f = q + i * 2.1, x = pcx + cos(f) * pr * .55, y = pcy + sin(f * 1.2 + i) * pr * .55; pen.dot(g, x - cos(f + PI / 2) * 4, y - sin(f + PI / 2) * 4, pr * .13, 'rgba(120,120,120,.2)'); quark(g, x, y, pr * .15, i === 2 ? 1 : 0, {t: 0}); }
    const bx = X + (small ? 10 : 24), bw = B - (small ? 20 : 48), y = y0 + H * .71, bh = small ? 15 : 26; pen.box(g, bx, y, bw, bh, 4, '#f3bd74'); pen.box(g, bx, y, max(3, bw * M.share(2, 1)), bh, 1, QC); pen.text(g, small ? '양성자 938 MeV' : '양성자 하나의 질량 938 MeV', X + B / 2, y - (small ? 10 : 18), px, {halo: 0, w: 600, c: MASS});
    pen.text(g, small ? '쿼크 9' : '쿼크 셋 9 MeV', bx, y + bh + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600, c: QC}); pen.text(g, small ? '움직이는 에너지' : '움직임과 글루온의 에너지', bx + bw, y + bh + (small ? 11 : 20), px, {al: 'right', halo: 0, w: 600, c: C.orangeT});
  };

  /* ── 문제: 산소 · 파이온 ── */
  const oxygen = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 17, cx = x0 + T * .32, cy = y0 + H * (small ? .44 : .45), r = min(H * .083, T * .06); card(g, x0, y0, T, H); const N = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, d = sqrt(i + .3) * r; N.push([cx + cos(a) * d, cy + sin(a) * d, i % 2]); }
    glow(g, cx, cy, r * 5.4, '225,160,60', .3); [...N].reverse().forEach(([x, y, n]) => { bag(g, x, y, r, n ? '110,125,145' : '215,90,60'); hadron(g, x, y, r, listOf(n ? 1 : 2, n ? 2 : 1), 0, {bag: 0, t: 0, glue: 0, fix: 1}); });
    pen.text(g, '산소의 원자핵', cx, y1 - (small ? 13 : 28), px, {halo: 0, w: 600});
    [['양성자 8개', 2, 1, '215,90,60'], ['중성자 8개', 1, 2, '110,125,145']].forEach(([t, u, d, c], i) => { const X = x0 + T * .72, y = y0 + H * (.24 + i * .4), q = r * 1.35; bag(g, X, y, q, c); hadron(g, X, y, q, listOf(u, d), 0, {bag: 0, glue: 0, fix: 1, t: 0}); pen.text(g, t, X + q + (small ? 8 : 18), y - (open ? (small ? 8 : 13) : 0), px, {al: 'left', halo: 0, w: 600}); if (open) pen.text(g, small ? `위 ${u * 8}개` : `위 ${u} × 8 = ${u * 8}개`, X + q + (small ? 8 : 18), y + (small ? 9 : 15), px, {al: 'left', halo: 0, w: 600, c: UP}); });
    if (open) pen.chip(g, '위 쿼크는 모두 24개', x0 + T * .78, y1 - (small ? 17 : 36), small ? 13 : 17, {c: UP, W: w});
  };
  const pions = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, cw = T / 3, px = small ? 13 : 17; card(g, x0, y0, T, H);
    [[0, 1, '위 · 반아래', 3], [0, 0, '위 · 반위', 0], [1, 0, '아래 · 반위', -3]].forEach(([a, b, t, q], i) => { const cx = x0 + cw * (i + .5), cy = y0 + H * .4, r = min(cw * .4, H * .3), z = r * .4, on = open && !i; if (on) glow(g, cx, cy, r * 1.4, '60,170,110', .45); bag(g, cx, cy, r); coil(g, cx - r * .46, cy, cx + r * .46, cy, r * .09, small ? 1.6 : 2.8); quark(g, cx - r * .46, cy, z, a, {t: open ? 0 : 0}); quark(g, cx + r * .46, cy, z, b, {anti: 1, t: 0}); if (open) { pen.text(g, a ? '−⅓' : '+⅔', cx - r * .46, cy + 1, small ? 14 : 22, {halo: 0, w: 700, c: '#fff'}); pen.text(g, b ? '+⅓' : '−⅔', cx + r * .46, cy + 1, small ? 14 : 22, {halo: 0, w: 700, c: b ? DN : UP}); }
      pen.text(g, t, cx, y0 + H * .8, px, {halo: 0, w: 600}); if (open) pen.text(g, frac(q), cx, y0 + H * .91, small ? 15 : 22, {halo: 0, w: 600, c: on ? OKC : C.soft}); });
    pen.text(g, small ? '속이 빈 공이 반쿼크' : '속이 빈 공이 반쿼크예요', x1 - (small ? 8 : 18), y0 + (small ? 11 : 22), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft});
  };

  const partOf = s => { const x = M.made(ru(s), rd(s)); return x ? x[0] : ''; };
  const quarksP = {
    k: '쿼크 조립', nick: '쿼크 조립', s: {u: 2, d: 1}, b: {u: 2, d: 1}, act: 'u', cols: '1fr 1.05fr 1fr .9fr',
    n: {
      u: {i: 1, at: [0, 0], n: '위 쿼크', u: '개', min: 0, max: 3, step: 1, x0: 0, c: UP, tag: () => ''},
      d: {i: 1, at: [0, 1], n: '아래 쿼크', u: '개', min: 0, max: 3, step: 1, x0: 0, c: DN, tag: () => ''},
      Q: {at: [1, 0], n: '전하의 합', c: QC, f: s => M.third(s.u, s.d), fmt: v => frac(round(v)), tag: () => '', lo: () => -3.4, hi: () => 6.6, e: s => `${tint(UP, '⅔ × ' + ru(s))} − ${tint(DN, '⅓ × ' + rd(s))}`},
      S: {at: [1, 1], n: '쿼크 질량의 합', u: 'MeV', d: 1, c: MASS, f: s => M.quarks(s.u, s.d), tag: () => '', e: s => `${tint(UP, '2.2 × ' + ru(s))} + ${tint(DN, '4.7 × ' + rd(s))}`},
      P: {at: [2, 0], n: '생기는 입자', c: OKC, f: s => { const x = M.made(ru(s), rd(s)); return x ? x[1] : 0; }, fmt: (v, s) => partOf(s) || '없음', tag: () => '', plain: 1, e: s => (partOf(s) ? `질량 ${num(M.made(ru(s), rd(s))[1])} MeV` : ru(s) + rd(s) ? '전하가 정수가 아니에요' : '쿼크를 넣어 보세요')},
      R: {at: [3, 1], n: '질량에서 쿼크의 몫', u: '%', d: 1, c: EN, t: C.orangeT, f: s => M.share(ru(s), rd(s)) * 100, tag: () => '', plain: 1, e: s => (partOf(s) ? `${tint(MASS, num(M.quarks(ru(s), rd(s)), 1))} ÷ ${num(M.made(ru(s), rd(s))[1])}` : '생긴 입자가 없어요')},
    },
    l: [['u', 'Q'], ['d', 'Q'], ['u', 'S'], ['d', 'S'], ['Q', 'P', '정수라야 해요'], ['S', 'R'], ['P', 'R']],
    steps: [
      {
        k: '예상', h: '양성자 속을 두드려 보면<br>무엇이 들어 있을까요?', p: '양성자의 전하는 +1이에요. 아주 빠른 전자를 쏘았더니 가끔 크게 튕겨 나왔어요. 속에 단단한 알갱이가 있다는 뜻이에요.',
        s: {u: 2, d: 1}, show: [], lit: [], fix: 1, ui: {probe: 1}, ask: ['전하 +1인 알갱이 하나', '전하 +⅓인 알갱이 셋', '+⅔ 둘과 −⅓ 하나'],
        a: {h: '+⅔ 둘과 −⅓ 하나예요.<br>더하면 +1이에요', show: [], ui: {probe: 2}, p: ['하나가 아니라 셋이었어요. 1968년부터 한 실험에서 알갱이들이 드러났고, 이것을 <b>쿼크</b>라고 불러요.', '셋인 것은 맞아요. 그런데 똑같지 않아요. 전하가 다른 두 가지가 섞여 있어요. 이것을 <b>쿼크</b>라고 불러요.', '맞아요. +⅔인 것이 위 쿼크, −⅓인 것이 아래 쿼크예요. 1968년부터 한 실험에서 드러났어요.']},
      },
      {
        k: '모으기', h: '전하의 합이 정수인<br>묶음을 셋 찾아보세요', p: '자연에서 홀로 다니는 입자의 전하는 언제나 정수예요. 두 쿼크의 수를 바꿔 보세요. 표의 칸을 눌러도 돼요.',
        s: {u: 1, d: 0}, b: {u: 1, d: 0}, show: ['Q'], lit: ['u', 'd', 'Q'], ui: {build: 1, tap: 1}, need: m => Object.keys(m.mem.seen || {}).filter(k => k !== '0,0' && M.whole(...k.split(',').map(Number))).length >= 3,
        a: {h: '셋 또는 여섯,<br>언제나 셋씩 모여요', p: '초록 칸을 보세요. 쿼크의 수를 더하면 모두 3의 배수예요. 하나나 둘, 넷으로는 정수가 되지 않아요.', show: ['Q'], ui: {build: 2, tap: 1}},
      },
      {
        k: '셋씩', h: '셋이 모인 넷 가운데<br>둘만 오래 살아요', p: '위 둘에 아래 하나면 양성자, 거꾸로면 중성자예요. 나머지 둘은 10²³분의 1초도 못 버텨요. 쿼크에는 전하 말고 「색 전하」라는 성질이 세 가지 있어서, 셋이 다 모여야 겉으로 비겨요.',
        s: {u: 2, d: 1}, show: ['Q', 'P'], lit: ['u', 'd', 'Q', 'P'], fix: 1, ui: {four: 1},
      },
      {
        k: '떼어 내기', h: '쿼크를 잡아당기면<br>새 쿼크가 생겨요', p: '쿼크를 잇는 끈은 멀어져도 힘이 줄지 않아요. 1\u00a0fm(1\u00a0mm의 1조분의 1) 당기면 약 900 MeV가 쌓이고, 그 에너지가 새 짝이 돼요. 그래서 쿼크 하나만은 볼 수 없어요.',
        s: {u: 2, d: 1}, show: [], lit: [], fix: 1, ui: {tug: 1},
      },
      {
        k: '질량', h: '몸무게의 99%는<br>쿼크의 무게가 아니에요', p: '쿼크 셋의 질량을 더해도 양성자의 1%쯤이에요. 나머지는 빠르게 움직이는 쿼크와 글루온의 에너지예요. <b>E = mc²</b>이라서 갇힌 에너지가 무게로 나타나요.',
        s: {u: 2, d: 1}, show: ['Q', 'S', 'P', 'R'], lit: ['S', 'P', 'R'], fix: 1, ui: {scale: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const x = M.made(ru(s), rd(s)), n = ru(s) + rd(s); return x ? (n > 3 ? '양성자와 중성자가 하나씩,<br>중수소의 핵이에요' : `${x[0]}가 됐어요.<br>전하는 ${ye(M.third(ru(s), rd(s)))}`) : n ? `전하가 ${ira(M.third(ru(s), rd(s)))}<br>홀로 있을 수 없어요` : '쿼크를<br>넣어 보세요'; }, p: '쿼크의 수를 바꾸거나 표의 칸을 눌러 보세요. <b>전하 = ⅔ × 위 − ⅓ × 아래</b>, 정수가 되는 묶음만 홀로 다녀요.',
        s: {u: 1, d: 2}, b: {u: 2, d: 1}, ui: {build: 3, tap: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '중성자를<br>조립해 보세요', p: '중성자는 전하가 0이고 쿼크 셋으로 되어 있어요. 위 쿼크와 아래 쿼크를 몇 개씩 넣을까요?',
            s: {u: 3, d: 2}, b: {u: 3, d: 2}, show: [], ui: {build: 4}, btn: '확인하기', ok: ({s}) => ru(s) === 1 && rd(s) === 2, after: {build: 3},
            yes: '맞았어요.<br>위 하나, 아래 둘이에요', yp: '⅔ − ⅓ − ⅓ = 0이에요. 중성자는 전하가 없는 알갱이가 아니라, 속에 있는 전하의 합이 0인 알갱이예요.',
            no: ({s}) => (ru(s) + rd(s) !== 3 ? `쿼크가 ${ru(s) + rd(s)}개예요. 중성자는 셋으로 되어 있어요.` : `쿼크는 셋인데 전하가 ${ye(M.third(ru(s), rd(s)))}.`),
          },
          {
            h: '산소 원자핵 하나에는<br>위 쿼크가 몇 개 있을까요?', p: '산소의 원자핵은 양성자 8개와 중성자 8개로 되어 있어요.',
            s: {u: 2, d: 1}, b: {u: 2, d: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {oxy: 1}, after: {oxy: 2}, ask: ['16개', '24개', '48개'], ok: 1,
            yes: '맞았어요.<br>24개예요', yp: '양성자에 둘씩 2 × 8 = 16개, 중성자에 하나씩 1 × 8 = 8개예요. 아래 쿼크도 똑같이 24개라서 모두 48개예요.',
            why: ['양성자에 있는 것만 셌어요. 중성자에도 위 쿼크가 있어요.', '', '쿼크를 모두 센 수예요. 그 가운데 위 쿼크만 세어 보세요.'],
          },
          {
            h: '전하가 +1인 파이온은<br>어떤 짝으로 되어 있을까요?', p: '파이온은 쿼크 하나와 반쿼크 하나의 짝이에요. 반쿼크는 전하의 부호가 반대예요.',
            s: {u: 2, d: 1}, b: {u: 2, d: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {pion: 1}, after: {pion: 2}, ask: ['위와 반아래', '위와 반위', '아래와 반위'], ok: 0,
            yes: '맞았어요.<br>+⅔와 +⅓을 더해요', yp: '아래 쿼크가 −⅓이니 반아래 쿼크는 +⅓이에요. 짝이 되면 전하가 정수라서 홀로 다닐 수 있어요.',
            why: ['', '+⅔와 −⅔라서 합이 0이에요. 이것도 파이온이지만 전하가 없어요.', '−⅓과 −⅔라서 합이 −1이에요. 부호를 다시 보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.seen = {}; },
    tick(m) { if (m.mem.seen && !m.tw) m.mem.seen[`${ru(m.s)},${rd(m.s)}`] = 1; },
    knobs(m) { if (!m.ui.tap) return []; const G = bgeo(m), L2 = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) L2.push({id: `c${i}${j}`, x: G.bx + G.u * (i + .5), y: G.by + G.u * (3.5 - j), w: G.u / 2, h: G.u / 2}); return L2; },
    grab(m, id) { m.set({u: +id[1], d: +id[2]}, 'u'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.probe) return probe(g, w, h, m, ui.probe > 1);
      if (ui.four) return four(g, w, h, m);
      if (ui.tug) return tug(g, w, h, m);
      if (ui.scale) return scale(g, w, h, m);
      if (ui.oxy) return oxygen(g, w, h, m, ui.oxy > 1);
      if (ui.pion) return pions(g, w, h, m, ui.pion > 1);
      build(g, w, h, m, {all: ui.build === 3, name: ui.build !== 4 && ui.build !== 1});
    },
  };

  /* ══ 2. 입자 찾기 ══ */
  const kd = s => clamp(round(s.k), 0, 5), KN = M.KIND.map(k => k.n), KC = ['#2360c4', '#c23a2b', '#c98a00', '#a03a94', '#1f7f4c', '#7b8794'];
  const TRKC = '#e8f1fb', ECC = '#9fd3dc', HCC = '#d8b27a', MUC = '#b9a3a0';

  /* ── 2-1. 몸을 쪼개고 또 쪼개면 ── */
  const chain = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16, cw = T / 4, r = min(cw * .42, H * (open ? .2 : .32)), cy = y0 + H * (open ? .25 : .45); card(g, x0, y0, T, H);
    const X = i => x0 + cw * (i + .5); for (let i = 0; i < 3; i++) { const a = X(i) + r * [.05, .06, .3][i], b = cy + r * [.05, 0, .12][i]; for (const d of [-1, 1]) pen.line(g, [[a, b], [X(i + 1) - r * .5, cy + d * r * .86]], 'rgba(138,92,8,.35)', 1.4, [4, 4]); }
    ['우리 몸', '원자', '원자핵', '양성자'].forEach((t, i) => {
      const x = X(i); pen.dot(g, x, cy, r, '#fff'); g.save(); g.beginPath(); g.arc(x, cy, r, 0, 7); g.clip(); pen.dot(g, x, cy, r, ['#eaf4fb', '#eef1fb', '#fdf0e6', '#fdf5e2'][i]);
      if (!i) { const k = r / 60; pen.dot(g, x, cy - 24 * k, 17 * k, '#f0c39c'); g.beginPath(); g.arc(x, cy - 27 * k, 18 * k, PI * 1.02, -.02 * PI); g.fillStyle = '#4b3526'; g.fill(); pen.box(g, x - 28 * k, cy - 3 * k, 56 * k, 80 * k, 16 * k, '#5aa9dc'); }
      if (i === 1) { for (let q = 0; q < 70; q++) { const a = q * 2.4, d = r * .92 * sqrt((q * .7549) % 1); pen.dot(g, x + cos(a) * d, cy + sin(a) * d, r * .035, 'rgba(43,98,192,.4)'); } for (const a of [.6, 2.9]) { const q = a + (still ? 0 : m.t * 1.3); pen.ball(g, x + cos(q) * r * .62, cy + sin(q) * r * .5, r * .1, DN); } pen.dot(g, x, cy, r * .07, UP); }
      if (i === 2) for (let q = 11; q >= 0; q--) { const a = q * 2.4, d = sqrt(q + .3) * r * .2; pen.ball(g, x + cos(a) * d, cy + sin(a) * d, r * .23, q % 2 ? '#8d99a5' : '#e07b4c'); }
      g.restore(); if (i === 3) hadron(g, x, cy, r * .97, [0, 0, 1], m.t); g.beginPath(); g.arc(x, cy, r, 0, 7); g.strokeStyle = 'rgba(138,92,8,.6)'; g.lineWidth = small ? 1.8 : 3; g.setLineDash([]); g.stroke();
      pen.text(g, t, x, cy + r + (small ? 13 : 24), px, {halo: 0, w: 600});
    });
    if (!open) return;
    const yy = y0 + H * .74, rr = min(H * .1, T * .07), k = run(m, .8); g.save(); g.globalAlpha = k; [['위 쿼크', '+⅔', UP], ['아래 쿼크', '−⅓', DN], ['전자', '−1', '#4c6f9f']].forEach(([t, q, c], i) => { const x = x0 + T * (.2 + .3 * i); pen.ball(g, x, yy, rr, c); pen.text(g, q, x, yy + 1, rr * .85, {halo: 0, w: 700, c: '#fff'}); pen.text(g, t, x, yy + rr + (small ? 13 : 24), fs, {halo: 0, w: 600}); }); g.restore();
  };

  /* ── 2-2. 세 층의 선반. 누르면 이름과 한 줄 ── */
  const SHELF = [
    [['위 쿼크', 2.16, 3, '양성자에 둘, 중성자에 하나 들어 있어요.'], ['아래 쿼크', 4.7, -3, '중성자에 둘, 양성자에 하나 들어 있어요.'], ['전자', .511, -3, '원자의 겉을 이루고, 전선을 따라 흘러요.'], ['전자 중성미자', 0, 0, '태양에서 날아와 1초에 수백억 개가 손톱을 뚫고 지나가요.']],
    [['맵시 쿼크', 1273, 2, '위 쿼크와 전하가 같고 600배쯤 무거워요.'], ['기묘 쿼크', 93.5, -1, '우주에서 온 입자가 공기에 부딪힐 때도 생겨요.'], ['뮤온', 105.66, -3, '전자보다 207배 무겁고, 손바닥을 1초에 한두 개 지나가요.'], ['뮤온 중성미자', 0, 0, '뮤온이 생기거나 사라질 때 함께 나와요.']],
    [['꼭대기 쿼크', 172570, 2, '가장 무거운 기본 입자예요. 금 원자 하나와 비슷하게 무거워요.'], ['바닥 쿼크', 4183, -1, '1조분의 1초쯤 만에 더 가벼운 쿼크로 바뀌어요.'], ['타우', 1776.9, -3, '전자보다 3,500배쯤 무거워요. 생기자마자 부서져요.'], ['타우 중성미자', 0, 0, '타우와 짝을 이뤄요. 가장 늦게 찾은 중성미자예요.']],
  ];
  const FORCE = [['광자', '전기력과 자기력을 전해요. 빛이 바로 이 입자예요.'], ['글루온', '쿼크를 묶는 강한 힘을 전해요.'], ['W와 Z 입자', '약한 힘을 전해요. 양성자보다 80배 넘게 무거워요.'], ['힉스 입자', '기본 입자가 질량을 갖게 하는 힉스 장의 알갱이예요.']];
  const sgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, sb = small ? 42 : 66, a = T * (small ? .74 : .72), gap = small ? 5 : 14, hd = small ? 19 : 36; return {x0, x1, y0, y1, T, H, sb, a, gap, hd, cw: (a - (small ? 8 : 24)) / 4, ch: (H - sb - gap - hd - (small ? 3 : 8)) / 3, X: x0 + a + gap, B: T - a - gap}; };
  const shelf = (g, w, h, m) => {
    const {small, mem} = m, G = sgeo(m), {x0, y0, y1, T, H, sb, a, gap, hd, cw, ch, X, B} = G, px = small ? 13 : 16, pick = mem.pick || '1-2', hh = H - sb - gap; card(g, x0, y0, a, hh); card(g, X, y0, B, hh);
    const lx = x0 + (small ? 4 : 12), top = y0 + hd; pen.box(g, lx, top, cw * 4, ch, 8, '#fff1cf');
    ['+⅔', '−⅓', '−1', '0'].forEach((t, i) => pen.text(g, small ? t : `전하 ${t}`, lx + cw * (i + .5), y0 + hd * .56, px, {halo: 0, w: 600, c: QC}));
    SHELF.forEach((row, j) => { const yy = top + ch * (j + 1); if (j) pen.line(g, [[lx + 2, yy - 2], [lx + cw * 4 - 2, yy - 2]], '#cdb48a', small ? 3 : 6); else pen.line(g, [[lx + 2, yy - 2], [lx + cw * 4 - 2, yy - 2]], '#c48a12', small ? 3 : 6);
      row.forEach(([n, mass, q], i) => { const x = lx + cw * (i + .5), rr = min(ch * .4, cw * .42), r = mass ? rr * (.36 + .115 * log10(mass / .5)) : rr * .2, y = yy - (small ? 4 : 6) - max(r, rr * .2), c = [UP, DN, '#4c6f9f', '#93a0ab'][i], me = pick === `${j}-${i}`; if (me) { pen.dot(g, x, y, r + (small ? 5 : 9), 'rgba(160,58,148,.2)'); g.beginPath(); g.arc(x, y, r + (small ? 5 : 9), 0, 7); g.strokeStyle = QC; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); } pen.ball(g, x, y, r, c, j ? .62 : 1); if (!j) pen.text(g, ['위 쿼크', '아래 쿼크', '전자', '중성미자'][i], x, top + (small ? 10 : 20), px, {halo: 0, w: 600}); }); });
    pen.text(g, small ? '힘' : '힘을 전해요', X + B / 2, y0 + hd * .56, px, {halo: 0, w: 600, c: OKC});
    FORCE.forEach(([n], j) => { const x = X + B * .5, y = y0 + hd + (hh - hd) * (.125 + .25 * j), me = pick === `f${j}`, r = small ? 13 : 24; if (me) { pen.dot(g, x, y, r + (small ? 5 : 11), 'rgba(160,58,148,.18)'); g.beginPath(); g.arc(x, y, r + (small ? 5 : 11), 0, 7); g.strokeStyle = QC; g.lineWidth = small ? 2 : 3; g.setLineDash([]); g.stroke(); }
      if (j === 0) L.packet(g, x, y, 0, 2.16, still ? 0 : m.t, small); if (j === 1) coil(g, x - r, y, x + r, y, small ? 4 : 7, small ? 2 : 3.4); if (j === 2) { pen.ball(g, x - r * .42, y, r * .62, '#7d57c2'); pen.ball(g, x + r * .46, y, r * .62, '#9a7fd0'); } if (j === 3) { for (let i = 3; i > 0; i--) pen.dot(g, x, y, r * (.4 + i * .2), `rgba(31,127,76,${.12})`); pen.ball(g, x, y, r * .5, OKC); } });
    const by = y1 - sb, f = pick[0] === 'f', it = f ? FORCE[+pick[1]] : SHELF[+pick[0]][+pick[2]], txt = it[it.length - 1]; card(g, x0, by, T, sb, '#fbf4fb'); if (small) { pen.text(g, it[0], x0 + 9, by + 12, 13.5, {al: 'left', halo: 0, w: 700, c: QC}); pen.text(g, txt, x0 + 9, by + 30, 13, {al: 'left', halo: 0}); } else { const ww = pen.wide(g, it[0], 19, 700); pen.text(g, it[0], x0 + 24, by + sb / 2, 19, {al: 'left', halo: 0, w: 700, c: QC}); let s = 17; while (pen.wide(g, txt, s, 500) > T - ww - 64 && s > 13) s -= .25; pen.text(g, txt, x0 + 42 + ww, by + sb / 2, s, {al: 'left', halo: 0}); }
  };

  /* 검출기: (cx, cy) 가 부딪친 자리, k 는 1 m 의 화면 길이 */
  const ring = (g, cx, cy, r1, r2, c) => { g.beginPath(); g.arc(cx, cy, r2, 0, 2 * PI); g.arc(cx, cy, r1, 0, 2 * PI, true); g.fillStyle = c; g.fill(); };
  const machine = (g, m, cx, cy, k, o = {}) => {
    const {small} = m; for (const [a, b] of [[M.MU2[0], M.MU2[0] + .3], [M.MU2[1] - .3, M.MU2[1]]]) { ring(g, cx, cy, a * k, b * k, MUC); for (let i = 0; i < 24; i++) { const q = i * PI / 12 + .06; pen.line(g, [[cx + cos(q) * a * k, cy + sin(q) * a * k], [cx + cos(q) * b * k, cy + sin(q) * b * k]], '#fff', small ? 1.4 : 2.4); } }
    ring(g, cx, cy, (M.MU2[0] + .3) * k, (M.MU2[1] - .3) * k, 'rgba(185,163,160,.25)'); ring(g, cx, cy, M.HC[0] * k, M.HC[1] * k, HCC); for (let i = 1; i < 5; i++) { g.beginPath(); g.arc(cx, cy, mix(M.HC[0], M.HC[1], i / 5) * k, 0, 7); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = small ? 1 : 2; g.setLineDash([]); g.stroke(); }
    ring(g, cx, cy, M.EC[0] * k, M.EC[1] * k, ECC); const n = 60; for (let i = 0; i < n; i++) { const q = i * 2 * PI / n; pen.line(g, [[cx + cos(q) * M.EC[0] * k, cy + sin(q) * M.EC[0] * k], [cx + cos(q) * M.EC[1] * k, cy + sin(q) * M.EC[1] * k]], 'rgba(255,255,255,.75)', 1); }
    pen.dot(g, cx, cy, M.TRK * k, TRKC); for (const r of [.4, .8, 1.2, 1.6, 2]) { g.beginPath(); g.arc(cx, cy, r * k, 0, 7); g.strokeStyle = 'rgba(80,120,170,.28)'; g.lineWidth = 1; g.setLineDash([]); g.stroke(); }
  };
  /* 화면에서 나오는 자기장 */
  const field = (g, cx, cy, k, step, small, box) => { for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = cx + i * step, y = cy + j * step; if (hypot(i, j) * step > M.TRK * k * .93 || (!i && !j) || (box && (x < box[0] || y < box[1] || y > box[2]))) continue; g.beginPath(); g.arc(x, y, small ? 3.4 : 5.5, 0, 7); g.strokeStyle = 'rgba(31,127,76,.4)'; g.lineWidth = 1.2; g.setLineDash([]); g.stroke(); pen.dot(g, x, y, small ? 1.1 : 1.9, 'rgba(31,127,76,.5)'); } };
  /* 입자 하나의 자취. f 0~1 은 지나온 정도 */
  const trace = (g, m, cx, cy, k, kind, p, phi, f, o = {}) => {
    const {small} = m, K = M.KIND[kind], T = M.track(K.q, p, phi), c = o.c || KC[kind], end = o.end || K.end, S = T.upto(end), s = S * f, P = [], X = q => { const [x, y] = T.pos(q); return [cx + x * k, cy - y * k]; }; for (let i = 0; i <= 40; i++) P.push(X(s * i / 40));
    if (kind === 5) pen.line(g, P, 'rgba(110,122,134,.75)', small ? 1.6 : 2.4, [3, 7]); else if (!K.q) pen.line(g, P, c, small ? 2 : 3.2, [8, 6]); else pen.line(g, P, c, small ? 2.6 : 4.4);
    if (K.q && o.hits !== 0) for (const r of [.4, .8, 1.2, 1.6, 2]) { const q = T.upto(r); if (q <= s) { const [x, y] = X(q); pen.dot(g, x, y, small ? 3 : 5, '#fff'); pen.dot(g, x, y, small ? 2.1 : 3.6, c); } }
    /* 벽에서 터지는 소나기 */
    const burst = (r1, r2, n, wd) => { const q = T.upto(r1); if (s < q) return; const [x, y] = X(q), a = -T.out, z = clamp((s - q) / max(.01, S - q), 0, 1), l = (r2 - r1) * k * z; for (let i = 0; i < n; i++) { const b = a + (i / (n - 1) - .5) * wd, e = l * (.55 + .45 * ((i * .618) % 1)); pen.line(g, [[x, y], [x + cos(b) * e, y + sin(b) * e]], c, small ? 1.2 : 2); } };
    if (!o.end) { if (kind < 3) burst(M.EC[0], M.EC[1], 7, .9); if (kind === 3) burst(M.HC[0], M.HC[1], 9, 1.3); if (kind === 4) for (const r of [M.MU2[0] + .15, M.MU2[1] - .15]) { const q = T.upto(r); if (q <= s) { const [x, y] = X(q); pen.dot(g, x, y, small ? 4 : 7, '#fff'); pen.dot(g, x, y, small ? 3 : 5.2, c); } } }
    return {tip: P[P.length - 1], T};
  };

  /* ── 2-3. 자기장에서 휘는 두 자취 ── */
  const curve = (g, w, h, m, o = {}) => {
    const {small, s, b, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 16; card(g, x0, y0, T, H); g.save(); g.beginPath(); g.roundRect(x0, y0, T, H, 12); g.clip();
    const k = H * .82 / 2, cx = x0 + T * (small ? .4 : .42), cy = y1 - H * .08; pen.dot(g, cx, cy, M.TRK * k, TRKC); for (const r of [.4, .8, 1.2, 1.6, 2]) { g.beginPath(); g.arc(cx, cy, r * k, 0, 7); g.strokeStyle = 'rgba(80,120,170,.35)'; g.lineWidth = r === 2 ? 2 : 1.2; g.stroke(); } field(g, cx, cy, k, small ? 32 : 58, small, [x0 + 8, y0 + 4, y1 - 4]);
    const f = still ? 1 : clamp((m.t % 5) / 1.8, 0, 1), up = PI / 2;
    if (o.match) { const G = M.track(-1, 6, up); for (const r of [.4, .8, 1.2, 1.6, 2]) { const [x, y] = G.pos(G.upto(r)); g.beginPath(); g.arc(cx + x * k, cy - y * k, small ? 6 : 10, 0, 7); g.strokeStyle = C.ink; g.lineWidth = small ? 1.8 : 2.6; g.stroke(); } trace(g, m, cx, cy, k, 0, s.p, up, 1, {end: 2, hits: 0}); }
    else { for (const i of [0, 1]) { if (abs(b.p - s.p) > .01) trace(g, m, cx, cy, k, i, b.p, up, 1, {end: 2, c: 'rgba(120,132,145,.6)', hits: 0}); trace(g, m, cx, cy, k, i, s.p, up, f, {end: 2}); } const e = M.track(-1, s.p, up).pos(1.45), q = M.track(1, s.p, up).pos(1.45); if (f > .75) { pen.chip(g, '전자', cx + e[0] * k - (small ? 8 : 16), cy - e[1] * k, small ? 13 : 16, {al: 'right', c: KC[0]}); pen.chip(g, '양전자', cx + q[0] * k + (small ? 8 : 16), cy - q[1] * k, small ? 13 : 16, {al: 'left', c: KC[1]}); }
      if (abs(b.p - s.p) > .01 && !small) pen.text(g, `회색은 ${num(b.p)} GeV/c일 때`, x0 + 18, y1 - 20, 15, {al: 'left', halo: 4, c: C.soft}); }
    pen.dot(g, cx, cy, small ? 4 : 7, C.ink); g.restore();
    const X = x1 - (small ? 8 : 18); pen.text(g, small ? '⊙ 자기장 2 T' : '⊙ 화면에서 나오는 자기장 2 T', X, y0 + (small ? 13 : 24), px, {al: 'right', halo: 4, w: 600, c: OKC}); pen.text(g, `운동량 ${num(s.p)} GeV/c`, X, y0 + (small ? 32 : 54), px, {al: 'right', halo: 4, w: 600, c: EN}); if (!o.hide) pen.text(g, `반지름 ${num(M.radius(s.p), 1)} m`, X, y0 + (small ? 51 : 84), px, {al: 'right', halo: 4, w: 600, c: QC});
  };

  /* ── 2-4. 다섯 입자가 층마다 ── */
  const wgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, k = min(T * (small ? .66 : .62) / 4.6, H * .3); return {x0, x1, y0, y1, T, H, k, cx: x0 + (small ? 10 : 24), cy: (y0 + y1) / 2}; };
  const layers = (g, m, G) => { const {x0, y0, T, H, k, cx, cy} = G, {small} = m; card(g, x0, y0, T, H); g.save(); g.beginPath(); g.roundRect(x0, y0, T, H, 12); g.clip(); machine(g, m, cx, cy, k); field(g, cx, cy, k, small ? 26 : 50, small, [x0 + 6, y0 + 20, y0 + H - 20]); };
  const aim = (kind, p, a) => { const K = M.KIND[kind], b = M.bend(K.q, p); return a - Math.asin(clamp(2.2 * b / 2, -1, 1)); };
  const five = (g, w, h, m) => {
    const {small} = m, G = wgeo(m), {x0, x1, y0, y1, T, H, k, cx, cy} = G, px = small ? 13 : 16, L5 = [0, 4, 2, 5, 3], AN = [.5, .22, 0, -.23, -.42]; layers(g, m, G);
    const ends = L5.map((kind, i) => { const a = AN[i], f = still ? 1 : clamp((m.t - i * .75) / 1.3, 0, 1); return {kind, f, ...trace(g, m, cx, cy, k, kind, 6, aim(kind, 6, a), f)}; }); pen.dot(g, cx, cy, small ? 4 : 7, C.ink); g.restore();
    const lx = x0 + (small ? T * .74 : T * .76); ends.forEach(({kind, f, tip}, i) => { if (f < .98) return; const y = y0 + H * (.11 + i * .195); pen.line(g, [[tip[0] + 5, tip[1]], [lx - 6, y]], 'rgba(90,100,112,.45)', 1.3, [3, 3]); pen.text(g, KN[kind], lx, y, small ? 14 : 18, {al: 'left', halo: 4, w: 600, c: KC[kind]}); });
    const yb = y1 - (small ? 9 : 16); [['추적기', 1, '#4a76a8'], [small ? '결정' : '결정 벽', 2.33, '#287d8a'], ['쇠벽', 3.06, '#8a6324'], [small ? '바깥' : '바깥 판', 4.1, '#7d5f5a']].forEach(([t, r, c]) => { const d = yb - cy, X = cx + sqrt(max(0, (r * k) ** 2 - d * d)); const d2 = yb - cy, xc = cx + sqrt(max(0, (2.33 * k) ** 2 - d2 * d2)); pen.text(g, t, r === 1 ? max(x0 + (small ? 24 : 30), min(cx + k * .55, xc - (small ? 40 : 66))) : X, yb, small ? 13 : 15, {halo: 4, w: 600, c}); });
  };

  /* ── 2-5. 모자란 운동량 ── */
  const EVT = [[0, 5, 3.5], [3, 4, 1.25], [4, 2, 5.35]];
  const balance = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * .5, gap = small ? 5 : 14, px = small ? 13 : 16, k = min(H, a) * .475 / 4.55, cx = x0 + a / 2, cy = y0 + H / 2; card(g, x0, y0, a, H); g.save(); g.beginPath(); g.roundRect(x0, y0, a, H, 12); g.clip(); machine(g, m, cx, cy, k);
    const t = still ? 9 : m.t % 9; EVT.forEach(([kind, p, f]) => trace(g, m, cx, cy, k, kind, p, f, clamp(t / 1.2, 0, 1), {hits: 0})); const [lx, ly] = M.lost(EVT.map(e => [e[1], e[2]])), la = atan2(ly, lx); if (t > 4.4) { trace(g, m, cx, cy, k, 5, 5, la, clamp((t - 4.4) / 1, 0, 1)); pen.chip(g, '중성미자', cx + cos(la) * k * 2.7, cy - sin(la) * k * 2.7 - (small ? 13 : 24), small ? 13 : 16, {c: '#5d6975'}); } pen.dot(g, cx, cy, small ? 3.4 : 6, C.ink); g.restore();
    const X = x0 + a + gap, B = T - a - gap; card(g, X, y0, B, H); pen.text(g, small ? '운동량 잇기' : '운동량 화살표를 이어 붙이기', X + B / 2, y0 + (small ? 13 : 26), px, {halo: 0, w: 600});
    const pts = [[0, 0]]; EVT.forEach(([, p, f]) => { const q = pts[pts.length - 1]; pts.push([q[0] + p * cos(f), q[1] + p * sin(f)]); }); const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), z = min(B * .72 / (max(...xs) - min(...xs)), H * .55 / (max(...ys) - min(...ys))), ox = X + B / 2 - z * (max(...xs) + min(...xs)) / 2, oy = y0 + H * .54 + z * (max(...ys) + min(...ys)) / 2, Z = q => [ox + q[0] * z, oy - q[1] * z];
    EVT.forEach(([kind, p], i) => { const f = clamp((t - 1.2 - i * .9) / .7, 0, 1); if (f <= 0) return; const A = Z(pts[i]), D = Z(pts[i + 1]); pen.arrow(g, ...A, mix(A[0], D[0], f), mix(A[1], D[1], f), KC[kind], small ? 4 : 7); if (f >= 1) { const n = hypot(D[0] - A[0], D[1] - A[1]), off = small ? 13 : 22, nx = (D[1] - A[1]) / n, ny = -(D[0] - A[0]) / n, sg = i === 2 ? 1 : 1; pen.text(g, `${p}`, (A[0] + D[0]) / 2 + nx * off * sg, (A[1] + D[1]) / 2 + ny * off * sg, px, {halo: 3, w: 600, c: KC[kind]}); } });
    if (t > 4) { const A = Z(pts[3]), D = Z(pts[0]), f = clamp((t - 4) / .8, 0, 1); pen.line(g, [A, [mix(A[0], D[0], f), mix(A[1], D[1], f)]], '#5d6975', small ? 3 : 5, [7, 5]); if (f >= 1) { const q = atan2(D[1] - A[1], D[0] - A[0]), l = small ? 10 : 17; pen.area(g, [D, [D[0] - cos(q - .45) * l, D[1] - sin(q - .45) * l], [D[0] - cos(q + .45) * l, D[1] - sin(q + .45) * l]], '#5d6975'); } }
    pen.dot(g, ...Z(pts[0]), small ? 3.4 : 5.5, C.ink); pen.text(g, t > 4.4 ? (small ? `모자란 ${num(hypot(lx, ly), 1)} GeV/c` : `모자란 운동량 ${num(hypot(lx, ly), 1)} GeV/c`) : '이으면 처음으로 돌아와야 해요', X + B / 2, y1 - (small ? 12 : 24), px, {halo: 0, w: 600, c: t > 4.4 ? '#5d6975' : C.soft});
  };

  /* ── 2-6. 힉스 입자 ── */
  const higgs = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, a = T * (small ? .42 : .44), gap = small ? 5 : 14, px = small ? 13 : 16, k = min(H * .5 / 2.62, a * .47 / 2.62), cx = x0 + a / 2, cy = y0 + H * .5; card(g, x0, y0, a, H);
    ring(g, cx, cy, M.EC[0] * k, M.EC[1] * k, ECC); for (let i = 0; i < 48; i++) { const q = i * PI / 24; pen.line(g, [[cx + cos(q) * M.EC[0] * k, cy + sin(q) * M.EC[0] * k], [cx + cos(q) * M.EC[1] * k, cy + sin(q) * M.EC[1] * k]], '#fff', 1); } pen.dot(g, cx, cy, M.TRK * k, TRKC);
    const t = still ? 3 : m.t % 4, f = clamp((t - .5) / 1.3, 0, 1), an = [2.35, 2.35 + PI * 150 / 180]; an.forEach((q, i) => { const E = [70, 60][i], r = f * 2.05 * k; if (f < 1) L.packet(g, cx + cos(q) * r, cy - sin(q) * r, -q, 2.16, still ? 0 : m.t, small); else { const n = 5; for (let j = -2; j <= 2; j++) { const b = q + j * .055, hh = (M.EC[1] - M.EC[0]) * k * [1, .62, .3][abs(j)]; pen.line(g, [[cx + cos(b) * M.EC[0] * k, cy - sin(b) * M.EC[0] * k], [cx + cos(b) * (M.EC[0] * k + hh), cy - sin(b) * (M.EC[0] * k + hh)]], '#e0a000', small ? 3 : 6); } pen.line(g, [[cx, cy], [cx + cos(q) * 2 * k, cy - sin(q) * 2 * k]], 'rgba(224,160,0,.6)', small ? 1.6 : 2.4, [6, 5]); pen.text(g, `${E} GeV`, cx + cos(q) * 1.15 * k + (small ? 0 : 6), cy - sin(q) * 1.15 * k - (small ? 11 : 18), px, {halo: 5, w: 600, c: '#8a6200'}); } });
    if (f < .12) { pen.dot(g, cx, cy, small ? 10 : 18, 'rgba(31,127,76,.25)'); pen.ball(g, cx, cy, small ? 6 : 11, OKC); } else pen.dot(g, cx, cy, small ? 3 : 5, C.ink);
    /* 다시 셈한 질량의 분포 */
    const X = x0 + a + gap, B = T - a - gap, l = X + (small ? 14 : 34), r = X + B - (small ? 12 : 26), tp = y0 + (small ? 40 : 76), bt = y1 - (small ? 33 : 56), V = q => mix(l, r, (q - 105) / 45); card(g, X, y0, B, H); const bg = q => exp(-(q - 105) / 24), gr = still ? 1 : run(m, 2.6), n = small ? 22 : 30;
    for (let i = 0; i < n; i++) { const q = 105 + 45 * (i + .5) / n, v = bg(q) * (1 + .035 * sin(i * 5.3) + .025 * cos(i * 9.1)) + .17 * exp(-(((q - 125) / 2.1) ** 2)), hh = (bt - tp) * v * .86 * gr, on = abs(q - 125) < 3.2; pen.box(g, V(105 + 45 * i / n) + .7, bt - hh, (r - l) / n - 1.4, hh, 1, on ? EN : '#c5ced8'); }
    pen.line(g, Array.from({length: 40}, (_, i) => { const q = 105 + 45 * i / 39; return [V(q), bt - (bt - tp) * bg(q) * .86]; }), '#6b7783', small ? 1.6 : 2.4, [6, 4]); pen.line(g, [[l, bt], [r, bt]], '#8b97a2', 1.8); for (const q of [110, 125, 140]) pen.text(g, `${q}`, V(q), bt + (small ? 10 : 16), px, {halo: 0, w: q === 125 ? 600 : 400, c: q === 125 ? C.orangeT : C.soft});
    pen.text(g, '일어난 횟수', l - (small ? 6 : 14), y0 + (small ? 13 : 26), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? '질량 (GeV)' : '광자 둘로 셈한 질량 (GeV/c²)', r, y1 - (small ? 9 : 18), px, {al: 'right', halo: 0, w: 600, c: MASS}); pen.text(g, small ? '솟은 곳' : '여기만 솟았어요', V(125) + (small ? 4 : 10), bt - (bt - tp) * .72, px, {al: 'left', halo: 4, w: 600, c: C.orangeT});
    if (!small) pen.text(g, '모양은 단순하게 그렸어요', r, y0 + 26, 14, {al: 'right', halo: 0, c: C.soft});
  };

  /* ── 2-7. 바꿔 보기와 자취 읽기 문제. o.hide 면 이름을 감춘다 ── */
  const read = (g, w, h, m, o = {}) => {
    const {small, s, fs} = m, kind = o.kind ?? kd(s), p = o.p ?? s.p, K = M.KIND[kind], G = wgeo(m), {x0, x1, y0, y1, T, H, k, cx, cy} = G, px = small ? 13 : 16, col = o.hide ? C.ink : KC[kind]; layers(g, m, G);
    const f = still ? 1 : clamp((m.t % 4.6) / 1.9, 0, 1); trace(g, m, cx, cy, k, kind, p, aim(kind, p, K.q ? -Math.sign(M.bend(K.q, p)) * (kind === 4 ? .05 : .16) : .1), f, {c: col}); pen.dot(g, cx, cy, small ? 4 : 7, C.ink); g.restore();
    const lx = x0 + T * (small ? .725 : .74), row = (i, t, v, c) => { const y = y0 + H * (.14 + i * .26); pen.text(g, t, lx, y, small ? 13 : 15, {al: 'left', halo: 3, c: C.soft}); pen.text(g, v, lx, y + (small ? 17 : 27), small ? 14 : 19, {al: 'left', halo: 4, w: 600, c}); };
    if (o.hide) { ['휘는 쪽', '멈춘 곳', '입자'].forEach((t, i) => row(i, t, '?', QC)); } else { row(0, '휘는 쪽', !K.q ? (kind === 5 ? '자취 없음' : '안 휘어요') : K.q > 0 ? '시계 방향' : '반시계 방향', K.q > 0 ? KC[1] : K.q ? KC[0] : C.ink); row(1, '멈춘 곳', ['결정 벽', '결정 벽', '결정 벽', '쇠벽', '끝까지 뚫음', '알 수 없음'][kind], INK); row(2, '입자', KN[kind], KC[kind]); }
    if (!small) pen.text(g, '⊙ 자기장 2 T', x0 + 14, y0 + 22, 15, {al: 'left', halo: 4, w: 600, c: OKC});
  };

  const seek = {
    k: '입자 찾기', nick: '입자 찾기', s: {k: 0, p: 6}, b: {k: 0, p: 6}, act: 'p', cols: '1.62fr .86fr .82fr .9fr',
    n: {
      k: {i: 1, at: [0, .5], n: '지나간 입자', opts: KN, c: C.ink, t: C.ink},
      Z: {at: [1, 0], n: '멈추는 곳', c: '#287d8a', f: s => [2, 2, 2, 3, 4, 5][kd(s)], fmt: v => ['', '', '결정 벽', '쇠벽', '뚫고 나감', '흔적 없음'][round(v)], tag: () => '', plain: 1, e: s => ['가벼워서 금방 빛을 쏟아요', '가벼워서 금방 빛을 쏟아요', '전자와 양전자로 바뀌어요', '강한 힘으로 원자핵에 부딪혀요', '무거워서 빛을 거의 안 내요', '거의 아무것과도 안 부딪혀요'][kd(s)]},
      q: {at: [1, 1], n: '전하', c: OKC, f: s => M.KIND[kd(s)].q, fmt: v => ['−1', '0', '+1'][round(v) + 1], tag: () => '', plain: 1, e: s => (M.KIND[kd(s)].q > 0 ? '시계 방향으로 휘어요' : M.KIND[kd(s)].q ? '반시계 방향으로 휘어요' : '휘지 않아요')},
      p: {i: 1, at: [2, 0], n: '운동량', u: 'GeV/c', min: 1, max: 20, step: 1, x0: 0, c: EN, t: C.orangeT},
      R: {at: [3, 1], n: '휘는 반지름', c: QC, d: 1, f: s => (M.KIND[kd(s)].q ? M.radius(s.p) : 0), fmt: v => (v ? num(v, 1) : '곧아요'), un: s => (M.KIND[kd(s)].q ? 'm' : ''), tag: (s, b) => (M.KIND[kd(s)].q && kd(s) === kd(b) && abs(s.p - b.p) > .01 ? Flow.times(s.p / b.p) : ''), e: s => (M.KIND[kd(s)].q ? `${tint(C.orangeT, num(s.p))} ÷ (0.3 × 2 T)` : '전하가 없어서 안 휘어요')},
    },
    l: [['k', 'Z'], ['k', 'q'], ['q', 'R'], ['p', 'R']],
    steps: [
      {
        k: '예상', h: '우리 몸을 끝까지 쪼개면<br>몇 가지 알갱이가 남을까요?', p: '몸에는 산소, 탄소, 수소처럼 여러 원소가 있어요. 더 쪼갤 수 없을 때까지 나누면 물질을 이루는 알갱이는 몇 가지일까요?',
        s: {k: 0, p: 6}, show: [], lit: [], fix: 1, ui: {chain: 1}, ask: ['3가지', '12가지', '원소의 수만큼'],
        a: {h: '위 쿼크, 아래 쿼크,<br>전자 셋이면 돼요', show: [], ui: {chain: 2}, p: ['맞아요. 몸도 돌도 별도 이 셋을 모으는 방법만 달라요.', '물질을 이루는 기본 입자는 모두 12가지가 맞아요. 그런데 우리 몸에는 그 가운데 셋만 있으면 돼요.', '원소가 달라도 속은 같아요. 양성자와 중성자의 수만 다르고, 그 속은 두 가지 쿼크예요.']},
      },
      {
        k: '세 층', h: '전하가 같은 넷이<br>더 무겁게 되풀이돼요', p: '맨 위 줄이면 지금의 세상이 돼요. 아래 두 줄은 무거운 사촌이고, 대부분 금방 위 줄로 바뀌어요. 공이 클수록 무거워요. 눌러서 살펴보세요. 이 지도를 <b>표준 모형</b>이라고 해요.',
        s: {k: 0, p: 6}, show: [], lit: [], fix: 1, ui: {shelf: 1},
      },
      {
        k: '휘는 쪽', h: '휘는 쪽은 전하의 부호,<br>휜 정도는 운동량이에요', p: '전자와 양전자는 전하만 반대라 서로 반대로 휘어요. 운동량이 2에서 6으로 3배가 되니 반지름도 3배예요. <b>R = p/(0.3B)</b>',
        s: {k: 0, p: 6}, b: {k: 0, p: 2}, show: ['q', 'R'], lit: ['p', 'q', 'R'], fix: 1, ui: {curve: 1},
      },
      {
        k: '여러 벽', h: '입자마다<br>멈추는 벽이 달라요', p: '전자와 광자는 결정 벽에서, 양성자는 쇠벽에서 부서져 멈춰요. 뮤온은 끝까지 뚫고 나가요. 중성미자는 아무 흔적도 남기지 않아요. 실제 검출기를 단순하게 꾸며 그렸어요.',
        s: {k: 0, p: 6}, show: ['Z'], lit: ['k', 'Z'], fix: 1, ui: {five: 1},
      },
      {
        k: '빈자리', h: '안 보이는 입자는<br>모자란 운동량으로 알아요', p: '정면으로 부딪친 뒤 옆으로 튀는 운동량은 모두 더해 0이어야 해요. 보이는 자취를 이었는데 처음으로 돌아오지 않으면, 그 틈만큼 중성미자가 가져간 거예요.',
        s: {k: 5, p: 6}, show: [], lit: [], fix: 1, ui: {balance: 1},
      },
      {
        k: '힉스', h: '2012년, 125 GeV에서<br>새 입자를 찾았어요', p: '힉스 입자는 생기자마자 부서져요. 튀어나온 광자 둘의 에너지로 부서지기 전의 질량을 되돌려 셈하니 125 GeV 근처만 솟았어요. 기본 입자가 질량을 갖는 까닭을 알려 준 마지막 조각이에요.',
        s: {k: 2, p: 6}, show: [], lit: [], fix: 1, ui: {higgs: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => ['전자는 결정 벽에서<br>멈춰요', '양전자는 전자와<br>반대로 휘어요', '광자는 자취 없이<br>결정 벽에서 터져요', '양성자는 쇠벽까지<br>들어가요', '뮤온은 끝까지<br>뚫고 나가요', '중성미자는 아무 흔적도<br>남기지 않아요'][kd(s)], p: '입자와 운동량을 바꿔 보세요. 전하가 있으면 휘고, 부딪히는 상대에 따라 멈추는 벽이 달라요. 자기장은 안쪽 추적기에만 있다고 꾸몄어요.',
        s: {k: 3, p: 3}, b: {k: 3, p: 6}, ui: {},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 자취를 남긴<br>입자는 무엇일까요?', p: '자기장은 화면에서 나오는 쪽이에요. 이 자기장에서 전자는 반시계 방향으로 휘었어요.',
            s: {k: 0, p: 6}, b: {k: 0, p: 6}, show: [], lit: [], fix: 1, keep: 1, ui: {quiz: 1}, after: {quiz: 2}, ask: ['전자', '양전자', '뮤온'], ok: 1,
            yes: '맞았어요.<br>양전자예요', yp: '결정 벽에서 멈췄으니 전자나 양전자예요. 전자와 반대인 시계 방향으로 휘었으니 전하가 +인 양전자예요.',
            why: ['멈춘 벽은 맞아요. 휜 방향을 전자와 견줘 보세요.', '', '뮤온이라면 벽을 모두 뚫고 바깥 판에도 자취를 남겨요.'],
          },
          {
            h: '점에 꼭 맞는 자취가 되게<br>운동량을 맞추세요', p: '동그라미는 전자가 지나가며 남긴 신호예요.',
            s: {k: 0, p: 2}, b: {k: 0, p: 2}, show: [], fix: ['k'], ui: {match: 1}, btn: '확인하기', ok: ({s}) => s.p === 6, after: {match: 2},
            yes: '맞았어요.<br>6 GeV/c예요', yp: '이때 반지름이 6 ÷ (0.3 × 2) = 10 m예요. 실제 검출기도 이렇게 곡선을 맞춰서 운동량을 재요.',
            no: ({s}) => (s.p < 6 ? '너무 많이 휘었어요. 더 빠른 전자예요.' : '덜 휘었어요. 조금 느린 전자예요.'),
          },
          {
            h: '2 T 자기장에서 반지름 5 m로<br>휜 입자의 운동량은?', p: '전하의 크기는 전자와 같아요. R = p/(0.3B)를 써 보세요.',
            s: {k: 4, p: 3}, b: {k: 4, p: 3}, show: [], lit: [], fix: 1, keep: 1, ui: {num: 1}, after: {num: 2}, ask: ['0.75 GeV/c', '3 GeV/c', '8.3 GeV/c'], ok: 1,
            yes: '맞았어요.<br>3 GeV/c예요', yp: 'p = 0.3 × 2 × 5 = 3이에요. 자기장이 셀수록 작은 원으로 휘어서 빠른 입자도 잴 수 있어요.',
            why: ['0.3에 5를 곱하고 2로 나눴어요. 자기장이 세면 같은 반지름이라도 운동량이 커요.', '', '5를 0.3과 2로 나눈 값이에요. 그건 운동량이 5일 때의 반지름이에요.'],
          },
          {
            h: '뮤온은 왜 두꺼운 벽을<br>끝까지 뚫을까요?', p: '전자와 전하도 같고 겪는 힘도 같아요. 전자는 결정 벽에서 바로 멈춰요.',
            s: {k: 4, p: 6}, b: {k: 4, p: 6}, show: [], lit: [], fix: 1, keep: 1, ui: {}, after: {}, ask: ['207배 무거워서', '전하가 없어서', '크기가 훨씬 작아서'], ok: 0,
            yes: '맞았어요.<br>무거워서예요', yp: '가벼운 전자는 원자핵 곁에서 크게 꺾이며 빛을 쏟아 금방 에너지를 잃어요. 무거운 뮤온은 잘 꺾이지 않아 빛을 거의 내지 않아요.',
            why: ['', '자기장에서 휘고 자취도 남겼어요. 전하가 있다는 뜻이에요.', '둘 다 크기를 잴 수 없을 만큼 작아요. 전자와 다른 점을 찾아보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.pick = '1-2'; },
    knobs(m) { if (!m.ui.shelf) return []; const G = sgeo(m), l = [], lx = G.x0 + (m.small ? 4 : 12), hh = G.H - G.sb - G.gap; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) l.push({id: `${j}-${i}`, x: lx + G.cw * (i + .5), y: G.y0 + G.hd + G.ch * (j + .5), w: G.cw / 2, h: G.ch / 2}); for (let j = 0; j < 4; j++) l.push({id: `f${j}`, x: G.X + G.B / 2, y: G.y0 + G.hd + (hh - G.hd) * (.125 + .25 * j), w: G.B / 2, h: hh * .12}); return l; },
    grab(m, id) { m.mem.pick = id; },
    touch(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, m);
      if (ui.chain) return chain(g, w, h, m, ui.chain > 1);
      if (ui.shelf) return shelf(g, w, h, m);
      if (ui.curve) return curve(g, w, h, m);
      if (ui.match) return curve(g, w, h, m, {match: 1, hide: ui.match < 2});
      if (ui.five) return five(g, w, h, m);
      if (ui.balance) return balance(g, w, h, m);
      if (ui.higgs) return higgs(g, w, h, m);
      if (ui.quiz) return read(g, w, h, m, {kind: 1, p: 6, hide: ui.quiz < 2});
      if (ui.num) return arcs(g, w, h, m, ui.num > 1);
      read(g, w, h, m);
    },
  };
  /* 문제: 반지름 5 m 인 원의 일부 */
  const arcs = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), T = x1 - x0, H = y1 - y0, px = small ? 13 : 17; card(g, x0, y0, T, H); g.save(); g.beginPath(); g.roundRect(x0, y0, T, H, 12); g.clip(); const R = H * .82, cx = x0 + T * .3, cy = y1 - H * .07, k = R / 5;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const x = x0 + T * (i + .5) / 9, y = y0 + H * (j + .5) / 5; g.beginPath(); g.arc(x, y, small ? 3.4 : 5.5, 0, 7); g.strokeStyle = 'rgba(31,127,76,.35)'; g.lineWidth = 1.2; g.setLineDash([]); g.stroke(); pen.dot(g, x, y, small ? 1.1 : 1.9, 'rgba(31,127,76,.45)'); }
    const P = q => [cx + R * cos(q), cy - R * sin(q)]; pen.line(g, Array.from({length: 60}, (_, i) => P(mix(-.2, 2.9, i / 59))), 'rgba(31,127,76,.3)', 2, [6, 6]); const f = still ? 1 : clamp((m.t % 4) / 2, 0, 1), A = []; for (let i = 0; i <= 40; i++) A.push(P(mix(.1, .1 + 1.15 * f, i / 40))); pen.line(g, A, KC[4], small ? 3 : 5); const e = A[40], q = .1 + 1.15 * f; pen.ball(g, ...e, small ? 6 : 10, KC[4]); pen.arrow(g, e[0], e[1], e[0] - sin(q) * (small ? 28 : 56), e[1] - cos(q) * (small ? 28 : 56), EN, small ? 3.4 : 6);
    pen.dot(g, cx, cy, small ? 3 : 5, C.ink); const c = P(.62); pen.line(g, [[cx, cy], c], QC, small ? 2 : 3); pen.chip(g, '5 m', (cx + c[0]) / 2, (cy + c[1]) / 2, fs, {c: QC}); g.restore(); pen.text(g, '⊙ 자기장 2 T', x1 - (small ? 8 : 20), y0 + (small ? 13 : 26), px, {al: 'right', halo: 4, w: 600, c: OKC}); if (open) pen.chip(g, '0.3 × 2 × 5 = 3 GeV/c', x1 - (small ? 8 : 20), y1 - (small ? 18 : 34), fs, {al: 'right', c: C.orangeT, W: w});
  };
  Flow.add('G4-12', {parts: [quarksP, seek]});
})();
