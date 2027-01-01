/* X21-02 영상 전하: ① 접지한 넓은 금속판 앞의 전하. 판을 치우고 뒤쪽 같은 거리에 −전하를 두면 앞쪽이 똑같다 ② 접지한 금속 공. 영상은 R²/a 자리에 −qR/a.
   전기력선은 전하를 지나는 단면에서 같은 입체각마다 하나씩 그린다. 계산은 X21-02-model.js (nC, cm, mN) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X21_02;
  const {min, max, abs, round, floor, PI, cos, sin, pow, sqrt, hypot, atan2} = Math;
  const QC = C.red, IC = C.blue, DC = C.green, RC = '#2a7f86', FC = C.plum, LINE = '#8a68cf', BACK = '#9db3dc', GREY = '#8a95a1', METAL = '#8d97a6';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const nc = (q, d = 0) => `${q > 0 ? '+' : ''}${trim(q, d)} nC`;
  const sign = (g, x, y, r, q, c = '#fff') => { const w = max(1.3, r * .42); pen.line(g, [[x - r, y], [x + r, y]], c, w); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], c, w); };
  const bead = (g, x, y, r, q, a = 1) => { if (a <= 0 || !q) return; g.save(); g.globalAlpha *= a; const c = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r * 1.05); c.addColorStop(0, q > 0 ? '#f08a78' : '#7aa6e4'); c.addColorStop(1, q > 0 ? '#c93f2c' : '#245cac'); pen.dot(g, x, y, r + max(1, r * .1), 'rgba(255,255,255,.92)'); pen.dot(g, x, y, r, c); sign(g, x, y, r * .5, q); g.restore(); };
  const force = (g, x, y, X, Y, c, w = 6) => { const L = hypot(X - x, Y - y); if (L < 4) return; const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)]; pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 4); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 20)}; };
  const split = (B, gap, ...q) => { const W = B.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = B.x; return q.map(k => { const b = {x, y: B.y, w: W * k / sum, h: B.h}; x += b.w + gap; return b; }); };
  const inside = (g, B, small, f) => { g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, small ? 8 : 14); g.clip(); f(); g.restore(); };
  const board = (g, B, small) => { card(g, B.x, B.y, B.w, B.h, small ? 8 : 14); };
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e5def5', '#f6f3fc');
  const heart = (m, k = 1) => (m.small ? 9.5 : 16) * k;
  const note = (g, m, t, x, y, al = 'left') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});

  /* ── 전기력선 ── P 는 화면 좌표로 바꾼 길. 화살표는 방향 표시로, 전기장 쪽으로 옮겨 간다 */
  const run = (g, m, P, c, t, o = {}) => {
    if (P.length < 2) return; const {small} = m, grow = o.grow ?? 1, cut = [0]; for (let i = 1; i < P.length; i++) cut.push(cut[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = cut[cut.length - 1], top = L * grow; let Q = P; if (grow < 1) { Q = []; for (let i = 0; i < P.length && cut[i] <= top; i++) Q.push(P[i]); if (Q.length < 2) return; }
    pen.line(g, Q, c, o.w || (small ? 1.4 : 2.1)); const gap = small ? 62 : 105, r = small ? 4.2 : 6.6, f = still ? .5 : (t * .32 + (o.ph || 0)) % 1; let i = 1; for (let s = gap * f; s < top; s += gap) { while (i < cut.length - 1 && cut[i] < s) i++; const k = min(1, (s - (o.skip ?? (small ? 12 : 22))) / 14, (L - s) / 12); if (k <= .1) continue; const a = atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), u = (s - cut[i - 1]) / (cut[i] - cut[i - 1] || 1), x = mix(P[i - 1][0], P[i][0], u), y = mix(P[i - 1][1], P[i][1], u), z = r * k; pen.area(g, [[x + cos(a) * z, y + sin(a) * z], [x + cos(a + 2.45) * z, y + sin(a + 2.45) * z], [x + cos(a - 2.45) * z, y + sin(a - 2.45) * z]], c); }
  };
  const kept = new Map(), keep = (id, f) => { if (kept.has(id)) return kept.get(id); if (kept.size > 90) kept.clear(); const v = f(); kept.set(id, v); return v; };
  /* 판 앞쪽의 선 24개. 판에 닿으면 끝난다 */
  const front = d => keep('p' + d.toFixed(2), () => { const cs = M.plane(1, d); return M.fan(12).map(([x, y]) => M.trace(cs, d + x * .12, y * .12, 1, X => X <= 0, 34)); });
  const round2 = (a, R) => keep('b' + a.toFixed(2) + '/' + R.toFixed(2), () => { const cs = M.ball(1, a, R); return M.fan(12).map(([x, y]) => M.trace(cs, a + x * .12, y * .12, 1, (X, Y) => hypot(X, Y) <= R, 34)); });

  /* ══ 금속판 ══ 판의 앞면은 x = 0. V: 보는 자리 {ox, oy, k(px/cm)} */
  const view = (m, B, o = {}) => ({ox: B.x + B.w * (o.x ?? .5), oy: B.y + B.h / 2 + (o.dy || 0), k: min(B.w / (o.w || 33), B.h / (o.h || 18)), B});
  const at = (V, x, y) => [V.ox + x * V.k, V.oy - y * V.k];
  const earth = (g, m, x, y) => { const z = m.small ? .55 : 1; for (let i = 0; i < 3; i++) pen.line(g, [[x - (12 - i * 4) * z, y + i * 5 * z], [x + (12 - i * 4) * z, y + i * 5 * z]], '#4d5b69', m.small ? 1.4 : 2.2); };
  const slab = (g, m, V, a = 1, o = {}) => {
    if (a <= .01) return; const {small} = m, {B} = V, w = small ? 9 : 17, x = V.ox - w, y0 = B.y + (small ? 6 : 12), y1 = B.y + B.h - (small ? 20 : 38); g.save(); g.globalAlpha *= a; const c = g.createLinearGradient(x, 0, x + w, 0); c.addColorStop(0, '#78828f'); c.addColorStop(.35, '#c7ced7'); c.addColorStop(1, '#98a2af'); pen.box(g, x, y0, w, y1 - y0, 2, c); if (o.earth !== 0) { pen.line(g, [[x + w / 2, y1], [x + w / 2, y1 + (small ? 6 : 12)]], '#4d5b69', small ? 1.4 : 2.2); earth(g, m, x + w / 2, y1 + (small ? 6 : 12)); } g.restore(); return {x, w, y0, y1};
  };
  /* 판에 모인 전하 15개: 밀도대로 늘어선다 */
  const crowd = (g, m, V, d, q, a = 1) => { const n = 15, r = m.small ? 3.4 : 6, w = m.small ? 9 : 17; for (let i = 0; i < n; i++) { const s = 2 * (i + .5) / n - 1, y = d * s / sqrt(1 - s * s), p = at(V, 0, y); if (p[1] < V.B.y + 12 || p[1] > V.B.y + V.B.h - (m.small ? 24 : 44)) continue; bead(g, p[0] - w / 2, p[1], r, -q, a); } };
  const field = (g, m, V, d, q, o = {}) => { const s = q > 0 ? 1 : -1; front(d).forEach((P, i) => { const Q = P.map(([x, y]) => at(V, x, y)), ph = (i * 7 % 24) / 24; if (o.front !== 0) run(g, m, s > 0 ? Q : Q.slice().reverse(), LINE, m.t, {ph, grow: o.grow, skip: s > 0 ? undefined : 2}); if (o.back) { g.save(); g.globalAlpha *= o.back; const Z = P.map(([x, y]) => at(V, -x, y)); run(g, m, s > 0 ? Z.reverse() : Z, BACK, m.t, {ph, skip: 2}); g.restore(); } }); };
  /* 전하를 들고 있는 유리 막대. open 은 놓은 정도 */
  const rod = (g, m, x, y, open = 0) => { const {small} = m, r = heart(m), x0 = x + r * .7 + open * (small ? 26 : 54), X = m.w; g.save(); g.globalAlpha *= 1 - open * .5; pen.line(g, [[x0, y], [X, y]], '#8fb7cc', small ? 4.6 : 8); pen.line(g, [[x0, y - (small ? 1 : 1.6)], [X, y - (small ? 1 : 1.6)]], '#dff0f7', small ? 1.6 : 2.6); g.restore(); };
  const span = (g, m, a, b, y, t, c, o = {}) => { const {small} = m; pen.span(g, a, y, b, y, c, small ? 2 : 3, small ? 4 : 6); if (t) pen.chip(g, t, mix(a, b, o.f ?? .5), y + (o.dy ?? (small ? 14 : 21)), small ? 13 : 16, {c, W: m.w}); };
  /* 자를 놓을 아래쪽 흰 띠 */
  const strip = (g, m, B) => { const h = m.small ? 40 : 70, y = B.y + B.h - h, c = g.createLinearGradient(0, y - 14, 0, y); c.addColorStop(0, 'rgba(255,255,255,0)'); c.addColorStop(1, 'rgba(255,255,255,.97)'); g.fillStyle = c; g.fillRect(B.x, y - 14, B.w, h + 14); return y + (m.small ? 9 : 18); };
  const FL = (V, m) => V.k * .47;      // 힘 1 mN 의 길이(px)

  const DROP = M.fall(x => 90 / x ** 2, 8, .75), dropAt = t => DROP[clamp(floor(t * 60), 0, DROP.length - 1)];
  const S0 = {q: 100, d: 5}, Fp = s => M.pull(s.q, s.d), sq = q => (q < 0 ? '−' : '+');
  const plate = {
    k: '금속판', nick: '금속판과 영상', s: S0, b: S0, act: 'd', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      q: {i: 1, at: [0, 0], n: '전하', u: 'nC', min: -150, max: 150, step: 10, x0: -150, c: QC, col: s => (s.q < 0 ? IC : QC), tag: () => ''},
      d: {i: 1, at: [0, 1], n: '판까지의 거리 d', u: 'cm', d: 1, fmt: x => trim(x, 1), min: 3, max: 14, step: .5, x0: 3, c: DC},
      Q: {at: [1, 0], n: '영상 전하', u: 'nC', fmt: x => (x > 0 ? '+' : '') + num(x), c: IC, col: s => (s.q < 0 ? QC : IC), f: s => -s.q, tag: () => '', lo: () => -160, hi: () => 160, e: () => '크기는 같고 부호는 반대'},
      r: {at: [1, 1], n: '둘 사이의 거리', u: 'cm', d: 1, fmt: x => trim(x, 1), c: RC, f: s => 2 * s.d, e: s => `2 × ${tint(DC, trim(s.d, 1) + ' cm')}`},
      F: {at: [2, .5], n: '판이 당기는 힘', u: 'mN', d: 2, fmt: x => trim(x, x < 1 ? 2 : 1), c: FC, f: Fp, lo: () => 0, hi: s => max(4, M.pull(s.q, 3)) * 1.05, e: s => `k × ${tint(QC, num(abs(s.q)))} × ${tint(IC, num(abs(s.q)))} ÷ ${tint(RC, `(${trim(2 * s.d, 1)} cm)`)}²`},
    },
    l: [['q', 'Q', '부호만 반대로'], ['d', 'r', '판 뒤로 같은 거리'], ['Q', 'F', '영상 전하가'], ['r', 'F', '이만큼 떨어져서']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '금속판 앞에 +전하를 놓으면<br>어떻게 될까요?', p: '땅에 이어 둔 넓은 금속판이에요. 처음에는 아무 전하도 없어요. 유리 막대로 +100 nC을 8 cm 앞까지 가져가서 살며시 놓아요.',
        s: {...S0, d: 8}, show: [], fix: 1, ui: {bring: 1}, ask: ['그 자리에 가만히 있다', '판 쪽으로 끌려간다', '판에서 밀려난다'],
        a: {h: '점점 빨라지며<br>판으로 끌려가요', show: ['F'], ui: {drop: 1}, p: ['판에 처음부터 전하가 있던 것은 아니에요. 그런데 +전하가 다가오면 땅에서 전자가 올라와 앞면에 모여요. 가까워질수록 더 촘촘히 모여서 더 세게 당겨요.', '맞아요. +전하가 다가오면 땅에서 전자가 올라와 판의 앞면에 모여요. 가까워질수록 더 촘촘히 모여서 더 세게 당겨요.', '밀리려면 판에 +가 모여야 해요. +전하는 전자를 끌어당기니 앞면에는 −가 모여요. 그래서 끌려가요.']},
        go: '얼마나 세게 당길까요?',
      },
      {
        k: '거울', h: '판을 치우고 −전하를 두면<br>앞쪽 그림이 똑같아요', p: '판에서는 선이 모두 수직으로 꽂혀요. 판을 치우고 뒤쪽 같은 거리에 −100 nC을 두어도 앞쪽의 선은 하나도 안 바뀌어요. 거울에 비친 것 같아서 <b>영상 전하</b>라고 해요. 선 위의 화살표는 방향 표시예요.',
        s: S0, show: ['Q', 'r'], lit: ['q', 'd', 'Q', 'r'], fix: 1, ui: {swap: 1},
      },
      {
        k: '0 V', h: '가운데 면은<br>어디나 0 V예요', p: '면 위의 점 P에서는 두 전하까지의 거리가 늘 같아요. 부호만 반대라 두 전위가 지워져요. 땅에 이은 판도 0 V이지요. 앞쪽의 전하가 같고 둘레의 전위도 같으면 답은 하나뿐이니, 앞쪽은 똑같을 수밖에 없어요.',
        s: S0, show: ['Q', 'r'], lit: ['Q', 'r'], fix: 1, ui: {zero: 1},
      },
      {
        k: '모인 전하', h: '판에 모인 전하를<br>모두 더하면 꼭 −q예요', p: '판을 눕혀서 전하가 모인 정도를 막대로 세웠어요. 전하 바로 밑에 가장 많아요. 고리마다 더해 가면 8.7 cm 안에 벌써 절반이 있고, 끝없이 넓게 더하면 −100 nC이에요. <b>σ = −qd/2π(r² + d²)<sup>3/2</sup></b>',
        s: S0, show: ['Q', 'r'], lit: ['Q'], fix: 1, ui: {sum: 1},
      },
      {
        k: '힘', h: '2d 떨어진 −전하가<br>당기는 힘과 같아요', p: '100 nC이 판 앞 5 cm에 있으면 영상까지는 10 cm예요. 9×10⁹ × (10⁻⁷)² ÷ 0.1² = 9 mN이에요. 10 cm로 물러나면 영상도 물러나서 4분의 1인 2.3 mN이 돼요.',
        s: S0, b: {...S0, d: 10}, lit: ['Q', 'r', 'F', 'd'], fix: 1, ui: {pull: 1},
      },
      {
        k: '직각 판', h: '판 둘이 직각으로 만나면<br>영상이 셋 필요해요', p: '판 위의 막대는 그 자리의 전위예요. 세로 판을 0 V로 만드는 영상과 가로 판을 0 V로 만드는 영상이 서로를 망쳐요. 구석 너머에 +100 nC을 하나 더 두면 두 판이 모두 0 V가 돼요. 세 힘을 더하면 구석 쪽으로 8.2 mN이에요.',
        s: S0, show: ['Q', 'r', 'F'], lit: [], fix: 1, ui: {corner: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (s.q ? (s.q < 0 ? `−전하도 똑같이<br>${trim(Fp(s), Fp(s) < 1 ? 2 : 1)} mN으로 끌려가요` : s.q === b.q && s.d !== b.d ? `거리가 ${trim(s.d / b.d, 2)}배면<br>힘은 ${trim(Fp(s) / Fp(b), 2)}배예요` : `판이 전하를<br>${trim(Fp(s), Fp(s) < 1 ? 2 : 1)} mN으로 당겨요`) : '전하가 없으면<br>판에도 아무 일이 없어요'), p: '전하를 좌우로 끌어 보세요. 영상도 거울처럼 따라 움직여요. 부호를 바꿔도 모이는 전하가 함께 바뀌니 언제나 당겨요. <b>F = −q²/4πε₀(2d)²</b>',
        s: {...S0, d: 7.5}, b: S0, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '80 nC이 딱 4 mN으로<br>당겨지는 자리에 놓아 보세요', p: '전하를 끌거나 거리 막대로 자리를 정하세요. 9×10⁹ × (8×10⁻⁸)² = 5.76×10⁻⁵ N·m²이에요.',
            s: {q: 80, d: 12}, b: {q: 80, d: 12}, show: [], fix: ['q'], ui: {free: 1, k: 1, hide: 1}, btn: '확인', after: {hide: 0},
            ok: ({s}) => abs(s.d - 6) < .01, yes: '맞았어요. 판 앞 6 cm예요', yp: '5.76×10⁻⁵ ÷ (2d)² = 4×10⁻³에서 (2d)² = 0.0144, 2d = 0.12 m예요. 그래서 d = 6 cm예요.',
            no: ({s}) => (abs(s.d - 12) < .01 ? '12 cm는 영상까지의 거리예요. 판은 그 사이 어디에 있을까요?' : `여기서는 ${trim(Fp(s), 1)} mN이에요. 거리가 절반이면 힘은 몇 배가 될까요?`),
          },
          {
            h: '판 앞 5 cm의 전하를 아주 멀리<br>떼어 내려면 일을 얼마나 할까요?', p: '100 nC이에요. +100 nC과 −100 nC이 10 cm 떨어져 있을 때 둘을 아주 멀리 떼어 놓는 일은 900 μJ이에요.',
            s: S0, show: [], lit: [], keep: 1, fix: 1, ui: {work: 1}, after: {work: 2}, then: m => { m.t = 0; }, ask: ['900 μJ', '450 μJ', '1800 μJ'], ok: 1,
            yes: '맞았어요. 절반인 450 μJ이에요', yp: '전하를 1 cm 떼면 영상도 1 cm 물러나서 힘이 더 빨리 약해져요. kq²/(2x)²을 5 cm부터 끝까지 더하면 kq²/4d = 450 μJ이에요.',
            why: ['−전하가 그 자리에 붙박여 있을 때의 값이에요. 전하를 떼어 내는 동안 영상은 어떻게 움직일까요?', '', '두 배가 되려면 힘이 더 천천히 약해져야 해요. 전하가 물러나면 영상은 가까워질까요, 멀어질까요?'],
          },
          {
            h: '판 뒤쪽에서는<br>전기장이 어떨까요?', p: '판 앞 5 cm에 +100 nC이 있어요. 판은 땅에 이어져 있고 아주 넓어요. 판 뒤에 작은 +전하를 놓아 보려고 해요.',
            s: S0, show: [], lit: [], keep: 1, fix: 1, ui: {behind: 1}, after: {behind: 2}, then: m => { m.t = 0; }, ask: ['전기장이 0이다', '−100 nC 쪽을 향한다', '앞쪽과 거울처럼 똑같다'], ok: 0,
            yes: '맞았어요. 뒤쪽은 0이에요', yp: '영상 전하는 앞쪽만 바르게 그려 주는 도구예요. 뒤쪽에는 전하가 없고 판도, 아주 먼 곳도 0 V예요. 그러면 어디나 0 V인 것이 하나뿐인 답이라 전기장도 없어요.',
            why: ['', '그 −100 nC은 진짜로 있는 전하가 아니에요. 판 뒤에는 무엇이 있을까요?', '앞쪽의 선은 모두 판에서 끝나요. 뒤쪽으로 나가는 선이 있을까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const V = view(m, stage(m)); return [{id: 'd', x: V.ox + m.s.d * V.k, y: V.oy, r: 36}]; },
    pull(m, id, x) { const V = view(m, stage(m)); m.mem.own = 1; m.set({d: clamp(round((x - V.ox) / V.k * 2) / 2, 3, 14)}, 'd'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.zero) zero(g, w, h, m); else if (ui.sum) forest(g, w, h, m); else if (ui.corner) corner(g, w, h, m); else if (ui.work) work(g, w, h, m); else wallScene(g, w, h, m); },
  };
  const wallScene = (g, w, h, m) => {
    const {small, ui, s, t, fs} = m, B = stage(m), V = view(m, B), r = heart(m), px = small ? 13 : 16, oy = V.oy; board(g, B, small);
    inside(g, B, small, () => {
      if (ui.bring) { const d = still ? 8 : key(t, [[0, 15], [2.4, 8], [5.4, 8], [6.6, 15]]), [x, y] = at(V, d, 0); slab(g, m, V); rod(g, m, x, y); bead(g, x, y, r, 1); pen.chip(g, '+100 nC', x, y - r - (small ? 13 : 20), px, {c: QC, W: w}); if (!small) note(g, m, '전하 없는 금속판', V.ox - 32, B.y + 30, 'right'); else note(g, m, '금속판', V.ox - 16, B.y + 15, 'right'); pen.text(g, '?', at(V, 3.6, 0)[0], oy - (small ? 2 : 4), small ? 24 : 42, {c: FC, w: 600}); return; }
      if (ui.drop) { const T = 5.6, x = still ? .6 : t % T, u = max(0, x - 1.1), d = dropAt(u), a = still ? 1 : min(1, x / .4, (T - x) / .4), p = at(V, d, 0), open = ease((x - .8) / .35); g.save(); g.globalAlpha = a; field(g, m, V, d, 1); slab(g, m, V); crowd(g, m, V, d, 1); if (x < 3) rod(g, m, at(V, 8, 0)[0], oy, open); const L = min(M.pull(100, d) * FL(V) , (d - .7) * V.k); force(g, p[0], p[1], p[0] - L, p[1], FC, small ? 4 : 7); bead(g, ...p, r, 1); g.restore(); note(g, m, '느린 화면', B.x + (small ? 8 : 16), B.y + (small ? 13 : 22)); return; }
      if (ui.swap) { const k = still ? 1 : key(t, [[0, 0], [2.6, 0], [3.8, 1], [7.4, 1], [8.4, 0]]), d = s.d, p = at(V, d, 0), q = at(V, -d, 0); field(g, m, V, d, 1, {back: k}); if (k > 0) pen.line(g, [[V.ox, B.y], [V.ox, B.y + B.h]], `rgba(31,127,76,${(.7 * k).toFixed(2)})`, small ? 1.6 : 2.4, [7, 6]); slab(g, m, V, 1 - k); crowd(g, m, V, d, 1, 1 - k); bead(g, ...q, r, -1, k); bead(g, ...p, r, 1); pen.chip(g, '+100 nC', p[0], p[1] - r - (small ? 12 : 19), px, {c: QC}); if (k > .6) pen.chip(g, '−100 nC', q[0], q[1] - r - (small ? 12 : 19), px, {c: IC}); pen.chip(g, '앞쪽', B.x + B.w - (small ? 24 : 42), B.y + (small ? 15 : 24), px, {c: '#5f3da3'}); pen.chip(g, '뒤쪽', B.x + (small ? 24 : 42), B.y + (small ? 15 : 24), px, {c: GREY}); return; }
      if (ui.pull) { const d = still || m.mem.own ? s.d : key(t, [[0, 10], [1.4, 10], [3, 5], [6, 5], [7.4, 10]]), p = at(V, d, 0), q = at(V, -d, 0), F = M.pull(s.q, d); field(g, m, V, d, 1, {back: .35}); const y = strip(g, m, B); slab(g, m, V, 1); crowd(g, m, V, d, 1); bead(g, ...q, r, -1, .55); force(g, q[0] + r, q[1], q[0] + r + F * FL(V), q[1], 'rgba(160,58,148,.35)', small ? 4 : 7); force(g, p[0] - r * .4, p[1], p[0] - r * .4 - F * FL(V), p[1], FC, small ? 4.4 : 8); bead(g, ...p, r, 1); for (const X of [p[0], q[0]]) pen.line(g, [[X, oy + r + 4], [X, y + 6]], 'rgba(90,100,110,.4)', 1.2, [3, 4]); span(g, m, q[0], p[0], y, `${trim(2 * d, 1)} cm`, RC, {f: .25}); pen.chip(g, `${trim(F, 1)} mN`, p[0], p[1] - r - (small ? 13 : 21), small ? 14 : 19, {c: FC, W: w}); return; }
      if (ui.behind) { const on = ui.behind === 2, d = on && !still ? key(t, [[0, 5], [1.6, 5], [3.4, 10], [4.6, 10], [6.4, 5]]) : s.d, p = at(V, d, 0); field(g, m, V, d, 1); slab(g, m, V); crowd(g, m, V, d, 1); bead(g, ...p, r, 1); const k = on ? (still ? 1 : ease((t - .3) / .8)) : 0, j = still ? 0 : sin(t * 2.2); if (!on) { const a = at(V, -7, 3.4 + j * .5), e = at(V, -7, 0); pen.text(g, '?', e[0], e[1] + (small ? 12 : 20), small ? 30 : 56, {c: FC, w: 600}); bead(g, ...a, r * .55, 1); note(g, m, '작은 +전하', a[0], a[1] - (small ? 14 : 22), 'center'); } else { for (const [x, y] of [[-4, 4.4], [-10.5, 3], [-4, -6], [-11.5, -5.6]]) bead(g, ...at(V, x, y), r * .55, 1, k); const q = at(V, -5, 0); ring(g, ...q, r, 'rgba(47,111,196,.55)', small ? 1.4 : 2.2, [4, 4]); const z = r * .9; pen.line(g, [[q[0] - z, q[1] - z], [q[0] + z, q[1] + z]], `rgba(194,58,43,${k.toFixed(2)})`, small ? 2.4 : 4); pen.chip(g, '진짜 전하가 아니에요', q[0] - (small ? 14 : 30), q[1] + r + (small ? 14 : 22), px, {c: GREY, W: w}); pen.chip(g, small ? '전기장 0' : '뒤쪽은 전기장 0', B.x + (small ? 8 : 16), B.y + (small ? 15 : 24), px, {al: 'left', c: DC}); } return; }
      /* 바꿔 보기와 맞추기 */
      const d = s.d, p = at(V, d, 0), q = at(V, -d, 0), F = Fp(s), n = s.q; if (n) { field(g, m, V, d, n, {back: .3}); strip(g, m, B); slab(g, m, V); crowd(g, m, V, d, n); bead(g, ...q, r * (.7 + .3 * abs(n) / 100), -n, .5); if (!ui.hide) { const L = min(F * FL(V), (d * V.k) - r * .6); force(g, p[0] - r * .4, p[1], p[0] - r * .4 - L, p[1], FC, small ? 4.4 : 8); } } else slab(g, m, V);
      const y = B.y + B.h - (small ? 31 : 52); pen.line(g, [[p[0], oy + r + 4], [p[0], y + 6]], 'rgba(90,100,110,.4)', 1.2, [3, 4]); span(g, m, V.ox, p[0], y, `${trim(d, 1)} cm`, DC); if (n) pen.chip(g, ui.hide ? '? mN' : `${trim(F, F < 1 ? 2 : 1)} mN`, p[0], p[1] - r - (small ? 15 : 24), small ? 14 : 19, {c: FC, W: w}); const R = r * (.7 + .3 * abs(n || 40) / 100); if (n) bead(g, ...p, R, n); else pen.dot(g, ...p, R, '#b9c1ca'); ring(g, ...p, R + (small ? 4 : 6), m.hot === 'd' || m.hold === 'd' ? FC : 'rgba(160,58,148,.45)', small ? 1.6 : 2.4); for (const e of [-1, 1]) { const X = p[0] + e * (R + (small ? 10 : 16)), z = small ? 4 : 6; if (e > 0 || !n || ui.hide) pen.area(g, [[X + e * z, p[1]], [X, p[1] - z], [X, p[1] + z]], FC); }
    });
  };

  /* ══ P 에서 두 전위가 지워진다 ══ */
  const zero = (g, w, h, m) => {
    const {small, t, s} = m, B = stage(m), [L, R] = split(B, small ? 6 : 16, small ? 1.55 : 1.75, 1), V = view(m, L, {w: 15, h: 18.5}), r = heart(m), px = small ? 13 : 16, yP = still ? 4 : 6.8 * sin(t * .85), P = at(V, 0, yP), a = at(V, s.d, 0), b = at(V, -s.d, 0), D = hypot(s.d, yP), v = M.KV * s.q / D; board(g, L, small);
    inside(g, L, small, () => { g.save(); g.globalAlpha = .28; field(g, m, V, s.d, 1, {back: 1}); g.restore(); pen.line(g, [[V.ox, L.y], [V.ox, L.y + L.h]], DC, small ? 2 : 3.2, [8, 6]); pen.line(g, [P, a], QC, small ? 2.2 : 3.6); pen.line(g, [P, b], IC, small ? 2.2 : 3.6); for (const [e, c, z] of [[a, QC, 1], [b, IC, -1]]) pen.chip(g, `${num(D, 1)} cm`, e[0] + z * (small ? 15 : 34), e[1] + r + (small ? 14 : 22), px, {c}); bead(g, ...a, r, 1); bead(g, ...b, r, -1); pen.dot(g, ...P, small ? 6 : 9.5, '#fff'); pen.dot(g, ...P, small ? 4.4 : 7, DC); pen.text(g, 'P', P[0] + (small ? 11 : 17), P[1] + (yP > 0 ? -1 : 1) * (small ? 9 : 14), px + 1, {c: DC, w: 600}); });
    const H = small ? R.h : min(R.h, 390), y0 = R.y + (R.h - H) / 2, zy = y0 + H * .53, k = H * .33 / 18, bw = R.w * .24; card(g, R.x, y0, R.w, H); pen.text(g, small ? 'P의 전위' : 'P에서의 전위', R.x + R.w / 2, y0 + (small ? 14 : 24), px, {halo: 0, w: 600}); [[.28, v, QC], [.28, -v, IC]].forEach(([f, z, c]) => { const X = R.x + R.w * f; pen.box(g, X - bw / 2, min(zy, zy - z * k), bw, abs(z * k), 2, c); pen.text(g, `${z > 0 ? '+' : ''}${num(z, 1)}`, X, zy - z * k - Math.sign(z) * (small ? 10 : 15), px, {halo: 0, w: 600, c}); });
    pen.line(g, [[R.x + R.w * .07, zy], [R.x + R.w * .93, zy]], '#aab3bd', 1.6); const X = R.x + R.w * .73; pen.box(g, X - bw / 2, zy - (small ? 1.6 : 2.5), bw, small ? 3.2 : 5, 1, DC); pen.text(g, '합 0', X, zy - (small ? 13 : 20), px + 1, {halo: 0, w: 600, c: DC}); pen.text(g, '단위 kV', R.x + R.w - (small ? 7 : 14), y0 + H - (small ? 11 : 16), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
  };

  /* ══ 눕힌 판 위의 막대 숲 ══ 고리마다 더한다 */
  const TREES = (() => { const L = []; for (let j = 0; j < 9; j++) { const r = .7 + j * 1.5, n = j ? round(2 * PI * r / 1.9) : 5; for (let i = 0; i < n; i++) { const a = 2 * PI * (i + (j % 2) * .5) / n + .2; L.push([r * cos(a), r * sin(a), r]); } } return L.sort((a, b) => b[1] - a[1]); })();
  const forest = (g, w, h, m) => {
    const {small, t, s} = m, B = stage(m), [L, R] = split(B, small ? 6 : 16, small ? 1.25 : 1.3, 1), d = s.d, px = small ? 13 : 16, half = M.part(d), rr = still ? 50 : key(t, [[0, 0], [.5, 0], [2.4, half], [3.9, half], [6.2, 50], [8.4, 50], [8.8, 0]]), K = min(L.w / 29, L.h / 20), cx = L.x + L.w / 2, cy = L.y + L.h * .64, P = (x, y, z = 0) => [cx + x * K, cy - y * K * .42 - z * K], RD = 13.6;
    board(g, L, small); inside(g, L, small, () => {
      const e = small ? 5 : 9, el = (r, dy, c) => { g.beginPath(); g.ellipse(cx, cy + dy, r * K, r * K * .42, 0, 0, 7); g.fillStyle = c; g.fill(); }; el(RD, e, '#7d8794'); el(RD, 0, '#d3d9e1'); el(RD * .985, 0, '#e4e8ee'); const rv = min(rr, RD * .985); if (rv > .1) el(rv, 0, 'rgba(70,125,205,.3)');
      const S = M.sigma(1, d, 0); for (const [x, y, r] of TREES) { const z = 3.3 * M.sigma(1, d, r) / S, a = P(x, y), b = P(x, y, z), on = r <= rr; pen.line(g, [a, b], on ? '#245cac' : 'rgba(110,140,185,.45)', small ? 3 : 5.4); pen.dot(g, ...b, small ? 1.9 : 3.4, on ? '#5f95dd' : 'rgba(170,190,220,.8)'); }
      if (rr > .1 && rr < RD) { g.beginPath(); g.ellipse(cx, cy, rr * K, rr * K * .42, 0, 0, 7); g.strokeStyle = IC; g.lineWidth = small ? 2 : 3.4; g.stroke(); }
      const q = P(0, 0, d * 1.5); pen.line(g, [P(0, 0, 3.6), q], 'rgba(31,127,76,.6)', small ? 1.4 : 2, [4, 4]); bead(g, ...q, heart(m), 1); pen.chip(g, '+100 nC', q[0] + heart(m) + (small ? 5 : 9), q[1], px, {al: 'left', c: QC}); const E = P(0, -half); if (abs(rr - half) < .05) pen.chip(g, '8.7 cm', E[0], E[1] + (small ? 13 : 20), px, {c: IC});
    });
    const H = small ? R.h : min(R.h, 370), y0 = R.y + (R.h - H) / 2, l = R.x + (small ? 36 : 62), r = R.x + R.w - (small ? 10 : 20), a = y0 + (small ? 30 : 54), b = y0 + H - (small ? 36 : 58), X = v => l + (r - l) * v / 50, Y = v => a + (b - a) * (-v) / (small ? 128 : 114); card(g, R.x, y0, R.w, H); pen.text(g, small ? '더한 전하 (nC)' : '고리 안에 모인 전하 (nC)', R.x + (small ? 8 : 16), y0 + (small ? 13 : 24), px - (small ? 0 : 1), {al: 'left', halo: 0, w: 600, c: IC}); pen.text(g, small ? '반지름 (cm)' : '고리의 반지름 (cm)', r, y0 + H - (small ? 9 : 16), px - (small ? 0 : 1), {al: 'right', halo: 0, w: 600, c: C.soft});
    for (const v of [0, -50, -100]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], v === -100 ? QC : '#e9e5f2', v === -100 ? 1.6 : 1.3, v === -100 ? [6, 5] : null); pen.text(g, num(v), l - (small ? 4 : 8), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: v === -100 ? QC : C.soft}); } for (const v of [0, 20, 40]) pen.text(g, `${v}`, X(v), b + (small ? 10 : 17), small ? 13 : 15, {halo: 0, c: C.soft});
    const C1 = []; for (let i = 0; i <= 100; i++) { const v = rr * i / 100; C1.push([X(v), Y(M.within(s.q, d, v))]); } pen.line(g, C1, IC, small ? 3 : 4.6); const z = M.within(s.q, d, rr), p = C1[100]; pen.dot(g, ...p, small ? 5 : 7.5, IC); if (rr > .3) pen.chip(g, `지금까지 ${num(z)}`, clamp(p[0] + (small ? 6 : 10), l, r - (small ? 84 : 118)), rr > 20 ? p[1] - (small ? 20 : 30) : p[1] - (small ? 4 : 8), px, {al: 'left', c: IC, W: w}); pen.text(g, '끝없이 더하면 −100', r, Y(-100) + (small ? 11 : 17), small ? 13 : 15, {al: 'right', halo: 0, c: QC});
  };

  /* ══ 직각으로 만난 두 판 ══ */
  const corner = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), V = view(m, B, {w: 20, h: 17.6, x: small ? .46 : .46}), r = heart(m), px = small ? 13 : 16, a = 5, T = 11, x = still ? 9 : t % T, out = 1 - ease((x - T + .5) / .5), on = [1, ease((x - 1.8) / .6) * out, ease((x - 3.8) / .6) * out, ease((x - 5.8) / .6) * out], full = M.corner(100, a), cs = full.map((c, i) => ({...c, q: c.q * on[i]})), F = M.net(full), th = small ? 7 : 13, go = ease((x - 7) / .6) * out; board(g, B, small);
    inside(g, B, small, () => {
      const X1 = B.x + B.w, Y0 = B.y; g.save(); g.fillStyle = 'rgba(122,130,150,.13)'; g.fillRect(B.x, B.y, V.ox - B.x, B.h); g.fillRect(V.ox, V.oy, X1 - V.ox, B.h); g.restore(); pen.box(g, V.ox - th, Y0, th, V.oy - Y0 + th, 1, '#9aa4b1'); pen.box(g, V.ox - th, V.oy, X1 - V.ox + th, th, 1, '#9aa4b1');
      /* 판 위의 전위 막대 */
      const bar = (x, y, dx, dy) => { const v = M.volt(cs, x, y), L = clamp(v * (small ? 1.5 : 3), -60, 60), p = at(V, x, y), c = v > 0 ? QC : IC; if (abs(L) > .8) pen.line(g, [p, [p[0] + dx * abs(L), p[1] - dy * abs(L)]], c, small ? 4 : 8); else pen.dot(g, p[0] + dx * 2, p[1] - dy * 2, small ? 2 : 3.4, DC); }; const far = (X1 - V.ox) / V.k; for (let u = 1; u < 9; u += 1) { if (u < 8.6) bar(0, u, 1, 0); } for (let u = 1; u < far; u += 1) bar(u, 0, 0, 1);
      full.forEach((c, i) => { if (on[i] > 0) { const p = at(V, c.x, c.y); bead(g, ...p, r * (.5 + .5 * on[i]), c.q, on[i]); } }); const p = at(V, a, a), k = FL(V); if (go > 0) { g.save(); g.globalAlpha = go; const cl = [IC, IC, QC]; F.each.forEach((f, i) => force(g, p[0], p[1], p[0] + f[0] * k, p[1] - f[1] * k, cl[i], small ? 3 : 5)); force(g, p[0], p[1], p[0] + F.x * k, p[1] - F.y * k, FC, small ? 4.4 : 8); bead(g, ...p, r, 1); pen.chip(g, '8.2 mN', p[0] + (small ? 16 : 30), p[1] + (small ? 16 : 28), small ? 14 : 18, {al: 'left', c: FC}); g.restore(); }
      const say = x < 1.8 || out < 1 ? '두 판 모두 0 V여야 해요' : x < 3.8 ? '세로 판만 0 V' : x < 5.8 ? '둘 다 어긋나요' : '두 판 모두 0 V'; pen.chip(g, say, X1 - (small ? 8 : 16), B.y + B.h - (small ? 15 : 26), px, {al: 'right', c: x >= 5.8 && out === 1 ? DC : C.soft}); [[1, -1, 1], [2, 1, -1], [3, -1, -1]].forEach(([i, sx, sy]) => { if (on[i] > .7) { const q = at(V, sx * a, sy * a); pen.chip(g, i === 3 ? '+100 nC' : '−100 nC', q[0] + (sx > 0 ? r + (small ? 4 : 8) : -r - (small ? 4 : 8)), q[1], px, {al: sx > 0 ? 'left' : 'right', c: i === 3 ? QC : IC, W: w}); } });
    });
  };

  /* ══ 떼어 내는 일 ══ */
  const work = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), px = small ? 13 : 16, r = heart(m, small ? .8 : .85);
    if (ui.work === 1) { const V = view(m, B), d = still ? 9 : key(t, [[0, 5], [1, 5], [4.2, 14], [5.2, 14], [6.2, 5]]), p = at(V, d, 0); board(g, B, small); inside(g, B, small, () => { field(g, m, V, d, 1); slab(g, m, V); crowd(g, m, V, d, 1); rod(g, m, ...p); bead(g, ...p, heart(m), 1); const a = at(V, 5, 0)[0], y = V.oy + (small ? 60 : 110); if (d > 5.3) pen.arrow(g, a, y, p[0], y, DC, small ? 3 : 5); pen.line(g, [[a, V.oy + heart(m) + 4], [a, y + 6]], 'rgba(90,100,110,.5)', 1.3, [3, 4]); pen.chip(g, '? μJ', (a + p[0]) / 2 + (small ? 10 : 16), y + (small ? 15 : 24), px, {c: DC, W: w}); }); return; }
    const [L, R] = split(B, small ? 6 : 16, 1, 1.1), hh = (L.h - (small ? 6 : 12)) / 2, s = still ? 18 : key(t, [[0, 0], [.8, 0], [4.6, 18], [7.2, 18], [8, 0]]);
    [[0, 'two'], [1, 'wall']].forEach(([i, k]) => { const b = {x: L.x, y: L.y + i * (hh + (small ? 6 : 12)), w: L.w, h: hh}; board(g, b, small); inside(g, b, small, () => { const u = b.w / (i ? 52 : 37), cx = i ? b.x + b.w / 2 : b.x + b.w * .12 + 0, y = b.y + hh * .56; let p, q; if (!i) { q = [cx, y]; p = [cx + (10 + s) * u, y]; } else { const e = 5 + s; p = [cx + e * u, y]; q = [cx - e * u, y]; const t2 = small ? 5 : 9; pen.box(g, cx - t2, b.y + (small ? 24 : 40), t2, hh - (small ? 30 : 52), 1, '#9aa4b1'); } pen.line(g, [q, p], 'rgba(120,130,145,.5)', small ? 1.2 : 1.8, [4, 4]); bead(g, ...q, r, -1, i ? .5 : 1); const F = i ? M.pull(100, 5 + s) : -M.force(100, -100, 10 + s), l = F * (small ? 3.4 : 7); force(g, p[0], p[1], p[0] - l, p[1], i ? FC : GREY, small ? 3.4 : 6); bead(g, ...p, r, 1); pen.text(g, i ? (small ? '판: 영상도 물러나요' : '판 앞: 영상도 함께 물러나요') : small ? '−전하가 붙박임' : '−전하가 붙박여 있을 때', b.x + (small ? 8 : 16), b.y + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: i ? FC : C.soft}); }); });
    const H = small ? R.h : min(R.h, 400), y0 = R.y + (R.h - H) / 2, l = R.x + (small ? 24 : 46), rr = R.x + R.w - (small ? 10 : 20), a = y0 + (small ? 32 : 56), b = y0 + H - (small ? 34 : 56), X = v => l + (rr - l) * v / 20, Y = v => b - (b - a) * v / 10; card(g, R.x, y0, R.w, H); pen.text(g, '힘 (mN)', R.x + (small ? 7 : 14), y0 + (small ? 13 : 24), px - (small ? 0 : 1), {al: 'left', halo: 0, w: 600, c: FC}); pen.text(g, small ? '떼어 낸 거리 (cm)' : '떼어 낸 거리 (cm)', rr, y0 + H - (small ? 8 : 15), px - (small ? 0 : 1), {al: 'right', halo: 0, w: 600, c: C.soft});
    const f1 = v => -M.force(100, -100, 10 + v), f2 = v => M.pull(100, 5 + v), fill = (f, c) => { const P = [[X(0), b]]; for (let i = 0; i <= 50; i++) { const v = s * i / 50; P.push([X(v), Y(f(v))]); } P.push([X(s), b]); pen.area(g, P, c); }, cv = (f, c) => pen.line(g, Array.from({length: 81}, (_, i) => [X(i / 4), Y(f(i / 4))]), c, small ? 2.4 : 4); for (const v of [5]) pen.line(g, [[l, Y(v)], [rr, Y(v)]], '#ece8f4', 1.3); if (s > .1) { fill(f1, 'rgba(138,149,161,.3)'); fill(f2, 'rgba(160,58,148,.42)'); } cv(f1, GREY); cv(f2, FC); pen.line(g, [[l, a - 6], [l, b], [rr, b]], '#8b97a2', 1.6); pen.text(g, '9', l - (small ? 5 : 9), Y(9), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); for (const v of [0, 10, 20]) pen.text(g, `${v}`, X(v), b + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft}); pen.chip(g, '끝까지 900 μJ', rr, a + (small ? 4 : 10), px, {al: 'right', c: C.soft}); pen.chip(g, '끝까지 450 μJ', rr, a + (small ? 30 : 48), px, {al: 'right', c: FC});
  };

  /* ══ 금속 공 ══ 공의 가운데가 원점, 전하는 (a, 0) */
  const QQ = 100, S1 = {a: 8, R: 4}, bo = s => M.spot(s.a, s.R), Qo = s => M.image(QQ, s.a, s.R), Go = s => M.grip(QQ, s.a, s.R);
  const ballView = (m, B, o = {}) => { const k = min(B.w / (o.w || 27), B.h / (o.h || 16)); return {ox: B.x + B.w / 2 - (o.cx ?? 5.4) * k, oy: B.y + B.h / 2 + (o.dy || 0) * k, k, B}; };
  const globe = (g, m, V, R, a = 1, o = {}) => {
    const [x, y] = at(V, 0, 0), r = R * V.k, {small} = m; g.save(); g.globalAlpha *= a; const gr = o.earth ?? 1; if (gr < 1 && !o.air) { const yb = V.B.y + V.B.h - (small ? 9 : 18); g.save(); g.globalAlpha *= 1 - gr; pen.line(g, [[x, y + r - 2], [x, yb]], '#a9cddd', small ? 5 : 9); pen.line(g, [[x - 1, y + r], [x - 1, yb]], '#e4f3f9', small ? 1.6 : 3); pen.box(g, x - (small ? 13 : 24), yb - 2, small ? 26 : 48, small ? 5 : 8, 2, '#7d8996'); g.restore(); } if (gr > 0) { g.save(); g.globalAlpha *= gr; const yb = V.B.y + V.B.h - (small ? 18 : 34); pen.line(g, [[x, y + r - 2], [x, yb]], '#4d5b69', small ? 1.6 : 2.6); earth(g, m, x, yb); g.restore(); }
    const c = g.createRadialGradient(x - r * .35, y - r * .4, r * .06, x, y, r * 1.03); c.addColorStop(0, '#f5f7fa'); c.addColorStop(.45, '#c6cdd6'); c.addColorStop(1, '#8b96a4'); pen.dot(g, x, y, r, c); if (o.thin) { pen.dot(g, x, y, r * .97, `rgba(247,246,253,${o.thin})`); ring(g, x, y, r, '#7d8896', small ? 1.6 : 2.6); } g.restore();
  };
  /* 공에 모인 전하: 하나가 5 nC. 밀도대로 앞쪽에 몰린다 */
  const skins = (a, R) => keep('s' + a.toFixed(1) + '/' + R.toFixed(1), () => { const n = 160, C1 = [0]; for (let i = 0; i < n; i++) C1.push(C1[i] - M.skin(1, a, R, PI * (i + .5) / n)); return u => { const z = u * C1[n]; let i = 1; while (i < n && C1[i] < z) i++; return PI * (i - 1 + (z - C1[i - 1]) / (C1[i] - C1[i - 1])) / n; }; });
  const coat = (g, m, V, a, R, al = 1) => { const q = 10 * R / a, N = Math.ceil(q - 1e-6), f = skins(a, R), r = m.small ? 3.3 : 5.8; for (let i = 0; i < N; i++) { const th = f((i + .5) / N), k = i === N - 1 ? q - N + 1 : 1; for (const s of [1, -1]) bead(g, ...at(V, (R - .02) * cos(th), s * R * sin(th)), r * (.5 + .5 * k), -1, al * min(1, k * 1.4)); } };
  const web = (g, m, V, a, R, o = {}) => round2(a, R).forEach((P, i) => run(g, m, P.map(([x, y]) => at(V, x, y)), o.two ? (P.hit ? LINE : '#d08a4a') : LINE, m.t, {ph: (i * 7 % 24) / 24, grow: o.grow}));
  const hero = (g, m, V, a, t) => { const p = at(V, a, 0), r = heart(m); bead(g, ...p, r, 1); if (t !== 0) pen.chip(g, t || '+100 nC', p[0], p[1] - r - (m.small ? 12 : 19), m.small ? 13 : 16, {c: QC, W: m.w}); return p; };
  const DROP2 = M.fall(x => .62 * M.grip(QQ, max(4.3, x), 4), 8, 4.75), drop2 = t => DROP2[clamp(floor(t * 60), 0, DROP2.length - 1)];

  const sphere = {
    k: '금속 공', nick: '금속 공과 영상', s: S1, b: S1, act: 'a', cols: '1.15fr 1.1fr 1.2fr',
    n: {
      a: {i: 1, at: [0, 0], n: '가운데까지 거리 a', u: 'cm', d: 1, fmt: x => trim(x, 1), min: 7, max: 18, step: .5, x0: 7, c: DC},
      R: {i: 1, at: [0, 1], n: '공의 반지름 R', u: 'cm', d: 1, fmt: x => trim(x, 1), min: 1, max: 6, step: .5, x0: 0, c: '#5b6875'},
      b: {at: [1, 0], n: '영상의 자리', u: 'cm', d: 1, fmt: x => trim(x, 1), c: RC, f: bo, lo: () => 0, hi: () => 5.4, e: s => `${tint('#5b6875', `(${trim(s.R, 1)} cm)`)}² ÷ ${tint(DC, trim(s.a, 1) + ' cm')}`},
      Q: {at: [1, 1], n: '영상 전하 = 모인 전하', u: 'nC', fmt: x => num(x), c: IC, f: Qo, lo: () => -90, hi: () => 0, e: s => `−100 × ${trim(s.R, 1)} ÷ ${trim(s.a, 1)}`},
      F: {at: [2, .5], n: '공이 당기는 힘', u: 'mN', d: 1, fmt: x => trim(x, x < 1 ? 2 : 1), c: FC, f: Go, lo: () => 0, hi: s => max(4, M.grip(QQ, 7, s.R)) * 1.05, e: s => `k × ${tint(QC, '100')} × ${tint(IC, num(-Qo(s)))} ÷ ${tint(RC, `(${trim(s.a - bo(s), 1)} cm)`)}²`},
    },
    l: [['a', 'b', '다가오면 마중 나와요'], ['R', 'b'], ['a', 'Q'], ['R', 'Q', '공이 클수록 많이'], ['b', 'F', '둘 사이가 a − R²/a'], ['Q', 'F']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '땅에 이은 금속 공에는<br>전하가 얼마나 모일까요?', p: '반지름 4 cm인 공의 가운데에서 8 cm 떨어진 곳에 +100 nC을 가져가요. 아주 넓은 판에는 꼭 −100 nC이 모였어요.',
        s: S1, show: [], fix: 1, ui: {come: 1}, ask: ['꼭 −100 nC', '−100 nC보다 적게', '−100 nC보다 많이'],
        a: {h: '반은 공을 비켜 가서<br>−50 nC만 모여요', show: ['Q'], ui: {web: 1}, p: ['판은 끝없이 넓어서 선을 모두 받았어요. 공은 작아서 선 24개 가운데 12개만 꽂히고 나머지는 멀리 가 버려요.', '맞아요. 전하에서 나온 선 24개 가운데 12개만 공에 꽂혀요. 나머지는 공을 비켜 멀리 가요.', '꽂히는 선은 나온 선보다 많을 수 없어요. 24개 가운데 12개만 공에 꽂히고 나머지는 멀리 가요.']},
        go: '영상은 어디에 있을까요?',
      },
      {
        k: '0 V', h: '−50 nC을 딱 맞는 곳에 두면<br>겉면이 어디나 0 V예요', p: '가운데에서 2 cm인 자리예요. 공 겉면 어디에서 재어도 +100 nC까지의 거리가 −50 nC까지의 2배예요. 전하도 2배, 거리도 2배라서 전위가 지워져요. 땅에 이은 공과 둘레가 같으니 이것이 영상 전하예요.',
        s: S1, show: ['b', 'Q'], lit: ['b', 'Q'], fix: 1, ui: {lap: 1},
      },
      {
        k: '마중', h: '전하가 다가오면<br>영상도 마중 나와요', p: '영상의 자리는 R²/a, 크기는 R/a배예요. 멀리 있으면 영상이 한가운데에 작게 숨어 있어요. 다가올수록 겉면 쪽으로 나오며 커지고, 모인 전하도 앞쪽에 몰려요.',
        s: S1, show: ['b', 'Q'], lit: ['a', 'b', 'Q'], fix: 1, ui: {meet: 1},
      },
      {
        k: '합치기', h: '6 cm 앞의 −50 nC이<br>12.5 mN으로 당겨요', p: '영상이 2 cm 자리에 있으니 둘 사이는 8 − 2 = 6 cm예요. 9×10⁹ × 10⁻⁷ × 5×10⁻⁸ ÷ 0.06² = 12.5 mN이에요. 놓으면 다가갈수록 영상이 커지고 가까워져서 힘이 가파르게 세져요.',
        s: S1, lit: ['b', 'Q', 'F'], fix: 1, ui: {grip: 1},
      },
      {
        k: '떠 있는 공', h: '땅에 잇지 않은 공은<br>약하게 당겨져요', p: '처음부터 떠 있던 공은 전하가 드나들 길이 없어서 합이 0이에요. 그래서 한가운데에 +50 nC을 하나 더 둬요. 겉면의 전위는 여전히 고르고, 12.5 mN에서 7 mN을 뺀 5.5 mN으로 당겨져요.',
        s: S1, show: ['b', 'Q', 'F'], lit: [], fix: 1, ui: {loose: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `−${num(-Qo(s))} nC이 모여서<br>${trim(Go(s), Go(s) < 1 ? 2 : 1)} mN으로 당겨요`, p: '전하를 끌고 공의 크기도 바꿔 보세요. 공이 커지고 전하가 바짝 붙을수록 넓은 판을 닮아 가요. <b>q′ = −qR/a, b = R²/a</b>',
        s: {a: 9, R: 5}, b: S1, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '공에 −25 nC만 모이게<br>전하를 놓아 보세요', p: '공의 반지름은 3 cm, 전하는 +100 nC이에요. 전하를 끌거나 거리 막대로 자리를 정하세요.',
            s: {a: 8, R: 3}, b: {a: 8, R: 3}, show: [], fix: ['R'], ui: {free: 1, k: 1, hide: 1}, btn: '확인', after: {hide: 0},
            ok: ({s}) => abs(s.a - 12) < .01, yes: '맞았어요. 12 cm예요', yp: '모이는 전하는 100 × R/a예요. 3/a가 4분의 1이 되려면 a = 12 cm예요. 겉면에서 재면 9 cm 앞이에요.',
            no: ({s}) => `여기서는 −${num(-Qo(s))} nC이 모여요. ${abs(s.a - 9) < .01 ? '거리는 겉면이 아니라 공의 가운데에서 재요.' : '선이 공에 꽂히는 비율은 반지름과 거리로 정해져요.'}`,
          },
          {
            h: '반지름 6 cm인 공의 가운데에서<br>9 cm 앞이면 힘은 얼마일까요?', p: '공은 땅에 이어져 있고 전하는 +100 nC이에요. 영상의 자리와 크기를 먼저 구해 보세요. 100 nC 둘이 1 cm 떨어져 있으면 900 mN이에요.',
            s: {a: 9, R: 6}, show: [], lit: [], keep: 1, fix: 1, ui: {calc: 1}, after: {calc: 2}, then: m => { m.t = 0; }, ask: ['7.4 mN', '24 mN', '36 mN'], ok: 1,
            yes: '맞았어요. 24 mN이에요', yp: '영상은 36 ÷ 9 = 4 cm 자리에 −100 × 6/9 = −66.7 nC이에요. 둘 사이는 5 cm라서 900 × 0.667 ÷ 25 = 24 mN이에요.',
            why: ['모인 전하가 공의 한가운데에 있다고 본 값이에요. 전하는 앞쪽에 몰려 있지 않을까요?', '', '자리는 맞게 구했어요. 그런데 공에 100 nC이 다 모일까요?'],
          },
          {
            h: '5 cm 앞에 둔 채로 공이<br>끝없이 커지면 힘은 어떻게 될까요?', p: '공의 겉면에서 전하까지는 늘 5 cm이고 전하는 +100 nC이에요. 반지름만 점점 커져요.',
            s: {a: 9, R: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {grow: 1}, after: {grow: 2}, then: m => { m.t = 0; }, ask: ['끝없이 세진다', '36 mN에 가까워진다', '9 mN에 가까워진다'], ok: 2,
            yes: '맞았어요. 9 mN에 가까워져요', yp: '아주 큰 공은 5 cm 앞에서 보면 넓은 판이에요. 모이는 전하는 −100 nC에, 영상까지의 거리는 2 × 5 = 10 cm에 가까워져서 판에서 구한 9 mN이 돼요.',
            why: ['공이 커져도 모이는 전하는 −100 nC을 넘을 수 없어요. 영상까지의 거리는 어떻게 될까요?', '영상이 겉면에 붙어 있다고 본 값이에요. 판에서는 영상이 얼마나 뒤에 있었나요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const V = ballView(m, stage(m)); return [{id: 'a', x: V.ox + m.s.a * V.k, y: V.oy, r: 36}]; },
    pull(m, id, x) { const V = ballView(m, stage(m)); m.mem.own = 1; m.set({a: clamp(round((x - V.ox) / V.k * 2) / 2, 7, 18)}, 'a'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.lap) lap(g, w, h, m); else if (ui.grow) grow(g, w, h, m); else ballScene(g, w, h, m); },
  };
  const FB = V => V.k * .33;
  const inner = (g, m, V, a, R, o = {}) => { const b = at(V, M.spot(a, R), 0), q = R / a; bead(g, ...b, heart(m) * (.55 + .5 * q), -1, o.a ?? 1); return b; };
  const ballScene = (g, w, h, m) => {
    const {small, ui, s, t} = m, B = stage(m), V = ballView(m, B), px = small ? 13 : 16, r = heart(m), {R} = s, c = at(V, 0, 0); board(g, B, small);
    inside(g, B, small, () => {
      if (ui.come) { const a = still ? 8 : key(t, [[0, 18], [2.6, 8], [5.6, 8], [6.8, 18]]), p = at(V, a, 0); globe(g, m, V, R); rod(g, m, ...p); hero(g, m, V, a); pen.text(g, '?', ...c, small ? 30 : 56, {c: IC, w: 600, halo: small ? 5 : 8}); return; }
      if (ui.web) { const k = still ? 1 : clamp((t - .2) / 1.8, 0, 1); web(g, m, V, s.a, R, {two: 1, grow: k}); globe(g, m, V, R); if (k > .5) coat(g, m, V, s.a, R, ease((k - .5) * 2)); hero(g, m, V, s.a, 0); if (k === 1) { pen.chip(g, small ? '비켜 간 12개' : '비켜 간 선 12개', B.x + B.w - (small ? 8 : 16), B.y + (small ? 15 : 24), px, {al: 'right', c: C.orangeT}); pen.chip(g, small ? '꽂힌 12개' : '공에 꽂힌 선 12개', B.x + (small ? 8 : 16), B.y + (small ? 15 : 24), px, {al: 'left', c: '#5f3da3'}); } return; }
      if (ui.meet) { const a = still || m.mem.own ? s.a : key(t, [[0, 17], [1, 17], [3.6, 8], [6.4, 8], [8.6, 17]]), q = -M.image(QQ, a, R), b = M.spot(a, R); globe(g, m, V, R, 1, {thin: .72}); coat(g, m, V, a, R); const z = inner(g, m, V, a, R); hero(g, m, V, a); const y = c[1] + R * V.k + (small ? 12 : 26), e = at(V, a, 0); pen.line(g, [[c[0], c[1]], [c[0], y + 4]], 'rgba(90,100,110,.45)', 1.2, [3, 4]); pen.line(g, [[z[0], z[1] + r], [z[0], y + 4]], 'rgba(90,100,110,.45)', 1.2, [3, 4]); if (z[0] - c[0] > 4) pen.span(g, c[0], y, z[0], y, RC, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `영상 −${num(q)} nC, ${num(b, 1)} cm 자리`, c[0] + (small ? 8 : 20), y + (small ? 16 : 24), px, {al: 'left', c: IC, W: w}); pen.line(g, [[e[0], e[1] + r + 3], [e[0], e[1] + (small ? 24 : 44)]], 'rgba(90,100,110,.45)', 1.2, [3, 4]); pen.chip(g, `a = ${num(a, 1)} cm`, e[0], e[1] + (small ? 30 : 52), px, {c: DC, W: w}); return; }
      if (ui.grip) { const T = 5.4, x = still ? .5 : t % T, u = max(0, x - 2.4), a = drop2(u), al = still ? 1 : min(1, x / .4, (T - x) / .4), p = at(V, a, 0), F = M.grip(QQ, a, R); g.save(); g.globalAlpha = al; globe(g, m, V, R, 1, {thin: .72}); coat(g, m, V, a, R); const b = inner(g, m, V, a, R), L = min(F * FB(V), (a - R) * V.k - r * .3); hero(g, m, V, a, 0); force(g, p[0] - r * .3, p[1], p[0] - r * .3 - max(L, small ? 12 : 20), p[1], FC, small ? 4.4 : 8); bead(g, ...p, r, 1); if (x < 2.7) { const y = c[1] + R * V.k + (small ? 10 : 22); for (const q of [b, p]) pen.line(g, [[q[0], q[1] + r + 2], [q[0], y + 4]], 'rgba(90,100,110,.45)', 1.2, [3, 4]); span(g, m, b[0], p[0], y, '6 cm', RC); pen.chip(g, '12.5 mN', p[0] - L * .2, p[1] - r - (small ? 13 : 22), small ? 14 : 19, {c: FC, W: w}); } g.restore(); note(g, m, '놓은 뒤는 느린 화면', B.x + B.w - (small ? 8 : 16), B.y + (small ? 13 : 22), 'right'); return; }
      if (ui.loose) { const T = 11, x = still ? 8 : t % T, a = still ? 8 : key(x, [[0, 8], [3, 8], [4, 18], [5, 18], [6, 8], [9.8, 8], [10.5, 18], [11, 8]]), free = x > 4.5 && x < 10.55 ? 1 : 0, e = still ? 0 : x < 4.1 ? 1 : x < 4.6 ? 1 - ease((x - 4.1) / .5) : x < 10.5 ? 0 : ease((x - 10.5) / .4), near = a < 8.3, p = at(V, a, 0), f1 = M.force(QQ, M.image(QQ, a, R), a - M.spot(a, R)), f2 = M.force(QQ, QQ * R / a, a); globe(g, m, V, R, 1, {thin: .72, earth: e}); if (free) for (let i = 0; i < 10; i++) { const th = 2 * PI * (i + .5) / 10; bead(g, ...at(V, (R - .75) * cos(th), (R - .75) * sin(th)), (small ? 3.3 : 5.8) * (.5 + R / a), 1, .9 * clamp((18 - a) / 4, 0, 1)); } coat(g, m, V, a, R, free ? clamp((18 - a) / 4, .25, 1) : 1); inner(g, m, V, a, R); if (free) bead(g, ...c, r * (.55 + .5 * R / a), 1); const k = FB(V), y = p[1]; if (free) { force(g, p[0], y, p[0] + f2 * k, y, 'rgba(194,58,43,.55)', small ? 3.4 : 6); force(g, p[0], y, p[0] + f1 * k, y, 'rgba(35,96,196,.5)', small ? 3.4 : 6); } force(g, p[0], y, p[0] + (f1 + (free ? f2 : 0)) * k, y, FC, small ? 4.4 : 8); bead(g, ...p, r, 1); pen.chip(g, free ? '땅에 잇지 않은 공' : '땅에 이은 공', B.x + (small ? 8 : 16), B.y + (small ? 15 : 24), px, {al: 'left', c: '#4b5967'}); if (near) { const Y = y - r - (small ? 13 : 22); pen.chip(g, free ? '5.5 mN' : '12.5 mN', p[0], Y, small ? 14 : 19, {c: FC}); if (free) { const X = p[0] + (small ? 30 : 62); pen.chip(g, small ? '영상 12.5' : '영상이 당김 12.5 mN', X, y + (small ? 27 : 46), px, {al: 'left', c: IC, W: w}); pen.chip(g, small ? '가운데 7.0' : '가운데가 밂 7.0 mN', X, y + (small ? 54 : 82), px, {al: 'left', c: QC, W: w}); } } return; }
      if (ui.calc) { const on = ui.calc === 2; web(g, m, V, s.a, R); globe(g, m, V, R, 1, {thin: on ? .72 : 0}); const k = on ? (still ? 1 : ease((t - .2) / .7)) : 0, p = at(V, s.a, 0), y = c[1] + (small ? 34 : 66); if (on) { coat(g, m, V, s.a, R, k); const b = inner(g, m, V, s.a, R, {a: k}); pen.chip(g, '−66.7 nC', b[0] - (small ? 12 : 20), b[1], px, {al: 'right', c: IC}); span(g, m, b[0], p[0], y, '5 cm', RC); const j = still ? 1 : .86 + .14 * sin(t * 3); force(g, p[0], p[1], p[0] + (small ? -42 : -84) * k * j, p[1], FC, small ? 4.4 : 8); pen.chip(g, '24 mN', p[0] + (small ? 2 : 4), p[1] - r - (small ? 13 : 22), small ? 14 : 19, {c: FC}); } else { pen.dot(g, ...c, small ? 2.6 : 4, C.ink); span(g, m, c[0], p[0], y, '9 cm', DC); const a = -2.3, q = [c[0] + cos(a) * R * V.k, c[1] + sin(a) * R * V.k]; pen.line(g, [c, q], '#5b6875', small ? 1.8 : 2.8); pen.chip(g, '6 cm', (c[0] + q[0]) / 2, (c[1] + q[1]) / 2, px, {c: '#4b5967'}); } bead(g, ...p, r, 1); return; }
      const p = at(V, s.a, 0), F = Go(s); web(g, m, V, s.a, R); strip(g, m, B); globe(g, m, V, R, 1, {thin: ui.hide ? 0 : .72}); if (ui.hide) pen.text(g, '? nC', ...c, px + 3, {c: IC, w: 600}); else { coat(g, m, V, s.a, R); inner(g, m, V, s.a, R); const L = min(F * FB(V), (s.a - R) * V.k - r * .6); force(g, p[0] - r * .4, p[1], p[0] - r * .4 - L, p[1], FC, small ? 4.4 : 8); pen.chip(g, `${trim(F, F < 1 ? 2 : 1)} mN`, p[0], p[1] - r - (small ? 15 : 24), small ? 14 : 19, {c: FC, W: w}); } bead(g, ...p, r, 1); ring(g, ...p, r + (small ? 4 : 6), m.hot === 'a' || m.hold === 'a' ? FC : 'rgba(160,58,148,.45)', small ? 1.6 : 2.4); for (const e of ui.hide ? [-1, 1] : [1]) { const X = p[0] + e * (r + (small ? 10 : 16)), z = small ? 4 : 6; pen.area(g, [[X + e * z, p[1]], [X, p[1] - z], [X, p[1] + z]], FC); } const y = B.y + B.h - (small ? 31 : 52); pen.line(g, [[p[0], p[1] + r + 4], [p[0], y + 5]], 'rgba(90,100,110,.4)', 1.2, [3, 4]); span(g, m, c[0], p[0], y, `a = ${trim(s.a, 1)} cm`, DC);
    });
  };
  /* ══ 겉면을 따라 한 바퀴 ══ 두 거리의 비가 늘 2 : 1 */
  const lap = (g, w, h, m) => {
    const {small, t, s} = m, B = stage(m), [L, R] = split(B, small ? 6 : 16, small ? 1.45 : 1.6, 1), V = ballView(m, L, {w: 16.5, h: 11.5, cx: 2.6}), r = heart(m), px = small ? 13 : 16, th = still ? 1.1 : t * .8, P0 = [s.R * cos(th), s.R * sin(th)], P = at(V, ...P0), a = at(V, s.a, 0), b = at(V, bo(s), 0), da = hypot(P0[0] - s.a, P0[1]), db = hypot(P0[0] - bo(s), P0[1]); board(g, L, small);
    inside(g, L, small, () => { globe(g, m, V, s.R, 1, {thin: .8, earth: 0, air: 1}); ring(g, ...at(V, 0, 0), s.R * V.k, DC, small ? 2 : 3.2); pen.line(g, [P, a], QC, small ? 2.4 : 4); pen.line(g, [P, b], IC, small ? 2.4 : 4); bead(g, ...a, r, 1); bead(g, ...b, r * .85, -1); pen.dot(g, ...P, small ? 6 : 9.5, '#fff'); pen.dot(g, ...P, small ? 4.4 : 7, DC); pen.chip(g, small ? '+100' : '+100 nC', a[0], a[1] + r + (small ? 13 : 20), px, {c: QC}); pen.chip(g, small ? '−50' : '−50 nC', b[0] - (small ? 4 : 10), b[1] + r + (small ? 11 : 18), px, {c: IC}); });
    const H = small ? R.h : min(R.h, 360), y0 = R.y + (R.h - H) / 2, l = R.x + (small ? 9 : 20), W = R.w - (small ? 18 : 40), k = W / 13; card(g, R.x, y0, R.w, H); pen.text(g, small ? 'P에서 거리' : '겉면의 점에서 거리', R.x + R.w / 2, y0 + (small ? 15 : 26), px, {halo: 0, w: 600}); [[.3, da, QC, small ? '+100' : '+100 nC까지'], [.53, db, IC, small ? '−50' : '−50 nC까지']].forEach(([f, d, c, n]) => { const y = y0 + H * f; pen.text(g, n, l, y - (small ? 13 : 21), px, {al: 'left', halo: 0, c}); pen.text(g, `${num(d, 1)} cm`, l + W, y - (small ? 13 : 21), px, {al: 'right', halo: 0, w: 600, c}); pen.box(g, l, y - (small ? 3 : 5), d * k, small ? 9 : 15, 2, c); });
    pen.line(g, [[l, y0 + H * .66], [l + W, y0 + H * .66]], '#dcd6ea', 1.4); pen.text(g, '늘 2 : 1', R.x + R.w / 2, y0 + H * .755, px + (small ? 1 : 4), {halo: 0, w: 600}); pen.text(g, small ? '전위의 합 0' : '그래서 전위의 합은 0', R.x + R.w / 2, y0 + H * .89, px, {halo: 0, w: 600, c: DC});
  };
  /* ══ 점점 커지는 공 ══ 전하는 겉면에서 늘 5 cm */
  const grow = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), on = ui.grow === 2, k = min(B.w / 24, B.h / 15), x1 = B.x + B.w * .6, oy = B.y + B.h * .46, e = still ? 1 : key(t, [[0, 0], [1, 0], [5, 1], [7.6, 1], [8.6, 0]]), R = 4 * pow(60, e), F = M.grip(QQ, R + 5, R), V = {ox: x1 - R * k, oy, k, B}, r = heart(m), p = [x1 + 5 * k, oy], px = small ? 13 : 16; board(g, B, small);
    inside(g, B, small, () => { const c = g.createLinearGradient(x1 - min(R * 2 * k, 320), 0, x1, 0); c.addColorStop(0, '#a3adb9'); c.addColorStop(.6, '#cfd6de'); c.addColorStop(1, '#97a2af'); pen.dot(g, V.ox, oy, R * k, c); ring(g, V.ox, oy, R * k, '#7d8896', small ? 1.6 : 2.6); const f = skins(R + 5, R), n = 13; if (on) for (let i = 0; i < n; i++) for (const s of [1, -1]) { const th = f((i + .5) / n), q = [V.ox + R * k * cos(th), oy - s * R * k * sin(th)]; if (q[0] > B.x - 20 && abs(q[1] - oy) < B.h) bead(g, ...q, small ? 3.3 : 5.8, -1); }
      if (on) { const a = R + 5, b = V.ox + M.spot(a, R) * k; bead(g, b, oy, r * .85, -1, .6); force(g, p[0], oy, p[0] - F * k * .36, oy, FC, small ? 4.4 : 8); pen.chip(g, `${num(F, 1)} mN`, p[0], oy - r - (small ? 14 : 22), small ? 14 : 19, {c: FC, W: w}); } else pen.chip(g, '? mN', p[0], oy - r - (small ? 14 : 22), small ? 14 : 19, {c: FC, W: w}); bead(g, ...p, r, 1); const y = oy + (small ? 34 : 64); pen.line(g, [[p[0], oy + r + 3], [p[0], y + 5]], 'rgba(90,100,110,.4)', 1.2, [3, 4]); span(g, m, x1, p[0], y, '5 cm', DC); pen.chip(g, R < 100 ? `반지름 ${num(R)} cm` : `반지름 ${num(R / 100, 1)} m`, B.x + (small ? 8 : 16), B.y + (small ? 15 : 24), px, {al: 'left', c: '#4b5967'}); });
  };
  Flow.add('X21-02', {parts: [plate, sphere]});
})();
