/* A1-14 단진동과 단진자: 놀이터의 그네, 회전 놀이기구와 그네, 괘종시계의 추. 계산은 A1-14-model.js (g = π² m/s² 이면 T = 2√l)
   같은 각으로 놓으면 줄이 긴 그네만 늦게 돌아온다. 무게와 폭은 갈 길과 당기는 힘을 함께 바꿔서 시간에는 남지 않는다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A1_14;
  const {min, max, abs, round, floor, PI, cos, sin, sign, acos, asin, atan2, exp} = Math, RAD = PI / 180, GP = M.PI2;
  const LEN = C.blue, PULL = C.orange, PULLT = C.orangeT, TIME = C.plum, WAY = C.green, QUICK = '#8a6100', VEL = C.blue, GREY = '#76838f', INK = '#46596a';
  const one = k => abs(k - 1) < .005, be = t => t + (/반$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const arc = (g, x, y, r, a, b, c, w = 2, dash) => {
    g.beginPath(); g.arc(x, y, r, min(a, b), max(a, b)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  };
  /* 매단 곳 (x, y) 에서 th 만큼 기운 줄의 r 되는 자리 */
  const on = (x, y, r, th) => [x + r * sin(th), y + r * cos(th)];

  /* ── 그네에 앉은 사람을 옆에서 본 모습. 원점은 무게중심, 1 = 1 m ── */
  const KID = {skin: '#eec39c', hair: '#4a3527', top: '#e8b23a', low: '#41608a', shoe: '#c2453a'};
  const MOM = {skin: '#eac09a', hair: '#33291f', top: '#c2503f', low: '#39444e', shoe: '#2b343c'};
  const PALE = {skin: '#d3d9dd', hair: '#98a4ad', top: '#b5c0c8', low: '#9aa6b0', shoe: '#87939e'};
  const rider = (g, x, y, th, k, who, big, a = 1) => {
    const z = big ? 1.34 : 1, limb = (p, c, w) => pen.line(g, p, c, w);
    g.save();
    g.globalAlpha *= a;
    g.translate(x, y);
    g.rotate(-th);
    g.scale(k * z, k * z);
    limb([[-.02, .14], [.26, .15], [.37, .44]], who.low, .1);
    limb([[.36, .46], [.45, .47]], who.shoe, .07);
    pen.box(g, -.19, .19, .36, .045, .02, '#8a5a2c');
    limb([[-.17, -.2], [-.02, -.04], [-.01, -.16]], who.skin, .055);
    limb([[-.07, .08], [-.17, -.21]], who.top, .2);
    limb([[-.02, .13], [.28, .11], [.43, .38]], who.low, .115);
    limb([[.42, .4], [.52, .39]], who.shoe, .075);
    limb([[-.18, -.3], [-.175, -.38]], who.skin, .08);
    pen.dot(g, -.165, -.47, .125, who.skin);
    g.beginPath();
    g.arc(-.18, -.49, .135, 2.3, 6.1);
    g.fillStyle = who.hair;
    g.fill();
    pen.dot(g, -.26, -.45, .06, who.hair);
    if (big) limb([[-.28, -.46], [-.32, -.3]], who.hair, .08);
    pen.line(g, [[0, .2], [0, -.62]], 'rgba(70,80,90,.9)', .018);
    limb([[-.17, -.2], [-.01, -.04]], who.top, .085);
    limb([[-.01, -.04], [.005, -.19]], who.skin, .06);
    pen.dot(g, 0, -.2, .038, who.skin);
    g.restore();
  };
  const tree = (g, x, y, k, a = 1) => {
    g.save();
    g.globalAlpha *= a;
    pen.box(g, x - k * .07, y - k * .7, k * .14, k * .72, k * .03, '#b98d5f');
    for (const [dx, dy, r] of [[-.3, -.95, .36], [.3, -.98, .38], [0, -1.3, .42]]) pen.dot(g, x + dx * k, y + dy * k, r * k, '#a9cf86');
    for (const [dx, dy, r] of [[-.34, -1.02, .22], [.02, -1.4, .26]]) pen.dot(g, x + dx * k, y + dy * k, r * k, '#bcdc9b');
    g.restore();
  };
  /* 놀이터: 하늘, 언덕, 나무, 잔디 */
  const park = (g, w, h, yb, x0, small, warm) => {
    const wood = warm ? [.03, .96] : [.03, .5, .96];
    if (warm) pen.fade(g, 0, 0, w, h, '#ffe2bd', '#fff6e6'); else pen.fade(g, 0, 0, w, h, '#c5e0f7', '#eff8fe');
    g.fillStyle = warm ? '#f3dcb9' : '#d3e8f4';
    g.beginPath();
    g.moveTo(0, yb);
    g.bezierCurveTo(w * .18, yb - h * .15, w * .36, yb - h * .03, w * .55, yb - h * .08);
    g.bezierCurveTo(w * .7, yb - h * .12, w * .86, yb - h * .18, w, yb - h * .07);
    g.lineTo(w, yb);
    g.fill();
    const k = small ? 30 : 62;
    for (const q of wood) tree(g, x0 + (w - x0) * q, yb + 2, k * (q === .5 ? .8 : 1), warm ? .7 : .85);
    g.fillStyle = warm ? '#dfe3a4' : '#d2e6a9';
    g.fillRect(0, yb, w, h - yb);
    g.fillStyle = warm ? '#c9cf88' : '#b9d58a';
    g.fillRect(warm ? x0 : 0, yb, w, 3);
  };
  /* 그네의 받침을 옆에서 본 모습 */
  const stand = (g, x, y, yb, k, pale) => {
    const d = (yb - y) * .42, a = pale ? '#c3ccd3' : '#8d9fb0', b = pale ? '#d6dde2' : '#b3c1cd';
    for (const s of [-1, 1]) { pen.line(g, [[x, y], [x + s * d, yb + 2]], a, k * .085); pen.line(g, [[x - k * .012, y], [x + s * d - k * .012, yb]], b, k * .03); }
    pen.dot(g, x, y, k * .085, a);
    pen.dot(g, x, y, k * .04, '#fff');
  };
  const rope = (g, x, y, p, pale, W) => pen.line(g, [[x, y], p], pale ? '#a5b0b9' : '#5d6974', W);

  /* ══ 1. 놀이터의 그네 ══ */
  const KG = [20, 60], HC = .8;                                                        /* HC: 맨 아래에서 무게중심의 높이(m) */
  const T1 = s => M.period(s.l, GP), way = s => s.l * s.th * RAD, F1 = s => abs(M.restoring(KG[s.m], GP, s.th * RAD)), a1 = s => M.tangentAccEnd(GP, s.th * RAD);
  /* 놓은 각은 정거장이 아니라서 배수를 직접 적는다 */
  const ratio = f => (s, b) => (s.l === b.l && s.m === b.m && s.th === b.th ? '' : times(f(s) / f(b)));
  const lap = (t, s) => s.th * RAD * cos(M.omega(s.l, GP) * t);
  const geo1 = m => {
    const {w, h, A, small, mem} = m, X1 = A.tx || w, W = X1 - A.x0, yb = h - (small ? 40 : 64), k = (yb - A.y0 - (small ? 4 : 10)) / (mem.L + HC + .14);
    return {yb, k, W, x: [A.x0 + W * (small ? .25 : .26), A.x0 + W * (small ? .74 : .72)], Y: l => yb - (l + HC) * k};
  };
  const swing = {
    k: '그네', nick: '놀이터의 그네',
    s: {l: 1.5, m: 1, th: 15}, b: {l: 1, m: 0, th: 15}, act: 'l', cols: '1.1fr 1fr 1fr 1.05fr',
    n: {
      l: {i: 1, at: [0, 0], n: '그네의 길이', u: 'm', d: 2, min: 1, max: 4, step: .25, c: LEN},
      m: {i: 1, at: [0, 1], n: s => `타는 사람 (${KG[s.m]} kg)`, opts: ['아이', '어른'], c: PULL, t: PULLT},
      s: {at: [1, 0], n: '가운데까지 가는 길', u: 'm', d: 2, c: WAY, f: way, tag: ratio(way), e: s => `${tint(LEN, num(s.l, 2) + ' m')} × 각 ${num(s.th * RAD, 2)}`},
      F: {at: [1, 1], n: '당기는 힘', u: 'N', c: PULL, t: PULLT, f: F1, tag: ratio(F1), e: s => `${tint(PULLT, KG[s.m] + ' kg')} × 9.87 × sin ${num(s.th)}°`},
      a: {at: [2, 1], n: '빨라지는 정도', u: 'm/s²', d: 2, c: QUICK, f: a1, tag: ratio(a1), e: s => `${tint(PULLT, num(F1(s)) + ' N')} ÷ ${KG[s.m]} kg`},
      T: {at: [3, .5], n: '한 번 오가는 시간', u: '초', d: 1, c: TIME, f: T1, tag: ratio(T1), e: s => `2π√(${tint(WAY, num(way(s), 2))} ÷ ${tint(QUICK, num(a1(s), 2))})`},
    },
    l: [['l', 's', '길수록 먼 길'], ['m', 'F', '무거울수록 세게'], ['F', 'a', '무거운 만큼 둔해요'], ['s', 'T', '멀면 오래 걸려요'], ['a', 'T', '빨라지면 덜 걸려요']],
    claim(m) {
      const {s, b} = m, q = s.l / b.l;
      if (!one(q)) return `길이가 ${times(q)}면<br>오가는 시간은 ${be(times(T1(s) / T1(b)))}`;
      if (s.th !== b.th && s.m !== b.m) return '무게와 폭을 함께 바꿔도<br>걸리는 시간은 그대로예요';
      if (s.m !== b.m) return '3배 무거운 사람이 타도<br>걸리는 시간은 그대로예요';
      if (s.th !== b.th) return `${s.th > b.th ? '더 넓게' : '더 좁게'} 흔들려도<br>걸리는 시간은 그대로예요`;
      return '줄 길이와 타는 사람을<br>바꿔 보세요';
    },
    steps: [
      {
        k: '예상', h: '무거운 어른이 타면<br>그네가 더 늦게 돌아올까요?', p: '그네의 길이도, 뒤로 당긴 각도 똑같아요. 먼저 골라 보세요.',
        s: {l: 1.5, m: 1, th: 15}, b: {l: 1.5, m: 0, th: 15}, act: 'm', show: [], fix: 1, ui: {wait: 1, L: 1.5},
        ask: ['더 늦게 돌아온다', '똑같이 돌아온다', '더 빨리 돌아온다'],
        a: {
          h: '똑같이 돌아와요.<br>둘 다 2.4초 걸려요', p: ['무거우니 굼뜰 것 같지요. 그런데 오가는 내내 두 사람이 나란히 움직여요.', '맞아요. 오가는 내내 두 사람이 나란히 움직여요.', '무거우니 세게 내려올 것 같지요. 그런데 오가는 내내 두 사람이 나란히 움직여요.'],
          show: ['T'], ui: {L: 1.5},
        },
        go: '왜 그럴까요?',
      },
      {
        k: '무게', h: '3배 세게 당기지만<br>몸도 3배 무거워요', p: '뒤로 당겼다 놓으면 중력이 그네를 가운데로 되돌려요. 어른은 3배 세게 당겨지지만 3배 무거워서 그만큼 잘 안 움직여요. 그래서 빨라지는 정도가 똑같아요.',
        s: {l: 1.5, m: 1, th: 15}, b: {l: 1.5, m: 0, th: 15}, act: 'm', show: ['F', 'a'], lit: ['m', 'F', 'a'], ui: {L: 1.5, pull: 1},
      },
      {
        k: '폭', h: '2배 넓게 흔들려도<br>함께 돌아와요', p: '갈 길이 2배지만 더 비탈진 곳에서 출발해서 거의 2배 세게 당겨져요. 그래서 걸리는 시간이 같아요. 아주 크게 흔들 때는 조금 길어지는데, 20°까지는 1%도 차이 나지 않아요.',
        s: {l: 1.5, m: 0, th: 20}, b: {l: 1.5, m: 0, th: 10}, act: 'l', show: ['s', 'F', 'a', 'T'], lit: ['s', 'a', 'T'], ui: {L: 1.5, way: 1, ang: 1},
      },
      {
        k: '길이', h: '길이가 4배면<br>오가는 시간은 2배예요', p: '같은 각에서 놓으면 당겨지는 정도는 똑같은데 갈 길이 4배예요. 점점 빨라지면서 가니까 4배 먼 길에 2배의 시간만 걸려요.',
        s: {l: 4, m: 0, th: 15}, b: {l: 1, m: 0, th: 15}, act: 'l', lit: ['l', 's', 'T'], show: ['s', 'F', 'a', 'T'], ui: {way: 1, ang: 1, len: 1},
      },
      {
        k: '합치기', h: '무게와 폭은 지워지고<br>길이와 중력만 남아요', p: '작게 흔들리면 갈 길은 길이 × 각, 빨라지는 정도는 중력 × 각이에요. 둘을 나누면 각이 지워져요. 무게는 힘을 질량으로 나눌 때 이미 지워졌어요. <b>T = 2π√(l/g)</b>',
        s: {l: 4, m: 1, th: 15}, b: {l: 1, m: 0, th: 15}, act: 'l', ui: {way: 1, pull: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => swing.claim(m), p: '회색은 처음 그네예요. 막대를 움직이거나, 장면에서 매단 곳과 그네를 끌어 보세요. 지구의 중력은 g = π² = 9.87 m/s²로 뒀어요. <b>T = 2π√(l/g)</b>',
        s: {l: 2.25, m: 0, th: 15}, act: 'l', ui: {k: 1, ang: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '3초에 한 번 오가는 그네를<br>만들어 보세요', p: '길이가 1 m인 그네는 한 번 오가는 데 2초 걸려요. 길이를 맞춘 다음 놓아 보세요.',
            s: {l: 1, m: 0, th: 15}, b: {l: 1, m: 0, th: 15}, act: 'l', show: [], fix: ['m'], ui: {wait: 1, k: 2, noref: 1}, btn: '그네 놓기', throw: m => T1(m.s) + .35,
            ok: m => abs(T1(m.s) - 3) < .02, yes: '맞았어요. 2.25 m면 3초예요', yp: '시간이 1.5배가 되려면 길이는 1.5 × 1.5 = 2.25배여야 해요. 주기의 제곱이 길이에 비례하거든요. <b>T² = (4π²/g) l</b>',
            no: m => `${num(T1(m.s), 1)}초 만에 돌아왔어요. ${T1(m.s) < 3 ? '더 길어야' : '더 짧아야'} 해요. 길이가 4배일 때 시간이 2배였던 것을 떠올려 보세요.`,
          },
          {
            h: '길이만 4배로 늘리면<br>맨 아래 속력과 주기는요?', p: '1 m 그네와 4 m 그네를 똑같이 15° 당겼다가 놓으려고 해요.',
            s: {l: 4, m: 0, th: 15}, b: {l: 1, m: 0, th: 15}, act: 'l', show: [], fix: 1, ui: {wait: 1, ang: 1, len: 1}, after: {wait: 0, vel: 1},
            ask: ['속력 4배, 주기 2배', '속력 2배, 주기 2배', '속력 2배, 주기 4배'], ok: 1, yes: '맞았어요. 둘 다 2배예요',
            yp: '같은 각이면 내려오는 높이도 4배예요. 맨 아래 속력은 √(2gh)라서 √4 = 2배, 주기도 √4 = 2배예요.',
            why: ['내려오는 높이가 4배인 것은 맞아요. 그런데 속력은 높이의 제곱근을 따라가요.', '', '갈 길이 4배인 것은 맞아요. 그런데 가는 동안 점점 빨라져요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {L: m.ui.L || 4, k: ''}; },
    tick(m, e) {
      const {mem, s, ui} = m, L = ui.L || 4;
      mem.L = still ? L : mem.L + (L - mem.L) * min(1, e * 5);
      const k = [s.l, s.m, s.th].map(v => num(v, 3)).join();
      if (k !== mem.k || ui.wait || m.hold) { if (!(still && k !== mem.k && !ui.wait)) m.t = 0; mem.k = k; }
    },
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo1(m), y = G.Y(m.s.l), p = on(G.x[1], y, (m.s.l + .66) * G.k, m.s.th * RAD), L = [{id: 'l', x: G.x[1], y}];
      return m.ui.k === 1 ? [...L, {id: 'th', x: p[0], y: p[1], r: 40}] : L;
    },
    pull(m, id, x, y) {
      const G = geo1(m);
      if (id === 'l') m.set({l: clamp(round(((G.yb - y) / G.k - HC) * 4) / 4, 1, 4)}, 'l');
      if (id === 'th') m.set({th: clamp(round(atan2(x - G.x[1], max(9, y - G.Y(m.s.l))) / RAD), 5, 20)});
    },
    draw(g, w, h, m) {
      const {s, b, ui, small, A} = m, fs = m.fs, G = geo1(m), {yb, k} = G, W = small ? 1.6 : 2.4, aw = small ? 4 : 6, hot = i => m.hot === i || m.hold === i;
      park(g, w, h, yb, A.x0, small);
      const hold = ui.pull && !ui.wait ? 1.3 : .35, cyc = ui.pull ? hold + 2 * max(T1(s), T1(b)) : 1e9, u = m.t % cyc, t = still && !ui.wait ? T1(s) * .12 : ui.wait ? 0 : max(0, u - hold);
      const list = ui.noref ? [[s, 1]] : [[b, 0], [s, 1]];
      const fk = (small ? .5 : .72) * (ui.L ? 1 : .8);
      for (const [S, i] of list) {
        const x = G.x[i], y = G.Y(S.l), th = lap(t, S), R = S.l * k, p = on(x, y, R, th), seat = on(x, y, R + .19 * k, th), pale = !i, T = T1(S), th0 = S.th * RAD, big = !!S.m;
        oval(g, x, yb + (small ? 5 : 8), k * (.5 + S.l * .22), small ? 5 : 9, '#eedcae');
        stand(g, x, y, yb, k, pale);
        pen.line(g, [[x, y], [x, yb - .2 * k]], 'rgba(70,90,110,.35)', 1.6, [4, 5]);
        /* 갈 길과 놓은 각 */
        if (ui.way) {
          arc(g, x, y, R, PI / 2 - th0, PI / 2, pale ? 'rgba(31,127,76,.42)' : WAY, small ? 4 : 6);
        }
        if (ui.ang || ui.k || ui.way) pen.line(g, [[x, y], on(x, y, R, th0)], pale ? 'rgba(80,96,112,.45)' : 'rgba(35,96,196,.5)', 1.8, [6, 5]);
        if (ui.ang) {
          const r = k * (small ? .55 : .5) * (S.l > 2 ? 1.6 : 1);
          arc(g, x, y, r, PI / 2 - th0, PI / 2, INK, 2);
          pen.text(g, `${num(S.th)}°`, x + r * sin(th0) + (small ? 9 : 12), y + r * .72, fs, {al: 'left', c: INK, w: 600});
        }
        rope(g, x, y, seat, pale, W);
        rider(g, ...p, th, k, pale ? PALE : big ? MOM : KID, big);
        /* 가운데로 당기는 힘. 길이는 힘에 비례한다 */
        if (ui.pull) {
          const F = abs(M.restoring(KG[S.m], GP, th)), L = F * fk * (small ? .62 : 1), d = th > 0 ? 1 : -1, q = [p[0] - d * cos(th) * L, p[1] + d * sin(th) * L];
          pen.arrow(g, ...p, ...q, pale ? '#e9a777' : PULL, aw);
          if (u < hold) pen.chip(g, `${num(F1(S))} N`, q[0] + (small ? 2 : 0), q[1] + (small ? 17 : 24), fs, {c: PULLT, W: w});
        }
        /* 맨 아래를 지나는 속력 */
        if (ui.vel) {
          const om = M.omega(S.l, GP), v = M.vMax(GP, S.l, th0), f = -sin(om * t), L = v * (small ? 26 : 62) * f;
          if (abs(f) > .06) pen.arrow(g, p[0], p[1], p[0] + cos(th) * L, p[1] - sin(th) * L, pale ? '#8fb0df' : VEL, aw);
          pen.chip(g, `맨 아래 ${num(v, 1)} m/s`, x, yb - (small ? 9 : 14), fs, {c: VEL, W: w});
        }
        /* 길이: 매단 곳부터 무게중심까지 */
        if (ui.k || ui.len) {
          const X = x - (small ? 12 : 20) - (yb - y) * .42 * .5;
          if (i || S.l !== s.l) { pen.span(g, X, y, X, y + R, pale ? GREY : LEN, small ? 2 : 2.6, small ? 4 : 6); pen.chip(g, `${trim(S.l, 2)} m`, X - (small ? 4 : 8), y + R / 2, fs, {al: 'right', c: pale ? '#4f5c68' : LEN, W: w}); }
        }
        /* 초시계: 처음 돌아온 순간에 멈춘다 */
        if (!ui.wait || ui.k === 2) {
          const n = min(6, floor((t + .02) / T)), Y = yb + (small ? 24 : 38), back = n > 0;
          pen.chip(g, back ? (small ? `${num(T, 1)}초` : `한 번 오가는 데 ${num(T, 1)}초`) : `${num(min(t, T), 1)}초`, x, Y, fs, {c: pale ? '#4f5c68' : TIME, W: w});
          const du = back ? t - n * T : 9;
          if (du < .5 && n < 6) { g.globalAlpha = 1 - du * 2; arc(g, ...on(x, y, R, th0), k * (.5 + du * .6), 0, 6.3, pale ? GREY : TIME, 3); g.globalAlpha = 1; }
        }
      }
      if (ui.k) for (const q of swing.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'l' ? LEN : INK, q.id === 'l' ? 'y' : 'x', hot(q.id), small ? 11 : 13);
    },
  };

  /* ══ 2. 가운데로 되돌리는 힘과 속력: 4 m 그네와 회전 놀이기구 ══ */
  const L4 = 4, W4 = M.omega(L4, GP), T4 = M.period(L4, GP), K4 = M.kEff(20, GP, L4), F2 = x => K4 * abs(x), v2 = s => W4 * Math.sqrt(max(0, s.A * s.A - s.x * s.x));
  const tilt = x => asin(clamp(x / L4, -.5, .5));
  const geo2 = m => {
    const {w, h, A, small, mem} = m, W = (A.tx || w) - A.x0, H = h - A.y0, z = mem.z, q = mem.gx;
    const k = mix(mix(min(H * .32, W / 4.3), min(H * .3, W * (small ? .5 : .55) / 3.1), q), H * .275, z), yc = mix(A.y0 + H * (small ? .46 : .5), A.y0 + k * .78, z), cx = A.x0 + W * mix(.5, small ? .255 : .29, q);
    return {k, cx, yc, py: yc - L4 * k, yg: yc + k * .78, W, H, ry: yc + k * .78 + k * 1.22, sq: .36, at: x => on(cx, yc - L4 * k, L4 * k, tilt(x))};
  };
  /* 회전 놀이기구에 앉은 아이 (앞에서 본 모습) */
  const sitter = (g, x, y, k) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    for (const s of [-1, 1]) { pen.line(g, [[s * .07, -.1], [s * .1, .2]], '#39607a', .1); pen.line(g, [[s * .1, .22], [s * .12, .24]], '#c2453a', .08); }
    pen.line(g, [[0, -.15], [0, -.36]], '#d8785a', .24);
    for (const s of [-1, 1]) pen.line(g, [[s * .13, -.36], [s * .2, -.2], [s * .1, -.1]], '#eec39c', .06);
    pen.line(g, [[0, -.46], [0, -.52]], '#eec39c', .08);
    pen.dot(g, 0, -.63, .125, '#eec39c');
    g.beginPath();
    g.arc(0, -.65, .135, PI * .93, PI * 2.07);
    g.fillStyle = '#5a4030';
    g.fill();
    g.restore();
  };
  /* 회전 놀이기구: 비스듬히 내려다본 원판. ph 는 도는 각 */
  const disc = (g, G, r, ph, kid, small) => {
    const {cx, ry, k, sq} = G, R = r * k + k * .16, d = k * .11, col = ['#e98a5c', '#f6d9a4'];
    oval(g, cx + k * .04, ry + d + k * .07, R * 1.05, R * sq * 1.1, 'rgba(80,80,40,.16)');
    oval(g, cx, ry + d, R, R * sq, '#b9643c');
    g.fillStyle = '#b9643c';
    g.fillRect(cx - R, ry, 2 * R, d);
    g.save();
    g.translate(cx, ry);
    g.scale(1, sq);
    g.rotate(-ph);
    for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i * PI / 6, (i + 1) * PI / 6 + .01); g.closePath(); g.fillStyle = col[i % 2]; g.fill(); }
    g.restore();
    g.save();
    g.translate(cx, ry);
    g.scale(1, sq);
    arc(g, 0, 0, r * k, 0, 6.3, 'rgba(255,255,255,.95)', small ? 2 : 3, [5, 5]);
    g.restore();
    const p = [cx + r * k * cos(ph), ry - r * k * sq * sin(ph)], post = () => { pen.line(g, [[cx, ry], [cx, ry - k * .62]], '#7f90a0', k * .06); oval(g, cx, ry - k * .62, k * .24, k * .09, '#7f90a0'); oval(g, cx, ry - k * .64, k * .19, k * .06, '#eef2f5'); };
    if (sin(ph) >= 0) { if (kid) sitter(g, p[0], p[1] - k * .08, k); post(); } else { post(); if (kid) sitter(g, p[0], p[1] - k * .08, k); }
    return p;
  };
  /* 한 번 오가는 동안의 위치 · 속도 · 가속도 */
  const waves = (g, m, G) => {
    const {small, w, h, A, ui, s, mem} = m, fs = m.fs, X1 = A.tx || w, x0 = small ? w * .5 : A.x0 + G.W * .57, x1 = X1 - (small ? 6 : 26), y0 = A.y0 + (small ? 2 : 14), y1 = h - (small ? 6 : 22), n = 3, H = (y1 - y0 - (small ? 20 : 34)) / n;
    g.save();
    g.globalAlpha = min(1, mem.gx * 1.4 - .2);
    if (g.globalAlpha <= .02) { g.restore(); return; }
    g.shadowColor = 'rgba(90,60,20,.16)';
    g.shadowBlur = 10;
    pen.box(g, x0, y0, x1 - x0, y1 - y0, small ? 8 : 14, 'rgba(255,255,255,.96)');
    g.shadowBlur = 0;
    const a = x0 + (small ? 10 : 20), z = x1 - (small ? 10 : 20), X = t => a + (z - a) * t / T4, q = s.A / 1.2, now = ((mem.ph % (2 * PI)) + 2 * PI) % (2 * PI) / W4;
    const rows = [['위치', WAY, t => cos(W4 * t)], ['속도', VEL, t => -sin(W4 * t)], [ui.graph === 2 ? '가속도' : '당기는 힘', PULL, t => -cos(W4 * t)]];
    for (let i = 0; i <= 4; i++) pen.line(g, [[X(i), y0 + (small ? 6 : 14)], [X(i), y1 - (small ? 18 : 28)]], '#e6ebef', 1.4);
    rows.forEach(([name, c, f], i) => {
      const y = y0 + (small ? 4 : 10) + H * (i + .5), r = H * (small ? .33 : .36) * q, dim = ui.graph === 2 && i === 1;
      pen.line(g, [[a, y], [z, y]], C.line, 1.6);
      g.globalAlpha *= dim ? .35 : 1;
      pen.line(g, Array.from({length: 61}, (_, j) => [X(T4 * j / 60), y - r * f(T4 * j / 60)]), c, small ? 2.6 : 3.6);
      if (dim) g.globalAlpha /= .35;
      pen.text(g, name, [X(2), X(1), X(0) + 3][i], y0 + (small ? 4 : 10) + H * i + (small ? 9 : 14), fs, {al: i === 2 ? 'left' : 'center', c: c === PULL ? PULLT : c, w: 600});
      pen.dot(g, X(now), y - r * f(now), small ? 5 : 7, '#fff');
      pen.dot(g, X(now), y - r * f(now), small ? 3.6 : 5.2, c);
    });
    pen.line(g, [[X(now), y0 + (small ? 6 : 14)], [X(now), y1 - (small ? 18 : 28)]], 'rgba(70,90,110,.4)', 1.4);
    for (let i = 0; i <= 4; i++) pen.text(g, i === 4 ? '4초' : String(i), X(i) - (i === 4 ? 5 : 0), y1 - (small ? 9 : 14), small ? 13 : 14, {c: C.soft, halo: 0});
    g.restore();
  };
  const sync = m => { const a = acos(clamp(m.s.x / m.s.A, -1, 1)); m.mem.ph = sin(m.mem.ph) >= 0 ? a : 2 * PI - a; };
  const back = {
    k: '힘과 속력', nick: '되돌리는 힘과 속력',
    s: {x: 0, A: 1}, b: {x: 1, A: 1}, act: 'x', cols: '1.1fr 1.05fr 1.2fr',
    n: {
      x: {i: 1, at: [0, 0], n: '벗어난 거리', un: s => (s.x < -.005 ? 'm (왼쪽)' : 'm'), d: 2, min: -1.2, max: 1.2, step: .1, x0: -1.2, c: WAY, tag: () => ''},
      A: {i: 1, at: [0, 1], n: '놓은 곳의 거리', u: 'm', d: 1, min: .4, max: 1.2, step: .1, c: INK, tag: (s, b) => (s.A === b.A ? '' : times(s.A / b.A))},
      F: {at: [1, 0], n: '당기는 힘', d: 0, c: PULL, t: PULLT, f: s => -K4 * s.x, fmt: x => num(abs(x)), un: s => (abs(s.x) < .015 ? 'N' : s.x > 0 ? 'N ←' : 'N →'), e: s => `1 m마다 49 N × ${tint(WAY, num(abs(s.x), 2) + ' m')}`, tag: () => '', lo: () => -65, hi: () => 65},
      v: {at: [2, .5], n: '속력', u: 'm/s', d: 2, c: VEL, f: v2, e: s => `1.57 × √(${tint(INK, num(s.A, 1) + '²')} − ${tint(WAY, num(abs(s.x), 2) + '²')})`, tag: () => '', lo: () => 0, hi: () => 2.1},
    },
    l: [['x', 'F', '멀수록 세게'], ['F', 'v', '당기는 동안 빨라져요'], ['A', 'v', '멀리서 놓을수록 오래 빨라져요']],
    claim(m) {
      const q = m.s.A / m.b.A;
      return one(q) ? '아이를 끌었다가<br>놓아 보세요' : `${times(q)} 거리에서 놓으면<br>가장 빠를 때의 속력도 ${be(times(q))}`;
    },
    steps: [
      {
        k: '예상', h: '맨 아래를 가장 빠르게 지날 때<br>그네를 앞으로 당기는 힘은요?', p: '오른쪽에서 놓은 그네가 지금 왼쪽으로 맨 아래를 지나고 있어요. 먼저 골라 보세요.',
        s: {x: 0, A: 1}, show: [], fix: 1, ui: {stop: 1, dash: 1}, ask: ['이때 가장 세다', '이때 0이다', '언제나 같다'],
        a: {
          h: '맨 아래에서는 0이에요.<br>힘은 양 끝에서 가장 세요', p: ['빠르니까 세게 당겨질 것 같지요. 주황 화살표를 보세요. 맨 아래로 올수록 짧아져요.', '맞아요. 주황 화살표를 보세요. 맨 아래로 올수록 짧아져요.', '화살표 길이가 계속 바뀌지요. 맨 아래로 올수록 짧아지고, 지나가면 반대로 당겨요.'],
          show: ['F'], ui: {pull: 1},
        },
        go: '왜 그럴까요?',
      },
      {
        k: '힘', h: '2배 멀리 벗어나면<br>2배 세게 되돌려요', p: '중력의 대부분은 줄이 버티고, 남은 몫이 호를 따라 가운데로 당겨요. 이렇게 벗어난 거리에 비례하는 힘으로 흔들리는 운동이 <b>단진동</b>이에요. 아이를 끌어 보세요.',
        s: {x: 1, A: 1}, show: ['F'], lit: ['x', 'F'], ui: {pull: 1, map: 1, k: 2},
      },
      {
        k: '속력', h: '힘이 가장 셀 때 멈춰 있고<br>힘이 0일 때 가장 빨라요', p: '끝에서는 세게 당겨지지만 이제 막 움직이려는 순간이에요. 내려오는 내내 빨라져서 맨 아래에서 가장 빠르고, 지나치면 힘이 반대로 걸려 느려져요. 아래 점은 0.25초마다 찍은 자리예요.',
        s: {x: 1, A: 1}, lit: ['F', 'v', 'A'], ui: {pull: 1, vel: 1, graph: 1, dots: 1},
      },
      {
        k: '그림자', h: '빙글빙글 도는 아이와<br>언제나 위아래로 나란해요', p: '일정한 빠르기로 도는 아이를 옆에서 보면 양 끝에서는 느리고 가운데에서는 빨라 보여요. 그네가 바로 그 그림자처럼 움직여요. 끝에서 맨 아래까지는 한 바퀴의 4분의 1이에요. <b>x = A cos ωt</b>',
        s: {x: 1, A: 1}, show: ['v'], lit: ['x', 'A', 'v'], ui: {round: 1, vel: 1},
      },
      {
        k: '그래프', h: '가속도는 위치 그래프를<br>뒤집은 모양이에요', p: '오른쪽으로 벗어나면 왼쪽으로 당겨지니까요. 속도는 위치보다 4분의 1 주기 어긋나서, 위치가 0일 때 가장 커요. <b>a = −ω²x</b>',
        s: {x: 1, A: 1}, lit: ['x', 'F'], ui: {pull: 1, graph: 2},
      },
      {
        k: '바꿔 보기', free: 1, h: m => back.claim(m), p: '아이를 끌었다가 놓으면 그 자리에서 다시 출발해요. 멀리서 놓아도 한 번 오가는 데는 똑같이 4초 걸려요. <b>v = Aω</b>는 맨 아래의 속력이에요.',
        s: {x: 1, A: 1}, act: 'A', ui: {pull: 1, vel: 1, graph: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '힘이 끝에서의 절반인 곳에<br>아이를 옮겨 보세요', p: '오른쪽으로 1 m 떨어진 곳에서 놓은 그네예요. 아이나 막대를 끌어 놓고 힘을 재 보세요.',
            s: {x: 1, A: 1}, show: [], fix: ['A'], ui: {stop: 1, k: 3, tick: 1}, after: {pull: 1, map: 1, tick: 0, k: 0}, btn: '힘 재 보기', ok: m => abs(abs(m.s.x) - .5) < .04,
            yes: '맞았어요. 0.5 m, 딱 중간이에요', yp: '벗어난 거리가 절반이면 힘도 절반이에요. 끝에서는 49 N, 여기서는 25 N이에요.',
            no: m => `여기서는 ${num(F2(m.s.x))} N이에요. 끝(49 N)의 절반${F2(m.s.x) > 24.6 ? '보다 커요. 가운데로 더 옮겨 보세요.' : '이 안 돼요. 바깥으로 더 옮겨 보세요.'}`,
          },
          {
            h: '끝에서 맨 아래까지 1초 걸려요.<br>0.5초 뒤에는 어디쯤일까요?', p: '한 번 오가는 데 4초 걸리는 그네를 오른쪽 끝에서 놓았어요.',
            s: {x: 1, A: 1}, show: [], fix: 1, ui: {stop: 1, tick: 1, half: 1}, after: {half: 2}, then: m => m.to({x: cos(PI / 4)}, 900),
            ask: ['중간보다 덜 갔다', '딱 중간', '중간보다 더 갔다'], ok: 0, yes: '맞았어요. 아직 0.3 m밖에 못 갔어요', yp: '양 끝에서는 느리고 가운데로 갈수록 빨라요. 그래서 앞의 0.5초에 0.3 m, 뒤의 0.5초에 0.7 m를 가요.',
            why: ['', '빠르기가 일정할 때의 답이에요. 그네는 끝에서 멈췄다가 출발해요.', '출발할 때가 가장 빠르다고 본 거예요. 끝에서는 속력이 0이에요.'],
          },
          {
            h: '흔들리는 그네에 대한 설명으로<br>옳은 것은 어느 것일까요?', p: '15° 정도로 작게 흔들리는 그네예요.',
            s: {x: 1, A: 1}, show: [], fix: 1, ui: {pull: 0}, after: {stop: 1, tens: 1}, then: m => { m.s.x = 0; },
            ask: ['호 방향 가속도는 끝에서 가장 크다', '맨 아래에서 줄의 장력은 무게와 같다', '질량이 2배면 주기는 √2배가 된다'], ok: 0,
            yes: '맞았어요. 끝에서 가장 세게 당겨져요', yp: '맨 아래에서는 위로 꺾어 도는 힘이 더 필요해서 장력이 무게보다 커요(mg + mv²/l). 끝에서는 mg cos θ₀로 무게보다 조금 작아요.',
            why: ['', '맨 아래에서도 원을 그리며 위로 꺾이는 중이에요. 무게만큼만 당기면 똑바로 날아가 버려요.', '질량이 2배면 당기는 힘도 2배예요. 무거운 어른과 아이가 나란히 흔들렸던 것을 떠올려 보세요.'],
          },
        ],
      },
    ],
    enter(m, st) {
      const u = m.ui;
      m.mem = {ph: 0, z: u.round ? 1 : 0, gx: u.graph ? 1 : 0, rest: 0};
      const x = st && st.s ? st.s.x : m.s.x, A = st && st.s ? st.s.A : m.s.A;
      m.mem.ph = acos(clamp(x / A, -1, 1));
    },
    touch(m, id) { if (m.mem) m.mem.rest = id === 'x' ? 1.6 : 0; },
    tick(m, e) {
      const {mem, ui, s} = m, k = still ? 1 : min(1, e * 6);
      if (mem.ph == null) return;
      mem.z += ((ui.round ? 1 : 0) - mem.z) * k;
      mem.gx += ((ui.graph ? 1 : 0) - mem.gx) * k;
      if (abs(s.x) > s.A) s.x = sign(s.x) * s.A;
      if (m.hold || ui.stop) { sync(m); return; }
      if (mem.rest > 0) { mem.rest -= e; sync(m); return; }
      if (m.tw && m.tw.a.x) return;
      mem.ph = (mem.ph + e * W4) % (2 * PI);
      s.x = s.A * cos(mem.ph);
    },
    knobs(m) {
      if (!m.ui.k) return [];
      const p = geo2(m).at(m.s.x);
      return [{id: 'kid', x: p[0], y: p[1], r: m.small ? 44 : 70}];
    },
    pull(m, id, x) {
      const G = geo2(m), X = clamp((x - G.cx) / G.k, -1.2, 1.2);
      if (m.ui.k === 3) { m.set({x: clamp(round(X * 20) / 20, -1, 1)}, 'x'); return; }
      const A = clamp(round(abs(X) * 10) / 10, .4, 1.2);
      m.set({A, x: (X < 0 ? -1 : 1) * A}, m.ui.k === 1 ? 'A' : 'x');
    },
    drop(m) { sync(m); m.mem.rest = 0; },
    draw(g, w, h, m) {
      const {s, ui, small, A, mem} = m, fs = m.fs, G = geo2(m), {k, cx, py, yg} = G, aw = small ? 4 : 6, p = G.at(s.x), th = tilt(s.x), X = x => cx + (G.at(x)[0] - cx);
      park(g, w, h, yg, A.x0, small, 1);
      oval(g, cx, yg + (small ? 5 : 9), k * 1.35, small ? 6 : 12, '#f1dcab');
      const d = (yg - py) * .3;
      for (const q of [-1, 1]) { pen.line(g, [[cx, py], [cx + q * d, yg + 3]], '#b7c1c9', k * .085); pen.line(g, [[cx - k * .012, py], [cx + q * d - k * .012, yg]], '#d5dce1', k * .03); }
      pen.line(g, [[cx, py], [cx, yg]], 'rgba(90,80,60,.35)', 1.6, [4, 5]);
      /* 지나가는 길 */
      arc(g, cx, py, L4 * k, PI / 2 - tilt(s.A), PI / 2 + tilt(s.A), 'rgba(31,127,76,.3)', small ? 3 : 4);
      const ticks = (y, all) => { for (const v of all || [-1, -.5, 0, .5, 1]) { pen.line(g, [[X(v), y - 4], [X(v), y + 4]], '#8a7a45', 2); if (!small || v % 1 === 0) pen.text(g, `${v < 0 ? '−' : ''}${abs(v)}${v === 1 ? ' m' : ''}`, X(v), y + (small ? 13 : 17), small ? 13 : 14, {c: '#6b5c2e', halo: 0}); } };
      /* 자리마다 당기는 힘 */
      const fL = f => f / 49.35 * k * (small ? .52 : .46), my = yg + (small ? 26 : 34);
      if (ui.map) {
        for (const v of [-1, -.5, .5, 1]) {
          const x = X(v), me = abs(v - s.x) < .03;
          pen.arrow(g, x, my, x - sign(v) * fL(F2(v)) * (small ? .9 : 1), my, me ? PULL : '#eda573', small ? 4 : 6);
          pen.dot(g, x, my, small ? 3.5 : 5, WAY);
          pen.text(g, `${num(F2(v))}${small && v < 1 ? '' : ' N'}`, x - sign(v) * fL(F2(v)) * .5, my + (small ? 16 : 22), fs, {c: PULLT, w: 600});
        }
        pen.dot(g, X(0), my, small ? 3.5 : 5, WAY);
        pen.text(g, '0', X(0), my + (small ? 16 : 22), fs, {c: PULLT, w: 600});
      }
      if (ui.tick) ticks(yg + (small ? 14 : 22));
      /* 같은 시간마다 찍은 자리 */
      if (ui.dots) {
        for (let i = 0; i <= 8; i++) pen.dot(g, X(s.A * cos(i * PI / 8)), yg + (small ? 18 : 28), small ? 4 : 6, 'rgba(31,127,76,.75)');
      }
      if (ui.half) {
        const y = yg + (small ? 40 : 60), q = cos(PI / 4);
        if (ui.half === 2) for (const [a, b2, c, t] of [[1, q, WAY, '앞 0.5초'], [q, 0, VEL, '뒤 0.5초']]) { pen.span(g, X(a) - 2, y, X(b2) + 2, y, c, 3, 6); pen.chip(g, t, c === VEL ? X(q / 2) : X(q) + (small ? 5 : 10), y + (small ? 18 : 24), fs, {al: c === VEL ? 'center' : 'left', c, W: w}); }
        pen.line(g, [[X(1), G.at(1)[1]], [X(1), y + 7]], 'rgba(31,127,76,.5)', 1.6, [3, 4]);
        if (ui.half === 1) pen.chip(g, '0.5초 뒤에는?', X(.5), y - (small ? 0 : 4), fs, {c: WAY, W: w});
      }
      /* 회전 놀이기구 */
      if (mem.z > .5) {
        const a = (mem.z - .5) * 2;
        g.save();
        g.globalAlpha = a;
        const q = disc(g, G, s.A, mem.ph, 1, small);
        pen.line(g, [[q[0], q[1] - k * .86], [p[0], p[1] + k * .5]], 'rgba(31,127,76,.75)', 2, [4, 5]);
        g.restore();
      }
      const seat = on(cx, py, (L4 + .19) * k, th);
      if (ui.dash) for (const q of [.16, .28, .4]) { const a = G.at(q + .28); pen.line(g, [[a[0], a[1] - k * (.9 - q * 1.4)], [a[0] + k * .3, a[1] - k * (.9 - q * 1.4)]], 'rgba(90,110,130,.5)', small ? 2 : 3); }
      rope(g, cx, py, seat, 0, small ? 1.8 : 2.6);
      /* 줄은 화면 위로 이어진다. 맨 위 단추와 겹치지 않게 흐린다 */
      if (A.y0 > 30) pen.fade(g, A.x0 - 40, 0, w - A.x0 + 40, A.y0 + 34, 'rgba(255,227,191,1)', 'rgba(255,227,191,1)', 'rgba(255,228,194,0)');
      rider(g, ...p, th, k, KID);
      if (ui.k && !small && !m.hold) pen.text(g, '끌어 보세요', p[0] + k * .2, p[1] - k * .5, fs - 1, {al: 'left', c: C.soft});
      const along = (L, y = 0) => [p[0] + cos(th) * L + sin(th) * y, p[1] - sin(th) * L + cos(th) * y];
      if (ui.pull && abs(s.x) > .03) {
        const f = -sign(s.x) * fL(F2(s.x));
        pen.arrow(g, ...p, ...along(f), PULL, aw + 1);
      }
      if (ui.pull && !ui.map && !small && abs(s.x) < .06) pen.chip(g, '힘 0', p[0], p[1] - k * .82, fs, {c: PULLT, W: w});
      if (ui.vel) {
        const v = -sin(mem.ph) * s.A * W4 * (m.hold ? 0 : 1), L = v * k * .5;
        if (abs(v) > .06) pen.arrow(g, ...along(0, k * .62), ...along(L, k * .62), VEL, aw + 1);
      }
      if (ui.tens) {
        const W = 197.4, N = M.tensionBottom(20, GP, L4, asin(1 / L4)), q = k * (small ? .85 : 1) / W, x = p[0];
        pen.arrow(g, x, p[1], x, p[1] + W * q, INK, aw);
        pen.arrow(g, x, p[1], x, p[1] - N * q, TIME, aw);
        pen.chip(g, `무게 ${num(W)} N`, x + (small ? 14 : 24), p[1] + W * q * .82, fs, {al: 'left', c: INK, W: w});
        pen.chip(g, `장력 ${num(N)} N`, x + (small ? 18 : 30), p[1] - N * q * .92, fs, {al: 'left', c: TIME, W: w});
      }
      if (ui.k === 3 || ui.tick) pen.line(g, [[p[0], p[1] + k * .55], [p[0], yg + (small ? 6 : 12)]], 'rgba(31,127,76,.6)', 2, [3, 4]);
      if (mem.gx > .15) waves(g, m, G);
    },
  };

  /* ══ 3. 괘종시계의 추 ══ */
  const GS = [GP, GP / 4], T3 = s => M.period(s.l, GS[s.g]), SPOT = ['지구', '중력이 1/4인 행성'], TH3 = 11 * RAD, KE = C.blue, UE = C.green;
  const swayed = m => TH3 * cos(2 * PI * m.mem.tm / T3(m.s));
  const geo3 = m => {
    const {w, h, A, small, ui} = m, X1 = A.tx || w, W = X1 - A.x0, H = h - A.y0, yb = h - (small ? 16 : 34), k = (yb - A.y0 - (small ? 4 : 8)) / 2.08;
    return {W, H, yb, k, X1, x: ui.two ? [A.x0 + W * (small ? .2 : .21), A.x0 + W * .7] : [A.x0 + W * (small ? .2 : .2), A.x0 + W * (small ? .2 : .2)], top: yb - 2.03 * k, py: yb - 1.42 * k};
  };
  /* 방(지구)과 행성의 바탕을 x0~x1 에 그린다 */
  const place = (g, h, x0, x1, yb, planet, small, m) => {
    const W = x1 - x0;
    if (W < 1) return;
    g.save();
    g.beginPath();
    g.rect(x0, 0, W, h);
    g.clip();
    if (!planet) {
      pen.fade(g, x0, 0, W, h, '#f8efdd', '#fdf8ee');
      for (let x = floor(x0 / 44) * 44; x < x1; x += 44) g.fillStyle = 'rgba(226,205,165,.28)', g.fillRect(x, 0, 20, yb - (small ? 34 : 86));
      g.fillStyle = '#fffaf0';
      g.fillRect(x0, yb - (small ? 34 : 86), W, small ? 34 : 86);
      g.fillStyle = '#e5d3b1';
      g.fillRect(x0, yb - (small ? 34 : 86), W, small ? 3 : 5);
      for (let x = floor(x0 / 90) * 90; x < x1; x += 90) g.fillRect(x, yb - (small ? 26 : 70), 2, small ? 26 : 70);
      g.fillStyle = '#d9b585';
      g.fillRect(x0, yb, W, h - yb);
      g.fillStyle = '#c49a68';
      g.fillRect(x0, yb, W, 3);
    } else {
      pen.fade(g, x0, 0, W, h, '#d9d0ee', '#fbeadf');
      for (let i = 0; i < 26; i++) pen.dot(g, x0 + abs(sin(i * 12.99 + 1) * 4375.85 % 1) * W, abs(sin(i * 78.23 + 2) * 2375.13 % 1) * yb * .62, small ? .9 : 1.5, 'rgba(255,255,255,.95)');
      const c = [x0 + W * .85, m.A.y0 + (yb - m.A.y0) * .16], r = small ? 13 : 30;
      if (!m.ui.graph && !m.ui.bars && !m.ui.two) {
        pen.ball(g, ...c, r, '#e7b48b');
        g.save(); g.translate(...c); g.rotate(-.3); g.scale(1, .26); arc(g, 0, 0, r * 1.7, -.35, 3.5, '#c79a78', small ? 3 : 7); g.restore();
      }
      g.fillStyle = '#ebcbb0';
      g.beginPath();
      g.moveTo(x0, yb);
      for (let i = 0; i <= 8; i++) g.lineTo(x0 + W * i / 8, yb - (small ? 12 : 30) * (.5 + .5 * sin(i * 2.1 + 1)));
      g.lineTo(x1, yb);
      g.fill();
      g.fillStyle = '#dcae8b';
      g.fillRect(x0, yb, W, h - yb);
      for (const q of [.12, .47, .8]) { oval(g, x0 + W * q, yb + (h - yb) * .5, W * .06, (h - yb) * .16, '#c79471'); oval(g, x0 + W * q, yb + (h - yb) * .56, W * .052, (h - yb) * .11, '#d5a27f'); }
    }
    g.restore();
  };
  /* 괘종시계. th 추의 기운 각, sec 시계가 가리키는 초, l 추의 길이 */
  const clock = (g, G, x, l, th, sec, small, pale) => {
    const {k, yb, top, py} = G, bw = k * .33, wood = pale ? '#c9b79f' : '#a5693a', dark = pale ? '#b3a089' : '#83502a', lite = pale ? '#ddd0bd' : '#c1864f';
    oval(g, x + k * .05, yb + k * .015, bw * 1.35, k * .04, 'rgba(70,45,20,.18)');
    /* 받침과 몸통 */
    pen.box(g, x - bw * 1.12, yb - k * .24, bw * 2.24, k * .24, k * .015, wood);
    pen.box(g, x - bw * 1.2, yb - k * .035, bw * 2.4, k * .045, k * .01, dark);
    pen.box(g, x - bw * .94, yb - k * 1.52, bw * 1.88, k * 1.3, k * .015, wood);
    pen.box(g, x - bw * .94, yb - k * 1.52, bw * .12, k * 1.3, 0, lite);
    /* 유리문 안 */
    const y0 = yb - k * 1.47, y1 = yb - k * .27;
    pen.box(g, x - bw * .76, y0, bw * 1.52, y1 - y0, k * .02, dark);
    g.save();
    g.beginPath();
    g.roundRect(x - bw * .71, y0 + k * .02, bw * 1.42, y1 - y0 - k * .04, k * .015);
    g.clip();
    pen.fade(g, x - bw, y0, bw * 2, y1 - y0, '#f3e6cf', '#fbf4e6');
    pen.line(g, [[x, py], [x, y1]], 'rgba(120,90,60,.3)', 1.2, [3, 4]);
    const p = on(x, py, l * k, th), r = k * .085;
    pen.line(g, [[x, py], p], '#7a6a4a', small ? 2 : 3.4);
    pen.ball(g, ...p, r, '#d9a432');
    arc(g, ...p, r * .72, 0, 6.3, 'rgba(120,80,10,.35)', small ? .8 : 1.4);
    pen.area(g, [[x - bw * .6, y0], [x - bw * .2, y0], [x - bw * .5, y1], [x - bw * .9, y1]], 'rgba(255,255,255,.22)');
    g.restore();
    /* 머리와 숫자판 */
    const cy = top + k * .3, R = k * .215;
    pen.area(g, [[x - bw * 1.12, top + k * .09], [x, top - k * .03], [x + bw * 1.12, top + k * .09]], dark);
    pen.box(g, x - bw * 1.05, top + k * .07, bw * 2.1, k * .47, k * .02, wood);
    pen.box(g, x - bw * 1.12, top + k * .52, bw * 2.24, k * .04, k * .01, dark);
    pen.dot(g, x, cy, R * 1.1, dark);
    pen.dot(g, x, cy, R, '#fffdf7');
    for (let i = 0; i < 12; i++) { const a = i * PI / 6, q = i % 3 ? .86 : .78; pen.line(g, [[x + R * q * sin(a), cy - R * q * cos(a)], [x + R * .93 * sin(a), cy - R * .93 * cos(a)]], '#5c4a36', small ? 1.1 : i % 3 ? 1.6 : 2.6); }
    const hand = (a, r2, c, W) => pen.line(g, [[x, cy], [x + R * r2 * sin(a), cy - R * r2 * cos(a)]], c, W);
    hand(10.15 / 12 * 2 * PI, .48, '#3b3026', small ? 2 : 4);
    hand(9 / 60 * 2 * PI, .7, '#3b3026', small ? 1.5 : 3);
    hand(sec / 60 * 2 * PI, .84, C.red, small ? 1.3 : 2);
    pen.dot(g, x, cy, small ? 1.8 : 3.4, '#3b3026');
    return p;
  };
  /* 에너지–시간 그래프. 가로는 0~4초 */
  const card3 = (g, m, G) => {
    const {small, w, h, A, s, ui, mem} = m, fs = m.fs, x0 = small ? w * .4 : A.x0 + G.W * .42, x1 = G.X1 - (small ? 6 : 28), y0 = A.y0 + (small ? 2 : 20), y1 = h - (small ? 8 : 54);
    g.save();
    g.shadowColor = 'rgba(90,60,20,.18)';
    g.shadowBlur = 10;
    pen.box(g, x0, y0, x1 - x0, y1 - y0, small ? 8 : 14, 'rgba(255,255,255,.96)');
    g.restore();
    const T = T3(s), om = 2 * PI / T, u = mem.u, K = sin(om * u) ** 2;
    if (ui.bars) {
      const yb = y1 - (small ? 26 : 44), H = yb - y0 - (small ? 26 : 56), bw = (x1 - x0) * .2, X = [x0 + (x1 - x0) * .3, x0 + (x1 - x0) * .7];
      pen.line(g, [[x0 + 14, yb], [x1 - 14, yb]], C.line, 2);
      pen.line(g, [[x0 + 14, yb - H], [x1 - 14, yb - H]], '#b9c3cb', 1.6, [5, 5]);
      pen.text(g, small ? '둘의 합' : '둘의 합은 언제나 여기까지', x0 + (x1 - x0) / 2, yb - H - (small ? 11 : 17), fs - (small ? 0 : 1), {c: C.soft, halo: 0});
      [[1 - K, UE, '위치 에너지'], [K, KE, '운동 에너지']].forEach(([v, c, t], i) => {
        pen.box(g, X[i] - bw / 2, yb - H, bw, H, 6, i ? '#e9effa' : '#e6f2ea');
        if (H * v > 1) pen.box(g, X[i] - bw / 2, yb - H * v, bw, H * v, min(6, H * v / 2), c);
        pen.text(g, small ? t.replace(' 에너지', '') : t, X[i], yb + (small ? 13 : 22), fs, {c, w: 600, halo: 0});
      });
      return;
    }
    const a = x0 + (small ? 10 : 26), z = x1 - (small ? 14 : 30), X = t => a + (z - a) * t / 4, yb = y1 - (small ? 70 : 118), H = yb - y0 - (small ? 30 : 58), Y = v => yb - H * v, N = 120, f = t => sin(om * t) ** 2;
    const pts = Array.from({length: N + 1}, (_, i) => [X(4 * i / N), Y(f(4 * i / N))]);
    if (ui.graph === 1) pen.line(g, pts.map(([x, y]) => [x, yb + yb - H - y]), 'rgba(31,127,76,.55)', small ? 2 : 2.6, [6, 5]);
    pen.area(g, [[a, yb], ...pts, [z, yb]], 'rgba(35,96,196,.12)');
    pen.line(g, pts, KE, small ? 2.8 : 4);
    pen.line(g, [[a, yb], [z, yb]], '#aab5be', 1.8);
    pen.text(g, '운동 에너지', a + (small ? 0 : 2), y0 + (small ? 13 : 24), fs, {al: 'left', c: KE, w: 600, halo: 0});
    if (ui.graph === 1 && !small) pen.text(g, '위치 에너지', a + 104, y0 + 24, fs, {al: 'left', c: UE, w: 600, halo: 0});
    for (let i = 0; i <= 4; i++) { pen.line(g, [[X(i), yb], [X(i), yb + 5]], '#aab5be', 1.8); pen.text(g, i === 4 ? '4초' : String(i), X(i) - (i === 4 && small ? 4 : 0), yb + (small ? 13 : 18), small ? 13 : 14, {c: C.soft, halo: 0}); }
    pen.line(g, [[X(u), y0 + (small ? 22 : 40)], [X(u), yb]], 'rgba(70,90,110,.45)', 1.6);
    pen.dot(g, X(u), Y(f(u)), small ? 5.5 : 8, '#fff');
    pen.dot(g, X(u), Y(f(u)), small ? 4 : 6, KE);
    if (ui.marks) {
      const t1 = T / 4, t2 = T * .75, e = min(4, T), y = yb + (small ? 33 : 46), y2 = yb + (small ? 57 : 84);
      /* 짧은 자에는 글자표를 오른쪽 옆에 붙인다 */
      const brace = (p, q, v, c, text) => { const o = pen.wide(g, text, fs) + fs * 1.1 + (small ? 14 : 30) < q - p; pen.span(g, p, v, q, v, c, small ? 2.4 : 3.2, 6); pen.chip(g, text, o ? (p + q) / 2 : q + (small ? 5 : 10), v, fs, {c, al: o ? 'center' : 'left'}); };
      if (t2 <= 4) { for (const t of [t1, t2]) pen.line(g, [[X(t), Y(1)], [X(t), y + 5]], 'rgba(35,96,196,.45)', 1.6, [3, 4]); brace(X(t1), X(t2), y, KE, ui.marks === 2 ? '봉우리 사이' : `봉우리 사이 ${trim(T / 2, 2)}초`); }
      if (T <= 4.01) brace(X(0), X(e), y2, TIME, ui.marks === 2 ? '한 번 오감' : `${small ? '주기' : '한 번 오가는 데'} ${trim(T, 2)}초`);
    }
  };
  const tock = {
    k: '시계추', nick: '괘종시계의 추',
    s: {l: 1, g: 0}, b: {l: 1, g: 0}, act: 'l', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      l: {i: 1, at: [0, 0], n: '추의 길이', u: 'm', d: 2, min: .2, max: 1, step: .05, c: LEN},
      g: {i: 1, at: [0, 1], n: '시계가 있는 곳', opts: ['지구', '중력 1/4'], c: '#8f5a2b'},
      T: {at: [1, .5], n: '한 번 오가는 시간', u: '초', d: 2, c: TIME, f: T3, e: s => `2π√(${tint(LEN, num(s.l, 2))} ÷ ${tint('#8f5a2b', num(GS[s.g], 2))})`},
      K: {at: [2, .5], n: '똑딱 소리의 간격', u: '초', d: 2, c: KE, f: s => T3(s) / 2, e: s => `${tint(TIME, num(T3(s), 2) + '초')} ÷ 2`},
    },
    l: [['l', 'T', '길수록 천천히'], ['g', 'T', '약하게 당기면 천천히'], ['T', 'K', '한 번 오갈 때 두 번']],
    claim(m) {
      const {s, b} = m, q = T3(s) / T3(b);
      if (s.g === b.g && one(s.l / b.l)) return '추의 길이와 장소를<br>바꿔 보세요';
      if (one(q)) return '짧은 추를 행성에 가져가니<br>지구의 긴 추와 똑같이 가요';
      if (s.g === b.g) return `추의 길이가 ${times(s.l / b.l)}면<br>오가는 시간은 ${be(times(q))}`;
      if (one(s.l / b.l)) return '중력이 1/4이면<br>한 번 오가는 시간이 2배예요';
      return `길이와 중력을 다 바꾸니<br>오가는 시간이 ${be(times(q))}`;
    },
    steps: [
      {
        k: '예상', h: '똑, 딱 사이가 1초예요.<br>추의 주기는 몇 초일까요?', p: '소리는 추가 맨 아래를 지날 때마다 나요. 주기는 한 번 오가서 제자리로 돌아올 때까지 걸리는 시간이에요. 먼저 골라 보세요.',
        s: {l: 1, g: 0}, show: [], fix: 1, ui: {}, ask: ['0.5초', '1초', '2초'],
        a: {
          h: '2초예요. 한 번 오가는 동안<br>맨 아래를 두 번 지나요', p: ['소리 간격을 반으로 나눈 값이에요. 추가 갔다가 돌아오며 소리를 두 번 내는 것을 들어 보세요.', '한쪽으로 한 번 지나간 시간이에요. 아직 제자리로 돌아오지 않았어요.', '맞아요. 갈 때 똑, 올 때 딱 소리가 나요.'],
          show: ['K', 'T'], ui: {graph: 2, marks: 1},
        },
        go: '에너지로 보기',
      },
      {
        k: '에너지', h: '맨 아래를 지날 때마다<br>운동 에너지가 가장 커요', p: '양 끝에서는 모두 위치 에너지, 맨 아래에서는 모두 운동 에너지예요. 둘의 합은 언제나 같아요. 그래서 h만큼 내려온 맨 아래의 속력은 <b>v = √(2gh)</b>예요.',
        s: {l: 1, g: 0}, show: ['T'], lit: ['T'], ui: {bars: 1},
      },
      {
        k: '간격', h: '한 번 오가는 동안<br>봉우리가 두 번 나와요', p: '봉우리 사이가 1초라고 주기를 1초로 읽으면 안 돼요. 왼쪽으로 지나도, 오른쪽으로 지나도 운동 에너지는 똑같이 커져요. 주기는 봉우리 간격의 2배예요.',
        s: {l: 1, g: 0}, lit: ['T', 'K'], ui: {graph: 1, marks: 1},
      },
      {
        k: '행성', h: '중력이 1/4인 행성에서는<br>시계가 2배 느리게 가요', p: '약하게 당겨서 추가 천천히 되돌아와요. 시간은 √4 = 2배예요. 거꾸로 추의 주기를 재면 그 행성의 중력을 알아낼 수 있어요.',
        s: {l: 1, g: 1}, b: {l: 1, g: 0}, act: 'g', lit: ['g', 'T', 'K'], ui: {two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => tock.claim(m), p: '막대를 움직이거나 시계 속 추를 위아래로 끌어 보세요. 지구의 중력은 g = π² = 9.87 m/s²로 뒀어요. <b>T = 2π√(l/g)</b>',
        s: {l: .5, g: 0}, ui: {graph: 1, marks: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 추를 중력이 1/4인<br>행성에 가져가면 주기는요?', p: '지구에서 0.5초마다 똑딱거리는 추예요. 소리는 운동 에너지가 가장 큰 순간에 나요. 그래프는 지구에서 그린 것이에요.',
            s: {l: .25, g: 0}, b: {l: .25, g: 0}, act: 'g', show: [], fix: 1, ui: {graph: 2, marks: 2}, after: {marks: 1}, then: m => m.set({g: 1}, 'g'),
            ask: ['1초', '2초', '4초'], ok: 1, yes: '맞았어요. 1초의 2배인 2초예요', yp: '지구에서의 주기는 0.5초가 아니라 1초예요. 중력이 1/4이면 √4 = 2배로 길어져서 2초가 돼요.',
            why: ['똑딱 간격 0.5초를 주기로 읽었어요. 한 번 오가는 동안 소리는 두 번 나요.', '', '중력이 1/4이라고 시간이 4배가 되지는 않아요. 제곱근을 따라가요.'],
          },
          {
            h: '이 행성에서도 1초마다<br>똑딱거리게 해 보세요', p: '중력이 지구의 1/4이에요. 지구에서는 1 m 추가 1초마다 똑딱거려요. 추의 길이를 맞춰 보세요.',
            s: {l: 1, g: 1}, b: {l: 1, g: 0}, act: 'l', show: [], fix: ['g'], ui: {k: 1, wait: 1, one: 1}, btn: '시계 돌리기', throw: () => 4.2, ok: m => abs(m.s.l - .25) < .02,
            yes: '맞았어요. 0.25 m로 줄이면 돼요', yp: '당기는 정도가 1/4이니까 갈 길도 1/4이어야 같은 시간이 걸려요. T = 2π√(l/g)에서 l/g가 같으면 주기가 같아요.',
            no: m => `${num(T3(m.s) / 2, 2)}초마다 똑딱거려요. 더 짧은 추가 필요해요. 중력이 몇 배로 줄었는지 보세요.`.replace('더 짧은', m.s.l < .25 ? '더 긴' : '더 짧은'),
          },
          {
            h: '괘종시계가 매일 조금씩 느려져요.<br>추를 어떻게 고치면 될까요?', p: '시계가 느리다는 것은 추가 한 번 오가는 데 시간이 너무 오래 걸린다는 뜻이에요.',
            s: {l: 1, g: 0}, b: {l: 1, g: 0}, act: 'l', show: [], fix: 1, ui: {one: 1}, after: {len: 1}, then: m => m.to({l: .9}, 900),
            ask: ['추를 조금 올린다', '추를 조금 내린다', '더 무거운 추로 바꾼다'], ok: 0, yes: '맞았어요. 짧아지면 빨리 오가요', yp: '진짜 괘종시계도 추 아래의 나사를 돌려 추를 올리고 내리며 시간을 맞춰요. 추의 무게는 주기를 바꾸지 않아요.',
            why: ['', '추가 길어지면 한 번 오가는 시간이 더 길어져서 시계가 더 느려져요.', '무거워지면 당기는 힘도 같이 커져서 주기는 그대로예요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {u: 0, tm: 0, k: '', n: 0}; },
    tick(m, e) {
      const {mem, s, ui} = m, k = num(s.l, 3) + s.g;
      if (mem.u == null) return;
      if (k !== mem.k || ui.wait || m.hold) { mem.k = k; mem.tm = still && !ui.wait ? T3(s) * .2 : 0; } else mem.tm += e;
      if (ui.two && mem.tm > 13) mem.tm = 0;
      const T = T3(s);
      mem.u = mem.tm % (T * max(1, floor(4 / T + 1e-6)));
    },
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo3(m);
      const p = on(G.x[1], G.py, m.s.l * G.k, swayed(m));
      return [{id: 'l', x: p[0], y: p[1], r: m.small ? 40 : 54}];
    },
    pull(m, id, x, y) { const G = geo3(m); m.set({l: clamp(round((y - G.py) / G.k * 20) / 20, .2, 1)}, 'l'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, A, mem} = m, fs = m.fs, G = geo3(m), {k, yb, py} = G, t = mem.tm;
      if (ui.two) { const mid = A.x0 + G.W / 2; place(g, h, 0, mid, yb, 0, small, m); place(g, h, mid, w, yb, 1, small, m); pen.line(g, [[mid, 0], [mid, h]], '#fff', small ? 3 : 5); } else place(g, h, 0, w, yb, s.g, small, m);
      const list = ui.two ? [[b, 0], [s, 1]] : [[s, 1]];
      for (const [S, i] of list) {
        const T = T3(S), x = G.x[i], th = TH3 * cos(2 * PI * t / T), n = floor(t / (T / 2) + .5), dt = t - (n - .5) * T / 2, sec = 2 * t / T, p = clock(g, G, x, S.l, th, sec, small);
        /* 맨 아래를 지날 때마다 나는 소리 */
        if (n > 0 && dt < .42 && !m.hold) { g.save(); g.globalAlpha = min(1, 2.2 - dt * 5.2); pen.text(g, n % 2 ? '똑' : '딱', x + (n % 2 && !ui.k && !ui.len ? -1 : 1) * k * (small ? .46 : .48), py + S.l * k * .8 - (n % 2 && (ui.k || ui.len) ? k * .14 : 0), small ? 16 : 26, {c: KE, w: 700}); g.restore(); }
        if (ui.two) {
          const X = x + k * .44;
          pen.chip(g, i ? '중력 1/4' : '지구', X, G.top + k * .16, fs, {c: INK, W: w, al: 'left'});
          pen.chip(g, `시계 ${num(floor(sec))}초`, X, G.top + k * (small ? .42 : .34), fs, {c: C.red, W: w, al: 'left'});
        } else if (s.g || ui.k) pen.chip(g, SPOT[S.g], small ? x : x + k * .5, small ? h - 11 : yb + 14, fs, {c: INK, W: w, al: small ? 'center' : 'left'});
        if (ui.k || ui.len) {
          const X = x - k * .46;
          pen.span(g, X, py, X, py + S.l * k, LEN, small ? 2 : 2.8, small ? 4 : 6);
          pen.chip(g, `${trim(S.l, 2)} m`, X - (small ? -4 : 6), small ? py - 9 : py + S.l * k / 2, fs, {al: small ? 'center' : 'right', c: LEN, W: w});
          if (ui.len) pen.line(g, [[x - k * .2, py + k], [x + k * .2, py + k]], GREY, 2, [4, 4]);
        }
      }
      if (ui.two) pen.chip(g, `실제로 지난 시간 ${num(floor(t))}초`, A.x0 + G.W / 2, small ? h - 12 : yb + 15, fs, {c: INK, W: w});
      if (ui.graph || ui.bars) card3(g, m, G);
      if (ui.one && !small) {
        const x = A.x0 + G.W * .62, y = A.y0 + G.H * .34;
        pen.text(g, `똑딱 ${num(floor(t / (T3(s) / 2) + .5))}번`, x, y, 26, {c: KE, w: 600});
        pen.text(g, `${num(t, 1)}초 동안`, x, y + 36, 20, {c: INK});
      } else if (ui.one) {
        const x = w * .66, y = h * .4;
        pen.text(g, `똑딱 ${num(floor(t / (T3(s) / 2) + .5))}번`, x, y, 20, {c: KE, w: 600});
        pen.text(g, `${num(t, 1)}초 동안`, x, y + 26, 15, {c: INK});
      }
      if (ui.k) { const q = tock.knobs(m)[0]; pen.knob(g, q.x, q.y, LEN, 'y', m.hot === 'l' || m.hold === 'l', small ? 10 : 13); }
    },
  };

  Flow.add('A1-14', {parts: [swing, back, tock]});
})();
