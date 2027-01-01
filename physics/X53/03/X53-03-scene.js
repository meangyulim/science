/* X53-03 사각 장벽의 투과율: ① 투과율 셈(정확한 식과 어림한 식, 벽보다 높은 에너지, 공명) ② 알파 붕괴(쿨롱 벽을 얇은 네모 벽으로 잘라 곱하기).
   에너지는 파랑, 벽은 주황, 파동은 자주, 투과율은 초록. 채운 넓이는 |ψ|². 계산은 X53-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X53_03;
  const {min, max, abs, floor, round, ceil, PI, sqrt, log10, cos, sin} = Math;
  const EN = C.blue, WALL = C.orange, WT = C.orangeT, WV = C.plum, TR = C.green, HI = '#8a5a2c', GREY = '#8b97a2', AX = '#9aa6b3';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => { const Z = K[K.length - 1][0], u = ((t % Z) + Z) % Z; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', up = n => (n < 0 ? '⁻' : '') + String(abs(n)).split('').map(c => SUP[c]).join('');
  const sci = (v, d = 1) => { let e = floor(log10(v)), q = v / 10 ** e; if (+q.toFixed(d) >= 10) { q /= 10; e++; } return `${num(q, d)} × 10${up(e)}`; };
  const pc = v => (v >= .9995 ? '100%' : v >= .1 ? `${num(v * 100)}%` : v >= .001 ? `${trim(v * 100, v >= .01 ? 1 : 2)}%` : sci(v));
  /* 위첨자가 든 글: 첨자를 작게 올려 직접 그린다 */
  const txt = (g, t, x, y, px, o = {}) => {
    const q = t.split(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/).filter(Boolean).map(v => (/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/.test(v) ? [v.replace(/./g, c => (c === '⁻' ? '−' : SUP.indexOf(c))), px * .68, -px * .36] : [v, px, 0]));
    const W = q.map(([v, z]) => { g.font = pen.F(z, o.w); return g.measureText(v).width; }), all = W.reduce((a, b) => a + b, 0); let X = o.al === 'right' ? x - all : o.al === 'left' ? x : x - all / 2;
    q.forEach(([v, z, d], i) => { pen.text(g, v, X, y + d, z, {...o, al: 'left'}); X += W[i]; });
  };
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f1f1f8', '#fcfcfe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 4, 0); s.addColorStop(0, 'rgba(252,252,254,1)'); s.addColorStop(1, 'rgba(252,252,254,0)'); g.fillStyle = '#fcfcfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 74, h); }
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,55,100,.14)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const clip = (g, x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  const brick = (g, x0, x1, y0, y1) => { const s = g.createLinearGradient(x0, 0, x1, 0); s.addColorStop(0, 'rgba(232,154,84,.62)'); s.addColorStop(.5, 'rgba(247,199,143,.5)'); s.addColorStop(1, 'rgba(232,154,84,.62)'); pen.box(g, x0, y0, max(1.5, x1 - x0), y1 - y0, min(3, max(.1, (x1 - x0) / 3)), s); };

  /* ── 1. 네모난 벽과 전자 ── */
  const lay = (m, full) => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 12), y1 = h - (small ? 4 : 16), W = x1 - x0;
    return {x0, x1, y0, y1, xr: full ? x1 : x0 + W * (small ? .5 : .5), gx: x0 + W * (small ? .5 : .5) + (small ? 6 : 16)};
  };
  let memo = {};
  const solve = (E, V, a) => { const k = `${E},${V},${a}`; if (memo.k !== k) { const w = M.wave(E, V, a); let pk = 0; for (let i = 0; i <= 60; i++) { const z = w.at(-.85 + (.85 + a) * i / 60); pk = max(pk, z[0] ** 2 + z[1] ** 2); } w.pk = sqrt(pk); memo = {k, w}; } return memo.w; };
  /* 위: 에너지 그림 위의 파동(실수부). 아래: 확률 |ψ|² 을 채운 넓이 */
  const wallView = (g, m, G, E, V, a, o = {}) => {
    const {small} = m, {x0, xr, y0, y1} = G, px = small ? 13 : 15, H = y1 - y0, by = y0 + H * .62, top = y0 + (small ? 22 : 44), ev = (by - top) / max(E * 1.35, V * 1.25), nm = (xr - x0) / 2.1, ox = x0 + nm * .85, X = v => ox + v * nm, Y = e => by - e * ev;
    const Q = solve(E, V, a), t = still ? .4 : m.t * 2.2, low = E >= V, am = max(3, min(small ? 15 : 34, E * ev * .45, (Y(E) - y0 - 6) / Q.pk, low ? (E * ev - (small ? 20 : 30)) / 2 : 99)), pb = y1 - (small ? 18 : 28), ph = (pb - by - (small ? 8 : 16)) / max(4.1, Q.pk ** 2);
    card(g, x0, y0, xr - x0, H, small ? 8 : 12);
    const R = [], I = [];
    for (let x = x0 + 2; x <= xr - 2; x += 2) { const z = Q.at((x - ox) / nm); R.push([x, Y(E) - am * (z[0] * cos(t) + z[1] * sin(t))]); I.push([x, pb - ph * (z[0] ** 2 + z[1] ** 2)]); }
    clip(g, x0, y0, xr - x0, H, () => {
      brick(g, X(0), X(a), Y(V), by); pen.box(g, X(0), by, max(1.5, a * nm), pb - by, 0, 'rgba(240,176,110,.16)');
      pen.line(g, [[x0, by], [xr, by]], AX, 1.6);
      pen.line(g, [[x0, Y(E)], [xr, Y(E)]], EN, small ? 1.2 : 1.6, [6, 6]);
      pen.area(g, [[x0 + 2, pb], ...I, [xr - 2, pb]], 'rgba(160,58,148,.28)'); pen.line(g, I, WV, small ? 1.4 : 2); pen.line(g, [[x0, pb], [xr, pb]], AX, 1.4);
      pen.line(g, R, WV, small ? 2.2 : 3.6);
      if (o.seam) for (const c of [0, a]) {   // 두 면에서 값과 기울기가 이어진다
        const d = .012, p = Q.at(c - d), q = Q.at(c + d), f = z => z[0] * cos(t) + z[1] * sin(t), v = -am * (f(p) + f(q)) / 2, sl = -am * (f(q) - f(p)) / (2 * d * nm), L = (small ? 20 : 46) / sqrt(1 + sl * sl);
        pen.line(g, [[X(c) - L, Y(E) + v - sl * L], [X(c) + L, Y(E) + v + sl * L]], TR, small ? 2 : 3.2); pen.dot(g, X(c), Y(E) + v, small ? 3.6 : 6.5, TR);
      }
    });
    pen.text(g, small ? `|ψ|²` : '발견될 확률 |ψ|²', x0 + (small ? 6 : 14), y1 - (small ? 9 : 14), px, {al: 'left', halo: 0, c: WV});
    if (!still) pen.text(g, '느린 화면', xr - (small ? 6 : 14), y1 - (small ? 9 : 14), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
    pen.text(g, `벽 ${num(V, 1)} eV`, X(a / 2), low ? by - (small ? 9 : 14) : Y(V) - (small ? 9 : 15), px, {c: WT, w: 600, halo: 4});
    pen.text(g, `${small ? '' : '전자 '}${num(E, abs(E * 10 - round(E * 10)) > .05 ? 2 : 1)} eV`, x0 + (small ? 6 : 14), low ? by - (small ? 9 : 14) : max(y0 + 12, Y(E) - am * Q.pk - (small ? 9 : 14)), px, {al: 'left', c: EN, w: 600, halo: 4});
    if (o.width) { const y = by + (small ? 11 : 20); const out = X(a) + (small ? 62 : 84) < xr; pen.text(g, `${num(a, 2)} nm`, out ? X(a) + (small ? 6 : 12) : X(a / 2), y, px, {al: out ? 'left' : 'center', c: WT, w: 600, halo: 4}); }
    return {X, Y, by, pb, xr};
  };
  /* 투과율의 로그 그래프(가로: 벽의 폭). on = 어림한 식을 얼마나 그릴까 */
  const logT = (g, m, G, E, V, a, o = {}) => {
    const {small} = m, {gx, x1, y0, y1} = G, px = small ? 13 : 15, L = gx + (small ? 34 : 54), R = x1 - (small ? 8 : 20), T0 = y0 + (small ? 26 : 50), B = y1 - (small ? 20 : 36), lo = -2 * max(2, ceil(-log10(M.T(min(E, V - .01), V, 1)) / 2 - .05)), X = v => L + (R - L) * v, Y = v => T0 + (B - T0) * v / lo, st = lo < -8 ? 4 : 2;
    card(g, gx, y0, x1 - gx, y1 - y0, small ? 8 : 12);
    for (let e = 0; e >= lo; e -= st) { pen.line(g, [[L, Y(e)], [R, Y(e)]], e ? '#e9edf3' : AX, 1.2); txt(g, e ? `10${up(e)}` : '1', L - (small ? 4 : 8), Y(e), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[L, T0], [L, B]], AX, 1.4);
    for (const v of [0, .5, 1]) pen.text(g, v === 1 ? '1 nm' : trim(v, 1), X(v) - (v === 1 ? (small ? 8 : 6) : 0), B + (small ? 11 : 18), px, {halo: 0, c: C.soft});
    pen.text(g, '투과율', gx + (small ? 6 : 16), y0 + (small ? 12 : 22), px, {al: 'left', halo: 0, c: TR, w: 600});
    const cv = (f, z, n = 90) => { const P = []; for (let i = 0; i <= n; i++) { const v = z * i / n, q = f(E, V, v); if (q > 0) P.push([X(v), Y(log10(q))]); } return P; };
    clip(g, L, y0 + (small ? 18 : 34), R - L + 10, B - y0, () => {
      if (o.ap && E < V) pen.line(g, cv(M.Tap, 1), WALL, small ? 2 : 3, [7, 5]);
      pen.line(g, cv(M.T, 1), o.part ? '#d5e6db' : TR, small ? 2.6 : 4.4); if (o.part) pen.line(g, cv(M.T, a), TR, small ? 2.6 : 4.4);
    });
    if (o.ap && E < V) { const y = y0 + (small ? 12 : 22); pen.line(g, [[R - (small ? 62 : 118), y], [R - (small ? 42 : 88), y]], WALL, small ? 2 : 3, [7, 5]); pen.text(g, small ? '어림' : '어림한 식', R, y, px, {al: 'right', halo: 0, c: WT, w: 600}); }
    return {X, Y, L, R, B, T0, lo, dot: () => pen.dot(g, X(a), Y(log10(M.T(E, V, a))), small ? 5 : 8, TR)};
  };
  /* 투과율과 에너지 */
  const linT = (g, m, G, E, V, a, part) => {
    const {small} = m, {gx, x1, y0, y1} = G, px = small ? 13 : 15, L = gx + (small ? 38 : 56), R = x1 - (small ? 8 : 20), T0 = y0 + (small ? 34 : 62), B = y1 - (small ? 20 : 36), X = v => L + (R - L) * v / 12, Y = v => B - (B - T0) * v;
    card(g, gx, y0, x1 - gx, y1 - y0, small ? 8 : 12);
    pen.box(g, L, T0, X(V) - L, B - T0, 0, 'rgba(247,199,143,.28)');
    for (const v of [0, .5, 1]) { pen.line(g, [[L, Y(v)], [R, Y(v)]], v ? '#e3e8ef' : AX, 1.2); pen.text(g, `${v * 100}%`, L - (small ? 3 : 8), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [0, 4, 8, 12]) pen.text(g, v === 12 ? (small ? '12' : '12 eV') : `${v}`, X(v) - (v === 12 ? 6 : 0), B + (small ? 11 : 18), px, {halo: 0, c: C.soft});
    const cv = z => { const P = []; for (let i = 1; i <= 150; i++) { const v = z * i / 150; P.push([X(v), Y(M.T(v, V, a))]); } return P; };
    pen.line(g, cv(12), part ? '#d5e6db' : TR, small ? 2.6 : 4.4); if (part) pen.line(g, cv(E), TR, small ? 2.6 : 4.4);
    pen.text(g, '투과율', gx + (small ? 6 : 16), y0 + (small ? 12 : 22), px, {al: 'left', halo: 0, c: TR, w: 600});
    pen.text(g, small ? '벽' : '벽보다 낮음', (L + X(V)) / 2, T0 + (small ? 13 : 20), px, {halo: 0, c: WT});
    pen.dot(g, X(E), Y(M.T(E, V, a)), small ? 5 : 8, TR);
    return {X, Y};
  };
  /* 폭이 다른 벽 둘에 전자를 똑같이 보낸다 */
  const lanes = (g, m, G, done) => {
    const {small} = m, {x0, x1, y0, y1} = G, H = (y1 - y0 - (small ? 6 : 14)) / 2, W = x1 - x0, px = small ? 13 : 16, nm = W * .28, xw = x0 + W * .4;
    [.3, .6].forEach((a, i) => {
      const y = y0 + i * (H + (small ? 6 : 14)), cy = y + H * .52, n = round(M.T(2, 5, a) * 1e4), xe = xw + a * nm;
      card(g, x0, y, W, H, small ? 8 : 12); brick(g, xw, xe, y + (small ? 18 : 34), y + H - (small ? 6 : 12));
      pen.text(g, `${num(a, 1)} nm`, (xw + xe) / 2, y + (small ? 10 : 19), px, {halo: 0, w: 600, c: WT});
      if (!i && !still) pen.text(g, '느린 화면', x0 + (small ? 7 : 16), y + (small ? 10 : 19), small ? 13 : 14, {al: 'left', halo: 0, c: C.soft});
      /* 줄지어 오는 전자 */
      for (let k = 0; k < (small ? 9 : 15); k++) { const sp = (xw - x0 - 14) / (small ? 9 : 15), u = ((k + (still ? 0 : m.t * 1.4)) % (small ? 9 : 15)), x = x0 + 8 + u * sp, row = (k % 3 - 1) * H * .2; g.save(); g.globalAlpha = clamp(u, 0, 1) * clamp((small ? 9 : 15) - u, 0, 1); pen.ball(g, x, cy + row, small ? 3.6 : 6, EN); g.restore(); }
      if (!done) { pen.text(g, '?', (xe + x1) / 2, cy, small ? 28 : 46, {halo: 0, w: 600, c: C.soft}); return; }
      const cols = small ? 24 : 32, s = min((x1 - (x0 + W * .62)) / (cols + 1), (H - (small ? 30 : 60)) / 8.5), gx = x1 - s * (cols + 1), gy = y + (small ? 24 : 46), show = still ? n : min(n, ceil(m.t * n / 3));
      for (let k = 0; k < show; k++) pen.dot(g, gx + (k % cols + .5) * s, gy + (floor(k / cols) + .5) * s, max(1.6, s * .36), TR);
      pen.text(g, small ? `1만 개 중 ${n}개` : `전자 10,000개 중 ${n}개`, x1 - (small ? 6 : 16), y + (small ? 11 : 22), px, {al: 'right', halo: 0, w: 600, c: TR});
    });
  };
  /* 0.1 nm 마다 한 계단 */
  const stairs = (g, m, G, E, V) => {
    const {small} = m, a = still ? .6 : key(m.t, [[0, .2], [.6, .2], [1.4, .3], [1.9, .3], [2.7, .4], [3.2, .4], [4, .5], [4.5, .5], [5.3, .6], [8, .6], [8.6, .2]]), px = small ? 13 : 15;
    wallView(g, m, G, E, V, a, {width: 1});
    const Q = logT(g, m, G, E, V, a, {part: 1}), {X, Y} = Q;
    [.2, .3, .4, .5].forEach((v, i) => { const on = clamp((a - v) / .1, 0, 1); if (on <= 0) return; const y = Y(log10(M.T(E, V, v))), z = Y(log10(M.T(E, V, v + .1))); g.save(); g.globalAlpha = on; pen.line(g, [[X(v), y], [X(v + .1), y], [X(v + .1), mix(y, z, on)]], WT, small ? 1.6 : 2.6); if (on > .9 && (!small || i % 2)) pen.text(g, `÷ ${num(M.T(E, V, v) / M.T(E, V, v + .1), 1)}`, X(v + .1) + (small ? 5 : 9), (y + z) / 2, px, {al: 'left', w: 600, c: WT}); g.restore(); });
    Q.dot();
  };
  const draw1 = (g, w, h, m) => {
    const {s, ui, small} = m, own = m.mem.own || still, px = small ? 13 : 16;
    room(g, w, h, m);
    if (ui.lanes) return lanes(g, m, lay(m), ui.lanes > 1);
    const G = lay(m, ui.seam);
    if (ui.stairs) return stairs(g, m, G, s.E, s.V);
    let {E, V, a} = s;
    if (ui.thin && !own) a = key(m.t, [[0, .6], [.5, .6], [3.6, .05], [5.4, .05], [6.6, .6], [7, .6]]);
    if (ui.rise && !own) E = key(m.t, [[0, 2], [.5, 2], [3.4, 6], [7, 6], [8, 2]]);
    if (ui.reso && !own) E = key(m.t, [[0, 5.6], [.4, 5.6], [3, s.E], [7.4, s.E], [8.2, 5.6]]);
    a = max(a, .02);
    const q = wallView(g, m, G, E, V, a, {seam: ui.seam, width: ui.thin || ui.free || ui.hunt});
    if (ui.seam) { pen.chip(g, small ? '들어옴 + 되돌아옴' : '들어온 파동 + 되돌아온 파동', q.X(-.45), G.y0 + (small ? 12 : 24), px, {c: WV, W: w}); pen.chip(g, '너머로 나간 파동', q.X(.3) + (G.xr - q.X(.3)) / 2, G.y0 + (small ? 12 : 24), px, {c: TR, W: w}); return; }
    if (ui.hunt) { card(g, G.gx, G.y0, G.x1 - G.gx, G.y1 - G.y0); const c = (G.gx + G.x1) / 2, H = G.y1 - G.y0; pen.text(g, '벽 속 물결 하나의 길이', c, G.y0 + H * .2, px, {halo: 0, c: C.soft}); pen.text(g, '1.0 nm', c, G.y0 + H * .36, small ? 20 : 30, {halo: 0, w: 600, c: WV}); const L = (G.x1 - G.gx) * .7, P = [], t = still ? 0 : m.t * 1.6; for (let i = 0; i <= 80; i++) P.push([c - L / 2 + L * i / 80, G.y0 + H * .62 - (small ? 16 : 34) * sin(2 * PI * i / 80) * cos(t)]); pen.line(g, P, WV, small ? 2.4 : 4); pen.span(g, c - L / 2, G.y0 + H * .83, c + L / 2, G.y0 + H * .83, WV, 2.2, 5); return; }
    if (ui.same) { card(g, G.gx, G.y0, G.x1 - G.gx, G.y1 - G.y0); const c = (G.gx + G.x1) / 2, H = G.y1 - G.y0; pen.text(g, 'E = V₀ 이면', c, G.y0 + H * .3, small ? 15 : 22, {halo: 0, w: 600, c: EN}); pen.text(g, '벽 속 κ = 0', c, G.y0 + H * .48, small ? 15 : 22, {halo: 0, w: 600, c: WT}); pen.text(g, ui.same > 1 ? `투과율 ${pc(M.T(E, V, a))}` : '투과율 ?', c, G.y0 + H * .68, small ? 17 : 26, {halo: 0, w: 600, c: TR}); return; }
    if (E > V && !ui.thin && !ui.log) {
      const Q = linT(g, m, G, E, V, a, ui.rise), T = M.T(E, V, a);
      if (!ui.rise || E > 5.9) txt(g, pc(T), T > .8 ? min(Q.X(E), G.x1 - 36) : Q.X(E) + (small ? 9 : 16), Q.Y(T) + (T > .8 ? (small ? -14 : -20) : small ? 6 : 8), small ? 14 : 18, {al: T > .8 ? 'center' : 'left', w: 600, c: TR});
    } else if (ui.rise) linT(g, m, G, E, V, a, 1);
    else {
      const Q = logT(g, m, G, E, V, a, {ap: ui.ap}); Q.dot();
      const T = M.T(E, V, a), A2 = M.Tap(E, V, a), y = Q.Y(Q.lo) - (small ? 14 : 28);
      if (ui.ap && E < V) pen.text(g, `어림 ÷ 정확 = ${num(A2 / T, 2)}`, Q.L + (small ? 4 : 12), y, small ? 13 : 17, {al: 'left', w: 600, c: WT});
    }
  };
  const ord = s => M.T(s.E, s.V, s.a), ka = s => M.kap(s.E, s.V) * s.a;
  const one = {
    k: '투과율 셈', nick: '네모난 벽의 투과율', s: {E: 2, V: 5, a: .3}, b: {E: 2, V: 5, a: .3}, act: 'a', cols: '1fr 1.2fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '에너지 E', u: 'eV', d: 2, fmt: v => trim(v, 2), min: .5, max: 12, step: .05, c: EN, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '벽 높이 V₀', u: 'eV', d: 1, fmt: v => trim(v, 1), min: 1, max: 8, step: .5, c: HI, tag: () => ''},
      a: {i: 1, at: [0, 2], n: '벽의 폭 a', u: 'nm', d: 2, min: .05, max: 1, step: .05, c: WALL, t: WT, tag: () => ''},
      K: {at: [1, .5], n: '벽 속에서 κa', d: 2, c: WV, f: ka, lo: () => 0, tag: () => '', e: s => `5.12 × √${s.E > s.V ? `(${tint(EN, trim(s.E, 2))} − ${tint(HI, trim(s.V, 1))})` : `(${tint(HI, trim(s.V, 1))} − ${tint(EN, trim(s.E, 2))})`} × ${tint(WT, trim(s.a, 2))}`},
      T: {at: [2, .5], n: '투과율 T', c: TR, f: ord, fmt: pc, lo: () => 0, hi: () => 1, tag: () => '', e: s => (s.E < s.V ? (ka(s) > 1 ? `어림한 식으로는 ${pc(M.Tap(s.E, s.V, s.a))}` : 'κa가 1보다 작아 어림은 못 써요') : '나머지는 되돌아와요')},
    },
    l: [['E', 'K', '모자란(남는) 만큼'], ['V', 'K', ''], ['a', 'K', '폭에 비례'], ['K', 'T', s => (s.E < s.V ? '지수로 줄어요' : '물결처럼 오르내려요')]],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '벽의 폭이 두 배가 되면<br>지나가는 전자는 몇 분의 1?', p: '에너지가 2 eV인 전자를 높이 5 eV의 네모난 벽으로 보내요. 벽의 폭만 0.3 nm와 0.6 nm로 달라요.',
        s: {E: 2, V: 5, a: .3}, show: [], fix: 1, ui: {lanes: 1}, ask: ['약 2분의 1', '약 4분의 1', '약 200분의 1'],
        a: {h: '185개에서 1개로<br>약 200분의 1이 돼요', show: [], ui: {lanes: 2}, p: ['폭에 반비례하지 않아요. 전자 10,000개 가운데 185개가 지나가던 것이 1개쯤으로 줄어요.', '제곱보다도 훨씬 빨리 줄어요. 전자 10,000개 가운데 185개가 지나가던 것이 1개쯤이 돼요.', '맞아요. 전자 10,000개 가운데 185개가 지나가던 것이 1개쯤이 돼요.']},
        go: '왜 이렇게 빨리 줄까요?',
      },
      {
        k: '잇기', h: '벽의 두 면에서<br>높이와 기울기가 이어져요', p: '초록 점이 벽의 두 면이고 초록 선이 그곳의 기울기예요. 양쪽에서 꺾이지 않게 이으면 되돌아온 파동과 나간 파동의 크기가 하나로 정해져요. 그래서 투과율을 정확히 셀 수 있어요. 시간은 아주 느리게 보여 줘요.',
        s: {E: 2, V: 5, a: .3}, show: ['K'], lit: ['K'], fix: 1, ui: {seam: 1},
      },
      {
        k: '0.1 nm', h: '0.1 nm 두꺼워질 때마다<br>약 6분의 1이 돼요', p: '세로축은 한 칸이 100배인 로그 눈금이에요. 같은 폭마다 같은 배수로 줄어드니 곧은 선이 돼요. 벽이 전자의 에너지보다 3 eV 높을 때 κ는 1 nm에 8.9이고, 0.1 nm마다 e<sup>−1.8</sup>배예요.',
        s: {E: 2, V: 5, a: .6}, show: ['K', 'T'], lit: ['a', 'K', 'T'], fix: 1, ui: {stairs: 1},
      },
      {
        k: '어림', h: '두꺼운 벽은 어림해도 되지만<br>얇은 벽은 안 돼요', p: '주황 점선은 뒷면에서 되돌아오는 몫을 무시한 어림한 식이에요. κa가 2를 넘으면 정확한 값과 거의 겹쳐요. 벽이 아주 얇으면 어림한 값이 1을 넘어 버려요.',
        s: {E: 2, V: 5, a: .05}, show: ['K', 'T'], lit: ['a', 'T'], fix: 1, ui: {thin: 1, ap: 1, log: 1},
      },
      {
        k: '더 높게', h: '에너지가 벽보다 높아도<br>일부는 되돌아와요', p: '에너지를 2 eV에서 6 eV로 올려요. 벽은 5 eV이니 공이라면 모두 넘어가요. 전자는 벽의 두 면에서 파동이 조금씩 되돌아와서 55%만 지나가요.',
        s: {E: 6, V: 5, a: .4}, b: {E: 2, V: 5, a: .4}, show: ['K', 'T'], lit: ['E', 'T'], fix: 1, ui: {rise: 1},
      },
      {
        k: '공명', h: '벽 속에 반 물결이 딱 맞으면<br>모두 지나가요', p: '7.35 eV에서는 벽 속 물결의 절반이 벽의 폭 0.4 nm와 같아요. 앞면과 뒷면에서 되돌아온 파동이 서로 지워요. 그래서 벽 앞의 확률에 있던 물결무늬가 사라져 평평해져요. <b>공명 투과</b>라고 해요.',
        s: {E: 7.35, V: 5, a: .4}, b: {E: 6, V: 5, a: .4}, show: ['K', 'T'], lit: ['E', 'K', 'T'], fix: 1, ui: {reso: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `폭 ${num(s.a, 2)} nm인 벽의<br>투과율은 ${pc(ord(s))} 정도예요`, p: ({s}) => (s.E < s.V ? 'E가 V₀보다 작으면 <b>T = 1 ÷ (1 + V₀² sinh²(κa) ÷ 4E(V₀ − E))</b>예요. 두꺼운 벽에서는 16E(V₀ − E)/V₀² × e<sup>−2κa</sup>로 어림해요.' : 'E가 V₀보다 크면 sinh이 sin으로 바뀌어요. <b>T = 1 ÷ (1 + V₀² sin²(ka) ÷ 4E(E − V₀))</b>이고, ka가 π의 정수배이면 모두 지나가요.'),
        s: {E: 2, V: 5, a: .4}, b: {E: 2, V: 5, a: .3}, ui: {free: 1, ap: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '폭이 0.1 nm 늘 때마다<br>투과율은 몇 분의 1이 될까요?', p: '벽이 전자의 에너지보다 4 eV 높고 충분히 두꺼워요. κ는 1 nm에 5.12 × √4 = 10.2예요. e ≈ 2.72로 셈해 보세요.',
            s: {E: 1, V: 5, a: .5}, b: {E: 1, V: 5, a: .5}, show: [], fix: 1, ui: {seam: 1}, after: {seam: 0, stairs: 1}, then: m => { m.t = 0; }, ask: ['약 3분의 1', '약 8분의 1', '약 10분의 1'], ok: 1,
            yes: '맞았어요. 약 8분의 1이에요', yp: '투과율은 e의 −2κa제곱에 비례해요. 2 × 10.2 × 0.1 = 2.05이고, e의 2.05제곱은 약 7.8이에요.',
            why: ['파동의 크기 ψ가 줄어든 몫이에요. 투과율은 크기의 제곱이에요.', '', 'κ가 10.2라고 해서 10분의 1은 아니에요. 지수에 2κ × 0.1을 넣어 보세요.'],
          },
          {
            h: '전자가 모두 지나가는<br>벽의 폭을 맞추세요', p: '벽은 8 eV, 전자는 9.5 eV예요. 벽 속에서 물결 하나의 길이는 1.0 nm예요. 벽의 폭 막대를 옮기고 확인을 눌러 보세요.',
            s: {E: 9.5, V: 8, a: .3}, b: {E: 9.5, V: 8, a: .3}, show: [], fix: ['E', 'V'], ui: {hunt: 1}, after: {hunt: 0}, btn: '확인', ok: ({s}) => ord(s) > .99,
            yes: '맞았어요. 모두 지나가요', yp: '반 물결 0.5 nm가 벽 속에 정수 개 들어가면 돼요. 그래서 0.5 nm와 1.0 nm에서 투과율이 100%예요.',
            no: ({s}) => `${num(s.a, 2)} nm에서는 ${pc(ord(s))}만 지나가요. 벽 속에 물결의 절반이 몇 개 들어가는지 세어 보세요.`,
          },
          {
            h: '에너지가 벽의 높이와<br>꼭 같으면 투과율은?', p: 'E와 V₀가 모두 5 eV이고 벽의 폭은 0.4 nm예요. 정확한 식에서 κ가 0으로 갈 때를 생각해 보세요.',
            s: {E: 5, V: 5, a: .4}, b: {E: 5, V: 5, a: .4}, show: [], fix: 1, ui: {same: 1}, after: {same: 2}, ask: ['0%', '100%', '0%와 100% 사이'], ok: 2,
            yes: '맞았어요. 약 16%예요', yp: 'κ가 작으면 sinh(κa)는 κa와 같아져서 분모의 V₀ − E와 지워져요. T = 1 ÷ (1 + 5.12² × 5 × 0.4² ÷ 4) = 0.16이에요.',
            why: ['식의 분모에 V₀ − E가 있지만 sinh²(κa)도 함께 0으로 가요. 둘을 나눠 보세요.', '높이가 같아도 벽은 있어요. 1에 더해지는 몫이 0이 되는지 살펴보세요.', ''],
          },
        ],
      },
    ],
    draw: draw1,
  };
  /* ── 2. 알파 붕괴 ── */
  const AL = C.red, NU = C.blue, UR = WT, PO = C.plum, [U, P] = ['U', 'Po'].map(i => M.REAL.find(q => q.id === i));
  /* 초의 로그값을 읽기 쉬운 말로 */
  const tm = l => {
    const v = 10 ** l, n2 = x => (x >= 100 ? num(round(x / 10) * 10) : x >= 10 ? num(x) : num(x, 1)), y = v / M.YEAR;
    if (v < 1e-3) return `${v < 1e-7 ? num(v * 1e6, 2) : n2(v * 1e6)} μs`; if (v < 1) return `${n2(v * 1e3)} ms`; if (v < 60) return `${n2(v)}초`; if (v < 3600) return `${n2(v / 60)}분`; if (v < 86400) return `${n2(v / 3600)}시간`;
    if (y < 1) return `${n2(v / 86400)}일`; if (y < 1e4) return `${n2(y)}년`; if (y < 1e8) return `${n2(y / 1e4)}만 년`; if (y < 1e12) return `${n2(y / 1e8)}억 년`; return `${sci(y, 0)}년`;
  };
  const p10 = l => (round(l) ? `10${up(round(l))}` : '1');
  const nucleus = (g, x, y, r) => { for (let i = 0; i < 19; i++) { const q = i ? (i < 7 ? 1 : 2) : 0, n = q === 1 ? 6 : 12, a = i * 2 * PI / n + q * .4, R = r * .36 * q; pen.ball(g, x + R * cos(a), y + R * sin(a), r * .26, i % 5 < 2 ? '#d98a80' : '#9fb0c6'); } };
  const alpha = (g, x, y, r) => { const q = r * .55; pen.ball(g, x - q, y - q * .8, r * .72, AL); pen.ball(g, x + q, y + q * .8, r * .72, AL); pen.ball(g, x + q, y - q * .8, r * .72, '#7d8b9b'); pen.ball(g, x - q, y + q * .8, r * .72, '#7d8b9b'); };
  /* 벽 앞뒤를 오가는 삼각파(−1 … 1) */
  const saw = u => { const v = ((u % 2) + 2) % 2; return v < 1 ? v * 2 - 1 : 3 - v * 2; };
  /* 위치 에너지 그림: 왼쪽 우물이 핵, 오른쪽으로 내려가는 언덕이 전기력의 벽 */
  const pot = (g, m, bx, E, Z, o = {}) => {
    const {small} = m, {x0, x1, y0, y1} = bx, px = small ? 13 : 15, L = x0 + (small ? 6 : 14), R = x1 - (small ? 6 : 16), T0 = y0 + (small ? 24 : 46), B = y1 - (small ? 20 : 34), rm = o.rm || 72, k = (R - L) / (rm + 12), X = r => L + (r + 12) * k, Y = e => B - (B - T0) * e / 30, b = M.exit(E, Z), H = M.coul(Z, M.R0);
    card(g, x0, y0, x1 - x0, y1 - y0, small ? 8 : 12);
    const C1 = []; for (let i = 0; i <= 90; i++) { const r = M.R0 + (rm - M.R0) * i / 90; C1.push([X(r), Y(M.coul(Z, r))]); }
    const W = [[X(M.R0), Y(E)], [X(M.R0), Y(H)]]; for (let i = 1; i <= 60; i++) { const r = M.R0 + (b - M.R0) * i / 60; W.push([X(r), Y(M.coul(Z, r))]); }
    if (o.fill !== 0) pen.area(g, W, 'rgba(240,176,110,.5)');
    pen.area(g, [[X(-12), Y(E)], [X(-12), Y(H * .85)], [X(-M.R0), Y(H)], [X(-M.R0), Y(E)]], 'rgba(240,176,110,.5)');
    pen.line(g, [[X(-12), Y(H * .85)], [X(-M.R0), Y(H)], [X(-M.R0), B], [X(M.R0), B], [X(M.R0), Y(H)], ...C1.slice(1)], WALL, small ? 2.4 : 4);
    pen.line(g, [[X(-M.R0), B], [R, B]], AX, 1.4);
    pen.line(g, [[X(-M.R0), Y(E)], [R, Y(E)]], EN, small ? 1.3 : 2, [6, 6]);
    pen.text(g, '핵', X(0), B + (small ? 10 : 17), px, {halo: 0, c: C.soft, w: 600});
    if (o.axis !== 0) for (const r of [20, 40, 60]) if (r < rm) pen.text(g, r === 60 ? '60 fm' : `${r}`, X(r), B + (small ? 10 : 17), px, {halo: 0, c: C.soft});
    if (o.slow !== 0 && !still) pen.text(g, '느린 화면', small && o.axis !== 0 ? X(30) : R, B + (small ? 10 : 17), small ? 13 : 14, {al: small && o.axis !== 0 ? 'center' : 'right', halo: 0, c: C.soft});
    if (o.ball !== 0) { const u = still ? .5 : m.t * (o.hz || .9), v = saw(u), q = small ? 5 : 9, hit = 1 - min(1, abs(abs(v) - 1) * 5); if (hit > 0) { const X2 = X(M.R0 * (v > 0 ? 1 : -1)); g.save(); g.globalAlpha = hit * .5; pen.dot(g, X2, Y(E), q * 2, '#ffd0a0'); g.restore(); } alpha(g, X(0) + v * (M.R0 * k - q * 1.3), Y(E), q); }
    return {X, Y, b, H, L, R, T0, B, k};
  };
  const box2 = m => { const {w, h, A, small} = m; return {x0: A.x0 + (small ? 4 : 10), x1: w - (small ? 6 : 24), y0: A.y0 + (small ? 0 : 12), y1: h - (small ? 4 : 16)}; };
  /* 시간의 로그 눈금 위에 두 핵 */
  const ruler = (g, m, B, on) => {
    const {small} = m, px = small ? 13 : 15, L = B.x0 + (small ? 22 : 50), R = B.x1 - (small ? 22 : 50), X = l => L + (R - L) * (l + 8) / 27, y = mix(B.y0, B.y1, .56);
    card(g, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0, small ? 8 : 12);
    pen.line(g, [[L, y], [R, y]], AX, small ? 2 : 3);
    const K = [[-6, '백만분의 1초'], [0, '1초'], [log10(M.YEAR), '1년'], [log10(1.38e10 * M.YEAR), '우주의 나이']];
    K.forEach(([l, n], i) => { if (small && i === 0) n = '1 μs'; pen.line(g, [[X(l), y - 6], [X(l), y + 6]], C.soft, 2); pen.text(g, n, X(l) - (i === 3 && small ? 14 : 0), y + (small ? 17 : 26), px, {halo: 0, c: C.soft}); });
    [[U, UR, -1], [P, PO, 1]].forEach(([q, c, d]) => { const x = X(mix(0, log10(q.t), on)), yy = y - (small ? 24 : 50); pen.line(g, [[x, y], [x, yy]], c, small ? 2 : 3); pen.dot(g, x, y, small ? 5 : 8, c); if (on > .9) { const al = d < 0 ? 'right' : 'left', tx = d < 0 ? R + (small ? 14 : 30) : L - (small ? 14 : 30); pen.text(g, q.n, tx, yy - (small ? 26 : 44), px + (small ? 0 : 2), {al, halo: 0, w: 600, c}); pen.text(g, d < 0 ? '약 45억 년' : '약 0.3 μs', tx, yy - (small ? 9 : 18), px + (small ? 0 : 3), {al, halo: 0, w: 600, c}); } });
    if (on > .9) pen.text(g, small ? '같은 간격마다 같은 배수인 눈금' : '오른쪽으로 갈수록 같은 간격마다 같은 배수로 길어지는 눈금', (L + R) / 2, B.y1 - (small ? 13 : 30), px, {halo: 0, c: C.soft});
  };
  /* 두 핵을 나란히 */
  const twins = (g, m, B) => { const c = (B.x0 + B.x1) / 2, q = m.small ? 3 : 8; [[U, UR, {...B, x1: c - q}], [P, PO, {...B, x0: c + q}]].forEach(([n, c1, b]) => { pot(g, m, b, n.E, n.z, {axis: 0}); pen.text(g, n.n, b.x1 - (m.small ? 7 : 16), b.y0 + (m.small ? 12 : 24), m.small ? 13 : 17, {al: 'right', halo: 0, w: 600, c: c1}); pen.text(g, `${num(n.E, 2)} MeV`, b.x1 - (m.small ? 7 : 16), b.y0 + (m.small ? 30 : 50), m.small ? 13 : 16, {al: 'right', halo: 0, c: EN, w: 600}); }); };
  /* 얇은 네모 벽으로 잘라 하나씩 곱한다 */
  const cut = (g, m, B, E, Z) => {
    const {small} = m, n = 12, px = small ? 13 : 16, Q = pot(g, m, B, E, Z, {fill: 0}), {X, Y} = Q, S = M.slices(E, Z, n), on = still ? n : key(m.t, [[0, 0], [.4, 0], [5.4, n], [9, n], [9.4, 0]]);
    let sum = 0;
    S.forEach((q, i) => { const a = clamp(on - i, 0, 1); pen.line(g, [[X(q.r - q.w / 2), Y(E)], [X(q.r - q.w / 2), Y(q.V)], [X(q.r + q.w / 2), Y(q.V)], [X(q.r + q.w / 2), Y(E)]], 'rgba(217,119,38,.45)', 1.2); if (a > 0) { g.save(); g.globalAlpha = a; pen.box(g, X(q.r - q.w / 2) + 1, Y(q.V), q.w * Q.k - 2, max(1, Y(E) - Y(q.V)), 1, i % 2 ? '#f2b27c' : '#eda063'); g.restore(); sum += q.lg * a; } });
    const i = clamp(floor(on), 0, n - 1), tx = B.x1 - (small ? 8 : 20), y = B.y0 + (small ? 14 : 30);
    txt(g, on < n ? `벽 ${i + 1}: × 10${up(round(S[i].lg))}` : '벽 12개를 모두 곱하면', tx, y, px, {al: 'right', halo: 0, c: WT});
    txt(g, on < n ? `지금까지 ${p10(sum)}` : `투과율 ${p10(sum)}`, tx, y + (small ? 21 : 36), small ? 15 : 24, {al: 'right', halo: 0, w: 600, c: on < n ? C.soft : TR});
  };
  /* 에너지와 반감기: 실제 핵과 모형 */
  const chart = (g, m, B, s, o = {}) => {
    const {small} = m, px = small ? 13 : 15, L = B.x0 + (small ? 62 : 96), R = B.x1 - (small ? 10 : 26), T0 = B.y0 + (small ? 24 : 46), Bt = B.y1 - (small ? 20 : 36), X = e => L + (R - L) * (e - 3.8) / 5.4, Y = l => T0 + (Bt - T0) * (22 - l) / 32, n = M.REAL.length, on = still || !o.grow ? n : key(m.t, [[0, 0], [.3, 0], [3.6, n], [8.2, n], [8.6, 0]]);
    card(g, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0, small ? 8 : 12);
    for (const [l, t] of [[log10(1e9 * M.YEAR), '10억 년'], [log10(1e3 * M.YEAR), '천 년'], [log10(86400), '하루'], [0, '1초'], [-6, '1 μs']]) { pen.line(g, [[L, Y(l)], [R, Y(l)]], '#e6ebf2', 1.2); pen.text(g, t, L - (small ? 5 : 10), Y(l), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[L, T0], [L, Bt], [R, Bt]], AX, 1.4);
    for (const e of [4, 5, 6, 7, 8, 9]) pen.text(g, e === 9 && !small ? '9 MeV' : `${e}`, X(e), Bt + (small ? 11 : 18), px, {halo: 0, c: C.soft});
    for (const [z, c] of [[90, 'rgba(189,98,24,.75)'], [82, 'rgba(160,58,148,.7)']]) { const P = []; for (let i = 0; i <= 80; i++) { const e = 3.9 + 5.2 * i / 80, l = M.lgHalf(e, z); if (l < 21.5 && l > -9) P.push([X(e), Y(l)]); } pen.line(g, P, c, small ? 2 : 3); }
    M.REAL.forEach((q, i) => { const a = clamp(on - i, 0, 1); if (!a) return; const x = X(q.E), y = Y(log10(q.t)), id = q.id, c = id === 'U' ? UR : id ? PO : C.ink; g.save(); g.globalAlpha = a; pen.dot(g, x, y, small ? 4.5 : 7.5, '#fff'); pen.dot(g, x, y, small ? 3.4 : 6, c); if (id === 'U') pen.text(g, q.n, X(4.55), Y(19.8), px, {al: 'left', halo: 0, w: 600, c}); else if (id) pen.text(g, q.n, x - (small ? 10 : 18), y + (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c}); g.restore(); });
    pen.text(g, 'Z = 90', X(7.3), Y(M.lgHalf(7.3, 90)) - (small ? 14 : 24), px, {al: 'left', halo: 0, c: UR}); pen.text(g, 'Z = 82', X(6.3), Y(M.lgHalf(6.3, 82)) + (small ? 14 : 24), px, {al: 'right', halo: 0, c: PO});
    pen.text(g, small ? '점: 실제, 선: 모형' : '점은 실제 핵, 선은 이 모형', R, B.y0 + (small ? 12 : 22), px, {al: 'right', halo: 0, c: C.soft});
    if (o.me) { const l = clamp(M.lgHalf(s.E, s.Z), -9, 21.5); pen.dot(g, X(s.E), Y(l), small ? 6 : 10, TR); }
    return {X, Y};
  };
  const draw2 = (g, w, h, m) => {
    const {s, ui, small} = m, B = box2(m), own = m.mem.own || still, px = small ? 13 : 16;
    room(g, w, h, m);
    if (ui.twins) return twins(g, m, B);
    if (ui.ruler) return ruler(g, m, B, still ? 1 : ease((m.t - .2) / 2.2));
    if (ui.cut) return cut(g, m, B, s.E, s.Z);
    if (ui.chart) return chart(g, m, B, s, {grow: ui.chart > 1, me: ui.me});
    let E = s.E, Z = s.Z;
    if (ui.swap && !own) { const k = key(m.t, [[0, 0], [.8, 0], [3.4, 1], [6.8, 1], [7.8, 0]]); E = mix(U.E, P.E, k); Z = mix(U.z, P.z, k); }
    const Q = pot(g, m, B, E, Z, {hz: ui.knock ? 1.4 : .8, slow: ui.knock ? 0 : 1, ball: ui.out > 1 ? 0 : 1}), {X, Y} = Q, rx = B.x1 - (small ? 8 : 20), ty = B.y0 + (small ? 14 : 30);
    pen.text(g, `${num(E, 2)} MeV`, X(0), Y(E) - (small ? 16 : 28), px, {w: 600, c: EN, halo: 0});
    if (ui.knock) { pen.text(g, '1초에 두드리는 횟수', rx, ty, px, {al: 'right', halo: 0, c: C.soft}); txt(g, ui.knock > 1 ? '약 10²¹번' : `약 ${sci(M.knock(E), 0)}번`, rx, ty + (small ? 21 : 36), small ? 16 : 26, {al: 'right', halo: 0, w: 600, c: AL}); pen.text(g, small ? '아주 느린 화면' : '아주 느리게 보여 줘요', rx, ty + (small ? 42 : 68), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); return; }
    if (ui.hill) {
      const r = still ? 20 : key(m.t, [[0, M.R0 + .3], [.8, M.R0 + .3], [4.6, Q.b - .3], [6.6, Q.b - .3], [7.4, M.R0 + .3]]), v = M.coul(Z, r), y = Y(E);
      if (y - Y(v) > 4) pen.arrow(g, X(r), y, X(r), Y(v), WT, small ? 3 : 5); pen.dot(g, X(r), Y(v), small ? 4 : 7, WT);
      pen.text(g, `모자란 에너지 ${num(max(0, v - E), 1)} MeV`, rx, ty, small ? 14 : 20, {al: 'right', halo: 0, w: 600, c: WT});
      pen.text(g, small ? `꼭대기 ${num(Q.H, 1)} MeV` : `꼭대기 높이 ${num(Q.H, 1)} MeV`, rx, ty + (small ? 20 : 32), px, {al: 'right', halo: 0, c: C.soft});
    }
    if (ui.out) { pen.text(g, '나온 뒤 에너지', rx, ty, px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, ui.out > 1 ? `${num(E, 2)} MeV` : '?', rx, ty + (small ? 21 : 36), small ? 17 : 26, {al: 'right', halo: 0, w: 600, c: EN}); if (ui.out > 1) { const k = still ? .5 : m.t % 3 / 3, x = mix(X(Q.b), X(72), k); alpha(g, x, Y(E), small ? 5 : 9); } return; }
    if (ui.hill || ui.swap || ui.free || ui.hunt) {
      const y = Y(E) + (small ? 7 : 12), t = `벽의 두께 ${num(Q.b - M.R0)} fm`; pen.span(g, X(M.R0) + 2, y, X(Q.b), y, WT, small ? 1.8 : 2.6, small ? 4 : 6);
      if (small) pen.text(g, t, rx, ui.hunt ? ty : ty + 42, px, {al: 'right', halo: 0, c: WT, w: 600}); else pen.text(g, t, X(M.R0) + 12, y + 17, px, {al: 'left', halo: 0, c: WT, w: 600});
    }
    if (ui.swap || ui.free) { pen.text(g, '한 번 두드려 나올 확률', rx, ty, px, {al: 'right', halo: 0, c: C.soft}); txt(g, p10(M.lgP(E, Z)), rx, ty + (small ? 21 : 36), small ? 17 : 27, {al: 'right', halo: 0, w: 600, c: TR}); }
  };
  const two = {
    k: '알파 붕괴', nick: '우라늄과 폴로늄', s: {E: 4.27, Z: 90}, b: {E: 4.27, Z: 90}, act: 'E', cols: '1fr 1.15fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '알파의 에너지', u: 'MeV', d: 2, min: 4, max: 9, x0: 4, step: .01, c: EN, tag: () => ''},
      Z: {i: 1, at: [0, 1], n: '남은 핵의 전하 Z', d: 0, min: 80, max: 92, x0: 80, step: 1, c: HI, tag: () => ''},
      P: {at: [1, .5], n: '나올 확률(지수)', c: TR, f: s => M.lgP(s.E, s.Z), fmt: v => p10(v), lo: () => -45, hi: () => 0, tag: () => '', e: s => `두께 ${tint(WT, num(M.exit(s.E, s.Z) - M.R0) + ' fm')}인 벽을 한 번 두드릴 때`},
      H: {at: [2, .5], n: '반감기(모형)', c: C.plum, f: s => M.lgHalf(s.E, s.Z), fmt: tm, lo: () => -9, hi: () => 26, tag: () => '', e: s => `0.69 ÷ (1초에 ${sci(M.knock(s.E), 0)}번 × ${tint(TR, p10(M.lgP(s.E, s.Z)))})`},
    },
    l: [['E', 'P', '높을수록 벽이 얇아져요'], ['Z', 'P', '클수록 벽이 높아져요'], ['P', 'H', '확률에 반비례']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '에너지가 두 배 남짓이면<br>반감기는 몇 배나 다를까요?', p: '우라늄-238과 폴로늄-212의 핵은 알파 입자를 내보내며 붕괴해요. 나오는 에너지는 4.27 MeV와 8.95 MeV예요. 전기력이 만든 언덕이 벽이 돼요.',
        s: {E: 4.27, Z: 90}, show: [], fix: 1, ui: {twins: 1}, ask: ['두 배쯤', '백만 배쯤', '10²⁰배보다 더'],
        a: {h: '45억 년과 0.3 μs,<br>10²³배 넘게 달라요', show: [], ui: {ruler: 1}, p: ['두 배가 아니에요. 실제 반감기는 약 45억 년과 약 0.3 μs(100만분의 0.3초)예요.', '그보다 훨씬 더 달라요. 실제 반감기는 약 45억 년과 약 0.3 μs(100만분의 0.3초)예요.', '맞아요. 실제 반감기는 약 45억 년과 약 0.3 μs(100만분의 0.3초)예요.']},
        go: '무엇이 이런 차이를 낼까요?',
      },
      {
        k: '두드림', h: '알파 입자는 핵 속에서<br>벽을 수없이 두드려요', p: '핵 속에서 알파 입자가 양쪽 벽 사이를 오간다고 봐요. 너비 18 fm를 빛의 약 5% 빠르기로 오가니 1초에 약 8 × 10²⁰번 부딪쳐요. 핵 속의 바닥은 평평하다고 단순하게 본 모형이에요.',
        s: {E: 4.27, Z: 90}, show: [], fix: 1, ui: {knock: 1},
      },
      {
        k: '벽', h: '벽의 꼭대기는 29 MeV,<br>알파 입자는 4.27 MeV예요', p: '핵력은 9 fm에서 끝나고 그 밖에서는 전기력이 밀어내요. 멀어질수록 언덕이 낮아져서, 61 fm까지 나가야 알파 입자의 에너지와 같아져요. 그 사이가 모두 벽이에요.',
        s: {E: 4.27, Z: 90}, show: [], lit: [], fix: 1, ui: {hill: 1},
      },
      {
        k: '자르기', h: '휜 벽은 얇은 네모 벽으로<br>잘라서 곱해요', p: '벽 하나하나는 앞에서 본 네모난 벽이에요. 벽마다 e<sup>−2κ × 폭</sup>을 구해 차례로 곱해요. 12개로만 잘라도 10⁻³⁹이 나와요. 더 잘게 잘라도 거의 같아요.',
        s: {E: 4.27, Z: 90}, show: ['P'], lit: ['P'], fix: 1, ui: {cut: 1},
      },
      {
        k: '견주기', h: '에너지가 두 배 남짓이면<br>벽은 3분의 1로 얇아져요', p: '우라늄-238에서 폴로늄-212로 바꿔요. 벽의 두께가 52 fm에서 17 fm로 줄고 모자란 에너지도 작아져요. 둘 다 지수에 들어가서 확률은 10⁻³⁹에서 10⁻¹⁴으로 껑충 뛰어요.',
        s: {E: 8.95, Z: 82}, b: {E: 4.27, Z: 90}, show: ['P'], lit: ['E', 'Z', 'P'], fix: 1, ui: {swap: 1},
      },
      {
        k: '실제와', h: '두드리는 횟수에 확률을 곱하면<br>실제 반감기와 비슷해요', p: '점은 실제 핵 아홉 가지이고 선은 이 모형이에요. 여덟은 열 배 안에서, 폴로늄-210은 스무 배쯤 어긋나요. 핵의 크기를 모두 9 fm로 두고 알파 입자가 처음부터 있다고 본 모형이지만, 10²³배의 차이는 잘 설명해요.',
        s: {E: 4.27, Z: 90}, show: ['P', 'H'], lit: ['P', 'H'], fix: 1, ui: {chart: 2},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.E, 2)} MeV이면<br>반감기가 ${tm(M.lgHalf(s.E, s.Z))}쯤이에요`, p: '알파의 에너지와 핵의 전하를 바꿔 보세요. 투과율은 <b>P = e<sup>−2∫κ dr</sup></b>, 반감기는 <b>0.69 ÷ (두드리는 횟수 × P)</b>예요. 모형이라 실제와 열 배쯤 다를 수 있어요.',
        s: {E: 5, Z: 90}, b: {E: 4.27, Z: 90}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1초에 10²¹번 두드리고<br>확률이 10⁻³⁸이면 반감기는?', p: '한 번 두드릴 때 빠져나올 확률이 10⁻³⁸이에요. 반감기는 0.69를 1초에 빠져나올 확률로 나눈 값이고, 1년은 약 3.2 × 10⁷초예요.',
            s: {E: 4.27, Z: 90}, b: {E: 4.27, Z: 90}, show: [], fix: 1, keep: 1, ui: {knock: 2}, after: {knock: 0, chart: 1}, ask: ['약 2억 년', '약 20억 년', '약 7 × 10¹⁶년'], ok: 1,
            yes: '맞았어요. 약 20억 년이에요', yp: '1초에 빠져나올 확률은 10²¹ × 10⁻³⁸ = 10⁻¹⁷이에요. 0.69 ÷ 10⁻¹⁷ = 6.9 × 10¹⁶초이고, 3.2 × 10⁷로 나누면 약 2.2 × 10⁹년이에요.',
            why: ['자릿수를 하나 놓쳤어요. 6.9 × 10¹⁶을 3.2 × 10⁷로 다시 나눠 보세요.', '', '초로 셈한 값이에요. 년으로 바꿔 보세요.'],
          },
          {
            h: '반감기가 1분에서 10분 사이인<br>에너지를 맞추세요', p: '남은 핵의 전하는 82예요. 지금 7.00 MeV에서는 1초도 못 버텨요. 알파의 에너지 막대를 옮기고 확인을 눌러 보세요.',
            s: {E: 7, Z: 82}, b: {E: 7, Z: 82}, show: ['P'], fix: ['Z'], keep: 1, ui: {hunt: 1}, after: {hunt: 0, chart: 1, me: 1}, btn: '확인', ok: ({s}) => { const l = M.lgHalf(s.E, 82); return l > log10(60) && l < log10(600); },
            yes: ({s}) => `맞았어요.<br>${num(s.E, 2)} MeV에서 ${tm(M.lgHalf(s.E, 82))}쯤이에요`, yp: '실제로 폴로늄-218은 6.11 MeV의 알파 입자를 내고 반감기가 약 3분이에요. 에너지가 1 MeV만 커져도 반감기는 만분의 1쯤이 돼요.',
            no: ({s}) => `${num(s.E, 2)} MeV에서는 ${tm(M.lgHalf(s.E, 82))}쯤이에요. ${M.lgHalf(s.E, 82) < 2 ? '더 오래 버티게 벽을 두껍게 해 보세요.' : '더 빨리 나오게 벽을 얇게 해 보세요.'}`,
          },
          {
            h: '벽을 빠져나온 알파 입자의<br>에너지는 얼마일까요?', p: '우라늄-238의 벽은 꼭대기가 29 MeV이고, 핵 속 알파 입자의 에너지는 4.27 MeV예요.',
            s: {E: 4.27, Z: 90}, b: {E: 4.27, Z: 90}, show: [], fix: 1, keep: 1, ui: {out: 1}, after: {out: 2}, then: m => { m.t = 0; }, ask: ['약 29 MeV', '4.27 MeV', '거의 0'], ok: 1,
            yes: '맞았어요. 4.27 MeV예요', yp: '벽을 넘지도 부수지도 않았으니 에너지는 처음과 같아요. 꼭대기에서 밀려 나왔다면 29 MeV여야 하는데, 재어 보면 4.27 MeV예요. 그래서 터널 효과라는 것을 알았어요.',
            why: ['꼭대기에 올라갔다가 굴러 내려온 것으로 센 값이에요. 그만한 에너지를 어디서 얻었을까요?', '', '벽을 지나며 줄어드는 것은 에너지가 아니라 발견될 확률이에요.'],
          },
        ],
      },
    ],
    draw: draw2,
  };

  Flow.add('X53-03', {parts: [one, two]});
})();
