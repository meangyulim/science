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
  const H = t => t.replace(/(.)\u0307/g, (_, a) => `<span style="position:relative">${a}<span aria-hidden="true" style="position:absolute;left:50%;top:${/[xyrp]/.test(a) ? '.36em' : '.17em'};width:.14em;height:.14em;border-radius:50%;background:currentColor;margin-left:-.05em"></span></span>`);
  /* 아래 글자가 붙은 이름: p 와 θ */
  const sub = (g, a, b, x, y, px, c, tail = '') => { const o = {al: 'left', halo: 0, w: 600, c}, w1 = pen.text(g, a, x, y, px, o), w2 = pen.text(g, b, x + w1 + 1, y + px * .24, px * .74, o); return w1 + w2 + (tail ? pen.text(g, tail, x + w1 + w2 + px * .3, y, px, o) : 0); };

  /* 시간에 따라 적히는 줄. rows: {n 이름, p 아래 글자, f(t), lo, hi, c, v 판정, g 견줄 값} */
  const strips = (g, m, Q, W, u, rows, o = {}) => {
    const {small} = m, px = small ? 13 : 15, n = rows.length, tight = small && Q.w < 140 && n > 3; sheet(g, Q, small);
    const l0 = Q.x + (small ? 9 : 20), l = l0 + (tight ? 55 : 0), r = Q.x + Q.w - (small ? 9 : 20), rh = (Q.h - (small ? 6 : 14)) / n;
    rows.forEach((R, i) => {
      const y0 = Q.y + (small ? 3 : 7) + rh * i, t = y0 + (tight ? 5 : small ? 21 : clamp(rh * .42, 28, 40)), b = y0 + rh - (small ? 5 : 10), Y = v => b - (b - t) * (clamp(v, R.lo, R.hi) - R.lo) / (R.hi - R.lo), X = q => l + (r - l) * q / W, y1 = tight ? (t + b) / 2 : y0 + (small ? 11 : clamp(rh * .22, 14, 20));
      if (i) pen.line(g, [[l0, y0], [r, y0]], '#e3e8ee', 1.4);
      if (R.p) sub(g, R.n, R.p, l0, y1, px, R.c, R.tail); else pen.text(g, R.n, l0, y1, px, {al: 'left', halo: 0, w: 600, c: R.c});
      if (R.v && !tight) pen.text(g, R.v, r, y1, px, {al: 'right', halo: 0, w: 600, c: R.vc || C.ink});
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
  const seat = (m, B, aMax, up = HT) => { const {small} = m, sp = small ? 15 : 34, R = HT * tan(aMax * RAD), pad = small ? 4 : 26, k = min((B.w - pad * 2) / 2 / R, (B.h - sp - (small ? 4 : 10)) / (up * CE + R * SE)); return {cx: B.x + B.w / 2, by: B.y + B.h - sp, k, sp}; };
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
  const mark = (g, m, V, h, c, t, side = 1, w) => { const {small} = m; pen.line(g, hoop(V, h), c, w || (small ? 1.8 : 3), [6, 5]); if (t) { const p = V(h, side > 0 ? 0 : PI); pen.chip(g, t, p[0] + side * (small ? 10 : 20), p[1], small ? 13 : 16, {al: side > 0 ? 'left' : 'right', c, W: m.w}); } };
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
    l: [['v', 'L', '빠를수록 커요'], ['a', 'L'], ['L', 'h', '더 못 가는 벽'], ['L', 'w']],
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
      if (u < 4) { const z = fall > 0 ? y : M.H0; if (z > .012) { pen.line(g, [p0, V(max(z, 0), FR)], 'rgba(120,130,140,.6)', small ? 1.6 : 2.6, [5, 4]); orb(g, m, V(z, FR), '#8b97a2'); } else { const q = (fall - sqrt((M.H0 - .012) / 5) / cos(s.a * RAD)) * 420, a = clamp(1 - q / (small ? 26 : 52), 0, 1); if (q < (small ? 16 : 34)) orb(g, m, [K.cx, K.by + q], '#8b97a2', a); pen.line(g, [p0, V(0, 0)], 'rgba(120,130,140,.45)', small ? 1.6 : 2.6, [5, 4]); } }
      else { const k = kick(m, V, s.v * (still ? 1 : ease((u - 4.3) / .8))); orb(g, m, p0); force(g, ...k, VC, small ? 4 : 7); }
      lip(g, m, S); if (u < 4) pen.chip(g, '가만히 놓기', K.cx - (small ? 11 : 20), p0[1] + (small ? 1 : 2), small ? 13 : 16, {al: 'right', c: GREY, W: w}); else pen.chip(g, '옆으로 1 m/s', K.cx + HT * tan(s.a * RAD) * K.k * .62, p0[1], small ? 13 : 16, {al: 'left', c: VC, W: w}); return;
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
      pen.line(g, [[l, y9], [l, y0], [r, y0]], '#8b97a2', 1.6); for (const v of [h1, M.H0]) pen.line(g, [[V(v, 0)[0] + (small ? 0 : 92), Y(v)], [X(E), Y(v)]], 'rgba(31,127,76,.55)', small ? 1.2 : 1.8, [4, 4]);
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
    const {small} = m, P = M.cone(v, a), ta = tan(a * RAD), hi = max(M.H0, M.turn(v)), R = hi * ta * 1.12, cx = Q.x + Q.w / 2, cy = Q.y + Q.h / 2 + (small ? 7 : 12), k = (min(Q.w, Q.h - (small ? 22 : 40)) / 2 - (small ? 5 : 12)) / R, at = z => { const s = P.at(z), r = s.h * ta * k, q = FR + s.phi; return [cx + r * cos(q), cy - r * sin(q)]; }; sheet(g, Q, small);
    pen.text(g, '위에서 본 길', Q.x + (small ? 8 : 18), Q.y + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: C.soft});
    loop(g, cx, cy, M.H0 * ta * k, GREY, small ? 1.3 : 2, [5, 5]); if (abs(hi - M.H0) > .01 || M.turn(v) < M.H0) loop(g, cx, cy, M.turn(v) * ta * k, HC, small ? 1.6 : 2.6, [6, 5]); pen.dot(g, cx, cy, small ? 2.4 : 4, '#6d7a87');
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
  /* ══ 2. 바닥 셋과 대칭 ══ 비스듬히 내려다본다: 옆으로 16° 돌려 본 자리 */
  const PXC = C.blue, PYC = '#2a7f86', EC = C.orange, ET = C.orangeT, FN = ['평판', '홈통', '그릇'], YAW = 16 * RAD, CY = cos(YAW), SY = sin(YAW), QT = ['px', 'py', 'L', 'E'], QN = {px: 'x 운동량', py: 'y 운동량', L: '각운동량', E: '에너지'}, QC = {px: PXC, py: PYC, L: LC, E: EC}, QX = {px: PXC, py: PYC, L: LC, E: ET};
  const TONE = ['#d3dfec', '#dfbd8d', '#93c6cd', '#c9d8ac', '#d9b7a6'], HALF = [1.1, .75, .85, 1.1, .8], ELEV = [42, 42, 42, 42, 62], RIM = [0, .28125, .36125, 0, .36];
  const hall = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eef0ea', '#fbfaf6');
  const shade = (c, k) => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), q = v.map(x => round(clamp(k > 1 ? mix(x, 255, (k - 1) * 1.6) : x * k, 0, 255))); return `rgb(${q.join()})`; };
  /* 바닥의 점을 화면으로. dx, dy, dz 는 바닥을 통째로 옮긴 거리 */
  const lens = (cx, cy, k, n) => { const e = ELEV[n] * RAD, ce = cos(e), se = sin(e); return (x, y, z = 0) => [cx + (x * CY - y * SY) * k, cy - (z * ce + (x * SY + y * CY) * se) * k]; };
  const LIT = [-.45, .25, .86], bright = (n, x, y) => { const [a, b] = M.FLOOR[n].g(x, y), L = hypot(a, b, 1); return .62 + .46 * ((-a * LIT[0] - b * LIT[1] + LIT[2]) / L); };
  /* 바닥 한 장을 따로 그려 두고 옮겨 찍는다 */
  const kept = new Map(), Q0 = () => min(2, window.devicePixelRatio || 1);
  const slab = (n, k, small) => {
    const id = [n, k.toFixed(2), small].join(); if (kept.has(id)) return kept.get(id); if (kept.size > 14) kept.clear();
    const F = M.FLOOR[n], Y = HALF[n], pad = 8, V0 = lens(0, 0, k, n), box = [1e9, 1e9, -1e9, -1e9], see = p => { box[0] = min(box[0], p[0]); box[1] = min(box[1], p[1]); box[2] = max(box[2], p[0]); box[3] = max(box[3], p[1]); };
    const XR = 1.6, base = -.09, ri = n === 2 ? Y : 0;
    if (n === 2) for (let i = 0; i < 48; i++) { const q = TAU * i / 48; see(V0(ri * cos(q), ri * sin(q), F.f(ri, 0))); for (const r of [.2, .45, .7]) see(V0(r * cos(q), r * sin(q), F.f(r, 0) + base)); } else for (const x of [-XR, XR]) for (const y of [-Y, Y]) { see(V0(x, y, F.f(x, y))); see(V0(x, y, base)); }
    const W = Math.ceil(box[2] - box[0] + pad * 2), H = Math.ceil(box[3] - box[1] + pad * 2), ox = pad - box[0], oy = pad - box[1], q = Q0(), c = document.createElement('canvas'); c.width = round(W * q); c.height = round(H * q); const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); const V = lens(ox, oy, k, n), T = TONE[n], quad = (P, s) => { pen.area(g, P, s); g.strokeStyle = s; g.lineWidth = .8; g.stroke(); };
    if (n === 2) {
      for (let r = .05; r <= Y + .001; r += .05) pen.area(g, Array.from({length: 48}, (_, i) => V(r * cos(TAU * i / 48), r * sin(TAU * i / 48), F.f(r, 0) + base)), shade(T, .62)); pen.area(g, Array.from({length: 48}, (_, i) => V(Y * cos(TAU * i / 48), Y * sin(TAU * i / 48), F.f(Y, 0))), shade(T, .8));
      const N = 12, A = 48; for (let j = N; j > 0; j--) for (let i = 0; i < A; i++) { const a = Y * j / N, b = Y * (j - 1) / N, u = TAU * i / A, v = TAU * (i + 1) / A, P = (r, z) => V(r * cos(z), r * sin(z), F.f(r, 0)), mr = (a + b) / 2, mz = (u + v) / 2; quad([P(a, u), P(a, v), P(b, v), P(b, u)], shade(T, bright(n, mr * cos(mz), mr * sin(mz)))); }
      for (const r of [.2, .4, .6, .8]) pen.line(g, Array.from({length: 61}, (_, i) => V(r * cos(TAU * i / 60), r * sin(TAU * i / 60), F.f(r, 0))), 'rgba(255,255,255,.55)', small ? .8 : 1.3); const L = Array.from({length: 61}, (_, i) => V(Y * cos(TAU * i / 60), Y * sin(TAU * i / 60), F.f(Y, 0))); pen.line(g, L, '#fff', small ? 2.6 : 5); pen.line(g, L, shade(T, .66), small ? 1 : 1.8);
    } else {
      const ny = n === 1 ? 22 : 1, nx = 1, edge = (x, a, b, m) => Array.from({length: m + 1}, (_, i) => { const y = a + (b - a) * i / m; return V(x, y, F.f(x, y)); });
      /* 앞면과 왼쪽 옆면 */
      pen.area(g, [V(-XR, -Y, F.f(0, -Y)), V(XR, -Y, F.f(0, -Y)), V(XR, -Y, base), V(-XR, -Y, base)], shade(T, .68)); pen.area(g, [...edge(-XR, -Y, Y, 24), V(-XR, Y, base), V(-XR, -Y, base)], shade(T, .82));
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = -Y + 2 * Y * j / ny, b = -Y + 2 * Y * (j + 1) / ny, u = -XR + 2 * XR * i / nx, v = -XR + 2 * XR * (i + 1) / nx, P = (x, y) => V(x, y, F.f(x, y)); quad([P(u, a), P(v, a), P(v, b), P(u, b)], shade(T, bright(n, (u + v) / 2, (a + b) / 2))); }
      for (let x = -1.5; x <= 1.51; x += .5) pen.line(g, edge(x, -Y, Y, 24), 'rgba(255,255,255,.6)', small ? .8 : 1.4); for (const y of n === 1 ? [-.5, -.25, 0, .25, .5] : [-1, -.5, 0, .5, 1]) pen.line(g, [V(-XR, y, F.f(0, y)), V(XR, y, F.f(0, y))], 'rgba(255,255,255,.6)', small ? .8 : 1.4);
      pen.line(g, [V(XR, -Y, F.f(0, -Y)), ...edge(-XR, -Y, Y, 24), V(XR, Y, F.f(0, Y))], shade(T, .6), small ? 1 : 1.8); pen.line(g, edge(XR, -Y, Y, 24), shade(T, .6), small ? 1 : 1.8);
    }
    const out = {c, W, H, ox, oy}; kept.set(id, out); return out;
  };
  /* 바닥이 놓이는 자리와 크기. o.up 은 위로 더 비울 길이(m) */
  const lay = (m, B, n, o = {}) => { const e = ELEV[n] * RAD, Y = HALF[n], r = n === 2 || n === 4, wd = (r ? 2 * Y + .06 : 3.2 * CY + 2 * Y * SY) + (o.wd || 0), zt = n === 3 ? .66 : RIM[n], ht = (r ? 2 * Y * sin(e) : (3.2 * SY + 2 * Y * CY) * sin(e)) + (n === 3 ? .66 : r ? .1 : zt + .09) * cos(e) + (o.up || 0), k = min((B.w - 8) / wd, (B.h - (m.small ? 8 : 20)) / ht, o.k || 1e9), low = r ? Y * sin(e) - (n === 2 ? zt * cos(e) : 0) : (1.6 * SY + Y * CY) * sin(e) + .09 * cos(e); return {n, k, cx: B.x + B.w / 2 - (o.wd || 0) * k / 2, cy: B.y + (B.h + (ht) * k) / 2 - max(low, r ? .3 : 0) * k}; };
  const put = (g, m, G, dx = 0, dy = 0, dz = 0, a = 1) => { const I = slab(G.n, G.k, m.small), V = lens(G.cx, G.cy, G.k, G.n), o = V(dx, dy, dz); g.save(); g.globalAlpha = a; g.drawImage(I.c, o[0] - I.ox, o[1] - I.oy, I.W, I.H); g.restore(); return (x, y, z) => V(x + dx, y + dy, z + dz); };
  const puck = (g, m, p, a = 1, c = '#d9432f') => { const r = m.small ? 5.4 : 10; g.save(); g.globalAlpha *= a; g.beginPath(); g.ellipse(p[0], p[1] + r * .5, r * 1.15, r * .6, 0, 0, 7); g.fillStyle = 'rgba(40,40,50,.28)'; g.fill(); pen.dot(g, p[0], p[1] - r * .4, r + 1.3, 'rgba(255,255,255,.9)'); pen.ball(g, p[0], p[1] - r * .4, r, c); g.restore(); };
  /* 한 번 굴리기의 시계: 2배 느리게, 끝나면 1초 쉰다 */
  const SL = 2, clock = (m, W) => { if (still) return {u: W * .72, a: 1}; const T = W * SL + 1, x = m.t % T; return {u: min(W, x / SL), a: min(1, x / .3, (T - x) / .3)}; };
  const streak = (g, m, V, R, u, L = .9, zs = 1) => { const n = 40, a = max(0, u - L); let p = null; for (let i = 0; i <= n; i++) { const s = R.at(a + (u - a) * i / n), z = V(s.x, s.y, M.FLOOR[R.n].f(s.x, s.y)); if (p) { g.globalAlpha = .1 + .75 * i / n; pen.line(g, [p, z], '#d9432f', m.small ? 2 : 3.4); } p = z; } g.globalAlpha = 1; };
  const go = (n, d, q = 0) => { const R = M.run(n, d, q); R.n = n; return R; };
  const LIM = n => ({px: 2.5, py: 2.5, L: n === 2 || n === 4 ? 1.2 : 3.2}), same = (R, k) => R.span[k][1] - R.span[k][0] < 1e-3;
  const rows = (R, list, o = {}) => list.map(k => ({n: QN[k], f: x => R.at(x)[k], lo: k === 'E' ? 0 : -LIM(R.n)[k], hi: k === 'E' ? 4.6 : LIM(R.n)[k], c: QC[k], g: o.g && o.g[k], v: o.v === 0 ? '' : same(R, k) ? '그대로' : '변해요', vc: same(R, k) ? C.ink : GREY}));
  /* 바닥의 x, y 쪽을 알려 주는 작은 화살표. 바닥 그림의 오른쪽 아래 빈 자리에 */
  const axes = (g, m, B, n) => { const {small} = m, e = sin(ELEV[n] * RAD), L = small ? 20 : 40, x = B.x + B.w - (small ? 34 : 66), y = B.y + B.h - (small ? 5 : 8); pen.arrow(g, x, y, x + L * CY, y - L * SY * e, PXC, small ? 2 : 3.4); pen.arrow(g, x, y, x - L * SY, y - L * CY * e, PYC, small ? 2 : 3.4); pen.text(g, 'x', x + L * CY + (small ? 7 : 11), y - L * SY * e, small ? 13 : 15, {c: PXC, w: 600}); pen.text(g, 'y', x - L * SY - (small ? 7 : 11), y - L * CY * e, small ? 13 : 15, {c: PYC, w: 600}); };
  const slow2 = (g, w, h, m, side = 1) => note(g, m, m.small ? '2배 느리게' : '실제보다 2배 느리게', side > 0 ? w - (m.small ? 8 : 26) : m.A.x0 + (m.small ? 8 : 14), h - (m.small ? 9 : 18), side > 0 ? 'right' : 'left');
  /* 노선의 작은 그림: 값이 시간에 따라 곧은지 출렁이는지 */
  const trace = k => (g, w, h, m) => { const R = go(m.s.f, m.s.d, m.s.q), lim = k === 'E' ? 4.6 : LIM(m.s.f)[k], y = v => (k === 'E' ? h - 6 - (h - 12) * v / lim : h / 2 - (h / 2 - 6) * v / lim); pen.line(g, [[7, y(0)], [w - 8, y(0)]], C.line, 1.6); pen.line(g, Array.from({length: 81}, (_, i) => [7 + (w - 15) * i / 80, y(R.at(R.W * i / 80)[k])]), QC[k], 3); return true; };
  const unit = {px: 'kg·m/s', py: 'kg·m/s', L: 'kg·m²/s', E: 'J'}, sg = x => trim(x, 1);
  const stop = (k, at, more = {}) => ({at, n: QN[k], c: QC[k], t: QX[k], f: s => M.wobble(s.f, s.d, s.q, k), fmt: x => (x < 1e-3 ? '그대로' : '변해요'), tag: () => '', pic: trace(k), e: s => { const [a, b] = M.run(s.f, s.d, s.q).span[k]; return b - a < 1e-3 ? `늘 ${sg(a)} ${unit[k]}` : `${sg(a)}에서 ${sg(b)} 사이`; }, ...more});
  const KEEP = [['x 운동량, y 운동량,<br>각운동량까지 모두 그대로예요', 'x 운동량'], ['홈통을 따라가는<br>x 운동량만 그대로예요', 'x'], ['그릇에서는<br>각운동량이 그대로예요', 'L']];
  const base = {
    k: '바닥 셋', nick: '바닥의 대칭 찾기',
    s: {f: 1, d: 60, q: 0}, b: {f: 1, d: 60, q: 0}, act: 'f', cols: '1.05fr 1fr 1fr 1.1fr',
    n: {
      f: {i: 1, at: [0, 0], n: '바닥의 모양', opts: FN, c: AC},
      d: {i: 1, at: [0, 1], n: 'x 축에서 잰 방향', u: '°', min: 0, max: 80, step: 5, c: '#c2432f', tag: () => ''},
      px: stop('px', [1, 0]), py: stop('py', [1, 1]),
      L: stop('L', [2, 0]),
      q: {i: 1, at: [2, 1], n: '바닥 흔들기', opts: ['가만히', '위아래로'], c: '#55606c'},
      E: stop('E', [3, .5]),
    },
    l: [['f', 'px', '옮겨도 같으면'], ['d', 'px'], ['f', 'py'], ['d', 'py', ''], ['px', 'L', '돌려도 같으면'], ['py', 'L'], ['q', 'E', '언제나 같으면']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; m.t = 0; if (m.ui.gate) m.ui.wait = null; },
    steps: [
      {
        k: '예상', h: '홈통에서 벽을 오를 때마다<br>앞으로 가는 속력도 줄까요?', p: '매끄러운 홈통에 공을 비스듬히 보냈어요. 홈통 끝에서 보면 공이 양쪽 벽을 오르내려요. 이때 우리 쪽에서 멀어지는 속력은 어떻게 될까요?',
        s: {f: 1, d: 60, q: 0}, show: [], fix: 1, ui: {end: 1}, ask: ['오를 때마다 느려진다', '한결같다', '조금씩 계속 느려진다'],
        a: {h: '앞으로는 0.5초마다<br>50 cm씩 한결같이 가요', show: ['px'], ui: {tick: 1}, p: ['벽을 오르며 느려지는 것은 옆으로 가는 속력뿐이에요. 벽은 앞이나 뒤로는 밀지 않아요.', '맞아요. 벽은 앞이나 뒤로는 밀지 않아요. 식을 풀지 않고도 알 수 있을까요?', '마찰이 없으니 잃을 까닭이 없어요. 벽도 앞이나 뒤로는 밀지 않아요.']},
        go: '모양만 보고 알기',
      },
      {
        k: '옮기기', h: '길이 쪽으로 밀어 옮겨도<br>공 밑은 똑같은 홈통이에요', p: '공은 두고 홈통만 옮겨 봐요. x 쪽으로 옮기면 공이 겪는 바닥이 그대로라서 L에 x가 나타나지 않아요. y 쪽으로 옮기면 공 밑의 높이가 달라져서 L이 바뀌어요.',
        s: {f: 1, d: 60, q: 0}, show: ['px'], lit: ['f', 'px'], fix: 1, ui: {shift: 1},
      },
      {
        k: '운동량', h: '옮겨도 똑같은 쪽만<br>운동량이 그대로예요', p: '<b>옮기는 대칭</b>의 짝은 그쪽 <b>운동량</b>이에요. x 운동량은 1 kg·m/s로 곧은 줄이고, y 운동량은 벽을 오르내릴 때마다 출렁여요. 바닥은 대칭이 없는 쪽으로만 밀어요.',
        s: {f: 1, d: 60, q: 0}, show: ['px', 'py'], lit: ['f', 'd', 'px', 'py'], fix: 1, ui: {ride: ['px', 'py']},
      },
      {
        k: '돌리기', h: '돌려도 똑같은 그릇에서는<br>각운동량이 그대로예요', p: '그릇이 도는 것은 스티커를 보아야만 알 수 있어요. 매끄러운 그릇이 돌아도 공은 알아채지 못해요. 옮기면 달라지는 바닥이라 운동량은 출렁이고, <b>돌리는 대칭</b>의 짝인 <b>각운동량</b>만 곧아요.',
        s: {f: 2, d: 35, q: 0}, b: {f: 1, d: 35, q: 0}, show: ['px', 'py', 'L'], lit: ['f', 'px', 'L'], fix: 1, ui: {ride: ['L', 'px'], star: 1},
      },
      {
        k: '흔들기', h: '때마다 다른 바닥에서는<br>에너지가 변해요', p: '그릇을 위아래로 흔들면 바닥이 공에 일을 해요. 회색 점선은 가만히 둘 때의 에너지예요. <b>언제나 같은 바닥</b>의 짝이 <b>에너지</b>인 셈이에요. 흔들어도 둥근 것은 그대로라 각운동량은 여전히 곧아요.',
        s: {f: 2, d: 35, q: 1}, b: {f: 2, d: 35, q: 0}, act: 'q', show: ['px', 'py', 'L', 'E'], lit: ['q', 'E', 'L'], fix: 1, ui: {ride: ['E', 'L'], ref: 1},
      },
      {
        k: '합치기', h: '대칭 하나에<br>그대로인 양이 하나씩이에요', p: '평판은 어느 쪽으로 옮겨도, 어느 점 둘레로 돌려도 같아서 셋 다 그대로예요. 홈통은 한쪽으로 옮길 때만, 그릇은 돌릴 때만 같아요. 셋 다 흔들지 않으니 에너지는 모두 그대로예요. 이것이 <b>뇌터 정리</b>예요.',
        s: {f: 0, d: 35, q: 0}, fix: 1, ui: {all: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => KEEP[s.f][0], p: ({s}) => H(`화살표 끝을 끌어 방향을 바꿔 보세요. 값은 달라져도 곧은 줄은 곧아요. ${s.q ? '흔드는 동안에는 에너지만 출렁여요.' : '바닥을 흔들면 에너지는 어떻게 될까요?'} <b>dp/dt = ∂L/∂q</b>`),
        s: {f: 2, d: 20, q: 0}, b: {f: 1, d: 60, q: 0}, ui: {ride: QT, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '3초일 때만 열리는 문을<br>지나가게 보내 보세요', p: '공을 2 m/s로 보내요. 문은 출발한 곳에서 홈통을 따라 3 m 앞에 있어요. 보낼 방향만 정할 수 있어요.',
            s: {f: 1, d: 30, q: 0}, b: {f: 1, d: 30, q: 0}, act: 'd', show: ['px'], fix: ['f', 'q'], ui: {gate: 1, c: 1}, btn: '보내기', throw: m => min(M.run(1, m.s.d).W, 3.3) * SL + .4, after: {done: 1},
            ok: ({s}) => s.d === 60, yes: '맞았어요. 60°예요', yp: 'x 운동량이 그대로라서 벽을 몇 번 오르내리든 앞으로는 2 cos θ로 가요. 3초에 3 m를 가려면 2 cos θ = 1, θ = 60°예요.',
            no: ({s}) => { const x = 2 * cos(s.d * RAD); return x > 1 ? `${num(3 / x, 1)}초 만에 닿아서 문이 아직 닫혀 있었어요. 벽을 오르내려도 변하지 않는 것은 무엇일까요?` : `3초 동안 ${num(3 * x, 1)} m밖에 못 갔어요. 벽을 오르내려도 변하지 않는 것은 무엇일까요?`; },
          },
          {
            h: '오른쪽 수레가 2.5 m/s일 때<br>왼쪽 수레는 얼마일까요?', p: H(`1 kg 수레 둘을 용수철로 이었어요. L = ½(ẋ₁² + ẋ₂²) − ½k(x₂ − x₁)²이에요. 처음에는 왼쪽만 3 m/s로 오른쪽으로 갔어요.`),
            s: {f: 0, d: 0, q: 0}, b: {f: 0, d: 0, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {cart: 1}, after: {cart: 2}, then: m => { m.t = 0; }, ask: ['0.5 m/s', '약 1.7 m/s', '3 m/s'], ok: 0,
            yes: '맞았어요. 0.5 m/s예요', yp: '두 수레를 함께 옮기면 x₂ − x₁이 그대로라 L도 그대로예요. 그래서 p₁ + p₂ = 3이 지켜지고 3 − 2.5 = 0.5예요. 하나씩 보면 어느 것도 그대로가 아니에요.',
            why: ['', '운동 에너지만으로 셈한 √(9 − 6.25)예요. 이 순간 용수철에도 에너지가 쌓여 있어요.', 'L에 x₁이 들어 있어요. 왼쪽 수레만 옮기면 L이 달라져요.'],
          },
          {
            h: '비탈진 판에서는<br>무엇이 그대로일까요?', p: '한쪽으로 고르게 기운 매끄러운 판이에요. 공을 비스듬히 위로 보냈어요. x는 비탈을 가로지르는 쪽, y는 올라가는 쪽이에요.',
            s: {f: 0, d: 60, q: 0}, b: {f: 0, d: 60, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {quiz: 3}, after: {on: 1}, then: m => { m.t = 0; }, ask: ['x 운동량', 'y 운동량', '각운동량'], ok: 0,
            yes: '맞았어요. x 운동량이에요', yp: 'x 쪽으로 옮기면 높이가 그대로라 L에 x가 없어요. y 쪽으로 옮기거나 돌리면 높이가 달라져요. 비스듬히 던진 공의 가로 속력이 그대로인 것과 같은 까닭이에요.',
            why: ['', '비탈을 따라 올라가면 높이가 달라져요. L에 y가 들어 있지 않을까요?', '판을 세로축 둘레로 돌리면 기운 쪽이 바뀌어요. 똑같은 판이 아니에요.'],
          },
          {
            h: '90°를 돌리면 똑같은<br>네모난 그릇에서는요?', p: '높이가 x⁴ + y⁴에 비례하는 그릇이에요. 90° 돌릴 때마다 처음과 똑같이 겹쳐요. 공을 굴리면 무엇이 그대로일까요?',
            s: {f: 2, d: 20, q: 0}, b: {f: 2, d: 20, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {quiz: 4}, after: {on: 1}, then: m => { m.t = 0; }, ask: ['각운동량과 에너지', '에너지만', '아무것도 없다'], ok: 1,
            yes: '맞았어요. 에너지만이에요', yp: '각운동량이 그대로이려면 아주 조금만 돌려도 똑같아야 해요. 이 그릇은 1°만 돌려도 어긋나서 L에 각이 들어 있어요. 모양은 시간이 지나도 같으니 에너지는 그대로예요.',
            why: ['1°만 돌려 보면 어떨까요? 짝이 되는 운동량은 조금씩 이어서 옮길 수 있는 대칭에서만 나와요.', '', '그릇이 시간에 따라 변하나요? 그대로라면 짝이 되는 양이 하나 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = spot(m), V = lens(G.cx, G.cy, G.k, G.n), a = m.s.d * RAD, F = M.FLOOR[G.n], p = V(F.from[0] + AL * cos(a), F.from[1] + AL * sin(a), F.f(...F.from)); return [{id: 'd', x: p[0], y: p[1], r: 34}]; },
    pull(m, id, x, y) { const G = spot(m), F = M.FLOOR[G.n], o = lens(G.cx, G.cy, G.k, G.n)(F.from[0], F.from[1], F.f(...F.from)), a = (x - o[0]) / G.k, b = -(y - o[1]) / G.k / sin(ELEV[G.n] * RAD); base.touch(m); m.set({d: clamp(round(atan2(-a * SY + b * CY, a * CY + b * SY) / RAD / 5) * 5, 0, 80)}, 'd'); },
    draw(g, w, h, m) { hall(g, w, h); const {ui} = m; if (ui.end) endon(g, w, h, m); else if (ui.shift) shifty(g, w, h, m); else if (ui.all) three(g, w, h, m); else if (ui.cart) carts(g, w, h, m); else if (ui.quiz) quiz(g, w, h, m); else ride(g, w, h, m); },
  };
  const AL = .62;
  const spot = m => { const {ui, s} = m, n = s.f; return ui.ride ? lay(m, cut(m, 1.45, 1)[0], n, {up: ui.c ? .16 : .1}) : lay(m, stage(m), n, {up: ui.gate ? .5 : .2}); };
  /* 홈통 끝에서 본 단면 */
  const endon = (g, w, h, m) => {
    const {small, t} = m, S = stage(m), k = min(S.w / 2.1, S.h / (small ? .78 : .72)), cx = S.x + S.w / 2, by = S.y + S.h - max(small ? 6 : 14, (S.h - .56 * k) * .32), z0 = by - .17 * k, X = y => cx + y * k, Y = z => z0 - z * k, P = [], Z = 1.35; for (let i = 0; i <= 60; i++) { const y = -.75 + 1.5 * i / 60; P.push([X(y), Y(y * y / 2 * Z)]); }
    g.save(); g.shadowColor = 'rgba(80,60,30,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 4; pen.area(g, [[X(-.86), Y(.38)], [X(-.75), Y(.38)], ...P, [X(.75), Y(.38)], [X(.86), Y(.38)], [X(.86), by], [X(-.86), by]], '#dfbd8d'); g.restore();
    g.save(); g.beginPath(); [[X(-.86), Y(.38)], [X(-.75), Y(.38)], ...P, [X(.75), Y(.38)], [X(.86), Y(.38)], [X(.86), by], [X(-.86), by]].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.clip(); for (let r = .2; r < 1.4; r += .11) { g.beginPath(); g.ellipse(cx - .1 * k, by + .28 * k, r * k * 1.1, r * k * .62, 0, 0, 7); g.strokeStyle = 'rgba(150,105,50,.3)'; g.lineWidth = small ? 1.4 : 2.6; g.stroke(); } g.restore(); pen.line(g, [[X(-.75), Y(.38)], ...P, [X(.75), Y(.38)]], '#a97c45', small ? 2 : 3.4);
    const y = still ? .5 : M.run(1, 90).at((t / SL) % M_T).y, r = small ? 9 : 19, d = [1, y * Z], L = hypot(...d), q = [X(y) - y * Z / L * r, Y(y * y / 2 * Z) - r / L]; pen.dot(g, ...q, r + 1.6, 'rgba(255,255,255,.9)'); pen.ball(g, ...q, r, '#d9432f');
    pen.chip(g, '홈통 끝에서 본 모습', cx, S.y + (small ? 14 : 26), small ? 13 : 16, {c: AC, W: w}); slow2(g, w, h, m);
  };
  /* 단면에서 한 번 오가는 시간: 제자리로 돌아오는 때를 푼 길에서 찾는다 */
  const M_T = (() => { const X = M.run(1, 90).X; for (let i = 20; i < X.length; i++) if (X[i - 1].y < 0 && X[i].y >= 0) return (i - 1 + X[i - 1].y / (X[i - 1].y - X[i].y)) * .01; return 2; })();
  const shifty = (g, w, h, m) => {
    const {small, t} = m, S = stage(m), G = lay(m, S, 1, {up: .5, wd: .5}), T = 9.6, u = still ? 7 : t % T, A = u < 4.6, dx = A ? key(u, [[0, 0], [.7, 0], [2.2, .5], [3.6, .5], [4.6, 0]]) : 0, dy = A ? 0 : key(u - 4.6, [[0, 0], [.4, 0], [1.8, .5], [4, .5], [5, 0]]), V0 = lens(G.cx, G.cy, G.k, 1), b = [.1, .5], zb = .125, px = small ? 13 : 16;
    const V = put(g, m, G, dx, dy), Y = .75, zr = RIM[1]; if (dx + dy > .02) pen.line(g, [V0(-1.6, -Y, zr), V0(1.6, -Y, zr), V0(1.6, Y, zr), V0(-1.6, Y, zr), V0(-1.6, -Y, zr)], 'rgba(90,70,40,.65)', small ? 1.3 : 2.2, [6, 5]);
    const p = V0(...b, zb), z = (b[1] - dy) ** 2 / 2, f = V0(...b, z); if (zb - z > .012) { pen.dot(g, f[0], f[1], small ? 3 : 5, 'rgba(60,40,20,.5)'); pen.line(g, [p, f], C.red, small ? 2 : 3.4); } puck(g, m, p); const o = V(-1.6, 0, 0), q = V(0, -Y, -.02);
    if (A) force(g, o[0] - (small ? 6 : 12), o[1], o[0] + (small ? 28 : 56), o[1] - (small ? 28 : 56) * SY / CY * sin(42 * RAD), PXC, small ? 4 : 7); else force(g, q[0], q[1] + (small ? 4 : 8), q[0] - (small ? 6 : 12), q[1] - (small ? 24 : 48), PYC, small ? 4 : 7);
    pen.chip(g, A ? (small ? 'x 쪽으로 옮기기' : 'x 쪽으로 홈통 옮기기') : small ? 'y 쪽으로 옮기기' : 'y 쪽으로 홈통 옮기기', S.x + (small ? 4 : 10), S.y + (small ? 13 : 26), px, {al: 'left', c: A ? PXC : PYC, W: w}); const gap = round((zb - z) * 100); pen.chip(g, gap ? `공 밑이 ${gap} cm 낮아졌어요` : '공 밑의 높이가 그대로예요', S.x + S.w - (small ? 4 : 10), S.y + (small ? 13 : 26), px, {al: 'right', c: gap ? C.red : C.ink, W: w});
  };
  /* 공을 굴리며 값의 줄을 적는다. 문 맞추기와 0.5초 금도 여기서 */
  const ride = (g, w, h, m) => {
    const {small, s, ui, t} = m, G = spot(m), n = s.f, R = go(n, s.d, s.q), held = m.hold === 'd', idle = held || (ui.gate && ui.wait == null), k = clock(m, R.W), u = idle ? 0 : k.u, z = R.at(u), dz = idle ? 0 : M.bob(s.q, u), V = put(g, m, G, 0, 0, dz), F = M.FLOOR[n], px = small ? 13 : 16; if (ui.ride && !ui.ref) axes(g, m, cut(m, 1.45, 1)[0], n);
    if (ui.star) { const a = still ? .6 : t * .55, r = .66, P = []; for (let i = 0; i < 10; i++) { const q = PI * i / 5, d = i % 2 ? .055 : .125, x = r * cos(a) + d * cos(q + a), y = r * sin(a) + d * sin(q + a); P.push(V(x, y, F.f(x, y))); } pen.area(g, P, '#f2b632'); pen.line(g, [...P, P[0]], '#fff', small ? 1 : 1.8); }
    if (ui.tick) { const e = floor(u / .5 + 1e-6); for (let i = 0; i <= e; i++) { const x = -1.5 + i * .5, a = V(x, -.75, RIM[1]), b = V(x, 0, 0), c = V(x, -.75, -.09); pen.line(g, [a, c], C.ink, small ? 1.6 : 2.6); pen.dot(g, ...b, small ? 3 : 5, PXC); if (i) pen.text(g, `${i * .5}${i === e ? '초' : ''}`, min(c[0], w - (small ? 15 : 24)), c[1] + (small ? 9 : 14), small ? 13 : 15, {c: C.ink, w: 600}); } }
    if (ui.gate) {
      const demo = idle && !still && !m.mem.own, c0 = demo ? min(3.6, t / SL % 4) : u, open = c0 > 2.9 && (c0 < 3.12 || (ui.done && !idle)) && (demo || !idle), on = false, a = V(1.5, -.75, RIM[1]), b = V(1.5, .75, RIM[1]), hh = .34 * G.k, c = open || on ? HC : C.red; for (const q of [a, b]) pen.box(g, q[0] - (small ? 2.4 : 4), q[1] - hh, small ? 4.8 : 8, hh, 2, '#5d6b78');
      const L = [0, .25, .5, .75, 1].map(e => { const y = -.75 + 1.5 * e, q = V(1.5, y, y * y / 2); return q; }), up = open || on ? 1 : 0; pen.area(g, up ? [a, b, [b[0], b[1] - hh * .2], [a[0], a[1] - hh * .2]].map(q => [q[0], q[1] - hh * .8]) : [...L, [b[0], b[1] - hh * .8], [a[0], a[1] - hh * .8]], up ? 'rgba(31,127,76,.6)' : 'rgba(194,58,43,.32)');
      const S = stage(m); pen.chip(g, `${num(c0, 1)}초`, S.x + (small ? 4 : 10), S.y + (small ? 14 : 28), small ? 15 : 22, {al: 'left', c, W: w}); pen.chip(g, open || on ? '문 열림' : '문 닫힘', S.x + (small ? 58 : 112), S.y + (small ? 14 : 28), px, {al: 'left', c, W: w});
    }
    if (!idle) { g.save(); g.globalAlpha = 1; streak(g, m, V, R, u); g.restore(); }
    const p = V(z.x, z.y, F.f(z.x, z.y)), o = V(F.from[0], F.from[1], F.f(...F.from)); if (ui.c) { const [K] = base.knobs(m); g.globalAlpha = idle ? 1 : .6; force(g, ...o, K.x, K.y, '#c2432f', small ? 4 : 7); g.globalAlpha = 1; }
    if (ui.ride && !ui.c || ui.tick) { const c = small ? .2 : .24, a = V(z.x + z.px * c, z.y, F.f(z.x, z.y)), b = V(z.x, z.y + z.py * c, F.f(z.x, z.y)); if (!ui.star && !ui.ref) { force(g, ...p, ...a, PXC, small ? 3 : 4.6); if (!ui.tick) force(g, ...p, ...b, PYC, small ? 3 : 4.6); } } puck(g, m, p, idle ? 1 : k.a);
    if (ui.ref) { const S = cut(m, 1.45, 1)[0], x = S.x + S.w - (small ? 12 : 26), y = S.y + S.h - (small ? 22 : 46), a = (still ? .5 : sin(u * M.OM)) * (small ? 14 : 28); force(g, x, y, x, y - a, '#55606c', small ? 3.6 : 6); }
    slow2(g, w, h, m); for (const q of base.knobs(m)) pen.knob(g, q.x, q.y, '#c2432f', s.d * RAD * -.7, m.hot === 'd' || held, small ? 11 : 14);
    if (ui.ride) { const Q = {...cut(m, 1.45, 1)[1]}; Q.h -= small ? 14 : 18; strips(g, m, Q, R.W, u, rows(R, ui.ride, ui.ref ? {g: {E: M.run(n, s.d, 0).X[0].E}} : {})); }
  };
  const three = (g, w, h, m) => {
    const {small} = m; cut(m, 1, 1, 1).forEach((B, n) => {
      const fh = B.h * (small ? .3 : .36), G = lay(m, {x: B.x, y: B.y + (small ? 12 : 20), w: B.w, h: fh}, n, {up: .06}), d = [35, 60, 35][n], R = go(n, d), {u, a} = clock(m, R.W), z = R.at(u); pen.text(g, FN[n], B.x + B.w / 2, B.y + (small ? 7 : 10), small ? 13.5 : 17, {w: 600, c: AC}); const V = put(g, m, G); streak(g, m, V, R, u); puck(g, m, V(z.x, z.y, M.FLOOR[n].f(z.x, z.y)), a);
      const y = B.y + fh + (small ? 14 : 30); strips(g, m, {x: B.x, y, w: B.w, h: B.y + B.h - y - (small ? 12 : 12)}, R.W, u, rows(R, QT));
    }); slow2(g, w, h, m);
  };
  /* 용수철로 이은 두 수레 */
  const carts = (g, w, h, m) => {
    const {small, ui, t} = m, S = stage(m), on = ui.cart === 2, OMG = 5, t0 = Math.acos(1 - 5 / 3) / OMG, T = 9, x = still ? 3 : t % T, held = x >= 1.9 && x < 4.9, u = x < 1 ? 0 : x < 1.9 ? t0 * (x - 1) / .9 : held ? t0 : min(2, t0 + (x - 4.9) / 2), a = still ? 1 : min(1, x / .3, (T - x) / .3), P = M.pair(3, OMG, u), k = (S.w - (small ? 16 : 40)) / 5.8, y = S.y + S.h * (on ? .44 : .6), z = small ? .5 : 1, X = q => S.x + (small ? 8 : 20) + (q + .45) * k, px = small ? 13 : 16;
    pen.box(g, S.x, y, S.w, 12 * z, 4 * z, '#b8c3cd'); for (let i = 0; i <= 5; i++) pen.line(g, [[X(i), y + 12 * z], [X(i), y + 20 * z]], '#97a4b0', 1.4);
    const cart = (q, c, n) => { const W = .56 * k, H1 = 46 * z; pen.box(g, q - W / 2, y - 14 * z - H1, W, H1, 5 * z, c); pen.box(g, q - W / 2, y - 14 * z - H1, W, 9 * z, 4 * z, 'rgba(255,255,255,.3)'); for (const e of [-.28, .28]) { pen.dot(g, q + W * e, y - 9 * z, 9 * z, '#2b3640'); pen.dot(g, q + W * e, y - 9 * z, 3.4 * z, '#dbe3ea'); } pen.text(g, n, q, y - 14 * z - H1 / 2 + 3 * z, small ? 13 : 16, {c: '#fff', halo: 0, w: 600}); };
    g.save(); g.globalAlpha = a; const x1 = X(P.x1), x2 = X(P.x2 + 1.6), A = x1 + .28 * k, B = x2 - .28 * k, N = 14, yy = y - 34 * z, L = [[A, yy]]; for (let i = 0; i < N; i++) L.push([A + (B - A) * (i + .5) / N, yy + (i % 2 ? 1 : -1) * 9 * z]); L.push([B, yy]); pen.line(g, L, '#7d8a97', small ? 1.6 : 2.8); cart(x1, PXC, '1 kg'); cart(x2, PYC, '1 kg');
    for (const [q, v, c, e] of [[x1, P.v1, PXC, 0], [x2, P.v2, PYC, 1]]) { const show = on || x < 1 || (held && e), l = v * (small ? 13 : 30), Y0 = y - (small ? 46 : 88); if (show && l > 4) force(g, q - (small ? 8 : 16), Y0, q - (small ? 8 : 16) + l, Y0, c, small ? 3.4 : 6); if (show || held) pen.text(g, show ? `${num(v, v % 1 ? 1 : 0)} m/s` : '? m/s', q, Y0 - (small ? 13 : 22), px, {c, w: 600}); }
    g.restore(); slow2(g, w, h, m); if (!on) return;
    const bw = S.w * .72, bx = S.x + S.w * .14, by = y + (small ? 38 : 84), bh = small ? 22 : 40, m1 = bw * P.v1 / 3; pen.text(g, '두 운동량의 합은 늘 3 kg·m/s', S.x + S.w / 2, by - (small ? 12 : 22), px, {w: 600}); pen.box(g, bx, by, bw, bh, 5, '#e3e8ec'); if (m1 > .5) pen.box(g, bx, by, m1, bh, 5, PXC); if (bw - m1 > .5) pen.box(g, bx + m1, by, bw - m1, bh, 5, PYC); if (m1 > (small ? 34 : 60)) pen.text(g, num(P.v1, 1), bx + m1 / 2, by + bh / 2, px, {c: '#fff', halo: 0, w: 600}); if (bw - m1 > (small ? 34 : 60)) pen.text(g, num(P.v2, 1), bx + m1 + (bw - m1) / 2, by + bh / 2, px, {c: '#fff', halo: 0, w: 600});
  };
  /* 비탈진 판(3)과 네모 그릇(4) */
  const quiz = (g, w, h, m) => {
    const {small, ui, t} = m, n = ui.quiz, on = ui.on, B = on ? cut(m, 1.35, 1)[0] : stage(m), G = lay(m, B, n, {up: .1}), R = go(n, n === 3 ? 60 : 20), F = M.FLOOR[n]; let V, ck = clock(m, R.W);
    if (n === 3) { V = put(g, m, G); axes(g, m, on ? B : {...B, h: B.h - (small ? 14 : 24)}, n); }
    else {
      /* 높이가 같은 선을 바깥에서 안으로 덮어 그린다. a 만큼 돌린 모습 */
      if (!on) { G.cy -= G.k * .02; G.k *= .84; }   /* 모서리가 위로 갈 때도 화면 안에 들게 */
      const a = on || still ? 0 : key(t, [[0, 0], [.8, 0], [2.6, PI / 2], [4, PI / 2]]), at = (z, i) => { const q = TAU * i / 72, r = (z / .9 / (cos(q) ** 4 + sin(q) ** 4)) ** .25; return [r * cos(q + a), r * sin(q + a)]; }; V = lens(G.cx, G.cy, G.k, n); const ringz = (z, e = 0) => Array.from({length: 73}, (_, i) => V(...at(z, i), z + e));
      for (const e of [-.12, -.06, 0]) pen.area(g, ringz(.36, e), shade(TONE[4], e ? .66 : .9)); for (let i = 17; i > 0; i--) pen.area(g, ringz(.36 * (i / 18) ** 1.6), shade(TONE[4], .86 + .02 * (18 - i))); for (const z of [.02, .08, .18, .3]) pen.line(g, ringz(z), 'rgba(255,255,255,.75)', small ? 1 : 1.6); pen.line(g, ringz(.36), '#fff', small ? 2.6 : 5); pen.line(g, ringz(.36), shade(TONE[4], .62), small ? 1.1 : 2);
      const c = at(.27, 9), P = []; for (let i = 0; i < 10; i++) { const q = PI * i / 5, d = i % 2 ? .04 : .09, x = c[0] + d * cos(q + a), y = c[1] + d * sin(q + a); P.push(V(x, y, .27)); } pen.area(g, P, '#f2b632'); pen.line(g, [...P, P[0]], '#fff', small ? 1 : 1.6); if (!on && !still) { ck = {u: 0, a: 1}; pen.chip(g, `${num(a / RAD)}° 돌리기`, B.x + B.w / 2 + G.k * .95, B.y + (small ? 16 : 30), small ? 13 : 16, {c: AC, W: w}); }
    }
    const {u, a} = ck, z = R.at(u); if (n === 3 || on) streak(g, m, V, R, u); if (n === 3 || on || still) puck(g, m, V(z.x, z.y, F.f(z.x, z.y)), a); if (n === 3 || on) slow2(g, w, h, m);
    if (on) { const Q = {...cut(m, 1.35, 1)[1]}; Q.h -= small ? 14 : 18; strips(g, m, Q, R.W, u, rows(R, n === 3 ? ['px', 'py', 'L'] : ['L', 'E'])); }
  };
  Flow.add('X15-03', {parts: [cup, base]});
})();
