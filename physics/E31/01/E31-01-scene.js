/* E31-01 확률 파동: 두 틈에 전자를 하나씩 보내 어디에 찍힐지 내기하고, 어느 틈으로 지나는지 지켜본다.
   위에서부터 확률 곡선, 앞에서 본 스크린, 위에서 내려다본 두 틈과 전자총. 가로 자리가 서로 맞는다. 무늬는 크게 넓혀 그렸다. 계산은 E31-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.E31_01;
  const {min, max, abs, round, floor, sqrt, PI, sin, hypot} = Math;
  const SPOT = C.blue, SPOTL = '35,96,196', SLIT = '#c2542b', WAVE = C.plum, WAVEL = '160,58,148', CHANCE = C.green, MANY = '#46596a', HIT = C.orange, HITT = C.orangeT, NIGHT = '#131c27', GLOW = '255,232,170';
  const big = v => round(v).toLocaleString('en-US');
  const NN = s => (abs(s.q - round(s.q)) < 1e-6 ? M.count(round(s.q)) : 10 ** (s.q / 3)), I = s => M.power(s.y, s.W ? 1 : 0), P = s => M.prob(s.y, s.W ? 1 : 0) * 100, CC = s => NN(s) * P(s) / 100;

  /* ── 미리 뽑아 둔 전자 1만 개: 두 틈일 때의 자리 a, 왼쪽 틈만일 때 b, 어느 틈인지 들켰을 때 k(왼쪽 틈 L), 들킬 운 r ── */
  let pool = null;
  const shots = () => {
    if (pool) return pool;
    const d = M.dice(2352), n = 10000;
    pool = Array.from({length: n}, () => { const u = d(), v = d(), y = d(), r = d(), L = d() < .5; const b = M.place(u, 1); return {a: M.place(v, 0), b, k: L ? b : -b, L, y, r}; });
    return pool;
  };
  const tally = (y, W, n, from = 0) => { const p = shots(), f = W ? 'b' : 'a'; let k = 0; for (let i = from; i < from + n; i++) if (abs(p[i % p.length][f] - y) <= M.BIN / 2) k++; return k; };

  /* ── 자리 ── */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 26), W = x1 - x0, cx = (x0 + x1) / 2, k = W / 80;
    const top = A.y0 + (small ? 0 : 6), H = h - top - (small ? 6 : 14), u = m.ui, cv = u.cv || u.sort || u.turn > 1, hc = cv ? H * .25 : small ? 25 : 46, hp = H * (cv ? .33 : small ? .42 : .43), py = top + hc + (small ? 3 : 5), pb = py + hp;
    const plate = pb + (h - pb) * (small ? .56 : .56), F = 10 * k, d = F * (small ? 1 : .92), L = plate - pb, lam = hypot(F + d / 2, L) - hypot(F - d / 2, L);
    return {x0, x1, W, cx, k, top, hc, hp, base: top + hc, py, pb, plate, F, d, L, lam, X: x => cx + x * k, S: [cx - d / 2, cx + d / 2], gun: plate + (small ? 16 : 38)};
  };
  const room = (g, w, h, m) => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, '#f3effa', '#fcfbff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  /* 전자총: 위를 보고 있다. 앞 끝이 (x, y) */
  const gun = (g, x, y, s) => {
    const c = g.createLinearGradient(x - 20 * s, 0, x + 20 * s, 0);
    c.addColorStop(0, '#9aa9b6'); c.addColorStop(.45, '#e6edf2'); c.addColorStop(1, '#8696a4');
    pen.box(g, x - 12 * s, y, 24 * s, 20 * s, 3 * s, c);
    pen.box(g, x - 20 * s, y + 16 * s, 40 * s, 52 * s, 7 * s, c);
    pen.box(g, x - 20 * s, y + 40 * s, 40 * s, 8 * s, 2 * s, '#c2542b');
    pen.box(g, x - 14 * s, y, 28 * s, 5 * s, 2 * s, '#5d6b77');
  };
  const elec = (g, x, y, r) => { pen.ball(g, x, y, r, '#2f6fd0'); if (r > 5) pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); };

  /* 틈에서 퍼지는 확률 파동. on: 열린 틈 [왼쪽, 오른쪽] 의 진하기, R0 이 있으면 그만큼만 퍼진 물결 */
  const waves = (g, m, G, on, R0) => {
    const {small} = m, {S, plate, pb, lam, L, x0, x1} = G, t = still ? .4 : m.mem.t || 0, far = hypot(G.W / 2, L);
    g.save();
    g.beginPath(); g.rect(x0, pb + (small ? 2 : 4), x1 - x0, L - (small ? 4 : 9)); g.clip();
    S.forEach((a, i) => {
      if (!on[i]) return;
      const c = i ? '160,58,148' : '90,80,190';
      const ring = (R, al) => { if (R < 1) return; g.beginPath(); g.arc(a, plate, R, PI, 2 * PI); g.strokeStyle = `rgba(${c},${al})`; g.lineWidth = max(1.6, lam * .3); g.setLineDash([]); g.stroke(); };
      if (R0 != null) { for (const [o, al] of [[0, .5], [-1, .34], [-2, .2]]) ring(R0 + o * lam, al * on[i]); return; }
      for (let R = (t * (small ? 16 : 26)) % lam; R < far; R += lam) ring(R, on[i] * clamp(.62 - R / far * .5, .12, .6));
    });
    g.restore();
  };
  const plateBar = (g, m, G, shut) => {   // shut: 0 둘 다 열림, 1 오른쪽 막음, 2 왼쪽 막음
    const {small} = m, {x0, x1, S, plate} = G, t = small ? 6 : 11, a = small ? 5 : 8, bar = (u, v) => { pen.box(g, u, plate - t / 2, v - u, t, 2, '#5f6e7b'); pen.box(g, u, plate - t / 2, v - u, t * .35, 2, '#8494a1'); };
    bar(G.cx - G.W * .36, S[0] - a / 2); bar(S[0] + a / 2, S[1] - a / 2); bar(S[1] + a / 2, G.cx + G.W * .36);
    if (shut) { const x = S[shut === 1 ? 1 : 0], q = shut === 1 ? 1 : -1; pen.box(g, x - (small ? 11 : 20), plate + t / 2 - 1, small ? 22 : 40, small ? 6 : 11, 2, SLIT); pen.chip(g, '막음', x + q * (small ? 15 : 28), plate + (small ? 10 : 17), small ? 13 : 15, {al: q > 0 ? 'left' : 'right', c: SLIT, W: m.w}); }
  };
  /* 앞에서 본 스크린. list 는 [자리 mm, 0~1, 색] 을 주는 함수의 결과 묶음 {c, p: [[x, y]…]} */
  const screen = (g, m, G, sets, o = {}) => {
    const {small} = m, {x0, W, py, hp, X} = G;
    g.save(); g.shadowColor = 'rgba(40,30,80,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.box(g, x0, py, W, hp, small ? 5 : 9, NIGHT); g.restore();
    g.save(); g.beginPath(); g.roundRect(x0, py, W, hp, small ? 5 : 9); g.clip();
    for (const {c, p, z, y0 = py, h = hp} of sets) { g.fillStyle = c; for (const [x, y] of p) g.fillRect(X(x) - z / 2, y0 + 5 + y * (h - 10) - z / 2, z, z); }
    if (o.mid) { g.fillStyle = '#f7f5fc'; g.fillRect(x0, py + hp / 2 - 1.5, W, 3); }
    g.restore();
  };
  const size = (n, small) => (n <= 20 ? (small ? 3.4 : 5.4) : n <= 200 ? (small ? 2.4 : 3.6) : n <= 2000 ? (small ? 1.7 : 2.5) : small ? 1.2 : 1.9);
  const veil = n => (n <= 200 ? 1 : n <= 2000 ? .85 : small4(n));
  const small4 = n => clamp(.85 - (n - 2000) / 26000, .5, .85);
  const spark = (g, x, y, k, small) => { pen.dot(g, x, y, (small ? 7 : 13) * (.5 + k), `rgba(${GLOW},${.4 * k})`); pen.dot(g, x, y, small ? 3 : 4.6, '#fff'); };

  /* 확률 곡선. f(x) 는 1 mm 에 찍힐 확률 */
  const curve = (g, m, G, f, top, o = {}) => {
    const {small} = m, {X, base, hc} = G, Y = v => base - v / top * (hc - (small ? 13 : 24)), N = small ? 160 : 260, pts = Array.from({length: N + 1}, (_, i) => { const x = -40 + 80 * i / N; return [X(x), Y(f(x))]; });
    pen.area(g, [[X(-40), base], ...pts, [X(40), base]], o.fill || `rgba(${WAVEL},.13)`);
    pen.line(g, [[X(-40), base], [X(40), base]], '#c9c2da', 1.4);
    if (o.bin != null) { const a = max(-40, o.bin - M.BIN / 2), b = min(40, o.bin + M.BIN / 2), q = []; for (let i = 0; i <= 20; i++) { const x = mix(a, b, i / 20); q.push([X(x), Y(f(x))]); } pen.area(g, [[X(a), base], ...q, [X(b), base]], 'rgba(31,127,76,.62)'); }
    if (o.line !== 0) pen.line(g, pts, o.c || WAVE, small ? 2.2 : 3.4);
    return Y;
  };
  const band = (g, m, G, y, o = {}) => {
    const {small} = m, {X, k, py, hp} = G, a = X(y - M.BIN / 2), wd = M.BIN * k;
    g.fillStyle = `rgba(90,150,255,${o.a || .2})`; g.fillRect(a, py, wd, hp);
    for (const x of [a, a + wd]) pen.line(g, [[x, py], [x, py + hp]], '#8dbbff', small ? 1.4 : 2);
  };
  const views = (g, m, G) => {
    if (m.small) return;
    pen.text(g, '앞에서 본 스크린', G.x0 + 14, G.py + 17, 14, {al: 'left', halo: 5, hc: NIGHT, c: 'rgba(255,255,255,.8)'});
    pen.text(g, '위에서 본 모습', G.x0 + 4, G.plate + 34, 14, {al: 'left', halo: 0, c: C.soft});
  };
  /* 예상과 실제를 견주는 작은 판 */
  const board = (g, m, G, want, got, n) => {
    const {small, w, h} = m, W = small ? 122 : 232, H = small ? 50 : 92, x = w - W - (small ? 6 : 26), y = h - H - (small ? 5 : 14), top = max(want, got, 1) * 1.06, px = small ? 13 : 15;
    g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, W, H, small ? 7 : 11, 'rgba(255,255,255,.97)'); g.restore();
    [['예상', want, CHANCE], ['실제', got, HIT]].forEach(([t, v, c], i) => {
      const Y = y + H * (small ? .28 : .3) + i * H * .43, X0 = x + (small ? 36 : 54), L = W - (small ? 78 : 118);
      pen.text(g, t, x + (small ? 7 : 14), Y, px, {al: 'left', halo: 0, w: 600});
      pen.box(g, X0, Y - (small ? 5 : 8), max(1, L * v / top), small ? 10 : 16, 3, c);
      pen.text(g, i ? big(v) : v < 10 ? num(v, 1) : big(v), x + W - (small ? 6 : 12), Y, px, {al: 'right', halo: 0, w: 600, c: i ? HITT : CHANCE});
    });
    return n;
  };

  /* ── 1. 하나씩 ── */
  const ONE = 1.9, BET = 1.05;
  const one = {
    k: '하나씩', nick: '하나씩 보낸 전자', s: {y: 0, W: 0, q: 9}, b: {y: 0, W: 0, q: 9}, act: 'y', cols: '1.1fr 1.05fr 1.1fr 1fr',
    n: {
      y: {i: 1, at: [0, 0], n: '내기를 건 자리', u: 'mm', min: -30, max: 30, step: 1, x0: -30, c: SPOT, fmt: v => (abs(v) < .5 ? '한가운데' : num(abs(v))), un: s => (abs(s.y) < .5 ? '' : s.y < 0 ? 'mm 왼쪽' : 'mm 오른쪽'), tag: () => ''},
      W: {i: 1, at: [0, 1], n: '열린 틈', opts: ['둘 다', '왼쪽만'], c: SLIT},
      I: {at: [1, .5], n: '확률 파동의 세기', u: '%', c: WAVE, f: I, tag: () => '', hi: () => 108, e: () => '가장 센 곳을 100%로 봐요'},
      P: {at: [2, 0], n: '이 칸에 찍힐 확률', u: '%', d: 1, c: CHANCE, f: P, tag: () => '', e: () => '칸에 걸린 곡선 아래의 넓이'},
      q: {i: 1, at: [2, 1], n: '보낸 전자', u: '개', min: 0, max: 12, step: 1, x0: 0, c: MANY, fmt: v => big(M.count(round(v))), tag: () => ''},
      C: {at: [3, .5], n: '이 칸에 찍힐 전자', u: '개쯤', c: HIT, t: HITT, f: CC, fmt: v => (v < 10 ? num(v, 1) : big(v)), tag: () => '', e: s => `${tint(MANY, big(NN(s)) + '개')} × ${tint(CHANCE, num(P(s), 1) + ' %')}`},
    },
    l: [['y', 'I'], ['W', 'I'], ['I', 'P', '셀수록 자주'], ['P', 'C'], ['q', 'C', '많이 보낼수록']],
    enter(m, st) { Object.assign(m.mem, {t: m.mem.t || 0, c: 0, n: 0, hit: 0, last: -1}); if (still && st.ui && st.ui.bet) { m.mem.n = 20; m.mem.hit = tally(m.s.y, 0, 20, 5000); } },
    steps: [
      {
        k: '예상', h: '전자를 똑같이 한 번 더 쏘면<br>같은 자리에 찍힐까요?', p: '좁은 틈 두 개를 향해 전자를 하나 쏘았더니 스크린에 점이 하나 찍혔어요. 전자총도 틈도 그대로 두고 또 하나를 쏘려고 해요.',
        s: {y: 0, W: 0, q: 0}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['같은 자리에 찍힌다', '다른 자리에 찍힌다', '두 점으로 나뉜다'],
        a: {h: '똑같이 쏘았는데<br>찍히는 자리가 매번 달라요', show: [], ui: {one: 1}, p: ['공이라면 그럴 거예요. 그런데 전자는 똑같이 쏘아도 매번 다른 곳에 찍혀요.', '맞아요. 다음 점이 어디에 찍힐지 미리 알아낼 방법은 없어요.', '틈이 둘이어도 점은 언제나 하나예요. 다만 어디에 찍힐지는 매번 달라요.']},
        go: '정말 아무 데나 찍힐까요?',
      },
      {
        k: '내기', h: '다음 전자가 어디에 찍힐지<br>내기를 걸어 보세요', p: '지금까지 찍힌 점을 흐리게 깔아 두었어요. 파란 칸을 끌어서, 전자가 자주 올 것 같은 곳에 놓아 보세요.',
        s: {y: 15, W: 0, q: 9}, show: [], lit: ['y'], fix: ['W', 'q'], ui: {bet: 1, k: 1}, need: m => m.mem.n >= 9 && abs(m.s.y - round(m.s.y / 10) * 10) <= 2 && !m.hold,
        a: {h: '밝은 줄에 걸면 자주 맞지만<br>늘 맞지는 않아요', p: '한가운데 줄에 걸어도 다섯 번에 한 번쯤 맞아요. 어두운 줄에 걸면 거의 맞지 않아요. 하나하나는 몰라도 <b>확률</b>은 정해져 있어요.', show: [], ui: {bet: 1, k: 1}},
        go: '확률은 무엇이 정할까요?',
      },
      {
        k: '물결', h: '전자가 찍힐 확률은<br>물결처럼 퍼져서 겹쳐요', p: '전자 하나가 지날 때마다 확률 파동이 두 틈에서 함께 퍼져요. 마루끼리 만나는 곳은 세고, 마루와 골이 만나는 곳은 지워져요. 그래도 찍힐 때는 한 점이에요.',
        s: {y: 0, W: 0, q: 9}, show: ['I'], lit: ['y', 'I'], fix: 1, ui: {wave: 1, cv: 1, n: 500},
      },
      {
        k: '확률', h: '칸에 걸린 넓이가<br>그 칸에 찍힐 확률이에요', p: '한가운데 칸은 19%, 한 줄 옆의 밝은 칸은 15%예요. 확률 파동이 셀수록 곡선이 높고, 전자가 자주 찍혀요. 세기는 물결의 높이를 제곱한 값이에요.',
        s: {y: 10, W: 0, q: 9}, show: ['I', 'P'], lit: ['y', 'I', 'P'], fix: ['W', 'q'], ui: {wave: 1, cv: 1, bin: 1, n: 1000, k: 1},
      },
      {
        k: '쌓으면', h: '열 개는 제멋대로인데<br>만 개는 무늬가 돼요', p: '하나씩 보내니 전자끼리 부딪친 것도 아니에요. 1989년의 실험에서는 앞뒤 전자 사이가 약 150 km나 떨어져 있었는데도 줄무늬가 나왔어요.',
        s: {y: 0, W: 0, q: 12}, show: ['I', 'P'], lit: ['q'], act: 'q', fix: 1, ui: {grow: 1, cv: 1},
      },
      {
        k: '한쪽만', h: '틈을 하나 막았더니<br>어두운 줄에 전자가 찍혀요', p: '길을 줄였는데 오히려 더 자주 찍히는 자리가 생겼어요. 지워 줄 상대 물결이 없어졌기 때문이에요. 판에 막힌 전자는 빼고, 틈을 지난 전자만 셌어요.',
        s: {y: 5, W: 1, q: 11}, b: {y: 5, W: 0, q: 11}, act: 'W', show: ['I', 'P'], lit: ['W', 'I', 'P'], fix: ['y', 'q'], ui: {wave: 1, cv: 1, bin: 1, old: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${big(NN(s))}개를 보내면<br>이 칸에 ${CC(s) < 10 ? num(CC(s), 1) : big(CC(s))}개쯤 찍혀요`, p: '파란 칸을 끌어 보세요. 적게 보내면 예상과 실제가 많이 어긋나고, 많이 보낼수록 비슷해져요.',
        s: {y: 0, W: 0, q: 6}, b: {y: 0, W: 0, q: 6}, act: 'q', ui: {wave: 1, cv: 1, bin: 1, k: 1, cmp: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '만 개를 보내도 전자가<br>거의 안 찍히는 칸을 찾으세요', p: '두 틈을 모두 열었어요. 파란 칸을 놓고 확인을 눌러 보세요. 이 칸에 찍히는 전자가 300개보다 적으면 성공이에요.',
            s: {y: 0, W: 0, q: 12}, b: {y: 0, W: 0, q: 12}, show: [], fix: ['W', 'q'], ui: {k: 1, n: 60}, after: {wave: 1, cv: 1, bin: 1, cmp: 1, n: 0}, btn: '확인', ok: m => CC(m.s) < 300 && abs(m.s.y) < 27,
            yes: ({s}) => `맞았어요. 이 칸에는<br>${big(tally(s.y, 0, 10000))}개뿐이에요`, yp: '두 틈에서 온 확률 파동이 여기서 서로 지워져요. 바로 옆의 밝은 줄에는 같은 크기의 칸에 훨씬 많이 찍혀요.',
            no: ({s}) => (abs(s.y) >= 27 ? '가장자리라 적게 오는 곳이에요. 줄무늬 사이의 어두운 곳을 찾아보세요.' : `이 칸에는 ${big(tally(s.y, 0, 10000))}개나 찍혔어요. 밝은 줄과 밝은 줄 사이를 노려 보세요.`),
          },
          {
            h: '하루에 하나씩만 보내도<br>줄무늬가 생길까요?', p: '전자를 하나 보내고, 내일 또 하나를 보내요. 아주 오랫동안 기다려서 만 개를 모았어요.',
            s: {y: 0, W: 0, q: 12}, b: {y: 0, W: 0, q: 12}, show: [], lit: [], fix: 1, keep: 1, ui: {day: 1}, after: {day: 0, cv: 1, wave: 1}, ask: ['줄무늬가 똑같이 생긴다', '고르게 퍼진다', '틈 모양의 두 줄이 생긴다'], ok: 0,
            yes: '맞았어요.<br>똑같은 줄무늬예요', yp: '전자끼리 힘을 주고받아 생긴 무늬가 아니니까요. 전자 하나하나의 확률 파동이 두 틈을 함께 지나며 겹쳐요.',
            why: ['', '전자마다 찍힐 확률이 자리마다 달랐어요. 하루에 하나씩이라고 그 확률이 바뀔까요?', '두 줄은 모래알 같은 알갱이만 생각했을 때의 모습이에요.'],
          },
          {
            h: '왼쪽 틈만 열고 5000개,<br>오른쪽만 열고 5000개 보내면?', p: '두 틈을 한꺼번에 연 적은 없어요. 만 개의 점을 한 스크린에 모으면 어떤 무늬일까요?',
            s: {y: 0, W: 0, q: 12}, b: {y: 0, W: 0, q: 12}, show: [], lit: [], fix: 1, keep: 1, ui: {turn: 1}, after: {turn: 2}, ask: ['줄무늬가 생긴다', '줄 없이 퍼진 덩어리가 된다', '전자가 하나도 안 찍힌다'], ok: 1,
            yes: '맞았어요.<br>줄무늬가 없어요', yp: '줄무늬는 한 전자의 확률 파동이 두 틈을 함께 지날 때만 생겨요. 한쪽씩 연 두 결과를 더한 것과, 둘 다 연 결과는 달라요.',
            why: ['줄무늬가 생기려면 한 전자의 확률 파동이 두 틈에서 함께 나와야 해요. 이번에도 그랬나요?', '', '틈 하나만 열어도 전자는 지나가서 찍혀요.'],
          },
        ],
      },
    ],
    touch(m) { m.mem.n = m.mem.hit = 0; if (still) { m.mem.n = 20; m.mem.hit = tally(m.s.y, 0, 20, 5000); } },
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'y', x: G.X(m.s.y), y: G.pb, r: 40}]; },
    pull(m, id, x) { const G = geo(m), v = clamp(round((x - G.cx) / G.k), -30, 30); if (v !== m.s.y) { m.set({y: v}, 'y'); one.touch(m); } },
    tick(m, e) {
      const q = m.mem, {ui, s} = m;
      q.t = (q.t || 0) + e;
      if (ui.bet && !still) {
        q.c = (q.c || 0) + e / BET;
        if (q.c >= 1) { q.c -= 1; q.i = (q.i || 0) + 1; q.n++; q.ok = abs(shots()[(5000 + q.i) % 10000].a - s.y) <= M.BIN / 2; if (q.ok) q.hit++; q.new = 0; }
        q.new = (q.new ?? 9) + e;
      }
    },
    draw(g, w, h, m) {
      const {s, ui, small, mem: q} = m, G = geo(m), {X, py, hp, pb, plate, S, cx} = G, p = shots(), W = s.W > .5 ? 1 : 0, f = W ? 'b' : 'a', px = small ? 13 : 16, top = M.dens(0, 0) * 1.05;
      const YY = v => py + 5 + v * (hp - 10);
      room(g, w, h, m);
      const live = ui.first || ui.one || ui.bet;
      let N = ui.n || NN(s), sets, fly = null;
      if (ui.grow) { const T = 9.5, u = still ? 1 : clamp((m.t % T - .3) / 6.4, 0, 1); N = max(1, round(10 ** (4 * u))); }
      if (ui.day) N = 60;
      if (ui.first || ui.one) {
        const off = 41, cyc = m.t / ONE, k = ui.first ? 0 : still ? 7 : floor(cyc) % 9, u = ui.first || still ? 2 : cyc % 1;
        N = 1 + k;
        const pts = Array.from({length: N}, (_, i) => p[off + i]), hit = ui.first || k === 0 || u > .62;
        sets = [{c: `rgb(${GLOW})`, z: 0, p: []}];
        screen(g, m, G, sets);
        pts.forEach((d, i) => {
          if (i === N - 1 && !hit) return;
          const x = X(d.a), y = YY(.24 + d.y * .62);
          pen.dot(g, x, y, small ? 6 : 11, `rgba(${GLOW},.18)`); pen.dot(g, x, y, small ? 2.6 : 4.2, `rgb(${GLOW})`);
          if (i === N - 1 && k && u < .8 && u < 2) spark(g, x, y, 1 - (u - .62) / .18, small);
          pen.text(g, `${i + 1}`, x + (small ? 9 : 15), y - (small ? 5 : 8), small ? 13 : 15, {halo: 0, c: 'rgba(255,255,255,.85)', al: 'left'});
        });
        if (!ui.first && k) fly = u;
      } else if (ui.bet) {
        const old = []; for (let i = 0; i < 1500; i++) old.push([p[i].a, p[i].y]);
        sets = [{c: `rgba(${GLOW},.34)`, z: small ? 1.6 : 2.2, p: old}];
        screen(g, m, G, sets);
        band(g, m, G, s.y, {a: .22});
        if (q.i && q.new < .75) { const d = p[(5000 + q.i) % 10000]; spark(g, X(d.a), YY(d.y), 1 - q.new / .75, small); if (q.ok && !small) pen.text(g, '맞음', X(d.a) + 14, YY(d.y), 15, {halo: 4, hc: NIGHT, c: '#a8f0b4', al: 'left', w: 600}); }
        fly = still ? null : q.c;
      } else {
        const a = [], b = [];
        if (ui.turn) { for (let i = 0; i < (ui.turn > 1 ? 10000 : 0); i++) (p[i].L ? a : b).push([p[i].k, p[i].y]); } else for (let i = 0; i < N; i++) a.push([p[i][f], p[i].y]);
        const n = ui.turn ? 10000 : N;
        screen(g, m, G, [{c: `rgba(${GLOW},${veil(n)})`, z: size(n, small), p: a}, {c: `rgba(${GLOW},${veil(n)})`, z: size(n, small), p: b}]);
        if (ui.turn === 1) pen.text(g, '?', cx, py + hp / 2 + 2, small ? 40 : 66, {halo: 0, c: `rgba(${GLOW},.9)`, w: 600});
        if (ui.bin || (ui.k && !ui.bet)) band(g, m, G, s.y, {a: .16});
      }
      /* 확률 곡선 */
      if (ui.cv) {
        const F = x => M.dens(x, W);
        if (ui.old) { const O = Array.from({length: 241}, (_, i) => { const x = -40 + i / 3; return [X(x), G.base - M.dens(x, 0) / top * (G.hc - (small ? 13 : 24))]; }); curve(g, m, G, F, top, {bin: s.y}); pen.line(g, O, '#9b8fb0', small ? 1.4 : 2, [5, 4]); if (!small) pen.text(g, '점선은 둘 다 열었을 때', X(39), G.top + 14, 14, {al: 'right', c: C.soft}); }
        else curve(g, m, G, F, top, {bin: ui.bin ? s.y : null});
        if (ui.bin) { const x = X(s.y), y = G.base - M.dens(s.y, W) / top * (G.hc - (small ? 13 : 24)), side = s.y > 24 ? 'right' : 'left'; pen.chip(g, `${num(P(s), 1)}%`, x + (side === 'left' ? 1 : -1) * (M.BIN / 2 * G.k + (small ? 4 : 8)), max(G.top + (small ? 11 : 15), min(G.base - (small ? 13 : 19), y + (small ? 8 : 12))), px, {al: side, c: CHANCE, W: w}); }
        if (ui.wave && !ui.bin && !small) pen.text(g, '확률 파동의 세기', X(-39), G.top + 12, 15, {al: 'left', c: WAVE, w: 600});
      } else if (ui.turn > 1) curve(g, m, G, x => M.dens(x, 2), top, {});
      /* 위에서 본 두 틈 */
      const on = ui.turn ? (floor(m.t / 1.6) % 2 ? [0, 1] : [1, 0]) : W ? [1, 0] : [1, 1];
      if (ui.wave) waves(g, m, G, on);
      else if (ui.turn) waves(g, m, G, on);
      else if (ui.grow || (ui.n && ui.k)) waves(g, m, G, [.45, .45]);
      if (fly != null) {
        const a = .3, tip = G.gun - 4;
        if (fly < a) elec(g, cx, mix(tip, plate + (small ? 6 : 12), fly / a), small ? 4.5 : 8);
        else if (fly < .64) waves(g, m, G, [1, 1], (fly - a) / (.64 - a) * hypot(G.L, G.F * 1.2));
      }
      plateBar(g, m, G, ui.turn ? (on[0] ? 1 : 2) : W);
      gun(g, cx, G.gun, small ? .5 : .86);
      if (ui.first) elec(g, cx, G.gun - (small ? 7 : 12), small ? 4.5 : 8);
      views(g, m, G);
      if (ui.day) {
        /* 하루에 한 장씩 넘어가는 달력 */
        const D = still ? 60 : 1 + floor(m.t / .5) % 365, z = small ? .62 : 1.1, x = cx + G.W * .3, y = plate + (small ? -14 : -10);
        g.save(); g.shadowColor = 'rgba(40,50,90,.25)'; g.shadowBlur = 8; pen.box(g, x - 40 * z, y - 30 * z, 80 * z, 76 * z, 7 * z, '#fff'); g.restore();
        pen.box(g, x - 40 * z, y - 30 * z, 80 * z, 22 * z, 7 * z, C.red); g.fillStyle = C.red; g.fillRect(x - 40 * z, y - 18 * z, 80 * z, 10 * z);
        pen.text(g, `${D}일째`, x, y + 18 * z, small ? 14 : 22, {halo: 0, w: 600});
      }
      /* 센 수 */
      if (ui.one || ui.first) pen.chip(g, ui.first ? '전자 1개' : `전자 ${N}개`, X(0), G.base - (small ? 14 : 24), px, {c: C.ink, W: w});
      else if (ui.bet) pen.chip(g, q.n ? `${q.n}번 가운데 ${q.hit}번 맞음` : '칸을 끌어 보세요', X(0), G.base - (small ? 14 : 24), px + (small ? 0 : 1), {c: q.n ? SPOT : C.ink, W: w});
      else if (ui.grow) pen.chip(g, `전자 ${big(N)}개`, small ? X(-39) : X(-39), G.top + (small ? 12 : 16), px, {al: 'left', c: MANY, W: w});
      else if (ui.n && !ui.bin && !ui.cv) pen.chip(g, `지금까지 ${N}개`, X(0), G.base - (small ? 14 : 24), px, {c: MANY, W: w});
      else if (ui.turn === 1) pen.chip(g, '한 번에 한쪽 틈만', X(0), G.base - (small ? 14 : 24), px, {c: MANY, W: w});
      if (ui.cmp) board(g, m, G, NN(s) * P(s) / 100, tally(s.y, W, NN(s)), NN(s));
      for (const k of one.knobs(m)) pen.knob(g, k.x, k.y, SPOT, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };

  /* ── 2. 지켜보기 ── */
  const LAMP = '#a87400', LAMPT = '#855c00', SEEN = '#5a4fb8', MISS = C.green, FILL = C.red, LEFT = '#86b6ff', RIGHT = '#e79bff', FREE = '#b6ec8e';
  const K = s => M.seen(s.x) * 100, U = s => M.missed(s.x) * 100, D = s => M.dark(s.x);
  const SEE = 1.5;
  const watch = {
    k: '지켜보기', nick: '어느 틈인지 지켜보기', s: {x: 4}, b: {x: 4}, act: 'x', cols: '1.1fr 1.1fr 1.15fr', fork: 'x',
    n: {
      x: {i: 1, at: [0, .5], n: '등의 밝기', u: '단계', min: 0, max: 10, step: 1, c: LAMP, t: LAMPT, fmt: v => (v < .5 ? '꺼짐' : num(v)), un: s => (s.x < .5 ? '' : '단계'), tag: () => ''},
      K: {at: [1, 0], n: '어느 틈인지 들킨 전자', u: '%', c: SEEN, f: K, tag: () => '', hi: () => 104, e: () => '덩어리로 쌓여요'},
      U: {at: [1, 1], n: '놓친 전자', u: '%', c: MISS, f: U, tag: () => '', hi: () => 104, e: () => '줄무늬로 쌓여요'},
      D: {at: [2, .5], n: '어두운 줄에 찍힌 전자', u: '개', c: FILL, f: D, tag: s => (D(s) < 1 ? '줄무늬가 또렷' : D(s) > 90 ? '줄무늬가 없음' : ''), hi: () => 104, e: () => '밝은 줄에 100개 찍힐 때마다'},
    },
    l: [['x', 'K', '밝을수록 잘 들켜요'], ['x', 'U'], ['K', 'D', '어두운 줄을 메워요'], ['U', 'D']],
    enter(m) { m.mem.t = m.mem.t || 0; },
    steps: [
      {
        k: '예상', h: '어느 틈인지 지켜보면<br>줄무늬는 어떻게 될까요?', p: '두 틈 사이에 등을 달았어요. 전자가 지날 때 빛이 부딪혀 반짝이면, 왼쪽 틈인지 오른쪽 틈인지 알 수 있어요.',
        s: {x: 0}, b: {x: 0}, show: [], lit: ['x'], fix: 1, ui: {all: 1, plain: 1}, ask: ['더 또렷해진다', '그대로다', '사라진다'],
        a: {h: '지켜보았더니<br>줄무늬가 사라졌어요', show: [], s: {x: 10}, ui: {all: 1, plain: 1}, p: ['더 자세히 보면 더 또렷할 것 같지요. 그런데 줄이 모두 메워졌어요.', '전자총도 틈도 그대로인데 등을 켠 것만으로 무늬가 달라졌어요.', '맞아요. 어느 틈인지 알아낸 순간 줄이 메워졌어요.']},
        go: '무슨 일이 있었을까요?',
      },
      {
        k: '한쪽', h: '지켜보면 전자는 언제나<br>한쪽 틈에서만 들켜요', p: '양쪽에서 함께 반짝이는 일은 없어요. 왼쪽에서 들킨 전자는 파란색, 오른쪽에서 들킨 전자는 보라색으로 표시해요.',
        s: {x: 10}, b: {x: 10}, show: ['K'], lit: ['x', 'K'], fix: 1, ui: {slow: 1},
      },
      {
        k: '덩어리', h: '들킨 전자만 모으면<br>줄무늬가 없어요', p: '왼쪽 덩어리와 오른쪽 덩어리를 그냥 더한 모양이에요. 어느 길인지 알 수 있게 되면 두 길의 확률 파동이 서로 겹쳐 지우지 못해요.',
        s: {x: 10}, b: {x: 10}, show: ['K'], lit: ['x', 'K'], fix: 1, ui: {all: 1, cv: 1, tall: 1},
      },
      {
        k: '어둡게', h: '등을 어둡게 하면<br>놓친 전자는 줄무늬를 만들어요', p: '빛이 약하면 들키지 않고 지나는 전자가 생겨요. 스크린을 둘로 나눠 따로 모았더니, 들킨 것은 덩어리이고 놓친 것은 또렷한 줄무늬예요.',
        s: {x: 2}, b: {x: 2}, show: ['K', 'U'], lit: ['x', 'K', 'U'], fix: 1, ui: {sort: 1},
      },
      {
        k: '기록만', h: '아무도 보지 않아도<br>흔적이 남으면 사라져요', p: '전자가 사람 눈에 놀란 것이 아니에요. 어느 틈인지 알려 줄 <b>흔적</b>이 어딘가에 남기만 하면, 기록을 열어 보지 않아도 줄무늬가 생기지 않아요.',
        s: {x: 10}, b: {x: 10}, show: ['K', 'U'], lit: ['K'], fix: 1, ui: {all: 1, log: 1},
      },
      {
        k: '합치기', h: '들킨 몫만큼<br>어두운 줄이 메워져요', p: '2단계에서는 51%가 들켜요. 덩어리와 줄무늬가 섞여서, 밝은 줄에 100개가 찍힐 때 어두운 줄에도 34개가 찍혀요.',
        s: {x: 2}, b: {x: 2}, fix: 1, ui: {all: 1, cv: 1, mark: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.x < .5 ? '등을 끄면<br>줄무늬가 가장 또렷해요' : D(s) > 90 ? `${num(K(s))}%가 들키면<br>줄무늬가 거의 없어요` : `${num(K(s))}%가 들켜서<br>어두운 줄이 메워지고 있어요`), p: '등의 밝기를 바꿔 보세요. 한 단계 밝힐 때마다 놓치는 전자가 0.7배로 준다고 정한 모형이에요.',
        s: {x: 5}, b: {x: 2}, ui: {all: 1, cv: 1, mark: 1, lampk: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '어두운 줄의 밝기를<br>밝은 줄의 절반쯤으로 맞추세요', p: '밝은 줄에 100개가 찍힐 때 어두운 줄에 50개쯤 찍히면 돼요. 등의 밝기를 정하고 확인을 눌러 보세요.',
            s: {x: 0}, b: {x: 0}, show: [], ui: {all: 1, plain: 1, lampk: 1}, after: {plain: 0, cv: 1, mark: 1}, btn: '확인', ok: m => m.s.x === 3,
            yes: '맞았어요.<br>3단계예요', yp: '3단계에서는 66%가 들키고 34%를 놓쳐요. 들킨 몫과 놓친 몫이 섞여 어두운 줄에 49개가 찍혀요.',
            no: ({s}) => (s.x < 3 ? `어두운 줄에 ${num(D(s))}개뿐이에요. 줄무늬가 아직 또렷해요.` : `어두운 줄에 ${num(D(s))}개나 찍혔어요. 너무 많이 들켰어요.`),
          },
          {
            h: '왼쪽 틈에만 감지기를 달면<br>줄무늬는 어떻게 될까요?', p: '감지기는 왼쪽으로 지나는 전자를 하나도 놓치지 않아요. 오른쪽 틈에는 아무것도 달지 않았어요.',
            s: {x: 0}, b: {x: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {half: 1}, after: {half: 2}, ask: ['오른쪽 절반만 줄무늬가 된다', '줄무늬가 모두 사라진다', '왼쪽 전자만 사라진다'], ok: 1,
            yes: '맞았어요.<br>모두 사라져요', yp: '왼쪽에서 울리지 않았다면 오른쪽으로 지났다는 뜻이에요. 건드리지 않은 전자도 어느 길인지 알 수 있으니 줄무늬가 생기지 않아요.',
            why: ['감지기가 울리지 않은 전자는 어느 틈으로 지났을까요? 그것도 알 수 있어요.', '', '감지기는 전자를 막지 않아요. 지나갔다는 것만 알려 줘요.'],
          },
          {
            h: '양자의 세계에서<br>「본다」는 것은 무엇일까요?', p: '등을 켠 실험에서 알 수 있는 것을 골라 보세요.',
            s: {x: 10}, b: {x: 10}, show: [], lit: [], fix: 1, keep: 1, ui: {all: 1, log: 1}, ask: ['결과를 바꾸지 않고 구경하는 것', '부딪쳐 흔적을 남기며 상태를 바꾸는 것', '사람의 마음이 전자를 움직이는 것'], ok: 1,
            yes: '맞았어요. 재는 일은<br>상태를 바꿔요', yp: '전자를 보려면 빛이든 무엇이든 부딪쳐야 해요. 그래서 조용히 구경만 할 수는 없어요. 엿듣는 사람을 알아채는 양자 암호가 이 성질을 써요.',
            why: ['등을 켜기 전과 켠 뒤의 스크린이 같았나요?', '', '방에 사람이 없고 기록만 남아도 줄무늬는 사라졌어요.'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, mem: q} = m, G = geo(m), {X, py, hp, plate, S, cx, base, top: T0} = G, p = shots(), B = ui.half ? (ui.half > 1 ? 99 : 0) : s.x, sn = B > 50 ? 1 : M.seen(B), px = small ? 13 : 16, top = ui.tall ? M.dens(0, 2) * 1.02 : M.dens(0, 0) * 1.05;
      room(g, w, h, m);
      const YY = v => py + 5 + v * (hp - 10), n = small ? 4000 : 6000;
      let now = null;
      if (ui.slow) {
        const cyc = still ? 14.9 : m.t / SEE, k = floor(cyc) % 16, u = cyc % 1, z = small ? 4 : 6.4, a = [], b = [];
        for (let i = -6; i < k + (u > .66 ? 1 : 0); i++) { const d = p[300 + i]; (d.L ? a : b).push([d.k, .15 + d.y * .75]); }
        screen(g, m, G, [{c: LEFT, z, p: a}, {c: RIGHT, z, p: b}]);
        now = {d: p[300 + k], u};
        if (u > .66 && u < .86) spark(g, X(now.d.k), YY(.15 + now.d.y * .75), 1 - (u - .66) / .2, small);
      } else {
        const a = [], b = [], c = [], z = small ? 1.4 : 2.1, half = ui.sort ? hp / 2 : hp;
        for (let i = 0; i < n; i++) { const d = p[i]; if (d.r < sn) (d.L ? a : b).push([d.k, d.y]); else c.push([d.a, d.y]); }
        const plain = ui.plain || ui.half || ui.log, col = `rgba(${GLOW},.72)`;
        if (ui.half === 1) screen(g, m, G, []);
        else screen(g, m, G, [{c: plain ? col : LEFT, z, p: a, h: half}, {c: plain ? col : RIGHT, z, p: b, h: half}, {c: plain ? col : FREE, z, p: c, y0: ui.sort ? py + hp / 2 : py, h: half}], {mid: ui.sort});
        if (ui.half === 1) pen.text(g, '?', cx, py + hp / 2 + 2, small ? 40 : 66, {halo: 0, c: `rgba(${GLOW},.9)`, w: 600});
        if (ui.sort) { pen.chip(g, `들킨 전자 ${num(sn * 100)}%`, X(-40) + (small ? 6 : 12), py + (small ? 14 : 20), px, {al: 'left', c: SEEN}); pen.chip(g, `놓친 전자 ${num(100 - sn * 100)}%`, X(-40) + (small ? 6 : 12), py + hp / 2 + (small ? 15 : 22), px, {al: 'left', c: MISS}); }
      }
      /* 확률 곡선: 왼쪽 덩어리, 오른쪽 덩어리, 줄무늬를 차례로 쌓는다 */
      if (ui.cv || ui.sort) {
        const l = x => sn * M.dens(x, 1) / 2, r = x => sn * M.dens(-x, 1) / 2, f = x => (1 - sn) * M.dens(x, 0), N = small ? 160 : 260, hh = G.hc - (small ? 13 : 24), at = v => base - v / top * hh;
        const lay = (lo, hi, c) => { const a = [], b = []; for (let i = 0; i <= N; i++) { const x = -40 + 80 * i / N; a.push([X(x), at(hi(x))]); b.push([X(x), at(lo(x))]); } pen.area(g, [...a, ...b.reverse()], c); };
        lay(() => 0, l, 'rgba(35,96,196,.5)'); lay(l, x => l(x) + r(x), 'rgba(160,58,148,.42)'); lay(x => l(x) + r(x), x => l(x) + r(x) + f(x), 'rgba(31,127,76,.42)');
        pen.line(g, [[X(-40), base], [X(40), base]], '#c9c2da', 1.4);
        pen.line(g, Array.from({length: N + 1}, (_, i) => { const x = -40 + 80 * i / N; return [X(x), at(l(x) + r(x) + f(x))]; }), C.ink, small ? 2 : 3);
        if (ui.mark) {
          const b0 = l(0) + r(0) + f(0), d0 = l(5) + r(5) + f(5);
          for (const [x, v, c] of [[0, b0, C.soft], [5, d0, FILL]]) pen.dot(g, X(x), at(v), small ? 4 : 6.5, c);
          pen.chip(g, `밝은 줄 100`, X(0) - (small ? 8 : 14), max(T0 + (small ? 10 : 14), at(b0) - (small ? 0 : 2)), px, {al: 'right', c: C.soft, W: w});
          pen.chip(g, `어두운 줄 ${num(D(s))}`, X(5) + (small ? 26 : 62), max(T0 + (small ? 10 : 14), at(d0) - (small ? 6 : 10)), px, {al: 'left', c: FILL, W: w});
          pen.line(g, [[X(5) + (small ? 5 : 8), at(d0)], [X(5) + (small ? 26 : 62), max(T0 + (small ? 10 : 14), at(d0) - (small ? 6 : 10))]], 'rgba(194,58,43,.5)', 1.6);
        } else if (sn > .5 && !ui.sort) { const y = at(l(0) + r(0)) + (base - at(l(0) + r(0))) * .74, y2 = at(l(0) + r(0)) + (base - at(l(0) + r(0))) * .26; pen.text(g, '왼쪽 덩어리', cx, y, px, {c: C.blue, w: 600, halo: 4}); pen.text(g, '오른쪽 덩어리', cx, y2, px, {c: C.plum, w: 600, halo: 4}); }
      } else if (ui.plain || ui.log) pen.chip(g, ui.log ? '방에 아무도 없어요' : B < .5 ? '등 꺼짐' : `등 ${num(B)}단계`, X(0), base - (small ? 14 : 24), px, {c: B < .5 ? C.soft : LAMPT, W: w});
      else if (ui.slow) pen.chip(g, now.u > .3 && now.u < 2 ? (now.d.L ? '왼쪽 틈에서 들킴' : '오른쪽 틈에서 들킴') : '지켜보는 중', X(0), base - (small ? 14 : 24), px, {c: now.u > .3 ? (now.d.L ? C.blue : C.plum) : C.soft, W: w});
      /* 위에서 본 두 틈과 등 */
      const ly = plate - (small ? 9 : 17), lr = small ? 5 : 9;
      if (B > .5 && !ui.half) { const r = (small ? 26 : 56) * (.55 + B / 12), a = .2 + B * .055, s0 = g.createRadialGradient(cx, ly, 1, cx, ly, r); s0.addColorStop(0, `rgba(255,214,90,${a})`); s0.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = s0; g.fillRect(cx - r, ly - r, r * 2, r * 2); }
      if (ui.slow) {
        const {d, u} = now, sx = S[d.L ? 0 : 1], fx = X(d.k);
        if (u < .3) elec(g, cx, mix(G.gun - 4, plate + (small ? 6 : 12), u / .3), small ? 4.5 : 8);
        else if (u < .66) { const k = (u - .3) / .36; pen.dot(g, sx, ly, (small ? 10 : 20) * (1 - k * .6), 'rgba(255,220,110,.75)'); pen.dot(g, sx, ly, small ? 4 : 7, d.L ? C.blue : C.plum); g.save(); g.beginPath(); g.rect(G.x0, G.pb, G.W, G.L - 4); g.clip(); for (const o of [0, -1]) { const R = k * hypot(fx - sx, G.L) + o * G.lam; if (R > 2) { g.beginPath(); g.arc(sx, plate, R, PI, 2 * PI); g.strokeStyle = d.L ? 'rgba(35,96,196,.45)' : 'rgba(160,58,148,.45)'; g.lineWidth = G.lam * .28; g.setLineDash([]); g.stroke(); } } g.restore(); }
      } else {
        /* 놓친 몫은 두 틈에서 함께, 들킨 몫은 번갈아 한쪽에서 */
        if (sn < .97) waves(g, m, G, [1 - sn * .8, 1 - sn * .8]);
        if (sn > .03 && !(ui.half === 1)) { const k = floor((still ? 0 : q.t) / .8) % 2, a = clamp(sn * 1.1, .2, 1); if (sn >= .97) waves(g, m, G, k ? [0, a] : [a, 0]); if (!ui.half || !k) pen.dot(g, S[k], ly, (small ? 7 : 13) * a, 'rgba(255,214,90,.85)'); pen.dot(g, S[k], ly, small ? 3 : 5, k ? C.plum : C.blue); }
      }
      plateBar(g, m, G, 0);
      if (ui.half) { const z = small ? .6 : 1, x = S[0] - 30 * z; pen.box(g, x - 20 * z, plate - 34 * z, 34 * z, 24 * z, 5 * z, '#46596a'); pen.box(g, x + 12 * z, plate - 27 * z, 12 * z, 10 * z, 2 * z, '#2b3843'); pen.dot(g, x - 8 * z, plate - 22 * z, 4.5 * z, floor((still ? 0 : q.t) / .8) % 2 ? '#7a8a97' : '#ff6b57'); if (!small) pen.text(g, '감지기', x - 28, plate - 22, 15, {al: 'right', c: C.soft}); }
      else {
        pen.line(g, [[cx, plate - (small ? 3 : 6)], [cx, ly]], '#6d5a48', small ? 2 : 3.4);
        pen.dot(g, cx, ly, lr + (small ? 1.4 : 2.2), '#8a6a2c'); pen.dot(g, cx, ly, lr, B > .5 ? `rgb(255,${round(mix(214, 240, B / 10))},${round(mix(120, 190, B / 10))})` : '#c9d1d8');
      }
      gun(g, cx, G.gun, small ? .5 : .86);
      if (!small) { if (!ui.sort) pen.text(g, '앞에서 본 스크린', G.x0 + 14, py + 17, 14, {al: 'left', halo: 5, hc: NIGHT, c: 'rgba(255,255,255,.8)'}); pen.text(g, '위에서 본 모습', G.x0 + 4, plate + 34, 14, {al: 'left', halo: 0, c: C.soft}); }
      if (ui.log) {
        /* 빈 의자와 저 혼자 적는 기록 장치 */
        const z = small ? .46 : .64, x = cx + G.W * .3, y = h - (small ? 5 : 12), bx = cx - G.W * .3;
        pen.box(g, x - 48 * z, y - 50 * z, 96 * z, 50 * z, 6 * z, '#4f5f6d'); pen.box(g, x - 40 * z, y - 42 * z, 34 * z, 14 * z, 3 * z, '#20303c'); pen.dot(g, x + 34 * z, y - 35 * z, 4 * z, floor(q.t * 1.25) % 2 && !still ? '#ff6b57' : '#ffb3a8');
        pen.box(g, x - 34 * z, y - 84 * z, 68 * z, 48 * z, 2 * z, '#fffdf4'); pen.line(g, [[x - 38 * z, y - 36 * z], [x + 38 * z, y - 36 * z]], '#2b3843', 3 * z);
        for (let i = 0; i < 3; i++) { const v = p[(floor((still ? 0 : q.t) / .8) + 40 - i) % 900]; if (small) pen.dot(g, x + (i - 1) * 19 * z, y - 60 * z, 3, v.L ? C.blue : C.plum); else pen.text(g, v.L ? '왼' : '오', x + (i - 1) * 19 * z, y - 60 * z, 13, {halo: 0, c: v.L ? C.blue : C.plum, w: 600}); }
        for (const [a, b, c, d] of [[-20, -44, 40, 7], [-20, -92, 7, 50], [-20, -40, 6, 40], [14, -40, 6, 40]]) pen.box(g, bx + a * z, y + b * z, c * z, d * z, 2 * z, '#a9804f');
        if (!small) { pen.text(g, '빈 의자', bx + 22, y - 12, 14, {al: 'left', halo: 0, c: C.soft}); pen.text(g, '기록 장치', x + 40, y - 14, 14, {al: 'left', halo: 0, c: C.soft}); }
      }
    },
  };
  Flow.add('E31-01', {parts: [one, watch]});
})();
