/* X14-01 평형점 근처의 진동: ① 모양이 다른 골짜기의 바닥을 확대하면 포물선이고 굽은 정도가 주기를 정한다 ② 처음 자리와 속도를 한 점으로 찍어 진폭과 위상 읽기.
   구슬과 퍽은 힘에서 푼 자리를 따라 실제 빠르기로 움직인다(천천히 옮기는 단계는 글로 밝힌다). 구슬이 놓인 높이는 그 자리의 위치 에너지다. 계산은 X14-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X14_01;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2} = Math, TAU = 2 * PI;
  const SH = ['#c2602b', '#3273c4', '#3b9560', '#8a5bb5', '#8a5bb5'], LAND = ['#f3d9c4', '#cfe0f3', '#cfe8d8', '#e2d5ef', '#e2d5ef'], NAME = ['분자 꼴', '물결 꼴', '좁은 골'];
  const KC = C.plum, AC = C.green, MC = '#5d6b78', T0C = '#2a7f86', TC = C.orange, TCT = C.orangeT, GREY = '#7a8691';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(50,60,50,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const clip = (g, b, small) => { g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, small ? 8 : 12); g.clip(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c);
  };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 6); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 22)}; };
  /* 무대를 너비의 몫대로 나눈다 */
  const cut = (m, ...q) => { const S = stage(m), gap = m.small ? 6 : 14, W = S.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = S.x; return q.map(k => { const b = {x, y: S.y, w: W * k / sum, h: S.h}; x += b.w + gap; return b; }); };
  /* 그래프 틀. o: x1, y0, y1 끝 값, xs, ys 눈금, xn, yn 축 이름, xc, yc 색, l 왼쪽 여백 */
  const plot = (g, m, Q, o) => {
    const {small} = m, px = small ? 13 : 15, l = Q.x + (small ? o.l || 32 : 58), r = Q.x + Q.w - (small ? 12 : 26), t = Q.y + (small ? 28 : 52), b = Q.y + Q.h - (small ? 38 : 58), y0 = o.y0 || 0, X = v => l + (r - l) * v / o.x1, Y = v => b - (b - t) * (v - y0) / (o.y1 - y0);
    if (!g) return {X, Y, l, r, t, b}; sheet(g, Q, small);
    for (const v of o.ys) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#e6eaf0', 1.2); pen.text(g, o.yf ? o.yf(v) : num(v), l - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of o.xs) { pen.line(g, [[X(v), t - 4], [X(v), b]], '#eef1f5', 1.2); pen.text(g, `${v}`, X(v), b + (small ? 11 : 16), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[l, t - 6], [l, b], [r + 4, b]], '#8b97a2', 1.8); if (y0 < 0) pen.line(g, [[l, Y(0)], [r + 4, Y(0)]], '#aab3bc', 1.4);
    pen.text(g, o.yn, Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: o.yc || C.ink}); pen.text(g, o.xn, r + (small ? 5 : 6), Q.y + Q.h - (small ? 11 : 18), px, {al: 'right', halo: 0, w: 600, c: o.xc || C.soft});
    return {X, Y, l, r, t, b};
  };
  const line = (g, K, f, a, z, c, w, dash, n = 110) => { if (z <= a) return; const L = []; for (let i = 0; i <= n; i++) { const x = a + (z - a) * i / n; L.push([K.X(x), K.Y(f(x))]); } pen.line(g, L, c, w, dash); };
  const wait = (g, Q, small, s = '?') => pen.text(g, s, Q.x + Q.w / 2, Q.y + Q.h / 2, small ? 34 : 64, {c: '#b9c4bd', w: 600, halo: 0});

  /* ══ 1. 골짜기 ══ */
  const field = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e6efe8', '#fbfaf4');
  /* 골짜기의 단면. o: q 모양(또는 f 함수), x0, x1, y1 보이는 범위, t, b 그림의 위아래(px), c, land 색, para 점선 포물선의 굽은 정도 */
  const valley = (g, m, P, o) => {
    const {small} = m, f = o.f || (x => M.U(o.q, x)), px = small ? 6 : 14, l = P.x + px, r = P.x + P.w - px, X = v => l + (r - l) * (v - o.x0) / (o.x1 - o.x0), Y = v => o.b - (o.b - o.t) * v / o.y1, K = {X, Y, l, r, f, t: o.t, b: o.b}, L = [], floorY = o.b + (small ? 6 : 12);
    if (!g) return K; for (let i = 0; i <= 120; i++) { const x = o.x0 + (o.x1 - o.x0) * i / 120, v = f(x); L.push([X(x), max(o.t - 30, Y(v))]); }
    g.save(); g.beginPath(); g.rect(l - 1, o.t - (small ? 3 : 6), r - l + 2, floorY - o.t + 20); g.clip(); const u = g.createLinearGradient(0, o.t, 0, floorY); u.addColorStop(0, '#fff'); u.addColorStop(1, o.land); pen.area(g, [...L, [r, floorY], [l, floorY]], u);
    if (o.para != null) { const p = []; for (let i = 0; i <= 80; i++) { const x = o.x0 + (o.x1 - o.x0) * i / 80; p.push([X(x), max(o.t - 30, Y(o.para * x * x / 2))]); } pen.line(g, p, GREY, small ? 1.7 : 2.6, [6, 5]); }
    pen.line(g, L, o.c, small ? 2.6 : 4.4); g.restore(); return K;
  };
  /* 곡선 위에 얹은 구슬: 법선 쪽으로 반지름만큼 띄운다 */
  const bead = (g, K, x, r, c, f = K.f, a = 1) => { const h = .004, d = [K.X(x + h) - K.X(x - h), K.Y(f(x + h)) - K.Y(f(x - h))], L = hypot(...d), X = K.X(x) + d[1] / L * r, Y = K.Y(f(x)) - d[0] / L * r; pen.dot(g, X, Y, r + 1.6, 'rgba(255,255,255,.9)'); pen.ball(g, X, Y, r, c, a); return [X, Y]; };
  /* 끝까지 그린 뒤에는 잠깐 멈췄다가 처음 자리로 되돌려 놓는다. W 까지 그리고 1.5초 쉰다 */
  const REST = 1.5, back = (x, A, t, W) => (still ? x : mix(x, A, ease((t % (W + REST) - W - .7) / .7)));
  const rail = (g, a, b, y, small) => { pen.line(g, [[a, y], [b, y]], '#8b97a2', small ? 2 : 3); for (let i = 0; i <= 8; i++) { const x = a + (b - a) * i / 8; pen.line(g, [[x, y], [x, y + (small ? 3 : 6)]], '#b3bcc4', 1.2); } };
  const puck = (g, x, y, small, c) => { const a = small ? 8 : 15, b = small ? 7 : 13; pen.box(g, x - a - 1.5, y - b - 1.5, a * 2 + 3, b + 1.5, small ? 3 : 5, '#fff'); pen.box(g, x - a, y - b, a * 2, b, small ? 2.5 : 4, c); };

  const K1 = s => M.curv(s.q), T0 = s => M.small(s.q, s.m), TX = s => M.period(s.q, s.m, s.A), sec = x => `${num(x, 2)}`;
  const WIN = [{x0: -.95, x1: 1.75, y1: 2.3}, {x0: -1.5, x1: 1.5, y1: 1.2}, {x0: -1.3, x1: 1.3, y1: 10.4}];
  const pit = {
    k: '골짜기', nick: '골짜기의 바닥',
    s: {q: 0, m: 1, A: .15}, b: {q: 0, m: 1, A: .15}, act: 'q', cols: '1.25fr 1fr 1.1fr 1.15fr',
    n: {
      q: {i: 1, at: [0, 0], n: '골짜기의 모양', opts: NAME, c: KC},
      m: {i: 1, at: [1, 1], n: '질량', u: 'kg', min: .5, max: 4, step: .5, d: 1, x0: .5, fmt: x => trim(x, 1), c: MC, tag: () => ''},
      A: {i: 1, at: [2, 1], n: '흔든 폭', u: 'm', min: .05, max: 1.2, step: .05, d: 2, x0: .05, fmt: x => trim(x, 2), c: AC, tag: () => ''},
      K: {at: [1, 0], n: '바닥의 굽은 정도 U″', u: 'N/m', c: KC, f: K1, lo: () => 0, hi: () => 10, e: () => '바닥에서 잰 용수철 상수'},
      o: {at: [2, 0], n: '어림한 주기', u: '초', d: 2, fmt: sec, c: T0C, f: T0, lo: () => 0, hi: () => 7, e: s => `2π√(${tint(MC, trim(s.m, 1))} ÷ ${tint(KC, num(K1(s)))})`},
      T: {at: [3, .5], n: '정확한 주기', u: '초', d: 2, fmt: sec, c: TC, t: TCT, f: TX, lo: () => 0, hi: () => 8, tag: () => '', e: s => `어림의 ${tint(TCT, num(TX(s) / T0(s), 2))}배`},
    },
    l: [['q', 'K', '바닥만 보아요'], ['K', 'o', '셀수록 빨라요'], ['m', 'o'], ['o', 'T'], ['A', 'T', '클수록 어긋나요']],
    enter(m) { const q = m.mem; q.own = 0; q.w = q.w || 0; q.w0 = q.w0 || 0; q.from = q.last ?? null; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) { const {mem, ui, s} = m; if (still) return; const A = ui.all ? dial(m) : s.A; mem.w += e / M.period(s.q, s.m, A); mem.w0 += e / T0(s); },
    steps: [
      {
        k: '예상', h: '바닥에서 살짝 흔들면<br>시간 그래프는 어떤 모양일까요?', p: '모양이 제각각인 골짜기 셋이에요. 높이는 그 자리의 위치 에너지예요. 바닥에 있던 1 kg 구슬을 조금씩만 옆으로 밀었다가 놓아요. 마찰은 없어요.',
        s: {q: 0, m: 1, A: .15}, show: [], fix: 1, ui: {row: 1, ask: 1}, ask: ['골짜기마다 모양이 다르다', '셋 다 코사인 곡선이다', '셋 다 뾰족한 톱니 모양이다'],
        a: {h: '빠르기만 다를 뿐<br>셋 다 코사인 곡선이에요', show: ['T'], ui: {row: 1, ask: 2}, p: ['빠르기는 다르지만 모양은 같아요. 골짜기의 생김새가 왜 보이지 않을까요?', '맞아요. 골짜기의 생김새가 사라졌어요. 바닥 가까이를 들여다볼까요?', '벽에 부딪치는 것이 아니라 비탈이 조금씩 되돌려요. 그래서 끝에서도 둥글게 돌아와요.']},
        go: '바닥을 확대해요',
      },
      {
        k: '돋보기', h: '바닥을 확대할수록<br>포물선만 남아요', p: '바닥에서는 접선이 평평해서 1차 항이 없어요. 그래서 가장 먼저 남는 것이 2차 항이에요. 가로를 32배, 세로를 32²배로 키우면 점선 포물선과 겹쳐서 거의 구별되지 않아요.',
        s: {q: 0, m: 1, A: .15}, show: ['K'], lit: ['q', 'K'], fix: 1, ui: {lens: 1},
      },
      {
        k: '굽은 정도', h: '바닥이 많이 굽을수록<br>세게 되돌려요', p: '힘은 곡선의 기울기예요. 바닥에서는 0이고, 벗어난 만큼 고르게 커져요. 그 비율이 굽은 정도 U″이고 곧 <b>용수철 상수</b>예요. 구슬을 손으로 천천히 옮기며 재는 중이에요.',
        s: {q: 2, m: 1, A: .15}, b: {q: 1, m: 1, A: .15}, show: ['K'], lit: ['q', 'K'], fix: 1, ui: {bow: 1},
      },
      {
        k: '주기', h: '굽은 정도가 9배면<br>3배 자주 오가요', p: '용수철 상수를 U″로 바꿔 넣으면 주기는 2π√(m/U″)예요. 굽은 정도가 1, 4, 9배면 같은 시간에 1, 2, 3번 오가요. 레일 위의 폭은 크게 그렸어요.',
        s: {q: 2, m: 1, A: .15}, b: {q: 1, m: 1, A: .15}, show: ['K', 'o'], lit: ['q', 'm', 'K', 'o'], fix: 1, ui: {race: 1},
      },
      {
        k: '큰 흔들림', h: '크게 흔들면<br>어림보다 늦게 돌아와요', p: '분자 꼴의 오른쪽 비탈은 점선 포물선보다 완만해요. 멀리 나간 구슬은 약하게 당겨져서 늦어요. 폭이 0.15 m면 3.2초, 1 m면 4.1초예요.',
        s: {q: 0, m: 1, A: 1}, b: {q: 0, m: 1, A: .15}, act: 'A', show: ['K', 'o', 'T'], fix: 1, ui: {late: 1},
      },
      {
        k: '합치기', h: '폭을 줄이면 어디서나<br>어림한 주기에 닿아요', p: '완만해지는 골은 늦고, 가팔라지는 골은 이르게 돌아와요. 어긋나는 쪽은 다르지만 폭이 0에 가까워지면 셋 다 1배로 모여요. 2차 항만 남기 때문이에요.',
        s: {q: 0, m: 1, A: .3}, b: {q: 0, m: 1, A: 1}, act: 'A', fix: 1, ui: {all: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const r = TX(s) / T0(s) - 1; return abs(r) < .01 ? '이만큼 작게 흔들면<br>어림이 1% 안에서 맞아요' : `어림보다 ${num(abs(r) * 100)}%<br>${r > 0 ? '늦게' : '일찍'} 돌아와요`; }, p: '구슬을 끌어 놓을 자리를 바꾸고 골짜기도 바꿔 보세요. 회색 구슬은 점선 포물선 위의 어림이에요. <b>ω = √(U″(x₀)/m)</b>',
        s: {q: 0, m: 1, A: .8}, b: {q: 0, m: 1, A: .15}, ui: {free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '오른쪽 바닥에서 작게 흔들리는<br>각진동수는 얼마일까요?', p: '질량 2 kg인 입자의 위치 에너지가 U = x⁴ − 2x²이에요. x는 m, U는 J로 재요.',
            s: {q: 0, m: 2, A: .15}, b: {q: 0, m: 2, A: .15}, show: [], lit: [], keep: 1, fix: 1, ui: {twin: 1}, after: {twin: 2}, ask: ['약 1.4 rad/s', '2 rad/s', '4 rad/s'], ok: 1,
            yes: '맞았어요. 2 rad/s예요', yp: 'U′ = 4x³ − 4x = 0에서 바닥은 x = 1이에요. U″ = 12x² − 4 = 8 N/m이니 ω = √(8 ÷ 2) = 2예요.',
            why: ['가운데 봉우리에서 잰 |U″| = 4를 썼어요. 구슬이 흔들리는 바닥의 자리부터 찾아보세요.', '', '8 ÷ 2에서 멈췄어요. U″/m은 ω의 제곱이에요.'],
          },
          {
            h: '어림한 주기보다 10% 늦게<br>돌아오는 폭을 찾아보세요', p: '분자 꼴 골짜기의 구슬이에요. 구슬을 끌어 놓을 자리를 정한 다음 주기를 재어 보세요.',
            s: {q: 0, m: 1, A: .2}, b: {q: 0, m: 1, A: .2}, act: 'A', show: ['K', 'o'], fix: ['q', 'm'], ui: {free: 1, c: 1, hush: 1}, btn: '주기 재기', after: {hush: 0, c: 0},
            ok: ({s}) => abs(M.ratio(s.q, s.A) - 1.1) < .02, yes: ({s}) => `맞았어요. 폭이 ${trim(s.A, 2)} m쯤이면<br>10% 늦어요`, yp: '바닥에서 0.2 m 안쪽이면 2%도 어긋나지 않아요. 얼마나 작아야 「작은 흔들림」인지는 이렇게 허용할 어긋남이 정해요.',
            no: ({s}) => `폭이 ${trim(s.A, 2)} m면 어림의 ${num(M.ratio(s.q, s.A), 2)}배예요. ${M.ratio(s.q, s.A) < 1.1 ? '더 크게' : '더 작게'} 흔들어 보세요.`,
          },
          {
            h: '2배 깊은 골짜기에서는<br>주기가 어떻게 될까요?', p: '두 골짜기는 바닥의 굽은 정도가 같고, 오른쪽이 2배 깊어요. 똑같은 구슬을 바닥에서 살짝 흔들어요.',
            s: {q: 0, m: 1, A: .15}, b: {q: 0, m: 1, A: .15}, show: [], lit: [], keep: 1, fix: 1, ui: {row: 2, ask: 1}, after: {ask: 2}, then: m => { m.t = 0; }, ask: ['깊은 쪽이 짧다', '둘이 같다', '깊은 쪽이 길다'], ok: 1,
            yes: '맞았어요. 둘이 같아요', yp: '작게 흔들리는 구슬은 벽이 얼마나 높은지 몰라요. 바닥의 U″와 질량만 주기를 정해요. 깊이는 빠져나오는 데 드는 에너지를 정해요.',
            why: ['깊으면 세게 당길 것 같지만, 바닥 가까이의 비탈은 굽은 정도만 정해요. 둘의 굽은 정도를 견줘 보세요.', '', '구슬은 벽 끝까지 올라가지 않아요. 바닥 가까이에서만 오가요.'],
          },
          {
            h: 'U = x⁴인 골짜기에서 더 작게<br>흔들면 주기는 어떻게 될까요?', p: '바닥이 아주 평평해서 U″(0) = 0이에요. 폭을 1 m에서 0.5 m로 줄여요.',
            s: {q: 0, m: 1, A: .5}, b: {q: 0, m: 1, A: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {row: 3, ask: 1}, after: {ask: 2}, then: m => { m.t = 0; }, ask: ['짧아진다', '달라지지 않는다', '길어진다'], ok: 2,
            yes: '맞았어요. 2배로 길어져요', yp: '2차 항이 없으면 아무리 작게 흔들어도 단진동이 아니에요. 되돌리는 힘이 x³에 비례해서 작을수록 훨씬 약해지고, 주기는 1/A에 비례해요.',
            why: ['갈 길은 절반이지만 되돌리는 힘은 8분의 1이에요. 어느 쪽이 이길까요?', '주기가 폭과 상관없는 것은 힘이 벗어난 거리에 비례할 때뿐이에요. 여기서는 x³에 비례해요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const {P, o} = seat(m), K = valley(null, m, P, o); return [{id: 'A', x: K.X(m.s.A), y: K.Y(K.f(m.s.A)), r: 34}]; },
    pull(m, id, x) { const {P, o} = seat(m), K = valley(null, m, P, o); m.mem.own = 1; m.set({A: clamp(round((o.x0 + (x - K.l) / (K.r - K.l) * (o.x1 - o.x0)) * 20) / 20, .05, 1.2)}, 'A'); },
    draw(g, w, h, m) { field(g, w, h); const {ui} = m; if (ui.row) row(g, w, h, m); else if (ui.lens) lens(g, w, h, m); else if (ui.bow) bow(g, w, h, m); else if (ui.race) race(g, w, h, m); else if (ui.late) late(g, w, h, m); else if (ui.all) gather(g, w, h, m); else if (ui.twin) twin(g, w, h, m); else loose(g, w, h, m); },
  };
  /* 골짜기를 나란히: 위는 구슬, 아래는 시간 그래프 */
  const ROW = {
    1: {T: TAU, L: [0, 1, 2].map(q => ({q, A: .15, n: NAME[q], x0: -.78, x1: .78, y1: 1.05}))},
    2: {T: TAU, L: [{q: 0, A: .15, n: '깊이 2 J', x0: -.55, x1: 3.2, y1: 4.4, cap: 2}, {q: 3, A: .15, n: '깊이 4 J', x0: -.55, x1: 3.2, y1: 4.4, cap: 4}]},
    3: {T: M.period(4, 1, .5), L: [{q: 4, A: 1, n: '폭 1 m', x0: -1.15, x1: 1.15, y1: 1.5, i: 2}, {q: 4, A: .5, n: '폭 0.5 m', x0: -1.15, x1: 1.15, y1: 1.5, i: 3}]},
  };
  const row = (g, w, h, m) => {
    const {small, ui, t} = m, R = ROW[ui.row], on = ui.ask === 2, u = still ? R.T : min(R.T, t % (R.T + 1.6)), px = small ? 13 : 16;
    cut(m, ...R.L.map(() => 1)).forEach((P, i) => {
      const o = R.L[i], n = o.i ?? o.q, c = SH[n], mid = P.y + P.h * .6, x = !on && ui.row > 1 ? o.A * (still ? 1 : key(t, [[0, 0], [1.6, 1], [3.4, 1], [4.6, 0], [5, 0]])) : M.where(o.q, 1, o.A, still ? R.T * .02 : u); sheet(g, P, small); pen.text(g, o.n, P.x + P.w / 2, P.y + (small ? 14 : 24), px, {halo: 0, w: 600, c});
      const K = valley(g, m, P, {...o, t: P.y + (small ? 30 : 48), b: mid - (small ? 18 : 28), c, land: LAND[n]}); if (o.cap) pen.line(g, [[K.X(0), K.Y(o.cap)], [K.r, K.Y(o.cap)]], c, small ? 1.4 : 2.2, [5, 4]); bead(g, K, x, small ? 5 : 9.5, c);
      const l = P.x + (small ? 10 : 24), r = P.x + P.w - (small ? 10 : 24), y0 = mid + (P.y + P.h - mid) * .44, H = (P.y + P.h - mid) * (small ? .27 : .3), X = q => l + (r - l) * q / R.T; pen.line(g, [[l, y0], [r, y0]], '#b9c2ca', 1.4); pen.line(g, [[l, y0 - H * 1.15], [l, y0 + H * 1.15]], '#8b97a2', 1.6);
      if (!on) { pen.text(g, '?', (l + r) / 2, y0, small ? 28 : 46, {c: '#b9c4bd', w: 600, halo: 0}); pen.text(g, '시간', r, P.y + P.h - (small ? 10 : 17), px, {al: 'right', halo: 0, c: C.soft}); return; }
      const T = M.period(o.q, 1, o.A), L = [], N = 130; for (let j = 0; j <= N; j++) { const q = R.T * j / N; if (q > u) break; L.push([X(q), y0 - H * M.where(o.q, 1, o.A, q) / o.A]); } L.push([X(u), y0 - H * M.where(o.q, 1, o.A, u) / o.A]);
      pen.line(g, L, c, small ? 2.4 : 4); pen.dot(g, ...L[L.length - 1], small ? 4 : 7, c); pen.text(g, `${num(T, 1)}초마다`, P.x + P.w / 2, P.y + P.h - (small ? 11 : 19), px, {halo: 0, w: 600, c});
    });
  };
  /* 돋보기: 네모를 줄이며 바닥을 키운다. 가로 z 배, 세로 z² 배 */
  const lens = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = cut(m, 1, 1.15), k = still ? .8 : key(t, [[0, 0], [.7, 0], [4.4, 1], [7.4, 1], [8.8, 0]]), z = 32 ** k, a = 1 / z, px = small ? 13 : 16; sheet(g, P, small);
    const o = {q: 0, x0: -1.05, x1: 1.75, y1: 3, t: P.y + (small ? 26 : 46), b: P.y + P.h - (small ? 26 : 44), c: SH[0], land: LAND[0], para: 4}, K = valley(g, m, P, o), H = 2.5; pen.text(g, small ? '원래 크기' : '원래 크기의 골짜기', P.x + (small ? 8 : 18), P.y + (small ? 14 : 24), px, {al: 'left', halo: 0, w: 600});
    const x1 = K.X(-a), x2 = K.X(a), y1 = K.Y(H * a * a), y2 = K.Y(-.12 * a * a * 2.5), B = {x: Q.x, y: Q.y, w: Q.w, h: Q.h}, bx = [min(x1, K.X(0) - 4), max(x2, K.X(0) + 4), min(y1, K.Y(0) - 5), max(y2, K.Y(0) + 3)];
    g.save(); pen.area(g, [[bx[1], bx[2]], [B.x, B.y + 6], [B.x, B.y + B.h - 6], [bx[1], bx[3]]], 'rgba(160,58,148,.1)'); g.restore(); pen.line(g, [[bx[0], bx[2]], [bx[1], bx[2]], [bx[1], bx[3]], [bx[0], bx[3]], [bx[0], bx[2]]], KC, small ? 2 : 3.2);
    sheet(g, Q, small); g.save(); clip(g, Q, small); valley(g, m, Q, {f: x => M.U(0, x * a) / (a * a), x0: -1, x1: 1, y1: H, t: Q.y + (small ? 32 : 56), b: Q.y + Q.h - (small ? 30 : 50), c: SH[0], land: LAND[0], para: 4}); g.restore(); g.beginPath(); g.roundRect(Q.x, Q.y, Q.w, Q.h, small ? 8 : 12); g.strokeStyle = KC; g.lineWidth = small ? 2 : 3.2; g.stroke();
    pen.text(g, small ? `가로 ${num(z)}배, 세로 ${num(z * z)}배` : `가로 ${num(z)}배, 세로 ${num(z * z).replace(/\B(?=(\d{3})+$)/g, ',')}배로 확대`, Q.x + Q.w / 2, Q.y + (small ? 14 : 26), px, {halo: 0, w: 600, c: KC}); pen.text(g, `점선 포물선과 ${num(100 * M.bend(0, a))}% 어긋나요`, Q.x + Q.w / 2, Q.y + Q.h - (small ? 12 : 20), px, {halo: 0, c: C.ink});
  };
  /* 접선의 기울기와 되돌리는 힘: 위는 에너지, 아래는 같은 자리의 힘 */
  const bow = (g, w, h, m) => {
    const {small, t} = m, x = still ? .32 : .4 * sin(t * TAU / 6.4 + .5), px = small ? 13 : 16;
    cut(m, 1, 1).forEach((P, i) => {
      const q = i + 1, c = SH[q], f = M.F(q, x), y1 = P.y + P.h * .55; sheet(g, P, small); pen.text(g, `U″ = ${M.curv(q)} N/m`, P.x + P.w / 2, P.y + (small ? 14 : 25), small ? 14 : 18, {halo: 0, w: 600, c: KC});
      const K = valley(g, m, P, {q, x0: -.62, x1: .62, y1: 1.05, t: P.y + (small ? 26 : 42), b: y1 - (small ? 6 : 14), c, land: LAND[q]}), s = -f * (K.Y(0) - K.Y(1)) / (K.X(1) - K.X(0)), l = (small ? 34 : 76) / hypot(1, s), X = K.X(x), Y = K.Y(M.U(q, x)); pen.line(g, [[X - l, Y + s * l], [X + l, Y - s * l]], KC, small ? 2.2 : 3.6); bead(g, K, x, small ? 5 : 9, c);
      const y0 = y1 + (P.y + P.h - y1) * .46, S = (P.y + P.h - y1) * (small ? .3 : .34) / 4, FY = v => y0 - v * S; pen.line(g, [[K.l, y0], [K.r, y0]], '#8b97a2', 1.6); pen.line(g, [[K.X(0), y0 - S * 4.3], [K.X(0), y0 + S * 4.3]], '#c3ccd5', 1.4); line(g, {X: K.X, Y: FY}, v => M.F(q, v), -.42, .42, C.red, small ? 2.2 : 3.4); pen.line(g, [[X, Y], [X, FY(f)]], GREY, small ? 1.3 : 2, [4, 4]);
      pen.dot(g, X, FY(f), small ? 5.6 : 9, '#fff'); pen.dot(g, X, FY(f), small ? 4.2 : 7, C.red); pen.text(g, small ? '힘' : '되돌리는 힘', K.l + 2, y0 + S * 4 + (small ? 1 : 0), px, {al: 'left', c: C.red, w: 600}); pen.text(g, `${num(abs(f), 1)} N`, K.r - 2, y0 - S * 4 - (small ? 1 : 0), small ? 15 : 22, {al: 'right', c: C.red, w: 600});
    });
  };
  /* 같은 시간에 오간 횟수 */
  const race = (g, w, h, m) => {
    const {small, t} = m, S = stage(m), u = still ? TAU * .999 : min(TAU, t % (TAU + 1.8)), px = small ? 13 : 16, H = S.h / 3, gap = small ? 5 : 10;
    [1, 0, 2].forEach((q, i) => {
      const B = {x: S.x, y: S.y + H * i + (i ? gap / 2 : 0), w: S.w, h: H - (i % 2 ? gap : gap / 2)}, c = SH[q], iw = small ? 74 : 150, T = M.small(q, 1), n = floor(u / T + .004), a = B.x + iw + (small ? 14 : 34), b = B.x + B.w - (small ? 62 : 140), cx = (a + b) / 2, y = B.y + B.h * (small ? .8 : .78), x = cx + (b - a) * .4 * cos(TAU * (still ? .12 : u / T)); sheet(g, B, small);
      valley(g, m, {x: B.x + 2, w: iw}, {q, x0: -.75, x1: .75, y1: 1.05, t: B.y + (small ? 7 : 12), b: B.y + B.h - (small ? 9 : 18), c, land: LAND[q]}); rail(g, a, b, y, small); puck(g, x, y, small, c); pen.text(g, `U″ = ${M.curv(q)}`, a, B.y + (small ? 13 : 22), px, {al: 'left', halo: 0, w: 600, c: KC});
      for (let j = 0; j < 3; j++) if (j < M.curv(q) ** .5) { const X = cx + (small ? 24 : 60) + j * (small ? 17 : 30), Y = B.y + (small ? 13 : 22), r = small ? 5 : 9; if (j < n) pen.dot(g, X, Y, r, c); else ring(g, X, Y, r - 1, '#c3ccd5', 1.6); }
      pen.text(g, `${n}번`, B.x + B.w - (small ? 31 : 70), B.y + B.h * .34, small ? 18 : 30, {halo: 0, w: 600, c}); pen.text(g, `${num(T, 1)}초`, B.x + B.w - (small ? 31 : 70), B.y + B.h * .72, px, {halo: 0, c: T0C, w: 600});
    });
  };
  /* 작은 폭과 큰 폭: 분자 꼴 */
  const late = (g, w, h, m) => {
    const {small, t} = m, [P, Q] = cut(m, 1, 1.15), W = 8.4, u = still ? 4 : min(W, t % (W + REST)), px = small ? 13 : 16, L = [[.15, SH[1]], [1, TC]]; sheet(g, P, small);
    const o = {q: 0, x0: -.95, x1: 1.75, y1: 2.3, t: P.y + (small ? 28 : 48), b: P.y + P.h - (small ? 24 : 40), c: SH[0], land: LAND[0], para: 4}, K = valley(g, m, P, o); pen.text(g, small ? '점선: 포물선' : '점선은 바닥에 맞춘 포물선', P.x + (small ? 8 : 18), P.y + (small ? 14 : 24), px, {al: 'left', halo: 0, c: C.soft});
    const E = K.Y(M.U(0, 1)); pen.line(g, [[K.X(M.swing(0, 1).left), E], [K.X(1), E]], TC, small ? 1.6 : 2.4, [5, 4]); for (const [A, c] of [...L].reverse()) bead(g, K, back(M.where(0, 1, A, u), A, t, W), small ? 5.6 : 10, c);
    const R = plot(g, m, Q, {l: 14, x1: W, y0: -1.15, y1: 1.45, xs: small ? [4, 8] : [2, 4, 6, 8], ys: [], xn: '시간 (초)', yn: small ? '자리 ÷ 폭' : '흔든 폭에 견준 자리'}); for (const [A, c] of L) { line(g, R, q => M.where(0, 1, A, q) / A, 0, u, c, small ? 2.4 : 4); pen.dot(g, R.X(u), R.Y(M.where(0, 1, A, u) / A), small ? 4.4 : 7.5, c); }
    pen.text(g, small ? '0.15 m' : '폭 0.15 m: 3.2초', R.l + (small ? 6 : 14), R.t + (small ? 4 : 2), px, {al: 'left', c: SH[1], w: 600}); pen.text(g, small ? '1 m' : '폭 1 m: 4.1초', small ? R.r : R.r - 4, R.t + (small ? 4 : 2), px, {al: 'right', c: TCT, w: 600});
  };
  /* 폭을 줄이면 세 골짜기 모두 1배로 */
  const dial = m => (m.mem.own || still ? m.s.A : key(m.t, [[0, 1], [.8, 1], [4.6, .02], [7.2, .02], [8.8, 1]]));
  let kept = null; const table3 = () => kept || (kept = [0, 1, 2].map(q => Array.from({length: 56}, (_, i) => M.ratio(q, i * .02))));
  const gather = (g, w, h, m) => {
    const {small, mem} = m, [P, Q] = cut(m, .85, 1.15), A = max(.02, dial(m)), px = small ? 13 : 16, x = M.where(0, 1, A, (still ? .06 : mem.w % 1) * M.period(0, 1, A)); sheet(g, P, small);
    const K = valley(g, m, P, {q: 0, ...WIN[0], t: P.y + (small ? 28 : 48), b: P.y + P.h - (small ? 26 : 44), c: SH[0], land: LAND[0], para: 4}), E = K.Y(M.U(0, A)); pen.line(g, [[K.X(M.swing(0, A).left), E], [K.X(A), E]], AC, small ? 2 : 3); bead(g, K, x, small ? 5.4 : 9.5, SH[0]); pen.text(g, `폭 ${num(A, 2)} m`, P.x + P.w / 2, P.y + (small ? 14 : 24), small ? 14 : 18, {halo: 0, w: 600, c: AC});
    const R = plot(g, m, Q, {l: 34, x1: 1.12, y0: .74, y1: 1.36, xs: small ? [.5, 1] : [.2, .4, .6, .8, 1], ys: small ? [.8, 1, 1.2] : [.8, .9, 1, 1.1, 1.2, 1.3], yf: v => trim(v, 1), xn: '흔든 폭 (m)', yn: small ? '주기 ÷ 어림' : '정확한 주기 ÷ 어림한 주기', xc: AC, yc: TCT}); pen.line(g, [[R.l, R.Y(1)], [R.r, R.Y(1)]], T0C, small ? 1.6 : 2.6, [6, 5]); pen.line(g, [[R.X(A), R.t], [R.X(A), R.b]], 'rgba(28,122,74,.45)', small ? 1.4 : 2, [4, 4]);
    [[0, .72, -1], [1, .76, -1], [2, .66, 1]].forEach(([q, a, d]) => { pen.line(g, table3()[q].map((v, i) => [R.X(i * .02), R.Y(v)]), SH[q], small ? 2.4 : 4); pen.text(g, NAME[q], R.X(a) - (d < 0 && !q ? (small ? 18 : 34) : 0), R.Y(M.ratio(q, a)) + d * (small ? 14 : 22), px, {c: SH[q], w: 600}); });
    for (const q of [0, 1, 2]) { pen.dot(g, R.X(A), R.Y(M.ratio(q, A)), small ? 5.6 : 9, '#fff'); pen.dot(g, R.X(A), R.Y(M.ratio(q, A)), small ? 4.2 : 7, SH[q]); }
  };
  /* 바꿔 보기: 정확한 구슬과 포물선 위의 구슬 */
  const seat = m => { const {small, s} = m, [P, Q] = cut(m, 1, 1.1), q = s.q; return {P, Q, o: {q, ...WIN[q], t: P.y + (small ? 28 : 48), b: P.y + P.h - (small ? 26 : 44), c: SH[q], land: LAND[q], para: M.curv(q)}}; };
  const loose = (g, w, h, m) => {
    const {small, s, ui, t} = m, {P, Q, o} = seat(m), W = 8, u = still ? 5 : min(W, t % (W + REST)), px = small ? 13 : 16, k = M.curv(s.q), near = q => s.A * cos(sqrt(k / s.m) * q), real = q => M.where(s.q, s.m, s.A, q); sheet(g, P, small); const K = valley(g, m, P, o), held = m.hold === 'A';
    pen.text(g, `${NAME[s.q]}, ${trim(s.m, 1)} kg`, P.x + P.w / 2, P.y + (small ? 14 : 24), px, {halo: 0, w: 600, c: SH[s.q]});
    if (!ui.hush) { bead(g, K, held ? s.A : back(near(u), s.A, t, W), small ? 5 : 9, '#a9b2ba', x => k * x * x / 2); bead(g, K, held ? s.A : back(real(u), s.A, t, W), small ? 5.6 : 10, TC); }
    if (ui.hush) { sheet(g, Q, small); wait(g, Q, small, '? 초'); pen.text(g, `어림한 주기 ${num(T0(s), 2)}초`, Q.x + Q.w / 2, Q.y + (small ? 20 : 40), px, {halo: 0, w: 600, c: T0C}); bead(g, K, held || still ? s.A : M.where(s.q, s.m, s.A, 0), small ? 5.6 : 10, TC); }
    else {
      const R = plot(g, m, Q, {l: 30, x1: W, y0: -1.4, y1: 1.4, xs: small ? [4, 8] : [2, 4, 6, 8], ys: [-1, 0, 1], xn: '시간 (초)', yn: '자리 (m)'}); line(g, R, near, 0, u, GREY, small ? 1.8 : 2.8, [6, 5], 150); line(g, R, real, 0, u, TC, small ? 2.6 : 4.2, null, 150); pen.dot(g, R.X(u), R.Y(real(u)), small ? 5 : 8.5, TC);
      pen.text(g, small ? '정확' : '정확한 자리', R.r - (small ? 48 : 108), Q.y + (small ? 13 : 24), px, {al: 'right', halo: 0, c: TCT, w: 600}); pen.text(g, small ? '어림' : '어림한 자리', R.r, Q.y + (small ? 13 : 24), px, {al: 'right', halo: 0, c: GREY, w: 600});
    }
    for (const n of pit.knobs(m)) pen.knob(g, n.x, n.y, AC, 'x', m.hot === 'A' || held, small ? 11 : 14);
  };
  /* U = x⁴ − 2x²: 봉우리와 두 바닥 */
  const twin = (g, w, h, m) => {
    const {small, ui, t} = m, [P, Q] = cut(m, 1.25, 1), done = ui.twin === 2, px = small ? 13 : 17; sheet(g, P, small); const K = valley(g, m, P, {f: x => (x * x - 1) ** 2, x0: -1.62, x1: 1.62, y1: 2, t: P.y + (small ? 26 : 44), b: P.y + P.h - (small ? 34 : 60), c: SH[3], land: LAND[3]});
    if (done) line(g, K, x => 4 * (x - 1) ** 2, .36, 1.62, GREY, small ? 1.8 : 2.8, [6, 5]); const y = M.where(5, 2, .16, still ? .2 : t); bead(g, K, 1 + y, small ? 5.6 : 10, SH[3]); const b = P.y + P.h - (small ? 12 : 22); for (const v of [-1, 0, 1]) pen.text(g, `${num(v)}`, K.X(v), b, px, {halo: 0, c: v === 1 && done ? KC : C.soft, w: v === 1 && done ? 600 : 400}); pen.text(g, 'x (m)', P.x + P.w - (small ? 8 : 16), P.y + (small ? 13 : 24), px, {al: 'right', halo: 0, c: C.soft});
    sheet(g, Q, small); const L = done ? [['U″ = 12x² − 4', KC], ['x = 1에서 8 N/m', KC], ['ω² = 8 ÷ 2 = 4', TCT], ['ω = 2 rad/s', TCT]] : [['U = x⁴ − 2x²', SH[3]], ['m = 2 kg', MC], ['ω = ?', TCT]]; L.forEach(([s, c], i) => pen.text(g, s, Q.x + Q.w / 2, Q.y + Q.h * (i + 1) / (L.length + 1), small ? 15.5 : 25, {halo: 0, w: 600, c}));
  };
  /* ══ 2. 처음 조건 ══ 위에서 내려다본 공기 탁자. 세로가 자리 x (위가 +), 원의 가로는 v/ω (오른쪽이 +) */
  const XC = C.green, VC = C.blue, WC = '#7a5b2e', LC = '#6a55b8', AMC = C.orange, AMT = C.orangeT, PH = C.plum;
  const LEG = s => s.v / s.w, AM = s => M.amp(s.x, s.v, s.w), DEG = s => (AM(s) < .05 ? 0 : M.phase(s.x, s.v, s.w) * 180 / PI), sg = (x, d = 0) => (abs(x) < .5 * 10 ** -d ? '0' : (x > 0 ? '+' : '') + num(x, d)), par = (x, d = 1) => (x < -.05 ? `(${trim(x, d)})` : trim(x, d));
  const table = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e4eaf4', '#f8f9fd');
  const start = {
    k: '처음 조건', nick: '처음 자리와 속도',
    s: {x: 6, v: -16, w: 2}, b: {x: 6, v: 0, w: 2}, act: 'v', cols: '1.2fr 1.1fr 1.1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '처음 속도 v₀', u: 'cm/s', min: -20, max: 20, step: 1, x0: 0, c: VC, fmt: x => sg(x), tag: () => ''},
      w: {i: 1, at: [0, 1], n: '각진동수 ω', u: 'rad/s', min: 2, max: 4, step: .5, d: 1, x0: 2, fmt: x => trim(x, 1), c: WC, tag: () => ''},
      x: {i: 1, at: [1, 0], n: '처음 자리 x₀', u: 'cm', min: -10, max: 10, step: 1, x0: 0, c: XC, fmt: x => sg(x), tag: () => ''},
      l: {at: [1, 1], n: '속도의 몫 v₀/ω', u: 'cm', d: 1, fmt: x => (abs(x) < .05 ? '0' : (x > 0 ? '+' : '') + trim(x, 1)), c: LC, f: LEG, lo: () => -10, hi: () => 10, tag: () => '', e: s => `${tint(VC, num(s.v))} ÷ ${tint(WC, trim(s.w, 1))}`},
      A: {at: [2, 0], n: '진폭 A', u: 'cm', d: 1, fmt: x => trim(x, 1), c: AMC, t: AMT, f: AM, lo: () => 0, hi: () => 15, e: s => `√(${tint(XC, par(s.x, 0))}² + ${tint(LC, par(LEG(s)))}²)`},
      f: {at: [2, 1], n: '위상 φ', u: '°', c: PH, f: DEG, fmt: x => sg(x), lo: () => -180, hi: () => 180, tag: () => '', e: s => (AM(s) < .05 ? '흔들리지 않아요' : `tan φ = −${tint(LC, par(LEG(s)))} ÷ ${tint(XC, par(s.x, 0))}`)},
    },
    l: [['v', 'l', '빠를수록 멀리'], ['w', 'l'], ['x', 'A', '직각으로 더해요'], ['l', 'A'], ['x', 'f'], ['l', 'f', '출발점의 각']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '가운데 쪽으로 치며 놓으면<br>흔들리는 폭은 어떻게 될까요?', p: '용수철에 매단 퍽을 가운데에서 6 cm 떨어진 곳에 두었어요. 왼쪽은 가만히 놓고, 오른쪽은 가운데를 향해 톡 쳐서 보내요. 공기 탁자라 마찰은 없어요.',
        s: {x: 6, v: -16, w: 2}, show: [], fix: 1, ui: {duo: 1}, ask: ['6 cm보다 좁아진다', '그대로 6 cm다', '6 cm보다 넓어진다'],
        a: {h: '10 cm까지<br>더 넓게 흔들려요', show: ['A'], ui: {duo: 2}, p: ['반대쪽으로 밀려 보이지만, 더 빠르게 가운데를 지나서 건너편 10 cm까지 가요.', '처음 속도도 흔들림에 보태져요. 가운데를 더 빠르게 지나서 건너편 10 cm까지 가요.', '맞아요. 어느 쪽으로 치든 에너지가 늘어요. 그런데 왜 하필 10 cm일까요?']},
        go: '왜 10 cm일까요?',
      },
      {
        k: '한 점', h: '자리와 속도를 함께 찍으면<br>점이 원을 돌아요', p: '세로는 자리 x, 가로는 속도를 ω로 나눈 v/ω예요. 퍽이 끝에서 멈추면 점은 맨 위나 아래, 가운데를 가장 빠르게 지나면 옆 끝에 있어요. 점은 고른 빠르기 ω로 돌아요.',
        s: {x: 6, v: -16, w: 2}, show: ['l'], lit: ['v', 'w', 'x', 'l'], fix: 1, ui: {spin: 1, legs: 1},
      },
      {
        k: '진폭', h: '속도의 몫만큼 옆에서 떠나<br>반지름이 커져요', p: '6 cm 위로, 다시 옆으로 8 cm 간 곳이 출발점이에요. 두 길이는 직각이라 그대로 더하지 않아요. √(6² + 8²) = 10 cm가 원의 반지름, 곧 <b>진폭</b>이에요.',
        s: {x: 6, v: -16, w: 2}, show: ['l', 'A'], lit: ['v', 'w', 'x', 'l', 'A'], fix: 1, ui: {grow: 1, legs: 1},
      },
      {
        k: '에너지', h: '두 넓이는 서로 주고받고<br>더한 값은 그대로예요', p: '자리의 제곱에 k/2를 곱하면 위치 에너지, v/ω의 제곱에 k/2를 곱하면 운동 에너지예요. 언제 재도 합은 A² = 100이니, 처음 한순간만 알면 진폭을 알 수 있어요.',
        s: {x: 6, v: -16, w: 2}, show: ['l', 'A'], lit: ['x', 'l', 'A'], fix: 1, ui: {area: 1},
      },
      {
        k: '위상', h: '출발점의 각만큼<br>코사인이 앞서 가요', p: '맨 위에서 시계 반대쪽으로 잰 출발점의 각이 <b>위상</b> φ예요. 가운데 쪽으로 치면 이미 53° 돈 곳에서 떠나는 셈이라 곡선이 왼쪽으로 밀려요. 바깥쪽으로 치면 φ는 −예요.',
        s: {x: 6, v: -16, w: 2}, show: ['l', 'f'], lit: ['x', 'l', 'f'], fix: 1, ui: {phase: 1},
      },
      {
        k: '합치기', h: '어떤 속도로 떠나도<br>반 바퀴마다 다시 만나요', p: '6 cm에서 가만히 놓거나 어느 쪽으로 치거나, 진폭과 위상은 제각각이에요. 그래도 ω가 같으니 원 위의 세 점이 함께 돌아서 반 바퀴 뒤에는 모두 −6 cm를 지나요.',
        s: {x: 6, v: -16, w: 2}, fix: 1, ui: {trio: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (AM(s) < .05 ? '가운데에 가만히 두면<br>흔들리지 않아요' : `진폭 ${trim(AM(s), 1)} cm, 위상 ${sg(DEG(s))}°로<br>흔들려요`), p: '원 위의 출발점을 끌어 보세요. 위아래는 처음 자리, 옆은 처음 속도예요. ω를 키우면 같은 속도도 작은 몫이 돼요. <b>A = √(x₀² + (v₀/ω)²)</b>',
        s: {x: 5, v: 12, w: 2}, b: {x: 6, v: 0, w: 2}, ui: {spin: 1, legs: 1, c: 1, arc: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '4분의 1바퀴 뒤에 +7 cm를<br>지나도록 속도를 정하세요', p: '처음 자리는 +5 cm, ω는 2 rad/s예요. 출발점을 4분의 1바퀴 돌리면 어디로 갈지 떠올리며 처음 속도를 맞춰 보세요.',
            s: {x: 5, v: -6, w: 2}, b: {x: 5, v: -6, w: 2}, act: 'v', show: ['l'], fix: ['x', 'w'], ui: {gate: 1, legs: 1, c: 2}, btn: '퍽 보내기', after: {gate: 2, c: 0}, then: m => { m.t = 0; },
            ok: ({s}) => abs(LEG(s) - 7) < .3, yes: '맞았어요. +14 cm/s예요', yp: '4분의 1바퀴를 돌면 옆으로 간 길이가 그대로 자리가 돼요. x = v₀/ω = 7 cm이니 v₀ = 7 × 2 = 14예요. 처음 자리 5 cm는 이 순간에 아무 몫도 하지 않아요.',
            no: ({s}) => `4분의 1바퀴 뒤에는 ${sg(LEG(s), 1)} cm를 지나요. 출발점의 두 길이 가운데 어느 것이 자리로 바뀔까요?`,
          },
          {
            h: '용수철에 매단 퍽의<br>진폭은 몇 cm일까요?', p: '0.5 kg 퍽을 용수철 상수 4.5 N/m인 용수철에 매달았어요. 가운데에서 3 cm인 곳에서 12 cm/s로 쳐서 보내요.',
            s: {x: 3, v: 12, w: 3}, b: {x: 3, v: 12, w: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, ask: ['5 cm', '7 cm', '약 12.4 cm'], ok: 0,
            yes: '맞았어요. 5 cm예요', yp: 'ω = √(4.5 ÷ 0.5) = 3 rad/s이니 속도의 몫은 12 ÷ 3 = 4 cm예요. √(3² + 4²) = 5 cm예요.',
            why: ['', '3과 4를 그대로 더했어요. 자리와 속도의 몫은 원에서 서로 직각이에요.', '속도 12를 ω로 나누지 않고 제곱해 더했어요. 단위가 다른 두 값은 더할 수 없어요.'],
          },
          {
            h: '가운데를 − 쪽으로 지날 때<br>0초로 하면 φ는 얼마일까요?', p: '퍽이 가운데를 아래(−)로 지나는 순간에 시계를 눌렀어요. x = A cos(ωt + φ)로 써요.',
            s: {x: 0, v: -16, w: 2}, b: {x: 0, v: -16, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {sign: 1}, after: {sign: 2}, ask: ['−90°', '0°', '+90°'], ok: 2,
            yes: '맞았어요. +90°예요', yp: '속도가 −라서 출발점은 원의 왼쪽 끝이에요. 맨 위에서 시계 반대쪽으로 90° 돈 곳이지요. cos(ωt + 90°) = −sin ωt라 바로 −로 내려가요.',
            why: ['cos(ωt − 90°) = sin ωt라면 0초 바로 뒤에 +로 올라가요. 퍽은 어느 쪽으로 가고 있나요?', 'φ = 0이면 0초에 맨 끝에 멈춰 있어야 해요. 지금은 가운데를 지나고 있어요.', ''],
          },
          {
            h: '똑같이 치는데 용수철만 아주<br>세게 바꾸면 진폭은요?', p: '처음 자리 6 cm와 처음 속도는 그대로예요. 용수철을 끝없이 세게 바꿔 가요.',
            s: {x: 6, v: -16, w: 2}, b: {x: 6, v: -16, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {stiff: 1}, after: {stiff: 2}, then: m => { m.t = 0; }, ask: ['0에 가까워진다', '6 cm에 가까워진다', '끝없이 커진다'], ok: 1,
            yes: '맞았어요. 6 cm에 가까워져요', yp: 'ω가 커지면 v₀/ω가 0에 가까워져요. 처음 자리에 담긴 에너지에 견주면 친 에너지는 아무것도 아니게 돼요.',
            why: ['처음에 6 cm 떨어진 곳에서 떠나는데 진폭이 그보다 작을 수 있을까요?', '', '용수철이 세지면 같은 거리에 담기는 에너지도 함께 커져요. 진폭은 두 에너지의 견줌이 정해요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = trio(m); return [{id: 'p', x: G.cx + LEG(m.s) * G.k, y: G.cy - m.s.x * G.k, r: 36}]; },
    pull(m, id, x, y) { const G = trio(m), {s} = m; m.mem.own = 1; const v = clamp(round((x - G.cx) / G.k * s.w), -20, 20); m.set(m.ui.c === 2 ? {v} : {v, x: clamp(round((G.cy - y) / G.k), -10, 10)}, 'v'); },
    draw(g, w, h, m) { table(g, w, h); if (m.ui.duo) duo(g, w, h, m); else three(g, w, h, m); },
  };
  /* 원 · 공기 탁자 · 시간 그래프의 자리. 셋의 높이가 같은 자(k px/cm)를 쓴다 */
  const trio = m => { const {small, ui} = m, [P, S, Q] = cut(m, ...(small ? [1, .28, 1] : [.95, .3, 1.2])), W = P.w - (small ? 24 : 34) - (ui.c === 1 ? (small ? 10 : 20) : 0), sp = ui.area || ui.c === 1 ? 14.6 : ui.calc ? 6.9 : 11.5, k = min(W, P.h) / 2 / sp; return {P, S, Q, sp: min(sp, 11.5), cx: P.x + W / 2 + (small ? 1 : 4), cy: P.y + P.h / 2, k}; };
  const coil = (g, x, y1, y2, small) => { const n = 9, a = small ? 5 : 9, L = [[x, y1], [x, y1 + 5]], z = y2 - 5; for (let i = 0; i < n; i++) L.push([x + (i % 2 ? a : -a), y1 + 5 + (z - y1 - 5) * (i + .5) / n]); L.push([x, z], [x, y2]); pen.line(g, L, '#7d8a97', small ? 1.5 : 2.4); };
  const disc = (g, x, y, small, c = '#e0713a') => { const r = small ? 8 : 15; pen.dot(g, x, y + (small ? 1.5 : 3), r, 'rgba(40,50,70,.22)'); pen.dot(g, x, y, r + 1.2, '#fff'); pen.dot(g, x, y, r, c); ring(g, x, y, r * .55, 'rgba(255,255,255,.75)', small ? 1.4 : 2.4); };
  const stick = (g, x, y, d, small) => { const r = small ? 7 : 13; pen.line(g, [[x, y], [x + (small ? 9 : 18), y - d * (small ? 22 : 42)]], '#8a5a3a', small ? 4 : 7); pen.box(g, x - r, y - r * .42, r * 2, r * .84, 3, '#3f4b56'); };
  /* 공기 탁자의 한 줄: 위에 벽, 용수철, 퍽. y 는 자리(cm) */
  const lane = (g, m, S, cx, cy, k, L, o = {}) => {
    const {small} = m; if (!o.bare) { sheet(g, S, small, '#f4f7fb'); g.save(); clip(g, S, small); for (let y = S.y + 8; y < S.y + S.h; y += small ? 11 : 17) for (let x = S.x + 6; x < S.x + S.w; x += small ? 11 : 17) pen.dot(g, x, y, small ? .8 : 1.2, '#cdd6e2'); g.restore(); }
    pen.line(g, [[S.x + 4, cy], [S.x + S.w - 4, cy]], '#9aa7b5', small ? 1.2 : 1.8, [5, 4]); for (const {x, c, dx = 0} of L) { coil(g, cx + dx, S.y + 1, cy - x * k - (small ? 8 : 15), small); disc(g, cx + dx, cy - x * k, small, c); }
  };
  const wave = (g, m, Q, G, W, o = {}) => {
    const {small} = m, l = Q.x + (small ? 28 : 52), r = Q.x + Q.w - (small ? 8 : 20), px = small ? 13 : 15, K = {X: t => l + (r - l) * t / W, Y: x => G.cy - x * G.k, l, r}; sheet(g, Q, small);
    for (const v of [-10, -5, 5, 10]) if (abs(v) < G.sp) { pen.line(g, [[l, K.Y(v)], [r, K.Y(v)]], '#e6eaf0', 1.2); if (!small || v % 10 === 0 || G.sp < 10) pen.text(g, num(v), l - (small ? 4 : 8), K.Y(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, G.cy], [r, G.cy]], '#8b97a2', 1.6); pen.line(g, [[l, K.Y(G.sp - .7)], [l, K.Y(.7 - G.sp)]], '#8b97a2', 1.6); pen.text(g, '0', l - (small ? 4 : 8), G.cy, px, {al: 'right', halo: 0, c: C.soft});
    pen.text(g, small ? 'x (cm)' : '자리 x (cm)', Q.x + (small ? 6 : 14), Q.y + (small ? 11 : 18), px, {al: 'left', halo: 0, w: 600, c: XC}); pen.text(g, small ? '시간' : '시간 t (초)', r, Q.y + Q.h - (small ? 10 : 15), px, {al: 'right', halo: 0, c: C.soft}); if (!small) for (let t = 1; t <= W; t++) pen.line(g, [[K.X(t), G.cy - 4], [K.X(t), G.cy + 4]], '#8b97a2', 1.4); return K;
  };
  /* 원: 축, 원둘레, 출발점, 지금 점 */
  const orbit = (g, m, G, s, o = {}) => {
    const {small} = m, {P, cx, cy, k} = G, px = small ? 13 : 15, A = AM(s), at = (x, l) => [cx + l * k, cy - x * k]; sheet(g, P, small); g.save(); clip(g, P, small);
    pen.line(g, [[P.x + 6, cy], [P.x + P.w - 6, cy]], '#a4b0bc', 1.5); pen.line(g, [[cx, P.y + 6], [cx, P.y + P.h - 6]], '#a4b0bc', 1.5); g.restore();
    pen.text(g, 'x', cx + (small ? 8 : 13), P.y + (small ? 10 : 17), px, {c: XC, w: 600}); pen.text(g, 'v/ω', P.x + P.w - (small ? 14 : 24), cy + (small ? 11 : 17), px, {c: LC, w: 600});
    if (!o.bare) { ring(g, cx, cy, A * k, AMC, small ? 1.8 : 3); const p = at(s.x, LEG(s)); if (o.legs) { pen.line(g, [[cx, cy], [cx, p[1]]], XC, small ? 3 : 5); pen.line(g, [[cx, p[1]], p], LC, small ? 3 : 5); pen.line(g, [[cx, cy], p], AMC, small ? 2 : 3.4); } }
    return at;
  };
  const dotAt = (g, p, small, c) => { pen.dot(g, ...p, small ? 6 : 10, '#fff'); pen.dot(g, ...p, small ? 4.6 : 8, c); };
  /* 맨 위에서 시계 반대쪽으로 잰 각 */
  const arc = (g, G, a, r, small, t) => { const L = []; for (let i = 0; i <= 30; i++) { const q = a * i / 30; L.push([G.cx - sin(q) * r, G.cy - cos(q) * r]); } pen.area(g, [[G.cx, G.cy], ...L], 'rgba(160,58,148,.16)'); pen.line(g, L, PH, small ? 2.2 : 3.6); if (t) pen.text(g, t, G.P.x + (small ? 6 : 14), G.P.y + (small ? 12 : 20), small ? 13 : 17, {al: 'left', c: PH, w: 600}); };
  const duo = (g, w, h, m) => {
    const {small, ui, t, s} = m, on = ui.duo === 2, W = TAU, u = still ? 2 : t % W, px = small ? 13 : 16;
    cut(m, 1, 1).forEach((B, i) => {
      const S = {x: B.x, y: B.y + (small ? 24 : 40), w: small ? 46 : 92, h: B.h - (small ? 24 : 40)}, Q = {x: B.x + S.w + (small ? 3 : 8), y: S.y, w: B.w - S.w - (small ? 3 : 8), h: S.h}, k = S.h / 2 / (small ? 12.6 : 12.4), cy = S.y + S.h / 2, cx = S.x + S.w / 2, st = {x: s.x, v: i ? s.v : 0, w: s.w}, go = !i || on, f = q => M.pos(st.x, st.v, st.w, q), c = i ? AMC : XC;
      pen.text(g, i ? (small ? '치며 놓기' : '가운데 쪽으로 치며 놓기') : '가만히 놓기', B.x + B.w / 2, B.y + (small ? 11 : 19), px, {halo: 0, w: 600, c: i ? AMT : XC}); lane(g, m, S, cx, cy, k, [{x: go ? f(u) : s.x, c}]);
      const l = Q.x + 6, r = Q.x + Q.w - 6, X = q => l + (r - l) * q / W, Y = v => cy - v * k; sheet(g, Q, small); pen.line(g, [[l, cy], [r, cy]], '#8b97a2', 1.5);
      if (!go) { const y = cy - s.x * k - (small ? 13 : 24) - (still ? .5 : (1 - ease((t % 1.6) / .5)) + ease((t % 1.6 - 1) / .5)) * (small ? 9 : 18); stick(g, cx, y, 1, small); force(g, cx, cy - (s.x - 1.9) * k, cx, cy - (s.x - 5.2) * k, VC, small ? 3.6 : 6); pen.text(g, '?', (l + r) / 2, cy, small ? 32 : 60, {c: '#b7c0d2', w: 600, halo: 0}); return; }
      const A = AM(st); for (const d of [A, -A]) pen.line(g, [[l, Y(d)], [r, Y(d)]], c, small ? 1.3 : 2, [5, 4]); const L = []; for (let j = 0; j <= 120; j++) { const q = W * j / 120; if (q > u) break; L.push([X(q), Y(f(q))]); } L.push([X(u), Y(f(u))]); pen.line(g, L, c, small ? 2.6 : 4.2); pen.dot(g, ...L[L.length - 1], small ? 4.6 : 8, c); pen.text(g, `${num(A)} cm`, r - (small ? 2 : 8), Y(A) + (A > 9 ? (small ? 11 : 18) : -(small ? 10 : 16)), small ? 14 : 18, {al: 'right', w: 600, c: i ? AMT : XC});
    });
  };
  const three = (g, w, h, m) => {
    const {small, ui, t, mem} = m, s = {...m.s}, G = trio(m), {P, S, Q, cx, cy, k} = G, px = small ? 13 : 16, sx = S.x + S.w / 2; let W = TAU, u = still ? .7 : null;
    if (ui.grow && !still) s.v *= key(t, [[0, 0], [1, 0], [4, 1], [7.4, 1], [8.6, 0]]); if (ui.stiff === 2) s.w = still ? 8 : key(t, [[0, 2], [1, 2], [5, 12], [8, 12], [9, 2]]);
    if (ui.trio) return meet(g, m, G); const T = TAU / s.w, loop = max(1, floor(W / T + .01)) * T; if (!still) u = t % loop; const f = q => M.pos(s.x, s.v, s.w, q), v = q => M.vel(s.x, s.v, s.w, q) / s.w;
    if (ui.calc || ui.sign || ui.stiff) return quiz(g, m, G, s, u, W, f, v);
    if (ui.phase) {
      const a = M.phase(s.x, s.v, s.w) * (still ? 1 : key(t, [[0, 0], [1, 0], [3.8, 1], [7.2, 1], [8.4, 0]])), A = AM(s), at = orbit(g, m, G, s); arc(g, G, a, 4.6 * k, small, `φ = ${sg(a * 180 / PI)}°`); const p = at(A * cos(a), -A * sin(a)); pen.line(g, [[cx, cy], p], AMC, small ? 2 : 3.4); dotAt(g, p, small, PH); lane(g, m, S, sx, cy, k, [{x: A * cos(a)}]);
      const K = wave(g, m, Q, G, W); line(g, K, q => A * cos(s.w * q), 0, W, GREY, small ? 1.6 : 2.6, [6, 5]); line(g, K, q => A * cos(s.w * q + a), 0, W, AMC, small ? 2.6 : 4.2); pen.line(g, [p, [K.l, p[1]]], 'rgba(160,58,148,.5)', small ? 1.3 : 2, [4, 4]); dotAt(g, [K.l, p[1]], small, PH);
      if (a > .12) { const y = K.Y(A) - (small ? 9 : 15), x1 = K.X(T), x2 = K.X(T - a / s.w); force(g, x1, y, x2, y, PH, small ? 3 : 5); } return;
    }
    if (ui.area) {
      const at = orbit(g, m, G, s), x = f(u), l = v(u), A2 = AM(s) ** 2, p = at(x, l), q = at(x, 0); const box = (X, Y, z, c) => { const L = [[X, Y], [X + z[0], Y], [X + z[0], Y + z[1]], [X, Y + z[1]]]; pen.area(g, L, c + '40'); pen.line(g, [...L, L[0]], c, small ? 1.2 : 2); };
      box(cx, cy, [abs(x) * k, -x * k], '#1c7a4a'); box(cx, q[1], [l * k, -abs(l) * k], LC); pen.line(g, [[cx, cy], q], XC, small ? 3 : 5); pen.line(g, [q, p], LC, small ? 3 : 5); pen.line(g, [[cx, cy], p], AMC, small ? 2 : 3.4); dotAt(g, p, small, AMC); lane(g, m, S, sx, cy, k, [{x}]);
      const K = plot(g, m, Q, {l: 34, x1: W, y1: 116, xs: small ? [3, 6] : [1, 2, 3, 4, 5, 6], ys: [50, 100], xn: '시간 (초)', yn: small ? '넓이 (cm²)' : '네모의 넓이 (cm²)'}), N = 90, a = [], b = []; for (let j = 0; j <= N; j++) { const z = u * j / N; a.push([K.X(z), K.Y(f(z) ** 2)]); b.push([K.X(z), K.Y(A2)]); }
      if (u > .02) { pen.area(g, [[K.l, K.b], ...a, [K.X(u), K.b]], 'rgba(28,122,74,.42)'); pen.area(g, [...a, ...b.reverse()], 'rgba(106,85,184,.42)'); pen.line(g, a, XC, small ? 1.6 : 2.6); } pen.line(g, [[K.l, K.Y(A2)], [K.r, K.Y(A2)]], AMC, small ? 2.4 : 4); pen.text(g, small ? 'x²' : '자리 x²', K.X(3.14), K.Y(18), small ? 14 : 17, {c: XC, w: 600}); pen.text(g, small ? '(v/ω)²' : '속도의 몫 (v/ω)²', K.X(2.15), K.Y(82), small ? 13 : 16, {c: LC, w: 600}); return;
    }
    /* 보통 모습: 원, 탁자, 그래프 */
    const hush = ui.gate === 1, go = !ui.grow && !hush && m.hold !== 'p', at = orbit(g, m, G, s, {legs: ui.legs}), p0 = at(s.x, LEG(s)), now = go ? u : 0, p = at(f(now), v(now)); if (ui.arc && AM(s) > 1) arc(g, G, M.phase(s.x, s.v, s.w), 1.7 * k, small);
    if (ui.legs && AM(s) > 2 && !ui.gate) { const e = s.x < 0 ? -1 : 1, d = LEG(s) < 0 ? 1 : -1; if (abs(s.x) > 2.5) pen.text(g, num(abs(s.x)), cx + d * (small ? 9 : 15), cy - s.x * k / 2, small ? 14 : 18, {c: XC, w: 600}); const z = LEG(s), up = (sqrt(AM(s) ** 2 - z * z / 4) - abs(s.x)) * k > (small ? 18 : 30); if (abs(z) > 2 && (up || abs(s.x) * k > 56)) pen.text(g, trim(abs(z), 1), cx + z * k * (up ? .5 : .42), p0[1] - (up ? e : -e) * (small ? 10 : 16), small ? 14 : 18, {c: LC, w: 600}); }
    if (go) { pen.line(g, [[cx, cy], p], 'rgba(217,100,12,.5)', small ? 1.6 : 2.6); ring(g, ...p0, small ? 5 : 9, AMC, small ? 2 : 3); } lane(g, m, S, sx, cy, k, [{x: f(now)}]); const K = wave(g, m, Q, G, W);
    if (!hush) { if (ui.grow) line(g, K, f, 0, W, AMC, small ? 2.6 : 4.2); else { line(g, K, f, 0, u, AMC, small ? 2.6 : 4.2); pen.line(g, [p, [K.X(u), p[1]]], 'rgba(217,100,12,.45)', small ? 1.3 : 2, [4, 4]); } }
    if (ui.grow || hush) { const a = s.v * (small ? .16 : .3) * k; force(g, sx, cy - s.x * k, sx, cy - s.x * k - a, VC, small ? 3.6 : 6); }
    if (ui.gate) { const X = K.X(T / 4), Y = K.Y(7), r = small ? 9 : 16; pen.line(g, [[X, K.Y(-10.8)], [X, K.Y(10.8)]], '#b9c2ca', 1.4, [4, 4]); ring(g, X, Y, r, '#fff', small ? 5 : 9); ring(g, X, Y, r, PH, small ? 3 : 5); pen.text(g, small ? '+7' : '+7 cm', X + r + (small ? 6 : 10), Y, small ? 14 : 18, {al: 'left', c: PH, w: 600}); pen.text(g, small ? '¼바퀴' : '4분의 1바퀴', X, K.Y(-10.8) + (small ? 9 : 14), px, {c: C.soft}); }
    if (go) { dotAt(g, [K.X(u), p[1]], small, AMC); dotAt(g, p, small, AMC); } else if (ui.grow) dotAt(g, p0, small, AMC);
    for (const n of start.knobs(m)) { const r = small ? 11 : 14; pen.knob(g, n.x, n.y, AMC, 'x', m.hot === 'p' || m.hold === 'p', r); if (ui.c === 1) for (const d of [1, -1]) pen.area(g, [[n.x, n.y + d * r * .62], [n.x - r * .3, n.y + d * r * .24], [n.x + r * .3, n.y + d * r * .24]], AMC); }
  };
  /* 같은 자리, 다른 속도 셋 */
  const meet = (g, m, G) => {
    const {small, t, s} = m, {S, Q, cx, cy, k} = G, W = TAU, T = TAU / s.w, L = [[-16, AMC], [0, XC], [16, VC]], z = t % 8.4, q = still ? T / 2 : T / 2 * (clamp((z - .7) / 2.2, 0, 1) + clamp((z - 4.3) / 2.2, 0, 1));
    const at = orbit(g, m, G, s, {bare: 1}); for (const [v, c] of L) ring(g, cx, cy, M.amp(s.x, v, s.w) * k, c, small ? 1.3 : 2, [5, 5]); const D = L.map(([v]) => at(M.pos(s.x, v, s.w, q), M.vel(s.x, v, s.w, q) / s.w)); pen.line(g, [D[0], D[2]], 'rgba(80,90,110,.35)', small ? 2 : 3.4); for (const [i, [, c]] of L.entries()) { pen.line(g, [[cx, cy], D[i]], c, small ? 1.4 : 2.2); dotAt(g, D[i], small, c); }
    sheet(g, S, small, '#f4f7fb'); pen.line(g, [[S.x + 4, cy], [S.x + S.w - 4, cy]], '#9aa7b5', small ? 1.2 : 1.8, [5, 4]); L.forEach(([v, c], i) => { const x = S.x + S.w * (i + .5) / 3, y = cy - M.pos(s.x, v, s.w, q) * k; pen.line(g, [[x, S.y + 2], [x, y]], '#aab5c0', small ? 1.2 : 2, [3, 3]); pen.dot(g, x, y, small ? 6.6 : 12, '#fff'); pen.dot(g, x, y, small ? 5.6 : 10.5, c); });
    const K = wave(g, m, Q, G, W / 2 + .2); for (const [i, z] of [T / 2, T].entries()) { ring(g, K.X(z), K.Y(i ? 6 : -6), small ? 9 : 15, PH, small ? 1.8 : 3, [4, 3]); } for (const [v, c] of L) { line(g, K, z => M.pos(s.x, v, s.w, z), 0, q, c, small ? 2.4 : 4); pen.dot(g, K.X(q), K.Y(M.pos(s.x, v, s.w, q)), small ? 4.4 : 7.5, c); }
  };
  const quiz = (g, m, G, s, u, W, f, v) => {
    const {small, ui, t} = m, {P, S, Q, cx, cy, k} = G, sx = S.x + S.w / 2, px = small ? 13 : 16, done = (ui.calc || ui.sign || ui.stiff) === 2;
    if (ui.calc && !done) { sheet(g, P, small); [['0.5 kg', '#c25a28'], ['4.5 N/m', MC], ['처음 자리 3 cm', XC], ['처음 속도 12 cm/s', VC]].forEach(([q, c], i) => pen.text(g, q, cx, P.y + P.h * (i + 1) / 5, small ? 14.5 : 20, {halo: 0, w: 600, c})); }
    else if (!done) { sheet(g, P, small); if (ui.sign) { const z = still ? 0 : u % (TAU / s.w), r = small ? 34 : 66, near = min(z, TAU / s.w - z); ring(g, cx, cy, r, '#3f4b56', small ? 3.4 : 6); pen.box(g, cx - (small ? 5 : 9), cy - r - (small ? 11 : 20), small ? 10 : 18, small ? 8 : 14, 3, '#3f4b56'); pen.text(g, `${num(z, 1)}초`, cx, cy, small ? 19 : 34, {halo: 0, w: 600, c: near < .12 || z < .25 ? PH : C.ink}); } else { pen.text(g, '처음 자리 6 cm', cx, cy - (small ? 38 : 66), small ? 14 : 19, {halo: 0, w: 600, c: XC}); pen.text(g, '처음 속도 그대로', cx, cy, small ? 14 : 19, {halo: 0, w: 600, c: VC}); pen.text(g, '용수철은 점점 세게', cx, cy + (small ? 38 : 66), small ? 14 : 19, {halo: 0, w: 600, c: WC}); } }
    else { const at = orbit(g, m, G, s, {legs: 1}), p = at(f(u), v(u)); if (ui.sign) { arc(g, G, PI / 2, 4 * k, small, 'φ = +90°'); dotAt(g, at(s.x, LEG(s)), small, PH); dotAt(g, p, small, AMC); } else if (ui.calc) { pen.text(g, '3', cx - (small ? 8 : 14), cy - 1.5 * k, small ? 14 : 18, {c: XC, w: 600}); pen.text(g, '4', cx + 2 * k, cy - 3 * k - (small ? 9 : 16), small ? 14 : 18, {c: LC, w: 600}); pen.text(g, '5', cx + 2.5 * k, cy - .6 * k, small ? 14 : 20, {c: AMT, w: 600}); dotAt(g, p, small, AMC); } else { ring(g, cx, cy, 6 * k, XC, small ? 1.6 : 2.6, [5, 5]); dotAt(g, at(s.x, LEG(s)), small, AMC); pen.text(g, `ω ${num(s.w)}, A ${num(AM(s), 1)} cm`, cx, P.y + P.h - (small ? 12 : 20), px, {c: AMT, w: 600}); } }
    const run = done || ui.sign, x = ui.stiff ? s.x : run ? f(u) : s.x; lane(g, m, S, sx, cy, k, [{x}]); if (!run || ui.stiff) { const e = s.v < 0 ? 1 : -1; if (!done) stick(g, sx, cy - s.x * k - e * (small ? 13 : 24) - e * (still ? .5 : .5 - .5 * cos(t * 3)) * (small ? 9 : 18), e, small); force(g, sx, cy - s.x * k, sx, cy - s.x * k + e * (small ? 26 : 52), VC, small ? 3.6 : 6); }
    const K = wave(g, m, Q, G, W); if (ui.sign) { line(g, K, f, 0, u, AMC, small ? 2.6 : 4.2); dotAt(g, [K.X(u), K.Y(f(u))], small, AMC); } else if (done) { line(g, K, f, 0, ui.stiff ? W : u, AMC, small ? 2.2 : 3.6, null, 260); if (ui.calc) { for (const d of [5, -5]) pen.line(g, [[K.l, K.Y(d)], [K.r, K.Y(d)]], AMC, small ? 1.3 : 2, [5, 4]); dotAt(g, [K.X(u), K.Y(f(u))], small, AMC); } else for (const d of [6, -6]) pen.line(g, [[K.l, K.Y(d)], [K.r, K.Y(d)]], XC, small ? 1.6 : 2.6, [6, 5]); } else pen.text(g, '?', (K.l + K.r) / 2, cy, small ? 32 : 60, {c: '#b7c0d2', w: 600, halo: 0});
  };
  Flow.add('X14-01', {parts: [pit, start]});
})();
