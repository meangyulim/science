/* G1-10 궤도의 모양과 에너지: ① 지구 중심에서 16,000 km 인 곳에서 옆으로 쏘는 속력만 바꾸기 ② 태양에서 1 AU 인 곳에서 같은 속력으로 방향만 바꾸어 던지기.
   궤도와 지구의 크기는 한 화면 안에서 같은 비율, 위성과 돌은 크게 그렸다. 에너지는 1 kg 의 값(MJ). 계산은 G1-10-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_10;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2} = Math, TAU = 2 * PI;
  const VEL = C.blue, KE = C.orange, KET = C.orangeT, DEEP = '#5563b5', SUM = C.plum, SIZE = C.green, TIME = '#7b5a2e', OUT = C.red, GREY = '#76838f', PULL = C.red, HOTS = ['#2f7f86', C.blue, C.plum];
  const R0 = M.R0, km = v => num(round(v / 100) * 100).replace(/\B(?=(\d{3})+(?!\d))/g, ','), mj = v => num(v, 1), hours = s => M.period(M.axis(s)) / 3600;
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  /* 흰 테를 두른 화살표 */
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y); if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.4); pen.area(g, P, c);
  };

  /* ── 하늘 · 지구 · 태양 · 위성 · 돌 ── */
  const STAR = Array.from({length: 90}, (_, i) => [(i * .6180339 + .13) % 1, (i * .7548776 + .37) % 1, i % 7 ? 1.1 : 2]);
  const space = (g, w, h, m) => {
    const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#eef2fc'); s.addColorStop(.55, '#dfe6f8'); s.addColorStop(1, '#e9e5f7'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (const [a, b, r] of STAR) { const x = a * w; if (x < m.A.x0 - 30) continue; pen.dot(g, x, b * h, m.small ? r * .8 : r, r > 1.5 ? '#fff' : 'rgba(126,134,190,.42)'); }
  };
  /* 북극 위에서 내려다본 지구 */
  const earth = (g, x, y, R, a) => {
    const s = g.createRadialGradient(x, y, R * .97, x, y, R * 1.2); s.addColorStop(0, 'rgba(120,175,235,.55)'); s.addColorStop(1, 'rgba(120,175,235,0)'); pen.dot(g, x, y, R * 1.2, s);
    pen.ball(g, x, y, R, '#4f94d4');
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.translate(x, y); g.rotate(-a);
    for (const [r, t, c, d, o] of [[.62, .2, .42, .3, .4], [.7, 1.2, .3, .36, .2], [.6, 2.5, .3, .42, .1], [.82, 3.2, .3, .22, .4], [.66, 4.4, .44, .24, .9], [.86, 5.4, .24, .2, 0]]) oval(g, cos(t) * r * R, sin(t) * r * R, c * R, d * R, '#7dbb6c', o + t);
    oval(g, 0, 0, R * .24, R * .2, '#fff', .4); oval(g, R * .08, -R * .1, R * .16, R * .12, '#eef5fb', .4); g.restore();
  };
  const sun = (g, x, y, r, t = 0) => {
    const s = g.createRadialGradient(x, y, r * .6, x, y, r * 3.2); s.addColorStop(0, 'rgba(255,196,60,.7)'); s.addColorStop(.35, 'rgba(255,214,120,.32)'); s.addColorStop(1, 'rgba(255,228,160,0)'); pen.dot(g, x, y, r * 3.2, s);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .12, q = r * (i % 2 ? 1.52 : 1.7); pen.line(g, [[x + cos(a) * r * 1.22, y + sin(a) * r * 1.22], [x + cos(a) * q, y + sin(a) * q]], 'rgba(240,160,30,.75)', max(1.4, r * .11)); }
    pen.ball(g, x, y, r, '#f6b02c');
  };
  /* 위성: 태양 전지판이 앞뒤로 뻗는다. a 는 가는 방향 */
  const craft = (g, x, y, r, a = 0, c = '#c46a2c') => {
    g.save(); g.translate(x, y); g.rotate(a + PI / 2);
    pen.box(g, -r * 1.9, -r * .44, r * 3.8, r * .88, 2, '#fff'); pen.box(g, -r * 1.8, -r * .36, r * 3.6, r * .72, 1.5, '#4470c2');
    for (const i of [-1.4, -1, 1, 1.4]) pen.line(g, [[i * r, -r * .36], [i * r, r * .36]], 'rgba(255,255,255,.55)', 1);
    pen.box(g, -r * .68, -r * .78, r * 1.36, r * 1.56, r * .22, '#fff'); pen.box(g, -r * .58, -r * .68, r * 1.16, r * 1.36, r * .2, c); pen.dot(g, 0, -r * .1, r * .26, '#ffe9cf'); g.restore();
  };
  const rock = (g, x, y, r, c = '#8b7a68') => {
    const P = [[-1, -.2], [-.6, -.85], [.15, -1], [.85, -.6], [1, .1], [.6, .8], [-.1, .95], [-.8, .6]].map(([a, b]) => [x + a * r, y + b * r]);
    pen.line(g, [...P, P[0]], '#fff', max(2, r * .5)); pen.area(g, P, c); pen.dot(g, x - r * .3, y - r * .3, r * .24, 'rgba(255,255,255,.4)'); pen.dot(g, x + r * .35, y + r * .2, r * .2, 'rgba(40,30,20,.3)');
  };
  /* 궤도의 길: 한 바퀴 전체와, 쏜 뒤 t 까지 지나온 길 */
  const whole = (o, X, Y, n = 150) => { const L = [], F = o.e < 1 ? PI : Math.acos(-1 / o.e) * .985; for (let i = 0; i <= n; i++) { const q = o.pt(o.e < 1 ? -F + 2 * F * i / n : F * i / n); L.push([X(q.x), Y(q.y)]); } return L; };
  const trail = (o, X, Y, t, n = 80) => { const L = []; for (let i = 0; i <= n; i++) { const q = o.at(t * i / n); L.push([X(q.x), Y(q.y)]); } return L; };
  const heading = (o, t) => { const d = Number.isFinite(o.T) ? o.T * 1e-4 : 2, a = o.at(t), b = o.at(t + d); return atan2(-(b.y - a.y), b.x - a.x); };
  /* 바깥쪽 흰 테를 두른 길 */
  const way = (g, L, c, w, dash) => { if (!dash) pen.line(g, L, 'rgba(255,255,255,.75)', w + 3); pen.line(g, L, c, w, dash); };

  /* ══ 1. 속력 ══ */
  const E1 = s => M.energy(s.v), A1 = s => M.axis(E1(s)), kd = s => M.kind(s.v), away = s => E1(s) >= 0, cache = {}, orb = v => cache[v] || (cache[v] = M.shoot(v)), KC = {fall: KET, circle: SIZE, ellipse: VEL, escape: OUT};
  const RATE = M.period(R0) / 3.7;                               // 화면 1초가 실제 몇 초
  /* 화면에 담을 크기(km): 왼쪽, 오른쪽, 위아래 */
  const seen = v => { const o = orb(v); return {l: max(R0, M.R), r: min(o.far, 96000), b: min(o.e < 1 ? o.b : 1e9, 40000)}; };
  const rim = L => L.reduce((q, v) => { const s = seen(v); return {l: max(q.l, s.l), r: max(q.r, s.r), b: max(q.b, s.b)}; }, {l: 0, r: 0, b: 0});
  /* 에너지 기둥 하나: 0 에서 아래로 위치 에너지만큼 파인 우물에 운동 에너지를 채운다 */
  const well = (g, x, y0, bw, k, lo, U, K, o = {}) => {
    const Y = e => y0 - e * k, E = U + K;
    pen.box(g, x - 3, Y(0), bw + 6, Y(lo) - Y(0) + 3, 4, '#e7ebf3');
    g.fillStyle = DEEP; g.fillRect(x, Y(U), bw, max(0, Y(lo) - Y(U)));
    g.fillStyle = 'rgba(255,255,255,.18)'; for (let y = Y(U) + 6; y < Y(lo) - 2; y += 9) g.fillRect(x, y, bw, 2);
    g.fillStyle = KE; g.fillRect(x, Y(E), bw, max(0, Y(U) - Y(E)));
    pen.line(g, [[x - 3, Y(0)], [x - 3, Y(lo) + 3], [x + bw + 3, Y(lo) + 3], [x + bw + 3, Y(0)]], '#8b97a2', 2);
    if (o.top !== 0) pen.line(g, [[x - 6, Y(E)], [x + bw + 6, Y(E)]], E < 0 ? SUM : OUT, o.w || 4);
    return Y;
  };
  /* 오른쪽 에너지 카드. q 는 지금 자리 */
  const energyCard = (g, m, x, y, w, h, q, o = {}) => {
    const {s, small} = m, px = small ? 13 : 15, U = M.pot(q.r), E = E1(s), K = E - U, or = orb(s.v), lo = -(o.lo || max(27, min(62.5, M.GM / max(or.near, M.R)) * 1.05)), up = max(6, E + 3), y0 = y + (small ? 24 : 44), H = h - (small ? 32 : 62), k = H / (up - lo), z = y0 + up * k, bw = small ? 26 : 54, bx = x + (small ? 9 : 22);
    card(g, x, y, w, h); pen.text(g, small ? '1 kg (MJ)' : '1 kg의 에너지 (MJ)', x + w / 2, y + (small ? 12 : 22), px, {halo: 0, w: 600});
    const Y = well(g, bx, z, bw, k, lo, U, K), tx = bx + bw + (small ? 7 : 14), R = x + w - (small ? 5 : 12);
    pen.line(g, [[bx - (small ? 5 : 10), Y(0)], [R, Y(0)]], C.ink, small ? 1.6 : 2.2, [6, 4]);
    pen.text(g, small ? '0' : '0 벗어나는 높이', R, Y(0) - (small ? 8 : 12), px, {al: 'right', halo: 3, w: 600});
    const gap = Y(E) - Y(0), sp = small ? 20 : 27;
    const L = []; const put = (t, c, at) => L.push([t, c, at]);
    if (E < 0) { pen.span(g, tx, Y(0) + 2, tx, Y(E) - 2, SUM, small ? 2 : 3, small ? 4 : 5); put(small ? `−${mj(-E)}` : `모자란 ${mj(-E)}`, SUM, clamp(Y(E / 2), Y(0) + 14, 1e4)); } else put(small ? `+${mj(E)}` : `남는 ${mj(E)}`, OUT, Y(0) + sp * .75);
    put(small ? `운동 ${num(K)}` : `운동 ${mj(K)}`, KET, clamp(Y(U + K / 2), Y(max(E, U)) + 0, 1e4)); put(small ? `위치 ${num(U)}` : `위치 ${mj(U)}`, DEEP, min(Y(U) + sp * .55, Y(lo) - 4));
    for (let i = 1; i < 3; i++) if (L[i][2] < L[i - 1][2] + sp) L[i][2] = L[i - 1][2] + sp;
    for (let i = 2, e = Y(lo) + 2; i >= 0; i--) { if (L[i][2] > e) L[i][2] = e; e = L[i][2] - sp; }
    for (const [t, c, at] of L) pen.text(g, t, small ? R : tx + 12, at, small ? 13 : 16, {al: small ? 'right' : 'left', halo: 3, c, w: 600});
    return gap;
  };
  const geo1 = m => {
    const {w, h, A, small, ui, mem} = m, cw = ui.card || ui.laps ? (small ? 112 : 218) : 0, x0 = A.x0 + (small ? 4 : 16), x1 = w - cw - (small ? 6 : 22) - (cw ? (small ? 8 : 18) : 0), W = x1 - x0, H = h - A.y0, z = mem.z || rim(shown(m));
    const k = min(W * (small ? .9 : .88) / (z.l + z.r), (H - (small ? 22 : 54)) / (2 * z.b)), cx = x0 + (W - (z.l + z.r) * k) / 2 + z.l * k, cy = A.y0 + H * .5 + (small ? 0 : 6);
    return {k, cx, cy, cw, W, H, x0, x1, X: x => cx + x * k, Y: y => cy - y * k, vz: small ? 8 : 15, sr: small ? 5.4 : 10};
  };
  /* 이 단계에서 보여 주는 속력들 */
  const shown = m => m.ui.many ? m.ui.many : [m.s.v, ...(m.ui.gh ? [m.b.v] : [])];
  const satOf = (v, t) => {
    const o = orb(v);
    let T = t; const fall = o.near < M.R;
    if (fall) { let a = 0, b = o.T / 2; if (o.at(t).r < M.R || t > o.T / 2) { for (let i = 0; i < 30; i++) { const c2 = (a + b) / 2; if (o.at(c2).r > M.R) a = c2; else b = c2; } T = min(t, a); } }
    return {o, T, hit: fall && T < t, q: o.at(T)};
  };
  const speed = {
    k: '속력', nick: '속력과 크기',
    s: {v: 5}, b: {v: 5}, act: 'v', cols: '1.05fr 1.1fr 1.1fr 1.05fr',
    n: {
      v: {i: 1, at: [0, .5], n: '쏘는 속력', u: 'km/s', min: 3, max: 8, step: .1, d: 1, x0: 3, c: VEL},
      E: {at: [1, .5], n: '전체 에너지 (1 kg)', u: 'MJ', d: 1, c: SUM, f: E1, lo: () => -25, hi: () => 10, tag: () => '', e: s => `${tint(KET, `½ × ${num(s.v, 1)}²`)} − ${tint(DEEP, '25')}`},
      a: {at: [2, .5], n: '궤도의 긴반지름', c: SIZE, un: s => (away(s) ? '' : 'km'), f: s => (away(s) ? 9e4 : min(A1(s), 9e4)), hi: () => 9e4, lo: () => 0, fmt: (x, s) => (away(s) ? '끝없이' : km(A1(s))), tag: (s, b) => (away(s) || away(b) ? '' : Flow.times(A1(s) / A1(b))), e: s => (away(s) ? '모자란 에너지가 없어요' : `200,000 ÷ ${tint(SUM, mj(-E1(s)))}`)},
      T: {at: [3, .5], n: '한 바퀴 도는 시간', c: TIME, t: TIME, un: s => (away(s) ? '' : '시간'), f: s => (away(s) ? 80 : min(hours(E1(s)), 80)), hi: () => 80, lo: () => 0, fmt: (x, s) => (away(s) ? '안 돌아와요' : num(hours(E1(s)), hours(E1(s)) < 99 ? 1 : 0)), tag: (s, b) => (away(s) || away(b) ? '' : Flow.times(hours(E1(s)) / hours(E1(b)))), e: s => (away(s) ? '점점 멀어지기만 해요' : '긴반지름³의 제곱근에 비례')},
    },
    l: [['v', 'E', '운동 에너지를 더해요'], ['E', 'a', '덜 모자라면 커요'], ['a', 'T', '클수록 오래']],
    enter(m) { m.mem = {t: 0, v: m.s.v, z: null}; },
    touch(m) { m.mem.t = 0; },
    tick(m, e) {
      const {mem, ui, s} = m; if (s.v !== mem.v) { mem.v = s.v; if (!ui.many) mem.t = 0; }
      const z = rim(shown(m)); if (!mem.z) mem.z = z; else for (const q of ['l', 'r', 'b']) mem.z[q] = mix(mem.z[q], z[q], still ? 1 : min(1, e * 4));
      if (ui.wait) { mem.t = 0; return; }
      if (still) { mem.t = ui.many ? RATE * 1.15 : Number.isFinite(orb(s.v).T) ? orb(s.v).T * .3 : RATE * 3; return; }
      if (ui.many) { mem.t += e * RATE * (ui.open ? 1.5 : 1); if (ui.open && mem.t > RATE * 15) mem.t = 0; if (ui.laps && mem.t > orb(6).T) { mem.t = orb(6).T; mem.rest = (mem.rest || 0) + e; if (mem.rest > 1.6) { mem.rest = 0; mem.t = 0; } } return; }
      const o = orb(s.v), fall = kd(s) === 'fall', long = !(o.T < RATE * 11), cyc = fall ? o.T * .62 : long ? RATE * 13 : o.T;
      mem.t += e * RATE * (long ? 1.4 : 1); if (mem.t > cyc) { mem.t -= cyc; if (fall || long) mem.t = 0; }
    },
    steps: [
      {
        k: '예상', h: '1.2배 빠르게 쏘면<br>얼마나 멀리 갈까요?', p: '위성이 지구 중심에서 16,000 km 떨어진 원을 5 km/s로 돌아요. 같은 자리에서 6 km/s로 쏘면 가장 먼 곳은 지금의 몇 배일까요?',
        s: {v: 5}, show: [], fix: 1, ui: {arrow: 1}, ask: ['1.2배', '약 1.4배', '약 2.6배'],
        a: {h: '약 2.6배인<br>41,100 km까지 가요', s: {v: 6}, show: [], ui: {gh: 1, arrow: 1, rule: 1}, p: ['속력만큼만 멀어질 것 같지요. 그런데 속력을 조금만 높여도 궤도가 훌쩍 커져요.', '속력의 제곱을 떠올렸군요. 실제로는 그보다도 더 멀리 가요.', '맞아요. 속력을 조금만 높여도 궤도가 훌쩍 커져요. 왜 이렇게 많이 커질까요?']},
        go: '왜 이렇게 커질까요?',
      },
      {
        k: '세 갈래', h: '느리면 안쪽으로, 빠르면<br>바깥쪽으로 길쭉해요', p: '셋을 같은 자리에서 함께 쏘았어요. 5 km/s면 원이에요. 4 km/s면 쏜 자리가 가장 먼 점, 6 km/s면 쏜 자리가 가장 가까운 점이 돼요.',
        s: {v: 5}, show: [], lit: ['v'], fix: 1, ui: {many: [4, 5, 6], tri: 1},
      },
      {
        k: '에너지', h: '멀어질수록 느려지지만<br>합은 그대로예요', p: '아주 먼 곳을 0으로 잡으면 지구 곁의 위치 에너지는 빼기 값이에요. 위성이 올라가면 남색 바닥이 높아지고 그만큼 운동 에너지가 줄어요. 꼭대기는 언제나 −7 MJ이에요.',
        s: {v: 6}, show: ['E'], lit: ['v', 'E'], fix: 1, ui: {card: 1, live: 1},
      },
      {
        k: '크기', h: ({s}) => (away(s) ? '모자란 에너지가 없으면<br>긴지름도 없어요' : '모자란 에너지가 줄면<br>그만큼 길어져요'), p: '0까지 모자란 에너지와 긴지름을 곱하면 언제나 400,000이에요. 네모의 높이가 줄면 폭이 늘어나지요. 속력을 바꿔 보세요. <b>E = −GMm/2a</b>',
        s: {v: 6}, show: ['E', 'a'], lit: ['v', 'E', 'a'], ui: {rect: 1, gh: 1},
      },
      {
        k: '벗어나기', h: '꼭대기가 0에 닿으면<br>돌아오지 않아요', p: '원 궤도는 운동 에너지가 12.5, 모자란 에너지도 12.5예요. 그래서 운동 에너지가 딱 2배, 속력이 √2배인 7.07 km/s면 모자란 것이 없어져요.',
        s: {v: 7.1}, show: ['E', 'a'], lit: ['v', 'E', 'a'], fix: 1, ui: {many: [5, 6, 6.6, 7.07, 7.5], open: 1},
      },
      {
        k: '합치기', h: '1.2배 빨라지면 한 바퀴가<br>2.4배 오래 걸려요', p: '6 km/s면 18 − 25 = −7 MJ이에요. 긴지름은 400,000 ÷ 7, 약 57,100 km예요. 궤도가 커지고 먼 곳에서 느려져서 한 바퀴가 5.6시간에서 13.3시간으로 늘어요.',
        s: {v: 6}, fix: 1, ui: {many: [5, 6], laps: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => ({fall: `${num(s.v, 1)} km/s로 쏘면<br>지구에 떨어져요`, circle: `${num(s.v, 1)} km/s로 쏘면<br>원을 그리며 돌아요`, ellipse: `${num(s.v, 1)} km/s로 쏘면 ${s.v < 5 ? '지구에서' : '최대'}<br>${km(s.v < 5 ? orb(s.v).near : orb(s.v).far)} km까지 ${s.v < 5 ? '다가가요' : '멀어져요'}`, escape: `${num(s.v, 1)} km/s로 쏘면<br>돌아오지 않아요`}[kd(s)]), p: '파란 화살표를 끌거나 막대로 속력을 바꿔 보세요. 7.0과 7.1 km/s는 0.1 차이인데 운명이 갈려요. <b>½v² − GM/r = −GM/2a</b>',
        s: {v: 5.6}, ui: {card: 1, live: 1, arrow: 1, gh: 1, c: 1, rule: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '지구에 떨어지지 않는<br>가장 느린 속력을 찾으세요', p: '느리게 쏠수록 반대쪽에서 지구에 가까워져요. 지구의 반지름은 6,400 km이고 공기는 없다고 봐요.',
            s: {v: 4.6}, b: {v: 5}, show: [], ui: {arrow: 1, c: 1, wait: 1}, btn: '쏘기', throw: m => { const o = orb(m.s.v); return m.s.v > 7 ? 3 : min(o.T * .55 / RATE, 3) + .4; }, after: {card: 1, live: 1, near: 1, c: 0},
            ok: m => abs(m.s.v - 3.8) < .02, yes: '맞았어요. 3.8 km/s예요', yp: '½ × 3.8² − 25 ≈ −17.8 MJ이고, 긴지름은 400,000 ÷ 17.8 ≈ 22,500 km예요. 쏜 쪽이 16,000 km니까 반대쪽은 약 6,500 km예요. 땅 위로 겨우 비껴가요.',
            no: ({s}) => (s.v < 3.8 ? '지구에 떨어졌어요. 조금 더 빨라야 해요.' : `가장 가까울 때 ${km(orb(s.v).near)} km예요. 더 느려도 떨어지지 않아요.`),
          },
          {
            h: '4 km/s로 쏜 위성은<br>지구에 얼마나 다가올까요?', p: '1 kg의 에너지는 ½ × 4² − 25 = −17 MJ이에요. 긴지름은 400,000 ÷ 17로 구해요. 쏜 자리는 지구 중심에서 16,000 km예요.',
            s: {v: 4}, b: {v: 4}, show: ['E'], fix: 1, ui: {arrow: 1, half: 1}, after: {half: 0, near: 1}, ask: ['약 7,500 km', '약 11,800 km', '약 23,500 km'], ok: 0,
            yes: '맞았어요. 약 7,500 km예요', yp: '긴지름은 400,000 ÷ 17 ≈ 23,500 km예요. 한쪽 끝까지가 16,000 km니까 다른 쪽 끝까지는 23,500 − 16,000 = 7,500 km예요.',
            why: ['', '긴반지름이에요. 타원의 가운데에서 잰 길이인데, 지구는 가운데에 있지 않아요.', '긴지름이에요. 이 길이에 쏜 자리까지의 16,000 km도 들어 있어요.'],
          },
          {
            h: '원으로 돌던 위성의 속력을<br>1.5배로 높이면요?', p: '16,000 km 원을 5 km/s로 돌던 위성이 엔진을 켜서 7.5 km/s가 됐어요.',
            s: {v: 5}, b: {v: 5}, show: [], fix: 1, ui: {arrow: 1}, after: {gh: 1, card: 1, live: 1}, then: m => { m.set({v: 7.5}, 'v'); m.mem.t = 0; }, ask: ['1.5배 큰 원을 돈다', '아주 길쭉한 타원을 돈다', '지구로 돌아오지 않는다'], ok: 2,
            yes: '맞았어요. 돌아오지 않아요', yp: '운동 에너지가 1.5² = 2.25배예요. 2배면 0에 닿으니 넘친 거예요. 28.1 − 25 = 3.1 MJ이 남아서 아주 먼 곳에서도 2.5 km/s로 멀어져요.',
            why: ['큰 원을 도는 위성은 오히려 더 느려요. 속력을 높이면 원이 깨져요.', '타원이 되려면 전체 에너지가 0보다 작아야 해요. 운동 에너지가 몇 배가 됐을까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = geo1(m); return [{id: 'v', x: G.X(-R0), y: G.Y(0) + m.s.v * G.vz, r: 36}]; },
    pull(m, id, x, y) { const G = geo1(m); m.mem.t = 0; m.set({v: clamp(round((y - G.Y(0)) / G.vz * 10) / 10, 3, 8)}, 'v'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, mem, A, fs} = m; space(g, w, h, m); if (ui.rect) return rects(g, w, h, m);
      if (ui.open) return fan(g, w, h, m);
      const G = geo1(m), {X, Y, k, cx, cy, sr} = G, L0 = [X(-R0), Y(0)], spin = (mem.t || 0) / 86164 * TAU;
      const list = ui.many ? ui.many.map((v, i) => [v, ui.laps ? [SIZE, VEL][i] : [KET, SIZE, VEL][i]]) : [[s.v, KC[kd(s)]]];
      if (ui.gh && abs(b.v - s.v) > .04) pen.line(g, whole(orb(b.v), X, Y), 'rgba(90,104,116,.7)', small ? 1.6 : 2.4, [6, 5]);
      const sats = list.map(([v, c]) => {
        const S = satOf(v, mem.t || 0), o = S.o;
        if (!ui.wait) { if (Number.isFinite(o.T) && o.T < 3e6) pen.line(g, whole(o, X, Y), c + '66', small ? 2 : 3); way(g, trail(o, X, Y, Number.isFinite(o.T) && S.T > o.T ? 0 : S.T), c, small ? 2.6 : 4.2); if (Number.isFinite(o.T) && S.T >= o.T) way(g, whole(o, X, Y), c, small ? 2.6 : 4.2); }
        return {...S, v, c};
      });
      earth(g, cx, cy, M.R * k, spin);
      pen.dot(g, ...L0, small ? 3.4 : 6, '#fff'); pen.dot(g, ...L0, small ? 2.2 : 4, C.ink);
      const S = sats[0], o = S.o;
      if (ui.half) { pen.line(g, whole(o, X, Y), 'rgba(35,96,196,.35)', small ? 2 : 3); pen.line(g, [L0, [cx, cy]], C.ink, 2, [5, 4]); pen.chip(g, '16,000 km', X(-R0 * .62), Y(0) - (small ? 15 : 24), fs, {W: w}); }
      if (ui.rule && o.e < 1 && o.far < 9.6e4 && o.near > M.R) {
        const f = s.v < 5 ? o.near : o.far, y = small ? 14 : 24;
        pen.span(g, L0[0], cy, cx, cy, C.ink, small ? 1.8 : 2.6, small ? 4 : 6); pen.span(g, cx, cy, X(f), cy, KC[kd(s)], small ? 1.8 : 2.6, small ? 4 : 6);
        pen.chip(g, `${km(f)} km`, X(f * .5) + (small ? 6 : 20), cy + y, fs, {c: KC[kd(s)], W: w}); if (!small || !ui.card) pen.chip(g, '16,000 km', X(-R0 * .55), cy - y, fs, {W: w});
      }
      if (ui.near) { const x = X(o.near); pen.span(g, cx, cy, x, cy, C.ink, small ? 2 : 3, small ? 5 : 7); pen.chip(g, `${km(o.near)} km`, x + (small ? 6 : 14), cy + (small ? 16 : 30), fs, {al: small ? 'center' : 'left', W: w}); }
      if (o.far >= 9.6e4 && !ui.many && !ui.wait) pen.chip(g, o.e < 1 ? `가장 먼 곳은 ${round(o.far / 1e4)}만 km` : '돌아오지 않아요', G.x1 - (small ? 0 : 10), A.y0 + (small ? 10 : 20), fs, {al: 'right', c: KC[kd(s)], W: w});
      /* 이름표 */
      if (ui.tri) for (const [v, x, y, c, t] of [[4, -.35, -.58, KET, '4 km/s'], [5, .06, 1.13, SIZE, '5 km/s 원'], [6, 1.1, 1.72, VEL, '6 km/s']]) pen.chip(g, t, X(x * R0), clamp(Y(y * R0), A.y0 + (small ? 6 : 14), h - 14), fs, {c, W: w});
      if (ui.laps) {
        /* 지난 시간과 바퀴 수 */
        const x = w - G.cw - (small ? 6 : 22), y = A.y0 + (small ? 0 : 6), H = h - y - (small ? 8 : 26), px = small ? 13 : 16; card(g, x, y, G.cw, H);
        pen.text(g, '지난 시간', x + G.cw / 2, y + (small ? 14 : 30), px, {halo: 0, c: C.soft}); pen.text(g, `${num((mem.t || 0) / 3600, 1)}시간`, x + G.cw / 2, y + (small ? 35 : 64), small ? 17 : 28, {halo: 0, w: 600});
        sats.forEach((q, i) => {
          const n = q.T / q.o.T, Y0 = y + H * (small ? .33 : .3) + i * H * (small ? .34 : .35), r2 = small ? 8.5 : 15, st = small ? 23 : 42;
          pen.text(g, small ? `${num(q.v)} km/s` : `${num(q.v)} km/s로 쏜 위성`, x + G.cw / 2, Y0, px, {halo: 0, w: 600, c: q.c});
          for (let j = 0; j < 3; j++) { const X1 = x + G.cw / 2 + (j - 1) * st, Y1 = Y0 + (small ? 18 : 34), f = clamp(n - j, 0, 1); pen.dot(g, X1, Y1, r2, '#eef1f6'); if (f > 0) { g.beginPath(); g.moveTo(X1, Y1); g.arc(X1, Y1, r2, -PI / 2, -PI / 2 + TAU * f); g.closePath(); g.fillStyle = q.c; g.fill(); } ring(g, X1, Y1, r2, q.c, small ? 1.6 : 2.2); }
          pen.text(g, small ? `${num(q.o.T / 3600, 1)}시간` : `한 바퀴 ${num(q.o.T / 3600, 1)}시간`, x + G.cw / 2, Y0 + (small ? 37 : 66), px, {halo: 0});
        });
      }
      for (const q of sats) {
        const t = ui.wait ? 0 : q.T, p = q.o.at(t), x = X(p.x), y = Y(p.y), a = heading(q.o, t);
        if (ui.arrow && (ui.c || ui.wait || t < RATE * .45 || ui.half)) { force(g, ...L0, L0[0], L0[1] + q.v * G.vz, VEL, small ? 4 : 6.5); pen.chip(g, `${num(q.v, 1)} km/s`, L0[0] + (ui.c ? (small ? 16 : 24) : small ? 9 : 16), L0[1] + q.v * G.vz + (small ? 0 : 4), fs, {al: 'left', c: VEL, W: w}); }
        if (x > G.x1 + (G.cw ? 0 : 30)) continue;
        if (q.hit) { for (let i = 0; i < 7; i++) { const u = atan2(-(cy - y), x - cx), z = atan2(y - cy, x - cx) + (i - 3) * .34, l = small ? 14 : 28; pen.line(g, [[x + cos(z) * 5, y + sin(z) * 5], [x + cos(z) * l, y + sin(z) * l]], KE, small ? 2 : 3.4); } continue; }
        craft(g, x, y, sr, a, q.c === VEL ? '#c46a2c' : q.c === SIZE ? '#2f8f5c' : '#c46a2c');
        if (ui.live && !ui.c && y < h - 24 && y > A.y0) { const l = p.v * G.vz * .8; force(g, x, y, x + cos(a) * l, y + sin(a) * l, VEL, small ? 4 : 6); pen.chip(g, `${num(p.v, 1)} km/s`, clamp(x + cos(a) * (l + (small ? 26 : 40)), G.x0 + 40, G.x1 - 30), clamp(y + sin(a) * (l + (small ? 10 : 18)), A.y0 + 10, h - 14), fs, {c: VEL, W: w}); }
      }
      if (ui.card) { const p = ui.wait ? orb(s.v).at(0) : S.q, top = A.y0 + (small ? 0 : 6); energyCard(g, m, w - G.cw - (small ? 6 : 22), top, G.cw, h - top - (small ? 8 : 26), {r: max(p.r, M.R)}); }
      for (const q of speed.knobs(m)) pen.knob(g, q.x, q.y, VEL, 'y', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
    },
  };
  /* 모자란 에너지 × 긴지름 = 400,000: 왼쪽은 궤도, 오른쪽은 넓이가 같은 네모 */
  const rects = (g, w, h, m) => {
    const {s, b, small, mem, A, fs} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 6 : 24), W = x1 - x0, cw = W * (small ? .52 : .5), top = A.y0 + (small ? 0 : 6), ch = h - top - (small ? 8 : 26), cx0 = x1 - cw, lw = W - cw - (small ? 6 : 20), z = mem.z || rim(shown(m)), px = small ? 13 : 15;
    const k = min(lw * .94 / (z.l + z.r), (ch - (small ? 40 : 70)) / (2 * z.b)), ox = x0 + (lw - (z.l + z.r) * k) / 2 + z.l * k, oy = top + ch * .46, X = x => ox + x * k, Y = y => oy - y * k, o = orb(s.v), out = o.e >= 1, c = KC[kd(s)];
    g.save(); g.beginPath(); g.rect(A.x0 - 30, 0, lw + 30 + (x0 - A.x0) + 6, h); g.clip();
    pen.line(g, whole(orb(b.v), X, Y), GREY, small ? 1.6 : 2.4, [6, 5]); way(g, whole(o, X, Y), c, small ? 2.6 : 4.4);
    earth(g, ox, oy, M.R * k, (mem.t || 0) / 86164 * TAU);
    const S = satOf(s.v, mem.t || 0), a = heading(S.o, S.T); craft(g, X(S.q.x), Y(S.q.y), small ? 5.4 : 10, a); g.restore();
    if (!out && o.far < 9.6e4) { const y = min(oy + min(z.b, max(o.b, orb(b.v).b)) * k + (small ? 12 : 22), top + ch - (small ? 20 : 34)); pen.span(g, X(-max(R0, o.near === R0 ? R0 : o.far)), y, X(s.v < 5 ? o.near : o.far), y, SIZE, small ? 2.2 : 3.4, small ? 4 : 6); pen.chip(g, `${small ? '' : '긴지름 '}${km(o.a * 2)} km`, (X(-R0) + X(s.v < 5 ? o.near : o.far)) / 2, y + (small ? 13 : 22), fs, {c: SIZE, W: cx0 - 4}); }
    /* 네모 */
    card(g, cx0, top, cw, ch);
    const l = cx0 + (small ? 26 : 50), r = x1 - (small ? 8 : 22), bt = top + ch - (small ? 34 : 54), t = top + (small ? 24 : 46), GX = v => l + (r - l) * v / 9e4, GY = v => bt - (bt - t) * v / 19;
    pen.text(g, small ? '모자란 에너지' : '모자란 에너지 (MJ)', cx0 + (small ? 7 : 14), top + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: SUM}); pen.text(g, small ? '긴지름(만 km)' : '긴지름 (만 km)', r, bt + (small ? 25 : 40), px, {al: 'right', halo: 0, w: 600, c: SIZE});
    for (const v of [5, 10, 15]) { pen.line(g, [[l, GY(v)], [r, GY(v)]], '#e8edf2', 1.2); pen.text(g, v, l - (small ? 5 : 9), GY(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of [2, 4, 6, 8]) pen.text(g, v, GX(v * 1e4), bt + (small ? 11 : 17), px, {halo: 0, c: C.soft});
    const C1 = []; for (let i = 0; i <= 60; i++) { const v = 21100 + (9e4 - 21100) * i / 60; C1.push([GX(v), GY(4e5 / v)]); } pen.line(g, C1, 'rgba(160,58,148,.3)', small ? 2 : 3, [5, 5]);
    const box = (v, f, st, wd) => { const E = -M.energy(v); if (E <= 0) return null; const D = 4e5 / E, x = min(GX(D), r); g.fillStyle = f; g.fillRect(l, GY(E), x - l, bt - GY(E)); g.strokeStyle = st; g.lineWidth = wd; g.strokeRect(l, GY(E), x - l, bt - GY(E)); return [x, GY(E), D, E]; };
    if (abs(b.v - s.v) > .04) { const q = box(b.v, 'rgba(120,132,145,.22)', GREY, small ? 1.6 : 2); if (q && !small) pen.text(g, `${num(b.v, 1)} km/s`, l + 10, q[1] + (s.v > b.v ? 18 : -14), px, {al: 'left', c: GREY, w: 600}); }
    const q = box(s.v, 'rgba(160,58,148,.24)', SUM, small ? 2.4 : 3.6);
    if (q) { const mid = [(l + q[0]) / 2, (q[1] + bt) / 2], tall = bt - q[1] > (small ? 22 : 34); if (tall) pen.text(g, small ? '400,000' : `${mj(q[3])} × ${km(q[2])} ≈ 400,000`, max(mid[0], l + (small ? 28 : 116)), mid[1] + (tall && !small ? 6 : 0), small ? 13 : 16, {w: 600, c: SUM}); if (!small) pen.chip(g, `${num(s.v, 1)} km/s`, min(q[0], r - 40), q[1] - 20, 16, {c}); } else pen.chip(g, '0을 넘었어요', (l + r) / 2, (t + bt) / 2, fs, {c: OUT});
    pen.line(g, [[l, t - 6], [l, bt], [r + 4, bt]], '#8b97a2', 1.8);
  };
  /* 다섯 속력을 함께: 왼쪽은 궤도, 오른쪽은 에너지 기둥 */
  const fan = (g, w, h, m) => {
    const {ui, small, mem, A, fs} = m, x0 = A.x0 + (small ? 2 : 10), x1 = w - (small ? 6 : 24), W = x1 - x0, cw = W * (small ? .5 : .46), top = A.y0 + (small ? 0 : 6), ch = h - top - (small ? 8 : 26), cx0 = x1 - cw, lw = W - cw - (small ? 4 : 12), k = min(lw / 118000, ch / 96000), ox = x0 + 19000 * k, oy = top + ch * .46, X = x => ox + x * k, Y = y => oy - y * k, px = small ? 13 : 15, L = ui.many, col = v => (M.energy(v === 7.07 ? 7.0711 : v) >= 0 ? OUT : VEL);
    g.save(); g.beginPath(); g.rect(A.x0 - 30, A.y0 - 6, cx0 - A.x0 + 26, h); g.clip();
    for (const v of L) { const o = orb(v === 7.07 ? 7.072 : v); pen.line(g, whole(o, X, Y, 260), col(v) + (v === 5 || v === 7.07 ? 'cc' : '77'), small ? 1.8 : 3, v === 7.07 ? [8, 5] : null); }
    earth(g, ox, oy, M.R * k, (mem.t || 0) / 86164 * TAU);
    for (const v of L) { const o = orb(v === 7.07 ? 7.072 : v), t = mem.t || 0, q = o.at(t); craft(g, X(q.x), Y(q.y), small ? 4 : 7.5, heading(o, t), col(v) === OUT ? '#c23a2b' : '#c46a2c'); }
    g.restore();
    const tagAt = small ? [[7.5, 26000, -43000]] : [[6, 34000, 25000], [6.6, 74000, 37500], [7.07, 23500, -40500], [7.5, -10500, -41000]]; for (const [v, x, y] of tagAt) pen.chip(g, v === 7.07 ? '7.07' : num(v, 1), clamp(X(x), x0 + 20, cx0 - 24), clamp(Y(y), top + 12, h - 16), px, {c: col(v)});
    card(g, cx0, top, cw, ch); const n = L.length, y0 = top + (small ? 48 : 96), lo = -26, kk = (ch - (small ? 72 : 154)) / 26, sl = (cw - (small ? 10 : 36)) / n, bw = sl * (small ? .62 : .54);
    pen.text(g, small ? '1 kg의 에너지' : '1 kg의 에너지 (MJ)', cx0 + cw / 2, top + (small ? 12 : 22), px, {halo: 0, w: 600});
    L.forEach((v, i) => {
      const x = cx0 + (small ? 5 : 18) + sl * (i + .5), K = M.kin(v === 7.07 ? 7.0711 : v), E = K - 25; well(g, x - bw / 2, y0, bw, kk, lo, -25, K, {w: small ? 2.6 : 4});
      pen.text(g, num(K, small ? 0 : 1), x, y0 + 25 * kk - (small ? 12 : 20), px, {halo: 0, w: 600, c: '#fff'}); pen.text(g, v === 7.07 ? '7.07' : num(v, small && v % 1 === 0 ? 0 : 1), x, y0 + 26 * kk + (small ? 13 : 24), px, {halo: 0, w: 600, c: col(v)});
      if (!small) pen.text(g, E > .01 ? `+${mj(E)}` : mj(E), x, E > .01 ? y0 - E * kk - 14 : y0 - E * kk - 14, px, {w: 600, c: E > -.01 ? OUT : SUM});
    });
    pen.line(g, [[cx0 + (small ? 4 : 10), y0], [x1 - (small ? 4 : 10), y0]], C.ink, small ? 1.6 : 2.4, [6, 4]); pen.text(g, '0', cx0 + (small ? 8 : 16), y0 - (small ? 8 : 12), px, {w: 600});
    if (!small) pen.text(g, '쏘는 속력 (km/s)', cx0 + cw / 2, y0 + 26 * kk + 44, 14, {halo: 0, c: C.soft});
  };

  /* ══ 2. 방향 ══ */
  const AT = -.62, S2 = s => M.sweep(s.v, s.q), A2 = s => M.sizeAU(s.v), T2 = s => M.yearOf(A2(s)), e2 = s => M.ecc(s.v, s.q), book = {}, stone = (v, q) => book[v + '|' + q] || (book[v + '|' + q] = M.toss(v, q, AT)), YEAR = 4.6;
  const boxOf = L => { const B = [1e9, -1e9, 1e9, -1e9]; for (const o of L) for (let i = 0; i < 40; i++) { const q = o.pt(i * TAU / 40); B[0] = min(B[0], q.x); B[1] = max(B[1], q.x); B[2] = min(B[2], q.y); B[3] = max(B[3], q.y); } return B; };
  const cast = m => { const {s, ui} = m; return ui.three ? [0, 30, 60].map(q => stone(1, q)) : [stone(s.v, s.q), stone(1, 0)]; };
  const geo2 = m => {
    const {w, h, A, small, mem} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 8 : 26), W = x1 - x0, y0 = A.y0 + (small ? 6 : 6), H = h - y0 - (small ? 8 : 26), B = mem.B || boxOf(cast(m)), k = min(W * .94 / (B[1] - B[0]), H * .94 / (B[3] - B[2])), cx = x0 + W / 2 - (B[0] + B[1]) / 2 * k, cy = y0 + H / 2 + (B[2] + B[3]) / 2 * k;
    return {k, cx, cy, X: x => cx + x * k, Y: y => cy - y * k, x0, x1, y0, H, W, vz: small ? 46 : 96};
  };
  const aim = {
    k: '방향', nick: '방향과 모양',
    s: {v: 1, q: 60}, b: {v: 1, q: 0}, act: 'q', cols: '1.1fr 1.15fr 1.1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '던지는 속력', u: '× 지구', min: .8, max: 1.2, step: .05, d: 2, fmt: x => trim(x, 2), x0: .8, c: VEL},
      q: {i: 1, at: [0, 1], n: '바깥쪽으로 기울인 각', u: '°', min: 0, max: 75, step: 5, c: KE, t: KET, tag: () => ''},
      a: {at: [1, 0], n: '긴반지름', u: 'AU', d: 2, fmt: x => trim(x, 2), c: SIZE, f: A2, lo: () => 0, hi: () => 2.2, e: s => `1 ÷ (2 − ${tint(VEL, trim(s.v, 2))}²)`},
      S: {at: [1, 1], n: '1년에 쓸고 가는 넓이', u: 'AU²', d: 2, c: SUM, f: S2, lo: () => 0, hi: () => 4, e: s => `3.14 × ${tint(VEL, trim(s.v, 2))} × ${tint(KET, `cos ${num(s.q)}°`)}`},
      T: {at: [2, 0], n: '한 바퀴 도는 시간', u: '년', d: 2, fmt: x => trim(x, 2), c: TIME, f: T2, lo: () => 0, hi: () => 2.8, e: s => `√(${tint(SIZE, trim(A2(s), 2))}³)`},
      e: {at: [2, 1], n: '길쭉한 정도(이심률)', u: '', d: 2, fmt: x => trim(x, 2), c: '#2f7f86', f: e2, lo: () => 0, hi: () => 1, tag: () => '', e: () => '0은 원, 1은 아주 길쭉'},
    },
    l: [['v', 'a', '빠를수록 커요'], ['v', 'S'], ['q', 'S', '비스듬하면 줄어요'], ['a', 'T', '크면 오래'], ['a', 'e'], ['S', 'e', '좁을수록 길쭉해요']],
    enter(m) { m.mem = {t: 0, B: null, key: ''}; },
    touch(m) { m.mem.t = 0; },
    tick(m, e) {
      const {mem, ui, s} = m, B = boxOf(cast(m)); if (!mem.B) mem.B = B; else B.forEach((v, i) => { mem.B[i] = mix(mem.B[i], v, still ? 1 : min(1, e * 4)); });
      const key = s.v + '|' + s.q; if (key !== mem.key) { mem.key = key; if (!ui.three) mem.t = 0; }
      if (ui.wait || ui.hush) { mem.t = 0; return; }
      if (still) { mem.t = .32; return; }
      const T = ui.three || ui.width ? 1 : stone(s.v, s.q).T;
      if (mem.t >= T) { mem.rest = (mem.rest || 0) + e; mem.t = T; if (mem.rest > 1.1 && !ui.stop) { mem.rest = 0; mem.t = 0; } } else { mem.rest = 0; mem.t = min(T, mem.t + e / YEAR * (T > 1 ? sqrt(T) : 1)); }
    },
    steps: [
      {
        k: '예상', h: '똑같은 빠르기로 던지면<br>누가 먼저 돌아올까요?', p: '지구가 태양을 도는 길에서 돌 셋을 지구와 똑같은 빠르기로 던져요. 방향만 0°, 30°, 60° 다르게 해요. 지구가 당기는 힘은 없다고 봐요.',
        s: {v: 1, q: 60}, show: [], fix: 1, ui: {three: 1, hush: 1}, ask: ['둥글게 도는 돌', '길쭉하게 도는 돌', '셋이 함께 온다'],
        a: {h: '딱 1년 만에<br>셋이 함께 돌아와요', show: ['T'], ui: {three: 1}, p: ['둥근 길이 짧아 보이지요. 하지만 길쭉한 길을 가는 돌은 태양 가까이에서 아주 빨라요.', '태양 곁에서 아주 빨라지는 것은 맞아요. 대신 먼 곳에서는 느려요.', '맞아요. 길쭉하게 가는 돌은 먼 곳에서 느리고 태양 곁에서 빨라서 꼭 1년이 걸려요.']},
        go: '왜 똑같을까요?',
      },
      {
        k: '같은 크기', h: '세 길을 나란히 눕히면<br>긴지름이 똑같아요', p: '자리와 속력이 같으니 에너지가 같고, 에너지가 같으면 긴지름이 같아요. 그래서 한 바퀴 도는 시간도 1년으로 같아요. 1 AU는 태양에서 지구까지의 거리예요.',
        s: {v: 1, q: 60}, show: ['a', 'T'], lit: ['v', 'a', 'T'], fix: 1, ui: {three: 1, lay: 1},
      },
      {
        k: '쓸고 간 넓이', h: ({s}) => (s.q < 3 ? '화살표를 끌어<br>바깥쪽으로 기울여 보세요' : '비스듬히 던질수록<br>세모가 납작해요'), p: '아주 짧은 동안 태양과 돌을 이은 선이 쓸고 간 세모예요. 밑변은 1 AU로 같고, 높이는 옆으로 간 만큼이에요. 60° 기울이면 높이가 절반이라 넓이도 절반이에요.',
        s: {v: 1, q: 60}, show: ['S'], lit: ['q', 'S'], fix: ['v'], ui: {tri: 1, c: 1},
      },
      {
        k: '까닭', h: '태양 쪽으로만 당기니<br>넓이가 변하지 않아요', p: '태양이 당기면 세모의 꼭짓점이 밑변과 나란하게 옮겨 가요. 밑변과 높이가 그대로라 넓이도 그대로예요. 툭툭 당기기를 아주 잘게 이으면 궤도가 돼요. 이것이 <b>각운동량 보존</b>이에요.',
        s: {v: 1, q: 30}, show: ['S'], lit: ['S'], fix: 1, ui: {kick: 1},
      },
      {
        k: '모양', h: '넓이가 절반이면<br>폭도 절반이에요', p: '한 바퀴가 1년이니 1년 동안 쓸고 간 넓이가 곧 궤도의 넓이예요. 길이는 2 AU로 같은데 넓이가 절반이라 폭이 절반으로 홀쭉해져요.',
        s: {v: 1, q: 60}, show: ['S', 'e'], lit: ['q', 'S', 'e'], fix: 1, ui: {width: 1},
      },
      {
        k: '합치기', h: '속력은 크기를 정하고<br>방향은 모양을 정해요', p: '가로로 가면 방향만, 세로로 가면 속력만 달라요. 같은 줄의 셋은 모양이 달라도 함께 돌아오고, 빠르게 던진 아랫줄일수록 크고 오래 걸려요.',
        s: {v: 1, q: 60}, fix: 1, ui: {grid: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `태양에 ${trim(stone(s.v, s.q).near, 2)} AU까지 다가가고<br>${trim(T2(s), 2)}년 만에 돌아와요`, p: '화살표의 끝을 끌어 방향을 바꿔 보세요. 방향만 바꾸면 긴반지름과 주기는 꼼짝하지 않아요. <b>E = −GMm/2a, L = mrv cos θ</b>',
        s: {v: 1, q: 45}, ui: {c: 1, sw: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '태양에 0.5 AU까지<br>다가가게 던져 보세요', p: '지구와 같은 속력이라 긴지름은 2 AU예요. 가장 가까운 점과 가장 먼 점의 거리를 더하면 2 AU지요.',
            s: {v: 1, q: 10}, b: {v: 1, q: 0}, show: ['a'], fix: ['v'], ui: {c: 1, wait: 1, goal: .5}, btn: '던지기', throw: () => YEAR + .15, after: {stop: 0, c: 0, sw: 1, ends: 1},
            ok: ({s}) => abs(s.q - 30) < .5, yes: '맞았어요. 30°예요', yp: '0.5 AU와 1.5 AU를 더하면 2 AU예요. 30° 기울이면 이심률이 0.5라서 가장 가까운 점이 1 − 0.5 = 0.5 AU예요.',
            no: ({s}) => `${trim(1 - sin(s.q * PI / 180), 2)} AU까지 다가갔어요. ${s.q < 30 ? '더 비스듬히' : '조금 덜 비스듬히'} 던져 보세요.`,
          },
          {
            h: '핼리 혜성은 태양 곁에서<br>몇 배나 빨라질까요?', p: '태양에 가장 가까울 때 0.586 AU, 가장 멀 때 35.1 AU예요. 두 끝에서는 태양 쪽과 직각으로 움직여요.',
            s: {v: 1, q: 60}, b: {v: 1, q: 60}, show: [], lit: [], keep: 1, fix: 1, ui: {halley: 1}, after: {halley: 2}, ask: ['약 8배', '약 60배', '약 3,600배'], ok: 1,
            yes: '맞았어요. 약 60배예요', yp: '쓸고 가는 넓이가 같으니 거리 × 속력이 같아요. 35.1 ÷ 0.586 ≈ 60이에요. 실제로 태양 곁에서는 약 54.6 km/s, 먼 끝에서는 약 0.91 km/s예요.',
            why: ['거리 비의 제곱근이에요. 원 궤도끼리 견줄 때 쓰는 셈이에요. 여기서는 한 궤도의 두 끝을 견줘요.', '', '거리 비를 제곱한 값이에요. 세모의 넓이에는 거리가 한 번만 들어가요.'],
          },
          {
            h: '탐사선을 태양에 떨어뜨리려면<br>어떻게 해야 할까요?', p: '지구와 함께 30 km/s로 태양을 돌고 있던 탐사선이에요. 어느 쪽으로 엔진을 켜야 할까요?',
            s: {v: 1, q: 0}, b: {v: 1, q: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {drop: 1}, after: {drop: 2}, then: m => { m.t = 0; }, ask: ['태양 쪽으로 세게 간다', '돌던 속력을 모두 없앤다', '돌던 쪽으로 더 빨라진다'], ok: 1,
            yes: '맞았어요. 옆으로 가던<br>속력을 모두 없애요', yp: '태양 쪽으로 10 km/s를 더해도 쓸고 가는 넓이는 그대로라 0.75 AU까지 갔다가 비껴가요. 넓이가 0이 되어야 곧장 떨어져요. 그래서 태양으로 가는 데는 큰 로켓이 필요해요.',
            why: ['태양 쪽으로 밀면 쓸고 가는 넓이가 변할까요? 넓이가 남아 있으면 태양을 비껴가요.', '', '더 빨라지면 궤도가 커져서 태양에서 멀어져요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const K = m.ui.tri ? triOf(m) : null, G = K || geo2(m), q = m.s.q * PI / 180, a = K ? PI / 2 - q : AT + PI / 2 - q, x = K ? K.px : G.X(cos(AT)), y = K ? K.py : G.Y(sin(AT)), L = (K ? K.V : G.vz) * m.s.v; return [{id: 'q', x: x + cos(a) * L, y: y - sin(a) * L, r: 38}]; },
    pull(m, id, x, y) { const K = m.ui.tri ? triOf(m) : null, G = K || geo2(m), X = K ? K.px : G.X(cos(AT)), Y = K ? K.py : G.Y(sin(AT)), a = atan2(Y - y, x - X), q = (K ? PI / 2 : AT + PI / 2) - a; m.mem.t = 0; m.set({q: clamp(round(atan2(sin(q), cos(q)) * 180 / PI / 5) * 5, 0, 75)}, 'q'); },
    draw(g, w, h, m) {
      const {ui} = m; space(g, w, h, m);
      if (ui.lay) lay(g, w, h, m); else if (ui.tri) sliver(g, w, h, m); else if (ui.kick) kick(g, w, h, m); else if (ui.width) widths(g, w, h, m); else if (ui.grid) grid(g, w, h, m); else if (ui.halley) halley(g, w, h, m); else if (ui.drop) dive(g, w, h, m); else flight(g, w, h, m);
    },
  };
  /* 태양 둘레를 도는 돌들 */
  const flight = (g, w, h, m) => {
    const {s, ui, small, mem, fs, A} = m, G = geo2(m), {X, Y, k, cx, cy} = G, P0 = [X(cos(AT)), Y(sin(AT))], t = mem.t || 0, sr = small ? 9 : 17, L = ui.three ? [0, 30, 60].map((q, i) => [stone(1, q), HOTS[i], q]) : [[stone(s.v, s.q), VEL, s.q]];
    ring(g, cx, cy, k, 'rgba(90,104,150,.55)', small ? 1.6 : 2.2, [6, 5]);
    if (ui.goal) { ring(g, cx, cy, ui.goal * k, 'rgba(217,100,12,.85)', small ? 2 : 3, [4, 5]); pen.chip(g, '0.5 AU', cx - (small ? 0 : 6), cy - ui.goal * k - (small ? 2 : 4), fs, {c: KET, W: w}); }
    if (ui.sw && !ui.wait) { const o = L[0][0], n = 24, dt = o.T / 12; const S = [[cx, cy]]; for (let i = 0; i <= n; i++) { const q = o.at(max(0, t - dt) + min(t, dt) * i / n); S.push([X(q.x), Y(q.y)]); } if (t > .01) pen.area(g, S, 'rgba(160,58,148,.28)'); }
    for (const [o, c] of L) { if (!ui.hush && !ui.wait) { pen.line(g, whole(o, X, Y), c + '55', small ? 1.8 : 3); way(g, trail(o, X, Y, t), c, small ? 2.6 : 4.2); } }
    sun(g, cx, cy, sr, m.t); pen.dot(g, ...P0, small ? 3.4 : 6, '#fff'); pen.dot(g, ...P0, small ? 2.2 : 4, C.ink);
    /* 던지는 화살표: 길이는 모두 같다 */
    if (ui.hush || ui.wait || ui.c || t < .07) for (const [, c, q] of L) { const a = AT + PI / 2 - q * PI / 180, l = G.vz * (ui.three ? 1 : s.v); force(g, ...P0, P0[0] + cos(a) * l, P0[1] - sin(a) * l, c, small ? 4 : 6.5); if (ui.three || !ui.c) pen.chip(g, `${num(q)}°`, P0[0] + cos(a) * (l + (small ? 14 : 24)), P0[1] - sin(a) * (l + (small ? 10 : 18)), fs, {c, W: w}); }
    if (ui.three || !ui.c || !ui.wait) for (const [o, c] of L) { const q = o.at(ui.hush || ui.wait ? 0 : t); if (!(ui.hush || ui.wait)) { rock(g, X(q.x), Y(q.y), small ? 5 : 9, c); if (ui.three && t > .04 && t < 1) { const d = hypot(q.x, q.y), l = small ? 18 : 30; pen.text(g, `${[0, 30, 60][L.findIndex(z => z[0] === o)]}°`, X(q.x) + q.x / d * l, Y(q.y) - q.y / d * l * .8, fs, {c, w: 600}); } } }
    if (ui.hush || ui.wait) rock(g, ...P0, small ? 6 : 11);
    if (!ui.hush && !ui.wait) { const T = L[0][0].T, n = min(12, floor(t * 12)), y = h - (small ? 17 : 44); pen.chip(g, t >= T ? `${T === 1 || abs(T - 1) < .004 ? '1' : trim(T, 2)}년 뒤 제자리` : `${n}달째`, small ? 8 : A.x0 + 26, y, fs + (small ? 0 : 2), {al: 'left', c: t >= T ? TIME : C.soft, W: w}); }
    if (ui.ends) { const o = L[0][0], a = o.pt(0), b = o.pt(PI); pen.line(g, [[X(a.x), Y(a.y)], [X(b.x), Y(b.y)]], SIZE, small ? 1.8 : 2.6, [6, 5]); pen.chip(g, '1.5 AU', X(b.x * .55), Y(b.y * .55) + (small ? 12 : 20), fs, {c: SIZE, W: w}); }
    if (ui.c) { const q = aim.knobs(m)[0]; if (q) pen.knob(g, q.x, q.y, KE, AT - s.q * PI / 180 > -9 ? -(AT - s.q * PI / 180) : 0, m.hot === 'q' || m.hold === 'q', small ? 11 : 14); if (!small && ui.c && !ui.wait && !m.used) pen.chip(g, `${num(s.q)}°`, q.x + 24, q.y - 20, fs, {al: 'left', c: KET, W: w}); else if (small || m.used || ui.wait) pen.chip(g, `${num(s.q)}°`, q.x + (small ? 14 : 24), q.y - (small ? 12 : 20), fs, {al: 'left', c: KET, W: w}); }
  };
  /* 세 길을 가운데와 긴 방향을 맞추어 겹친다 */
  const lay = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 8 : 26), W = x1 - x0, y0 = A.y0 + (small ? 4 : 4), H = h - y0 - (small ? 8 : 26), kq = still ? 1 : clamp((m.t - .5) / 1.8, 0, 1), q = kq * kq * (3 - 2 * kq), k = min(W * .84 / 2.6, (H - (small ? 30 : 62)) / 2), cx = x0 + W / 2, cy = y0 + (H - (small ? 30 : 62)) / 2 + 2;
    [0, 30, 60].forEach((d, i) => {
      const o = stone(1, d), dir = i ? o.dir + PI : 0, far = mix(dir, 0, q), sx = mix(-.3, -o.e, q), sy = mix(-.05, 0, q), X = v => cx + v * k, Y = v => cy - v * k, L = [];
      for (let j = 0; j <= 120; j++) { const E = j * TAU / 120, x = cos(E) + o.e, y = o.b * sin(E); L.push([X(sx + x * cos(far) - y * sin(far)), Y(sy + x * sin(far) + y * cos(far))]); }
      way(g, L, HOTS[i], small ? 2.4 : 4); sun(g, X(sx), Y(sy), small ? 5.4 : 10, m.t);
      if (q > .98) { const E = [2.25, .85, PI / 2][i]; pen.chip(g, `${d}°`, cx + cos(E) * k, cy - o.b * k * sin(E), fs, {c: HOTS[i], W: w}); }
    });
    if (q > .9) { const y = cy + k + (small ? 9 : 18); for (const z of [-1, 1]) pen.line(g, [[cx + z * k, cy], [cx + z * k, y + 6]], 'rgba(31,127,76,.6)', 1.6, [4, 4]); pen.span(g, cx - k, y, cx + k, y, SIZE, small ? 2.4 : 3.6, small ? 4 : 7); pen.chip(g, '모두 2 AU', cx, y + (small ? 10 : 24), fs, {c: SIZE, W: w}); }
  };
  /* 짧은 동안 쓸고 간 세모 */
  const triOf = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 26 : 70), W = w - x0 - (small ? 24 : 70), H = h - A.y0, D = W * (small ? .56 : .54), V = min(H * (small ? .64 : .62), W * .42); return {sx: x0, px: x0 + D, py: A.y0 + H * (small ? .82 : .8), D, V}; };
  const sliver = (g, w, h, m) => {
    const {s, small, fs} = m, K = triOf(m), {sx, px, py, V} = K, q = s.q * PI / 180, X = px + sin(q) * V, Y = py - cos(q) * V;
    pen.area(g, [[sx, py], [px, py], [px, py - V]], 'rgba(120,132,145,.2)'); pen.line(g, [[sx, py], [px, py - V], [px, py]], '#8b97a2', small ? 1.6 : 2.2, [6, 5]);
    pen.area(g, [[sx, py], [px, py], [X, Y]], 'rgba(160,58,148,.36)'); pen.line(g, [[sx, py], [X, Y]], SUM, small ? 2 : 3);
    pen.line(g, [[sx, py], [max(X, px) + (small ? 10 : 26), py]], '#8b97a2', 1.8, [5, 4]);
    if (s.q > 2) { const xr = X + (small ? 7 : 16); pen.line(g, [[X, Y], [xr + 6, Y]], '#8b97a2', 1.6, [4, 4]); pen.span(g, xr, py, xr, Y, KET, small ? 2.2 : 3.6, small ? 4 : 6); pen.chip(g, small ? `높이 ${num(cos(q), 2)}` : `높이 ${num(cos(q), 2)}배`, xr + (small ? 6 : 12), (py + Y) / 2, fs, {al: 'left', c: KET, W: w}); }
    sun(g, sx, py, small ? 11 : 22, m.t); force(g, px, py, X, Y, VEL, small ? 4.4 : 7); rock(g, px, py, small ? 7 : 13);
    pen.chip(g, '밑변 1 AU', (sx + px) / 2, py + (small ? 16 : 28), fs, {c: C.soft, W: w}); pen.chip(g, `넓이 ${num(cos(q), 2)}배`, sx + (px - sx) * .66, py - V * (small ? .16 : .15) * max(.7, cos(q)), fs, {c: SUM, W: w});
    if (!small) pen.text(g, '옆으로 던졌을 때', px - 14, py - V - 16, 15, {al: 'right', c: GREY});
    const n = aim.knobs(m)[0]; if (n) pen.knob(g, n.x, n.y, KE, q, m.hot === 'q' || m.hold === 'q', small ? 11 : 14);
  };
  /* 뉴턴의 그림: 곧게 가기 → 태양 쪽으로 당기기 → 되풀이 */
  const POLY = M.kicks(1, 30, 1 / 14, 14).P;
  const kick = (g, w, h, m) => {
    const {small, A, fs} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 6 : 20), y0 = A.y0 + (small ? 4 : 10), H = h - y0 - (small ? 8 : 26), split = !small, W1 = split ? (x1 - x0) * .56 : x1 - x0, T = split ? 8.6 : 13, t = still ? 6 : m.t % T, second = !split && t > 8;
    if (!second) {
      const u = min(W1 / 5.1, H / 3.5), O = [x0 + W1 * (split ? .13 : .2), y0 + H * (split ? .84 : .84)], at = ([a, b]) => [O[0] + a * u, O[1] - b * u], a = [3.3, .05], b = [3.05, 1.28], c = [2 * b[0] - a[0], 2 * b[1] - a[1]], r = hypot(...b), j = 1.15, d = [c[0] - b[0] / r * j, c[1] - b[1] / r * j], S = at([0, 0]), pa = at(a), pb = at(b), pc = at(c), pd = at(d), f1 = clamp(t / 1.3, 0, 1), f2 = clamp((t - 1.7) / 1.3, 0, 1), f3 = clamp((t - 3.7) / 1.5, 0, 1), e = f3 * f3 * (3 - 2 * f3), n1 = [mix(pa[0], pb[0], f1), mix(pa[1], pb[1], f1)], n2 = [mix(pb[0], pc[0], f2), mix(pb[1], pc[1], f2)], n3 = [mix(pc[0], pd[0], e), mix(pc[1], pd[1], e)];
      pen.area(g, [S, pa, n1], 'rgba(47,127,134,.3)');
      if (f2 > 0) { if (f3 > 0) { pen.line(g, [S, pc, pb], '#8b97a2', small ? 1.6 : 2, [5, 5]); } pen.area(g, [S, pb, f3 > 0 ? n3 : n2], 'rgba(160,58,148,.32)'); }
      /* 밑변과 나란한 줄 */
      if (f3 > 0) { const v = [(pb[0] - S[0]) / r / u, (pb[1] - S[1]) / r / u], q = [pc[0] + v[0] * u * .5, pc[1] + v[1] * u * .5], z = [pd[0] - v[0] * u * .7, pd[1] - v[1] * u * .7]; pen.line(g, [q, z], KE, small ? 1.8 : 2.6, [7, 5]); }
      pen.line(g, [S, pa], '#8b97a2', 1.6, [5, 4]); pen.line(g, [S, pb], f3 > 0 ? KE : '#8b97a2', f3 > 0 ? (small ? 1.8 : 2.6) : 1.6, f3 > 0 ? [7, 5] : [5, 4]);
      force(g, ...pa, ...n1, VEL, small ? 3.6 : 6); if (f2 > 0) force(g, ...pb, ...(f3 > 0 ? n3 : n2), VEL, small ? 3.6 : 6); if (t > 3.2) { const l = u * 1.05; force(g, ...pb, pb[0] + (S[0] - pb[0]) / (r * u) * l, pb[1] + (S[1] - pb[1]) / (r * u) * l, PULL, small ? 4 : 6.5); }
      sun(g, ...S, small ? 10 : 20, m.t); for (const [p, q] of [[pa, 1], [pb, f1 >= 1]]) if (q) { pen.dot(g, ...p, small ? 3.4 : 6, '#fff'); pen.dot(g, ...p, small ? 2.2 : 4, C.ink); }
      rock(g, ...(f3 > 0 ? n3 : f2 > 0 ? n2 : n1), small ? 5.5 : 10);
      const mid = (p, q) => [(S[0] + p[0] + q[0]) / 3, (S[1] + p[1] + q[1]) / 3]; if (f1 >= 1) pen.chip(g, '넓이 1', mid(pa, pb)[0] + u * .35, mid(pa, pb)[1] + (small ? 0 : 4), fs, {c: '#2f7f86', W: w}); if (f2 >= 1) { const p = mid(pb, f3 > 0 ? n3 : pc); pen.chip(g, '넓이 1', p[0] + u * .2, p[1] - (small ? 0 : 6), fs, {c: SUM, W: w}); }
      pen.chip(g, t < 1.7 ? '곧게 가요' : t < 3.7 ? (small ? '당기지 않으면' : '당기지 않으면 또 곧게') : small ? '당기면' : '태양이 당기면 나란히 옮겨 가요', x0 + (small ? 6 : 14), y0 + (small ? 10 : 14), fs, {al: 'left', c: t < 3.7 ? VEL : PULL, W: w});
    }
    if (split || second) {
      const X0 = split ? x0 + W1 + 16 : x0, W2 = x1 - X0, B = [1e9, -1e9, 1e9, -1e9]; for (const q of POLY) { B[0] = min(B[0], q.x); B[1] = max(B[1], q.x); B[2] = min(B[2], q.y); B[3] = max(B[3], q.y); }
      const by = y0 + (split ? 44 : 24), bh = H - (split ? 104 : 34), k = min((W2 - 40) / (B[1] - B[0]), bh / (B[3] - B[2])) * .94, cx = X0 + W2 / 2 - (B[0] + B[1]) / 2 * k, cy = by + bh / 2 + (B[2] + B[3]) / 2 * k, X = x => cx + x * k, Y = y => cy - y * k, n = still ? 14 : split ? min(14, floor((m.t % 10) / .5) + 1) : min(14, floor((t - 8) / .25) + 1);
      if (split) card(g, X0, y0, W2, H);
      for (let i = 1; i <= n; i++) { const a = POLY[i - 1], b = POLY[i]; pen.area(g, [[cx, cy], [X(a.x), Y(a.y)], [X(b.x), Y(b.y)]], i % 2 ? 'rgba(160,58,148,.32)' : 'rgba(160,58,148,.16)'); pen.line(g, [[X(a.x), Y(a.y)], [X(b.x), Y(b.y)]], VEL, small ? 2.6 : 3.6); }
      for (let i = 0; i <= n; i++) { pen.dot(g, X(POLY[i].x), Y(POLY[i].y), small ? 3 : 4.6, C.ink); } sun(g, cx, cy, small ? 7 : 12, m.t); rock(g, X(POLY[n].x), Y(POLY[n].y), small ? 5 : 8);
      pen.text(g, '되풀이하면 궤도가 돼요', split ? X0 + W2 / 2 : x0 + 8, y0 + (split ? 20 : 10), fs, {al: split ? 'center' : 'left', w: 600, halo: split ? 0 : 4}); if (split) pen.text(g, '세모의 넓이가 모두 같아요', X0 + W2 / 2, y0 + H - 18, 15, {halo: 0, c: SUM, w: 600});
    }
  };
  /* 원과 타원의 넓이: 1년에 쓸고 간 넓이가 곧 궤도의 넓이 */
  const widths = (g, w, h, m) => {
    const {small, A, mem, fs} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 8 : 26), W = x1 - x0, y0 = A.y0 + (small ? 2 : 4), H = h - y0 - (small ? 6 : 24), k = min(W / 5.4, (H - (small ? 50 : 76)) / 2), cy = y0 + (H - (small ? 50 : 76)) / 2 + (small ? 4 : 8), t = still ? .78 : mem.t || 0;
    [[0, x0 + W / 2 - k * 1.02, SIZE], [60, x0 + W / 2 + k * 1.16, SUM]].forEach(([d, cx, c], i) => {
      const o = stone(1, d), sx = cx - o.e * k, P = f => { const r = o.p / (1 + o.e * cos(f)); return [sx - r * cos(f) * k, cy - r * sin(f) * k]; }, S = [[sx, cy]], n = max(2, round(90 * t)), f0 = o.f0; let last = 0, turn = 0;
      const full = []; for (let j = 0; j <= 120; j++) full.push(P(j * TAU / 120)); pen.area(g, full, 'rgba(255,255,255,.55)');
      for (let j = 0; j <= n; j++) S.push(P(o.at(t * j / n).f)); if (t > .003) { if (t > .997) pen.area(g, full, c + '44'); else pen.area(g, S, c + '44'); } way(g, full, c, small ? 2.6 : 4.2); sun(g, sx, cy, small ? 7 : 13, m.t); { const q = P(o.at(t).f); rock(g, ...q, small ? 5 : 9); }
      const y = cy + k + (small ? 8 : 16); pen.span(g, cx - k, y, cx + k, y, C.soft, small ? 1.6 : 2.4, small ? 3 : 5); pen.text(g, '2 AU', cx, y + (small ? 11 : 17), small ? 13 : 15, {c: C.soft, w: 600});
      const z = i ? 1 : -1, X = cx + z * (k + (small ? 9 : 20)); pen.span(g, X, cy - o.b * k, X, cy + o.b * k, KET, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `폭 ${trim(o.b * 2, 1)}`, X + z * (small ? 4 : 10), cy, fs, {al: i ? 'left' : 'right', c: KET, W: w}); pen.chip(g, `${num(PI * o.b, 2)} AU²`, cx + (small ? 4 : 10), y + (small ? 34 : 46), fs, {c, W: w});
    });
  };
  /* 속력 셋 × 방향 셋. 아홉 칸 모두 같은 비율 */
  const grid = (g, w, h, m) => {
    const {small, A, fs} = m, lab = small ? 40 : 92, x0 = A.x0 + (small ? 4 : 16), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 14 : 30), y1 = h - (small ? 4 : 22), cw = (x1 - x0 - lab) / 3, ch = (y1 - y0) / 3, V = [.9, 1, 1.1], Q = [0, 30, 60], k = min(cw / 3.62, ch / 3.05), px = small ? 13 : 16, ph = floor(m.t / 2.6) % 2, hl = still ? -1 : ph, t = still ? .3 : m.t / YEAR;
    Q.forEach((q, i) => pen.text(g, `${q}°`, x0 + lab + cw * (i + .5), y0 - (small ? 7 : 14), px, {w: 600, c: KET}));
    V.forEach((v, j) => {
      const o = stone(v, 0), yy = y0 + ch * j; pen.text(g, `${trim(v, 1)}배`, x0 + lab / 2 - 2, yy + ch / 2 - (small ? 8 : 12), px, {w: 600, c: VEL}); pen.text(g, `${trim(o.T, 2)}년`, x0 + lab / 2 - 2, yy + ch / 2 + (small ? 8 : 12), small ? 13 : 15, {c: TIME, w: 600});
      Q.forEach((q, i) => {
        const X0 = x0 + lab + cw * i, on = hl < 0 || (hl === 0 ? j === 1 : i === 2), O = stone(v, q), sx = X0 + cw * .42, sy = yy + ch * .56, X = x => sx + x * k, Y = y => sy - y * k, p = O.at(t); pen.box(g, X0 + 2, yy + 2, cw - 4, ch - 4, small ? 5 : 10, on ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.45)');
        pen.line(g, whole(O, X, Y, 90), HOTS[i] + (on ? '' : '88'), small ? 2 : 3.2); sun(g, sx, sy, small ? 3.6 : 7, 0); rock(g, X(p.x), Y(p.y), small ? 3.4 : 6, HOTS[i]);
      });
    });
    if (hl >= 0) { g.strokeStyle = hl ? VEL : KE; g.lineWidth = small ? 2.4 : 4; g.beginPath(); if (hl === 0) g.roundRect(x0 + lab, y0 + ch, cw * 3, ch, small ? 6 : 12); else g.roundRect(x0 + lab + cw * 2, y0, cw, ch * 3, small ? 6 : 12); g.stroke(); }
  };
  /* 핼리 혜성의 길과 행성의 궤도(같은 비율) */
  const halley = (g, w, h, m) => {
    const {small, A, ui, fs} = m, x0 = A.x0 + (small ? 8 : 26), x1 = w - (small ? 10 : 34), W = x1 - x0, H = h - A.y0, cy = A.y0 + H * .5, k = W / 38.4, sx = x0 + 1.6 * k, r1 = .586, r2 = 35.1, a = (r1 + r2) / 2, e = (r2 - r1) / (r1 + r2), b = a * sqrt(1 - e * e), done = ui.halley === 2, px = small ? 13 : 15;
    const fd = g.createLinearGradient(A.x0 - 30, 0, A.x0 + 70, 0); fd.addColorStop(0, 'rgba(100,112,160,0)'); fd.addColorStop(1, 'rgba(100,112,160,.42)');
    g.save(); g.beginPath(); g.rect(A.x0 - 30, A.y0 - 6, w, h); g.clip(); for (const [r, n] of [[5.2, '목성'], [9.6, '토성'], [19.2, '천왕성'], [30.1, '해왕성']]) { ring(g, sx, cy, r * k, small ? 'rgba(100,112,160,.4)' : fd, small ? 1.4 : 2); const t = small ? .62 : .5; if (!small || r > 9 || r < 6) { const X = sx + r * k * cos(t * (r < 6 ? 1.6 : r < 10 ? 1.3 : 1)), Y = cy + r * k * sin(t * (r < 6 ? 1.6 : r < 10 ? 1.3 : 1)); if (Y < h - 10) pen.text(g, n, X, Y, px, {c: '#5d6796', w: 600}); } } g.restore();
    const c = [sx + (r2 - r1) / 2 * k, cy], P = E => [c[0] - a * k * cos(E), cy - b * k * sin(E)], L = []; for (let i = 0; i <= 120; i++) L.push(P(i * TAU / 120)); way(g, L, VEL, small ? 2.2 : 3.6);
    if (done) { pen.area(g, [[sx, cy], [sx + r2 * k, cy - (small ? 2.4 : 4.4)], [sx + r2 * k, cy + (small ? 2.4 : 4.4)]], 'rgba(160,58,148,.35)'); }
    sun(g, sx, cy, small ? 5 : 10, m.t);
    /* 혜성: 꼬리는 태양의 반대쪽 */
    const comet = (E, z) => { const p = P(E), d = hypot(p[0] - sx, p[1] - cy), u = [(p[0] - sx) / d, (p[1] - cy) / d], l = z * clamp(260 / (d / k * 2 + 8), 1.4, 16), s = g.createLinearGradient(...p, p[0] + u[0] * l, p[1] + u[1] * l); s.addColorStop(0, 'rgba(72,122,220,.75)'); s.addColorStop(1, 'rgba(120,160,235,0)'); pen.area(g, [[p[0] - u[1] * z * .7, p[1] + u[0] * z * .7], [p[0] + u[0] * l - u[1] * z * 1.4, p[1] + u[1] * l + u[0] * z * 1.4], [p[0] + u[0] * l + u[1] * z * 1.4, p[1] + u[1] * l - u[0] * z * 1.4], [p[0] + u[1] * z * .7, p[1] - u[0] * z * .7]], s); pen.ball(g, ...p, z, '#7f8ea6'); };
    if (done) { const T = m.t / 5 * TAU, mm = still ? 2 : T % TAU; let E = mm; for (let i = 0; i < 40; i++) E -= (E - e * sin(E) - mm) / (1 - e * cos(E)); comet(E, small ? 4 : 7); } else comet(PI, small ? 5 : 9);
    const y = cy - b * k - (small ? 14 : 26); pen.chip(g, done ? '54.6 km/s' : '0.586 AU', sx + (small ? 20 : 30), y, fs, {c: done ? VEL : C.ink, W: w}); pen.chip(g, done ? '0.91 km/s' : '35.1 AU', sx + (r2 - 1) * k, y, fs, {c: done ? VEL : C.ink, W: w});
    if (done && !small) pen.chip(g, '35.1 × 0.91 ≈ 0.586 × 54.6', c[0], cy + b * k + 30, fs, {c: SUM, W: w});
    pen.text(g, small ? '행성의 궤도와 같은 비율' : '행성의 궤도와 같은 비율로 그렸어요', x1, h - (small ? 12 : 34), px, {al: 'right', c: C.soft});
  };
  /* 태양에 떨어뜨리기: 태양 쪽으로 밀기와 멈추기 */
  const SIDE = M.orbit(1, 0, -10 / M.KMS * TAU, TAU, M.SUN);
  const dive = (g, w, h, m) => {
    const {small, A, ui, fs} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 8 : 26), y0 = A.y0 + 4, H = h - y0 - (small ? 8 : 26), done = ui.drop === 2, B = boxOf([SIDE, stone(1, 0)]), k = min((x1 - x0) * .94 / (B[1] - B[0] + .5), H * .9 / (B[3] - B[2])), cx = x0 + (x1 - x0) * .48 - (B[0] + B[1]) / 2 * k, cy = y0 + H / 2 + (B[2] + B[3]) / 2 * k, X = x => cx + x * k, Y = y => cy - y * k, T = 6, t = still ? .16 : (m.t % T) / YEAR, L0 = [X(1), Y(0)];
    ring(g, cx, cy, k, 'rgba(90,104,150,.6)', small ? 1.6 : 2.4, [6, 5]);
    if (done) {
      pen.line(g, whole(SIDE, X, Y), KE + '66', small ? 2 : 3); way(g, trail(SIDE, X, Y, min(t, SIDE.T)), KE, small ? 2.4 : 4);
      /* 멈춘 탐사선은 1 AU 에서 곧장 떨어진다: x = cos²(φ), t = (φ + sinφ cosφ) / (√2 · 2π) */
      const tf = PI / 2 / (sqrt(2) * TAU), tt = min(t, tf); let f = 0, hi = PI / 2; for (let i = 0; i < 40; i++) { const c = (f + hi) / 2; if ((c + sin(c) * cos(c)) / (sqrt(2) * TAU) < tt) f = c; else hi = c; } const x = cos(f) ** 2;
      way(g, [L0, [X(x), Y(0)]], OUT, small ? 2.4 : 4); sun(g, cx, cy, small ? 9 : 17, m.t); if (t < tf) craft(g, X(x), Y(0), small ? 5 : 9, PI); const q = SIDE.at(min(t, SIDE.T)); craft(g, X(q.x), Y(q.y), small ? 5 : 9, heading(SIDE, min(t, SIDE.T)), '#c46a2c');
      pen.chip(g, small ? '태양 쪽으로 밀기' : '태양 쪽으로 밀면 비껴가요', X(.1), Y(1.02) + (small ? 6 : 0), fs, {c: KET, W: w}); pen.chip(g, small ? '멈추기' : '멈추면 곧장 떨어져요', X(.62) + (small ? 6 : 0), Y(0) + (small ? 17 : 30), fs, {c: OUT, W: w});
    } else { sun(g, cx, cy, small ? 9 : 17, m.t); const l = small ? 46 : 92; force(g, ...L0, L0[0], L0[1] - l, VEL, small ? 4 : 6.5); craft(g, ...L0, small ? 7 : 13, -PI / 2); pen.chip(g, '30 km/s', L0[0] + (small ? 8 : 16), L0[1] - l * .7, fs, {al: 'left', c: VEL, W: w}); pen.text(g, '지구의 궤도', X(-.8), Y(-.8) + (small ? 14 : 20), small ? 13 : 15, {c: '#5d6796', w: 600}); }
  };
  Flow.add('G1-10', {parts: [speed, aim]});
})();
