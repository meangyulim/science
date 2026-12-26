/* A2-01 일과 F-s 그래프: 공항에서 끄는 짐수레, 비탈을 오르내리는 벽돌, 바람에 달리는 얼음 요트, 벽에 건 용수철. 계산은 A2-01-model.js (g = 10 m/s²)
   일은 가는 방향으로 민 몫 × 거리이고, 힘이 변하면 F-s 그래프 아래 넓이다. 초록은 들어온 에너지, 빨강은 빠져나간 에너지 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A2_01;
  const {min, max, abs, round, floor, PI, sin, cos, tan, hypot, atan2, sqrt, exp} = Math, RAD = PI / 180;
  const ANG = C.plum, PULL = '#46596a', LONG = '#7a5a2e', GO = C.blue, IN = C.green, OUT = C.red;
  const signed = (v, d = 0) => (v > 0 ? '+' : '') + num(v, d), hue = v => (v < -1e-6 ? OUT : v > 1e-6 ? IN : '#5d6b77');

  /* ── 그림 도구 ── */
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  /* 글이 놓이는 왼쪽은 옅게 */
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 50, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h);
    g.fillStyle = s; g.fillRect(x - 50, 0, 90, h);
  };
  /* 두 마디로 된 팔다리의 가운데 마디 */
  const joint = (a, b, p, q, k) => {
    const d = clamp(hypot(b[0] - a[0], b[1] - a[1]), 1e-3, (p + q) * .999), r = atan2(b[1] - a[1], b[0] - a[0]), c = clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1), t = r + k * Math.acos(c);
    return [a[0] + cos(t) * p, a[1] + sin(t) * p];
  };
  /* 옆에서 본 사람. (x, y) 는 발 가운데, z 는 1 m. ph 걸음, lean 앞으로 숙인 각, hand 손의 자리(화면 좌표) */
  const man = (g, x, y, z, o) => {
    const {ph = 0, lean = 0, hand, hand2, top = '#e08a3c', walk = 1} = o, P = (a, b) => [(a - x) / z, (b - y) / z];
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    oval(g, 0, 0, .34, .05, 'rgba(30,40,55,.16)');
    const hip = [0, -.86], sh = [sin(lean) * .5, -.86 - cos(lean) * .5], sk = '#efc4a0';
    const leg = (i, c, s) => {
      const a = sin(ph + PI * i) * .3 * walk, l = max(0, cos(ph + PI * i)) * .1 * walk, f = [a + (walk ? 0 : i ? -.1 : .1), -.05 - l], k = joint(hip, f, .43, .43, -1);
      pen.line(g, [hip, k, f], c, .135);
      pen.line(g, [[f[0] - .03, f[1] + .02], [f[0] + .13, f[1] + .025]], s, .075);
    };
    const arm = (q, c) => {
      const t = q ? P(...q) : [sh[0] + .06 + sin(ph) * .1 * walk, sh[1] + .54], e = joint([sh[0], sh[1] + .06], t, .29, .29, t[0] < sh[0] ? -1 : 1);
      pen.line(g, [[sh[0], sh[1] + .06], e], c, .1);
      pen.line(g, [e, t], sk, .072);
      pen.dot(g, ...t, .05, sk);
    };
    leg(1, '#2f4258', '#e9edf0');
    arm(hand2, 'rgba(0,0,0,0)');
    leg(0, '#3b5069', '#fff');
    pen.line(g, [[hip[0], hip[1] + .02], [sh[0], sh[1] + .08]], top, .27);
    pen.line(g, [[sh[0] - .005, sh[1] - .02], [sh[0] + .02, sh[1] - .12]], '#e3b48e', .09);
    const hx = sh[0] + .035, hy = sh[1] - .22;
    pen.dot(g, hx, hy, .115, sk);
    pen.area(g, [[hx + .1, hy - .01], [hx + .15, hy + .03], [hx + .09, hy + .045]], sk);
    g.beginPath(); g.arc(hx - .012, hy - .018, .125, PI * .7, PI * 1.88); g.closePath(); g.fillStyle = o.hair || '#4a372b'; g.fill();
    pen.dot(g, hx + .065, hy - .005, .016, '#26313b');
    arm(hand, 'rgba(20,30,45,.0)');
    /* 소매 */
    const q = hand ? P(...hand) : [sh[0] + .06 + sin(ph) * .1 * walk, sh[1] + .54], e = joint([sh[0], sh[1] + .06], q, .29, .29, q[0] < sh[0] ? -1 : 1);
    pen.line(g, [[sh[0], sh[1] + .06], [mix(sh[0], e[0], .8), mix(sh[1] + .06, e[1], .8)]], o.sleeve || '#c97327', .115);
    g.restore();
  };
  const box3 = (g, x, y, w, h, c, d, r = .03) => { pen.box(g, x, y, w, h, r, c); pen.box(g, x, y + h * .78, w, h * .22, r, d); };

  /* ── 1. 공항의 짐수레 ── */
  const MC = 80, VC = 2, ROPE = .78, RING = .86;
  const Al = s => M.along(s.F, s.th), W1 = s => M.work(s.F, s.d, s.th);
  const memo = new Map();
  const cache = (k, f) => { if (!memo.has(k)) { if (memo.size > 80) memo.clear(); memo.set(k, f()); } return memo.get(k); };
  const run1 = s => cache(`a${s.F},${s.th},${s.d}`, () => M.motion([M.seg(0, s.d, Al(s), Al(s))], MC, VC, s.d, 160));
  const vEnd = s => M.speedAt([M.seg(0, s.d, Al(s), Al(s))], MC, VC, s.d);
  const geo1 = m => {
    const {w, h, A, small, s} = m, W = w - A.x0, z = min(W / 8.2, (h - A.y0) * .29), yb = h - (small ? 92 : 178), c = m.ui.carry ? 0 : cos(s.th * RAD);
    return {z, yb, x0: A.x0 + (W - z * 8.2) / 2 + z * (m.ui.carry ? .7 : .75 + .45 * (1 - c)), y0: h - (small ? 42 : 84), k: (small ? 30 : 62) / 25};
  };
  const hall = (g, w, h, m, yb) => {
    const {A, small} = m, W = w - A.x0, t = m.t;
    pen.fade(g, 0, 0, w, yb, '#cfe5f7', '#f2f8fc');
    /* 창밖의 활주로와 비행기 */
    const gy = yb - (small ? 34 : 74), z = small ? .42 : 1, px = A.x0 + W * .74;
    g.fillStyle = '#c9d6c4'; g.fillRect(0, gy, w, yb - gy);
    g.fillStyle = '#b6bfc5'; g.fillRect(0, gy + (small ? 8 : 18), w, small ? 8 : 18);
    at(g, px, gy + (small ? 6 : 12), z, 0, () => {
      g.globalAlpha = .85;
      pen.area(g, [[-150, -58], [-172, -108], [-146, -108], [-112, -60]], '#3f78b5');
      g.beginPath(); g.moveTo(-160, -44); g.quadraticCurveTo(-150, -64, -110, -64); g.lineTo(96, -64); g.quadraticCurveTo(138, -60, 146, -42); g.quadraticCurveTo(140, -26, 96, -24); g.lineTo(-96, -24); g.closePath(); g.fillStyle = '#fff'; g.fill();
      pen.area(g, [[-160, -44], [-96, -24], [96, -24], [140, -34], [60, -32], [-80, -34]], '#dfe7ed');
      for (let i = 0; i < 14; i++) pen.box(g, -96 + i * 13, -53, 6, 8, 2.5, '#7fa8c6');
      pen.area(g, [[116, -54], [134, -50], [128, -45], [112, -46]], '#5c7f9c');
      pen.area(g, [[-20, -34], [34, -34], [-34, -8], [-58, -8]], '#c4d0d9');
      pen.box(g, -26, -20, 32, 14, 6, '#8fa3b3');
      for (const x of [-34, 98]) { pen.line(g, [[x, -24], [x, -6]], '#7c8b97', 3); pen.dot(g, x, -4, 5.5, '#3d4954'); }
      g.globalAlpha = 1;
    });
    /* 창틀 */
    const n = small ? 3 : 4;
    for (let i = 0; i <= n; i++) { const x = A.x0 + W * (i + .08) / n; pen.box(g, x - (small ? 3 : 6), 0, small ? 6 : 12, yb, 0, '#e8eef2'); pen.box(g, x + (small ? 2 : 4), 0, small ? 1.5 : 3, yb, 0, '#c9d5dd'); }
    pen.box(g, 0, yb - (small ? 9 : 18), w, small ? 9 : 18, 0, '#dfe7ec');
    pen.fade(g, 0, yb, w, h - yb, '#eef2f4', '#fbfcfd');
    pen.box(g, 0, yb, w, small ? 1.5 : 2.5, 0, '#c3ced6');
    veil(g, m, h, '247,250,252');
  };
  /* 짐수레: 고리는 (0, −RING) */
  const cart = (g, x, y, z, roll) => at(g, x, y, z, 0, () => {
    oval(g, 0, 0, .62, .05, 'rgba(30,40,55,.18)');
    pen.line(g, [[-.5, -.18], [-.6, -.98], [-.68, -1]], '#8593a0', .045);
    pen.box(g, -.54, -.2, 1.06, .07, .03, '#7b8a97');
    box3(g, -.46, -.5, .94, .3, '#c64f3f', '#ab3f31');
    box3(g, -.42, -.72, .8, .22, '#3f78b5', '#336499');
    box3(g, -.3, -.84, .56, .12, '#e3a53d', '#c98c2a');
    for (const q of [-.26, .28]) pen.box(g, q - .02, -.5, .04, .3, .01, 'rgba(255,255,255,.4)');
    pen.box(g, -.1, -.64, .2, .05, .02, '#2f5f91');
    for (const q of [-.36, .38]) { pen.dot(g, q, -.075, .078, '#36434e'); pen.dot(g, q, -.075, .032, '#c5d0d8'); pen.line(g, [[q, -.075], [q + cos(roll) * .06, -.075 + sin(roll) * .06]], '#c5d0d8', .016); }
    g.beginPath(); g.arc(0, -RING, .035, 0, 7); g.strokeStyle = '#46596a'; g.lineWidth = .02; g.stroke();
  });
  const bag = (g, x, y, z) => at(g, x, y, z, 0, () => {
    g.beginPath(); g.arc(0, .03, .07, PI, 0); g.strokeStyle = '#5a3820'; g.lineWidth = .03; g.stroke();
    box3(g, -.27, .04, .54, .38, '#a4653a', '#8b522c', .05);
    for (const q of [-.15, .15]) pen.box(g, q - .025, .04, .05, .38, .01, '#6f4022');
    pen.box(g, -.05, .1, .1, .06, .015, '#e0b768');
  });
  /* 1 m 마다 들어온(빠져나간) 에너지 토막: 높이가 앞으로 끈 힘, 폭이 거리 */
  const strip = (g, m, G, X, f, to, d) => {
    const {small, fs, w} = m, y = G.y0;
    pen.line(g, [[X(0), y], [X(6), y]], '#c4ced6', 2);
    for (let i = 0; i <= 6; i++) { pen.line(g, [[X(i), y - 4], [X(i), y + 4]], '#aebac3', 2); }
    const H = f * G.k;
    for (let i = 0; i < d - 1e-6 && i < to; i++) {
      const a = X(i), e = min(i + 1, to, d), b = X(e);
      if (abs(H) > .5) { pen.box(g, a + 1.5, H > 0 ? y - H : y, max(0, b - a - 3), abs(H), min(4, abs(H) / 2, max(0, b - a - 3) / 2), H > 0 ? '#bfe3cb' : '#f4c9c2'); }
      if (e - i > .98 || (e === d && to >= d)) {
        const v = f * (e - i), tx = `${num(v)} J`;
        if (pen.wide(g, tx, fs) < b - a + 4) pen.text(g, tx, (a + b) / 2, abs(H) < 20 ? y - (H < 0 ? -1 : 1) * (abs(H) + fs * .75) : y - H / 2, fs, {c: hue(v), w: 600, halo: abs(H) < 20 ? 4 : 0});
      }
    }
    for (let i = 0; i <= 6; i += small ? 2 : 1) pen.text(g, i + (i === 6 ? ' m' : ''), X(i), y + (H < 0 ? -1 : 1) * (small ? 14 : 19), small ? 13 : 14, {c: '#6a7782', halo: 0});
  };
  const four = [
    ['도는 공을 당기는 실', '실은 가운데로, 공은 옆으로'], ['벽을 힘껏 미는 손', '벽은 움직이지 않았어요'], ['떨어지는 사과의 중력', '같은 쪽이라 일을 해요'], ['미끄러지는 상자를 받치는 바닥', '받치는 힘은 위로, 상자는 옆으로'],
  ];
  const cards = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x0 = A.x0 + (small ? 8 : 0), W = w - x0 - (small ? 8 : 34), n = 2, q = small ? 8 : 16, cw = (W - q) / 2, y0 = A.y0 + (small ? 0 : 12), ch = (h - y0 - (small ? 8 : 22) - q) / 2, z = min(cw / 300, (ch - (small ? 20 : 34)) / 180), t = m.t, done = ui.four === 2;
    pen.fade(g, 0, 0, w, h, '#e9f1f7', '#f7fafc');
    for (let i = 0; i < 4; i++) {
      const x = x0 + (i % n) * (cw + q), y = y0 + floor(i / n) * (ch + q), cx = x + cw / 2, cy = y + (ch - (small ? 18 : 30)) / 2 + (small ? 1 : 4);
      pen.box(g, x, y, cw, ch, 12, done && i === 2 ? '#e4f4e9' : '#fff');
      g.save(); g.beginPath(); g.rect(x, y, cw, ch - (small ? 20 : 34)); g.clip();
      at(g, cx, cy, z, 0, () => {
        if (i === 0) {
          const a = t * 1.8, p = [cos(a) * 62, sin(a) * 62];
          g.beginPath(); g.arc(0, 0, 62, 0, 7); g.strokeStyle = '#d3dce3'; g.lineWidth = 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
          pen.dot(g, 0, 0, 6, '#5d6b77');
          pen.line(g, [[0, 0], p], '#8a6b45', 3);
          pen.arrow(g, p[0], p[1], p[0] * .38, p[1] * .38, PULL, 6);
          pen.arrow(g, p[0], p[1], p[0] - sin(a) * 58, p[1] + cos(a) * 58, GO, 6);
          pen.ball(g, ...p, 14, '#e08a3c');
        } else if (i === 1) {
          pen.box(g, 44, -78, 26, 150, 2, '#c9836a');
          for (let r = 0; r < 8; r++) { pen.line(g, [[44, -78 + r * 19], [70, -78 + r * 19]], '#eccfc3', 2); pen.line(g, [[r % 2 ? 52 : 62, -78 + r * 19], [r % 2 ? 52 : 62, -59 + r * 19]], '#eccfc3', 2); }
          pen.line(g, [[-120, 72], [96, 72]], '#b9c5ce', 3);
          man(g, -14, 72, 82, {walk: 0, lean: .32, hand: [42, -20], hand2: [42, -6], top: '#5a8f6b', sleeve: '#4a7c5a'});
          pen.arrow(g, -4, -20, 62, -20, PULL, 6);
        } else if (i === 2) {
          const f = still ? .5 : (t * .7) % 1.35, y1 = -52 + min(1, f) ** 2 * 100;
          pen.box(g, -82, -90, 12, 164, 4, '#7a5638');
          for (const [a, b, r] of [[-76, -74, 30], [-44, -78, 25], [-104, -64, 22], [-14, -72, 18]]) pen.dot(g, a, b + 6, r, a % 4 ? '#4a9a58' : '#57a765');
          pen.line(g, [[-120, 72], [96, 72]], '#9cc487', 4);
          pen.ball(g, 14, y1, 13, '#d9483b');
          pen.line(g, [[14, y1 - 11], [17, y1 - 19]], '#7a5230', 2.5);
          pen.arrow(g, 14, y1, 14, y1 + 46, PULL, 6);
          pen.arrow(g, 40, y1 - 16, 40, y1 + 34, GO, 6);
        } else {
          const f = still ? .5 : (t * .35) % 1, x1 = -92 + f * 130;
          pen.line(g, [[-130, 52], [130, 52]], '#b9c5ce', 4);
          box3(g, x1, 12, 52, 40, '#d9a566', '#c08c4d', 3);
          pen.box(g, x1 + 21, 12, 10, 40, 0, '#efd3a8');
          pen.arrow(g, x1 + 26, 34, x1 + 26, -34, PULL, 6);
          pen.arrow(g, x1 + 52, 32, x1 + 104, 32, GO, 6);
        }
      });
      g.restore();
      pen.text(g, done ? four[i][1] : four[i][0], cx, y + ch - (small ? 12 : 20), small ? 13 : fs, {halo: 0, w: 600, c: done && i === 2 ? IN : C.ink});
    }
  };
  const way = s => (abs(s.th - 90) < .5 ? 0 : s.th < 90 ? 1 : -1);
  const pull = {
    k: '방향', nick: '끄는 방향과 일', s: {th: 37, F: 20, d: 5}, b: {th: 37, F: 20, d: 5}, act: 'th', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      th: {i: 1, at: [0, 0], n: '힘의 방향', u: '°', min: 0, max: 180, step: 1, c: ANG, tag: () => ''},
      F: {i: 1, at: [0, 1], n: '힘의 크기', u: 'N', min: 5, max: 25, step: 1, c: PULL},
      A: {at: [1, 0], n: '앞으로 끄는 몫', u: 'N', c: GO, f: Al, fmt: v => trim(v), e: s => `${tint(PULL, s.F + ' N')} × cos ${tint(ANG, num(s.th) + '°')}`, lo: s => -s.F * 1.1, hi: s => s.F * 1.1, tag: () => ''},
      d: {i: 1, at: [1, 1], n: '움직인 거리', u: 'm', min: 1, max: 6, step: 1, c: LONG},
      W: {at: [2, .5], n: '힘이 한 일', u: 'J', c: IN, col: s => hue(W1(s)), f: W1, e: s => `${tint(GO, trim(Al(s)) + ' N')} × ${tint(LONG, num(s.d) + ' m')}`, lo: s => -s.F * s.d * 1.1, hi: s => s.F * s.d * 1.1, tag: () => ''},
    },
    l: [['th', 'A', '앞을 향할수록 커요'], ['F', 'A'], ['A', 'W', '간 거리만큼 곱해요'], ['d', 'W']],
    steps: [
      {
        k: '예상', h: '가방을 들고 5 m를 걸으면<br>손은 가방에 얼마나 일할까요?', p: '무게 20 N인 가방을 20 N으로 떠받치고, 일정한 속력으로 걸어가요.',
        s: {th: 90, F: 20, d: 5}, b: {th: 90}, show: [], lit: [], fix: 1, ui: {carry: 1}, ask: ['100 J', '0 J'], ok: 1,
        a: {h: '손은 위로 받칠 뿐<br>앞으로 밀지 않았어요', show: ['A', 'W'], ui: {carry: 1, strip: 1}, p: ['20 N과 5 m를 곱하고 싶지만 가방이 간 쪽으로 준 힘은 0이에요. 팔이 아픈 것은 근육이 제 안에서 에너지를 쓰기 때문이에요.', '맞아요. 가방이 간 쪽으로 준 힘은 0이에요. 팔이 아픈 것은 근육이 제 안에서 에너지를 쓰기 때문이에요.']},
        go: '그럼 언제 일을 할까요?',
      },
      {
        k: '나누기', h: '비스듬히 끌면<br>앞으로 끄는 몫만 일해요', p: '끈을 37°로 세워 20 N으로 끌면 앞으로 끄는 몫은 16 N이에요. 위로 드는 12 N은 수레를 앞으로 보내지 못해요.',
        s: {th: 37, F: 20, d: 5}, show: ['A'], lit: ['th', 'F', 'A'], ui: {comp: 1, wait: 1, k: 1, mid: 1},
      },
      {
        k: '곱하기', h: '1 m 갈 때마다<br>16 J씩 들어와요', p: '앞으로 끈 힘에 거리를 곱한 것이 <b>일</b>이에요. 1 N으로 1 m를 끌면 1 J이지요. 받은 에너지만큼 80 kg 짐수레가 점점 빨라져요.',
        s: {th: 37, F: 20, d: 5}, lit: ['A', 'd', 'W'], ui: {strip: 1, dots: 1, sp: 1, along: 1},
      },
      {
        k: '수직', h: '곧게 위로 당기면<br>아무리 가도 0 J이에요', p: '빨라지지도 느려지지도 않아요. 0.5초마다 찍은 점의 간격이 똑같지요. 바닥이 받치는 힘과 중력도 가는 방향과 수직이라 0이에요.',
        s: {th: 90, F: 20, d: 5}, ui: {strip: 1, dots: 1, sp: 1, N: 1},
      },
      {
        k: '뒤로', h: '뒤로 당기면<br>에너지를 빼앗아요', p: '가는 방향과 반대쪽으로 끈 몫은 <b>음(−)의 일</b>을 해요. 1 m마다 20 J씩 빠져나가서 짐수레가 느려져요.',
        s: {th: 180, F: 20, d: 5}, ui: {strip: 1, dots: 1, sp: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => [`뒤로 끄는 몫이 있어서<br>${num(-W1(s))} J을 빼앗아요`, '가는 방향과 수직이라<br>일은 0이에요', `앞으로 끄는 몫이 있어서<br>${num(W1(s))} J을 줘요`][way(s) + 1],
        p: '사람의 손을 끌어 끈의 방향을 바꿔 보세요. 90°보다 작으면 양(+), 크면 음(−)이에요. <b>W = Fs cos θ</b>', ui: {strip: 1, dots: 1, sp: 1, comp: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60°로 비스듬히 20 N으로<br>5 m를 끌면 일은 얼마일까요?', p: 'cos 60° = 0.5, sin 60° = 약 0.87이에요.',
            s: {th: 60, F: 20, d: 5}, b: {th: 60}, show: [], fix: 1, ui: {wait: 1, deg: 1}, after: {wait: 0, strip: 1, along: 1}, then: m => { m.t = 0; }, ask: ['100 J', '약 87 J', '50 J', '10 J'], ok: 2,
            yes: '맞았어요. 50 J이에요', yp: '앞으로 끄는 몫 10 N으로 5 m를 끌었어요. 이 일을 5초 동안 했다면 1초에 10 J씩, 일률은 10 W예요.',
            why: ['힘과 거리를 그대로 곱했어요. 20 N이 모두 앞을 향하지는 않아요.', '위로 드는 몫(sin)으로 계산한 값이에요. 앞으로 끄는 몫은 어느 쪽일까요?', '', '앞으로 끄는 몫의 크기예요. 간 거리도 곱해야 해요.'],
          },
          {
            h: '짐수레에서 50 J을 빼앗도록<br>끈의 방향을 맞춰 보세요', p: '20 N으로 당기며 5 m를 가요. 사람의 손이나 막대를 끌어 보세요.',
            s: {th: 60, F: 20, d: 5}, b: {th: 60}, show: [], fix: ['F', 'd'], ui: {wait: 1, k: 1, deg: 1}, btn: '끌어 보기', throw: m => run1(m.s).T / 1.25 + .2, after: {strip: 1, along: 1, k: 0}, then: m => { m.s.th = 120; },
            ok: m => abs(W1(m.s) + 50) < 2.7, yes: '맞았어요. 120°예요', yp: 'cos 120° = −0.5라서 뒤로 10 N을 끈 셈이에요. 60°로 끌 때와 크기는 같고 부호만 반대예요.',
            no: ({s}) => (W1(s) > 1 ? '짐수레가 오히려 에너지를 받았어요. 끈이 90°를 넘어가게 해 보세요.' : W1(s) > -47 ? `빼앗은 에너지가 ${num(abs(W1(s)))} J뿐이에요. 뒤로 더 눕혀 보세요.` : `${num(-W1(s))} J이나 빼앗았어요. 조금 더 세워 보세요.`),
          },
          {
            h: '이 가운데 일을 하는 힘은<br>어느 것일까요?', p: '회색 화살표는 힘의 방향, 파란 화살표는 움직이는 방향이에요.',
            s: {th: 90, F: 20, d: 5}, show: [], lit: [], fix: 1, keep: 1, ui: {four: 1}, after: {four: 2}, ask: ['실의 힘', '손의 힘', '중력', '바닥의 힘'], ok: 2,
            yes: '맞았어요. 떨어지는 사과를<br>당기는 중력이에요', yp: '실이 당기는 구심력과 바닥이 받치는 힘은 늘 가는 방향과 수직이고, 벽은 움직이지 않았어요. 그래서 셋은 모두 0이에요.',
            why: ['공이 도는 방향과 실의 방향을 견줘 보세요. 언제나 직각이에요.', '아무리 세게 밀어도 벽이 간 거리는 0이에요.', '', '상자는 옆으로 가는데 힘은 어느 쪽을 향하나요?'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo1(m), a = m.s.th * RAD, x = G.x0 + (m.mem.x || 0) * G.z;
      return [{id: 'th', x: x + cos(a) * ROPE * G.z, y: G.yb - RING * G.z - sin(a) * ROPE * G.z, r: m.small ? 30 : 40}];
    },
    pull(m, id, x, y) {
      const G = geo1(m), a = atan2(G.yb - RING * G.z - y, x - G.x0 - (m.mem.x || 0) * G.z) / RAD;
      m.set({th: clamp(round(a < -90 ? 180 : a), 0, 180)}, 'th');
    },
    enter(m) { m.mem = {x: 0, t0: 0}; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem, A} = m;
      if (ui.four) return cards(g, w, h, m);
      const G = geo1(m), {z, yb} = G, X = x => G.x0 + x * z, R = run1(s), rate = 1.25;
      hall(g, w, h, m, yb);
      /* wait 1 = 멈춰 기다림, 0 = 한 번 달림, 없으면 되풀이 */
      let p = 0, e = 0;
      if (ui.carry) {
        const T = s.d / 1.3;
        e = ui.strip ? (still ? T : min(m.t, T)) : m.t % (T + 1);
        p = min(s.d, 1.3 * e);
      } else {
        e = ui.wait === 1 ? 0 : ui.wait === 0 ? min(m.t * rate, R.T) : still ? R.T : min(m.t * rate % (R.T + 2.2), R.T);
        if (m.hold) { p = min(mem.x, s.d); e = M.timeAt(R, p); m.t = e / rate; } else p = ui.mid ? 2.4 : M.posAt(R, e);
      }
      mem.x = p;
      const fin = p >= s.d - 1e-6;
      if (ui.strip) strip(g, m, G, X, ui.carry ? 0 : Al(s), p, s.d);
      else if (!ui.mid) { const y = yb + (small ? 24 : 40); pen.span(g, X(0), y, X(s.d), y, LONG, small ? 2 : 2.6, 6); pen.chip(g, `${num(s.d)} m`, X(s.d / 2), y, fs, {c: LONG}); }
      /* 0.5초마다 찍은 점 */
      if (ui.dots) for (let u = 0; u <= e + 1e-6; u += .5) pen.dot(g, X(M.posAt(R, u)), yb + (small ? 6 : 11), small ? 2.6 : 4.4, GO);
      const x = X(p), ry = yb - RING * z, a = s.th * RAD, ph = p * 5.2;
      if (ui.carry) {
        const hx = x + .1 * z, hy = yb - .72 * z;
        man(g, x, yb, z, {ph, hand: [hx, hy]});
        bag(g, hx, hy, z);
        pen.arrow(g, hx + .03 * z, hy, hx + .03 * z, hy - .8 * z, PULL, small ? 4 : 6);
        pen.chip(g, '20 N', hx + (small ? 16 : 26), hy - .68 * z, fs, {al: 'left', c: PULL, W: w});
        if (!fin) pen.arrow(g, x + .5 * z, yb - .4 * z, x + 1.15 * z, yb - .4 * z, GO, small ? 4 : 6);
        return;
      }
      const hx = x + cos(a) * ROPE * z, hy = ry - sin(a) * ROPE * z, bx = hx + cos(a) * .42 * z, who = () => man(g, bx, yb, z, {ph, lean: cos(a) * .22, hand: [hx, hy], hand2: [hx - .04 * z, hy]});
      if (s.th > 58 && s.th < 122) { who(); cart(g, x, yb, z, p * 12); } else { cart(g, x, yb, z, p * 12); who(); }
      pen.line(g, [[x, ry], [hx, hy]], '#8a5a2c', small ? 2.4 : 4);
      /* 힘 화살표: 20 N 이 끈의 길이 */
      const q = ROPE * z / 20, L = s.F * q, ex = x + cos(a) * L, ey = ry - sin(a) * L, al = Al(s);
      if (ui.comp || ui.along) {
        if (ui.comp) {
          pen.line(g, [[ex, ry], [ex, ey], [x, ey]], 'rgba(60,75,90,.5)', 1.6, [5, 4]);
          if (sin(a) > .05) pen.arrow(g, x, ry, x, ey, '#93a0ab', small ? 3 : 5);
        }
        if (abs(al) > .4) pen.arrow(g, x, ry, ex, ry, GO, small ? 4.4 : 6.6);
      }
      pen.arrow(g, x, ry, ex, ey, PULL, small ? 3.6 : 5.5);
      if (ui.N) {
        for (const [d, c, t] of [[-1, '#7b8a97', '받치는 힘'], [1, '#7b8a97', '중력']]) { const X1 = x + d * .3 * z; pen.arrow(g, X1, yb - .45 * z, X1, yb - .45 * z + d * .62 * z * (d < 0 ? 1.1 : .62), c, small ? 3 : 4.6); if (!small) pen.chip(g, t, X1 + d * 12, yb - .45 * z + (d < 0 ? -.5 : .24) * z, fs - 1, {al: d < 0 ? 'right' : 'left', c: '#4f5c68', W: w}); }
      }
      const left = cos(a) < 0;
      if (ui.comp) {
        if (sin(a) > .12) pen.chip(g, `위로 ${trim(M.perp(s.F, s.th))} N`, x + (left ? 1 : -1) * (small ? 8 : 14), ey + (small ? 0 : 6), fs, {al: left ? 'left' : 'right', c: '#5d6b77', W: w});
        if (abs(al) > .4) pen.chip(g, `${left ? '뒤로' : '앞으로'} ${trim(abs(al))} N`, x + (left ? 1 : -1) * (small ? 10 : 16), ry + (small ? 16 : 26), fs, {al: left ? 'left' : 'right', c: GO, W: w});
      } else if (ui.along && abs(al) > .4) pen.chip(g, `${left ? '뒤로' : '앞으로'} ${trim(abs(al))} N`, x + (left ? 1 : -1) * (small ? 10 : 16), ry + (small ? 16 : 26), fs, {al: left ? 'left' : 'right', c: GO, W: w});
      if (ui.deg || (ui.wait && ui.comp)) {
        const r = small ? 26 : 44;
        g.beginPath(); g.arc(x, ry, r, -a, 0); g.strokeStyle = ANG; g.lineWidth = small ? 2 : 3; g.stroke();
        if (ui.deg) { pen.line(g, [[x, ry], [x + r + 14, ry]], ANG, 1.6, [4, 4]); pen.chip(g, `${num(s.th)}°`, x + cos(min(a, PI * .5) / 2) * (r + 8), ry - sin(min(a, PI * .5) / 2) * (r + 8), fs, {al: 'left', c: ANG, W: w}); }
      }
      if (ui.sp) {
        const v = M.speedAt([M.seg(0, s.d, al, al)], MC, VC, p), sy = small ? 20 : A.y0 + 16;
        pen.chip(g, fin ? (abs(v - VC) < .05 ? `${num(v, 1)} m/s 그대로` : `${num(VC, 1)} m/s에서 ${num(v, 1)} m/s로`) : `${num(v, 1)} m/s`, clamp(x, A.x0 + 60, w - 60), max(sy, yb - 2.05 * z), fs, {c: '#1b4e9e', W: w});
      }
      if (ui.k) pen.knob(g, hx, hy, ANG, -a + PI / 2, m.hot === 'th' || m.hold === 'th', small ? 10 : 13);
    },
  };

  /* ── 2. 비탈을 오르내리는 벽돌 ── */
  const MB = 2, SN = .6, CS = .8, DB = 4, SL = Math.asin(SN);
  const trip = f => M.slopeTrip(MB, SN, CS, f, DB);
  const Wg = L => M.tripWorks(MB, SN, 0, DB, L).g, Wf = s => -s.f * s.L, Kn = s => Wg(s.L) + Wf(s);
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, z = min((W - (small ? 170 : 160)) / 4, (h - A.y0 - (small ? 42 : 96)) / 3.05), yb = h - (small ? 22 : 40);
    return {z, yb, x0: w - (small ? 34 : 86) - 3.6 * z};
  };
  const site = (g, w, h, m, G) => {
    const {z, yb, x0} = G, {small, A} = m, tx = x0 + (DB + .45) * CS * z, ty = yb - (DB + .45) * SN * z;
    pen.fade(g, 0, 0, w, yb, '#fdf1d8', '#fff9ec');
    /* 뒤쪽의 건물 뼈대 */
    g.save(); g.globalAlpha = .5;
    for (let i = 0; i < 6; i++) { const x = A.x0 + (w - A.x0) * i / 5.4; pen.box(g, x, small ? 26 : 96, small ? 4 : 8, yb, 0, '#ead9b6'); }
    for (let j = 0; j < 4; j++) pen.box(g, A.x0, (small ? 40 : 130) + j * (small ? 44 : 92), w, small ? 4 : 8, 0, '#ead9b6');
    g.restore();
    veil(g, m, h, '253,246,230');
    pen.fade(g, 0, yb, w, h - yb, '#d9c08c', '#e6d3a8');
    /* 받침대와 판자 */
    pen.box(g, tx - .28 * z, ty + .06 * z, .6 * z, .07 * z, 2, '#8c9aa6');
    for (const q of [-.22, .22]) pen.line(g, [[tx + q * z, ty + .1 * z], [tx + q * z, yb]], '#8c9aa6', small ? 3 : 6);
    for (let i = 0; i < 3; i++) { const a = mix(ty + .1 * z, yb, i / 3), b = mix(ty + .1 * z, yb, (i + 1) / 3); pen.line(g, [[tx - .22 * z, i % 2 ? a : b], [tx + .22 * z, i % 2 ? b : a]], '#a9b5bf', small ? 2 : 3.5); }
    const n = [SN * .075 * z, CS * .075 * z];
    pen.area(g, [[x0 - .35 * z * CS, yb], [tx, ty], [tx + n[0], ty + n[1]], [x0 - .2 * z * CS + n[0] * 2, yb]], '#c9955a');
    pen.line(g, [[x0 - .35 * z * CS, yb], [tx, ty]], '#a8763f', small ? 2 : 3.5);
    oval(g, x0 - .75 * z, yb + 2, .55 * z, .07 * z, '#c9ab70');
    pen.area(g, [[x0 - 1.3 * z, yb], [x0 - .82 * z, yb - .3 * z], [x0 - .66 * z, yb - .32 * z], [x0 - .22 * z, yb]], '#e3c88f');
  };
  const brick = (g, x, y, z, a) => at(g, x, y, z, a, () => {
    pen.box(g, -.26, -.24, .52, .24, .02, '#c2553d');
    pen.box(g, -.26, -.06, .52, .06, .01, '#a34330');
    for (const q of [-.14, 0, .14]) oval(g, q, -.185, .045, .022, '#8d3626');
  });
  /* 힘마다 한 일: 가운데 0 에서 왼쪽은 −, 오른쪽은 + */
  const tally = (g, m, x, y, W, rows, top) => {
    const {small, fs} = m, rh = small ? 30 : 50, k = (W / 2 - (small ? 4 : 10)) / 52, cx = x + W / 2;
    pen.box(g, x, y, W, rh * rows.length + (small ? 24 : 40), 12, 'rgba(255,255,255,.93)');
    pen.text(g, top, cx, y + (small ? 13 : 20), small ? 13 : 15, {halo: 0, c: C.soft, w: 500});
    const y1 = y + (small ? 24 : 38);
    pen.line(g, [[cx, y1], [cx, y1 + rh * rows.length - (small ? 4 : 8)]], '#b9c5ce', 2);
    rows.forEach(([name, v, c], i) => {
      const yy = y1 + rh * i, bh = small ? 9 : 14, L = clamp(v * k, -W / 2 + 6, W / 2 - 6), by = yy + (small ? 17 : 26);
      pen.text(g, name, x + 8, yy + (small ? 8 : 12), small ? 13 : fs - 1, {al: 'left', halo: 0, w: 600, c});
      pen.text(g, `${signed(v)} J`, x + W - 8, yy + (small ? 8 : 12), small ? 13 : fs, {al: 'right', halo: 0, w: 600, c: hue(v)});
      if (abs(L) > .6) pen.box(g, L < 0 ? cx + L : cx, by, abs(L), bh, min(3, abs(L) / 2), v < 0 ? '#ec9e92' : '#8fcfa5'); else pen.dot(g, cx, by + bh / 2, bh * .36, '#8b97a2');
    });
  };
  const GRAV = C.plum, RUB = C.orange, RUBT = C.orangeT, NORM = '#5d6b77';
  const slope = {
    k: '왕복', nick: '비탈을 오르내리는 벽돌', s: {f: 3, L: 8}, b: {f: 3, L: 8}, act: 'L', cols: '1.05fr 1.2fr 1.15fr',
    n: {
      f: {i: 1, at: [0, 0], n: '마찰력의 크기', u: 'N', min: 0, max: 5, step: 1, c: RUB, t: RUBT, tag: () => ''},
      L: {i: 1, at: [0, 1], n: '지나온 거리', u: 'm', d: 1, min: 0, max: 8, step: .5, c: PULL, tag: () => ''},
      Wf: {at: [1, 0], n: '마찰력이 한 일', u: 'J', c: RUB, t: RUBT, f: Wf, fmt: v => num(v), e: s => `−${tint(RUBT, s.f + ' N')} × ${tint(PULL, num(s.L, 1) + ' m')}`, lo: () => -52, hi: () => 6, tag: () => ''},
      Wg: {at: [1, 1], n: '중력이 한 일', u: 'J', c: GRAV, f: s => Wg(s.L), fmt: v => num(v), e: s => `−20 N × 높이 ${num((s.L > DB ? 2 * DB - s.L : s.L) * SN, 1)} m`, lo: () => -52, hi: () => 6, tag: () => ''},
      K: {at: [2, .5], n: '벽돌이 얻은 에너지', u: 'J', c: IN, col: s => hue(Kn(s)), f: Kn, e: s => `${tint(RUBT, num(Wf(s)))} − ${tint(GRAV, num(abs(Wg(s.L))))}`, lo: () => -72, hi: () => 8, tag: () => ''},
    },
    l: [['f', 'Wf', '늘 가는 방향의 반대'], ['L', 'Wf'], ['L', 'Wg'], ['Wf', 'K', '모두 더해요'], ['Wg', 'K']],
    touch(m, id) { if (id === 'L') m.mem.stop = 1; },
    steps: [
      {
        k: '예상', h: '올라갈 때 마찰력이 −12 J이면<br>내려올 때는 얼마일까요?', p: '벽돌을 밀어 올렸더니 비탈을 4 m 올라갔다가 도로 미끄러져 내려왔어요. 마찰력은 3 N이에요.',
        s: {f: 3, L: 0}, show: [], fix: 1, lit: ['f', 'Wf'], ui: {run: 1}, ask: ['+12 J', '−12 J', '0 J'], ok: 1,
        a: {h: '내려올 때도 −12 J이에요', show: ['Wf'], ui: {run: 2, fr: 1, tab: 1}, p: ['방향이 바뀌면 부호도 바뀔 것 같지요. 그런데 마찰력도 함께 돌아서 언제나 가는 방향의 반대를 향해요.', '맞아요. 마찰력도 함께 방향을 바꿔서 언제나 가는 방향의 반대를 향해요.', '멈추지 않고 4 m를 미끄러졌으니 0은 아니에요. 마찰력은 언제나 가는 방향의 반대를 향해요.']},
        go: '중력은 어떨까요?',
      },
      {
        k: '중력', h: '중력은 돌아서지 않으니<br>일의 부호가 바뀌어요', p: '중력은 늘 아래로 당겨요. 올라갈 때는 가는 길을 막아 −48 J, 내려올 때는 도와서 +48 J이에요. 크기는 무게 20 N × 높이 2.4 m예요.',
        s: {f: 3, L: 0}, show: ['Wg'], lit: ['L', 'Wg'], fix: ['f'], ui: {run: 1, gr: 1, tab: 2},
      },
      {
        k: '받치는 힘', h: '비탈이 받치는 힘은<br>언제나 0 J이에요', p: '판자가 벽돌을 받치는 힘은 늘 판자에 수직이에요. 올라가든 내려오든 가는 방향과 직각이니 일을 하지 않아요.',
        s: {f: 3, L: 0}, show: ['Wg', 'Wf'], lit: ['L'], fix: ['f'], ui: {run: 1, no: 1, tab: 3},
      },
      {
        k: '합치기', h: '한 바퀴 돌아오면<br>중력은 0, 마찰력은 −24 J이에요', p: '중력이 가져간 48 J은 고스란히 돌려받았어요. 마찰력이 가져간 24 J은 돌아오지 않아서, 7.7 m/s로 떠난 벽돌이 6.0 m/s로 돌아와요.',
        s: {f: 3, L: 0}, ui: {run: 1, fr: 1, gr: 1, tab: 3, v: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.f ? `돌아오면 마찰력이<br>${num(8 * s.f)} J을 빼앗아 갔어요` : '마찰이 없으면<br>떠난 속력 그대로 돌아와요'), p: '마찰력을 바꾸고, 지나온 거리를 끌어 벽돌을 옮겨 보세요. 부호는 힘의 이름이 아니라 <b>힘과 가는 방향을 견줘서</b> 정해요. 힘 화살표는 방향만 나타내요.',
        s: {f: 3, L: 0}, ui: {run: 1, fr: 1, gr: 1, no: 1, tab: 3, v: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '비탈을 오르내린 상자에 대해<br>틀린 말은 무엇일까요?', p: '거친 비탈을 미끄러져 올라갔다가 처음 자리로 돌아왔어요.',
            s: {f: 4, L: 0}, b: {f: 4}, show: [], fix: 1, ui: {run: 1}, after: {fr: 1, gr: 1, no: 1, tab: 3}, then: m => { m.t = 0; }, ask: ['중력이 한 일의 합은 0이다', '내려올 때 마찰력은 양(+)의 일을 한다', '받치는 힘은 일을 하지 않는다'], ok: 1,
            yes: '맞았어요.<br>내려올 때도 음(−)의 일이에요', yp: '마찰력 4 N이 오가는 8 m 내내 −32 J의 일을 했어요. 중력은 −48 J과 +48 J이 만나 0이 돼요.',
            why: ['맞는 말이에요. 처음 높이로 돌아왔으니 −와 +가 똑같이 지워져요.', '', '맞는 말이에요. 받치는 힘은 늘 가는 방향과 직각이에요.'],
          },
          {
            h: '돌아왔을 때 에너지가<br>꼭 16 J 줄게 해 보세요', p: '비탈의 길이는 4 m예요. 마찰력을 맞추고 벽돌을 밀어 올려 보세요.',
            s: {f: 4, L: 0}, b: {f: 4}, act: 'f', show: [], fix: ['L'], ui: {wait: 1}, btn: '밀어 올리기', throw: m => { const T = trip(m.s.f); return (T.tUp + T.tDn) / .7 + .2; }, after: {fr: 1, tab: 3},
            ok: m => m.s.f === 2, yes: '맞았어요. 2 N이에요', yp: '올라갈 때 4 m, 내려올 때 4 m를 더해 8 m예요. 2 N × 8 m = 16 J이 빠져나갔어요.',
            no: ({s}) => `${num(8 * s.f)} J이 줄었어요. 마찰력은 올라갈 때와 내려올 때 모두 에너지를 가져가요.`,
          },
        ],
      },
    ],
    enter(m) { m.mem = {}; },
    /* 벽돌이 스스로 오르내린다. 막대를 만지면 멈춘다. run 2 는 내려올 때만 */
    tick(m) {
      const {ui, s} = m;
      if (m.mem.stop || !(ui.run || ui.wait === 0)) { if (ui.wait === 1) s.L = 0; return; }
      const T = trip(s.f), a = ui.run === 2 ? T.tUp : 0, b = T.tUp + T.tDn, u = m.t * .7;
      s.L = M.tripAt(T, still ? b : a + min(b - a, ui.wait === 0 ? u : u % (b - a + 1.4))).L;
      m.dirty = true;
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo2(m), {z, yb, x0} = G, T = trip(s.f), L = s.L, up = L < DB - .001, l = min(DB, L > DB ? 2 * DB - L : L), done = L > 2 * DB - .001, hold = ui.wait === 1;
      site(g, w, h, m, G);
      const bx = x0 + l * CS * z, by = yb - l * SN * z, z1 = z * 1.25, mx = bx - SN * .14 * z1, my = by - CS * .14 * z1, dir = up ? 1 : -1;
      /* 올라간 높이 */
      if (ui.gr) { const hx = x0 + DB * CS * z, hy = yb - DB * SN * z; pen.line(g, [[hx, hy], [hx, yb]], 'rgba(160,58,148,.55)', 2, [5, 5]); pen.chip(g, '2.4 m', hx - (small ? 4 : 0), yb - .75 * z, fs, {c: GRAV, W: w}); }
      brick(g, bx, by, z1, -SL);
      const ar = small ? 3.6 : 5.6, un = [CS, -SN], N = [-SN, -CS], len = .95 * z;
      if (!done && !hold) { const o = .55 * z; pen.arrow(g, bx + N[0] * o, by + N[1] * o, bx + N[0] * o + un[0] * dir * len * .9, by + N[1] * o + un[1] * dir * len * .9, GO, ar); if (!ui.no) pen.text(g, '가는 방향', bx + N[0] * (o + (small ? 17 : 26)) + un[0] * dir * len * .5, by + N[1] * (o + (small ? 17 : 26)) + un[1] * dir * len * .5, small ? 13 : fs - 1, {c: GO, w: 600}); }
      if (ui.gr) { pen.arrow(g, mx, my, mx, my + len, GRAV, ar); pen.text(g, '중력', mx + (small ? 17 : 26), my + len * .86, fs, {c: GRAV, w: 600}); }
      if (ui.fr && s.f && !done) { const o = .27 * z1; pen.arrow(g, mx - un[0] * dir * o, my - un[1] * dir * o, mx - un[0] * dir * (o + len * .75), my - un[1] * dir * (o + len * .75), RUB, ar); pen.text(g, '마찰력', min(w - (small ? 24 : 30), mx - un[0] * dir * (o + len * .75) + (dir > 0 ? -10 : 14)), my - un[1] * dir * (o + len * .75) + (dir > 0 ? -16 : -14) * (small ? .8 : 1), fs, {c: RUBT, w: 600}); }
      if (ui.no) { pen.arrow(g, mx, my, mx + N[0] * len * 1.15, my + N[1] * len * 1.15, NORM, ar); pen.text(g, small ? '받치는 힘' : '판자가 받치는 힘', mx + N[0] * len * 1.15 - (small ? 4 : 10), my + N[1] * len * 1.15 - (small ? 9 : 14), fs, {c: NORM, w: 600}); }
      if (ui.v) {
        const c = '#1b4e9e';
        pen.chip(g, `떠날 때 ${num(T.v0, 1)} m/s${done ? `, 돌아와서 ${num(T.v1, 1)} m/s` : ''}`, x0 + (small ? 40 : 20), yb + (small ? 9 : 18), small ? 13 : fs, {c, W: w, al: small ? 'center' : 'left'});
      }
      if (ui.tab) {
        const rows = [['중력', Wg(L), GRAV], ['마찰력', Wf(s), RUBT], ['받치는 힘', 0, NORM]], R = ui.tab === 1 ? [['올라갈 때', -s.f * min(L, DB), RUBT], ['내려올 때', -s.f * max(0, L - DB), RUBT]] : ui.tab === 2 ? [rows[0]] : rows;
        tally(g, m, small ? 6 : A.x0 + 10, small ? 6 : A.y0 + 12, small ? 150 : clamp((w - A.x0) * .37, 220, 280), R, ui.tab === 1 ? '마찰력이 한 일' : '지금까지 한 일');
      }
    },
  };

  /* ── 3. 얼음 위의 요트: 자리마다 바람의 힘이 다르다 ── */
  const MI = 50, VI = 1, FT = 12, FB = -10, segs = s => M.exampleSegs(s.F1, s.F3), K0 = MI * VI * VI / 2;
  const W3 = s => M.areaTo(segs(s), 6), P3 = s => M.parts(segs(s), 6), run3 = s => cache(`c${s.F1},${s.F3}`, () => M.motion(segs(s), MI, VI, 6, 240));
  const geo3 = m => {
    const {w, h, A, small} = m, W = w - A.x0, z = (W - (small ? 80 : 176)) / 6, yb = A.y0 + (h - A.y0) * (small ? .43 : .46), g0 = yb + (small ? 20 : 40), k = (h - g0 - (small ? 8 : 16)) / (FT - FB + (small ? 1 : .6));
    return {z, yb, x0: A.x0 + (small ? 38 : 88), k, y0: g0 + FT * k};
  };
  const lake = (g, w, h, m, yb) => {
    const {A, small} = m;
    pen.fade(g, 0, 0, w, yb, '#cfe2f3', '#f3f8fc');
    g.beginPath(); g.moveTo(0, yb);
    for (let i = 0; i <= 12; i++) g.lineTo(w * i / 12, yb - (small ? 14 : 34) - (i % 2 ? (small ? 12 : 34) : 0) - (i % 3) * (small ? 5 : 12));
    g.lineTo(w, yb); g.fillStyle = '#dce9f3'; g.fill();
    for (let i = 0; i < (small ? 12 : 20); i++) {
      const x = w * (i + .3 + .4 * ((i * 37) % 10) / 10) / (small ? 12 : 20), q = (small ? 13 : 30) * (.7 + ((i * 53) % 10) / 22);
      pen.area(g, [[x - q * .36, yb - 1], [x, yb - q], [x + q * .36, yb - 1]], '#a9c4b8');
      pen.area(g, [[x - q * .16, yb - q * .55], [x, yb - q], [x + q * .16, yb - q * .55]], '#fff');
    }
    pen.fade(g, 0, yb, w, small ? 16 : 32, '#bfdcf0', '#e6f2fa');
    for (let i = 0; i < 9; i++) pen.line(g, [[w * (i + .2) / 9, yb + (small ? 5 : 10) + (i % 3) * (small ? 3 : 6)], [w * (i + .2) / 9 + (small ? 14 : 40), yb + (small ? 5 : 10) + (i % 3) * (small ? 3 : 6)]], 'rgba(255,255,255,.8)', small ? 1.2 : 2);
    g.fillStyle = '#fff'; g.fillRect(0, yb + (small ? 16 : 32), w, h);
    veil(g, m, h, '249,252,254');
  };
  const yacht = (g, x, y, z, F, t) => at(g, x, y, z, 0, () => {
    const b = clamp(F / 12, -1, 1);
    oval(g, 0, .01, .7, .035, 'rgba(40,80,120,.18)');
    pen.line(g, [[.02, -.24], [.02, -1.72]], '#8a6b45', .035);
    /* 돛: 바람이 미는 쪽으로 부푼다 */
    const d = b < 0 ? -1 : 1, q = .16 + .66 * Math.pow(abs(b), .7), sail = (k, e) => { g.beginPath(); g.moveTo(.02, -1.66 + e); g.quadraticCurveTo(.02 + d * q * 1.9 * k, -1.02, .02 + d * .1, -.42 - e * .5); g.lineTo(.02, -.42 - e * .5); g.closePath(); };
    sail(1, 0); g.fillStyle = '#e0604f'; g.fill();
    sail(.68, .12); g.fillStyle = '#fff'; g.fill();
    sail(.36, .24); g.fillStyle = '#f0b84a'; g.fill();
    pen.area(g, [[.02, -1.72], [.02 + .2 * sign3(F) * min(1, abs(F) / 4 + .15), -1.67 + .02 * sin(t * 9)], [.02, -1.6]], '#e3a53d');
    /* 아이 */
    pen.line(g, [[-.3, -.24], [-.27, -.52]], '#3f78b5', .2);
    pen.line(g, [[-.27, -.5], [-.06, -.4], [.0, -.5]], '#3f78b5', .075);
    pen.dot(g, -.25, -.72, .105, '#efc4a0');
    g.beginPath(); g.arc(-.25, -.745, .115, PI * .95, PI * 2.05); g.closePath(); g.fillStyle = '#c23a2b'; g.fill();
    pen.dot(g, -.25, -.865, .032, '#fff');
    pen.dot(g, -.19, -.715, .014, '#26313b');
    pen.line(g, [[-.33, -.61], [-.18, -.6]], '#f0c04c', .055);
    /* 배와 날 */
    pen.area(g, [[-.66, -.3], [.7, -.24], [.56, -.1], [-.58, -.1]], '#2f6fa8');
    pen.area(g, [[-.66, -.3], [.7, -.24], [.68, -.2], [-.65, -.25]], '#5f9bd0');
    for (const a of [-.42, .4]) { pen.line(g, [[a, -.1], [a, -.03]], '#5d6b77', .035); pen.line(g, [[a - .15, -.015], [a + .17, -.015]], '#46596a', .03); }
  });
  const sign3 = v => (v < 0 ? -1 : 1);
  /* 바람: 자리마다 그 힘만큼 긴 줄 */
  const gale = (g, m, G, X, S) => {
    const {small} = m, c = G.z * .5;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) {
      const x = -.1 + i * .5 + (r % 2) * .25, F = M.forceAt(S, clamp(x, 0, 6));
      if (x > 6.1 || abs(F) < .3) continue;
      const q = still ? .5 : ((m.t * F * .16 + i * .37 + r * .61) % 1 + 1) % 1, L = c * min(1.1, abs(F) / 9), y = G.yb - (small ? [18, 46, 74] : [44, 112, 176])[r], a = X(x) + (q - .5) * c, d = sign3(F), col = F > 0 ? '60,120,190' : '200,80,65', al = .6 * sin(PI * q) + .12;
      pen.line(g, [[a - d * L / 2, y], [a + d * L / 2, y]], `rgba(${col},${al})`, small ? 1.6 : 2.6);
      pen.area(g, [[a + d * (L / 2 + (small ? 5 : 8)), y], [a + d * L / 2, y - (small ? 3 : 5)], [a + d * L / 2, y + (small ? 3 : 5)]], `rgba(${col},${al})`);
    }
  };
  const chart = (g, m, G, X, S, x1, o) => {
    const {small, fs, w, h, s} = m, Y = F => G.y0 - F * G.k, fr = min(6, x1);
    for (let i = 0; i <= 6; i++) pen.line(g, [[X(i), Y(FT)], [X(i), Y(FB)]], '#edf1f4', 1.4);
    if (o.cut) {
      M.riemann(S, 0, 6, o.cut).strips.forEach(q => { const H = q.F * G.k, gp = o.cut > .3 ? 1.4 : .5; if (abs(H) > .3) pen.box(g, X(q.s) + gp / 2, H > 0 ? G.y0 - H : G.y0, max(.5, q.w * G.z - gp), abs(H), 0, H > 0 ? '#9fd4b2' : '#efaea4'); });
    } else if (fr > 0) {
      for (const q of S) {
        if (fr <= q.s0) break;
        const b = min(fr, q.s1), f = q.F0 + (q.F1 - q.F0) * (b - q.s0) / (q.s1 - q.s0);
        if (o.only === 1 && q.s0 >= 4) continue;
        pen.area(g, [[X(q.s0), G.y0], [X(q.s0), Y(q.F0)], [X(b), Y(f)], [X(b), G.y0]], (q.F0 + f) / 2 >= 0 ? (o.dimP ? '#e2f1e7' : '#bfe3cb') : '#f4c9c2');
      }
    }
    pen.line(g, [[X(0), G.y0], [X(6) + (small ? 8 : 18), G.y0]], '#8b97a2', 2);
    pen.line(g, [[X(0), Y(FT) - 2], [X(0), Y(FB)]], '#8b97a2', 2);
    const c = '#2f4a63', W = small ? 2.6 : 4;
    pen.line(g, [[X(0), Y(s.F1)], [X(2), Y(s.F1)], [X(4), G.y0]], c, W);
    pen.line(g, [[X(4), G.y0], [X(4), Y(s.F3)]], 'rgba(47,74,99,.5)', 1.6, [4, 4]);
    pen.line(g, [[X(4), Y(s.F3)], [X(6), Y(s.F3)]], c, W);
    for (let i = 2; i <= 6; i += small ? 2 : 1) pen.text(g, i + (i === 6 ? ' m' : ''), X(i), s.F3 < 0 && i >= 4 ? G.y0 - (small ? 9 : 13) : G.y0 + (small ? 11 : 15), small ? 13 : 14, {c: '#5d6b77', halo: 4});
    pen.text(g, small ? '힘' : '바람이 미는 힘', X(0) + (small ? 6 : 8), Y(FT) - (small ? 0 : 2), small ? 13 : 14, {al: 'left', c: '#5d6b77', halo: 4});
    const lab = (F, x) => pen.text(g, `${num(F)} N`, x, Y(F) + (F < 0 ? (small ? 10 : 15) : -(small ? 9 : 14)), fs, {c, w: 600, halo: 4});
    if (!(small && s.F1 > 9)) lab(s.F1, X(small ? 1.4 : s.F1 > 8 ? 1.72 : 1.1)); else lab(s.F1, X(1.5));
    if (s.F3) lab(s.F3, X(5));
    if (x1 >= 0 && !o.cut && x1 < 6) { const F = M.forceAt(S, x1); pen.line(g, [[X(x1), G.yb + 4], [X(x1), Y(F)]], 'rgba(35,48,59,.35)', 1.5, [3, 4]); pen.dot(g, X(x1), Y(F), small ? 4 : 6, c); }
  };
  const nJ = (g, v, x, y, fs, W) => pen.chip(g, `${signed(v)} J`, x, y, fs, {c: hue(v), W});
  const wind = {
    k: '넓이', nick: '바람에 달리는 얼음 요트', s: {F1: 8, F3: -4}, b: {F1: 8, F3: -4}, act: 'F1', cols: '1fr 1fr 1.05fr 1fr',
    n: {
      F1: {i: 1, at: [0, 0], n: '처음 2 m를 미는 힘', u: 'N', min: 0, max: FT, step: 1, c: PULL},
      F3: {i: 1, at: [0, 1], n: '마지막 2 m의 힘', u: 'N', min: FB, max: 4, step: 1, c: '#8a6b45', tag: () => ''},
      P: {at: [1, 0], n: '들어온 에너지', u: 'J', c: IN, f: s => P3(s).pos, fmt: v => trim(v), e: s => `${s.F1} × 2 + ${s.F1} × 2 ÷ 2${s.F3 > 0 ? ` + ${s.F3} × 2` : ''}`, plain: 1, tag: () => ''},
      N: {at: [1, 1], n: '빠져나간 에너지', u: 'J', c: OUT, f: s => P3(s).neg, fmt: v => trim(v), e: s => (s.F3 < 0 ? `${-s.F3} × 2` : '맞바람이 없어요'), plain: 1, tag: () => ''},
      W: {at: [2, .5], n: '바람이 한 일', u: 'J', c: IN, col: s => hue(W3(s)), f: W3, fmt: v => trim(v), e: s => `${tint(IN, trim(P3(s).pos))} − ${tint(OUT, trim(P3(s).neg))}`, tag: () => '', lo: () => -20, hi: () => 46},
      v: {at: [3, .5], n: '6 m에서의 속력', u: 'm/s', d: 2, c: GO, f: s => M.speedAt(segs(s), MI, VI, 6), e: s => `에너지 ${K0} J에서 ${num(K0 + W3(s))} J로`, plain: 1, tag: () => '', lo: () => 0},
    },
    l: [['F1', 'P', '축 위의 넓이'], ['F3', 'N', '축 아래의 넓이'], ['P', 'W'], ['N', 'W'], ['W', 'v', '받은 만큼']],
    steps: [
      {
        k: '예상', h: '밀던 바람이 맞바람이 돼요.<br>요트는 어디에서 가장 빠를까요?', p: '아래 그래프가 자리마다 바람이 미는 힘이에요. 2 m까지 세게, 4 m까지 점점 약하게 밀고, 그 뒤로는 앞에서 불어요.',
        s: {F1: 8, F3: -4}, show: [], fix: 1, lit: ['F1', 'F3'], ui: {wait: 1}, ask: ['2 m, 바람이 가장 셀 때', '4 m, 바람이 멎는 곳', '6 m, 마지막'], ok: 1,
        a: {h: '4 m에서 가장 빨라요', show: [], ui: {sp: 1, peak: 1}, p: ['바람이 약해져도 뒤에서 미는 동안에는 에너지가 계속 들어와요. 2 m 뒤에도 조금씩 더 빨라졌어요.', '맞아요. 약해지더라도 뒤에서 미는 동안에는 에너지가 계속 들어와요. 맞바람이 불기 시작하면 줄어들고요.', '4 m부터는 맞바람이 에너지를 빼앗아서 느려져요. 그 전까지는 바람이 약해져도 계속 빨라졌어요.']},
        go: '에너지를 어떻게 셀까요?',
      },
      {
        k: '잘게 나누기', h: '짧게 나누면<br>띠 하나가 힘 × 거리예요', p: '힘이 계속 변해서 한 번에 곱할 수 없어요. 짧은 구간마다 곱해서 더해요. 잘게 나눌수록 띠를 더한 값이 <b>그래프 아래 넓이</b>에 다가가요.',
        s: {F1: 8, F3: -4}, show: [], lit: ['F1', 'F3'], fix: 1, ui: {cut: 1, wait: 1},
      },
      {
        k: '들어온 일', h: '축 위의 넓이는<br>들어온 에너지예요', p: '처음 2 m는 직사각형 8 × 2 = 16 J, 다음 2 m는 삼각형이라 절반인 8 J이에요. 4 m까지 24 J을 받았어요.',
        s: {F1: 8, F3: -4}, show: ['P'], lit: ['F1', 'P'], fix: ['F3'], ui: {pc: 1, to: 4},
      },
      {
        k: '빼기', h: '축 아래의 넓이는<br>빠져나간 에너지예요', p: '맞바람은 가는 방향의 반대로 밀어요. 마지막 2 m 동안 4 × 2 = 8 J을 빼앗겨서, 모두 더하면 16 J이에요.',
        s: {F1: 8, F3: -4}, show: ['P', 'N', 'W'], lit: ['F3', 'N', 'P', 'W'], ui: {pc: 2},
      },
      {
        k: '합치기', h: '넓이를 모두 더한 만큼<br>요트의 에너지가 늘어요', p: '1 m/s로 떠난 50 kg 요트는 처음에 25 J을 갖고 있었어요. 16 J을 받아 41 J이 되었으니 1.28 m/s로 빨라졌어요.',
        s: {F1: 8, F3: -4}, ui: {sp: 1, sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const v = W3(s); return abs(v) < .01 ? '위아래 넓이가 같아서<br>처음 속력으로 돌아왔어요' : v > 0 ? `넓이를 더하면 ${trim(v)} J,<br>요트가 빨라졌어요` : `넓이를 더하면 ${trim(v).replace('-', '−')} J,<br>요트가 느려졌어요`; },
        p: '그래프의 손잡이를 위아래로 끌어 바람을 바꿔 보세요. <b>일 = F-s 그래프 아래 넓이</b>, 축 아래는 빼요.', ui: {sp: 1, sum: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '6 m를 가는 동안<br>이 힘이 한 일은 얼마일까요?', p: '2 m까지 10 N, 4 m까지 10 N에서 0으로 고르게 줄고, 6 m까지 −5 N이에요.',
            s: {F1: 10, F3: -5}, b: {F1: 10, F3: -5}, show: [], fix: 1, ui: {wait: 1}, after: {wait: 0, pc: 2}, then: m => { m.t = 0; }, ask: ['20 J', '30 J', '40 J'], ok: 0,
            yes: '맞았어요. 20 J이에요', yp: '직사각형 20 J, 삼각형 10 J, 축 아래 직사각형 −10 J이에요. 4 m에서 30 J까지 늘었다가 20 J이 돼요.',
            why: ['', '4 m까지만 더했어요. 마지막 2 m 동안에는 어떤 힘을 받나요?', '축 아래의 넓이까지 더했어요. 가는 방향의 반대로 민 힘은 에너지를 넣었을까요?'],
          },
          {
            h: '6 m에서 처음 속력이 되도록<br>맞바람을 맞춰 보세요', p: '처음 2 m를 6 N으로 밀고 4 m까지 고르게 줄어요. 그래프의 마지막 구간을 끌어 내려 보세요.',
            s: {F1: 6, F3: -2}, b: {F1: 6, F3: -2}, act: 'F3', show: [], fix: ['F1'], ui: {wait: 1, k: 3}, btn: '달려 보기', throw: m => run3(m.s).T / 1.5 + .2, after: {pc: 2, k: 0},
            ok: m => abs(W3(m.s)) < .5, yes: '맞았어요. −9 N이에요', yp: '들어온 에너지가 12 + 6 = 18 J이에요. 2 m 동안 18 J을 도로 빼앗으려면 9 N이어야 해요.',
            no: ({s}) => `${num(18)} J이 들어왔는데 ${s.F3 < 0 ? `${num(-2 * s.F3)} J만 빠져나갔어요` : '빠져나간 에너지가 없어요'}. ${W3(s) > 0 ? '축 아래 넓이를 더 키워 보세요.' : '축 아래 넓이를 줄여 보세요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      return knobs3(m, geo3(m)).map(([id, x, y]) => ({id, x, y, r: m.small ? 24 : 34}));
    },
    pull(m, id, x, y) { const G = geo3(m), v = round((G.y0 - y) / G.k); m.set(id === 'F1' ? {F1: clamp(v, 0, FT)} : {F3: clamp(v, FB, 4)}, id); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo3(m), X = x => G.x0 + x * G.z, S = segs(s), R = run3(s), rate = 1.5, end = ui.to || 6, T = M.timeAt(R, end);
      const e = ui.wait === 1 || m.hold ? 0 : ui.wait === 0 ? min(m.t * rate, T) : still ? T : min(m.t * rate % (T + 2.6), T), p = M.posAt(R, e), fin = e >= T - 1e-6;
      lake(g, w, h, m, G.yb);
      gale(g, m, G, X, S);
      if (ui.cut) {
        const list = [1, .5, .1], i = still ? 2 : floor(m.t / 2.4) % 3;
        chart(g, m, G, X, S, 6, {cut: list[i]});
        list.forEach((d, j) => {
          const on = j <= i, x = X(small ? .55 : .7) + j * (small ? 66 : 116), y = G.y0 + (small ? 24 : 50);
          if (small) { pen.text(g, `${d} m씩`, x, y, 13, {c: j === i ? C.ink : C.soft, w: j === i ? 600 : 400, halo: 4}); pen.text(g, on ? `${trim(M.riemann(S, 0, 6, d).sum)} J` : '?', x, y + 17, 13.5, {c: j === i ? IN : C.soft, w: 600, halo: 4}); }
          else { pen.box(g, x - 50, y - 27, 100, 56, 9, j === i ? '#e4f4e9' : '#f4f7f9'); pen.text(g, `${d} m씩`, x, y - 12, 15, {c: C.soft, halo: 0}); pen.text(g, on ? `${trim(M.riemann(S, 0, 6, d).sum)} J` : '?', x, y + 12, 18, {c: j === i ? IN : C.soft, w: 600, halo: 0}); }
        });
      } else chart(g, m, G, X, S, ui.peak || (ui.wait && !ui.pc) || m.hold ? (ui.peak ? p : -1) : p, {});
      if (ui.peak && fin) { pen.line(g, [[X(4), G.yb - (small ? 60 : 128)], [X(4), G.yb]], GO, 2, [4, 4]); pen.chip(g, `가장 빨라요, ${num(M.speedAt(S, MI, VI, 4), 2)} m/s`, X(4), G.yb - (small ? 66 : 140), fs, {c: GO, W: w}); }
      if (ui.pc || ui.sum) {
        const a = [[0, 2, s.F1 * 2, .9, s.F1 / 2], [2, 4, s.F1, 2.62, s.F1 / 3], [4, 6, s.F3 * 2, 5, s.F3 / 2]];
        for (const [q, r, v, x, F] of a) if (p >= r - 1e-6 && abs(v) > .1) {
          const tall = abs(F) * 2 * G.k > (small ? 26 : 40);
          pen.text(g, `${signed(v)} J`, X(x), tall ? G.y0 - F * G.k : v < 0 ? G.y0 - 2 * F * G.k + (small ? 26 : 38) : G.y0 - (small ? 8 : 12), fs, {c: hue(v), w: 600, halo: 4});
        }
      }
      if (ui.sp && !m.hold) for (let u = 0; u <= e + 1e-6; u += .5) pen.dot(g, X(M.posAt(R, u)), G.yb + (small ? 8 : 15), small ? 2.6 : 4.4, GO);
      yacht(g, X(p), G.yb + (small ? 1 : 2), G.z * (small ? .92 : .95), M.forceAt(S, min(p, 5.999)), m.t);
      if (ui.sp && !(ui.peak && fin)) {
        const v = M.speedAt(S, MI, VI, p), L = v * (small ? 26 : 50), y = G.yb - .2 * G.z, x = X(p) + .72 * G.z * .95;
        pen.arrow(g, x, y, min(w - 4, x + L), y, GO, small ? 4 : 6);
        pen.chip(g, `${num(v, 2)} m/s`, X(p) + G.z * (p > 5 ? -.95 : .72), G.yb - .78 * G.z, fs, {al: p > 5 ? 'right' : 'left', c: '#1b4e9e', W: w});
      }
      if (ui.k) {
        const q = knobs3(m, G);
        for (const [id, x, y] of q) pen.knob(g, x, y, id === 'F1' ? PULL : '#8a6b45', 'y', m.hot === id || m.hold === id, small ? 10 : 13);
      }
    },
  };
  const knobs3 = (m, G) => { const a = [['F1', G.x0 + (m.small ? .55 : .5) * G.z, G.y0 - m.s.F1 * G.k], ['F3', G.x0 + 5.6 * G.z, G.y0 - m.s.F3 * G.k]]; return m.ui.k === 3 ? a.slice(1) : a; };

  /* ── 4. 벽에 건 용수철: 1 cm 마다 2 N (200 N/m) ── */
  const KS = 200, F4 = c => M.springForce(KS, c / 100), W4 = s => M.springWork(KS, s.a / 100, s.c / 100), REST = .17;
  const geo4 = m => {
    const {w, h, A, small} = m, W = w - A.x0, wx = A.x0 + (small ? 14 : 34), k = (W - (small ? 100 : 230)) / (REST + .4), y = A.y0 + (small ? 34 : 78), g0 = y + (small ? 40 : 84);
    return {wx, k, y, x0: wx + REST * k, y0: h - (small ? 20 : 34), f: (h - (small ? 20 : 34) - g0) / 80};
  };
  const coil = (g, x0, x1, y, r, n, W) => {
    const p = [[x0, y]], a = x0 + r * .7, b = x1 - r * .7;
    for (let i = 0; i <= n * 24; i++) { const u = i / (n * 24), t = u * n * 2 * PI; p.push([mix(a, b, u) + sin(t) * r * .32, y - cos(t + PI / 2) * r]); }
    p.push([x1, y]);
    pen.line(g, p, '#66757f', W);
    pen.line(g, p.map(q => [q[0] - W * .16, q[1] - W * .2]), 'rgba(255,255,255,.55)', W * .28);
  };
  const fist = (g, x, y, z) => at(g, x, y, z, 0, () => {
    pen.area(g, [[34, -20], [190, -34], [190, 40], [34, 22]], '#efc4a0');
    pen.area(g, [[96, -28], [190, -40], [190, 48], [96, 30]], '#e08a3c');
    pen.area(g, [[96, -28], [110, -30], [110, 33], [96, 30]], '#c97327');
    pen.box(g, -5, -42, 12, 84, 6, '#33414e');
    pen.box(g, 0, -27, 46, 54, 20, '#efc4a0');
    for (let i = 0; i < 4; i++) pen.box(g, -12, -26 + i * 13, 34, 13, 6.5, i % 2 ? '#eabb94' : '#f1c9a7');
    pen.line(g, [[36, -20], [14, -32], [0, -33]], '#e6b48a', 12);
  });
  const spring = {
    k: '용수철', nick: '벽에 건 용수철', s: {a: 20, c: 40}, b: {a: 20, c: 40}, act: 'c', cols: '1.05fr 1.1fr 1.25fr',
    n: {
      a: {i: 1, at: [0, 0], n: '처음 늘어나 있던 길이', u: 'cm', min: 0, max: 20, step: 5, c: LONG, tag: () => ''},
      c: {i: 1, at: [0, 1], n: '나중 늘어난 길이', u: 'cm', min: 20, max: 40, step: 5, x0: 20, c: C.orange, t: C.orangeT, tag: () => ''},
      Fa: {at: [1, 0], n: '처음에 당기는 힘', u: 'N', c: LONG, f: s => F4(s.a), e: s => `200 N/m × ${tint(LONG, trim(s.a / 100, 2) + ' m')}`, plain: 1, tag: () => ''},
      Fc: {at: [1, 1], n: '끝에 당기는 힘', u: 'N', c: C.orange, t: C.orangeT, f: s => F4(s.c), e: s => `200 N/m × ${tint(C.orangeT, trim(s.c / 100, 2) + ' m')}`, plain: 1, tag: () => ''},
      W: {at: [2, .5], n: '손이 한 일', u: 'J', c: IN, f: W4, fmt: v => trim(v, 2), e: s => `(${tint(LONG, num(F4(s.a)))} + ${tint(C.orangeT, num(F4(s.c)))}) ÷ 2 × ${trim((s.c - s.a) / 100, 2)} m`, tag: () => '', lo: () => 0, hi: () => 17},
    },
    l: [['a', 'Fa', '1 cm마다 2 N씩'], ['c', 'Fc'], ['Fa', 'W', '넓이를 구해요'], ['Fc', 'W']],
    steps: [
      {
        k: '예상', h: '처음 20 cm는 4 J이에요.<br>20 cm 더 늘이면 얼마일까요?', p: '벽에 건 용수철을 천천히 당겨요. 처음에도 20 cm, 다음에도 20 cm를 똑같이 늘여요.',
        s: {a: 20, c: 40}, show: [], lit: [], fix: 1, ui: {stay: 20, first: 1}, ask: ['4 J, 똑같다', '4 J보다 많다', '4 J보다 적다'], ok: 1,
        a: {h: '세 배인 12 J이 들어요', show: ['W'], ui: {go: 1, first: 1, J: 1}, p: ['늘인 길이는 같아도 당기는 힘이 달라요. 많이 늘어날수록 용수철이 더 세게 버텨요.', '맞아요. 많이 늘어날수록 용수철이 더 세게 버텨서 같은 20 cm에도 힘이 더 들어요.', '많이 늘어날수록 용수철은 더 세게 버텨요. 그래서 같은 20 cm에도 힘이 더 들어요.']},
        go: '왜 세 배일까요?',
      },
      {
        k: '힘', h: '1 cm 늘어날 때마다<br>힘이 2 N씩 커져요', p: '20 cm에서는 40 N, 40 cm에서는 80 N으로 당겨야 해요. 힘이 늘어난 길이에 비례해서 그래프가 곧은 선이에요. <b>F = kx</b>',
        s: {a: 20, c: 40}, show: ['Fa', 'Fc'], lit: ['a', 'c', 'Fa', 'Fc'], fix: 1, ui: {go: 1, line: 1},
      },
      {
        k: '넓이', h: '한 일은 선 아래의<br>사다리꼴 넓이예요', p: '힘이 40 N에서 80 N까지 고르게 커지니 평균 60 N으로 0.2 m를 당긴 셈이에요. 60 × 0.2 = 12 J이에요.',
        s: {a: 20, c: 40}, ui: {go: 1, avg: 1, J: 1},
      },
      {
        k: '저장', h: '처음부터 늘이면 삼각형,<br>그만큼 용수철에 저장돼요', p: '40 cm까지는 80 × 0.4 ÷ 2 = 16 J이에요. 이것이 <b>탄성 퍼텐셜 에너지</b> ½kx²이고, 놓아 주면 그대로 돌려줘요.',
        s: {a: 0, c: 40}, b: {a: 0}, ui: {go: 1, J: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.a === s.c ? '늘어난 길이가 그대로면<br>일은 0이에요' : `${s.a} cm에서 ${s.c} cm까지<br>${trim(W4(s), 2)} J을 일했어요`), p: '그래프의 두 손잡이를 끌어 처음과 나중 길이를 바꿔 보세요. <b>W = ½kx₂² − ½kx₁²</b>', ui: {go: 1, J: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '10 cm에서 30 cm까지 늘이면<br>일은 얼마일까요?', p: '이미 10 cm 늘어나 있는 용수철을 천천히 당겨요. 용수철 상수는 200 N/m예요. 힘은 20 N에서 60 N까지 커져요.',
            s: {a: 10, c: 30}, b: {a: 10, c: 30}, show: [], fix: 1, ui: {stay: 10, line: 1}, after: {stay: 0, go: 1, J: 1}, then: m => { m.t = 0; }, ask: ['4 J', '8 J', '9 J', '12 J'], ok: 1,
            yes: '맞았어요. 8 J이에요', yp: '평균 40 N으로 0.2 m를 당겼어요. 40 × 0.2 = 8 J이에요.',
            why: ['늘인 길이 0.2 m만 ½kx²에 넣은 값이에요. 처음부터 20 N의 힘이 들었어요.', '', '처음부터 30 cm까지 늘인 일이에요. 10 cm는 이미 늘어나 있었어요.', '내내 60 N으로 당긴 것으로 셌어요. 처음에는 20 N이었어요.'],
          },
          {
            h: '늘어난 길이가 2배가 되면<br>저장된 에너지는 몇 배일까요?', p: '늘어나지 않은 용수철을 한 번은 20 cm, 한 번은 40 cm까지 늘였어요.',
            s: {a: 0, c: 40}, b: {a: 0, c: 20}, show: [], fix: 1, ui: {stay: 40, half: 1}, after: {half: 2, stay: 0, go: 1, J: 1}, then: m => { m.t = 0; }, ask: ['2배', '4배', '8배'], ok: 1,
            yes: '맞았어요. 4배예요', yp: '밑변도 2배, 높이인 힘도 2배라서 삼각형의 넓이는 4배예요. 4 J이 16 J이 돼요.',
            why: ['길이만 2배가 된 것이 아니에요. 끝에 당기는 힘도 커졌어요.', '', '삼각형의 밑변과 높이가 각각 몇 배가 되었는지 세어 보세요.'],
          },
          {
            h: '용수철에 꼭 9 J을<br>저장해 보세요', p: '늘어나지 않은 용수철이에요. 손이나 막대로 얼마나 늘일지 정하고 당겨 보세요.',
            s: {a: 0, c: 20}, b: {a: 0, c: 20}, show: [], fix: ['a'], ui: {stay: -1, k: 4, line: 1}, btn: '이만큼 늘이기', after: {k: 0, J: 1, go: 1, stay: 0}, then: m => { m.t = 0; },
            ok: m => m.s.c === 30, yes: '맞았어요. 30 cm예요', yp: '½ × 200 × 0.3² = 9 J이에요. 60 N까지 당긴 삼각형의 넓이와 같아요.',
            no: ({s}) => `${trim(W4(s), 2)} J이 저장돼요. ${W4(s) < 9 ? '더 늘여 보세요.' : '조금 덜 늘여 보세요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo4(m), X = c => G.x0 + c / 100 * G.k, r = m.small ? 26 : 36, k = [{id: 'a', x: X(m.s.a), y: G.y0 - F4(m.s.a) * G.f, r}, {id: 'c', x: X(m.s.c), y: G.y0 - F4(m.s.c) * G.f, r}];
      return m.ui.k === 4 ? [{id: 'c', x: X(m.s.c) + (m.small ? 14 : 26), y: G.y, r: m.small ? 34 : 60}, k[1]] : k;
    },
    pull(m, id, x) { const G = geo4(m), v = round((x - G.x0) / G.k * 20) * 5; m.set(id === 'a' ? {a: clamp(v, 0, 20)} : {c: clamp(v, 20, 40)}, id); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo4(m), X = c => G.x0 + c / 100 * G.k, Y = F => G.y0 - F * G.f;
      /* 체육실의 벽 */
      pen.fade(g, 0, 0, w, h, '#eee9f6', '#fbfafd');
      const sy = G.y - (small ? 30 : 66), W = w - A.x0;
      pen.box(g, A.x0 - 60, sy, W + 60, small ? 60 : 132, 0, '#e3dbef');
      veil(g, m, h, '247,245,251');
      /* 지금 늘어난 길이 */
      const span = s.c - s.a, u = m.hold ? 1 : ui.stay ? 0 : still ? 1 : clamp((m.t % 4.6) / 2.4, 0, 1), k = u * u * (3 - 2 * u), x = ui.stay ? (ui.stay < 0 ? s.c : ui.stay) : s.a + span * k, F = F4(x), done = u >= 1;
      /* 벽걸이, 용수철, 손 */
      const z = small ? .56 : 1;
      pen.box(g, G.wx - (small ? 14 : 34), sy, small ? 14 : 34, small ? 60 : 132, 0, '#b9a9d2');
      pen.box(g, G.wx - 2, G.y - 26 * z, 10 * z, 52 * z, 3, '#6d5f86');
      coil(g, G.wx + 6 * z, X(x), G.y, 24 * z, 9, small ? 3 : 5.4);
      fist(g, X(x) + 5 * z, G.y, z);
      if (ui.go || ui.line || ui.k) { const L = F * (small ? .55 : 1.15), hx = X(x) + 34 * z; pen.arrow(g, hx, G.y, min(w - 6, hx + L), G.y, PULL, small ? 4 : 6.5); pen.chip(g, `${num(F)} N`, hx + (small ? 8 : 16), G.y - (small ? 24 : 46), fs, {c: PULL, W: w}); }
      /* 힘-길이 그래프 */
      const lim = small ? 13 : 14;
      for (let i = 0; i <= 40; i += 10) { pen.line(g, [[X(i), Y(80)], [X(i), G.y0]], '#e6e2ee', 1.4); pen.text(g, i + (i === 40 ? ' cm' : ''), X(i), G.y0 + (small ? 10 : 17), lim, {c: '#5d6b77', halo: 0}); }
      if (ui.first || ui.half) { pen.area(g, [[X(0), Y(0)], [X(20), Y(40)], [X(20), Y(0)]], ui.half ? '#d9dfe6' : '#d5dbe2'); pen.text(g, '4 J', X(13.6), Y(11), fs, {c: '#4f5c68', w: 600, halo: 0}); }
      if (ui.J && x > s.a) pen.area(g, [[X(s.a), Y(0)], [X(s.a), Y(F4(s.a))], [X(x), Y(F)], [X(x), Y(0)]], ui.half ? 'rgba(143,207,165,.6)' : '#bfe3cb');
      if (ui.half === 1) pen.area(g, [[X(20), Y(0)], [X(20), Y(40)], [X(40), Y(80)], [X(40), Y(0)]], '#eceff2');
      if (ui.half === 1) pen.text(g, '?', X(31), Y(26), small ? 20 : 30, {c: '#8b97a2', w: 600, halo: 0});
      if (ui.first && !ui.J) { pen.area(g, [[X(20), Y(0)], [X(20), Y(40)], [X(40), Y(80)], [X(40), Y(0)]], '#efeaf5'); pen.text(g, '?', X(31), Y(26), small ? 20 : 30, {c: '#8b7fa3', w: 600, halo: 0}); }
      if (ui.avg) { const f = (F4(s.a) + F4(s.c)) / 2; pen.line(g, [[X(s.a), Y(f)], [X(s.c), Y(f)]], '#1b6a40', small ? 2 : 3, [7, 5]); pen.chip(g, `평균 ${num(f)} N`, X(s.a) - (small ? 6 : 12), Y(f), fs, {al: 'right', c: '#1b6a40', W: w}); }
      pen.line(g, [[X(0), G.y0], [X(40) + (small ? 8 : 20), G.y0]], '#8b97a2', 2);
      pen.line(g, [[X(0), Y(80)], [X(0), G.y0]], '#8b97a2', 2);
      pen.line(g, [[X(0), G.y0], [X(40), Y(80)]], '#2f4a63', small ? 2.4 : 3.6);
      pen.text(g, '당기는 힘', X(0) - (small ? 4 : 10), Y(80) + (small ? 6 : 8), lim, {al: small ? 'left' : 'right', c: '#5d6b77', halo: 4});
      if (!ui.first || ui.go) {
        pen.line(g, [[X(x), G.y + (small ? 24 : 46)], [X(x), Y(F)]], 'rgba(35,48,59,.35)', 1.5, [3, 4]);
        if (ui.line) { pen.line(g, [[X(0), Y(F)], [X(x), Y(F)]], 'rgba(35,48,59,.35)', 1.5, [3, 4]); }
      }
      pen.dot(g, X(x), Y(F), small ? 4.5 : 7, '#2f4a63');
      if (ui.J && done && span > 0) { const mx = (s.a + s.c) / 2 + span * .12, v = W4(s); pen.text(g, `${trim(v, 2)} J`, X(s.a === 0 && s.c === 40 && ui.half ? 30 : mx), Y(F4(mx) * (ui.avg ? .3 : .42)), small ? 16 : 22, {c: IN, w: 600, halo: 4}); }
      if (ui.k) {
        if (ui.k !== 4) pen.knob(g, X(s.a), Y(F4(s.a)), LONG, 'x', m.hot === 'a' || m.hold === 'a', small ? 10 : 13);
        pen.knob(g, X(s.c), Y(F4(s.c)), C.orange, 'x', m.hot === 'c' || m.hold === 'c', small ? 10 : 13);
      }
    },
  };

  Flow.add('A2-01', {parts: [pull, slope, wind, spring]});
})();
