/* X22-03 전류 밀도와 유동 속도: ① 느린 전자(전등과 19시간, 가득 찬 관, 1초 토막, 가는 곳, 제멋대로 나는 무리, 1 m 겨루기) ② 부딪히며 가기(드루데 모형, 톱니 그래프, 온도, 구리와 규소).
   1부의 도선 그림은 굵기와 빠르기를 같은 눈금으로 그려 실제 빠르기로 흐른다. 전자(−)는 푸른색이고 전류와 반대쪽으로 간다. 계산은 X22-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X22_03;
  const {min, max, abs, floor, ceil, round, PI, sin, cos, sqrt, hypot, atan2} = Math, TAU = PI * 2;
  const CUR = C.blue, WID = '#a8581f', DEN = '#3f7f86', VEL = C.orange, VELT = C.orangeT, TIM = '#6b5a9c', EF = C.plum, HEAT = C.red, FREE = C.green, NEG = '#2f6fc4', POS = '#d2443a', GREY = '#8b97a2';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '249,250,254') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faded = (g, a, f) => { if (a <= .004) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const el = (g, x, y, r, star) => { pen.dot(g, x, y, r, NEG); pen.line(g, [[x - r * .52, y], [x + r * .52, y]], '#fff', max(1.1, r * .3)); if (star) ring(g, x, y, r + 2.5, '#f0b400', max(2, r * .34)); };
  const ion = (g, x, y, r) => { pen.dot(g, x, y, r, '#e9a79b'); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#b2402f', max(1, r * .2)); pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#b2402f', max(1, r * .2)); };
  const room = (g, w, h, desk) => { pen.fade(g, 0, 0, w, h, '#e9eef6', '#fbfcfd'); if (desk) { pen.fade(g, 0, desk, w, h - desk, '#dcc8a6', '#cbb389'); g.fillStyle = '#b89c6e'; g.fillRect(0, desk, w, 2); } };
  /* 고르게 흩은 전자의 자리 */
  const R1 = M.dice(77), SPOT = Array.from({length: 150}, (_, i) => [(i * .754877666 + .02 * R1()) % 1, ((i * .569840291 + .03 * R1()) % 1) * 1.78 - .89, R1()]);

  /* 전구. f 는 밝기 0~1 */
  const bulb = (g, x, y, r, f, dir = 1) => {
    if (f > .02) { const s = g.createRadialGradient(x, y, r * .2, x, y, r * 2.5); s.addColorStop(0, `rgba(255,224,120,${.8 * f})`); s.addColorStop(1, 'rgba(255,224,120,0)'); pen.dot(g, x, y, r * 2.5, s); }
    pen.box(g, x - r * .42, dir > 0 ? y + r * .8 : y - r * 1.7, r * .84, r * .9, 2, '#8a96a2'); for (let i = 0; i < 3; i++) pen.line(g, [[x - r * .42, y + dir * (r * (1 + i * .26))], [x + r * .42, y + dir * (r * (1.1 + i * .26))]], '#6b7782', max(1, r * .07));
    pen.dot(g, x, y, r, f > .02 ? `rgba(255,243,196,${.55 + .45 * f})` : 'rgba(255,255,255,.85)'); ring(g, x, y, r, f > .3 ? '#e0b040' : '#9fb0bf', max(1.4, r * .09));
    pen.line(g, [[x - r * .26, y + dir * r * .8], [x - r * .32, y], [x - r * .12, y - r * .16], [x + r * .12, y], [x + r * .32, y - r * .16], [x + r * .26, y + dir * r * .8]], f > .02 ? '#f08a1c' : '#76838f', max(1.4, r * .1));
  };
  const cell = (g, x, y, w, h) => { pen.box(g, x + w, y + h * .3, w * .06, h * .4, 1, '#c9a24e'); pen.box(g, x, y, w, h, h * .16, '#3a4650'); pen.box(g, x + w * .66, y, w * .34, h, h * .16, '#d99a3a'); pen.text(g, '+', x + w * .84, y + h * .52, h * .62, {halo: 0, c: '#fff', w: 700}); pen.text(g, '−', x + w * .14, y + h * .52, h * .62, {halo: 0, c: '#fff', w: 700}); };
  const clock = (g, x, y, r, hour, minute) => { pen.dot(g, x, y, r * 1.08, '#5d6a76'); pen.dot(g, x, y, r, '#fff'); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; pen.line(g, [[x + r * .84 * cos(a), y + r * .84 * sin(a)], [x + r * .94 * cos(a), y + r * .94 * sin(a)]], '#8b97a2', i % 3 ? 1.2 : 2.2); } const H = a => [x + sin(a), y - cos(a)], L = (a, l, c, w) => pen.line(g, [[x, y], [x + sin(a) * r * l, y - cos(a) * r * l]], c, w); if (hour != null) L(hour / 12 * TAU, .52, C.ink, max(2, r * .09)); if (minute != null) L(minute / 60 * TAU, .8, TIM, max(1.6, r * .06)); pen.dot(g, x, y, max(2, r * .08), C.ink); };
  const copper = (g, x0, x1, y, r, cap) => { const s = g.createLinearGradient(0, y - r, 0, y + r); s.addColorStop(0, '#d79a6a'); s.addColorStop(.3, '#f6dcc3'); s.addColorStop(.75, '#eab98f'); s.addColorStop(1, '#c98250'); g.fillStyle = s; g.fillRect(x0, y - r, x1 - x0, r * 2); pen.line(g, [[x0, y - r], [x1, y - r]], '#b06a38', 1.6); pen.line(g, [[x0, y + r], [x1, y + r]], '#a25c2c', 1.6); if (cap) { g.beginPath(); g.ellipse(x1, y, r * .2, r, 0, 0, TAU); g.fillStyle = '#e9b88e'; g.fill(); g.strokeStyle = '#a25c2c'; g.lineWidth = 1.6; g.stroke(); } };

  /* ══ 1. 느린 전자 ══ */
  const J1 = s => M.dens(s.I, s.S), V1 = s => M.drift(s.I, s.S), H1 = s => M.minutes(V1(s)), dia = S => 2 * sqrt(S / PI);
  const hm = v => (v < 99.5 ? num(v) : num(v / 60, v < 600 ? 1 : 0));

  /* 전등까지 5 m */
  const lamp = (g, w, h, m) => {
    const {A, small, ui, t: tt} = m, on = ui.lamp > 1, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * (small ? .1 : .1), x1 = A.x0 + W * (small ? .87 : .88), yt = A.y0 + H * (small ? .31 : .29), yb = A.y0 + H * (small ? .84 : .84), T = 8.6, t = still ? 7 : on ? tt % T : tt % 5, lit = on ? (t > .5 || still) && t < T - .25 : t > 1.4 && t < 4.4, k = on ? clamp((t - .6) / 5.8, 0, 1) : 0, fd = on && !still ? 1 - ease((t - T + .5) / .4) : 1, r = small ? 9 : 16, er = small ? 5 : 8.6, px = small ? 13 : 16; room(g, w, h);
    /* 집의 벽 */
    pen.line(g, [[x0, yt], [x0, yb], [x1, yb], [x1, yt]], '#b87a46', small ? 3 : 5); const sx = x0 + (small ? 24 : 52); copper(g, sx, x1 + (small ? 1.5 : 2.5), yt, r); pen.line(g, [[x0, yt], [sx - (small ? 16 : 34), yt]], '#b87a46', small ? 3 : 5);
    /* 스위치 */
    const q = sx - (small ? 16 : 34), a = lit ? 0 : -.6, L = sx - q; pen.line(g, [[q, yt], [q + L * cos(a), yt + L * sin(a)]], '#c8402f', small ? 3.4 : 6); for (const x of [q, sx]) pen.dot(g, x, yt, small ? 3.4 : 6, C.ink);
    const cw = small ? 66 : 130, ch = small ? 26 : 50; cell(g, A.x0 + W * .47 - cw / 2, yb - ch / 2, cw, ch); bulb(g, x1, mix(yt, yb, small ? .4 : .42), small ? 17 : 32, lit ? 1 : 0);
    /* 관 속의 전자: 모두 같은 빠르기로 */
    const a0 = sx + er * 1.6, a1 = x1 - er * 2.2, n = small ? 11 : 15, D = a1 - a0; faded(g, fd, () => { g.save(); g.beginPath(); g.rect(sx, yt - r, a1 - sx + er * 2, r * 2); g.clip(); for (let i = -n; i < n; i++) { const x = a0 + D * ((i + .5) / n + k); if (x > sx && x < a1 + er) el(g, x, yt + (i % 2 ? .35 : -.35) * r, er * .72); } g.restore(); el(g, a0 + D * k, yt, er, 1); });
    if (!on) pen.chip(g, '이 전자', a0 + (small ? 4 : 2), yt - r - (small ? 15 : 26), px, {al: 'left', c: NEG, W: w}); pen.span(g, a0, yt + r + (small ? 9 : 18), a1, yt + r + (small ? 9 : 18), WID, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '5 m', (a0 + a1) / 2, yt + r + (small ? 9 : 18), px, {c: WID});
    const cx = A.x0 + W * (small ? .47 : .47), cy = mix(yt + r, yb, small ? .5 : .52), cr = small ? 20 : 40; if (on) { clock(g, cx - (small ? 34 : 62), cy, cr, k * 18.9); pen.text(g, `${num(k * 18.9)}시간`, cx + (small ? 0 : 0), cy, small ? 19 : 32, {al: 'left', w: 700, c: TIM}); if (!small) pen.text(g, '시간을 빨리 감아 보여 줘요', x1 - 10, A.y0 + 20, 14, {al: 'right', c: C.soft}); } else pen.text(g, '?', cx, cy, small ? 32 : 58, {w: 700, c: TIM}); veil(g, A.x0, h);
  };
  /* 빈 관과 가득 찬 관 */
  const pipes = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, T = 8.4, t = still ? 3 : m.t % T, x0 = A.x0 + W * (small ? .05 : .07), x1 = A.x0 + W * (small ? .82 : .83), r = small ? 15 : 27, er = small ? 7.5 : 13, px = small ? 13 : 17, t0 = .9, v = (x1 - x0 - er * 2) / 5, go = max(0, t - t0), fd = still ? 1 : min(1, t * 3, (T - t) * 3), n = small ? 13 : 15, gap = (x1 - x0) / n; room(g, w, h);
    [[.3, 0, small ? '비어 있다면' : '전선이 비어 있다면'], [.74, 1, small ? '가득 차 있으니' : '전자로 가득 차 있으니']].forEach(([f, full, s]) => {
      const y = A.y0 + H * f, lit = full ? go > .12 : go * v > x1 - x0 - er * 2; copper(g, x0, x1, y, r); pen.text(g, s, x0, y - r - (small ? 13 : 22), px, {al: 'left', w: 600, c: full ? NEG : C.soft});
      faded(g, fd, () => { g.save(); g.beginPath(); g.rect(x0 - er * 3, y - r, x1 - x0 + er * 3, r * 2); g.clip(); if (full && go > 0 && go < .5) { const q = x0 + (x1 - x0) * go / .35, s2 = g.createLinearGradient(q - 120, 0, q, 0); s2.addColorStop(0, 'rgba(255,214,70,0)'); s2.addColorStop(1, 'rgba(255,214,70,.8)'); g.fillStyle = s2; g.fillRect(x0, y - r, clamp(q - x0, 0, x1 - x0), r * 2); }
        if (full) for (let i = -2 * n; i < n; i++) { const x = x0 + gap * (i + .5) + v * go; if (x > x0 - er && x < x1 + er) el(g, x, y, er, i === -1); } else { const x = min(x0 - gap * .5 + v * go, x1 + er * 2); el(g, x, y, er, 1); } g.restore(); });
      if (full && go * v > gap * .2) faded(g, fd, () => { const q = (go * v / gap + .5) % 1; if (q < .6) el(g, x1 + er * (1 + q * 2), y, er * (1 - q * 1.5)); });
      bulb(g, x1 + (w - x1) * .52, y - (small ? 4 : 8), small ? 17 : 32, lit && fd > .4 ? 1 : 0);
    });
    if (!small) pen.text(g, '노란 물결은 밀라는 신호예요. 실제로는 거의 빛의 속력이에요', x1, h - 22, 14, {al: 'right', c: C.soft}); else pen.text(g, '노란 물결은 밀라는 신호(거의 빛의 속력)', w / 2, h - 11, 13, {c: C.soft}); veil(g, A.x0, h);
  };
  /* 기준면을 지나는 토막. Z 는 1 mm 의 길이(px): 굵기도 빠르기도 같은 눈금 */
  const scale = m => (m.small ? 62 : 128);
  const gate = (g, w, h, m, o = {}) => {
    const {A, small, s} = m, W = w - A.x0, H = h - A.y0, Z = scale(m), S = o.S ?? s.S, I = o.I ?? s.I, r = dia(S) / 2 * Z, v = M.drift(I, S), x0 = A.x0 ? A.x0 - 40 : 0, gx = A.x0 + W * (small ? .24 : .24), cy = A.y0 + H * (small ? .47 : .47), T = 6.6, n = 6, t = still ? 4 : m.t % T, sec = min(n, t), px = small ? 13 : 16, er = small ? 4.6 : 7.6, fd = still ? 1 : min(1, (T - t) * 3), L = v * Z; room(g, w, h); copper(g, x0, w, cy, r);
    if (!o.q) faded(g, fd, () => { for (let i = 0; i < ceil(sec); i++) { const b = gx + L * (sec - i), a = max(gx, b - L), full = sec - i >= 1; g.fillStyle = full ? (i % 2 ? 'rgba(217,100,12,.5)' : 'rgba(217,100,12,.3)') : 'rgba(217,100,12,.16)'; g.fillRect(a, cy - r, max(0, min(b, w) - a), r * 2); } });
    const X1 = w + 30, D = X1 - x0, go = o.q ? 0 : (m.mem.go = still ? 0 : m.t * L); SPOT.forEach(([a, b, c], i) => { if (i >= 64 * sqrt(S / 2.5) * (small ? .7 : 1)) return; const jig = o.q && !still ? 2.2 : 0, x = x0 + (((a * D + go) % D) + D) % D + jig * sin(m.t * (4 + c * 3) + i), y = cy + b * (r - er) + jig * cos(m.t * (5 - c * 2) + i * 2); if (x < w + er) el(g, x, y, er); });
    g.beginPath(); g.ellipse(gx, cy, max(4, r * .16), r + (small ? 4 : 7), 0, 0, TAU); g.strokeStyle = C.ink; g.lineWidth = small ? 2.4 : 4; g.stroke();
    const yy = cy + r + (small ? 15 : 24); if (!o.q && !o.free) { for (let i = 0; i <= 20; i++) { const x = gx + Z * i * .1; if (x < w - 20) pen.line(g, [[x, yy - (small ? 4 : 7)], [x, yy + (i % 5 ? (small ? 0 : 0) : small ? 4 : 6)]], '#6b7782', i % 5 ? 1.1 : 2); if (i % 10 === 0 && x < w - 40) pen.text(g, `${i / 10} mm`, x, yy + (small ? 13 : 18), px, {c: '#4c5965', w: 600}); } }
    return {gx, cy, r, L, v, Z, px, sec, fd, yy};
  };
  const second = (g, w, h, m) => {
    const {A, small} = m, G = gate(g, w, h, m), {gx, cy, r, L, px, sec, fd} = G, y = cy - r - (small ? 13 : 24); if (sec > 1) faded(g, fd, () => { const b = gx + L * sec, a = b - L; pen.span(g, a, y, b, y, VELT, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `1초에 ${num(G.v, 2)} mm`, b + (small ? 8 : 14), y, px, {al: 'left', c: VELT, W: w}); });
    pen.chip(g, small ? `${floor(sec)}초, ${floor(sec) * 10} C` : `${floor(sec)}초 동안 ${floor(sec) * 10} C`, small ? w - 8 : w - 24, cy + r + (small ? 48 : 66), px + (small ? 0 : 2), {al: 'right', c: CUR, W: w}); pen.text(g, small ? '실제 빠르기예요' : '크게 그렸지만 빠르기는 실제 그대로예요. 전류의 방향은 전자와 반대예요', A.x0 + (small ? 8 : 20), h - (small ? 12 : 22), small ? 13 : 14, {al: 'left', c: C.soft}); veil(g, A.x0, h);
  };
  /* 굵기가 바뀌는 도선: 부피를 따라가면 어디서나 1초에 같은 양이 지난다 */
  const NK = (() => { const S = x => 4 - 3 * (ease((x - .3) / .1) - ease((x - .74) / .1)), n = 400, V = [0]; for (let i = 0; i < n; i++) V.push(V[i] + S((i + .5) / n) / n); const all = V[n], at = u => { u = (((u % 1) + 1) % 1) * all; let a = 0, b = n; while (b - a > 1) { const c = (a + b) >> 1; if (V[c] <= u) a = c; else b = c; } return (a + (u - V[a]) / (V[b] - V[a])) / n; }; return {S, at, all}; })();
  const neck = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, Z = small ? 56 : 112, x0 = A.x0 ? A.x0 - 30 : 0, D = w - x0 + 10, cy = A.y0 + H * (small ? .44 : .44), px = small ? 13 : 16, er = small ? 4.4 : 7.2, rr = u => dia(NK.S(u)) / 2 * Z, rate = M.drift(10, 1) * Z / D / NK.all, go = still ? .2 : m.t * rate; room(g, w, h);
    const N = 120, up = Array.from({length: N + 1}, (_, i) => [x0 + D * i / N, cy - rr(i / N)]), dn = up.map(([x, y]) => [x, 2 * cy - y]).reverse(), s = g.createLinearGradient(0, cy - rr(0), 0, cy + rr(0)); s.addColorStop(0, '#d79a6a'); s.addColorStop(.35, '#f6dcc3'); s.addColorStop(.75, '#eab98f'); s.addColorStop(1, '#c98250'); pen.area(g, [...up, ...dn], s);
    const K = 12, slab = (a, b, c) => { const p = [], q = []; for (let i = 0; i <= 14; i++) { const u = mix(a, b, i / 14); p.push([x0 + D * u, cy - rr(u)]); q.unshift([x0 + D * u, cy + rr(u)]); } pen.area(g, [...p, ...q], c); }; for (let i = 0; i < K; i += 2) { const u0 = (i / K + go) % 1, a = NK.at(u0), b = u0 + 1 / K >= 1 ? 1 : NK.at(u0 + 1 / K); slab(a, b, 'rgba(217,100,12,.3)'); if (u0 + 1 / K > 1) slab(0, NK.at(u0 + 1 / K - 1), 'rgba(217,100,12,.3)'); }
    pen.line(g, up, '#b06a38', 1.6); pen.line(g, dn, '#a25c2c', 1.6); SPOT.slice(0, small ? 64 : 92).forEach(([a, b]) => { const u = NK.at(a + go); el(g, x0 + D * u, cy + b * (rr(u) - er), er); });
    const ya = cy + rr(0) + (small ? 15 : 26); [[.15, 4], [.56, 1]].forEach(([u, S]) => { const x = x0 + D * u, v = M.drift(10, S), L = (small ? 12 : 21) * 4 / S; pen.arrow(g, x - L, cy - rr(u) - (small ? 10 : 18), x + L, cy - rr(u) - (small ? 10 : 18), VEL, small ? 3.4 : 6); pen.chip(g, `${num(v, 2)} mm/s`, x, cy - rr(u) - (small ? 27 : 44), px, {c: VELT, W: w}); const l = (small ? 12 : 21) * 4 / S; pen.arrow(g, x + l, cy + rr(u) + (small ? 11 : 19), x - l, cy + rr(u) + (small ? 11 : 19), EF, small ? 3.4 : 6); });
    pen.chip(g, '전기장 4배', x0 + D * .56, cy + rr(.56) + (small ? 29 : 46), px, {c: EF, W: w}); pen.chip(g, small ? '어디서나 10 A' : '전류는 어디서나 10 A', small ? w - 8 : w - 24, h - (small ? 15 : 28), px, {al: 'right', c: CUR, W: w}); veil(g, A.x0, h);
  };
  /* 제멋대로 나는 무리: 저마다 정해진 길을 같은 빠르기로 돈다 */
  const SWARM = (() => { const r = M.dice(5); return Array.from({length: 26}, () => { const P = Array.from({length: 11}, () => { const q = r() * TAU, d = sqrt(r()); return [d * cos(q), d * sin(q)]; }), L = []; let t = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], d = hypot(q[0] - p[0], q[1] - p[1]); L.push([t, d]); t += d; }); return {P, L, all: t, at: u => { u = ((u % t) + t) % t; let i = L.length - 1; while (L[i][0] > u) i--; const k = (u - L[i][0]) / L[i][1], a = P[i], b = P[(i + 1) % P.length]; return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; }}; }); })();
  const swarm = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, r = small ? 74 : 138, cy = A.y0 + H * (small ? .42 : .43), T = 9, t = still ? 7 : m.t % T, k = clamp((t - .6) / 7, 0, 1), fd = still ? 1 : min(1, (T - t) * 3, t * 4 + .2), xa = A.x0 + (small ? 88 : 180), xb = w - (small ? 92 : 190), cx = mix(xa, xb, k * (small ? .8 : .85)), px = small ? 13 : 16, er = small ? 4.8 : 8; room(g, w, h); copper(g, A.x0 ? A.x0 - 40 : 0, w, cy, r + (small ? 6 : 10));
    ring(g, xa, cy, r * .9, 'rgba(70,90,120,.55)', small ? 1.4 : 2.2, [6, 6]); faded(g, fd, () => { ring(g, cx, cy, r * .9, 'rgba(217,100,12,.5)', small ? 1.4 : 2.2); SWARM.forEach((q, i) => { const u = (still ? 1 : m.t * 1.5) + i * .7, p = q.at(u), b = q.at(u - .16); pen.line(g, [[cx + b[0] * r * .93, cy + b[1] * r * .93], [cx + p[0] * r * .93, cy + p[1] * r * .93]], 'rgba(47,111,196,.3)', er * .9); el(g, cx + p[0] * r * .93, cy + p[1] * r * .93, er, i === 3); });
      pen.line(g, [[xa, cy], [cx, cy]], VEL, small ? 2 : 3, [6, 5]); pen.dot(g, xa, cy, small ? 3.4 : 6, VEL); pen.dot(g, cx, cy, small ? 7 : 12, '#fff'); pen.dot(g, cx, cy, small ? 4.6 : 8, VEL); });
    const y = cy + r + (small ? 24 : 38); pen.chip(g, small ? '하나하나 1570 km/s' : '하나하나는 1초에 약 1570 km', small ? 8 : A.x0 + 24, y, px, {al: 'left', c: NEG, W: w}); pen.chip(g, small ? '무리 0.29 mm/s' : '무리의 가운데는 1초에 0.29 mm', small ? w - 8 : w - 24, y, px, {al: 'right', c: VELT, W: w}); pen.text(g, small ? '쏠림은 아주 크게 부풀려 그렸어요' : '무리가 옮겨 가는 것은 아주 크게 부풀려 그렸어요', small ? w / 2 : w - 24, h - (small ? 11 : 20), small ? 13 : 14, {al: small ? 'center' : 'right', c: C.soft}); veil(g, A.x0, h);
  };
  /* 1초에 1 mm 를 가는 달팽이 */
  const snail = (g, x, y, z, t) => { const s = still ? 0 : sin(t * 5) * .05; g.beginPath(); g.moveTo(x - 30 * z, y); g.quadraticCurveTo(x - 20 * z, y - 7 * z, x - 4 * z, y - 7 * z); g.lineTo(x + 14 * z, y - 8 * z); g.quadraticCurveTo(x + 20 * z, y - 24 * z, x + 27 * z, y - 21 * z); g.quadraticCurveTo(x + 34 * z, y - 17 * z, x + 27 * z * (1 + s * .2), y); g.closePath(); g.fillStyle = '#c9a77c'; g.fill(); for (const d of [0, 1]) { pen.line(g, [[x + (26 + d * 4) * z, y - 20 * z], [x + (29 + d * 6 + s * 20) * z, y - 32 * z]], '#b08d60', 1.8 * z); pen.dot(g, x + (29 + d * 6 + s * 20) * z, y - 32 * z, 1.9 * z, '#4c3a24'); } pen.dot(g, x - 4 * z, y - 19 * z, 16 * z, '#a5683c'); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - 4 * z + i * 1.4 * z, y - 19 * z, (12 - i * 4) * z, .4 + i, 5.6 + i); g.strokeStyle = '#7c4a26'; g.lineWidth = 2 * z; g.stroke(); } };
  const race = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, x0 = A.x0 + (small ? 26 : 50), x1 = w - (small ? 34 : 64), T = 9, t = still ? 8 : m.t % T, k = clamp((t - .7) / 6.2, 0, 1), min1 = 56.7 * k, yw = A.y0 + H * (small ? .6 : .62), r = small ? 10 : 18, px = small ? 13 : 17, D = x1 - x0, fd = still ? 1 : 1 - ease((t - T + .4) / .35), ks = min(1, min1 * 60 / 1000); room(g, w, h); pen.fade(g, 0, yw + r + 3, w, h - yw - r, '#e2d1b3', '#cfb98f');
    copper(g, A.x0 ? A.x0 - 30 : 0, w, yw, r); for (let i = 0; i <= 10; i++) { const x = x0 + D * i / 10, b = i % 5 === 0; pen.line(g, [[x, yw + r + 4], [x, yw + r + (b ? (small ? 14 : 24) : small ? 9 : 15)]], '#6b5630', b ? 2 : 1.2); if (b) pen.text(g, ['0', '50 cm', '1 m'][i / 5], x, yw + r + (small ? 24 : 40), px - (small ? 0 : 1), {halo: 0, c: '#5d4a28', w: 600}); }
    faded(g, fd, () => { snail(g, x0 + D * ks, yw - r, small ? .8 : 1.5, m.t); pen.line(g, [[x0, yw], [x0 + D * k, yw]], 'rgba(47,111,196,.5)', small ? 3 : 5); el(g, x0 + D * k, yw, small ? 7 : 12, 1); pen.chip(g, small ? '1초에 1 mm' : '1초에 1 mm 가는 달팽이', clamp(x0 + D * ks, A.x0 + (small ? 40 : 110), x1 - (small ? 10 : 50)), yw - r - (small ? 41 : 76), px - 1 < 13 ? 13 : px - 1, {c: '#8a5a2c', W: w}); });
    const cx = A.x0 + W * (small ? .4 : .42), cy = A.y0 + H * (small ? .16 : .17); clock(g, cx, cy, small ? 19 : 42, 0, min1 % 60); pen.text(g, `${num(min1)}분`, cx + (small ? 30 : 62), cy, small ? 20 : 34, {al: 'left', w: 700, c: TIM}); veil(g, A.x0, h);
  };
  /* 나란히 가게 만들기. 빠르기는 4배 */
  const pairUp = (g, w, h, m) => {
    const {A, small, s, ui} = m, W = w - A.x0, H = h - A.y0, Z = small ? 42 : 84, go = ui.wait === 0 || ui.pair > 1, t = ui.pair > 1 ? (still ? 3.4 : min(3.4, m.t % 4.6)) : go ? (still ? 3.4 : min(3.4, m.t)) : 0, x0 = A.x0 + W * .22, px = small ? 13 : 16, er = small ? 4.2 : 7; room(g, w, h); const ys = [A.y0 + H * (small ? .25 : .26), A.y0 + H * (small ? .7 : .7)], K = Z * 4, xs = [];
    [[1, 2], [2.5, s.I]].forEach(([S, I], j) => { const y = ys[j], r = dia(S) / 2 * Z, v = M.drift(I, S) * K, a = A.x0 ? A.x0 - 40 : 0, D = w - a + 20; copper(g, a, w, y, r); const n = round((small ? 20 : 28) * (j ? 1.4 : 1)); for (let i = 0; i < n; i++) el(g, a + ((i + .5) / n * D + v * t) % D, y + (((i * .618 + .3) % 1) * 1.8 - .9) * (r - er), er); xs.push(x0 + v * t); faded(g, 1, () => { pen.line(g, [[x0, y], [xs[j], y]], VEL, small ? 2.4 : 4); el(g, xs[j], y, er * 1.45, 1); }); pen.chip(g, small ? `${trim(S, 1)} mm², ${trim(I, 1)} A` : `단면적 ${trim(S, 1)} mm², ${trim(I, 1)} A`, small ? w - 8 : w - 24, y - r - (small ? 13 : 22), px, {al: 'right', c: j ? CUR : C.soft, W: w}); });
    pen.line(g, [[x0, ys[0] - dia(1) / 2 * Z - 8], [x0, ys[1] + dia(2.5) / 2 * Z + 8]], 'rgba(35,48,59,.6)', 1.6, [5, 5]); if (t > 3.3) pen.line(g, [[xs[0], ys[0] - 8], [xs[0], ys[1] + dia(2.5) / 2 * Z + 8]], 'rgba(217,100,12,.8)', 2, [5, 5]); if (!small) pen.text(g, '실제보다 4배 빠르게 보여 줘요', A.x0 + 24, h - 18, 14, {al: 'left', c: C.soft}); veil(g, A.x0, h);
  };
  /* 전등을 지나온 전자 */
  const past = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.past > 1, W = w - A.x0, H = h - A.y0, cy = A.y0 + H * .56, r = small ? 20 : 36, bx = A.x0 + W * .5, er = small ? 5.6 : 9.6, px = small ? 13 : 17, t = still ? 1 : m.t, v = small ? 22 : 40, R = small ? 30 : 54; room(g, w, h); const a = A.x0 ? A.x0 - 40 : 0; copper(g, a, bx - R * .8, cy, r); copper(g, bx + R * .8, w, cy, r);
    const gap = small ? 30 : 54, D = w - a + gap * 2, n = ceil(D / gap); for (let i = 0; i < n; i++) { const x = a - gap + (((i * gap + v * t) % (n * gap))); if (x > bx - R * .8 - er && x < bx + R * .8 + er) continue; if (!on && x > bx) continue; el(g, x, cy + (i % 2 ? .4 : -.4) * r, er); }
    bulb(g, bx, cy - R * .4, R * .9, 1); const L = small ? 34 : 64, ya = cy - r - (small ? 13 : 24); pen.arrow(g, A.x0 + W * .22 - L / 2, ya, A.x0 + W * .22 + L / 2, ya, VEL, small ? 4 : 7); pen.chip(g, '0.29 mm/s', A.x0 + W * .22, ya - (small ? 19 : 32), px, {c: VELT, W: w}); if (on) { pen.arrow(g, A.x0 + W * .78 - L / 2, ya, A.x0 + W * .78 + L / 2, ya, VEL, small ? 4 : 7); pen.chip(g, '0.29 mm/s', A.x0 + W * .78, ya - (small ? 19 : 32), px, {c: VELT, W: w}); } else pen.text(g, '?', A.x0 + W * .78, cy, small ? 34 : 60, {c: VELT, w: 700}); veil(g, A.x0, h);
  };
  /* 교류 */
  const plug = (g, w, h, m) => {
    const {A, small, ui} = m, on = ui.ac > 1, W = w - A.x0, H = h - A.y0, cy = A.y0 + H * .5, r = small ? 34 : 62, px = small ? 13 : 16, a = A.x0 + W * (small ? .17 : .17), b = A.x0 + W * (small ? .83 : .83); room(g, w, h); const u = still ? .8 : sin(m.t * 3.2); copper(g, a, b, cy, r);
    pen.box(g, a - (small ? 52 : 92), cy - r * 1.35, small ? 54 : 96, r * 2.7, small ? 7 : 12, '#f2f4f6'); g.strokeStyle = '#b9c4cd'; g.lineWidth = 2; g.stroke(); for (const d of [-1, 1]) pen.dot(g, a - (small ? 25 : 44), cy + d * r * .42, small ? 4.6 : 8, '#4c5965'); bulb(g, b + (small ? 26 : 48), cy - 4, small ? 22 : 40, 1);
    const n = small ? 8 : 9, er = small ? 7 : 12, am = small ? 15 : 27; for (let i = 0; i < n; i++) { const x = mix(a, b, (i + .7) / (n + .4)), y = cy + [0, -.5, .5][i % 3] * r; if (on) { pen.line(g, [[x - am, y], [x + am, y]], 'rgba(217,100,12,.45)', small ? 2 : 3); el(g, x + am * u, y, er); } else el(g, x, y, er, i === 4); }
    if (on) { const y = cy + r + (small ? 24 : 40), cu = still ? -.6 : -cos(m.t * 3.2), ya = cy - r - (small ? 13 : 24), mx = (a + b) / 2, L = (small ? 46 : 84) * cu; pen.arrow(g, mx - L / 2, ya, mx + L / 2, ya, CUR, small ? 4 : 7); pen.text(g, '전류', mx, ya - (small ? 16 : 28), px, {c: CUR, w: 600}); pen.chip(g, small ? '한쪽으로 0.001 mm도 못 가요' : '한쪽으로 0.001 mm도 가지 못해요', mx, y, px, {c: VELT, W: w}); pen.text(g, small ? '60 Hz를 아주 느리게, 폭은 크게 그렸어요' : '1초에 60번 오가는 것을 아주 느리게, 폭은 크게 부풀려 그렸어요', (a + b) / 2, h - (small ? 11 : 20), small ? 13 : 14, {c: C.soft}); } else pen.text(g, '?', (a + b) / 2, cy - r - (small ? 26 : 44), small ? 32 : 56, {c: VELT, w: 700}); veil(g, A.x0, h);
  };
  const free1 = (g, w, h, m) => {
    const {A, small, s} = m, G = gate(g, w, h, m, {free: 1}), {gx, cy, r, L, px, sec, fd, v} = G, y = cy - r - (small ? 13 : 24); if (sec > 1) faded(g, fd, () => { const b = gx + L * sec, a = b - L; if (a < w - 30) pen.span(g, a, max(y, A.y0 + 8), min(b, w - 6), max(y, A.y0 + 8), VELT, small ? 2 : 3, small ? 4 : 6); });
    pen.chip(g, `1초에 ${num(v, v < .1 ? 3 : 2)} mm`, small ? w - 8 : w - 24, h - (small ? 15 : 30), px + 1, {al: 'right', c: VELT, W: w}); pen.text(g, small ? '실제 빠르기예요' : '크게 그렸지만 빠르기는 실제 그대로예요', A.x0 + (small ? 8 : 20), h - (small ? 13 : 24), small ? 13 : 14, {al: 'left', c: C.soft}); for (const K of slow.knobs(m)) pen.knob(g, K.x, K.y, WID, 'y', m.hot === K.id || m.hold === K.id, small ? 10 : 13); veil(g, A.x0, h);
  };
  const ask1 = (g, w, h, m) => {
    const {A, small, s, ui} = m, on = ui.ask1 > 1, G = gate(g, w, h, m, {q: !on}), {gx, cy, r, L, px, sec, fd} = G, y = cy - r - (small ? 13 : 24); if (on && sec > 1) faded(g, fd, () => { const b = gx + L * sec, a = b - L; pen.span(g, a, y, b, y, VELT, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '1초에 0.25 mm', b + (small ? 8 : 14), y, px, {al: 'left', c: VELT, W: w}); }); if (!on) pen.text(g, '1초에 ? mm', gx + (small ? 90 : 170), y - (small ? 2 : 6), small ? 17 : 28, {c: VELT, w: 700});
    pen.chip(g, '6.8 A, 2 mm²', small ? w - 8 : w - 24, h - (small ? 15 : 30), px + 1, {al: 'right', c: CUR, W: w}); veil(g, A.x0, h);
  };
  const slow = {
    k: '느린 전자', nick: '느린 전자',
    s: {I: 10, S: 2.5}, b: {I: 10, S: 2.5}, act: 'I', cols: '1.05fr .95fr 1.1fr 1fr',
    n: {
      I: {i: 1, at: [0, 0], n: '전류 I', u: 'A', d: 1, fmt: v => trim(v, 1), min: .5, max: 20, step: .5, x0: 0, c: CUR},
      S: {i: 1, at: [0, 1], n: '단면적 A', u: 'mm²', d: 1, fmt: v => trim(v, 1), min: .5, max: 4, step: .5, x0: .5, c: WID},
      J: {at: [1, .5], n: '전류 밀도 J', u: 'A/mm²', d: 1, fmt: v => trim(v, 1), c: DEN, f: J1, e: s => `${tint(CUR, trim(s.I, 1) + ' A')} ÷ ${tint(WID, trim(s.S, 1) + ' mm²')}`},
      v: {at: [2, .5], n: '유동 속력 v', u: 'mm/s', d: 2, fmt: v => num(v, v < .1 ? 3 : 2), c: VEL, t: VELT, f: V1, e: s => `${tint(DEN, trim(J1(s), 1) + ' A/mm²')} ÷ 13.6 C/mm³`},
      H: {at: [3, .5], n: '1 m를 가는 시간', un: s => (H1(s) < 99.5 ? '분' : '시간'), fmt: hm, c: TIM, f: H1, e: s => `1000 mm ÷ ${tint(VELT, num(V1(s), V1(s) < .1 ? 3 : 2) + ' mm/s')}`},
    },
    l: [['I', 'J'], ['S', 'J'], ['J', 'v', '전하가 빽빽해서'], ['v', 'H']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; if (m.ui.pair) m.ui.wait = 1; },
    knobs(m) { const {ui, s, A, small, w, h} = m; if (!ui.k) return []; return [{id: 'S', x: A.x0 + (w - A.x0) * .7, y: A.y0 + (h - A.y0) * .47 + dia(s.S) / 2 * scale(m), r: small ? 28 : 38}]; },
    pull(m, id, x, y) { const d = 2 * max(.1, (y - m.A.y0 - (m.h - m.A.y0) * .47) / scale(m)); m.set({S: clamp(round(PI * d * d / 4 * 2) / 2, .5, 4)}, 'S'); },
    steps: [
      {
        k: '예상', h: '지금 스위치 앞에 있는 전자는<br>언제 전등에 닿을까요?', p: '전지에 이은 전등까지 구리 전선이 5 m예요. 굵기는 1 mm²이고 1 A가 흘러요. 스위치를 닫으면 전등은 바로 켜져요.',
        s: {I: 1, S: 1}, b: {I: 1, S: 1}, show: [], fix: 1, ui: {lamp: 1}, ask: ['켜자마자', '1분쯤 뒤', '19시간쯤 뒤'],
        a: {h: '19시간쯤 걸려요.<br>1초에 0.1 mm도 못 가요', show: ['v', 'H'], ui: {lamp: 2}, p: ['전등은 켜자마자 켜지지만 이 전자가 달려가서 켠 것이 아니에요.', '그보다도 훨씬 느려요. 1초에 약 0.07 mm를 가요.', '맞아요. 달팽이보다도 느려요. 그런데 전등은 왜 바로 켜질까요?']},
        go: '전등은 왜 바로 켜질까요?',
      },
      {
        k: '한꺼번에', h: '전선은 처음부터<br>전자로 가득 차 있어요', p: '스위치를 닫으면 밀라는 신호인 전기장이 거의 빛의 속력으로 퍼지고, 전자가 어디서나 한꺼번에 움직여요. 전등을 켜는 것은 바로 그 옆에 있던 전자예요.',
        s: {I: 10, S: 2.5}, show: [], lit: [], fix: 1, ui: {pipes: 1},
      },
      {
        k: '1초 토막', h: '1초에 지나간 전하가<br>0.29 mm 토막에 다 들어 있어요', p: '구리 1 mm³ 속에서 움직이는 전자는 모두 13.6 C이나 돼요. 그래서 1초에 10 C이 지나가는 데 이 얇은 토막이면 충분해요. <b>I = nqAv</b>',
        s: {I: 10, S: 2.5}, show: ['J', 'v'], lit: ['I', 'S', 'J', 'v'], fix: 1, ui: {second: 1},
      },
      {
        k: '가는 곳', h: '전선이 가늘어지면<br>그곳의 전자만 빨라져요', p: '줄무늬 한 칸은 전자의 수가 같아요. 1초에 지나는 수는 어디서나 같으니 4배 좁은 곳에서는 4배 빨라요. 그만큼 세게 밀어야 해서 전기장도 4배예요. <b>J = nqv</b>',
        s: {I: 10, S: 1}, b: {I: 10, S: 4}, act: 'S', show: ['J', 'v'], lit: ['S', 'J', 'v'], fix: 1, ui: {neck: 1},
      },
      {
        k: '제멋대로', h: '하나하나는 아주 빠르지만<br>무리는 거의 제자리예요', p: '전류가 흐르지 않을 때도 전자는 빠르게 날아다녀요. 방향이 제멋대로라 모두 더하면 지워지고, 남는 것이 50억 배나 느린 쏠림이에요. 이 평균 빠르기가 <b>유동 속력</b>이에요.',
        s: {I: 10, S: 2.5}, show: ['v'], lit: ['v'], fix: 1, ui: {swarm: 1},
      },
      {
        k: '합치기', h: '그래서 1 m를 가는 데<br>57분이 걸려요', p: '10 A ÷ 2.5 mm² = 4 A/mm², 여기에 13.6 C/mm³를 나누면 0.29 mm/s예요. 1초에 1 mm씩 가는 달팽이가 17분이면 가는 길이에요. 시간은 빨리 감아 보여 줘요.',
        s: {I: 10, S: 2.5}, fix: 1, ui: {race: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `전자는 1초에<br>${num(V1(s), V1(s) < .1 ? 3 : 2)} mm를 가요`, p: '전선의 가장자리를 끌어 굵기를 바꾸고 전류를 바꿔 보세요. 줄무늬 한 칸이 1초에 지나간 몫이에요. <b>v = I / (nqA)</b>',
        s: {I: 15, S: 1.5}, b: {I: 10, S: 2.5}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전자의 유동 속력은<br>얼마일까요?', p: '단면적 2 mm²인 구리선에 6.8 A가 흘러요. 1 m³에 움직이는 전자가 8.5 × 10²⁸개 있고 전자의 전하는 1.6 × 10⁻¹⁹ C이에요.',
            s: {I: 6.8, S: 2}, b: {I: 6.8, S: 2}, show: [], lit: ['I', 'S'], keep: 1, fix: 1, ui: {ask1: 1}, after: {ask1: 2}, then: m => { m.t = 0; }, ask: ['0.25 mm/s', '0.5 mm/s', '25 cm/s'], ok: 0,
            yes: '맞았어요. 0.25 mm/s예요', yp: 'nq = 1.36 × 10¹⁰ C/m³이고 J = 6.8 ÷ (2 × 10⁻⁶) = 3.4 × 10⁶ A/m²이에요. 나누면 2.5 × 10⁻⁴ m/s예요.',
            why: ['', '단면적을 나누지 않은 값이에요. 같은 전류라도 넓은 전선에서는 천천히 가요.', '단위를 확인해 보세요. mm²는 10⁻⁶ m²이에요.'],
          },
          {
            h: '두 전선의 전자가<br>나란히 가게 만드세요', p: '위쪽은 단면적 1 mm²에 2 A가 흘러요. 아래쪽은 단면적이 2.5 mm²예요. 아래쪽의 전류를 정하고 흘려 보세요.',
            s: {I: 2, S: 2.5}, b: {I: 2, S: 2.5}, show: [], lit: ['I'], keep: 1, fix: ['S'], ui: {pair: 1, wait: 1}, btn: '흘리기', throw: () => 3.7, after: {pair: 2, wait: 0}, then: m => { m.t = 0; },
            ok: ({s}) => s.I === 5, yes: '맞았어요. 5 A예요', yp: '나란히 가려면 전류 밀도가 같아야 해요. 위쪽이 2 A/mm²이니 아래쪽은 2 × 2.5 = 5 A예요.',
            no: ({s}) => (s.I < 5 ? '아래쪽 전자가 뒤처졌어요. 넓은 만큼 전류가 더 필요해요.' : '아래쪽 전자가 앞서 갔어요. 전류를 조금 줄여 보세요.'),
          },
          {
            h: '전등을 지나온 전자는<br>느려졌을까요?', p: '전등 앞뒤의 전선은 굵기가 같아요. 전등은 계속 환하게 빛나고 있어요.',
            s: {I: 10, S: 2.5}, b: {I: 10, S: 2.5}, show: [], lit: [], keep: 1, fix: 1, ui: {past: 1}, after: {past: 2}, ask: ['조금 느려진다', '그대로다', '거의 멈춘다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '전등에서 쓰인 것은 전자가 아니라 에너지예요. 느려졌다면 전등 앞에 전자가 자꾸 쌓여야 해요. 쌓이지 않으니 앞뒤의 전류도, 유동 속력도 같아요.',
            why: ['전자의 운동 에너지가 빛으로 바뀐다고 본 것 같아요. 빛이 된 것은 전지가 준 에너지예요.', '', '전자가 전등에서 닳아 없어지지는 않아요. 들어간 만큼 나와요.'],
          },
          {
            h: '교류가 흐르는 전선에서<br>전자는 어떻게 움직일까요?', p: '가정의 콘센트에서 나오는 전류는 1초에 60번 오가요. 유동 속력은 가장 빠를 때 0.3 mm/s쯤이에요.',
            s: {I: 10, S: 2.5}, b: {I: 10, S: 2.5}, show: [], lit: [], keep: 1, fix: 1, ui: {ac: 1}, after: {ac: 2}, ask: ['발전소에서 집까지 온다', '제자리에서 조금 떤다', '전혀 움직이지 않는다'], ok: 1,
            yes: '맞았어요. 제자리에서 조금 떨어요', yp: '가운데에서 가장 멀리 가도 v ÷ (2πf) = 0.3 ÷ 377 = 0.0008 mm예요. 발전소에서 오는 것은 전자가 아니라 전기장이 나르는 에너지예요.',
            why: ['0.3 mm/s로 한쪽으로만 가도 1 km에 한 달 넘게 걸려요. 게다가 방향이 계속 바뀌어요.', '', '움직이지 않으면 전류도 없어요. 아주 조금이라도 모두 함께 움직여요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.lamp) return lamp(g, w, h, m);
      if (ui.pipes) return pipes(g, w, h, m);
      if (ui.second) return second(g, w, h, m);
      if (ui.neck) return neck(g, w, h, m);
      if (ui.swarm) return swarm(g, w, h, m);
      if (ui.race) return race(g, w, h, m);
      if (ui.ask1) return ask1(g, w, h, m);
      if (ui.pair) return pairUp(g, w, h, m);
      if (ui.past) return past(g, w, h, m);
      if (ui.ac) return plug(g, w, h, m);
      return free1(g, w, h, m);
    },
  };
  /* ══ 2. 부딪히며 가기 ══ 시간의 단위는 20 °C 의 τ, 길이의 단위는 그 사이에 나는 거리 */
  const TC = s => M.tau(s.T), V2 = s => M.speed(s.E, s.T), J2 = s => M.flow(s.E, s.T), T20 = M.tau(20), vn = v => num(v, v < .0995 ? 3 : 2);
  const F12 = M.flights(24273, 12), HK = M.tau(200) / T20, FH = M.flights(37017, 40).map(f => ({t: f.t * HK, d: f.d * HK, q: f.q}));
  /* 원자의 격자. amp 는 떨리는 폭(px) */
  const lattice = (g, x0, y0, x1, y1, d, r, amp, t, pale) => { const nx = max(1, round((x1 - x0) / d)), ny = max(1, round((y1 - y0) / d)), dx = (x1 - x0) / nx, dy = (y1 - y0) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i * 2.4 + j * 1.7, x = x0 + dx * (i + .5) + amp * sin(t * 7 + a * 3), y = y0 + dy * (j + .5) + amp * sin(t * 6.3 + a * 5); faded(g, pale || .6, () => ion(g, x, y, r)); } };
  /* 비행의 자취와 부딪힌 자리. T 는 지난 시간 */
  const trace = (g, m, F, a, T, ox, oy, U, c, o = {}) => { const {small} = m, P = M.path(F, 1, a, T).map(([x, y]) => [ox + x * U, oy - y * U]), w = small ? 1.8 : 3; if (P.length > 1) pen.line(g, P, c, w); let n = 0; const st = a ? 6 : 1; F.forEach((f, i) => { if (i && f.t < T) { n++; const p = P[i * st]; if (p && o.hit !== 0) { pen.dot(g, p[0], p[1], small ? 2.6 : 4.4, '#fff'); pen.dot(g, p[0], p[1], small ? 1.9 : 3.2, o.hc || HEAT); } } }); const e = P[P.length - 1]; return {e, n, P}; };
  const panel = (g, x, y, w, h) => { card(g, x, y, w, h); g.save(); g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, 11); g.clip(); g.fillStyle = '#fdf6ef'; g.fillRect(x, y, w, h); g.restore(); };
  const inside = (g, x, y, w, h, f) => { g.save(); g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, 11); g.clip(); f(); g.restore(); };
  const area2 = m => { const {A, small, w, h} = m; return {x: A.x0 + (small ? 5 : 14), y: A.y0 + (small ? 3 : 14), w: w - A.x0 - (small ? 10 : 34), h: h - A.y0 - (small ? 8 : 32)}; };

  /* 불꽃과 구리 코일 */
  const flame = (g, x, y, z, t, k) => { if (k < .02) return; const s = still ? 0 : sin(t * 6) * .06; for (const [r, c] of [[1, 'rgba(246,150,50,.85)'], [.66, 'rgba(255,205,90,.95)'], [.34, 'rgba(120,175,240,.9)']]) { const H = 46 * z * r * k * (1 + s), W = 15 * z * r; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.1, y - H * .5, x - W * .1, y - H * .6, x + W * s * 3, y - H); g.bezierCurveTo(x + W * .3, y - H * .6, x + W * 1.1, y - H * .5, x + W, y); g.closePath(); g.fillStyle = c; g.fill(); } };
  const coil = (g, x0, x1, y, r, n, hot, wd) => { const D = (x1 - x0) / n, c = `rgb(${round(mix(200, 232, hot))},${round(mix(120, 84, hot))},${round(mix(66, 38, hot))})`, P = Array.from({length: n * 24 + 1}, (_, i) => { const u = i / 24, a = u * TAU; return [x0 + D * u + r * .32 * sin(a), y - r * cos(a) + r, sin(a)]; }); for (const back of [1, 0]) { let L = []; P.forEach((p, i) => { const on = back ? cos(i / 24 * TAU - PI / 2) < 0 : cos(i / 24 * TAU - PI / 2) >= 0; if (on) L.push([p[0], p[1]]); if (!on || i === P.length - 1) { if (L.length > 1) pen.line(g, L, back ? '#9a5f38' : c, wd); L = []; } }); } };
  const meter = (g, x, y, r, k, hide) => { pen.dot(g, x, y, r * 1.1, '#46525f'); pen.dot(g, x, y, r, '#fff'); const a = v => PI + (v * .76 + .12) * PI; for (let i = 0; i <= 5; i++) { const q = a(i / 5); pen.line(g, [[x + r * .72 * cos(q), y + r * .72 * sin(q)], [x + r * .88 * cos(q), y + r * .88 * sin(q)]], '#6b7782', i % 5 ? 1.2 : 2); } if (hide) pen.text(g, '?', x, y - r * .2, r * 1, {halo: 0, c: CUR, w: 700}); else { const q = a(k); pen.line(g, [[x, y], [x + r * .78 * cos(q), y + r * .78 * sin(q)]], HEAT, max(2, r * .07)); pen.dot(g, x, y, r * .1, C.ink); } pen.text(g, 'A', x, y + r * .5, max(13, r * .36), {halo: 0, c: C.soft, w: 600}); };
  const burner = (g, w, h, m) => {
    const {A, small, ui, s} = m, W = w - A.x0, H = h - A.y0, on = ui.burn > 1, q = ui.aim, go = q && (ui.wait === 0 || ui.aim > 1), t = still ? 6 : m.t, z = small ? .62 : 1.12, xa = A.x0 + W * (small ? .1 : .1), xb = A.x0 + W * (small ? .89 : .89), yt = A.y0 + H * (small ? .26 : .27), yb = A.y0 + H * (small ? .88 : .88), px = small ? 13 : 17; room(g, w, h);
    const k = q ? (go ? (still ? 1 : ease(m.t / 1.8)) : 0) : on ? (still ? 1 : key(t, [[0, 0], [1, 0], [3.6, 1], [6.8, 1], [8.4, 0]])) : 1, T1 = q ? s.T : 276, T = 20 + (T1 - 20) * k, I = q ? 1 / (1 + M.AL * (T - 20)) : 2 / (2 + M.AL * (T - 20)), hide = !on && !q, cx = A.x0 + W * (small ? .36 : .36), cw = small ? 128 : 236, x0 = cx - cw / 2, x1 = cx + cw / 2, wd = small ? 3.4 : 6, cr = small ? 15 : 29;
    pen.line(g, [[x0, yt], [xa, yt], [xa, yb], [xb, yb], [xb, yt], [x1, yt]], '#b87a46', small ? 3 : 5); coil(g, x0, x1, yt, cr, 8, clamp((T - 20) / 260, 0, 1), wd);
    const fk = q ? k * clamp((s.T - 20) / 150, 0, 1.4) : hide ? .9 : k; for (const d of [-.3, 0, .3]) flame(g, cx + cw * d, yt + cr * 2 + (small ? 40 : 70), z, t + d * 9, fk); pen.box(g, cx - cw * .42, yt + cr * 2 + (small ? 39 : 69), cw * .84, small ? 9 : 16, 4, '#5d6a76');
    /* 예상: 전구와 코일의 저항이 20 °C 에서 같다고 본다. 문제에서는 코일만 잇는다 */
    if (!q) bulb(g, A.x0 + W * .7, yt - (small ? 2 : 6), small ? 17 : 32, hide ? .5 : .15 + .85 * clamp((I - .55) / .45, 0, 1)); if (hide) pen.text(g, '?', A.x0 + W * .7 + (small ? 30 : 56), yt - (small ? 18 : 36), small ? 24 : 42, {c: CUR, w: 700});
    const mx = xb, my = mix(yt, yb, small ? .56 : .55), mr = small ? 32 : 60; meter(g, mx, my, mr, I * .9, hide || (q && !go)); if (q) { const a = PI + (.45 * .76 + .12) * PI; pen.area(g, [[mx + mr * .9 * cos(a), my + mr * .9 * sin(a)], [mx + mr * 1.2 * cos(a - .1), my + mr * 1.2 * sin(a - .1)], [mx + mr * 1.2 * cos(a + .1), my + mr * 1.2 * sin(a + .1)]], HEAT); }
    const bw = small ? 50 : 92, bh = small ? 21 : 38; cell(g, A.x0 + W * (small ? .36 : .36) - bw / 2, yb - bh / 2, bw, bh); pen.chip(g, q ? `${go ? '' : '목표 '}${num(round(s.T))} °C` : hide ? '가열 중' : `${num(round(T / 2) * 2)} °C`, cx, yt + cr * 2 + (small ? 63 : 112), px, {c: HEAT, W: w}); veil(g, A.x0, h);
  };
  /* 전기장이 없을 때의 자취 */
  const walk0 = (g, w, h, m) => {
    const {small} = m, B = area2(m), T = 9, t = still ? 8 : m.t % T, tt = clamp((t - .3) / 6.4, 0, 1) * F12.total, fd = still ? 1 : 1 - ease((t - T + .5) / .45), U = min((B.h - (small ? 44 : 80)) / 3.3, B.w / 5), ox = B.x + B.w * (small ? .5 : .48), oy = B.y + B.h - (small ? 26 : 44), px = small ? 13 : 16; room(g, w, h); panel(g, B.x, B.y, B.w, B.h);
    inside(g, B.x, B.y, B.w, B.h, () => { lattice(g, B.x, B.y, B.x + B.w, B.y + B.h, small ? 30 : 54, small ? 4.6 : 8.4, small ? 1.2 : 2, still ? 0 : m.t, .42); faded(g, fd, () => { const q = trace(g, m, F12, 0, tt, ox, oy, U, NEG), k = F12.findIndex((f, i) => i && abs(tt - f.t) < .16); ring(g, ox, oy, small ? 8 : 14, VEL, small ? 1.8 : 3, [4, 4]); if (k > 0 && t < 6.7) ring(g, q.P[k][0], q.P[k][1], small ? 9 : 16, 'rgba(194,58,43,.6)', small ? 1.8 : 3); el(g, q.e[0], q.e[1], small ? 6.5 : 11, 1); }); });
    pen.chip(g, '출발한 자리', ox - (small ? 13 : 22), oy + (small ? 9 : 16), px, {al: 'right', c: VELT, W: w}); pen.chip(g, small ? '실제로는 원자 150개쯤마다 한 번' : '실제로는 원자 150개쯤을 지나서야 한 번 부딪혀요', B.x + B.w - (small ? 6 : 14), B.y + (small ? 14 : 24), small ? 13 : 14, {al: 'right', c: C.soft, W: w}); veil(g, m.A.x0, h);
  };
  /* 얻은 속도의 톱니. L = [[비행, 기울기, 색, 굵기, 넓이 색], …] */
  const saw = (g, P, F, a, T, c, wd) => { let L = []; for (const f of F) { if (f.t >= T) break; const d = min(f.d, T - f.t); L = [[P.X(f.t), P.Y(0)], [P.X(f.t + d), P.Y(a * d)]]; pen.line(g, L, c, wd); if (f.t + f.d <= T) pen.line(g, [[P.X(f.t + d), P.Y(a * d)], [P.X(f.t + d), P.Y(0)]], c, wd * .45, [3, 3]); } return L[1]; };
  const plotS = (g, m, x, y, w, h, o) => { const {small} = m, px = small ? 13 : 15, l = small ? 14 : 26, rr = small ? 10 : 20, pt = small ? 26 : 44, pb = small ? 24 : 40; card(g, x, y, w, h); const X = v => x + l + (w - l - rr) * v / o.x1, Y = v => y + h - pb - (h - pb - pt) * v / o.y1; pen.text(g, o.yn, x + (small ? 8 : 16), y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: VELT, w: 600}); pen.text(g, '시간', x + w - (small ? 8 : 16), y + h - (small ? 11 : 18), px, {al: 'right', halo: 0, c: TIM, w: 600}); pen.line(g, [[X(0), y + pt - 8], [X(0), Y(0)], [x + w - rr + 6, Y(0)]], GREY, 1.8); return {X, Y, px}; };
  const push = (g, w, h, m) => {
    const {small} = m, B = area2(m), T = 9.4, t = still ? 8 : m.t % T, tt = clamp((t - .3) / 6.8, 0, 1) * F12.total, fd = still ? 1 : 1 - ease((t - T + .5) / .45), pw = B.w * (small ? .54 : .56), a = .17, U = min((B.h - (small ? 40 : 76)) / 3.3, (pw - 20) / 4.5), ox = B.x + (small ? 10 : 20) + 1.5 * U, oy = B.y + B.h - (small ? 24 : 44), px = small ? 13 : 16; room(g, w, h); panel(g, B.x, B.y, pw, B.h); let q0, q1;
    inside(g, B.x, B.y, pw, B.h, () => { lattice(g, B.x, B.y, B.x + pw, B.y + B.h, small ? 28 : 52, small ? 4.2 : 8, small ? 1 : 1.8, still ? 0 : m.t, .34); faded(g, fd, () => { q0 = trace(g, m, F12, 0, tt, ox, oy, U, 'rgba(110,122,136,.75)', {hit: 0}); q1 = trace(g, m, F12, a, tt, ox, oy, U, NEG); pen.line(g, [[q0.e[0], q0.e[1]], [q1.e[0], q1.e[1]]], VEL, small ? 2.2 : 3.6); pen.dot(g, q0.e[0], q0.e[1], small ? 5 : 8, '#8d98a4'); el(g, q1.e[0], q1.e[1], small ? 6 : 10, 1); }); });
    pen.arrow(g, B.x + pw * .9, B.y + (small ? 13 : 24), B.x + pw * (small ? .62 : .72), B.y + (small ? 13 : 24), EF, small ? 3.4 : 6); pen.chip(g, '전기장', B.x + pw * (small ? .58 : .7) - 6, B.y + (small ? 14 : 24), px, {al: 'right', c: EF, W: w});
    const x = B.x + pw + (small ? 6 : 16), P = plotS(g, m, x, B.y, B.x + B.w - x, B.h, {x1: F12.total, y1: 3.5, yn: small ? '밀려서 얻은 속도' : '전기장에 밀려 얻은 속도'}); faded(g, fd, () => { const e = saw(g, P, F12, 1, tt, NEG, small ? 2.2 : 3.6); if (e) pen.dot(g, e[0], e[1], small ? 3.6 : 6, NEG); }); const k = still ? 1 : ease((tt / F12.total - .9) * 10) * fd; if (k > .02) faded(g, k, () => { pen.line(g, [[P.X(0), P.Y(1)], [P.X(F12.total), P.Y(1)]], VEL, small ? 2.4 : 4, [8, 5]); pen.line(g, [[P.X(F12.total * .22), P.Y(1)], [P.X(F12.total * .22), P.Y(1.85)]], VEL, 1.6); pen.chip(g, m.ui.calc ? (small ? '0.088 mm/s' : '평균 0.088 mm/s') : small ? '평균 qEτ/m' : '평균 v = qEτ/m', P.X(F12.total * (small ? .3 : .24)), P.Y(1.95), px, {c: VELT, W: w}); }); veil(g, m.A.x0, h);
  };
  /* 전기장이 2배면 기울기도 2배 */
  const twice = (g, w, h, m) => {
    const {small, ui} = m, B = area2(m), q = ui.twice === 2, T = 9, t = still ? 8 : m.t % T, tt = clamp((t - .3) / 5.6, 0, 1) * F12.total, fd = still ? 1 : 1 - ease((t - T + .5) / .45), bw = small ? 84 : 190, px = small ? 13 : 16; room(g, w, h); const P = plotS(g, m, B.x, B.y, B.w - bw - (small ? 6 : 16), B.h, {x1: F12.total, y1: 6.8, yn: small ? '밀려서 얻은 속도' : '전기장에 밀려 얻은 속도'});
    F12.forEach((f, i) => { if (i && f.t < tt) pen.line(g, [[P.X(f.t), P.Y(0)], [P.X(f.t), P.Y(6.6)]], 'rgba(194,58,43,.16)', small ? 1.2 : 2); }); faded(g, fd, () => { saw(g, P, F12, 2, tt, EF, small ? 2.2 : 3.6); saw(g, P, F12, 1, tt, '#7b8794', small ? 2.2 : 3.6); });
    const k = still ? 1 : ease((t - 5.9) / .7) * fd, x = B.x + B.w - bw, b0 = B.y + B.h - (small ? 26 : 46), u = (b0 - B.y - (small ? 48 : 84)) / 2; for (const [v, c] of [[1, '#7b8794'], [2, EF]]) if (k > .02) faded(g, k, () => pen.line(g, [[P.X(0), P.Y(v)], [P.X(F12.total), P.Y(v)]], c, small ? 2 : 3.4, [8, 5])); card(g, x, B.y, bw, B.h); pen.text(g, small ? '평균' : '평균(유동 속력)', x + bw / 2, B.y + (small ? 13 : 24), px, {halo: 0, c: VELT, w: 600});
    [[1, '#7b8794', '0.088', '0.02'], [2, EF, '0.18', '0.04']].forEach(([v, c, s, e], i) => { const X = x + bw * (.28 + .44 * i), z = bw * .28; pen.box(g, X - z / 2, b0 - 2 * u, z, 2 * u, 3, '#f0f3f6'); pen.box(g, X - z / 2, b0 - v * u * max(.01, k), z, max(.5, v * u * k), 3, c); if (k > .95) pen.text(g, s, X, b0 - v * u - (small ? 9 : 14), px, {halo: 0, c, w: 600}); pen.text(g, small ? `${i ? '2E' : 'E'}` : `${e} V/m`, X, b0 + (small ? 13 : 22), px, {halo: 0, c, w: 600}); }); veil(g, m.A.x0, h);
  };
  /* 차가운 격자와 뜨거운 격자: 같은 시간 동안 부딪힌 횟수 */
  const warm = (g, w, h, m) => {
    const {small} = m, B = area2(m), gap = small ? 6 : 16, pw = (B.w - gap) / 2, T = 9.4, t = still ? 8 : m.t % T, tt = clamp((t - .3) / 6.6, 0, 1) * F12.total, fd = still ? 1 : 1 - ease((t - T + .5) / .45), U = min((B.h - (small ? 62 : 110)) / 3.3, pw / 3.4), px = small ? 13 : 17; room(g, w, h);
    [[20, F12, .5, 0, '#3f7fb8'], [200, FH, .44, 1.6, HEAT]].forEach(([c, F, fx, dy, col], i) => { const x = B.x + i * (pw + gap), am = (small ? 1.5 : 2.7) * (i ? 2.1 : 1); panel(g, x, B.y, pw, B.h); let n = 0; inside(g, x, B.y, pw, B.h, () => { if (i) { g.fillStyle = 'rgba(240,110,70,.1)'; g.fillRect(x, B.y, pw, B.h); } lattice(g, x, B.y, x + pw, B.y + B.h, small ? 27 : 52, small ? 4.2 : 8, am, still ? 0 : m.t * (i ? 1.3 : 1), .45); faded(g, fd, () => { const q = trace(g, m, F, 0, min(tt, F12.total - 1e-6), x + pw * fx, B.y + B.h - (small ? 37 : 70) - dy * U, U, NEG); n = q.n; el(g, q.e[0], q.e[1], small ? 6 : 10, 1); }); }); pen.chip(g, `${c} °C`, x + (small ? 6 : 14), B.y + (small ? 14 : 26), px, {al: 'left', c: col}); pen.chip(g, `${n}번`, x + pw - (small ? 6 : 14), B.y + (small ? 14 : 26), px + (small ? 0 : 2), {al: 'right', c: HEAT}); pen.chip(g, `τ = ${num(M.tau(c))} fs`, x + pw / 2, B.y + B.h - (small ? 14 : 24), px, {c: TIM}); }); veil(g, m.A.x0, h);
  };
  /* 구리와 규소를 함께 데우면 */
  const semi = (g, w, h, m) => {
    const {small} = m, B = area2(m), mid = small ? 40 : 84, pw = (B.w - mid) / 2, k = still ? 1 : key(m.t, [[0, 0], [1.2, 0], [3.8, 1], [6.8, 1], [8.6, 0]]), T = 20 + 80 * k, px = small ? 13 : 17, ph = B.h - (small ? 54 : 92), er = small ? 5 : 8.4; room(g, w, h);
    [0, 1].forEach(i => { const x = B.x + i * (pw + mid), am = (small ? .8 : 1.5) * (1 + 1.6 * k); panel(g, x, B.y, pw, ph); inside(g, x, B.y, pw, ph, () => { if (i) { g.fillStyle = 'rgba(120,140,190,.12)'; g.fillRect(x, B.y, pw, ph); } const d = small ? 27 : 50, nx = max(1, round(pw / d)), ny = max(1, round(ph / d)); if (i) for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { const X = x + pw * (a + .5) / nx, Y = B.y + ph * (b + .5) / ny; for (const [dx, dy] of [[pw / nx, 0], [0, ph / ny]]) pen.line(g, [[X, Y], [X + dx, Y + dy]], 'rgba(96,110,150,.35)', small ? 2 : 3.4); } if (i) { for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { const q = a * 2.4 + b * 1.7; pen.dot(g, x + pw * (a + .5) / nx + am * sin((still ? 0 : m.t) * 7 + q * 3), B.y + ph * (b + .5) / ny + am * sin((still ? 0 : m.t) * 6 + q * 5), small ? 5.4 : 10, '#aab4cc'); } } else lattice(g, x, B.y, x + pw, B.y + ph, d, small ? 4.4 : 8.4, am, still ? 0 : m.t, .5);
      const N = 14, on = i ? 1 + 13 * k ** 1.4 : N; for (let j = 0; j < N; j++) { const q = SWARM[(j + i * 9) % SWARM.length], p = q.at((still ? 1 : m.t) * 1.1 + j * 1.3), al = clamp(on - j, 0, 1), top = B.y + (small ? 32 : 54), cx = x + pw * (.2 + .6 * ((j * .618 + .2) % 1)), cy = mix(top, B.y + ph, .2 + .6 * ((j * .37 + .18) % 1)); faded(g, al, () => el(g, cx + p[0] * pw * .15, cy + p[1] * (B.y + ph - top) * .15, er)); } });
      pen.chip(g, i ? '규소' : '구리', x + (small ? 6 : 14), B.y + (small ? 14 : 26), px, {al: 'left', c: i ? '#4a5a8c' : WID}); const R = i ? M.silicon(T) : M.rho(T) / M.rho(20), y = B.y + ph + (small ? 15 : 28); pen.text(g, small ? `전자 ${i ? '약 ' + num(M.many(T) < 10 ? M.many(T) : round(M.many(T) / 10) * 10) + '배' : '그대로'}` : `움직이는 전자 ${i ? '약 ' + num(M.many(T) < 10 ? M.many(T) : round(M.many(T) / 10) * 10) + '배' : '그대로'}`, x + pw / 2, y, px, {c: NEG, w: 600}); pen.text(g, i ? (R > .7 ? `저항 ${trim(R, 1)}배` : `저항 약 ${num(1 / R < 10 ? 1 / R : round(1 / R / 10) * 10)}분의 1`) : `저항 ${trim(R, 1)}배`, x + pw / 2, y + (small ? 21 : 34), px + (small ? 0 : 2), {c: HEAT, w: 700}); });
    /* 온도계 */
    const x = B.x + pw + mid / 2, y0 = B.y + (small ? 20 : 34), y1 = B.y + ph - (small ? 14 : 26), r = small ? 4 : 7; pen.line(g, [[x, y0], [x, y1]], '#dfe5ea', r * 2 + 4); pen.line(g, [[x, mix(y1, y0, .1 + .75 * k)], [x, y1]], HEAT, r * 1.3); pen.dot(g, x, y1, r * 2.1, HEAT); pen.text(g, `${num(round(T))}°C`, x, y0 - (small ? 11 : 20), small ? 13 : 16, {c: HEAT, w: 600}); veil(g, m.A.x0, h);
  };
  /* 바꿔 보기: 전자 30개를 그대로 셈한다. 부딪히면 얻은 속도를 잃는다 */
  const SIM = .85;   // 20 °C 의 τ 를 화면의 몇 초로 보이나
  const seedSim = m => { const r = m.mem.r = M.dice(11); m.mem.E = Array.from({length: 30}, () => ({x: r(), y: r(), q: r() * TAU, g: 0, left: -Math.log(1 - r())})); m.mem.avg = null; };
  const tickSim = (m, e) => { if (!m.ui.sim || still || !m.mem.E) return; const {s} = m, k = TC(s) / T20 * SIM, a = s.E / .05, r = m.mem.r; let G = 0; for (const p of m.mem.E) { let d = e / k; while (d > 0) { const u = min(d, p.left), dt = u * k; p.x += (cos(p.q) * .16 + p.g * .05 + a * dt / SIM * .025) * dt; p.y += sin(p.q) * .3 * dt; p.g += a * dt / SIM; p.left -= u; d -= u; if (p.left <= 1e-9) { p.g = 0; p.q = r() * TAU; p.left = -Math.log(1 - r()); p.f = .22; } } p.f = max(0, (p.f || 0) - e); p.x = (p.x % 1 + 1) % 1; if (p.y < 0) { p.y = -p.y; p.q = -p.q; } if (p.y > 1) { p.y = 2 - p.y; p.q = -p.q; } G += p.g; } G /= m.mem.E.length; m.mem.avg = m.mem.avg == null ? G : mix(m.mem.avg, G, min(1, e / 1.6)); };
  const free2 = (g, w, h, m) => {
    const {small, s} = m, B = area2(m), bw = small ? 96 : 200, pw = B.w - bw - (small ? 6 : 16), px = small ? 13 : 16, er = small ? 5 : 8.6; if (!m.mem.E) seedSim(m); room(g, w, h); panel(g, B.x, B.y, pw, B.h); const hot = clamp((s.T - 20) / 280, -.3, 1);
    inside(g, B.x, B.y, pw, B.h, () => { if (hot > 0) { g.fillStyle = `rgba(240,110,70,${.14 * hot})`; g.fillRect(B.x, B.y, pw, B.h); } lattice(g, B.x, B.y, B.x + pw, B.y + B.h, small ? 28 : 52, small ? 4.2 : 8, (small ? 1.4 : 2.6) * sqrt((s.T + 273) / 293) ** 2.4, still ? 0 : m.t, .36); for (const p of m.mem.E) { const top = small ? 50 : 76, x = B.x + p.x * pw, y = B.y + top + p.y * (B.h - top - er * 1.5); if (p.f > 0) ring(g, x, y, er + (small ? 3 : 6) * (1 - p.f / .22) + 2, `rgba(194,58,43,${p.f * 3})`, 2); el(g, x, y, er); } });
    pen.arrow(g, B.x + pw * .94, B.y + (small ? 14 : 24), B.x + pw * .94 - (small ? 8 : 14) - pw * .42 * s.E / .1, B.y + (small ? 14 : 24), EF, small ? 3.4 : 6); pen.chip(g, '전기장', B.x + pw - (small ? 6 : 12), B.y + (small ? 33 : 52), px, {al: 'right', c: EF});
    const x = B.x + B.w - bw, b0 = B.y + B.h - (small ? 16 : 30), top = B.y + (small ? 44 : 70), hi = .5, Y = v => b0 - (b0 - top) * min(1, v / hi), v = V2(s), vs = still || m.mem.avg == null ? v : m.mem.avg * M.speed(.05, 20), z = bw * .3, X = x + bw * .34; card(g, x, B.y, bw, B.h); pen.text(g, small ? '유동 속력' : '유동 속력 (mm/s)', x + bw / 2, B.y + (small ? 14 : 24), px, {halo: 0, c: VELT, w: 600}); pen.box(g, X - z / 2, top, z, b0 - top, 3, '#f0f3f6'); pen.box(g, X - z / 2, Y(vs), z, b0 - Y(vs), 3, 'rgba(217,100,12,.55)'); pen.line(g, [[X - z * .7, Y(v)], [X + z * .7, Y(v)]], VELT, small ? 2.4 : 4); pen.text(g, vn(v), X + z * .85, Y(v), px + (small ? 0 : 1), {al: 'left', halo: 0, c: VELT, w: 700}); if (!small) pen.text(g, '막대는 전자 30개의 평균', x + bw / 2, B.y + 48, 13.5, {halo: 0, c: C.soft}); veil(g, m.A.x0, h);
  };
  /* 문제: 한 번의 비행 */
  const calc = (g, w, h, m) => {
    const {small, ui} = m, B = area2(m), on = ui.calc > 1, px = small ? 13 : 17; if (on) return push(g, w, h, m); room(g, w, h); panel(g, B.x, B.y, B.w, B.h); const t = still ? 1.4 : m.t % 3.2, n = 4, k = clamp(t / 2.9, 0, .999), x0 = B.x + B.w * .1, x1 = B.x + B.w * .9, Y = u => B.y + B.h * (.62 - [.0, .22, .05, .3, .1][floor(u * n)] * (1 - u * n % 1) - [.22, .05, .3, .1, .2][floor(u * n)] * (u * n % 1)); inside(g, B.x, B.y, B.w, B.h, () => lattice(g, B.x, B.y, B.x + B.w, B.y + B.h, small ? 28 : 54, small ? 4.2 : 8, small ? 1 : 1.8, still ? 0 : m.t, .32)); const P = Array.from({length: 41}, (_, i) => { const u = k * i / 40; return [mix(x0, x1, u), Y(u)]; }); pen.line(g, P, NEG, small ? 1.8 : 3); for (let i = 1; i < n; i++) if (k > i / n) pen.dot(g, mix(x0, x1, i / n), Y(i / n - 1e-6), small ? 3 : 5, HEAT); el(g, ...P[40], small ? 6.5 : 11, 1);
    pen.arrow(g, B.x + B.w * .6, B.y + (small ? 18 : 34), B.x + B.w * .4, B.y + (small ? 18 : 34), EF, small ? 4 : 7); pen.chip(g, '0.02 V/m', B.x + B.w * .6 + (small ? 8 : 16), B.y + (small ? 18 : 34), px, {al: 'left', c: EF}); pen.chip(g, small ? '평균 2.5 × 10⁻¹⁴초마다' : '평균 2.5 × 10⁻¹⁴초마다 부딪혀요', B.x + B.w / 2, B.y + B.h - (small ? 18 : 32), px, {c: TIM, W: w}); veil(g, m.A.x0, h);
  };
  /* 부딪힘이 없다면 */
  const never = (g, w, h, m) => {
    const {small, ui} = m, B = area2(m), on = ui.never > 1, px = small ? 13 : 16, T = 7.6, t = still ? 6 : m.t % T, k = clamp((t - .4) / 4.6, 0, 1), fd = still || !on ? 1 : 1 - ease((t - T + .5) / .45), ph = B.h * (on ? .34 : .5), y = on ? B.y + (small ? 2 : 6) : B.y + B.h * .25, r = ph / 2; room(g, w, h);
    pen.box(g, B.x, y, B.w, ph, r * .5, 'rgba(220,232,246,.9)'); g.strokeStyle = '#9fb4c8'; g.lineWidth = small ? 1.8 : 3; g.stroke(); pen.arrow(g, B.x + B.w * .62, y + ph * .2, B.x + B.w * .38, y + ph * .2, EF, small ? 3.4 : 6); pen.text(g, '전기장', B.x + B.w * .62 + (small ? 8 : 14), y + ph * .2, px, {al: 'left', halo: 0, c: '#8a3180', w: 600}); const er = small ? 6.5 : 11;
    for (let i = 0; i < 5; i++) { const u = on ? (k * k * 1.05 + i * .02) : .1 + i * .17 + (still ? 0 : .012 * sin(m.t * 2.5 + i * 2)), x = B.x + B.w * (.05 + u), yy = y + ph * (.45 + .1 * ((i * 3) % 5)); if (x < B.x + B.w - er) faded(g, fd, () => { if (on) pen.arrow(g, x, yy, x + (small ? 50 : 110) * k + er, yy, VEL, small ? 2.6 : 4.6); el(g, x, yy, er); }); }
    if (!on) pen.text(g, '부딪힐 것이 아무것도 없는 관', B.x + B.w / 2, y + ph + (small ? 18 : 30), px, {c: C.soft, w: 600}); else { const y2 = y + ph + (small ? 8 : 20), P = plotS(g, m, B.x, y2, B.w, B.y + B.h - y2, {x1: F12.total, y1: 13, yn: '전자의 속력'}), tt = k * F12.total; faded(g, fd, () => { saw(g, P, F12, 1, tt, 'rgba(110,122,136,.8)', small ? 1.6 : 2.6); pen.line(g, [[P.X(0), P.Y(0)], [P.X(tt), P.Y(tt)]], VEL, small ? 3 : 5); pen.dot(g, P.X(tt), P.Y(tt), small ? 4 : 7, VEL); }); pen.text(g, small ? '부딪히는 도선' : '부딪히는 도선이라면', P.X(F12.total * (small ? .72 : .6)), P.Y(small ? 5.1 : 4.8), px, {c: '#66727e', w: 600}); } veil(g, m.A.x0, h);
  };

  const drude = {
    k: '충돌', nick: '부딪히며 가는 전자',
    s: {E: .02, T: 20}, b: {E: .02, T: 20}, act: 'E', cols: '1.05fr 1fr 1.1fr 1fr',
    n: {
      E: {i: 1, at: [0, 0], n: '전기장 E', u: 'V/m', d: 2, min: .01, max: .1, step: .01, x0: 0, c: EF},
      T: {i: 1, at: [0, 1], n: '온도', u: '°C', min: -50, max: 300, step: 2, x0: -50, c: HEAT, tag: () => ''},
      t: {at: [1, 1], n: '부딪히는 사이 τ', u: 'fs', d: 1, fmt: v => trim(v, 1), c: TIM, f: TC, lo: () => 0, hi: () => 38, e: () => 'm ÷ (nq²ρ)'},
      v: {at: [2, .5], n: '유동 속력 v', u: 'mm/s', d: 2, fmt: vn, c: VEL, t: VELT, f: V2, e: s => `q × ${tint(EF, num(s.E, 2) + ' V/m')} × ${tint(TIM, trim(TC(s), 1) + ' fs')} ÷ m`},
      J: {at: [3, .5], n: '전류 밀도 J', u: 'A/mm²', d: 1, fmt: v => trim(v, 1), c: DEN, f: J2, e: s => `13.6 C/mm³ × ${tint(VELT, vn(V2(s)) + ' mm/s')}`},
    },
    l: [['E', 'v', '세게 밀수록'], ['T', 't', '뜨거울수록 짧게'], ['t', 'v'], ['v', 'J']],
    enter(m) { m.mem.own = 0; seedSim(m); },
    touch(m) { m.mem.own = 1; if (m.ui.aim) m.ui.wait = 1; },
    tick: tickSim,
    steps: [
      {
        k: '예상', h: '구리줄을 불로 달구면<br>흐르는 전류는 어떻게 될까요?', p: '전지에 전구와 구리 코일을 이었어요. 전지는 그대로 두고 코일만 뜨겁게 달궈요.',
        s: {E: .02, T: 20}, show: [], lit: [], fix: 1, ui: {burn: 1}, ask: ['세진다', '약해진다', '그대로다'],
        a: {h: '전류가 약해져<br>전구가 어두워져요', show: [], ui: {burn: 2}, p: ['열을 받아 전자가 빨라질 것 같지요. 그런데 구리에서는 길을 막는 것이 더 심해져요.', '맞아요. 276 °C에서는 코일의 저항이 2배가 돼요. 전자가 가는 길에 무슨 일이 생길까요?', '코일의 저항이 점점 커져요. 276 °C에서는 처음의 2배예요.']},
        go: '왜 약해질까요?',
      },
      {
        k: '부딪힘', h: '부딪힐 때마다<br>방향을 까맣게 잊어요', p: '전자는 곧게 날다가 원자의 떨림이나 흠에 부딪혀 아무 쪽으로나 튕겨요. 한참을 날아도 출발한 자리에서 멀리 가지 못해요. 부딪히는 사이의 평균 시간 τ는 약 25 fs(10⁻¹⁵초의 25배)예요.',
        s: {E: .02, T: 20}, show: ['t'], lit: ['t'], fix: 1, ui: {walk: 1},
      },
      {
        k: '밀림', h: '다음에 부딪힐 때까지만<br>전기장이 밀어요', p: '밀려서 얻은 속도는 부딪히면 사라지고 다시 0에서 시작해요. 짧고 긴 비행이 섞인 톱니를 평균하면 <b>v = qEτ/m</b>이에요. 회색은 전기장이 없을 때의 길이고, 밀림은 크게 부풀렸어요.',
        s: {E: .02, T: 20}, show: ['t', 'v'], lit: ['E', 't', 'v'], fix: 1, ui: {push: 1},
      },
      {
        k: '옴의 법칙', h: '전기장이 2배면<br>쏠림도 꼭 2배예요', p: '전자는 원래 아주 빠르게 날고 있어서 전기장을 걸어도 부딪히는 때(붉은 줄)는 그대로예요. 기울기만 2배가 되니 평균도 2배예요. 그래서 전류가 전압에 비례해요. <b>J = σE</b>',
        s: {E: .04, T: 20}, b: {E: .02, T: 20}, show: ['t', 'v', 'J'], lit: ['E', 'v', 'J'], fix: 1, ui: {twice: 1},
      },
      {
        k: '온도', h: '뜨거우면 원자가 크게 떨어<br>더 자주 부딪혀요', p: '같은 시간 동안 20 °C에서는 11번, 200 °C에서는 19번 부딪혀요. 밀릴 틈이 짧아지니 쏠림이 느려져요. 구리줄의 저항이 온도에 따라 커지는 까닭이에요.',
        s: {E: .02, T: 200}, b: {E: .02, T: 20}, act: 'T', show: ['t', 'v', 'J'], lit: ['T', 't', 'v', 'J'], fix: 1, ui: {warm: 1},
      },
      {
        k: '합치기', h: '구리는 길이 막히고<br>규소는 전자가 늘어나요', p: '전도도 σ = nq²τ/m에는 전자의 수 n과 시간 τ가 함께 들어 있어요. 구리는 n이 그대로인데 τ가 짧아지고, 규소는 묶여 있던 전자가 풀려나 n이 훨씬 크게 늘어요. 늘어난 전자는 줄여서 그렸어요.',
        s: {E: .02, T: 100}, b: {E: .02, T: 20}, act: 'T', show: ['t', 'v', 'J'], lit: [], fix: 1, ui: {semi: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `전자는 평균<br>${vn(V2(s))} mm/s로 쏠려요`, p: '전기장과 온도를 바꿔 보세요. 붉은 고리는 방금 부딪힌 전자예요. 저마다 들쭉날쭉해도 평균은 식의 값(굵은 선) 둘레에 머물러요. <b>σ = nq²τ/m</b>',
        s: {E: .06, T: 20}, b: {E: .02, T: 20}, ui: {sim: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 전자의 유동 속력은<br>얼마일까요?', p: '전기장은 0.02 V/m이고 부딪히는 사이의 평균 시간은 2.5 × 10⁻¹⁴초예요. 전자의 q/m은 1.76 × 10¹¹ C/kg이에요.',
            s: {E: .02, T: 20}, b: {E: .02, T: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.t = 0; }, ask: ['0.044 mm/s', '0.088 mm/s', '0.88 m/s'], ok: 1,
            yes: '맞았어요. 0.088 mm/s예요', yp: 'v = qEτ/m = 1.76 × 10¹¹ × 0.02 × 2.5 × 10⁻¹⁴ = 8.8 × 10⁻⁵ m/s예요. 드물게 오래 나는 비행이 평균을 끌어올려 ½을 붙이지 않아요.',
            why: ['모든 비행이 똑같이 τ만큼 걸린다고 보고 ½을 붙인 값이에요. 실제로는 짧은 비행과 긴 비행이 섞여 있어요.', '', '10의 지수를 다시 세어 보세요. 11 − 2 − 14를 더해 보세요.'],
          },
          {
            h: '전류를 절반으로 줄이려면<br>몇 °C로 달궈야 할까요?', p: '구리 코일의 저항은 20 °C에서 1 °C 오를 때마다 0.39%씩 커져요. 전지에 코일만 이었고 전압은 그대로예요. 온도를 정하고 달궈 보세요.',
            s: {E: .02, T: 100}, b: {E: .02, T: 20}, act: 'T', show: [], lit: ['T'], keep: 1, fix: ['E'], ui: {aim: 1, wait: 1}, btn: '달구기', throw: () => 2.2, after: {aim: 2, wait: 0},
            ok: ({s}) => abs(s.T - 276) < 9, yes: '맞았어요. 약 276 °C예요', yp: '저항이 2배가 되어야 하니 1 + 0.0039 × ΔT = 2, ΔT = 256 °C예요. 부딪히는 사이의 시간 τ도 이때 절반이 돼요.',
            no: ({s}) => (s.T < 276 ? `전류가 처음의 ${num(100 / (1 + M.AL * (s.T - 20)))}%예요. 더 달궈 보세요.` : `전류가 처음의 ${num(100 / (1 + M.AL * (s.T - 20)))}%까지 줄었어요. 조금 식혀 보세요.`),
          },
          {
            h: '전기장을 2배로 걸면<br>부딪히는 사이의 시간은?', p: '온도는 그대로 두고 전지를 하나 더 이어 구리 속의 전기장을 2배로 만들어요.',
            s: {E: .04, T: 20}, b: {E: .02, T: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 0, twice: 2}, then: m => { m.t = 0; }, ask: ['절반이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '전자는 이미 1초에 1570 km로 날고 있어요. 전기장이 더하는 0.0001 m/s 남짓은 부딪히는 때를 바꾸지 못해요. τ가 그대로라서 옴의 법칙이 성립해요.',
            why: ['두 배로 빨라져 더 일찍 부딪힌다고 본 것 같아요. 원래의 빠르기에 견주면 얼마나 늘었을까요?', '', '세게 민다고 길이 더 비지는 않아요.'],
          },
          {
            h: '부딪힘이 하나도 없다면<br>전류는 어떻게 될까요?', p: '부딪힐 것이 아무것도 없는 관 속의 전자에 일정한 전기장을 계속 걸어 둬요. 전자끼리 미는 힘은 생각하지 않아요.',
            s: {E: .02, T: 20}, b: {E: .02, T: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {never: 1}, after: {never: 2}, then: m => { m.t = 0; }, ask: ['곧 일정해진다', '계속 세진다', '흐르지 않는다'], ok: 1,
            yes: '맞았어요. 계속 세져요', yp: 'τ가 끝없이 길어지면 v = qEτ/m도 끝이 없어요. 힘이 일정하면 가속도가 일정하니까요. 도선에서 전류가 일정한 것은 부딪히며 얻은 속도를 자꾸 잃기 때문이에요.',
            why: ['도선에서는 그래요. 얻은 속도를 잃게 하는 것이 무엇이었나요?', '', '막는 것이 없으니 오히려 잘 흘러요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.burn || ui.aim) return burner(g, w, h, m);
      if (ui.walk) return walk0(g, w, h, m);
      if (ui.push) return push(g, w, h, m);
      if (ui.twice) return twice(g, w, h, m);
      if (ui.warm) return warm(g, w, h, m);
      if (ui.semi) return semi(g, w, h, m);
      if (ui.calc) return calc(g, w, h, m);
      if (ui.never) return never(g, w, h, m);
      return free2(g, w, h, m);
    },
  };

  Flow.add('X22-03', {parts: [slow, drude]});
})();
