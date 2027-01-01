/* X22-01 유전체의 경계: ① 공기에서 유전체로 비스듬히 들어간 전기장. 나란한 조각은 그대로, 수직인 조각은 κ분의 1이라 법선에서 멀어진다 ② 옆으로 · 겹쳐 반만 채운 축전기. 옆으로는 E 가, 겹치면 D 가 같다.
   전기력선은 세기만큼 촘촘하게 그리고, 유전체로 이어지지 못한 선은 겉면의 분극 전하에서 끝난다. 계산은 X22-01-model.js (kV/m, 도) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X22_01;
  const {min, max, abs, round, floor, PI, cos, sin, tan, pow, sqrt, hypot, atan2} = Math, D2 = PI / 180;
  const IC = '#6a48b8', KC = '#2a7f86', PC = C.green, NC = C.orangeT, TC = C.plum, LINE = '#8a68cf', DLINE = '#3f8f95', GREY = '#8a95a1', GLASS = '#e6edf8';
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e5def5', '#f6f3fc');
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const sign = (g, x, y, r, q, c = '#fff') => { const w = max(1.3, r * .42); pen.line(g, [[x - r, y], [x + r, y]], c, w); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], c, w); };
  const bead = (g, x, y, r, q, a = 1) => { if (a <= 0 || !q) return; g.save(); g.globalAlpha *= a; const c = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r * 1.05); c.addColorStop(0, q > 0 ? '#f08a78' : '#7aa6e4'); c.addColorStop(1, q > 0 ? '#c93f2c' : '#245cac'); pen.dot(g, x, y, r + max(1, r * .1), 'rgba(255,255,255,.92)'); pen.dot(g, x, y, r, c); sign(g, x, y, r * .5, q); g.restore(); };
  const force = (g, x, y, X, Y, c, w = 6) => { const L = hypot(X - x, Y - y); if (L < 4) return; const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)]; pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.2); pen.area(g, P, c); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 4); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 20)}; };
  const split = (B, gap, ...q) => { const W = B.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = B.x; return q.map(k => { const b = {x, y: B.y, w: W * k / sum, h: B.h}; x += b.w + gap; return b; }); };
  const inside = (g, B, small, f) => { g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, small ? 8 : 14); g.clip(); f(); g.restore(); };
  const board = (g, B, small) => { card(g, B.x, B.y, B.w, B.h, small ? 8 : 14); };
  const heart = (m, k = 1) => (m.small ? 9.5 : 16) * k;
  const note = (g, m, t, x, y, al = 'left') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  const run = (g, m, P, c, t, o = {}) => {
    if (P.length < 2) return; const {small} = m, grow = o.grow ?? 1, cut = [0]; for (let i = 1; i < P.length; i++) cut.push(cut[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = cut[cut.length - 1], top = L * grow; let Q = P; if (grow < 1) { Q = []; for (let i = 0; i < P.length && cut[i] <= top; i++) Q.push(P[i]); if (Q.length < 2) return; }
    pen.line(g, Q, c, o.w || (small ? 1.4 : 2.1)); const gap = small ? 62 : 105, r = small ? 4.2 : 6.6, f = still ? .5 : (t * .32 + (o.ph || 0)) % 1; let i = 1; for (let s = gap * f; s < top; s += gap) { while (i < cut.length - 1 && cut[i] < s) i++; const k = min(1, (s - (o.skip ?? (small ? 12 : 22))) / 14, (L - s) / 12); if (k <= .1) continue; const a = atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), u = (s - cut[i - 1]) / (cut[i] - cut[i - 1] || 1), x = mix(P[i - 1][0], P[i][0], u), y = mix(P[i - 1][1], P[i][1], u), z = r * k; pen.area(g, [[x + cos(a) * z, y + sin(a) * z], [x + cos(a + 2.45) * z, y + sin(a + 2.45) * z], [x + cos(a - 2.45) * z, y + sin(a - 2.45) * z]], c); }
  };
  const span = (g, m, a, b, y, t, c, o = {}) => { const {small} = m; pen.span(g, a, y, b, y, c, small ? 2 : 3, small ? 4 : 6); if (t) pen.chip(g, t, mix(a, b, o.f ?? .5), y + (o.dy ?? (small ? 14 : 21)), small ? 13 : 16, {c, W: m.w}); };

  /* ══ 경계 하나 ══ 위는 공기, 아래는 유전체. 겉면의 높이 ys */
  const PHONE = 24, WIDE = 42, pitch = m => (m.small ? PHONE : WIDE);
  const ground = (g, m, B, ys, o = {}) => { const {small} = m; pen.box(g, B.x, ys, B.w, B.y + B.h - ys, 0, o.c || GLASS); pen.line(g, [[B.x, ys], [B.x + B.w, ys]], KC, small ? 1.6 : 2.6); };
  const names = (g, m, B, k, o = {}) => { const {small} = m, px = small ? 13 : 16, x = B.x + B.w - (small ? 8 : 16); pen.chip(g, '공기', x, B.y + (small ? 15 : 24), px, {al: 'right', c: '#5b6875'}); pen.chip(g, k == null ? '유전체' : `유전체 κ = ${trim(k, 1)}`, x, B.y + B.h - (small ? 15 : 24), px, {al: 'right', c: KC}); };
  /* 전기력선. 겉면에서 만나는 자리는 고른 간격. 아래로는 κ개 가운데 하나만 이어지고 나머지는 −전하에서 끝난다 */
  const rays = (g, m, B, ys, th, k, o = {}) => {
    const {small, t} = m, s = o.s || pitch(m), t2 = o.t2 ?? M.turn(th, k), hu = ys - B.y, hl = B.y + B.h - ys, T1 = tan(th * D2), T2 = tan(t2 * D2), lo = max(hl * T2 * -1, -1300), N0 = Math.ceil(lo / s), N1 = Math.ceil((B.w + hu * T1) / s), r = small ? 3.4 : 6, ends = [];
    g.save(); g.globalAlpha *= o.a ?? 1;
    for (let j = N0; j < N1; j++) {
      const x = B.x + s * (j + .5), on = o.all || M.goes(j + 400, k), P = []; if (o.up !== 0) P.push([x - hu * T1, B.y], [x, ys]); else P.push([x, ys]);
      if (o.down !== 0 && on) { const l = min(hl, 1400 / max(T2, 1)); P.push([x + l * T2, ys + l]); } if (P.length < 2) { if (o.down !== 0 && !on) ends.push(x); continue; }
      run(g, m, P, o.c || LINE, t, {ph: ((j + 400) * 7 % 24) / 24, skip: 4}); if (!on) ends.push(x);
    }
    g.restore(); if (o.beads !== 0) for (const x of ends) if (x > B.x - 9 && x < B.x + B.w + 9) bead(g, x, ys + r + 1, r, -1, o.q ?? 1);
  };
  const arc = (g, x, y, r, a, b, c, w) => { g.beginPath(); g.arc(x, y, r, min(a, b), max(a, b)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  /* E₁ 과 E₂ 의 두 조각. u: 조각이 경계를 넘어간 정도(0~1), v: E₂ 가 나타난 정도 */
  const pieces = (g, m, O, L, th, k, o = {}) => {
    const {small} = m, b = M.bend(1, th, k), px = small ? 13 : 16, W = small ? 4.2 : 7.4, [x, y] = O, X = x - L * b.p, Y = y - L * b.n1, u = o.u ?? 1, v = o.v ?? 1, lab = o.lab || [], R = (small ? 27 : 46);
    pen.line(g, [[x, y - L * max(.5, b.n1) - (small ? 12 : 22)], [x, y + L * max(.5, b.n2) + (small ? 12 : 22)]], '#7d8896', small ? 1.2 : 1.8, [5, 5]);
    if (b.p > .02) force(g, X, Y, x, Y, PC, W * .8); force(g, x, Y, x, y, NC, W * .8);
    if (o.hit !== 0) { force(g, X, Y, x, y, IC, W); }
    if (u > 0) { const q = mix(1, 1 / k, ease((u - .35) / .65)), z = ease(u / .6), ny = mix(Y, y, z), nl = L * b.n1 * q, py = mix(Y, y + L * b.n2, z), px0 = mix(X, x, z); g.save(); g.globalAlpha *= min(1, u * 5); force(g, x, ny, x, ny + nl, NC, W * .8); if (b.p > .02) force(g, px0, py, px0 + L * b.p, py, PC, W * .8); g.restore(); }
    if (v > 0) { g.save(); g.globalAlpha *= v; force(g, x, y, x + L * b.p, y + L * b.n2, TC, W); g.restore(); }
    const a1 = atan2(-b.n1, -b.p), a2 = atan2(b.n2, b.p); if (th > 1) arc(g, x, y, R, a1, -PI / 2, IC, small ? 1.6 : 2.4); if (v > .5 && th > 1) arc(g, x, y, R * .8, a2, PI / 2, TC, small ? 1.6 : 2.4);
    const C1 = (t, X, Y, c, al = 'center') => t && pen.chip(g, t, X, Y, px, {c, al, W: m.w});
    C1(lab[0], (X + x) / 2 + (o.k ? (small ? 7 : 12) : 0), Y - (o.k ? (small ? 21 : 32) : (small ? 13 : 20)), PC); C1(lab[1], x + (small ? 9 : 16), (Y + y) / 2, NC, 'left'); if (v > .5) { C1(lab[2], x + L * b.p / 2, y + L * b.n2 + (small ? 15 : 22), PC); C1(lab[3], x - (small ? 9 : 16), y + max(L * b.n2 / 2, small ? 12 : 17), NC, 'right'); C1(lab[5], x + L * b.p + (small ? 9 : 16), y + L * b.n2, TC, 'left'); } C1(lab[4], X - (small ? 8 : 14), Y + (small ? 2 : 4), IC, 'right');
  };
  /* 유전체의 분자: u 만큼 −는 위로, +는 아래로 벌어진다 */
  const cells = (g, m, B, ys, u, x0, s, n) => { const {small} = m, v = small ? 27 : 46, r = small ? 5 : 8.6; for (let j = 0; ys + v * (j + .8) + r < B.y + B.h - (small ? 26 : 44); j++) for (let i = -1; i < n; i++) { const x = x0 + (i + .5) * s, y = ys + v * (j + .8), d = r * .78 * u; pen.dot(g, x, y - d, r, `rgba(36,92,172,${.16 + .2 * u})`); pen.dot(g, x, y + d, r, `rgba(201,63,44,${.16 + .2 * u})`); if (u > .5) { sign(g, x, y - d, r * .42, -1, '#245cac'); sign(g, x, y + d, r * .42, 1, '#b23a28'); } } };
  const bars = (g, m, R, px) => (x, w, v, k, c, t, y0, o = {}) => { const y = y0 - v * k; pen.box(g, x, min(y, y0), w, max(1.5, abs(v * k)), 2, c); if (t) pen.text(g, t, x + w / 2, v < 0 ? y + (m.small ? 11 : 16) : y - (m.small ? 10 : 15), px, {halo: 0, w: 600, c: o.tc || c}); };

  const E1 = 10, S0 = {i: 45, k: 2}, bn = s => M.bend(E1, s.i, s.k), deg = x => num(x) + '°', d1 = x => num(x, 1);
  const edge = {
    k: '꺾이는 선', nick: '꺾이는 전기력선', s: S0, b: S0, act: 'i', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      i: {i: 1, at: [0, 0], n: '들어오는 각 θ₁', u: '°', min: 0, max: 80, step: 5, c: IC, tag: () => ''},
      k: {i: 1, at: [0, 1], n: '유전 상수 κ', u: '', d: 1, fmt: x => trim(x, 1), min: 1, max: 10, step: .5, x0: 0, c: KC},
      P: {at: [1, 0], n: '나란한 조각', u: 'kV/m', d: 1, fmt: x => num(x, 1), c: PC, f: s => bn(s).p, lo: () => 0, hi: () => 10.5, e: s => `10 × sin ${tint(IC, deg(s.i))}`},
      N: {at: [1, 1], n: '속의 수직 조각', u: 'kV/m', d: 1, fmt: x => num(x, 1), c: NC, f: s => bn(s).n2, lo: () => 0, hi: () => 10.5, e: s => `10 × cos ${tint(IC, deg(s.i))} ÷ ${tint(KC, trim(s.k, 1))}`},
      T: {at: [2, .5], n: '꺾인 각 θ₂', u: '°', c: TC, f: s => bn(s).th2, lo: () => 0, hi: () => 92, tag: () => '', e: s => `tan θ₂ = ${tint(PC, d1(bn(s).p))} ÷ ${tint(NC, d1(bn(s).n2))}`},
    },
    l: [['i', 'P', '경계와 나란한 몫'], ['i', 'N'], ['k', 'N', 'κ분의 1로'], ['P', 'T'], ['N', 'T']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    steps: [
      {
        k: '예상', h: '비스듬히 들어간 전기력선은<br>어느 쪽으로 꺾일까요?', p: '공기 속의 고른 전기장이 유전체로 45° 기울어 들어가요. 각은 겉면에 세운 법선에서 재요. 유전체는 전기를 흘리지 않지만 속의 분자가 전기장에 반응해요.',
        s: S0, show: [], fix: 1, ui: {ask: 1}, ask: ['법선 쪽으로 꺾인다', '곧게 나아간다', '법선에서 멀어진다'],
        a: {h: '법선에서 멀어져요<br>45°가 63°가 돼요', show: ['T'], ui: {see: 1}, p: ['빛이라면 법선 쪽으로 꺾였을 거예요. 전기력선은 반대예요. 선의 절반이 겉면에 드러난 −전하에서 끝나고 나머지는 더 눕혀져요.', '곧게 가려면 유전체가 없는 것과 같아야 해요. 그런데 겉면에 −전하가 드러나 선의 절반이 거기서 끝나고 나머지는 더 눕혀져요.', '맞아요. 선의 절반은 겉면에 드러난 −전하에서 끝나고 나머지는 더 눕혀져요. 왜 이만큼인지 두 조각으로 나눠 볼게요.']},
        go: '왜 멀어질까요?',
      },
      {
        k: '나란히', h: '경계와 나란한 조각은<br>그대로예요', p: '겉면에 걸친 얇은 네모를 따라 +1 nC을 한 바퀴 돌려요. 멈춰 있는 전하의 전기장은 한 바퀴 돌면 한 일이 0이에요. 옆 변은 아주 짧으니 위 변에서 얻은 일과 아래 변에서 잃은 일이 같아야 해요.',
        s: S0, show: ['P'], lit: ['P'], fix: 1, ui: {loop: 1},
      },
      {
        k: '수직', h: '수직인 조각은<br>κ분의 1로 줄어요', p: '전기장이 분자 속의 +와 −를 조금 벌려 놓아요. 그러면 겉면에 −전하가 드러나 선의 절반을 받아요. 자유 전하는 없으니 분자의 몫까지 넣은 D = κε₀E는 위아래가 같아요.',
        s: S0, show: ['P', 'N'], lit: ['N'], fix: 1, ui: {cross: 1},
      },
      {
        k: '합치기', h: '두 조각을 다시 이으면<br>45°가 63°로 누워요', p: '나란한 7.1은 그대로인데 수직인 7.1은 3.5가 됐어요. tan θ₂ = 7.1 ÷ 3.5 = 2라서 63°예요. 기울기 tan θ가 꼭 κ배가 돼요.',
        s: S0, lit: ['P', 'N', 'T'], fix: 1, ui: {join: 1},
      },
      {
        k: '빛과 반대', h: '빛은 법선 쪽으로 꺾이고<br>전기력선은 반대로 꺾여요', p: '빛은 느려지며 물결의 간격이 좁아져 법선 쪽으로 꺾여요. 전기력선은 수직인 조각만 줄어서 반대로 누워요. 꺾이는 까닭이 다르니 스넬 법칙을 쓰면 안 돼요.',
        s: S0, show: ['P', 'N', 'T'], lit: [], fix: 1, ui: {light: 1},
      },
      {
        k: '둥근 공', h: '유전체 공은 선을<br>끌어모아요', p: '겉면의 어디에서나 같은 규칙으로 꺾여요. 그려 보면 선이 공으로 모여들어요. κ = 4인 공 속의 전기장은 바깥의 절반인데 D는 2배예요. 그림의 선은 끊기지 않는 D의 선이에요.',
        s: S0, show: ['P', 'N', 'T'], lit: [], fix: 1, ui: {orb: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const b = bn(s); return s.i < 1 ? `곧게 들어가면 꺾이지 않고<br>${d1(b.n2)} kV/m로 줄기만 해요` : s.k < 1.01 ? 'κ가 1이면<br>꺾이지 않아요' : `${deg(s.i)}로 들어와<br>${deg(b.th2)}로 누워요`; }, p: '화살표 꼬리의 동그라미를 끌어 들어오는 각을 바꿔 보세요. κ가 클수록 공기 쪽 선이 곧게 서 있어도 속에서는 많이 누워요. <b>tanθ₁/tanθ₂ = ε₁/ε₂</b>',
        s: {i: 30, k: 5}, b: S0, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '30°로 들어온 선이 60°로<br>꺾이게 해 보세요', p: '공기 쪽의 각은 30°로 정해져 있어요. 막대로 유전 상수를 정하세요.',
            s: {i: 30, k: 6}, b: {i: 30, k: 6}, show: [], fix: ['i'], ui: {free: 1, hide: 1}, btn: '확인', after: {hide: 0}, act: 'k',
            ok: ({s}) => abs(s.k - 3) < .01, yes: '맞았어요. κ = 3이에요', yp: 'κ = tan 60° ÷ tan 30° = 1.73 ÷ 0.577 = 3이에요. 각이 2배라고 κ가 2인 것은 아니에요.',
            no: ({s}) => `κ가 ${trim(s.k, 1)}이면 ${deg(bn(s).th2)}로 누워요. ${abs(s.k - 2) < .01 ? 'κ배가 되는 것은 각이 아니라 tan이에요.' : 'tan 60°는 tan 30°의 몇 배일까요?'}`,
          },
          {
            h: '유전체 속의 전기장은<br>몇 kV/m일까요?', p: '공기 쪽 전기장은 경계와 나란히 3 kV/m, 수직으로 4 kV/m예요. 모두 합치면 5 kV/m예요. 유전체의 κ는 4예요.',
            s: {i: 36.87, k: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {sum: 1}, after: {sum: 2}, then: m => { m.t = 0; }, ask: ['1.25 kV/m', '3.2 kV/m', '4.1 kV/m'], ok: 1,
            yes: '맞았어요. 3.2 kV/m예요', yp: '나란한 3은 그대로이고 수직인 4는 4로 나눠 1이 돼요. √(3² + 1²) = √10이라서 약 3.2 kV/m예요.',
            why: ['5를 통째로 4로 나눈 값이에요. 줄어드는 것은 어느 조각일까요?', '', '나란한 3을 4로 나눈 값이에요. 한 바퀴 돌린 일이 0이었던 것은 어느 조각 때문이었나요?'],
          },
          {
            h: '경계에서 끊기지 않고<br>이어지는 선은 무엇일까요?', p: '자유 전하가 없는 경계예요. 전기장 E의 선과 D = κε₀E의 선을 따로 그리면 어느 쪽이 이어질까요?',
            s: S0, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, then: m => { m.t = 0; }, ask: ['E의 선만', 'D의 선만', '둘 다'], ok: 1,
            yes: '맞았어요. D의 선이에요', yp: 'D의 선은 자유 전하에서만 나고 끝나요. E의 선은 드러난 분극 전하에서도 끝나서 κ = 2면 절반이 끊겨요. 꺾이는 각은 둘이 같아요.',
            why: ['E의 선은 겉면에 드러난 −전하에서도 끝날 수 있어요. 그 전하를 세지 않는 것은 무엇이었나요?', '', '겉면에 드러난 −전하에서 끝나는 선이 있었어요. 그것은 어느 선이었나요?'],
          },
          {
            h: 'κ가 80이면 1° 기울어 온<br>선은 얼마나 누울까요?', p: '공기에서 법선과 겨우 1° 기울어 거의 곧게 들어가요. 물질 속에서는 법선과 몇 도가 될까요?',
            s: {i: 1, k: 80}, show: [], lit: [], keep: 1, fix: 1, ui: {wet: 1}, after: {wet: 2}, then: m => { m.t = 0; }, ask: ['1°보다 작다', '약 54°', '80°'], ok: 1,
            yes: '맞았어요. 54°나 누워요', yp: 'tan θ₂ = 80 × tan 1° = 1.4라서 54°예요. 거꾸로 말하면 속에서 많이 누워도 공기 쪽 선은 겉면에 거의 수직이라 금속을 닮아요. 물의 κ가 80쯤이에요.',
            why: ['법선 쪽으로 꺾이는 것은 빛이에요. 수직인 조각만 80분의 1이 되면 선은 어느 쪽으로 누울까요?', '', '80배가 되는 것은 각이 아니라 tan이에요. tan 1°는 0.0175쯤이에요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = edgeView(m, stage(m)), b = M.bend(1, m.s.i, 1); return [{id: 'i', x: q.O[0] - q.L * b.p, y: q.O[1] - q.L * b.n1, r: 38}]; },
    pull(m, id, x, y) { const q = edgeView(m, stage(m)), a = atan2(q.O[0] - x, max(1, q.O[1] - y)) / D2; m.mem.own = 1; m.set({i: clamp(round(a / 5) * 5, 0, 80)}, 'i'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; (ui.loop ? loopScene : ui.cross ? crossScene : ui.light ? lightScene : ui.orb ? orbScene : ui.two === 2 ? twoScene : edgeScene)(g, w, h, m); },
  };
  const edgeView = (m, B) => ({O: [B.x + B.w * (m.small ? .46 : .47), B.y + B.h * .5], L: B.h * .4});
  const dots = (g, m, B, ys, t2) => { const {small, t} = m, s = small ? 46 : 84, L = small ? 15 : 28; for (let i = -1; i * s < B.w + s; i++) for (let j = 0; j < 3; j++) { const f = still ? .5 : (t * .3 + (i * 5 + j * 3) % 7 / 7 + 2) % 1, x = B.x + i * s + (j % 2) * s / 2, y = ys + (B.h / 2) * (j + .6) / 3.1, a = sin(PI * f) * .9; g.save(); g.globalAlpha *= a; const dx = sin(t2 * D2), dy = cos(t2 * D2), k = (f - .5) * s * .7; pen.arrow(g, x + dx * (k - L / 2), y + dy * (k - L / 2), x + dx * (k + L / 2), y + dy * (k + L / 2), LINE, small ? 2 : 3.2); g.restore(); } };
  const edgeScene = (g, w, h, m) => {
    const {small, ui, s, t} = m, B = stage(m), {O, L} = edgeView(m, B), ys = O[1], px = small ? 13 : 16; board(g, B, small);
    inside(g, B, small, () => {
      if (ui.ask) { ground(g, m, B, ys); rays(g, m, B, ys, 45, 2, {down: 0, beads: 0}); pen.line(g, [[O[0], ys - B.h * .4], [O[0], ys + B.h * .4]], '#7d8896', small ? 1.2 : 1.8, [5, 5]); pen.text(g, '?', O[0] + B.w * .16, ys + B.h * .25, small ? 30 : 56, {c: TC, w: 600, halo: 0}); pen.chip(g, '법선', O[0], B.y + (small ? 15 : 24), px, {c: '#4b5967'}); names(g, m, B, 2); return; }
      if (ui.see) { ground(g, m, B, ys); const a = still ? 1 : ease(t / .9); rays(g, m, B, ys, 45, 2, {q: a}); pen.line(g, [[O[0], ys - B.h * .4], [O[0], ys + B.h * .4]], '#7d8896', small ? 1.2 : 1.8, [5, 5]); const R = small ? 40 : 76; arc(g, O[0], ys, R, -PI / 2 - 45 * D2, -PI / 2, IC, small ? 2 : 3.4); arc(g, O[0], ys, R, PI / 2, PI / 2 - 63.4 * D2, TC, small ? 2 : 3.4); pen.chip(g, '45°', O[0] - R * .55, ys - R - (small ? 12 : 20), small ? 14 : 19, {c: IC}); pen.chip(g, '63°', O[0] + R * .66, ys + R + (small ? 10 : 16), small ? 14 : 19, {c: TC}); names(g, m, B, 2); return; }
      if (ui.wet) { const on = ui.wet === 2, e = on ? (still ? 1 : ease(t / .8)) : 0, z = small ? 14 : 24, r = small ? 3.4 : 6, t2 = M.turn(1, 80), X = O[0]; ground(g, m, B, ys, {c: '#d3deef'}); rays(g, m, B, ys, 1, 1e6, {s: z, down: 0, beads: 0}); pen.line(g, [[X, ys - B.h * .36], [X, ys + B.h * .36]], '#7d8896', small ? 1.2 : 1.8, [5, 5]); pen.chip(g, '1°', X + (small ? 20 : 34), ys - B.h * .25, small ? 14 : 19, {c: IC});
        if (on) { for (let x = B.x + z / 2; x < B.x + B.w; x += z) bead(g, x, ys + r + 1, r, -1, e); g.save(); g.globalAlpha *= e; dots(g, m, B, ys + (small ? 10 : 16), t2); arc(g, X, ys, B.h * .22, PI / 2 - t2 * D2, PI / 2, TC, small ? 2 : 3.4); pen.chip(g, '54°', X + B.h * .14, ys + B.h * .29, small ? 14 : 19, {c: TC}); g.restore(); } else pen.text(g, '?', X + B.w * .1, ys + B.h * .25, small ? 30 : 56, {c: TC, w: 600, halo: 0}); names(g, m, B, 80); return; }
      if (ui.two) { ground(g, m, B, ys); rays(g, m, B, ys, 45, 2, {down: 0, beads: 0}); pen.text(g, '?', O[0], ys + B.h * .25, small ? 30 : 56, {c: TC, w: 600, halo: 0}); names(g, m, B, 2); return; }
      const sum = ui.sum, room = (B.h / 2 - (small ? 32 : 50)), th = sum ? atan2(3, 4) / D2 : s.i, k = sum ? 4 : s.k, b = M.bend(sum ? 5 : E1, th, k), U = small ? '' : ' kV/m'; ground(g, m, B, ys);
      if (ui.join) { const x = still ? 5 : t % 8.4, al = still ? 1 : min(1, x / .4, (8.4 - x) / .5), u = ease((x - 1.3) / 1.6), v = ease((x - 3) / .6); g.save(); g.globalAlpha = al; pieces(g, m, O, room / cos(th * D2), th, k, {u, v, lab: [`나란히 ${d1(b.p)}`, `수직 ${d1(b.n1)}`, '나란히 7.1', '수직 3.5', small ? '45°' : '45° 기울어요', small ? '63°' : '63° 기울어요']}); g.restore(); names(g, m, B, 2); return; }
      if (sum) { const on = sum === 2, x = still ? 5 : t, u = on ? ease((x - .2) / 1.3) : 0, v = on ? ease((x - 1.4) / .5) : 0; rays(g, m, B, ys, th, k, {a: .32, down: on ? 1 : 0, beads: on ? 1 : 0, q: .7}); pieces(g, m, O, room / cos(th * D2), th, k, {u, v, lab: ['3', '4', '3', '1', '5 kV/m', '3.2 kV/m']}); if (!on) pen.text(g, '? kV/m', O[0] + (small ? 40 : 90), ys + B.h * .24, small ? 20 : 34, {c: TC, w: 600, halo: 0}); names(g, m, B, 4); return; }
      const hide = ui.hide; rays(g, m, B, ys, th, k, {a: .42, down: hide ? 0 : 1, beads: hide ? 0 : 1, q: .8}); if (hide) { pieces(g, m, O, L, th, k, {u: 0, v: 0, lab: [0, 0, 0, 0, '30°']}); pen.text(g, '?°', O[0] + B.w * .14, ys + B.h * .25, small ? 30 : 56, {c: TC, w: 600, halo: 0}); names(g, m, B, k); return; }
      const big = s.i > 12; pieces(g, m, O, L, th, k, {lab: [big && `${d1(b.p)}${U}`, `${d1(b.n1)}${U}`, big && `${d1(b.p)}${U}`, `${d1(b.n2)}${U}`, 0, deg(b.th2)], k: ui.k}); if (ui.k) { const X = O[0] - L * sin(th * D2), Y = ys - L * cos(th * D2), r = small ? 10 : 16; pen.dot(g, X, Y, r, '#fff'); ring(g, X, Y, r, m.hot === 'i' || m.hold === 'i' ? TC : IC, small ? 2.6 : 4); pen.dot(g, X, Y, r * .4, IC); pen.chip(g, deg(s.i), X - r - (small ? 5 : 9), Y, px, {al: 'right', c: IC, W: w}); } names(g, m, B, k);
    });
  };
  /* ══ 얇은 네모 한 바퀴 ══ +1 nC, 가로 10 cm */
  const loopScene = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), [L, R] = split(B, small ? 6 : 16, small ? 1.5 : 1.75, 1), ys = L.y + L.h * .5, px = small ? 13 : 16, ph = still ? .999 : key(t, [[0, 0], [5, 1], [8, 1], [8.01, 0]]), b = M.bend(E1, 45, 2), W = L.w * .58, H = small ? 34 : 60, cx = L.x + L.w * .5, x0 = cx - W / 2, x1 = cx + W / 2, y0 = ys - H / 2, y1 = ys + H / 2; board(g, L, small);
    /* 옆 변은 짧아서 시간을 조금만 쓴다 */
    const cut = [0, .44, .5, .94, 1], n = ph >= 1 ? 3 : cut.findIndex((c, i) => ph < cut[i + 1]), f = (ph - cut[n]) / (cut[n + 1] - cut[n]), P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], p = [mix(P[n][0], P[n + 1][0], f), mix(P[n][1], P[n + 1][1], f)], w1 = M.loop(E1, 45, 2, 1, .1, 0, n === 0 ? f / 4 : .25), w2 = n < 2 ? 0 : -M.loop(E1, 45, 2, 1, .1, 0, .25) * (n === 2 ? f : 1);
    inside(g, L, small, () => { ground(g, m, L, ys); rays(g, m, L, ys, 45, 2, {a: .28, q: .5}); pen.line(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], 'rgba(255,255,255,.95)', small ? 6 : 10); pen.line(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], '#3c4a57', small ? 2 : 3.2); const z = small ? 5 : 8; for (const [X, Y, d] of [[cx, y0, 1], [cx, y1, -1]]) pen.area(g, [[X + d * z, Y], [X - d * z, Y - z], [X - d * z, Y + z]], '#3c4a57'); const l = small ? 32 : 58; if (n === 0 || n === 2 || still) force(g, p[0], p[1], p[0] + l, p[1], PC, small ? 4.2 : 7.4); bead(g, ...p, heart(m, .9), 1); pen.chip(g, small ? '나란히 7.1' : '나란한 조각 7.1 kV/m', cx, y0 - (small ? 24 : 36), px, {c: PC}); pen.chip(g, small ? '나란히 7.1' : '나란한 조각 7.1 kV/m', cx, y1 + (small ? 24 : 36), px, {c: PC}); names(g, m, L, 2); });
    const Hc = small ? R.h : min(R.h, 360), yy = R.y + (R.h - Hc) / 2, mid = yy + Hc * .53, k = Hc * .26 / .71, bw = R.w * .17, X = [.2, .5, .8].map(f => R.x + R.w * f), bar = bars(g, m, R, px); card(g, R.x, yy, R.w, Hc); pen.text(g, small ? '한 일 (μJ)' : '전기장이 한 일 (μJ)', R.x + R.w / 2, yy + (small ? 15 : 26), px, {halo: 0, w: 600}); pen.line(g, [[R.x + 10, mid], [R.x + R.w - 10, mid]], '#a8afb8', 1.5);
    const sg = v => (v < -.004 ? '−' : v > .004 ? '+' : '') + num(abs(v), 2), sum = w1 + w2; bar(X[0] - bw / 2, bw, w1, k, PC, sg(w1), mid); bar(X[1] - bw / 2, bw, w2, k, '#7fb598', w2 < -.004 ? sg(w2) : '', mid, {tc: PC}); bar(X[2] - bw / 2, bw, sum, k, '#3c4a57', sg(sum), mid); [['위 변', 0], ['아래 변', 1], [ph >= .94 ? '합' : small ? '지금' : '지금까지', 2]].forEach(([n, i]) => pen.text(g, n, X[i], yy + Hc - (small ? 14 : 24), px, {halo: 0, c: i === 2 ? C.ink : C.soft, w: i === 2 ? 600 : 400}));
  };
  /* ══ 수직인 조각만 ══ 분자가 벌어지며 겉면에 −전하가 드러난다 */
  const crossScene = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), [L, R] = split(B, small ? 6 : 16, small ? 1.25 : 1.55, 1), ys = L.y + L.h * .42, px = small ? 13 : 16, u = still ? 1 : key(t, [[0, 0], [1.2, 0], [3, 1], [7.6, 1], [8.4, 0]]), s = small ? 20 : 38, n = floor(L.w / s), x0 = L.x + (L.w - (n - 1) * s) / 2, r = small ? 3.6 : 6.4, b = M.bend(E1, 45, 2); board(g, L, small);
    inside(g, L, small, () => { ground(g, m, L, ys); cells(g, m, L, ys, u, x0, s, n); for (let i = 0; i < n; i++) { const x = x0 + i * s, on = M.goes(i, 2), ph = (i * 7 % 24) / 24; run(g, m, [[x, L.y], [x, ys]], LINE, t, {ph, skip: 2}); g.save(); if (!on) g.globalAlpha *= 1 - u; run(g, m, [[x, ys], [x, L.y + L.h]], LINE, t, {ph: ph + .3, skip: 2}); g.restore(); if (!on) bead(g, x, ys + r + 1, r, -1, u); } const q = small ? 8 : 16; pen.chip(g, '공기', L.x + q, L.y + (small ? 15 : 24), px, {al: 'left', c: '#5b6875'}); pen.chip(g, small ? 'κ = 2' : '유전체 κ = 2', L.x + q, L.y + L.h - (small ? 15 : 24), px, {al: 'left', c: KC}); if (!small) pen.chip(g, '분자가 벌어진 정도는 부풀렸어요', L.x + L.w - 16, L.y + L.h - 24, 14, {al: 'right', c: C.soft}); });
    const Hc = small ? R.h : min(R.h, 380), yy = R.y + (R.h - Hc) / 2, bar = bars(g, m, R, px), n2 = mix(b.n1, b.n2, u); card(g, R.x, yy, R.w, Hc); [['E⊥', 'kV/m', NC, b.n1, n2, 1, 1], ['D⊥', 'nC/m²', KC, b.D, b.D, b.n1 / b.D, 0]].forEach(([nm, un, c, v1, v2, sc, d], j) => { const cx = R.x + R.w * (.27 + .46 * j), y = yy + Hc - (small ? 46 : 72), k = Hc * .42 / b.n1, bw = R.w * .15; pen.text(g, nm, cx, yy + (small ? 15 : 25), small ? 14 : 18, {halo: 0, w: 600, c}); pen.text(g, un, cx, yy + (small ? 31 : 48), px, {halo: 0, c: C.soft}); pen.line(g, [[cx - bw * 1.3, y], [cx + bw * 1.3, y]], '#a8afb8', 1.5); [[v1, -.62, '위'], [v2, .62, '속']].forEach(([v, f, t]) => { bar(cx + f * bw - bw / 2, bw, v * sc, k, f < 0 ? c : j ? '#73aeb3' : '#d79261', num(v, d), y, {tc: c}); pen.text(g, t, cx + f * bw, y + (small ? 12 : 18), px, {halo: 0, c: C.soft}); }); }); pen.text(g, small ? 'D는 같아요' : 'E는 줄고 D는 같아요', R.x + R.w / 2, yy + Hc - (small ? 13 : 22), px, {halo: 0, w: 600, c: KC});
  };
  const turnMarks = (g, m, x, y, H, t2, c1, c2) => { const {small} = m, R = H * .5, q = R + (small ? 13 : 21), f = (a, t, c) => pen.chip(g, t, x + q * cos(a), y + q * sin(a), small ? 14 : 19, {c}); arc(g, x, y, R, -PI / 2 - 45 * D2, -PI / 2, c1, small ? 2 : 3.4); arc(g, x, y, R, PI / 2 - t2 * D2, PI / 2, c2, small ? 2 : 3.4); f(-PI / 2 - 20 * D2, '45°', c1); f(PI / 2 - t2 / 2 * D2, num(t2) + '°', c2); };
  /* ══ 빛과 전기력선 ══ */
  const lightScene = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), Z = split(B, small ? 6 : 16, 1, 1), px = small ? 13 : 16; Z.forEach(z => board(g, z, small));
    inside(g, Z[0], small, () => { const L = Z[0], ys = L.y + L.h * .5, x = L.x + L.w * .47, a = 45 * D2, c = M.light(45, 1.5) * D2, hw = (small ? 20 : 36) / cos(a), H = L.h * .5, T = [[x - hw - H * tan(a), ys - H], [x + hw - H * tan(a), ys - H], [x + hw, ys], [x - hw, ys]], U = [[x - hw, ys], [x + hw, ys], [x + hw + H * tan(c), ys + H], [x - hw + H * tan(c), ys + H]]; ground(g, m, L, ys); pen.area(g, T, 'rgba(240,176,32,.28)'); pen.area(g, U, 'rgba(240,176,32,.28)'); const lam = small ? 15 : 27, f = still ? 0 : t * .9 % 1;
      [[T, a, lam], [U, c, lam / 1.5]].forEach(([Q, e, l]) => { g.save(); g.beginPath(); Q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.clip(); const d = [sin(e), cos(e)]; for (let i = -40; i < 40; i++) { const k = (i + f) * l, X = x + d[0] * k, Y = ys + d[1] * k; pen.line(g, [[X - d[1] * 200, Y + d[0] * 200], [X + d[1] * 200, Y - d[0] * 200]], '#c98a06', small ? 1.4 : 2.4); } g.restore(); });
      pen.line(g, [[x, ys - H * .78], [x, ys + H * .78]], '#7d8896', small ? 1.2 : 1.8, [5, 5]); pen.chip(g, small ? '빛 n = 1.5' : '빛 (굴절률 1.5)', L.x + (small ? 8 : 16), L.y + L.h - (small ? 15 : 24), px, {al: 'left', c: '#8a5d00'}); pen.line(g, [[x - H * tan(a), ys - H], [x, ys], [x + H * tan(c), ys + H]], '#8a5d00', small ? 1.6 : 2.6); turnMarks(g, m, x, ys, H, 28.1, '#8a5d00', '#8a5d00'); });
    inside(g, Z[1], small, () => { const L = Z[1], ys = L.y + L.h * .5, x = L.x + L.w * .47, H = L.h * .5; ground(g, m, L, ys); rays(g, m, L, ys, 45, 2, {}); pen.line(g, [[x, ys - H * .78], [x, ys + H * .78]], '#7d8896', small ? 1.2 : 1.8, [5, 5]); pen.chip(g, small ? '전기력선 κ = 2' : '전기력선 (유전 상수 2)', L.x + (small ? 8 : 16), L.y + L.h - (small ? 15 : 24), px, {al: 'left', c: IC}); turnMarks(g, m, x, ys, H, 63.4, IC, TC); });
  };
  /* ══ 고른 전기장 속의 유전체 공 ══ */
  const orbScene = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), [L, R] = split(B, small ? 6 : 16, small ? 1.9 : 2.3, 1), px = small ? 13 : 16, k = still ? 4 : key(t, [[0, 1], [.9, 1], [3.4, 4], [7, 4], [8.4, 1]]), a = L.h * .27, X = L.x + L.w / 2, Y = L.y + L.h / 2; board(g, L, small);
    inside(g, L, small, () => { pen.dot(g, X, Y, a, GLASS); const n = small ? 5 : 6, W = L.w / 2 / a + .1; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const y0 = (i + .5) * 1.9 / n, P = []; for (let x = -W; x < W; x += .07) P.push([X + x * a, Y - s * M.ride(k, x, y0) * a]); run(g, m, P, DLINE, t, {ph: (i * 7 % 12) / 12}); } ring(g, X, Y, a, KC, small ? 1.8 : 3); const c = (k - 1) / (k + 2), N = 9, r = small ? 3.6 : 6.4; if (c > .02) for (let i = 0; i < N; i++) { const e = Math.asin((2 * (i + .5) / N - 1)); for (const s of [-1, 1]) bead(g, X + s * (a - r) * cos(e), Y + (a - r) * sin(e), r, s, min(1, c * 2)); } pen.chip(g, `κ = ${num(k, 1)}`, X, Y - a - (small ? 15 : 24), small ? 14 : 19, {c: KC}); pen.chip(g, 'D의 선', L.x + (small ? 8 : 16), L.y + L.h - (small ? 15 : 24), px, {al: 'left', c: KC}); });
    const Hc = small ? R.h : min(R.h, 380), yy = R.y + (R.h - Hc) / 2, bar = bars(g, m, R, px), y = yy + Hc - (small ? 32 : 56), q = Hc * .27, bw = R.w * .22; card(g, R.x, yy, R.w, Hc); pen.text(g, '공 속의 세기', R.x + R.w / 2, yy + (small ? 15 : 25), px, {halo: 0, w: 600}); pen.line(g, [[R.x + 10, y], [R.x + R.w - 10, y]], '#a8afb8', 1.5); [[.29, M.inE(k), 'E', NC], [.71, M.inD(k), 'D', KC]].forEach(([f, v, t, c]) => { const x = R.x + R.w * f; bar(x - bw / 2, bw, v, q, c, `${num(v, v < 1 ? 2 : 1)}배`, y); pen.text(g, t, x, y + (small ? 16 : 26), small ? 14 : 19, {halo: 0, w: 600, c}); }); pen.line(g, [[R.x + 8, y - q], [R.x + R.w - 8, y - q]], '#5b6875', 1.4, [4, 4]);
  };
  const twoScene = (g, w, h, m) => { const {small} = m, B = stage(m), px = small ? 13 : 16; split(B, small ? 6 : 16, 1, 1).forEach((L, i) => { board(g, L, small); inside(g, L, small, () => { const ys = L.y + L.h * .5; ground(g, m, L, ys); rays(g, m, L, ys, 45, 2, i ? {all: 1, c: DLINE} : {}); pen.chip(g, i ? 'D의 선: 모두 이어져요' : small ? 'E의 선: 절반이 끝나요' : 'E의 선: 절반이 −전하에서 끝나요', L.x + L.w / 2, L.y + L.h - (small ? 15 : 24), px, {c: i ? KC : IC, W: w}); }); }); };

  /* ══ 반만 채운 축전기 ══ 300 V 전지, 판 사이 3 mm. 빈 축전기는 100 kV/m. R 은 두 판 사이의 네모 */
  const EV = 100, plates = (m, B, o = {}) => { const {small} = m, l = o.bat ? (small ? 62 : 104) : (small ? 12 : 26), r = o.r ?? (small ? 12 : 30), a = o.top ?? (small ? 22 : 40), b = o.low ?? (small ? 38 : 64); return {x: B.x + l, y: B.y + a, w: B.w - l - r, h: B.h - a - b}; };
  const slabBox = (g, m, x, y, w, h) => { if (w < 1 || h < 1) return; pen.box(g, x, y, w, h, 0, 'rgba(188,206,234,.6)'); pen.line(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], 'rgba(66,98,150,.75)', m.small ? 1.2 : 2); };
  /* cols: 가로로 나눈 칸 {a, b 몫, f 빈 틈의 몫(1 이면 빈 칸), k}. 전하와 선의 수는 칸마다 D 에 비례 */
  const cap = (g, m, R, cols, o = {}) => {
    const {small, t} = m, tp = small ? 8 : 13, n0 = o.n0 || 10, yb = R.y + R.h;
    if (o.bat) { const x = R.x - (small ? 31 : 56), ym = R.y + R.h / 2, z = small ? 11 : 20, q = small ? 4 : 7; for (const P of [[[R.x + 4, R.y - tp / 2], [x, R.y - tp / 2], [x, ym - q]], [[R.x + 4, yb + tp / 2], [x, yb + tp / 2], [x, ym + q]]]) pen.line(g, P, '#4d5b69', small ? 1.6 : 2.6); pen.line(g, [[x - z, ym - q], [x + z, ym - q]], '#c93f2c', small ? 2.4 : 4); pen.line(g, [[x - z * .55, ym + q], [x + z * .55, ym + q]], '#245cac', small ? 3.4 : 6); pen.chip(g, '300 V', x, ym + (small ? 22 : 38), small ? 13 : 16, {c: '#4b5967'}); }
    for (const c of cols) if (c.b - c.a > .002 && c.f < 1) slabBox(g, m, R.x + R.w * c.a, R.y + R.h * c.f, R.w * (c.b - c.a), R.h * (1 - c.f)); if (o.out > .002) { const c = cols[cols.length - 1]; slabBox(g, m, R.x + R.w * (c.b - .002), R.y + R.h * c.f, R.w * o.out, R.h * (1 - c.f)); }
    for (const y of [R.y - tp, yb]) { const c = g.createLinearGradient(0, y, 0, y + tp); c.addColorStop(0, '#d3d9e0'); c.addColorStop(1, '#9ba6b2'); pen.box(g, R.x - 2, y, R.w + 4, tp, 2, c); }
    const late = []; for (const c of cols) {
      const W = R.w * (c.b - c.a), x0 = R.x + R.w * c.a; if (W < 2) continue; const n = n0 * (c.b - c.a) * M.gap(c.k, c.f), N = Math.ceil(n - 1e-6), r = min(small ? 3.4 : 5.8, W / n * .45), ys = R.y + R.h * c.f, full = c.f >= 1 || c.k < 1.01;
      for (let i = 0; i < N; i++) { const a = i === N - 1 ? n - N + 1 : 1, x = min(x0 + W * (i + .5) / n, x0 + W - r), on = full || M.goes(i + round(c.k / 2) + 400 * 0, c.k), ph = (i * 7 % 24) / 24; if (o.line !== 0) { g.save(); g.globalAlpha *= a * (o.line ?? 1); if (on || c.f > .001) run(g, m, [[x, R.y], [x, on ? yb : ys]], LINE, t, {ph, skip: 3}); g.restore(); } if (o.q !== 0) late.push([x, R.y - tp / 2, r, 1, a], [x, yb + tp / 2, r, -1, a]); if (!on && o.skin !== 0) late.push([x, ys + r + 1, r, -1, a], [x, yb - r - 1, r, 1, a]); }
    }
    for (const q of late) bead(g, ...q);
  };
  const colsOf = (w, k, f = .5) => (w ? [{a: 0, b: 1, f, k}] : [{a: 0, b: .5, f: 1, k: 1}, {a: .5, b: 1, f: 0, k}]), kv = x => `${num(x, x < 10 ? 1 : 0)} kV/m`;
  const probe = (g, m, x, y, E, t, o = {}) => { const {small} = m, L = E * (small ? .2 : .36), r = heart(m, .72); force(g, x, y, x, y + r + L, TC, small ? 4 : 7); bead(g, x, y, r, 1); if (t) pen.chip(g, t, x + (o.l ? -1 : 1) * (r + (small ? 6 : 10)), y + (o.dy || 0), small ? 13 : 17, {al: o.l ? 'right' : 'left', c: TC}); };

  const H0 = {w: 1, k: 4}, hf = s => M.half(s.w, s.k);
  const layers = {
    k: '반만 채움', nick: '반만 채운 축전기', s: H0, b: H0, act: 'k', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      w: {i: 1, at: [0, 0], n: '채우는 꼴', opts: ['옆으로', '겹쳐'], c: C.ink},
      k: {i: 1, at: [0, 1], n: '유전 상수 κ', u: '', d: 1, fmt: x => trim(x, 1), min: 1, max: 10, step: .5, x0: 0, c: KC},
      A: {at: [1, 0], n: '빈 곳의 전기장', u: 'kV/m', c: IC, f: s => EV * hf(s).air, lo: () => 0, hi: () => 200, e: s => (s.w ? `유전체 속의 ${tint(KC, trim(s.k, 1))}배` : '300 V ÷ 3 mm')},
      I: {at: [1, 1], n: '유전체 속 전기장', u: 'kV/m', c: NC, f: s => EV * hf(s).in, lo: () => 0, hi: () => 200, e: s => (s.w ? `200 ÷ (1 + ${tint(KC, trim(s.k, 1))})` : '300 V ÷ 3 mm')},
      C: {at: [2, .5], n: '전기 용량 (빈 것의 몇 배)', u: '배', d: 2, fmt: x => trim(x, 2), c: TC, f: s => hf(s).C, lo: () => 0, hi: s => (s.w ? 2.2 : 5.8), tag: () => '', e: s => (s.w ? `2 × ${tint(KC, trim(s.k, 1))} ÷ (1 + ${tint(KC, trim(s.k, 1))})` : `(1 + ${tint(KC, trim(s.k, 1))}) ÷ 2`)},
    },
    l: [['w', 'A', '무엇이 같은지 정해요'], ['w', 'I'], ['k', 'A'], ['k', 'I', '겹치면 κ배 차이'], ['A', 'C'], ['I', 'C']],
    steps: [
      {
        k: '예상', h: '아래 절반만 채우면 빈 틈의<br>전기장은 어떻게 될까요?', p: '판 사이 3 mm에 300 V를 걸어 전기장이 100 kV/m예요. 전지에 이은 채로 아래 절반을 유전체(κ = 4)로 채워요. 판이 아주 넓어서 가장자리는 생각하지 않아요.',
        s: H0, show: [], fix: 1, ui: {come: 1}, ask: ['약해진다', '그대로다', '세진다'],
        a: {h: '빈 틈은 오히려 세져서<br>160 kV/m가 돼요', show: ['A', 'I'], ui: {fill: 1}, p: ['약해지는 것은 유전체 속이에요. 300 V를 나눠 가지는데 유전체가 조금만 가져가니 남은 틈이 더 많이 떠맡아요.', '유전체 속이 약해지면 300 V를 채우기 위해 남은 틈이 더 많이 떠맡아야 해요. 그래서 틈은 세져요.', '맞아요. 유전체 속이 40으로 약해져서 300 V를 채우려면 남은 틈이 160으로 세져야 해요.'], then: m => { m.t = 0; }},
        go: '먼저 옆으로 채워 볼까요?',
      },
      {
        k: '옆으로', h: '옆으로 채우면<br>두 쪽의 전기장이 같아요', p: '두 쪽 모두 같은 판 사이라서 3 mm에 300 V가 걸려요. +전하 둘을 나란히 내리면 전위가 똑같이 줄어요. 대신 유전체가 있는 쪽의 판에는 전하가 4배로 몰려요.',
        s: {w: 0, k: 4}, b: {w: 0, k: 4}, show: ['A', 'I'], lit: ['A', 'I'], fix: 1, ui: {side: 1},
      },
      {
        k: '겹쳐', h: '겹쳐 채우면<br>위아래의 D가 같아요', p: '경계가 전기장에 수직이고 자유 전하가 없으니 D가 이어져요. 유전체 겉의 −전하에서 선의 4분의 3이 끝나서 속의 E는 틈의 4분의 1이에요.',
        s: H0, show: ['A', 'I'], lit: ['A', 'I'], fix: 1, ui: {stack: 1},
      },
      {
        k: '나눠 갖기', h: '300 V를 틈이 240 V,<br>유전체가 60 V로 나눠요', p: '두께는 1.5 mm로 같은데 전기장이 4 : 1이니 전위차도 4 : 1이에요. 틈은 240 V ÷ 1.5 mm = 160 kV/m, 유전체 속은 60 V ÷ 1.5 mm = 40 kV/m예요.',
        s: H0, show: ['A', 'I'], lit: ['A', 'I'], fix: 1, ui: {slope: 1},
      },
      {
        k: '용량', h: '옆으로는 2.5배,<br>겹치면 1.6배를 담아요', p: '판의 전하는 판에 닿은 곳의 D에 비례해요. 옆으로 채우면 반은 1배, 반은 4배라서 평균 2.5배예요. 겹치면 틈의 전기장이 1.6배이니 전하도 1.6배예요. 같은 양을 써도 꼴에 따라 달라요.',
        s: H0, lit: ['A', 'I', 'C'], fix: 1, ui: {both: 1},
      },
      {
        k: '얇은 틈', h: '틈이 얇아질수록 틈의<br>전기장은 4배에 다가가요', p: '유전체가 두꺼워져도 틈은 편해지지 않아요. 0.15 mm만 남으면 350 kV/m에 가까워요. 전선 피복 속의 얇은 기포에서 먼저 불꽃이 튀는 까닭이에요. 공기는 3000 kV/m쯤에서 절연이 깨져요.',
        s: H0, show: ['A', 'I', 'C'], lit: [], fix: 1, ui: {thin: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = hf(s); return s.k < 1.01 ? 'κ가 1이면<br>비어 있는 것과 같아요' : s.w ? `틈은 ${num(EV * q.air)}, 속은 ${num(EV * q.in)} kV/m,<br>용량은 ${trim(q.C, 2)}배예요` : `전기장은 모두 100 kV/m,<br>용량은 ${trim(q.C, 2)}배예요`; }, p: '채우는 꼴과 κ를 바꿔 보세요. 경계가 전기장과 나란하면 E가 같고, 수직이면 D가 같아요. <b>E₁∥ = E₂∥, D₁⊥ = D₂⊥</b>',
        s: {w: 1, k: 2}, b: H0, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '겹쳐 채운 축전기의 용량이<br>1.5배가 되게 해 보세요', p: '판 사이의 아래 절반을 채웠어요. 막대로 유전 상수를 정하세요.',
            s: {w: 1, k: 6}, b: {w: 1, k: 6}, show: [], fix: ['w'], ui: {free: 1, hide: 1}, btn: '확인', after: {hide: 0},
            ok: ({s}) => abs(s.k - 3) < .01, yes: '맞았어요. κ = 3이에요', yp: '2κ ÷ (1 + κ) = 1.5를 풀면 κ = 3이에요. 틈이 150, 유전체 속이 50 kV/m라서 평균이 그대로 100이에요.',
            no: ({s}) => `κ가 ${trim(s.k, 1)}이면 ${trim(hf(s).C, 2)}배예요. ${abs(s.k - 2) < .01 ? '1.5배는 옆으로 채웠을 때의 값이에요.' : '틈의 전기장이 몇 배가 되어야 할까요?'}`,
          },
          {
            h: '납작한 빈 틈 속의<br>전기장은 얼마일까요?', p: '꽉 찬 유전체(κ = 3) 속의 전기장이 10 kV/m예요. 그 속에 전기장과 수직으로 누운 아주 얇은 틈이 생겼어요.',
            s: {w: 1, k: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {flat: 1}, after: {flat: 2}, then: m => { m.t = 0; }, ask: ['3.3 kV/m', '10 kV/m', '30 kV/m'], ok: 2,
            yes: '맞았어요. 30 kV/m예요', yp: '틈의 위아래 면은 전기장에 수직이라 D가 이어져요. κ가 3에서 1로 바뀌니 E는 3배예요. 두 면에 드러난 전하가 틈 속의 선을 늘려요.',
            why: ['유전체로 들어갈 때의 값이에요. 지금은 유전체에서 빈 곳으로 나와요.', 'E가 그대로인 것은 면이 전기장과 나란할 때예요. 이 틈의 넓은 면은 어느 쪽인가요?', ''],
          },
          {
            h: '길쭉한 구멍 한가운데의<br>전기장은 얼마일까요?', p: '이번에는 전기장과 나란히 뚫린 가늘고 긴 구멍이에요. 유전체(κ = 3) 속의 전기장은 여전히 10 kV/m예요.',
            s: {w: 0, k: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {hole: 1}, after: {hole: 2}, then: m => { m.t = 0; }, ask: ['3.3 kV/m', '10 kV/m', '30 kV/m'], ok: 1,
            yes: '맞았어요. 10 kV/m 그대로예요', yp: '구멍의 옆면은 전기장과 나란해서 E가 그대로 이어져요. 끝에 드러난 전하는 적고 멀어서 한가운데에는 거의 닿지 않아요.',
            why: ['빈 곳에서 오히려 약해질 까닭은 없어요. 구멍의 옆면은 전기장과 어떤 방향인가요?', '', '3배가 되는 것은 전기장에 수직으로 누운 납작한 틈이에요. 이 구멍의 옆면은 어느 쪽인가요?'],
          },
          {
            h: '겹친 유전체의 κ를 끝없이<br>키우면 용량은 몇 배가 될까요?', p: '아래 절반을 채운 채로 κ만 점점 큰 물질로 바꿔요. κ = 4일 때는 1.6배였어요.',
            s: H0, show: [], lit: [], keep: 1, fix: 1, ui: {rise: 1}, after: {rise: 2}, then: m => { m.t = 0; }, ask: ['2배에 다가간다', '4배에 다가간다', '끝없이 커진다'], ok: 0,
            yes: '맞았어요. 2배를 못 넘어요', yp: '2κ ÷ (1 + κ)는 κ가 커지면 2에 다가가요. 유전체 속의 전기장이 0이 되면 금속을 끼운 것과 같아서, 판 사이가 반으로 준 축전기예요.',
            why: ['', '300 V를 빈 틈이 모두 떠맡아도 틈의 두께는 절반이에요. 전기장은 몇 배까지 될까요?', '전하를 정하는 것은 판에 닿은 빈 틈의 전기장이에요. 300 V로 그 전기장이 끝없이 커질 수 있을까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; (ui.stack ? stackScene : ui.slope ? slopeScene : ui.both ? bothScene : ui.thin || ui.rise ? curveScene : ui.flat || ui.hole ? voidScene : capScene)(g, w, h, m); },
  };
  const capScene = (g, w, h, m) => {
    const {small, ui, s, t} = m, B = stage(m), px = small ? 13 : 16, tp = small ? 8 : 13; board(g, B, small);
    inside(g, B, small, () => {
      if (ui.come || ui.fill) { const R = plates(m, B, {bat: 1, r: B.w * .46}), u = ui.fill ? (still ? 1 : ease(t / 1.7)) : 0, d = ui.fill ? 0 : still ? .09 : key(t, [[0, .22], [2.4, .05], [5, .05], [7, .22]]), X = R.x + R.w * (1 - u + d), y = R.y + R.h / 2; if (X + R.w < B.x + B.w) pen.line(g, [[X + R.w - 4, y + R.h / 4], [B.x + B.w, y + R.h / 4]], '#8fb7cc', small ? 4.6 : 8);
        if (ui.come) { slabBox(g, m, X, y, R.w, R.h / 2); cap(g, m, R, [{a: 0, b: 1, f: 1, k: 1}], {bat: 1}); pen.chip(g, small ? 'κ = 4' : '유전체 κ = 4', X + R.w * .5, y + R.h / 4, px, {c: KC}); pen.text(g, '?', R.x + R.w / 2, R.y + R.h * .27, small ? 30 : 54, {c: TC, w: 600, halo: small ? 6 : 10}); return; }
        cap(g, m, R, [{a: 0, b: 1 - u, f: 1, k: 1}, {a: 1 - u, b: 1, f: .5, k: 4}], {bat: 1, out: 1 - u}); if (u > .98) { const x = R.x + R.w + (small ? 10 : 20); pen.chip(g, small ? '160 kV/m' : '빈 틈 160 kV/m', x, R.y + R.h * .25, small ? 14 : 19, {al: 'left', c: IC, W: w}); pen.chip(g, small ? '40 kV/m' : '유전체 속 40 kV/m', x, R.y + R.h * (small ? .64 : .62), small ? 14 : 19, {al: 'left', c: NC, W: w}); } return; }
      const R = plates(m, B, {bat: 1}), wm = ui.side ? 0 : s.w, k = ui.side ? 4 : s.k, q = M.half(wm, k), yl = R.y + R.h + tp + (small ? 15 : 27);
      if (ui.hide) { cap(g, m, R, colsOf(wm, k), {bat: 1, line: 0, q: 0, skin: 0}); pen.chip(g, `유전체 κ = ${trim(k, 1)}`, R.x + R.w / 2, R.y + R.h * .75, px, {c: KC}); pen.text(g, '용량 ?배', R.x + R.w / 2, R.y + R.h * .25, small ? 20 : 34, {c: TC, w: 600, halo: 0}); const z = still ? .25 : key(t, [[0, 0], [.6, 0], [4.6, 1], [5.4, 1], [5.41, 0]]); bead(g, R.x + R.w * .16, R.y + R.h * (.07 + .86 * z), heart(m, .72), 1, still ? 1 : min(1, (t % 5.41) / .4, (5.41 - t % 5.41) / .4)); return; }
      cap(g, m, R, colsOf(wm, k), {bat: 1, line: ui.side ? .6 : .75});
      if (ui.side) { const z = still ? .3 : key(t, [[0, .06], [.8, .06], [5.4, .8], [7, .8], [7.01, .06]]), al = still ? 1 : min(1, (t % 7.01) / .4, (7.01 - t % 7.01) / .4), y = R.y + R.h * z, x1 = R.x + R.w * .25, x2 = R.x + R.w * .75, r = heart(m, .8), L = small ? 20 : 38; g.save(); g.globalAlpha = al; pen.line(g, [[R.x + 3, y], [R.x + R.w - 3, y]], '#3c4a57', small ? 1.4 : 2.2, [5, 4]); for (const x of [x1, x2]) { force(g, x, y, x, y + r + L, TC, small ? 4.2 : 7.4); bead(g, x, y, r, 1); } pen.chip(g, `${num(300 * (1 - z))} V`, R.x + R.w / 2, y, small ? 14 : 19, {c: DC2}); g.restore(); pen.chip(g, '빈 곳 100 kV/m', x1, yl, px, {c: IC}); pen.chip(g, small ? '유전체 100 kV/m' : '유전체 속 100 kV/m', x2, yl, px, {c: NC}); return; }
      const xs = wm ? [R.x + R.w * .5, R.x + R.w * .5] : [R.x + R.w * .25, R.x + R.w * .75], ys = wm ? [R.y + R.h * .1, R.y + R.h * .62] : [R.y + R.h * .3, R.y + R.h * .3]; probe(g, m, xs[0], ys[0], EV * q.air, kv(EV * q.air)); probe(g, m, xs[1], ys[1], EV * q.in, kv(EV * q.in)); pen.chip(g, `판의 전하 ${trim(q.C, 2)}배`, R.x + R.w / 2, yl, px, {c: '#4b5967'});
    });
  };
  const DC2 = '#2f5d8a';
  /* ══ 겹쳐: 재는 자리가 내려간다 ══ */
  const stackScene = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), [L, P] = split(B, small ? 6 : 16, small ? 1.45 : 1.75, 1), px = small ? 13 : 16, z = still ? .78 : key(t, [[0, .24], [1.8, .24], [3.4, .78], [6, .78], [7.6, .24]]), up = z < .5, R = plates(m, L, {low: small ? 22 : 40}); board(g, L, small);
    inside(g, L, small, () => { cap(g, m, R, colsOf(1, 4), {}); const y = R.y + R.h * z, H = small ? 9 : 16; g.save(); pen.box(g, R.x + 6, y - H, R.w - 12, 2 * H, 4, 'rgba(160,58,148,.13)'); pen.line(g, [[R.x + 6, y - H], [R.x + R.w - 6, y - H], [R.x + R.w - 6, y + H], [R.x + 6, y + H], [R.x + 6, y - H]], TC, small ? 1.6 : 2.6, [6, 4]); g.restore(); pen.chip(g, up ? '빈 틈에서 재요' : '유전체 속에서 재요', R.x + R.w / 2, y, px, {c: TC}); });
    const Hc = small ? P.h : min(P.h, 380), yy = P.y + (P.h - Hc) / 2, bar = bars(g, m, P, px), y = yy + Hc - (small ? 16 : 28), q = Hc * .52, bw = P.w * .24; card(g, P.x, yy, P.w, Hc); [[.28, up ? 160 : 40, 160, 'E', 'kV/m', NC, 0], [.72, 1.42, 1.42, 'D', 'μC/m²', KC, 2]].forEach(([f, v, mx, n, un, c, d]) => { const x = P.x + P.w * f; pen.text(g, n, x, yy + (small ? 15 : 25), small ? 14 : 19, {halo: 0, w: 600, c}); pen.text(g, un, x, yy + (small ? 31 : 48), px, {halo: 0, c: C.soft}); pen.box(g, x - bw / 2, y - q, bw, q, 2, '#f0edf6'); bar(x - bw / 2, bw, v / mx, q, c, num(v, d), y); }); pen.line(g, [[P.x + 10, y], [P.x + P.w - 10, y]], '#a8afb8', 1.5);
  };
  /* ══ 나눠 갖기 ══ 그래프의 세로는 그림과 같은 높이 */
  const slopeScene = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), [L, P] = split(B, small ? 6 : 16, 1, 1), px = small ? 13 : 16, z = still ? .5 : key(t, [[0, .04], [1, .04], [3.6, .5], [4.4, .5], [6.4, .96], [8, .96], [8.4, .04]]), R = plates(m, L, {top: small ? 38 : 58, low: small ? 38 : 56}); board(g, L, small); board(g, P, small);
    const X0 = P.x + (small ? 18 : 38), X1 = P.x + P.w - (small ? 22 : 40), X = v => X0 + (X1 - X0) * v / 300, Y = z => R.y + R.h * z, V = 300 * M.pot(4, z), y = Y(z);
    inside(g, L, small, () => { cap(g, m, R, colsOf(1, 4), {line: .6}); const x = R.x + R.w * .5, E = z < .5 ? 160 : 40, r = heart(m, .8); pen.chip(g, '빈 틈', R.x + (small ? 4 : 10), R.y + R.h * .25, px, {al: 'left', c: IC}); pen.chip(g, '유전체', R.x + (small ? 4 : 10), R.y + R.h * .75, px, {al: 'left', c: KC}); force(g, x, y, x, min(y + r + E * (small ? .2 : .36), R.y + R.h * (z < .5 ? .5 : 1) + (small ? 6 : 10)), TC, small ? 4.2 : 7.4); bead(g, x, y, r, 1); });
    pen.box(g, X0, Y(.5), X1 - X0, R.h / 2, 0, GLASS); pen.line(g, [[X0, Y(0) - 4], [X0, Y(1) + 4]], '#a8afb8', 1.4); for (const v of [0, 100, 200, 300]) { pen.line(g, [[X(v), Y(1)], [X(v), Y(1) + 5]], '#8a95a1', 1.2); if (!small || v % 300 === 0) pen.text(g, v + '', X(v), Y(1) + (small ? 13 : 18), px, {halo: 0, c: C.soft}); } pen.line(g, [[X0, Y(1)], [X1, Y(1)]], '#a8afb8', 1.4); pen.text(g, '전위 (V)', (X0 + X1) / 2, Y(1) + (small ? 27 : 40), px, {halo: 0, c: C.soft}); pen.line(g, [[X(60), Y(0) - (small ? 8 : 12)], [X(60), Y(1)]], '#a8afb8', 1.2, [3, 4]);
    const yb = Y(0) - (small ? 8 : 14); pen.span(g, X(60), yb, X(300), yb, IC, small ? 2 : 3, small ? 4 : 6); pen.span(g, X(0), yb, X(60), yb, KC, small ? 2 : 3, small ? 4 : 6); pen.text(g, '240 V', X(180), yb - (small ? 13 : 20), px, {halo: 0, w: 600, c: IC}); pen.text(g, '60 V', X(30), yb - (small ? 13 : 20), px, {halo: 0, w: 600, c: KC});
    pen.line(g, [[X(300), Y(0)], [X(60), Y(.5)], [X(0), Y(1)]], '#dfc3dc', small ? 2.4 : 4); pen.line(g, [[X(300), Y(0)], ...(z > .5 ? [[X(60), Y(.5)]] : []), [X(V), y]], TC, small ? 2.8 : 4.6); pen.dot(g, X(V), y, small ? 4.6 : 7.4, TC); const lf = V > 150; pen.chip(g, `${num(V)} V`, X(V) + (lf ? -1 : 1) * (small ? 9 : 16), y + (z < .1 ? (small ? 12 : 16) : z > .9 ? -(small ? 12 : 16) : 0), small ? 14 : 18, {al: lf ? 'right' : 'left', c: TC});
  };
  /* ══ 두 꼴을 나란히 ══ 판에 모이는 전하 */
  const bothScene = (g, w, h, m) => { const {small, t} = m, B = stage(m), px = small ? 13 : 16, u = still ? 1 : key(t, [[0, 0], [1, 0], [3.2, 1], [7.4, 1], [8.6, 0]]), tp = small ? 8 : 13; split(B, small ? 6 : 16, 1, 1).forEach((L, i) => { board(g, L, small); inside(g, L, small, () => { const R = plates(m, L, {top: small ? 42 : 72, low: small ? 46 : 74}), q = i ? 1 + .6 * u : 1 + 1.5 * u, f = i ? 1 - u : 1 - u / 2; cap(g, m, R, [{a: 0, b: f, f: 1, k: 1}, {a: f, b: 1, f: i ? .5 : 0, k: 4}], {n0: small ? 6 : 10, out: (1 - u) * (i ? 1 : .5)}); pen.text(g, i ? '겹쳐' : '옆으로', L.x + L.w / 2, L.y + (small ? 15 : 26), px + 1, {halo: 0, w: 600}); pen.chip(g, `판의 전하 ${num(q, 1)}배`, L.x + L.w / 2, R.y + R.h + tp + (small ? 17 : 32), small ? 14 : 18, {c: TC}); }); }); };
  /* ══ 곡선과 함께 ══ 얇은 틈(틈의 두께 → 전기장) · 커지는 κ(κ → 용량) */
  const curveScene = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), rise = ui.rise, on = rise !== 1, [L, P] = on ? split(B, small ? 6 : 16, 1, 1) : [B, B], px = small ? 13 : 16, f = rise ? .5 : still ? .05 : key(t, [[0, .5], [1.2, .5], [4, .05], [7, .05], [8.4, .5]]), k = rise ? (still ? 30 : 4 * pow(10, key(t, [[0, 0], [1, 0], [4.4, 1], [7, 1], [8.2, 0]]))) : 4, e = M.gap(k, f), R = plates(m, L, {low: small ? 22 : 40, bat: !on}); board(g, L, small); if (on) card(g, P.x, P.y, P.w, P.h, small ? 8 : 14);
    inside(g, L, small, () => { cap(g, m, R, colsOf(1, k, f), {n0: small ? 5 : 10, bat: !on, line: on ? 1 : 0, q: on ? 1 : 0, skin: on ? 1 : 0}); if (rise) { pen.box(g, R.x + 1, R.y + R.h / 2, R.w - 2, R.h / 2, 0, `rgba(66,98,150,${.3 * (k - 4) / 36})`); pen.chip(g, `κ = ${num(k)}`, R.x + R.w / 2, R.y + R.h * .75, small ? 14 : 19, {c: KC}); if (!on) pen.text(g, '용량 ?배', R.x + R.w / 2, R.y + R.h * .25, small ? 20 : 34, {c: TC, w: 600, halo: 0}); } else pen.chip(g, 'κ = 4', R.x + R.w / 2, R.y + R.h * .8, px, {c: KC}); });
    if (!on) return; const x0 = P.x + (small ? 34 : 62), x1 = P.x + P.w - (small ? 12 : 26), y0 = P.y + P.h - (small ? 40 : 64), y1 = P.y + (small ? 34 : 56), xm = rise ? 40 : 1.5, ym = rise ? 2.2 : 440, X = v => x0 + (x1 - x0) * v / xm, Y = v => y0 - (y0 - y1) * v / ym, F = x => (rise ? M.half(1, max(1, x)).C : EV * M.gap(4, x / 3));
    pen.text(g, rise ? '용량 (배)' : small ? '틈의 E (kV/m)' : '빈 틈의 전기장 (kV/m)', P.x + (small ? 8 : 18), P.y + (small ? 14 : 24), px, {al: 'left', halo: 0, w: 600, c: TC}); for (const v of rise ? [1, 2] : [100, 200, 400]) { const top = v === (rise ? 2 : 400); pen.line(g, [[x0, Y(v)], [x1, Y(v)]], top ? C.red : '#e6e1ef', top ? (small ? 1.4 : 2) : 1.2, top ? [5, 4] : undefined); pen.text(g, v + '', x0 - (small ? 4 : 8), Y(v), px, {al: 'right', halo: 0, c: top ? C.red : C.soft}); }
    pen.line(g, [[x0, y1], [x0, y0], [x1, y0]], '#a8afb8', 1.4); for (const v of rise ? [1, 20, 40] : [0, .5, 1, 1.5]) if (!(small && (v === 1 && rise || v === .5 || v === 1))) pen.text(g, v + '', X(v), y0 + (small ? 13 : 19), px, {halo: 0, c: C.soft}); pen.text(g, rise ? '유전 상수 κ' : '틈의 두께 (mm)', x1, y0 + (small ? 29 : 44), px, {al: 'right', halo: 0, c: C.soft});
    const a = [], n = 70, v = rise ? k : f * 3; for (let i = 0; i <= n; i++) { const x = rise ? 1 + 39 * (i / n) ** 2 : 1.5 * (i / n) ** 1.6; a.push([X(x), Y(F(x))]); } pen.line(g, a, TC, small ? 2.6 : 4.4); const p = [X(v), Y(F(v))]; pen.line(g, [p, [p[0], y0]], TC, small ? 1.2 : 1.8, [4, 4]); pen.dot(g, ...p, small ? 5 : 8, TC); const rt = rise ? v < 20 : true; pen.chip(g, rise ? `${num(e, 2)}배` : kv(EV * e), p[0] + (rt ? 1 : -1) * (small ? 9 : 16), p[1] + (small ? 18 : 30), small ? 14 : 18, {al: rt ? 'left' : 'right', c: TC, W: P.x + P.w});
  };
  /* ══ 유전체 속의 빈 곳 ══ 납작한 틈 · 길쭉한 구멍. κ = 3, 10 kV/m */
  const voidScene = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), px = small ? 13 : 16, flat = ui.flat, on = (ui.flat || ui.hole) === 2, s = small ? 27 : 48, n = floor(B.w / s) | 1, x0 = B.x + (B.w - (n - 1) * s) / 2, mid = (n - 1) / 2, hw = flat ? (small ? 2 : 3) : 0, H = flat ? (small ? 52 : 92) : B.h * .74, xa = x0 + (mid - hw - .5) * s, xb = x0 + (mid + hw + .5) * s, ya = B.y + (B.h - H) / 2, yb = ya + H, r = small ? 3.6 : 6.4, e = on ? (still ? 1 : ease(t / .9)) : 0; board(g, B, small);
    inside(g, B, small, () => { pen.box(g, B.x, B.y, B.w, B.h, 0, GLASS); pen.box(g, xa, ya, xb - xa, H, 0, '#fff'); pen.line(g, [[xa, ya], [xb, ya], [xb, yb], [xa, yb], [xa, ya]], KC, small ? 1.6 : 2.6);
      for (let i = 0; i < n; i++) { const x = x0 + i * s, ph = (i * 7 % 24) / 24; if (x > xa && x < xb) { run(g, m, [[x, B.y], [x, ya]], LINE, t, {ph, skip: 2}); run(g, m, [[x, yb], [x, B.y + B.h]], LINE, t, {ph, skip: 2}); } else run(g, m, [[x, B.y], [x, B.y + B.h]], LINE, t, {ph, skip: 2}); }
      const X = x0 + mid * s, Y = (ya + yb) / 2; if (on) { g.save(); g.globalAlpha *= e; const N = flat ? (2 * hw + 1) * 3 : 1; for (let j = 0; j < N; j++) { const x = flat ? xa + (j + .5) * s / 3 : X; run(g, m, [[x, ya], [x, yb]], LINE, t, {ph: (j * 7 % 24) / 24, skip: 2}); if (flat && j % 3 !== 1) { bead(g, x, ya - r - 1, r, 1); bead(g, x, yb + r + 1, r, -1); } } g.restore(); pen.chip(g, flat ? '30 kV/m' : '10 kV/m', xb + (small ? 8 : 14), Y, small ? 14 : 20, {al: 'left', c: TC}); } else pen.text(g, '?', X, Y, small ? 28 : 52, {c: TC, w: 600, halo: 0});
      pen.chip(g, small ? '속 10 kV/m' : '유전체 속 10 kV/m', B.x + (small ? 8 : 16), B.y + (small ? 15 : 24), px, {al: 'left', c: NC}); pen.chip(g, 'κ = 3', B.x + B.w - (small ? 8 : 16), B.y + B.h - (small ? 15 : 24), px, {al: 'right', c: KC}); });
  };

  Flow.add('X22-01', {parts: [edge, layers]});
})();
