/* E35-02 별빛의 스펙트럼: 별의 대기가 삼킨 색이 검은 선으로 남는다. 선의 자리로 원소를 알아내고, 진하기에는 온도까지 들어 있다.
   스펙트럼 띠의 가로는 파장(nm). 기체 층의 두께와 선의 굵기는 과장했다. 계산은 E35-02-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.E35_02, EL = M.EL;
  const {min, max, abs, round, floor, PI, sin, cos, atan2, sqrt, exp, log10} = Math;
  const INKBAND = '#14181f', GAS = C.blue, UP = '#6350b4', DIP = C.plum, HOT = '#c2442d', RDY = C.orange, RDYT = C.orangeT, MANY = C.green;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  /* 문제를 맞힌 뒤의 시각 */
  const since = m => m.t - ((m.mem && m.mem.t0) || 0), mark = m => { m.mem.t0 = m.t; };
  const seed = n => { let x = n * 9301 + 49297; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
  const raw = L => light.rgb(M.photon(L)), ink = L => light.dark(M.photon(L)), lit = L => raw(L).map(v => round(mix(v, 255, .12)));

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#eef2fb', '#fdfdff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 10, 0); s.addColorStop(0, 'rgba(253,253,255,1)'); s.addColorStop(1, 'rgba(253,253,255,0)'); g.fillStyle = '#fdfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 80, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 16), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,60,110,.14)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, 12, c); g.restore(); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  const HUE = [[3500, 244, 128, 66], [4500, 250, 168, 88], [5780, 255, 216, 104], [7000, 255, 243, 214], [9500, 226, 235, 255], [14000, 178, 203, 255], [22000, 140, 176, 255]];
  const hue = T => { let i = 0; while (i < HUE.length - 2 && T > HUE[i + 1][0]) i++; const a = HUE[i], b = HUE[i + 1], k = clamp((T - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(j => round(mix(a[j], b[j], k))); };
  const star = (g, x, y, r, T, z = 1.6) => { const c = hue(T); glow(g, x, y, r * z, c.join(), .55); const s = g.createRadialGradient(x - r * .2, y - r * .2, r * .1, x, y, r); s.addColorStop(0, '#fffef6'); s.addColorStop(.5, `rgb(${c.map(v => round(mix(v, 255, .25))).join()})`); s.addColorStop(1, `rgb(${c.join()})`); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = s; g.fill(); };
  const place = (x0, x1) => L => x0 + (x1 - x0) * (L - 382) / (720 - 382);
  /* 온도에 따른 이어진 빛의 세기 */
  const planck = (L, T) => 1 / ((L / 500) ** 5 * (exp(1.4388e7 / L / T) - 1)), peak = T => max(...[390, 450, 500, 550, 600, 650, 715].map(L => planck(L, T)));
  /* 스펙트럼 띠. o.cont 1 이면 이어진 무지개, o.lines 밝은 선, o.dark 검은 선 [[파장, 진하기]] */
  const band = (g, X, y, h, o, small) => {
    const x0 = X(382), x1 = X(720);
    g.save(); g.beginPath(); g.roundRect(x0, y, x1 - x0, h, small ? 4 : 7); g.fillStyle = INKBAND; g.fill(); g.clip();
    if (o.cont) { const s = g.createLinearGradient(x0, 0, x1, 0), T = o.T || 5800, P = peak(T); for (let i = 0; i <= 26; i++) { const L = 382 + 338 * i / 26, e = min(1, (L - 372) / 18, (736 - L) / 40) * mix(.45, 1, clamp(planck(L, T) / P, 0, 1)); s.addColorStop(i / 26, light.css(raw(L).map(v => round(v * e + 20 * (1 - e))), 1)); } g.fillStyle = s; g.fillRect(x0, y, x1 - x0, h); }
    for (const [L, a = 1] of o.lines || []) { if (a < .02) continue; const x = X(L), w = small ? 2.4 : 4, c = lit(L), s = g.createLinearGradient(x - w * 3, 0, x + w * 3, 0); s.addColorStop(0, light.css(c, 0)); s.addColorStop(.5, light.css(c, .5 * a)); s.addColorStop(1, light.css(c, 0)); g.fillStyle = s; g.fillRect(x - w * 3, y, w * 6, h); g.fillStyle = light.css(c, min(1, .2 + a * .8)); g.fillRect(x - w / 2, y, w, h); }
    for (const [L, a = 1] of o.dark || []) { if (a < .02) continue; const w = (small ? 1.5 : 2.6) + a * (small ? 1.6 : 3); g.fillStyle = `rgba(12,14,20,${min(1, .12 + a * .86)})`; g.fillRect(X(L) - w / 2, y, w, h); }
    g.restore();
  };
  /* 띠를 따라가며 선을 크게 보여 주는 돋보기 */
  const lens = (g, X, y, h, o, m) => {
    if (still) return;
    const {small} = m, at = X(key(m.t, [[0, 397], [1.2, 397], [2.4, 517.3], [3.7, 517.3], [4.8, 589.3], [6, 589.3], [7, 656.3], [8, 656.3], [9.6, 397]])), cy = y + h / 2, R = h / 2 + (small ? 2 : 3), z = 2.3, cx = max(at, X(382) + R - (small ? 2 : 0));
    pen.line(g, [[cx + R * .74, cy - R * .74], [cx + R * 1.35, cy - R * 1.35]], '#5a6671', small ? 6 : 11);
    pen.dot(g, cx, cy, R + (small ? 2.5 : 5), '#5a6671'); pen.dot(g, cx, cy, R, '#fff');
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); pen.dot(g, cx, cy, R, '#eef2fb'); g.translate(cx, cy); g.scale(z, z); g.translate(-at, -cy); band(g, X, y, h, o, small); g.restore();
  };
  const axis = (g, X, y, m, from = 400) => { const {small} = m, px = small ? 13 : 14; for (const L of [400, 500, 600, 700]) { if (L < from) continue; pen.line(g, [[X(L), y], [X(L), y + (small ? 3 : 5)]], '#9aa3b4', 1.4); pen.text(g, L === 700 ? '700 nm' : `${L}`, L === 700 ? X(720) : X(L), y + (small ? 11 : 16), px, {al: L === 700 ? 'right' : 'center', halo: 0, c: C.soft}); } };
  const darks = T => EL.flatMap((e, i) => e.L.map((L, j) => [L, M.deep(i, T) * (j ? .8 : 1)]));
  /* 망원경: (x, y) 는 렌즈 가운데, a 는 바라보는 방향 */
  const scope = (g, x, y, a, z) => { g.save(); g.translate(x, y); g.rotate(a); pen.box(g, -52 * z, -8 * z, 42 * z, 16 * z, 3 * z, '#51606f'); pen.box(g, -14 * z, -11 * z, 14 * z, 22 * z, 3 * z, '#3d4a57'); pen.box(g, -62 * z, -5 * z, 12 * z, 10 * z, 2 * z, '#2b353f'); g.beginPath(); g.ellipse(0, 0, 3 * z, 11 * z, 0, 0, 7); g.fillStyle = '#bcd9f2'; g.fill(); g.restore(); };
  const RAYS = [656.3, 589.3, 530, 486.1, 393.4], IDX = [0, 2, 4], EI = s => IDX[clamp(round(s.el), 0, 2)], L0 = s => EL[EI(s)].L[0];
  const eats = (s, L) => EL[EI(s)].L.some(q => abs(q - L) < 1.5);
  const cloudy = (g, x, y, rx, ry, m, n = 26) => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, 'rgba(106,150,220,.42)'); s.addColorStop(.7, 'rgba(106,150,220,.26)'); s.addColorStop(1, 'rgba(106,150,220,0)'); g.fillStyle = s; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); const d = seed(5); for (let i = 0; i < n; i++) { const a = d() * 7, r = sqrt(d()) * .82, j = still ? 0 : sin(m.t * 2 + i * 2) * 1.5; pen.ball(g, x + cos(a) * rx * r + j, y + sin(a) * ry * r, m.small ? 3 : 5, '#5b8ce0'); } };

  /* ── 1-1. 별빛을 나누면 ── */
  const split = (g, w, h, m, open) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, X = place(x0, x1), bh = small ? 46 : 92, by = y1 - bh - (small ? 20 : 34), cy = y0 + H * (small ? .24 : .25), r = small ? 24 : 54, sx = x0 + r * 1.5, px = x0 + W * .56, pr = small ? 21 : 42;
    star(g, sx, cy, r, 5780); pen.line(g, [[sx + r * 1.15, cy], [px - pr * .45, cy]], 'rgba(255,214,110,.9)', small ? 4 : 7);
    for (let i = 0; i < 40; i++) { const L = 390 + 320 * i / 40, a = X(L), b = X(L + 8) + .5; if (open) pen.area(g, [[px + pr * .3, cy + pr * .12], [a, by], [b, by]], light.css(raw(L), .34)); }
    if (!open) pen.area(g, [[px + pr * .3, cy + pr * .12], [X(390), by], [X(712), by]], 'rgba(140,150,180,.16)');
    const P = [[px, cy - pr], [px + pr * .95, cy + pr * .72], [px - pr * .95, cy + pr * .72]]; pen.area(g, P, 'rgba(200,220,242,.88)'); pen.line(g, [...P, P[0]], '#8fa9c6', small ? 1.4 : 2.2);
    /* 별에서 프리즘으로, 프리즘에서 띠로 가는 빛 */
    if (!still) {
      const a = sx + r * 1.2 + (small ? 14 : 26), b = px - pr * .6, q = [px + pr * .3, cy + pr * .3];
      [660, 540, 455].forEach((L, i) => { const f = (m.t * .3 + i / 3) % 1; light.packet(g, mix(a, b, f), cy, 0, M.photon(L), m.t, small); });
      [418, 455, 505, 545, 612, 690].forEach((L, i) => {
        const f = (m.t * .34 + [.1, .62, .35, .85, .5, 0][i]) % 1, e = [X(L), by - (small ? 6 : 10)], x = mix(q[0], e[0], mix(.12, 1, f)), y = mix(q[1], e[1], mix(.12, 1, f));
        if (open) light.packet(g, x, y, Math.atan2(e[1] - q[1], e[0] - q[0]), M.photon(L), m.t, 1); else pen.dot(g, x, y, small ? 2.4 : 4, 'rgba(110,122,150,.6)');
      });
    }
    if (open) { band(g, X, by, bh, {cont: 1, dark: darks(5800)}, small); lens(g, X, by, bh, {cont: 1, dark: darks(5800)}, m); } else { pen.box(g, x0, by, W, bh, small ? 4 : 7, '#2a313c'); pen.text(g, '?', (x0 + x1) / 2, by + bh / 2, small ? 30 : 56, {halo: 0, c: '#fff', w: 600}); }
    axis(g, X, by + bh + 2, m); pen.text(g, '별', sx, cy + r + (small ? 12 : 22), small ? 13 : 16, {w: 600}); pen.text(g, '프리즘', px + pr * 1.1, cy - pr * .3, small ? 13 : 16, {al: 'left', w: 600});
  };
  /* 1-2. 빽빽한 안쪽, 성긴 바깥쪽 */
  const dense = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, bh = small ? 34 : 62, px = small ? 13 : 16;
    [0, 1].forEach(i => {
      const x = x0 + (W + gap) * i, bx = x + (small ? 8 : 18), bw = W - (small ? 16 : 36), ty = y0 + (small ? 26 : 50), th = H - bh - (small ? 62 : 112), by = ty + th + (small ? 8 : 16), n = i ? 9 : small ? 90 : 120, d = seed(i ? 8 : 3), r = small ? 5 : 9;
      card(g, x, y0, W, H); pen.text(g, i ? '성긴 바깥쪽' : '빽빽한 안쪽', x + W / 2, y0 + (small ? 13 : 26), fs, {halo: 0, w: 600});
      g.save(); g.beginPath(); g.roundRect(bx, ty, bw, th, 8); g.clip(); pen.box(g, bx, ty, bw, th, 8, i ? '#edf3fc' : '#ffe9bd');
      for (let k = 0; k < n; k++) { const f = still ? 0 : m.t * (i ? 26 : 9), a = d() * 7, X = bx + (((d() * bw + cos(a) * f) % bw) + bw) % bw, Y = ty + (((d() * th + sin(a) * f) % th) + th) % th; pen.ball(g, X, Y, r, i ? '#5b8ce0' : '#ef8f3a'); }
      g.restore();
      const X = place(bx, bx + bw); band(g, X, by, bh, i ? {lines: EL[0].L.map(L => [L, L > 600 ? 1 : .8])} : {cont: 1}, small);
      pen.text(g, i ? (small ? '정해진 색만 나와요' : '자기 색만 내고 삼켜요') : small ? '온갖 색이 나와요' : '부딪히고 섞여 온갖 색이 나와요', x + W / 2, y1 - (small ? 11 : 24), px, {halo: 0, c: C.soft});
    });
  };
  /* 1-3. 꼭 맞는 광자만 삼킨다 */
  const eat = (g, w, h, m) => {
    const {small, s, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, ax = x0 + W * (small ? .36 : .34), aw = W * (small ? .37 : .34), yt = y0 + H * .2, yb = y0 + H * .8, L = L0(s), T = 4.2, t = still ? .43 : (m.t % T) / T, px = small ? 13 : 15, r = small ? 7 : 12;
    card(g, ax, y0, aw, H, '#fbfaff');
    pen.box(g, ax + (small ? 8 : 18), yb, aw * .42, small ? 5 : 9, 2, '#8d7cc9'); pen.box(g, ax + aw * .5, yt + r * 2, aw * .5 - (small ? 8 : 18), small ? 5 : 9, 2, '#8d7cc9');
    const gx = ax + aw * .52; pen.line(g, [[ax + aw * .42, yb + 2], [gx + aw * .1, yb + 2]], '#b9aede', 1.6, [4, 4]); pen.arrow(g, gx + aw * .06, yb, gx + aw * .06, yt + r * 2 + (small ? 9 : 16), ink(L), small ? 3 : 5); pen.chip(g, `${num(M.photon(L), 2)} eV`, gx + aw * .06 + (small ? 6 : 12), (yt + yb) / 2 + r, fs, {al: 'left', c: ink(L), W: w});
    pen.text(g, `${EL[EI(s)].n} 원자`, ax + aw / 2, y1 - (small ? 11 : 22), fs, {halo: 0, w: 600});
    const jump = t > .46 && t < .82 ? ease(clamp((t - .46) / .09, 0, 1)) : 0; pen.ball(g, mix(ax + aw * .24, ax + aw * .76, jump), mix(yb - r, yt + r, jump) - sin(jump * PI) * H * .08, r, C.blue);
    RAYS.forEach((q, i) => {
      const y = y0 + H * (.13 + .185 * i), hit = eats(s, q), main = abs(q - L) < 1, f = t / .92, X = mix(x0 + (small ? 16 : 34), x1 - (small ? 16 : 30), f), c = ink(q);
      pen.text(g, `${num(M.photon(q), 2)}${small ? '' : ' eV'}`, x0 + (small ? 0 : 2), y - (small ? 12 : 20), px, {al: 'left', halo: 0, w: main ? 600 : 400, c});
      pen.line(g, [[x0, y], [hit ? ax + aw * .24 : x1, y]], light.css(raw(q), .3), small ? 2 : 3, hit ? null : null);
      if (hit && t > .46) { if (t < .46 + .06) glow(g, ax + aw * .24, y, small ? 16 : 30, raw(q).join(), .8); return; }
      const e = hit ? mix(x0 + (small ? 16 : 34), ax + aw * .24, clamp(t / .46, 0, 1)) : X; if (f <= 1) light.packet(g, e, y, 0, M.photon(q), still ? 0 : m.t, small);
    });
  };
  /* 1-4. 앞에서 본 빛, 옆에서 본 빛 */
  const scatter = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, L = L0(s), cy = y0 + H * .3, r = small ? 26 : 58, sx = x0 + r * .8, cx = x0 + W * .5, rx = W * .13, ry = H * .23, bh = small ? 34 : 60, by = y1 - bh, z = small ? .62 : 1.15, fx = x1 - (small ? 42 : 80), px = small ? 13 : 16, sy = by - (small ? 9 : 16) - 0;
    star(g, sx, cy, r, 5780, 1.5);
    RAYS.forEach((q, i) => { const y = cy + (i - 2) * (small ? 5 : 10), c = light.css(raw(q), .9), hit = eats(s, q), lw = small ? 2.2 : 4; pen.line(g, [[sx + r * 1.05, y], [hit ? cx : fx, y]], c, lw); if (hit) { const a = g.createLinearGradient(cx, 0, cx + rx, 0); a.addColorStop(0, light.css(raw(q), .9)); a.addColorStop(1, light.css(raw(q), .12)); g.fillStyle = a; g.fillRect(cx, y - lw / 2, rx, lw); pen.line(g, [[cx + rx, y], [fx, y]], light.css(raw(q), .14), lw); } });
    cloudy(g, cx, cy, rx * 1.15, ry * 1.1, m, small ? 16 : 24);
    for (let i = 0; i < 9; i++) { const a = [PI / 2, -2.2, 2.35, -.8, .75, -1.55, PI * .56, 2.8, -2.75][i], f = still ? .55 : (m.t * .42 + i * .37) % 1, e = mix(.2, 1, f), D = (small ? 58 : 125) * e; light.packet(g, cx + cos(a) * (rx * .45 + D), cy + sin(a) * (ry * .3 + D * .86), a, M.photon(L), still ? 0 : m.t, 1); }
    scope(g, fx, cy, PI, z); scope(g, cx, cy + ry + (small ? 13 : 34), -PI / 2, z);
    const bw = W * .5 - (small ? 26 : 52), A = place(x0, x0 + bw), B = place(x1 - bw, x1), q = EL[EI(s)].L;
    band(g, A, by, bh, {lines: q.map((k, i) => [k, i ? .65 : 1])}, small); band(g, B, by, bh, {cont: 1, dark: q.map((k, i) => [k, i ? .6 : .95])}, small);
    pen.text(g, '옆에서 보면 밝은 선', x0 + bw / 2, by - (small ? 10 : 18), px, {w: 600}); pen.text(g, '앞에서 보면 검은 선', x1 - bw / 2, by - (small ? 10 : 18), px, {w: 600});
  };
  /* 1-5. 기체 층을 지날 때마다 절반 */
  const lgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, r = small ? 22 : 48, cy = y0 + H * (small ? .16 : .18), a = x0 + r * 2.3, z = (x1 - (small ? 62 : 130) - a) / 4, bh = small ? 26 : 48, by = y0 + H * (small ? .35 : .38); return {x0, x1, y0, y1, W, H, r, cy, a, z, bh, by, sx: x0 + r * .9, th: small ? 26 : 54, ty: by + bh + (small ? 7 : 14), yb: y1 - (small ? 18 : 30)}; };
  const layers = (g, w, h, m, o = {}) => {
    const {small, s, fs} = m, G = lgeo(m), {x0, x1, cy, a, z, by, bh, ty, yb, th} = G, n = o.grow && !still ? key(m.t, [[0, 0], [.7, 0], [2, 1], [3.1, 1], [4.4, 2], [8.4, 2], [9.2, 0]]) : s.amt, L = L0(s), X = place(x0, x1), D = M.left(n), px = small ? 13 : 15, xe = x1 - (small ? 40 : 78), Q = EL[EI(s)].L;
    star(g, G.sx, cy, G.r, 5780, 1.4);
    /* 겹겹의 기체 */
    for (let i = 0; i < ceil(n); i++) { const f = min(1, n - i); pen.box(g, a + i * z + 1, cy - th, z * f - 2, th * 2, 4, i % 2 ? 'rgba(106,150,220,.24)' : 'rgba(106,150,220,.34)'); const d = seed(i + 4); for (let k = 0; k < (small ? 6 : 9) * f; k++) pen.ball(g, a + (i + (.1 + .8 * d()) * f) * z, cy - th * .8 + d() * th * 1.6, small ? 2.6 : 4.4, '#5b8ce0'); }
    /* 다른 색은 그대로, 짝이 맞는 색만 한 층마다 절반 */
    const lw = small ? 8 : 15; pen.line(g, [[G.sx + G.r * 1.05, cy - lw * .75], [xe, cy - lw * .75]], 'rgba(255,208,96,.85)', lw);
    let at = G.sx + G.r * 1.05, v = 1; for (let i = 0; i <= 4; i++) { const to = i < 4 ? min(a + (i + 1) * z, xe) : xe, fr = i === 0 ? at : a + i * z; if (i === 0) pen.line(g, [[at, cy + lw * .75], [a, cy + lw * .75]], light.css(raw(L), 1), lw); const f0 = i === 0 ? a : fr, v0 = M.left(min(i, n)), v1 = M.left(min(i + 1, n)); const gr = g.createLinearGradient(f0, 0, max(f0 + 1, to), 0); gr.addColorStop(0, light.css(raw(L), clamp(v0, .03, 1))); gr.addColorStop(1, light.css(raw(L), clamp(v1, .03, 1))); g.fillStyle = gr; if (to > f0) g.fillRect(f0, cy + lw * .25, to - f0, lw); v = v1; }
    /* 맞는 색의 광자 여덟 개씩: 한 층마다 절반이 삼켜져 옆으로 흩어진다. 다른 색은 그대로 지나간다 */
    if (!still) {
      const from = G.sx + G.r * 1.05, all = xe - from, gap = small ? 130 : 250, v = small ? 62 : 118, rr = small ? 2 : 3.4, dx = small ? 6 : 11, far = small ? 30 : 66, deepc = `rgb(${raw(L).map(v => round(v * .6)).join()})`;
      const bead = (x, y, c, k = 1) => { g.globalAlpha = k; pen.dot(g, x, y, rr + (small ? .9 : 1.3), '#fff'); pen.dot(g, x, y, rr, c); g.globalAlpha = 1; };
      g.save();
      for (let u = (m.t * v) % gap, b = floor(m.t * v / gap); u < all + dx * 4 + far; u += gap, b--) for (let j = 0; j < 8; j++) {
        const run = u - (j % 4) * dx, x = from + run, y = floor(j / 4) * (small ? 5 : 8.4) - (small ? 2.5 : 4.2);
        if (run < 0) continue;
        const q = RAYS.filter(q => !eats(s, q))[(j * 3 + b + 80) % (EI(s) ? 4 : 3)];
        if (x < xe) bead(x, cy - lw * .75 + y, light.css(raw(q)));
        if (o.hide) continue;
        const i = (j * 5 + b + 80) % 8, d = Math.log2(8 / (i + .5)), xd = a + d * z, gone = d < n - .001 ? x - xd : -1;
        if (gone < 0) { if (x < xe) bead(x, cy + lw * .75 + y, deepc); } else if (gone < far) { const A = (i % 2 ? 1 : -1) * (.75 + .42 * (i % 4)) + (b % 3) * .1, e = gone / far; if (gone < 14) glow(g, xd, cy + lw * .75 + y, small ? 9 : 17, raw(L).join(), .6 * (1 - gone / 14)); bead(xd + cos(A) * gone, cy + lw * .75 + y + sin(A) * gone, deepc, 1 - e * e); }
      }
      g.restore();
    }
    scope(g, xe, cy, PI, small ? .6 : 1.15);
    band(g, X, by, bh, {cont: 1, dark: Q.map((q, i) => [q, (1 - D) * (i ? .75 : 1)])}, small);
    /* 색마다의 밝기 */
    card(g, x0, ty, x1 - x0, yb - ty + (small ? 2 : 4));
    const top = ty + (small ? 12 : 26), H = yb - top, dip = q => Q.reduce((e, k, i) => e * (1 - (1 - D) * (i ? .75 : 1) * exp(-(((q - k) / (small ? 4 : 3)) ** 2))), 1), P = []; for (let q = 384; q <= 719; q += .8) P.push([X(q), yb - H * .94 * dip(q)]);
    pen.area(g, [...P, [P[P.length - 1][0], yb], [P[0][0], yb]], 'rgba(255,200,90,.22)'); pen.line(g, P, '#b7791b', small ? 1.8 : 2.8);
    pen.text(g, small ? '밝기' : '색마다의 밝기', x1 - (small ? 8 : 16), yb - H * .94 + (small ? 12 : 20), px, {al: 'right', halo: 0, w: 600, c: '#8a5a10'}); axis(g, X, yb + (small ? 2 : 4), m);
    const xl = X(L), yl = yb - H * .94 * dip(L), left = L > 560; if (!o.hide) { pen.dot(g, xl, yl, small ? 4 : 7, DIP); pen.chip(g, `${pct(D)}%`, xl + (left ? -1 : 1) * (small ? 12 : 20), clamp(yl - (o.goal ? (small ? 18 : 30) : 0), top + (small ? 12 : 20), yb - (small ? 12 : 20)), fs, {al: left ? 'right' : 'left', c: DIP, W: w}); }
    if (o.goal) { const y = yb - H * .94 * .125; pen.line(g, [[X(384), y], [X(719), y]], C.green, small ? 2 : 3, [7, 5]); pen.text(g, '12.5%', X(480), y - (small ? 9 : 14), px, {c: C.green, w: 600}); }
    if (o.knob) pen.knob(g, a + n * z, cy, GAS, 'x', m.hot || m.hold, small ? 11 : 14);
  };
  const pct = v => trim(v * 100, v < .2 ? 1 : 0);
  const ceil = v => Math.ceil(v - 1e-9);
  /* 1-6. 개기 일식: 달이 태양 앞을 지나간다. d 는 달이 비켜난 정도(태양의 반지름), k 는 다 가린 정도 */
  const eclipse = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, S = small ? W * .36 : W * .4, cx = x0 + S / 2, cy = y0 + H * .47, r = min(S, H) * .32, px = small ? 13 : 16, bx = x0 + S + (small ? 6 : 18), bw = x1 - bx;
    const d = still ? 0 : key(m.t, [[0, 2.1], [.5, 2.1], [3, 0], [7.4, 0], [9, -2.1], [9.001, 2.1]]), k = still ? 1 : 1 - ease(clamp((abs(d) - .03) / .16, 0, 1)), on = k > .5, fade = (a, f) => { if (a <= .01) return; g.save(); g.globalAlpha *= a; f(); g.restore(); };
    g.save(); g.beginPath(); g.roundRect(x0, y0, S, H, 12); g.clip(); pen.fade(g, x0, y0, S, H, '#141a33', '#232c50');
    fade(k, () => {
      glow(g, cx, cy, r * 2.1, '220,230,255', .55); g.save(); g.translate(cx, cy); for (let i = 0; i < 18; i++) { const a = i * PI / 9 + .1, l = r * (1.35 + .32 * abs(sin(i * 2.7))); pen.area(g, [[cos(a - .09) * r, sin(a - .09) * r], [cos(a) * l, sin(a) * l], [cos(a + .09) * r, sin(a + .09) * r]], 'rgba(235,240,255,.16)'); } g.restore();
      g.beginPath(); g.arc(cx, cy, r * 1.055, 0, 7); g.fillStyle = '#ff7d8c'; g.fill();
    });
    if (k < 1) { fade(1 - k, () => glow(g, cx, cy, r * 1.7, '255,226,140', .5)); pen.dot(g, cx, cy, r * .995, '#ffe59a'); }
    g.save(); if (k < 1) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); } g.beginPath(); g.arc(cx + d * r, cy, r, 0, 7); g.fillStyle = '#0c1020'; g.fill(); g.restore();
    fade(k, () => { for (const a of [.6, 2.5, 4.4]) { g.beginPath(); g.arc(cx + cos(a) * r * 1.05, cy + sin(a) * r * 1.05, r * .07, 0, 7); g.fillStyle = '#ff7d8c'; g.fill(); } });
    fade(on ? k : 0, () => pen.text(g, '달', cx, cy, fs, {halo: 0, c: '#9fb0d6', w: 600})); pen.text(g, on ? (small ? '붉은 테가 대기' : '달이 가리고 남은 붉은 테가 대기') : small ? '달이 지나가요' : '달이 태양 앞을 지나가요', cx, y1 - (small ? 13 : 28), px, {halo: 0, c: on ? '#ffc2ca' : '#ffe9b0', w: 600}); g.restore();
    /* 다 가리기 전에는 햇빛의 무지개가 대기의 밝은 선을 덮는다 */
    const X = place(bx, x1), bh = small ? 32 : 66, by = y0 + (small ? 22 : 40); pen.text(g, on ? (small ? '테에서 온 빛' : '붉은 테에서 온 빛') : small ? '태양에서 온 빛' : '태양의 겉에서 온 빛', bx, by - (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600}); band(g, X, by, bh, {lines: [...EL[0].L.map(L => [L, .8]), ...EL[1].L.map((L, i) => [L, i ? .4 : 1])]}, small);
    fade(1 - k, () => band(g, X, by, bh, {cont: 1, dark: darks(5800)}, small));
    /* 노란 선 둘레를 크게 */
    const zy = by + bh + (small ? 25 : 58), zh = small ? 40 : 84, Z = L => bx + bw * (L - 585.5) / (591.5 - 585.5); pen.area(g, [[X(585.5), by + bh], [X(591.5), by + bh], [x1, zy], [bx, zy]], 'rgba(120,130,160,.14)');
    pen.box(g, bx, zy, bw, zh, small ? 4 : 7, INKBAND); const lw = small ? 4 : 8; g.fillStyle = light.css(lit(587.6), 1); g.fillRect(Z(587.6) - lw / 2, zy, lw, zh); glow(g, Z(587.6), zy + zh / 2, zh * .5, lit(587.6).join(), .35);
    fade(1 - k, () => { pen.box(g, bx, zy, bw, zh, small ? 4 : 7, light.css(lit(588), 1)); for (const L of [589, 589.6]) { g.fillStyle = 'rgba(12,14,20,.86)'; g.fillRect(Z(L) - lw / 2, zy, lw, zh); } });
    fade(k, () => { for (const L of [589, 589.6]) pen.line(g, [[Z(L), zy + 2], [Z(L), zy + zh - 2]], 'rgba(255,214,120,.55)', small ? 1.6 : 2.6, [5, 4]); });
    const ly = zy + zh + (small ? 12 : 24); fade(on ? k : 0, () => pen.text(g, '587.6', Z(587.6), ly, px, {halo: 0, w: 600, c: ink(587.6)})); pen.text(g, small ? '나트륨 자리' : '나트륨의 자리 589.0, 589.6', Z(589.3) + (small ? 6 : 20), ly, px, {halo: 0, c: C.soft});
    fade(on ? k : 0, () => pen.text(g, small ? '처음 보는 선!' : '지구에서 본 적 없는 선이었어요', Z(587.6) + (small ? 12 : 60), ly + (small ? 17 : 28), px, {halo: 0, w: 600, c: DIP}));
  };
  /* 문제: 달빛 */
  const moon = (g, w, h, m, open) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, sh = H * .56, r = small ? 20 : 44, px = small ? 13 : 16, bh = small ? 34 : 62, by = y1 - bh - (small ? 17 : 28), X = place(x0, x1);
    g.save(); g.beginPath(); g.roundRect(x0, y0, W, sh, 12); g.clip(); pen.fade(g, x0, y0, W, sh, '#141a33', '#26305a'); const d = seed(9); for (let i = 0; i < 60; i++) pen.dot(g, x0 + d() * W, y0 + d() * sh, .6 + d(), 'rgba(255,255,255,.4)');
    const sx = x0 + W * .12, sy = y0 + sh * .42, mx = x0 + W * .72, my = y0 + sh * .3, ex = x0 + W * .46, ey = y0 + sh * .84; star(g, sx, sy, r, 5780, 1.6); pen.arrow(g, sx + r * 1.3, sy - 2, mx - r * 1.1, my, '#ffd76a', small ? 3 : 5); pen.arrow(g, mx - r * .7, my + r * .8, ex + (small ? 12 : 24), ey - (small ? 5 : 10), '#ffd76a', small ? 3 : 5);
    pen.ball(g, mx, my, r * .82, '#c9ccd3'); for (const [a, b, q] of [[-.3, .1, .16], [.25, -.3, .12], [.2, .35, .2]]) pen.dot(g, mx + a * r, my + b * r, q * r, 'rgba(120,126,140,.45)'); scope(g, ex, ey, -.55, small ? .55 : 1);
    /* 태양에서 달로, 달에서 튕겨 망원경으로 가는 빛 */
    if (!still) { const P = [[sx + r * 1.3, sy - 2], [mx - r * .95, my], [ex + (small ? 14 : 28), ey - (small ? 6 : 12)]], A = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), B = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]); for (let u = (m.t * (small ? 55 : 110)) % (small ? 44 : 88); u < A + B; u += small ? 44 : 88) { const q = u < A ? [mix(P[0][0], P[1][0], u / A), mix(P[0][1], P[1][1], u / A)] : [mix(P[1][0], P[2][0], (u - A) / B), mix(P[1][1], P[2][1], (u - A) / B)]; glow(g, ...q, small ? 8 : 15, '255,240,180', .75); pen.dot(g, ...q, small ? 2.6 : 4.4, '#fff'); } }
    pen.text(g, '태양', sx, sy + r + (small ? 11 : 20), px, {halo: 0, c: '#fff', w: 600}); pen.text(g, '달', mx + r * 1.1, my, px, {al: 'left', halo: 0, c: '#fff', w: 600}); g.restore();
    if (open) band(g, X, by, bh, {cont: 1, dark: darks(5800)}, small); else { pen.box(g, x0, by, W, bh, small ? 4 : 7, '#2a313c'); pen.text(g, '?', (x0 + x1) / 2, by + bh / 2, small ? 26 : 46, {halo: 0, c: '#fff', w: 600}); } axis(g, X, by + bh + 1, m);
  };

  const P1 = {
    k: '검은 선', nick: '별의 대기가 삼킨 색', s: {el: 1, amt: 1}, b: {el: 1, amt: 1}, act: 'amt', cols: '1.15fr 1fr 1.1fr',
    n: {
      el: {i: 1, at: [0, 0], n: '대기에 있는 원소', opts: ['수소', '나트륨', '칼슘'], short: ['수소', '나트륨', '칼슘'], c: UP},
      amt: {i: 1, at: [0, 1], n: '기체의 양', u: '층', min: 0, max: 4, step: .5, x0: 0, d: 1, fmt: v => trim(v, 1), c: GAS},
      E: {at: [1, 0], n: '삼키는 광자', u: 'eV', d: 2, c: C.orange, t: C.orangeT, plain: 1, tag: () => '', f: s => M.photon(L0(s)), e: s => (EI(s) === 4 ? '눈에 겨우 보이는 보랏빛' : M.name(L0(s)))},
      L: {at: [2, 0], n: '검은 선의 자리', u: 'nm', d: 1, c: '#a8455a', plain: 1, tag: () => '', f: s => L0(s), e: s => `1240 ÷ ${tint(C.orangeT, num(M.photon(L0(s)), 2) + ' eV')}`},
      D: {at: [2, 1], n: '그 색의 남은 빛', u: '%', c: DIP, f: s => M.left(s.amt) * 100, fmt: v => pct(v / 100), lo: () => 0, hi: () => 105, e: s => (s.amt ? `절반씩 ${tint(GAS, trim(s.amt, 1) + '번')}` : '가리는 기체가 없어요')},
    },
    l: [['el', 'E', '계단의 간격'], ['E', 'L', '에너지마다 색이 하나'], ['amt', 'D', '한 층마다 절반으로']],
    steps: [
      {
        k: '예상', h: '별빛을 프리즘으로 나누면<br>무엇이 보일까요?', p: '햇빛도 별빛이에요. 아주 자세히 나누어 볼게요. 달리는 빛은 아주 느리게 그렸어요.',
        s: {el: 1, amt: 1}, show: [], lit: [], fix: 1, ui: {split: 1}, ask: ['끊김 없는 무지개', '검은 선이 있는 무지개', '검은 바탕에 밝은 선'],
        a: {h: '무지개 곳곳에<br>검은 선이 있어요', show: [], ui: {split: 2}, p: ['얼핏 보면 이어진 무지개예요. 자세히 보면 빛이 모자란 자리가 있어요.', '맞아요. 누군가 몇 가지 색만 골라 가져간 것 같아요.', '밝은 선은 성긴 기체가 스스로 빛날 때 보여요. 별빛은 무지개에 검은 선이에요.']},
        go: '누가 가져갔을까요?',
      },
      {
        k: '무지개', h: '빽빽한 안쪽은 온갖 색을,<br>성긴 바깥쪽은 몇 가지 색만', p: '별의 안쪽은 원자가 빽빽해서 이어진 무지개를 내요. 바깥쪽 대기는 더 차갑고 성겨서 원소마다 정해진 색만 주고받아요.',
        s: {el: 0, amt: 1}, show: [], lit: [], fix: 1, ui: {dense: 1},
      },
      {
        k: '삼키기', h: '대기의 원자는<br>딱 맞는 색만 삼켜요', p: '전자가 위 계단으로 오르려면 꼭 그 간격만 한 광자가 있어야 해요. 원소를 바꾸면 사라지는 색도 바뀌어요.',
        s: {el: 1, amt: 1}, show: ['E', 'L'], lit: ['el', 'E', 'L'], fix: ['amt'], act: 'el', ui: {eat: 1},
      },
      {
        k: '흩어짐', h: '삼킨 빛은 다시 나오지만<br>사방으로 흩어져요', p: '우리 쪽으로 오던 빛이 온 방향으로 나뉘니 앞에서는 모자라 보여요. 같은 기체를 옆에서 보면 그 색만 밝게 보여요.',
        s: {el: 1, amt: 1}, show: ['E', 'L'], lit: ['L'], fix: 1, ui: {scat: 1},
      },
      {
        k: '층', h: '기체를 많이 지날수록<br>선이 진해져요', p: '이 기체는 한 층마다 맞는 색을 절반만 통과시켜요. 두 층이면 4분의 1이 남아요. 다른 색은 거의 그대로예요.',
        s: {el: 1, amt: 2}, b: {el: 1, amt: 1}, show: ['E', 'L', 'D'], lit: ['amt', 'D'], fix: 1, ui: {lay: 1, grow: 1},
      },
      {
        k: '일식', h: '달이 태양을 가리자<br>대기만 밝은 선으로 보였어요', p: '1868년 개기 일식 때 아무도 모르는 노란 선이 보였어요. 태양에만 있는 원소라고 여겨 <b>헬륨</b>이라고 불렀어요. 그리스 말로 태양이라는 뜻이에요.',
        s: {el: 1, amt: 1}, show: ['E', 'L', 'D'], lit: [], fix: 1, ui: {ecl: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.amt ? `${EL[EI(s)].n} 기체 ${trim(s.amt, 1)}층을 지나면<br>${num(L0(s), 1)} nm 빛이 ${pct(M.left(s.amt))}% 남아요` : '기체가 없으면<br>검은 선도 없어요'), p: '기체의 끝을 끌어 두께를 바꾸고 원소도 바꿔 보세요. 선의 자리는 무엇이 정하고 진하기는 무엇이 정할까요? <b>E = hc/λ</b>',
        s: {el: 0, amt: 1}, b: {el: 1, amt: 1}, ui: {lay: 1, knob: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '검은 선의 자리에서는<br>빛이 하나도 안 올까요?', p: '아래 그래프는 색마다의 밝기예요.',
            s: {el: 1, amt: 1.5}, b: {el: 1, amt: 1.5}, show: ['E', 'L'], lit: ['D'], fix: 1, ui: {lay: 1, hide: 1}, after: {hide: 0}, ask: ['하나도 오지 않는다', '둘레보다 적게 온다', '다른 색으로 바뀌어 온다'], ok: 1,
            yes: '맞았어요.<br>적게 올 뿐이에요', yp: '이 기체라면 35%쯤 남아요. 둘레가 워낙 밝아서 검게 보이는 거예요.',
            why: ['그래프가 바닥까지 닿았는지 보세요.', '', '흩어진 빛도 대부분 같은 색이에요. 방향이 바뀌었을 뿐이에요.'],
          },
          {
            h: '노란빛이 12.5%만 남게<br>기체의 두께를 맞춰 보세요', p: '한 층을 지날 때마다 절반이 남아요.',
            s: {el: 1, amt: 1}, b: {el: 1, amt: 1}, show: ['E', 'L'], fix: ['el'], ui: {lay: 1, knob: 1, goal: 1, hide: 1}, after: {hide: 0, knob: 0}, btn: '이 두께예요',
            ok: ({s}) => abs(s.amt - 3) < .01, yes: '맞았어요.<br>세 층이에요', yp: '100%가 50%, 25%, 12.5%로 줄어요. 절반을 세 번 거쳤어요.',
            no: ({s}) => (s.amt < 3 ? `${pct(M.left(s.amt))}%나 남았어요. 더 두꺼워야 해요.` : `${pct(M.left(s.amt))}%밖에 안 남았어요. 조금 얇게 해 보세요.`),
          },
          {
            h: '달빛의 스펙트럼에는<br>무엇이 보일까요?', p: '달은 스스로 빛나지 않아요. 달빛을 프리즘으로 나누어 봐요.',
            s: {el: 1, amt: 1}, b: {el: 1, amt: 1}, show: ['E', 'L'], lit: [], fix: 1, ui: {moon: 1}, after: {moon: 2}, ask: ['햇빛과 같은 검은 선', '달에 있는 원소의 밝은 선', '검은 선이 없는 무지개'], ok: 0,
            yes: '맞았어요.<br>햇빛의 선이 그대로 있어요', yp: '달빛은 달에서 튕겨 온 햇빛이에요. 태양의 대기를 지나며 생긴 검은 선이 그대로 따라와요.',
            why: ['', '밝은 선은 스스로 빛나는 성긴 기체에서 나와요. 달은 단단한 돌이에요.', '달빛이 처음에 어디서 나온 빛인지 따라가 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.knob) return []; const G = lgeo(m); return [{id: 'amt', x: G.a + m.s.amt * G.z, y: G.cy, r: 34}]; },
    pull(m, id, x) { const G = lgeo(m); m.set({amt: clamp(round((x - G.a) / G.z * 2) / 2, 0, 4)}, 'amt'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.split) return split(g, w, h, m, ui.split > 1);
      if (ui.dense) return dense(g, w, h, m);
      if (ui.eat) return eat(g, w, h, m);
      if (ui.scat) return scatter(g, w, h, m);
      if (ui.ecl) return eclipse(g, w, h, m);
      if (ui.moon) return moon(g, w, h, m, ui.moon > 1);
      layers(g, w, h, m, {hide: ui.hide, goal: ui.goal, knob: ui.knob, grow: ui.grow});
    },
  };

  /* ── 2. 별의 성분 ── */
  const TAG = ['#2f6fd0', '#c07a00', '#b8860b', '#2c8a4b', '#7a4bc4', '#b3532c'], eli = s => clamp(round(s.el), 0, 5);
  const part = r => (r >= .01 ? `100개 중 ${num(min(100, r * 100))}개` : r > 1e-13 ? `${big(1 / r)} 개 중 1개` : '거의 없음');
  const brief = r => (r >= .01 ? `100 중 ${num(min(100, r * 100))}` : r > 1e-13 ? `${big(1 / r)} 중 1` : '거의 없음');
  const big = v => { const q = 10 ** (floor(log10(v))), a = round(v / q) * q; return a >= 1e12 ? `${num(a / 1e12)}조` : a >= 1e8 ? `${num(a / 1e8)}억` : a >= 1e4 ? `${num(a / 1e4)}만` : num(a); };
  const amount = v => (v >= 1e4 ? `${trim(v / 1e4, 1)}만` : trim(v, 1));
  /* 2-1. 선마다 이름표 */
  const names = (g, w, h, m, open) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, X = place(x0, x1), bh = small ? 62 : 128, by = y0 + H * (small ? .24 : .26), px = small ? 13 : 16;
    band(g, X, by, bh, {cont: 1, dark: darks(5800)}, small); axis(g, X, by + bh + 2, m, open ? 500 : 400); star(g, x0 + (small ? 16 : 34), y0 + (small ? 18 : 40), small ? 11 : 24, 5800); pen.text(g, '태양과 비슷한 별의 빛', x0 + (small ? 34 : 74), y0 + (small ? 18 : 40), small ? 14 : 18, {al: 'left', w: 600});
    /* 돋보기로 훑어보기, 답 뒤에는 원소마다 제 선들을 차례로 가리킨다 */
    if (!open) lens(g, X, by, bh, {cont: 1, dark: darks(5800)}, m);
    const turn = open && !still && m.t > 3.4 ? [0, 4, 5, 3, 2][floor((m.t - 3.4) / 1.7) % 5] : -1;
    if (turn >= 0) { const u = (m.t - 3.4) % 1.7, k = min(1, u * 5, (1.7 - u) * 5); g.save(); g.globalAlpha = k; for (const L of EL[turn].L) if (M.deep(turn, 5800) > .05) { const x = X(L), z = small ? 5 : 8; pen.area(g, [[x, by - 1], [x - z, by - z * 1.7], [x + z, by - z * 1.7]], TAG[turn]); pen.line(g, [[x, by], [x, by + bh]], 'rgba(255,255,255,.85)', small ? 1.4 : 2.2); } g.restore(); }
    if (open) [[4, 395, 0], [5, 438.4, 1], [0, 486.1, 0], [3, 517.3, 1], [2, 589.3, 0], [0, 656.3, 1]].forEach(([e, L, r], i) => { const k = still ? 1 : clamp(m.t * 2.2 - i * .35, 0, 1), y = by + bh + (small ? 34 : 60) + r * (small ? 24 : 42); if (!k) return; g.save(); g.globalAlpha = k; pen.line(g, [[X(L), by + bh + (small ? 2 : 4)], [X(L), y - (small ? 9 : 16)]], TAG[e], small ? 1.8 : 2.8); if (turn >= 0 && turn !== e) g.globalAlpha = .4; pen.text(g, EL[e].n, clamp(X(L), x0 + (small ? 14 : 20), x1), y, px, {w: 600, c: TAG[e]}); g.restore(); });
    else for (const L of [395, 486.1, 517.3, 589.3, 656.3]) pen.text(g, '?', X(L), by + bh + (small ? 34 : 60), small ? 18 : 28, {w: 600, c: DIP});
  };
  /* 2-2. 원소의 띠를 끌어다 대어 보기 */
  const mgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), l = small ? 58 : 98, bh = small ? 34 : 66, top = y0 + (small ? 0 : 6), sy = top + bh + (small ? 15 : 34), row = (y1 - sy) / 6; return {x0, x1, y1, l, bh, top, sy, row, sh: row - (small ? 6 : 12), X: place(x0 + l, x1 - (small ? 20 : 42)), y: i => sy + row * i}; };
  const has = (fd, i) => (round(clamp(fd || 0, 0, 63)) >> i) & 1;
  /* 저절로 올라가 대어 보는 띠. 대어 보기 전에는 수소로 방법을 보여 주고, 다 대어 본 뒤와 답을 맞힌 뒤에는 만나는 선까지 잇는다 */
  const auto = (m, G, o) => {
    if (still || m.mem.d) return null;
    const up = G.top + G.bh + (m.small ? 3 : 6), ride = (i, f, tie) => ({i, y: mix(G.y(i), up, f), auto: 1, tie: tie && f > .97});
    if (o.all || o.demo) {
      const L = o.all ? (o.demo ? [1, 4] : [0, 1, 2, 3, 4, 5]) : [0, 1, 2, 3, 4, 5].filter(i => has(m.s.fd, i)), P = o.demo ? 3.4 : 2.7, t = since(m);
      if (!L.length) return null;
      return ride(L[floor(t / P) % L.length], key(t, [[0, 0], [.2, 0], [.9, 1], [P - .8, 1], [P - .15, 0], [P, 0]]), o.demo);
    }
    if (round(m.s.fd || 0)) return null;
    return ride(0, key(m.t, [[0, 0], [1, 0], [2, 1], [3.4, 1], [4.3, 0], [4.9, 0]]), 0);
  };
  const match = (g, w, h, m, o = {}) => {
    const {small, s} = m, G = mgeo(m), {X, l, x0, x1, bh, top, sh} = G, T = o.T || 5800, px = small ? 13 : 16, fd = o.all ? 63 : s.fd, show = auto(m, G, o), D = m.mem.d || show;
    band(g, X, top, bh, {cont: 1, T, dark: darks(T)}, small); pen.text(g, small ? '별빛' : o.T ? '어떤 별빛' : '별빛', x0, top + bh / 2, small ? 14 : 18, {al: 'left', halo: 0, w: 600});
    EL.forEach((e, i) => {
      const held = D && D.i === i, y = held ? D.y : G.y(i), ok = has(fd, i) && !o.all, fit = M.seen(i, T);
      if (held && D.tie) for (const L of e.L) pen.line(g, [[X(L), top], [X(L), top + bh]], 'rgba(255,255,255,.9)', small ? 1.6 : 2.4, fit ? null : [4, 4]);
      if (held ? !D.auto || D.tie : ok) for (const L of e.L) { const top2 = top + bh; if (fit) pen.line(g, [[X(L), top2 + 1], [X(L), y]], held ? '#1d2733' : TAG[i], held ? (small ? 1.8 : 2.6) : 1.2, held ? null : [3, 4]); else if (held) pen.line(g, [[X(L), top2 + 1], [X(L), y]], 'rgba(190,60,50,.8)', small ? 1.8 : 2.6, [5, 4]); }
      /* 올라온 띠 밑에 깔리는 띠는 옅어진다 */
      const see = held || !D ? 1 : clamp((abs(D.y - y) / sh - .72) / .25, 0, 1), dim = mix(.14, 1, see);
      g.save(); g.globalAlpha = dim; if (held) { g.shadowColor = 'rgba(20,30,60,.4)'; g.shadowBlur = 14; g.shadowOffsetY = 4; } pen.box(g, x0 - 2, y - 2, X(720) - x0 + 4, sh + 4, 6, held ? '#fff' : 'rgba(255,255,255,.75)'); g.restore();
      g.globalAlpha = dim; band(g, X, y, sh, {lines: e.L.map(L => [L, 1])}, small); g.globalAlpha = see; if (see > .02) pen.text(g, e.n, x0 + 3, y + sh / 2, px, {al: 'left', halo: 0, w: 600, c: TAG[i]});
      g.globalAlpha = 1; if (ok) { const x = x1 - (small ? 8 : 18), cy = y + sh / 2, z = small ? 5 : 9; if (fit) pen.line(g, [[x - z, cy], [x - z * .25, cy + z * .8], [x + z, cy - z * .8]], C.green, small ? 3 : 5); else for (const q of [-1, 1]) pen.line(g, [[x - z * .7, cy - z * .7 * q], [x + z * .7, cy + z * .7 * q]], C.red, small ? 3 : 5); }
    });
    if (still && !o.all && !round(s.fd) && !D) { const y = G.y(0) + sh / 2, f = still ? .3 : (m.t % 2.2) / 2.2; pen.arrow(g, X(560), y - 4, X(560), y - 4 - (small ? 22 : 46) * ease(min(1, f * 1.5)), C.ink, small ? 3 : 5); }
  };
  /* 2-3. 진한 칼슘 선, 드문 칼슘 */
  const rare = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, px = small ? 13 : 16;
    /* 수소 100만 개를 세는 동안 칼슘은 두 개 나온다. 칸이 다 차면 100만 개다 */
    const cnt = still ? 100 : clamp((m.t % 9 - .6) / 4 * 100, 0, 100), busy = cnt < 100;
    [[4, '칼슘'], [0, '수소']].forEach(([e, n], i) => {
      const x = x0 + (W + gap) * i, dp = M.deep(e, 5800), q = EL[e].L, c = e ? 395 : 656.3, z = W - (small ? 16 : 36), bx = x + (small ? 8 : 18), bh = small ? 32 : 60, by = y0 + (small ? 24 : 46), Z = L => bx + z * (.5 + (L - c) / 22);
      card(g, x, y0, W, H); pen.text(g, `${n}의 선`, x + W / 2, y0 + (small ? 12 : 24), fs, {halo: 0, w: 600, c: TAG[e]});
      g.save(); g.beginPath(); g.roundRect(bx, by, z, bh, 5); g.clip(); const s = g.createLinearGradient(bx, 0, bx + z, 0); s.addColorStop(0, light.css(raw(c - 8), 1)); s.addColorStop(1, light.css(raw(c + 8), 1)); g.fillStyle = s; g.fillRect(bx, by, z, bh);
      for (const L of q) if (abs(L - c) < 11) { const lw = (small ? 3 : 6) + dp ** 3 * (small ? 13 : 28), a = min(1, dp * 1.12), s2 = g.createLinearGradient(Z(L) - lw, 0, Z(L) + lw, 0); s2.addColorStop(0, 'rgba(12,14,20,0)'); s2.addColorStop(.38, `rgba(12,14,20,${a})`); s2.addColorStop(.62, `rgba(12,14,20,${a})`); s2.addColorStop(1, 'rgba(12,14,20,0)'); g.fillStyle = s2; g.fillRect(Z(L) - lw, by, lw * 2, bh); } g.restore();
      const ty = by + bh + (small ? 7 : 16), th = y1 - ty - (small ? 27 : 50); pen.box(g, bx, ty, z, th, 6, '#f1f4fa'); const st = small ? 5.4 : 8.5, nx = floor((z - 6) / st), ny = floor((th - 6) / st);
      if (e) [[.42, .45], [.6, .6]].forEach(([a, b], k) => { const f = clamp((cnt - 50 * (k + 1) + 8) / 8, 0, 1); if (f > 0) { if (busy && cnt < 50 * (k + 1) + 14) glow(g, bx + z * a, ty + th * b, small ? 14 : 26, '122,75,196', .4); pen.ball(g, bx + z * a, ty + th * b, (small ? 3.4 : 5.4) * f, TAG[4]); } });
      else for (let k = 0, all = floor(nx * ny * cnt / 100); k < all; k++) pen.dot(g, bx + 3 + st * (k % nx + .5), ty + 3 + st * (floor(k / nx) + .5), small ? 1.7 : 2.7, TAG[0]);
      pen.text(g, busy ? (e ? `칼슘 ${cnt < 50 ? 0 : 1}개` : cnt < 1 ? '수소 0개' : `수소 ${floor(cnt)}만 개`) : e ? '수소 100만 개에 2개' : small ? '훨씬 많아요' : '가장 많은 원소예요', x + W / 2, y1 - (small ? 13 : 25), px, {halo: 0, w: 600});
    });
  };
  /* 2-4. 삼킬 준비가 된 원자. 보랏빛은 첫째 계단의 전자가 바로 삼켜 올라갔다가 다른 쪽으로 도로 내놓고, 빨간빛은 둘째 계단이 비어 있어 그냥 지나간다 */
  const queue = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, px = small ? 13 : 16, r = small ? 5 : 9;
    [0, 4].forEach((e, i) => {
      const x = x0 + (W + gap) * i, Y = [y1 - (small ? 40 : 76), y0 + H * (e ? .3 : .5), y0 + H * .27], l = x + (small ? 8 : 20), rr = x + W - (small ? 8 : 20), L = EL[e].L[0], q = e ? [0, 1] : [1, 2];
      card(g, x, y0, W, H); pen.text(g, e ? '칼슘 이온' : '수소 원자', x + W / 2, y0 + (small ? 12 : 24), fs, {halo: 0, w: 600, c: TAG[e]});
      Y.slice(0, e ? 2 : 3).forEach(y => pen.box(g, l, y, rr - l, small ? 4 : 7, 2, '#8d7cc9'));
      const u = still ? 0 : m.t % 5.4, up = still || !e ? 0 : ease(clamp((u - 1.45) / .7, 0, 1)) * (1 - ease(clamp((u - 3.5) / .6, 0, 1)));
      for (let k = 0; k < 24; k++) { if (up && k === 18) continue; const nx = 12, X = l + r + 2 + (rr - l - 2 * r - 4) * (k % nx) / (nx - 1), hop = still ? 0 : abs(sin(m.t * 3 + k * 1.9)) * (small ? 1.5 : 3); pen.ball(g, X, Y[0] - r - floor(k / nx) * r * 2.05 - hop, r, C.blue); }
      const ax = e ? x + W * .5 : x + W * .5; pen.arrow(g, ax, Y[q[0]] - (e ? r * 4.6 : small ? 2 : 4), ax, Y[q[1]] + (small ? 8 : 14), ink(L), small ? 3 : 5);
      if (e && still) light.packet(g, x + W * .28, mix(Y[0], Y[1], .55), 0, M.photon(L), 0, small);
      else if (e) {
        const X0 = l + r + 2 + (rr - l - 2 * r - 4) * 6 / 11, ys = Y[0] - r * 3.05, sx = x + W * .16, sy = mix(Y[0], Y[1], .72), fly = (k, xa, ya, xb, yb, al) => { if (al <= .02) return; g.save(); g.globalAlpha = al; light.packet(g, mix(xa, xb, k), mix(ya, yb, k), atan2(yb - ya, xb - xa), M.photon(L), m.t, small); g.restore(); };
        if (u < 1.5) fly(u / 1.5, sx, sy, X0, ys, min(1, u / .3, (1.5 - u) / .12));
        if (up) { const X = mix(X0, ax, min(1, up * 3)), y = mix(ys, Y[1] - r, up); glow(g, X, y, r * 3.2, '122,75,196', .45); pen.ball(g, X, y, r, C.blue); }
        if (u > 3.6) fly((u - 3.6) / 1.5, ax, mix(Y[0], Y[1], .62), x + W * .9, mix(Y[0], Y[1], .2), clamp(min((u - 3.6) / .2, (5.1 - u) / .35), 0, 1));
      } else { g.beginPath(); g.arc(x + W * .28, Y[1] - r - 2, r, 0, 7); g.strokeStyle = GAS; g.lineWidth = 1.8; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
        if (!still) { const k = (m.t % 2.7) / 2.3, a = clamp(min(k / .12, (1 - k) / .12), 0, 1); if (a > .02) { g.save(); g.globalAlpha = a; light.packet(g, mix(x + W * .14, x + W * .86, k), Y[1] - r - 2, 0, M.photon(L), m.t, small); g.restore(); } }
      }
      pen.text(g, small ? '빨간빛' : e ? '' : '빨간빛을 삼키는 계단', ax + (small ? 8 : 16), (Y[q[0]] + Y[q[1]]) / 2, px, {al: 'left', halo: 3, c: ink(L), w: 600, ...(e && small ? {c: 'rgba(0,0,0,0)', halo: 0} : {})});
      pen.text(g, e ? (small ? '모두 첫 계단에서' : '첫째 계단에서 바로 삼켜요') : small ? '거의 다 첫 계단에' : '거의 모두 첫째 계단에 있어요', x + W / 2, y1 - (small ? 24 : 44), px, {halo: 0, c: C.soft}); pen.text(g, part(M.ready(e, 5800)), x + W / 2, y1 - (small ? 9 : 20), px, {halo: 0, w: 600, c: RDYT});
    });
  };
  /* 2-5. 온도와 선의 진하기 */
  const TR = [4000, 20000], cgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), l = small ? 8 : 16, bh = small ? 32 : 62, top = y0 + bh + (small ? 34 : 60), bot = y1 - (small ? 36 : 62); return {x0, x1, y0, y1, bh, top, bot, X0: x0 + l + (small ? 24 : 46), X1: x1 - l - (small ? 4 : 10), X(T) { return mix(this.X0, this.X1, (sqrt(T) - sqrt(TR[0])) / (sqrt(TR[1]) - sqrt(TR[0]))); }}; };
  /* 온도를 저절로 바꾸는 단계와 답 뒤: 정한 온도에 가장 오래 머문다. 가로 눈금(√T)에서 고르게 간다 */
  const swing = (m, o) => {
    if (still || m.tw || !o.swing) return m.s.T;
    const a = sqrt(m.s.T), c = sqrt(4600), d = sqrt(18000);
    return key(since(m), o.swing > 1 ? [[0, a], [2.8, a], [4.4, c], [6, c], [7.6, a], [9, a]] : [[0, a], [3.6, a], [5, c], [5.7, c], [7.8, d], [8.4, d], [9.6, a]]) ** 2;
  };
  const curves = (g, w, h, m, o = {}) => {
    const {small, s} = m, G = cgeo(m), {x0, x1, y0, y1, bh, top, bot} = G, px = small ? 13 : 15, Y = v => bot - (bot - top) * v, B = place(x0 + (small ? 44 : 92), x1), T = swing(m, o), e0 = eli(s), names = [];
    pen.box(g, x0, y0, small ? 36 : 78, bh, small ? 4 : 7, '#1a2140'); star(g, x0 + (small ? 18 : 39), y0 + bh / 2, small ? 10 : 20, T, 1.45); band(g, B, y0, bh, {cont: 1, T, dark: darks(T)}, small);
    if (o.mark) for (const L of EL[e0].L) if (M.deep(e0, T) > .05) pen.area(g, [[B(L), y0 + bh + 2], [B(L) - (small ? 4 : 7), y0 + bh + (small ? 9 : 14)], [B(L) + (small ? 4 : 7), y0 + bh + (small ? 9 : 14)]], TAG[e0]);
    card(g, x0, top - (small ? 18 : 32), x1 - x0, y1 - top + (small ? 18 : 32));
    const s0 = g.createLinearGradient(G.X0, 0, G.X1, 0); for (let i = 0; i <= 10; i++) { const t = (sqrt(TR[0]) + (sqrt(TR[1]) - sqrt(TR[0])) * i / 10) ** 2; s0.addColorStop(i / 10, `rgb(${hue(t).map(v => round(v * .94)).join()})`); } g.fillStyle = s0; g.fillRect(G.X0, bot, G.X1 - G.X0, small ? 7 : 13);
    pen.text(g, '선의 진하기', x0 + (small ? 8 : 16), top - (small ? 8 : 15), px, {al: 'left', halo: 0, w: 600, c: DIP});
    const list = o.only != null ? [o.only] : small ? [...new Set([0, 4, 1, e0])] : [...new Set([0, 4, 2, 1, e0])];
    for (const e of list) { const on = e === e0, P = []; for (let i = 0; i <= 60; i++) { const t = (sqrt(TR[0]) + (sqrt(TR[1]) - sqrt(TR[0])) * i / 60) ** 2; P.push([G.X(t), Y(M.deep(e, t))]); } g.save(); g.globalAlpha = on ? 1 : .42; pen.line(g, P, TAG[e], on ? (small ? 3 : 5) : small ? 1.8 : 2.8); g.restore(); let b = 0; P.forEach((p, i) => { if (p[1] < P[b][1]) b = i; }); const at = {0: b, 4: 9, 1: 60, 2: 6, 3: 12, 5: 24}[e]; if (!o.hide) names.push([EL[e].n, clamp(P[at][0], G.X0 + (small ? 20 : 26), G.X1 - (small ? 14 : 22)), P[at][1] - (e === 2 ? -(small ? 12 : 18) : small ? 9 : 14), px, {w: 600, c: TAG[e]}]); }
    for (const [t, n] of [[4500, 'K형'], [5600, 'G형'], [6700, 'F형'], [8700, 'A형'], [14500, 'B형']]) pen.text(g, small ? n[0] : n, G.X(t), bot + (small ? 14 : 24), px, {halo: 0, w: 600, c: C.soft});
    for (const t of [5000, 10000, 20000]) pen.text(g, t === 20000 ? '2만 K' : t === 10000 ? '1만' : '5000', t === 20000 ? G.X1 : G.X(t), bot + (small ? 28 : 45), px, {al: t === 20000 ? 'right' : 'center', halo: 0, c: C.soft});
    const x = G.X(T); pen.line(g, [[x, top - (small ? 2 : 6)], [x, bot + (small ? 4 : 7)]], C.ink, small ? 1.5 : 2.2, [5, 4]); for (const q of names) pen.text(g, ...q);
    /* 만지기 전: 옅은 손잡이가 고른 원소의 곡선을 따라가 본다 */
    if (o.ghost && !still && !m.tw && !m.hold && !m.mem.own) { const a = sqrt(s.T), e = sqrt(T < 12000 ? 16500 : 6000), t = key(m.t - (m.mem.t1 || 0), [[0, a], [1.2, a], [3.8, e], [4.8, e], [7.2, a], [7.8, a]]) ** 2, q = G.X(t), k = clamp(abs(q - x) / 24, 0, 1); g.save(); g.globalAlpha = k * .55; pen.line(g, [[q, Y(M.deep(e0, t))], [q, bot]], HOT, small ? 1.5 : 2.2, [4, 4]); pen.dot(g, q, Y(M.deep(e0, t)), small ? 5 : 8, TAG[e0]); pen.knob(g, q, bot + (small ? 3 : 6), HOT, 'x', 0, small ? 11 : 14); g.restore(); }
    if (!o.hide) pen.dot(g, x, Y(M.deep(e0, T)), small ? 5 : 8, TAG[e0]); if (o.knob) pen.knob(g, x, bot + (small ? 3 : 6), HOT, 'x', m.hot || m.hold, small ? 11 : 14);
  };
  /* 2-6. 원자 100개를 세면 */
  const SHUF = (() => { const d = seed(12), a = Array.from({length: 100}, (_, i) => [d(), i]).sort((p, q) => p[0] - q[0]).map(p => p[1]); return a; })();
  const count = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, W = x1 - x0, S = min(H - (small ? 8 : 24), W * .48), q = S / 10, gx = x0 + (small ? 4 : 18), gy = y0 + (H - S) / 2, mixd = still ? 0 : key(m.t, [[0, 1], [1.3, 1], [3.2, 0], [8, 0], [9.2, 1]]), px = small ? 13 : 17, X = gx + S + (small ? 14 : 44);
    card(g, x0, y0, S + (small ? 8 : 36), H);
    /* 섞여 떠다니던 원자들이 같은 것끼리 줄을 맞춘다 */
    for (let i = 0; i < 100; i++) { const f = clamp(mixd * 1.35 - (i % 10) * .035, 0, 1), j = SHUF[i], a = i * 2.4, X = mix(i % 10, j % 10 + .32 * sin((m.t || 0) * 1.1 + a), f), Y = mix(floor(i / 10), floor(j / 10) + .32 * cos((m.t || 0) * 1.3 + a * 1.7), f); pen.ball(g, gx + q * (X + .5), gy + q * (Y + .5), q * .4, i < 92 ? '#4f86dd' : '#e8a033'); }
    const rows = [['수소', '100개 중 92개', '#4f86dd', TAG[0]], ['헬륨', '100개 중 8개', '#e8a033', TAG[1]], ['나머지 모두', small ? '1000개 중 1~2개' : '1000개 중 1개나 2개', '#8d99a5', C.ink]], rh = H / 3;
    rows.forEach(([n, t, c, d], i) => { const y = y0 + rh * i; card(g, X, y + (small ? 2 : 4), x1 - X, rh - (small ? 5 : 10)); pen.ball(g, X + (small ? 14 : 34), y + rh / 2, small ? 7 : 14, c); pen.text(g, n, X + (small ? 28 : 64), y + rh * .34, fs, {al: 'left', halo: 0, w: 600, c: d}); pen.text(g, t, X + (small ? 28 : 64), y + rh * .68, px, {al: 'left', halo: 0, c: C.soft}); });
  };

  const P2 = {
    k: '별의 성분', nick: '검은 선으로 원소 찾기', s: {el: 4, T: 5800, fd: 0}, b: {el: 0, T: 5800, fd: 0}, act: 'T', cols: '1.05fr 1.25fr 1.1fr',
    n: {
      el: {i: 1, at: [0, 0], n: '살펴볼 원소', u: '', min: 0, max: 5, step: 1, x0: 0, fmt: v => EL[clamp(round(v), 0, 5)].n, c: UP, tag: () => ''},
      T: {i: 1, at: [0, 1], n: '별의 겉 온도', u: 'K', min: 4000, max: 20000, step: 100, x0: 4000, c: HOT},
      A: {at: [1, 0], n: '별 속의 양', un: () => '개', c: MANY, plain: 1, tag: () => '', f: s => EL[eli(s)].many, fmt: v => amount(v), e: () => '수소 100만 개당'},
      R: {at: [1, 1], n: '삼킬 준비가 된 원자', un: s => (M.ready(eli(s), s.T) > 1e-13 ? '개' : ''), c: RDY, t: RDYT, plain: 1, tag: () => '', f: s => M.ready(eli(s), s.T), fmt: v => brief(v), e: s => ['둘째 계단에 있는 것', '높은 계단에 있는 것', '전자를 잃지 않은 것', '높은 계단에 있는 것', '전자 하나를 잃은 것', '전자를 잃지 않은 것'][eli(s)]},
      D: {at: [2, .5], n: '검은 선의 진하기', u: '%', c: DIP, f: s => M.deep(eli(s), s.T) * 100, lo: () => 0, hi: () => 105, tag: () => '', e: s => (M.deep(eli(s), s.T) < .1 ? '거의 안 보여요' : '그림으로 견주려고 정한 값')},
    },
    l: [['el', 'A'], ['el', 'R', '원소마다 달라요'], ['T', 'R', '온도에도 달라져요'], ['A', 'D', '많을수록'], ['R', 'D', '준비될수록']],
    steps: [
      {
        k: '예상', h: '별빛의 검은 선들은<br>누가 만들었을까요?', p: '진한 선도 있고 옅은 선도 있어요. 자리도 제멋대로인 것처럼 보여요.',
        s: {el: 4, T: 5800, fd: 0}, show: [], lit: [], fix: 1, ui: {name: 1}, ask: ['원소 하나가 다 만들었다', '여러 원소의 선이 섞였다', '별마다 아무렇게나 생겼다'],
        a: {h: '여러 원소의 선이<br>한 띠에 섞여 있어요', show: [], ui: {name: 2}, p: ['원소 하나가 만드는 선은 몇 자리로 정해져 있어요. 이 많은 선을 혼자 만들 수 없어요.', '맞아요. 별의 대기에 여러 원소가 함께 있으니까요.', '자리는 원소마다 정해져 있어요. 그래서 이름을 붙일 수 있어요.']},
        go: '직접 찾아볼까요?',
      },
      {
        k: '대어 보기', h: '원소의 띠를 별빛 아래로<br>끌어다 대어 보세요', p: '아래는 실험실에서 찍어 둔 원소의 띠예요. 밝은 선이 별빛의 검은 선과 만나면 그 원소가 있는 거예요. 세 가지 이상 대어 보세요.',
        s: {el: 4, T: 5800, fd: 0}, show: [], lit: [], fix: 1, ui: {match: 1}, need: ({s}) => [0, 1, 2, 3, 4, 5].filter(i => has(s.fd, i)).length >= 3,
        a: {h: '자리가 맞으면<br>그 원소가 있는 거예요', show: [], ui: {match: 1, demo: 1}, p: '남은 띠도 대어 보세요. 헬륨은 이 별에 많이 있는데도 맞는 선이 없어요. 왜 그런지는 곧 알게 돼요.'},
      },
      {
        k: '진하기', h: '가장 진한 칼슘이<br>가장 많은 것은 아니에요', p: '칼슘의 선은 수소의 선보다 훨씬 진해요. 그런데 칼슘은 수소 100만 개에 2개뿐이에요. 진하기에는 다른 까닭이 있어요.',
        s: {el: 4, T: 5800, fd: 0}, b: {el: 0, T: 5800, fd: 0}, show: ['A'], lit: ['el', 'A'], fix: 1, ui: {rare: 1},
      },
      {
        k: '준비', h: '삼킬 준비가 된 원자가<br>몇 개인지가 달라요', p: '수소가 눈에 보이는 빛을 삼키려면 전자가 이미 둘째 계단에 있어야 해요. 태양 같은 별에서는 그런 수소가 2억 개 중 하나쯤이에요.',
        s: {el: 0, T: 5800, fd: 0}, b: {el: 0, T: 5800, fd: 0}, show: ['A', 'R'], lit: ['el', 'R'], fix: 1, ui: {queue: 1},
      },
      {
        k: '온도', h: '온도가 달라지면<br>진한 선도 달라져요', p: '수소의 선은 약 1만 K 별에서 가장 진해요. 더 차가우면 둘째 계단에 오른 수소가 적고, 더 뜨거우면 전자를 아예 잃어요. 별의 분광형이 이렇게 갈려요.',
        s: {el: 0, T: 9900, fd: 0}, b: {el: 0, T: 5800, fd: 0}, lit: ['T', 'R', 'D'], fix: 1, ui: {curve: 1, swing: 1},
      },
      {
        k: '세어 보기', h: '온도까지 셈하고 나니<br>별은 거의 수소와 헬륨이었어요', p: '1925년 세실리아 페인이 온도를 넣어 다시 셈했어요. 별도 지구와 비슷한 물질일 거라던 생각이 뒤집혔어요.',
        s: {el: 0, T: 5800, fd: 0}, b: {el: 0, T: 5800, fd: 0}, lit: ['A'], fix: 1, ui: {count: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.T)} K 별에서<br>${EL[eli(s)].n}의 선은 ${M.deep(eli(s), s.T) < .1 ? '거의 안 보여요' : M.deep(eli(s), s.T) < .55 ? '옅어요' : '진해요'}`, p: '온도를 끌고 원소를 바꿔 보세요. 별 속의 양은 그대로인데 선의 진하기가 달라져요. 진하기는 견주기 쉽게 정한 값이에요.',
        s: {el: 1, T: 5800, fd: 0}, b: {el: 0, T: 5800, fd: 0}, ui: {curve: 1, knob: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 별빛을 보고<br>어떤 별인지 맞혀 보세요', p: '별빛의 검은 선을 원소의 띠와 견주어 보세요. 칼슘과 철의 선은 보이지 않아요.',
            s: {el: 1, T: 18000, fd: 0}, b: {el: 1, T: 18000, fd: 0}, show: [], lit: [], fix: 1, ui: {match: 2, nt: 1}, keep: 1, after: {demo: 1}, ask: ['태양보다 훨씬 뜨거운 별', '태양과 비슷한 별', '태양보다 차가운 별'], ok: 0,
            yes: '맞았어요.<br>헬륨의 선이 실마리예요', yp: '헬륨의 전자를 높은 계단에 올리려면 아주 뜨거워야 해요. 칼슘과 철은 전자를 여러 개 잃어서 이 색들을 못 삼켜요. 약 18000 K인 푸른 별이에요.',
            why: ['', '태양과 비슷한 별에서는 헬륨 선이 안 보이고 칼슘 선이 가장 진했어요.', '차가운 별이라면 칼슘과 나트륨, 철의 선이 진해야 해요.'],
          },
          {
            h: '수소의 선이 가장 진해지는<br>온도를 찾아보세요', p: '별의 온도를 바꾸면서 위쪽 띠의 수소 선을 잘 보세요.',
            s: {el: 0, T: 5000, fd: 0}, b: {el: 0, T: 5000, fd: 0}, show: ['A'], fix: ['el'], ui: {curve: 1, knob: 1, mark: 1, only: 1}, after: {only: 0, knob: 0, swing: 1}, then: mark, btn: '이 온도예요',
            ok: ({s}) => s.T >= 8800 && s.T <= 11200, yes: '맞았어요.<br>1만 K 근처예요', yp: '직녀성처럼 하얀 A형 별이 여기에 있어요. 수소가 더 많아서가 아니라 준비된 수소가 많아서 진한 거예요.',
            no: ({s}) => (s.T < 8800 ? '아직 둘째 계단에 오른 수소가 적어요. 더 뜨거워야 해요.' : '너무 뜨거워서 수소가 전자를 잃고 있어요.'),
          },
          {
            h: '나트륨 선이 안 보이는 별에는<br>나트륨도 없을까요?', p: '15000 K인 푸른 별이에요. 별빛에 노란 나트륨 선이 없어요.',
            s: {el: 2, T: 15000, fd: 0}, b: {el: 2, T: 15000, fd: 0}, show: ['A'], lit: ['el', 'T'], fix: 1, ui: {curve: 1, mark: 1, only: 2}, after: {only: 0, swing: 2}, then: mark, ask: ['선이 없으니 나트륨도 없다', '있어도 전자를 잃어 못 삼킨다', '나트륨 선은 눈에 안 보인다'], ok: 1,
            yes: '맞았어요.<br>있어도 안 보일 수 있어요', yp: '뜨거우면 나트륨은 전자를 잃고 노란빛을 삼키지 못해요. 그래서 별의 성분을 알려면 온도부터 알아야 해요.',
            why: ['헬륨도 태양에 많이 있는데 선이 안 보였지요.', '', '나트륨 선은 눈에 잘 띄는 노란색이에요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {d: 0}; },
    /* 만지면 옅은 손잡이가 사라지고, 5초쯤 쉬면 지금 값에서 다시 나선다 */
    touch(m) { m.mem.own = 1; m.mem.rest = 0; },
    tick(m, e) { if (m.mem.own && !m.hold && (m.mem.rest = (m.mem.rest || 0) + e) > 5) { m.mem.own = 0; m.mem.t1 = m.t; } },
    knobs(m) {
      if (m.ui.match === 1) { const G = mgeo(m), o = []; EL.forEach((e, i) => { for (const q of [.06, .3, .55, .8]) o.push({id: `e${i}`, x: mix(G.x0, G.x1, q), y: G.y(i) + G.sh / 2, r: 44}); }); return o; }
      if (m.ui.knob) { const G = cgeo(m); return [{id: 'T', x: G.X(m.s.T), y: G.bot + (m.small ? 3 : 6), r: 34}]; }
      return [];
    },
    grab(m, id, p) { if (id[0] === 'e') { const i = +id[1], G = mgeo(m); m.mem.d = {i, y: G.y(i), go: 0, dy: p ? p.y - G.y(i) : 0}; } },
    pull(m, id, x, y) {
      if (id[0] === 'e') { const G = mgeo(m), d = m.mem.d; if (!d) return; const q = clamp(y - (d.dy || 0), G.top + G.bh + 4, G.y(5)); if (abs(q - G.y(d.i)) > 5) d.go = 1; d.y = q; return; }
      m.mem.own = 1; m.mem.rest = 0; const G = cgeo(m), k = clamp((x - G.X0) / (G.X1 - G.X0), 0, 1); m.set({T: round(mix(sqrt(TR[0]), sqrt(TR[1]), k) ** 2 / 100) * 100}, 'T');
    },
    /* 별빛 가까이 놓거나 살짝 누르면 대어 본 것으로 친다 */
    drop(m, id) { const d = m.mem.d; if (!d) return; const G = mgeo(m); m.mem.d = 0; if (d.i === 0 || !d.go || d.y < G.y(d.i) - G.row * .6) m.set({fd: round(clamp(m.s.fd || 0, 0, 63)) | (1 << d.i)}, 'fd'); },
    draw(g, w, h, m) {
      const {ui} = m; if (!m.mem) m.mem = {d: 0};
      room(g, w, h, m);
      if (ui.name) return names(g, w, h, m, ui.name > 1);
      if (ui.demo && !m.mem.seen) { m.mem.seen = 1; mark(m); }
      if (ui.match) return match(g, w, h, m, ui.match > 1 ? {T: 18000, all: 1, demo: ui.demo} : {demo: ui.demo});
      if (ui.rare) return rare(g, w, h, m);
      if (ui.queue) return queue(g, w, h, m);
      if (ui.count) return count(g, w, h, m);
      curves(g, w, h, m, {knob: ui.knob, mark: 1, only: ui.only ? eli(m.s) : null, hide: ui.only, swing: ui.swing, ghost: ui.knob && !m.task});
    },
  };
  Flow.add('E35-02', {parts: [P1, P2]});
})();
