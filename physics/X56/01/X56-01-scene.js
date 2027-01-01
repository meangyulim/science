/* X56-01 아인슈타인 계수와 레이저: ① 세 가지 길(원자 100개와 빛이 든 상자. 올려 보내기, 저절로, 끌어내리기가 비기는 빛의 세기, 플랑크 식, 진동수에 따른 갈림길) ② 거꾸로 채우기(두 칸은 반반까지, 세 칸, 네 칸, 거울 사이의 문턱, 문턱 너머).
   두 칸의 축퇴도는 같다고 본다. 수는 원자 100개가 평균 수명(1/A) 동안 오르내린 수. 원자가 모두 위에 있으면 한 번 왕복에 50% 늘어난다고 연습용으로 정했다. 계산은 X56-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.X56_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp, log, log10, hypot} = Math, TAU = PI * 2;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(110,60,50,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const split = (m, k, R = room(m)) => { const gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const stack = (m, k, R = room(m)) => { const gap = m.small ? 6 : 14, a = R.h * k; return [{...R, h: a}, {x: R.x, y: R.y + a + gap, w: R.w, h: R.h - a - gap}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al, bg: o.bg});
  const word = (g, m, t, x, y, c = C.soft, o = {}) => pen.text(g, t, x, y, m.small ? o.ps || 13 : o.px || 15, {al: o.al, c, halo: o.halo ?? 0, w: o.w ?? 600, hc: o.hc});
  const poly = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
  const rnd = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7) * 43758.5453; return v - floor(v); };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f5efe9', '#fdfbf8');
  const hex = (c, a) => { const v = parseInt(c.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const clock = (m, K) => (still ? null : key(m.t, K));
  const flock = (m, n, p, nm = 'q') => { const e = m.mem; if (!e[nm] || e[nm].length !== n) { const o = Array.from({length: n}, (_, i) => i).sort((a, b) => rnd(a, 3) - rnd(b, 3)), k = round(n * p), q = Array.from({length: n}, () => ({s: 0})); o.slice(0, k).forEach(i => { q[i].s = 1; }); q.forEach((z, i) => { z.a = z.s; z.f = rnd(i, 5); z.e = .1 + 1.7 * rnd(i, 9); }); e[nm] = q; } return e[nm]; };
  const live = (m, q, p, rate = 5) => {
    const e = clamp(m.t - (q.t ?? m.t), 0, .05), n = q.length, want = round(n * p); q.t = m.t; q.dt = e; const up = [], dn = []; q.forEach((z, i) => (z.s ? up : dn).push(i)); const pick = L => L.splice(floor(Math.random() * L.length), 1)[0], go = (i, s) => { if (i == null) return; q[i].s = s; q[i].at = m.t; };
    if (still) { while (up.length < want) { const i = pick(dn); go(i, 1); up.push(i); } while (up.length > want) { const i = pick(up); go(i, 0); dn.push(i); } q.forEach(z => { z.a = z.s; }); return q; }
    q.c = (q.c || 0) + e * max(rate * min(1, 4 * p * (1 - p)), abs(want - up.length) * 7 + (want !== up.length ? 3 : 0)); while (q.c >= 1) { q.c--; if (up.length < want) go(pick(dn), 1); else if (up.length > want) go(pick(up), 0); else if (want && want < n) { go(pick(dn), 1); go(pick(up), 0); } } const f = 1 - exp(-e * 9); q.forEach(z => { z.a += (z.s - z.a) * f; }); return q;
  };
  const axes = (g, m, Q, o) => {
    const {small} = m, px = small ? 13 : 15, pl = o.pl ?? (small ? 34 : 62), pt = small ? 28 : 54, pb = small ? 34 : 58, x0 = Q.x + pl, y0 = Q.y + Q.h - pb, x1 = Q.x + Q.w - (o.pr ?? (small ? 10 : 26)), y1 = Q.y + pt, X = v => x0 + (x1 - x0) * (v - o.x[0]) / (o.x[1] - o.x[0]), Y = v => y0 - (y0 - y1) * (v - o.y[0]) / (o.y[1] - o.y[0]); card(g, Q.x, Q.y, Q.w, Q.h); for (const v of o.ys || []) { if (v) pen.line(g, [[x0, Y(v)], [x1, Y(v)]], '#edf0f2', 1.4); pen.text(g, o.yf ? o.yf(v) : `${v}`, x0 - (small ? 5 : 10), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[x0, y1 - (small ? 4 : 10)], [x0, y0], [x1 + 4, y0]], AX, 1.7); for (const v of o.xs || []) { pen.line(g, [[X(v), y0 - 3], [X(v), y0 + 3]], AX, 1.5); pen.text(g, o.xf ? o.xf(v) : `${v}`, X(v), y0 + (small ? 10 : 16), px, {halo: 0, c: C.soft}); } word(g, m, o.yn, Q.x + (small ? 8 : 18), Q.y + (small ? 13 : 25), o.yc, {al: 'left'}); word(g, m, o.xn, x1 + 4, Q.y + Q.h - (small ? 10 : 18), o.xc, {al: 'right'}); return {X, Y, x0, x1, y0, y1};
  };
  const mark = (g, m, x, y, c) => { pen.dot(g, x, y, m.small ? 5.8 : 9.5, '#fff'); pen.dot(g, x, y, m.small ? 4.4 : 7.4, c); };
  const curve = (g, m, K, f, a, b, c, o = {}) => pen.line(g, poly(v => [K.X(v), K.Y(f(v))], a, b, 90), c, o.w || (m.small ? 2.6 : 4.2), o.dash);
  const UP = C.plum, DN = '#5f7d9c', AC = C.blue, SC = C.orange, ST = C.orangeT, BC = C.green, TC = C.red, FC = '#8a6134', LC = '#5b6975', AX = '#8b97a2';
  const E0 = M.eV(125), col = f => light.css(light.rgb(clamp(M.eV(f), 1.6, 4.6)));
  const n100 = v => (v >= 99.5 ? num(v) : v >= 9.5 ? num(v) : v >= .05 ? num(v, 1) : '0');
  /* 원자들을 한꺼번에 칠한다. L = [[x, y], …] */
  const balls = (g, L, r, c) => {
    if (!L.length) return;
    g.beginPath(); for (const [x, y] of L) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fillStyle = c; g.fill();
    g.beginPath(); for (const [x, y] of L) { g.moveTo(x - r * .04, y - r * .34); g.arc(x - r * .3, y - r * .34, r * .26, 0, 7); } g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
  };
  /* 오르내리는 길. 폭과 지나가는 원자의 수가 v(원자 100개가 평균 수명 동안 지나간 수)에 비례한다 */
  const lane = (g, m, id, x, ya, yb, v, c, o = {}) => {
    const {small} = m, L = abs(yb - ya), d = yb > ya ? 1 : -1, W = clamp(v * (small ? .3 : .62), v > .01 ? 1.4 : 0, o.W || (small ? 30 : 62)), hd = W * .5 + (small ? 5 : 9), y1 = yb - d * min(L * .3, hd * 1.1), r = small ? 3.2 : 6;
    if (W) { pen.area(g, [[x - W / 2, ya], [x + W / 2, ya], [x + W / 2, y1], [x + hd, y1], [x, yb], [x - hd, y1], [x - W / 2, y1]], hex(c, .24)); pen.line(g, [[x - W / 2, ya], [x - W / 2, y1], [x - hd, y1], [x, yb], [x + hd, y1], [x + W / 2, y1], [x + W / 2, ya]], hex(c, .6), small ? 1.2 : 1.8); }
    const e = m.mem.em || (m.mem.em = {}), q = e[id] || (e[id] = {ph: 0, t: m.t, L: null}), rt = min(v / 9, 7), sp = .75;
    if (!q.L || still) { q.L = []; if (rt > 0) for (let a = .5 / rt; a < 1 / sp; a += 1 / rt) q.L.push([m.t - a, rnd(q.L.length, 4)]); }
    const dt = clamp(m.t - q.t, 0, .05); q.t = m.t; if (!still) { q.ph += dt * rt; while (q.ph >= 1) { q.ph--; q.L.push([m.t, Math.random()]); } q.L = q.L.filter(a => a[0] <= m.t && m.t - a[0] < 1 / sp); }
    balls(g, q.L.map(([a, k]) => { const u = (m.t - a) * sp; return [x + (k - .5) * max(0, W - r * 2), mix(ya + d * r, yb - d * r, u)]; }), r, c); return W;
  };
  /* 빛이 든 상자: 원자 100개와 광자. w2 는 위 칸의 비율, n 은 광자의 수에 비례, E 는 광자의 에너지 */
  const oven = (g, m, R, w2, n, E, o = {}) => {
    const {small} = m, t = still ? 1.3 : m.t, b = small ? 7 : 14, q = live(m, flock(m, 100, w2), w2, o.rate || 5), x = R.x + b, y = R.y + b, w = R.w - 2 * b, h = R.h - 2 * b - (small ? 20 : 36);
    pen.box(g, R.x, R.y, R.w, h + 2 * b, small ? 9 : 16, '#8d7f74'); pen.box(g, R.x + 2, R.y + 2, R.w - 4, b * .4, b * .2, 'rgba(255,255,255,.28)'); pen.box(g, x, y, w, h, small ? 5 : 9, '#fffaf0');
    const r = small ? 3.1 : 6, nx = w > h ? 12 : 9, ny = Math.ceil(100 / nx), A = [[], []];
    for (let i = 0; i < 100; i++) { const a = x + r * 1.6 + (w - r * 3.2) * ((i % nx) + .5 + (rnd(i, 1) - .5) * .8) / nx, c = y + r * 1.6 + (h - r * 3.2) * (floor(i / nx) + .5 + (rnd(i, 2) - .5) * .8) / ny, z = q[i]; if (!still && z.at != null && m.t - z.at < .45 && m.t >= z.at) { const k = (m.t - z.at) / .45; g.beginPath(); g.arc(a, c, r * (1.2 + 1.6 * k), 0, 7); g.strokeStyle = hex(z.s ? UP : SC, .8 * (1 - k)); g.lineWidth = small ? 1.4 : 2.2; g.stroke(); } A[z.s].push([a, c]); }
    balls(g, A[0], r, '#a9bccd'); g.beginPath(); for (const [a, c] of A[1]) { g.moveTo(a + r * 1.7, c); g.arc(a, c, r * 1.7, 0, 7); } g.fillStyle = hex(UP, .2); g.fill(); balls(g, A[1], r, UP);
    const N = clamp(n > 1e-4 ? max(1, n * 14) : 0, 0, 24), tri = v => { const u = ((v % 2) + 2) % 2; return u < 1 ? u : 2 - u; }, pd = small ? 12 : 22, V = small ? 52 : 100;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < Math.ceil(N); i++) { const a = .35 + rnd(i, 6) * .8 + (i % 4) * PI / 2, W = w - 2 * pd, H = h - 2 * pd, u = rnd(i, 7) * 2 + cos(a) * V * t / W, v = rnd(i, 8) * 2 + sin(a) * V * t / H, f = z => (((z % 2) + 2) % 2 < 1 ? 1 : -1); faint(g, N - i, () => light.packet(g, x + pd + W * tri(u), y + pd + H * tri(v), Math.atan2(f(v) * sin(a), f(u) * cos(a)), E, t, small)); }
    g.restore(); word(g, m, o.t || `위 칸의 원자 ${q.filter(z => z.s).length}개`, R.x + R.w / 2, R.y + R.h - (small ? 9 : 15), UP, {px: 17}); return q;
  };
  /* 두 칸과 세 길. o.on = [올려 보내기, 저절로, 끌어내리기] 의 진하기, o.hide 는 길의 수를 가린다 */
  const trio = (g, m, R, w2, n, o = {}) => {
    const {small} = m, v = M.lanes(w2, n), on = o.on || [1, 1, 1], pt = small ? 27 : 52, pb = small ? 41 : 74, ya = R.y + pt, yb = R.y + R.h - pb, x0 = R.x + (small ? 6 : 18), x1 = R.x + R.w - (small ? 6 : 18), X = k => mix(x0, x1, k); card(g, R.x, R.y, R.w, R.h);
    word(g, m, `위 칸 N₂ ${n100(100 * w2)}개`, x0 + (small ? 1 : 2), R.y + (small ? 13 : 26), UP, {al: 'left', px: 18}); word(g, m, `아래 칸 N₁ ${n100(100 * (1 - w2))}개`, x0 + (small ? 1 : 2), R.y + R.h - (small ? 10 : 18), DN, {al: 'left', px: 18});
    [[.17, v.abs, BC, small ? '올리기' : '올려 보내기', 1, 'a'], [.5, v.spon, AC, '저절로', 0, 's'], [.83, v.stim, SC, '끌어내리기', 0, 'i']].forEach(([k, a, c, nm, up, id], i) => {
      faint(g, .16 + .84 * on[i], () => { const q = o.hide && i !== 1 ? 14 : a; lane(g, m, id, X(k), up ? yb - 2 : ya + 2, up ? ya + 3 : yb - 3, q, c); word(g, m, nm, X(k), yb + (small ? 12 : 22), i === 2 ? ST : c, {px: 17}); if (on[i] > .5) pill(g, m, o.hide && i !== 1 ? '?' : n100(a), X(k), (ya + yb) / 2, i === 2 ? ST : c, {px: 20}); });
    });
    pen.line(g, [[x0, ya], [x1, ya]], UP, small ? 3 : 5); pen.line(g, [[x0, yb], [x1, yb]], DN, small ? 3 : 5); return v;
  };
  /* 내려온 원자를 두 접시에 나눠 담는다 */
  const trays = (g, m, R, L) => {
    const {small} = m; split(m, .5, R).forEach((Q, i) => {
      const [nm, v, c, tc] = L[i], pt = small ? 27 : 52, pb = small ? 25 : 46; card(g, Q.x, Q.y, Q.w, Q.h); word(g, m, nm, Q.x + Q.w / 2, Q.y + (small ? 14 : 27), tc, {px: 18}); const w = Q.w - (small ? 12 : 28), h = Q.h - pt - pb, x = Q.x + (Q.w - w) / 2, y = Q.y + pt; pen.box(g, x, y, w, h, 6, '#f6f1eb');
      if (v == null) { pen.text(g, '?', Q.x + Q.w / 2, y + h / 2, small ? 42 : 80, {halo: 0, c: tc, w: 700}); return; }
      const r = min(w / 10, h / 10) * .42; balls(g, Array.from({length: round(v)}, (_, j) => [x + w * (j % 10 + .5) / 10, y + h - h * (floor(j / 10) + .5) / 10]), r, c); word(g, m, `${round(v)}개`, Q.x + Q.w / 2, Q.y + Q.h - (small ? 12 : 23), tc, {px: 22, ps: 15, w: 700});
    });
  };
  const ask1 = (g, m, done) => { const [L, Q] = split(m, m.small ? .44 : .46), w = M.up(500, 6000), n = M.occ(500, 6000), k = done ? (still ? 1 : ease((m.t - .4) / 3.2)) : 0; oven(g, m, L, w, done ? n : .3, M.eV(500), {rate: 2, t: '6000 K의 상자'}); trays(g, m, Q, [['저절로', done ? 98 * k : null, AC, AC], ['빛에 끌려', done ? 2 * k : null, SC, ST]]); };
  const ways = (g, m) => { const [L, Q] = split(m, m.small ? .4 : .42), w = M.up(125, 6000), n = M.occ(125, 6000), t = still ? 9 : m.t % 11, on = [0, 1, 2].map(i => clamp(ease((t - .2 - i * 2.3) / .6) * (1 - .8 * ease((t - 2.4 - i * 2.3) / .5)) + ease((t - 7) / .6) - ease((t - 10.5) / .5) * (i ? 1 : 0), 0, 1)); oven(g, m, L, w, n, E0); trio(g, m, Q, w, n, {on}); };
  /* 어두운 상자와 너무 밝은 상자에서 비기는 곳으로 */
  const bal = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .54 : .52), w = M.up(125, 6000), n1 = M.occ(125, 6000), t = still ? 5 : m.t % 12, b = t >= 6 ? 1 : 0, u = t - 6 * b, k = clamp((u - .7) / 3.6, 0, 1) * 9, n0 = b ? 1.25 : 0, n = M.grow(w, n0, still ? 9 : k); trio(g, m, L, w, n);
    const K = axes(g, m, Q, {x: [0, 9], y: [0, 1.4], xs: [0, 3, 6, 9], ys: [0, .5, 1], yn: small ? '빛의 세기' : '빛의 세기 (A/B를 1로)', yc: ST, xn: '시간 (수명)', xc: C.ink}); pen.line(g, [[K.x0, K.Y(n1)], [K.x1, K.Y(n1)]], hex(SC, .6), small ? 1.5 : 2.2, [6, 5]); const f = s => v => M.grow(w, s, v);
    if (b) curve(g, m, K, f(0), 0, 9, hex(SC, .4)); if (k > .02 || still) curve(g, m, K, f(n0), 0, still ? 9 : k, SC); if (!still) mark(g, m, K.X(k), K.Y(n), SC); word(g, m, b ? '너무 밝은 상자' : '어두운 상자', (K.x0 + K.x1) / 2, K.Y(b ? 1.2 : .14), ST, {px: 17});
  };
  const PK = M.u(353, 6000);
  const uaxes = (g, m, Q, T) => { const top = 1.22 * M.u(58.79 * T / 1000, T); return axes(g, m, Q, {x: [0, 640], y: [0, top], xs: [0, 200, 400, 600], ys: [], pl: m.small ? 14 : 30, yn: '빛의 세기 u', yc: BC, xn: '진동수 (조 Hz)', xc: FC}); };
  const plk = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .5 : .48), T = 6000, t = still ? 9 : m.t % 10, i = clamp(floor((t - .6) / .3), 0, 23), f = still ? 350 : 25 + 25 * i, w = M.up(f, T), n = M.occ(f, T); trio(g, m, L, w, n); const K = uaxes(g, m, Q, T); if (t > 7.6) faint(g, still ? 1 : ease((t - 7.6) / .6), () => curve(g, m, K, v => (v < 1 ? 0 : M.planck(v, T)), 0, 630, hex(C.ink, .55)));
    for (let j = 0; j <= (still ? 23 : i); j++) pen.dot(g, K.X(25 + 25 * j), K.Y(M.AB(25 + 25 * j) * M.occ(25 + 25 * j, T)), small ? 3 : 5, BC); pen.line(g, [[K.X(f), K.Y(M.u(f, T))], [K.X(f), K.y0]], FC, 1.5, [4, 4]); mark(g, m, K.X(f), K.Y(M.u(f, T)), BC); if (t > 7.6) word(g, m, '플랑크의 곡선', K.X(330), K.Y(PK * .4), C.ink, {px: 17});
  };
  /* 진동수에 따른 갈림길(로그 눈금) */
  const fork = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .4 : .42), T = 300, v = clock(m, [[0, 9], [1.4, 9], [4.2, 12.64], [5.6, 12.64], [7.6, 13.8], [8.8, 13.8], [10, 9]]) ?? 12.64, n = M.occ(10 ** (v - 12), T), s = 100 / (1 + n); trays(g, m, L, [['저절로', s, AC, AC], [small ? '끌려서' : '빛에 끌려', 100 - round(s), SC, ST]]);
    const K = axes(g, m, Q, {x: [8.7, 15.2], y: [-5, 4.6], xs: [9, 12, 15], xf: a => ({9: '10⁹', 12: '10¹²', 15: '10¹⁵'})[a], ys: [-4, 0, 4], yf: a => ({'-4': small ? '10⁻⁴' : '1만분의 1', 0: '1', 4: small ? '10⁴' : '1만'})[a], pl: small ? 38 : 92, yn: '끌려서 ÷ 저절로 (배)', yc: ST, xn: '진동수 (Hz)', xc: FC}), h = K.y0 - K.y1, band = (a, b, c) => pen.box(g, K.X(a), K.y1, K.X(b) - K.X(a), h, 2, c); band(8.7, 11.48, 'rgba(120,130,145,.1)'); band(14.6, 14.89, 'rgba(238,160,40,.3)'); pen.line(g, [[K.x0, K.Y(0)], [K.x1, K.Y(0)]], hex(SC, .6), small ? 1.5 : 2.2, [6, 5]);
    curve(g, m, K, a => log10(M.occ(10 ** (a - 12), T)), 8.7, 13.86, SC); word(g, m, '전파', K.X(10.1), K.Y(-4.1), C.soft, {px: 16}); word(g, m, '보이는 빛', K.X(14.52), K.Y(2.9), C.soft, {px: 16, al: 'right'}); mark(g, m, K.X(v), K.Y(log10(n)), SC);
  };
  const play1 = (g, m, o = {}) => { const {s} = m, [L, Q] = split(m, m.small ? .4 : .42), w = M.up(s.f, s.T), n = M.occ(s.f, s.T); oven(g, m, L, w, o.hide ? 0 : n, M.eV(s.f)); trio(g, m, Q, w, n, {hide: o.hide}); };
  const quart = (g, m, done) => { const n = done ? .5 : .5, [L, Q] = split(m, m.small ? .4 : .42); oven(g, m, L, .25, n, E0); trio(g, m, Q, .25, n, {hide: !done}); };
  /* 간격이 두 배인 원자: 같은 B 에서 저절로 내려오는 수 */
  const eight = (g, m, done) => {
    const {small} = m; split(m, .5).forEach((R, i) => {
      card(g, R.x, R.y, R.w, R.h); const yb = R.y + R.h - (small ? 30 : 58), H = (R.h - (small ? 62 : 118)) * (i ? 1 : .5), ya = yb - H, x = R.x + R.w * (small ? .36 : .4), k = i && done ? (still ? 1 : ease((m.t - .3) / 1.6)) : 0, v = i ? (done ? mix(10, 80, k) : 10) : 10; lane(g, m, 'k' + i, x, ya + 2, yb - 3, v, AC, {W: small ? 26 : 56}); pen.line(g, [[R.x + R.w * .1, ya], [R.x + R.w * .7, ya]], UP, small ? 3 : 5); pen.line(g, [[R.x + R.w * .1, yb], [R.x + R.w * .7, yb]], DN, small ? 3 : 5);
      const xs = R.x + R.w * (small ? .76 : .78); pen.span(g, xs, yb, xs, ya, FC, small ? 2.2 : 3.6, small ? 4 : 7); pen.text(g, i ? '2hf' : 'hf', xs + (small ? 7 : 14), (ya + yb) / 2, small ? 14 : 20, {al: 'left', halo: 0, c: FC, w: 700}); word(g, m, i ? (done ? '저절로 8A' : '저절로 ?') : '저절로 A', R.x + R.w / 2, R.y + R.h - (small ? 13 : 26), AC, {px: 20, ps: 15, w: 700}); word(g, m, i ? '진동수 2배' : '처음 원자', R.x + R.w / 2, R.y + (small ? 15 : 29), C.ink, {px: 18});
    });
  };
  const three = {
    k: '세 가지 길', nick: '빛과 원자 사이의 세 길', s: {T: 6000, f: 125}, b: {T: 6000, f: 125}, act: 'T', fork: 'T', cols: '1fr 1.1fr 1.2fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도 T', u: 'K', min: 300, max: 12000, step: 100, x0: 0, c: TC},
      f: {i: 1, at: [0, 1], n: '빛의 진동수 f', u: '조 Hz', min: 5, max: 600, step: 5, x0: 0, c: FC},
      p: {at: [1, 0], n: '위 칸의 비율', u: '%', d: 1, c: UP, lo: () => 0, hi: () => 50, f: s => 100 * M.up(s.f, s.T), e: s => `N₂/N₁ = e<sup>−hf/kT</sup> = ${num(M.ratio(s.f, s.T), 3)}`},
      n: {at: [1, 1], n: '끌려서 ÷ 저절로', u: '배', d: 2, c: SC, t: ST, lo: () => 0, f: s => M.occ(s.f, s.T), e: s => { const x = M.x(s.f, s.T); return x > 20 ? '거의 0이에요' : `1 ÷ (e<sup>${num(x, 2)}</sup> − 1)`; }},
      u: {at: [2, .5], n: '비기는 빛의 세기 u(f)', u: '10⁻¹⁵ J·s/m³', d: 2, c: BC, lo: () => 0, f: s => M.u(s.f, s.T), e: s => `A/B ${num(M.AB(s.f), M.AB(s.f) < 9.95 ? 2 : 1)} × ${tint(ST, num(M.occ(s.f, s.T), 2))}`},
    },
    l: [['T', 'p', '뜨거우면 위 칸이 는다'], ['T', 'n'], ['f', 'n'], ['f', 'p'], ['n', 'u', 'A/B를 곱한다']],
    steps: [
      {
        k: '예상', h: '뜨거운 빛 속에서 원자는<br>주로 어떻게 내려올까요?', p: '6000 K의 상자 속에서 주황빛(500조 Hz)을 주고받는 원자들이에요. 위 칸의 원자는 저절로 내려오기도 하고, 지나가는 빛에 끌려 내려오기도 해요. 지금 그린 물결의 수에는 뜻이 없어요.',
        s: {T: 6000, f: 500}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['거의 다 저절로', '반반', '거의 다 빛에 끌려'],
        a: {h: '100개 가운데 98개는<br>저절로 내려와요', show: [], ui: {ask: 2}, p: ['맞아요. 6000 K이면 환한 빛이지만 원자를 끌어내리기에는 모자라요. 빛에 끌려 내려온 것은 2개뿐이에요.', '반반이 되려면 온도가 3만 K을 넘어야 해요. 6000 K에서 빛에 끌려 내려온 것은 2개뿐이에요.', '거꾸로예요. 6000 K의 빛은 환해 보여도 끌어내린 것은 2개뿐이에요.']}, go: '길을 하나씩 볼까요?',
      },
      {
        k: '세 길', h: '원자가 오르내리는 길은<br>셋이에요', p: '저절로 내려오는 빠르기는 A예요. 빛이 올려 보내거나 끌어내리는 빠르기는 빛의 세기 u에 B를 곱한 값으로 서로 같아요. 수는 원자 100개가 평균 수명(1/A) 동안 지나간 수예요. 눈에 보이지 않는 적외선은 검붉게 그렸어요.',
        s: {T: 6000, f: 125}, show: ['p'], lit: ['T', 'f', 'p'], fix: 1, ui: {ways: 1},
      },
      {
        k: '균형', h: '빛이 모자라면 늘고<br>넘치면 줄어요', p: '어두운 상자에서는 내려오는 원자가 더 많아 빛이 쌓여요. 너무 밝으면 올라가는 원자가 더 많아 빛이 줄어요. 어디서 시작해도 오르내리는 수가 같아지는 한 세기에서 멈춰요. 두 칸의 원자 수는 6000 K의 값으로 붙들어 두었어요.',
        s: {T: 6000, f: 125}, show: ['p', 'n'], lit: ['p', 'n'], fix: 1, ui: {bal: 1},
      },
      {
        k: '플랑크', h: '비기는 세기를 모으면<br>플랑크의 곡선이에요', p: '진동수마다 비기는 빛의 세기를 점으로 찍었어요. 뜨거운 물체가 내는 빛과 똑같아야 하니 A와 B도 마음대로일 수 없어요. <b>A/B = 8πhf³/c³</b>이에요.',
        s: {T: 6000, f: 350}, b: {T: 6000, f: 350}, act: 'f', show: ['p', 'n', 'u'], lit: ['f', 'n', 'u'], fix: 1, ui: {plk: 1},
      },
      {
        k: '갈림길', h: '전파는 주로 끌려 나오고<br>보이는 빛은 저절로 나와요', p: '300 K의 방에서 진동수를 올려 가며 내려온 원자 100개를 나눠 담아요. 1 GHz 전파에서는 거의 다 끌려 내려오고, 4.3조 Hz에서 반반이 돼요. 보이는 빛에서는 거의 다 저절로예요. 눈금은 로그예요.',
        s: {T: 300, f: 5}, b: {T: 300, f: 5}, act: 'f', show: ['n'], lit: ['f', 'n'], fix: 1, ui: {fork: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const n = M.occ(s.f, s.T); return n > 1.02 ? `끌려 내려오는 쪽이<br>${num(n, n < 9.95 ? 1 : 0)}배 많아요` : n > .98 ? '저절로와 끌려서가<br>반반이에요' : n > .01 ? `저절로 내려오는 쪽이<br>${num(1 / n, n > .1 ? 1 : 0)}배 많아요` : '거의 모두<br>저절로 내려와요'; }, p: '온도와 진동수를 바꿔 보세요. 두 비율은 hf와 kT의 비만 따라요. 두 칸에 들어갈 자리의 수는 같다고 보았고, 물결은 몇 개만 그렸어요. <b>u(f) = (A₂₁/B₂₁) ÷ (e<sup>hf/kT</sup> − 1)</b>',
        s: {T: 6000, f: 125}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '저절로와 끌려서가 반반이 되는<br>온도를 맞춰 보세요', p: '빛의 진동수는 130조 Hz이고 hf/k는 6240 K이에요. 빛에 끌려 내려오는 수와 저절로 내려오는 수가 같아야 해요. ln 2 = 0.693이에요.',
            s: {T: 5000, f: 130}, b: {T: 5000, f: 130}, show: ['p'], lit: ['T', 'f', 'p'], fix: ['f'], ui: {aim: 1}, after: {aim: 2}, btn: '확인하기', ok: m => abs(M.occ(m.s.f, m.s.T) - 1) < .01, no: m => (M.occ(m.s.f, m.s.T) < 1 ? '아직 저절로 내려오는 쪽이 많아요. 더 밝은 빛이 필요해요.' : '빛이 너무 세서 끌려 내려오는 쪽이 많아요.'),
            yes: '맞았어요. 9000 K이에요', yp: '1 ÷ (e<sup>hf/kT</sup> − 1) = 1이니 e<sup>hf/kT</sup> = 2예요. T = 6240 ÷ 0.693 = 9000 K이에요. 이때 아래 칸은 위 칸의 꼭 2배예요.',
          },
          {
            h: '위 칸 25개, 아래 칸 75개로 비겼어요.<br>끌려서는 저절로의 몇 배일까요?', p: '열평형이라 올라가는 수와 내려오는 수가 같아요. 평균 수명 동안 저절로 내려온 것은 25개예요.',
            s: {T: 6000, f: 125}, show: [], lit: [], keep: 1, fix: 1, ui: {quart: 1}, after: {quart: 2}, then: m => { m.t = 0; }, ask: ['1/3배', '1/2배', '3배'], ok: 1,
            yes: '맞았어요. 절반이에요', yp: 'e<sup>hf/kT</sup> = 75 ÷ 25 = 3이니 1 ÷ (3 − 1) = 1/2이에요. 세어 보면 올라간 37.5개가 25개와 12.5개로 내려와요.',
            why: ['그것은 위 칸과 아래 칸의 비예요. 식의 분모에서 1을 빼는 것을 잊었어요.', '', '아래 칸이 위 칸의 몇 배인지를 답했어요. 빛이 일으킨 오르내림끼리 견주어 보세요.'],
          },
          {
            h: '주고받는 빛의 진동수가 2배인<br>원자가 있어요. A는 몇 배일까요?', p: '빛이 끌어내리는 정도 B는 두 원자가 같다고 해요. 저절로 내려오는 빠르기 A만 견주어요.',
            s: {T: 6000, f: 125}, show: [], lit: [], keep: 1, fix: 1, ui: {eight: 1}, after: {eight: 2}, then: m => { m.t = 0; }, ask: ['2배', '4배', '8배'], ok: 2,
            yes: '맞았어요. 8배예요', yp: 'A/B = 8πhf³/c³이라 진동수의 세제곱을 따라요. 진동수가 높은 빛일수록 위 칸에 오래 머물지 못해서 엑스선 레이저는 만들기가 어려워요.',
            why: ['광자 하나의 에너지가 2배인 것만 셌어요. 빛이 상자에 들어가는 방식의 수도 늘어나요.', '빛이 상자에 들어가는 방식의 수(f²)만 셌어요. 광자 하나의 에너지도 늘어나요.', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) { const {ui} = m; back(g, w, h); if (ui.ask) ask1(g, m, ui.ask === 2); else if (ui.ways) ways(g, m); else if (ui.bal) bal(g, m); else if (ui.plk) plk(g, m); else if (ui.fork) fork(g, m); else if (ui.quart) quart(g, m, ui.quart === 2); else if (ui.eight) eight(g, m, ui.eight === 2); else play1(g, m, {hide: ui.aim === 1}); },
  };
  /* ══ 2. 거꾸로 채우기 ══ 레이저 빛은 빨간 1.8 eV, 퍼 올리는 빛은 초록 2.32 eV 로 그린다 */
  const PC = '#3f8a34', PL = 'rgb(92,172,58)', RED = '#c9302c', GLASS = '#f3c9c4';
  /* 칸의 높이: [이름, 높이(0~1), 원자의 비율, 색] */
  const rungs = (lv, q, small) => (lv === 2 ? [['아래 칸', 0, q.lo, DN], ['위 칸', .82, q.up, UP]] : lv === 3 ? [['아래 칸', 0, q.lo, DN], ['위 칸', .56, q.up, UP]] : [['바닥 칸', 0, q.base, '#8d99a5'], ['아래 칸', small ? .32 : .29, q.lo, DN], ['위 칸', .68, q.up, UP]]);
  /* 사다리와 원자 100개. q 는 칸마다의 비율, p 는 퍼 올리는 세기, w 는 레이저 빛이 일으키는 빠르기 */
  const ladder = (g, m, R, lv, q, p, o = {}) => {
    const {small} = m, pt = small ? (o.t ? 35 : 12) : (o.t ? 54 : 26), pb = small ? 37 : 66, x0 = R.x + (small ? 5 : 16), W = R.w - (small ? 10 : 32), yb = R.y + R.h - pb, H = R.h - pt - pb, Y = v => yb - H * v, xp = x0 + W * .1, bx = x0 + W * .23, bw = W * (small ? .5 : .5), xd = x0 + W * .87, lw = small ? 2.8 : 4.6, px = small ? 13 : 16, id = o.id || 'l', L = rungs(lv, q, small), up = L[L.length - 1], lo = L[L.length - 2], gr = 100 * L[0][2] * p;
    card(g, R.x, R.y, R.w, R.h); if (o.t) word(g, m, o.t, R.x + R.w / 2, R.y + (small ? 14 : 28), C.ink, {px: 18});
    const yl = R.y + R.h - (small ? 8 : 14), a = clamp(.14 + .26 * log(1 + p), 0, .7) * (p > .005 ? 1 : 0); if (a) pen.area(g, [[xp - (small ? 5 : 9), yl - 10], [xp + (small ? 5 : 9), yl - 10], [xp + (small ? 12 : 24), yb], [xp - (small ? 12 : 24), yb]], light.css([92, 172, 58], a)); light.lamp(g, xp, yl - (small ? 13 : 24), -PI / 2, p > .005 ? PL : '#c5ccd2', small ? .48 : .84);
    const top = lv === 2 ? up[1] : 1; lane(g, m, id + 'p', xp, yb - 2, Y(top) + 3, gr, PC, {W: small ? 20 : 40}); if (lv > 2) { lane(g, m, id + 'q', xp + W * .13, Y(1) + 2, Y(up[1]) - 3, gr, '#8b97a2', {W: small ? 9 : 18}); pen.line(g, [[x0, Y(1)], [x0 + W * .32, Y(1)]], LC, lw * .8); word(g, m, small ? '들르는 칸' : '잠깐 들르는 칸', x0 + W * .35, Y(1), LC, {al: 'left', px}); }
    const spon = 100 * up[2], st = lv === 2 ? 100 * up[2] * p : 100 * (o.out || 0), dx = W * (small ? .075 : .062), two = lv === 2 || o.out > .001; lane(g, m, id + 's', two ? xd - dx : xd, Y(up[1]) + 2, Y(lo[1]) - 3, spon, AC, {W: small ? 14 : 30}); if (two) lane(g, m, id + 'w', xd + dx, Y(up[1]) + 2, Y(lo[1]) - 3, st, SC, {W: small ? 14 : 30});
    if (lv === 4) lane(g, m, id + 'z', xd, Y(lo[1]) + 2, yb - 3, spon + st, '#8b97a2', {W: small ? 9 : 18});
    const r = min(small ? 3 : 6.2, bw / 20 * .44); L.forEach(([nm, v, f, c], i) => {
      const y = Y(v), n = round(100 * f); pen.line(g, [[i || lv === 2 ? (lv > 2 ? x0 + W * .18 : x0) : x0, y], [x0 + W, y]], c, lw); if (!o.hide) balls(g, Array.from({length: n}, (_, j) => [bx + bw * (j % 20 + .5) / 20, y - lw / 2 - r - r * 2.15 * floor(j / 20)]), r, c);
      word(g, m, `${nm} ${o.hide ? '?' : n}개`, lv === 2 && i || i || small ? bx : bx, y + (small ? 11 : 19), c, {al: 'left', px: 17, w: 700});
    });
    if (small ? 0 : 1) word(g, m, '퍼 올리기', xp + 34, yl - 9, PC, {al: 'left', px: 15}); if (!small && two) { const y = Y(up[1]) - 15; word(g, m, '저절로', xd - dx * .2, y, AC, {al: 'right', px: 14}); word(g, m, '끌려서', xd + dx * .35, y, ST, {al: 'left', px: 14}); } return {Y};
  };
  /* 거울 사이의 빛. a 는 빛의 세기(0~1), out 은 나오는 빛(0~1), L 은 잃는 몫 */
  const cave = (g, m, R, a, out, L, p, o = {}) => {
    const {small} = m, y = R.y + R.h * .55, hh = min(R.h * .36, small ? 32 : 66), xa = R.x + (small ? 6 : 12), xb = R.x + R.w * .78, mw = small ? 6 : 12, t = still ? .6 : m.t, rod = [xa + (xb - xa) * .18, xa + (xb - xa) * .84], rh = hh * .62, B = (x1, x2, s) => { if (s < .004) return; const q = clamp(s, 0, 1), bh = (small ? 5 : 11) + (small ? 9 : 18) * q ** .5; pen.box(g, x1, y - bh / 2, x2 - x1, bh, bh / 2, hex(RED, .1 + .55 * q ** .6)); };
    pen.box(g, rod[0], y - rh, rod[1] - rod[0], rh * 2, small ? 6 : 12, GLASS); pen.box(g, rod[0], y - rh, rod[1] - rod[0], rh * .35, small ? 3 : 6, 'rgba(255,255,255,.5)'); const ly = R.y + (small ? 7 : 13); pen.box(g, rod[0], R.y, rod[1] - rod[0], small ? 6 : 11, small ? 3 : 5, '#4a5763'); pen.box(g, rod[0] + 3, R.y + (small ? 4 : 7), rod[1] - rod[0] - 6, small ? 3 : 5, 2, p > .005 ? PL : '#c5ccd2'); for (let i = 0; i < 6; i++) { const x = mix(rod[0], rod[1], (i + .5) / 6), b = clamp(.15 + .35 * log(1 + 2 * p), .1, .8); pen.area(g, [[x - (small ? 4 : 8), ly], [x + (small ? 4 : 8), ly], [x + (small ? 6 : 13), y - rh], [x - (small ? 6 : 13), y - rh]], light.css([92, 172, 58], p > .005 ? b * .8 : 0)); }
    B(xa + mw, xb, a); B(xb + mw * .6, R.x + R.w - 2, out); const n = small ? 3 : 4; if (a > .01) for (let i = 0; i < n; i++) for (const d of [1, -1]) { const u = (t * .45 + i / n) % 1, x = d > 0 ? mix(xa + mw + 8, xb - 8, u) : mix(xb - 8, xa + mw + 8, u), yy = y + d * (small ? 3.4 : 7), z = small ? 4 : 8; faint(g, clamp(.35 + a, 0, 1) * min(1, 6 * u, 6 * (1 - u)), () => pen.line(g, [[x - d * z, yy - z * .6], [x, yy], [x - d * z, yy + z * .6]], '#fff', small ? 1.6 : 2.8)); }
    pen.box(g, xa, y - hh, mw, hh * 2, 2, '#6f7c89'); pen.box(g, xa + mw - 2, y - hh, 2, hh * 2, 1, '#dfe6ec'); pen.box(g, xb, y - hh, mw * .8, hh * 2, 2, `rgba(111,124,137,${clamp(1 - 1.9 * L, .35, 1)})`); if (o.t !== 0) word(g, m, `${num(L * 100)}% 내보내는 거울`, xb + mw, min(R.y + R.h - (small ? 7 : 12), y + hh + (small ? 11 : 20)), TC2, {al: 'right', px: 16});
  };
  const TC2 = '#8a5a2b';
  /* 늘어나는 몫과 잃는 몫 */
  const gauge = (g, m, R, a, L, o = {}) => {
    const {small} = m; card(g, R.x, R.y, R.w, R.h); const top = .4, x0 = R.x + (small ? 8 : 20), w = R.w - (small ? 64 : 120), X = v => x0 + w * clamp(v, 0, top) / top, bh = min(R.h * .17, small ? 13 : 26);
    [[o.nm || '왕복마다 늘어나는 몫', a, a < 0 ? '#9aa6b1' : UP], ['왕복마다 잃는 몫', L, TC2]].forEach(([nm, v, c], i) => { const y = R.y + R.h * (.27 + .48 * i) + (small ? 6 : 10), hid = o.hide && !i; word(g, m, small ? nm.replace('왕복마다 ', '') : nm, x0, y - bh / 2 - (small ? 9 : 15), c === '#9aa6b1' ? C.soft : c, {al: 'left', px: 16}); pen.box(g, x0, y - bh / 2, w, bh, 3, '#f3efea'); if (!hid && v > 0) pen.box(g, x0, y - bh / 2, X(v) - x0, bh, 3, c); pen.text(g, hid ? '?' : v < 0 ? `−${num(-100 * v)}%` : `${num(100 * v, abs(v * 100 - round(v * 100)) > .04 ? 1 : 0)}%`, x0 + w + (small ? 5 : 12), y, small ? 14 : 20, {al: 'left', halo: 0, c: c === '#9aa6b1' ? C.soft : c, w: 700}); });
    pen.line(g, [[X(L), R.y + R.h * .27 + (small ? 6 : 10) - bh / 2], [X(L), R.y + R.h * .75 + (small ? 6 : 10) - bh / 2 - (small ? 17 : 26)]], hex(TC2, .8), 1.6, [4, 4]);
  };
  const sat = (g, m, Q, o = {}) => axes(g, m, Q, {x: [0, o.x1 || 10.5], y: [0, o.y1 || 105], xs: o.xs || [0, 5, 10], ys: [0, 50, 100], yn: m.small ? '위 칸 (개)' : '위 칸의 원자 (개)', yc: UP, xn: m.small ? '빛의 세기 (배)' : '비추는 세기 (A의 몇 배)', xc: PC});
  const ask2 = (g, m, done) => {
    const {small} = m, [L, Q] = split(m, small ? .56 : .54), p = done ? (still ? 10 : key(m.t, [[0, .1], [.6, .1], [4.4, 10], [300, 10]])) : clock(m, [[0, .02], [1, .02], [3, .35], [4.4, .35], [6, .02]]) ?? .35, q = M.fill(2, p); ladder(g, m, L, 2, q, p); const K = sat(g, m, Q);
    if (!done) { pen.text(g, '?', mix(K.x0, K.x1, .6), K.Y(55), small ? 46 : 88, {halo: 0, c: UP, w: 700}); curve(g, m, K, v => 100 * M.fill(2, v).up, 0, max(.02, p), UP); mark(g, m, K.X(p), K.Y(100 * q.up), UP); return; } pen.line(g, [[K.x0, K.Y(50)], [K.x1, K.Y(50)]], hex(UP, .6), small ? 1.5 : 2.2, [6, 5]); curve(g, m, K, v => 100 * M.fill(2, v).up, 0, max(.05, p), UP); mark(g, m, K.X(p), K.Y(100 * q.up), UP);
  };
  /* 2-2. 빛이 올린 수와 끌어내린 수 */
  const half = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .56 : .54), p = clock(m, [[0, .2], [1, .2], [4.6, 4], [7.4, 4], [8.8, .2]]) ?? 4, q = M.fill(2, p); ladder(g, m, L, 2, q, p); card(g, Q.x, Q.y, Q.w, Q.h); const top = 240, pt = small ? 32 : 62, pb = small ? 32 : 58, yb = Q.y + Q.h - pb, k = (Q.h - pt - pb) / top, bw = Q.w * .26; word(g, m, small ? '빛이 한 일 (개)' : '빛이 평균 수명 동안 한 일', Q.x + Q.w / 2, Q.y + (small ? 14 : 28), C.ink, {px: 17}); pen.line(g, [[Q.x + Q.w * .1, yb], [Q.x + Q.w * .9, yb]], AX, 1.7);
    [[.3, 100 * p * q.lo, PC, PC, small ? '올리기' : '올려 보내기'], [.7, 100 * p * q.up, SC, ST, '끌어내리기']].forEach(([u, v, c, tc, nm]) => { const x = Q.x + Q.w * u; pen.box(g, x - bw / 2, yb - v * k, bw, v * k, 4, c); pen.text(g, num(v), x, yb - v * k - (small ? 9 : 16), small ? 14 : 20, {halo: 0, c: tc, w: 700}); word(g, m, nm, x, yb + (small ? 15 : 26), tc, {px: 17}); });
  };
  /* 2-3. 세 칸 */
  const tri3 = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .56 : .54), p = clock(m, [[0, .1], [1, .1], [3, 1], [4, 1], [6, 3], [8, 3], [9.2, .1]]) ?? 3, q = M.fill(3, p); ladder(g, m, L, 3, q, p); const K = sat(g, m, Q, {x1: 3.3, xs: [0, 1, 2, 3]}); pen.box(g, K.x0 + 1, K.Y(100), K.x1 - K.x0, K.Y(50) - K.Y(100), 2, hex(UP, .08)); pen.line(g, [[K.x0, K.Y(50)], [K.x1, K.Y(50)]], hex(UP, .6), small ? 1.5 : 2.2, [6, 5]); curve(g, m, K, v => 100 * M.fill(2, v).up, 0, 3.2, '#a8b2bb'); curve(g, m, K, v => 100 * M.fill(3, v).up, 0, 3.2, UP); word(g, m, '두 칸', K.X(2.6), K.Y(30), C.soft, {px: 17}); word(g, m, '세 칸', K.X(1.35), K.Y(76), UP, {px: 17}); mark(g, m, K.X(p), K.Y(100 * q.up), UP);
  };
  const pair34 = (g, m) => { const p = clock(m, [[0, .02], [1, .02], [4, .5], [7, .5], [8.4, .02]]) ?? .5, d = lv => { const v = round(100 * M.fill(lv, p).up) - round(100 * M.fill(lv, p).lo); return `${lv === 3 ? '세 칸' : '네 칸'}, 위 − 아래 = ${v < 0 ? '−' : ''}${abs(v)}`; }; split(m, .5).forEach((R, i) => ladder(g, m, R, i ? 4 : 3, M.fill(i ? 4 : 3, p), p, {id: 'x' + i, t: d(i ? 4 : 3)})); };
  /* 2-5. 문턱: 왕복 40번 */
  const edge = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .56 : .56), [U, D] = stack(m, .5, L), t = still ? 11 : m.t % 12, b = t >= 6 ? 1 : 0, u = t - 6 * b, k = still ? 20 : clamp((u - .8) / 4, 0, 1) * 40, p = b ? .5 : .1, d = M.gain(4, p) - .1, I = exp(d * k), top = 5; cave(g, m, U, clamp(I / top, 0, 1), clamp(I / top, 0, 1) * .8, .1, p); gauge(g, m, D, M.gain(4, p), .1);
    const K = axes(g, m, Q, {x: [0, 42], y: [0, top + .4], xs: [0, 20, 40], ys: [0, 1, 5], yf: v => `${v}`, yn: small ? '빛 (배)' : '빛의 세기 (처음의 몇 배)', yc: RED, xn: '왕복 (번)', xc: C.ink}), f = e => v => exp(e * v), f0 = M.gain(4, .1) - .1; if (b) curve(g, m, K, f(f0), 0, 40, hex(RED, .35)); const end = d > 0 ? min(k, log(top + .3) / d) : k; if (k > .05) curve(g, m, K, f(d), 0, end, RED); if (I <= top + .3) mark(g, m, K.X(k), K.Y(I), RED); word(g, m, b ? '문턱 위' : '문턱 아래', K.X(29), K.Y(b ? 3.2 : 1.6), RED, {px: 18});
  };
  /* 2-6. 문턱 너머 */
  const beyond = (g, m, o = {}) => {
    const {small} = m, [L, Q] = split(m, small ? .5 : .5), p = o.p ?? clock(m, [[0, .02], [.8, .02], [2.4, .25], [3.6, .25], [6.6, 1.25], [9, 1.25], [10.4, .02]]) ?? 1, q = M.laser(4, p, .1); ladder(g, m, L, 4, q, p, {out: q.out}); const K = axes(g, m, Q, {x: [0, 1.45], y: [0, 86], xs: [0, .5, 1], ys: [0, 20, 40, 60, 80], yn: '개 (원자 100개마다)', yc: C.ink, xn: small ? '퍼 올리기 (배)' : '퍼 올리는 세기 (A의 몇 배)', xc: PC}); pen.line(g, [[K.X(.25), K.y0], [K.X(.25), K.Y(44)]], hex(TC2, .7), small ? 1.4 : 2, [5, 4]); word(g, m, '문턱', K.X(.25), K.Y(44) - (small ? 9 : 15), TC2, {px: 17});
    pen.line(g, [[K.X(0), K.Y(0)], [K.X(.25), K.Y(0)], [K.X(1.25), K.Y(80)]], SC, small ? 2.6 : 4.2); curve(g, m, K, v => 100 * M.laser(4, v, .1).d, 0, .25, UP); pen.line(g, [[K.X(.25), K.Y(20)], [K.X(1.4), K.Y(20)]], UP, small ? 2.6 : 4.2); word(g, m, '나오는 광자', K.X(small ? .92 : .96), K.Y(76), ST, {px: 17, al: 'right'}); word(g, m, '위 − 아래', K.X(1.38), K.Y(20) + (small ? 11 : 19), UP, {px: 17, al: 'right'}); mark(g, m, K.X(p), K.Y(100 * q.d), UP); mark(g, m, K.X(p), K.Y(100 * q.out), SC);
  };
  const play2 = (g, m, o = {}) => { const {s} = m, lv = round(s.lv) + 2, L = s.L / 100, q = o.hide ? {...M.fill(lv, s.P), out: 0} : M.laser(lv, s.P, L), [A, B] = split(m, m.small ? .52 : .52), [U, D] = stack(m, .5, B); ladder(g, m, A, lv, q, s.P, {out: q.out}); const i = clamp(q.out / 1.5, 0, 1); cave(g, m, U, q.out > 0 ? .12 + .88 * i : 0, q.out > 0 ? .1 + .9 * i : 0, L, s.P); gauge(g, m, D, M.gain(lv, s.P), L, {hide: o.hide, nm: m.small ? '늘어나는 몫' : '왕복마다 늘어나는 몫'}); };
  /* 문제 2: 세 칸에서 문턱일 때 */
  const sixty = (g, m, done) => { const [L, Q] = split(m, m.small ? .56 : .54), [U, D] = stack(m, .5, Q), p = 1.5, q = M.fill(3, p); ladder(g, m, L, 3, q, p, {hide: !done}); cave(g, m, U, done ? .12 : .05, done ? .1 : .04, .1, p); gauge(g, m, D, .1, .1); };
  /* 문제 3: 펌핑을 두 배로 */
  const dbl = (g, m, done) => { const p = done ? (still ? 1 : key(m.t, [[0, .5], [.6, .5], [2.6, 1], [300, 1]])) : .5, q = M.laser(4, p, .1), [L, Q] = split(m, .52), [U, D] = stack(m, .5, Q); ladder(g, m, L, 4, q, p, {out: q.out}); cave(g, m, U, .2 + q.out, .15 + q.out, .1, p); card(g, D.x, D.y, D.w, D.h); const {small} = m; [['퍼 올리기', `${num(p, 2)}배`, PC], ['위 칸', done ? `${num(100 * q.up)}개` : '20개 → ?', UP], ['나오는 광자', `${num(100 * q.out)}개`, ST]].forEach(([a, b, c], i) => { const y = D.y + D.h * (.2 + .3 * i); word(g, m, a, D.x + (small ? 8 : 24), y, c, {al: 'left', px: 18}); pen.text(g, b, D.x + D.w - (small ? 8 : 24), y, small ? 15 : 22, {al: 'right', halo: 0, c, w: 700}); }); };
  const LV = s => round(s.lv) + 2;
  const flip = {
    k: '거꾸로 채우기', nick: '위 칸을 더 많이 채우기', s: {P: .5, lv: 2, L: 10}, b: {P: .5, lv: 2, L: 10}, act: 'P', cols: '1fr 1.1fr 1.2fr',
    n: {
      P: {i: 1, at: [0, 0], n: '퍼 올리는 세기 P', u: '배', d: 2, min: 0, max: 3, step: .05, x0: 0, c: PC, tag: () => ''},
      lv: {i: 1, at: [0, 1], n: '칸의 수', opts: ['두 칸', '세 칸', '네 칸'], c: C.blue},
      g: {at: [1, 0], n: '왕복마다 늘어나는 몫', u: '%', d: 1, c: UP, tag: () => '', f: s => 100 * M.gain(LV(s), s.P), e: s => { const q = M.fill(LV(s), s.P); return `50% × (위 ${num(q.up, 2)} − 아래 ${num(q.lo, 2)})`; }},
      L: {i: 1, at: [1, 1], n: '거울에서 잃는 몫', u: '%', min: 2, max: 30, step: 1, x0: 0, c: TC2},
      o: {at: [2, .5], n: '나오는 광자', u: '개', d: 0, c: SC, t: ST, tag: () => '', lo: () => 0, hi: () => 120, f: s => 100 * M.laser(LV(s), s.P, s.L / 100).out, e: s => { const lv = LV(s), t = M.thr(lv, s.L / 100), q = M.laser(lv, s.P, s.L / 100); return lv === 2 ? '두 칸으로는 문턱을 못 넘어요' : q.out > 0 ? `${num(100 * (lv === 3 ? q.lo : q.base))}개 × (${tint(PC, num(s.P, 2))} − 문턱 ${num(t, 2)})` : `문턱은 ${num(t, 2)}배예요`; }},
    },
    l: [['P', 'g'], ['lv', 'g', '위와 아래의 차이'], ['g', 'o', '잃는 몫보다 클 때만'], ['L', 'o']],
    steps: [
      {
        k: '예상', h: '아주 센 빛을 비추면<br>위 칸에 몇 개까지 갈까요?', p: '칸이 둘뿐인 원자 100개에 두 칸의 간격과 꼭 맞는 빛을 비춰요. 빛이 세질수록 위로 올라가는 원자가 늘어요. 빛을 끝없이 세게 하면 어떻게 될까요?',
        s: {P: .5, lv: 0, L: 10}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['100개 모두', '75개쯤', '50개까지만'],
        a: {h: '아무리 세게 비춰도<br>절반을 넘지 못해요', show: [], ui: {ask: 2}, p: ['모두 올라가지 못해요. 위 칸이 차면 같은 빛이 원자를 끌어내리기도 해요.', '절반보다 많아지지 못해요. 위 칸이 차면 같은 빛이 원자를 끌어내리기도 해요.', '맞아요. 위 칸이 차면 같은 빛이 원자를 끌어내리기도 해요.']}, go: '왜 절반에서 막힐까요?',
      },
      {
        k: '두 칸', h: '올려 보낸 빛이<br>도로 끌어내려요', p: '올려 보내는 B와 끌어내리는 B가 같아요. 두 칸의 수가 비슷해지면 올린 만큼 끌어내리고, 저절로 내려오는 것까지 더하면 위가 늘 모자라요. 빛은 지나갈수록 줄기만 해요.',
        s: {P: 3, lv: 0, L: 10}, show: ['g'], lit: ['P', 'lv', 'g'], fix: 1, ui: {half: 1},
      },
      {
        k: '세 칸', h: '다른 칸을 들러 내려오면<br>위가 더 많아져요', p: '퍼 올린 원자가 꼭대기 칸에 잠깐 들렀다가 위 칸에 쌓여요. 초록빛은 위 칸의 원자를 끌어내리지 못해요. 퍼 올리는 빠르기가 A의 1배를 넘으면 위가 더 많은 <b>밀도 반전</b>이 돼요. 들르는 시간은 거의 0이라고 보았어요.',
        s: {P: 3, lv: 1, L: 10}, show: ['g'], lit: ['P', 'lv', 'g'], fix: 1, ui: {three: 1},
      },
      {
        k: '네 칸', h: '아래 칸이 비어 있으면<br>조금만 올려도 돼요', p: '같은 세기로 퍼 올려요. 세 칸은 바닥에 남은 원자가 많아 아직 모자라요. 네 칸은 빛을 내고 내려온 아래 칸이 곧바로 비어서 처음부터 위가 더 많아요.',
        s: {P: .5, lv: 2, L: 10}, show: ['g'], lit: ['P', 'lv', 'g'], fix: 1, ui: {four: 1},
      },
      {
        k: '문턱', h: '늘어나는 몫이 잃는 몫을<br>넘어야 빛이 자라요', p: '오른쪽 거울이 왕복마다 빛의 10%를 내보내요. 0.1배로 퍼 올리면 4.5%만 늘어 빛이 꺼지고, 0.5배면 16.7%가 늘어 눈덩이처럼 자라요. 모두 위에 있으면 50% 늘어난다고 연습용으로 정했고, 왕복은 아주 느리게 그렸어요.',
        s: {P: .5, lv: 2, L: 10}, show: ['g', 'L'], lit: ['P', 'g', 'L'], fix: 1, ui: {edge: 1},
      },
      {
        k: '문턱 너머', h: '넘친 만큼은<br>모두 빛으로 나와요', p: '빛이 세지면 위 칸의 원자를 더 많이 끌어내려요. 그래서 위와 아래의 차이는 문턱의 값 20개에서 더 늘지 않아요. 더 퍼 올린 원자는 그대로 레이저 빛이 돼요. 광자의 수도 평균 수명 동안 센 거예요.',
        s: {P: 1, lv: 2, L: 10}, show: ['g', 'L', 'o'], lit: ['P', 'L', 'o'], fix: 1, ui: {beyond: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const lv = LV(s), t = M.thr(lv, s.L / 100), nm = ['두', '세', '네'][lv - 2]; return lv === 2 ? '두 칸으로는 빛이<br>자라지 못해요' : s.P > t + 1e-6 ? `문턱을 넘어<br>레이저 빛이 나와요` : `${nm} 칸은 ${num(t, 2)}배를<br>넘겨야 빛이 자라요`; }, p: '칸의 수를 바꾸며 문턱을 견주어 보세요. 늘어나는 몫은 빛이 자라기 전의 값이에요. 왕복마다 바뀌는 몫이 작을 때의 셈이에요. <b>50% × (N₂ − N₁)/N = 잃는 몫</b>',
        s: {P: .5, lv: 2, L: 10}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '빛이 꺼지지도 자라지도 않게<br>퍼 올리는 세기를 맞춰 보세요', p: '네 칸 원자이고 거울에서 왕복마다 25%를 잃어요. 모두 위 칸에 있으면 50%가 늘어나요. P배로 퍼 올리면 위 칸의 비율은 P ÷ (1 + P)예요.',
            s: {P: .3, lv: 2, L: 25}, b: {P: .3, lv: 2, L: 25}, show: ['L'], lit: ['P', 'L'], fix: ['lv', 'L'], ui: {aim: 1}, after: {aim: 2}, btn: '확인하기', ok: m => abs(M.gain(4, m.s.P) - .25) < .004, no: m => (M.gain(4, m.s.P) < .25 ? '늘어나는 몫이 25%보다 작아서 빛이 꺼져요.' : '늘어나는 몫이 25%보다 커서 빛이 자라요.'),
            yes: '맞았어요. 1배예요', yp: '50% × 위 칸의 비율 = 25%이니 위 칸에 절반이 있어야 해요. P ÷ (1 + P) = 1/2에서 P = 1이에요. 아래 칸이 비어 있어서 절반으로도 충분해요.',
          },
          {
            h: '세 칸 원자가 문턱에 닿으려면<br>위 칸에 몇 %가 있어야 할까요?', p: '거울에서 왕복마다 10%를 잃고, 모두 위 칸에 있으면 50%가 늘어나요. 들르는 칸에는 원자가 머물지 않아요.',
            s: {P: 1.5, lv: 1, L: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {sixty: 1}, after: {sixty: 2}, then: m => { m.t = 0; }, ask: ['20%', '50%', '60%'], ok: 2,
            yes: '맞았어요. 60%예요', yp: '위 − 아래가 10 ÷ 50 = 20%여야 해요. 둘을 더하면 100%이니 위 60%, 아래 40%예요. 이만큼 채우려면 1.5배로 퍼 올려야 해요.',
            why: ['20%는 위와 아래의 차이예요. 아래 칸에도 원자가 남아 있어요.', '반반이면 늘린 만큼 삼켜서 빛이 그대로예요. 거울에서 잃는 만큼 더 필요해요.', ''],
          },
          {
            h: '이미 레이저 빛이 나오고 있어요.<br>두 배로 퍼 올리면 위 칸의 수는?', p: '네 칸 원자를 0.5배로 퍼 올려 위 칸에 20개가 있어요. 세기를 1배로 올리고 다시 가라앉을 때까지 기다려요.',
            s: {P: .5, lv: 2, L: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {dbl: 1}, after: {dbl: 2}, then: m => { m.t = 0; }, ask: ['그대로 20개', '40개', '50개'], ok: 0,
            yes: '맞았어요. 그대로예요', yp: '위 칸이 20개보다 많아지면 빛이 자라서 곧 다시 20개로 끌어내려요. 늘어난 몫은 빛으로 가서 나오는 광자가 20개에서 60개로 3배가 돼요.',
            why: ['', '레이저 빛이 없을 때도 두 배가 되지는 않아요. 빛이 세지면 원자를 더 끌어내리는 것을 떠올려 보세요.', '레이저 빛이 없을 때의 값이에요. 지금은 거울 사이의 빛이 원자를 끌어내리고 있어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) { const {ui} = m; back(g, w, h); if (ui.ask) ask2(g, m, ui.ask === 2); else if (ui.half) half(g, m); else if (ui.three) tri3(g, m); else if (ui.four) pair34(g, m); else if (ui.edge) edge(g, m); else if (ui.beyond) beyond(g, m); else if (ui.sixty) sixty(g, m, ui.sixty === 2); else if (ui.dbl) dbl(g, m, ui.dbl === 2); else play2(g, m, {hide: ui.aim === 1}); },
  };

  Flow.add('X56-01', {parts: [three, flip]});
})();
