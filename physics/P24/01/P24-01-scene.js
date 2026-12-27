/* P24-01 자성체: 자석 곁에 매단 세 물질의 속을 돋보기로 보고, 기억하는 철과 잊는 철의 쓰임새를 본다. 계산은 P24-01-model.js
   돋보기 속의 작은 자석은 뜻을 보이려고 정해 둔 배열이다. 알루미늄 · 구리의 줄 선 정도와 움직임은 크게 부풀려 그리고 화면에 밝힌다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P24_01;
  const {min, max, abs, round, PI, sin, cos, asin, hypot} = Math, TAU = PI * 2;
  const MAG = C.orange, MAGT = C.orangeT, IN = C.plum, PUSH = C.blue, REST = C.green, KINDC = '#4f5f6e', NP = '#d2473a', SP = '#3b6cc0';
  const NAME = ['철', '알루미늄', '구리'], BODY = [['#5d6974', '#8d99a4'], ['#b4c0ca', '#eef3f7'], ['#c1703f', '#eaa878']];
  const line = s => M.line(s.k, s.B), F = s => M.force(s.k, s.B);
  /* 아주 작은 힘은 유효 숫자 두 자리로 */
  const tiny = v => (abs(v) >= 1 ? num(v) : v === 0 ? '0' : num(v, 1 - Math.floor(Math.log10(abs(v)) + 1e-9)));
  const many = v => (abs(v) >= 5e3 ? `${num(v / 1e4)}만` : (v > .04 ? '+' : '') + num(v, 1));
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k));
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const short = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

  /* ── 방 ── */
  const veil = (g, A, h, c = '255,253,255') => {
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 89, h);
    g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 100, h);
  };
  const room = (g, w, h, m, f) => {
    const {small, A} = m;
    pen.fade(g, 0, 0, w, f, '#ece6f9', '#faf7fe');
    /* 모눈 벽과 책상 */
    for (let x = A.x0 % 46; x < w; x += small ? 30 : 46) pen.line(g, [[x, 0], [x, f]], 'rgba(120,95,180,.05)', 1);
    for (let y = 12; y < f; y += small ? 30 : 46) pen.line(g, [[0, y], [w, y]], 'rgba(120,95,180,.05)', 1);
    pen.fade(g, 0, f, w, h - f, '#e2c9a4', '#cfae80');
    g.fillStyle = '#b8925f'; g.fillRect(0, f, w, small ? 2 : 3);
    veil(g, A, h);
  };
  /* 막대자석. (x, y) 는 가운데, 오른쪽이 N 극. up 이면 위쪽이 N 극 */
  const bar = (g, x, y, L, H, up, flip) => {
    const NP = flip ? '#3b6cc0' : '#d2473a', SP = flip ? '#d2473a' : '#3b6cc0';
    g.save(); g.translate(x, y); if (up) g.rotate(-PI / 2);
    g.save(); g.shadowColor = 'rgba(50,30,90,.28)'; g.shadowBlur = H * .25; g.shadowOffsetY = H * .1; pen.box(g, -L / 2, -H / 2, L, H, H * .12, NP); g.restore();
    g.beginPath(); g.roundRect(-L / 2, -H / 2, L / 2, H, [H * .12, 0, 0, H * .12]); g.fillStyle = SP; g.fill();
    g.fillStyle = 'rgba(255,255,255,.24)'; g.fillRect(-L / 2 + 3, -H / 2 + H * .1, L - 6, H * .16);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-L / 2 + 2, H / 2 - H * .14, L - 4, H * .12);
    for (const [t, k] of [[flip ? 'N' : 'S', -.25], [flip ? 'S' : 'N', .25]]) { g.save(); g.translate(L * k, 0); if (up) g.rotate(PI / 2); pen.text(g, t, 0, 1, min(H * .5, L * .36), {halo: 0, c: '#fff', w: 700}); g.restore(); }
    g.restore();
  };

  /* ── 물질 속의 작은 자석: 정해 둔 자리와 방향 ── */
  const PTS = (() => {
    const o = [], s = .285;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j % 2 ? .5 : 0)) * s, y = j * s * .87; if (hypot(x, y) < .84) o.push([x, y]); }
    return o;
  })();
  const DOM = [[-.5, -.42, 3.5, 0], [.45, -.5, 1.2, .3], [-.4, .5, 5.4, .55], [.5, .42, 2.45, 1]];
  const TINT = ['rgba(214,120,80,.17)', 'rgba(80,130,210,.17)', 'rgba(90,170,120,.18)', 'rgba(170,110,200,.17)'];
  const homeOf = PTS.map(([x, y]) => DOM.reduce((b, d, i) => (hypot(x - d[0], y - d[1]) < hypot(x - DOM[b][0], y - DOM[b][1]) ? i : b), 0));
  const WILD = PTS.map((_, i) => (i * 2.39996 + .7) % TAU);
  /* lv 줄을 세우는 정도(0~1), tar 자석이 가리키는 쪽 */
  const atoms = (g, x, y, R, kind, lv, tar = 0, o = {}) => {
    const s = R * .285, L = s * .82, H = s * .3;
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip();
    g.fillStyle = ['rgba(96,110,124,.09)', 'rgba(150,170,190,.12)', 'rgba(214,134,84,.12)'][kind]; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    if (kind === 0) PTS.forEach(([a, b], i) => pen.dot(g, x + a * R, y + b * R, s * .66, TINT[homeOf[i]]));
    PTS.forEach(([a, b], i) => {
      const X = x + a * R, Y = y + b * R, wob = still ? 0 : sin((o.t || 0) * 5 + i * 1.7) * (kind === 1 ? .13 : kind === 0 ? .02 : .05);
      pen.dot(g, X, Y, s * .43, ['#e3e8ed', '#edf1f5', '#f7e2d3'][kind]);
      let th, k = 1;
      if (kind === 0) { const d = DOM[homeOf[i]]; th = d[2] + short(d[2], tar) * smooth(lv * 1.6 - d[3] * .6); } else if (kind === 1) th = WILD[i] + short(WILD[i], tar) * .52 * lv; else { th = tar + PI; k = lv * .8; }
      if (k < .04) return;
      g.save(); g.translate(X, Y); g.rotate(th + wob);
      g.beginPath(); g.roundRect(0, -H * k / 2, L * k / 2, H * k, [0, H * k * .3, H * k * .3, 0]); g.fillStyle = NP; g.fill();
      g.beginPath(); g.roundRect(-L * k / 2, -H * k / 2, L * k / 2, H * k, [H * k * .3, 0, 0, H * k * .3]); g.fillStyle = SP; g.fill();
      g.restore();
    });
    g.restore();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.strokeStyle = '#6f6489'; g.lineWidth = max(3, R * .045); g.stroke();
    g.beginPath(); g.arc(x, y, R - max(2, R * .03), PI * 1.08, PI * 1.45); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = max(1.6, R * .022); g.stroke();
  };
  const cube = (g, x, y, a, kind) => {
    const [c, l] = BODY[kind], s = g.createLinearGradient(x - a / 2, y - a / 2, x + a / 2, y + a / 2);
    s.addColorStop(0, l); s.addColorStop(.45, c); s.addColorStop(1, c);
    pen.area(g, [[x - a / 2, y - a / 2], [x - a / 2 + a * .24, y - a * .74], [x + a / 2 + a * .24, y - a * .74], [x + a / 2, y - a / 2]], l);
    pen.area(g, [[x + a / 2, y - a / 2], [x + a / 2 + a * .24, y - a * .74], [x + a / 2 + a * .24, y + a * .26], [x + a / 2, y + a / 2]], 'rgba(50,45,60,.3)');
    pen.area(g, [[x + a / 2, y - a / 2], [x + a / 2 + a * .24, y - a * .74], [x + a / 2 + a * .24, y + a * .26], [x + a / 2, y + a / 2]], c + 'cc');
    g.fillStyle = s; g.fillRect(x - a / 2, y - a / 2, a, a);
    g.strokeStyle = 'rgba(40,35,50,.25)'; g.lineWidth = 1; g.strokeRect(x - a / 2, y - a / 2, a, a);
  };
  const clip = (g, x, y, z, a, c = '#7d8a97') => {
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = c; g.lineWidth = max(1.3, z * .13); g.lineCap = 'round'; g.beginPath();
    g.moveTo(-z * .25, z * .55); g.lineTo(-z * .25, -z * .6); g.arc(0, -z * .6, z * .25, PI, 0); g.lineTo(z * .25, z * .75); g.arc(z * .03, z * .75, z * .22, 0, PI); g.lineTo(-z * .19 + .01, -z * .3); g.stroke(); g.restore();
  };

  /* ── 1. 자석 곁에 매단 조각 ── */
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, f = h - (small ? 26 : 56), px = small ? 4.8 : clamp(W * .0135, 9.5, 11.5), a = small ? 25 : 48, L = small ? 58 : 124;
    const cx = A.x0 + (small ? 144 : clamp(W * .395, 300, 350)), cy = f - (small ? 58 : 108), top = A.y0 + (small ? 2 : 14), R = small ? 76 : min(168, (f - A.y0) * .44), mx = small ? w - R - 10 : min(w - R - 30, cx + 90 + (w - cx) * .5);
    return {f, px, a, L, cx, cy, top, len: cy - top - a / 2, R, mx, my: A.y0 + (small ? 4 : 10) + R, H: small ? 34 : 68, gap: 4.4};
  };
  const reach = (G, B) => (B < .05 ? 24 : M.away(B)) + G.gap;
  /* 기울어지는 각: 철은 자석에 닿을 때까지, 나머지는 크게 부풀려서 */
  const tilt = (G, s, B = s.B) => {
    if (s.k === 0) return B < .05 ? 0 : -asin(clamp((reach(G, B) * G.px) / G.len, 0, .72));
    const g = asin(G.gap * G.px / G.len);
    return (s.k === 1 ? -.8 : .5) * g * B * B;
  };
  const AWAY = {hold: 1.6, go: 1.3, all: 7};
  const withdraw = t => smooth((t - AWAY.hold) / AWAY.go) * (1 - smooth((t - AWAY.all + .9) / .9));
  const hang = (g, w, h, m) => {
    const {s, ui, small, fs} = m, G = geo(m), {cx, f, px, a, L, top, len, R, mx, my, H} = G, k = round(s.k);
    room(g, w, h, m, f);
    const t = still ? 4 : m.t % AWAY.all, out = ui.away ? withdraw(t) : 0, B = s.B * (1 - out);
    const goal = tilt(G, {k}, ui.away && out > .02 ? (k === 0 && out < .5 ? B : k === 0 ? 0 : B) : B), th = still ? goal : m.mem.th ?? goal;
    m.mem.goal = goal;
    const X = cx + sin(th) * len, Y = top + cos(th) * len + a / 2;
    /* 받침대 */
    const px0 = cx + (small ? 34 : 78);
    pen.box(g, cx - (small ? 26 : 56), f - (small ? 5 : 10), small ? 70 : 158, small ? 6 : 12, 3, '#8d6a43');
    pen.line(g, [[px0, f - 6], [px0, top - 2]], '#8b97a4', small ? 4 : 7);
    pen.line(g, [[px0 + (small ? 6 : 12), top], [cx - (small ? 5 : 10), top]], '#9ca8b4', small ? 4 : 7);
    pen.dot(g, px0, top, small ? 4 : 8, '#6d7985');
    /* 자석 */
    const face = cx - a / 2 - reach(G, s.B) * px - out * (small ? 90 : 190), far = s.B < .05;
    if (!far) {
      if (ui.lines) for (const q of [-1.6, -.8, 0, .8, 1.6]) { const y0 = Y + q * H * .28, x1 = X + (small ? 26 : 56); pen.line(g, [[face, y0], [face + (x1 - face) * .5, y0 + q * (small ? 5 : 11)], [x1, y0 + q * (small ? 9 : 20)]], `rgba(217,100,12,${.35 * (1 - out)})`, small ? 1.4 : 2, [6, 5]); }
      bar(g, face - L / 2, Y, L, H);
    }
    pen.line(g, [[cx, top], [X, Y - a * .62]], '#6b5d78', small ? 1.4 : 2.2);
    /* 돋보기로 이어지는 선 */
    const lv = k === 0 ? line({k, B}) / 1e6 : B, stay = k === 0 && ui.away && out > 0 ? max(lv, mix(1, .62, out) * min(1, line({k, B: s.B}) / 1e6)) : lv;
    if (ui.zoom) {
      const an = Math.atan2(my - Y, mx - X), n = [sin(an), -cos(an)];
      pen.area(g, [[X, Y], [mx + n[0] * R * .96, my + n[1] * R * .96], [mx - n[0] * R * .96, my - n[1] * R * .96]], 'rgba(111,100,137,.13)');
    }
    cube(g, X, Y, a, k);
    /* 새로 생긴 극 */
    if (ui.pole && lv > .02) { const c = k === 2 ? ['N', 'S'] : ['S', 'N'], q = small ? 13 : 19; g.globalAlpha = k ? .85 : 1; pen.text(g, c[0], X - a * .27, Y, q, {w: 700, halo: 3, c: c[0] === 'N' ? NP : SP}); pen.text(g, c[1], X + a * .27, Y, q, {w: 700, halo: 3, c: c[1] === 'N' ? NP : SP}); g.globalAlpha = 1; }
    /* 힘 */
    if (ui.f && B > .05) {
      const l = k === 0 ? (small ? 36 : 74) : (small ? 20 : 40) * (.4 + .6 * B), d = k === 2 ? 1 : -1, y = Y + H / 2 + (small ? 8 : 15);
      pen.arrow(g, X, y, X + d * l, y, PUSH, small ? 4 : 7);
      if (!ui.away) pen.chip(g, `${tiny(abs(F(s)))} N`, X + d * l * .5, y + (small ? 16 : 26), fs, {c: PUSH, W: w});
    }
    /* 클립으로 확인하기 */
    if (ui.away) {
      const on = k === 0 && out > .9 ? smooth((t - 3.1) / .5) : 0, n = small ? 3 : 4, z = small ? 8 : 14;
      for (let i = 0; i < n; i++) { const x0 = cx - (n / 2 - i - .5) * z * 1.7, y0 = f - z * .5 - (small ? 5 : 10); clip(g, mix(x0, X + (i % 2 ? 1 : -1) * z * .45, i < 3 ? on : 0), mix(y0, Y + a * .5 + z * (.8 + (i >> 1) * 1.35), i < 3 ? on : 0), z, mix(1.4 + i * .7, .1 * (i - 1), i < 3 ? on : 0)); }
      if (out > .9) pen.chip(g, k === 0 ? '클립이 붙어요' : '아무것도 안 붙어요', cx + (small ? 4 : 10), Y + (small ? 44 : 78) * (k === 0 ? 1 : .62) - (k === 0 ? 0 : 4), small ? 13 : 15, {c: REST, W: w, al: 'left'});
    }
    if (ui.zoom) {
      atoms(g, mx, my, R, k, stay, 0, {t: m.t});
      pen.chip(g, `${NAME[k]} 속`, mx, my + R + (small ? 4 : 2), small ? 13 : 16, {W: w, c: C.ink});
    } else pen.chip(g, `${NAME[k]} 1 cm³`, px0 + (small ? 8 : 16), Y, fs, {W: w, al: 'left'});
    if (k && lv > .02 && (ui.zoom || ui.f || ui.big)) pen.text(g, small ? '크게 부풀린 그림이에요' : '실제로는 눈에 안 보일 만큼 약해서 크게 부풀려 그렸어요', small ? w - 8 : w - 24, h - (small ? 10 : 18), small ? 12.5 : 14.5, {al: 'right', halo: 0, c: '#5d4523'});
    if (ui.k) pen.knob(g, max(m.A.x0 + (small ? 14 : 20), (far ? m.A.x0 + (small ? 18 : 34) : face - L / 2)), Y - H / 2 - (small ? 13 : 20), MAG, 'x', m.hot === 'B' || m.hold === 'B', small ? 11 : 14);
  };
  /* 세 물질을 나란히: 큰 자석이 아래에서 올라왔다 내려간다 */
  const trio = (g, w, h, m) => {
    const {A, small, fs} = m, f = h - (small ? 12 : 26), W = w - A.x0, R = small ? min(58, W / 6.7) : min(128, W / 6.9), y = A.y0 + R + (small ? 6 : 14), T = 8, t = still ? 5.8 : m.t % T;
    room(g, w, h, m, f);
    const on = smooth((t - .5) / 1.2) * (1 - smooth((t - 3.8) / 1.2)), after = t > 4.2, H = small ? 34 : 66, yb = f - H / 2 + (1 - on) * (H + 40);
    [0, 1, 2].forEach(k => {
      const x = A.x0 + W * (k * 2 + 1) / 6;
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); bar(g, x, yb, H, W / 3 * .72, 1); g.restore();
      atoms(g, x, y, R, k, k === 0 && after ? max(on, .62) : on, -PI / 2, {t: m.t});
      pen.chip(g, NAME[k], x, y + R + (small ? 6 : 6), small ? 13 : 17, {W: w});
      const q = after && on < .4 ? ['자석으로 남아요', '바로 흩어져요', '바로 사라져요'][k] : on > .6 ? ['세게 끌려요', '약하게 끌려요', '약하게 밀려요'][k] : '';
      if (q) pen.chip(g, q, x, y + R + (small ? 32 : 46), small ? 12.5 : 16, {c: after ? REST : PUSH, W: w});
    });
  };
  const kinds = {
    k: '세 가지 자성체', nick: '자석 곁의 세 물질',
    s: {k: 1, B: 1}, b: {k: 1, B: 1}, act: 'B', cols: '1.15fr 1.15fr 1.1fr', fork: 'a',
    n: {
      k: {i: 1, at: [0, 1], n: '매단 물질', opts: NAME, c: KINDC},
      B: {i: 1, at: [0, 0], n: '자석이 만든 자기장', u: 'T', d: 1, min: 0, max: 1, step: .1, x0: 0, c: MAG, t: MAGT},
      a: {at: [1, 0], n: '줄 선 정도', c: IN, f: line, fmt: many, e: () => '다 줄 선 철이 100만', tag: (s, b) => (s.k !== b.k ? '' : s.k === 2 && s.B > 0 ? '거꾸로' : '')},
      F: {at: [2, 0], n: '자석이 당기는 힘', u: 'N', c: PUSH, f: F, fmt: tiny, tag: s => (s.B < .05 ? '' : s.k === 2 ? '밀려요' : '끌려요'), e: () => '(−)는 밀리는 힘'},
      r: {at: [2, 1], n: '자석을 치운 뒤', c: REST, plain: 1, f: s => (round(s.k) === 0 ? 1 : 0), fmt: x => (x > .5 ? '남아요' : '안 남아요'), tag: () => ''},
    },
    l: [['B', 'a', '작은 자석을 줄 세워요'], ['k', 'a', '물질마다 달라요'], ['a', 'F'], ['a', 'r']],
    enter(m) { delete m.mem.th; m.mem.v = 0; },
    tick(m, e) {
      const q = m.mem; if (q.goal == null) return;
      if (q.th == null) q.th = m.ui.swing ? 0 : q.goal;
      const n = 4; for (let i = 0; i < n; i++) { q.v = (q.v || 0) + ((q.goal - q.th) * 30 - q.v * 5.5) * e / n; q.th += q.v * e / n; }
    },
    steps: [
      {
        k: '예상', h: '아주 센 자석 곁의<br>알루미늄은 어떻게 될까요?', p: '알루미늄 깡통은 냉장고 자석에 안 붙지요. 이번에는 훨씬 센 자석을 바로 옆에 대요.',
        s: {k: 1, B: 0}, b: {k: 1, B: 0}, show: [], fix: 1, ui: {}, ask: ['꿈쩍도 하지 않는다', '아주 약하게 끌린다', '아주 약하게 밀린다'],
        a: {
          h: '아주 약하게<br>끌려와요', show: ['F'], s: {k: 1, B: 1}, ui: {f: 1, swing: 1, big: 1},
          p: ['붙을 만큼 세지 않을 뿐이에요. 0.00035 N으로 끌려요. 굵은 빗방울 하나의 무게쯤이에요.', '맞아요. 0.00035 N, 굵은 빗방울 하나의 무게쯤 되는 힘이에요.', '밀리는 물질도 있어요. 하지만 알루미늄은 아주 약하게 끌려요.'],
        },
        go: '속을 들여다볼까요?',
      },
      {
        k: '작은 자석', h: '철 속에는 이미<br>줄 선 구역들이 있어요', p: '철 원자는 하나하나가 작은 자석이에요. 이웃끼리 같은 쪽을 보며 구역을 이뤄요. 구역마다 방향이 달라서 겉으로는 자석이 아니에요.',
        s: {k: 0, B: 0}, show: [], lit: ['k'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '철', h: '자석이 다가오면<br>구역이 모두 한쪽을 봐요', p: '철이 통째로 자석이 돼요. 자석의 N극 앞에 S극이 생기니 세게 끌려요. 이런 물질이 <b>강자성체</b>예요. 니켈과 코발트도 그래요.',
        s: {k: 0, B: 1}, b: {k: 0, B: 1}, act: 'B', show: ['a', 'F'], lit: ['k', 'B', 'a', 'F'], fix: 1, ui: {zoom: 1, pole: 1, f: 1, swing: 1},
      },
      {
        k: '알루미늄', h: '알루미늄은 제각각이라<br>조금만 줄 서요', p: '알루미늄의 작은 자석들은 이웃과 손잡지 않고 쉴 새 없이 흔들려요. 철을 100만이라 하면 겨우 10만큼 줄 서요. 이런 물질이 <b>상자성체</b>예요.',
        s: {k: 1, B: 1}, b: {k: 1, B: 1}, act: 'B', show: ['a', 'F'], lit: ['k', 'B', 'a', 'F'], fix: 1, ui: {zoom: 1, pole: 1, f: 1, swing: 1},
      },
      {
        k: '구리', h: '구리는 거꾸로 된<br>약한 자석이 돼요', p: '구리 원자는 원래 자석이 아니에요. 자석이 다가오면 반대쪽을 보는 약한 자석이 생겨서 밀려나요. 이런 물질이 <b>반자성체</b>예요. 물과 유리도 그래요.',
        s: {k: 2, B: 1}, b: {k: 2, B: 1}, act: 'B', show: ['a', 'F'], lit: ['k', 'B', 'a', 'F'], fix: 1, ui: {zoom: 1, pole: 1, f: 1, swing: 1},
      },
      {
        k: '치우면', h: '자석을 치워도<br>철은 줄 선 채로 남아요', p: '알루미늄과 구리는 곧바로 원래대로 돌아가요. 철은 구역이 다 흩어지지 않아서 한동안 자석으로 남아요. 자석에 문지른 바늘이 클립을 드는 까닭이에요.',
        s: {k: 0, B: 1}, b: {k: 0, B: 1}, show: ['a', 'F', 'r'], lit: ['k', 'r'], fix: 1, ui: {trio: 1},
      },
      {
        k: '바꿔 보기', free: 1,
        h: ({s}) => (s.B < .05 ? '자석이 멀리 있으면<br>아무 일도 없어요' : s.k === 0 ? (s.B > M.FULL ? '철은 이미 모두 줄 서서<br>더 줄 설 구역이 없어요' : `철은 100만 가운데<br>${many(line(s))}이 줄 섰어요`) : s.k === 1 ? `알루미늄은 ${num(line(s), 1)}만큼만<br>줄 서고 약하게 끌려요` : `구리는 거꾸로 ${num(abs(line(s)), 1)}만큼<br>줄 서고 약하게 밀려요`),
        p: '물질을 고르고, 자석의 손잡이를 옆으로 끌어 가까이 대 보세요. 1 T는 아주 센 자석을 바로 옆에 댔을 때예요.',
        s: {k: 0, B: .5}, b: {k: 0, B: .5}, act: 'B', ui: {zoom: 1, pole: 1, f: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'N극을 대도 S극을 대도<br>밀려나는 물체가 있어요', p: '실에 매단 이 물체는 무엇일까요?',
            s: {k: 2, B: 1}, b: {k: 2, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {quiz: 1}, after: {quiz: 2}, ask: ['철 같은 강자성체', '알루미늄 같은 상자성체', '구리 같은 반자성체', '다른 막대자석'], ok: 2,
            yes: '맞았어요. 반자성체예요', yp: '반자성체에는 다가온 극과 같은 극이 생겨요. 그래서 어느 극을 대도 밀려요. 막대자석이라면 다른 극을 댔을 때 끌려와야 해요.',
            why: ['강자성체는 어느 극을 대도 끌려와요.', '상자성체는 약하지만 끌려오는 쪽이에요.', '', '막대자석은 같은 극끼리만 밀려요. 극을 바꿔 대면 어떻게 될까요?'],
          },
          {
            h: '액체 산소를 부었더니<br>자석 사이에 매달려요', p: '아주 차가운 액체 산소는 센 자석의 두 극 사이에 걸려 떨어지지 않아요. 자석을 치우면 곧바로 흘러내리고 자석으로 남지 않아요. 산소는 무엇일까요?',
            s: {k: 1, B: 1}, b: {k: 1, B: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {pour: 1}, after: {pour: 2}, ask: ['강자성체', '상자성체', '반자성체'], ok: 1,
            yes: '맞았어요. 상자성체예요', yp: '끌리지만 자석을 치우면 곧 풀리니 상자성체예요. 산소 분자도 저마다 작은 자석이에요.',
            why: ['강자성체라면 자석을 치운 뒤에도 자석으로 남아요.', '', '반자성체라면 두 극 사이에서 밀려나요.'],
          },
          {
            h: '구리를 미는 힘을<br>4배로 키워 보세요', p: '지금 자기장은 0.5 T예요. 자석을 얼마나 가까이 대야 할까요?',
            s: {k: 2, B: .5}, b: {k: 2, B: .5}, act: 'B', show: ['a'], fix: ['k'], ui: {zoom: 1, pole: 1, k: 1}, after: {f: 1}, btn: '재어 보기',
            ok: ({s}) => s.B > .95, yes: '맞았어요. 1 T예요', yp: '자기장이 2배면 거꾸로 줄 선 정도도 2배예요. 2배로 센 자석이 2배로 센 자석을 미는 셈이라 힘은 2 × 2 = 4배가 돼요.',
            no: ({s}) => `지금은 처음의 ${trim((s.B / .5) ** 2, 2)}배예요. ${s.B < .5 ? '자석을 더 가까이 대 보세요.' : '조금 더 가까이 대 보세요.'}`,
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo(m), {s, small} = m, far = s.B < .05, th = m.mem.th ?? 0, Y = G.top + cos(th) * G.len + G.a / 2, x = far ? m.A.x0 + (small ? 18 : 34) : G.cx - G.a / 2 - reach(G, s.B) * G.px - G.L / 2;
      return [{id: 'B', x: max(m.A.x0 + (small ? 14 : 20), x), y: Y - G.H / 2 - (small ? 13 : 20), r: 40}];
    },
    pull(m, id, x) {
      const G = geo(m), d = (G.cx - G.a / 2 - x - G.L / 2) / G.px - G.gap, B = round(M.field(max(0, d)) * 10) / 10;
      m.set({B: d > 13.5 || x < m.A.x0 + 24 ? 0 : clamp(B, 0, 1)}, 'B');
    },
    draw(g, w, h, m) {
      if (m.ui.trio) return trio(g, w, h, m);
      if (m.ui.quiz) return quiz(g, w, h, m);
      if (m.ui.pour) return pour(g, w, h, m);
      hang(g, w, h, m);
    },
  };
  /* 문제: 극을 바꿔 대는 두 장면 */
  const quiz = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, f = h - (small ? 24 : 54);
    room(g, w, h, m, f);
    const p = still ? 1 : smooth(sin(m.t * 1.3) * .8 + .5), y = f - (small ? 74 : 150), top = A.y0 + (small ? 6 : 22), L = small ? 60 : 124, H = small ? 26 : 58, a = small ? 26 : 46;
    [0, 1].forEach(i => {
      const x = A.x0 + W * (i ? .8 : .34) - (small ? 6 : 0), th = .24 * p, X = x + sin(th) * (y - top), Y = top + cos(th) * (y - top);
      pen.line(g, [[x - (small ? 30 : 70), top], [x + (small ? 30 : 70), top]], '#9ca8b4', small ? 4 : 7);
      const mx = x - (small ? 14 : 28) - L / 2 - a * .5 - (1 - p) * (small ? 14 : 60);
      bar(g, mx, y, L, H, 0, i);
      pen.line(g, [[x, top], [X, Y - a * .5]], '#6b5d78', small ? 1.4 : 2.2);
      if (ui.quiz > 1) { cube(g, X, Y, a, 2); const q = i ? ['S', 'N'] : ['N', 'S'], z = small ? 13 : 19; q.forEach((c, j) => pen.text(g, c, X + a * (j ? .27 : -.27), Y, z, {w: 700, halo: 3, c: c === 'N' ? NP : SP})); } else {
        pen.ball(g, X, Y, a * .58, '#9a8fb4'); pen.text(g, '?', X, Y + 1, small ? 18 : 30, {halo: 0, c: '#fff', w: 700});
      }
      pen.chip(g, i ? 'S극을 대면 밀려요' : 'N극을 대면 밀려요', x - (small ? 12 : 24), f - (small ? 24 : 46), small ? 13 : 16, {W: w, c: PUSH});
    });
  };
  /* 문제: 두 극 사이의 액체 산소 */
  const pour = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, f = h - (small ? 14 : 34), x = A.x0 + W * .5, y = A.y0 + (h - A.y0) * (small ? .5 : .5), H = small ? 60 : 120, L = small ? 96 : 190, gap = small ? 26 : 50, done = ui.pour > 1, t = still ? 5 : m.t % 7, off = done ? smooth((t - 3) / 1) * (1 - smooth((t - 6.2) / .8)) : 0, D = off * (small ? 40 : 100);
    room(g, w, h, m, f);
    pen.box(g, x - (small ? 60 : 110), f - (small ? 12 : 24), small ? 120 : 220, small ? 12 : 24, 4, '#8d6a43');
    bar(g, x - gap / 2 - L / 2 - D, y, L, H); bar(g, x + gap / 2 + L / 2 + D, y, L, H);
    /* 보온병과 흐르는 산소 */
    const by = A.y0 + (small ? 14 : 26);
    g.save(); g.translate(x + (small ? 44 : 84), by); g.rotate(-1.15); pen.box(g, -(small ? 13 : 24), -(small ? 6 : 10), small ? 26 : 48, small ? 52 : 100, small ? 6 : 12, '#cfd8e2'); pen.box(g, -(small ? 9 : 17), -(small ? 6 : 10), small ? 18 : 34, small ? 8 : 14, 3, '#8fa4b8'); g.restore();
    const sx = x + (small ? 34 : 62), dr = still ? 0 : (m.t * 3) % 1;
    pen.line(g, [[sx, by + 2], [mix(sx, x, .7), by + (small ? 12 : 26)], [x, y - H * .5]], 'rgba(120,175,235,.75)', small ? 4 : 8);
    if (off < .5) { g.save(); g.globalAlpha = 1 - off * 2; g.beginPath(); g.moveTo(x - gap / 2, y - H * .42); g.lineTo(x + gap / 2, y - H * .42); g.quadraticCurveTo(x + gap * .34, y, x + gap / 2, y + H * .42); g.lineTo(x - gap / 2, y + H * .42); g.quadraticCurveTo(x - gap * .34, y, x - gap / 2, y - H * .42); g.fillStyle = 'rgba(120,180,240,.8)'; g.fill(); g.restore(); }
    if (off > .3) for (let i = 0; i < 5; i++) { const q = (dr + i / 5) % 1; oval(g, x + (i % 3 - 1) * 5, mix(y - H * .3, f - 14, q), small ? 3 : 5, small ? 5 : 9, 'rgba(120,180,240,.85)'); }
    for (let i = 0; i < 6; i++) { const q = ((still ? .4 : m.t * .16) + i / 6) % 1; pen.dot(g, x + sin(i * 2.4) * gap * 1.4 + q * 14, y + H * .5 + q * (small ? 24 : 60), (small ? 7 : 15) * (.5 + q), `rgba(255,255,255,${.5 * (1 - q)})`); }
    pen.chip(g, off > .5 ? '치우면 흘러내려요' : '액체 산소', x, y + H * .5 + (small ? 18 : 34), small ? 13 : 17, {W: w, c: PUSH});
  };

  /* ── 2. 쓰임새: 기억하는 철, 잊는 철 ── */
  const CORE = ['연철', '자석용 합금'], AMP = '#9a6b00', core = s => M.core(s.I), load = s => M.lift(core(s)), rest = s => M.left(round(s.c), s.I);
  const CYC = {down: 1.1, on: .7, up: 1.2, hold: 1.5, off: 2.6};
  const ALL = CYC.down + CYC.on + CYC.up + CYC.hold + CYC.off;
  const scrap = (g, x, y, r, n, seed) => {
    /* 고철 더미: 정해 둔 조각들 */
    const col = ['#8b96a1', '#a36e4a', '#6f7c89', '#b7a08a', '#7f6a60', '#9aa7b3'];
    for (let i = 0; i < n; i++) {
      const u = (i * .7549 + seed * .37) % 1, v = (i * .5698 + seed * .11) % 1, a = i * 2.4 + seed, px = x + (u - .5) * 2 * r * (1 - v * .45), py = y - v * r * .62, z = r * (.16 + .12 * ((i * .73) % 1));
      g.save(); g.translate(px, py); g.rotate(a);
      if (i % 4 === 1) { g.beginPath(); g.arc(0, 0, z, 0, 7); g.strokeStyle = col[i % 6]; g.lineWidth = z * .5; g.stroke(); } else if (i % 4 === 2) { pen.box(g, -z * 1.5, -z * .22, z * 3, z * .44, z * .1, col[i % 6]); } else { pen.box(g, -z, -z * .6, z * 2, z * 1.2, z * .15, col[i % 6]); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-z * .8, -z * .45, z * 1.6, z * .25); }
      g.restore();
    }
  };
  const crane = (g, w, h, m) => {
    const {s, ui, A, small, fs} = m, W = w - A.x0, f = h - (small ? 14 : 34), c = round(s.c), R = small ? 58 : min(122, W * .15), zx = w - R - (small ? 8 : 34), zy = A.y0 + R + (small ? 6 : 14);
    pen.fade(g, 0, 0, w, f, '#dfe9f7', '#fbf4ea');
    /* 먼 창고 */
    const Q = small ? .5 : 1;
    for (const [x, b, ht] of [[.05, 150, 70], [.3, 210, 96], [.72, 180, 62]]) { const X = A.x0 + W * x; pen.box(g, X, f - ht * Q, b * Q, ht * Q, 2, '#d9dde8'); pen.area(g, [[X - 6 * Q, f - ht * Q], [X + b * Q / 2, f - (ht + 26) * Q], [X + (b + 6) * Q, f - ht * Q]], '#c8cddb'); }
    pen.fade(g, 0, f, w, h - f, '#cdbd9f', '#bba985');
    const cx = A.x0 + W * (small ? .36 : .37), D = small ? 66 : 128, H = small ? 26 : 46, low = f - (small ? 34 : 62), high = A.y0 + (small ? 56 : 118);
    /* 때 */
    let t = ui.hang ? CYC.down + CYC.on + CYC.up + .2 : still ? (ui.cut ? ALL - .4 : CYC.down + CYC.on + CYC.up + .5) : m.t % ALL, on = 0, y, fall = 0, has = 0;
    if (ui.wait === 1) t = 0;
    const L = load(s), big = c === 1;
    const t1 = CYC.down, t2 = t1 + CYC.on, t3 = t2 + CYC.up, t4 = t3 + CYC.hold;
    y = t < t1 ? mix(high, low, smooth(t / t1)) : t < t2 ? low : t < t3 ? mix(low, high, smooth((t - t2) / CYC.up)) : high;
    on = t < t1 ? 0 : t < t4 ? 1 : 0;
    has = t < t1 ? 0 : 1;
    if (t >= t4 && !(big && s.I > 0)) fall = min(1, ((t - t4) * 1.5) ** 2);
    /* 기둥과 팔 */
    const px = A.x0 + W * (small ? .06 : .07);
    pen.box(g, px - 10 * Q, A.y0 + (small ? 6 : 10), 20 * Q, f - A.y0 - (small ? 6 : 10), 3, '#e0a83a');
    for (let q = A.y0 + 16 * Q; q < f - 26 * Q; q += 26 * Q) pen.line(g, [[px - 9 * Q, q], [px + 9 * Q, q + 24 * Q]], '#b98420', 2.4 * Q);
    pen.box(g, px - 22 * Q, A.y0 + (small ? 4 : 6), cx - px + 60 * Q, 16 * Q, 3, '#e0a83a');
    for (let q = px + 10 * Q; q < cx + 20 * Q; q += 30 * Q) pen.line(g, [[q, A.y0 + (small ? 11 : 20)], [q + 15 * Q, A.y0 + (small ? 5 : 8)], [q + 30 * Q, A.y0 + (small ? 11 : 20)]], '#b98420', 2 * Q);
    /* 고철 더미 */
    const amt = clamp(L / 2, 0, 1), n = round(5 + amt * 21), rr = (small ? 32 : 62) * (.4 + .75 * Math.sqrt(amt));
    scrap(g, cx - (small ? 4 : 10), f - 4, small ? 58 : 118, 34, 3);
    if (s.I > .5 && has) { const yy = y + H / 2 + rr * .62, gy = f - (small ? 14 : 26); g.save(); g.beginPath(); g.rect(0, 0, w, f + 4); g.clip(); scrap(g, cx, mix(yy, gy, fall), rr, n, 5); g.restore(); }
    /* 전자석: 잘라 본 모습 */
    pen.line(g, [[cx, A.y0 + (small ? 12 : 22)], [cx, y - H / 2 - 20 * Q]], '#59646f', 3.4 * Q);
    for (const q of [-1, 1]) pen.line(g, [[cx, y - H / 2 - 20 * Q], [cx + q * D * .36, y - H / 2]], '#59646f', 3 * Q);
    pen.box(g, cx - D / 2, y - H / 2, D, H, 5 * Q, '#586573');
    pen.box(g, cx - D * .16, y - H / 2 + 5 * Q, D * .32, H - 5 * Q, 2, c ? '#8c6fb5' : '#9aa6b2');
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) pen.dot(g, cx + q * D * (.23 + j * .085), y - H * .24 + i * H * .26, small ? 3 : 5.4, on && s.I ? '#f0a23c' : '#c98d55');
    if (on && s.I > .5) for (const q of [-1.2, -.6, .6, 1.2]) pen.line(g, [[cx + q * D * .1, y + H / 2 + 2], [cx + q * D * .3, y + H / 2 + 22 * Q], [cx + q * D * .42, y + H / 2 + 8 * Q]], `rgba(217,100,12,${.2 + .5 * amt})`, 2 * Q, [5, 4]);
    veil(g, A, h);
    /* 심 속 */
    const p = core(s) / 100, lv = on ? p : t >= t4 ? max(M.KEEP[c] * p, 0) : big && ui.cut ? 0 : 0;
    pen.area(g, [[cx + D * .16, y], [zx - R * .5, zy - R * .86], [zx - R * .5, zy + R * .86]], 'rgba(111,100,137,.12)');
    atoms(g, zx, zy, R, 0, still ? lv : (m.mem.lv = mix(m.mem.lv ?? lv, lv, .12)), PI / 2, {t: m.t});
    pen.chip(g, `${CORE[c]} 심`, zx, zy + R + 4, small ? 13 : 16, {W: w});
    pen.chip(g, on && s.I > .5 ? `전류 ${num(s.I)} A` : '전류 0', cx + D / 2 + 6 * Q, y - (small ? 2 : 6), fs, {al: 'left', c: AMP, W: w});
    if (on && t >= t3 - .2 && s.I > .5 && ui.load) pen.chip(g, `고철 ${trim(L, 2)} t`, cx + rr + 8 * Q, y + H / 2 + rr * .5 + (small ? 8 : 12), fs, {al: 'left', c: PUSH, W: w});
    if (t > t4 + .5 && s.I > .5 && ui.cut) pen.chip(g, big ? '떨어지지 않아요' : '바로 떨어져요', cx + (small ? 10 : 30) + rr * .5, y + H / 2 + (small ? 44 : 84), small ? 13 : 17, {al: 'left', c: REST, W: w});
  };
  /* 하드디스크: 원판과 크게 본 기록 줄. 01000001 은 영어 글자 A */
  const BITS = [0, 1, 0, 0, 0, 0, 0, 1];
  const disk = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0;
    pen.fade(g, 0, 0, w, h, '#e9ecf6', '#fbfbfe'); veil(g, A, h);
    const x = A.x0 + W * (small ? .22 : .2), y = A.y0 + H * (small ? .3 : .3), r = small ? 62 : min(128, H * .3);
    pen.box(g, x - r * 1.18, y - r * 1.04, r * 2.75, r * 2.08, r * .12, '#aeb8c5');
    pen.box(g, x - r * 1.12, y - r * .98, r * 2.63, r * 1.96, r * .1, '#c6ced9');
    const s = g.createLinearGradient(x - r, y - r, x + r, y + r); s.addColorStop(0, '#f4f7fa'); s.addColorStop(.4, '#b9c4cf'); s.addColorStop(.6, '#e8edf2'); s.addColorStop(1, '#9fabb8');
    pen.dot(g, x, y, r * .94, s);
    for (const q of [.86, .74, .62, .5]) { g.beginPath(); g.arc(x, y, r * q, 0, 7); g.strokeStyle = 'rgba(90,105,125,.22)'; g.lineWidth = 1.2; g.stroke(); }
    pen.dot(g, x, y, r * .24, '#8b97a5'); pen.dot(g, x, y, r * .1, '#dfe5eb');
    const rot = still ? .4 : m.t * 2.2; for (let i = 0; i < 3; i++) pen.dot(g, x + cos(rot + i * TAU / 3) * r * .17, y + sin(rot + i * TAU / 3) * r * .17, r * .025, '#5f6b78');
    const hx = x + r * .56, hy = y + r * .12; pen.line(g, [[x + r * 1.28, y + r * .72], [hx, hy]], '#5f6b78', small ? 5 : 10); pen.dot(g, x + r * 1.28, y + r * .72, small ? 8 : 16, '#7d8a98'); pen.box(g, hx - (small ? 5 : 9), hy - (small ? 4 : 7), small ? 10 : 18, small ? 8 : 14, 2, '#2f3b47');
    /* 크게 본 기록 줄 */
    const n = BITS.length, bw = min((W - (small ? 24 : 60)) / n, small ? 45 : 96), X0 = A.x0 + (W - bw * n) / 2, Y = A.y0 + H * (small ? .8 : .765), bh = small ? 26 : 50;
    pen.area(g, [[hx, hy], [X0, Y - bh / 2], [X0 + bw * n, Y - bh / 2]], 'rgba(90,110,150,.1)');
    const T = n * .75 + 2.4, t = still ? T - 1 : m.t % T, pos = min(n, t / .75);
    BITS.forEach((b, i) => {
      const X = X0 + bw * i, done = pos > i + .55, d = done ? b : i % 3 === 0 ? 1 : 0;
      pen.box(g, X + 1.5, Y - bh / 2, bw - 3, bh, 4, done ? (b ? '#f6ded9' : '#dbe6f7') : '#e6e9ee');
      g.save(); g.translate(X + bw / 2, Y); if (!d) g.rotate(PI); g.globalAlpha = done ? 1 : .35; const L = bw * .66, q = bh * .34; pen.box(g, 0, -q / 2, L / 2, q, 2, NP); pen.box(g, -L / 2, -q / 2, L / 2, q, 2, SP); g.restore();
      if (done) pen.text(g, `${b}`, X + bw / 2, Y + bh / 2 + (small ? 10 : 20), small ? 15 : 24, {w: 700, halo: 0, c: b ? NP : SP});
    });
    if (pos < n) { const X = X0 + bw * pos, b = BITS[min(n - 1, Math.floor(pos))]; pen.box(g, X - (small ? 9 : 17), Y - bh / 2 - (small ? 24 : 44), small ? 18 : 34, small ? 20 : 36, 4, '#2f3b47'); for (let i = 0; i < 3; i++) pen.line(g, [[X - (small ? 11 : 20), Y - bh / 2 - (small ? 20 : 36) + i * (small ? 5 : 10)], [X + (small ? 11 : 20), Y - bh / 2 - (small ? 18 : 32) + i * (small ? 5 : 10)]], '#f0a23c', small ? 2 : 3.6); pen.arrow(g, X + (b ? -1 : 1) * (small ? 9 : 17), Y - bh / 2 - 3, X + (b ? 1 : -1) * (small ? 12 : 24), Y - bh / 2 - 3, MAG, small ? 2.4 : 4); }
    pen.chip(g, pos >= n ? '01000001은 글자 A' : '전류의 방향으로 0과 1을 적어요', X0 + bw * n - 2, Y - bh / 2 - (small ? 36 : 66), small ? 13 : 16, {al: 'right', c: pos >= n ? REST : AMP, W: w});
  };
  /* 떠 있는 개구리: 16 T 전자석의 둥근 구멍 속 */
  const frog = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, x = A.x0 + W * (small ? .46 : .46), z = small ? .5 : 1, bob = still ? 0 : sin(m.t * 1.7) * 5 * z, y = A.y0 + H * .44 + bob;
    pen.fade(g, 0, 0, w, h, '#e6eef8', '#f9fbfe'); veil(g, A, h);
    const top = A.y0 + (small ? 6 : 14), bot = h - (small ? 8 : 22), bw = 116 * z, wd = 112 * z;
    for (const q of [-1, 1]) {
      const X = q < 0 ? x - bw - wd : x + bw;
      pen.box(g, X, top, wd, bot - top, 8 * z, '#7f8d9c');
      const n = 9, dy = (bot - top - 16 * z) / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const cx = X + wd * (.2 + j * .3), cy = top + 8 * z + dy * (i + .5); pen.dot(g, cx, cy, min(dy * .38, 13 * z), '#d99354'); if (q < 0) { pen.line(g, [[cx - 5 * z, cy - 5 * z], [cx + 5 * z, cy + 5 * z]], '#8a5526', 2 * z); pen.line(g, [[cx + 5 * z, cy - 5 * z], [cx - 5 * z, cy + 5 * z]], '#8a5526', 2 * z); } else pen.dot(g, cx, cy, 3 * z, '#8a5526'); }
    }
    pen.fade(g, x - bw, top, bw * 2, bot - top, '#f3f7fc', '#e4ecf6');
    for (const q of [-.8, -.5, -.2, .2, .5, .8]) pen.line(g, [0, .25, .5, .75, 1].map(k => [x + q * bw * (.62 + .5 * (2 * k - 1) ** 2), mix(bot, top, k)]), 'rgba(217,100,12,.4)', 2.2 * z, [7, 5]);
    /* 개구리 */
    g.save(); g.translate(x, y); g.rotate(still ? 0 : sin(m.t * .9) * .12);
    const G1 = '#6fae4e', G2 = '#4f8a35', B = '#dcebb8';
    for (const q of [-1, 1]) {
      pen.line(g, [[q * 24 * z, 14 * z], [q * 50 * z, 4 * z], [q * 40 * z, 30 * z], [q * 58 * z, 34 * z]], G2, 9 * z);
      for (const d of [-7, 0, 7]) pen.line(g, [[q * 58 * z, 34 * z], [q * 68 * z, (34 + d) * z]], G2, 3 * z);
      pen.line(g, [[q * 22 * z, -4 * z], [q * 38 * z, -20 * z], [q * 48 * z, -15 * z]], G1, 7 * z);
    }
    oval(g, 0, 6 * z, 32 * z, 25 * z, G1); oval(g, 0, 13 * z, 22 * z, 15 * z, B); oval(g, 0, -17 * z, 27 * z, 17 * z, G1);
    for (const q of [-1, 1]) { pen.dot(g, q * 15 * z, -30 * z, 9 * z, G1); pen.dot(g, q * 15 * z, -31 * z, 6 * z, '#fff'); pen.dot(g, q * 15 * z, -31 * z, 3.2 * z, '#23303b'); }
    g.beginPath(); g.arc(0, -17 * z, 14 * z, .25, PI - .25); g.strokeStyle = G2; g.lineWidth = 2.4 * z; g.stroke();
    g.restore();
    pen.arrow(g, x - 4 * z, y + 42 * z, x - 4 * z, y + 84 * z, '#7b8894', 6 * z);
    pen.arrow(g, x + 84 * z, y + 40 * z, x + 84 * z, y - 6 * z, PUSH, 6 * z);
    pen.chip(g, '무게', x + 8 * z, y + 74 * z, small ? 13 : 16, {al: 'left', c: C.soft});
    pen.chip(g, '미는 힘', x + 78 * z, y - 26 * z, small ? 13 : 16, {c: PUSH, W: w});
    pen.chip(g, '16 T 전자석', x + bw + wd * .5, top + (small ? 16 : 28), small ? 13 : 16, {c: MAGT, W: w});
  };
  /* 카드의 검은 띠 */
  const stripe = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, z = small ? .52 : 1.05, cw = 330 * z, ch = 208 * z, x = A.x0 + (W - cw) / 2 - (small ? 0 : 20), y = A.y0 + H * .46 - ch / 2, t = still ? .5 : m.t;
    pen.fade(g, 0, 0, w, h, '#ece6f9', '#faf7fe'); veil(g, A, h);
    g.save(); g.shadowColor = 'rgba(50,30,90,.3)'; g.shadowBlur = 18 * z; g.shadowOffsetY = 6 * z; pen.box(g, x, y, cw, ch, 16 * z, '#4b7fc9'); g.restore();
    pen.fade(g, x + 2, y + ch * .72, cw - 4, ch * .2, '#5b90d8', '#5b90d8');
    g.fillStyle = '#272c33'; g.fillRect(x, y + ch * .13, cw, ch * .24);
    pen.box(g, x + 20 * z, y + ch * .48, cw * .58, 26 * z, 3, '#eef2f7'); pen.text(g, '1234', x + cw * .7, y + ch * .48 + 13 * z, small ? 13 : 17, {halo: 0, c: '#fff', al: 'left'});
    if (ui.stripe > 1) { const n = 14, bw = cw / n; for (let i = 0; i < n; i++) { g.save(); g.translate(x + bw * (i + .5), y + ch * .25); if ((i * 7) % 5 < 2) g.rotate(PI); pen.box(g, 0, -5 * z, bw * .36, 10 * z, 2, NP); pen.box(g, -bw * .36, -5 * z, bw * .36, 10 * z, 2, SP); g.restore(); } }
    pen.arrow(g, x + cw * .2, y - 14 * z, x + cw * (.55 + .1 * sin(t * 2)), y - 14 * z, C.soft, 5 * z);
    pen.chip(g, '검은 자기 띠', x + cw * .5, y + ch + (small ? 16 : 28), small ? 13 : 17, {W: w});
  };
  const uses = {
    k: '쓰임새', nick: '기억하는 철, 잊는 철',
    s: {c: 0, I: 40}, b: {c: 0, I: 40}, act: 'c', cols: '1.15fr 1.1fr 1.15fr', fork: 'p',
    n: {
      I: {i: 1, at: [0, 0], n: '코일의 전류', u: 'A', min: 0, max: 50, step: 5, x0: 0, c: AMP},
      c: {i: 1, at: [0, 1], n: '코일 속의 심', opts: CORE, short: ['연철', '합금'], c: '#7a5fa8'},
      p: {at: [1, 0], n: '심이 자석이 된 정도', u: '%', c: IN, f: core, e: s => (s.I >= M.SAT ? '모두 줄 섰어요' : `${tint(AMP, num(s.I) + ' A')}만큼 줄 서요`)},
      L: {at: [2, 0], n: '들 수 있는 고철', u: 't', d: 2, fmt: x => trim(x, 2), c: PUSH, f: load, e: () => '세기 2배면 4배로 들어요'},
      r: {at: [2, 1], n: '전류를 끊은 뒤', u: '%', c: REST, f: rest, fmt: x => trim(x, 1), tag: () => '', e: s => (round(s.c) ? '줄 선 채로 남아요' : '곧 흩어져요')},
    },
    l: [['I', 'p', '심을 줄 세워요'], ['p', 'L'], ['p', 'r'], ['c', 'r', '심이 무엇인지에 달렸어요']],
    touch(m) { m.t = CYC.down; },
    enter(m) { delete m.mem.lv; },
    steps: [
      {
        k: '예상', h: '전자석 심을 영구 자석용<br>합금으로 바꾸면 어떨까요?', p: '고철을 드는 기중기예요. 코일 속에는 연철 심이 있어요. 전류를 흘리면 자석이 되고, 끊으면 고철이 떨어져요.',
        s: {c: 0, I: 40}, show: [], fix: 1, ui: {cut: 1}, ask: ['더 많이 들 수 있다', '고철이 떨어지지 않는다', '아무 차이가 없다'],
        a: {
          h: '전류를 끊어도<br>고철이 안 떨어져요', show: ['r'], s: {c: 1, I: 40}, ui: {cut: 1},
          p: ['드는 무게는 같아요. 그런데 전류를 끊어도 자석으로 남아서 내려놓을 수가 없어요.', '맞아요. 자석으로 남으니 내려놓을 수가 없어요.', '전류가 흐를 때는 똑같아요. 전류를 끊는 순간 차이가 나요.'],
        },
        go: '왜 그럴까요?',
      },
      {
        k: '들기', h: '코일의 전류가<br>심을 줄 세워요', p: '코일에 전류가 흐르면 자기장이 생기고, 심 속의 구역이 한쪽으로 줄 서요. 40 A면 모두 줄 서서 고철 2 t을 들어요. 전류를 더 흘려도 더 세지지 않아요.',
        s: {c: 0, I: 40}, b: {c: 0, I: 40}, act: 'I', show: ['p', 'L'], lit: ['I', 'p', 'L'], fix: 1, ui: {load: 1},
      },
      {
        k: '놓기', h: '연철은 금방 잊어서<br>고철을 놓아줘요', p: '연철은 구역이 쉽게 돌아가고 쉽게 흩어져요. 전류를 끊으면 1%만 남아요. 켰다 껐다 하는 전자석과 변압기의 심에는 <b>잘 잊는 강자성체</b>를 써요.',
        s: {c: 0, I: 40}, show: ['p', 'L', 'r'], lit: ['c', 'p', 'r'], fix: 1, ui: {cut: 1},
      },
      {
        k: '기억', h: '하드디스크는<br>기억하는 자성체에 적어요', p: '원판을 덮은 자성체의 작은 구역마다 방향을 정해 0과 1을 적어요. 전원을 꺼도 방향이 남아요. 이런 곳에는 <b>잘 기억하는 강자성체</b>를 써요.',
        s: {c: 1, I: 40}, show: ['p', 'r'], lit: ['c', 'r'], fix: 1, ui: {disk: 1},
      },
      {
        k: '뜨기', h: '물은 반자성체라<br>개구리도 띄울 수 있어요', p: '몸속의 물이 자석에 약하게 밀려요. 1997년에 과학자들이 16 T 전자석 위에 산 개구리를 띄웠어요. 약한 반자성도 자기장이 아주 세면 무게를 버텨요.',
        s: {c: 1, I: 40}, show: ['p', 'r'], lit: [], fix: 1, ui: {frog: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.I < 2 ? '전류가 없으면<br>고철을 못 들어요' : round(s.c) ? `${trim(load(s), 2)} t을 들지만<br>전류를 끊어도 안 떨어져요` : `${trim(load(s), 2)} t을 들고<br>전류를 끊으면 놓아요`), p: '전류와 심을 바꿔 보세요. 드는 무게는 전류가, 놓아주는지는 심이 정해요. 무게는 모형으로 계산한 값이에요.',
        s: {c: 0, I: 20}, b: {c: 0, I: 40}, act: 'I', ui: {load: 1, cut: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '카드의 검은 띠에는<br>어떤 물질이 발라져 있을까요?', p: '긁어서 쓰는 카드는 번호를 검은 띠에 자석의 방향으로 적어 둬요.',
            s: {c: 1, I: 40}, b: {c: 1, I: 40}, show: [], lit: [], keep: 1, fix: 1, ui: {stripe: 1}, after: {stripe: 2}, ask: ['잘 잊는 강자성체', '잘 기억하는 강자성체', '상자성체', '반자성체'], ok: 1,
            yes: '맞았어요. 기억해야 해요', yp: '한 번 적은 방향이 몇 해 동안 남아야 하니 잘 기억하는 강자성체를 발라요. 그래서 센 자석 곁에 두면 방향이 바뀌어 못 쓰게 돼요.',
            why: ['적은 번호가 금방 사라져요.', '', '자석을 치우면 곧바로 흩어져서 번호가 남지 않아요.', '자석이 있을 때만 약하게 반응하고 남는 것이 없어요.'],
          },
          {
            h: '고철을 딱 0.5 t만<br>들어 보세요', p: '40 A에서 2 t을 들어요. 전류를 얼마로 하면 될까요?',
            s: {c: 0, I: 40}, b: {c: 0, I: 40}, act: 'I', show: ['p'], fix: ['c'], ui: {wait: 1}, btn: '들기', throw: m => { m.t = 0; return CYC.down + CYC.on + CYC.up + .3; }, after: {load: 1, wait: 0},
            ok: ({s}) => s.I === 20, yes: '맞았어요. 20 A예요', yp: '전류가 절반이면 심도 절반만 자석이 돼요. 고철도 그만큼 약한 자석이 되니 드는 무게는 절반의 절반, 4분의 1이에요.',
            no: ({s}) => `${trim(load(s), 2)} t을 들었어요. ${load(s) > .5 ? '전류를 줄여 보세요.' : '전류를 늘려 보세요.'}`,
          },
          {
            h: '클립통의 자석 고리와 변압기 심,<br>무엇이 달라야 할까요?', p: '클립통의 자석은 언제나 클립을 붙잡아요. 변압기의 심은 1초에 120번 방향을 바꿔요.',
            s: {c: 0, I: 40}, b: {c: 0, I: 40}, show: ['p', 'r'], fix: 1, ui: {cut: 1}, ask: ['둘 다 잘 기억해야 한다', '고리는 기억하고 심은 잊어야 한다', '고리는 잊고 심은 기억해야 한다'], ok: 1,
            yes: '맞았어요. 쓰임이 반대예요', yp: '클립통은 전류 없이도 자석이어야 해요. 변압기 심은 방향을 쉽게 바꿔야 하니 앞 방향을 기억하면 에너지를 열로 잃어요.',
            why: ['심이 앞 방향을 기억하면 바꿀 때마다 에너지가 더 들어요.', '', '고리가 잊어버리면 클립을 놓쳐요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; if (ui.disk) disk(g, w, h, m); else if (ui.frog) frog(g, w, h, m); else if (ui.stripe) stripe(g, w, h, m); else crane(g, w, h, m); },
  };
  Flow.add('P24-01', {parts: [kinds, uses]});
})();
