/* X13-03 은하의 회전 속력: ① 땅속으로 내려가며 안쪽에 남은 질량만 당기는 것 보기 ② 나선 은하 NGC 3198 의 별이 도는 속력으로 보이지 않는 질량 재기.
   지구와 은하는 한 화면 안에서 같은 비율, 승강기 · 캡슐 · 위성 · 별은 크게 그렸다. 은하는 1초에 1억 년씩 감았다. 관측값과 계산은 X13-03-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X13_03;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2} = Math, TAU = 2 * PI;
  const DEP = C.blue, IN = '#a8541a', GR = C.plum, SHELL = '#8a94a0', SEEN = C.orange, SEENT = C.orangeT, DARK = '#5b4fb5', VEL = C.blue, GREY = '#76838f';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const th = v => num(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,50,80,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const clip = (g, b, small) => { g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, small ? 8 : 12); g.clip(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c);
  };
  const split = (m, q) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 6), hh = h - y0 - (small ? 8 : 22), W = x1 - x0, gap = small ? 6 : 14, pw = W * q - gap / 2; return [{x: x0, y: y0, w: pw, h: hh}, {x: x0 + pw + gap, y: y0, w: W - pw - gap, h: hh}]; };
  /* 그래프 틀. o: x1, y1 끝 값, xs, ys 눈금, xn, yn 축 이름, xc, yc 색 */
  const plot = (g, m, Q, o) => {
    const {small} = m, px = small ? 13 : 15, l = Q.x + (small ? o.l || 32 : 56), r = Q.x + Q.w - (small ? 12 : 26), t = Q.y + (small ? 28 : 52), b = Q.y + Q.h - (small ? 38 : 58), x0 = o.x0 || 0, X = v => l + (r - l) * (v - x0) / (o.x1 - x0), Y = v => b - (b - t) * v / o.y1;
    if (!g) return {X, Y, l, r, t, b}; if (!o.bare) sheet(g, Q, small);
    for (const v of o.ys) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#e6eaf0', 1.2); pen.text(g, `${v}`, l - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of o.xs) { pen.line(g, [[X(v), t - 4], [X(v), b]], '#eef1f5', 1.2); pen.text(g, o.xf ? o.xf(v) : `${v}`, X(v), b + (small ? 11 : 16), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[l, t - 6], [l, b], [r + 4, b]], '#8b97a2', 1.8);
    pen.text(g, o.yn, Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: o.yc}); pen.text(g, o.xn, r + (small ? 5 : 6), Q.y + Q.h - (small ? 11 : 18), px, {al: 'right', halo: 0, w: 600, c: o.xc});
    return {X, Y, l, r, t, b};
  };
  const line = (g, K, f, a, z, c, w, dash, n = 90) => { const L = []; for (let i = 0; i <= n; i++) { const x = a + (z - a) * i / n; L.push([K.X(x), K.Y(f(x))]); } pen.line(g, L, c, w, dash); };

  /* ══ 1. 땅속 ══ */
  const rOf = s => M.R - s.d, IQ = s => M.inside(rOf(s), s.c), GQ = s => M.grav(rOf(s), s.c), KG = 50;
  const soil = (g, w, h) => pen.fade(g, 0, 0, w, h, '#dbeaf6', '#f8f4ec');
  const GRAIN = Array.from({length: 130}, (_, i) => [sqrt((i + .5) / 130), i * 2.39996, i % 5 ? 1 : 1.8]);
  /* 지구의 단면. r 은 지금 자리(km): 바깥 껍질은 흐려지고 안쪽 공만 진하다 */
  const globe = (g, m, G, kind, o = {}) => {
    const {small} = m, {cx, cy, R} = G, s = g.createRadialGradient(cx, cy, R, cx, cy, R * 1.12); s.addColorStop(0, 'rgba(120,180,235,.55)'); s.addColorStop(1, 'rgba(120,180,235,0)'); pen.dot(g, cx, cy, R * 1.12, s);
    pen.dot(g, cx, cy, R, '#6a9c5a'); const q = R - (small ? 2.4 : 4), mt = g.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R); mt.addColorStop(0, kind ? '#e2925a' : '#dcae7d'); mt.addColorStop(1, kind ? '#c06c3c' : '#c08a57'); pen.dot(g, cx, cy, q, mt);
    for (const [a, b, z] of GRAIN) pen.dot(g, cx + cos(b) * a * q * .97, cy + sin(b) * a * q * .97, small ? z * .7 : z, 'rgba(90,45,15,.28)');
    if (kind) { const c = R * M.CORE / M.R, u = g.createRadialGradient(cx, cy, 0, cx, cy, c); u.addColorStop(0, '#ffe9a6'); u.addColorStop(.5, '#f7bf4a'); u.addColorStop(1, '#e88f2c'); pen.dot(g, cx, cy, c, u); }
    if (o.r != null) { const k = clamp(o.r / M.R, 0, 1) * R; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.arc(cx, cy, k, 0, TAU, true); g.fillStyle = 'rgba(247,248,250,.66)'; g.fill(); ring(g, cx, cy, k, IN, small ? 1.8 : 2.8, [6, 5]); ring(g, cx, cy, R, SHELL, small ? 1.4 : 2); }
  };
  const shaft = (g, G, y1, y2, small) => { const w = small ? 7 : 12; g.fillStyle = '#4a3a30'; g.fillRect(G.cx - w / 2, y1, w, y2 - y1); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(G.cx - w / 2, y1, w * .3, y2 - y1); };
  const tower = (g, G, small) => { const z = small ? .55 : 1, y = G.cy - G.R; pen.line(g, [[G.cx - 13 * z, y + 2], [G.cx - 3 * z, y - 26 * z], [G.cx + 3 * z, y - 26 * z], [G.cx + 13 * z, y + 2]], '#5d6b78', 2.6 * z); pen.line(g, [[G.cx - 9 * z, y - 9 * z], [G.cx + 9 * z, y - 9 * z]], '#5d6b78', 2 * z); pen.dot(g, G.cx, y - 27 * z, 4.6 * z, '#3f4b56'); };
  const lift = (g, G, r, small) => { const y = G.cy - G.R * r / M.R, a = small ? 7 : 12, b = small ? 10 : 17; pen.line(g, [[G.cx, G.cy - G.R - (small ? 14 : 26)], [G.cx, y]], '#2f3a44', small ? 1 : 1.6); pen.box(g, G.cx - a - 2, y - b / 2 - 2, a * 2 + 4, b + 4, 3, '#fff'); pen.box(g, G.cx - a, y - b / 2, a * 2, b, 2.5, DEP); pen.box(g, G.cx - a * .6, y - b * .28, a * 1.2, b * .5, 1.5, '#ffe9a8'); return y; };
  /* 사람: 발이 (x, y), 키 s */
  const person = (g, x, y, s, c = '#3f7fc0') => {
    const L = (a, b, k, w) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], k, w * s);
    L([-.09, .03], [-.05, .42], '#2f4256', .12); L([.09, .03], [.05, .42], '#2f4256', .12); L([-.11, .72], [-.2, .46], '#eab98f', .08); L([.11, .72], [.2, .46], '#eab98f', .08); pen.box(g, x - .15 * s, y - .77 * s, .3 * s, .38 * s, .08 * s, c); pen.dot(g, x, y - .89 * s, .115 * s, '#eab98f'); g.beginPath(); g.arc(x, y - .91 * s, .12 * s, PI, 0); g.fillStyle = '#43301f'; g.fill();
  };
  /* 승강기 안: 체중계 위의 50 kg 인 사람 */
  const cabin = (g, m, x, y, w, h, N, o = {}) => {
    const {small} = m, f = y + h - (small ? 26 : 50), k = small ? 78 : 138; g.save(); g.shadowColor = 'rgba(40,50,80,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, small ? 10 : 16, DEP); g.restore(); pen.box(g, x + (small ? 4 : 7), y + (small ? 4 : 7), w - (small ? 8 : 14), h - (small ? 8 : 14), small ? 7 : 11, '#eef4fb');
    g.fillStyle = '#d5dfea'; g.fillRect(x + (small ? 4 : 7), f, w - (small ? 8 : 14), h - (f - y) - (small ? 7 : 12)); for (const q of [.2, .8]) pen.line(g, [[x + w * q, y + (small ? 6 : 10)], [x + w * q, f]], 'rgba(120,150,185,.25)', small ? 1.4 : 2);
    pen.box(g, x + w / 2 - k * .34, f - (small ? 7 : 13), k * .68, small ? 9 : 16, 3, '#55626f'); person(g, x + w / 2, f - (small ? 7 : 13), min(k, (f - y) * .8)); if (o.g) { const H = 1.2, u = still ? .5 : m.t % 2.2, z = max(0, H - o.g * u * u / 2), q = (f - y) * .66 / 1.4, r = small ? 5 : 9; pen.ball(g, x + w * .84, f - r - z * q, r, '#e0683a'); } const t = N == null ? '?' : `${num(N)} N`; pen.box(g, x + w / 2 - (small ? 34 : 62), y + h - (small ? 22 : 40), small ? 68 : 124, small ? 18 : 32, 4, '#1e2b36'); pen.text(g, t, x + w / 2, y + h - (small ? 12.5 : 23.5), small ? 14 : 22, {halo: 0, w: 600, c: '#9af0c0'});
    if (o.t) pen.text(g, o.t, x + w / 2, y + (small ? 15 : 28), small ? 13 : 15, {halo: 0, c: C.soft});
  };
  const seat = (m, P, o = {}) => { const {small} = m, R = min(P.w * .455, (P.h - (o.top ?? (small ? 20 : 40))) * .485); return {cx: P.x + P.w / 2, cy: P.y + P.h - R - (small ? 3 : 8) - (o.up || 0), R}; };
  /* 지금 깊이(km). 막대를 만지면 그 값을 따른다 */
  const deep = m => {
    const {s, ui, mem, t} = m; let d = s.d; if (!still && !mem.own) { if (ui.ride) d = key(t, [[0, 0], [.7, 0], [3.6, s.d], [6.8, s.d], [8.6, 0]]); if (ui.dive) d = key(t, [[0, 0], [.7, 0], [5.6, M.R], [6.6, M.R], [8.4, 0]]); }
    if (mem.from != null && t < .6 && !still) d = mix(mem.from, d, ease(t / .6)); mem.last = d; return d;
  };
  const GN = {i: 1, at: [0, 1], n: '밀도', opts: ['고르게', '속에 몰림'], c: IN};
  const soilLab = {
    k: '땅속', nick: '땅속의 중력',
    s: {d: 3185, c: 0}, b: {d: 0, c: 0}, act: 'd', cols: '1.1fr .95fr 1fr 1.05fr',
    n: {
      d: {i: 1, at: [0, 0], n: '내려간 깊이', u: 'km', min: 0, max: M.R, step: 5, c: DEP, fmt: th, tag: () => ''}, c: GN,
      r: {at: [1, 0], n: '중심까지의 거리', u: 'km', c: C.green, f: rOf, fmt: th, lo: () => 0, hi: () => 7000, e: s => `6,370 − ${tint(DEP, th(s.d))}`},
      M: {at: [2, 1], n: '안쪽에 든 질량', u: '%', c: IN, d: 1, fmt: x => trim(x, 1), f: s => 100 * IQ(s), lo: () => 0, hi: () => 110, tag: () => '', e: s => (s.c ? (rOf(s) <= M.CORE ? '핵의 일부만' : '핵 32.5% + 맨틀의 일부') : `(${tint(C.green, trim(rOf(s) / M.R, 2))})³`)},
      g: {at: [3, .5], n: '중력 가속도', u: 'm/s²', d: 1, fmt: x => trim(x, 1), c: GR, f: GQ, lo: () => 0, hi: () => 11.5, e: s => (rOf(s) < 1 ? '사방이 비겨요' : `9.8 × ${tint(IN, trim(IQ(s), 3))} ÷ ${tint(C.green, trim(rOf(s) / M.R, 2))}²`)},
    },
    l: [['d', 'r', '내려간 만큼 가까워요'], ['r', 'M', '작은 공만 남아요'], ['c', 'M'], ['r', 'g'], ['M', 'g', '안쪽만 당겨요']],
    enter(m) { const q = m.mem; q.own = 0; q.from = q.last ?? null; },
    touch(m) { m.mem.own = 1; m.mem.from = null; },
    steps: [
      {
        k: '예상', h: '중심까지 절반을 내려가면<br>몸무게는 어떻게 될까요?', p: '속까지 밀도가 고른 지구에 굴을 팠어요. 50 kg인 사람이 체중계 위에 선 채로 승강기를 타고 중심까지의 거리가 절반인 곳으로 내려가요.',
        s: {d: 3185, c: 0}, show: [], fix: 1, ui: {ride: 1, hide: 1}, ask: ['가까워지니 4배로 는다', '달라지지 않는다', '절반으로 준다'],
        a: {h: '490 N에서<br>절반인 245 N으로 줄어요', show: ['g'], ui: {ride: 1, cab: 1}, p: ['거리가 절반이면 4배라는 셈은 지구 밖에서만 맞아요. 땅속에서는 당기는 질량도 줄어요.', '중심에 가까워지는 만큼 세질 것도 같고, 위쪽의 땅이 당길 것도 같지요. 실제로는 절반이 돼요.', '맞아요. 중심에 다가가는데도 오히려 줄어요. 어떤 질량이 빠졌는지 볼까요?']},
        go: '왜 줄어들까요?',
      },
      {
        k: '껍질', h: '속이 빈 껍질 안에서는<br>사방의 힘이 지워져요', p: '마주 보는 두 조각을 견줘요. 먼 조각이 2배 멀면 같은 고깔에 담기는 질량은 4배예요. 힘은 거리의 제곱으로 약해지니 딱 비겨요. 어느 방향으로 재도 그래요.',
        s: {d: 3185, c: 0}, show: ['r'], lit: ['r'], fix: 1, ui: {shell: 1},
      },
      {
        k: '안쪽만', h: '머리 위의 땅은 지워지고<br>안쪽 공만 당겨요', p: '내려간 자리보다 바깥은 속이 빈 껍질이라 힘이 0이에요. 절반을 내려가면 남는 공은 반지름이 절반, 질량은 0.5³ = 0.125배예요.',
        s: {d: 3185, c: 0}, show: ['r', 'M'], lit: ['d', 'r', 'M'], fix: 1, ui: {ride: 1, peel: 1, bar: 1},
      },
      {
        k: '비례', h: '질량은 r³, 약해지는 것은 r²<br>그래서 힘은 r에 비례해요', p: '질량이 0.125배로 줄어도 거리가 절반이라 4배 세게 당겨요. 0.125 ÷ 0.25 = 0.5배예요. 중심에 닿을 때까지 고르게 줄어 0이 돼요.',
        s: {d: 3185, c: 0}, lit: ['r', 'M', 'g'], fix: 1, ui: {dive: 1, peel: 1, gr: 1, half: 1},
      },
      {
        k: '터널', h: '터널에 떨어진 캡슐은<br>위성과 나란히 오가요', p: '힘이 중심까지의 거리에 비례하니 용수철에 매단 것과 같은 단진동이에요. 한 번 오가는 데 약 84분, 땅을 스치듯 도는 위성의 한 바퀴와 똑같아요. 공기와 마찰은 없다고 봐요.',
        s: {d: 0, c: 0}, show: ['r', 'g'], lit: ['r', 'g'], fix: 1, ui: {tube: 1},
      },
      {
        k: '실제 지구', h: '진짜 지구에서는 핵에 닿을<br>때까지 거의 줄지 않아요', p: '지구의 핵은 반지름이 0.55배인데 질량의 약 3분의 1을 담고 있어요. 무거운 핵에 다가가는 몫이 커서 핵의 겉면에서는 10.7 m/s²로 오히려 조금 세요. 핵과 맨틀 두 겹으로 나눈 어림이에요.',
        s: {d: 2890, c: 1}, b: {d: 2890, c: 0}, act: 'c', fix: 1, ui: {dive: 1, gr: 1, two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (rOf(s) < 40 ? '중심에서는 사방이 비겨<br>몸무게가 0이에요' : `${th(s.d)} km 아래에서는<br>50 kg이 ${num(KG * GQ(s))} N이에요`), p: '승강기를 위아래로 끌고 밀도를 바꿔 보세요. 승강기에서 놓은 캡슐은 반대쪽까지 갔다가 돌아와요. 빨간 화살표가 당기는 힘이에요. 고른 지구에서는 어디서 놓아도 같은 시간이 걸려요. <b>g = GM(r)/r²</b>',
        s: {d: 1500, c: 0}, b: {d: 0, c: 0}, ui: {peel: 1, gr: 1, two: 1, c: 1, num: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '몸무게가 4분의 1이 되는<br>곳에 승강기를 세우세요', p: '속까지 밀도가 고른 지구예요. 땅 위에서 490 N인 사람이에요. 승강기를 끌어 옮긴 뒤 몸무게를 재어 보세요.',
            s: {d: 1200, c: 0}, b: {d: 0, c: 0}, show: [], fix: ['c'], ui: {c: 1, hide: 1, tick: 1}, btn: '재어 보기', after: {hide: 0, cab: 1, peel: 1, c: 0, drop: 1},
            ok: ({s}) => abs(rOf(s) / M.R - .25) < .018, yes: '맞았어요. 약 4,780 km<br>아래예요', yp: '힘이 중심까지의 거리에 비례하니 거리가 4분의 1이어야 해요. 6,370 ÷ 4 ≈ 1,590 km, 깊이로는 4,780 km쯤이에요.',
            no: ({s}) => `여기서는 ${num(KG * GQ(s))} N이에요. 목표는 122.5 N이에요. ${GQ(s) > 2.45 ? '더 내려가' : '조금 올라가'} 보세요.`,
          },
          {
            h: '핵의 겉면에서 중력은<br>땅 위의 몇 배일까요?', p: '지구의 핵은 반지름이 지구의 0.55배, 질량이 지구의 0.33배예요. 핵의 겉면까지 내려간 사람을 당기는 힘을 구해요.',
            s: {d: 2890, c: 1}, b: {d: 2890, c: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {ride: 1, core: 1}, after: {ride: 0, core: 0, gr: 1, two: 1, dive: 1}, ask: ['약 0.33배', '약 0.6배', '약 1.1배'], ok: 2,
            yes: '맞았어요. 약 1.1배예요', yp: '위의 맨틀은 지워지고 핵만 당겨요. 0.33 ÷ 0.55² = 0.33 ÷ 0.3025 ≈ 1.09배예요.',
            why: ['질량이 줄어든 것만 셈한 값이에요. 중심까지의 거리도 가까워졌어요.', '0.33을 0.55로 한 번만 나눈 값이에요. 중력은 거리의 몇 제곱으로 약해질까요?', ''],
          },
          {
            h: '크기가 절반인 행성의 터널은<br>지나는 데 얼마나 걸릴까요?', p: '고른 지구의 터널은 지나가는 데 약 42분이에요. 반지름이 절반이고 밀도는 지구와 똑같은 행성에서도 떨어뜨려요.',
            s: {d: 0, c: 0}, b: {d: 0, c: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {twin: 1}, after: {twin: 2}, then: m => { m.t = 0; }, ask: ['약 21분', '약 42분', '약 60분'], ok: 1,
            yes: '맞았어요. 똑같이 약 42분이에요', yp: '거리가 절반이면 당기는 힘도 절반이라 비겨요. 주기를 풀어 쓰면 √(3π/Gρ)로 밀도만 남아요. 크기는 상관없어요.',
            why: ['거리만 절반으로 셈한 값이에요. 작은 행성은 당기는 힘도 약해요.', '', '힘만 절반으로 셈한 값이에요. 지나갈 거리도 절반이 됐어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = seat(m, split(m, m.ui.gr ? .46 : .56)[0]); return [{id: 'd', x: G.cx, y: G.cy - G.R * rOf(m.s) / M.R, r: 38}]; },
    pull(m, id, x, y) { const G = seat(m, split(m, m.ui.gr ? .46 : .56)[0]); m.mem.own = 1; m.mem.from = null; m.set({d: clamp(round((M.R - (G.cy - y) / G.R * M.R) / 5) * 5, 0, M.R)}, 'd'); },
    draw(g, w, h, m) { soil(g, w, h); const {ui} = m; if (ui.shell) hollow(g, w, h, m); else if (ui.tube) tube(g, w, h, m); else if (ui.twin) twin(g, w, h, m); else mine(g, w, h, m); },
  };
  /* 승강기가 오르내리는 지구와 오른쪽의 저울 · 막대 · 그래프 */
  const mine = (g, w, h, m) => {
    const {ui, s, b, small, fs, mem} = m, [P, Q] = split(m, ui.gr ? .46 : .56), G = seat(m, P), d = deep(m), r = M.R - d, px = small ? 13 : 16, kind = s.c;
    globe(g, m, G, kind, ui.peel ? {r} : {}); shaft(g, G, G.cy - G.R - 1, G.cy, small); tower(g, G, small); let ball = null;
    if (ui.free) { shaft(g, G, G.cy, G.cy + G.R + 1, small); const F = M.fall(kind, r), q = still ? .16 : (m.t * .2) % 1; ball = F.at(q * F.T); const z = G.cy - G.R * ball / M.R, f = Math.sign(ball) * M.grav(abs(ball), kind) / 9.8 * G.R * .55, x = G.cx - (small ? 11 : 20); force(g, x, z, x, z + f, C.red, small ? 3.4 : 5.6); pod(g, G.cx, z, small ? 6 : 11); }
    pen.dot(g, G.cx, G.cy, small ? 3 : 5, C.ink); const y = lift(g, G, r, small); if (ui.free && r > 60) pen.chip(g, small ? `${num(M.fall(kind, r).T / 60)}분` : `오가는 데 ${num(M.fall(kind, r).T / 60)}분`, G.cx + (small ? 9 : 16), G.cy + G.R * .5, small ? 13 : 15, {al: 'left', c: GR, W: w});
    if (ui.core) { ring(g, G.cx, G.cy, G.R * M.CORE / M.R, '#fff', small ? 1.6 : 2.4, [5, 4]); pen.chip(g, small ? '핵 0.33배' : '핵: 질량 0.33배', G.cx, G.cy + G.R * .27, px, {c: IN, W: w}); pen.chip(g, '0.55R', G.cx + G.R * .3, G.cy - (small ? 12 : 20), px, {c: C.green, W: w}); }
    if (ui.peel || ui.cab) { const x = G.cx + (small ? 15 : 26); if (r > 500) { pen.line(g, [[x, y], [x, G.cy]], C.green, small ? 2 : 3); pen.line(g, [[x - 4, G.cy], [x + 4, G.cy]], C.green, 2); if (!small || ui.cab) pen.chip(g, `${th(round(r / 5) * 5)} km`, x + (small ? 6 : 10), (y + G.cy) / 2, small ? 13 : 15, {al: 'left', c: C.green, W: w}); } }
    if (ui.tick) for (const q of [.25, .5, .75]) { const Y = G.cy - G.R * q; pen.line(g, [[G.cx - (small ? 12 : 22), Y], [G.cx - (small ? 6 : 10), Y]], '#fff', small ? 1.6 : 2.4); }
    const gv = M.grav(max(r, .001), kind);
    if (ui.gr) {
      const K = plot(g, m, Q, {x1: M.R, y1: 12, xs: small ? [0, 3000, 6000] : [0, 2000, 4000, 6000], ys: [5, 10], xn: small ? '중심까지 (km)' : '중심까지의 거리 (km)', yn: small ? 'g (m/s²)' : '중력 가속도 (m/s²)', xc: C.green, yc: GR, xf: th}), lw = small ? 2.6 : 4.2;
      const e = K.X(M.CORE); if (kind) { g.fillStyle = 'rgba(240,180,70,.16)'; g.fillRect(K.l, K.t, e - K.l, K.b - K.t); }
      line(g, K, x => M.grav(x, 0), 0, M.R, kind ? 'rgba(110,122,135,.75)' : GR, kind ? (small ? 1.8 : 2.6) : lw, kind ? [6, 5] : null); if (kind) line(g, K, x => M.grav(x, 1), 0, M.R, GR, lw);
      if (ui.half) { const X = K.X(3185), Y = K.Y(4.9); pen.line(g, [[X, K.b], [X, Y], [K.l, Y]], 'rgba(160,58,148,.55)', small ? 1.4 : 2, [5, 4]); pen.chip(g, '0.125 ÷ 0.5² = 0.5배', small ? K.l + 5 : K.X(500), small ? K.Y(11.4) : K.Y(9), px, {al: 'left', c: GR, W: w}); }
      if (ball != null) { const q = max(1, abs(ball)); pen.dot(g, K.X(q), K.Y(M.grav(q, kind)), small ? 4.2 : 7, C.red); }
      const X = K.X(r), Y = K.Y(gv); pen.line(g, [[X, K.b], [X, Y]], C.green, small ? 1.8 : 2.6, [4, 4]); if (kind) { pen.text(g, '핵', (K.l + e) / 2, K.b - (small ? 11 : 16), px, {c: '#a5670f', w: 600}); pen.text(g, '맨틀', (K.r + e) / 2, K.b - (small ? 11 : 16), px, {c: '#a5552d', w: 600}); } pen.dot(g, X, Y, small ? 6 : 10, '#fff'); pen.dot(g, X, Y, small ? 4.4 : 8, GR);
      if (ui.num) pen.chip(g, `${num(gv, 1)}`, clamp(X - (small ? 14 : 24), K.l + 24, K.r - 18), Y - (small ? 18 : 28), small ? 14 : 18, {c: GR, W: w}); if (kind && ui.dive) pen.chip(g, '10.7', K.X(M.CORE), K.Y(10.7) - (small ? 14 : 22), px, {c: GR, W: w});
    } else if (ui.bar) {
      sheet(g, Q, small); const k = M.inside(r, kind), bw = Q.w * .34, x = Q.x + Q.w * .1, y1 = Q.y + Q.h - (small ? 14 : 28), H = Q.h - (small ? 46 : 92); pen.text(g, small ? '당기는 질량' : '당기는 질량', Q.x + Q.w / 2, Q.y + (small ? 14 : 28), px, {halo: 0, w: 600});
      pen.box(g, x - 2, y1 - H - 2, bw + 4, H + 4, 5, '#e6e9ee'); g.fillStyle = IN; g.fillRect(x, y1 - H * k, bw, H * k); for (const q of [.125, .5]) pen.line(g, [[x, y1 - H * q], [x + bw, y1 - H * q]], 'rgba(255,255,255,.8)', 1.4);
      const X = x + bw + (small ? 7 : 18); pen.text(g, '껍질', X, y1 - H * .82, px, {al: 'left', halo: 0, w: 600, c: SHELL}); pen.text(g, '힘 0', X, y1 - H * .82 + (small ? 18 : 26), px, {al: 'left', halo: 0, c: SHELL}); pen.text(g, small ? '안쪽' : '안쪽 공', X, y1 - H * .3, px, {al: 'left', halo: 0, w: 600, c: IN}); pen.text(g, `${num(100 * k, k < .995 && !small ? 1 : 0)}%`, X, y1 - H * .3 + (small ? 21 : 36), small ? 18 : 30, {al: 'left', halo: 0, w: 600, c: IN});
    } else {
      const ch = min(Q.h, small ? 188 : 340), cw = min(Q.w - (small ? 4 : 30), small ? 126 : 250), x = Q.x + (Q.w - cw) / 2, y0 = Q.y + (Q.h - ch) / 2; pen.area(g, [[G.cx + (small ? 8 : 13), y], [x + 4, y0 + ch * .3], [x + 4, y0 + ch * .7]], 'rgba(35,96,196,.13)');
      cabin(g, m, x, y0, cw, ch, ui.hide || ui.core ? null : KG * gv, {t: small ? '50 kg' : '승강기 안 (50 kg)', g: ui.drop ? gv : 0});
    }
    for (const k of soilLab.knobs(m)) pen.knob(g, k.x, k.y, DEP, 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
  };
  /* 껍질 안의 사람을 마주 보는 두 조각이 당긴다 */
  const hollow = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = split(m, small ? .58 : .56), R = min(P.w * .46, P.h * .46), cx = P.x + P.w / 2, cy = P.y + P.h / 2, p = .5, a = still ? .55 : t * .5 + .25, dz = .16, me = [cx + p * R, cy], px = small ? 13 : 17, at = (th, k = 1) => { const d = M.reach(p, th) * k; return [cx + (p + d * cos(th)) * R, cy - d * sin(th) * R]; };
    ring(g, cx, cy, R, '#b98a5c', small ? 9 : 17); ring(g, cx, cy, R + (small ? 4 : 8), '#6a9c5a', small ? 2 : 3); pen.dot(g, cx, cy, R - (small ? 4.5 : 8.5), 'rgba(255,255,255,.72)');
    const near = M.reach(p, a) < M.reach(p, a + PI) ? 0 : 1, D = [M.reach(p, a), M.reach(p, a + PI)];
    [a, a + PI].forEach((th, i) => {
      const n = i === near, c = n ? VEL : SEEN, L = [me]; for (let j = 0; j <= 8; j++) L.push(at(th - dz + dz * j / 4)); pen.area(g, L, n ? 'rgba(35,96,196,.16)' : 'rgba(217,100,12,.16)'); pen.line(g, L.slice(1), c, small ? 9 : 17);
    });
    const l = small ? 42 : 78, l0 = small ? 13 : 24; [a, a + PI].forEach((th, i) => force(g, me[0] + cos(th) * l0, me[1] - sin(th) * l0, me[0] + cos(th) * l, me[1] - sin(th) * l, i === near ? VEL : SEENT, small ? 4 : 7));
    g.save(); g.translate(me[0], me[1]); g.rotate(sin(still ? 0 : t * .7) * .3); person(g, 0, small ? 10.5 : 20, small ? 21 : 40); g.restore();
    const q = max(...D) / min(...D), x = Q.x + (small ? 2 : 10), W = Q.w - (small ? 2 : 10), y0 = Q.y + Q.h * (small ? .06 : .1), ch = Q.h * (small ? .88 : .8); sheet(g, {x, y: y0, w: W, h: ch}, small);
    const row = (i, t1, t2, c) => { const y = y0 + ch * (.2 + i * .2); pen.text(g, t1, x + (small ? 9 : 22), y, px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, t2, x + W - (small ? 9 : 22), y, small ? 15 : 24, {al: 'right', halo: 0, w: 600, c}); };
    pen.text(g, small ? '먼 조각은' : '먼 조각은 가까운 조각의', x + W / 2, y0 + ch * .08, px, {halo: 0, w: 600, c: SEENT}); row(0, '거리', `${num(q, 1)}배`, C.ink); row(1, '질량', `${num(q * q, 1)}배`, SEENT); row(2, small ? '÷ 거리²' : '약해지기', `÷ ${num(q * q, 1)}`, C.soft); pen.line(g, [[x + (small ? 8 : 20), y0 + ch * .7], [x + W - (small ? 8 : 20), y0 + ch * .7]], C.line, 1.6); row(3.15, '힘', '1배', GR);
  };
  /* 터널의 캡슐과 지표를 스치는 위성 */
  const pod = (g, x, y, r) => { pen.box(g, x - r * .72 - 1.6, y - r - 1.6, r * 1.44 + 3.2, r * 2 + 3.2, r * .7, '#fff'); pen.box(g, x - r * .72, y - r, r * 1.44, r * 2, r * .65, GR); pen.dot(g, x, y - r * .25, r * .36, '#fde9fa'); };
  const sat = (g, x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); pen.box(g, -r * 1.9, -r * .45, r * 3.8, r * .9, 2, '#fff'); pen.box(g, -r * 1.75, -r * .34, r * 3.5, r * .68, 1.5, '#4470c2'); pen.box(g, -r * .7, -r * .8, r * 1.4, r * 1.6, r * .3, '#fff'); pen.box(g, -r * .56, -r * .66, r * 1.12, r * 1.32, r * .24, '#d2822e'); g.restore(); };
  const tube = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = split(m, small ? .54 : .52), T = 7, f = still ? .11 : (t % T) / T, a = f * TAU, R = min(P.w * .42, P.h * .42), G = {cx: P.x + P.w / 2, cy: P.y + P.h / 2, R}, y = G.cy - R * cos(a), px = small ? 13 : 16, sx = G.cx + (R + (small ? 6 : 11)) * sin(a), sy = G.cy - (R + (small ? 6 : 11)) * cos(a);
    globe(g, m, G, 0); shaft(g, G, G.cy - R - 1, G.cy + R + 1, small); ring(g, G.cx, G.cy, R + (small ? 6 : 11), 'rgba(35,96,196,.35)', small ? 1.4 : 2, [5, 5]); pen.line(g, [[G.cx, y], [sx, y]], 'rgba(255,255,255,.95)', small ? 2 : 3, [6, 5]);
    const F = -cos(a) * R * .55; force(g, G.cx - (small ? 12 : 22), y, G.cx - (small ? 12 : 22), y - F, C.red, small ? 3.6 : 6); pod(g, G.cx, y, small ? 7 : 13); sat(g, sx, sy, small ? 4.6 : 8, a);
    const K = plot(g, m, Q, {x1: 84.4, y1: 2, xs: small ? [42, 84] : [21, 42, 63, 84], ys: [], xn: '시간 (분)', yn: small ? '캡슐의 자리' : '중심에서 본 캡슐의 자리', xc: C.soft, yc: GR}); pen.line(g, [[K.l, K.Y(1)], [K.r, K.Y(1)]], '#c3ccd5', 1.4, [4, 4]); pen.text(g, '중심', K.l - (small ? 4 : 8), K.Y(1), px, {al: 'right', halo: 0, c: C.soft});
    line(g, K, x => 1 + .92 * cos(x / 84.4 * TAU), 0, 84.4, 'rgba(160,58,148,.25)', small ? 2 : 3); line(g, K, x => 1 + .92 * cos(x / 84.4 * TAU), 0, max(.5, 84.4 * f), GR, small ? 2.6 : 4.2); pen.dot(g, K.X(84.4 * f), K.Y(1 + .92 * cos(a)), small ? 5 : 9, GR); pen.chip(g, `${num(84.4 * f)}분`, K.X(42.2), K.t + (small ? 10 : 22), small ? 14 : 20, {c: C.ink, W: w});
  };
  /* 밀도가 같고 크기가 다른 두 행성 */
  const twin = (g, w, h, m) => {
    const {small, ui, t} = m, [P] = split(m, .999), done = ui.twin === 2, T = 7, u = still ? .2 : min(1.12, (t % T) / 4.6), a = min(1, u) * PI, R = min(P.w * .26, P.h * .42), L = [[P.x + P.w * .3, R, 1], [P.x + P.w * .76, R / 2, done]], cy = P.y + P.h / 2, px = small ? 13.5 : 17;
    L.forEach(([x, r, go], i) => {
      const G = {cx: x, cy, R: r}, y = cy - r * (go ? cos(a) : 1); globe(g, m, G, 0); shaft(g, G, cy - r - 1, cy + r + 1, small); if (go) { const F = cos(a) * r * .55; force(g, x - (small ? 11 : 20), y, x - (small ? 11 : 20), y + F, C.red, small ? 3.4 : 5.6); } pod(g, x, y - (go ? 0 : (small ? 7 : 13)) + (go || still ? 0 : sin(t * 2) * 1.6), small ? 6.5 : 12);
      pen.chip(g, i ? (small ? '반지름 0.5배' : '반지름 0.5배, 같은 밀도') : '고른 지구', i ? x : x - r * .56, i ? cy + r + (small ? 22 : 40) : cy + r * .4, px, {W: w}); pen.chip(g, go ? `${num(min(1, u) * 42.2)}분` : '? 분', x + r * .72 + (small ? 8 : 16), cy - r * .8 - (small ? 4 : 8), small ? 14 : 20, {al: 'left', c: GR, W: w});
    });
  };
  /* ══ 2. 은하 ══ 화면의 1초가 1억 년 */
  const MS = s => M.seen(s.r), MD = s => M.halo(s.r, s.D), VG = s => M.speed(s.r, s.D), FAR = 14, ARMS = 330;
  const night = (g, b, small) => { g.save(); g.shadowColor = 'rgba(40,40,80,.28)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, '#141a33'); g.restore(); };
  const DOT = Array.from({length: 130}, (_, i) => ({r: 1 + 12.4 * ((i * .6180339 + .2) % 1) ** 1.25, a: (i * .7548776 % 1) * TAU, z: i % 4 ? 1 : 1.6}));
  /* 나선 은하의 그림: 한 번만 그려 두고 늘려 쓴다. 반지름 1 이 14만 광년 */
  let art = null;
  const galaxy = () => {
    if (art) return art; const q = min(2, window.devicePixelRatio || 1), n = ARMS * 2, c = document.createElement('canvas'); c.width = c.height = round(n * q); const g = c.getContext('2d'); g.scale(q, q); g.translate(ARMS, ARMS); const S = ARMS / FAR;
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, glow = (r, L) => { const u = g.createRadialGradient(0, 0, 0, 0, 0, r); L.forEach(([k, v]) => u.addColorStop(k, v)); g.fillStyle = u; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
    glow(ARMS, [[0, 'rgba(90,120,220,.32)'], [.45, 'rgba(80,110,210,.16)'], [1, 'rgba(80,110,210,0)']]); glow(S * 5.4, [[0, 'rgba(255,232,190,.7)'], [.3, 'rgba(210,205,235,.36)'], [1, 'rgba(150,170,235,0)']]);
    for (let i = 0; i < 2400; i++) { const r = .5 + 5.6 * rnd() ** .8, arm = i % 2 * PI, w = (rnd() + rnd() + rnd() - 1.5) * (i % 5 ? .3 : 1.6), a = arm + 2.5 * Math.log(r / .5) + w, z = r * S; g.globalAlpha = .3 + .6 * rnd(); g.fillStyle = rnd() < .2 ? '#ffd9b0' : rnd() < .12 ? '#ff9db0' : '#cfdcff'; g.beginPath(); g.arc(cos(a) * z, -sin(a) * z, .6 + 1.3 * rnd() ** 3, 0, 7); g.fill(); }
    for (let i = 0; i < 260; i++) { const r = 5 + 8.6 * rnd(), a = i % 2 * PI + 2.5 * Math.log(r / .5) + (rnd() - .5) * 1.1, z = r * S; g.globalAlpha = .1 + .16 * rnd(); g.fillStyle = '#8fb0ff'; g.beginPath(); g.arc(cos(a) * z, -sin(a) * z, 1 + 1.6 * rnd(), 0, 7); g.fill(); }
    g.globalAlpha = 1; glow(S * 1.15, [[0, '#fff6e2'], [.35, 'rgba(255,226,170,.85)'], [1, 'rgba(255,214,150,0)']]); return (art = c);
  };
  /* 어두운 판 위의 은하. o: tilt 눕힌 정도, halo 보이지 않는 질량의 진하기, dots 0 이면 별 점을 그리지 않음 */
  const disk = (g, m, P, o = {}) => {
    const {small, mem} = m, R = min(P.w, P.h - (o.pad || 0)) * .475, G = {cx: P.x + P.w / 2, cy: P.y + (P.h - (o.pad || 0)) / 2, R, k: R / FAR, f: o.tilt || 1}; night(g, P, small); g.save(); clip(g, P, small);
    for (let i = 0; i < 40; i++) pen.dot(g, P.x + (i * .6180339 % 1) * P.w, P.y + (i * .7548776 % 1) * P.h, i % 6 ? .7 : 1.3, 'rgba(255,255,255,.4)');
    if (o.halo > .01) { const u = g.createRadialGradient(G.cx, G.cy, 0, G.cx, G.cy, R * 1.16); u.addColorStop(0, `rgba(150,125,255,${.85 * o.halo})`); u.addColorStop(.35, `rgba(125,105,240,${.52 * o.halo})`); u.addColorStop(.85, `rgba(110,95,230,${.26 * o.halo})`); u.addColorStop(1, 'rgba(110,95,230,0)'); pen.dot(g, G.cx, G.cy, R * 1.16, u); }
    g.save(); g.translate(G.cx, G.cy); g.scale(1, G.f); g.drawImage(galaxy(), -R, -R, R * 2, R * 2); g.restore();
    if (o.dots !== 0) DOT.forEach((d, i) => { const a = d.a + (mem.turn ? mem.turn[i] : 0); pen.dot(g, G.cx + cos(a) * d.r * G.k, G.cy - sin(a) * d.r * G.k * G.f, small ? d.z * .75 : d.z, d.r > 6 ? 'rgba(160,190,255,.75)' : 'rgba(255,240,215,.9)'); });
    g.restore(); G.at = (r, a) => [G.cx + cos(a) * r * G.k, G.cy - sin(a) * r * G.k * G.f]; return G;
  };
  const star = (g, x, y, r, c = '#ffd76a') => { const s = g.createRadialGradient(x, y, 0, x, y, r * 2.6); s.addColorStop(0, c); s.addColorStop(1, 'rgba(255,215,106,0)'); pen.dot(g, x, y, r * 2.6, s); pen.dot(g, x, y, r, '#fff'); pen.dot(g, x, y, r * .72, c); };
  /* 가는 방향 화살표: 길이는 속력에 비례 */
  const go = (g, p, a, v, small, c = '#6db1ff') => { const l = v * (small ? .19 : .36), u = [-sin(a), -cos(a)]; force(g, p[0], p[1], p[0] + u[0] * l, p[1] + u[1] * l, c, small ? 3.4 : 5.6); return [p[0] + u[0] * l, p[1] + u[1] * l]; };
  const chart = (g, m, Q, o = {}) => plot(g, m, Q, {x1: FAR, y1: o.y1 || 200, xs: small4(m) ? [5, 10] : [2, 4, 6, 8, 10, 12, 14], ys: o.ys || [50, 100, 150], xn: small4(m) ? '거리 (만 광년)' : '가운데에서의 거리 (만 광년)', yn: o.yn || (small4(m) ? '속력 (km/s)' : '도는 속력 (km/s)'), xc: C.green, yc: o.yc || VEL}), small4 = m => m.small;
  const points = (g, K, small, k = 99) => M.OBS.forEach(([r, v, e], i) => { if (i >= k) return; const x = K.X(r), y = K.Y(v), d = max(e, 3); pen.line(g, [[x, K.Y(v - d)], [x, K.Y(v + d)]], C.ink, small ? 1.2 : 1.8); pen.dot(g, x, y, small ? 2.8 : 4.6, C.ink); });
  const FULL = 1300, live2 = m => { const {s, b, ui, mem, t} = m; if (!ui.add || mem.own || still) return s.D; return mix(b.D, s.D, key(t, [[0, 0], [1, 0], [3.8, 1], [7.6, 1], [8.8, 0]])); };
  const GALS = {r: 10, D: 1300};
  const gal = {
    k: '은하', nick: '은하의 별',
    s: GALS, b: {r: 10, D: 0}, act: 'r', cols: '1.15fr 1.1fr 1.2fr',
    n: {
      r: {i: 1, at: [0, 0], n: '가운데에서의 거리', u: '만 광년', min: 1, max: 14, step: .5, d: 1, x0: 0, fmt: x => trim(x, 1), c: C.green, tag: () => ''},
      D: {i: 1, at: [0, 1], n: '보이지 않는 질량 (10만 광년 안)', u: '억 태양', min: 0, max: 2400, step: 100, c: DARK, fmt: x => th(round(x)), tag: () => ''},
      M: {at: [1, 0], n: '안쪽의 보이는 질량', u: '억 태양', c: SEEN, t: SEENT, f: MS, fmt: x => th(round(x)), lo: () => 0, hi: () => 2400, tag: () => '', e: () => '별과 기체를 모두 더한 값'},
      H: {at: [1, 1], n: '안쪽의 보이지 않는 질량', u: '억 태양', c: DARK, f: MD, fmt: x => th(round(x)), lo: () => 0, hi: () => 2400, tag: () => '', e: s => (s.D ? '멀리까지 퍼진 공 모양' : '없다고 볼 때')},
      v: {at: [2, .5], n: '도는 속력', u: 'km/s', c: VEL, f: VG, lo: () => 0, hi: () => 220, tag: () => '', e: s => `√(140 × (${tint(SEENT, th(round(MS(s))))} + ${tint(DARK, th(round(MD(s))))}) ÷ ${tint(C.green, trim(s.r, 1))})`},
    },
    l: [['r', 'M', '넓게 잡을수록'], ['r', 'H'], ['D', 'H'], ['M', 'v', '안쪽 질량이 당겨요'], ['H', 'v']],
    enter(m) { const q = m.mem; q.turn = q.turn || DOT.map(() => 0); q.a = q.a ?? 1.2; q.b = q.b ?? 2.6; q.own = 0; q.sol = q.sol || 0; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) {
      const {mem, ui, s} = m; if (still || !mem.turn) return; mem.sol += e; if (ui.first === 1) return; const D = ui.first || ui.dop || ui.pull || ui.bars || ui.gap || ui.triple ? FULL : live2(m), q = e * M.SPIN;
      if (ui.hole) { const T = M.seen(10) + FULL; DOT.forEach((d, i) => { mem.turn[i] += q * M.vOf(T, d.r) / d.r; }); } else DOT.forEach((d, i) => { mem.turn[i] += q * M.speed(d.r, D) / d.r; });
      mem.a += q * (ui.hole ? M.vOf(M.seen(10) + FULL, s.r) : M.speed(s.r, D)) / s.r; mem.b += q * M.speed(3, FULL) / 3;
    },
    steps: [
      {
        k: '예상', h: '은하의 바깥쪽 별은<br>안쪽 별보다 느리게 돌까요?', p: '태양계에서는 태양에서 먼 행성일수록 느려요. 나선 은하 NGC 3198에서 가운데로부터 3만 광년과 9만 광년 떨어진 두 곳을 견줘 보세요. 은하는 1초에 1억 년씩 빨리 감았고, 화살표 길이는 한 그림 안에서만 견줘요.',
        s: {r: 9, D: 1300}, show: [], fix: 1, ui: {first: 1}, ask: ['바깥쪽이 훨씬 느리다', '거의 같은 빠르기다', '바깥쪽이 훨씬 빠르다'],
        a: {h: '둘 다 약 150 km/s로<br>거의 같아요', show: ['v'], ui: {first: 2}, p: ['태양계라면 3배 멀 때 0.58배로 느려져요. 그런데 은하의 바깥쪽은 느려지지 않아요. 무엇이 붙잡고 있을까요?', '맞아요. 태양계와 전혀 달라요. 무엇이 바깥쪽의 별을 이렇게 빨리 돌게 할까요?', '더 빠르지도 않아요. 안쪽 별은 가야 할 원이 작아서 먼저 한 바퀴를 돌 뿐이에요.']},
        go: '어떻게 잴까요?',
      },
      {
        k: '재는 법', h: '다가오는 쪽은 푸르게,<br>멀어지는 쪽은 붉게 밀려요', p: '수소 기체는 파장이 21 cm인 전파를 내요. 다가오면 파장이 짧아지고 멀어지면 길어져요. 은하를 가로지르며 밀린 정도를 재고 은하가 기운 만큼 고치면 자리마다 도는 속력이 나와요. 색은 알아보기 쉽게 칠했어요.',
        s: {r: 10, D: 1300}, show: ['v'], lit: ['r', 'v'], fix: 1, ui: {dop: 1},
      },
      {
        k: '모자란 힘', h: '보이는 질량만 셈하면<br>바깥 별은 느려야 해요', p: '어느 자리든 안쪽에 든 질량만 당겨요. 별과 기체는 가운데에 몰려 있어서 멀리 나가도 질량이 거의 늘지 않아요. 그래서 10만 광년에서는 66 km/s여야 하는데, 재어 보면 약 150 km/s예요.',
        s: {r: 10, D: 0}, show: ['M', 'v'], lit: ['r', 'M', 'v'], fix: 1, ui: {gap: 1},
      },
      {
        k: '붙잡기', h: '보이는 질량뿐이라면<br>별이 날아가 버려요', p: '10만 광년 자리의 별을 똑같이 150 km/s로 돌게 해요. 보이는 질량이 붙잡을 수 있는 것은 94 km/s까지예요. 그런데 진짜 은하의 별은 흩어지지 않고 돌아요.',
        s: {r: 10, D: 0}, show: ['M', 'v'], lit: ['M', 'v'], fix: 1, ui: {pull: 1},
      },
      {
        k: '필요한 질량', h: '속력이 그대로려면 질량이<br>거리만큼 늘어야 해요', p: 'M = v²r/G예요. 속력이 같으니 2배 먼 곳까지는 2배의 질량이 들어 있어야 해요. 보이는 질량은 멈췄는데 필요한 질량은 계속 자라요. 그 차이를 <b>암흑 물질</b>이라고 해요.',
        s: {r: 10, D: 1300}, b: {r: 5, D: 1300}, show: ['M', 'H'], lit: ['r', 'M', 'H'], fix: 1, ui: {bars: 1},
      },
      {
        k: '합치기', h: '보이지 않는 공을 더하면<br>곡선이 평평해져요', p: '10만 광년 안에 태양의 약 1,300억 배를 더해요. 보이는 질량 314억 배의 4배쯤이에요. 원반보다 훨씬 크게 퍼진 공 모양이라 바깥쪽을 더 많이 도와줘요.',
        s: {r: 10, D: 1300}, b: {r: 10, D: 0}, act: 'D', fix: ['r'], ui: {add: 1, ch: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(s.r, 1)}만 광년 자리의 별은<br>${num(VG(s))} km/s로 돌아요`, p: '은하의 초록 손잡이로 자리를, 곡선 끝의 손잡이로 보이지 않는 질량을 바꿔 보세요. 검은 점은 진짜로 잰 값이에요. 원반도 공처럼 셈한 어림이에요. <b>v = √(GM(r)/r)</b>',
        s: {r: 6, D: 800}, b: {r: 10, D: 1300}, ui: {ch: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '검은 점에 맞도록 보이지<br>않는 질량을 넣어 보세요', p: '검은 점은 NGC 3198에서 진짜로 잰 속력이에요. 파란 곡선이 바깥쪽 점들을 지나게 해 보세요.',
            s: {r: 10, D: 300}, b: {r: 10, D: 300}, act: 'D', show: [], fix: ['r'], ui: {ch: 1, c: 2}, btn: '견줘 보기', after: {c: 0},
            ok: ({s}) => M.miss(s.D) < 9, yes: '맞았어요. 1,300억 배쯤이에요', yp: '10만 광년 안에 보이는 질량은 314억 배뿐이라 보이지 않는 질량이 4배쯤 많아요. 별의 질량을 얼마로 어림하느냐에 따라 조금 달라져요.',
            no: ({s}) => (s.D < 1300 ? '바깥쪽에서 곡선이 점보다 낮아요. 붙잡는 질량이 모자라요.' : '바깥쪽에서 곡선이 점보다 높아요. 너무 많이 넣었어요.'),
          },
          {
            h: '속력이 같을 때 3배 먼 곳의<br>안쪽 질량은 몇 배일까요?', p: '4만 광년과 12만 광년의 두 별이 모두 150 km/s로 돌아요. 질량은 공 모양으로 퍼져 있다고 봐요.',
            s: {r: 12, D: 1300}, b: {r: 12, D: 1300}, show: [], lit: [], keep: 1, fix: 1, ui: {triple: 1}, after: {triple: 2}, ask: ['그대로', '3배', '9배'], ok: 1,
            yes: '맞았어요. 3배예요', yp: 'GM/r² = v²/r에서 M = v²r/G예요. v가 같으면 M은 r에 비례해요. 부피는 27배인데 질량은 3배라서 밀도는 1/r²로 옅어져요.',
            why: ['질량이 그대로라면 3배 먼 곳의 속력은 1/√3로 줄어요.', '', '당기는 힘이 1/r²로 약해지는 것만 셈했어요. 원을 크게 돌면 필요한 힘 v²/r도 줄어요.'],
          },
          {
            h: '숨은 질량이 모두 한가운데의<br>블랙홀이라면 어떨까요?', p: '보이지 않는 질량이 넓게 퍼지지 않고 은하 한가운데에 모두 모여 있다고 해 보세요. 속력의 곡선은 어떤 모양일까요?',
            s: {r: 10, D: 1300}, b: {r: 10, D: 1300}, show: [], lit: [], keep: 1, fix: 1, ui: {hole: 1}, after: {hole: 2}, ask: ['어디서나 고르다', '바깥으로 갈수록 느려진다', '바깥으로 갈수록 빨라진다'], ok: 1,
            yes: '맞았어요. 태양계처럼 느려져요', yp: '안쪽에 든 질량이 어디서나 같으니 v ∝ 1/√r이에요. 4배 먼 곳에서 절반이 돼요. 진짜로 잰 곡선은 평평하니 숨은 질량은 넓게 퍼져 있어야 해요.',
            why: ['고르려면 멀어질수록 안쪽 질량이 늘어야 해요. 한가운데에 모여 있으면 늘어날까요?', '', '멀어지면 당기는 힘이 약해져요. 안쪽 질량은 그대로예요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const {ui, s} = m; if (!ui.c) return []; const [P, Q] = split(m, .48), R = min(P.w, P.h) * .475, K = plot(null, m, Q, {x1: FAR, y1: 200}), L = [{id: 'D', x: K.X(13.6), y: K.Y(min(196, M.speed(13.6, s.D))), r: 32}];
      if (ui.c === 1) L.push({id: 'r', x: P.x + P.w / 2 + s.r * R / FAR, y: P.y + P.h / 2, r: 30}); return L;
    },
    pull(m, id, x, y) {
      const [P, Q] = split(m, .48), R = min(P.w, P.h) * .475; m.mem.own = 1; if (id === 'r') return m.set({r: clamp(round((x - P.x - P.w / 2) / R * FAR * 2) / 2, 1, 14)}, 'r');
      const K = plot(null, m, Q, {x1: FAR, y1: 200}), v = (K.b - y) / (K.b - K.t) * 200, one = M.halo(13.6, 1); m.set({D: clamp(round((M.need(max(20, v), 13.6) - M.seen(13.6)) / one / 100) * 100, 0, 2400)}, 'D');
    },
    draw(g, w, h, m) { pen.fade(g, 0, 0, w, h, '#e6e6f3', '#f8f8fc'); const {ui} = m; if (ui.first) first(g, w, h, m); else if (ui.dop) doppler(g, w, h, m); else if (ui.pull) loose(g, w, h, m); else if (ui.triple) triple(g, w, h, m); else curve(g, w, h, m); },
  };
  /* 태양계와 은하 */
  const PL = [[.39, 47, '#b9a99a', '수성'], [.72, 35, '#e8c98a', '금성'], [1, 30, '#5aa0e6', '지구'], [1.52, 24, '#d9693f', '화성']];
  const first = (g, w, h, m) => {
    const {small, mem, ui} = m, [P, Q] = split(m, .47), pad = small ? 24 : 46, px = small ? 13 : 15, on = ui.first === 2; night(g, P, small); const R = min(P.w, P.h - pad) * .44, k = R / 1.52, cx = P.x + P.w / 2, cy = P.y + (P.h - pad) / 2 + (small ? 6 : 10), t = still ? 1.1 : mem.sol || 0;
    for (const [r, v, c] of PL) { ring(g, cx, cy, r * k, 'rgba(190,205,245,.32)', small ? 1 : 1.5); const a = t * TAU / 6 / r ** 1.5 + r * 3, p = [cx + cos(a) * r * k, cy - sin(a) * r * k]; go(g, p, a, v * 3, small, '#8fc3ff'); pen.dot(g, ...p, small ? 3.8 : 6.5, '#fff'); pen.dot(g, ...p, small ? 3 : 5.4, c); }
    const s = g.createRadialGradient(cx, cy, 0, cx, cy, small ? 15 : 26); s.addColorStop(0, '#fff3c4'); s.addColorStop(.35, '#f6b73a'); s.addColorStop(1, 'rgba(246,183,58,0)'); pen.dot(g, cx, cy, small ? 15 : 26, s); pen.text(g, small ? '수성 47, 화성 24 km/s' : '수성 47 km/s, 지구 30 km/s, 화성 24 km/s', cx, P.y + P.h - (small ? 13 : 24), px, {halo: 0, c: '#dfe6fb'});
    const G = disk(g, m, Q, {pad}), A = [[3, on ? mem.b : 2.6], [9, on ? mem.a : 1.2]]; for (const [r, a] of A) { ring(g, G.cx, G.cy, r * G.k, 'rgba(255,215,106,.55)', small ? 1.2 : 2, [5, 5]); const p = G.at(r, a), q = on ? go(g, p, a, 150, small, '#8fc3ff') : p; star(g, ...p, small ? 4.4 : 7.5); if (!on) pen.text(g, '?', p[0] + (small ? 11 : 19), p[1] - (small ? 8 : 14), small ? 18 : 30, {c: '#ffd76a', w: 600, halo: 0}); }
    pen.text(g, on ? '둘 다 약 150 km/s' : small ? '3만, 9만 광년' : '3만 광년과 9만 광년', Q.x + Q.w / 2, Q.y + Q.h - (small ? 13 : 24), on ? (small ? 14 : 17) : px, {halo: 0, c: on ? '#ffd76a' : '#dfe6fb', w: on ? 600 : 400});
  };
  /* 은하를 가로지르며 전파의 파장이 밀린 정도 재기 */
  const doppler = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = split(m, .5), u = still ? .82 : clamp((t % 9 - .5) / 6.2, 0, 1), x = -13.4 + 26.8 * u, V = q => (abs(q) < .6 ? q / .6 * 60 : Math.sign(q) * M.speed(abs(q), FULL)), v = V(x), px = small ? 13 : 15, red = '#e0503c', blue = '#3f7df0';
    const G = disk(g, m, P, {tilt: .42}), r = small ? 9 : 16; g.save(); clip(g, P, small); for (const [z, c] of [[-1, blue], [1, red]]) { const s = g.createLinearGradient(G.cx, 0, G.cx + z * G.R, 0); s.addColorStop(0, c + '00'); s.addColorStop(.35, c + '55'); s.addColorStop(1, c + '30'); g.fillStyle = s; g.beginPath(); g.ellipse(G.cx, G.cy, G.R, G.R * .42, 0, z > 0 ? -PI / 2 : PI / 2, z > 0 ? PI / 2 : 1.5 * PI); g.fill(); }
    pen.line(g, [[G.cx - G.R, G.cy], [G.cx + G.R, G.cy]], 'rgba(255,255,255,.35)', 1.4, [4, 5]); const X = G.cx + x * G.k; pen.dot(g, X, G.cy, r, 'rgba(255,255,255,.22)'); ring(g, X, G.cy, r, '#fff', small ? 2 : 3); g.restore();
    pen.text(g, '다가와요', G.cx - G.R * .55, G.cy - G.R * .42 - (small ? 12 : 24), px, {halo: 0, c: '#a9c6ff', w: 600}); pen.text(g, '멀어져요', G.cx + G.R * .55, G.cy - G.R * .42 - (small ? 12 : 24), px, {halo: 0, c: '#ffb3a6', w: 600}); pen.text(g, small ? '동그라미: 재는 곳' : '동그라미가 지금 재는 곳', G.cx, P.y + P.h - (small ? 14 : 24), px, {halo: 0, c: '#dfe6fb'});
    sheet(g, Q, small); const l = Q.x + (small ? 40 : 62), z = Q.x + Q.w - (small ? 10 : 24), y0 = Q.y + (small ? 24 : 44), hb = small ? 26 : 48, C0 = (l + z) / 2, S = (z - l) / 2 / 190; pen.text(g, small ? '받은 파장' : '받은 전파의 파장', Q.x + (small ? 7 : 16), Q.y + (small ? 12 : 23), px, {al: 'left', halo: 0, w: 600});
    const s = g.createLinearGradient(l, 0, z, 0); s.addColorStop(0, '#2f63d8'); s.addColorStop(.5, '#e9edf5'); s.addColorStop(1, '#d8432f'); g.fillStyle = s; g.fillRect(l, y0, z - l, hb); pen.line(g, [[C0, y0], [C0, y0 + hb]], '#55626f', small ? 1.4 : 2, [4, 3]); pen.line(g, [[C0 + v * S, y0 - 2], [C0 + v * S, y0 + hb + 2]], C.ink, small ? 3 : 5); pen.text(g, '21 cm', C0, y0 + hb + (small ? 11 : 16), small ? 13 : 14, {c: C.soft});
    const t1 = y0 + hb + (small ? 24 : 44), b1 = Q.y + Q.h - (small ? 24 : 40), cy = (t1 + b1) / 2, YV = q => cy - q / 180 * (b1 - t1) / 2, XV = q => C0 + q / FAR * (z - l) / 2; for (const q of [-150, 0, 150]) { pen.line(g, [[l, YV(q)], [z, YV(q)]], q ? '#e6eaf0' : '#8b97a2', q ? 1.2 : 1.6); pen.text(g, q ? (q > 0 ? '+150' : '−150') : '0', l - (small ? 4 : 8), YV(q), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[C0, t1], [C0, b1]], '#c3ccd5', 1.4);
    const L = []; for (let i = 0; i <= 120; i++) { const q = -13.4 + 26.8 * i / 120; if (q > x) break; L.push([XV(q), YV(V(q))]); } L.push([XV(x), YV(v)]); pen.line(g, L, VEL, small ? 2.6 : 4.2); pen.dot(g, XV(x), YV(v), small ? 5 : 8.5, v < 0 ? blue : red); pen.text(g, small ? '재는 자리' : '재는 자리와 속력 (km/s)', z, Q.y + Q.h - (small ? 10 : 18), px, {al: 'right', halo: 0, c: C.soft});
  };
  /* 은하 + 속력 곡선(또는 필요한 질량 막대) */
  const curve = (g, w, h, m) => {
    const {ui, s, mem, small, t} = m, [P, Q] = split(m, .48), D = live2(m), px = small ? 13 : 16, lw = small ? 2.6 : 4.2; let r = s.r;
    const cyc = still ? 8 : t % 10, sweep = ui.gap ? 14 * ease((cyc - .3) / 3) : ui.bars ? 14 * clamp((cyc - .3) / 6, 0, 1) : 0, G = disk(g, m, P, {halo: ui.hole || ui.gap ? 0 : ui.bars ? .55 * ease((cyc - 1) / 4) : min(1, D / 1800) * .9});
    g.save(); clip(g, P, small);
    if (ui.hole) { pen.dot(g, G.cx, G.cy, small ? 6 : 11, '#0a0c18'); ring(g, G.cx, G.cy, small ? 7 : 12.5, '#ffb35c', small ? 1.8 : 3); }
    if (sweep) { const q = min(sweep, ui.gap && cyc > 3.4 ? s.r : 14); pen.dot(g, G.cx, G.cy, q * G.k, 'rgba(255,170,90,.13)'); ring(g, G.cx, G.cy, q * G.k, '#7fd6a0', small ? 1.8 : 3); } else if (!ui.hole) { pen.dot(g, G.cx, G.cy, r * G.k, 'rgba(255,170,90,.1)'); ring(g, G.cx, G.cy, r * G.k, '#7fd6a0', small ? 1.6 : 2.6, [6, 5]); }
    if (!sweep) { const a = still ? .9 : mem.a, p = G.at(r, a), v = ui.hole ? M.vOf(M.seen(10) + FULL, r) : M.speed(r, D); if (!(ui.hole === 1)) go(g, p, a, v, small); star(g, ...p, small ? 4.4 : 7.5); }
    g.restore();
    if (ui.bars) {
      const K = plot(g, m, Q, {l: 39, x1: 15, y1: 2500, xs: small ? [4, 8, 12] : [2, 4, 6, 8, 10, 12, 14], ys: small ? [1000, 2000] : [500, 1000, 1500, 2000], xn: small ? '거리 (만 광년)' : '가운데에서의 거리 (만 광년)', yn: small ? '안쪽 질량 (억 태양)' : '그 안에 필요한 질량 (억 태양)', xc: C.green, yc: C.ink}), bw = (K.X(2) - K.X(0)) * .58;
      for (let q = 2; q <= 14; q += 2) { const f = ease((sweep - q + 1.6) / 1.6), a = M.seen(q) * f, b = M.halo(q, FULL) * f, x = K.X(q) - bw / 2; if (f <= 0) continue; g.fillStyle = SEEN; g.fillRect(x, K.Y(a), bw, K.b - K.Y(a)); g.fillStyle = DARK; g.fillRect(x, K.Y(a + b), bw, K.Y(a) - K.Y(a + b)); }
      if (sweep > 12.6) pen.line(g, [[K.X(0), K.Y(0)], [K.X(14.6), K.Y(M.need(150, 14.6))]], GR, small ? 1.6 : 2.6, [6, 5]);
      pen.box(g, K.l + (small ? 6 : 16), K.t + (small ? 4 : 8), small ? 9 : 14, small ? 9 : 14, 3, DARK); pen.text(g, '보이지 않는 질량', K.l + (small ? 20 : 38), K.t + (small ? 9 : 15), px, {al: 'left', c: DARK, w: 600}); pen.box(g, K.l + (small ? 6 : 16), K.t + (small ? 22 : 36), small ? 9 : 14, small ? 9 : 14, 3, SEEN); pen.text(g, '보이는 질량', K.l + (small ? 20 : 38), K.t + (small ? 27 : 43), px, {al: 'left', c: SEENT, w: 600}); return;
    }
    if (ui.hole) {
      const T = M.seen(10) + FULL, K = chart(g, m, Q, {y1: 400, ys: [100, 200, 300]}), f = q => M.vOf(T, q); line(g, K, q => M.speed(q, FULL), .7, FAR, 'rgba(110,122,135,.85)', small ? 1.8 : 2.6, [6, 5]); pen.text(g, '진짜 은하', K.X(small ? 6 : 5.4), K.Y(150) + (small ? 14 : 22), px, {c: GREY, w: 600});
      if (ui.hole === 1) { pen.text(g, '?', K.X(7), K.Y(290), small ? 36 : 70, {c: '#b9c0d6', w: 600, halo: 0}); return; }
      const z = still ? FAR : 1.5 + 12.5 * ease((t % 8 - .2) / 3); line(g, K, f, 1.5, z, VEL, lw); const q = K.Y(f(12)); for (const [a, b] of [[2.5, 300], [10, 150]]) if (z > a) { pen.dot(g, K.X(a), K.Y(f(a)), small ? 4.4 : 7.5, VEL); pen.chip(g, `${b}`, K.X(a) + (small ? 9 : 14), K.Y(f(a)) - (small ? 10 : 16), px, {al: 'left', c: VEL, W: w}); } return;
    }
    const K = chart(g, m, Q), only = q => M.vOf(M.seen(q), q); if (ui.gap) {
      const n = floor((cyc - 3.6) / 2.4 * M.OBS.length); line(g, K, only, .7, max(.8, sweep), SEEN, lw); points(g, K, small, n); if (sweep > 13) pen.text(g, small ? '보이는 질량만' : '보이는 질량만 셈한 속력', K.X(small ? 8.6 : 9.4), K.Y(only(9)) + (small ? 17 : 33), px, {c: SEENT, w: 600});
      if (n >= M.OBS.length) { const x = K.X(10); force(g, x, K.Y(68), x, K.Y(148), DARK, small ? 3.6 : 6); pen.chip(g, '모자란 만큼', x - (small ? 6 : 12), K.Y(110), px, {al: 'right', c: DARK, W: w}); pen.text(g, small ? '잰 속력' : '진짜로 잰 속력', K.X(small ? 8.4 : 10), K.Y(172), px, {c: C.ink, w: 600}); } return;
    }
    line(g, K, only, .7, FAR, 'rgba(217,100,12,.6)', small ? 1.8 : 2.8, [6, 5]); points(g, K, small); line(g, K, q => M.speed(q, D), .7, FAR, VEL, lw); if (!ui.c || ui.c === 1) { const x = K.X(r), y = K.Y(M.speed(r, D)); pen.line(g, [[x, K.b], [x, y]], C.green, small ? 1.6 : 2.4, [4, 4]); pen.dot(g, x, y, small ? 6 : 10, '#fff'); pen.dot(g, x, y, small ? 4.4 : 8, VEL); }
    const xq = abs(r - 5.5) < 3 && ui.c !== 2 ? (small ? 10.4 : 11.2) : small ? 5.4 : 5.6; pen.text(g, '보이는 질량만', K.X(xq), K.Y(only(xq)) + (small ? 18 : 28), px, {c: SEENT, w: 600});
    for (const k of gal.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'r' ? C.green : DARK, k.id === 'r' ? 'x' : 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
  };
  /* 같은 속력으로 떠난 별: 보이는 질량만 있을 때와 진짜 은하 */
  const FLY = M.flee(10, 150, 0, 8 * M.SPIN, 600), loose = (g, w, h, m) => {
    const {small, t} = m, PS = split(m, .5), px = small ? 13 : 16, T = 6.6, u = still ? 1.9 : t % T;
    PS.forEach((P, i) => {
      const G = disk(g, m, P, {pad: small ? 24 : 44, halo: i ? .62 : 0}), a0 = -.5, n = min(600, round(u / 8 * 600)), rot = q => { const r = hypot(q[0], q[1]); return G.at(r, atan2(q[1], q[0]) + a0); }; g.save(); clip(g, P, small); ring(g, G.cx, G.cy, 10 * G.k, 'rgba(255,215,106,.4)', small ? 1.2 : 2, [5, 5]);
      let p, a; if (i) { a = a0 + u * M.SPIN * 15; p = G.at(10, a); const L = []; for (let j = 0; j <= 50; j++) L.push(G.at(10, a0 + (a - a0) * j / 50)); if (u > .05) pen.line(g, L, '#ffd76a', small ? 2 : 3.2); } else { const q = FLY[n]; p = rot(q); a = atan2(q[3], q[2]) + a0 - PI / 2; if (n > 2) pen.line(g, FLY.slice(0, n + 1).filter((_, j) => j % 6 === 0 || j === n).map(rot), '#ff9d7a', small ? 2 : 3.2); }
      const v = i ? 150 : hypot(FLY[n][2], FLY[n][3]); go(g, p, a, v, small); star(g, ...p, small ? 4.4 : 7.5); g.restore();
      pen.text(g, i ? '진짜 은하' : small ? '보이는 질량만' : '보이는 질량만 있는 은하', P.x + P.w / 2, P.y + (small ? 13 : 24), px, {halo: 0, w: 600, c: i ? '#c9bdff' : '#ffc79a'}); pen.text(g, i ? (small ? '붙잡혀 돌아요' : '150 km/s로 붙잡혀 돌아요') : small ? '66 km/s까지만 원' : '원으로 도는 속력은 66 km/s', P.x + P.w / 2, P.y + P.h - (small ? 13 : 22), px, {halo: 0, c: '#dfe6fb'});
    });
  };
  /* 3배 먼 곳의 안쪽 질량 */
  const triple = (g, w, h, m) => {
    const {small, mem, ui, t} = m, [P, Q] = split(m, .54), G = disk(g, m, P, {pad: small ? 22 : 40, halo: .4}), px = small ? 13 : 16, done = ui.triple === 2; g.save(); clip(g, P, small);
    [[4, (still ? 2 : mem.a * 3), '#9fe0b8'], [12, still ? .9 : mem.a, '#ffd76a']].forEach(([r, a, c]) => { ring(g, G.cx, G.cy, r * G.k, c, small ? 1.6 : 2.6, [6, 5]); const p = G.at(r, a); go(g, p, a, 150, small); star(g, ...p, small ? 4.4 : 7.5, c); }); g.restore(); pen.text(g, '둘 다 150 km/s', P.x + P.w / 2, P.y + P.h - (small ? 12 : 20), px, {halo: 0, c: '#dfe6fb', w: 600});
    sheet(g, Q, small); const y1 = Q.y + Q.h - (small ? 40 : 70), H = Q.h - (small ? 82 : 150), bw = Q.w * .24, k = done ? (still ? 1 : ease((t % 7 - .4) / 1.4)) : 0; pen.text(g, small ? '안쪽 질량' : '원 안에 든 질량', Q.x + Q.w / 2, Q.y + (small ? 14 : 28), px, {halo: 0, w: 600});
    [[.29, 1, '4만', '#3e9a63'], [.71, 3 * k, '12만', '#c08a10']].forEach(([q, v, n, c], i) => { const x = Q.x + Q.w * q, y = y1 - H * v / 3; if (!i || done) pen.box(g, x - bw / 2, y, bw, max(1, y1 - y), 4, c); else { pen.box(g, x - bw / 2, y1 - H, bw, H, 4, '#eef0f4'); pen.text(g, '?', x, y1 - H / 2, small ? 26 : 48, {c: '#aab2c8', w: 600, halo: 0}); } if (i && done && k > .9) { for (const z of [1, 2]) pen.line(g, [[x - bw / 2, y1 - H * z / 3], [x + bw / 2, y1 - H * z / 3]], '#fff', 2); pen.text(g, '3배', x, y - (small ? 11 : 18), small ? 15 : 22, {c, w: 600, halo: 0}); } if (!i) pen.text(g, '1', x, y - (small ? 11 : 18), small ? 15 : 22, {c, w: 600, halo: 0}); pen.text(g, `${n} 광년`, x, y1 + (small ? 13 : 22), px, {halo: 0, c: C.soft}); }); pen.line(g, [[Q.x + (small ? 8 : 20), y1], [Q.x + Q.w - (small ? 8 : 20), y1]], '#8b97a2', 1.8);
  };
  Flow.add('X13-03', {parts: [soilLab, gal]});
})();
