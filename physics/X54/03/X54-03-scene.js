/* X54-03 스핀 ½: 은 원자의 빛줄기가 두 줄로만 갈라지고, 이어서 재면 앞의 정보가 지워진다.
   계산은 X54-03-model.js. 위아래로 휘는 모습은 크게 늘여 그리고(단계마다 밝힌다), 어느 쪽으로 갈지는 미리 뽑은 난수를 모형의 확률과 견주어 정한다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X54_03;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, log, atan2} = Math, RAD = PI / 180;
  const UP = C.orange, UPT = C.orangeT, DN = C.blue, GR = C.plum, TM = C.green, SP = '#55627a', GREY = '#aeb9c4', PALE = ['#a9c8ff', '#ffc48f'];
  const key = (t, K) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = u * u * (3 - 2 * u); return mix(K[i - 1][1], K[i][1], e); }
    return K[K.length - 1][1];
  };
  const clock = (m, L, st) => (still ? st : m.t % L);
  const room = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#f4f3f9', '#fdfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 26), y0 = A.y0 + (small ? 4 : 16), y1 = h - (small ? 8 : 18); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  /* 쇠 빛깔 */
  const steel = (g, y0, y1) => { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, '#8592a3'); s.addColorStop(.35, '#dfe5ec'); s.addColorStop(1, '#77859a'); return s; };
  /* 은 원자. a 가 있으면 작은 자석(자기 모멘트)의 방향을 화살로 단다. a 는 위에서 잰 각(라디안) */
  const silver = (g, x, y, r, a, c) => {
    pen.ball(g, x, y, r, '#8d99a8');
    if (a != null) { const q = r * 1.95, dx = sin(a) * q, dy = -cos(a) * q; pen.arrow(g, x - dx, y - dy, x + dx, y + dy, c || C.ink, max(1.6, r * .34)); }
  };
  const oven = (g, x, y, z, t) => {
    pen.box(g, x - 62 * z, y - 30 * z, 62 * z, 60 * z, 9 * z, steel(g, y - 30 * z, y + 30 * z));
    const k = .8 + (still ? 0 : .08 * sin(t * 2.2)), s = g.createRadialGradient(x - 32 * z, y, 2 * z, x - 32 * z, y, 24 * z); s.addColorStop(0, `rgba(255,214,120,${k})`); s.addColorStop(.6, 'rgba(226,105,40,.75)'); s.addColorStop(1, 'rgba(160,60,30,.85)');
    pen.box(g, x - 54 * z, y - 21 * z, 44 * z, 42 * z, 6 * z, s); for (let i = 0; i < 4; i++) pen.line(g, [[x - 50 * z, y - 14 * z + i * 9.4 * z], [x - 14 * z, y - 14 * z + i * 9.4 * z]], 'rgba(255,238,190,.55)', max(1, 1.6 * z));
    pen.box(g, x - 10 * z, y - 4 * z, 12 * z, 8 * z, 2 * z, '#ffdc9a');
  };
  const slit = (g, x, y, H, gap, z) => { for (const d of [-1, 1]) pen.box(g, x - 3 * z, d < 0 ? y - H : y + gap, 6 * z, H - gap, 1.5, '#5d6a7c'); };
  const sub = (g, m, B, t) => pen.text(g, t, B.x0 + B.W / 2, B.y1 - (m.small ? 5 : 8), m.small ? 13 : 15, {halo: 0, c: C.soft});

  /* ── 1. 갈라지는 두 줄 ── */
  /* 옆에서 본 장치. zoom 은 위아래를 더 늘이는 배수, flat 이면 고른 자석 */
  const rig = (m, zoom = 1) => {
    const {small} = m, B = area(m), z = small ? .5 : clamp(B.W / 760, .72, 1.05), y = B.y0 + B.H * (small ? .47 : .47), half = min(B.H * (small ? .3 : .29), small ? 74 : 150), sw = small ? 66 : clamp(B.W * .19, 110, 170);
    const ox = B.x0 + 64 * z, xs = B.x1 - sw, a = ox + (small ? 34 : 70) * z + B.W * .05, xm0 = B.x0 + B.W * (small ? .36 : .32);
    return {B, z, y, half, sw, ox, xs, xm0, xm1: xs - (small ? 6 : 12), sl: [a, mix(a, xm0, .62)], k: half * .9 / .4 * zoom, r: small ? 5 : 8};
  };
  const poles = (g, m, R, flat) => {
    const {small} = m, {xm0: a, xm1: b, y, half} = R, T = small ? 24 : 46, q = small ? 8 : 15;
    const U = steel(g, y - half - T, y - half), D = steel(g, y + half, y + half + T);
    pen.box(g, a, y - half - T, b - a, T, 4, U); pen.box(g, a, y + half, b - a, T, 4, D);
    if (!flat) { pen.area(g, [[a, y - half - 1], [b, y - half - 1], [b - q * .7, y - half + q], [a + q * .7, y - half + q]], '#a9b4c2'); pen.line(g, [[a + q * .7, y - half + q], [b - q * .7, y - half + q]], '#64728a', small ? 1.6 : 2.4); pen.box(g, a + q * .7, y + half, b - a - q * 1.4, q * .55, 2, '#5d6a7c'); }
    pen.text(g, flat ? '평평한 극' : '뾰족한 극', (a + b) / 2, y - half - T / 2 + 1, small ? 13 : 15, {halo: 0, w: 600, c: '#2f3b4c'}); pen.text(g, flat ? '평평한 극' : '홈이 파인 극', (a + b) / 2, y + half + T / 2 + 1, small ? 13 : 15, {halo: 0, w: 600, c: '#2f3b4c'});
  };
  const plate = (g, m, R) => {
    const {xs, sw, y, half, B} = R, T = m.small ? 24 : 46, y0 = y - half - T, H = (half + T) * 2; pen.box(g, xs - 2, y0, sw + 4, H + 4, 9, 'rgba(30,30,70,.12)'); pen.box(g, xs, y0, sw, H, 8, '#232b3d');
    pen.text(g, '스크린', xs + sw / 2, y0 + (m.small ? 12 : 18), m.small ? 13 : 15, {halo: 0, w: 600, c: '#c5cee0'});
  };
  const gauss = k => sqrt(-2 * log(1 - .998 * M.roll(k, 5))) * cos(2 * PI * M.roll(k, 6));
  /* 한 원자의 끝 자리: kind 'real' 두 곳, 'all' 고전 예상(작은 자석이 아무 방향), 'flat' 가운데 한 줄, 'four' 네 줄 */
  const fate = (kind, i) => { const u = M.roll(i, 1); if (kind === 'real') return u < .5 ? 1 : -1; if (kind === 'all') return 1 - 2 * u; if (kind === 'flat') return 0; return [1, 1 / 3, -1 / 3, -1][floor(u * 4)]; };
  const mark = (g, m, R, i, c, d, a = 1) => { const x = R.xs + R.sw * (.14 + .72 * M.roll(i, 3)), y = R.y - c * d * R.k + gauss(i) * (m.small ? 1.1 : 2); g.save(); g.globalAlpha = a; pen.dot(g, x, y, m.small ? 1.6 : 2.6, c > .02 ? PALE[1] : c < -.02 ? PALE[0] : '#dfe5f2'); g.restore(); };
  /* 하나씩 쏘아 모으기. d 는 한쪽으로 휜 거리(mm) */
  const shoot = (g, m, R, o) => {
    const {kind, d, rate = 3, N = 150, hide = 0, arrows = 0} = o, fl = o.fly || 2.1, t = still ? 30 : m.t + (o.lead == null ? 1.2 : o.lead), L = N / rate + 3, u = t % L, seen = t < L ? 0 : 1, {ox, xs, xm0, y, r} = R, off = 1000 * floor(t / L) * 0;
    if (!hide) { const n = min(N, floor((u - fl) * rate)), a = u > L - .6 ? (L - u) / .6 : 1; for (let i = 0; i < n; i++) mark(g, m, R, i + off, fate(kind, i), d, a); }
    for (let i = max(0, floor((u - fl) * rate)); i <= min(N - 1, floor(u * rate)); i++) {
      const p = (u - i / rate) / fl; if (p < 0 || p > 1) continue; const x = mix(ox + 4, xs + 4, p), c = fate(kind, i), q = clamp((x - xm0) / (xs - xm0), 0, 1); if (hide && x > xm0 + (R.xm1 - xm0) * .12) continue;
      const yy = y - c * d * R.k * q * q, a0 = kind === 'all' ? Math.acos(clamp(c, -1, 1)) * (M.roll(i, 4) < .5 ? -1 : 1) : M.roll(i, 4) * 2 * PI, A = arrows === 1 ? a0 : arrows === 2 && q > .03 ? (c > 0 ? 0 : PI) : null;
      silver(g, x, yy, r, A, arrows === 2 ? (c > 0 ? UP : DN) : '#3d4a5e');
    }
    return {n: max(0, min(N, floor((u - fl) * rate)))};
  };
  const bench = (g, m, R, flat) => { const {ox, sl, y, half, z, B} = R; pen.line(g, [[ox, y], [R.xm0, y]], 'rgba(120,132,150,.35)', m.small ? 1.4 : 2, [4, 6]); oven(g, ox, y, z, m.t); for (const x of sl) slit(g, x, y, half * .62, m.small ? 7 : 12, z); poles(g, m, R, flat); plate(g, m, R); { const nm = m.small ? '은 가마' : '은을 달군 가마', px = m.small ? 13 : 15; pen.text(g, nm, max(ox - 31 * z, m.A.x0 + 6 + pen.wide(g, nm, px, 500) / 2), y + 30 * z + (m.small ? 13 : 18), px, {c: C.soft}); } };
  const trace = (g, m, R, c, d, col, to = 1) => { const q = []; for (let i = 0; i <= 40 * to; i++) { const u = i / 40; q.push([mix(R.xm0, R.xs, u), R.y - c * d * R.k * u * u]); } if (q.length > 1) pen.line(g, q, col, m.small ? 1.8 : 2.8, [6, 5]); };
  /* 앞에서 본 두 극과 작은 자석 하나: N극과 S극이 받는 힘이 비기지 않는다 */
  const cross = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, W = min(B.W * (small ? .56 : .54), B.H * 1.15), cx = B.x0 + W / 2 + (small ? 0 : 8), y0 = B.y0 + 4, H = B.H - 8, yt = y0 + H * .34, yb = y0 + H * .74, t = clock(m, 9, 0), a = still ? .5 : key(t, [[.5, 0], [2.4, 0], [4.2, PI / 2], [4.9, PI / 2], [6.6, PI], [8.2, PI], [9, 2 * PI]]);
    const w2 = W * .47;
    /* 자기력선: 뾰족한 곳에서 촘촘하고 홈으로 갈수록 벌어진다 */
    for (let i = -4; i <= 4; i++) { const xa = cx + i * W * .018, xb = cx + i * W * .083, q = [], yB = yb + H * (.07 * (1 - (i / 4.6) ** 2)), yA = yt - abs(i) * W * .018 * .75; for (let j = 0; j <= 20; j++) { const u = j / 20; q.push([mix(xb, xa, u ** .62), mix(yB, yA, u)]); } pen.line(g, q, 'rgba(160,58,148,.34)', small ? 1.2 : 1.8); const e = q[9], f = q[11], an = atan2(f[1] - e[1], f[0] - e[0]), s = small ? 4 : 7; if (abs(i) !== 0) pen.area(g, [[e[0] + cos(an) * s, e[1] + sin(an) * s], [e[0] - cos(an) * s * .5 - sin(an) * s * .6, e[1] - sin(an) * s * .5 + cos(an) * s * .6], [e[0] - cos(an) * s * .5 + sin(an) * s * .6, e[1] - sin(an) * s * .5 - cos(an) * s * .6]], 'rgba(160,58,148,.55)'); }
    pen.area(g, [[cx - w2, y0], [cx + w2, y0], [cx + w2, y0 + H * .1], [cx, yt], [cx - w2, y0 + H * .1]], steel(g, y0, yt));
    pen.area(g, [[cx - w2, y0 + H], [cx - w2, yb], [cx - w2 * .82, yb], ...Array.from({length: 17}, (_, i) => { const u = -1 + i / 8; return [cx + u * w2 * .82, yb + H * .09 * (1 - u * u)]; }), [cx + w2 * .82, yb], [cx + w2, yb], [cx + w2, y0 + H]], steel(g, yb, y0 + H));
    pen.text(g, 'S', cx, y0 + H * .12, px + 6, {halo: 0, w: 700, c: '#2f4f8f'}); pen.text(g, 'N', cx, y0 + H * .92, px + 6, {halo: 0, w: 700, c: '#a8362a'});
    /* 작은 자석 */
    const c = cos(a), yc = y0 + H * .575, L = H * .085, n = [cx + sin(a) * L, yc - c * L], s = [cx - sin(a) * L, yc + c * L], fz = y => 1.25 - (y - yc) / (H * .2) * .42, K = H * .1;
    pen.line(g, [s, [cx, yc]], '#4a74b8', small ? 7 : 13); pen.line(g, [[cx, yc], n], '#c9483b', small ? 7 : 13); pen.dot(g, cx, yc, small ? 2 : 3.5, '#fff');
    const of = clamp(-c * 2.5, 0, 1) * (small ? 11 : 20);   // 뒤집히면 화살이 몸통에 가리지 않게 옆으로 비켜 그린다
    pen.arrow(g, n[0] + of, n[1], n[0] + of, n[1] - K * fz(n[1]), '#c9483b', small ? 2.2 : 4); pen.arrow(g, s[0] - of, s[1], s[0] - of, s[1] + K * fz(s[1]), '#4a74b8', small ? 2.2 : 4);
    /* 남는 힘 */
    const ax = B.x0 + W + (small ? 24 : 66), mid = y0 + H * .5, full = H * .27, f = c * full; pen.line(g, [[ax - (small ? 12 : 26), mid], [ax + (small ? 12 : 26), mid]], '#9aa6b3', 2);
    if (abs(f) > 4) pen.arrow(g, ax, mid, ax, mid - f, f > 0 ? UP : DN, small ? 5 : 9); else pen.dot(g, ax, mid, small ? 4 : 7, C.soft);
    const tx = ax + (small ? 20 : 42); pen.text(g, '남는 힘', tx, mid - (small ? 12 : 16), px, {al: 'left', w: 600}); pen.text(g, c > .12 ? '센 쪽으로' : c < -.12 ? '약한 쪽으로' : '거의 0', tx, mid + (small ? 8 : 12), px, {al: 'left', w: 600, c: c > .12 ? UPT : c < -.12 ? DN : C.soft});
  };
  /* 빠른 원자와 느린 원자를 차례로 */
  const race = (g, w, h, m) => {
    const R = rig(m, 1), {small} = m, t = clock(m, 8.5, 6.5), V = [800, 400], dd = V.map(v => M.bend(10, v)), T0 = [.3, 2.4], dur = [1.3, 2.6], px = small ? 13 : 16; bench(g, m, R);
    for (const j of [0, 1]) { const p = clamp((t - T0[j]) / dur[j], 0, 1), x = mix(R.ox, R.xs, p), q = clamp((x - R.xm0) / (R.xs - R.xm0), 0, 1), col = j ? [UP, DN] : ['#e7b48c', '#9db7e2'], a = t > 8 ? (8.5 - t) / .5 : 1; g.save(); g.globalAlpha = a;
      for (const c of [1, -1]) { trace(g, m, R, c, dd[j], c > 0 ? col[0] : col[1], q); if (p >= 1) for (let i = 0; i < 16; i++) { const X = R.xs + R.sw * (j ? .56 + .34 * i / 15 : .1 + .34 * i / 15); pen.dot(g, X, R.y - c * dd[j] * R.k + gauss(i + j * 40) * (small ? .7 : 1.3), small ? 1.6 : 2.6, PALE[c > 0 ? 1 : 0]); } if (p > 0 && p < 1) silver(g, x, R.y - c * dd[j] * R.k * q * q, R.r, c > 0 ? 0 : PI, c > 0 ? UP : DN); } g.restore(); }
    const on = t < T0[1] ? 0 : 1; pen.chip(g, on ? '400 m/s' : '800 m/s', (R.ox + R.xm0) / 2 + (small ? 0 : 6), R.y - R.half * .62 - (small ? 14 : 24), px, {c: SP, W: w});
    if (t > 5.1 && t < 8.2) { const X = R.xs + R.sw * .5; pen.line(g, [[X, R.y - R.half], [X, R.y + R.half]], 'rgba(200,210,230,.3)', 1, [3, 4]); pen.text(g, small ? '빠름' : '빠른 원자', R.xs + R.sw * .27, R.y + R.half * 1.02, 13, {halo: 0, c: '#c5cee0'}); pen.text(g, small ? '느림' : '느린 원자', R.xs + R.sw * .73, R.y + R.half * 1.02, 13, {halo: 0, c: '#c5cee0'}); }
    sub(g, m, R.B, small ? '휘는 정도는 크게 늘여 그렸어요' : '위아래로 휘는 정도는 크게 늘여 그렸어요');
  };
  /* 스크린 위의 자와 잰 값 */
  const ruler = (g, m, R, d) => { const x = R.xs + R.sw * .07, a = R.y - d * R.k, b = R.y + d * R.k; if (b - a > 6) pen.span(g, x, a, x, b, '#ffffff', m.small ? 1.6 : 2.4, m.small ? 2.5 : 5); pen.text(g, `${num(d * 2, 2)} mm`, R.xs + R.sw / 2, R.y + R.half + (m.small ? 8 : 14), m.small ? 13 : 18, {halo: 0, w: 600, c: '#ffffff'}); };
  const sgN = 10, sgV = 600;
  const part1 = {
    k: '두 줄', nick: '갈라지는 두 줄', s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, act: 'G', cols: '1fr 1.15fr 1.1fr',
    n: {
      G: {i: 1, at: [0, 0], n: '자기장의 기울기', u: 'T/cm', min: 0, max: 20, step: 1, c: GR},
      v: {i: 1, at: [0, 1], n: '원자의 속력', u: 'm/s', min: 400, max: 800, step: 20, x0: 400, c: SP},
      F: {at: [1, 0], n: '원자가 받는 힘', u: '×10⁻²¹ N', d: 1, c: UP, t: UPT, f: s => M.force(s.G) * 1e21, e: s => `μ<sub>B</sub> × ${tint(GR, num(s.G * 100) + ' T/m')}`},
      t: {at: [1, 1], n: '자석 속의 시간', u: 'μs', d: 1, c: TM, lo: () => 0, f: s => M.time(s.v) * 1e6, e: s => `3.5 cm ÷ ${tint(SP, num(s.v) + ' m/s')}`},
      d: {at: [2, .5], n: '두 줄 사이', u: 'mm', d: 2, c: C.red, lo: () => 0, f: s => M.split(s.G, s.v), e: s => `${tint(UPT, '힘')} ÷ 질량 × ${tint(TM, '시간²')}`},
    },
    l: [['G', 'F', '가파를수록 세게'], ['v', 't', '빠르면 짧게'], ['F', 'd', '밀고'], ['t', 'd', '머무는 동안']],
    steps: [
      {
        k: '예상', h: '아무 방향이나 향한 은 원자는<br>스크린에 어떤 자국을 남길까요?', p: '은 원자 하나하나는 아주 작은 자석이에요. 가마에서 나올 때는 방향이 제멋대로지요. 위쪽이 더 센 자석 사이로 하나씩 쏘아 보내요.',
        s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['위아래로 긴 띠', '가운데에 한 줄', '위아래로 두 줄'],
        a: {h: '중간은 하나도 없이<br>딱 두 줄만 찍혀요', show: [], ui: {ask: 2}, p: ['방향이 제멋대로면 휘는 정도도 제각각이라 띠가 될 것 같지요? 그런데 가운데는 비고 위와 아래에만 쌓여요.', '고르지 않은 자석은 작은 자석을 한쪽으로 밀어요. 그래서 가운데는 비고 위와 아래에만 쌓여요.', '맞아요. 작은 자석의 방향은 제멋대로일 텐데 가운데는 비고 위와 아래에만 쌓여요.']},
        go: '왜 이상한 일일까요?',
      },
      {
        k: '힘', h: '고르지 않은 자기장은<br>작은 자석을 한쪽으로 끌어요', p: '뾰족한 극 가까이는 자기장이 더 세요. 작은 자석의 N극과 S극이 받는 힘이 비기지 않아 힘이 남아요. 남는 힘은 작은 자석이 향한 방향에 따라 달라요.',
        s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, show: ['G', 'F'], lit: ['G', 'F'], fix: 1, ui: {cross: 1},
      },
      {
        k: '띠라면', h: '아무 방향이나 된다면<br>긴 띠가 되어야 해요', p: '비스듬한 원자는 조금만 휘고, 옆으로 누운 원자는 곧게 가야 해요. 그러면 위에서 아래까지 고르게 찍히지요. 이것은 예전 물리의 예상이고, 실제로 찍힌 모습이 아니에요.',
        s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, show: ['G', 'F'], lit: ['F'], fix: 1, ui: {band: 1},
      },
      {
        k: '두 곳', h: '실제로는 위 아니면 아래,<br>중간이 없어요', p: '은 원자의 자석은 맨 바깥 전자 하나의 <b>스핀</b>에서 와요. 스핀은 어느 방향으로 재도 +ħ/2와 −ħ/2, 둘 중 하나예요. 전자는 음전하라서 작은 자석의 방향은 스핀과 반대예요.',
        s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, show: ['G', 'F'], lit: ['F'], fix: 1, ui: {two: 1},
      },
      {
        k: '시간', h: '속력이 절반이면<br>4배로 벌어져요', p: '느린 원자는 자석 속에 두 배로 오래 머물러요. 같은 힘을 받으면 휜 거리는 시간의 제곱으로 늘어서 4배가 돼요.',
        s: {G: sgN, v: 400}, b: {G: sgN, v: 800}, show: ['v', 't', 'd'], lit: ['v', 't', 'd'], fix: 1, ui: {race: 1},
      },
      {
        k: '합치기', h: '3.5 cm를 지나는 동안<br>0.18 mm로 벌어져요', p: '약 600 m/s로 나는 은 원자를 10 T/cm로 밀면 이만큼이에요. 1922년 실험에서도 3.5 cm 자석으로 한쪽이 약 0.1 mm 휘었어요. 여기서는 속력이 모두 같고 스크린이 자석 바로 뒤에 있다고 봤어요.',
        s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, show: ['G', 'v', 'F', 't', 'd'], lit: ['G', 'v', 'F', 't', 'd'], fix: 1, ui: {sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.G < .5 ? '기울기가 0이면<br>갈라지지 않아요' : `두 줄 사이는<br>${num(M.split(s.G, s.v), 2)} mm예요`), p: '얼마나 벌어지든 줄은 언제나 둘이에요. μ<sub>B</sub>는 보어 자기 모멘트, L은 자석의 길이, M은 은 원자의 질량이에요. <b>Δz = μ<sub>B</sub> (dB/dz) L² / Mv²</b>',
        s: {G: 16, v: 500}, b: {G: sgN, v: sgV}, act: 'G', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '600 m/s인 원자를 점선만큼<br>벌리려면 기울기는 얼마여야 할까요?', p: '점선은 기울기 8 T/cm에서 400 m/s인 원자가 벌어진 폭이에요. 더 빠른 원자로 같은 폭을 만드세요.',
            s: {G: 8, v: 600}, b: {G: 8, v: 600}, act: 'G', show: [], lit: ['G'], fix: ['v'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.G - 18) < .3,
            yes: '맞았어요.<br>18 T/cm예요', yp: '속력이 1.5배면 머무는 시간의 제곱은 1/2.25배예요. 그래서 기울기가 2.25배, 8 × 2.25 = 18 T/cm여야 해요.',
            no: ({s}) => (s.G < 18 ? '아직 점선보다 덜 벌어졌어요. 속력은 제곱으로 들어가요.' : '점선보다 더 벌어졌어요. 기울기를 조금 줄여 보세요.'),
          },
          {
            h: '스핀이 3/2인 원자를 쏘면<br>몇 줄로 갈라질까요?', p: '잴 수 있는 값은 +s에서 −s까지 1씩 내려가요. 은 원자의 스핀은 1/2이었어요.',
            s: {G: sgN, v: sgV}, b: {G: sgN, v: sgV}, show: [], lit: [], fix: 1, keep: 1, ui: {four: 1}, after: {four: 2}, ask: ['두 줄', '세 줄', '네 줄'], ok: 2,
            yes: '맞았어요.<br>네 줄이에요', yp: '+3/2, +1/2, −1/2, −3/2로 모두 2s + 1 = 4가지예요. 줄 사이의 간격은 모두 같아요.',
            why: ['두 줄은 s = 1/2일 때예요. 3/2에서 1씩 내려가며 세어 보세요.', '3/2에서 1씩 내려가면 0을 지나지 않아요. 음수까지 세었나요?', ''],
          },
          {
            h: '아주 세지만 위아래로 고른<br>자기장이라면 어떻게 될까요?', p: '두 극을 모두 평평하게 깎고 사이의 자기장을 아주 세게 키웠어요.',
            s: {G: 0, v: sgV}, b: {G: 0, v: sgV}, show: [], lit: [], fix: 1, keep: 1, ui: {flat: 1}, after: {flat: 2}, ask: ['더 넓게 갈라진다', '갈라지지 않는다', '긴 띠가 된다'], ok: 1,
            yes: '맞았어요.<br>한 줄 그대로예요', yp: '힘은 자기장의 세기가 아니라 기울기 dB/dz에서 나와요. 고른 자기장에서는 N극과 S극이 받는 힘이 꼭 비겨요.',
            why: ['N극과 S극이 똑같이 센 힘을 반대로 받아요. 남는 힘은 얼마일까요?', '', '띠가 되려면 원자마다 다른 힘이 남아야 해요. 고른 자기장에서 힘이 남나요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    draw(g, w, h, m) {
      const {ui, s, small} = m; room(g, w, h, m);
      if (ui.cross) return cross(g, w, h, m);
      if (ui.race) return race(g, w, h, m);
      const fixed = ui.ask || ui.band || ui.two || ui.sum || ui.four, R = rig(m, fixed ? 2 : 1), d = M.bend(ui.flat ? 0 : s.G, s.v), note = small ? '휘는 정도는 크게 늘여 그렸어요' : '위아래로 휘는 정도는 크게 늘여 그렸어요';
      bench(g, m, R, ui.flat);
      const q = () => pen.text(g, '?', R.xs + R.sw / 2, R.y, small ? 34 : 60, {halo: 0, w: 600, c: 'rgba(200,212,236,.75)'});
      if (ui.ask) { shoot(g, m, R, {kind: 'real', d, hide: ui.ask < 2, rate: ui.ask > 1 ? 9 : 2.4, arrows: ui.ask > 1 ? 0 : 1, lead: ui.ask > 1 ? 3 : 1.6}); if (ui.ask < 2) q(); return ui.ask > 1 ? sub(g, m, R.B, note) : null; }
      if (ui.band) { shoot(g, m, R, {kind: 'all', d, rate: 7, N: 170, arrows: 1, lead: 2.6}); pen.text(g, small ? '예상' : '예전 물리의 예상', R.xs + R.sw / 2, R.y + R.half + (small ? 8 : 14), small ? 13 : 15, {halo: 0, w: 600, c: '#ffd9b8'}); return sub(g, m, R.B, note); }
      if (ui.two) { shoot(g, m, R, {kind: 'real', d, rate: 4, N: 110, arrows: 2, lead: 3.2}); return sub(g, m, R.B, small ? '화살은 작은 자석의 방향, 휨은 늘여 그렸어요' : '화살은 작은 자석의 방향이에요. 휘는 정도는 크게 늘여 그렸어요'); }
      if (ui.sum) { trace(g, m, R, 1, d, UP); trace(g, m, R, -1, d, DN); shoot(g, m, R, {kind: 'real', d, rate: 9, N: 220, lead: 4}); ruler(g, m, R, d); return sub(g, m, R.B, note); }
      if (ui.four) { shoot(g, m, R, {kind: 'four', d, rate: ui.four > 1 ? 9 : 2.4, N: 220, hide: ui.four < 2, lead: ui.four > 1 ? 4 : 1.6}); if (ui.four < 2) q(); else sub(g, m, R.B, note); return; }
      if (ui.flat) { shoot(g, m, R, {kind: 'flat', d: 0, rate: ui.flat > 1 ? 9 : 2.4, N: 160, hide: ui.flat < 2, arrows: ui.flat > 1 ? 0 : 1, lead: ui.flat > 1 ? 4 : 1.6}); if (ui.flat < 2) q(); return; }
      /* 바꿔 보기와 맞추기 */
      if (ui.aim) { const D = M.bend(8, 400); for (const c of [1, -1]) pen.line(g, [[R.xm0, R.y - c * D * R.k], [R.xs + R.sw - 4, R.y - c * D * R.k]], ui.aim > 1 ? TM : '#8b97a2', small ? 1.6 : 2.4, [7, 6]); }
      if (d > .002) { trace(g, m, R, 1, d, UP); trace(g, m, R, -1, d, DN); }
      shoot(g, m, R, {kind: d > .002 ? 'real' : 'flat', d, rate: 9, N: 220, lead: 6, fly: 2.1 * 600 / s.v}); if (!ui.aim) ruler(g, m, R, d); sub(g, m, R.B, note);
    },
  };

  /* ── 2. 이어 재기 ── */
  /* 앞에서 본 자석: 뾰족한 극과 홈이 파인 극이 a 도만큼 기울어 있다 */
  const disc = (g, x, y, r, a, o = {}) => {
    pen.dot(g, x, y + r * .07, r * 1.22, 'rgba(40,40,90,.06)'); pen.dot(g, x, y + r * .05, r * 1.18, 'rgba(40,40,90,.1)'); pen.dot(g, x, y, r * 1.14, o.hot ? '#8a4f86' : '#6a7789'); pen.dot(g, x, y, r, '#f3f5fa');
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.translate(x, y); g.rotate(a * RAD);
    pen.area(g, [[-r * .8, -r * 1.1], [r * .8, -r * 1.1], [r * .62, -r * .72], [0, -r * .3], [-r * .62, -r * .72]], '#8391a5'); pen.area(g, [[-r * .9, r * 1.1], [-r * .9, r * .42], [-r * .5, r * .42], [-r * .3, r * .58], [0, r * .64], [r * .3, r * .58], [r * .5, r * .42], [r * .9, r * .42], [r * .9, r * 1.1]], '#8391a5');
    g.restore(); pen.line(g, [[x, y - r * .2], [x, y + r * .2]].map(([X, Y]) => { const d = Y - y; return [x - sin(a * RAD) * d, y + cos(a * RAD) * d]; }), 'rgba(160,58,148,.35)', max(2, r * .07));
    const ux = sin(a * RAD), uy = -cos(a * RAD); pen.text(g, '+', x + ux * r * .72, y + uy * r * .72, max(14, r * .42), {halo: 0, w: 700, c: '#fff'}); pen.text(g, '−', x - ux * r * .8, y - uy * r * .8, max(14, r * .42), {halo: 0, w: 700, c: '#fff'});
  };
  const ang = s => s.th, cnt = s => (round(s.nn) ? 3 : 2);
  const line2 = (m, k) => {
    const {small} = m, B = area(m), r = small ? 24 : clamp(B.W * .07, 40, 58), y = B.y0 + (small ? 16 : 34) + r * 1.35 + (small ? 4 : 10), z = small ? .42 : .85, ox = B.x0 + 62 * z, xe = B.x1 - (small ? 38 : 78), x0 = ox + r * (small ? 1.9 : 2.2), x1 = xe - r * (small ? 1.9 : 2.6);
    const X = Array.from({length: k}, (_, i) => (k < 3 ? mix(x0, x1, i ? .9 : .06) : mix(x0, x1, i / 2))); return {B, r, y, z, ox, xe, X, dy: r * (small ? .95 : 1), q: r * 1.55, ra: small ? 4.5 : 7.5};
  };
  /* 원자 i 가 지나는 길과 그 사이의 방향 */
  const fly = (i, d, k, join) => { const a = M.roll(i, 1) < .5, b = join ? true : M.roll(i, 2) < M.up(d), c = join ? true : M.roll(i, 7) < M.up(d); return k < 3 ? [a, b] : [a, b, c]; };
  const route = (G, f, k) => { const P = [[G.ox, G.y, null], [G.X[0], G.y, null]]; for (let j = 0; j < k; j++) { const s = f[j] ? -1 : 1, last = j === k - 1; P.push([G.X[j] + G.q, G.y + s * G.dy, j, f[j]]); if (last) P.push([G.xe, G.y + s * G.dy, j, f[j]]); else if (!f[j]) { P.push([G.X[j] + G.q * 1.25, G.y + G.dy, j, false]); break; } else { P.push([G.X[j + 1] - G.q, G.y - G.dy, j, true]); P.push([G.X[j + 1], G.y, j, true]); } } return P; };
  let memo = {};
  const tally = (d, k, join) => { const id = `${round(d * 10)}|${k}|${join ? 1 : 0}`; if (memo.id === id) return memo; const A = [0], Y = [0], N = [0]; for (let i = 0; i < 900; i++) { const f = fly(i, d, k, join), in1 = f[0], end = in1 && (k < 3 || f[1]); A.push(A[i] + (in1 ? 1 : 0)); Y.push(Y[i] + (end && f[k - 1] ? 1 : 0)); N.push(N[i] + (end && !f[k - 1] ? 1 : 0)); } return (memo = {id, A, Y, N}); };
  /* o: d 각, k 자석 수, hide 이 자석 뒤로는 보이지 않게, lead 미리 흐른 시간, have 미리 모아 둔 원자 수, goal 목표 표시, fast 막대를 빨리 감기, join 되모으기, bar 0 이면 막대 없음 */
  const chainDraw = (g, m, o) => {
    const {d, k, hide, join} = o, {small, w} = m, G = line2(m, k), {B, r, y, X, q, dy, xe, ra} = G, px = small ? 13 : 16, rate = small ? 3.6 : 4.6, fl = k < 3 ? 3.4 : 4.6, lead = o.have ? fl + o.have / rate : o.lead, t = still ? max(lead, fl + 150 / rate) : m.t + lead, dirs = [0, d, 0];
    /* 지나갈 길 */
    const pale = 'rgba(120,132,150,.4)', lw = small ? 1.3 : 2; pen.line(g, [[G.ox, y], [X[0] - r, y]], pale, lw, [4, 6]);
    for (let j = 0; j < k; j++) { const last = j === k - 1, to = last ? xe : X[j + 1] - q; for (const s of [-1, 1]) { const stop = !last && s > 0 && !(join && j === 1), xs = X[j] + q * 1.25; pen.line(g, [[X[j] + r, y + s * dy * .45], [X[j] + q, y + s * dy], [stop ? xs : to, y + s * dy], ...(last || stop ? [] : [[X[j + 1] - r, y + s * dy * .45]])], pale, lw, [4, 6]); if (stop) pen.box(g, xs + ra, y + dy - r * .42, small ? 4 : 8, r * .84, 2, '#3b4557'); } }
    oven(g, G.ox, y, G.z, m.t);
    /* 원자 */
    const i1 = floor(t * rate), i0 = max(0, floor((t - fl) * rate) - 1), x1 = xe;
    for (let i = i0; i <= i1; i++) {
      const p = (t - i / rate) / fl; if (p < 0 || p > 1) continue; const f = fly(i % 900, d, k, join), P = route(G, f, k), x = mix(G.ox, x1, p), e = P[P.length - 1]; if (x > e[0]) { if (x < e[0] + r * .7 && e[0] < xe) { g.save(); g.globalAlpha = 1 - (x - e[0]) / (r * .7); silver(g, e[0], e[1], ra, PI, DN); g.restore(); } continue; }
      if (hide != null && x > X[hide] - r * .9) continue;
      let n = 1; while (n < P.length - 1 && P[n][0] < x) n++; const a = P[n - 1], b = P[n], u = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1), yy = mix(a[1], b[1], u), j = b[2];
      if (j != null && abs(x - X[j]) < r * .5) continue;   // 자석 속을 지나는 동안
      const A = j == null ? null : (dirs[j] + (b[3] ? 0 : 180)) * RAD;
      if (join && j === 1) { g.save(); g.globalAlpha = .5; silver(g, x, yy, ra, d * RAD, UP); silver(g, x, 2 * y - yy, ra, (d + 180) * RAD, DN); g.restore(); }
      else silver(g, x, yy, ra, A, b[3] ? UP : DN);
    }
    X.forEach((x, j) => { disc(g, x, y, r, dirs[j], {hot: j === 1}); pen.text(g, ['첫째', '둘째', '셋째'][j] + (j === 1 ? ` ${num(round(d))}°` : ' 0°'), x, y - r * 1.14 - (small ? 10 : 17), px, {w: 600, c: j === 1 ? GR : C.ink}); });
    if (o.knob) { const a = d * RAD; pen.knob(g, x2(G)[0] + sin(a) * r * 1.32, y - cos(a) * r * 1.32, GR, a, m.hot === 'th' || m.hold === 'th', small ? 9 : 13); }
    const ex = xe + (small ? 12 : 22); if (hide == null) { pen.text(g, '위', ex, y - dy, px, {al: 'left', w: 600, c: UPT}); pen.text(g, '아래', ex, y + dy, px, {al: 'left', w: 600, c: DN}); } else pen.text(g, '?', ex + (small ? 6 : 14), y, small ? 30 : 54, {halo: 0, w: 600, c: 'rgba(160,58,148,.6)'});
    if (o.gone && !(small && o.bar !== 0)) pen.text(g, small ? '아래는 막아요' : '아래로 간 원자는 막아요', X[0] + q * .6, y + dy + r * .42 + (small ? 10 : 18), 13, {c: C.soft});
    /* 모은 결과. 답하기 전에는 빈 막대만 */
    const top = y + dy + r * .42 + (small ? 33 : 52), bh = small ? 15 : clamp((B.y1 - top) * .2, 18, 30), x0 = B.x0 + (small ? 40 : 70), bw = B.W - (small ? 92 : 210), blank = o.bar === 0;
    const T = tally(d, k, join), n = clamp(o.fast && !still ? floor(t < fl ? 0 : (t - fl) * rate + max(0, t - fl - 1.2) ** 2 * 14) : floor((t - fl) * rate), 0, 900), all = T.A[n], pair = join ? [1, 0] : M.chain(d, k), R = [[T.Y[n], UP, '위', UPT, pair[0]], [T.N[n], DN, '아래', DN, pair[1]]];
    pen.text(g, blank ? '첫 자석에서 위로 나온 원자 가운데' : small ? `첫 자석에서 위로 나온 ${all}개 가운데` : `첫 자석에서 위로 나온 원자 ${all}개 가운데`, B.x0, top, small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    R.forEach(([v, c, name, tc, ex1], j) => {
      const Y = top + (small ? 15 : 22) + j * (bh + (small ? 6 : 12)), f = all ? v / all : 0; pen.box(g, x0, Y, bw, bh, 5, '#e3e6f0'); pen.text(g, name, x0 - (small ? 6 : 12), Y + bh / 2, px, {al: 'right', halo: 0, w: 600, c: tc});
      if (blank) { if (o.goal && !j) { const X1 = x0 + bw * o.goal; pen.line(g, [[X1, Y - 4], [X1, Y + bh + 4]], TM, small ? 2.4 : 3.6); pen.text(g, `목표 ${num(o.goal * 100)}%`, X1 + (small ? 8 : 12), Y + bh / 2 + .5, px, {al: 'left', halo: 0, w: 600, c: TM}); } else pen.text(g, '?', x0 + bw + (small ? 8 : 14), Y + bh / 2, px, {al: 'left', halo: 0, w: 600, c: tc}); return; }
      if (f > 0) pen.box(g, x0, Y, max(4, bw * f), bh, 5, c); pen.line(g, [[x0 + bw * ex1, Y - 3], [x0 + bw * ex1, Y + bh + 3]], C.ink, small ? 1.6 : 2.4); pen.text(g, small ? `${v}개` : `${v}개 · ${num(round(f * 100))}%`, x0 + bw + (small ? 8 : 14), Y + bh / 2, px, {al: 'left', halo: 0, w: 600, c: tc});
    });
    const ny = top + (small ? 15 : 22) + 2 * (bh + (small ? 6 : 12)) + (small ? 8 : 12), say = blank ? '' : o.fast ? (small ? '막대는 빨리 감아 쌓아요' : '막대는 빨리 감아 쌓아요. 세로 금은 식으로 계산한 몫이에요') : small ? '세로 금은 계산한 몫이에요' : '세로 금은 식으로 계산한 몫, 화살은 스핀의 방향이에요'; if (say && ny < B.y1 + 4) pen.text(g, say, x0, ny, 13, {al: 'left', halo: 0, c: C.soft});
    return G;
  };
  const x2 = G => [G.X[1], G.y];
  /* 상태를 나타내는 평면: 위 성분(세로), 아래 성분(가로). 각은 실제 각의 절반 */
  const plane = (g, m, x, y, R, d, o = {}) => {
    const {small} = m, px = small ? 13 : 16, a = d * RAD / 2, ex = x + sin(a) * R, ey = y - cos(a) * R;
    g.beginPath(); g.arc(x, y, R, o.full ? 0 : -PI / 2, o.full ? 2 * PI : 0); g.strokeStyle = '#ccd2e0'; g.lineWidth = 1.5; g.setLineDash([4, 5]); g.stroke(); g.setLineDash([]);
    pen.line(g, [[x, o.full ? y + R * 1.06 : y], [x, y - R * 1.08]], '#9aa6b3', small ? 1.2 : 1.8); pen.line(g, [[o.full ? x - R * 1.06 : x, y], [x + R * 1.08, y]], '#9aa6b3', small ? 1.2 : 1.8);
    if (o.parts) { pen.line(g, [[ex, ey], [x, ey]], 'rgba(217,100,12,.5)', 1.6, [4, 4]); pen.line(g, [[ex, ey], [ex, y]], 'rgba(35,96,196,.5)', 1.6, [4, 4]); pen.line(g, [[x, y], [x, ey]], UP, small ? 5 : 8); pen.line(g, [[x, y], [ex, y]], DN, small ? 5 : 8); }
    pen.arrow(g, x, y, ex, ey, GR, small ? 3.4 : 6);
    if (d > 20 && !o.full) { g.beginPath(); g.arc(x, y, R * .36, -PI / 2, -PI / 2 + a); g.strokeStyle = GR; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); const b = a / 2; pen.text(g, `${num(round(d / 2))}°`, x + sin(b) * R * .54, y - cos(b) * R * .54, px, {w: 600, c: GR}); }
  };
  /* 실제 방향: 자석을 돌려도 스핀 화살은 그대로다 */
  const comps = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, t = clock(m, 8, 4), d = key(t, [[.5, 0], [3, 120], [7.1, 120], [8, 0]]), c1 = B.x0 + B.W * .17, R = min(B.W * (small ? .25 : .26), B.H * .62), yb = B.y0 + B.H * .5 + R * .52, r = min(R * .5, B.W * .12), x = B.x0 + B.W * (small ? .44 : .42), yc = yb - R * .5, bx = B.x1 - (small ? 70 : 120), bw = small ? 28 : 56;
    disc(g, c1, yc, r, d, {hot: 1}); pen.arrow(g, c1, yc + r * .62, c1, yc - r * .62, GR, small ? 3.4 : 6); pen.text(g, '실제 방향', c1, yb - R - (small ? 12 : 24), px, {w: 600}); pen.text(g, `자석을 ${num(round(d))}°`, c1, yc + r * 1.14 + (small ? 13 : 22), px, {w: 600, c: GR});
    plane(g, m, x, yb, R, d, {parts: 1}); pen.text(g, '상태의 평면', x + R * .5, yb - R - (small ? 12 : 24), px, {w: 600}); pen.text(g, small ? '위' : '위 성분', x - (small ? 6 : 12), yb - R * .8, px, {al: 'right', w: 600, c: UPT}); pen.text(g, '아래 성분', x + R * .55, yb + (small ? 14 : 22), px, {w: 600, c: DN});
    const p = M.up(d), H = R; pen.box(g, bx, yb - H, bw, H, 4, DN); pen.box(g, bx, yb - H * p, bw, H * p, p > .98 ? 4 : 0, UP); pen.text(g, '제곱한 몫', bx + bw / 2, yb - R - (small ? 12 : 24), px, {w: 600});
    if (p > .14) pen.text(g, `${num(round(p * 100))}%`, bx + bw + 6, yb - H * p / 2, px, {al: 'left', w: 600, c: UPT}); if (p < .86) pen.text(g, `${num(round(100 - p * 100))}%`, bx + bw + 6, yb - H * (1 + p) / 2, px, {al: 'left', w: 600, c: DN});
  };
  const twice = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, t = clock(m, 10, 4.1), f = key(t, [[.4, 0], [3.4, 360], [5.2, 360], [8.2, 720], [10, 720]]), R = min(B.H * .21, B.W * .13), y = B.y0 + (small ? 22 : 40) + R, c1 = B.x0 + B.W * .26, c2 = B.x0 + B.W * .74;
    const th = (f % 360) * RAD; g.beginPath(); g.arc(c1, y, R, 0, 7); g.strokeStyle = '#ccd2e0'; g.lineWidth = 1.5; g.stroke(); pen.arrow(g, c1 - sin(th) * R * .5, y + cos(th) * R * .5, c1 + sin(th) * R, y - cos(th) * R, C.ink, small ? 4 : 7);
    plane(g, m, c2, y, R, f, {full: 1}); pen.text(g, '실제 방향', c1, y - R - (small ? 11 : 20), px, {w: 600}); pen.text(g, '상태의 평면', c2, y - R - (small ? 11 : 20), px, {w: 600, c: GR});
    pen.text(g, `${num(round(f))}°`, c1, y + R + (small ? 12 : 22), px, {w: 600}); pen.text(g, `${num(round(f / 2))}°`, c2, y + R + (small ? 12 : 22), px, {w: 600, c: GR});
    const x0 = B.x0 + (small ? 30 : 50), x1 = B.x1 - (small ? 16 : 40), yt = y + R + (small ? 34 : 62), yb = B.y1 - (small ? 20 : 34), ym = (yt + yb) / 2, X = v => mix(x0, x1, v / 720), Y = v => ym - v * (yb - yt) / 2, pts = b => { const q = []; for (let v = 0; v <= b; v += 4) q.push([X(v), Y(M.amp(v))]); q.push([X(b), Y(M.amp(b))]); return q; };
    pen.line(g, [[x0, ym], [x1, ym]], '#9aa6b3', 1.5); for (const v of [360, 720]) pen.line(g, [[X(v), yt], [X(v), yb]], '#d3d8e4', 1.4, [4, 5]); pen.line(g, pts(720), '#dcc6da', small ? 1.8 : 2.6); pen.line(g, pts(f), GR, small ? 2.6 : 4); pen.dot(g, X(f), Y(M.amp(f)), small ? 5 : 8, GR);
    pen.text(g, '+1', x0 - 6, Y(1), px, {al: 'right', halo: 0, w: 600}); pen.text(g, '−1', x0 - 6, Y(-1), px, {al: 'right', halo: 0, w: 600}); pen.text(g, '한 바퀴', X(360), yb + (small ? 12 : 18), px, {halo: 0, c: C.soft}); pen.text(g, '두 바퀴', min(X(720), B.x1 - (small ? 20 : 24)), yb + (small ? 12 : 18), px, {halo: 0, c: C.soft});
  };
  const pc = x => `${num(x, 1).replace(/\.0$/, '')}%`;
  const part2 = {
    k: '이어', nick: '이어 재기', s: {th: 60, nn: 0}, b: {th: 60, nn: 0}, act: 'th', cols: '1fr 1fr 1fr 1.05fr',
    n: {
      th: {i: 1, at: [0, 0], n: '둘째 자석의 각', u: '°', min: 0, max: 180, step: 5, x0: 0, c: GR, tag: () => ''},
      nn: {i: 1, at: [0, 1], n: '자석의 수', opts: ['둘', '셋'], c: SP, tag: () => ''},
      a: {at: [1, 0], n: '위 성분', d: 2, c: GR, f: s => M.amp(ang(s)), tag: () => '', e: s => `cos(${tint(GR, num(s.th) + '°')} ÷ 2)`},
      p: {at: [2, 0], n: '둘째에서 위로', u: '%', d: 0, c: UP, t: UPT, f: s => M.up(ang(s)) * 100, tag: () => '', e: s => `${tint(GR, num(M.amp(s.th), 2))}²`},
      r: {at: [3, .5], n: '끝에서 아래로', u: '%', d: 1, c: DN, lo: () => 0, hi: () => 100, f: s => M.chain(ang(s), cnt(s))[1] * 100, tag: () => '', e: s => (cnt(s) < 3 ? `100% − ${tint(UPT, pc(M.up(s.th) * 100))}` : `${tint(UPT, pc(M.up(s.th) * 100))} × ${pc(M.down(s.th) * 100)}`)},
    },
    l: [['th', 'a', '절반의 각'], ['a', 'p', '제곱'], ['p', 'r'], ['nn', 'r']],
    steps: [
      {
        k: '예상', h: '위로 나온 원자만 골라<br>옆으로 눕힌 자석에 넣으면?', p: '첫째 자석에서 아래로 간 원자는 막았어요. 남은 원자의 스핀은 모두 위를 향해요. 둘째 자석은 90° 눕혀 놓았어요.',
        s: {th: 90, nn: 0}, b: {th: 90, nn: 0}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['휘지 않고 곧게 간다', '모두 한쪽으로 간다', '반씩 두 갈래로 간다'],
        a: {h: '하나하나는 어느 쪽일지 몰라도<br>모으면 반씩이에요', show: [], ui: {ask: 2}, p: ['화살을 옆에서 재면 0일 것 같지요? 그래도 나오는 값은 +ħ/2 아니면 −ħ/2뿐이에요. 평균만 0이 돼요.', '원자는 모두 똑같이 준비됐어요. 그런데도 어떤 것은 이쪽, 어떤 것은 저쪽으로 가요. 모으면 반씩이에요.', '맞아요. 재어서 나오는 값은 늘 +ħ/2 아니면 −ħ/2예요. 반씩 나와서 평균이 0이 돼요.']},
        go: '각을 바꾸면 어떻게 될까요?',
      },
      {
        k: '또 재기', h: '같은 방향으로 또 재면<br>모두 위로 나와요', p: '한 번 위로 나온 원자는 같은 방향의 자석에서 언제나 다시 위로 가요. 첫째 자석이 원자를 「위」 상태로 골라 준비한 셈이에요. 자석의 + 쪽으로 나오면 위라고 부를게요.',
        s: {th: 0, nn: 0}, b: {th: 0, nn: 0}, show: ['th', 'p'], lit: ['th', 'p'], fix: 1, ui: {same: 1},
      },
      {
        k: '기울이면', h: '60° 기울이면<br>넷 가운데 셋이 위로 가요', p: '기울인 자석에서도 갈래는 둘뿐이에요. 달라지는 것은 두 갈래로 나뉘는 비율이에요. 하나씩 쏘아 모으면 75%와 25%로 다가가요.',
        s: {th: 60, nn: 0}, b: {th: 60, nn: 0}, show: ['th', 'p'], lit: ['th', 'p'], fix: 1, ui: {tilt: 1},
      },
      {
        k: '두 성분', h: '자석을 120° 기울여도<br>상태는 절반만 돌아요', p: '스핀의 상태는 「위 성분」과 「아래 성분」, 두 수로 적어요. 정반대인 위와 아래가 이 평면에서는 직각이라 각이 절반이 돼요. 성분을 제곱하면 나뉘는 비율이에요.',
        s: {th: 120, nn: 0}, b: {th: 120, nn: 0}, show: ['th', 'a', 'p'], lit: ['a', 'p'], fix: 1, ui: {comps: 1},
      },
      {
        k: '지워짐', h: '막아 없앤 아래가<br>셋째 자석에서 다시 나와요', p: '위로 나온 원자를 90° 눕혀 재고, 다시 처음 방향으로 재요. 절반만 남은 뒤 또 반씩, 25%와 25%예요. 옆으로 재는 순간 「위였다」는 정보가 지워진 거예요.',
        s: {th: 90, nn: 1}, b: {th: 90, nn: 1}, show: ['th', 'nn', 'a', 'p', 'r'], lit: ['nn', 'r'], fix: 1, ui: {erase: 1},
      },
      {
        k: '한 바퀴', h: '한 바퀴 돌리면 부호가 바뀌고<br>두 바퀴에야 돌아와요', p: '각이 절반으로 들어가서 생기는 일이에요. 부호만 바뀐 원자는 혼자서는 구별되지 않아요. 돌리지 않은 갈래와 겹쳐야 드러나고, 1975년 중성자의 간섭으로 확인했어요.',
        s: {th: 0, nn: 0}, b: {th: 0, nn: 0}, show: [], lit: [], fix: 1, ui: {twice: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = M.chain(s.th, cnt(s))[1] * 100; return q < .05 ? (s.th < 90 ? '같은 방향이면<br>아래는 나오지 않아요' : '위로 나온 것이 없어<br>셋째에 닿지 못해요') : cnt(s) < 3 ? `${pc(M.up(s.th) * 100)}는 위로,<br>${pc(q)}는 아래로 가요` : `없앴던 아래가<br>${pc(q)}만큼 다시 나와요`; }, p: '둘째 자석을 돌리고 자석의 수도 바꿔 보세요. 기울인 방향의 스핀은 두 파울리 행렬을 섞은 것이고, 어느 각에서나 고윳값은 ±ħ/2예요. <b>Ŝ<sub>θ</sub> = (ħ/2)(σ<sub>z</sub> cos θ + σ<sub>x</sub> sin θ)</b>',
        s: {th: 60, nn: 0}, b: {th: 60, nn: 0}, act: 'th', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '둘째 자석에서 25%만<br>위로 나오게 각을 맞추세요', p: '위로 나올 확률은 cos²(θ/2)예요. 둘째 자석을 돌려 놓고 확인을 누르세요.',
            s: {th: 90, nn: 0}, b: {th: 90, nn: 0}, act: 'th', show: [], lit: ['th'], fix: ['nn'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.th - 120) < 1,
            yes: '맞았어요.<br>120°예요', yp: 'cos²(θ/2) = 1/4이면 cos(θ/2) = 1/2, θ/2 = 60°예요. 그래서 θ = 120°예요.',
            no: ({s}) => (s.th < 120 ? '아직 25%보다 많이 나와요. 각의 절반을 넣었는지 살펴보세요.' : '너무 기울였어요. 25%보다 적게 나와요.'),
          },
          {
            h: '둘째를 60° 기울이면<br>셋째에서 아래로 몇 분의 몇일까요?', p: '첫째에서 위로 나온 원자가 1이에요. 둘째에서도 위쪽만 통과시키고, 셋째는 다시 처음 방향이에요.',
            s: {th: 60, nn: 1}, b: {th: 60, nn: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {mid: 1}, after: {mid: 2}, ask: ['3/16', '1/4', '9/16'], ok: 0,
            yes: '맞았어요.<br>3/16이에요', yp: '둘째에서 위로 cos² 30° = 3/4, 셋째에서 아래로 sin² 30° = 1/4이에요. 곱하면 3/16, 약 19%예요.',
            why: ['', '1/4은 셋째 자석에서 나뉘는 비율이에요. 둘째에서 막힌 원자도 있어요.', '9/16은 셋째에서 위로 나오는 몫이에요. 아래로 나오는 몫을 물었어요.'],
          },
          {
            h: '둘째의 두 갈래를 재지 않고<br>다시 모으면 셋째에서는?', p: '90° 눕힌 둘째 자석에서 아무것도 막지 않아요. 어느 갈래였는지 알 수 있는 흔적도 남기지 않고, 두 갈래의 길이를 꼭 맞춰 하나로 모아요.',
            s: {th: 90, nn: 1}, b: {th: 90, nn: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {join: 1}, after: {join: 2}, ask: ['반씩 나뉜다', '모두 위로 간다', '모두 아래로 간다'], ok: 1,
            yes: '맞았어요.<br>모두 위로 가요', yp: '두 성분이 그대로 더해져 처음의 「위」 상태로 돌아와요. 정보를 지운 것은 자석이 아니라, 한 갈래를 막거나 어느 쪽인지 잰 일이에요.',
            why: ['반씩 나뉘는 것은 둘째에서 쟀을 때예요. 이번에는 어느 갈래였는지 남지 않아요.', '', '두 성분을 그대로 더하면 어떤 상태가 될까요? 처음에 무엇을 나눴는지 떠올려 보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    knobs(m) { if (!(m.ui.free || m.ui.aim === 1)) return []; const G = line2(m, m.ui.free ? cnt(m.s) : 2), a = m.s.th * RAD; return [{id: 'th', x: G.X[1] + sin(a) * G.r * 1.32, y: G.y - cos(a) * G.r * 1.32, r: 36}]; },
    pull(m, id, x, y) { const G = line2(m, m.ui.free ? cnt(m.s) : 2); m.mem.own = 1; m.set({th: clamp(round(abs(atan2(x - G.X[1], G.y - y)) / RAD / 5) * 5, 0, 180)}, 'th'); },
    draw(g, w, h, m) {
      const {ui, s} = m; room(g, w, h, m);
      if (ui.comps) return comps(g, w, h, m);
      if (ui.twice) return twice(g, w, h, m);
      if (ui.ask) return chainDraw(g, m, ui.ask < 2 ? {d: 90, k: 2, hide: 1, bar: 0, gone: 1, lead: 2} : {d: 90, k: 2, have: 450});
      if (ui.same) return chainDraw(g, m, {d: 0, k: 2, have: 40});
      if (ui.tilt) return chainDraw(g, m, {d: still ? 60 : key(m.t, [[.2, 0], [1.3, 60]]), k: 2, lead: 2.4, fast: 1});
      if (ui.erase) return chainDraw(g, m, {d: 90, k: 3, have: 450});
      if (ui.mid) return chainDraw(g, m, ui.mid < 2 ? {d: 60, k: 3, hide: 2, bar: 0, lead: 3} : {d: 60, k: 3, have: 600});
      if (ui.join) return chainDraw(g, m, ui.join < 2 ? {d: 90, k: 3, hide: 2, bar: 0, lead: 3, join: 1} : {d: 90, k: 3, have: 60, join: 1});
      if (ui.aim) return chainDraw(g, m, ui.aim < 2 ? {d: s.th, k: 2, hide: 1, bar: 0, lead: 2, knob: 1, goal: .25} : {d: s.th, k: 2, have: 600});
      return chainDraw(g, m, {d: s.th, k: cnt(s), have: 600, knob: 1});
    },
  };
  Flow.add('X54-03', {parts: [part1, part2]});
})();
