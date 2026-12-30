/* E35-01 별의 핵융합: 수소가 헬륨으로 합쳐지며 가벼워진 만큼 에너지가 나온다. 무거운 별일수록 빨리 써서 일찍 사라진다.
   저울의 기울기, 양성자의 크기와 거리는 과장했다. 계산은 E35-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E35_01, L = Flow.light;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, log10} = Math;
  const HOT = '#c2442d', GAS = C.blue, MASS = C.plum, EN = C.orange, ENT = C.orangeT, PRO = '#d9432f', NEU = '#8d99a5', FORCE = '#6350b4', LIFE = C.green;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).split('').map(c => SUP[c]).join('');
  const joule = q => { if (!(q > 0)) return '0'; const e = floor(q + 1e-6), a = 10 ** (q - e); return a >= 9.95 ? `1.0×10${sup(e + 1)}` : `${num(a, 1)}×10${sup(e)}`; };
  const sig = v => (v >= 100 ? num(round(v / 10 ** (floor(log10(v)) - 1)) * 10 ** (floor(log10(v)) - 1)) : v >= 10 ? num(v) : trim(v, 1));
  const han = v => (v >= 1e8 ? `${sig(v / 1e8)}억` : v >= 1e4 ? `${sig(v / 1e4)}만` : sig(v));
  const gram = (v, d = 1) => (v >= 1e6 ? [trim(v / 1e6, d), '톤'] : v >= 1000 ? [trim(v / 1000, d), 'kg'] : v >= .1 ? [trim(v, v < 1 ? 2 : d), 'g'] : v > 0 ? [trim(v * 1000, v < .01 ? 1 : 0), 'mg'] : ['0', 'g']);
  const seed = n => { let x = n * 9301 + 49297; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#fff4e6', '#fffdfa');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 10, 0); s.addColorStop(0, 'rgba(255,253,250,1)'); s.addColorStop(1, 'rgba(255,253,250,0)'); g.fillStyle = '#fffdfa'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 80, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 16), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff') => { g.save(); g.shadowColor = 'rgba(120,70,20,.14)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, 12, c); g.restore(); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };
  const proton = (g, x, y, r, a = 1) => { pen.ball(g, x, y, r, PRO, a); if (r > 5) { g.save(); g.globalAlpha = a; pen.text(g, '+', x, y + .5, r * 1.5, {halo: 0, c: '#fff', w: 700}); g.restore(); } };
  const helium = (g, x, y, r) => { pen.ball(g, x - r * .62, y + r * .55, r, NEU); pen.ball(g, x + r * .66, y - r * .6, r, NEU); proton(g, x - r * .6, y - r * .62, r); proton(g, x + r * .62, y + r * .56, r); };
  /* 별 색: 겉 온도에 따라 붉은색에서 푸른색으로 */
  const HUE = [[3500, 244, 128, 66], [4500, 250, 168, 88], [5780, 255, 216, 104], [7000, 255, 243, 214], [9500, 226, 235, 255], [14000, 178, 203, 255], [22000, 140, 176, 255]];
  const hue = T => { let i = 0; while (i < HUE.length - 2 && T > HUE[i + 1][0]) i++; const a = HUE[i], b = HUE[i + 1], k = clamp((T - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(j => round(mix(a[j], b[j], k))); };
  const star = (g, x, y, r, T, o = {}) => {
    const c = hue(T);
    if (o.glow !== 0) glow(g, x, y, r * (o.glow || 1.9), c.join(), .5);
    const s = g.createRadialGradient(x - r * .2, y - r * .2, r * .1, x, y, r); s.addColorStop(0, '#fffef6'); s.addColorStop(.5, `rgb(${c.map(v => round(mix(v, 255, .25))).join()})`); s.addColorStop(1, `rgb(${c.join()})`);
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = s; g.fill();
  };
  const night = (g, x, y, w, h, n = 60) => {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip(); pen.fade(g, x, y, w, h, '#141a33', '#1f2747');
    const d = seed(7); for (let i = 0; i < n; i++) pen.dot(g, x + d() * w, y + d() * h, .5 + d() * .9, `rgba(255,255,255,${.25 + d() * .4})`);
    g.restore();
  };

  /* ── 1-1. 태양이 버틸 수 있는 시간 ── */
  const heap = (g, x, y, z) => { const d = seed(3); for (const [a, b, r] of [[-16, 6, 9], [0, 8, 10], [15, 7, 9], [-8, -5, 9], [8, -4, 9], [0, -15, 8]]) { g.beginPath(); for (let i = 0; i < 6; i++) { const q = i * PI / 3 + .4, R = r * z * (.85 + d() * .3); g[i ? 'lineTo' : 'moveTo'](x + a * z + cos(q) * R, y + b * z + sin(q) * R); } g.closePath(); g.fillStyle = '#343b45'; g.fill(); g.strokeStyle = '#59636f'; g.lineWidth = 1; g.stroke(); } };
  const flame = (g, x, y, z, t) => { for (const [k, c] of [[1, '#f28a2c'], [.6, '#ffd257']]) { const s = 1 + (still ? 0 : .09 * sin(t * 9 + k * 5)); g.beginPath(); g.moveTo(x - 13 * z * k, y); g.quadraticCurveTo(x - 15 * z * k, y - 17 * z * k, x, y - 34 * z * k * s); g.quadraticCurveTo(x + 15 * z * k, y - 17 * z * k, x + 13 * z * k, y); g.closePath(); g.fillStyle = c; g.fill(); } };
  const sources = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0;
    if (!open) {
      const cx = (x0 + x1) / 2, r = H * (small ? .3 : .3), y = y0 + H * .46; star(g, cx, y, r, 5780, {glow: 1.75});
      pen.text(g, '지금까지 46억 년', cx, y1 - (small ? 13 : 24), small ? 14 : 18, {w: 600}); pen.text(g, '?', cx, y, r * .9, {halo: 0, c: 'rgba(150,84,10,.75)', w: 600});
      return;
    }
    const px = small ? 13 : 16, rows = [['석탄처럼 탄다면', '약 4000년', .0000043, '#4a5561'], ['줄어들며 식는다면', '수천만 년', .0065, '#a5552f'], ['수소가 합쳐진다면', '약 100억 년', 1, EN]], RH = (H - (small ? 24 : 40)) / 3, bx = x0 + (small ? 62 : 118), bw = x1 - bx - (small ? 8 : 20), k = still ? 1 : ease(clamp(m.t / 2.4, 0, 1));
    rows.forEach(([a, b, v, c], i) => {
      const y = y0 + RH * i, cy = y + RH / 2 - 2, z = small ? .72 : 1.35, ix = x0 + (small ? 30 : 58);
      card(g, x0, y, x1 - x0, RH - (small ? 5 : 10));
      if (i === 0) { flame(g, ix, cy + 2 * z, z, m.t); heap(g, ix, cy + 8 * z, z * .8); }
      if (i === 1) { star(g, ix, cy, 17 * z, 3500, {glow: 1.3}); for (let j = 0; j < 4; j++) { const q = j * PI / 2 + PI / 4; pen.arrow(g, ix + cos(q) * 29 * z, cy + sin(q) * 29 * z, ix + cos(q) * 19 * z, cy + sin(q) * 19 * z, '#a5552f', small ? 2 : 3.4); } }
      if (i === 2) { star(g, ix, cy, 19 * z, 5780, {glow: 1.5}); helium(g, ix, cy, 5 * z); }
      const by = cy + (small ? 9 : 14), bh = small ? 11 : 20, L0 = max(small ? 2 : 3, bw * v / 1.02 * (i === 2 ? k : 1));
      pen.text(g, a, bx, cy - (small ? 9 : 16), px, {al: 'left', halo: 0, w: 600}); pen.text(g, b, x1 - (small ? 8 : 20), cy - (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c: i === 2 ? ENT : c});
      pen.box(g, bx, by - bh / 2, bw, bh, 3, '#f1ede6'); pen.box(g, bx, by - bh / 2, L0, bh, 3, c);
    });
    const X = bx + bw * .46 / 1.02, yb = y0 + RH * 3; pen.line(g, [[X, y0 + 2], [X, yb - (small ? 2 : 4)]], '#2f6fd0', small ? 1.8 : 2.6, [6, 5]);
    pen.text(g, small ? '이미 46억 년' : '태양은 이미 46억 년을 빛났어요', X, yb + (small ? 8 : 15), fs, {halo: 0, w: 600, c: C.blue});
  };

  /* ── 1-2. 달려드는 양성자 두 개와 온도계 ── */
  const TT = [100, 3000];
  const tgeo = m => { const {small} = m, {x0, y0, y1} = area(m); return {x: x0 + (small ? 26 : 44), top: y0 + (small ? 14 : 30), bot: y1 - (small ? 26 : 54)}; };
  const tubeY = (m, T) => { const G = tgeo(m); return mix(G.bot, G.top, (T - TT[0]) / (TT[1] - TT[0])); };
  const tube = (g, m) => {
    const {small, s} = m, G = tgeo(m), W = small ? 11 : 20, px = small ? 13 : 15, y = tubeY(m, s.T), R = small ? 11 : 20;
    pen.box(g, G.x - W / 2 - 3, G.top - 8, W + 6, G.bot - G.top + 20, W / 2 + 3, '#fff'); g.beginPath(); g.arc(G.x, G.bot + R * .8, R + 3, 0, 7); g.fillStyle = '#fff'; g.fill();
    pen.box(g, G.x - W / 2, G.top - 5, W, G.bot - G.top + 14, W / 2, '#f0e9e2'); g.beginPath(); g.arc(G.x, G.bot + R * .8, R, 0, 7); g.fillStyle = HOT; g.fill(); g.fillStyle = HOT; g.fillRect(G.x - W / 2 + 1, y, W - 2, G.bot - y + R * .5);
    for (const [T, t] of [[1000, '1000만'], [1500, small ? '태양 중심' : '태양의 중심']]) { const Y = tubeY(m, T); pen.line(g, [[G.x + W / 2 + 3, Y], [G.x + W / 2 + (small ? 9 : 15), Y]], T === 1000 ? FORCE : '#8a7b6c', small ? 2 : 3); pen.text(g, t, G.x + W / 2 + (small ? 12 : 20), Y, px, {al: 'left', c: T === 1000 ? FORCE : '#75685b', w: 600}); }
  };
  const meet = (g, m, bx, by, bw, bh, o = {}) => {
    const {small, s, fs} = m, T = s.T, on = M.fused(T), cx = bx + bw / 2, cy = by + bh * .47, r = small ? 12 : bw > 340 ? 27 : 20, v = M.speed(T), P = 2.9 * (610 / v) ** .8 + .6, ph = still ? .3 : (m.t % P) / P, reach = bw / 2 - r - (small ? 8 : 18);
    g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.clip(); const q = clamp(T / 3000, 0, 1); pen.fade(g, bx, by, bw, bh, `rgb(255,${round(mix(246, 214, q))},${round(mix(236, 178, q))})`, `rgb(255,${round(mix(250, 233, q))},${round(mix(244, 208, q))})`);
    const near = on ? r * .55 : min(reach * .72, r * 1.35 + r * .55 * (1000 / T - 1) ** .7 + r * .3), u = ph * 2 - 1, sep = u < 0 || !on ? sqrt(near * near + (reach * reach - near * near) * u * u) : near, dir = u < 0 ? 1 : -1;
    if (on && u >= 0) {
      const k = clamp(u / .16, 0, 1); glow(g, cx, cy, r * (3 + 5 * k), '255,190,70', .75 * (1 - k * .75));
      const f = u * reach * 1.7;
      for (const [a, t, c] of [[-.7, '양전자', PRO], [2.8, '중성미자', '#7b8794']]) { const X = cx + cos(a) * f, Y = cy + sin(a) * f * .7; if (f > r * 1.4) { pen.ball(g, X, Y, small ? 4 : 7, c); if (f < reach && f > r * 3.2) pen.text(g, t, X, Y - (small ? 12 : 19), small ? 13 : 14, {c: c === PRO ? HOT : C.soft}); } }
      proton(g, cx - r * .55, cy, r); pen.ball(g, cx + r * .62, cy + r * .2, r, NEU);
      pen.chip(g, '합쳐졌어요', cx, cy + r * 2.4 + 4, fs, {c: ENT, W: m.w});
    } else {
      const F = clamp((r * 3 / sep) ** 2, .12, 1.25) * (small ? 24 : 50), V = clamp(v / 610, .3, 1.5) * (small ? 24 : 48);
      for (const d of [-1, 1]) {
        const X = cx + d * sep; for (let i = 3; i > 0; i--) pen.dot(g, X + d * dir * i * V * .28, cy, r * (1 - i * .16), `rgba(217,67,47,${.13 - i * .03})`);
        pen.arrow(g, X, cy + r + (small ? 7 : 12), X + d * F, cy + r + (small ? 7 : 12), FORCE, small ? 3 : 5); if (sep < reach * .96) pen.arrow(g, X, cy - r - (small ? 6 : 11), X - d * dir * V, cy - r - (small ? 6 : 11), EN, small ? 3 : 5);
        proton(g, X, cy, r);
      }
    }
    pen.text(g, on ? '가끔 뚫고 들어가 합쳐져요' : '밀어내서 되돌아가요', cx, by + bh - (small ? 14 : 28), small ? 13 : 17, {w: 600, halo: 0, c: on ? ENT : FORCE});
    if (!o.bare) { pen.text(g, '빠르기', bx + (small ? 8 : 18), by + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: ENT}); pen.text(g, '밀어내는 힘', bx + (small ? 56 : 80), by + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: FORCE}); }
    g.restore();
  };
  const crash = (g, w, h, m) => { const {small} = m, {x0, x1, y0, y1} = area(m), l = small ? 104 : 178; tube(g, m); meet(g, m, x0 + l, y0, x1 - x0 - l, y1 - y0); };

  /* ── 1-3. 수소 넷이 헬륨 하나로 ── */
  const merge = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, r = small ? 11 : 24, cy = y0 + H * .45, ax = x0 + W * .2, bx = x0 + W * .56, px = small ? 13 : 16, t = still ? .8 : m.t % 4 / 4, k = still ? 1 : ease(clamp(t * 3, 0, 1));
    card(g, x0, y0, W * .4 - (small ? 3 : 8), H); card(g, x0 + W * .4 + (small ? 3 : 8), y0, W * .6 - (small ? 3 : 8), H, '#fffaf0');
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = mix(1.9, 1.35, k), j = still ? 0 : sin(m.t * 5 + a + b * 2) * 1.5; proton(g, ax + a * r * q + j, cy + b * r * q, r); }
    pen.text(g, '수소 원자핵 4개', ax - (small ? 2 : 4), y1 - (small ? 14 : 28), px, {halo: 0, w: 600, c: HOT});
    pen.arrow(g, x0 + W * .4 - (small ? 11 : 24), cy, x0 + W * .4 + (small ? 13 : 28), cy, C.ink, small ? 4 : 7);
    glow(g, bx, cy, r * (4.2 + (still ? 0 : .5 * sin(m.t * 3))), '255,196,80', .8); helium(g, bx, cy, r);
    pen.text(g, '헬륨 원자핵 1개', bx, y1 - (small ? 14 : 28), px, {halo: 0, w: 600});
    const f = still ? .62 : clamp((t - .25) / .7, 0, 1), X = bx + r * 2.6, D = x1 - X - (small ? 54 : 96), rows = [['빛', -1.05], ['양전자 2개', 0], ['중성미자 2개', 1.05]];
    rows.forEach(([n, d], i) => {
      const y = cy + d * (small ? 38 : 82), x = X + D * mix(.1, .62, f) * (i ? 1 : 1);
      if (i === 0) for (const e of [0, 1]) L.packet(g, x + e * (small ? 9 : 20), y - (small ? 6 : 12) + e * (small ? 12 : 24), 0, 2.16, still ? 0 : m.t, small);
      else for (const e of [0, 1]) { pen.ball(g, x + e * (small ? 12 : 24), y, small ? 4.5 : 8, i === 1 ? PRO : '#a7b2bd'); if (i === 1 && !small) pen.text(g, '+', x + e * 24, y + .5, 12, {halo: 0, c: '#fff', w: 700}); }
      pen.text(g, small ? n.replace(' 2개', '') : n, x1 - (small ? 6 : 18), y, px, {al: 'right', halo: 0, w: 600, c: i === 0 ? ENT : C.ink});
    });
  };

  /* ── 1-4. 저울 ── */
  const scale = (g, w, h, m, hide) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = (x0 + x1) / 2, a = min(W * .29, small ? 112 : 250), py = y0 + H * (small ? .2 : .2), tilt = (still ? .1 : .1 * (1 - Math.exp(-m.t * 1.6) * cos(m.t * 4))), base = y1 - (small ? 26 : 46), px = small ? 13 : 16;
    pen.box(g, cx - (small ? 3 : 5), py, small ? 6 : 10, base - py, 3, '#8a7b6c'); pen.box(g, cx - (small ? 26 : 54), base - (small ? 5 : 9), small ? 52 : 108, small ? 6 : 11, 4, '#6f6254');
    const E = d => [cx + d * a * cos(tilt), py - d * a * sin(tilt)];
    pen.line(g, [E(-1), E(1)], '#8a7b6c', small ? 6 : 11); pen.dot(g, cx, py, small ? 6 : 11, '#5c5044');
    [-1, 1].forEach((d, i) => {
      const [X, Y] = E(d), py2 = Y + H * (small ? .44 : .45), pw = small ? 46 : 92, r = small ? 8.5 : 18;
      pen.line(g, [[X - pw, py2], [X, Y], [X + pw, py2]], '#a99a89', small ? 1.5 : 2.4);
      g.beginPath(); g.moveTo(X - pw - 4, py2); g.lineTo(X + pw + 4, py2); g.quadraticCurveTo(X, py2 + (small ? 20 : 40), X - pw - 4, py2); g.fillStyle = '#d6c6b2'; g.fill();
      if (i === 0) for (const e of [-1.5, -.5, .5, 1.5]) proton(g, X + e * r * 2.1, py2 - r, r); else helium(g, X, py2 - r * 1.6, r);
      pen.text(g, i ? '헬륨 1개' : '수소 4개', X, py2 + (small ? 25 : 48), px, {w: 600, c: i ? C.ink : HOT});
      if (!hide) pen.chip(g, i ? '4.0026 u' : '4.0313 u', X, Y - (small ? 15 : 28), fs, {c: MASS, W: w});
    });
    if (!hide) pen.text(g, small ? '0.7%만큼 가벼워요. 기울기는 과장했어요' : '0.7%만큼 가벼워졌어요. 저울의 기울기는 과장해 그렸어요', cx, y1 - (small ? 8 : 15), px, {halo: 0, c: C.soft});
  };

  /* ── 1-5. 얇아도 아주 넓은 판 ── */
  const plate = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = (x0 + x1) / 2, a = W * (small ? .36 : .34), b = H * .29, cy = y0 + H * .4, k = still ? 1 : ease(clamp(m.t / 1.6, 0, 1)), A = mix(.12, 1, k), th = small ? 6 : 11;
    glow(g, cx, cy, a * 1.5, '255,196,80', .5 * k);
    const top = [[cx, cy - b * A], [cx + a * A, cy], [cx, cy + b * A], [cx - a * A, cy]];
    pen.area(g, [top[3], top[2], [top[2][0], top[2][1] + th], [top[3][0], top[3][1] + th]], '#c9631b'); pen.area(g, [top[2], top[1], [top[1][0], top[1][1] + th], [top[2][0], top[2][1] + th]], '#e07b26');
    pen.area(g, top, '#ffc861'); for (let i = 1; i < 6; i++) { const q = i / 6; pen.line(g, [[mix(top[3][0], top[0][0], q), mix(top[3][1], top[0][1], q)], [mix(top[2][0], top[1][0], q), mix(top[2][1], top[1][1], q)]], 'rgba(255,255,255,.55)', 1.4); pen.line(g, [[mix(top[0][0], top[1][0], q), mix(top[0][1], top[1][1], q)], [mix(top[3][0], top[2][0], q), mix(top[3][1], top[2][1], q)]], 'rgba(255,255,255,.55)', 1.4); }
    pen.text(g, joule(log10(M.energy(M.lost(s.H, s.T)))) + ' J', cx, cy - (small ? 4 : 6), small ? 20 : 36, {halo: 0, w: 600, c: '#7a3c06'}); pen.text(g, '부피가 에너지예요', cx, cy + (small ? 15 : 28), small ? 13 : 16, {halo: 0, c: '#7a3c06'});
    const px = small ? 13 : 16, o = small ? 14 : 24;
    pen.text(g, small ? '빛의 속력' : '빛의 속력, 1초에 30만 km', cx - a * .5 - (small ? 8 : 16), cy + b * .5 + th + o, px, {al: 'right', w: 600, c: C.ink}); pen.text(g, small ? '빛의 속력' : '빛의 속력, 1초에 30만 km', cx + a * .5 + (small ? 8 : 16), cy + b * .5 + th + o, px, {al: 'left', w: 600, c: C.ink});
    pen.line(g, [[cx, cy + b + th / 2], [cx, cy + b + th + (small ? 12 : 26)]], MASS, small ? 1.8 : 2.8); pen.chip(g, `두께는 줄어든 질량 ${gram(M.lost(s.H, s.T)).join(' ')}`, cx, cy + b + th + (small ? 22 : 42), fs, {c: MASS, W: w});
  };

  /* ── 1-6. 풍선 하나의 수소, 트럭 한 대의 석탄 ── */
  const truck = (g, x, y, z) => {
    pen.box(g, x - 60 * z, y - 12 * z, 122 * z, 7 * z, 2, '#4b5561');
    heap(g, x - 42 * z, y - 42 * z, z * .85); heap(g, x - 16 * z, y - 46 * z, z * .95); heap(g, x + 8 * z, y - 42 * z, z * .85);
    pen.area(g, [[x - 64 * z, y - 40 * z], [x + 26 * z, y - 40 * z], [x + 22 * z, y - 12 * z], [x - 58 * z, y - 12 * z]], '#2f6fb4'); pen.line(g, [[x - 40 * z, y - 38 * z], [x - 38 * z, y - 14 * z]], '#24598f', 2 * z); pen.line(g, [[x - 6 * z, y - 38 * z], [x - 7 * z, y - 14 * z]], '#24598f', 2 * z);
    pen.box(g, x + 30 * z, y - 46 * z, 32 * z, 36 * z, 5 * z, '#e8a33a'); pen.box(g, x + 44 * z, y - 41 * z, 15 * z, 14 * z, 2 * z, '#cfe5f5');
    for (const d of [-44, -20, 44]) { pen.dot(g, x + d * z, y - 5 * z, 9.5 * z, '#262d35'); pen.dot(g, x + d * z, y - 5 * z, 4 * z, '#aab4be'); }
  };
  const house = (g, x, y, z, lit = 1) => { pen.box(g, x - 22 * z, y - 30 * z, 44 * z, 30 * z, 2, '#f0e2cf'); pen.area(g, [[x - 28 * z, y - 29 * z], [x, y - 52 * z], [x + 28 * z, y - 29 * z]], '#b3543c'); if (lit) glow(g, x - 8 * z, y - 17 * z, 16 * z, '255,206,90', .7); pen.box(g, x - 15 * z, y - 23 * z, 13 * z, 12 * z, 1, lit ? '#ffd15c' : '#9fb0c0'); pen.box(g, x + 4 * z, y - 21 * z, 11 * z, 21 * z, 1, '#8a5a3c'); };
  const compare = (g, w, h, m) => {
    const {small, fs, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, L0 = W * (small ? .3 : .28), gap = small ? 26 : 56, px = small ? 13 : 17, E = M.energy(M.lost(s.H, s.T)), bob = still ? 0 : sin(m.t * 1.4) * (small ? 2 : 4);
    card(g, x0, y0, L0, H); const bx = x0 + L0 / 2, by = y0 + H * .36 + bob, r = small ? 26 : 58;
    pen.line(g, [[bx, by + r], [bx + (small ? 3 : 6), by + r * 1.5], [bx - (small ? 3 : 5), by + r * 1.95]], '#a5927d', small ? 1.4 : 2.4); pen.ball(g, bx, by, r, '#e98a9b', .95); pen.area(g, [[bx - r * .1, by + r * 1.09], [bx + r * .1, by + r * 1.09], [bx, by + r * .96]], '#c96478');
    pen.text(g, '수소 1 g', bx, y1 - (small ? 30 : 56), fs, {halo: 0, w: 600, c: GAS}); pen.text(g, '풍선 하나', bx, y1 - (small ? 13 : 28), px, {halo: 0, c: C.soft});
    pen.text(g, '=', x0 + L0 + gap / 2, y0 + H / 2, small ? 24 : 46, {halo: 0, c: C.ink, w: 600});
    const X = x0 + L0 + gap, HH = (H - (small ? 6 : 14)) / 2, ww = x1 - X; card(g, X, y0, ww, HH); card(g, X, y1 - HH, ww, HH);
    truck(g, X + (small ? 54 : 118), y0 + HH * .76, small ? .72 : 1.5); pen.text(g, `석탄 ${num(M.coal(E))}톤`, x1 - (small ? 10 : 24), y0 + HH * .4, fs, {al: 'right', halo: 0, w: 600, c: ENT}); pen.text(g, small ? '큰 트럭 한 대' : '큰 트럭 한 대를 태운 열', x1 - (small ? 10 : 24), y0 + HH * .66, px, {al: 'right', halo: 0, c: C.soft});
    house(g, X + (small ? 54 : 118), y1 - HH * .2, small ? .95 : 1.75); pen.text(g, `${num(M.homes(E))}년`, x1 - (small ? 10 : 24), y1 - HH * .6, fs, {al: 'right', halo: 0, w: 600, c: ENT}); pen.text(g, small ? '한 집이 쓰는 전기' : '한 집이 그동안 쓰는 전기', x1 - (small ? 10 : 24), y1 - HH * .34, px, {al: 'right', halo: 0, c: C.soft});
  };

  /* ── 1-7. 에너지 사다리. 한 칸이 10배 ── */
  const DAY = 8.64e13, LAND = [[11.806, '트럭 한 대의 석탄'], [log10(DAY), '큰 발전소의 하루'], [log10(DAY * 365), '큰 발전소의 1년'], [17.2, '우리나라 전기 한 달']];
  const ladder = (g, m, x, y, w, h, goal) => {
    const {small, s, fs} = m, px = small ? 13 : 16, E = M.lost(s.H, s.T) ? log10(M.energy(M.lost(s.H, s.T))) : 0, top = y + (small ? 16 : 32), bot = y + h - (small ? 14 : 26), Y = q => mix(bot, top, clamp((q - 11) / 7, 0, 1)), cx = x + (small ? 20 : 48), bw = small ? 14 : 28;
    card(g, x, y, w, h); pen.box(g, cx - bw / 2, top, bw, bot - top, 4, '#f3ece2');
    for (let q = 11; q <= 18; q++) pen.line(g, [[cx - bw / 2, Y(q)], [cx + bw / 2, Y(q)]], '#d9cbb8', 1.2);
    if (E) { pen.box(g, cx - bw / 2, Y(E), bw, bot - Y(E), 4, EN); glow(g, cx, Y(E), small ? 18 : 38, '255,180,60', .7); }
    LAND.forEach(([q, t], i) => { const on = E >= q - .01, yy = Y(q), g0 = goal === i; pen.line(g, [[cx - bw / 2 - 2, yy], [cx + bw / 2 + (small ? 7 : 16), yy]], g0 ? C.green : on ? ENT : '#a89a89', g0 ? 3.4 : small ? 1.8 : 2.6); pen.text(g, small ? t.replace('우리나라 전기 한 달', '나라 전기 한 달') : t, cx + bw / 2 + (small ? 11 : 24), yy, px, {al: 'left', halo: 0, w: on || g0 ? 600 : 400, c: g0 ? C.green : on ? C.ink : C.soft}); });
    if (!E) pen.text(g, small ? '아직 합쳐지지 않아요' : '아직 나오지 않아요', x + w - (small ? 8 : 18), top - (small ? 2 : 8), px, {al: 'right', halo: 0, w: 600, c: FORCE});
    if (E && !small) pen.chip(g, `${joule(E)} J`, x + w - 14, Y(E), fs, {al: 'right', c: ENT, W: m.w});
  };
  const free1 = (g, w, h, m, goal) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), l = small ? 96 : 160, W = x1 - x0, r = small ? W - l - 6 : W * .42;
    tube(g, m); ladder(g, m, x1 - r, y0, r, y1 - y0, goal);
    if (!small) meet(g, m, x0 + l, y0, W - l - r - 16, y1 - y0, {bare: 1});
    if (!goal) for (const k of P1.knobs(m)) pen.knob(g, k.x, k.y, HOT, 'y', m.hot || m.hold, small ? 11 : 14);
  };

  /* ── 문제 그림 ── */
  const burn = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, px = small ? 13 : 17;
    [0, 1].forEach(i => {
      const x = x0 + (W + gap) * i, cx = x + W / 2, cy = y0 + H * .44, r = small ? 11 : 24; card(g, x, y0, W, H, i ? '#fffaf0' : '#fff');
      pen.text(g, i ? '합치기' : '태우기', cx, y0 + (small ? 15 : 28), fs, {halo: 0, w: 600, c: i ? ENT : C.blue});
      if (i) { glow(g, cx, cy, r * 4.4, '255,190,70', .85); helium(g, cx, cy, r); } else { flame(g, cx, cy + r * 1.9, small ? 1.5 : 3.2, m.t); pen.ball(g, cx, cy + r * 1.1, r * 1.05, '#5b8ce0'); for (const d of [-1, 1]) pen.ball(g, cx + d * r * 1.05, cy + r * 1.75, r * .62, '#f2f5f8'); }
      pen.text(g, i ? '수소가 헬륨이 돼요' : '수소가 물이 돼요', cx, y1 - (small ? 32 : 60), px, {halo: 0, c: C.soft});
      pen.text(g, i ? `${joule(log10(M.energy(M.lost(0))))} J` : open ? '1.4×10⁵ J' : '?', cx, y1 - (small ? 13 : 30), fs, {halo: 0, w: 600});
    });
  };
  const torus = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, px = small ? 13 : 16, d = seed(11);
    [0, 1].forEach(i => {
      const x = x0 + (W + gap) * i, cx = x + W / 2, cy = y0 + H * .43, R = min(W * .36, H * .29); card(g, x, y0, W, H);
      if (!i) { glow(g, cx, cy, R * 1.35, '255,190,70', .8); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#ffe2a0'; g.fill(); for (let k = 0; k < (small ? 150 : 210); k++) { const q = d() * 7, e = sqrt(d()) * (R - 4), j = still ? 0 : sin(m.t * 6 + k) * 1.2; pen.dot(g, cx + cos(q) * e + j, cy + sin(q) * e, small ? 2 : 3.4, PRO); } }
      else {
        const t0 = small ? 9 : 20, a = min(R * 1.28, W / 2 - t0 * 1.45 - (small ? 5 : 10)), b = a * .42;
        g.lineCap = 'round'; for (const [lw, c] of [[t0 * 2.9, '#5d6b79'], [t0 * 2.5, '#8d9aa7'], [t0 * 1.9, '#39424c'], [t0 * 1.3, '#b05ac6']]) { g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.strokeStyle = c; g.lineWidth = lw; g.setLineDash([]); g.stroke(); }
        for (let k = 0; k < 14; k++) { const q = k / 14 * 2 * PI + (still ? 0 : m.t * 2.2); pen.dot(g, cx + cos(q) * a, cy + sin(q) * b + sin(k * 5) * t0 * .3, small ? 2 : 3.6, '#ffe3ff'); }
      }
      pen.text(g, i ? '핵융합 장치' : '태양의 중심', cx, y1 - (small ? 33 : 62), fs, {halo: 0, w: 600}); pen.text(g, i ? '약 1억 °C' : '약 1500만 °C', cx, y1 - (small ? 14 : 30), px, {halo: 0, w: 600, c: HOT});
    });
  };

  const P1 = {
    k: '핵융합', nick: '가벼워진 만큼 빛나요', s: {T: 1500, H: 0}, b: {T: 1500, H: 0}, act: 'H', cols: '1.05fr 1fr 1.05fr 1.15fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도', u: '만 K', min: 100, max: 3000, step: 100, x0: 0, c: HOT},
      H: {i: 1, at: [0, 1], n: '합쳐진 수소', un: s => gram(M.grams(round(s.H)))[1], min: 0, max: 6, step: 1, x0: 0, fmt: v => gram(M.grams(round(v)))[0], c: GAS, tag: (s, b) => (round(s.H) === round(b.H) ? '' : `${han(10 ** (round(s.H) - round(b.H)))}배`)},
      v: {at: [1, 0], n: '양성자의 빠르기', u: 'km/s', c: EN, t: ENT, f: s => M.speed(s.T), pic: (g, w, h, m) => (m.act === 'T' ? false : 1), lo: () => 0, hi: () => 900, e: s => (M.fused(s.T) ? '합쳐질 만큼 빨라요' : '튕겨 나가요')},
      dm: {at: [2, .5], n: '줄어든 질량', un: s => gram(M.lost(s.H, s.T))[1], c: MASS, f: s => M.lost(s.H, s.T), fmt: v => gram(v)[0], plain: 1, tag: (s, b) => (M.lost(s.H, s.T) && M.lost(b.H, b.T) && round(s.H) !== round(b.H) ? `${han(10 ** (round(s.H) - round(b.H)))}배` : ''), e: s => (M.fused(s.T) ? `${tint(GAS, gram(M.grams(round(s.H))).join(' '))} × 0.0071` : '아직 합쳐지지 않아요')},
      E: {at: [3, .5], n: '나온 에너지', u: 'J', c: EN, t: ENT, plain: 1, f: s => (M.lost(s.H, s.T) ? log10(M.energy(M.lost(s.H, s.T))) : 0), fmt: v => joule(v), tag: () => '', e: s => (M.fused(s.T) ? `석탄 ${han(M.coal(M.energy(M.lost(s.H, s.T))))}톤을 태운 열` : '0.0 J')},
    },
    l: [['T', 'v', '뜨거울수록 빨리'], ['v', 'dm', '빨라야 합쳐져요'], ['H', 'dm', '늘 0.7%만큼'], ['dm', 'E', 'E = mc²']],
    steps: [
      {
        k: '예상', h: '태양은 무엇으로<br>빛나고 있을까요?', p: '태양은 46억 년 동안 거의 같은 밝기로 빛났어요. 산소도 없는 우주에서 무엇을 쓰고 있을까요?',
        s: {T: 1500, H: 0}, show: [], lit: [], fix: 1, ui: {src: 1}, ask: ['석탄처럼 불타고 있다', '수소가 헬륨으로 합쳐진다', '뜨거운 덩어리가 식고 있다'],
        a: {h: '수소가 헬륨으로<br>합쳐지며 빛나요', show: [], ui: {src: 2}, p: ['태양이 모두 석탄이라도 약 4000년이면 다 타요. 46억 년을 버틸 수 없어요.', '맞아요. 이것을 <b>수소 핵융합</b>이라고 해요. 다른 방법으로는 46억 년을 버틸 수 없어요.', '줄어들며 식기만 해서는 수천만 년밖에 못 버텨요. 다른 에너지가 있어야 해요.']},
        go: '합쳐 볼까요?',
      },
      {
        k: '온도', h: '수소 원자핵을 합치려면<br>얼마나 뜨거워야 할까요?', p: '수소 원자핵은 양성자 하나예요. 둘 다 +전기라 가까워질수록 세게 밀어내요. 온도를 올려 합쳐 보세요.',
        s: {T: 300, H: 0}, b: {T: 300, H: 0}, show: ['v'], lit: ['T', 'v'], fix: ['H'], act: 'T', ui: {crash: 1}, need: ({s}) => M.fused(s.T),
        a: {h: '1000만 K는 넘어야<br>합쳐지기 시작해요', show: ['v'], ui: {crash: 1}, p: '이만큼 빨라도 대부분은 튕겨 나가요. 아주 가끔 물결의 성질로 벽을 뚫고 들어가 합쳐져요(터널 효과). 그래서 태양은 터지지 않고 천천히 빛나요.'},
      },
      {
        k: '합치기', h: '수소 넷이 모여<br>헬륨 하나가 돼요', p: '양성자 두 개가 중성자로 바뀌면서 양전자와 중성미자가 튀어나와요. 태양에서는 이 일이 세 단계에 걸쳐 일어나요.',
        s: {T: 1500, H: 0}, show: ['v'], lit: [], fix: 1, ui: {merge: 1},
      },
      {
        k: '저울', h: '합치고 나니<br>조금 가벼워졌어요', p: '수소 원자 네 개와 헬륨 원자 하나를 달아 봤어요. 재료보다 결과물이 0.7% 가벼워요. 사라진 질량은 어디로 갔을까요?',
        s: {T: 1500, H: 0}, show: ['v', 'dm'], lit: ['H', 'dm'], fix: 1, ui: {scale: 1},
      },
      {
        k: '에너지', h: '가벼워진 만큼<br>에너지가 됐어요', p: '질량에 빛의 속력을 두 번 곱한 만큼 에너지가 나와요. 질량이 아주 작아도 곱하는 수가 어마어마해요. <b>E = mc²</b>',
        s: {T: 1500, H: 0}, lit: ['dm', 'E'], fix: 1, ui: {plate: 1},
      },
      {
        k: '견주기', h: '수소 1 g이<br>석탄 한 트럭과 맞먹어요', p: '줄어든 질량은 7 mg, 쌀알 하나의 절반도 안 돼요. 그래도 한 집이 약 50년 쓰는 전기만큼 에너지가 나와요. 한 달에 300 kWh를 쓰는 집으로 셈했어요.',
        s: {T: 1500, H: 0}, lit: ['H', 'dm', 'E'], fix: 1, ui: {comp: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.fused(s.T) ? `수소 ${gram(M.grams(round(s.H))).join(' ')}이면<br>석탄 ${han(M.coal(M.energy(M.lost(s.H, s.T))))}톤어치예요` : `${num(s.T)}만 K에서는<br>수소가 합쳐지지 않아요`), p: '수소의 양과 온도를 바꿔 보세요. 오른쪽 눈금은 한 칸이 10배예요. 큰 발전소는 100만 kW짜리예요. <b>E = mc²</b>',
        s: {T: 1500, H: 3}, b: {T: 1500, H: 0}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '수소 10 g이 모두 합쳐지면<br>질량은 얼마나 줄까요?', p: '수소 10 g이 헬륨으로 바뀌었어요.',
            s: {T: 1500, H: 1}, b: {T: 1500, H: 0}, show: ['v'], lit: ['H', 'dm'], fix: 1, ui: {scale: 2}, after: {scale: 1}, ask: ['약 0.07 g', '약 7 g', '10 g 모두'], ok: 0,
            yes: '맞았어요.<br>0.07 g쯤 줄어요', yp: '얼마를 합치든 0.7%만 줄어요. 10 g 가운데 9.93 g은 헬륨으로 남아요.',
            why: ['', '10 g에서 7 g이 사라지면 70%예요. 저울은 0.7%만 가벼워졌어요.', '질량이 모두 사라지지는 않아요. 헬륨이 남아요.'],
          },
          {
            h: '수소 1 g을 그냥 태우면<br>에너지는 핵융합의 얼마일까요?', p: '왼쪽은 수소를 산소와 태우는 것, 오른쪽은 핵융합이에요. 둘 다 수소 1 g이에요.',
            s: {T: 1500, H: 0}, b: {T: 1500, H: 0}, lit: ['E'], fix: 1, ui: {burn: 1}, after: {burn: 2}, ask: ['약 절반', '약 100분의 1', '약 400만분의 1'], ok: 2,
            yes: '맞았어요.<br>400만 배 넘게 차이 나요', yp: '태우기는 원자끼리 짝을 바꿀 뿐 원자핵은 그대로예요. 별은 불타는 것이 아니라 원자핵을 합치고 있어요.',
            why: ['태양이 불타는 것이었다면 몇천 년밖에 못 버텼지요.', '그보다 훨씬 작아요. 석탄 한 트럭과 수소 1 g이 맞먹었어요.', ''],
          },
          {
            h: '큰 발전소를 하루 돌릴 만큼<br>수소를 골라 보세요', p: '초록 선을 넘기는 가장 적은 양을 찾아보세요. 온도는 1500만 K예요.',
            s: {T: 1500, H: 0}, b: {T: 1500, H: 0}, show: ['v'], fix: ['T'], ui: {free: 1, goal: 1}, btn: '이만큼요',
            ok: ({s}) => round(s.H) === 3, yes: '맞았어요.<br>1 kg이면 충분해요', yp: '1 kg이면 발전소를 일주일쯤 돌릴 수 있어요. 100 g으로는 하루에서 조금 모자라요.',
            no: ({s}) => (round(s.H) < 3 ? `${gram(M.grams(round(s.H))).join(' ')}으로는 초록 선에 못 미쳐요.` : `${gram(M.grams(round(s.H))).join(' ')}이면 넘치고도 남아요. 더 적은 양으로도 돼요.`),
          },
          {
            h: '지구의 핵융합 장치는 왜<br>태양보다 뜨거워야 할까요?', p: '태양의 중심은 1500만 °C인데, 우리나라의 KSTAR는 1억 °C까지 올려요.',
            s: {T: 1500, H: 0}, b: {T: 1500, H: 0}, show: ['v'], lit: [], fix: 1, keep: 1, ui: {torus: 1}, ask: ['태양만큼 세게 누를 수 없어서', '지구에는 산소가 있어서', '지구의 수소가 더 무거워서'], ok: 0,
            yes: '맞았어요.<br>성긴 만큼 더 빨라야 해요', yp: '태양은 엄청난 중력으로 원자핵을 빽빽하게 눌러요. 장치 속은 아주 성겨서 잘 부딪히지 않으니, 온도를 훨씬 높여 메워요.',
            why: ['', '산소는 태우는 데 필요해요. 핵융합에는 쓰이지 않아요.', '무게가 아니라 얼마나 빽빽한지가 달라요. 두 그림 속 점을 견주어 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { return m.ui.crash || (m.ui.free && !m.ui.goal) ? [{id: 'T', x: tgeo(m).x, y: tubeY(m, m.s.T), r: 34}] : []; },
    pull(m, id, x, y) { const G = tgeo(m); m.set({T: clamp(round(mix(TT[0], TT[1], (G.bot - y) / (G.bot - G.top)) / 100) * 100, 100, 3000)}, 'T'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      room(g, w, h, m);
      if (ui.src) return sources(g, w, h, m, ui.src > 1);
      if (ui.merge) return merge(g, w, h, m);
      if (ui.scale) return scale(g, w, h, m, ui.scale > 1);
      if (ui.plate) return plate(g, w, h, m);
      if (ui.comp) return compare(g, w, h, m);
      if (ui.burn) return burn(g, w, h, m, ui.burn > 1);
      if (ui.torus) return torus(g, w, h, m);
      if (ui.free) return free1(g, w, h, m, ui.goal);
      crash(g, w, h, m);
      if (ui.crash) for (const k of P1.knobs(m)) pen.knob(g, k.x, k.y, HOT, 'y', m.hot || m.hold, small ? 11 : 14);
    },
  };

  /* ── 2. 별 ── */
  const nm = i => trim(M.mass(i), 1), who = i => (round(i) === 1 ? '태양' : `태양의 ${nm(round(i))}배`);
  const Q = i => { const a = M.mass(i); return {M: a, L: M.bright(a), T: M.skin(a), R: M.radius(a), C: M.core(a), Y: M.life(a)}; };
  const years = v => (v < 1 ? `${sig(v * 1e4)}만 년` : `${sig(v)}억 년`);

  /* 2-1. 연료통과 별 */
  const tanks = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, px = small ? 13 : 17, z = H * (small ? .058 : .056), t = still ? 1.2 : m.t % 7;
    [1, 4].forEach((i, n) => {
      const x = x0 + (W + gap) * n, cx = x + W / 2, q = Q(i), cy = y0 + H * .38, left = open ? clamp(1 - t * (n ? .55 : .0025), 0, 1) : 1, dead = open && left <= 0;
      night(g, x, y0, W, H, 34); if (dead) { glow(g, cx, cy, z * 6, '120,140,190', .25); pen.dot(g, cx, cy, small ? 2 : 4, '#cfd8ee'); } else star(g, cx, cy, q.R * z, q.T, {glow: n ? 1.45 : 2.2});
      pen.text(g, n ? '10배 무거운 별' : '태양', cx, y0 + H * .77, fs, {halo: 0, w: 600, c: '#fff'});
      const bw = W * (n ? .8 : .08), bh = small ? 10 : 18, bx = cx - bw / 2, by = y0 + H * .84; pen.box(g, bx, by, bw, bh, 3, 'rgba(255,255,255,.2)'); if (left > 0) pen.box(g, bx, by, bw * left, bh, 3, '#ffb347');
      pen.text(g, open ? (n ? '약 3000만 년이면 끝나요' : '약 100억 년을 써요') : '수소', cx, by + bh + (small ? 10 : 18), px, {halo: 0, c: '#dbe2f5'});
    });
  };
  /* 2-2. 태양이 1초에 잃는 질량 */
  const losing = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, r = min(H * .4, W * .2), cx = x0 + r * 1.28 + (small ? 0 : 10), cy = y0 + H * .5, px = small ? 13 : 16, t = still ? .4 : m.t;
    star(g, cx, cy, r, 5780, {glow: 1.35}); glow(g, cx, cy, r * .5, '255,120,40', .75); for (let i = 0; i < 9; i++) { const a = i * 2.4 + floor(t * 1.3 + i * .37) * 1.7, e = r * .2 * ((i * .37) % 1 + .2), b = (t * 1.3 + i * .37) % 1; glow(g, cx + cos(a) * e, cy + sin(a) * e, r * .13 * (1 - b) + 1, '255,250,220', .95 * (1 - b)); }
    for (let i = 0; i < 12; i++) { const a = i * PI / 6 + .2, f = (t * .5 + i * .29) % 1; L.packet(g, cx + cos(a) * r * (1.1 + f * .32), cy + sin(a) * r * (1.1 + f * .32), a, 2.16, still ? 0 : m.t, 1); }
    const X = x0 + r * 2.75 + (small ? 6 : 40), ww = x1 - X, rows = [['합쳐지는 수소', '약 6억 톤', 1, GAS], ['생기는 헬륨', '약 5억 9600만 톤', .9929, '#69747f'], ['빛이 되는 질량', '약 400만 톤', .0071, EN]], RH = (H - (small ? 20 : 40)) / 3;
    pen.text(g, '1초마다', X, y0 + (small ? 9 : 16), fs, {al: 'left', halo: 0, w: 600});
    rows.forEach(([a, b, v, c], i) => { const y = y0 + (small ? 20 : 40) + RH * i; card(g, X, y, ww, RH - (small ? 5 : 10)); pen.text(g, a, X + (small ? 8 : 18), y + RH * (small ? .28 : .3), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? b.replace('5억 9600만', '5.96억') : b, x1 - (small ? 8 : 18), y + RH * (small ? .28 : .3), px, {al: 'right', halo: 0, w: 600, c: c === EN ? ENT : c}); const bw = ww - (small ? 16 : 36), bh = small ? 9 : 17; pen.box(g, X + (small ? 8 : 18), y + RH * .62 - bh / 2, bw, bh, 3, '#f3ece2'); pen.box(g, X + (small ? 8 : 18) + (i === 2 ? bw * (1 - v) : 0), y + RH * .62 - bh / 2, max(2, bw * v), bh, 3, c); });
  };
  /* 2-3. 빛이 나오는 길 */
  const WALK = (() => { const d = seed(29), p = [[0, 0]]; let x = 0, y = 0; for (let i = 0; i < 230; i++) { const a = d() * 2 * PI, q = i / 230, s = .062; x += cos(a) * s; y += sin(a) * s; const r = hypot(x, y), R = .1 + .88 * q ** .8, k = r > R ? R / r : 1; x = x * k + .0026; y *= k * .985; p.push([x, y]); } p.push([.985, .12]); return p; })();
  const journey = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, R = min(H * .47, W * (small ? .31 : .3)), cx = x0 + R + (small ? 2 : 8), cy = y0 + H * .5, px = small ? 13 : 16, ex = x1 - (small ? 24 : 60), T = 8, t = still ? 7.4 : m.t % T, k = clamp(t / 5.2, 0, 1), n = floor(k * (WALK.length - 1));
    night(g, x0, y0, W, H, 70);
    glow(g, cx, cy, R * 1.25, '255,200,90', .45); const s = g.createRadialGradient(cx, cy, 0, cx, cy, R); s.addColorStop(0, '#fff7d8'); s.addColorStop(.25, '#ffcf6b'); s.addColorStop(.7, '#f59a35'); s.addColorStop(1, '#e27a1f'); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = s; g.fill();
    g.beginPath(); g.arc(cx, cy, R * .25, 0, 7); g.strokeStyle = 'rgba(140,60,10,.6)'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]);
    pen.line(g, WALK.slice(0, n + 1).map(([a, b]) => [cx + a * R, cy + b * R]), 'rgba(110,35,5,.85)', small ? 1.3 : 2); const [a, b] = WALK[n]; if (k < 1) { glow(g, cx + a * R, cy + b * R, small ? 9 : 16, '255,255,255', .95); }
    const sx = cx + R * .985, sy = cy + R * .12, f = clamp((t - 5.2) / 1.6, 0, 1), ey = sy; if (k >= 1) { pen.line(g, [[sx, sy], [mix(sx, ex - (small ? 10 : 22), f), sy]], '#ffd76a', small ? 2.4 : 4); glow(g, mix(sx, ex - (small ? 10 : 22), f), sy, small ? 9 : 16, '255,240,190', .95); }
    pen.ball(g, ex, ey, small ? 8 : 17, '#3c7fd6'); pen.text(g, '지구', ex, ey + (small ? 19 : 36), px, {halo: 0, c: '#fff', w: 600});
    const q = {halo: 0, w: 600, W: w}; pen.chip(g, small ? '1500만 K' : '중심 1500만 K', cx, cy - R * .25 - (small ? 11 : 20), px, {c: HOT, W: w}); pen.chip(g, small ? '5800 K' : '겉 5800 K', cx + R * .72, cy - R * .82, px, {al: 'left', c: HOT, W: w});
    pen.text(g, small ? '십수만 년' : '여기까지 십수만 년', cx, cy + R * .66, fs, {halo: 5, hc: 'rgba(255,240,205,.92)', w: 600, c: '#7a2f06'});
    const mx = (cx + R + ex) / 2; pen.text(g, '8분 20초', mx, ey - (small ? 14 : 26), fs, {...q, c: '#ffe08a'}); if (!small) pen.text(g, '1억 5000만 km', mx, ey + 26, px, {halo: 0, c: '#c6d0ea'});
  };
  /* 2-4. 누르는 무게와 중심 온도 */
  const press = (g, w, h, m) => {
    const {small, fs, s, b} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, R = min(W * .36, H * .33);
    [b.M, s.M].forEach((i, n) => {
      const x = x0 + (W + gap) * n, cx = x + W / 2, cy = y0 + H * .45, q = Q(i), k = clamp((q.C - 900) / 2200, 0, 1), c = hue(q.T).join(), A = (small ? 12 : 26) * (.7 + .22 * log10(q.M) * 2.6 + .3);
      card(g, x, y0, W, H); g.beginPath(); g.arc(cx, cy, R, 0, 7); const sh = g.createRadialGradient(cx, cy, R * .2, cx, cy, R); sh.addColorStop(0, '#ffb14d'); sh.addColorStop(1, `rgb(${c})`); g.fillStyle = sh; g.fill(); g.strokeStyle = 'rgba(120,70,20,.35)'; g.lineWidth = 1.4; g.setLineDash([]); g.stroke();
      const rc = R * .34, pulse = still ? 1 : 1 + .05 * sin(m.t * (3 + 5 * k)); glow(g, cx, cy, rc * 1.7 * pulse, '255,90,30', .55 + .4 * k); g.beginPath(); g.arc(cx, cy, rc, 0, 7); g.fillStyle = `rgb(${round(mix(240, 255, k))},${round(mix(120, 246, k))},${round(mix(60, 214, k))})`; g.fill();
      for (let j = 0; j < 8; j++) { const a = j * PI / 4 + PI / 8; pen.arrow(g, cx + cos(a) * (R * .98 + A * .15), cy + sin(a) * (R * .98 + A * .15), cx + cos(a) * (R * .98 + A * .15 - A), cy + sin(a) * (R * .98 + A * .15 - A), FORCE, (small ? 2.4 : 4) * (.7 + .35 * log10(q.M * 2))); }
      pen.text(g, who(i), cx, y0 + (small ? 13 : 24), fs, {halo: 0, w: 600}); pen.text(g, small ? '중심 온도' : '중심의 온도', cx, y1 - (small ? 31 : 58), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, `${num(q.C)}만 K`, cx, y1 - (small ? 14 : 30), small ? 16 : 22, {halo: 0, w: 600, c: HOT});
    });
  };
  /* 2-5. 같은 시간에 나오는 빛 */
  const shine = (g, w, h, m) => {
    const {small, fs, s, b} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap) / 2, H = y1 - y0, z = small ? 13 : 27;
    [b.M, s.M].forEach((i, n) => {
      const x = x0 + (W + gap) * n, cx = x + W / 2, cy = y0 + H * .46, q = Q(i), N = round(clamp(q.L * 6, 1, 400)), R = q.R * z, far = min(W, H) * .62;
      night(g, x, y0, W, H, 24); g.save(); g.beginPath(); g.roundRect(x, y0, W, H, 12); g.clip();
      const c = hue(q.T).join(), d = seed(41 + n); for (let j = 0; j < N; j++) { const a = d() * 2 * PI, f = ((still ? 0 : m.t * .28) + d()) % 1, e = R + f * far; pen.dot(g, cx + cos(a) * e, cy + sin(a) * e, small ? 1.8 : 3, `rgba(${c},${.95 - .75 * f})`); }
      star(g, cx, cy, R, q.T, {glow: 1.6}); g.restore();
      pen.text(g, who(i), cx, y0 + (small ? 13 : 24), fs, {halo: 4, hc: 'rgba(20,26,51,.9)', w: 600, c: '#fff'}); pen.text(g, `밝기 ${sig(q.L)}배`, cx, y1 - (small ? 14 : 30), small ? 16 : 22, {halo: 4, hc: 'rgba(20,26,51,.9)', w: 600, c: '#ffd76a'});
    });
  };
  /* 2-6. 수명 막대 */
  const lives = (g, m, x, y, w, h, o = {}) => {
    const {small} = m, px = small ? 13 : 16, l = small ? 44 : 78, X0 = x + l, X1 = x + w - (small ? 12 : 30), z = (X1 - X0) / 160, X = v => X0 + min(v, 158) * z, RH = (h - (small ? 40 : 68)) / 5, top = y + (small ? 6 : 12);
    card(g, x, y, w, h);
    for (const [v, t, c] of [[46, '태양의 나이', '#2f6fd0'], [138, '우주의 나이', C.plum]]) { pen.line(g, [[X(v), top], [X(v), top + RH * 5 + (small ? 4 : 8)]], c, small ? 1.6 : 2.4, [5, 4]); pen.text(g, t, X(v), top + RH * 5 + (small ? 12 : 20), px, {halo: 0, w: 600, c}); pen.text(g, `${v}억 년`, X(v), top + RH * 5 + (small ? 25 : 40), px, {halo: 0, c: C.soft}); }
    for (let i = 0; i < 5; i++) {
      const q = Q(i), cy = top + RH * (i + .5), on = o.on == null || round(o.on) === i, bh = min(RH * .56, 24), c = hue(q.T), col = `rgb(${c.map(v => round(v * .86)).join()})`;
      g.save(); g.globalAlpha = on ? 1 : .32; pen.text(g, `${nm(i)}배`, X0 - (small ? 7 : 14), cy, px, {al: 'right', halo: 0, w: 600});
      if (o.hide) { pen.text(g, '?', X0 + (small ? 10 : 18), cy, px + 2, {halo: 0, w: 600, c: C.soft}); g.restore(); continue; }
      const e = X(q.Y); pen.box(g, X0, cy - bh / 2, max(small ? 2 : 3, e - X0), bh, 3, col); if (q.Y > 160) pen.area(g, [[e - 1, cy - bh / 2 - 2], [e + (small ? 9 : 18), cy], [e - 1, cy + bh / 2 + 2]], col);
      const inn = q.Y > 60; if (on) pen.text(g, years(q.Y), inn ? X0 + (small ? 6 : 14) : e + (small ? 6 : 12), cy, px, {al: 'left', halo: inn ? 0 : 4, w: 600}); g.restore();
    }
  };
  /* 2-7. 다섯 별과 고른 별 */
  const sgeo = m => { const {small} = m, {x0, x1, y0, y1} = area(m), H = y1 - y0, w = (x1 - x0) * (small ? .44 : .46); return {x0, x1, y0, y1, w, H, X: i => x0 + w * (.1 + .8 * i / 4), y: y1 - (small ? 26 : 46)}; };
  const pickstar = (g, w, h, m, hide) => {
    const {small, fs, s} = m, G = sgeo(m), q = Q(s.M), cx = G.x0 + G.w / 2, up = G.y - G.y0 - (small ? 26 : 52), z = min(up * .4, G.w * .4) / 5.1, cy = G.y0 + (small ? 16 : 30) + up * .46;
    night(g, G.x0, G.y0, G.w, G.H, 46); star(g, cx, cy, q.R * z, q.T, {glow: 1.35 + clamp(log10(q.L) * .12, -.1, .4)});
    if (abs(s.M - 1) > .1) { g.beginPath(); g.arc(cx, cy, z, 0, 7); g.strokeStyle = s.M > 1 ? 'rgba(160,90,0,.75)' : '#ffd76a'; g.lineWidth = 1.8; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); if (!small || s.M > 2) pen.text(g, '태양', cx, cy + (s.M > 2 ? 0 : max(1, q.R) * z + (small ? 10 : 16)), small ? 13 : 14, {halo: 0, c: s.M > 2 ? '#7a4400' : '#ffd76a', w: 600}); }
    pen.text(g, who(s.M), cx, G.y0 + (small ? 12 : 22), fs, {halo: 0, c: '#fff', w: 600});
    pen.line(g, [[G.X(0), G.y], [G.X(4), G.y]], 'rgba(255,255,255,.35)', 2); for (let i = 0; i < 5; i++) { const k = Q(i); pen.dot(g, G.X(i), G.y, small ? 4 : 7, `rgb(${hue(k.T).join()})`); pen.text(g, small ? nm(i) : `${nm(i)}배`, G.X(i), G.y + (small ? 16 : 28), small ? 13 : 15, {halo: 0, c: '#dbe2f5', w: round(s.M) === i ? 600 : 400}); }
    const kn = P2.knobs(m)[0]; if (kn) pen.knob(g, kn.x, kn.y, '#ff9d2e', 'x', m.hot || m.hold, small ? 10 : 13);
    lives(g, m, G.x0 + G.w + (small ? 6 : 16), G.y0, G.x1 - G.x0 - G.w - (small ? 6 : 16), G.H, hide ? {hide} : {on: s.M});
  };
  /* 문제: 함께 태어난 별들 */
  const cluster = (g, w, h, m, open) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, d = seed(17), z = small ? 5.2 : 11, k = open ? (still ? 1 : clamp(m.t / 2.2, 0, 1)) : 0;
    night(g, x0, y0, W, H, 90);
    const B = [[.2, .32, 4], [.47, .66, 4], [.75, .3, 3.6], [.32, .72, 3], [.6, .24, 2.6], [.86, .7, 3]];
    for (let i = 0; i < 34; i++) { const j = d() * 1.6, q = Q(j), X = x0 + W * (.05 + .9 * d()), Y = y0 + H * (.08 + .8 * d()); if (B.every(p => hypot((p[0] * W + x0 - X), (p[1] * H + y0 - Y)) > z * 5.6)) star(g, X, Y, max(1.4, q.R * z * .62), q.T, {glow: 2}); }
    for (const [a, b, j] of B) { const q = Q(j), X = x0 + W * a, Y = y0 + H * b, r = q.R * z * .62 * (1 - k); if (r > 1) star(g, X, Y, r, q.T, {glow: 1.6}); if (k > .6) { g.beginPath(); g.arc(X, Y, z * 2.2, 0, 7); g.strokeStyle = 'rgba(200,214,255,.75)'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); } }
    pen.text(g, open ? '1억 년 뒤' : '방금 함께 태어난 별들', x0 + W / 2, y1 - (small ? 13 : 24), small ? 14 : 18, {halo: 4, hc: 'rgba(20,26,51,.9)', c: '#fff', w: 600});
  };
  const shrink = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, r = min(H * .29, W * .125), px = small ? 13 : 17, open = m.ui.sh > 1;
    [0, 1].forEach(i => { const cx = x0 + W * (i ? .76 : .24), cy = y0 + H * .42; star(g, cx, cy, r, 5780, {glow: 1.5}); if (i && !open) pen.text(g, '?', cx, cy, r * 1.1, {halo: 0, c: 'rgba(150,84,10,.8)', w: 600}); pen.text(g, i ? '50억 년 뒤' : '지금', cx, y0 + H * .8, fs, {halo: 0, w: 600}); pen.text(g, i ? (open ? '질량 99.97%' : '질량은?') : '질량 100%', cx, y0 + H * .8 + (small ? 18 : 30), px, {halo: 0, w: 600, c: i ? MASS : C.soft}); });
    pen.arrow(g, x0 + W * .24 + r * 1.55, y0 + H * .42, x0 + W * .76 - r * 1.55, y0 + H * .42, C.ink, small ? 4 : 7); pen.text(g, small ? '1초 400만 톤' : '1초에 400만 톤씩', x0 + W / 2, y0 + H * .42 - (small ? 15 : 28), px, {w: 600, c: ENT});
  };

  const P2 = {
    k: '별의 수명', nick: '무거운 별과 가벼운 별', s: {M: 1}, b: {M: 1}, act: 'M', fork: 'M', cols: '1.05fr 1.05fr 1.05fr 1.1fr',
    n: {
      M: {i: 1, at: [0, .5], n: '별의 질량', u: '배', min: 0, max: 4, step: 1, x0: 0, fmt: v => nm(v), c: GAS, tag: (s, b) => (abs(s.M - b.M) < .01 ? '' : `${trim(M.mass(s.M) / M.mass(b.M), 2)}배`)},
      Tc: {at: [1, 0], n: '중심의 온도', u: '만 K', c: HOT, f: s => M.core(M.mass(s.M)), fmt: v => num(round(v / 10) * 10), lo: () => 0, hi: () => 3400, e: () => '무거울수록 세게 눌려요'},
      F: {at: [1, 1], n: '가진 수소', un: () => '배', c: GAS, f: s => M.mass(s.M), fmt: v => trim(v, 1), plain: 1, tag: () => '', e: () => '질량만큼 많아요'},
      L: {at: [2, 0], n: '별의 밝기', un: () => '배', c: EN, t: ENT, f: s => M.bright(M.mass(s.M)), fmt: v => (v < 1 ? trim(v, 2) : sig(v)), plain: 1, tag: () => '', e: () => '1초에 쓰는 수소도 이만큼'},
      Y: {at: [3, .5], n: '별의 수명', un: s => (M.life(M.mass(s.M)) < 1 ? '만 년' : '억 년'), c: LIFE, f: s => M.life(M.mass(s.M)), fmt: v => (v < 1 ? sig(v * 1e4) : sig(v)), plain: 1, tag: () => '', e: s => `100억 년 × ${tint(GAS, nm(s.M))} ÷ ${tint(ENT, M.bright(M.mass(s.M)) < 1 ? trim(M.bright(M.mass(s.M)), 2) : sig(M.bright(M.mass(s.M))))}`},
    },
    l: [['M', 'Tc', '무거울수록'], ['M', 'F'], ['Tc', 'L', '조금만 뜨거워도 훨씬'], ['L', 'Y', '밝을수록 짧게'], ['F', 'Y', '많을수록 길게']],
    steps: [
      {
        k: '예상', h: '10배 무거운 별은<br>얼마나 오래 빛날까요?', p: '노란 막대는 별이 가진 수소예요. 무거운 별은 태양보다 수소가 10배나 많아요.',
        s: {M: 1}, show: [], lit: [], fix: 1, ui: {tank: 1}, ask: ['10배 더 오래', '태양과 비슷하게', '훨씬 짧게'],
        a: {h: '훨씬 짧게<br>살고 사라져요', show: [], ui: {tank: 2}, p: ['수소가 많으니 오래갈 것 같지요. 그런데 쓰는 빠르기가 수천 배예요.', '수소는 10배지만 쓰는 빠르기가 수천 배라 금방 바닥나요.', '맞아요. 수소가 10배 많아도 쓰는 빠르기가 수천 배예요.']},
        go: '태양부터 볼까요?',
      },
      {
        k: '태양', h: '태양은 1초마다<br>400만 톤씩 가벼워져요', p: '수소 6억 톤이 헬륨이 되면서 0.7%가 빛이 돼요. 그래도 태양이 워낙 커서 앞으로 약 50억 년은 더 빛나요.',
        s: {M: 1}, show: [], lit: [], fix: 1, ui: {lose: 1},
      },
      {
        k: '빛의 길', h: '중심의 빛이 겉으로 나오는 데<br>십수만 년이 걸려요', p: '빛은 빽빽한 물질에 부딪혀 이리저리 헤매요. 겉에 닿으면 온도는 약 5800 K로 내려가 있어요. 지구까지는 8분 20초면 와요.',
        s: {M: 1}, show: [], lit: [], fix: 1, ui: {way: 1}, go: '무거운 별은요?',
      },
      {
        k: '중심', h: '무거운 별은 더 세게 눌려서<br>중심이 더 뜨거워요', p: '위에서 누르는 무게를 버티려면 안쪽 기체가 더 뜨거워야 해요. 태양의 2배 무거운 별은 중심이 약 2100만 K예요.',
        s: {M: 2}, b: {M: 1}, show: ['Tc'], lit: ['M', 'Tc'], fix: 1, ui: {press: 1},
      },
      {
        k: '밝기', h: '중심이 조금만 뜨거워도<br>훨씬 밝아져요', p: '중심 온도는 1.4배인데 밝기는 약 15배예요. 뜨거우면 원자핵이 훨씬 자주 합쳐지거든요. 겉도 더 뜨거워서 희게 보여요.',
        s: {M: 2}, b: {M: 1}, show: ['Tc', 'L'], lit: ['Tc', 'L'], fix: 1, ui: {shine: 1},
      },
      {
        k: '수명', h: '많이 가졌어도<br>훨씬 빨리 써 버려요', p: '수명은 가진 수소를 쓰는 빠르기로 나눈 값이에요. 10배 무거운 별은 공룡이 사라진 6600만 년 전에 태어났어도 벌써 사라졌어요.',
        s: {M: 4}, b: {M: 1}, fix: 1, ui: {life: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${round(s.M) === 1 ? '태양은' : `태양의 ${nm(round(s.M))}배인 별은`}<br>약 ${years(M.life(M.mass(round(s.M))))}을 살아요`, p: '별을 옆으로 끌어 골라 보세요. 겉이 뜨거울수록 푸르고, 차가울수록 붉어요. 크기는 태양과 견주어 그렸어요.',
        s: {M: 3}, b: {M: 1}, ui: {pick: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '함께 태어난 별들 가운데<br>가장 먼저 사라지는 별은?', p: '성단의 별들은 거의 같은 때에 태어났어요.',
            s: {M: 1}, b: {M: 1}, show: [], lit: [], fix: 1, ui: {clu: 1}, after: {clu: 2}, ask: ['크고 푸른 별', '태양 같은 노란 별', '작고 붉은 별'], ok: 0,
            yes: '맞았어요.<br>푸른 별부터 사라져요', yp: '푸른 별은 무겁고 밝아서 수소를 금방 써요. 그래서 푸른 별이 남아 있는 성단은 젊은 성단이에요.',
            why: ['', '태양 같은 별은 100억 년을 살아요. 더 급히 쓰는 별이 있어요.', '붉은 별은 어둡고 아껴 써요. 가장 오래 남아요.'],
          },
          {
            h: '우주가 생길 때 태어났어도<br>아직 살아 있을 별을 골라 보세요', p: '우주의 나이는 약 138억 년이에요. 별의 질량을 바꿔 보세요.',
            s: {M: 2}, b: {M: 2}, show: ['Tc', 'L', 'F'], ui: {pick: 2}, btn: '이 별이에요', after: {pick: 1},
            ok: ({s}) => round(s.M) === 0, yes: '맞았어요.<br>작고 붉은 별이에요', yp: '태양의 절반인 별은 밝기가 태양의 7%뿐이에요. 약 680억 년을 살 수 있으니 우주의 나이보다 훨씬 길어요.',
            no: ({s}) => `이 별은 약 ${years(M.life(M.mass(round(s.M))))}을 살아요. 138억 년에 못 미쳐요.`,
          },
          {
            h: '1초에 400만 톤씩 줄면<br>태양은 곧 사라질까요?', p: '왼쪽은 지금, 오른쪽은 50억 년 뒤의 태양이에요.',
            s: {M: 1}, b: {M: 1}, show: [], lit: [], fix: 1, ui: {sh: 1}, after: {sh: 2}, ask: ['몇백 년이면 사라진다', '수백만 년이면 절반이 된다', '50억 년이 지나도 거의 그대로이다'], ok: 2,
            yes: '맞았어요.<br>겨우 0.03%만 줄어요', yp: '태양의 질량은 2×10²⁷톤이나 돼요. 별의 수명이 끝나는 것은 질량이 다 없어져서가 아니라 중심의 수소를 다 써서예요.',
            why: ['태양은 이미 46억 년을 그렇게 빛나 왔어요.', '태양이 얼마나 무거운지 생각해 보세요. 지구의 33만 배예요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.pick) return []; const G = sgeo(m); return [{id: 'M', x: G.X(m.s.M), y: G.y, r: 34}]; },
    pull(m, id, x) { const G = sgeo(m); m.set({M: clamp(round((x - G.x0 - G.w * .1) / (G.w * .8) * 4), 0, 4)}, 'M'); },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.tank) return tanks(g, w, h, m, ui.tank > 1);
      if (ui.lose) return losing(g, w, h, m);
      if (ui.way) return journey(g, w, h, m);
      if (ui.press) return press(g, w, h, m);
      if (ui.shine) return shine(g, w, h, m);
      if (ui.clu) return cluster(g, w, h, m, ui.clu > 1);
      if (ui.sh) return shrink(g, w, h, m);
      if (ui.life) { const {x0, x1, y0, y1} = area(m); return lives(g, m, x0, y0, x1 - x0, y1 - y0); }
      pickstar(g, w, h, m, ui.pick > 1);
    },
  };
  Flow.add('E35-01', {parts: [P1, P2]});
})();
