/* G1-02 공기 저항이 있는 포물선: 야구장에서 공 쏘는 기계로 야구공을 40 m/s 로 쏘아 올린다.
   초록은 길과 거리, 보라는 속도, 파랑은 공기 저항, 주황은 무게, 회색은 진공. 계산은 G1-02-model.js (g = 10 m/s², 회전과 바람 없음) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_02;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, atan2} = Math, RAD = PI / 180;
  const WAY = C.green, VEL = C.plum, AIR = C.blue, WT = C.orange, WTT = C.orangeT, TH = '#8a6100', TIME = C.orangeT, GREY = '#76838f', HOT = '#c23a2b';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ease = k => k * k * (3 - 2 * k);
  const R1 = s => M.fly(s.c, s.th).R, T1 = s => M.fly(s.c, s.th).T, MV = s => M.fly(s.c, s.th).mean, V0 = th => M.V * cos(th * RAD);

  /* ── 자리: ui.xr, ui.yr 은 화면에 담을 가로 · 세로(m), ui.gb 는 땅의 두께 ── */
  const geo = m => {
    const {w, h, A, small, ui} = m, gb = ui.gb ? ui.gb[small ? 0 : 1] : small ? 38 : 62, x0 = small ? 26 : 64, x1 = (small ? w : A.tx || w) - (small ? 24 : 34), yb = h - gb;
    const k = min((x1 - x0) / (ui.xr || 166), (yb - A.y0 - (small ? 26 : 44)) / (ui.yr || 43));
    return {x0, x1, yb, k, X: x => x0 + x * k, Y: y => yb - y * k, r: small ? 5 : 9};
  };
  /* ── 야구장 ── */
  const park = (g, w, h, m, G) => {
    const {small, A} = m, {yb, x0} = G, q = small ? .5 : 1, W = small ? w : A.tx || w;
    pen.fade(g, 0, 0, w, yb, '#bfdcf4', '#f1f8fd');
    for (const [x, y, z] of [[.1, .2, 26], [.37, .11, 18], [.6, .24, 22], [.9, .16, 26]]) for (const [a, b, r] of [[-1.1, .1, .5], [-.4, -.2, .72], [.45, -.1, .8], [1.15, .12, .5]]) pen.dot(g, W * x + a * z * q, A.y0 + (yb - A.y0) * y + b * z * q, r * z * q, 'rgba(255,255,255,.75)');
    /* 멀리 보이는 관중석과 조명탑 */
    const st = yb - 58 * q;
    for (const x of [.2, .8]) { pen.line(g, [[W * x, yb - 8 * q], [W * x, st - 62 * q]], '#a9b9c8', 4 * q); pen.box(g, W * x - 24 * q, st - 84 * q, 48 * q, 26 * q, 3 * q, '#c3d0dc'); for (let i = 0; i < 8; i++) pen.dot(g, W * x + (i % 4 - 1.5) * 11 * q, st - (77 - floor(i / 4) * 12) * q, 3.6 * q, '#fffbe6'); }
    pen.area(g, [[0, yb], [0, st + 6 * q], [w * .25, st - 8 * q], [w * .75, st - 8 * q], [w, st + 6 * q], [w, yb]], '#c9d5e1');
    for (let j = 0; j < 4; j++) for (let i = 0, n = floor(w / (11 * q)); i < n; i++) { const x = (i + (j % 2) * .5) * 11 * q, y = st + (6 + j * 10) * q; pen.dot(g, x, y, 2.7 * q, ['#e3a79a', '#9db9d8', '#ecd59b', '#dfe7ee', '#b6cfae'][(i * 7 + j * 3) % 5]); }
    pen.box(g, 0, yb - 14 * q, w, 14 * q, 0, '#4f8a62');
    pen.fade(g, 0, yb, w, h - yb, '#9ccb80', '#7fb468');
    for (let i = 0; i < 14; i++) if (i % 2) pen.area(g, [[G.X(i * 20 - 20), yb], [G.X(i * 20), yb], [G.X(i * 20) + 16 * q, h], [G.X(i * 20 - 20) + 16 * q, h]], 'rgba(255,255,255,.12)');
    g.beginPath(); g.ellipse(x0 - 6 * q, yb + 9 * q, 66 * q, 9 * q, 0, 0, 7); g.fillStyle = '#d7ad7c'; g.fill();
  };
  const marks = (g, m, G, to, dy) => { const {small} = m; for (let a = 20; a <= to; a += small ? 40 : 20) { pen.line(g, [[G.X(a), G.yb], [G.X(a), G.yb + (small ? 5 : 8)]], '#3f6b3a', 2); pen.text(g, `${a}${a + (small ? 40 : 20) > to ? ' m' : ''}`, G.X(a), G.yb + (dy || (small ? 14 : 21)), small ? 13 : 14, {c: '#2d5229', w: 600, halo: 3, hc: 'rgba(190,222,170,.8)'}); } };
  /* 공 쏘는 기계. 포신의 끝이 (x0, yb) 에서 th 로 향한다 */
  const gun = (g, m, G, th) => {
    const z = m.small ? .56 : 1, x = G.x0, y = G.yb;
    pen.line(g, [[x - 26 * z, y + 10 * z], [x - 16 * z, y - 8 * z], [x + 2 * z, y + 10 * z]], '#4e5a66', 5 * z);
    g.save(); g.translate(x - 16 * z, y - 9 * z); g.rotate(-th * RAD);
    pen.box(g, -20 * z, -8 * z, 46 * z, 16 * z, 5 * z, '#d9622b'); pen.box(g, 20 * z, -9.5 * z, 8 * z, 19 * z, 3 * z, '#a9451a'); pen.box(g, -14 * z, -4 * z, 26 * z, 3 * z, 1.5 * z, 'rgba(255,255,255,.4)');
    g.restore();
    pen.dot(g, x - 16 * z, y - 9 * z, 6.5 * z, '#3b4651'); pen.dot(g, x - 16 * z, y - 9 * z, 2.4 * z, '#dfe5ea');
  };
  const ball = (g, x, y, r, a = 1, col) => {
    g.save(); g.globalAlpha *= a;
    if (col) { pen.ball(g, x, y, r, col); g.restore(); return; }
    const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, '#fff'); s.addColorStop(.7, '#f1efe9'); s.addColorStop(1, '#c6c1b6');
    pen.dot(g, x, y, r, s); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = max(.8, r * .08); g.strokeStyle = 'rgba(80,80,80,.55)'; g.stroke();
    g.strokeStyle = '#cf3b32'; g.lineWidth = max(.9, r * .12);
    for (const q of [-1, 1]) { g.beginPath(); g.arc(x + q * r * 1.15, y, r * .75, q > 0 ? PI * .72 : -PI * .28, q > 0 ? PI * 1.28 : PI * .28); g.stroke(); }
    g.restore();
  };
  const trace = (G, F, t0 = 0, t1 = F.T, n = 60) => Array.from({length: n + 1}, (_, i) => { const p = F.at(mix(t0, t1, i / n)); return [G.X(p.x), G.Y(p.y)]; });
  const arrowOf = (g, x, y, vx, vy, k, c, w) => pen.arrow(g, x, y, x + vx * k, y - vy * k, c, w);
  const flag = (g, m, G, x, t, c, o = {}) => { const {small, fs} = m, X = G.X(x), f = small ? 24 : 44; pen.line(g, [[X, G.yb], [X, G.yb - f]], c, small ? 2 : 3); pen.area(g, [[X, G.yb - f], [X + f * .5, G.yb - f * .8], [X, G.yb - f * .58]], c); if (t) pen.chip(g, t, X, G.yb + (o.dy || (small ? 17 : 26)), fs, {c, W: m.w}); };
  /* 각을 나타내는 호 */
  const arc = (g, x, y, r, a0, a1, c, w) => { g.beginPath(); g.arc(x, y, r, a0, a1, a1 < a0); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const run = (m, T, r, hold = 1.6) => (m.ui.wait === 1 ? 0 : m.ui.wait === 0 ? min(T, m.t * r) : still ? T : min(T, max(0, m.t % (T / r + hold)) * r));

  /* ══ 1. 공의 길 ══ */
  const CN = v => (v < .01 ? '없음' : trim(v, 2));
  /* 저항과 무게를 붙인 공 */
  const loaded = (g, m, x, y, p, c, kv, kf, r, o = {}) => {
    const {small} = m, aw = small ? 3.4 : 6, v = hypot(p.vx, p.vy), D = M.drag(v, c);
    if (o.w !== 0) pen.arrow(g, x, y, x, y + 1.45 * kf, WT, aw);
    arrowOf(g, x, y, p.vx, p.vy, kv, VEL, aw); arrowOf(g, x, y, -p.vx / v * D, -p.vy / v * D, kf, AIR, aw);
    ball(g, x, y, r);
    return D;
  };
  const arch = {
    k: '공의 길', nick: '찌그러진 길', say: 'r',
    s: {th: 45, c: 1}, b: {th: 45, c: 0}, act: 'th', cols: '1.05fr 1.1fr 1.3fr',
    n: {
      th: {i: 1, at: [0, 0], n: '던진 각', u: '도', min: 15, max: 75, step: 1, x0: 0, c: TH, tag: () => ''},
      c: {i: 1, at: [0, 1], n: '공기의 진하기', un: s => (s.c < .01 ? '' : '배'), min: 0, max: 2, step: .25, fmt: CN, c: AIR, tag: () => ''},
      v: {at: [1, 0], n: '평균 가로 속력', u: 'm/s', d: 1, c: VEL, f: MV, e: s => `처음에는 ${tint(TH, num(V0(s.th), 1) + ' m/s')}`},
      T: {at: [1, 1], n: '떠 있는 시간', u: '초', d: 2, c: C.orange, t: TIME, f: T1, e: s => `진공이면 ${num(M.fly(0, s.th).T, 2)}초`},
      R: {at: [2, .5], n: '날아간 거리', u: 'm', c: WAY, f: R1, e: s => `${tint(VEL, num(MV(s), 1) + ' m/s')} × ${tint(TIME, num(T1(s), 2) + '초')}`},
    },
    l: [['th', 'v'], ['th', 'T'], ['c', 'v', '내내 뒤로 밀려요'], ['c', 'T'], ['v', 'R', '1초마다 이만큼'], ['T', 'R']],
    steps: [
      {
        k: '예상', h: '진공에서 160 m를 갈 공은<br>공기 속에서 얼마나 갈까요?', p: '145 g 야구공을 45도로, 40 m/s(시속 144 km)로 쏘아 올려요. 공은 돌지 않고 바람도 없어요.',
        s: {th: 45, c: 1}, b: {th: 45, c: 0}, show: [], fix: 1, ui: {wait: 1, race: 1}, ask: ['약 150 m', '약 125 m', '약 97 m'],
        a: {h: '약 97 m밖에<br>가지 못해요', show: ['R'], ui: {race: 1}, p: ['공기는 가벼우니 조금만 줄 것 같지요. 그런데 거의 40%가 줄었어요. 길의 모양도 달라졌어요.', '생각보다 더 많이 줄어요. 거의 40%가 사라졌어요. 길의 모양도 달라졌지요.', '맞아요. 거의 40%가 줄었어요. 길의 모양도 달라졌지요. 왜 그런지 볼까요?']},
        go: '무엇이 줄였을까요?',
      },
      {
        k: '저항', h: '공기 저항은 언제나<br>나아가는 쪽의 반대예요', p: '오를 때는 뒤쪽 아래로, 내려올 때는 뒤쪽 위로 밀어요. 쏜 직후의 저항 1.36 N은 공의 무게 1.45 N과 거의 같아요. 속력의 제곱에 비례해서 느려지면 금방 약해져요.',
        s: {th: 45, c: 1}, show: ['R'], lit: ['c'], fix: 1, ui: {push: 1, xr: 104, yr: 41},
      },
      {
        k: '나누기', h: '가로와 세로로 나누면<br>하는 일이 보여요', p: '가로로는 처음부터 끝까지 뒤로 밀어요. 세로로는 오를 때 무게를 거들고, 내려올 때는 무게를 막아요.',
        s: {th: 45, c: 1}, show: ['R', 'v'], lit: ['c', 'v'], fix: 1, ui: {split: 1},
      },
      {
        k: '조각', h: '0.5초마다 힘을 새로 구해<br>속도를 고쳐 나가요', p: '저항이 계속 바뀌어 한 번에 식을 풀 수 없어요. 그래서 짧은 조각마다 속도를 고치며 길을 이어요. 조각을 잘게 할수록 초록 길에 가까워져요.',
        s: {th: 45, c: 1}, show: ['R', 'v'], lit: ['th', 'v', 'R'], fix: 1, ui: {step: 1, xr: 112, yr: 43},
      },
      {
        k: '간격', h: '1초마다 가는 거리가<br>점점 짧아져요', p: '진공에서는 가로로 1초에 28 m씩 똑같이 가요. 공기 속에서는 26, 22, 19, 17 m로 줄어요. 가로로 미는 힘이 저항뿐이기 때문이에요.',
        s: {th: 45, c: 1}, show: ['R', 'v', 'T'], lit: ['c', 'v', 'T', 'R'], fix: 1, ui: {gap: 1, xr: 122, yr: 42, gb: [56, 92]},
      },
      {
        k: '모양', h: '45도로 올라가서<br>57도로 떨어져요', p: '내려올 때는 가로 속도가 많이 줄어서 더 가팔라요. 그래서 가장 높은 곳도 가운데보다 뒤에 있어요. 오를 때 2.3초, 내려올 때 2.6초가 걸려요.',
        s: {th: 45, c: 1}, fix: 1, ui: {form: 1, xr: 104, yr: 41},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.c < .01 ? `공기가 없으면<br>${num(R1(s))} m를 가요` : `공기 때문에 진공 거리의<br>${num(100 * R1(s) / M.vacuum(s.th))}%만 날아가요`), p: '포신의 손잡이를 끌어 각을 바꿔 보세요. 회색은 진공에서의 길이에요. <b>가속도 = g − (k/m) × 속력 × 속도</b>',
        s: {th: 60, c: 1}, b: {th: 45, c: 1}, ui: {free: 1, k: 1, yr: 63},
      },
      {
        k: '문제', tasks: [
          {
            h: '저항 1.36 N 가운데<br>가로로 미는 몫은 얼마일까요?', p: '쏜 직후 공의 속도는 가로 24 m/s, 세로 32 m/s예요. 합치면 40 m/s이고, 저항은 그 반대쪽으로 1.36 N이에요.',
            s: {th: 53, c: 1}, b: {th: 53, c: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {tri: 1}, after: {tri: 2}, ask: ['약 0.82 N', '약 1.09 N', '1.36 N'], ok: 0,
            yes: '맞았어요. 약 0.82 N이에요', yp: '저항은 속도와 나란하니 나누는 비율도 같아요. 1.36 × 24/40 = 0.82 N이 가로로, 1.36 × 32/40 = 1.09 N이 세로로 밀어요.',
            why: ['', '세로로 미는 몫이에요. 가로 속도 24 m/s가 40 m/s의 몇 배인지 보세요.', '저항 전체의 크기예요. 비스듬하니 가로와 세로로 나뉘어요.'],
          },
          {
            h: '가장 높은 곳에서<br>공에 걸린 힘은 무엇일까요?', p: '공은 이 순간 오른쪽으로 약 20 m/s로 움직이고 있어요.',
            s: {th: 45, c: 1}, b: {th: 45, c: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {apex: 1, xr: 104, yr: 41}, after: {apex: 2}, ask: ['무게만', '무게와 왼쪽으로 미는 저항', '무게와 오른쪽으로 미는 힘'], ok: 1,
            yes: '맞았어요. 무게와 저항이에요', yp: '공을 앞으로 미는 힘은 손을 떠난 뒤로 없어요. 움직이던 것이 이어질 뿐이에요. 저항은 나아가는 쪽의 반대인 왼쪽이에요.',
            why: ['진공이라면 그래요. 공기 속을 움직이는 동안에는 저항도 있어요.', '', '앞으로 움직인다고 앞으로 미는 힘이 있는 것은 아니에요. 오히려 점점 느려지고 있어요.'],
          },
          {
            h: '80 m 앞의 글러브에<br>공이 들어가게 쏘아 보세요', p: '진공이라면 15도로 쏘면 돼요. 공기 속에서는 몇 도여야 할까요?',
            s: {th: 15, c: 1}, b: {th: 15, c: 1}, show: [], fix: ['c'], ui: {aim: 80, wait: 1, k: 1, yr: 50, xr: 108}, btn: '쏘기', throw: m => T1(m.s) / 1.5 + .25, after: {wait: 0, k: 0},
            ok: m => abs(R1(m.s) - 80) < 1.6, yes: ({s}) => `맞았어요. ${num(s.th)}도예요`, yp: '낮게는 23도쯤, 높게는 61도쯤이면 80 m에 닿아요. 진공의 답 15도로는 62 m밖에 못 가요.',
            no: ({s}) => (R1(s) < 80 ? `${num(R1(s))} m에 떨어졌어요. ${s.th < 45 ? '각을 더 키워 보세요.' : '너무 높이 올라갔어요. 각을 줄여 보세요.'}` : `${num(R1(s))} m까지 갔어요. ${s.th < 41 ? '각을 조금 줄여 보세요.' : '더 높이 띄우거나 아주 낮게 쏘아 보세요.'}`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m), r = m.small ? 50 : 96; return [{id: 'th', x: G.x0 + r * cos(m.s.th * RAD), y: G.yb - r * sin(m.s.th * RAD), r: 34}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({th: clamp(round(atan2(G.yb - y, max(1, x - G.x0)) / RAD), 15, 75)}, 'th'); m.t = 0; },
    touch(m) { m.t = 0; },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, G = geo(m), {X, Y, yb, k, r} = G, F = M.fly(s.c, s.th), aw = small ? 3.4 : 6;
      park(g, w, h, m, G);
      if (ui.split) return halves(g, w, h, m);
      if (ui.tri) return triangle(g, w, h, m);
      const hold = m.hold === 'th', v0 = M.fly(0, s.th);
      if (ui.race) {
        marks(g, m, G, 160);
        const t = run(m, v0.T, 1.35);
        pen.line(g, trace(G, v0), 'rgba(90,104,118,.6)', small ? 1.8 : 2.6, [7, 6]);
        if (ui.wait) { pen.chip(g, '진공이라면 160 m', X(80), Y(40) - (small ? 12 : 20), fs, {c: '#4f5c68', W: w}); for (const x of [97, 125, 150]) pen.chip(g, '?', X(x), yb - (small ? 13 : 24), fs + 2, {c: WAY}); }
        else {
          pen.line(g, trace(G, F, 0, min(t, F.T)), WAY, small ? 3 : 5);
          for (let i = 1; i < t; i++) { const a = v0.at(i), q = F.at(i); pen.line(g, [[X(a.x), Y(a.y)], [X(q.x), Y(q.y)]], 'rgba(90,104,118,.35)', 1.4, [3, 4]); ball(g, X(a.x), Y(a.y), r * .75, .5, '#9aa6b1'); if (i < F.T) ball(g, X(q.x), Y(q.y), r * .8, .6); }
          const a = v0.at(t), q = F.at(t);
          ball(g, X(a.x), Y(a.y), r, 1, '#8c99a5'); ball(g, X(q.x), Y(q.y), r * 1.1);
          if (t >= F.T) flag(g, m, G, F.R, '약 97 m', WAY);
          if (t >= v0.T) flag(g, m, G, 160, '160 m', '#4f5c68');
          pen.chip(g, '진공', X(80), Y(40) - (small ? 12 : 20), fs, {c: '#4f5c68', W: w}); pen.chip(g, '공기 속', X(50), Y(29.5) + (small ? 18 : 30), fs, {c: WAY, W: w});
        }
        gun(g, m, G, s.th);
        return;
      }
      if (ui.push) {
        marks(g, m, G, 100);
        pen.line(g, trace(G, F), 'rgba(31,127,76,.55)', small ? 2.6 : 4);
        const kv = small ? .95 : 2.3, kf = small ? 25 : 62;
        [.8, F.top.t, 4].forEach((t, i) => {
          const p = F.at(t), x = X(p.x), y = Y(p.y), D = loaded(g, m, x, y, p, 1, kv, kf, small ? 6 : 11), v = hypot(p.vx, p.vy);
          const bx = x - p.vx / v * D * kf, by = y + p.vy / v * D * kf;
          if (small && !i) return pen.chip(g, `${num(D, 2)} N`, x - 9, y - 12, 13, {al: 'right', c: AIR, W: w});
          pen.chip(g, `${num(D, 2)} N`, i === 0 ? bx + (small ? 7 : 20) : i === 1 ? bx - (small ? 5 : 8) : bx - (small ? 5 : 10), i === 0 ? by + (small ? 2 : 14) : i === 1 ? by - (small ? 21 : 22) : by - (small ? 9 : 10), small ? 13 : 16, {al: i === 0 ? 'left' : i === 1 ? 'center' : 'right', c: AIR, W: w});
        });
        const L = [['속도', VEL], ['저항', AIR], ['무게 1.45 N', WT]], lx = small ? w - 104 : (A.tx || w) - 170, ly = A.y0 + (small ? 6 : 10);
        card(g, lx, ly, small ? 98 : 146, small ? 62 : 100, 10);
        L.forEach(([t, c], i) => { const y = ly + (small ? 13 : 23) + i * (small ? 18 : 27); pen.arrow(g, lx + (small ? 7 : 12), y, lx + (small ? 23 : 40), y, c, small ? 3 : 5); pen.text(g, t, lx + (small ? 27 : 50), y, small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: c === WT ? WTT : c}); });
        gun(g, m, G, s.th);
        return;
      }
      if (ui.step) {
        marks(g, m, G, 100);
        const P = M.pieces(1, 45, .5), Q = M.pieces(1, 45, .1), n = P.length - 1, T = .85, cyc = n * T + 3.2, t = still ? cyc - .5 : m.t % cyc, i = min(n - 1, floor(t / T)), q = min(1, (t - i * T) / T), fine = t > n * T + .3;
        const pt = p => [X(p.x), Y(p.y)];
        pen.line(g, trace(G, F), 'rgba(31,127,76,.75)', small ? 2.4 : 4);
        if (fine) { const k2 = min(1, (t - n * T - .3) / 1.4), j = Q.length * k2; pen.line(g, Q.slice(0, max(2, floor(j))).filter(p => p.y > -.5).map(pt), HOT, small ? 1.8 : 2.6, [5, 4]); pen.chip(g, '0.1초 조각', X(62), Y(small ? 13 : 15), fs, {c: HOT, W: w}); }
        const L = P.slice(0, i + 1), e = P[i + 1], z = q * (e.y < 0 ? P[i].y / (P[i].y - e.y) : 1);
        const cur = [mix(P[i].x, e.x, z), mix(P[i].y, e.y, z)];
        pen.line(g, [...L.map(pt), [X(cur[0]), Y(cur[1])]], fine ? 'rgba(118,131,143,.75)' : '#3f4d5a', small ? 2 : 3);
        L.forEach(p => pen.dot(g, X(p.x), Y(p.y), small ? 2.6 : 4.6, '#3f4d5a'));
        if (!fine) {
          const kv = small ? .85 : 2; arrowOf(g, X(cur[0]), Y(cur[1]), P[i].vx, P[i].vy, kv, VEL, aw);
          ball(g, X(cur[0]), Y(cur[1]), r);
          const cw = small ? 140 : 232, cx = (small ? w - 6 : (A.tx || w) - 26) - cw, cy = A.y0 + (small ? 0 : 6), px = small ? 13 : 16, row = small ? 18 : 28;
          card(g, cx, cy, cw, small ? 64 : 104, 10);
          pen.text(g, `${num(i * .5, 1)}초에서 0.5초 동안`, cx + (small ? 8 : 16), cy + row * .75, px, {al: 'left', halo: 0, c: TIME, w: 600});
          [['가로', P[i].vx, e.vx], ['세로', P[i].vy, e.vy]].forEach(([t, a, b], j) => pen.text(g, `${t} ${num(a, 1)} → ${num(b, 1)}${small ? '' : ' m/s'}`, cx + (small ? 8 : 16), cy + row * (1.85 + j), px, {al: 'left', halo: 0, c: VEL, w: 600}));
        }
        gun(g, m, G, s.th);
        return;
      }
      if (ui.gap) {
        const t = run(m, 4, .8), y1 = yb + (small ? 15 : 26), y2 = yb + (small ? 38 : 62), hh = small ? 16 : 26;
        pen.line(g, trace(G, v0, 0, 4), 'rgba(90,104,118,.5)', small ? 1.8 : 2.4, [7, 6]); pen.line(g, trace(G, F), 'rgba(31,127,76,.4)', small ? 2.4 : 4);
        for (let i = 0; i < 4; i++) for (const [S, y, c, bg] of [[v0, y1, '#4f5c68', 'rgba(236,241,245,.95)'], [F, y2, WAY, 'rgba(240,250,238,.96)']]) {
          const a = S.at(i).x, e = S.at(i + 1).x;
          if (t < i + 1 - 1e-6) continue;
          pen.box(g, X(a) + 1.5, y - hh / 2, (e - a) * k - 3, hh, 4, bg); pen.text(g, `${num(e - a)}${small ? '' : ' m'}`, X((a + e) / 2), y, small ? 13 : 16, {halo: 0, c, w: 600});
          pen.line(g, [[X(e), Y(S.at(i + 1).y)], [X(e), y - hh / 2]], c === WAY ? 'rgba(31,127,76,.55)' : 'rgba(90,104,118,.4)', 1.4, [3, 4]);
        }
        for (let i = 1; i <= t + 1e-6; i++) { const a = v0.at(i), q = F.at(i); ball(g, X(a.x), Y(a.y), r * .8, .6, '#9aa6b1'); ball(g, X(q.x), Y(q.y), r * .85, .8); }
        const a = v0.at(t), q = F.at(t); ball(g, X(a.x), Y(a.y), r, 1, '#8c99a5'); ball(g, X(q.x), Y(q.y), r * 1.1);
        pen.chip(g, '진공', X(92), Y(38) - (small ? 8 : 14), fs, {c: '#4f5c68', W: w}); pen.chip(g, '공기 속', X(56), Y(small ? 21 : 23), fs, {c: WAY, W: w});
        gun(g, m, G, s.th);
        return;
      }
      if (ui.form) {
        const T = F.top, mid = F.R / 2, a = small ? 34 : 66;
        marks(g, m, G, 100);
        pen.area(g, [[X(0), yb], ...trace(G, F, 0, T.t), [X(T.x), yb]], 'rgba(31,127,76,.12)');
        pen.area(g, [[X(T.x), yb], ...trace(G, F, T.t, F.T)], 'rgba(31,127,76,.28)');
        pen.line(g, trace(G, F), WAY, small ? 3 : 5);
        pen.line(g, [[X(mid), yb], [X(mid), Y(T.y) + 4]], GREY, 1.8, [5, 5]); pen.line(g, [[X(T.x), yb], [X(T.x), Y(T.y)]], WAY, small ? 1.8 : 2.6);
        pen.chip(g, '가운데', X(mid) - (small ? 5 : 8), Y(small ? 9 : 8), small ? 13 : 16, {al: 'right', c: '#4f5c68'}); pen.chip(g, small ? '꼭대기' : '가장 높은 곳', X(T.x) + (small ? 5 : 8), Y(small ? 17 : 15), small ? 13 : 16, {al: 'left', c: WAY});
        const go = (x, d, th, t) => { pen.line(g, [[x, yb], [x + d * a * 1.5 * cos(th), yb - a * 1.5 * sin(th)]], TH, small ? 2 : 3, [6, 5]); arc(g, x, yb, a, d > 0 ? 0 : PI, d > 0 ? -th : PI + th, TH, small ? 2 : 3); pen.chip(g, t, x + d * a * (small ? 1.5 : 1.35) * cos(th * .42), yb - a * (small ? 1.25 : 1.35) * sin(th * .42), fs, {c: TH}); };
        go(X(0), 1, 45 * RAD, '45°'); go(X(F.R), -1, F.land * RAD, `${num(F.land)}°`);
        const t = still ? T.t : run(m, F.T, 1.1, 1); const p = F.at(t); ball(g, X(p.x), Y(p.y), r * 1.1);
        pen.text(g, small ? '2.3초' : '오르는 데 2.3초', X(T.x * .42), Y(T.y * .82) - (small ? 14 : 22), fs, {c: TIME, w: 600}); pen.text(g, small ? '2.6초' : '내려오는 데 2.6초', X(T.x + (F.R - T.x) * (small ? .85 : .98)), Y(T.y * .82), fs, {c: TIME, w: 600});
        gun(g, m, G, s.th);
        return;
      }
      if (ui.apex) {
        const T = F.top, x = X(T.x), y = Y(T.y), L = small ? 40 : 92;
        marks(g, m, G, 100);
        pen.line(g, trace(G, F), 'rgba(31,127,76,.5)', small ? 2.6 : 4);
        pen.arrow(g, x, y, x + L * 1.1, y, VEL, aw); pen.chip(g, '약 20 m/s', x + L * 1.1 + 6, y, fs, {al: 'left', c: VEL, W: w});
        if (ui.apex === 2) { pen.arrow(g, x, y, x, y + L * 1.2, WT, aw); pen.chip(g, small ? '무게' : '무게 1.45 N', x + 8, y + L * 1.1, small ? 13 : 16, {al: 'left', c: WTT}); pen.arrow(g, x, y, x - L * .3, y, AIR, aw); pen.chip(g, small ? '저항' : `저항 ${num(M.drag(hypot(T.vx, T.vy)), 2)} N`, x - L * .3 - 6, y, small ? 13 : 16, {al: 'right', c: AIR}); }
        ball(g, x, y, small ? 9 : 17);
        gun(g, m, G, s.th);
        return;
      }
      /* 바꿔 보기와 글러브 맞히기 */
      marks(g, m, G, ui.aim ? 100 : 160);
      if (ui.aim) {
        const x = X(ui.aim), z = small ? .55 : 1;
        g.beginPath(); g.ellipse(x, yb + 4 * z, 26 * z, 8 * z, 0, 0, 7); g.fillStyle = 'rgba(60,60,30,.2)'; g.fill();
        for (const [dx, a, l] of [[-13, -.35, 21], [-5, -.12, 26], [4, .08, 26], [12, .3, 21]]) { g.save(); g.translate(x + dx * z, yb - 7 * z); g.rotate(a); pen.box(g, -5 * z, -l * z, 10 * z, l * z, 5 * z, '#a9652c'); g.restore(); }
        g.beginPath(); g.ellipse(x, yb - 3 * z, 19 * z, 12 * z, 0, 0, 7); g.fillStyle = '#8f5122'; g.fill(); g.beginPath(); g.ellipse(x, yb - 5 * z, 12 * z, 7 * z, 0, 0, 7); g.fillStyle = '#6d3a14'; g.fill();
        pen.chip(g, '80 m', x, yb - (small ? 33 : 56), fs, {c: '#8f5122', W: w});
      } else {
        pen.line(g, trace(G, v0), 'rgba(90,104,118,.6)', small ? 1.8 : 2.6, [7, 6]);
        if (s.th !== b.th || s.c !== b.c) pen.line(g, trace(G, M.fly(b.c, b.th)), 'rgba(31,127,76,.3)', small ? 2.2 : 3.4);
      }
      const t = hold ? 0 : run(m, F.T, 1.5);
      if (!ui.wait && !(ui.aim && ui.wait === 1)) { pen.line(g, trace(G, F), 'rgba(31,127,76,.35)', small ? 2.4 : 4); pen.line(g, trace(G, F, 0, max(.02, t)), WAY, small ? 3 : 5); }
      if (ui.wait !== 1) { const p = F.at(t); if (!ui.aim && t > .05 && t < F.T) loaded(g, m, X(p.x), Y(p.y), p, s.c, small ? .7 : 1.6, small ? 22 : 48, r, {w: 1}); else ball(g, X(p.x), Y(p.y), r * 1.1); }
      if (!ui.aim) { flag(g, m, G, F.R, `${num(F.R)} m`, WAY, {dy: small ? 15 : 24}); if (abs(v0.R - F.R) * k > (small ? 52 : 90)) pen.chip(g, `진공 ${num(v0.R)} m`, X(v0.R), yb - (small ? 14 : 26), small ? 13 : 16, {c: '#4f5c68', W: small ? w : A.tx}); }
      else if (ui.wait === 0 && t >= F.T) flag(g, m, G, F.R, '', WAY);
      gun(g, m, G, s.th);
      if (ui.k) { const K = arch.knobs(m)[0], q = small ? 50 : 96; pen.line(g, [[G.x0, yb], [K.x, K.y]], 'rgba(138,97,0,.6)', 2, [5, 5]); arc(g, G.x0, yb, q * .62, 0, -s.th * RAD, TH, small ? 2 : 3); pen.knob(g, K.x, K.y, TH, -s.th * RAD + PI / 2, m.hot === 'th' || hold, small ? 11 : 14); pen.chip(g, `${num(s.th)}°`, K.x + (small ? 15 : 24), K.y - (small ? 10 : 12), fs, {al: 'left', c: TH, W: w}); }
    },
  };
  /* 오를 때와 내려올 때의 공을 크게: 저항을 가로와 세로로 나눈다 */
  const halves = (g, w, h, m) => {
    const {A, small, fs} = m, x1 = small ? w : A.tx || w, gap = small ? 8 : 20, W = (x1 - gap * 3) / 2, y0 = A.y0 + (small ? 0 : 10), H = h - y0 - (small ? 8 : 30), k = still ? 1 : ease(clamp(m.t / 1.3 - .4, 0, 1)), aw = small ? 4 : 8, px = small ? 13 : 16;
    [[1, '오를 때', 42], [-1, '내려올 때', 52]].forEach(([up, t, a], i) => {
      const x0 = gap + i * (W + gap), cx = x0 + W * (up > 0 ? .5 : .46), cy = y0 + H * (up > 0 ? .5 : .46), L = small ? 58 : min(132, H * .33), th = a * RAD, vx = cos(th), vy = sin(th) * up, D = L * .92, r = small ? 13 : 28;
      card(g, x0, y0, W, H);
      pen.text(g, t, x0 + (small ? 9 : 20), y0 + (small ? 14 : 28), fs + (small ? 0 : 2), {al: 'left', halo: 0, w: 600});
      const dx = cx - vx * D, dy = cy + vy * D;
      pen.arrow(g, cx, cy, cx + vx * L * 1.15, cy - vy * L * 1.15, VEL, aw);
      pen.area(g, [[cx, cy], [dx, cy], [dx, dy], [cx, dy]], `rgba(35,96,196,${.07 * k})`);
      pen.line(g, [[dx, cy], [dx, dy], [cx, dy]], `rgba(35,96,196,${.5 * k})`, 1.6, [5, 4]);
      pen.arrow(g, cx, cy, mix(cx, dx, k), cy, '#7aa5e6', aw); pen.arrow(g, cx, cy, cx, mix(cy, dy, k), '#7aa5e6', aw);
      pen.arrow(g, cx, cy, dx, dy, AIR, aw);
      const wx = cx + (small ? 17 : 38) * up, wy = cy + (up > 0 ? 0 : small ? 7 : 14); pen.arrow(g, wx, wy, wx, wy + L * .98, WT, aw);
      ball(g, cx, cy, r);
      pen.text(g, '속도', cx + vx * L * 1.15 + (small ? 0 : 6), cy - vy * L * 1.15 + (up > 0 ? (small ? -9 : -16) : (small ? 10 : 18)), px, {c: VEL, w: 600});
      pen.text(g, '저항', dx - (small ? 4 : 8), dy + (up > 0 ? (small ? 10 : 18) : (small ? -9 : -16)), px, {c: AIR, w: 600});
      pen.text(g, '무게', wx + (small ? 6 : 12) * up, cy + L * .8, px, {al: up > 0 ? 'left' : 'right', c: WTT, w: 600});
      if (k > .9) {
        pen.text(g, small ? '뒤로' : '언제나 뒤로', dx - (small ? 3 : 8), cy, px, {al: 'right', c: '#3f73c4', w: 600});
        pen.chip(g, small ? (up > 0 ? '세로는 무게와 같은 쪽' : '세로는 무게와 반대쪽') : up > 0 ? '세로로는 무게와 같은 쪽으로 밀어요' : '세로로는 무게와 반대쪽으로 밀어요', x0 + W / 2, y0 + H - (small ? 15 : 30), px, {c: '#2c57a0'});
      }
    });
  };
  /* 24–32–40 삼각형 */
  const triangle = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x1 = small ? w : A.tx || w, y0 = A.y0 + (small ? 0 : 10), H = h - y0 - (small ? 8 : 30), x0 = small ? 8 : 30, W = x1 - x0 * 2, on = ui.tri === 2, aw = small ? 4 : 8, px = small ? 13 : 17;
    card(g, x0, y0, W, H);
    const z = min(W / 66, H / (small ? 62 : 64)), cx = x0 + W * .47, cy = y0 + H * .57, vx = 24 * z, vy = 32 * z, D = .72;
    pen.line(g, [[cx, cy], [cx + vx, cy], [cx + vx, cy - vy]], VEL, small ? 2 : 3, [6, 5]);
    pen.arrow(g, cx, cy, cx + vx, cy - vy, VEL, aw);
    pen.text(g, small ? '24 m/s' : '가로 24 m/s', cx + vx * .62, cy + (small ? 12 : 20), px, {c: VEL, w: 600}); pen.text(g, small ? '32 m/s' : '세로 32 m/s', cx + vx + (small ? 6 : 12), cy - vy * .5, px, {al: 'left', c: VEL, w: 600}); pen.text(g, '40 m/s', cx + vx * .4 - (small ? 8 : 14), cy - vy * .6, px, {al: 'right', c: VEL, w: 600});
    const dx = cx - vx * D, dy = cy + vy * D;
    pen.line(g, [[cx, cy], [dx, cy], [dx, dy]], AIR, small ? 2 : 3, [6, 5]);
    pen.arrow(g, cx, cy, dx, dy, AIR, aw);
    pen.text(g, small ? '1.36 N' : '저항 1.36 N', cx - vx * D * .4 + (small ? 8 : 14), dy - vy * D * .28, px, {al: 'left', c: AIR, w: 600});
    if (on) { pen.arrow(g, cx, cy, dx, cy, '#7aa5e6', aw); pen.text(g, '0.82 N', (cx + dx) / 2, cy - (small ? 12 : 22), px, {c: AIR, w: 600}); pen.text(g, '1.09 N', dx - (small ? 6 : 12), (cy + dy) / 2, px, {al: 'right', c: AIR, w: 600}); }
    else pen.chip(g, '?', (cx + dx) / 2, cy - (small ? 14 : 24), fs + 2, {c: AIR});
    ball(g, cx, cy, small ? 9 : 18);
  };
  /* ══ 2. 가장 먼 각 ══ */
  const L30 = '#c2570c', L60 = '#2360c4', LEN = '#0f7a83', KEEP = VEL, BEST = HOT;
  const FL = s => M.fly(s.c, s.th), PK = s => M.best(s.c);
  const deg = (v, d = 0) => `${num(v, d)}도`;
  /* 두 공(30도, 60도)의 길을 곧게 편다. k 는 펴진 정도 */
  const thread = (G, F, k, y0) => { const n = 60, R = F.row; return Array.from({length: n + 1}, (_, i) => { const p = R[round((R.length - 1) * i / n)]; return [mix(G.X(p.x), G.X(p.s), k), mix(G.Y(p.y), y0, k)]; }); };
  /* 각을 바꿔 가며 쏜 길들. top 은 지금 각까지 */
  const spray = (g, m, G, c, now, o = {}) => {
    const {small} = m, step = 5, B = M.best(c);
    for (let a = 15; a <= 75; a += step) if (a <= now + 1e-6) { const F = M.fly(c, a); pen.line(g, trace(G, F, 0, F.T, 40), 'rgba(31,127,76,.32)', small ? 1.2 : 1.9); pen.dot(g, G.X(F.R), G.yb, small ? 2.4 : 4, 'rgba(31,127,76,.75)'); }
    if (now >= B.th && o.best !== 0) { const F = M.fly(c, B.th); pen.line(g, trace(G, F), BEST, small ? 3 : 5); }
    return B;
  };
  /* 거리–각 그래프 */
  const hill = (g, m, B, c, now, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 10 : 20, r = small ? 12 : 22, pt = small ? 26 : 42, pb = small ? 24 : 34, P = M.best(c), hi = P.R * 1.3, lo = 0;
    card(g, B.x, B.y, B.w, B.h);
    const X = a => B.x + l + (B.w - l - r) * (a - 10) / 70, Y = v => B.y + B.h - pb - (B.h - pt - pb) * (v - lo) / (hi - lo);
    pen.text(g, small ? '거리' : '날아간 거리', B.x + (small ? 8 : 14), B.y + (small ? 13 : 21), px, {al: 'left', halo: 0, c: WAY, w: 600});
    pen.line(g, [[X(10), Y(0)], [X(80), Y(0)]], '#8b97a2', 1.8);
    for (const a of small ? [30, 60] : [15, 30, 45, 60, 75]) pen.text(g, `${a}°`, X(a), Y(0) + (small ? 12 : 17), px, {halo: 0, c: C.soft});
    const cv = [];
    for (let a = 15; a <= max(15.5, now); a += 1) cv.push([X(a), Y(M.fly(c, a).R)]);
    pen.line(g, cv, WAY, small ? 2.4 : 3.6);
    if (now >= P.th) { pen.line(g, [[X(P.th), Y(P.R)], [X(P.th), Y(0)]], BEST, 1.8, [4, 4]); pen.dot(g, X(P.th), Y(P.R), small ? 4.4 : 7, BEST); pen.chip(g, `${num(P.th)}°`, X(P.th) + (small ? 6 : 0), Y(P.R) + (small ? 26 : 40), small ? 13 : 16, {c: BEST}); }
    else pen.dot(g, X(now), Y(M.fly(c, now).R), small ? 4 : 6, WAY);
  };
  /* 셔틀콕과 진공, 야구공의 가장 먼 길 */
  const cock = (g, x, y, z, a) => { g.save(); g.translate(x, y); g.rotate(a); pen.area(g, [[-.2 * z, -.25 * z], [-1.5 * z, -.8 * z], [-1.5 * z, .8 * z], [-.2 * z, .25 * z]], '#fdfdfb'); for (let i = -2; i <= 2; i++) pen.line(g, [[-.2 * z, i * .1 * z], [-1.5 * z, i * .38 * z]], '#aab4bd', max(.8, z * .07)); pen.line(g, [[-.85 * z, -.5 * z], [-.85 * z, .5 * z]], '#c44a3d', max(1, z * .12)); pen.dot(g, 0, 0, .36 * z, '#efe6d2'); g.restore(); };
  const trioFar = (g, w, h, m) => {
    const {A, small, fs} = m, x1 = small ? w : A.tx || w, gap = small ? 6 : 14, W = (x1 - gap * 4) / 3, y0 = A.y0 + (small ? 0 : 12), H = h - y0 - (small ? 8 : 30), on = still ? 9 : m.t / 1.3;
    [['진공', 0, '#4f5c68', 1], ['야구공', 1, WAY, 1], ['셔틀콕', 26.2, L60, .002]].forEach(([t, c, col], i) => {
      const x0 = gap + i * (W + gap), yb = y0 + H - (small ? 42 : 74), P = M.best(c), k = (W - (small ? 26 : 50)) / 163, z = i === 2 ? (W - (small ? 26 : 50)) / 15.5 : i === 1 ? (W - (small ? 26 : 50)) / 104 : k, gx = x0 + (small ? 11 : 22);
      card(g, x0, y0, W, H);
      g.save(); g.beginPath(); g.roundRect(x0, y0, W, H, 12); g.clip();
      pen.fade(g, x0, y0, W, yb - y0, '#d6e9f8', '#f7fbfe'); pen.box(g, x0, yb, W, small ? 5 : 8, 0, '#8cc070');
      const L = {X: v => gx + v * z, Y: v => yb - v * z};
      for (let a = 15; a <= 75; a += small ? 15 : 10) { const F = M.fly(c, a, M.V, i === 2 ? .005 : .01); pen.line(g, trace(L, F, 0, F.T, 40), 'rgba(80,100,120,.26)', small ? 1 : 1.6); }
      if (on > i * .8 + .5) {
        const F = M.fly(c, P.th, M.V, i === 2 ? .005 : .01), a = small ? 24 : 50;
        pen.line(g, trace(L, F, 0, F.T, 80), col, small ? 2.8 : 4.6);
        pen.line(g, [[gx, yb], [gx + a * 1.25 * cos(P.th * RAD), yb - a * 1.25 * sin(P.th * RAD)]], TH, small ? 1.8 : 2.4, [5, 4]); arc(g, gx, yb, a, 0, -P.th * RAD, TH, small ? 1.8 : 2.6);
        pen.text(g, `${num(P.th)}°`, x0 + W / 2, yb + (small ? 20 : 36), small ? 19 : 28, {halo: 0, c: TH, w: 600});
        const tt = still ? F.T * .7 : (m.t * (i === 2 ? .8 : 1.6)) % (F.T + 1), p = F.at(min(tt, F.T));
        i === 2 ? cock(g, L.X(p.x), L.Y(p.y), small ? 7 : 13, atan2(-p.vy, p.vx)) : ball(g, L.X(p.x), L.Y(p.y), small ? 4 : 7.5, 1, i ? '' : '#8c99a5');
      }
      pen.text(g, t, x0 + W / 2, y0 + (small ? 15 : 28), fs + (small ? 0 : 2), {halo: 0, c: col, w: 600});
      if (small) pen.text(g, `${num(P.R)} m`, x0 + W / 2, y0 + 33, 13, {halo: 0, c: C.soft});
      else {
        const q = M.drag(M.V, c) / (M.M * M.G), yo = y0 + 82;
        i === 2 ? cock(g, x0 + W / 2 + 16, yo, 28, 0) : ball(g, x0 + W / 2, yo, 21, 1, i ? '' : '#a9b4be');
        pen.text(g, i ? `쏜 직후 저항은 무게의 ${q < 2 ? num(q, 1) : num(q)}배` : '저항이 없어요', x0 + W / 2, yo + 44, 15, {halo: 0, c: AIR, w: 600});
        pen.text(g, `${num(P.R)} m를 가요`, x0 + W / 2, yo + 68, 15, {halo: 0, c: C.soft});
      }
      g.restore();
    });
    if (!small) pen.text(g, '그림마다 크기를 맞춰 그렸어요', x1 - gap - 4, h - 14, 14, {al: 'right', c: '#2d5229', hc: 'rgba(200,228,184,.9)'});
  };
  /* 길의 길이에 따라 남는 가로 속력 */
  const decay = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x1 = small ? w : A.tx || w, B = {x: small ? 6 : 24, y: A.y0 + (small ? 0 : 12), w: x1 - (small ? 12 : 46), h: h - A.y0 - (small ? 8 : 42)}, px = small ? 13 : 15, l = small ? 42 : 66, r = small ? 14 : 30, pt = small ? 26 : 46, pb = small ? 34 : 54, top = ui.far ? 220 : 140;
    card(g, B.x, B.y, B.w, B.h);
    const X = s => B.x + l + (B.w - l - r) * s / top, Y = v => B.y + B.h - pb - (B.h - pt - pb) * v / 108, n = floor((still ? 99 : m.t / .32));
    pen.text(g, small ? '남은 가로 속력' : '처음의 몇 %가 남았나 (가로 속력)', B.x + (small ? 8 : 16), B.y + (small ? 13 : 23), px, {al: 'left', halo: 0, c: KEEP, w: 600});
    pen.text(g, '지나온 길 (m)', B.x + B.w - (small ? 8 : 16), B.y + B.h - (small ? 9 : 15), px, {al: 'right', halo: 0, c: LEN, w: 600});
    for (const v of [25, 50, 75, 100]) { pen.line(g, [[X(0), Y(v)], [X(top), Y(v)]], '#edf1f4', 1.2); pen.text(g, `${v}%`, X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    const d = 10;
    for (let i = 0; i * d < top && i <= n; i++) { const v = 100 * M.keep(i * d); pen.box(g, X(i * d) + 1, Y(v), max(1, X(d) - X(0) - 2), Y(0) - Y(v), 2, i % 10 === 0 ? 'rgba(160,58,148,.5)' : 'rgba(160,58,148,.17)'); }
    for (let a = 50; a <= top; a += 50) pen.text(g, `${a}`, X(a), Y(0) + (small ? 11 : 17), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(0)], [X(top), Y(0)]], '#8b97a2', 1.8);
    pen.line(g, Array.from({length: 61}, (_, i) => [X(min(top, n * d) * i / 60), Y(100 * M.keep(min(top, n * d) * i / 60))]), KEEP, small ? 2.6 : 4);
    if (ui.far) {
      const p = (a, t, c) => { const v = 100 * M.keep(a); pen.line(g, [[X(a), Y(v)], [X(a), Y(0)]], c, 1.8, [4, 4]); pen.dot(g, X(a), Y(v), small ? 4.6 : 8, c); pen.chip(g, t, X(a) + (small ? 4 : 8), Y(v) - (small ? 14 : 24), fs, {c, W: B.x + B.w}); };
      if (n > 9) p(100, '56%', KEEP);
      if (n > 19) p(200, ui.far === 2 ? '31%' : '?', KEEP);
      return;
    }
    [[30, L30], [60, L60]].forEach(([a, c]) => { const F = M.fly(1, a), v = 100 * F.keep; if (n * d < F.L) return; pen.line(g, [[X(F.L), Y(v)], [X(F.L), Y(0)]], c, small ? 2 : 3, [5, 4]); pen.dot(g, X(F.L), Y(v), small ? 5 : 8.5, c); pen.chip(g, `${a}도: ${num(v)}%`, X(F.L) + (a < 45 ? (small ? 8 : 0) : 0), Y(v) - (a < 45 ? (small ? 30 : 52) : (small ? 14 : 24)), small ? 13 : 16, {al: a < 45 ? 'right' : 'center', c, W: B.x + B.w}); });
  };
  const far = {
    k: '먼 각', nick: '가장 먼 각', say: 'r',
    s: {th: 60, c: 1}, b: {th: 30, c: 1}, act: 'th', cols: '1fr .95fr .95fr 1.3fr',
    n: {
      th: {i: 1, at: [0, 0], n: '던진 각', u: '도', min: 15, max: 75, step: 1, x0: 0, c: TH, tag: () => ''},
      c: {i: 1, at: [0, 1], n: '저항의 크기', un: s => (s.c < .01 ? '' : '배'), min: 0, max: 4, step: .5, fmt: CN, c: AIR, tag: () => ''},
      L: {at: [1, 0], n: '지나온 길', u: 'm', c: LEN, f: s => FL(s).L, e: s => `${tint(TIME, num(T1(s), 1) + '초')} 동안`},
      p: {at: [2, 0], n: '남은 가로 속력', u: '%', c: KEEP, f: s => 100 * FL(s).keep, e: s => (s.c < .01 ? '줄지 않아요' : `e<sup>−${num(FL(s).L)} ÷ ${num(M.FAR / s.c)}</sup>`), tag: () => '', lo: () => 0, hi: () => 108},
      B: {at: [2, 1], n: '가장 먼 각', u: '도', d: 0, c: BEST, f: s => PK(s).th, e: s => `이때 ${num(PK(s).R)} m`, tag: () => ''},
      R: {at: [3, .5], n: '날아간 거리', u: 'm', c: WAY, f: R1, e: s => `진공 ${num(M.vacuum(s.th))} m의 ${num(100 * R1(s) / M.vacuum(s.th))}%`},
    },
    l: [['th', 'L', '높이 뜰수록 길어요'], ['L', 'p', '길 1 m마다 같은 비율로'], ['c', 'p'], ['c', 'B', '클수록 낮아져요'], ['p', 'R'], ['B', 'R', '가까울수록 멀리']],
    steps: [
      {
        k: '예상', h: '30도와 60도로 쏘면<br>공기 속에서는 누가 멀리 갈까요?', p: '진공에서는 둘 다 똑같이 139 m를 가요. 이번에는 공기 속에서 야구공을 40 m/s로 쏘아요.',
        s: {th: 60, c: 1}, b: {th: 30, c: 1}, show: [], fix: 1, ui: {duel: 1, wait: 1, xr: 150, yr: 62}, ask: ['30도가 더 멀리', '60도가 더 멀리', '여전히 똑같다'],
        a: {h: '30도로 쏜 공이<br>10 m 더 멀리 가요', show: ['R'], ui: {duel: 1, xr: 150, yr: 62}, p: ['맞아요. 60도로 쏜 공은 오래 떠 있지만 잃는 것도 많아요. 무엇을 더 잃었을까요?', '오래 떠 있으니 멀리 갈 것 같지요. 그런데 떠 있는 내내 저항도 받아요. 60도가 더 많이 잃었어요.', '진공에서는 그래요. 공기 속에서는 60도로 쏜 공이 더 많이 잃어요.']},
        go: '왜 60도가 더 잃을까요?',
      },
      {
        k: '길이', h: '길을 실처럼 펴 보면<br>60도 쪽이 훨씬 길어요', p: '떨어진 곳은 더 가까운데 지나온 길은 124 m예요. 30도는 98 m예요. 공기를 헤치고 간 길이 길수록 저항을 오래 받아요.',
        s: {th: 60, c: 1}, b: {th: 30, c: 1}, show: ['L', 'R'], lit: ['th', 'L'], fix: 1, ui: {roll: 1, xr: 132, yr: 45, gb: [70, 128]},
      },
      {
        k: '남은 속력', h: '길 100 m를 지날 때마다<br>가로 속력이 56%로 줄어요', p: '빠르면 저항이 크지만 그만큼 길도 빨리 지나가요. 그래서 같은 길이마다 잃는 비율이 늘 같아요. 60도로 쏜 공은 가로 속력이 48%만 남아요.',
        s: {th: 60, c: 1}, b: {th: 30, c: 1}, show: ['L', 'p', 'R'], lit: ['L', 'p'], fix: 1, ui: {decay: 1},
      },
      {
        k: '모두 쏘기', h: '각을 모두 바꿔 쏘아 보면<br>41도가 가장 멀리 가요', p: '높은 각은 길이 길어서 손해예요. 그래서 45도보다 조금 낮은 쪽이 이겨요. 꼭대기 근처에서는 거리 차이가 작아요. 45도와는 1 m도 차이 나지 않아요.',
        s: {th: 41, c: 1}, b: {th: 45, c: 1}, lit: ['th', 'R', 'B'], fix: 1, ui: {fan: 1, sweep: 1, yr: 55},
      },
      {
        k: '셔틀콕', h: '저항이 클수록<br>가장 먼 각이 작아져요', p: '셔틀콕은 가볍고 넓어서 같은 속력에서 무게에 비해 야구공의 26배쯤 되는 저항을 받아요. 40 m/s로 쳐도 14 m밖에 못 가고, 29도가 가장 멀어요.',
        s: {th: 41, c: 1}, b: {th: 41, c: 1}, show: ['L', 'p', 'R', 'B'], lit: ['c', 'B'], fix: 1, ui: {three: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const P = PK(s); return s.c < .01 ? '저항이 없으면<br>45도가 가장 멀어요' : abs(s.th - P.th) < .7 ? `지금 저항에서는<br>${deg(P.th)}가 가장 멀어요` : `${s.th > P.th ? '너무 높아요' : '너무 낮아요'}.<br>가장 먼 각은 ${deg(P.th)}예요`; }, p: '빨간 길이 지금 저항에서 가장 먼 길이에요. 공이 무거우면 저항이 작은 것과 같고, 가볍거나 크면 저항이 큰 것과 같아요. <b>가속도 = g − (k/m) × 속력 × 속도</b>',
        s: {th: 55, c: 3}, b: {th: 55, c: 1}, act: 'c', ui: {fan: 1, free: 1, k: 1, yr: 55},
      },
      {
        k: '문제', tasks: [
          {
            h: '길 200 m를 날아간 공의<br>가로 속력은 몇 % 남았을까요?', p: '이 야구공은 길 100 m를 지날 때마다 가로 속력이 56%로 줄어요.',
            s: {th: 41, c: 1}, b: {th: 41, c: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {decay: 1, far: 1}, after: {far: 2}, ask: ['약 31%', '약 28%', '약 12%'], ok: 0,
            yes: '맞았어요. 약 31%예요', yp: '같은 길이마다 같은 비율로 줄어요. 0.56 × 0.56 = 0.31이에요. 처음의 56%에서 다시 56%만 남는 거예요.',
            why: ['', '56%를 반으로 나눈 값이에요. 줄어드는 비율은 절반이 아니라 56%예요.', '100 m마다 44%씩 빼서 구한 값이에요. 줄어든 뒤의 속력에서 다시 56%가 남아요.'],
          },
          {
            h: '크기는 같고 2배 무거운 공이면<br>가장 먼 각은 어떻게 될까요?', p: '145 g 야구공은 41도였어요. 같은 40 m/s로 쏘아요.',
            s: {th: 41, c: .5}, b: {th: 41, c: 1}, act: 'c', show: [], lit: [], keep: 1, fix: 1, ui: {fan: 1, blank: 1, yr: 55}, after: {blank: 0, heavy: 1}, ask: ['41도보다 작아진다', '41도 그대로다', '45도에 가까워진다'], ok: 2,
            yes: '맞았어요. 약 43도가 돼요', yp: '저항은 그대로인데 질량이 2배라 속도가 절반만 바뀌어요. 저항이 절반인 것과 같아서 진공의 45도에 가까워져요. 거리도 119 m로 늘어요.',
            why: ['무거우면 저항 때문에 바뀌는 속도가 작아요. 진공에 더 가까운 셈이에요.', '저항의 크기는 같지만 가속도는 힘을 질량으로 나눈 값이에요.', ''],
          },
          {
            h: '92 m 앞의 4 m 담장을<br>넘겨 보세요', p: '공기 속에서 40 m/s로 쏘아요. 각만 바꿀 수 있어요.',
            s: {th: 25, c: 1}, b: {th: 25, c: 1}, show: [], fix: ['c'], ui: {fence: 92, wait: 1, k: 1, xr: 108, yr: 44}, btn: '쏘기', throw: m => T1(m.s) / 1.5 + .25, after: {wait: 0, k: 0},
            ok: m => over(m.s), yes: ({s}) => `넘겼어요. ${num(s.th)}도예요`, yp: '37도에서 48도 사이면 넘어가요. 가장 먼 41도도 97 m라서 아슬아슬해요. 실제 야구공은 뒤로 돌면 떠오르는 힘을 받아 더 멀리 가요.',
            no: ({s}) => { const F = FL(s); return F.R < 92 ? `${num(F.R)} m에 떨어졌어요. ${s.th < 41 ? '각을 더 키워 보세요.' : '너무 높아요. 각을 줄여 보세요.'}` : `담장에 맞았어요. ${s.th < 41 ? '조금 더 높이 쏘아 보세요.' : '조금 더 낮게 쏘아 보세요.'}`; },
          },
        ],
      },
    ],
    knobs(m) { return arch.knobs(m); },
    pull(m, id, x, y) { arch.pull(m, id, x, y); },
    touch(m) { m.t = 0; },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, G = geo(m), {X, Y, yb, k, r} = G, F = FL(s), tx = small ? w : A.tx || w;
      park(g, w, h, m, G);
      if (ui.decay) return decay(g, w, h, m);
      if (ui.three) return trioFar(g, w, h, m);
      const grip = () => { if (!ui.k) return; const K = arch.knobs(m)[0], q = small ? 50 : 96; pen.line(g, [[G.x0, yb], [K.x, K.y]], 'rgba(138,97,0,.6)', 2, [5, 5]); arc(g, G.x0, yb, q * .62, 0, -s.th * RAD, TH, small ? 2 : 3); pen.knob(g, K.x, K.y, TH, -s.th * RAD + PI / 2, m.hot === 'th' || m.hold === 'th', small ? 11 : 14); pen.chip(g, `${num(s.th)}°`, K.x + (small ? 15 : 24), K.y - (small ? 10 : 12), fs, {al: 'left', c: TH, W: w}); };
      if (ui.duel) {
        const c = ui.wait ? 0 : 1, a = M.fly(c, 30), e = M.fly(c, 60), t = run(m, e.T, 1.5, 2);
        marks(g, m, G, 140);
        for (const [q, th, col] of [[a, 30, L30], [e, 60, L60]]) {
          if (c) pen.line(g, trace(G, M.fly(0, th)), 'rgba(90,104,118,.4)', small ? 1.4 : 2, [6, 6]);
          pen.line(g, trace(G, q), c ? col + '40' : 'rgba(90,104,118,.65)', small ? 2 : 3, c ? null : [7, 6]);
          if (c) { pen.line(g, trace(G, q, 0, max(.02, min(t, q.T))), col, small ? 3 : 5); const p = q.at(t); ball(g, X(p.x), Y(p.y), r * 1.1); if (t >= q.T || still) { pen.line(g, [[X(q.R), yb], [X(q.R), yb + (small ? 8 : 12)]], col, 3); pen.chip(g, `${num(q.R)} m`, X(q.R) + (th > 45 ? -1 : 1) * (small ? 4 : 6), yb + (small ? 21 : 32), fs, {al: th > 45 ? 'right' : 'left', c: col, W: w}); } }
          pen.chip(g, `${th}도`, X(q.top.x) + (c ? 0 : 0), Y(q.top.y) - (small ? 13 : 20), fs, {c: c ? col : '#4f5c68', W: w});
        }
        if (!c) pen.chip(g, '진공에서는 둘 다 139 m', min(X(139), w - 6), yb - (small ? 14 : 28), small ? 13 : 16, {al: 'right', c: '#4f5c68', W: tx}); 
        gun(g, m, G, c ? 45 : 30);
        return;
      }
      if (ui.roll) {
        const q = still ? 1 : (z => (z < 2.2 ? 0 : z < 4 ? ease((z - 2.2) / 1.8) : z < 8 ? 1 : 0))(m.t % 8.6);
        [[30, L30, small ? 20 : 36], [60, L60, small ? 47 : 84]].forEach(([th, col, dy]) => {
          const S = M.fly(1, th), y = yb + dy;
          pen.line(g, trace(G, S), col + (q ? '55' : ''), small ? 2.4 : 4);
          if (q) pen.line(g, thread(G, S, q, y), col, small ? 3.4 : 6);
          if (q === 1) { pen.span(g, X(0), y, X(S.L), y, col, small ? 3 : 5, small ? 5 : 9); pen.chip(g, `${th}도 ${num(S.L)} m`, X(S.L * .5), y, fs, {c: col, W: w}); }
          pen.chip(g, `${th}도`, X(S.top.x), Y(S.top.y) - (small ? 12 : 20), fs, {c: col, W: w});
          pen.dot(g, X(S.R), yb, small ? 3.6 : 6, col);
        });
        gun(g, m, G, 45);
        return;
      }
      if (ui.fence) {
        marks(g, m, G, 100);
        const x = X(ui.fence), H = 4 * k, z = small ? 5 : 9, t = m.hold ? 0 : run(m, F.T, 1.5), hit = over(s) || F.R < ui.fence;
        const tf = hit ? F.T : F.row.find(p => p.x >= ui.fence).t, q = min(t, tf), p = F.at(q);
        pen.area(g, [[x - z * .4, yb + z], [x + z * 1.4, yb - z * .3], [x + z * 1.4, yb - H - z * .3], [x - z * .4, yb - H + z]], '#2f7a55'); pen.line(g, [[x - z * .4, yb - H + z], [x + z * 1.4, yb - H - z * .3]], '#f2c53d', small ? 2.4 : 4);
        pen.chip(g, small ? '4 m' : '담장 4 m', x + (small ? 0 : 6), yb - H - (small ? 14 : 24), fs, {c: '#2f7a55', W: w});
        pen.span(g, X(0), yb + (small ? 25 : 42), x, yb + (small ? 25 : 42), '#2d5229', small ? 2 : 3, small ? 4 : 6); pen.chip(g, '92 m', X(46), yb + (small ? 25 : 42), fs, {c: '#2d5229'});
        if (ui.wait === 0) { pen.line(g, trace(G, F, 0, max(.02, q)), WAY, small ? 3 : 5); ball(g, X(p.x), Y(p.y), r * 1.1); if (t >= tf && F.R < ui.fence) flag(g, m, G, F.R, `${num(F.R)} m`, WAY); }
        gun(g, m, G, s.th); grip();
        return;
      }
      /* 부채꼴로 모두 쏘기 */
      const now = ui.sweep && !still ? min(75, 15 + (m.t % 7.4) * 13) : 75, B = {w: small ? 118 : 238, h: small ? 108 : 178}; B.x = tx - B.w - (small ? 6 : 22); B.y = A.y0 + (small ? 0 : 8);
      const c = ui.blank ? b.c : s.c;
      marks(g, m, G, small ? 160 : 160);
      if (ui.heavy) pen.line(g, trace(G, M.fly(1, 41)), 'rgba(80,96,112,.7)', small ? 2 : 3, [7, 6]);
      const P = spray(g, m, G, c, now);
      if (ui.sweep) { const S = M.fly(c, round(now)); if (now < 75) pen.line(g, trace(G, S), WAY, small ? 3 : 4.5); gun(g, m, G, now < 75 ? now : P.th); }
      if (now >= P.th) pen.chip(g, `${num(P.th)}도, ${num(P.R)} m`, X(P.R), yb + (small ? 24 : 40), fs, {c: BEST, W: tx});
      if (ui.free) {
        const t = m.hold ? 0 : run(m, F.T, 1.5), p = F.at(t);
        pen.line(g, trace(G, F), WAY, small ? 2.8 : 4.4); ball(g, X(p.x), Y(p.y), r * 1.05);
        if (abs(F.R - P.R) * k > (small ? 6 : 10)) pen.chip(g, `${num(F.R)} m`, X(F.R) - (small ? 4 : 8), yb - (small ? 14 : 24), small ? 13 : 16, {al: 'right', c: WAY});
      }
      if (!ui.sweep) gun(g, m, G, ui.free ? s.th : P.th);
      if (!ui.blank) hill(g, m, B, c, now);
      if (ui.free) { const px = small ? 13 : 15, l = small ? 10 : 20, rr = small ? 12 : 22, pt = small ? 26 : 42, pb = small ? 24 : 34; pen.dot(g, B.x + l + (B.w - l - rr) * (s.th - 10) / 70, B.y + B.h - pb - (B.h - pt - pb) * F.R / (P.R * 1.3), small ? 4.4 : 7, WAY); }
      grip();
    },
  };
  const over = s => { const F = M.fly(s.c, s.th), p = F.row.find(q => q.x >= 92); return !!p && p.y > 4; };
  Flow.add('G1-02', {parts: [arch, far]});
})();
