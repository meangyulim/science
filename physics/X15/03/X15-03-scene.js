/* X15-03 순환 좌표와 보존량: ① 유리 깔때기 안쪽을 도는 구슬 ② 평판 · 홈통 · 그릇 위의 공과 바닥의 대칭.
   깔때기의 구슬은 5배, 바닥 위의 공은 2배 느리게 보여 준다. x 는 오른쪽, y 는 화면 안쪽, 위에서 보아 반시계로 도는 각이 +. 계산은 X15-03-model.js (g = 10) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X15_03;
  const {min, max, abs, round, floor, PI, cos, sin, tan, sqrt, hypot, atan2} = Math, TAU = 2 * PI, RAD = PI / 180;
  const VC = C.blue, AC = '#7a5b2e', LC = C.plum, HC = C.green, WC = C.orange, WT = C.orangeT, GREY = '#7a8691', BEAD = '#e0713a';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(50,60,80,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const loop = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  /* 흰 테두리를 두른 화살표 */
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c);
  };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 6); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 22)}; };
  /* 무대를 너비의 몫대로 나눈다 */
  const cut = (m, ...q) => { const S = stage(m), gap = m.small ? 6 : 16, W = S.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = S.x; return q.map(k => { const b = {x, y: S.y, w: W * k / sum, h: S.h}; x += b.w + gap; return b; }); };
  /* 점 찍은 글자(θ̇, ḣ)는 한글 글꼴에 없어서 점을 따로 찍는다 */
  const D1 = '\u0307', TD = 'θ' + D1;
  const H = t => t.replace(/(.)\u0307/g, (_, a) => `<span style="position:relative">${a}<span aria-hidden="true" style="position:absolute;left:50%;top:${/[xyrp]/.test(a) ? '.36em' : '.1em'};width:.14em;height:.14em;border-radius:50%;background:currentColor;margin-left:-.05em"></span></span>`);
  /* 아래 글자가 붙은 이름: p 와 θ */
  const sub = (g, a, b, x, y, px, c, tail = '') => { const o = {al: 'left', halo: 0, w: 600, c}, w1 = pen.text(g, a, x, y, px, o), w2 = pen.text(g, b, x + w1 + 1, y + px * .24, px * .74, o); return w1 + w2 + (tail ? pen.text(g, tail, x + w1 + w2 + px * .3, y, px, o) : 0); };

  /* 시간에 따라 적히는 줄. rows: {n 이름, p 아래 글자, f(t), lo, hi, c, v 판정, g 견줄 값} */
  const strips = (g, m, Q, W, u, rows, o = {}) => {
    const {small} = m, px = small ? 13 : 15, n = rows.length; sheet(g, Q, small);
    const l = Q.x + (small ? 9 : 20), r = Q.x + Q.w - (small ? 9 : 20), rh = (Q.h - (small ? 6 : 14)) / n;
    rows.forEach((R, i) => {
      const y0 = Q.y + (small ? 3 : 7) + rh * i, t = y0 + (small ? 21 : min(40, rh * .42)), b = y0 + rh - (small ? 5 : 10), Y = v => b - (b - t) * (clamp(v, R.lo, R.hi) - R.lo) / (R.hi - R.lo), X = q => l + (r - l) * q / W, y1 = y0 + (small ? 11 : min(20, rh * .22));
      if (i) pen.line(g, [[l, y0], [r, y0]], '#e3e8ee', 1.4);
      if (R.p) sub(g, R.n, R.p, l, y1, px, R.c, R.tail); else pen.text(g, R.n, l, y1, px, {al: 'left', halo: 0, w: 600, c: R.c});
      if (R.v) pen.text(g, R.v, r, y1, px, {al: 'right', halo: 0, w: 600, c: R.vc || C.ink});
      pen.box(g, l, t - 2, r - l, b - t + 4, 3, '#f5f7fa'); if (R.lo < 0) pen.line(g, [[l, Y(0)], [r, Y(0)]], '#c3ccd5', 1.3, [4, 4]);
      if (R.g != null) pen.line(g, [[l, Y(R.g)], [r, Y(R.g)]], '#9aa6b1', small ? 1.6 : 2.4, [6, 5]);
      const L = [], N = 110; for (let j = 0; j <= N; j++) { const q = W * j / N; if (q > u) break; L.push([X(q), Y(R.f(q))]); } L.push([X(u), Y(R.f(u))]); pen.line(g, L, R.c, small ? 2.4 : 3.8); pen.dot(g, X(u), Y(R.f(u)), small ? 4 : 6.5, R.c);
    });
    if (o.x) pen.text(g, o.x, r, Q.y + Q.h - (small ? 9 : 15), px, {al: 'right', c: C.soft});
  };

  /* ══ 1. 유리 깔때기 ══ */
  const CE = cos(26 * RAD), SE = sin(26 * RAD), HT = .52, SLOW = 5, FR = -PI / 2;
  const room = (g, w, h, y) => { pen.fade(g, 0, 0, w, y, '#e8ecf6', '#f8f7f5'); pen.fade(g, 0, y, w, h - y, '#ead7bb', '#dcc49f'); pen.box(g, 0, y, w, 2, 0, '#cdb28a'); };
  /* 깔때기의 자리. aMax 는 이 단계에서 가장 넓은 각 */
  const seat = (m, B, aMax, up = HT) => { const {small} = m, sp = small ? 15 : 34, R = HT * tan(aMax * RAD), pad = small ? 4 : 10, k = min((B.w - pad * 2) / 2 / R, (B.h - sp - pad) / (up * CE + R * SE)); return {cx: B.x + B.w / 2, by: B.y + B.h - sp, k, sp}; };
  const view = (K, a, b = 0) => { const ta = tan(a * RAD), cb = cos(b * RAD), sb = sin(b * RAD); return (h, q) => { const X = h * ta * cos(q), Y = h * ta * sin(q); return [K.cx + (X * cb + h * sb) * K.k, K.by - ((h * cb - X * sb) * CE + Y * SE) * K.k, Y]; }; };
  const hoop = (V, h, a = 0, b = TAU, n = 56) => Array.from({length: n + 1}, (_, i) => V(h, a + (b - a) * i / n));
  const glass = (g, m, K, V, o = {}) => {
    const {small} = m, rim = hoop(V, HT), A = V(0, 0), z = small ? .5 : 1, dir = p => atan2(p[0] - A[0], A[1] - p[1]);
    let l = rim[0], r = rim[0]; for (const p of rim) { if (dir(p) < dir(l)) l = p; if (dir(p) > dir(r)) r = p; }
    /* 나무 받침과 대롱 */
    pen.box(g, K.cx - 44 * z, K.by + 14 * z, 88 * z, 18 * z, 4 * z, 'rgba(90,60,30,.18)'); pen.box(g, K.cx - 40 * z, K.by + 9 * z, 80 * z, 18 * z, 4 * z, '#b98a56'); pen.box(g, K.cx - 40 * z, K.by + 9 * z, 80 * z, 5 * z, 3 * z, '#d3a873');
    pen.box(g, K.cx - 6 * z, K.by - 2 * z, 12 * z, 14 * z, 2 * z, '#a9c3d8');
    const s = g.createLinearGradient(l[0], 0, r[0], 0); s.addColorStop(0, 'rgba(110,160,205,.42)'); s.addColorStop(.22, 'rgba(170,205,232,.2)'); s.addColorStop(.6, 'rgba(190,218,238,.16)'); s.addColorStop(1, 'rgba(110,160,205,.42)');
    const n = rim.length - 1, i0 = rim.indexOf(r), front = []; for (let i = 0; i <= n; i++) { const p = rim[((i0 - i) % n + n) % n]; front.push(p); if (p === l || (hypot(p[0] - l[0], p[1] - l[1]) < .01)) break; }
    pen.area(g, [l, A, ...front], s); pen.area(g, rim, 'rgba(205,226,242,.34)');
    for (const h of [.1, .2, .3, .4, .5]) pen.line(g, hoop(V, h), 'rgba(90,125,160,.26)', small ? .9 : 1.3);
    return {rim, l, r, A, V: o.tick === 0 ? null : V};
  };
  const lip = (g, m, S) => { const {small} = m; pen.line(g, [S.l, S.A, S.r], 'rgba(90,130,170,.75)', small ? 1.6 : 2.6); pen.line(g, S.rim, '#fff', small ? 4 : 6.5); pen.line(g, S.rim, 'rgba(90,130,170,.85)', small ? 1.6 : 2.6); if (S.V && !small) for (const h of [.1, .2, .3, .4, .5]) { const p = S.V(h, PI); pen.text(g, num(h * 100), p[0] - 11, p[1] + 3, 14, {al: 'right', c: C.soft, halo: 4}); } };
  const mark = (g, m, V, h, c, t, side = 1, w) => { const {small} = m; pen.line(g, hoop(V, h), c, w || (small ? 1.8 : 3), [6, 5]); if (t) { const p = V(h, side > 0 ? 0 : PI); pen.chip(g, t, p[0] + side * (small ? 5 : 10), p[1], small ? 13 : 16, {al: side > 0 ? 'left' : 'right', c, W: m.w}); } };
  const orb = (g, m, p, c = BEAD, a = 1) => { const r = m.small ? 5.6 : 10; g.save(); g.globalAlpha *= a; pen.dot(g, p[0], p[1], r + 1.6, 'rgba(255,255,255,.92)'); pen.ball(g, p[0], p[1], r, c); g.restore(); };
  /* 지나온 길. t, 길이 L 초 */
  const tail = (g, m, V, P, t, L, c, q0 = FR) => { const n = 46, a = max(0, t - L); let p = null; for (let i = 0; i <= n; i++) { const s = P.at(a + (t - a) * i / n), z = V(s.h, q0 + s.phi); if (p) { g.globalAlpha = .12 + .7 * i / n; pen.line(g, [p, z], c, (m.small ? 1.4 : 2.2) + (m.small ? 1.2 : 2.2) * i / n); } p = z; } g.globalAlpha = 1; };
  /* 옆으로 보내는 화살표. 앞쪽 30 cm 자리에서 오른쪽으로 */
  const kick = (m, V, v) => { const p = V(M.H0, FR), k = m.small ? 26 : 50; return [p[0], p[1], p[0] + v * k, p[1]]; };
  const roll = (m, v, a, sl = SLOW) => { const P = M.cone(v, a), t = still ? P.T * .5 : m.t / sl; return {P, t, s: P.at(t)}; };
  const note = (g, m, t, x, y, al = 'left') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  const cm = h => `${trim(h * 100, 1)} cm`;

  const Lz = s => M.angmom(s.v, s.a), H1 = s => M.turn(s.v), W1 = s => M.spin(s.v, s.a, H1(s)), flat = s => abs(H1(s) - M.H0) < .006;
  const cup = {
    k: '깔때기', nick: '깔때기 속 구슬',
    s: {v: 1, a: 45}, b: {v: 1, a: 45}, act: 'v', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '처음 속력', u: 'm/s', min: .5, max: 2.5, step: .05, d: 2, x0: .5, fmt: x => trim(x, 2), c: VC},
      a: {i: 1, at: [0, 1], n: '축과 벽 사이의 각', u: '°', min: 20, max: 45, step: 5, x0: 20, c: AC},
      L: {at: [1, .5], n: '각운동량 p<sub>θ</sub>', u: 'kg·m²/s', d: 3, c: LC, f: Lz, lo: () => 0, hi: () => .095, e: s => `0.1 kg × ${tint(AC, num(M.H0 * tan(s.a * RAD), 2) + ' m')} × ${tint(VC, trim(s.v, 2) + ' m/s')}`},
      h: {at: [2, 0], n: '되돌아오는 높이', u: 'cm', d: 1, fmt: x => trim(x, 1), c: HC, f: s => H1(s) * 100, lo: () => 0, hi: () => 56, e: s => `각이 ${tint(AC, num(s.a) + '°')}가 아니어도 같아요`},
      w: {at: [2, 1], n: '그곳에서 도는 빠르기', u: 'rad/s', d: 1, c: WC, t: WT, f: W1, lo: () => 0, e: s => `${tint(LC, num(Lz(s), 3))} ÷ (0.1 × ${tint(HC, num(H1(s) * tan(s.a * RAD), 2))}²)`},
    },
    l: [['v', 'L', '빠를수록 커요'], ['a', 'L'], ['L', 'h', '더 못 가는 벽'], ['L', 'w', '좁은 곳에서는 빨리']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; m.t = 0; if (m.ui.goal) m.ui.wait = null; },
    steps: [
      {
        k: '예상', h: '옆으로 굴린 구슬은<br>구멍으로 빠질까요?', p: '매끄러운 유리 깔때기예요. 높이 30 cm에서 가만히 놓은 구슬은 곧장 구멍으로 빠져요. 이번에는 같은 자리에서 옆으로 1 m/s로 보내요.',
        s: {v: 1, a: 45}, show: [], fix: 1, ui: {drop: 1}, ask: ['빙빙 돌며 구멍으로 빠진다', '어느 높이에서 되돌아 올라온다', '30 cm 높이를 계속 돈다'],
        a: {h: '15 cm까지 내려갔다가<br>다시 올라와요', show: ['h'], ui: {run: 1, slow: 1}, p: ['마찰이 있으면 그래요. 동전을 굴리는 깔때기가 그렇지요. 마찰이 없으면 15 cm 아래로는 끝없이 못 가요.', '맞아요. 15 cm와 30 cm 사이만 끝없이 오가요. 무엇이 구슬을 막는 걸까요?', '1 m/s로는 모자라요. 이 높이를 지키려면 더 빨라야 해요. 그래서 내려가는데, 15 cm에서 되돌아와요.']},
        go: '무엇이 막을까요?',
      },
      {
        k: '옮겨 보기', h: '둘레로 옮기면 L이 그대로,<br>높이를 바꾸면 달라져요', p: '속도는 그대로 두고 자리만 옮겨요. <b>L = K − U</b>는 어느 방향에 있든 같아요. 깔때기가 어디서 보아도 똑같이 생겼으니까요. 이렇게 L에 나타나지 않는 좌표가 <b>순환 좌표</b>예요.',
        s: {v: 1, a: 45}, show: [], lit: ['v', 'a'], fix: 1, ui: {slide: 1},
      },
      {
        k: '짝', h: 'L이 그대로인 쪽은<br>짝인 운동량도 그대로예요', p: H(`좌표마다 짝이 되는 운동량이 있고, L의 기울기만큼 변해요. θ 쪽은 기울기가 0이라 <b>각운동량</b> p<sub>θ</sub> = mr²${TD}이 곧은 줄이에요. 높이 쪽은 기울기가 있어서 출렁여요.`),
        s: {v: 1, a: 45}, show: ['L'], lit: ['v', 'a', 'L'], fix: 1, ui: {run: 1, pair: 1},
      },
      {
        k: '빨라지기', h: '반지름이 절반이면<br>4배 빨리 돌아요', p: H(`위에서 본 모습이에요. 부챗살은 같은 시간마다 그은 거예요. r²${TD}이 그대로라서 15 cm에서는 1초에 3.3 rad이던 것이 13.3 rad이 돼요.`),
        s: {v: 1, a: 45}, show: ['L', 'w'], lit: ['L', 'w'], fix: 1, ui: {top: 1},
      },
      {
        k: '벽', h: '더 내려가려면<br>도는 데 에너지가 모자라요', p: '내려가면 자주색 도는 몫이 1/h²로 불어나요. 초록과 자주색을 더해 전체에 닿는 15 cm에서는 내려갈 몫이 0이에요. 각운동량이 0이 아니면 구멍에는 절대 닿지 못해요.',
        s: {v: 1, a: 45}, show: ['L', 'h', 'w'], lit: ['L', 'h'], fix: 1, ui: {run: 1, wall: 1},
      },
      {
        k: '합치기', h: '딱 √(gh)로 보내면<br>높이가 그대로예요', p: '30 cm에서는 √(10 × 0.3) ≈ 1.73 m/s예요. 이보다 느리면 내려갔다 오고, 빠르면 올라갔다 와요. 셋 모두 처음 높이로 되돌아와요.',
        s: {v: 1.75, a: 45}, b: {v: 1, a: 45}, fix: 1, ui: {trio: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (flat(s) ? '이 속력이면<br>30 cm 높이를 거의 지켜요' : `${trim(s.v, 2)} m/s로 보내면<br>${cm(H1(s))}까지 ${H1(s) < M.H0 ? '내려가요' : '올라가요'}`), p: H(`파란 화살표 끝을 끌어 보세요. 각을 바꾸면 위에서 본 꽃무늬는 달라지는데 되돌아오는 높이는 그대로예요. <b>∂L/∂θ = 0 → p<sub>θ</sub> = mr²${TD} = 일정</b>`),
        s: {v: 1.4, a: 35}, b: {v: 1, a: 45}, ui: {run: 1, free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '20 cm 고리에 닿았다가<br>돌아오게 보내 보세요', p: '높이 30 cm에서 옆으로 보내요. 내려가면 옆 속력은 높이에 반비례해서 빨라져요. 30 cm에서 v라면 20 cm에서는 1.5v예요.',
            s: {v: .7, a: 45}, b: {v: .7, a: 45}, show: [], fix: ['a'], ui: {goal: .2, c: 1}, btn: '보내기', throw: m => M.cone(m.s.v, m.s.a).T / 2 * SLOW + .5, after: {goal: 0, run: 1, hit: .2},
            ok: ({s}) => abs(H1(s) - .2) < .01, yes: '맞았어요. 약 1.26 m/s예요', yp: '옆 속력이 1.5v가 되는 데 드는 에너지를 10 cm 내려오며 얻어요. ½(1.5² − 1)v² = 10 × 0.1에서 v² = 1.6이에요. 구슬의 질량은 지워져요.',
            no: ({s}) => `${cm(H1(s))}까지 ${H1(s) < .2 ? '내려가 버렸어요. 더 빠르게' : '갔다가 돌아왔어요. 더 느리게'} 보내 보세요.`,
          },
          {
            h: '더 뾰족한 깔때기로 바꾸면<br>되돌아오는 높이는요?', p: '벽이 축과 이루는 각이 45°인 깔때기에서는 15 cm였어요. 25°인 깔때기에 같은 높이, 같은 속력으로 보내요.',
            s: {v: 1, a: 45}, b: {v: 1, a: 45}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, then: m => { m.t = 0; }, ask: ['15 cm보다 낮다', '그대로 15 cm다', '15 cm보다 높다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: 'r = h tan α라서 r의 비는 높이의 비와 같아요. 도는 몫은 ½mv₀²(h₀/h)²이 되고 각이 지워져요. 바뀌는 것은 그사이에 몇 바퀴 도는가예요.',
            why: ['가파르면 세게 미끄러지는 것은 맞아요. 하지만 되돌아오는 자리는 에너지와 각운동량만으로 정해져요.', '', '좁으면 더 빨리 도는 것은 맞아요. 그런데 처음에도 그만큼 빨리 돌고 있었어요.'],
          },
          {
            h: '40 cm 높이를 지키며 도는<br>구슬의 속력은 얼마일까요?', p: '원뿔 안쪽 벽을 따라 수평으로 고르게 도는 구슬이에요. 마찰은 없고 g = 10 m/s²이에요. 축과 벽 사이의 각은 α예요.',
            s: {v: 1, a: 35}, b: {v: 1, a: 35}, show: [], lit: [], keep: 1, fix: 1, ui: {ringo: 1}, after: {ringo: 2}, ask: ['2 m/s', '약 2.8 m/s', 'α를 알아야 구할 수 있다'], ok: 0,
            yes: '맞았어요. 2 m/s예요', yp: '벽이 미는 힘 N은 세로로 N sin α = mg, 가로로 N cos α = mv²/r이에요. 나누면 v² = gr/tan α = gh이니 √(10 × 0.4) = 2 m/s예요.',
            why: ['', '40 cm를 떨어진 물체의 속력 √(2gh)예요. 여기서는 떨어지지 않고 돌고 있어요.', 'α가 크면 반지름 r도 함께 커져요. r = h tan α를 넣으면 α가 남을까요?'],
          },
          {
            h: '깔때기를 옆으로 기울이면<br>무엇이 그대로일까요?', p: '깔때기를 10° 기울여 붙잡아 두고 구슬을 보내요. 마찰은 없어요. 각운동량은 깔때기의 축 둘레로 재요.',
            s: {v: 1.75, a: 45}, b: {v: 1.75, a: 45}, show: [], lit: [], keep: 1, fix: 1, ui: {lean: 1}, after: {lean: 2}, then: m => { m.t = 0; }, ask: ['각운동량만 그대로다', '에너지만 그대로다', '둘 다 그대로다'], ok: 1,
            yes: '맞았어요. 에너지만 그대로예요', yp: '축 둘레로 옮기면 높이가 달라지니 L에 θ가 나타나요. 중력이 축 둘레로 돌려서 각운동량이 변해요. 시간이 지나도 깔때기는 그대로라 에너지는 지켜져요.',
            why: ['깔때기의 생김새는 여전히 둥글지만, 중력까지 함께 보면 어느 방향이나 똑같을까요?', '', '구슬을 축 둘레로 조금 옮겨 보세요. 위치 에너지가 그대로인가요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const K = place(m), p = kick(m, view(K, m.s.a), m.s.v); return [{id: 'v', x: p[2], y: p[3], r: 34}]; },
    pull(m, id, x) { const K = place(m), p = kick(m, view(K, m.s.a), 1); cup.touch(m); m.set({v: clamp(round((x - p[0]) / (p[2] - p[0]) * 20) / 20, .5, 2.5)}, 'v'); },
    draw(g, w, h, m) {
      const {ui} = m; room(g, w, h, h - (m.small ? 22 : 62));
      if (ui.slide) slide(g, w, h, m); else if (ui.top) above(g, w, h, m); else if (ui.trio) trio(g, w, h, m); else if (ui.two) two(g, w, h, m); else if (ui.ringo) ringo(g, w, h, m); else if (ui.lean) lean(g, w, h, m); else bowlrun(g, w, h, m);
    },
  };
  /* 단계마다 깔때기가 놓이는 자리 */
  const place = m => { const {ui} = m; return seat(m, ui.free ? cut(m, 1.7, 1)[0] : ui.pair || ui.wall ? cut(m, 1.35, 1)[0] : stage(m), 45); };
  /* 떨어뜨리기, 달리기, 줄 그래프, 에너지 벽, 바꿔 보기, 고리 맞추기 */
  const bowlrun = (g, w, h, m) => {
    const {small, s, ui, t} = m, K = place(m), V = view(K, s.a), S = glass(g, m, K, V, {tick: ui.c || ui.hit ? 0 : 1}), held = m.hold === 'v';
    if (ui.drop) {
      /* 가만히 놓은 구슬: h = 0.3 − ½g cos²α t² */
      const T = 8.4, u = still ? 6 : t % T, p0 = V(M.H0, FR), fall = (u - .9) / SLOW, y = M.H0 - 5 * cos(s.a * RAD) ** 2 * fall * fall;
      mark(g, m, V, M.H0, HC, '30 cm');
      if (u < 4) { const z = fall > 0 ? y : M.H0; if (z > .012) { pen.line(g, [p0, V(max(z, 0), FR)], 'rgba(120,130,140,.6)', small ? 1.6 : 2.6, [5, 4]); orb(g, m, V(z, FR), '#8b97a2'); } else { const q = (fall - sqrt((M.H0 - .012) / 5) / cos(s.a * RAD)) * 420, a = clamp(1 - q / (small ? 26 : 52), 0, 1); if (q < (small ? 16 : 34)) orb(g, m, [K.cx, K.by + q], '#8b97a2', a); pen.line(g, [p0, V(0, 0)], 'rgba(120,130,140,.45)', small ? 1.6 : 2.6, [5, 4]); } pen.chip(g, '가만히 놓기', p0[0] + (small ? 11 : 20), p0[1] - (small ? 1 : 2), small ? 13 : 16, {al: 'left', c: GREY, W: w}); }
      else { const k = kick(m, V, s.v * (still ? 1 : ease((u - 4.3) / .8))); orb(g, m, p0); force(g, ...k, VC, small ? 4 : 7); pen.chip(g, '옆으로 1 m/s', kick(m, V, s.v)[2] + (small ? 6 : 12), p0[1], small ? 13 : 16, {al: 'left', c: VC, W: w}); }
      lip(g, m, S); return;
    }
    const {P, t: q, s: z} = roll(m, s.v, s.a), go = !held && (!ui.goal || ui.wait != null), h1 = M.turn(s.v), p = V(z.h, FR + z.phi);
    mark(g, m, V, M.H0, ui.free ? GREY : HC, small && (ui.pair || ui.wall || ui.free) ? '' : '30 cm');
    if (ui.goal || ui.hit) mark(g, m, V, ui.goal || ui.hit, WT, '20 cm', -1); else if (abs(h1 - M.H0) > .02 && !ui.pair) mark(g, m, V, h1, HC, small && ui.wall ? '' : cm(h1), ui.free ? -1 : 1);
    if (ui.c) { const k = kick(m, V, s.v); if (go) g.globalAlpha = .55; force(g, ...k, VC, small ? 4 : 7); g.globalAlpha = 1; }
    if (go) { tail(g, m, V, P, q, P.T * (ui.free ? 1.6 : .9), BEAD); if (!ui.c && !ui.wall) { const e = .002, n = P.at(q + e), r = V(n.h, FR + n.phi), c = (small ? 20 : 38) / K.k; force(g, p[0], p[1], p[0] + (r[0] - p[0]) / e * c, p[1] + (r[1] - p[1]) / e * c, VC, small ? 3.4 : 6); } orb(g, m, p); }
    else { const [x, y] = kick(m, V, s.v); orb(g, m, [x, y]); }
    lip(g, m, S);
    if (ui.slow || ui.pair || ui.wall || ui.free || ui.goal || ui.hit) note(g, m, small ? '5배 느리게' : '실제보다 5배 느리게', ui.wall ? m.A.x0 + (small ? 8 : 14) : w - (small ? 8 : 26), h - (small ? 9 : 18), ui.wall ? 'left' : 'right');
    for (const n of cup.knobs(m)) pen.knob(g, n.x, n.y, VC, 'x', m.hot === 'v' || held, small ? 11 : 14);
    if (!(ui.pair || ui.wall || ui.free)) return;
    const Q = {...cut(m, ui.free ? 1.7 : 1.35, 1)[1]}; Q.h -= small ? 14 : 18;
    if (ui.pair) {
      const W = P.T * 2, u = still ? W * .8 : q % W, c2 = cos(s.a * RAD) ** 2;
      strips(g, m, Q, W, u, [{n: 'p', p: 'θ', tail: small ? '' : '도는 쪽', f: () => 1, lo: 0, hi: 1.7, c: LC, v: '그대로'}, {n: 'p', p: 'h', tail: small ? '' : '높이 쪽', f: x => P.at(x).hd / c2, lo: -2.6, hi: 2.6, c: HC, v: '출렁여요'}]);
    } else if (ui.wall) {
      /* 가로는 에너지, 세로는 깔때기와 같은 높이 */
      const E = M.total(s.v), l = Q.x + (small ? 10 : 22), r = Q.x + Q.w - (small ? 10 : 22), X = e => l + (r - l) * e / .43, Y = v => K.by - v * CE * K.k, px = small ? 13 : 15, y9 = Y(.5), y0 = Y(0), R = {x: Q.x, y: y9 - (small ? 24 : 44), w: Q.w, h: y0 - y9 + (small ? 40 : 76)}; sheet(g, R, small);
      const top = [], U = [], n = 90; for (let i = 0; i <= n; i++) { const v = .068 + (.5 - .068) * i / n; U.push([X(M.MB * M.G * v), Y(v)]); top.push([X(min(.44, M.MB * M.G * v + M.swirl(s.v, s.a, v))), Y(v)]); }
      g.save(); g.beginPath(); g.rect(l, y9 - 2, r - l + 4, y0 - y9 + 4); g.clip(); pen.area(g, [[l, Y(0)], [l, y9], [X(.5), y9]], 'rgba(31,127,76,.2)'); pen.area(g, [...U, ...top.slice().reverse()], 'rgba(160,58,148,.22)');
      const gap = []; for (let i = 0; i <= 50; i++) { const v = h1 + (M.H0 - h1) * i / 50; gap.push([X(M.MB * M.G * v + M.swirl(s.v, s.a, v)), Y(v)]); } pen.area(g, [...gap, [X(E), Y(M.H0)], [X(E), Y(h1)]], 'rgba(35,96,196,.2)');
      pen.line(g, [[l, Y(0)], [X(.5), y9]], HC, small ? 1.8 : 3); pen.line(g, top, LC, small ? 2.2 : 3.6); pen.line(g, [[X(E), y9], [X(E), y0]], C.ink, small ? 2 : 3); g.restore();
      pen.line(g, [[l, y9], [l, y0], [r, y0]], '#8b97a2', 1.6); for (const v of [h1, M.H0]) pen.line(g, [[V(v, 0)[0], Y(v)], [X(E), Y(v)]], 'rgba(31,127,76,.55)', small ? 1.2 : 1.8, [4, 4]);
      const a = M.MB * M.G * z.h, b = M.swirl(s.v, s.a, z.h), y = Y(z.h), k = small ? 5 : 9; pen.box(g, X(0), y - k / 2, X(a) - X(0), k, 0, HC); pen.box(g, X(a), y - k / 2, X(a + b) - X(a), k, 0, LC); if (E - a - b > 1e-4) pen.box(g, X(a + b), y - k / 2, X(E) - X(a + b), k, 0, VC); pen.dot(g, X(a + b), y, small ? 4.4 : 7.5, '#fff'); pen.dot(g, X(a + b), y, small ? 3.2 : 5.6, LC);
      pen.text(g, small ? '전체' : '전체 에너지', X(E), y9 - (small ? 10 : 18), px, {halo: 0, w: 600}); pen.text(g, '높이 몫', X(.03), Y(.43), px, {al: 'left', c: HC, w: 600, halo: 4}); pen.text(g, '도는 몫', X(small ? .15 : .17), Y(.1), px, {al: 'left', c: LC, w: 600, halo: 4}); pen.text(g, small ? '에너지' : '에너지 →', r, y0 + (small ? 9 : 17), px, {al: 'right', halo: 0, c: C.soft});
    } else rose(g, m, Q, s.v, s.a, q, {free: 1, held});
  };
  /* 자리만 옮겨 보기: 앞 절반은 둘레로, 뒤 절반은 높이로 */
  const slide = (g, w, h, m) => {
    const {small, s, t} = m, [B, Q] = cut(m, 1.35, 1), K = seat(m, B, 45), V = view(K, s.a), S = glass(g, m, K, V), px = small ? 13 : 15, T = 9.6, u = still ? 7.4 : t % T, A = u < 4.4, w0 = M.spin(s.v, s.a, M.H0);
    const q = A ? TAU * ease(u / 4.2) : 0, hh = A ? M.H0 : key(u - 4.4, [[0, .3], [.3, .3], [1.6, .14], [2.4, .14], [4, .46], [4.5, .46], [5.2, .3]]), L = v => M.lag(s.a, v, 0, w0), p = V(hh, FR + q);
    if (A) pen.line(g, hoop(V, M.H0, FR, FR + q), VC, small ? 2.6 : 4); else pen.line(g, [V(.14, FR), V(.46, FR)], HC, small ? 2.6 : 4); mark(g, m, V, M.H0, 'rgba(90,110,130,.55)', '');
    const e = 1e-3, r = V(hh, FR + q + e), k = (small ? 26 : 50) * hh * tan(s.a * RAD) * w0 / (hh * tan(s.a * RAD) * K.k * e); force(g, p[0], p[1], p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k, GREY, small ? 3.4 : 6); orb(g, m, p); lip(g, m, S);
    const gap = small ? 6 : 14, H2 = (Q.h - (small ? 0 : 6) - gap) / 2;
    [['θ', VC, small ? '둘레 θ' : '둘레를 도는 각 θ', 0], ['h', HC, '높이 h', 1]].forEach(([, c, n, i]) => {
      const R = {x: Q.x, y: Q.y + i * (H2 + gap), w: Q.w, h: H2}, on = A === !i, l = R.x + (small ? 12 : 26), x1 = R.x + R.w - (small ? 12 : 26), y0 = R.y + (small ? 24 : 42), y1 = R.y + R.h - (small ? 22 : 36), X = v => l + (x1 - l) * v, Y = v => y0 + (y1 - y0) * -v / .42; sheet(g, R, small, on ? '#fff' : '#f3f5f8'); g.save(); if (!on) g.globalAlpha = .55;
      pen.text(g, 'L', l - (small ? 4 : 10), R.y + (small ? 13 : 22), small ? 14 : 17, {al: 'left', halo: 0, w: 600}); pen.text(g, on ? `${num(L(hh), 3)} J` : i ? '기울어요' : '평평해요', x1, R.y + (small ? 13 : 22), small ? 13 : 16, {al: 'right', halo: 0, w: 600, c}); pen.text(g, n, x1, R.y + R.h - (small ? 10 : 17), px, {al: 'right', halo: 0, w: 600, c});
      pen.line(g, [[l, y0 - 4], [l, y1], [x1, y1]], '#8b97a2', 1.6); const f = v => (i ? L(.1 + .4 * v) : L(M.H0)); pen.line(g, Array.from({length: 41}, (_, j) => [X(j / 40), Y(f(j / 40))]), c, small ? 2.4 : 4); const v = i ? (hh - .1) / .4 : A ? q / TAU : 0; pen.dot(g, X(v), Y(f(v)), small ? 6 : 10, '#fff'); pen.dot(g, X(v), Y(f(v)), small ? 4.6 : 7.8, c); g.restore();
    });
  };
  /* 위에서 본 길. fan: 같은 시간마다 부챗살 */
  const rose = (g, m, Q, v, a, t, o = {}) => {
    const {small} = m, P = M.cone(v, a), ta = tan(a * RAD), hi = max(M.H0, M.turn(v)), R = o.free ? HT * tan(45 * RAD) : hi * ta * 1.1, cx = Q.x + Q.w / 2, cy = Q.y + Q.h / 2 + (small ? 7 : 12), k = (min(Q.w, Q.h - (small ? 22 : 40)) / 2 - (small ? 5 : 12)) / R, at = z => { const s = P.at(z), r = s.h * ta * k, q = FR + s.phi; return [cx + r * cos(q), cy - r * sin(q)]; }; sheet(g, Q, small);
    pen.text(g, '위에서 본 길', Q.x + (small ? 8 : 18), Q.y + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: C.soft});
    if (o.free) loop(g, cx, cy, HT * ta * k, 'rgba(90,130,170,.7)', small ? 1.6 : 2.6); loop(g, cx, cy, M.H0 * ta * k, GREY, small ? 1.3 : 2, [5, 5]); if (abs(hi - M.H0) > .01 || M.turn(v) < M.H0) loop(g, cx, cy, M.turn(v) * ta * k, HC, small ? 1.6 : 2.6, [6, 5]); pen.dot(g, cx, cy, small ? 2.4 : 4, '#6d7a87');
    if (o.held) { pen.dot(g, ...at(0), small ? 5 : 9, BEAD); return; }
    if (o.fan) {
      const n = floor(t / P.T + .5), wedge = (z, c) => { const d = .02; if (z + d < 0 || z - d > t) return; const L = [[cx, cy]], b = min(t, z + d); for (let i = 0; i <= 12; i++) L.push(at(max(0, z - d) + (b - max(0, z - d)) * i / 12)); pen.area(g, L, c); };
      for (let i = max(0, n - 1); i <= n; i++) { wedge(i * P.T, 'rgba(35,96,196,.36)'); wedge((i + .5) * P.T, 'rgba(224,112,28,.42)'); } const a0 = max(0, t - P.T); for (let z = Math.ceil(a0 / .02) * .02; z <= t; z += .02) pen.line(g, [[cx, cy], at(z)], 'rgba(120,132,145,.5)', small ? .8 : 1.2);
    }
    const a0 = max(0, t - P.T * (o.free ? 4 : 1)), N = o.free ? 240 : 90, L = []; for (let i = 0; i <= N; i++) L.push(at(a0 + (t - a0) * i / N)); pen.line(g, L, o.free ? 'rgba(224,113,58,.75)' : BEAD, small ? 1.8 : 3); const p = at(t); pen.dot(g, ...p, small ? 6 : 10, '#fff'); pen.ball(g, ...p, small ? 5 : 9, BEAD);
    return {cx, cy, k, P};
  };
  const above = (g, w, h, m) => {
    const {small, s} = m, [B, Q] = cut(m, 1, 1.2), {P, t, s: z} = roll(m, s.v, s.a), K = seat(m, B, 45), V = view(K, s.a), S = glass(g, m, K, V, {tick: 0}), u = still ? P.T * .52 : t; mark(g, m, V, M.H0, VC, ''); mark(g, m, V, M.turn(s.v), WC, ''); tail(g, m, V, P, u, P.T * .8, BEAD); orb(g, m, V(z.h, FR + z.phi)); lip(g, m, S);
    Q.h -= small ? 14 : 18; const px = small ? 13 : 16; rose(g, m, Q, s.v, s.a, u, {fan: 1}); note(g, m, small ? '5배 느리게' : '실제보다 5배 느리게', w - (small ? 8 : 26), h - (small ? 9 : 18), 'right');
    pen.text(g, small ? '30 cm' : '30 cm에서 3.3 rad/s', Q.x + (small ? 7 : 18), Q.y + Q.h - (small ? 26 : 22), px, {al: 'left', c: VC, w: 600, halo: 4}); if (small) pen.text(g, '3.3 rad/s', Q.x + 7, Q.y + Q.h - 11, px, {al: 'left', c: VC, w: 600, halo: 4});
    pen.text(g, small ? '15 cm' : '15 cm에서 13.3 rad/s', Q.x + Q.w - (small ? 7 : 18), Q.y + Q.h - (small ? 26 : 22), px, {al: 'right', c: WT, w: 600, halo: 4}); if (small) pen.text(g, '13.3 rad/s', Q.x + Q.w - 7, Q.y + Q.h - 11, px, {al: 'right', c: WT, w: 600, halo: 4});
  };
  const T3 = [[1, VC, '1 m/s', 0], [sqrt(3), HC, '1.73', TAU / 3], [2.3, WC, '2.3', TAU * 2 / 3]];
  const trio = (g, w, h, m) => {
    const {small, s, t} = m, [B, Q] = cut(m, 1.35, 1), K = seat(m, B, 45), V = view(K, 45), S = glass(g, m, K, V), W = 1.5, T = W * SLOW + 1.3, u = still ? .42 : min(W, (t % T) / SLOW), a = still ? 1 : min(1, (t % T) / .3), px = small ? 13 : 15; mark(g, m, V, M.H0, GREY, '');
    for (const [v, c, , q] of T3) { const P = M.cone(v, 45); tail(g, m, V, P, u, .5, c, FR + q); } T3.map(([v, c, , q]) => { const z = M.cone(v, 45).at(u); return [V(z.h, FR + q + z.phi), c]; }).sort((a, b) => b[0][2] - a[0][2]).forEach(([p, c]) => orb(g, m, p, c, a)); lip(g, m, S);
    Q.h -= small ? 14 : 18; sheet(g, Q, small); const l = Q.x + (small ? 28 : 52), r = Q.x + Q.w - (small ? 8 : 22), y0 = Q.y + Q.h - (small ? 24 : 44), y1 = Q.y + (small ? 26 : 50), X = q => l + (r - l) * q / W, Y = v => y0 - (y0 - y1) * v / .5;
    for (const v of small ? [.15, .3, .45] : [.1, .2, .3, .4, .5]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#e6eaf0', 1.2); pen.text(g, num(v * 100), l - (small ? 4 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[l, y1 - 4], [l, y0], [r, y0]], '#8b97a2', 1.6); pen.text(g, '높이 (cm)', Q.x + (small ? 7 : 16), Q.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: HC}); pen.text(g, '시간', r, y0 + (small ? 12 : 21), px, {al: 'right', halo: 0, c: C.soft});
    for (const [v, c, n] of T3) { const P = M.cone(v, 45), L = []; for (let i = 0; i <= 100; i++) { const q = W * i / 100; if (q > u) break; L.push([X(q), Y(P.at(q).h)]); } L.push([X(u), Y(P.at(u).h)]); pen.line(g, L, c, small ? 2.4 : 4); pen.dot(g, ...L[L.length - 1], small ? 4.4 : 7, c); pen.text(g, n + (small || v === 1 ? '' : ' m/s'), X(v > 1.5 && v < 2 ? .5 : P.T / 2), Y(M.turn(v)) + (v === 1 ? 1 : -1) * (small ? 11 : 17), px, {c: c === WC ? WT : c, w: 600, halo: 4}); }
    note(g, m, small ? '5배 느리게' : '실제보다 5배 느리게', w - (small ? 8 : 26), h - (small ? 9 : 18), 'right');
  };
  const two = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.two === 2, BB = cut(m, 1.35, 1), k = min(...BB.map((B, i) => seat(m, B, i ? 25 : 45).k)), px = small ? 13 : 16;
    [45, 25].forEach((a, i) => {
      const K = {...seat(m, BB[i], a), k}, V = view(K, a), S = glass(g, m, K, V, {tick: i ? 0 : 1}), P = M.cone(1, a), q = still ? P.T * .5 : t / SLOW, p0 = V(M.H0, FR); mark(g, m, V, M.H0, GREY, '');
      if (on) { mark(g, m, V, .15, HC, i || !small ? '15 cm' : ''); tail(g, m, V, P, q, P.T * .9, BEAD); const z = P.at(q); orb(g, m, V(z.h, FR + z.phi)); } else { orb(g, m, p0); force(g, p0[0], p0[1], p0[0] + (small ? 30 : 56) * (still ? 1 : .8 + .2 * sin(t * 2.4)), p0[1], VC, small ? 4 : 7); if (!i) mark(g, m, V, .15, HC, '15 cm'); }
      lip(g, m, S); pen.chip(g, `${a}°`, V(HT, 0)[0] - (i ? 0 : small ? 16 : 30), V(HT, 0)[1] - (small ? 26 : 56) * (i ? 1 : 1.3), px, {al: 'left', c: AC, W: w});
    });
  };
  /* 40 cm 높이의 원 궤도와 두 힘 */
  const ringo = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.ringo === 2, B = on ? cut(m, 1.2, 1)[0] : stage(m), K = seat(m, B, 45), V = view(K, 35), S = glass(g, m, K, V), q = FR + (still ? 1.2 : t / SLOW * 2 / (.4 * tan(35 * RAD))), p = V(.4, q); mark(g, m, V, .4, HC, small && on ? '' : '40 cm');
    const L = hoop(V, .4, q - 1.5, q, 20); L.forEach((z, i) => { if (!i) return; g.globalAlpha = i / 20 * .8; pen.line(g, [L[i - 1], z], BEAD, small ? 2.4 : 4); }); g.globalAlpha = 1; orb(g, m, p); lip(g, m, S); note(g, m, small ? '5배 느리게' : '실제보다 5배 느리게', w - (small ? 8 : 26), h - (small ? 9 : 18), 'right');
    if (!on) return; const Q = cut(m, 1.2, 1)[1], px = small ? 13 : 16; Q.h -= small ? 14 : 18; sheet(g, Q, small); pen.text(g, small ? '옆모습' : '옆에서 본 벽과 힘', Q.x + Q.w - (small ? 8 : 18), Q.y + Q.h - (small ? 12 : 24), px, {al: 'right', halo: 0, w: 600, c: C.soft});
    const a = 35 * RAD, x0 = Q.x + Q.w * .3, y0 = Q.y + Q.h - (small ? 16 : 34), Lw = min((Q.h - (small ? 40 : 80)) / cos(a), Q.w * .62 / sin(a)), W = d => [x0 + Lw * d * sin(a), y0 - Lw * d * cos(a)], b = W(.66), u = Lw * .24; pen.line(g, [[x0, y0], [x0, Q.y + (small ? 26 : 50)]], '#9aa6b1', small ? 1.3 : 2, [6, 5]); pen.line(g, [W(0), W(1)], 'rgba(90,130,170,.9)', small ? 4 : 7);
    /* 벽이 미는 힘은 벽에 수직: 안쪽 위로. 세로 몫이 중력과 비긴다 */
    const c = [b[0] - cos(a) * (small ? 7 : 13), b[1] - sin(a) * (small ? 7 : 13)], N = u / sin(a), e = still ? 1 : key(t, [[0, 0], [.6, 0], [2, 1], [6.4, 1], [7, 0]]), tip = [c[0] - N * cos(a) * e, c[1] - u * e]; pen.line(g, [[c[0], c[1] - u * e], tip, [tip[0], c[1]]], GREY, small ? 1.2 : 2, [4, 4]); force(g, ...c, c[0], c[1] + u, C.ink, small ? 3.6 : 6); force(g, ...c, ...tip, C.red, small ? 3.6 : 6); if (e > .5) force(g, ...c, tip[0], c[1], VC, small ? 3.6 : 6); orb(g, m, c);
    pen.text(g, 'mg', c[0] + (small ? 6 : 12), c[1] + u - (small ? 2 : 4), px, {al: 'left', w: 600, halo: 4}); if (e > .9) { pen.text(g, 'N', tip[0] + (small ? 2 : 4), tip[1] - (small ? 9 : 14), px, {w: 600, c: C.red, halo: 4}); pen.text(g, 'mv²/r', tip[0] + (small ? 4 : 0), c[1] + (small ? 13 : 20), px, {al: 'left', w: 600, c: VC, halo: 4}); } pen.text(g, 'α', x0 + Lw * .2 * sin(a / 2) + 2, y0 - Lw * .24, px, {c: AC, w: 600, halo: 4});
  };
  const lean = (g, w, h, m) => {
    const {small, ui, t} = m, on = ui.lean === 2, BB = cut(m, 1.35, 1), B = on ? BB[0] : stage(m), b = 10, K = {...seat(m, B, 52)}; K.cx -= HT * sin(b * RAD) * K.k * .9; const V = view(K, 45, b), S = glass(g, m, K, V, {tick: 0}), P = M.tilted(1.75, 45, b, 1.6), T = P.W * SLOW + .9, q = still ? .5 : min(P.W, (t % T) / SLOW), z = P.at(q), n = 50, a = max(0, q - .6);
    let p = null; for (let i = 0; i <= n; i++) { const s = P.at(a + (q - a) * i / n), r = V(s[0], s[2]); if (p) { g.globalAlpha = .1 + .7 * i / n; pen.line(g, [p, r], BEAD, small ? 2.4 : 4); } p = r; } g.globalAlpha = still ? 1 : min(1, (t % T) / .3); orb(g, m, p); g.globalAlpha = 1; lip(g, m, S);
    const A = V(0, 0), e = V(HT * 1.12, 0), ax = [K.cx + HT * 1.16 * sin(b * RAD) * K.k, K.by - HT * 1.16 * cos(b * RAD) * CE * K.k]; pen.line(g, [A, ax], AC, small ? 1.4 : 2.2, [6, 5]); if (e) pen.text(g, small ? '축' : '깔때기의 축', ax[0] + (small ? 6 : 10), ax[1] + (small ? 4 : 2), small ? 13 : 15, {al: 'left', c: AC, w: 600});
    note(g, m, small ? '5배 느리게' : '실제보다 5배 느리게', w - (small ? 8 : 26), h - (small ? 9 : 18), 'right'); if (!on) return; const Q = BB[1]; Q.h -= small ? 14 : 18;
    strips(g, m, Q, P.W, q, [{n: '각운동량', f: x => P.at(x)[3], lo: 0, hi: .062, c: LC, v: '변해요'}, {n: '에너지', f: x => P.at(x)[4], lo: 0, hi: .72, c: HC, v: '그대로'}]);
  };
  Flow.add('X15-03', {parts: [cup]});
})();
