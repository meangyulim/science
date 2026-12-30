/* E21-01 빛의 회절과 비누막: 좁은 틈에서 퍼지는 빛, 세워 둔 비누막의 색. 계산은 E21-01-model.js, 빛의 색은 kit/photon.js
   틈 둘레의 물결은 틈의 점마다 나온 둥근 물결을 더해 그린 것이라 틈과 파장의 비율이 실제와 같다. 스크린은 10 cm 앞이라 따로 떼어 그린다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, el, still, light} = Flow, M = window.E21_01;
  const {min, max, abs, round, ceil, PI, sin, cos, tan, asin, hypot} = Math, TAU = PI * 2;
  const GAP = '#7b5a2e', RAT = '#2f6fa8', WID = C.plum, TIME = '#7b5a2e', THICK = C.blue, WAY = C.plum, FLIP = C.orangeT;
  const hue = nm => light.rgb(1239.84 / nm), deep = nm => light.dark(1239.84 / nm), css = light.css;
  const lum = c => { const f = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const ink = c => { let n = 0; c = c.map(v => max(v, 8)); while (1.05 / (lum(c) + .05) < 4.8 && n++ < 40) c = c.map(v => v * .93); return css(c.map(round)); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,60,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const room = (g, w, h, m, a = '#e2effa', b = '#f6fafe') => {
    pen.fade(g, 0, 0, w, h, a, b);
    if (m.A.x0) { const x = m.A.x0, s = g.createLinearGradient(x - 80, 0, x + 10, 0); s.addColorStop(0, 'rgba(250,252,255,1)'); s.addColorStop(1, 'rgba(250,252,255,0)'); g.fillStyle = '#fafcff'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 90, h); }
  };

  /* 하늘이나 땅을 그린 뒤 글 쪽을 다시 옅게 */
  const haze = (g, h, m) => { const x = m.A.x0; if (!x) return; const s = g.createLinearGradient(x - 90, 0, x + 30, 0); s.addColorStop(0, 'rgba(250,252,255,1)'); s.addColorStop(1, 'rgba(250,252,255,0)'); g.fillStyle = '#fafcff'; g.fillRect(0, 0, x - 89, h); g.fillStyle = s; g.fillRect(x - 90, 0, 120, h); };
  /* ── 틈 뒤의 물결 ── 셈이 많아서 값이 그대로면 다시 셈하지 않는다 */
  const kept = new Map();
  const field = (r, lx, x0, cols, rows) => {
    const key = [r.toFixed(2), lx.toFixed(2), x0, cols, rows].join('|');
    if (kept.has(key)) return kept.get(key);
    const F = new Float32Array(cols * rows * 2), half = (rows - 1) / 2;
    for (let j = 0; j <= half; j++) for (let i = 0; i < cols; i++) {
      const x = (i + .5 - x0) / lx, y = (j - half) / lx, v = x <= 0 ? [cos(TAU * x), sin(TAU * x)] : M.wavelet(r, x, y);
      for (const q of [j, rows - 1 - j]) { F[(q * cols + i) * 2] = v[0]; F[(q * cols + i) * 2 + 1] = v[1]; }
    }
    if (kept.size > 14) kept.delete(kept.keys().next().value);
    kept.set(key, F);
    return F;
  };
  const sheets = {};
  /* 물결 그림: 네모 (x, y, W, H), 벽의 자리 xw, z 는 1 μm 의 픽셀 */
  const waves = (g, m, id, x, y, W, H, xw, a, lam, z, c, k = 1) => {
    const cell = m.small ? 2.2 : 3, cols = ceil(W / cell), rows = ceil(H / cell) | 1, lx = z * lam / 1000 / cell, F = field(M.ratio(a, lam), lx, round((xw - x) / cell), cols, rows);
    const cv = sheets[id] = sheets[id] || el('canvas');
    if (cv.width !== cols || cv.height !== rows) { cv.width = cols; cv.height = rows; }
    const q = cv.getContext('2d'), I = q.createImageData(cols, rows), D = I.data, p = still ? 0 : m.t * TAU * .8, cp = cos(p), sp = sin(p), B = [246, 250, 254];
    for (let i = 0; i < cols * rows; i++) {
      const u = F[i * 2], v = F[i * 2 + 1], A = hypot(u, v), s = A ? (u * cp + v * sp) / A : 0, f = min(1, A) ** .8 * (.5 + .5 * s) * k;
      D[i * 4] = mix(B[0], c[0], f); D[i * 4 + 1] = mix(B[1], c[1], f); D[i * 4 + 2] = mix(B[2], c[2], f); D[i * 4 + 3] = 255;
    }
    q.putImageData(I, 0, 0);
    g.save(); g.beginPath(); g.roundRect(x, y, W, H, m.small ? 5 : 9); g.clip(); g.imageSmoothingEnabled = true; g.drawImage(cv, x, y, W, H); g.restore();
  };
  const wall = (g, xw, y, H, gap, t) => { for (const q of [-1, 1]) { const y1 = q < 0 ? y : y + H / 2 + gap / 2, hh = H / 2 - gap / 2; const s = g.createLinearGradient(xw - t / 2, 0, xw + t / 2, 0); s.addColorStop(0, '#66737f'); s.addColorStop(1, '#46525e'); pen.box(g, xw - t / 2, y1, t, max(0, hh), 2, s); } };
  /* 스크린의 세로 띠. P(cm) 는 한 cm 의 픽셀, f 는 높이(cm)마다의 밝기 */
  const strip = (g, x, cy, W, H, P, f, c) => {
    g.save(); g.beginPath(); g.roundRect(x, cy - H / 2, W, H, 5); g.fillStyle = '#161b24'; g.fill(); g.clip();
    const st = 2; for (let y = -H / 2; y < H / 2; y += st) { const k = f(y / P) ** .62; if (k > .02) { g.fillStyle = css(c.map(v => round(mix(22, v * .8 + 51, k)))); g.fillRect(x, cy + y, W, st + .6); } }
    g.restore();
  };
  const curve = (g, x, cy, W, H, P, f, c) => {
    const p = []; for (let y = -H / 2; y <= H / 2; y += 2) p.push([x - W * f(y / P), cy + y]);
    pen.area(g, [[x, cy - H / 2], ...p, [x, cy + H / 2]], css(c, .2)); pen.line(g, p, css(c), 2);
  };

  /* ── 1. 좁은 틈 ── */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 8 : 26), top = A.y0 + (small ? 2 : 14), bot = h - (small ? 8 : 24), H = bot - top, sw = small ? 24 : 44, cv = small ? 34 : 84, brk = small ? 26 : 62;
    const fx1 = x1 - sw - cv - brk, W = fx1 - x0, xw = x0 + W * (small ? .3 : .27);
    return {x0, x1, top, bot, H, cy: (top + bot) / 2, sw, cv, brk, fx1, W, xw, z: small ? 13 : H / 17.5, P: H / 17, wt: small ? 6 : 11, sx: x1 - sw};
  };
  const laser = (g, x, cy, z) => { pen.box(g, x - 44 * z, cy - 11 * z, 44 * z, 22 * z, 5 * z, '#3b4652'); pen.box(g, x - 44 * z, cy - 11 * z, 44 * z, 8 * z, 4 * z, 'rgba(255,255,255,.14)'); pen.box(g, x - 3 * z, cy - 7 * z, 6 * z, 14 * z, 2 * z, '#8d99a6'); };
  const slitLab = (g, w, h, m) => {
    const {s, b, ui, small, fs} = m, G = geo(m), {x0, top, H, cy, fx1, W, xw, z, P, wt, sx, sw, cv} = G, c = hue(s.lam), a = s.a * z, half = M.width(s.a, s.lam) / 2 * P;
    card(g, x0 - 2, top - 2, W + 4, H + 4, small ? 6 : 10);
    if (ui.q) {
      pen.box(g, x0, top, W, H, small ? 5 : 9, '#f6fafe');
      g.fillStyle = css(c, .24); g.fillRect(x0, cy - H * .3, xw - x0, H * .6);
      pen.text(g, '?', (xw + fx1) / 2, cy, small ? 34 : 64, {halo: 0, c: '#8fa5bb', w: 600});
    } else waves(g, m, 'one', x0, top, W, H, xw, s.a, s.lam, z, c);
    wall(g, xw, top, H, a, wt);
    /* 퍼지는 끝: 틈에서 밝은 띠의 두 끝으로 */
    if (!ui.q) for (const q of [-1, 1]) {
      const t = tan(M.angle(s.a, s.lam)), ye = clamp(cy + q * (a / 2 * 0 + (fx1 - xw) * t), top + 2, G.bot - 2), xe = min(fx1, xw + (H / 2 - 2) / t);
      pen.line(g, [[xw + wt / 2, cy], [xe, ye]], ink(c), small ? 1.4 : 2, [6, 5]);
      if (half < H / 2) pen.line(g, [[fx1 + 4, ye], [sx - cv - (small ? 3 : 8), cy + q * half]], css(c, .5), 1.4, [3, 4]);
    }
    /* 스크린은 멀리 있다 */
    const f = y => (ui.q ? 0 : M.bright(y, s.a, s.lam));
    strip(g, sx, cy, sw, H, P, f, c);
    if (ui.q) pen.text(g, '?', sx + sw / 2, cy, small ? 20 : 34, {halo: 0, c: '#fff', w: 600});
    else {
      curve(g, sx - 3, cy, cv - (small ? 6 : 14), H, P, f, c);
      if (ui.ghost && (b.a !== s.a || b.lam !== s.lam)) { const q = M.width(b.a, b.lam) / 2 * P; if (q < H / 2) for (const k of [-1, 1]) pen.line(g, [[sx - cv, cy + k * q], [sx + sw + (small ? 3 : 8), cy + k * q]], '#7c8893', 2, [5, 4]); }
      const y = min(half, H / 2 - 4), X = sx - cv + (small ? 0 : 4);
      pen.span(g, X, cy - y, X, cy + y, WID, small ? 2.4 : 3.4, small ? 4 : 7);
      pen.chip(g, `${num(M.width(s.a, s.lam), 1)} cm`, X + (small ? 4 : 0), clamp(cy - y - (small ? 13 : 20), top + (small ? 12 : 16), cy), fs, {c: WID, W: w});
    }
    pen.chip(g, small ? '10 cm 앞' : '스크린 (10 cm 앞)', small ? w - 4 : sx + sw, G.bot - (small ? 10 : 14), small ? 13 : 14, {al: 'right', c: C.soft, W: w});
    const sy = cy + a / 2 + (small ? 13 : 20);
    pen.span(g, xw - wt - (small ? 3 : 6), cy - a / 2, xw - wt - (small ? 3 : 6), cy + a / 2, GAP, small ? 2.4 : 3.2, small ? 4 : 6);
    pen.chip(g, `틈 ${trim(s.a)} μm`, xw - wt - (small ? 2 : 4), sy, fs, {al: 'right', c: GAP, W: w});
    if (ui.k) { const k = slit.knobs(m)[0]; pen.knob(g, k.x, k.y, GAP, 'y', m.hot === 'a' || m.hold === 'a', small ? 10 : 13); }
  };
  /* 넓은 틈과 좁은 틈 견주기 */
  const twoSlits = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), gap = small ? 8 : 18, W = (x1 - x0 - gap) / 2, top = A.y0 + (small ? 2 : 14), H = h - (small ? 34 : 64) - top;
    [[8, '넓은 틈: 곧게'], [1, '좁은 틈: 둥글게']].forEach(([a, t], i) => {
      const x = x0 + i * (W + gap), xw = x + W * .28, z = small ? 12 : H / 17;
      card(g, x - 2, top - 2, W + 4, H + 4, small ? 6 : 10);
      waves(g, m, 'two' + i, x, top, W, H, xw, a, s.lam, z, hue(s.lam));
      wall(g, xw, top, H, a * z, small ? 6 : 10);
      pen.text(g, t, x + W / 2, top + H + (small ? 16 : 26), small ? 14 : 18, {halo: 0, w: 600, c: i ? WID : C.ink});
      pen.chip(g, `${a} μm`, xw - (small ? 5 : 10), top + H - (small ? 13 : 20), small ? 13 : fs, {al: 'right', c: GAP});
    });
  };
  /* 까닭: 틈의 점마다 나온 물결이 비스듬한 쪽에서 얼마나 어긋나는지 */
  const whyScene = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), gap = small ? 8 : 18, W = (x1 - x0 - gap) / 2, top = A.y0 + (small ? 2 : 14), H = h - (small ? 6 : 24) - top, c = hue(s.lam), th = asin(s.lam / 4000), n = 7;
    [4, 1].forEach((a, i) => {
      const x = x0 + i * (W + gap), pz = small ? 21 : min(34, H * .085), sl = a * pz, hy = small ? 98 : H * .46, cy = top + hy * .62, xw = x + W * .2, wt = small ? 6 : 10;
      card(g, x, top, W, H, small ? 7 : 12);
      g.save(); g.beginPath(); g.roundRect(x, top, W, hy * 1.16, small ? 7 : 12); g.clip();
      wall(g, xw, cy - hy * .5, hy, sl + 4, wt);
      const L = W * .74, dx = cos(th), dy = -sin(th), sh = small ? 1 : 1, P = [];
      for (let j = 0; j < n; j++) {
        const v = (j / (n - 1) - .5) * sl, X0 = xw, Y0 = cy + v, late = (v + sl / 2) * sin(th) * sh, e = L;
        pen.line(g, [[X0, Y0], [X0 + dx * e, Y0 + dy * e]], css(c, .45), small ? 1 : 1.5);
        if (late > .6) pen.line(g, [[X0, Y0], [X0 + dx * late, Y0 + dy * late]], FLIP, small ? 2.6 : 4.6);
        pen.dot(g, X0, Y0, small ? 2.6 : 4.4, ink(c));
        P.push((v + sl / 2) * sin(th) / (pz * s.lam / 1000));
      }
      /* 앞줄: 같은 거리를 온 자리 */
      const t0 = [xw, cy - sl / 2], q = sl * cos(th); pen.line(g, [t0, [t0[0] + sin(th) * q, t0[1] + cos(th) * q]], '#8b97a2', 1.4, [4, 3]);
      g.restore();
      pen.chip(g, i ? (small ? '거의 같은 길' : '길이가 거의 같아요') : small ? '한 파장 차이' : '맨 아래 점은 한 파장 더 가요', x + W * (small ? .56 : .62), top + hy * 1.1 + (small ? 0 : 2), small ? 13 : 15, {c: i ? C.green : FLIP, W: w});
      /* 도착한 물결 일곱 개와 그 합 */
      const y1 = top + hy * 1.1 + (small ? 25 : 52), X1 = x + (small ? 9 : 22), X2 = x + W - (small ? 9 : 22), am = small ? 7 : 14, wl = (X2 - X1) / 2.4, f = p => u => sin((u * (X2 - X1) / wl - p) * TAU - (still ? 1 : m.t * 3.2)), draw = (Y, fn, col, wd, k) => pen.line(g, Array.from({length: 61}, (_, j) => [mix(X1, X2, j / 60), Y - fn(j / 60) * k]), col, wd);
      P.forEach(p => draw(y1, f(p), css(c, .5), small ? 1.2 : 1.8, am));
      const y2 = top + H - (small ? 31 : 62), all = u => P.slice(0, -1).concat(P[n - 1]).reduce((v, p, j) => v + f(p)(u) * (j && j < n - 1 ? 1 : .5), 0) / (n - 1);
      pen.line(g, [[X1, y2], [X2, y2]], '#d5dde3', 1.2);
      draw(y2, all, ink(c), small ? 3 : 5, am * 1.7);
      if (!small) { pen.text(g, '도착한 물결', X1, y1 - am - 14, 14, {al: 'left', halo: 0, c: C.soft}); pen.text(g, '모두 더하면', X1, y2 - am * 1.7 - 12, 14, {al: 'left', halo: 0, c: C.soft}); }
      pen.text(g, i ? '남아요' : '지워져요', x + W / 2, top + H - (small ? 10 : 18), small ? 13.5 : 17, {halo: 0, w: 600, c: i ? C.green : FLIP});
    });
  };
  /* 색마다 퍼지는 폭: 스크린을 눕혀 그린다 */
  const COL = [[650, '빨간빛'], [530, '초록빛'], [450, '파란빛']];
  const colors = (g, w, h, m) => {
    const {A, small, s, fs} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 30), W = x1 - x0, top = A.y0 + (small ? 4 : 18), H = h - (small ? 8 : 26) - top, rh = H / 3, P = W / 19, cx = (x0 + x1) / 2;
    COL.forEach(([l, t], i) => {
      const y = top + i * rh, sh = small ? 25 : rh * .36, c = hue(l), hw = M.width(s.a, l) / 2 * P, sy = y + rh - sh - (small ? 4 : 10);
      g.save(); g.beginPath(); g.roundRect(x0, sy, W, sh, 5); g.fillStyle = '#161b24'; g.fill(); g.clip();
      for (let x = -W / 2; x < W / 2; x += 2) { const k = M.bright(x / P, s.a, l) ** .62; if (k > .02) { g.fillStyle = css(c.map(v => round(mix(22, v * .8 + 51, k)))); g.fillRect(cx + x, sy, 2.6, sh); } }
      g.restore();
      const Y = sy - (small ? 9 : 16);
      pen.text(g, `${t} ${l} nm`, x0, Y - (small ? 2 : 6), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: deep(l)});
      pen.span(g, cx - hw, Y, cx + hw, Y, deep(l), small ? 2.4 : 3.4, small ? 4 : 6);
      pen.chip(g, `${num(M.width(s.a, l), 1)} cm`, small ? x1 : cx + hw + 44, Y - (small ? 2 : 0), small ? 13 : fs, {al: small ? 'right' : 'center', c: deep(l), W: w});
    });
  };
  /* 위에서 본 두 방: 소리(파장 약 1 m)는 문틈에서 퍼지고 빛은 곧게 간다 */
  const top1 = (g, x, y, r, c, hair) => { pen.box(g, x - r * 1.5, y - r * .75, r * 3, r * 1.5, r * .75, c); pen.dot(g, x, y, r * .85, hair); pen.dot(g, x - r * .12, y - r * .1, r * .5, 'rgba(255,255,255,.12)'); };
  const door = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), W = x1 - x0, top = A.y0 + (small ? 2 : 14), H = h - (small ? 8 : 24) - top, cy = top + H * .42, z = small ? 33 : 64, xw = x0 + W * .3, wt = small ? 7 : 13;
    card(g, x0 - 2, top - 2, W + 4, H + 4, small ? 6 : 10);
    const hh = 2 * max(cy - top, top + H - cy);
    g.save(); g.beginPath(); g.roundRect(x0, top, W, H, small ? 5 : 9); g.clip();
    waves(g, m, 'door', x0, cy - hh / 2, W, hh, xw, 1, 1000, z, [74, 132, 196], .8);
    g.fillStyle = 'rgba(255,205,60,.5)'; g.fillRect(x0, cy - z / 2, W, z);
    pen.line(g, [[xw, cy - z / 2], [x1, cy - z / 2]], 'rgba(214,150,20,.8)', 1.5); pen.line(g, [[xw, cy + z / 2], [x1, cy + z / 2]], 'rgba(214,150,20,.8)', 1.5);
    for (const q of [-1, 1]) pen.box(g, xw - wt / 2, q < 0 ? top - 9 : cy + z / 2, wt, q < 0 ? cy - z / 2 - top + 9 : top + H - cy - z / 2 + 9, 2, '#8a6f55');
    g.save(); g.translate(xw, cy - z / 2); g.rotate(-.35); pen.box(g, 0, -(small ? 2 : 4), z * .95, small ? 4 : 7, 2, '#c49a6c'); g.restore();
    g.restore();
    const r = small ? 8 : 15, tx = x0 + (small ? 22 : 44), kx = xw + z * (small ? 2.2 : 2.6), ky = min(top + H - r * 2.6, cy + z * 2.15);
    top1(g, tx, cy, r, '#c9564a', '#3d2f27'); top1(g, kx, ky, r, '#3f8f6b', '#5a3f2c');
    pen.chip(g, small ? '들려요' : '모퉁이 뒤에서도 들려요', kx + (small ? 14 : 28), ky, small ? 13 : fs, {al: 'left', c: C.blue, W: w});
    pen.chip(g, small ? '빛은 곧게' : '햇빛은 문 모양 그대로', x1 - (small ? 6 : 14), cy, small ? 13 : fs, {al: 'right', c: '#8a5a00', W: w});
    pen.chip(g, small ? '소리 파장 1 m' : '소리의 파장 약 1 m · 문 1 m', x0 + (small ? 6 : 14), top + H - (small ? 13 : 24), small ? 13 : 15, {al: 'left', c: C.soft, W: w});
  };
  /* 망원경의 구멍과 두 별 */
  const NEAR = 2;
  const starGeo = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 10 : 34), top = A.y0 + (small ? 4 : 16), H = h - (small ? 8 : 26) - top, R = small ? 84 : min(H * .44, 176), cx = x1 - R, cy = top + H * (small ? .47 : .47), tw = cx - R - (small ? 12 : 44) - x0; return {x0, x1, top, H, R, cx, cy, tw, lx: x0 + tw * (small ? .74 : .72), kD: small ? 5 : min(13, H / 32)}; };
  const stars = (g, w, h, m) => {
    const {small, fs, mem} = m, G = starGeo(m), {x0, top, H, R, cx, cy, tw, lx, kD} = G, D = mem.D || 4, hD = D * kD / 2, px = R / 5.2, rb = M.blur(D) * px;
    /* 밤하늘에서 온 나란한 빛 */
    for (let i = 0; i < 6; i++) { const y = cy + (i / 5 - .5) * (small ? 88 : 230), into = abs(y - cy) < hD; pen.line(g, [[x0 + tw + (small ? 4 : 10), y], [into ? lx : lx + (small ? 5 : 9), y]], into ? '#c9930a' : 'rgba(150,165,185,.7)', small ? 1.6 : 2.4); if (into) pen.line(g, [[lx, y], [x0 + (small ? 16 : 34), cy]], 'rgba(214,160,20,.75)', small ? 1.4 : 2); }
    /* 경통 */
    const back = x0 + (small ? 20 : 44), hb = small ? 9 : 17;
    pen.area(g, [[lx, cy - hD - (small ? 3 : 6)], [lx, cy + hD + (small ? 3 : 6)], [back, cy + hb], [back, cy - hb]], 'rgba(74,92,116,.24)');
    for (const q of [-1, 1]) pen.line(g, [[lx + (small ? 3 : 6), cy + q * (hD + (small ? 3 : 6))], [back, cy + q * hb]], '#4a5c74', small ? 3 : 6);
    pen.box(g, x0 + (small ? 4 : 10), cy - hb * .8, back - x0 - (small ? 4 : 10), hb * 1.6, 3, '#4a5c74');
    g.beginPath(); g.ellipse(lx, cy, small ? 4 : 8, hD, 0, 0, 7); g.fillStyle = 'rgba(170,210,240,.85)'; g.fill(); g.strokeStyle = '#6d93b8'; g.lineWidth = 1.6; g.setLineDash([]); g.stroke();
    pen.chip(g, `구멍 ${num(D)} cm`, lx - (small ? 2 : 6), clamp(cy + hD + (small ? 18 : 30), 0, h - 14), fs, {c: GAP, W: w});
    /* 눈에 보이는 모습 */
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#10141f'; g.fill(); g.clip(); g.globalCompositeOperation = 'lighter';
    for (const q of [-1, 1]) { const x = cx + q * NEAR * px / 2, s = g.createRadialGradient(x, cy, 0, x, cy, rb * 1.35); [[0, 1], [.25, .8], [.5, .42], [.75, .1], [1, 0]].forEach(([k, a]) => s.addColorStop(k, `rgba(${q < 0 ? '255,232,196' : '236,234,226'},${a})`)); g.fillStyle = s; g.fillRect(cx - R, cy - R, R * 2, R * 2); }
    g.restore();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#4a5c74'; g.lineWidth = small ? 4 : 8; g.stroke();
    pen.text(g, M.split(D, NEAR) ? '별이 둘' : '별이 하나?', cx, min(h - 12, cy + R + (small ? 17 : 26)), small ? 14 : 18, {halo: 0, w: 600, c: M.split(D, NEAR) ? C.green : C.ink});
    if (m.ui.star) pen.knob(g, lx, cy - hD - (small ? 3 : 6), GAP, 'y', m.hot === 'D' || m.hold === 'D', small ? 11 : 14);
  };
  /* 문제 그림: 머리카락, CD, 전파 망원경 */
  const hair = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 8 : 28), top = A.y0 + (small ? 4 : 16), H = h - (small ? 8 : 24) - top, rh = H / 2, c = hue(650), sw = small ? 24 : 40, sx = x1 - sw, hx = mix(x0, sx, small ? .42 : .45);
    [['굵은 머리카락', 8, 1], ['가는 머리카락', 4.6, ui.done]].forEach(([t, d, on], i) => {
      const cy = top + rh * (i + .5), hh = rh - (small ? 10 : 26), P = hh / 20, W1 = [2.6, 4.6][i];
      laser(g, x0 + (small ? 40 : 70), cy, small ? .8 : 1.4);
      g.fillStyle = css(c, .55); g.fillRect(x0 + (small ? 40 : 72), cy - (small ? 2 : 3), hx - x0 - (small ? 40 : 72), small ? 4 : 6);
      if (on) for (const q of [-1, 1]) pen.area(g, [[hx, cy], [sx, cy + q * W1 * P * .35], [sx, cy + q * W1 * P * 2.4]], css(c, .16));
      g.fillStyle = css(c, .3); g.fillRect(hx, cy - 1.5, sx - hx, 3);
      const r = (small ? .8 : 1.35) * d; pen.box(g, hx - r / 2 - .5, cy - hh / 2 + 4, r + 1, hh - 8, r / 2, '#4a3426'); pen.box(g, hx - r / 2 + r * .15, cy - hh / 2 + 6, r * .24, hh - 12, 1, '#8a6a52');
      strip(g, sx, cy, sw, hh, P, y => (on ? min(1, (abs(y) < .35 ? 1 : 0) + .75 * (abs(y) < .01 ? 1 : (sin(PI * y / W1) / (PI * y / W1)) ** 2)) : 0), c);
      if (!on) pen.text(g, '?', sx + sw / 2, cy, small ? 18 : 28, {halo: 0, c: '#fff', w: 600});
      pen.chip(g, t, hx + (small ? 8 : 16), cy + hh / 2 - (small ? 13 : 20), small ? 13 : fs, {al: 'left', c: '#4a3426', W: w});
    });
  };
  const disc = (g, w, h, m) => {
    const {A, small, ui} = m, cx = (A.x0 + w) / 2, cy = (A.y0 + h) / 2 + (small ? 0 : 4), R = min((h - A.y0) * .44, (w - A.x0) * .4), t = still ? .4 : m.t * .35;
    g.save(); g.shadowColor = 'rgba(30,50,80,.3)'; g.shadowBlur = 16; g.shadowOffsetY = 6; pen.dot(g, cx, cy, R, '#cfd6de'); g.restore();
    const N = 220; for (let i = 0; i < N; i++) {
      const a = i / N * TAU, k = abs(sin((a - .6 - sin(t) * .25) * 1)) ** .8, l = 400 + 300 * (1 - min(1, k * 1.02)), on = k > .06, c = l > 402 && l < 700 ? hue(l) : [214, 220, 228];
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * .97, a, a + TAU / N * 1.25); g.closePath(); g.fillStyle = css(c.map(v => round(mix(v, 235, .3))), on ? .8 : .3); g.fill();
    }
    for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(cx, cy, R * (.42 + i * .04), 0, 7); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.setLineDash([]); g.stroke(); }
    pen.dot(g, cx, cy, R * .37, '#e8edf2'); pen.dot(g, cx, cy, R * .3, '#d5dce4'); pen.dot(g, cx, cy, R * .13, '#eef5fc');
    if (ui.done) {
      /* 홈을 크게 본 모습 */
      const W = small ? 132 : 250, H = small ? 74 : 130, x = small ? w - W - 6 : min(w - W - 24, cx + R * .35), y = small ? 12 : A.y0 + 14; card(g, x, y, W, H);
      const by = y + H - (small ? 16 : 28), n = 6, d = (W - (small ? 16 : 30)) / n;
      g.save(); g.beginPath(); g.rect(x, y + (small ? 21 : 32), W, H); g.clip();
      for (let i = 0; i < n; i++) { const X = x + (small ? 8 : 15) + d * (i + .5); pen.box(g, X - d * .3, by, d * .6, small ? 7 : 11, 2, '#98a4b0'); for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(X, by, d * .42 * k, PI * 1.08 + (i < 2 ? .5 * k / 3 : 0), PI * 1.92 - (i > 3 ? .5 * k / 3 : 0)); g.strokeStyle = css(hue([470, 550, 640][k - 1]), .75); g.lineWidth = small ? 1.6 : 2.4; g.stroke(); } }
      g.restore();
      pen.text(g, small ? '홈마다 퍼져요' : '촘촘한 홈마다 빛이 퍼져요', x + W / 2, y + (small ? 13 : 20), small ? 13 : 15, {halo: 0, w: 600});
    }
  };
  const dish = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 16 : 40);
    pen.fade(g, 0, 0, w, yb, '#cfe0f4', '#f3f7fc'); pen.fade(g, 0, yb, w, h - yb, '#b9cf9d', '#a5be88'); haze(g, h, m);
    const D = (x, z) => {
      g.save(); g.translate(x, yb); g.scale(z, z);
      pen.area(g, [[-16, 0], [16, 0], [7, -46], [-7, -46]], '#8d99a6'); pen.box(g, -22, -4, 44, 6, 2, '#6d7985');
      g.translate(0, -58); g.rotate(-.45);
      g.beginPath(); g.moveTo(-62, -18); g.quadraticCurveTo(0, 34, 62, -18); g.closePath(); g.fillStyle = '#e9eef4'; g.fill(); g.strokeStyle = '#9fb0c2'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.ellipse(0, -18, 62, 9, 0, 0, 7); g.fillStyle = '#f8fbfe'; g.fill(); g.stroke();
      for (const q of [-44, 44]) pen.line(g, [[q, -16], [0, -58]], '#7c8a99', 2); pen.box(g, -5, -64, 10, 10, 2, '#c2503f');
      g.restore();
    };
    const z = small ? 1.25 : min(2.9, (yb - A.y0) / 142); D(x0 + W * (small ? .3 : .36), z);
    const px = x0 + W * (small ? .3 : .36) + 78 * z, s = small ? 22 : 46; pen.line(g, [[px, yb], [px, yb - s * .45]], '#34506e', s * .16); pen.box(g, px - s * .13, yb - s * .8, s * .26, s * .4, s * .08, '#c9564a'); pen.dot(g, px, yb - s * .9, s * .12, '#f0c39c');
    /* 긴 파장과 짧은 파장 */
    const X1 = x0 + W * (small ? .6 : .64), X2 = w - (small ? 10 : 30), yy = A.y0 + (small ? 40 : 90), line = (y, l, c, k) => pen.line(g, Array.from({length: 181}, (_, i) => [mix(X1, X2, i / 180), y + sin(i / 180 * (X2 - X1) / l * TAU - (still ? 0 : m.t * 3)) * k]), c, small ? 2 : 3);
    pen.text(g, '전파', X1, yy - (small ? 20 : 40), small ? 13.5 : 17, {al: 'left', w: 600, c: C.orangeT}); line(yy, small ? 62 : 130, C.orange, small ? 9 : 18);
    pen.text(g, '빛', X1, yy + (small ? 30 : 58), small ? 13.5 : 17, {al: 'left', w: 600, c: C.blue}); line(yy + (small ? 48 : 90), small ? 5 : 8, C.blue, small ? 5 : 8);
    if (ui.done) pen.chip(g, small ? '지름 수십~수백 m' : '큰 전파 망원경은 지름이 수십~수백 m', small ? w - 74 : x0 + W * .72, yb - (small ? 42 : 92), small ? 13 : fs, {c: C.green, W: w});
  };

  const slit = {
    k: '좁은 틈', nick: '좁은 틈을 지난 빛', s: {a: 4, lam: 600}, b: {a: 4, lam: 600}, act: 'a', cols: '1.1fr 1.1fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '틈의 폭', u: 'μm', d: 1, fmt: v => trim(v), min: 1, max: 8, step: .5, x0: 1, c: GAP},
      lam: {i: 1, at: [0, 1], n: '빛의 파장', u: 'nm', min: 450, max: 700, step: 10, x0: 450, c: C.orangeT, col: s => deep(s.lam), track: `linear-gradient(90deg,${[450, 480, 510, 540, 570, 600, 630, 660, 700].map(l => css(hue(l))).join()})`},
      r: {at: [1, .5], n: '틈은 파장의', u: '배', d: 1, c: RAT, tag: () => '', f: s => M.ratio(s.a, s.lam), e: s => `${tint(GAP, trim(s.a) + ' μm')} ÷ ${tint(deep(s.lam), trim(s.lam / 1000, 2) + ' μm')}`},
      W: {at: [2, .5], n: '스크린의 밝은 띠', u: 'cm', d: 1, c: WID, f: s => M.width(s.a, s.lam), e: s => { const r = M.ratio(s.a, s.lam); return r > 9 ? '틈이 파장보다 훨씬 넓어 거의 곧게 가요' : r > 4 ? '조금 퍼져요' : '틈이 파장과 비슷해 넓게 퍼져요'; }},
    },
    l: [['a', 'r'], ['lam', 'r'], ['r', 'W', '배수가 작을수록 넓게']],
    enter(m) { m.mem.D = 4; },
    steps: [
      {
        k: '예상', h: '빛이 지나는 틈을 좁히면<br>밝은 띠는 어떻게 될까요?', p: '4 μm짜리 틈에 레이저를 비췄어요. 머리카락 굵기의 약 20분의 1이에요. 틈을 절반으로 좁히면 스크린의 밝은 띠는 어떻게 될까요?',
        s: {a: 4, lam: 600}, show: [], fix: 1, ui: {q: 1}, ask: ['함께 좁아진다', '그대로이다', '오히려 넓어진다'],
        a: {h: '틈을 좁혔더니<br>오히려 넓게 퍼졌어요', s: {a: 2}, show: ['W'], ui: {ghost: 1}, p: ['틈 모양대로 좁아질 것 같지요. 회색 점선이 처음 폭이에요. 두 배로 넓어졌어요.', '틈을 절반으로 좁히니 밝은 띠는 두 배로 넓어졌어요. 회색 점선이 처음 폭이에요.', '맞아요. 회색 점선이 처음 폭이에요. 왜 이렇게 되는지 물결을 크게 볼까요?']},
        go: '왜 넓어질까요?',
      },
      {
        k: '물결', h: '틈이 좁을수록<br>물결이 둥글게 퍼져요', p: '넓은 틈을 지난 물결은 곧게 나아가요. 틈이 파장만큼 좁아지면 물결이 둥글게 번져요. 이렇게 틈을 지나며 퍼지는 것을 <b>회절</b>이라고 해요.',
        s: {a: 1, lam: 600}, b: {a: 1, lam: 600}, show: ['r'], lit: ['a', 'r'], fix: 1, ui: {two: 1},
      },
      {
        k: '까닭', h: '틈이 넓으면<br>옆으로 간 물결이 지워져요', p: '틈의 모든 점이 둥근 물결을 내요. 비스듬한 쪽으로는 점마다 온 길이 달라요. 넓은 틈은 한 파장까지 어긋나 서로 지우고, 좁은 틈은 거의 맞아서 살아남아요.',
        s: {a: 4, lam: 600}, show: ['r', 'W'], lit: ['a', 'r'], fix: 1, ui: {why: 1},
      },
      {
        k: '색', h: '파장이 긴 빨간빛이<br>더 넓게 퍼져요', p: '같은 3 μm 틈이라도 빨간빛에게는 파장의 4.6배, 파란빛에게는 6.7배예요. 틈이 파장에 가까울수록 넓게 퍼져요.',
        s: {a: 3, lam: 650}, b: {a: 3, lam: 650}, act: 'lam', show: ['r', 'W'], lit: ['lam', 'r', 'W'], fix: 1, ui: {tri: 1},
      },
      {
        k: '문틈', h: '소리는 모퉁이를 돌고<br>빛은 돌지 못해요', p: '목소리의 파장은 1 m쯤이라 문 폭과 비슷해요. 그래서 문을 지나며 넓게 퍼져요. 빛의 파장은 문 폭의 백만분의 1도 안 돼서 곧게 가고 그림자가 또렷해요.',
        s: {a: 4, lam: 600}, show: ['r', 'W'], lit: [], fix: 1, ui: {door: 1},
      },
      {
        k: '두 별', h: '구멍을 넓혀<br>별을 둘로 갈라 보세요', p: '빛은 망원경의 구멍을 지나면서도 퍼져요. 그래서 구멍이 작으면 가까운 두 별이 하나로 뭉쳐 보여요. 렌즈 위의 손잡이를 끌어 보세요.',
        s: {a: 4, lam: 600}, show: ['r', 'W'], lit: [], fix: 1, ui: {star: 1}, need: m => m.mem.D >= 10 && !m.hold,
        a: {h: '구멍이 클수록<br>가까운 두 별을 갈라 봐요', ui: {star: 1}, show: ['r', 'W'], p: '구멍이 크면 빛이 덜 퍼져서 별 하나하나가 또렷해요. 천문대가 점점 더 큰 망원경을 만드는 까닭이에요. 공기의 흔들림은 빼고 그렸어요.'},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const r = M.ratio(s.a, s.lam); return `틈이 파장의 ${num(r, 1)}배면<br>${r > 9 ? '거의 곧게 가요' : r > 4 ? '조금 퍼져요' : '넓게 퍼져요'}`; }, p: '틈의 손잡이를 끌거나 빛의 색을 바꿔 보세요. 틈과 물결의 비율은 실제와 같게 그렸어요.',
        s: {a: 2.5, lam: 600}, b: {a: 4, lam: 600}, ui: {ghost: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '더 가는 머리카락에 비추면<br>옆으로 퍼진 빛은 어떻게 될까요?', p: '머리카락에 레이저를 비춰도 틈처럼 빛이 양옆으로 퍼져요. 굵은 머리카락과 견주어 보세요.',
            s: {a: 4, lam: 650}, show: [], keep: 1, lit: [], fix: 1, ui: {hair: 1}, after: {done: 1}, ask: ['더 넓게 퍼진다', '더 좁게 모인다', '똑같이 퍼진다'], ok: 0,
            yes: '맞았어요. 더 넓게 퍼져요', yp: '가늘수록 파장에 가까워져서 넓게 퍼져요. 퍼진 폭을 재면 거꾸로 머리카락의 굵기를 알 수 있어요.',
            why: ['', '가는 만큼 그림자도 좁아진다고 본 것이에요. 틈을 좁혔을 때 밝은 띠는 어떻게 됐나요?', '굵기가 달라지면 파장의 몇 배인지도 달라져요.'],
          },
          {
            h: '빨간빛의 밝은 띠를<br>10 cm보다 넓게 벌려 보세요', p: '파장 700 nm인 빨간빛이에요. 틈의 폭만 바꿀 수 있어요.',
            s: {a: 5, lam: 700}, b: {a: 5, lam: 700}, show: ['r', 'W'], fix: ['lam'], ui: {k: 1}, btn: '확인', ok: m => M.width(m.s.a, m.s.lam) > 10,
            yes: ({s}) => `맞았어요. 틈이 파장의 ${num(M.ratio(s.a, s.lam), 1)}배예요`, yp: '틈이 파장에 가까워질수록 급하게 넓어져요. 물결이 거의 둥글게 번지는 것이 보이지요.',
            no: ({s}) => `지금은 ${num(M.width(s.a, s.lam), 1)} cm예요. 틈이 파장에 더 가까워지게 해 보세요.`,
          },
          {
            h: 'CD에 무지개가<br>보이는 까닭은 무엇일까요?', p: 'CD에는 아주 가는 홈이 1.6 μm마다 촘촘하게 나 있어요.',
            s: {a: 1.5, lam: 600}, show: [], keep: 1, lit: [], fix: 1, ui: {cd: 1}, after: {done: 1}, ask: ['무지개 물감이 칠해져서', '홈에서 퍼진 빛이 겹쳐서', '유리처럼 투명해서'], ok: 1,
            yes: '맞았어요. 퍼진 빛이 겹쳐요', yp: '홈마다 퍼진 빛이 겹치면 색마다 서로 세지는 방향이 달라요. 그래서 기울일 때마다 다른 색이 보여요. 카드의 홀로그램에도 이런 가는 무늬가 새겨져 있어요.',
            why: ['물감이라면 기울여도 색이 바뀌지 않아요.', '', '투명한 판이라면 빛이 그냥 지나가요. 홈의 간격이 파장과 비슷하다는 점을 떠올려 보세요.'],
          },
          {
            h: '전파로 별을 또렷하게 보려면<br>접시는 어떻게 만들어야 할까요?', p: '별에서 오는 전파는 파장이 빛보다 수만 배 넘게 길어요.',
            s: {a: 4, lam: 600}, show: [], keep: 1, lit: [], fix: 1, ui: {dish: 1}, after: {done: 1}, ask: ['아주 크게 만든다', '아주 작게 만든다', '크기는 상관없다'], ok: 0,
            yes: '맞았어요. 아주 커야 해요', yp: '파장이 길면 더 많이 퍼져요. 구멍도 그만큼 커야 파장의 몇 배인지가 커져서 덜 퍼져요. 여러 접시를 멀리 늘어놓아 하나처럼 쓰기도 해요.',
            why: ['', '구멍이 작으면 더 넓게 퍼져서 두 별이 뭉쳐 보여요.', '두 별을 가르려면 구멍이 파장보다 훨씬 커야 했어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (m.ui.k) { const G = geo(m); return [{id: 'a', x: G.xw, y: G.cy - m.s.a * G.z / 2, r: 32}]; }
      if (m.ui.star) { const G = starGeo(m); return [{id: 'D', x: G.lx, y: G.cy - (m.mem.D || 4) * G.kD / 2 - (m.small ? 3 : 6), r: 36}]; }
      return [];
    },
    pull(m, id, x, y) {
      if (id === 'a') { const G = geo(m); m.set({a: clamp(round((G.cy - y) * 2 / G.z * 2) / 2, 1, 8)}, 'a'); }
      else { const G = starGeo(m); m.mem.D = clamp(round((G.cy - y - (m.small ? 3 : 6)) * 2 / G.kD), 3, 16); m.dirty = true; }
    },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.two) twoSlits(g, w, h, m); else if (ui.why) whyScene(g, w, h, m); else if (ui.tri) colors(g, w, h, m); else if (ui.door) door(g, w, h, m); else if (ui.star) stars(g, w, h, m);
      else if (ui.hair) hair(g, w, h, m); else if (ui.cd) disc(g, w, h, m); else if (ui.dish) dish(g, w, h, m); else slitLab(g, w, h, m);
    },
  };

  /* ── 2. 비누막 ── */
  const TH = s => M.thick(s.T, s.y), LUT = Array.from({length: 420}, (_, i) => M.color(i * 4)), shade = t => LUT[clamp(round(t / 4), 0, 419)];
  const fgeo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), top = A.y0 + (small ? 2 : 14), bot = h - (small ? 6 : 22), H = bot - top, fw = small ? 112 : 226, pad = small ? 12 : 26;
    return {x0, x1, top, bot, H, fw, fx: x0 + pad, fy: top + pad, W: fw - pad * 2, HH: H - pad * 2, rx: x0 + fw + (small ? 8 : 20)};
  };
  /* 테에 세운 비누막을 검은 종이 앞에서 본 모습 */
  const filmFace = (g, m, G, o = {}) => {
    const {small, s} = m, {x0, top, fw, H, fx, fy, W, HH} = G, cols = 40, rows = small ? 90 : 170;
    card(g, x0, top, fw, H, small ? 8 : 12, '#1b2029');
    const cv = sheets.film = sheets.film || el('canvas'); if (cv.width !== cols || cv.height !== rows) { cv.width = cols; cv.height = rows; }
    const q = cv.getContext('2d'), I = q.createImageData(cols, rows), D = I.data, t = still ? 0 : m.t;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const u = i / cols, v = j / rows, wob = .012 * sin(u * 9 + v * 7 - t * .8) + .009 * sin(u * 17 - v * 11 + t * .55), c = shade(M.thick(s.T, max(0, v + wob * min(1, v * 9)) * M.TALL)), k = (j * cols + i) * 4;
      D[k] = c[0] * .94; D[k + 1] = c[1] * .94; D[k + 2] = c[2] * .94; D[k + 3] = 255;
    }
    q.putImageData(I, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(cv, fx, fy, W, HH);
    g.beginPath(); g.roundRect(fx - 2, fy - 2, W + 4, HH + 4, 5); g.strokeStyle = '#b9c4cf'; g.lineWidth = small ? 3 : 5; g.setLineDash([]); g.stroke();
    if (o.P) {
      const y = fy + s.y / M.TALL * HH;
      pen.line(g, [[fx, y], [fx + W, y]], 'rgba(0,0,0,.45)', 4); pen.line(g, [[fx, y], [fx + W, y]], '#fff', 1.8, [5, 4]);
      if (o.k) pen.knob(g, fx + W / 2, y, THICK, 'y', m.hot === 'y' || m.hold === 'y', small ? 10 : 13); else pen.dot(g, fx + W / 2, y, small ? 4 : 6, '#fff');
    }
  };
  /* 두 빛과 그 합. 앞면에서 되돌아온 빛은 뒤집혀 있다 */
  const pair = (g, m, x, y, W, H, t, lam, o = {}) => {
    const {small} = m, c = hue(lam), wl = lam / 1000 * (small ? 62 : 150), k = still ? .6 : m.t * 1.6, lab = small ? 0 : 74, X1 = x + lab, W1 = (W - lab) * .56, X2 = X1 + W1 + (small ? 18 : 44), W2 = x + W - X2, am = H * .3, cy = y + H / 2;
    const one = d => sin(d / wl * TAU - k), A = d => -one(d), B = d => sin((d / wl - M.path(t) / lam) * TAU - k), draw = (x0, L, f, col, wd, ds) => pen.line(g, Array.from({length: 71}, (_, i) => [x0 + L * i / 70, cy - f(L * i / 70) * am]), col, wd, ds);
    if (!small) pen.text(g, o.name, x, cy, 16, {al: 'left', halo: 0, w: 600, c: deep(lam)});
    pen.line(g, [[X1, cy], [X1 + W1, cy]], '#dbe3ea', 1.2); pen.line(g, [[X2, cy], [X2 + W2, cy]], '#dbe3ea', 1.2);
    draw(X1, W1, A, css(c), small ? 2 : 3); draw(X1, W1, B, css(c.map(v => round(v * .55))), small ? 2 : 3, [6, 4]);
    pen.text(g, '=', X1 + W1 + (small ? 9 : 22), cy, small ? 15 : 22, {halo: 0, c: C.soft, w: 600});
    draw(X2, W2, d => (A(d) + B(d)) / 2 * 1.35, ink(c), small ? 3 : 5);
  };
  /* 막을 크게 자른 모습 */
  const cut = (g, m, x, y, W, H, t, o = {}) => {
    const {small, fs} = m, th = clamp(t * (small ? .055 : .12), small ? 3 : 4, W * .2), fx = x + W * (small ? .61 : .62), a = y + H * .2, b = y + H * .5, c = y + H * .82, col = '#d9930d', wd = small ? 2.6 : 4.4;
    pen.box(g, fx, y, th, H, 2, 'rgba(120,180,225,.42)'); pen.line(g, [[fx, y], [fx, y + H]], '#5b93bf', 1.8); pen.line(g, [[fx + th, y], [fx + th, y + H]], '#5b93bf', 1.8);
    const L = W * (small ? .24 : .28);
    pen.arrow(g, fx - L, a, fx - 2, b - (small ? 6 : 14), col, wd);
    pen.arrow(g, fx - 2, b - (small ? 6 : 14), fx - L, c - (small ? 16 : 40), FLIP, wd);
    pen.line(g, [[fx, b - (small ? 6 : 14)], [fx + th, b]], col, wd * .8); pen.line(g, [[fx + th, b], [fx, b + (small ? 6 : 14)]], THICK, wd * .8);
    pen.arrow(g, fx - 2, b + (small ? 6 : 14), fx - L, c + (small ? 6 : 6), THICK, wd);
    pen.text(g, small ? '앞면: 뒤집힘' : '앞면에서: 뒤집힘', fx - L - (small ? 4 : 8), c - (small ? 16 : 40), small ? 13 : 15, {al: 'right', w: 600, c: FLIP});
    pen.text(g, small ? '뒷면: 그대로' : '뒷면에서: 그대로', fx - L - (small ? 4 : 8), c + (small ? 6 : 6), small ? 13 : 15, {al: 'right', w: 600, c: THICK});
    pen.chip(g, `${num(t)} nm`, fx + th + (small ? 8 : 16), y + H * .5, fs, {al: 'left', c: THICK, W: m.w});
    if (!small) { pen.text(g, '공기', fx - 26, y + 12, 14, {halo: 0, c: C.soft}); pen.text(g, '공기', fx + th + 30, y + 12, 14, {halo: 0, c: C.soft}); }
  };
  const film = (g, w, h, m) => {
    const {small, s, ui, fs} = m, G = fgeo(m), t = TH(s), {rx, x1, top, H} = G, W = x1 - rx;
    filmFace(g, m, G, {P: ui.P, k: ui.k});
    if (ui.side) {
      /* 옆에서 본 막: 두께만 크게 부풀렸다 */
      card(g, rx, top, W, H, small ? 8 : 12);
      const cx = rx + W * (small ? .3 : .36), y0 = G.fy, HH = G.HH, k = small ? .06 : .14, X = v => M.thick(s.T, v * M.TALL) * k;
      pen.area(g, [[cx - X(0) - 1, y0], [cx + X(0) + 1, y0], [cx + X(1), y0 + HH], [cx - X(1), y0 + HH]], 'rgba(120,180,225,.55)');
      for (const q of [-1, 1]) pen.line(g, [[cx + q * (X(0) + 1), y0], [cx + q * X(1), y0 + HH]], '#5b93bf', small ? 1.8 : 2.6);
      for (let i = 0; i < 9; i++) { const v = still ? i / 9 : (i / 9 + m.t * .06) % 1, x = cx + ((i * 37 % 11) / 11 - .5) * X(v) * 1.3; pen.arrow(g, x, y0 + v * (HH - 16), x, y0 + v * (HH - 16) + (small ? 10 : 17), 'rgba(48,112,170,.75)', small ? 1.6 : 2.4); }
      pen.box(g, cx - (small ? 26 : 60), y0 - (small ? 4 : 7), small ? 52 : 120, small ? 5 : 8, 2, '#9fabb7'); pen.box(g, cx - (small ? 26 : 60), y0 + HH - 1, small ? 52 : 120, small ? 5 : 8, 2, '#9fabb7');
      for (const v of [.12, .5, .92]) { const y = y0 + HH * v; pen.line(g, [[cx + X(v) + 3, y], [cx + (small ? 40 : 118), y]], '#9aa7b3', 1.3, [3, 3]); pen.chip(g, `${num(M.thick(s.T, v * M.TALL))} nm`, cx + (small ? 42 : 124), y, small ? 13 : 17, {al: 'left', c: THICK, W: w}); }
      if (!small) pen.text(g, '옆에서 본 막 (두께만 크게)', rx + W - 14, top + 20, 14, {al: 'right', halo: 0, c: C.soft});
      return;
    }
    if (!ui.wave) {
      /* 막의 색을 옆에 크게 */
      if (!small) {
        const c = shade(M.thick(s.T, .15 * M.TALL * .2)), list = [.03, .3, .6, .95];
        list.forEach((v, i) => { const y = top + H * (i + .5) / 4, q = shade(M.thick(s.T, v * M.TALL)), y1 = G.fy + G.HH * v; pen.line(g, [[G.x0 + G.fw - 24, y1], [rx + 30, y]], '#a9b5c0', 1.6); pen.dot(g, rx + 66, y, 40, '#fff'); pen.dot(g, rx + 66, y, 35, css(q)); const hide = ui.hide && !i; if (hide) { pen.dot(g, rx + 66, y, 35, '#eef2f6'); pen.text(g, '?', rx + 66, y, 34, {halo: 0, c: '#8fa5bb', w: 600}); } pen.text(g, hide ? '맨 위는?' : M.name(q), rx + 122, y, 19, {al: 'left', w: 600, c: hide ? C.ink : C.ink}); });
      } else {
        [.03, .3, .6, .95].forEach((v, i) => { const y = top + H * (i + .5) / 4, q = shade(M.thick(s.T, v * M.TALL)), y1 = G.fy + G.HH * v, hide = ui.hide && !i; pen.line(g, [[G.x0 + G.fw - 11, y1], [rx + 18, y]], '#a9b5c0', 1.4); pen.dot(g, rx + 34, y, 21, '#fff'); pen.dot(g, rx + 34, y, 18, hide ? '#eef2f6' : css(q)); if (hide) pen.text(g, '?', rx + 34, y, 20, {halo: 0, c: '#8fa5bb', w: 600}); pen.text(g, hide ? '맨 위는?' : M.name(q), rx + 64, y, 14.5, {al: 'left', w: 600}); });
      }
      return;
    }
    const rowsN = ui.one ? 1 : 3, ch = small ? (ui.one ? 118 : 88) : H * (ui.one ? .52 : .42);
    card(g, rx, top, W, H, small ? 8 : 12);
    cut(g, m, rx + (small ? 6 : 16), top + (small ? 6 : 14), W - (small ? 12 : 32), ch - (small ? 10 : 20), t);
    const L = ui.one ? [[532, '초록빛']] : COL, y0 = top + ch + (small ? 14 : 26), rh = (top + H - y0 - (small ? 4 : 10)) / rowsN, X = rx + (small ? 8 : 20), WW = W - (small ? 16 : 40);
    pen.text(g, small ? '앞면 실선 · 뒷면 점선' : '앞면(실선)과 뒷면(점선)에서 온 빛', X + (small ? 0 : 74), y0 - (small ? 8 : 12), small ? 13 : 14, {al: 'left', halo: 0, c: C.soft});
    pen.text(g, '더하면', X + WW, y0 - (small ? 8 : 12), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
    L.forEach(([l, n], i) => pair(g, m, X, y0 + rh * i, WW, min(rh, 100), t, l, {name: n}));
  };
  /* 줄로 보는 뒤집힘 */
  const ropes = (g, w, h, m) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 30), top = A.y0 + (small ? 2 : 14), H = h - (small ? 6 : 24) - top, rh = H / 2, T = 5.2, t = still ? 3.9 : m.t % T;
    [['끝을 묶은 줄', '뒤집혀 돌아와요', -1, FLIP, '빛의 앞면'], ['끝이 자유로운 줄', '그대로 돌아와요', 1, THICK, '빛의 뒷면']].forEach(([a, b, q, c, d], i) => {
      const y = top + rh * i, cy = y + rh * (small ? .56 : .6), X0 = x0 + (small ? 26 : 58), X1 = x1 - (small ? 24 : 58), L = X1 - X0, am = rh * .24, wd = L * .085, v = L / 2, u = (t - .3) * v, bump = (x, p) => am * Math.exp(-(((x - p) / wd) ** 2)), f = x => bump(x, u) + q * bump(x, 2 * L - u);
      card(g, x0, y + (small ? 2 : 4), x1 - x0, rh - (small ? 5 : 12), small ? 8 : 12);
      const end = f(L);
      pen.line(g, Array.from({length: 121}, (_, j) => [X0 + L * j / 120, cy - f(L * j / 120)]), '#8a6a46', small ? 3.4 : 6);
      if (q < 0) { pen.box(g, X1, cy - rh * .27, small ? 9 : 18, rh * .54, 3, '#8d99a6'); pen.dot(g, X1, cy, small ? 4 : 7, '#4f5c69'); }
      else { pen.line(g, [[X1, cy - rh * (small ? .4 : .42)], [X1, cy + rh * .3]], '#8d99a6', small ? 3 : 5); g.beginPath(); g.arc(X1, cy - end, small ? 5 : 9, 0, 7); g.strokeStyle = '#d5a12c'; g.lineWidth = small ? 3 : 5; g.setLineDash([]); g.stroke(); }
      /* 줄을 흔드는 손 */
      const hy = cy - f(0); pen.box(g, X0 - (small ? 20 : 42), hy - (small ? 6 : 11), small ? 22 : 46, small ? 12 : 22, small ? 6 : 11, '#f0c39c'); pen.box(g, X0 - (small ? 26 : 58), hy - (small ? 7 : 13), small ? 12 : 26, small ? 14 : 26, 4, '#5aa9dc');
      pen.text(g, a, x0 + (small ? 9 : 20), y + (small ? 15 : 28), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600});
      if (u > L * 1.25 || still) { const px = X0 + 2 * L - u; pen.chip(g, b, clamp(px, X0 + 60, X1 - 70), cy + q * (small ? 16 : 28), small ? 13 : fs, {c, W: w}); }
      pen.chip(g, d, x1 - (small ? 7 : 18), y + (small ? 15 : 28), small ? 13 : 15, {al: 'right', c});
    });
  };
  /* 유리창과 비누막의 두께 */
  const pane = (g, w, h, m) => {
    const {A, small, ui, fs} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 30), top = A.y0 + (small ? 4 : 16), H = h - (small ? 8 : 26) - top, W = x1 - x0, ww = W * (small ? .44 : .42);
    pen.box(g, x0, top, ww, H, 6, '#c99e6b');
    const p = small ? 8 : 16; pen.fade(g, x0 + p, top + p, ww - p * 2, H - p * 2, '#bcdcf4', '#eaf5fb'); g.save(); g.beginPath(); g.rect(x0 + p, top + p, ww - p * 2, H - p * 2); g.clip();
    for (const [x, y, r] of [[.25, .3, .13], [.38, .27, .16], [.52, .31, .12]]) pen.dot(g, x0 + ww * x, top + H * y, ww * r, 'rgba(255,255,255,.9)'); pen.dot(g, x0 + ww * .3, top + H * 1.1, ww * .5, '#a9cf8f'); pen.dot(g, x0 + ww * .8, top + H * 1.14, ww * .5, '#93bf7c');
    pen.area(g, [[x0 + ww * .1, top + H], [x0 + ww * .5, top], [x0 + ww * .64, top], [x0 + ww * .24, top + H]], 'rgba(255,255,255,.28)'); g.restore();
    pen.box(g, x0 + ww / 2 - p / 3, top, p / 1.5, H, 2, '#c99e6b');
    const X = x0 + ww + (small ? 12 : 30), cw = x1 - X; card(g, X, top, cw, H, small ? 8 : 12);
    /* 색마다 세지는지 지워지는지를 두께 둘로 */
    [['비누막 300 nm', 300], ['유리창 3 mm', 40000]].forEach(([t, th], i) => {
      const y = top + H * i / 2, bx = X + (small ? 8 : 20), bw = cw - (small ? 16 : 40), by = y + H * .5 - (small ? 12 : 22), bh = H * .5 - (small ? 46 : 92), hid = i && !ui.done;
      pen.text(g, t, bx, y + (small ? 15 : 28), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600});
      const n = small ? 60 : 110; if (hid) pen.text(g, '?', bx + bw / 2, by - bh / 2, small ? 26 : 44, {halo: 0, c: '#8fa5bb', w: 600});
      else for (let j = 0; j < n; j++) { const l = mix(430, 690, j / (n - 1)), v = i ? sin(PI * 2 * 1.33 * th * .23 / l) ** 2 : M.film(th, l); g.fillStyle = css(hue(l), .92); g.fillRect(bx + bw * j / n, by - bh * v, bw / n + .4, bh * v); }
      pen.line(g, [[bx, by], [bx + bw, by]], '#9aa7b3', 1.6);
      if (!hid) pen.chip(g, i ? '섞이면 흰빛' : '초록이 남아요', bx + bw, y + (small ? 15 : 28), small ? 13 : 15, {al: 'right', c: i ? C.ink : C.green});
    });
  };
  /* 카드의 홀로그램 */
  const holo = (g, w, h, m) => {
    const {A, small, ui} = m, cx = (A.x0 + w) / 2 - (small ? 40 : ui.done ? 120 : 0), cy = (A.y0 + h) / 2, W = small ? 200 : 380, H = W * .62, t = still ? .5 : m.t, tl = sin(t * .9);
    g.save(); g.translate(cx, cy); g.transform(1, tl * .07, 0, 1, 0, 0); g.scale(.92 + .06 * cos(t * .9), 1);
    g.shadowColor = 'rgba(30,50,90,.28)'; g.shadowBlur = 18; g.shadowOffsetY = 8; const s = g.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2); s.addColorStop(0, '#5d86c6'); s.addColorStop(1, '#3d5f9c'); pen.box(g, -W / 2, -H / 2, W, H, W * .045, s); g.shadowColor = 'transparent';
    pen.box(g, -W * .42, -H * .16, W * .13, H * .17, 4, '#e2c06c'); for (let i = 0; i < 4; i++) pen.box(g, -W * .42 + i * W * .19, H * .16, W * .15, H * .07, 3, 'rgba(255,255,255,.75)'); pen.box(g, -W * .42, H * .31, W * .34, H * .055, 3, 'rgba(255,255,255,.55)');
    const hx = W * .3, hy = -H * .14, r = W * .12, q = g.createLinearGradient(hx - r, hy - r, hx + r, hy + r); for (let i = 0; i <= 6; i++) q.addColorStop(i / 6, css(hue(430 + 250 * ((i / 6 + tl * .3 + 1) % 1)).map(v => round(mix(v, 255, .5)))));
    pen.box(g, hx - r, hy - r, r * 2, r * 2, 6, q);
    /* 떠 보이는 새 */
    g.translate(hx + tl * r * .16, hy); g.fillStyle = 'rgba(40,60,100,.62)'; g.beginPath(); g.moveTo(-r * .72, -r * .12); g.quadraticCurveTo(-r * .28, -r * .62, 0, 0); g.quadraticCurveTo(r * .28, -r * .62, r * .72, -r * .12); g.quadraticCurveTo(r * .26, -r * .18, r * .06, r * .34); g.lineTo(-r * .06, r * .34); g.quadraticCurveTo(-r * .26, -r * .18, -r * .72, -r * .12); g.fill();
    g.restore();
    if (ui.done) {
      const w2 = small ? 128 : 250, x = w - w2 - (small ? 6 : 26), y = A.y0 + (small ? 8 : 24), h2 = small ? 150 : 270; card(g, x, y, w2, h2);
      pen.text(g, small ? '새겨진 무늬' : '크게 보면 간섭무늬', x + w2 / 2, y + (small ? 15 : 24), small ? 13 : 16, {halo: 0, w: 600});
      g.save(); g.beginPath(); g.rect(x + (small ? 8 : 16), y + (small ? 27 : 44), w2 - (small ? 16 : 32), h2 - (small ? 35 : 60)); g.clip();
      for (let i = 1; i < 44; i++) for (const [a, b] of [[x - w2 * .4, y + h2 * .3], [x + w2 * 1.3, y + h2 * .9]]) { g.beginPath(); g.arc(a, b, i * (small ? 6 : 10), 0, 7); g.strokeStyle = 'rgba(50,70,110,.34)'; g.lineWidth = small ? 2.4 : 4; g.setLineDash([]); g.stroke(); }
      g.restore();
    }
  };
  const swatch = (g, w, h, m) => {
    const n = 90, A = soap.n[m.act], x0 = 6, W = w - 12, y = h * .34, H = h * .4;
    for (let i = 0; i < n; i++) { g.fillStyle = css(shade(TH({...m.s, [m.act]: mix(A.min, A.max, (i + .5) / n)}))); g.fillRect(x0 + W * i / n, y, W / n + .6, H); }
    const x = x0 + W * (m.s[m.act] - A.min) / (A.max - A.min); pen.line(g, [[x, y - 6], [x, y + H + 6]], '#fff', 5); pen.line(g, [[x, y - 6], [x, y + H + 6]], C.ink, 2.4);
  };
  const soap = {
    k: '비누막', nick: '세워 둔 비누막', s: {T: 12, y: 3.6}, b: {T: 12, y: 3.6}, act: 'y', cols: '1fr 1fr 1.1fr 1.15fr',
    n: {
      T: {i: 1, at: [0, 0], n: '세워 둔 시간', u: '초', min: 2, max: 40, step: 1, x0: 2, c: TIME, tag: () => ''},
      y: {i: 1, at: [0, 1], n: '위에서 내려온 자리', u: 'cm', d: 1, min: 0, max: 6, step: .1, x0: 0, c: '#2f6fa8', tag: () => ''},
      t: {at: [1, .5], n: '막의 두께', u: 'nm', c: THICK, tag: () => '', f: TH, e: () => '아래로 갈수록 두꺼워요'},
      P: {at: [2, .5], n: '뒷면에 다녀온 길', u: 'nm', c: WAY, tag: () => '', f: s => M.path(TH(s)), e: s => `2 × 1.33 × ${tint(THICK, num(TH(s)) + ' nm')}`},
      C: {at: [3, .5], n: '보이는 색', c: C.ink, col: s => ink(shade(TH(s))), f: s => TH(s), fmt: v => M.name(shade(v)), tag: () => '', e: s => (TH(s) < 24 ? '모든 색이 지워졌어요' : '지워지고 남은 색이에요'), pic: swatch},
    },
    l: [['T', 't'], ['y', 't'], ['t', 'P', '왕복'], ['P', 'C', '색마다 어긋남이 달라요']],
    steps: [
      {
        k: '예상', h: '비누막을 세워 두면 맨 위는<br>마지막에 어떤 색이 될까요?', p: '검은 종이 앞에 비누막을 세우고 흰빛을 비췄어요. 물이 흘러내리면서 색 띠가 아래로 내려가요.',
        s: {T: 3, y: .1}, show: [], fix: 1, ui: {hide: 1}, ask: ['가장 밝은 흰색', '진한 빨간색', '새까만 색'],
        a: {h: '맨 위부터<br>까맣게 변해요', s: {T: 36}, show: ['C'], ui: {}, p: ['얇으면 빛이 잘 되돌아올 것 같지요. 그런데 맨 위는 뒤의 검은 종이만 보여요.', '빨간 띠는 지나가 버리고, 맨 위에는 아무 색도 남지 않아요.', '맞아요. 막은 아직 있는데 되돌아온 빛이 없어요. 왜 그럴까요?']},
        go: '왜 까맣게 될까요?',
      },
      {
        k: '두께', h: '물이 흘러내려<br>위부터 얇아져요', p: '시간이 지날수록 막 전체가 얇아지고, 맨 위는 거의 0에 가까워져요. 아래쪽도 머리카락 굵기의 100분의 1쯤이에요. 시간 막대를 옮겨 보세요.',
        s: {T: 12, y: 3.6}, act: 'T', show: ['t'], lit: ['T', 'y', 't'], fix: ['y'], ui: {side: 1},
      },
      {
        k: '뒤집힘', h: '끝을 묶은 줄에서는<br>물결이 뒤집혀 돌아와요', p: '빛도 그래요. 공기에서 물을 만나는 앞면에서는 뒤집혀 되돌아오고, 물에서 공기를 만나는 뒷면에서는 그대로 되돌아와요.',
        s: {T: 12, y: 3.6}, show: ['t'], lit: [], fix: 1, ui: {rope: 1},
      },
      {
        k: '까만 띠', h: '길은 같은데 하나만 뒤집혀<br>모든 색이 지워져요', p: '맨 위는 너무 얇아서 뒷면에 다녀온 길이 거의 0이에요. 한쪽만 뒤집혀 있으니 마루와 골이 만나요. 빨강, 초록, 파랑이 모두 지워져 까맣게 보여요.',
        s: {T: 36, y: .1}, show: ['t', 'P', 'C'], lit: ['t', 'P', 'C'], fix: 1, ui: {wave: 1, P: 1},
      },
      {
        k: '색', h: '두께가 300 nm면<br>초록빛이 가장 세져요', p: '초록빛은 한 파장 반을 다녀오면서 뒤집힌 만큼이 메워져 마루끼리 만나요. 빨강과 파랑은 어긋나서 약해져요. 그래서 이 자리는 초록으로 보여요.',
        s: {T: 12, y: 3.6}, lit: ['t', 'P', 'C'], fix: 1, ui: {wave: 1, P: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `두께 ${num(TH(s))} nm인 곳은<br>${M.name(shade(TH(s)))}으로 보여요`, p: '막 위의 손잡이를 끌거나 시간을 바꿔 보세요. 얇아지는 빠르기는 모형으로 정한 값이에요.',
        s: {T: 10, y: 2}, ui: {wave: 1, P: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '비눗방울 꼭대기에 까만 점이<br>생기면 곧 어떻게 될까요?', p: '물은 계속 아래로 흘러내리고 있어요.',
            s: {T: 34, y: .2}, show: [], keep: 1, lit: [], fix: 1, ui: {}, after: {side: 1}, ask: ['두꺼워져 색이 짙어진다', '너무 얇아져 곧 터진다', '굳어서 단단해진다'], ok: 1,
            yes: '맞았어요. 곧 터져요', yp: '까만 곳은 막이 빛의 파장보다 훨씬 얇다는 뜻이에요. 가장 약한 곳이라 여기서 터지기 쉬워요.',
            why: ['까만색은 막이 아주 얇을 때 나타나요. 물은 어느 쪽으로 흐르나요?', '', '까만 것은 굳어서가 아니라 되돌아온 빛이 서로 지워졌기 때문이에요.'],
          },
          {
            h: '초록빛끼리 꼭 맞게 겹치는<br>가장 얇은 자리를 찾아보세요', p: '초록빛 하나만 보고 있어요. 막 위의 손잡이를 끌어 두 빛의 마루를 맞춰 보세요.',
            s: {T: 14, y: 3.4}, b: {T: 14, y: 3.4}, show: ['t', 'P'], lit: ['y', 't', 'P'], fix: ['T'], ui: {wave: 1, one: 1, P: 1, k: 1}, btn: '확인', ok: m => abs(TH(m.s) - 100) < 9,
            yes: '맞았어요. 두께가 100 nm쯤이에요', yp: '왕복한 길이 초록빛의 반 파장인 266 nm쯤이에요. 뒤집힌 반 파장과 합쳐 꼭 한 파장이 되니 마루끼리 만나요.',
            no: ({s}) => (TH(s) > 109 && M.film(TH(s), 532) > .9 ? '여기도 꼭 맞지만 더 얇은 자리가 있어요. 위로 더 끌어 보세요.' : TH(s) < 91 ? '너무 얇아서 다 메워지지 않았어요. 조금 아래로 내려 보세요.' : '두 빛의 마루가 아직 어긋나 있어요. 더한 물결이 가장 높아지게 해 보세요.'),
          },
          {
            h: '유리창도 앞뒤에서 빛이<br>되돌아오는데 왜 색이 없을까요?', p: '창유리의 두께는 3 mm쯤이에요. 비누막의 만 배예요.',
            s: {T: 12, y: 3.6}, show: [], keep: 1, lit: [], fix: 1, ui: {pane: 1}, after: {done: 1}, ask: ['유리는 빛을 되돌리지 않아서', '유리가 단단하게 굳어 있어서', '두꺼워서 모든 색이 고루 남아서'], ok: 2,
            yes: '맞았어요. 고루 섞여 흰빛이에요', yp: '두꺼우면 세지는 색과 지워지는 색이 아주 촘촘하게 번갈아 나와요. 눈에는 모두 섞여서 흰빛으로 보여요.',
            why: ['밤에 창문에 비친 방을 떠올려 보세요. 유리도 빛을 되돌려요.', '단단한 것과는 상관없어요. 다녀오는 길이 얼마나 긴지 생각해 보세요.', ''],
          },
          {
            h: '홀로그램은 왜 사진과 달리<br>입체로 보일까요?', p: '홀로그램은 물체에서 온 빛과 다른 레이저 빛을 겹쳐 그 간섭무늬를 새긴 것이에요.',
            s: {T: 12, y: 3.6}, show: [], keep: 1, lit: [], fix: 1, ui: {holo: 1}, after: {done: 1}, ask: ['빛이 어긋난 정도까지 새겨서', '사진을 여러 장 붙여서', '반짝이는 물감을 써서'], ok: 0,
            yes: '맞았어요. 어긋남까지 새겼어요', yp: '사진은 밝기만 담아요. 홀로그램은 물결이 얼마나 어긋나 왔는지도 담아서 빛을 비추면 물체에서 오던 빛이 되살아나요. 베끼기 어려워 카드와 지폐에 써요.',
            why: ['', '여러 장을 붙이지 않아도 한 장의 무늬에서 되살아나요.', '물감은 간섭무늬를 만들지 못해요. 무엇을 새겼다고 했나요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = fgeo(m); return [{id: 'y', x: G.fx + G.W / 2, y: G.fy + m.s.y / M.TALL * G.HH, r: 40}]; },
    pull(m, id, x, y) { const G = fgeo(m); m.set({y: clamp(round((y - G.fy) / G.HH * M.TALL * 10) / 10, 0, 6)}, 'y'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m, '#e6eef9', '#f8fafe');
      if (ui.rope) ropes(g, w, h, m); else if (ui.pane) pane(g, w, h, m); else if (ui.holo) holo(g, w, h, m); else film(g, w, h, m);
    },
  };
  Flow.add('E21-01', {parts: [slit, soap]});
})();
