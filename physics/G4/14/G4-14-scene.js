/* G4-14 핵분열과 연쇄 반응: ① 중성자가 세대마다 k배로 번지는 모습 ② 원자로에서 k 를 1에 맞추고, 멈춘 뒤에도 식히는 까닭.
   핵의 알갱이 수와 크기, 중성자의 빠르기는 줄이거나 과장해 그렸다. 원자로의 제어봉과 물의 효과는 모형 값이다. 계산은 G4-14-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_14;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, sqrt, hypot, log10, exp} = Math, TAU = 2 * PI;
  const KC = C.green, GEN = '#46596a', CNT = C.plum, EN = C.orange, ENT = C.orangeT, PRO = '#d9432f', NEU = '#8d99a5', FREE = '#3b4a59', LOST = '#a08a72', HOT = '#c2442d', WAT = C.blue, GREY = '#8a96a1';
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(round(n)).split('').map(c => SUP[c] || c).join('');
  const han = v => (v >= 1e8 ? `${trim(v / 1e8, 1)}억` : v >= 1e4 ? `${v >= 1e5 ? num(v / 1e4) : trim(v / 1e4, 1)}만` : num(v));

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#eef2f8', '#fcfcfe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(252,253,255,1)'); s.addColorStop(1, 'rgba(252,253,255,0)'); g.fillStyle = '#fcfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 6 : 14), x1: w - (small ? 6 : 26), y0: A.y0 + (small ? 0 : 10), y1: h - (small ? 6 : 18)}; };
  const card = (g, x, y, w, h, c = '#fff', r = 12) => { g.save(); g.shadowColor = 'rgba(40,55,90,.15)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const glow = (g, x, y, r, c, a) => { if (r < 1 || a <= 0) return; const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const FIRE = '255,176,58';
  const neutron = (g, x, y, r) => pen.ball(g, x, y, r, FREE);
  /* 해바라기 씨처럼 채운 알갱이 자리 */
  const SEED = n => Array.from({length: n}, (_, i) => { const r = sqrt((i + .5) / n), a = i * 2.39996; return [r * cos(a), r * sin(a)]; });
  const grain = (g, x, y, r, red) => pen.ball(g, x, y, r, red ? PRO : NEU);
  /* 작게 그린 우라늄 핵 */
  const S19 = SEED(19), REDS = (() => { const on = [3]; while (on.length < 7) { let b = 0, bd = -1; S19.forEach((p, i) => { const d = min(...on.map(j => hypot(p[0] - S19[j][0], p[1] - S19[j][1]))); if (d > bd) { bd = d; b = i; } }); on.push(b); } return S19.map((_, i) => on.includes(i)); })(), nucleus = (g, x, y, r, a = 1) => { g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r * 1.12, '#ffe6bd'); S19.forEach(([u, v], i) => (r > 9 ? grain(g, x + u * r * .82, y + v * r * .82, r * .27, REDS[i]) : i < 9 && pen.dot(g, x + u * r * 1.05, y + v * r * 1.05, r * .34, REDS[i] ? PRO : NEU))); g.restore(); };
  const star = (g, x, y, r, a = 1) => { glow(g, x, y, r * 1.9, FIRE, .75 * a); g.save(); g.globalAlpha *= a; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * PI / 8, e = i % 2 ? r * .45 : r; g[i ? 'lineTo' : 'moveTo'](x + cos(q) * e, y + sin(q) * e); } g.closePath(); g.fillStyle = '#f28a2c'; g.fill(); pen.dot(g, x, y, r * .36, '#fff3c9'); g.restore(); };

  /* ── 1-1. 쥐덫과 탁구공 ── */
  const TRAP = (() => {
    const COL = 9, ROW = 5, d = M.dice(1267), fire = Array(COL * ROW).fill(1e9), depth = Array(COL * ROW).fill(0), fly = [], at = i => [(i % COL + .5) / COL, (floor(i / COL) + .5) / ROW], q = [[.75, 22, 0]];
    fire[22] = .75;
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [t, i, n] = q.shift(), [u, v] = at(i);
      for (let k = 0; k < 2; k++) {
        const a = d() * TAU, r = .16 + d() * .3, x = u + r * cos(a) * .9, y = v + r * sin(a) * 1.3, T = .55 + d() * .2, inn = x > 0 && x < 1 && y > 0 && y < 1, j = inn ? floor(y * ROW) * COL + floor(x * COL) : -1;
        fly.push({a: [u, v], b: inn ? at(j) : [clamp(x, -.12, 1.12), clamp(y, -.1, 1.15)], t, T, hit: j >= 0 && fire[j] > t + T});
        if (j >= 0 && fire[j] > t + T) { if (fire[j] < 1e8) { const o = q.findIndex(z => z[1] === j); if (o >= 0) q.splice(o, 1); } fire[j] = t + T; depth[j] = n + 1; q.push([t + T, j, n + 1]); }
      }
    }
    const end = max(...fire.filter(t => t < 1e8)), gen = []; fire.forEach((t, i) => { if (t < 1e8) gen[depth[i]] = (gen[depth[i]] || 0) + 1; });
    return {COL, ROW, fire, fly, at, end, gen};
  })();
  const traps = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, top = y0 + (y1 - y0) * (small ? .3 : .33), bot = y1 - (small ? 8 : 16), {COL, ROW, fire, fly, at, end} = TRAP;
    const P = (u, v) => { const k = mix(.7, 1, v); return [x0 + W / 2 + (u - .5) * W * k * .97, mix(top, bot, v < 0 ? v : v ** 1.1), k * W / COL / 100]; };
    const t = open ? (still ? 2.6 : m.t % (end + 3)) : -1;
    pen.area(g, [P(-.02, -.1), P(1.02, -.1), P(1.02, 1.04), P(-.02, 1.04)].map(p => p.slice(0, 2)), '#e3d6c2'); for (let i = 1; i < 6; i++) pen.line(g, [P(-.02, i / 6).slice(0, 2), P(1.02, i / 6).slice(0, 2)], '#d6c6ad', 1.2);
    for (let i = 0; i < COL * ROW; i++) {
      const [u, v] = at(i), [x, y, z] = P(u, v), up = t >= fire[i], f = up ? clamp((t - fire[i]) / .12, 0, 1) : 0;
      g.save(); g.translate(x, y); g.scale(z, z);
      pen.box(g, -36, -14, 76, 36, 4, 'rgba(90,70,40,.22)'); pen.box(g, -38, -18, 76, 36, 4, up ? '#c2a67c' : '#d8ba8a'); pen.line(g, [[0, -17], [0, 17]], '#7a858f', 4);
      const e = mix(-31, 31, f); pen.line(g, [[0, -14], [e, -14 - sin(f * PI) * 40], [e, 13 - sin(f * PI) * 40], [0, 14]], up ? '#6b7680' : '#c0453a', 4.6);
      if (!up) { pen.dot(g, 17, 0, 12, 'rgba(90,70,40,.25)'); pen.ball(g, 17, -7, 12.5, '#f5f1e6'); g.beginPath(); g.arc(17, -7, 12.5, 0, 7); g.strokeStyle = '#a7977a'; g.lineWidth = 1.6; g.stroke(); }
      g.restore();
      if (up && t < fire[i] + .3) glow(g, x, y, 60 * z, FIRE, .8 * (1 - (t - fire[i]) / .3));
    }
    const ball = (x, y, z) => { pen.ball(g, x, y, 13 * z, '#f5f1e6'); g.beginPath(); g.arc(x, y, 13 * z, 0, 7); g.strokeStyle = '#a7977a'; g.lineWidth = max(1, 1.8 * z); g.stroke(); };
    if (open) for (const f of fly) { const k = (t - f.t) / f.T; if (k < 0 || k > 1.02) continue; const u = mix(f.a[0], f.b[0], k), v = mix(f.a[1], f.b[1], k), [x, y, z] = P(u, clamp(v, 0, 1.2)); pen.dot(g, x, y, 8 * z, 'rgba(90,70,40,.2)'); ball(x, y - sin(k * PI) * (small ? 46 : 120) - 6 * z, z); }
    const [cx, cy, cz] = P(...at(22));
    if (!open || t < .75) { const k = open ? clamp(t / .75, 0, 1) ** 2 : .12 + (still ? 0 : .04 * sin(m.t * 3)), y = mix(y0 + (small ? 16 : 26), cy - 10 * cz, k); ball(cx + 17 * cz, y, cz * 1.25); if (!open) pen.arrow(g, cx + 17 * cz, y + 26 * cz, cx + 17 * cz, y + (small ? 34 : 74), FREE, small ? 3 : 5); }
    if (open) { const n = fire.filter(q => t >= q).length, G = TRAP.gen.slice(0, 5); pen.chip(g, `튄 덫 ${n}개`, x0 + (small ? 2 : 6), y0 + (small ? 13 : 24), fs + (small ? 0 : 2), {al: 'left', c: CNT, W: w}); pen.text(g, `${G.join(' → ')} …`, x1 - (small ? 4 : 10), y0 + (small ? 13 : 24), fs + (small ? 1 : 4), {al: 'right', w: 600, c: CNT}); }
    else pen.text(g, small ? '덫마다 공 하나' : '덫마다 탁구공이 하나씩 놓여 있어요', x1 - (small ? 4 : 10), y0 + (small ? 13 : 24), small ? 13 : 16, {al: 'right', halo: 0, c: C.soft});
  };

  /* ── 1-2. 물방울처럼 갈라지는 핵 ── */
  const DROP = (() => {
    const n = 70, na = 42, P = SEED(n).map(([x, y], i) => ({x, y, red: i * 29 % n < 27})).sort((a, b) => a.x - b.x), L = P.slice(0, na), R = P.slice(na), RA = sqrt(na / n), RB = sqrt(1 - na / n);
    const pair = (list, r, d) => { const S = SEED(list.length).map(([x, y]) => [x * r, y * r]), mx = list.reduce((a, p) => a + p.x, 0) / list.length, used = new Set(); for (const p of [...list].sort((a, b) => hypot(b.x - mx, b.y) - hypot(a.x - mx, a.y))) { let best = -1, bd = 9; S.forEach((s, i) => { const e = hypot(p.x - mx - s[0], p.y - s[1]); if (!used.has(i) && e < bd) { bd = e; best = i; } }); used.add(best); p.u = S[best][0]; p.v = S[best][1]; p.d = d; } };
    pair(L, RA, -1); pair(R, RB, 1);
    return {P, RA, RB};
  })();
  const split = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = (x0 + x1) / 2, cy = y0 + H * (small ? .4 : .42), R = min(H * (small ? .25 : .25), W * .15), t = still ? 5.4 : m.t % 8.5, px = small ? 13 : 17;
    const wob = t < 1.3 ? 0 : clamp((t - 1.3) / .4, 0, 1) * sin((t - 1.3) * 7) * .13 * (t < 3 ? 1 : max(0, 1 - (t - 3) * 2)), s = ease(clamp((t - 2.9) / 1.1, 0, 1)), f = max(0, t - 4), go = 1 - exp(-f * 1.1), far = W * .5 - R * (small ? 1 : 1.15);
    const off = d => (d < 0 ? -1 : 1) * (mix(0, d < 0 ? R * .78 : R * .96, s) + go * (far - R * .9) * (d < 0 ? .92 : .96)), X = p => [cx + mix(p.x * R * (1 + wob), p.u * R + off(p.d), s), cy + mix(p.y * R * (1 - wob), p.v * R, s)], gr = R * .115;
    if (t > 3.9 && t < 5.2) glow(g, cx, cy, R * (1.4 + f * 2.6), FIRE, .85 * (1 - (t - 3.9) / 1.3));
    for (const p of DROP.P) { const [x, y] = X(p); pen.dot(g, x, y, gr * 2.5, '#ffdca8'); }
    if (s > .02 && f < .02) { const b = R * .5 * (1 - s) + R * .1; pen.box(g, cx - R * .4, cy - b, R * .8, b * 2, b * .5, '#ffdca8'); }
    for (const p of DROP.P) { const [x, y] = X(p); grain(g, x, y, gr, p.red); }
    if (t < 1.3) { const x = mix(x0 + 14, cx - R * 1.05, t / 1.3); pen.line(g, [[x - R * .7, cy], [x - R * .16, cy]], 'rgba(59,74,89,.3)', gr); neutron(g, x, cy, gr * 1.35); pen.text(g, '중성자', max(x, x0 + (small ? 22 : 34)), cy - R * .36, px, {w: 600, c: FREE}); }
    if (f > 0) for (const [a, v] of [[-1.25, 1], [1.05, .9], [2.2, 1.05]]) { const r = R * .3 + go * H * .36 * v, x = cx + cos(a) * r * 1.2, y = cy + sin(a) * r; pen.line(g, [[mix(x, cx, .24), mix(y, cy, .24)], [x, y]], 'rgba(59,74,89,.28)', gr); neutron(g, x, y, gr * 1.35); }
    const ly = cy + R * 1.3 + (small ? 10 : 18);
    if (f <= .1) pen.chip(g, t < 1.3 ? '우라늄 235' : t < 3 ? '중성자를 삼키고 출렁여요' : '가운데가 잘록해져요', cx, ly, fs, {c: t < 1.3 ? C.ink : ENT, W: w});
    else { pen.chip(g, '바륨 141', cx + off(-1), ly, fs, {W: w}); pen.chip(g, '크립톤 92', cx + off(1), ly, fs, {W: w}); pen.chip(g, '중성자 3개', cx, cy, fs, {c: FREE, W: w}); }
    const by = y1 - (small ? 24 : 44), bh = small ? 36 : 62, bw = min(W, small ? 330 : 560); card(g, cx - bw / 2, by - bh / 2 + (small ? 2 : 6), bw, bh);
    pen.text(g, '1 + 235 = 141 + 92 + 3', cx, by - (small ? 5 : 6), small ? 16 : 24, {halo: 0, w: 600}); pen.text(g, '핵을 이루는 알갱이는 그대로 236개. 그림에는 줄여 그렸어요', cx, by + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
  };

  /* ── 1-3. 200 MeV 가 가는 곳 ── */
  const heat = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, rw = small ? 166 : clamp(W * .42, 280, 350), lw = W - rw - (small ? 6 : 16), T = 5.4, t = still ? 2.4 : m.t % T, z = small ? 27 : 50, cx = x0 + lw / 2, cy = y0 + H * .5, f = 1 - exp(-max(0, t - .7) * 1.1), reach = lw / 2 - z * .55, a = .34, ux = cos(a), uy = -sin(a);
    card(g, x0, y0, lw, H, '#fbf7f0'); g.save(); g.beginPath(); g.roundRect(x0, y0, lw, H, 12); g.clip();
    /* 쇠붙이 속 우라늄 원자들. 조각이 지나간 자리가 흔들린다 */
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const X = cx + (i + (j & 1) / 2) * z * .92, Y = cy + j * z * .8; if (X < x0 - z || X > x0 + lw + z || Y < y0 - z || Y > y1 + z) continue;
      const u = (X - cx) * ux + (Y - cy) * uy, v = abs((X - cx) * -uy + (Y - cy) * ux), pass = f * reach > abs(u) && t > .7, q = pass ? exp(-((v / z / 1.05) ** 2)) : 0, k = still ? 0 : q * z * .15;
      if (hypot(X - cx, Y - cy) < z * .4) { if (t < .7) nucleus(g, X, Y, z * .36); continue; }
      const c = q > .1 ? `rgb(${round(mix(205, 240, q))},${round(mix(212, 120, q))},${round(mix(222, 60, q))})` : '#cdd4de';
      pen.dot(g, X + sin(m.t * 31 + i * 9) * k, Y + cos(m.t * 27 + j * 7) * k, z * .34, c);
    }
    if (t >= .7) for (const d of [-1, 1]) { const e = f * reach * d, X = cx + e * ux, Y = cy + e * uy, r = z * (d < 0 ? .36 : .3); glow(g, X, Y, r * 2.4, FIRE, .8 * (1 - f * .6)); pen.ball(g, X, Y, r, PRO); pen.text(g, d < 0 ? '+56' : '+36', X, Y, small ? 13 : 15, {halo: 0, c: '#fff', w: 700}); if (f < .8) pen.arrow(g, X + d * r * ux * 1.2, Y + d * r * uy * 1.2, X + d * (r * 1.2 + z * (1 - f) * 1.15) * ux, Y + d * (r * 1.2 + z * (1 - f) * 1.15) * uy, '#6350b4', small ? 3 : 5); }
    g.restore();
    pen.chip(g, small ? '서로 밀어내요' : '두 조각은 모두 +전기라 세게 밀어내요', cx, y0 + (small ? 15 : 28), small ? 13 : 15, {c: '#5a47a8', W: x0 + lw}); pen.chip(g, small ? '이웃 원자가 흔들려 열이 돼요' : '부딪힌 이웃 원자가 흔들려 열이 돼요', cx, y1 - (small ? 15 : 28), small ? 13 : 15, {c: ENT, W: x0 + lw});
    const X = x1 - rw, top = y0 + (small ? 30 : 56), bot = y1 - (small ? 10 : 22), bw = small ? 26 : 50, all = M.SHARE.reduce((p, q) => p + q, 0), px = small ? 13 : 15; card(g, X, y0, rw, H);
    pen.text(g, '모두 약 200 MeV', X + rw / 2, y0 + (small ? 16 : 30), fs + (small ? 0 : 2), {halo: 0, w: 600, c: ENT});
    let y = bot; const names = [['날아가는 두 조각', EN], ['중성자와 감마선', '#4f7fbf'], ['나중에 나오는 방사선', CNT]], Y = [mix(top, bot, .62), mix(top, bot, .2), mix(top, bot, .02)];
    M.SHARE.forEach((v, i) => { const d = (bot - top) * v / all; y -= d; pen.box(g, X + (small ? 8 : 20), y + .6, bw, d - 1.2, 2, names[i][1]); const yy = i ? clamp(y + d / 2, 0, h) : Y[0], yl = i === 1 ? yy + (small ? 22 : 26) : i === 2 ? yy - (small ? 2 : 4) : yy, tx = X + (small ? 41 : 86); pen.line(g, [[X + (small ? 35 : 71), yy], [tx - 4, yl]], '#b9c2cb', 1.4); pen.text(g, small ? names[i][0].replace('날아가는 ', '').replace('나중에 나오는', '나중') : names[i][0], tx, yl - (small ? 7 : 9), px, {al: 'left', halo: 0}); pen.text(g, `약 ${num(v)} MeV`, tx, yl + (small ? 8 : 11), px, {al: 'left', halo: 0, w: 600, c: i === 0 ? ENT : i === 1 ? '#2f5f9f' : CNT}); });
  };

  /* ── 1-4. 나온 중성자 24개가 가는 곳 ── */
  const FATE = (() => { const d = M.dice(9), a = [...Array(7).fill(0), ...Array(7).fill(1), ...Array(10).fill(2)]; for (let i = a.length - 1; i > 0; i--) { const j = floor(d() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const c = [0, 0, 0]; return a.map(k => [k, c[k]++]); })();
  const fates = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 14, rh = (H - gap * 2) / 3, sx = x0 + W * (small ? .15 : .17), sy = y0 + H * .5, bx = x0 + W * (small ? .4 : .43), t = still ? 99 : m.t % 11, r = small ? 5 : 9, px = small ? 13 : 16;
    const T = [['밖으로 새어 나가요', LOST, '#f6f1ea'], ['그냥 삼켜져요', GREY, '#f1f4f7'], ['다시 핵을 갈라요', KC, '#eaf6ef']];
    T.forEach(([n, c, bg], i) => { const y = y0 + (rh + gap) * i, cnt = FATE.filter(([k], j) => k === i && t > .5 + j * .22 + .8).length; card(g, bx, y, x1 - bx, rh, bg); pen.text(g, n, bx + (small ? 10 : 20), y + (small ? 15 : 28), px, {al: 'left', halo: 0, w: 600, c: i === 2 ? KC : i ? '#5d6b78' : '#7a6248'}); pen.text(g, `${cnt}개`, x1 - (small ? 10 : 20), y + (small ? 15 : 28), fs + (small ? 1 : 5), {al: 'right', halo: 0, w: 600, c: i === 2 ? KC : C.ink}); });
    for (let i = 0; i < 10; i++) { const a = i * 2.39996, q = sqrt((i + .5) / 10) * (small ? 40 : 86); nucleus(g, sx + cos(a) * q, sy + sin(a) * q * 1.25, small ? 8 : 15); }
    pen.text(g, '분열 10번', sx, y0 + (small ? 14 : 28), px, {halo: 0, w: 600, c: ENT}); pen.text(g, '중성자 약 24개', sx, y1 - (small ? 14 : 26), px, {halo: 0, w: 600, c: FREE});
    const step = min(small ? 19 : 38, (x1 - bx - (small ? 24 : 50)) / 10);
    FATE.forEach(([k, n], j) => {
      const s = .5 + j * .22, u = clamp((t - s) / .8, 0, 1), src = j % 10, a = src * 2.39996, q = sqrt((src + .5) / 10) * (small ? 40 : 86), ax = sx + cos(a) * q, ay = sy + sin(a) * q * 1.25, X = bx + (small ? 17 : 36) + n * step, Y = y0 + (rh + gap) * k + rh * (small ? .68 : .66), e = ease(u);
      if (t < s) return; if (t < s + .35) star(g, ax, ay, small ? 9 : 17, 1 - (t - s) / .35);
      const x = mix(ax, X, e), y = mix(ay, Y, e); if (k === 2 && u >= 1) star(g, x, y, r * 1.75, 1); if (u < 1) pen.line(g, [[mix(ax, X, max(0, e - .12)), mix(ay, Y, max(0, e - .12))], [x, y]], 'rgba(59,74,89,.28)', r); neutron(g, x, y, r * (k === 2 && u >= 1 ? .8 : 1));
    });
  };

  /* ── 1-5. 덩어리의 크기와 새는 중성자 ── */
  const LUMP = [[1.5, M.wander(1.5, 24, 3)], [5, M.wander(5, 24, 3)]];
  const sizes = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, wa = W * .36, wb = W - wa - gap, foot = small ? 38 : 74, R = min(wb * .4, (H - foot) * .43), u = R / 5, k = still ? 99 : m.t % 9 * 4;
    LUMP.forEach(([r, L], n) => {
      const x = n ? x0 + wa + gap : x0, bw = n ? wb : wa, cx = x + bw / 2, cy = y0 + (H - foot) / 2, q = r * u; card(g, x, y0, bw, H);
      pen.dot(g, cx, cy, q, '#efe3cc'); g.save(); g.beginPath(); g.arc(cx, cy, q, 0, 7); g.clip(); const s = u * .62; for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) pen.dot(g, cx + (i + (j & 1) / 2) * s, cy + j * s * .87, s * .2, '#d8c49f'); g.restore(); g.beginPath(); g.arc(cx, cy, q, 0, 7); g.strokeStyle = '#b79c6d'; g.lineWidth = small ? 1.6 : 2.6; g.stroke();
      let out = 0;
      for (const o of L) {
        const N = o.p.length - 1, e = k, P = [], pt = p => [cx + p[0] * u, cy + p[1] * u]; for (let i = 0; i <= N && i <= e; i++) P.push(pt(o.p[i])); const i = floor(e); if (i < N) { const a = pt(o.p[i]), b = pt(o.p[i + 1]); P.push([mix(a[0], b[0], e - i), mix(a[1], b[1], e - i)]); }
        const end = e >= N, leak = o.end === 'out'; if (end && leak) out++;
        pen.line(g, P, leak ? 'rgba(160,110,60,.55)' : 'rgba(31,127,76,.4)', small ? 1.1 : 1.7);
        const [X, Y] = P[P.length - 1]; if (end && !leak) star(g, X, Y, small ? 4.5 : 8, 1); else if (end) { const [a, b] = P[P.length - 2], l = hypot(X - a, Y - b) || 1; pen.arrow(g, X - (X - a) / l * 2, Y - (Y - b) / l * 2, X + (X - a) / l * (small ? 7 : 13), Y + (Y - b) / l * (small ? 7 : 13), '#a0632c', small ? 1.8 : 3); } else neutron(g, X, Y, small ? 2.4 : 4);
      }
      pen.text(g, n ? '큰 덩어리' : '작은 덩어리', cx, y1 - (small ? 28 : 54), small ? 13 : 17, {halo: 0, w: 600}); pen.text(g, small ? `24개 중 ${out}개 샘` : `24개 가운데 ${out}개가 샜어요`, cx, y1 - (small ? 11 : 26), small ? 13 : 16, {halo: 0, w: 600, c: '#a0632c'});
    });
  };

  /* ── 1-6. k 가 다른 셋 ── */
  const RUN = [[.8, 6], [1, 3], [1.2, 3]].map(([k, s]) => [k, M.chain(k, 8, s)]);
  const three = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), gap = small ? 6 : 16, W = (x1 - x0 - gap * 2) / 3, H = y1 - y0, t = still ? 99 : m.t % 9, now = floor(t / .6);
    RUN.forEach(([k, N], i) => {
      const x = x0 + (W + gap) * i, pad = small ? 8 : 18, cw = (W - pad * 2) / 9, base = y1 - (small ? 36 : 66), dot = min(cw / 2.35, (base - y0 - (small ? 30 : 74)) / 23), c = ['#5b7f9f', KC, EN][i]; card(g, x, y0, W, H, ['#f7fafc', '#f5fbf7', '#fef8f1'][i]);
      pen.text(g, `k = ${num(k, 1)}`, x + W / 2, y0 + (small ? 15 : 28), fs + (small ? 0 : 3), {halo: 0, w: 600, c: i === 2 ? ENT : c}); pen.text(g, ['잦아들어요', '고르게 이어져요', '걷잡을 수 없어요'][i], x + W / 2, y1 - (small ? 11 : 22), small ? 13 : 16, {halo: 0, w: 600});
      N.forEach((v, n) => { if (n > now) return; const q = round(v / 10), X = x + pad + cw * (n + .5); for (let j = 0; j < q; j++) { const X1 = X + (j % 2 - .5) * dot, Y1 = base - dot * (floor(j / 2) + .6); if (n === now && !still) star(g, X1, Y1, dot * .8, .7); pen.dot(g, X1, Y1, dot * .42, c); } });
      pen.line(g, Array.from({length: 41}, (_, j) => { const n = j / 5; return [x + pad + cw * (n + .5), base - dot * M.fissions(k, n) / 20 - 2]; }), '#46596a', small ? 1.4 : 2.2, [5, 4]);
      pen.line(g, [[x + pad, base + 2], [x + W - pad, base + 2]], '#b7c1cb', 1.6); if (!small) [0, 4, 8].forEach(n => pen.text(g, `${n}`, x + pad + cw * (n + .5), base + 15, 14, {halo: 0, c: C.soft}));
    });
    if (!small) pen.text(g, '점 하나가 분열 10번, 점선은 100 × kⁿ', x0 + W / 2, y0 + 56, W > 210 ? 14 : 13, {halo: 0, c: C.soft});
  };

  /* ── 1-7. 세대마다의 분열 ── */
  const cgeo = m => { const {small, ui} = m, a = area(m), H = a.y1 - a.y0, top = ui.grove ? a.y0 + H * (small ? .36 : .4) : a.y0; return {...a, top, bx: a.x0 + (small ? 14 : 30), bw: a.x1 - a.x0 - (small ? 28 : 60), base: a.y1 - (small ? 26 : 46)}; };
  const chart = (g, m, o) => {
    const {small, fs, w} = m, G = cgeo(m), {x0, x1, y1, top, bx, bw, base} = G, n = o.n, last = floor(n + 1e-6), K = o.cols || 11, X = i => bx + bw * (i + .5) / K, cw = min(bw / K, small ? 46 : 90), V = Array.from({length: 11}, (_, i) => M.fissions(o.k, i)), hi = o.hi || max(120, ...V.slice(0, last + 1)) * 1.02, up = base - top - (small ? 30 : 58), Y = v => base - up * min(v, hi) / hi;
    card(g, x0, top, x1 - x0, y1 - top);
    pen.line(g, [[bx, Y(100)], [bx + bw, Y(100)]], '#aeb8c2', 1.5, [5, 5]); if (!(small && o.goal)) pen.text(g, '처음 100번', bx + bw, Y(100) - (small ? 8 : 12), small ? 13 : 14, {al: 'right', c: C.soft});
    for (let i = 0; i < K; i++) {
      const on = i <= last, hid = o.hide && i > 0; if (on && !hid) { const hh = base - Y(V[i]); pen.box(g, X(i) - cw * .36, base - hh, cw * .72, hh, min(4, hh / 2), i === last ? CNT : 'rgba(160,58,148,.42)'); if (o.beat === i) glow(g, X(i), Y(V[i]), cw * .8, FIRE, .7); }
      pen.text(g, `${i}`, X(i), base + (small ? 12 : 18), small ? 13 : 15, {halo: 0, c: i === last ? C.ink : C.soft, w: i === last ? 600 : 400});
    }
    pen.line(g, [[bx, base], [bx + bw, base]], '#8b97a2', 1.8);
    const lv = V[last], ly = o.hide ? base - up * .5 : Y(lv) - (small ? 12 : 20);
    if (o.goal) { const yy = Y(o.goal); pen.line(g, [[bx, yy], [bx + bw, yy]], KC, small ? 2 : 3, [7, 5]); pen.chip(g, `목표 약 ${o.goal}번`, bx + bw, yy + (small ? 12 : 0), small ? 13 : 15, {al: 'right', c: KC, W: w}); }
    pen.chip(g, o.hide ? '?' : `${last}세대 뒤 ${lv < 10 ? trim(lv, 1) : num(round(lv)).replace(/\B(?=(\d{3})+$)/g, ',')}번`, X(last), max(ly, top + (small ? 13 : 24)), fs, {c: CNT, W: w});
    return {X, base};
  };
  const GROVE = M.dice(77), SPOT = Array.from({length: 700}, () => GROVE());
  const grove = (g, m, beat) => {
    const {small, s} = m, G = cgeo(m), {x0, x1, y0} = G, H = G.top - y0 - (small ? 6 : 14), W = x1 - x0, z = small ? 15 : 25, nx = floor(W / z), ny = max(2, floor(H / (z * .87))), all = nx * ny, N = M.fissions(s.k, beat), F = min(all, round(N / 10)), ph = still ? .35 : (m.t % .55) / .55;
    g.save(); g.beginPath(); g.roundRect(x0, y0, W, H, 12); g.clip(); pen.fade(g, x0, y0, W, H, '#f4ead6', '#efe0c4');
    const ox = x0 + (W - nx * z) / 2 + z / 4, oy = y0 + (H - ny * z * .87) / 2 + z * .43, at = i => [ox + (i % nx + (floor(i / nx) & 1) / 2) * z, oy + floor(i / nx) * z * .87];
    for (let i = 0; i < all; i++) { const [x, y] = at(i); pen.dot(g, x, y, z * .3, '#cdb78c'); pen.dot(g, x - z * .06, y - z * .07, z * .15, '#e2d1ad'); }
    const used = new Set(); for (let j = 0, q = beat * 37; used.size < F && j < 3000; j++, q++) { const i = floor(SPOT[(q * 7 + j) % 700] * all * .999 + j * .618 * all) % all; if (used.has(i)) continue; used.add(i); const [x, y] = at(i); star(g, x, y, z * (.36 + .34 * ph), 1 - ph * .75); for (const a of [SPOT[(i * 3) % 700] * TAU, SPOT[(i * 5 + 1) % 700] * TAU]) neutron(g, x + cos(a) * z * (.4 + ph), y + sin(a) * z * (.4 + ph), small ? 1.6 : 2.6); }
    g.restore();
    pen.chip(g, `${beat}세대`, x0 + (small ? 6 : 14), y0 + (small ? 15 : 24), small ? 13 : 16, {al: 'left', c: GEN}); pen.chip(g, '반짝임 하나가 분열 10번', x1 - (small ? 6 : 14), y0 + (small ? 15 : 24), small ? 13 : 14, {al: 'right', c: C.soft, W: m.w});
  };
  const free1 = (g, w, h, m) => {
    const n = round(m.s.n), cyc = (n + 1) * .55 + 1.3, beat = still ? n : min(n, floor((m.t % cyc) / .55));
    grove(g, m, beat); chart(g, m, {k: m.s.k, n: m.s.n, beat});
    for (const q of P1.knobs(m)) pen.knob(g, q.x, q.y, GEN, 'x', m.hot || m.hold, small_(m));
  };
  const small_ = m => (m.small ? 10 : 13);

  /* 문제: 광석 속의 핵 */
  const ore = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, cx = x0 + W * (small ? .3 : .3), cy = y0 + H * .52, R = min(H * .42, W * .27), d = M.dice(31);
    g.beginPath(); for (let i = 0; i < 11; i++) { const a = i * TAU / 11, r = R * (.86 + d() * .22); g[i ? 'lineTo' : 'moveTo'](cx + cos(a) * r * 1.12, cy + sin(a) * r * .92); } g.closePath(); g.save(); g.shadowColor = 'rgba(40,40,30,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#7d7a63'; g.fill(); g.restore(); g.save(); g.clip(); for (let i = 0; i < 46; i++) { const a = d() * TAU, r = sqrt(d()) * R; pen.box(g, cx + cos(a) * r * 1.1, cy + sin(a) * r, R * (.06 + d() * .16), R * (.04 + d() * .08), 3, ['#a3a07c', '#5f5e4b', '#c0b56a', '#8f8d6d'][i % 4]); } g.restore();
    pen.text(g, '우라늄 광석', cx, y1 - (small ? 8 : 16), small ? 13 : 16, {halo: 0, w: 600});
    const L = small ? x0 + W * .56 : x0 + W * .57, lw = x1 - L, lx = L + lw / 2, r = min(lw * .49, H * .45), z = r * 2 / 15; pen.line(g, [[cx + R * .5, cy - R * .2], [L + lw / 2 - r, cy - r * .5]], '#9aa5b0', 1.6, [5, 4]); pen.line(g, [[cx + R * .5, cy + R * .1], [L + lw / 2 - r, cy + r * .5]], '#9aa5b0', 1.6, [5, 4]);
    pen.dot(g, lx, cy, r, '#fff'); g.save(); g.beginPath(); g.arc(lx, cy, r, 0, 7); g.clip(); const t = still ? .5 : m.t;
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const X = lx + (i + (j & 1) / 2) * z, Y = cy + j * z * .87; if (hypot(X - lx, Y - cy) > r) continue; const u = i === 2 && j === -3; pen.ball(g, X, Y, z * .4, open && u ? EN : '#7f93a8'); }
    if (open) { star(g, lx + 2.5 * z, cy - 3 * z * .87, z * .7, .5 + .4 * sin(t * 3)); for (let i = 0; i < 3; i++) { const a = 1.2 + i * 1.7, k = (t * .5 + i * .3) % 1, e = min(1, k * 1.6) * z * 3; neutron(g, lx + 2.5 * z + cos(a) * e, cy - 3 * z * .87 + sin(a) * e, z * .22); } }
    g.restore(); g.beginPath(); g.arc(lx, cy, r, 0, 7); g.strokeStyle = '#8b97a2'; g.lineWidth = small ? 2.4 : 4; g.stroke();
    if (open) { pen.chip(g, '우라늄 235', lx + r * .3, cy - r - (small ? -2 : 2), small ? 13 : 15, {c: ENT, W: w}); pen.chip(g, '우라늄 238', lx, cy + r - (small ? 4 : 4), small ? 13 : 15, {c: '#54697f', W: w}); } else pen.text(g, '크게 본 속', lx, y1 - (small ? 8 : 16), small ? 13 : 16, {halo: 0, c: C.soft});
  };
  /* 문제: 1 g 과 석탄 */
  const pellet = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, L = W * .34, base = y1 - (small ? 42 : 84), z = small ? .5 : 1; card(g, x0, y0, L, H); card(g, x0 + L + gap, y0, W - L - gap, H);
    const cx = x0 + L / 2; pen.box(g, cx - 44 * z, base - 6 * z, 88 * z, 9 * z, 4, '#8d99a5'); pen.box(g, cx - 30 * z, base - 15 * z, 60 * z, 10 * z, 4, '#c6cfd8'); glow(g, cx, base - 20 * z, 26 * z, '255,196,80', .8); pen.box(g, cx - 4 * z, base - 23 * z, 8 * z, 8 * z, 2 * z, '#5a5248');
    pen.text(g, '우라늄 235', cx, base + (small ? 16 : 30), small ? 13 : 16, {halo: 0, w: 600}); pen.text(g, '1 g', cx, base + (small ? 32 : 56), small ? 15 : 20, {halo: 0, w: 600, c: ENT});
    const X = x0 + L + gap, w2 = W - L - gap, bx = X + w2 * .54, d = M.dice(12);
    if (!open) pen.text(g, '?', bx, base - (small ? 40 : 90), small ? 54 : 110, {halo: 0, w: 600, c: '#a7b1bb'});
    else { const rows = 9, r = min(w2 * .72 / rows / 2, (base - y0 - 20) / rows / 1.7); for (let j = rows - 1; j >= 0; j--) for (let i = 0; i < rows - j; i++) { const px = bx + (i - (rows - j - 1) / 2) * r * 2 + (d() - .5) * r * .5, py = base - r * .8 - j * r * 1.3; g.beginPath(); for (let q = 0; q < 7; q++) { const a = q * TAU / 7 + d(), e = r * (1 + d() * .35); g[q ? 'lineTo' : 'moveTo'](px + cos(a) * e, py + sin(a) * e * .85); } g.closePath(); g.fillStyle = ['#323943', '#3d4651', '#2b313a'][floor(d() * 3)]; g.fill(); g.strokeStyle = '#59636f'; g.lineWidth = 1; g.stroke(); }
      const px = X + w2 * .11, s = small ? 46 : 100; pen.line(g, [[px - s * .06, base], [px - s * .03, base - s * .45], [px + s * .06, base]], '#4a6079', s * .1); pen.box(g, px - s * .12, base - s * .8, s * .26, s * .4, s * .08, '#5aa9dc'); pen.dot(g, px + s * .01, base - s * .9, s * .1, '#f0c39c'); }
    pen.line(g, [[X + 10, base + 2], [X + w2 - 10, base + 2]], '#b7c1cb', 2); pen.text(g, '석탄', bx, base + (small ? 16 : 30), small ? 13 : 16, {halo: 0, w: 600}); pen.text(g, open ? '약 3톤' : '?', bx, base + (small ? 32 : 56), small ? 15 : 20, {halo: 0, w: 600, c: ENT});
  };

  const nn = s => round(s.n);
  const P1 = {
    k: '번지기', nick: '중성자가 번지는 법', s: {k: 1, n: 5}, b: {k: 1, n: 5}, act: 'k', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      k: {i: 1, at: [0, 0], n: '다시 맞힌 수', u: '개', d: 1, min: .5, max: 1.5, step: .1, x0: .5, c: KC, tag: () => ''},
      n: {i: 1, at: [0, 1], n: '지난 세대', u: '세대', min: 0, max: 10, step: 1, x0: 0, c: GEN, tag: () => ''},
      N: {at: [1, .5], n: '그 세대의 분열', u: '번', c: CNT, f: s => M.fissions(s.k, s.n), fmt: v => (v < 10 ? trim(v, 1) : han(v)), tag: (s, b) => { const q = M.fissions(s.k, s.n) / 100; return `처음의 ${q < .995 ? trim(q, q < .1 ? 3 : 2) : trim(q, q < 10 ? 2 : 0)}배`; }, e: s => `100 × ${tint(KC, num(s.k, 1))}${sup(s.n)}`},
      E: {at: [2, .5], n: '쏟아진 에너지', u: 'MeV', c: EN, t: ENT, f: s => M.energy(s.k, s.n), fmt: v => han(v), tag: () => '', e: s => `${tint(CNT, `${M.fissions(s.k, s.n) < 10 ? trim(M.fissions(s.k, s.n), 1) : num(M.fissions(s.k, s.n))}번`)} × 200 MeV`},
    },
    l: [['k', 'N', '세대마다 곱해요'], ['n', 'N', '지날수록'], ['N', 'E', '한 번에 약 200 MeV']],
    steps: [
      {
        k: '예상', h: '쥐덫 가득한 바닥에<br>공 하나를 던지면?', p: '덫이 튀면 공을 두 개 날려 보내요. 놓여 있던 공과 날아온 공이에요. 45개의 덫은 어떻게 튈까요?',
        s: {k: 1, n: 5}, show: [], lit: [], fix: 1, ui: {trap: 1}, ask: ['몇 개만 튀고 멈춘다', '하나씩 차례로 튄다', '갈수록 많이 튄다'],
        a: {h: '갈수록 많이<br>한꺼번에 튀어요', show: [], ui: {trap: 2}, p: ['덫이 띄엄띄엄 있으면 그럴 수 있어요. 촘촘하니 공이 자꾸 새 덫을 건드려요.', '덫 하나가 공을 두 개 날리니 한 줄로 가지 않고 가지를 치며 번져요.', '맞아요. 하나가 둘을, 둘이 넷을 건드려요. 공 대신 중성자로 원자핵에서도 같은 일이 일어나요.']},
        go: '원자핵에서는요?',
      },
      {
        k: '갈라지기', h: '중성자를 삼킨 우라늄 핵이<br>물방울처럼 갈라져요', p: '우라늄 235가 중성자 하나를 삼키면 출렁이다 둘로 갈라져요. 이때 중성자도 두세 개 튀어나와요. 이것을 <b>핵분열</b>이라고 해요.',
        s: {k: 1, n: 5}, show: [], lit: [], fix: 1, ui: {split: 1},
      },
      {
        k: '에너지', h: '두 조각이 밀어내며<br>날아가 열이 돼요', p: '핵분열 한 번에 약 200 MeV가 나와요. 탄소 원자 하나가 탈 때의 약 5,000만 배예요. 100번이면 2만 MeV지요.',
        s: {k: 1, n: 0}, show: ['E'], lit: ['E'], fix: 1, ui: {heat: 1},
      },
      {
        k: '세 갈래', h: '나온 중성자가 모두<br>핵을 가르지는 못해요', p: '한 번에 평균 2.4개가 나와도 밖으로 새거나 그냥 삼켜져요. 분열 한 번에 다시 핵을 가른 중성자의 수를 <b>증배율 k</b>라고 해요. 그림에서는 10 ÷ 10, 1이에요.',
        s: {k: 1, n: 1}, show: [], lit: ['k'], fix: 1, ui: {fate: 1},
      },
      {
        k: '크기', h: '덩어리가 작으면<br>중성자가 금방 새어 나가요', p: '작은 덩어리는 겉이 가까워요. 다시 맞히는 중성자가 모자라 k가 1보다 작고, 반응은 저절로 꺼져요. 중성자의 길은 확률로 뽑은 모형이에요.',
        s: {k: .5, n: 5}, b: {k: 1, n: 5}, show: [], lit: ['k'], fix: 1, ui: {size: 1},
      },
      {
        k: '세대', h: '1보다 조금 크고 작은 차이가<br>세대마다 곱해져요', p: '100번에서 시작해 여덟 세대를 지났어요. k가 0.8이면 17번쯤, 1.2면 430번쯤이에요. 1이면 그대로 이어져요. 점은 확률로 뽑았어요.',
        s: {k: 1.2, n: 8}, b: {k: 1, n: 8}, show: ['N'], lit: ['k', 'n', 'N'], fix: 1, ui: {three: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.k - 1) < .01 ? '세대가 지나도<br>분열 수가 그대로예요' : `${nn(s)}세대 뒤에는<br>처음의 ${(q => (q < .1 ? trim(q, 3) : trim(q, q < 10 ? 2 : 0)))(s.k ** nn(s))}배가 돼요`), p: '다시 맞힌 수와 지난 세대를 바꿔 보세요. 원자로는 k를 1에 맞춰 놓고 써요. <b>분열 수 = 처음 × kⁿ</b>',
        s: {k: 1.2, n: 6}, b: {k: 1, n: 6}, ui: {free: 1, grove: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'k가 1.2면 세 세대 뒤에는<br>분열이 몇 번일까요?', p: '처음에는 한 세대에 100번이었어요.',
            s: {k: 1.2, n: 3}, b: {k: 1.2, n: 3}, show: [], lit: ['k', 'n', 'N'], fix: 1, ui: {chart: 1, hide: 1}, after: {hide: 0}, ask: ['약 160번', '약 173번', '약 360번'], ok: 1,
            yes: '맞았어요.<br>약 173번이에요', yp: '100 × 1.2 × 1.2 × 1.2, 약 173이에요. 120번, 144번, 173번으로 늘어나는 폭도 점점 커져요.',
            why: ['세대마다 20번씩 더한 값이에요. 두 번째 세대는 120번의 1.2배예요.', '', '1.2에 3을 곱한 값이에요. 세대마다 1.2배씩 곱해 보세요.'],
          },
          {
            h: '세 세대 만에 분열이<br>절반쯤으로 줄게 하세요', p: '처음은 100번이에요. 초록 선에 막대가 닿도록 다시 맞힌 수를 정해 보세요.',
            s: {k: 1, n: 3}, b: {k: 1, n: 3}, show: [], fix: ['n'], ui: {chart: 1, goal: 50}, btn: '이만큼요', ok: ({s}) => abs(s.k - .8) < .01,
            yes: '맞았어요.<br>0.8이면 약 51번이에요', yp: '100 × 0.8 × 0.8 × 0.8, 약 51이에요. 원자로를 멈출 때는 제어봉으로 k를 1보다 작게 만들어요.',
            no: ({s}) => (s.k > .8 ? `${num(M.fissions(s.k, 3))}번이 남아요. 더 줄여 보세요.` : `${num(M.fissions(s.k, 3))}번까지 줄었어요. 조금만 늘려 보세요.`),
          },
          {
            h: '땅속 우라늄 광석에서는 왜<br>반응이 번지지 않을까요?', p: '우라늄 235도 섞여 있고, 가끔 저절로 갈라지는 핵도 있어요.',
            s: {k: .5, n: 3}, b: {k: .5, n: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {ore: 1}, after: {ore: 2}, ask: ['땅속이 차가워서', '중성자를 그냥 삼키는 핵이 많아서', '중성자가 나오지 않아서'], ok: 1,
            yes: '맞았어요.<br>k가 1보다 작아요', yp: '천연 우라늄의 99% 넘게는 우라늄 238이에요. 이 핵은 중성자를 삼켜도 좀처럼 갈라지지 않아요. 바위 속 다른 원자들도 중성자를 삼켜요.',
            why: ['핵분열은 불이 붙는 일이 아니에요. 온도가 낮아도 중성자만 맞으면 갈라져요.', '', '갈라질 때마다 두세 개씩 나와요. 그 중성자는 어디로 갔을까요?'],
          },
          {
            h: '우라늄 235 1 g이 모두 분열하면<br>석탄 얼마를 태운 열일까요?', p: '1 g에는 핵이 2.6×10²¹개 있어요. 한 번에 200 MeV, 곧 3.2×10⁻¹¹ J이 나와요. 석탄 1톤을 태우면 2.9×10¹⁰ J이에요.',
            s: {k: 1, n: 0}, b: {k: 1, n: 0}, show: [], lit: ['E'], keep: 1, fix: 1, ui: {coal: 1}, after: {coal: 2}, ask: ['약 3 kg', '약 300 kg', '약 3톤'], ok: 2,
            yes: '맞았어요.<br>약 3톤이에요', yp: '2.6×10²¹ × 3.2×10⁻¹¹은 약 8.2×10¹⁰ J이에요. 2.9×10¹⁰ J로 나누면 약 2.8톤이에요. 연료가 적게 드는 대신 쓰고 난 것도 방사선을 내요.',
            why: ['지수를 다시 세어 보세요. 21에서 11을 빼면 10이에요.', '석탄 1톤의 열과 견주어 보세요. 1 g에서 나온 열이 더 커요.', ''],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) { if (!m.ui.free) return []; const G = cgeo(m); return [{id: 'n', x: G.bx + G.bw * (m.s.n + .5) / 11, y: G.base, r: 32}]; },
    pull(m, id, x) { const G = cgeo(m), v = clamp(round((x - G.bx) / G.bw * 11 - .5), 0, 10); if (v !== m.s.n) { m.set({n: v}, 'n'); m.t = 0; } },
    draw(g, w, h, m) {
      const {ui, s} = m;
      room(g, w, h, m);
      if (ui.trap) return traps(g, w, h, m, ui.trap > 1);
      if (ui.split) return split(g, w, h, m);
      if (ui.heat) return heat(g, w, h, m);
      if (ui.fate) return fates(g, w, h, m);
      if (ui.size) return sizes(g, w, h, m);
      if (ui.three) return three(g, w, h, m);
      if (ui.ore) return ore(g, w, h, m, ui.ore > 1);
      if (ui.coal) return pellet(g, w, h, m, ui.coal > 1);
      if (ui.chart) return void chart(g, m, {k: s.k, n: s.n, hide: ui.hide, goal: ui.goal, hi: ui.goal ? 350 : 0, cols: 5});
      free1(g, w, h, m);
    },
  };

  /* ══ 2. 원자로 ══ */
  const PCT = v => `${v >= 1000 ? num(round(v / 10) * 10) : num(v)}%`;
  /* 2-1. 빠른 중성자와 느린 중성자 */
  const lanes = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, rh = (H - gap) / 2, t = still ? 2.2 : m.t, r = small ? 15 : 30, px = small ? 13 : 16;
    [0, 1].forEach(i => {
      const y = y0 + (rh + gap) * i, cy = y + rh * (small ? .58 : .56), X = j => x0 + W * (.27 + j * .165); g.save(); card(g, x0, y, W, rh, i ? '#f3f8fd' : '#fdf5f0'); g.beginPath(); g.roundRect(x0, y, W, rh, 12); g.clip();
      const T = 6, u = t % T, hit = open && i && u > 3.4, f = u - 3.4;
      for (let j = 0; j < 4; j++) { if (hit && j === 1) continue; nucleus(g, X(j), cy + (j % 2 ? 1 : -1) * r * .22, r); }
      if (!i) for (let k = 0; k < 3; k++) { const p = ((t * 1.35 + k * .37) % 1.25), x = x0 - 40 + p * W * .95, yy = cy + (k - 1) * r * .62, end = open ? x1 + 60 : X(0) - r * 1.8, xx = open ? x : min(x, end); g.save(); g.globalAlpha *= open || x < end ? 1 : 0; const q = g.createLinearGradient(xx - r * 5, 0, xx, 0); q.addColorStop(0, 'rgba(194,68,45,0)'); q.addColorStop(1, 'rgba(194,68,45,.55)'); g.fillStyle = q; g.fillRect(xx - r * 5, yy - r * .1, r * 5, r * .2); neutron(g, xx, yy, r * .24); g.restore(); }
      else {
        const s = min(1, u / 3.4), x = open ? mix(x0 + r * .6, X(1), s) : x0 + r * .6 + (still ? .3 : u / T) * (X(0) - r * 2.4 - x0), yy = cy + r * .22 - (open ? sin(s * PI) * r * 1.35 : 0); if (!hit) { pen.dot(g, x - r * .3, yy, r * .16, 'rgba(47,111,208,.2)'); neutron(g, x, yy, r * .24); }
        if (hit) { const e = 1 - exp(-f * 1.7), a = clamp(1.5 - f * .5, 0, 1), yc = cy + r * .22; glow(g, X(1), yc, r * (1.4 + e * 2), FIRE, .85 * (1 - min(1, f / 1.4))); g.save(); g.globalAlpha *= a; nucleus(g, X(1) - r * .55 - e * r * .55, yc - e * r * .5, r * .74); nucleus(g, X(1) + r * .55 + e * r * .6, yc + e * r * .5, r * .62); for (const q of [-1.2, .4, 2.1]) neutron(g, X(1) + cos(q) * r * (.4 + e * 2.3), yc + sin(q) * r * (.3 + e * 1.4), r * .22); g.restore(); }
      }
      pen.text(g, i ? '느린 중성자' : '빠른 중성자', x0 + (small ? 10 : 20), y + (small ? 15 : 26), fs, {al: 'left', halo: 0, w: 600, c: i ? C.blue : HOT}); pen.text(g, i ? '1초에 약 2 km' : '1초에 약 2만 km', x0 + (small ? 88 : 126), y + (small ? 15 : 26), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
      if (open) pen.text(g, i ? '수백 배 잘 붙어요' : '거의 지나쳐요', x1 - (small ? 10 : 20), y + (small ? 15 : 26), px, {al: 'right', halo: 0, w: 600, c: i ? KC : C.soft}); else pen.text(g, '?', x1 - (small ? 18 : 40), cy, small ? 28 : 54, {halo: 0, w: 600, c: '#a7b1bb'});
      g.restore();
    });
  };
  /* 2-2. 물에 부딪히며 느려지기 */
  const SLOWS = (() => { let s = 1; for (; s < 900; s++) { const L = M.slowing(s); if (L.length - 1 === 18 && L[2] > 2e5 && L[9] > 5 && L[9] < 5e3) return L; } return M.slowing(1); })();
  const heatc = E => { const k = clamp((log10(E) + 1.6) / 7.9, 0, 1); return `rgb(${round(mix(47, 206, k))},${round(mix(111, 62, k))},${round(mix(208, 40, k))})`; };
  const water = (g, x, y, r, a = 0) => { for (const q of [-.92, .92]) { const X = x + cos(a + PI / 2 + q) * r * 1.2, Y = y + sin(a + PI / 2 + q) * r * 1.2; pen.dot(g, X, Y, r * .66, '#8fa5bd'); pen.dot(g, X, Y, r * .66 - max(1, r * .12), '#fff'); } pen.ball(g, x, y, r, '#e2857a'); };
  const slow = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, lw = small ? 112 : 190, bw = W - lw - (small ? 6 : 16), N = SLOWS.length - 1, t = still ? 99 : m.t % 15, px = small ? 13 : 15;
    card(g, x0, y0, bw, H, '#e6f1fb'); g.save(); g.beginPath(); g.roundRect(x0, y0, bw, H, 12); g.clip();
    /* 길: 부딪힌 자리들. 처음에는 멀리, 느려질수록 짧게 간다 */
    const d = M.dice(44), P = [[.02, .5]]; let a = 0; for (let i = 0; i < N; i++) { const L = (i < 1 ? .3 : .21 - i * .0045) * (.8 + d() * .4); let nx, ny, c = 0; do { a += (d() - .5) * (c > 6 ? 6 : 3.6); nx = P[i][0] + cos(a) * L; ny = P[i][1] + sin(a) * L * (bw / H); } while (c++ < 60 && (nx < .08 || nx > .92 || ny < .16 || ny > .86 || P.some((p, j) => j < i && hypot(p[0] - nx, (p[1] - ny) * H / bw) < .06))); P.push([clamp(nx, .06, .94), clamp(ny, .13, .87)]); }
    const at = i => [x0 + P[i][0] * bw, y0 + P[i][1] * H], r = small ? 5.5 : 11, e = M.dice(5);
    for (let i = 0; i < (small ? 34 : 60); i++) { const X = x0 + e() * bw, Y = y0 + e() * H, q = e() * TAU; if (!P.some((p, j) => j && hypot(x0 + p[0] * bw - X, y0 + p[1] * H - Y) < r * 2.6)) { g.save(); g.globalAlpha = .4; water(g, X, Y, r * .9, q + (still ? 0 : sin(m.t + i) * .2)); g.restore(); } }
    let cur = 0, u = 0, s = .4; for (let i = 0; i < N; i++) { const D = .28 + i * .034; if (t < s) break; cur = i; u = min(1, (t - s) / D); s += D; }
    for (let i = 1; i <= N; i++) { const [X, Y] = at(i); water(g, X + r * .5, Y + r * .4, r, i * 1.7); }
    for (let i = 0; i <= cur; i++) { const A = at(i), B = at(i + 1), k = i < cur ? 1 : u, Z = [mix(A[0], B[0], k), mix(A[1], B[1], k)]; pen.line(g, [A, Z], heatc(SLOWS[i]), small ? 2 : 3.6); if (i === cur) { const E = u >= 1 && cur === N - 1 ? SLOWS[N] : SLOWS[i]; glow(g, ...Z, r * 2.6, '255,255,255', .9); pen.ball(g, ...Z, r * .85, heatc(E)); } else if (i === cur - 1 && u < .5) glow(g, ...B, r * 2.4, FIRE, .8 * (1 - u * 2)); }
    const done = t < .4 ? 0 : cur + (u >= 1 ? 1 : 0); pen.chip(g, `물과 부딪힌 횟수 ${done}번`, x0 + (small ? 6 : 14), y1 - (small ? 15 : 26), small ? 13 : 16, {al: 'left', c: C.blue, W: w}); g.restore();
    /* 에너지 사다리. 한 칸이 10배 */
    const X = x1 - lw, top = y0 + (small ? 34 : 64), bot = y1 - (small ? 32 : 54), Y = E => mix(bot, top, (log10(E) - log10(M.SLOW)) / (log10(M.FAST) - log10(M.SLOW))), cx = X + (small ? 17 : 38), th = small ? 10 : 18; card(g, X, y0, lw, H); pen.text(g, '중성자의 에너지', X + lw / 2, y0 + (small ? 15 : 28), px, {halo: 0, w: 600});
    const q = g.createLinearGradient(0, top, 0, bot); q.addColorStop(0, heatc(M.FAST)); q.addColorStop(1, heatc(M.SLOW)); pen.box(g, cx - th / 2, top, th, bot - top, th / 2, q); for (let i = 0; i <= 7; i++) pen.line(g, [[cx + th / 2 + 2, Y(M.FAST / 10 ** i)], [cx + th / 2 + (small ? 6 : 10), Y(M.FAST / 10 ** i)]], '#aeb8c2', 1.4);
    pen.text(g, '200만 eV', cx + (small ? 13 : 28), top, px, {al: 'left', w: 600, c: HOT}); pen.text(g, '0.025 eV', cx + (small ? 13 : 28), bot, px, {al: 'left', w: 600, c: C.blue}); if (!small) pen.text(g, '한 칸이 10분의 1', X + lw / 2, y1 - 20, 14, {halo: 0, c: C.soft});
    const E = done >= N ? M.SLOW : SLOWS[done], yy = Y(max(E, M.SLOW)); pen.ball(g, cx, yy, small ? 8 : 14, heatc(E)); if (yy > top + 18 && yy < bot - 18) pen.text(g, E >= 1e4 ? `${han(E)} eV` : E >= 10 ? `${num(E)} eV` : `${trim(E, E < 1 ? 2 : 1)} eV`, cx + (small ? 13 : 28), yy, px, {al: 'left', w: 600, c: heatc(E)});
  };

  /* 원자로 그릇. (x, y, w, h) 안에 그린다. d 제어봉 깊이(%), T 물 온도, P 출력(1 = 보통) */
  const vgeo = (x, y, w, h) => { const vw = min(w * .8, h * .56), cx = x + w / 2, top = y + h * .2, bot = y + h * .985; return {cx, vw, top, bot, cx0: cx - vw * .36, cx1: cx + vw * .36, ct: top + (bot - top) * .42, cb: top + (bot - top) * .87, y}; };
  const vessel = (g, m, x, y, w, h, o) => {
    const {small} = m, V = vgeo(x, y, w, h), {cx, vw, top, bot, cx0, cx1, ct, cb} = V, hw = vw / 2, wall = small ? 4 : 8, t = still ? .6 : m.t, d = o.d / 100, P = clamp(o.P, 0, 6), ch = cb - ct, rv = min(hw, (bot - top) * .3);
    const hot = clamp((o.T - 290) / 40, 0, 1), cw = `rgb(${round(mix(150, 214, hot))},${round(mix(205, 190, hot))},${round(mix(238, 214, hot))})`;
    /* 관: 왼쪽으로 들어가 바닥을 돌아 위로 올라와 오른쪽으로 나간다 */
    const py = mix(top, ct, .52), pw = small ? 11 : 22, L = x, R = x + w; for (const s of [-1, 1]) { const X = s < 0 ? L : cx + hw - 2, ww = s < 0 ? cx - hw + 2 - L : R - cx - hw + 2; if (ww > 0) { pen.box(g, X, py - pw / 2 - 2, ww, pw + 4, 2, '#7f8c99'); pen.box(g, X, py - pw / 2 + 1, ww, pw - 2, 1, s < 0 ? '#8fc2e8' : '#ee9a83'); for (let i = 0; i < 3; i++) { const q = ((t * .5 + i / 3) % 1) * ww; pen.dot(g, X + q, py, small ? 1.6 : 3, 'rgba(255,255,255,.95)'); } } }
    /* 그릇 */
    pen.box(g, cx - hw, top, vw, bot - top, rv, '#7f8c99'); pen.box(g, cx - hw + wall, top + wall, vw - wall * 2, bot - top - wall * 2, max(2, rv - wall), cw);
    g.save(); g.beginPath(); g.roundRect(cx - hw + wall, top + wall, vw - wall * 2, bot - top - wall * 2, max(2, rv - wall)); g.clip();
    for (let i = 0; i < 26; i++) { const u = (i * .618) % 1, k = (t * (.16 + (i % 5) * .02) + i * .37) % 1; pen.dot(g, mix(cx0, cx1, u), mix(bot - wall * 2, top + wall * 3, k), small ? 1.1 : 2, 'rgba(255,255,255,.65)'); }
    /* 연료 다발과 그 사이로 내려오는 제어봉 */
    const N = 5, gap = (cx1 - cx0) / N, fw = gap * .56, bright = clamp(.16 + .3 * P, 0, 1); glow(g, cx, (ct + cb) / 2, vw * .62, '255,150,50', min(.7, .18 * P + .02));
    for (let i = 0; i < N; i++) { const X = cx0 + gap * (i + .5); pen.box(g, X - fw / 2, ct, fw, ch, 2, '#59636f'); for (let j = 0; j < 3; j++) pen.box(g, X - fw / 2 + fw * (j + .16) / 3, ct + 2, fw * .22, ch - 4, 1, `rgb(${round(mix(120, 255, bright))},${round(mix(110, 176, bright))},${round(mix(100, 70, bright))})`); }
    g.restore();
    const drop = d * ch * .97, up = top - h * .185; for (let i = 0; i < N - 1; i++) { const X = cx0 + gap * (i + 1), rw = gap * .3; pen.box(g, X - rw * .28, ct + drop - ch * 1.32, rw * .56, ch * .4, 1, '#9aa5b0'); pen.box(g, X - rw / 2, ct + drop - ch * .97, rw, ch * .97, 2, GEN); }
    pen.box(g, cx - hw * .62, top - h * .028, hw * 1.24, h * .05, 3, '#6b7783'); for (let i = 0; i < N - 1; i++) { const X = cx0 + gap * (i + 1); pen.box(g, X - gap * .2, up, gap * .4, top - up - h * .02, 3, '#aab4be'); pen.box(g, X - gap * .1, up + 3, gap * .2, (top - up - h * .03) * (1 - d * .7), 2, '#7a8692'); }
    /* 중성자: 출력만큼 많다. 제어봉에 닿으면 사라진다 */
    const n = o.dots === 0 ? 0 : clamp(round(14 * P), P > .02 ? 1 : 0, 56); for (let i = 0; i < n; i++) { const k = (t * .55 + i * .173) % 1, a = i * 2.4, X = cx0 + ((i * .618) % 1) * (cx1 - cx0) + cos(a) * gap * k, Y = ct + ((i * .37 + .1) % 1) * ch + sin(a) * gap * k; if (X > cx0 && X < cx1 && Y > ct && Y < cb) neutron(g, X, Y, (small ? 1.7 : 3) * (1 - k * .3)); }
    return {...V, tip: ct + drop};
  };
  /* k 를 읽는 바늘 */
  const dial = (g, m, cx, cy, r, k, o = {}) => {
    const {small} = m, a = q => -PI / 2 + clamp((q - 1) / .004, -1, 1) * PI * .42, c = abs(k - 1) < 5e-5 ? KC : k > 1 ? HOT : C.blue; g.lineCap = 'butt'; for (const [p, q, col] of [[.996, .99985, '#a9c6ea'], [.99985, 1.00015, '#58b483'], [1.00015, 1.004, '#eeaa99']]) { g.beginPath(); g.arc(cx, cy, r, a(p), a(q)); g.strokeStyle = col; g.lineWidth = r * .24; g.setLineDash([]); g.stroke(); }
    const z = a(k); pen.line(g, [[cx, cy], [cx + cos(z) * r * .96, cy + sin(z) * r * .96]], C.ink, small ? 2.4 : 4); pen.dot(g, cx, cy, small ? 4 : 7, C.ink); pen.text(g, '1', cx, cy - r * 1.28, small ? 13 : 16, {halo: 0, w: 600, c: KC});
    pen.text(g, `k = ${num(k, 4)}`, cx, cy + (small ? 15 : 28), small ? 14 : 20, {halo: 0, w: 600, c}); if (o.say !== 0) pen.text(g, abs(k - 1) < 5e-5 ? '그대로 이어져요' : k > 1 ? '점점 늘어요' : '점점 줄어요', cx, cy + (small ? 32 : 54), small ? 13 : 16, {halo: 0, w: 600, c});
  };
  const rgeo = m => { const {small} = m, a = area(m), W = a.x1 - a.x0, vw = m.ui.feed ? W * (small ? .42 : .4) : W * (small ? .5 : .5); return {...a, W, H: a.y1 - a.y0, vw}; };
  const seen = s => ({k: M.mult(s.d, s.T)});
  /* 2-3. 제어봉과 발전소 */
  const plant = (g, w, h, m) => {
    const {small, fs, s} = m, G = rgeo(m), {x0, x1, y0, H, vw} = G, k = M.mult(s.d, s.T), P = M.power(k, 10), V = vessel(g, m, x0, y0, vw, H, {d: s.d, T: s.T, P}), t = still ? .5 : m.t, X = x0 + vw, rw = x1 - X, py = mix(V.top, V.ct, .52);
    /* 증기 발생기 → 터빈 → 발전기 */
    const gx = X + rw * (small ? .16 : .15), gw = small ? 30 : 62, gt = y0 + H * .1, gb = y0 + H * (small ? .53 : .56); pen.box(g, gx - gw / 2, gt, gw, gb - gt, gw / 2, '#7f8c99'); const wl = small ? 3 : 6; pen.box(g, gx - gw / 2 + wl, gt + wl, gw - wl * 2, gb - gt - wl * 2, gw / 2 - wl, '#dcebf7'); g.save(); g.beginPath(); g.roundRect(gx - gw / 2 + wl, gt + wl, gw - wl * 2, gb - gt - wl * 2, gw / 2 - wl); g.clip(); g.fillStyle = '#9ccbec'; g.fillRect(gx - gw, mix(gt, gb, .45), gw * 2, gb); for (let i = 0; i < 8; i++) { const q = (t * .6 + i * .29) % 1; pen.dot(g, gx + (((i * .618) % 1) - .5) * gw * .6, mix(gb, mix(gt, gb, .45), q), small ? 1.6 : 3.4, 'rgba(255,255,255,.9)'); } g.restore();
    for (const [c, wd] of [['#7f8c99', small ? 11 : 24], ['#ee9a83', small ? 7 : 16]]) pen.line(g, [[X - 6, py], [gx, py], [gx, gb - gw * .5]], c, wd); const sy = gt + (small ? 5 : 10), tx = X + rw * (small ? .52 : .5), ty = y0 + H * (small ? .2 : .2); pen.line(g, [[gx, sy], [gx + gw * .8, sy], [tx - (small ? 20 : 44), ty]], '#cfdbe6', small ? 5 : 10); for (let i = 0; i < 4; i++) { const q = (t * .9 + i / 4) % 1; pen.dot(g, mix(gx + gw * .8, tx - (small ? 20 : 44), q), mix(sy, ty, q), small ? 1.5 : 3, '#8ba3b8'); }
    const z = small ? .5 : 1; pen.area(g, [[tx - 44 * z, ty - 12 * z], [tx + 40 * z, ty - 34 * z], [tx + 40 * z, ty + 34 * z], [tx - 44 * z, ty + 12 * z]], '#8fa3b5'); for (let i = 0; i < 5; i++) { const xx = tx - 34 * z + i * 16 * z, hh = (13 + i * 5) * z, q = still ? 0 : sin(t * 12 + i) * 3 * z; pen.line(g, [[xx + q, ty - hh], [xx - q, ty + hh]], '#5a6b7b', 3 * z); }
    const ex = min(x1 - 34 * z, tx + 92 * z); pen.line(g, [[tx + 40 * z, ty], [ex - 24 * z, ty]], '#5a6b7b', 6 * z); pen.box(g, ex - 28 * z, ty - 24 * z, 56 * z, 48 * z, 6 * z, '#d79a3c'); pen.text(g, '전기', ex, ty, small ? 13 : 16, {halo: 0, w: 600, c: '#fff'});
    if (!small) { pen.text(g, '증기 발생기', gx, gb + 18, 14, {halo: 4}); pen.text(g, '터빈', tx, ty + 50, 14, {halo: 4}); }
    dial(g, m, X + rw * (small ? .58 : .62), y0 + H * (small ? .72 : .74), small ? 34 : 66, k);
    pen.chip(g, '제어봉', V.cx - V.vw / 2 - (small ? 2 : 6), y0 + H * .08, small ? 13 : 15, {al: small ? 'left' : 'right', c: GEN, W: w}); pen.chip(g, '연료', V.cx, V.cb + (small ? 2 : 6), small ? 13 : 15, {c: ENT, W: w});
  };

  /* 2-4. 늦게 나오는 중성자 */
  const late = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 6 : 16, lw = small ? W * .44 : W * .42, t = still ? 8 : m.t % 12, px = small ? 13 : 15, cols = 32, rows = 32, top = y0 + (small ? 32 : 62), s = min((lw - (small ? 12 : 36)) / cols, (H - (small ? 62 : 118)) / rows), sx = x0 + (lw - cols * s) / 2, LT = [137, 262, 388, 541, 676, 803, 918];
    card(g, x0, y0, lw, H); pen.text(g, '중성자 1,000개', x0 + lw / 2, y0 + (small ? 15 : 30), fs, {halo: 0, w: 600, c: FREE});
    for (let i = 0; i < 1000; i++) { const X = sx + (i % cols + .5) * s, Y = top + (floor(i / cols) + .5) * s, j = LT.indexOf(i); if (j < 0) pen.dot(g, X, Y, s * .34, t > .4 ? '#8d9bab' : '#e3e8ee'); else { const on = t > 1.4 + j * 1.25; if (on) { glow(g, X, Y, s * 2.4, '255,150,40', .8); pen.dot(g, X, Y, s * .8, EN); } else pen.dot(g, X, Y, s * .34, '#f6d5b8'); } }
    pen.text(g, '곧바로 약 993개', x0 + lw / 2, y1 - (small ? 23 : 42), px, {halo: 0, c: C.soft}); pen.text(g, small ? '늦게 6~7개' : '몇 초에서 1분쯤 늦게 6~7개', x0 + lw / 2, y1 - (small ? 8 : 20), px, {halo: 0, w: 600, c: ENT});
    const X0 = x0 + lw + gap, cw = x1 - X0, l = small ? 28 : 46, bx = X0 + l, bw = cw - l - (small ? 10 : 26), by = y1 - (small ? 32 : 52), up = by - y0 - (small ? 34 : 66), X = q => bx + bw * q / 10, Y = v => by - up * (min(v, 8.6) - 0) / 8.6; card(g, X0, y0, cw, H);
    pen.text(g, small ? 'k가 1.001이면' : 'k가 1.001이 되면 출력은', X0 + cw / 2, y0 + (small ? 15 : 30), fs, {halo: 0, w: 600}); for (const v of [1, 2, 4, 8]) { pen.line(g, [[bx, Y(v)], [bx + bw, Y(v)]], '#e6ebf0', 1.3); pen.text(g, `${v}배`, bx - 4, Y(v), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[bx, by], [bx + bw, by]], '#8b97a2', 1.7); for (const v of [0, 5, 10]) pen.text(g, `${v}초`, X(v) + (v > 9 ? (small ? 8 : 14) : 0), by + (small ? 13 : 18), small ? 13 : 14, {al: v > 9 ? 'right' : 'center', halo: 0, c: C.soft});
    const u = still ? 10 : clamp((t - .6) * 1.15, 0, 10), A = [], B = [[X(0), Y(1)]]; for (let q = 0; q <= u; q += .1) { const v = M.prompt(1.001, q); if (v < 8.7) A.push([X(q), Y(v)]); B.push([X(q), Y(M.power(1.001, round(q * 10) / 10))]); }
    if (A.length > 1) pen.line(g, A, HOT, small ? 2.4 : 4, [8, 6]); if (B.length > 1) pen.line(g, B, KC, small ? 3 : 5); if (u > 2.2) pen.chip(g, small ? '늦은 몫이 없다면' : '늦은 중성자가 없다면', X(2.2) + (small ? 4 : 12), Y(7.3), px, {al: 'left', c: HOT, W: w}); if (u > 6) pen.chip(g, '실제로는 천천히', X(6), Y(1.5) - (small ? 15 : 28), px, {c: KC, W: w});
    if (small) return; pen.text(g, '중성자 한 세대를 0.001초로 셈했어요', X0 + cw / 2, y1 - 14, 13, {halo: 0, c: C.soft});
  };

  /* 2-5. 저절로 되돌아오는 원자로 */
  const FEED = M.feedback(30);
  const feed = (g, w, h, m) => {
    const {small, fs} = m, G = rgeo(m), {x0, x1, y0, y1, H, vw} = G, T = 13, u = still ? 60 : clamp(((m.t % T) - .5) / 9, 0, 1) * 60, q = FEED[min(FEED.length - 1, round(u / .05))], px = small ? 13 : 15; vessel(g, m, x0, y0, vw, H, {d: u < 5 ? 50 : 30, T: q[2] + (q[2] - 310) * 2, P: 1 + (q[1] - 1) * 4});
    if (u > 5 && u < 20) pen.chip(g, '제어봉을 조금 뽑으면', x0 + vw / 2, y0 + H * .1, px, {c: GEN, W: w});
    const X0 = x0 + vw + (small ? 4 : 10), cw = x1 - X0, gap = small ? 5 : 12, rh = (H - gap * 2) / 3, rows = [['출력', 1, .95, 1.25, EN, v => `${num(v * 100)}%`, ENT], ['물의 온도', 2, 308, 318, HOT, v => `${num(v)} °C`, HOT], ['증배율 k', 3, .9998, 1.0008, KC, v => num(v, 4), KC]];
    rows.forEach(([n, j, lo, hi, c, f, ct], i) => { const y = y0 + (rh + gap) * i, bx = X0 + (small ? 8 : 16), bw = cw - (small ? 16 : 32), yb = y + rh - (small ? 7 : 14), up = rh - (small ? 34 : 56), Y = v => yb - up * clamp((v - lo) / (hi - lo), 0, 1), X = s => bx + bw * s / 60; card(g, X0, y, cw, rh); pen.text(g, n, bx, y + (small ? 14 : 22), px, {al: 'left', halo: 0, w: 600}); pen.text(g, f(q[j]), bx + bw, y + (small ? 14 : 22), fs, {al: 'right', halo: 0, w: 600, c: ct}); const base = [1, 310, 1][i]; pen.line(g, [[bx, Y(base)], [bx + bw, Y(base)]], '#c2ccd5', 1.3, [5, 5]); const P = []; for (let s = 0; s <= u; s += .25) P.push([X(s), Y(FEED[round(s / .05)][j])]); if (P.length > 1) pen.line(g, P, c, small ? 2.4 : 4); pen.dot(g, X(u), Y(q[j]), small ? 3.6 : 6, c); });
  };

  /* 2-6. 멈춘 뒤에 남는 열 */
  const AFTER = [['멈춘 직후', 1], ['1시간 뒤', 3600], ['하루 뒤', 86400], ['1주일 뒤', 604800]];
  const remain = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 5 : 12, cw = (W - gap * 3) / 4, px = small ? 13 : 16, t = still ? 9 : m.t; AFTER.forEach(([n, s], i) => {
      const x = x0 + (cw + gap) * i, cx = x + cw / 2, q = M.decay(s), L = round(M.litres(s)), on = t > i * .9; card(g, x, y0, cw, H); g.save(); g.globalAlpha *= on ? 1 : .25;
      pen.text(g, n, cx, y0 + (small ? 14 : 26), px, {halo: 0, w: 600}); pen.text(g, `약 ${trim(q * 100, 1)}%`, cx, y0 + (small ? 33 : 58), small ? 16 : 26, {halo: 0, w: 600, c: HOT}); pen.text(g, `${num(q * M.FULL)} MW`, cx, y0 + (small ? 50 : 86), px, {halo: 0, c: C.soft});
      /* 1초마다 끓어 없어지는 물. 병 하나가 1 L */
      const top = y0 + (small ? 62 : 108), bot = y1 - (small ? 26 : 52), col = small ? 8 : 9, z = min((cw - (small ? 10 : 26)) / col, (bot - top) / (76 / col + 1.4)); for (let j = 0; j < L; j++) { const X = cx + (j % col - (min(L, col) - 1) / 2) * z, Y = bot - (floor(j / col) + .5) * z, bob = still ? 0 : sin(t * 6 + j) * .4; pen.box(g, X - z * .27, Y - z * .26 + bob, z * .54, z * .66, z * .14, '#5fa8e0'); pen.box(g, X - z * .12, Y - z * .44 + bob, z * .24, z * .2, 1, '#2f6fb4'); }
      for (let j = 0; j < 3; j++) { const k = (t * .5 + j / 3) % 1, yy = bot - ceil(L / col) * z - k * (small ? 14 : 30); pen.dot(g, cx + (j - 1) * z * 1.6 + sin(t * 2 + j) * 3, yy, z * (.3 + k * .4), `rgba(150,170,190,${.45 * (1 - k)})`); }
      pen.text(g, small ? `1초에 ${L} L` : `1초마다 물 ${L} L`, cx, y1 - (small ? 12 : 26), small ? 13 : 16, {halo: 0, w: 600, c: C.blue}); g.restore();
    });
  };

  /* 2-7. 바꿔 보기: 원자로와 10초 동안의 출력 */
  const run = (g, w, h, m) => {
    const {small, fs, s, ui} = m, G = rgeo(m), {x0, x1, y0, y1, H, vw} = G, k = M.mult(s.d, s.T), T = 5, u = still ? 10 : min(10, (m.t % (T + 2.5)) / T * 10), P = M.power(k, round(u * 10) / 10); vessel(g, m, x0, y0, vw, H, {d: s.d, T: s.T, P});
    const X0 = x0 + vw + (small ? 4 : 10), cw = x1 - X0, l = small ? 42 : 56, bx = X0 + l, bw = cw - l - (small ? 10 : 24), dh = small ? 0 : H * .4, top = y0 + dh, by = y1 - (small ? 26 : 40), Q = M.power(k, 10), hi = Q > 4 ? Q * 1.06 : Q > 1.9 ? 4.2 : 2.1, up = by - top - (small ? 54 : 48), Y = v => by - up * min(v, hi) / hi, X = q => bx + bw * q / 10;
    if (!small) { card(g, X0, y0, cw, dh - 12); dial(g, m, X0 + cw / 2, y0 + (dh - 12) * .62, min(62, (dh - 12) * .36), k, {say: 0}); }
    card(g, X0, top, cw, y1 - top); pen.text(g, small ? `k = ${num(k, 4)}` : '10초 동안의 출력', X0 + cw / 2, top + (small ? 14 : 22), small ? 14 : 16, {halo: 0, w: 600, c: small ? (abs(k - 1) < 5e-5 ? KC : k > 1 ? HOT : C.blue) : C.ink}); if (small) pen.text(g, '10초 동안의 출력', X0 + cw / 2, top + 32, 13, {halo: 0, c: C.soft});
    for (const v of hi > 4.3 ? [1, round(hi * .9)] : hi > 2.2 ? [1, 2, 4] : [0, 1, 2]) { pen.line(g, [[bx, Y(v)], [bx + bw, Y(v)]], v === 1 ? '#9fb0bf' : '#e6ebf0', v === 1 ? 1.6 : 1.3, v === 1 ? [6, 4] : null); pen.text(g, `${v * 100}%`, bx - 4, Y(v), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); }
    const L = [[X(0), Y(1)]]; for (let q = 0; q <= u + 1e-9; q += .1) L.push([X(q), Y(M.power(k, round(q * 10) / 10))]); if (L.length > 1) pen.line(g, L, EN, small ? 3 : 5); pen.dot(g, X(u), Y(P), small ? 4.4 : 7, EN); for (const v of [0, 5, 10]) pen.text(g, `${v}초`, X(v) + (v > 9 ? (small ? 8 : 14) : 0), by + (small ? 12 : 18), small ? 13 : 14, {al: v > 9 ? 'right' : 'center', halo: 0, c: C.soft});
    for (const q of P2.knobs(m)) pen.knob(g, q.x, q.y, GEN, 'y', m.hot || m.hold, small_(m));
  };

  /* 문제 그림 */
  const quiz200 = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, base = y1 - (small ? 40 : 76), up = base - y0 - (small ? 34 : 64), bw = small ? 62 : 120, a = x0 + W * .3, b = x0 + W * .72; pen.box(g, x0 + W * .1, base, W * .8, small ? 4 : 7, 3, '#b7c1cb');
    pen.box(g, a - bw / 2, base - up, bw, up, 6, EN); glow(g, a, base - up / 2, bw * .9, '255,214,120', .6); pen.text(g, '3000 MW', a, base - up - (small ? 14 : 24), fs + (small ? 1 : 5), {halo: 0, w: 600, c: ENT}); pen.text(g, '돌아가는 원자로', a, base + (small ? 18 : 32), small ? 13 : 17, {halo: 0, w: 600});
    if (open) { pen.box(g, b - bw / 2, base - up * .065, bw, up * .065, 3, HOT); pen.text(g, '195 MW', b, base - up * .065 - (small ? 14 : 24), fs + (small ? 1 : 5), {halo: 0, w: 600, c: HOT}); } else pen.text(g, '?', b, base - up * .3, small ? 44 : 84, {halo: 0, w: 600, c: '#a7b1bb'}); pen.text(g, '멈춘 직후', b, base + (small ? 18 : 32), small ? 13 : 17, {halo: 0, w: 600});
  };
  const coast = (g, w, h, m, open) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, gap = small ? 5 : 14, cw = (W - gap * 2) / 3, px = small ? 13 : 16, t = still ? 1 : m.t, z = small ? .46 : 1; ['지진: 제어봉이 내려가요', '해일: 전기가 끊겨요', open ? '식히지 못해 연료가 녹아요' : '그 뒤에는?'].forEach((n, i) => {
      const x = x0 + (cw + gap) * i, cx = x + cw / 2, ih = H - (small ? 40 : 74), cy = y0 + ih * .56; card(g, x, y0, cw, H); g.save(); g.beginPath(); g.roundRect(x, y0, cw, ih + 6, 12); g.clip(); pen.fade(g, x, y0, cw, ih + 6, '#e8f0f8', '#fbfcfe');
      if (i !== 1) {
        const bw = min(cw * .72, ih * .7), bh = bw * 1.22, by = y0 + ih * .5 - bh * .44, q = i ? 0 : still ? 0 : sin(t * 34) * 2.4 * z; pen.box(g, cx - bw / 2 + q, by, bw, bh, 4, '#cdd6de'); pen.box(g, cx - bw * .3 + q, by + bh * .16, bw * .6, bh * .72, bw * .2, '#7f8c99'); pen.box(g, cx - bw * .25 + q, by + bh * .2, bw * .5, bh * .64, bw * .16, i && open ? '#f3f6f8' : '#a9d2f0'); if (i && open) { g.fillStyle = '#a9d2f0'; g.fillRect(cx - bw * .22, by + bh * .72, bw * .44, bh * .08); }
        for (let j = 0; j < 4; j++) { const X = cx - bw * .18 + j * bw * .12 + q; pen.box(g, X - bw * .035, by + bh * .46, bw * .07, bh * .3, 1, i && open ? '#ff8a3c' : '#e7a867'); if (j < 3) pen.box(g, X + bw * .045, by + bh * .4, bw * .03, bh * .36, 1, GEN); } if (i && open) { glow(g, cx, by + bh * .62, bw * .5, '255,110,40', .65); for (let j = 0; j < 7; j++) { const k = (t * .3 + j / 7) % 1; pen.dot(g, cx + sin(j * 2.2 + t) * bw * .2, by + bh * (.4 - k * .5), bw * (.05 + k * .08), `rgba(150,165,180,${.6 * (1 - k)})`); } }
        if (!i) pen.chip(g, '연쇄 반응은 멈춤', cx, by + bh + (small ? 4 : 10), small ? 13 : 15, {c: KC, W: w}); else if (!open) pen.text(g, '?', cx, by + bh * .5, bw * .5, {w: 600, c: C.soft});
      } else {
        const sea = y0 + ih * .78; pen.box(g, x + cw * .56, sea - ih * .1, cw * .5, ih * .4, 0, '#c9b991'); pen.box(g, x + cw * .53, sea - ih * .3, cw * .05, ih * .5, 2, '#8d99a5'); const P = [[x, y0 + ih + 8]]; for (let j = 0; j <= 20; j++) { const u = j / 20; P.push([x + cw * .72 * u, sea - ih * (.12 + .34 * sin(min(1, u * 1.15) * PI) ** 2) + sin(u * 9 - t * 2) * 3 * z]); } P.push([x + cw * .72, y0 + ih + 8]); pen.area(g, P, 'rgba(58,124,190,.88)'); pen.line(g, P.slice(1, -1), '#e6f2fb', small ? 2 : 4);
        pen.box(g, x + cw * .74, sea - ih * .24, cw * .2, ih * .14, 3, '#7a8692'); pen.box(g, x + cw * .78, sea - ih * .32, cw * .03, ih * .09, 1, '#5a6673'); const X = x + cw * .84, Y = sea - ih * .5; pen.area(g, [[X + 4 * z, Y - 20 * z], [X - 12 * z, Y + 4 * z], [X - 1 * z, Y + 4 * z], [X - 5 * z, Y + 22 * z], [X + 13 * z, Y - 5 * z], [X + 2 * z, Y - 5 * z]], '#b3bcc5'); pen.line(g, [[X - 16 * z, Y - 18 * z], [X + 17 * z, Y + 20 * z]], C.red, 4.5 * z);
      }
      g.restore(); const two = small ? n.split(': ') : [n]; if (small) { const c = n.includes(':') ? two : n.length > 8 ? ['식히지 못해', '연료가 녹아요'] : [n]; c.forEach((q, j) => pen.text(g, q, cx, y1 - 27 + j * 17 + (c.length < 2 ? 8 : 0), 13, {halo: 0, w: j || c.length < 2 ? 500 : 600})); } else pen.text(g, n, cx, y1 - 32, cw < 200 ? 14 : px, {halo: 0, w: 600});
    });
  };
  const pool = (g, w, h, m) => {
    const {small, fs} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, t = still ? 1 : m.t, top = y0 + H * .3; pen.box(g, x0, y0, W, H, 12, '#dfe5eb'); g.save(); g.beginPath(); g.roundRect(x0, y0, W, H, 12); g.clip(); for (let i = 0; i < 9; i++) pen.box(g, x0 + W * i / 9 + 2, y0 + 6, W / 9 - 4, H * .16, 3, '#eef2f6'); pen.box(g, x0, top - (small ? 8 : 16), W, small ? 8 : 16, 0, '#b4bec8');
    pen.fade(g, x0 + (small ? 8 : 20), top, W - (small ? 16 : 40), H, '#7cc4ee', '#1c5fa8'); const n = small ? 9 : 12, fw = (W - (small ? 40 : 110)) / n; for (let i = 0; i < n; i++) { const X = x0 + (small ? 20 : 55) + fw * (i + .5), a = .85 - i * .055, bh = H * .3, Y = y1 - (small ? 14 : 26) - bh; glow(g, X, Y + bh * .3, fw * 1.25, '120,215,255', a * .7); pen.box(g, X - fw * .32, Y, fw * .64, bh, 2, '#24384f'); for (let j = 0; j < 3; j++) pen.box(g, X - fw * .26 + j * fw * .19, Y + 3, fw * .12, bh - 6, 1, `rgba(150,225,255,${.35 + a * .6})`); }
    for (let i = 0; i < 4; i++) pen.line(g, Array.from({length: 30}, (_, j) => [x0 + (small ? 8 : 20) + (W - (small ? 16 : 40)) * j / 29, top + 3 + i * (small ? 9 : 18) + sin(j * .8 + t * 1.6 + i * 2) * (small ? 1 : 2)]), `rgba(255,255,255,${.6 - i * .13})`, small ? 1.2 : 2);
    /* 연료를 옮기는 기중기 */
    const cx = x0 + W * (.5 + (still ? .1 : .22 * sin(t * .3))); pen.box(g, x0, y0 + H * .1, W, small ? 5 : 10, 0, '#e0a63a'); pen.box(g, cx - (small ? 12 : 24), y0 + H * .07, small ? 24 : 48, small ? 11 : 22, 3, '#b97f1f'); pen.line(g, [[cx, y0 + H * .12], [cx, top + H * .1]], '#5a6673', small ? 1.6 : 3); pen.box(g, cx - fw * .3, top + H * .1, fw * .6, H * .22, 2, '#24384f'); g.restore();
    pen.chip(g, '쓰고 난 연료를 물속에서 식혀요', x0 + W * .22, y0 + H * (small ? .23 : .2), small ? 13 : 16, {c: '#1c5fa8', W: w});
  };

  const P2 = {
    k: '원자로', nick: '원자로를 붙잡는 법', s: {d: 50, T: 310}, b: {d: 50, T: 310}, act: 'd', cols: '1.05fr 1fr 1fr 1.05fr',
    n: {
      d: {i: 1, at: [0, 0], n: '제어봉을 넣은 깊이', u: '%', min: 0, max: 100, step: 10, x0: 0, c: GEN, tag: () => ''},
      T: {i: 1, at: [0, 1], n: '물의 온도', u: '°C', min: 290, max: 330, step: 5, x0: 290, c: HOT, tag: () => ''},
      D: {at: [1, 1], n: '물의 밀도', u: 'g/cm³', d: 2, c: WAT, f: s => M.density(s.T), lo: () => .6, hi: () => .8, tag: () => '', e: () => '155기압일 때'},
      k: {at: [2, .5], n: '증배율 k', d: 4, c: KC, f: s => M.mult(s.d, s.T), lo: () => .996, hi: () => 1.004, tag: () => '', under: (g, x, y, w) => pen.line(g, [[4, y(1)], [w - 4, y(1)]], '#b9cfc3', 1.5, [4, 4]), e: s => (q => (abs(q - 1) < 5e-5 ? '꼭 1이라 그대로' : q > 1 ? '1보다 커요' : '1보다 작아요'))(M.mult(s.d, s.T))},
      P: {at: [3, .5], n: '10초 뒤의 출력', c: EN, t: ENT, f: s => M.power(M.mult(s.d, s.T), 10) * 100, fmt: v => PCT(v), tag: () => '', lo: () => 0, e: () => '지금을 100%로 봐요'},
    },
    l: [['d', 'k', '깊을수록 많이 삼켜요'], ['T', 'D', '뜨거우면 성겨져요'], ['D', 'k', '성기면 덜 느려져요'], ['k', 'P', '10초 동안']],
    steps: [
      {
        k: '예상', h: '우라늄 핵에 더 잘 붙는 것은<br>어느 쪽일까요?', p: '핵분열에서 갓 나온 중성자는 1초에 약 2만 km를 날아가요. 물속에서 식은 중성자는 1초에 약 2 km예요.',
        s: {d: 50, T: 310}, show: [], lit: [], fix: 1, ui: {lane: 1}, ask: ['빠른 중성자', '느린 중성자', '똑같다'],
        a: {h: '느린 중성자가<br>수백 배 잘 붙어요', show: [], ui: {lane: 2}, p: ['세게 부딪쳐야 갈라질 것 같지요. 우라늄 235는 중성자를 삼키기만 해도 갈라져요. 빠르면 그냥 지나쳐요.', '맞아요. 천천히 지나갈수록 핵에 붙잡히기 쉬워요. 우라늄 235는 삼키기만 해도 갈라져요.', '빠르기에 따라 크게 달라요. 빠른 중성자는 거의 다 지나쳐요.']},
        go: '어떻게 늦출까요?',
      },
      {
        k: '감속재', h: '물에 열여덟 번쯤 부딪히면<br>느린 중성자가 돼요', p: '물속 수소 원자핵은 중성자와 무게가 거의 같아서 부딪칠 때마다 에너지를 많이 가져가요. 무거운 핵에 부딪치면 빠르기가 거의 줄지 않아요. 이렇게 늦춰 주는 물질이 <b>감속재</b>예요.',
        s: {d: 50, T: 310}, show: ['D'], lit: ['D'], fix: 1, ui: {slow: 1},
      },
      {
        k: '제어봉', h: '제어봉을 더 넣어<br>반응을 줄여 보세요', p: '제어봉은 중성자를 삼키는 막대예요. 막대를 아래로 끌어 80% 넘게 넣어 보세요. 물은 열을 받아 증기를 만들고, 증기가 터빈을 돌려요.',
        s: {d: 50, T: 310}, show: ['k'], lit: ['d', 'k'], fix: ['T'], ui: {plant: 1}, need: ({s}) => s.d >= 80,
        a: {h: '중성자를 삼킨 만큼<br>k가 1보다 작아져요', show: ['k'], ui: {plant: 1}, p: 'k가 1보다 작으면 출력이 줄고, 1이면 그대로예요. 여기서 움직인 것은 조절용이에요. 위급하면 정지용 제어봉까지 모두 떨어져 연쇄 반응을 곧 멈춰요. 제어봉의 효과는 모형 값이에요.'},
      },
      {
        k: '지발', h: '늦게 나오는 중성자 몇 개가<br>조절할 시간을 벌어 줘요', p: '중성자 1,000개 가운데 6~7개는 분열 조각이 잠시 뒤에 내놓아요. <b>지발 중성자</b>예요. 이것까지 더해야 k가 1이 되게 맞춰 두면 출력이 천천히 변해요.',
        s: {d: 50, T: 310}, show: ['k', 'P'], lit: ['k', 'P'], fix: 1, ui: {late: 1},
      },
      {
        k: '되돌림', h: '너무 뜨거워지면<br>반응이 저절로 줄어요', p: '출력이 오르면 물이 뜨거워져 성겨지고, 중성자가 덜 느려져 k가 1로 돌아와요. 물이 새어 없어져도 연쇄 반응은 꺼져요. 물로 감속하는 원자로의 안전한 성질이에요.',
        s: {d: 30, T: 315}, b: {d: 50, T: 310}, lit: ['T', 'D', 'k', 'P'], act: 'T', fix: 1, ui: {feed: 1},
      },
      {
        k: '남는 열', h: '연쇄 반응을 멈춰도<br>열은 계속 나와요', p: '분열 조각이 방사선을 내며 만드는 <b>붕괴열</b>이에요. 큰 원자로(열출력 3000 MW)라면 하루 뒤에도 1초마다 물 5 L를 끓여 없앨 만큼이에요. 그래서 멈춘 뒤에도 꼭 식혀야 해요.',
        s: {d: 100, T: 310}, show: [], lit: [], fix: 1, ui: {remain: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const k = M.mult(s.d, s.T); return abs(k - 1) < 5e-5 ? '꼭 맞았어요<br>출력이 그대로예요' : `10초 뒤에는<br>출력이 ${PCT(M.power(k, 10) * 100)}가 돼요`; }, p: '제어봉을 위아래로 끌고 물의 온도도 바꿔 보세요. 여기서는 온도를 붙들어 두어 저절로 되돌아오지 않아요. 제어봉과 물의 효과는 모형 값이에요.',
        s: {d: 40, T: 310}, b: {d: 50, T: 310}, ui: {run: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '물이 320 °C로 뜨거워졌어요<br>출력을 그대로 지켜 보세요', p: '물이 성겨져 k가 1보다 작아졌어요. 제어봉의 깊이를 맞춰 k를 1로 돌려놓으세요.',
            s: {d: 50, T: 320}, b: {d: 50, T: 320}, show: ['D'], fix: ['T'], ui: {run: 1}, btn: '이 깊이요', ok: ({s}) => abs(M.mult(s.d, s.T) - 1) < 5e-5,
            yes: '맞았어요.<br>20%만 넣으면 돼요', yp: '물이 덜 늦춰 준 만큼 제어봉이 덜 삼키게 했어요. 실제 원자로도 k가 1에서 거의 벗어나지 않게 조금씩 맞춰요.',
            no: ({s}) => (M.mult(s.d, s.T) < 1 ? '아직 k가 1보다 작아 출력이 줄어요. 제어봉을 더 빼 보세요.' : 'k가 1보다 커서 출력이 늘어요. 제어봉을 조금 더 넣어 보세요.'),
          },
          {
            h: '열출력 3000 MW 원자로를<br>멈춘 직후 열은 얼마나 나올까요?', p: '오래 돌린 원자로는 멈춘 직후에도 처음의 약 6.5%만큼 열이 나와요.',
            s: {d: 100, T: 310}, b: {d: 100, T: 310}, show: [], lit: [], keep: 1, fix: 1, ui: {q200: 1}, after: {q200: 2}, ask: ['0 MW', '약 20 MW', '약 200 MW'], ok: 2,
            yes: '맞았어요.<br>약 200 MW예요', yp: '3000 × 0.065 = 195 MW예요. 작은 발전소 하나쯤의 열이라 펌프로 물을 계속 돌려 식혀야 해요.',
            why: ['연쇄 반응은 멈춰도 분열 조각이 방사선을 내며 열을 만들어요.', '0.65%로 셈한 값이에요. 6.5%는 0.065를 곱해요.', ''],
          },
          {
            h: '연쇄 반응은 곧 멈췄는데<br>왜 사고가 났을까요?', p: '2011년 후쿠시마에서는 지진이 나자 돌아가던 원자로에 제어봉이 저절로 들어갔어요. 그 뒤 지진 해일이 덮쳐 펌프를 돌릴 전기가 끊겼어요.',
            s: {d: 100, T: 310}, b: {d: 100, T: 310}, show: [], lit: [], keep: 1, fix: 1, ui: {coast: 1}, after: {coast: 2}, ask: ['연쇄 반응이 다시 커져서', '남은 열을 식히지 못해서', '핵폭탄처럼 터져서'], ok: 1,
            yes: '맞았어요.<br>붕괴열을 식히지 못했어요', yp: '연료가 녹고, 뜨거운 연료 피복과 증기가 만나 생긴 수소가 폭발해 방사성 물질이 새어 나왔어요. 그 뒤로 전기 없이도 식히는 장치를 더하고 있어요.',
            why: ['제어봉이 들어가 k는 1보다 훨씬 작았어요. 멈춘 뒤에도 남는 것이 있었지요?', '', '원자로의 연료는 우라늄 235가 적어 핵폭탄처럼 터지지 않아요. 터진 것은 모여 있던 수소였어요.'],
          },
          {
            h: '원자력 발전에 대한 말 가운데<br>틀린 것은?', p: '좋은 점과 어려운 점을 함께 살펴봐요. 그림은 쓰고 난 연료를 담아 둔 물이에요.',
            s: {d: 100, T: 310}, b: {d: 100, T: 310}, show: [], lit: [], keep: 1, fix: 1, ui: {pool: 1}, ask: ['발전할 때 이산화 탄소를 거의 내지 않는다', '쓰고 난 연료는 오래 지켜야 한다', '원자로를 끄면 연료는 바로 안전하다'], ok: 2,
            yes: '맞았어요.<br>끈 뒤가 더 길어요', yp: '쓰고 난 연료는 여러 해를 물속에서 식히고, 그 뒤로도 아주 오래 떼어 놓아야 해요. 적은 연료로 많은 전기를 얻지만 그만큼 오래 책임져야 해요.',
            why: ['맞는 말이에요. 태우는 것이 아니라서 발전하는 동안에는 거의 나오지 않아요.', '맞는 말이에요. 방사선을 내는 물질이 오래 남아요.', ''],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) { if (!m.ui.plant && !m.ui.run) return []; const G = rgeo(m), V = vgeo(G.x0, G.y0, G.vw, G.H), gap = (V.cx1 - V.cx0) / 5; return [{id: 'd', x: V.cx0 + gap * 4, y: V.ct + m.s.d / 100 * (V.cb - V.ct) * .97, r: 34}]; },
    pull(m, id, x, y) { const G = rgeo(m), V = vgeo(G.x0, G.y0, G.vw, G.H), v = clamp(round((y - V.ct) / (V.cb - V.ct) / .97 * 10) * 10, 0, 100); if (v !== m.s.d) { m.set({d: v}, 'd'); m.t = 0; } },
    draw(g, w, h, m) {
      const {ui} = m;
      room(g, w, h, m);
      if (ui.lane) return lanes(g, w, h, m, ui.lane > 1);
      if (ui.slow) return slow(g, w, h, m);
      if (ui.late) return late(g, w, h, m);
      if (ui.feed) return feed(g, w, h, m);
      if (ui.remain) return remain(g, w, h, m);
      if (ui.q200) return quiz200(g, w, h, m, ui.q200 > 1);
      if (ui.coast) return coast(g, w, h, m, ui.coast > 1);
      if (ui.pool) return pool(g, w, h, m);
      if (ui.plant) { plant(g, w, h, m); for (const q of P2.knobs(m)) pen.knob(g, q.x, q.y, GEN, 'y', m.hot || m.hold, small_(m)); return; }
      run(g, w, h, m);
    },
  };
  Flow.add('G4-14', {parts: [P1, P2]});
})();
