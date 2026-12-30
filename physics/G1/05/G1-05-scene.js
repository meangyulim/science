/* G1-05 평면에서 일어나는 충돌: 빗맞은 당구공 둘, 공기를 뿜는 책상 위의 퍽 둘. 계산은 G1-05-model.js (회전과 마찰 없음)
   맞는 순간의 힘은 두 중심을 잇는 선 위에만 있다. 질량이 같으면 그 선 방향의 속도를 통째로 넘겨주고, 수직인 몫은 그대로 가진다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_05;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor} = Math, DEG = 180 / PI;
  const HIT = C.blue, TAR = C.orange, TART = C.orangeT, MISS = C.green, ANG = C.plum, PUSH = C.red, V = '#33424f', GREY = '#5d6b77', CM = C.plum;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(30,50,40,.22)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 6, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 66, h);
  };
  const shot = (g, a, b, c, d, col, w) => { if (hypot(c - a, d - b) < 3) return; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 7; pen.arrow(g, a, b, c, d, col, w); pen.arrow(g, a, b, c, d, col, w); g.restore(); };
  /* 직각 표시: 꼭짓점에서 두 방향(라디안, 화면 기준) */
  const square = (g, x, y, a, b, r, c, w) => pen.line(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a) * r + cos(b) * r, y + sin(a) * r + sin(b) * r], [x + cos(b) * r, y + sin(b) * r]], c, w);
  const arc = (g, x, y, r, a, b, c, w, dash) => { g.beginPath(); g.arc(x, y, r, a, b, b < a); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const mark = (g, x, y, r) => { pen.dot(g, x, y, r + 2, '#fff'); for (const k of [0, 1]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, k * PI, k * PI + PI / 2); g.closePath(); g.fillStyle = CM; g.fill(); } arc(g, x, y, r, 0, 7, CM, max(1.6, r * .24)); };
  const D1 = a => num(a * DEG);

  /* ══ 1. 당구공 ══ */
  const Q = s => M.hit(s.v, s.k);
  const room = m => {
    const {w, h, A, small, ui} = m, e = small ? 10 : 25, x0 = A.x0 + (small ? 5 : 14), y0 = A.y0 + (small ? -2 : 8), x1 = w - (small ? 5 : 20), y1 = h - (small ? 5 : 16), r = small ? 13 : 23;
    const G = {e, x0: x0 + e, y0: y0 + e, x1: x1 - e, y1: y1 - e, r, U: small ? 16 : 31, a: small ? 9.5 : 19};
    G.W = G.x1 - G.x0; G.H = G.y1 - G.y0;
    if (ui.hole) { const L = small ? 150 : 292; G.L = L; G.T = [G.x1 - (small ? 3 : 6) - L * cos(PI / 6), G.y0 + (small ? 3 : 6) + L / 2]; } else G.T = [G.x0 + G.W * (ui.head ? .42 : .4), G.y0 + G.H * (ui.head ? .22 : small ? .52 : .53)];
    return G;
  };
  const cloth = (g, w, h, m, G) => {
    const {small} = m, {e, x0, y0, x1, y1} = G;
    pen.fade(g, 0, 0, w, h, '#f5efe6', '#efe6d9');
    for (let y = 0, i = 0; y < h; y += small ? 16 : 30, i++) { pen.line(g, [[0, y], [w, y]], 'rgba(160,125,85,.2)', 1.2); for (let x = (i % 3) * 90; x < w; x += 270) pen.line(g, [[x, y], [x, y + (small ? 16 : 30)]], 'rgba(160,125,85,.18)', 1.2); }
    veil(g, m, h, '252,250,247');
    g.save(); g.shadowColor = 'rgba(70,45,20,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.box(g, x0 - e, y0 - e, x1 - x0 + 2 * e, y1 - y0 + 2 * e, e * .8, '#9d6a41'); g.restore();
    pen.box(g, x0 - e * .86, y0 - e * .86, x1 - x0 + 1.72 * e, y1 - y0 + 1.72 * e, e * .66, '#b17c4f');
    pen.box(g, x0 - e * .34, y0 - e * .34, x1 - x0 + .68 * e, y1 - y0 + .68 * e, 4, '#5f9f73');
    pen.box(g, x0, y0, x1 - x0, y1 - y0, 2, '#8fc49c');
    pen.line(g, [[x0, y1], [x0, y0], [x1, y0]], 'rgba(40,95,60,.35)', small ? 2 : 4);
    for (let i = 1; i < 8; i++) for (const y of [y0 - e * .6, y1 + e * .6]) pen.dot(g, x0 + (x1 - x0) * i / 8, y, small ? 1.3 : 2.6, '#f4e6cf');
    for (const [x, y] of [[x1, y0], [x1, y1], [x0, y0], [x0, y1]]) { pen.dot(g, x + (x === x1 ? -1 : 1) * e * .02, y + (y === y0 ? 1 : -1) * e * .02, e * .95, '#7a5030'); pen.dot(g, x, y, e * .8, '#23211f'); }
  };
  /* 공: c 가 없으면 흰 공 */
  const ball = (g, x, y, r, c, a = 1) => {
    g.save(); g.globalAlpha = a;
    oval(g, x + r * .16, y + r * .24, r, r, 'rgba(25,60,38,.28)');
    const s = g.createRadialGradient(x - r * .38, y - r * .42, r * .1, x, y, r * 1.1);
    s.addColorStop(0, '#fff'); s.addColorStop(.36, c || '#f8f5ea'); s.addColorStop(.8, c || '#e9e3d2'); s.addColorStop(1, c ? '#c96a17' : '#c9c1ab');
    pen.dot(g, x, y, r, s);
    if (c) { pen.dot(g, x, y, r * .46, '#fffaf0'); pen.text(g, '5', x, y + r * .03, r * .62, {halo: 0, c: '#2d2a26', w: 700}); }
    g.restore();
  };
  const ORA = '#f0923c';
  /* 맞은 뒤 테두리나 구멍에 닿을 때까지 움직일 수 있는 시간 */
  const stop = (G, q, C0) => {
    const e = [], lim = (p, v) => { if (v[0] > .01) e.push((G.x1 - 8 - p[0]) / v[0] / G.U - G.a / G.U); if (v[1] < -.01) e.push((G.y1 - 5 - p[1]) / -v[1] / G.U - G.a / G.U); if (v[1] > .01) e.push((p[1] - G.y0 - 5) / v[1] / G.U - G.a / G.U); if (v[0] < -.01) e.push((p[0] - G.x0 - G.r) / (-v[0] * G.U)); };
    lim(C0, q.p1); lim(G.T, q.p2);
    return min(3, max(.3, min(...e)));
  };
  const LEAD = 1.1;
  const play = (g, m, G, s, o = {}) => {
    const {small, fs, w, ui} = m, q = M.hit(s.v, s.k), {r, U, T} = G, C0 = [T[0] - 2 * r * cos(q.t), T[1] + 2 * r * sin(q.t)];
    const lead = min(LEAD, (C0[0] - G.x0 - r) / (s.v * U)), end = ui.hole && abs(s.k - .5) < .01 ? G.L / (q.given * U) : stop(G, q, C0), all = lead + end + 1.4;
    let t = still ? end : o.wait ? -lead : (ui.once ? min(m.t, all) : m.t % all) - lead;
    if (m.hold) t = -lead;
    const u = min(t, end), after = u > 0, c = after ? [C0[0] + q.p1[0] * U * u, C0[1] - q.p1[1] * U * u] : [C0[0] + s.v * U * u, C0[1]], b = after ? [T[0] + q.p2[0] * U * u, T[1] - q.p2[1] * U * u] : T;
    const aw = small ? 4.5 : 8, tight = q.kept < .05, a2 = -q.t, a1 = PI / 2 - q.t;
    /* 지나온 자국 */
    for (let e = -lead; e < min(u, 0); e += .16) ball(g, C0[0] + s.v * U * e, C0[1], r, '', .3);
    if (after) {
      const R = o.ray ? 1.25 : 1, len = (v, p) => hypot(p[0], p[1]) * U * u;
      pen.line(g, [C0, [C0[0] + cos(a2) * (2 * r + len(0, q.p2)) * R, C0[1] + sin(a2) * (2 * r + len(0, q.p2)) * R]], 'rgba(179,79,5,.65)', small ? 1.6 : 2.4, [7, 6]);
      if (!tight) pen.line(g, [C0, [C0[0] + cos(a1) * max(r * 2, len(0, q.p1)), C0[1] + sin(a1) * max(r * 2, len(0, q.p1))]], 'rgba(35,96,196,.65)', small ? 1.6 : 2.4, [7, 6]);
      if (!tight) { ball(g, ...C0, r, '', .35); const z = small ? 11 : 19; square(g, C0[0], C0[1], a1, a2, z, ANG, small ? 2.2 : 3.4); }
    }
    if (ui.hole && after && u >= end - .01 && abs(s.k - .5) < .01) ball(g, b[0], b[1], r * .72, ORA, .75); else ball(g, ...b, r, ORA);
    ball(g, ...c, r);
    if (!after && !o.wait) { shot(g, c[0], c[1], c[0] + s.v * G.a, c[1], V, aw); pen.chip(g, `${num(s.v)} m/s`, c[0] + s.v * G.a / 2, c[1] - r - (small ? 11 : 18), fs, {c: V, W: w}); }
    if (after) {
      const lab = (p, a, v, c2, tx) => { const L = v * G.a; shot(g, p[0], p[1], p[0] + cos(a) * L, p[1] + sin(a) * L, c2, aw); const d = r + (small ? 15 : 24), n = a < 0 || (tight && a === 0) ? [sin(a) * d, -cos(a) * d] : [-sin(a) * d, cos(a) * d]; pen.chip(g, `${trim(v)} m/s`, p[0] + n[0] - (a > 0 ? (small ? 12 : 22) : 0), clamp(p[1] + n[1], G.y0 + 12, G.y1 - 12), fs, {c: tx, W: w}); };
      lab(b, a2, q.given, TAR, TART);
      if (tight) pen.chip(g, '멈춤', c[0], c[1] - r - (small ? 13 : 22), fs, {c: HIT}); else lab(c, a1, q.kept, HIT, HIT);
      if (!tight && u > .25) pen.chip(g, '90°', C0[0] + cos((a1 + a2) / 2) * (small ? 42 : 72), C0[1] + sin((a1 + a2) / 2) * (small ? 42 : 72), small ? 13 : fs + 2, {c: ANG});
    }
    return {C0, q, t};
  };
  const cue = (g, m, G, x, y) => { const {small, A} = m, z = small ? .5 : 1, c = g.createLinearGradient(A.x0 - 30, 0, A.x0 + 40, 0); c.addColorStop(0, 'rgba(201,141,79,0)'); c.addColorStop(1, '#c98d4f'); g.save(); g.beginPath(); g.rect(A.x0 - 40, 0, 4000, 4000); g.clip(); pen.line(g, [[x - 400 * z, y], [x - 60 * z, y]], small ? '#c98d4f' : c, 8.5 * z); pen.line(g, [[x - 60 * z, y], [x - 34 * z, y]], '#f5ecd8', 7 * z); pen.line(g, [[x - 34 * z, y], [x - 29 * z, y]], '#4d86c4', 7 * z); g.restore(); };

  const pool = {
    k: '당구공', nick: '빗맞은 당구공', s: {k: .6, v: 5}, b: {k: .6, v: 5}, act: 'k', cols: '1.05fr 1.05fr 1.15fr',
    n: {
      k: {i: 1, at: [0, 0], n: '빗맞은 정도', u: '× 지름', d: 1, fmt: x => trim(x), min: 0, max: .9, step: .1, c: MISS},
      v: {i: 1, at: [0, 1], n: '친 공의 처음 속력', u: 'm/s', min: 2, max: 10, step: 1, x0: 0, c: V},
      p1: {at: [1, 0], n: '친 공에 남은 속력', u: 'm/s', d: 1, fmt: x => trim(x), c: HIT, f: s => Q(s).kept, e: s => `${tint(V, num(s.v) + ' m/s')} × ${tint(MISS, trim(s.k))}`},
      p2: {at: [1, 1], n: '맞은 공의 속력', u: 'm/s', d: 1, fmt: x => trim(x), c: TAR, t: TART, f: s => Q(s).given, e: s => `√(${num(s.v)}² − ${trim(Q(s).kept)}²)`},
      a: {at: [2, .5], n: '갈라지는 각', un: s => (s.k < .05 ? '' : '°'), c: ANG, f: () => 90, fmt: (x, s) => (s.k < .05 ? '친 공이 멈춤' : num(x)), tag: (s, b) => (s.k < .05 || (s.k === b.k && s.v === b.v) ? '' : '그대로'), lo: () => 0, hi: () => 180, e: s => (s.k < .05 ? '정면으로 맞았어요' : `${tint(HIT, trim(Q(s).kept))}² + ${tint(TART, trim(Q(s).given))}² = ${tint(V, num(s.v))}²`)},
    },
    l: [['k', 'p1', '빗맞을수록 많이 남아요'], ['v', 'p2', '나머지를 넘겨줘요'], ['k', 'p2'], ['v', 'p1'], ['p1', 'a', '제곱해서 더하면'], ['p2', 'a']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '비스듬히 부딪힌 두 공은<br>몇 도로 갈라질까요?', p: '멈춰 있던 주황 공을 흰 공으로 비스듬히 맞혔어요. 두 공은 질량과 크기가 같아요. 공의 회전과 마찰은 없다고 봐요.',
        s: {k: .6, v: 5}, show: [], fix: 1, ui: {ask: 1}, ask: ['언제나 90°', '세게 칠수록 넓게', '빗맞을수록 좁게'],
        a: {
          h: '언제나 직각으로<br>갈라져요', show: ['a'], ui: {run: 1}, p: ['맞아요. 아래 단추로 맞히는 모습을 바꿔 보세요. 가는 방향은 달라져도 둘 사이는 늘 90°예요.', '세게 치면 둘 다 빨라질 뿐이에요. 아래 단추로 바꿔 보세요. 둘 사이는 늘 90°예요.', '빗맞으면 두 공의 방향이 함께 돌아가요. 아래 단추로 바꿔 보세요. 둘 사이는 늘 90°예요.'],
          try: [['처음처럼', {k: .6, v: 5}], ['살짝 빗맞게', {k: .3, v: 5}], ['많이 빗맞게', {k: .9, v: 5}], ['2배 세게', {k: .6, v: 10}]],
        },
        go: '왜 늘 직각일까요?',
      },
      {
        k: '정면', h: '정면으로 맞으면<br>속도를 통째로 넘겨줘요', p: '반씩 나눠 2.5 m/s로 함께 가면 운동량은 맞지만 에너지가 절반이나 모자라요. 튕기며 에너지가 줄지 않는 충돌에서는 <b>친 공이 멈추고 맞은 공이 5 m/s</b>를 다 가져가야 둘 다 맞아요.',
        s: {k: 0, v: 5}, b: {k: 0, v: 5}, show: ['p1', 'p2'], lit: ['k', 'v', 'p1', 'p2'], fix: 1, ui: {head: 1},
      },
      {
        k: '맞는 순간', h: '힘은 두 중심을<br>잇는 선으로만 작용해요', p: '매끈한 공은 닿은 면에 수직으로만 밀 수 있어요. 그 선은 언제나 두 중심을 지나요. 두 중심이 옆으로 지름의 0.6배 어긋나면 선은 약 37° 기울어요.',
        s: {k: .6, v: 5}, show: [], lit: ['k'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '나누기', h: '속도를 이 선과<br>수직인 쪽으로 나눠요', p: '5 m/s를 선 방향 4 m/s와 수직 방향 3 m/s로 나눌 수 있어요. 선 방향만 보면 정면충돌이고, 수직 방향으로는 미는 힘이 전혀 없어요.',
        s: {k: .6, v: 5}, show: ['p1'], lit: ['k', 'v', 'p1'], fix: 1, ui: {zoom: 2},
      },
      {
        k: '합치기', h: '하나는 넘겨주고 하나는 남기니<br>둘 사이가 직각이에요', p: '선 방향 4 m/s는 정면충돌처럼 통째로 넘겨줘요. 수직 방향 3 m/s는 건드린 힘이 없어서 흰 공에 그대로 남아요. 처음부터 직각으로 나눈 두 몫이에요.',
        s: {k: .6, v: 5}, fix: 1, ui: {run: 1},
      },
      {
        k: '삼각형', h: '운동량과 에너지가<br>같은 직각삼각형을 그려요', p: '두 속도를 화살표로 이으면 처음 속도가 돼요(운동량). 변마다 그린 정사각형은 속력의 제곱이라 16 + 9 = 25가 돼요(에너지). 둘을 모두 지키는 삼각형은 직각삼각형뿐이에요.',
        s: {k: .6, v: 5}, show: ['p1', 'p2', 'a'], lit: ['p1', 'p2', 'a'], fix: 1, ui: {tri: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.k < .05 ? '정면으로 맞으면<br>흰 공은 그 자리에 멈춰요' : `${trim(Q(s).kept)} m/s와 ${trim(Q(s).given)} m/s로,<br>사이는 늘 90°예요`), p: '흰 공을 위아래로 끌어 빗맞은 정도를 바꿔 보세요. 많이 빗맞을수록 흰 공이 속력을 많이 간직해요. <b>v² = v₁² + v₂²</b>',
        s: {k: .8, v: 5}, b: {k: .6, v: 5}, ui: {run: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '맞은 공의 속력은<br>얼마일까요?', p: '4 m/s로 친 공에 맞은 주황 공이, 흰 공이 달려온 방향과 30°를 이루며 나갔어요. 두 공의 질량은 같아요. cos 30°는 약 0.87이에요.',
            s: {k: .5, v: 4}, b: {k: .5, v: 4}, show: [], lit: ['v'], fix: 1, ui: {quiz: 1}, after: {quiz: 0, run: 1}, then: m => { m.t = 0; m.lit = null; }, ask: ['2 m/s', '약 3.5 m/s', '4 m/s'], ok: 1,
            yes: '맞았어요. 약 3.5 m/s예요', yp: '두 중심을 잇는 선이 30° 기울어 있었어요. 선 방향의 몫 4 × cos 30° = 약 3.5 m/s를 통째로 받아요. 흰 공에는 4 × sin 30° = 2 m/s가 남아요.',
            why: ['4 × sin 30°예요. 선에 수직인 몫이라 흰 공에 남는 속력이에요.', '', '정면으로 맞았을 때만 다 받아요. 비스듬히 맞으면 선 방향의 몫만 받아요.'],
          },
          {
            h: '주황 공을 모서리 구멍에<br>넣어 보세요', p: '구멍은 흰 공이 나아가는 방향에서 30° 위에 있어요. 흰 공을 위아래로 옮겨 빗맞은 정도를 정하고 치세요. 주황 공은 두 중심을 잇는 선을 따라 나가요.',
            s: {k: .2, v: 5}, b: {k: .2, v: 5}, show: [], fix: ['v'], ui: {hole: 1, k: 1, wait: 1}, btn: '치기', throw: m => { m.ui.once = 1; m.ui.run = 1; return 3.1; }, after: {run: 1, wait: 0, k: 0},
            ok: m => abs(m.s.k - .5) < .01, yes: '맞았어요. 0.5만큼이에요', yp: '주황 공이 30°로 나가려면 두 중심을 잇는 선이 30° 기울어야 해요. sin 30° = 0.5이니 지름의 절반만큼 어긋나게 맞히면 돼요.',
            no: ({s}) => `주황 공이 ${D1(M.theta(s.k))}°로 나갔어요. ${s.k < .5 ? '더 빗맞게' : '덜 빗맞게'} 쳐 보세요.`,
          },
          {
            h: '속력을 더하면 3 + 4 = 7.<br>운동량이 늘어난 걸까요?', p: '5 m/s로 친 공이 빗맞아 두 공이 3 m/s와 4 m/s로 갈라졌어요. 두 공의 질량은 같아요.',
            s: {k: .6, v: 5}, show: ['p1', 'p2'], lit: ['p1', 'p2'], fix: 1, ui: {sum: 1}, after: {sum: 2}, then: m => { m.t = 0; }, ask: ['7로 늘어났다', '방향까지 더하면 5', '에너지가 생겼다'], ok: 1,
            yes: '맞았어요. 그대로 5예요', yp: '운동량은 방향이 있어서 화살표로 이어 더해요. 직각으로 이은 3과 4의 끝에서 끝까지는 √(3² + 4²) = 5예요. 숫자만 더한 7은 아무 뜻이 없어요.',
            why: ['두 공은 서로 다른 방향으로 가요. 동쪽으로 3 걸음, 북쪽으로 4 걸음 가면 7 걸음 떨어진 곳일까요?', '', '에너지는 속력의 제곱으로 세요. 3² + 4²을 5²과 견줘 보세요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = room(m), t = M.theta(m.s.k), y = G.T[1] + 2 * G.r * sin(t), x = max(G.x0 + G.r + (m.small ? 6 : 14), G.T[0] - (m.small ? 118 : 224));
      return [{id: 'k', x, y, r: 34}];
    },
    pull(m, id, x, y) { const G = room(m); m.set({k: clamp(round((y - G.T[1]) / (2 * G.r) * 10) / 10, 0, .9)}, 'k'); m.t = 0; },
    drop(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {ui, s, small, fs} = m;
      if (ui.tri || ui.sum) return triangle(g, w, h, m);
      if (ui.zoom) return zoom(g, w, h, m);
      const G = room(m), {T, r} = G;
      cloth(g, w, h, m, G);
      if (ui.hole) { const P = [T[0] + cos(PI / 6) * G.L, T[1] - G.L / 2], z = small ? 52 : 100; pen.line(g, [T, P], 'rgba(255,255,255,.85)', small ? 1.6 : 2.4, [6, 6]); pen.line(g, [T, [T[0] + z * 1.7, T[1]]], 'rgba(255,255,255,.85)', small ? 1.6 : 2.4, [6, 6]); arc(g, ...T, z, -PI / 6, 0, '#fff', small ? 2 : 3); pen.chip(g, '30°', T[0] + cos(PI / 12) * z * 1.32, T[1] - sin(PI / 12) * z * 1.32, fs, {c: TART}); }
      if (ui.ask || ui.quiz || ui.wait === 1) {
        const t = M.theta(s.k), y = T[1] + 2 * r * sin(t), x = ui.k ? pool.knobs(m)[0].x : T[0] - (small ? 96 : 190), C0 = [T[0] - 2 * r * cos(t), y];
        cue(g, m, G, x - r, y);
        pen.line(g, [[x + r, y], [C0[0], y]], 'rgba(255,255,255,.9)', small ? 1.6 : 2.4, [6, 6]); arc(g, ...C0, r, 0, 7, 'rgba(255,255,255,.95)', small ? 1.4 : 2.2, [4, 4]);
        if (!ui.quiz && !ui.k) {
          for (const [a, b] of [[-.75, 1], [.6, 0]]) pen.line(g, [[T[0] + cos(a) * r * 1.5, T[1] + sin(a) * r * 1.5], [T[0] + cos(a) * (small ? 92 : 180), T[1] + sin(a) * (small ? 92 : 180)]], b ? 'rgba(179,79,5,.8)' : 'rgba(35,96,196,.8)', small ? 1.8 : 3, [3, 6]);
          pen.chip(g, '몇 도?', T[0] + (small ? 74 : 132), T[1] - (small ? 4 : 8), fs + (small ? 0 : 2), {c: ANG, W: w});
        }
        if (ui.quiz) { const z = small ? 60 : 118; pen.line(g, [T, [T[0] + z * 1.6, T[1]]], 'rgba(255,255,255,.85)', small ? 1.6 : 2.4, [6, 6]); arc(g, ...T, z, -PI / 6, 0, '#fff', small ? 2 : 3); pen.chip(g, '30°', T[0] + cos(PI / 12) * z * 1.32, T[1] - sin(PI / 12) * z * 1.32, fs, {c: TART}); shot(g, ...T, T[0] + cos(PI / 6) * 3.46 * G.a * 1.35, T[1] - 3.46 * G.a * 1.35 / 2, TAR, small ? 4.5 : 8); pen.chip(g, '? m/s', T[0] + (small ? 34 : 64), T[1] - (small ? 48 : 96), fs, {c: TART}); }
        ball(g, ...T, r, ORA); ball(g, x, y, r);
        if (!ui.k) { shot(g, x, y, x + s.v * G.a, y, V, small ? 4.5 : 8); pen.chip(g, `${num(s.v)} m/s`, x + s.v * G.a / 2, y + r + (small ? 14 : 22), fs, {c: V}); }
        else if (abs(s.k) > .01) { const X = x + (small ? 34 : 66); pen.line(g, [[X - 14, T[1]], [T[0], T[1]]], 'rgba(31,127,76,.7)', 1.5, [3, 4]); pen.span(g, X, T[1], X, y, MISS, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `${trim(s.k)} × 지름`, X + (small ? 6 : 10), T[1] - (small ? 12 : 16), fs, {al: 'left', c: MISS}); }
      } else {
        play(g, m, G, s, {});
        if (ui.head) { if (!small) pen.chip(g, '느린 화면', G.x0 + 26, G.y0 + 26, 14, {al: 'left', c: C.soft}); } else pen.chip(g, '느린 화면', G.x1 - (small ? 12 : 24), G.y1 - (small ? 14 : 24), small ? 13 : 14, {al: 'right', c: C.soft});
      }
      if (ui.head) ledger(g, m, G);
      for (const k of pool.knobs(m)) if (ui.wait === 1 || !still || m.hold) { if (ui.wait !== 1) { g.save(); g.globalAlpha = .9; } pen.knob(g, k.x, k.y, MISS, 'y', m.hot || m.hold, small ? 10 : 13); if (ui.wait !== 1) g.restore(); }
    },
  };
  /* 정면: 두 가지 나누기를 운동량과 에너지로 견준다 */
  const ledger = (g, m, G) => {
    const {small, fs, t} = m, x = G.x0 + (small ? 6 : 26), y = G.y0 + G.H * (small ? .47 : .44), W = G.W - (small ? 12 : 52), H = G.y1 - y - (small ? 6 : 24), px = small ? 13 : fs, rh = H / 3.05, X = [x + (small ? 8 : 24), x + W * (small ? .36 : .4), x + W * (small ? .64 : .68)];
    card(g, x, y, W, H, small ? 8 : 12);
    const y0 = y + rh * .52;
    pen.text(g, small ? '맞은 뒤' : '맞은 뒤의 두 속도', X[0], y0, px, {al: 'left', halo: 0, c: GREY}); pen.text(g, small ? '운동량' : '운동량(그냥 더하기)', X[1], y0, px, {al: 'left', halo: 0, c: ANG, w: 600}); pen.text(g, small ? '에너지(제곱)' : '에너지(제곱해서 더하기)', X[2], y0, px, {al: 'left', halo: 0, c: '#1f6f63', w: 600});
    [['2.5와 2.5', '2.5 + 2.5 = 5', small ? '2 × 6.25 = 12.5' : '6.25 + 6.25 = 12.5', 1, 0], ['0과 5', '0 + 5 = 5', '0 + 25 = 25', 1, 1]].forEach(([a, b, c, p, q], i) => {
      const Y = y0 + rh * (i + .95), on = still || t > 1.2 + i * 1.4;
      if (i) { pen.box(g, x + (small ? 4 : 12), Y - rh * .43, W - (small ? 8 : 24), rh * .86, 7, 'rgba(31,127,76,.12)'); }
      pen.line(g, [[x + 10, Y - rh * .47], [x + W - 10, Y - rh * .47]], C.line, 1.2);
      pen.text(g, `${a}${small ? '' : ' m/s'}`, X[0], Y, px, {al: 'left', halo: 0, w: 600});
      if (!on) return;
      pen.text(g, b, X[1], Y, px, {al: 'left', halo: 0}); pen.text(g, c, X[2], Y, px, {al: 'left', halo: 0, c: q ? C.ink : C.red, w: q ? 500 : 600});
      const v = (u, k) => { const z = small ? 4 : 8; if (k) pen.line(g, [[u - z, Y], [u - z * .25, Y + z * .75], [u + z, Y - z * .8]], C.green, small ? 2.2 : 3.6); else { pen.line(g, [[u - z * .7, Y - z * .7], [u + z * .7, Y + z * .7]], C.red, small ? 2.2 : 3.6); pen.line(g, [[u + z * .7, Y - z * .7], [u - z * .7, Y + z * .7]], C.red, small ? 2.2 : 3.6); } };
      if (!small) { v(X[1] + 128, p); v(X[2] + 172, q); }
    });
    if (!small) pen.text(g, '처음: 운동량 5, 에너지 25 (질량이 같아 속력만 적었어요)', x + W - 20, y - 14, 15, {al: 'right', c: '#1f4a30', halo: 4, w: 500});
  };
  /* 크게 본 맞는 순간. zoom 1: 힘의 선, 2: 속도 나누기 */
  const zoom = (g, w, h, m) => {
    const {A, small, fs, ui, t} = m, G = room(m), R = ui.zoom === 2 ? (small ? 38 : min(80, G.H * .2)) : small ? 45 : min(88, G.H * .235), th = M.theta(.6), C0 = [G.x0 + G.W * (small ? .36 : .37), G.y0 + G.H * (ui.zoom === 2 ? .57 : .6)], T = [C0[0] + 2 * R * cos(th), C0[1] - 2 * R * sin(th)], aw = small ? 5 : 9;
    cloth(g, w, h, m, G);
    g.save(); g.beginPath(); g.rect(G.x0, G.y0, G.W, G.H); g.clip();
    const e = ui.zoom === 2 || still ? 1 : ease(t / 1.1), c = [mix(C0[0] - R * 2.2, C0[0], e), C0[1]], on = e > .99, L = small ? 300 : 560;
    ball(g, ...T, R, ORA); ball(g, ...c, R);
    if (on) pen.line(g, [[C0[0] - cos(th) * L, C0[1] + sin(th) * L], [C0[0] + cos(th) * L, C0[1] - sin(th) * L]], 'rgba(35,48,59,.6)', small ? 1.6 : 2.4, [8, 6]);
    pen.dot(g, ...c, small ? 3 : 5, V); pen.dot(g, ...T, small ? 3 : 5, V);
    if (ui.zoom === 1) {
      const y2 = C0[1], X = T[0] + R * (small ? 1.3 : 1.45);
      pen.line(g, [c, [X + 10, y2]], 'rgba(31,127,76,.85)', small ? 1.6 : 2.2, [5, 5]); pen.line(g, [T, [X + 10, T[1]]], 'rgba(31,127,76,.85)', small ? 1.6 : 2.2, [5, 5]);
      pen.span(g, X, y2, X, T[1], MISS, small ? 2.6 : 4, small ? 4 : 7); pen.chip(g, '0.6 × 지름', X + (small ? 6 : 14), (y2 + T[1]) / 2, fs, {al: 'left', c: MISS, W: w});
      if (on) {
        const f = still ? 1 : .5 - .5 * cos(clamp((t - 1.1) / .8, 0, 1) * PI), l = R * 1.05 * f, P = [(C0[0] + T[0]) / 2, (C0[1] + T[1]) / 2];
        shot(g, T[0] + cos(th) * R * .1, T[1] - sin(th) * R * .1, T[0] + cos(th) * (R * .1 + l), T[1] - sin(th) * (R * .1 + l), PUSH, aw); shot(g, C0[0] - cos(th) * R * .1, C0[1] + sin(th) * R * .1, C0[0] - cos(th) * (R * .1 + l), C0[1] + sin(th) * (R * .1 + l), PUSH, aw);
        pen.dot(g, ...P, small ? 4 : 7, '#fff6c9');
        arc(g, ...C0, R * .62, -th, 0, ANG, small ? 2.2 : 3.4); pen.chip(g, '약 37°', C0[0] + R * (small ? 1.12 : .98), C0[1] - R * (small ? .16 : .24), small ? 13 : 15, {c: ANG});
        if (f > .8) { pen.chip(g, '주황 공이 받는 힘', T[0] + cos(th) * R * 1.1 + (small ? 26 : 6), T[1] - sin(th) * R * 1.2 - (small ? 8 : 16), fs, {c: PUSH, W: w, al: small ? '' : 'left'}); pen.chip(g, '흰 공이 받는 힘', C0[0] - cos(th) * R * 1.1 - (small ? 8 : 0), C0[1] + sin(th) * R * 1.2 + (small ? 14 : 24), fs, {c: PUSH, W: w}); }
      } else shot(g, ...c, c[0] + R * 1.1, c[1], V, aw);
    } else {
      const u = (small ? 24 : 52), q = still ? 1 : ease((t - .5) / 1.3), a = [cos(th), -sin(th)], b = [sin(th), cos(th)], E = [C0[0] + 5 * u, C0[1]];
      const P = [C0[0] + a[0] * 4 * u, C0[1] + a[1] * 4 * u], S = [C0[0] + b[0] * 3 * u, C0[1] + b[1] * 3 * u];
      pen.line(g, [E, [mix(E[0], P[0], q), mix(E[1], P[1], q)]], 'rgba(35,48,59,.65)', small ? 1.6 : 2.2, [5, 5]); pen.line(g, [E, [mix(E[0], S[0], q), mix(E[1], S[1], q)]], 'rgba(35,48,59,.65)', small ? 1.6 : 2.2, [5, 5]);
      shot(g, ...C0, ...E, V, aw); pen.chip(g, '5 m/s', E[0] + (small ? 6 : 12), E[1], fs, {al: 'left', c: V, W: w});
      if (q > .3) { const k = clamp((q - .3) / .7, 0, 1); shot(g, ...C0, mix(C0[0], P[0], k), mix(C0[1], P[1], k), TAR, aw); shot(g, ...C0, mix(C0[0], S[0], k), mix(C0[1], S[1], k), HIT, aw); square(g, ...C0, PI / 2 - th, -th, small ? 11 : 20, ANG, small ? 2 : 3); }
      if (q > .95) { pen.chip(g, small ? '선 방향 4' : '선 방향 4 m/s', P[0] + (small ? 4 : 10), P[1] - (small ? 13 : 22), fs, {al: small ? 'center' : 'left', c: TART, W: w}); pen.chip(g, small ? '수직 방향 3' : '수직 방향 3 m/s', S[0] + (small ? 10 : 16), S[1] + (small ? 2 : 6), fs, {al: 'left', c: HIT, W: w}); }
    }
    g.restore();
  };
  /* 3 · 4 · 5 삼각형. sum 이면 문제: 화살표만 */
  const triangle = (g, w, h, m) => {
    const {A, small, fs, ui, t} = m, W = w - A.x0, H = h - A.y0, th = M.theta(.6), only = !!ui.sum, u = only ? min(W * .1, H * .15) : min((H - (small ? 8 : 26)) / 10.75, W / 11), aw = small ? 5 : 9;
    pen.fade(g, 0, 0, w, h, '#eef4fa', '#fbfcfe');
    const st = small ? 13 : 26; for (let x = A.x0 % st; x < w; x += st) pen.line(g, [[x, 0], [x, h]], 'rgba(120,150,190,.13)', 1); for (let y = 0; y < h; y += st) pen.line(g, [[A.x0, y], [w, y]], 'rgba(120,150,190,.13)', 1);
    veil(g, m, h, '252,253,254');
    const x0 = A.x0 + (only ? W * .5 - (small ? 3.7 : 3.4) * u : small ? W * .5 - 2.6 * u : W * .4 - 2.5 * u), y0 = A.y0 + (only ? H * .62 : (small ? 3 : 14) + 5.6 * u), S = [x0, y0], P = [x0 + 4 * u * cos(th), y0 - 4 * u * sin(th)], E = [x0 + 5 * u, y0];
    if (!only) {
      const k = still ? 99 : floor((m.t % 9 - .8) / .11), a = [cos(th), -sin(th)], n = [-sin(th), -cos(th)], b = [sin(th), cos(th)], n2 = [cos(th), -sin(th)];
      const cell = (o, e, f, i, j, c, al) => { const q = d => [o[0] + e[0] * (i + d[0]) * u + f[0] * (j + d[1]) * u, o[1] + e[1] * (i + d[0]) * u + f[1] * (j + d[1]) * u], p = .05; g.globalAlpha = al; pen.area(g, [q([p, p]), q([1 - p, p]), q([1 - p, 1 - p]), q([p, 1 - p])], c); g.globalAlpha = 1; };
      for (let i = 0; i < 16; i++) cell(S, a, n, i % 4, floor(i / 4), '#f3b078', i < k ? .45 : 1);
      for (let i = 0; i < 9; i++) cell(P, b, n2, i % 3, floor(i / 3), '#8fb4ea', 16 + i < k ? .45 : 1);
      for (let i = 0; i < 25; i++) cell(S, [1, 0], [0, 1], i % 5, floor(i / 5), i < k ? (i < 16 ? '#f3b078' : '#8fb4ea') : '#dfe5ea', 1);
      const px = small ? 15 : 24, mid = (o, e, f, z) => [o[0] + (e[0] + f[0]) * u * z, o[1] + (e[1] + f[1]) * u * z];
      pen.text(g, '16', ...mid(S, a, n, 2), px, {w: 700, c: TART}); pen.text(g, '9', ...mid(P, b, n2, 1.5), px, {w: 700, c: HIT}); pen.text(g, '25', S[0] + 2.5 * u, S[1] + 2.5 * u, px, {w: 700, c: V});
    }
    const on = ui.sum === 2, q = !only || still ? 1 : on ? ease((t - .3) / 1.2) : 0;
    if (only && q < 1) {
      /* 문제: 두 화살표를 나란히 늘어놓은 것(7)에서 이어 붙인 삼각형으로 */
      const y1 = y0 - 1.2 * u, a = -th * q, Px = [x0 + 4 * u * cos(a), mix(y1, y0, q) + 4 * u * sin(a)], b = (PI / 2 - th) * q;
      shot(g, x0, mix(y1, y0, q), ...Px, TAR, aw); shot(g, ...Px, Px[0] + 3 * u * cos(b), Px[1] + 3 * u * sin(b), HIT, aw); shot(g, x0, y0 + (1 - q) * u * .6, x0 + 5 * u, y0 + (1 - q) * u * .6, V, aw);
      pen.chip(g, '4', (x0 + Px[0]) / 2, (mix(y1, y0, q) + Px[1]) / 2 - (small ? 17 : 30), fs, {c: TART}); pen.chip(g, '3', Px[0] + 1.5 * u * cos(b), Px[1] + 1.5 * u * sin(b) - (small ? 17 : 30) * (1 - q), fs, {c: HIT}); pen.chip(g, '처음 5', x0 + 2.5 * u, y0 + (1 - q) * u * .6 + (small ? 17 : 30), fs, {c: V});
      if (!on) pen.chip(g, '7?', x0 + 7.4 * u, y1, fs + 2, {c: ANG, W: w});
      return;
    }
    shot(g, ...S, ...P, TAR, aw); shot(g, ...P, ...E, HIT, aw); shot(g, ...S, ...E, V, aw + 1);
    square(g, ...P, PI - th, PI / 2 - th, small ? 9 : 17, ANG, small ? 2 : 3);
    if (only) { pen.chip(g, '맞은 공 4', (S[0] + P[0]) / 2 - (small ? 16 : 34), (S[1] + P[1]) / 2 - (small ? 14 : 26), fs, {c: TART}); pen.chip(g, '친 공 3', (E[0] + P[0]) / 2 + (small ? 28 : 54), (E[1] + P[1]) / 2 - (small ? 4 : 8), fs, {c: HIT, W: w}); pen.chip(g, '처음 5', (S[0] + E[0]) / 2, S[1] + (small ? 17 : 30), fs, {c: V}); return; }
    if (small) { pen.chip(g, '4² + 3² = 5²', w - 6, h - 16, fs, {al: 'right', c: ANG}); return; }
    const X = E[0] + 3.1 * u, Y = A.y0 + H * .62;
    pen.text(g, '화살표를 이으면', X, Y, 17, {al: 'left', w: 600}); pen.text(g, '운동량이 그대로', X, Y + 26, 17, {al: 'left', w: 600, c: V});
    pen.text(g, '넓이를 더하면', X, Y + 72, 17, {al: 'left', w: 600}); pen.text(g, '에너지가 그대로', X, Y + 98, 17, {al: 'left', w: 600, c: V});
  };

  /* ══ 2. 질량이 다른 퍽: 맞는 퍽 2 kg, 달려오는 속력 6 m/s ══ */
  const q2 = s => M.gen(s.m, s.k);
  const desk = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 14), y0 = A.y0 + (small ? -2 : 8), x1 = w - (small ? 5 : 20), y1 = h - (small ? 5 : 16);
    return {x0, y0, x1, y1, W: x1 - x0, H: y1 - y0, r: small ? 13 : 24, U: small ? 15 : 29, a: small ? 7.5 : 15};
  };
  const back = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#eaf0f8', '#f8fafd'); veil(g, m, h, '251,252,254'); };
  /* 공기를 뿜는 구멍이 난 책상. ox 만큼 옆으로 흐른다(카메라가 움직일 때) */
  const table = (g, x, y, w, h, small, ox = 0) => {
    g.save(); g.shadowColor = 'rgba(40,60,90,.28)'; g.shadowBlur = 14; g.shadowOffsetY = 4; pen.box(g, x, y, w, h, small ? 9 : 14, '#8fa3ba'); g.restore();
    const e = small ? 4 : 8, d = small ? 15 : 28;
    pen.box(g, x + e, y + e, w - 2 * e, h - 2 * e, small ? 6 : 9, '#f1f6fb');
    g.save(); g.beginPath(); g.roundRect(x + e, y + e, w - 2 * e, h - 2 * e, small ? 6 : 9); g.clip();
    const s = ((-ox % d) + d) % d;
    for (let X = x + e + s - d; X < x + w; X += d) for (let Y = y + e + d * .5; Y < y + h; Y += d) pen.dot(g, X, Y, small ? 1 : 1.8, '#c3d1df');
    g.restore();
  };
  /* 퍽: 질량만큼 고리(추)를 얹는다 */
  const puck = (g, x, y, r, kg, c, d, a = 1) => {
    g.save(); g.globalAlpha = a;
    oval(g, x + r * .1, y + r * .16, r * 1.04, r * 1.04, 'rgba(40,60,90,.24)');
    pen.dot(g, x, y, r, d); pen.dot(g, x, y, r * .9, c);
    const n = max(1, round(kg));
    for (let i = 0; i < n; i++) arc(g, x, y, r * (.84 - i * .095), 0, 7, 'rgba(255,255,255,.75)', max(.8, r * .035));
    pen.dot(g, x, y, r * .3, d); pen.dot(g, x - r * .07, y - r * .08, r * .15, 'rgba(255,255,255,.7)');
    g.restore();
  };
  const P1 = ['#4b83dc', '#2a55a0'], P2 = ['#f08f3a', '#b85a0c'];
  /* 퍽 둘의 자리. O 는 닿는 순간 친 퍽의 자리 */
  const place = (q, O, r, U, t) => {
    const T = [O[0] + 2 * r * cos(q.t), O[1] - 2 * r * sin(q.t)];
    return t < 0 ? [[O[0] + M.V0 * U * t, O[1]], T] : [[O[0] + q.p1[0] * U * t, O[1] - q.p1[1] * U * t], [T[0] + q.p2[0] * U * t, T[1] - q.p2[1] * U * t]];
  };
  const mid = (a, b, m1) => [(a[0] * m1 + b[0] * M.TARGET) / (m1 + M.TARGET), (a[1] * m1 + b[1] * M.TARGET) / (m1 + M.TARGET)];
  const lab = (g, m, G, s, o = {}) => {
    const {small, fs, w} = m, q = M.gen(s.m, s.k), {r, U} = G, O = [G.x0 + G.W * (small ? .36 : .34), G.y0 + G.H * (s.m < 2 && !o.dial ? .5 : .54)], lead = 1.15;
    const lim = (p, v) => { const e = [9]; const f = (d, k) => e.push(min((d - 14) / k / U - G.a / U, (d - r - 12) / k / U)); if (v[0] > .01) f(G.x1 - p[0], v[0]); if (v[0] < -.01) f(p[0] - G.x0, -v[0]); if (v[1] < -.01) f(G.y1 - p[1], -v[1]); if (v[1] > .01) f(p[1] - G.y0, v[1]); return min(...e); };
    const T = place(q, O, r, U, 0)[1], end = min(2.6, max(.25, min(lim(O, q.p1), lim(T, q.p2)))), all = lead + end + 1.5, t = still ? end : o.wait ? -lead * .8 : m.t % all - lead, u = min(t, end), [a, b] = place(q, O, r, U, u), aw = small ? 4.5 : 8;
    for (let e = -lead; e < min(u, 0) - .02; e += .17) puck(g, ...place(q, O, r, U, e)[0], r, s.m, ...P1, .2);
    if (u > 0) {
      const A1 = q.a1, A2 = -q.a2, l1 = max(r * 2.4, hypot(...q.p1) * U * u), l2 = 2 * r + hypot(...q.p2) * U * u, z = small ? 24 : 44;
      pen.line(g, [O, [O[0] + cos(A2) * l2, O[1] + sin(A2) * l2]], 'rgba(179,79,5,.6)', small ? 1.6 : 2.4, [7, 6]); pen.line(g, [O, [O[0] + cos(A1) * l1, O[1] + sin(A1) * l1]], 'rgba(35,96,196,.6)', small ? 1.6 : 2.4, [7, 6]);
      puck(g, ...O, r, s.m, ...P1, .22); arc(g, ...O, z, A2, A1, ANG, small ? 2.6 : 4);
      const c = (A1 + A2) / 2; if (u > .3) pen.chip(g, `${abs(q.ang * DEG - round(q.ang * DEG)) < .05 ? '' : '약 '}${D1(q.ang)}°`, O[0] + cos(c) * (z + (small ? 30 : 48)), O[1] + sin(c) * (z + (small ? 20 : 34)), small ? 13 : fs + 2, {c: ANG, W: w});
    }
    puck(g, ...b, r, M.TARGET, ...P2); puck(g, ...a, r, s.m, ...P1);
    if (u <= 0) { shot(g, ...a, a[0] + M.V0 * G.a, a[1], HIT, aw); pen.chip(g, `${num(s.m)} kg, 6 m/s`, a[0] + (small ? 8 : 12), a[1] - r - (small ? 13 : 22), fs, {c: HIT, W: w}); pen.chip(g, '2 kg, 멈춤', b[0] + (small ? 10 : 0), b[1] - r - (small ? 13 : 22), fs, {c: TART, W: w}); } else {
      shot(g, ...a, a[0] + q.p1[0] * G.a, a[1] - q.p1[1] * G.a, HIT, aw); shot(g, ...b, b[0] + q.p2[0] * G.a, b[1] - q.p2[1] * G.a, TAR, aw);
      if (!o.dial || !small) { const h1 = [a[0] - (small ? 41 : 58), clamp(a[1] + (small ? 4 : 8), G.y0 + 16, G.y1 - 18)]; pen.chip(g, `${trim(q.v1)} m/s`, ...h1, fs, {c: HIT, W: w}); pen.chip(g, `${trim(q.v2)} m/s`, b[0] - r * .5, max(b[1] - r - (small ? 11 : 16), G.y0 + (small ? 16 : 26)), fs, {al: 'right', c: TART, W: w}); }
    }
    return {q, O, u};
  };
  /* 속도 눈금판: O 에서 질량중심의 속도 V, 그 끝을 가운데로 두 원 */
  const dial = (g, x, y, u, s, o = {}) => {
    const q = M.gen(s.m, s.k), Q0 = [x + q.V * u, y], a = o.turn == null ? q.chi : o.turn, w = o.w || 6, e1 = [Q0[0] + q.u * cos(a) * u, y + q.u * sin(a) * u], e2 = [Q0[0] - q.V * cos(a) * u, y - q.V * sin(a) * u];
    arc(g, ...Q0, q.V * u, 0, 7, 'rgba(217,100,12,.75)', max(1.4, w * .34), [5, 4]); if (abs(q.u - q.V) > .05) arc(g, ...Q0, q.u * u, 0, 7, 'rgba(35,96,196,.75)', max(1.4, w * .34), [5, 4]);
    if (o.V !== 0) shot(g, x, y, ...Q0, CM, w);
    if (o.u) { shot(g, ...Q0, ...e1, HIT, w); shot(g, ...Q0, ...e2, TAR, w); }
    if (o.sum) {
      const k = o.sum; if (!o.u) { pen.line(g, [Q0, e1], 'rgba(35,96,196,.5)', w * .5); pen.line(g, [Q0, e2], 'rgba(217,100,12,.5)', w * .5); }
      shot(g, x, y, mix(x, e1[0], k), mix(y, e1[1], k), '#1c4b9b', w + 1.5); shot(g, x, y, mix(x, e2[0], k), mix(y, e2[1], k), '#a84a05', w + 1.5);
      if (k > .98) { arc(g, x, y, o.r || u * 1.1, -q.a2, q.a1, ANG, max(2, w * .5)); }
    }
    pen.dot(g, x, y, w * .6, V); mark(g, ...Q0, w * 1.05);
    return {Q0, e1, e2, q};
  };
  const other = {
    k: '다른 질량', nick: '질량이 다르면', s: {m: 4, k: .5}, b: {m: 2, k: .5}, act: 'm', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      m: {i: 1, at: [0, 0], n: '달려온 퍽의 질량', u: 'kg', min: 1, max: 6, step: 1, x0: 1, c: HIT},
      k: {i: 1, at: [0, 1], n: '빗맞은 정도', u: '× 지름', d: 1, min: .1, max: .9, step: .1, x0: .1, c: MISS},
      V: {at: [1, 0], n: '질량중심의 속력', u: 'm/s', d: 1, fmt: x => trim(x), c: CM, f: s => q2(s).V, lo: () => 0, hi: () => 6, e: s => `${tint(HIT, num(s.m))} × 6 ÷ (${tint(HIT, num(s.m))} + 2)`},
      x: {at: [1, 1], n: '방향이 돌아간 각', u: '°', c: '#1f6f8f', f: s => q2(s).chi * DEG, lo: () => 0, hi: () => 180, e: s => `180° − 2 × ${tint(TART, D1(q2(s).a2) + '°')}`},
      a: {at: [2, .5], n: '갈라지는 각', u: '°', c: ANG, f: s => q2(s).ang * DEG, lo: () => 0, hi: () => 180, e: s => `친 퍽 ${tint(HIT, D1(q2(s).a1) + '°')} + 맞은 퍽 ${tint(TART, D1(q2(s).a2) + '°')}`, under: (g, x, y, w) => pen.line(g, [[7, y(90)], [w - 8, y(90)]], '#c3ccd4', 1.4, [4, 4])},
    },
    l: [['m', 'V', '무거울수록 빨라요'], ['k', 'x', '많이 빗맞으면 덜 돌아요'], ['V', 'a', '속도를 다시 더하면'], ['x', 'a']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '더 무거운 퍽이 부딪히면<br>몇 도로 갈라질까요?', p: '공기를 뿜어 마찰이 거의 없는 책상이에요. 4 kg 퍽이 멈춰 있던 2 kg 퍽에 지름의 절반만큼 빗맞아요. 질량이 같으면 90°로 갈라졌지요.',
        s: {m: 4, k: .5}, show: [], fix: 1, ui: {ask: 1}, ask: ['90°보다 좁게', '똑같이 90°', '90°보다 넓게'],
        a: {
          h: ({s}) => (s.m > 2 ? '무거운 퍽이 부딪히면<br>90°보다 좁아요' : s.m < 2 ? '가벼운 퍽이 부딪히면<br>90°보다 넓어요' : '질량이 같으면<br>다시 90°예요'), show: ['a'], ui: {run: 1}, p: ['맞아요. 무거운 퍽은 잘 꺾이지 않고 밀고 나가요. 가벼운 퍽이면 어떨지도 눌러 보세요.', '직각은 질량이 같을 때만이에요. 아래 단추로 질량을 바꿔 보세요.', '무거운 퍽은 잘 꺾이지 않고 밀고 나가서 좁아져요. 아래 단추로 질량을 바꿔 보세요.'],
          try: [['무거운 4 kg', {m: 4, k: .5}], ['같은 2 kg', {m: 2, k: .5}], ['가벼운 1 kg', {m: 1, k: .5}]],
        },
        go: '왜 달라질까요?',
      },
      {
        k: '따라가며', h: '질량중심을 따라가며 찍으면<br>마주 와서 정반대로 나가요', p: '왼쪽은 책상 옆에서, 오른쪽은 질량중심과 나란히 4 m/s로 달리며 찍은 같은 충돌이에요. 오른쪽에서는 질량중심이 멈춰 있고 두 퍽이 언제나 그 양쪽에 있어요.',
        s: {m: 4, k: .5}, show: ['V'], lit: ['m', 'V'], fix: 1, ui: {twin: 1},
      },
      {
        k: '방향만', h: '빠르기는 그대로이고<br>방향만 돌아가요', p: '질량중심에서 보면 두 운동량은 4 × 2와 2 × 4로 언제나 짝이 맞아요. 한쪽만 느려질 수 없으니 에너지를 지키려면 둘 다 빠르기가 그대로여야 해요. 그래서 원 위를 돌기만 해요.',
        s: {m: 4, k: .5}, show: ['V', 'x'], lit: ['k', 'V', 'x'], fix: 1, ui: {turn: 1},
      },
      {
        k: '다시 더하기', h: '질량중심의 속도를 더하면<br>책상에서 본 속도가 돼요', p: '두 화살표에 자주색 4 m/s를 똑같이 더해요. 정반대이던 두 방향이 앞쪽으로 쏠려서 60°가 됐어요. 무거울수록 자주색이 길어서 더 많이 쏠려요.',
        s: {m: 4, k: .5}, fix: 1, ui: {add: 1},
      },
      {
        k: '세 원', h: '질량이 같을 때만<br>출발점이 원 위에 놓여요', p: '2 kg이면 두 원이 겹치고, 두 화살표의 끝은 지름의 양 끝이 돼요. 원 위의 점에서 지름을 보면 언제나 직각이에요. 무거우면 출발점이 파란 원 밖에 있어 좁아지고, 가벼우면 안에 있어 넓어져요.',
        s: {m: 2, k: .5}, b: {m: 2, k: .5}, show: ['V', 'x', 'a'], lit: ['m', 'V', 'a'], fix: 1, ui: {three: 1},
      },
      {
        k: '달라붙기', h: '붙어 버리면<br>질량중심과 함께 가요', p: '1000 kg 차가 12 m/s로, 1500 kg 차가 6 m/s로 달려와 붙었어요. 두 운동량을 직각으로 이으면 15000 kg·m/s, 2500 kg으로 나누면 6 m/s예요. 에너지는 절반 넘게 찌그러지며 사라졌어요.',
        s: {m: 2, k: .5}, b: {m: 2, k: .5}, show: [], lit: [], fix: 1, ui: {cars: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.m)} kg 퍽이 부딪히면<br>${D1(q2(s).ang)}°로 갈라져요`, p: '질량은 파란 원의 크기를, 빗맞은 정도는 화살표가 돌아간 각을 바꿔요. 파란 원이 출발점을 품으면 90°보다 넓어져요. <b>V = m₁v ÷ (m₁ + m₂)</b>',
        s: {m: 1, k: .5}, b: {m: 4, k: .5}, ui: {run: 1, dial: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 차가 붙은 뒤의<br>속력은 얼마일까요?', p: '동쪽으로 10 m/s로 달리던 1200 kg 차와 북쪽으로 20 m/s로 달리던 800 kg 차가 교차로에서 부딪혀 붙었어요. 바닥의 마찰은 무시해요.',
            s: {m: 2, k: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {cars: 2}, after: {cars: 3}, then: m => { m.t = 0; }, ask: ['10 m/s', '14 m/s', '15 m/s'], ok: 0,
            yes: '맞았어요. 10 m/s예요', yp: '운동량은 동쪽 12000, 북쪽 16000이에요. 직각으로 이으면 √(12000² + 16000²) = 20000 kg·m/s이고, 2000 kg으로 나누면 10 m/s예요.',
            why: ['', '12000과 16000을 그냥 더해서 나눈 값이에요. 두 운동량은 방향이 직각이에요.', '두 속력의 평균이에요. 질량도 방향도 세지 않았어요.'],
          },
          {
            h: '사진 속 자국과<br>똑같이 만들어 보세요', p: '회색은 다른 충돌을 찍은 사진이에요. 달려온 퍽의 질량과 빗맞은 정도를 바꿔 두 길을 모두 겹쳐 보세요. 주황 길부터 맞추면 쉬워요.',
            s: {m: 1, k: .3}, b: {m: 1, k: .3}, show: [], ui: {photo: 1}, btn: '견주기', after: {run: 1, photo: 0},
            ok: m => m.s.m === 3 && abs(m.s.k - .6) < .01, yes: '맞았어요. 3 kg, 0.6이에요', yp: '주황 퍽은 두 중심을 잇는 선으로 나가니 방향은 빗맞은 정도만으로 정해져요. 그것을 먼저 맞춘 뒤 질량을 바꾸면 파란 길만 움직여요. 실제로 자국의 각으로 입자의 질량을 알아내요.',
            no: ({s}) => (abs(s.k - .6) > .01 ? '주황 길이 아직 어긋나요. 주황 길의 방향은 빗맞은 정도만으로 정해져요.' : `주황 길은 맞았어요. 파란 길이 ${s.m < 3 ? '너무 많이 꺾였어요. 무거우면 덜 꺾여요.' : '덜 꺾였어요. 가벼우면 더 꺾여요.'}`),
          },
          {
            h: '부딪힌 원자핵의 질량은<br>알파 입자의 몇 배일까요?', p: '안개상자를 지나는 알파 입자는 물방울 자국을 남겨요. 하나가 멈춰 있던 원자핵에 부딪혀 딱 직각으로 갈라졌어요.',
            s: {m: 2, k: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {fog: 1}, after: {fog: 2}, then: m => { m.t = 0; }, ask: ['약 4분의 1배', '똑같다', '약 4배'], ok: 1,
            yes: '맞았어요. 질량이 같아요', yp: '직각은 질량이 같다는 표시예요. 알파 입자는 헬륨 원자핵이고, 부딪힌 것도 헬륨 원자핵이었어요. 가벼운 수소 원자핵이면 90°보다 좁게, 무거운 질소 원자핵이면 더 넓게 갈라져요.',
            why: ['맞는 쪽이 가벼우면 달려온 쪽이 밀고 나가서 90°보다 좁아져요.', '', '맞는 쪽이 무거우면 달려온 쪽이 크게 튕겨서 90°보다 넓어져요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, fs, A} = m, G = desk(m), aw = small ? 4.5 : 8;
      if (ui.cars) return cars(g, w, h, m);
      back(g, w, h, m);
      if (ui.fog) return fog(g, w, h, m, G);
      if (ui.twin) return twin(g, w, h, m, G);
      if (ui.turn || ui.add) {
        table(g, G.x0, G.y0, G.W, G.H, small);
        const u = min(G.H / (small ? 9.4 : 9.2), G.W / 11.5), q = M.gen(4, .5), y = G.y0 + G.H / 2;
        if (ui.turn) {
          const x = G.x0 + G.W * .5 - 4 * u, t = still ? 9 : m.t % 6, k = ease((t - 1.6) / 1.6), a = q.chi * k, d = dial(g, x, y, u, {m: 4, k: .5}, {V: 0, u: 1, turn: a, w: aw});
          if (k > 0) { pen.line(g, [d.Q0, [d.Q0[0] + 2 * u, y]], 'rgba(35,96,196,.5)', 2, [4, 4]); pen.line(g, [d.Q0, [d.Q0[0] - 4 * u, y]], 'rgba(217,100,12,.5)', 2, [4, 4]); arc(g, ...d.Q0, u * 1.05, 0, a, '#1f6f8f', small ? 2 : 3); }
          puck(g, ...d.e1, small ? 7 : 13, 4, ...P1); puck(g, ...d.e2, small ? 7 : 13, 2, ...P2);
          pen.chip(g, small ? '4 kg, 2 m/s' : '4 kg 퍽 2 m/s', d.Q0[0] + 4.35 * u, y + (small ? 60 : 118), fs, {al: small ? 'center' : 'left', c: HIT, W: w}); pen.chip(g, small ? '2 kg, 4 m/s' : '2 kg 퍽 4 m/s', d.Q0[0] + 4.35 * u, y - (small ? 60 : 118), fs, {al: small ? 'center' : 'left', c: TART, W: w});
          pen.chip(g, k > .99 ? '120° 돌았어요' : k > 0 ? '맞은 뒤' : '맞기 전', d.Q0[0] - 4.35 * u, y - (small ? 60 : 118), fs, {al: small ? 'center' : 'right', c: '#1f6f8f', W: w});
        } else {
          const x = G.x0 + G.W * .5 - 4 * u, t = still ? 9 : m.t % 7.5, d = dial(g, x, y, u, {m: 4, k: .5}, {V: t > .6 ? 1 : 0, u: 1, sum: ease((t - 1.8) / 1.4), w: aw, r: u * 1.15});
          if (t > .8) pen.chip(g, small ? '4 m/s' : '질량중심 4 m/s', d.Q0[0] + (small ? 9 : 18), y + (small ? 2 : 0), small ? 13 : fs, {al: 'left', c: CM});
          if (t > 3.2) { pen.chip(g, '60°', x + 1.9 * u, y - (small ? 1 : 2) * 9, small ? 13 : fs + 1, {c: ANG}); pen.chip(g, `맞은 퍽 ${trim(d.q.v2)} m/s`, ...[d.e2[0] + (small ? 4 : 10), d.e2[1] - (small ? 6 : 12)], fs, {al: 'left', c: TART, W: w}); pen.chip(g, `친 퍽 ${trim(d.q.v1)} m/s`, d.e1[0] + (small ? 4 : 4), d.e1[1] + (small ? 14 : 24), fs, {al: 'left', c: HIT, W: w}); }
        }
        return;
      }
      if (ui.three) {
        table(g, G.x0, G.y0, G.W, G.H, small);
        const cw = G.W / 3, u = min(cw / (small ? 8.5 : 9), (G.H - (small ? 56 : 110)) / 8.1), y = G.y0 + (small ? 26 : 54) + 4 * u + (small ? 2 : 4);
        [[1, '1 kg', '120°', 2], [2, '2 kg', '90°', 0], [4, '4 kg', '60°', 0]].forEach(([k, t, a, off], i) => {
          const cx = G.x0 + cw * (i + .5), V1 = M.gen(k, .5).V, on = i === 1, x = cx - V1 * u;
          if (on) pen.box(g, G.x0 + cw + 4, G.y0 + (small ? 6 : 12), cw - 8, G.H - (small ? 12 : 24), 10, 'rgba(160,58,148,.08)');
          dial(g, x, y, u, {m: k, k: .5}, {u: 0, sum: 1, w: small ? 3 : 5.5, r: u * (k === 1 ? .9 : 1.2)});
          pen.text(g, `${t} → 2 kg`, cx, G.y0 + (small ? 17 : 34), small ? 13 : fs, {c: HIT, w: 600}); pen.chip(g, a, cx, G.y1 - (small ? 18 : 36), small ? 13.5 : 20, {c: ANG});
          if (i) pen.line(g, [[G.x0 + cw * i, G.y0 + 16], [G.x0 + cw * i, G.y1 - 16]], '#d5dfe8', 1.4);
        });
        return;
      }
      table(g, G.x0, G.y0, G.W, G.H, small);
      if (ui.photo) {
        const O = [G.x0 + G.W * .34, G.y0 + G.H * .54], ph = M.gen(3, .6), q = q2(s), L = small ? 120 : 250, ray = (a, c, wd, dash) => pen.line(g, [O, [O[0] + cos(a) * L, O[1] + sin(a) * L]], c, wd, dash);
        g.save(); g.beginPath(); g.rect(G.x0 + 8, G.y0 + 8, G.W - 16, G.H - 16); g.clip();
        for (const a of [-ph.a2, ph.a1]) { ray(a, 'rgba(110,125,142,.42)', small ? 11 : 20); for (let i = 1; i < 6; i++) pen.dot(g, O[0] + cos(a) * L * i / 5.4, O[1] + sin(a) * L * i / 5.4, small ? 4 : 7, 'rgba(90,105,122,.55)'); }
        ray(-q.a2, TAR, small ? 2.6 : 4.5, [8, 6]); ray(q.a1, HIT, small ? 2.6 : 4.5, [8, 6]); g.restore();
        pen.line(g, [[G.x0 + 14, O[1]], O], 'rgba(51,66,79,.6)', small ? 1.8 : 2.6, [6, 6]);
        puck(g, O[0] + cos(-q.t) * 2 * G.r, O[1] + sin(-q.t) * 2 * G.r, G.r, 2, ...P2); puck(g, ...O, G.r, s.m, ...P1);
        pen.chip(g, `${num(s.m)} kg`, O[0] - (small ? 8 : 14), O[1] + G.r + (small ? 14 : 24), fs, {al: 'right', c: HIT}); pen.chip(g, '사진 속 길', O[0] + cos(-ph.a2) * L, O[1] + sin(-ph.a2) * L - (small ? 6 : 12), fs, {c: GREY, W: w});
        return;
      }
      if (ui.dial) {
        /* 위쪽은 책상, 오른쪽 아래는 속도 눈금판 */
        const dw = small ? 124 : 250, dh = small ? G.H - 16 : 236, dx = G.x1 - dw - (small ? 7 : 16), dy = small ? G.y0 + 8 : G.y0 + (G.H - dh) / 2, u = min(dw / 8.9, dh / 8.6), v = q2(s).V;
        lab(g, m, {...G, x1: dx, W: dx - G.x0, r: small ? 11 : 20, U: small ? 11 : 20, a: small ? 5.5 : 10.5}, s, {dial: 1});
        card(g, dx, dy, dw, dh, small ? 8 : 12);
        dial(g, dx + dw / 2 - (s.m === 1 ? v : clamp(v, 0, 4.5)) * u, dy + dh / 2, u * (s.m > 4 ? .88 : 1), s, {sum: 1, w: small ? 3 : 5.5, r: u});
        return;
      }
      lab(g, m, G, s, {wait: ui.ask});
      if (ui.ask) pen.chip(g, '몇 도?', G.x0 + G.W * .72, G.y0 + G.H * .5, fs + (small ? 0 : 2), {c: ANG, W: w}); else pen.chip(g, '느린 화면', G.x1 - (small ? 10 : 20), G.y1 - (small ? 17 : 28), small ? 13 : 14, {al: 'right', c: C.soft});
    },
  };
  /* 책상에서 본 것과 질량중심을 따라가며 본 것 */
  const twin = (g, w, h, m, G) => {
    const {small, fs} = m, s = {m: 4, k: .5}, q = M.gen(4, .5), gap = small ? 6 : 14, pw = (G.W - gap) / 2, r = small ? 10 : 19, U = small ? 9.5 : 19.5, t = still ? 1.2 : clamp(m.t % 4.4 - 1.7, -1.7, 1.25), aw = small ? 3.6 : 6, S = small ? 4.6 : 9.5;
    [0, 1].forEach(i => {
      const x = G.x0 + i * (pw + gap), O = [x + pw * (i ? .5 : .44), G.y0 + G.H * .54], ox = i ? q.V * U * t : 0;
      table(g, x, G.y0, pw, G.H, small, ox);
      g.save(); g.beginPath(); g.roundRect(x + 5, G.y0 + 5, pw - 10, G.H - 10, 8); g.clip();
      const P = e => { const L = place(q, [0, 0], r, U, e), c = mid(...L, 4), c0 = mid(...place(q, [0, 0], r, U, 0), 4); return L.concat([c]).map(p => (i ? [O[0] + p[0] - c[0], O[1] + p[1] - c[1]] : [O[0] + p[0] - c0[0], O[1] + p[1] - c0[1]])); };
      for (let e = -1.7; e < t - .05; e += .28) { const L = P(e); pen.dot(g, ...L[0], r * .3, 'rgba(35,96,196,.35)'); pen.dot(g, ...L[1], r * .3, 'rgba(217,100,12,.4)'); if (!i) pen.dot(g, ...L[2], r * .2, 'rgba(160,58,148,.6)'); }
      const [a, b, c] = P(t), v1 = t < 0 ? [6, 0] : q.p1, v2 = t < 0 ? [0, 0] : q.p2, d = i ? q.V : 0;
      puck(g, ...b, r, 2, ...P2); puck(g, ...a, r, 4, ...P1);
      shot(g, ...a, a[0] + (v1[0] - d) * S, a[1] - v1[1] * S, HIT, aw); shot(g, ...b, b[0] + (v2[0] - d) * S, b[1] - v2[1] * S, TAR, aw);
      mark(g, ...c, small ? 5 : 9);
      g.restore();
      pen.chip(g, i ? (small ? '따라가며' : '질량중심을 따라가며') : small ? '책상에서' : '책상 옆에 서서', x + pw / 2, G.y0 + (small ? 17 : 32), fs, {c: i ? CM : GREY});
      if (i && !small) pen.text(g, t < 0 ? '마주 와요' : '정반대로 나가요', x + pw / 2, G.y1 - 30, 16, {c: GREY, w: 600});
    });
  };
  /* 교차로: 1 단계, 2 문제, 3 풀이. x 는 동쪽, 위가 북쪽 */
  const car = (g, x, y, z, a, c, d) => at(g, x, y, z, a, () => {
    pen.box(g, -24, -11, 48, 22, 7, 'rgba(30,40,50,.22)'); for (const [p, q] of [[-15, -11.5], [13, -11.5], [-15, 8.5], [13, 8.5]]) pen.box(g, p - 4, q, 9, 3, 1, '#2d363e');
    pen.box(g, -24, -10, 48, 20, 6.5, c); pen.box(g, -13, -8, 25, 16, 4, d); pen.box(g, -9, -7, 14, 14, 3, c); pen.area(g, [[6, -7], [11.5, -5.6], [11.5, 5.6], [6, 7]], '#cfe3f2'); pen.box(g, -13, -6, 3, 12, 1, '#cfe3f2');
    for (const q of [-7.4, 4.6]) { pen.box(g, 21.5, q, 2.4, 2.8, 1, '#fff2b8'); pen.box(g, -24, q, 2, 2.8, 1, '#e2574a'); }
  });
  const cars = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, k = ui.cars, set = k === 1 ? [1000, 12, 1500, 6] : [1200, 10, 800, 20], q = M.stick(...set), O = [A.x0 + W * (small ? .36 : .37), A.y0 + H * (k === 1 ? .62 : .58)], z = small ? .92 : 1.75, rw = small ? 28 : 60, aw = small ? 5 : 9, U = small ? 7 : 13;
    pen.fade(g, 0, 0, w, h, '#e4eedd', '#eef4e8');
    pen.box(g, 0, O[1] - rw, w, rw * 2, 0, '#c3cad1'); pen.box(g, O[0] - rw, 0, rw * 2, h, 0, '#c3cad1');
    for (let x = O[0] % 40; x < w; x += small ? 24 : 44) if (abs(x - O[0]) > rw * 1.3) pen.line(g, [[x, O[1]], [x + (small ? 11 : 20), O[1]]], '#fff', small ? 1.6 : 3); for (let y = O[1] % 40; y < h; y += small ? 24 : 44) if (abs(y - O[1]) > rw * 1.3) pen.line(g, [[O[0], y], [O[0], y + (small ? 11 : 20)]], '#fff', small ? 1.6 : 3);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 5; i++) { if (b > 0) pen.box(g, O[0] + a * rw * 1.2 - rw * .1, O[1] - rw * .86 + i * rw * .36, rw * .24, rw * .2, 1, 'rgba(255,255,255,.85)'); }
    for (const [x, y, r] of [[.1, .16, 26], [.86, .9, 24], [.08, .95, 20], [.6, .95, 18]]) { const X = A.x0 + W * x, Y = A.y0 + H * y, R = r * (small ? .45 : 1); if (abs(X - O[0]) > rw + R && abs(Y - O[1]) > rw + R) { oval(g, X + R * .2, Y + R * .25, R, R, 'rgba(60,90,50,.18)'); pen.dot(g, X, Y, R, '#a9cf9f'); pen.dot(g, X - R * .2, Y - R * .2, R * .62, '#bddcb3'); } }
    if (!small) { const c = g.createLinearGradient(0, 0, 0, 84); c.addColorStop(0, 'rgba(244,248,240,1)'); c.addColorStop(.6, 'rgba(244,248,240,.92)'); c.addColorStop(1, 'rgba(244,248,240,0)'); g.fillStyle = c; g.fillRect(0, 0, w, 84); }
    veil(g, m, h, '252,253,251');
    const run = k !== 2, t = !run ? -1 : still ? 1.6 : k === 3 ? min(m.t - 1.1, 1.8) : clamp(m.t % 5.2 - 1.3, -1.3, 1.9), off = 24 * z * .8, e = max(0, t), d = [cos(q.a) * q.v * U * e, -sin(q.a) * q.v * U * e], lag = min(0, t);
    const a = [O[0] - off + d[0] + (lag * set[1] * U), O[1] + d[1] - (small ? 1 : 2)], b = [O[0] + d[0] + (small ? 6 : 10), O[1] + off + d[1] - (run ? lag * set[3] * U : -(small ? 26 : 62))], sp = t > 0 ? -q.a * clamp(t * 1.6, 0, .55) : 0;
    /* 바퀴 자국 */
    if (t > 0) for (const o of [-1, 1]) pen.line(g, [[O[0] + o * 6, O[1] + o * 7], [O[0] + d[0] + o * 6, O[1] + d[1] + o * 7]], 'rgba(60,65,70,.35)', small ? 2 : 4);
    car(g, ...b, z, -PI / 2 - sp * .3, '#ee8a35', '#b85d12'); car(g, ...a, z, sp * .4, '#4b83dc', '#2a55a0');
    if (t > 0 && t < .4) for (let i = 0; i < 8; i++) { const v = i * PI / 4, r = small ? 9 : 18; pen.line(g, [[O[0] + cos(v) * r * .6, O[1] + sin(v) * r * .6], [O[0] + cos(v) * r * (1.1 + t * 2), O[1] + sin(v) * r * (1.1 + t * 2)]], '#f2b63c', small ? 2 : 3.6); }
    if (t <= 0) {
      const l = small ? 3.6 : 6.4;
      shot(g, a[0] + 22 * z, a[1], a[0] + 22 * z + min(set[1], 12) * l * .6, a[1], HIT, aw); shot(g, b[0], b[1] - 22 * z, b[0], b[1] - 22 * z - min(set[3], 14) * l * .6, TAR, aw);
      pen.chip(g, `${set[0]} kg, ${set[1]} m/s`, a[0] + (small ? 6 : 0), a[1] - 14 * z - (small ? 8 : 12), fs, {c: HIT, W: w}); pen.chip(g, `${set[2]} kg, ${set[3]} m/s`, b[0] + 14 * z + (small ? 4 : 8), min(h - 16, b[1]), fs, {al: 'left', c: TART, W: w});
    } else {
      const c = [a[0] + 26 * z, a[1] + 4 * z], l = small ? 34 : 74;
      if (t > .3) shot(g, ...c, c[0] + cos(q.a) * l, c[1] - sin(q.a) * l, CM, aw);
      pen.chip(g, `${trim(q.v)} m/s`, a[0] - (small ? 2 : 6), a[1] - 18 * z - (small ? 6 : 14), fs, {c: CM, W: w});
    }
    if (!small) pen.text(g, '북쪽', A.x0 + W - 34, A.y0 + 30, 15, {c: GREY}), pen.arrow(g, A.x0 + W - 34, A.y0 + 82, A.x0 + W - 34, A.y0 + 44, GREY, 4);
    /* 운동량의 직각삼각형 */
    if (t > .5) {
      const cw = small ? 142 : 264, ch = small ? 118 : 222, cx = w - cw - (small ? 6 : 24), cy = h - ch - (small ? 6 : 20), s = min((cw - (small ? 64 : 116)) / q.px, (ch - (small ? 42 : 74)) / q.py), X = cx + (small ? 12 : 24), Y = cy + ch - (small ? 25 : 42), r = clamp((t - .5) / .8, 0, 1);
      card(g, cx, cy, cw, ch, small ? 8 : 12);
      pen.arrow(g, X, Y, X + q.px * s, Y, HIT, aw - 1); pen.arrow(g, X + q.px * s, Y, X + q.px * s, Y - q.py * s, TAR, aw - 1); if (r > 0) pen.arrow(g, X, Y, X + q.px * s * r, Y - q.py * s * r, CM, aw);
      const f = small ? 13 : 15; pen.text(g, `${q.px}`, X + q.px * s / 2, Y + (small ? 13 : 20), f, {halo: 0, c: HIT, w: 600}); pen.text(g, `${q.py}`, X + q.px * s + (small ? 6 : 10), Y - q.py * s / 2, f, {al: 'left', halo: 0, c: TART, w: 600}); if (r > .9) pen.text(g, `${round(q.p)}`, max(cx + (small ? 5 : 12), X + q.px * s * .6 - (small ? 7 : 16) - pen.wide(g, `${round(q.p)}`, f + 1, 700)), Y - q.py * s * .6 - (small ? 5 : 10), f + 1, {al: 'left', halo: 0, c: CM, w: 700});
    }
  };
  /* 안개상자 */
  const fog = (g, w, h, m, G) => {
    const {small, fs, ui} = m, {x0, y0, W, H} = G, on = ui.fog === 2;
    g.save(); g.shadowColor = 'rgba(30,40,60,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.box(g, x0, y0, W, H, small ? 10 : 18, '#5c6775'); g.restore();
    const e = small ? 5 : 11; pen.box(g, x0 + e, y0 + e, W - 2 * e, H - 2 * e, small ? 7 : 12, '#141c2b');
    g.save(); g.beginPath(); g.roundRect(x0 + e, y0 + e, W - 2 * e, H - 2 * e, small ? 7 : 12); g.clip();
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) pen.dot(g, x0 + W * rnd(), y0 + H * rnd(), rnd() * (small ? .8 : 1.3), 'rgba(190,210,235,.28)');
    const track = (a, b, n, wd, al = .9) => { for (let i = 0; i < n; i++) { const k = rnd(), q = (rnd() + rnd() - 1) * wd; const d = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; pen.dot(g, mix(a[0], b[0], k) + nx * q, mix(a[1], b[1], k) + ny * q, (small ? .6 : 1) + rnd() * (small ? .5 : .9), `rgba(226,238,252,${al * (.5 + rnd() * .5)})`); } };
    const P = (a, b) => [x0 + W * a, y0 + H * b], z = small ? .5 : 1, S = P(.03, .5), O = P(.42, .53), L = small ? 118 : 250, a2 = 34 / DEG, a1 = PI / 2 - a2;
    for (const [a, b, c] of [[.1, .07, .46], [.24, .3, .54], [.76, .72, .34], [.91, .95, .72]]) track(P(.02, a), P(c, b), 420 * z, 3 * z, .55);
    track(S, O, 520 * z, 3.2 * z); track(O, [O[0] + cos(a2) * L * 1.25, O[1] - sin(a2) * L * 1.25], 420 * z, 3 * z); track(O, [O[0] + cos(a1) * L * .62, O[1] + sin(a1) * L * .62], 260 * z, 3.6 * z);
    if (on) { const c = '#f3a6ea'; square(g, ...O, a1, -a2, small ? 14 : 26, c, small ? 2 : 3.4); pen.chip(g, '90°', O[0] + (small ? 44 : 82), O[1] + (small ? 8 : 14), small ? 13 : fs + 2, {c: CM}); for (const [t, x, y, tc] of [[small ? '헬륨' : '알파 입자(헬륨 원자핵)', O[0] - (small ? 62 : 150), O[1] + (small ? 18 : 30), HIT], [small ? '헬륨' : '맞은 헬륨 원자핵', O[0] + cos(a2) * L * .95, O[1] - sin(a2) * L * .95 - (small ? 20 : 34), TART]]) pen.chip(g, t, x, y, fs, {c: tc, W: w}); } else pen.chip(g, '알파 입자가 들어온 쪽', S[0] + (small ? 6 : 14), O[1] + (small ? 18 : 32), small ? 13 : 15, {al: 'left', c: GREY});
    g.restore();
  };

  Flow.add('G1-05', {parts: [pool, other]});
})();
