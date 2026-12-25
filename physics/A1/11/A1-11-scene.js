/* A1-11 여러 가지 구심력: 기둥에 매단 줄 공, 커브 길의 자동차, 물통 돌리기. 계산은 A1-11-model.js (g = 10 m/s²)
   구심력은 따로 있는 힘이 아니다. 실제로 있는 힘(장력 · 중력 · 마찰력 · 길이 받치는 힘)을 더한 것이 안쪽을 가리킬 때 붙이는 이름이다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A1_11;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2, sign} = Math, RAD = PI / 180, TAU = 2 * PI;
  /* 힘의 색은 세 장면이 같다 */
  const WT = C.orange, WTT = C.orangeT, PULL = C.green, RUB = C.red, HOLD = C.blue, NET = C.plum, LEN = '#46596a', ANG = '#8a6100', TIME = '#17458f', GREY = '#76838f';
  const one = k => abs(k - 1) < .005, be = t => t + (/반$|0$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, a, b, c, w = 2, dash, p = 0, q = TAU) => { g.beginPath(); g.ellipse(x, y, a, b, 0, p, q); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  /* 흰 테두리를 두른 화살표. 그림 위에서도 잘 보인다 */
  const force = (g, x, y, dx, dy, c, w) => {
    const L = hypot(dx, dy);
    if (L < 5) return;
    const a = dx / L, b = dy / L, h = min(L, w * 3), q = h * .62, k = w / 2, n = L - h * .82, P = [[0, k], [n, k], [L - h, q], [L, 0], [L - h, -q], [n, -k], [0, -k]].map(([u, v]) => [x + a * u - b * v, y + b * u + a * v]);
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.5);
    pen.area(g, P, c);
  };
  const ghost = (g, x, y, dx, dy, c, w) => { if (hypot(dx, dy) < 6) return; pen.line(g, [[x, y], [x + dx, y + dy]], c, w, [6, 5]); const a = atan2(dy, dx), h = w * 4; pen.area(g, [[x + dx, y + dy], [x + dx - cos(a) * h + sin(a) * h * .6, y + dy - sin(a) * h - cos(a) * h * .6], [x + dx - cos(a) * h - sin(a) * h * .6, y + dy - sin(a) * h + cos(a) * h * .6]], c); };
  const tree = (g, x, y, H, a = 1) => {
    g.save();
    g.globalAlpha *= a;
    g.translate(x, y);
    g.scale(H / 100, H / 100);
    pen.area(g, [[-4, 0], [-2.4, -50], [2.4, -50], [4.4, 0]], '#9a7a58');
    for (const [p, q, r, c] of [[-15, -53, 16, '#9cc47f'], [15, -55, 16, '#94bd77'], [0, -72, 20, '#a9cd8d'], [-6, -80, 9, '#b9d9a0']]) pen.dot(g, p, q, r, c);
    g.restore();
  };

  /* ══ 1. 기둥에 매단 줄 공 ══ 옆에서 조금 내려다본 모습. 원은 납작한 타원으로 보인다 */
  const con = s => M.conical(s.l, s.th), E = .27;
  const yard = m => {
    /* 줄이 짧은 단계에서는 기둥의 윗부분을 가까이 본다 */
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, all = ui.k && !ui.near, k = all ? (H - (small ? 18 : 40)) / 2.55 : min(H / 1.62, W / 2 / (ui.same ? 1.72 : 1.3)), cx = A.x0 + W * (all || small ? .47 : .48);
    return {k, cx, yt: A.y0 + (small ? 6 : 14), yg: all ? h - (small ? 16 : 34) : h + 60, hz: all ? h - (small ? 36 : 80) : h - (small ? 26 : 62), all, u: k * (all ? .42 : .34), aw: small ? 4 : 6, R: k * (all ? .115 : .085)};
  };
  const spotAt = (G, l, th, p) => { const r = l * sin(th * RAD), h = l * cos(th * RAD); return [G.cx + G.k * r * cos(p), G.yt + G.k * (h + r * sin(p) * E)]; };
  const ballon = (g, x, y, R, p, c = '#f2c230') => {
    pen.ball(g, x, y, R, c);
    g.save();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    g.strokeStyle = 'rgba(120,80,0,.38)';
    g.lineWidth = max(1, R * .1);
    for (const q of [-.5, .5]) { g.beginPath(); g.ellipse(x + q * R * 1.5 * cos(p), y, R * .75, R * 1.05, .3, 0, 7); g.stroke(); }
    g.restore();
  };
  const playground = (g, w, h, m, G) => {
    const {small} = m, y = G.hz;
    pen.fade(g, 0, 0, w, y, '#c5e0f7', '#eff8fe');
    g.fillStyle = '#d3e8f4';
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .2, y - h * .14, w * .4, y - h * .02, w * .55, y - h * .06); g.bezierCurveTo(w * .7, y - h * .11, w * .86, y - h * .15, w, y - h * .05); g.lineTo(w, y); g.fill();
    for (const [a, H, o] of [[.06, .2, .5], [.93, .32, 1], [.86, .22, .8], [.62, .17, .6]]) if (small || w * a > m.A.x0 - 60) tree(g, w * a, y + 3, h * H, o);
    pen.fade(g, 0, y, w, h - y, '#f6e6c4', '#eed7a8');
    pen.box(g, 0, y, w, small ? 2 : 3, 0, '#e2c892');
    /* 바닥에 그린 흰 금 */
    if (G.all) ring(g, G.cx, G.yg, G.k * 1.25, G.k * 1.25 * E * .62, 'rgba(255,255,255,.9)', small ? 3 : 5);
  };
  const pole = (g, G, m) => {
    const {small} = m, w = small ? 6 : 11;
    oval(g, G.cx, G.yg + 2, w * 2.6, w * .8, 'rgba(120,90,40,.28)');
    const s = g.createLinearGradient(G.cx - w / 2, 0, G.cx + w / 2, 0);
    s.addColorStop(0, '#7d8c99'); s.addColorStop(.35, '#dfe6eb'); s.addColorStop(1, '#8896a2');
    pen.box(g, G.cx - w / 2, G.yt - 2, w, G.yg - G.yt + 4, w / 2, s);
    pen.dot(g, G.cx, G.yt, w * .72, '#c2453a');
  };
  const hang = (g, G, q, p, R, c, rope = '#6b5a45') => { pen.line(g, [[G.cx, G.yt], q], 'rgba(255,255,255,.7)', 4.5); pen.line(g, [[G.cx, G.yt], q], rope, 2.4); ballon(g, ...q, R, p, c); };
  const twin = (h, l) => Math.acos(clamp(h / l, .05, .999)) / RAD;

  const rope = {
    k: '줄 공', nick: '기둥에 매단 줄 공',
    s: {l: 1, th: 60}, b: {l: 1, th: 30}, act: 'th', cols: '1.1fr 1fr 1fr',
    n: {
      l: {i: 1, at: [0, 0], n: '줄의 길이', u: 'm', min: .6, max: 2, step: .1, d: 1, c: LEN},
      th: {i: 1, at: [0, 1], n: '줄이 벌어진 각', u: '도', min: 10, max: 75, step: 1, x0: 0, c: ANG, tag: () => ''},
      h: {at: [1, 0], n: '공까지의 높이', u: 'm', d: 2, c: HOLD, f: s => con(s).h, e: s => `${tint(LEN, num(s.l, 1) + ' m')} × cos ${tint(ANG, num(s.th) + '°')}`},
      P: {at: [2, 0], n: '한 바퀴 도는 시간', u: '초', d: 2, c: TIME, f: s => con(s).period, e: s => `2π√(${tint(HOLD, num(con(s).h, 2))} ÷ 10)`},
      T: {at: [1, 1], n: '줄이 당기는 힘', u: 'mg', d: 2, c: PULL, f: s => con(s).tension, hi: () => 4.2, e: s => `세로 몫이 무게와 같게: 1 ÷ cos ${tint(ANG, num(s.th) + '°')}`},
      F: {at: [2, 1], n: '안쪽을 향한 합력', u: 'mg', d: 2, c: NET, f: s => con(s).fc, hi: () => 4.2, e: s => `${tint(PULL, num(con(s).tension, 2) + ' mg')} × sin ${tint(ANG, num(s.th) + '°')}`},
    },
    l: [['l', 'h'], ['th', 'h'], ['h', 'P', '낮게 돌수록 느려요'], ['th', 'T'], ['T', 'F', '가로 몫만 남아요']],
    claim(m) {
      const {s, b} = m, l = one(s.l / b.l), t = s.th === b.th, k = con(s).period / con(b).period;
      if (l && t) return '줄의 길이나 각을<br>바꿔 보세요';
      if (one(con(s).h / con(b).h)) return '높이가 같으면<br>도는 시간도 같아요';
      if (t) return `줄이 ${times(s.l / b.l)}면<br>도는 시간은 ${be(times(k))}`;
      if (l) return s.th > b.th ? `많이 벌어질수록 세게 당기고<br>빨리 돌아요` : '덜 벌어지면 약하게 당기고<br>천천히 돌아요';
      return `높이가 ${times(con(s).h / con(b).h)}라서<br>도는 시간은 ${be(times(k))}`;
    },
    enter(m) { m.mem = {p: m.mem.p ?? .6, u: 0}; if (still && m.ui.stop) m.mem.p = 0; },
    tick(m, e) {
      const {mem, ui, s} = m;
      if (m.hold || ui.stop) { const d = atan2(sin(mem.p), cos(mem.p)); mem.p = abs(d) < .004 ? 0 : d - d * min(1, e * 5); } else mem.p = (mem.p + TAU / con(s).period * e * .7) % TAU;
      mem.u += e;
    },
    steps: [
      {
        k: '예상', h: '줄에 매달려 빙빙 도는 공에<br>작용하는 힘은 몇 가지일까요?', p: '기둥 꼭대기에 줄로 매단 공이에요. 공기의 저항은 생각하지 않아요. 먼저 골라 보세요.',
        s: {l: 1, th: 60}, show: [], ui: {}, ask: ['한 가지', '두 가지', '세 가지'], ok: 1,
        a: {
          h: '줄이 당기는 힘과 중력,<br>두 가지뿐이에요', show: [], ui: {T: 1, W: 1, name: 1},
          p: ['공을 당기는 것이 줄만은 아니에요. 도는 동안에도 지구가 아래로 당겨요.', '맞아요. 공을 당기는 것은 줄과 지구뿐이에요. 그런데도 공은 원을 그려요.', '구심력을 하나 더 센 것이지요. 하지만 공을 실제로 당기는 것은 줄과 지구뿐이에요. 구심력은 따로 있는 힘이 아니에요.'],
        },
        go: '그럼 구심력은요?',
      },
      {
        k: '두 힘', h: '두 힘을 더하면<br>언제나 안쪽을 가리켜요', p: '줄이 당기는 힘의 세로 몫은 중력과 비겨요. 남은 가로 몫이 공을 안쪽으로 당겨요. 두 힘을 더한 이 힘이 <b>구심력</b>이에요. 화살표를 하나 더 그리면 두 번 세는 거예요.',
        s: {l: 1, th: 60}, show: ['T', 'F'], lit: ['T', 'F'], ui: {T: 1, W: 1, F: 1, split: 1, stop: 1},
      },
      {
        k: '벌리기', h: '공을 끌어 올려<br>줄을 75도까지 벌려 보세요', p: '많이 벌어질수록 줄이 거의 가로로 누워요. 그래도 세로 몫은 공의 무게만큼 되어야 해요.',
        s: {l: 1, th: 40}, b: {l: 1, th: 30}, show: ['T', 'F'], lit: ['th', 'T', 'F'], ui: {T: 1, W: 1, F: 1, stop: 1, k: 1, near: 1}, need: m => !m.tw && m.s.th >= 74 && !m.hold,
        a: {
          h: '많이 벌어질수록<br>안쪽으로 더 세게 당겨요', p: '75도에서는 줄이 무게의 3.9배로 당겨요. 안쪽을 향한 합력은 무게의 3.7배라서 공이 아주 빠르게 돌아요.', show: ['T', 'F'], ui: {T: 1, W: 1, F: 1, k: 1, near: 1},
        },
      },
      {
        k: '높이', h: '같은 높이에서 도는 공은<br>모두 나란히 돌아요', p: '줄의 길이도 벌어진 각도 다른데 한 바퀴 도는 시간이 같아요. 이 시간은 매단 점에서 공까지의 높이만으로 정해져요. <b>T = 2π√(h/g)</b>',
        s: {l: 1, th: 60}, lit: ['h', 'P'], ui: {same: 1, h: 1},
      },
      {
        k: '합치기', h: m => `높이가 ${num(con(m.s).h, 1)} m라서<br>${trim(con(m.s).period)}초에 한 바퀴 돌아요`,
        p: '1 m 줄이 60도로 벌어졌을 때예요. 높이는 1 × cos 60° = 0.5 m, 줄이 당기는 힘은 mg ÷ cos 60° = 2mg예요. 안쪽을 향한 합력은 약 1.73mg예요.',
        s: {l: 1, th: 60}, ui: {T: 1, W: 1, F: 1, h: 1, name: 1},
      },
      {
        k: '여러 힘', h: '안쪽으로 당기기만 하면<br>어떤 힘이든 구심력이 돼요', p: '추의 무게로 당겨지는 줄, 길이 타이어를 미는 마찰력, 지구가 당기는 중력, 원자핵이 당기는 전기력. 모두 가는 방향과 수직이라 속력은 바꾸지 않고 방향만 바꿔요.',
        s: {l: 1, th: 60}, lit: ['F'], ui: {four: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => rope.claim(m), p: '회색은 처음 모습이에요. 공을 끌면 줄이 벌어져요. 힘은 무게(mg)의 몇 배인지로 적었어요.',
        s: {l: 1.5, th: 60}, ui: {T: 1, W: 1, F: 1, h: 1, k: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '회색 공과 나란히 돌도록<br>공을 끌어 맞춰 보세요', p: '회색 공은 1.4 m 줄에 45도로 벌어져 높이 1 m에서 돌아요. 지금 공의 줄은 2 m예요. (cos 60° = 0.5)',
            s: {l: 2, th: 30}, b: {l: 1.41421356, th: 45}, show: [], fix: ['l'], ui: {k: 1, ghost: 1, wait: 1}, btn: '돌려 보기', throw: () => 3,
            ok: m => abs(con(m.s).h - 1) < .035, yes: '맞았어요. 60도예요', yp: '2 × cos 60° = 1 m예요. 높이가 같으면 줄의 길이가 달라도 한 바퀴 도는 시간이 같아요.',
            no: m => `지금 공은 ${con(m.s).h > 1 ? '더 낮은 곳에서 돌아 회색 공보다 뒤처졌어요' : '더 높은 곳에서 돌아 회색 공을 앞질렀어요'}. 매단 점에서 공까지의 높이를 견주어 보세요.`,
          },
          {
            h: '같은 줄이 더 벌어져 돌면<br>도는 시간은 어떻게 될까요?', p: '줄은 똑같이 1 m예요. 회색은 30도, 노란 공은 75도로 벌어져 있어요.',
            s: {l: 1, th: 75}, b: {l: 1, th: 30}, show: [], fix: 1, ui: {ghost: 1, stop: 1, freeze: 1}, after: {stop: 0, freeze: 0, h: 1},
            ask: ['길어진다', '같다', '짧아진다'], ok: 2, yes: '맞았어요. 짧아져요', yp: '벌어질수록 높이 l cos θ가 줄어요. 30도면 1.85초, 60도면 1.4초, 75도면 1.0초예요.',
            why: ['더 큰 원을 돌지만 훨씬 세게 당겨져 빨라져요. 도는 시간을 정하는 높이를 견주어 보세요.', '줄의 길이가 아니라 매단 점에서 공까지의 높이가 정해요. 두 공의 높이가 같은지 보세요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k || m.ui.wait === 0) return []; const G = yard(m), q = spotAt(G, m.s.l, m.s.th, 0); return [{id: 'th', x: q[0], y: q[1], r: 48}]; },
    grab(m) { m.mem.p = 0; },
    pull(m, id, x, y) { const G = yard(m); m.set({th: clamp(round(atan2(max(1, x - G.cx), max(1, y - G.yt)) / RAD), 10, 75)}, 'th'); },
    draw(g, w, h, m) {
      const {s, b, ui, small, mem} = m, G = yard(m), {k, cx, yt, u, aw, R} = G, fs = m.fs, q0 = con(s), kn = ui.k && ui.wait !== 0;
      if (ui.four) return four(g, w, h, m);
      playground(g, w, h, m, G);
      const p = kn ? 0 : mem.p, r = s.l * sin(s.th * RAD), at = spotAt(G, s.l, s.th, p), yh = yt + k * q0.h;
      const balls = [{l: s.l, th: s.th, p, me: 1}];
      if (ui.same) balls.unshift({l: .62, th: twin(q0.h, .62), p, c: '#ef8d5b'}, {l: 1.6, th: twin(q0.h, 1.6), p, c: '#6fa8dc'});
      if (ui.ghost && (s.l !== b.l || s.th !== b.th)) balls.unshift({l: b.l, th: b.th, p: kn || ui.freeze ? PI : (ui.wait === 0 ? 0 : PI) + mem.u * TAU / con(b).period * .7, c: '#a7b2bb', g: 1});
      if (ui.wait === 0) balls[balls.length - 1].p = mem.u * TAU / q0.period * .7;
      for (const o of balls) { const rr = o.l * sin(o.th * RAD) * k; ring(g, cx, yt + k * o.l * cos(o.th * RAD), rr, rr * E, o.g ? 'rgba(90,105,120,.55)' : o.me ? 'rgba(160,58,148,.45)' : 'rgba(255,255,255,.75)', small ? 2 : 3, o.g ? [6, 5] : null); }
      /* 바닥의 그림자 */
      if (G.all) for (const o of balls) { const rr = o.l * sin(o.th * RAD) * k; oval(g, cx + rr * cos(o.p), G.yg + rr * sin(o.p) * E * .62, R * .9, R * .3, 'rgba(110,80,30,.2)'); }
      const put = o => hang(g, G, spotAt(G, o.l, o.th, o.p), o.p, R, o.c);
      balls.filter(o => sin(o.p) < -.001).forEach(put);
      pole(g, G, m);
      balls.filter(o => sin(o.p) >= -.001).forEach(put);
      if (ui.h) {
        const sd = cos(p) < -.02 ? 1 : -1, x = cx + sd * (small ? 13 : 22);
        pen.line(g, [[x, yh], [at[0], yh]], 'rgba(35,96,196,.5)', 1.8, [5, 5]);
        pen.span(g, x, yt, x, yh, HOLD, 3, small ? 5 : 7);
        pen.chip(g, `높이 ${trim(q0.h, 2)} m`, x + sd * (small ? 7 : 12), (yt + yh) / 2, fs, {al: sd > 0 ? 'left' : 'right', c: HOLD, W: w});
      }
      /* 힘: 안쪽(기둥 쪽)과 위쪽 성분을 화면에 옮긴다 */
      const T = q0.tension * u, F = q0.fc * u, ix = -cos(p), iy = -sin(p) * E, [x, y] = at;
      if (ui.split) {
        pen.line(g, [[x, y], [x, y - u]], 'rgba(31,127,76,.75)', 2.4, [5, 4]);
        pen.line(g, [[x, y - u], [x + ix * F, y - u + iy * F]], 'rgba(31,127,76,.75)', 2.4, [5, 4]);
        pen.chip(g, '세로 몫은 비겨요', x + (small ? 8 : 14), y - u * .62, fs, {al: 'left', c: PULL, W: w});
      }
      if (ui.W) force(g, x, y, 0, u, WT, aw);
      if (ui.T) force(g, x, y, ix * F, -u + iy * F, PULL, aw);
      if (ui.F) force(g, x, y, ix * F, iy * F, NET, aw);
      if (ui.T || ui.F) ballon(g, x, y, R, p);
      if (ui.W) pen.chip(g, '중력', x + (small ? 6 : 10), y + u - (small ? 2 : 4), fs, {al: 'left', c: WTT, W: w});
      if (ui.T && !ui.split) pen.chip(g, '줄이 당기는 힘', x + ix * F * .5 + (small ? 10 : 18) + (cos(p) < 0 ? (small ? -96 : -140) : 0), y - u * .62 + iy * F * .5, fs, {al: 'left', c: PULL, W: w});
      if (ui.F) pen.chip(g, ui.split || ui.k ? `안쪽 ${trim(q0.fc, 2)} mg` : '합한 힘', x + ix * F * .55, y + iy * F * .55 + (small ? 17 : 26), fs, {c: NET, W: w});
      if (kn) pen.knob(g, x, y, ANG, -s.th * RAD, m.hot === 'th' || m.hold === 'th', small ? 11 : 13);
      if (ui.k && !ui.T) pen.chip(g, `${num(s.th)}도`, x + R + 10, y + 2, fs, {al: 'left', c: ANG, W: w});
    },
  };
  /* 네 가지 구심력을 한눈에: 퍽과 추, 커브 길의 차, 인공위성, 원자 속 전자 */
  const four = (g, w, h, m) => {
    const {A, small, mem} = m, x0 = A.x0 + (small ? 6 : 10), W = (w - x0 - (small ? 6 : 24) - (small ? 6 : 14)) / 2, y0 = A.y0 + (small ? 0 : 4), H = (h - y0 - (small ? 6 : 18) - (small ? 6 : 14)) / 2, u = mem.u, fs = m.fs, aw = small ? 3.5 : 5;
    pen.fade(g, 0, 0, w, h, '#dcebf8', '#f4f9fd');
    const cell = (i, bg, t, c, f) => {
      const x = x0 + (i % 2) * (W + (small ? 6 : 14)), y = y0 + (i > 1) * (H + (small ? 6 : 14));
      g.save();
      g.beginPath(); g.roundRect(x, y, W, H, small ? 10 : 16); g.clip();
      pen.fade(g, x, y, W, H, ...bg);
      f(x + W * (small ? .58 : .55), y + H * .52, min(W * .33, H * .36));
      g.restore();
      pen.chip(g, t, x + (small ? 6 : 12), y + (small ? 15 : 24), fs, {al: 'left', c});
    };
    const toward = (x, y, X, Y, L, c) => { const a = atan2(Y - y, X - x); force(g, x, y, cos(a) * L, sin(a) * L, c, aw); };
    /* 탁자 위의 퍽: 구멍으로 늘어뜨린 추가 줄을 당긴다 */
    cell(0, ['#f8efe0', '#f3e4c9'], small ? '장력' : '퍽: 장력', PULL, (x, y, r) => {
      const e = .36, p = u * 1.9, Y = y - r * .1, q = [x + cos(p) * r, Y + sin(p) * r * e], hang = Y + r * 1.02;
      pen.box(g, x - r * 1.35, Y, r * .1, r * 1.6, 2, '#a27a4c'); pen.box(g, x + r * 1.25, Y, r * .1, r * 1.6, 2, '#a27a4c');
      pen.line(g, [[x, Y], [x, hang]], '#6b5a45', 2);
      oval(g, x, Y + r * .09, r * 1.45, r * 1.45 * e, '#b98a55');
      pen.box(g, x - r * .15, hang, r * .3, r * .34, 3, '#5d6b77');
      pen.box(g, x - r * .06, hang - r * .08, r * .12, r * .1, 1, '#46535f');
      oval(g, x, Y, r * 1.45, r * 1.45 * e, '#e3bd88');
      ring(g, x, Y, r, r * e, 'rgba(255,255,255,.8)', 2);
      oval(g, x, Y, r * .07, r * .04, '#5a4024');
      pen.line(g, [[x, Y], q], '#6b5a45', 2);
      toward(...q, x, Y, r * .62 * hypot(cos(p), sin(p) * e), PULL);
      oval(g, q[0], q[1] + r * .06, r * .17, r * .1, '#8f2d24'); oval(g, q[0], q[1], r * .17, r * .1, '#d6574a');
    });
    /* 위에서 본 커브 길 */
    cell(1, ['#dfeccd', '#d3e4bd'], small ? '마찰력' : '자동차: 마찰력', RUB, (x, y, r) => {
      ring(g, x, y, r, r, '#fff', r * .56); ring(g, x, y, r, r, '#8c98a2', r * .5); ring(g, x, y, r, r, '#fff', 1.6, [8, 8]);
      const p = u * 1.2, q = [x + cos(p) * r, y - sin(p) * r];
      toward(...q, x, y, r * .66, RUB);
      g.save(); g.translate(...q); g.rotate(-p); topCar(g, r * .19); g.restore();
    });
    cell(2, ['#23355a', '#34507e'], small ? '중력' : '인공위성: 중력', WTT, (x, y, r) => {
      for (let i = 0; i < 26; i++) pen.dot(g, x + ((i * 97) % 200 - 110) / 100 * r * 2.6, y + ((i * 61) % 100 - 50) / 100 * r * 2.7, i % 4 ? .9 : 1.5, 'rgba(255,255,255,.7)');
      ring(g, x, y, r, r, 'rgba(255,255,255,.4)', 1.6, [5, 5]);
      pen.ball(g, x, y, r * .5, '#4b8fd0');
      g.save(); g.beginPath(); g.arc(x, y, r * .5, 0, 7); g.clip();
      for (const [a, c, d, f] of [[-.2, -.18, .2, .13], [.12, .12, .17, .2], [.3, -.26, .12, .08]]) oval(g, x + a * r, y + c * r, d * r, f * r, '#7fbf7a', .4);
      g.restore();
      const p = u * .9, q = [x + cos(p) * r, y - sin(p) * r];
      toward(...q, x, y, r * .44, WT);
      g.save(); g.translate(...q); g.rotate(-p);
      pen.box(g, -r * .05, -r * .3, r * .1, r * .6, 1, '#7fa8d6'); pen.box(g, -r * .09, -r * .09, r * .18, r * .18, 2, '#e9eef2');
      g.restore();
    });
    cell(3, ['#f6eaf4', '#efdfee'], small ? '전기력' : '전자: 전기력', HOLD, (x, y, r) => {
      ring(g, x, y, r, r, 'rgba(120,80,140,.4)', 1.6, [5, 5]);
      const p = -u * 2.6, q = [x + cos(p) * r, y - sin(p) * r];
      toward(...q, x, y, r * .5, HOLD);
      pen.ball(g, x, y, r * .2, '#d6574a'); pen.text(g, '+', x, y + 1, max(13, r * .28), {halo: 0, c: '#fff', w: 700});
      pen.ball(g, ...q, r * .13, '#4a78c8'); pen.text(g, '−', q[0], q[1] + .5, max(13, r * .2), {halo: 0, c: '#fff', w: 700});
    });
  };
  /* 위에서 본 차. 위쪽이 앞 */
  const topCar = (g, z) => {
    for (const a of [-1, 1]) for (const c of [-1, 1]) pen.box(g, a * z * .62 - z * .13, c * z * .8 - z * .24, z * .26, z * .48, 2, '#2d3740');
    pen.box(g, -z * .62, -z * 1.3, z * 1.24, z * 2.6, z * .4, '#f0c145');
    pen.box(g, -z * .5, -z * .62, z, z * .5, z * .16, '#46596a'); pen.box(g, -z * .46, z * .62, z * .92, z * .34, z * .12, '#46596a');
  };

  /* ══ 2. 커브 길 ══ 왼쪽으로 굽은 길을 뒤에서 본다. 반지름 40 m. 기울이면 바깥쪽(오른쪽)이 높다 */
  const RAD0 = 40, HW = 4.6, MU = [0, .3, .6], CAM = 2.5, BACK = 6.6;
  const rd = s => { const q = M.road(s.m || 1, s.v, RAD0, s.th), lim = MU[s.mu] * q.N, tol = .15 * (s.m || 1); return {...q, lim, ok: abs(q.f) <= max(lim, tol) + 1e-9, dir: q.f > 0 ? 1 : -1}; };
  const need = s => rd(s).fc, give = s => 10 * (s.m || 1) * M.tanD(s.th), rub = s => rd(s).f;
  const road = {
    k: '커브 길', nick: '커브 길을 도는 자동차', say: 'r',
    s: {v: 12, th: 0, mu: 2, m: 1}, b: {v: 12, th: 0, mu: 2, m: 1}, act: 'v', cols: '1fr .95fr 1.05fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '자동차의 속력', u: 'm/s', min: 4, max: 30, step: 1, x0: 0, c: TIME},
      th: {i: 1, at: [0, 1], n: '길의 기울기', u: '도', min: 0, max: 45, step: 1, c: ANG, tag: () => ''},
      need: {at: [1, 0], n: '필요한 구심력', u: 'kN', d: 1, c: NET, f: need, e: s => `${s.m} t × (${tint(TIME, num(s.v))})² ÷ 40 m`},
      give: {at: [1, 1], n: '기울기가 맡는 힘', u: 'kN', d: 1, c: HOLD, f: give, tag: () => '', e: s => `무게 ${10 * s.m} kN × tan ${tint(ANG, num(s.th) + '°')}`},
      f: {at: [2, 0], n: '마찰력이 맡을 몫', un: s => (abs(rub(s)) < .05 ? 'kN' : rub(s) > 0 ? 'kN 안쪽으로' : 'kN 바깥쪽으로'), d: 1, c: RUB, f: rub, fmt: v => num(abs(v), 1), tag: () => '', e: s => (s.th ? `(${tint(NET, num(need(s), 1))} − ${tint(HOLD, num(give(s), 1))}) × cos ${num(s.th)}°` : '평평한 길에서는 전부 마찰력이 맡아요')},
      mu: {i: 1, at: [2, 1], n: '길의 상태', opts: ['얼음', '젖음', '마름'], c: '#5a6874'},
      R: {at: [3, .5], n: '타이어가', c: C.green, col: s => (rd(s).ok ? C.green : C.red), f: s => (rd(s).ok ? 0 : rd(s).dir), fmt: v => (v ? '미끄러져요' : '버텨요'), tag: () => '', e: s => (rd(s).ok ? `마찰력은 ${num(rd(s).lim, 1)} kN까지 (μ = ${trim(MU[s.mu])})` : `${rd(s).dir > 0 ? '바깥쪽' : '안쪽'}으로. 한계는 ${num(rd(s).lim, 1)} kN`), pic(g, w, h, m) {
        /* 필요한 마찰력과 버틸 수 있는 한계 */
        const q = rd(m.s), top = max(6, q.lim, abs(q.f)) * 1.1, y = h * .3, W = w - 12, bh = min(20, h * .22);
        pen.box(g, 6, y, W, bh, 5, '#e7ecef');
        pen.box(g, 6, y, max(1, W * min(1, q.lim / top)), bh, 5, '#bfe0cd');
        pen.box(g, 6, y + bh * .25, max(1, W * min(1, abs(q.f) / top)), bh * .5, 4, q.ok ? RUB : '#8f1f13');
        const x = 6 + W * min(1, q.lim / top);
        pen.line(g, [[x, y - 5], [x, y + bh + 5]], C.green, 3);
        pen.text(g, '한계', clamp(x, 18, w - 18), y + bh + 16, 13, {halo: 0, c: C.green, w: 600});
      }},
    },
    l: [['v', 'need', '제곱으로 커져요'], ['th', 'give'], ['need', 'f'], ['give', 'f'], ['f', 'R'], ['mu', 'R']],
    claim(m) {
      const q = rd(m.s);
      if (!q.ok) return q.dir > 0 ? '안쪽으로 미는 힘이 모자라서<br>바깥으로 미끄러져요' : '기울기에 견주어 느려서<br>안쪽으로 미끄러져요';
      if (abs(q.f) < .16) return '마찰이 없어도 돌아요.<br>딱 맞는 속력이에요';
      return q.f > 0 ? `마찰력이 안쪽으로<br>${num(q.f, 1)} kN을 보태요` : `마찰력이 바깥쪽으로<br>${num(-q.f, 1)} kN 버텨 줘요`;
    },
    enter(m) { m.mem = {d: m.mem.d || 0, u: 0, uv: 0, out: 0}; },
    tick(m, e) {
      const {mem, s, ui} = m, q = rd(s);
      if (ui.wait) { mem.u = mem.uv = mem.out = 0; return; }
      mem.d += s.v / RAD0 * e * .7;
      if (m.hold || (q.ok && !mem.out)) { mem.u *= 1 - min(1, e * 4); mem.uv = 0; return; }
      if (ui.calm) return;
      if (mem.out) { mem.out += e; if (mem.out > 1.3) { mem.u = mem.uv = mem.out = 0; } return; }
      mem.uv += clamp(abs(q.f) - q.lim, 1.2, 6) / s.m * .9 * e;
      mem.u += q.dir * mem.uv * e * 2;
      if (mem.u > HW + 1.1 || mem.u < -HW - 1) mem.out = .01;
    },
    steps: [
      {
        k: '예상', h: '커브를 도는 자동차를<br>안쪽으로 미는 것은 무엇일까요?', p: '평평한 길이 왼쪽으로 굽어 있어요. 핸들을 돌리면 차는 왼쪽으로 휘어 가요. 먼저 골라 보세요.',
        s: {v: 12, th: 0, mu: 2, m: 1}, show: [], ui: {side: 1}, ask: ['엔진의 힘', '길이 타이어를 미는 마찰력', '커브에서 생기는 구심력'], ok: 1,
        a: {
          h: '길이 타이어를<br>안쪽으로 밀어요', show: ['need', 'f'], ui: {f: 1, up: 1, name: 1, side: 1},
          p: ['엔진은 바퀴를 굴릴 뿐이에요. 차를 옆으로 미는 것은 길과 타이어 사이의 마찰력이에요.', '맞아요. 위아래 두 힘은 서로 비기고, 옆으로는 마찰력만 남아요. 이 마찰력이 구심력 노릇을 해요.', '구심력이라는 힘이 따로 생기지는 않아요. 실제로 차를 미는 것은 길과 타이어 사이의 마찰력이에요.'],
        },
      },
      {
        k: '속력', h: '속력이 2배면<br>필요한 힘은 4배예요', p: '같은 커브라도 빠르면 방향을 더 급하게 바꾸어야 해요. 필요한 힘은 mv²/r, 속력의 제곱에 비례해요. 회색 화살표는 7 m/s일 때예요.',
        s: {v: 14, th: 0, mu: 2, m: 1}, b: {v: 7}, show: ['need', 'f'], lit: ['v', 'need'], ui: {net: 1, old: 1, big: 1},
      },
      {
        k: '한계', h: '속력을 천천히 올려 보세요.<br>언제까지 버틸까요?', p: '마른 길(μ = 0.6)의 마찰력은 무게의 0.6배, 6 kN까지예요. 아래 막대로 속력을 올려 보세요.',
        s: {v: 12, th: 0, mu: 2, m: 1}, show: ['need', 'f', 'R'], lit: ['v', 'need', 'f', 'R'], fix: ['th', 'mu'], ui: {f: 1, lim: 1, side: 1, big: 1}, need: m => m.mem.u > 1.6,
        a: {
          h: '필요한 힘이 한계를 넘으면<br>바깥으로 미끄러져요', show: ['need', 'f', 'R'], ui: {f: 1, lim: 1, side: 1, big: 1},
          p: '바깥으로 미는 힘이 생긴 것이 아니에요. 안쪽으로 미는 힘이 모자라서 원을 따라 돌지 못하고 곧게 가려는 거예요.',
        },
      },
      {
        k: '기울기', h: '길을 기울이면<br>길이 받치는 힘도 안쪽을 밀어요', p: '길은 언제나 길에 수직으로 차를 받쳐요. 길이 기울면 이 힘도 기울어서 가로 몫이 생겨요. 그만큼 마찰력이 덜 필요해요.',
        s: {v: 14, th: 20, mu: 2, m: 1}, b: {v: 14}, act: 'th', lit: ['th', 'give', 'f'], ui: {N: 1, W: 1, split: 1, name: 1},
      },
      {
        k: '딱 맞는 속력', h: '언 길이어도<br>딱 맞는 속력이면 돌 수 있어요', p: '45도 길에서 20 m/s면 받치는 힘의 가로 몫이 필요한 힘과 똑같아요. <b>tan θ = v²/(gr)</b>에는 질량이 없어서 무거운 차도 속력이 같아요. 원뿔 안쪽을 도는 구슬도 같은 식이에요.',
        s: {v: 20, th: 45, mu: 0, m: 1}, b: {v: 20}, lit: ['need', 'give', 'f', 'R'], ui: {N: 1, W: 1, net: 1, split: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => road.claim(m), p: '속력, 기울기, 길의 상태를 바꿔 보세요. 딱 맞는 속력보다 빠르면 마찰력이 안쪽으로, 느리면 바깥쪽으로 필요해요.',
        s: {v: 16, th: 15, mu: 1, m: 1}, ui: {N: 1, W: 1, f: 1, lim: 1, side: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '꽁꽁 언 커브 길을<br>미끄러지지 않고 돌아 보세요', p: '반지름 40 m, 기울기 14도(tan 14° = 0.25)이고 마찰은 없어요. 속력을 맞추고 달려 보세요. (g = 10 m/s²)',
            s: {v: 18, th: 14, mu: 0, m: 1}, b: {v: 18, th: 14, mu: 0}, show: [], fix: ['th', 'mu'], ui: {wait: 1, side: 1}, btn: '달려 보기', throw: () => 3.2,
            ok: m => abs(m.s.v - M.bankSpeed(RAD0, m.s.th)) < .6, yes: '맞았어요. 10 m/s예요', yp: 'v² = g r tan θ = 10 × 40 × 0.25 = 100이에요. 길이 받치는 힘의 가로 몫만으로 딱 맞게 돌아요.',
            no: m => (m.s.v > 10 ? '바깥으로 미끄러졌어요. 필요한 힘이 기울기가 맡는 힘보다 커요.' : '안쪽으로 미끄러졌어요. 기울기가 맡는 힘이 남아요.') + ' 무게 × 0.25 = mv²/r인 속력을 찾아 보세요.',
          },
          {
            h: '짐을 실어 질량이 2배가 되면<br>딱 맞는 속력은 어떻게 될까요?', p: '45도로 기운 언 길을 1 t인 차는 20 m/s로 돌아요. 이번에는 2 t이 되었어요.',
            s: {v: 20, th: 45, mu: 0, m: 2}, b: {v: 20, th: 45, mu: 0, m: 1}, show: [], fix: 1, ui: {side: 1, calm: 1}, after: {N: 1, W: 1, net: 1, split: 1},
            ask: ['느려진다', '그대로다', '1.4배 빨라진다', '2배 빨라진다'], ok: 1, yes: '맞았어요. 그대로예요', yp: '필요한 힘도 2배, 길이 받치는 힘도 2배예요. 양쪽에서 질량이 지워져요. tan θ = v²/(gr)',
            why: ['무거우면 필요한 힘이 커지지만, 길이 받치는 힘도 함께 커져요.', '', '필요한 힘이 2배가 되는 것은 맞아요. 길이 받치는 힘은 그대로일까요?', '질량이 식의 어느 쪽에 들어가는지 적어 보세요. 한쪽에만 있을까요?'],
          },
          {
            h: '옳은 것만<br>모두 고른 것은 무엇일까요?', p: 'ㄱ. 줄에 매달려 도는 공에서는 줄이 당기는 힘의 가로 몫이 구심력이에요.<br>ㄴ. 등속 원운동에서 구심력은 물체에 일을 해서 속력을 높여요.<br>ㄷ. 마찰 없는 기울어진 길을 도는 속력은 차의 질량과 상관없어요.',
            s: {v: 20, th: 45, mu: 0, m: 1}, b: {v: 20, th: 45, mu: 0}, show: [], fix: 1, ui: {side: 1}, after: {N: 1, W: 1, net: 1},
            ask: ['ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'], ok: 1, yes: '맞았어요. ㄱ과 ㄷ이에요', yp: '구심력은 언제나 가는 방향과 수직이라 일을 하지 않아요. 그래서 속력도 운동 에너지도 그대로예요.',
            why: ['구심력은 가는 방향과 수직이에요. 그 방향으로는 조금도 움직이지 않아요.', '', '구심력이 일을 한다면 등속으로 돌 수 없어요. 그리고 ㄱ을 다시 살펴보세요.', '셋 가운데 하나는 틀렸어요. 힘과 수직으로 움직이면 한 일은 얼마일까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, b, ui, small, mem, A} = m, W0 = A.tx || w, H = h - A.y0, fs = m.fs, q = rd(s), th = s.th * RAD, ct = cos(th), st = sin(th), aw = small ? 4 : 6.5;
      const f = H * 1.16, cx = W0 * (small ? .56 : .6), yh = A.y0 + H * .27, U = H * (ui.big ? .5 : .27) / max(1, s.m);
      /* 미끄러지는 차를 카메라가 조금 따라간다 */
      const side = mem.u * .6 * ct, lift = mem.u * .6 * st;
      const P = (X, Y, Z) => { const q = max(.5, Z + BACK); return [cx + f * (X - side) / q, yh + f * (CAM + lift - Y) / q]; };
      const on = (a, u) => { const r = RAD0 + u * ct; return P(-RAD0 + r * cos(a), u * st, r * sin(a)); };
      /* 하늘 · 산 · 안쪽 풀밭 */
      pen.fade(g, 0, 0, w, yh + 4, '#c5e0f7', '#eff8fe');
      const yaw = mem.d * f * .55;
      for (const [c, k, H0, z] of [['#d3e8f4', 1, .16, 210], ['#c3ddc0', 1.25, .075, 130]]) {
        g.fillStyle = c; g.beginPath(); g.moveTo(0, yh + 2);
        for (let i = 0; i <= 60; i++) { const X = w * i / 60, a = (X - yaw * k) / (z * (small ? .55 : 1)); g.lineTo(X, yh - H * H0 * (.55 + .3 * sin(a) + .18 * sin(a * 2.7 + 1))); }
        g.lineTo(w, yh + 2); g.fill();
      }
      pen.fade(g, 0, yh, w, h - yh, '#cfe3b4', '#b9d79c');
      /* 멀리서 가까이로: 길 조각, 안쪽 나무, 바깥쪽 기둥 */
      const pit = .05, i0 = floor(mem.d / pit), L = [], ice = s.mu === 0, wet = s.mu === 1;
      const tone = ice ? ['#dbe9f3', '#cfe1ee'] : wet ? ['#7f8d9a', '#788692'] : ['#a7afb6', '#9fa8af'];
      for (let i = -3; i < 27; i++) {
        const a = max(-.135, i * pit - (mem.d - i0 * pit)), z = (i + 1) * pit - (mem.d - i0 * pit);
        if (z <= -.13) continue;
        const odd = (i + i0) % 2 ? 1 : 0;
        L.push([sin(z) * RAD0, () => {
          const quad = (u, v, c) => pen.area(g, [on(a, u), on(a, v), on(z, v), on(z, u)], c);
          quad(-HW - .5, HW + .5, '#e9edf0');
          quad(-HW, HW, tone[odd]);
          quad(-HW - .5, -HW, odd ? '#fff' : '#dd6a5b');
          quad(HW, HW + .5, odd ? '#fff' : '#dd6a5b');
          if (odd) quad(-.09, .09, ice ? '#9fb8ca' : '#fff');
          if (wet && odd) quad(1.4, 2.6, 'rgba(255,255,255,.16)');
        }]);
      }
      const every = (gap, u0, fn) => { const n0 = floor(mem.d / gap); for (let i = -1; i < 1.25 / gap; i++) { const a = i * gap - (mem.d - n0 * gap); if (a > -.1) { const r = RAD0 + u0; if (r * sin(a) + BACK > 1.4) L.push([r * sin(a) - .01, () => fn(-RAD0 + r * cos(a), r * sin(a), i + n0)]); } } };
      every(.31, -13, (X, Z, n) => { const [x, y] = P(X, -HW * st, Z), z = f / (Z + BACK); tree(g, x, y, (3.4 + n * 37 % 10 * .12) * z, 1); });
      every(.1, (HW + 1) * ct, (X, Z) => { const [x, y] = P(X, (HW + 1) * st, Z), z = f / (Z + BACK); if (A.tx && x > A.tx - 16) return; pen.box(g, x - .07 * z, y - .95 * z, .14 * z, .95 * z, .04 * z, '#fff'); pen.box(g, x - .07 * z, y - .8 * z, .14 * z, .22 * z, 0, '#e0701c'); });
      L.sort((a, b) => b[0] - a[0]).forEach(k => k[1]());

      if (A.tx) { const q = g.createLinearGradient(0, 40, 0, 96); q.addColorStop(0, 'rgba(203,228,248,.95)'); q.addColorStop(1, 'rgba(203,228,248,0)'); g.fillStyle = q; g.fillRect(0, 0, w, 96); }

      /* 자동차. 미끄러지면 바퀴 자국이 남는다 */
      const z = f / BACK, u = mem.u, [gx, gy] = P(u * ct, u * st, 0), up = [-st, -ct], inn = [-ct, st];
      if (abs(u) > .15) for (const k of [-.72, .72]) { const T = []; for (let i = 0; i <= 8; i++) T.push(on(-.12 + .12 * i / 8, k + u * (i / 8) ** 1.6)); pen.line(g, T, ice ? 'rgba(90,130,160,.6)' : 'rgba(50,56,62,.6)', small ? 3 : 6); }
      g.save();
      g.translate(gx, gy);
      g.rotate(-th + clamp(u * .012, -.05, .05));
      if (s.m > 1) g.scale(1.04, 1.1);
      car(g, z, s.m > 1);
      g.restore();
      if (abs(u) > .4 && !ice) for (let i = 0; i < 4; i++) oval(g, gx + inn[0] * -(.4 + i * .25) * z * sign(u) * -1, gy - (.05 + i * .06) * z, z * (.16 + i * .05), z * (.1 + i * .03), 'rgba(255,255,255,.5)');

      const x = gx + up[0] * .64 * z, y = gy + up[1] * .64 * z, k = U / 10;
      if (ui.side) { pen.chip(g, '안쪽', small ? 30 : 62, h - (small ? 18 : 30), fs, {c: C.soft, w: 500}); pen.chip(g, '바깥쪽', W0 - (small ? 34 : 40), h - (small ? 18 : 30), fs, {c: C.soft, w: 500, W: w}); }
      if (ui.split) {
        const n = q.N * k, hx = -n * st, hy = -n * ct;
        pen.line(g, [[x + hx, y + hy], [x + hx, y]], 'rgba(35,96,196,.7)', 2.2, [5, 4]);
        pen.line(g, [[x, y + hy], [x + hx, y + hy]], 'rgba(35,96,196,.35)', 2.2, [5, 4]);
      }
      if (ui.old) { const o = M.road(1, b.v, RAD0, 0).fc * k; force(g, x, y - .98 * z, -o, 0, '#76838f', aw); pen.chip(g, `${num(b.v)} m/s`, x + (small ? 6 : 10), y - .98 * z, fs, {al: 'left', c: C.soft, W: w}); }
      if (ui.W || ui.up) { force(g, x, y, 0, 10 * s.m * k, WT, ui.up ? aw * .7 : aw); if (ui.name || ui.W) pen.chip(g, '중력', x + (small ? 8 : 12), y + 10 * s.m * k - 2, fs, {al: 'left', c: WTT, W: w}); }
      if (ui.N || ui.up) { force(g, x, y, up[0] * q.N * k, up[1] * q.N * k, HOLD, ui.up ? aw * .7 : aw); if (ui.name || !small) pen.chip(g, '길이 받치는 힘', x + up[0] * q.N * k + (small ? 8 : 14), max(A.y0 + 14, y + up[1] * q.N * k + 4), fs, {al: 'left', c: HOLD, W: w}); }
      if (ui.net) { force(g, x, y, -q.fc * k, 0, NET, aw); pen.chip(g, `${num(q.fc, 1)} kN`, x - q.fc * k - (small ? 6 : 12), y + (small ? 0 : 2), fs, {al: 'right', c: NET, W: w}); }
      if (ui.split && !ui.net) { const hx = -q.N * st * k; force(g, x, y, hx, 0, '#5d8fe0', aw); pen.chip(g, '가로 몫', x + hx - (small ? 6 : 12), y, fs, {al: 'right', c: HOLD, W: w}); }
      if (ui.f) {
        const F = q.ok ? q.f : q.dir * q.lim, T = q.f * k, d = [inn[0] * F * k, inn[1] * F * k];
        if (!q.ok) ghost(g, x, y, inn[0] * T, inn[1] * T, 'rgba(160,58,148,.8)', aw * .6);
        force(g, x, y, ...d, RUB, aw);
        const lab = q.ok ? `마찰력 ${num(abs(F), 1)} kN` : `마찰력은 ${num(abs(F), 1)} kN뿐`, sg = F >= 0 ? -1 : 1;
        if (abs(q.f) > .15) pen.chip(g, lab, x + sg * (small ? 18 : 34), y + (small ? 21 : 36) + (sg < 0 ? d[1] * .5 : d[1] * .5), fs, {al: sg < 0 ? 'right' : 'left', c: RUB, W: w});
        if (!q.ok) pen.chip(g, `${s.th > .5 ? '필요한 마찰력' : '필요한 힘'} ${num(abs(q.f), 1)} kN`, x + inn[0] * T * .8, y + inn[1] * T - (small ? 18 : 28), fs, {c: NET, W: w});
      }
    },
  };
  /* 뒤에서 본 차. 원점은 두 바퀴 사이의 바닥, z 는 1 m */
  const car = (g, z, load) => {
    const B = (x, y, w, h, r, c) => pen.box(g, x * z, y * z, w * z, h * z, r * z, c);
    oval(g, 0, .02 * z, 1.05 * z, .12 * z, 'rgba(30,40,50,.3)');
    for (const a of [-1, 1]) B(a * .74 - .14, -.5, .28, .52, .07, '#2d3740');
    if (load) { B(-.6, -1.72, .5, .42, .05, '#b98a55'); B(-.06, -1.66, .62, .36, .05, '#cfa06a'); B(-.35, -1.96, .5, .3, .05, '#a87a48'); }
    pen.area(g, [[-.7, -.86], [-.55, -1.36], [.55, -1.36], [.7, -.86]].map(q => [q[0] * z, q[1] * z]), '#e2ae2c');
    pen.area(g, [[-.58, -.88], [-.47, -1.26], [.47, -1.26], [.58, -.88]].map(q => [q[0] * z, q[1] * z]), '#46596a');
    pen.area(g, [[-.42, -.92], [-.36, -1.22], [-.1, -1.22], [-.24, -.92]].map(q => [q[0] * z, q[1] * z]), 'rgba(255,255,255,.22)');
    B(-.9, -.92, 1.8, .6, .16, '#f0c145');
    B(-.9, -.46, 1.8, .16, .06, '#c9962a');
    for (const a of [-1, 1]) B(a * .72 - .13, -.8, .26, .15, .04, '#d8412f');
    B(-.27, -.7, .54, .16, .03, '#fff');
    B(-.8, -.32, 1.6, .1, .04, '#5d6b77');
  };

  /* ══ 3. 물통 돌리기 ══ 세로로 도는 원. 각은 바닥에서 잰다 */
  const vt = s => M.topSpeedFromBottom(s.v, s.r), Tb = s => M.bottomTension(1, s.v, s.r) / 10, Tt = s => M.topTension(1, vt(s), s.r) / 10, sag = s => M.slackAngle(s.v, s.r), short = s => s.v * s.v <= 20 * s.r;
  const V5 = 6, loose = s => vt(s) ** 2 < 10 * s.r - 1e-6;
  const pail = {
    k: '물통', nick: '세로로 돌리는 물통',
    s: {v: V5, r: .4}, b: {v: V5, r: .4}, act: 'v', cols: '1.1fr 1fr 1.1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '바닥에서의 속력', u: 'm/s', min: 2, max: 7, step: .1, d: 1, x0: 1, c: TIME},
      r: {i: 1, at: [0, 1], n: '줄의 길이', u: 'm', min: .2, max: .6, step: .1, d: 1, x0: .1, c: LEN},
      top: {at: [1, 0], n: '꼭대기에서의 속력', u: 'm/s', d: 1, c: '#5b7fd0', f: vt, fmt: (v, s) => (short(s) ? '못 올라요' : num(v, 1)), un: s => (short(s) ? '' : 'm/s'), tag: (s, b) => (short(s) || (s.v === b.v && s.r === b.r) ? '' : times(vt(s) / vt(b))), e: s => (short(s) ? '올라가다가 되돌아와요' : `√(${tint(TIME, num(s.v, 1))}² − 40 × ${tint(LEN, num(s.r, 1))})`)},
      T: {at: [2, 0], n: '꼭대기의 장력', u: 'mg', d: 1, c: PULL, f: Tt, lo: () => -1.5, hi: () => 12, fmt: (v, s) => (loose(s) ? '느슨해요' : num(v, 1)), un: s => (loose(s) ? '' : 'mg'), col: s => (loose(s) ? C.red : PULL), tag: () => '', e: s => (short(s) ? '꼭대기까지 가지 못해요' : `필요한 힘 ${num(vt(s) ** 2 / s.r / 10, 1)} mg − 중력 1 mg`)},
      B: {at: [1, 1], n: '바닥의 장력', u: 'mg', d: 1, c: PULL, f: Tb, tag: () => '', e: s => `필요한 힘 ${num(s.v ** 2 / s.r / 10, 1)} mg + 중력 1 mg`},
    },
    l: [['v', 'top', '올라가며 느려져요'], ['r', 'top'], ['top', 'T'], ['v', 'B'], ['r', 'B']],
    claim(m) {
      const {s} = m;
      if (short(s)) return '너무 느려서<br>반 바퀴도 못 올라가요';
      if (loose(s)) return '꼭대기에 닿기 전에<br>줄이 느슨해져요';
      return `꼭대기 ${trim(Tt(s))} mg, 바닥 ${trim(Tb(s))} mg,<br>차이는 언제나 6 mg`;
    },
    enter(m) { m.mem = {p: 0, w: m.s.v / m.s.r, fly: 0, end: 0, v: m.s.v, r: m.s.r, drops: [], air: 0}; },
    tick(m, e) {
      const {mem, s, ui} = m, reset = () => Object.assign(mem, {p: 0, w: s.v / s.r, fly: 0, end: 0, drops: [], air: 0, v: s.v, r: s.r});
      if (mem.v !== s.v || mem.r !== s.r) { reset(); if (m.tw || ui.wait) return; }
      if (ui.stop != null) { const T = ui.stop * PI, d = atan2(sin(T - mem.p), cos(T - mem.p)); mem.p += d * min(1, e * 6); return; }
      if (ui.wait) return;
      if (mem.end) { mem.end += e; if (mem.end > 1) reset(); return; }
      const N = 10, dt = e * .26 / N;
      for (let i = 0; i < N; i++) {
        for (const d of mem.drops) { d[3] -= 10 * dt; d[0] += d[2] * dt; d[1] += d[3] * dt; }
        if (mem.fly) {
          mem.vy -= 10 * dt; mem.x += mem.vx * dt; mem.y += mem.vy * dt; mem.air += dt;
          if (mem.drops.length < 40 && i % 5 === 0) mem.drops.push([mem.x, mem.y - .02, mem.vx * (.8 + (mem.drops.length * 7 % 10) * .04), mem.vy * .9 - (mem.drops.length % 4) * .12]);
          if ((mem.air > .03 && hypot(mem.x, mem.y) > s.r * 1.002) || mem.y < -s.r * 1.4) { mem.end = .01; break; }
          continue;
        }
        const w0 = mem.w, p0 = mem.p;
        mem.w -= 10 / s.r * sin(mem.p) * dt;
        mem.p += mem.w * dt;
        if (floor(p0 / TAU) !== floor(mem.p / TAU) && abs(w0) > 1) mem.w = sign(mem.w) * s.v / s.r;
        if (mem.w ** 2 * s.r + 10 * cos(mem.p) < 0 && cos(mem.p) < 0) Object.assign(mem, {fly: 1, x: s.r * sin(mem.p), y: -s.r * cos(mem.p), vx: s.r * mem.w * cos(mem.p), vy: s.r * mem.w * sin(mem.p)});
      }
    },
    steps: [
      {
        k: '예상', h: '물통이 거꾸로 뒤집혀도<br>물이 쏟아지지 않을까요?', p: '물을 담은 물통을 줄에 매달아 세로로 빠르게 돌려요. 꼭대기에서는 물통이 뒤집혀 있어요.',
        s: {v: V5, r: .4}, show: [], ui: {stop: 1}, ask: ['쏟아진다', '쏟아지지 않는다'], ok: 1,
        a: {
          h: '빠르게 돌리면<br>쏟아지지 않아요', show: ['top'], ui: {trail: 1},
          p: ['쏟아질 것 같지요. 그런데 중력은 물을 떨어뜨리는 대신, 원을 따라 안쪽으로 휘게 하는 데 다 쓰여요.', '맞아요. 중력이 사라진 것은 아니에요. 물을 원을 따라 안쪽으로 휘게 하는 데 다 쓰이고 있어요.'],
        },
        go: '꼭대기를 볼까요?',
      },
      {
        k: '꼭대기', h: '꼭대기에서는<br>중력도 안쪽으로 당겨요', p: '꼭대기에서 안쪽은 아래예요. 도는 데 필요한 힘 5 mg 가운데 1 mg은 중력이, 나머지 4 mg은 줄이 맡아요. <b>T + mg = mv²/r</b>',
        s: {v: V5, r: .4}, show: ['top', 'T'], lit: ['top', 'T'], ui: {stop: 1, force: 1},
      },
      {
        k: '바닥', h: '바닥에서는<br>줄이 중력까지 이겨야 해요', p: '바닥에서 안쪽은 위예요. 중력은 바깥쪽을 향해요. 그래서 줄은 필요한 힘 9 mg에 중력 1 mg까지 더해 10 mg으로 당겨요. <b>T − mg = mv²/r</b>',
        s: {v: V5, r: .4}, show: ['top', 'T', 'B'], lit: ['v', 'B'], ui: {stop: 0, force: 1},
      },
      {
        k: '느려지면', h: '바닥에서의 속력을<br>4 m/s까지 줄여 보세요', p: '느리게 돌리면 꼭대기에서 필요한 힘이 작아져요. 막대로 속력을 줄이면서 물통을 지켜보세요.',
        s: {v: 5.5, r: .4}, show: ['top', 'T'], lit: ['v', 'top', 'T'], fix: ['r'], ui: {force: 1, trail: 1}, need: m => !m.tw && loose(m.s) && !!m.mem.end,
        a: {
          h: '너무 느리면 줄이 느슨해지고<br>물통이 원을 벗어나요', show: ['top', 'T'], ui: {force: 1, trail: 1},
          p: '필요한 힘이 중력보다 작아졌어요. 줄은 당길 수만 있고 밀 수는 없어요. 꼭대기에서 <b>v² ≥ gr</b>, 0.4 m 줄이면 2 m/s보다 빨라야 해요.',
        },
      },
      {
        k: '한 바퀴', h: '줄이 당기는 힘은<br>바닥에서 가장 커요', p: '초록 띠의 두께가 장력이에요. 올라갈수록 느려지고 중력의 방향도 달라져요. 그래서 등속 원운동이 아니에요. 바닥과 꼭대기의 차이는 언제나 6 mg이에요.',
        s: {v: V5, r: .4}, ui: {band: 1, force: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: m => pail.claim(m), p: '바닥에서의 속력과 줄의 길이를 바꿔 보세요. 힘은 무게(mg)의 몇 배인지로 적었어요.',
        s: {v: 5, r: .4}, ui: {band: 1, force: 1, trail: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '줄이 느슨해지지 않는<br>가장 느린 속력을 찾아 보세요', p: '줄의 길이는 0.5 m예요. 바닥에서의 속력을 맞추고 돌려 보세요. 꼭대기에서는 v² = gr, 바닥에서는 4gr만큼 v²이 더 커요.',
            s: {v: 6.5, r: .5}, b: {v: 6.5, r: .5}, show: [], fix: ['r'], ui: {wait: 1, trail: 1}, btn: '돌려 보기', throw: () => 3.6,
            ok: m => abs(m.s.v - 5) < .06, yes: '맞았어요. 5 m/s예요', yp: 'v² = 5gr = 5 × 10 × 0.5 = 25예요. 이때 꼭대기에서는 중력만으로 딱 맞게 돌고, 줄의 장력은 0이에요.',
            no: m => (m.s.v > 5 ? '잘 돌았어요. 그런데 더 느려도 돌 수 있어요.' : '꼭대기에 닿기 전에 줄이 느슨해졌어요.') + ' 바닥에서 v² = gr + 4gr인 속력을 구해 보세요.',
          },
          {
            h: '꼭대기에서 4 m/s라면<br>장력은 무게의 몇 배일까요?', p: '줄의 길이는 0.4 m예요. 꼭대기에서 줄도 중력도 모두 아래쪽으로 당겨요. (g = 10 m/s²)',
            s: {v: sqrt(32), r: .4}, b: {v: sqrt(32), r: .4}, show: ['top'], keep: 0, fix: 1, ui: {stop: 1}, after: {force: 1},
            ask: ['1배', '3배', '4배', '5배'], ok: 1, yes: '맞았어요. 3배예요', yp: '필요한 힘은 mv²/r = m × 16 ÷ 0.4 = 4mg이에요. 이 가운데 mg은 중력이 맡으니 줄은 3mg이에요.',
            why: ['중력만 센 값이에요. 줄이 맡을 몫을 따로 구해 보세요.', '', '필요한 힘 전체예요. 이 가운데 1배는 중력이 맡아요.', '바닥에서 쓰는 식 T − mg = mv²/r로 구한 값이에요. 꼭대기에서는 중력도 안쪽을 향해요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, W = w - A.x0, H = h - A.y0, fs = m.fs, aw = small ? 4 : 6;
      const cx = A.x0 + W * (small ? .5 : .5), cy = A.y0 + H * .5, k = (H / 2 - (small ? 24 : 50)) / (ui.stop != null ? .42 : .62), r = s.r * k, z = small ? 15 : 30;
      /* 뒷마당 */
      pen.fade(g, 0, 0, w, h, '#c5e0f7', '#eff8fe');
      const yg = h - (small ? 22 : 54);
      g.fillStyle = '#d3e8f4'; g.beginPath(); g.moveTo(0, yg); g.bezierCurveTo(w * .25, yg - h * .2, w * .45, yg - h * .05, w * .62, yg - h * .1); g.bezierCurveTo(w * .75, yg - h * .15, w * .9, yg - h * .2, w, yg - h * .08); g.lineTo(w, yg); g.fill();
      for (const [a, q] of [[.04, .3], [.97, .36]]) if (small || w * a > A.x0) tree(g, w * a, yg + 3, h * q);
      for (let X = small ? 0 : max(0, A.x0 - 80); X < w; X += small ? 15 : 26) { pen.box(g, X, yg - (small ? 14 : 34), small ? 10 : 18, small ? 18 : 40, 2, '#fbf6ea'); pen.area(g, [[X, yg - (small ? 13 : 33)], [X + (small ? 5 : 9), yg - (small ? 18 : 42)], [X + (small ? 10 : 18), yg - (small ? 13 : 33)]], '#fbf6ea'); }
      pen.fade(g, 0, yg, w, h - yg, '#b9d79c', '#a6c986');

      /* 장력의 띠 */
      const pm = !loose(s) ? PI : short(s) ? Math.acos(clamp(1 - s.v * s.v / (20 * s.r), -1, 1)) : sag(s) || PI, at = (p, q = r) => [cx + q * sin(p), cy + q * cos(p)], U = small ? 4.4 : 9;
      if (ui.band) {
        const up = [], dn = [];
        for (let i = -60; i <= 60; i++) { const p = pm * i / 60, T = max(0, M.tension(1, s.v, s.r, p) / 10); up.push(at(p, r + z * .1 + T * (small ? 2 : 4.4))); dn.push(at(p, r)); }
        pen.area(g, [...up, ...dn.reverse()], 'rgba(31,127,76,.24)');
        pen.line(g, up, 'rgba(31,127,76,.7)', small ? 1.6 : 2.4);
      }
      ring(g, cx, cy, r, r, 'rgba(70,89,106,.4)', small ? 2 : 3, [7, 6]);
      if (ui.trail && loose(s)) {
        /* 줄이 느슨해지는 자리 */
        const p = sag(s);
        if (p) { const q = at(p); pen.dot(g, ...q, small ? 4 : 6, C.red); if (mem.fly || mem.end) pen.chip(g, '줄이 느슨해진 곳', q[0] + (small ? 9 : 14), q[1] - (small ? 6 : 10), fs, {al: 'left', c: C.red, W: w}); }
      }
      /* 팔: 뒤쪽 오른쪽 아래에서 뻗어 나와 줄 끝을 쥔다 */
      const f = small ? .62 : 1.05, ex = cx + 330 * f, ey = cy + 300 * f;
      pen.line(g, [[ex, ey], [cx + 62 * f, cy + 52 * f]], '#c2453a', 62 * f);
      pen.line(g, [[ex, ey], [cx + 62 * f, cy + 52 * f]], '#d6574a', 50 * f);
      pen.line(g, [[cx + 62 * f, cy + 52 * f], [cx + 74 * f, cy + 62 * f]], '#f3f0ea', 58 * f);
      pen.line(g, [[cx + 56 * f, cy + 46 * f], [cx + 14 * f, cy + 11 * f]], '#dca67c', 32 * f);
      pen.line(g, [[cx + 56 * f, cy + 45 * f], [cx + 14 * f, cy + 10 * f]], '#efc7a2', 27 * f);

      const q = mem.fly || mem.end ? [cx + mem.x * k, cy - mem.y * k] : at(mem.p), a = atan2(cy - q[1], cx - q[0]) + PI / 2;
      for (const d of mem.drops) oval(g, cx + d[0] * k, cy - d[1] * k, small ? 2 : 3.6, small ? 2.6 : 5, '#4f9fdc');
      if (mem.fly || mem.end) { const mx = (cx + q[0]) / 2 + 14 * f, my = (cy + q[1]) / 2 + 26 * f; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, ...q); g.strokeStyle = '#6b5a45'; g.lineWidth = small ? 2 : 3; g.stroke(); } else pen.line(g, [[cx, cy], q], '#6b5a45', small ? 2 : 3);
      /* 주먹 */
      pen.box(g, cx - 17 * f, cy - 15 * f, 34 * f, 31 * f, 12 * f, '#dca67c');
      pen.box(g, cx - 16 * f, cy - 15 * f, 32 * f, 28 * f, 11 * f, '#efc7a2');
      for (let i = 0; i < 3; i++) pen.line(g, [[cx - 8 * f + i * 8 * f, cy - 13 * f], [cx - 8 * f + i * 8 * f, cy - 2 * f]], 'rgba(160,105,65,.55)', 1.4);
      bucket(g, q[0], q[1], a, z, mem.fly || mem.end ? .45 : 1);

      if (ui.force && !mem.fly && !mem.end) {
        const p = mem.p, v2 = max(0, M.speedSq(s.v, s.r, p)), T = max(0, ui.stop === 1 ? Tt(s) : v2 / s.r / 10 + cos(p)), n = [cx - q[0], cy - q[1]].map(d => d / r), L = T * U * (ui.stop != null ? 2.3 : 1), G1 = U * (ui.stop != null ? 2.3 : 1), sd = small ? 10 : 17;
        /* 두 화살표를 조금 띄워 나란히 */
        force(g, q[0] - n[1] * sd, q[1] + n[0] * sd, n[0] * L, n[1] * L, PULL, aw);
        force(g, q[0] + n[1] * sd, q[1] - n[0] * sd, 0, G1, WT, aw);
        const e = [q[0] - n[1] * sd + n[0] * L * .5, q[1] + n[0] * sd + n[1] * L * .5], o = small ? 10 : 18;
        if (ui.stop != null) {
          pen.chip(g, `장력 ${trim(T)} mg`, e[0] + (n[1] > 0 ? -o : o), e[1], fs + 1, {al: n[1] > 0 ? 'right' : 'left', c: PULL, W: w});
          pen.chip(g, '중력 1 mg', q[0] + n[1] * sd + (n[1] > 0 ? o : -o), q[1] + G1 * .5 + (n[1] > 0 ? 2 : small ? 8 : 16), fs + 1, {al: n[1] > 0 ? 'left' : 'right', c: WTT, W: w});
        } else pen.chip(g, `장력 ${num(T, 1)} mg`, clamp(q[0] - n[0] * z * 2.6, A.x0 + 60, w - 50), clamp(q[1] - n[1] * z * 1.9, A.y0 + 12, h - 14), fs, {c: PULL, W: w});
      }
      if (ui.band && !small) { pen.chip(g, `${trim(max(0, Tb(s)))} mg`, cx - (small ? 40 : 74), cy + r + z * 1.3, fs, {c: PULL}); if (!loose(s)) pen.chip(g, `${trim(Tt(s))} mg`, cx - 74, cy - r - z * .9, fs, {c: PULL}); }
      if (ui.stop === 1 && !ui.force) pen.chip(g, '꼭대기', cx + z * 2.3, cy - r, fs, {al: 'left', c: C.ink});
    },
  };
  /* 물통. a 는 입구가 향하는 쪽(0 이면 위), full 은 남은 물 */
  const bucket = (g, x, y, a, z, full) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath(); g.ellipse(0, -z * .52, z * .66, z * .62, 0, PI, TAU); g.strokeStyle = '#7d8c99'; g.lineWidth = max(1.6, z * .09); g.stroke();
    const w = (t) => z * (.52 + .14 * t);
    pen.area(g, [[-w(0), z * .62], [-w(1), -z * .5], [w(1), -z * .5], [w(0), z * .62]], '#5b9bd5');
    pen.area(g, [[-w(0), z * .62], [-w(1), -z * .5], [-w(1) * .55, -z * .5], [-w(0) * .5, z * .62]], '#82b6e4');
    oval(g, 0, z * .62, w(0), z * .13, '#4a86bd');
    oval(g, 0, -z * .5, w(1), z * .19, '#3f79ae');
    oval(g, 0, -z * (.5 - (1 - full) * .14), w(1) * .86, z * .13, '#bfe3f8');
    pen.box(g, -w(.5), -z * .06, w(.5) * 2, z * .13, 2, 'rgba(255,255,255,.55)');
    g.restore();
  };

  Flow.add('A1-11', {parts: [rope, road, pail]});
})();
