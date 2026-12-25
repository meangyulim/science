/* A1-07 중력장의 직선 운동: 아파트 옆에서 위로 던진 공, 드론에서 놓은 두 공. 계산은 A1-07-model.js (g = 10 m/s²) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, still} = Flow, M = window.A1_07;
  const {min, max, abs, round, PI, sin, cos, hypot} = Math;
  const VEL = C.blue, ACC = C.orange, TIME = '#46596a', HIGH = C.plum, MASS = '#7b5a2e', GREY = '#8a97a3', RED = '#e4523c';
  const cloud = (g, x, y, s) => { for (const [a, b, r] of [[-1.1, .12, .5], [-.4, -.2, .7], [.45, -.1, .62], [1.1, .16, .44]]) pen.dot(g, x + a * s, y + b * s, r * s, 'rgba(255,255,255,.75)'); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 1.1 * s, y + .1 * s, 2.2 * s, .5 * s); };
  const card = (g, x, y, w, h) => {
    g.save();
    g.shadowColor = 'rgba(30,50,75,.2)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 11, 'rgba(255,255,255,.96)');
    g.restore();
  };
  const sign = v => (abs(v) < .05 ? '0' : (v > 0 ? '+' : '−') + trim(abs(v)));

  /* ── 1. 위로 던지기 ── */
  const geo = m => {
    const {w, h, A, small, ui} = m, gy = h - (small ? 12 : 30), far = ui.far, tall = far ? 46.5 : 22.6, man = small ? (far ? 22 : 30) : far ? 42 : 62, y0 = gy - man, top = A.y0 + (small ? 13 : 18);
    const slim = w < 1100, bw = small ? 104 : slim ? 136 : clamp(w * .17, 150, 250), bx = w - bw - (small ? 0 : slim ? 6 : 34), k = (y0 - top) / tall;
    return {k, y0, gy, man, up: A.y0 - 2, bx, bw, xu: bx - (small ? 78 : slim ? 156 : 170), xd: bx - (small ? 32 : 74), Y: y => y0 - y * k, q: small ? 1.65 : 3.3, r: small ? 7.5 : 13};
  };
  const town = (g, w, h, G, small, bare) => {
    pen.fade(g, 0, 0, w, h, '#bfe0f8', '#eef8fe');
    cloud(g, w * .56, h * .3, small ? 15 : 34);
    cloud(g, w * .3, h * .72, small ? 12 : 26);
    const {bx, bw, gy, k, y0, Y} = G, st = 2.5 * k, n = Math.ceil(y0 / st) + 1;
    /* 먼 산과 나무 */
    pen.area(g, [[0, gy], [0, gy - (small ? 16 : 40)], [w * .18, gy - (small ? 30 : 74)], [w * .36, gy - (small ? 14 : 34)], [w * .55, gy - (small ? 25 : 60)], [w * .8, gy - 10], [w, gy]], '#cfe3cf');
    /* 아파트 */
    const roof = max(small ? -20 : G.up, Y(47.5));
    g.fillStyle = 'rgba(60,80,100,.12)';
    g.fillRect(bx - (small ? 3 : 7), roof, small ? 3 : 7, gy - roof);
    g.fillStyle = '#f4e8d6';
    g.fillRect(bx, roof, bw + 60, gy - roof);
    g.fillStyle = '#e6d3b8';
    g.fillRect(bx, Y(0), bw + 60, gy - Y(0));
    if (roof > 0) { g.fillStyle = '#b98c5c'; g.fillRect(bx - 4, roof - (small ? 3 : 6), bw + 64, small ? 4 : 8); }
    const lab = small ? 38 : 58, cols = small ? 3 : 4, cw = (bw - lab - 4) / cols + (small ? 0 : 4);
    for (let i = 0; i < n; i++) {
      const y = Y((i + 1) * 2.5);
      if (y < roof - 1) break;
      g.fillStyle = 'rgba(150,110,65,.28)';
      g.fillRect(bx, y + st - 1, bw + 60, 1.4);
      for (let c = 0; c < cols + (small ? 0 : 1); c++) {
        const x = bx + lab + c * cw, W = cw * .74, H = st * .58;
        pen.box(g, x, y + st * .2, W, H, min(3, st * .1), (i * 7 + c * 5) % 11 === 3 ? '#ffe39a' : '#9cc4dd');
        if (st > 24) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x + W * .47, y + st * .2, W * .07, H); }
        g.fillStyle = '#d9c3a2';
        g.fillRect(x - W * .06, y + st * .72, W * 1.12, max(1.5, st * .1));
      }
    }
    if (!bare) for (let v = 5; v < 48; v += 5) {
      const y = Y(v), big = v % 10 === 0;
      if (y < max(6, roof + 4)) break;
      pen.line(g, [[bx, y], [bx + (big ? (small ? 8 : 14) : small ? 5 : 8), y]], '#6b4d2c', big ? 2.6 : 1.6);
      if (big && y > (small ? 9 : 60)) pen.text(g, small ? `${v}` : `${v} m`, bx + (small ? 11 : 18), y, small ? 13 : 15, {al: 'left', halo: 0, c: '#6b4d2c', w: 600});
    }
    g.fillStyle = '#a9cf8e';
    g.fillRect(0, gy, w, h - gy);
    g.fillStyle = '#c9b48f';
    g.fillRect(0, gy, w, small ? 3 : 5);
  };
  /* 두 팔을 위로 뻗은 사람. y0 는 손 높이, s 는 키 */
  const kid = (g, x, gy, s, up) => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, gy - a[1] * s], [x + b[0] * s, gy - b[1] * s]], c, wd * s);
    L([-.1, .02], [-.05, .36], '#34506e', .11);
    L([.1, .02], [.05, .36], '#34506e', .11);
    L([-.08, .64], [up ? -.12 : -.2, up ? .92 : .5], '#f0c39c', .08);
    L([.08, .64], [up ? .12 : .2, up ? .92 : .5], '#f0c39c', .08);
    pen.box(g, x - .14 * s, gy - .68 * s, .28 * s, .36 * s, .08 * s, '#f2b632');
    pen.dot(g, x, gy - .79 * s, .11 * s, '#f0c39c');
    g.beginPath(); g.arc(x, gy - .81 * s, .115 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill();
  };
  const at = (G, v, t) => { const T = M.topTime(v), y = max(0, M.yUp(v, t)), s = clamp((t - T) / .35, -1, 1); return [(G.xu + G.xd) / 2 + (G.xd - G.xu) / 2 * sin(s * PI / 2), G.Y(y)]; };
  const ball = (g, x, y, r, c = RED, al = 1) => { g.save(); g.globalAlpha *= al; pen.ball(g, x, y, r, c); g.restore(); };
  /* 속도–시간 그래프 */
  const vt = (g, m, G, v, t, o = {}) => {
    const {small, A} = m, W = small ? 134 : clamp(G.xu - A.x0 - 112, 190, 300), tight = small || W < 230, H = small ? 132 : 226, x = A.x0 + (small ? 7 : 16), y = A.y0 + (small ? 8 : 22), px = small ? 13 : 15, l = small ? 30 : 46, T = 2 * M.topTime(v);
    const X = u => x + l + (W - l - (small ? 20 : 34)) * u / T, V = q => y + H / 2 + (small ? 4 : 8) - q / v * (H / 2 - (small ? 25 : 40));
    card(g, x, y, W, H);
    pen.text(g, '속도 (위쪽이 +)', x + (small ? 8 : 14), y + (small ? 12 : 18), px, {al: 'left', halo: 0, c: C.soft});
    if (o.area) {
      const T1 = T / 2;
      pen.area(g, [[X(0), V(0)], [X(0), V(v)], [X(min(t, T1)), V(M.vUp(v, min(t, T1)))], [X(min(t, T1)), V(0)]], 'rgba(160,58,148,.24)');
      if (t > T1) pen.area(g, [[X(T1), V(0)], [X(t), V(M.vUp(v, t))], [X(t), V(0)]], 'rgba(160,58,148,.12)');
      const n = `${trim(M.maxHeight(v))} m`;
      pen.text(g, n, X(T * (o.area === 2 ? .15 : .14)), V(v * .27), px, {c: HIGH, w: 600});
      if (o.area === 1 && t > T * .93) pen.text(g, n, X(T * .87), V(-v * .27), px, {c: HIGH, w: 600});
    }
    if (o.area === 2) { pen.line(g, [[X(0), V(v / 2)], [X(T / 2), V(v / 2)]], C.ink, 1.8, [5, 4]); pen.text(g, small ? '평균 10' : '평균 10 m/s', X(T * .52), V(v / 2), px, {al: 'left', c: C.ink, w: 600}); }
    pen.line(g, [[X(0), V(v) - 7], [X(0), V(-v) + 7]], C.mute, 1.6);
    pen.line(g, [[X(0), V(0)], [X(T) + (small ? 10 : 18), V(0)]], C.mute, 1.6);
    pen.line(g, [[X(0), V(v)], [X(T), V(-v)]], 'rgba(35,96,196,.25)', small ? 2.4 : 4);
    pen.line(g, [[X(0), V(v)], [X(t), V(M.vUp(v, t))]], VEL, small ? 3 : 4.6);
    for (let u = 0; u <= t + 1e-6; u += 1) pen.dot(g, X(u), V(M.vUp(v, u)), small ? 3 : 4.6, VEL);
    pen.dot(g, X(t), V(M.vUp(v, t)), small ? 4.5 : 7, VEL);
    for (const q of [v, 0, -v]) pen.text(g, sign(q), X(0) - (small ? 5 : 8), V(q), px, {al: 'right', halo: 0});
    for (let u = 1; u <= (o.area === 2 ? T / 2 : T); u++) if (T < 5 || u % 2 === 0) pen.text(g, `${u}${u === T || !tight ? '초' : ''}`, X(u) + (u === T && tight ? 2 : 0), V(0) + (u > T / 2 ? -1 : 1) * (small ? 10 : 14), px, {halo: 0, c: C.soft});
  };
  const toss = {
    k: '위로 던지기', nick: '위로 던진 공',
    s: {v: 20}, b: {v: 10}, act: 'v', cols: '1.15fr 1fr 1fr',
    n: {
      v: {i: 1, at: [0, .5], n: '던지는 속력', u: 'm/s', d: 0, min: 5, max: 30, step: 1, c: VEL, x0: 0},
      a: {at: [1, 0], n: '오를 때 평균 속력', u: 'm/s', d: 1, c: VEL, f: s => s.v / 2, e: s => `(${tint(VEL, num(s.v))} + 0) ÷ 2`},
      T: {at: [1, 1], n: '꼭대기까지 시간', u: '초', d: 1, c: TIME, f: s => M.topTime(s.v), e: s => `${tint(VEL, num(s.v) + ' m/s')} ÷ 10 m/s²`},
      H: {at: [2, .5], n: '올라간 높이', u: 'm', d: 1, fmt: x => trim(x, 2), c: HIGH, f: s => M.maxHeight(s.v), e: s => `${tint(VEL, num(s.v / 2, 1) + ' m/s')} × ${tint(TIME, num(M.topTime(s.v), 1) + '초')}`},
    },
    l: [['v', 'a', '1초에 10 m/s씩 줄어요'], ['v', 'T'], ['a', 'H', '평균 속력 × 시간'], ['T', 'H']],
    claim: ({s}) => `${num(s.v)} m/s로 던지면<br>${trim(M.maxHeight(s.v), 2)} m까지 올라가요`,
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '공이 꼭대기에 있는 순간<br>가속도는 얼마일까요?', p: '위로 20 m/s로 던진 공이 2초 뒤 20 m 높이에 닿았어요. 이 순간 속도는 0이에요.',
        s: {v: 20}, show: [], fix: 1, ui: {top: 1}, ask: ['0 m/s²', '아래로 10 m/s²', '위로 10 m/s²'],
        a: {
          h: '꼭대기에서도<br>아래로 10 m/s²예요', show: ['T', 'H'], ui: {top: 2},
          p: ['속도와 가속도는 달라요. 가속도까지 0이라면 회색 공처럼 그 자리에 떠 있어야 해요. 중력이 계속 당기니 곧바로 내려와요.', '맞아요. 중력은 쉬지 않고 당겨요. 가속도까지 0이라면 회색 공처럼 그 자리에 떠 있어야 해요.', '위로 미는 힘은 손을 떠난 뒤로 없어요. 중력만 아래로 당기니 가속도도 아래쪽이에요.'],
        },
      },
      {
        k: '속도', h: '속도는 1초마다<br>10 m/s씩 똑같이 줄어요', p: '20, 10, 0, −10, −20 m/s예요. 그래프의 기울기가 내내 같지요. 주황 화살표(가속도)도 올라갈 때, 꼭대기, 내려올 때 모두 같아요.',
        s: {v: 20}, show: ['T'], lit: ['v', 'T'], fix: 1, ui: {vt: 1, snap: 1, acc: 1},
      },
      {
        k: '대칭', h: '올라간 시간만큼 걸려<br>같은 빠르기로 내려와요', p: '1초일 때와 3초일 때는 높이도 15 m, 빠르기도 10 m/s로 같고 방향만 반대예요. 그래프의 위 넓이(올라간 높이)와 아래 넓이(내려온 거리)도 같아요.',
        s: {v: 20}, show: ['T', 'H'], lit: ['v', 'T', 'H'], fix: 1, ui: {vt: 1, area: 1, pair: 1},
      },
      {
        k: '높이', h: '평균 속력에 시간을 곱하면<br>올라간 높이예요', p: '20 m/s에서 0까지 고르게 줄어서 평균은 10 m/s예요. 10 m/s로 2초 동안 간 것과 같으니 20 m 올라가요.',
        s: {v: 20}, fix: 1, ui: {vt: 1, area: 2, rise: 1},
      },
      {
        k: '2배', h: '2배 빠르게 던지면<br>4배 높이 올라가요', p: '10 m/s로 던진 회색 공은 5 m, 20 m/s로 던진 공은 20 m예요. 평균 속력도 2배, 올라가는 시간도 2배라서 높이는 2 × 2 = 4배예요.',
        s: {v: 20}, b: {v: 10}, fix: 1, ui: {two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => toss.claim(m), p: '파란 화살표의 끝을 위아래로 끌어 던지는 속력을 바꿔 보세요. <b>높이 = 처음 속력² ÷ (2 × 10)</b>',
        s: {v: 30}, b: {v: 15}, ui: {far: 1, two: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '20 m/s로 던진 공은<br>3초 뒤에 어떻게 될까요?', p: '꼭대기까지는 2초가 걸리고, 꼭대기의 높이는 20 m예요.',
            s: {v: 20}, b: {v: 20}, show: [], fix: 1, ui: {ask3: 1}, after: {ask3: 0, pair: 1}, ask: ['15 m 높이에서 올라간다', '15 m 높이에서 내려온다', '5 m 높이에서 내려온다'], ok: 1,
            yes: '맞았어요.<br>15 m에서 내려오는 중이에요', yp: '속도는 20 − 10 × 3 = −10 m/s라서 아래로 10 m/s예요. 꼭대기에서 1초 동안 5 m 내려왔으니 높이는 20 − 5 = 15 m예요.',
            why: ['3초면 꼭대기를 지난 뒤예요. 꼭대기까지는 2초가 걸려요.', '', '5 m는 꼭대기에서 1초 동안 내려온 거리예요. 높이는 바닥에서 재요.'],
          },
          {
            h: '던진 공이 6초 뒤 돌아왔어요.<br>얼마나 높이 올라갔을까요?', p: '이번에는 더 세게 던졌어요. 구름에 가려 꼭대기가 보이지 않아요.',
            s: {v: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {far: 1, six: 1}, after: {six: 2}, ask: ['45 m', '90 m', '180 m'], ok: 0,
            yes: '맞았어요. 45 m예요', yp: '올라가는 데 3초, 내려오는 데 3초예요. 처음 속력은 30 m/s, 평균 속력은 15 m/s라서 15 × 3 = 45 m예요.',
            why: ['', '6초 가운데 올라가는 시간은 절반이에요.', '6초 내내 떨어졌을 때의 거리예요. 내려오는 시간은 3초뿐이에요.'],
          },
          {
            h: '11.25 m 높이의 그물에<br>공이 딱 닿게 던지세요', p: '친구가 창밖으로 잠자리채를 내밀었어요. 공이 그 높이에서 잠깐 멈춰야 담을 수 있어요.',
            s: {v: 10}, b: {v: 10}, show: [], ui: {k: 1, pal: 1, wait: 1}, btn: '던지기', throw: m => { m.t = 0; return min(4, M.topTime(m.s.v) / .9 + .5); }, ok: m => abs(m.s.v - 15) < .5,
            yes: '맞았어요. 15 m/s예요', yp: '평균 속력은 7.5 m/s, 올라가는 시간은 1.5초라서 7.5 × 1.5 = 11.25 m예요. √(2 × 10 × 11.25) = 15로도 구할 수 있어요.',
            no: ({s}) => (s.v < 15 ? `${trim(M.maxHeight(s.v), 2)} m까지만 올라갔어요. 더 세게 던져 보세요.` : `그물을 지나쳐 ${trim(M.maxHeight(s.v), 2)} m까지 올라갔어요. 조금 약하게 던져 보세요.`),
          },
          {
            h: '3배 무거운 공을 똑같은<br>빠르기로 위로 던지면?', p: '두 공을 나란히 20 m/s로 던져요. 공기 저항은 없다고 봐요.',
            s: {v: 20}, b: {v: 20}, show: [], fix: 1, ui: {duo: 1}, after: {duo: 2}, ask: ['무거운 공이 더 낮게', '두 공이 똑같이', '무거운 공이 더 높이'].map(x => x + ' 올라간다'), ok: 1,
            yes: '맞았어요.<br>나란히 올라갔다가 내려와요', yp: '중력이 3배이지만 질량도 3배라서 가속도는 둘 다 10 m/s²예요. 속도가 똑같이 줄어드니 꼭대기도, 돌아오는 때도 같아요.',
            why: ['중력이 3배인 것은 맞아요. 그런데 질량도 3배라서 속도를 바꾸기도 3배 어려워요.', '', '던진 빠르기가 같아요. 속도가 줄어드는 정도가 다를까요?'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m);
      return [{id: 'v', x: G.xu, y: G.y0 - m.s.v * G.q - (m.small ? 12 : 18), r: 36}];
    },
    pull(m, id, x, y) { const G = geo(m); m.set({v: clamp(round((G.y0 - y - (m.small ? 12 : 18)) / G.q), 5, 30)}, 'v'); m.t = 0; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m), {Y, xu, xd, r, q, y0} = G, aw = small ? 3.4 : 5.2;
      town(g, w, h, G, small, ui.pal || ui.six === 1);
      const v = ui.six ? 30 : s.v, T = 2 * M.topTime(v), run = T + 1.1, xm = (xu + xd) / 2;
      let t = still || m.hold ? T : min(T, m.t * .9 % run);
      if (ui.top === 1) t = T / 2;
      if (ui.snap && still) t = T;
      if (ui.rise) t = min(T / 2, still ? 9 : m.t * .9 % (T / 2 + 1.4));
      if (ui.ask3) t = 0;
      if (ui.pal) t = ui.wait ? 0 : min(T / 2, m.t * .9);
      const arrow = (x, y, u, al = 1) => { if (abs(u) < .3) return; g.save(); g.globalAlpha *= al; pen.arrow(g, x, y - Math.sign(u) * r * .2, x, y - u * q, VEL, aw); g.restore(); };
      const pull = (x, y) => pen.arrow(g, x, y, x, y + (small ? 21 : 38), ACC, aw - .4);
      const trail = (V, c, x1 = xu, x2 = xd) => {
        const H = M.maxHeight(V);
        pen.line(g, [[x1, y0], [x1, Y(H) + (small ? 7 : 14)], ...Array.from({length: 13}, (_, i) => [(x1 + x2) / 2 - (x2 - x1) / 2 * cos(i / 12 * PI), Y(H) + (small ? 7 : 14) * (1 - sin(i / 12 * PI))]), [x2, y0]], c, small ? 2 : 3, [4, 6]);
      };
      kid(g, xu, G.gy, G.man / 1.1, t < .35 || t > T - .2 || ui.wait);
      /* 두 공을 나란히 */
      if (ui.duo) {
        const x2 = xu - (small ? 50 : 110), u = ui.duo === 1 ? 0 : t;
        kid(g, x2, G.gy, G.man / 1.1, 1);
        for (const [x, c, rr, n] of [[xu, '#f0a33a', r, '1 kg'], [x2, '#4b5a8c', r * 1.44, '3 kg']]) {
          pen.line(g, [[x, y0], [x, Y(20)]], 'rgba(60,80,105,.28)', small ? 2 : 3, [4, 6]);
          const y = Y(M.yUp(20, u)) - (u ? 0 : rr * .6);
          ball(g, x, y, rr, c);
          if (ui.duo === 2) arrow(x, y, M.vUp(20, u));
          pen.chip(g, n, x + (x === xu ? 1 : -1) * (rr + (small ? 5 : 9)), y, fs, {al: x === xu ? 'left' : 'right', c: C.ink});
        }
        return;
      }
      /* 구름에 가린 꼭대기 */
      if (ui.six) {
        if (ui.six === 2) trail(30, 'rgba(60,80,105,.4)');
        const [x, y] = at(G, 30, t);
        ball(g, x, y, r);
        if (ui.six === 1) { const u = Y(28) - Y(46.5); for (const [a, b, c] of [[-1.05, .62, .36], [-.7, .3, .42], [-.1, .16, .46], [.5, .34, .42], [.95, .66, .34], [.1, .62, .42], [-.45, .7, .38], [.6, .74, .34]]) pen.dot(g, xm + a * max(u * .72, small ? 62 : 120), Y(46.5) + b * u, c * u, '#ffffff'); }
        else pen.chip(g, '45 m', xm, Y(45) + (small ? 20 : 36), fs, {c: HIGH});
        pen.chip(g, `${num(t, 1)}초`, xu - (small ? 16 : 30), y0 - (small ? 8 : 14), fs, {al: 'right', c: TIME});
        return;
      }
      if (ui.vt) vt(g, m, G, v, t, {area: ui.area});
      if (ui.two && m.b.v !== v) {
        const B = m.b.v, x = xu - (small ? 40 : 90), Tb = 2 * M.topTime(B), u = min(t, Tb), H = M.maxHeight(B);
        pen.line(g, [[x, y0], [x, Y(H)]], 'rgba(90,105,120,.45)', small ? 2 : 3, [4, 6]);
        ball(g, x, Y(M.yUp(B, u)), r * .92, GREY);
        pen.line(g, [[x - r * 1.6, Y(H)], [x + r * 1.6, Y(H)]], '#5c6a77', 2);
        pen.chip(g, `${trim(H, 2)} m`, x - (small ? 8 : 14), Y(H) - (small ? 12 : 18), fs, {c: '#4f5c68', al: small ? 'right' : 'center'});
      }
      /* 친구가 손을 내민 창문 */
      if (ui.pal) {
        const y = Y(11.25), u = small ? 24 : 46, bx = G.bx;
        pen.box(g, bx - 2, y - u * .62, u * 1.05, u * 1.16, 4, '#8a6a46');
        pen.box(g, bx + u * .05, y - u * .55, u * .92, u * 1.02, 3, '#fbf6ec');
        pen.dot(g, bx + u * .42, y - u * .22, u * .2, '#f0c39c');
        g.beginPath(); g.arc(bx + u * .42, y - u * .25, u * .21, PI, 0); g.fillStyle = '#7a3f2a'; g.fill();
        pen.box(g, bx + u * .16, y - u * .02, u * .54, u * .48, u * .12, '#5aa07a');
        /* 창밖으로 내민 잠자리채. 아래에서 올라온 공이 담긴다 */
        const R = small ? 13 : 24;
        pen.line(g, [[bx + u * .3, y + u * .22], [bx - u * .3, y + u * .1]], '#f0c39c', u * .14);
        pen.line(g, [[bx - u * .1, y + u * .13], [xu + R, y]], '#a9713a', small ? 2.6 : 4.5);
        pen.area(g, [[xu - R, y], [xu - R * .8, y - R * 1.1], [xu - R * .25, y - R * 1.7], [xu + R * .4, y - R * 1.65], [xu + R * .85, y - R], [xu + R, y]], 'rgba(255,255,255,.55)');
        for (const d of [-.5, 0, .5]) pen.line(g, [[xu + R * d, y], [xu + R * d * .7, y - R * 1.55]], 'rgba(80,110,130,.4)', 1.2);
        for (const d of [.5, 1.05]) pen.line(g, [[xu - R * (1 - d * .18), y - R * d], [xu + R * (1 - d * .18), y - R * d]], 'rgba(80,110,130,.4)', 1.2);
        pen.line(g, [[xu - R, y], [xu + R, y]], '#2f7d5a', small ? 3 : 5);
        pen.chip(g, '11.25 m', bx + u * 1.15, y, fs, {al: 'left', c: '#6b4d2c', W: w});
        const Yb = Y(M.yUp(v, t)) - (t ? 0 : r * .5);
        pen.line(g, [[xu, y0], [xu, Yb]], 'rgba(60,80,105,.35)', small ? 2 : 3, [4, 6]);
        ball(g, xu, Yb, r);
        if (ui.wait) { arrow(xu, y0 - r * .5, v); pen.knob(g, xu, y0 - v * q - (small ? 12 : 18), VEL, PI / 2, m.hot === 'v' || m.hold === 'v', small ? 11 : 13); pen.chip(g, `${num(v)} m/s`, xu - (small ? 12 : 20), y0 - v * q * .6, fs, {al: 'right', c: VEL}); }
        return;
      }
      const H = M.maxHeight(v);
      if (!ui.rise && !ui.ask3) trail(v, 'rgba(60,80,105,.4)');
      if (ui.ask3) {
        pen.line(g, [[xu, y0], [xu, Y(20)]], 'rgba(60,80,105,.4)', small ? 2 : 3, [4, 6]);
        ball(g, xu, y0 - r * .5, r);
        arrow(xu, y0 - r * .5, 20);
        pen.chip(g, '20 m/s', xu - (small ? 12 : 20), y0 - 20 * q * .7, fs, {al: 'right', c: VEL});
        ball(g, xu, Y(20), r, RED, .4);
        pen.chip(g, '2초', xu - r - (small ? 5 : 9), Y(20), fs, {al: 'right', c: TIME});
        pen.line(g, [[xu + r + 3, Y(20)], [G.bx, Y(20)]], 'rgba(107,77,44,.5)', 1.8, [4, 5]);
        return;
      }
      /* 1초마다 남긴 모습 */
      if (ui.snap) for (let u = 0; u <= T + .01; u += 1) {
        if (u > t + .01) break;
        const [x, y] = at(G, v, u), V = M.vUp(v, u), lf = u <= T / 2 - .5;
        ball(g, x, y, r, RED, .55);
        arrow(x, y, V, .55);
        if (ui.acc) { g.save(); g.globalAlpha *= .8; pull(x + (lf ? 1 : -1) * (small ? 13 : 24) * (abs(V) < .1 ? 0 : 1), y); g.restore(); }
        const cy = y - (abs(V) < .1 ? r + (small ? 11 : 18) : V * q * .6);
        pen.chip(g, `${sign(V)}${small ? '' : ' m/s'}`, x + (abs(V) < .1 ? 0 : (lf ? -1 : 1) * (small ? 8 : 14)), cy, fs, {al: abs(V) < .1 ? 'center' : lf ? 'right' : 'left', c: VEL, W: w});
      }
      if (ui.pair) {
        const a = at(G, v, T / 2 - 1), b = at(G, v, T / 2 + 1);
        pen.line(g, [[xu, a[1]], [G.bx, a[1]]], 'rgba(107,77,44,.55)', 1.8, [4, 5]);
        for (const [p, u, n, d] of [[a, T / 2 - 1, `${trim(T / 2 - 1)}초`, -1], [b, T / 2 + 1, `${trim(T / 2 + 1)}초`, 1]]) if (t >= u - .01) {
          ball(g, p[0], p[1], r, RED, .75);
          arrow(p[0], p[1], M.vUp(v, u));
          pen.chip(g, n, p[0] + d * (r + (small ? 4 : 8)), p[1] - (d < 0 ? 0 : small ? 12 : 20), fs, {al: d < 0 ? 'right' : 'left', c: TIME, W: w});
        }
        if (!small && t > T / 2 + 1) ['둘 다', '10 m/s'].forEach((n, i) => pen.text(g, n, xm, a[1] + 24 + i * 21, 16, {c: VEL, w: 600}));
      }
      if (ui.top === 2) {
        const x = xu - (small ? 44 : 96);
        ball(g, x, Y(20), r, GREY);
        pen.chip(g, small ? ['가속도가', '0이라면'].join(' ') : '가속도가 0이라면', x, Y(20) + r + (small ? 14 : 22), fs, {c: '#4f5c68', W: w});
      }
      /* 지금 공 */
      const [x, y] = ui.rise ? [xu, Y(M.yUp(v, t))] : at(G, v, t);
      if (ui.rise) {
        const x2 = xu - (small ? 34 : 74), y2 = Y(10 * t);
        pen.line(g, [[xu, y0], [xu, Y(20)]], 'rgba(60,80,105,.35)', small ? 2 : 3, [4, 6]);
        pen.line(g, [[x2, y0], [x2, Y(20)]], 'rgba(60,80,105,.25)', small ? 2 : 3, [4, 6]);
        ball(g, x2, y2, r * .9, GREY);
        pen.arrow(g, x2, y2, x2, y2 - 10 * q, '#5c6a77', aw - .6);
        pen.chip(g, small ? '늘 10' : '늘 10 m/s', x2, y0 + (small ? 11 : 20), fs - (small ? .5 : 1), {c: '#4f5c68', W: w});
        pen.line(g, [[x2 - r, Y(20)], [G.bx, Y(20)]], 'rgba(160,58,148,.6)', 2, [5, 5]);
      }
      if (ui.k && (m.hold === 'v' || t < .1 || m.hot === 'v' || m.t < 1.2)) arrow(xu, y0, v, t < .1 || m.hold ? 1 : .5);
      if (!(ui.k && m.hold)) {
        ball(g, x, y, r * 1.06);
        arrow(x, y, M.vUp(v, t));
        if (ui.acc || ui.top === 2) pull(x + (t <= T / 2 ? 1 : -1) * (small ? 13 : 24), y);
      }
      if (ui.top === 1) {
        pen.chip(g, '속도 0', x - r - (small ? 6 : 12), y, fs, {al: 'right', c: VEL});
      }
      if (ui.two || ui.rise || ui.k) {
        const X = ui.rise ? xu : xm, up = small ? 13 : 20;
        if (!ui.rise) pen.line(g, [[xm, Y(H)], [G.bx, Y(H)]], 'rgba(160,58,148,.6)', 2, [5, 5]);
        pen.chip(g, `${trim(H, 2)} m`, X + (small ? 2 : 6), max(Y(H) - up, small ? 12 : 0), fs, {c: HIGH, W: w});
      }
      if (ui.k) { pen.knob(g, xu, y0 - v * q - (small ? 12 : 18), VEL, PI / 2, m.hot === 'v' || m.hold === 'v', small ? 11 : 13); pen.line(g, [[xu, y0 - v * q], [xu, y0 - v * q - (small ? 4 : 6)]], VEL, 2); }
    },
  };

  /* ── 2. 떨어뜨리기 ── */
  const LIGHT = '#f0a33a', HEAVY = '#4b5a8c';
  const geoB = m => {
    const {w, h, A, small} = m, y0 = A.y0 + (small ? 26 : A.y0 < 30 ? 62 : 46), gy = h - (small ? 12 : 26), cx = small ? w * .44 : (A.x0 + w) / 2 - 20;
    return {k: (gy - y0) / 80, y0, gy, xa: cx - (small ? 17 : 34), xb: cx + (small ? 17 : 34), Y: y => y0 + y * (gy - y0) / 80, q: small ? .95 : 2, r: small ? 7 : 12, rx: small ? w - 40 : min(w - 80, cx + 330)};
  };
  const rad = (G, kg) => G.r * kg ** (1 / 3);
  const drone = (g, x, y, s, t) => {
    pen.line(g, [[x - s, y - s * .1], [x + s, y - s * .1]], '#33414e', s * .1);
    for (const d of [-1, 1]) {
      const X = x + d * s;
      pen.line(g, [[X, y - s * .1], [X, y - s * .32]], '#33414e', s * .09);
      const a = cos(t * 31 + d) * s * .52;
      pen.line(g, [[X - a, y - s * .34], [X + a, y - s * .34]], 'rgba(60,75,90,.6)', s * .06);
      pen.line(g, [[X - s * .52, y - s * .34], [X + s * .52, y - s * .34]], 'rgba(60,75,90,.18)', s * .1);
    }
    pen.box(g, x - s * .5, y - s * .26, s, s * .34, s * .14, '#f7f9fb');
    pen.box(g, x - s * .5, y - s * .26, s, s * .34, s * .14, 'rgba(60,80,100,.12)');
    pen.dot(g, x + s * .3, y - s * .1, s * .06, '#e4523c');
  };
  const field = (g, w, h, G, small) => {
    pen.fade(g, 0, 0, w, h, '#b9d9f4', '#fdf3e4');
    cloud(g, w * .82, h * .28, small ? 13 : 30);
    cloud(g, w * .2, h * .84, small ? 11 : 26);
    const {gy} = G;
    for (let i = 0; i < 26; i++) { const x = w * i / 25, H = (small ? 7 : 16) + (i * 37 % 11) * (small ? .9 : 2.2), W = w / 25; g.fillStyle = i % 3 ? '#cdd7e2' : '#bccad8'; g.fillRect(x - W * .5, gy - H, W * .86, H); }
    g.fillStyle = '#b9d79a';
    g.fillRect(0, gy, w, h - gy);
    pen.line(g, [[0, gy], [w, gy]], '#94b776', small ? 2 : 3);
  };
  const ruler = (g, G, small) => {
    const {rx, Y} = G;
    pen.line(g, [[rx, Y(0)], [rx, Y(80)]], '#6d7c8b', small ? 2 : 3);
    for (let v = 0; v <= 80; v += 10) { pen.line(g, [[rx, Y(v)], [rx + (v % 20 ? (small ? 4 : 8) : small ? 7 : 13), Y(v)]], '#6d7c8b', 2); if (v % 20 === 0) pen.text(g, `${v}${v === 0 || !small ? ' m' : ''}`, rx + (small ? 10 : 18), Y(v) - (v === 80 ? (small ? 3 : 6) : 0), small ? 13 : 15, {al: 'left', c: C.soft}); }
  };
  const drop = {
    k: '떨어뜨리기', nick: '드론에서 놓은 공',
    s: {t: 4, kg: 3}, b: {t: 2, kg: 3}, act: 't', cols: '1.1fr 1fr 1fr 1fr',
    n: {
      t: {i: 1, at: [0, 0], n: '떨어진 시간', u: '초', d: 1, min: 0, max: 4, step: .5, c: TIME},
      kg: {i: 1, at: [0, 1], n: '공의 질량', u: 'kg', min: 1, max: 3, step: 1, c: MASS},
      a: {at: [1, 1], n: '가속도', u: 'm/s²', c: ACC, t: C.orangeT, f: s => M.accelOf(s.kg), e: s => `중력 ${num(M.weight(s.kg))} N ÷ ${tint(MASS, num(s.kg) + ' kg')}`, lo: () => 0, hi: () => 14},
      V: {at: [2, .5], n: '속력', u: 'm/s', c: VEL, f: s => M.vDown(0, s.t), e: s => `${tint(C.orangeT, '10')} × ${tint(TIME, trim(s.t) + '초')}`},
      Y: {at: [3, .5], n: '떨어진 거리', u: 'm', d: 1, c: HIGH, f: s => M.fallDist(0, s.t), e: s => `평균 ${tint(VEL, trim(5 * s.t) + ' m/s')} × ${tint(TIME, trim(s.t) + '초')}`},
    },
    l: [['t', 'V', '떨어질수록 빨라져요'], ['kg', 'a', '중력도 관성도 커져요'], ['a', 'V', '언제나 똑같아요'], ['V', 'Y', '평균 속력 × 시간']],
    touch(m) { m.t = m.s.t / .9 + .4; },
    claim({s}) { return s.t < .1 ? '막 놓은 순간이에요<br>이때 속력은 0이에요' : `${trim(s.t)}초 동안 ${trim(M.fallDist(0, s.t))} m 떨어지고<br>${num(10 * s.t)} m/s가 돼요`; },
    steps: [
      {
        k: '예상', h: '3배 무거운 공과 함께 놓으면<br>어느 공이 먼저 닿을까요?', p: '80 m 높이에 뜬 드론에서 1 kg 공과 3 kg 공을 동시에 놓아요. 공기 저항은 없다고 봐요.',
        s: {t: 4, kg: 3}, show: [], fix: 1, ui: {hang: 1}, ask: ['무거운 공이 먼저', '가벼운 공이 먼저', '동시에 닿는다'],
        a: {
          h: '두 공이 나란히 떨어져<br>동시에 닿아요', show: ['V', 'Y'], ui: {},
          p: ['중력은 무거운 공에 더 크게 작용해요. 그런데 무거운 공은 속도를 바꾸기도 그만큼 어려워요. 그래서 나란히 떨어져요.', '두 공은 끝까지 나란히 떨어져요. 무거운 공은 더 세게 당겨지지만, 그만큼 속도를 바꾸기도 어려워요.', '맞아요. 무거운 공은 더 세게 당겨지지만, 그만큼 속도를 바꾸기도 어려워요. 그래서 나란히 떨어져요.'],
        },
      },
      {
        k: '까닭', h: '3배 세게 당겨도<br>3배 움직이기 어려워요', p: '3 kg 공은 중력도 3배, 질량도 3배예요. 나누면 둘 다 10 m/s²예요. 깃털이 늦게 떨어지는 것은 가벼워서가 아니라 공기가 막기 때문이에요.',
        s: {t: 2, kg: 3}, b: {t: 2, kg: 1}, act: 'kg', show: ['a'], lit: ['kg', 'a'], fix: 1, ui: {big: 1},
      },
      {
        k: '속력', h: '속력은 1초마다<br>10 m/s씩 늘어요', p: '1초 뒤 10, 2초 뒤 20, 3초 뒤 30, 4초 뒤 40 m/s예요. 속력은 떨어진 시간에 비례해요.',
        s: {t: 4, kg: 3}, show: ['a', 'V'], lit: ['t', 'a', 'V'], fix: 1, ui: {vel: 1},
      },
      {
        k: '거리', h: '1초마다 떨어진 거리는<br>5, 15, 25, 35 m예요', p: '점점 빨라지니 같은 1초라도 더 멀리 가요. 가만히 놓았다면 언제나 1 : 3 : 5 : 7로 늘어나요.',
        s: {t: 4, kg: 3}, lit: ['t', 'V', 'Y'], fix: 1, ui: {gap: 1},
      },
      {
        k: '2배', h: '2배 오래 떨어지면<br>4배 멀리 떨어져요', p: '2초 동안 20 m, 4초 동안 80 m예요. 평균 속력도 2배, 시간도 2배라서 거리는 2 × 2 = 4배예요.',
        s: {t: 4, kg: 3}, b: {t: 2, kg: 3}, fix: 1, ui: {sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => drop.claim(m), p: '공을 위아래로 끌거나 질량을 바꿔 보세요. <b>떨어진 거리 = ½ × 10 × 시간²</b>',
        s: {t: 3, kg: 2}, b: {t: 1.5, kg: 2}, ui: {k: 1, sum: 1, vel: 2},
      },
      {
        k: '문제', tasks: [
          {
            h: '2초에서 3초 사이에는<br>몇 m 떨어질까요?', p: '가만히 놓은 공이 처음 1초 동안 5 m 떨어졌어요.',
            s: {t: 1, kg: 1}, b: {t: 1, kg: 1}, show: [], lit: ['t'], keep: 1, fix: 1, ui: {gap: 1}, after: {gap: 3}, ask: ['15 m', '25 m', '45 m'], ok: 1,
            yes: '맞았어요. 25 m예요', yp: '1초마다 떨어진 거리는 5, 15, 25 m로 1 : 3 : 5예요. 세 번째 1초 동안은 5 × 5 = 25 m예요.',
            why: ['1초에서 2초 사이에 떨어진 거리예요. 한 구간 더 가야 해요.', '', '처음부터 3초까지 모두 더한 거리예요. 묻는 것은 마지막 1초예요.'],
          },
          {
            h: '아래로 10 m/s로 던지면<br>1초마다 몇 m씩 떨어질까요?', p: '가만히 놓으면 1초마다 5, 15, 25 m씩 떨어져요.',
            s: {t: 3, kg: 1}, b: {t: 3, kg: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {push: 1}, after: {push: 2}, ask: ['5, 15, 25 m', '15, 25, 35 m', '10, 20, 30 m'], ok: 1,
            yes: '맞았어요. 15, 25, 35 m예요', yp: '처음 속도 덕분에 1초마다 10 m씩 더 가요. 1 : 3 : 5는 깨지지만, 이웃한 거리의 차이는 그대로 10 m예요.',
            why: ['가만히 놓았을 때와 같아요. 처음부터 있던 10 m/s가 빠졌어요.', '', '빨라지면서 더 간 5 m를 빼먹었어요. 첫 1초의 평균 속력은 15 m/s예요.'],
          },
          {
            h: '속력이 30 m/s가 되는<br>높이까지 공을 내리세요', p: '가만히 놓은 공이에요. 공을 끌거나 시간을 맞춘 뒤 확인을 눌러 보세요.',
            s: {t: .5, kg: 1}, b: {t: .5, kg: 1}, show: [], fix: ['kg'], ui: {k: 1, live: 1}, after: {live: 1, vel: 2, sum: 1}, btn: '확인', ok: m => abs(m.s.t - 3) < .2,
            yes: '맞았어요.<br>45 m 떨어진 곳이에요', yp: '1초에 10 m/s씩 빨라지니 3초가 걸려요. 평균 속력 15 m/s로 3초, 곧 45 m를 떨어져요.',
            no: ({s}) => `그 자리에서는 ${num(10 * s.t)} m/s예요. ${s.t < 3 ? '더 떨어져야 해요.' : '지나쳤어요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geoB(m);
      return [{id: 't', x: G.xb, y: G.Y(M.fallDist(0, m.s.t)), r: 44}];
    },
    pull(m, id, x, y) { const G = geoB(m), d = clamp((y - G.y0) / G.k, 0, 80); m.set({t: round(M.fallTime(d) * 2) / 2}, 't'); m.t = m.s.t / .9 + .4; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geoB(m), {xa, xb, Y, q, y0} = G, aw = small ? 3.4 : 5.2, kg = s.kg, cx = (xa + xb) / 2;
      field(g, w, h, G, small);
      /* 가까이 본 두 공: 중력과 가속도 */
      if (ui.big) {
        const cy = m.A.y0 + (h - m.A.y0) * .34, R = small ? 21 : 36, F = small ? 24 : 46, X = small ? [w * .27, w * .7] : [m.A.x0 + (w - m.A.x0) * .3, m.A.x0 + (w - m.A.x0) * .68];
        pen.fade(g, 0, 0, w, h, '#b9d9f4', '#e3f0fb');
        for (let i = 0; i < 22; i++) { const x = w * ((i * .618) % 1), y = h + 60 - ((m.t * (small ? 150 : 300) + i * 97) % (h + 120)); pen.line(g, [[x, y], [x, y + (small ? 22 : 50)]], 'rgba(255,255,255,.6)', small ? 2 : 4); }
        [[X[0], 1, LIGHT], [X[1], 3, HEAVY]].forEach(([x, n, c]) => {
          const r = R * n ** (1 / 3);
          pen.arrow(g, x, cy, x, cy + r + F * n * .86, C.red, small ? 5 : 8);
          pen.ball(g, x, cy, r, c);
          pen.text(g, `${n} kg`, x, cy, small ? 14 : 20, {halo: 0, c: n === 1 ? '#3a2a10' : '#fff', w: 600});
          pen.chip(g, `중력 ${n * 10} N`, x + (small ? 9 : 16), cy + r + F * n * .86 - (small ? 9 : 16), fs, {al: 'left', c: C.red, W: w});
          const ax = x - r - (small ? 13 : 26);
          pen.arrow(g, ax, cy - F * .7, ax, cy + F * .8, ACC, small ? 4 : 6);
          pen.chip(g, small ? '10 m/s²' : '가속도 10 m/s²', ax, cy - F * .7 - (small ? 12 : 18), fs, {c: C.orangeT, W: w});
        });
        return;
      }
      ruler(g, G, small);
      drone(g, cx, y0 - (small ? 15 : 26), small ? 27 : 52, m.t);
      const ra = rad(G, 1), rb = rad(G, kg), end = ui.gap === 3 || ui.push ? 3 : s.t;
      let t = still || ui.live || m.hold || m.tw ? end : min(end, m.t * .9 % (end + 1.6));
      if (ui.hang || ui.push === 1) t = 0;
      const v0 = ui.push ? 10 : 0, fall = u => Y(M.fallDist(v0, u));
      /* 두 공을 매단 줄 */
      const one = ui.gap || ui.push || ui.live;
      if (t < .01) for (const x of one ? [cx] : [xa, xb]) pen.line(g, [[x, y0 - (small ? 13 : 22)], [x, y0]], '#33414e', small ? 1.6 : 2.4);
      const x1 = one ? cx : xb;
      if (ui.push !== 1) pen.line(g, [[x1, y0], [x1, fall(end)]], 'rgba(60,80,105,.28)', small ? 2 : 3, [4, 6]);
      /* 1초마다 떨어진 거리 */
      if (ui.gap || ui.push === 2) {
        const sh = ['rgba(160,58,148,.2)', 'rgba(160,58,148,.34)'], bw = small ? 13 : 24, bx = cx - (small ? 34 : 74);
        for (let i = 0; i < 4; i++) {
          if (i >= t - .01) break;
          const a = fall(i), b = fall(min(i + 1, t));
          g.fillStyle = sh[i % 2];
          g.fillRect(bx, a, bw, b - a);
          pen.line(g, [[bx - 3, b], [cx, b]], 'rgba(160,58,148,.5)', 1.4, [3, 4]);
          if (t >= i + 1 - .01) {
            const d = M.fallDist(v0, i + 1) - M.fallDist(v0, i);
            pen.text(g, `${num(d)} m`, bx - (small ? 6 : 12), (a + b) / 2, fs, {al: 'right', c: HIGH, w: 600});
            ball(g, cx, b, ra, LIGHT, .4);
            pen.text(g, `${i + 1}초`, cx + ra + (small ? 7 : 14), b - (small && !i ? 1 : 0), fs - (small ? .5 : 1), {al: 'left', c: TIME});
          }
        }
      }
      if (ui.vel === 1) for (let u = 1; u < t - .01; u++) {
        ball(g, xb, fall(u), rb, HEAVY, .35);
        ball(g, xa, fall(u), ra, LIGHT, .35);
        g.save(); g.globalAlpha *= .55; pen.arrow(g, xb, fall(u), xb, fall(u) + 10 * u * q, VEL, aw - 1); g.restore();
        pen.chip(g, `${u}초  ${10 * u} m/s`.replace('  ', ' '), xb + rb + (small ? 6 : 14), fall(u), fs - (small ? .5 : 0), {al: 'left', c: VEL, W: w});
      }
      if (ui.sum) {
        const bx = (one ? cx : xa) - (small ? 26 : 54);
        if (m.b.t !== s.t && !ui.live) { const x = bx - (small ? 40 : 84), d = M.fallDist(0, m.b.t); pen.line(g, [[x, y0], [x, Y(d)]], '#7b8794', small ? 3 : 5); pen.line(g, [[x - 7, Y(d)], [x + 7, Y(d)]], '#7b8794', 2.4); if (abs(Y(d) - Y(M.fallDist(0, end)) + (small ? 26 : 38)) > (small ? 25 : 32)) pen.chip(g, `${trim(m.b.t)}초 ${trim(d)} m`, small ? bx - 6 : x, Y(d) + (small ? 14 : 20), fs - (small ? .5 : 0), {c: '#4f5c68', W: w, al: small ? 'right' : 'center'}); }
        const d = M.fallDist(0, t);
        pen.line(g, [[bx, y0], [bx, Y(d)]], HIGH, small ? 3 : 5);
        pen.line(g, [[bx - 7, Y(d)], [bx + 7, Y(d)]], HIGH, 2.4);
        if (t >= end - .01 && end > .4) pen.chip(g, `${trim(d)} m`, bx - (small ? 7 : 12), Y(d) - (small ? 12 : 18), fs, {al: 'right', c: HIGH, W: w});
      }
      const y = fall(t);
      if (!one) ball(g, xa, y, ra, LIGHT);
      const hb = one ? LIGHT : HEAVY, rr = one ? ra * 1.15 : rb;
      const vy = v0 + 10 * t;
      if ((ui.vel || ui.push || (!ui.hang && !ui.gap && !ui.live)) && vy > .5) { for (const x of one ? [cx] : [xa, xb]) pen.arrow(g, x, y, x, min(h - 3, y + vy * q), VEL, aw - (small ? .4 : 1)); }
      if (!one) ball(g, xa, y, ra, LIGHT);
      ball(g, x1, y, rr, hb);
      if (ui.push === 1) pen.chip(g, '10 m/s', cx + rr + (small ? 8 : 14), y + 12 * q, fs, {al: 'left', c: VEL});
      if (ui.vel) pen.chip(g, `${num(vy)} m/s`, x1 + rr + (small ? 6 : 14), min(h - 14, y), fs, {al: 'left', c: VEL, W: w});
      if (ui.hang) { pen.chip(g, '1 kg', xa - ra - (small ? 5 : 10), y, fs, {al: 'right', c: '#8a5a12'}); pen.chip(g, '3 kg', xb + rb + (small ? 5 : 10), y, fs, {al: 'left', c: HEAVY}); }
      else if (!small && !ui.vel && !ui.gap && !ui.push) pen.text(g, `${num(t, 1)}초`, x1 + rr + 15, y, 16, {al: 'left', c: TIME, w: 600});
      if (ui.k) { g.beginPath(); g.arc(x1, fall(s.t), rr + (small ? 6 : 9), 0, 7); g.strokeStyle = m.hot || m.hold ? TIME : 'rgba(70,89,106,.55)'; g.lineWidth = 2.4; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
    },
  };
  Flow.add('A1-07', {parts: [toss, drop]});
})();
