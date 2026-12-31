/* X12-01 물리 진자: ① 1 m 막대를 못에 걸어 흔들기 ② 매단 방망이를 공으로 맞히기. 계산은 X12-01-model.js (g = 9.8 m/s²)
   막대는 실제 시간대로 흔들린다. 방망이가 맞는 장면은 약 27배 느린 화면이다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X12_01;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt} = Math, RAD = PI / 180;
  const ARM = '#2b7f86', OWN = C.orange, OWNT = C.orangeT, TQ = C.red, INR = '#7b5a2e', LEN = C.green, PER = C.plum, GREY = '#76838f', MASS = '#46596a';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash([]); g.stroke(); };
  /* 무게중심 표시 */
  const heart = (g, x, y, r) => {
    pen.dot(g, x, y, r + 1.5, '#fff'); pen.dot(g, x, y, r, '#fff');
    for (const a of [0, PI]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + PI / 2); g.closePath(); g.fillStyle = C.ink; g.fill(); }
    ring(g, x, y, r, C.ink, max(1.2, r * .2));
  };

  /* ── 벽: 구멍 뚫린 판. 한 번 그려 두고 쓴다 ── */
  const kept = {};
  const wall = (g, w, h, m) => {
    const q = min(2, window.devicePixelRatio || 1), k = [w, h, m.A.x0, q].join();
    if (kept.k !== k) {
      const c = document.createElement('canvas'), o = c.getContext('2d'), x0 = m.A.x0;
      c.width = round(w * q); c.height = round(h * q); o.setTransform(q, 0, 0, q, 0, 0);
      pen.fade(o, 0, 0, w, h, '#e6ecf0', '#f3f6f7');
      const p = m.small ? 15 : 27;
      for (let y = p * .6; y < h; y += p) for (let x = max(p * .5, x0 - 40); x < w; x += p) { pen.dot(o, x, y + .8, m.small ? 1.5 : 2.5, '#fff'); pen.dot(o, x, y, m.small ? 1.5 : 2.5, '#cbd6dd'); }
      if (x0) { const s = o.createLinearGradient(x0 - 60, 0, x0 + 40, 0); s.addColorStop(0, 'rgba(250,251,251,1)'); s.addColorStop(1, 'rgba(250,251,251,0)'); o.fillStyle = '#fafbfb'; o.fillRect(0, 0, x0 - 59, h); o.fillStyle = s; o.fillRect(x0 - 60, 0, 100, h); }
      kept.k = k; kept.c = c;
    }
    g.drawImage(kept.c, 0, 0, w, h);
  };
  const nail = (g, x, y, r) => { pen.dot(g, x + r * .25, y + r * .4, r, 'rgba(30,45,60,.25)'); pen.ball(g, x, y, r, '#7c8995'); };
  /* 못에 걸린 1 m 막대. th 는 아래쪽이 오른쪽으로 돈 각, d 는 못에서 무게중심까지(m) */
  const stick = (g, x, y, z, th, d, o = {}) => {
    const hw = max(5, .021 * z), a = -(.5 - d) * z, b = (.5 + d) * z;
    g.save();
    if (o.a) g.globalAlpha = o.a;
    g.translate(x, y); g.rotate(-th);
    g.save(); g.shadowColor = 'rgba(40,40,40,.22)'; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
    pen.box(g, -hw, a - hw * .5, hw * 2, b - a + hw, 3, '#e6b862'); g.restore();
    pen.box(g, -hw, a - hw * .5, hw * .7, b - a + hw, 2, '#f4d594'); pen.box(g, hw * .72, a - hw * .5, hw * .28, b - a + hw, 1, '#c08f3f');
    for (let i = 1; i < 20; i++) { const Y = a + i * z / 20; pen.line(g, [[hw * (i % 2 ? .45 : 0), Y], [hw * .95, Y]], '#8a6124', i % 2 ? .9 : 1.5); }
    if (o.tip) { const e = o.tip > 0 ? a - hw * .5 : b + hw * .5 - .055 * z; pen.box(g, -hw, e, hw * 2, .055 * z, 3, '#d2543f'); }
    if (o.hole != null) pen.dot(g, 0, o.hole * z, hw * .42, '#5b4320');
    if (o.mark) pen.span(g, hw + (z > 200 ? 9 : 5), 0, hw + (z > 200 ? 9 : 5), o.mark * z, LEN, z > 200 ? 2.8 : 1.8, z > 200 ? 5 : 3);
    pen.dot(g, 0, 0, hw * .5, '#5b4320');
    heart(g, 0, d * z, hw * .82);
    g.restore();
    nail(g, x, y, max(3.6, hw * .62));
    return [x + sin(th) * d * z, y + cos(th) * d * z];
  };
  /* 실에 맨 공. o.d 가 있으면 실을 두 색으로 나눈다 */
  const bob = (g, x, y, z, th, l, o = {}) => {
    const P = r => [x + sin(th) * r * z, y + cos(th) * r * z], r = max(6, .034 * z), w = m => m;
    if (o.d) { pen.line(g, [[x, y], P(o.d)], ARM, o.w || 4); pen.line(g, [P(o.d), P(l)], OWN, o.w || 4); pen.dot(g, ...P(o.d), (o.w || 4) * .72, '#fff'); pen.dot(g, ...P(o.d), (o.w || 4) * .34, C.ink); }
    else pen.line(g, [[x, y], P(l)], '#5f6d79', o.w || 2);
    nail(g, x, y, max(3.6, .013 * z));
    const p = P(l); pen.ball(g, p[0], p[1], r, o.c || '#4d86c6'); return p;
  };
  /* 못 둘레의 굽은 화살표: 각 a0 에서 a1 까지(라디안, 오른쪽이 0, 시계 방향이 +) */
  const bend = (g, x, y, r, a0, a1, c, w) => {
    if (abs(a1 - a0) * r < w * 2.6) return;
    const n = 18, P = q => [x + cos(q) * r, y + sin(q) * r], L = Array.from({length: n}, (_, i) => P(mix(a0, a1, i / (n - 1) * .86)));
    pen.line(g, L, c, w); const e = P(a1), f = P(mix(a0, a1, .72)); pen.arrow(g, f[0], f[1], e[0], e[1], c, w);
  };

  /* ══ 1. 걸 자리 ══ */
  const per = s => M.period(s.d / 100), len = s => M.equal(s.d / 100) * 100, In = s => M.inertia(s.M, s.d / 100), Nb = s => M.turnBack(s.M, s.d / 100);
  const A0 = 13 * RAD;
  const geo = m => {
    const {w, h, A, small} = m, top = A.y0 + (small ? 20 : 40), bot = h - (small ? 25 : 52), z = (bot - top) / 1.03;
    return {top, bot, z, yc: (top + bot) / 2, x0: A.x0 + (small ? 4 : 14), x1: w - (small ? 4 : 24), W: w - A.x0 - (small ? 8 : 38), px: small ? 13 : 16};
  };
  const curD = m => {
    if (m.ui.two && !m.mem.own && !still) return key(m.t, [[0, 50], [.7, 50], [2.6, 29], [5.9, 29], [7.3, 11], [7.9, 11], [9, 50]]) / 100;
    return m.s.d / 100;
  };
  /* 두 몫을 쌓은 그림: 가로 d, 세로 같은 박자의 실 길이 */
  const stack = (g, m, x, y, w, h, d) => {
    const {small, fs} = m, px = small ? 13 : 15, l = small ? 28 : 50, X = v => x + l + (w - l - (small ? 10 : 26)) * v / .5, bt = y + h - (small ? 35 : 50), tp = y + (small ? 24 : 42), Y = v => bt - (bt - tp) * v / 1.05, f = v => M.equal(v), lo = .0867;
    card(g, x, y, w, h);
    pen.text(g, small ? '실의 길이 (cm)' : '같은 박자의 실 길이 (cm)', x + (small ? 7 : 14), y + (small ? 12 : 21), px, {al: 'left', halo: 0, c: LEN, w: 600});
    pen.text(g, small ? '못까지 d (cm)' : '못에서 무게중심까지 d (cm)', x + w - (small ? 7 : 16), y + h - (small ? 8 : 14), px, {al: 'right', halo: 0, c: ARM, w: 600});
    for (const v of [.5, 1]) { pen.line(g, [[X(0), Y(v)], [X(.5), Y(v)]], '#e8edf1', 1.2); pen.text(g, num(v * 100), X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [.29, .5]) pen.text(g, num(v * 100), X(v), bt + (small ? 10 : 15), px, {halo: 0, c: C.soft});
    const R = Array.from({length: 50}, (_, i) => lo + (.5 - lo) * i / 49);
    pen.area(g, [[X(0), Y(0)], [X(.5), Y(.5)], [X(.5), Y(0)]], 'rgba(43,127,134,.24)');
    pen.area(g, [...R.map(v => [X(v), Y(f(v))]), ...R.slice().reverse().map(v => [X(v), Y(v)])], 'rgba(224,112,28,.24)');
    pen.line(g, R.map(v => [X(v), Y(f(v))]), LEN, small ? 2.6 : 4); pen.line(g, [[X(0), Y(0)], [X(.5), Y(.5)]], ARM, small ? 1.6 : 2.4);
    pen.line(g, [[X(0), tp - 6], [X(0), Y(0)], [X(.51), Y(0)]], '#8b97a2', 1.8);
    const u = small ? 5 : 9, e = max(lo, d);
    pen.line(g, [[X(e), Y(0)], [X(e), Y(e)]], ARM, u); pen.line(g, [[X(e), Y(e)], [X(e), Y(f(e))]], OWN, u);
    pen.dot(g, X(e), Y(f(e)), small ? 5 : 8, '#fff'); pen.dot(g, X(e), Y(f(e)), small ? 3.6 : 6, LEN);
    pen.chip(g, `${num(f(e) * 100)} cm`, clamp(X(e), X(0) + (small ? 34 : 50), x + w - (small ? 30 : 48)), Y(f(e)) - (small ? 15 : 24), fs, {c: LEN});
  };
  /* 주기 곡선 */
  const curve = (g, m, x, y, w, h) => {
    const {small, fs, s, b} = m, px = small ? 13 : 15, l = small ? 24 : 44, X = v => x + l + (w - l - (small ? 10 : 26)) * v / 50, bt = y + h - (small ? 35 : 50), tp = y + (small ? 26 : 44), Y = v => bt - (bt - tp) * min(v, 3.8) / 3.8;
    card(g, x, y, w, h);
    pen.text(g, '주기 (초)', x + (small ? 7 : 14), y + (small ? 12 : 21), px, {al: 'left', halo: 0, c: PER, w: 600});
    pen.text(g, small ? '못까지 d (cm)' : '못에서 무게중심까지 d (cm)', x + w - (small ? 7 : 16), y + h - (small ? 8 : 14), px, {al: 'right', halo: 0, c: ARM, w: 600});
    for (const v of [1, 2, 3]) { pen.line(g, [[X(0), Y(v)], [X(50), Y(v)]], '#e8edf1', 1.2); pen.text(g, v, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [29, 50]) pen.text(g, v, X(v), bt + (small ? 10 : 15), px, {halo: 0, c: C.soft});
    pen.line(g, Array.from({length: 40}, (_, i) => [X(50 * (i / 39) ** 2), Y(M.thread(.5 * (i / 39) ** 2))]), 'rgba(110,125,140,.75)', small ? 1.6 : 2.2, [6, 5]);
    { const q = pen.text(g, '실에 맨 공', X(50), y + (small ? 12 : 21), px, {al: 'right', halo: 0, c: GREY}); pen.line(g, [[X(50) - q - (small ? 26 : 40), y + (small ? 12 : 21)], [X(50) - q - 6, y + (small ? 12 : 21)]], GREY, small ? 1.6 : 2.2, [6, 5]); }
    pen.line(g, Array.from({length: 70}, (_, i) => { const v = 2.35 + 47.65 * (i / 69) ** 2; return [X(v), Y(M.period(v / 100))]; }), PER, small ? 2.8 : 4.4);
    pen.line(g, [[X(0), tp - 6], [X(0), Y(0)], [X(51), Y(0)]], '#8b97a2', 1.8);
    const T = per(s), q = [X(s.d), Y(T)];
    if (b.d !== s.d) { pen.dot(g, X(b.d), Y(per(b)), small ? 4 : 6, '#aab4bd'); }
    pen.line(g, [[q[0], Y(0)], q], PER, 1.4, [4, 4]); pen.dot(g, ...q, small ? 6 : 9, '#fff'); pen.dot(g, ...q, small ? 4.4 : 6.6, PER);
    pen.chip(g, `${num(T, 2)}초`, clamp(q[0], X(0) + (small ? 32 : 46), x + w - (small ? 32 : 48)), q[1] - (small ? 16 : 26), fs, {c: PER});
  };
  const watch = (g, x, y, r, t, small) => {
    pen.box(g, x - r * .13, y - r * 1.24, r * .26, r * .3, 3, '#55626e'); pen.dot(g, x + 1, y + 3, r, 'rgba(40,50,60,.18)'); pen.dot(g, x, y, r, '#4a5763'); pen.dot(g, x, y, r * .87, '#fff');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; pen.line(g, [[x + cos(a) * r * .78, y + sin(a) * r * .78], [x + cos(a) * r * .68, y + sin(a) * r * .68]], '#7b8894', i % 3 ? 1.2 : 2.2); }
    const a = t / 6 * 2 * PI - PI / 2; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .62, -PI / 2, a); g.closePath(); g.fillStyle = 'rgba(160,58,148,.16)'; g.fill();
    pen.line(g, [[x, y], [x + cos(a) * r * .7, y + sin(a) * r * .7]], PER, small ? 2.2 : 3.6); pen.dot(g, x, y, r * .07, PER);
  };
  const lap = (t, T) => floor(t / T + 1e-6);

  const peg = {
    k: '걸 자리', nick: '막대를 걸 자리', s: {d: 50, M: 1.2}, b: {d: 50, M: 1.2}, act: 'd', cols: '1.05fr 1.05fr 1.15fr 1fr',
    n: {
      d: {i: 1, at: [0, 0], n: '못에서 무게중심까지', u: 'cm', min: 2, max: 50, step: 1, x0: 0, c: ARM},
      M: {i: 1, at: [0, 1], n: '막대의 질량', u: 'kg', d: 1, min: .6, max: 2.4, step: .6, x0: 0, c: MASS},
      N: {at: [1, 0], n: '되돌리는 돌림힘 Mgd', u: 'N·m', d: 2, c: TQ, f: Nb, lo: () => 0, e: s => `${tint(MASS, num(s.M, 1))} × 9.8 × ${tint(ARM, num(s.d / 100, 2))}`},
      I: {at: [1, 1], n: '회전 관성', u: 'kg·m²', d: 3, fmt: v => trim(v, 3), c: INR, f: In, lo: () => 0, e: s => `${tint(OWNT, trim(s.M / 12, 2))} + ${tint(MASS, num(s.M, 1))} × ${tint(ARM, num(s.d / 100, 2))}²`},
      l: {at: [2, .5], n: '같은 박자의 실 길이', u: 'cm', d: 1, c: LEN, f: len, lo: () => 0, hi: () => 130, e: s => `9.8 × ${tint(INR, trim(In(s), 3))} ÷ ${tint(TQ, num(Nb(s), 2))}`},
      T: {at: [3, .5], n: '주기', u: '초', d: 2, c: PER, f: per, lo: () => 0, hi: () => 3.6, e: s => `2π × √(${tint(LEN, num(len(s) / 100, 3))} ÷ 9.8)`},
    },
    l: [['d', 'N', '팔이 길면 세요'], ['M', 'N'], ['d', 'I'], ['M', 'I', '무거우면 굼떠요'], ['N', 'l'], ['I', 'l'], ['l', 'T', '길면 느려요']],
    steps: [
      {
        k: '예상', h: '못을 가운데로 옮길수록<br>막대는 더 빨리 흔들릴까요?', p: '길이 1 m인 고른 막대를 끝에 걸면 한 번 오가는 데 1.64초 걸려요. 못을 조금씩 가운데로 옮겨 걸면 주기는 어떻게 될까요?',
        s: {d: 50, M: 1.2}, show: [], fix: 1, ui: {solo: 1}, ask: ['점점 짧아진다', '점점 길어진다', '짧아지다가 다시 길어진다'],
        a: {h: '29 cm에서 가장 빠르고<br>가운데에 가까우면 느려요', show: ['T'], ui: {four: 1}, p: ['실에 맨 공이라면 맞아요. 그런데 막대는 못이 가운데에 가까워지면 오히려 하염없이 느려져요.', '가운데 가까이에서는 맞아요. 그런데 처음에는 오히려 빨라져요.', '맞아요. 짧아지게 하는 까닭과 길어지게 하는 까닭이 따로 있어요. 하나씩 볼까요?']},
        go: '왜 다시 느려질까요?',
      },
      {
        k: '되돌림', h: '가운데에 가깝게 걸수록<br>되돌리는 돌림힘이 작아요', p: '셋을 똑같이 20° 기울였다가 놓았어요. 못에서 무게중심까지의 거리 d가 팔이 되어 돌림힘은 <b>Mgd sin θ</b>예요. 가운데에 걸면 팔이 0이라 기운 채로 가만히 있어요.',
        s: {d: 25, M: 1.2}, show: ['N'], lit: ['d', 'N'], fix: 1, ui: {pull: 1},
      },
      {
        k: '제 몫', h: '막대는 제 몸도 돌려야 해서<br>실에 맨 공보다 느려요', p: '둘 다 무게중심까지 30 cm이고 돌림힘도 같아요. 공은 옮겨지기만 하는데 막대는 방향까지 함께 돌아요. 그래서 회전 관성에 Md² 말고도 제 몫 <b>Mk²</b>이 더 붙어요. 1 m 막대의 k는 29 cm예요.',
        s: {d: 30, M: 1.2}, show: ['N', 'I'], lit: ['d', 'M', 'I'], fix: 1, ui: {own: 1},
      },
      {
        k: '두 몫', h: '두 몫이 같아지는 자리에서<br>가장 빨리 흔들려요', p: '막대와 발맞춰 흔들리는 실의 길이는 청록 몫 d와 주황 몫 k²/d를 더한 값이에요. 못이 멀면 청록 몫이, 가까우면 주황 몫이 커져요. 둘이 같은 <b>d = k</b>, 29 cm에서 실이 가장 짧아요.',
        s: {d: 29, M: 1.2}, show: ['N', 'I', 'l'], lit: ['d', 'l'], fix: 1, ui: {two: 1},
      },
      {
        k: '짝 자리', h: '뒤집어 걸어도<br>박자가 같은 자리가 있어요', p: '끝에 건 막대와, 뒤집어서 무게중심 너머 17 cm 자리에 건 막대가 발을 맞춰요. 두 구멍 사이의 거리 67 cm는 함께 흔들리는 실의 길이와도 같아요. 이렇게 쓰는 막대를 <b>케이터 진자</b>라고 해요.',
        s: {d: 50, M: 1.2}, show: ['N', 'I', 'l', 'T'], lit: ['d', 'l', 'T'], fix: 1, ui: {trio: 1},
      },
      {
        k: '합치기', h: '막대와 초시계로<br>중력 가속도를 재요', p: '회전 관성 0.4를 5.88로 나누면 주기 1.64초가 나와요. 거꾸로 두 구멍의 거리와 주기를 재면 g를 알 수 있어요. 질량은 돌림힘과 회전 관성에 똑같이 들어가니 몰라도 돼요.',
        s: {d: 50, M: 1.2}, fix: 1, ui: {watch: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.d === b.d && s.M !== b.M ? '질량을 바꿔도<br>주기는 그대로예요' : `${num(s.d)} cm 자리에 걸면<br>${num(per(s), 2)}초에 한 번 오가요`), p: '막대의 못을 위아래로 끌어 보세요. 멀리 걸면 점선, 곧 실에 맨 공에 가까워져요. 작게 흔들 때의 식이에요. <b>T = 2π√(I / Mgd)</b>',
        s: {d: 40, M: 1.2}, b: {d: 50, M: 1.2}, ui: {free: 1, kn: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '못에 건 굴렁쇠와<br>발맞추는 실의 길이는?', p: '반지름 R인 얇은 굴렁쇠를 못에 걸고 살짝 흔들어요. 질량은 모두 테두리에 있어요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {hoop: 1}, after: {hoop: 2}, then: m => { m.t = 0; }, ask: ['반지름 R', 'R의 1.5배', '지름 2R'], ok: 2,
            yes: '맞았어요. 지름 2R이에요', yp: '못 둘레의 회전 관성은 MR² + MR² = 2MR²이에요. Md = MR로 나누면 2R, 굴렁쇠의 맨 아래에 딱 닿는 길이예요.',
            why: ['질량이 모두 가운데에 모여 있다고 본 값이에요. 굴렁쇠는 제 몸도 돌려야 해요.', '속이 고르게 찬 원판을 걸었을 때의 값이에요. 얇은 테두리는 질량이 더 멀리 있어요.', ''],
          },
          {
            h: '왼쪽 막대와 발맞추는<br>다른 자리에 거세요', p: '왼쪽 막대는 무게중심에서 40 cm인 자리에 걸려 있어요. 오른쪽 막대는 40 cm가 아닌 자리에 걸어 똑같은 박자로 흔들리게 하세요. 막대의 k²은 0.0833 m²이에요.',
            s: {d: 32, M: 1.2}, b: {d: 40, M: 1.2}, show: [], fix: ['M'], ui: {match: 1, kn: 1}, btn: '함께 놓기', throw: m => { m.ui.match = 2; return 5; }, after: {match: 2, kn: 0},
            ok: m => abs(m.s.d - 20.8) < 1.4, then: m => m.to({d: 21}), yes: '맞았어요. 21 cm예요', yp: '두 거리를 곱해 k²이 되는 두 자리는 박자가 같아요. 0.0833 ÷ 0.4 = 0.208 m예요. 둘을 더한 61 cm가 함께 흔들리는 실의 길이예요.',
            no: m => { m.ui.match = 1; const {d} = m.s; return d > 37 ? '왼쪽과 같은 자리예요. 무게중심에 더 가까운 다른 자리를 찾아보세요.' : `오른쪽은 ${num(per(m.s), 2)}초, 왼쪽은 1.57초예요. ${d > 21 ? '오른쪽이 조금 빨라요.' : '오른쪽이 조금 느려요.'}`; },
          },
          {
            h: '옆으로 눕혔다가 놓으면<br>주기는 어떻게 될까요?', p: '둘 다 끝에 건 막대예요. 하나는 10°만 기울이고 하나는 90°까지 들었어요. 함께 놓으면 어떻게 될까요?',
            s: {d: 50, M: 1.2}, show: [], lit: [], keep: 1, fix: 1, ui: {big: 1}, after: {big: 2}, then: m => { m.t = 0; }, ask: ['눕힌 쪽이 짧다', '둘이 같다', '눕힌 쪽이 길다'], ok: 2,
            yes: '맞았어요. 약 1.18배 길어요', yp: '돌림힘은 θ가 아니라 sin θ에 비례해요. 크게 기울면 θ에 비례할 때보다 덜 세서 늦게 돌아와요. 20°까지는 어긋남이 1%도 안 돼요.',
            why: ['높은 곳에서 출발해 빨라지기는 해요. 그런데 가야 할 길도 9배나 길어요.', '폭과 상관없다는 것은 작게 흔들 때의 어림이에요. 90°도 작은 각일까요?', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem = {ph: 0, own: 0}; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e / M.period(max(.02, curD(m))); },
    knobs(m) {
      if (!m.ui.kn) return [];
      const G = geo(m);
      return [{id: 'd', x: spot(m, G), y: G.yc - m.s.d / 100 * G.z, r: 38}];
    },
    pull(m, id, x, y) { const G = geo(m); m.set({d: clamp(round((G.yc - y) / G.z * 100), 2, 50)}, 'd'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo(m), {z, yc, x0, W, top, bot, px} = G, t = still ? 0 : m.t, Y = d => yc - d * z, lb = bot + (small ? 13 : 28);
      wall(g, w, h, m);
      if (ui.hoop) return hoop(g, m, G, t);
      if (ui.big) return big(g, m, G, t);
      if (ui.solo) {
        const x = x0 + W * .5, th = M.swing(per(s), A0, t);
        stick(g, x, Y(.5), z, th, .5);
        const X = x + (small ? 88 : 150);
        for (const d of [.4, .3, .2, .1]) pen.line(g, [[X - (small ? 5 : 8), Y(d)], [X + (small ? 5 : 8), Y(d)]], '#9aa7b2', small ? 2 : 3);
        pen.arrow(g, X, Y(.5), X, Y(.04), ARM, small ? 3.4 : 6); pen.dot(g, X, Y(.5), small ? 4 : 7, '#7c8995');
        pen.text(g, small ? '못을 이쪽으로' : '못을 가운데로 옮기면?', X + (small ? 10 : 18), Y(.26), px, {al: 'left', c: ARM, w: 600});
        return;
      }
      if (ui.four) {
        [[.5, 0], [.29, 1], [.1, 0], [.03, 0]].forEach(([d, hot], i) => {
          const x = x0 + W * (i + .5) / 4, T = M.period(d);
          stick(g, x, Y(d), z, M.swing(T, A0 * .9, t), d);
          pen.text(g, `${num(d * 100)} cm`, x, A.y0 + (small ? 6 : 16), px, {c: ARM, w: 600});
          pen.chip(g, `${num(T, 2)}초`, x, lb, small ? 13 : 17, {c: hot ? '#fff' : PER, bg: hot ? PER : '#fff'});
        });
        return;
      }
      if (ui.pull) {
        const u = 7.4, q = t % u, a = 20 * RAD, back = ease((q - 6.5) / .8);
        [.5, .25, 0].forEach((d, i) => {
          const x = x0 + W * (small ? [.17, .5, .83] : [.18, .5, .82])[i], y = Y(d), th = d ? mix(M.swing(M.period(d), a, max(0, q - 1.4)), a, back) : a, k = stick(g, x, y, z, th, d), tau = d * sin(th);
          pen.arrow(g, k[0], k[1], k[0], k[1] + z * .2, '#39434d', small ? 3.4 : 5.5);
          if (d) {
            pen.line(g, [[x, y], [x, k[1]]], '#8b97a2', 1.5, [5, 4]);
            if (abs(k[0] - x) > 5) pen.line(g, [[x, k[1]], k], ARM, small ? 3.4 : 5.5);
            bend(g, x, y, z * .17, PI / 2 - th - .1 * Math.sign(th), PI / 2 - th + 6.2 * tau, TQ, small ? 3.2 : 5.5);
          }
          pen.text(g, d ? `d = ${num(d * 100)} cm` : '가운데', x, A.y0 + (small ? 6 : 16), px, {c: ARM, w: 600});
          pen.chip(g, d ? `${small ? '' : '놓을 때 '}${num(1.2 * M.G * d * sin(a), 1)} N·m` : small ? '0 N·m' : '돌림힘이 없어요', x, lb, small ? 13 : 16, {c: TQ, W: w});
        });
        return;
      }
      if (ui.own) {
        const d = .3, a = 16 * RAD, u = 7.2, q = min(t % u, 6.4), T1 = M.thread(d), T2 = M.period(d), back = ease((t % u - 6.4) / .7), xa = x0 + W * (small ? .15 : .17), xb = x0 + W * (small ? .4 : .42), cx = x0 + W * (small ? .57 : .62), cw = x0 + W - cx;
        const p = bob(g, xa, Y(d), z, mix(M.swing(T1, a, q), a, back), d, {w: small ? 1.8 : 2.6}), k = mix(M.swing(T2, a, q), a, back), c = stick(g, xb, Y(d), z, k, d);
        bend(g, c[0], c[1], z * .12, -.5 - k, -.5 - k - (M.swing(T2, a, q + .02) > M.swing(T2, a, q) ? 1.6 : -1.6), OWN, small ? 2.8 : 4.6);
        pen.text(g, small ? '공' : '실에 맨 공', xa, A.y0 + (small ? 6 : 16), px, {w: 600}); pen.text(g, '막대', xb, A.y0 + (small ? 6 : 16), px, {w: 600});
        const go = t % u < 6.4;
        pen.chip(g, `${lap(q, T1)}번`, xa, lb, small ? 13 : 17, {c: go ? PER : GREY}); pen.chip(g, `${lap(q, T2)}번`, xb, lb, small ? 13 : 17, {c: go ? PER : GREY});
        pen.line(g, [[xa, Y(0)], [xb, Y(0)]], 'rgba(43,127,134,.6)', 1.5, [5, 5]); pen.dot(g, p[0], p[1], 0, C.ink);
        /* 회전 관성 두 몫 */
        const y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 8 : 26), base = y1 - (small ? 24 : 44), kk = (base - y0 - (small ? 42 : 86)) / .208, bw = small ? 36 : 92, X1 = cx + cw * .27, X2 = cx + cw * .73;
        card(g, cx, y0, cw, y1 - y0); pen.text(g, small ? '회전 관성' : '회전 관성 (kg·m²)', cx + cw / 2, y0 + (small ? 12 : 22), px, {halo: 0, c: INR, w: 600});
        pen.line(g, [[cx + 10, base], [cx + cw - 10, base]], '#8b97a2', 1.8);
        for (const X of [X1, X2]) { pen.box(g, X - bw / 2, base - .108 * kk, bw, .108 * kk, 3, ARM); pen.text(g, small ? 'Md²' : 'Md² 0.108', X, base - .054 * kk, small ? 13 : 15, {halo: 0, c: '#fff', w: 600}); }
        pen.box(g, X2 - bw / 2, base - .208 * kk, bw, .1 * kk - 2, 3, OWN); pen.text(g, small ? 'Mk²' : 'Mk² 0.1', X2, base - .158 * kk, small ? 13 : 15, {halo: 0, c: '#fff', w: 600});
        pen.text(g, '0.108', X1, base - .108 * kk - (small ? 10 : 16), fs, {halo: 0, c: INR, w: 600}); pen.text(g, '0.208', X2, base - .208 * kk - (small ? 10 : 16), fs, {halo: 0, c: INR, w: 600});
        pen.text(g, '공', X1, base + (small ? 12 : 20), px, {halo: 0}); pen.text(g, '막대', X2, base + (small ? 12 : 20), px, {halo: 0});
        return;
      }
      if (ui.two) {
        const d = curD(m), l = M.equal(d), th = M.shape(A0)(m.mem.ph || 0), xa = x0 + W * (small ? .13 : .14), xb = x0 + W * (small ? .37 : .39), cx = x0 + W * (small ? .52 : .53), Z = min(z, (h - (small ? 14 : 30) - A.y0 - (small ? 10 : 22)) / 1.1), y = A.y0 + (small ? 10 : 22) + max(.5 - d, 0) * Z * 0 + (Y(d) - top);
        const yy = Y(d) - (small ? 8 : 14);
        stick(g, xa, yy, z, th, d); bob(g, xb, yy, z, th, min(l, (h - 14 - yy) / z), {d, w: small ? 3.6 : 6});
        pen.line(g, [[xa, yy], [xb, yy]], 'rgba(90,105,120,.45)', 1.4, [5, 5]);
        stack(g, m, cx, A.y0 + (small ? 0 : 8), x0 + W - cx, h - A.y0 - (small ? 8 : 34), d);
        return;
      }
      if (ui.trio) {
        const T = per(s), th = M.swing(T, A0 * .92, t), e = M.twin(.5), yt = Y(.5), xs = small ? [.14, .43, .72] : [.17, .47, .77];
        const X = xs.map(k => x0 + W * k), l = .5 + e;
        stick(g, X[0], yt, z, th, .5, {tip: 1, hole: l, mark: l}); 
        /* 뒤집은 막대: 못 위로 (0.5 − e) 가 올라온다 */
        const y2 = Y(e) ; stick(g, X[1], y2, z, th, e, {tip: -1, hole: l, mark: l});
        bob(g, X[2], yt, z, th, l, {w: small ? 1.8 : 2.8});
        const sx = X[2] + (small ? 70 : 104);
        pen.span(g, sx, yt, sx, yt + l * z, LEN, small ? 2.2 : 3.4, small ? 4 : 7); pen.chip(g, '67 cm', sx, yt + l * z * .5, fs, {c: LEN, W: w});
        ['끝에 걸기', small ? '뒤집기' : '뒤집어 걸기', small ? '실' : '실에 맨 공'].forEach((n, i) => pen.text(g, n, X[i], A.y0 + (small ? 6 : 16), px, {w: 600}));
        X.forEach(x => pen.chip(g, `${num(T, 2)}초`, x, lb, small ? 13 : 17, {c: PER}));
        return;
      }
      if (ui.watch) {
        const T = per(s), u = T * 3 + 2.2, q = still ? T * 3 : t % u, run = min(q, T * 3), th = q <= T * 3 ? M.swing(T, A0, run) : A0, x = x0 + W * (small ? .2 : .2), cx = x0 + W * (small ? .43 : .44), cw = x0 + W - cx, y0 = A.y0 + (small ? 0 : 8), H = h - y0 - (small ? 8 : 34), r = small ? 32 : min(66, H * .17);
        stick(g, x, Y(.5), z, th, .5, {hole: 2 / 3}); pen.chip(g, `${lap(run, T)}번 오갔어요`, x, lb, small ? 13 : 16, {c: PER, W: w});
        card(g, cx, y0, cw, H);
        const wx = cx + (small ? r + 10 : r + 26), wy = y0 + r * 1.3 + (small ? 6 : 20); watch(g, wx, wy, r, run, small);
        pen.text(g, `${num(run, 2)}초`, wx + r + (small ? 8 : 26), wy - (small ? 11 : 16), small ? 17 : 30, {al: 'left', halo: 0, c: PER, w: 600});
        pen.text(g, q >= T * 3 ? (small ? '÷ 3 = 1.64초' : '3번이니 한 번에 1.64초') : (small ? '재는 중' : '3번 오가는 시간을 재요'), wx + r + (small ? 8 : 26), wy + (small ? 11 : 18), small ? 13 : 16, {al: 'left', halo: 0, c: C.soft});
        const R = [['두 구멍의 거리', '0.667 m', LEN], ['주기', '1.64초', PER], [small ? 'g = 4π²ℓ/T²' : '중력 가속도 4π²ℓ ÷ T²', small ? '9.8' : '9.8 m/s²', C.ink]], ys = wy + r + (small ? 10 : 24), rh = (y0 + H - ys - (small ? 4 : 10)) / 3;
        R.forEach(([n, v, c], i) => { const Y1 = ys + rh * (i + .5); pen.line(g, [[cx + (small ? 8 : 18), ys + rh * i], [cx + cw - (small ? 8 : 18), ys + rh * i]], '#e6ebef', 1.2); const on = i < 1 || q >= T * 3; pen.text(g, n, cx + (small ? 9 : 22), Y1, small ? 13 : 16, {al: 'left', halo: 0, c: C.soft}); pen.text(g, on ? v : '?', cx + cw - (small ? 9 : 22), Y1, small ? 13.5 : 19, {al: 'right', halo: 0, c, w: 600}); });
        return;
      }
      if (ui.match) {
        const x1 = x0 + W * (small ? .27 : .3), x2 = spot(m, G), go = ui.match === 2, th = (d, me) => (go || me ? M.swing(M.period(d), A0, t) : A0);
        stick(g, x1, Y(.4), z, th(.4, 1), .4); stick(g, x2, Y(s.d / 100), z, th(s.d / 100), s.d / 100);
        pen.text(g, '40 cm', x1, A.y0 + (small ? 6 : 16), px, {c: ARM, w: 600}); pen.text(g, `${num(s.d)} cm`, x2, A.y0 + (small ? 6 : 16), px, {c: ARM, w: 600});
        if (go) for (const [x, d] of [[x1, .4], [x2, s.d / 100]]) pen.chip(g, `${lap(t, M.period(d))}번`, x, lb, small ? 13 : 17, {c: PER});
      } else {
        const x = spot(m, G), th = M.shape(A0)(m.mem.ph || 0), cx = x0 + W * (small ? .43 : .44);
        stick(g, x, Y(s.d / 100), z, th, s.d / 100);
        curve(g, m, cx, A.y0 + (small ? 0 : 8), x0 + W - cx, h - A.y0 - (small ? 8 : 34));
        pen.chip(g, `${num(s.d)} cm`, x, lb, small ? 13 : 16, {c: ARM, W: w});
      }
      for (const k of peg.knobs(m)) pen.knob(g, k.x, k.y, ARM, 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  const spot = (m, G) => G.x0 + G.W * (m.ui.match ? (m.small ? .72 : .68) : m.small ? .2 : .2);
  /* 굴렁쇠와 실 */
  const hoop = (g, m, G, t) => {
    const {small, h, A, ui, fs, w} = m, R = (h - A.y0 - (small ? 46 : 92)) / 2, y = A.y0 + (small ? 24 : 40), x = G.x0 + G.W * (ui.hoop === 2 ? .34 : .5), xb = G.x0 + G.W * (small ? .76 : .72), z = R / .3, T = M.thread(.6), th = M.swing(T, 11 * RAD, t), c = [x + sin(th) * R, y + cos(th) * R], f = small ? 8 : 15;
    ring(g, c[0] + 2, c[1] + 4, R, 'rgba(30,45,60,.16)', f); ring(g, c[0], c[1], R, '#8b97a2', f); ring(g, c[0], c[1], R + f * .22, '#c6d0d8', f * .28);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI - th; pen.line(g, [[c[0] + cos(a) * (R - f * .4), c[1] + sin(a) * (R - f * .4)], [c[0] + cos(a) * (R + f * .4), c[1] + sin(a) * (R + f * .4)]], 'rgba(60,75,90,.35)', 1.6); }
    heart(g, c[0], c[1], small ? 5 : 9); pen.line(g, [[c[0] + (small ? 7 : 12) * cos(-th), c[1] - (small ? 7 : 12) * sin(th)], [c[0] + (R - f / 2) * cos(th), c[1] - (R - f / 2) * sin(th)]], C.soft, 1.6, [5, 4]);
    pen.text(g, 'R', c[0] + R * .52 * cos(th), c[1] - R * .52 * sin(th) - (small ? 11 : 16), fs + 2, {c: C.ink, w: 600});
    nail(g, x, y, small ? 5 : 9);
    if (ui.hoop === 2) { bob(g, xb, y, z, th, .6, {w: small ? 2 : 3}); pen.line(g, [[x, y + 2 * R], [xb, y + 2 * R]], 'rgba(31,127,76,.55)', 1.6, [6, 5]); const X = xb + (small ? 44 : 100); pen.span(g, X, y, X, y + 2 * R, LEN, small ? 2.2 : 3.4, small ? 4 : 7); pen.chip(g, '2R', X, y + R, fs + 1, {c: LEN, W: w}); }
  };
  /* 10° 와 90° */
  const big = (g, m, G, t) => {
    const {small, h, A, ui, fs, w, s} = m, go = ui.big === 2, z = min((h - A.y0 - (small ? 51 : 84)) / 1.03, G.W * (small ? .36 : .39)), y = A.y0 + (small ? 25 : 40), xa = G.x0 + G.W * (small ? .15 : .15), xb = G.x0 + G.W * (small ? .62 : .62), T = per(s), S = M.stretch(PI / 2), u = T * S * 4, q = go ? (still ? T : t % (u + 1.2)) : 0, r = min(q, u);
    const a = go ? M.swing(T, 10 * RAD, q) : M.swing(T, 10 * RAD, still ? 0 : t), b = go ? M.swing(T, PI / 2, r) : PI / 2;
    g.beginPath(); g.arc(xb, y, z, 0, PI); g.strokeStyle = 'rgba(120,135,150,.4)'; g.lineWidth = 1.6; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
    stick(g, xa, y, z, a, .5); stick(g, xb, y, z, b, .5);
    const lb = h - (small ? 12 : 30);
    if (go) { pen.chip(g, `${lap(q, T * M.stretch(10 * RAD))}번`, xa, lb, small ? 13 : 17, {c: PER}); pen.chip(g, `${lap(r, T * S)}번`, xb, lb, small ? 13 : 17, {c: PER}); pen.text(g, '1.64초', xa, A.y0 + (small ? 6 : 14), fs, {c: PER, w: 600}); pen.text(g, `${num(T * S, 2)}초`, xb, A.y0 + (small ? 6 : 14), fs, {c: PER, w: 600}); }
    else { pen.chip(g, '10°', xa, lb, fs, {W: w}); pen.chip(g, '90°', xb, lb, fs, {W: w}); }
  };

  /* ══ 2. 타격 중심 ══ */
  const HIT = C.red, GO = C.blue, SPN = C.orange, SPNT = C.orangeT, SUMC = C.plum;
  const om = s => M.omega(s.x / 100, s.d / 100), hv = s => M.hand(s.x / 100, s.d / 100), sw = s => M.sweet(s.d / 100) * 100;
  const SL = .036, T0 = 1.1, T1 = 4.1, T2 = 5.9, T3 = 6.8;   // 다가옴 · 맞은 뒤 · 머묾 · 되감기(초)
  const clock = t => { const u = t % T3; return {u, tau: u < T0 ? 0 : u < T1 ? (u - T0) * SL : u < T2 ? (T1 - T0) * SL : (T1 - T0) * SL * (1 - ease((u - T2) / (T3 - T2))), back: u >= T2, hit: u >= T0}; };
  const geoB = m => { const {h, A, small, w} = m, top = A.y0 + (small ? 2 : 6), bot = h - (small ? 26 : 50), z = (bot - top) / .95; return {top, bot, z, yh: top + .19 * z, x0: A.x0 + (small ? 4 : 14), W: w - A.x0 - (small ? 8 : 38), px: small ? 13 : 16}; };
  const PROF = [[-.1, .028], [-.085, .03], [-.078, .015], [.1, .0135], [.24, .016], [.4, .027], [.52, .036], [.68, .0365], [.725, .029], [.74, .012]];
  /* 방망이. q = {c 무게중심이 간 거리, f 돈 각}. (X, Y) 는 처음 손의 자리 */
  const bat = (g, X, Y, z, d, q, o = {}) => {
    g.save(); if (o.a) g.globalAlpha = o.a;
    g.translate(X + q.c * z, Y + d * z); g.rotate(-q.f);
    const L = PROF.map(([s, r]) => [r * 1.12 * z, (s - d) * z]), P = [...L, ...L.slice().reverse().map(([a, b]) => [-a, b])];
    if (o.sh !== 0) { g.save(); g.shadowColor = 'rgba(40,40,40,.22)'; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3; pen.area(g, P, '#d9a157'); g.restore(); } else pen.area(g, P, '#d9a157');
    pen.line(g, L.slice(4, 9).map(([a, b]) => [-a * .45, b]), 'rgba(255,240,205,.6)', max(2, .014 * z));
    const gp = L.slice(2, 4); pen.area(g, [[gp[0][0], gp[0][1]], [L[3][0], L[3][1]], [-L[3][0], L[3][1]], [-gp[0][0], gp[0][1]]], '#3f4a55');
    for (let i = 1; i < 7; i++) { const y = mix(gp[0][1], L[3][1], i / 7); pen.line(g, [[-.013 * z, y - 2], [.013 * z, y + 2]], 'rgba(255,255,255,.25)', 1.2); }
    if (o.cm !== 0) heart(g, 0, 0, max(4.6, .019 * z));
    g.restore();
    return s => [X + (q.c + (s - d) * sin(q.f)) * z, Y + (d + (s - d) * cos(q.f)) * z];
  };
  const baseball = (g, x, y, r, a = 1) => { if (a <= 0) return; g.save(); g.globalAlpha = a; pen.ball(g, x, y, r, '#f2eee6'); ring(g, x, y, r, '#a39b8c', 1.2); g.beginPath(); g.arc(x - r * 1.15, y, r * .95, -.75, .75); g.strokeStyle = '#d2443a'; g.lineWidth = max(1.2, r * .13); g.stroke(); g.beginPath(); g.arc(x + r * 1.15, y, r * .95, PI - .75, PI + .75); g.stroke(); g.restore(); };
  /* 손잡이를 쥔 손 */
  const hand = (g, x, y, z, f, a = 1) => {
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(-f); const u = z * .042;
    pen.box(g, -u * 1.05, -u * 1.15, u * 2.1, u * 2.3, u * .55, '#f0c39c');
    for (let i = 0; i < 4; i++) pen.box(g, -u * 1.15, -u * 1.1 + i * u * .57, u * 1.75, u * .5, u * .24, '#e3ac80');
    pen.box(g, u * .35, -u * .9, u * .75, u * 1.05, u * .32, '#f6d3b2'); g.restore();
  };
  /* 날아와 맞고 튀는 공까지 한 장면. K 는 clock 의 값 */
  const scene = (g, m, G, X, x, d, K, o = {}) => {
    const {small} = m, {z, yh} = G, q = {c: M.slide * K.tau, f: M.omega(x, d) * K.tau}, r = .037 * z, rb = PROF.reduce((v, [s, k], i) => (i && x >= PROF[i - 1][0] && x <= s ? mix(PROF[i - 1][1], k, (x - PROF[i - 1][0]) / (s - PROF[i - 1][0])) : v), .03) * 1.12 * z, yb = yh + x * z;
    if (o.rest !== 0 && K.tau > .012) bat(g, X, yh, z, d, {c: 0, f: 0}, {a: .16, sh: 0, cm: 0});
    const P = bat(g, X, yh, z, d, q), e = P(-.1);
    { /* 아주 긴 실의 아래쪽. 맨 위 막대에 닿기 전에 흐려진다 */
      const y0 = m.A.y0 - (small ? 8 : 6), c = g.createLinearGradient(0, y0, 0, y0 + (small ? 8 : 16)); c.addColorStop(0, 'rgba(127,139,150,0)'); c.addColorStop(1, 'rgba(127,139,150,1)');
      pen.line(g, [[e[0] - (e[0] - X) * .2 * (e[1] - y0) / z, y0], e], c, small ? 1.2 : 1.8); }
    /* 공: 8 m/s 로 와서 4.4 m/s 로 튄다 */
    const bx = K.u < T0 ? X - rb - r - (T0 - K.u) * 8 * SL * z * .8 : X - rb - r - 4.4 * min(K.u - T0, 2.4) * SL * z, al = K.u < T0 ? min(1, K.u / .35) : K.back ? 0 : 1 - ease((K.u - T0 - 1.1) / 1);
    if (o.ball !== 0) baseball(g, max(bx, X - (o.room || 1e4)), yb, r, al);
    if (K.hit && K.u < T0 + .35) { const k = (K.u - T0) / .35; for (let i = -2; i <= 2; i++) { const a = PI + i * .5; pen.line(g, [[X - rb + cos(a) * r * (1 + k), yb + sin(a) * r * (1.4 + k)], [X - rb + cos(a) * r * (1.6 + k * 1.6), yb + sin(a) * r * (2 + k * 1.6)]], `rgba(217,100,12,${1 - k})`, small ? 1.6 : 2.6); } }
    return {P, q, yb, H: M.hand(x, d)};
  };
  const HS = m => (m.small ? 15 : 27);                          // 1 m/s 의 화소
  const kick = (g, m, x, y, H, o = {}) => {
    const {small, fs, w} = m, k = HS(m), c = abs(H) < .06 ? LEN : SUMC;
    if (abs(H) >= .06) pen.arrow(g, x, y, x + H * k, y, c, small ? 4 : 7);
    pen.chip(g, abs(H) < .06 ? '손은 가만히' : `${num(abs(H), 1)} m/s`, x + (abs(H) < .06 ? 0 : H * k / 2), o.y, o.fs || fs, {c, W: w});
  };

  const club = {
    k: '타격 중심', nick: '방망이의 타격 중심', s: {x: 70, d: 46}, b: {x: 70, d: 46}, act: 'x', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      x: {i: 1, at: [0, 0], n: '손에서 맞은 자리까지', u: 'cm', min: 22, max: 74, step: 1, x0: 20, c: HIT, tag: () => ''},
      d: {i: 1, at: [0, 1], n: '손에서 무게중심까지', u: 'cm', min: 38, max: 54, step: 1, x0: 36, c: ARM, tag: () => ''},
      w: {at: [1, 0], n: '맞은 뒤 도는 빠르기', u: 'rad/s', d: 1, c: SPN, t: SPNT, f: om, lo: () => -14, hi: () => 14, tag: () => '', e: s => `1.8 × (${tint(HIT, num(s.x / 100, 2))} − ${tint(ARM, num(s.d / 100, 2))}) ÷ 0.0497`},
      l: {at: [1, 1], n: '손이 가만히 있는 자리', u: 'cm', c: LEN, f: sw, lo: () => 0, tag: () => '', e: s => `${tint(ARM, num(s.d / 100, 2))} + 0.0552 ÷ ${tint(ARM, num(s.d / 100, 2))} m`},
      H: {at: [2, .5], n: '맞은 순간 손의 속도', u: 'm/s', d: 1, c: SUMC, f: hv, lo: () => -4, hi: () => 8, tag: () => '', e: s => `${tint(GO, '2')} ${om(s) < 0 ? '+' : '−'} ${tint(SPNT, num(abs(om(s)), 1))} × ${tint(ARM, num(s.d / 100, 2))}`},
    },
    l: [['x', 'w', '무게중심에서 벗어난 만큼'], ['d', 'w'], ['d', 'l'], ['w', 'H', '손은 거꾸로 돌아요'], ['l', 'H', '이 자리면 0']],
    steps: [
      {
        k: '예상', h: '방망이 끝을 맞히면<br>손잡이는 어느 쪽으로 갈까요?', p: '가는 실로 매단 방망이에 공이 날아와요. 손으로 쥐는 곳에서 70 cm 떨어진 아래쪽 끝을 맞혀요. 맞는 순간 손잡이는 어떻게 될까요?',
        s: {x: 70, d: 46}, show: [], fix: 1, ui: {come: 1}, ask: ['공이 미는 쪽으로 밀린다', '가만히 있는다', '공이 온 쪽으로 튕긴다'],
        a: {h: '거꾸로, 공이 온 쪽으로<br>튕겨 나와요', show: ['H'], ui: {hit: 1}, p: ['공이 밀었으니 모두 밀릴 것 같지요. 그런데 손잡이는 반대쪽으로 튕겨요.', '손잡이는 가만히 있지 않고 공이 온 쪽으로 튕겨요. 그래도 가만히 있게 맞히는 자리가 있기는 해요.', '맞아요. 방망이가 밀리면서 돌기도 해서 그래요. 둘을 나눠서 볼까요?']},
        go: '왜 거꾸로 갈까요?',
      },
      {
        k: '밀리기', h: '무게중심을 맞히면<br>통째로 나란히 밀려요', p: '무게중심인 46 cm를 맞혔어요. 돌지 않고 모든 곳이 2 m/s로 가요. 충격량을 질량으로 나눈 1.8 ÷ 0.9예요. 무게중심의 이 속도는 어디를 맞히든 같아요.',
        s: {x: 46, d: 46}, show: ['w'], lit: ['x', 'd', 'w'], fix: 1, ui: {slide: 1},
      },
      {
        k: '돌기', h: '빗나가게 맞히면<br>무게중심 둘레로 돌아요', p: '무게중심을 따라가며 본 모습이에요. 무게중심에서 12 cm 벗어난 곳을 맞히면 4.3 rad/s로 돌아요. 건너편에 있는 손은 거꾸로 4.3 × 0.46 = 2 m/s로 가요.',
        s: {x: 58, d: 46}, show: ['w'], lit: ['x', 'd', 'w'], fix: 1, ui: {turn: 1},
      },
      {
        k: '겹치기', h: '밀리는 속도와 도는 속도를<br>자리마다 더해요', p: '밀리는 속도는 어디서나 같고, 도는 속도는 무게중심에서 멀수록 커요. 맞은 자리가 무게중심에서 멀어지면 가만히 있는 점이 위에서 내려와요. 58 cm를 맞히면 그 점이 딱 손에 와요.',
        s: {x: 58, d: 46}, show: ['w', 'H'], lit: ['x', 'w', 'H'], fix: 1, ui: {add: 1},
      },
      {
        k: '한 자리', h: '딱 한 자리를 맞히면<br>손이 가만히 있어요', p: '가까이 맞히면 손이 공이 미는 쪽으로, 멀리 맞히면 공이 온 쪽으로 가요. 58 cm에서는 두 속도가 서로 지워져 손을 치지 않아요. 이 자리를 <b>타격 중심</b>이라고 해요.',
        s: {x: 58, d: 46}, show: ['w', 'l', 'H'], lit: ['x', 'l', 'H'], fix: 1, ui: {tri: 1},
      },
      {
        k: '합치기', h: '흔들리는 박자로도<br>타격 중심을 찾아요', p: '쥐는 곳을 못에 걸고 흔들면 58 cm 실과 발을 맞춰요. 0.46 m에 제 몫 0.0552 ÷ 0.46 = 0.12 m를 더한 길이예요. 같은 박자의 실 길이와 타격 중심은 둘 다 <b>I / Md</b>예요.',
        s: {x: 58, d: 46}, fix: 1, ui: {sway: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const H = hv(s); return abs(H) < .16 ? '손에는 충격이<br>거의 오지 않아요' : H > 0 ? `손이 공이 미는 쪽으로<br>${num(H, 1)} m/s로 밀려요` : `손이 공이 온 쪽으로<br>${num(-H, 1)} m/s로 튕겨요`; }, p: '공을 위아래로 끌어 맞는 자리를 바꿔 보세요. 무게가 끝에 쏠린 방망이는 타격 중심도 더 멀어요. <b>x = I / Md</b>',
        s: {x: 40, d: 46}, b: {x: 58, d: 46}, ui: {hit: 1, kn: 1, mark: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '경첩이 덜컹거리지 않게<br>문 멈춤쇠를 어디에 둘까요?', p: '위에서 본 문이에요. 폭 90 cm, 두께와 무게가 고른 문이 열리다가 바닥의 멈춤쇠에 부딪쳐요. 경첩에서 얼마나 떨어진 곳이 좋을까요?',
            show: [], lit: [], keep: 1, fix: 1, ui: {door: 1}, after: {door: 2}, then: m => { m.t = 0; }, ask: ['45 cm', '60 cm', '90 cm'], ok: 1,
            yes: '맞았어요. 60 cm예요', yp: '한쪽 끝을 축으로 도는 고른 막대와 같아서 I ÷ Md = ⅓ML² ÷ (M × L/2) = ⅔L이에요. 90 cm의 ⅔인 60 cm에서 멈추면 경첩에 충격이 오지 않아요.',
            why: ['무게중심이 있는 자리예요. 무게중심이 멈춰도 문은 계속 돌려고 해서 경첩을 당겨요.', '', '돌림힘의 팔이 가장 긴 곳이지만, 바깥쪽 끝이 막히면 경첩 쪽이 거꾸로 튕겨요.'],
          },
          {
            h: '무게가 끝에 쏠린 방망이로<br>손이 튕기지 않게 맞히세요', p: '질량 0.9 kg, 무게중심 둘레의 회전 관성 0.0497 kg·m², 손에서 무게중심까지 50 cm예요. 공을 끌어 맞을 자리를 정해 보세요.',
            s: {x: 44, d: 50}, b: {x: 44, d: 50}, show: [], fix: ['d'], ui: {aim: 1, kn: 1}, btn: '맞혀 보기', throw: m => { Object.assign(m.ui, {aim: 0, hit: 1, kn: 0}); return T1 + .2; }, after: {aim: 0, hit: 1, kn: 0, mark: 1},
            ok: m => abs(m.s.x - 61) < 1.2, then: m => m.to({x: 61}), yes: '맞았어요. 61 cm예요', yp: '제 몫은 0.0497 ÷ (0.9 × 0.5) = 0.11 m예요. 무게중심까지 0.5 m에 더하면 0.61 m예요.',
            no: m => { Object.assign(m.ui, {aim: 1, hit: 0, kn: 1}); const H = hv(m.s); return `손이 ${H > 0 ? '공이 미는 쪽으로' : '공이 온 쪽으로'} ${num(abs(H), 1)} m/s로 ${H > 0 ? '밀렸어요. 더 먼 곳을' : '튕겼어요. 조금 가까운 곳을'} 맞혀 보세요.`; },
          },
          {
            h: '끝을 맞히면 무게중심은<br>얼마나 빨리 갈까요?', p: '한 방망이는 무게중심을, 다른 방망이는 끝을 똑같은 충격량으로 맞혀요. 두 무게중심의 속도를 견줘 보세요.',
            s: {x: 74, d: 46}, show: [], lit: [], keep: 1, fix: 1, ui: {pair: 1}, after: {pair: 2}, then: m => { m.t = 0; }, ask: ['끝을 맞은 쪽이 느리다', '둘이 같다', '끝을 맞은 쪽이 빠르다'], ok: 1,
            yes: '맞았어요. 둘이 같아요', yp: '무게중심의 속도는 충격량 ÷ 질량이에요. 어디를 맞든 2 m/s예요. 끝을 맞으면 여기에 회전이 더 생겨서 공이 하는 일이 더 많을 뿐이에요.',
            why: ['도는 데 써서 느려질 것 같지요. 나눠 가지는 것은 충격량이 아니에요. 끝을 맞히면 공이 일을 더 해요.', '', '맞은 끝은 더 빨리 가요. 그런데 무게중심도 그럴까요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {ph: 0}; },
    touch(m) { m.t = 0; },
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e; },
    knobs(m) {
      if (!m.ui.kn) return [];
      const G = geoB(m);
      return [{id: 'x', x: kx(m, G) - (m.small ? 62 : 128), y: G.yh + m.s.x / 100 * G.z, r: 38}];
    },
    pull(m, id, x, y) { const G = geoB(m); m.t = 0; m.set({x: clamp(round((y - G.yh) / G.z * 100), 22, 74)}, 'x'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geoB(m), {z, yh, x0, W, top, bot, px} = G, t = still ? T1 + .2 : m.t, x = s.x / 100, d = s.d / 100, K = clock(t), lb = bot + (small ? 14 : 28);
      wall(g, w, h, m);
      if (ui.door) return door(g, m, G);
      if (ui.sway) return sway(g, m, G);
      if (ui.add) return add(g, m, G);
      const slow = () => pen.chip(g, '약 27배 느린 화면', w - (small ? 8 : 26), small ? h - 12 : lb, 13, {al: 'right', c: C.soft, w: 500});
      if (ui.come) {
        /* 답이 새지 않게 맞기 바로 앞까지만 */
        const X = x0 + W * .5, u = m.t % 3.4, k = still ? {u: .8, tau: 0} : {u: min(u * .55, T0 - .02), tau: 0}, a = u > 2.9 ? 1 - (u - 2.9) / .5 : 1, r = .037 * z;
        scene(g, m, G, X, x, d, k, {ball: 0}); hand(g, X, yh, z, 0, .9);
        baseball(g, X - .0365 * 1.12 * z - r - (T0 - k.u) * 8 * SL * z * 1.1 - 3, yh + x * z, r, still ? 1 : min(1, u / .4) * a);
        const X1 = X + (small ? 58 : 108); pen.span(g, X1, yh, X1, yh + x * z, HIT, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '70 cm', X1, yh + x * z * .55, fs, {c: HIT, W: w});
        pen.text(g, '쥐는 곳', X + (small ? 16 : 26), yh - (small ? 14 : 24), px, {al: 'left', w: 600});
        return;
      }
      if (ui.tri || ui.pair) {
        const L = ui.tri ? [.34, .58, .7] : [.46, .74], go = ui.pair !== 1, Kp = go ? K : {u: min(m.t % 3.4 * .5, T0 - .02), tau: 0};
        L.forEach((v, i) => {
          const X = x0 + W * (ui.tri ? (small ? [.13, .44, .72] : [.13, .45, .78])[i] : [.27, .7][i]), o = scene(g, m, G, X, v, d, still && !go ? {u: .7, tau: 0} : Kp, {room: small ? 40 : 1e4, ball: small && ui.tri ? 1 : 1});
          if (ui.tri) {
            hand(g, ...o.P(0), z, o.q.f, .95);
            if (K.hit && !K.back) kick(g, m, X, yh, o.H, {y: yh - .17 * z, fs: small ? 13 : 16});
            pen.chip(g, `${num(v * 100)} cm`, X + (small ? 6 : 10), lb, small ? 13 : 16, {c: i === 1 ? '#fff' : HIT, bg: i === 1 ? LEN : '#fff', W: w});
          } else if (go) {
            const c = o.P(d), Y = yh - .17 * z; if (K.tau > .012) { pen.line(g, [[X, yh + d * z], c], GO, small ? 3 : 5); pen.line(g, [[X, yh + d * z - 7], [X, yh + d * z + 7]], GO, 2); pen.chip(g, small ? '2 m/s' : '무게중심 2 m/s', X + (small ? 8 : 20), Y, fs, {c: GO, W: w}); }
          }
          if (ui.pair) pen.chip(g, i ? '끝을 맞힘' : '무게중심을 맞힘', X, lb, small ? 13 : 16, {W: w});
        });
        if (ui.tri && !small) slow();
        return;
      }
      if (ui.slide) {
        const X = x0 + W * (small ? .3 : .34), k = HS(m);
        if (K.tau > .03) for (const q of [.036, .072]) if (K.tau > q + .02) bat(g, X, yh, z, d, {c: M.slide * q, f: 0}, {a: .3, sh: 0, cm: 0});
        const o = scene(g, m, G, X, x, d, K);
        if (K.hit) { for (const v of [0, .2, .46, .66]) { const p = o.P(v); pen.arrow(g, p[0], p[1], p[0] + 2 * k * (small ? 1.4 : 1.6), p[1], GO, small ? 4 : 7); } pen.chip(g, '모두 2 m/s', o.P(.33)[0] + 2 * k * 1.6 + (small ? 38 : 74), yh + .33 * z, fs, {c: GO, W: w}); }
        slow(); return;
      }
      if (ui.turn) {
        const X = x0 + W * .5, k = HS(m) * (small ? 1.4 : 1.6), o = M.omega(x, d), f = o * K.tau, Yc = yh + d * z;
        pen.line(g, [[X, top], [X, bot + 4]], 'rgba(120,135,150,.5)', 1.4, [6, 6]);
        const P = bat(g, X, yh, z, d, {c: 0, f});
        if (K.u < T0) { const r = .037 * z; baseball(g, X - .04 * z - r - (T0 - K.u) * 8 * SL * z * .8, yh + x * z, r, min(1, K.u / .35)); }
        if (K.hit) {
          for (const v of [0, .2, .62, .72]) { const p = P(v), q = o * (v - d) * k; pen.arrow(g, p[0], p[1], p[0] + q * cos(f), p[1] - q * sin(f), SPN, small ? 4 : 7); }
          bend(g, X, Yc, z * .13, .6, .6 - 2, SPN, small ? 3 : 5);
          const p = P(0); pen.chip(g, '손은 거꾸로 2 m/s', clamp(p[0] - 2 * k - (small ? 0 : 20), x0 + 70, w), p[1] - (small ? 20 : 34), fs, {c: SPNT, W: w}); hand(g, ...p, z, f, .9);
        } else hand(g, X, yh, z, 0, .9);
        pen.chip(g, small ? '무게중심' : '무게중심은 제자리로 보여요', X + z * (small ? .2 : .17), Yc, small ? 13 : 15, {al: 'left', c: C.soft, W: w, w: 500});
        slow(); return;
      }
      /* 한 번 맞히기 */
      const X = kx(m, G), aim = ui.aim, k = aim ? {u: .55, tau: 0} : K, o = scene(g, m, G, X, x, d, k, {ball: ui.kn || aim ? 0 : 1});
      hand(g, ...o.P(0), z, o.q.f, .95);
      if (ui.mark) { const l = sw(s) / 100, X1 = X + (small ? 92 : 150); pen.line(g, [[X + .05 * z, yh + l * z], [X1 + 8, yh + l * z]], 'rgba(31,127,76,.7)', 1.6, [5, 4]); if (small ? !K.hit || K.back : 1) pen.chip(g, small ? `${num(l * 100)} cm` : `타격 중심 ${num(l * 100)} cm`, X1, yh + l * z, fs, {al: 'left', c: LEN, W: w}); }
      if (!aim && K.hit && !K.back) kick(g, m, X, yh, o.H, {y: yh - .17 * z});
      if (ui.kn) { const q = club.knobs(m)[0], r = .037 * z, u = m.t % 2.6; if (aim && !still && !m.hold) baseball(g, mix(q.x, X - .04 * z - r - 2, ease((u - .2) / 1.5)), q.y, r, min(1, u / .3) * (1 - ease((u - 2.1) / .45))); if (!aim && !still) baseball(g, K.u < T0 ? mix(q.x, X - .04 * z - r, ease(K.u / T0)) : X - .04 * z - r - 4.4 * (K.u - T0) * SL * z, q.y, r, K.back ? 0 : K.u < T0 ? min(1, K.u / .2) : 1 - ease((K.u - T0) / .9)); pen.line(g, [[q.x + 16, q.y], [X - .05 * z, q.y]], 'rgba(194,58,43,.4)', 1.5, [5, 5]); pen.knob(g, q.x, q.y, HIT, 'y', m.hot === 'x' || m.hold === 'x', small ? 11 : 14); pen.chip(g, `${num(s.x)} cm`, q.x, q.y + (small ? 24 : 32), fs, {c: HIT, W: w}); }
      else pen.chip(g, `손에서 ${num(s.x)} cm`, X - (small ? 34 : 74), yh + x * z + (small ? 18 : 34), fs, {al: 'right', c: HIT, W: w});
      if (!aim) slow();
    },
  };
  const kx = (m, G) => G.x0 + G.W * (m.ui.kn || m.ui.aim ? (m.small ? .4 : .42) : m.small ? .5 : .47);
  /* 밀리기 + 돌기 = 실제: 자리마다 속도를 화살표로 */
  const add = (g, m, G) => {
    const {small, fs, A, w, h, s} = m, {z, yh, x0, W, bot} = G, d = .46, own = still, x = own ? .58 : key(m.t, [[0, .46], [.6, .46], [3.2, .58], [6.4, .58], [7.6, .7], [8.4, .7], [9.4, .46]]), o = M.omega(x, d), k = small ? 9 : 24, lb = bot + (small ? 14 : 28), xs = small ? [.2, .53, .85] : [.14, .47, .81], P = [0, .115, .23, .345, .46, .575, .69];
    const hx = yh + x * z;
    [['밀리기', GO, () => 2], [small ? '돌기' : '무게중심 둘레로 돌기', SPNT, v => o * (v - d)], ['실제', SUMC, v => 2 + o * (v - d)]].forEach(([n, c, f], i) => {
      const X = x0 + W * xs[i]; bat(g, X, yh, z, d, {c: 0, f: 0}, {a: .5, sh: 0});
      pen.line(g, [[X + f(-.05) * k, yh - .05 * z], [X + f(.72) * k, yh + .72 * z]], c === SPNT ? 'rgba(217,100,12,.4)' : c === GO ? 'rgba(35,96,196,.35)' : 'rgba(160,58,148,.4)', small ? 1.4 : 2);
      for (const v of P) { const q = f(v), Y = yh + v * z; if (abs(q * k) > 4) pen.arrow(g, X, Y, X + q * k, Y, c === SPNT ? SPN : c, small ? 3 : 5.5); else pen.dot(g, X, Y, small ? 3 : 5, c); }
      if (i < 2) pen.text(g, i ? '=' : '+', x0 + W * (xs[i] + xs[i + 1]) / 2 + (small ? 4 : 8), yh + d * z + (small ? 0 : 6), small ? 20 : 34, {c: C.ink, w: 600});
      pen.text(g, n, X, lb, small ? 13 : 16, {c, w: 600});
    });
    const X = x0 + W * xs[2], s0 = o > .3 ? d - 2 / o : -9;       // 가만히 있는 점
    if (s0 > -.1) { const Y = yh + s0 * z; pen.dot(g, X, Y, small ? 7 : 12, 'rgba(31,127,76,.28)'); pen.dot(g, X, Y, small ? 3.6 : 6, LEN); if (abs(x - .58) < .004) pen.chip(g, small ? '손이 0' : '손은 가만히', X - (small ? 12 : 22), Y, small ? 13 : 16, {al: 'right', c: LEN, W: w}); }
    const X1 = x0 + W * xs[0] - (small ? 8 : 20); pen.arrow(g, X1 - (small ? 20 : 46), hx, X1, hx, HIT, small ? 4 : 7); pen.chip(g, `${num(x * 100)} cm`, small ? X1 - 1 : X1 - 28, hx + (small ? 17 : 26), small ? 13 : 15, {c: HIT, W: w, al: small ? 'right' : 'center'});
    pen.text(g, small ? '손' : '쥐는 곳', x0 + W * xs[0] - (small ? 10 : 20), yh, small ? 13 : 15, {al: 'right', c: C.ink, w: 600});
  };
  /* 못에 걸어 흔들기 */
  const sway = (g, m, G) => {
    const {small, fs, A, w, h} = m, {z, x0, W, bot, px} = G, y = A.y0 + (small ? 38 : 76), Z = (bot - y - 2) / .76, l = .58, T = M.thread(l), th = M.swing(T, 12 * RAD, still ? 0 : m.t), xa = x0 + W * (small ? .28 : .3), xb = x0 + W * (small ? .62 : .6), d = .46;
    /* 걸린 자리(손)를 중심으로 돈다 */
    const P = bat(g, xa, y, Z, d, {c: d * sin(th), f: th}, {}), up = d * (1 - cos(th)); void P; void up;
    nail(g, xa, y, small ? 4.6 : 8); bob(g, xb, y, Z, th, l, {d, w: small ? 3.4 : 5.5});
    pen.line(g, [[xa, y + l * Z], [xb, y + l * Z]], 'rgba(31,127,76,.55)', 1.6, [6, 5]);
    const X = xb + (small ? 64 : 104); pen.span(g, X, y, X, y + l * Z, LEN, small ? 2.2 : 3.4, small ? 4 : 7); pen.chip(g, '58 cm', X, y + l * Z * .5, fs, {c: LEN, W: w});
    pen.text(g, small ? '방망이' : '쥐는 곳을 못에 건 방망이', xa, A.y0 + (small ? 6 : 16), px, {w: 600}); pen.text(g, small ? '실' : '실에 맨 공', xb, A.y0 + (small ? 6 : 16), px, {w: 600});
    for (const v of [xa, xb]) pen.chip(g, `${num(T, 2)}초`, v, bot + (small ? 14 : 28), small ? 13 : 17, {c: PER});
  };
  /* 위에서 본 문 */
  const door = (g, m, G) => {
    const {small, fs, A, w, h, ui} = m, {x0, W} = G, z = min(W * (small ? .66 : .62) / .9, (h - A.y0) * (small ? .85 : .86) / .9), hx = x0 + W * (small ? .2 : .2), hy = h - (small ? 34 : 70), go = ui.door === 2, t = m.t;
    pen.box(g, x0 - 200, hy + (small ? 5 : 10), 200 + hx - x0 + (small ? 4 : 8), small ? 10 : 18, 2, '#b9c3cc');
    /* 열린 각: 위로 갈수록 크다. 멈춤쇠는 65° 자리 */
    const E = 62 * RAD, u = t % 5.2, a = still ? (go ? E : 34 * RAD) : go ? (u < 1.5 ? mix(8 * RAD, E, (u / 1.5) ** 1.3) : u < 4.4 ? E - 2.5 * RAD * max(0, sin((u - 1.5) / .5 * PI)) * (u < 2 ? 1 : 0) : mix(E, 8 * RAD, ease((u - 4.4) / .8))) : key(t, [[0, 10 * RAD], [2.4, 44 * RAD], [4.8, 10 * RAD]]), P = (r, q, o = 0) => [hx + cos(q) * r * z - sin(q) * o * z, hy - sin(q) * r * z - cos(q) * o * z];
    g.beginPath(); g.arc(hx, hy, .9 * z, -E, 0); g.strokeStyle = 'rgba(120,135,150,.45)'; g.lineWidth = 1.6; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
    const D = [P(0, a, .018), P(.9, a, .018), P(.9, a, -.018), P(0, a, -.018)];
    g.save(); g.shadowColor = 'rgba(40,40,40,.25)'; g.shadowBlur = 8; g.shadowOffsetY = 3; pen.area(g, D, '#c98f4e'); g.restore(); pen.line(g, [P(.02, a, .006), P(.88, a, .006)], 'rgba(255,235,200,.55)', 2);
    for (const q of [-1, 1]) pen.dot(g, ...P(.84, a, q * .035), small ? 3.4 : 6, '#e5c15a');
    /* 멈춤쇠 */
    (go ? [.6] : [.45, .6, .9]).forEach(r => { const p = P(r, E, .018 + (small ? 7 : 12) / z); pen.dot(g, p[0], p[1] + 2, small ? 7 : 12, 'rgba(40,40,40,.2)'); pen.dot(g, ...p, small ? 7 : 12, '#4a5763'); pen.dot(g, p[0] - 2, p[1] - 2, small ? 3 : 5, '#8f9ca8'); pen.chip(g, `${num(r * 100)} cm`, p[0] - (small ? 13 : 24), p[1] - (small ? 6 : 12), fs, {al: 'right', c: go ? LEN : C.ink, W: w}); });
    if (go && !still && u > 1.5 && u < 1.9) { const p = P(.6, E, .02), k = (u - 1.5) / .4; for (let i = 0; i < 6; i++) { const q = i / 6 * 2 * PI + .3; pen.line(g, [[p[0] + cos(q) * 14 * (1 + k), p[1] + sin(q) * 14 * (1 + k)], [p[0] + cos(q) * 22 * (1 + k), p[1] + sin(q) * 22 * (1 + k)]], `rgba(217,100,12,${1 - k})`, 2.4); } }
    pen.dot(g, hx, hy, small ? 7 : 13, '#fff'); pen.dot(g, hx, hy, small ? 5.4 : 10, '#6b7884'); pen.dot(g, hx, hy, small ? 2 : 4, '#dbe3ea');
    pen.chip(g, go ? '경첩은 조용해요' : '경첩', hx + (small ? 12 : 22), hy + (small ? 19 : 36), fs, {al: 'left', c: go ? LEN : C.ink, W: w});
  };
  Flow.add('X12-01', {parts: [peg, club]});
})();
