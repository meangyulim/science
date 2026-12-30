/* E33-01 터널 효과: 에너지가 모자란 벽 너머에서 전자를 찾고, 그 성질로 원자를 본다.
   1부의 가로 길이와 물결 길이는 같은 자로 그린다. 계산은 E33-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E33_01;
  const {min, max, abs, round, floor, PI, sin, cos, exp, hypot} = Math, TAU = PI * 2;
  const EL = C.blue, WALL = C.orange, WALLT = C.orangeT, HIGH = '#46596a', WAVE = C.plum, OUT = C.green, BAD = C.red;
  const room = (g, w, h, m, a = '#eef3fb', b = '#fcfdff') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(252,253,255,1)'); s.addColorStop(1, 'rgba(252,253,255,0)'); g.fillStyle = '#fcfdff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(40,55,100,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const electron = (g, x, y, r) => { pen.ball(g, x, y, r, EL); if (r > 7) pen.text(g, '−', x, y, r * 1.5, {halo: 0, w: 700, c: '#fff'}); };
  const glow = (g, x, y, r, c, a = .6) => { const s = g.createRadialGradient(x, y, r * .1, x, y, r); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); };

  let luck = null;
  const roll = i => { if (!luck) { const d = M.dice(18035); luck = Array.from({length: 1000}, d); } return luck[((i % 1000) + 1000) % 1000]; };
  const through = (n, P) => { let k = 0; for (let i = 0; i < n; i++) if (roll(i) < P) k++; return k; };

  /* ── 1. 벽 너머 ── */
  const T1 = 2.4, LAM = TAU / M.K;   // 전자의 물결 길이(nm)
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), W = x1 - x0, foot = m.ui.run ? (small ? 40 : 66) : small ? 16 : 34, base = h - foot, ev = (base - A.y0 - (small ? 20 : 36)) / (m.ui.run && m.ui.k ? 3.1 : 2.45), nm = min(150, W * .24), xw = x0 + W * (small ? .43 : .42);
    return {x0, x1, W, base, ev, nm, xw, yE: base - ev * M.E, a0: ev * .6, cx: (x0 + x1) / 2};
  };
  const ground = (g, m, G) => { pen.box(g, G.x0, G.base, G.W, m.small ? 5 : 9, 3, '#c3cfdf'); };
  const eline = (g, m, G, t = '전자의 에너지') => {
    pen.line(g, [[G.x0, G.yE], [G.x1, G.yE]], '#8a99aa', m.small ? 1.4 : 2, [6, 6]);
    if (t) pen.text(g, t, G.x0 + 4, G.base - (m.small ? 11 : 17), m.small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    if (t) { const x = G.x0 + (m.small ? 12 : 20); pen.arrow(g, x, G.base - (m.small ? 21 : 32), x, G.yE + 2, '#8a99aa', m.small ? 2 : 3); }
  };
  const wall = (g, m, G, L, U, o = {}) => {
    const x = G.xw, wd = max(2, L * G.nm), y = G.base - U * G.ev, s = g.createLinearGradient(x, 0, x + wd, 0);
    s.addColorStop(0, 'rgba(232,154,84,.78)'); s.addColorStop(.5, 'rgba(247,199,143,.72)'); s.addColorStop(1, 'rgba(232,154,84,.78)');
    pen.box(g, x, y, wd, G.base - y, min(4, wd / 3), s);
    if (o.tag) {
      const px = m.small ? 13 : 15;
      pen.chip(g, `두께 ${num(L, 1)} nm`, x + wd / 2, y - (m.small ? 13 : 19), px, {c: WALLT, W: m.w});
    }
    return {x, wd, y};
  };
  /* 확률 파동. 벽 안에서는 앞으로 나아가지 못하고 줄어들기만 한다 */
  const drawWave = (g, m, G, L, U, ph, o = {}) => {
    const {x0, x1, xw, nm, yE, a0} = G, xe = xw + L * nm, kx = TAU / (LAM * nm), lf = M.left(L, U), P = [], up = [], dn = [];
    for (let x = x0; x <= x1; x += 2) {
      const z = (x - xw) / nm, a = M.amp(z, L, U) * a0, q = x < xw ? kx * (x - xw) - ph : x < xe ? -ph : kx * (x - xe) - ph;
      P.push([x, yE - a * cos(q)]); up.push([x, yE - a]); dn.push([x, yE + a]);
    }
    pen.area(g, [...up, ...dn.reverse()], 'rgba(160,58,148,.1)');
    pen.line(g, P, WAVE, m.small ? 2.2 : 3.4);
    if (o.left) {
      const x = min(x1 - (m.small ? 14 : 30), xe + (m.small ? 12 : 26)), a = lf * a0;
      if (a > 5) pen.span(g, x, yE - a, x, yE, WAVE, 2.5, 5);
      pen.chip(g, `처음의 ${trim(lf * 100, lf < .1 ? 1 : 0)}%`, m.small ? x1 - 2 : x + 12, yE - max(a, 8) - (m.small ? 14 : 20), m.small ? 13 : 16, {al: m.small ? 'right' : 'left', c: WAVE, W: m.w});
    }
    return xe;
  };
  /* 물결 뭉치 하나가 와서 부딪치고, 전자는 어느 한쪽에서 통째로 발견된다 */
  const packet = (g, m, G, L, U, u, pass) => {
    const {x0, x1, xw, nm, yE, a0} = G, xe = xw + L * nm, P = M.pass(L, U), kx = TAU / (LAM * nm), sg = m.small ? 26 : 56, far = (xw - x0) * .5, go = .84;
    const hx = pass ? min(x1 - 20, xe + far) : xw - far;
    if (u < go) {
      const k = u / go, c = mix(x0 - xw - sg * 1.6, far, k), pts = [], up = [], dn = [], gs = d => exp(-((d / sg) ** 2)), lf = Math.sqrt(P), rf = Math.sqrt(1 - P);
      for (let x = x0; x <= x1; x += 2) {
        const d = x - xw; let v = 0, a = 0;
        if (x < xw) { const i = gs(d - c), r = rf * gs(-d - c); v = i * cos(kx * (d - c)) + r * cos(kx * (-d - c)); a = min(1.3, hypot(i, r)); }
        else if (x < xe) { a = gs(c) * M.amp(d / nm, L, U); v = a * cos(kx * c); }
        else { const e = x - xe; a = lf * gs(e - c); v = a * cos(kx * (e - c)); }
        pts.push([x, yE - v * a0 * .85]); up.push([x, yE - a * a0 * .85]); dn.push([x, yE + a * a0 * .85]);
      }
      pen.area(g, [...up, ...dn.reverse()], 'rgba(160,58,148,.12)'); pen.line(g, pts, WAVE, m.small ? 2 : 3);
    } else {
      const k = (u - go) / (1 - go), r = m.small ? 9 : 16;
      g.save(); g.globalAlpha *= clamp(1.4 - k, 0, 1); glow(g, hx, yE, r * (2.2 + k), pass ? '31,127,76' : '35,96,196', .6); g.restore();
      electron(g, hx, yE, r);
      pen.text(g, '발견', hx, yE - r - (m.small ? 12 : 19), m.small ? 13 : 16, {w: 600, c: pass ? OUT : EL});
    }
  };
  const tally = (g, m, G, n, k) => {
    const {small} = m, y = G.base + (small ? 24 : 40), px = small ? 14 : 20;
    pen.text(g, `되돌아옴 ${(n - k).toLocaleString()}`, G.x0 + 4, y, px, {al: 'left', halo: 0, w: 600, c: EL});
    pen.text(g, small ? `모두 ${n.toLocaleString()}` : `보낸 전자 ${n.toLocaleString()}`, G.cx, y, small ? 13 : 16, {halo: 0, c: C.soft});
    pen.text(g, `너머 ${k.toLocaleString()}`, G.x1 - 4, y, px, {al: 'right', halo: 0, w: 600, c: OUT});
  };
  /* 언덕을 오르는 공: 높이가 곧 에너지다 */
  let track = null;
  const hill = (G, x, U = 2) => U * exp(-(((x - G.cx) / (G.W * .15)) ** 2));
  const rollBall = (G, U) => {
    const key = [G.x0, G.W, U].join();
    if (!track || track.key !== key) { const p = [G.x0 + 16]; let x = p[0]; while (x < G.cx && p.length < 4000) { const v = M.E * .999 - hill(G, x, U); if (v <= 0) break; x += G.W * .0045 * Math.sqrt(max(v, .0006)); p.push(x); } track = {key, p}; }
    return track.p;
  };
  const ball = (g, x, y, r, a) => { const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, '#ffffff'); s.addColorStop(.7, '#f1e9da'); s.addColorStop(1, '#cdbfa4'); pen.dot(g, x, y, r, s); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#9c8d70'; g.lineWidth = max(1.2, r * .07); g.setLineDash([]); g.stroke(); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#c23a2b'; g.lineWidth = max(1.2, r * .1); g.setLineDash([]); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 1.25, 0, r * .85, 0, 7); g.stroke(); } g.restore(); };
  const hillScene = (g, w, h, m, G) => {
    const {small} = m, U = 2, pts = []; for (let x = G.x0; x <= G.x1; x += 3) pts.push([x, G.base - hill(G, x, U) * G.ev]);
    pen.area(g, [...pts, [G.x1, G.base + 8], [G.x0, G.base + 8]], '#a9cf9f'); pen.line(g, pts, '#6fa765', small ? 3 : 5);
    pen.line(g, [[G.x0, G.yE], [G.x1, G.yE]], '#8a99aa', small ? 1.4 : 2, [6, 6]);
    pen.text(g, small ? '공의 에너지' : '공의 에너지로 오를 수 있는 높이', G.x0 + 4, G.yE - (small ? 12 : 18), small ? 13 : 15, {al: 'left', c: C.soft});
    const p = rollBall(G, U), N = p.length, T = 5.4, u = still ? .46 : m.t % T / T, k = u < .5 ? u * 2 : 2 - u * 2, x = p[min(N - 1, floor(k * (N - 1)))], r = small ? 11 : 20;
    const sl = -(hill(G, x + 1, U) - hill(G, x - 1, U)) * G.ev / 2, q = hypot(1, sl);
    ball(g, x + sl / q * r, G.base - hill(G, x, U) * G.ev - r / q, r, (x - G.x0) / r);
    pen.text(g, small ? '너머 0' : '언덕 너머로 간 공 0개', G.x1 - 4, G.base - (small ? 14 : 24), small ? 14 : 18, {al: 'right', w: 600, c: '#2c5a26', halo: 0});
  };
  /* 두께가 다른 벽 셋과 전자 1,000개 */
  const threeWalls = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), gap = small ? 8 : 20, cw = (x1 - x0 - gap * 2) / 3, y0 = A.y0 + (small ? 0 : 12), y1 = h - (small ? 4 : 14), H = y1 - y0, px = small ? 13 : 16;
    [.3, .4, .5].forEach((L, i) => {
      const x = x0 + i * (cw + gap), n = through(1000, M.pass(L, 2)), wy = y0 + H * (small ? .27 : .27), wh = H * (small ? .17 : .16), nm = cw * .5, xw = x + cw * .3, lf = M.left(L, 2);
      card(g, x, y0, cw, H, small ? 8 : 12);
      g.save(); g.beginPath(); g.rect(x + 2, y0, cw - 4, H); g.clip();
      pen.text(g, `${num(L, 1)} nm`, x + cw / 2, y0 + (small ? 14 : 24), px + (small ? 0 : 2), {halo: 0, w: 600, c: WALLT});
      pen.box(g, xw, wy - wh, L * nm, wh * 2, 3, 'rgba(240,176,110,.75)');
      const P = [], t = still ? 0 : m.t * 4, kx = TAU / (cw * .3); for (let q = x + 4; q <= x + cw - 4; q += 2) { const z = (q - xw) / nm, a = z <= 0 ? 1 : z < L ? lf ** (z / L) : lf; P.push([q, wy - wh * .8 * a * cos(z <= 0 ? kx * (q - xw) - t : z < L ? -t : kx * (q - xw - L * nm) - t)]); }
      pen.line(g, P, WAVE, small ? 1.8 : 2.8); g.restore();
      /* 점 하나가 전자 하나 */
      const cols = small ? 25 : 40, rows = 1000 / cols, top = wy + wh + (small ? 8 : 16), bh = y1 - top - (small ? 25 : 44), s = min((cw - (small ? 8 : 24)) / cols, bh / rows), gx = x + (cw - s * cols) / 2;
      const show = still ? 1000 : min(1000, floor(m.t * 330));
      for (let k = 0; k < 1000; k++) { const hit = roll(k) < M.pass(L, 2); g.fillStyle = k >= show ? '#eef1f6' : hit ? OUT : '#c6d3ea'; const z = s * (hit && k < show ? .96 : .7); g.fillRect(gx + (k % cols + .5) * s - z / 2, top + (floor(k / cols) + .5) * s - z / 2, z, z); }
      pen.text(g, small ? `${n}개` : `너머에서 ${n}개`, x + cw / 2, y1 - (small ? 13 : 23), small ? 15 : 19, {halo: 0, w: 600, c: OUT});
    });
  };
  /* 태양 속에서 만나는 양성자 둘 */
  const sun = (g, w, h, m, done) => {
    const {small, A} = m, cx = (A.x0 + w) / 2, cy = A.y0 + (h - A.y0) * .5, R = min((h - A.y0) * .47, (w - A.x0) * .4);
    glow(g, cx, cy, R * 1.45, '255,170,40', .75); const s = g.createRadialGradient(cx, cy, 0, cx, cy, R); s.addColorStop(0, '#fff6cf'); s.addColorStop(.6, '#ffd257'); s.addColorStop(1, '#f59a23'); pen.dot(g, cx, cy, R, s);
    const t = still ? 1 : m.t % 4 / 4, r = small ? 15 : 27, far = R * .62, near = done ? r * .8 : r * 2.9, d = still ? near : t < .5 ? mix(far, near, 1 - (1 - t * 2) ** 2) : done ? near : mix(near, far, ((t - .5) * 2) ** 1.6), wd = small ? 26 : 46;
    if (!(done && (t > .42 || still))) { pen.box(g, cx - wd / 2, cy - R * .5, wd, R, 5, 'rgba(232,130,60,.42)'); }
    else glow(g, cx, cy, r * 3.4, '255,255,255', .95);
    for (const q of [-1, 1]) { pen.ball(g, cx + q * d, cy, r, C.red); pen.text(g, '＋', cx + q * d, cy + 1, r * 1.1, {halo: 0, w: 700, c: '#fff'}); }
    pen.text(g, done ? '합쳐져서 빛과 열을 내요' : '서로 밀어내는 힘의 벽', cx, cy + R * .5 + (small ? 15 : 26), small ? 13 : 17, {w: 600, halo: 4, hc: '#ffe08a', c: '#7a3a00'});
  };
  const brickWall = (g, w, h, m, done) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 24), W = x1 - x0, base = h - (small ? 18 : 40), xw = x0 + W * .6, wd = W * .13, top = A.y0 + (small ? 14 : 30), bh = (base - top) / 9, r = small ? 13 : 25;
    pen.box(g, x0, base, W, small ? 5 : 9, 3, '#c3cfdf'); pen.box(g, xw, top, wd, base - top, 2, '#e6d3c5');
    for (let i = 0; i < 9; i++) for (let k = -1; k < 3; k++) { const a = max(xw, xw + (k + (i % 2) / 2) * wd * .5 + 1.5), b = min(xw + wd, xw + (k + 1 + (i % 2) / 2) * wd * .5 - 1.5); if (b - a > 3) pen.box(g, a, top + i * bh + 1.5, b - a, bh - 3, 2, i % 3 ? '#c97a55' : '#bd6c48'); }
    const u = still ? .4 : m.t % 2.6 / 2.6, k = u < .42 ? u / .42 : 1 - (u - .42) / .58, x = mix(x0 + r, xw - r, k), y = u < .42 ? mix(base - (base - top) * .45, base - (base - top) * .5, k) : base - r - (base - top) * .5 * max(0, 1 - ((u - .42) / .58) ** 2) * .9;
    ball(g, x, y, r, u * 9);
    const tx = (xw + wd + x1) / 2, ty = base - (base - top) * .5;
    if (done) ['확률 파동이', '벽 안에서', '금방 사라져요'].forEach((v, i) => pen.text(g, v, tx, ty + (i - 1) * (small ? 19 : 26), small ? 13 : 17, {halo: 0, w: 600}));
    else pen.text(g, '?', tx, ty, small ? 26 : 44, {halo: 0, w: 600, c: C.soft});
  };

  const A1 = s => M.left(s.L, s.U) * 100, P1 = s => M.pass(s.L, s.U) * 100;
  const pct = v => (v >= 10 ? num(v) : v >= 1 ? trim(v, 1) : trim(v, v < .005 ? 4 : v < .05 ? 3 : 2));
  /* 몇 개를 보내야 한 개쯤 건너는지에 맞춰 1,000개, 1만 개, 10만 개, 100만 개로 말한다 */
  const cnt = s => { const p = M.pass(s.L, s.U), k = clamp(Math.ceil(-Math.log10(p) - .02), 3, 6); return `${['1,000', '1만 ', '10만 ', '100만 '][k - 3]}개에 ${num(p * 10 ** k)}개쯤`; };
  const beyond = {
    k: '벽 너머', nick: '벽 너머의 전자', s: {L: .3, U: 2}, b: {L: .3, U: 2}, act: 'L', cols: '1fr 1.15fr 1.15fr',
    n: {
      L: {i: 1, at: [0, 0], n: '벽의 두께', u: 'nm', d: 1, min: .1, max: 1, step: .1, c: WALL, t: WALLT, tag: () => ''},
      U: {i: 1, at: [0, 1], n: '벽의 높이', u: 'eV', d: 1, min: 1.5, max: 3, step: .5, c: HIGH, tag: () => ''},
      A: {at: [1, .5], n: '벽 끝에 남은 파동', u: '%', d: 1, fmt: pct, c: WAVE, f: A1, tag: () => '', hi: () => 100, e: () => '벽에 들어갈 때를 100%로 봐요'},
      P: {at: [2, .5], n: '통과할 확률', u: '%', d: 1, fmt: pct, c: OUT, f: P1, tag: () => '', hi: () => 100, e: cnt},
    },
    l: [['L', 'A', '두꺼울수록 줄어요'], ['U', 'A', '높을수록 줄어요'], ['A', 'P', '제곱한 만큼']],
    steps: [
      {
        k: '예상', h: '넘을 수 없는 벽으로<br>전자를 보내면 어떻게 될까요?', p: '전자가 가진 에너지는 벽을 넘는 데 필요한 것의 절반뿐이에요. 전자 1,000개를 하나씩 보내 봐요.',
        s: {L: .3, U: 2}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['모두 되돌아온다', '몇 개는 벽 너머에 있다', '벽을 부수고 다 지나간다'],
        a: {h: '대부분 되돌아오지만<br>몇 개는 벽 너머에 있어요', show: [], ui: {run: 1}, p: ['공이라면 그럴 거예요. 전자는 여섯에 하나꼴로 벽 너머에서 발견돼요.', '맞아요. 벽은 멀쩡한데 여섯에 하나꼴로 벽 너머에서 발견돼요.', '벽은 부서지지 않아요. 그런데도 여섯에 하나꼴로 너머에서 발견돼요.']},
        go: '공도 그럴까요?',
      },
      {
        k: '공', h: '공은 에너지가 모자라면<br>언제나 되돌아와요', p: '공은 가진 에너지만큼만 올라갈 수 있어요. 점선보다 높은 언덕은 몇 번을 굴려도 넘지 못해요. 우리에게 익숙한 세상의 규칙이에요.',
        s: {L: .3, U: 2}, show: [], lit: [], fix: 1, ui: {hill: 1},
      },
      {
        k: '파동', h: '확률 파동은 벽 안에서<br>급히 줄지만 0은 아니에요', p: '전자가 어디에서 발견될지는 확률 파동이 정해요. 얇은 벽에서는 파동이 다 사라지기 전에 벽이 끝나고, 너머로 작은 파동이 이어져요. 되돌아온 파동은 빼고 그렸어요.',
        s: {L: .3, U: 2}, show: ['A'], lit: ['L', 'A'], fix: 1, ui: {wave: 1, left: 1, tag: 1},
      },
      {
        k: '확률', h: '너머에 남은 파동이<br>발견될 확률이 돼요', p: '남은 높이 41%를 제곱하면 17%예요. 전자가 쪼개져 조금만 건너가는 것이 아니에요. 1,000개 가운데 169개쯤이 통째로 너머에서 발견돼요.',
        s: {L: .3, U: 2}, show: ['A', 'P'], lit: ['A', 'P'], fix: 1, ui: {run: 1, tag: 1},
      },
      {
        k: '에너지', h: '벽을 뚫지도 않고<br>에너지를 빌리지도 않아요', p: '너머에서 발견된 전자의 에너지는 처음과 똑같아요. 그래서 물결 하나의 길이도 같아요. 작아진 것은 발견될 확률뿐이에요. 이것을 <b>터널 효과</b>라고 해요.',
        s: {L: .3, U: 2}, show: ['A', 'P'], lit: ['P'], fix: 1, ui: {wave: 1, same: 1},
      },
      {
        k: '두께', h: '0.1 nm만 두꺼워져도<br>셋에 하나로 줄어요', p: '0.1 nm는 가장 작은 원자만 한 길이예요. 그만큼만 두꺼워져도 건너는 전자가 크게 줄어요. 그래서 큰 물체의 세상에서는 이런 일을 볼 수 없어요.',
        s: {L: .5, U: 2}, b: {L: .3, U: 2}, show: ['A', 'P'], lit: ['L', 'A', 'P'], fix: 1, ui: {three: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.L, 1)} nm 벽에서는<br>${cnt(s).replace('개에 ', '개 가운데 ')} 건너요`, p: '벽의 두께와 높이를 바꿔 보세요. 전자의 에너지는 1 eV, 벽은 반듯한 네모라고 정한 모형이에요.',
        s: {L: .3, U: 2}, ui: {run: 1, tag: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1,000개 가운데 60개쯤만<br>건너는 두께를 맞추세요', p: '벽의 높이는 2 eV예요. 0.3 nm일 때는 169개였어요. 벽의 오른쪽 면을 끌고 확인을 눌러 보세요.',
            s: {L: .8, U: 2}, b: {L: .3, U: 2}, show: [], fix: ['U'], ui: {wave: 1, tag: 1, k: 1}, after: {run: 1, wave: 0, k: 0}, then: m => { m.t = 0; }, btn: '확인', ok: ({s}) => P1(s) > 5 && P1(s) < 8,
            yes: '맞았어요.<br>0.4 nm예요', yp: '0.1 nm 두꺼워질 때마다 셋에 하나쯤으로 줄어요. 169개에서 한 번 줄면 64개쯤이에요.',
            no: ({s}) => `${cnt(s)} 건너요. ${P1(s) > 7 ? '벽을 더 두껍게 해 보세요.' : '벽을 더 얇게 해 보세요.'}`,
          },
          {
            h: '야구공은 왜 벽 너머에서<br>발견되지 않을까요?', p: '야구공도 양자 세계의 규칙을 따라요. 그런데 이런 일을 본 사람은 없어요.',
            s: {L: .3, U: 2}, b: {L: .3, U: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {brick: 1}, after: {brick: 2}, ask: ['너무 무거워서', '너무 단단해서', '둥근 모양이라서'], ok: 0,
            yes: '맞았어요.<br>너무 무거워요', yp: '무거울수록 확률 파동이 벽 안에서 훨씬 빨리 줄어요. 확률이 0은 아니지만, 우주의 나이만큼 던져도 볼 수 없을 만큼 작아요.',
            why: ['', '단단해서 벽에 부딪치는 것은 맞아요. 그런데 전자도 벽을 부수지 않았어요. 전자와 공은 무엇이 가장 크게 다른가요?', '모양은 상관없어요. 전자와 공은 무엇이 가장 크게 다른가요?'],
          },
          {
            h: '태양 속 양성자는 서로 밀어내요<br>어떻게 합쳐질까요?', p: '태양의 중심은 약 1,500만 도예요. 그래도 양성자가 밀어내는 힘의 벽을 넘기에는 에너지가 모자라요.',
            s: {L: .3, U: 2}, b: {L: .3, U: 2}, show: [], lit: [], fix: 1, keep: 1, ui: {sun: 1}, after: {sun: 2}, then: m => { m.t = 0; }, ask: ['터널 효과로 만난다', '태양이 벽을 없애 준다', '전기를 잠깐 잃는다'], ok: 0,
            yes: '맞았어요.<br>벽 너머에서 만나요', yp: '한 번 부딪쳐서 합쳐질 확률은 몹시 작아요. 그래도 양성자가 아주 많아서 태양은 꾸준히 빛나요. 우리가 받는 햇빛도 터널 효과 덕분이에요.',
            why: ['', '밀어내는 힘은 그대로 있어요. 벽이 있어도 너머에서 발견되는 일이 있었지요?', '양성자의 전기는 사라지지 않아요. 벽이 있어도 너머에서 발견되는 일이 있었지요?'],
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'L', x: G.xw + m.s.L * G.nm, y: G.base - G.ev * .28, r: 36}]; },
    pull(m, id, x) { const G = geo(m), v = clamp(round((x - G.xw) / G.nm * 10) / 10, .1, 1); if (v !== m.s.L) { m.set({L: v}, 'L'); m.t = 0; } },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), px = small ? 13 : 16;
      room(g, w, h, m);
      if (ui.three) return threeWalls(g, w, h, m);
      if (ui.brick) return brickWall(g, w, h, m, ui.brick > 1);
      if (ui.sun) return sun(g, w, h, m, ui.sun > 1);
      if (ui.hill) return hillScene(g, w, h, m, G);
      ground(g, m, G);
      const L = s.L, U = s.U, W = wall(g, m, G, L, U, {tag: ui.tag});
      eline(g, m, G, ui.same && small ? '' : undefined);
      if (ui.first) {
        const x = mix(G.x0, G.xw, .5) + (still ? 0 : sin(m.t * 1.6) * (small ? 8 : 18)); electron(g, x, G.yE, small ? 11 : 20); pen.arrow(g, x + (small ? 16 : 30), G.yE, x + (small ? 42 : 86), G.yE, EL, small ? 3 : 5);
        pen.text(g, '?', (W.x + W.wd + G.x1) / 2, G.yE, small ? 30 : 56, {halo: 0, w: 600, c: C.soft}); pen.text(g, '벽', W.x + W.wd / 2, W.y - (small ? 12 : 18), small ? 14 : 18, {halo: 0, w: 600, c: WALLT});
        return;
      }
      if (ui.wave) {
        drawWave(g, m, G, L, U, still ? .6 : m.t * 2.6, {left: ui.left});
        if (ui.same) {
          const lam = LAM * G.nm, y = G.yE + G.a0 + (small ? 12 : 22), xe = W.x + W.wd, a = G.xw - lam - (small ? 6 : 24), b = xe + (small ? 8 : 34);
          for (const x of [a, b]) { pen.span(g, x, y, x + lam, y, HIGH, small ? 2 : 3, small ? 5 : 8); pen.chip(g, small ? '1.2 nm' : '물결 하나 1.2 nm', x + lam / 2, y + (small ? 1 : 0), small ? 13 : 15, {c: HIGH, W: w}); }
          pen.chip(g, small ? '에너지 1 eV' : '전자의 에너지 1 eV', a + lam / 2, G.yE - G.a0 - (small ? 14 : 24), px, {c: EL, W: w}); pen.chip(g, small ? '똑같이 1 eV' : '너머에서도 똑같이 1 eV', b + lam / 2, G.yE - G.a0 - (small ? 14 : 24), px, {c: EL, W: w});
        }
      } else {
        const P = M.pass(L, U), slow = m.t / T1, k = floor(slow), u = still ? .95 : slow % 1, n = still ? 1000 : min(1000, k + (u > .84 ? 1 : 0) + (m.t > T1 * 3 ? floor((m.t - T1 * 3) * 90) : 0)), i = still ? 1 : max(0, n - (u > .84 ? 1 : 0));
        packet(g, m, G, L, U, u, roll(m.t > T1 * 3 ? k : i) < P);
        tally(g, m, G, n, through(n, P));
      }
      for (const k of beyond.knobs(m)) pen.knob(g, k.x, k.y, WALL, 0, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ── 2. 원자 보기 ── */
  const GOLD = '#e2b04a', RAISED = '#8d86d6', GR = .15, I0 = 1;
  const cur = s => M.current(M.gap(s.x, s.z));
  const nA = v => (v >= 10 ? num(v) : v >= 1 ? trim(v, 1) : v >= .001 ? String(+v.toPrecision(1)) : '0.001보다 작음');
  const G2 = m => {
    const {w, h, A, small, ui} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), W = x1 - x0, nm = W / (M.WIDE + .3), plot = ui.plot ? (small ? 58 : 100) : 0, y0 = h - plot - (small ? 26 : ui.plot ? 32 : 62);
    return {x0, x1, W, nm, y0, X: x => x0 + (x + .15) * nm, Y: z => y0 - z * nm, plot};
  };
  const clip = (g, G, y, h, f) => { g.save(); g.beginPath(); g.rect(G.x0, y, G.W, h); g.clip(); f(); g.restore(); };
  const atoms = (g, m, G, o = {}) => {
    const {small, h} = m, r = GR * G.nm, bot = G.plot ? h - G.plot - (small ? 4 : 10) : h;
    clip(g, G, 0, bot, () => {
      for (let k = 2; k >= 1; k--) for (let i = -1; i < 14; i++) { g.save(); g.globalAlpha *= k > 1 ? .28 : .5; pen.ball(g, G.X(i * .3 + (k % 2) * .15), G.Y(-.07 - k * .26), r, GOLD); g.restore(); }
      M.ATOMS.forEach(c => { if (abs(c - M.HOLE) > 1e-6) pen.ball(g, G.X(c), G.Y(-.07), r, GOLD); });
      pen.ball(g, G.X(M.EXTRA), G.Y(.13), r, RAISED);
    });
    if (o.names) { pen.chip(g, '솟은 원자', G.X(M.EXTRA) + (small ? 22 : 46), G.Y(.17), small ? 13 : 15, {al: 'left', c: '#5e52c4', W: m.w}); pen.chip(g, '빠진 자리', G.X(M.HOLE), G.Y(-.06), small ? 13 : 15, {c: WALLT, W: m.w}); }
  };
  /* 바늘. 끝 원자의 맨 아래가 (x, y) */
  const tip = (g, m, x, y, r, top) => {
    const c = '#7c8a98', s = g.createLinearGradient(x - r * 5, 0, x + r * 5, 0); s.addColorStop(0, '#8795a3'); s.addColorStop(.4, '#e6ecf1'); s.addColorStop(1, '#66747f');
    const yb = y - r * 5.2, yt = min(top, yb - r * .8), wd = r * 2.5 + (yb - yt) * .22; pen.area(g, [[x - r * 2.5, yb], [x + r * 2.5, yb], [x + r * 2.5 + (yb - yt) * .22, yt], [x - r * 2.5 - (yb - yt) * .22, yt]], s);
    for (const q of [-2, -.67, .67, 2]) pen.ball(g, x + q * r, y - r * 5.1, r, c); for (const q of [-1, 1]) pen.ball(g, x + q * r, y - r * 2.9, r, c); pen.ball(g, x, y - r, r, '#5d6c7a');
    if (yt === top) pen.box(g, x - wd - r * .7, yt - r * .9, wd * 2 + r * 1.4, r, r * .3, '#4d5b67');
  };
  /* 건너오는 전자: 전류가 10배면 눈에 띄게 많아진다 */
  const jump = (g, m, x, ya, yb, I, r) => {
    const n = clamp(round(3 + 2.6 * Math.log10(max(I, 1e-3))), I > .05 ? 1 : 0, 10), t = still ? .3 : m.t;
    if (yb > ya) glow(g, x, (ya + yb) / 2, r * 3.4, '70,140,255', clamp(.12 + .14 * Math.log10(max(I, .01)) + .2, .04, .6));
    for (let i = 0; i < n; i++) { const u = (t * 1.1 + i / n) % 1; pen.dot(g, x + sin(i * 2.4) * r * .8, mix(ya, yb, u), max(2, r * .24), EL); }
  };
  const tipAt = (g, m, G, x, z, o = {}) => {
    const r = .09 * G.nm, X = G.X(x), y = G.Y(z), ys = G.Y(M.surface(x));
    clip(g, G, 0, m.h, () => { if (!o.off) jump(g, m, X, y, ys, M.current(M.gap(x, z)), r); tip(g, m, X, y, r, m.A.y0 + (m.small ? 6 : 22)); });
    return {X, y, ys, r};
  };
  /* 같은 시간에 건너온 전자로 견주기 */
  const threeTips = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), gap = small ? 8 : 20, cw = (x1 - x0 - gap * 2) / 3, y0 = A.y0 + (small ? 0 : 12), y1 = h - (small ? 4 : 14), H = y1 - y0, px = small ? 13 : 16, nm = small ? 92 : 190;
    [.7, .6, .5].forEach((d, i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, ys = y0 + H * .55, n = [1, 10, 100][i], ro = GR * nm;
      card(g, x, y0, cw, H, small ? 8 : 12);
      g.save(); g.beginPath(); g.rect(x + 2, y0 + 2, cw - 4, H * .55 + ro * .9); g.clip();
      for (let k = -3; k <= 3; k++) pen.ball(g, cx + k * 2 * ro, ys + ro, ro, GOLD);
      jump(g, m, cx, ys - d * nm, ys, 10 ** (i - 1), .09 * nm); tip(g, m, cx, ys - d * nm, .09 * nm, y0 - 10); g.restore();
      const sx = cx + (small ? 24 : 58); pen.span(g, sx, ys - d * nm, sx, ys, HIGH, small ? 1.8 : 2.5, small ? 4 : 6); pen.chip(g, `${num(d, 1)}${small ? '' : ' nm'}`, sx, ys - d * nm / 2, small ? 13 : 15, {c: HIGH, W: w});
      const top = ys + ro * .9 + (small ? 8 : 18), bh = y1 - top - (small ? 26 : 42), cols = small ? 10 : 20, s = min((cw - 16) / cols, bh / (100 / cols)), gx = cx - s * cols / 2;
      for (let k = 0; k < 100; k++) pen.dot(g, gx + (k % cols + .5) * s, top + (floor(k / cols) + .5) * s, s * (k < n ? .36 : .14), k < n ? EL : '#dbe2ec');
      pen.text(g, `${['0.1', '1', '10'][i]} nA`, cx, y1 - (small ? 13 : 22), small ? 15 : 19, {halo: 0, w: 600, c: OUT});
    });
  };
  /* 위에서 본 원자 지도 */
  let map = null;
  const MW = 3.6, MH = 1.9, ROWS = 26;
  const mapPic = () => {
    if (map) return map;
    const A = 288, B = 152, cv = Object.assign(document.createElement('canvas'), {width: A, height: B}), g = cv.getContext('2d'), im = g.createImageData(A, B), dy = .26, list = [];
    for (let j = -1; j < 9; j++) for (let i = -1; i < 14; i++) { const x = i * .3 + (j & 1 ? .15 : 0), y = .06 + j * dy; if (!(j === 2 && i === 9)) list.push([x, y, 1]); }
    /* 위에 얹힌 원자들로 쓴 글자 ㄱ */
    for (const [i, j] of [[3, 2], [4, 2], [5, 2], [6, 2], [6, 3], [6, 4], [6, 5]]) list.push([i * .3 + (j & 1 ? .15 : 0), .06 + j * dy, 2]);
    const st = [[0, [38, 24, 66]], [.3, [104, 52, 118]], [.55, [206, 104, 70]], [.8, [248, 196, 92]], [1, [255, 250, 226]]];
    for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) {
      const x = a / A * MW, y = b / B * MH; let z = 0;
      for (const q of list) { const d2 = (x - q[0]) ** 2 + (y - q[1]) ** 2; if (d2 < .16) z += q[2] > 1 ? .62 * exp(-d2 / .0225) : .42 * exp(-d2 / .0125); }
      z = clamp(z, 0, 1); let k = 1; while (z > st[k][0]) k++; const u = (z - st[k - 1][0]) / (st[k][0] - st[k - 1][0]), o = (b * A + a) * 4;
      for (let c = 0; c < 3; c++) im.data[o + c] = mix(st[k - 1][1][c], st[k][1][c], u); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return (map = cv);
  };
  const mapScene = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 4 : 16), H = h - y0 - (small ? 26 : 56), W = min(x1 - x0, H * MW / MH), hh = W * MH / MW, x = (x0 + x1 - W) / 2, T = 13, t = still ? T : m.t % (T + 5), p = clamp(t / T, 0, 1) * ROWS, row = min(ROWS - 1, floor(p)), f = p >= ROWS ? 1 : p % 1, cv = mapPic();
    g.save(); g.shadowColor = 'rgba(40,30,80,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.box(g, x - 5, y0 - 5, W + 10, hh + 10, 8, '#241a3c'); g.restore();
    const part = (r, k) => { const sh = cv.height / ROWS; if (k > 0) g.drawImage(cv, 0, r * sh, cv.width * k, sh, x, y0 + r * hh / ROWS, W * k, hh / ROWS + .6); };
    if (p >= ROWS) g.drawImage(cv, x, y0, W, hh); else { if (row) g.drawImage(cv, 0, 0, cv.width, row * cv.height / ROWS, x, y0, W, row * hh / ROWS + .6); part(row, f); }
    if (p < ROWS) { const tx = x + W * f, ty = y0 + (row + .5) * hh / ROWS; pen.line(g, [[x, ty], [tx, ty]], 'rgba(255,255,255,.7)', 1.5); tip(g, m, tx, ty, small ? 4 : 7, ty - (small ? 60 : 110)); }
    pen.text(g, small ? '밝을수록 높은 자리' : '밝을수록 높은 자리예요. 원자를 한 줄로 얹어 ㄱ을 썼어요', (x0 + x1) / 2, y0 + hh + (small ? 15 : 28), small ? 13 : 16, {halo: 0, c: C.soft});
  };
  /* 전류의 기록: 원자와 같은 가로 자리에 그린다 */
  const plotI = (g, m, G, z, x) => {
    const {small, h} = m, y1 = h - (small ? 6 : 14), H = G.plot - (small ? 8 : 22), y0 = y1 - H, top = Math.log10(M.current(M.gap(M.EXTRA, z))) + .1, low = Math.log10(M.current(M.gap(M.HOLE, z))) - .1, P = [];
    card(g, G.x0, y0, G.W, H, small ? 6 : 10);
    for (let q = 0; q <= x + 1e-6; q += .02) P.push([G.X(q), y1 - 6 - (Math.log10(M.current(M.gap(q, z))) - low) / (top - low) * (H - 12)]);
    if (P.length > 1) pen.line(g, P, OUT, small ? 2.2 : 3.4);
    if (P.length) pen.dot(g, ...P[P.length - 1], small ? 4 : 6, OUT);
    pen.text(g, '전류', G.x0 + (small ? 6 : 12), y0 + (small ? 11 : 18), small ? 13 : 15, {al: 'left', w: 600, c: OUT});
  };
  const SCAN = 9, sweep = t => { const u = t % (SCAN + 2.5); return min(1, u / SCAN) * M.WIDE; };
  const BINS = 73, near1 = s => { const I = cur(s); return I > .33 && I < 3; };
  const chips = (g, w, h, m, open) => {
    /* 반도체 스위치 둘: 두꺼운 절연막과 얇은 절연막 */
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 24), gap = small ? 10 : 28, cw = (x1 - x0 - gap) / 2, y0 = A.y0 + (small ? 2 : 14), H = h - y0 - (small ? 26 : 50), px = small ? 13 : 16;
    [0, 1].forEach(i => {
      const x = x0 + i * (cw + gap), ox = H * (i ? .06 : .2), gy = y0 + H * .17, gh = H * .2, oy = gy + gh, sy = oy + ox, r = small ? 5 : 9;
      card(g, x, y0, cw, H, small ? 8 : 12);
      g.save(); g.beginPath(); g.rect(x, y0, cw, H - 1); g.clip();
      pen.box(g, x + cw * .2, gy, cw * .6, gh, 4, '#9aa8b5'); 
      pen.box(g, x + cw * .2, oy, cw * .6, ox, 0, '#f0b06e'); pen.box(g, x + 6, sy, cw - 12, y0 + H - sy - 6, 6, '#c9d9f2');
      for (let k = 0; k < 9; k++) { const u = still ? .4 : (m.t * .5 + k * .37) % 1; electron(g, x + cw * (.14 + k * .09) + (still ? 0 : sin(m.t * 2 + k * 2) * 4), sy + r + 6 + (k % 3) * r * 2.1, r); if (open && i && k % 3 === 0) electron(g, x + cw * (.3 + k * .06), mix(sy + r, oy - gh * .32, u), r * .85); }
      g.restore();
      pen.text(g, '금속', x + cw * .5, gy + gh * .24, px, {halo: 0, w: 600, c: '#26333d'});
      pen.text(g, '절연막', x + cw * .2 - 4, oy + ox / 2, 13, {al: 'right', halo: 0, w: 600, c: WALLT});
      pen.text(g, i ? (open ? '얇으면 새어 나가요' : '얇은 절연막') : '두꺼운 절연막', x + cw / 2, y0 + H + (small ? 14 : 26), px, {halo: 0, w: 600, c: i && open ? BAD : C.ink});
    });
  };
  const flash = (g, w, h, m, open) => {
    /* 절연막에 둘러싸인 방에 든 전자 */
    const {small, A} = m, cx = (A.x0 + w) / 2, H = h - A.y0 - (small ? 10 : 34), y0 = A.y0 + (small ? 4 : 16), W = min(w - A.x0 - (small ? 12 : 40), H * 1.7), x = cx - W / 2, px = small ? 13 : 16, r = small ? 7 : 13;
    card(g, x, y0, W, H, small ? 8 : 14);
    pen.box(g, x + W * .1, y0 + H * .1, W * .8, H * .15, 4, '#9aa8b5'); pen.text(g, '금속', cx, y0 + H * .175, px, {halo: 0, w: 600, c: '#26333d'});
    pen.box(g, x + W * .1, y0 + H * .25, W * .8, H * .47, 0, '#f4c08a'); pen.box(g, x + W * .1, y0 + H * .72, W * .8, H * .2, 4, '#c9d9f2'); pen.text(g, '반도체', cx, y0 + H * .82, px, {halo: 0, w: 600, c: '#26333d'});
    const bx = x + W * .2, by = y0 + H * .37, bw = W * .6, bh = H * .22; pen.box(g, bx, by, bw, bh, 6, '#fffaf0');
    for (let i = 0; i < 8; i++) { const t = still ? i : m.t * (.8 + i * .07) + i * 2.1; electron(g, bx + bw * (.1 + i * .115) + sin(t) * bw * .03, by + bh / 2 + sin(t * 1.7 + i) * (bh / 2 - r - 2), r); }
    pen.text(g, '절연막', x + W * .1 + 6, y0 + H * .31, px, {al: 'left', halo: 0, w: 600, c: WALLT});
    if (open) for (const q of [-1, 1]) { const e = q > 0 ? by + bh : by, d = H * .085, s = g.createLinearGradient(0, e, 0, e + q * d); s.addColorStop(0, 'rgba(160,58,148,.75)'); s.addColorStop(.35, 'rgba(160,58,148,.28)'); s.addColorStop(1, 'rgba(160,58,148,0)'); g.fillStyle = s; g.fillRect(bx + 3, min(e, e + q * d), bw - 6, d); }
    if (open) pen.text(g, small ? '파동이 여기서 사라져요' : '확률 파동이 벽 안에서 다 사라져요', cx, by + bh + H * .105, px, {halo: 0, w: 600, c: '#7d2b73'});
    pen.chip(g, '전원 꺼짐', x + W - (small ? 6 : 14), y0 + (small ? 4 : 8), 13, {al: 'right', c: C.soft, W: w});
  };

  const look = {
    k: '원자 보기', nick: '바늘로 원자 보기', s: {z: .68, x: .6}, b: {z: .68, x: .6}, act: 'z', cols: '1.05fr 1.1fr 1.1fr',
    n: {
      z: {i: 1, at: [0, 0], n: '바늘의 높이', u: 'nm', d: 2, min: .5, max: 1, step: .01, x0: .5, c: EL, tag: () => ''},
      x: {i: 1, at: [0, 1], n: '바늘의 자리', u: 'nm', d: 2, min: 0, max: 3.6, step: .05, x0: 0, c: WALL, t: WALLT, tag: () => ''},
      g: {at: [1, .5], n: '표면과의 사이', u: 'nm', d: 2, c: HIGH, f: s => M.gap(s.x, s.z), tag: () => '', e: () => '이 빈틈이 전자의 벽이에요'},
      I: {at: [2, .5], n: '터널 전류', u: 'nA', d: 2, fmt: nA, c: OUT, f: cur, tag: () => '', e: () => '0.1 nm 벌어지면 10분의 1이 돼요', pic: (g, w, h, m) => (m.ui.hide ? 1 : false)},
    },
    l: [['z', 'g'], ['x', 'g', '아래에 원자가 있으면 좁아져요'], ['g', 'I', '좁을수록 급히 늘어요']],
    steps: [
      {
        k: '예상', h: '바늘이 표면에 닿지 않아도<br>전류가 흐를까요?', p: '끝이 원자 하나만큼 뾰족한 바늘을 금속 표면에 0.6 nm까지 다가가게 했어요. 원자 두세 개쯤 들어갈 빈틈이에요.',
        s: {z: .68, x: .6}, show: [], lit: [], fix: 1, ui: {one: 1}, ask: ['닿아야만 흐른다', '아주 조금 흐른다', '불꽃이 튀며 흐른다'],
        a: {h: '빈틈이 벽인데도<br>전자가 건너와요', show: [], ui: {one: 1, on: 1}, p: ['전선이라면 닿아야 흐르지요. 그런데 이 틈은 확률 파동이 다 사라지지 않을 만큼 좁아요.', '맞아요. 틈이 아주 좁아서 확률 파동이 다 사라지기 전에 건너편에 닿아요.', '불꽃은 훨씬 센 전압에서 튀어요. 이 전자들은 터널 효과로 조용히 건너와요.']},
        go: '더 다가가 볼까요?',
      },
      {
        k: '거리', h: '0.1 nm만 다가가도<br>전류가 10배가 돼요', p: '앞에서 벽이 두꺼워지면 건너는 전자가 급히 줄었지요. 빈틈도 똑같아요. 그래서 이 전류는 아주 작은 높이 차이를 알아채는 자가 돼요.',
        s: {z: .68, x: .6}, b: {z: .78, x: .6}, show: ['g', 'I'], lit: ['z', 'g', 'I'], fix: 1, ui: {three: 1},
      },
      {
        k: '오르내림', h: '옆으로 옮기면 원자 위마다<br>전류가 커져요', p: '바늘의 높이를 그대로 두고 옆으로 훑어요. 솟은 원자 위에서는 틈이 좁아져 전류가 치솟고, 원자가 빠진 자리에서는 뚝 떨어져요. 높낮이는 부풀려 그렸어요.',
        s: {z: .74, x: 0}, b: {z: .74, x: 0}, act: 'x', show: ['g', 'I'], lit: ['x', 'g', 'I'], fix: 1, ui: {plot: 1, scan: 1, names: 1},
      },
      {
        k: '따라가기', h: '전류를 지키며 따라가면<br>원자의 모습이 그려져요', p: '실제 장치는 전류가 늘 1 nA가 되도록 바늘을 올렸다 내렸다 해요. 바늘이 지나간 자취가 곧 원자의 모습이에요.',
        s: {z: .68, x: 0}, b: {z: .68, x: 0}, act: 'x', show: ['g', 'I'], lit: ['z', 'x', 'g', 'I'], fix: 1, ui: {scan: 1, follow: 1},
      },
      {
        k: '지도', h: '한 줄씩 훑으면<br>원자의 지도가 돼요', p: '이 장치를 주사 터널링 현미경(STM)이라고 해요. 바늘로 원자를 옮길 수도 있어서, 1989년에는 원자 35개로 글자를 쓰기도 했어요.',
        s: {z: .68, x: .6}, show: [], lit: [], fix: 1, ui: {map: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({mem}) => { const n = mem && mem.pts ? mem.pts.filter(v => v != null).length : 0; return n >= 66 ? '원자의 모습을<br>모두 그렸어요' : n > 8 ? `원자의 모습을<br>${num(n / BINS * 100)} % 그렸어요` : '바늘을 끌어<br>원자를 그려 보세요'; }, p: '바늘 끝을 끌어 옆으로 옮기세요. 전류가 1 nA쯤 되는 높이에서만 자취가 남아요. 그 높이 가까이에서는 바늘이 살짝 붙어요.',
        s: {z: .8, x: 0}, b: {z: .8, x: 0}, act: 'x', ui: {k: 1, hand: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '가려진 표면에서<br>솟은 원자를 찾아내세요', p: '표면이 보이지 않아요. 바늘을 옆으로 옮기며 전류를 보고, 원자가 솟은 자리에서 확인을 누르세요.',
            s: {z: .95, x: 3.3}, b: {z: .95, x: 3.3}, act: 'x', show: ['I'], fix: ['z'], ui: {k: 1, hide: 1}, after: {hide: 0, k: 0, names: 1}, btn: '확인', ok: ({s}) => abs(s.x - M.EXTRA) < .11,
            yes: '맞았어요.<br>여기예요', yp: '틈이 가장 좁아지는 자리에서 전류가 가장 커요. 보이지 않는 원자를 전류로 본 거예요.',
            no: ({s}) => `여기서는 ${nA(cur(s))} nA예요. 전류가 이보다 훨씬 커지는 자리가 있어요.`,
          },
          {
            h: '반도체의 절연막을 너무 얇게<br>만들면 무슨 일이 생길까요?', p: '절연막은 전자를 막는 벽이에요. 부품을 작게 만들수록 이 막도 얇아져요.',
            s: {z: .68, x: .6}, b: {z: .68, x: .6}, show: [], lit: [], fix: 1, keep: 1, ui: {chip: 1}, after: {chip: 2}, ask: ['꺼 두어도 전자가 샌다', '전자가 더 잘 막힌다', '막에서 빛이 난다'], ok: 0,
            yes: '맞았어요.<br>전자가 새어 나가요', yp: '막이 몇 nm보다 얇으면 터널 효과로 전자가 새요. 전기가 낭비되고 부품이 뜨거워져요. 반도체를 더 작게 만들기 어려운 까닭 가운데 하나예요.',
            why: ['', '벽이 얇아지면 건너는 전자는 어떻게 되었나요?', '빛보다 먼저 살펴볼 것이 있어요. 벽이 얇아지면 건너는 전자는 어떻게 되었나요?'],
          },
          {
            h: '휴대폰 사진은 전원을 꺼도<br>왜 지워지지 않을까요?', p: '플래시 메모리는 절연막으로 둘러싼 작은 방에 전자를 넣어 기억해요. 전자를 넣을 때만 센 전압을 걸어요.',
            s: {z: .68, x: .6}, b: {z: .68, x: .6}, show: [], lit: [], fix: 1, keep: 1, ui: {flash: 1}, after: {flash: 2}, ask: ['벽이 두꺼워 전자가 못 나온다', '전자가 얼어서 멈춘다', '배터리가 몰래 켜져 있다'], ok: 0,
            yes: '맞았어요.<br>벽이 충분히 두꺼워요', yp: '센 전압을 걸면 벽이 얇아진 것과 같아서 전자가 터널 효과로 드나들어요. 전압을 끄면 다시 두꺼운 벽이라 몇 해가 지나도 거의 그대로예요.',
            why: ['', '전자는 방 안에서 여전히 움직이고 있어요. 나오지 못하는 까닭은 무엇일까요?', '전원 없이도 기억해요. 전자를 가두고 있는 것은 무엇일까요?'],
          },
        ],
      },
    ],
    enter(m, st) { Object.assign(m.mem, {pts: Array(BINS).fill(null), last: null}); if (still && st.ui && st.ui.scan) { m.s.x = 2.1; if (st.ui.follow) m.s.z = M.follow(2.1); } if (still && st.ui && st.ui.hand) for (let i = 0; i < 24; i++) m.mem.pts[i] = M.follow(i * .05); },
    touch() {},
    tick(m, e) {
      const {ui, s, mem} = m;
      if (ui.scan && !m.tw && !still && e) { s.x = sweep(max(0, m.t - .7)); if (ui.follow) s.z = M.follow(s.x); m.dirty = true; }
      if (ui.hand && mem.pts && !m.tw) {
        /* 전류가 알맞은 자리만 자취로 남긴다 */
        if (near1(s)) { const i = clamp(round(s.x / .05), 0, BINS - 1), a = mem.last; if (a && a.i !== i && abs(a.i - i) < 16) for (let k = 1; k <= abs(a.i - i); k++) { const j = a.i + (i > a.i ? k : -k); mem.pts[j] = M.follow(j * .05); } if (mem.pts[i] == null) m.dirty = true; mem.pts[i] = s.z; mem.last = {i}; } else mem.last = null;
      }
    },
    knobs(m) { if (!m.ui.k) return []; const G = G2(m); return [{id: 'tip', x: G.X(m.s.x), y: G.Y(m.s.z) - .36 * G.nm, r: 44}]; },
    pull(m, id, px, py) {
      const G = G2(m), x = clamp(round((px - G.x0) / G.nm / .05 - 3) * .05, 0, M.WIDE);
      if (m.ui.hide) { m.set({x}, 'x'); return; }
      let z = clamp((G.y0 - py) / G.nm - .36, max(.5, M.surface(x) + .33), 1); const f = M.follow(x); if (abs(z - f) < (m.small ? .09 : .06)) z = f;
      m.set({x, z: round(z * 1000) / 1000}, 'x');
    },
    draw(g, w, h, m) {
      const {s, ui, small, mem} = m, G = G2(m), px = small ? 13 : 16;
      room(g, w, h, m, '#eaf0f8', '#fbfcff');
      if (ui.three) return threeTips(g, w, h, m);
      if (ui.map) return mapScene(g, w, h, m);
      if (ui.chip) return chips(g, w, h, m, ui.chip > 1);
      if (ui.flash) return flash(g, w, h, m, ui.flash > 1);
      if (ui.hide) {
        const t = tipAt(g, m, G, s.x, s.z, {off: 1}); pen.box(g, G.x0, G.Y(.4), G.W, h - G.Y(.4) - (small ? 4 : 14), small ? 8 : 14, '#8fa0b3');
        for (let i = 0; i < 7; i++) pen.text(g, '?', G.x0 + G.W * (i + .5) / 7, (G.Y(.4) + h) / 2 - 4, small ? 24 : 44, {halo: 0, w: 600, c: 'rgba(255,255,255,.55)'});
        const I = cur(s), k = clamp((Math.log10(I) + 3.6) / 3, .03, 1), bx = t.X + (s.x > 1.8 ? -1 : 1) * (small ? 58 : 100), bh = small ? 46 : 100, by = G.Y(.52); pen.box(g, bx - 6, by - bh, small ? 10 : 14, bh, 4, '#dbe3ec'); pen.box(g, bx - 6, by - bh * k, small ? 10 : 14, bh * k, 4, OUT); pen.chip(g, `전류 ${nA(I)}${I >= .001 ? ' nA' : ''}`, bx, by - bh - (small ? 12 : 18), small ? 13 : 16, {c: OUT, W: w});
      } else {
        atoms(g, m, G, {names: ui.names});
        /* 자취 */
        if (ui.follow) { const P = []; for (let q = 0; q <= s.x + 1e-6; q += .02) P.push([G.X(q), G.Y(M.follow(q))]); if (P.length > 1) pen.line(g, P, EL, small ? 2.4 : 4); }
        if (ui.hand && mem.pts) { let P = []; for (let i = 0; i <= BINS; i++) { const v = mem.pts[i]; if (v != null) P.push([G.X(i * .05), G.Y(v)]); if (v == null && P.length) { if (P.length > 1) pen.line(g, P, EL, small ? 2.4 : 4); else pen.dot(g, ...P[0], small ? 2 : 3, EL); P = []; } } }
        const t = tipAt(g, m, G, s.x, s.z, {off: ui.one && !ui.on}), I = cur(s), side = s.x > 2.4 ? -1 : 1, bx = t.X + side * (small ? 26 : 56), al = side > 0 ? 'left' : 'right';
        if (ui.one) { const x = t.X + (small ? 26 : 56); pen.span(g, x, t.y, x, t.ys, HIGH, small ? 2 : 3, small ? 5 : 8); pen.chip(g, '0.6 nm', x + (small ? 8 : 14), (t.y + t.ys) / 2, px, {al: 'left', c: HIGH, W: w}); pen.chip(g, ui.on ? '전자가 건너와요' : '빈틈', G.X(2.3), (t.y + t.ys) / 2, px, {c: ui.on ? EL : C.soft, W: w}); }
        else if (!ui.names || ui.plot) { const ok = ui.hand && near1(s); pen.chip(g, `${nA(I)}${I >= .001 ? ' nA' : ''}`, bx, t.y - (small ? 12 : 26), px, {al, c: ui.hand ? (ok ? OUT : BAD) : OUT, W: w}); if (ui.hand && !ok) pen.chip(g, I > 1 ? '너무 가까워요' : '너무 멀어요', bx, t.y - (small ? 34 : 58), px, {al, c: BAD, W: w}); }
        if (ui.plot) plotI(g, m, G, s.z, s.x);
        if (ui.follow) pen.text(g, small ? '바늘의 자취' : '바늘이 지나간 자취', G.X(.02), G.Y(.68) - (small ? 14 : 22), px, {al: 'left', w: 600, c: EL});
      }
      for (const k of look.knobs(m)) pen.knob(g, k.x, k.y, EL, ui.hide ? 0 : null, m.hot === k.id || m.hold === k.id, small ? 11 : 15);
    },
  };
  Flow.add('E33-01', {parts: [beyond, look]});
})();
