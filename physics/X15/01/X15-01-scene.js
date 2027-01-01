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
      if (yg < h) pen.fade(o, 0, yg, w, h - yg, '#a9cc92', '#8fb87b'); pen.line(o, [[0, yg], [w, yg]], '#86ad72', m.small ? 1.4 : 2.2);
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
    G.yg = G.Y(-1.2); G.p = {x: x0 + sw + gap, y: top, w: x1 - x0 - sw - gap - (pw ? pw + gap : 0), h: bot - top}; G.q = {x: x1 - pw, y: top, w: pw, h: bot - top};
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
  const REST = .55, trip = (t, T, slow = 1, rest = REST) => { const u = t % (T * slow + rest); return {t: min(T, u / slow), held: u > T * slow, up: u < .16 ? 1 - u / .16 : u > T * slow + rest - .16 ? (u - T * slow - rest + .16) / .16 : 0}; };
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
    const {small} = m, y1 = b.y + b.h - (small ? 43 : 60), y0 = b.y + (small ? 30 : 56), Y = v => y1 - (y1 - y0) * v / hi, bw = b.w * .3, xa = b.x + b.w * .27, xb = b.x + b.w * .71, px = small ? 13 : 16, S = K - U; card(g, b.x, b.y, b.w, b.h);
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
  const START = {H: 3, T: 2, e1: .75, e2: -1.95, e3: 0, e4: -1.65, e5: .55};
  /* 끌어 바꾼 길의 진짜 꼭대기 */
  const peak = s => { const P = M.path(s.H, s.T, E5(s)); let v = 0; for (let i = 1; i < 60; i++) v = max(v, P.at(s.T * i / 60).y); return v; };

  const pick = {
    k: '길 고르기', nick: '길 고르기', s: {H: 5, T: 2, ...Z5}, b: {H: 5, T: 2, ...Z5}, act: 'H', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      H: {i: 1, at: [0, 0], n: '길의 꼭대기 높이', u: 'm', d: 1, min: 0, max: 9, step: .1, x0: 0, c: WAY, fmt: (v, s) => num(bent(s) ? peak(s) : v, 1), tag: (s, b) => (bent(s) || s.H === b.H || !b.H ? '' : Flow.times(s.H / b.H))},
      T: {i: 1, at: [0, 1], n: '돌아오는 시간', u: '초', d: 1, min: 1.2, max: 2.4, step: .2, x0: 1.2, c: TIME},
      K: {at: [1, 0], n: '운동 에너지를 더한 값', u: 'J·s', d: 1, c: KE, t: KET, f: s => PT(s).K, lo: () => 0, e: s => (bent(s) ? '점을 끌어 바꾼 길에서 더했어요' : `0.8 × ${tint(WAY, trim(s.H) + '²')} ÷ ${tint(TIME, trim(s.T))}`)},
      U: {at: [1, 1], n: '위치 에너지를 더한 값', u: 'J·s', d: 1, c: PE, f: s => PT(s).U, lo: () => 0, e: s => (bent(s) ? '점을 끌어 바꾼 길에서 더했어요' : `2 × ${tint(WAY, trim(s.H))} × ${tint(TIME, trim(s.T))}`)},
      S: {at: [2, .5], n: '작용 S', u: 'J·s', d: 1, c: ACT, f: s => PT(s).S, lo: s => M.least(s.T) * 1.25, hi: s => max(-M.least(s.T) * .9, PT(s).S * 1.15), tag: () => '', e: s => `${tint(KET, num(PT(s).K, 1))} − ${tint(PE, num(PT(s).U, 1))}`},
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
        s: START, jump: 1, show: ['S'], lit: ['S'], fix: 1, ui: {hunt: 1}, need: m => PT(m.s).S < -9.5,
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
        const G = geo(m, 6.4, 0), k3 = G.W / 3, q = still ? NOW : trip(t, 2, 1, ui.three === 2 ? 2.6 : REST), full = still || q.held; yard(g, w, h, m, G.yg);
        for (let i = 0; i < 3; i++) {
          const cx = G.x0 + k3 * i, x = cx + k3 * (ui.three === 2 ? (small ? .27 : .22) : .56), f = FAKE[i], hot = ui.three === 2 && i === 2;
          pen.line(g, [[x - k3 * (ui.three === 2 ? .14 : .26), G.Y(5)], [x + k3 * .26, G.Y(5)]], 'rgba(90,105,118,.6)', small ? 1.4 : 2, [5, 5]);
          if (ui.three === 2) {
            const bx = cx + k3 * (small ? .44 : .38), bw = cx + k3 - bx - (small ? 3 : 8), X = u => bx + (small ? 6 : 14) + (bw - (small ? 12 : 28)) * u / 2, tt = still ? 2 : q.t; card(g, bx, G.top, bw, G.bot - G.top, small ? 8 : 12); if (hot) { g.beginPath(); g.roundRect(bx, G.top, bw, G.bot - G.top, small ? 8 : 12); g.strokeStyle = ACT; g.lineWidth = small ? 2 : 3; g.stroke(); }
            pen.line(g, [[X(0), G.Y(0)], [X(2), G.Y(0)]], '#8b97a2', 1.6); pen.line(g, Array.from({length: 41}, (_, j) => [X(j / 20), G.Y(f(j / 20))]), 'rgba(31,127,76,.25)', small ? 2 : 3); const P = []; for (let j = 0; j <= 40; j++) if (j / 20 <= tt) P.push([X(j / 20), G.Y(f(j / 20))]); P.push([X(tt), G.Y(f(tt))]); pen.line(g, P, WAY, lw);
            const S = CUM[i][round((full ? 2 : tt) * 50)]; pen.text(g, small ? num(S, 1) : `S = ${num(S, 1)}`, bx + bw / 2, G.Y(0) + (small ? 18 : 30), small ? 16 : 22, {halo: 0, c: full || tt >= 2 ? ACT : 'rgba(150,70,145,.5)', w: 700});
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
        const b = G.q, y1 = b.y + b.h - (small ? 43 : 62), y0 = b.y + (small ? 28 : 50), Y = v => y1 - (y1 - y0) * v / 42, grow = after ? (still ? 1 : ease((t - .3) / 1.4)) : 0; card(g, b.x, b.y, b.w, b.h); pen.text(g, '2초 동안 더한 값', b.x + b.w / 2, b.y + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: C.soft, w: 600}); pen.line(g, [[b.x + 8, y1], [b.x + b.w - 8, y1]], '#8b97a2', 1.8);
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
        for (const v of [.6, 1.2, 1.8, 2.4]) pen.line(g, track(G, M.path(v, 1)), 'rgba(31,127,76,.16)', small ? 1.8 : 2.6); const P = M.path(H, 1); pen.line(g, track(G, P), WAY, lw); toss(g, m, G, P, q);
        if (done) { const Xs = side(g, m, G, [{T: 1, on: 1}], {lo: -1.55, hi: 1.6}), Sx = Xs(M.parts(H, 1).S); pen.line(g, [[G.X(.5, 1), G.Y(H)], [Sx, G.Y(H)]], 'rgba(160,58,148,.75)', small ? 1.5 : 2.2, [5, 5]); pen.dot(g, Sx, G.Y(H), small ? 6 : 9, '#fff'); pen.dot(g, Sx, G.Y(H), small ? 4.4 : 6.8, ACT); if (abs(H - 1.25) < .02) pen.chip(g, '1.25 m', G.X(.5, 1), G.Y(1.25) - (small ? 14 : 22), fs, {c: WAY}); }
        else { const b = G.q; card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? 'S가 가장' : 'S가 가장 작은', b.x + b.w / 2, b.y + b.h * .3, px, {halo: 0, c: ACT, w: 600}); pen.text(g, small ? '작은 높이' : '꼭대기 높이', b.x + b.w / 2, b.y + b.h * .3 + (small ? 19 : 26), px, {halo: 0, c: ACT, w: 600}); pen.text(g, '? m', b.x + b.w / 2, b.y + b.h * .62, small ? 26 : 42, {halo: 0, c: WAY, w: 700}); } return;
      }
      if (ui.aim) {
        const G = geo(m, 10.4, 0), T = 2.4, P = M.path(s.H, T), R = M.path(7.2, T), run = ui.aim === 2, z = still ? {t: 1.2, up: 0} : trip(mem.c, T); yard(g, w, h, m, G.yg); sheet(g, m, G, T); if (run) pen.line(g, track(G, R), PE, small ? 2 : 3, [6, 5]);
        pen.line(g, track(G, P), WAY, lw);
        thrower(g, G, G.bx, z.up); if (run) { ball(g, G.X(z.t, T), G.Y(R.at(z.t).y), small ? 6.4 : 10.5, BLU); ball(g, G.bx - (small ? 9 : 16), G.Y(R.at(z.t).y), G.r, BLU); } ball(g, G.bx + (run ? (small ? 6 : 10) : 0), G.Y(P.at(z.t).y) - (z.t ? 0 : G.r * .4), G.r, RED); ball(g, G.X(z.t, T), G.Y(P.at(z.t).y), small ? 4.6 : 7.5); pen.chip(g, `${trim(s.H)} m`, G.X(T / 2, T), G.Y(s.H) + (small ? 17 : 26), fs, {c: WAY}); if (run) pen.chip(g, '진짜 공', G.X(T * .8, T), G.Y(R.at(T * .8).y) - (small ? 14 : 22), fs, {c: PE, W: G.p.x + G.p.w}); return;
      }
      if (ui.duo) {
        const H = still ? 8 : key(t, [[0, 5], [1, 5], [2.2, 8], [4.6, 8], [6.2, 2], [8.4, 2], [9.4, 5], [10.4, 5]]), G = geo(m, 9.6, small ? 100 : 210), P = M.path(H, 2), q = M.parts(H, 2), z = still ? NOW : trip(t, 2, 1), v = P.at(z.t).v; yard(g, w, h, m, G.yg); sheet(g, m, G, 2);
        pen.line(g, track(G, M.path(5, 2)), PE, small ? 1.8 : 2.6, [6, 5]); pen.line(g, track(G, P), WAY, lw); const Y = toss(g, m, G, P, z), L = v * G.k * .1; if (!z.held && abs(L) > (small ? 9 : 16)) force(g, [G.bx, Y - Math.sign(L) * G.r], [G.bx, Y - Math.sign(L) * G.r - L], KE, small ? 4 : 6);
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
  /* ══ 2. 조각마다 ══ 0.4초마다 찍은 사진을 시간 차례로 이어 놓은 필름. 높이 자는 옆의 그래프와 같다 */
  const FN = ['힘 없음', '중력', '고무줄'], fi = s => round(s.f), par = v => (v < -1e-9 ? `(${trim(v, 1)})` : trim(v, 1));
  const AT = s => (s.q ? (s.x - 2 * 4.8 + 3.2) / .16 : M.three(fi(s), s.x).a), FT = s => M.force(fi(s), s.q ? 4.8 : s.x), DT = s => (FT(s) - M.MB * AT(s)) * .4;
  const table = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#eef0f2', '#e2e6e6'); const {x0} = m.A; if (x0) { const s = g.createLinearGradient(x0 - 60, 0, x0 + 30, 0); s.addColorStop(0, 'rgba(251,252,252,1)'); s.addColorStop(1, 'rgba(251,252,252,0)'); g.fillStyle = '#fbfcfc'; g.fillRect(0, 0, x0 - 59, h); g.fillStyle = s; g.fillRect(x0 - 60, 0, 90, h); } };
  const reel = (m, n, ht, pw) => {
    const {A, w, h, small} = m, gap = small ? 6 : 16, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 0 : 10), bot = h - (small ? 7 : 28), ax = small ? 17 : 34, sb = small ? 10 : 20, base = small ? 27 : 46, fx = x0 + ax, fw = x1 - fx - (pw ? pw + gap : 0), k = (bot - top - sb * 2 - base) / ht, y0 = bot - sb - base, cw = fw / n;
    return {x0, x1, top, bot, fx, fw, cw, sb, k, ht, y0, n, X: i => fx + cw * (i + .5), Y: v => y0 - v * k, V: y => (y0 - y) / k, r: small ? 7 : 12.5, q: {x: x1 - pw, y: top, w: pw, h: bot - top}};
  };
  const TINT = [['#dfe2f1', '#eceef8'], ['#d2e6f4', '#eff7f5'], ['#fbeed6', '#fdf7ea']];
  const celluloid = (g, m, R, f, o = {}) => {
    const {small} = m, {fx, fw, top, bot, sb, cw, n} = R, p = small ? 2.5 : 5; g.save(); g.shadowColor = 'rgba(30,35,45,.3)'; g.shadowBlur = small ? 6 : 12; g.shadowOffsetY = 3; pen.box(g, fx, top, fw, bot - top, small ? 4 : 7, '#2d333b'); g.restore();
    const hs = small ? 11 : 22, hn = floor(fw / hs); for (let i = 0; i < hn; i++) for (const y of [top + sb * .28, bot - sb * .72]) pen.box(g, fx + (fw - hn * hs) / 2 + i * hs + hs * .24, y, hs * .52, sb * .44, 1.5, '#e9edef');
    for (let i = 0; i < n; i++) {
      const x = fx + cw * i + p, W = cw - p * 2, y = top + sb, H = bot - top - sb * 2, c = TINT[f]; const s = g.createLinearGradient(0, y, 0, y + H); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]); pen.box(g, x, y, W, H, small ? 2 : 4, s);
      if (f === 1) { const yg = R.Y(0) + (small ? 9 : 15); g.fillStyle = '#b6d3a0'; g.fillRect(x, yg, W, y + H - yg); } else pen.line(g, [[x, R.Y(0) + (small ? 9 : 15)], [x + W, R.Y(0) + (small ? 9 : 15)]], 'rgba(120,130,150,.35)', 1.2);
    }
    for (let v = 2; v < R.ht - .4; v += 2) { pen.text(g, `${v}${!small && v + 2 >= R.ht - .4 ? ' m' : ''}`, fx - (small ? 3 : 6), R.Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); pen.line(g, [[fx + p, R.Y(v)], [fx + fw - p, R.Y(v)]], 'rgba(90,110,130,.17)', 1.2); }
    if (small) pen.text(g, 'm', fx - 3, R.Y(0), 13, {al: 'right', halo: 0, c: C.soft});
    if (o.time !== 0) for (let i = 0; i < n; i++) if (!o.skip || i % o.skip === 0) pen.text(g, `${trim((i + (o.t0 || 0)) * (o.h || .4), 1)}${o.skip ? '' : '초'}`, R.X(i), bot - sb - (small ? 8 : 14), small ? 13 : 15, {halo: 0, c: TIME, w: 600});
  };
  /* 손바닥 */
  const palm = (g, x, y, r) => { pen.line(g, [[x - r * 1.5, y - r * .05], [x - r * .8, y + r * .85], [x + r * .8, y + r * .85], [x + r * 1.5, y - r * .05]], '#e0aa82', r * .62); };
  const rubber = (g, x, y0, y1, r) => { if (y0 - y1 < r * 1.4) return; const n = 9, P = [[x, y0]]; for (let i = 1; i < n * 2; i++) P.push([x + (i % 2 ? 1 : -1) * r * .34, mix(y0, y1 + r * .8, i / (n * 2))]); P.push([x, y1 + r * .8]); pen.line(g, P, '#b9793f', max(1.6, r * .2)); };
  /* 사진 세 장의 공과 그 사이의 조각 */
  const shots = (g, m, R, f, X, o = {}) => {
    const {small, fs} = m, v = [(X[1] - X[0]) / .4, (X[2] - X[1]) / .4], P = X.map((x, i) => [R.X(i), R.Y(x)]);
    if (f === 2) P.forEach(p => rubber(g, p[0], R.Y(0) + R.r * .6, p[1], R.r)); if (o.hand !== 0) palm(g, R.X(0), R.Y(0), R.r);
    if (o.mid) { const y = R.Y((X[0] + X[2]) / 2); pen.line(g, [P[0], P[2]], 'rgba(90,105,118,.55)', small ? 1.4 : 2, [5, 5]); pen.dot(g, R.X(1), y, small ? 3 : 4.5, GREY); }
    if (o.line !== 0) pen.line(g, P, KE, small ? 3 : 5);
    X.forEach((x, i) => { if (o.hide === i) { g.save(); g.setLineDash([4, 4]); g.beginPath(); g.arc(P[i][0], P[i][1], R.r, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); g.strokeStyle = FO; g.lineWidth = small ? 1.8 : 2.6; g.stroke(); g.restore(); pen.text(g, '?', P[i][0], P[i][1] + 1, small ? 13 : 18, {halo: 0, c: FO, w: 700}); } else ball(g, P[i][0], P[i][1], R.r, i === (o.live ?? 1) ? RED : ['#e6ebef', '#94a3b0', '#5c6b78']); });
    if (o.v) for (const i of [0, 1]) { const x = (P[i][0] + P[i + 1][0]) / 2, y = (P[i][1] + P[i + 1][1]) / 2, up = i || v[i] < 0 ? -1 : -1, dx = v[i] > 1.5 ? (small ? -17 : -36) : 0, dy = v[i] > 1.5 ? (small ? -9 : -14) : up * (small ? 15 : 24); pen.chip(g, small ? trim(v[i], 1) : `${trim(v[i], 1)} m/s`, x + dx, y + dy, small ? 13.5 : fs, {c: KET}); }
    return {P, v};
  };
  /* 옆으로 누운 S 의 골짜기: 세로는 가운데 점의 높이 */
  const dish = (g, m, R, f, x, o = {}) => {
    const {small} = m, b = R.q, lo = M.three(f, M.seat(f, 0, 4.8, .4)).S, X = v => b.x + (small ? 12 : 26) + (b.w - (small ? 20 : 44)) * (v - lo) / 5; card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? 'S' : '세 사진의 S', b.x + b.w / 2, b.y + (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: ACT, w: 600}); pen.text(g, '← 작다', b.x + (small ? 6 : 14), b.y + b.h - (small ? 9 : 17), small ? 13 : 15, {al: 'left', halo: 0, c: ACT});
    g.save(); g.beginPath(); g.rect(b.x + 3, b.y + (small ? 21 : 34), b.w - 6, b.h - (small ? 40 : 66)); g.clip(); pen.line(g, Array.from({length: 70}, (_, i) => { const z = -.3 + (R.ht + .3) * i / 69; return [X(M.three(f, z).S), R.Y(z)]; }), ACT, small ? 3 : 4.6);
    if (o.tan) { const d = M.three(f, x).slope, c = X(M.three(f, x).S), kx = X(1) - X(0), L = small ? 34 : 64, u = [d * kx, -R.k], n = L / Math.hypot(...u); pen.line(g, [[c - u[0] * n, R.Y(x) - u[1] * n], [c + u[0] * n, R.Y(x) + u[1] * n]], '#6b4470', small ? 2 : 3); }
    g.restore(); const c = min(X(M.three(f, x).S), b.x + b.w - 8); pen.line(g, [[R.X(1) + R.r + 3, R.Y(x)], [c, R.Y(x)]], 'rgba(160,58,148,.7)', small ? 1.4 : 2, [5, 5]); pen.dot(g, c, R.Y(x), small ? 6 : 9, '#fff'); pen.dot(g, c, R.Y(x), small ? 4.4 : 6.8, ACT);
  };
  /* 점마다 제자리 찾기 */
  const ZIG = [0, 3.6, .8, 5.2, 1.4, 2.6, .6, 4.4, 2, 1.2, 0], RUN = M.settle(1, ZIG, .2, 34), ROW = Array.from({length: 9}, (_, i) => .6 * i);
  const TRI = [ROW.map((x, i) => (i % 8 ? x + [1.1, -.9, .8, -1][i % 4] : x)), ROW, ROW].map((X, f) => M.settle(f, X, .1, 44)), AGIL = 9.4;
  const film = (L, u) => { const i = clamp(floor(u), 0, L.length - 1), j = min(L.length - 1, i + 1), k = ease(u - i); return {x: L[i].x.map((v, n) => mix(v, L[j].x[n], k)), S: mix(L[i].S, L[j].S, k), i: L[j].i}; };

  /* 힘을 고를 때의 작은 그래프: 아래쪽으로도 자라는 막대 */
  const bars = (f, c, lo, hi) => (g, w, h, m) => {
    if (m.act !== 'f') return false; const Y = v => 6 + (h - 30) * (hi - v) / (hi - lo), z = Y(0), fit = w > 130;
    pen.line(g, [[7, z], [w - 8, z]], C.line, 1.6); [0, 1, 2].forEach(i => { const v = f({...m.s, f: i}), x = 7 + (w - 15) * (i + .5) / 3, me = i === fi(m.s), y = Y(clamp(v, lo, hi)); if (abs(y - z) > 1) pen.box(g, x - 13, min(y, z), 26, abs(y - z), 3, me ? c : '#cfd8df'); else pen.line(g, [[x - 13, z], [x + 13, z]], me ? c : '#cfd8df', 3); if (fit) pen.text(g, FN[i], x, h - 9, 13, {halo: 0, c: me ? C.ink : C.soft, w: me ? 600 : 400}); });
  };
  const S2 = {x: 3.2, f: 1, q: 0};
  const bits = {
    k: '조각마다', nick: '조각마다', s: {...S2}, b: {...S2}, act: 'x', cols: '1.05fr 1.05fr 1.1fr',
    n: {
      x: {i: 1, at: [0, 0], n: s => (s.q ? '다음 사진의 높이' : '가운데 사진의 높이'), u: 'm', d: 1, min: .8, max: 6.6, step: .1, x0: .8, c: WAY, tag: () => ''},
      f: {i: 1, at: [0, 1], n: '공에 주는 힘', opts: FN, c: FO},
      a: {at: [1, 0], n: '가운데의 가속도', u: 'm/s²', d: 1, fmt: v => trim(v, 1), c: KE, t: KET, f: AT, tag: () => '', e: s => { const v = s.q ? [4, (s.x - 4.8) / .4] : [s.x / .4, (4.8 - s.x) / .4]; return `(${trim(v[1], 2)} − ${par(v[0])}) ÷ 0.4`; }},
      F: {at: [1, 1], n: '그 자리의 힘', u: 'N', d: 1, fmt: v => trim(v, 1), c: FO, f: FT, lo: () => -10.5, hi: () => 1, pic: bars(FT, FO, -10.5, 1), tag: () => '', e: s => ['미는 힘도 당기는 힘도 없어요', '0.3 × (−10)', `−1.5 × ${tint(WAY, trim(s.q ? 4.8 : s.x))}`][fi(s)]},
      D: {at: [2, .5], n: 'S의 기울기', u: 'J·s/m', d: 2, fmt: v => trim(v, 2), c: ACT, f: DT, pic: bars(DT, ACT, -4.2, 6), tag: () => '', e: s => `(${tint(FO, trim(FT(s), 1))} − 0.3 × ${tint(KET, par(AT(s)))}) × 0.4`},
    },
    l: [['x', 'a', '앞뒤 속도가 달라져요'], ['x', 'F'], ['f', 'F'], ['a', 'D', 'ma를 빼요'], ['F', 'D']],
    steps: [
      {
        k: '예상', h: '가운데 사진의 공은<br>어느 높이에 있을까요?', p: '위로 던진 0.3 kg 공을 0.4초마다 찍었어요. 첫 사진은 손의 높이, 셋째 사진은 4.8 m예요. 가운데 사진에서만 공이 지워졌어요.',
        s: {...S2, x: 2.4}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['2.4 m보다 위', '딱 2.4 m', '2.4 m보다 아래'],
        a: {h: '2.4 m보다 위인<br>3.2 m예요', show: [], ui: {ans: 1}, p: ['맞아요. 가운데 점을 옮기며 세 사진의 S를 더해 보아도 3.2 m에서 가장 작아요. 왜 하필 그만큼 위일까요?', '2.4 m는 두 사진의 딱 가운데예요. 세 사진의 S를 더해 보면 그보다 0.8 m 위에서 가장 작아요. 왜 하필 그만큼 위일까요?', '오르는 공은 느려지니 앞의 0.4초에 더 많이 올라가요. 세 사진의 S를 더해 보아도 3.2 m에서 가장 작아요. 왜 하필 그만큼일까요?']},
        go: '왜 그만큼 위일까요?',
      },
      {
        k: '등속', h: '힘이 없으면<br>고르게 가는 길이 이겨요', p: 'S에는 속력의 제곱이 들어가요. 6 m/s로 고르게 가면 36 + 36 = 72인데, 9와 3으로 나뉘면 81 + 9 = 90이에요. 그래서 힘이 없는 공은 속도를 그대로 지켜요.',
        s: {x: 2.4, f: 0, q: 0}, show: ['a'], lit: ['x', 'a'], fix: 1, ui: {sq: 1},
      },
      {
        k: '중력', h: '중력이 있으면<br>가운데 점이 위로 올라가요', p: '점을 올리면 빼 주는 위치 에너지가 고르게 늘어요. 앞뒤 빠르기가 달라져 생기는 손해는 처음에는 작다가 점점 커져요. 둘을 더한 S는 3.2 m에서 가장 작아요.',
        s: {...S2}, show: ['a', 'F'], lit: ['x', 'f', 'F'], fix: 1, ui: {two: 1},
      },
      {
        k: '세 점', h: 'S가 평평해지는 자리에서<br>ma = F가 돼요', p: '3.2 m에서 앞은 8, 뒤는 4 m/s예요. 0.4초에 4 m/s 느려졌으니 가속도는 −10 m/s², ma는 −3 N이에요. 바로 공의 무게예요. 뉴턴의 법칙이 S에서 나왔어요.',
        s: {...S2}, show: ['a', 'F', 'D'], lit: ['a', 'F', 'D'], fix: 1, ui: {ma: 1},
      },
      {
        k: '잇기', h: '점마다 제자리를 찾으면<br>저절로 포물선이 돼요', p: '2초를 열 조각으로 나눴어요. 점마다 양옆의 두 점만 보고 S가 가장 작은 높이로 옮겨요. 이 일을 되풀이하면 S가 줄다가, 던진 공이 실제로 가는 길에서 멈춰요.',
        s: {...S2}, lit: ['a', 'F', 'D'], fix: 1, ui: {many: 1},
      },
      {
        k: '세 힘', h: '힘이 달라지면<br>S가 가장 작은 길도 달라져요', p: '셋 다 손을 떠나 0.8초 뒤 4.8 m에 닿아요. 힘이 없으면 곧은 선, 중력이면 포물선, 고무줄이면 사인 곡선이에요. 길이 굽은 정도가 그 자리의 힘을 알려 줘요.',
        s: {...S2}, lit: ['f', 'F', 'D'], act: 'f', fix: 1, ui: {tri: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = DT(s); return abs(d) < .035 ? `ma도 F도 ${trim(FT(s), 1)} N,<br>S가 가장 작은 자리예요` : `가운데 점을 ${d < 0 ? '올리면' : '내리면'}<br>S가 더 작아져요`; }, p: '가운데 공을 끌어 보세요. 접선이 똑바로 서는 곳에서 S의 기울기가 0이 되고 ma와 F가 같아져요. 고무줄은 1 m 늘 때마다 1.5 N으로 당겨요. <b>δS = 0 → mẍ = −U′(x)</b>',
        s: {x: 2.4, f: 2, q: 0}, b: {...S2}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '다음 사진의 공을<br>맞는 높이에 놓으세요', p: '던진 공을 0.4초마다 찍었더니 3.2 m, 4.8 m였어요. 가운데 사진에서 ma = F가 되도록 다음 사진의 공을 놓아 보세요. g = 10 m/s²이에요.',
            s: {x: 6, f: 1, q: 1}, b: {x: 6, f: 1, q: 1}, show: [], fix: ['f'], ui: {next: 1}, btn: '이어서 찍기', throw: m => { m.ui.next = 2; m.mem.c = 0; return 2.2; }, after: {next: 2},
            ok: m => abs(m.s.x - 4.8) < .11, then: m => m.to({x: 4.8}), yes: '맞았어요. 4.8 m예요', yp: '앞 조각의 속도는 1.6 ÷ 0.4 = 4 m/s예요. 0.4초마다 10 × 0.4 = 4 m/s씩 느려지니 뒤 조각은 0 m/s예요. 그래서 높이가 4.8 m 그대로예요.',
            no: m => { m.ui.next = 1; const {x} = m.s; return `앞은 4 m/s, 뒤는 ${trim((x - 4.8) / .4, 2)} m/s라서 가속도가 ${trim(AT(m.s), 1)} m/s²이에요. 중력이면 얼마여야 할까요?`; },
          },
          {
            h: 'U = αx⁴인 골짜기의<br>운동 방정식을 고르세요', p: '질량 m인 물체의 라그랑지언이 L = ½mẋ² − αx⁴이에요. 길을 살짝 바꿔도 S가 그대로인 조건을 골라 보세요.',
            s: {...S2}, b: {...S2}, show: [], lit: [], keep: 1, fix: 1, ui: {quart: 1}, after: {quart: 2}, ask: ['mẍ = −αx⁴', 'mẍ = −4αx³', 'mẍ = 4αx³'], ok: 1,
            yes: '맞았어요. mẍ = −4αx³이에요', yp: 'L을 속도 ẋ로 미분하면 mẋ이고, 이것이 시간에 따라 변하는 빠르기가 mẍ예요. L을 x로 미분하면 −4αx³이에요. 둘이 같아야 S가 그대로예요.',
            why: ['위치 에너지를 그대로 힘으로 적은 식이에요. 힘은 자리를 옮길 때 위치 에너지가 변하는 정도예요.', '', '부호가 반대예요. 이대로면 물체가 골짜기 밖으로 밀려나요.'],
          },
          {
            h: '길을 바꿨더니 S가 더 작아졌어요.<br>처음 길은 가짜일까요?', p: '고무줄에 매여 2초 동안 흔들리는 공이에요. 푸른 점선은 ma = F를 지키는 길이에요. 그런데 볼록하게 바꾼 초록 길의 S가 더 작아요.',
            s: {x: 4, f: 2, q: 0}, b: {x: 4, f: 2, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {sad: 1}, after: {sad: 2}, then: m => { m.t = 0; }, ask: ['가짜 길이다', '그래도 진짜 길이다', '고무줄에는 S를 못 쓴다'], ok: 1,
            yes: '맞았어요. 그래도 진짜예요', yp: '규칙은 「가장 작다」가 아니라 「살짝 바꿔도 그대로다」예요. 혹 하나면 줄고 혹 둘이면 늘지만, 진짜 길에서는 어느 쪽이든 기울기가 0이에요. 짧은 시간 동안의 길에서만 가장 작은 값이 돼요.',
            why: ['ma = F를 지키니 실제로 가는 길이에요. 정말로 「가장 작은」 길이어야만 할까요?', '', '세 점의 셈은 고무줄에서도 ma = F를 주었어요. 규칙의 말을 다시 읽어 보세요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {c: 0, own: 0}; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { m.mem.c = (m.mem.c || 0) + e; },
    view: m => reel(m, 3, 7, m.ui.next ? 0 : m.small ? 104 : 220),
    knobs(m) { if (!m.ui.free && m.ui.next !== 1) return []; const R = this.view(m); return [{id: 'x', x: R.X(m.ui.next ? 2 : 1), y: R.Y(m.s.x), r: 40}]; },
    pull(m, id, x, y) { const R = this.view(m); m.set({x: clamp(round(R.V(y) * 10) / 10, .8, 6.6)}, 'x'); m.mem.own = 1; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, mem} = m, t = still ? 0 : m.t, px = small ? 13 : 16, lw = small ? 3 : 4.6; table(g, w, h, m);
      if (ui.many) {
        const R = reel(m, 11, 6.3, 0), n = RUN.length - 1, u = still ? n : (z => (z < .6 ? 0 : z < 3.6 ? (z - .6) / 3 * 9 : z < 6.4 ? 9 + (n - 9) * ((z - 3.6) / 2.8) ** 1.7 : n))(t % 10), back = still ? 0 : ease((t % 10 - 9.2) / .8), q = film(RUN, u), X = q.x.map((v, i) => mix(v, ZIG[i], back)); celluloid(g, m, R, 1, {h: .2, skip: small ? 5 : 5});
        palm(g, R.X(0), R.Y(0), small ? 5 : 9); palm(g, R.X(10), R.Y(0), small ? 5 : 9); const done = u >= n && !back; g.globalAlpha = done ? .45 : 1; pen.line(g, X.map((v, i) => [R.X(i), R.Y(v)]), KE, small ? 2.4 : 4); g.globalAlpha = 1;
        /* 다 찾으면 던진 공이 실제로 가는 포물선을 겹쳐 그린다 */
        if (done) pen.line(g, Array.from({length: 61}, (_, i) => [R.X(i / 6), R.Y(10 * i / 30 - 5 * (i / 30) ** 2)]), PE, small ? 2.6 : 4.4); X.forEach((v, i) => ball(g, R.X(i), R.Y(v), small ? 5 : 9.5, i % 10 ? RED : ['#e6ebef', '#94a3b0', '#5c6b78']));
        if (u > 0 && u < 9) ring(g, R.X(q.i), R.Y(X[q.i]), small ? 9 : 16, ACT, small ? 2 : 3); pen.chip(g, `S = ${num(mix(q.S, RUN[0].S, back), 1)}`, R.X(5), R.Y(5.75), small ? 15 : 21, {c: ACT}); return;
      }
      if (ui.tri) {
        const {A} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), gap = small ? 5 : 14, W = (x1 - x0 - gap * 2) / 3, y = A.y0 + (small ? 0 : 10), H = h - y - (small ? 7 : 28), y0 = y + H - (small ? 38 : 66), k = (y0 - y - (small ? 32 : 60)) / 5.1, z = t % AGIL, n = TRI[0].length - 1, u = still ? n : z < .9 ? 0 : z < 4 ? n * ((z - .9) / 3.1) ** 1.5 : n, back = still ? 0 : ease((z - AGIL + .8) / .8);
        for (const f of [0, 1, 2]) {
          const x = x0 + (W + gap) * f, X = i => x + (small ? 15 : 34) + (W - (small ? 30 : 68)) * i / 8, Y = v => y0 - v * k, q = film(TRI[f], u), P = q.x.map((v, i) => mix(v, TRI[f][0].x[i], back)); card(g, x, y, W, H); pen.box(g, x + 3, y + (small ? 23 : 40), W - 6, H - (small ? 47 : 82), small ? 4 : 8, TINT[f][1]);
          pen.text(g, [small ? '힘 없음' : '힘 없음 0 N', small ? '중력 3 N' : '중력 3 N', small ? '고무줄' : '고무줄 1.5 N/m'][f], x + W / 2, y + (small ? 12 : 21), px, {halo: 0, c: FO, w: 600}); pen.text(g, ['곧은 선', '포물선', '사인 곡선'][f], x + W / 2, y + H - (small ? 11 : 20), px, {halo: 0, c: u >= n ? WAY : '#c4ccd2', w: 600});
          pen.line(g, [[X(0) - 6, Y(0) + (small ? 9 : 15)], [X(8) + 6, Y(0) + (small ? 9 : 15)]], '#a9b4bd', 1.4); pen.line(g, [[X(0), Y(0)], [X(8), Y(4.8)]], 'rgba(90,105,118,.45)', small ? 1.3 : 1.8, [4, 4]);
          if (f) P.forEach((v, i) => { const L = -M.force(f, v) * (small ? 4.4 : 8.6); if (i && i < 8 && (!small || i % 2)) force(g, [X(i), Y(v)], [X(i), Y(v) + L], FO, small ? 2.6 : 4.4); }); pen.line(g, P.map((v, i) => [X(i), Y(v)]), WAY, lw); P.forEach((v, i) => { pen.dot(g, X(i), Y(v), small ? 3.4 : 6, '#fff'); pen.dot(g, X(i), Y(v), small ? 2.4 : 4.4, WAY); });
          if (u >= n && !back || still) { const v = still ? .5 : min(.8, ((z - 4) % 2.1) / 2), xx = M.truth(f, v, .8, 4.8); ball(g, X(v * 10), Y(xx), small ? 6 : 10.5); }
        } return;
      }
      if (ui.quart) {
        const {A} = m, x0 = A.x0 + (small ? 6 : 10), x1 = w - (small ? 6 : 24), y = A.y0 + (small ? 0 : 10), H = h - y - (small ? 7 : 28), W = x1 - x0, cx = x0 + W / 2, bt = y + H - (small ? 34 : 60), X = v => cx + v * W * .43, Y = v => bt - v ** 4 * (H - (small ? 78 : 140)), R = small ? 8 : 14, v = still ? .72 : M.quart(t / 4.2), on = ui.quart === 2; card(g, x0, y, W, H);
        const P = Array.from({length: 81}, (_, i) => { const a = -1.18 + 2.36 * i / 80; return [X(a), Y(a)]; }), sh = g.createLinearGradient(0, y, 0, y + H); sh.addColorStop(0, '#e9ddc4'); sh.addColorStop(1, '#cdb78d'); g.save(); g.beginPath(); g.roundRect(x0, y, W, H, 12); g.clip(); pen.area(g, [[X(-1.18), y + H], ...P, [X(1.18), y + H]], sh); pen.line(g, P, '#9b7c46', lw); g.restore();
        const d = 1e-3, a = [X(v + d) - X(v - d), Y(v + d) - Y(v - d)], L = Math.hypot(...a), nn = [a[1] / L, -a[0] / L], bx = X(v) + nn[0] * (R + 2), by = Y(v) + nn[1] * (R + 2); if (on) { const F = -4 * v ** 3 * (small ? 15 : 34), e = Math.sign(F) * R; force(g, [bx + e, by], [bx + e + F, by], FO, small ? 5 : 8); } ball(g, bx, by, R);
        pen.chip(g, 'U = αx⁴', X(0), y + (small ? 18 : 34), small ? 15 : 21, {c: PE}); if (on) pen.chip(g, '힘 −4αx³', X(0), y + (small ? 46 : 80), small ? 15 : 21, {c: FO}); pen.text(g, 'x = 0', X(0), bt + (small ? 14 : 24), px, {halo: 0, c: '#5b4520', w: 600}); return;
      }
      if (ui.sad) {
        const G = geo(m, 5.6, small ? 150 : 300), on = ui.sad === 2, lo = -4.9, y1 = G.bot - (small ? 26 : 46), y0 = G.top + (small ? 26 : 44), Y = v => y1 - (y1 - y0) * (v - lo) / (6.4 - lo), p = {x: G.x0, y: G.top, w: G.q.x - G.gap - G.x0, h: G.bot - G.top}, X = z => p.x + (small ? 26 : 44) + (p.w - (small ? 38 : 70)) * z / 2, W2 = M.W ** 2, f = (z, a, n) => 4 * sin(M.W * z) + a * sin(n * PI * z / 2), S0 = .15 * f(2, 0, 1) * 4 * M.W * cos(M.W * 2); card(g, p.x, p.y, p.w, p.h);
        for (const v of [4, -4]) { pen.line(g, [[X(0), Y(v)], [X(2), Y(v)]], '#e8eef1', 1.2); pen.text(g, num(v), X(0) - (small ? 5 : 9), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[X(0), y0], [X(0), y1]], '#8b97a2', 1.6); pen.line(g, [[X(0), Y(0)], [X(2) + 6, Y(0)]], '#8b97a2', 1.8); pen.text(g, small ? '자리 (m)' : '자리 (m)', p.x + (small ? 7 : 14), p.y + (small ? 11 : 20), small ? 13 : 15, {al: 'left', halo: 0, c: HAND, w: 600}); pen.text(g, '2초', X(2), p.y + p.h - (small ? 10 : 18), small ? 13 : 15, {al: 'right', halo: 0, c: TIME, w: 600});
        const u = t % 9.6, n = on && !still && u > 4.8 ? 2 : 1, v = u % 4.8, a = on ? (still ? 1.3 : 1.5 * sin(v / 4.8 * 2 * PI)) : still ? 1.5 : key(t, [[0, 0], [.8, 0], [2.4, 1.5], [5, 1.5], [6.2, 0]]), Q = (b, k) => Array.from({length: 71}, (_, i) => [X(i / 35), Y(f(i / 35, b, k))]); pen.line(g, Q(a, n), WAY, lw); pen.line(g, Q(0, 1), PE, small ? 2 : 3, [6, 5]); const z = still ? .7 : t % 2.6; ball(g, X(min(2, z)), Y(f(min(2, z), 0, 1)), small ? 6 : 10, BLU);
        const b = G.q, dS = M.sway(a, n, 2, .3, W2); card(g, b.x, b.y, b.w, b.h);
        if (!on) { const S1 = M.sway(1.5, 1, 2, .3, W2); [['처음 길', S0, PE, .27], ['바꾼 길', S0 + S1 * (a / 1.5) ** 2, WAY, .7]].forEach(([nm, S, c, k]) => { pen.text(g, nm, b.x + b.w / 2, b.y + b.h * k - (small ? 15 : 28), px, {halo: 0, c, w: 600}); pen.text(g, `S = ${num(S, 2)}`, b.x + b.w / 2, b.y + b.h * k + (small ? 9 : 14), small ? 20 : 32, {halo: 0, c: ACT, w: 700}); }); pen.line(g, [[b.x + 12, b.y + b.h * .49], [b.x + b.w - 12, b.y + b.h * .49]], C.line, 1.5); return; }
        const XX = e => b.x + b.w / 2 + (b.w / 2 - (small ? 12 : 24)) * e / 1.6, yy0 = b.y + (small ? 28 : 50), yy1 = b.y + b.h - (small ? 26 : 44), YY = q => yy1 - (yy1 - yy0) * (q + 1.05) / 2.75; pen.text(g, small ? 'S가 달라진 만큼' : '진짜 길보다 S가 달라진 만큼', b.x + b.w / 2, b.y + (small ? 11 : 21), small ? 13 : 15, {halo: 0, c: ACT, w: 600}); pen.line(g, [[XX(-1.6), YY(0)], [XX(1.6), YY(0)]], '#8b97a2', 1.6);
        for (const k of [2, 1]) pen.line(g, Array.from({length: 41}, (_, i) => { const e = 1.5 * (i / 20 - 1); return [XX(e), YY(M.sway(e, k, 2, .3, W2))]; }), k === n ? ACT : 'rgba(160,58,148,.28)', k === n ? lw : small ? 2 : 2.8); pen.dot(g, XX(a), YY(dS), small ? 6 : 9, '#fff'); pen.dot(g, XX(a), YY(dS), small ? 4.4 : 6.8, ACT);
        pen.text(g, '혹 둘', XX(-.62), YY(1.35), px, {halo: 4, c: n === 2 ? ACT : GREY, w: 600}); pen.text(g, '혹 하나', XX(-.55), YY(-.7), px, {halo: 4, c: n === 1 ? ACT : GREY, w: 600}); pen.text(g, '흔든 폭', b.x + b.w / 2, b.y + b.h - (small ? 10 : 17), small ? 13 : 15, {halo: 0, c: WAY, w: 600}); return;
      }
      if (ui.next) {
        const R = this.view(m), run = ui.next === 2; celluloid(g, m, R, 1, {t0: 1}); shots(g, m, R, 1, [3.2, 4.8, s.x], {hand: 0, live: 2, v: run, line: 1}); const z = still ? .8 : min(.8, max(0, (mem.c || 0) % 3.4 - .2) / 2);
        if (run) { pen.line(g, Array.from({length: 41}, (_, i) => { const q = z * i / 40 + .4; return [R.X((q - .4) / .4), R.Y(10 * q - 5 * q * q)]; }), PE, small ? 2.6 : 4, [7, 5]); ball(g, R.X(z / .4), R.Y(10 * (z + .4) - 5 * (z + .4) ** 2), R.r * .9, BLU); }
        else { const k = still ? .5 : (t % 2.4) / 2.4; for (const d of [-1, 1]) { const y = R.Y(s.x) + d * (R.r + (small ? 9 : 16) + k * (small ? 6 : 12)); g.save(); g.globalAlpha = 1 - k; pen.area(g, [[R.X(2), y + d * (small ? 6 : 10)], [R.X(2) - (small ? 5 : 8), y], [R.X(2) + (small ? 5 : 8), y]], FO); g.restore(); } for (const q of this.knobs(m)) pen.knob(g, q.x, q.y, FO, 'y', m.hot === 'x' || m.hold === 'x', small ? 11 : 15); }
        if (run) pen.chip(g, `${trim(s.x, 1)} m`, R.X(2), R.Y(s.x) + (small ? 24 : 40), fs, {c: FO}); else pen.chip(g, `${trim(s.x, 1)} m`, R.X(2) - (small ? 38 : 66), R.Y(s.x), fs, {c: FO}); return;
      }
      /* 사진 세 장과 옆의 그림 */
      const f = ui.sq ? 0 : ui.free ? fi(s) : 1, pw = ui.ask ? 0 : ui.sq ? (small ? 152 : 320) : ui.two || ui.ma ? (small ? 140 : 280) : small ? 104 : 220, R = reel(m, 3, 7, pw), b = R.q;
      const x = ui.free ? s.x : ui.ask ? (still ? 2.4 : 2.4 + 1.5 * sin(t * 1.25)) : ui.ans ? (still ? 3.2 : key(t, [[0, 2.4], [1, 2.4], [2.8, 3.2], [7, 3.2], [8, 2.4]])) : ui.sq ? (still ? 3.6 : key(t, [[0, 2.4], [1.5, 2.4], [2.9, 3.6], [5.2, 3.6], [6.6, 2.4], [8.6, 2.4]])) : ui.two ? (still ? 3.2 : key(t, [[0, 2.4], [1, 2.4], [2.6, 3.2], [5.2, 3.2], [6.4, 4.2], [7.3, 4.2], [8.8, 2.4]])) : still ? 3.2 : key(t, [[0, 2.4], [1.2, 2.4], [3, 3.2], [7.6, 3.2], [8.8, 2.4]]);
      celluloid(g, m, R, f); const q = shots(g, m, R, f, [0, x, 4.8], {hide: ui.ask ? 1 : -1, line: ui.ask ? 0 : 1, mid: ui.ask || ui.ans || ui.two || ui.ma, v: ui.sq || ui.ma || ui.free && !small});
      if (ui.ask) { pen.text(g, '0 m', R.X(0), R.Y(0) - R.r - (small ? 10 : 16), px, {c: C.soft, w: 600}); pen.text(g, '4.8 m', R.X(2), R.Y(4.8) - R.r - (small ? 10 : 16), px, {c: C.soft, w: 600}); pen.text(g, '2.4 m', R.X(1) + (small ? 12 : 22), R.Y(2.4) + (small ? 13 : 20), px, {al: 'left', c: C.soft, w: 600}); return; }
      if (ui.ans || ui.free) { dish(g, m, R, f, x, {tan: ui.free}); if (ui.free) pen.chip(g, `${num(x, 1)} m`, R.X(1) + R.r + (small ? 4 : 8), R.Y(x) + R.r + (small ? 11 : 16), fs, {al: 'left', c: FO}); else pen.chip(g, `${num(x, 1)} m`, R.X(1), R.Y(x) - R.r - (small ? 14 : 24), fs, {c: FO}); if (ui.free && !still) { const z = (mem.c % 2.7) / 2.5; const z1 = min(1, z), al = z > 1.04 ? max(0, 1 - (z - 1.04) / .035) : min(1, z / .05), e = [R.X(z1 * 2), R.Y(z1 < .5 ? x * z1 * 2 : mix(x, 4.8, z1 * 2 - 1))]; g.save(); g.globalAlpha = al; pen.line(g, z1 > .5 ? [q.P[0], q.P[1], e] : [q.P[0], e], PE, small ? 3.4 : 5.4); g.restore(); ball(g, e[0], e[1], R.r * .85, BLU, al); } if (ui.free) for (const z of this.knobs(m)) pen.knob(g, z.x, z.y, FO, 'y', m.hot === 'x' || m.hold === 'x', small ? 11 : 15); return; }
      card(g, b.x, b.y, b.w, b.h);
      if (ui.sq) {
        const [v1, v2] = q.v, u = min((b.w - (small ? 20 : 48)) / 12.4, (b.h - (small ? 74 : 130)) / 9), y1 = b.y + b.h - (small ? 46 : 70), xa = b.x + (b.w - (v1 + v2 + .4) * u) / 2; pen.text(g, small ? '속력의 제곱' : '속력을 제곱한 넓이', b.x + b.w / 2, b.y + (small ? 12 : 22), px, {halo: 0, c: KET, w: 600});
        [[xa, v1, '앞'], [xa + (v1 + .4) * u, v2, '뒤']].forEach(([X, v, nm]) => { pen.box(g, X, y1 - v * u, v * u, v * u, 3, 'rgba(224,112,28,.78)'); if (v > 3.6) pen.text(g, num(v * v), X + v * u / 2, y1 - v * u / 2, small ? 16 : 26, {halo: 0, c: '#fff', w: 700}); else pen.text(g, num(v * v), X + v * u / 2, y1 - v * u - (small ? 10 : 16), small ? 14 : 20, {halo: 0, c: KET, w: 700}); pen.text(g, nm, X + v * u / 2, y1 + (small ? 9 : 15), small ? 13 : 15, {halo: 0, c: C.soft}); });
        pen.text(g, `합 ${num(v1 * v1 + v2 * v2)}`, b.x + b.w / 2, b.y + b.h - (small ? 13 : 24), small ? 16 : 24, {halo: 0, c: ACT, w: 700}); return;
      }
      if (ui.two) {
        const X = v => b.x + b.w * .5 + b.w * .46 * v / 9, cl = (F, c, l) => pen.line(g, Array.from({length: 60}, (_, i) => { const z = -.3 + 6.9 * i / 59; return [X(F(z)), R.Y(z)]; }).filter(p => p[0] > b.x + 4 && p[0] < b.x + b.w - 4 && p[1] > b.y + (small ? 24 : 40)), c, l), K = z => .75 * (z - 2.4) ** 2 + 4.32, U = z => -1.2 * z, S = z => K(z) + U(z);
        pen.line(g, [[X(0), b.y + (small ? 24 : 40)], [X(0), R.Y(-.5)]], '#cfd8dd', 1.5, [4, 4]); cl(K, 'rgba(224,112,28,.75)', small ? 2.4 : 3.6); cl(U, 'rgba(35,96,196,.7)', small ? 2.4 : 3.6); cl(S, ACT, lw); const y = R.Y(x); pen.line(g, [[R.X(1) + R.r + 3, y], [X(K(x)), y]], 'rgba(90,105,118,.5)', small ? 1.3 : 1.8, [5, 5]);
        for (const [v, c] of [[K(x), KE], [U(x), PE], [S(x), ACT]]) { pen.dot(g, X(v), y, small ? 5.4 : 8, '#fff'); pen.dot(g, X(v), y, small ? 4 : 6, c); }
        pen.text(g, small ? '−위치' : '− 위치 몫', b.x + (small ? 5 : 14), b.y + (small ? 12 : 22), px, {al: 'left', halo: 0, c: PE, w: 600}); pen.text(g, small ? '운동' : '운동 몫', b.x + b.w - (small ? 5 : 14), b.y + (small ? 12 : 22), px, {al: 'right', halo: 0, c: KET, w: 600}); pen.text(g, 'S', b.x + b.w * .56, b.y + (small ? 12 : 22), small ? 15 : 20, {halo: 0, c: ACT, w: 700}); pen.text(g, `S = ${num(S(x), 2)}`, b.x + b.w / 2, b.y + b.h - (small ? 12 : 22), small ? 14 : 19, {halo: 0, c: ACT, w: 700}); return;
      }
      /* ma 와 F */
      const a = q.v[1] - q.v[0], ma = .3 * a / .4, y0 = b.y + b.h * .26, L = (b.h * .46) / 3; pen.line(g, [[b.x + 12, y0], [b.x + b.w - 12, y0]], '#8b97a2', 1.8); [[.3, ma, KE, KET, 'ma'], [.7, -3, FO, FO, 'F']].forEach(([k, v, c, tc, nm]) => { const X = b.x + b.w * k; if (abs(v) > .15) force(g, [X, y0], [X, y0 - v * L], c, small ? 9 : 17); else pen.dot(g, X, y0, small ? 4 : 7, c); pen.text(g, nm, X, b.y + (small ? 14 : 26), small ? 16 : 24, {halo: 0, c: tc, w: 700}); pen.text(g, `${num(v, 1)} N`, X, b.y + b.h - (small ? 34 : 58), small ? 14 : 20, {halo: 0, c: tc, w: 700}); });
      const ok = abs(ma + 3) < .06; pen.text(g, ok ? '똑같아요' : '아직 달라요', b.x + b.w / 2, b.y + b.h - (small ? 13 : 23), px, {halo: 0, c: ok ? ACT : C.soft, w: 600}); if (ok) pen.line(g, [[b.x + b.w * .3 - 14, y0 + 3 * L], [b.x + b.w * .7 + 14, y0 + 3 * L]], ACT, small ? 1.6 : 2.4, [5, 4]);
    },
  };
  Flow.add('X15-01', {parts: [pick, bits]});
})();
