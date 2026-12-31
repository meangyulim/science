/* G3-06 원형 구멍과 분해능: ① 밤길의 두 전조등과 눈동자 ② 망원경의 지름과 파장. 계산은 G3-06-model.js, 빛의 색은 kit/photon.js
   퍼진 빛은 모두 베셀 함수로 셈한 밝기로 칠하고, 두 빛은 밝기끼리 더한다. 밤길의 전조등은 벌어진 각과 퍼진 각을 같은 배율로 키워 그린다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G3_06;
  const {min, max, abs, round, PI, sin, cos, sqrt, log10, floor} = Math, TAU = PI * 2;
  const FAR = '#46596a', PUP = '#2b7f86', SEP = C.blue, BLUR = C.plum, OUT = C.orange, OUTT = C.orangeT, WARM = [255, 236, 196];
  const hue = nm => light.rgb(1239.84 / nm), css = light.css, deep = nm => light.dark(1239.84 / nm);
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const rnd = i => (sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1;
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  /* 여러 칸이 a 에서 함께 떠나 1초에 v 씩 가다가 저마다의 끝 b 에서 멈춘다. 9.2초마다 처음으로 */
  const race = (t, a, b, v) => { const u = t % 9.2, d = max(0, u - .6) * v, x = b < a ? max(b, a - d) : min(b, a + d); return u < 8.2 ? x : mix(b, a, ease((u - 8.2) / .9)); };
  /* 문제를 맞힌 뒤의 시각 */
  const since = m => m.t - (m.mem.t0 || 0), mark = m => { m.mem.t0 = m.t; m.mem.own = 0; };
  const at = (g, x, y, a, z, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const veil = (g, m, h, c = '250,252,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 84, h);
  };
  const room = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#e2ebf4', '#f5f8fb'); veil(g, m, h); };
  const frame = (w, h, m) => { const {A, small} = m, x0 = A.x0 + (small ? 5 : 10), x1 = w - (small ? 6 : 28), top = A.y0 + (small ? 1 : 16); return {x0, x1, top, W: x1 - x0, H: h - top - (small ? 7 : 26)}; };
  /* 지수를 작게 올려 쓰기 */
  const sup = (g, t, x, y, px, o = {}) => {
    const p = t.split(/(⁻?[⁰¹²³⁴-⁹]+)/).filter(Boolean).map(q => (/^[⁻⁰¹²³⁴-⁹]/.test(q) ? [[...q].map(c => '0123456789−'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(c)]).join(''), 1] : [q, 0])), wd = p.map(([q, u]) => pen.wide(g, q, u ? px * .72 : px, o.w || 500)), all = wd.reduce((a, b) => a + b, 0);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - all : x - all / 2;
    p.forEach(([q, u], i) => { pen.text(g, q, X, y - (u ? px * .36 : 0), u ? px * .72 : px, {al: 'left', halo: 0, c: o.c || C.soft, w: o.w || 500}); X += wd[i]; });
  };
  /* 둥근 구멍이 퍼뜨린 빛 하나. R 은 첫 어두운 고리의 반지름 */
  const disc = (g, x, y, R, c, amp = 1, gam = 1, far = 3.2) => {
    const r = max(R, .8), s = g.createRadialGradient(x, y, 0, x, y, r * far), n = 80;
    for (let i = 0; i <= n; i++) { const k = i === n ? 0 : amp * M.fast(i / n * far) ** gam; s.addColorStop(i / n, `rgb(${c.map(v => round(min(255, v * k))).join()})`); }
    g.save(); g.globalCompositeOperation = 'lighter'; pen.dot(g, x, y, r * far, s); g.restore();
  };
  const pair = (g, x, y, R, sep, c, amp = 1) => { const k = amp / M.top(sep / max(R, .8)); disc(g, x - sep / 2, y, R, c, k); disc(g, x + sep / 2, y, R, c, k); };
  /* 빛 알갱이가 닿는 자리(첫 어두운 고리의 반지름을 1 로). 밝기에 견주어 뽑는다. p 는 밝게 키운 정도 */
  const grain = {};
  const grains = (p, far, n) => {
    const k = [p, far, n].join();
    if (grain[k]) return grain[k];
    const S = [0];
    for (let i = 1; i <= 400; i++) { const q = far * (i - .5) / 400; S.push(S[i - 1] + M.fast(q) ** p * q); }
    return (grain[k] = Array.from({length: n}, (_, i) => { const v = rnd(i * 3 + 11) * S[400]; let a = 0, b = 400; while (b - a > 1) { const c = (a + b) >> 1; if (S[c] < v) a = c; else b = c; } const q = far * (a + rnd(i * 5 + 2)) / 400, e = TAU * rnd(i * 7 + 5); return [q * cos(e), q * sin(e), rnd(i * 13 + 1)]; }));
  };
  /* 두 빛에서 온 알갱이가 지금의 무늬대로 닿았다가 사라진다 */
  const rain = (g, x, y, R, sep, t) => {
    if (still) return;
    const z = clamp(R * .05, .7, 1.7), G = grains(1, 5, 900), n = 110;
    g.save(); g.fillStyle = '#fff';
    for (let i = 0; i < n; i++) { const p = t / 1.7 + rnd(i + 31), k = floor(p), q = G[(i + k * n) % 900]; g.globalAlpha = .85 * (1 - (p - k)) * min(1, (p - k) * 12); g.beginPath(); g.arc(x + ((i + k) % 2 ? .5 : -.5) * sep + q[0] * R, y + q[1] * R, z, 0, 7); g.fill(); }
    g.restore();
  };
  /* 둥근 창으로 들여다본 모습 */
  const port = (g, x, y, r, f, rim = 6) => { pen.dot(g, x, y, r + rim, '#5a6671'); pen.dot(g, x, y, r + rim * .4, '#2b3640'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); pen.dot(g, x, y, r + 1, '#0a0f16'); f(); g.restore(); };
  /* 두 빛을 더한 밝기 곡선 */
  const profile = (g, x, y, w, h, sep, span, c = OUT, W = 3) => {
    const k = M.top(sep), X = q => x + w / 2 + w / 2 * q / span, Y = v => y + h - (h - 4) * v / k, n = 160, L = f => Array.from({length: n + 1}, (_, i) => { const q = -span + 2 * span * i / n; return [X(q), Y(f(q))]; });
    for (const s of [-1, 1]) pen.line(g, L(q => M.fast(q - s * sep / 2)), 'rgba(120,132,145,.75)', W * .5, [4, 4]);
    const p = L(q => M.two(q, sep)); pen.area(g, [[X(-span), Y(0)], ...p, [X(span), Y(0)]], 'rgba(242,145,40,.16)'); pen.line(g, p, c, W); pen.line(g, [[x, Y(0)], [x + w, Y(0)]], '#8b97a2', 1.3);
    return {X, Y};
  };

  /* ══ 1. 두 전조등 ══ */
  const Av = s => M.apart(s.r) * 1e4, Tv = s => M.spread(s.D) * 1e4, Kv = s => Av(s) / Tv(s);
  const verdict = k => (k >= 1.15 ? ['둘로 보여요', '#1f7f4c'] : k >= .97 ? ['겨우 둘이에요', '#8a5a00'] : ['하나로 보여요', C.red]);
  /* 밤길 */
  const night = (g, m, x, y, w, h, r, D, shot) => {
    const {small} = m, u = min(h * .022, w * .021), sep = M.apart(r) * 1e4 * u, R = M.spread(D) * 1e4 * u, hy = y + h * .46, cx = x + w * .5, cy = hy + sep * .34 + 2;
    clip(g, x, y, w, h, small ? 7 : 12, () => {
      pen.fade(g, x, y, w, h * .47, '#131c33', '#3a4668'); for (let i = 0; i < 40; i++) pen.dot(g, x + w * rnd(i + 3), y + h * .36 * rnd(i + 77), i % 6 ? .7 : 1.3, 'rgba(255,255,255,.65)');
      pen.area(g, [[x, hy + 2], [x, hy - h * .07], [x + w * .16, hy - h * .13], [x + w * .32, hy - h * .04], [x + w * .44, hy - h * .015], [x + w * .6, hy - h * .035], [x + w * .8, hy - h * .11], [x + w, hy - h * .05], [x + w, hy + 2]], '#1b2540');
      pen.fade(g, x, hy, w, h * .56, '#222d33', '#2f3d3c'); pen.area(g, [[cx - 2, hy], [cx + 2, hy], [x + w * .86, y + h + 4], [x + w * .14, y + h + 4]], '#3b434c');
      for (const s of [-1, 1]) pen.area(g, [[cx + s * 1.5, hy], [cx + s * 2, hy], [cx + s * w * .345, y + h + 4], [cx + s * w * .325, y + h + 4]], '#c9cfd4');
      for (let i = 0; i < 7; i++) { const p = (i + (still || shot ? .4 : (m.t * .35) % 1)) / 7, a = p ** 3, b = min(1, (p + .05) ** 3); pen.area(g, [[cx - w * .012 * a, hy + h * .56 * a], [cx + w * .012 * a, hy + h * .56 * a], [cx + w * .012 * b, hy + h * .56 * b], [cx - w * .012 * b, hy + h * .56 * b]], '#f0d27a'); }
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const p = ((i + .5) / 6) ** 2.2, X = cx + s * (w * .08 + w * .5 * p), Y = hy + h * .4 * p, q = h * (.03 + .24 * p); pen.area(g, [[X, Y - q * 1.5], [X - q * .42, Y], [X + q * .42, Y]], '#16221f'); }
      /* 차와 불빛 */
      if (sep > (small ? 22 : 30)) { const z = sep; pen.box(g, cx - z * .68, cy - z * .24, z * 1.36, z * .5, z * .1, '#10151d'); pen.area(g, [[cx - z * .52, cy - z * .22], [cx - z * .38, cy - z * .62], [cx + z * .38, cy - z * .62], [cx + z * .52, cy - z * .22]], '#10151d'); pen.area(g, [[cx - z * .43, cy - z * .25], [cx - z * .33, cy - z * .55], [cx + z * .33, cy - z * .55], [cx + z * .43, cy - z * .25]], '#26344a'); for (const s of [-1, 1]) pen.box(g, cx + s * z * .52 - z * .09, cy + z * .2, z * .18, z * .2, 2, '#07090d'); }
      const s = g.createRadialGradient(cx, cy, 2, cx, cy, max(R, sep) * 3.4); s.addColorStop(0, 'rgba(255,232,180,.4)'); s.addColorStop(1, 'rgba(255,232,180,0)'); pen.dot(g, cx, cy, max(R, sep) * 3.4, s); pair(g, cx, cy, R, sep, WARM, 1.15);
    });
    return {cx, cy, sep, R};
  };
  /* 눈을 앞에서 본 모습 */
  const iris = (g, x, y, r, D, small) => {
    pen.area(g, [[x - r * 1.75, y], ...Array.from({length: 21}, (_, i) => [x - r * 1.75 + r * 3.5 * i / 20, y - r * 1.18 * sin(PI * i / 20)]), ...Array.from({length: 21}, (_, i) => [x + r * 1.75 - r * 3.5 * i / 20, y + r * 1.12 * sin(PI * i / 20)])], '#fff');
    pen.dot(g, x, y, r, '#7a5636'); for (let i = 0; i < 40; i++) { const a = i * TAU / 40; pen.line(g, [[x + cos(a) * r * .4, y + sin(a) * r * .4], [x + cos(a) * r * .94, y + sin(a) * r * .94]], i % 2 ? 'rgba(60,36,18,.55)' : 'rgba(196,150,100,.5)', small ? 1 : 1.8); }
    const p = r * D / 11; pen.dot(g, x, y, p, '#0a0c10'); pen.dot(g, x - r * .3, y - r * .34, r * .12, 'rgba(255,255,255,.85)'); return p;
  };
  const eg = m => { const {x0, x1, top, W, H} = frame(m.w, m.h, m), {small} = m, nw = W * (small ? .52 : .57), kx = x0 + nw + (small ? 6 : 14), kw = x1 - kx, vr = min(kw * .43, H * (small ? .3 : .29)); return {x0, x1, top, W, H, nw, kx, kw, vr, vx: kx + kw / 2, vy: top + vr + (small ? 9 : 22), ex: x0 + (small ? 40 : 86), ey: top + H - (small ? 24 : 50), er: small ? 17 : 36}; };
  const lab = (g, w, h, m) => {
    /* 차가 저절로 멀어졌다 가까워지는 단계에서는 그 순간의 거리로 그린다 */
    const {small, ui, fs} = m, r0 = still || m.tw ? m.s.r : ui.back ? key(m.t, [[0, 10], [4.4, 10], [5.8, 3.5], [6.6, 3.5], [8.8, 10]]) : ui.off && !ui.hide ? key(since(m), [[0, 6.7], [.6, 6.7], [2.8, 13.4], [7.4, 13.4], [8.4, 6.7]]) : m.s.r, s = {...m.s, r: r0};
    const G = eg(m), {x0, top, H, nw, kx, kw, vr, vx, vy, ex, ey, er} = G, px = small ? 13 : 16;
    night(g, m, x0, top, nw, H, s.r, s.D); pen.chip(g, `${trim(s.r, 1)} km 앞`, x0 + nw / 2, top + (small ? 15 : 30), fs, {c: FAR, W: w});
    pen.box(g, ex - er * 1.95, ey - er * 1.4, er * 3.9, er * 2.75, small ? 7 : 12, '#efc6a4'); iris(g, ex, ey, er, s.D, small); pen.chip(g, small ? `${trim(s.D, 1)} mm` : `눈동자 ${trim(s.D, 1)} mm`, ex, ey - er * 1.4 - (small ? 13 : 20), small ? 13 : 16, {c: PUP, W: w});
    card(g, kx, top, kw, H, small ? 7 : 12); const a = Av(s), t = Tv(s), U = min(vr * .17, vr * 1.25 / a), k = Kv(s);
    port(g, vx, vy, vr, () => { if (ui.hide) pen.text(g, '?', vx, vy, vr * .7, {halo: 0, c: '#9db2c6', w: 600}); else { pair(g, vx, vy, t * U, a * U, WARM); if (!ui.back) rain(g, vx, vy, t * U, a * U, m.t); } }, small ? 4 : 8);
    const y1 = vy + vr + (small ? 21 : 40); if (!ui.hide) { const [n, c] = verdict(k); pen.text(g, n, vx, y1, small ? 15 : 21, {halo: 0, w: 600, c}); } else pen.text(g, small ? '눈에 맺힌 빛' : '눈에 맺힌 빛', vx, y1, px, {halo: 0, c: C.soft});
    const y2 = y1 + (small ? 13 : 24), hh = top + H - y2 - (small ? 7 : 16); if (!ui.hide && hh > 10) profile(g, kx + kw * .07, y2, kw * .86, hh, k, kw * .43 / (t * U) , OUT, small ? 2 : 3);
    return G;
  };
  /* 멀어지는 차 */
  const road = (g, w, h, m) => { const {small, fs} = m, {x0, top, W, H} = frame(w, h, m), T = 9, t = still ? 3.4 : m.t % (T + 2), r = 1 * 15 ** ease(t / T), Q = night(g, m, x0, top, W, H, r, 3); pen.chip(g, `${trim(r, 1)} km 앞`, x0 + W / 2, top + (small ? 16 : 34), fs, {c: FAR, W: w}); return Q; };
  /* 바늘구멍과 레이저 */
  const pin = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 6 : 14, cw = (W - gap) / 2, red = hue(650), z = H * .62 / 2 / 40;     // 40 mm 가 화면 높이의 절반
    /* 처음에는 빛 알갱이가 하나씩 쌓이고, 그다음부터 왼쪽 구멍이 넓어졌다 도로 좁아진다 */
    const t = still ? 99 : m.t, N = 1300, got = floor(N * ease((t - .1) / 4)), dim = still ? 1 : mix(.06, 1, ease((t - 1.6) / 2.8)), dots = still ? 0 : 1 - clamp((t - 4.6) / 1.4, 0, 1), D0 = still || t < 6 ? .1 : key(t - 6, [[0, .1], [.6, .1], [2.2, .2], [3.2, .2], [5, .1], [8.6, .1]]);
    [D0, .2].forEach((D, i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, ph = H * .27, py = top + (small ? 5 : 12), hr = (small ? 50 : 100) * D; card(g, x, top, cw, H, small ? 7 : 12);
      /* 판과 구멍을 앞에서 본 모습 */
      pen.box(g, cx - cw * .4, py, cw * .8, ph, small ? 4 : 8, '#46525e'); const hx = small ? cx - cw * .22 : cx, s = g.createRadialGradient(hx, py + ph / 2, 1, hx, py + ph / 2, hr * 2.6); s.addColorStop(0, css(red, .7)); s.addColorStop(1, css(red, 0)); pen.dot(g, hx, py + ph / 2, hr * 2.6, s); pen.dot(g, hx, py + ph / 2, hr, '#ffd9d4');
      pen.text(g, `구멍 ${trim(D, 2)} mm`, hx + hr + (small ? 9 : 22), py + ph / 2, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: '#fff'});
      /* 2 m 뒤의 스크린: 고리가 보이게 어두운 곳을 밝게 키운다 */
      const sy = py + ph + (small ? 5 : 12), sh = top + H - sy - (small ? 5 : 12), sx = x + (small ? 5 : 12), sw = cw - (small ? 10 : 24), cy = sy + sh / 2, R = 1.22 * 650e-6 * 2000 / D * z; clip(g, sx, sy, sw, sh, small ? 5 : 8, () => { pen.box(g, sx, sy, sw, sh, 0, '#0a0f16'); disc(g, cx, cy, R, red.map(v => min(255, v + 20)), dim, .42, 6);
        if (dots > 0) { const z = small ? 1.1 : 1.9; g.globalAlpha = dots; g.fillStyle = '#ffb3aa'; grains(.42, 6, N).slice(0, got).forEach(q => g.fillRect(cx + q[0] * R - z / 2, cy + q[1] * R - z / 2, z, z)); g.globalAlpha = 1; } });
      g.save(); if (!still) g.globalAlpha = ease((t - 3) / .9); pen.line(g, [[cx, cy], [cx + R, cy]], '#fff', small ? 1.6 : 2.6); pen.dot(g, cx, cy, small ? 2 : 3.4, '#fff'); pen.dot(g, cx + R, cy, small ? 2 : 3.4, '#fff'); pen.chip(g, `${round(R / z)} mm`, cx + R / 2, cy + (small ? 15 : 26), small ? 13 : 16, {c: BLUR, W: w}); g.restore();
    });
  };
  /* 네모난 구멍과 둥근 구멍을 띠로 나누기 */
  const TINT = (i, n) => `rgb(${[0, 1, 2].map(j => round(mix([35, 96, 196][j], [176, 58, 130][j], i / (n - 1)))).join()})`;
  const slices = (g, w, h, m) => {
    const {small, ui} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 6 : 14, cw = (W - gap) / 2, T = 10, t = still ? 9 : m.t % T, x = t < 1 ? 0 : t < 3.6 ? ease((t - 1) / 2.6) : t < 5.6 ? 1 : t < 7 ? 1 + .22 * ease((t - 5.6) / 1.4) : 1.22, n = 14;
    [0, 1].forEach(i => {
      const X = x0 + i * (cw + gap), cx = X + cw * (small ? .5 : .24), a = small ? H * .16 : min(cw * .19, H * .26), cy = top + (small ? H * .3 : H * .43), B = 2 * a / n; card(g, X, top, cw, H, small ? 7 : 12);
      pen.text(g, i ? '둥근 구멍' : '네모난 구멍', small ? cx : X + 22, top + (small ? 12 : 26), small ? 13 : 18, {al: small ? 'center' : 'left', halo: 0, w: 600});
      for (let j = 0; j < n; j++) { const u = (j + .5) / n * 2 - 1, hh = a * (i ? sqrt(1 - u * u) : 1); pen.box(g, cx - a + B * j + .6, cy - hh, B - 1.2, hh * 2, 1, TINT(j, n)); }
      g.setLineDash([]); g.strokeStyle = '#46525e'; g.lineWidth = small ? 1.6 : 2.6; if (i) { g.beginPath(); g.arc(cx, cy, a + 2, 0, 7); g.stroke(); } else g.strokeRect(cx - a - 2, cy - a - 2, a * 2 + 4, a * 2 + 4);
      /* 이어 붙인 화살표 */
      const p = M.chain(x, n, i), xs = p.map(q => q[0]), ys = p.map(q => q[1]), L0 = (small ? cw * .62 : cw * .47) * (1 + (small ? .7 : 1.1) * min(1, x)), L = small ? min(L0, (H * .54 - 40) / max(.01, max(...ys) - min(...ys))) : L0, /* 폰: 아래 글자를 덮지 않는 크기 */ ox = X + cw * (small ? .5 : .7) - (min(...xs) + max(...xs)) / 2 * L, oy = top + H * (small ? .7 : .43) + (min(...ys) + max(...ys)) / 2 * L, P = q => [ox + q[0] * L, oy - q[1] * L], e = Math.hypot(...p[n]);
      for (let j = 0; j < n; j++) { const A0 = P(p[j]), B0 = P(p[j + 1]); pen.line(g, [A0, B0], TINT(j, n), small ? 3 : 5.5); pen.dot(g, ...A0, small ? 1.6 : 2.8, '#fff'); }
      if (e > .03) { const d = x < .05 ? (small ? 6 : 12) : 0; pen.arrow(g, P(p[0])[0], P(p[0])[1] + d, P(p[n])[0], P(p[n])[1] + d, OUT, small ? 3.6 : 7); } else pen.dot(g, ...P(p[0]), small ? 4.4 : 8, OUT);
      pen.text(g, e < .03 ? '합 0, 깜깜해요' : `합 ${round(e * 100)}%`, X + cw / 2, top + H - (small ? 12 : 58), small ? 13.5 : 22, {halo: 0, w: 600, c: e < .03 ? C.green : OUTT});
      if (!small) pen.text(g, `양 끝이 ${num(x, 2)}파장 어긋남`, X + cw / 2, top + H - 28, 15, {halo: 0, c: C.soft});
    });
    if (small) pen.chip(g, `양 끝 ${num(x, 2)}파장`, x0 + W / 2, top + H * .3, 13, {c: C.ink, W: w});
  };
  /* 레일리 기준 */
  const rayleigh = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 5 : 14, cw = (W - gap * 2) / 3;
    [[2, small ? '또렷이 둘' : '또렷하게 둘', C.green], [1, '겨우 둘', '#8a5a00'], [.6, small ? '하나' : '하나로 보여요', C.red]].forEach(([end, , ], i, A) => {
      /* 두 빛이 함께 다가오다가 저마다의 자리에서 멈춘다 */
      const s = still ? end : race(m.t, 2.6, end, .75), n = `${trim(s, 1)}배`, [, t, c] = A[s >= 1.15 ? 0 : s >= .95 ? 1 : 2];
      const x = x0 + i * (cw + gap), cx = x + cw / 2, r = min(cw * .42, H * .25), R = r * .42, cy = top + r + (small ? 26 : 50); card(g, x, top, cw, H, small ? 7 : 12); pen.text(g, small ? `사이 ${n}` : `사이가 반지름의 ${n}`, cx, top + (small ? 11 : 22), small ? 13 : 16, {halo: 0, c: SEP, w: 600});
      port(g, cx, cy, r, () => pair(g, cx, cy, R, R * s, WARM), small ? 3 : 7); const y2 = cy + r + (small ? 8 : 18), hh = top + H - y2 - (small ? 25 : 50), Q = profile(g, x + cw * .06, y2, cw * .88, hh, s, 2.6, OUT, small ? 2 : 3.4);
      if (i === 1 && s < 1.02) { const y = Q.Y(M.two(0, 1)), yt = Q.Y(M.top(1)); pen.line(g, [[Q.X(-.7), yt], [Q.X(.7), yt]], '#8a5a00', 1.4, [3, 3]); pen.arrow(g, Q.X(0), yt, Q.X(0), y, '#8a5a00', small ? 1.6 : 2.6); if (!small) pen.text(g, '26% 어두움', Q.X(.72), yt + 14, 14, {al: 'left', halo: 4, c: '#8a5a00', w: 600}); }
      pen.text(g, t, cx, top + H - (small ? 12 : 24), small ? 14 : 20, {halo: 0, w: 600, c});
    });
  };
  /* 위에서 본 눈과 차: 두 각 견주기 */
  const angles = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, top, W, H} = frame(w, h, m); card(g, x0, top, W, H, small ? 7 : 12, '#f2f6f9');
    const er = H * (small ? .24 : .25), ex = x0 + er + (small ? 20 : 30), cy = top + H * (small ? .36 : .38), px = ex + er, z = small ? .62 : 1.25, hh = 30 * z;
    /* 차가 6.7 km 앞뒤로 오간다. 눈에서 차까지의 길이가 거리에 비례한다 */
    const far = x1 - W * (small ? .24 : .25) - px, r = still ? 6.7 : key(m.t, [[0, 4], [.7, 4], [2.6, 6.7], [6.4, 6.7], [7.4, 8.4], [8.2, 8.4], [9.4, 4]]), span = still ? far : far * .8, cx = px + span * r / 6.7;
    /* 차(위에서 본 모습) */
    pen.box(g, cx - 4 * z, cy - 40 * z, 128 * z, 80 * z, 18 * z, '#3f6fa8'); pen.box(g, cx + 36 * z, cy - 33 * z, 58 * z, 66 * z, 10 * z, '#2b4a72'); pen.box(g, cx + 26 * z, cy - 30 * z, 14 * z, 60 * z, 5 * z, '#a9c9e2'); for (const q of [-1, 1]) { pen.dot(g, cx, cy + q * hh, 15 * z, 'rgba(255,214,110,.5)'); pen.box(g, cx - 5 * z, cy + q * hh - 8 * z, 10 * z, 16 * z, 4 * z, '#ffe9a0'); }
    /* 두 빛의 길 */
    const back = ex - er * .86, sl = hh / (cx - px), rb = 2 * hh / span * (px - back) * 1.35, yb = q => cy - q * sl * (px - back) * 1.35;
    for (const [q, c] of [[-1, SEP], [1, '#c2502f']]) { pen.line(g, [[cx - 5 * z, cy + q * hh], [px, cy]], c, small ? 1.6 : 2.6); pen.line(g, [[px, cy], [back, yb(q)]], c, small ? 1.6 : 2.6); }
    /* 눈의 단면 */
    g.beginPath(); g.arc(ex, cy, er, .3, TAU - .3); g.strokeStyle = '#c9a58c'; g.lineWidth = small ? 4 : 9; g.setLineDash([]); g.stroke(); g.beginPath(); g.arc(ex, cy, er - (small ? 3 : 6), 1.9, TAU - 1.9); g.strokeStyle = '#d9574a'; g.lineWidth = small ? 2 : 4; g.stroke();
    g.beginPath(); g.ellipse(px - er * .16, cy, er * .11, er * .27, 0, 0, 7); g.fillStyle = 'rgba(160,205,236,.85)'; g.fill(); for (const q of [-1, 1]) pen.line(g, [[px - er * .02, cy + q * er * .13], [px - er * .02, cy + q * er * .34]], '#7a5636', small ? 3 : 7);
    if (!still) for (const [q, c] of [[-1, SEP], [1, '#c2502f']]) for (let u = (m.t * 90) % 60, all = cx - 5 * z - back; u < all; u += 60) { const X = cx - 5 * z - u, Y = X > px ? cy + q * sl * (X - px) : mix(cy, yb(q), (px - X) / (px - back)); pen.dot(g, X, Y, small ? 2.6 : 4.4, '#fff'); pen.dot(g, X, Y, small ? 1.7 : 3, c); }
    clip(g, x0, top, W, H, small ? 7 : 12, () => { for (const q of [-1, 1]) { pen.dot(g, back, yb(q), rb, q < 0 ? 'rgba(45,96,196,.22)' : 'rgba(194,80,47,.22)'); pen.dot(g, back, yb(q), small ? 2 : 3.6, q < 0 ? SEP : '#c2502f'); } });
    /* 각과 치수 */
    const p = small ? 13 : 17, u = (cx - px) * .42; pen.line(g, [[px + u, cy - u * sl], [px + u, cy + u * sl]], SEP, small ? 2 : 3); if (!small) { const X = cx + 124 * z + 16; pen.span(g, X, cy - hh, X, cy + hh, FAR, 2.6, 6); pen.text(g, '1.5 m', X, cy - hh - 18, 16, {halo: 0, w: 600, c: FAR}); } else pen.text(g, '1.5 m', cx + 40 * z, cy - 54 * z, 13, {halo: 0, w: 600, c: FAR});
    pen.span(g, px, cy + H * .27, cx, cy + H * .27, FAR, small ? 2 : 3, small ? 4 : 7); pen.chip(g, `${trim(r, 1)} km`, (px + cx) / 2, cy + H * .27, p, {c: FAR, W: w}); pen.text(g, small ? '3 mm' : '눈동자 3 mm', px + (small ? 4 : 6), cy - er * .55, p, {al: 'left', halo: 3, w: 600, c: PUP});
    /* 식 두 줄 */
    const y1 = top + H * (small ? .79 : .8), y2 = top + H * .92, f = small ? 13 : 19, lx = x0 + (small ? 8 : 30); pen.line(g, [[x0 + 12, top + H * .715], [x1 - 12, top + H * .715]], '#dde5ec', 1.4);
    sup(g, small ? `벌어진 각: 1.5 m ÷ ${trim(r, 1)} km = ${num(15 / r, 1)}×10⁻⁴` : `벌어진 각 = 1.5 m ÷ ${trim(r, 1)} km = ${num(15 / r, 1)} × 10⁻⁴ rad`, lx, y1, f, {al: 'left', c: SEP, w: 600}); sup(g, small ? '퍼진 각: 1.22×550 nm ÷ 3 mm = 2.2×10⁻⁴' : '퍼진 각 = 1.22 × 550 nm ÷ 3 mm = 2.2 × 10⁻⁴ rad', lx, y2, f, {al: 'left', c: BLUR, w: 600});
    if (!still) { const [t, c] = verdict(6.75 / r); pen.chip(g, t, small ? px + (small ? 66 : 0) : x1 - 24, small ? top + 14 : (y1 + y2) / 2, small ? 13 : 18, {al: small ? 'left' : 'right', c, W: w}); }
  };
  /* 망막의 시세포가 받은 밝기 */
  const cones = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 5 : 14, cw = (W - gap * 2) / 3, z = min(cw * .9 / 21, H * .62 / 21), Rr = M.onEye(M.spread(3));
    [[6.7, '하나로 느껴요', C.red], [5, small ? '겨우 둘' : '겨우 둘로 느껴요', '#8a5a00'], [3, small ? '또렷이 둘' : '또렷하게 둘', C.green]].forEach(([end, , ], i, A) => {
      /* 세 차가 함께 멀어지다가 저마다의 거리에서 멈춘다 */
      const r = still ? end : race(m.t, 2, end, 1.6), [, t, c] = A[r > 5.4 ? 0 : r > 4 ? 1 : 2];
      const x = x0 + i * (cw + gap), cx = x + cw / 2, cy = top + H * .47, sep = M.onEye(M.apart(r)), tp = M.top(sep / Rr), a = M.CONE; card(g, x, top, cw, H, small ? 7 : 12); pen.text(g, `${trim(r, 1)} km`, cx, top + (small ? 13 : 26), small ? 14 : 19, {halo: 0, w: 600, c: FAR});
      clip(g, x + cw * .05, top + H * .15, cw * .9, H * .64, small ? 5 : 9, () => {
        pen.box(g, x, top, cw, H, 0, '#2c2230'); const B = (u, v) => (M.fast(Math.hypot(u - sep / 2, v) / Rr) + M.fast(Math.hypot(u + sep / 2, v) / Rr)) / tp, ny = 6, nx = 5;
        for (let j = -ny; j <= ny; j++) for (let k = -nx; k <= nx; k++) { const u = (k + (j % 2 ? .5 : 0)) * a, v = j * a * .866, b = clamp(B(u, v), 0, 1), q = [92, 70, 84].map((f, n) => round(mix(f, [255, 240, 190][n], b))); g.beginPath(); for (let e = 0; e < 6; e++) { const A0 = e * PI / 3 + PI / 6, X = cx + (u + cos(A0) * a * .54) * z, Y = cy + (v + sin(A0) * a * .54) * z; if (e) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); g.fillStyle = `rgb(${q.join()})`; g.fill(); }
      });
      for (const q of [-1, 1]) { g.beginPath(); g.arc(cx + q * sep / 2 * z, cy, Rr * z, 0, 7); g.strokeStyle = 'rgba(120,190,255,.95)'; g.lineWidth = small ? 1.2 : 2; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
      pen.text(g, t, cx, top + H - (small ? 15 : 34), small ? 13.5 : 20, {halo: 0, w: 600, c});
    });
  };
  /* 하나로 찍힌 사진 */
  const photo = (g, w, h, m) => {
    const {small, ui} = m, {x0, x1, top, W, H} = frame(w, h, m), G = {x: x0 + W * .01, y: top + H * .04, w: W * .4, h: H * .92}; card(g, G.x, G.y, G.w, G.h, 6, '#fff'); const b = small ? 5 : 12, Q = night(g, m, G.x + b, G.y + b, G.w - 2 * b, G.h - 2 * b, 12, 3, 1), r = min(H * .4, W * .22), cx = x1 - W * .27, cy = top + H * .46, s = small ? 12 : 26;
    g.strokeStyle = '#fff'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([]); g.strokeRect(Q.cx - s, Q.cy - s, s * 2, s * 2); for (const q of [-1, 1]) pen.line(g, [[Q.cx + s, Q.cy + q * s], [cx - r * .5, cy + q * r * .86]], 'rgba(90,102,113,.55)', 1.4, [5, 5]);
    pen.line(g, [[cx + r * .74, cy + r * .74], [cx + r * 1.12, cy + r * 1.08]], '#5a6671', small ? 9 : 20); port(g, cx, cy, r, () => { if (ui.ans) { const R = r * (still ? .42 : key(since(m), [[0, .07], [.5, .07], [3, .42], [7, .42], [8.2, .07]])); pair(g, cx, cy, R, R * M.apart(12) / M.spread(3), WARM); } else pen.text(g, '?', cx, cy, r * .7, {halo: 0, c: '#9db2c6', w: 600}); }, small ? 4 : 9);  pen.text(g, ui.ans ? '커진 점 하나' : '크게 확대하면?', cx, top + H - (small ? 9 : 16), small ? 14 : 19, {halo: 0, w: 600});
  };

  const lamps = {
    k: '전조등', nick: '두 전조등', s: {r: 6.7, D: 3}, b: {r: 6.7, D: 3}, act: 'r', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      r: {i: 1, at: [0, 0], n: '자동차까지', u: 'km', d: 1, min: 1, max: 20, step: .1, x0: 1, c: FAR},
      D: {i: 1, at: [0, 1], n: '눈동자 지름', u: 'mm', d: 1, min: 2, max: 8, step: .1, x0: 2, c: PUP},
      a: {at: [1, 0], n: '두 빛의 벌어진 각', u: '×10⁻⁴ rad', d: 1, fmt: v => trim(v, v < 10 ? 2 : 1), c: SEP, f: Av, lo: () => 0, e: s => `1.5 m ÷ ${tint(FAR, trim(s.r) + ' km')}`},
      t: {at: [1, 1], n: '빛이 퍼진 각', u: '×10⁻⁴ rad', d: 2, fmt: v => trim(v, 2), c: BLUR, f: Tv, lo: () => 0, e: s => `${window.innerWidth < 700 ? '1.22 λ' : '1.22 × 550 nm'} ÷ ${tint(PUP, trim(s.D) + ' mm')}`},
      k: {at: [2, .5], n: '벌어짐 ÷ 퍼짐', u: '배', d: 2, fmt: v => trim(v, 2), c: OUT, t: OUTT, f: Kv, lo: () => 0, hi: () => 4, e: s => `${tint(SEP, trim(Av(s), 2))} ÷ ${tint(BLUR, trim(Tv(s), 2))}${Kv(s) >= .97 ? ', 둘로 보여요' : ', 하나로 보여요'}`},
    },
    l: [['r', 'a', '멀수록 좁아요'], ['D', 't', '클수록 덜 퍼져요'], ['a', 'k', '1배보다 크면 둘'], ['t', 'k']],
    steps: [
      {
        k: '예상', h: '멀리 있는 차의 두 전조등은<br>왜 하나로 보일까요?', p: '곧은 밤길에서 차가 멀어져요. 가까이서는 둘이던 불빛이 어느 거리부터는 하나로 합쳐져 보여요. 눈이 아주 좋아도 마찬가지예요.',
        show: [], fix: 1, ui: {road: 1}, ask: ['두 불빛이 정말 붙어서', '공기가 빛을 섞어서', '눈 속에서 빛이 퍼져서'],
        a: {h: '눈동자를 지난 빛이<br>둥글게 퍼져 겹쳐요', s: {r: 10, D: 3}, ui: {lab: 1, nt: 1, back: 1}, p: ['전조등은 늘 1.5 m쯤 떨어져 있어요. 점이던 빛이 눈 속에서 둥글게 퍼져 서로 겹친 거예요.', '공기가 아주 맑아도 하나로 보여요. 점이던 빛이 눈 속에서 둥글게 퍼져 서로 겹친 거예요.', '맞아요. 점에서 온 빛도 눈 속에서는 둥글게 퍼져 맺혀요. 두 동그라미가 겹치면 하나로 보여요.']},
        go: '왜 둥글게 퍼질까요?',
      },
      {
        k: '고리 무늬', h: '둥근 구멍을 지난 빛은<br>고리 무늬로 퍼져요', p: '레이저를 바늘구멍에 비추면 2 m 뒤 스크린에 둥근 얼룩과 고리가 생겨요. 구멍이 절반이면 무늬는 2배로 커져요. 눈동자도 렌즈도 둥근 구멍이에요. 빛 알갱이가 쌓이는 모습은 느리게, 고리는 잘 보이게 밝게 그렸어요.',
        show: [], lit: [], fix: 1, ui: {pin: 1},
      },
      {
        k: '1.22', h: '둥근 구멍은 1파장이 아니라<br>1.22파장에서 깜깜해져요', p: '구멍을 세로 띠로 나눠 빛을 화살표로 이어요. 네모는 양 끝이 1파장 어긋나면 꼭 한 바퀴예요. 둥근 구멍은 가장자리 띠가 짧아서 1.22파장이 되어야 닫혀요. 그래서 퍼진 각은 1.22 × 파장 ÷ 지름이에요.',
        s: {r: 6.7, D: 3}, show: ['t'], lit: ['D', 't'], fix: 1, ui: {slices: 1},
      },
      {
        k: '겨우 둘', h: '반지름만큼 떨어지면<br>겨우 둘로 보여요', p: '한 동그라미의 한가운데가 다른 동그라미의 첫 어두운 고리에 놓일 때예요. 가운데가 봉우리보다 26%쯤 어두워 겨우 갈라져 보여요. 이 약속을 <b>레일리 기준</b>이라고 해요.',
        show: ['t'], lit: [], fix: 1, ui: {ray: 1},
      },
      {
        k: '한계', h: '6.7 km에서 벌어진 각과<br>퍼진 각이 같아져요', p: '벌어진 각은 전조등 사이를 거리로 나눈 값이고, 단위는 라디안(rad)이에요. 눈동자 3 mm에서는 약 6.7 km까지 겨우 둘이에요. 그보다 멀면 하나로 겹쳐요. 그림의 각은 크게 부풀렸어요.',
        s: {r: 6.7, D: 3}, fix: 1, ui: {ang: 1},
      },
      {
        k: '망막', h: '실제 눈은 조금 더<br>가까워야 둘로 느껴요', p: '망막에는 시세포가 약 2.7 μm 간격으로 놓여 있어요. 밝은 세포 사이에 어두운 세포가 끼어야 둘로 느껴요. 시력 1.0이면 약 5 km까지예요. 눈동자의 크기와 시세포의 간격이 서로 잘 맞지요?',
        s: {r: 5, D: 3}, b: {r: 5, D: 3}, lit: [], fix: 1, ui: {cones: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(s.r)} km 앞의 두 전조등이<br>${verdict(Kv(s))[0]}`, p: '눈동자의 가장자리를 끌거나 거리를 바꿔 보세요. 둥근 창은 눈에 맺힌 빛 알갱이를 크게 본 거예요. <b>퍼진 각 = 1.22 λ ÷ D</b>',
        s: {r: 4, D: 3}, b: {r: 6.7, D: 3}, ui: {lab: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '눈동자가 6 mm로 커지면<br>몇 km까지 둘로 보일까요?', p: '어두운 밤에는 눈동자가 커져요. 빛이 퍼지는 것만 따지면, 3 mm일 때는 6.7 km였어요.',
            s: {r: 6.7, D: 6}, b: {r: 6.7, D: 6}, show: [], fix: 1, ui: {lab: 1, hide: 1, off: 1}, after: {hide: 0}, then: m => { m.set({r: 13.4}); mark(m); }, ask: ['약 3.4 km', '약 6.7 km', '약 13 km'], ok: 2,
            yes: '맞았어요. 약 13 km예요', yp: '지름이 2배면 퍼진 각은 절반이에요. 그러면 벌어진 각이 절반이 되는 2배 거리, 6.7 × 2 = 13.4 km까지 돼요. 실제로는 눈의 렌즈가 완벽하지 않아 이만큼 좋아지지는 않아요.',
            why: ['구멍이 크면 빛이 덜 퍼져요. 더 멀리까지 보일까요, 더 가까워야 할까요?', '퍼진 각은 지름에 반비례해요. 지름이 2배가 됐어요.', ''],
          },
          {
            h: '두 전조등이 겨우 둘로<br>보이는 거리에 차를 두세요', p: '눈동자가 5 mm면 빛이 퍼진 각은 1.34(×10⁻⁴ rad)예요. 전조등 사이는 1.5 m예요. 벌어진 각이 이것과 같아지는 거리를 셈해 보세요.',
            s: {r: 4, D: 5}, b: {r: 4, D: 5}, show: [], fix: ['D'], ui: {lab: 1, hide: 1}, btn: '바라보기', after: {hide: 0}, ok: m => abs(Kv(m.s) - 1) < .012,
            yes: '맞았어요. 약 11.2 km예요', yp: '1.5 m ÷ (1.34 × 10⁻⁴) = 약 11200 m예요. 벌어진 각과 퍼진 각이 같아 겨우 둘로 갈라져 보여요.',
            no: m => `${verdict(Kv(m.s))[0]}. 벌어진 각이 퍼진 각의 ${trim(Kv(m.s), 2)}배예요. 차를 더 ${Kv(m.s) > 1 ? '멀리' : '가까이'} 두세요.`,
          },
          {
            h: '하나로 찍힌 불빛 사진을<br>확대하면 둘로 보일까요?', p: '12 km 앞의 차를 작은 렌즈로 찍었더니 두 전조등이 점 하나로 찍혔어요. 사진을 아주 크게 확대해 볼게요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {photo: 1}, after: {ans: 1}, then: mark, ask: ['둘로 갈라져 보인다', '큰 점 하나로 보인다'], ok: 1,
            yes: '맞았어요. 큰 점 하나예요', yp: '두 동그라미가 이미 겹쳐 찍혔어요. 확대하면 겹친 채로 커질 뿐이에요. 둘로 나누려면 렌즈의 지름이 더 커야 해요.',
            why: ['사진 속의 빛은 이미 섞였어요. 확대하면 무엇이 커질까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = eg(m); return [{id: 'D', x: G.ex + G.er * m.s.D / 11, y: G.ey, r: 34}]; },
    enter(m) { m.mem.t0 = 0; },
    pull(m, id, x) { const G = eg(m); m.set({D: clamp(round((x - G.ex) / G.er * 110) / 10, 2, 8)}, 'D'); },
    draw(g, w, h, m) {
      const {ui, small} = m; room(g, w, h, m);
      if (ui.road) return road(g, w, h, m); if (ui.pin) return pin(g, w, h, m); if (ui.slices) return slices(g, w, h, m); if (ui.ray) return rayleigh(g, w, h, m); if (ui.ang) return angles(g, w, h, m); if (ui.cones) return cones(g, w, h, m); if (ui.photo) return photo(g, w, h, m);
      lab(g, w, h, m); for (const k of lamps.knobs(m)) pen.knob(g, k.x, k.y, PUP, 'x', m.hot === k.id || m.hold === k.id, small ? 9 : 13);
    },
  };

  /* ══ 2. 더 큰 눈 ══ */
  const DIA = '#46596a', WAV = '#8a5a00', ANG = C.plum, MOONC = C.orange, MOONT = C.orangeT;
  const Ds = s => M.size(s.e), Ws = s => M.WAVES[s.w], Ts = s => M.secs(Ds(s), Ws(s)), Ks = s => M.onMoon(Ds(s), Ws(s)), COL = [WARM, [255, 150, 90], [150, 190, 255]];
  const sig = (v, n = 2) => (v <= 0 ? '0' : trim(+v.toPrecision(n), max(0, n - 1 - floor(log10(v)))));
  const len = v => (v >= 1000 ? [v / 1000, 'km'] : v >= 1 ? [v, 'm'] : v >= .01 ? [v * 100, 'cm'] : v >= 1e-3 ? [v * 1000, 'mm'] : [v * 1e6, 'μm']), lens = v => { const [a, u] = len(v); return `${sig(a)} ${u}`; };
  const arcs = v => (v >= .01 ? [v, '각초'] : v >= 1e-4 ? [v * 1000, '×10⁻³ 각초'] : [v * 1e6, '×10⁻⁶ 각초']);
  const rat = (x, y) => { const k = x / y; return abs(k - 1) < .005 ? '' : k >= .1 ? `${sig(k)}배` : `${num(+(1 / k).toPrecision(2))}분의 1`; };
  /* 앞에서 본 두 거울(눈금은 px/m) */
  const hubble = (g, x, y, z) => { pen.dot(g, x, y, 1.2 * z + 4, '#7b8894'); const s = g.createRadialGradient(x - .4 * z, y - .5 * z, 1, x, y, 1.2 * z); s.addColorStop(0, '#fbfdff'); s.addColorStop(1, '#9fc0dc'); pen.dot(g, x, y, 1.2 * z, s); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; pen.line(g, [[x + cos(a) * .15 * z, y + sin(a) * .15 * z], [x + cos(a) * 1.2 * z, y + sin(a) * 1.2 * z]], '#5a6671', 1.4); } pen.dot(g, x, y, .18 * z, '#46525e'); };
  const webb = (g, x, y, z) => { const a = 1.32 * z, H6 = (X, Y) => Array.from({length: 6}, (_, i) => [X + cos(i * PI / 3) * a * .555, Y + sin(i * PI / 3) * a * .555]); for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (abs(q + r) > 2 || (!q && !r)) continue; const X = x + q * a * .866, Y = y + (r + q / 2) * a, s = g.createLinearGradient(X - a / 2, Y - a / 2, X + a / 2, Y + a / 2); s.addColorStop(0, '#ffe9a6'); s.addColorStop(1, '#d9a22e'); pen.area(g, H6(X, Y), s); pen.line(g, [...H6(X, Y), H6(X, Y)[0]], '#8a6a2e', 1.2); } pen.dot(g, x, y, .28 * z, '#46525e'); };
  const person = (g, x, y, z) => { const k = 1.7 * z / 60; pen.dot(g, x, y - 53 * k, 7 * k, '#f0c39c'); pen.box(g, x - 8 * k, y - 45 * k, 16 * k, 24 * k, 5 * k, '#5aa9dc'); for (const q of [-4, 4]) pen.line(g, [[x + q * k, y - 22 * k], [x + q * k, y - 1]], '#34506e', 6 * k); };
  /* 비스듬히 선 망원경. z 는 배율 */
  const scope = (g, x, y, z, c = '#5b6d7d') => {
    pen.line(g, [[x, y], [x - 26 * z, y + 52 * z]], '#7b8894', 5 * z); pen.line(g, [[x, y], [x + 26 * z, y + 52 * z]], '#7b8894', 5 * z); pen.line(g, [[x, y], [x, y + 54 * z]], '#66747f', 5 * z);
    at(g, x, y, -.85, z, () => { const s = g.createLinearGradient(0, -14, 0, 14); s.addColorStop(0, '#eef2f5'); s.addColorStop(.5, c); s.addColorStop(1, '#33424f'); pen.box(g, -42, -13, 92, 26, 4, s); pen.box(g, 48, -16, 9, 32, 3, '#2b3640'); pen.box(g, -56, -6, 15, 12, 2, '#2b3640'); pen.box(g, 55, -14, 3, 28, 1, '#a9d4f2'); });
  };
  const dish = (g, x, y, z, a = 0) => { pen.line(g, [[x, y], [x, y + 26 * z]], '#7b8894', 5 * z); pen.line(g, [[x - 12 * z, y + 26 * z], [x + 12 * z, y + 26 * z]], '#5a6671', 4 * z); at(g, x, y, a, z, () => { g.beginPath(); g.moveTo(-26, -12); g.quadraticCurveTo(0, 18, 26, -12); g.closePath(); g.fillStyle = '#eef3f7'; g.fill(); g.strokeStyle = '#8b97a2'; g.lineWidth = 2; g.setLineDash([]); g.stroke(); pen.line(g, [[-14, -4], [0, -22], [14, -4]], '#8b97a2', 1.6); pen.dot(g, 0, -22, 3, '#c2502f'); }); };

  const versus = (g, w, h, m) => {
    const {small, ui} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 6 : 14, cw = (W - gap) / 2, z = min(H * .52 / 6.9, cw * .7 / 6.9), px = small ? 13 : 18;
    /* 웹이 가시광으로 본다면 지름만큼 또렷하고, 적외선으로 파장을 늘리면 도로 흐려진다 */
    const long = still || !ui.ans ? 1 : key(m.t, [[0, 1], [3.8, 1], [4.8, 0], [6.2, 0], [8.2, 1]]), wave = M.WAVES[0] * (M.WAVES[1] / M.WAVES[0]) ** long;
    [['허블', 2.4, 0], ['제임스 웹', 6.5, 1]].forEach(([n, D, wi], i) => {
      const x = x0 + i * (cw + gap), cx = x + cw * .5, my = top + H * .3, base = my + 3.3 * z; card(g, x, top, cw, H, small ? 7 : 12); (i ? webb : hubble)(g, cx, my, z); if (!small || !i) person(g, x + cw * (small ? .14 : .13), base, z);
      pen.text(g, n, small ? x + cw - 8 : x + cw - 20, top + (small ? 12 : 24), px, {al: 'right', halo: 0, w: 600}); const r = H * (small ? .165 : .17), cy = top + H * .79; pen.text(g, `${D} m`, x + (small ? 8 : 24), top + H * .7, small ? 14 : 19, {al: 'left', halo: 0, w: 600, c: DIA}); pen.text(g, i && long < .98 ? (long < .02 ? (small ? '가시광' : '가시광이라면') : `${num(wave * 1e6, 1)} μm`) : small ? ['가시광', '적외선'][i] : ['가시광으로', '적외선 2 μm로'][i], x + (small ? 8 : 24), top + H * .84, small ? 13 : 16, {al: 'left', halo: 0, c: WAV, w: 600});
      port(g, small ? x + cw - r - 9 : x + cw * .72, cy, r, () => { const X = small ? x + cw - r - 9 : x + cw * .72; if (ui.ans) { const U = r * .4 / .0577; pair(g, X, cy, M.secs(D, i ? wave : M.WAVES[wi]) * U, .11 * U, i ? COL[0].map((v, j) => mix(v, COL[1][j], long)) : COL[wi]); } else pen.text(g, '?', X, cy, r * .8, {halo: 0, c: '#9db2c6', w: 600}); }, small ? 3 : 7);
    });
    /* 허블의 테두리를 떼어 웹의 거울 위에 대어 본다 */
    if (!still && !ui.ans) {
      const u = m.t % 7.4, a = ease((u - .7) / 1.9), x = mix(x0 + cw * .5, x0 + cw * 1.5 + gap, a), y = top + H * .3, o = min(1, u * 3) * (1 - ease((u - 6.4) / .8));
      g.save(); g.globalAlpha = o; g.beginPath(); g.arc(x, y, 1.2 * z, 0, 7); g.fillStyle = 'rgba(35,96,196,.16)'; g.fill(); g.strokeStyle = SEP; g.lineWidth = small ? 2 : 3.4; g.setLineDash([]); g.stroke(); g.restore();
    }
  };
  const sizes = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 5 : 14, cw = (W - gap * 2) / 3;
    [[.1, .5, small ? '하나' : '하나로 보여요', C.red], [.3, .78, '겨우 둘', '#8a5a00'], [2.4, 1.16, small ? '또렷이 둘' : '또렷하게 둘', C.green]].forEach(([end, , ], i, A) => {
      /* 셋이 10 cm 에서 함께 커지다가 저마다의 지름에서 멈춘다 */
      const D = still ? end : 10 ** race(m.t, -1, log10(end), .5), e = log10(D), z = e < -.523 ? mix(.5, .78, (e + 1) / .477) : mix(.78, 1.16, (e + .523) / .903), [, , t, c] = A[.5 / M.secs(D, .55e-6) >= 1.15 ? 2 : .5 / M.secs(D, .55e-6) >= .97 ? 1 : 0];
      const x = x0 + i * (cw + gap), cx = x + cw / 2, r = min(cw * .4, H * .23), cy = top + H * .67; card(g, x, top, cw, H, small ? 7 : 12); scope(g, cx - (small ? 2 : 6), top + H * .22, z * (small ? .55 : 1.12)); pen.text(g, D < .995 ? `${round(D * 100)} cm` : `${trim(D, 1)} m`, x + (small ? 7 : 18), top + (small ? 13 : 26), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: DIA});
      port(g, cx, cy, r, () => { const U = r * .8 / .5; pair(g, cx, cy, M.secs(D, .55e-6) * U, .5 * U, WARM); }, small ? 3 : 7); pen.text(g, t, cx, top + H - (small ? 11 : 20), small ? 13.5 : 18, {halo: 0, w: 600, c});
    });
  };
  const waves = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 5 : 14, cw = (W - gap * 2) / 3, T = still ? 0 : m.t * 26;
    [[450, '파란빛', hue(450), hue(450)], [650, '빨간빛', hue(650), hue(650)], [2000, '적외선', [150, 60, 40], [255, 120, 80]]].forEach(([nm, n, c, k], i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, r = min(cw * .4, H * .23), cy = top + H * .67, lam = nm * (small ? .022 : .044), y0 = top + H * .13, y1 = top + H * .355, s = 1.2; card(g, x, top, cw, H, small ? 7 : 12);
      clip(g, x + 3, y0, cw - 6, y1 - y0, 0, () => { for (const q of [-.55, 0, .55]) pen.line(g, Array.from({length: 90}, (_, j) => { const y = mix(y0 - 4, y1 + 4, j / 89); return [cx + q * cw * .5 + (small ? 4 : 8) * sin(TAU * (y - T) / lam), y]; }), css(c), small ? 1.7 : 3); });
      g.beginPath(); g.moveTo(cx - cw * .4, y1 - (small ? 3 : 6)); g.quadraticCurveTo(cx, y1 + (small ? 11 : 20), cx + cw * .4, y1 - (small ? 3 : 6)); g.strokeStyle = '#7fa6c6'; g.lineWidth = small ? 4 : 8; g.setLineDash([]); g.stroke();
      pen.text(g, small ? n : `${n} ${nm < 1000 ? nm + ' nm' : '2 μm'}`, cx, top + (small ? 12 : 26), small ? 13.5 : 18, {halo: 0, w: 600, c: i < 2 ? deep(nm) : '#8a3a24'}); port(g, cx, cy, r, () => { const U = r * .75 / .1; pair(g, cx, cy, M.secs(2.4, nm * 1e-9) * U, .1 * U, k.map(v => min(255, v + 25)), s); }, small ? 3 : 7);
      pen.text(g, [small ? '또렷이 둘' : '또렷하게 둘', '아직 둘', small ? '하나' : '하나로 보여요'][i], cx, top + H - (small ? 11 : 20), small ? 13.5 : 18, {halo: 0, w: 600, c: i === 2 ? C.red : i ? '#8a5a00' : C.green});
    });
  };
  const moonball = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); s.addColorStop(0, '#f4f1e8'); s.addColorStop(.75, '#cfccc2'); s.addColorStop(1, '#a3a197'); pen.dot(g, x, y, r, s); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); for (const [a, b, c] of [[-.3, -.35, .3], [.16, -.3, .2], [.3, -.05, .22], [-.45, .1, .24], [-.1, .18, .13]]) pen.dot(g, x + a * r, y + b * r, c * r, 'rgba(120,120,122,.42)'); for (let i = 0; i < 26; i++) { const a = rnd(i) * TAU, q = sqrt(rnd(i + 40)) * .9, c = (.02 + .05 * rnd(i + 90)) * r; pen.dot(g, x + cos(a) * q * r, y + sin(a) * q * r, c, 'rgba(110,108,102,.45)'); pen.dot(g, x + cos(a) * q * r + c * .2, y + sin(a) * q * r + c * .2, c * .75, 'rgba(236,233,224,.6)'); } g.restore(); };
  /* 달 표면의 한 곳: z px/m */
  const ground = (g, x, y, w, h, small, f) => clip(g, x, y, w, h, small ? 7 : 12, () => { pen.fade(g, x, y, w, h, '#c9c6bc', '#b5b2a7'); for (let i = 0; i < 34; i++) { const X = x + w * rnd(i + 5), Y = y + h * rnd(i + 61), c = (small ? 3 : 6) + (small ? 6 : 14) * rnd(i + 17); g.beginPath(); g.ellipse(X, Y, c, c * .8, 0, 0, 7); g.fillStyle = 'rgba(120,118,110,.32)'; g.fill(); g.beginPath(); g.ellipse(X + c * .15, Y + c * .15, c * .75, c * .58, 0, 0, 7); g.fillStyle = 'rgba(226,223,213,.6)'; g.fill(); } f(); });
  const moon = (g, w, h, m) => {
    const {small, ui, fs} = m, {x0, x1, top, W, H} = frame(w, h, m);
    /* 등불 사이의 거리, 문제를 맞힌 뒤에는 지름을 키우며 줄어드는 간격(m) */
    const apart = still ? 107.5 : key(m.t, [[0, 60], [.8, 60], [3, 107.5], [7.4, 107.5], [8.6, 60]]), gap = still || !ui.big ? 107.5 : 107.5 * (4 / 107.5) ** key(since(m), [[0, 0], [.8, 0], [3.4, 1], [7.8, 1], [8.8, 0]]);
    const R = min(H * .4, W * .2), mx = x0 + R + (small ? 3 : 10), my = top + H * .47, gx = mx + R + (small ? 16 : 46), gw = x1 - gx, z = gw / (ui.lander ? 235 : 190), cx = gx + gw / 2, cy = top + H * .4;
    moonball(g, mx, my, R); const s = small ? 4 : 7, q = [mx + R * .3, my + R * .12]; g.strokeStyle = C.red; g.lineWidth = small ? 1.8 : 2.6; g.setLineDash([]); g.strokeRect(q[0] - s, q[1] - s, s * 2, s * 2); pen.line(g, [[q[0] + s, q[1] - s], [gx, top + 6]], C.red, 1.4, [5, 5]); pen.line(g, [[q[0] + s, q[1] + s], [gx, top + H - 6]], C.red, 1.4, [5, 5]); pen.text(g, '달', mx, my + R + (small ? 13 : 24), small ? 13 : 17, {halo: 0, w: 600});
    ground(g, gx, top, gw, H, small, () => {
      if (ui.lander) {
        const r = (gap > 107 ? 107 : gap) / 2 * z, below = max(r + (small ? 8 : 14), small ? 44 : 68); pen.dot(g, cx, cy + H * .06, r, 'rgba(160,58,148,.2)'); g.beginPath(); g.arc(cx, cy + H * .06, r, 0, 7); g.strokeStyle = BLUR; g.lineWidth = small ? 1.8 : 3; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); const k = max(4 * z, 4); pen.box(g, cx - k / 2, cy + H * .06 - k / 2, k, k, 1, '#c98a1e'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pen.line(g, [[cx + a * k * .4, cy + H * .06 + b * k * .4], [cx + a * k * .8, cy + H * .06 + b * k * .8]], '#5a4326', small ? 1 : 2);
        pen.chip(g, '착륙선 4 m', cx, cy + H * .06 + (small ? 18 : 32), small ? 13 : 16, {c: '#8a5a00', W: w}); if (r > 4) pen.span(g, cx - r, cy + H * .06 + below, cx + r, cy + H * .06 + below, BLUR, small ? 2 : 3, small ? 4 : 7); pen.chip(g, gap < 107 ? `지름 ${round(2.4 * 107.5 / gap)} m면 ${gap < 9.95 ? trim(gap, 1) : round(gap)} m` : small ? '108 m' : '허블이 나눠 보는 간격 108 m', cx, cy + H * .06 + below, small ? 13 : 16, {c: BLUR, W: w}); return;
      }
      const d = apart * z, a = 105 * z, b = 68 * z, py = top + H * .62; pen.box(g, cx - a / 2, py - b * .32, a, b * .64, 3, '#5fae62'); for (let i = 0; i < 7; i += 2) pen.box(g, cx - a / 2 + a * i / 7, py - b * .32, a / 7, b * .64, 0, '#6cbb6e'); g.strokeStyle = '#fff'; g.lineWidth = small ? 1.2 : 2; g.strokeRect(cx - a / 2, py - b * .32, a, b * .64); pen.line(g, [[cx, py - b * .32], [cx, py + b * .32]], '#fff', small ? 1.2 : 2); g.beginPath(); g.ellipse(cx, py, b * .14, b * .09, 0, 0, 7); g.stroke(); pen.text(g, small ? '축구장' : '축구장 하나를 옮겨 놓으면', cx, py + b * .32 + (small ? 12 : 22), small ? 13 : 16, {halo: 0, w: 600, c: '#33502f'});
      const ly = top + H * .27; for (const e of [-1, 1]) { const X = cx + e * d / 2, s2 = g.createRadialGradient(X, ly, 1, X, ly, small ? 18 : 34); s2.addColorStop(0, 'rgba(255,244,200,1)'); s2.addColorStop(.3, 'rgba(255,214,110,.75)'); s2.addColorStop(1, 'rgba(255,214,110,0)'); pen.dot(g, X, ly, small ? 18 : 34, s2); pen.dot(g, X, ly, small ? 4 : 7, '#fff'); }
      pen.span(g, cx - d / 2, ly, cx + d / 2, ly, MOONT, small ? 2 : 3, small ? 4 : 7); pen.chip(g, `${round(apart + .01)} m`, cx, ly, fs, {c: MOONT, W: w});
      if (!still) pen.chip(g, apart > 104 ? (small ? '허블에는 겨우 둘' : '허블로 보면 겨우 둘') : small ? '허블에는 하나' : '허블로 보면 하나', cx, top + H * (small ? .1 : .1), small ? 13 : 16, {c: apart > 104 ? '#8a5a00' : C.red, W: w});
    });
  };
  /* 지구 크기의 전파망원경 */
  const earthy = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); s.addColorStop(0, '#8fc6ee'); s.addColorStop(.7, '#3f86c4'); s.addColorStop(1, '#2a5d92'); pen.dot(g, x, y, r, s); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const L = P => pen.area(g, P.map(([a, b]) => [x + a * r, y + b * r]), '#7fae6c'); L([[-.7, -.72], [-.2, -.8], [.05, -.62], [-.12, -.4], [-.22, -.18], [-.38, -.08], [-.62, -.32]]); L([[-.2, .02], [.08, .05], [.24, .26], [.06, .6], [-.04, .86], [-.14, .5], [-.26, .24]]); L([[.6, -.7], [.8, -.6], [1, -.4], [1, .1], [.86, .3], [.66, .02], [.56, -.3]]); g.beginPath(); g.ellipse(x, y + r * 1.02, r * .55, r * .13, 0, 0, 7); g.fillStyle = '#f4f8fb'; g.fill(); g.restore(); };
  const planet = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, top, W, H} = frame(w, h, m), R = min(H * .4, W * .25), ex = x0 + R + (small ? 16 : 40), ey = top + H * .46, S = [[-.55, -.5], [-.3, -.24], [-.92, -.1], [.02, .42], [.08, .94], [.72, -.52]].map(([a, b]) => [ex + a * R, ey + b * R]); earthy(g, ex, ey, R);
    /* 접시끼리 하나씩 이어진다. 이을수록 큰 망원경이 되어 고리가 또렷해진다 */
    const u = still ? 5 : m.t % 9.4, join = 15 * clamp((u - .5) / 3.4, 0, 1), off = 1 - ease((u - 8.6) / .7), wide = still ? 17 : mix(mix(44, 17, ease(join / 15)), 44, 1 - off);
    let e = 0;
    for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++, e++) { const k = clamp(join - e, 0, 1); if (k <= 0 || off <= 0) continue; const q = [mix(S[i][0], S[j][0], k), mix(S[i][1], S[j][1], k)]; pen.line(g, [S[i], q], still || u > 4.6 || join > e + 2 ? `rgba(255,255,255,${.55 * off})` : `rgba(255,226,120,${off})`, (small ? 1 : 1.6) * (still || u > 4.6 || join > e + 2 ? 1 : 1.9)); } S.forEach((p, i) => dish(g, p[0], p[1] - (small ? 6 : 12), small ? .32 : .62, -.4 + i * .16)); pen.chip(g, small ? '지름 13000 km' : '지름 약 13000 km', ex, min(ey + R + (small ? 10 : 22), top + H - 11), small ? 13 : 16, {c: DIA, W: w});
    /* 블랙홀의 고리: 42 마이크로각초 */
    const r = min(H * .34, W * .19), cx = x1 - r - (small ? 10 : 46), cy = top + r + (small ? 8 : 16), U = r / 52; port(g, cx, cy, r, () => { const n = round(90 * (17 / wide) ** 2.1), bright = 90 / n * (17 / wide) ** 1.75; for (let i = 0; i < n; i++) { const a = i * TAU / n, X = cx + cos(a) * 21 * U, Y = cy + sin(a) * 21 * U, k = .075 * (1 + .75 * sin(a - .2)) * bright, s = g.createRadialGradient(X, Y, 0, X, Y, wide * U); s.addColorStop(0, `rgb(${[255, 150, 40].map(v => round(v * k)).join()})`); s.addColorStop(1, 'rgb(0,0,0)'); g.save(); g.globalCompositeOperation = 'lighter'; pen.dot(g, X, Y, wide * U, s); g.restore(); } }, small ? 4 : 9);
    const y = cy + r + (small ? 17 : 36), k = small ? 13 : 17; pen.text(g, small ? 'M87의 블랙홀' : '은하 M87의 블랙홀', cx, y, k, {halo: 0, w: 600}); const oy = y + (small ? 24 : 48), o = small ? 11 : 22, ox = cx - (small ? 40 : 96); pen.ball(g, ox, oy, o, '#f39a2e'); pen.area(g, [[ox, oy - o * .9], [ox + o * .5, oy - o * 1.35], [ox + o * .62, oy - o * .95]], '#4f9a4a'); pen.text(g, small ? '달 위의 귤' : '달 위에 놓은 귤만 해요', ox + o + (small ? 6 : 12), oy, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: MOONT});
  };
  /* 바꿔 보기: 지름의 자와 달 위의 자 */
  const ng = m => { const {x0, x1, top, W, H} = frame(m.w, m.h, m), {small} = m, a = x0 + (small ? 14 : 40), b = x1 - (small ? 14 : 40); return {x0, x1, top, W, H, y1: top + H * .32, y2: top + H * .68, E: e => a + (b - a) * (e + 1) / 8.1, e: x => (x - a) / (b - a) * 8.1 - 1, K: k => a + (b - a) * (7 - k) / 12}; };
  const rulers = (g, w, h, m) => {
    const {small, s, fs} = m, G = ng(m), {x0, x1, top, W, H, y1, y2, E, K} = G, k = log10(Ks(s)), px = small ? 13 : 15, X1 = E(s.e), X2 = K(k); card(g, x0, top, W, H, small ? 7 : 12);
    pen.line(g, [[X1, y1], [X2, y2]], 'rgba(160,58,148,.55)', small ? 3 : 6); for (const [y, c, a, b, F] of [[y1, DIA, -1, 7, E], [y2, MOONC, -5, 7, K]]) { pen.line(g, [[F(a), y], [F(b), y]], '#cfd8df', small ? 5 : 9); for (let e = a; e <= b; e++) pen.line(g, [[F(e), y - (small ? 4 : 7)], [F(e), y + (small ? 4 : 7)]], '#8b97a2', 1.4); }
    /* 지름에서 간격으로 이어지는 점은 지금 값대로 가고, 만지기 전에는 옅은 손잡이가 오가며 두 자가 거꾸로 가는 것을 보여 준다 */
    if (!still) {
      for (let i = 0; i < 3; i++) { const q = (m.t * .42 + i / 3) % 1; pen.dot(g, mix(X1, X2, q), mix(y1, y2, q), (small ? 3 : 5) * min(1, q * 8, (1 - q) * 8), '#fff'); }
      if (!m.mem.own && !m.tw && !m.hold) {
        const e = key(m.t, [[0, s.e], [1.4, s.e], [4, min(7, s.e + 3)], [5, min(7, s.e + 3)], [7.6, s.e], [8.2, s.e]]), q = clamp(abs(e - s.e) / .4, 0, 1), a = E(e), b = K(log10(Ks({...s, e})));
        g.save(); g.globalAlpha = q * .5; pen.line(g, [[a, y1], [b, y2]], 'rgba(160,58,148,.6)', small ? 2 : 4, [7, 6]); pen.dot(g, b, y2, small ? 5 : 8, MOONC); pen.knob(g, a, y1, DIA, 'x', 0, small ? 11 : 14); g.restore();
      }
    }
    /* 지름: 위쪽 그림 */
    const z = small ? .5 : 1, yi = y1 - H * (small ? .15 : .15); scope(g, E(-.95) + 10 * z, yi - 8 * z, .42 * z); hubble(g, E(.38), yi + 4 * z, (small ? 14 : 11) * z); if (!small) webb(g, E(.81) + 2, yi + 2, 5.2); dish(g, E(2.1), yi, .85 * z, -.35); for (const q of [-1, 0, 1]) dish(g, E(4.4) + q * 24 * z, yi + 4 * z, .42 * z, -.3); earthy(g, E(6.95), yi, 24 * z);
    const tx = [[-.92, '10 cm'], [small ? .38 : .56, small ? '허블' : '허블 · 웹'], [2.1, '100 m'], [4.4, small ? '무리' : '접시 무리 25 km'], [6.95, '지구']]; for (const [e, t] of tx) pen.text(g, t, max(E(e), x0 + (small ? 23 : 30)), y1 - H * (small ? .27 : .265), 13, {halo: 0, c: C.soft});
    /* 달 위의 간격: 아래쪽 그림 */
    const yk = y2 + H * .13; moonball(g, K(6.54), yk, 20 * z); g.beginPath(); g.ellipse(K(5), yk + 3 * z, 21 * z, 12 * z, 0, 0, 7); g.fillStyle = '#a9a69b'; g.fill(); g.beginPath(); g.ellipse(K(5) + 2 * z, yk + 5 * z, 16 * z, 8 * z, 0, 0, 7); g.fillStyle = '#d6d3c8'; g.fill(); pen.box(g, K(2) - 22 * z, yk - 13 * z, 44 * z, 28 * z, 2, '#5fae62'); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.setLineDash([]); g.strokeRect(K(2) - 19 * z, yk - 10 * z, 38 * z, 22 * z); pen.line(g, [[K(2), yk - 10 * z], [K(2), yk + 12 * z]], '#fff', 1.4); person(g, K(.23), yk + 17 * z, 23 * z); pen.ball(g, K(-1.1), yk + 2 * z, 14 * z, '#f39a2e'); pen.line(g, [[K(-4.1) - 14 * z, yk + 14 * z], [K(-4.1) - 4 * z, yk], [K(-4.1) + 12 * z, yk - 12 * z]], '#5b3d2b', small ? 1.4 : 2.4);
    for (const [e, t] of [[6.54, '달'], [5, small ? '분화구' : '큰 분화구'], [2, '축구장'], [.23, '사람'], [-1.1, '귤'], [-4.1, '머리카락']]) pen.text(g, t, min(K(e), x1 - (small ? 28 : 40)), y2 + H * (small ? .265 : .27), 13, {halo: 0, c: C.soft});
    pen.text(g, small ? '지름' : '망원경의 지름', E(7), y1 + (small ? 15 : 24), px, {al: 'right', halo: 4, w: 600, c: DIA}); pen.text(g, small ? '달 위의 간격' : '달 위에서 나눠 보는 간격', K(7), y2 - (small ? 15 : 24), px, {al: 'left', halo: 4, w: 600, c: MOONT});
    pen.dot(g, X2, y2, small ? 6 : 10, '#fff'); pen.dot(g, X2, y2, small ? 4.6 : 7.6, MOONC); const v = clamp((X1 + X2) / 2, x0 + (small ? 66 : 150), x1 - (small ? 66 : 150)); pen.chip(g, small ? `${lens(Ds(s))} → ${lens(Ks(s))}` : `지름 ${lens(Ds(s))} → 달 위의 ${lens(Ks(s))}`, v, (y1 + y2) / 2, fs, {c: ANG, W: w});
  };
  /* 두 별 맞추기 */
  const stars = (g, w, h, m) => {
    const {small, ui, fs} = m, s = still || ui.hide || m.mem.own ? m.s : {...m.s, e: m.s.e + key(since(m), [[0, 0], [3.4, 0], [4.8, -.4], [5.6, -.4], [7.4, 0]])}, {x0, x1, top, W, H} = frame(w, h, m), r = min(H * .4, W * .24), cx = x1 - W * .28, cy = top + H * .46, D = Ds(s), k = .28 / Ts(s), z = clamp(.75 + .3 * log10(D / .3), .4, 1.35) * (small ? .95 : 2.2); card(g, x0, top, W * .42, H, small ? 7 : 12); scope(g, x0 + W * .2, top + H * .5, z); pen.chip(g, `지름 ${lens(D)}`, x0 + W * .21, top + (small ? 15 : 28), fs, {c: DIA, W: w});
    port(g, cx, cy, r, () => { if (ui.hide) pen.text(g, '?', cx, cy, r * .7, {halo: 0, c: '#9db2c6', w: 600}); else { pair(g, cx, cy, Ts(s) * r * .5 / .28, r * .5, WARM); rain(g, cx, cy, Ts(s) * r * .5 / .28, r * .5, m.t); } }, small ? 4 : 9); pen.text(g, ui.hide ? '0.28각초 떨어진 두 별' : verdict(k)[0], cx, top + H - (small ? 9 : 18), small ? 14 : 20, {halo: 0, w: 600, c: ui.hide ? C.soft : verdict(k)[1]});
  };
  /* 바이러스와 파란빛의 물결 */
  const virus = (g, w, h, m) => {
    const {small, ui} = m, {x0, x1, top, W, H} = frame(w, h, m), z = W * .8 / 900, T = still ? 0 : m.t * 40, vx = x0 + W * .62, vy = top + H * (ui.ans ? .3 : .45), R = 50 * z, c = hue(450), one = ui.ans ? H * .3 : H * .45; card(g, x0, top, W, H, small ? 7 : 12);
    for (const q of ui.ans ? [0] : [-1, 0, 1]) pen.line(g, Array.from({length: 200}, (_, i) => [x0 + 8 + (W - 16) * i / 199, top + one + q * H * .25 + H * .075 * sin(TAU * ((W * i / 199 - T) / (450 * z)))]), css(c, q ? .35 : .9), small ? 3 : 6);
    pen.dot(g, vx, vy, R, '#7d57c2'); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; pen.line(g, [[vx + cos(a) * R * .95, vy + sin(a) * R * .95], [vx + cos(a) * R * 1.3, vy + sin(a) * R * 1.3]], '#5f3da3', small ? 1.6 : 3); pen.dot(g, vx + cos(a) * R * 1.34, vy + sin(a) * R * 1.34, small ? 1.8 : 4, '#9c7bd8'); } pen.dot(g, vx - R * .3, vy - R * .3, R * .25, 'rgba(255,255,255,.35)');
    const X = x0 + W * .06, y = top + H * (ui.ans ? .52 : .83); pen.span(g, X, y, X + 450 * z, y, deep(450), small ? 2 : 3, small ? 4 : 7); pen.chip(g, small ? '파란빛 450 nm' : '파란빛의 파장 450 nm', X + 225 * z, y, small ? 13 : 16, {c: deep(450), W: w}); pen.span(g, vx - R, y, vx + R, y, '#5f3da3', small ? 2 : 3, small ? 4 : 7); pen.text(g, small ? '100 nm' : '바이러스 100 nm', vx + R + (small ? 6 : 14), y, small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: '#5f3da3'});
    if (ui.ans) { const Y = top + H * .74; pen.box(g, x0 + (small ? 8 : 20), Y - H * .06, W - (small ? 16 : 40), H * .12, 5, '#e2f3e8'); for (let i = 0; i < W - (small ? 24 : 60); i += small ? 3 : 4) pen.line(g, [[x0 + (small ? 12 : 30) + i, Y - H * .03], [x0 + (small ? 12 : 30) + i, Y + H * .03]], C.green, 1); pen.text(g, small ? '전자의 물결: 빛의 약 10만분의 1' : '전자의 물결은 빛의 약 10만분의 1. 전자 현미경으로는 보여요', x0 + W / 2, top + H * .91, small ? 13 : 17, {halo: 0, w: 600, c: C.green}); }
  };

  const bigger = {
    k: '더 큰 눈', nick: '더 큰 눈', s: {e: .38, w: 0}, b: {e: .38, w: 0}, act: 'e', cols: '1.13fr 1.22fr 1.1fr',
    n: {
      e: {i: 1, at: [0, 0], n: '망원경의 지름', un: s => len(Ds(s))[1], d: 1, min: -1, max: 7.1, step: .01, x0: -1, c: DIA, fmt: v => sig(len(M.size(v))[0]), tag: (s, b) => rat(Ds(s), Ds(b))},
      w: {i: 1, at: [0, 1], n: '모으는 빛', opts: ['가시광', '적외선', '전파'], c: WAV},
      t: {at: [1, .5], n: '나눠 보는 각', un: s => arcs(Ts(s))[1], d: 2, fmt: v => sig(arcs(v)[0]), c: ANG, f: Ts, lo: () => 0, tag: (s, b) => rat(Ts(s), Ts(b)), pic: (g, w, h, m) => { mini(g, w, h, m, ANG); }, e: s => `1.22 × ${tint(WAV, ['0.55 μm', '2 μm', '1.3 mm'][s.w])} ÷ ${tint(DIA, lens(Ds(s)))}`},
      k: {at: [2, .5], n: '달에서 나눠 보는 간격', un: s => len(Ks(s))[1], d: 1, fmt: v => sig(len(v)[0], v >= 100 && v < 1000 ? 3 : 2), c: MOONC, t: MOONT, f: Ks, lo: () => 0, tag: (s, b) => rat(Ks(s), Ks(b)), pic: (g, w, h, m) => { mini(g, w, h, m, MOONC); }, e: s => `${tint(ANG, '나눠 보는 각')} × 38만 km`},
    },
    l: [['e', 't', '클수록 또렷해요'], ['w', 't', '길수록 흐려요'], ['t', 'k', '달까지의 거리를 곱해요']],
    steps: [
      {
        k: '예상', h: '웹 망원경은 허블보다<br>몇 배 또렷하게 볼까요?', p: '허블의 거울은 2.4 m, 제임스 웹의 거울은 6.5 m예요. 지름이 2.7배예요. 허블은 눈에 보이는 빛(가시광)을, 웹은 파장이 긴 적외선을 주로 봐요.',
        show: [], fix: 1, ui: {versus: 1}, ask: ['2.7배 또렷하다', '비슷하다', '허블이 훨씬 또렷하다'],
        a: {h: '또렷한 정도는<br>서로 비슷해요', show: ['t'], ui: {versus: 1, ans: 1, nt: 1}, p: ['지름은 2.7배지만 적외선의 파장도 3.6배 길어요. 두 효과가 거의 지워져요.', '맞아요. 지름은 2.7배지만 적외선의 파장도 3.6배 길어서 두 효과가 거의 지워져요.', '차이가 크지 않아요. 지름은 2.7배, 파장은 3.6배라 두 효과가 거의 지워져요.']},
        go: '하나씩 볼까요?',
      },
      {
        k: '지름', h: '망원경이 클수록<br>붙은 두 별이 갈라져요', p: '0.5각초 떨어진 두 별이에요. 1각초는 1도의 3600분의 1이에요. 지름이 크면 빛이 덜 퍼져서 동그라미가 작아지고, 겹쳐 있던 두 별이 떨어져 보여요.',
        s: {e: .38, w: 0}, b: {e: -1, w: 0}, show: ['t'], lit: ['e', 't'], fix: 1, ui: {sizes: 1},
      },
      {
        k: '파장', h: '같은 거울이라도<br>파장이 길면 더 흐려요', p: '2.4 m 거울로 0.1각초 떨어진 두 별을 본 모습이에요. 파장이 길수록 크게 퍼져요. 웹은 먼지를 뚫고 오는 적외선을 보려고 거울을 훨씬 크게 만들었어요.',
        s: {e: .38, w: 1}, b: {e: .38, w: 0}, act: 'w', show: ['t'], lit: ['w', 't'], fix: 1, ui: {waves: 1},
      },
      {
        k: '달에서', h: '허블로 달을 보면<br>축구장 길이쯤이 한계예요', p: '달 위에 등불 두 개를 켜 놓았다고 해요. 약 108 m는 떨어져야 허블이 둘로 나눠 봐요. 나눠 보는 각에 달까지의 거리 38만 km를 곱한 값이에요.',
        s: {e: .38, w: 0}, b: {e: .38, w: 0}, fix: 1, ui: {moon: 1},
      },
      {
        k: '지구만큼', h: '전파망원경을 이어서<br>지구만 한 눈을 만들었어요', p: '전파는 파장이 길어 아주 큰 망원경이 필요해요. 세계 곳곳의 접시가 함께 받은 1.3 mm 전파를 합쳐 지구만 한 망원경처럼 써요. 2019년에 처음으로 블랙홀의 고리를 찍었어요.',
        s: {e: 7.1, w: 2}, b: {e: 7.1, w: 2}, fix: 1, ui: {planet: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `지름 ${lens(Ds(s))} 망원경은<br>달 위의 ${lens(Ks(s))}까지 나눠 봐요`, p: '위쪽 자의 손잡이를 끌고 모으는 빛을 바꿔 보세요. 거울이 완벽하고 공기가 흔들리지 않을 때의 한계예요. <b>나눠 보는 각 = 1.22 λ ÷ D</b>',
        s: {e: 1, w: 0}, b: {e: .38, w: 0}, ui: {rulers: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '달 착륙선을 알아보려면<br>지름이 얼마여야 할까요?', p: '달에 남은 착륙선의 아랫부분은 폭이 약 4 m예요. 지름 2.4 m인 허블은 108 m까지 나눠 봐요. 같은 빛으로 4 m를 나누려면 얼마나 커야 할까요?',
            s: {e: .38, w: 0}, b: {e: .38, w: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {moon: 1, lander: 1}, after: {big: 1}, then: mark, ask: ['약 6.5 m', '약 65 m', '약 650 m'], ok: 1,
            yes: '맞았어요. 약 65 m예요', yp: '108 ÷ 4 = 27배 또렷해야 하니 지름도 27배, 2.4 × 27 = 약 65 m예요. 그래서 허블로는 착륙선이 안 보여요. 달 둘레를 도는 탐사선은 가까이 가서 찍었어요.',
            why: ['지름이 2.7배면 40 m까지예요. 108 m를 4 m로 줄이려면 몇 배여야 할까요?', '', '270배가 되어 0.4 m까지 나눠요. 그렇게까지 클 필요는 없어요.'],
          },
          {
            h: '두 별이 겨우 갈라지는<br>가장 작은 망원경을 고르세요', p: '0.28각초 떨어진 두 별을 가시광으로 봐요. 지름이 1 m면 나눠 보는 각이 0.14각초예요. 공기는 흔들리지 않는다고 해요.',
            s: {e: -.8, w: 0}, b: {e: -.8, w: 0}, show: [], fix: ['w'], ui: {stars: 1, hide: 1}, btn: '들여다보기', after: {hide: 0}, then: mark, ok: m => Ds(m.s) >= .485 && Ds(m.s) < .53,
            yes: '맞았어요. 약 0.5 m예요', yp: '나눠 보는 각이 0.28각초면 되니 1 m일 때의 2배예요. 지름은 절반인 약 0.5 m면 돼요.',
            no: m => (Ds(m.s) < .485 ? '아직 하나로 겹쳐 보여요. 지름을 더 키워 보세요.' : '둘로 보여요. 그런데 더 작은 망원경으로도 될 것 같아요.'),
          },
          {
            h: '빛으로 보는 현미경으로는<br>왜 바이러스가 안 보일까요?', p: '렌즈를 아무리 잘 만들어도 약 200 nm보다 가까운 둘은 나누지 못해요. 바이러스는 약 100 nm예요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {virus: 1}, after: {ans: 1}, ask: ['바이러스가 투명해서', '빛의 파장보다 작아서', '렌즈의 배율이 낮아서'], ok: 1,
            yes: '맞았어요. 파장이 너무 길어요', yp: '배율을 높여도 퍼진 동그라미가 커질 뿐이에요. 더 작은 것을 보려면 파장이 짧아야 해요. 전자의 물결은 빛보다 훨씬 짧아서 전자 현미경으로는 바이러스가 보여요.',
            why: ['색을 입혀도 보이지 않아요. 물결의 길이와 크기를 견주어 보세요.', '', '배율을 높이면 퍼진 동그라미도 함께 커져요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = ng(m); return [{id: 'e', x: G.E(m.s.e), y: G.y1, r: 34}]; },
    enter(m) { m.mem.own = 0; m.mem.t0 = 0; },
    touch(m) { m.mem.own = 1; },
    pull(m, id, x) { m.mem.own = 1; m.set({e: clamp(round(ng(m).e(x) * 100) / 100, -1, 7.1)}, 'e'); },
    draw(g, w, h, m) {
      const {ui, small} = m; room(g, w, h, m);
      if (ui.versus) return versus(g, w, h, m); if (ui.sizes) return sizes(g, w, h, m); if (ui.waves) return waves(g, w, h, m); if (ui.moon) return moon(g, w, h, m); if (ui.planet) return planet(g, w, h, m); if (ui.stars) return stars(g, w, h, m); if (ui.virus) return virus(g, w, h, m);
      rulers(g, w, h, m); for (const k of bigger.knobs(m)) pen.knob(g, k.x, k.y, DIA, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  /* 정거장의 작은 그래프: 두 축 모두 10배씩 */
  function mini(g, w, h, m, c) {
    const X = e => 8 + (w - 17) * (e + 1) / 8.1, Y = k => h - 8 - (h - 16) * k, f = e => clamp((log10(M.theta(M.size(e), Ws(m.s))) + 13.5) / 12, 0, 1);
    pen.line(g, [[8, 5], [8, h - 8], [w - 8, h - 8]], C.line, 1.6); pen.line(g, [[X(-1), Y(f(-1))], ...Array.from({length: 40}, (_, i) => [X(-1 + 8.1 * i / 39), Y(f(-1 + 8.1 * i / 39))])], c, 2.6); pen.dot(g, X(m.s.e), Y(f(m.s.e)), 7, '#fff'); pen.dot(g, X(m.s.e), Y(f(m.s.e)), 5.2, c);
  }
  Flow.add('G3-06', {parts: [lamps, bigger]});
})();
