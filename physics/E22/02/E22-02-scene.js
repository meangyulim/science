/* E22-02 거울과 수차: ① 별빛을 되돌려 모으는 오목 거울. 공의 안쪽 모양과 포물면을 견준다 ② 색마다 초점이 다른 렌즈와, 색을 가리지 않는 거울.
   ②의 초점 근처는 가로로 크게 부풀려 그린다. 계산은 E22-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E22_02;
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math;
  const SHAPE = C.plum, WIDE = '#2d6fb8', EDGE = C.orange, EDGET = C.orangeT, STAR = C.green, MID = '#3f7fd0';
  const COL = {r: '#d63a2c', g: '#2f9a4a', b: '#2f62d8'};
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '252,252,254') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 60, 0, x0 + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 59, h);
    g.fillStyle = s; g.fillRect(x0 - 60, 0, 74, h);
  };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const ray = (g, P, m, c, w, o = {}) => {
    const L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0), end = all * (o.k ?? 1), Q = [P[0]];
    const spot = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? d / L[i] : 0; return [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]; } d -= L[i]; } };
    let d = end;
    for (let i = 0; i < L.length && d > 0; i++) { Q.push(d >= L[i] ? P[i + 1] : [mix(P[i][0], P[i + 1][0], d / L[i]), mix(P[i][1], P[i + 1][1], d / L[i])]); d -= L[i]; }
    pen.line(g, Q, c, w);
    const q = m.small ? 40 : 76;
    if (!still && o.run !== 0) for (let e = m.t * (m.small ? 55 : 110) % q; e < end; e += q) { const p = spot(e); pen.dot(g, p[0], p[1], w * 1.1, c); }
  };
  const sky = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#e6eafb', '#f3effa', '#fbf4ea');
    for (let i = 0; i < 26; i++) { const x = m.A.x0 + ((i * .618) % 1) * (w - m.A.x0), y = ((i * .377) % 1) * h; pen.dot(g, x, y, m.small ? .9 : 1.5, 'rgba(120,130,190,.28)'); }
  };
  const shp = s => clamp(round(s.sh), 0, 1);

  /* ══ 거울 ══ */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 14), x1 = w - (small ? 8 : 30), top = A.y0 + (small ? 1 : 6), yb = h - (small ? 5 : 22), H = yb - top, W = x1 - x0, z = min(H / 54, (W - (small ? 84 : 170)) / 62), xv = x1 - 4 * z;
    return {x0, x1, top, yb, H, W, z, xv, ay: top + H / 2, X: v => xv - v * z};
  };
  /* 거울 토막: 앞면은 모양대로, 뒷면은 판판하게 */
  const dish = (g, m, G, sh, D, o = {}) => {
    const {small} = m, {z, X, ay} = G, n = 40, P = Array.from({length: n + 1}, (_, i) => { const y = D * (i / n - .5); return [X(M.sag(sh, y)), ay - y * z]; }), bx = X(-3.2);
    g.save(); g.shadowColor = 'rgba(40,60,90,.25)'; g.shadowBlur = 8; g.shadowOffsetX = 2;
    pen.area(g, [...P, [bx, ay - D / 2 * z], [bx, ay + D / 2 * z]], o.c || '#b7cadd'); g.restore();
    pen.box(g, bx - 1, ay - D / 2 * z * .8, small ? 4 : 8, D * z * .8, 2, '#5f6f80');
    pen.line(g, P, '#f7fbff', small ? 4 : 7); pen.line(g, P, '#5d7ea2', small ? 1.6 : 2.6);
  };
  const hue = y => { const k = clamp((abs(y) - 5) / 15, 0, 1), a = [63, 127, 208], b = [224, 122, 28]; return `rgb(${a.map((v, i) => round(mix(v, b[i], k))).join()})`; };
  /* 별 하나가 스크린에 비친 모습: 거울의 고리마다 되돌아온 빛을 모은다. u 는 1 cm 의 크기 */
  const star = (g, x, y, u, sh, D, a = 1) => {
    const n = 34, R = M.smear(sh, D) / 2 * u;
    g.save(); g.globalCompositeOperation = 'lighter';
    if (R > 1.4) for (let i = 1; i <= n; i++) { const q = i / n * D / 2, r = abs(M.at(sh, q, M.F)) * u; g.beginPath(); g.arc(x, y, max(r, .8), 0, 7); g.strokeStyle = `rgba(255,236,190,${a * min(.5, .055 * (q / D * 2) * (1 + 6 / (r + 1)))})`; g.lineWidth = max(2, R / n * 2.6); g.stroke(); }
    const s = g.createRadialGradient(x, y, 0, x, y, max(3.2, u * .42)); s.addColorStop(0, `rgba(255,252,240,${a})`); s.addColorStop(.35, `rgba(255,240,205,${a * .7})`); s.addColorStop(1, 'rgba(255,236,190,0)');
    pen.dot(g, x, y, max(3.2, u * .42), s); g.restore();
  };
  const SKY = [[-.34, -.3, 1], [.3, -.16, .9], [.12, .3, 1], [-.2, .2, .55], [.02, -.02, .7], [.44, .38, .5], [.36, -.42, .45], [.2, .36, .8]];
  const photo = (g, m, x, y, q, sh, D, t, o = {}) => {
    const {small} = m;
    card(g, x, y, q, q, small ? 8 : 12);
    g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, small ? 6 : 9); g.clip(); pen.fade(g, x, y, q, q, '#141c38', '#222c54');
    for (const [a, b, c] of o.one ? [[0, 0, 1]] : SKY) star(g, x + q / 2 + a * q, y + q / 2 + b * q, q / (o.one ? 8 : 14), sh, D, c);
    g.restore();
    if (t) pen.chip(g, t, x + q / 2, y + q + (small ? 6 : 13), small ? 13 : 15, {c: o.c || STAR, W: m.w});
  };
  const LIST = [-1, -.8, -.6, -.4, -.2, .2, .4, .6, .8, 1];
  const starlight = (g, m, G, sh, D, o = {}) => {
    const {small} = m, {X, ay, z} = G, w = small ? 1.4 : 2.3;
    for (const k of o.few ? [-.2, -.1, .1, .2] : LIST) {
      const y = k * D / 2 * .985, c = o.c ? o.c(y) : hue(y), end = o.end ?? 36, H = v => ay - M.at(sh, y, v) * z, s = M.sag(sh, y);
      const P = [[X(o.from ?? 62), ay - y * z], [X(s), ay - y * z], [X(end), H(end)]];
      ray(g, o.back ? P.slice().reverse() : P, m, c, w, {k: o.k});
    }
  };
  const mirror = {
    k: '거울', nick: '오목 거울',
    s: {sh: 0, D: 40}, b: {sh: 0, D: 40}, act: 'D', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      sh: {i: 1, at: [0, 0], n: '거울의 모양', opts: ['공 안쪽', '포물면'], c: SHAPE},
      D: {i: 1, at: [0, 1], n: '거울의 폭', u: 'cm', min: 10, max: 50, step: 5, x0: 10, c: WIDE},
      z: {at: [1, .5], n: '가장자리 빛이 모이는 곳', u: 'cm', d: 1, c: EDGE, t: EDGET, f: s => M.cross(shp(s), s.D / 2), fmt: x => trim(x, 1), lo: () => 26, hi: () => 30.6, tag: () => '', e: () => `거울에서. 가운데 빛은 ${tint(MID, '30 cm')}`},
      b: {at: [2, .5], n: '별빛이 번진 폭', u: 'cm', d: 1, c: STAR, f: s => M.smear(shp(s), s.D), fmt: x => (x < .005 ? '0' : trim(x, x < 1 ? 2 : 1)), lo: () => 0, hi: () => 7.2, tag: () => '', e: s => (M.smear(shp(s), s.D) < .005 ? '한 점에 모여요' : '초점에 둔 스크린에서')},
    },
    l: [['sh', 'z', '많이 휠수록 앞에서'], ['D', 'z'], ['z', 'b', '어긋난 만큼 번져요']],
    enter(m, st) { m.mem.y = st.ui && st.ui.y0 || 18; m.mem.best = 0; },
    steps: [
      {
        k: '예상', h: '공의 안쪽 같은 거울은<br>별빛을 한 점에 모을까요?', p: '속이 거울인 커다란 공을 잘라 밥그릇처럼 만들었어요. 아주 먼 별에서 온 빛은 나란히 들어와요.',
        s: {sh: 0, D: 40}, show: [], fix: 1, ui: {inc: 1}, ask: ['모두 한 점에 모인다', '가장자리 빛만 어긋난다', '모이지 않고 흩어진다'],
        a: {h: '가장자리로 들어온 빛이<br>한 점에서 벗어나요', show: [], ui: {inc: 0, all: 1, pic: 1}, p: ['거의 모이지만 가장자리 빛은 조금 앞에서 만나요. 그래서 별이 둥글게 번져 찍혀요.', '맞아요. 가운데 빛은 한 점에 모이는데 가장자리 빛은 조금 앞에서 만나요.', '가운데 가까운 빛은 한 점에 잘 모여요. 가장자리 빛만 조금 앞에서 만나요.']},
        go: '왜 어긋날까요?',
      },
      {
        k: '반사', h: '빛은 들어온 각과<br>같은 각으로 되돌아가요', p: '거울에 수직인 선은 언제나 공의 중심을 지나요. 빛은 이 선을 가운데 두고 똑같은 각으로 꺾여요. 빛이 닿는 자리를 위아래로 끌어 보세요.',
        s: {sh: 0, D: 40}, show: [], fix: 1, ui: {ang: 1, y0: 18, ky: 1},
      },
      {
        k: '초점', h: '가운데 가까운 빛은<br>반지름의 절반에 모여요', p: '반지름이 60 cm인 공이라면 거울에서 30 cm 떨어진 곳이에요. 여기가 <b>초점</b>이에요. 밥숟가락의 안쪽도 작은 오목 거울이에요.',
        s: {sh: 0, D: 40}, show: [], fix: 1, ui: {few: 1, ball: 1},
      },
      {
        k: '가장자리', h: '빛이 닿는 자리를<br>가장자리로 옮겨 보세요', p: '가운데 가까이에서 출발해요. 바깥으로 옮길수록 되돌아온 빛이 축과 만나는 곳이 어떻게 달라지나요?',
        s: {sh: 0, D: 40}, show: [], lit: ['D', 'z'], fix: 1, ui: {one: 1, y0: 4, ky: 1}, need: m => m.mem.best > 17.5,
        a: {h: '바깥으로 갈수록<br>거울에 가까운 곳에서 만나요', show: ['z'], ui: {one: 1, ky: 1}, p: '공은 가장자리로 갈수록 거울 면이 많이 누워 있어서 빛을 너무 많이 꺾어요. 가장자리 빛은 30 cm가 아니라 28.2 cm에서 만나요.'},
      },
      {
        k: '번진 별', h: '1.8 cm 어긋난 빛이<br>별을 둥글게 번지게 해요', p: '초점에 스크린을 두면 가운데 빛은 점이 되는데, 앞에서 만난 가장자리 빛은 다시 벌어져 있어요. 별 하나가 2.9 cm 크기로 번져요.',
        s: {sh: 0, D: 40}, fix: 1, ui: {all: 1, scr: 1, pic: 1},
      },
      {
        k: '포물면', h: '가장자리를 1 mm만 깎으면<br>모두 한 점에 모여요', p: '가장자리로 갈수록 조금 덜 휘게 깎은 모양이 <b>포물면</b>이에요. 던진 공이 그리는 곡선과 같은 모양이지요. 망원경의 거울은 이렇게 만들어요.',
        s: {sh: 1, D: 40}, b: {sh: 0, D: 40}, act: 'sh', fix: 1, ui: {all: 1, scr: 1, pic: 1, near: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (shp(s) ? '포물면은 아무리 넓어도<br>별이 또렷해요' : `폭 ${num(s.D)} cm 공 모양 거울은<br>별이 ${trim(M.smear(0, s.D), M.smear(0, s.D) < 1 ? 2 : 1)} cm로 번져요`), p: '거울의 모양과 폭을 바꿔 보세요. 좁은 거울은 공 모양이어도 거의 번지지 않지만 빛을 조금밖에 못 모아요.',
        s: {sh: 0, D: 40}, b: {sh: 0, D: 40}, ui: {all: 1, scr: 1, pic: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '공 모양 거울로 찍은 별을<br>0.5 cm보다 작게 만드세요', p: '거울의 모양은 바꿀 수 없어요. 폭만 바꿔서 또렷하게 찍어 보세요.',
            s: {sh: 0, D: 40}, b: {sh: 0, D: 40}, show: [], fix: ['sh'], ui: {all: 1, scr: 1, k: 1}, btn: '사진 찍기', after: {pic: 1},
            ok: m => M.smear(0, m.s.D) < .5, yes: '맞았어요. 가장자리를 가린 셈이에요', yp: ({s}) => `가장자리 빛이 없어지니 별이 또렷해요. 대신 모으는 빛은 처음의 ${trim((40 / s.D) ** 2, 1)}분의 1이에요. 카메라의 조리개를 조이면 또렷하지만 어두워지는 것과 같아요.`,
            no: ({s}) => `별이 ${trim(M.smear(0, s.D), 1)} cm로 번졌어요. 어긋나는 것은 어느 쪽 빛이었나요?`,
          },
          {
            h: '허블 우주 망원경의 첫 사진은<br>왜 흐릿했을까요?', p: '1990년에 올라간 허블은 폭 2.4 m 거울을 쓰는데, 가장자리가 머리카락 굵기의 50분의 1쯤 더 깎여 있었어요.',
            s: {sh: 0, D: 40}, b: {sh: 0, D: 40}, show: [], keep: 1, fix: 1, ui: {hub: 1}, after: {hub: 2}, ask: ['거울에 비친 빛이 너무 약해서', '가장자리 빛이 다른 곳에 모여서', '지구의 공기가 흔들려서'], ok: 1,
            yes: '맞았어요. 초점이 어긋났어요', yp: '아주 조금만 덜 휘어도 가장자리 빛이 다른 곳에 모여요. 1993년에 우주인들이 올라가 어긋난 만큼을 바로잡는 장치를 달아 주었고, 그 뒤로 또렷한 사진을 보내왔어요.',
            why: ['빛은 충분했어요. 모이는 자리를 생각해 보세요.', '', '허블은 공기가 거의 없는 우주에 있어요.'],
          },
          {
            h: '빛을 멀리 곧게 보내려면<br>전구를 어디에 둘까요?', p: '손전등과 자동차 전조등에도 포물면 거울이 들어 있어요. 이번에는 빛이 거꾸로 나가요.',
            s: {sh: 1, D: 40}, b: {sh: 1, D: 40}, show: [], keep: 1, fix: 1, ui: {lamp: 1}, after: {lamp: 2}, ask: ['거울에 바짝 붙여서', '거울의 초점에', '되도록 거울에서 멀리'], ok: 1,
            yes: '맞았어요. 초점이에요', yp: '빛은 왔던 길을 그대로 거꾸로 갈 수 있어요. 나란히 들어온 빛이 초점에 모이니, 초점에서 나온 빛은 나란히 나가요. 위성 안테나도 같은 모양이에요.',
            why: ['바짝 붙이면 빛이 넓게 퍼져 나가요.', '', '멀리 두면 거울에 닿는 빛이 적고, 되돌아온 빛은 앞에서 모였다가 퍼져요.'],
          },
        ],
      },
    ],
    knobs(m) {
      const G = geo(m), sh = shp(m.s), L = [];
      if (m.ui.ky) L.push({id: 'y', x: G.X(M.sag(sh, m.mem.y || 18)), y: G.ay - (m.mem.y || 18) * G.z, r: 34});
      if (m.ui.k) L.push({id: 'D', x: G.X(M.sag(sh, m.s.D / 2)) + (m.small ? 3 : 6), y: G.ay - m.s.D / 2 * G.z, r: 32});
      return L;
    },
    pull(m, id, x, y) {
      const G = geo(m), v = (G.ay - y) / G.z;
      if (id === 'y') { m.mem.y = clamp(v, 3, 19.4); m.mem.best = max(m.mem.best || 0, m.mem.y); m.dirty = true; } else m.set({D: clamp(round(v * 2 / 5) * 5, 10, 50)}, 'D');
    },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = geo(m), {X, ay, z, top, yb, x0, x1, W, H} = G, sh = shp(s), D = s.D, px = small ? 13 : 16;
      sky(g, w, h, m);
      if (ui.hub) { hubble(g, m, G, ui.hub === 2); return veil(g, m.A.x0, h); }
      const T = still ? 1 : clamp(m.t / 1.6, 0, 1), q = min(small ? 78 : 164, H * .46), F = M.F;
      pen.line(g, [[X(66), ay], [X(0), ay]], 'rgba(110,125,145,.55)', 1.3, [7, 5]);
      if (ui.ball) {
        /* 공 전체와 중심 */
        g.save(); g.beginPath(); g.rect(m.A.x0 - 60, 0, w, h); g.clip(); g.beginPath(); g.arc(X(60), ay, 60 * z, -.4, .4); g.strokeStyle = 'rgba(160,58,148,.5)'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([8, 6]); g.stroke(); g.setLineDash([]); g.restore();
        const y1 = ay + 15 * z, y2 = ay + 8 * z;
        pen.dot(g, X(60), ay, small ? 4 : 7, SHAPE); pen.chip(g, '공의 중심', X(60) + (small ? 6 : 0), ay - 7 * z, px, {c: SHAPE, W: w});
        pen.span(g, X(60), y1, X(0), y1, SHAPE, small ? 1.8 : 3); pen.chip(g, '60 cm', X(45), y1, px, {c: SHAPE});
        pen.span(g, X(30), y2, X(0), y2, MID, small ? 1.8 : 3); pen.chip(g, '30 cm', X(15), y2, px, {c: MID});
      }
      if (ui.inc) for (const k of LIST) { const y = k * D / 2 * .985; ray(g, [[X(62), ay - y * z], [X(M.sag(sh, y)), ay - y * z]], m, '#c9a23c', small ? 1.4 : 2.3); }
      if (ui.few) starlight(g, m, G, sh, D, {few: 1, k: T});
      if (ui.scr) { pen.box(g, X(F) - (small ? 1.5 : 3), ay - 5.4 * z, small ? 3 : 6, 10.8 * z, 2, 'rgba(120,134,150,.55)'); }
      if (ui.all) starlight(g, m, G, sh, D, {k: T, end: ui.scr ? F : 36});
      if (ui.scr && !small) pen.text(g, '스크린', X(F) - 32, ay + 5.4 * z + 2, 14, {c: C.soft, w: 600});
      if (ui.ang || ui.one) {
        const y = m.mem.y || 18, sg = M.sag(sh, y), P = [X(sg), ay - y * z], zc = M.cross(sh, y), c = hue(y);
        if (ui.one) {
          /* 지나온 자리에서 만난 곳들 */
          for (let v = 4; v <= max(m.mem.best || 0, y) + .01; v += 2) { const u = M.sag(sh, v); pen.line(g, [[X(u), ay - v * z], [X(M.cross(sh, v)), ay]], 'rgba(130,140,155,.3)', small ? 1 : 1.5); pen.dot(g, X(M.cross(sh, v)), ay, small ? 1.8 : 3, hue(v)); }
          pen.dot(g, X(F), ay, small ? 3.4 : 5.5, MID); pen.chip(g, '초점 30 cm', X(F) - (small ? 34 : 60), ay + (small ? 17 : 32), px, {c: MID, W: w});
          if (y > 9) pen.chip(g, `${trim(zc, 1)} cm`, X(zc) + (small ? 26 : 44), ay + (small ? 17 : 32), px, {c: EDGET, W: w});
        }
        if (ui.ang) {
          const a0 = PI, aN = atan2(-(0 - y * z), X(60) - P[0]), r = small ? 32 : 62; /* 들어온 빛은 왼쪽, 수직선은 공의 중심 쪽 */
          pen.line(g, [P, [X(60), ay]], SHAPE, small ? 1.6 : 2.6, [8, 6]); pen.dot(g, X(60), ay, small ? 4 : 7, SHAPE); pen.chip(g, '공의 중심', X(60) + (small ? 8 : 0), ay + (small ? 16 : 28), px, {c: SHAPE, W: w});
          const tn = Math.asin(y / 60), arc = (a, b, col, R) => { g.beginPath(); g.moveTo(P[0], P[1]); g.arc(P[0], P[1], R, a, b, a > b); g.closePath(); g.fillStyle = col; g.fill(); };
          arc(PI, PI - tn, 'rgba(201,162,60,.4)', r); arc(PI - tn, PI - 2 * tn, 'rgba(224,122,28,.4)', r * .92);
          const lab = (a, R) => [P[0] + cos(a) * R, P[1] + sin(a) * R], dg = round(tn * 180 / PI), A1 = lab(PI - tn / 2, r * 1.5), A2 = lab(PI - tn * 1.5, r * 1.4);
          if (y > 7) { pen.text(g, `${dg}°`, A1[0], A1[1] - (small ? 0 : 2), px, {c: '#8a6a12', w: 600}); pen.text(g, `${dg}°`, A2[0], A2[1] + (small ? 2 : 4), px, {c: EDGET, w: 600}); }
        }
        ray(g, [[X(62), P[1]], P, [X(ui.ang ? 40 : 36), ay - M.at(sh, y, ui.ang ? 40 : 36) * z]], m, c, small ? 2.2 : 3.8);
        if (ui.ang && !small) { pen.chip(g, '들어온 빛', X(48), P[1] - 22, px, {c: '#8a6a12', W: w}); }
      }
      if (ui.lamp) {
        const on = ui.lamp === 2;
        if (on) { starlight(g, m, G, 1, D, {end: F, from: 58, back: 1, c: () => '#e2a01c'}); }
        else for (const [u, t] of [[4, '가'], [F, '나'], [54, '다']]) { pen.dot(g, X(u), ay, small ? 11 : 20, 'rgba(255,236,170,.9)'); pen.text(g, '?', X(u), ay + 1, small ? 14 : 22, {halo: 0, c: '#8a6a12', w: 600}); }
        if (on) { const x = X(F), r = small ? 8 : 15; pen.dot(g, x, ay, r * 2.4, 'rgba(255,220,110,.4)'); pen.dot(g, x, ay, r, '#ffe28a'); pen.box(g, x - r * .45, ay + r * .8, r * .9, r * .9, 2, '#76838f'); pen.chip(g, '초점', x, ay + r * 3, px, {c: '#8a6a12'}); }
      }
      dish(g, m, G, sh, D);
      if (ui.near) {
        /* 가장자리를 크게: 공 모양과 포물면 */
        const r = small ? 31 : 62, cx = x0 + (small ? 40 : 86), cy = top + r + (small ? 0 : 8), y = D / 2, k = r / 1.5;
        pen.line(g, [[X(M.sag(1, y)), ay - y * z + 3], [cx + r * .95, cy + r * .1]], 'rgba(90,80,120,.5)', 1.5, [5, 4]);
        g.save(); g.shadowColor = 'rgba(40,40,80,.25)'; g.shadowBlur = 8; pen.dot(g, cx, cy, r, '#fff'); g.restore();
        g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
        const L = f => Array.from({length: 13}, (_, i) => { const v = i / 12 * 3.2 - 1.6; return [cx + r * .28 - f * k * .55 - v * -.0 + v * -r * .2, cy - v * r * .62]; });
        pen.area(g, [...L(0), [cx + r * 2, cy - r], [cx + r * 2, cy + r]], '#b7cadd'); pen.line(g, L(0), '#5d7ea2', small ? 2.4 : 4); pen.line(g, L(1.1).map((p, i) => [mix(L(0)[i][0], p[0], (i / 12) ** 1.6), p[1]]), SHAPE, small ? 1.6 : 2.6, [6, 4]);
        g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = '#8b97a2'; g.lineWidth = small ? 1.6 : 2.6; g.stroke();
        pen.chip(g, small ? '1 mm 차이' : '가장자리에서 1 mm 차이', cx, cy + r + (small ? 6 : 12), small ? 13 : 15, {c: SHAPE, W: w});
      }
      if (ui.pic) photo(g, m, x0 + (small ? 2 : 4), yb - q - (small ? 14 : 26), q, sh, D, small ? '사진' : '스크린에 찍힌 별들');
      if (ui.all && !ui.scr && !small) { const a = X(M.cross(sh, D / 2)), b = ay + D / 2 * z + 18; pen.line(g, [[a, ay + 4], [a, b]], EDGET, 1.8, [5, 4]); pen.dot(g, a, ay, 5.5, EDGET); pen.chip(g, '가장자리 빛이 만나는 곳', a, b, 15, {c: EDGET, W: w}); }
      if ((ui.inc || ui.all) && !small) pen.text(g, '먼 별에서 온 빛', X(56), ay - D / 2 * z - 16, 15, {c: C.soft, w: 600});
      veil(g, m.A.x0, h);
      for (const k of mirror.knobs(m)) pen.knob(g, k.x, k.y, k.id === 'y' ? EDGET : WIDE, 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 14);
    },
  };
  /* 허블 우주 망원경과 두 사진 */
  const hubble = (g, m, G, done) => {
    const {small, w} = m, {x0, W, top, H, yb} = G, px = small ? 13 : 16, pw = W * (small ? .46 : .48), u = min(pw / 11, H / 8.4), cx = x0 + pw * .5, cy = top + H * .42;
    g.save(); g.beginPath(); g.roundRect(x0, top, pw, H, small ? 9 : 16); g.clip(); pen.fade(g, x0, top, pw, H, '#1a2348', '#34406f');
    for (let i = 0; i < 40; i++) pen.dot(g, x0 + ((i * .618) % 1) * pw, top + ((i * .377) % 1) * H, small ? .7 : 1.2, 'rgba(255,255,255,.65)');
    g.beginPath(); g.arc(cx, yb + pw * .95, pw * 1.18, 0, 7); const e = g.createLinearGradient(0, yb - H * .3, 0, yb); e.addColorStop(0, '#8cc4ee'); e.addColorStop(.25, '#4d92cf'); e.addColorStop(1, '#2d6aa8'); g.fillStyle = e; g.fill();
    for (const [a, b, c] of [[-.2, .1, .22], [.24, .16, .16], [-.02, .22, .12]]) oval(g, cx + a * pw, yb - H * .1 + b * H * .3, c * pw, H * .018, 'rgba(255,255,255,.6)');
    g.translate(cx, cy); g.rotate(-.42);
    const s = g.createLinearGradient(0, -1.1 * u, 0, 1.1 * u); s.addColorStop(0, '#f5f8fc'); s.addColorStop(.5, '#c3cdd8'); s.addColorStop(1, '#808d9b');
    for (const q of [-1, 1]) { pen.line(g, [[-.4 * u, 0], [-.4 * u, q * 1.7 * u]], '#aeb9c5', small ? 1.6 : 3); pen.box(g, -1.7 * u, q > 0 ? 1.5 * u : -3.1 * u, 2.6 * u, 1.6 * u, 2, '#2d4f94'); for (let i = 1; i < 5; i++) pen.line(g, [[(-1.7 + i * .52) * u, q * 1.5 * u], [(-1.7 + i * .52) * u, q * 3.1 * u]], 'rgba(190,210,240,.55)', 1); }
    pen.box(g, -3.2 * u, -1.15 * u, 2.5 * u, 2.3 * u, u * .22, s); pen.box(g, -.8 * u, -.88 * u, 4 * u, 1.76 * u, u * .1, s); oval(g, 3.2 * u, 0, u * .28, u * .88, '#26313c');
    g.save(); g.translate(3.2 * u, -.88 * u); g.rotate(-.9); pen.box(g, 0, -u * .1, 1.7 * u, u * .2, 2, '#c3cdd8'); g.restore();
    g.restore();
    const q = min(small ? 84 : 190, H * .78), n = done ? 2 : 1, rx = x0 + pw, rw = W - pw, Q = min(q, rw / n - (small ? 6 : 20), done ? (small ? 82 : 180) : 210), y = top + (H - Q) / 2 - (small ? 6 : 10);
    if (done) { photo(g, m, rx + rw * .25 - Q / 2 + (small ? 1 : 4), y, Q, 0, 34, small ? '1990년' : '1990년', {c: C.soft}); photo(g, m, rx + rw * .75 - Q / 2 + (small ? 3 : 4), y, Q, 1, 34, small ? '고친 뒤' : '고친 뒤'); }
    else photo(g, m, rx + rw / 2 - Q / 2, y, Q, 0, 34, '처음 보낸 사진', {c: C.soft});
  };

  /* ══ 색 번짐 ══ */
  const kn = s => clamp(round(s.g), 0, 2), KIND = ['렌즈 한 장', '렌즈 두 장', '오목 거울'];
  const gc = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 1 : 6), yb = h - (small ? 6 : 24), H = yb - top, W = x1 - x0, xl = x0 + W * (small ? .15 : .16), xf = x0 + W * (small ? .56 : .58), K = W * .062;
    return {x0, x1, top, yb, H, W, xl, xf, K, ay: top + H * (small ? .56 : .57), r: min(H * .36, W * .24), X: v => xf + (v - 100) * K};
  };
  /* 렌즈: 두 장이면 뒤에 오목렌즈를 붙인다 */
  const glass = (g, x, y, r, b, two, small) => {
    const s = g.createLinearGradient(x - b, 0, x + b, 0); s.addColorStop(0, 'rgba(120,176,232,.62)'); s.addColorStop(.5, 'rgba(220,238,253,.6)'); s.addColorStop(1, 'rgba(120,176,232,.62)');
    g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + b * 2, y, x, y + r); g.quadraticCurveTo(x - b * 2, y, x, y - r); g.closePath(); g.fillStyle = s; g.fill(); g.strokeStyle = '#5b95cf'; g.lineWidth = small ? 1.6 : 2.4; g.stroke();
    if (two) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + b * 2, y, x, y + r); g.lineTo(x + b * 1.9, y + r); g.lineTo(x + b * 1.9, y - r); g.closePath(); g.fillStyle = 'rgba(206,172,120,.55)'; g.fill(); g.strokeStyle = '#a7844a'; g.stroke(); }
  };
  /* 스크린에 비친 달. 색마다 다른 폭으로 번진 원을 겹친다. z 는 1 mm 의 크기 */
  const moon = (g, x, y, z, B) => {
    const r0 = 4.5 * z, E = {r: B.r * z, g: B.g * z, b: B.b * z}, R = r0 + max(E.r, E.g, E.b, .5) + 1, n = 48, s = g.createRadialGradient(x, y, 0, x, y, R), lv = (e, r) => clamp((r0 + e - r) / max(2 * e, .8), 0, 1);
    for (let i = 0; i <= n; i++) { const r = i / n * R, a = lv(E.r, r), b = lv(E.g, r), c = lv(E.b, r); s.addColorStop(i / n, `rgb(${round(mix(20, 252, a))},${round(mix(28, 243, b))},${round(mix(56, 224, c))})`); }
    pen.dot(g, x, y, R, s);
    const bl = min(1, max(B.r, B.b) * 1.2);
    for (const [a, b, c, d] of [[-.42, -.36, .3, .24], [.24, -.34, .2, .18], [.4, -.1, .22, .19], [-.62, .02, .18, .32], [-.22, .3, .2, .16], [.5, .2, .13, .14]]) oval(g, x - a * r0, y - b * r0, c * r0, d * r0, `rgba(150,142,120,${.5 - bl * .2})`);
  };
  const view = (g, m, x, y, q, s, t) => {
    const k = kn(s), B = {r: M.blur(k, 'r', s.x) / 2, g: M.blur(k, 'g', s.x) / 2, b: M.blur(k, 'b', s.x) / 2};
    card(g, x, y, q, q, m.small ? 8 : 12); g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, m.small ? 6 : 9); g.clip(); g.fillStyle = '#141c38'; g.fillRect(x, y, q, q); moon(g, x + q / 2, y + q / 2, q / 14, B); g.restore();
    if (t) pen.chip(g, t, x + q / 2, y + q + (m.small ? 6 : 13), m.small ? 13 : 15, {c: C.soft, W: m.w});
  };
  const FAN = ['#c8281e', '#e07a1c', '#e2b51c', '#3f9e46', '#2f7fd0', '#4a48c4', '#7a3fb4'];
  const prism = (g, m, G) => {
    const {small, w} = m, {x0, W, top, H} = G, px = small ? 13 : 16, cy = top + H * .5, u = min(H * .3, W * .15), ax = x0 + W * .23, bx = x0 + W * .77;
    /* 프리즘 */
    const T = [[ax, cy - u * .95], [ax + u * 1.05, cy + u * .8], [ax - u * 1.05, cy + u * .8]], p1 = [ax - u * .5, cy], p2 = [ax + u * .52, cy - u * .06];
    pen.line(g, [[ax - u * 1.62, cy + u * .42], p1], '#c9ba8c', small ? 5 : 9.5); pen.line(g, [[ax - u * 1.62, cy + u * .42], p1], '#fffbe9', small ? 3.2 : 6.5);
    FAN.forEach((c, i) => { const a = .3 + i * .062, L = u * 1.25, q = [p2[0], p2[1] + (i - 3) * u * .03]; pen.area(g, [p1, [q[0], q[1] - u * .02], [q[0], q[1] + u * .02]], c); pen.line(g, [q, [q[0] + cos(a) * L, q[1] + sin(a) * L]], c, small ? 2.6 : 5); });
    pen.area(g, T, 'rgba(150,196,238,.4)'); pen.line(g, [...T, T[0]], '#5b95cf', small ? 1.6 : 2.6);
    pen.chip(g, '프리즘', ax, cy + u * .8 + (small ? 14 : 28), px, {c: '#2d6fb8', W: w});
    if (!small) { pen.text(g, '빨강', p2[0] + u * 1.35, p2[1] + u * .28, 15, {al: 'left', c: COL.r, w: 600}); pen.text(g, '파랑', p2[0] + u * 1.08, p2[1] + u * 1.02, 15, {al: 'left', c: COL.b, w: 600}); }
    /* 렌즈의 가장자리 */
    const r = u * 1.22, b = u * .34; glass(g, bx, cy, r, b, 0, small);
    for (const q of [-1, 1]) { g.save(); g.beginPath(); g.moveTo(bx, cy + q * r); g.quadraticCurveTo(bx + b * 1.0, cy + q * r * .5, bx + b * .76, cy + q * r * .5); g.lineTo(bx - b * .76, cy + q * r * .5); g.quadraticCurveTo(bx - b * 1.0, cy + q * r * .5, bx, cy + q * r); g.closePath(); g.fillStyle = 'rgba(224,122,28,.32)'; g.fill(); g.restore(); pen.line(g, [[bx, cy + q * r], [bx + b * .82, cy + q * r * .46], [bx - b * .82, cy + q * r * .46], [bx, cy + q * r]], EDGET, small ? 1.4 : 2.2, [5, 4]);
      const y = cy + q * r * .74; pen.line(g, [[bx - u * 1.15, y], [bx, y]], '#c9ba8c', small ? 4 : 7.5); pen.line(g, [[bx - u * 1.15, y], [bx, y]], '#fffbe9', small ? 2.4 : 5);
      FAN.forEach((c, i) => pen.line(g, [[bx, y], [bx + u * 1.45, y - q * u * (.42 + i * .05)]], c, small ? 1.6 : 3)); }
    pen.chip(g, small ? '렌즈의 가장자리' : '렌즈의 가장자리도 프리즘 모양', bx, cy + r + (small ? 12 : 24), px, {c: EDGET, W: w});
  };
  const color = {
    k: '색 번짐', nick: '색 번짐',
    s: {g: 0, x: 98.9}, b: {g: 0, x: 98.9}, act: 'x', cols: '1.05fr 1.1fr 1.2fr',
    n: {
      g: {i: 1, at: [0, 0], n: '빛을 모으는 것', opts: ['렌즈', '두 장', '거울'], c: SHAPE},
      x: {i: 1, at: [0, 1], n: '스크린의 자리', u: 'cm', d: 1, min: 97, max: 102, step: .1, x0: 97, c: WIDE, plain: 1},
      d: {at: [1, 0], n: '빨강과 파랑의 초점 차이', u: 'cm', un: s => (kn(s) === 0 ? 'cm' : ''), d: 1, c: EDGE, t: EDGET, f: s => M.split(kn(s)), fmt: (x, s) => (kn(s) === 1 ? '거의 없음' : kn(s) === 2 ? '없음' : trim(M.split(0), 1)), tag: () => '', e: s => (kn(s) === 0 ? `${tint(COL.r, '100.5')} − ${tint(COL.b, '98.9')}` : ''), plain: 1},
      b: {at: [2, .5], n: '가장 많이 번진 폭', u: 'mm', d: 1, c: STAR, f: s => M.worst(kn(s), s.x), fmt: x => (x < .06 ? '거의 0' : trim(x, 1)), un: s => (M.worst(kn(s), s.x) < .06 ? '' : 'mm'), lo: () => 0, hi: () => 3.6, tag: () => '', e: () => '달의 상은 지름 9 mm'},
    },
    l: [['g', 'd', '색마다 꺾이는 정도'], ['d', 'b', '어긋난 만큼 번져요'], ['x', 'b']],
    enter(m, st) { m.mem.lo = m.mem.hi = 0; },
    tick(m) { if (m.s.x <= 99.05) m.mem.lo = 1; if (m.s.x >= 100.35) m.mem.hi = 1; },
    steps: [
      {
        k: '예상', h: '값싼 망원경으로 본 달에<br>왜 색 테두리가 생길까요?', p: '달은 흰데 가장자리에 붉은 테가 둘러 있어요. 망원경에는 볼록렌즈 한 장이 들어 있어요.',
        s: {g: 0, x: 98.9}, show: [], fix: 1, ui: {big: 1}, ask: ['달 둘레에 무지개가 떠서', '렌즈가 색마다 다르게 꺾어서', '유리에 붉은색이 섞여 있어서'],
        a: {h: '렌즈가 색마다<br>다르게 꺾기 때문이에요', show: [], ui: {big: 0, on: 1, pic: 1}, p: ['무지개처럼 색이 갈라진 것은 맞아요. 다만 하늘이 아니라 렌즈 속에서 갈라져요.', '맞아요. 흰빛 속의 여러 색이 렌즈를 지나며 서로 다른 곳에 모여요.', '유리는 맑아요. 흰빛 속에 있던 색들이 렌즈를 지나며 갈라진 거예요.']},
        go: '왜 갈라질까요?',
      },
      {
        k: '프리즘', h: '렌즈의 가장자리는<br>프리즘과 닮았어요', p: '흰빛이 프리즘을 지나면 무지개로 갈라져요. 파란빛이 빨간빛보다 많이 꺾이기 때문이에요. 비스듬한 렌즈의 가장자리에서도 똑같은 일이 일어나요.',
        s: {g: 0, x: 98.9}, show: [], fix: 1, ui: {pri: 1},
      },
      {
        k: '두 초점', h: '파란빛은 앞에서,<br>빨간빛은 뒤에서 모여요', p: '초점 거리가 100 cm인 렌즈라도 파란빛은 98.9 cm, 빨간빛은 100.5 cm에 모여요. 겨우 1.6 cm 차이지만 스크린에는 한 색만 또렷하게 맺혀요.',
        s: {g: 0, x: 101.6}, b: {g: 0, x: 101.6}, act: 'g', show: ['d'], fix: 1, ui: {on: 1, f: 1, noscr: 1},
      },
      {
        k: '맞추기', h: '스크린을 옮겨서<br>색 테두리를 없애 보세요', p: '파란빛이 모이는 곳과 빨간빛이 모이는 곳을 모두 지나가 보세요. 테두리의 색이 어떻게 바뀌나요?',
        s: {g: 0, x: 101.6}, b: {g: 0, x: 101.6}, show: ['d'], lit: ['x', 'd'], fix: ['g'], ui: {on: 1, pic: 1, k: 1}, need: m => m.mem.lo && m.mem.hi,
        a: {h: '어디에 두어도<br>한 색은 번져요', show: ['d', 'b'], ui: {on: 1, pic: 1, k: 1, f: 1}, p: '파란빛에 맞추면 붉은 테두리가, 빨간빛에 맞추면 푸른 테두리가 생겨요. 렌즈 한 장으로는 두 색을 함께 맞출 수 없어요.'},
      },
      {
        k: '두 장', h: '다른 유리를 붙이면<br>색이 다시 모여요', p: '볼록렌즈가 갈라놓은 색을 다른 종류의 유리로 만든 오목렌즈가 되돌려 놓아요. 카메라와 좋은 망원경에는 이렇게 여러 장을 겹친 렌즈가 들어 있어요.',
        s: {g: 1, x: 100}, b: {g: 0, x: 100}, act: 'g', fix: 1, ui: {on: 1, pic: 1},
      },
      {
        k: '반사', h: '거울은 모든 색을<br>똑같이 되돌려요', p: '되돌아가는 각은 색과 관계없이 들어온 각과 같아요. 빛이 유리 속을 지나지 않으니 색이 갈라질 일도 없어요. 큰 천문대의 망원경은 거울로 빛을 모아요.',
        s: {g: 2, x: 100}, b: {g: 0, x: 100}, act: 'g', fix: 1, ui: {on: 1, pic: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (M.worst(kn(s), s.x) < .15 ? `${KIND[kn(s)]}, ${trim(s.x, 1)} cm에서<br>모든 색이 또렷해요` : `${KIND[kn(s)]}, ${trim(s.x, 1)} cm에서<br>${trim(M.worst(kn(s), s.x), 1)} mm까지 번져요`), p: '스크린을 좌우로 끌고, 렌즈와 거울도 바꿔 보세요. 색이 한곳에 모이는 것은 또렷하게 맞출 자리가 있어요.',
        s: {g: 0, x: 98.9}, b: {g: 0, x: 98.9}, ui: {on: 1, pic: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '렌즈 한 장으로 찍을 때<br>가장 덜 번지는 자리는?', p: '스크린을 옮겨서 세 가지 색이 되도록 고르게 모이는 자리를 찾으세요.',
            s: {g: 0, x: 101.5}, b: {g: 0, x: 101.5}, show: [], fix: ['g'], ui: {on: 1, k: 1}, btn: '사진 찍기', after: {pic: 1, f: 1},
            ok: m => abs(m.s.x - 99.7) < .35, yes: '맞았어요. 99.7 cm쯤이에요', yp: '파란빛과 빨간빛의 초점 한가운데예요. 그래도 0.8 mm쯤 번져요. 딱 맞는 자리는 없어요. 그래서 렌즈를 겹치거나 거울을 써요.',
            no: ({s}) => (s.x < 99.7 ? '빨간빛이 많이 번졌어요. 빨간빛의 초점은 더 뒤에 있어요.' : '파란빛이 많이 번졌어요. 파란빛의 초점은 더 앞에 있어요.'),
          },
          {
            h: '빨간 레이저 빛만 모으면<br>렌즈 한 장으로도 괜찮을까요?', p: '레이저 빛은 거의 한 가지 색으로 되어 있어요.',
            s: {g: 0, x: 100.5}, b: {g: 0, x: 100.5}, show: [], keep: 1, fix: 1, ui: {on: 1, mono: 1, hide: 1}, after: {hide: 0, f: 1}, ask: ['괜찮다. 갈라질 색이 없다', '안 된다. 붉은 테두리가 생긴다', '안 된다. 푸른 테두리가 생긴다'], ok: 0,
            yes: '맞았어요. 한 점에 모여요', yp: '색이 하나뿐이니 초점도 하나예요. 색 테두리는 여러 색이 섞인 빛에서만 생겨요.',
            why: ['', '빨간빛의 초점에 맞추면 빨간빛은 또렷해요. 번질 다른 색이 있을까요?', '레이저 빛에 파란빛이 들어 있을까요?'],
          },
          {
            h: '아주 큰 망원경은 왜<br>모두 거울을 쓸까요?', p: '렌즈로 만든 가장 큰 망원경은 폭이 1 m쯤이에요. 거울로는 10 m가 넘는 망원경도 만들었어요.',
            s: {g: 2, x: 100}, b: {g: 2, x: 100}, show: [], keep: 1, fix: 1, ui: {vs: 1}, after: {vs: 2}, ask: ['거울이 빛을 더 많이 만들어서', '거울은 뒤에서 받칠 수 있어서', '렌즈는 크면 빛을 못 모아서'], ok: 1,
            yes: '맞았어요. 뒤를 받칠 수 있어요', yp: '렌즈는 빛이 지나가야 해서 가장자리로만 붙잡아요. 크고 무거우면 제 무게로 처져서 모양이 틀어져요. 거울은 뒷면 전체를 받칠 수 있고 색도 갈라지지 않아요.',
            why: ['거울은 들어온 빛을 되돌릴 뿐 만들지는 않아요.', '', '렌즈도 클수록 빛을 많이 모아요. 크게 만들기가 어려울 뿐이에요.'],
          },
        ],
      },
    ],
    knobs(m) { const G = gc(m); return m.ui.k ? [{id: 'x', x: G.X(m.s.x), y: G.ay + G.r * .98, r: 36}] : []; },
    pull(m, id, x) { const G = gc(m); m.set({x: clamp(round((100 + (x - G.xf) / G.K) * 10) / 10, 97, 102)}, 'x'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, G = gc(m), {x0, x1, top, yb, H, W, xl, X, ay, r} = G, k = kn(s), px = small ? 13 : 16;
      sky(g, w, h, m);
      if (ui.big) { const q = min(H * .86, W * .5); view(g, m, x0 + W * .52 - q / 2, top + (H - q) / 2 - (small ? 4 : 10), q, s, '망원경으로 본 달'); return veil(g, m.A.x0, h); }
      if (ui.pri) { prism(g, m, G); return veil(g, m.A.x0, h); }
      if (ui.vs) { support(g, m, G, ui.vs === 2); return veil(g, m.A.x0, h); }
      pen.line(g, [[x0, ay], [x1, ay]], 'rgba(110,125,145,.55)', 1.3, [7, 5]);
      const far = ui.noscr ? X(102.6) : X(s.x), T = still ? 1 : clamp(m.t / 1.3, 0, 1), xs = small ? 3 : 5, list = ui.mono ? ['r'] : k ? ['w'] : ['r', 'g', 'b'];
      for (const q of [1, -1, .5, -.5]) {
        const y = ay - q * r * .9;
        if (k < 2) { pen.line(g, [[x0 - 20, y], [xl, y]], ui.mono ? COL.r : '#c9ba8c', small ? 3 : 5.6); if (!ui.mono) pen.line(g, [[x0 - 20, y], [xl, y]], '#fffbe9', small ? 1.6 : 3.4); }
        else { pen.line(g, [[x1 - (small ? 0 : 6), y], [xl + r * .14 * (1 - (1 - q * q) * .9), y]], 'rgba(201,186,140,.75)', small ? 2.6 : 4.8); pen.line(g, [[x1 - (small ? 0 : 6), y], [xl + r * .14 * (1 - (1 - q * q) * .9), y]], '#fffbe9', small ? 1.4 : 2.9); }
        list.forEach((c, i) => {
          const f = X(c === 'w' ? 100 : M.focus(k, c)), a = k === 2 ? xl + r * .14 * q * q : xl, at = x => y + (ay - y) * (x - a) / (f - a), e = mix(a, far, T), col = c === 'w' ? '#c49a3a' : COL[c];
          if (ui.hide) { pen.line(g, [[a, y], [mix(a, f, .45), at(mix(a, f, .45))]], col, small ? 1.6 : 2.8); return; }
          pen.line(g, [[a, y], [e, at(e)]], col, small ? 1.5 : 2.6);
          if (!still && T >= 1) for (let d = (m.t * (small ? 50 : 100) + i * 9) % (small ? 38 : 70); d < far - a; d += small ? 38 : 70) pen.dot(g, a + d, at(a + d), small ? 1.8 : 3, col);
        });
      }
      /* 빛을 모으는 것 */
      if (k < 2) glass(g, xl, ay, r * 1.02, small ? 6 : 13, k === 1, small);
      else { const P = Array.from({length: 25}, (_, i) => { const q = i / 12 - 1; return [xl + r * .14 * q * q, ay - q * r * 1.02]; }); pen.area(g, [...P, [xl - (small ? 7 : 16), ay - r * 1.02], [xl - (small ? 7 : 16), ay + r * 1.02]], '#b7cadd'); pen.line(g, P, '#f7fbff', small ? 4 : 7); pen.line(g, P, '#5d7ea2', small ? 1.6 : 2.6); }
      pen.chip(g, small ? ['렌즈', '두 장', '거울'][k] : KIND[k], xl + (small ? 4 : 0), ay - r * 1.02 - (small ? 12 : 24), px, {c: SHAPE, W: w});
      if (ui.hide) pen.text(g, '?', X(99.5), ay, small ? 28 : 52, {halo: 0, c: '#9aa7b3', w: 600});
      /* 초점 */
      if (ui.f && !k) for (const [c, t, d] of ui.mono ? [['r', '빨간빛 100.5 cm', 1]] : [['b', small ? '98.9 cm' : '파란빛 98.9 cm', -1], ['r', small ? '100.5 cm' : '빨간빛 100.5 cm', 1]]) { const x = X(M.focus(0, c)), y = ay + r * (d < 0 ? .5 : .5) + (small ? 6 : 12); pen.dot(g, x, ay, small ? 3.6 : 6, COL[c]); pen.line(g, [[x, ay], [x + d * (small ? 14 : 30), y]], COL[c], small ? 1.2 : 1.8, [4, 4]); pen.chip(g, t, x + d * (small ? 14 : 30), y, px, {al: d < 0 ? 'right' : 'left', c: COL[c], W: w}); }
      /* 스크린 */
      if (!ui.noscr && !ui.hide) { const x = X(s.x); g.save(); g.shadowColor = 'rgba(40,50,80,.3)'; g.shadowBlur = 6; pen.box(g, x - xs / 2, ay - r * .72, xs + 1, r * 1.44 + (ui.k ? r * .26 : 0), 2, '#f9fbfe'); g.restore(); pen.box(g, x + xs / 2, ay - r * .72, small ? 2 : 3, r * 1.44, 1, '#9aa7b3'); if (!small) pen.text(g, '스크린', x, ay - r * .72 - 13, 14, {c: C.soft, w: 600}); }
      if (ui.pic) { const q = min(small ? 84 : 176, H * .48); view(g, m, x1 - q, top + (small ? 0 : 6), q, s, small ? '' : '스크린에 비친 달'); }
      if (!small && !k && !ui.hide) pen.text(g, '초점 둘레는 가로로 크게 부풀려 그렸어요', x1, yb + 6, 14, {al: 'right', c: C.soft});
      veil(g, m.A.x0, h);
      for (const q of color.knobs(m)) pen.knob(g, q.x, q.y, WIDE, 'x', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
    },
  };
  /* 큰 렌즈와 큰 거울을 받치는 법 */
  const support = (g, m, G, done) => {
    const {small, w} = m, {x0, W, top, H} = G, px = small ? 13 : 16, cy = top + H * .48, L = min(W * .2, H * .55);
    for (const [cx, k] of [[x0 + W * .26, 0], [x0 + W * .75, 1]]) {
      const n = 24, sagg = k ? .02 : done ? .2 : .06, Y = u => cy + (1 - u * u) * L * sagg;
      for (let i = -3; i <= 3; i++) pen.arrow(g, cx + i * L * .27, cy - H * .36, cx + i * L * .27, cy - H * .36 + H * .13, '#e2b84a', small ? 2 : 3.4);
      if (k) {
        const P = Array.from({length: n + 1}, (_, i) => { const u = i / n * 2 - 1; return [cx + u * L, cy - u * u * -0 + (1 - u * u) * L * .13]; });
        pen.area(g, [...P, [cx + L, cy + L * .36], [cx - L, cy + L * .36]], '#b7cadd'); pen.line(g, P, '#f7fbff', small ? 4 : 7); pen.line(g, P, '#5d7ea2', small ? 1.6 : 2.6);
        for (let i = -3; i <= 3; i++) { pen.box(g, cx + i * L * .27 - (small ? 2 : 4), cy + L * .36, small ? 4 : 8, L * .3, 1, '#7f8d9a'); pen.box(g, cx + i * L * .27 - (small ? 5 : 11), cy + L * .36, small ? 10 : 22, small ? 3 : 6, 2, '#5a6876'); }
        pen.box(g, cx - L * 1.02, cy + L * .66, L * 2.04, small ? 7 : 14, 3, '#5a6876');
      } else {
        const P = Array.from({length: n + 1}, (_, i) => { const u = i / n * 2 - 1; return [cx + u * L, Y(u) - (1 - u * u) * L * .14]; }), Q = Array.from({length: n + 1}, (_, i) => { const u = 1 - i / n * 2; return [cx + u * L, Y(u) + (1 - u * u) * L * .16]; });
        pen.area(g, [...P, ...Q], 'rgba(150,196,238,.72)'); pen.line(g, [...P, ...Q, P[0]], '#5b95cf', small ? 1.6 : 2.6);
        for (const q of [-1, 1]) { pen.box(g, cx + q * L - (small ? 5 : 10), cy - (small ? 4 : 8), small ? 10 : 20, small ? 8 : 16, 3, '#5a6876'); pen.box(g, cx + q * L - (small ? 2.5 : 5), cy + (small ? 4 : 8), small ? 5 : 10, L * .64, 2, '#7f8d9a'); }
        if (done) { pen.arrow(g, cx, cy + L * .4, cx, cy + L * .66, C.red, small ? 3 : 6); pen.chip(g, '제 무게로 처져요', cx, cy + L * .66 + (small ? 14 : 24), px, {c: C.red, W: w}); }
      }
      pen.chip(g, k ? '거울' : '렌즈', cx, cy - H * .36 - (small ? 0 : 4), px, {c: k ? '#3f6a96' : '#2d6fb8', W: w});
    }
    if (done) pen.chip(g, small ? '뒤를 받쳐요' : '뒷면 전체를 받쳐요', x0 + W * .75, cy + L * .8 + (small ? 14 : 26), px, {c: STAR, W: w});
  };
  Flow.add('E22-02', {parts: [mirror, color]});
})();
