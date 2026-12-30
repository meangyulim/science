/* G1-01 공기 저항과 종단 속도: 안개비 방울(저항이 속력에 비례)과 스카이다이버(저항이 속력의 제곱에 비례).
   주황은 무게, 파랑은 공기 저항, 빨강은 남은 힘과 가속도, 보라는 속력. 계산은 G1-01-model.js (g = 10 m/s²) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot} = Math;
  const TIME = C.green, SIZE = '#17767c', WT = C.orange, WTT = C.orangeT, AIR = C.blue, NET = C.red, VEL = C.plum, GREY = '#76838f', TAU = '#7a6200';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 30, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 100, h);
  };
  const ease = k => k * k * (3 - 2 * k);

  /* ══ 1. 안개비 방울 ══ */
  const D0 = .08, sp = s => M.speed(s.t, s.d), VT = s => M.vt(s.d), FR = s => 100 * M.frac(s.t, s.d);
  /* 비 오는 뜰: 흐릿한 잎과 빛방울 */
  const leaf = (g, x, y, L, W, a, c, c2) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, -W, L * .7, -W * .8, L, 0); g.bezierCurveTo(L * .7, W * .8, L * .25, W, 0, 0); g.fillStyle = c; g.fill();
    if (c2) { pen.line(g, [[0, 0], [L * .96, 0]], c2, max(1, L * .012)); for (let i = 1; i < 7; i++) for (const q of [-1, 1]) pen.line(g, [[L * i / 8, 0], [L * (i / 8 + .13), q * W * .62 * sin(PI * (i / 8 + .06))]], c2, max(.8, L * .006)); }
    g.restore();
  };
  const bead = (g, x, y, r, a = 1) => {
    g.save(); g.globalAlpha *= a;
    const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
    s.addColorStop(0, '#ffffff'); s.addColorStop(.3, '#cfe6f7'); s.addColorStop(.75, '#7db4dc'); s.addColorStop(1, '#4c8cbd');
    pen.dot(g, x, y, r, s);
    oval(g, x + r * .3, y + r * .45, r * .36, r * .16, 'rgba(255,255,255,.5)', -.6);
    g.restore();
  };
  const yard = (g, w, h, m, big) => {
    const {A, small} = m, W = w - A.x0, X = k => A.x0 + W * k, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, h, '#dfeaf0', '#eef4ee');
    for (const [x, y, r, c] of [[.12, .3, 90, '196,221,206'], [.36, .12, 70, '214,226,238'], [.62, .5, 120, '203,226,208'], [.86, .2, 95, '224,214,236'], [.95, .72, 110, '196,221,206'], [.3, .86, 110, '213,231,207']]) {
      const s = g.createRadialGradient(X(x), h * y, 0, X(x), h * y, r * q);
      s.addColorStop(0, `rgba(${c},.75)`); s.addColorStop(.75, `rgba(${c},.5)`); s.addColorStop(1, `rgba(${c},0)`);
      pen.dot(g, X(x), h * y, r * q, s);
    }
    /* 멀리 내리는 안개비 */
    for (let i = 0; i < 46; i++) { const x = X((i * .381) % 1), y = ((i * 73.7 + m.t * (small ? 14 : 24)) % (h + 20)) - 10; pen.dot(g, x, y, (small ? .9 : 1.5) * (1 + i % 3 * .3), 'rgba(130,160,185,.4)'); }
    if (big !== 0) {
      leaf(g, w + 20 * q, h + 6 * q, 260 * q, 62 * q, PI * 1.13, '#7fb287', '#a9cfac');
      leaf(g, w + 10 * q, h - 70 * q, 170 * q, 40 * q, PI * 1.22, '#94c29a', '#bbdabb');
      for (const [a, b, r] of [[96, 34, 8], [150, 47, 5.5], [70, 104, 6]]) bead(g, w - a * q, h - b * q, r * q);
    }
    veil(g, m, h, '250,252,252');
  };

  /* 확대경: 방울과 위로 지나가는 공기. v 는 속력(cm/s), full 은 종단 속도 */
  const lens = (g, m, x, y, R, v, full, r, o = {}) => {
    const {small, fs} = m, k = v / full, aw = small ? 4 : 7, L = o.L || R * .62;
    g.save(); g.shadowColor = 'rgba(40,70,90,.3)'; g.shadowBlur = 16; g.shadowOffsetY = 4; pen.dot(g, x, y, R, '#f3f8fb'); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    const s = g.createRadialGradient(x - R * .3, y - R * .4, R * .1, x, y, R);
    s.addColorStop(0, '#fbfdfe'); s.addColorStop(1, '#dbe9f2');
    pen.dot(g, x, y, R, s);
    const N = 9, len = R * .5 * v / 20, step = R * .52, shift = (m.t * R * .9 * v / 20) % step;
    for (let i = 0; i < N; i++) {
      const u = (i - (N - 1) / 2) / ((N - 1) / 2) * R * .95, sg = u < 0 ? -1 : 1, at = q => x + (abs(u) < 1 ? 0 : sg * hypot(u, r * 1.25 * Math.exp(-(((q - y) / (r * 1.5)) ** 2))));
      if (abs(u) < 1) continue;
      for (let q = y + R + step - shift + (i % 2) * step / 2; q > y - R - step; q -= step) { const p = []; for (let j = 0; j <= 6; j++) { const z = q - len * j / 6; p.push([at(z), z]); } pen.line(g, p, 'rgba(105,150,190,.5)', small ? 1.4 : 2.2); }
    }
    g.restore();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.lineWidth = small ? 3 : 6; g.strokeStyle = '#8fa3b1'; g.stroke();
    g.beginPath(); g.arc(x, y, R - (small ? 1.5 : 3), 0, 7); g.lineWidth = small ? 1 : 1.6; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
    bead(g, x, y, r);
    if (o.f === 0) return;
    pen.arrow(g, x, y, x, y + L, WT, aw);
    if (k > .02 && !o.ask) pen.arrow(g, x, y, x, y - L * k, AIR, aw);
    if (o.ask) pen.chip(g, '저항 ?', x, y - L * .8, fs, {c: AIR});
    if (o.tag) { pen.chip(g, '무게', x + (small ? 6 : 14), y + L * .84, small ? 13 : 15, {al: 'left', c: WTT}); if (k > .3 && !o.ask) pen.chip(g, '저항', x + (small ? 6 : 14), y - L * k * .8, small ? 13 : 15, {al: 'left', c: AIR}); }
  };

  /* 속력–시간 그래프의 틀: 가로 0~0.1초, 세로 0~hi cm/s */
  const frame = (g, m, B, hi = 24, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 30 : 48, r = small ? 19 : 28, pt = small ? 25 : 42, pb = o.pb || (small ? 34 : 52);
    card(g, B.x, B.y, B.w, B.h);
    const X = t => B.x + l + (B.w - l - r) * t / .1, Y = v => B.y + B.h - pb - (B.h - pt - pb) * v / hi;
    pen.text(g, '속력 (cm/s)', B.x + (small ? 8 : 14), B.y + (small ? 12 : 21), px, {al: 'left', halo: 0, c: VEL, w: 600});
    for (let v = 5; v <= 20; v += 5) { pen.line(g, [[X(0), Y(v)], [X(.1), Y(v)]], '#edf1f4', 1.2); if (!(small && v % 10)) pen.text(g, `${v}`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (let i = 1; i <= 5; i++) { pen.line(g, [[X(i * .02), Y(0)], [X(i * .02), Y(0) + 5]], '#8b97a2', 1.5); if (!small || i % 2 || B.w > 260) pen.text(g, trim(i * .02, 2) + (i === 5 ? '초' : ''), X(i * .02), Y(0) + (small ? 13 : 17), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), B.y + pt - 8], [X(0), Y(0)], [X(.1) + 6, Y(0)]], '#8b97a2', 1.8);
    return {X, Y, px};
  };
  const path = (F, d, a = 0, b = .1) => Array.from({length: 61}, (_, i) => { const t = a + (b - a) * i / 60; return [F.X(t), F.Y(M.speed(t, d))]; });
  const goal = (g, m, F, d, lab = 1) => { const y = F.Y(M.vt(d)); pen.line(g, [[F.X(0), y], [F.X(.1), y]], VEL, 1.8, [7, 6]); if (lab) pen.text(g, m.small ? '종단 속도' : `종단 속도 ${trim(M.vt(d), 2)} cm/s`, F.X(.1), y - (m.small ? 9 : 13), F.px, {al: 'right', c: VEL, w: 600}); };
  /* 조각마다 더한 속력을 쌓은 계단. n 조각까지, 마지막 조각은 k 만큼 */
  const stairs = (g, m, F, dt, n, k, o = {}) => {
    const v = M.pieces(dt, round(.1 / dt), D0), {small} = m;
    for (let i = 0; i < min(n + (k > 0 ? 1 : 0), v.length - 1); i++) {
      const q = i < n ? 1 : k, x0 = F.X(i * dt), x1 = F.X((i + 1) * dt), y0 = F.Y(v[i]), y1 = F.Y(v[i] + (v[i + 1] - v[i]) * q), now = i === n - (k > 0 ? 0 : 1) && o.now;
      g.fillStyle = 'rgba(160,58,148,.13)'; g.fillRect(x0, y0, x1 - x0, F.Y(0) - y0);
      g.fillStyle = now ? 'rgba(194,58,43,.62)' : 'rgba(194,58,43,.32)'; g.fillRect(x0, y1, x1 - x0, y0 - y1);
      if (dt > .004) pen.line(g, [[x0, y0], [x1, y0]], 'rgba(255,255,255,.9)', 1.2);
    }
    pen.line(g, v.slice(0, n + 1).map((q, i) => [F.X(i * dt), F.Y(q)]).concat(k > 0 && n < v.length - 1 ? [[F.X((n + k) * dt), F.Y(mix(v[n], v[n + 1], k))]] : []), NET, small ? 2 : 3);
    if (o.lab) for (let i = 0; i < min(4, n + (k === 1 ? 1 : 0)); i++) pen.text(g, `+${trim(v[i + 1] - v[i], 2)}`, F.X((i + 1) * dt) + (small ? 4 : 8), F.Y((v[i] + v[i + 1]) / 2) + (i > 2 ? (small ? 3 : 5) : 0), small ? 13 : 16, {al: 'left', c: NET, w: 600});
    return v;
  };
  /* 되풀이하는 고리: 속력 → 저항 → 남은 가속도 → 더하기 */
  const ring = (g, m, B, v, on, dt = .01) => {
    const {small} = m, k = v / 20, a = M.left(v, D0), px = small ? 13 : 16, gap = small ? 7 : 16, H = (B.h - gap * 3) / 4, x = B.x + (small ? 13 : 30), W = B.w - (small ? 13 : 30);
    const L = [['지금 속력', `${trim(v, 2)} cm/s`, VEL], ['저항', small ? `무게의 ${trim(k * 100, 1)}%` : `무게의 ${trim(k * 100, 1)}%`, AIR], ['남은 가속도', `${trim(a, 2)} m/s²`, NET], [`${trim(dt, 3)}초 동안`, `+${trim(a * dt * 100, 2)} cm/s`, NET]];
    const mid = i => B.y + i * (H + gap) + H / 2;
    pen.line(g, [[x, mid(3)], [x - (small ? 8 : 20), mid(3)], [x - (small ? 8 : 20), mid(0)], [x - (small ? 4 : 8), mid(0)]], on === 4 ? VEL : '#aebac4', small ? 2.4 : 4);
    pen.area(g, [[x - 1, mid(0)], [x - (small ? 9 : 14), mid(0) - (small ? 5 : 8)], [x - (small ? 9 : 14), mid(0) + (small ? 5 : 8)]], on === 4 ? VEL : '#aebac4');
    L.forEach(([t, u, c], i) => {
      const y = B.y + i * (H + gap), hot = on === i;
      card(g, x, y, W, H, small ? 8 : 12);
      if (hot) { g.beginPath(); g.roundRect(x, y, W, H, small ? 8 : 12); g.strokeStyle = c; g.lineWidth = small ? 2 : 3; g.stroke(); }
      if (H < (small ? 40 : 58)) { pen.text(g, t, x + (small ? 8 : 16), y + H / 2, small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, u, x + W - (small ? 7 : 16), y + H / 2, px, {al: 'right', halo: 0, c, w: 600}); }
      else { pen.text(g, t, x + 18, y + H * .3, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, u, x + 18, y + H * .68, 21, {al: 'left', halo: 0, c, w: 600}); }
      if (i < 3) pen.area(g, [[x + W * .5 - (small ? 5 : 9), y + H + 1.5], [x + W * .5 + (small ? 5 : 9), y + H + 1.5], [x + W * .5, y + H + gap - 1]], hot ? c : '#aebac4');
    });
  };

  /* 0.02초마다 찍은 모습: 공기 속의 방울과 공기가 없을 때 */
  const strobe = (g, w, h, m) => {
    const {A, small, fs, ui} = m, top = A.y0 + (small ? 30 : 58), bot = h - (small ? 12 : 26), z = (bot - top) / 5.15, W = w - A.x0, xr = A.x0 + W * (small ? .13 : .1), xa = A.x0 + W * (small ? .36 : .27), xb = A.x0 + W * (small ? .75 : .53), r = small ? 5.5 : 11;
    pen.box(g, xr - (small ? 9 : 16), top - 6, small ? 18 : 32, bot - top + 12, 4, '#f4e7c8');
    for (let i = 0; i <= 50; i++) { const y = top + i * z / 10, b = i % 10 === 0; pen.line(g, [[xr + (small ? 9 : 16), y], [xr + (small ? 9 : 16) - (b ? (small ? 9 : 16) : i % 5 ? 4 : 7) * (small ? .8 : 1), y]], '#8a7040', b ? 1.8 : 1); if (b && i) pen.text(g, `${i / 10}`, xr - (small ? 3 : 7), y, small ? 13 : 14, {halo: 0, c: '#6d5630', w: 600}); }
    pen.text(g, 'cm', xr, top - (small ? 15 : 20), small ? 13 : 14, {c: '#6d5630', w: 600});
    const T = .1, t = ui.wait ? min(.02, .02 * (still ? 1 : m.t * .8 % 2)) : still ? T : min(T, m.t % 5.4 / 36), n = floor(t / .02 + 1e-6);
    const col = (x, f, b, lab, c) => {
      pen.line(g, [[x, top], [x, bot]], 'rgba(110,135,155,.28)', 1.4, [3, 6]);
      let last = top;
      if (!(ui.wait && b)) for (let i = 0; i <= n; i++) {
        const y = top + f(i * .02) * z;
        b ? pen.ball(g, x, y, r, '#a9b4be', .55) : bead(g, x, y, r, .5);
        if (y - last < (small ? 14 : 17)) continue;
        last = y;
        pen.text(g, `${trim(i * .02, 2)}초`, x + r + (small ? 4 : 9), y, small ? 13 : 14, {al: 'left', c: b ? '#5d6b77' : TIME});
      }
      if (ui.wait && b) return;
      const y = top + f(t) * z;
      b ? pen.ball(g, x, y, r, '#8c99a5') : bead(g, x, y, r * 1.12);
      pen.chip(g, lab, x, top - (small ? 19 : 28), fs, {c, W: w});
    };
    if (!ui.wait) col(xb, q => 500 * q * q, 1, small ? '공기가 없다면' : '공기가 없다면', '#4f5c68');
    col(xa, q => M.fall(q, D0), 0, '공기 속', AIR);
    if (ui.wait) {
      const x = small ? A.x0 + W * .55 : A.x0 + W * .47, a = top + z * .1;
      card(g, x, a, small ? W * .42 : 300, small ? 110 : 150);
      const ax = x + (small ? 12 : 26), q = small ? 34 : 46;
      pen.text(g, '0.02초 뒤', ax, a + q * .75, fs, {al: 'left', halo: 0, c: TIME, w: 600}); pen.text(g, '약 13 cm/s', ax, a + q * 1.35, fs + (small ? 1 : 4), {al: 'left', halo: 0, c: VEL, w: 600});
      pen.text(g, '0.1초 뒤', ax, a + q * 2.15, fs, {al: 'left', halo: 0, c: TIME, w: 600}); pen.text(g, '?', ax + (small ? 62 : 82), a + q * 2.15, fs + 8, {al: 'left', halo: 0, c: VEL, w: 600});
    } else if (t >= T - 1e-6) {
      pen.chip(g, '약 20 cm/s', xa + (small ? 34 : 66), top + M.fall(T, D0) * z + (small ? 22 : 34), fs, {c: VEL, W: w});
      pen.chip(g, '100 cm/s', xb - r - (small ? 5 : 12), top + 5 * z - (small ? 4 : 6), fs, {al: 'right', c: '#4f5c68', W: w});
    }
    small ? ['아주 느린 화면', '방울은 크게 그림'].forEach((t, i) => pen.text(g, t, xa + 4, top + (3.3 + i * .52) * z, 13, {c: C.soft})) : pen.chip(g, '아주 느린 화면이에요. 방울은 크게 그렸어요', w - 24, h - 24, 14, {al: 'right', c: C.soft, w: 500});
  };
  /* 확대경 셋: 멈춤, 절반, 종단 속도 */
  const trio = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0 - (small ? 0 : 30), H = h - A.y0, R = small ? min(W / 6.5, H * .26) : min(W / 6.6, H * .27), y = A.y0 + (ui.net ? H * (small ? .4 : .39) : H * (small ? .44 : .45));
    [0, 10, 20].forEach((v, i) => {
      const x = A.x0 + W * (i + .5) / 3, lit = 1;
      lens(g, m, x, y, R, v, 20, R * .22, {tag: i === 2 || (!small && 1), L: R * .66});
      pen.chip(g, `${v} cm/s`, x, y - R - (small ? 14 : 24), fs, {c: VEL, W: w});
      const yb = y + R + (small ? 15 : 28);
      if (!ui.net) pen.chip(g, ['저항 0', '무게의 절반', '무게와 같다'][i], x, yb + (small ? 2 : 6), fs, {c: AIR, W: w});
      else {
        const a = [10, 5, 0][i], L = (small ? 3 : 6) * a, X = x - (small ? 34 : 64), y0 = yb - (small ? 4 : 6);
        if (a) pen.arrow(g, X, y0, X, y0 + L + (small ? 4 : 4), NET, small ? 4 : 7); else pen.dot(g, X, y0 + (small ? 14 : 26), small ? 3.4 : 6, NET);
        pen.text(g, small ? '가속도' : '남은 가속도', X + (small ? 9 : 18), y0 + (small ? 6 : 14), small ? 13 : 15, {al: 'left', c: C.soft});
        pen.text(g, `${a} m/s²`, X + (small ? 9 : 18), y0 + (small ? 24 : 40), fs + (small ? 0 : 3), {al: 'left', c: NET, w: 600});
      }
    });
  };
  const QS = [.02, .03, .04, .05, .06, .07, .08];
  /* 알갱이 막대의 자리: 조각의 길이 0.01초에서 0.001초까지 */
  const grain = (m, B) => ({x0: B.x + (m.small ? 118 : 190), x1: B.x + B.w - (m.small ? 26 : 60), y: B.y + B.h - (m.small ? 17 : 32)});
  const gAt = q => Math.log(q / 10) / Math.log(10);
  const bigBox = m => { const {A, w, h, small} = m; return {x: A.x0 + (small ? 6 : 14), y: A.y0 + (small ? 0 : 12), w: w - A.x0 - (small ? 12 : 44), h: h - A.y0 - (small ? 6 : 34)}; };
  const freeBox = m => { const {A, w, h, small} = m, W = w - A.x0; return small ? {x: A.x0 + 128, y: A.y0, w: W - 134, h: h - A.y0 - 6} : {x: A.x0 + W * .36, y: A.y0 + 12, w: W * .64 - 30, h: h - A.y0 - 40}; };
  const loopBox = m => { const {A, w, h, small} = m, W = w - A.x0, y = A.y0 + (small ? 0 : 12), H = h - y - (small ? 6 : 30), a = small ? min(172, W * .42) : clamp(W * .32, 210, 270); return {L: {x: A.x0 + (small ? 6 : 10), y, w: a, h: H}, R: {x: A.x0 + a + (small ? 14 : 30), y, w: W - a - (small ? 20 : 58), h: H}}; };

  const mist = {
    k: '물방울', nick: '떨어지는 물방울',
    s: {t: .1, d: D0, q: 10}, b: {t: .02, d: D0}, act: 't', cols: '1fr .95fr .95fr 1.3fr',
    n: {
      t: {i: 1, at: [0, 0], n: '떨어진 시간', u: '초', min: 0, max: .1, step: .005, fmt: v => trim(v, 3), c: TIME},
      d: {i: 1, at: [0, 1], n: '방울의 지름', u: 'mm', min: .02, max: .08, step: .01, d: 2, c: SIZE, x0: 0},
      k: {at: [1, 1], n: '시간 상수 m/b', u: '초', fmt: v => trim(v, 4), c: TAU, f: s => M.tau(s.d), e: s => `${tint(SIZE, trim(M.mass(s.d), M.mass(s.d) < 10 ? 1 : 0) + ' ng')} ÷ ${round(M.drag(s.d) / 100) * 100} ng/s`},
      p: {at: [2, 0], n: '종단 속도의 몇 %', u: '%', c: '#5a6b7a', f: FR, e: s => `1 − e<sup>−${trim(s.t, 3)} ÷ ${trim(M.tau(s.d), 4)}</sup>`, tag: () => '', hi: () => 108},
      T: {at: [2, 1], n: '종단 속도', u: 'cm/s', fmt: v => trim(v, 2), c: VEL, f: VT, e: s => `10 m/s² × ${tint(TAU, trim(M.tau(s.d), 4) + '초')}`},
      v: {at: [3, .5], n: '떨어지는 속력', u: 'cm/s', d: 1, c: VEL, f: sp, e: s => `${tint(VEL, trim(VT(s), 2) + ' cm/s')} × ${num(FR(s))}%`, hi: () => 22},
    },
    l: [['t', 'p', '남은 차이가 줄어요'], ['k', 'p'], ['d', 'k'], ['k', 'T', '1초에 10 m/s씩'], ['p', 'v'], ['T', 'v']],
    steps: [
      {
        k: '예상', h: '0.02초 뒤에 약 13 cm/s,<br>0.1초 뒤에는 얼마일까요?', p: '지름 0.08 mm인 안개비 한 방울이 가만히 있다가 떨어져요. 5배 오래 떨어진 뒤의 속력을 골라 보세요.',
        s: {t: .02, d: D0}, b: {t: .02, d: D0}, show: ['v'], fix: 1, ui: {wait: 1}, ask: ['5배인 약 63 cm/s', '3배인 약 38 cm/s', '약 20 cm/s'],
        a: {h: '약 20 cm/s가 되면<br>더 빨라지지 않아요', s: {t: .1}, show: ['v'], ui: {fall: 1}, p: ['공기가 없다면 회색 공처럼 계속 빨라져요. 공기 속의 방울은 간격이 벌어지다가 곧 똑같아져요.', '빨라지는 정도가 줄어든다는 것은 맞아요. 줄다가 아예 멈춰요. 방울 사이의 간격이 곧 똑같아지지요.', '맞아요. 방울 사이의 간격이 벌어지다가 곧 똑같아져요. 왜 그런지 볼까요?']},
        go: '왜 그럴까요?',
      },
      {
        k: '저항', h: '빨라질수록 공기가<br>위로 더 세게 밀어요', p: '이렇게 작은 방울은 저항이 속력에 비례해요. 속력이 2배면 저항도 2배예요. 무게는 언제나 그대로예요. <b>저항 = bv</b>',
        s: {t: .1, d: D0}, show: ['v'], lit: ['v'], fix: 1, ui: {trio: 1},
      },
      {
        k: '남는 힘', h: '저항이 커지는 만큼<br>가속도가 줄어들어요', p: '저항이 무게의 절반이면 가속도도 절반이에요. 둘이 같아지면 0이 되어 그 속력 그대로 떨어져요. 이때의 속력을 <b>종단 속도</b>라고 해요.',
        s: {t: .1, d: D0}, show: ['v', 'T'], lit: ['v', 'T'], fix: 1, ui: {trio: 1, net: 1},
      },
      {
        k: '조각', h: '0.01초마다 가속도를<br>새로 구해서 더해요', p: '속력이 바뀌면 저항도 바뀌니 한 번에 셈할 수 없어요. 그래서 짧은 조각으로 나눠 고리를 돌아요. 더하는 속력이 10, 5, 2.5 cm/s로 줄지요.',
        s: {t: .1, d: D0}, show: ['v', 'T'], lit: ['t', 'v'], fix: 1, ui: {loop: 1},
      },
      {
        k: '잘게', h: '조각을 더 잘게 나누면<br>어떤 모양이 될까요?', p: '그래프 아래의 손잡이를 오른쪽 끝까지 끌어 보세요. 점선은 실제 속력이에요.',
        s: {t: .1, d: D0, q: 10}, show: ['v', 'T'], lit: ['t', 'v'], fix: 1, ui: {fine: 1}, need: m => m.s.q > 80,
        a: {h: '계단이 사라지고<br>매끈한 곡선이 돼요', p: '조각이 크면 그동안 저항이 커진 것을 놓쳐서 실제보다 앞서가요. 끝없이 잘게 하면 실제와 같아져요. 이렇게 미분이 들어간 운동 방정식을 풀어요. <b>ma = mg − bv</b>', show: ['v', 'T'], ui: {fine: 1}},
      },
      {
        k: '63%', h: '0.02초마다 남은 차이가<br>37%로 줄어들어요', p: '종단 속도까지 20 cm/s가 남았다가 7.4, 2.7, 1.0으로 줄어요. 그래서 0.02초 뒤에는 63%, 0.06초 뒤에는 95%예요. 이 0.02초가 <b>시간 상수</b>예요.',
        s: {t: .02, d: D0}, b: {t: .02, d: D0}, lit: ['t', 'k', 'p', 'v'], fix: 1, ui: {gap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (abs(s.d - b.d) > .001 ? `지름이 ${trim(s.d / b.d, 2)}배면 종단 속도는<br>${trim((s.d / b.d) ** 2, 2)}배예요` : `${trim(s.t, 3)}초 뒤에는<br>종단 속도의 ${num(FR(s))}%예요`), p: '작은 방울일수록 느린 종단 속도에 빨리 닿아요. 그래서 안개는 떠 있는 것처럼 보여요. <b>v = (mg/b)(1 − e<sup>−bt/m</sup>)</b>',
        s: {t: .03, d: .04}, b: {t: .03, d: D0}, act: 'd', ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '세 번째 조각이 끝나면<br>속력은 얼마일까요?', p: '종단 속도가 20 cm/s인 방울이에요. 0.01초 조각 둘을 지나 15 cm/s가 됐어요. 저항은 속력에 비례해요. (g = 10 m/s²)',
            s: {t: .03, d: D0}, b: {t: .03, d: D0}, show: ['T'], lit: ['T'], keep: 1, fix: 1, ui: {loop: 1, stop: 2}, after: {stop: 3}, ask: ['17.5 cm/s', '20 cm/s', '25 cm/s'], ok: 0,
            yes: '맞았어요. 17.5 cm/s예요', yp: '15 cm/s일 때 저항은 무게의 75%예요. 남은 가속도는 10 × 0.25 = 2.5 m/s²이고, 0.01초 동안 2.5 cm/s가 더해져요.',
            why: ['', '앞에서처럼 5 cm/s를 또 더한 값이에요. 15 cm/s로 빨라졌으니 저항도 커졌어요.', '저항이 없는 것처럼 10 cm/s를 더한 값이에요. 무게의 몇 %가 상쇄됐는지 보세요.'],
          },
          {
            h: '20 cm/s 그대로 떨어지는<br>방울에 걸린 힘은 어떨까요?', p: '더 빨라지지도 느려지지도 않아요. 무게와 저항을 견주어 보세요.',
            s: {t: .1, d: D0}, b: {t: .1, d: D0}, show: ['T'], lit: ['T'], keep: 1, fix: 1, ui: {one: 1, hide: 1}, after: {hide: 0}, ask: ['무게가 조금 더 크다', '두 힘이 똑같다', '아무 힘도 없다'], ok: 1,
            yes: '맞았어요. 두 힘이 똑같아요', yp: '더하면 0이라서 속력이 바뀌지 않아요. 움직이는 데 힘이 남아 있을 필요는 없어요. 무게가 더 크면 계속 빨라졌을 거예요.',
            why: ['무게가 조금이라도 더 크면 그만큼 계속 빨라져요.', '', '지구는 여전히 방울을 당기고 공기는 방울을 밀어요. 둘을 더한 것이 0이에요.'],
          },
          {
            h: '종단 속도가 5 cm/s인<br>안개 방울을 만들어 보세요', p: '지름 0.08 mm인 방울은 20 cm/s예요. 지름이 2배면 질량은 8배, b는 2배가 돼요.',
            s: {t: .1, d: .07}, b: {t: .1, d: D0}, act: 'd', show: [], lit: ['d'], fix: ['t'], ui: {free: 1, aim: 5, wait: 1}, btn: '떨어뜨리기', throw: () => 2.2, after: {wait: 0},
            ok: m => abs(m.s.d - .04) < .001, yes: '맞았어요. 0.04 mm예요', yp: '종단 속도는 mg/b예요. 지름이 절반이면 질량은 8분의 1, b는 2분의 1이라 종단 속도는 4분의 1이에요. 20 ÷ 4 = 5 cm/s이지요.',
            no: ({s}) => `종단 속도가 ${trim(VT(s), 2)} cm/s였어요. ${s.d > .04 ? '더 작은 방울이어야 해요.' : '조금 더 큰 방울이어야 해요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (m.ui.fine) { const G = grain(m, bigBox(m)); return [{id: 'q', x: mix(G.x0, G.x1, gAt(m.s.q)), y: G.y, r: 34}]; }
      if (!m.ui.k) return [];
      const B = freeBox(m), l = m.small ? 30 : 48, r = m.small ? 19 : 28;
      return [{id: 't', x: B.x + l + (B.w - l - r) * m.s.t / .1, y: B.y + B.h - (m.small ? 34 : 52), r: 30}];
    },
    pull(m, id, x) {
      if (id === 'q') { const G = grain(m, bigBox(m)); m.set({q: 10 * 10 ** clamp((x - G.x0) / (G.x1 - G.x0), 0, 1)}); return; }
      const B = freeBox(m), l = m.small ? 30 : 48, r = m.small ? 19 : 28;
      m.set({t: clamp(round((x - B.x - l) / (B.w - l - r) * 20) * .005, 0, .1)}, 't');
    },
    enter(m) { m.mem = {}; if (!(m.s.q >= 10)) m.s.q = 10; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m;
      yard(g, w, h, m, !small && (ui.wait === 1 && !ui.aim || ui.fall) ? 1 : 0);
      if (ui.trio) return trio(g, w, h, m);
      if (ui.loop) {
        const {L, R} = loopBox(m), T = 2.1, all = 6, u = still ? all - 1 + .99 : (m.t / T) % (all + .6), i = ui.stop ? ui.stop : min(all - 1, floor(u)), k = ui.stop ? 1 : u >= all ? 1 : u % 1, v = M.pieces(.01, 10, D0);
        const n = ui.stop === 3 ? 2 : i, on = ui.stop ? (ui.stop === 3 ? 3 : 0) : k < .2 ? 0 : k < .42 ? 1 : k < .64 ? 2 : k < .86 ? 3 : 4;
        if (ui.stop === 2) { const G = {...L}; card(g, G.x, G.y, G.w, G.h); pen.text(g, small ? '세 번째 조각' : '세 번째 조각에서는?', G.x + G.w / 2, G.y + (small ? 18 : 34), fs, {halo: 0, w: 600}); lens(g, m, G.x + G.w / 2, G.y + G.h * .56, min(G.w * .4, G.h * .33), 15, 20, small ? 11 : 20, {L: small ? 38 : 66}); pen.chip(g, '15 cm/s', G.x + G.w / 2, G.y + G.h - (small ? 14 : 28), fs, {c: VEL}); }
        else ring(g, m, L, v[n], on);
        const F = frame(g, m, R);
        goal(g, m, F, D0);
        stairs(g, m, F, .01, n, ui.stop === 2 ? 0 : ui.stop ? 1 : k < .64 ? 0 : ease(min(1, (k - .64) / .22)), {lab: 1, now: 1});
        if (ui.stop === 2) pen.chip(g, '?', F.X(.025), F.Y(15) - (small ? 13 : 20), fs + 2, {c: NET});
        return;
      }
      if (ui.fine) {
        const B = bigBox(m), F = frame(g, m, B, 24, {pb: small ? 60 : 104}), G = grain(m, B), n = round(s.q), dt = .1 / n;
        goal(g, m, F, D0);
        stairs(g, m, F, dt, n, 0);
        pen.line(g, path(F, D0), VEL, small ? 2.4 : 3.6, n > 80 ? null : [8, 6]);
        pen.text(g, small ? `조각 ${dt.toFixed(3)}초` : `조각의 길이 ${dt.toFixed(3)}초`, B.x + (small ? 10 : 22), G.y, small ? 13 : 16, {al: 'left', halo: 0, c: NET, w: 600});
        const x = mix(G.x0, G.x1, gAt(s.q));
        pen.line(g, [[G.x0, G.y], [G.x1, G.y]], '#dbe2e8', small ? 5 : 8); pen.line(g, [[G.x0, G.y], [x, G.y]], NET, small ? 5 : 8);
        if (!small) pen.text(g, n > 80 ? '실제와 거의 같아요' : '점선이 실제 속력', F.X(.052), F.Y(M.speed(.052, D0)) + 34, 16, {al: 'left', c: VEL, w: 600});
        pen.knob(g, x, G.y, NET, 'x', m.hot === 'q' || m.hold === 'q', small ? 11 : 14);
        return;
      }
      if (ui.gap) {
        const B = bigBox(m), F = frame(g, m, B, 25), on = still ? 9 : m.t / .9;
        goal(g, m, F, D0);
        pen.line(g, [[F.X(0), F.Y(0)], [F.X(.02), F.Y(20)]], TAU, small ? 1.8 : 2.6, [6, 5]);
        if (!small) pen.text(g, '처음처럼 계속 빨라졌다면', F.X(.0215), F.Y(21.9), 15, {al: 'left', c: TAU, w: 500});
        pen.line(g, path(F, D0), VEL, small ? 3 : 5);
        [0, .02, .04, .06].forEach((t, i) => {
          if (on < i + .4) return;
          const v = M.speed(t, D0), x = F.X(t) + (i ? 0 : small ? 3 : 5);
          pen.line(g, [[x, F.Y(v)], [x, F.Y(20)]], NET, small ? 5 : 11);
          const e = num(20 - v, i ? 1 : 0);
          if (i < 2) pen.chip(g, e, x + (small ? 6 : 12), i ? F.Y(17.2) : F.Y(12), small ? 13 : 16, {al: 'left', c: NET});
          else pen.chip(g, e, x + (small ? 0 : 4), F.Y(v) + (small ? 14 : 24), small ? 13 : 16, {al: 'left', c: NET});
          if (i) { pen.dot(g, F.X(t), F.Y(v), small ? 4 : 7, VEL); pen.line(g, [[F.X(t), F.Y(v)], [F.X(t), F.Y(0)]], 'rgba(160,58,148,.4)', 1.4, [4, 4]); pen.chip(g, `${num(100 * M.frac(t, D0))}%`, F.X(t), F.Y(small ? 5 : 4), fs + (small ? 0 : 2), {c: VEL}); }
        });
        const lx = F.X(small ? .052 : .056), ly = F.Y(small ? 11.5 : 11);
        pen.box(g, lx, ly - (small ? 6 : 9), small ? 5 : 11, small ? 12 : 18, 2, NET);
        pen.text(g, small ? '남은 차이' : '종단 속도까지 남은 차이', lx + (small ? 10 : 20), ly, small ? 13 : 16, {al: 'left', c: NET, w: 600});
        return;
      }
      if (ui.one) {
        const W = w - A.x0, H = h - A.y0, R = small ? 84 : min(W * .24, H * .39), x = A.x0 + W * .46, y = A.y0 + H * (small ? .5 : .52);
        lens(g, m, x, y, R, 20, 20, R * .24, {tag: !ui.hide, ask: ui.hide, L: R * .66});
        pen.chip(g, '20 cm/s', x + R + (small ? 8 : 24), y, fs + 2, {al: 'left', c: VEL, W: w});
        return;
      }
      if (ui.free) {
        const B = freeBox(m), W = B.x - A.x0, H = B.h, F = frame(g, m, B), R = small ? 53 : min(W * .42, H * .33), cx = A.x0 + W / 2, cy = B.y + (small ? H * .5 : H * .47), v = sp(s), hide = ui.aim && ui.wait === 1;
        if (abs(s.d - b.d) > .001) { pen.line(g, path(F, b.d), GREY, small ? 2 : 3, [6, 5]); }
        if (ui.aim) { pen.line(g, [[F.X(0), F.Y(ui.aim)], [F.X(.1), F.Y(ui.aim)]], TIME, small ? 2.4 : 4); pen.chip(g, `목표 ${ui.aim} cm/s`, F.X(.1), F.Y(ui.aim) - (small ? 14 : 24), fs, {al: 'right', c: TIME}); }
        const go = ui.aim ? (hide ? 0 : still ? 1 : min(1, m.t / 1.8)) : 1;
        if (!hide) {
          if (!ui.aim) goal(g, m, F, s.d);
          pen.line(g, path(F, s.d, 0, ui.aim ? .1 * go : .1), ui.aim ? VEL : 'rgba(160,58,148,.3)', small ? 3 : 4.5);
          if (!ui.aim) pen.line(g, path(F, s.d, 0, s.t), VEL, small ? 3.4 : 5);
          const t = ui.aim ? .1 * go : s.t;
          pen.line(g, [[F.X(t), F.Y(M.speed(t, s.d))], [F.X(t), F.Y(0)]], 'rgba(31,127,76,.6)', 1.6, [4, 4]);
          pen.dot(g, F.X(t), F.Y(M.speed(t, s.d)), small ? 5 : 8, VEL);
        }
        const u = ui.aim ? M.speed(.1 * go, s.d) : v;
        lens(g, m, cx, cy, R, hide ? 0 : u, VT(s), R * .3 * s.d / .08, {L: R * .72, f: hide ? 0 : 1, tag: !small && !ui.aim});
        pen.chip(g, hide ? `지름 ${num(s.d, 2)} mm` : `${num(u, 1)} cm/s`, cx, cy + R + (small ? 17 : 32), fs, {c: hide ? SIZE : VEL});
        if (!hide && !ui.aim) pen.chip(g, small ? `저항 ${num(FR(s))}%` : `저항은 무게의 ${num(FR(s))}%`, cx, cy - R - (small ? 15 : 26), small ? 13 : 16, {c: AIR});
        if (ui.k) pen.knob(g, F.X(s.t), F.Y(0), TIME, 'x', m.hot === 't' || m.hold === 't', small ? 11 : 14);
        return;
      }
      strobe(g, w, h, m);
    },
  };
  /* ══ 2. 낙하산 ══ */
  const MASS = '#7b5a2e', AREA = '#17767c', KC = '#3e6f96', HI = C.green;
  const W2 = s => s.m * M.G, K2 = s => M.coef(s.S), V2 = s => M.term(s.m, s.S), H2 = s => M.jump(V2(s));
  const cloud = (g, x, y, z, a = .9) => { for (const [dx, dy, r] of [[-1.1, .1, .55], [-.45, -.25, .75], [.4, -.15, .85], [1.15, .12, .55]]) pen.dot(g, x + dx * z, y + dy * z, r * z, `rgba(255,255,255,${a})`); pen.box(g, x - 1.6 * z, y + .02 * z, 3.2 * z, .64 * z, .3 * z, `rgba(255,255,255,${a})`); };
  const air = (g, w, h, m, off = 0) => {
    const {A, small} = m, W = w - A.x0, q = small ? .5 : 1;
    pen.fade(g, 0, 0, w, h, '#a9d2f3', '#e6f3fc');
    for (let i = 0; i < 7; i++) { const H = h + 160 * q, y = (((i * 97.3 * q * 1.3 + 40 - off * (.6 + i % 3 * .25)) % H) + H) % H - 80 * q; cloud(g, A.x0 + W * ((i * .37 + .08) % 1), y, (15 + i % 3 * 9) * q, .5 + i % 3 * .12); }
  };
  const field = (g, w, h, m, y) => {
    pen.fade(g, 0, y, w, h - y, '#b9d99a', '#94c07a');
    for (let i = 0; i < 9; i++) pen.area(g, [[m.A.x0 + i * w * .13, h], [m.A.x0 + i * w * .13 + w * .05, y], [m.A.x0 + i * w * .13 + w * .085, y], [m.A.x0 + i * w * .13 + w * .075, h]], i % 2 ? 'rgba(236,222,150,.35)' : 'rgba(110,165,95,.3)');
  };
  /* 배를 아래로 하고 떨어지는 사람 (z 는 폭의 절반쯤) */
  const diver = (g, x, y, z, col = '#d8513f') => {
    const L = (p, c, k) => pen.line(g, p.map(([a, b]) => [x + a * z, y + b * z]), c, k * z);
    for (const q of [-1, 1]) { L([[q * .14, -.02], [q * .42, -.14], [q * .5, -.52]], '#2f4258', .17); L([[q * .5, -.52], [q * .5, -.6]], '#1d2935', .2); }
    for (const q of [-1, 1]) { L([[q * .2, .04], [q * .66, .08], [q * .86, -.3]], col, .16); pen.dot(g, x + q * .87 * z, y - .36 * z, .085 * z, '#f0c39c'); }
    oval(g, x, y, .3 * z, .2 * z, col); pen.box(g, x - .2 * z, y - .3 * z, .4 * z, .26 * z, .08 * z, '#3a4756');
    pen.dot(g, x, y + .1 * z, .165 * z, '#f0c39c'); g.beginPath(); g.arc(x, y + .06 * z, .18 * z, PI, 0); g.fillStyle = '#f5f7f9'; g.fill(); pen.box(g, x - .15 * z, y + .05 * z, .3 * z, .1 * z, .04 * z, '#26323d');
  };
  /* 낙하산에 매달려 서 있는 사람. 발끝이 (x, y) */
  const hang = (g, x, y, z, col = '#d8513f', land) => {
    const L = (p, c, k) => pen.line(g, p.map(([a, b]) => [x + a * z, y - b * z]), c, k * z);
    for (const q of [-1, 1]) { L([[q * .08, .52], [q * .13, .28], [q * (land ? .1 : .16), .04]], '#2f4258', .12); L([[q * (land ? .1 : .16), .035], [q * .24, .03]], '#1d2935', .1); }
    for (const q of [-1, 1]) { L([[q * .12, .82], [q * .26, 1], [q * .2, 1.2]], col, .1); pen.dot(g, x + q * .2 * z, y - 1.22 * z, .055 * z, '#f0c39c'); }
    pen.box(g, x - .16 * z, y - .9 * z, .32 * z, .42 * z, .08 * z, col); pen.box(g, x - .1 * z, y - .88 * z, .2 * z, .3 * z, .04 * z, '#3a4756');
    pen.dot(g, x, y - 1.04 * z, .125 * z, '#f0c39c'); g.beginPath(); g.arc(x, y - 1.06 * z, .14 * z, PI, 0); g.fillStyle = '#f5f7f9'; g.fill(); pen.box(g, x - .11 * z, y - 1.08 * z, .22 * z, .07 * z, .03 * z, '#26323d');
  };
  /* 낙하산: 아래 가장자리의 가운데가 (x, y), 반폭 R, 줄이 모이는 곳까지 L. k 는 펴진 정도 */
  const canopy = (g, x, y, R, L, k = 1, cols = ['#e85d4a', '#fff4e4']) => {
    const a = R * (.12 + .88 * k), b = R * (.72 + .5 * (1 - k)), N = 8, u = i => sin((i / N - .5) * PI);
    for (let i = 0; i <= N; i += 1) pen.line(g, [[x + a * u(i), y], [x, y + L]], 'rgba(70,85,100,.6)', max(.8, R * .012));
    for (let i = 0; i < N; i++) {
      const p = [];
      for (let j = 0; j <= 10; j++) p.push([x + a * u(i) * sin(j * PI / 20), y - b * cos(j * PI / 20)]);
      const x0 = a * u(i), x1 = a * u(i + 1);
      for (let j = 1; j < 5; j++) p.push([x + mix(x0, x1, j / 5), y - sin(j / 5 * PI) * abs(x1 - x0) * .22]);
      for (let j = 10; j >= 0; j--) p.push([x + x1 * sin(j * PI / 20), y - b * cos(j * PI / 20)]);
      pen.area(g, p, cols[i % 2]);
    }
    const s = g.createLinearGradient(x - a, 0, x + a, 0); s.addColorStop(0, 'rgba(255,255,255,.25)'); s.addColorStop(.35, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(60,20,40,.22)');
    g.beginPath(); g.ellipse(x, y, a, b, 0, PI, 0); g.fillStyle = s; g.fill();
  };
  const crate = (g, x, y, a, t, px) => {
    pen.box(g, x - a, y, a * 2, a * 1.5, 3, '#c89a5e'); g.strokeStyle = '#94693a'; g.lineWidth = max(1.4, a * .07); g.strokeRect(x - a + 1, y + 1, a * 2 - 2, a * 1.5 - 2);
    pen.line(g, [[x - a, y + a * .5], [x + a, y + a * .5]], '#a67a45', max(1, a * .05)); pen.line(g, [[x - a, y + a], [x + a, y + a]], '#a67a45', max(1, a * .05));
    if (t) pen.text(g, t, x, y + a * .75, px, {c: '#4a3312', w: 600, halo: 4, hc: 'rgba(240,215,175,.9)'});
  };
  const SP2 = 10;   // 80 kg 짜리가 50 m/s 로 떨어지다가 50 m² 낙하산을 3초에 걸쳐 펴는 시간표
  const OPEN = M.open(80, 50, 3, SP2);
  const unfold = t => clamp(t / 3, 0, 1) ** 2.2;

  /* 나란히 떨어지는 둘: 하나만 낙하산을 편다. 세로는 떨어진 거리 */
  const pair = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, top = A.y0 + (small ? 52 : 92), bot = h - (small ? 16 : 34), z = (bot - top) / 300, xa = A.x0 + W * (small ? .24 : .2), xb = A.x0 + W * (small ? .47 : .42), xr = A.x0 + W * (small ? .635 : .575), q = small ? 14 : 27, end = 6;
    const t = ui.wait ? 0 : still ? end : min(end, max(0, m.t % (end + 2.6) - .3)), n = floor(t + 1e-6);
    pen.line(g, [[xr, top], [xr, bot]], '#5d7083', small ? 1.8 : 2.6);
    for (let i = 0; i <= 6; i++) { const y = top + i * 50 * z, k = i % 2 === 0; pen.line(g, [[xr - (k ? 9 : 5), y], [xr, y]], '#5d7083', k ? 2 : 1.4); if (k) pen.text(g, `${i * 50}${small ? '' : ' m'}`, xr + 6, y, small ? 13 : 15, {al: 'left', c: '#46596a', hc: 'rgba(230,243,252,.9)', w: 600}); }
    if (!small) pen.text(g, '떨어진 거리', xr + 6, top - 24, 14, {al: 'left', c: '#46596a', hc: 'rgba(230,243,252,.9)'});
    for (let i = 0; i <= n; i++) {
      if (t - i < .01 && i) continue;
      const y1 = top + 50 * i * z, y2 = top + OPEN(i).y * z;
      g.globalAlpha = .34; diver(g, xa, y1, q, '#3f73c4');
      if (i < 4) { if (i) canopy(g, xb, y2 - q * 1.5, q * 1.5, q * 1.3, unfold(i)); diver(g, xb, y2, q * .9); }
      g.globalAlpha = 1;
    }
    const y1 = top + 50 * t * z, y2 = top + OPEN(t).y * z;
    if (y1 < h + 40) diver(g, xa, y1, q * 1.1, '#3f73c4');
    if (t > .15) canopy(g, xb, y2 - q * 1.6, q * 1.75, q * 1.4, unfold(t));
    t > 1.6 ? hang(g, xb, y2 + q * .7, q * 1.3) : diver(g, xb, y2, q * 1.05);
    pen.chip(g, small ? '그대로' : '그대로 떨어져요', xa, A.y0 + (small ? 13 : 22), fs, {c: C.blue, W: w}); pen.chip(g, small ? '펴는 쪽' : '낙하산을 펴요', xb + (small ? 4 : 0), A.y0 + (small ? 13 : 22), fs, {c: C.red, W: w});
    if (ui.wait) return;
    pen.chip(g, `${num(t, 0)}초 뒤`, xr - (small ? 12 : 18), h - (small ? 14 : 30), fs, {al: 'right', c: TIME, W: w});
    /* 파란 사람의 머리에 달린 카메라 */
    const cw = small ? 100 : 212, ch = small ? 118 : 250, cx = w - cw - (small ? 7 : 30), cy = A.y0 + (small ? 24 : 58);
    pen.box(g, cx - (small ? 4 : 8), cy - (small ? 4 : 8), cw + (small ? 8 : 16), ch + (small ? 8 : 16), small ? 8 : 14, '#2b3640');
    g.save(); g.beginPath(); g.roundRect(cx, cy, cw, ch, small ? 5 : 8); g.clip();
    pen.fade(g, cx, cy, cw, ch, '#8fc4ee', '#d6ecfb');
    for (let i = 0; i < 4; i++) { const H = ch + 60, y = cy + ((((i * 71 - 50 * t * 6) % H) + H) % H) - 30; cloud(g, cx + cw * ((i * .43 + .15) % 1), y, small ? 9 : 17, .55); }
    const rel = 50 * t - OPEN(t).y, dy = rel * ch / 330, Q = (small ? 19 : 40) * (1 - rel / 480), yy = cy + ch * .8 - dy;
    if (t > .15) canopy(g, cx + cw / 2, yy - Q * 1.6, Q * 1.6, Q * 1.4, unfold(t));
    t > 1.6 ? hang(g, cx + cw / 2, yy + Q * .7, Q * 1.3) : diver(g, cx + cw / 2, yy, Q);
    g.restore();
    pen.text(g, small ? '파란 쪽이 본 모습' : '파란 사람이 찍은 영상', cx + cw / 2, cy + ch + (small ? 17 : 28), small ? 13 : 16, {c: C.blue, w: 600});
  };

  /* 1초 동안 쓸고 지나간 공기: 25 m/s 와 50 m/s */
  const sweep = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, top = A.y0 + (small ? 38 : 62), z = (h - top - (small ? 20 : 34)) / 50, hw = small ? 25 : 50, T = 2.6, k = still ? 1 : clamp((m.t % (T + 1.6)) / T, 0, 1), px = small ? 13 : 16;
    [[25, .15, 1], [50, .5, 2]].forEach(([v, kx, n]) => {
      const x = A.x0 + W * (small ? kx + .01 : kx), L = v * z, y = top + L * k, R = small ? 11 : 22;
      pen.box(g, x - hw, top, hw * 2, L, 4, 'rgba(255,255,255,.5)');
      pen.box(g, x - hw, top, hw * 2, L * k, 4, 'rgba(35,96,196,.16)');
      pen.line(g, [[x - hw, top], [x - hw, top + L], [x + hw, top + L], [x + hw, top]], 'rgba(60,110,170,.65)', 1.6, [5, 4]);
      for (let i = 0; i < n * 14; i++) {
        const a = x + hw * (((i * .618 + .13) % 1) * 1.76 - .88), b = top + L * ((i + .5) / (n * 14)), hit = b < y + R * .3;
        if (!hit) pen.dot(g, a, b, small ? 2.1 : 3.8, '#5f97cc');
        else { const s = a < x ? -1 : 1, d = min(1, (y - b) / (L * .2)), e = hw + (small ? 3 : 7) + ((i * 7) % 5) * (small ? 1.2 : 2.4); pen.dot(g, mix(a, x + s * e, ease(clamp(d, 0, 1))), b + (y - b) * .1, small ? 2.1 : 3.8, '#2360c4'); }
      }
      diver(g, x, y, small ? 21 : 42, '#d8513f');
      pen.chip(g, `${v} m/s`, x, top - (small ? 23 : 30), fs, {c: VEL, W: w});
      pen.span(g, x + hw + (small ? 14 : 30), top, x + hw + (small ? 14 : 30), top + L, '#46596a', small ? 1.8 : 2.4, small ? 3 : 5);
      pen.chip(g, small ? `${v} m` : `1초에 ${v} m`, x + hw + (small ? 14 : 30), top + L * .5, px, {c: '#46596a'});
    });
    /* 저항: 200 N 짜리 네모 */
    const a = small ? 33 : 74, x0 = A.x0 + W * (small ? .755 : .755), y0 = A.y0 + (small ? 70 : 128);
    const sq = (x, y) => { pen.box(g, x, y, a - 3, a - 3, small ? 4 : 8, AIR); pen.text(g, small ? '200' : '200 N', x + (a - 3) / 2, y + (a - 3) / 2, small ? 13 : 16, {c: '#fff', halo: 0, w: 600}); };
    pen.chip(g, '25 m/s의 저항', x0 + a, y0 - (small ? 46 : 84) + (small ? 0 : 6), small ? 13 : 16, {c: AIR, W: w});
    sq(x0 + a / 2, y0 - (small ? 32 : 54));
    const y2 = y0 + (small ? 40 : 92);
    pen.chip(g, '50 m/s의 저항', x0 + a, y2 - (small ? 14 : 30), small ? 13 : 16, {c: AIR, W: w});
    for (let i = 0; i < 4; i++) sq(x0 + (i % 2) * a, y2 + (small ? 0 : -6) + floor(i / 2) * a);
    pen.text(g, small ? '공기 2배' : '부딪치는 공기 2배', x0 + a - 2, y2 + a * 2 + (small ? 8 : 12), small ? 13 : 15, {c: '#24466f', w: 600, hc: 'rgba(230,243,252,.95)'});
    g.save(); g.translate(x0 - (small ? 9 : 16), y2 + a - (small ? 0 : 6)); g.rotate(-PI / 2); pen.text(g, small ? '세기 2배' : '부딪치는 세기 2배', 0, 0, small ? 13 : 15, {c: '#24466f', w: 600, hc: 'rgba(230,243,252,.95)'}); g.restore();
  };

  /* 저항–속력 그래프. list: [{k, W, c, ck}] */
  const parab = (g, m, B, vx, ry, list, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 36 : 56, r = small ? 16 : 30, pt = small ? 26 : 44, pb = small ? 32 : 48;
    card(g, B.x, B.y, B.w, B.h);
    const X = v => B.x + l + (B.w - l - r) * v / vx, Y = f => B.y + B.h - pb - (B.h - pt - pb) * f / ry;
    pen.text(g, '힘 (N)', B.x + (small ? 8 : 14), B.y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: AIR, w: 600});
    pen.text(g, '속력 (m/s)', B.x + B.w - (small ? 8 : 16), B.y + B.h - (small ? 9 : 14), px, {al: 'right', halo: 0, c: VEL, w: 600});
    for (let i = 1; i <= 5; i++) if (i * o.dv <= vx) { pen.text(g, `${trim(i * o.dv)}`, X(i * o.dv), Y(0) + (small ? 10 : 15), px, {halo: 0, c: C.soft}); pen.line(g, [[X(i * o.dv), Y(0)], [X(i * o.dv), Y(0) - 5]], '#8b97a2', 1.4); }
    for (let f = o.df; f <= ry; f += o.df) { pen.line(g, [[X(0), Y(f)], [X(vx), Y(f)]], '#eef2f5', 1.2); pen.text(g, `${f}`, X(0) - (small ? 5 : 9), Y(f), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), B.y + pt - 8], [X(0), Y(0)], [X(vx) + 8, Y(0)]], '#8b97a2', 1.8);
    for (const {k, W, t} of list) {
      pen.line(g, [[X(0), Y(W)], [X(vx), Y(W)]], WT, small ? 2.2 : 3.2);
      pen.text(g, t || `무게 ${num(W)} N`, X(o.wx || 0) + (small ? 5 : 10), Y(W) - (small ? 9 : 14), px, {al: 'left', c: WTT, w: 600});
      const e = min(vx, sqrt(ry / k));
      pen.line(g, Array.from({length: 41}, (_, i) => [X(e * i / 40), Y(k * (e * i / 40) ** 2)]), AIR, small ? 2.8 : 4.5);
    }
    return {X, Y, px};
  };
  const rightBox = (m, k = .4) => { const {A, w, h, small} = m, W = w - A.x0, x = A.x0 + W * (small ? .42 : k); return {x, y: A.y0 + (small ? 0 : 14), w: w - x - (small ? 6 : 30), h: h - A.y0 - (small ? 6 : 44)}; };
  const force = (g, m, x, yb, yt, Wn, Rn, L, o = {}) => {
    const {small} = m, aw = small ? 4 : 8, px = small ? 13 : 16;
    pen.arrow(g, x, yb, x, yb + Wn * L, WT, aw);
    if (o.lab !== 0) pen.chip(g, small ? '무게' : `무게 ${num(Wn * 800)} N`, x + (small ? 7 : 14), yb + Wn * L * .72, px, {al: 'left', c: WTT, W: m.w});
    if (Rn > .02) { pen.arrow(g, x, yt, x, yt - Rn * L, AIR, aw); if (o.lab !== 0) pen.chip(g, small ? '저항' : `저항 ${num(round(Rn * 80) * 10)} N`, x + (small ? 7 : 14), yt - min(Rn * L * .75, yt - m.A.y0 - 14), px, {al: 'left', c: AIR, W: m.w}); }
  };

  const chute = {
    k: '낙하산', nick: '낙하산',
    s: {m: 80, S: 50}, b: {m: 80, S: 0}, act: 'S', cols: '1fr 1fr 1.2fr 1.25fr',
    n: {
      m: {i: 1, at: [0, 0], n: '전체 질량', u: 'kg', min: 20, max: 120, step: 10, x0: 0, c: MASS},
      S: {i: 1, at: [0, 1], n: '낙하산 넓이', u: 'm²', min: 0, max: 60, step: 5, c: AREA},
      W: {at: [1, 0], n: '무게', u: 'N', c: WT, t: WTT, f: W2, e: s => `${tint(MASS, num(s.m) + ' kg')} × 10 m/s²`},
      k: {at: [1, 1], n: '1 m/s일 때 저항', u: 'N', fmt: v => (v < 1 ? num(v, 2) : num(v, 1)), c: AIR, f: K2, e: s => (s.S < .5 ? '몸이 받는 저항만' : `몸과 ${tint(AREA, num(s.S) + ' m²')} 낙하산`), tag: (s, b) => (b.S === 0 && s.S > 0 ? '' : b.S === s.S ? '그대로' : `${trim(K2(s) / K2(b), 1)}배`)},
      v: {at: [2, .5], n: '종단 속도', u: 'm/s', d: 1, c: VEL, f: V2, e: s => `√(${num(W2(s))} ÷ ${num(K2(s), K2(s) < 1 ? 2 : 1)})`},
      H: {at: [3, .5], n: '이 높이에서 뛰어내린 셈', u: 'm', fmt: v => (v < 9.95 ? trim(v, 2) : num(v)), c: HI, f: H2, e: s => `${tint(VEL, num(V2(s), 1))}² ÷ (2 × 10)`},
    },
    l: [['m', 'W'], ['S', 'k'], ['W', 'v', '버텨야 할 무게'], ['k', 'v', '속력의 제곱에 비례'], ['v', 'H', '땅에 닿는 빠르기']],
    steps: [
      {
        k: '예상', h: '50 m/s로 떨어지다가<br>낙하산을 펴면 어떻게 될까요?', p: '두 사람이 나란히 떨어지고 있어요. 빨간 사람만 지금 낙하산을 펴요.',
        s: {m: 80, S: 0}, show: [], fix: 1, ui: {pair: 1, wait: 1}, ask: ['위로 올라간다', '잠깐 멈췄다 내려간다', '계속 내려간다'],
        a: {h: '한순간도 올라가지 않고<br>느려지기만 해요', show: [], ui: {pair: 1}, p: ['영상에서는 정말 솟는 것처럼 보여요. 찍는 사람이 더 빨리 떨어지기 때문이에요. 왼쪽의 자로 보면 둘 다 내려가요.', '멈추지도 않아요. 50 m/s에서 5 m/s까지 느려질 뿐이에요. 찍는 사람이 더 빨리 떨어져서 솟는 것처럼 보여요.', '맞아요. 찍는 사람이 더 빨리 떨어져서 영상에서는 솟는 것처럼 보일 뿐이에요.']},
        go: '왜 느려질까요?',
      },
      {
        k: '제곱', h: '2배 빠르면<br>저항은 4배가 돼요', p: '크고 빠른 물체는 공기를 쳐 내며 떨어져요. 2배 빠르면 1초에 부딪치는 공기도 2배, 부딪치는 세기도 2배예요. 물방울과 다른 점이지요. <b>저항 = kv²</b>',
        s: {m: 80, S: 0}, show: ['W', 'k'], lit: ['k'], fix: 1, ui: {sweep: 1},
      },
      {
        k: '종단', h: '저항이 무게와 같아지는<br>속력이 종단 속도예요', p: '저항 0.32 × v²이 800 N이 되는 속력을 찾아요. v² = 800 ÷ 0.32 = 2500이니 50 m/s예요. 몸만으로 떨어지면 여기서 더 빨라지지 않아요. <b>v = √(mg/k)</b>',
        s: {m: 80, S: 0}, b: {m: 80, S: 0}, show: ['W', 'k', 'v'], lit: ['m', 'W', 'k', 'v'], fix: 1, ui: {meet: 1},
      },
      {
        k: '무게', h: '같은 낙하산이라도<br>무거운 쪽이 빨리 떨어져요', p: '4배 무거운 상자는 저항도 4배가 되어야 버텨요. 저항은 속력의 제곱에 비례하니 2배 빨라질 때 4배가 돼요.',
        s: {m: 80, S: 50}, b: {m: 20, S: 50}, act: 'm', show: ['W', 'k', 'v'], lit: ['m', 'W', 'v'], fix: 1, ui: {two: 1},
      },
      {
        k: '펴기', h: '펴는 동안 저항이 무게의<br>3배를 넘어 느려져요', p: '낙하산은 약 3초에 걸쳐 퍼져요. 저항이 무게보다 크니 가속도는 위쪽이에요. 떨어지는 쪽과 반대라서 느려져요. 느려지면 저항도 줄어 5 m/s에서 다시 같아져요.',
        s: {m: 80, S: 50}, b: {m: 80, S: 0}, show: ['W', 'k', 'v'], lit: ['S', 'k', 'v'], fix: 1, ui: {open: 1},
      },
      {
        k: '착지', h: '5 m/s는 1.25 m 높이에서<br>뛰어내린 빠르기예요', p: '낙하산이 없으면 125 m에서 뛰어내린 것과 같아요. 속력이 10분의 1이면 높이로는 100분의 1이에요. <b>v² = 2gh</b>',
        s: {m: 80, S: 50}, b: {m: 80, S: 0}, lit: ['v', 'H'], fix: 1, ui: {land: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.S < 1 ? '낙하산이 없으면<br>' + num(V2(s)) + ' m/s로 떨어져요' : `${num(s.m)} kg 상자가<br>${num(V2(s), 1)} m/s로 내려와요`), p: '낙하산의 가장자리를 끌어 넓이를 바꿔 보세요. 넓이를 4배로 해야 속력이 절반이 돼요. <b>v = √(mg/k)</b>',
        s: {m: 80, S: 40}, b: {m: 80, S: 10}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '무게 1000 N인 상자의<br>종단 속도는 얼마일까요?', p: '이 낙하산은 1 m/s로 떨어질 때 10 N의 저항을 받아요. 저항은 속력의 제곱에 비례해요.',
            s: {m: 100, S: 15}, b: {m: 100, S: 15}, show: [], lit: [], keep: 1, fix: 1, ui: {free: 1, q: 1}, after: {q: 0}, ask: ['약 3 m/s', '10 m/s', '100 m/s'], ok: 1,
            yes: '맞았어요. 10 m/s예요', yp: '10 × v² = 1000에서 v² = 100이에요. 제곱해서 100이 되는 속력은 10 m/s예요. 정말 저항이 10 × 10² = 1000 N으로 무게와 같지요.',
            why: ['무게 1000 N 대신 질량 100 kg을 넣은 값이에요. 버텨야 하는 것은 무게예요.', '', '저항이 속력에 비례한다고 본 값이에요. 100 m/s면 저항은 10 × 100² = 100000 N이나 돼요.'],
          },
          {
            h: '질량이 2배인 상자를 같은<br>낙하산에 매달면 종단 속도는?', p: '40 kg 상자를 80 kg으로 바꿔요. 낙하산은 그대로예요.',
            s: {m: 80, S: 25}, b: {m: 40, S: 25}, act: 'm', show: ['k'], lit: ['m', 'k'], fix: 1, ui: {free: 1, q: 1}, after: {q: 0, ghost: 1}, ask: ['그대로', '약 1.4배', '2배'], ok: 1,
            yes: '맞았어요. 약 1.4배예요', yp: '무게가 2배니 저항도 2배여야 해요. 저항은 속력의 제곱에 비례하니 속력은 √2 = 약 1.4배예요. 5.0 m/s가 7.0 m/s가 돼요.',
            why: ['공기가 없을 때나 똑같이 떨어져요. 저항이 있으면 무거울수록 더 큰 저항이 있어야 버텨요.', '', '2배 빨라지면 저항은 4배가 돼요. 무게는 2배만 늘었어요.'],
          },
          {
            h: '40 kg 구호 상자가 5 m/s로<br>땅에 닿게 해 보세요', p: '50 m² 낙하산에 80 kg을 매달면 5 m/s였어요. 이번 상자는 40 kg이에요.',
            s: {m: 40, S: 55}, b: {m: 40, S: 55}, show: ['W'], fix: ['m'], ui: {free: 1, q: 1, k: 1, aim: 5, wait: 1}, btn: '떨어뜨리기', throw: () => 2.4, after: {q: 0, wait: 0, k: 0},
            ok: m => abs(V2(m.s) - 5) < .2, yes: '맞았어요. 25 m²예요', yp: '무게가 절반이면 같은 속력에서 저항도 절반이면 돼요. 그래서 넓이도 50 m²의 절반이에요. 16 × 5² = 400 N으로 무게와 같지요.',
            no: ({s}) => (V2(s) > 5 ? `${num(V2(s), 1)} m/s로 부딪쳤어요. 낙하산이 더 넓어야 해요.` : `${num(V2(s), 1)} m/s로 너무 천천히 내려왔어요. 바람에 멀리 떠내려가요. 넓이를 줄여 보세요.`),
          },
        ],
      },
    ],
    geo(m) { const {A, w, h, small} = m, W = w - A.x0, cx = A.x0 + W * (small ? .36 : .4), y = A.y0 + (small ? 78 : 168); return {cx, y, R: S => (small ? 9.2 : 19) * sqrt(max(0, S)), L: small ? 40 : 84}; },
    knobs(m) { if (!m.ui.k || m.ui.wait === 0) return []; const G = chute.geo(m); return [{id: 'S', x: G.cx + max(m.small ? 14 : 28, G.R(m.s.S)), y: G.y, r: 36}]; },
    pull(m, id, x) { const G = chute.geo(m), k = m.small ? 9.2 : 19; m.set({S: clamp(round((max(0, x - G.cx) / k) ** 2 / 5) * 5, 0, 60)}, 'S'); },
    enter(m) { m.mem = {off: 0}; },
    tick(m, e) { const {s, ui} = m, v = ui.pair ? (ui.wait ? 50 : 20) : ui.sweep || ui.land ? 0 : ui.meet ? 50 : ui.two ? 4 : ui.open ? OPEN(still ? 9 : max(0, m.t % 9 - 1)).v : ui.free && !ui.q ? V2(s) : 0; m.mem.off = (m.mem.off || 0) + v * e * 7; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, W = w - A.x0, H = h - A.y0;
      air(g, w, h, m, m.mem.off || 0);
      if (ui.land || (ui.free && ui.aim)) field(g, w, h, m, h - (small ? 20 : 40));
      veil(g, m, h, '250,252,254');
      if (ui.pair) return pair(g, w, h, m);
      if (ui.sweep) return sweep(g, w, h, m);
      if (ui.meet) {
        const B = rightBox(m), x = A.x0 + W * (small ? .17 : .17), t = still ? 99 : m.t % 9 * 2.6, v = min(50, M.dive(80, t)), R = .32 * v * v / 800, y = A.y0 + H * .47, L = small ? 44 : 104, F = parab(g, m, B, 60, 1000, [{k: .32, W: 800}], {dv: small ? 20 : 10, df: small ? 400 : 200});
        force(g, m, x, y + (small ? 4 : 8), y - (small ? 6 : 14), 1, R, L, {});
        diver(g, x, y, small ? 26 : 56);
        pen.chip(g, `${num(v)} m/s`, x, h - (small ? 16 : 40), fs, {c: VEL, W: w});
        pen.line(g, [[F.X(v), F.Y(800 * R)], [F.X(v), F.Y(0)]], 'rgba(160,58,148,.6)', 1.8, [5, 4]);
        pen.dot(g, F.X(v), F.Y(800 * R), small ? 5 : 8.5, VEL);
        if (v > 49) pen.chip(g, '여기서 같아져요', F.X(50) - (small ? 8 : 16), F.Y(800) + (small ? 18 : 30), small ? 13 : 16, {al: 'right', c: VEL});
        return;
      }
      if (ui.two) {
        const B = rightBox(m, .56), T = 3.4, t = still ? T : min(T, m.t % (T + 1.4)), top = A.y0 + (small ? 56 : 112), z = (h - top - (small ? 38 : 92)) / 17.5, n = floor(t + 1e-6);
        const F = parab(g, m, B, 7, 1000, [{k: 32, W: 200}, {k: 32, W: 800}], {dv: small ? 2.5 : 2.5, df: small ? 400 : 200, wx: 0});
        for (const [v, f] of [[2.5, 200], [5, 800]]) { pen.line(g, [[F.X(v), F.Y(f)], [F.X(v), F.Y(0)]], 'rgba(160,58,148,.6)', 1.8, [5, 4]); pen.dot(g, F.X(v), F.Y(f), small ? 5 : 8.5, VEL); }
        [[20, 2.5, small ? .1 : .13, small ? 8 : 17], [80, 5, small ? .3 : .38, small ? 13 : 28]].forEach(([q, v, kx, a]) => {
          const x = A.x0 + W * kx, R = small ? 24 : 52, L = small ? 22 : 46;
          for (let i = 0; i <= n; i++) if (t - i > .02 || i === 0) { g.globalAlpha = .3; crate(g, x, top + v * i * z, a, '', 13); g.globalAlpha = 1; }
          const y = top + v * t * z;
          canopy(g, x, y - L, R, L, 1, q === 20 ? ['#4a90d0', '#f3f8fc'] : undefined); crate(g, x, y, a, small ? '' : `${q} kg`, 14);
          pen.chip(g, small ? `${q} kg` : `${trim(v)} m/s`, x, h - (small ? 15 : 34), fs, {c: small ? MASS : VEL, W: w});
        });
        return;
      }
      if (ui.open) {
        const B = small ? {...rightBox(m), x: A.x0 + W * .5, w: W * .5 - 6} : rightBox(m, .53), t = still ? 5.5 : clamp(m.t % 8.6 - 1, 0, 6), q = OPEN(t), Rn = q.R / 800, x = A.x0 + W * (small ? .175 : .2), L = small ? 27 : 58, y = h - (small ? 62 : 128), can = unfold(t), up = small ? 30 : 60, z = small ? 17 : 36;
        const l = small ? 28 : 52, r = small ? 14 : 28, pt = small ? 25 : 42, pb = small ? 34 : 50, X = v => B.x + l + (B.w - l - r) * v / 6, Y = v => B.y + B.h - pb - (B.h - pt - pb) * v / 55, px = small ? 13 : 15;
        card(g, B.x, B.y, B.w, B.h);
        pen.text(g, '떨어지는 속력 (m/s)', B.x + (small ? 8 : 14), B.y + (small ? 12 : 21), px, {al: 'left', halo: 0, c: VEL, w: 600});
        for (const v of [10, 20, 30, 40, 50]) { pen.line(g, [[X(0), Y(v)], [X(6), Y(v)]], '#edf1f4', 1.2); if (!small || v % 20 === 10) pen.text(g, `${v}`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
        for (let i = 1; i <= 6; i++) if (!small || i % 2 === 0) pen.text(g, `${i}초`, X(i), Y(0) + (small ? 12 : 17), px, {halo: 0, c: C.soft});
        g.fillStyle = 'rgba(35,96,196,.08)'; g.fillRect(X(0), B.y + pt - 8, X(3) - X(0), Y(0) - B.y - pt + 8);
        ['펴지는', '동안'].forEach((t, i) => pen.text(g, t, X(.8), Y(small ? 23 - i * 7.5 : 21 - i * 5), px, {halo: 0, c: AIR}));
        pen.line(g, [[X(0), B.y + pt - 8], [X(0), Y(0)], [X(6) + 5, Y(0)]], '#8b97a2', 1.8);
        pen.line(g, [[X(0), Y(5)], [X(6), Y(5)]], VEL, 1.6, [6, 5]);
        const cv = e => Array.from({length: 61}, (_, i) => [X(e * i / 60), Y(OPEN(e * i / 60).v)]);
        pen.line(g, cv(6), 'rgba(160,58,148,.25)', small ? 2.6 : 4); pen.line(g, cv(max(.02, t)), VEL, small ? 3 : 5); pen.dot(g, X(t), Y(q.v), small ? 5 : 8, VEL);
        pen.chip(g, `${num(q.v)} m/s`, X(t) + (small ? 6 : 12), Y(q.v) - (small ? 13 : 22), fs, {al: t > 4 ? 'right' : 'left', c: VEL, W: w});
        if (t > .1) canopy(g, x, y - z - up, (small ? 46 : 100), up + z * .4, can);
        t > 1.2 ? hang(g, x, y + z * .4, z * 1.2) : diver(g, x, y - z * .4, z * 1.1);
        const ax = A.x0 + W * (small ? .33 : .37), ay = y - (small ? 8 : 20);
        pen.arrow(g, ax, ay, ax, ay + L, WT, small ? 4 : 8); pen.arrow(g, ax, ay, ax, ay - Rn * L, AIR, small ? 4 : 8); pen.dot(g, ax, ay, small ? 4 : 7, C.ink);
        pen.text(g, small ? '800 N' : '무게 800 N', ax + (small ? 7 : 14), ay + L * .55, small ? 13 : 16, {al: 'left', c: WTT, w: 600, hc: 'rgba(230,243,252,.95)'});
        pen.text(g, `${small ? '' : '저항 '}${num(round(Rn * 80) * 10)} N`, ax + (small ? 7 : 14), ay - max(small ? 14 : 24, Rn * L * .6), small ? 13 : 16, {al: 'left', c: AIR, w: 600, hc: 'rgba(230,243,252,.95)'});
        const a = Rn - 1, nx = A.x0 + W * (small ? .045 : .055);
        if (abs(a) > .06) { pen.arrow(g, nx, ay, nx, ay - a * L, NET, small ? 4 : 8); pen.text(g, '가속도', nx + (small ? 7 : 6), ay + (small ? 13 : 20), small ? 13 : 15, {c: NET, w: 600, al: small ? 'center' : 'center', hc: 'rgba(230,243,252,.95)'}); }
        return;
      }
      if (ui.land) {
        const yb = h - (small ? 20 : 40), gap = small ? 8 : 24, pw = (W - gap * 3) / 2, k = still ? 1 : clamp((m.t % 4.4 - .4) / 1.6, 0, 1);
        /* 왼쪽: 125 m 건물 */
        const x1 = A.x0 + gap + pw * .34, bw = pw * .42, top = A.y0 + (small ? 34 : 60), bh = yb - top, fl = small ? 20 : 40;
        pen.box(g, x1 - bw / 2, top, bw, bh, 3, '#8fa3b8'); pen.box(g, x1 - bw / 2, top, bw * .16, bh, 0, '#7e93a9');
        for (let i = 0; i < fl; i++) for (let j = 0; j < 5; j++) pen.box(g, x1 - bw * .28 + j * bw * .15, top + bh * (i + .3) / fl, bw * .1, bh / fl * .5, .5, (i * 7 + j * 3) % 5 ? '#dcebf6' : '#fbe8a8');
        const rx = x1 + bw / 2 + (small ? 14 : 30);
        pen.span(g, rx, top, rx, yb, HI, small ? 2.2 : 3.4, small ? 4 : 7); pen.chip(g, '125 m', rx + (small ? 6 : 12), top + bh * .3, fs + (small ? 0 : 2), {al: 'left', c: HI, W: w});
        pen.chip(g, small ? '50 m/s' : '땅에 닿을 때 50 m/s', rx + (small ? 6 : 12), top + bh * (small ? .5 : .43), fs, {al: 'left', c: VEL, W: w});
        pen.text(g, small ? '40층 높이' : '40층쯤 되는 높이', x1, top - (small ? 11 : 20), small ? 13 : 16, {c: '#3c4f62', w: 600, hc: 'rgba(230,243,252,.95)'});
        /* 오른쪽: 1.25 m */
        const x2 = A.x0 + gap * 2 + pw, z = small ? 62 : 128, ht = 1.25 * z / 1.7, bx = x2 + pw * .16;
        pen.box(g, bx - (small ? 22 : 44), yb - ht, small ? 44 : 88, ht, 4, '#b98a55'); for (let i = 1; i < 4; i++) pen.line(g, [[bx - (small ? 22 : 44), yb - ht * i / 4], [bx + (small ? 22 : 44), yb - ht * i / 4]], '#94693a', 1.6);
        const j = k * k, jx = bx + (small ? 14 : 30) + (small ? 26 : 56) * k, jy = yb - ht * (1 - j) - (k > 0 && k < 1 ? 0 : 0);
        hang(g, jx, jy, z * .5, '#3f73c4', k === 1);
        pen.span(g, bx - (small ? 30 : 60), yb - ht, bx - (small ? 30 : 60), yb, HI, small ? 2.2 : 3.4, small ? 4 : 7); pen.chip(g, '1.25 m', bx, yb - ht * .5, fs, {c: HI});
        const px = x2 + pw * .74, d = (1 - k) * (small ? 40 : 90), py = yb - d;
        canopy(g, px, py - z * 1.45, small ? 44 : 96, z * 1.0, 1); hang(g, px, py, z * .5, '#d8513f', k === 1);
        pen.chip(g, small ? '둘 다 5 m/s' : '땅에 닿을 때 둘 다 5 m/s', x2 + pw * .5, A.y0 + (small ? 15 : 28), fs, {c: VEL, W: w});
        return;
      }
      /* 상자와 낙하산 */
      const G = chute.geo(m), v = V2(s), hide = ui.q, run = ui.aim && ui.wait === 0, a = (small ? 2.1 : 4.3) * sqrt(s.m), drop = run ? (still ? 1 : min(1, m.t / 2.1)) : 0, gy = h - (small ? 20 : 40) - a * 1.5, cy = mix(G.y + G.L, max(G.y + G.L, gy), drop), R = G.R(s.S);
      if (!hide) {
        const z = small ? 3.3 : 7, X = A.x0 + W * (small ? .7 : .72), y0 = A.y0 + (small ? 36 : 64), old = (ui.ghost || (!m.task && (s.S !== b.S || s.m !== b.m))) && V2(b), len = u => min(u * z, h - y0 - (small ? 14 : 40));
        pen.text(g, small ? '1초에' : '1초 동안 떨어지는 거리', X + (small ? 0 : 30), y0 - (small ? 20 : 32), small ? 13 : 16, {c: VEL, w: 600, hc: 'rgba(230,243,252,.95)'});
        for (const [u, x, c, t] of [[v, X, VEL, VEL], ...(old ? [[old, X + (small ? 58 : 104), GREY, '#4f5c68']] : [])]) {
          pen.line(g, [[x, y0], [x, y0 + len(u)]], c, small ? 7 : 13); pen.line(g, [[x - (small ? 7 : 12), y0], [x + (small ? 7 : 12), y0]], c, 2.4);
          pen.chip(g, `${num(u, 1)} m`, x, y0 + len(u) + (small ? 14 : 24), small ? 13 : 16, {c: t, W: w});
        }
      }
      if (s.S > .4) canopy(g, G.cx, cy - G.L, R, G.L, 1);
      crate(g, G.cx, cy, a, small && s.m < 60 ? '' : `${num(s.m)} kg`, small ? 13 : 16);
      if (!hide && !run) {
        const L = (small ? 24 : 50) * s.m / 80;
        pen.arrow(g, G.cx, cy + a * 1.5, G.cx, cy + a * 1.5 + L, WT, small ? 4 : 8); pen.chip(g, `${num(W2(s))} N`, G.cx + (small ? 8 : 16), cy + a * 1.5 + L * .7, small ? 13 : 16, {al: 'left', c: WTT});
        const ty = s.S > .4 ? G.y - R * .72 : cy; pen.arrow(g, G.cx, ty, G.cx, ty - L, AIR, small ? 4 : 8); if (ty - L > A.y0 - 12) pen.chip(g, `${num(W2(s))} N`, G.cx + (small ? 8 : 16), ty - L * .6, small ? 13 : 16, {al: 'left', c: AIR});
      }
      if (hide && !ui.aim) pen.chip(g, `무게 ${num(W2(s))} N`, G.cx + a + (small ? 12 : 26), cy + a * .7, fs, {al: 'left', c: WTT, W: w});
      if (ui.k && !run) { pen.chip(g, `${num(s.S)} m²`, G.cx - max(R, small ? 24 : 50) - (small ? 5 : 12), G.y - (small ? 4 : 8), fs, {al: 'right', c: AREA, W: w}); const k = chute.knobs(m)[0]; pen.knob(g, k.x, k.y, AREA, 'x', m.hot === 'S' || m.hold === 'S', small ? 11 : 14); }
    },
  };
  Flow.add('G1-01', {parts: [mist, chute]});
})();
