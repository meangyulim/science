/* G3-05 회절격자: ① 슬릿을 늘리면 밝은 자리는 그대로인데 가늘고 밝아진다 ② 격자로 등불과 별빛을 나눈다. 계산은 G3-05-model.js, 빛의 색은 kit/photon.js
   ①의 레이저는 650 nm. 스크린의 무늬는 모두 식으로 셈해 칠하고, ②의 격자는 1 mm 안의 줄을 크게 부풀려 그린다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G3_05;
  const {min, max, abs, round, PI, sin, cos, hypot, floor} = Math, TAU = PI * 2, RAD = PI / 180;
  const SLIT = '#7b5a2e', ANG = C.green, SUM = C.orange, SUMT = C.orangeT, WIDE = '#2b7f86', DARK = [15, 21, 28];
  const hue = nm => light.rgb(1239.84 / nm), css = light.css, deep = nm => light.dark(1239.84 / nm), RED = hue(650);
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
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
  const glow = (k, c = RED) => `rgb(${c.map((v, i) => round(mix(DARK[i], min(255, v * 1.08 + 12), clamp(k, 0, 1)))).join()})`;
  /* 스크린에 비친 빛. f(q) 는 가로 0~1 자리의 밝기, 한 칸이 줄보다 넓으면 나눠서 가장 밝은 값을 쓴다. tone(q) 는 그 자리의 빛깔 */
  const film = (g, x, y, w, h, f, {tone, r = 5, sub = 1, rim = 3} = {}) => {
    if (rim) pen.box(g, x - rim, y - rim, w + rim * 2, h + rim * 2, r + rim, '#8b98a4'); pen.box(g, x, y, w, h, r, '#0f151c');
    clip(g, x, y, w, h, r, () => { const st = max(1.2, w / 560); for (let i = 0; i < w; i += st) { let k = 0; for (let j = 0; j < sub; j++) k = max(k, f((i + st * (j + .5) / sub) / w)); if (k > .004) { g.fillStyle = glow(k ** .66, tone ? tone((i + st / 2) / w) : RED); g.fillRect(x + i, y, st + .7, h); } } });
  };
  const P = (a, r, x, y) => [x + cos(a) * r, y - sin(a) * r];
  const laser = (g, x, y, z) => {
    pen.box(g, x + 3 * z, y - 15 * z, 78 * z, 34 * z, 6 * z, 'rgba(40,55,70,.18)');
    const s = g.createLinearGradient(0, y - 16 * z, 0, y + 16 * z); s.addColorStop(0, '#5b6874'); s.addColorStop(.4, '#3b4651'); s.addColorStop(1, '#2a333c');
    pen.box(g, x, y - 16 * z, 80 * z, 32 * z, 6 * z, s); pen.box(g, x + 14 * z, y - 9 * z, 30 * z, 18 * z, 3 * z, '#f3c23c'); pen.area(g, [[x + 29 * z, y - 6.5 * z], [x + 36 * z, y + 6 * z], [x + 22 * z, y + 6 * z]], '#3b4651'); pen.box(g, x + 79 * z, y - 8 * z, 7 * z, 16 * z, 2 * z, '#94a1ad');
  };
  /* 슬릿 판을 앞에서 본 모습. 스무 개가 넘으면 촘촘한 빗금 */
  const plate = (g, x, y, w, h, N, o = {}) => {
    const {small} = o, b = small ? 5 : 10; g.save(); g.shadowColor = 'rgba(20,30,45,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 4; pen.box(g, x, y, w, h, small ? 4 : 7, '#dfe6ec'); g.restore();
    pen.box(g, x + b, y + b, w - 2 * b, h - 2 * b, 2, '#2f3a45'); const iw = w - 2 * b - (small ? 6 : 14), ix = x + w / 2, iy = y + b + (small ? 5 : 11), ih = h - 2 * b - (small ? 10 : 22), show = min(N, 24), p = N < 7 ? iw / 9 : iw / show, sw = max(1, min(small ? 2 : 4, p * .42));
    if (N > 24) { const s = g.createLinearGradient(ix - iw / 2, 0, ix + iw / 2, 0); s.addColorStop(0, css(RED, .75)); s.addColorStop(1, css(RED, .75)); pen.box(g, ix - iw / 2, iy, iw, ih, 1, s); for (let i = 0; i < iw; i += small ? 2 : 3) { g.fillStyle = 'rgba(30,38,46,.62)'; g.fillRect(ix - iw / 2 + i, iy, small ? 1 : 1.5, ih); } return; }
    for (let i = 0; i < show; i++) { const X = ix + (i - (show - 1) / 2) * p, off = o.half && i >= show / 2; pen.box(g, X - sw / 2, iy, sw, ih, 1, off ? '#46525e' : css(RED.map(v => min(255, v + 40)))); }
    if (o.half) { g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; pen.box(g, ix, y - (small ? 6 : 12), w / 2 + (small ? 7 : 14), h + (small ? 12 : 24), 3, '#c39a66'); g.restore(); }
  };

  /* ══ 1. 슬릿 늘리기 ══ */
  const Ns = s => M.slits(s.q), Ro = s => M.sum(Ns(s), s.f), Io = s => M.bright(Ns(s), s.f), SPAN = 2.45;
  const TINT = (i, n) => `rgb(${[0, 1, 2].map(j => round(mix([35, 96, 196][j], [176, 58, 130][j], n < 2 ? 0 : i / (n - 1)))).join()})`;
  const wall = (g, x, y, w, h, N, o = {}) => film(g, x, y, w, h, q => M.bright(N, 360 * (q - .5) * 2 * (o.span || SPAN)) / N ** 2 * (o.dim ?? 1), {sub: N > 20 ? 5 : N > 9 ? 2 : 1, rim: o.rim ?? 3});
  /* 레이저 뒤에서 바라본 어두운 벽과 슬릿 판 */
  const bench = (g, w, h, m) => {
    const {small, ui, fs} = m, {x0, x1, top, W, H} = frame(w, h, m), N = ui.N, two = ui.was, cx = (x0 + x1) / 2, wh = H * .5;
    pen.fade(g, x0, top, W, H, '#cfd9e3', '#e6ecf1'); pen.area(g, [[x0, top + H * .66], [x1, top + H * .66], [x1, top + H], [x0, top + H]], '#d3b48c'); pen.box(g, x0, top + H * .655, W, H * .016, 0, '#b08f63');
    const px = small ? 13 : 16, L = x0 + (small ? 8 : 18), ww = W - (small ? 16 : 36), y1 = top + (small ? 8 : 16);
    if (two) {
      const h1 = wh * .36, h2 = wh * .5, y2 = y1 + wh - h2; wall(g, L, y1, ww, h1, two, {dim: two < N ? .3 : 1}); wall(g, L, y2, ww, h2, N, {dim: two < N ? 1 : .25});
      pen.chip(g, `${two}개`, L + (small ? 6 : 12), y1 + h1 / 2, px, {al: 'left', c: SLIT, W: w}); pen.chip(g, `${N}개`, L + (small ? 6 : 12), y2 + h2 / 2, px, {al: 'left', c: SLIT, W: w});
    } else { wall(g, L, y1, ww, wh, N); pen.chip(g, `슬릿 ${N}개`, L + (small ? 6 : 12), y1 + (small ? 13 : 24), px, {al: 'left', c: SLIT, W: w}); }
    /* 판 → 벽: 부챗살 */
    const pw = small ? 74 : 150, ph = H * .31, py = top + H * .585, fy = y1 + wh + (small ? 2 : 4), X = k => cx + ww / 2 * k / SPAN;
    for (let k = -2; k <= 2; k++) { const s = g.createLinearGradient(0, py + ph / 2, 0, fy); s.addColorStop(0, css(RED, .5)); s.addColorStop(1, css(RED, .1)); pen.area(g, [[cx - 5, py + 8], [cx + 5, py + 8], [X(k) + (small ? 4 : 9), fy], [X(k) - (small ? 4 : 9), fy]], s); }
    for (const q of [-1, 1]) pen.box(g, cx + q * pw * .36 - (small ? 2 : 4), py + ph - 4, small ? 4 : 8, H * .06, 1, '#7b8894');
    plate(g, cx - pw / 2, py, pw, ph, ui.cover ? 20 : N, {small, half: ui.cover}); pen.box(g, cx - pw * .5, py + ph + H * .045, pw, small ? 4 : 8, 2, '#6c7986');
    /* 비스듬히 놓인 레이저 */
    at(g, cx - pw * 1.5, top + H * .93, -.36, small ? .62 : 1.3, () => { pen.area(g, [[84, -3], [84, 3], [small ? 118 : 118, 8], [small ? 118 : 118, -8]], css(RED, .3)); laser(g, 0, 0, 1); });
    if (!small) pen.text(g, '레이저', cx - pw * 1.5 - 14, top + H * .91, 15, {al: 'right', halo: 0, c: '#5a4326'}); pen.chip(g, ui.cover ? (small ? '절반 가림' : '절반을 가렸어요') : small ? '슬릿 판' : '슬릿을 새긴 판', cx + pw * .5 + (small ? 14 : 40), py + ph * .5, px, {al: 'left', c: SLIT, W: w});
    if (ui.q) pen.text(g, '?', x0 + W * .5, y1 + wh * .5, small ? 34 : 64, {halo: 0, c: '#fff', w: 600});
  };
  /* 한 파장씩 더 온 빛들: 모두 같은 쪽 */
  const same = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, top, W, H} = frame(w, h, m), n = small ? 4 : 5, hh = H * .68, R = hh / n / 2 * .8, xe = x1 - R * 2 - (small ? 14 : 30), base = 3, lam = (xe - x0 - (small ? 62 : 118)) / (base + n - 1), xs = i => xe - (base + (n - 1 - i) + 0) * lam, T = still ? 0 : m.t * .45, am = min(hh / n * .3, small ? 8 : 15), px = small ? 13 : 16;
    card(g, x0, top, W, hh, small ? 7 : 12);
    for (let i = 0; i < n; i++) {
      const y = top + hh * (i + .5) / n, k = n - 1 - i, a = xs(i), c = TINT(i, n), wv = (b0, b1, col, wd) => { const N = 90, p = []; for (let j = 0; j <= N; j++) { const x = mix(b0, b1, j / N); p.push([x, y - am * cos(TAU * ((x - xe) / lam - T))]); } pen.line(g, p, col, wd); };
      if (k) pen.box(g, a, y - am * 1.35, k * lam, am * 2.7, 4, 'rgba(224,162,28,.2)');
      wv(a, xe, c, small ? 2.2 : 3.8); pen.box(g, a - (small ? 5 : 9), y - am * 1.5, small ? 5 : 9, am * 3, 1, '#2f3a45'); pen.box(g, a - (small ? 5 : 9), y - am * .6, small ? 5 : 9, am * 1.2, 1, css(RED));
      pen.text(g, k ? (small ? `+${k}파장` : `${k}파장 더`) : (small ? '첫째' : '첫째 슬릿'), a - (small ? 9 : 18), y, px, {al: 'right', halo: 0, c: k ? '#8a5a00' : C.ink, w: 600});
      const dx = xe + R + (small ? 9 : 20), q = PI / 2 + T * TAU; pen.dot(g, dx, y, R, '#f1f6fa'); g.beginPath(); g.arc(dx, y, R, 0, 7); g.strokeStyle = '#c4d0da'; g.lineWidth = 1.4; g.setLineDash([]); g.stroke(); pen.arrow(g, dx - cos(q) * R * .8, y + sin(q) * R * .8, ...P(q, R * .8, dx, y), c, small ? 3 : 5);
    }
    /* 이어 붙이기 */
    const y0 = top + hh + (small ? 6 : 14), h2 = H - hh - (small ? 6 : 14), l = (W - (small ? 92 : 210)) / n, ax = x0 + (small ? 12 : 26), ay = y0 + h2 / 2; card(g, x0, y0, W, h2, small ? 7 : 12);
    for (let i = 0; i < n; i++) pen.arrow(g, ax + l * i, ay - (small ? 7 : 12), ax + l * (i + 1), ay - (small ? 7 : 12), TINT(i, n), small ? 4 : 7);
    pen.arrow(g, ax, ay + (small ? 9 : 16), ax + l * n, ay + (small ? 9 : 16), SUM, small ? 5 : 9); pen.text(g, small ? `합 ${n}배` : `합치면 ${n}배`, x1 - (small ? 8 : 22), ay, small ? 15 : 21, {al: 'right', halo: 0, w: 600, c: SUMT});
  };
  /* 이웃끼리 조금씩 돌아간 화살표 사슬 셋 */
  const curl = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, top, W, H} = frame(w, h, m), gap = small ? 5 : 14, cw = (W - gap * 2) / 3, f = s.f, px = small ? 13 : 17;
    [2, 5, 10].forEach((N, i) => {
      const x = x0 + i * (cw + gap), L = cw * .8 / N, p = M.chain(N, f), xs = p.map(q => q[0]), ys = p.map(q => q[1]), ox = x + cw / 2 - (min(...xs) + max(...xs)) / 2 * L, oy = top + H * .47 + (min(...ys) + max(...ys)) / 2 * L, X = q => [ox + q[0] * L, oy - q[1] * L], r = M.sum(N, f);
      card(g, x, top, cw, H, small ? 7 : 12); pen.text(g, `슬릿 ${N}개`, x + cw / 2, top + (small ? 15 : 28), px, {halo: 0, w: 600, c: SLIT});
      if (f > 2) for (let j = 0; j < N; j++) pen.arrow(g, ...X(p[j]), ...X(p[j + 1]), TINT(j, N), small ? 3 : 6); else for (let j = 0; j < N; j++) pen.arrow(g, ox + j * L, oy - (small ? 7 : 13), ox + (j + 1) * L, oy - (small ? 7 : 13), TINT(j, N), small ? 3 : 6);
      if (r > .05) { const d = f > 2 ? 0 : small ? 6 : 12; pen.arrow(g, X(p[0])[0], X(p[0])[1] + d, X(p[N])[0], X(p[N])[1] + d, SUM, small ? 4.4 : 9); } else pen.dot(g, ...X(p[0]), small ? 5 : 9, SUM);
      const k = r / N; pen.text(g, `합 ${trim(r, 1)}`, x + cw / 2, top + H - (small ? 42 : 86), small ? 16 : 24, {halo: 0, w: 600, c: SUMT}); pen.box(g, x + cw * .14, top + H - (small ? 29 : 60), cw * .72, small ? 20 : 38, 4, glow(k * k));
    });
  };
  /* 슬릿 수마다의 무늬를 쌓기 */
  const thin = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), L = [2, 3, 5, 10, 20], n = 5, l = small ? 40 : 84, rh = H / n, span = 1.2, X = u => x0 + l + (W - l - 4) * (u + span) / 2 / span, k = still ? 5 : m.t * 1.4;
    L.forEach((N, i) => {
      if (k < i * .8) return;
      const y = top + i * rh, sh = rh - (small ? 7 : 16), a = X(-1 / N), b = X(1 / N); pen.text(g, `${N}개`, x0 + l - (small ? 10 : 20), y + sh / 2, small ? 14 : 20, {al: 'right', halo: 0, w: 600, c: SLIT}); wall(g, x0 + l, y, W - l - 4, sh, N, {span});
      pen.span(g, X(0), y + sh / 2, b, y + sh / 2, '#fff', small ? 1.6 : 2.6, small ? 4 : 7); const t = `${trim(360 / N)}°`; pen.text(g, t, b + (small ? 7 : 12), y + sh / 2, small ? 13 : 17, {al: 'left', halo: 0, c: '#fff', w: 600});
    });
  };
  /* 폭과 높이와 넓이 */
  const heap = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), L = [2, 4, 8], gap = small ? 5 : 14, cw = (W - gap * 2) / 3, px = small ? 13 : 16, foot = small ? 42 : 86, hh = H - foot - (small ? 24 : 44), rnd = i => (sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1;
    L.forEach((N, i) => {
      const x = x0 + i * (cw + gap), k = still ? 1 : ease((m.t - .3 - i * .7) / 1), bw = cw * .86, yb = top + H - foot, Y = v => yb - hh * v / 64 * k, cx = x + cw / 2, p = Array.from({length: 121}, (_, j) => { const u = (j / 120 - .5); return [cx + u * bw, Y(M.bright(N, 360 * u))]; });
      card(g, x, top, cw, H, small ? 7 : 12); pen.area(g, [[cx - bw / 2, yb], ...p, [cx + bw / 2, yb]], css(RED, .2));
      for (let j = 0, c = 0; c < N * (small ? 14 : 26) * k && j < 9000; j++) { const u = rnd(j + 1) - .5, v = rnd(j * 1.7 + 5) * N * N; if (v < M.bright(N, 360 * u)) { c++; pen.dot(g, cx + u * bw, Y(v), small ? 1 : 1.7, css(RED)); } }
      pen.line(g, p, css(RED.map(v => v * .85)), small ? 1.8 : 3); pen.line(g, [[cx - bw / 2, yb], [cx + bw / 2, yb]], '#8b97a2', 1.4);
      pen.text(g, `슬릿 ${N}개`, cx - (i === 2 ? cw * .2 : 0), top + (small ? 13 : 26), px, {halo: 3, w: 600, c: SLIT}); pen.text(g, `높이 ${N * N}배`, cx, yb + (small ? 13 : 26), small ? 14 : 19, {halo: 0, w: 600, c: SUMT}); pen.text(g, `폭 1/${N}`, cx, yb + (small ? 30 : 56), small ? 13 : 17, {halo: 0, c: WIDE, w: 600});
    });
  };
  /* 바꿔 보기: 무늬와 곡선 위에서 자리를 끌고, 아래에서는 사슬이 말린다 */
  const lgeo = m => { const {x0, x1, top, W, H} = frame(m.w, m.h, m), {small} = m, l = small ? 8 : 18; return {x0, x1, top, W, H, l, X: f => x0 + l + (W - 2 * l) * (f + 90) / 540, fh: H * (small ? .17 : .16), ch: H * (small ? .24 : .25)}; };
  const lab = (g, w, h, m) => {
    const {small, s, ui, fs} = m, G = lgeo(m), {x0, x1, top, W, H, l, X, fh, ch} = G, N = Ns(s), hide = ui.hide, px = small ? 13 : 15, y1 = top + fh + (small ? 5 : 10), ph = ch + (small ? 5 : 10), Y = k => y1 + ph - (small ? 16 : 24) - (ph - (small ? 21 : 36)) * k;
    film(g, x0 + l, top + 3, W - 2 * l, fh, q => hide ? 0 : M.bright(N, -90 + 540 * q) / N ** 2, {sub: N > 20 ? 5 : N > 9 ? 2 : 1});
    card(g, x0, y1, W, ph, small ? 6 : 10); const n = small ? 400 : 900; if (!hide) pen.line(g, Array.from({length: n + 1}, (_, i) => { const f = -90 + 540 * i / n; return [X(f), Y(M.bright(N, f) / N ** 2)]; }), SUM, small ? 1.6 : 2.6); pen.line(g, [[X(-90), Y(0)], [X(450), Y(0)]], '#8b97a2', 1.3);
    if (hide) pen.text(g, '?', x0 + W * .55, y1 + ph / 2, small ? 26 : 44, {halo: 0, c: '#8fa5bb', w: 600});
    for (const [f, t] of [[0, '밝은 줄 0°'], [180, '180°'], [360, small ? '다음 줄' : '다음 줄 360°']]) pen.text(g, t, X(f), Y(0) + (small ? 8 : 13), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(s.f), top + 2], [X(s.f), Y(0)]], ANG, small ? 1.6 : 2.4); if (!hide) pen.dot(g, X(s.f), Y(Io(s) / N ** 2), small ? 4 : 6.4, ANG);
    /* 아래: 슬릿 판과 사슬 */
    const y2 = y1 + ph + (small ? 6 : 14), hh = top + H - y2, pw = small ? 88 : 190; plate(g, x0 + (small ? 4 : 8), y2 + (small ? 2 : 4), pw, hh - (small ? 4 : 8), N, {small}); pen.chip(g, `${N}개`, x0 + (small ? 4 : 8) + pw / 2, y2 + hh / 2, fs, {c: SLIT, W: w});
    const kx = x0 + pw + (small ? 12 : 28), kw = x1 - kx, p = M.chain(N, s.f), xs = p.map(q => q[0]), ys = p.map(q => q[1]), ex = max(...xs) - min(...xs), ey = max(...ys) - min(...ys), aw = kw * (small ? .5 : .62), Lh = min(aw / N, (hh - (small ? 18 : 44)) / max(ey, .01), aw / max(ex, .01), (small ? 60 : 130)), cx = kx + (small ? 8 : 24) + aw / 2; card(g, kx, y2, kw, hh, small ? 7 : 12);
    if (hide) { pen.text(g, '?', kx + kw / 2, y2 + hh / 2, small ? 26 : 44, {halo: 0, c: '#8fa5bb', w: 600}); return; }
    /* 많이 말렸을 때는 사슬을 키워 그린다 */
    const big = min((hh - (small ? 16 : 40)) / max(ey, 1), aw / max(ex, 1), small ? 34 : 74), q = big, O = [cx - (min(...xs) + max(...xs)) / 2 * q, y2 + hh / 2 + (min(...ys) + max(...ys)) / 2 * q], Q = v => [O[0] + v[0] * q, O[1] - v[1] * q];
    if (q * 1 > (small ? 7 : 12)) for (let i = 0; i < N; i++) pen.arrow(g, ...Q(p[i]), ...Q(p[i + 1]), TINT(i, N), clamp(q * .11, 1.6, small ? 3 : 6)); else for (let i = 0; i < N; i++) pen.line(g, [Q(p[i]), Q(p[i + 1])], TINT(i, N), small ? 2.4 : 4);
    const r = Ro(s), str = ey * q < 3 ? (small ? 8 : 14) : 0; if (r * q > (small ? 6 : 10)) pen.arrow(g, Q(p[0])[0], Q(p[0])[1] + str, Q(p[N])[0], Q(p[N])[1] + str, SUM, small ? 4 : 8); else pen.dot(g, ...Q(p[0]), small ? 4.4 : 7.5, SUM);
    pen.text(g, `합 ${trim(r, 1)}`, x1 - (small ? 8 : 22), y2 + hh * .36, small ? 16 : 26, {al: 'right', halo: 3, w: 600, c: SUMT}); pen.text(g, small ? `최대 ${N}` : `가장 길 때 ${N}`, x1 - (small ? 8 : 22), y2 + hh * .66, small ? 13 : 16, {al: 'right', halo: 3, c: C.soft});
  };
  /* 슬릿 10개와 100개 */
  const twoWalls = (g, w, h, m) => {
    const {small, ui} = m, {x0, x1, top, W, H} = frame(w, h, m), hh = (H - (small ? 8 : 22)) / 2, pw = small ? 74 : 158;
    [10, 100].forEach((N, i) => {
      const y = top + i * (hh + (small ? 8 : 22)), X = x0 + pw + (small ? 12 : 26), ww = x1 - X - 4; plate(g, x0 + 2, y, pw, hh, N, {small}); pen.chip(g, `${N}개`, x0 + 2 + pw / 2, y + hh / 2, small ? 14 : 19, {c: SLIT, W: w});
      wall(g, X, y + 3, ww, hh - 6, N, {span: 1.35, dim: i ? 1 : .42}); const t = i ? (ui.ans ? '밝기 100배' : '밝기 ?배') : '밝기 1배'; pen.text(g, t, X + ww * .5 + (small ? 10 : 24), y + hh * .5, small ? 15 : 24, {al: 'left', halo: 0, c: '#fff', w: 600});
    });
  };

  /* 정거장의 작은 그래프: W 는 슬릿 수에 따라, R 과 I 는 자리에 따라 */
  const mix2 = q => { const i = min(floor(q), M.LIST.length - 2); return M.LIST[i] * (M.LIST[i + 1] / M.LIST[i]) ** (q - i); };
  const pic = (id, c) => (g, w, h, m) => {
    const {s, b} = m, W = id === 'W', hi = W ? 180 : id === 'R' ? Ns(s) : Ns(s) ** 2, fn = id === 'R' ? M.sum : M.bright, x1 = W ? M.LIST.length - 1 : 360, X = v => 7 + (w - 15) * v / x1, Y = v => h - 8 - (h - 16) * min(1, v / hi), f = v => (W ? 360 / mix2(v) : fn(Ns(s), v)), on = m.dep(id) ? c : C.mute, n = 240;
    pen.line(g, [[X(0), 5], [X(0), h - 8], [X(x1), h - 8]], C.line, 1.6); pen.line(g, Array.from({length: n + 1}, (_, i) => [X(x1 * i / n), Y(f(x1 * i / n))]), on, 2.6);
    const v = W ? s.q : s.f; if (W && !m.ui.nt && abs(b.q - s.q) > .01) { pen.dot(g, X(b.q), Y(f(b.q)), 4.6, '#7c8893'); pen.dot(g, X(b.q), Y(f(b.q)), 3, '#fff'); } pen.dot(g, X(v), Y(f(v)), 7, '#fff'); pen.dot(g, X(v), Y(f(v)), 5.2, on);
  };

  const many = {
    k: '슬릿 수', nick: '슬릿 늘리기', s: {q: 0, f: 0}, b: {q: 0, f: 0}, act: 'q', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      q: {i: 1, at: [0, 0], n: '슬릿의 수', u: '개', min: 0, max: M.LIST.length - 1, step: 1, x0: 0, c: SLIT, fmt: v => num(M.slits(v)), tag: (s, b) => (Ns(s) === Ns(b) ? '' : `${trim(Ns(s) / Ns(b), 1)}배`)},
      f: {i: 1, at: [0, 1], n: '이웃 빛이 어긋난 각', u: '°', min: 0, max: 360, step: 1, x0: 0, c: ANG},
      W: {at: [1, 0], n: '첫 어둠까지', u: '°', d: 1, fmt: v => trim(v), c: WIDE, f: s => M.dark(Ns(s)), e: s => `360° ÷ ${tint(SLIT, num(Ns(s)))}`, pic: pic('W', WIDE)},
      R: {at: [1, 1], n: '합친 화살표', u: '', d: 1, fmt: v => trim(v), c: C.plum, f: Ro, pic: pic('R', C.plum), e: s => `길이 1짜리 ${tint(SLIT, num(Ns(s)) + '개')}의 합`},
      I: {at: [2, 1], n: '그 자리의 밝기', u: '배', d: 1, fmt: v => (v < 9.95 ? trim(v) : num(round(v))), c: SUM, t: SUMT, f: Io, pic: pic('I', SUM), e: s => `${tint(C.plum, trim(Ro(s), 1))} × ${tint(C.plum, trim(Ro(s), 1))}`},
    },
    l: [['q', 'W', '많을수록 가늘어요'], ['q', 'R'], ['f', 'R', '돌려서 이어요'], ['R', 'I', '두 번 곱해요']],
    steps: [
      {
        k: '예상', h: '슬릿을 2개에서 20개로 늘리면<br>무늬는 어떻게 될까요?', p: '레이저 앞에 가는 틈 두 개를 놓으면 벽에 줄무늬가 생겨요. 같은 간격으로 틈을 20개까지 늘려 볼게요.',
        show: [], fix: 1, ui: {bench: 1, N: 2}, ask: ['줄이 더 촘촘해진다', '줄이 가늘고 밝아진다', '줄이 넓게 번진다'],
        a: {h: '줄의 자리는 그대로이고<br>가늘고 밝아졌어요', s: {q: 8, f: 0}, ui: {bench: 1, N: 20, was: 2, nt: 1}, p: ['줄 사이는 그대로예요. 줄과 줄 사이가 넓게 깜깜해지고 줄만 가늘게 남았어요.', '맞아요. 줄과 줄 사이는 넓게 깜깜해지고 밝은 줄만 가늘게 남았어요.', '거꾸로예요. 줄과 줄 사이가 넓게 깜깜해지고 줄은 가늘어졌어요.']},
        go: '왜 가늘어질까요?',
      },
      {
        k: '같은 자리', h: '한 파장씩 어긋나면<br>몇 개를 더해도 모두 맞아요', p: '밝은 줄에서는 이웃한 슬릿의 빛이 꼭 한 파장씩 더 와요. 두 파장, 세 파장 더 와도 물결은 딱 맞아요. 그래서 슬릿을 늘려도 밝은 줄의 자리는 바뀌지 않아요.',
        s: {q: 3, f: 360}, b: {q: 3, f: 360}, show: ['R'], lit: ['q', 'f', 'R'], fix: 1, ui: {same: 1},
      },
      {
        k: '말리기', h: '조금만 비켜나도<br>긴 사슬은 돌돌 말려요', p: '이웃끼리 겨우 36°씩 어긋난 자리예요. 화살표가 둘이면 거의 곧지만, 열 개면 36° × 10 = 360°로 한 바퀴 말려서 합이 0이에요. 세 사슬은 폈을 때 길이가 같게 그렸어요.',
        s: {q: 6, f: 36}, b: {q: 6, f: 36}, show: ['R'], lit: ['q', 'f', 'R'], fix: 1, ui: {curl: 1, turn: 1, nt: 1},
      },
      {
        k: '가늘게', h: '슬릿이 많을수록<br>더 빨리 깜깜해져요', p: '사슬이 한 바퀴 말리는 곳이 첫 어둠이에요. 슬릿이 10개면 36°, 20개면 18°만 비켜나도 깜깜해요. 그래서 줄의 폭은 슬릿 수에 반비례해요. 슬릿을 아주 많이 새긴 판을 <b>회절격자</b>라고 해요.',
        s: {q: 8, f: 0}, b: {q: 6, f: 0}, show: ['W'], lit: ['q', 'W'], fix: 1, ui: {thin: 1},
      },
      {
        k: '밝기', h: '폭은 좁아지고<br>높이는 훌쩍 자라요', p: '슬릿이 2배면 지나온 빛도 2배예요. 그 빛이 절반 폭으로 모이니 높이는 2 × 2 = 4배가 돼요. 빛이 생겨난 것이 아니라 좁은 곳에 모인 거예요.',
        s: {q: 5, f: 0}, b: {q: 2, f: 0}, fix: 1, ui: {heap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (Ro(s) < .01 * Ns(s) + .02 ? `${num(Ns(s))}개가 돌돌 말려서<br>깜깜한 자리예요` : `슬릿 ${num(Ns(s))}개, ${num(s.f)}° 자리는<br>한가운데의 ${trim(100 * Io(s) / Ns(s) ** 2, 1)}% 밝기예요`), p: '초록 선을 좌우로 끌고 슬릿의 수를 바꿔 보세요. 사슬이 어떻게 말리는지 보면 밝기를 알 수 있어요. <b>첫 어둠 = 360° ÷ 슬릿의 수</b>',
        s: {q: 4, f: 24}, b: {q: 0, f: 24}, ui: {lab: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '슬릿이 10배로 늘면<br>밝은 줄은 몇 배 밝아질까요?', p: '슬릿을 10개에서 100개로 늘렸어요. 줄의 한가운데에서 견주어 보세요. 화살표가 모두 같은 쪽을 보는 자리예요.',
            s: {q: 6, f: 0}, b: {q: 6, f: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {ans: 1}, ask: ['10배', '100배', '1000배'], ok: 1,
            yes: '맞았어요. 100배예요', yp: '합친 화살표가 10에서 100으로 10배 길어져요. 밝기는 두 번 곱하니 10 × 10 = 100배예요. 지나온 빛은 10배이고, 줄의 폭은 10분의 1이 됐어요.',
            why: ['지나온 빛의 양은 10배예요. 그 빛이 더 좁은 줄로 모이면 어떨까요?', '', '한 번 더 곱했어요. 화살표는 10배 길어지고, 밝기는 그것을 두 번 곱해요.'],
          },
          {
            h: '36° 자리가 처음으로<br>깜깜해지게 만들어 보세요', p: '한가운데에서 36°까지는 빛이 있다가 그 자리에서 처음 깜깜해져야 해요. 슬릿을 몇 개로 할까요?',
            s: {q: 1, f: 36}, b: {q: 1, f: 36}, show: [], fix: ['f'], ui: {lab: 1, hide: 1}, btn: '빛 비추기', after: {hide: 0}, ok: m => Ns(m.s) === 10,
            yes: '맞았어요. 10개예요', yp: '36°씩 돌려 10개를 이으면 36° × 10 = 360°, 한 바퀴예요. 끝이 처음으로 돌아와 합이 0이에요.',
            no: m => (Ns(m.s) < 10 ? `${Ns(m.s)}개를 이으면 ${36 * Ns(m.s)}°만 돌아요. 아직 빛이 남아 있어요.` : `${Ns(m.s)}개면 ${trim(M.dark(Ns(m.s)))}°에서 벌써 깜깜해져요. 줄이 너무 가늘어요.`),
          },
          {
            h: '격자의 절반을 가리면<br>벽의 무늬는 어떻게 될까요?', p: '슬릿 20개 가운데 오른쪽 10개를 두꺼운 종이로 가렸어요.',
            s: {q: 8, f: 0}, b: {q: 8, f: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {bench: 1, N: 20, cover: 1, q: 1}, after: {q: 0, was: 20, N: 10, half: 1}, ask: ['오른쪽 줄무늬가 사라진다', '줄이 굵고 어두워진다', '줄 사이가 넓어진다'], ok: 1,
            yes: '맞았어요. 굵고 어두워져요', yp: '남은 슬릿은 10개예요. 줄 사이 간격은 그대로라 자리는 같지만, 폭은 2배로 굵어지고 한가운데 밝기는 4분의 1이 돼요. 모든 줄은 모든 슬릿이 함께 만들어요.',
            why: ['슬릿 하나의 빛이 벽 전체로 퍼져요. 줄마다 모든 슬릿의 빛이 모여 있어요.', '', '슬릿 사이의 간격은 그대로예요. 밝은 줄의 자리는 무엇으로 정해졌나요?'],
          },
        ],
      },
    ],
    enter(m, st) { if (st.ui && st.ui.turn && still) m.s.f = 36; },
    tick(m) { if (m.ui.turn && !still) { m.tw = null; m.s.q = 6; const t = m.t % 7.5; m.s.f = round(36 * ease((t - .7) / 2.8)); m.dirty = true; } },
    knobs(m) { if (!m.ui.k) return []; const G = lgeo(m); return [{id: 'f', x: G.X(m.s.f), y: G.top + G.fh + (m.small ? 3 : 8), r: 34}]; },
    pull(m, id, x) { const G = lgeo(m); m.set({f: clamp(round((x - G.x0 - G.l) / (G.W - 2 * G.l) * 540 - 90), 0, 360)}, 'f'); },
    draw(g, w, h, m) {
      const {ui, small} = m; room(g, w, h, m);
      if (ui.bench) return bench(g, w, h, m); if (ui.same) return same(g, w, h, m); if (ui.curl) return curl(g, w, h, m); if (ui.thin) return thin(g, w, h, m); if (ui.heap) return heap(g, w, h, m); if (ui.two) return twoWalls(g, w, h, m);
      lab(g, w, h, m); for (const k of many.knobs(m)) pen.knob(g, k.x, k.y, ANG, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ══ 2. 빛 나누기 ══ */
  const RULE = '#46596a', GAP = '#2b7f86', TURN = C.plum;
  const Dg = s => M.gap(s.n), An = s => M.angle(s.n, s.lam);
  const TOP = 65;                                                          // 둥근 스크린이 닿는 각
  const ageo = m => { const {x0, x1, top, W, H} = frame(m.w, m.h, m), {small} = m, gx = x0 + W * (small ? .36 : .37), gy = top + H * .9, bw = small ? 13 : 24, R = min((H * .9 - (small ? 4 : 10)) / sin(TOP * RAD) - bw - (small ? 20 : 34), W * .5); return {x0, x1, top, W, H, R, gx, gy, bw, ix: x0 + (small ? 6 : 14), iy: top + (small ? 6 : 14), iw: W * (small ? .3 : .27), ih: H * (small ? .4 : .42), z: small ? 13 : 27}; };
  /* 전구와 렌즈통 */
  const lamp = (g, x, y, z, c, on = 1) => {
    if (on) { const s = g.createRadialGradient(x, y, 2, x, y, 46 * z); s.addColorStop(0, css(c, .55)); s.addColorStop(1, css(c, 0)); pen.dot(g, x, y, 46 * z, s); }
    pen.box(g, x - 40 * z, y - 22 * z, 74 * z, 44 * z, 8 * z, '#4a5763'); pen.box(g, x - 40 * z, y - 22 * z, 74 * z, 14 * z, 8 * z, '#66747f'); pen.dot(g, x - 6 * z, y, 14 * z, '#fff'); pen.dot(g, x - 6 * z, y, 11 * z, css(c, .8)); pen.box(g, x + 34 * z, y - 15 * z, 20 * z, 30 * z, 3 * z, '#7b8894'); pen.box(g, x + 52 * z, y - 18 * z, 7 * z, 36 * z, 2 * z, '#a9b4be');
  };
  /* 위에서 본 격자와 둥근 스크린 */
  const arc = (g, w, h, m, o = {}) => {
    const {small, s, ui, fs} = m, G = ageo(m), {x0, x1, top, W, H, R, gx, gy, bw} = G, n = s.n, px = small ? 13 : 15; card(g, x0, top, W, H, small ? 7 : 12, '#eef3f7');
    const pt = (a, r = R) => P(a * RAD, r, gx, gy), band = (a, b, c) => { const k = max(2, round((b - a) / 3)), p = []; for (let i = 0; i <= k; i++) p.push(pt(mix(a, b, i / k), R + bw)); for (let i = k; i >= 0; i--) p.push(pt(mix(a, b, i / k), R)); pen.area(g, p, c); };
    const white = [255, 252, 240], c = hue(s.lam), src = o.white ? white : c;
    /* 스크린 */
    band(-3, TOP, '#1b242d'); for (let a = 0; a <= TOP; a += 5) pen.line(g, [pt(a, R + bw + 2), pt(a, R + bw + (a % 15 ? (small ? 4 : 7) : small ? 7 : 12))], '#8b97a2', a % 15 ? 1 : 1.6); for (let a = 0; a < TOP; a += 15) pen.text(g, `${a}°`, ...pt(a, R + bw + (small ? 18 : 28)), 13, {halo: 3, c: C.soft});
    /* 들어오는 빛 */
    const z = small ? .5 : 1; pen.box(g, x0 + 48 * z, gy - 9 * z, gx - x0 - 48 * z, 18 * z, 0, css(src === white ? [255, 226, 130] : src, .5)); pen.area(g, [[gx, gy - 8 * z], [gx, gy + 8 * z], pt(-1, R), pt(1, R)], css(src === white ? [255, 226, 130] : src, .4)); band(-1.2, 1.2, src === white ? '#fffbe8' : glow(1, src));
    if (!o.q) {
      if (o.white) for (let l = 400; l < 700; l += 6) { const a = M.angle(n, l), b = M.angle(n, l + 6.6); if (!(b > 0)) break; pen.area(g, [[gx, gy], pt(a), pt(b)], css(hue(l), .33)); band(a, b, glow(.95, hue(l))); }
      else { const a = An(s); if (a > 0) { pen.area(g, [[gx, gy - 4 * z], [gx, gy + 4 * z], pt(a - .9), pt(a + .9)], css(c, .5)); band(a - 1.1, a + 1.1, glow(1, c)); } }
    } else if (!o.goal) pen.text(g, '?', ...pt(38, R * .72), small ? 30 : 56, {halo: 0, c: '#8fa5bb', w: 600});
    /* 격자 */
    pen.box(g, gx - 5 * z, gy - 40 * z, 10 * z, 74 * z, 2, '#dfe8f0'); g.strokeStyle = '#7b8894'; g.lineWidth = 1.4; g.setLineDash([]); g.strokeRect(gx - 5 * z, gy - 40 * z, 10 * z, 74 * z); const st = clamp(3 * 600 / n, 1.6, 9) * (small ? .8 : 1); for (let y = gy - 38 * z; y < gy + 32 * z; y += st) pen.line(g, [[gx - 4 * z, y], [gx + 4 * z, y]], '#46596a', 1);
    lamp(g, x0 + 46 * z, gy, z * .84, src === white ? [255, 214, 110] : c); if (!small) pen.text(g, '격자', gx - 14, gy - 52, 15, {al: 'right', halo: 0, c: C.soft});
    if (o.ang) { const a = An(s), r = R * .5; if (a > 0) { pen.area(g, [[gx, gy], ...Array.from({length: 25}, (_, i) => pt(a * i / 24, r))], 'rgba(160,58,148,.13)'); pen.line(g, Array.from({length: 25}, (_, i) => pt(a * i / 24, r)), TURN, small ? 2 : 3); pen.line(g, [[gx, gy], pt(0, R)], '#8b97a2', 1.2, [4, 4]); if (!o.hideT) pen.chip(g, `${trim(a, 1)}°`, ...pt(min(a / 2 + (small ? 7 : 4), a * .5 + 6), r + (small ? 26 : 44)), fs, {c: TURN, W: w}); } }
    if (o.goal) { const a = o.goal; pen.line(g, [pt(a, R - (small ? 8 : 14)), pt(a, R + bw + (small ? 8 : 14))], C.red, small ? 2.4 : 4); pen.chip(g, `${a}°에 맞추기`, ...pt(a + (small ? 9 : 7), R * (small ? .66 : .78)), px, {c: C.red, W: w}); }
    return G;
  };
  /* 1 mm 안의 줄을 크게 */
  const ruled = (g, m, G) => {
    const {small, s, ui, fs} = m, {ix, iy, iw, ih, z} = G, d = Dg(s) * z, cx = ix + iw / 2; card(g, ix, iy, iw, ih, small ? 6 : 10); pen.text(g, small ? '크게 본 격자' : '크게 본 격자의 줄', cx, iy + (small ? 11 : 20), 13, {halo: 0, c: C.soft});
    const y = iy + (small ? 21 : 38), hh = ih - (small ? 54 : 94), X0 = cx - d / 2; clip(g, ix + (small ? 5 : 12), y, iw - (small ? 10 : 24), hh, 3, () => { pen.box(g, ix, y, iw, hh, 0, '#dcebf6'); for (let k = -12; k <= 12; k++) { const x = X0 + k * d, W = min(d * .5, small ? 7 : 15); pen.box(g, x - W / 2, y, W, hh, 0, '#5c6f80'); pen.box(g, x - W / 2, y, W * .3, hh, 0, '#7f92a3'); } });
    const ys = y + hh + (small ? 7 : 14); pen.span(g, X0, ys, X0 + d, ys, GAP, small ? 2 : 3, small ? 3.5 : 6); pen.text(g, `${trim(Dg(s), 2)} μm`, cx, iy + ih - (small ? 7 : 14), small ? 13 : 16, {halo: 0, c: GAP, w: 600}); return {x: X0 + d, y: ys};
  };
  /* 작은 삼각형: d sin θ = λ */
  const tri = (g, w, h, m) => {
    const {small, s, fs} = m, {x0, x1, top, W, H} = frame(w, h, m); card(g, x0, top, W, H, small ? 7 : 12);
    const a = An(s) * RAD, D = H * .56, gx = x0 + W * (small ? .3 : .3), y1 = top + H * .28, y2 = y1 + D, L = D * sin(a), c = hue(s.lam), cc = deep(s.lam), T = still ? 0 : m.t * .5, far = W * .75, px = small ? 13 : 17;
    clip(g, x0, top, W, H, small ? 7 : 12, () => {
      for (let k = 0; k < 9; k++) { const x = gx - (k + (still ? .5 : T % 1)) * L; if (x > x0) pen.line(g, [[x, top + H * .1], [x, top + H * .97]], css(c, .4), small ? 1.4 : 2.4); }
      for (const [y, q] of [[y1, 0], [y2, 1]]) { const e = [gx + far * cos(a), y - far * sin(a)]; pen.line(g, [[gx, y], e], css(c, .28), small ? 9 : 20); const n = 160, am = small ? 5 : 10, p = []; for (let i = 0; i <= n; i++) { const r = far * i / n, v = am * sin(TAU * ((r - q * L) / L - T)); p.push([gx + r * cos(a) - v * sin(a), y - r * sin(a) - v * cos(a)]); } pen.line(g, p, cc, small ? 1.8 : 3); }
      for (let y = y1 - D; y < top + H + D; y += D) { pen.box(g, gx - (small ? 4 : 7), y + D * .12, small ? 8 : 14, D * .76, 2, '#5c6f80'); }
    });
    /* 삼각형 */
    const S1 = [gx, y1], S2 = [gx, y2], F = [gx + L * cos(a), y2 - L * sin(a)]; pen.area(g, [S1, S2, F], 'rgba(224,162,28,.24)'); pen.line(g, [S1, F], '#8a5a00', small ? 1.6 : 2.4, [5, 4]); pen.line(g, [S2, F], '#e0a21c', small ? 4 : 8);
    pen.text(g, small ? '한 파장' : '꼭 한 파장', F[0] + (small ? 10 : 20), F[1] + (small ? 10 : 20), fs, {al: 'left', halo: 4, c: '#8a5a00', w: 600});
    const X = gx - (small ? 13 : 26); pen.span(g, X, y1, X, y2, GAP, small ? 2 : 3, small ? 4 : 7); pen.chip(g, small ? 'd' : '간격 d = 1.67 μm', X - (small ? 7 : 12), (y1 + y2) / 2, fs, {al: 'right', c: GAP, W: w});
    const r = D * .42, p = Array.from({length: 17}, (_, i) => P(-PI / 2 + a * i / 16, r, ...S1)); pen.line(g, p, TURN, small ? 2 : 3); pen.text(g, 'θ', ...P(-PI / 2 + a / 2, r + (small ? 10 : 18), ...S1), fs, {halo: 3, c: TURN, w: 600});
    const q = far * .5; pen.line(g, [[gx, y1], [gx + q, y1]], '#8b97a2', 1.3, [4, 4]); pen.line(g, Array.from({length: 17}, (_, i) => P(a * i / 16, q * .86, ...S1)), TURN, small ? 2 : 3); pen.text(g, `θ = ${trim(An(s), 1)}°`, gx + q * .86 + (small ? 6 : 12), y1 - q * .86 * sin(a / 2) + (small ? 3 : 4), fs, {al: 'left', halo: 4, c: TURN, w: 600});
    pen.chip(g, small ? 'd × sin θ = λ' : '간격 × sin θ = 파장', x1 - (small ? 8 : 20), top + H - (small ? 16 : 30), small ? 14 : 20, {al: 'right', c: C.ink, W: w});
  };
  /* 등불마다의 빛띠 */
  const lamps = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), rows = [['햇빛', M.sun, [255, 214, 110]], ['나트륨등', M.sodium, hue(589)], ['수소등', M.hydrogen, [214, 110, 170]], ['흰 LED', M.led, [225, 236, 255]]], bot = small ? 20 : 30, rh = (H - bot) / 4, l = small ? 92 : 168, X = x0 + l, ww = x1 - X - (small ? 4 : 6), at0 = m2 => X + ww * (m2 - 390) / 320;
    rows.forEach(([n, f, c], i) => {
      const y = top + i * rh, sh = rh - (small ? 8 : 18), cy = y + sh / 2, z = small ? .42 : .74, bx = x0 + (small ? 17 : 38), k = still ? 1 : ease(m.t * 1.6 - i * .5); card(g, x0, y, l - (small ? 6 : 12), sh, small ? 6 : 10);
      if (i === 0) { for (let j = 0; j < 8; j++) pen.line(g, [P(j * PI / 4 + (still ? 0 : m.t * .1), 21 * z, bx, cy), P(j * PI / 4 + (still ? 0 : m.t * .1), 30 * z, bx, cy)], '#f0b32e', small ? 1.6 : 3); pen.ball(g, bx, cy, 16 * z, '#f7c244'); }
      else if (i === 3) { pen.dot(g, bx, cy, 28 * z, 'rgba(190,215,255,.45)'); pen.box(g, bx - 15 * z, cy - 15 * z, 30 * z, 30 * z, 4 * z, '#dfe6ec'); pen.dot(g, bx, cy, 10 * z, '#ffe9a0'); pen.dot(g, bx, cy, 5 * z, '#fff'); }
      else { pen.dot(g, bx, cy, 32 * z, css(c, .25)); pen.box(g, bx - 8 * z, cy - 26 * z, 16 * z, 52 * z, 8 * z, css(c, .95)); pen.box(g, bx - 3 * z, cy - 22 * z, 6 * z, 44 * z, 3 * z, 'rgba(255,255,255,.75)'); pen.box(g, bx - 9 * z, cy - 32 * z, 18 * z, 9 * z, 2, '#6c7986'); pen.box(g, bx - 9 * z, cy + 23 * z, 18 * z, 9 * z, 2, '#6c7986'); }
      pen.text(g, n, bx + (small ? 13 : 34), cy, small ? 13 : 18, {al: 'left', halo: 0, w: 600}); film(g, X, y + 3, ww, sh - 6, q => { const v = 390 + 320 * q; return v < 398 || v > 702 ? 0 : f(v) * k; }, {tone: q => hue(clamp(390 + 320 * q, 400, 700)), sub: 3});
    });
    for (const v of [400, 500, 600, 700]) { pen.line(g, [[at0(v), top + 4 * rh - (small ? 6 : 13)], [at0(v), top + 4 * rh - (small ? 1 : 5)]], '#8b97a2', 1.4); pen.text(g, `${v}${small ? '' : ' nm'}`, clamp(at0(v), 0, x1 - 14), top + H - (small ? 10 : 13), small ? 13 : 15, {halo: 0, c: C.soft}); }
  };
  /* 나트륨의 두 줄 */
  const sodium = (g, w, h, m) => {
    const {small} = m, {x0, x1, top, W, H} = frame(w, h, m), rows = [300, 1000, 3000], rh = H / 3, l = small ? 96 : 210, X0 = x0 + l, ww = x1 - X0 - 4, V = x => 588.1 + 2.4 * x, X = v => X0 + ww * (v - 588.1) / 2.4, c = hue(589), px = small ? 13 : 16;
    rows.forEach((N, i) => {
      if (!still && m.t < i * 1.5 - .2) return;
      const y = top + i * rh, sh = rh - (small ? 6 : 14), fw = [26, 48, 84][i] * (small ? 1 : 2.1); let mx = 0; for (let k = 0; k <= 240; k++) mx = max(mx, M.pair(V(k / 240), N)); card(g, x0, y, l - (small ? 7 : 16), sh, small ? 6 : 10);
      /* 비춘 폭 */
      const gx = x0 + (l - (small ? 7 : 16)) / 2, gw = small ? 80 : 172, gy = y + sh * .28, gh = sh * .3; pen.box(g, gx - gw / 2, gy, gw, gh, 3, '#dfe8f0'); for (let q = 2; q < gw; q += small ? 3 : 4) pen.line(g, [[gx - gw / 2 + q, gy + 2], [gx - gw / 2 + q, gy + gh - 2]], 'rgba(70,89,106,.55)', 1); pen.box(g, gx - fw / 2, gy - (small ? 3 : 5), fw, gh + (small ? 6 : 10), 4, css(c, .72));
      pen.text(g, `${num(N)}줄`, gx, y + sh * .79, small ? 14 : 20, {halo: 0, w: 600, c: RULE}); if (!small || !i) pen.text(g, small ? '비춘 폭' : '빛을 비춘 줄의 수', gx, y + sh * .13, 13, {halo: 0, c: C.soft});
      film(g, X0, y + 3, ww, sh - 6, q => M.pair(V(q), N) / mx, {tone: () => c}); const n = small ? 160 : 320; pen.line(g, Array.from({length: n + 1}, (_, j) => [X0 + ww * j / n, y + sh - 7 - (sh - 16) * M.pair(V(j / n), N) / mx]), 'rgba(255,255,255,.92)', small ? 1.5 : 2.6);
      pen.text(g, ['하나로 보여요', small ? '겨우 둘' : '겨우 둘로 갈라져요', small ? '또렷이 둘' : '또렷하게 둘이에요'][i], X0 + (small ? 7 : 16), small && !i ? y + sh - 13 : y + (small ? 15 : 26), px, {al: 'left', halo: 0, c: '#fff', w: 600});
      if (i === 2) for (const [v, t, a] of [[589, '589.0', 'right'], [589.6, '589.6', 'left']]) if (!small) pen.text(g, `${t} nm`, X(v) + (a === 'right' ? -30 : 30), y + sh * .62, 15, {al: a, halo: 0, c: '#ffe7b0'});
    });
  };
  /* 1차 · 2차 · 3차 빛띠 */
  const orders = (g, w, h, m) => {
    const {small, ui} = m, {x0, x1, top, W, H} = frame(w, h, m), l = small ? 34 : 70, X0 = x0 + l, ww = x1 - X0 - (small ? 4 : 8), X = v => X0 + ww * v / 2200, rh = H * .2, px = small ? 13 : 17, k = still ? 4 : m.t * 1.2, q2 = ui.q2;
    /* 1200~1400: 겹치는 곳 */
    if (k > 2.6 || q2) pen.box(g, X(1200), top, X(1400) - X(1200), H - (small ? 20 : 34), 4, 'rgba(224,162,28,.2)');
    for (let o = 1; o <= 3; o++) {
      const y = top + (o - 1) * rh, sh = rh - (small ? 8 : 18); pen.text(g, `${o}차`, x0 + l - (small ? 8 : 18), y + sh / 2, small ? 14 : 19, {al: 'right', halo: 0, w: 600, c: RULE}); pen.line(g, [[X0, y + sh], [x1 - 8, y + sh]], '#c4ced7', 1.4);
      const on = still || q2 ? 1 : ease(k - o + 1); for (let v = 400; v < 700; v += 3) { if ((v - 400) / 300 > on) break; g.fillStyle = q2 && !ui.ans && o === 3 ? '#c4ced7' : css(hue(v)); g.fillRect(X(o * v), y + 2, X(o * 3) - X(0) + .8, sh - 2); }
      if (!q2) pen.text(g, o === 1 ? '꺾임이 작아요' : o === 2 ? '2배로 벌어져요' : '3배로 벌어져요', o === 3 ? X(1180) - 8 : X(o * 700) + (small ? 7 : 16), y + sh / 2, small ? 13 : 16, {al: o === 3 ? 'right' : 'left', halo: 3, c: C.soft});
    }
    /* 벽에서 실제로 보이는 모습 */
    const y = top + 3 * rh + (small ? 5 : 14), sh = H - 3 * rh - (small ? 26 : 54); pen.text(g, '벽', x0 + l - (small ? 8 : 18), y + sh / 2, small ? 14 : 19, {al: 'right', halo: 0, w: 600}); pen.box(g, X0 - 3, y - 3, ww + 6, sh + 6, 7, '#8b98a4'); pen.box(g, X0, y, ww, sh, 5, '#0f151c');
    clip(g, X0, y, ww, sh, 5, () => { pen.box(g, X0, y, small ? 5 : 10, sh, 0, '#fff'); for (let i = 0; i < ww; i++) { const v = 2200 * i / ww, c = [0, 0, 0]; for (let o = 1; o <= (q2 && !ui.ans ? 2 : 3); o++) if (v / o >= 400 && v / o < 700) hue(v / o).forEach((q, j) => { c[j] += q * [1, .8, .66][o - 1]; }); if (c[0] + c[1] + c[2] > 1) { g.fillStyle = css(c.map(q => min(255, q))); g.fillRect(X0 + i, y, 1.6, sh); } } });
    for (const a of small ? [10, 20, 30, 40] : [5, 10, 15, 20, 25, 30, 35, 40]) { const v = sin(a * RAD) * M.gap(300) * 1000; if (v < 2180) { pen.line(g, [[X(v), y + sh + 4], [X(v), y + sh + (small ? 8 : 12)]], '#8b97a2', 1.4); pen.text(g, `${a}°`, X(v), top + H - (small ? 7 : 12), small ? 13 : 15, {halo: 0, c: C.soft}); } }
    if (q2) { const x = X(1200); pen.line(g, [[x, top + rh * 1 - 4], [x, y + sh]], C.ink, small ? 2 : 3); pen.chip(g, small ? '2차 600 nm' : '2차 600 nm 주황', x - (small ? 6 : 12), top + rh * 1.42, small ? 13 : 16, {al: 'right', c: deep(600), W: w}); pen.chip(g, ui.ans ? (small ? '3차 400 nm' : '3차 400 nm 보라') : '3차는?', x - (small ? 6 : 12), top + rh * 2.42, small ? 13 : 16, {al: 'right', c: ui.ans ? deep(410) : C.ink, W: w}); }
    else if (k > 2.6) pen.chip(g, '겹쳐요', (X(1200) + X(1400)) / 2, y + sh / 2, small ? 13 : 16, {c: '#8a5a00', W: w});
  };
  /* CD 에 비춘 레이저 */
  const disk = (g, w, h, m) => {
    const {small, ui, fs} = m, {x0, x1, top, W, H} = frame(w, h, m); card(g, x0, top, W, H, small ? 7 : 12, '#eef3f7');
    const cx = x0 + W * .27, cy = top + H * .5, R = min(H * .44, W * .24), c = hue(532); pen.dot(g, cx + 3, cy + 5, R, 'rgba(40,55,70,.2)'); pen.dot(g, cx, cy, R, '#cfd6dc');
    const F = [['#7d58d0', -.5], ['#2f7fe0', -.34], ['#1fae7a', -.18], ['#d9c22a', -.02], ['#e8792a', .14], ['#d63a3a', .3]], t = still ? 0 : sin(m.t * .5) * .1; for (const q of [0, PI]) for (const [col, a] of F) { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * .97, q + a + t - .7, q + a + t - .52); g.closePath(); g.fillStyle = col; g.globalAlpha = .62; g.fill(); g.globalAlpha = 1; }
    for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(cx, cy, R * (.45 + i * .078), 0, 7); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.setLineDash([]); g.stroke(); } pen.dot(g, cx, cy, R * .36, '#dfe5ea'); pen.dot(g, cx, cy, R * .22, '#f7f9fb'); pen.dot(g, cx, cy, R * .13, '#c2ccd4');
    /* 옆에서 본 홈과 되비친 빛 */
    const ax = x0 + W * (small ? .56 : .55), ay = top + H * .82, aw = x1 - ax - (small ? 8 : 22), gx = ax + aw * .36, a = M.angle(1000 / M.CD, 532) * RAD, L = H * .62; pen.box(g, ax, ay, aw, H * .07, 2, '#aab6c1'); const p = aw / (small ? 11 : 13); for (let i = 0; i < (small ? 11 : 13); i++) pen.box(g, ax + p * i + p * .22, ay - (small ? 4 : 8), p * .56, small ? 5 : 9, 1, '#7b8a98');
    const ly = top + (small ? 42 : 72); pen.line(g, [[gx, ly], [gx, ay - (small ? 5 : 9)]], css(c, .85), small ? 4 : 8); at(g, gx, ly, PI / 2, small ? .42 : .7, () => laser(g, -84, 0, 1)); const e = [gx + sin(a) * L, ay - cos(a) * L]; if (!ui.ans) pen.text(g, '?', gx + aw * .32, ay - H * .36, small ? 32 : 60, {halo: 0, c: '#8fa5bb', w: 600}); else { pen.line(g, [[gx, ay - (small ? 5 : 9)], e], css(c, .55), small ? 4 : 8); pen.arrow(g, mix(gx, e[0], .8), mix(ay, e[1], .8), ...e, deep(532), small ? 3 : 5); 
    pen.line(g, Array.from({length: 13}, (_, i) => [gx + sin(a * i / 12) * L * .62, ay - cos(a * i / 12) * L * .62]), TURN, small ? 2 : 3.4); pen.chip(g, '약 19°', gx + sin(a) * L * .62 + (small ? 12 : 26), ay - L * .5, fs, {al: 'left', c: TURN, W: w}); }
    const X = ax + p * (small ? 7.5 : 9.5); pen.span(g, X, ay + H * .07 + (small ? 6 : 11), X + p, ay + H * .07 + (small ? 6 : 11), GAP, small ? 2 : 3, small ? 3 : 6); pen.text(g, '홈 1.6 μm', X - (small ? 6 : 12), ay + H * .07 + (small ? 7 : 12), small ? 13 : 16, {al: 'right', halo: 0, w: 600, c: GAP});
  };

  const split = {
    k: '빛 나누기', nick: '빛 나누기', s: {n: 600, lam: 600}, b: {n: 600, lam: 600}, act: 'n', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      n: {i: 1, at: [0, 0], n: '1 mm에 새긴 줄', u: '줄', min: 200, max: 1200, step: 50, x0: 200, c: RULE},
      lam: {i: 1, at: [0, 1], n: '빛의 파장', u: 'nm', min: 400, max: 700, step: 10, x0: 0, c: C.orangeT, col: s => deep(s.lam), track: `linear-gradient(90deg,${[400, 450, 480, 510, 540, 570, 600, 630, 660, 700].map(l => css(hue(l))).join()})`},
      d: {at: [1, 0], n: '줄 사이 간격', u: 'μm', d: 2, fmt: v => trim(v, 2), c: GAP, f: Dg, lo: () => 0, hi: () => 5.4, e: s => `1000 μm ÷ ${tint(RULE, num(s.n))}`},
      T: {at: [2, .5], n: '꺾인 각', u: '°', d: 1, fmt: v => trim(v, 1), c: TURN, f: An, lo: () => 0, hi: () => 60, e: s => `sin θ = ${tint(deep(s.lam), trim(s.lam / 1000, 2))} ÷ ${tint(GAP, trim(Dg(s), 2))} = ${trim(M.sine(s.n, s.lam), 2)}`},
    },
    l: [['n', 'd', '1 mm를 나눠요'], ['d', 'T', '좁을수록 크게 꺾여요'], ['lam', 'T', '길수록 크게 꺾여요']],
    steps: [
      {
        k: '예상', h: '하얀빛이 격자를 지나면<br>어느 색이 가장 크게 꺾일까요?', p: '1 mm에 600줄을 새긴 격자에 하얀빛을 비춰요. 프리즘에서는 보라가 가장 크게 꺾였어요. 격자에서는 어떨까요?',
        show: [], fix: 1, ui: {arc: 1, white: 1, q: 1}, ask: ['보라', '빨강', '모두 똑같다'],
        a: {h: '빨강이 가장 크게 꺾여요.<br>프리즘과 거꾸로예요', ui: {arc: 1, white: 1, name: 1}, p: ['프리즘과 거꾸로예요. 격자에서는 파장이 긴 빨강이 가장 멀리 가요.', '맞아요. 격자에서는 파장이 긴 빨강이 가장 멀리 가요.', '색마다 달라요. 그래서 무지개가 생겨요. 파장이 긴 빨강이 가장 멀리 가요.']},
        go: '왜 빨강일까요?',
      },
      {
        k: '꺾이는 각', h: '이웃한 빛이 한 파장<br>더 오는 쪽이 밝아요', p: '아래 틈의 빛은 노란 토막만큼 더 가요. 그 토막이 꼭 한 파장이면 물결이 딱 맞아요. 파장이 길면 토막도 길어야 하니 더 기울어져야 해요. 그래서 빨강이 크게 꺾여요.',
        s: {n: 600, lam: 600}, b: {n: 600, lam: 600}, fix: 1, ui: {tri: 1},
      },
      {
        k: '촘촘히', h: '줄을 촘촘히 새길수록<br>무지개가 넓게 펼쳐져요', p: '간격이 좁으면 같은 한 파장을 만들려고 더 많이 기울어야 해요. 1 mm에 200줄이면 무지개가 좁고, 1200줄이면 활짝 펼쳐져요.',
        s: {n: 1200, lam: 600}, b: {n: 200, lam: 600}, fix: 1, ui: {arc: 1, white: 1, run: 1, ruled: 1, nt: 1},
      },
      {
        k: '빛의 지문', h: '빛띠를 보면<br>무엇이 빛나는지 알아요', p: '햇빛은 이어진 띠에 검은 줄이 있고, 나트륨등과 수소등은 몇 개의 줄뿐이에요. 흰 LED는 파란 봉우리와 넓은 노란 띠예요. 별빛도 이렇게 나눠 별을 이루는 원소를 알아내요.',
        show: [], lit: [], fix: 1, ui: {lamps: 1},
      },
      {
        k: '노란 두 줄', h: '줄을 1000개쯤 비추면<br>노란 두 줄이 갈라져요', p: '나트륨의 노란빛은 사실 589.0 nm와 589.6 nm 두 줄이에요. 비춘 줄이 많을수록 빛줄기가 가늘어져서 붙은 두 색이 나뉘어요. 필요한 줄은 589.3 ÷ 0.6, 약 1000개예요.',
        show: [], lit: [], fix: 1, ui: {sodium: 1},
      },
      {
        k: '차수', h: '두 파장, 세 파장 더 오는<br>자리에도 무지개가 생겨요', p: '한 파장 더 오는 자리가 1차, 두 파장이면 2차예요. 차수가 클수록 색이 더 벌어져 자세히 볼 수 있지만, 2차와 3차는 끝이 겹쳐요. 1 mm에 300줄인 격자예요.',
        s: {n: 300, lam: 600}, b: {n: 300, lam: 600}, show: [], lit: ['n'], fix: 1, ui: {orders: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.lam)} nm 빛은<br>${trim(An(s), 1)}° 꺾여요`, p: '줄 사이 간격을 좌우로 끌거나 막대로 줄의 수와 파장을 바꿔 보세요. <b>d sin θ = mλ</b>에서 m은 몇 차인지예요. 여기서는 1차만 그렸어요.',
        s: {n: 900, lam: 530}, b: {n: 600, lam: 530}, ui: {arc: 1, ang: 1, ruled: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'CD에 초록 레이저를 비추면<br>몇 도 꺾여 나올까요?', p: 'CD에는 1.6 μm 간격으로 홈이 있어서 격자 노릇을 해요. 레이저의 파장은 532 nm(0.532 μm)예요. sin 19° = 0.33, sin 33° = 0.54, sin 71° = 0.95예요.',
            s: {n: 600, lam: 530}, b: {n: 600, lam: 530}, show: [], lit: [], keep: 1, fix: 1, ui: {disk: 1}, after: {ans: 1}, ask: ['약 19°', '약 33°', '약 71°'], ok: 0,
            yes: '맞았어요. 약 19°예요', yp: 'sin θ = 0.532 ÷ 1.6 = 0.33이라 약 19°예요. 색마다 이 각이 달라서 CD를 기울이면 무지개가 보여요.',
            why: ['', '0.33을 그대로 각으로 읽었어요. sin 값이 0.33인 각을 찾아야 해요.', '0.95면 파장이 간격과 거의 같아야 해요. 파장 ÷ 간격을 다시 셈해 보세요.'],
          },
          {
            h: '500 nm 빛이 30° 꺾이는<br>격자를 만들어 보세요', p: 'sin 30° = 0.5예요. 줄 사이 간격이 얼마여야 할지 셈해 보고, 1 mm에 줄을 몇 개 새길지 정하세요.',
            s: {n: 400, lam: 500}, b: {n: 400, lam: 500}, show: [], fix: ['lam'], ui: {arc: 1, goal: 30, ruled: 1, k: 1, q: 1}, btn: '빛 비추기', after: {q: 0, ang: 1, k: 0}, ok: m => m.s.n === 1000,
            yes: '맞았어요. 1000줄이에요', yp: '간격은 0.5 ÷ 0.5 = 1 μm예요. 1 mm는 1000 μm이니 줄이 1000개 들어가요.',
            no: m => `${trim(An(m.s), 1)}° 꺾였어요. 줄을 더 ${m.s.n < 1000 ? '촘촘히' : '성기게'} 새겨 보세요.`,
          },
          {
            h: '2차 주황빛 자리에<br>어떤 색이 겹쳐 있을까요?', p: '600 nm 주황빛이 두 파장 어긋나 밝아진 자리예요. 같은 자리에 세 파장 어긋난 3차 빛도 와 있어요.',
            s: {n: 300, lam: 600}, b: {n: 300, lam: 600}, show: [], lit: [], keep: 1, fix: 1, ui: {orders: 1, q2: 1}, after: {ans: 1}, ask: ['빨강', '초록', '보라'], ok: 2,
            yes: '맞았어요. 보라예요', yp: '두 파장이 2 × 600 = 1200 nm이니, 세 파장이 1200 nm인 빛은 400 nm 보라예요. 그래서 분광기에는 다른 차수를 막는 색유리를 넣어요.',
            why: ['3차 700 nm는 2100 nm만큼 어긋난 자리로 가요. 1200 nm를 3으로 나눠 보세요.', '3차 530 nm는 1590 nm만큼 어긋난 자리로 가요. 1200 nm를 3으로 나눠 보세요.', ''],
          },
        ],
      },
    ],
    enter(m, st) { if (st.ui && st.ui.run) m.s.n = still ? 1200 : 200; },
    tick(m) { if (m.ui.run && !still) { m.tw = null; const t = m.t % 9; m.s.n = round(mix(200, 1200, ease((t - .8) / 5)) / 50) * 50; m.dirty = true; } },
    knobs(m) { if (!m.ui.k) return []; const G = ageo(m); return [{id: 'n', x: G.ix + G.iw / 2 + Dg(m.s) * G.z / 2, y: G.iy + G.ih - (m.small ? 26 : 42), r: 32}]; },
    pull(m, id, x) { const G = ageo(m), d = max(.8, 2 * (x - G.ix - G.iw / 2) / G.z); m.set({n: clamp(round(1000 / d / 50) * 50, 200, 1200)}, 'n'); },
    draw(g, w, h, m) {
      const {ui, small, s} = m; room(g, w, h, m);
      if (ui.tri) return tri(g, w, h, m); if (ui.lamps) return lamps(g, w, h, m); if (ui.sodium) return sodium(g, w, h, m); if (ui.orders) return orders(g, w, h, m); if (ui.disk) return disk(g, w, h, m);
      const G = arc(g, w, h, m, {white: ui.white, q: ui.q, ang: ui.ang, goal: ui.goal}); if (ui.ruled) ruled(g, m, G);
      if (ui.name) for (const [v, t] of [[400, '보라'], [700, '빨강']]) { const a = M.angle(s.n, v); pen.chip(g, `${t} ${trim(a, 0)}°`, ...P(a * RAD, G.R - (small ? 34 : 60), G.gx, G.gy + (v < 500 ? (small ? 8 : 14) : small ? -8 : -14)), small ? 13 : 16, {c: deep(v === 400 ? 410 : 660), W: w}); }
      for (const k of split.knobs(m)) pen.knob(g, k.x, k.y, GAP, 'x', m.hot === k.id || m.hold === k.id, small ? 9 : 12);
    },
  };
  Flow.add('G3-05', {parts: [many, split]});
})();
