/* X14-04 연성 진동: ① 이어진 두 진자(옮겨 가는 흔들림, 함께와 반대로, 두 모드의 합, 벌어지는 시간) ② 세 원자(통째로, 양쪽만, 거꾸로, 적외선, 실제 이산화 탄소).
   진자는 작게 흔들린다고 보고 k = mg/L = 8 N/m, m = 0.2 kg 로 실제 빠르기로 그린다. 원자는 한 줄 위에서만 움직이고 60조 배 느리게 그린다. 계산은 X14-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X14_04;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, sign} = Math, TAU = PI * 2;
  const LEFT = C.orange, LEFTT = C.orangeT, RIGHT = C.blue, SAME = C.green, OPP = C.red, LINK = '#3f7f86', TIME = C.plum, GREY = '#8b97a2';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const curve = (g, f, a, b, X, Y, c, wd, dash, n = 160) => { if (b - a > 1e-6) pen.line(g, Array.from({length: n + 1}, (_, i) => { const u = mix(a, b, i / n); return [X(u), Y(f(u))]; }), c, wd, dash); };
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 22), top = A.y0 + (small ? 4 : 14), bot = h - (small ? 8 : 20); return {x0, x1, W: x1 - x0, top, bot, H: bot - top}; };
  /* 두 점을 잇는 용수철. n 은 감긴 수라 늘어나도 그대로다 */
  const coil = (g, p, q, r, n, wd, c = '#9fb4b8', dk = '#4f6f75') => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = min(L * .1, r * 1.4), D = (L - 2 * s) / (n * 2);
    g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    pen.line(g, [[0, 0], [s, 0]], dk, wd); pen.line(g, [[L - s, 0], [L, 0]], dk, wd);
    for (let i = 1; i < n * 2; i += 2) pen.line(g, [[s + D * i, r], [s + D * (i + 1), -r]], '#6d8a90', wd * .85);
    for (let i = 0; i < n * 2; i += 2) { const l = [[s + D * i, -r], [s + D * (i + 1), r]]; pen.line(g, l, dk, wd * 1.5); pen.line(g, l, c, wd); }
    g.restore();
  };
  /* 다 흔들리면 멈췄다가 다시 당긴다. r 은 놓은 뒤의 시간, f 는 폭의 비율 */
  const cyc = (t, D = 8.4) => { const u = t % (D + 1.3); return still ? {r: 0, f: 1} : u < D ? {r: u, f: 1} : u < D + .6 ? {r: u, f: 1 - ease((u - D) / .6)} : {r: 0, f: ease((u - D - .6) / .7)}; };

  /* ══ 1. 이어진 두 진자 ══ x 는 오른쪽이 + (cm) */
  const KG = 8, MB = .2, LEN = 25, W1 = M.w1(KG, MB), W2 = c => M.w2(KG, c, MB), HALF = s => M.swap(W1, W2(s.c)), at = (r, s, v = W2(s.c)) => M.pair(r, s.p, s.q, W1, v);
  const room = (g, w, h, m) => {
    const {A, small} = m, q = small ? .5 : 1, y = h - (small ? 12 : 26); pen.fade(g, 0, 0, w, h, '#f6f1e6', '#fdfbf6');
    for (let x = A.x0; x < w; x += 92 * q) pen.box(g, x, 0, 46 * q, y, 0, 'rgba(225,212,186,.18)');
    pen.fade(g, 0, y, w, h - y, '#d9c5a2', '#c9b18a'); pen.box(g, 0, y, w, small ? 1.5 : 3, 0, '#b99f76');
  };
  /* 자리 잡기. R {x, w} 안에 두 추가 8 cm 까지 흔들려도 들어온다 */
  const geo = (m, R, o = {}) => {
    const {small} = m, Z = zone(m), q = o.q || 1, r = (small ? 11 : 20) * q, L = min(Z.H * (o.h || .68), (R.w - 2 * r - (small ? 6 : 16)) / 1.74), z = L / LEN, cx = R.x + R.w / 2;
    return {r, L, z, cx, top: Z.top + (small ? 6 : 10) + (o.dy || 0), gap: L * 1.06, X: [cx - L * .53, cx + L * .53], q};
  };
  const bobAt = (G, X, x) => [X + x * G.z, G.top + sqrt(max(0, G.L * G.L - (x * G.z) ** 2))];
  const stand = (g, m, G, xs) => {
    const {small, h} = m, t = small ? 5 : 10, a = min(...xs) - G.L * .16, b = max(...xs) + G.L * .16;
    if (!G.bare) for (const x of [a - 8 * G.z, b + 8 * G.z]) { const p = clamp(x, zone(m).x0, zone(m).x1); pen.box(g, p - t * .4, G.top - t * .5, t * .8, h - (small ? 12 : 26) - G.top, 2, '#c3a273'); pen.box(g, p - t * 2, h - (small ? 16 : 34), t * 4, small ? 5 : 9, 2, '#a98655'); }
    const p = G.bare ? a : clamp(a - 8 * G.z, zone(m).x0, zone(m).x1), q = G.bare ? b : clamp(b + 8 * G.z, zone(m).x0, zone(m).x1);
    pen.box(g, p - t * .8, G.top - t, q - p + t * 1.6, t, 3, '#b08a57'); pen.box(g, p - t * .8, G.top - t, q - p + t * 1.6, t * .4, 2, '#cba774');
  };
  const bob = (g, m, G, X, x, c, o = {}) => {
    const p = bobAt(G, X, x), {small} = m; if (o.ref !== 0) pen.line(g, [[X, G.top], [X, G.top + G.L + G.r * 1.5]], 'rgba(90,80,60,.28)', small ? 1.1 : 1.6, [4, 5]);
    pen.line(g, [[X, G.top], p], '#5b6570', small ? 1.5 : 2.6); pen.dot(g, X, G.top, small ? 2 : 3.6, '#5b6570'); return p;
  };
  /* 두 추와 잇는 용수철 */
  const duo = (g, m, G, x, o = {}) => {
    const {small} = m, P = G.X.map((X, i) => bob(g, m, G, X, x[i], 0, o)), r = G.r;
    if (o.rod) { pen.line(g, P, '#4f6f75', small ? 4 : 8); pen.line(g, P, '#9fb4b8', small ? 2 : 4); } else coil(g, [P[0][0] + r * .9, P[0][1]], [P[1][0] - r * .9, P[1][1]], (small ? 5.4 : 10) * G.q * (o.fat || 1), 7, (small ? 1.4 : 2.5) * G.q * (o.thin || 1));
    pen.ball(g, ...P[0], r, '#e07b2a'); pen.ball(g, ...P[1], r, '#4a83d2');
    return P;
  };
  /* 처음 자리에서 추까지의 화살표 */
  const shift = (g, m, G, x, y, cs) => G.X.forEach((X, i) => { const d = x[i] * G.z; if (abs(d) > 5) pen.arrow(g, X, y, X + d, y, cs[i], (m.small ? 3.2 : 5.6) * max(.7, G.q)); else pen.dot(g, X, y, m.small ? 2 : 3.4, cs[i]); });
  const arm = (g, m, x, y, r) => { const k = m.small ? .5 : 1, b = m.h; pen.line(g, [[x + 26 * k, b + 20], [x + 5 * k, y + r + 30 * k]], '#6b8f78', 24 * k); pen.line(g, [[x + 6 * k, y + r + 28 * k], [x + 2 * k, y + r + 12 * k]], '#f0c39c', 17 * k); pen.box(g, x - 14 * k, y + r - 7 * k, 30 * k, 20 * k, 8 * k, '#f0c39c'); for (let i = 0; i < 3; i++) pen.line(g, [[x - 7 * k + i * 8 * k, y + r - 5 * k], [x - 7 * k + i * 8 * k, y + r + 5 * k]], '#d9a57c', 1.5 * k); };
  /* 흔들린 기록. 창 하나의 길이는 S 초이고, 다 차면 흘러간다 */
  const rec = (g, m, B, s, r, S, o = {}) => {
    const {small} = m, px = small ? 13 : 15, v = W2(s.c), a = B.x + (small ? 8 : 18), b = B.x + B.w - (small ? 8 : 18), t0 = max(0, r - S), X = t => a + (b - a) * (t - t0) / S, en = o.en, F = en ? [.24, .61] : [.29, .73], hh = B.h * (en ? .125 : .165), hi = max(8, abs(s.p), abs(s.q)), q = hh / hi;
    card(g, B.x, B.y, B.w, B.h);
    F.forEach((f, i) => {
      const cy = B.y + B.h * f, c = i ? RIGHT : LEFT; pen.text(g, i ? '오른쪽 추' : '왼쪽 추', a, cy - hh - (small ? 9 : 15), px, {al: 'left', halo: 0, w: 600, c: i ? RIGHT : LEFTT});
      pen.line(g, [[a, cy], [b, cy]], '#cfd6dd', 1.3, [5, 4]);
      for (const e of [1, -1]) curve(g, t => e * M.width(t, s.p, s.q, W1, v)[i], t0, min(r, t0 + S), X, y => cy - y * q, 'rgba(160,58,148,.4)', small ? 1.2 : 1.8, [5, 5], 60);
      curve(g, t => M.pair(t, s.p, s.q, W1, v).x[i], t0, min(r, t0 + S), X, y => cy - y * q, c, small ? 1.8 : 3, 0, small ? 170 : 260);
      pen.dot(g, X(min(r, t0 + S)), cy - M.pair(r, s.p, s.q, W1, v).x[i] * q, small ? 3.4 : 6, c);
    });
    (o.marks || []).forEach(([t, n, c]) => { if (t > t0 && t < t0 + S) { pen.line(g, [[X(t), B.y + (small ? 22 : 40)], [X(t), B.y + B.h - (small ? 8 : 16)]], c, small ? 1.4 : 2.2, [5, 4]); pen.text(g, n, X(t), B.y + (small ? 12 : 22), px, {w: 600, c, halo: 0}); } });
    if (en) {
      const E = M.energy(M.pair(r, s.p, s.q, W1, v), KG, s.c, MB), T = E[0] + E[1] + E[2] || 1, y = B.y + B.h * .86, hb = small ? 13 : 24; let x = a;
      pen.text(g, small ? '에너지' : '에너지: 왼쪽 추 · 용수철 · 오른쪽 추', a, y - (small ? 9 : 16), px, {al: 'left', halo: 0, w: 600, c: C.soft});
      [[E[0], LEFT], [E[2], '#7fb0b6'], [E[1], RIGHT]].forEach(([e, c]) => { const w = (b - a) * e / T; if (w > .5) pen.box(g, x, y, w, hb, 0, c); x += w; });
    }
    return {X};
  };
  /* 두 바늘. 오른쪽을 가리킬 때 가장 오른쪽에 있다 */
  const dial = (g, m, x, y, R, u, v) => {
    const {small} = m, T = (a, r) => [x + r * cos(a), y - r * sin(a)]; pen.dot(g, x, y, R + (small ? 3 : 6), '#fff'); g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = '#d6cdbb'; g.lineWidth = small ? 1.8 : 3; g.stroke();
    let d = (v - u) % TAU; const far = d > PI; if (d > .02) { const e = far ? d - TAU : d; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R * .5, -u, -u - e, e > 0); g.closePath(); g.fillStyle = 'rgba(160,58,148,.18)'; g.fill(); }
    pen.arrow(g, x, y, ...T(u, R * .93), SAME, small ? 3 : 5.6); pen.arrow(g, x, y, ...T(v, R * .93), OPP, small ? 3 : 5.6); pen.dot(g, x, y, small ? 3 : 5, C.ink);
    return (far ? TAU - d : d) * 180 / PI;
  };
  const run = m => (still ? (m.ui.at0 ? 0 : HALF(m.s)) : m.mem.r || 0);
  const sideP = m => { const Z = zone(m), lw = Z.W * (m.small ? .48 : .46); return {R: {x: Z.x0, w: lw}, B: {x: Z.x0 + lw + (m.small ? 2 : 8), y: Z.top, w: Z.W - lw - (m.small ? 2 : 8), h: Z.H}}; };
  const freeG = m => geo(m, sideP(m).R, {h: .6}), knobY = (m, G) => G.top + G.L + G.r + (m.small ? 26 : 48);
  const tuneG = m => { const Z = zone(m); return geo(m, {x: Z.x0 + Z.W * .08, w: Z.W * .84}, {h: .64}); };

  const pend = {
    k: '두 진자', nick: '이어진 두 진자',
    s: {c: 1, q: 0, p: 8}, b: {c: 1, q: 0, p: 8}, act: 'c', cols: '1.1fr 1.05fr 1.15fr',
    n: {
      c: {i: 1, at: [0, 0], n: '잇는 용수철 k′', u: 'N/m', d: 1, min: .3, max: 4, step: .1, x0: 0, c: LINK},
      q: {i: 1, at: [0, 1], n: '오른쪽 추의 처음 자리', u: 'cm', d: 0, min: -8, max: 8, step: 1, x0: -8, c: RIGHT, tag: () => ''},
      w: {at: [1, 0], n: '반대로 모드 ω₂', u: 'rad/s', d: 2, c: OPP, f: s => W2(s.c), tag: () => '', e: s => `√((8 + 2 × ${tint(LINK, num(s.c, 1))}) ÷ 0.2)`},
      a: {at: [1, 1], n: '함께 모드의 몫', u: 'cm', d: 1, c: SAME, f: s => M.split(s.p, s.q).a, tag: () => '', e: s => `반대로 모드의 몫은 ${tint(OPP, num(M.split(s.p, s.q).b, 1))}`},
      T: {at: [2, 0], n: '옮겨 가는 시간', u: '초', d: 1, c: TIME, f: HALF, lo: () => 0, e: s => `3.14 ÷ (${tint(OPP, num(W2(s.c), 2))} − ${tint(SAME, num(W1, 2))})`},
      z: {at: [2, 1], n: '폭이 가장 작아질 때', u: 'cm', d: 1, c: TIME, f: s => M.least(s.p, s.q), lo: () => 0, hi: () => 8.6, tag: s => (M.least(s.p, s.q) < .01 ? '멈춰요' : abs(abs(s.p) - abs(s.q)) < .01 ? '그대로' : ''), e: s => { const {a, b} = M.split(s.p, s.q); return `| ${tint(SAME, num(abs(a), 1))} − ${tint(OPP, num(abs(b), 1))} |`; }},
    },
    l: [['c', 'w', '셀수록 빨라요'], ['w', 'T', '차이가 클수록 짧아요'], ['q', 'a', '두 자리의 평균'], ['a', 'z', '반씩 섞이면 0']],
    enter(m) { m.mem.r = 0; m.mem.own = 0; },
    touch(m) { m.mem.own = 1; m.mem.r = 0; },
    tick(m, e) { m.mem.r = m.ui.wait === 1 || m.hold ? 0 : (m.mem.r || 0) + e; },
    knobs(m) { if (!m.ui.k) return []; const G = m.ui.k > 1 ? tuneG(m) : freeG(m), y = knobY(m, G), k = i => ({id: 'pq'[i], x: G.X[i] + m.s['pq'[i]] * G.z, y, r: m.small ? 24 : 38}); return m.ui.k > 1 ? [k(1)] : [k(0), k(1)]; },
    pull(m, id, x) { const G = m.ui.k > 1 ? tuneG(m) : freeG(m); m.mem.own = 1; m.mem.r = 0; m.set({[id]: clamp(round((x - G.X[id === 'p' ? 0 : 1]) / G.z), -8, 8)}, 'q'); },
    steps: [
      {
        k: '예상', h: '왼쪽 추만 당겼다 놓으면<br>나중에 어떻게 될까요?', p: '길이가 같은 두 진자를 약한 용수철로 이었어요. 오른쪽 추는 가운데에 잡아 두고 왼쪽 추만 8 cm 당겨요. 그리고 둘을 함께 놓아요.',
        s: {c: 1, q: 0, p: 8}, show: [], fix: 1, ui: {pull: 1}, ask: ['왼쪽만 계속 흔들린다', '둘이 반씩 흔들리게 된다', '왼쪽이 멈추고 오른쪽만 흔들린다'],
        a: {h: '왼쪽이 멈추고<br>오른쪽만 흔들려요', ui: {swing: 1}, enter: m => { m.mem.r = 0; }, p: ['용수철이 옆 추를 조금씩 흔들어요. 4초쯤 지나면 왼쪽은 멈춰요.', '반씩 흔들리는 순간을 지나 계속 옮겨 가요. 4초쯤 지나면 왼쪽은 멈춰요.', '맞아요. 4초쯤 지나면 왼쪽이 멈추고, 그다음에는 왼쪽으로 되돌아와요.']},
        go: '왜 옮겨 갈까요?',
      },
      {
        k: '옮김', h: '왼쪽이 잃은 에너지를<br>오른쪽이 받아요', p: '왼쪽 추가 용수철을 밀고 당기며 오른쪽 추에 일을 해요. 에너지의 합은 그대로예요. 다 옮겨 가면 이번에는 오른쪽이 왼쪽을 흔들어 되돌아와요.',
        s: {c: 1, q: 0, p: 8}, show: ['w', 'T', 'z'], lit: ['T', 'z'], fix: 1, ui: {rec: 1},
      },
      {
        k: '함께', h: '함께 흔들면 용수철이<br>없는 것과 같아요', p: '같은 쪽으로 같은 만큼 당겼다 놓으면 용수철의 길이가 그대로예요. 그래서 혼자인 추와 박자가 똑같아요. 폭도 변하지 않아요. <b>ω₁ = √(k/m)</b> 진자에서 k는 mg/L이에요.',
        s: {c: 1, q: 8, p: 8}, b: {c: 1, q: 0, p: 8}, act: 'q', show: ['a', 'z'], lit: ['q', 'a', 'z'], fix: 1, ui: {trio: 1, at0: 1},
      },
      {
        k: '반대로', h: '반대로 흔들면 용수철이<br>더 당겨 빨라져요', p: '추가 x만큼 가면 용수철은 2x만큼 늘거나 줄어요. 그만큼 더 세게 되돌리니 혼자인 추보다 앞서가요. 이때도 폭은 변하지 않아요. <b>ω₂ = √((k + 2k′)/m)</b>',
        s: {c: 1, q: -8, p: 8}, b: {c: 1, q: 0, p: 8}, act: 'q', show: ['w', 'a', 'z'], lit: ['c', 'w'], fix: 1, ui: {trio: 2, at0: 1},
      },
      {
        k: '더하기', h: '어떤 흔들림이든<br>두 모드를 더한 거예요', p: '이렇게 폭이 변하지 않는 두 흔들림을 <b>모드</b>라고 해요. 왼쪽만 8 cm 당긴 모습은 함께 4 cm와 반대로 4 cm의 합이에요. 놓은 뒤에도 늘 둘을 더하면 실제 모습이 돼요.',
        s: {c: 1, q: 0, p: 8}, show: ['w', 'a', 'z'], lit: ['q', 'a', 'z'], fix: 1, ui: {add: 1, at0: 1},
      },
      {
        k: '시간', h: '두 모드가 반 바퀴<br>벌어지면 다 옮겨 가요', p: '초록 바늘이 함께 모드, 빨간 바늘이 반대로 모드예요. 바늘이 겹치면 왼쪽만, 반대쪽을 보면 오른쪽만 흔들려요. 두 빠르기의 차가 클수록 빨리 벌어져요. <b>T = π ÷ (ω₂ − ω₁)</b>',
        s: {c: 1, q: 0, p: 8}, fix: 1, ui: {dial: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const e = M.least(s.p, s.q), t = `${num(HALF(s), 1)}초마다`; return !s.p && !s.q ? '두 추가 모두<br>가만히 있어요' : abs(abs(s.p) - abs(s.q)) < .01 ? `${s.p === s.q ? '함께' : '반대로'} 모드뿐이라<br>옮겨 가지 않아요` : e < .01 ? `${t} 흔들림이<br>모두 옮겨 가요` : `${t} 두 추가<br>폭을 맞바꿔요`; },
        p: '추 아래의 손잡이를 끌어 두 추의 처음 자리를 정하고 놓아 보세요. 잇는 용수철도 바꿔 보세요. 언제 옮겨 가지 않나요?',
        s: {c: 1, q: 4, p: 8}, b: {c: 1, q: 0, p: 8}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '잇는 용수철의 k′은<br>몇 N/m일까요?', p: '1 kg짜리 추 두 개를 함께 흔들면 ω₁ = 4 rad/s, 반대로 흔들면 ω₂ = 5 rad/s예요.',
            s: {c: 1, q: 0, p: 8}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, ask: ['1 N/m', '4.5 N/m', '9 N/m'], ok: 1,
            yes: '맞았어요. 4.5 N/m예요', yp: 'mω₁² = k이고 mω₂² = k + 2k′이에요. 두 식을 빼면 2k′ = 25 − 16 = 9이니 k′ = 4.5 N/m예요.',
            why: ['빠르기의 차가 아니라 제곱의 차를 써야 해요.', '', '9는 2k′이에요. 반대로 흔들면 용수철이 추가 간 거리의 2배로 늘어나요.'],
          },
          {
            h: '흔들림이 옮겨 가지 않게<br>오른쪽 추를 놓으세요', p: '왼쪽 추는 8 cm 당겨 두었어요. 오른쪽 추의 처음 자리를 정하고 둘을 함께 놓아 보세요.',
            s: {c: 1, q: 3, p: 8}, b: {c: 1, q: 3, p: 8}, show: [], lit: ['q'], fix: ['c'], ui: {tune: 1, wait: 1, k: 2}, after: {tune: 2, wait: 0, k: 0}, btn: '놓기', throw: m => { m.mem.r = 0; return 5; },
            ok: ({s}) => abs(s.q) === 8, yes: '맞았어요. 폭이 그대로예요', yp: '같은 쪽으로 8 cm면 함께 모드, 반대쪽으로 8 cm면 반대로 모드만 남아요. 모드가 하나뿐이면 폭은 변하지 않아요.',
            no: ({s}) => (s.q === 0 ? '모두 옮겨 갔어요. 함께와 반대로가 반씩 섞였기 때문이에요.' : `왼쪽의 폭이 8 cm에서 ${abs(s.q)} cm까지 줄었어요. 아직 두 모드가 섞여 있어요.`),
          },
          {
            h: '용수철이 약하면<br>덜 옮겨 갈까요?', p: '잇는 용수철을 1 N/m에서 0.5 N/m로 바꿨어요. 이번에도 왼쪽 추만 당겼다가 놓을 거예요.',
            s: {c: .5, q: 0, p: 8}, b: {c: 1, q: 0, p: 8}, show: [], lit: [], keep: 1, fix: 1, ui: {pull: 1}, after: {pull: 0, weak: 1}, then: m => { m.mem.r = 0; }, ask: ['절반쯤만 옮겨 간다', '더 오래 걸려 모두 옮겨 간다', '같은 시간에 모두 옮겨 간다'], ok: 1,
            yes: '맞았어요. 8.2초 걸려요', yp: 'k′이 약하면 ω₂가 6.71 rad/s로 ω₁에 가까워져요. 천천히 벌어질 뿐 반 바퀴가 되면 모두 옮겨 가요. 3.14 ÷ (6.71 − 6.32) = 8.2초예요.',
            why: ['용수철이 약하면 한 번에 조금씩 옮겨 가요. 하지만 같은 쪽으로 계속 쌓여요.', '', 'ω₂가 ω₁에 가까워졌어요. 두 바늘이 반 바퀴 벌어지는 데 더 오래 걸려요.'],
          },
          {
            h: '두 추를 막대로 이으면<br>얼마나 빨리 흔들릴까요?', p: '용수철 대신 늘지도 줄지도 않는 아주 가벼운 막대로 이었어요. 오른쪽에 있는 혼자인 추와 견줘 보세요.',
            s: {c: 4, q: 8, p: 8}, b: {c: 4, q: 8, p: 8}, show: [], lit: [], keep: 1, fix: 1, ui: {rod: 1, at0: 1}, after: {rod: 2}, then: m => { m.t = 0; }, ask: ['혼자인 추보다 빠르다', '혼자인 추와 같다', '혼자인 추보다 느리다'], ok: 1,
            yes: '맞았어요. 박자가 같아요', yp: '막대는 k′이 끝없이 큰 용수철이에요. 반대로 모드는 사라지고 함께 모드만 남아요. 함께 갈 때는 막대가 밀지도 당기지도 않아 혼자인 추와 같아요.',
            why: ['k′이 클수록 빨라지는 것은 반대로 모드예요. 막대로 이으면 반대로 움직일 수 없어요.', '', '질량이 2배지만 되돌리는 힘도 2배예요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, A} = m, Z = zone(m), px = small ? 13 : 16, CR = '250,247,239', all = {x: Z.x0 + Z.W * .08, w: Z.W * .84}, r = run(m); room(g, w, h, m);
      if (ui.pull) {
        const G = geo(m, all, {h: .66}), x = still ? 8 : key(m.t, [[0, 0], [.5, 0], [2.1, 8], [6.4, 8], [7.4, 0], [7.8, 0]]); stand(g, m, G, G.X); const P = G.X.map((X, i) => bobAt(G, X, i ? 0 : x)); P.forEach(p => arm(g, m, ...p, G.r)); duo(g, m, G, [x, 0], {thin: s.c < 1 ? .7 : 1});
        pen.chip(g, '당기기', G.X[0] - G.r * 1.9, G.top + G.L * .98, px, {al: 'right', c: LEFTT, W: w}); pen.chip(g, '잡아 두기', G.X[1] + G.r * 1.9, G.top + G.L * .98, px, {al: 'left', c: RIGHT, W: w});
      } else if (ui.swing || ui.tune) {
        const G = ui.tune ? tuneG(m) : geo(m, all, {h: .7}), q = ui.wait === 1 ? 0 : r, e = at(q, s); stand(g, m, G, G.X); duo(g, m, G, e.x);
        const Y = knobY(m, G), W = M.width(q, s.p, s.q, W1, W2(s.c));
        if (ui.swing) W.forEach((v, i) => { if (v < 1.6) pen.chip(g, '멈췄어요', G.X[i], G.top + G.L + G.r + (small ? 16 : 32), px, {c: i ? RIGHT : LEFTT, W: w}); });
        if (ui.wait === 1) { pen.line(g, [[G.X[1] - 8 * G.z, Y], [G.X[1] + 8 * G.z, Y]], '#b9ad97', small ? 2 : 3.4); for (const v of [-8, 0, 8]) pen.line(g, [[G.X[1] + v * G.z, Y - (small ? 4 : 8)], [G.X[1] + v * G.z, Y + (small ? 4 : 8)]], '#b9ad97', small ? 1.6 : 2.6); pen.knob(g, G.X[1] + s.q * G.z, Y, RIGHT, 'x', m.hot === 'q' || m.hold === 'q', small ? 10 : 13); pen.chip(g, `왼쪽 8 cm`, G.X[0] + 4 * G.z, Y, px, {c: LEFTT, W: w}); }
        else if (ui.tune) { const y = Y - (small ? 6 : 10), hb = small ? 4 : 8; W.forEach((v, i) => { pen.box(g, G.X[i] - v * G.z, y, max(2, 2 * v * G.z), hb, 2, i ? RIGHT : LEFT); }); pen.text(g, small ? '막대는 폭' : '막대는 지금 흔들리는 폭이에요', G.cx, y + (small ? 15 : 26), px, {c: C.soft}); }
      } else if (ui.rec || ui.free || ui.weak) {
        const {R, B} = sideP(m), G = ui.free ? freeG(m) : geo(m, R, {h: .7}), held = ui.free && m.hold && m.hold !== 'c', q = still && (ui.rec || ui.weak) ? (ui.weak ? 9.4 : 8.4) : ui.weak ? min(m.mem.r % 11.4, 10) : r, fd = ui.weak && !still ? ease((11.4 - m.mem.r % 11.4) / .6) : 1, e = at(q, s); stand(g, m, G, G.X); duo(g, m, G, held ? [s.p, s.q] : e.x.map(v => v * fd), {thin: clamp(.6 + s.c * .4, .7, 1.7)});
        rec(g, m, B, s, ui.free && still ? 8.4 : q, ui.weak ? 9.8 : 8.6, {en: !ui.weak, marks: ui.weak ? [[HALF({c: 1}), '4.2초', GREY], [HALF(s), '8.2초', TIME]] : 0});
        if (ui.free) { const Y = knobY(m, G); [['p', LEFT], ['q', RIGHT]].forEach(([id, c], i) => { pen.line(g, [[G.X[i] - 8 * G.z, Y], [G.X[i] + 8 * G.z, Y]], '#b9ad97', small ? 2 : 3.4); pen.line(g, [[G.X[i], Y - (small ? 4 : 8)], [G.X[i], Y + (small ? 4 : 8)]], '#b9ad97', small ? 1.6 : 2.6); pen.knob(g, G.X[i] + s[id] * G.z, Y, c, 'x', m.hot === id || m.hold === id, small ? 9 : 13); }); pen.text(g, small ? '처음 자리' : '처음 자리를 끌어 정해요', G.cx, Y + (small ? 19 : 32), px, {c: C.soft}); }
      } else if (ui.trio || ui.rod) {
        /* 이어진 두 추와 혼자인 추 */
        const G = geo(m, {x: Z.x0, w: Z.W * (small ? .66 : .64)}, {h: .62}), S = Z.x0 + Z.W * (small ? .83 : .82), op = ui.trio > 1, wait = ui.rod === 1, D = 8.4, {r: q, f} = cyc(m.t, D), v = op ? W2(s.c) : W1, x = wait ? (still ? 8 : key(m.t, [[0, 0], [.4, 0], [2, 8], [6, 8], [7.2, 0], [7.6, 0]])) : 8 * f * cos(v * q), y = wait ? x : 8 * f * cos(W1 * q), Q = min(q, D), P = [x, op ? -x : x];
        stand(g, m, G, [G.X[0], S]); duo(g, m, G, P, {rod: ui.rod}); const b = bob(g, m, G, S, y); pen.ball(g, ...b, G.r, '#9aa5b0');
        const Y = G.top + G.L + G.r + (small ? 14 : 28), n = u => `${floor(Q * u / TAU + 1e-6)}번`;
        if (op) { shift(g, m, G, P, Y - (small ? 4 : 8), [LEFT, RIGHT]); const d = abs(x) * G.z; pen.box(g, G.cx - d, Y + (small ? 5 : 10), max(2, 2 * d), small ? 5 : 9, 2, LINK); pen.text(g, small ? '용수철의 변화' : '용수철이 늘거나 준 길이', G.cx, Y + (small ? 19 : 36), px, {w: 600, c: LINK}); }
        if (!wait) { pen.chip(g, n(v), G.cx, G.top + G.L * .3, small ? 14 : 18, {c: op ? OPP : SAME, W: w}); pen.chip(g, n(W1), S, Y + (small ? 29 : 46), small ? 14 : 18, {c: '#5f6b77', W: w}); }
        if (!op) pen.chip(g, ui.rod ? '막대로 이은 추' : '함께', G.cx, Y + (small ? 2 : 6), px, {c: ui.rod ? '#4f6f75' : SAME, W: w}); pen.chip(g, small ? '혼자' : '혼자인 추', S, Y + (small ? 2 : 6), px, {c: '#5f6b77', W: w});
      } else if (ui.add) {
        /* 함께 + 반대로 = 실제 */
        const {r: q, f} = cyc(m.t), e = at(q, s), cw = Z.W / 3, L = [[[e.A, e.A], '함께 4 cm', SAME], [[e.B, -e.B], '반대로 4 cm', OPP], [e.x, small ? '더한 모습' : '더한 모습 = 실제', C.ink]];
        L.forEach(([x, n, c], i) => { const G = geo(m, {x: Z.x0 + cw * i, w: cw}, {h: .38, q: small ? .8 : .82}); G.bare = 1; x = x.map(v => v * f); stand(g, m, G, G.X); duo(g, m, G, x, {fat: .9}); const y = G.top + G.L + G.r + (small ? 10 : 20); shift(g, m, G, x, y, i < 2 ? [c, c] : [LEFT, RIGHT]); pen.chip(g, n, G.cx, y + (small ? 20 : 36), px, {c, W: w}); if (i) pen.text(g, i > 1 ? '=' : '+', Z.x0 + cw * i, G.top + G.L * .62, small ? 22 : 40, {w: 700, c: '#6b6253'}); });
        /* 왼쪽 추의 기록: 두 모드의 곡선을 더하면 실제 곡선 */
        const B = {x: Z.x0, y: Z.top + Z.H * (small ? .66 : .64), w: Z.W}; B.h = Z.bot + (small ? 4 : 10) - B.y; const a = B.x + (small ? 62 : 118), b = B.x + B.w - (small ? 8 : 18), cy = B.y + B.h / 2, k = B.h * .4 / 8, T = 8.4, q1 = still ? T : min(q, T), X = v => a + (b - a) * v / T; card(g, B.x, B.y, B.w, B.h); pen.text(g, '왼쪽 추', B.x + (small ? 8 : 20), cy, px, {al: 'left', halo: 0, w: 600, c: LEFTT}); pen.line(g, [[a, cy], [b, cy]], '#cfd6dd', 1.3, [5, 4]);
        g.save(); g.globalAlpha = q > T || !q && !still ? f : 1; [[v => at(v, s).A, SAME, .55], [v => at(v, s).B, OPP, .55], [v => at(v, s).x[0], LEFT, 1]].forEach(([u, c, e]) => { curve(g, u, 0, q1, X, v => cy - v * k, c, (small ? 2 : 3.4) * e, 0, small ? 170 : 260); if (!still) pen.dot(g, X(q1), cy - u(q1) * k, (small ? 3.4 : 6) * (e < 1 ? .75 : 1), c); }); g.restore();
      } else if (ui.dial) {
        const R = {x: Z.x0, w: Z.W * (small ? .54 : .52)}, G = geo(m, R, {h: .7}), e = at(r, s); stand(g, m, G, G.X); duo(g, m, G, e.x); const x = Z.x0 + Z.W * (small ? .79 : .78), y = Z.top + Z.H * (small ? .47 : .43), q = min(Z.H * .35, Z.W * .19), a = dial(g, m, x, y, q, W1 * r, W2(s.c) * r);
        pen.chip(g, `벌어진 각 ${num(a)}°`, x, y + q + (small ? 17 : 34), px, {c: TIME, W: w}); if (!small) { pen.text(g, '함께', x - q * .5, y + q + 66, px, {w: 600, c: SAME}); pen.text(g, '반대로', x + q * .5, y + q + 66, px, {w: 600, c: OPP}); }
      } else if (ui.calc) {
        const cw = Z.W / 2, t = still ? 0 : m.t; [[4, 1, '함께 ω₁ = 4', SAME], [5, -1, '반대로 ω₂ = 5', OPP]].forEach(([v, d, n, c], i) => { const G = geo(m, {x: Z.x0 + cw * i, w: cw}, {h: .66}); G.bare = 1; const x = 8 * cos(v * t); stand(g, m, G, G.X); duo(g, m, G, [x, d * x]); pen.chip(g, n, G.cx, G.top + G.L + G.r + (small ? 18 : 36), px, {c, W: w}); if (i) pen.chip(g, ui.calc > 1 ? 'k′ = 4.5 N/m' : 'k′ = ?', G.cx, G.top + G.L + G.r + (small ? 47 : 84), small ? 14 : 18, {c: LINK, W: w}); });
      }
      veil(g, A.x0, h, CR);
    },
  };

  /* ══ 2. 세 원자 ══ */
  const SYM = C.blue, ANTI = C.orange, ANTIT = C.orangeT, ALL = '#66737f', MASS = C.green, BOND = LINK, RAT = C.plum, MO = 16, SLOW = 60, om = v => TAU * v / SLOW, NU2 = s => M.sym(s.k, MO), NU3 = s => M.anti(s.k, MO, s.M);
  const air = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#e6f1f1', '#fafdfc'); const {A, small} = m; for (let i = 0; i < 26; i++) pen.dot(g, A.x0 + (w - A.x0) * ((i * .7549 + .1) % 1), h * ((i * .5698 + .3) % 1), small ? 1.6 : 3, 'rgba(110,160,165,.18)'); };
  /* 분자. X, Y 는 원자마다 밀린 거리(px), d 는 원자 사이, r 은 산소의 반지름 */
  const mol = (g, m, cx, y, d, r, X, o = {}) => {
    const {small} = m, Y = o.Y || [0, 0, 0], P = [-1, 0, 1].map((e, i) => [cx + e * d + X[i], y + Y[i]]), rc = o.rc || r * .9, N = o.two ? [0, 2] : [0, 1, 2], wd = max(1.1, r * .1), link = (p, q, a, b) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L; coil(g, [p[0] + ux * a, p[1] + uy * a], [q[0] - ux * b, q[1] - uy * b], r * .36, 5, wd); };
    if (o.two) link(P[0], P[2], r * .9, r * .9); else { const rw = o.wall ? r * .28 : rc * .9; link(P[0], P[1], r * .9, rw); link(P[1], P[2], rw, r * .9); }
    N.forEach(i => { const [x, z] = P[i]; if (i === 1 && o.wall) { pen.box(g, x - r * .3, z - r * 1.5, r * .6, r * 3, 3, '#a9b2ba'); for (let j = 0; j < 5; j++) pen.line(g, [[x - r * .26, z - r * 1.3 + j * r * .62], [x + r * .26, z - r * 1.5 + j * r * .62]], '#7f8a94', wd); return; } const R = i === 1 ? rc : r; pen.ball(g, x, z, R, o.c ? o.c[i] : i === 1 ? '#566270' : '#d4574c'); const t = o.t ? o.t[i] : i === 1 ? 'C' : 'O'; if (t) pen.text(g, t, x, z + 1, max(small ? 13 : 15, R * .8), {halo: 0, w: 700, c: '#fff'}); });
    return P;
  };
  const rad = (r, M0) => r * .9 * clamp((M0 / 12) ** (1 / 3), .7, 1.5), QM = s => 2 * MO / s.M;
  const cname = s => (s.M === 12 ? 'C' : '');
  /* 한 줄: 이름표와 분자. 폭과 간격을 화면에 맞춘다 */
  const lane = m => { const Z = zone(m), {small} = m; return {cx: Z.x0 + Z.W * (small ? .6 : .57), d: min(Z.W * (small ? .235 : .215), 195), r: small ? 16 : 32}; };
  const counts = (g, m, x, y, v, q, D, c) => pen.chip(g, `${floor(min(q, D) * v / SLOW + 1e-6)}번`, x, y, m.small ? 14 : 18, {c, W: m.w});
  const slowNote = (g, m, l) => { const Z = zone(m); pen.text(g, `${SLOW}조 배 느리게`, l ? Z.x0 : Z.x1, Z.bot - (m.small ? 3 : 0), m.small ? 13 : 14, {al: l ? 'left' : 'right', c: C.soft}); };
  /* 빛: 위에서 아래로 가며 전기장이 좌우로 흔들린다 */
  const beam = (g, x, y1, y2, a, v, t, c, wd, lam) => { const n = 70; pen.line(g, Array.from({length: n + 1}, (_, i) => { const y = mix(y1, y2, i / n); return [x + a * cos(v * t - (y - y2) / lam * TAU), y]; }), c, wd); };
  const minis = [['통째로', ALL], ['양쪽만', SYM], ['거꾸로', ANTIT]];
  const showG = m => { const Z = zone(m), {small} = m; return {cx: Z.x0 + Z.W / 2, d: min(Z.W * .27, 220), r: small ? 15 : 30, y: Z.top + Z.H * (small ? .16 : .19), ky: Z.top + Z.H * (small ? .37 : .42), z: min(Z.W * .27, 220) * .03}; };
  const vib = (m, s, r) => { const e = M.modes([s.x, s.y, s.z], MO, s.M); return [e, e.s * cos(om(NU2(s)) * r), e.a * cos(om(NU3(s)) * r)]; };

  const atoms = {
    k: '세 원자', nick: '이산화 탄소의 떨림',
    s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, b: {M: 12, k: 1680, x: -8, y: 0, z: 2}, act: 'M', cols: '1.1fr 1.05fr 1.1fr',
    n: {
      M: {i: 1, at: [0, 0], n: '가운데 원자의 질량 M', u: 'u', d: 0, min: 4, max: 40, step: 1, x0: 0, c: MASS},
      k: {i: 1, at: [0, 1], n: '결합의 세기 k', u: 'N/m', d: 0, min: 400, max: 2000, step: 40, x0: 0, c: BOND},
      a: {at: [1, 0], n: '거꾸로 모드 ν₃', u: 'THz', d: 1, c: ANTI, t: ANTIT, f: NU3, tag: () => '', e: s => `${tint(SYM, num(NU2(s), 1))} × √(1 + 2 × 16 ÷ ${tint(MASS, num(s.M))})`},
      s: {at: [1, 1], n: '양쪽만 모드 ν₂', u: 'THz', d: 1, c: SYM, f: NU2, tag: () => '', e: s => `√(${tint(BOND, num(s.k))} N/m ÷ 16 u) ÷ 2π`},
      r: {at: [2, .5], n: '거꾸로는 양쪽만의', u: '배', d: 2, c: RAT, f: s => M.ratio(MO, s.M), lo: () => 1, tag: () => '', e: s => `${tint(ANTIT, num(NU3(s), 1))} ÷ ${tint(SYM, num(NU2(s), 1))}`},
    },
    l: [['M', 'a', '가벼울수록 빨라요'], ['k', 'a'], ['k', 's', '셀수록 빨라요'], ['a', 'r', '나눠요'], ['s', 'r']],
    enter(m) { m.mem.r = 0; m.mem.own = 0; },
    touch(m) { m.mem.own = 1; m.mem.r = 0; },
    tick(m, e) { m.mem.r = m.hold && 'xyz'.includes(m.hold) ? 0 : (m.mem.r || 0) + e; },
    knobs(m) { if (!m.ui.k) return []; const G = showG(m); return ['x', 'y', 'z'].map((id, i) => ({id, x: G.cx + (i - 1) * G.d + m.s[id] * G.z, y: G.ky, r: m.small ? 28 : 42})); },
    pull(m, id, x) { const G = showG(m), i = 'xyz'.indexOf(id); m.mem.own = 1; m.mem.r = 0; m.set({[id]: clamp(round((x - G.cx - (i - 1) * G.d) / G.z), -8, 8)}, 'M'); },
    steps: [
      {
        k: '예상', h: '공 셋을 용수철로 이으면<br>모드는 몇 가지일까요?', p: '모든 공이 같은 박자로 움직이는 흔들림이 모드예요. 이번에는 이산화 탄소처럼 공 셋을 이었고, 한 줄 위에서만 움직여요. 지금은 여러 모드가 뒤섞여 있어요.',
        s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, show: [], fix: 1, ui: {mess: 1}, ask: ['한 가지', '두 가지', '세 가지'],
        a: {h: '움직이는 공이 셋이니<br>모드도 세 가지예요', ui: {three: 1}, p: ['공이 하나 늘 때마다 모드도 한 가지씩 늘어요. 진자가 둘일 때는 두 가지였어요.', '떨리는 모드는 두 가지예요. 통째로 흘러가는 것까지 세면 세 가지예요.', '맞아요. 통째로 가기, 양쪽만 떨기, 가운데가 거꾸로 떨기예요.']},
        go: '하나씩 볼까요?',
      },
      {
        k: '통째로', h: '통째로 흘러가면<br>용수철이 그대로예요', p: '세 공이 같은 빠르기로 가면 용수철은 늘지도 줄지도 않아요. 되돌리는 힘이 없으니 떨림이 아니에요. 그래서 이 모드의 진동수는 0이에요.',
        s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, show: [], lit: [], fix: 1, ui: {drift: 1},
      },
      {
        k: '양쪽만', h: '양쪽만 떨 때<br>가운데는 벽과 같아요', p: '양쪽에서 똑같이 당기니 가운데 공은 가만히 있어요. 벽으로 바꿔도 떨림이 같으니 공 하나와 용수철 하나의 식이 그대로 나와요. <b>ω₂ = √(k/m)</b> 1 THz는 1초에 1조 번이에요.',
        s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, act: 'k', show: ['s'], lit: ['k', 's'], fix: 1, ui: {sym: 1},
      },
      {
        k: '거꾸로', h: '가운데가 거꾸로 움직이면<br>더 빨리 떨려요', p: '양쪽이 x만큼 가면 가운데는 반대로 2m/M배만큼 가서 무게중심을 지켜요. 용수철이 그만큼 더 늘어나 더 세게 되돌려요. <b>ω₃ = √(k/m + 2k/M)</b>',
        s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, lit: ['M', 'a', 's', 'r'], fix: 1, ui: {anti: 1},
      },
      {
        k: '적외선', h: '거꾸로 모드만<br>적외선을 받아들여요', p: '산소는 −, 탄소는 +를 조금 띠어요. 거꾸로 떨면 전하가 이쪽저쪽으로 쏠려서, 박자가 맞는 빛의 전기장이 떨림을 키워요. 양쪽만 떨면 쏠림이 서로 지워져 빛이 그냥 지나가요.',
        s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, lit: ['a', 's'], fix: 1, ui: {ir: 1},
      },
      {
        k: '실제', h: '실제로 잰 값은<br>40.0과 70.4 THz예요', p: '모형의 거꾸로 모드는 76.6 THz로 약 9% 높아요. 두 결합이 서로 주는 영향을 빼놓았기 때문이에요. 지구의 열을 주로 붙잡는 20 THz의 굽는 떨림도 한 줄 모형에는 없어요.',
        s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, lit: ['a', 's'], fix: 1, ui: {real: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `거꾸로 모드가 양쪽만 모드보다<br>${num(M.ratio(MO, s.M), 2)}배 빨라요`, p: '위쪽 손잡이 셋을 끌어 공의 처음 자리를 정하고 놓아 보세요. 세 모드가 얼마씩 섞였는지 아래에 보여요. 가운데 질량도 바꿔 보세요. <b>ω₃/ω₂ = √(1 + 2m/M)</b>',
        s: {M: 20, k: 1680, x: -8, y: 0, z: 2}, b: {M: 12, k: 1680, x: -8, y: 0, z: 2}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '질량이 모두 같으면 거꾸로가<br>몇 배 빠를까요?', p: '질량이 같은 공 셋을 똑같은 용수철 둘로 한 줄에 이었어요. 지금은 양쪽만 모드로 떨고 있어요.',
            s: {M: 16, k: 1680, x: -8, y: 0, z: 2}, b: {M: 16, k: 1680, x: -8, y: 0, z: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {eq: 1}, after: {eq: 2}, then: m => { m.t = 0; }, ask: ['√2배', '√3배', '3배'], ok: 1,
            yes: '맞았어요. √3배예요', yp: 'm = M이면 √(1 + 2m/M) = √3, 약 1.73배예요. 양쪽만 모드가 4번 떨 때 거꾸로 모드는 약 7번 떨어요.',
            why: ['가운데 공은 용수철 두 개가 함께 당겨요. 1 + 2m/M을 다시 보세요.', '', '3은 ω²의 비예요. 빠르기의 비는 그 제곱근이에요.'],
          },
          {
            h: '거꾸로 모드를 양쪽만 모드의<br>√2배로 맞추세요', p: '가운데 원자의 질량을 바꾸고 확인해 보세요. √2는 약 1.41이에요. 양쪽 원자는 16 u예요.',
            s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, b: {M: 12, k: 1680, x: -8, y: 0, z: 2}, show: [], lit: ['M'], fix: ['k'], ui: {tune: 1}, after: {tune: 2}, btn: '확인', then: m => { m.t = 0; m.set({M: 32}); },
            ok: ({s}) => abs(s.M - 32) < 1.5, yes: '맞았어요. M = 32 u예요', yp: '1 + 2m/M = 2가 되려면 M = 2m이에요. 양쪽이 16\u00a0u이니 32\u00a0u예요.',
            no: ({s}) => (s.M < 32 ? `아직 ${num(M.ratio(MO, s.M), 2)}배로 너무 빨라요. 가운데가 무거워지면 덜 움직여요.` : `${num(M.ratio(MO, s.M), 2)}배로 너무 느려요. 조금 가볍게 해 보세요.`),
          },
          {
            h: '질소와 산소는 왜<br>온실 기체가 아닐까요?', p: '공기의 대부분은 질소(N₂)와 산소(O₂)예요. 그런데 이산화 탄소와 달리 적외선을 거의 받아들이지 않아요.',
            s: {M: 12, k: 1680, x: -8, y: 0, z: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {n2: 1}, after: {n2: 2}, then: m => { m.t = 0; }, ask: ['두 원자가 떨리지 못해서', '떨려도 전하가 쏠리지 않아서', '공기에 너무 적게 있어서'], ok: 1,
            yes: '맞았어요. 쏠림이 없어요', yp: '같은 원자 둘은 전하를 똑같이 나눠 가져요. 아무리 떨어도 한쪽으로 쏠리지 않으니 빛의 전기장이 붙잡아 흔들 수 없어요.',
            why: ['두 원자도 용수철로 이은 것처럼 떨려요. 떨릴 때 전하가 어떻게 되는지 보세요.', '', '질소와 산소가 공기의 약 99%예요.'],
          },
          {
            h: '가운데가 아주 무거우면<br>두 모드는 어떻게 될까요?', p: '가운데 공이 양쪽 공보다 수백 배 무거워요. 양쪽만 모드와 거꾸로 모드의 빠르기를 견줘 보세요.',
            s: {M: 40, k: 1680, x: -8, y: 0, z: 2}, b: {M: 40, k: 1680, x: -8, y: 0, z: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {big: 1}, after: {big: 2}, then: m => { m.t = 0; }, ask: ['거꾸로가 훨씬 빨라진다', '둘의 빠르기가 같아진다', '거꾸로 모드가 멈춘다'], ok: 1,
            yes: '맞았어요. 빠르기가 같아져요', yp: '2m/M이 0에 가까워지니 비는 √1 = 1이에요. 가운데가 벽처럼 서 있어서 양쪽 공은 저마다 혼자 떠는 것과 같아요.',
            why: ['가운데가 가벼울 때의 이야기예요. 무거우면 거의 움직이지 않아요.', '', '멈추는 것은 가운데 공뿐이에요. 양쪽 공은 용수철이 계속 되돌려요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, A} = m, Z = zone(m), px = small ? 13 : 16, t = still ? 0 : m.t, L = lane(m), row = (i, n) => Z.top + Z.H * (i + .5) / n, name = (y, n, c) => pen.chip(g, n, Z.x0 + (small ? 2 : 6), y, px, {al: 'left', c, W: w}); air(g, w, h, m);
      const v2 = NU2(s), v3 = NU3(s), rc = rad(L.r, s.M), ctr = cname(s), tt = ['O', ctr, 'O'];
      /* 두 모드를 견준다. Ms 는 가운데의 질량, a 는 양쪽이 움직이는 폭 */
      const two = (Ms, o = {}) => {
        const D = 8.4, {r: q, f} = cyc(t, D), k = 2 * MO / Ms, r3 = v2 * M.ratio(MO, Ms), e = L.d * (o.e || .1), c = o.rc || rad(L.r, Ms), y1 = Z.top + Z.H * .24, y2 = Z.top + Z.H * .7;
        const a = f * e * cos(om(v2) * q), b = f * e * cos(om(r3) * q); mol(g, m, L.cx, y1, L.d, L.r, [-a, 0, a], {rc: c, t: o.t, c: o.c}); mol(g, m, L.cx, y2, L.d, L.r, [b, -k * b, b], {rc: c, t: o.t, c: o.c});
        name(y1, '양쪽만', SYM); name(y2, '거꾸로', ANTIT); const x = Z.x0 + (small ? 2 : 6) + (small ? 22 : 32); counts(g, m, x, y1 + (small ? 28 : 44), v2, q, D, SYM); counts(g, m, x, y2 + (small ? 28 : 44), r3, q, D, ANTIT); return {y1, y2, a, b, k};
      };
      if (ui.mess) {
        const y = Z.top + Z.H * .48, r = still ? 0 : m.mem.r, [e, p, a] = vib(m, s, r), z = L.d * .03, X = M.mixed(e.c, p, a, MO, s.M).map(v => v * z); mol(g, m, Z.x0 + Z.W * .5, y, L.d * 1.25, L.r * 1.25, X); slowNote(g, m);
      } else if (ui.three) {
        const e = L.d * .13, y = i => row(i, 3) - (small ? 2 : 4), u = still ? .5 : (t % 6) / 6, dx = mix(-.42, .42, u) * L.d; g.save(); g.globalAlpha = still ? 1 : ease(min(u, 1 - u) * 8); mol(g, m, L.cx + dx, y(0), L.d * .8, L.r * .86, [0, 0, 0]); g.restore();
        const a = e * cos(om(v2) * t), b = e * .7 * cos(om(v3) * t); mol(g, m, L.cx, y(1), L.d * .8, L.r * .86, [-a, 0, a]); mol(g, m, L.cx, y(2), L.d * .8, L.r * .86, [b, -QM(s) * b, b]); minis.forEach(([n, c], i) => name(y(i), n, c)); slowNote(g, m);
      } else if (ui.drift) {
        /* 두 분자가 반씩 엇갈려 지나간다 */
        const d = L.d * .82, a = Z.x0 + d + L.r, b = Z.x1 - d - L.r, k = small ? 1.7 : 1.6; for (const i of [0, 1]) {
          const u = still ? (i ? .7 : .3) : (t / 9 + i * .5 + .25) % 1, x = mix(a, b, u), y = Z.top + Z.H * (i ? .8 : .32); g.save(); g.globalAlpha = still ? 1 : ease(min(u, 1 - u) * 9); const P = mol(g, m, x, y, d, L.r, [0, 0, 0]);
          for (const j of [0, 1]) pen.span(g, P[j][0], y - L.r * k, P[j + 1][0], y - L.r * k, BOND, small ? 2 : 3.2, small ? 4 : 7); pen.chip(g, '길이 그대로', x, y - L.r * k - (small ? 16 : 28), px, {c: BOND, W: w}); pen.arrow(g, x - d * .5, y + L.r * 1.5, x + d * .5, y + L.r * 1.5, ALL, small ? 4 : 7); g.restore();
        }
      } else if (ui.sym) {
        const e = L.d * .22, a = e * cos(om(v2) * t), y1 = Z.top + Z.H * .24, y2 = Z.top + Z.H * .72, cx = L.cx, k = small ? 1.5 : 3;
        for (const j of [-1, 1]) pen.line(g, [[cx + j * (L.d + a), y1], [cx + j * (L.d + a), y2]], 'rgba(35,96,196,.35)', small ? 1.4 : 2.2, [5, 5]);
        mol(g, m, cx, y1, L.d, L.r, [-a, 0, a]); mol(g, m, cx, y2, L.d, L.r, [-a, 0, a], {wall: 1}); const f = a * 1.1; if (abs(f) > 5) for (const j of [-1, 1]) pen.arrow(g, cx + j * (f > 0 ? rc : rc + abs(f)), y1 - rc * 1.35, cx + j * (f > 0 ? rc + f : rc), y1 - rc * 1.35, BOND, k * 1.9);
        name(y1, small ? '세 공' : '가운데 공', SYM); name(y2, '벽', '#66737f'); slowNote(g, m);
      } else if (ui.anti) {
        const q = two(s.M), dy = L.r * (small ? 1.7 : 1.55); pen.line(g, [[L.cx, Z.top + Z.H * .5], [L.cx, q.y2 + dy + 6]], 'rgba(90,105,120,.45)', small ? 1.4 : 2.2, [5, 5]);
        /* 양쪽 x, 가운데 2m/M 배 */
        const ar = (x, d, c) => { if (abs(d) > 5) pen.arrow(g, x, q.y2 + dy, x + d, q.y2 + dy, c, small ? 3 : 5); }; ar(L.cx - L.d, q.b, '#c0483e'); ar(L.cx + L.d, q.b, '#c0483e'); ar(L.cx, -q.k * q.b, '#3f4a55'); if (!small) pen.text(g, '점선은 무게중심', L.cx, q.y2 + dy + 24, px, {c: C.soft}); slowNote(g, m);
      } else if (ui.ir) {
        /* 빛 두 가지가 위에서 내려와 분자를 지난다 */
        const cw = Z.W / 2, D = 8.6, u = still ? 6.5 : t % D, fd = still ? 1 : ease((D - u) / .6), G = .3, wa = om(v3), d = min(cw * .29, 150), r = small ? 14 : 25, y = Z.top + Z.H * .58, E = d * .11;
        [[v2, small ? '40 THz 빛' : '40 THz 빛: 그냥 지나가요', SYM], [v3, small ? '76.6 THz 빛' : '76.6 THz 빛: 떨림이 자라요', ANTIT]].forEach(([v, n, c], i) => {
          const x = Z.x0 + cw * (i + .5), a = -M.light(u, om(v), wa, G, E * 2 * G * wa) * fd, X = M.mixed(0, 0, a, MO, s.M), k = small ? 9 : 17; beam(g, x, Z.top + (small ? 2 : 6), Z.bot - (small ? 26 : 44), k, om(v), still ? .2 : t, i ? 'rgba(217,100,12,.5)' : 'rgba(35,96,196,.45)', small ? 2.4 : 4.4, Z.H * (i ? .16 : .305)); mol(g, m, x, y, d, r, X, {t: ['−', '+', '−']});
          const p = M.dipole(X) * .55, Y = y + r + (small ? 11 : 20); if (abs(p) > 5) pen.arrow(g, x - p / 2, Y, x + p / 2, Y, RAT, small ? 3.4 : 6); pen.chip(g, n, x, Z.bot - (small ? 10 : 18), px, {c, W: w});
        }); if (!small) pen.text(g, '보라 화살표: 전하의 쏠림', Z.x0 + cw, Z.top + 10, 14, {c: RAT, w: 600});
      } else if (ui.real) {
        /* 빛의 진동수를 훑으며 지나간 빛을 잰다 */
        const l = small ? 8 : 22, X = f => Z.x0 + l + (Z.W - 2 * l) * f / 90, y0 = Z.bot - (small ? 22 : 40), yt = Z.top + Z.H * (small ? .59 : .57), dep = y0 - yt - (small ? 6 : 14), lor = (f, c, b) => 1 / (1 + ((f - c) / b) ** 2), T = f => .9 * lor(f, 20, 1.5) + .95 * lor(f, 70.4, 1.5), fs = still ? 70.4 : key(t, [[0, 6], [.3, 6], [2, 20], [3.4, 20], [4.6, 40], [5.8, 40], [7.4, 70.4], [9.2, 70.4], [10, 84], [10.9, 6]]), B = {x: Z.x0, y: yt - (small ? 27 : 44)}; card(g, B.x, B.y, Z.W, Z.bot + (small ? 5 : 12) - B.y);
        pen.text(g, small ? '지나간 빛' : '이산화 탄소를 지나간 빛', X(0), B.y + (small ? 12 : 20), px, {al: 'left', halo: 0, w: 600, c: C.soft});
        for (const [f, n, c] of [[40, '모형', SYM], [M.anti(1680, MO, 12), '모형', ANTIT]]) { pen.line(g, [[X(f), yt - (small ? 4 : 8)], [X(f), y0]], c, small ? 1.4 : 2.2, [4, 4]); pen.text(g, small && f > 41 ? '모형 76.6' : small ? '모형 40' : `모형 ${num(f, 1)}`, X(f), B.y + (small ? 12 : 20), px, {halo: 0, w: 600, c}); }
        curve(g, f => T(f), 0, 90, X, v => yt + dep * v, '#4a5865', small ? 2.2 : 3.6, 0, 360); pen.line(g, [[X(0), y0], [X(90), y0]], GREY, 1.6); for (const f of [0, 20, 40, 70.4]) pen.text(g, f ? num(f, f % 1 ? 1 : 0) : '0', X(f), y0 + (small ? 10 : 17), px, {halo: 0, c: C.soft, w: f ? 600 : 500, al: f ? 'center' : 'left'}); if (!small) pen.text(g, '빛의 진동수 (THz)', X(90), y0 + 17, px, {al: 'right', halo: 0, c: C.soft}); pen.dot(g, X(fs), yt + dep * T(fs), small ? 5 : 9, RAT);
        /* 세 떨림: 받아들인 만큼 자란다 */
        const y = Z.top + (B.y - Z.top) * (small ? .36 : .38), d = small ? 34 : 74, r = small ? 11 : 21, e = small ? 3 : 7, a = still ? .9 : cos(om(20) * 2 * t), b = still ? .9 : cos(om(70.4) * t), kb = lor(fs, 20, 2), ka = lor(fs, 70.4, 2);
        mol(g, m, X(small ? 14.5 : 16), y, d, r, [0, 0, 0], {Y: [e * a * kb, -2.67 * e * a * kb, e * a * kb]}); mol(g, m, X(small ? 43 : 43), y, d, r, [0, 0, 0]); mol(g, m, X(small ? 73.5 : 73), y, d, r, [e * b * ka, -2.67 * e * b * ka, e * b * ka]);
        [[small ? 14.5 : 16, '굽기 20', '#7a5a3c'], [43, '양쪽만 40', SYM], [small ? 73.5 : 73, '거꾸로 70.4', ANTIT]].forEach(([f, n, c]) => pen.chip(g, small ? n.split(' ')[0] : n + ' THz', X(f), y + r * 1.4 + (small ? 17 : 28), px, {c, W: w}));
      } else if (ui.free) {
        const G = showG(m), r = still ? 0 : m.mem.r, [e, p, a] = vib(m, s, r), X = M.mixed(e.c, p, a, MO, s.M).map(v => v * G.z); mol(g, m, G.cx, G.y, G.d, G.r, X, {rc: rad(G.r, s.M), t: tt});
        pen.line(g, [[G.cx - G.d - 9 * G.z, G.ky], [G.cx + G.d + 9 * G.z, G.ky]], '#a9bcc0', small ? 1.8 : 3); ['x', 'y', 'z'].forEach((id, i) => { const x = G.cx + (i - 1) * G.d; pen.line(g, [[x, G.ky - (small ? 5 : 9)], [x, G.ky + (small ? 5 : 9)]], '#a9bcc0', small ? 1.6 : 2.6); pen.knob(g, x + s[id] * G.z, G.ky, i === 1 ? '#566270' : '#c0483e', 'x', m.hot === id || m.hold === id, small ? 10 : 13); });
        const cw = Z.W / 3, y0 = Z.top + Z.H * (small ? .52 : .56), y = Z.top + Z.H * (small ? .7 : .73), d = min(cw * .3, 86), rr = small ? 10 : 18, z = d * .03; card(g, Z.x0, y0, Z.W, Z.bot + (small ? 5 : 10) - y0);
        [[e.c, [e.c, e.c, e.c]], [e.s, M.mixed(0, p, 0, MO, s.M)], [e.a, M.mixed(0, 0, a, MO, s.M)]].forEach(([v, q], i) => { const [n, c] = minis[i], x = Z.x0 + cw * (i + .5); mol(g, m, x, y, d, rr, q.map(u => u * z), {rc: rad(rr, s.M), t: ['', '', '']}); pen.text(g, `${n} ${num(abs(v), 1)}`, x, Z.bot - (small ? 11 : 18), px, {halo: 0, w: 600, c}); if (i) pen.text(g, '+', Z.x0 + cw * i, y, small ? 18 : 30, {halo: 0, w: 700, c: '#8b97a2'}); });
      } else if (ui.eq || ui.tune > 1 || ui.big) {
        const M0 = ui.big ? 4000 : s.M, o = {t: ['', '', ''], c: ui.tune ? 0 : ui.big ? ['#d4574c', '#4a5560', '#d4574c'] : ['#5b93c9', '#5b93c9', '#5b93c9'], rc: ui.big ? L.r * 1.75 : ui.eq ? L.r : 0, e: .13}; if (ui.tune) o.t = ['O', '', 'O'];
        if (ui.eq > 1 || ui.big > 1 || ui.tune) two(M0, o); else { const a = L.d * .16 * cos(om(v2) * t), y = Z.top + Z.H * .46; mol(g, m, L.cx, y, L.d, L.r, [-a, 0, a], o); name(y, '양쪽만', SYM); }
        if (!(ui.big > 1)) slowNote(g, m);
      } else if (ui.tune) {
        const y = Z.top + Z.H * .4, r = 0, b = L.d * min(.12, .43 / (1 + QM(s))) * cos(om(v3) * t); mol(g, m, L.cx, y, L.d, L.r, [b, -QM(s) * b, b], {rc: rad(L.r, s.M), t: tt}); pen.chip(g, `${num(s.M)} u`, L.cx, y + L.r * 1.5 + (small ? 20 : 34) + r, small ? 14 : 18, {c: MASS, W: w}); name(y, '거꾸로', ANTIT); slowNote(g, m);
      } else if (ui.n2) {
        /* 질소 · 산소, 고른 뒤에는 이산화 탄소와 견준다 */
        const go = ui.n2 > 1, r = small ? 15 : 29, d = min(Z.W * .1, 62), c = [['N', '#4a72c4'], ['O', '#d4574c']];
        if (!go) c.forEach(([a, k], i) => { const x = Z.x0 + Z.W * (i ? .74 : .3), y = Z.top + Z.H * .5, q = om(48) * t, e = 0; beam(g, x, Z.top, Z.bot - (small ? 24 : 42), small ? 10 : 20, om(50), still ? .2 : t, 'rgba(160,58,148,.3)', small ? 2.4 : 4.4, Z.H * .25); mol(g, m, x, y, d + e * q, r, [0, 0, 0], {two: 1, t: [a, '', a], c: [k, k, k]}); pen.chip(g, i ? '산소 O₂' : '질소 N₂', x, Z.bot - (small ? 10 : 18), px, {c: k, W: w}); });
        else { const y = i => row(i, 2) - (small ? 6 : 10), a = d * .22 * cos(om(70) * t), b = L.d * .08 * cos(om(70.4) * t), X = M.mixed(0, 0, b, 16, 12), x = L.cx, p = M.dipole(X) * .55; mol(g, m, x, y(0), d * 1.25, r, [-a, 0, a], {two: 1, t: ['N', '', 'N'], c: ['#4a72c4', '', '#4a72c4']}); mol(g, m, x, y(1), L.d, L.r, X, {t: ['−', '+', '−']}); name(y(0), '질소', '#3c60ab'); name(y(1), small ? 'CO₂' : '이산화 탄소', '#566270'); pen.text(g, '쏠림 없음', x, y(0) + r + (small ? 14 : 26), px, {w: 600, c: C.soft}); if (abs(p) > 5) pen.arrow(g, x - p / 2, y(1) + L.r + (small ? 11 : 22), x + p / 2, y(1) + L.r + (small ? 11 : 22), RAT, small ? 3.4 : 6); }
      }
      veil(g, A.x0, h, '241,248,247');
    },
  };

  Flow.add('X14-04', {parts: [pend, atoms]});
})();
