/* III1-09 전자기파의 이용: 공항 검색대, 자외선 살균기, 전자레인지, 산 너머 방송을 직접 다뤄 본다. 계산은 III1-09-model.js
   영역의 이름보다 성질이 먼저다. 어떤 성질 때문에 그 일에 쓰는지 장면으로 보여 준다. 색은 III1-08 의 스펙트럼과 같다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix} = Flow, M = window.III1_09, {packet, rgb, css} = Flow.light;
  const {min, max, abs, round, floor, PI, cos, sin, hypot, atan2, exp, log, sqrt} = Math, TAU = PI * 2;
  const TONE = {gamma: '#6b5ca5', xray: '#3f66b8', uv: '#8447bd', vis: '#b07800', ir: '#b5402f', mw: '#b4620c', radio: '#806820', none: '#566472'};

  const rnd = n => { const x = sin(n * 12.9898 + 4.13) * 43758.5453; return x - floor(x); };
  const arc = (g, x, y, r, a, b, c, w = 3) => { g.beginPath(); g.arc(x, y, max(.5, r), a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const edge = (g, x, y, w, h, r, c, lw = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const wavy = (g, x1, y1, x2, y2, am, wl, ph, c, w = 3) => {
    const L = hypot(x2 - x1, y2 - y1), n = max(8, round(L / 3)), a = atan2(y2 - y1, x2 - x1), p = [];
    for (let i = 0; i <= n; i++) { const u = L * i / n, d = am * sin(TAU * (u / wl - ph)) * min(1, u / 14, (L - u) / 14); p.push([x1 + cos(a) * u - sin(a) * d, y1 + sin(a) * u + cos(a) * d]); }
    pen.line(g, p, c, w);
  };
  /* 장면마다 780×480 으로 그리고 빈 자리에 맞춰 줄인다. 글자는 줄이지 않고 따로 얹는다 */
  const view = (m, W = 780, H = 480) => {
    const {A} = m, k = min((A.x1 - A.x0) / W, (A.y1 - A.y0) / H), x0 = A.x0 + (A.x1 - A.x0 - W * k) / 2, y0 = A.y0 + (A.y1 - A.y0 - H * k) / 2;
    return {k, X: x => x0 + x * k, Y: y => y0 + y * k, in(g, f) { g.save(); g.translate(x0, y0); g.scale(k, k); f(); g.restore(); }};
  };
  const tag = (g, m, v, t, x, y, o = {}) => pen.chip(g, t, v.X(x), v.Y(y) + (o.dy || 0), m.fs, {W: m.w, ...o});
  /* 크게 본 동그라미: (a, b) 를 (x, y) 에 크게 그린다 */
  const lens = (g, a, b, x, y, R, f) => {
    const t = atan2(y - b, x - a), u = [x - sin(t) * R, y + cos(t) * R], v = [x + sin(t) * R, y - cos(t) * R];
    pen.area(g, [[a, b], u, v], 'rgba(110,130,150,.12)');
    arc(g, a, b, 13, 0, 7, '#6d7c88', 2.4);
    g.save(); g.shadowColor = 'rgba(30,60,90,.2)'; g.shadowBlur = 10; pen.dot(g, x, y, R, '#fff'); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); f(); g.restore();
    arc(g, x, y, R, 0, 7, '#c3ced6', 3);
  };
  /* 글과 단계 이름이 놓인 자리는 옅게 덮는다 */
  const veil = (g, m, c) => {
    if (!m.A.x0) return;
    const f = (x, y, w, h, a, b) => { const q = g.createLinearGradient(...a, ...b); q.addColorStop(0, `rgba(${c},.96)`); q.addColorStop(.82, `rgba(${c},.84)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, w, h); };
    f(0, 0, m.A.x0, m.h, [0, 0], [m.A.x0, 0]); f(0, 0, m.w, 78, [0, 0], [0, 78]);
  };
  const clock = (m, e) => { m.mem.T = (m.mem.T || 0) + e; };
  const start = m => { m.mem.T = 0; };

  /* ── 1. 뚫기: 공항 검색대. 가방 높이 20 cm = 160 */
  const RAY = ['vis', 'xray', 'gamma'], RN = ['빛', 'X선', '감마선'];
  const cloth = s => M.through(RAY[s.w], 'cloth', 20), both = s => cloth(s) * M.through(RAY[s.w], 'steel', s.d);
  const pct = x => (x > 0 && x < .05 ? '거의 0' : x < .05 ? '0' : num(x, x < 9.95 ? 1 : 0));
  const shade = I => { const q = clamp(I, 0, 1) ** .7; return `rgb(${[[22, 244], [32, 248], [44, 251]].map(c => round(mix(...c, q))).join()})`; };
  const wrench = (g, x, y, s, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a);
    pen.line(g, [[-s * .3, 0], [s * .3, 0]], c, s * .13);
    arc(g, -s * .4, 0, s * .1, PI + .75, 3 * PI - .75, c, s * .09); arc(g, s * .4, 0, s * .1, .75, TAU - .75, c, s * .09);
    g.restore();
  };
  /* 화면에 뜬 가방 사진 */
  const bagPhoto = (g, x, y, w, h, id, d) => {
    const I = M.through(id, 'cloth', 20), S = M.through(id, 'steel', d), B = (a, b, c, e, r, q) => pen.box(g, x + a * w, y + b * h, c * w, e * h, r * h, shade(q));
    g.fillStyle = shade(1); g.fillRect(x, y, w, h);
    edge(g, x + .38 * w, y + .06 * h, .24 * w, .2 * h, .06 * h, shade(I * .55), .035 * h);
    B(.07, .16, .86, .76, .08, I * .72); B(.09, .19, .82, .7, .06, I);
    B(.13, .25, .33, .56, .04, I * .9); B(.17, .25, .25, .56, .03, I * .82); pen.line(g, [[x + .295 * w, y + .27 * h], [x + .295 * w, y + .79 * h]], shade(I * .72), 2);
    B(.5, .3, .2, .46, .04, I * .88);
    const W = I * M.through(id, 'water', 6); B(.76, .34, .1, .46, .04, W); B(.785, .27, .05, .09, .01, W);
    wrench(g, x + .46 * w, y + .54 * h, w * .56, -.42, shade(I * S));
  };
  /* 손 사진: 밝기를 뒤집은 병원 사진 */
  const handPhoto = (g, x, y, w, h) => {
    g.fillStyle = '#141d27'; g.fillRect(x, y, w, h);
    const u = h, cx = x + w / 2, cy = y + h * .66, P = (a, b) => [cx + a * u, cy + b * u], F = [[-.15, -.1, -.26, -.42], [-.055, -.13, -.085, -.55], [.045, -.13, .06, -.53], [.14, -.1, .2, -.42]], fl = '#55636f', bo = '#f1f5f8';
    pen.line(g, [P(0, .05), P(0, .4)], fl, u * .24); oval(g, ...P(0, .02), u * .2, u * .18, fl);
    for (const [a, b, c, d] of F) pen.line(g, [P(a, b + .06), P(c, d)], fl, u * .088);
    pen.line(g, [P(.12, .1), P(.29, -.04), P(.35, -.17)], fl, u * .095);
    F.forEach(([a, b, c, d], i) => {
      const at = k => P(mix(a, c, k), mix(b, d, k)); pen.line(g, [P(-.06 + i * .04, .1), at(.0)], bo, u * .032);
      for (const [p, q] of [[.09, .45], [.54, .76], [.85, .97]]) pen.line(g, [at(p), at(q)], bo, u * .034);
    });
    for (const p of [[[.09, .13], [.19, .05]], [[.215, .025], [.285, -.045]], [[.305, -.075], [.335, -.15]]]) pen.line(g, p.map(q => P(...q)), bo, u * .034);
    for (const [a, b] of [[-.065, .15], [-.02, .17], [.03, .165], [.07, .14]]) pen.dot(g, ...P(a, b), u * .024, bo);
    pen.line(g, [P(-.045, .22), P(-.04, .4)], bo, u * .045); pen.line(g, [P(.045, .22), P(.04, .4)], bo, u * .036);
  };
  const monitor = (g, f) => {
    pen.box(g, 618, 330, 24, 62, 3, '#8794a0'); pen.box(g, 570, 388, 120, 12, 6, '#6d7b87');
    pen.box(g, 486, 112, 288, 222, 12, '#39454f'); g.save(); g.beginPath(); g.rect(498, 124, 264, 198); g.clip(); f(498, 124, 264, 198); g.restore();
  };
  /* 나오는 곳: 전등, X선관(전자가 금속에 부딪힌다), 원자핵 */
  const source = (g, w, t, mask) => {
    pen.box(g, 188, 18, 144, 56, 10, '#4c5a66'); pen.box(g, 196, 25, 128, 42, 8, w === 1 && !mask ? '#dfeaf3' : '#5f6e7b');
    if (mask) return;
    if (!w) { pen.dot(g, 260, 50, 24, 'rgba(255,221,120,.5)'); pen.dot(g, 260, 50, 14, '#ffe9a6'); pen.box(g, 252, 26, 16, 12, 3, '#aab5bf'); }
    if (w === 1) {
      pen.area(g, [[232, 32], [254, 32], [240, 60], [232, 60]], '#8d6a3c'); pen.line(g, [[205, 46], [234, 46]], '#8794a0', 7); pen.line(g, [[300, 38], [306, 42], [300, 46], [306, 50], [300, 54]], C.orange, 3);
      for (let i = 0; i < 4; i++) pen.dot(g, 296 - ((t * 1.6 + i / 4) % 1) * 46, 45 + (i % 2) * 4, 3.4, C.blue);
    }
    if (w === 2) for (const [a, b, c] of [[-9, -7, '#d2584a'], [8, -9, '#5a7fc0'], [-1, 4, '#d2584a'], [-13, 5, '#5a7fc0'], [12, 4, '#d2584a'], [1, -14, '#d2584a'], [2, 13, '#5a7fc0']]) pen.ball(g, 260 + a + sin(t * 23 + a) * .8, 46 + b, 8, c);
  };
  const YD = 432, SY = 74;
  /* 부채꼴로 내려가는 광자: 저마다 무엇을 만나 어디서 멈추는지 물질의 두께로 정한다 */
  const beam = (g, t, mu, y0, y1, c, dead, hide) => {
    for (let i = 0; i < 15; i++) {
      const xb = 132 + i * 256 / 14, at = y => 260 + (xb - 260) * (y - SY) / (YD - SY), sum = [0];
      for (let y = y0; y < y1; y += 2) sum.push(sum[sum.length - 1] + mu(at(y), y) * 2);
      const I = y => exp(-sum[clamp(floor((y - y0) / 2), 0, sum.length - 1)]);
      const cut = [SY, y0]; for (let y = y0 + 16; y < y1; y += 16) cut.push(y); cut.push(y1, YD);
      g.save(); for (let j = 1; j < (hide ? 2 : cut.length); j++) { const q = I(cut[j]); if (q < .02) break; g.globalAlpha = .34 * q; pen.line(g, [[at(cut[j - 1]), cut[j - 1]], [at(cut[j]), cut[j]]], c, 3); } g.restore();
      for (let j = 0; j < 2; j++) {
        const ph = t * .8 + j / 2 + rnd(i + 3) * .5, n = floor(ph), y = SY + (ph - n) * (YD - SY + 40), z = sum.findIndex(v => v > -log(max(1e-9, rnd(n * 31 + i * 7.3 + j * 101)))), ys = z < 0 ? YD : y0 + z * 2;
        if (hide && y > y0) continue;
        if (y < ys) pen.line(g, [[at(max(SY, y - 18)), max(SY, y - 18)], [at(y), y]], c, 5);
        else if (y - ys < 40) { g.globalAlpha = 1 - (y - ys) / 40; arc(g, at(ys), ys, 4 + (y - ys) * .16, 0, 7, z < 0 ? c : dead, 2.6); g.globalAlpha = 1; }
      }
      const q = hide ? 0 : I(y1); pen.box(g, xb - 8.4, YD + 4, 16.8, 14, 2, `rgb(${[[52, 255], [63, 255], [74, 255]].map((v, u) => round(mix(...v, q * [.55, .8, 1][u]))).join()})`);
    }
  };
  const cure = (g, m, v, t) => {
    const n = min(7, floor(t / .55) + 1), P = [292, 226], glow = n / 7, c = TONE.gamma;
    v.in(g, () => {
      arc(g, 270, 246, 208, 0, 7, '#dbe2e9', 26); arc(g, 270, 246, 208, 0, 7, '#eef2f6', 14);
      for (const x of [156, 384]) oval(g, x, 262, 13, 26, '#e3b695');
      pen.area(g, [[256, 122], [270, 98], [284, 122]], '#e3b695'); oval(g, 270, 250, 112, 136, '#efc9ab'); oval(g, 270, 252, 92, 114, '#f3dcd8');
      for (let i = 0; i < 9; i++) for (const d of [-1, 1]) arc(g, 270 + d * (26 + (i % 3) * 22), 176 + floor(i / 3) * 62 + (i % 2) * 14, 17, i, i + 3.6, '#e2b8b3', 5);
      pen.line(g, [[270, 144], [270, 360]], '#dba9a4', 4);
      for (let i = 0; i < 7; i++) {
        const a = -PI / 2 + .3 + i * TAU / 7, s = [270 + cos(a) * 208, 246 + sin(a) * 208], b = atan2(P[1] - s[1], P[0] - s[0]), L = hypot(P[0] - s[0], P[1] - s[1]), on = i < n;
        g.save(); g.translate(...s); g.rotate(b); pen.box(g, -20, -15, 36, 30, 6, on ? '#59487f' : '#9aa7b2'); pen.box(g, 12, -7, 12, 14, 2, '#3f4b55');
        if (on) { pen.box(g, 24, -6, L + 70, 12, 4, 'rgba(107,92,165,.24)'); for (let j = 0; j < 3; j++) { const q = (t * .7 + j / 3 + i * .13) % 1; pen.line(g, [[24 + q * (L + 40), 0], [38 + q * (L + 40), 0]], c, 4.4); } }
        g.restore();
      }
      const q = g.createRadialGradient(...P, 0, ...P, 46); q.addColorStop(0, `rgba(255,120,60,${.2 + .7 * glow})`); q.addColorStop(1, 'rgba(255,120,60,0)'); pen.dot(g, ...P, 46, q);
      pen.dot(g, ...P, 15, '#7c2f3a'); pen.dot(g, P[0] - 4, P[1] - 4, 5, '#a9525c');
      pen.line(g, [[548, 402], [766, 402]], C.line, 3); pen.box(g, 572, 402 - 36, 60, 36, 5, 'rgba(107,92,165,.55)'); pen.box(g, 678, 402 - 36 * n, 60, 36 * n, 5, C.orange);
    });
    const {fs} = m, f = (t2, x, y, o) => pen.text(g, t2, v.X(x), v.Y(y), fs, o), dy = m.small ? 12 : 18;
    pen.text(g, '1', v.X(602), v.Y(366) - dy, fs + 2, {w: 600, c}); pen.text(g, `${M.focusDoseRatio(n)}배`, v.X(708), v.Y(402 - 36 * n) - dy, fs + 2, {w: 600, c: C.orangeT});
    f('한 줄기', 602, 402 + dy / v.k, {c: C.soft}); f('모인 곳', 708, 402 + dy / v.k, {c: C.soft});
    tag(g, m, v, '암세포', m.small ? 396 : 420, m.small ? 262 : 254, {al: 'left', c: '#8a2f3c'});
  };
  const pass = {
    k: '투과', nick: '뚫고 지나가는 빛', s: {w: 1, d: 1}, b: {w: 1, d: 1}, act: 'w', cols: '1.35fr 1fr 1fr 1.1fr', fork: 'E',
    n: {
      w: {i: 1, at: [0, 0], n: '비추는 전자기파', opts: ['빛', 'X선', '감마선'], short: ['빛', 'X선', '감마'], c: TONE.xray},
      d: {i: 1, at: [0, 1], n: '쇠의 두께', u: 'cm', d: 1, min: .5, max: 5, step: .5, c: '#5d6b77'},
      E: {at: [1, 0], n: '광자 하나의 에너지', u: 'eV', c: C.plum, f: s => M.EV[RAY[s.w]], fmt: x => (x < 10 ? '2' : x < 2e5 ? '10만' : '125만'), tag: () => '', plain: 1, e: s => ['가장 약해요', '빛의 5만 배', 'X선의 12배쯤'][s.w]},
      a: {at: [2, 0], n: '옷을 지난 비율', u: '%', c: C.blue, f: s => 100 * cloth(s), fmt: pct, tag: () => '', plain: 1, e: () => '옷가방 20 cm'},
      c: {at: [2, 1], n: '쇠까지 지난 비율', u: '%', c: C.ink, f: s => 100 * both(s), fmt: pct, tag: () => '', lo: () => 0, hi: () => 105, e: s => (s.w ? `${tint(C.blue, num(100 * cloth(s)) + '%')} × ${pct(100 * M.through(RAY[s.w], 'steel', s.d))}%` : '옷에서 이미 멈췄어요')},
      z: {at: [3, .5], n: '사진의 밝기 차이', u: '%', c: C.orange, t: C.orangeT, f: s => 100 * M.shadow(RAY[s.w], s.d), fmt: pct, tag: () => '', lo: () => 0, hi: () => 90, e: s => `${tint(C.blue, pct(100 * cloth(s)) + '%')} − ${tint(C.ink, pct(100 * both(s)) + '%')}`},
    },
    l: [['w', 'E'], ['E', 'a', '셀수록 잘 뚫어요'], ['E', 'c'], ['d', 'c', '두꺼울수록 막아요'], ['a', 'z'], ['c', 'z']],
    claim: m => (m.s.w ? `${RN[m.s.w]}은 쇠 ${num(m.s.d, 1)} cm를<br>${pct(100 * M.through(RAY[m.s.w], 'steel', m.s.d))}% 지나가요` : '빛은 쇠가 얇아도<br>옷가방을 지나지 못해요'),
    enter: start, tick: clock,
    steps: [
      {
        k: '예상', h: '가방의 X선 사진에서<br>진하게 찍히는 것은?', p: '옷 사이에 쇠 렌치가 들어 있어요. X선은 위에서 나와 아래 판에 닿아요.', s: {w: 1, d: 1}, show: [], fix: 1, ui: {hide: 1}, ask: ['포개 놓은 옷', '쇠 렌치', '둘 다 똑같이'],
        a: {h: '쇠 렌치는 진하고<br>옷은 옅어요', p: ['옷은 X선을 많이 지나 보내요. 쇠에서는 대부분 멈춰서 아래 판에 X선이 닿지 못한 자리가 진하게 나와요.', '맞아요. X선이 쇠에서 대부분 멈춰서 아래 판에 닿지 못한 자리가 진하게 나와요.', '똑같이 지나간다면 아무 모양도 안 보일 거예요. X선은 옷은 지나가고 쇠에서는 대부분 멈춰요.'], show: ['a', 'c'], ui: {}}, go: '빛은 왜 안 될까요?',
      },
      {k: '빛', h: '눈에 보이는 빛은<br>가방 겉에서 멈춰요', p: '가시광선은 가방 천에 흡수되거나 튕겨 나와서 아래 판까지 오지 못해요. 그래서 눈으로는 가방 겉만 보여요.', s: {w: 0, d: 1}, b: {w: 0, d: 1}, show: ['E', 'a'], lit: ['w', 'E', 'a']},
      {k: 'X선', h: 'X선은 옷을 뚫고<br>쇠에서 대부분 멈춰요', p: '광자 하나의 에너지가 빛의 5만 배예요. 그래도 원자가 무겁고 빽빽한 쇠는 잘 지나지 못해요.', s: {w: 1, d: 1}, b: {w: 0, d: 1}, show: ['E', 'a', 'c']},
      {k: '그림자', h: '지나온 양의 차이가<br>곧 그림이에요', p: '옷 자리에는 63%, 쇠 자리에는 3.5%가 닿아요. 이 차이가 클수록 사진이 또렷해요. 물병은 그 사이여서 옅은 회색이에요.', s: {w: 1, d: 1}},
      {k: '뼈', h: '뼈도 살보다<br>X선을 많이 막아요', p: '병원 사진은 밝기를 뒤집어서 뼈가 하얗게 보여요. 여러 방향에서 찍은 그림자를 모으면 몸속 단면이 나와요. 이것이 CT예요.', s: {w: 1, d: 1}, show: [], lit: ['w'], fix: 1, ui: {hand: 1}},
      {k: '감마선', h: '감마선은 쇠까지 뚫어서<br>그림자가 옅어요', p: '<b>감마선</b>은 원자핵에서 나오고 에너지가 가장 커요. 가방보다는 두꺼운 쇠 배관 속에 금이 갔는지 볼 때 써요.', s: {w: 2, d: 1}, b: {w: 1, d: 1}},
      {k: '모으기', h: '여러 줄기를 모으면<br>모인 곳만 세져요', p: '한 줄기는 약해서 지나는 곳이 덜 다쳐요. 줄기가 만나는 암세포만 크게 다쳐요. 포장한 주사기나 식품도 감마선으로 뜯지 않고 멸균해요.', s: {w: 2, d: 1}, b: {w: 2, d: 1}, show: ['E'], lit: ['w', 'E'], fix: 1, ui: {cure: 1}},
      {k: '바꿔 보기', free: 1, h: m => pass.claim(m), p: '사진이 가장 또렷한 때는 밝기 차이가 가장 클 때예요. 너무 약해도, 너무 세도 그림이 흐려져요.', s: {w: 1, d: 2}},
      {
        k: '문제', tasks: [
          {
            h: '쇠 5 cm까지 뚫는 것을<br>골라 보세요', p: '아래 판에 5% 넘게 닿아야 해요.', s: {w: 1, d: 5}, show: [], fix: ['d'], btn: '이것으로 비춰요', ok: m => m.s.w === 2,
            yes: '맞았어요. 감마선은<br>10%가 지나가요', yp: '광자 하나의 에너지가 X선의 12배쯤이라 두꺼운 쇠도 지나가요. 그래서 쇠로 된 기계 속을 뜯지 않고 살펴요.', no: m => (m.s.w ? 'X선은 두꺼운 쇠에서 거의 모두 멈췄어요. 아래 판이 까매요.' : '가방 천에서 벌써 멈췄어요.'),
          },
          {
            h: '감마선이 X선과<br>다른 점은?', p: '둘 다 물질을 잘 뚫고 지나가요.', s: {w: 2, d: 1}, show: [], fix: 1, ui: {mask: 1}, ask: ['원자핵에서 나온다', '진공에서 더 빠르다', '전자기파가 아니다'], ok: 0, after: {mask: 0}, keep: 1,
            yes: '맞았어요. 원자핵이<br>감마선을 내놓아요', yp: 'X선은 빠른 전자가 금속에 부딪힐 때 나와요. 둘은 나오는 곳이 달라요.', why: ['', '진공에서는 모든 전자기파가 똑같이 1초에 3억 m를 가요.', '둘 다 전기장과 자기장이 흔들리며 나아가는 전자기파예요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, t = m.mem.T || 0, v = view(m), id = RAY[s.w], c = TONE[id], cm = 8;
      pen.fade(g, 0, 0, w, h, '#eef3f8', '#fbfcfd');
      if (ui.cure) return cure(g, m, v, t);
      v.in(g, () => {
        /* 검색대 */
        pen.box(g, 62, 30, 26, 424, 6, '#b9c5cf'); pen.box(g, 432, 30, 26, 424, 6, '#b9c5cf'); pen.box(g, 62, 26, 396, 20, 6, '#cdd7df');
        source(g, s.w, t, ui.mask);
        pen.box(g, 88, YD, 344, 22, 4, '#2f3b45');
        if (ui.hand) {
          const X = [172, 230, 290, 348], u = 24, mu = (x, y) => { for (const q of X) { const d = hypot(x - q, y - 396); if (d < 11) return .9 / u * 1.4; if (d < 25) return .2 / u; } return 0; };
          pen.line(g, [[88, 424], [432, 424]], '#cfd9e1', 5);
          for (const x of X) { pen.dot(g, x, 396, 25, '#eec2a2'); arc(g, x, 396, 25, 0, 7, '#d9a583', 2); pen.dot(g, x, 396, 11, '#fffaf0'); arc(g, x, 396, 11, 0, 7, '#c9b99c', 2.4); }
          beam(g, t, mu, 368, 424, c, '#fff');
        } else {
          pen.box(g, 20, 392, 480, 12, 6, '#46535e'); for (let x = 34; x < 500; x += 32) pen.dot(g, x, 409, 6, '#8794a0');
          /* 가방을 옆에서 자른 모습 */
          pen.box(g, 120, 230, 280, 160, 16, '#3c6f8f'); pen.box(g, 127, 237, 266, 146, 11, '#fbf7f0'); pen.box(g, 232, 218, 56, 12, 5, '#2c566f');
          ['#d8e4f2', '#f2d9cf', '#dfe8d3', '#efe3bd', '#dcd3ea'].forEach((q, i) => { pen.box(g, 133, 241 + i * 28, 254, 26, 11, q); pen.line(g, [[146, 254 + i * 28], [374, 254 + i * 28]], 'rgba(60,80,100,.12)', 2); });
          pen.dot(g, 360, 346, 24, '#bfe0f2'); arc(g, 360, 346, 24, 0, 7, '#7fb2cf', 3); pen.dot(g, 352, 338, 6, 'rgba(255,255,255,.8)');
          const T = s.d * cm, q = g.createLinearGradient(0, 322 - T / 2, 0, 322 + T / 2); q.addColorStop(0, '#b4c0c9'); q.addColorStop(.3, '#8794a0'); q.addColorStop(1, '#56646f'); pen.box(g, 188, 322 - T / 2, 134, T, min(4, T / 2), q);
          const k = M.MU_REAL[id], mu = (x, y) => (abs(y - 322) < T / 2 && x > 188 && x < 322 ? k.steel : hypot(x - 360, y - 346) < 24 ? k.water : k.cloth) / cm;
          beam(g, t, mu, 230, 390, c, C.red, ui.hide);
        }
        monitor(g, (x, y, W, H) => { if (ui.hide) { g.fillStyle = '#e9eef2'; g.fillRect(x, y, W, H); } else if (ui.hand) handPhoto(g, x, y, W, H); else bagPhoto(g, x, y, W, H, id, s.d); });
      });
      if (ui.hide) pen.text(g, '?', v.X(630), v.Y(224), 60 * v.k + 12, {halo: 0, c: C.mute, w: 600});
      tag(g, m, v, ui.mask ? '나오는 곳은?' : ['전등', 'X선관', '원자핵'][s.w], 474, 48, {al: 'left', c: ui.mask ? C.soft : c});
      const mark = (n, y, x) => { v.in(g, () => pen.line(g, [[60, y], [x, y]], '#6d7c88', 2.4)); tag(g, m, v, n, small ? 4 : 0, y, {al: 'left'}); };
      if (ui.hand) { mark('뼈', 396, 164); if (!small) tag(g, m, v, '손가락을 자른 모습', 260, 338); } else { mark('옷', 268, 150); mark('렌치', 322, 192); }
      if (!small && !ui.hide) pen.text(g, ui.hand ? '밝기를 뒤집은 사진' : '아래 판에 닿은 만큼 밝아요', v.X(630), v.Y(424), 15, {c: C.soft});
      if (!small && s.w === 0 && !ui.hide && !ui.hand) tag(g, m, v, '빛이 닿지 않아요', 630, 92);
    },
  };

  /* ── 2. 살균: 램프의 파장과 시간 */
  const eV = s => M.photonEV(s.nm), dna = s => 100 * M.dnaAbsorb(s.nm), left = s => 100 * M.bacteriaLeft(s.nm, s.t);
  const germ = (g, x, y, a, z, live, t) => {
    g.save(); g.translate(x, y); g.rotate(a + (live ? .16 * sin(t * 3 + x) : 0));
    if (live) for (const d of [-3, 3]) pen.line(g, Array.from({length: 13}, (_, i) => [-z - i * 1.7, d + 2.6 * sin(i * .9 - t * 9 + x)]), '#77ad8c', 1.8);
    pen.box(g, -z, -z * .46, z * 2, z * .92, z * .46, live ? '#4f9a6b' : '#d3d9de'); pen.box(g, -z * .7, -z * .3, z * 1.2, z * .24, z * .12, 'rgba(255,255,255,.5)');
    if (!live) pen.line(g, [[-z * .3, -z * .42], [-z * .05, -z * .05], [-z * .25, z * .1], [0, z * .42]], '#8b97a2', 1.8);
    g.restore();
  };
  const BASE = ['#e08a3c', '#4a86c8'], ladder = (g, cx, cy, t, hit) => {
    const N = 13, gap = 29, x0 = cx - gap * (N - 1) / 2, SP = [[4, 5], [8, 9], [1, 2]], q = (t % 2.1) / 2.1, k = floor(t / 2.1), n = hit > .25 ? min(3, k + (q > .5 ? 1 : 0)) : 0;
    const bent = i => SP.slice(0, n).some(p => p.includes(i)), X = i => x0 + i * gap + (SP.slice(0, n).some(p => p[0] === i) ? 6 : SP.slice(0, n).some(p => p[1] === i) ? -6 : 0), top = i => cy - 62 - (bent(i) ? 15 : 0);
    for (let i = 0; i < N; i++) {
      const a = SP.some(p => p.includes(i)) ? 0 : i % 2;
      pen.line(g, [[X(i), top(i)], [X(i), cy - 5 - (bent(i) ? 15 : 0)]], a ? BASE[1] : BASE[0], 11); pen.line(g, [[x0 + i * gap, cy + 5], [x0 + i * gap, cy + 62]], a ? '#e6b98d' : '#9dbfe2', 11);
    }
    pen.line(g, Array.from({length: N}, (_, i) => [X(i), top(i)]), '#5d6b77', 8); pen.line(g, Array.from({length: N}, (_, i) => [x0 + i * gap, cy + 62]), '#5d6b77', 8);
    for (const p of SP.slice(0, n)) pen.line(g, [[X(p[0]), cy - 38], [X(p[1]), cy - 38]], C.red, 9);
    const j = SP[k % 3], x = x0 + (j[0] + .5) * gap;
    return hit > .25 && k > 2 ? null : hit > .25 ? (q < .5 ? [x, mix(cy - 170, cy - 62, q * 2)] : null) : [x, mix(cy - 170, cy + 190, q)];
  };
  const cabinet = (g, s, t) => {
    const c = rgb(eV(s)), lamp = css(c.map(v => round(mix(v, 255, .35))));
    pen.box(g, 26, 40, 330, 410, 20, '#c9d3db'); pen.box(g, 38, 52, 306, 386, 13, '#f6f8fb');
    const q = g.createLinearGradient(0, 96, 0, 420); q.addColorStop(0, css(c, .42)); q.addColorStop(1, css(c, .05)); pen.area(g, [[76, 92], [306, 92], [344, 424], [38, 424]], q);
    pen.box(g, 60, 58, 262, 14, 5, '#8794a0'); pen.box(g, 70, 74, 242, 20, 10, lamp); pen.box(g, 78, 79, 226, 5, 2.5, 'rgba(255,255,255,.85)'); for (const x of [60, 304]) pen.box(g, x, 72, 18, 24, 4, '#6d7b87');
    pen.box(g, 38, 412, 306, 14, 3, '#aab7c1');
    /* 컵과 칫솔 */
    pen.box(g, 72, 300, 84, 112, 10, 'rgba(120,180,220,.32)'); edge(g, 72, 300, 84, 112, 10, '#7fa9c6', 3.4); arc(g, 70, 352, 22, PI / 2, 1.5 * PI, '#7fa9c6', 6);
    pen.box(g, 186, 340, 126, 72, 8, '#dfe5ea'); edge(g, 186, 340, 126, 72, 8, '#b9c5cf', 2.4);
    for (const [x, a] of [[220, '#3b82b8'], [282, '#d9695f']]) { pen.line(g, [[x, 352], [x, 250]], a, 13); pen.line(g, [[x, 252], [x, 196]], a, 11); for (let i = 0; i < 7; i++) pen.line(g, [[x + 6, 198 + i * 8], [x + 27, 198 + i * 8]], i % 2 ? '#eaf3fa' : '#a9cbe4', 6); }
  };
  const skin = (g, m, v, t) => {
    const {small, fs, w, h} = m, top = v.Y(170), a = v.Y(262);
    pen.fade(g, 0, 0, w, h, '#dcebf8', '#f6fafd');
    const line = (y, am) => { const p = []; for (let x = 0; x <= w; x += 10) p.push([x, y + sin(x / (46 * v.k + 12)) * am]); return p; };
    pen.area(g, [...line(top, 3), [w, h], [0, h]], '#f0c4a5'); pen.area(g, [...line(a, 9 * v.k), [w, h], [0, h]], '#e79f8b');
    veil(g, m, '246,250,253');
    v.in(g, () => {
      for (let i = 0; i < 22; i++) { const x = -20 + i * 38; oval(g, x, 246 - (i % 2) * 3, 15, 8, '#dba17e'); oval(g, x + 16, 220, 17, 6, '#e5b090'); oval(g, x, 196, 19, 4.5, '#ecbd9f'); }
      /* 속피부의 탄력 섬유. 긴 자외선이 닿는 곳은 끊어진다 */
      for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = 6 + i * 112 + (j % 2) * 50, y = 310 + j * 42, cut = abs(x + 40 - 392) < 74; for (const [p, q] of cut ? [[0, 30], [48, 80]] : [[0, 80]]) pen.line(g, Array.from({length: 9}, (_, u) => { const z = mix(p, q, u / 8); return [x + z, y + 7 * sin(z / 13 + j) + (cut && p ? 9 : 0)]; }), cut ? '#b5675a' : '#f6cdbd', 5); }
      const S = [96, 40]; pen.dot(g, ...S, 44, 'rgba(255,214,102,.5)'); pen.dot(g, ...S, 30, '#ffce4f');
      for (const [x, E, end, k] of [[150, 4.13, 236, 0], [190, 4.13, 236, .5], [372, 3.4, 398, .2], [412, 3.4, 398, .7], [620, 4.13, 152, .1], [668, 3.4, 152, .6]]) {
        pen.line(g, [[x, 84], [x, end]], css(rgb(E), .22), 14);
        const q = (t * .55 + k) % 1, y = mix(84, end, min(1, q * 1.25)); if (q < .8) packet(g, x, y, PI / 2, E, t, 0); else arc(g, x, end, 5 + (q - .8) * 60, 0, 7, css(rgb(E), 1 - (q - .8) * 5), 3);
      }
      pen.box(g, 580, 156, 138, 13, 6, '#fff'); edge(g, 580, 156, 138, 13, 6, '#c8d3db', 2);
      for (let i = 0; i < 6; i++) pen.dot(g, 128 + (i % 3) * 42, 246 + floor(i / 3) * 15 + 3 * sin(t * 2 + i), 5.5, '#f7d23e');
    });
    tag(g, m, v, small ? '비타민 D' : '비타민 D가 생겨요', 170, small ? 292 : 300, {c: '#8a6400'}); tag(g, m, v, small ? '주름' : '섬유가 끊겨 주름이 져요', 392, small ? 446 : 440, {c: '#8a3a2d'}); tag(g, m, v, small ? '차단제' : '자외선 차단제', 649, small ? 204 : 196);
    if (!small) { pen.text(g, '300 nm', v.X(170), v.Y(66), fs, {c: TONE.uv, w: 600}); pen.text(g, '365 nm', v.X(392), v.Y(66), fs, {c: TONE.uv, w: 600}); }
    pen.text(g, '겉피부', v.X(774), v.Y(small ? 262 : 240), fs, {al: 'right', hc: 'rgba(255,255,255,.6)', c: '#7a4a2e'}); pen.text(g, '속피부', v.X(774), v.Y(small ? 420 : 400), fs, {al: 'right', hc: 'rgba(255,255,255,.6)', c: '#7a2f22'});
  };
  const note = (g, x, y, real, on) => {
    pen.box(g, x + 4, y + 6, 236, 112, 8, 'rgba(0,0,0,.3)'); pen.box(g, x, y, 236, 112, 7, '#6a6f9b'); edge(g, x + 9, y + 9, 218, 94, 4, '#8a8fba', 2);
    pen.dot(g, x + 62, y + 56, 30, '#7b80ab'); pen.box(g, x + 128, y + 30, 84, 12, 3, '#8a8fba'); pen.box(g, x + 146, y + 72, 66, 10, 3, '#8a8fba');
    if (!real || !on) return;
    g.save(); g.shadowColor = '#7dff9a'; g.shadowBlur = 16; const st = Array.from({length: 10}, (_, i) => { const r = i % 2 ? 11 : 25, a = -PI / 2 + i * PI / 5; return [x + 62 + cos(a) * r, y + 56 + sin(a) * r]; }); pen.area(g, st, '#8cf7a2'); pen.line(g, [[x + 112, y + 14], [x + 112, y + 98]], '#8cf7a2', 5);
    for (let i = 0; i < 9; i++) pen.line(g, [[x + 130 + i * 9, y + 60 + (i * 5) % 7], [x + 136 + i * 9, y + 54 + (i * 3) % 9]], i % 2 ? '#ff9d8a' : '#8cc8ff', 3); g.restore();
  };
  const glow = (g, x, y, a, c, wl, t) => { const p = []; for (let i = 0; i <= 50; i++) { const u = i - 25, d = 8 * sin(u / wl * TAU - t * 14) * exp(-((u / 15) ** 2)); p.push([x + cos(a) * u - sin(a) * d, y + sin(a) * u + cos(a) * d]); } pen.line(g, p, c, 3); };
  const bill = (g, m, v, t) => {
    const {small, ui, s} = m, q = (t * .5) % 1;
    v.in(g, () => {
      pen.box(g, 20, 20, 740, 440, 22, '#2b2748'); const u = g.createRadialGradient(250, 90, 10, 250, 240, 330); u.addColorStop(0, 'rgba(150,110,255,.5)'); u.addColorStop(1, 'rgba(150,110,255,0)'); g.save(); g.beginPath(); g.roundRect(20, 20, 740, 440, 22); g.clip(); g.fillStyle = u; g.fillRect(20, 20, 740, 440); g.restore();
      note(g, 52, 170, 1, 1); note(g, 52, 316, 0, 1);
      pen.box(g, 110, 48, 280, 42, 12, '#11131c'); pen.box(g, 126, 74, 248, 14, 7, '#b79bff'); pen.box(g, 134, 78, 232, 4, 2, '#fff');
      for (let i = 0; i < 4; i++) { const k = (t * .7 + i / 4) % 1; glow(g, 140 + i * 72, mix(112, 156, k), PI / 2, '#c6b2ff', 8.5, t); }
      /* 형광 물질 하나 */
      pen.dot(g, 580, 250, 34, '#3f8f63'); pen.dot(g, 580, 250, 24, q > .42 && q < .6 ? '#d8ffe0' : '#6cc890');
      if (q < .45) glow(g, mix(420, 550, q / .45), mix(144, 232, q / .45), atan2(88, 130), '#c6b2ff', 8.5, t);
      if (q > .55 && ui.ask2) pen.dot(g, mix(606, 712, (q - .55) / .45), mix(276, 382, (q - .55) / .45), 9, '#8cf7a2');
      else if (q > .55) glow(g, mix(606, 712, (q - .55) / .45), mix(276, 382, (q - .55) / .45), PI / 4, '#8cf7a2', 12, t);
      for (let i = 0; i < 3; i++) arc(g, 580 + i * 14 - 14, 194 - (q > .5 ? (q - .5) * 30 : 0), 7, PI * .9, PI * 2.1, `rgba(255,170,120,${q > .5 ? 1.4 - q : .25})`, 3);
    });
    const W = {halo: 0, c: '#fff', w: 500}, f = (n, x, y, o) => pen.text(g, n, v.X(x), v.Y(y), m.fs, {...W, ...o});
    tag(g, m, v, '진짜', small ? 336 : 326, 226, {al: 'center'}); tag(g, m, v, '가짜', small ? 336 : 326, 372, {al: 'center'});
    f(small ? '자외선' : `자외선 ${s.nm} nm`, small ? 560 : 520, small ? 110 : 128, {al: 'left', c: '#cdbcff'}); f(ui.ask2 ? '나온 빛 ?' : small ? '초록빛' : '초록빛 520 nm', small ? 640 : 610, small ? 424 : 420, {c: '#a8ffba'});
    if (!small) f('열', 638, 184, {c: '#ffc3a0'});
  };
  const kill = {
    k: '살균', nick: '자외선이 하는 일', s: {nm: 255, t: 20}, b: {nm: 255, t: 20}, act: 'nm', cols: '1.15fr 1fr 1fr 1.1fr',
    n: {
      nm: {i: 1, at: [0, 1], n: '램프 빛의 파장', u: 'nm', min: 250, max: 450, step: 5, x0: 250, c: TONE.uv},
      t: {i: 1, at: [0, 0], n: '쬔 시간', u: '초', min: 0, max: 60, step: 1, c: '#5d6b77'},
      E: {at: [1, 1], n: '광자 하나의 에너지', u: 'eV', d: 1, c: C.plum, f: eV, lo: () => 2, hi: () => 5.4, e: s => `1240 ÷ ${tint(TONE.uv, s.nm + ' nm')}`},
      a: {at: [2, 1], n: 'DNA가 흡수하는 정도', u: '%', c: C.blue, f: dna, fmt: pct, tag: () => '', lo: () => 0, hi: () => 108, e: () => '가장 잘 흡수할 때가 100%'},
      z: {at: [3, .5], n: '살아남은 세균', u: '%', c: C.green, f: left, fmt: pct, tag: () => '', lo: () => 0, hi: () => 108, e: s => `${tint(C.blue, '흡수 ' + pct(dna(s)) + '%')}로 ${tint('#5d6b77', num(s.t) + '초')} 동안`},
    },
    l: [['nm', 'E', '짧을수록 커요'], ['E', 'a'], ['a', 'z'], ['t', 'z', '오래 쬘수록 줄어요']],
    claim: m => (m.s.nm >= 400 ? `눈에 보이는 ${round(m.s.nm)} nm로는<br>세균이 죽지 않아요` : `${round(m.s.nm)} nm를 ${round(m.s.t)}초 쬐면<br>세균이 ${pct(left(m.s))}% 남아요`),
    enter: start, tick: clock,
    steps: [
      {
        k: '예상', h: '살균기 램프를 파란 전등으로<br>바꾸면 세균이 죽을까요?', p: '칫솔 살균기예요. 파란 전등은 원래 램프만큼 밝아요. 30초 동안 켜 볼게요.', s: {nm: 450, t: 0}, b: {nm: 450, t: 0}, show: [], fix: 1, ask: ['원래처럼 죽는다', '거의 죽지 않는다', '오히려 더 잘 죽는다'],
        a: {h: '파란빛은 30초를 쬐어도<br>세균이 거의 그대로예요', p: '밝기가 문제가 아니에요. 파란빛은 광자 하나하나가 약해서 세균의 DNA를 바꾸지 못해요.', show: ['z'], s: {t: 30}, ui: {}}, go: '무엇을 비춰야 할까요?',
      },
      {k: '에너지', h: '파장이 짧은 자외선은<br>광자 하나가 더 세요', p: '파장이 450 nm에서 255 nm로 짧아지면 광자 하나의 에너지는 1.8배쯤 돼요.', s: {nm: 255, t: 0}, b: {nm: 450, t: 0}, show: ['E'], lit: ['nm', 'E']},
      {k: 'DNA', h: '자외선을 흡수한 DNA는<br>이웃한 염기가 엉겨요', p: '엉긴 자리는 베껴 쓸 수 없어서 세균이 불어나지 못해요. 바이러스의 RNA도 마찬가지예요. 이렇게 <b>살균</b>해요.', s: {nm: 255, t: 0}, b: {nm: 450, t: 0}, show: ['E', 'a'], lit: ['nm', 'E', 'a'], fix: ['t'], ui: {dna: 1}},
      {k: '시간', h: '오래 쬘수록<br>살아남는 세균이 줄어요', p: '광자가 많이 들어올수록 DNA가 더 자주 망가져요. 20초면 100마리 가운데 10마리쯤 남아요.', s: {nm: 255, t: 20}, b: {nm: 255, t: 5}, act: 't'},
      {k: '피부', h: '햇빛 속 자외선은<br>피부에서 멈춰요', p: '겉피부에서 비타민 D를 만들게 해 줘요. 하지만 지나치면 화상을 입고 피부가 빨리 늙어요. 그래서 자외선 차단제를 발라요.', s: {nm: 300, t: 20}, b: {nm: 300, t: 20}, show: [], lit: [], fix: 1, ui: {skin: 1}},
      {k: '형광', h: '형광 물질은 자외선을 받아<br>눈에 보이는 빛을 내요', p: '받은 에너지의 일부는 열이 되고, 나온 빛은 파장이 더 길어요. 진짜 지폐에 숨은 형광 무늬로 위조지폐를 가려내요.', s: {nm: 365, t: 20}, b: {nm: 365, t: 20}, show: ['E'], lit: ['nm', 'E'], fix: 1, ui: {note: 1}},
      {k: '바꿔 보기', free: 1, h: m => kill.claim(m), p: '260 nm 근처가 가장 잘 들어요. 눈에 보이는 빛 쪽으로 가면 아무리 오래 쬐어도 남아요.', s: {nm: 280, t: 20}},
      {
        k: '문제', tasks: [
          {
            h: '45초 만에 세균을<br>1% 아래로 줄여 보세요', p: '시간은 그대로 두고 램프의 파장을 골라요.', s: {nm: 365, t: 45}, show: [], fix: ['t'], btn: '이 램프로 켜요', ok: m => left(m.s) < 1,
            yes: '맞았어요. DNA가 가장<br>잘 흡수하는 파장이에요', yp: '살균 소독기의 램프도 260 nm 근처의 자외선을 내요. 그래서 문을 열면 램프가 꺼지게 만들어요.', no: m => `아직 ${pct(left(m.s))}% 남았어요. ${m.s.nm > 330 ? '광자 하나가 더 세야 해요.' : '조금만 더 짧게 해 보세요.'}`,
          },
          {
            h: '형광 무늬가 낸 빛의 파장은<br>비춘 자외선보다?', p: '형광 물질이 받은 에너지의 일부는 열이 되어 빠져나가요.', s: {nm: 365, t: 20}, show: [], fix: 1, ui: {note: 1, ask2: 1}, ask: ['길다', '짧다', '같다'], ok: 0, after: {ask2: 0}, keep: 1,
            yes: '맞았어요. 더 길어서<br>눈에 보여요', yp: '에너지를 조금 잃었으니 나온 광자가 더 약해요. 광자가 약할수록 파장이 길어요. 365 nm를 받아 520 nm를 냈어요.', why: ['', '파장이 짧으면 광자가 더 세요. 받은 것보다 센 광자를 낼 수 있을까요?', '그러면 눈에 보이지 않는 자외선이 그대로 나와요.'],
          },
          {
            h: '자외선이 하는 일이<br>아닌 것은?', p: '자외선은 광자 하나가 세서 분자를 바꿔요.', s: {nm: 300, t: 20}, show: [], fix: 1, ui: {skin: 1}, ask: ['비타민 D를 만들게 한다', '숨은 형광 무늬를 빛나게 한다', '어둠 속 사람의 체온을 보여 준다'], ok: 2, keep: 1,
            yes: '맞았어요. 체온을 보여 주는<br>것은 적외선이에요', yp: '사람의 몸은 자외선이 아니라 적외선을 내요. 다음 장면에서 열화상 카메라로 봐요.', why: ['겉피부에서 하는 일이에요. 그림을 다시 보세요.', '형광 물질이 자외선을 받아 눈에 보이는 빛을 내요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small} = m, t = m.mem.T || 0, v = view(m), E = eV(s);
      if (ui.skin) return skin(g, m, v, t);
      pen.fade(g, 0, 0, w, h, '#f0eef8', '#fbfbfd');
      if (ui.note) return bill(g, m, v, t);
      const L = left(s) / 100, N = 54, cx = 580, cy = 250, R = 186;
      v.in(g, () => {
        cabinet(g, s, t);
        for (let i = 0; i < 6; i++) { const q = (t * .6 + rnd(i * 3 + 1)) % 1, x = 96 + i * 38; packet(g, x, mix(112, [285, 285, 285, 180, 330, 180][i], q), PI / 2, E, t, 0); }
        lens(g, 240, 220, cx, cy, R, () => {
          pen.dot(g, cx, cy, R, ui.dna ? '#fbfaf6' : '#f4f8ef');
          if (ui.dna) { const p = ladder(g, cx, cy, t, M.dnaAbsorb(s.nm)); if (p) packet(g, ...p, PI / 2, E, t, 0); return; }
          for (let i = 0; i < N; i++) { const r = R * .88 * sqrt((i + .5) / N), a = i * 2.4; germ(g, cx + cos(a) * r, cy + sin(a) * r, rnd(i) * 6, 14, ((i * 23) % N + .5) / N < L, t); }
        });
      });
      tag(g, m, v, s.nm >= 400 ? '눈에 보이는 빛' : '자외선', small ? 192 : 190, small ? 24 : 20, {c: s.nm >= 400 ? C.blue : TONE.uv});
      tag(g, m, v, ui.dna ? (s.nm < 300 ? 'DNA가 엉겨 붙어요' : 'DNA를 그냥 지나가요') : small ? '크게 본 세균' : '칫솔에 붙은 세균', cx, small ? 456 : 460);
    },
  };

  /* ── 3. 데우기: 전자레인지와 적외선 */
  const Q = s => M.ovenHeat(!s.food, s.t), Tc = s => (s.food ? M.plateTemp(s.t) : M.waterTemp(s.t)), IR = s => M.irWatt(Tc(s));
  const HEAT = [[10, 28, 34, 92], [24, 92, 44, 150], [38, 190, 52, 120], [55, 236, 104, 50], [75, 250, 190, 60], [98, 255, 250, 214]];
  const heat = T => { let i = 0; while (i < HEAT.length - 2 && T > HEAT[i + 1][0]) i++; const a = HEAT[i], b = HEAT[i + 1], k = clamp((T - a[0]) / (b[0] - a[0]), 0, 1); return `rgb(${[1, 2, 3].map(j => round(mix(a[j], b[j], k))).join()})`; };
  const steam = (g, x, y, k, t) => { if (k > .05) for (let i = 0; i < 3; i++) pen.line(g, Array.from({length: 16}, (_, j) => [x - 18 + i * 18 + 6 * sin(j * .5 - t * 3 + i), y - j * 3.4]), `rgba(150,165,178,${.6 * k})`, 5); };
  const mug = (g, x, y, z, T, fake) => {
    const c = fake ? heat(T) : null;
    arc(g, x + 38 * z, y - 38 * z, 17 * z, -PI / 2, PI / 2, fake ? heat(mix(22, T, .6)) : '#8fb4cc', 8 * z);
    pen.box(g, x - 38 * z, y - 78 * z, 76 * z, 78 * z, 9 * z, fake ? heat(mix(22, T, .85)) : 'rgba(170,205,226,.45)'); pen.box(g, x - 33 * z, y - 62 * z, 66 * z, 57 * z, 6 * z, c || '#7fc0e6');
    if (!fake) { edge(g, x - 38 * z, y - 78 * z, 76 * z, 78 * z, 9 * z, '#8fb4cc', 3 * z); pen.box(g, x - 28 * z, y - 56 * z, 8 * z, 44 * z, 4 * z, 'rgba(255,255,255,.6)'); }
  };
  const dish = (g, x, y, z, c, r) => { oval(g, x, y - 7 * z, 58 * z, 9 * z, r); oval(g, x, y - 11 * z, 58 * z, 10 * z, c); oval(g, x, y - 10 * z, 38 * z, 5.6 * z, r); };
  /* 물 분자: 산소는 (−), 수소는 (+) */
  const water = (g, x, y, a, z = 1) => { g.save(); g.translate(x, y); g.rotate(a); for (const d of [-.91, .91]) pen.ball(g, sin(d) * 19 * z, cos(d) * 19 * z, 9.5 * z, '#8fb7dc'); pen.ball(g, 0, 0, 16 * z, '#d8574a'); g.restore(); };
  const oven = (g, m, t) => {
    const {s, ui} = m;
    pen.box(g, 14, 62, 452, 334, 18, '#d3dbe2'); pen.box(g, 24, 72, 432, 314, 12, '#eef2f5'); pen.box(g, 40, 90, 306, 278, 10, '#4a5661'); pen.box(g, 48, 98, 290, 262, 6, '#fdf7ec');
    pen.box(g, 60, 396, 40, 12, 4, '#8794a0'); pen.box(g, 380, 396, 40, 12, 4, '#8794a0');
    pen.box(g, 364, 92, 82, 40, 6, '#23303b'); for (let i = 0; i < 6; i++) pen.box(g, 366 + (i % 3) * 27, 150 + floor(i / 3) * 26, 22, 18, 4, '#cbd5dc');
    pen.dot(g, 405, 262, 30, '#c3ced6'); pen.dot(g, 405, 262, 24, '#f7f9fb'); const a = -PI / 2 + TAU * s.t / 100; pen.line(g, [[405, 262], [405 + cos(a) * 19, 262 + sin(a) * 19]], C.orange, 5);
    pen.box(g, 366, 316, 78, 34, 7, '#aab7c1');
    /* 가로 36 cm 안의 마이크로파: 파장 12 cm */
    if (ui.field) {
      const A0 = 50, f = x => sin(TAU * (x - 48) / 96.7) * cos(TAU * t * .7), y0 = 196, p = []; for (let x = 48; x <= 338; x += 3) p.push([x, y0 - A0 * f(x)]);
      pen.line(g, [[48, y0], [338, y0]], 'rgba(180,98,12,.25)', 2); for (let x = 60; x < 338; x += 12) { const y = y0 - A0 * f(x); if (abs(y - y0) > 7) pen.line(g, [[x, y0], [x, y]], 'rgba(217,100,12,.3)', 3); } pen.line(g, p, C.orange, 4);
    }
    pen.box(g, 78, 344, 230, 9, 4, '#b7d3e2'); pen.box(g, 172, 352, 42, 8, 2, '#8794a0');
    const wet = ui.both || !s.food, dry = ui.both || s.food, x = ui.both ? 138 : 193;
    if (dry) dish(g, ui.both ? 246 : 193, 344, ui.both ? .86 : 1.4, '#fff', '#d5dde3');
    if (wet) { mug(g, x, 344, ui.both ? 1 : 1.15, 20); steam(g, x - 4, ui.both ? 258 : 246, (Tc({...s, food: 0}) - 45) / 40, t); }
  };
  const herschel = (g, m, v, t) => {
    const {small, w, h} = m, q = 1 - exp(-t * .9), R = [['보라', 330, 1.1, 2.95], ['초록', 432, 1.8, 2.32], ['빨강', 534, 3.8, 1.75], ['빨강 바깥', 640, 5, 0]];
    pen.fade(g, 0, 0, w, h, '#f1f4f8', '#fbfbfa'); g.fillStyle = '#e4d6c2'; g.fillRect(0, v.Y(404), w, h - v.Y(404)); g.fillStyle = '#cdb99c'; g.fillRect(0, v.Y(404), w, max(2, 6 * v.k));
    v.in(g, () => {
      pen.area(g, [[4, 40], [4, 74], [148, 116], [148, 100]], 'rgba(255,214,110,.6)'); pen.box(g, -8, 8, 16, 34, 3, '#8794a0'); pen.box(g, -8, 74, 16, 60, 3, '#8794a0');
      const O = [172, 116]; for (let i = 0; i < 26; i++) { const E = mix(3.05, 1.62, i / 25), x = 300 + i * 11; pen.area(g, [O, [x, 402], [x + 11.5, 402]], css(rgb(E), .3)); pen.box(g, x, 400, 11.6, 10, 0, css(rgb(E))); }
      pen.area(g, [O, [590, 402], [694, 402]], 'rgba(181,64,47,.09)'); pen.line(g, [[590, 405], [694, 405]], TONE.ir, 3, [7, 6]);
      pen.area(g, [[172, 62], [226, 152], [118, 152]], 'rgba(150,196,226,.55)'); pen.line(g, [[172, 62], [226, 152], [118, 152], [172, 62]], '#7fa9c6', 3.5); pen.box(g, 160, 152, 24, 252, 3, '#9aa7b2');
      for (const [, x, d, E] of R) {
        const c = E ? css(rgb(E)) : TONE.ir, H = 30 + 22 * d * q;
        pen.box(g, x - 9, 226, 18, 168, 9, '#fff'); edge(g, x - 9, 226, 18, 168, 9, '#a9b7c1', 2.6); for (let i = 0; i < 6; i++) pen.line(g, [[x + 2, 242 + i * 22], [x + 8, 242 + i * 22]], '#a9b7c1', 1.8);
        pen.line(g, [[x, 388], [x, 384 - H]], C.red, 7); pen.dot(g, x, 390, 15, C.red); pen.dot(g, x - 5, 385, 4, 'rgba(255,255,255,.7)'); pen.line(g, [[x - 14, 412], [x + 14, 412]], c, 8);
      }
    });
    for (const [n, x, d] of R) { pen.text(g, `+${num(d * q, 1)}${small ? '' : ' °C'}`, v.X(x), v.Y(small ? 200 : 206), m.fs + (small ? 0 : 1), {w: 600, c: d === 5 ? TONE.ir : C.ink}); pen.text(g, small && d === 5 ? '바깥' : n, v.X(x), v.Y(440), m.fs, {c: d === 5 ? TONE.ir : C.soft, w: d === 5 ? 600 : 500}); }
  };
  const person = (g, x, y, f) => { const c = f || (T => (T > 34 ? '#efc4a4' : T > 30 ? '#5b86b5' : '#5a4335')); pen.area(g, [[x - 66, y], [x - 58, y - 56], [x - 24, y - 78], [x + 24, y - 78], [x + 58, y - 56], [x + 66, y]], c(31)); pen.box(g, x - 13, y - 98, 26, 30, 8, c(35)); oval(g, x, y - 128, 34, 41, c(36)); g.save(); g.beginPath(); g.rect(x - 50, y - 180, 100, 36); g.clip(); oval(g, x, y - 128, 37, 44, c(28)); g.restore(); if (f) { oval(g, x, y - 118, 20, 14, c(37.5)); return; } for (const d of [-12, 12]) pen.dot(g, x + d, y - 126, 3.4, '#3d2c22'); arc(g, x, y - 116, 10, .5, PI - .5, '#b5705a', 3); };
  const thermal = (g, m, v, t) => {
    const {s, small, w, h} = m, T = Tc(s), k = clamp(IR(s) / 1040, .3, 1);
    pen.fade(g, 0, 0, w, h, '#f3f1ee', '#fbfaf8'); g.fillStyle = '#d8c2a5'; g.fillRect(0, v.Y(400), w, h - v.Y(400));
    v.in(g, () => {
      person(g, 84, 400); if (s.food) dish(g, 226, 406, 1, '#fff', '#d5dde3'); else { mug(g, 226, 406, 1, T); steam(g, 222, 322, (T - 45) / 40, t); }
      for (let i = 0; i < 4; i++) wavy(g, 280, 340 + i * 14, 392, 300 + i * 8, 3 + 6 * k, 30 - 8 * k, t * 1.6 + i * .3, TONE.ir + round(90 + 140 * k).toString(16), 1.6 + 2.2 * k);
      /* 카메라와 화면 */
      pen.box(g, 396, 272, 22, 60, 5, '#5d6b77'); pen.box(g, 412, 256, 50, 92, 10, '#39454f'); pen.box(g, 424, 346, 26, 54, 5, '#5d6b77');
      pen.area(g, [[462, 262], [498, 86], [498, 384], [462, 342]], 'rgba(110,130,150,.13)');
      pen.box(g, 490, 74, 284, 314, 12, '#39454f'); g.save(); g.beginPath(); g.rect(500, 84, 264, 252); g.clip(); g.fillStyle = heat(19); g.fillRect(500, 84, 264, 252);
      g.translate(484, -84); g.scale(1, 1); g.fillStyle = heat(22); g.fillRect(0, 392, 300, 60); person(g, 100, 394, heat); if (s.food) dish(g, 216, 398, .95, heat(T), heat(mix(22, T, .7))); else mug(g, 218, 398, .95, T, 1); g.restore();
      const q = g.createLinearGradient(508, 0, 756, 0); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, heat(10 + 11 * i)); pen.box(g, 508, 342, 248, 12, 6, q);
    });
    const o = {halo: 0, c: '#fff'}; pen.text(g, '10 °C', v.X(508), v.Y(371), small ? 12.5 : 14, {...o, al: 'left'}); pen.text(g, '98 °C', v.X(756), v.Y(371), small ? 12.5 : 14, {...o, al: 'right'});
    tag(g, m, v, `${num(T)} °C`, 702, small ? 196 : 202, {c: C.red}); tag(g, m, v, '36 °C', small ? 560 : 584, small ? 112 : 112);
    tag(g, m, v, '적외선', 336, small ? 262 : 262, {c: TONE.ir});
  };
  const warm = {
    k: '가열', nick: '데우는 빛', s: {t: 60, food: 0}, b: {t: 60, food: 0}, act: 't', cols: '1.15fr 1fr 1fr 1.1fr',
    n: {
      t: {i: 1, at: [0, 0], n: '돌린 시간', u: '초', min: 0, max: 90, step: 1, c: '#5d6b77'},
      food: {i: 1, at: [0, 1], n: '넣은 것', opts: ['물 한 컵', '빈 접시'], c: C.blue},
      Q: {at: [1, .5], n: '받은 열', u: 'kJ', d: 0, c: C.orange, t: C.orangeT, f: Q, fmt: x => num(x, x < 9.95 ? 1 : 0), tag: () => '', lo: () => 0, hi: () => 68, e: s => (s.food ? '물이 없어 거의 못 받아요' : `1초에 0.7 kJ × ${tint('#5d6b77', num(s.t) + '초')}`)},
      T: {at: [2, .5], n: '온도', u: '°C', d: 0, c: C.red, f: Tc, tag: () => '', lo: () => 0, hi: () => 105, e: s => `20 °C에서 ${num(Tc(s) - 20)} °C 올랐어요`},
      z: {at: [3, .5], n: '내는 적외선', u: 'W/m²', c: TONE.ir, f: IR, lo: () => 0, hi: () => 1150, e: s => `절대 온도 ${tint(C.red, num(Tc(s) + 273) + ' K')}의 네제곱에 비례`},
    },
    l: [['t', 'Q'], ['food', 'Q'], ['Q', 'T'], ['T', 'z', '뜨거울수록 많이']],
    claim: m => (m.s.food ? `빈 접시는 ${round(m.s.t)}초를 돌려도<br>${num(Tc(m.s))} °C예요` : `${round(m.s.t)}초 돌리면<br>물이 ${num(Tc(m.s))} °C예요`),
    enter: start, tick: clock,
    steps: [
      {
        k: '예상', h: '빈 접시와 물 한 컵을<br>함께 1분 돌리면?', p: '전자레인지에 넣을 때는 둘 다 20 °C예요.', s: {t: 0, food: 0}, b: {t: 0, food: 0}, show: [], fix: 1, ui: {both: 1}, ask: ['접시가 더 뜨겁다', '물이 더 뜨겁다', '둘이 똑같다'],
        a: {h: '물은 70 °C가 됐는데<br>접시는 거의 그대로예요', p: ['접시가 뜨거웠다면 음식에서 옮겨 온 열이에요. 전자레인지는 물 분자를 흔들어 데우는데 접시에는 물이 없어요.', '맞아요. 전자레인지는 물 분자를 흔들어 데워요. 음식을 담은 접시가 뜨거운 것은 음식에서 열이 옮겨 와서예요.', '전자레인지는 물 분자를 흔들어 데워요. 물이 없는 접시는 거의 데워지지 않아요.'], show: [], s: {t: 60}, ui: {both: 1, deg: 1}}, go: '어떻게 흔들까요?',
      },
      {k: '흔들기', h: '전기장이 뒤집힐 때마다<br>물 분자도 돌아누워요', p: '물 분자는 한쪽이 (+), 다른 쪽이 (−)예요. 전자레인지의 <b>마이크로파</b>는 1초에 24억 5천만 번 흔들려요. 아주 느리게 그렸어요.', s: {t: 10, food: 0}, b: {t: 10, food: 0}, show: ['Q'], lit: ['t', 'food', 'Q'], ui: {field: 1, zoom: 1}},
      {k: '온도', h: '이웃과 부딪치면서<br>물이 뜨거워져요', p: '파장이 12 cm쯤인 마이크로파는 음식 속 몇 cm까지 들어가요. 그래서 겉만 데우는 그릴과 달리 속까지 함께 데워져요.', s: {t: 60, food: 0}, b: {t: 20, food: 0}, show: ['Q', 'T'], ui: {field: 1, zoom: 1}},
      {k: '적외선', h: '뜨거울수록<br>적외선을 많이 내요', p: '모든 물체는 온도에 맞는 적외선을 내요. 열화상 카메라와 체온계는 이것을 받아 온도를 알아내요. 야간 투시경은 캄캄한 곳에서도 봐요.', s: {t: 60, food: 0}, b: {t: 0, food: 0}, ui: {cam: 1}},
      {k: '빨강 밖', h: '빨간빛 바로 바깥에서<br>온도가 가장 많이 올라요', p: '1800년에 허셜이 햇빛을 프리즘으로 나누어 재다가 찾았어요. 눈에 안 보이는 이 빛이 <b>적외선</b>이에요. 아픈 곳을 데우는 물리 치료기에도 써요.', s: {t: 60, food: 0}, show: [], lit: [], fix: 1, ui: {prism: 1}},
      {k: '바꿔 보기', free: 1, h: m => warm.claim(m), p: '물 200 g을 700 W로 데워요. 넣은 것을 빈 접시로 바꾸고 열화상 화면의 색을 견주어 보세요.', s: {t: 80, food: 0}, ui: {cam: 1}},
      {
        k: '문제', tasks: [
          {
            h: '물을 50 °C로<br>데워 보세요', p: '20 °C 물 200 g이 1초에 0.7 kJ을 받아요. 물 1 g을 1 °C 올리는 데 4.2 J이 들어요.', s: {t: 70, food: 0}, show: [], fix: ['food'], ui: {field: 1, zoom: 1}, btn: '이만큼 돌려요', ok: m => abs(Tc(m.s) - 50) < 1.3, then: m => m.to({t: 36}),
            yes: '맞았어요. 36초면<br>50 °C가 돼요', yp: '4.2 J × 200 g × 30 °C = 25.2 kJ이에요. 1초에 0.7 kJ씩이니 25.2 ÷ 0.7 = 36초예요.', no: m => `물이 ${num(Tc(m.s))} °C가 됐어요. ${Tc(m.s) > 50 ? '조금 덜 돌려요.' : '조금 더 돌려요.'}`,
          },
          {
            h: '전자레인지는 음식을<br>어떻게 데울까요?', p: '접시보다 물이 뜨거워진 까닭을 떠올려 보세요.', s: {t: 30, food: 0}, show: [], fix: 1, ui: {}, ask: ['적외선을 겉에 쬔다', '마이크로파로 물 분자를 흔든다', '뜨거운 바람을 불어 넣는다'], ok: 1, after: {field: 1, zoom: 1}, keep: 1,
            yes: '맞았어요. 마이크로파가<br>물 분자를 흔들어요', yp: '전기장이 뒤집힐 때마다 물 분자가 돌고, 이웃과 부딪치며 뜨거워져요.', why: ['그릴이 하는 일이에요. 그러면 빈 접시도 뜨거워져야 해요.', '', '오븐이 하는 일이에요. 그러면 빈 접시도 뜨거워져야 해요.'],
          },
          {
            h: '살균 소독기와 열화상 카메라,<br>진동수가 더 큰 쪽은?', p: '두 기계가 쓰는 전자기파를 먼저 떠올려 보세요.', s: {t: 30, food: 0}, show: [], lit: [], fix: 1, ui: {shelf: ['uv', 'cam']}, ask: ['살균 소독기', '열화상 카메라', '둘이 같다'], ok: 0, after: {tags: 1}, keep: 1,
            yes: '맞았어요. 자외선이<br>적외선보다 진동수가 커요', yp: '자외선은 보랏빛 바깥에, 적외선은 빨간빛 바깥에 있어요. 파장은 적외선이 더 길어요.', why: ['', '열화상 카메라는 빨간빛보다 바깥에 있는 빛을 받아요.', '둘은 눈에 보이는 빛의 서로 반대쪽 바깥에 있어요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, t = m.mem.T || 0, v = view(m);
      if (ui.shelf) return shelf(g, w, h, m, t);
      if (ui.prism) return herschel(g, m, v, t);
      if (ui.cam) return thermal(g, m, v, t);
      pen.fade(g, 0, 0, w, h, '#f7f2ea', '#fcfbf9');
      v.in(g, () => {
        g.save(); if (!ui.zoom) g.translate(150, 0); oven(g, m, t); g.restore();
        if (ui.zoom) lens(g, s.food ? 193 : 186, s.food ? 330 : 300, 612, 236, 156, () => {
          const ph = TAU * t * .7, T = Tc(s), up = cos(ph);
          pen.dot(g, 612, 236, 156, s.food ? '#f1ede6' : '#eaf4fb');
          for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) {
            const i = r * 6 + c, x = 612 - 150 + c * 60 + (r % 2) * 30, y = 236 - 156 + r * 52, j = s.food ? 0 : (T - 10) / 90 * 7;
            if (s.food) { pen.line(g, [[x, y], [x + 60, y]], '#c9bda9', 5); pen.line(g, [[x, y], [x + 30, y + 52]], '#c9bda9', 5); pen.ball(g, x, y, i % 2 ? 15 : 12, i % 2 ? '#b59b77' : '#8c9aa6'); } else water(g, x + j * sin(t * 11 + i * 2.1), y + j * cos(t * 13 + i * 1.7), (ui.field ? M.dipoleAngle(ph + PI / 2 + (rnd(i) - .5) * .7, 1.35) : 0) + (rnd(i + 9) - .5) * .7 + PI / 2, 1);
          }
          if (ui.field) pen.arrow(g, 612, 236 + 92 * up, 612, 236 - 92 * up, 'rgba(217,100,12,.72)', 11);
        });
      });
      const ox = ui.zoom ? 0 : 150, d = v.X(405 + ox); pen.text(g, `${num(s.t)}초`, d, v.Y(112), max(11, 22 * v.k), {halo: 0, c: '#9dffb8', w: 600});
      if (ui.both && ui.deg) { tag(g, m, v, `${num(M.waterTemp(s.t))} °C`, 138 + ox, small ? 196 : 226, {c: C.red}); tag(g, m, v, `${num(M.plateTemp(s.t))} °C`, 246 + ox, small ? 268 : 296, {c: C.blue}); }
      if (ui.field) tag(g, m, v, '마이크로파', 193, small ? 122 : 124, {c: TONE.mw});
      if (ui.zoom) { tag(g, m, v, s.food ? '접시 속은 돌지 않아요' : small ? '물 분자' : '크게 본 물 분자', 612, small ? 424 : 420); if (!small && !s.food) { pen.text(g, '빨강 (−)  파랑 (+)'.replace('  ', ' · '), v.X(612), v.Y(452), 15, {c: C.soft}); } }
      if (fs && ui.field && !small) tag(g, m, v, '전기장', 612 + 26, 236 - 118, {al: 'left', c: C.orangeT});
    },
  };

  /* ── 4. 보내기: 산 너머로 보내는 전파 */
  const LAM = [5e-7, .12, 3, 300], WID = ['vis', 'mw', 'radio', 'radio'], kind = s => clamp(round(s.w), 0, 3);
  const wave = w => { const i = clamp(floor(w), 0, 2); return 10 ** mix(Math.log10(LAM[i]), Math.log10(LAM[i + 1]), w - i); }, amp = s => 100 * M.behindHill(wave(s.w), s.H);
  /* 산꼭대기를 중심으로 다시 퍼지는 물결. 그늘 깊이 들어갈수록 약하다 */
  const hill = (g, w, h, m, t) => {
    const {ui, small, fs} = m, s = {...m.s, w: kind(m.s)}, v = view(m), {k, X, Y} = v, S = [X(70), Y(300)], P = [X(392), Y(300 - s.H * .98)], gy = Y(420), D = [X(686), Y(300)], id = WID[s.w], c = TONE[id];
    pen.fade(g, 0, 0, w, h, s.w ? '#e6f0f9' : '#dfeaf5', '#fbfcfd');
    const a0 = atan2(P[1] - S[1], P[0] - S[0]), far = w * 1.4, E = [P[0] + cos(a0) * far, P[1] + sin(a0) * far], q = ui.hide ? 0 : 1;
    const slope = [[X(214), gy], [X(268), Y(406)], [mix(X(268), P[0], .5), mix(Y(406), P[1], .46)], [P[0] - 26 * k, P[1] + 16 * k], P, [P[0] + 24 * k, P[1] + 14 * k], [mix(P[0], X(520), .5), mix(P[1], Y(406), .5)], [X(520), Y(406)], [X(566), gy]];
    if (q) {
      const lit = [S, P, E, [w + 40, -400], [-40, -400], [-40, h], [S[0], h], [P[0], gy], P], fog = [P, E, [w + 40, h], [P[0], h]];
      if (!s.w) {
        const u = g.createRadialGradient(...S, 0, ...S, 700 * k); u.addColorStop(0, 'rgba(255,214,90,.75)'); u.addColorStop(1, 'rgba(255,226,140,.16)');
        pen.area(g, [S, P, E, [w + 40, -400], [X(200), -400]], u); pen.area(g, fog, 'rgba(58,74,92,.2)');
        for (let i = 0; i < 7; i++) { const a = a0 - .02 - i * .13, z = (t * .5 + i * .37) % 1, L = i ? 760 * k : far, b = z * 700 * k; pen.line(g, [[S[0] + cos(a) * 26 * k, S[1] + sin(a) * 26 * k], [S[0] + cos(a) * L, S[1] + sin(a) * L]], 'rgba(214,150,0,.42)', 2); if (i < 6) pen.line(g, [[S[0] + cos(a) * b, S[1] + sin(a) * b], [S[0] + cos(a) * (b + 26 * k), S[1] + sin(a) * (b + 26 * k)]], '#d99a00', 3.4); }
      } else {
        const wl = [0, 11, 24, 62][s.w] * max(k, .62), ph = (t * 62 * k / wl) % 1, lw = [0, 2, 2.6, 3.4][s.w] * (small ? .8 : 1), r0 = hypot(P[0] - S[0], P[1] - S[1]);
        g.save(); g.beginPath(); lit.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
        for (let r = wl * ph; r < w * 1.1; r += wl) { if (r < 12 * k) continue; g.globalAlpha = .75 / (1 + r / (900 * k)); arc(g, ...S, r, 0, TAU, c, lw); } g.restore();
        /* 그늘 속 */
        const TH = atan2(D[1] - P[1], D[0] - P[0]) - a0, V = M.edgeV(LAM[s.w], s.H), n0 = r0 / wl - ph;
        g.save(); g.beginPath(); fog.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip();
        for (let r = wl * (1 - (n0 - floor(n0))); r < w; r += wl) for (let i = 0; i < 16; i++) { const a = i * .085, z = M.edge(V * (a + .04) / max(.05, TH)) * 1.7; if (z < .02) continue; g.globalAlpha = min(.75, z * .75) / (1 + r / (900 * k)); g.beginPath(); g.arc(...P, r, a0 + a, a0 + a + .086); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'butt'; g.stroke(); }
        g.restore(); g.globalAlpha = 1;
      }
    }
    if (q) veil(g, m, s.w ? '240,246,251' : '238,243,249');
    /* 산과 땅 */
    g.beginPath(); g.moveTo(...slope[0]); for (let i = 1; i < slope.length - 1; i++) g.quadraticCurveTo(...slope[i], mix(slope[i][0], slope[i + 1][0], .5), mix(slope[i][1], slope[i + 1][1], .5)); g.lineTo(...slope[slope.length - 1]); g.closePath();
    const u = g.createLinearGradient(0, P[1], 0, gy); u.addColorStop(0, '#7f9a6b'); u.addColorStop(1, '#5f8158'); g.fillStyle = u; g.fill();
    g.save(); g.clip(); for (let i = 0; i < 26; i++) { const x = mix(X(240), X(545), rnd(i + 1)), y = mix(P[1] + 40 * k, gy + 6, rnd(i + 40)), z = (11 + 9 * rnd(i + 80)) * k; pen.area(g, [[x, y - z * 2], [x + z * .8, y], [x - z * .8, y]], i % 2 ? '#4d6f49' : '#557a4f'); } pen.area(g, [P, [E[0], E[1] + h], [P[0], h]], 'rgba(30,50,50,.14)'); g.restore();
    g.fillStyle = '#b9c99f'; g.fillRect(0, gy - 1, w, h - gy + 1); g.fillStyle = '#a3b688'; g.fillRect(0, gy - 1, w, max(2, 5 * k));
    v.in(g, () => {
      /* 방송탑 */
      const a = [70, 300]; pen.line(g, [[46, 420], a, [94, 420]], '#7b8996', 5); for (let i = 0; i < 5; i++) { const z = i / 5, y = 420 - 120 * z, d = 24 * (1 - z), e = 24 * (1 - z - .2); pen.line(g, [[70 - d, y], [70 + e, y - 24]], '#9aa7b2', 3); pen.line(g, [[70 + d, y], [70 - e, y - 24]], '#9aa7b2', 3); }
      if (s.w || ui.hide) { pen.line(g, [a, [70, 276]], '#5d6b77', 5); pen.dot(g, 70, 274, 7, C.red); } else { pen.dot(g, 70, 292, 26, 'rgba(255,214,90,.6)'); pen.box(g, 58, 278, 24, 26, 5, '#ffe08a'); edge(g, 58, 278, 24, 26, 5, '#8a7434', 3); }
      /* 집과 안테나 */
      pen.box(g, 650, 356, 92, 66, 3, '#f7ead8'); pen.area(g, [[638, 358], [696, 318], [754, 358]], '#b5614d'); pen.box(g, 666, 374, 24, 22, 2, '#8fb7d2'); pen.box(g, 706, 378, 22, 44, 2, '#8a6a4c');
      pen.line(g, [[686, 324], [686, 296]], '#5d6b77', 4); for (const y of [298, 306]) pen.line(g, [[672, y], [700, y]], '#5d6b77', 3);
      if (q) { const z = amp(s) / 100, on = z >= .2 ? 4 : z >= .12 ? 3 : z >= .06 ? 2 : z >= .01 ? 1 : 0; for (let i = 0; i < 4; i++) pen.box(g, 712 + i * 12, 330 - 10 - i * 10 - 20, 9, 10 + i * 10, 2, i < on ? C.green : '#c7d1d8'); }
    });
    if (q) { const z = amp(s) / 100, y = D[1] - (small ? 34 : 84) * (small ? 1 : k); tag(g, m, v, z >= .2 ? '잘 들려요' : z >= .02 ? (small ? '약해요' : '약하게 들려요') : s.w ? '거의 안 닿아요' : '그늘이에요', 700, 0, {dy: y - v.Y(0) - (small ? 10 : 0), c: z >= .2 ? C.green : z >= .02 ? C.orangeT : C.red}); }
    if (q && s.w) tag(g, m, v, ['', '파장 12 cm', '파장 3 m', '파장 300 m'][s.w], small ? 90 : 110, small ? 200 : 190, {c}); else if (q) tag(g, m, v, '빛', 100, small ? 226 : 236, {c});
    pen.text(g, `${num(s.H)} m`, P[0] - (small ? 0 : 0), Y(small ? 446 : 446), fs, {c: C.ink, w: 600, hc: 'rgba(220,232,205,.9)'});
    v.in(g, () => { pen.line(g, [[70, 300], [686, 300]], 'rgba(255,255,255,.75)', 2, [6, 6]); if (s.H > 26) pen.span(g, 392, 300, 392, 300 - s.H * .98 + 8, 'rgba(255,255,255,.95)', 3, 8); });
    if (send.knobs(m).length) pen.knob(g, ...P, C.soft, 'y', m.hot === 'H' || m.hold === 'H', small ? 11 : 13);
  };
  const plane = (g, x, y, z) => { g.save(); g.translate(x, y); g.scale(z, z); pen.box(g, -52, -10, 104, 20, 10, '#f4f7f9'); edge(g, -52, -10, 104, 20, 10, '#8a99a5', 2.4); pen.area(g, [[-8, 2], [18, 2], [40, 32], [26, 32]], '#aebcc7'); pen.area(g, [[34, -8], [52, -8], [62, -34], [50, -34]], C.blue); for (let i = 0; i < 6; i++) pen.dot(g, -34 + i * 11, -2, 2.6, '#5d8fb5'); g.restore(); };
  const cloud = (g, x, y, z, c) => { for (const [a, b, r] of [[0, 0, 30], [34, -10, 36], [72, 0, 28], [36, 10, 32]]) pen.dot(g, x + a * z, y + b * z, r * z, c); };
  const radar = (g, w, h, m, t) => {
    const {small} = m, v = view(m), q = (t % 3.4) / 3, A = [112, 340], B = [500, 120], L = hypot(B[0] - A[0], B[1] - A[1]), a = atan2(B[1] - A[1], B[0] - A[0]), us = min(200, q * 200);
    pen.fade(g, 0, 0, w, h, '#dbe8f4', '#f8fbfd'); g.fillStyle = '#b9c99f'; g.fillRect(0, v.Y(420), w, h - v.Y(420));
    v.in(g, () => {
      pen.line(g, [A, B], 'rgba(110,130,150,.35)', 2, [6, 7]);
      cloud(g, 250, 226, 1.1, 'rgba(255,255,255,.96)'); cloud(g, 90, 110, .9, 'rgba(255,255,255,.85)');
      plane(g, ...B, 1.05);
      const go = q < .5, d = go ? q * 2 * L : (2 - q * 2) * L, o = go ? A : B, r = go ? d : L - d, f = go ? a : a + PI;
      if (q < 1) for (let i = 0; i < 4; i++) if (r - i * 12 > 6) { g.globalAlpha = (go ? .95 : .7) - i * .16; arc(g, ...o, r - i * 12, f - (go ? .13 : .2), f + (go ? .13 : .2), TONE.mw, go ? 5 : 3.6); } g.globalAlpha = 1;
      pen.box(g, 84, 372, 56, 50, 5, '#7b8996'); pen.line(g, [[112, 374], A], '#5d6b77', 10); g.save(); g.translate(...A); g.rotate(a); arc(g, 34, 0, 44, PI - .95, PI + .95, '#d5dee5', 11); arc(g, 34, 0, 44, PI - .95, PI + .95, '#93a3b0', 3); pen.line(g, [[-8, 0], [22, 0]], '#5d6b77', 4); pen.dot(g, 24, 0, 6, C.orange); g.restore();
      /* 레이더 화면 */
      const P = [652, 318], R = 104, z = t * 1.6; pen.dot(g, ...P, R + 10, '#39454f'); pen.dot(g, ...P, R, '#10302a'); for (const k of [.33, .66, 1]) arc(g, ...P, R * k, 0, 7, 'rgba(120,230,170,.35)', 2); pen.line(g, [[P[0] - R, P[1]], [P[0] + R, P[1]]], 'rgba(120,230,170,.28)', 2); pen.line(g, [[P[0], P[1] - R], [P[0], P[1] + R]], 'rgba(120,230,170,.28)', 2);
      for (let i = 0; i < 9; i++) pen.area(g, [P, [P[0] + cos(z - i * .07) * R, P[1] + sin(z - i * .07) * R], [P[0] + cos(z - i * .07 - .075) * R, P[1] + sin(z - i * .07 - .075) * R]], `rgba(120,240,170,${.3 - i * .032})`);
      pen.dot(g, P[0] + cos(a) * R * .66, P[1] + sin(a) * R * .66, 8, `rgba(190,255,210,${q > .97 || t > 3.4 ? 1 : .15})`);
    });
    tag(g, m, v, `${num(us)} μs`, 300, small ? 330 : 322, {c: TONE.mw}); tag(g, m, v, q >= .97 || t > 3.4 ? '30 km' : '거리 ?', 652, 452, {}); tag(g, m, v, '마이크로파', small ? 118 : 128, small ? 452 : 448, {c: TONE.mw});
  };
  const tv = (g, x, y, on, t, d) => { pen.box(g, x - 7, y - 62, 14, 124, 4, '#2f3b45'); if (!on) return; const c = ['#ffd76a', '#7fd0ff', '#ff9d8a'][floor(t * 1.4) % 3]; pen.area(g, [[x + d * 7, y - 56], [x + d * 46, y - 84], [x + d * 46, y + 84], [x + d * 7, y + 56]], c + '66'); pen.box(g, x + (d > 0 ? 5 : -9), y - 56, 4, 112, 2, c); };
  const home = (g, w, h, m, t) => {
    const {small, ui} = m, v = view(m), WALL = 392;
    pen.fade(g, 0, 0, w, h, '#eef3f7', '#fbfcfc');
    v.in(g, () => {
      pen.box(g, 14, 40, 752, 400, 8, '#c5b7a3'); pen.box(g, 28, 54, WALL - 28, 372, 3, '#fffaf1'); pen.box(g, WALL + 26, 54, 752 - WALL - 26, 372, 3, '#f6f8fb'); pen.box(g, 28, 410, WALL - 28, 16, 0, '#d9c3a2'); pen.box(g, WALL + 26, 410, 752 - WALL - 26, 16, 0, '#cbd3d9');
      for (let i = 0; i < 9; i++) pen.line(g, [[WALL + 1, 76 + i * 42], [WALL + 25, 76 + i * 42]], '#ab9a83', 2.4);
      /* 공유기에서 퍼지는 물결 */
      const O = [96, 150]; for (let i = 0; i < 24; i++) { const r = 24 + ((i / 24 + t * .09) % 1) * 660; for (const [x0, x1, al] of [[28, WALL, .55], [WALL + 26, 752, .32]]) { g.save(); g.beginPath(); g.rect(x0, 54, x1 - x0, 356); g.clip(); g.globalAlpha = al * (1 - r / 900); arc(g, ...O, r, 0, 7, TONE.mw, 3); g.restore(); } }
      pen.box(g, 40, 176, 120, 8, 3, '#b59b77'); pen.box(g, 66, 156, 62, 20, 5, '#39454f'); pen.line(g, [[76, 156], [70, 124]], '#39454f', 5); pen.line(g, [[118, 156], [124, 124]], '#39454f', 5); for (let i = 0; i < 3; i++) pen.dot(g, 84 + i * 12, 166, 2.6, floor(t * 5 + i) % 2 ? '#8cf7a2' : '#3f8f63');
      /* 손에 든 리모컨: 적외선을 깜박인다 */
      const R0 = [170, 330]; pen.area(g, [R0, [WALL, 228], [WALL, 392]], 'rgba(181,64,47,.12)');
      for (let i = 0; i < 9; i++) { const q = (t * .8 + i / 9) % 1; if ([1, 4, 5, 8].includes(i)) continue; const x = mix(R0[0], WALL, q), d = 82 * q; pen.line(g, [[x, R0[1] - d * 1.18], [x + 6 * (1 - 0), R0[1] - 10 * q], [x, R0[1] + d * .74]], `rgba(181,64,47,${.8 - .3 * q})`, 4); }
      pen.line(g, [[52, 424], [104, 344]], '#5b86b5', 38); pen.dot(g, 116, 334, 17, '#efc4a4'); pen.box(g, 106, 320, 62, 20, 6, '#2f3b45'); for (let i = 0; i < 4; i++) pen.dot(g, 116 + i * 10, 327, 2.6, i ? '#c3ced6' : C.red); pen.dot(g, 168, 330, 5, '#ff8f7a');
      tv(g, WALL - 8, 292, 1, t, -1); tv(g, 744, 292, 0, t, -1);
      /* 옆방의 휴대 전화 */
      pen.box(g, 520, 330, 130, 10, 3, '#9a8465'); pen.line(g, [[534, 340], [534, 410]], '#9a8465', 7); pen.line(g, [[636, 340], [636, 410]], '#9a8465', 7); pen.box(g, 562, 236, 52, 94, 9, '#2f3b45'); pen.box(g, 567, 246, 42, 72, 3, '#e8f3fb');
      for (let i = 0; i < 3; i++) arc(g, 588, 298, 7 + i * 9, -PI * .75, -PI * .25, C.green, 4.4); pen.dot(g, 588, 298, 3.6, C.green);
    });
    if (ui.blank) { tag(g, m, v, '리모컨', small ? 110 : 120, small ? 384 : 376); tag(g, m, v, '와이파이', small ? 116 : 98, 92); return; }
    tag(g, m, v, small ? '적외선' : '리모컨: 적외선', small ? 230 : 250, small ? 386 : 392, {c: TONE.ir}); tag(g, m, v, small ? '마이크로파' : '와이파이: 마이크로파', small ? 150 : 178, small ? 86 : 92, {c: TONE.mw}); tag(g, m, v, '켜짐', WALL - 46, 196, {c: C.green}); tag(g, m, v, '꺼짐', small ? 712 : 716, 196, {c: C.soft}); tag(g, m, v, '연결됨', 588, 206, {c: C.green});
  };
  /* 문제에 쓰는 기계들. 가운데 아래가 (0, 0), 폭 150 */
  const THING = {
    oven: ['전자레인지', 'mw', g => { pen.box(g, -66, -92, 132, 88, 9, '#d3dbe2'); pen.box(g, -56, -82, 84, 68, 6, '#4a5661'); pen.box(g, -51, -77, 74, 58, 4, '#fdf0da'); pen.box(g, -42, -26, 56, 4, 2, '#b7d3e2'); mug(g, -14, -26, .42, 20); pen.box(g, 36, -80, 22, 13, 3, '#23303b'); pen.dot(g, 47, -42, 9, '#f7f9fb'); }],
    scan: ['공항 검색대', 'xray', g => { pen.box(g, -44, -108, 88, 84, 8, '#c4ced6'); pen.box(g, -30, -84, 60, 60, 4, '#39454f'); for (let i = 0; i < 6; i++) pen.box(g, -29 + i * 10, -84, 8, 42, 1, '#566472'); pen.box(g, -74, -26, 148, 10, 5, '#46535e'); for (const x of [-60, 60]) pen.line(g, [[x, -16], [x, -2]], '#8794a0', 6); pen.box(g, -70, -52, 40, 26, 5, '#3c6f8f'); pen.box(g, -57, -58, 14, 7, 3, '#2c566f'); }],
    cam: ['열화상 카메라', 'ir', g => { pen.box(g, -46, -104, 92, 66, 9, '#39454f'); pen.box(g, -38, -96, 76, 50, 4, heat(20)); g.save(); g.beginPath(); g.rect(-38, -96, 76, 50); g.clip(); g.translate(0, -40); g.scale(.36, .36); person(g, 0, 0, heat); g.restore(); pen.box(g, -14, -38, 28, 36, 7, '#5d6b77'); pen.dot(g, 0, -28, 4, C.red); }],
    uv: ['살균 소독기', 'uv', g => { pen.box(g, -44, -112, 88, 108, 9, '#c9d3db'); pen.box(g, -37, -105, 74, 94, 5, '#f1ecfb'); pen.box(g, -28, -99, 56, 7, 3.5, '#b79bff'); for (const [x, a] of [[-14, '#3b82b8'], [14, '#d9695f']]) { pen.line(g, [[x, -14], [x, -66]], a, 6); for (let i = 0; i < 4; i++) pen.line(g, [[x + 3, -66 + i * 5], [x + 12, -66 + i * 5]], '#a9cbe4', 3.4); } }],
    radio: ['라디오', 'radio', g => { pen.line(g, [[40, -72], [62, -118]], '#8794a0', 4); pen.box(g, -62, -72, 124, 68, 10, '#a8523f'); pen.dot(g, -28, -38, 25, '#3a2c28'); for (let i = 0; i < 3; i++) arc(g, -28, -38, 6 + i * 7, 0, 7, '#7d6a63', 2); pen.box(g, 8, -60, 44, 16, 3, '#ffe9b8'); pen.line(g, [[24, -58], [24, -46]], C.red, 3); for (const x of [18, 42]) pen.dot(g, x, -24, 8, '#f0d9c8'); }],
    sono: ['초음파 검사기', 'none', g => { pen.box(g, -50, -112, 78, 60, 6, '#39454f'); pen.box(g, -44, -106, 66, 48, 3, '#11181e'); pen.area(g, [[-11, -104], [18, -64], [-40, -64]], '#46535e'); oval(g, -14, -76, 12, 7, '#c3ced6'); pen.box(g, -18, -52, 14, 30, 2, '#8794a0'); pen.box(g, -44, -24, 66, 18, 5, '#b9c5cf'); pen.line(g, [[22, -16], [48, -10], [54, -40]], '#5d6b77', 4); pen.box(g, 46, -74, 17, 34, 6, '#e6edf2'); pen.box(g, 42, -82, 25, 11, 4, '#6d7b87'); }],
    xr: ['X선 촬영기', 'xray', g => { pen.box(g, -46, -112, 92, 106, 6, '#39454f'); handPhoto(g, -40, -106, 80, 94); }],
    dish: ['레이더', 'mw', g => { pen.line(g, [[0, -4], [0, -56]], '#7b8996', 12); pen.box(g, -30, -12, 60, 9, 3, '#8794a0'); g.save(); g.translate(0, -66); g.rotate(-.5); arc(g, 30, 0, 44, PI - 1, PI + 1, '#d5dee5', 12); arc(g, 30, 0, 44, PI - 1, PI + 1, '#93a3b0', 3); pen.line(g, [[-10, 0], [24, 0]], '#5d6b77', 4); pen.dot(g, 26, 0, 6, C.orange); g.restore(); }],
    ear: ['적외선 체온계', 'ir', g => { pen.box(g, -46, -104, 84, 40, 12, '#f4f7f9'); edge(g, -46, -104, 84, 40, 12, '#a9b7c1', 3); pen.box(g, -52, -96, 10, 24, 3, '#39454f'); pen.box(g, -14, -97, 42, 24, 4, '#bfe6c9'); pen.area(g, [[4, -66], [34, -66], [30, -6], [6, -6]], '#dfe6eb'); pen.box(g, -4, -62, 10, 18, 4, C.blue); }],
  };
  const FULL = {gamma: '감마선', xray: 'X선', uv: '자외선', vis: '가시광선', ir: '적외선', mw: '마이크로파', radio: '라디오파', none: '초음파는 소리'};
  const shelf = (g, w, h, m, t) => {
    const {ui, small, A, fs} = m, L = ui.shelf, two = small && L.length > 3, per = two ? Math.ceil(L.length / 2) : L.length, rows = two ? 2 : 1, cw = min((A.x1 - A.x0 - (small ? 8 : 30)) / per, L.length < 3 ? 340 : 230), rh = (A.y1 - A.y0) / rows, z = min(cw / 164, (rh - (small ? 48 : 190)) / 122, 2);
    pen.fade(g, 0, 0, w, h, '#f1f4f7', '#fbfcfd');
    L.forEach((id, i) => {
      const r = floor(i / per), n = min(per, L.length - r * per), x = (A.x0 + A.x1) / 2 + (i - r * per - (n - 1) / 2) * cw, y = A.y0 + rh * (r + 1) - (small ? 26 : rh * .3), [name, reg, f] = THING[id], c = TONE[reg];
      pen.box(g, x - cw / 2 + 3, y, cw - 6, small ? 4 : 9, 3, '#cbb698'); g.save(); g.translate(x, y); g.scale(z, z); f(g); g.restore();
      pen.text(g, name, x, y + (small ? 14 : 30), small ? 13 : fs, {w: 600});
      if (ui.tags) { pen.chip(g, FULL[reg], x, y - z * 122 - (small ? 5 : 24), small ? 13 : fs, {c, W: w}); if (!small) wavy(g, x - cw * .36, y + 66, x + cw * .36, y + 66, 9, {gamma: 7, xray: 9, uv: 15, vis: 22, ir: 32, mw: 54, radio: 84, none: 40}[reg], t, c, 3); }
    });
  };
  const send = {
    k: '통신', nick: '멀리 보내는 전파', s: {w: 3, H: 100}, b: {w: 3, H: 100}, act: 'w', cols: '1.2fr 1fr 1fr 1.15fr',
    n: {
      w: {i: 1, at: [0, 0], n: '보내는 전자기파', min: 0, max: 3, step: 1, c: TONE.mw, fmt: (x, s) => ['빛', '마이크로파', 'FM 라디오', 'AM 라디오'][kind(s)], tag: () => ''},
      H: {i: 1, at: [0, 1], n: '산이 가리는 높이', u: 'm', min: 20, max: 200, step: 5, c: '#4d6f49'},
      f: {at: [1, 0], n: '진동수', c: C.green, f: s => M.freq(wave(s.w)), fmt: (x, s) => ['6 × 10¹⁴', '2.5', '100', '1'][kind(s)], un: s => ['Hz', 'GHz', 'MHz', 'MHz'][kind(s)], tag: () => '', plain: 1, e: s => ['1초에 600조 번', '1초에 25억 번', '1초에 1억 번', '1초에 100만 번'][kind(s)]},
      L: {at: [2, 0], n: '파장', c: C.plum, f: s => wave(s.w), fmt: (x, s) => ['0.5', '12', '3', '300'][kind(s)], un: s => ['μm', 'cm', 'm', 'm'][kind(s)], tag: () => '', plain: 1, e: s => ['세균보다 짧아요', '손바닥만 해요', '방 하나만 해요', '산만큼 길어요'][kind(s)]},
      z: {at: [3, .5], n: '산 너머에 닿는 진폭', u: '%', c: C.orange, t: C.orangeT, f: amp, fmt: pct, tag: () => '', lo: () => 0, hi: () => 52, e: () => '산이 없을 때를 100%로'},
    },
    l: [['w', 'f'], ['f', 'L', '적을수록 길어요'], ['L', 'z'], ['H', 'z', '높을수록 약해요']],
    claim: m => `산이 ${round(m.s.H)} m 가리면<br>${['빛은', '마이크로파는', 'FM은', 'AM은'][kind(m.s)]} ${amp(m.s) < .05 ? '거의 안 닿아요' : pct(amp(m.s)) + '%가 닿아요'}`,
    enter: start, tick: clock,
    steps: [
      {
        k: '예상', h: '산 뒤 마을에서도<br>라디오가 들릴까요?', p: '방송탑이 산에 가려서 마을에서는 보이지 않아요.', s: {w: 3, H: 100}, show: [], fix: 1, ui: {hide: 1}, ask: ['산에 막혀 안 들린다', '산을 뚫고 와서 들린다', '산꼭대기에서 휘어 와 들린다'],
        a: {h: '라디오파가 산꼭대기에서<br>휘어 들어와요', p: ['빛이라면 그늘이 생겼을 거예요. AM 라디오파는 산꼭대기를 지나며 뒤쪽으로 퍼져서 마을까지 닿아요.', '흙과 바위로 된 산은 지나오지 못해요. 대신 산꼭대기를 지나며 뒤쪽으로 퍼져서 마을까지 닿아요.', '맞아요. AM 라디오파가 산꼭대기를 지나며 뒤쪽으로 퍼져서 마을까지 닿아요.'], show: ['z'], ui: {}}, go: '빛은 왜 안 될까요?',
      },
      {k: '빛', h: '빛은 곧게 나아가서<br>산 뒤에 그늘이 생겨요', p: '파장이 아주 짧아 거의 휘지 않아요. 그 덕분에 카메라와 현미경은 또렷한 상을 맺어요. 멀리 보낼 때는 광섬유에 가두어 보내요.', s: {w: 0, H: 100}, b: {w: 0, H: 100}, show: ['f', 'L', 'z']},
      {k: '회절', h: '파장이 긴 라디오파는<br>산 뒤로 잘 휘어요', p: '물결이 산꼭대기를 지나면 거기서 다시 둥글게 퍼져요. 이것이 <b>회절</b>이에요. 파장이 길수록 그늘 깊은 곳까지 들어가요.', s: {w: 3, H: 100}, b: {w: 0, H: 100}},
      {k: 'FM', h: '파장이 3 m인 FM은<br>산 뒤에서 약해져요', p: 'AM보다 파장이 100분의 1이라 덜 휘어요. 그래서 산이 많은 곳에는 중계소를 세워 다시 보내요.', s: {w: 2, H: 100}, b: {w: 3, H: 100}},
      {k: '레이더', h: '마이크로파는 곧게 가서<br>비행기에 튕겨 돌아와요', p: '구름도 잘 지나가요. 갔다 오는 데 200 μs가 걸렸다면 3 × 10⁸ m/s × 2 × 10⁻⁴ s ÷ 2 = 30 km 앞에 있어요. 위성 통신에도 써요.', s: {w: 1, H: 100}, b: {w: 1, H: 100}, show: ['f', 'L'], lit: ['w', 'f', 'L'], fix: 1, ui: {radar: 1}},
      {k: '집 안', h: '리모컨은 벽에 막히고<br>와이파이는 벽을 지나요', p: '리모컨은 적외선을 깜박여요. 벽에서 멈추니 옆방 TV는 안 켜져요. 와이파이와 블루투스, 휴대 전화는 벽을 어느 정도 지나는 마이크로파를 써요.', s: {w: 1, H: 100}, b: {w: 1, H: 100}, show: ['f', 'L'], lit: ['w', 'f', 'L'], fix: 1, ui: {home: 1}},
      {k: '바꿔 보기', free: 1, h: m => send.claim(m), p: '산꼭대기를 위아래로 끌어 보세요. 마이크로파와 라디오파를 묶어 <b>전파</b>라고 해요. 그림 속 파장은 보기 좋게 바꿔 그렸어요.', s: {w: 2, H: 60}},
      {
        k: '문제', tasks: [
          {
            h: '200 m 산 너머로<br>25% 넘게 보내 보세요', p: '무엇으로 보내면 마을까지 가장 잘 닿을까요?', s: {w: 1, H: 200}, show: [], fix: ['H'], ui: {hide: 1}, btn: '이것으로 보내요', ok: m => kind(m.s) === 3, after: {hide: 0}, then: m => m.to({w: 3}),
            yes: '맞았어요. 파장이 가장 긴<br>AM이 가장 잘 휘어요', yp: '파장 300 m인 AM은 30%가 닿아요. 파장 3 m인 FM은 4%밖에 닿지 않아요.', no: m => ['빛은 산 뒤에 그늘을 만들어요.', '파장이 12 cm예요. 산에 견주면 아주 짧아서 거의 휘지 않아요.', '파장이 3 m예요. 4%만 닿았어요.', ''][kind(m.s)],
          },
          {
            h: '와이파이와 블루투스가<br>쓰는 전자기파는?', p: '벽을 지나 옆방까지 가고, 파장은 12 cm쯤이에요.', s: {w: 1, H: 100}, show: [], fix: 1, lit: [], ui: {home: 1, blank: 1}, ask: ['적외선', '마이크로파', '라디오파'], ok: 1, after: {blank: 0}, keep: 1,
            yes: '맞았어요. 전자레인지와<br>같은 마이크로파예요', yp: '파장 1 mm에서 1 m 사이가 마이크로파예요. 라디오파와 묶어 전파라고 해요.', why: ['적외선은 벽을 지나지 못해요. 리모컨을 떠올려 보세요.', '', '라디오파의 파장은 1 m보다 길어요.'],
          },
          {
            h: '쓰이는 곳과 전자기파를<br>바르게 짝지은 것은?', p: '왜 그 일에 쓰는지 성질을 하나씩 떠올려 보세요.', s: {w: 1, H: 100}, show: [], fix: 1, lit: [], ui: {shelf: ['oven', 'scan', 'cam', 'uv', 'radio']}, ask: ['전자레인지: 적외선', '공항 수하물 검색: X선', '열화상 카메라: 자외선', '살균 소독기: 마이크로파', '라디오 방송: 감마선'], ok: 1, after: {tags: 1}, keep: 1,
            yes: '맞았어요. X선은 가방을<br>뚫고 지나가요', yp: '전자레인지는 물 분자를 흔드는 마이크로파, 열화상 카메라는 적외선, 살균 소독기는 자외선, 라디오는 잘 휘는 라디오파를 써요.', why: ['적외선은 겉만 데워요. 물 분자를 흔들어 속까지 데우는 것이 무엇이었나요?', '', '따뜻한 몸이 스스로 내는 빛을 떠올려 보세요.', '마이크로파 광자는 약해서 DNA를 바꾸지 못해요.', '감마선은 암 치료에 써요. 방송은 산 뒤까지 휘어 가야 해요.'],
          },
          {
            h: '전자기파를 쓰지<br>않는 기계는?', p: '네 기계 모두 보이지 않는 것을 알아내요.', s: {w: 1, H: 100}, show: [], fix: 1, lit: [], ui: {shelf: ['sono', 'xr', 'dish', 'ear']}, ask: ['초음파 검사기', 'X선 촬영기', '레이더', '적외선 체온계'], ok: 0, after: {tags: 1}, keep: 1,
            yes: '맞았어요. 초음파는<br>몸속을 지나는 소리예요', yp: '물질이 떨려야 전해져서 진공에서는 가지 못해요. 그래서 검사할 때 피부에 젤을 발라 빈틈을 없애요.', why: ['', 'X선도 빛과 같은 전자기파예요. 파장이 아주 짧을 뿐이에요.', '레이더가 쏘는 것은 진공에서도 가요. 위성과도 주고받아요.', '적외선은 햇빛에 섞여 진공을 지나와요.'],
          },
        ],
      },
    ],
    knobs(m) { if (m.ui.radar || m.ui.home || m.ui.shelf || m.fix === 1 || (m.fix && m.fix.includes('H'))) return []; const v = view(m); return [{id: 'H', x: v.X(392), y: v.Y(300 - m.s.H * .98), r: 34}]; },
    pull(m, id, x, y) { const v = view(m); m.set({H: clamp(round((300 - (y - v.Y(0)) / v.k) / .98 / 5) * 5, 20, 200)}, 'H'); },
    draw(g, w, h, m) {
      const t = m.mem.T || 0, {ui} = m;
      if (ui.shelf) shelf(g, w, h, m, t); else if (ui.radar) radar(g, w, h, m, t); else if (ui.home) home(g, w, h, m, t); else hill(g, w, h, m, t);
    },
  };

  Flow.add('III1-09', {parts: [pass, kill, warm, send]});
})();
