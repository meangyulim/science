/* III1-05 생활 속 굴절: 뜨거운 도로의 신기루 · 얕아 보이는 물 · 낮과 밤의 소리. 계산은 III1-05-model.js
   파동은 느린 쪽으로 휘고, 눈은 들어온 방향을 거꾸로 곧게 잇는다. 휘는 정도는 크게 과장해 그린다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.III1_05;
  const {min, max, abs, round, floor, PI, cos, sin, tan, hypot, atan2, sign} = Math, RAD = PI / 180;
  const TOP = C.blue, GND = C.orange, GNDT = C.orangeT, BEND = C.plum, SEE = C.green;
  const deg = v => num(v) + '°', cel = v => num(v) + ' °C';

  /* ── 그림 도구 ── */
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const arc = (g, x, y, r, a, b, c, w = 3) => { g.beginPath(); g.arc(x, y, r, min(a, b), max(a, b)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.stroke(); };
  const halo = (g, p, c, w, dash) => { pen.line(g, p, 'rgba(255,255,255,.8)', w + 3.5); pen.line(g, p, c, w, dash); };
  /* 글이 놓이는 왼쪽은 옅게 */
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  /* 옆에서 본 사람. (x, y) 는 발, H 는 키, d 는 보는 쪽 */
  const folk = (g, x, y, H, d, c, hear) => {
    g.save();
    g.translate(x, y);
    g.scale(H / 100 * d, H / 100);
    oval(g, 0, 0, 17, 3.4, 'rgba(30,40,50,.2)');
    pen.line(g, [[-4, -44], [-6, -3], [1, -2]], '#34465a', 8);
    pen.line(g, [[4, -44], [6, -3], [13, -2]], '#40566d', 8);
    pen.box(g, -11, -79, 22, 40, 9, c);
    pen.line(g, hear ? [[0, -72], [12, -72], [7, -87]] : [[0, -72], [3, -54], [6, -42]], 'rgba(20,30,45,.28)', 7);
    pen.line(g, hear ? [[0, -72], [12, -72], [7, -87]] : [[0, -72], [3, -54], [6, -42]], '#efc7a2', 5);
    pen.box(g, -4, -86, 8, 10, 2, '#e5b78f');
    pen.dot(g, 1, -91, 9.4, '#efc7a2');
    pen.area(g, [[10, -92.5], [12.6, -89], [9.6, -88]], '#efc7a2');
    g.beginPath(); g.arc(0, -92.4, 10, PI * .72, PI * 1.86); g.closePath(); g.fillStyle = '#4b382c'; g.fill();
    pen.dot(g, 6.4, -91, 1.5, '#26313b');
    g.restore();
  };
  const tree = (g, x, y, H) => {
    g.save();
    g.translate(x, y);
    g.scale(H / 100, H / 100);
    pen.area(g, [[-4.5, 0], [-2.6, -48], [2.6, -48], [5, 0]], '#7a5638');
    pen.line(g, [[0, -34], [11, -50]], '#7a5638', 2.6);
    for (const [a, b, r, c] of [[-15, -53, 15, '#3f8a4d'], [15, -54, 15, '#3a8248'], [0, -48, 14, '#377c45'], [-8, -70, 17, '#4a9a58'], [10, -72, 16, '#459353'], [0, -85, 15, '#57a765']]) pen.dot(g, a, b, r, c);
    for (const [a, b, r] of [[-11, -76, 6], [4, -90, 5], [14, -77, 4], [-18, -58, 4]]) pen.dot(g, a, b, r, 'rgba(255,255,255,.2)');
    g.restore();
  };
  const boat = (g, x, y, H) => {
    g.save();
    g.translate(x, y);
    g.scale(H / 100, H / 100);
    pen.area(g, [[-88, -30], [84, -34], [66, 0], [-74, 0]], '#2f4a68');
    pen.area(g, [[-80, -10], [73, -12], [66, 0], [-74, 0]], '#b8402f');
    pen.box(g, -58, -58, 74, 28, 3, '#f3f6f8');
    pen.box(g, -46, -78, 44, 21, 3, '#fff');
    pen.box(g, 24, -70, 15, 38, 2, '#d9640c');
    pen.box(g, 24, -70, 15, 7, 2, '#33414e');
    for (let i = 0; i < 5; i++) pen.box(g, -52 + i * 13, -50, 7, 7, 1.5, '#7fa8c6');
    for (let i = 0; i < 3; i++) pen.box(g, -41 + i * 13, -72, 8, 7, 1.5, '#7fa8c6');
    pen.line(g, [[-24, -78], [-24, -100]], '#5f7080', 2.4);
    g.restore();
  };
  /* 온도계: 막대의 높이가 기온 */
  const thermo = (g, x, y, T, c, z, t, side) => {
    const H = 44 * z, k = clamp((T + 10) / 75, .06, 1);
    pen.box(g, x - 5.5 * z, y - H, 11 * z, H + 3 * z, 5.5 * z, '#fff');
    g.beginPath(); g.roundRect(x - 5.5 * z, y - H, 11 * z, H + 3 * z, 5.5 * z); g.strokeStyle = '#93a3b0'; g.lineWidth = 1.3; g.stroke();
    pen.dot(g, x, y + 3 * z, 8 * z, '#fff');
    g.beginPath(); g.arc(x, y + 3 * z, 8 * z, 0, 7); g.stroke();
    pen.dot(g, x, y + 3 * z, 5.8 * z, c);
    pen.box(g, x - 2 * z, y - H * k * .92, 4 * z, H * k * .92 + 2, 2 * z, c);
    if (t) pen.text(g, t, x + side * 13 * z, y - H * .45, z < .8 ? 13 : 15, {al: side < 0 ? 'right' : 'left', c, w: 600});
  };
  /* 길을 따라가는 파면 조각: 두 끝의 화살표 길이가 그 높이에서의 빠르기 */
  const slice = (g, pr, ray, tau, X, Y, U, m, L) => {
    const p = M.at(ray, tau);
    if (!p) return;
    const nx = -sin(p.p), ny = cos(p.p), up = ny < 0 ? -1 : 1, e = [1, -1].map(q => [p.x + q * up * nx * L, max(.001, p.y + q * up * ny * L)]), z = m.small ? .62 : 1;
    const v0 = pr.v((e[0][1] + e[1][1]) / 2), P = e.map(q => [X(q[0]), Y(q[1])]);
    halo(g, P, C.ink, m.small ? 3.5 : 5);
    e.forEach((q, i) => {
      const l = 40 * z * clamp(1 + (pr.v(q[1]) / v0 - 1) * 2.4, .35, 1.9), a = P[i][0] + cos(p.p) * l, b = P[i][1] - sin(p.p) * l;
      pen.arrow(g, ...P[i], a, b, i ? GND : TOP, m.small ? 3 : 4.4);
      pen.dot(g, ...P[i], m.small ? 3.4 : 5, i ? GND : TOP);
    });
  };

  /* ── 1. 뜨거운 도로와 차가운 바다 ── */
  const EYE = {x: .07, y: .12}, EYE2 = {x: .07, y: .08}, FARX = .86, TREE = .205, SHIP = .105, ENOUGH = 13;
  const airR = s => (s.Tg < s.Tt ? M.layered(s.Tg, s.Tt, {shape: 'lin', H: .4, K: .006, V0: .24, Tref: s.Tt}) : M.layered(s.Tg, s.Tt, {shape: 'exp', delta: .03, K: .012, V0: .24, Tref: s.Tt}));
  const isSea = s => s.Tg < s.Tt - .5;
  const memo = new Map();
  /* 물체의 두 높이에서 눈에 닿는 빛길. [{y, ray, image, all}] */
  const paths = s => {
    const key = s.Tg + ',' + s.Tt;
    if (memo.has(key)) return memo.get(key);
    const sea = isSea(s), pr = airR(s), eye = sea ? EYE2 : EYE, ys = sea ? [SHIP * .97, .012] : [TREE - .004, .168];
    const L = ys.map(y => { const r = M.mirage(pr, {x: FARX, y}, eye, sea ? {lo: -12, hi: 45, M: 60, ds: .005} : {lo: -45, hi: 12, M: 76, ds: .005}); return {y, best: r.best, all: r.all}; });
    if (memo.size > 60) memo.clear();
    const o = {pr, eye, sea, L, on: L.every(q => q.best && (sea ? q.best.image.y > q.y + .02 : q.best.image.y < -.02))};
    memo.set(key, o);
    return o;
  };
  const diffL = s => M.airLight(s.Tg) - M.airLight(s.Tt);
  const side = d => (d > .05 ? '위로' : d < -.05 ? '아래로' : '곧게');
  const kms = v => round(v).toLocaleString('en-US');
  /* 바닥 줄과 진짜 물체(회색), 보이는 자리(초록) */
  const seePic = (g, w, h, m) => {
    const d = m.s.Tg - m.s.Tt, x = w * .62, y = h * .5, a = y - h * .2, b = d >= ENOUGH ? y + h * .32 : d <= -5 ? y - h * .38 : a;
    pen.line(g, [[8, y], [w - 8, y]], '#b9c5ce', 2.4);
    pen.line(g, [[14, y - h * .16], [x, b]], SEE, 2, [5, 4]);
    pen.dot(g, 14, y - h * .16, 3.6, C.soft);
    if (b !== a) pen.dot(g, x, a, 5, '#b9c5ce');
    pen.dot(g, x, b, 6, SEE);
  };
  const road = {
    k: '도로', nick: '도로의 신기루', s: {Tg: 50, Tt: 25}, b: {Tg: 50, Tt: 25}, act: 'Tg', cols: '1.05fr 1.05fr 1.15fr 1.05fr',
    n: {
      Tt: {i: 1, at: [0, 0], n: '위쪽 공기의 온도', u: '°C', min: 0, max: 40, step: 1, c: TOP, tag: () => ''},
      Tg: {i: 1, at: [0, 1], n: '바닥 바로 위의 온도', u: '°C', min: 0, max: 60, step: 1, c: GND, t: GNDT, tag: () => ''},
      vt: {at: [1, 0], n: '위쪽 빛의 빠르기', u: 'km/s', c: TOP, f: s => M.airLight(s.Tt), fmt: kms, lo: () => 299702, hi: () => 299723, tag: () => '', e: s => `진공보다 ${num(299792.458 - M.airLight(s.Tt))} km/s 느려요`, plain: 1},
      vg: {at: [1, 1], n: '바닥 위 빛의 빠르기', u: 'km/s', c: GND, t: GNDT, f: s => M.airLight(s.Tg), fmt: kms, lo: () => 299702, hi: () => 299723, tag: () => '', e: s => `진공보다 ${num(299792.458 - M.airLight(s.Tg))} km/s 느려요`, plain: 1},
      bend: {at: [2, .5], n: '빛이 휘는 쪽', c: BEND, f: diffL, fmt: side, lo: () => -13, hi: () => 13, tag: () => '', e: s => (abs(diffL(s)) < .05 ? '두 곳의 빠르기가 같아요' : `${diffL(s) > 0 ? '위쪽' : '바닥 쪽'}이 ${num(abs(diffL(s)), 1)} km/s 느려서`)},
      see: {at: [3, .5], n: '물체가 보이는 곳', c: SEE, pic: seePic, tag: () => '', f: s => (s.Tg - s.Tt >= ENOUGH ? -1 : s.Tg - s.Tt <= -5 ? 1 : 0), fmt: v => (v < 0 ? '길 아래' : v > 0 ? '공중' : '제자리'), e: s => (s.Tg - s.Tt >= ENOUGH || s.Tg - s.Tt <= -5 ? '들어온 방향을 곧게 이은 자리' : '거의 곧게 와요')},
    },
    l: [['Tt', 'vt', '찬 공기에서 느려요'], ['Tg', 'vg', '더운 공기에서 빨라요'], ['vt', 'bend'], ['vg', 'bend'], ['bend', 'see', '눈은 곧게 거슬러 봐요']],
    enter(m, st) { m.mem.t = 0; m.mem.go = 0; },
    steps: [
      {
        k: '예상', h: '더운 날, 멀리 있는 도로가<br>젖은 것처럼 보여요', p: '물 같은 곳에 나무가 거꾸로 비치고, 그 앞에 고깔이 서 있어요. 고깔까지 가 보면 무엇이 있을까요?',
        s: {Tg: 50, Tt: 25}, show: [], ui: {drive: 1}, ask: ['물웅덩이', '마른 도로'], ok: 1,
        a: {
          h: '고깔 둘레는 말라 있어요.<br>물은 더 멀리 달아났어요', show: [], ui: {drive: 1, go: 1}, enter: m => { m.mem.go = still ? 1 : 0; },
          p: ['물웅덩이처럼 보였지만 다가가 보니 마른 도로예요. 물이 없는데 왜 나무가 비쳐 보였을까요?', '맞아요. 다가가 보니 마른 도로예요. 물이 없는데 왜 나무가 비쳐 보였을까요?'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '휘는 빛', h: '뜨거운 길 위에서<br>빛이 위로 휘어요', p: '빛은 더운 공기에서 아주 조금 더 빨라요. 파면의 아래쪽 끝이 앞질러 가니 빛은 느린 위쪽으로 돌아요. 실제로는 아주 조금 휘지만 크게 그렸어요.',
        s: {Tg: 50, Tt: 25}, show: ['vt', 'vg', 'bend'], ui: {ray: 1, slice: 1, tm: 1},
      },
      {
        k: '거슬러 보기', h: '눈은 빛이<br>곧게 왔다고 여겨요', p: '들어온 방향을 거꾸로 곧게 이으면 길 아래에 닿아요. 그래서 나무 꼭대기가 길 아래에 있는 것처럼 보여요.',
        s: {Tg: 50, Tt: 25}, lit: ['bend', 'see'], ui: {ray: 1, back: 1, one: 1},
      },
      {
        k: '거꾸로 선 상', h: '높은 곳에서 온 빛일수록<br>더 아래로 이어져요', p: '그래서 나무가 거꾸로 서 보여요. 물웅덩이처럼 보이는 것은 하늘에서 온 빛이에요. 물이 아니라 <b>하늘이 비친 것</b>이지요.',
        s: {Tg: 50, Tt: 25}, lit: ['bend', 'see'], ui: {ray: 1, back: 1, img: 1, wet: 1},
      },
      {
        k: '바꿔 보기', free: 1,
        h: ({s}) => { const d = s.Tg - s.Tt; return abs(d) < .5 ? '온도가 고르면<br>빛은 곧게 가요' : d >= ENOUGH ? '바닥이 더 뜨거우면<br>길 아래에 거꾸로 보여요' : d > 0 ? '조금 휘지만<br>신기루가 보일 만큼은 아니에요' : d <= -5 ? '바닥이 더 차가우면<br>공중에 떠 보여요' : '바닥 쪽으로 조금 휘어요'; },
        p: '바닥과 위쪽의 온도를 바꿔 보세요. 바닥이 더 차가워지면 바다와 배로 바꿔 보여 줘요. 어느 때든 빛은 느린 쪽, 차가운 쪽으로 휘어요.', ui: {ray: 1, back: 1, img: 1, tm: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '차가운 바다 위에서는<br>먼 배가 어디에 보일까요?', p: '바다 바로 위의 공기는 5 °C, 위쪽 공기는 25 °C예요. 도로와는 반대로 바닥 쪽이 더 차가워요.',
            s: {Tg: 5, Tt: 25}, show: ['vt', 'vg'], fix: 1, ui: {tm: 1}, ask: ['바다 아래', '공중', '제자리'], ok: 1, after: {ray: 1, back: 1, img: 1},
            yes: '맞았어요.<br>배가 공중에 떠 보여요', yp: '바다 가까이의 찬 공기에서 빛이 느려요. 위로 가던 빛이 아래로 휘어 눈에 들어오고, 눈은 그 방향을 곧게 이은 위쪽에 배가 있다고 느껴요.',
            why: ['뜨거운 도로에서는 바닥 쪽이 빨랐어요. 이번에는 어느 쪽이 느린지 두 빠르기를 견줘 보세요.', '', '두 곳의 빠르기가 다르면 빛은 곧게 오지 않아요.'],
          },
          {
            h: '신기루가 생기지 않게<br>바닥의 온도를 맞춰 보세요', p: '위쪽 공기는 30 °C예요. 빛이 위로도 아래로도 휘지 않고 곧게 가야 해요.',
            s: {Tg: 55, Tt: 30}, show: [], fix: ['Tt'], ui: {tm: 1, dry: 1}, btn: '이제 곧게 가요', ok: m => abs(m.s.Tg - m.s.Tt) < .5, after: {ray: 1, back: 1, img: 1, dry: 0},
            yes: '맞았어요. 온도가 같으면<br>빛의 빠르기도 같아요', yp: '파면의 위쪽과 아래쪽이 나란히 나아가니 돌지 않아요. 보이는 자리도 실제 자리 그대로예요.',
            no: m => (m.s.Tg > m.s.Tt ? '바닥 쪽 공기가 더 더워요. 파면의 아래쪽 끝이 앞질러 가서 위로 휘어요.' : '바닥 쪽 공기가 더 차가워요. 파면의 아래쪽 끝이 뒤처져서 아래로 휘어요.'),
          },
        ],
      },
    ],
    tick(m, e) { const q = m.mem; q.t = (q.t || 0) + e; if (m.ui.go) q.go = min(1, (q.go || 0) + e / 3.4); },
    draw(g, w, h, m) {
      if (m.ui.drive) return drive(g, w, h, m);
      const {s, ui, small, fs, A} = m, sea = isSea(s), W = w - A.x0 - (small ? 0 : 36), U = W / (small ? .95 : .96), ox = A.x0 + (small ? 0 : 34), yb = (small ? 8 : A.y0) + .25 * U, X = x => ox + x * U, Y = y => yb - y * U;
      const P = paths(s), hotK = clamp((s.Tg - s.Tt) / 30, -1, 1), t = m.mem.t || 0;
      /* 하늘과 바닥 */
      pen.fade(g, 0, 0, w, yb, '#dbeaf6', sea ? '#eaf3f9' : '#f8f4ec');
      const H = (sea ? .3 : .12) * U, c = hotK > 0 ? '226,110,30' : '40,110,190', a = abs(hotK) * (sea ? .3 : .42), q = g.createLinearGradient(0, yb - H, 0, yb);
      q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(1, `rgba(${c},${a})`);
      g.fillStyle = q; g.fillRect(0, yb - H, w, H);
      if (sea) {
        pen.fade(g, 0, yb, w, h - yb, '#8fc1e2', '#5c97c4');
        for (let j = 0; j < 5; j++) for (let i = 0; i < 16; i++) { const x = A.x0 + ((i * 97 + j * 53) % 100) / 100 * (w - A.x0), y = yb + 8 + j * (h - yb) / 5; pen.line(g, [[x, y], [x + (small ? 12 : 26), y]], 'rgba(255,255,255,.3)', 2); }
        pen.area(g, [[X(-.1), h], [X(-.1), Y(.004)], [X(.115), Y(.004)], [X(.19), Y(-.05)], [X(.23), h]], '#e2cfa2');
        pen.line(g, [[X(-.1), Y(.004)], [X(.115), Y(.004)], [X(.19), Y(-.05)]], '#cdb682', 3);
      } else {
        pen.fade(g, 0, yb, w, h - yb, '#eadfc8', '#dccdae');
        for (let i = 0; i < (small ? 60 : 150); i++) pen.dot(g, A.x0 + (i * 7919 % 1009) / 1009 * (w - A.x0), yb + 26 + (i * 6101 % 997) / 997 * (h - yb), i % 4 ? 1.4 : 2.6, 'rgba(140,116,76,.25)');
        pen.fade(g, 0, yb, w, small ? 9 : 17, '#5f676e', '#858c92');
        for (let i = 0; i < 9 && hotK > .1; i++) { const x = X(.16 + i * .085), p = []; for (let j = 0; j <= 10; j++) p.push([x + sin(j * .9 + t * 3 + i) * (small ? 1.6 : 3), yb - 4 - j * (small ? 2 : 4)]); pen.line(g, p, `rgba(230,120,40,${.4 * hotK})`, small ? 1.4 : 2); }
      }
      const eye = P.eye, obj = X(FARX), show = ui.img && P.on;
      /* 보이는 상 */
      if (show) {
        const [p, r] = P.L, k = (p.best.image.y - r.best.image.y) / (p.y - r.y), b0 = p.best.image.y - k * p.y;
        g.save();
        g.beginPath();
        if (sea) g.rect(0, 0, w, h); else g.rect(0, Y(b0 + k * .13), w, h);
        g.clip();
        g.globalAlpha = .62;
        g.translate(obj, Y(b0));
        g.scale(1, k);
        if (sea) boat(g, 0, 0, SHIP * U); else tree(g, 0, 0, TREE * U);
        g.restore();
        if (!sea) { const y = Y(b0 + k * .13) - 1, H = small ? 13 : 28, q = g.createLinearGradient(0, y, 0, y + H); q.addColorStop(0, 'rgba(230,219,195,1)'); q.addColorStop(1, 'rgba(230,219,195,0)'); g.fillStyle = q; g.fillRect(obj - .06 * U, y, .12 * U, H); }
      }
      if (sea) boat(g, obj, yb + 2, SHIP * U); else tree(g, obj, yb, TREE * U);
      veil(g, m, h, '248,250,252');
      folk(g, X(eye.x) - eye.y * U * .07, yb - (sea ? .004 * U : 0), eye.y * U / .91, 1, '#4f7fb5');
      const L = ui.one ? P.L.slice(0, 1) : P.L, E = [X(eye.x), Y(eye.y)];
      const cut = r => r.xs.map((x, i) => [x, r.ys[i]]).filter(v => v[0] >= eye.x - 1e-6).map(v => [X(v[0]), Y(v[1])]);
      if (ui.ray) {
        for (const o of L) {
          /* 곧장 오는 빛(위쪽)은 흐리게 */
          if (!sea) for (const z of o.all) if (z !== o.best || !P.on) pen.line(g, cut(z.ray), 'rgba(110,125,138,.55)', small ? 1.6 : 2.4);
          if (o.best && P.on) halo(g, cut(o.best.ray), BEND, small ? 2.6 : 4);
        }
        if (!P.on) for (const o of L.slice(0, 1)) if (o.best) halo(g, cut(o.best.ray), BEND, small ? 2.6 : 4);
      }
      if (ui.back && P.on) for (const o of L) pen.line(g, [E, [obj, Y(o.best.image.y)]], SEE, small ? 2 : 3, small ? [6, 5] : [10, 7]);
      if (ui.wet && P.on) {
        const o = P.L[0], x = eye.x + (FARX - eye.x) * eye.y / (eye.y - o.best.image.y);
        oval(g, X(x) + .035 * U, yb + (small ? 3 : 5), .075 * U, small ? 4 : 7, 'rgba(150,205,240,.95)');
        pen.chip(g, '젖어 보이는 곳', X(x) + .02 * U, yb + (small ? 24 : 38), fs, {c: '#1b6aa5', W: w});
      }
      if (ui.back && P.on) {
        const o = P.L[0], y = Y(o.best.image.y);
        if (ui.one) { pen.dot(g, obj, y, small ? 6 : 9, '#fff'); pen.dot(g, obj, y, small ? 4.4 : 6.6, SEE); pen.dot(g, obj, Y(o.y), small ? 6 : 9, '#fff'); pen.dot(g, obj, Y(o.y), small ? 4.4 : 6.6, BEND); }
        const lab = sea ? '보이는 배' : ui.one ? '여기 있다고 느껴요' : '보이는 나무';
        if (sea) pen.chip(g, lab, obj - SHIP * U * .95, y + (small ? 8 : 14), fs, {al: 'right', c: SEE, W: w});
        else pen.chip(g, lab, obj - (small ? 16 : 34), min(h - 18, y - (small ? 6 : 10)), fs, {al: 'right', c: SEE, W: w});
      }
      if (ui.slice && P.L[0].best) { const r = P.L[0].best.ray, T = r.ts.at(-1), tau = still ? T * .52 : (t * .62) % (T + .5); if (tau < T * .97) slice(g, P.pr, r, max(tau, .25), X, Y, U, m, small ? .03 : .026); }
      if (ui.tm) {
        const x = X(small ? .47 : .5), z = small ? .7 : 1;
        thermo(g, x, Y(.17), s.Tt, TOP, z, cel(s.Tt), 1);
        thermo(g, x, yb - 13 * z, s.Tg, GND, z, cel(s.Tg), 1);
      }
      if (ui.dry && !small) pen.chip(g, '빛의 길은 맞힌 뒤에 보여 줘요', X(.5), yb + 60, 15, {c: C.soft, W: w});
    },
  };
  /* 운전석에서 본 도로: 다가가도 젖은 곳은 늘 저만치 앞에 있다 */
  function drive(g, w, h, m) {
    const {A, small, fs, ui} = m, W = w - A.x0, vx = A.x0 + W * (small ? .5 : .52), y0 = small ? 0 : 40, hy = y0 + (h - y0) * .43, D = h - hy, bw = W * .46, go = ui.go ? m.mem.go : 0, ez = go < .5 ? 2 * go * go : 1 - (2 - 2 * go) ** 2 / 2, trav = ez * 6.4, t = m.mem.t || 0;
    const yz = z => hy + D / z, xz = (u, z) => vx + u * bw / z;
    pen.fade(g, 0, 0, w, hy, '#a9d2f0', '#f3f1e6');
    pen.fade(g, 0, hy, w, D, '#e6dcbe', '#cfbd8f');
    for (const [u, r, k] of [[-.8, .1, 1], [-.36, .07, .8], [.55, .12, 1.1], [.95, .08, .8]]) oval(g, vx + u * W * .5, hy + 2, W * r, D * .07 * k, '#a9bf97');
    /* 도로 */
    pen.area(g, [[xz(-1, .92), yz(.92)], [xz(-1, 40), yz(40)], [xz(1, 40), yz(40)], [xz(1, .92), yz(.92)]], '#7c848b');
    const hz = g.createLinearGradient(0, hy, 0, h); hz.addColorStop(0, 'rgba(238,226,200,.75)'); hz.addColorStop(.35, 'rgba(238,226,200,0)');
    g.fillStyle = hz; g.fillRect(A.x0, hy, W, D);
    for (const u of [-.93, .93]) pen.area(g, [[xz(u - .018, .92), yz(.92)], [xz(u - .018, 30), yz(30)], [xz(u + .018, 30), yz(30)], [xz(u + .018, .92), yz(.92)]], '#f4f4ef');
    for (let k = 0; k < 16; k++) { const z = .8 + (((k * 1.5 - trav) % 24) + 24) % 24; if (z < .85 || z > 22) continue; pen.area(g, [[xz(-.022, z), yz(z)], [xz(-.022, z + .7), yz(z + .7)], [xz(.022, z + .7), yz(z + .7)], [xz(.022, z), yz(z)]], '#f2d06a'); }
    /* 멀리 있는 나무와 젖어 보이는 곳 */
    const TH = D * .52, tx = vx + W * .012, a = yz(6.2), b = yz(24);
    for (const [u, k] of [[-.2, .62], [-.13, .74], [.17, .7], [.25, .56]]) tree(g, vx + u * W, hy + 2, TH * k);
    const edge = []; for (let i = 0; i <= 20; i++) edge.push([mix(xz(-.96, 6.2), xz(.96, 6.2), i / 20), a + sin(i * 1.7 + t * 2) * (small ? 1 : 1.8) + (i % 20 ? 0 : -2)]);
    g.save();
    g.beginPath(); g.moveTo(xz(-1, 24), b); edge.forEach(p => g.lineTo(...p)); g.lineTo(xz(1, 24), b); g.closePath(); g.clip();
    pen.fade(g, A.x0, b, W, a - b, '#d8ecf8', '#9fcdeb');
    g.globalAlpha = .7;
    for (const [x, k] of [[tx, 1]]) { g.save(); g.translate(x, hy + 3); g.scale(1, -.3); tree(g, 0, 0, TH * k); g.restore(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) pen.line(g, [[xz(-1, 7) , mix(b, a, .15 + i * .19) + sin(t * 2.4 + i * 2) * .8], [xz(1, 7), mix(b, a, .15 + i * .19) - sin(t * 2.4 + i * 2) * .8]], 'rgba(255,255,255,.5)', 1.2);
    g.restore();
    tree(g, tx, hy + 3, TH);
    /* 고깔 */
    const cz = 8 - trav, cx = xz(.36, cz), cy = yz(cz), s = D * .62 / cz;
    const cone = () => { pen.area(g, [[-.2, 0], [-.045, -1], [.045, -1], [.2, 0]].map(p => [p[0] * s, p[1] * s]), '#e8631b'); pen.area(g, [[-.133, -.43], [-.1, -.64], [.1, -.64], [.133, -.43]].map(p => [p[0] * s, p[1] * s]), '#fff'); pen.area(g, [[-.31, .05], [-.27, -.05], [.27, -.05], [.31, .05]].map(p => [p[0] * s, p[1] * s]), '#b94a10'); };
    if (cz > 5.6) { g.save(); g.globalAlpha = .4 * clamp((cz - 5.6) / 1.2, 0, 1); g.translate(cx, cy); g.scale(1, -.6); cone(); g.restore(); }
    oval(g, cx, cy + s * .03, s * .42, s * .07, 'rgba(30,35,40,.22)');
    g.save(); g.translate(cx, cy); cone(); g.restore();
    veil(g, m, h, '236,245,251');
    if (ui.go && go > .85) {
      pen.chip(g, '여기는 말라 있어요', cx - s * .5, cy - s * .2, fs, {al: 'right', W: w});
      pen.chip(g, '물은 아직 저 앞에', xz(1, 7) + (small ? 6 : 16), (a + b) / 2, fs, {al: 'left', c: '#1b6aa5', W: w});
    } else if (!ui.go) pen.chip(g, '젖은 것처럼 보여요', xz(1, 7) + (small ? 6 : 16), (a + b) / 2, fs, {al: 'left', c: '#1b6aa5', W: w});
  }

  /* ── 2. 물속 물고기, 빨대, 물속에서 본 새 ── */
  const NW = M.N_WATER, inWater = s => M.snell(1, NW, s.v);
  /* 물체에서 눈까지: 눈동자의 두 끝으로 드는 두 빛과 그것을 곧게 이은 자리 */
  const view = (O, nO, nE, v, L, dlt = 1.6) => {
    const E = M.placeEye(O, nO, nE, v, L), e1 = M.placeEye(O, nO, nE, v - dlt, L), e2 = M.placeEye(O, nO, nE, v + dlt, L), f = M.placeEye(O, nO, nE, v - .05, L), h = M.placeEye(O, nO, nE, v + .05, L), I = M.apparent(O, f, h, nO, nE);
    return {E, e: [e1, e2], I};
  };
  const depth = s => (s.v < .5 ? M.apparentNormal(s.h, NW, 1) : -view({x: 0, y: -s.h}, NW, 1, s.v, 1).I.y);
  const fish = (g, x, y, z, d = 1, ghost) => {
    g.save();
    g.translate(x, y);
    g.scale(z * d, z);
    g.globalAlpha *= ghost ? .6 : 1;
    pen.area(g, [[-20, 0], [-36, -12], [-31, 0], [-36, 12]], '#e0701c');
    pen.area(g, [[-6, -10], [2, -21], [12, -9]], '#e0701c');
    pen.area(g, [[-3, 9], [3, 18], [8, 8]], '#e0701c');
    g.beginPath(); g.moveTo(26, 0); g.quadraticCurveTo(12, -17, -8, -11); g.quadraticCurveTo(-18, -6, -24, 0); g.quadraticCurveTo(-18, 6, -8, 11); g.quadraticCurveTo(12, 17, 26, 0); g.fillStyle = '#f08a35'; g.fill();
    for (const a of [-9, 3]) { g.beginPath(); g.ellipse(a, 0, 2.6, 9.4, .1, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }
    pen.dot(g, 16, -3, 3.4, '#fff');
    pen.dot(g, 16.8, -3, 1.9, '#26313b');
    pen.line(g, [[24, 3], [19, 4.5]], '#b45310', 1.6);
    g.restore();
  };
  const bird = (g, x, y, z, t, ghost) => {
    const f = sin(t * 5) * 9;
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    g.globalAlpha *= ghost ? .55 : 1;
    pen.area(g, [[-2, -2], [-20, -20 - f], [-34, -17 - f * 1.3], [-14, -1]], '#5b6f82');
    pen.area(g, [[-18, 0], [-34, 5], [-32, -4]], '#46586a');
    oval(g, 0, 0, 20, 8, '#f4f7f9');
    oval(g, -3, 3, 15, 4.4, '#dbe3e9');
    pen.area(g, [[4, -3], [-6, -23 - f], [-20, -26 - f * 1.3], [-8, -1]], '#7d92a5');
    pen.dot(g, 19, -5, 6.6, '#f4f7f9');
    pen.area(g, [[24, -6], [34, -3], [24, -2]], '#e8961c');
    pen.dot(g, 21, -6.4, 1.6, '#26313b');
    g.restore();
  };
  /* 옆얼굴. 눈동자가 (x, y) 에 오고 a 쪽을 본다. diver 면 물안경 */
  const head = (g, x, y, a, z, diver) => {
    g.save();
    g.translate(x, y);
    if (cos(a) < 0) { g.scale(-1, 1); a = PI - a; }
    g.rotate(clamp(a, -1.2, 1.2) * .82);
    g.scale(z, z);
    g.beginPath(); g.moveTo(-31, 26); g.quadraticCurveTo(-48, 27, -51, 40); g.quadraticCurveTo(-52, 47, -45, 48); g.lineTo(-3, 48); g.quadraticCurveTo(3, 47, 2, 40); g.quadraticCurveTo(-1, 28, -14, 26); g.closePath(); g.fillStyle = diver ? '#26384a' : '#4f7fb5'; g.fill();
    pen.box(g, -31, 12, 18, 21, 7, diver ? '#33475c' : '#e2b48c');
    pen.dot(g, -15, 1, 21, '#efc7a2');
    pen.area(g, [[3, 1], [10, 9], [3, 11]], '#efc7a2');
    g.beginPath(); g.arc(-17, -2, 22, PI * .62, PI * 1.82); g.closePath(); g.fillStyle = diver ? '#33475c' : '#4b382c'; g.fill();
    pen.dot(g, -16, 5, 4, '#e2b48c');
    if (diver) { pen.box(g, -9, -10, 17, 18, 5, '#2b6fb0'); pen.box(g, -5.5, -7, 11, 12, 3, '#d3ecfb'); pen.line(g, [[-9, -1], [-36, -2]], '#2b6fb0', 4); }
    oval(g, -2, 0, 4.2, 3.4, '#fff');
    pen.dot(g, 0, 0, 2.3, '#26313b');
    g.restore();
  };
  const pool = m => {
    const {w, h, A, small, ui, s} = m, W = A.tx || w, y0 = small ? 4 : A.y0, k = (h - y0) / 3.3;
    return {W, k, ys: y0 + (ui.bird ? 2.1 : 1.14) * k, x: W * (small ? .3 : .34), L: ui.bird ? .7 : .84};
  };
  const water = {
    k: '물', nick: '얕아 보이는 물', say: 'r', s: {h: 1.2, v: 30}, b: {h: 1.2, v: 30}, act: 'v', cols: '1.1fr 1fr 1.7fr',
    n: {
      h: {i: 1, at: [0, 0], n: '실제 깊이', u: 'm', d: 2, min: .4, max: 2, step: .05, c: TOP},
      v: {i: 1, at: [0, 1], n: '눈이 내려다보는 각', min: 0, max: 75, step: 1, c: GND, t: GNDT, fmt: deg, tag: () => ''},
      w: {at: [1, 1], n: '물속에서 온 각', c: BEND, f: inWater, fmt: deg, hi: () => 80, tag: () => '', e: s => `sin ${tint(GNDT, deg(s.v))} ÷ 1.33 = sin ${tint(BEND, deg(inWater(s)))}`},
      d: {at: [2, .5], n: '보이는 깊이', u: 'm', d: 2, c: SEE, f: depth, tag: s => `실제의 ${num(depth(s) / s.h, 2)}배`, e: s => (s.v < .5 ? `${tint(TOP, num(s.h, 2) + ' m')} ÷ 1.33` : '두 빛을 곧게 이어 만난 자리')},
    },
    l: [['h', 'd', '물속 물체의 깊이'], ['v', 'w', '물이 느려서'], ['w', 'd', '눈은 곧게 거슬러 봐요']],
    enter(m, st) { m.mem.t = m.mem.t || 0; m.mem.sp = 0; },
    steps: [
      {
        k: '예상', h: '작살로 물고기를 잡으려면<br>어디를 겨눠야 할까요?', p: '물 밖에서 비스듬히 내려다보고 있어요. 그림에는 눈에 보이는 물고기만 그렸어요.',
        s: {h: 1.2, v: 45}, b: {v: 45}, show: [], ui: {seen: 1, aim: 1}, ask: ['보이는 그 자리', '보이는 곳보다 위', '보이는 곳보다 아래'], ok: 2,
        a: {
          h: '진짜 물고기는<br>보이는 곳보다 더 깊이 있어요', show: [], ui: {seen: 1, real: 1, spear: 1}, enter: m => { m.mem.sp = 0; },
          p: ['보이는 자리를 찌르면 물고기 위로 빗나가요. 그보다 아래를 겨눠야 맞아요. 물속의 것은 왜 떠 보일까요?', '위를 찌르면 더 멀리 빗나가요. 보이는 곳보다 아래를 겨눠야 맞아요. 물속의 것은 왜 떠 보일까요?', '맞아요. 보이는 자리를 찌르면 물고기 위로 빗나가요. 물속의 것은 왜 떠 보일까요?'],
        },
      },
      {
        k: '꺾이는 빛', h: '물고기에서 온 빛은<br>물 밖으로 나오며 꺾여요', p: '빛은 물에서 느리고 공기에서 빨라요. 그래서 나올 때는 법선에서 멀어져요. 물속에서 22°였던 빛이 30°로 나와 눈에 들어와요.',
        s: {h: 1.2, v: 30}, show: ['w'], lit: ['v', 'w'], ui: {real: 1, ray: 1, ang: 1},
      },
      {
        k: '거슬러 보기', h: '눈은 꺾인 빛을<br>곧게 거슬러 올라가요', p: '눈에 들어온 두 빛을 거꾸로 곧게 이으면 물고기보다 위에서 만나요. 1.2 m 깊이의 물고기가 0.74 m 깊이에 있는 것처럼 보여요.',
        s: {h: 1.2, v: 30}, lit: ['h', 'w', 'd'], ui: {real: 1, seen: 1, ray: 1, back: 1, dep: 1},
      },
      {
        k: '빨대', h: '빨대는 곧은데<br>물속이 떠올라서 꺾여 보여요', p: '빨대의 물속 부분은 어디서나 실제보다 위로 떠 보여요. 깊을수록 많이 떠서 수면에서 꺾인 것처럼 보여요. 물속에 선 다리가 짧아 보이는 까닭도 같아요.',
        s: {h: 1.2, v: 30}, show: [], lit: [], ui: {cup: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.h, 2)} m 깊이가<br>${num(depth(s), 2)} m로 보여요`,
        p: ({s}) => (s.v < 12 ? '바로 위에서 보면 실제 깊이를 굴절률 1.33으로 나눈 만큼, 4분의 3쯤으로 보여요.' : '눈을 끌거나 깊이를 바꿔 보세요. 비스듬히 볼수록 더 얕아 보여요. 수영장이 보기보다 깊은 까닭이에요.'), ui: {k: 1, real: 1, seen: 1, ray: 1, back: 1, dep: 1, ang: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '바로 위에서 보니 바닥이<br>1.2 m 깊이로 보여요', p: '물의 굴절률은 1.33이에요. 이 수영장의 실제 깊이를 맞춰 보세요.',
            s: {h: .8, v: 0}, show: [], fix: ['v'], lit: ['h'], ui: {goal: 1, real: 1}, btn: '이 깊이예요', ok: m => abs(m.s.h - 1.6) < .03, after: {goal: 0, seen: 1, ray: 1, back: 1, dep: 1},
            yes: '맞았어요.<br>실제로는 1.6 m예요', yp: '1.6 m ÷ 1.33 = 1.2 m예요. 얕아 보인다고 뛰어들면 생각보다 훨씬 깊어요.',
            no: m => (abs(m.s.h - 1.2) < .03 ? '1.2 m는 보이는 깊이예요. 실제 깊이는 보이는 깊이와 달라요.' : m.s.h < 1.2 ? '이 깊이는 보이는 깊이보다도 얕아요. 물속은 얕아 보인다고 했어요.' : m.s.h < 1.6 ? `${num(m.s.h, 2)} m를 1.33으로 나누면 1.2 m보다 작아요.` : `${num(m.s.h, 2)} m를 1.33으로 나누면 1.2 m보다 커요.`),
          },
          {
            h: '물속의 잠수부에게<br>날아가는 새는 어떻게 보일까요?', p: '새에서 온 빛은 공기에서 물로 들어와요. 이번에는 눈이 물속에 있어요.',
            s: {h: 1.2, v: 30}, show: [], fix: 1, lit: [], keep: 1, ui: {bird: 1}, ask: ['실제보다 높게', '실제보다 낮게', '실제 그대로'], ok: 0, after: {birdon: 1},
            yes: '맞았어요.<br>실제보다 높이 떠 보여요', yp: '물로 들어온 빛은 법선 쪽으로 꺾여요. 잠수부의 눈은 꺾인 빛을 곧게 이은 더 높은 곳에 새가 있다고 느껴요. 물 밖에서 본 물고기와 반대예요.',
            why: ['', '물 밖에서 물속을 볼 때와 헷갈렸어요. 이번에는 빛이 법선 쪽으로 꺾이는지, 멀어지는지 생각해 보세요.', '빛이 물로 들어오며 꺾여요. 눈은 꺾인 줄 모르고 곧게 거슬러 올라가요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const q = pool(m), E = M.placeEye({x: 0, y: -m.s.h}, NW, 1, m.s.v, q.L); return [{id: 'eye', x: q.x + E.x * q.k, y: q.ys - E.y * q.k, r: 44}]; },
    pull(m, id, x, y) {
      /* 손끝에 가장 가까운 각을 찾는다 */
      const q = pool(m), O = {x: 0, y: -m.s.h};
      let b = 0, d0 = 1e9;
      for (let v = 0; v <= 75; v++) { const E = M.placeEye(O, NW, 1, v, q.L), d = hypot(q.x + E.x * q.k - x, q.ys - E.y * q.k - y); if (d < d0) { d0 = d; b = v; } }
      m.set({v: b}, 'v');
    },
    tick(m, e) { const q = m.mem; q.t = (q.t || 0) + e; q.sp = still ? 1 : min(1, (q.sp || 0) + (m.ui.spear ? e / 1.1 : 0)); },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, t = m.mem.t || 0;
      if (ui.cup) return cup(g, w, h, m);
      const q = pool(m), {k, ys, W} = q, X = x => q.x + x * k, Y = y => ys - y * k, zf = small ? .62 : 1.05, floorY = ui.bird ? h + 20 : Y(-s.h) + (small ? 13 : 22), xr = m.A.tx ? W - 34 : w;
      pen.fade(g, 0, 0, w, h, '#fbfdfe', '#eff5f9');
      if (ui.bird) pen.fade(g, 0, 0, w, ys, '#d5e9f7', '#f3f9fd');
      /* 물 */
      g.save();
      g.beginPath(); g.rect(-20, ys, xr + 20, h - ys + 30); g.clip();
      pen.fade(g, 0, ys, w, max(10, floorY - ys), '#c9e8f7', '#86c0e3');
      for (let i = 0; i < 6; i++) { const x = ((i * .19 + .05) % 1) * xr; pen.area(g, [[x, ys], [x + 26, ys], [x - 40, floorY], [x - 90, floorY]], 'rgba(255,255,255,.12)'); }
      if (!ui.bird) {
        const B = small ? 22 : 40;
        pen.box(g, 0, floorY, xr, h - floorY + 30, 0, '#e8edf0');
        for (let x = 0; x < xr; x += B) pen.box(g, x + 1, floorY + 1, B - 2, B * .42, 2, (x / B) % 2 ? '#b9dced' : '#cfe8f4');
      }
      g.restore();
      if (m.A.tx) { pen.box(g, xr, ys - 10, 13, h - ys + 20, 3, ui.bird ? '#b7c9d5' : '#d3dce1'); pen.box(g, xr - 3, ys - 13, 19, 9, 4, ui.bird ? '#c9d8e2' : '#e6ecef'); }
      const wave = []; for (let x = 0; x <= (m.A.tx ? xr : xr + 14); x += 14) wave.push([x, ys + sin(x * .03 + t * 1.6) * (small ? 1 : 1.8)]);
      pen.line(g, wave, 'rgba(255,255,255,.95)', small ? 3 : 5);
      pen.line(g, wave.map(p => [p[0], p[1] + (small ? 2 : 3)]), '#5aa2cf', small ? 1.4 : 2);

      const O = ui.bird ? {x: 0, y: 1.05} : {x: 0, y: -s.h}, v = ui.bird ? 17 : s.v, V = view(O, ui.bird ? 1 : NW, ui.bird ? NW : 1, v, q.L, small ? 2.6 : 2), P = p => [X(p.x), Y(p.y)], I = v < .5 && !ui.bird ? {x: 0, y: -depth(s)} : V.I;
      const cr = V.e.map(e => [X(e.xs), ys]), look = atan2(Y(I.y) - Y(V.E.y), X(I.x) - X(V.E.x)), eye = P(V.E);
      const lay = ui.ray || ui.birdon;
      if (lay) {
        /* 물체에서 눈동자로 드는 가느다란 빛줄기 */
        pen.area(g, [P(O), cr[0], P(V.e[0]), P(V.e[1]), cr[1]], 'rgba(160,58,148,.16)');
        V.e.forEach((e, i) => halo(g, [P(O), cr[i], P(e)], BEND, small ? 2 : 3));
      }
      if (ui.back || ui.birdon) cr.forEach(c => pen.line(g, [c, P(I)], SEE, small ? 2 : 2.8, small ? [5, 4] : [9, 6]));
      if (ui.bird) {
        if (ui.birdon) bird(g, ...P(I), small ? .62 : 1.05, t, 1);
        bird(g, ...P(O), small ? .62 : 1.05, t);
        if (ui.birdon) { pen.chip(g, '보이는 새', X(I.x) - (small ? 26 : 46), Y(I.y), fs, {al: 'right', c: SEE, W: w}); pen.chip(g, '진짜 새', X(0) - (small ? 26 : 46), Y(O.y) + 4, fs, {al: 'right', c: '#3f5468', W: w}); }
      } else {
        if (ui.real) fish(g, ...P(O), zf);
        if (ui.seen) fish(g, ...P(I), zf, 1, ui.real);
        if (ui.goal) { const y = Y(-1.2) + (small ? 13 : 22); pen.line(g, [[0, y], [xr, y]], SEE, small ? 2 : 3, [10, 7]); pen.chip(g, '1.2 m로 보이는 바닥', X(.55), y, fs, {al: 'left', c: SEE, W: w}); }
      }
      if (ui.seen && ui.real && !ui.dep) {
        pen.chip(g, '보이는 물고기', X(I.x) - 40 * zf, Y(I.y), fs, {al: 'right', c: SEE, W: w});
        pen.chip(g, '진짜 물고기', X(0) - 40 * zf, Y(O.y), fs, {al: 'right', c: '#3f5468', W: w});
      }
      if (ui.ang && v > 1) {
        const x = X(V.E.xs), r = small ? 26 : 46, w2 = inWater(s);
        pen.line(g, [[x, ys - (small ? 58 : 104)], [x, ys + min(s.h * k, small ? 58 : 104)]], '#5f7383', 1.6, [6, 5]);
        arc(g, x, ys, r, -PI / 2, -PI / 2 + v * RAD, GND, small ? 4 : 6);
        arc(g, x, ys, r, PI / 2, PI / 2 + w2 * RAD, BEND, small ? 4 : 6);
        pen.chip(g, deg(v), x - (small ? 6 : 10), ys - (small ? 24 : 42), fs, {al: 'right', c: GNDT});
        pen.chip(g, deg(w2), x + (small ? 6 : 10), ys + (small ? 26 : 44), fs, {al: 'left', c: BEND});
      }
      if (ui.dep || ui.real && ui.goal) {
        const a = X(0) - (small ? 34 : 58), b = X(0) - (small ? 50 : 88), y = Y(-s.h), z = Y(I.y);
        pen.span(g, a, ys + 2, a, y, TOP, small ? 2.5 : 3.5, small ? 5 : 7);
        pen.chip(g, `${num(s.h, 2)} m`, a - (small ? 7 : 12), y - (small ? 9 : 14), fs, {al: 'right', c: TOP, W: w});
        if (ui.dep) { pen.span(g, b, ys + 2, b, z, SEE, small ? 2.5 : 3.5, small ? 5 : 7); pen.chip(g, `${num(depth(s), 2)} m`, b - (small ? 7 : 12), (ys + z) / 2, fs, {al: 'right', c: SEE, W: w}); }
      }
      if (ui.spear) {
        const u = m.mem.sp, a = [eye[0] - (small ? 8 : 16), eye[1] + (small ? 16 : 30)], b = P(O), l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], S = l * .7, tip = mix(S * .55, l - (small ? 4 : 8), u), e = [a[0] + n[0] * tip, a[1] + n[1] * tip], f = [e[0] - n[0] * S, e[1] - n[1] * S];
        pen.line(g, [f, e], '#8a5a2e', small ? 3 : 5);
        for (const d of [-1, 0, 1]) { const o = (small ? 4 : 7) * d; pen.line(g, [[e[0] - n[0] * (small ? 9 : 16) - n[1] * o, e[1] - n[1] * (small ? 9 : 16) + n[0] * o], [e[0] + n[0] * (small ? 3 : 6) - n[1] * o, e[1] + n[1] * (small ? 3 : 6) + n[0] * o]], '#4c5a66', small ? 1.8 : 3); }
      }
      if (ui.aim) pen.line(g, [eye, P(I)], 'rgba(31,127,76,.55)', small ? 2 : 3, [9, 7]);
      head(g, ...eye, ui.aim || ui.back || ui.ray || ui.spear || ui.birdon ? look : ui.bird ? -PI / 2 + .35 : ui.goal ? PI / 2 : look, small ? .66 : 1.05, ui.bird);
      if (ui.k) { g.beginPath(); g.arc(...eye, small ? 15 : 21, 0, 7); g.strokeStyle = m.hot || m.hold ? GND : 'rgba(217,100,12,.75)'; g.lineWidth = small ? 3 : 4; g.stroke(); }
    },
  };
  /* 컵 속 빨대. 물속의 점마다 멀리 있는 눈에 보이는 자리를 셈해서 잇는다 */
  function cup(g, w, h, m) {
    const {small, fs, A} = m, W = A.tx || w, y0 = small ? 6 : A.y0, k = (h - y0) / 13.6, cx = W * (small ? .44 : .46), ys = y0 + 5 * k, bot = ys + 7.2 * k, v = 42, f = M.snell(1, NW, v), R = 3.9;
    const X = x => cx + x * k, Y = y => ys - y * k;
    const seen = (x, d) => { const e = d * cos(v * RAD) ** 3 / (NW * cos(f * RAD) ** 3); return [X(x + d * tan(f * RAD) - e * tan(v * RAD)), Y(-e)]; };
    pen.fade(g, 0, 0, w, h, '#fbfdfe', '#f1f6fa');
    pen.fade(g, 0, bot + .35 * k, w, h, '#e9ddca', '#dccdb4');
    veil2(g, W, w, h);
    oval(g, X(.6), bot + .5 * k, 5.2 * k, .55 * k, 'rgba(70,50,20,.16)');
    /* 물과 컵 */
    pen.fade(g, X(-R), ys, 2 * R * k, bot - ys, 'rgba(180,222,243,.75)', 'rgba(128,190,226,.75)');
    const dn = 6.8, sl = -.42, at = d => [sl * d + .3, d], A0 = at(-4.6), Z = at(dn);
    pen.line(g, [[X(at(0)[0]), Y(0)], [X(Z[0]), Y(-Z[1])]], 'rgba(190,60,50,.45)', small ? 2 : 3, [6, 6]);
    /* 보이는 물속 부분 */
    const p = []; for (let i = 0; i <= 14; i++) p.push(seen(...at(dn * i / 14)));
    pen.line(g, p, '#a8322a', small ? 8 : 15, [1e4]);
    pen.line(g, p, '#e4574b', small ? 6 : 12, [1e4]);
    pen.line(g, p, 'rgba(255,255,255,.35)', small ? 1.6 : 3.4, [1e4]);
    pen.line(g, [[X(at(0)[0]), Y(0)], [X(A0[0]), Y(-A0[1])]], '#a8322a', small ? 8 : 15, [1e4]);
    pen.line(g, [[X(at(0)[0]), Y(0)], [X(A0[0]), Y(-A0[1])]], '#e4574b', small ? 6 : 12, [1e4]);
    pen.line(g, [[X(at(0)[0]), Y(0)], [X(A0[0]), Y(-A0[1])]], 'rgba(255,255,255,.35)', small ? 1.6 : 3.4, [1e4]);
    oval(g, X(0), ys, R * k, .42 * k, 'rgba(235,248,254,.6)');
    g.beginPath(); g.ellipse(X(0), ys, R * k, .42 * k, 0, 0, 7); g.strokeStyle = '#5aa2cf'; g.lineWidth = 1.8; g.stroke();
    g.beginPath(); g.moveTo(X(-R) - 3, Y(2.4)); g.lineTo(X(-R) - 3, bot); g.quadraticCurveTo(X(-R), bot + .4 * k, X(-R + .7), bot + .4 * k); g.lineTo(X(R - .7), bot + .4 * k); g.quadraticCurveTo(X(R), bot + .4 * k, X(R) + 3, bot); g.lineTo(X(R) + 3, Y(2.4));
    g.strokeStyle = 'rgba(110,150,178,.85)'; g.lineWidth = small ? 3 : 5; g.stroke();
    g.beginPath(); g.ellipse(X(0), Y(2.4), R * k + 3, .4 * k, 0, 0, 7); g.lineWidth = small ? 1.6 : 2.4; g.stroke();
    /* 빨대 끝에서 온 빛 */
    const xs = Z[0] + dn * tan(f * RAD), L = 6.2, E = [xs + L * sin(v * RAD), L * cos(v * RAD)], S = seen(...Z);
    halo(g, [[X(Z[0]), Y(-Z[1])], [X(xs), ys], [X(E[0]), Y(E[1])]], BEND, small ? 2.4 : 3.6);
    pen.line(g, [[X(xs), ys], S], SEE, small ? 2 : 3, small ? [5, 4] : [9, 6]);
    pen.dot(g, X(Z[0]), Y(-Z[1]), small ? 4 : 6, BEND);
    pen.dot(g, ...S, small ? 6 : 9, '#fff'); pen.dot(g, ...S, small ? 4.4 : 6.6, SEE);
    head(g, X(E[0]), Y(E[1]), atan2(E[1], -(E[0] - xs)), small ? .66 : 1.05);
    pen.chip(g, '보이는 끝', S[0] - (small ? 12 : 20), S[1] - (small ? 6 : 10), fs, {al: 'right', c: SEE, W: w});
    pen.chip(g, '진짜 끝', X(Z[0]) - (small ? 12 : 20), Y(-Z[1]), fs, {al: 'right', c: BEND, W: w});
  }
  /* 글이 오른쪽에 있을 때 탁자를 글 쪽에서 옅게 */
  function veil2(g, W, w, h) {
    if (W >= w) return;
    const s = g.createLinearGradient(W - 90, 0, W + 10, 0);
    s.addColorStop(0, 'rgba(248,251,253,0)'); s.addColorStop(1, 'rgba(248,251,253,1)');
    g.fillStyle = s; g.fillRect(W - 90, 0, w - W + 90, h);
  }

  /* ── 3. 낮의 소리, 밤의 소리 ── */
  const SRC = {x: .045, y: .03}, EAR = {x: .86, zone: .08};
  const airS = d => M.layered(10, 10 + d, {shape: 'lin', H: .5, K: .03, V0: .2, Tref: 10});
  /* 먼 곳에 닿는 정도: 온도 차이마다 미리 세어 두고 그 사이는 잇는다 (고르게 퍼질 때 = 1) */
  const TAB = {};
  const levelAt = d => (TAB[d] ??= M.listenerLevel(airS(d), SRC, EAR, {N: 240, ds: .012}));
  const level = s => { const d = clamp(s.Tt - s.Tg, -30, 30), a = floor(d / 2) * 2; return mix(levelAt(a), levelAt(min(30, a + 2)), (d - a) / 2); };
  const hears = v => (v > 1.25 ? '잘 들려요' : v < .3 ? '안 들려요' : '보통이에요');
  const dv = s => M.soundSpeed(s.Tg) - M.soundSpeed(s.Tt);
  const fan = new Map();
  const rays = d => {
    const key = round(d * 10);
    if (fan.has(key)) return fan.get(key);
    const pr = airS(d), L = [2, 6, 10, 15, 20, 26, 33, 41, 50, 60, 71, 83, 95].map(a => M.trace(pr, SRC.x, SRC.y, a * RAD, {ds: .006, ground: 'stop', xmax: 1.02, ymax: .62}));
    if (fan.size > 60) fan.clear();
    const wide = Array.from({length: 40}, (_, i) => M.trace(pr, SRC.x, SRC.y, (1.5 + i * 2.4) * RAD, {ds: .008, ground: 'stop', xmax: 1.02, ymax: .62}));
    const o = {pr, L, wide, hit: L.map(r => { const c = M.crossX(r, EAR.x); return !!c && c.y <= EAR.zone * 1.15 || r.end === 'ground' && r.xs.at(-1) > EAR.x * .72; })};
    fan.set(key, o);
    return o;
  };
  const sound = {
    k: '소리', nick: '낮과 밤의 소리', s: {Tt: 18, Tg: 6}, b: {Tt: 18, Tg: 6}, act: 'Tg', cols: '1.05fr 1.05fr 1.15fr 1.15fr',
    n: {
      Tt: {i: 1, at: [0, 0], n: '위쪽 공기의 온도', u: '°C', min: 0, max: 30, step: 1, c: TOP, tag: () => ''},
      Tg: {i: 1, at: [0, 1], n: '땅 근처의 온도', u: '°C', min: 0, max: 30, step: 1, c: GND, t: GNDT, tag: () => ''},
      vt: {at: [1, 0], n: '위쪽 소리의 빠르기', u: 'm/s', d: 1, c: TOP, f: s => M.soundSpeed(s.Tt), lo: () => 328, hi: () => 351, tag: () => '', plain: 1, e: s => `331 + 0.6 × ${tint(TOP, num(s.Tt))}`},
      vg: {at: [1, 1], n: '땅 근처 소리의 빠르기', u: 'm/s', d: 1, c: GND, t: GNDT, f: s => M.soundSpeed(s.Tg), lo: () => 328, hi: () => 351, tag: () => '', plain: 1, e: s => `331 + 0.6 × ${tint(GNDT, num(s.Tg))}`},
      bend: {at: [2, .5], n: '소리가 휘는 쪽', c: BEND, f: dv, fmt: side, lo: () => -19, hi: () => 19, tag: () => '', e: s => (abs(dv(s)) < .05 ? '두 곳의 빠르기가 같아요' : `${dv(s) > 0 ? '위쪽' : '땅 쪽'}이 ${num(abs(dv(s)), 1)} m/s 느려서`)},
      lv: {at: [3, .5], n: '멀리 있는 사람에게는', c: SEE, f: level, fmt: hears, tag: () => '', hi: () => 9, e: s => (dv(s) < -.05 ? '땅으로 휘어 내려와서' : dv(s) > .05 ? '하늘로 휘어 올라가서' : '곧게 퍼져서')},
    },
    l: [['Tt', 'vt', '더울수록 빨라요'], ['Tg', 'vg', '차가울수록 느려요'], ['vt', 'bend'], ['vg', 'bend'], ['bend', 'lv']],
    enter(m, st) { m.mem.t = 0; },
    steps: [
      {
        k: '예상', h: '멀리서 기차가 지나가요.<br>언제 더 잘 들릴까요?', p: '기차 소리의 크기는 낮이나 밤이나 같아요. 멀리 있는 사람에게는 어떨까요?',
        s: {Tt: 16, Tg: 16}, b: {Tt: 16, Tg: 16}, show: [], ui: {}, ask: ['낮에', '밤에', '언제나 똑같다'], ok: 1,
        a: {
          h: '밤에 더 잘 들려요.<br>소리가 땅으로 휘어 내려와요', show: [], s: {Tt: 18, Tg: 6}, ui: {fan: 1, res: 1},
          p: ['낮에는 오히려 소리가 멀리 닿지 못해요. 밤에는 위로 퍼지던 소리까지 휘어 내려와 멀리 닿아요.', '맞아요. 조용해서만은 아니에요. 위로 퍼지던 소리까지 휘어 내려와 멀리 닿아요.', '소리의 크기는 같아도 나아가는 길이 달라요. 밤에는 위로 퍼지던 소리까지 휘어 내려와 멀리 닿아요.'],
        },
        go: '왜 휠까요?',
      },
      {
        k: '빠르기', h: '밤에는 땅 근처의 소리가<br>더 느려요', p: '해가 지면 땅이 먼저 식어서 땅 근처의 공기가 위쪽보다 차가워요. 소리는 1 °C마다 약 0.6 m/s씩 느려져요.',
        s: {Tt: 18, Tg: 6}, show: ['vt', 'vg'], lit: ['Tt', 'Tg', 'vt', 'vg'], ui: {tm: 1},
      },
      {
        k: '휨', h: '파면의 아래쪽이 뒤처져서<br>소리가 땅 쪽으로 돌아요', p: '도로 위의 빛과 똑같아요. 파동은 언제나 느린 쪽으로 휘어요. 휘는 정도는 크게 그렸어요.',
        s: {Tt: 18, Tg: 6}, show: ['vt', 'vg', 'bend'], lit: ['vt', 'vg', 'bend'], ui: {tm: 1, fan: 1, slice: 1},
      },
      {
        k: '낮', h: '낮에는 거꾸로<br>소리가 하늘로 달아나요', p: '햇볕에 데워진 땅 근처가 위쪽보다 더워요. 이번에는 위쪽이 느려서 소리가 위로 휘고, 멀리에는 소리가 닿지 않는 곳이 생겨요.',
        s: {Tt: 16, Tg: 28}, b: {Tt: 16, Tg: 28}, ui: {tm: 1, fan: 1, res: 1, gap: 1},
      },
      {
        k: '모아 보기', h: '여섯 장면이<br>모두 한 가지 규칙이에요', p: '파동은 <b>느린 쪽으로 휘어요</b>. 소리는 찬 공기에서, 빛은 찬 공기와 물에서 느려요. 어느 때든 진동수는 그대로예요.',
        s: {Tt: 18, Tg: 6}, show: [], lit: [], ui: {six: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (dv(s) < -.05 ? '땅이 차가우면 소리가<br>휘어 내려와 멀리 닿아요' : dv(s) > .05 ? '땅이 더우면 소리가<br>위로 달아나요' : '온도가 고르면<br>소리는 곧게 퍼져요'),
        p: '두 온도를 바꿔 보세요. 땅 근처가 더 차가우면 밤, 더 더우면 낮의 모습이에요.', ui: {tm: 1, fan: 1, res: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '밤에 먼 소리가 잘 들리는<br>까닭은 무엇일까요?', p: '낮과 견줘서 옳게 말한 것을 골라 보세요.',
            s: {Tt: 18, Tg: 6}, show: [], fix: 1, ui: {}, ask: ['소리가 땅 쪽으로 휘어서', '소리가 하늘 쪽으로 휘어서', '찬 공기에서 소리가 빨라서'], ok: 0, after: {fan: 1, res: 1, tm: 1},
            yes: '맞았어요. 땅 근처가 차가워<br>소리가 아래로 휘어요', yp: '땅 근처의 찬 공기에서 소리가 느려요. 위로 퍼지던 소리도 느린 쪽인 땅으로 휘어 내려와 멀리까지 닿아요.',
            why: ['', '하늘 쪽으로 휘면 멀리 있는 사람의 머리 위로 지나가 버려요.', '소리의 빠르기는 331 + 0.6 × 온도예요. 찬 공기에서 어떻게 되는지 셈해 보세요.'],
          },
          {
            h: '이른 아침의 찬 호수 위에서<br>빛과 소리는 어디로 휠까요?', p: '호수 바로 위의 공기는 5 °C, 위쪽 공기는 20 °C예요.',
            s: {Tt: 20, Tg: 5}, show: [], fix: 1, ui: {lake: 1, tm: 1}, ask: ['둘 다 아래로', '소리만 아래로', '둘 다 위로'], ok: 0, after: {both: 1},
            yes: '맞았어요. 둘 다<br>느린 호수 쪽으로 휘어요', yp: '빛도 소리도 찬 공기에서 느려요. 그래서 건너편 소리가 또렷이 들리고, 먼 배가 떠 보이기도 해요.',
            why: ['', '빛도 찬 공기에서 더 느려요. 도로 위의 빛이 어느 쪽으로 휘었는지 떠올려 보세요.', '파동은 느린 쪽으로 휘어요. 지금 느린 쪽은 위쪽인가요, 호수 쪽인가요?'],
          },
          {
            h: '이산화 탄소 풍선을 지난<br>소리는 어떻게 될까요?', p: '소리는 이산화 탄소 속에서 공기에서보다 느려요. 풍선의 모양은 볼록 렌즈를 닮았어요.',
            s: {Tt: 16, Tg: 16}, show: [], fix: 1, lit: [], keep: 1, ui: {ball: 1}, ask: ['한곳에 모인다', '더 넓게 퍼진다', '그대로 지나간다'], ok: 0, after: {ballon: 1},
            yes: '맞았어요. 볼록 렌즈처럼<br>소리를 모아요', yp: '풍선의 가운데로 지난 소리가 가장 뒤처져서 파면이 안쪽으로 굽어요. 그래서 풍선 뒤의 한곳에서 더 크게 들려요.',
            why: ['', '풍선 속에서 소리가 더 빠를 때 그래요. 이산화 탄소에서는 느려요.', '풍선 속과 밖에서 빠르기가 달라요. 비스듬히 들어간 파면은 돌아요.'],
          },
        ],
      },
    ],
    tick(m, e) { m.mem.t = (m.mem.t || 0) + e; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, t = m.mem.t || 0;
      if (ui.six) return six(g, w, h, m);
      if (ui.ball) return balloon(g, w, h, m);
      const W = w - A.x0 - (small ? 14 : 40), U = W / (small ? .95 : .94), ox = A.x0 + (small ? 18 : 34), yb = h - (small ? 26 : 54), X = x => ox + x * U, Y = y => yb - y * U, d = s.Tt - s.Tg, R = rays(d), nt = clamp(d / 8, -1, 1), n = max(0, nt), c3 = (a, b, k) => `rgb(${a.map((v, i) => round(mix(v, b[i], k))).join()})`;
      /* 하늘: 밤은 남보라, 낮은 하늘색. 글이 놓이는 곳은 밤에도 밝게 둔다 */
      const dk = ui.lake ? .25 : n;
      pen.fade(g, 0, 0, w, yb, c3([190, 221, 245], [128, 146, 200], dk), c3([244, 247, 246], [222, 216, 236], dk));
      if (dk > .3 && !ui.lake) { for (let i = 0; i < 34; i++) pen.dot(g, X((i * 7919 % 1009) / 1009), (i * 6101 % 997) / 997 * yb * .5, i % 4 ? 1.1 : 1.8, `rgba(255,255,255,${.85 * dk})`); moon(g, X(small ? .9 : .87), small ? 24 : A.y0 + 44, small ? 11 : 21, dk); }
      if (nt < -.2) { const a = [X(small ? .9 : .87), small ? 24 : A.y0 + 44]; pen.dot(g, ...a, small ? 20 : 36, 'rgba(255,214,102,.3)'); pen.dot(g, ...a, small ? 12 : 22, '#ffcb47'); }
      const hill = (x, r, y, c) => { g.save(); g.beginPath(); g.rect(0, 0, w, yb); g.clip(); oval(g, X(x), yb + y, r * U, r * U * .34, c); g.restore(); };
      hill(.3, .3, 14, c3([190, 211, 187], [120, 130, 165], dk)); hill(.72, .34, 18, c3([176, 202, 176], [108, 120, 158], dk));
      /* 온도에 따른 공기의 빛깔 */
      const tone = (T, a) => (T > (s.Tt + s.Tg) / 2 + .1 ? `rgba(238,140,60,${a})` : T < (s.Tt + s.Tg) / 2 - .1 ? `rgba(60,130,210,${a})` : 'rgba(255,255,255,0)'), q = g.createLinearGradient(0, Y(.32), 0, yb);
      if (ui.tm || ui.fan) { q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, tone(s.Tg, .42)); g.fillStyle = q; g.fillRect(0, 0, w, yb); }
      if (ui.lake) { pen.fade(g, 0, yb, w, h - yb, '#8cbfe0', '#6aa3cc'); for (let i = 0; i < 12; i++) pen.line(g, [[X(i * .085), yb + 8 + (i * 5 % 4) * (h - yb) / 6], [X(i * .085) + (small ? 14 : 30), yb + 8 + (i * 5 % 4) * (h - yb) / 6]], 'rgba(255,255,255,.45)', 2); }
      else pen.fade(g, 0, yb, w, h - yb, c3([176, 199, 142], [122, 138, 150], dk), c3([150, 178, 118], [100, 116, 134], dk));
      veil(g, m, h, '249,251,253');
      const lift = () => { if (!A.x0) return; const q = g.createLinearGradient(0, 0, 0, 92); q.addColorStop(0, 'rgba(249,251,253,.94)'); q.addColorStop(.5, 'rgba(249,251,253,.8)'); q.addColorStop(1, 'rgba(249,251,253,0)'); g.fillStyle = q; g.fillRect(0, 0, w, 92); };
      if (ui.gap) {
        /* 땅을 스치고 올라가는 소리의 아래쪽 */
        const r = M.trace(R.pr, SRC.x, SRC.y, -Math.acos(min(1, R.pr.v(SRC.y) / R.pr.v(0))) * .97, {ds: .006, ground: 'reflect', xmax: 1.1, ymax: .62}), p = [];
        r.xs.forEach((x, i) => { if (x > .2) p.push([X(x), Y(r.ys[i])]); });
        if (p.length > 2) pen.area(g, [[p[0][0], yb], ...p, [p.at(-1)[0], yb]], 'rgba(60,70,85,.22)');
        pen.chip(g, '소리가 닿지 않는 곳', X(small ? .66 : .69), Y(small ? .035 : .03), fs, {c: C.soft, W: w});
      }
      if (ui.fan) {
        R.L.forEach((r, i) => { const p = r.xs.map((x, j) => [X(x), Y(r.ys[j])]), hit = R.hit[i] && d > -.5; if (hit) halo(g, p, BEND, small ? 2.4 : 3.6); else pen.line(g, p, 'rgba(160,58,148,.4)', small ? 1.4 : 2); });
        /* 같은 때에 떠난 소리를 이은 파면 */
        for (let i = 0; i < 8; i++) {
          const tau = still ? .35 + i * .62 : (t * .62) % .62 + i * .62, p = R.wide.map(r => M.at(r, tau)).map(v => v && [X(v.x), Y(v.y)]);
          let run = [];
          for (const v of [...p, null]) { if (v) run.push(v); else { if (run.length > 1) pen.line(g, run, `rgba(255,255,255,${.95 - i * .07})`, small ? 2 : 3.4); run = []; } }
        }
      }
      lift();
      if (ui.lake) {
        g.beginPath(); g.moveTo(X(.76), h + 4); g.quadraticCurveTo(X(.8), yb - 2, X(.88), yb - 2); g.lineTo(X(1.1), yb - 4); g.lineTo(X(1.1), h + 4); g.closePath(); g.fillStyle = '#c9d6a0'; g.fill();
        boat(g, X(.12), yb + 2, .06 * U);
        if (ui.both) {
          const p = R.L.filter((_, i) => i === 3 || i === 5), Q = airR({Tg: 5, Tt: 20}), r = M.trace(Q, .13, .05, 8 * RAD, {ds: .006, ground: 'stop', xmax: .85});
          p.forEach(r2 => halo(g, r2.xs.map((x, j) => [X(x), Y(r2.ys[j])]), BEND, small ? 2.4 : 3.6));
          halo(g, r.xs.map((x, j) => [X(x), Y(r.ys[j])]), '#d9910c', small ? 2.4 : 3.6);
          const c = M.crossX(p[1], .62); pen.chip(g, '소리', X(.62), Y((c ? c.y : .1) + (small ? .06 : .045)), fs, {c: BEND}); const e = M.crossX(r, .66); pen.chip(g, '빛', X(.66), Y((e ? e.y : .05) - (small ? .055 : .04)), fs, {c: '#8f5a00'});
        }
      } else train(g, X(SRC.x) + (small ? 6 : 14), yb, small ? .5 : 1, t);
      if (ui.slice) { const r = R.L[5], T = r.ts.at(-1), tau = still ? T * .5 : (t * .55) % (T + .4); if (tau < T * .95) slice(g, R.pr, r, max(.3, tau), X, Y, U, m, .032); }
      folk(g, X(EAR.x), yb, (small ? .125 : .085) * U, -1, '#d9784a', !ui.lake);
      if (ui.tm) {
        const x = X(small ? .4 : .47), z = small ? .62 : 1, yt = Y(small ? .36 : .32);
        pen.line(g, [[x, yb], [x, yt + 10 * z]], '#77858f', small ? 2 : 3.5);
        thermo(g, x, yt + 6, s.Tt, TOP, z, cel(s.Tt), 1);
        thermo(g, x, yb - 14 * z, s.Tg, GND, z, cel(s.Tg), 1);
      }
      if (ui.res) { const v = level(s); pen.chip(g, hears(v), X(EAR.x), Y(small ? .17 : .125), fs + (small ? 0 : 1), {c: v > 1.25 ? SEE : C.soft, W: w}); }
    },
  };
  /* 기차의 앞부분. (x, y) 는 앞쪽 아래 */
  function train(g, x, y, z, t) {
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    pen.line(g, [[-150, 1], [40, 1]], '#6d6257', 4);
    g.beginPath(); g.moveTo(-150, -8); g.lineTo(-150, -50); g.lineTo(-26, -50); g.quadraticCurveTo(-2, -48, 8, -20); g.quadraticCurveTo(11, -9, 0, -8); g.closePath(); g.fillStyle = '#eef2f5'; g.fill();
    pen.area(g, [[-150, -21], [7, -21], [9, -14], [-150, -14]], '#2360c4');
    pen.area(g, [[-22, -45], [-9, -41], [1, -26], [-22, -26]], '#33495e');
    for (let i = 0; i < 5; i++) pen.box(g, -52 - i * 24, -43, 17, 14, 3, '#7ea6c4');
    for (let i = 0; i < 4; i++) { pen.dot(g, -18 - i * 34, -4, 6, '#3c4750'); pen.dot(g, -18 - i * 34, -4, 2.4, '#97a3ac'); }
    pen.dot(g, 5, -17, 3, '#ffd766');
    g.restore();
  }
  function moon(g, x, y, r, a) {
    g.beginPath(); g.arc(x, y, r, -PI * .62, PI * .62); g.arc(x - r * .62, y, r * .985, PI * .47, -PI * .47, true); g.closePath();
    g.fillStyle = `rgba(255,246,205,${a})`; g.fill();
  }
  /* 한 가지 규칙, 여섯 장면 */
  function six(g, w, h, m) {
    const {small, A, fs} = m, x0 = small ? 8 : A.x0 + 4, y0 = small ? 6 : A.y0 + 8, x1 = w - (small ? 8 : 26), y1 = h - (small ? 8 : 18), gap = small ? 6 : 14, cw = (x1 - x0 - gap * 2) / 3, ch = (y1 - y0 - gap) / 2, F = small ? 13 : min(16, fs), t = m.mem.t || 0;
    pen.fade(g, 0, 0, w, h, '#f7fafc', '#eef3f7');
    const T = [['낮의 소리', 1], ['밤의 소리', -1], ['뜨거운 도로', 1], ['차가운 바다', -1], ['물속 물고기', 2], ['물속에서 본 새', 3]];
    T.forEach(([name, k], i) => {
      const a = x0 + (i % 3) * (cw + gap), b = y0 + floor(i / 3) * (ch + gap), cap = small ? 21 : 34, H = ch - cap, warm = 'rgba(244,190,120,.55)', cold = 'rgba(96,160,222,.62)';
      pen.box(g, a, b, cw, ch, small ? 8 : 12, '#fff');
      g.save();
      g.beginPath(); g.roundRect(a, b, cw, H, [small ? 8 : 12, small ? 8 : 12, 0, 0]); g.clip();
      const q = g.createLinearGradient(0, b, 0, b + H);
      if (k < 2) { q.addColorStop(0, k > 0 ? cold : warm); q.addColorStop(1, k > 0 ? warm : cold); } else { q.addColorStop(0, 'rgba(244,226,196,.5)'); q.addColorStop(.5, 'rgba(244,226,196,.5)'); q.addColorStop(.501, cold); q.addColorStop(1, cold); }
      g.fillStyle = q; g.fillRect(a, b, cw, H);
      if (k > 1) pen.line(g, [[a, b + H / 2], [a + cw, b + H / 2]], '#5aa2cf', small ? 1.6 : 2.6);
      const z = small ? .42 : .8;
      if (i === 0) { pen.dot(g, a + cw * .85, b + H * .2, 15 * z, 'rgba(255,214,102,.45)'); pen.dot(g, a + cw * .85, b + H * .2, 10 * z, '#ffcb47'); }
      if (i === 1) moon(g, a + cw * .85, b + H * .22, 13 * z, 1);
      if (i === 2) { pen.box(g, a, b + H - 6 * z, cw, 7 * z, 0, '#6d757c'); tree(g, a + cw * .12, b + H - 6 * z, H * .46); }
      if (i === 3) { pen.box(g, a, b + H - 9 * z, cw, 10 * z, 0, '#5c97c4'); boat(g, a + cw * .84, b + H - 5 * z, H * .24); }
      const p = [];
      if (k < 2) for (let j = 0; j <= 24; j++) { const u = j / 24, y = k > 0 ? 1 - u * .1 - .72 * u * u : .52 - 1.35 * u + 1.65 * u * u; p.push([a + cw * (.1 + .72 * u), b + H * (.12 + .74 * (k > 0 ? y : .15 + y))]); }
      else if (k === 2) p.push([a + cw * .22, b + H * .9], [a + cw * .42, b + H * .5], [a + cw * .82, b + H * .12]);
      else p.push([a + cw * .16, b + H * .12], [a + cw * .5, b + H * .5], [a + cw * .66, b + H * .9]);
      halo(g, p.slice(0, -1).concat([p.at(-1)]), BEND, small ? 2.4 : 4);
      pen.arrow(g, ...p.at(-2), ...p.at(-1), BEND, small ? 3 : 5);
      if (i === 4) fish(g, p[0][0], p[0][1] - 4 * z, z);
      if (i === 5) bird(g, p[0][0], p[0][1] + 2 * z, z * 1.1, 0);
      pen.text(g, '느린 쪽', a + (k === 3 ? cw * .2 : k === 2 ? cw * .75 : cw * .24), b + (k > 1 || k < 0 ? H * .86 : H * .15), F, {c: '#174f8c', w: 600, halo: 3, hc: 'rgba(255,255,255,.65)'});
      g.restore();
      pen.text(g, name, a + cw / 2, b + H + cap / 2 + 1, small ? 13 : 17, {c: C.ink, w: 600, halo: 0});
    });
  }
  /* 이산화 탄소 풍선: 스피커에서 나온 소리가 풍선을 지난다. 빠르기는 공기의 0.78배 */
  function balloon(g, w, h, m) {
    const {small, A, fs, ui} = m, W = w - A.x0, y0 = small ? 0 : A.y0 - 20, cy = y0 + (h - y0) * .5, r = (h - y0) * (small ? .27 : .25), cx = A.x0 + W * (small ? .42 : .44), t = m.mem.t || 0, n = 1 / .78, x0 = A.x0 + (small ? 40 : 74), fx = cx + r * n / (2 * (n - 1)) * .92;
    pen.fade(g, 0, 0, w, h, '#f8fafc', '#eef3f7');
    const L = [-.72, -.48, -.24, 0, .24, .48, .72].map(k => {
      const y = k * r, a = Math.asin(k), x1 = cx - r * cos(a), b = Math.asin(k / n), th = a - b, l = 2 * r * cos(b), x2 = x1 + l * cos(th), y2 = y - l * sin(th), out = 2 * th;
      const X = ui.ballon ? min(w - 6, fx + (small ? 60 : 150)) : x1;
      return ui.ballon ? [[x0, cy + y], [x1, cy + y], [x2, cy + y2], [X, cy + y2 - (X - x2) * tan(out)]] : [[x0, cy + y], [x1, cy + y]];
    });
    pen.line(g, [[cx, cy + r], [cx - 6, h]], '#8996a1', 2);
    const q = g.createRadialGradient(cx - r * .4, cy - r * .45, r * .1, cx, cy, r);
    q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.35, 'rgba(174,205,236,.7)'); q.addColorStop(1, 'rgba(96,150,204,.62)');
    pen.dot(g, cx, cy, r, q);
    pen.area(g, [[cx - 6, cy + r + 8], [cx + 6, cy + r + 8], [cx, cy + r - 2]], '#6d9fcf');
    L.forEach(p => halo(g, p, BEND, small ? 2 : 3));
    for (let i = 0; i < 9 && ui.ballon; i++) {
      /* 같은 때에 떠난 점들을 이은 파면 */
      const s = ((t * .5) % 1 + i) * (small ? 34 : 60), p = L.map(k => { let u = s; for (let j = 1; j < k.length; j++) { const l = hypot(k[j][0] - k[j - 1][0], k[j][1] - k[j - 1][1]) * (j === 2 ? n : 1); if (u <= l) return [mix(k[j - 1][0], k[j][0], u / l), mix(k[j - 1][1], k[j][1], u / l)]; u -= l; } return null; });
      if (p.every(Boolean)) pen.line(g, p, 'rgba(60,72,86,.5)', small ? 1.6 : 2.6);
    }
    /* 스피커 */
    const z = small ? .62 : 1.15;
    pen.box(g, x0 - 46 * z, cy - 52 * z, 44 * z, 104 * z, 7 * z, '#46525d');
    pen.dot(g, x0 - 24 * z, cy + 18 * z, 17 * z, '#2f3a44'); pen.dot(g, x0 - 24 * z, cy + 18 * z, 11 * z, '#8492a0'); pen.dot(g, x0 - 24 * z, cy - 26 * z, 10 * z, '#2f3a44'); pen.dot(g, x0 - 24 * z, cy - 26 * z, 6 * z, '#8492a0');
    pen.text(g, small ? 'CO₂' : '이산화 탄소', cx, cy - r - (small ? 11 : 18), fs, {c: '#2f5f8f', w: 600});
    if (ui.ballon) { pen.dot(g, fx, cy, small ? 8 : 12, 'rgba(31,127,76,.25)'); pen.dot(g, fx, cy, small ? 4 : 6, SEE); pen.chip(g, '여기서 크게 들려요', fx, cy + (small ? 46 : 74), fs, {c: SEE, W: w}); }
    else pen.text(g, '?', cx + r * 2.1, cy, small ? 40 : 70, {c: '#8696a3', w: 600, halo: 0});
  }
  Flow.add('III1-05', {parts: [road, water, sound]});
})();
