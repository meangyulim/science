/* A1-05 운동의 벡터: 속도를 바꾸는 가속도(위에서 본 차), 지나간 거리와 변위(꽃밭을 도는 강아지). 계산은 A1-05-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.A1_05;
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math, RAD = PI / 180;
  const VEL = C.blue, ACC = C.orange, ALONG = C.green, ACROSS = C.plum, GREY = '#76838f';

  /* ── 1. 속도를 바꾸는 가속도 ── */
  const V0 = 10, END = 2.5;
  const go = (s, t) => M.drive(V0, s.a, s.phi, t);
  const P = s => M.split(s.a, s.phi).par, Q = s => M.split(s.a, s.phi).perp;
  /* 휘면서 느려지면 1 m/s 가 될 때까지만, 곧게 느려지면 멈출 때까지만 보여 준다 */
  const stop = s => (P(s) < -1e-6 ? min(END, (V0 - (Q(s) > .05 ? 1 : 0)) / -P(s)) : END);
  const turn = s => go(s, 1).th / RAD;
  const side = d => (d < 4 ? '앞으로' : d < 84 ? '비스듬히 앞' : d <= 96 ? '옆으로' : d < 176 ? '비스듬히 뒤' : '뒤로');
  const geoA = m => {
    const {w, h, A, small} = m, x0 = small ? 66 : A.x0 + (w > 1000 ? 84 : 100), y0 = h - (small ? 42 : 90);
    return {x0, y0, k: min((w - x0 - 6) / 52.5, (y0 - A.y0 - 20) / 17), q: small ? 7.6 : 13, kn: small ? 14 : 18};
  };
  /* 속도를 모은 판에 차와 화살표가 가리지 않는 데까지만 달린다 */
  const clear = (m, G, s) => {
    let T = stop(s);
    if (!m.ui.hodo) return T;
    const L = m.w - (m.small ? 156 : 300), B = m.small ? 128 : m.A.y0 + 214, r = m.small ? 26 : 44;
    for (; T > .8; T -= .05) {
      const q = go(s, T), e = q.v * .4 + 2.4, x = G.x0 + (q.x + cos(q.th) * e) * G.k, y = G.y0 - (q.y + sin(q.th) * e) * G.k;
      if (y > (m.small ? 14 : 70) && (x < L || y > B) && (G.x0 + q.x * G.k + r < L || G.y0 - q.y * G.k - r > B)) break;
    }
    return T;
  };
  /* 위에서 본 차. ang 는 화면에서 왼쪽(위)으로 돈 각 */
  const car = (g, x, y, ang, L, o = {}) => {
    const W = L * .46;
    g.save();
    g.globalAlpha *= o.al ?? 1;
    g.translate(x, y);
    g.rotate(-ang);
    g.save();
    g.shadowColor = 'rgba(30,40,55,.35)';
    g.shadowBlur = L * .12;
    g.shadowOffsetY = L * .04;
    for (const [a, b] of [[.29, 1], [.29, -1], [-.3, 1], [-.3, -1]]) {
      g.save();
      g.translate(L * a, W * .47 * b);
      if (a > 0) g.rotate(-(o.steer || 0));
      pen.box(g, -L * .085, -W * .11, L * .17, W * .22, L * .03, '#2b333b');
      g.restore();
    }
    pen.box(g, -L / 2, -W / 2, L, W, L * .13, o.c || '#f4c443');
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(L * .2, -W * .3, L * .2, W * .6);
    pen.area(g, [[L * .2, -W * .38], [L * .07, -W * .32], [L * .07, W * .32], [L * .2, W * .38]], '#33424f');
    pen.area(g, [[-L * .34, -W * .36], [-L * .25, -W * .3], [-L * .25, W * .3], [-L * .34, W * .36]], '#33424f');
    pen.box(g, -L * .24, -W * .33, L * .3, W * .66, L * .04, o.top || '#ffd968');
    for (const b of [1, -1]) {
      pen.box(g, L * .44, W * .3 * b - W * .09, L * .055, W * .18, 2, '#fff8dc');
      pen.box(g, -L * .495, W * .3 * b - W * .1, L * .05, W * .2, 2, o.brake ? '#ff3a2c' : '#a33a30');
      if (o.brake) { g.globalAlpha *= .35; pen.dot(g, -L * .5, W * .3 * b, L * .11, '#ff3a2c'); g.globalAlpha /= .35; }
    }
    g.restore();
  };
  /* 넓은 연습장 바닥 */
  const lot = (g, w, h, G, small) => {
    g.fillStyle = '#eeeae3';
    g.fillRect(0, 0, w, h);
    const s = 5 * G.k, x = ((G.x0 % s) + s) % s, y = ((G.y0 % s) + s) % s;
    g.strokeStyle = 'rgba(120,105,85,.13)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let a = x; a < w; a += s) { g.moveTo(a, 0); g.lineTo(a, h); }
    for (let b = y; b < h; b += s) { g.moveTo(0, b); g.lineTo(w, b); }
    g.stroke();
    const b = small ? 12 : 26;
    g.fillStyle = '#d8d2c6';
    g.fillRect(0, h - b - 4, w, 4);
    g.fillStyle = '#c3d9a5';
    g.fillRect(0, h - b, w, b);
    const n = small ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const X = w * (i + .55) / n + (i % 3) * 9, r = (small ? 8 : 17) + (i % 2) * (small ? 2 : 4);
      pen.dot(g, X, h - 2, r, '#8fb873');
      pen.dot(g, X - r * .25, h - 2 - r * .3, r * .6, '#a6ca89');
    }
  };
  /* 흰 판 하나 */
  const card = (g, x, y, w, h) => {
    g.save();
    g.shadowColor = 'rgba(40,40,30,.16)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 12, 'rgba(255,255,255,.96)');
    g.restore();
  };
  /* 속도 화살표의 꼬리를 모은 판 */
  const hodo = (g, m, list, now, o = {}) => {
    const {w, small, A} = m, W = small ? 140 : 262, H = small ? 112 : 198, x = w - W - (small ? 8 : 26), y = small ? 8 : A.y0 + 4, q = (small ? 4.7 : 9) * (o.q || 1), px = small ? 13 : 15;
    const X = x + (o.mid ? W / 2 : W * .17), Y = y + H - (small ? 16 : 26) - (o.mid ? (small ? 22 : 40) : 0);
    card(g, x, y, W, H);
    pen.text(g, o.t || '꼬리를 모은 속도', x + (small ? 10 : 16), y + (small ? 14 : 20), px, {al: 'left', halo: 0, c: C.soft});
    const tip = p => [X + p.v * cos(p.th) * q, Y - p.v * sin(p.th) * q], a = tip(list[0]), b = tip(now);
    list.slice(1).forEach(p => pen.arrow(g, X, Y, ...tip(p), 'rgba(35,96,196,.2)', small ? 2.5 : 3.5));
    const L = hypot(b[0] - a[0], b[1] - a[1]), lie = abs(sin(now.th)) < .03 && L > 3, off = lie ? (small ? 8 : 12) : 0;
    pen.arrow(g, X, Y + off * .5, a[0], a[1] + off * .5, GREY, small ? 3.5 : 5);
    pen.arrow(g, X, Y - off * .5, b[0], b[1] - off * .5, VEL, small ? 3.5 : 5);
    if (L > 6) {
      pen.arrow(g, a[0], a[1] - off * 1.6, b[0], b[1] - off * 1.6, ACC, small ? 3.5 : 5);
      /* 이름표는 화살표의 바깥쪽에 비켜 둔다 */
      const ux = (a[0] + b[0]) / 2, uy = (a[1] + b[1]) / 2 - off * 1.6, T = small || lie ? '변화' : '속도의 변화', tw = pen.wide(g, T, px);
      let nx = lie ? 0 : (a[1] - b[1]) / L, ny = lie ? -1 : (b[0] - a[0]) / L;
      if (!lie && nx * (ux - X) + ny * (uy - Y) < 0) { nx = -nx; ny = -ny; }
      pen.text(g, T, clamp(ux + nx * (tw / 2 + 9), x + tw / 2 + 8, x + W - tw / 2 - 8), uy + ny * (px / 2 + 9), px, {c: C.orangeT, w: 600});
    }
    pen.dot(g, X, Y, small ? 3 : 4, C.ink);
  };
  const gauge = (g, x, y, r, v) => {
    pen.dot(g, x, y, r + 7, '#fff');
    pen.dot(g, x, y, r, '#28343f');
    for (let i = 0; i <= 10; i++) {
      const a = PI * (1.25 - 1.5 * i / 10), b = i % 2 ? .84 : .76;
      pen.line(g, [[x + cos(a) * r * b, y - sin(a) * r * b], [x + cos(a) * r * .93, y - sin(a) * r * .93]], '#dfe7ed', i % 2 ? 1.6 : 3);
    }
    const a = PI * (1.25 - 1.5 * v / 25);
    pen.line(g, [[x - cos(a) * r * .15, y + sin(a) * r * .15], [x + cos(a) * r * .7, y - sin(a) * r * .7]], '#ff7a59', r > 40 ? 4.5 : 3);
    pen.dot(g, x, y, r * .1, '#fff');
    pen.text(g, `${num(v)} m/s`, x, y + r * .56, r > 40 ? 16 : 13, {halo: 0, c: '#fff', w: 600});
  };
  /* 공중에서 멈춘 공: 문제에 쓴다 */
  const toss = (g, w, h, m) => {
    const {A, small, fs, ui} = m, x = small ? w * .5 : (A.x0 + w) / 2, yb = h - (small ? 26 : 50), top = small ? 74 : 150, r = small ? 10 : 17, a = small ? 46 : 88;
    pen.fade(g, 0, 0, w, h, '#cfe5f7', '#f3f9fd');
    g.fillStyle = '#c3d9a5';
    g.fillRect(0, yb + (small ? 12 : 26), w, h);
    pen.line(g, [[x, yb - (small ? 14 : 26)], [x, top + r]], 'rgba(60,80,100,.4)', 2.4, [5, 6]);
    /* 팔과 손 */
    g.save();
    g.translate(x, yb);
    g.scale(small ? .62 : 1, small ? .62 : 1);
    pen.area(g, [[-20, 80], [20, 80], [15, 26], [-15, 26]], '#3b76b8');
    pen.area(g, [[-12, 28], [12, 28], [11, 4], [-11, 4]], '#f0c39c');
    pen.box(g, -20, -10, 40, 20, 9, '#f0c39c');
    for (const i of [-1.5, -.5, .5, 1.5]) pen.box(g, i * 10 - 4.4, -26 + abs(i) * 3, 8.8, 24, 4.4, '#f0c39c');
    pen.box(g, 17, -14, 9, 20, 4.5, '#e9b88e');
    g.restore();
    pen.ball(g, x, top, r, '#e9573f');
    pen.chip(g, '지금 꼭대기', x - r - (small ? 10 : 16), top, fs, {al: 'right', c: C.ink});
    if (ui.tell) {
      pen.arrow(g, x, top + r + 3, x, top + r + 3 + a, ACC, small ? 4.5 : 7);
      pen.chip(g, '가속도 10 m/s²', x + (small ? 12 : 18), top + r + a * .55, fs, {al: 'left', c: C.orangeT});
      pen.chip(g, '속도 0', x + r + (small ? 10 : 16), top - (small ? 8 : 6), fs, {al: 'left', c: VEL});
    }
  };
  const drive = {
    k: '속도의 변화', nick: '속도를 바꾸는 가속도',
    /* q 가 1 이면 예상하는 동안 가속도 값을 가린다 */
    s: {phi: 90, a: 5, q: 0}, b: {phi: 90, a: 5}, act: 'phi', cols: '1.1fr 1fr 1fr',
    n: {
      phi: {i: 1, at: [0, 0], n: '가속도의 방향', u: '도', min: 0, max: 180, step: 5, c: ACC, t: C.orangeT, tag: s => (s.q > .5 ? '' : side(s.phi)), fmt: (x, s) => (s.q > .5 ? '?' : num(x)), un: s => (s.q > .5 ? '' : '도')},
      a: {i: 1, at: [0, 1], n: '가속도의 크기', u: 'm/s²', d: 1, min: 1, max: 6, step: .5, c: '#46596a', fmt: (x, s) => (s.q > .5 ? '?' : num(x, 1)), un: s => (s.q > .5 ? '' : 'm/s²')},
      p: {at: [1, 0], n: '속도와 나란한 몫', u: 'm/s²', d: 1, c: ALONG, f: P, e: s => `${tint('#46596a', trim(s.a))} × cos ${tint(C.orangeT, num(s.phi) + '°')}`, tag: () => ''},
      q: {at: [1, 1], n: '속도에 수직인 몫', u: 'm/s²', d: 1, c: ACROSS, f: Q, e: s => `${tint('#46596a', trim(s.a))} × sin ${tint(C.orangeT, num(s.phi) + '°')}`, tag: () => ''},
      V: {at: [2, 0], n: '1초 뒤의 속력', u: 'm/s', d: 1, c: VEL, f: s => go(s, 1).v, e: s => `10 m/s ${P(s) < -.04 ? '−' : '+'} ${tint(ALONG, num(abs(P(s)), 1) + ' m/s')}`, tag: s => (P(s) > .04 ? '빨라짐' : P(s) < -.04 ? '느려짐' : '그대로'), lo: () => 0, hi: () => 17},
      D: {at: [2, 1], n: '1초 동안 돈 각', u: '도', c: VEL, f: turn, e: s => (Q(s) > .04 ? '왼쪽으로 돌아요' : '곧게 가요'), tag: s => (Q(s) > .04 ? '' : '그대로')},
    },
    l: [['phi', 'p', '앞뒤로 미는 만큼'], ['phi', 'q'], ['a', 'p'], ['a', 'q', '옆으로 미는 만큼'], ['p', 'V', '빠르기를 바꿔요'], ['q', 'D', '방향을 바꿔요']],
    claim({s}) {
      const p = P(s), q = Q(s), v = trim(abs(p));
      if (q < .04) return p > 0 ? `곧게 가면서<br>1초에 ${v} m/s씩 빨라져요` : `곧게 가면서<br>1초에 ${v} m/s씩 느려져요`;
      if (abs(p) < .04) return `빠르기는 그대로이고<br>방향만 1초에 ${num(turn(s))}도 바뀌어요`;
      return p > 0 ? '빨라지면서<br>왼쪽으로 휘어요' : '느려지면서<br>왼쪽으로 휘어요';
    },
    steps: [
      {
        k: '예상', h: '10 m/s 그대로 모퉁이를 돌아요.<br>가속도가 있을까요?', p: '계기판의 바늘은 내내 10 m/s를 가리켜요. 먼저 골라 보세요.',
        s: {phi: 90, a: 5, q: 1}, show: [], fix: 1, ui: {gauge: 1, bare: 1}, ask: ['있다', '없다'].map(t => '가속도가 ' + t),
        a: {
          h: '있어요.<br>속도 화살표가 돌아갔어요', show: ['V', 'D'], s: {q: 0}, ui: {gauge: 1, hodo: 1},
          p: ['맞아요. 속도는 빠르기와 방향을 함께 나타내는 화살표예요. 길이가 같아도 방향이 바뀌면 속도가 바뀐 거예요.', '빠르기가 같으니 없을 것 같지요. 그런데 속도는 방향까지 담은 화살표예요. 길이가 같아도 돌아가면 속도가 바뀐 거예요.'],
        },
        go: '얼마나 바뀔까요?',
      },
      {
        k: '속도 변화', h: '꼬리를 모으면<br>바뀐 만큼이 보여요', p: '처음 화살표의 끝에서 나중 화살표의 끝까지가 속도의 변화예요. 걸린 시간으로 나누면 가속도이고, 길이 휘어 들어가는 쪽을 향해요.',
        s: {phi: 90, a: 5}, show: ['V', 'D'], lit: ['V', 'D'], fix: 1, ui: {hodo: 1, slow: 1},
      },
      {
        k: '나란하면', h: '속도와 나란한 가속도는<br>빠르기만 바꿔요', p: '앞으로 밀면 1초에 5 m/s씩 빨라지고, 뒤로 당기면(회색 차) 그만큼 느려져요. 가속도는 언제나 힘을 받는 쪽을 향해요.',
        s: {phi: 0, a: 5}, b: {phi: 180, a: 5}, show: ['p', 'V'], lit: ['phi', 'a', 'p', 'V'], fix: 1, ui: {hodo: 1, ghost: 1, nt: 1},
      },
      {
        k: '수직이면', h: '속도에 수직인 가속도는<br>방향만 바꿔요', p: '옆으로 5 m/s²로 밀면 1초에 29도씩 돌아요. 빠르기는 10 m/s 그대로예요. 언제나 수직이면 원을 그리며 돌아요.',
        s: {phi: 90, a: 5}, show: ['p', 'V', 'q', 'D'], lit: ['phi', 'a', 'q', 'D'], fix: 1, ui: {hodo: 1},
      },
      {
        k: '합치기', h: '비스듬한 가속도는<br>두 몫으로 나눠 봐요', p: '60도로 밀면 나란한 몫 2.5 m/s²는 빠르게, 수직인 몫 4.3 m/s²는 돌게 해요. 90도보다 작으면 빨라지고, 크면 느려져요.',
        s: {phi: 60, a: 5}, ui: {split: 1, hodo: 1}, fix: 1,
      },
      {
        k: '바꿔 보기', free: 1, h: m => drive.claim(m), p: '주황색 화살표의 끝을 끌어 차를 미는 방향과 세기를 바꿔 보세요. <b>가속도 = 속도의 변화 ÷ 시간</b>',
        s: {phi: 120, a: 5}, ui: {k: 1, split: 1, hodo: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '왼쪽으로 돌면서 1초에<br>2.5 m/s씩 느려지게 하세요', p: '미는 세기는 5 m/s²로 정해져 있어요. 화살표의 끝을 끌어 방향을 맞추세요.',
            s: {phi: 90, a: 5}, show: [], fix: ['a'], ui: {k: 1, hold: 1}, btn: '달려 보기', ok: m => abs(m.s.phi - 120) < 4, after: {hold: 0, split: 1, hodo: 1},
            yes: '맞았어요. 120도예요', yp: '뒤로 향하는 몫이 5 × 0.5 = 2.5 m/s²예요. 휜 길에서 느려지고 있으면 가속도는 언제나 안쪽을 향하면서 속도와 90도보다 크게 벌어져요.',
            no: ({s}) => (P(s) > -.04 ? '느려지지 않아요. 화살표가 뒤쪽으로 조금 기울어야 해요.' : `1초에 ${num(-P(s), 1)} m/s씩 느려져요. ${-P(s) > 2.5 ? '너무 뒤로 기울었어요.' : '조금 더 뒤로 기울여 보세요.'}`),
          },
          {
            h: '10 m/s로 가다가 반 바퀴 돌아<br>반대쪽으로 10 m/s예요', p: '계기판은 내내 10 m/s였어요. 속도의 변화는 크기가 얼마일까요?',
            s: {phi: 90, a: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {back: 1}, after: {hodo: 1}, ask: ['0 m/s', '10 m/s', '20 m/s'], ok: 2,
            yes: '맞았어요. 20 m/s예요', yp: '오른쪽 화살표의 끝에서 왼쪽 화살표의 끝까지 재면 10 + 10 = 20 m/s예요. 빠르기가 같아도 방향이 반대면 가장 크게 바뀐 거예요.',
            why: ['빠르기만 견준 값이에요. 두 화살표의 꼬리를 모아 보세요.', '멈추기까지의 변화예요. 거기서 반대쪽으로 다시 10 m/s가 됐어요.', ''],
          },
          {
            h: '공이 꼭대기에 닿은 순간<br>속도와 가속도는?', p: '공을 위로 똑바로 던졌어요. 중력은 공을 언제나 아래로 당겨요. (g = 10 m/s²)',
            s: {phi: 90, a: 5}, show: [], lit: [], keep: 1, fix: 1, ui: {toss: 1}, after: {tell: 1}, ask: ['둘 다 0이다', '속도는 0, 가속도는 아래로 10 m/s²', '속도는 아래로, 가속도는 0'], ok: 1,
            yes: '맞았어요. 멈춘 순간에도 가속도는 그대로예요', yp: '가속도는 힘이 정해요. 중력이 그대로 당기고 있으니 가속도도 그대로이고, 그래서 공은 꼭대기에 머물지 않고 곧바로 내려와요.',
            why: ['가속도까지 0이라면 공은 꼭대기에 떠 있어야 해요.', '', '올라가던 속도가 내려가는 속도로 바뀌는 순간이에요. 그 사이에 어떤 값을 지날까요?'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geoA(m), {phi, a} = m.s, l = a * G.q + G.kn;
      return [{id: 'phi', x: G.x0 + cos(phi * RAD) * l, y: G.y0 - sin(phi * RAD) * l, r: 34}];
    },
    pull(m, id, x, y) {
      const G = geoA(m), dx = x - G.x0, dy = max(0, G.y0 - y), v = {phi: clamp(round(atan2(dy, dx) / RAD / 5) * 5, 0, 180)};
      if (m.fix !== 1 && !(m.fix || []).includes('a')) v.a = clamp(round((hypot(dx, dy) - G.kn) / G.q * 2) / 2, 1, 6);
      m.set(v, 'phi');
    },
    draw(g, w, h, m) {
      const {ui, small, fs} = m, G = geoA(m), {x0, y0, k} = G;
      if (ui.toss) return toss(g, w, h, m);
      const s = ui.back ? {phi: 90, a: 12.5} : m.s, L = max(small ? 32 : 58, 4.6 * k), T = ui.back ? PI * V0 / 12.5 : clear(m, G, s), held = m.hold === 'phi', aw = small ? 3.5 : 5, vq = .4 * k;
      if (ui.hold) m.t = 0;
      const p = held || (still && !ui.hold) ? 99 : m.t * (ui.slow ? .55 : .8) % (T + 1.1), t = ui.hold ? 0 : min(p, T), z = go(s, t);
      const at = q => [x0 + q.x * k, y0 - q.y * k];
      lot(g, w, h, G, small);
      const path = (S, E, c, W, dash) => pen.line(g, Array.from({length: 41}, (_, i) => at(go(S, E * i / 40))), c, W, dash);
      const vel = (q, c, W = aw) => { const [x, y] = at(q), e = L * .52; pen.arrow(g, x + cos(q.th) * e, y - sin(q.th) * e, x + cos(q.th) * (e + q.v * vq), y - sin(q.th) * (e + q.v * vq), c, W); };
      const steer = q => (Q(s) > .05 ? min(.5, Q(s) / max(3, q.v) * .55) : 0);
      /* 처음 값의 차 */
      if (ui.ghost && (m.b.phi !== s.phi || m.b.a !== s.a)) {
        const B = {...m.b}, Tb = stop(B), u = min(p, Tb), q = go(B, u), dy = ui.nt ? (small ? -30 : -62) : 0;
        g.save();
        g.translate(0, dy);
        path(B, Tb, 'rgba(90,104,118,.6)', 2.4, [7, 6]);
        car(g, ...at(q), q.th, L, {c: '#c3cbd2', top: '#d8dee3', brake: P(B) < -.05});
        if (q.v > .2) vel(q, GREY);
        if (ui.nt) pen.chip(g, q.v < .05 ? '멈춤' : `${num(q.v, 1)} m/s`, at(q)[0], at(q)[1] - L * .23 - (small ? 13 : 20), fs - 1, {c: '#4f5c68', W: w});
        g.restore();
      }
      path(s, T, 'rgba(35,96,196,.2)', small ? 3.5 : 5);
      /* 0.5초마다 남긴 모습 */
      if (!ui.bare) for (let u = 0; u < t - .02; u += .5) {
        const q = go(s, u);
        if (u > 0 || !(ui.k || ui.split)) car(g, ...at(q), q.th, L, {al: .26});
        vel(q, 'rgba(35,96,196,.34)', aw - 1);
      }
      /* 출발할 때 미는 화살표와 그 두 몫 */
      const hot = m.hot === 'phi' || held;
      if (ui.k || ui.split) {
        const f = s.phi * RAD, l = s.a * G.q, flat = abs(cos(f)) ** 8 * (small ? 13 : 23), ex = x0 + cos(f) * l, ey = y0 - sin(f) * l;
        if (t > .05) car(g, x0, y0, 0, L, {al: .55});
        if (ui.split && flat < 6) {
          pen.line(g, [[ex, y0], [ex, ey], [x0, ey]], 'rgba(60,75,90,.5)', 1.6, [4, 4]);
          if (abs(P(s)) > .1) pen.arrow(g, x0, y0, ex, y0, ALONG, aw);
          if (Q(s) > .1) pen.arrow(g, x0, y0, x0, ey, ACROSS, aw);
        }
        if (t < .05) car(g, x0, y0, 0, L, {steer: steer(z), brake: P(s) < -.05});
        const d = ui.k ? 0 : flat;
        pen.arrow(g, x0, y0 + d, ex, ey + d, ACC, aw + 1.5);
        if (ui.k) pen.knob(g, x0 + cos(f) * (l + G.kn), y0 - sin(f) * (l + G.kn), ACC, -f, hot, small ? 11 : 13);
      }
      /* 달리는 차 */
      if (t >= .05 || !(ui.k || ui.split)) {
        const [x, y] = at(z), n = z.th + s.phi * RAD, l = s.a * G.q * (ui.back ? .4 : .8), lie = abs(cos(s.phi * RAD)) > .95;
        car(g, x, y, z.th, L, {steer: steer(z), brake: P(s) < -.05 && z.v > .05});
        if (z.v > .2) vel(z, VEL, aw + 1);
        if (!ui.bare && !ui.back) {
          const o = lie ? L * .23 + (small ? 7 : 12) : 0, sx = x + sin(z.th) * o, sy = y + cos(z.th) * o;
          pen.arrow(g, sx, sy, sx + cos(n) * l, sy - sin(n) * l, ACC, aw + .5);
          if (!small && lie) pen.text(g, '가속도', sx + cos(n) * l * .5, sy + 17, 15, {c: C.orangeT, w: 600});
        }
        if (!ui.k || !small) {
          const e = L * .5 + (small ? 14 : 22), a = lie ? PI / 2 : z.th - PI / 2;
          pen.chip(g, z.v < .05 ? '멈춤' : `${num(z.v, ui.bare || ui.back ? 0 : 1)} m/s`, x + cos(a) * e, y - sin(a) * (lie ? L * .23 + (small ? 13 : 20) : e), fs - (small ? .5 : 0), {c: VEL, W: w});
        }
      }
      if (ui.hodo) {
        const list = [];
        for (let u = 0; u < (ui.back ? 1 : t) - .02; u += .5) list.push(go(s, u));
        if (!list.length) list.push(go(s, 0));
        hodo(g, m, ui.back ? [list[0]] : list, z, ui.back ? {mid: 1, q: .85} : {});
      }
      if (ui.gauge) {
        const r = small ? 34 : 66, below = ui.hodo;
        gauge(g, w - r - (small ? 17 : 44), below ? (small ? 0 : m.A.y0 + 4 + 198 + r + 26) + (small ? h - 14 - r - 12 : 0) : m.A.y0 + r + (small ? 8 : 16), r, z.v);
      }
    },
  };

  /* ── 2. 지나간 거리와 변위 ── */
  const TIME = '#46596a', ROAD = '#7b6436', LEN = C.orange, DIS = C.blue;
  const run = s => (s.w ? M.PRESETS.square : M.PRESETS.circ), MID = [[0, 0], [1.5, 1.5]];
  const dist = s => M.distance(run(s), 0, s.t), disp = s => M.len(M.disp(run(s), 0, s.t));
  const geoB = m => {
    const {w, h, A, small} = m, x0 = A.x0, up = A.y0 < 30 ? (small ? 9 : 14) : 0, k = min((w - x0) / (small ? 6.6 : 7.4), (h - A.y0 - 2 * up - (small ? 20 : 34)) / 4.5), c = MID[m.s.w], cx = small ? w * .5 : x0 + (w - x0) * .47, cy = A.y0 + (h - A.y0) / 2 + up;
    return {k, cx, cy, X: x => cx + (x - c[0]) * k, Y: y => cy - (y - c[1]) * k};
  };
  /* 위에서 본 강아지 */
  const dog = (g, x, y, ang, L, step, al = 1) => {
    g.save();
    g.globalAlpha *= al;
    g.translate(x, y);
    g.rotate(-ang);
    const f = sin(step * 11) * L * .09, B = '#a56a37', D = '#7c4a22';
    for (const [a, b, z] of [[.2, 1, f], [.2, -1, -f], [-.24, 1, -f], [-.24, -1, f]]) pen.box(g, L * a + z - L * .07, L * .15 * b - L * .05, L * .16, L * .1, L * .05, D);
    pen.line(g, [[-L * .36, 0], [-L * .56, sin(step * 15) * L * .13]], D, L * .07);
    g.fillStyle = 'rgba(40,50,30,.18)';
    g.beginPath(); g.ellipse(0, L * .05, L * .42, L * .19, 0, 0, 7); g.fill();
    g.fillStyle = B;
    g.beginPath(); g.ellipse(-L * .04, 0, L * .38, L * .175, 0, 0, 7); g.fill();
    g.fillStyle = '#e9c9a0';
    g.beginPath(); g.ellipse(-L * .1, 0, L * .16, L * .09, 0, 0, 7); g.fill();
    pen.dot(g, L * .36, 0, L * .17, B);
    for (const b of [1, -1]) { g.fillStyle = D; g.beginPath(); g.ellipse(L * .3, L * .16 * b, L * .1, L * .055, .5 * b, 0, 7); g.fill(); }
    pen.dot(g, L * .5, 0, L * .085, '#e9c9a0');
    pen.dot(g, L * .565, 0, L * .036, '#2b2320');
    pen.line(g, [[L * .2, -L * .13], [L * .2, L * .13]], '#d8413a', L * .055);
    g.restore();
  };
  const garden = (g, w, h, G, sq, small) => {
    g.fillStyle = '#e3efcf';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % w, y = (i * 89.3 + 31) % h;
      pen.line(g, [[x, y], [x + 2, y - 6]], 'rgba(120,160,80,.35)', 1.6);
      pen.line(g, [[x + 4, y], [x + 7, y - 5]], 'rgba(120,160,80,.35)', 1.6);
    }
    const {cx, cy, k} = G, r = (sq ? 1.5 : 2) * k, W = k * .46, ring = (d, c) => {
      g.beginPath();
      if (sq) g.roundRect(cx - r - d, cy - r - d, 2 * (r + d), 2 * (r + d), max(2, d * 1.2 + k * .22)); else g.arc(cx, cy, r + d, 0, 7);
      g.fillStyle = c;
      g.fill();
    };
    ring(W / 2 + 3, '#cdbb92');
    ring(W / 2, '#efe3c6');
    ring(-W / 2, '#cdbb92');
    ring(-W / 2 - 3, '#a9cf83');
    const col = ['#f2889b', '#f6c445', '#ffffff', '#c793d8', '#f59a62'], R = r - W / 2 - k * .16;
    for (let i = 0; i < 44; i++) {
      const a = i * 2.39996, d = Math.sqrt((i + .5) / 44) * R * (sq ? 1.18 : 1);
      let x = cos(a) * d, y = sin(a) * d;
      if (sq) { x = clamp(x, -R, R); y = clamp(y, -R, R); }
      const q = k * (small ? .085 : .075), c = col[i % 5];
      for (let j = 0; j < 5; j++) pen.dot(g, cx + x + cos(j * 1.257 + i) * q, cy + y + sin(j * 1.257 + i) * q, q * .72, c);
      pen.dot(g, cx + x, cy + y, q * .6, c === '#f6c445' ? '#b8742a' : '#f3b52f');
    }
  };
  const flag = (g, x, y, small) => {
    const H = small ? 24 : 38;
    pen.line(g, [[x, y], [x, y - H]], C.ink, small ? 2.4 : 3.4);
    pen.area(g, [[x, y - H], [x + H * .56, y - H * .8], [x, y - H * .58]], C.plum);
    pen.dot(g, x, y, small ? 3 : 4.5, C.ink);
  };
  const walk = {
    k: '변위', nick: '지나간 거리와 변위',
    s: {t: 4, w: 0}, b: {t: 2, w: 0}, act: 't', cols: '1.1fr 1fr 1fr',
    n: {
      t: {i: 1, at: [0, 0], n: '걸린 시간', u: '초', d: 2, min: .25, max: 8, step: .25, x0: 0, c: TIME, fmt: x => trim(x, 2)},
      w: {i: 1, at: [0, 1], n: '길의 모양', opts: ['둥근 길', '네모 길'], c: ROAD},
      L: {at: [1, 0], n: '지나간 거리', u: 'm', d: 2, c: LEN, t: C.orangeT, f: dist, e: s => `1초에 ${s.w ? '1.50' : '1.57'} m씩 ${tint(TIME, trim(s.t, 2) + '초')}`},
      D: {at: [1, 1], n: '변위의 크기', u: 'm', d: 2, c: DIS, f: disp, e: () => '출발점에서 곧게 잰 길이'},
      a: {at: [2, 0], n: '평균 속력', u: 'm/s', d: 2, c: LEN, t: C.orangeT, f: s => (s.t < .01 ? M.len(run(s).vel(0)) : dist(s) / s.t), e: s => `${tint(C.orangeT, num(dist(s), 2) + ' m')} ÷ ${tint(TIME, trim(s.t, 2) + '초')}`, lo: () => 0, hi: () => 1.9},
      v: {at: [2, 1], n: '평균 속도의 크기', u: 'm/s', d: 2, c: DIS, f: s => (s.t < .01 ? M.len(run(s).vel(0)) : disp(s) / s.t), e: s => `${tint(DIS, num(disp(s), 2) + ' m')} ÷ ${tint(TIME, trim(s.t, 2) + '초')}`, lo: () => 0, hi: () => 1.9},
    },
    l: [['t', 'L', '쉬지 않고 가요'], ['t', 'D'], ['w', 'L'], ['w', 'D', '길이 휜 만큼 짧아져요'], ['L', 'a', '시간으로 나눠요'], ['D', 'v', '시간으로 나눠요']],
    touch(m) { m.t = m.s.t / 2 + .8; },
    claim({s}) {
      const L = dist(s), D = disp(s);
      if (D < .02) return `${num(L, 1)} m를 갔지만<br>제자리라서 변위는 0이에요`;
      if (L - D < .005) return '곧은 길에서는<br>거리와 변위가 같아요';
      return `${num(L, 1)} m를 갔지만<br>변위는 ${num(D, 1)} m예요`;
    },
    enter(m) { m.mem.O = [.2, -.7]; },
    steps: [
      {
        k: '예상', h: '꽃밭을 반 바퀴 돌았어요.<br>출발점에서 몇 m일까요?', p: '꽃밭의 반지름은 2 m이고, 강아지는 4초 동안 6.28 m를 달렸어요.',
        s: {t: 4, w: 0}, show: ['L'], fix: 1, ui: {len: 1, nt: 1}, ask: ['6.28 m', '4 m', '2 m'],
        a: {
          h: '곧게 재면 4 m예요', show: ['L', 'D'], ui: {len: 1, dis: 1, nt: 1},
          p: ['6.28 m는 지나간 길의 길이예요. 출발점에서 지금 자리까지 곧게 그은 화살표를 <b>변위</b>라고 해요.', '맞아요. 출발점에서 지금 자리까지 곧게 그은 화살표를 <b>변위</b>라고 해요. 크기는 꽃밭의 지름과 같아요.', '2 m는 반지름이에요. 출발점에서 지금 자리까지 곧게 그은 화살표를 <b>변위</b>라고 해요.'],
        },
      },
      {
        k: '화살표', h: '변위는 처음 자리와<br>나중 자리만 봐요', p: '기준점 O에서 두 자리까지 그은 화살표가 위치예요. 그 차이가 변위라서, 깃발을 끌어 O를 옮겨도 변위는 그대로예요.',
        s: {t: 3, w: 0}, show: ['L', 'D'], lit: ['t', 'D'], fix: 1, ui: {dis: 1, O: 1, len: 1, nt: 1, stay: 1},
      },
      {
        k: '평균', h: '거리로 나누면 평균 속력,<br>변위로 나누면 평균 속도', p: '6.28 ÷ 4 = 1.57 m/s이고 4 ÷ 4 = 1 m/s예요. 길이 휘어 있으면 거리가 변위보다 길어서 평균 속력이 더 커요.',
        s: {t: 4, w: 0}, lit: ['t', 'L', 'D', 'a', 'v'], fix: 1, ui: {len: 1, dis: 1, nt: 1},
      },
      {
        k: '한 바퀴', h: '한 바퀴를 돌아오면<br>변위는 0이에요', p: '12.6 m나 달렸지만 자리는 그대로예요. 그래서 평균 속도도 0이고, 평균 속력은 1.57 m/s 그대로예요.',
        s: {t: 8, w: 0}, fix: 1, ui: {len: 1, dis: 1, nt: 1},
      },
      {
        k: '한순간', h: '시간을 짧게 잡으면<br>변위가 길에 붙어요', p: '3초, 2초, 1초, 0.5초 동안의 변위예요. 짧아질수록 길을 따라가지요. 그래서 한순간의 속도는 언제나 길이 뻗은 쪽(접선)을 향해요.',
        s: {t: .5, w: 0}, b: {t: 3, w: 0}, lit: ['t', 'D', 'v'], ui: {fan: 1, dis: 1, stay: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => walk.claim(m), p: '시간을 늘리거나 길을 바꿔 보세요. <b>평균 속도 = 변위 ÷ 시간</b>',
        s: {t: 6, w: 0}, ui: {len: 1, dis: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'A에서 D까지 6초 걸렸어요.<br>평균 속도의 크기는?', p: '한 변이 3 m인 네모 길을 A, B, C, D 차례로 갔어요.',
            s: {t: 6, w: 1}, b: {t: 6, w: 1}, show: [], fix: 1, ui: {abc: 1, len: 2}, after: {dis: 1, len: 1}, ask: ['0.5 m/s', '1 m/s', '1.5 m/s'], ok: 0,
            yes: '맞았어요. 0.5 m/s예요', yp: '변위는 A에서 D까지 한 변 3 m뿐이라 3 ÷ 6 = 0.5 m/s예요. 거리는 세 변 9 m라서 평균 속력은 1.5 m/s예요.',
            why: ['', '세 변이 아니라 두 자리만 보세요. A에서 D까지 곧게 재면 몇 m일까요?', '지나간 거리 9 m로 나눈 평균 속력이에요. 평균 속도는 변위로 나눠요.'],
          },
          {
            h: '네모 길에서 변위가<br>가장 커지는 순간에 멈춰 보세요', p: 'A에서 출발해 1초에 1.5 m씩 가요. 시간을 맞추고 확인을 눌러 보세요.',
            s: {t: 1, w: 1}, b: {t: 1, w: 1}, show: [], fix: ['w'], ui: {abc: 1, len: 2, k: 1}, after: {dis: 1, len: 1}, btn: '확인', ok: m => abs(m.s.t - 4) < .13,
            yes: '맞았어요.<br>마주 보는 모서리 C예요', yp: '4초 뒤에 6 m를 가서 C에 닿아요. 이때 변위는 대각선이라 √(3² + 3²), 약 4.24 m예요. 더 가면 거리는 늘지만 변위는 줄어요.',
            no: ({s}) => `지금 변위는 ${num(disp(s), 2)} m예요. ${s.t < 4 ? '더 멀어질 수 있어요.' : '지나쳤어요. 출발점에 다시 가까워지고 있어요.'}`,
          },
          {
            h: '지나간 거리와 변위의 크기가<br>똑같은 때는 언제일까요?', p: '둥근 길, 네모 길, 곧은 길을 떠올려 보세요.',
            s: {t: 1.5, w: 1}, b: {t: 1.5, w: 1}, show: [], fix: 1, ui: {}, after: {len: 1, dis: 1}, ask: ['아주 천천히 갈 때', '곧은 길을 한쪽으로만 갈 때', '한 바퀴를 다 돌 때'], ok: 1,
            yes: '맞았어요. 곧게 갈 때만 같아요', yp: '조금이라도 휘거나 되돌아오면 거리가 더 길어요. 그래서 평균 속력은 평균 속도의 크기보다 작아질 수 없어요.',
            why: ['느리게 가도 길이 휘면 거리가 더 길어요.', '', '한 바퀴를 돌면 변위는 0이에요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const G = geoB(m), {ui, s} = m;
      if (ui.O) { const O = m.mem.O || [0, 0]; return [{id: 'O', x: G.X(O[0]), y: G.Y(O[1]), r: 40}]; }
      if (!ui.k) return [];
      const p = run(s).pos(s.t);
      return [{id: 't', x: G.X(p[0]), y: G.Y(p[1]), r: 40}];
    },
    pull(m, id, x, y) {
      const G = geoB(m), c = MID[m.s.w], px = (x - G.cx) / G.k, py = (G.cy - y) / G.k;
      if (id === 'O') { m.mem.O = [clamp(px, -2.7, 2.7) + c[0], clamp(py, -1.9, 1.9) + c[1]]; return; }
      /* 강아지를 길을 따라 끈다: 가장 가까운 자리, 단 한 번에 반 바퀴를 건너뛰지 않는다 */
      let best = m.s.t, d0 = 1e9;
      for (let t = .25; t <= 8; t += .25) {
        if (abs(t - m.s.t) > 2.6) continue;
        const p = run(m.s).pos(t), d = hypot(p[0] - c[0] - px, p[1] - c[1] - py);
        if (d < d0) { d0 = d; best = t; }
      }
      m.set({t: best}, 't');
      m.t = best / 2 + .8;
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geoB(m), {X, Y, k} = G, R = run(s), sq = s.w === 1, aw = small ? 4 : 6;
      const t = still || ui.stay || m.hold || m.tw ? s.t : min(s.t, m.t % (s.t / 2 + 2.6) * 2), done = t >= s.t - 1e-6;
      const p = R.pos(t), A0 = R.pos(0), v = R.vel(min(t, 7.99)), pt = q => [X(q[0]), Y(q[1])];
      garden(g, w, h, G, sq, small);
      const way = to => { const n = max(2, round(to * 10)), q = Array.from({length: n + 1}, (_, i) => R.pos(to * i / n)); return q.map(pt); };
      if (ui.len) {
        pen.line(g, way(s.t), 'rgba(217,100,12,.28)', aw + 1);
        pen.line(g, way(t), LEN, aw + 1);
        if (done && ui.len === 1) {
          const q = R.pos(sq ? min(1, s.t / 2) : s.t * (s.t > 7.5 ? .62 : .5)), c = MID[s.w], l = hypot(q[0] - c[0], q[1] - c[1]) || 1, o = k * .24 + (small ? 14 : 22);
          pen.chip(g, `거리 ${num(dist(s), 2)} m`, X(q[0]) + (q[0] - c[0]) / l * (o + (small ? 24 : 38)), Y(q[1]) - (q[1] - c[1]) / l * o, fs, {c: C.orangeT, W: w});
        }
      }
      if (ui.abc) ['A', 'B', 'C', 'D'].forEach((n, i) => { const x = i === 0 || i === 3 ? -1 : 1, y = i < 2 ? -1 : 1, o = k * .23 + (small ? 11 : 17); pen.text(g, n, G.cx + x * (1.5 * k + o), G.cy - y * (1.5 * k + o * .6), fs + 2, {w: 600}); });
      /* 짧아지는 변위들 */
      if (ui.fan) {
        const [ax, ay] = pt(A0), u = R.vel(0), l = M.len(u);
        pen.line(g, [[ax, ay + k * .5], [ax + u[0] / l * k * 2.2, ay - u[1] / l * k * 2.2]], 'rgba(35,48,59,.45)', 2, [6, 6]);
        for (const q of [3, 2, 1]) if (q > s.t + .1) {
          const e = pt(R.pos(q));
          pen.arrow(g, ax, ay, ...e, 'rgba(35,96,196,.36)', aw - 1);
          dog(g, ...e, atan2(R.vel(q)[1], R.vel(q)[0]), small ? 26 : 48, 0, .4);
          pen.chip(g, `${q}초`, e[0] + (small ? 18 : 30), e[1] - (small ? 14 : 22), fs - (small ? .5 : 1), {c: DIS, W: w});
        }
        pen.text(g, small ? '접선' : '길이 뻗은 쪽', ax - 9, ay - k * 1.95, fs - 1, {al: 'right', c: C.ink});
      }
      /* 기준점에서 그은 위치 */
      if (ui.O) {
        const O = pt(m.mem.O || [0, 0]);
        for (const q of [A0, p]) pen.arrow(g, ...O, ...pt(q), 'rgba(35,48,59,.62)', aw - 1.5);
        flag(g, O[0], O[1], small);
        pen.text(g, 'O', O[0] - (small ? 11 : 16), O[1] + (small ? 5 : 8), fs + 1, {w: 600});
        pen.knob(g, O[0], O[1] + (small ? 15 : 24), C.plum, PI / 4, m.hot === 'O' || m.hold === 'O', small ? 10 : 12);
      }
      const [ax, ay] = pt(A0), [x, y] = pt(p);
      if (ui.dis && hypot(x - ax, y - ay) > k * 1.2 || ui.dis && done) {
        pen.arrow(g, ax, ay, x, y, DIS, aw + 1);
        const D = M.len(M.disp(R, 0, t));
        if (D > .05 && !ui.fan) pen.chip(g, `변위 ${num(D, 2)} m`, (ax + x) / 2, (ay + y) / 2 + (abs(x - ax) < k * .4 ? 0 : small ? 16 : 24), fs, {c: DIS, W: w});
        if (done && D <= .05) pen.chip(g, '변위 0 m', ax - (small ? 6 : 14), ay + (small ? 30 : 48), fs, {c: DIS, W: w});
      }
      pen.dot(g, ax, ay, small ? 6 : 9, '#fff');
      pen.dot(g, ax, ay, small ? 4 : 6, C.ink);
      if (!ui.abc) { if (sq) pen.text(g, '출발', ax, ay + k * .23 + (small ? 12 : 18), fs, {w: 600}); else pen.text(g, '출발', ax - (small ? 10 : 16), ay + (ui.fan ? 6 : 0), fs, {al: 'right', w: 600}); }
      dog(g, x, y, atan2(v[1], v[0]), small ? 32 : 58, done && !m.hold ? 0 : m.t);
      if (ui.fan) pen.chip(g, `${trim(s.t, 2)}초`, x + (small ? 24 : 42), y + (small ? 6 : 8), fs - (small ? .5 : 1), {al: 'left', c: DIS, W: w});
      if (ui.k) { g.beginPath(); g.arc(x, y, small ? 21 : 37, 0, 7); g.strokeStyle = m.hot === 't' || m.hold === 't' ? TIME : 'rgba(70,89,106,.5)'; g.lineWidth = 2.5; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
      if (!small && !ui.stay) pen.text(g, `${num(t, 1)}초 지남 (2배 빠르게)`, w - 30, h - 20, 15, {al: 'right', c: '#55683a'});
    },
  };
  Flow.add('A1-05', {parts: [drive, walk]});
})();
