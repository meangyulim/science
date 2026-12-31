/* X15-01 최소 작용의 원리: ① 위로 던진 0.3 kg 공이 갈 수 있는 길 가운데 하나 고르기 ② 0.4초마다 찍은 사진 세 장. 계산은 X15-01-model.js (g = 10 m/s²)
   높이는 모두 손의 자리에서 잰다. 사람과 높이는 같은 비율이고 공만 크게 그렸다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X15_01;
  const {min, max, abs, round, floor, PI, sin, cos} = Math;
  const WAY = C.green, KE = C.orange, KET = C.orangeT, PE = C.blue, ACT = C.plum, TIME = '#7b5a2e', GREY = '#76838f', FO = C.red, HAND = '#1f7a83';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, '#fdfefe'); g.restore(); };
  const ring = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash([]); g.stroke(); };
  /* 흰 테를 두른 화살표 */
  const force = (g, a, b, c, w = 6) => {
    const x = a[0], y = a[1], L = Math.hypot(b[0] - x, b[1] - y); if (L < 4) return;
    const u = [(b[0] - x) / L, (b[1] - y) / L], n = [-u[1], u[0]], k = min(w * 2.5, L * .62), q = w / 2, e = w * 1.45 * min(1, k / (w * 1.6)), at = (d, s) => [x + u[0] * d + n[0] * s, y + u[1] * d + n[1] * s], P = [at(0, -q), at(L - k, -q), at(L - k, -e), at(L, 0), at(L - k, e), at(L - k, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3); pen.area(g, P, c);
  };
  const RED = ['#ffd9cf', '#e2573f', '#a83020'], BLU = ['#d8e8ff', '#3f7fd6', '#1f4d98'];
  const ball = (g, x, y, r, c = RED, a = 1) => {
    g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r + 1.4, 'rgba(255,255,255,.95)');
    const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, c[0]); s.addColorStop(.45, c[1]); s.addColorStop(1, c[2]); pen.dot(g, x, y, r, s);
    g.beginPath(); g.ellipse(x, y, r, r * .34, -.35, .15, PI - .15); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = max(1, r * .16); g.stroke(); g.restore();
  };

  /* ══ 마당: 하늘과 잔디. 한 번 그려 두고 쓴다 ══ */
  const kept = {};
  const yard = (g, w, h, m, yg) => {
    const q = min(2, window.devicePixelRatio || 1), k = [w, h, m.A.x0, round(yg), q].join();
    if (kept.k !== k) {
      const c = document.createElement('canvas'), o = c.getContext('2d'), x0 = m.A.x0, z = m.small ? .45 : 1; c.width = round(w * q); c.height = round(h * q); o.setTransform(q, 0, 0, q, 0, 0);
      pen.fade(o, 0, 0, w, yg, '#d3e6f3', '#f3f8f6');
      const cl = (x, y, s) => { for (const [a, b, r] of [[-26, 3, 13], [-9, -6, 18], [12, -3, 15], [29, 4, 11]]) pen.dot(o, x + a * s, y + b * s, r * s, 'rgba(255,255,255,.75)'); };
      cl(x0 + (w - x0) * .16, m.A.y0 + 40 * z, z); cl(x0 + (w - x0) * .74, m.A.y0 + 26 * z, z * .8);
      const P = [[x0 - 60, yg]]; for (let x = x0 - 60; x <= w + 8; x += 8) P.push([x, yg - (26 + 15 * sin(x / 97) + 9 * sin(x / 41 + 1)) * z]); P.push([w + 8, yg]); pen.area(o, P, '#bfd9bd');
      pen.fade(o, 0, yg, w, h - yg, '#a9cc92', '#8fb87b'); pen.line(o, [[0, yg], [w, yg]], '#86ad72', m.small ? 1.4 : 2.2);
      if (x0) { const s = o.createLinearGradient(x0 - 60, 0, x0 + 30, 0); s.addColorStop(0, 'rgba(251,252,252,1)'); s.addColorStop(1, 'rgba(251,252,252,0)'); o.fillStyle = '#fbfcfc'; o.fillRect(0, 0, x0 - 59, h); o.fillStyle = s; o.fillRect(x0 - 60, 0, 90, h); }
      kept.k = k; kept.c = c;
    }
    g.drawImage(kept.c, 0, 0, w, h);
  };
  /* 공을 받치는 사람. x 는 공의 자리, 손은 땅에서 1.2 m. up 은 던지는 팔 동작 0~1 */
  const thrower = (g, G, x, up = 0, shirt = '#3b7f8c') => {
    const k = G.k * 1.02, y = G.Y(-1.2), b = x - .52 * k, at = (a, c) => [b + a * k, y - c * k], hy = 1.17 + up * .14;
    pen.line(g, [at(-.1, .02), at(-.06, .82)], '#33475a', .15 * k); pen.line(g, [at(.12, .02), at(.05, .82)], '#3d546a', .15 * k); pen.line(g, [at(-.14, .03), at(.02, .03)], '#22303c', .08 * k); pen.line(g, [at(.08, .03), at(.24, .03)], '#22303c', .08 * k);
    pen.line(g, [at(0, .84), at(0, 1.36)], shirt, .27 * k); pen.dot(g, ...at(.03, 1.63), .13 * k, '#f0c39c'); g.beginPath(); g.arc(...at(.01, 1.66), .14 * k, PI * .95, PI * 1.98); g.fillStyle = '#4b3526'; g.fill();
    pen.line(g, [at(.02, 1.34), at(.2, 1.07 + up * .1), at(.45, hy - .06)], '#f0c39c', .085 * k); pen.line(g, [at(.02, 1.34), at(.13, 1.18 + up * .06)], shirt, .13 * k);
    pen.line(g, [at(.42, hy - .07), at(.62, hy - .03)], '#e8b78e', .08 * k);
  };

  /* ══ 1. 길 고르기 ══ 왼쪽의 공, 가운데의 길, 오른쪽의 작용이 같은 높이 자를 쓴다 */
  const E5 = s => [s.e1 || 0, s.e2 || 0, s.e3 || 0, s.e4 || 0, s.e5 || 0], PT = s => M.parts(s.H, s.T, E5(s)), bent = s => E5(s).some(v => abs(v) > .01), Z5 = {e1: 0, e2: 0, e3: 0, e4: 0, e5: 0};
  const geo = (m, ht, pw = m.small ? 92 : 186) => {
    const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 8), bot = h - (small ? 7 : 26), base = small ? 34 : 56, k = (bot - top - base) / ht, y0 = bot - base, sw = small ? 60 : 124, gap = small ? 6 : 14;
    const G = {x0, x1, top, bot, k, y0, ht, sw, gap, Y: v => y0 - v * k, V: y => (y0 - y) / k, W: x1 - x0, H: bot - top, bx: x0 + sw * (small ? .74 : .7), r: small ? 6.5 : 11};
    G.yg = min(h - 2, G.Y(-1.2)); G.p = {x: x0 + sw + gap, y: top, w: x1 - x0 - sw - gap - (pw ? pw + gap : 0), h: bot - top}; G.q = {x: x1 - pw, y: top, w: pw, h: bot - top};
    const l = small ? 26 : 46, r = small ? 10 : 24; G.X = (t, T) => G.p.x + l + (G.p.w - l - r) * t / T; return G;
  };
  /* 높이–시간 그림의 바탕 */
  const sheet = (g, m, G, T, o = {}) => {
    const {small} = m, px = small ? 13 : 15, {p} = G, st = G.ht > 9 ? 2 : G.ht < 4 ? 1 : 2; card(g, p.x, p.y, p.w, p.h);
    for (let v = st; v < G.ht - (small ? 1 : .8); v += st) { pen.line(g, [[G.X(0, T), G.Y(v)], [G.X(T, T), G.Y(v)]], '#e8eef1', 1.2); pen.text(g, `${v}`, G.X(0, T) - (small ? 6 : 10), G.Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[G.X(0, T), p.y + (small ? 22 : 38)], [G.X(0, T), G.Y(0)], [G.X(T, T) + (small ? 5 : 12), G.Y(0)]], '#8b97a2', 1.8);
    pen.text(g, '높이 (m)', p.x + (small ? 7 : 14), p.y + (small ? 11 : 20), px, {al: 'left', halo: 0, c: HAND, w: 600}); pen.text(g, small ? '시간(초)' : '시간 (초)', G.X(T / 2, T), p.y + p.h - (small ? 9 : 16), px, {halo: 0, c: TIME, w: 600});
    pen.text(g, '0', G.X(0, T), G.Y(0) + (small ? 11 : 17), px, {halo: 0, c: C.soft}); pen.text(g, trim(o.end ?? T), G.X(T, T), G.Y(0) + (small ? 11 : 17), px, {halo: 0, c: TIME, w: 600});
  };
  const track = (G, P, n = 60) => Array.from({length: n + 1}, (_, i) => { const t = P.T * i / n; return [G.X(t, P.T), G.Y(P.at(t).y)]; });
  /* 공이 손을 떠나 돌아오기까지. 돌아오면 잠깐 쥐고 있는다 */
  const REST = .55, trip = (t, T, slow = 1) => { const u = t % (T * slow + REST); return {t: min(T, u / slow), held: u > T * slow, up: u < .16 ? 1 - u / .16 : u > T * slow + REST - .16 ? (u - T * slow - REST + .16) / .16 : 0}; };
  const NOW = {t: .62, held: 0, up: 0};
  /* 왼쪽 자리의 사람과 공, 길 위의 같은 순간을 잇는 점선 */
  const toss = (g, m, G, P, q, o = {}) => {
    const {small} = m, x = o.x ?? G.bx, y = P.at(q.t).y; thrower(g, G, x, q.up, o.shirt); const Y = G.Y(y) - (y < .05 ? G.r * .4 : 0);
    if (o.link !== 0) { pen.line(g, [[x + G.r + 3, Y], [G.X(q.t, P.T), G.Y(y)]], 'rgba(31,122,131,.55)', small ? 1.3 : 1.8, [5, 5]); ball(g, G.X(q.t, P.T), G.Y(y), small ? 4.6 : 7.5, o.c); } ball(g, x, Y, G.r * (o.big || 1), o.c); return Y;
  };
  /* 작용 계기: 아래로 갈수록 작다. o.best 이면 그 시간의 가장 작은 값을 함께 */
  const gauge = (g, m, G, S, T, o = {}) => {
    const {small} = m, b = G.q, lo = M.least(T), Lo = lo * 1.12, Hi = -lo * .95, y0 = b.y + (small ? 52 : 92), y1 = b.y + b.h - (small ? 14 : 28), Y = v => y0 + (y1 - y0) * (Hi - clamp(v, Lo, Hi)) / (Hi - Lo), x = b.x + b.w * (small ? .26 : .3), tw = small ? 12 : 22; card(g, b.x, b.y, b.w, b.h);
    pen.text(g, '작용 S', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 16, {halo: 0, c: ACT, w: 600}); pen.text(g, `${num(S, 1)}`, b.x + b.w / 2, b.y + (small ? 32 : 54), small ? 18 : 28, {halo: 0, c: ACT, w: 700});
    pen.box(g, x - tw / 2, y0 - 4, tw, y1 - y0 + 8, tw / 2, '#efe6f1'); const y = Y(S); pen.box(g, x - tw / 2, y, tw, y1 + 4 - y, tw / 2, 'rgba(160,58,148,.72)');
    const tag = (v, t, c) => { const q = Y(v); pen.line(g, [[x - tw / 2 - 3, q], [x + tw / 2 + (small ? 5 : 9), q]], c, small ? 2 : 3); pen.text(g, t, x + tw / 2 + (small ? 9 : 16), q, small ? 13 : 15, {al: 'left', halo: 3, c, w: 600}); };
    if (o.best) tag(lo, small ? `${num(lo, 1)}` : `진짜 길 ${num(lo, 1)}`, PE); else tag(0, '0', GREY); if (o.goal != null) tag(o.goal, `${num(o.goal, 1)}`, WAY);
    pen.dot(g, x, y, tw * .72, '#fff'); pen.dot(g, x, y, tw * .5, ACT);
  };
  /* 두 몫의 기둥과 그 틈 */
  const pillars = (g, m, b, K, U, hi, o = {}) => {
    const {small} = m, y1 = b.y + b.h - (small ? 34 : 56), y0 = b.y + (small ? 30 : 56), Y = v => y1 - (y1 - y0) * v / hi, bw = b.w * .3, xa = b.x + b.w * .27, xb = b.x + b.w * .71, px = small ? 13 : 16, S = K - U; card(g, b.x, b.y, b.w, b.h);
    pen.text(g, small ? '더한 값' : '2초 동안 더한 값', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: C.soft, w: 600});
    pen.box(g, xa - bw / 2, Y(K), bw, Y(0) - Y(K), 3, KE); pen.box(g, xb - bw / 2, Y(U), bw, Y(0) - Y(U), 3, PE); pen.line(g, [[b.x + 8, Y(0)], [b.x + b.w - 8, Y(0)]], '#8b97a2', 1.8);
    pen.line(g, [[xa - bw / 2, Y(K)], [xb + bw / 2, Y(K)]], 'rgba(255,255,255,.95)', 3); pen.line(g, [[xa - bw / 2, Y(K)], [xb + bw / 2, Y(K)]], KET, 1.8, [5, 4]);
    pen.text(g, num(K, 1), xa, Y(K) - (small ? 10 : 15), px, {halo: 3, c: KET, w: 700}); pen.text(g, num(U, 1), xb, Y(U) - (small ? 10 : 15), px, {halo: 3, c: PE, w: 700});
    if (abs(S) > .4) { const x = xb + bw / 2 + (small ? 5 : 12); pen.span(g, x, Y(K), x, Y(U), ACT, small ? 2.6 : 4, small ? 4 : 6); }
    pen.text(g, '운동', xa, Y(0) + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: KET, w: 600}); pen.text(g, '위치', xb, Y(0) + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: PE, w: 600});
    if (o.S !== 0) pen.text(g, `S = ${num(S, 1)}`, b.x + b.w / 2, b.y + b.h - (small ? 9 : 17), small ? 14 : 18, {halo: 0, c: ACT, w: 700});
  };
  /* 옆으로 누운 골짜기: 세로는 꼭대기 높이(길 그림과 같은 자), 가로는 S. 왼쪽으로 갈수록 작다 */
  const side = (g, m, G, L, o = {}) => {
    const {small} = m, b = G.q, px = small ? 13 : 15, lo = o.lo ?? -10.8, hi = o.hi ?? 4, l = small ? 9 : 18, X = v => b.x + l + (b.w - l * 1.6) * (v - lo) / (hi - lo); card(g, b.x, b.y, b.w, b.h);
    pen.text(g, small ? '작용 S' : '작용 S (J·s)', b.x + b.w / 2, b.y + (small ? 11 : 20), px, {halo: 0, c: ACT, w: 600}); pen.line(g, [[b.x + 6, G.Y(0)], [b.x + b.w - 6, G.Y(0)]], '#8b97a2', 1.8); pen.line(g, [[X(0), b.y + (small ? 24 : 40)], [X(0), G.Y(0)]], '#cfd8dd', 1.4, [4, 4]);
    pen.text(g, '0', X(0), G.Y(0) + (small ? 11 : 17), px, {halo: 0, c: C.soft}); pen.text(g, small ? '← 작다' : '← 작다', b.x + (small ? 6 : 14), b.y + b.h - (small ? 9 : 16), px, {al: 'left', halo: 0, c: ACT});
    g.save(); g.beginPath(); g.rect(b.x + 3, b.y + (small ? 21 : 34), b.w - 6, G.Y(-.05) - b.y - (small ? 21 : 34)); g.clip();
    for (const {T, on} of L) pen.line(g, Array.from({length: 60}, (_, i) => { const H = G.ht * i / 59; return [X(M.parts(H, T).S), G.Y(H)]; }), on ? ACT : 'rgba(160,58,148,.3)', on ? (small ? 3 : 4.6) : small ? 1.8 : 2.6); g.restore(); return X;
  };

  /* 예상의 세 공 */
  const FAKE = [t => 5 * (1 - abs(1 - t)), t => 2.5 * (1 - cos(PI * t)), t => 10 * t - 5 * t * t];
  const CUM = FAKE.map(f => { const n = 100, A = [0]; let s = 0; for (let i = 0; i < n; i++) { const a = f(i * 2 / n), b = f((i + 1) * 2 / n), h = 2 / n; s += M.MB * (b - a) ** 2 / (2 * h) - 3 * (a + b) / 2 * h; A.push(s); } return A; });
  const wayOf = f => ({T: 2, at: t => ({y: max(0, f(t))})});
  const START = {H: 0, T: 2, e1: 2.4, e2: .7, e3: 3, e4: 1, e5: 2.2};

  const pick = {
    k: '길 고르기', nick: '길 고르기', s: {H: 5, T: 2, ...Z5}, b: {H: 5, T: 2, ...Z5}, act: 'H', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      H: {i: 1, at: [0, 0], n: '길의 꼭대기 높이', u: 'm', d: 1, min: 0, max: 9, step: .1, x0: 0, c: WAY},
      T: {i: 1, at: [0, 1], n: '돌아오는 시간', u: '초', d: 1, min: 1.2, max: 2.4, step: .2, x0: 0, c: TIME},
      K: {at: [1, 0], n: '운동 에너지를 더한 값', u: 'J·s', d: 1, c: KE, t: KET, f: s => PT(s).K, lo: () => 0, e: s => (bent(s) ? '점을 끌어 바꾼 길에서 더했어요' : `0.8 × ${tint(WAY, trim(s.H) + '²')} ÷ ${tint(TIME, trim(s.T))}`)},
      U: {at: [1, 1], n: '위치 에너지를 더한 값', u: 'J·s', d: 1, c: PE, f: s => PT(s).U, lo: () => 0, e: s => (bent(s) ? '점을 끌어 바꾼 길에서 더했어요' : `2 × ${tint(WAY, trim(s.H))} × ${tint(TIME, trim(s.T))}`)},
      S: {at: [2, .5], n: '작용 S', u: 'J·s', d: 1, c: ACT, f: s => PT(s).S, lo: s => M.least(s.T) * 1.25, hi: s => -M.least(s.T) * .9, tag: () => '', e: s => `${tint(KET, num(PT(s).K, 1))} − ${tint(PE, num(PT(s).U, 1))}`},
    },
    l: [['H', 'K', '높으면 빨라야 해요'], ['T', 'K'], ['H', 'U'], ['T', 'U', '오래 떠 있을수록'], ['K', 'S'], ['U', 'S']],
    steps: [
      {
        k: '예상', h: '셋 다 5 m까지 갔다가<br>2초 만에 돌아와요. 진짜는?', p: '하나는 손으로 던진 진짜 공이고, 둘은 지어낸 움직임이에요. 공이 움직이는 모습을 보고 골라 보세요.',
        s: {H: 5, T: 2, ...Z5}, show: [], lit: [], fix: 1, ui: {three: 1}, ask: ['①번 공', '②번 공', '③번 공'],
        a: {h: '③번이 진짜예요.<br>더한 값이 가장 작아요', show: ['S'], ui: {three: 2}, p: ['①번은 같은 빠르기로 오르다가 꼭대기에서 갑자기 돌아서요. 순간마다 운동 에너지에서 위치 에너지를 빼서 모두 더해 보면 ③번이 가장 작아요.', '②번은 멈춘 듯이 손을 떠나요. 던진 공은 떠날 때 가장 빨라요. 순간마다 운동 에너지에서 위치 에너지를 빼서 모두 더해 보면 ③번이 가장 작아요.', '맞아요. 그런데 순간마다 운동 에너지에서 위치 에너지를 빼서 모두 더해 보면 ③번이 가장 작아요. 우연이 아니에요.']},
        go: '무엇을 더했을까요?',
      },
      {
        k: '더하기', h: '운동 에너지에서 위치 에너지를<br>빼서 시간 내내 더해요', p: '빠른 처음과 끝에는 주황이 쌓이고, 느리고 높은 꼭대기 근처에서는 파랑이 쌓여요. 주황 4.1에서 파랑 14.1을 빼면 −10이에요. 이 값이 <b>작용</b> S예요.',
        s: {H: 5, T: 2, ...Z5}, show: ['S'], lit: ['S'], fix: 1, ui: {add: 1},
      },
      {
        k: '찾기', h: '점을 끌어 S가<br>가장 작은 길을 찾아보세요', p: '2초 뒤에 손으로 돌아오기만 하면 어떤 길이든 괜찮아요. 점 다섯 개를 위아래로 끌면 공이 그 길로 움직여요. S가 −9.5보다 작아지면 성공이에요.',
        s: START, show: ['S'], lit: ['S'], fix: 1, ui: {hunt: 1}, need: m => PT(m.s).S < -9.5,
        a: {h: '가장 작은 길은<br>던진 공의 길이었어요', p: '붉은 공은 직접 만든 길로, 푸른 공은 손으로 던진 그대로 날아요. 뉴턴의 법칙을 쓰지 않고 S만 줄였는데 진짜 공의 포물선이 나왔어요.', show: ['S'], ui: {hunt: 2}},
      },
      {
        k: '두 몫', h: '너무 높으면 빨라야 하고<br>너무 낮으면 뺄 몫이 작아요', p: '8 m까지 다녀오려면 빨라야 해서 주황이 25.6으로 불어나요. 2 m까지만 가면 빼 줄 파랑이 8뿐이에요. 파랑이 주황을 가장 많이 앞서는 곳이 5 m예요.',
        s: {H: 5, T: 2, ...Z5}, show: ['K', 'U', 'S'], lit: ['H', 'K', 'U', 'S'], fix: 1, ui: {duo: 1},
      },
      {
        k: '바닥', h: '진짜 길은 살짝 흔들어도<br>S가 거의 그대로예요', p: '혹 하나로 1 m 흔들면 0.37이 커지지만 10 cm 흔들면 0.004만 커져요. 골짜기의 바닥이라 평평해서 그래요. 자연이 이런 길을 고른다는 규칙이 <b>최소 작용의 원리</b>예요.',
        s: {H: 5, T: 2, ...Z5}, show: ['K', 'U', 'S'], lit: ['S'], fix: 1, ui: {sway: 1},
      },
      {
        k: '합치기', h: '돌아올 시간을 정하면<br>올라갈 높이도 정해져요', p: 'S가 가장 작은 높이는 1.2초면 1.8 m, 1.6초면 3.2 m, 2초면 5 m예요. 골짜기의 끝과 공의 꼭대기가 같은 높이지요. 뉴턴의 법칙으로 구한 높이 gt²/8과도 똑같아요.',
        s: {H: 5, T: 2, ...Z5}, act: 'T', fix: 1, ui: {join: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = PT(s).S - M.least(s.T); return d < .05 ? `${trim(s.T)}초 동안 S가<br>가장 작은 길이에요` : `진짜 길보다 S가<br>${num(d, 1)}만큼 커요`; }, p: '점을 끌어 길을 찌그러뜨려 보세요. 공이 그 길로 움직여요. 시간을 바꾸면 푸른 점선인 진짜 길도 달라져요. L의 T는 운동 에너지예요. <b>S = ∫L dt, L = T − U</b>',
        s: {H: 3, T: 2, ...Z5}, b: {H: 5, T: 2, ...Z5}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1초 만에 돌아오는 공은<br>몇 m까지 올라갈까요?', p: '0.3 kg 공이 꼭대기 높이 H인 포물선으로 1초 만에 돌아온다면 S = 0.8H² − 2H예요. S가 가장 작은 높이를 구해 보세요.',
            s: {H: 5, T: 2, ...Z5}, b: {H: 5, T: 2, ...Z5}, show: [], lit: [], keep: 1, fix: 1, ui: {one: 1}, after: {one: 2}, then: m => { m.t = 0; }, ask: ['0.8 m', '1.25 m', '2.5 m'], ok: 1,
            yes: '맞았어요. 1.25 m예요', yp: 'S를 H로 미분한 1.6H − 2가 0이 되는 곳은 H\u00a0=\u00a01.25예요. 2초일 때의 5 m에서 시간이 절반이라 높이는 4분의 1이에요.',
            why: ['0.8은 H²에 곱한 수예요. S가 더 줄지도 늘지도 않는 H를 찾아보세요.', '', '2.5 m에서는 S가 다시 0이 돼요. 0보다 작아지는 곳은 그 사이에 있어요.'],
          },
          {
            h: '2.4초 만에 돌아오는<br>진짜 공의 길을 만드세요', p: '길의 꼭대기 높이를 정하고 던져 보세요. 푸른 공은 손으로 던진 진짜 공이에요. 두 공이 나란히 날면 성공이에요.',
            s: {H: 5, T: 2.4, ...Z5}, b: {H: 5, T: 2.4, ...Z5}, act: 'H', show: [], fix: ['T'], ui: {aim: 1}, btn: '던져 보기', throw: m => { m.ui.aim = 2; m.mem.c = 0; return 2.8; }, after: {aim: 2},
            ok: m => abs(m.s.H - 7.2) < .16, yes: '맞았어요. 7.2 m예요', yp: '높이는 시간의 제곱에 비례해요. 2초일 때 5 m이니 5 × 1.2² = 7.2 m예요. 이때의 S는 −17.3으로 가장 작아요.',
            no: m => { m.ui.aim = 1; const {H} = m.s, S = M.parts(H, 2.4).S; return `이 길의 S는 ${num(S, 1)}이에요. 조금 더 ${H < 7.2 ? '높은' : '낮은'} 길의 S가 더 작아요.`; },
          },
          {
            h: '공이 2배 무거우면<br>S가 가장 작은 길은?', p: '0.3 kg 공 대신 0.6 kg 공을 던져서 똑같이 2초 만에 돌아오게 해요. 가장 작은 길의 꼭대기는 어떻게 될까요?',
            s: {H: 5, T: 2, ...Z5}, b: {H: 5, T: 2, ...Z5}, show: [], lit: [], keep: 1, fix: 1, ui: {mass: 1}, after: {mass: 2}, then: m => { m.t = 0; }, ask: ['더 낮아진다', '5 m 그대로다', '더 높아진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '운동 에너지도 위치 에너지도 질량에 비례해요. 모든 길의 S가 똑같이 2배가 되니 순서는 바뀌지 않아요. 무거운 공도 가벼운 공도 같은 포물선으로 날아요.',
            why: ['뺄 몫만 커진다고 본 것이에요. 운동 에너지는 질량이 2배일 때 어떻게 될까요?', '', '운동 에너지만 커지는 것이 아니에요. 위치 에너지도 함께 커져요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {c: 0, own: 0}; },
    touch(m, id) { m.mem.own = 1; if (id === 'T') m.mem.c = 0; },
    tick(m, e) { m.mem.c = (m.mem.c || 0) + e; },
    view: m => geo(m, m.ui.free ? 10.4 : 7.2),
    knobs(m) { if (!m.ui.free && m.ui.hunt !== 1) return []; const G = this.view(m), {s} = m; return M.heights(s.H, E5(s)).map((y, i) => ({id: 'e' + (i + 1), x: G.X(M.TAU[i] * s.T, s.T), y: G.Y(y), r: m.small ? 24 : 32})); },
    pull(m, id, x, y) { const G = this.view(m), i = +id[1] - 1, v = clamp(G.V(y), -.4, G.ht - (m.small ? 1.1 : .9)); m.set({[id]: round((v - m.s.H * M.shape(M.TAU[i])) * 20) / 20}); m.mem.own = 1; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m, t = still ? 0 : m.t, px = small ? 13 : 16, lw = small ? 3 : 4.6;
      if (ui.three) {
        const G = geo(m, 6.4, 0), k3 = G.W / 3, q = still ? NOW : trip(t, 2), full = still || q.held; yard(g, w, h, m, G.yg);
        for (let i = 0; i < 3; i++) {
          const cx = G.x0 + k3 * i, x = cx + k3 * (ui.three === 2 ? (small ? .27 : .22) : .56), f = FAKE[i], hot = ui.three === 2 && i === 2;
          pen.line(g, [[x - k3 * (ui.three === 2 ? .14 : .26), G.Y(5)], [x + k3 * .26, G.Y(5)]], 'rgba(90,105,118,.6)', small ? 1.4 : 2, [5, 5]);
          if (ui.three === 2) {
            const bx = cx + k3 * (small ? .44 : .38), bw = cx + k3 - bx - (small ? 3 : 8), X = u => bx + (small ? 6 : 14) + (bw - (small ? 12 : 28)) * u / 2, tt = still ? 2 : q.t; card(g, bx, G.top, bw, G.bot - G.top, small ? 8 : 12); if (hot) { g.beginPath(); g.roundRect(bx, G.top, bw, G.bot - G.top, small ? 8 : 12); g.strokeStyle = ACT; g.lineWidth = small ? 2 : 3; g.stroke(); }
            pen.line(g, [[X(0), G.Y(0)], [X(2), G.Y(0)]], '#8b97a2', 1.6); pen.line(g, Array.from({length: 41}, (_, j) => [X(j / 20), G.Y(f(j / 20))]), 'rgba(31,127,76,.25)', small ? 2 : 3); const P = []; for (let j = 0; j <= 40; j++) if (j / 20 <= tt) P.push([X(j / 20), G.Y(f(j / 20))]); P.push([X(tt), G.Y(f(tt))]); pen.line(g, P, WAY, lw);
            const S = CUM[i][round((full ? 2 : tt) * 50)]; pen.text(g, small ? num(S, 1) : `S = ${num(S, 1)}`, bx + bw / 2, G.Y(0) + (small ? 18 : 30), small ? 16 : 22, {halo: 0, c: ACT, w: 700});
          }
          thrower(g, G, x, q.up, ['#6a7fae', '#a07a52', '#3b7f8c'][i]); const y = f(q.t); ball(g, x, G.Y(y) - (y < .05 ? G.r * .4 : 0), G.r);
          pen.chip(g, '①②③'[i], x - (ui.three === 2 ? 0 : 0), G.top + (small ? 11 : 20), small ? 15 : 20, {c: hot ? ACT : C.ink});
        }
        if (ui.three === 1) pen.text(g, '5 m', G.x0 + (small ? 4 : 14), G.Y(5) - (small ? 10 : 15), px, {al: 'left', c: C.soft, w: 600}); return;
      }
      if (ui.add) {
        const G = geo(m, 7, 0), P = M.path(5, 2), SL = 2.1, L = 2 * SL + 2.6, u = still ? 5 : t % L, q = still ? {t: 2, up: 0} : {t: min(2, u / SL), up: u < .2 ? 1 - u / .2 : 0}; yard(g, w, h, m, G.yg);
        const z = P.at(q.t), bx = G.x0 + G.sw + (small ? 4 : 20), bw = small ? 15 : 28; toss(g, m, G, P, q, {link: 0});
        /* 전체 15 J 를 5 m 에 맞춘 기둥: 파랑은 공의 높이까지, 나머지가 주황 */
        pen.box(g, bx - 2, G.Y(5) - 2, bw + 4, G.Y(0) - G.Y(5) + 4, 4, '#fff'); if (z.y > .02) { g.fillStyle = PE; g.fillRect(bx, G.Y(z.y), bw, G.Y(0) - G.Y(z.y)); } g.fillStyle = KE; g.fillRect(bx, G.Y(5), bw, max(0, G.Y(z.y) - G.Y(5)));
        pen.text(g, '운동', bx + bw / 2, G.Y(5) - (small ? 11 : 16), small ? 13 : 15, {c: KET, w: 600}); pen.text(g, '위치', bx + bw / 2, G.Y(0) + (small ? 12 : 18), small ? 13 : 15, {c: PE, w: 600});
        const b = {x: bx + bw + (small ? 12 : 30), y: G.top, h: G.bot - G.top}; b.w = G.x1 - b.x; card(g, b.x, b.y, b.w, b.h);
        const l = small ? 32 : 56, y0 = b.y + (small ? 26 : 48), y1 = b.y + b.h - (small ? 24 : 44), X = v => b.x + l + (b.w - l - (small ? 10 : 26)) * v / 2, Y = v => (y0 + y1) / 2 - (y1 - y0) / 2 * v / 17, f = v => 30 * (1 - v) ** 2 - 15;
        for (const v of [15, -15]) { pen.line(g, [[X(0), Y(v)], [X(2), Y(v)]], '#e8eef1', 1.2); pen.text(g, num(v), X(0) - (small ? 5 : 10), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
        const n = 60, fill = (a, c, up) => { const A = [[X(a), Y(0)]]; for (let i = 0; i <= n; i++) { const v = mix(a, c, i / n); A.push([X(v), Y(f(v))]); } A.push([X(c), Y(0)]); pen.area(g, A, up ? 'rgba(224,112,28,.5)' : 'rgba(35,96,196,.42)'); }, c1 = 1 - Math.SQRT1_2, c2 = 1 + Math.SQRT1_2;
        fill(0, min(q.t, c1), 1); if (q.t > c1) fill(c1, min(q.t, c2), 0); if (q.t > c2) fill(c2, q.t, 1);
        pen.line(g, Array.from({length: 51}, (_, i) => [X(i / 25), Y(f(i / 25))]), 'rgba(110,60,110,.28)', small ? 1.8 : 2.6); pen.line(g, Array.from({length: 51}, (_, i) => { const v = q.t * i / 50; return [X(v), Y(f(v))]; }), '#6b4470', small ? 2.4 : 3.6);
        pen.line(g, [[X(0), y0 - 4], [X(0), y1 + 4]], '#8b97a2', 1.6); pen.line(g, [[X(0), Y(0)], [X(2) + 6, Y(0)]], '#8b97a2', 1.8); pen.text(g, '0', X(0) - (small ? 5 : 10), Y(0), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); pen.dot(g, X(q.t), Y(f(q.t)), small ? 5 : 8, '#fff'); pen.dot(g, X(q.t), Y(f(q.t)), small ? 3.6 : 6, '#6b4470');
        pen.text(g, small ? '운동 − 위치 (J)' : '운동 에너지 − 위치 에너지 (J)', b.x + (small ? 8 : 16), b.y + (small ? 11 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600}); pen.text(g, '2초', X(2) + (small ? 4 : 8), b.y + b.h - (small ? 9 : 17), small ? 13 : 15, {al: 'right', halo: 0, c: TIME, w: 600}); if (!still) pen.text(g, small ? '2배쯤 느리게' : '약 2배 느린 화면', b.x + (small ? 8 : 16), b.y + b.h - (small ? 9 : 17), small ? 13 : 14, {al: 'left', halo: 0, c: C.soft});
        const S = 10 * (1 - (1 - q.t) ** 3) - 15 * q.t, big = q.t >= 2; pen.chip(g, big ? `S = ${num(S, 1)}` : `지금까지 ${num(S, 1)}`, X(1), Y(small ? 9.5 : 9), small ? 15 : 21, {c: ACT}); return;
      }
      if (ui.sway) {
        const G = geo(m, 8, small ? 132 : 300); { const d = G.sw + G.gap; G.p.x -= d; G.p.w += d; } yard(g, w, h, m, G.yg); sheet(g, m, G, 2);
        const cyc = 9.6, u = still ? .9 : t % cyc, two = u > 4.8, v = u % 4.8, amp = two ? .8 : 1.6, a = still ? 1.6 : amp * sin(v / 4.8 * 2 * PI), n = two ? 2 : 1, Q = (k, e) => Array.from({length: 61}, (_, i) => { const z = i / 30; return [G.X(z, 2), G.Y(10 * z - 5 * z * z + e * sin(k * PI * z / 2))]; });
        for (const e of [-1, -.5, .5, 1]) pen.line(g, Q(n, e * amp), 'rgba(31,127,76,.17)', small ? 1.6 : 2.4); pen.line(g, Q(n, 0), PE, small ? 2 : 3, [6, 5]); pen.line(g, Q(n, a), WAY, lw);
        const at = n === 1 ? 1 : .5, Y0 = 10 * at - 5 * at * at; if (abs(a) > .12) { const X = G.X(at, 2); force(g, [X, G.Y(Y0)], [X, G.Y(Y0 + a)], WAY, small ? 4 : 6); } pen.text(g, `${two ? '혹 두 개' : '혹 하나'} ${num(abs(a), 1)} m`, G.X(1, 2), G.Y(1.1), px, {c: WAY, w: 600});
        const b = G.q, y1 = G.Y(0), Yv = v => y1 - (small ? 8 : 14) - (y1 - b.y - (small ? 40 : 74)) * v / 1.1, X = e => b.x + b.w / 2 + (b.w / 2 - (small ? 10 : 22)) * e / 1.75; card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? 'S가 커진 만큼' : '진짜 길보다 S가 커진 만큼', b.x + b.w / 2, b.y + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: ACT, w: 600});
        pen.line(g, [[X(-1.7), y1], [X(1.7), y1]], '#8b97a2', 1.8); for (const e of [-1, 0, 1]) { pen.line(g, [[X(e), y1], [X(e), y1 + 4]], '#8b97a2', 1.5); pen.text(g, num(e), X(e), y1 + (small ? 11 : 17), small ? 13 : 15, {halo: 0, c: C.soft}); } pen.text(g, small ? '흔든 폭 (m)' : '흔든 폭 (m)', b.x + b.w / 2, b.y + b.h - (small ? 9 : 16), small ? 13 : 15, {halo: 0, c: WAY, w: 600});
        for (const k of [1, 2]) { const A = k === 1 ? 1.72 : .86; pen.line(g, Array.from({length: 41}, (_, i) => { const e = A * (i / 20 - 1); return [X(e), Yv(M.sway(e, k, 2))]; }), k === n ? ACT : 'rgba(160,58,148,.25)', k === n ? lw : small ? 1.8 : 2.6); }
        const V = M.sway(a, n, 2), yb = Yv(V); pen.dot(g, X(a), yb - (small ? 5 : 8), small ? 6.5 : 10, '#fff'); pen.ball(g, X(a), yb - (small ? 5 : 8), small ? 5 : 8.5, ACT); pen.chip(g, `+${num(V, V < .1 ? 3 : 2)}`, b.x + b.w / 2, b.y + (small ? 32 : 54), small ? 15 : 20, {c: ACT}); return;
      }
      if (ui.mass) {
        const G = geo(m, 6.6, small ? 154 : 330), q = still ? NOW : trip(t, 2), after = ui.mass === 2, real = {T: 2, at: u => ({y: 10 * u - 5 * u * u})}, lo = G.x0 + (G.q.x - G.gap - G.x0) * .34, x2 = G.x0 + (G.q.x - G.gap - G.x0) * .84; yard(g, w, h, m, G.yg);
        pen.line(g, [[lo - (small ? 40 : 84), G.Y(5)], [x2 + (small ? 26 : 44), G.Y(5)]], 'rgba(90,105,118,.65)', small ? 1.4 : 2, [5, 5]); pen.text(g, '5 m', lo - (small ? 40 : 84), G.Y(5) - (small ? 10 : 15), px, {al: 'left', c: C.soft, w: 600});
        toss(g, m, G, real, q, {x: lo, link: 0}); toss(g, m, G, real, after ? q : {t: 0, up: 0}, {x: x2, link: 0, big: 1.26, c: BLU, shirt: '#a07a52'}); if (!after) pen.text(g, '?', x2, G.Y(2.6), small ? 26 : 44, {c: PE, w: 700});
        pen.chip(g, '0.3 kg', lo, G.top + (small ? 12 : 18), fs, {c: FO}); pen.chip(g, '0.6 kg', x2, G.top + (small ? 12 : 18), fs, {c: PE});
        const b = G.q, y1 = b.y + b.h - (small ? 36 : 60), y0 = b.y + (small ? 28 : 50), Y = v => y1 - (y1 - y0) * v / 42, grow = after ? (still ? 1 : ease((t - .3) / 1.4)) : 0; card(g, b.x, b.y, b.w, b.h); pen.text(g, '2초 동안 더한 값', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: C.soft, w: 600}); pen.line(g, [[b.x + 8, y1], [b.x + b.w - 8, y1]], '#8b97a2', 1.8);
        const bar = (x, K, U, S, a, name, c) => { const bw = b.w * .155; pen.box(g, x - bw - 1, Y(K), bw, y1 - Y(K), 3, KE); pen.box(g, x + 1, Y(U), bw, y1 - Y(U), 3, PE); if (a > .95) { pen.text(g, num(K), x - bw / 2 - 1, Y(K) - (small ? 10 : 14), small ? 13 : 16, {halo: 3, c: KET, w: 700}); pen.text(g, num(U), x + bw / 2 + 1, Y(U) - (small ? 10 : 14), small ? 13 : 16, {halo: 3, c: PE, w: 700}); pen.text(g, `S = ${num(S)}`, x, b.y + b.h - (small ? 10 : 18), small ? 13.5 : 18, {halo: 0, c: ACT, w: 700}); } pen.text(g, name, x, y1 + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c, w: 600}); };
        bar(b.x + b.w * .28, 10, 20, -10, 1, '0.3 kg', FO); if (after) bar(b.x + b.w * .73, mix(10, 20, grow), mix(20, 40, grow), -20, grow, '0.6 kg', PE); else { pen.text(g, '?', b.x + b.w * .73, Y(10), small ? 26 : 44, {halo: 0, c: PE, w: 700}); pen.text(g, '0.6 kg', b.x + b.w * .73, y1 + (small ? 11 : 18), small ? 13 : 15, {halo: 0, c: PE, w: 600}); } return;
      }
      if (ui.join || ui.one) {
        const jn = ui.join, G = geo(m, jn ? 6.6 : 3.4, small ? 112 : 224), LT = jn ? [1.2, 1.6, 2] : [1]; yard(g, w, h, m, G.yg);
        if (jn) {
          /* 시간마다: 골짜기 위의 점이 끝으로 굴러가 멈추고, 공이 그 높이로 난다 */
          const seg = 3.3, u = still ? seg * 2 + 2 : t % (seg * 3 + 1.4), i = min(2, floor(u / seg)), v = u - i * seg, T = LT[i], best = M.best(T), H = still ? best : best + (i ? M.best(LT[i - 1]) - best : -1.6) * (1 - ease(v / 1)), P = M.path(H, T), q = still ? {t: .7, up: 0} : v < 1 ? {t: 0, up: ease((v - .8) / .2)} : {t: min(T, v - 1), up: 0};
          sheet(g, m, G, 2, {}); const Pt = t2 => [G.X(t2, 2), G.Y(P.at(t2).y)], line = (Pp, c, lw2) => pen.line(g, Array.from({length: 51}, (_, j) => { const z = Pp.T * j / 50; return [G.X(z, 2), G.Y(Pp.at(z).y)]; }), c, lw2);
          for (let j = 0; j < i; j++) line(M.path(M.best(LT[j]), LT[j]), 'rgba(31,127,76,.3)', small ? 2 : 3); line(P, WAY, lw);
          thrower(g, G, G.bx, q.up); const y = P.at(q.t).y; ball(g, G.bx, G.Y(y) - (y < .05 ? G.r * .4 : 0), G.r); if (q.t > 0) ball(g, ...Pt(q.t), small ? 4.6 : 7.5);
          const Xs = side(g, m, G, LT.slice(0, i + 1).map((z, j) => ({T: z, on: j === i}))); for (let j = 0; j < i; j++) pen.dot(g, Xs(M.least(LT[j])), G.Y(M.best(LT[j])), small ? 3.6 : 5.5, 'rgba(160,58,148,.5)'); const Sx = Xs(M.parts(H, T).S);
          pen.line(g, [Pt(T / 2), [Sx, G.Y(H)]], 'rgba(160,58,148,.75)', small ? 1.5 : 2.2, [5, 5]); pen.dot(g, Sx, G.Y(H), small ? 6 : 9, '#fff'); pen.dot(g, Sx, G.Y(H), small ? 4.4 : 6.8, ACT);
          pen.chip(g, `${trim(T)}초`, G.X(T, 2), G.Y(0) - (small ? 14 : 22), fs, {c: TIME, W: G.q.x}); if (v > .9 || still) pen.chip(g, `${trim(best)} m`, G.X(T / 2, 2), G.Y(best) - (small ? 14 : 22), fs, {c: WAY}); return;
        }
        const done = ui.one === 2, H = done ? 1.25 + (still ? 0 : key(t, [[0, .9], [1.3, 0], [7.4, 0], [8, .9]])) : still ? 2 : key(t, [[0, .4], [2.6, 2.5], [5.2, .4]]), q = still ? {t: .3, up: 0} : trip(t, 1); sheet(g, m, G, 1);
        for (const v of [.5, 1.25, 2, 2.6]) pen.line(g, track(G, M.path(v, 1)), done && v === 1.25 ? 'rgba(35,96,196,.6)' : 'rgba(31,127,76,.18)', small ? 1.8 : 2.6); const P = M.path(H, 1); pen.line(g, track(G, P), WAY, lw); toss(g, m, G, P, q);
        if (done) { const Xs = side(g, m, G, [{T: 1, on: 1}], {lo: -1.55, hi: 1.6}), Sx = Xs(M.parts(H, 1).S); pen.line(g, [[G.X(.5, 1), G.Y(H)], [Sx, G.Y(H)]], 'rgba(160,58,148,.75)', small ? 1.5 : 2.2, [5, 5]); pen.dot(g, Sx, G.Y(H), small ? 6 : 9, '#fff'); pen.dot(g, Sx, G.Y(H), small ? 4.4 : 6.8, ACT); if (abs(H - 1.25) < .02) pen.chip(g, '1.25 m', G.X(.5, 1), G.Y(1.25) - (small ? 14 : 22), fs, {c: WAY}); }
        else { const b = G.q; card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? 'S가 가장' : 'S가 가장 작은', b.x + b.w / 2, b.y + b.h * .3, px, {halo: 0, c: ACT, w: 600}); pen.text(g, small ? '작은 높이' : '꼭대기 높이', b.x + b.w / 2, b.y + b.h * .3 + (small ? 19 : 26), px, {halo: 0, c: ACT, w: 600}); pen.text(g, '? m', b.x + b.w / 2, b.y + b.h * .62, small ? 26 : 42, {halo: 0, c: WAY, w: 700}); } return;
      }
      if (ui.aim) {
        const G = geo(m, 10.4, 0), T = 2.4, P = M.path(s.H, T), R = M.path(7.2, T), run = ui.aim === 2, z = run ? (still ? {t: 1.2, up: 0} : trip(mem.c, T)) : {t: 0, up: 0}; yard(g, w, h, m, G.yg); sheet(g, m, G, T); if (run) pen.line(g, track(G, R), PE, small ? 2 : 3, [6, 5]);
        pen.line(g, track(G, P), WAY, lw); const a = still ? 0 : (m.t % 2.95), ghost = !run && !still && a < 2.4;
        thrower(g, G, G.bx, z.up); if (run) { ball(g, G.X(z.t, T), G.Y(R.at(z.t).y), small ? 6.4 : 10.5, BLU); ball(g, G.bx - (small ? 9 : 16), G.Y(R.at(z.t).y), G.r, BLU); } ball(g, G.bx + (run ? (small ? 6 : 10) : 0), G.Y(P.at(z.t).y) - (z.t ? 0 : G.r * .4), G.r, RED); if (run) ball(g, G.X(z.t, T), G.Y(P.at(z.t).y), small ? 4.6 : 7.5);
        if (ghost) pen.line(g, [[G.X(0, T), G.Y(0)], [G.X(a, T), G.Y(0)]], TIME, small ? 3.4 : 5.5); pen.chip(g, `${trim(s.H)} m`, G.X(T / 2, T), G.Y(s.H) + (small ? 17 : 26), fs, {c: WAY}); if (run) pen.chip(g, '진짜 공', G.X(T * .8, T), G.Y(R.at(T * .8).y) - (small ? 14 : 22), fs, {c: PE, W: G.p.x + G.p.w}); return;
      }
      if (ui.duo) {
        const H = still ? 8 : key(t, [[0, 5], [1, 5], [2.2, 8], [4.6, 8], [6.2, 2], [8.4, 2], [9.4, 5], [10.4, 5]]), G = geo(m, 9.6, small ? 100 : 210), P = M.path(H, 2), q = M.parts(H, 2), z = still ? NOW : trip(t, 2, 1), v = P.at(z.t).v; yard(g, w, h, m, G.yg); sheet(g, m, G, 2);
        pen.line(g, track(G, M.path(5, 2)), PE, small ? 1.8 : 2.6, [6, 5]); pen.line(g, track(G, P), WAY, lw); const Y = toss(g, m, G, P, z), L = v * G.k * .11; if (!z.held && abs(L) > 6) force(g, [G.bx, Y - Math.sign(L) * G.r], [G.bx, Y - Math.sign(L) * G.r - L], KE, small ? 4 : 6);
        pen.chip(g, `${num(H, 1)} m`, G.X(1, 2), G.Y(H) + (small ? 17 : 26), fs, {c: WAY}); pillars(g, m, G.q, q.K, q.U, 36); return;
      }
      /* 점을 끄는 길 */
      const G = this.view(m), P = M.path(s.H, s.T, E5(s)), S = PT(s).S, z = still ? NOW : trip(mem.c || 0, s.T), won = ui.hunt === 2; yard(g, w, h, m, G.yg); sheet(g, m, G, s.T);
      const real = M.path(M.best(s.T), s.T); if (won || ui.free) pen.line(g, track(G, real), PE, small ? 2 : 3, [6, 5]);
      g.save(); g.beginPath(); g.rect(G.p.x, G.p.y + 2, G.p.w, G.p.h - 4); g.clip(); pen.line(g, track(G, P, 90), WAY, lw); g.restore();
      if (won) { const q = trip(mem.c || 0, 2), zz = still ? NOW : q, y = real.at(zz.t).y; ball(g, G.bx - (small ? 13 : 22), G.Y(y) - (y < .05 ? G.r * .4 : 0), G.r, BLU); ball(g, G.X(zz.t, 2), G.Y(y), small ? 6.4 : 10.5, BLU); }
      if (ui.free || ui.hunt === 1) M.heights(s.H, E5(s)).forEach((y, i) => { const X = G.X(M.TAU[i] * s.T, s.T); pen.line(g, [[X, G.Y(0)], [X, G.Y(y)]], 'rgba(31,127,76,.22)', small ? 1.2 : 1.8, [3, 4]); });
      toss(g, m, G, P, z);
      if (ui.free || ui.hunt === 1) for (const k of this.knobs(m)) pen.knob(g, k.x, k.y, WAY, 'y', m.hot === k.id || m.hold === k.id, small ? 9 : 12.5);
      gauge(g, m, G, S, s.T, {best: ui.free || won, goal: ui.hunt === 1 ? -9.5 : null}); if (won) { pen.chip(g, small ? '진짜' : '진짜 공', G.X(1.72, 2), G.Y(real.at(1.72).y) - (small ? 16 : 26), fs, {c: PE, W: G.p.x + G.p.w}); }
    },
  };
  Flow.add('X15-01', {parts: [pick]});
})();
