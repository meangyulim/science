/* X15-02 라그랑주 방정식: ① 얼음판 위의 쐐기(1 kg 토막) ② 세로축 둘레로 도는 고리와 구슬(100 g). 계산은 X15-02-model.js (g = 10 m/s²)
   쐐기는 3배 느리게, 고리도 3배 느리게 돈다. 쐐기의 자리와 거리는 같은 비율이다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X15_02, {RAD} = M;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot} = Math, TAU = 2 * PI;
  const ANG = '#7b5a2e', MASS = '#46596a', PULL = C.red, BACK = C.orange, BACKT = C.orangeT, GO = C.blue, MIXC = C.plum, HIGH = C.green, GREY = '#76838f';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, '#fdfefe'); g.restore(); };
  const force = (g, a, b, c, w = 6) => {
    const x = a[0], y = a[1], L = hypot(b[0] - x, b[1] - y); if (L < 4) return;
    const u = [(b[0] - x) / L, (b[1] - y) / L], n = [-u[1], u[0]], k = min(w * 2.5, L * .62), q = w / 2, e = w * 1.45 * min(1, k / (w * 1.6)), at = (d, s) => [x + u[0] * d + n[0] * s, y + u[1] * d + n[1] * s], P = [at(0, -q), at(L - k, -q), at(L - k, -e), at(L, 0), at(L - k, e), at(L - k, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3); pen.area(g, P, c);
  };
  const veil = (g, x0, h, c) => { if (!x0) return; const s = g.createLinearGradient(x0 - 60, 0, x0 + 30, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 59, h); g.fillStyle = s; g.fillRect(x0 - 60, 0, 90, h); };

  /* ══ 겨울 호수: 눈 덮인 언덕과 전나무. 한 번 그려 두고 쓴다 ══ */
  const kept = {};
  const lake = (g, w, h, m, y0) => {
    const q = min(2, window.devicePixelRatio || 1), k = [w, h, m.A.x0, round(y0), q].join();
    if (kept.k !== k) {
      const c = document.createElement('canvas'), o = c.getContext('2d'), x0 = m.A.x0, z = m.small ? .42 : 1; c.width = round(w * q); c.height = round(h * q); o.setTransform(q, 0, 0, q, 0, 0);
      pen.fade(o, 0, 0, w, h, '#dbe7f1', '#f4f7f8'); const P = [[x0 - 60, h]]; for (let x = x0 - 60; x <= w + 8; x += 8) P.push([x, y0 - (44 + 20 * sin(x / 120 + 1) + 10 * sin(x / 47)) * z]); P.push([w + 8, h]); pen.area(o, P, '#eef3f6');
      const tree = (x, y, s) => { pen.box(o, x - 2 * s, y - 6 * s, 4 * s, 8 * s, 1, '#8a7462'); for (const [a, b, d] of [[15, -4, -24], [12, -16, -36], [8.5, -29, -47]]) { pen.area(o, [[x - a * s, y + b * s], [x + a * s, y + b * s], [x, y + d * s]], '#93b3a6'); pen.area(o, [[x - a * s * .5, y + (b + d) / 2 * s], [x + a * s * .5, y + (b + d) / 2 * s], [x, y + d * s]], '#dfeaea'); } };
      for (const [a, s] of [[.05, .8], [.12, 1.1], [.17, .7], [.63, .7], [.86, 1], [.93, .75], [.985, 1.15]]) { const x = x0 + (w - x0) * a; tree(x, y0 - (24 + 18 * sin(x / 120 + 1)) * z, s * z); }
      pen.fade(o, 0, y0, w, max(1, h - y0), '#c9dfeb', '#e2eef4'); pen.line(o, [[0, y0], [w, y0]], '#9fc0d2', m.small ? 1.4 : 2.2); veil(o, x0, h, '251,252,252'); kept.k = k; kept.c = c;
    }
    g.drawImage(kept.c, 0, 0, w, h);
  };

  /* ══ 1. 미끄러지는 쐐기 ══ */
  const BL = .26, BH = .17, LEN = M.WAY + BL, SLOW = 3, T0 = .55, HOLD = 2.5;
  const TH = s => s.th * RAD, QA = s => M.down(TH(s), s.M), XA = s => M.back(TH(s), s.M);
  /* 자리: 가로 0 은 쐐기 왼쪽 끝의 처음 자리 */
  const geo = (m, o = {}) => {
    const {A, w, h, small} = m, pw = o.pw || 0, gap = small ? 6 : 14, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), xe = x1 - (pw ? pw + gap : 0), y0 = o.y0 ?? h - (small ? 27 : 62), top = o.top ?? A.y0 + (small ? 2 : 12), xl = o.xl ?? -.72, xr = o.xr ?? 1.62, ht = o.ht ?? 1.2, k = min((xe - x0) / (xr - xl), (y0 - top) / ht), off = x0 + ((xe - x0) - (xr - xl) * k) / 2 - xl * k;
    return {x0, x1, xe, y0, top, k, X: v => off + v * k, Y: v => y0 - v * k, q: {x: x1 - pw, y: A.y0 + (small ? 0 : 10), w: pw, h: h - A.y0 - (small ? 7 : 36)}};
  };
  /* 얼음 위의 자: 땅에 붙어 있다 */
  const ruler = (g, m, G, o = {}) => { const {small} = m, sh = o.sh || 0, a = (G.X(0) - G.x0) / G.k, b = (G.xe - G.X(0)) / G.k; for (let i = Math.ceil((-a - sh) / .2); i * .2 + sh <= b; i++) { const x = G.X(i * .2 + sh), big = i % 5 === 0; pen.line(g, [[x, G.y0 + 2], [x, G.y0 + (small ? (big ? 9 : 5) : big ? 16 : 9)]], '#7fa3b8', big ? 2 : 1.3); if (big && o.num !== 0) pen.text(g, `${i / 5}${i ? '' : ' m'}`, x, G.y0 + (small ? 17 : 29), small ? 13 : 14, {halo: 0, c: '#54788c'}); } };
  const slope = (X, th, s, n = 0) => [X + s * cos(th) + n * sin(th), LEN * sin(th) - s * sin(th) + n * cos(th)];
  const ramp = (g, m, G, X, th, mass, o = {}) => {
    const {small} = m, B = LEN * cos(th), H = LEN * sin(th), P = [[G.X(X), G.Y(0)], [G.X(X + B), G.Y(0)], [G.X(X), G.Y(H)]], w = small ? 2 : 3; g.save(); g.globalAlpha *= o.a ?? 1;
    if (o.ghost) { pen.line(g, [...P, P[0]], 'rgba(80,95,110,.6)', small ? 1.4 : 2, [6, 5]); g.restore(); return; }
    const s = g.createLinearGradient(P[0][0], P[2][1], P[1][0], P[0][1]); s.addColorStop(0, '#eacb98'); s.addColorStop(1, '#cf9f66'); g.save(); g.shadowColor = 'rgba(30,50,70,.25)'; g.shadowBlur = 7; g.shadowOffsetY = 2; pen.area(g, P, s); g.restore();
    g.save(); g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); for (let i = 1; i < 7; i++) { const y = G.Y(H * i / 7); pen.line(g, [[P[0][0], y], [P[1][0], y]], 'rgba(150,102,48,.28)', small ? 1 : 1.6); } g.restore();
    pen.line(g, [P[2], P[1]], '#9b6a35', w + 1); pen.line(g, [P[2], P[0], P[1]], '#b27f45', w);
    if (o.bolt) for (const k of [.12, .8]) { const x = G.X(X + B * k), y = G.Y(0); pen.box(g, x - (small ? 4 : 7), y - (small ? 6 : 10), small ? 8 : 14, small ? 6 : 10, 2, '#5f6c78'); pen.line(g, [[x, y - (small ? 6 : 10)], [x, y + (small ? 6 : 11)]], '#46525d', small ? 2.4 : 4); }
    if (o.m !== 0) pen.text(g, `${trim(mass, 1)} kg`, G.X(X + B * .25), G.Y(min(H * .3, .24)), small ? 13 : 16, {c: MASS, w: 600, halo: 3, hc: 'rgba(255,250,240,.85)'}); g.restore();
  };
  const crate = (g, m, G, X, q, th, o = {}) => {
    const {small} = m, [cx, cy] = slope(X, th, q + BL / 2, BH / 2), x = G.X(cx), y = G.Y(cy), w = BL * G.k, h = BH * G.k; g.save(); g.globalAlpha *= o.a ?? 1; g.translate(x, y); g.rotate(th); const c = o.c || ['#e58a76', '#c4503d', '#8f3427'], s = g.createLinearGradient(0, -h / 2, 0, h / 2); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]);
    pen.box(g, -w / 2, -h / 2, w, h, small ? 2 : 4, s); for (const k of [-.3, .3]) pen.box(g, w * k - w * .035, -h / 2, w * .07, h, 0, c[2]); g.strokeStyle = c[2]; g.lineWidth = small ? 1.2 : 2; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, small ? 2 : 4); g.stroke(); g.restore(); return [x, y];
  };
  const GR = ['#c9d0d6', '#a3adb6', '#7d8994'];
  /* 쥐고 있다가 놓고, 다 내려오면 멈춘 채 머문다. 돌려주는 t 는 진짜 시간 */
  const go = (t, T, hold = HOLD) => { if (still) return {t: T, a: 1, end: 1}; const L = T0 + T * SLOW + hold, u = t % L; return {t: clamp((u - T0) / SLOW, 0, T), a: min(1, u / .25, (L - u) / .25), end: u > T0 + T * SLOW}; };
  const tt = (th, mass, q) => sqrt(2 * q / M.down(th, mass));
  const slow = (g, m, G, y) => { if (!still) pen.text(g, '3배 느린 화면', G.xe - (m.small ? 2 : 6), y ?? m.h - (m.small ? 8 : 14), m.small ? 13 : 14, {al: 'right', halo: 0, c: '#54788c'}); };
  const mid = (X, th, q, mass) => (mass * (X + LEN * cos(th) / 3) + slope(X, th, q + BL / 2, BH / 2)[0]) / (mass + 1);

  const B1 = {th: 30, M: 1};
  const wedge = {
    k: '미끄러지는 쐐기', nick: '미끄러지는 쐐기', s: {...B1}, b: {...B1}, act: 'M', cols: '1fr 1.15fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '빗면의 각', u: '°', min: 15, max: 60, step: 5, x0: 0, c: ANG, tag: () => ''},
      M: {i: 1, at: [0, 1], n: '쐐기의 질량', u: 'kg', d: 1, min: .5, max: 10, step: .5, x0: .5, c: MASS},
      p: {at: [1, 0], n: '빗면 쪽 중력 가속도', u: 'm/s²', d: 2, fmt: v => trim(v, 2), c: PULL, f: s => M.pull(TH(s)), lo: () => 0, hi: () => 10, e: s => `10 × sin ${tint(ANG, num(s.th) + '°')}`},
      A: {at: [1, 1], n: '쐐기가 물러나는 가속도', u: 'm/s²', d: 2, fmt: v => trim(v, 2), c: BACK, t: BACKT, f: XA, lo: () => 0, hi: () => 7, e: s => `${tint(PULL, trim(M.pull(TH(s)), 2))} × cos ${num(s.th)}° ÷ (${tint(MASS, trim(s.M, 1))} + sin² ${num(s.th)}°)`},
      Q: {at: [2, .5], n: '빗면을 내려오는 가속도', u: 'm/s²', d: 2, fmt: v => trim(v, 2), c: GO, f: QA, lo: () => 0, hi: () => 14, e: s => `${tint(PULL, trim(M.pull(TH(s)), 2))} + ${tint(BACKT, trim(XA(s), 2))} × cos ${num(s.th)}°`},
    },
    l: [['th', 'p'], ['th', 'A'], ['M', 'A', '가벼울수록 잘 밀려요'], ['p', 'Q'], ['A', 'Q', '물러난 만큼 더해요']],
    steps: [
      {
        k: '예상', h: '쐐기가 뒤로 밀려나면<br>토막은 더 빨리 내려올까요?', p: '위는 얼음에 박아 둔 쐐기, 아래는 그냥 올려놓은 쐐기예요. 각은 30°, 토막도 쐐기도 1\u00a0kg이고 마찰은 없어요. 아래쪽 토막이 빗면을 다 내려오는 시간은 어떨까요?',
        s: {...B1}, show: [], lit: [], fix: 1, ui: {race: 1}, ask: ['위보다 오래 걸린다', '위와 똑같다', '위보다 짧다'],
        a: {h: '0.59초로 더 짧아요.<br>5가 아니라 8\u00a0m/s²이에요', show: ['Q'], ui: {race: 2}, p: ['쐐기가 도망가니 덜 밀릴 것 같지요. 그런데 빗면이 물러나는 만큼 토막은 빗면을 따라 더 빨리 내려와요. 이걸 힘 없이 셈해 볼까요?', '중력이 당기는 몫은 똑같아요. 그런데 빗면이 물러나는 만큼 토막은 빗면을 따라 더 빨리 내려와요. 이걸 힘 없이 셈해 볼까요?', '맞아요. 빗면이 물러나는 만큼 토막은 빗면을 따라 더 빨리 내려와요. 토막과 쐐기가 미는 힘을 몰라도 셈할 수 있을까요?']},
        go: '어떻게 셈할까요?',
      },
      {
        k: '좌표', h: '숫자 둘만 알면<br>모두의 자리가 정해져요', p: 'X는 쐐기가 바닥에서 옮겨 간 거리, q는 토막이 빗면을 내려온 거리예요. 토막은 빗면을 떠나지 않으니 다른 숫자는 필요 없어요. 이렇게 고른 숫자를 <b>일반화 좌표</b>라고 해요.',
        s: {...B1}, show: [], lit: [], fix: 1, ui: {xy: 1},
      },
      {
        k: '속도', h: '땅에서 본 토막은<br>두 속도를 합쳐서 움직여요', p: '1\u00a0m 내려온 순간, 빗면으로 4\u00a0m/s, 쐐기와 함께 뒤로 1.73\u00a0m/s예요. 합치면 2.65\u00a0m/s라서 운동 에너지는 8 + 1.5가 아니라 3.5\u00a0J이에요. −6\u00a0J이 두 좌표가 섞인 항이에요.',
        s: {...B1}, show: [], lit: [], fix: 1, ui: {vel: 1},
      },
      {
        k: 'X의 식', h: '어디에 놓아도 같은 바닥이라<br>가로 운동량이 그대로예요', p: 'L에는 X가 들어 있지 않아요. 쐐기를 옆으로 옮겨 놓아도 달라지는 것이 없으니까요. 그래서 처음의 가로 운동량 0이 지켜지고, 질량중심은 옆으로 움직이지 않아요.',
        s: {...B1}, show: ['A'], lit: ['M', 'A'], fix: 1, ui: {cm: 1},
      },
      {
        k: 'q의 식', h: '중력의 몫 5에<br>쐐기가 물러난 몫 3이 더해져요', p: '쐐기를 따라가며 본 모습이에요. 흐린 토막은 박아 둔 쐐기에서처럼 5\u00a0m/s²으로 내려와요. 진짜 토막은 빗면이 3.46\u00a0m/s²으로 물러난 몫 3.46 × cos 30° = 3만큼 앞서가요.',
        s: {...B1}, lit: ['p', 'A', 'Q'], fix: 1, ui: {ride: 1},
      },
      {
        k: '합치기', h: '높이로 잃은 5\u00a0J이<br>3.5\u00a0J과 1.5\u00a0J로 나뉘어요', p: '미는 힘을 한 번도 구하지 않고 8과 3.46\u00a0m/s²을 얻었어요. 1\u00a0m 내려온 순간의 에너지를 더해 보면 딱 맞아요. 토막과 쐐기가 서로 미는 힘 6.9\u00a0N은 이제 가속도에서 거꾸로 나와요.',
        s: {...B1}, fix: 1, ui: {sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `빗면으로 ${trim(QA(s), 1)} m/s²,<br>쐐기는 뒤로 ${trim(XA(s), 1)} m/s²`, p: '쐐기의 꼭대기를 끌면 각이 바뀌어요. 쐐기가 무거울수록 박아 둔 빗면에 가까워져요. q와 X로 한 번씩 셈하면 식이 두 개 나와요. <b>d/dt(∂L/∂q̇) − ∂L/∂q = 0</b>',
        s: {th: 45, M: 2}, b: {...B1}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '쐐기가 0.5\u00a0kg이면 토막이<br>빗면을 내려오는 가속도는?', p: '토막은 1\u00a0kg, 각은 30°, 마찰은 없어요. X의 식은 (M + m)Ẍ + mq̈ cos θ = 0, q의 식은 q̈ + Ẍ cos θ = g sin θ예요. (cos² 30° = 0.75)',
            s: {th: 30, M: .5}, b: {th: 30, M: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, ask: ['5\u00a0m/s²', '7.5\u00a0m/s²', '10\u00a0m/s²'], ok: 2,
            yes: '맞았어요. 10\u00a0m/s²이에요', yp: '첫 식에서 Ẍ = −q̈ cos θ ÷ 1.5예요. 둘째 식에 넣으면 q̈(1 − 0.75 ÷ 1.5) = 5, q̈ = 10\u00a0m/s²이에요. 쐐기는 5.77\u00a0m/s²으로 물러나요.',
            why: ['박아 둔 쐐기의 값이에요. 섞인 항을 빼먹으면 이 답이 나와요.', '쐐기가 물러난 몫을 2.5로 본 값이에요. Ẍ cos θ가 q̈의 몇 배인지 다시 셈해 보세요.', ''],
          },
          {
            h: '토막이 다 내려왔을 때<br>쐐기를 0.3\u00a0m 물러나게 하세요', p: '토막은 1\u00a0kg이고 쐐기에서 볼 때 옆으로 1.2\u00a0m를 가요. 점선에 쐐기의 끝이 닿도록 쐐기의 질량을 정하고 놓아 보세요.',
            s: {th: 30, M: 1}, b: {th: 30, M: 1}, act: 'M', show: [], fix: ['th'], ui: {aim: 1}, btn: '놓아 보기', throw: m => { m.ui.aim = 2; m.mem.c = T0; return tt(TH(m.s), m.s.M, M.WAY) * SLOW + .5; }, after: {aim: 3},
            ok: m => m.s.M === 3, yes: '맞았어요. 3\u00a0kg이에요', yp: '질량중심이 옆으로 움직이지 않으니 쐐기는 1.2\u00a0×\u00a01/(M\u00a0+\u00a01)\u00a0m만 물러나요. 0.3\u00a0m가 되려면 M\u00a0+\u00a01\u00a0=\u00a04예요. 각이 몇 도여도 답은 같아요.',
            no: m => { m.ui.aim = 1; const {M: k} = m.s; m.mem.last = M.shift(TH(m.s), k, M.WAY); return `${trim(M.shift(TH(m.s), k, M.WAY), 2)} m 물러났어요. 쐐기를 ${k < 3 ? '무겁게' : '가볍게'} 해 보세요.`; },
          },
          {
            h: '쐐기가 깃털처럼 가벼우면<br>토막은 어떻게 움직일까요?', p: '3\u00a0kg, 1\u00a0kg 쐐기에서 토막이 땅에 그리는 길을 따라가 보세요. 쐐기의 질량을 0에 가깝게 줄이면 어떻게 될까요?',
            s: {th: 30, M: 1}, b: {th: 30, M: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {lim: 1}, after: {lim: 2}, then: m => { m.mem.c = 0; }, ask: ['빗면을 따라 비스듬히 간다', '곧장 아래로 떨어진다', '쐐기 위에 그대로 있다'], ok: 1,
            yes: '맞았어요. 곧장 떨어져요', yp: '깃털 같은 쐐기는 아무 저항 없이 튕겨 나가서 토막을 옆으로 밀지 못해요. M = 0을 넣으면 q̈\u00a0=\u00a0g/sin\u00a0θ이고, 아래로 내려오는 가속도는 q̈\u00a0sin\u00a0θ\u00a0=\u00a0g예요. 공을 떨어뜨린 것과 똑같아요.',
            why: ['무거운 쐐기라면 맞아요. 쐐기가 가벼워질수록 길이 어느 쪽으로 기울었나요?', '', '받쳐 줄 쐐기가 거의 없는 셈이에요. 중력은 그대로 당겨요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {c: 0, z: 0}; },
    touch(m) { if (m.ui.free) m.mem.z = m.t; },
    tick(m, e) { m.mem.c = (m.mem.c || 0) + e; },
    view: m => geo(m, {xl: -.86, xr: 1.62, ht: 1.62}),
    knobs(m) { if (!m.ui.free) return []; const G = this.view(m); return [{id: 'th', x: G.X(0), y: G.Y(LEN * sin(TH(m.s))), r: 38}]; },
    pull(m, id, x, y) { const G = this.view(m), v = clamp((G.y0 - y) / G.k / LEN, .2, .95); m.set({th: clamp(round(Math.asin(v) / RAD / 5) * 5, 15, 60)}, 'th'); m.mem.z = m.t; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m, t = still ? 0 : m.t, px = small ? 13 : 16, th = TH(s), aw = small ? 5 : 8, {A} = m;
      if (ui.race) {
        const mh = (h + A.y0) / 2, H1 = small ? h * .47 : A.y0 + (h - A.y0) * .46, H2 = h - (small ? 9 : 24), G1 = geo(m, {y0: H1, top: A.y0 + (small ? 4 : 8), ht: 1, xl: -1, xr: 1.75}), G2 = geo(m, {y0: H2, top: H1 + (small ? 13 : 24), ht: 1, xl: -1, xr: 1.75}), T1 = sqrt(2 * M.WAY / 5), T2 = tt(th, 1, M.WAY), z = go(t, T1, 2), both = ui.race === 2, q1 = 2.5 * z.t * z.t, t2 = both ? min(z.t, T2) : 0, q2 = 4 * t2 * t2, X = -M.shift(th, 1, q2); void mh;
        lake(g, w, h, m, H1); pen.fade(g, G1.x0 - 20, H1, w - G1.x0 + 20, H2 - H1, '#d3e5ef', '#e9f2f6'); veil(g, A.x0, h, '251,252,252'); pen.fade(g, A.x0, H2, w - A.x0, h - H2, '#c9dfeb', '#e2eef4'); pen.line(g, [[A.x0, H2], [w, H2]], '#9fc0d2', small ? 1.4 : 2.2); pen.line(g, [[A.x0, H1], [w, H1]], '#9fc0d2', small ? 1.4 : 2.2);
        g.save(); g.globalAlpha = z.a; ramp(g, m, G1, 0, th, 1, {bolt: 1}); crate(g, m, G1, 0, q1, th); if (both && X < -.02) ramp(g, m, G2, 0, th, 1, {ghost: 1}); ramp(g, m, G2, X, th, 1); crate(g, m, G2, X, q2, th); g.restore();
        const cx = G1.X(LEN * cos(th)) + (small ? 30 : 58); pen.text(g, small ? '박아 둠' : '박아 둔 쐐기', G1.x0 + (small ? 2 : 8), G1.Y(small ? .8 : .84), px, {al: 'left', c: C.soft, w: 600}); pen.text(g, small ? '그냥 놓음' : '그냥 놓은 쐐기', G2.x0 + (small ? 2 : 8), G2.Y(small ? .8 : .84), px, {al: 'left', c: C.soft, w: 600});
        pen.chip(g, `${num(min(z.t, T1), 2)}초`, cx, G1.Y(.62), fs, {c: z.t >= T1 - 1e-6 ? PULL : C.soft, W: w}); pen.chip(g, both ? `${num(t2, 2)}초` : '?', cx, G2.Y(.62), fs, {c: t2 >= T2 - 1e-6 ? GO : C.soft, W: w}); if (!still) pen.text(g, '3배 느린 화면', G2.xe - (small ? 2 : 6), G2.Y(.94), small ? 13 : 14, {al: 'right', halo: 0, c: '#54788c'}); return;
      }
      if (ui.xy) {
        const G = geo(m, {xl: -.82, xr: 1.55}), X = still ? -.4 : key(t, [[0, 0], [.7, 0], [2, -.55], [2.9, -.55], [3.9, -.2], [9, -.2], [9.6, 0]]), q = still ? .75 : key(t, [[0, .3], [4.4, .3], [6.2, 1.15], [7.4, 1.15], [8.8, .3], [9.6, .3]]), onX = still || t % 9.6 < 4.1, onQ = still || !onX; lake(g, w, h, m, G.y0); ruler(g, m, G, {num: 0});
        const yy = G.Y(-.02) + (small ? 15 : 34); pen.line(g, [[G.X(0), G.Y(1.02)], [G.X(0), yy + 5]], 'rgba(80,95,110,.65)', small ? 1.4 : 2, [6, 5]); ramp(g, m, G, X, th, 1, {m: 0}); crate(g, m, G, X, q, th);
        if (abs(X) > .02) pen.span(g, G.X(X), yy, G.X(0), yy, BACK, onX ? (small ? 3 : 5) : small ? 2 : 3, small ? 5 : 8); pen.chip(g, `X = ${num(X, 2)} m`, G.X(1.22), G.Y(1.02), onX ? fs + (small ? 1 : 3) : fs, {c: onX ? BACKT : '#b9a28c', W: w});
        const a = slope(X, th, 0, BH + .09), b = slope(X, th, q, BH + .09); pen.span(g, G.X(a[0]), G.Y(a[1]), G.X(b[0]), G.Y(b[1]), GO, onQ ? (small ? 3 : 5) : small ? 2 : 3, small ? 5 : 8); pen.chip(g, `q = ${num(q, 2)} m`, G.X(1.22), G.Y(.8), onQ ? fs + (small ? 1 : 3) : fs, {c: onQ ? GO : '#94a9c8', W: w}); return;
      }
      if (ui.vel || ui.sum) {
        const G = geo(m, {pw: small ? 138 : 290, xl: ui.sum ? -.68 : -.52, xr: 1.5, ht: 1.05}), z = go(t, tt(th, 1, 1), 3.4), q = 4 * z.t * z.t, e = M.slide(th, 1, max(1e-6, q)), X = e.X, b = G.q; lake(g, w, h, m, G.y0); ruler(g, m, G, {num: 0}); g.save(); g.globalAlpha = z.a; ramp(g, m, G, 0, th, 1, {ghost: 1}); ramp(g, m, G, X, th, 1, {m: ui.sum ? 1 : 0}); const c = crate(g, m, G, X, q, th);
        const u = small ? 13 : 27, v2 = [e.vx * u, -e.vy * u], c0 = slope(0, th, BL / 2, BH / 2); force(g, c, [c[0] + v2[0], c[1] + v2[1]], PULL, aw);
        if (ui.vel) {
          /* 하늘에 크게 그린 속도의 덧셈 */
          const U = small ? 21 : 46, o = [G.X(small ? .1 : .16), G.top + (small ? 10 : 34)], p = [o[0] + e.qd * cos(th) * U, o[1] + e.qd * sin(th) * U], r = [p[0] + e.Xd * U, p[1]]; force(g, o, p, GO, small ? 5 : 9); force(g, p, r, BACK, small ? 5 : 9); force(g, o, r, PULL, small ? 5 : 9);
          if (e.qd > 1.6) { pen.text(g, `${num(e.qd, 1)} m/s`, (o[0] + p[0]) / 2 + (small ? 8 : 16), (o[1] + p[1]) / 2 - (small ? 11 : 18), px, {al: 'left', c: GO, w: 700}); pen.text(g, num(-e.Xd, 2), p[0] + (small ? 5 : 10), p[1] + (small ? 1 : 2), px, {al: 'left', c: BACKT, w: 700}); pen.text(g, num(e.v, 2), (o[0] + r[0]) / 2 - (small ? 7 : 14), (o[1] + r[1]) / 2 + (small ? 6 : 10), px, {al: 'right', c: PULL, w: 700}); }
        } else {
          const y = G.Y(.12), x = G.X(X); force(g, [x, y], [x + e.Xd * u, y], BACK, aw); const xx = G.X(c0[0] + .42), y1 = G.Y(c0[1]), y2 = c[1]; pen.line(g, [[G.X(c0[0]), y1], [xx + 6, y1]], 'rgba(31,127,76,.55)', small ? 1.3 : 1.8, [5, 5]); if (y2 - y1 > 3) { pen.span(g, xx, y1, xx, y2, HIGH, small ? 3 : 4.6, small ? 4 : 7); pen.text(g, `${num((y2 - y1) / G.k, 2)} m`, xx + (small ? 8 : 14), y1 - (small ? 9 : 14), px, {al: 'left', c: HIGH, w: 700}); }
        }
        g.restore(); card(g, b.x, b.y, b.w, b.h); const vs = small ? 13 : 17, yb = b.y + b.h - (small ? 24 : 40);
        if (ui.vel) {
          const yt = b.y + (small ? 40 : 66), Y = v => yb - (yb - yt) * v / 9.5, xs = [.15, .38, .62, .86].map(k => b.x + b.w * k), bw = b.w * .19, R = [[0, e.own, GO, GO], [e.own, e.own + e.ride, BACK, BACKT], [e.own + e.ride, e.block, MIXC, MIXC], [0, e.block, PULL, PULL]]; pen.text(g, small ? '토막의 운동 (J)' : '토막의 운동 에너지 (J)', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, w: 600});
          pen.line(g, [[b.x + 6, yb], [b.x + b.w - 6, yb]], '#8b97a2', 1.8); R.forEach(([a, c2, col, tc], i) => { const y1 = Y(max(a, c2)), y2 = Y(min(a, c2)); if (y2 - y1 > .5) pen.box(g, xs[i] - bw / 2, y1, bw, y2 - y1, 2, col); if (i < 3) pen.line(g, [[xs[i] - bw / 2, Y(c2)], [xs[i + 1] + bw / 2, Y(c2)]], '#8b97a2', 1.2, [3, 3]); const v = c2 - a; pen.text(g, i === 2 ? num(v, 1) : i === 1 ? `+${num(v, 1)}` : num(v, 1), xs[i], y1 - (small ? 9 : 14), vs, {halo: 3, c: tc, w: 700}); pen.text(g, ['q̇', 'Ẋ', '섞임', '합'][i], xs[i], yb + (small ? 12 : 20), small ? 13 : 16, {halo: 0, c: tc, w: 600}); });
        } else {
          const yt = b.y + (small ? 40 : 66), Y = v => yb - (yb - yt) * v / 5.2, xs = [.28, .72].map(k => b.x + b.w * k), bw = b.w * .32; pen.text(g, small ? '에너지 (J)' : '1 m 내려오는 동안 (J)', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, w: 600}); pen.line(g, [[b.x + 8, yb], [b.x + b.w - 8, yb]], '#8b97a2', 1.8);
          pen.box(g, xs[0] - bw / 2, Y(e.lost), bw, yb - Y(e.lost), 3, HIGH); pen.box(g, xs[1] - bw / 2, Y(e.block), bw, yb - Y(e.block), 3, PULL); pen.box(g, xs[1] - bw / 2, Y(e.lost), bw, Y(e.block) - Y(e.lost), 3, BACK); pen.text(g, num(e.lost, 1), xs[0], Y(e.lost) - (small ? 10 : 15), vs, {halo: 3, c: HIGH, w: 700});
          if (e.lost > 1.9) { pen.text(g, `${small ? '' : '토막 '}${num(e.block, 1)}`, xs[1], Y(e.block / 2), vs, {halo: 0, c: '#fff', w: 700}); pen.text(g, `${small ? '' : '쐐기 '}${num(e.wedge, 1)}`, xs[1], Y((e.block + e.lost) / 2), vs, {halo: 0, c: '#fff', w: 700}); } pen.text(g, small ? '높이의 몫' : '높이로 잃은 몫', xs[0], yb + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: HIGH, w: 600}); pen.text(g, '움직임', xs[1], yb + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: PULL, w: 600});
        } slow(g, m, G, m.h - (small ? 8 : 14)); return;
      }
      if (ui.cm) {
        const G = geo(m, {xl: -.95, xr: 1.75, ht: 1.22}), z = go(t, tt(th, 1, M.WAY)), q = 4 * z.t * z.t, e = M.slide(th, 1, max(1e-6, q)), X = e.X, u = small ? 20 : 42, cm = mid(0, th, 0, 1); lake(g, w, h, m, G.y0); ruler(g, m, G); g.save(); g.globalAlpha = z.a; ramp(g, m, G, 0, th, 1, {ghost: 1}); ramp(g, m, G, X, th, 1); const c = crate(g, m, G, X, q, th);
        if (e.vx > .15) { force(g, [c[0], c[1]], [c[0] + e.vx * u, c[1]], PULL, aw + 1); const y = G.Y(.13), x = G.X(X + .1); force(g, [x, y], [x + e.Xd * u, y], BACK, aw + 1); } g.restore(); const x = G.X(cm); pen.line(g, [[x, G.Y(1.12)], [x, G.y0 + 2]], MIXC, small ? 1.8 : 2.6, [7, 5]);
        const cy = G.Y((LEN * sin(th) / 3 + slope(X, th, q + BL / 2, BH / 2)[1]) / 2), r = small ? 6 : 9; pen.dot(g, x, cy, r + 1.5, '#fff'); for (const a of [0, PI]) { g.beginPath(); g.moveTo(x, cy); g.arc(x, cy, r, a, a + PI / 2); g.closePath(); g.fillStyle = MIXC; g.fill(); } g.beginPath(); g.arc(x, cy, r, 0, 7); g.strokeStyle = MIXC; g.lineWidth = small ? 1.5 : 2.2; g.stroke();
        pen.chip(g, '질량중심', x, G.Y(1.12) - (small ? 0 : 4), fs, {c: MIXC}); const y1 = G.Y(small ? 1 : .96); pen.chip(g, `쐐기 ${num(e.Xd, 2)}`, G.X(small ? -.5 : -.55), y1, fs, {c: BACKT, W: w}); pen.chip(g, `토막 +${num(e.vx, 2)}`, G.X(small ? 1.3 : 1.3), y1, fs, {c: PULL, W: w}); if (!small) pen.text(g, '가로 운동량 (kg·m/s)', G.X(1.3), y1 + 30, 14, {c: C.soft}); slow(g, m, G); return;
      }
      if (ui.ride) {
        const G = geo(m, {xl: -.35, xr: 1.75, ht: 1.35}), z = go(t, tt(th, 1, M.WAY)), q = 4 * z.t * z.t, p = 2.5 * z.t * z.t, X = -M.shift(th, 1, q); lake(g, w, h, m, G.y0); ruler(g, m, G, {sh: -X, num: 0}); g.save(); g.globalAlpha = z.a; ramp(g, m, G, 0, th, 1); crate(g, m, G, 0, p, th, {a: .75, c: GR}); crate(g, m, G, 0, q, th);
        const at = (d, n) => { const v = slope(0, th, d, n); return [G.X(v[0]), G.Y(v[1])]; }, n1 = BH + .1; if (q > .04) { pen.span(g, ...at(0, n1), ...at(p, n1), PULL, small ? 3.4 : 5.5, small ? 5 : 8); pen.span(g, ...at(p, n1), ...at(q, n1), BACK, small ? 3.4 : 5.5, small ? 5 : 8); } g.restore();
        if (q > .7) { const a = at(p / 2, n1 + (small ? .17 : .14)), b = at((p + q) / 2, n1 + (small ? .17 : .14)); pen.chip(g, small ? '5의 몫' : '중력의 몫 5', a[0] + (small ? 18 : 40), a[1], fs, {c: PULL}); pen.chip(g, small ? '3의 몫' : '물러난 몫 3', b[0] + (small ? 18 : 40), b[1], fs, {c: BACKT, W: w}); }
        if (!still && z.t > .05 && !z.end) { const y = G.y0 + (small ? 18 : 34); force(g, [G.X(.2), y], [G.X(.2) + (small ? 34 : 70), y], '#6f9ab0', small ? 3.4 : 5.5); } pen.text(g, small ? '쐐기를 따라가며 본 모습' : '쐐기를 따라가며 본 모습: 땅이 오른쪽으로 물러나요', G.x0 + (small ? 2 : 8), G.top + (small ? 9 : 12), small ? 13 : 15, {al: 'left', c: '#3f6478', w: 600}); slow(g, m, G); return;
      }
      if (ui.lim) {
        const G = geo(m, {xl: -1.3, xr: 1.45, ht: 1.15}), on = ui.lim === 2, T3 = tt(th, 3, M.WAY), L3 = T0 + T3 * SLOW + 1.6, Tb = tt(th, on ? .01 : 1, M.WAY), u = t % (L3 + T0 + Tb * SLOW + (on ? 0 : 1.6)), i = u < L3 ? 0 : 1, mass = on ? .01 : i ? 1 : 3, T = tt(th, mass, M.WAY), z = on ? go(mem.c, T, 2.6) : still ? {t: T, a: 1} : {t: clamp((i ? u - L3 : u) / SLOW - T0 / SLOW, 0, T), a: 1}, q = M.down(th, mass) * z.t ** 2 / 2, X = -M.shift(th, mass, q); lake(g, w, h, m, G.y0); ruler(g, m, G, {num: 0});
        const tr = (k, q1, c, l) => { const P = []; for (let j = 0; j <= 30; j++) { const a = q1 * j / 30, v = slope(-M.shift(th, k, a), th, a + BL / 2, BH / 2); P.push([G.X(v[0]), G.Y(v[1])]); } pen.line(g, P, c, l); return P[30]; }; g.save(); g.globalAlpha = z.a; ramp(g, m, G, X, th, mass, {a: on ? .45 : 1, m: on ? 0 : 1}); if (on) pen.text(g, small ? '깃털 쐐기' : '깃털 같은 쐐기', G.X(X + LEN * cos(th) * .3), G.Y(.16), px, {c: MASS, w: 600}); crate(g, m, G, X, q, th); g.restore();
        const e3 = on || i || still ? tr(3, M.WAY, 'rgba(120,132,145,.7)', small ? 2 : 3) : 0, e1 = on ? tr(1, M.WAY, 'rgba(120,132,145,.7)', small ? 2 : 3) : 0; tr(mass, q, PULL, small ? 2.6 : 4); if (e3) pen.text(g, '3 kg', e3[0] + (small ? 18 : 28), e3[1] - (small ? 9 : 14), px, {c: GREY, w: 600}); if (e1) pen.text(g, '1 kg', e1[0] + (small ? 16 : 24), e1[1] - (small ? 12 : 20), px, {c: GREY, w: 600});
        if (on) { const x = G.X(-.42), y0 = slope(0, th, BL / 2, BH / 2)[1], y = y0 - 5 * z.t ** 2; g.save(); g.globalAlpha = z.a; pen.line(g, [[x, G.Y(y0)], [x, G.Y(y)]], 'rgba(35,96,196,.5)', small ? 2 : 3); pen.dot(g, x, G.Y(y), small ? 8.4 : 14, '#fff'); pen.ball(g, x, G.Y(y), small ? 7 : 12, '#3f7fd6'); g.restore(); pen.chip(g, small ? '떨어뜨린 공' : '가만히 떨어뜨린 공', x, G.Y(1.04), fs, {c: GO, W: w}); } slow(g, m, G); return;
      }
      /* 바꿔 보기와 계산, 맞추기 */
      const G = ui.free ? this.view(m) : geo(m, {xl: -.95, xr: 1.62, ht: 1.12}), T = tt(th, s.M, M.WAY), z = ui.aim === 1 ? {t: 0, a: 1} : ui.aim === 2 ? {t: still ? T : clamp((mem.c - T0) / SLOW, 0, T), a: 1} : go(ui.aim ? mem.c : ui.free ? max(0, t - (mem.z || 0)) : t, T, 2.2), q = QA(s) * z.t ** 2 / 2, X = -M.shift(th, s.M, q); lake(g, w, h, m, G.y0); ruler(g, m, G, {num: ui.aim ? 1 : 0});
      g.save(); g.globalAlpha = z.a; if (z.t > 0) ramp(g, m, G, 0, th, s.M, {ghost: 1}); ramp(g, m, G, X, th, s.M); const c = crate(g, m, G, X, q, th), ax = small ? 4.6 : 9.5; if (ui.free || ui.calc === 2) { const a = QA(s) * ax, b = XA(s) * ax; force(g, c, [c[0] + a * cos(th), c[1] + a * sin(th)], GO, aw); const x = G.X(X), y = G.Y(.1); force(g, [x, y], [x - b, y], BACK, aw); } g.restore();
      if (ui.aim === 1 && mem.last) { const x = G.X(-mem.last); pen.line(g, [[x, G.Y(LEN * sin(th))], [x, G.y0]], 'rgba(80,95,110,.75)', small ? 2 : 3, [6, 5]); pen.text(g, '아까', x + (small ? 4 : 8) * (mem.last > .3 ? -1 : 1), G.Y(.2), px, {al: mem.last > .3 ? 'right' : 'left', c: '#55636f', w: 600}); }
      if (ui.aim) { const x = G.X(-.3); pen.line(g, [[x, G.Y(.95)], [x, G.y0 + 3]], PULL, small ? 2 : 3, [7, 5]); pen.chip(g, '0.3 m', x, G.Y(.98), fs, {c: PULL}); }
      if (ui.free) { pen.text(g, `${num(s.th)}°`, G.X(X + LEN * cos(th)) - (small ? 38 : 74) * min(1.6, .55 / Math.tan(th) + .4), G.Y(0) - (small ? 9 : 15), small ? 13.5 : 18, {c: ANG, w: 700, halo: 3, hc: 'rgba(255,248,235,.9)'}); if (z.t < .02 || still) { const k = this.knobs(m)[0]; pen.knob(g, still ? G.X(0) : k.x, k.y, ANG, 'y', m.hot === 'th' || m.hold === 'th', small ? 11 : 14); } else { const k = this.knobs(m)[0]; pen.knob(g, k.x, k.y, ANG, 'y', m.hot === 'th' || m.hold === 'th', small ? 11 : 14); } pen.text(g, '화살표는 가속도', G.x0 + (small ? 2 : 8), h - (small ? 8 : 14), small ? 13 : 14, {al: 'left', halo: 0, c: '#54788c'}); }
      if (ui.calc === 1) pen.chip(g, 'q̈ = ?', G.X(1.2), G.Y(.72), small ? 15 : 20, {c: GO}); if (ui.calc === 2) { pen.chip(g, '10 m/s²', G.X(1.2), G.Y(.8), small ? 15 : 20, {c: GO}); pen.chip(g, '5.77 m/s²', G.X(small ? -.6 : -.62), G.Y(.94), fs, {c: BACKT, W: w}); } slow(g, m, G);
    },
  };
  /* ══ 2. 도는 고리 ══ 화면의 고리는 진짜보다 3배 느리게 돈다. 살짝 위에서 내려다본 모습 */
  const RIM = C.blue, SIZE = '#7b5a2e', OUT = C.orange, SEAT = C.plum, BEAT = C.green, TILT = .27, CT = cos(TILT), SP = 3;
  const RR = s => s.R / 100, AW = s => s.w * s.w * RR(s), S0 = s => M.seat(s.w, RR(s)), PER = s => { const r = M.rate(s.w, RR(s)); return r < .3 ? 99 : TAU / r; };
  const lab = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#f3ece4', '#faf6f0'); const y = h - (m.small ? 14 : 34); pen.fade(g, 0, y, w, h - y, '#d9c4a5', '#c7ae8b'); pen.line(g, [[0, y], [w, y]], '#b1966f', m.small ? 1.4 : 2); veil(g, m.A.x0, h, '252,252,251'); };
  /* 모터 위의 고리. o: cx, cy, k(px/m), R, phi, a(구슬의 각) */
  const hoop = (g, m, o) => {
    const {small} = m, {cx, cy, k, R, phi} = o, ST = o.st ?? sin(TILT), CT = sqrt(1 - ST * ST), r = R * k, q = small ? 3.4 : 6, cp = cos(phi), sp = sin(phi), P = al => [cx + r * sin(al) * cp, cy + r * cos(al) * CT + r * sin(al) * sp * ST], half = (a0, a1) => Array.from({length: 37}, (_, i) => P(a0 + (a1 - a0) * i / 36)), right = sp >= 0, F = right ? [0, PI] : [PI, TAU], K = right ? [PI, TAU] : [0, PI], bot = cy + r * CT, my = o.my ?? bot + (small ? 9 : 20);
    const mw = small ? 26 : 50, mh = max(small ? 10 : 24, o.floor - my); pen.box(g, cx - mw / 2, my, mw, mh, small ? 3 : 6, '#56636f'); pen.box(g, cx - mw / 2, my, mw, small ? 3 : 6, 2, '#8996a2'); pen.line(g, [[cx, bot], [cx, my]], '#6d7a86', small ? 3 : 6);
    if (o.path && o.a > .03) { g.beginPath(); g.ellipse(cx, cy + r * cos(o.a) * CT, r * sin(o.a), r * sin(o.a) * ST, 0, 0, 7); if (o.path === 2) { g.fillStyle = 'rgba(217,100,12,.16)'; g.fill(); } g.strokeStyle = o.path === 2 ? OUT : 'rgba(160,58,148,.45)'; g.lineWidth = o.path === 2 ? (small ? 2.2 : 3.4) : small ? 1.4 : 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
    pen.line(g, half(...K), '#b9c2ca', q); const b = P(o.a), front = (sin(o.a) >= 0) === right || abs(sin(o.a)) < .03, br = o.br ?? (small ? 6 : 10.5), bead = () => { pen.dot(g, b[0], b[1], br + 1.5, '#fff'); pen.ball(g, b[0], b[1], br, '#d2543f'); }; if (!front) bead();
    pen.line(g, [[cx, cy - r * CT - (small ? 5 : 10)], [cx, bot]], 'rgba(90,105,118,.55)', small ? 1.4 : 2, [6, 5]); pen.line(g, half(...F), '#77848f', q); pen.line(g, half(...F), 'rgba(255,255,255,.55)', q * .28); if (front) bead(); return {b, P, r, bot};
  };
  /* 고리와 함께 돌며 본 모습: 납작한 원 */
  const flat = (g, m, cx, cy, r, a, o = {}) => { const {small} = m, P = q => [cx + r * sin(q), cy + r * cos(q)], b = P(a); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#8c99a4'; g.lineWidth = small ? 4 : 7; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = small ? 1.2 : 2; g.stroke(); pen.line(g, [[cx, cy - r - 6], [cx, cy + r + 6]], 'rgba(90,105,118,.55)', small ? 1.4 : 2, [6, 5]); if (o.bead !== 0) { pen.dot(g, b[0], b[1], small ? 7.5 : 12.5, '#fff'); pen.ball(g, b[0], b[1], small ? 6 : 10.5, '#d2543f'); } return {b, P}; };
  /* 유효 퍼텐셜의 땅. 가로는 구슬의 각 */
  const hill = (g, m, b, w0, R, a, o = {}) => {
    const {small} = m, c = w0 * w0 * R / M.G, dip = c > 1 ? 1 - 1 / c - (c - 1 / c) / 2 : 0, lo = o.lo ?? min(-.55, dip * 1.18), hi = o.hi ?? max(1.25, -lo * .7), px = small ? 13 : 15, x0 = b.x + (small ? 6 : 14), x1 = b.x + b.w - (small ? 6 : 14), y0 = b.y + (small ? 24 : 42), y1 = b.y + b.h - (small ? 30 : 48), A1 = 115 * RAD, X = q => (x0 + x1) / 2 + (x1 - x0) / 2 * q / A1, Y = u => y1 - (y1 - y0) * (u - lo) / (hi - lo), U = q => 1 - cos(q) - c * sin(q) ** 2 / 2; card(g, b.x, b.y, b.w, b.h);
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); const P = Array.from({length: 81}, (_, i) => { const q = A1 * (i / 40 - 1); return [X(q), Y(U(q))]; }), s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, '#d8e6cb'); s.addColorStop(1, '#a8cba0'); pen.area(g, [[x0, y1 + 2], ...P, [x1, y1 + 2]], s); pen.line(g, P, '#3d7f52', small ? 3 : 4.6); pen.line(g, [[X(0), y0], [X(0), y1]], 'rgba(90,105,118,.4)', 1.4, [5, 5]); g.restore(); pen.line(g, [[x0, y1], [x1, y1]], '#7d8a94', 1.8);
    for (const d of [-90, 0, 90]) { pen.line(g, [[X(d * RAD), y1], [X(d * RAD), y1 + 4]], '#7d8a94', 1.5); pen.text(g, `${num(d)}°`, X(d * RAD), y1 + (small ? 13 : 18), px, {halo: 0, c: C.soft}); } pen.text(g, '유효 퍼텐셜', b.x + (small ? 8 : 16), b.y + (small ? 12 : 22), px, {al: 'left', halo: 0, c: '#3d7f52', w: 600}); if (!small) pen.text(g, '구슬의 각 θ', b.x + b.w - 16, b.y + b.h - 13, 14, {al: 'right', halo: 0, c: SEAT});
    const d = .01, t2 = [X(a + d) - X(a - d), Y(U(a + d)) - Y(U(a - d))], L = hypot(...t2), n = [t2[1] / L, -t2[0] / L], r = small ? 6 : 10, bx = X(a) + n[0] * (r + 2), by = Y(U(a)) + n[1] * (r + 2); if (by > y0 - 4) { pen.dot(g, bx, by, r + 1.6, '#fff'); pen.ball(g, bx, by, r, '#d2543f'); } return {X, Y, U, bx, by, x0, x1, A1};
  };
  const SOFT = 5;                                                  // 구슬이 자리를 잡게 하는 작은 저항(1/s)
  const RISE = M.run(.06, 10, .2, 4, SOFT), SET = {}, setOf = (w0, R, T = 4) => { const k = w0.toFixed(2) + '/' + R; return SET[k] || (SET[k] = M.run(.06, w0, R, T, SOFT)); };
  const WOB = [[10, .2], [7.5, .2]].map(([w0, R]) => { const a = M.seat(w0, R), T = TAU / M.rate(w0, R); return {w: w0, a, T, L: M.run(a - 9 * RAD, w0, R, 8.2)}; }), LOW = M.run(12 * RAD, 5, .2, 20);
  const OMEGA = {
    split: t => key(t, [[0, 5], [1.4, 5], [3.4, 7.07], [4.4, 7.07], [6.4, 10], [9.6, 10], [10.6, 5]]),
    three: t => key(t, [[0, 10], [2.6, 10], [4.4, 14], [6.2, 14], [8, 10]]),
    fast: t => key(t, [[0, 10], [1, 10], [4.2, 20], [8, 20], [9.2, 10]]),
  };
  const B2 = {w: 10, R: 20};
  const whirl = {
    k: '도는 고리', nick: '도는 고리', s: {...B2}, b: {...B2}, act: 'w', cols: '1fr 1.05fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '고리가 도는 각속도 ω', u: 'rad/s', d: 1, min: 2, max: 20, step: .5, x0: 0, c: RIM},
      R: {i: 1, at: [0, 1], n: '고리의 반지름 R', u: 'cm', min: 10, max: 40, step: 5, x0: 0, c: SIZE},
      a: {at: [1, .5], n: '바깥으로 미는 세기 ω²R', u: 'm/s²', d: 1, fmt: v => trim(v, 1), c: OUT, t: C.orangeT, f: AW, lo: () => 0, hi: s => max(400 * RR(s), .4 * s.w * s.w) * 1.05, e: s => `${tint(RIM, trim(s.w, 1))}² × ${tint(SIZE, trim(RR(s), 2))}`},
      th: {at: [2, 0], n: '구슬이 멈추는 각', u: '°', d: 0, c: SEAT, f: s => S0(s) / RAD, lo: () => 0, hi: () => 95, tag: () => '', e: s => (AW(s) > 10 ? `cos θ = 10 ÷ ${tint(C.orangeT, trim(AW(s), 1))}` : 'ω²R가 10을 넘지 않아 맨 아래예요')},
      P: {at: [2, 1], n: '한 번 떨리는 시간', u: '초', un: s => (PER(s) > 20 ? '' : '초'), d: 2, c: BEAT, f: s => min(PER(s), 20), fmt: (v, s) => (PER(s) > 20 ? '아주 길어요' : num(v, 2)), lo: () => 0, hi: () => 3, tag: () => '', e: s => (AW(s) > 10 ? `2π ÷ (${tint(RIM, trim(s.w, 1))} × sin ${num(S0(s) / RAD)}°)` : '맨 아래에서 흔들리는 시간')},
    },
    l: [['w', 'a', '빠를수록 세요'], ['R', 'a'], ['a', 'th', '10을 넘으면 올라가요'], ['a', 'P']],
    steps: [
      {
        k: '예상', h: '2배 빨리 돌리면<br>구슬은 어디로 갈까요?', p: '세로로 선 고리에 구슬이 끼워져 있어요. 반지름은 20\u00a0cm예요. 1초에 5 rad로 돌리면 구슬은 맨 아래에 그대로 있어요. 10\u00a0rad/s로 돌리면 어떻게 될까요?',
        s: {w: 5, R: 20}, show: [], lit: [], fix: 1, ui: {turn: 1}, ask: ['맨 아래에 그대로 있다', '옆으로 올라가 멈춘다', '꼭대기까지 올라간다'],
        a: {h: '옆으로 60° 올라가<br>자리를 잡아요', show: ['th'], s: {w: 10}, ui: {turn: 2}, enter: m => { m.mem.phi = 0; }, p: ['5\u00a0rad/s에서는 그랬지요. 어느 빠르기를 넘으면 맨 아래가 더는 편한 자리가 아니에요. 작은 마찰로 흔들림이 가라앉으면 60°에 멈춰요.', '맞아요. 작은 마찰로 흔들림이 가라앉으면 60°에 멈춰요. 천천히 돌 때는 왜 올라가지 않았을까요?', '꼭대기까지는 가지 못해요. 작은 마찰로 흔들림이 가라앉으면 60°에 멈춰요. 무엇이 자리를 정할까요?']},
        go: '무엇이 자리를 정할까요?',
      },
      {
        k: '도는 몫', h: '옆으로 올라갈수록<br>큰 원을 그리며 빨라져요', p: '구슬이 그리는 원의 반지름은 R sin θ예요. 고리의 빠르기는 정해져 있으니 도는 운동 에너지는 θ만 알면 정해져요. 60°에서 높이의 몫은 100\u00a0mJ, 도는 몫은 150\u00a0mJ이에요. 구슬은 100 g이에요.',
        s: {...B2}, show: ['a'], lit: ['w', 'R', 'a'], fix: 1, ui: {ring: 1},
      },
      {
        k: '갈라짐', h: '빨리 돌리면<br>골짜기가 둘로 갈라져요', p: '높이의 몫에서 도는 몫을 뺀 것이 이 고리의 <b>유효 퍼텐셜</b>이에요. 7.1\u00a0rad/s를 넘으면 맨 아래가 봉우리로 바뀌고 양옆에 새 바닥이 생겨요. 구슬은 그 가운데 하나로 굴러가요.',
        s: {...B2}, show: [], lit: [], fix: 1, ui: {split: 1},
      },
      {
        k: '깊이', h: '고리가 커도 작아도<br>구슬의 깊이는 같아요', p: '바닥에서는 ω²R cos θ = g라서 중심에서 구슬까지의 깊이 R cos θ가 g/ω²이에요. 10\u00a0rad/s면 10\u00a0cm예요. 반지름이 8\u00a0cm인 고리에는 그런 자리가 없어서 구슬이 맨 아래에 있어요.',
        s: {...B2}, show: [], lit: [], fix: 1, ui: {three: 1},
      },
      {
        k: '떨림', h: '자리에서 살짝 밀면<br>그 둘레로 떨려요', p: '골짜기가 많이 굽을수록 빨리 떨려요. 10\u00a0rad/s에서는 0.73초에 한 번이에요. 경계인 7.1에 가까운 7.5\u00a0rad/s에서는 바닥이 평평해져 1.83초나 걸려요. 떨림의 각진동수는 <b>ω sin θ₀</b>이에요.',
        s: {...B2}, show: ['a', 'th', 'P'], lit: ['w', 'P'], fix: 1, ui: {wob: 1},
      },
      {
        k: '합치기', h: 'ω²R cos θ가 g와 같아지는<br>60°에서 두 힘이 비겨요', p: 'L을 θ로 셈하면 각가속도는 (ω²\u00a0cos\u00a0θ − g/R)\u00a0sin\u00a0θ예요. 고리가 구슬을 미는 힘은 나오지 않아요. 100\u00a0×\u00a00.2\u00a0×\u00a0cos\u00a0θ = 10에서 cos θ = 0.5예요. 아래에서는 밖으로, 위에서는 아래로 밀려요.',
        s: {...B2}, fix: 1, ui: {tug: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (AW(s) > 10.0001 ? `${trim(s.w, 1)} rad/s로 돌리면<br>${num(S0(s) / RAD)}°에 자리 잡아요` : `${trim(s.w, 1)} rad/s로는<br>맨 아래에 머물러요`), p: '오른쪽 땅의 구슬을 끌었다 놓아 보세요. 골짜기로 굴러 내려가고, 작은 마찰로 천천히 멈춰요. ω를 줄이다 보면 골짜기 둘이 하나로 합쳐져요. <b>U = mgR(1 − cos θ) − ½m(ωR sin θ)²</b>',
        s: {w: 8, R: 30}, b: {...B2}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '천천히 도는 고리의 맨 아래에서<br>구슬이 떨리는 각진동수는?', p: '반지름 20\u00a0cm인 고리가 5\u00a0rad/s로 돌고 있어요. 맨 아래의 구슬을 살짝 밀면 작게 떨려요. θ가 작을 때 각가속도는 (ω² − g/R)θ예요. (g = 10\u00a0m/s²)',
            s: {w: 5, R: 20}, b: {w: 5, R: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {low: 1}, after: {low: 2}, ask: ['5\u00a0rad/s', '7.1\u00a0rad/s', '8.7\u00a0rad/s'], ok: 0,
            yes: '맞았어요. 5\u00a0rad/s예요', yp: 'g/R = 10 ÷ 0.2 = 50, ω² = 25예요. 되돌리는 세기가 50 − 25 = 25로 줄어서 √25 = 5\u00a0rad/s예요. 마침 고리와 같아서 고리가 한 바퀴 돌 때 구슬도 한 번 떨려요. 7.1\u00a0rad/s로 돌리면 되돌리는 힘이 사라져요.',
            why: ['', '√50은 돌지 않는 고리의 값이에요. 고리가 돌면 구슬이 바깥으로도 밀려요.', '두 몫을 더한 √75예요. 중력은 맨 아래로, 도는 몫은 바깥으로 밀어요.'],
          },
          {
            h: '구슬이 45°에<br>멈추게 돌려 보세요', p: '반지름은 20\u00a0cm예요. 구슬은 맨 아래에 잡아 두었어요. 각속도를 정하고 구슬을 놓아 보세요. 필요하면 cos 45° = 0.71을 쓰세요.',
            s: {w: 5, R: 20}, b: {w: 5, R: 20}, show: [], fix: ['R'], ui: {aim: 1}, btn: '구슬 놓기', throw: m => { m.ui.aim = 2; m.mem.c = 0; return 6.2; }, after: {aim: 2},
            ok: m => abs(S0(m.s) / RAD - 45) < 2.4, yes: '맞았어요. 8.5\u00a0rad/s예요', yp: 'ω² × 0.2 × 0.71 = 10에서 ω² = 70.7, ω는 약 8.4\u00a0rad/s예요. 60°로 올리려면 10, 75°로 올리려면 13.9\u00a0rad/s가 필요해요.',
            no: m => { m.ui.aim = 1; const a = S0(m.s) / RAD; return a < 1 ? '맨 아래에서 움직이지 않았어요. ω²R가 10을 넘어야 올라가요.' : `${num(a)}°에 멈췄어요. ${a < 45 ? '조금 더 빨리' : '조금 더 천천히'} 돌려 보세요.`; },
          },
          {
            h: '아주 빨리 돌리면<br>구슬은 어디까지 올라갈까요?', p: '10\u00a0rad/s에서는 60°였어요. 모터를 세게 돌려 20\u00a0rad/s, 100\u00a0rad/s로 높이면 어떻게 될까요?',
            s: {...B2}, b: {...B2}, show: [], lit: [], keep: 1, fix: 1, ui: {fast: 1}, after: {fast: 2}, then: m => { m.t = 0; m.s.w = 20; }, ask: ['90°에 다가가기만 한다', '90°를 넘어 더 올라간다', '꼭대기에서 멈춘다'], ok: 0,
            yes: '맞았어요. 90°는 넘지 못해요', yp: 'cos θ = g/(ω²R)는 0에 가까워질 뿐 음수가 되지 않아요. 20\u00a0rad/s면 83°, 100\u00a0rad/s라도 89.7°예요. 90°를 넘으면 중력도 도는 몫도 구슬을 아래로 되돌려요.',
            why: ['', '90°를 넘으면 원의 반지름이 도로 작아져요. 도는 몫은 어느 쪽으로 밀까요?', '꼭대기에서는 원의 반지름이 0이라 도는 몫이 없어요. 그 자리에 머물 까닭이 있을까요?'],
          },
        ],
      },
    ],
    /* 지금 화면의 각속도 */
    speed(m) { const {ui, s, t} = m; return ui.split ? OMEGA.split(t) : ui.three ? OMEGA.three(t) : ui.fast === 2 ? OMEGA.fast(t) : ui.turn === 1 ? 5 : s.w; },
    enter(m) { m.mem = {c: 0, phi: 0, th: S0(m.s) || .02, v: 0}; if (m.ui.free) m.mem.th = 60 * RAD; },
    tick(m, e) {
      const q = m.mem, {s} = m; q.c = (q.c || 0) + e; q.phi = ((q.phi || 0) + this.speed(m) * e / SP) % TAU;
      if (!m.ui.free) return; if (q.th == null) q.th = .3; if (m.hold === 'th') { q.v = 0; return; }
      if (still) { const a = S0(s); q.th = a ? (q.th < 0 ? -a : a) : 0; q.v = 0; return; }
      if (abs(q.th) < .004 && AW(s) > 10) q.th = .004; for (let i = 0; i < 5; i++) [q.th, q.v] = M.step(q.th, q.v || 0, s.w, RR(s), 3, min(e, .05) / SP / 5);
    },
    view(m) { const {small, w, h, A} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), pw = small ? 196 : 380; return {x0, x1, b: {x: x1 - pw, y: A.y0 + (small ? 0 : 10), w: pw, h: h - A.y0 - (small ? 7 : 38)}, cx: x0 + (x1 - pw - x0) / 2}; },
    knobs(m) { if (!m.ui.free) return []; const {b} = this.view(m), {small} = m, x0 = b.x + (small ? 6 : 14), x1 = b.x + b.w - (small ? 6 : 14), q = m.mem.kb || [(x0 + x1) / 2, b.y + b.h / 2]; return [{id: 'th', x: q[0], y: q[1], r: 40}]; },
    pull(m, id, x) { const {b} = this.view(m), {small} = m, x0 = b.x + (small ? 6 : 14), x1 = b.x + b.w - (small ? 6 : 14); m.mem.th = clamp((x - (x0 + x1) / 2) / ((x1 - x0) / 2) * 115 * RAD, -112 * RAD, 112 * RAD); m.mem.v = 0; m.live = 2.5; m.dirty = true; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem, A} = m, t = still ? 0 : m.t, px = small ? 13 : 16, floor2 = h - (small ? 9 : 24), y0 = A.y0 + (small ? 0 : 10), phi = still ? .5 : mem.phi || 0; lab(g, w, h, m);
      const x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), W = x1 - x0, note = (x = x0 + (small ? 2 : 8), al = 'left') => { if (!still) pen.text(g, '3배 느린 화면', x, floor2 + (small ? 1 : 8), small ? 13 : 14, {al, halo: 0, c: '#6b573a'}); };
      const dial = (o, a, c = SEAT) => { /* 60° 를 재는 부채꼴 */ const r = o.r * .34; g.save(); g.translate(o.cx, o.cy); g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 20; i++) g.lineTo(r * sin(a * i / 20), r * cos(a * i / 20) * CT); g.closePath(); g.fillStyle = 'rgba(160,58,148,.18)'; g.fill(); g.strokeStyle = c; g.lineWidth = 1.5; g.stroke(); g.restore(); };
      if (ui.turn || ui.low || ui.fast || ui.aim) {
        const R = .2, my = floor2 - (small ? 14 : 34), room = my - (small ? 9 : 20) - y0 - (small ? 8 : 20), k = room / (2 * R * CT), cx = x0 + W * (small ? .42 : .46), cy = y0 + (small ? 8 : 20) + R * k * CT;
        const real = t / SP, om = still && ui.fast === 2 ? 20 : this.speed(m), loop = 9.6, a = ui.turn === 1 ? 0 : ui.turn === 2 ? (still ? 60 * RAD : RISE.at((t % loop) / SP).a) : ui.low ? (still ? 10 * RAD : LOW.at(real % 18).a) : ui.fast ? (ui.fast === 1 ? 60 * RAD : M.seat(om, R)) : ui.aim === 1 ? 0 : still ? S0(s) : setOf(s.w, R, 7).at((mem.c || 0) / SP).a;
        const o = {cx, cy, k, R, phi, a, my, floor: floor2, path: abs(a) > .2 && !ui.low ? 1 : 0}; const H = hoop(g, m, o); o.r = H.r;
        if (ui.fast === 2 || ui.fast === 1) pen.line(g, [[cx - H.r - (small ? 16 : 34), cy], [cx + H.r + (small ? 16 : 34), cy]], 'rgba(80,95,110,.6)', small ? 1.4 : 2, [6, 5]);
        const xt = cx + H.r + (small ? 24 : 60); pen.chip(g, `${num(om, ui.aim ? 1 : 0)} rad/s`, xt, cy - (small ? 52 : 104), small ? 15 : 20, {al: 'left', c: RIM, W: w}); if (ui.fast) pen.text(g, '90°', cx - H.r - (small ? 20 : 42), cy, px, {al: 'right', c: C.soft, w: 600});
        if (ui.turn === 2 || ui.fast === 2 || ui.aim === 2 || ui.fast === 1) pen.chip(g, `θ = ${num(abs(a) / RAD)}°`, xt, cy - (small ? 20 : 48), small ? 15 : 20, {al: 'left', c: SEAT, W: w}); if (ui.aim) { const z = 45 * RAD, r = H.r; for (const d of [-1, 1]) pen.line(g, [[cx, cy], [cx + d * r * sin(z) * 1.22, cy + r * cos(z) * CT * 1.22]], PULL, small ? 1.8 : 2.8, [6, 5]); pen.text(g, '45°', cx + r * sin(z) * 1.22 + (small ? 6 : 12), cy + r * cos(z) * CT * 1.22 + (small ? 4 : 6), px, {al: 'left', c: PULL, w: 700}); }
        if (ui.turn === 1) { const e = xt + (small ? 2 : 6), y = cy + (small ? 6 : 18); pen.text(g, small ? '10 rad/s면?' : '10 rad/s로 돌리면?', e, y, px, {al: 'left', c: C.soft, w: 600}); } if (ui.low) { const e = xt, y = cy - (small ? 20 : 48); pen.chip(g, ui.low === 2 ? '떨림 5 rad/s' : '떨림 ?', e, y, small ? 15 : 20, {al: 'left', c: BEAT, W: w}); } note(); return;
      }
      if (ui.ring) {
        const a = still ? 60 * RAD : key(t, [[0, 12], [.6, 12], [3, 60], [5.4, 60], [7, 88], [7.8, 88], [9.4, 12]]) * RAD, pw = small ? 176 : 370, R = .2, my = floor2 - (small ? 14 : 34), k = (my - (small ? 9 : 20) - y0 - (small ? 8 : 20)) / (2 * R * CT), cx = x0 + (W - pw) / 2 - (small ? 0 : 6), cy = y0 + (small ? 8 : 20) + R * k * CT, H = hoop(g, m, {cx, cy, k, R, phi, a, my, floor: floor2, path: 2}); void H; note();
        const b = {x: x1 - pw, y: y0, w: pw, h: h - y0 - (small ? 7 : 38)}, l = small ? 30 : 52, X = d => b.x + l + (b.w - l - (small ? 12 : 26)) * d / 90, yb = b.y + b.h - (small ? 34 : 56), yt = b.y + (small ? 28 : 50), Y = v => yb - (yb - yt) * v / 215, dg = a / RAD, hi = q => 1000 * M.lift(q * RAD, R), sp = q => 1000 * M.spin(q * RAD, 10, R); card(g, b.x, b.y, b.w, b.h);
        for (const v of [100, 200]) { pen.line(g, [[X(0), Y(v)], [X(90), Y(v)]], '#e8eef1', 1.2); pen.text(g, `${v}`, X(0) - (small ? 4 : 9), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[X(0), yt - 6], [X(0), yb], [X(90) + 6, yb]], '#8b97a2', 1.8); for (const d of [0, 60, 90]) pen.text(g, `${d}°`, X(d), yb + (small ? 12 : 17), small ? 13 : 15, {halo: 0, c: C.soft});
        pen.text(g, small ? 'mJ' : '에너지 (mJ)', b.x + (small ? 6 : 14), b.y + (small ? 12 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600}); pen.text(g, '도는 몫', b.x + b.w * (small ? .42 : .4), b.y + (small ? 12 : 22), px, {halo: 0, c: C.orangeT, w: 600}); pen.text(g, '높이의 몫', b.x + b.w - (small ? 8 : 18), b.y + (small ? 12 : 22), px, {al: 'right', halo: 0, c: HIGH, w: 600}); if (!small) pen.text(g, '구슬의 각 θ', X(90), b.y + b.h - 15, 15, {al: 'right', halo: 0, c: SEAT, w: 600});
        for (const [f, c] of [[hi, HIGH], [sp, OUT]]) { pen.line(g, Array.from({length: 46}, (_, i) => [X(i * 2), Y(f(i * 2))]), c, small ? 2.8 : 4.4); } pen.line(g, [[X(dg), yb], [X(dg), Y(max(hi(dg), sp(dg)))]], 'rgba(160,58,148,.6)', small ? 1.4 : 2, [4, 4]); for (const [f, c, d] of [[hi, HIGH, 1], [sp, OUT, -1]]) { const v = f(dg); pen.dot(g, X(dg), Y(v), small ? 5.6 : 8.5, '#fff'); pen.dot(g, X(dg), Y(v), small ? 4.2 : 6.4, c); if (dg > 24 && abs(hi(dg) - sp(dg)) > 28) pen.text(g, num(v), X(dg) + (small ? 8 : 14) * (sp(dg) > hi(dg) ? d : -d), Y(v) + (small ? 4 : 4), small ? 14 : 19, {al: (sp(dg) > hi(dg) ? d : -d) > 0 ? 'left' : 'right', halo: 4, c: d > 0 ? HIGH : C.orangeT, w: 700}); } return;
      }
      if (ui.split || ui.free) {
        const {b, cx} = this.view(m), om = ui.free ? s.w : still ? 10 : OMEGA.split(t), R = ui.free ? RR(s) : .2, my = floor2 - (small ? 14 : 34), k0 = (my - (small ? 9 : 20) - y0 - (small ? 26 : 50)) / (2 * .2 * CT), k = ui.free ? min(k0, ((b.x - x0) / 2 - (small ? 8 : 20)) / .4, k0 / 2) : min(k0, ((b.x - x0) / 2 - (small ? 8 : 20)) / .2), a = ui.free ? mem.th ?? S0(s) : M.seat(om, .2), bot = my - (small ? 9 : 20), cy = bot - R * k * CT;
        const H = hoop(g, m, {cx, cy, k, R, phi, a, my, floor: floor2, path: 1}); void H; pen.chip(g, `${num(om, 1)} rad/s`, cx, y0 + (small ? 11 : 20), small ? 14.5 : 19, {c: RIM}); note();
        const V = hill(g, m, b, om, R, a, ui.free ? {} : {lo: -.42, hi: 1.05}); if (ui.free) { mem.kb = [V.bx, V.by]; if (!m.used || m.hot === 'th' || m.hold === 'th') { const r = small ? 11 : 17; g.beginPath(); g.arc(V.bx, V.by, r, 0, 7); g.strokeStyle = SEAT; g.lineWidth = small ? 2 : 2.8; g.stroke(); for (const d of [-1, 1]) pen.area(g, [[V.bx + d * (r + (small ? 9 : 13)), V.by], [V.bx + d * (r + 3), V.by - (small ? 4 : 6)], [V.bx + d * (r + 3), V.by + (small ? 4 : 6)]], SEAT); } }
        pen.text(g, `θ = ${num(abs(a) / RAD)}°`, b.x + b.w - (small ? 8 : 18), b.y + (small ? 12 : 22), small ? 14 : 18, {al: 'right', halo: 0, c: SEAT, w: 700}); return;
      }
      if (ui.three) {
        const om = still ? 10 : OMEGA.three(t), L = [.08, .14, .2], gap = small ? 13 : 46, k = min((W - gap * 4) / .84, (floor2 - y0 - (small ? 32 : 78)) / (.4 * CT)), wd = .84 * k + gap * 2, my = floor2 - (small ? 13 : 32), cy = my - (small ? 8 : 18) - .2 * k * CT; let x = x0 + (W - wd) / 2; const d = M.G / om ** 2, yd = cy + d * k * CT;
        const C3 = L.map(R => { const c = x + R * k; x += 2 * R * k + gap; return c; }); L.forEach((R, i) => { hoop(g, m, {cx: C3[i], cy, k, R, phi: phi + i * .9, a: M.seat(om, R), my, floor: floor2, st: .07}); });
        pen.line(g, [[C3[0] - .08 * k - 6, cy], [C3[2] + .2 * k + 6, cy]], 'rgba(80,95,110,.6)', small ? 1.4 : 2, [6, 5]); pen.line(g, [[C3[0] - .08 * k - 6, yd], [C3[2] + .2 * k + 6, yd]], SEAT, small ? 1.6 : 2.4, [6, 5]); const xs = (C3[1] + .14 * k + C3[2] - .2 * k) / 2; pen.span(g, xs, cy, xs, yd, SEAT, small ? 2.6 : 4, small ? 4 : 7); pen.chip(g, `깊이 ${num(d * 100, 1)} cm`, C3[0], cy - .08 * k * CT - (small ? 21 : 44), fs, {c: SEAT, W: w}); pen.chip(g, `${num(om, 1)} rad/s`, C3[1], cy - .14 * k * CT - (small ? 18 : 40), fs, {c: RIM});
        L.forEach((R, i) => pen.text(g, `${num(R * 100)} cm`, C3[i] + (small ? 16 : 0), h - (small ? 7 : 12), px, {al: small ? 'left' : 'center', halo: 0, c: '#5b4526', w: 600})); return;
      }
      if (ui.wob) {
        const pw = small ? 150 : 300, b = {x: x1 - pw, y: y0, w: pw, h: h - y0 - (small ? 7 : 38)}, cw = (W - pw - (small ? 6 : 14)) / 2, r = min(cw / 2 - (small ? 8 : 24), (floor2 - y0 - (small ? 64 : 120)) / 2), cy = (y0 + floor2 - (small ? 8 : 14)) / 2, tm = still ? 0 : t % 8;
        const X = q => b.x + b.w / 2 + (b.w / 2 - (small ? 10 : 24)) * q / 16, yb = b.y + b.h - (small ? 34 : 56), Y = v => yb - 8 - v; card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? '바닥을 크게' : '골짜기 바닥을 크게 본 모습', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: '#3d7f52', w: 600}); pen.line(g, [[X(-16), yb], [X(16), yb]], '#7d8a94', 1.8); for (const d of [-10, 0, 10]) pen.text(g, `${d > 0 ? '+' : ''}${num(d)}°`, X(d), yb + (small ? 12 : 18), small ? 13 : 15, {halo: 0, c: C.soft});
        WOB.forEach((o, i) => {
          const cx = x0 + cw * (i + .5), a = o.L.at(tm).a, c = i ? OUT : BEAT, ct = i ? C.orangeT : BEAT; g.beginPath(); g.arc(cx, cy, r, PI / 2 - o.a - 10 * RAD, PI / 2 - o.a + 10 * RAD); g.strokeStyle = i ? 'rgba(217,100,12,.4)' : 'rgba(31,127,76,.4)'; g.lineWidth = small ? 13 : 24; g.lineCap = 'butt'; g.stroke(); flat(g, m, cx, cy, r, a);
          pen.chip(g, `${trim(o.w, 1)} rad/s`, cx, cy - r - (small ? 20 : 38), fs, {c: ct}); pen.text(g, `${num(o.T, 2)}초`, cx, cy, small ? 15 : 22, {c: ct, w: 700, halo: 5, hc: '#f7f1ea'}); if (!still) pen.text(g, `${floor(tm / o.T)}번`, cx, cy + r + (small ? 16 : 30), small ? 14 : 18, {c: ct, w: 600});
          const U = q => (M.veff(o.a + q * RAD, o.w, .2) - M.veff(o.a, o.w, .2)) * 1000, z = (yb - b.y - (small ? 34 : 62)) / 7.2, q = (a - o.a) / RAD; g.save(); g.beginPath(); g.rect(b.x + 4, b.y + (small ? 22 : 38), b.w - 8, yb - b.y); g.clip(); pen.line(g, Array.from({length: 49}, (_, j) => { const d = -16 + j * 32 / 48; return [X(d), Y(U(d) * z)]; }), c, small ? 2.8 : 4.4); pen.dot(g, X(q), Y(U(q) * z) - (small ? 5 : 9), small ? 6.4 : 11, '#fff'); pen.ball(g, X(q), Y(U(q) * z) - (small ? 5 : 9), small ? 5 : 9, i ? '#e08a3c' : '#3f9a66'); g.restore();
        }); pen.text(g, small ? '함께 돌며 본 모습' : '고리와 함께 돌며 본 모습이에요. 떨림은 진짜 빠르기예요', x0 + (small ? 2 : 8), floor2 + (small ? 1 : 8), small ? 13 : 14, {al: 'left', halo: 0, c: '#6b573a'}); return;
      }
      /* 합치기: 고리를 따라 당기는 두 힘 */
      const pw = small ? 150 : 300, b = {x: x1 - pw, y: y0, w: pw, h: h - y0 - (small ? 7 : 38)}, r = min((W - pw) / 2 - (small ? 26 : 60), (floor2 - y0 - (small ? 26 : 44)) / 2), cx = x0 + (W - pw) / 2 - (small ? 8 : 16), cy = y0 + (small ? 9 : 14) + r, a = still ? 40 * RAD : key(t, [[0, 25], [1.2, 25], [3.2, 60], [5.6, 60], [7, 82], [8.2, 82], [9.6, 25]]) * RAD, {P} = flat(g, m, cx, cy, r, a, {bead: 0}), p = P(a), u = small ? 5.4 : 10.5, tn = [cos(a), -sin(a)], f1 = 10 * sin(a), f2 = 20 * sin(a) * cos(a), br = small ? 6 : 10.5;
      const q = P(60 * RAD); pen.line(g, [[cx, cy], q], 'rgba(160,58,148,.55)', small ? 1.4 : 2, [5, 5]); pen.line(g, [[cx, cy], p], 'rgba(90,105,118,.7)', small ? 1.6 : 2.4); force(g, [p[0] - tn[0] * br * .6, p[1] - tn[1] * br * .6], [p[0] - tn[0] * (br + f1 * u), p[1] - tn[1] * (br + f1 * u)], PULL, small ? 5 : 8); force(g, [p[0] + tn[0] * br * .6, p[1] + tn[1] * br * .6], [p[0] + tn[0] * (br + f2 * u), p[1] + tn[1] * (br + f2 * u)], OUT, small ? 5 : 8); pen.dot(g, p[0], p[1], br + 1.6, '#fff'); pen.ball(g, p[0], p[1], br, '#d2543f'); pen.text(g, `θ = ${num(a / RAD)}°`, cx - (small ? 7 : 14), cy + r * .42, small ? 14 : 19, {al: 'right', c: SEAT, w: 700, halo: 4, hc: '#f7f1ea'});
      const yb = b.y + b.h - (small ? 44 : 72), yt = b.y + (small ? 40 : 66), Y = v => yb - (yb - yt) * v / 20, bw = b.w * .3; card(g, b.x, b.y, b.w, b.h); pen.line(g, [[b.x + 8, yb], [b.x + b.w - 8, yb]], '#8b97a2', 1.8); [[.28, 10, PULL, PULL, 'g'], [.72, 20 * cos(a), OUT, C.orangeT, small ? 'ω²R cos θ' : 'ω²R cos θ']].forEach(([k, v, c, tc, nm]) => { const X = b.x + b.w * k; pen.box(g, X - bw / 2, Y(v), bw, yb - Y(v), 3, c); pen.text(g, num(v, 1), X, Y(v) - (small ? 10 : 16), small ? 14 : 20, {halo: 3, c: tc, w: 700}); pen.text(g, nm, X, yb + (small ? 12 : 20), small ? 13 : 16, {halo: 0, c: tc, w: 600}); });
      pen.text(g, '고리를 따라 미는 세기', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: C.soft, w: 600}); const df = 20 * cos(a) - 10; pen.text(g, abs(df) < .25 ? '비겨요' : df > 0 ? '바깥으로 올라가요' : '아래로 내려와요', b.x + b.w / 2, b.y + b.h - (small ? 14 : 24), px, {halo: 0, c: abs(df) < .25 ? SEAT : df > 0 ? C.orangeT : PULL, w: 700}); pen.text(g, small ? '함께 돌며 본 모습' : '고리와 함께 돌며 본 모습이에요', x0 + (small ? 2 : 8), floor2 + (small ? 1 : 8), small ? 13 : 14, {al: 'left', halo: 0, c: '#6b573a'});
    },
  };
  Flow.add('X15-02', {parts: [wedge, whirl]});
})();
