/* G1-06 회전 관성: 추를 끼운 아령 막대, 축을 옮긴 막대. 계산은 G1-06-model.js (도는 틀의 질량과 마찰은 없음)
   멀리 있는 조각은 같은 각을 도는 데 r배 빨라져야 하고 그 힘의 팔도 r배라서, 조각마다 mr² 이 든다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_06;
  const {min, max, abs, round, PI, sin, cos, sqrt, cbrt, hypot, atan2, floor} = Math;
  const FAR = C.orange, FART = C.orangeT, NEAR = C.blue, MASS = '#7b5a2e', FORCE = C.red, INER = C.plum, TURN = C.green, GREY = '#5d6b77';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ringOf = (g, x, y, a, b, c, w, dash) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const arc = (g, x, y, r, a, b, c, w, dash) => { g.beginPath(); g.arc(x, y, r, a, b, b < a); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.96)') => { g.save(); g.shadowColor = 'rgba(40,45,70,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 70, 0, x + 30, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 69, h);
    g.fillStyle = s; g.fillRect(x - 70, 0, 100, h);
  };
  const shot = (g, a, b, c, d, col, w) => { if (hypot(c - a, d - b) < 3) return; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 7; pen.arrow(g, a, b, c, d, col, w); pen.arrow(g, a, b, c, d, col, w); g.restore(); };
  const curl = (g, x, y, r, a0, a1, c, w) => {
    const d = a1 > a0 ? 1 : -1, e = a1 - d * min(abs(a1 - a0) * .5, w * 2.2 / r);
    arc(g, x, y, r, a0, e, c, w);
    const p = [x + cos(a1) * r, y + sin(a1) * r], q = [x + cos(e) * r, y + sin(e) * r], n = [cos(e), sin(e)];
    pen.area(g, [p, [q[0] + n[0] * w * 1.7, q[1] + n[1] * w * 1.7], [q[0] - n[0] * w * 1.7, q[1] - n[1] * w * 1.7]], c);
  };
  /* 과학실: 벽과 창, 실험대 */
  const room = (g, w, h, m, y) => {
    const {A, small} = m, W = w - A.x0, u = small ? .5 : 1;
    pen.fade(g, 0, 0, w, y, '#e8edf7', '#f8f8fb');
    for (const x of [.1, .62]) { const X = A.x0 + W * x, q = W * .28, t = A.y0 + (small ? 2 : 18), k = (y - A.y0) * .6; pen.box(g, X, t, q, k, 5, '#fff'); pen.fade(g, X + 5 * u, t + 5 * u, q / 2 - 8 * u, k - 10 * u, '#cfe4f5', '#e9f3fa'); pen.fade(g, X + q / 2 + 3 * u, t + 5 * u, q / 2 - 8 * u, k - 10 * u, '#cfe4f5', '#e9f3fa'); }
    pen.fade(g, 0, y, w, h - y, '#dcbf96', '#ecd9bb'); pen.box(g, 0, y, w, small ? 3 : 5, 0, '#c8a578');
    for (let i = 0; i < 6; i++) pen.line(g, [[A.x0, y + (h - y) * (i + .6) / 6], [w, y + (h - y) * (i + .5) / 6]], 'rgba(150,110,60,.16)', 1.4);
    veil(g, m, h, '251,251,253');
  };
  /* 위에서 본 그림의 바탕 */
  const paper = (g, w, h, m, c = ['#eef2f8', '#fbfcfd']) => { pen.fade(g, 0, 0, w, h, ...c); const d = m.small ? 14 : 26; for (let x = m.A.x0 % d; x < w; x += d) for (let y = m.A.y0 % d; y < h; y += d) pen.dot(g, x, y, m.small ? .8 : 1.2, '#cfd9e5'); veil(g, m, h, '251,252,253'); };
  const K = .32;                                                  // 비스듬히 내려다본 납작한 정도
  const steel = (g, x, y, r, c = ['#f7d7b0', '#d58a45', '#a4602a']) => {
    oval(g, x + r * .1, y + r * .16, r * 1.02, r * 1.02, 'rgba(60,45,30,.18)');
    const s = g.createRadialGradient(x - r * .36, y - r * .4, r * .08, x, y, r * 1.08); s.addColorStop(0, '#fffaf2'); s.addColorStop(.3, c[0]); s.addColorStop(.62, c[1]); s.addColorStop(1, c[2]); pen.dot(g, x, y, r, s);
  };
  const COOL = ['#c2d8f6', '#4b83dc', '#2a55a0'];
  const size = (m, z) => z * .058 * cbrt(m);
  /* 돌림틀: (x, y) 는 도는 면의 가운데, z 는 1 m. o.kind 추 · 원판 · 고리 · 막대. phi 는 돈 각, fall 은 매단 추가 내려간 거리(m) */
  const rig = (g, m, x, y, z, o) => {
    const {small} = m, H = o.H * z, wd = max(2.4, z * .02), phi = o.phi, e = r => [x + cos(phi) * r * z, y + sin(phi) * r * z * K], front = sin(phi) >= 0;
    /* 받침 */
    oval(g, x, y + H + z * .02, z * .24, z * .06, 'rgba(80,55,25,.22)'); oval(g, x, y + H, z * .19, z * .05, '#5b6874'); oval(g, x, y + H - z * .025, z * .19, z * .05, '#8593a0');
    pen.box(g, x - z * .018, y, z * .036, H - z * .02, 1, '#97a4af'); pen.box(g, x - z * .018, y, z * .012, H - z * .02, 1, '#d7dee4');
    const dy = y + H * .52, dr = z * .05; pen.box(g, x - dr, dy - z * .035, dr * 2, z * .07, 3, '#c9a24a'); pen.box(g, x - dr, dy - z * .035, dr * .7, z * .07, 3, '#ecd38c'); for (const q of [-.036, .036]) pen.box(g, x - dr * 1.3, dy + q * z - z * .006, dr * 2.6, z * .012, 2, '#8d6d22');
    /* 도르래와 매단 추 */
    const px = x + z * (o.px || .47), py = dy, pr = z * .035, fall = (o.fall || 0) * z;
    pen.line(g, [[x + dr * .4, dy], [px, py - pr]], '#4d5a66', max(1.2, z * .006)); pen.line(g, [[px, py], [px - z * .05, y + H]], '#6d7a86', max(2, z * .014)); pen.dot(g, px, py, pr, '#7d8a96'); pen.dot(g, px, py, pr * .45, '#dfe5ea');
    const wy = py + z * .06 + fall; pen.line(g, [[px + pr, py], [px + pr, wy]], '#4d5a66', max(1.2, z * .006)); pen.box(g, px + pr - z * .03, wy, z * .06, z * .075, 3, '#b8493a'); pen.box(g, px + pr - z * .03, wy, z * .018, z * .075, 3, '#dd8174');
    /* 도는 것 */
    const hub = () => { oval(g, x, y, z * .045, z * .045 * .62, '#6b7884'); oval(g, x, y - z * .012, z * .04, z * .04 * .6, '#a9b6c1'); };
    if (o.kind === 'disc' || o.kind === 'ring') {
      const R = o.R * z, t = z * .03; oval(g, x, y + t, R, R * K, o.kind === 'disc' ? '#2f5fa8' : '#a65f22');
      if (o.kind === 'disc') { oval(g, x, y, R, R * K, '#6f9fe6'); oval(g, x, y, R * .97, R * .97 * K, '#8db5ee'); for (let i = 0; i < 3; i++) { const a = phi + i * 2 * PI / 3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j <= 8; j++) g.lineTo(x + cos(a + j * .065) * R * .95, y + sin(a + j * .065) * R * .95 * K); g.closePath(); g.fillStyle = 'rgba(255,255,255,.42)'; g.fill(); } }
      hub();
      return {e, px, wy};
    }
    ringOf(g, x, y, (o.reach || .5) * z, (o.reach || .5) * z * K, 'rgba(90,105,125,.28)', 1.4, [4, 6]);
    if (o.kind === 'rod') {
      const a = o.a, p = e(a - .5), q = e(a + .5), t = z * .05, d = [0, z * .02];
      if (!front) hub();
      pen.line(g, [[p[0], p[1] + d[1]], [q[0], q[1] + d[1]]], '#8a5a2c', t); pen.line(g, [p, q], '#c98f52', t); pen.line(g, [[p[0], p[1] - t * .22], [q[0], q[1] - t * .22]], '#e3b680', t * .25);
      for (const s of [p, q]) pen.dot(g, ...s, t * .5, '#7d4f24');
      pen.dot(g, ...e(a), t * .3, INER); pen.dot(g, ...e(a), t * .16, '#fff');
      if (front) hub(); else { oval(g, x, y - t * .2, z * .02, z * .013, '#6b7884'); }
      return {e, px, wy};
    }
    const r = o.r, s = size(o.m, z), a = e(r), b = e(-r), [f, n] = a[1] < b[1] ? [a, b] : [b, a], c = o.cool ? COOL : undefined;
    if (o.ghost) { ringOf(g, x, y, o.ghost * z, o.ghost * z * K, 'rgba(110,122,136,.7)', small ? 1.4 : 2, [3, 5]); }
    ringOf(g, x, y, r * z, r * z * K, o.cool ? 'rgba(35,96,196,.35)' : 'rgba(217,100,12,.35)', small ? 2 : 3.4);
    steel(g, ...f, s, c); pen.line(g, [e(-.5), e(.5)], '#7f8c98', wd); pen.line(g, [[e(-.5)[0], e(-.5)[1] - wd * .25], [e(.5)[0], e(.5)[1] - wd * .25]], '#d3dbe2', wd * .4);
    for (const q of [-.5, .5]) pen.dot(g, ...e(q), wd * .8, '#5d6b77'); hub(); steel(g, ...n, s, c);
    return {e, px, wy};
  };
  const runT = (m, hold = 1.7) => (still ? M.T : m.ui.once ? min(m.t, M.T) : min(M.T, max(0, m.t % (M.T + hold + .5) - .5)));
  const laps = n => `${trim(n, 1)}바퀴`;

  /* ══ 1. 추 옮기기: 추 둘, 돌림힘 0.25 N·m, 4초 ══ */
  const I1 = s => M.dumb(s.m, s.r);
  const two = (g, m, w, h, L, R, tau, o = {}) => {
    /* 돌림틀 둘을 나란히 */
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, yb = A.y0 + H * (small ? .6 : .66), z = min(W / (o.far ? 3.25 : 2.4), H * .86), y = A.y0 + H * (small ? .36 : .33), t = ui.wait === 1 || ui.ask ? 0 : runT(m);
    room(g, w, h, m, yb);
    [L, R].forEach((q, i) => {
      const x = A.x0 + W * (o.far ? (i ? .67 : .185) : i ? .75 : .25) - (small || o.far ? 5 : 10), a = M.spin(q.I, tau, t), phi = (still ? .55 : a) + .35;
      rig(g, m, x, y, z, {H: o.far ? (yb - y) / z + .13 : .42, phi, fall: min(.3, a * .011), ...q});
      pen.chip(g, q.t, x, A.y0 + (small ? 13 : 30), fs, {c: q.c || GREY, W: w});
      if (!(ui.ask || ui.wait === 1)) pen.chip(g, laps(a / 2 / PI), x, h - (small ? 15 : 36), small ? 14 : 19, {c: q.c || TURN, W: w});
      else if (o.q) pen.chip(g, i ? '몇 바퀴?' : o.q, x, h - (small ? 15 : 36), small ? 13.5 : 17, {c: i ? INER : GREY, W: w});
    });
    if (!(ui.ask || ui.wait === 1)) pen.chip(g, `${num(t, 1)}초`, A.x0 + W * (o.far ? .43 : .5) - (small ? 5 : 10), h - (small ? 15 : 36), fs, {c: GREY});
  };
  const weights = {
    k: '추 옮기기', nick: '추를 끼운 막대', s: {r: .4, m: 1}, b: {r: .2, m: 1}, act: 'r', cols: '1.05fr 1fr 1.2fr 1.05fr',
    n: {
      r: {i: 1, at: [0, 0], n: '축에서 추까지', u: 'm', d: 1, min: .1, max: .5, step: .1, x0: 0, c: FAR, t: FART},
      m: {i: 1, at: [0, 1], n: '추 하나의 질량', u: 'kg', d: 1, fmt: x => trim(x), min: .5, max: 2, step: .5, x0: 0, c: MASS},
      F: {at: [1, 1], n: '추 하나를 미는 힘', u: 'N', d: 1, fmt: x => trim(x), c: FORCE, f: s => M.force(s.m, s.r), e: s => `${tint(MASS, trim(s.m) + ' kg')} × ${tint(FART, trim(s.r) + ' m')} × 10`},
      I: {at: [2, .5], n: '회전 관성', u: 'kg·m²', d: 3, fmt: x => trim(x, 3), c: INER, f: I1, e: s => `추 둘 × ${tint(MASS, trim(s.m) + ' kg')} × (${tint(FART, trim(s.r) + ' m')})²`},
      N: {at: [3, .5], n: '4초 동안 돈 바퀴', u: '바퀴', d: 1, fmt: x => trim(x), c: TURN, f: s => M.turns(I1(s)), hi: () => 17, e: () => '돌림힘 0.25 N·m로 밀어요'},
    },
    l: [['r', 'I', '힘의 팔도 길어져요'], ['r', 'F'], ['m', 'F', ''], ['F', 'I', '힘 × 팔'], ['I', 'N', '클수록 더뎌요']],
    touch(m) { m.t = .3; },
    steps: [
      {
        k: '예상', h: '추를 2배 멀리 옮기면<br>같은 4초 동안 몇 바퀴 돌까요?', p: '매단 추가 실을 당겨 두 막대를 똑같은 돌림힘으로 돌려요. 가까이 끼운 막대는 4바퀴 돌았어요. 추의 질량은 양쪽 모두 1 kg씩이고 막대는 아주 가벼워요.',
        s: {r: .4, m: 1}, show: [], fix: 1, ui: {ask: 1, two: 1}, ask: ['똑같이 4바퀴', '절반인 2바퀴', '4분의 1인 1바퀴'],
        a: {h: '1바퀴밖에<br>돌지 못해요', show: ['N'], ui: {two: 1}, p: ['질량은 같은데 훨씬 더디게 돌아요. 회전에서는 질량이 어디에 있는지도 중요해요.', '2배보다 더 어려워졌어요. 거리가 두 번 끼어들거든요. 하나씩 볼까요?', '맞아요. 4배나 돌리기 어려워졌어요. 거리가 왜 두 번 끼어드는지 볼까요?']},
        go: '왜 4배일까요?',
      },
      {
        k: '빠르기', h: '같은 각을 도는 동안<br>먼 추는 2배 긴 길을 가요', p: '파란 추는 0.2 m, 주황 추는 0.4 m 자리에 있어요. 함께 돌아도 주황 추는 2배 빨라져야 해요. 그러니 주황 추를 미는 힘도 <b>2배</b> 들어요.',
        s: {r: .4, m: 1}, show: ['F'], lit: ['r', 'm', 'F'], fix: 1, ui: {fan: 1},
      },
      {
        k: '팔', h: '힘도 2배, 팔도 2배라<br>돌림힘은 4배 들어요', p: '돌림힘은 팔 길이에 힘을 곱한 값, 곧 네모의 넓이예요. 먼 추는 가로(팔)와 세로(힘)가 모두 2배라서 작은 네모 네 개가 들어가요. <b>거리의 제곱</b>이 이렇게 나와요.',
        s: {r: .4, m: 1}, show: ['F'], lit: ['r', 'F'], fix: 1, ui: {tile: 1},
      },
      {
        k: '더하기', h: '조각마다 mr²을 구해<br>모두 더하면 돼요', p: '추 하나마다 1 × 0.4² = 0.16이고 둘을 더하면 0.32 kg·m²예요. 이 값이 클수록 돌리기 어려워서 <b>회전 관성</b>이라고 해요. 0.2 m일 때는 0.08이었어요.',
        s: {r: .4, m: 1}, show: ['F', 'I', 'N'], fix: 1, ui: {sum: 1},
      },
      {
        k: '고리', h: '잘게 쪼개 둥글게 펼쳐도<br>거리가 같으면 그대로예요', p: '2 kg을 두 조각, 네 조각, 여덟 조각으로 나눠 0.4 m 둘레에 늘어놓았어요. 모든 조각의 거리가 같으니 더해도 2 × 0.4² = 0.32예요. 바퀴 테처럼 생긴 고리는 <b>MR²</b>이에요.',
        s: {r: .4, m: 1}, show: ['I'], lit: ['I'], fix: 1, ui: {hoop: 1},
      },
      {
        k: '원판', h: '속이 찬 원판은<br>고리의 절반이에요', p: '원판을 고리 여러 겹으로 보고 겹마다 mr²을 더해요. 겹의 질량을 바깥 테두리에 몰아 두고 세면 조금 크게 나오지만, 잘게 나눌수록 <b>½MR²</b>에 다가가요. 안쪽 조각은 축에 가까워 거의 보태지 않아요.',
        s: {r: .4, m: 1}, show: [], lit: [], fix: 1, ui: {disc: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, b}) => (abs(s.m - b.m) < .01 && abs(s.r - b.r) > .01 ? `거리가 ${trim(s.r / b.r, 1)}배면<br>회전 관성은 ${trim((s.r / b.r) ** 2, 2)}배예요` : `회전 관성은 ${trim(I1(s), 3)} kg·m²,<br>4초 동안 ${laps(M.turns(I1(s)))}예요`), p: '아래 자의 손잡이를 끌어 추를 옮겨 보세요. 질량을 2배로 할 때와 거리를 2배로 할 때, 어느 쪽이 더 돌리기 어려워질까요? <b>I = Σmr²</b>',
        s: {r: .3, m: 1}, b: {r: .2, m: 1}, ui: {one: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '추를 0.2 m에서 0.3 m로 옮기면<br>회전 관성은 몇 배가 될까요?', p: '질량은 1 kg씩 그대로예요. 아주 가벼운 막대는 세지 않아요.',
            s: {r: .3, m: 1}, b: {r: .2, m: 1}, show: [], fix: 1, ui: {sum: 1}, after: {}, ask: ['1.5배', '2.25배', '3배'], ok: 1,
            yes: '맞았어요. 2.25배예요', yp: '거리가 1.5배이니 1.5 × 1.5 = 2.25배예요. 값으로는 2 × 1 × 0.2² = 0.08에서 2 × 1 × 0.3² = 0.18 kg·m²로 커져요.',
            why: ['거리를 한 번만 곱했어요. 힘도 커지고 팔도 길어졌지요.', '', '더 간 거리 0.1 m를 센 것 같아요. 0.3이 0.2의 몇 배인지부터 구해 보세요.'],
          },
          {
            h: '두 바퀴를 똑같이 밀면<br>어느 쪽이 더 빨리 돌까요?', p: '질량도 반지름도 같은 바퀴예요. 왼쪽은 테에 질량이 몰려 있고, 오른쪽은 속까지 고르게 찬 원판이에요. 같은 돌림힘으로 2초 동안 밀어요.',
            s: {r: .4, m: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {wheel: 1}, after: {wheel: 2}, then: m => { m.t = 0; }, ask: ['질량이 같으니 똑같다', '속이 찬 원판', '테에 몰린 고리'], ok: 1,
            yes: '맞았어요. 원판이 2배 빨라요', yp: '고리는 MR², 원판은 ½MR²이에요. 회전 관성이 절반이니 같은 돌림힘으로 2배 빨리 돌아요. 질량이 같아도 놓인 자리가 다르면 돌리기 어려운 정도가 달라요.',
            why: ['회전 관성은 질량만으로 정해지지 않아요. 질량이 축에서 얼마나 멀리 있는지 보세요.', '', '테에 몰린 바퀴는 모든 조각이 축에서 가장 멀리 있어요. 돌리기 쉬울까요?'],
          },
          {
            h: '원판과 똑같이 돌도록<br>추의 자리를 맞춰 보세요', p: '왼쪽 원판은 1 kg이고 반지름이 0.4 m예요. 오른쪽은 1 kg짜리 추 둘이에요. 회전 관성을 같게 만들어 보세요.',
            s: {r: .4, m: 1}, b: {r: .4, m: 1}, show: [], fix: ['m'], ui: {pair: 1, wait: 1}, btn: '돌려 보기', throw: m => { m.ui.once = 1; return M.T + .4; }, after: {wait: 0},
            ok: m => abs(m.s.r - .2) < .01, yes: '맞았어요. 0.2 m예요', yp: '원판은 ½ × 1 × 0.4² = 0.08 kg·m²예요. 추 둘은 2 × 1 × r² = 0.08이니 r² = 0.04, r = 0.2 m예요. 둘 다 4초 동안 4바퀴를 돌아요.',
            no: ({s}) => `추 쪽이 더 ${s.r > .2 ? '더디게' : '빨리'} 돌았어요. 회전 관성이 추는 ${trim(I1(s), 3)}, 원판은 0.08 kg·m²예요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = solo(m); return [{id: 'r', x: q.x + m.s.r * q.z, y: q.ry, r: 34}]; },
    pull(m, id, x) { const q = solo(m); m.set({r: clamp(round((x - q.x) / q.z * 10) / 10, .1, .5)}, 'r'); m.t = 0; },
    drop(m) { m.t = .3; },
    draw(g, w, h, m) {
      const {ui, s, small, fs, A} = m, W = w - A.x0, H = h - A.y0, aw = small ? 4.5 : 8;
      if (ui.two) return two(g, m, w, h, {kind: 'dumb', r: .2, m: 1, I: .08, cool: 1, t: '0.2 m', c: NEAR}, {kind: 'dumb', r: .4, m: 1, I: .32, t: '0.4 m', c: FART}, M.TAU, {q: '4바퀴'});
      if (ui.pair) return two(g, m, w, h, {kind: 'disc', R: .4, I: .08, t: small ? '원판 1 kg' : '원판 1 kg, 반지름 0.4 m', c: NEAR}, {kind: 'dumb', r: s.r, m: 1, I: I1(s), t: small ? `추 ${trim(s.r)} m` : `1 kg 추 둘, ${trim(s.r)} m`, c: FART}, M.TAU, {q: '0.08 kg·m²'});
      if (ui.one) return alone(g, w, h, m);
      if (ui.wheel) return wheels(g, w, h, m);
      if (ui.disc) return layers(g, w, h, m);
      paper(g, w, h, m);
      if (ui.fan) {
        const z = min(W * (small ? 1.5 : 1.35), H * (small ? 1.85 : 1.75)), x = A.x0 + W * (small ? .2 : .24), y = A.y0 + H * (small ? .9 : .86), t = still ? 1.6 : m.t % 4.2, k = ease(t / 1.6), a = -k, e = r => [x + cos(a) * r * z, y + sin(a) * r * z];
        for (const r of [.2, .4]) { arc(g, x, y, r * z, 0, -1.35, 'rgba(110,122,136,.4)', small ? 1.4 : 2, [4, 6]); if (k > .01) arc(g, x, y, r * z, 0, a, r < .3 ? NEAR : FAR, small ? 5 : 9); }
        pen.line(g, [[x, y], [x + .48 * z, y]], 'rgba(127,140,152,.35)', small ? 4 : 7); pen.line(g, [[x, y], e(.48)], '#8c99a5', small ? 4 : 7); pen.dot(g, x, y, small ? 7 : 12, '#5d6b77'); pen.dot(g, x, y, small ? 3 : 5, '#dfe5ea');
        if (k > .3 && k < 1 || t >= 1.6) for (const [r, c] of [[.2, NEAR], [.4, FAR]]) { const p = e(r), l = r * z * (small ? .5 : .45); shot(g, ...p, p[0] + sin(a) * l, p[1] - cos(a) * l, c, aw); }
        steel(g, ...e(.2), small ? 9 : 17, COOL); steel(g, ...e(.4), small ? 9 : 17);
        if (k > .98) {
          const c = r => [x + cos(-.42) * r * z, y + sin(-.42) * r * z], L = c(.2), Q = c(.4);
          pen.chip(g, '0.2 m', L[0] + (small ? 6 : 14), L[1], fs, {al: 'left', c: NEAR}); pen.chip(g, '0.4 m', Q[0] + (small ? 6 : 14), Q[1], fs, {al: 'left', c: FART, W: w});
          pen.chip(g, small ? '속도 1' : '1배 빠르기', e(.2)[0] - (small ? 50 : 100), e(.2)[1] + (small ? 6 : 4), fs, {c: NEAR, W: w}); pen.chip(g, small ? '속도 2배' : '2배 빠르기', e(.4)[0] + (small ? 44 : 78), e(.4)[1] - (small ? 6 : 14), fs, {c: FART, W: w});
        }
        return;
      }
      if (ui.tile) {
        const z = min(W * .78, H * 1.45), f = min(z * .104, H * .15), x = A.x0 + W * .05, x2 = A.x0 + W * (small ? .44 : .45), y = A.y0 + H * (small ? .82 : .8), n = still ? 9 : floor((m.t - .8) / .7);
        [[x, .2, NEAR, NEAR, 2, 'rgba(35,96,196,.2)'], [x2, .4, FAR, FART, 4, 'rgba(217,100,12,.24)']].forEach(([X, r, c, ct, F, bg], i) => {
          const Y = y - F * f, u = .2 * z, v = 2 * f;
          if (!i) { pen.box(g, X, Y, u, v, 2, bg); }
          else for (let j = 0; j < 4; j++) if (j <= n) pen.box(g, X + (j % 2) * u + 1, y - (floor(j / 2) + 1) * v + 1, u - 2, v - 2, 2, j ? bg : 'rgba(35,96,196,.2)');
          pen.line(g, [[X, y], [X + .48 * z, y]], '#8c99a5', small ? 4 : 7); pen.dot(g, X, y, small ? 6 : 11, '#5d6b77'); pen.dot(g, X, y, small ? 2.6 : 4.5, '#dfe5ea');
          steel(g, X + r * z, y, small ? 8 : 15, i ? undefined : COOL); shot(g, X + r * z, y, X + r * z, Y, FORCE, aw);
          pen.chip(g, `${F} N`, X + r * z + (small ? 6 : 12), y - F * f * .55, fs, {al: 'left', c: FORCE, W: w}); pen.span(g, X, y + (small ? 13 : 26), X + r * z, y + (small ? 13 : 26), c, small ? 2 : 3, small ? 3 : 6); pen.chip(g, `${trim(r)} m`, X + r * z / 2, y + (small ? 26 : 50), fs, {c: ct});
          if (!i || n >= 4) pen.text(g, i ? '1.6 N·m' : '0.4 N·m', X + r * z / 2, y - F * f / 2, small ? 13.5 : i ? 24 : 18, {c: ct, w: 700});
        });
        return;
      }
      if (ui.sum) {
        const S = m.task ? s : {r: .4, m: 1}, z = min(W * (small ? .92 : .98), H * 1.02), x = A.x0 + W * .5, y = A.y0 + H * (small ? .5 : .49), t = still ? 9 : m.t, r = S.r * z, k = m.task ? 1 : ease((t - .4) / 1), v = I1(S) / 2, b = .2 * z;
        for (const q of [-1, 1]) {
          const X = q > 0 ? x : x - r, Y = q > 0 ? y - r * k : y; pen.box(g, X, Y, r, r * k, 2, 'rgba(160,58,148,.2)'); g.strokeStyle = 'rgba(160,58,148,.6)'; g.lineWidth = small ? 1.4 : 2; g.strokeRect(X, Y, r, r * k);
          g.setLineDash([4, 4]); g.strokeStyle = 'rgba(35,96,196,.8)'; g.strokeRect(q > 0 ? x : x - b, q > 0 ? y - b : y, b, b); g.setLineDash([]);
        }
        pen.line(g, [[x - .5 * z, y], [x + .5 * z, y]], '#8c99a5', small ? 4 : 7); pen.dot(g, x, y, small ? 7 : 12, '#5d6b77'); pen.dot(g, x, y, small ? 3 : 5, '#dfe5ea');
        for (const q of [-1, 1]) steel(g, x + q * r, y, small ? 9 : 17);
        if (m.task) {
          pen.span(g, x, y + (small ? 20 : 34), x + r, y + (small ? 20 : 34), FAR, small ? 2 : 3, small ? 4 : 6); pen.chip(g, `${trim(S.r)} m`, x + r / 2, y + (small ? 36 : 60), fs, {c: FART}); pen.text(g, '0.2 m일 때', x + b / 2, y - b / 2, small ? 13 : 15, {c: NEAR, w: 600});
          if (m.ui.wait !== 1) pen.chip(g, '1 kg', x - r, y - (small ? 24 : 40), fs, {c: MASS, W: w});
        } else if (k > .98) {
          for (const q of [-1, 1]) pen.chip(g, small ? '1 × 0.4²' : '1 kg × (0.4 m)²', x + q * r / 2, y - q * r * .72, fs, {c: INER, W: w});
          pen.text(g, trim(v, 2), x + r * .76, y - r * .27, small ? 16 : 26, {c: INER, w: 700}); pen.text(g, trim(v, 2), x - r * .76, y + r * .29, small ? 16 : 26, {c: INER, w: 700});
          pen.chip(g, small ? '더하면 0.32' : '0.16 + 0.16 = 0.32 kg·m²', x + (small ? 16 : 28), y + r * .5, fs + (small ? 0 : 2), {al: 'left', c: INER, W: w}); if (!small) pen.text(g, '파란 점선: 0.2 m일 때', x - r * .5, y - r * .5, 15, {c: NEAR});
        }
        return;
      }
      if (ui.hoop) {
        const R = min(H * .4, W * .3), x = A.x0 + W * (small ? .36 : .4), y = A.y0 + H * .51, T = 1.7, i = still ? 5 : min(5, floor((m.t % (T * 7)) / T)), n = [2, 4, 8, 16, 32, 0][i], a0 = still ? 0 : m.t * .35;
        arc(g, x, y, R, 0, 7, 'rgba(110,122,136,.5)', small ? 1.4 : 2, [4, 6]);
        if (n) { for (let j = 0; j < n; j++) { const a = a0 + j * 2 * PI / n, p = [x + cos(a) * R, y + sin(a) * R]; pen.line(g, [[x, y], p], 'rgba(140,153,165,.8)', small ? 1.2 : 2); } for (let j = 0; j < n; j++) { const a = a0 + j * 2 * PI / n; steel(g, x + cos(a) * R, y + sin(a) * R, (small ? 13 : 24) * sqrt(2 / n) + (small ? 1 : 1.5)); } } else {
          for (let j = 0; j < 18; j++) { const a = a0 + j * PI / 9; pen.line(g, [[x + cos(a) * R * .08, y + sin(a) * R * .08], [x + cos(a + .1 * (j % 2 ? 1 : -1)) * R, y + sin(a + .1 * (j % 2 ? 1 : -1)) * R]], '#a7b3be', small ? 1 : 1.6); }
          arc(g, x, y, R, 0, 7, '#a4602a', small ? 9 : 16); arc(g, x, y, R, 0, 7, '#d58a45', small ? 6 : 11); arc(g, x, y, R * 1.01, 0, 7, '#f7d7b0', small ? 1.4 : 2.6); pen.dot(g, x, y, small ? 8 : 14, '#d58a45');
        }
        pen.dot(g, x, y, small ? 6 : 10, '#5d6b77'); pen.dot(g, x, y, small ? 2.6 : 4.5, '#dfe5ea');
        const px = x + R * cos(-.5), py = y + R * sin(-.5); pen.line(g, [[x, y], [px, py]], FAR, small ? 2 : 3.2); pen.chip(g, '0.4 m', (x + px) / 2, (y + py) / 2, fs, {c: FART});
        const X = A.x0 + W * (small ? .82 : .81), px1 = small ? 14 : 20; pen.chip(g, n ? `${n}조각` : '고리', X, y - (small ? 40 : 70), px1, {c: MASS, W: w}); pen.text(g, small ? '모두 2 kg' : '질량은 모두 2 kg', X, y - (small ? 12 : 28), small ? 13 : 16, {c: GREY}); pen.chip(g, small ? '0.32' : '0.32 kg·m²', X, y + (small ? 18 : 24), px1, {c: INER, W: w}); pen.text(g, '그대로', X, y + (small ? 44 : 64), small ? 13 : 16, {c: INER, w: 600});
      }
    },
  };
  /* 하나만 크게. 아래 자의 손잡이로 추를 옮긴다 */
  const solo = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, z = min(W * (small ? .78 : .74), H * 1.02); return {W, H, z, x: A.x0 + W * (small ? .44 : .47), y: A.y0 + H * (small ? .28 : .28), ry: h - (small ? 25 : 46), yb: A.y0 + H * (small ? .5 : .56)}; };
  const alone = (g, w, h, m) => {
    const {small, fs, s, b, A} = m, q = solo(m), t = m.hold ? 0 : runT(m, 1.2), a = M.spin(I1(s), M.TAU, t), a0 = M.spin(I1(b), M.TAU, t);
    room(g, w, h, m, q.yb);
    rig(g, m, q.x, q.y, q.z, {kind: 'dumb', H: small ? .36 : .4, r: s.r, m: s.m, phi: m.hold ? 0 : (still ? .4 : a), ghost: b.r !== s.r ? b.r : 0, fall: min(.2, a * .006), px: .5});
    const X = A.x0 + (small ? 8 : 26);
    pen.chip(g, `${num(t, 1)}초`, X, A.y0 + (small ? 12 : 30), fs, {al: 'left', c: GREY}); pen.chip(g, laps(a / 2 / PI), w - (small ? 8 : 28), A.y0 + (small ? 12 : 30), small ? 14 : 20, {al: 'right', c: TURN}); if (!small || b.r !== s.r || b.m !== s.m) pen.text(g, `처음 ${laps(a0 / 2 / PI)}`, w - (small ? 10 : 34), A.y0 + (small ? 32 : 62), small ? 13 : 15, {al: 'right', c: GREY});
    /* 자 */
    const {x, z, ry} = q; pen.box(g, x - .55 * z, ry - (small ? 5 : 9), 1.1 * z, small ? 22 : 38, 4, '#fdf5df'); g.strokeStyle = '#d8c28f'; g.lineWidth = 1; g.strokeRect(x - .55 * z, ry - (small ? 5 : 9), 1.1 * z, small ? 22 : 38);
    for (let i = -5; i <= 5; i++) { pen.line(g, [[x + i * .1 * z, ry - (small ? 5 : 9)], [x + i * .1 * z, ry + (small ? 0 : 1)]], '#8a6a3f', 1.4); if (!small || i % 2 === 0 || i === 0) pen.text(g, i ? trim(abs(i) / 10) : '축', x + i * .1 * z, ry + (small ? 9 : 16), small ? 13 : 14, {halo: 0, c: '#6b4d2c'}); }
    for (const k of [-1, 1]) if (k < 0) steel(g, x - s.r * z, ry, small ? 7 : 11);
    for (const k of weights.knobs(m)) pen.knob(g, k.x, k.y, FAR, 'x', m.hot || m.hold, small ? 11 : 14);
  };
  /* 원판을 고리 겹으로 */
  const layers = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, L = [1, 2, 4, 8, 16, 32, 64], T = 1.6, i = still ? 6 : min(6, floor((m.t % (T * 9)) / T)), n = L[i], R = min(H * .42, W * .29), x = A.x0 + W * (small ? .29 : .31), y = A.y0 + H * .52, hue = k => `rgb(${[0, 1, 2].map(c => round(mix([196, 222, 246][c], [160, 58, 148][c], k ** 1.6))).join()})`;
    paper(g, w, h, m);
    oval(g, x + 4, y + 6, R, R, 'rgba(50,60,90,.18)');
    for (let j = n; j > 0; j--) { pen.dot(g, x, y, R * j / n, hue(j / n)); if (n <= 16) arc(g, x, y, R * j / n, 0, 7, 'rgba(255,255,255,.95)', small ? 1.2 : 2); }
    pen.dot(g, x, y, small ? 4 : 7, '#5d6b77');
    const X = A.x0 + W * (small ? .7 : .66), bw = small ? 42 : 86, y1 = h - (small ? 26 : 44), k = y1 - A.y0 - (small ? 26 : 52), X2 = X + bw + (small ? 14 : 34);
    pen.box(g, X, y1 - k, bw, k, 3, hue(1)); pen.text(g, '고리', X + bw / 2, y1 + (small ? 13 : 20), fs, {w: 600}); pen.text(g, 'MR²', X + bw / 2, y1 - k - (small ? 10 : 16), fs, {c: INER, w: 600});
    let v = 0; for (let j = 1; j <= n; j++) { const q = M.layer(j, n), d = q * k; g.fillStyle = hue(j / n); g.fillRect(X2, y1 - (v + q) * k, bw, d); if (n <= 8 && d > 5) pen.line(g, [[X2, y1 - (v + q) * k], [X2 + bw, y1 - (v + q) * k]], '#fff', small ? 1.2 : 2); v += q; }
    pen.text(g, '원판', X2 + bw / 2, y1 + (small ? 13 : 20), fs, {w: 600});
    pen.line(g, [[X - 8, y1 - k / 2], [X2 + bw + (small ? 6 : 14), y1 - k / 2]], C.red, small ? 1.8 : 2.6, [6, 5]); pen.text(g, '½', X - (small ? 14 : 22), y1 - k / 2, small ? 15 : 22, {c: C.red, w: 700});
    pen.line(g, [[X - 6, y1], [X2 + bw + 6, y1]], '#8b97a2', 1.8);
    pen.chip(g, `${num(v, 2)}`, X2 + bw / 2, y1 - v * k - (small ? 13 : 20), small ? 13.5 : 18, {c: INER, W: w});
    pen.chip(g, n === 1 ? '통째로 테두리에' : `고리 ${n}겹`, x, A.y0 + (small ? 11 : 24), fs, {c: GREY, W: w});
  };
  /* 문제: 고리와 원판 */
  const wheels = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, R = min(H * .33, W * .19), y = A.y0 + H * (small ? .45 : .46), yb = A.y0 + H * .88, t = ui.wheel === 1 ? 0 : still ? 2 : min(2, max(0, m.t - .4)), late = max(0, m.t - 2.4);
    room(g, w, h, m, yb);
    [[.27, 1, '테에 몰린 고리', NEAR], [.74, .5, '속이 찬 원판', FART]].forEach(([k, I, n, c], i) => {
      const x = A.x0 + W * k, om = 2.4 / I, a = still && ui.wheel === 2 ? .4 : om * t * t / 4 + (ui.wheel === 2 && !still ? late * om : 0);
      pen.line(g, [[x, y], [x - R * .62, yb]], '#8c99a5', small ? 4 : 7); pen.line(g, [[x, y], [x + R * .62, yb]], '#8c99a5', small ? 4 : 7); pen.box(g, x - R * .8, yb - 3, R * 1.6, small ? 5 : 9, 3, '#5d6b77');
      if (!i) { for (let j = 0; j < 10; j++) { const q = a + j * PI / 5; pen.line(g, [[x, y], [x + cos(q) * R, y + sin(q) * R]], j ? '#b3bec8' : NEAR, small ? 1.4 : j ? 2.2 : 4); } arc(g, x, y, R * .95, 0, 7, '#2a55a0', R * .16); arc(g, x, y, R * .95, 0, 7, '#4b83dc', R * .11); for (let j = 0; j < 12; j++) { const q = a + j * PI / 6; pen.line(g, [[x + cos(q) * R * .9, y + sin(q) * R * .9], [x + cos(q) * R, y + sin(q) * R]], 'rgba(255,255,255,.6)', small ? 1.2 : 2); } } else { pen.dot(g, x, y, R * 1.03, '#a4602a'); pen.dot(g, x, y, R, '#eaa566'); for (let j = 0; j < 4; j++) { const q = a + j * PI / 2; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R * .96, q, q + PI / 4); g.closePath(); g.fillStyle = 'rgba(164,96,42,.35)'; g.fill(); } }
      pen.dot(g, x, y, small ? 5 : 9, '#4d5a66'); pen.dot(g, x, y, small ? 2 : 4, '#dfe5ea');
      if (ui.wheel === 1 || t < 2) { curl(g, x, y, R * 1.2, -2.2, -1.1, FORCE, small ? 3.4 : 6); if (!i) pen.text(g, small ? '같은 돌림힘' : '두 바퀴에 같은 돌림힘', A.x0 + W * .505, y - R * 1.2, small ? 13 : 15, {c: FORCE, w: 600}); }
      pen.chip(g, ui.wheel === 2 ? `${n} ${i ? '½MR²' : 'MR²'}` : n, x, h - (small ? 12 : 26), fs, {c, W: w});
      if (ui.wheel === 2 && t >= 2) pen.chip(g, i ? '빠르기 2배' : '빠르기 1배', x, A.y0 + (small ? 11 : 28), small ? 13.5 : 17, {c: TURN, W: w});
    });
  };

  /* ══ 2. 축 옮기기: 길이 1 m 막대 ══ */
  const Ic = s => M.rod(s.M, 1), Md = s => s.M * s.d * s.d, I2 = s => Ic(s) + Md(s), CEN = '#c98f1e', CENT = '#8a5f0a', ORB = C.green;
  const plank = (g, x0, x1, y, t) => { pen.box(g, x0 + 2, y - t / 2 + 4, x1 - x0, t, t * .3, 'rgba(70,45,20,.2)'); pen.box(g, x0, y - t / 2, x1 - x0, t, t * .3, '#c98f52'); pen.box(g, x0, y - t / 2, x1 - x0, t * .28, t * .14, '#e3b680'); pen.box(g, x0, y + t * .26, x1 - x0, t * .24, t * .12, '#a56d38'); };
  const pin = (g, x, y, r) => { pen.dot(g, x, y, r, '#4d5a66'); pen.dot(g, x - r * .16, y - r * .2, r * .52, '#cfd8e0'); };
  const cmDot = (g, x, y, r) => { pen.dot(g, x, y, r + 2, '#fff'); for (const k of [0, 1]) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, k * PI, k * PI + PI / 2); g.closePath(); g.fillStyle = INER; g.fill(); } arc(g, x, y, r, 0, 7, INER, max(1.5, r * .24)); };
  const axis = {
    k: '축 옮기기', nick: '축을 옮긴 막대', s: {M: 1.2, d: .5}, b: {M: 1.2, d: 0}, act: 'd', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      M: {i: 1, at: [0, 0], n: '막대의 질량', u: 'kg', d: 1, fmt: x => trim(x), min: .6, max: 2.4, step: .6, x0: 0, c: MASS},
      d: {i: 1, at: [0, 1], n: '축이 벗어난 거리', u: 'm', d: 2, fmt: x => trim(x, 2), min: 0, max: .5, step: .05, x0: 0, c: C.blue},
      c: {at: [1, 0], n: '제자리에서 도는 몫', u: 'kg·m²', d: 3, fmt: x => trim(x, 4), c: CEN, t: CENT, f: Ic, e: s => `${tint(MASS, trim(s.M) + ' kg')} × (1 m)² ÷ 12`},
      o: {at: [1, 1], n: '질량중심이 도는 몫', u: 'kg·m²', d: 3, fmt: x => trim(x, 4), c: ORB, f: Md, e: s => `${tint(MASS, trim(s.M) + ' kg')} × (${tint(C.blue, trim(s.d, 2) + ' m')})²`},
      I: {at: [2, .5], n: '회전 관성', u: 'kg·m²', d: 3, fmt: x => trim(x, 4), c: INER, f: I2, e: s => `${tint(CENT, trim(Ic(s), 4))} + ${tint(ORB, trim(Md(s), 4))}`},
    },
    l: [['M', 'c', '축이 가운데에 있을 때'], ['M', 'o'], ['d', 'o', '벗어난 거리의 제곱'], ['c', 'I', '둘을 더해요'], ['o', 'I']],
    touch(m) { m.t = .3; },
    steps: [
      {
        k: '예상', h: '막대를 가운데 대신<br>끝에 꽂고 돌리면 어떨까요?', p: '길이 1 m, 질량 1.2 kg인 고른 막대예요. 가운데를 축에 꽂으면 4초 동안 4바퀴 돌아요. 같은 막대의 끝을 꽂고 똑같은 돌림힘으로 돌려요.',
        s: {M: 1.2, d: .5}, show: [], fix: 1, ui: {ask: 1, two: 1}, ask: ['똑같이 4바퀴', '절반인 2바퀴', '4분의 1인 1바퀴'],
        a: {h: '끝을 꽂으면<br>4배 돌리기 어려워요', show: ['I'], ui: {two: 1}, p: ['막대는 같지만 축에서 먼 조각이 많아졌어요. 회전 관성은 축을 어디에 두느냐에 따라 달라져요.', '그보다 더 더뎌요. 가장 먼 조각까지의 거리가 0.5 m에서 1 m로 늘었어요.', '맞아요. 막대는 그대로인데 축이 바뀌니 회전 관성이 4배가 됐어요.']},
        go: '왜 4배일까요?',
      },
      {
        k: '토막', h: '토막마다 거리의 제곱을<br>세워 보면 차이가 보여요', p: '막대를 토막 내고 토막마다 mr²만큼 기둥을 세웠어요. 기둥을 모두 더한 넓이가 회전 관성이에요. 가운데 축은 <b>1/12 ML²</b>, 끝 축은 <b>1/3 ML²</b>이에요.',
        s: {M: 1.2, d: .5}, show: ['I'], lit: ['d', 'I'], fix: 1, ui: {slice: 1},
      },
      {
        k: '두 몫', h: '끝을 축으로 돌리면<br>두 가지 돌기가 겹쳐요', p: '첫째는 대관람차의 칸처럼 방향은 그대로인 채 질량중심만 도는 모습, 둘째는 제자리에서 도는 모습이에요. 둘을 함께 하면 셋째처럼 끝을 축으로 도는 것과 같아져요.',
        s: {M: 1.2, d: .5}, show: ['c', 'o'], lit: ['c', 'o'], fix: 1, ui: {split: 1},
      },
      {
        k: '합치기', h: '질량중심에서 벗어난 만큼<br>제곱으로 어려워져요', p: '축이 질량중심에 있을 때 회전 관성이 가장 작아요. 거기서 d만큼 옮기면 Md²이 더해져요. 0.1 + 1.2 × 0.5² = 0.4 kg·m²예요. 이것을 <b>평행축 정리</b>라고 해요.',
        s: {M: 1.2, d: .5}, fix: 1, ui: {curve: 1},
      },
      {
        k: '방망이', h: '짧게 잡으면<br>방망이가 더 빨리 돌아요', p: '방망이를 10 cm 짧게 잡으면 무거운 쪽이 손에 가까워져요. 이 모형 방망이는 회전 관성이 0.275에서 0.194로 약 30% 줄어서, 같은 돌림힘으로 같은 시간에 더 많이 돌아가요.',
        s: {M: 1.2, d: .5}, b: {M: 1.2, d: .5}, show: [], lit: [], fix: 1, ui: {bat: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.d < .01 ? '축이 가운데에 있으면<br>회전 관성이 가장 작아요' : `가운데 축일 때보다<br>${trim(I2(s) / Ic(s), 2)}배 돌리기 어려워요`), p: '위의 막대에서 축을 좌우로 끌어 보세요. 노란 기둥은 축을 어디로 옮겨도 그대로이고 초록 기둥만 달라져요. <b>I = I₀ + Md²</b>',
        s: {M: 1.2, d: .25}, b: {M: 1.2, d: 0}, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '경첩으로 여닫는 문의<br>회전 관성은 얼마일까요?', p: '질량 12 kg, 폭 1 m인 고른 문이에요. 한가운데를 세로축으로 돌리면 1/12 × 12 × 1² = 1 kg·m²예요. 경첩은 문의 한쪽 끝에 있어요.',
            s: {M: 1.2, d: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {door: 1}, after: {door: 2}, then: m => { m.t = 0; }, ask: ['1 kg·m²', '3 kg·m²', '4 kg·m²'], ok: 2,
            yes: '맞았어요. 4 kg·m²예요', yp: '경첩은 가운데에서 0.5 m 떨어져 있어요. 1 + 12 × 0.5² = 1 + 3 = 4 kg·m²예요. 끝을 축으로 하는 식 1/3 × 12 × 1² = 4로 구해도 같아요.',
            why: ['가운데를 축으로 돌릴 때의 값이에요. 경첩은 문의 끝에 있어요.', '문의 질량중심이 도는 몫만 셌어요. 문은 열리면서 제자리에서도 함께 돌아요.', ''],
          },
          {
            h: '원판과 똑같이 돌도록<br>막대의 축을 옮겨 보세요', p: '왼쪽 원판은 1.4 kg, 반지름 0.5 m예요. 오른쪽 막대는 1.2 kg이고 가운데를 축으로 하면 0.1 kg·m²예요. 회전 관성을 같게 만들어 보세요.',
            s: {M: 1.2, d: 0}, b: {M: 1.2, d: 0}, show: [], fix: ['M'], ui: {pair: 1, wait: 1}, btn: '돌려 보기', throw: m => { m.ui.once = 1; return M.T + .4; }, after: {wait: 0},
            ok: m => abs(m.s.d - .25) < .01, yes: '맞았어요. 0.25 m예요', yp: '원판은 ½ × 1.4 × 0.5² = 0.175 kg·m²예요. 0.1 + 1.2 × d² = 0.175에서 d² = 0.0625, d = 0.25 m예요. 막대의 끝과 가운데의 딱 중간이에요.',
            no: ({s}) => `막대가 더 ${s.d > .25 ? '더디게' : '빨리'} 돌았어요. 회전 관성이 막대는 ${trim(I2(s), 4)}, 원판은 0.175 kg·m²예요.`,
          },
          {
            h: '망치를 어디를 잡고 흔들면<br>더 가볍게 돌아갈까요?', p: '같은 망치를 손목으로 이리저리 돌려 보세요. A는 자루 끝, B는 쇠머리 바로 아래예요.',
            s: {M: 1.2, d: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {hammer: 1}, after: {hammer: 2}, then: m => { m.t = 0; }, ask: ['A, 자루 끝', 'B, 쇠머리 쪽', '망치가 같으니 똑같다'], ok: 1,
            yes: '맞았어요. 쇠머리 쪽이에요', yp: '망치의 질량중심은 무거운 쇠머리 가까이에 있어요. 쇠머리 쪽을 잡으면 축이 질량중심과 가까워서 회전 관성이 10분의 1도 안 돼요(모형 망치의 값). 자루 끝을 잡으면 힘들지만 못에 큰 에너지를 실을 수 있어요.',
            why: ['무거운 쇠머리가 손에서 가장 멀어요. 회전 관성은 거리의 제곱으로 커져요.', '', '질량은 같지만 축에서 쇠머리까지의 거리가 달라요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = bench(m); return [{id: 'd', x: q.x - m.s.d * q.z, y: q.y, r: 34}]; },
    pull(m, id, x) { const q = bench(m); m.set({d: clamp(round((q.x - x) / q.z * 20) / 20, 0, .5)}, 'd'); m.t = 0; },
    drop(m) { m.t = .3; },
    draw(g, w, h, m) {
      const {ui, s, small, fs, A} = m, W = w - A.x0, H = h - A.y0, aw = small ? 4.5 : 8;
      if (ui.two) return two(g, m, w, h, {kind: 'rod', a: 0, I: .1, t: '가운데에 꽂기', c: NEAR}, {kind: 'rod', a: .5, I: .4, reach: 1, t: '끝에 꽂기', c: FART}, M.TAU2, {q: '4바퀴', far: 1});
      if (ui.pair) return two(g, m, w, h, {kind: 'disc', R: .5, I: .175, t: small ? '원판 1.4 kg' : '원판 1.4 kg, 반지름 0.5 m', c: NEAR}, {kind: 'rod', a: s.d, I: I2(s), reach: .5 + s.d, t: `축 ${trim(s.d, 2)} m`, c: FART}, M.TAU2, {q: '0.175 kg·m²', far: 1});
      if (ui.bat) return bats(g, w, h, m);
      if (ui.door) return door(g, w, h, m);
      if (ui.hammer) return hammer(g, w, h, m);
      paper(g, w, h, m);
      if (ui.slice) {
        /* 축이 가운데에서 끝으로 옮겨 간다. 토막마다 r² 기둥 */
        const t = still ? 9 : m.t % 9, k = ease((t - 2.6) / 1.8), d = .5 * k, n = t < 1.2 ? 10 : t < 1.9 ? 20 : 40, z = min(W * .74, small ? 300 : 620), x = A.x0 + W * (small ? .47 : .47), y = h - (small ? 46 : 92), u = (y - A.y0 - (small ? 22 : 40)) / 1.02, f = q => q * q * u;
        for (let i = 0; i < n; i++) { const p = (i + .5) / n - .5, r = p + d, X = x + (p - .5 / n) * z, bw = z / n, H1 = f(r); pen.box(g, X + (n < 30 ? 1 : .4), y - (small ? 9 : 17) - H1, bw - (n < 30 ? 2 : .8), H1, 0, `rgba(160,58,148,${.3 + .5 * r * r})`); }
        const P = Array.from({length: 41}, (_, i) => { const p = i / 40 - .5; return [x + p * z, y - (small ? 9 : 17) - f(p + d)]; }); pen.line(g, P, INER, small ? 2 : 3);
        plank(g, x - z / 2, x + z / 2, y, small ? 13 : 24); for (let i = 1; i < n; i++) pen.line(g, [[x + (i / n - .5) * z, y - (small ? 6 : 11)], [x + (i / n - .5) * z, y + (small ? 6 : 11)]], 'rgba(255,240,215,.75)', n > 30 ? .8 : 1.4);
        const X = x - d * z; pen.line(g, [[X, y - (small ? 22 : 44)], [X, y + (small ? 16 : 30)]], '#4d5a66', small ? 3 : 5); pin(g, X, y, small ? 6 : 11); small ? curl(g, X, y, 23, -2.4, -.75, TURN, 2.6) : curl(g, X, y + 12, 30, 2.5, .65, TURN, 4.4);
        pen.chip(g, k < .5 ? '가운데 축' : '끝 축', max(X, A.x0 + (small ? 34 : 60)), y + (small ? 31 : 64), fs, {c: GREY, W: w});
        const v = M.shift(.1, 1.2, d); pen.chip(g, small ? num(v, 2) : `${num(v, 2)} kg·m²`, x + z * (small ? .1 : .08), A.y0 + (small ? 14 : 44), small ? 15 : 22, {c: INER, W: w}); if (k >= 1) pen.text(g, '가운데 축의 4배', x + z * (small ? .1 : .08), A.y0 + (small ? 36 : 78), small ? 13 : 16, {c: INER, w: 600});
        pen.text(g, `${small ? '' : '축에서 '}${k < .5 ? '0.5' : '1'} m`, x + z / 2 + (small ? 4 : 8), y + (small ? 18 : 34), small ? 13 : 15, {c: GREY, al: 'right'}); if (k < .5 && !small) pen.text(g, `${n}토막`, x - z * .36, A.y0 + 44, 17, {c: GREY, w: 600});
        return;
      }
      if (ui.split) {
        const pw = (W - (small ? 0 : 14)) / 3, z = min(pw * .4, H * (small ? .36 : .33)), a = still ? -.7 : -m.t * .9, y = A.y0 + H * .47, bar = (cx, cy, q, c, al = 1) => { const p = [cx - cos(q) * z / 2, cy - sin(q) * z / 2], r = [cx + cos(q) * z / 2, cy + sin(q) * z / 2]; g.globalAlpha = al; pen.line(g, [p, r], '#a56d38', small ? 9 : 16); pen.line(g, [p, r], c, small ? 6.5 : 12); pen.dot(g, ...r, small ? 2.6 : 5, '#7d4f24'); g.globalAlpha = 1; };
        [['질량중심만 돌기', '0.3', ORB], ['제자리에서 돌기', '0.1', CENT], ['끝을 축으로 돌기', '0.4', INER]].forEach(([t, v, c], i) => {
          const x = A.x0 + pw * (i + .5) - (small ? 0 : 4), o = [x + cos(a) * z / 2 * 1.0, y + sin(a) * z / 2];
          card(g, A.x0 + pw * i + (small ? 4 : 10), A.y0 + (small ? 2 : 14), pw - (small ? 8 : 20), H - (small ? 8 : 34), small ? 8 : 12);
          if (i !== 1) {
            arc(g, x, y, z / 2, 0, 7, 'rgba(31,127,76,.55)', small ? 1.5 : 2.4, [4, 5]);
            for (let j = 1; j < 4; j++) { const q = a + j * PI / 2; bar(x + cos(q) * z / 2, y + sin(q) * z / 2, i ? q : 0, '#d9b48a', .28); }
            bar(...o, i ? a : 0, '#d9a566'); pin(g, x, y, small ? 4.5 : 8);
          } else { arc(g, x, y, z / 2, 0, 7, 'rgba(201,143,30,.6)', small ? 1.5 : 2.4, [4, 5]); for (let j = 1; j < 2; j++) bar(x, y, a + j * PI / 2, '#d9b48a', .28); bar(x, y, a, '#d9a566'); }
          const cc = i === 1 ? [x, y] : o; cmDot(g, ...cc, small ? 4 : 7.5);
          pen.text(g, small ? ['질량중심만', '제자리에서', '끝을 축으로'][i] : t, x, A.y0 + (small ? 18 : 44), small ? 13 : fs, {w: 600, c, halo: 0}); pen.text(g, v, x, h - (small ? 34 : 76), small ? 18 : 28, {w: 700, c, halo: 0}); if (!small) pen.text(g, ['1.2 × 0.5²', '1.2 × 1² ÷ 12', 'kg·m²'][i], x, h - 48, 15, {c: GREY, halo: 0});
          if (i < 2) pen.text(g, i ? '=' : '+', A.x0 + pw * (i + 1), small ? h - 34 : h - 76, small ? 20 : 32, {w: 700, c: C.ink});
        });
        return;
      }
      if (ui.curve || ui.free) {
        const q = bench(m), t = still ? 9 : m.t % 7, d = ui.curve ? (t < 5.6 ? .5 * ease((t - .7) / 2.6) : .5) : s.d, S = {M: ui.curve ? 1.2 : s.M, d};
        /* 위: 막대와 축 */
        plank(g, q.x - q.z / 2, q.x + q.z / 2, q.y, small ? 13 : 24); cmDot(g, q.x, q.y, small ? 5 : 9);
        const X = q.x - d * q.z; if (d > .03) { const v = q.y + (small ? 17 : 32); pen.span(g, X, v, q.x, v, C.blue, small ? 2 : 3.4, small ? 4 : 6); pen.chip(g, `${num(d, 2)} m`, (X + q.x) / 2, v + (small ? 14 : 24), fs, {c: C.blue, W: w}); }
        pen.line(g, [[X, q.y - (small ? 15 : 30)], [X, q.y + (small ? 11 : 20)]], '#4d5a66', small ? 3 : 5); if (!ui.k) pin(g, X, q.y, small ? 6 : 11);
        curl(g, X, q.y, small ? 19 : 36, -2.5, -.65, TURN, small ? 2.6 : 4.4);
        if (!small) pen.text(g, '질량중심', q.x + (d < .13 ? 74 : 0), q.y - 28, 15, {c: INER, w: 600});
        /* 아래: 축의 자리에 따른 회전 관성 */
        const x0 = q.x - q.z / 2, y1 = h - (small ? 13 : 38), y0 = q.y + (small ? 50 : 96), hi = max(.42, (S.M / 12 + S.M * .25) * 1.05), Y = v => y1 - (y1 - y0) * v / hi, Q = p => x0 + p * q.z, L = Array.from({length: 51}, (_, i) => i / 50), F = p => Ic(S) + S.M * (p - .5) ** 2;
        pen.area(g, [...L.map(p => [Q(p), Y(F(p))]), [Q(1), Y(Ic(S))], [Q(0), Y(Ic(S))]], 'rgba(31,127,76,.16)'); pen.box(g, Q(0), Y(Ic(S)), q.z, y1 - Y(Ic(S)), 0, 'rgba(201,143,30,.28)');
        pen.line(g, L.map(p => [Q(p), Y(F(p))]), INER, small ? 2.2 : 3.6); pen.line(g, [[Q(0), y1], [Q(1), y1]], '#8b97a2', 1.8);
        const bw = small ? 13 : 24, X1 = Q(.5 - d); pen.box(g, X1 - bw / 2, Y(Ic(S)), bw, y1 - Y(Ic(S)), 2, CEN); pen.box(g, X1 - bw / 2, Y(F(.5 - d)), bw, Y(Ic(S)) - Y(F(.5 - d)), 2, ORB); pen.dot(g, X1, Y(F(.5 - d)), small ? 5 : 8, INER); pen.line(g, [[X1, q.y + (small ? 11 : 20)], [X1, Y(F(.5 - d))]], 'rgba(77,90,102,.35)', 1.4, [3, 4]);
        const tx = X1 + bw / 2 + (small ? 6 : 12); pen.text(g, trim(F(.5 - d), 4), X1 + (d < .06 ? 0 : small ? 10 : 18), Y(F(.5 - d)) - (d < .06 ? 2 : 1) * (small ? 7 : 12), small ? 14 : 20, {al: d < .06 ? 'center' : 'left', c: INER, w: 700}); const lf = X1 - Q(0) > (small ? 54 : 76); if (Md(S) > .1 * hi) pen.text(g, trim(Md(S), 4), lf ? X1 - bw / 2 - (small ? 6 : 12) : tx, (Y(Ic(S)) + Y(F(.5 - d))) / 2 + (lf ? 0 : small ? 4 : 8), small ? 13 : 16, {al: lf ? 'right' : 'left', c: ORB, w: 600}); if (y1 - Y(Ic(S)) > (small ? 13 : 20)) pen.text(g, trim(Ic(S), 4), tx, (Y(Ic(S)) + y1) / 2, small ? 13 : 16, {al: 'left', c: CENT, w: 600});
        for (const k of axis.knobs(m)) pen.knob(g, k.x, k.y, C.blue, 'x', m.hot || m.hold, small ? 11 : 14);
      }
    },
  };
  const bench = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0; return {x: A.x0 + W * .5, y: A.y0 + H * (small ? .11 : .15) + (small ? 4 : 12), z: min(W * .78, small ? 300 : 620)}; };
  /* 방망이. (x, y) 는 손, g0 은 끝에서 손까지, a 는 돌아간 각 */
  const bat = (g, x, y, z, g0, a, al = 1) => at(g, x, y, z, a, () => {
    g.globalAlpha = al; g.translate(-g0, 0);
    g.beginPath(); g.moveTo(.02, -.013); g.lineTo(.3, -.015); g.quadraticCurveTo(.5, -.022, .58, -.032); g.lineTo(.79, -.034); g.quadraticCurveTo(.842, -.03, .842, 0); g.quadraticCurveTo(.842, .03, .79, .034); g.lineTo(.58, .032); g.quadraticCurveTo(.5, .022, .3, .015); g.lineTo(.02, .013); g.closePath();
    const s = g.createLinearGradient(0, -.034, 0, .034); s.addColorStop(0, '#f1cf9b'); s.addColorStop(.5, '#d8a562'); s.addColorStop(1, '#a8743a'); g.fillStyle = s; g.fill();
    pen.box(g, 0, -.027, .022, .054, .012, '#b98244'); pen.box(g, .025, -.0145, .22, .029, .005, '#3b4754'); for (let i = 0; i < 9; i++) pen.line(g, [[.03 + i * .024, -.0145], [.045 + i * .024, .0145]], '#5d6b77', .003); pen.box(g, .62, -.02, .1, .04, .004, 'rgba(120,70,25,.35)');
  });
  const fist = (g, x, y, z, a) => at(g, x, y, z, a, () => { for (const d of [-.045, .045]) { pen.box(g, d - .042, -.04, .084, .08, .03, '#e9b98f'); for (let i = 0; i < 4; i++) pen.line(g, [[d - .03 + i * .02, -.034], [d - .03 + i * .02, .012]], 'rgba(150,95,55,.45)', .004); pen.box(g, d - .042, .02, .084, .03, .012, '#d9a479'); } });
  const bats = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, pw = W / 2, z = min(pw * .68, H * .84) / .8, T = 1.5, t = still ? 1 : clamp((m.t % 4.4 - .7) / T, 0, 1), y = A.y0 + H * (small ? .86 : .82);
    pen.fade(g, 0, 0, w, h, '#e3efdf', '#f3f7ec'); for (let i = 0; i < 12; i++) if (i % 2) pen.box(g, A.x0 + W * i / 12, 0, W / 12, h, 0, 'rgba(255,255,255,.35)'); veil(g, m, h, '251,252,250');
    [[.05, '끝까지 길게 잡기', FART, FAR], [.15, '10 cm 짧게 잡기', NEAR, NEAR]].forEach(([g0, n, c, cc], i) => {
      const x = A.x0 + pw * i + (pw - .8 * z) * (i ? .72 : .5) + (small ? 4 : 0), I = M.bat(g0), all = 1.75 * M.bat(.05) / I, a0 = -.12, a = a0 - all * .72 * t * t;
      g.save(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, (M.BAT.L - g0) * z, a0, a, true); g.closePath(); g.fillStyle = i ? 'rgba(35,96,196,.13)' : 'rgba(217,100,12,.13)'; g.fill(); g.restore();
      for (const k of [.25, .5, .75]) if (t > k) bat(g, x, y, z, g0, a0 - all * .72 * k * k, .16);
      bat(g, x, y, z, g0, a); fist(g, x, y, z, a);
      const q = [x + cos(a) * (M.BAT.cm - g0) * z, y + sin(a) * (M.BAT.cm - g0) * z]; cmDot(g, ...q, small ? 4.5 : 8);
      pen.chip(g, small ? ['길게 잡기', '10 cm 짧게'][i] : n, A.x0 + pw * (i + .5), A.y0 + (small ? 12 : 30), fs, {c, W: w}); pen.chip(g, small ? `${num(I, 3)}` : `${num(I, 3)} kg·m²`, A.x0 + pw * (i + (small ? .66 : .62)), h - (small ? 13 : 30), small ? 14 : 18, {c: INER, W: w});
    });
    pen.line(g, [[A.x0 + pw, A.y0 + 20], [A.x0 + pw, h - 20]], 'rgba(90,110,90,.25)', 1.5);
    if (!small) pen.text(g, '위에서 본 모형 방망이', w - 26, A.y0 + 66, 14, {al: 'right', c: C.soft});
  };
  /* 경첩 문: 비스듬히 본 문이 열린다 */
  const door = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.door === 2, dh = H * .74, dw = dh * .5, x = A.x0 + W * (small ? .26 : .3), y1 = A.y0 + H * .9, y0 = y1 - dh, a = on ? (still ? .7 : .75 + .5 * sin(m.t * 1.1 - 1.2)) : .55, c = cos(a), s = sin(a) * .26, e = dw * c, k = sin(a) * dh * .07;
    pen.fade(g, 0, 0, w, y1 - 6, '#eef0f6', '#f7f5f1'); pen.fade(g, 0, y1 - 6, w, h - y1 + 6, '#d6bb95', '#e8d6ba'); pen.box(g, A.x0 - 40, y1 - 14, W + 60, 9, 0, '#fff');
    /* 문틀과 문 안쪽 */
    const f = small ? 6 : 13; pen.box(g, x - f, y0 - f, dw + 2 * f, dh + f, 2, '#b58a5c'); pen.fade(g, x, y0, dw, dh, '#c9dcec', '#e4ecf2'); pen.box(g, x, y1 - dh * .16, dw, dh * .16, 0, '#cbb08a');
    veil(g, m, h, '251,251,252');
    /* 열린 문: 경첩 쪽(왼쪽)이 붙어 있고 끝이 앞으로 나온다 */
    const Q = (u, v) => [x + e * u, mix(y0 - k * u, y1 + k * u, v)];
    pen.area(g, [Q(0, 1), Q(1, 1), [x + e + 12, y1 + k + (small ? 5 : 10)], [x, y1 + 5]], 'rgba(90,65,35,.2)');
    pen.area(g, [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1)], '#c9945c'); pen.area(g, [Q(1, 0), [Q(1, 0)[0] + sin(a) * (small ? 4 : 9), Q(1, 0)[1]], [Q(1, 1)[0] + sin(a) * (small ? 4 : 9), Q(1, 1)[1]], Q(1, 1)], '#94652f');
    for (const [p, q] of [[.1, .46], [.55, .92]]) { pen.area(g, [Q(.14, p), Q(.86, p), Q(.86, q), Q(.14, q)], '#b57f48'); pen.area(g, [Q(.2, p + .025), Q(.8, p + .025), Q(.8, q - .025), Q(.2, q - .025)], '#d3a26c'); }
    pen.dot(g, ...Q(.93, .51), small ? 3.4 : 7, '#f0d27a'); for (const v of [.12, .5, .88]) pen.box(g, x - (small ? 2.5 : 5), mix(y0, y1, v) - (small ? 5 : 11), small ? 5 : 10, small ? 10 : 22, 2, '#6b7884');
    pen.line(g, [[x, y0 - (small ? 10 : 22)], [x, y1 + (small ? 8 : 18)]], C.blue, small ? 1.8 : 3, [7, 5]); pen.line(g, [Q(.5, -.03), Q(.5, 1.03)], INER, small ? 1.6 : 2.4, [4, 5]);
    cmDot(g, ...Q(.5, .5), small ? 5 : 9); const n = [Q(0, 1.06), Q(.5, 1.06)]; pen.span(g, x, y1 + (small ? 9 : 20), Q(.5, 1)[0], y1 + (small ? 9 : 20), C.blue, small ? 2 : 3, small ? 3 : 6);
    const X = A.x0 + W * (small ? .76 : .74), px = small ? 13.5 : 17, Y = A.y0 + H * (small ? .3 : .3), gap = small ? 34 : 62;
    pen.chip(g, '12 kg, 폭 1 m', X, Y - gap * .55, fs, {c: MASS, W: w}); pen.chip(g, '가운데 축 1 kg·m²', X, Y + gap * .45, fs, {c: CENT, W: w});
    if (on) { pen.chip(g, '12 × 0.5² = 3', X, Y + gap * 1.45, fs, {c: ORB, W: w}); pen.chip(g, '더하면 4 kg·m²', X, Y + gap * 2.5, px, {c: INER, W: w}); } else pen.chip(g, '경첩 축 ?', X, Y + gap * 1.45, px, {c: C.blue, W: w});
  };
  /* 망치: 두 자리에서 잡고 흔든다 */
  const hammer = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.hammer === 2, z = min(W * .3 / .3, H * .56 / .3) * (small ? .92 : 1);
    pen.fade(g, 0, 0, w, h, '#f1eee8', '#faf8f4');
    pen.box(g, A.x0 - 80, h - (small ? 26 : 56), W + 100, 80, 0, '#d8b98c'); pen.box(g, A.x0 - 80, h - (small ? 26 : 56), W + 100, small ? 3 : 6, 0, '#c09a68'); veil(g, m, h, '252,251,250');
    [[.27, .03, 'A', FART], [.73, M.HAM.at - .035, 'B', NEAR]].forEach(([k, a, n, c], i) => {
      const I = M.hammer(a), x = A.x0 + W * k, y = A.y0 + H * (small ? .47 : .47) + (i ? -.02 : .13) * z, w0 = i ? 2.6 : .85, b = on && !still ? (i ? .9 : .32) * sin(m.t * w0 * 3) : i ? .22 : .12;
      at(g, x, y, z, b, () => {
        g.translate(0, a);
        pen.box(g, -.0135, -.27, .027, .27, .011, '#c98f52'); pen.box(g, -.0135, -.27, .009, .27, .005, '#e3b680'); pen.box(g, -.016, -.1, .032, .1, .013, '#3f6fb5');
        pen.box(g, -.062, -.308, .124, .046, .008, '#5d6b77'); pen.box(g, -.062, -.308, .124, .015, .008, '#93a1ad'); pen.box(g, -.078, -.313, .024, .056, .007, '#77858f'); pen.area(g, [[.06, -.306], [.105, -.292], [.108, -.284], [.06, -.266]], '#77858f');
      });
      const c0 = M.hamCm - a, p = [x + sin(b) * c0 * z, y - cos(b) * c0 * z];
      at(g, x, y, z, b, () => { pen.box(g, -.04, -.036, .08, .072, .028, '#e9b98f'); for (let j = 0; j < 4; j++) pen.line(g, [[-.036, -.026 + j * .0175], [.022, -.026 + j * .0175]], 'rgba(150,95,55,.45)', .003); pen.box(g, .018, -.03, .02, .05, .01, '#d9a479'); });
      if (on) { pen.line(g, [[x, y], p], INER, small ? 2 : 3); cmDot(g, ...p, small ? 5 : 9); }
      pen.chip(g, n, x - (small ? 44 : 84), y, small ? 15 : 22, {c}); if (on) pen.chip(g, i ? '1배' : `약 ${num(M.hammer(.03) / M.hammer(M.HAM.at - .035))}배`, x, h - (small ? 13 : 28), small ? 14 : 18, {c: INER, W: w});
    });
    if (on) pen.text(g, small ? '회전 관성' : '손을 축으로 한 회전 관성', A.x0 + W * .5, h - (small ? 13 : 28), small ? 13 : 16, {c: GREY, w: 600});
  };

  Flow.add('G1-06', {parts: [weights, axis]});
})();
