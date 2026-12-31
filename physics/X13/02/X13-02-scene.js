/* X13-02 궤도 방정식: ① 태양까지의 거리를 뒤집은 1/r 을 각마다 그리면 코사인 곡선 ② 역제곱 힘에 1/r³ 힘을 섞으면 출렁임이 360°에 맞지 않아 타원이 통째로 돈다.
   거리와 궤도는 한 화면 안에서 같은 비율, 태양과 행성은 크게 그렸다. 도는 빠르기는 화면에 맞추었다. 계산은 X13-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X13_02;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2} = Math, TAU = 2 * PI, RAD = PI / 180;
  const LC = C.blue, EC = C.orange, ECT = C.orangeT, MID = '#1f7f86', NEAR = C.plum, FAR = '#7b5a2e', DIST = '#5563b5', EXTRA = C.red, GREY = '#76838f';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };

  /* ── 제도지 · 태양 · 행성 ── */
  const paper = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f1efe6', '#fbfaf5');
  const sheet = (g, b, small, c = '#fffefb') => { g.save(); g.shadowColor = 'rgba(70,60,40,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const clip = (g, b, small) => { g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, small ? 8 : 12); g.clip(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const sun = (g, x, y, r) => { const s = g.createRadialGradient(x, y, r * .5, x, y, r * 2.6); s.addColorStop(0, 'rgba(255,190,50,.75)'); s.addColorStop(1, 'rgba(255,220,140,0)'); pen.dot(g, x, y, r * 2.6, s); pen.ball(g, x, y, r, '#f4a71d'); };
  /* 행성: 태양 쪽이 밝다 */
  const planet = (g, x, y, r, sx, sy, c = '#b5673a') => {
    const a = atan2(y - sy, x - sx); pen.dot(g, x, y, r + 1.6, '#fff'); pen.dot(g, x, y, r, c);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); pen.dot(g, x + cos(a) * r * .75, y + sin(a) * r * .75, r * 1.05, 'rgba(40,25,35,.5)'); pen.dot(g, x - cos(a) * r * .55, y - sin(a) * r * .55, r * .4, 'rgba(255,255,255,.5)'); g.restore();
  };
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c);
  };
  /* 방사선과 동심원이 그어진 제도지. z = {l, r, b} 는 담을 크기(왼쪽, 오른쪽, 위아래) */
  const polar = (g, m, P, z, o = {}) => {
    const {small} = m, k = min(P.w * .9 / (z.l + z.r), P.h * (small ? .88 : .86) / (2 * z.b)), cx = P.x + P.w / 2 + (z.l - z.r) / 2 * k, cy = P.y + P.h / 2 + (o.dy || 0), R = hypot(P.w, P.h), st = [.1, .25, .5, 1, 2, 5].find(v => v * k > (small ? 17 : 32)) || 5;
    sheet(g, P, small); g.save(); clip(g, P, small);
    g.strokeStyle = 'rgba(80,110,170,.17)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 24; i++) { const a = i * 15 * RAD, q = i % 2 ? st * k * 2 : 0; g.moveTo(cx + cos(a) * q, cy + sin(a) * q); g.lineTo(cx + cos(a) * R, cy + sin(a) * R); } g.stroke();
    for (let r = st * k, i = 1; r < R && i < 40; r += st * k, i++) ring(g, cx, cy, r, i % 2 ? 'rgba(80,110,170,.17)' : 'rgba(80,110,170,.3)', 1);
    g.restore();
    return {k, cx, cy, st, P, at: (th, r) => [cx + cos(th) * r * k, cy - sin(th) * r * k]};
  };
  const ruler = (g, m, G, t) => { const {small} = m, {P, k} = G, u = t ? 1 : [.5, 1, 2, 5].find(v => v * k > (small ? 20 : 34)) || 5, x = P.x + P.w - (small ? 9 : 16), y = P.y + P.h - (small ? 10 : 18); pen.span(g, x - u * k, y, x, y, C.soft, small ? 1.6 : 2.2, small ? 3 : 5); pen.text(g, t || `${trim(u, 1)} AU`, x - u * k - (small ? 6 : 10), y, small ? 13 : 14, {al: 'right', c: C.soft}); };
  /* 가로는 각, 세로는 값 */
  const plot = (g, m, Q, o) => {
    const {small} = m, px = small ? 13 : 15, l = Q.x + (small ? 28 : 48), r = Q.x + Q.w - (o.side || 0) - (small ? 12 : 24), t = Q.y + (small ? 28 : 50), b = Q.y + Q.h - (small ? 24 : 46), X = d => l + (r - l) * d / o.deg, Y = v => b - (b - t) * v / o.top;
    if (!o.bare) sheet(g, Q, small); const st = o.top < 3 ? .5 : o.top < 6 ? 1 : 2;
    for (let v = st; v <= o.top * 1.001; v += st) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#e8e9ee', 1.2); if (!small || v % 1 === 0 || o.top < 1.3) pen.text(g, trim(v, 1), l - (small ? 5 : 8), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (let d = 0; d <= o.deg; d += o.dd || 180) { pen.line(g, [[X(d), t - 4], [X(d), b]], d % 360 ? '#e8e9ee' : '#cfd5e2', d % 360 ? 1.2 : 1.6); pen.text(g, `${d}°`, clamp(X(d), Q.x + 14, Q.x + Q.w - (small ? 15 : 18)), b + (small ? 12 : 16), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[l, t - 6], [l, b], [r + 4, b]], '#8b97a2', 1.8);
    pen.text(g, o.name, Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 22), px, {al: 'left', halo: 0, w: 600, c: o.c || MID});
    if (!small) pen.text(g, o.xn || '태양에서 본 각', r, Q.y + Q.h - 13, 14, {al: 'right', halo: 0, c: C.soft});
    return {X, Y, l, r, t, b, Q};
  };
  const curve = (g, K, f, c, w, o = {}) => { const L = [], n = o.n || 150, a = o.a || 0, z = o.z == null ? o.deg : o.z; let on = []; for (let i = 0; i <= n; i++) { const d = a + (z - a) * i / n, v = f(d * RAD); if (v < 0 || v > (o.lim || 1e9)) { if (on.length > 1) L.push(on); on = []; } else on.push([K.X(d), K.Y(v)]); } if (on.length > 1) L.push(on); for (const p of L) pen.line(g, p, c, w, o.dash); };
  const split = (m, q) => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 6), hh = h - y0 - (small ? 8 : 22), W = x1 - x0, gap = small ? 6 : 14, pw = W * q - gap / 2; return [{x: x0, y: y0, w: pw, h: hh}, {x: x0 + pw + gap, y: y0, w: W - pw - gap, h: hh}]; };

  /* ══ 1. 뒤집은 거리 ══ */
  const U0 = s => M.mid(s.L), WD = s => U0(s) * s.e, NR = s => M.near(s.L, s.e), open = s => s.e > .999, FR = s => (open(s) ? 20 : min(20, M.far(s.L, s.e)));
  const laps = new Map(), lapOf = (L, e, rm) => { const k = `${L.toFixed(3)}|${e.toFixed(3)}|${rm || 0}`; if (!laps.has(k)) { if (laps.size > 160) laps.clear(); laps.set(k, M.lap(L, e, rm || 6)); } return laps.get(k); };
  /* 한 바퀴의 f(0..1) 만큼 지났을 때의 각. 가장 가까운 자리에서 떠난다 */
  const ang = (L, e, f, rm) => { const T = lapOf(L, e, rm); f = ((f % 1) + 1) % 1; if (e > .999) return T.at(f * T.T); const a = T.at((f + .5) % 1 * T.T); return a < 0 ? a + TAU : a; };
  const extent = L => L.reduce((z, [l, e]) => { const f = e < .999 ? min(M.far(l, e), 5) : 4.4, b = e < .999 ? min(l * l / sqrt(1 - e * e), 3) : 2.6; return {l: max(z.l, f), r: max(z.r, M.near(l, e), l * l * .5), b: max(z.b, b)}; }, {l: .2, r: .2, b: .2});
  /* 이 단계에 나오는 궤도들 */
  const cast = m => { const {s, b, ui} = m, L = [[s.L, s.e]]; if (ui.go || ui.gh) L.push([b.L, b.e]); if (ui.goal) L.push([.8, .6]); return L; };
  const want = m => { const L = cast(m), z = extent(L); if (m.ui.goal) z.b = max(z.b, 1.78); z.u = m.ui.r ? 2.75 : max(...L.map(([l, e]) => M.mid(l) * (1 + e))) * 1.12; return z; };
  /* 지금 그릴 값: 처음 값 → 이 단계의 값. 막대를 만지면 그 값을 따른다 */
  const live = m => {
    const {s, b, ui, mem, t} = m, k = !ui.go || mem.own || still ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [7.4, 1], [8.6, 0]]), v = {L: mix(ui.go ? b.L : s.L, s.L, k), e: mix(ui.go ? b.e : s.e, s.e, k), k};
    if (mem.from && t < .7 && !still) { const q = ease(t / .7); v.L = mix(mem.from.L, v.L, q); v.e = mix(mem.from.e, v.e, q); }
    mem.last = {L: v.L, e: v.e}; return v;
  };
  const path = (g, G, L, e, c, w, dash) => { const lim = e < .999 ? PI : lapOf(L, e, 14).th1, p = []; for (let i = 0; i <= 160; i++) { const a = -lim + 2 * lim * i / 160; p.push(G.at(a, 1 / M.u(L, e, a))); } if (!dash) pen.line(g, p, 'rgba(255,255,255,.85)', w + 3); pen.line(g, p, c, w, dash); };

  const flip = {
    k: '뒤집기', nick: '뒤집은 거리',
    s: {L: 1, e: .6}, b: {L: 1, e: .6}, act: 'L', cols: '1.1fr 1fr 1fr 1fr',
    n: {
      L: {i: 1, at: [0, 0], n: '각운동량', u: '× 지구', min: .7, max: 1.3, step: .05, d: 2, x0: .7, fmt: x => trim(x, 2), c: LC},
      e: {i: 1, at: [0, 1], n: '이심률', u: '', min: 0, max: 1.2, step: .1, d: 1, fmt: x => trim(x, 1), c: EC, t: ECT, tag: () => ''},
      m: {at: [1, 0], n: '1/r의 가운데 값', u: '1/AU', d: 2, fmt: x => trim(x, 2), c: MID, f: U0, lo: () => 0, hi: () => 2.2, e: s => `1 ÷ ${tint(LC, trim(s.L, 2))}²`},
      w: {at: [2, 1], n: '출렁이는 폭', u: '1/AU', d: 2, fmt: x => trim(x, 2), c: EC, t: ECT, f: WD, lo: () => 0, hi: () => 2.2, tag: () => '', e: s => `${tint(MID, trim(U0(s), 2))} × ${tint(ECT, trim(s.e, 1))}`},
      a: {at: [3, 0], n: '가장 가까운 거리', u: 'AU', d: 3, fmt: x => trim(x, 3), c: NEAR, f: NR, lo: () => 0, hi: () => 1.8, e: s => `1 ÷ (${tint(MID, trim(U0(s), 2))} + ${tint(ECT, trim(WD(s), 2))})`},
      z: {at: [3, 1], n: '가장 먼 거리', c: FAR, un: s => (open(s) ? '' : 'AU'), d: 2, f: FR, lo: () => 0, hi: () => 8, fmt: (x, s) => (open(s) ? '끝없이' : trim(M.far(s.L, s.e), 2)), tag: (s, b) => (open(s) || open(b) ? '' : Flow.times(M.far(s.L, s.e) / M.far(b.L, b.e))), e: s => (open(s) ? '골이 0에 닿았어요' : `1 ÷ (${tint(MID, trim(U0(s), 2))} − ${tint(ECT, trim(WD(s), 2))})`)},
    },
    l: [['L', 'm', '클수록 낮아져요'], ['m', 'w'], ['e', 'w', '가운데 값의 몇 배'], ['m', 'a'], ['w', 'a'], ['m', 'z'], ['w', 'z', '더하고 빼서 뒤집기']],
    enter(m) { const q = m.mem; q.f = q.f || .02; q.own = 0; q.from = q.last; },
    touch(m) { m.mem.own = 1; m.mem.from = null; },
    tick(m, e) {
      const {mem} = m, z = want(m); if (!mem.z) mem.z = z; else if (!m.hold) for (const q in z) mem.z[q] = mix(mem.z[q], z[q], still ? 1 : min(1, e * 5));
      if (still) { mem.f = .2; return; }
      mem.f += e / (m.ui.flat ? 5.5 : 6.4);
    },
    steps: [
      {
        k: '예상', h: '태양까지의 거리를 막대로<br>세우면 어떤 모양일까요?', p: '소행성이 태양 둘레를 길쭉하게 돌아요. 각이 15° 커질 때마다 태양까지의 거리를 재서 막대로 나란히 세울 거예요. 봉우리와 골짜기의 모양은 어떨까요?',
        s: {L: 1, e: .6}, show: [], fix: 1, ui: {r: 1, spoke: 1}, ask: ['봉우리가 더 뾰족하다', '골짜기가 더 뾰족하다', '둘이 똑같이 생겼다'],
        a: {h: '봉우리는 뾰족하고<br>골짜기는 펑퍼짐해요', show: [], ui: {r: 1, spoke: 1, rods: 1}, p: ['맞아요. 멀리 나갈 때는 몇 개의 각에서만 거리가 훌쩍 늘어나요. 그대로는 다루기 까다로운 곡선이지요.', '반대예요. 멀리 나갈 때는 몇 개의 각에서만 거리가 훌쩍 늘어나서 봉우리가 뾰족해요.', '돌아오는 길이 대칭이라 좌우는 같아요. 그런데 위아래로는 달라서 봉우리만 뾰족해요.']},
        go: '뒤집어 볼까요?',
      },
      {
        k: '뒤집기', h: '거리를 뒤집은 1/r은<br>딱 코사인 곡선이에요', p: '막대마다 길이 r을 1/r로 바꿔요. 1 AU보다 긴 막대는 짧아지고 짧은 막대는 길어져요. 그러면 봉우리와 골짜기가 똑같이 생긴 물결이 나와요.',
        s: {L: 1, e: .6}, show: [], fix: 1, ui: {r: 1, turn: 1},
      },
      {
        k: '단진동', h: '한 바퀴에 꼭 한 번<br>출렁여서 길이 닫혀요', p: '각을 시간처럼 보면 1/r은 용수철에 매단 추와 같아요. 가운데 값에서 벗어난 만큼 되돌려져요. 360°마다 처음 값으로 돌아오니 궤도도 제자리로 이어져요.',
        s: {L: 1, e: .6}, show: ['m'], lit: ['m'], fix: 1, ui: {flat: 1, bob: 1},
      },
      {
        k: '가운데', h: '각운동량이 크면<br>가운데 값이 낮아져요', p: '옆으로 세게 돌수록 더 멀리서 돌아요. 각운동량이 1.25배면 가운데 값은 1.25²으로 나눈 0.64가 되고, 궤도는 모든 방향으로 1.56배 커져요.',
        s: {L: 1.25, e: .6}, b: {L: 1, e: .6}, show: ['m'], lit: ['L', 'm'], fix: ['e'], ui: {go: 1, gh: 1, lev: 1},
      },
      {
        k: '폭', h: ({s}) => (s.e < .05 ? '출렁이지 않으면<br>원이에요' : open(s) ? '골이 0에 닿으면<br>끝없이 멀어져요' : '많이 출렁일수록<br>길쭉한 타원이에요'), p: '출렁이는 폭이 가운데 값의 몇 배인지가 <b>이심률</b>이에요. 각운동량은 그대로라 90° 자리의 거리는 변하지 않아요. 모든 곡선이 그 점을 지나요.',
        s: {L: 1, e: .6}, b: {L: 1, e: 0}, act: 'e', show: ['m', 'w'], lit: ['e', 'm', 'w'], fix: ['L'], ui: {go: 1, fam: 1},
      },
      {
        k: '합치기', h: '더해서 뒤집으면 가까운 끝,<br>빼서 뒤집으면 먼 끝이에요', p: '가운데 값 1에 폭 0.6을 더하면 1.6, 뒤집으면 0.625 AU예요. 빼면 0.4, 뒤집으면 2.5 AU예요. 물결의 높이 두 개가 궤도의 두 끝을 정해요.',
        s: {L: 1, e: .6}, b: {L: 1, e: .6}, fix: 1, ui: {sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (open(s) ? '골이 0에 닿아서<br>돌아오지 않아요' : s.e < .05 ? `${trim(NR(s), 2)} AU 떨어진<br>원을 돌아요` : `${trim(NR(s), 2)} AU와 ${trim(M.far(s.L, s.e), 2)} AU<br>사이를 오가요`), p: '곡선의 손잡이 둘을 위아래로 끌어 보세요. 파란 손잡이는 가운데 값, 주황 손잡이는 출렁이는 폭이에요. <b>1/r = (GMm²/L²)(1 + e cos θ)</b>',
        s: {L: 1.1, e: .5}, b: {L: 1, e: .6}, ui: {c: 1, gh: 1, ends: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0.4 AU와 1.6 AU 사이를<br>오가게 만들어 보세요', p: '점선으로 그린 두 원에 닿아야 해요. 두 거리를 뒤집은 값의 가운데와 폭을 생각하며 곡선을 맞춰 보세요.',
            s: {L: 1, e: .3}, b: {L: 1, e: .3}, show: [], ui: {c: 1, goal: 1}, btn: '확인하기', after: {c: 0, ends: 1},
            ok: ({s}) => abs(s.L - .8) < .01 && abs(s.e - .6) < .01, yes: '맞았어요. 각운동량 0.8배,<br>이심률 0.6이에요', yp: '1 ÷ 0.4 = 2.5, 1 ÷ 1.6 = 0.625예요. 가운데 값은 1.5625라서 1 ÷ 0.8², 폭 0.9375는 가운데 값의 0.6배예요.',
            no: ({s}) => `지금은 ${trim(NR(s), 2)} AU${open(s) ? '까지 왔다가 돌아오지 않아요' : `와 ${trim(M.far(s.L, s.e), 2)} AU 사이예요`}. 뒤집은 값 2.5와 0.625의 한가운데를 먼저 맞춰 보세요.`,
          },
          {
            h: '90° 돌아간 자리에서는<br>태양까지 몇 AU일까요?', p: '가장 가까울 때 1 AU, 가장 멀 때 3 AU인 혜성이에요. 각은 가장 가까운 자리부터 재요.',
            s: {L: sqrt(1.5), e: .5}, b: {L: sqrt(1.5), e: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {side: 1}, after: {side: 2}, ask: ['1.5 AU', '약 1.7 AU', '2 AU'], ok: 0,
            yes: '맞았어요. 1.5 AU예요', yp: '90°에서는 cos θ = 0이라 1/r이 가운데 값이에요. 1과 1/3의 가운데는 2/3이고, 뒤집으면 1.5 AU예요.',
            why: ['', '√(1 × 3), 타원의 짧은반지름이에요. 짧은반지름은 태양이 아니라 타원의 가운데에서 잰 길이예요.', '두 거리를 그대로 평균한 값, 긴반지름이에요. 코사인 곡선은 r이 아니라 1/r이에요.'],
          },
          {
            h: '1/r 곡선의 골이 딱 0에<br>닿았어요. 이 혜성은 어떻게 될까요?', p: '태양 곁을 지나는 혜성을 며칠 동안 재서 곡선을 이어 보니 180°에서 0에 닿아요.',
            s: {L: 1, e: 1}, b: {L: 1, e: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {zero: 1}, after: {zero: 2}, ask: ['태양에 부딪친다', '180°에서 멈췄다가 돌아온다', '떠나서 돌아오지 않는다'], ok: 2,
            yes: '맞았어요. 돌아오지 않아요', yp: '1/r = 0이면 r이 끝없이 크다는 뜻이에요. 이심률이 딱 1인 포물선이에요. 폭이 더 크면 180°가 되기도 전에 0에 닿는 쌍곡선이 돼요.',
            why: ['1/r이 0이면 거리 r은 얼마일까요? 태양에 부딪치려면 1/r이 끝없이 커져야 해요.', '멈췄다가 돌아오려면 가장 먼 거리가 정해져 있어야 해요. 1/r = 0이면 r은 얼마일까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const K = chart1(null, m), {s} = m; return [{id: 'e', x: K.X(360), y: K.Y(U0(s) * (1 + s.e)), r: 30}, {id: 'L', x: K.X(m.small ? 500 : 520), y: K.Y(U0(s)), r: 30}]; },
    pull(m, id, x, y) {
      const K = chart1(null, m), v = (K.b - y) / (K.b - K.t) * K.top, {s} = m; m.mem.own = 1; m.mem.from = null;
      if (id === 'L') m.set({L: clamp(round(1 / sqrt(max(.3, v)) / .05) * .05, .7, 1.3)}, 'L'); else m.set({e: clamp(round((v / U0(s) - 1) * 10) / 10, 0, 1.2)}, 'e');
    },
    draw(g, w, h, m) { paper(g, w, h); (m.ui.side ? side90 : scene1)(g, w, h, m); },
  };
  const size1 = m => { const {ui, small} = m; return split(m, ui.c ? (small ? .4 : .42) : small ? .44 : .46); };
  /* 그래프의 자리만 필요할 때는 g 없이 부른다 */
  const chart1 = (g, m, o = {}) => {
    const {ui, mem, small} = m, Q = size1(m)[1], top = (mem.z || want(m)).u, deg = ui.r || ui.zero ? 360 : ui.flat ? 720 : 540, side = ui.bob ? (small ? 44 : 84) : 0;
    if (!g) { const l = Q.x + (small ? 28 : 48), r = Q.x + Q.w - side - (small ? 12 : 24), t = Q.y + (small ? 28 : 50), b = Q.y + Q.h - (small ? 24 : 46); return {X: d => l + (r - l) * d / deg, Y: v => b - (b - t) * v / top, t, b, top}; }
    return {...plot(g, m, Q, {top, deg, side, name: '1/r (1/AU)', dd: small && deg === 720 ? 360 : 180, ...o}), deg, top};
  };
  const scene1 = (g, w, h, m) => {
    const {ui, s, b, mem, small, fs, t} = m, [P, Q] = size1(m), z = mem.z || want(m), G = polar(g, m, P, z), v = live(m), px = small ? 13 : 15, lw = small ? 2.6 : 4, pr = small ? 5.4 : 9.5, sr = small ? 8 : 14;
    const f = mem.f || 0, th = ui.flat ? (f % 2) * TAU : ang(v.L, v.e, f, z.l * 1.5), R = 1 / M.u(v.L, v.e, th), at = G.at(th, R);
    g.save(); clip(g, P, small);
    if (ui.goal) for (const [r, c] of [[.4, NEAR], [1.6, FAR]]) ring(g, G.cx, G.cy, r * G.k, c, small ? 1.8 : 2.6, [6, 5]);
    if (ui.gh && (abs(b.L - v.L) > .005 || abs(b.e - v.e) > .005)) path(g, G, b.L, b.e, 'rgba(110,122,135,.8)', small ? 1.6 : 2.4, [6, 5]);
    if (ui.fam) for (const e of [0, .2, .4]) if (e < v.e - .02) path(g, G, v.L, e, 'rgba(200,120,60,.4)', small ? 1.3 : 1.8, [2, 0]);
    const hide = ui.zero === 1; if (!hide) path(g, G, v.L, v.e, ui.r ? DIST : MID, lw); else { const p = []; for (let i = 0; i <= 60; i++) { const a = (-100 + 200 * i / 60) * RAD; p.push(G.at(a, 1 / M.u(1, 1, a))); } pen.line(g, p, MID, lw); }
    if (ui.spoke || ui.turn) for (let i = 0; i < 24; i++) { const a = i * 15 * RAD; if (ui.spoke && !ui.rods && !still && a > th) break; const q = G.at(a, 1 / M.u(v.L, v.e, a)); pen.line(g, [[G.cx, G.cy], q], 'rgba(85,99,181,.38)', small ? 1.2 : 1.8); }
    /* 혜성은 잰 곳까지만 오간다 */
    const tz = hide ? (still ? .6 : 1.72 * sin(t * .9)) : th, pz = hide ? G.at(tz, 1 / M.u(1, 1, tz)) : at;
    pen.line(g, [[G.cx, G.cy], pz], ui.r ? DIST : NEAR + 'aa', small ? 2 : 3); sun(g, G.cx, G.cy, sr);
    if (ui.fam) for (const q of [PI / 2, -PI / 2]) pen.dot(g, ...G.at(q, v.L * v.L), small ? 3.4 : 5.5, LC);
    if (ui.sum || ui.ends) rulers(g, m, G, v, th);
    planet(g, ...pz, pr, G.cx, G.cy); g.restore();
    if (!ui.goal) ruler(g, m, G);
    if (ui.goal && !ui.ends) { pen.chip(g, '0.4', G.cx, G.cy - .4 * G.k, px, {c: NEAR}); pen.chip(g, '1.6 AU', G.cx, max(P.y + 12, G.cy - 1.6 * G.k), px, {c: FAR}); }

    /* ── 그래프 ── */
    if (ui.spoke) { rods(g, m, G, v, th); return; }
    if (ui.turn) { flipRods(g, m, v, th); return; }
    const K = chart1(g, m), deg = K.deg, U = a => M.u(v.L, v.e, a), u0 = M.mid(v.L);
    if (ui.gh && (abs(b.L - v.L) > .005 || abs(b.e - v.e) > .005)) { curve(g, K, a => M.u(b.L, b.e, a), 'rgba(110,122,135,.8)', small ? 1.6 : 2.4, {deg, dash: [6, 5]}); if (ui.lev) pen.line(g, [[K.l, K.Y(M.mid(b.L))], [K.r, K.Y(M.mid(b.L))]], 'rgba(110,122,135,.6)', 1.4, [3, 4]); }
    if (ui.fam) for (const e of [0, .2, .4]) if (e < v.e - .02) curve(g, K, a => M.u(v.L, e, a), 'rgba(200,120,60,.45)', small ? 1.3 : 1.8, {deg});
    pen.line(g, [[K.l, K.Y(u0)], [K.r, K.Y(u0)]], LC, small ? 1.6 : 2.4, [7, 5]);
    if (hide) { curve(g, K, a => M.u(1, 1, a), MID, lw, {deg: 100}); curve(g, K, a => M.u(1, 1, a), MID, lw, {a: 260, z: 360}); curve(g, K, a => M.u(1, 1, a), MID + '99', small ? 1.8 : 2.6, {a: 100, z: 260, dash: [5, 5]}); }
    else curve(g, K, U, ui.bob ? MID + '55' : MID, lw, {deg});
    if (ui.bob) curve(g, K, U, MID, lw, {z: max(1, th / RAD)});
    const td = hide ? ((tz / RAD) + 360) % 360 : ui.flat ? th / RAD : ((th / RAD) + 360) % 360, X = K.X(td), Y = K.Y(max(0, hide ? M.u(1, 1, tz) : U(th)));
    pen.line(g, [[X, K.b], [X, Y]], NEAR + 'aa', small ? 2 : 3);
    if (ui.bob) spring(g, m, K, Q, u0, Y, X);
    if (ui.lev) { const q = K.X(small ? 500 : 505); if (abs(K.Y(1) - K.Y(u0)) > 8) force(g, q, K.Y(M.mid(b.L)), q, K.Y(u0), LC, small ? 4 : 6.5); pen.chip(g, `가운데 ${trim(u0, 2)}`, K.X(180), K.Y(u0) - (small ? 14 : 22), px, {c: LC, W: w}); }
    if (ui.fam) { const q = K.X(360); if (v.e > .06) { pen.line(g, [[q, K.Y(u0)], [q, K.Y(u0 * (1 + v.e))]], ECT, small ? 2.4 : 4); pen.chip(g, `폭 ${trim(u0 * v.e, 2)}`, q, K.Y(u0 * (1 + v.e)) - (small ? 15 : 22), px, {c: ECT, W: w}); } for (const d of [90, 270, 450]) pen.dot(g, K.X(d), K.Y(u0), small ? 3.4 : 5.5, LC); }
    if (ui.sum) {
      const hot = cos(th), top = K.Y(u0 * 1.6), low = K.Y(u0 * .4), q = K.X(360), r = K.X(180);
      pen.line(g, [[q, K.Y(u0)], [q, top]], ECT, small ? 2.4 : 4); pen.line(g, [[r, K.Y(u0)], [r, low]], ECT, small ? 2.4 : 4);
      pen.chip(g, small ? '1 + 0.6 = 1.6' : '1 + 0.6 = 1.6', q, top - (small ? 13 : 20), small ? 13 : 16, {c: NEAR, W: w, bg: hot > .8 ? '#fbe6f8' : '#fff'}); pen.chip(g, '1 − 0.6 = 0.4', r, low + (small ? 15 : 24), small ? 13 : 16, {c: FAR, W: w, bg: hot < -.8 ? '#f7ead2' : '#fff'});
    }
    pen.dot(g, X, Y, small ? 5.4 : 9, '#fff'); pen.dot(g, X, Y, small ? 4 : 7, NEAR);
    if (ui.zero === 2) { pen.arrow(g, K.X(180), K.Y(1.3), K.X(180), K.Y(.06), FAR, small ? 2.4 : 4); pen.chip(g, '1/r = 0', K.X(180), K.Y(1.4), fs, {c: FAR, W: w}); }
    if (ui.c) { const [a, c] = flip.knobs(m); pen.knob(g, c.x, c.y, LC, 'y', m.hot === 'L' || m.hold === 'L', small ? 10 : 13); pen.knob(g, a.x, a.y, EC, 'y', m.hot === 'e' || m.hold === 'e', small ? 10 : 13); }
  };
  /* 두 끝까지의 거리 */
  const rulers = (g, m, G, v, th) => {
    const {small, w, ui} = m, a = M.near(v.L, v.e), z = v.e < .999 ? M.far(v.L, v.e) : 99, px = small ? 13 : 16, y = G.cy, hot = cos(th), nx = G.cx + a * G.k, fx = max(G.P.x + 2, G.cx - z * G.k);
    pen.line(g, [[G.cx, y], [nx, y]], NEAR, small ? 2.4 : 4); pen.line(g, [[G.cx, y], [fx, y]], FAR, small ? 2.4 : 4); pen.dot(g, nx, y, small ? 3 : 5, NEAR); if (z < 90) pen.dot(g, fx, y, small ? 3 : 5, FAR);
    pen.chip(g, `${trim(a, small || !ui.sum ? 2 : 3)}${small ? '' : ' AU'}`, clamp(nx - (small ? 4 : 0), G.P.x + 20, G.P.x + G.P.w - (small ? 20 : 42)), y + (small ? 22 : 34), px, {c: NEAR, W: w, bg: ui.sum && hot > .8 ? '#fbe6f8' : '#fff'}); if (z < 90) pen.chip(g, `${trim(z, 2)} AU`, max(G.P.x + (small ? 34 : 50), G.cx - z * G.k * .55), y - (small ? 15 : 24), px, {c: FAR, W: w, bg: ui.sum && hot < -.8 ? '#f7ead2' : '#fff'});
  };
  /* 태양에서 뻗은 줄이 일어나 그래프의 막대가 된다 */
  const rods = (g, m, G, v, th) => {
    const {ui, small, t, w} = m, K = chart1(g, m, {name: '거리 r (AU)', c: DIST, dd: 90}), T = 9, u = still ? 6 : t % T, back = still ? 1 : 1 - ease((u - 8.2) / .8);
    if (!ui.rods) { pen.text(g, '?', (K.l + K.r) / 2, (K.t + K.b) / 2, small ? 44 : 84, {c: '#b9c0d6', w: 600, halo: 0}); return; }
    const all = ease((u - 3.9) / .7) * back; if (all > 0) { g.save(); g.globalAlpha = all; curve(g, K, a => 1 / M.u(v.L, v.e, a), DIST, small ? 2.6 : 4, {deg: 360}); g.restore(); }
    for (let i = 0; i <= 24; i++) {
      const a = i * 15 * RAD, r = 1 / M.u(v.L, v.e, a), q = ease((u - .8 - i * .07) / 1.2) * back, x = mix(G.cx, K.X(i * 15), q), y = mix(G.cy, K.b, q), l = r * mix(G.k, (K.b - K.t) / K.top, q), d = mix(a, a > 1.5 * PI ? 2.5 * PI : PI / 2, q);
      if (q > .001) pen.line(g, [[x, y], [x + cos(d) * l, y - sin(d) * l]], i % 6 ? 'rgba(85,99,181,.75)' : DIST, small ? 2.4 : 4.4);
    }
    if (all > .6 && !small) { pen.text(g, '뾰족', K.X(180), K.Y(2.5) - 14, 15, {c: DIST, w: 600}); }
  };
  /* 막대의 길이를 r 에서 1/r 로 */
  const flipRods = (g, m, v, th) => {
    const {small, t, w} = m, k = still ? 1 : key(t, [[0, 0], [1.1, 0], [3.3, 1], [7.6, 1], [8.8, 0]]), K = chart1(g, m, {name: k < .5 ? '거리 r (AU)' : '1/r (1/AU)', c: k < .5 ? DIST : MID, dd: 90}), c = k < .5 ? DIST : MID, H = r => mix(r, 1 / r, k), f = a => H(1 / M.u(v.L, v.e, a));
    pen.line(g, [[K.l, K.Y(1)], [K.r, K.Y(1)]], LC, small ? 1.6 : 2.2, [7, 5]);
    for (let i = 0; i <= 24; i++) { const a = i * 15 * RAD; pen.line(g, [[K.X(i * 15), K.b], [K.X(i * 15), K.Y(f(a))]], c + 'b0', small ? 2.4 : 4.4); }
    curve(g, K, f, c, small ? 2.6 : 4, {deg: 360}); const d = th / RAD; pen.dot(g, K.X(d), K.Y(f(th)), small ? 5.4 : 9, '#fff'); pen.dot(g, K.X(d), K.Y(f(th)), small ? 4 : 7, NEAR);
    if (k > .97) pen.chip(g, '1 + 0.6 cos θ', K.X(180), K.Y(1.95), small ? 14 : 18, {c: MID, W: w});
  };
  /* 곡선 옆에서 함께 출렁이는 추 */
  const spring = (g, m, K, Q, u0, Y, X) => {
    const {small, w} = m, x = Q.x + Q.w - (small ? 26 : 50), y1 = Q.y + (small ? 24 : 40), r = small ? 7 : 13, bh = small ? 16 : 30, y2 = Y - bh / 2, n = 7, D = (y2 - y1 - r) / (n * 2);
    pen.box(g, x - r * 1.9, y1 - (small ? 5 : 9), r * 3.8, small ? 5 : 9, 2, '#8a7f70'); pen.line(g, [[x, y1], [x, y1 + r / 2]], '#6f7f90', small ? 1.6 : 2.6);
    for (let i = 0; i < n * 2; i++) pen.line(g, [[x + (i % 2 ? r : -r) * (i ? 1 : 0), y1 + r / 2 + D * i], [x + (i % 2 ? -r : r) * (i < n * 2 - 1 ? 1 : 0), y1 + r / 2 + D * (i + 1)]], i % 2 ? '#93a2b4' : '#5f6e80', small ? 1.6 : 2.8);
    pen.line(g, [[X, Y], [x - r, Y]], 'rgba(160,58,148,.4)', small ? 1.2 : 1.8, [4, 4]); pen.box(g, x - bh * .62, y2, bh * 1.24, bh, small ? 3 : 5, '#c79a3c'); pen.box(g, x - bh * .62, y2 + bh * .72, bh * 1.24, bh * .14, 0, 'rgba(110,75,20,.35)');
    const d = K.Y(u0) - Y; if (abs(d) > (small ? 8 : 12)) force(g, X, Y, X, Y + d * .82, C.red, small ? 3.4 : 5.5);
    if (!small) pen.text(g, '가운데로 되돌려요', K.X(180), K.Y(1.67), 15, {c: C.red, w: 600}); const P = size1(m)[0]; pen.text(g, small ? '각을 고르게 그림' : '각이 고르게 커지도록 그렸어요', P.x + (small ? 7 : 14), P.y + (small ? 12 : 20), small ? 13 : 14, {al: 'left', c: C.soft});
  };
  /* 두 끝이 1, 3 AU 인 혜성의 90° */
  const side90 = (g, w, h, m) => {
    const {ui, small, mem, fs} = m, done = ui.side === 2, [P, Q] = split(m, done ? .52 : .999), L = sqrt(1.5), e = .5, G = polar(g, m, done ? P : {...P, w: P.w + (small ? 3 : 7)}, {l: 3, r: 1.2, b: 1.85}), th = ang(L, e, mem.f || 0), lw = small ? 2.6 : 4, px = small ? 13.5 : 16;
    g.save(); clip(g, G.P, small); path(g, G, L, e, MID, lw); const a = G.at(0, 1), z = G.at(PI, 3), q = G.at(PI / 2, 1.5);
    pen.line(g, [[G.cx, G.cy], a], NEAR, lw); pen.line(g, [[G.cx, G.cy], z], FAR, lw); pen.line(g, [[G.cx, G.cy], q], LC, lw, done ? null : [7, 5]); pen.dot(g, ...q, small ? 4 : 6.5, LC);
    g.beginPath(); const n = small ? 9 : 16; g.moveTo(G.cx + n, G.cy); g.lineTo(G.cx + n, G.cy - n); g.lineTo(G.cx, G.cy - n); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.stroke();
    sun(g, G.cx, G.cy, small ? 8 : 14); planet(g, ...G.at(th, 1 / M.u(L, e, th)), small ? 5.4 : 9.5, G.cx, G.cy, '#5b8fb8'); g.restore();
    pen.chip(g, '1 AU', (G.cx + a[0]) / 2 + (small ? 4 : 6), G.cy + (small ? 18 : 28), px, {c: NEAR, W: w}); pen.chip(g, '3 AU', (G.cx + z[0]) / 2, G.cy + (small ? 18 : 28), px, {c: FAR, W: w}); pen.chip(g, done ? '1.5 AU' : '? AU', q[0] + (small ? 9 : 14), (G.cy + q[1]) / 2, px + (small ? 0 : 2), {al: 'left', c: LC, W: w});
    if (!done) return;
    const K = plot(g, m, Q, {top: 1.15, deg: 360, name: '1/r (1/AU)', dd: small ? 180 : 90}); pen.line(g, [[K.l, K.Y(2 / 3)], [K.r, K.Y(2 / 3)]], LC, small ? 1.6 : 2.4, [7, 5]); curve(g, K, t => M.u(L, e, t), MID, lw, {deg: 360});
    for (const [d, c, t] of [[0, NEAR, '1'], [90, LC, '2/3'], [180, FAR, '1/3']]) { const y = K.Y(M.u(L, e, d * RAD)); pen.line(g, [[K.X(d), K.b], [K.X(d), y]], c, lw); pen.dot(g, K.X(d), y, small ? 4 : 6.5, c); if (d === 180) pen.chip(g, t, K.X(d), y - (small ? 22 : 32), px, {c, W: w}); else pen.chip(g, t, K.X(d) + (small ? 7 : 12), y - (small ? 12 : 18), px, {al: 'left', c, W: w}); }
    const Y = K.Y(M.u(L, e, th)); pen.dot(g, K.X(th / RAD), Y, small ? 4 : 7, '#5b8fb8');
  };
  /* ══ 2. 닫히지 않는 길 ══ */
  const B = s => s.p / 100, sg = (v, d = 0) => (abs(v) < .5 * 10 ** -d ? '0' : (v > 0 ? '+' : '−') + trim(abs(v), d)), SW = s => M.swing(B(s)), TN = s => M.turn(B(s)), LAPT = 1.7;
  const book = {}, tab2 = (b, e) => { const k = b.toFixed(4) + '|' + e.toFixed(3); return book[k] || (book[k] = M.lap2(b, e)); };
  /* 가장 가까운 자리를 n 번 지난 만큼 갔을 때의 각(라디안) */
  const goneTo = (b, e, n) => { const q = tab2(b, e), j = floor(n); return j * q.th1 + q.at((n - j) * q.T); };
  const track = (G, b, e, a, z) => { const L = [], n = max(2, round((z - a) / .06)); for (let i = 0; i <= n; i++) { const q = a + (z - a) * i / n; L.push(G.at(q, 1 / M.u2(b, e, q))); } return L; };
  const box2 = (b, e) => { const f = min(M.far2(b, e), 4.2) * 1.02; return {l: f, r: f, b: f}; };
  /* 꽃무늬: 지나온 길과 행성 */
  const rose = (g, m, G, b, e, th, c, o = {}) => {
    const {small} = m, one = tab2(b, e).th1, a = max(0, th - one * (o.keep || 11)), lw = small ? 2.2 : 3.4;
    if (th - one > a) pen.line(g, track(G, b, e, a, th - one * .98), c + (o.dim || '77'), small ? 1.4 : 2.2);
    if (th > .02) { const L = track(G, b, e, max(a, th - one), th); pen.line(g, L, 'rgba(255,255,255,.85)', lw + 3); pen.line(g, L, c, lw); }
    const q = G.at(th, 1 / M.u2(b, e, th)); if (o.body !== 0) planet(g, ...q, small ? 5.4 : 9, G.cx, G.cy); return q;
  };
  const ell = (g, G, b, e, c, w, dash) => pen.line(g, track(G, 0, e, 0, TAU), c, w, dash);
  /* 가장 가까운 자리의 방향 */
  const spoke = (g, G, a, r, c, w, dash) => pen.line(g, [[G.cx, G.cy], G.at(a, r)], c, w, dash);
  const wedge = (g, G, a, z, r, c) => { const L = [[G.cx, G.cy]]; for (let i = 0; i <= 24; i++) L.push(G.at(a + (z - a) * i / 24, r)); pen.area(g, L, c); };
  const arcTo = (g, G, a, z, r, c, w) => { const L = []; for (let i = 0; i <= 40; i++) L.push(G.at(a + (z - a) * i / 40, r)); pen.line(g, L, c, w); const p = L[38], q = L[40], d = atan2(q[1] - p[1], q[0] - p[0]), k = w * 2.2; pen.area(g, [[q[0] + cos(d) * k, q[1] + sin(d) * k], [q[0] + cos(d + 2.3) * k, q[1] + sin(d + 2.3) * k], [q[0] + cos(d - 2.3) * k, q[1] + sin(d - 2.3) * k]], c); };
  const ROSE = NEAR;
  const flower = {
    k: '꽃무늬', nick: '닫히지 않는 길',
    s: {p: 19, e: .5}, b: {p: 0, e: .5}, act: 'p', cols: '1.15fr 1fr 1.1fr 1fr',
    n: {
      p: {i: 1, at: [0, 0], n: '섞은 1/r³ 힘', u: '%', min: -44, max: 44, step: 1, x0: -44, fmt: x => sg(round(x)), c: EXTRA, tag: () => ''},
      e: {i: 1, at: [0, 1], n: '이심률', u: '', min: 0, max: .7, step: .1, d: 1, fmt: x => trim(x, 1), c: EC, t: ECT, tag: () => ''},
      K: {at: [1, 0], n: '되돌리는 세기', u: '', d: 2, fmt: x => trim(x, 2), c: MID, f: s => M.stiff(B(s)), lo: () => 0, hi: () => 1.6, tag: () => '', e: s => `1 ${s.p < 0 ? '+' : '−'} ${tint(EXTRA, trim(abs(s.p) / 100, 2))}`},
      S: {at: [2, 0], n: '한 번 출렁이는 각', u: '°', d: 0, fmt: x => trim(x, 1), c: LC, f: SW, lo: () => 0, hi: () => 520, tag: () => '', e: s => `360° ÷ √(${tint(MID, trim(M.stiff(B(s)), 2))})`},
      a: {at: [2, 1], n: '가장 가까운 거리', u: 'AU', d: 2, fmt: x => trim(x, 2), c: FAR, f: s => M.near2(B(s), s.e), lo: () => 0, hi: () => 1.5, tag: () => '', e: s => `${tint(MID, trim(M.stiff(B(s)), 2))} ÷ (1 + ${tint(ECT, trim(s.e, 1))})`},
      D: {at: [3, .5], n: '한 바퀴에 돌아간 각', u: '°', d: 1, fmt: x => sg(x, 1), c: ROSE, f: TN, lo: () => -70, hi: () => 130, tag: () => '', e: s => `${tint(LC, trim(SW(s), 1) + '°')} − 360°`},
    },
    l: [['p', 'K', '당기는 힘이면 약해져요'], ['K', 'S', '약하면 느려요'], ['K', 'a'], ['e', 'a'], ['S', 'D', '360°와의 차이']],
    enter(m) { const q = m.mem; q.n = 0; q.a = 0; q.rest = 0; q.fast = 0; q.key = ''; },
    tick(m, e) {
      const {mem, ui, s} = m, z = box2(ui.pair ? -.21 : ui.ell ? 0 : B(s), s.e); if (ui.ell) { z.b = z.b / (1 + s.e) * 1.35; z.r = z.r * .55; } if (ui.gh || ui.two) z.l = max(z.l, box2(0, s.e).l); if (!mem.z) mem.z = z; else if (!m.hold) for (const q in z) mem.z[q] = mix(mem.z[q], z[q], still ? 1 : min(1, e * 5));
      const k = s.p + '|' + s.e; if (k !== mem.key) { mem.key = k; if (!ui.even && !m.tw) mem.n = 0; }
      if (still) { mem.n = ui.gauge ? 1 : ui.ell ? .3 : 3.35; mem.a = ui.even ? 13.4 : 3.6; return; }
      mem.a += e * (ui.why ? 2.9 : 2.1); if (mem.a > TAU * (ui.why ? 10 : 3)) mem.a -= TAU * (ui.why ? 10 : 3);
      if (ui.gauge) { if (mem.rest > 0) mem.rest -= e; else { const j = floor(mem.n + 1e-6); mem.n += e / 4; if (floor(mem.n) > j) { mem.n = floor(mem.n); mem.rest = 1.7; if (mem.n >= 9) { mem.n = 0; mem.rest = .8; } } } return; }
      mem.n += e / (ui.ell ? 5 : LAPT);
    },
    steps: [
      {
        k: '예상', h: '힘을 조금 섞으면<br>타원은 어떻게 될까요?', p: '역제곱 힘만 있으면 궤도가 딱 닫힌 타원이에요. 여기에 1/r³ 꼴로 당기는 힘을 조금 섞어요. 거리 1 AU에서 중력의 19%만큼이에요.',
        s: {p: 19, e: .5}, show: [], fix: 1, ui: {ell: 1}, ask: ['더 작은 타원을 돈다', '타원이 통째로 돌아간다', '나선을 그리며 떨어진다'],
        a: {h: '타원이 통째로 돌아가며<br>꽃무늬를 그려요', show: [], ui: {rose: 1, gh: 1}, enter: m => { m.mem.n = 0; }, p: ['안쪽으로 더 끌리는 것은 맞아요. 그런데 한 바퀴를 돌아도 처음 자리로 돌아오지 않아요.', '맞아요. 한 바퀴를 돌아도 처음 자리로 돌아오지 않고 조금씩 어긋나요. 왜 그럴까요?', '이만큼 섞어서는 떨어지지 않아요. 오가는 거리는 정해져 있는데 길이 이어지지 않아요.']},
        go: '왜 어긋날까요?',
      },
      {
        k: '어긋남', h: '출렁임이 360°에<br>맞아떨어지지 않아요', p: '두 행성을 같은 각에 놓고 견줘요. 역제곱 힘에서는 360°마다 가장 가까워지는데, 섞은 힘에서는 400°가 되어야 가까워져요. 그만큼 길이 어긋나요.',
        s: {p: 19, e: .5}, show: ['S'], lit: ['p', 'S'], fix: 1, ui: {two: 1, even: 1},
      },
      {
        k: '까닭', h: '밀어내던 힘을 깎아서<br>되돌리는 세기가 약해져요', p: '원심력도 1/r³ 꼴이라 섞은 힘은 어디서나 원심력의 19%를 지워요. 되돌리는 세기가 1에서 0.81로 약해지니 무른 용수철처럼 느리게 출렁여요.',
        s: {p: 19, e: .3}, show: ['K', 'S'], lit: ['p', 'K', 'S'], fix: 1, ui: {why: 1, even: 1},
      },
      {
        k: '돌아간 각', h: '세기가 0.81이면<br>한 바퀴에 40°씩 돌아요', p: '빠르기는 세기의 제곱근인 0.9배예요. 한 번 출렁이는 데 360° ÷ 0.9 = 400°가 필요해서, 가장 가까운 자리가 40°씩 앞으로 옮겨 가요. 아홉 번이면 제자리예요.',
        s: {p: 19, e: .5}, fix: 1, ui: {gauge: 1},
      },
      {
        k: '거꾸로', h: '밀어내는 힘을 섞으면<br>거꾸로 돌아가요', p: '섞은 힘이 바깥쪽이면 되돌리는 세기가 1.21로 세져요. 1.1배 빠르게 출렁여서 327°면 다시 가까워지니 타원이 뒤로 돌아요. 어느 쪽이든 닫히지 않아요.',
        s: {p: -21, e: .5}, b: {p: 19, e: .5}, fix: 1, ui: {pair: 1},
      },
      {
        k: '수성', h: '수성의 궤도도<br>아주 조금씩 돌아가요', p: '수성의 가장 가까운 자리는 100년에 574″씩 돌아요. 다른 행성이 당기는 몫 531″를 빼도 43″가 남았어요. 아인슈타인의 일반 상대성 이론이 이 43″를 설명했어요. 100 m 앞에서 2 cm 벌어지는 각이에요.',
        s: {p: 0, e: .2}, b: {p: 0, e: .2}, show: [], lit: [], fix: 1, ui: {merc: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.p === 0 ? '역제곱 힘만 있으면<br>딱 닫힌 타원이에요' : s.e < .05 ? '원이면 돌아가도<br>표가 나지 않아요' : `한 바퀴에 ${trim(abs(TN(s)), 1)}°씩<br>${s.p > 0 ? '앞으로' : '뒤로'} 돌아가요`), p: '곡선의 봉우리를 좌우로 끌거나 막대를 움직여 보세요. 섞은 힘은 1 AU에서 중력의 몇 %인지예요. <b>u″ + u = −(m/L²u²)F, u = 1/r</b>',
        s: {p: 30, e: .5}, b: {p: 0, e: .5}, ui: {rose: 1, gh: 1, c: 1, ch: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '네 바퀴 만에 제자리로<br>닫히게 해 보세요', p: '가장 가까운 자리가 점선 넷에 차례로 닿아야 해요. 섞은 힘을 정하고 돌려 보세요.',
            s: {p: 12, e: .6}, b: {p: 12, e: .6}, show: [], fix: ['e'], ui: {rose: 1, four: 1, c: 1, ch: 1}, btn: '돌려 보기', throw: m => { m.mem.n = 0; return 4 * LAPT + .1; }, after: {c: 0},
            ok: ({s}) => abs(TN(s) - 90) < 1.5, yes: '맞았어요. 36%예요', yp: '한 바퀴에 90°씩 돌아가려면 450°마다 가까워져야 해요. 360 ÷ 450 = 0.8이고 0.8² = 0.64예요. 1에서 0.36을 깎으면 돼요.',
            no: ({s}) => `한 바퀴에 ${sg(TN(s), 1)}°씩 돌아가요. 네 바퀴에 360°를 채우려면 ${TN(s) < 90 ? '더' : '덜'} 섞어야 해요.`,
          },
          {
            h: '밀어내는 힘 44%를 섞으면<br>몇 도마다 가까워질까요?', p: '1 AU에서 중력의 44%인 1/r³ 힘이 바깥쪽으로 밀어요. 가장 가까운 자리에서 떠났어요.',
            s: {p: -44, e: .5}, b: {p: -44, e: .5}, show: [], fix: 1, ui: {part: 1}, after: {part: 0, gauge: 1}, then: m => { m.mem.n = 0; m.mem.rest = 0; }, ask: ['300°', '360°', '432°'], ok: 0,
            yes: '맞았어요. 300°예요', yp: '되돌리는 세기가 1 + 0.44 = 1.44예요. √1.44 = 1.2배 빠르게 출렁이니 360° ÷ 1.2 = 300°예요. 한 바퀴에 60°씩 뒤로 돌아요.',
            why: ['', '섞은 힘이 없을 때의 값이에요. 되돌리는 세기가 1이 아니면 달라져요.', '360°에 1.2를 곱한 값이에요. 빠르게 출렁이면 각이 더 많이 필요할까요, 덜 필요할까요?'],
          },
          {
            h: '1/r이 고르게 커지는 나선을<br>만드는 힘은 무엇일까요?', p: '이 입자는 각이 같은 만큼 돌 때마다 1/r이 같은 만큼 커져요. 궤도를 보고 힘을 거꾸로 알아내요.',
            s: {p: 0, e: .5}, b: {p: 0, e: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {spiral: 1}, after: {spiral: 2}, ask: ['1/r²에 비례', '1/r³에 비례', 'r에 비례'], ok: 1,
            yes: '맞았어요. 1/r³에<br>비례하는 힘이에요', yp: 'u = 1/r의 그래프가 곧은 선이라 u″ = 0이에요. F = −(L²/m)u²(u″ + u)에 넣으면 F = −(L²/m)u³이 남아요.',
            why: ['역제곱 힘이면 1/r이 코사인 곡선으로 출렁여야 해요. 이 그래프는 어떤 모양인가요?', '', '용수철처럼 멀수록 세게 당기는 힘이에요. 그러면 가운데로 다가갈 때 힘이 약해져서 나선으로 들어가지 않아요.'],
          },
          {
            h: '이심률을 2배로 하면<br>돌아가는 각은 몇 도일까요?', p: '19%를 섞고 이심률이 0.3일 때 한 바퀴에 40°씩 돌았어요. 힘은 그대로 두고 이심률만 0.6으로 바꿔요.',
            s: {p: 19, e: .6}, b: {p: 19, e: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {ecc: 1}, after: {ecc: 2}, then: m => { m.mem.n = 0; }, ask: ['20°', '40°', '80°'], ok: 1,
            yes: '맞았어요. 그대로 40°예요', yp: '한 번 출렁이는 각 360° ÷ √0.81에는 이심률이 들어 있지 않아요. 용수철의 주기가 흔드는 폭과 상관없는 것과 같아요.',
            why: ['길쭉해지면 더 가까이 다녀오지만, 한 번 출렁이는 각은 되돌리는 세기만으로 정해져요.', '', '폭이 2배가 되어도 용수철의 주기는 그대로였지요. 여기서도 이심률은 출렁이는 폭이에요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const K = seat2(m); return [{id: 'p', x: K.X(SW(m.s)), y: K.Y(M.u2(B(m.s), m.s.e, 0)), r: 36}]; },
    pull(m, id, x) { const K = seat2(m), d = clamp((x - K.l) / (K.r - K.l) * K.deg, 290, 485); m.set({p: clamp(round((1 - (360 / d) ** 2) * 100), -44, 44)}, 'p'); },
    draw(g, w, h, m) { paper(g, w, h); const {ui} = m; if (ui.merc) mercury(g, w, h, m); else if (ui.spiral) spiral(g, w, h, m); else if (ui.pair || ui.ecc) pair(g, w, h, m); else if (ui.why) why2(g, w, h, m); else if (ui.gauge || ui.part || ui.ell) gauge(g, w, h, m); else roseScene(g, w, h, m); },
  };
  const seat2 = m => { const {small, s} = m, [, Q] = split(m, small ? .5 : .5), l = Q.x + (small ? 28 : 48), r = Q.x + Q.w - (small ? 12 : 24), t = Q.y + (small ? 28 : 50), b = Q.y + Q.h - (small ? 24 : 46), deg = 720, top = max(M.u2(B(s), s.e, 0), 1 + s.e) * 1.25; return {l, r, t, b, deg, top, X: d => l + (r - l) * d / deg, Y: v => b - (b - t) * v / top}; };
  /* 꽃무늬와 1/r 곡선 */
  const roseScene = (g, w, h, m) => {
    const {ui, s, mem, small, fs} = m, big = !ui.ch && !ui.two, [P, Q] = big ? [split(m, .999)[0]] : split(m, .5), b = B(s), G = polar(g, m, P, mem.z || box2(b, s.e)), px = small ? 13 : 15, th = ui.even ? mem.a : goneTo(b, s.e, mem.n), one = tab2(b, s.e).th1, near = M.near2(b, s.e);
    g.save(); clip(g, P, small);
    if (ui.gh || ui.two) ell(g, G, 0, s.e, 'rgba(110,122,135,.85)', small ? 1.6 : 2.4, [6, 5]);
    if (ui.four) for (let i = 0; i < 4; i++) spoke(g, G, i * PI / 2, M.far2(b, s.e), 'rgba(35,96,196,.7)', small ? 1.6 : 2.4, [5, 5]);
    if (ui.two) { const j = floor(th / one); for (let i = 0; i <= j; i++) spoke(g, G, i * one, near, ROSE, small ? 2 : 3); pen.line(g, [[G.cx, G.cy], G.at(th, 3)], 'rgba(90,104,120,.45)', small ? 1.4 : 2, [3, 4]); }
    const q = rose(g, m, G, b, s.e, th, ROSE); if (ui.two) planet(g, ...G.at(th, 1 / M.u2(0, s.e, th)), small ? 4.6 : 8, G.cx, G.cy, '#8794a1');
    sun(g, G.cx, G.cy, small ? 7 : 12); g.restore();
    if (ui.two) pen.text(g, small ? '각을 고르게 그림' : '각이 고르게 커지도록 그렸어요', P.x + (small ? 7 : 14), P.y + (small ? 12 : 20), small ? 13 : 14, {al: 'left', c: C.soft});
    if (big) { const n = floor(mem.n), y = P.y + P.h - (small ? 14 : 24); pen.chip(g, `${n}바퀴에 ${n * 40}°`, P.x + (small ? 8 : 18), y, fs, {al: 'left', c: ROSE, W: w}); pen.text(g, small ? '점선은 역제곱 힘만' : '점선은 역제곱 힘만 있을 때', P.x + P.w - (small ? 8 : 16), y, px, {al: 'right', c: GREY}); return; }
    const deg = ui.two ? 1080 : 720, top = ui.two ? 2.35 : seat2(m).top, K = plot(g, m, Q, {top, deg, dd: 360, name: '1/r (1/AU)'}), lw = small ? 2.4 : 3.8;
    if (ui.two || b) curve(g, K, a => M.u2(0, s.e, a), 'rgba(110,122,135,.85)', small ? 1.6 : 2.4, {deg, dash: [6, 5]}); curve(g, K, a => M.u2(b, s.e, a), ROSE + (ui.two ? '55' : ''), lw, {deg});
    if (ui.two) {
      curve(g, K, a => M.u2(b, s.e, a), ROSE, lw, {z: max(1, min(deg, th / RAD))});
      for (const i of [1, 2]) if (th / RAD > 400 * i - 20) { const y = K.Y(M.u2(b, s.e, 0)) - (small ? 8 : 14); pen.line(g, [[K.X(400 * i), K.b], [K.X(400 * i), y]], ROSE, small ? 1.4 : 2, [4, 4]); pen.chip(g, `${400 * i}°`, K.X(400 * i), y - (small ? 8 : 12), px, {c: ROSE, W: w}); }
      const X = K.X(min(deg, th / RAD)); pen.line(g, [[X, K.b], [X, K.t]], 'rgba(90,104,120,.45)', small ? 1.4 : 2, [3, 4]); pen.dot(g, X, K.Y(M.u2(0, s.e, th)), small ? 4 : 7, '#8794a1'); pen.dot(g, X, K.Y(M.u2(b, s.e, th)), small ? 4.4 : 8, ROSE);
    } else {
      const S = SW(s), d = (th / RAD) % (2 * S); if (d <= deg) { pen.dot(g, K.X(d), K.Y(M.u2(b, s.e, d * RAD)), small ? 4.4 : 7.5, ROSE); }
      const y = K.t + (small ? 6 : 10); if (abs(S - 360) > 4) { pen.line(g, [[K.X(S), y], [K.X(S), K.Y(M.u2(b, s.e, 0))]], ROSE, small ? 1.4 : 2, [4, 4]); force(g, K.X(360), y, K.X(S), y, ROSE, small ? 3 : 5); }
      if (!ui.four) pen.chip(g, `${sg(S - 360, 1)}°`, K.X((360 + S) / 2), y - (small ? 9 : 16), px, {c: ROSE, W: w});
      for (const k of flower.knobs(m)) pen.knob(g, k.x, k.y, EXTRA, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 13);
      if (ui.four) pen.chip(g, small ? `${floor(mem.n) % 100}바퀴` : `${floor(mem.n) % 100}바퀴 돌았어요`, P.x + (small ? 8 : 16), P.y + P.h - (small ? 14 : 22), px, {al: 'left', c: LC, W: w});
    }
  };
  /* 가장 가까운 자리에서 다시 가장 가까운 자리까지 몇 도인지 재기 */
  const gauge = (g, w, h, m) => {
    const {ui, s, mem, small, fs} = m, [P] = split(m, .999), b = ui.ell ? 0 : B(s), e = s.e, one = tab2(b, e).th1, z = mem.z || box2(b, e), G = polar(g, m, P, {l: z.l, r: z.r * (small ? 2.1 : 1.9), b: z.b}), px = small ? 13.5 : 17, near = M.near2(b, e), far = M.far2(b, e);
    g.save(); clip(g, P, small);
    if (ui.ell) { ell(g, G, 0, e, MID, small ? 2.6 : 4); const q = tab2(0, e), th = q.at((mem.n % 1) * q.T), p = G.at(th, 1 / M.u2(0, e, th)); pen.line(g, [[G.cx, G.cy], p], NEAR + 'aa', small ? 2 : 3); sun(g, G.cx, G.cy, small ? 8 : 14); planet(g, ...p, small ? 5.6 : 10, G.cx, G.cy); g.restore(); const X = G.cx + far * G.k + (small ? 14 : 34); pen.chip(g, '역제곱 힘만', X, G.cy - (small ? 26 : 44), px, {al: 'left', c: MID, W: w}); pen.chip(g, '+ 1/r³ 힘 19%?', X, G.cy + (small ? 26 : 40), px, {al: 'left', c: EXTRA, W: w}); return; }
    if (ui.part) {
      const u = still ? 2.6 : m.t % 5, q = tab2(b, e), th = still ? 3.1 : 3.2 * ease(u / 3.4), a = 1 - ease((u - 4.3) / .6); pen.line(g, track(G, b, e, 0, max(.03, th)), ROSE, small ? 2.6 : 4); spoke(g, G, 0, near, LC, small ? 2.4 : 4); sun(g, G.cx, G.cy, small ? 8 : 14); g.globalAlpha = still ? 1 : a; planet(g, ...G.at(th, 1 / M.u2(b, e, th)), small ? 5.6 : 10, G.cx, G.cy); g.globalAlpha = 1; g.restore();
      const X = G.cx + far * G.k + (small ? 10 : 30); pen.chip(g, '처음 가까운 자리', G.cx + near * G.k * .6, G.cy + (small ? 24 : 38), px, {c: LC, W: w, al: 'left'}); pen.chip(g, '다음은 몇 도?', X, G.cy - (small ? 40 : 70), px, {al: 'left', c: ROSE, W: w}); return;
    }
    const n = mem.n, j = floor(n + 1e-6), th = goneTo(b, e, n), rest = n - j < 1e-6, d = one - TAU, j0 = rest && j ? j - 1 : j, a0 = j0 * one, sgn = d > 0 ? 1 : -1, R = far * (small ? .5 : .52), r0 = near * .55;
    for (let i = 0; i < j; i++) wedge(g, G, i * d, (i + 1) * d, near, i % 2 ? 'rgba(160,58,148,.18)' : 'rgba(160,58,148,.32)');
    rose(g, m, G, b, e, th, ROSE, {body: 0, dim: '44'}); for (let i = 0; i <= j; i++) { spoke(g, G, i * d, near, ROSE, small ? 1.8 : 3); pen.dot(g, ...G.at(i * d, near), small ? 3 : 5, ROSE); }
    /* 나선 모양의 각도 자 */
    const L = [], z1 = th - a0; for (let i = 0; i <= 80; i++) { const q = z1 * i / 80; L.push(G.at(a0 + q, r0 + (far * .1) * q / one)); } if (z1 > .05) pen.line(g, L, LC, small ? 2.6 : 4.6);
    sun(g, G.cx, G.cy, small ? 7 : 12); planet(g, ...G.at(th, 1 / M.u2(b, e, th)), small ? 5.6 : 10, G.cx, G.cy); g.restore();
    const X = G.cx + far * G.k + (small ? 12 : 34), y = G.cy - (small ? 58 : 104), dy = small ? 34 : 58; pen.text(g, `${num(z1 / RAD)}°`, X + (small ? 2 : 4), y, small ? 24 : 42, {al: 'left', c: LC, w: 600, halo: 0});
    pen.text(g, small ? '한 번 출렁인 각' : '떠난 뒤 돌아간 각', X + (small ? 2 : 4), y + (small ? 19 : 34), small ? 13 : 15, {al: 'left', c: C.soft, halo: 0});
    if (j) { const t1 = `${num(one / RAD)}° − 360° = ${sg(d / RAD)}°`; pen.chip(g, small ? `${sg(d / RAD)}°씩` : t1, X, y + dy * 1.6, px, {al: 'left', c: ROSE, W: w}); pen.chip(g, `${j}번에 ${sg(j * d / RAD)}°`, X, y + dy * 2.4, px, {al: 'left', c: ROSE, W: w}); }
  };
  /* 원심력과 섞은 힘, 세기가 다른 두 용수철 */
  const why2 = (g, w, h, m) => {
    const {s, mem, small} = m, [P, Q] = split(m, small ? .56 : .56), b = B(s), G = polar(g, m, P, {l: 1.5, r: 1.5, b: 1.5}, {dy: small ? 9 : 16}), th = mem.a, one = M.u2(b, s.e, th), p = G.at(th, 1 / one), px = small ? 13 : 16, k = (small ? 9 : 21) * one ** 3, u = [cos(th), -sin(th)];
    g.save(); clip(g, P, small); const a = max(0, th - TAU * 1.4); pen.line(g, track(G, b, s.e, a, max(th, .02)), ROSE + '88', small ? 1.8 : 2.8); sun(g, G.cx, G.cy, small ? 7 : 12);
    const n = [u[1], -u[0]], o = small ? 4 : 7; force(g, p[0] + n[0] * o, p[1] + n[1] * o, p[0] + n[0] * o + u[0] * k, p[1] + n[1] * o + u[1] * k, EC, small ? 4 : 7); force(g, p[0] - n[0] * o, p[1] - n[1] * o, p[0] - n[0] * o - u[0] * k * b, p[1] - n[1] * o - u[1] * k * b, EXTRA, small ? 4 : 7); planet(g, ...p, small ? 5.4 : 9, G.cx, G.cy); g.restore();
    pen.text(g, small ? '원심력' : '원심력(행성이 느끼는 힘)', P.x + (small ? 20 : 34), P.y + (small ? 12 : 22), px, {al: 'left', w: 600, c: ECT}); pen.box(g, P.x + (small ? 7 : 14), P.y + (small ? 7 : 15), small ? 9 : 14, small ? 9 : 14, 3, EC); pen.text(g, small ? '섞은 힘 19%' : '섞은 힘: 늘 원심력의 19%', P.x + (small ? 20 : 34), P.y + (small ? 29 : 48), px, {al: 'left', w: 600, c: EXTRA}); pen.box(g, P.x + (small ? 7 : 14), P.y + (small ? 24 : 41), small ? 9 : 14, small ? 9 : 14, 3, EXTRA);
    sheet(g, Q, small); const top = Q.y + (small ? 40 : 74), mid = Q.y + Q.h * .6, A = Q.h * (small ? .19 : .2), r = small ? 8 : 15, bh = small ? 22 : 38;
    pen.text(g, small ? '되돌리는 세기' : '되돌리는 세기만 다른 용수철', Q.x + Q.w / 2, Q.y + (small ? 13 : 24), px, {halo: 0, w: 600, c: MID}); pen.line(g, [[Q.x + (small ? 8 : 20), mid], [Q.x + Q.w - (small ? 8 : 20), mid]], LC, small ? 1.4 : 2, [6, 5]);
    [[.28, 1, '1', GREY, 4.4], [.72, sqrt(1 - b), '0.81', ROSE, 3]].forEach(([q, f, t, c, wd]) => { const x = Q.x + Q.w * q, y = mid - A * cos(f * th); coil(g, x, top, y - bh / 2, r, small ? wd * .5 : wd * .8, small); pen.box(g, x - bh * .75, y - bh / 2, bh * 1.5, bh, small ? 4 : 6, c); pen.text(g, t, x, y + 1, small ? 13 : 18, {halo: 0, w: 600, c: '#fff'}); });
    const lag = floor(th / TAU + 1e-6), l2 = floor(th / one2(b) + 1e-6); pen.text(g, `${lag}번`, Q.x + Q.w * .28, Q.y + Q.h - (small ? 12 : 22), px, {halo: 0, w: 600, c: GREY}); pen.text(g, `${l2}번`, Q.x + Q.w * .72, Q.y + Q.h - (small ? 12 : 22), px, {halo: 0, w: 600, c: ROSE});
  };
  const one2 = b => TAU / sqrt(1 - b);
  const coil = (g, x, y1, y2, r, wd, small) => { const n = 7, D = (y2 - y1 - r) / (n * 2); pen.box(g, x - r * 2, y1 - (small ? 5 : 9), r * 4, small ? 5 : 9, 2, '#8a7f70'); pen.line(g, [[x, y1], [x, y1 + r / 2]], '#6f7f90', wd); for (let i = 0; i < n * 2; i++) pen.line(g, [[x + (i ? (i % 2 ? r : -r) : 0), y1 + r / 2 + D * i], [x + (i < n * 2 - 1 ? (i % 2 ? -r : r) : 0), y1 + r / 2 + D * (i + 1)]], i % 2 ? '#93a2b4' : '#5f6e80', wd); pen.line(g, [[x, y1 + r / 2 + D * n * 2], [x, y2]], '#6f7f90', wd); };
  /* 나란히 놓은 두 꽃무늬 */
  const pair = (g, w, h, m) => {
    const {ui, mem, small, s} = m, PS = split(m, .5), L = ui.pair ? [[.19, .5], [-.21, .5]] : [[.19, .3], [.19, .6]], px = small ? 13 : 17, q0 = ui.pair ? box2(-.21, .5).b * 1.13 : box2(.19, .6).b * 1.13, z = {l: q0, r: q0, b: q0};
    L.forEach(([b, e], i) => {
      const P = PS[i], G = polar(g, m, P, z), hide = ui.ecc === 1 && i, d = tab2(b, e).th1 - TAU, n = hide ? 0 : mem.n, th = hide ? (still ? 2.6 : 3 * ease((m.t % 4.6) / 3.2)) : goneTo(b, e, n), c = i ? (ui.pair ? LC : ROSE) : ui.pair ? EXTRA : ECT, near = M.near2(b, e), R = M.far2(b, e);
      g.save(); clip(g, P, small); rose(g, m, G, b, e, max(.02, th), c, {dim: '55'}); sun(g, G.cx, G.cy, small ? 6 : 11); g.restore();
      const j = min(8, floor(n)); if (!hide && j) arcTo(g, G, 0, j * d, near * .62, c, small ? 2.6 : 4.4);
      pen.chip(g, ui.pair ? (i ? (small ? '밀기 21%' : '밀어내는 힘 21%') : small ? '당기기 19%' : '당기는 힘 19%') : `이심률 ${e}`, P.x + P.w / 2, P.y + (small ? 14 : 24), px, {c: C.ink, W: w}); pen.chip(g, hide ? '? °' : `한 바퀴에 ${sg(d / RAD, 1)}°`, P.x + P.w / 2, P.y + P.h - (small ? 14 : 24), px, {c, W: w});
    });
  };
  /* 수성: 도는 각을 크게 과장했다 */
  const MB = 1 - (360 / 378) ** 2, mercury = (g, w, h, m) => {
    const {small, t, mem} = m, [P, Q] = split(m, small ? .46 : .5), px = small ? 13 : 16; g.save(); g.shadowColor = 'rgba(70,60,40,.25)'; g.shadowBlur = 12; pen.box(g, P.x, P.y, P.w, P.h, small ? 8 : 12, '#1b2340'); g.restore(); g.save(); clip(g, P, small);
    for (let i = 0; i < 60; i++) pen.dot(g, P.x + (i * .6180339 % 1) * P.w, P.y + (i * .7548776 % 1) * P.h, i % 6 ? .8 : 1.5, 'rgba(255,255,255,.55)');
    const k = min(P.w, P.h - (small ? 30 : 60)) * .42 / 1.25, G = {k, cx: P.x + P.w / 2, cy: P.y + (P.h - (small ? 24 : 40)) / 2, at: (a, r) => [P.x + P.w / 2 + cos(a) * r * k, P.y + (P.h - (small ? 24 : 40)) / 2 - sin(a) * r * k]}, th = goneTo(MB, .2056, still ? 3.3 : mem.n * .9), one = tab2(MB, .2056).th1, q = G.at(th, 1 / M.u2(MB, .2056, th)), j = floor(th / one);
    pen.line(g, track(G, MB, .2056, max(0, th - one * 8), max(.02, th)), 'rgba(170,190,240,.4)', small ? 1.2 : 1.8); pen.line(g, track(G, MB, .2056, max(0, th - one), max(.02, th)), '#cdd8f7', small ? 1.8 : 2.8); for (let i = max(0, j - 8); i <= j; i++) spoke(g, G, i * one, M.near2(MB, .2056), i === j ? '#ffb27a' : 'rgba(255,178,122,.45)', small ? 1.4 : 2.2); sun(g, G.cx, G.cy, small ? 9 : 16); planet(g, ...q, small ? 4.6 : 8, G.cx, G.cy, '#a89a8c'); g.restore();
    pen.text(g, small ? '도는 각은 과장' : '도는 각은 크게 과장했어요', P.x + P.w / 2, P.y + P.h - (small ? 12 : 22), small ? 13 : 14, {halo: 0, c: '#dfe6fb'});
    sheet(g, Q, small); const k1 = still ? 1 : key(t, [[0, 0], [.5, 0], [2.6, 1], [8, 1], [8.6, 0]]), k2 = still ? 1 : key(t, [[0, 0], [2.9, 0], [4.1, 1], [8, 1], [8.6, 0]]), x = Q.x + Q.w * (small ? .1 : .16), bw = Q.w * (small ? .27 : .24), y1 = Q.y + Q.h - (small ? 12 : 26), H = Q.h - (small ? 42 : 86), f = H / 574;
    pen.text(g, small ? '100년에 도는 각' : '수성이 100년에 돌아간 각', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), px, {halo: 0, w: 600}); pen.box(g, x - 2, y1 - H - 2, bw + 4, H + 4, 5, '#eceae2'); g.fillStyle = '#7f8fb8'; g.fillRect(x, y1 - 531 * f * k1, bw, 531 * f * k1); g.fillStyle = EXTRA; g.fillRect(x, y1 - 531 * f - 43 * f * k2, bw, 43 * f * k2);
    const X = x + bw + (small ? 9 : 22); pen.text(g, small ? '다른 행성' : '다른 행성이 당긴 몫', X, y1 - 280 * f, px, {al: 'left', halo: 0, c: '#55658f', w: 600}); pen.text(g, `${num(531 * k1)}″`, X, y1 - 280 * f + (small ? 20 : 34), small ? 18 : 28, {al: 'left', halo: 0, c: '#55658f', w: 600}); if (k2 > .02) { pen.text(g, small ? '남은 몫' : '설명하지 못한 몫', X, y1 - 552 * f + (small ? 2 : 0), px, {al: 'left', halo: 0, c: EXTRA, w: 600}); pen.text(g, `${num(43 * k2)}″`, X, y1 - 552 * f + (small ? 21 : 34), small ? 18 : 28, {al: 'left', halo: 0, c: EXTRA, w: 600}); }
  };
  /* 1/r 이 각에 비례해 커지는 나선 */
  const SPU = q => .42 + .055 * q, SPE = 8 * PI, SPT = M.table(SPU, 0, SPE, 1), spiral = (g, w, h, m) => {
    const {ui, small, t} = m, [P, Q] = split(m, .5), G = polar(g, m, P, {l: 2.05, r: 2.4, b: 2.05}), T = 8, u = still ? .72 : clamp((t % T) / (T - 1), 0, 1), th = SPT.at(u * SPT.T), p = q => G.at(q, 1 / SPU(q)), L = [], n = 220, lw = small ? 2.4 : 3.8; for (let i = 0; i <= n; i++) L.push(p(SPE * i / n));
    g.save(); clip(g, P, small); pen.line(g, L, ROSE + '44', small ? 1.6 : 2.4); pen.line(g, L.slice(0, max(2, round(th / SPE * n) + 1)), ROSE, lw); const q = p(th), r = hypot(q[0] - G.cx, q[1] - G.cy), l = min(r * .8, (small ? 9 : 20) * SPU(th) ** 3 * 2.2 + 6); if (ui.spiral === 2) force(g, ...q, q[0] + (G.cx - q[0]) / r * l, q[1] + (G.cy - q[1]) / r * l, EXTRA, small ? 4 : 7); pen.dot(g, G.cx, G.cy, small ? 4 : 7, C.ink); pen.ball(g, ...q, small ? 5 : 9, '#4d86c9'); g.restore();
    const K = plot(g, m, Q, {top: 2, deg: 1440, dd: small ? 720 : 360, name: '1/r', xn: '돌아간 각'}); curve(g, K, SPU, ROSE + '44', small ? 1.6 : 2.4, {deg: 1440}); curve(g, K, SPU, ROSE, lw, {z: max(4, th / RAD), n: 4}); pen.dot(g, K.X(th / RAD), K.Y(SPU(th)), small ? 4.4 : 8, ROSE); if (ui.spiral === 2) pen.chip(g, 'u″ = 0', K.X(1000), K.Y(.5), small ? 14 : 18, {c: ROSE, W: w});
  };
  Flow.add('X13-02', {parts: [flip, flower]});
})();
