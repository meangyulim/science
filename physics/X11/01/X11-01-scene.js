/* X11-01 극좌표의 운동: 레이더 위를 곧게 지나가는 비행기, 도는 막대에 끼운 구슬. 계산은 X11-01-model.js
   레이더 쪽으로 난 r 방향과 그 옆(θ) 방향은 물체와 함께 돈다. 힘이 없어도 r 이 변하는 빠르기는 바뀐다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X11_01;
  const {min, max, abs, round, floor, PI, sin, cos, hypot, atan2, exp, log, sqrt} = Math, DEG = PI / 180;
  const RC = C.blue, TC = C.orange, TT = C.orangeT, VC = C.ink, RED = C.red, PL = C.plum, GREY = '#66747f', GO = C.green;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지난다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, a = 0, b = 2 * PI, dash) => { if (r <= 0) return; g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,55,85,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.95)'); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  /* 흰 테두리를 두른 화살표 */
  const shot = (g, a, b, c, d, col, w) => { if (hypot(c - a, d - b) < 3) return; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 6; pen.arrow(g, a, b, c, d, col, w); pen.arrow(g, a, b, c, d, col, w); g.restore(); };

  /* 점 찍은 글자(ṙ, θ̈): 한글 글꼴에는 없어서 점을 따로 찍는다. 글 속에는 r̈ 처럼 글자 뒤에 점 부호를 붙여 적는다 */
  const RD = 'r\u0307', RDD = 'r\u0308', TD = 'θ\u0307', TDD = 'θ\u0308', bare = t => t.replace(/[\u0307\u0308]/g, '');
  const dots = (g, t, x, y, px, c) => {
    let s = '';
    g.fillStyle = c;
    for (const q of t) {
      if (q === '\u0307' || q === '\u0308') {
        const b = s.slice(-1), e = x + g.measureText(s).width - g.measureText(b).width / 2 + (b === 'r' ? px * .03 : 0), v = y - px * (b === 'r' ? .33 : .5), k = px * .07;
        for (const d of q === '\u0307' ? [0] : [-1.75, 1.75]) { g.beginPath(); g.arc(e + d * k, v, k, 0, 7); g.fill(); }
      } else s += q;
    }
  };
  const text = (g, t, x, y, px, o = {}) => { const w = pen.text(g, bare(t), x, y, px, o); g.textAlign = 'left'; dots(g, t, o.al === 'left' ? x : o.al === 'right' ? x - w : x - w / 2, y, px, o.c || C.ink); return w; };
  const chip = (g, t, x, y, px, o = {}) => { const q = pen.chip(g, bare(t), x, y, px, o); dots(g, t, q.x + px * .55, y + .5, px, o.c || C.ink); return q; };
  const H = t => t.replace(/(.)([\u0307\u0308])/g, (_, a, d) => `<span style="position:relative">${a}<span aria-hidden="true" style="position:absolute;left:50%;top:${a === 'r' ? '.36em' : '.17em'};width:.14em;height:.14em;border-radius:50%;background:currentColor;margin-left:${d === '\u0307' ? '-.05em' : '-.18em;box-shadow:.25em 0 0 currentColor'}"></span></span>`);

  /* ══ 1. 레이더: 비행기는 왼쪽에서 오른쪽으로, θ 는 왼쪽 지평선에서 잰다 ══ */
  const P = s => M.polar(s.v, s.d, s.x), FAST = 12, FAR = 7, NEAR = 6.2;
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, gy = h - (small ? 20 : 44), oy = gy - (small ? 10 : 24), top = A.y0 + (small ? 0 : 8), TH = small ? 74 : 130, z = min(W / 15.2, (oy - top - TH - (small ? 23 : 48)) / 4), ox = A.x0 + W * .5;
    return {W, gy, ox, oy, top, TH, z, X: x => ox + x * z, Y: d => oy - d * z, jet: small ? 46 : 88, x0: max(A.x0 + 6, ox - 7.45 * z), x1: min(w - 6, ox + 7.45 * z), k: small ? .19 : .36};
  };
  /* 지나가는 때: x 는 비행기의 자리, a 는 보이는 정도, hold 면 s.x 에서 잠깐 멈춘 화면 */
  const flight = (m, o = {}) => {
    const {s} = m, V = s.v / 1000 * FAST, T1 = (s.x + FAR) / V, H0 = o.hold || 0, T2 = 2 * FAR / V, all = T2 + H0 + 1.1;
    if (still || m.mem.own) return {x: s.x, a: 1, on: 1, done: 0, b: 0};
    const t = o.once ? min(m.t, all - .02) : m.t % all, on = H0 && t >= T1 && t < T1 + H0, u = t < T1 ? t : on ? T1 : t - H0, x = min(FAR, -FAR + V * min(u, T2)), e = max(0, u - T2);
    return {x, a: clamp(min((x + FAR) * 2.4 + .25, (FAR - x) * 2.4 + (e ? 0 : .25)), 0, 1), on, done: e > 0, b: ease(e / 1), q: on ? t - T1 : 0};
  };
  const land = (g, w, h, m, G) => {
    const {A, small} = m, {gy, W} = G, u = small ? .5 : 1, X = k => A.x0 + W * k, dr = still ? 0 : (m.t * 4) % 40;
    pen.fade(g, 0, 0, w, max(1, gy), '#cbdff5', '#eaf3fb', '#fdf6ea');
    for (const [x, y, r] of [[.13, .42, 1], [.52, .3, 1.25], [.86, .5, .9]]) { const cx = X(x) + dr * u * .3, cy = A.y0 + (gy - A.y0) * y; oval(g, cx, cy, 52 * r * u, 9 * r * u, 'rgba(255,255,255,.75)'); oval(g, cx + 16 * u, cy - 7 * u, 28 * r * u, 11 * r * u, 'rgba(255,255,255,.75)'); }
    pen.area(g, [[0, gy], [A.x0, gy - 22 * u], [X(.14), gy - 46 * u], [X(.32), gy - 20 * u], [X(.5), gy - 34 * u], [X(.7), gy - 14 * u], [X(.88), gy - 50 * u], [w, gy - 26 * u], [w, gy]], '#d3e2d6');
    pen.area(g, [[0, gy], [A.x0, gy - 8 * u], [X(.24), gy - 20 * u], [X(.45), gy - 6 * u], [X(.76), gy - 22 * u], [w, gy - 9 * u], [w, gy]], '#bfd6c0');
    pen.fade(g, 0, gy, w, max(1, h - gy), '#a9c98f', '#94b97c');
    pen.box(g, 0, gy, w, small ? 2 : 3, 0, '#86aa70');
    veil(g, m, h, '249,252,254');
  };
  /* 접시 레이더. a 는 땅에서 잰 올려본각 */
  const dish = (g, m, G, a) => {
    const {small} = m, {ox, oy, gy} = G, u = small ? .46 : 1;
    g.save(); g.translate(ox, gy); g.scale(u, u);
    pen.area(g, [[-26, 0], [26, 0], [20, -9], [-20, -9]], '#8793a0');
    pen.area(g, [[-11, -8], [11, -8], [6, -24], [-6, -24]], '#a9b4bf');
    g.restore();
    g.save(); g.translate(ox, oy); g.rotate(-a); g.scale(u, u);
    pen.line(g, [[2, -17], [27, 0], [2, 17]], '#75828f', 2);
    g.beginPath(); g.moveTo(9, -27); g.quadraticCurveTo(-17, 0, 9, 27); g.quadraticCurveTo(-6, 0, 9, -27); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#7b8894'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke();
    pen.dot(g, 27, 0, 4.2, RED); pen.dot(g, -3, 0, 6, '#5f6d7a');
    g.restore();
  };
  /* 여객기: 길이 1, 오른쪽을 본다. nose 면 (x, y) 가 코 끝 */
  const jet = (g, x, y, L, o = {}) => {
    g.save(); g.globalAlpha *= o.a ?? 1; g.translate(x - (o.nose ? L * .5 : 0), y); g.scale(L, L);
    pen.area(g, [[-.4, -.03], [-.54, -.2], [-.46, -.2], [-.27, -.045]], '#2f6fc0');
    g.beginPath(); g.moveTo(-.52, -.052); g.lineTo(.28, -.062); g.quadraticCurveTo(.44, -.055, .5, 0); g.quadraticCurveTo(.45, .05, .28, .058); g.lineTo(-.24, .058); g.quadraticCurveTo(-.42, .036, -.52, -.03); g.closePath();
    g.fillStyle = '#fbfcfd'; g.fill(); g.strokeStyle = '#8b9aa8'; g.lineWidth = .012; g.lineJoin = 'round'; g.stroke();
    pen.line(g, [[-.4, .008], [.42, .012]], '#2f6fc0', .02);
    for (let i = 0; i < 11; i++) pen.dot(g, -.3 + i * .054, -.022, .011, '#6d8296');
    pen.area(g, [[.36, -.05], [.42, -.045], [.455, -.018], [.37, -.02]], '#47627b');
    pen.area(g, [[-.5, -.035], [-.6, .005], [-.53, .012], [-.38, -.018]], '#c3ced8');
    pen.box(g, -.03, .07, .13, .055, .025, '#5f7386');
    pen.area(g, [[.1, .022], [-.13, .15], [-.21, .15], [-.1, .022]], '#b4c2cf');
    g.restore();
  };
  /* 빔: 부채꼴과 오가는 전파 */
  const beam = (g, m, G, bx, by, a = 1, col = '47,127,208') => {
    const {ox, oy} = G, L = hypot(bx - ox, by - oy), q = atan2(by - oy, bx - ox), e = .028, p = still ? .6 : (m.t * .9) % 1;
    if (L < 8) return;
    const s = g.createRadialGradient(ox, oy, 0, ox, oy, L); s.addColorStop(0, `rgba(${col},${.36 * a})`); s.addColorStop(1, `rgba(${col},${.12 * a})`);
    pen.area(g, [[ox, oy], [ox + cos(q - e) * L, oy + sin(q - e) * L], [ox + cos(q + e) * L, oy + sin(q + e) * L]], s);
    pen.line(g, [[ox, oy], [bx, by]], `rgba(${col},${.6 * a})`, m.small ? 1.4 : 2);
    for (const k of [p, (p + .5) % 1]) ring(g, ox, oy, L * k, `rgba(${col},${.55 * a * min(1, k * 6, (1 - k) * 6)})`, m.small ? 1.6 : 2.6, q - .07, q + .07);
  };
  /* 지나온 자리: 4초마다 한 점 */
  const trail = (g, m, G, x) => {
    const {s, small} = m, e = s.v * 4 / 1000;
    pen.line(g, [[G.X(-FAR), G.Y(s.d)], [G.X(FAR), G.Y(s.d)]], 'rgba(60,80,100,.22)', small ? 1.2 : 1.8, [3, 5]);
    for (let k = -floor(FAR / e); k * e <= x + 1e-6 && k * e <= FAR; k++) pen.dot(g, G.X(k * e), G.Y(s.d), small ? 1.9 : 3.2, 'rgba(50,70,92,.6)');
  };
  /* 두 방향의 단위 화살표가 가리키는 쪽(화면) */
  const dirs = (s, x) => { const r = hypot(x, s.d), c = x / r, n = s.d / r; return {r: [c, -n], t: [n, c]}; };
  const note = (g, m, t) => pen.text(g, t, m.w - (m.small ? 8 : 20), m.h - (m.small ? 10 : 21), m.small ? 13 : 14.5, {al: 'right', c: '#3c5230', halo: 0, w: 500});

  /* 비행기의 때와 나란히 놓은 그래프: 가로가 비행기의 자리와 같다 */
  const graph = (g, m, G, x, o) => {
    const {s, small} = m, y0 = G.top, y1 = G.Y(s.d) - (o.gap || (small ? 24 : 46)), px = small ? 13 : 15, X = G.X, Y = v => y1 - (small ? 7 : 12) - (v - o.lo) / (o.hi - o.lo) * (y1 - y0 - (small ? 12 : 24));
    card(g, G.x0, y0, G.x1 - G.x0, y1 - y0, small ? 9 : 12);
    for (const [v, t] of o.tick) { pen.line(g, [[X(-FAR), Y(v)], [X(FAR), Y(v)]], v ? '#e6ecf2' : '#b9c4ce', 1.3); text(g, t, G.x1 - (small ? 5 : 10), Y(v), px, {al: 'right', c: C.soft, halo: 4}); }
    const N = 90, on = o.all || still ? FAR : x;
    for (const {f, c, w, dash, full} of o.f) { const p = []; for (let i = 0; i <= N; i++) { const q = -FAR + 2 * FAR * i / N; if (!full && q > on) break; p.push([X(q), Y(f(q))]); } if (!full && on < FAR) p.push([X(on), Y(f(on))]); if (p.length > 1) pen.line(g, p, c, w || (small ? 2.6 : 4), dash); }
    if (!o.quiet) for (const {f, c, full} of o.f) if (!full) { pen.dot(g, X(x), Y(f(x)), small ? 4.4 : 7, '#fff'); pen.dot(g, X(x), Y(f(x)), small ? 3.2 : 5, c); }
    for (const [t, q, v, c, al] of o.name || []) text(g, t, X(q), Y(v), px, {c, w: 600, al: al || 'left'});
    if (o.time) pen.text(g, '시간 →', X(-FAR), y1 - (small ? 11 : 17), px, {al: 'left', c: C.soft, halo: 4});
    pen.line(g, [[X(x), y1 + 2], [X(x), G.Y(s.d) - (small ? 11 : 20)]], 'rgba(60,80,100,.4)', 1.3, [3, 4]);
    return Y;
  };
  /* 네 항의 막대: r 쪽 둘, 옆쪽 둘 */
  const terms = (g, m, G, p, full, o = {}) => {
    const {small} = m, x0 = G.x0, W = G.x1 - G.x0, y0 = G.top, hh = small ? 74 : 130, px = small ? 13 : 15.5, rh = small ? 16.6 : 27, cx = x0 + W * (small ? .57 : .56), half = W * (small ? .25 : .27);
    card(g, x0, y0, W, hh, small ? 9 : 12);
    const L = [[RDD, p.rdd, RC, RC], [`−r${TD}²`, -p.cf, RED, RED], [`r${TDD}`, p.rthdd, TC, TT], [`2${RD}${TD}`, p.co, PL, PL]], Yr = i => y0 + (small ? 11 : 19) + i * rh + (i > 1 ? (small ? 3 : 10) : 0);
    for (const j of [0, 1]) { const a = Yr(j * 2) - rh * .5, b = Yr(j * 2 + 1) + rh * .5; pen.box(g, x0 + (small ? 4 : 8), a, W - (small ? 8 : 16), b - a, 6, j ? 'rgba(224,112,28,.07)' : 'rgba(35,96,196,.07)'); }
    L.forEach(([t, v, c, tc], i) => {
      const y = Yr(i), l = clamp(v / full, -1, 1) * half, e = small ? 10 : 17;
      if (!small) pen.text(g, i % 2 ? '' : i ? 'θ 쪽' : 'r 쪽', x0 + 18, y + rh / 2, px, {al: 'left', halo: 0, c: C.soft});
      text(g, t, x0 + (small ? 10 : 76), y, px, {al: 'left', halo: 0, c: tc, w: 600});
      pen.text(g, num(v, 1), x0 + (small ? 88 : 196), y, px, {al: 'right', halo: 0, c: tc, w: 600});
      if (abs(l) > .5) pen.box(g, min(cx, cx + l), y - e / 2, abs(l), e, 2.5, c);
    });
    pen.line(g, [[cx, y0 + 5], [cx, y0 + hh - 5]], '#93a0ab', small ? 1.4 : 2);
    if (o.sum !== 0) for (const j of [0, 1]) pen.text(g, small ? '합 0' : '더하면 0', x0 + W - (small ? 8 : 18), Yr(j * 2) + rh / 2, px, {al: 'right', halo: 0, c: C.ink, w: 600});
  };
  /* 비행기에 붙은 속도와 두 조각 */
  const split = (g, m, G, x, o = {}) => {
    const {s, small, fs, w} = m, p = M.polar(s.v, s.d, x), d = dirs(s, x), X = G.X(x), Y = G.Y(s.d), k = G.k * (o.k || 1), aw = small ? 3.6 : 6, a = [X + d.r[0] * p.rd * k, Y + d.r[1] * p.rd * k], b = [X + d.t[0] * p.vt * k, Y + d.t[1] * p.vt * k], e = [X + s.v * k, Y];
    pen.line(g, [a, e, b], 'rgba(80,95,110,.55)', 1.4, [4, 4]);
    shot(g, X, Y, ...e, VC, aw); shot(g, X, Y, ...a, RC, aw); shot(g, X, Y, ...b, TC, aw);
    if (o.tag) {
      const q = small ? 11 : 17, low = o.card ? G.top + G.TH + (small ? 14 : 19) : 0, tight = small && low > Y - 26;
      if (tight) chip(g, num(p.rd), e[0] + 4, Y - 1, fs, {al: 'left', c: RC, W: w});
      if (!o.nov && !tight) pen.chip(g, `${num(s.v)}`, e[0] + (small ? 4 : 8), e[1], fs, {al: 'left', c: VC, W: w});
      if (abs(p.rd) * k > 14 && !tight) chip(g, o.sym ? `${RD} = ${num(p.rd)}` : num(p.rd), a[0] + (d.r[0] * p.rd > 0 ? 1 : -1) * q * .5, max(a[1] - (small ? 6 : 8), low), fs, {c: RC, W: w, al: d.r[0] * p.rd > 0 ? 'left' : 'right'});
      if (p.vt * k > 14) chip(g, num(p.vt), b[0] + (x === 0 ? 0 : q * .5), b[1] + (x === 0 ? q * 1.6 : x < 0 ? -4 : 6), fs, {al: x === 0 ? 'center' : 'left', c: TT, W: w});
    }
    return p;
  };

  const radar = {
    k: '레이더', nick: '레이더 속 비행기', s: {v: 250, d: 3, x: 4}, b: {v: 250, d: 3, x: 4}, act: 'v', cols: '1.05fr 1.1fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '비행기의 속력', u: 'm/s', min: 100, max: 300, step: 50, x0: 0, c: GREY},
      d: {i: 1, at: [0, 1], n: '가장 가까운 거리', u: 'km', fmt: x => trim(x), min: 2, max: 4, step: .5, x0: 2, c: GO},
      rd: {at: [1, 0], n: H(`${RD} 멀어지는 빠르기`), u: 'm/s', c: RC, lo: s => (s.x < 0 ? -320 : 0), hi: s => (s.x < 0 ? 0 : 320), f: s => P(s).rd, e: s => `${tint(GREY, num(s.v))} × ${trim(s.x)} ÷ ${trim(P(s).r, 2)}`},
      vt: {at: [1, 1], n: H(`r${TD} 옆으로 빠르기`), u: 'm/s', c: TC, t: TT, f: s => P(s).vt, e: s => `${tint(GREY, num(s.v))} × ${tint(GO, trim(s.d))} ÷ ${trim(P(s).r, 2)}`},
      rr: {at: [2, 0], n: H(`r 쪽 ${RDD}`), u: 'm/s²', d: 1, c: RC, f: s => P(s).rdd, e: s => `${tint(TT, num(P(s).vt))}² ÷ ${num(P(s).R)}`},
      tt: {at: [2, 1], n: H(`θ 쪽 r${TDD}`), u: 'm/s²', d: 1, c: PL, lo: s => (s.x < 0 ? 0 : -32), hi: s => (s.x > 0 ? 0 : 32), f: s => P(s).rthdd, e: s => `−2 × ${tint(RC, num(P(s).rd))} × ${trim(P(s).td, 3)}`},
    },
    l: [['v', 'rd', '같은 속도를 둘로 나눠요'], ['v', 'vt'], ['d', 'rd'], ['d', 'vt', '가까울수록 옆쪽이 커요'], ['vt', 'rr', '빔이 도는 만큼 바뀌어요'], ['rd', 'tt'], ['vt', 'tt']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; m.t = 0; },
    steps: [
      {
        k: '예상', h: '레이더에 찍히는 거리는<br>어떻게 변할까요?', p: '비행기가 250 m/s로 곧고 고르게 지나가요. 레이더는 <b>거리 r</b>과 <b>방향 θ</b>만 알아요. 거리를 시간에 따라 그리면 셋 가운데 어느 모양일까요?',
        s: {v: 250, d: 3, x: 4}, show: [], fix: 1, ui: {ask: 1}, ask: ['가: 고르게 줄다 고르게 는다', '나: 가까울 때 천천히 변한다', '다: 고르게 날면 거리도 그대로다'],
        a: {h: '가까이 올수록 천천히 줄다가<br>다시 늘어나요', show: ['rd'], ui: {r: 1}, p: ['멀리 있을 때는 거의 그래요. 그런데 바로 위 근처에서는 옆으로 지나갈 뿐이라 거리가 잘 변하지 않아요.', '맞아요. 4초마다 찍은 점은 간격이 똑같은데 거리는 들쭉날쭉 변해요. 왜 그런지 볼까요?', '속력은 그대로지만 레이더까지의 거리는 달라져요. 가장 가까울 때가 3 km예요.']},
        go: '왜 들쭉날쭉할까요?',
      },
      {
        k: '두 쪽', h: '레이더의 두 방향은<br>비행기와 함께 돌아요', p: '빔을 따라 멀어지는 쪽이 <b>r 쪽</b>, 빔이 돌아가는 쪽이 <b>θ 쪽</b>이에요. 둘은 언제나 직각이지만 가로세로 축과 달리 가리키는 곳이 계속 바뀌어요.',
        s: {v: 250, d: 3, x: 4}, show: [], lit: ['v', 'd'], fix: 1, ui: {axes: 1},
      },
      {
        k: '0.1초', h: '0.1초에 간 25 m를<br>두 쪽으로 나눠요', p: H(`빔 쪽으로 20 m, 옆으로 15 m예요. 옆으로 간 15 m는 5 km 떨어진 곳에서 빔이 0.003 rad 돈 길이지요. 0.1초로 나누면 <b>${RD} = 200, r${TD} = 150 m/s</b>예요.`),
        s: {v: 250, d: 3, x: 4}, show: ['rd', 'vt'], lit: ['v', 'd', 'rd', 'vt'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '몫', h: '속도는 그대로인데<br>두 조각의 몫이 바뀌어요', p: '멀리서 다가올 때는 거의 모두 r 쪽이고, 바로 위에서는 모두 옆쪽이에요. 멈춘 화면에서는 200과 150이에요. 어디서든 제곱해서 더하면 250²이에요.',
        s: {v: 250, d: 3, x: 4}, show: ['rd', 'vt'], lit: ['v', 'd', 'rd', 'vt'], fix: 1, ui: {share: 1},
      },
      {
        k: '도는 자', h: '비행기는 그대로인데<br>재는 자가 돌아요', p: H(`빔은 1초에 0.03 rad 돌아요. 그동안 r 쪽은 옆 조각에서 150 × 0.03 = 4.5 m/s를 넘겨받아요. 미는 힘이 없어도 <b>${RDD}은 0이 아니에요.</b>`),
        s: {v: 250, d: 3, x: 4}, show: ['rd', 'vt', 'rr'], lit: ['vt', 'rr', 'rd'], fix: 1, ui: {turn: 1},
      },
      {
        k: '더하면 0', h: '자가 돌아서 생긴 몫을 빼면<br>진짜 가속도 0이 나와요', p: H(`r 쪽은 ${RDD} − r${TD}² = 4.5 − 4.5, 옆쪽은 r${TDD} + 2${RD}${TD} = −12 + 12예요. 비행기가 어디에 있든 두 줄 모두 0이에요. 곧게 고르게 날고 있으니까요.`),
        s: {v: 250, d: 3, x: 4}, fix: 1, ui: {bars: 21, v: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.x === 0 ? '바로 위에서는 속도가<br>모두 옆쪽이에요' : H(`${s.x < 0 ? '다가올' : '멀어질'} 때 ${RD} = ${num(P(s).rd)},<br>r${TD} = ${num(P(s).vt)} m/s예요`)), p: H(`비행기를 좌우로 끌어 보세요. 가까이서 빠르게 지날수록 막대가 길어지지만 합은 늘 0이에요. <b>a<sub>r</sub> = ${RDD} − r${TD}²</b>, <b>a<sub>θ</sub> = r${TDD} + 2${RD}${TD}</b>`),
        s: {v: 250, d: 2.5, x: 2}, b: {v: 250, d: 3, x: 2}, act: 'd', ui: {bars: 45, v: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: H(`빔이 도는 빠르기 ${TD}은<br>1초에 얼마씩 변할까요?`), p: H(`비행기는 곧고 고르게 날아요. 지금 r = 5 km, ${RD} = 150 m/s, ${TD} = 0.04 rad/s예요. ${TDD}을 구해 보세요.`),
            s: {v: 250, d: 4, x: 3}, b: {v: 250, d: 4, x: 3}, show: [], lit: [], fix: 1, ui: {quiz: 1}, after: {quiz: 0, bars: 21, v: 1}, ask: ['0 rad/s²', '−0.0012 rad/s²', '−0.0024 rad/s²'], ok: 2,
            yes: '맞았어요. −0.0024 rad/s²예요', yp: H(`옆쪽 가속도가 0이니 r${TDD} = −2${RD}${TD} = −2 × 150 × 0.04 = −12 m/s²예요. 5000 m로 나누면 −0.0024 rad/s²예요.`),
            why: ['비행기의 가속도는 0이지만 빔은 바로 위를 지난 뒤로 점점 천천히 돌아요.', H(`2를 빠뜨린 값이에요. 멀어지는 속도의 방향이 도는 몫과, 멀어져서 r${TD}이 달라지는 몫이 하나씩 있어요.`), ''],
          },
          {
            h: H(`바로 위를 지나는 순간<br>${RD}은 0이에요. ${RDD}은요?`), p: '거리가 줄다가 늘기 시작하는 바로 그 순간이에요. 비행기는 250 m/s로 곧게 날고 있어요.',
            s: {v: 250, d: 3, x: 0}, b: {v: 250, d: 3, x: 0}, show: [], lit: [], fix: 1, ui: {top: 1}, after: {top: 2}, then: m => { m.t = 0; }, ask: ['0이다', '가장 크다', '음수다'], ok: 1,
            yes: '맞았어요. 이때 가장 커요', yp: H(`${RD}은 −에서 +로 넘어가는 중이라 이 순간 가장 빨리 변해요. ${RDD} = r${TD}² = 250² ÷ 3000 ≈ 20.8 m/s²예요.`),
            why: ['위로 던진 공도 꼭대기에서 속도는 0이지만 가속도는 0이 아니에요.', '', H(`${RD}은 다가올 때 −, 멀어질 때 +예요. 그 사이에는 커지고 있을까요, 작아지고 있을까요?`)],
          },
          {
            h: '빔이 놓치지 않을 만큼만<br>가까이 지나가게 하세요', p: '이 빔은 1초에 0.08 rad까지만 돌 수 있어요. 비행기는 200 m/s로 날아요. 따라갈 수 있는 가장 가까운 거리를 찾아보세요.',
            s: {v: 200, d: 4, x: 0}, b: {v: 200, d: 4, x: 0}, act: 'd', show: [], fix: ['v'], ui: {lag: 1, wait: 1}, btn: '날려 보내기', throw: m => { m.mem.own = 0; return (NEAR + FAR) / (m.s.v / 1000 * FAST) + .3; }, after: {wait: 2}, then: m => { m.t = 0; m.mem.own = 0; },
            ok: m => m.s.d === 2.5, yes: '맞았어요. 2.5 km예요', yp: H(`바로 위에서는 속도가 모두 옆쪽이라 ${TD} = v ÷ d로 가장 빨리 돌아요. 200 ÷ d = 0.08에서 d = 2500 m예요.`),
            no: ({s}) => (s.d < 2.5 ? `바로 위에서 200 ÷ ${num(s.d * 1000)} = ${trim(M.spin(s.v, s.d), 3)} rad/s로 돌아야 해서 놓쳤어요. 조금 더 멀리 지나가게 하세요.` : `놓치지 않았어요. 바로 위에서 ${trim(M.spin(s.v, s.d), 3)} rad/s면 되니 조금 더 가까이 지나가도 돼요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'x', x: G.X(m.mem.own || still ? m.s.x : m.mem.x ?? m.s.x), y: G.Y(m.s.d), r: 44}]; },
    pull(m, id, x) { const G = geo(m); m.mem.own = 1; m.set({x: clamp(round((x - G.ox) / G.z * 2) / 2, -5, 5)}); },
    draw(g, w, h, m) {
      const {ui, s, small, fs} = m, G = geo(m);
      if (ui.zoom) return zoom(g, w, h, m, G);
      land(g, w, h, m, G);
      if (ui.turn) return turn(g, w, h, m, G);
      if (ui.lag) return lag(g, w, h, m, G);
      const F = flight(m, {hold: ui.ask || ui.r || ui.axes ? 0 : 3.4}), x = F.x, X = G.X(x), Y = G.Y(s.d), el = atan2(s.d, F.done ? mix(FAR, -FAR, F.b) : x), p = M.polar(s.v, s.d, x);
      m.mem.x = x;
      if (!F.done) beam(g, m, G, X, Y, F.a);
      trail(g, m, G, F.done ? FAR : x);
      dish(g, m, G, el);
      if (ui.axes) axes(g, m, G, x, F);
      g.save(); g.globalAlpha = F.done ? 0 : F.a; jet(g, X, Y, G.jet); g.restore();
      if (ui.ask || ui.r) {
        const lo = s.d - .55, r0 = hypot(FAR, s.d), r = q => hypot(q, s.d), V = q => s.d + (r0 - s.d) * abs(q) / FAR, T = [[3, '3'], [6, small ? '6' : '6 km']];
        if (ui.ask) graph(g, m, G, x, {lo, hi: r0 + .3, tick: T, time: 1, all: 1, quiet: 1, f: [{f: V, c: '#8b97a2', dash: [7, 5], w: small ? 2 : 3, full: 1}, {f: r, c: '#8b97a2', dash: [7, 5], w: small ? 2 : 3, full: 1}, {f: () => 4.6, c: '#8b97a2', dash: [7, 5], w: small ? 2 : 3, full: 1}], name: [['가', -2.6, V(2.6) + (small ? 1 : .62), C.ink, 'center'], ['나', 3.3, r(3.3) - (small ? 1 : .66), C.ink, 'center'], ['다', 0, 4.6 + (small ? .8 : .52), C.ink, 'center']]});
        else graph(g, m, G, x, {lo, hi: r0 + .3, tick: T, time: 1, f: [{f: V, c: 'rgba(120,132,145,.6)', dash: [6, 5], w: small ? 1.6 : 2.2, full: 1}, {f: r, c: RC}], name: [['거리 r', small ? -4.3 : -4.7, r0 - .35, RC]]});
        if (!F.done && ui.r) pen.chip(g, `r ${num(p.r, 1)} km`, mix(G.ox, X, .5) + (x < 0 ? -1 : 1) * (small ? 8 : 14), mix(G.oy, Y, .5), fs, {c: RC, al: x < 0 ? 'right' : 'left', W: w});
      }
      if (ui.share) graph(g, m, G, x, {lo: -270, hi: 275, gap: small ? 49 : 74, tick: [[0, '0'], [250, '250'], ...(small ? [] : [[-250, '−250']])], f: [{f: q => M.polar(s.v, s.d, q).rd, c: RC}, {f: q => M.polar(s.v, s.d, q).vt, c: TC}], name: [[small ? RD : `멀어지는 ${RD}`, small ? 1.7 : 1.2, small ? 40 : -60, RC], [small ? `r${TD}` : `옆으로 r${TD}`, small ? -3.4 : -2.6, small ? 60 : 70, TT, 'right']]});
      if (ui.bars) terms(g, m, G, p, ui.bars);
      if (ui.quiz && F.on) { chip(g, 'r = 5 km', mix(G.ox, X, .45) + (small ? 8 : 14), mix(G.oy, Y, .45), fs, {al: 'left', c: C.ink, W: w}); chip(g, `${TD} = 0.04 rad/s`, G.ox - (small ? 14 : 34), G.oy - (small ? 14 : 26), fs, {al: 'right', c: TT, W: w}); }
      if (ui.top) {
        if (ui.top === 2) graph(g, m, G, x, {lo: -1.5, hi: 24, tick: [[0, '0'], [20, small ? '20' : '20 m/s²']], f: [{f: q => M.polar(s.v, s.d, q).rdd, c: RC}], name: [[RDD, small ? -2.2 : -1.9, 14, RC, 'right']]});
        if (F.on) { chip(g, `${RD} = 0`, X + (small ? 30 : 62), Y + (small ? 24 : 40), fs, {al: 'left', c: RC, W: w}); if (ui.top === 1) chip(g, `${RDD} = ?`, X - (small ? 30 : 62), Y + (small ? 24 : 40), fs, {al: 'right', c: C.ink}); }
      }
      if ((ui.share || ui.v || ui.quiz || (ui.top && F.on)) && !F.done && F.a > .9) split(g, m, G, x, {tag: F.on && !ui.top, nov: ui.quiz, sym: ui.quiz, card: ui.bars});
      if (F.on && !m.mem.own && !still) pen.text(g, small ? '잠깐 멈춤' : '잠깐 멈춘 화면', G.x0 + (small ? 2 : 6), h - (small ? 10 : 21), small ? 13 : 14.5, {al: 'left', c: '#3c5230', halo: 0, w: 500});
      if (!m.mem.own && !still) note(g, m, `${FAST}배 빠르게`);
      if (ui.k) pen.knob(g, X, Y, VC, 'x', m.hot || m.hold, small ? 11 : 13);
    },
  };

  /* 함께 도는 두 화살표와, 한곳에 모은 모습 */
  const axes = (g, m, G, x, F) => {
    const {s, small, fs, w} = m, L = small ? 31 : 64, aw = small ? 3.6 : 6, Y = G.Y(s.d), c = [G.X(-6.1) + (small ? 4 : 0), G.top + (small ? 28 : 62)], q = small ? 23 : 52;
    for (let k = -4; k <= 4; k += 2) if (F.done || k < x - .15) { const d = dirs(s, k); g.globalAlpha = .3; pen.arrow(g, G.X(k), Y, G.X(k) + d.r[0] * L, Y + d.r[1] * L, RC, aw * .8); pen.arrow(g, G.X(k), Y, G.X(k) + d.t[0] * L, Y + d.t[1] * L, TC, aw * .8); g.globalAlpha = 1; }
    pen.dot(g, ...c, q * 1.16, 'rgba(255,255,255,.88)'); ring(g, ...c, q * 1.16, '#ccd8e4', 1.6);
    const e = dirs(s, F.done ? mix(FAR, -FAR, F.b) : x);
    ring(g, ...c, q, 'rgba(120,140,160,.35)', 1.2, 0, 7, [3, 4]);
    pen.arrow(g, ...c, c[0] + e.r[0] * q, c[1] + e.r[1] * q, RC, aw); pen.arrow(g, ...c, c[0] + e.t[0] * q, c[1] + e.t[1] * q, TC, aw); pen.dot(g, ...c, small ? 2.6 : 4.5, C.ink);
    pen.text(g, small ? '한곳에 모으면' : '한곳에 모아 보면', c[0] + q * 1.16 + (small ? 6 : 12), c[1] - q * .7, small ? 13 : 15, {al: 'left', c: C.soft});
    if (F.done || F.a < .5) return;
    const d = dirs(s, x), X = G.X(x), f = small ? 11 : 17;
    shot(g, X, Y, X + d.r[0] * L, Y + d.r[1] * L, RC, aw); shot(g, X, Y, X + d.t[0] * L, Y + d.t[1] * L, TC, aw);
    const T = (v, t, col) => pen.chip(g, t, X + v[0] * (L + f * 1.6), Y + v[1] * (L + f), fs, {c: col, W: w});
    T(d.r, 'r 쪽', RC); T(d.t, 'θ 쪽', TT);
  };

  /* 비행기의 코 끝을 크게: 0.1초에 25 m */
  const zoom = (g, w, h, m, G) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, t = still ? 7 : m.t % 9.4, q = t < 8.5 ? ease((t - .7) / 1.5) : 1 - ease((t - 8.5) / .9), z1 = small ? 4400 : 8600, Z = exp(mix(log(G.z), log(z1), q)), K = (Z - G.z) / (z1 - G.z);
    const cx = mix(G.X(s.x), A.x0 + W * (small ? .42 : .46), ease(q * 1.6)), cy = mix(G.Y(s.d), A.y0 + HH * .56, ease(q * 1.6)), X = x => cx + (x - s.x) * Z, Y = y => cy - (y - s.d) * Z;
    /* 다가갈수록 땅과 레이더는 화면 밖으로 밀려난다 */
    const gy = Y(0) + (G.gy - G.oy), G2 = {...G, gy: min(gy, h + 90), ox: X(0), oy: Y(0)};
    land(g, w, h, m, G2);
    if (gy < h + 60 && X(0) > -80) dish(g, m, G2, atan2(s.d, s.x));
    const d = dirs(s, s.x), go = clamp((t - 2.4) / 1.1, 0, 1), a = clamp((t - 3.8) / .8, 0, 1), b = clamp((t - 4.8) / .8, 0, 1), P1 = [X(s.x), Y(s.d)], D = .025 * Z, P2 = [P1[0] + D, P1[1]], R = 200 / 250 * D, T = 150 / 250 * D, Q = [P1[0] + d.r[0] * R, P1[1] + d.r[1] * R];
    const ray = (p, al) => { const L = 3000; pen.line(g, [[p[0] - d.r[0] * L, p[1] - d.r[1] * L], [p[0] + d.r[0] * L, p[1] + d.r[1] * L]], `rgba(47,127,208,${al})`, small ? 1.4 : 2, [9, 6]); };
    if (q < .3) { pen.line(g, [[X(0), Y(0)], P1], `rgba(47,127,208,${.6 * (1 - q / .3)})`, 2); ring(g, ...P1, small ? 18 : 32, RED, small ? 2 : 3); }
    if (q > .6) { ray(P1, (q - .6) * 1.2); if (go > 0) ray(P2, go * (q - .6) * 1.2); }
    const N = [P1[0] + D * go, P1[1]];
    if (go > 0 && K > .5) { jet(g, ...P1, max(G.jet, .04 * Z), {nose: 1, a: .22}); }
    jet(g, ...(K > .5 ? N : P1), max(G.jet, .04 * Z), {nose: 1, a: mix(1, .8, K)});
    if (q < .98) return;
    const aw = small ? 4.4 : 8, sw = small ? 1.6 : 2.4;
    if (go > 0) pen.arrow(g, ...P1, ...N, VC, aw);
    if (a > 0) shot(g, ...P1, P1[0] + d.r[0] * R * a, P1[1] + d.r[1] * R * a, RC, aw);
    if (b > 0) shot(g, ...Q, Q[0] + d.t[0] * T * b, Q[1] + d.t[1] * T * b, TC, aw);
    if (b > .95) { const e = small ? 8 : 15; pen.line(g, [[Q[0] - d.r[0] * e, Q[1] - d.r[1] * e], [Q[0] - d.r[0] * e + d.t[0] * e, Q[1] - d.r[1] * e + d.t[1] * e], [Q[0] + d.t[0] * e, Q[1] + d.t[1] * e]], GREY, sw); }
    pen.dot(g, ...P1, small ? 3.4 : 6, VC);
    if (go >= 1) pen.chip(g, '0.1초에 25 m', (P1[0] + P2[0]) / 2 + (small ? 8 : 16), P1[1] + (small ? 25 : 46), fs, {c: VC, W: w});
    if (a >= 1) pen.chip(g, '빔 쪽 20 m', (P1[0] + Q[0]) / 2 - (small ? 8 : 16), (P1[1] + Q[1]) / 2 - (small ? 13 : 20), fs, {al: 'right', c: RC, W: w});
    if (b >= 1) pen.chip(g, '옆으로 15 m', (P2[0] + Q[0]) / 2 + (small ? 10 : 18), (P2[1] + Q[1]) / 2 - (small ? 6 : 12), fs, {al: 'left', c: TT, W: w});
    if (!small) pen.text(g, '아주 짧은 동안에는 두 빔이 나란해 보여요', w - 24, h - 24, 15, {al: 'right', c: C.soft});
  };

  /* 속도 화살표는 가만히, 재는 자만 돈다. 1초에 도는 각 0.03 rad 을 10배 크게 */
  const turn = (g, w, h, m, G) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, k = small ? .52 : 1, O = [A.x0 + W * (small ? .3 : .27), A.y0 + HH * (small ? .42 : .385)], q = still ? 1 : key(m.t, [[0, 0], [1, 0], [3, 1], [6.2, 1], [7.2, 0]]), a0 = atan2(s.d, s.x), a = a0 - .3 * q, V = s.v, L = small ? 126 : min(262, (O[1] - 22) / .6 - 24), Lt = small ? 68 : A.x0 ? 156 : 130;
    g.fillStyle = 'rgba(250,253,255,.8)'; g.fillRect(A.x0 ? A.x0 - 60 : 0, 0, w, h); veil(g, m, h, '249,252,254');
    const r = [cos(a), -sin(a)], t = [sin(a), cos(a)], at = (d, l) => [O[0] + d[0] * l, O[1] + d[1] * l], vr = V * cos(a), vt = V * sin(a), aw = small ? 5 : 9;
    /* 처음 자의 자리 */
    pen.line(g, [O, [O[0] + cos(a0) * L, O[1] - sin(a0) * L]], 'rgba(35,96,196,.3)', small ? 1.6 : 2.4, [6, 6]);
    if (q > .02) { ring(g, ...O, L * .92, GREY, small ? 1.6 : 2.4, -a0, -a); }
    /* 자 두 개 */
    for (const [d, n, c, l] of [[r, t, RC, L], [t, r, TC, Lt]]) {
      pen.line(g, [O, at(d, l)], c, small ? 1.4 : 2);
      for (let i = 1; i * 25 * k < l - 4; i++) { const p = at(d, i * 25 * k), e = i % 2 ? (small ? 3 : 5) : small ? 5 : 9; pen.line(g, [p, [p[0] - n[0] * e * (d === r ? 1 : -1) * (d === r ? 1 : -1), p[1] - n[1] * e]], c, 1.2); }
    }
    pen.chip(g, 'r 쪽', ...at(r, max(L, vr * k) + (small ? 14 : 24)), small ? 13 : fs, {c: RC, W: w}); pen.chip(g, 'θ 쪽', ...at(t, max(Lt, vt * k) + (small ? 13 : 22)), small ? 13 : fs, {c: TT, W: w});
    const E = [O[0] + V * k, O[1]], Pr = at(r, vr * k), Pt = at(t, vt * k);
    pen.line(g, [Pr, E, Pt], 'rgba(80,95,110,.6)', 1.6, [5, 5]);
    shot(g, ...O, ...Pr, RC, aw); shot(g, ...O, ...Pt, TC, aw); jet(g, O[0], O[1], small ? 58 : 120); shot(g, O[0] + (small ? 28 : 60), O[1], ...E, VC, aw); 
    pen.chip(g, '250 m/s 그대로', E[0] + (small ? 6 : 12), E[1], small ? 13 : fs, {al: 'left', c: VC, W: w});
    /* 두 조각의 길이를 처음과 견준다 */
    const x0 = A.x0 + (small ? 62 : W * .16), kb = small ? .62 : 1.25, bh = small ? 14 : 22;
    [['r 쪽', V * cos(a0), vr, RC, RC, '1초에 +4.5 m/s'], ['옆쪽', V * sin(a0), vt, TC, TT, '1초에 −6 m/s']].forEach(([n, v0, v, c, tc, say], i) => {
      const y = h - (small ? 36 : 70) + i * (small ? 22 : 37);
      pen.text(g, n, x0 - (small ? 8 : 12), y, small ? 13 : fs, {al: 'right', c: tc, w: 600});
      pen.box(g, x0, y - bh / 2, v * kb, bh, 3, c);
      if (v > v0 + .5) pen.box(g, x0 + v0 * kb, y - bh / 2, (v - v0) * kb, bh, 3, '#86b1f2');
      if (v < v0 - .5) { pen.box(g, x0 + v * kb, y - bh / 2, (v0 - v) * kb, bh, 3, 'rgba(224,112,28,.24)'); }
      pen.line(g, [[x0 + v0 * kb, y - bh * .75], [x0 + v0 * kb, y + bh * .75]], C.ink, 1.6);
      if (q > .9) pen.text(g, say, x0 + (small ? 160 : 316), y, small ? 13 : fs, {al: 'left', c: tc, w: 600});
    });
    (small ? ['1초에 도는 각을', '10배 크게'] : ['1초 동안 빔이 도는 각을', '10배 크게 그렸어요']).forEach((l, i) => pen.text(g, l, w - (small ? 8 : 24), O[1] + (small ? 32 : 78) + i * (small ? 17 : 23), small ? 13 : 15, {al: 'right', c: C.soft}));
  };

  /* 문제: 빔이 따라가는가 */
  const lag = (g, w, h, m, G) => {
    const {s, ui, small, fs} = m, id = s.v + ',' + s.d;
    if (m.mem.id !== id) { m.mem.id = id; m.mem.path = M.chase(s.v, s.d, .08, -NEAR, FAR); }
    const L = m.mem.path, wait = ui.wait === 1, V = s.v / 1000 * FAST, T2 = (NEAR + FAR) / V, t = wait ? 0 : still ? T2 * .52 : ui.wait === 2 ? m.t % (T2 + 1.2) : min(m.t, T2), k = min(L.length - 1, floor(min(1, t / T2) * (L.length - 1))), [x, th, b] = L[k], X = G.X(x), Y = G.Y(s.d), off = max(...L.slice(0, k + 1).map(q => q[1] - q[2])), miss = th - b > .045, R = hypot(x, s.d) * G.z, el = PI - b;
    beam(g, m, G, G.ox + cos(el) * R, G.oy - sin(el) * R, 1, miss ? '194,58,43' : '47,127,208');
    trail(g, m, G, x); dish(g, m, G, el); jet(g, X, Y, G.jet);
    /* 빔이 도는 빠르기 눈금 */
    const now = wait ? 0 : M.polar(s.v, s.d, x).td, x0 = G.x0, W = G.x1 - x0, y = G.top, H0 = small ? 44 : 74, bx = x0 + (small ? 14 : 26), bw = W - (small ? 28 : 52), by = y + H0 * .68, f = v => bx + bw * min(1, v / .12);
    card(g, x0, y, W, H0, small ? 9 : 12);
    pen.text(g, small ? '빔이 돌아야 하는 빠르기' : '비행기를 따라가려면 빔이 돌아야 하는 빠르기', bx, y + H0 * .27, small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    pen.box(g, bx, by - (small ? 5 : 8), bw, small ? 10 : 16, 5, '#e6ecf2');
    if (now) pen.box(g, bx, by - (small ? 5 : 8), f(now) - bx, small ? 10 : 16, 5, now > .0801 ? RED : RC);
    pen.line(g, [[f(.08), by - (small ? 10 : 16)], [f(.08), by + (small ? 10 : 16)]], C.ink, small ? 2 : 3);
    pen.text(g, small ? '한계 0.08' : '한계 0.08 rad/s', f(.08) + (small ? 5 : 9), y + H0 * .27, small ? 13 : 15, {al: 'left', halo: 0, c: C.ink, w: 600});
    if (!wait && off > .045) pen.chip(g, '놓쳤어요', G.ox + (small ? 20 : 48), G.oy - (small ? 4 : 6), fs, {al: 'left', c: RED, W: w});
    else if (!wait && x > 1) pen.chip(g, '따라가고 있어요', G.ox - (small ? 20 : 48), G.oy - (small ? 4 : 6), fs, {al: 'right', c: RC, W: w});
    if (wait) { pen.span(g, G.X(0), G.oy - (small ? 14 : 34), G.X(0), Y, GO, small ? 2 : 3, small ? 4 : 7); pen.chip(g, `${trim(s.d)} km`, G.X(0) + (small ? 8 : 14), mix(G.oy, Y, .5), fs, {al: 'left', c: GO, W: w}); }
    note(g, m, `${FAST}배 빠르게`);
  };

  /* ══ 2. 도는 막대: 위에서 본 모습, 시계 반대 방향. 막대 1 m, 구슬 100 g, 마찰 없음 ══ */
  const SLOW = 3, HOLD = .9, TAIL = 1.7, WC = '#8a6100', STEEL = '#7d8a96';
  const A0 = s => M.angle(s.r0 / 100), VE = s => M.endSpeed(s.r0 / 100, s.w), NE = s => M.push(s.w, VE(s));
  const lay = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, HH = h - A.y0;
    if (ui.exit) return {W, HH, R: HH * (small ? .36 : .34), cx: A.x0 + W * (small ? .4 : .4), cy: A.y0 + HH * (small ? .58 : .6), a0: (20 - 131.3) * DEG};
    if (ui.rows) return {W, HH, R: min(HH * (small ? .4 : .4), W * .25), cx: A.x0 + W * (small ? .285 : .3), cy: A.y0 + HH * (small ? .5 : .52), a0: 0};
    return {W, HH, R: min(HH * (ui.gate ? .36 : small ? .4 : .4), W * .3), cx: A.x0 + W * .5, cy: A.y0 + HH * (small ? .5 : .52), a0: 0};
  };
  const at = (G, r, a) => [G.cx + G.R * r * cos(G.a0 + a), G.cy - G.R * r * sin(G.a0 + a)];
  const bench = (g, w, h, m) => {
    const {A, small} = m, q = small ? 26 : 52;
    pen.fade(g, 0, 0, w, h, '#eceaf6', '#f7f6fb');
    for (let x = A.x0 + 8; x < w; x += q) pen.line(g, [[x, 0], [x, h]], 'rgba(120,110,170,.09)', 1);
    for (let y = q * .5; y < h; y += q) pen.line(g, [[A.x0, y], [w, y]], 'rgba(120,110,170,.09)', 1);
    veil(g, m, h, '250,250,253');
  };
  /* 각도 눈금이 있는 둥근 판 */
  const plate = (g, m, G, o = {}) => {
    const {small} = m, {cx, cy, R, a0} = G;
    g.save(); g.shadowColor = 'rgba(60,50,110,.22)'; g.shadowBlur = 16; g.shadowOffsetY = 5; pen.dot(g, cx, cy, R * 1.12, '#fdfcff'); g.restore();
    ring(g, cx, cy, R * 1.12, '#cfc9e4', small ? 1.4 : 2);
    pen.dot(g, cx, cy, R * 1.0, '#f3f0fb');
    for (let i = 0; i < 36; i++) { const a = a0 + i * 10 * DEG, k = i % 3 ? .035 : .075; pen.line(g, [[cx + cos(a) * R * 1.1, cy - sin(a) * R * 1.1], [cx + cos(a) * R * (1.1 - k), cy - sin(a) * R * (1.1 - k)]], i % 3 ? '#cdc6e2' : '#9f95c4', i % 3 ? 1 : small ? 1.4 : 2); }
    for (const r of [.25, .5, .75]) ring(g, cx, cy, R * r, 'rgba(150,140,195,.28)', 1.1);
    if (o.start !== 0) pen.line(g, [[cx, cy], at(G, 1, 0)], 'rgba(110,100,160,.55)', small ? 1.3 : 2, [5, 5]);
  };
  const rod = (g, m, G, a, o = {}) => {
    const {small} = m, k = G.R / 190, w = max(3, 8 * k), p = at(G, -.1, a), q = at(G, o.len || 1.02, a);
    g.save(); g.globalAlpha *= o.a ?? 1;
    if (o.dash) pen.line(g, [at(G, 0, a), q], STEEL, small ? 1.6 : 2.6, [6, 5]);
    else {
      pen.line(g, [[p[0] + 2, p[1] + 4], [q[0] + 2, q[1] + 4]], 'rgba(60,50,100,.18)', w);
      pen.line(g, [p, q], '#6b7884', w); pen.line(g, [p, q], '#c4ced7', w * .5);
      if (o.stop !== 0) { const n = [sin(G.a0 + a), cos(G.a0 + a)], e = at(G, 1.055, a); pen.line(g, [[e[0] - n[0] * w * 1.1, e[1] - n[1] * w * 1.1], [e[0] + n[0] * w * 1.1, e[1] + n[1] * w * 1.1]], '#4d5964', w * .9); }
    }
    pen.dot(g, G.cx, G.cy, max(6, 15 * k), '#56626e'); pen.dot(g, G.cx, G.cy, max(3.6, 9 * k), '#9aa7b3'); pen.dot(g, G.cx, G.cy, max(1.6, 3.4 * k), '#46515c');
    g.restore();
  };
  const bead = (g, m, G, r, a, o = {}) => { const p = at(G, r, a), k = max(5, G.R * .062) * (o.z || 1); if (!o.flat) oval(g, p[0] + 2, p[1] + 4, k, k, 'rgba(60,40,20,.2)'); pen.ball(g, ...p, k, o.c || '#ee8a33', o.a ?? 1); return p; };
  /* 구슬을 붙잡은 집게 */
  const clamp2 = (g, m, G, r, a, open) => { const p = at(G, r, a), k = G.R / 190; g.save(); g.translate(...p); g.rotate(-(G.a0 + a)); g.scale(k, k); for (const e of [-1, 1]) { const y = e * (13 + open * 16); pen.line(g, [[-9, y], [9, y]], '#2f7d57', 6); pen.line(g, [[0, y], [0, y + e * 13]], '#2f7d57', 5); } g.restore(); };
  /* 놓기 전 → 놓은 뒤 → 끝에 닿은 뒤 */
  const run = (m, s, o = {}) => {
    const w = s.w / SLOW, A = A0(s), Te = HOLD + A / w, all = o.all || Te + (o.tail ?? TAIL), t = o.once ? min(m.t, all) : m.t % all;
    if (still && !o.live) return {a: A, r: 1, A, al: 1, end: 1, t: all, Te, all, e: 9};
    const a = w * (t - HOLD), k = clamp(a, 0, A);
    return {a, r: a < A ? M.rAt(s.r0 / 100, k) : 1, A, al: o.once ? 1 : clamp(min(t / .25, (all - t) / .25), 0, 1), held: a < 0, end: a >= A, t, Te, all, e: t - Te};
  };
  const path = (g, m, G, r0, a, c, w) => { const p = [], n = 48; for (let i = 0; i <= n; i++) { const q = a * i / n; p.push(at(G, min(1, M.rAt(r0, q)), q)); } if (a > .01) pen.line(g, p, c, w); };
  /* 돌아가는 쪽을 알려 주는 화살표 */
  const spinArc = (g, m, G, a, t) => { const {small} = m, r = G.R * .24, b = G.a0 + a + .35, e = b + 1; ring(g, G.cx, G.cy, r, WC, small ? 2.4 : 4, -e, -b); const q = [G.cx + cos(e) * r, G.cy - sin(e) * r], n = small ? 7 : 12; pen.area(g, [[q[0] - sin(e) * n, q[1] - cos(e) * n], [q[0] + cos(e) * n * .6, q[1] - sin(e) * n * .6], [q[0] - cos(e) * n * .6, q[1] + sin(e) * n * .6]], WC); };
  const slow = (g, m, t = `${SLOW}배 느리게`) => pen.text(g, t, m.w - (m.small ? 8 : 22), m.h - (m.small ? 10 : 20), m.small ? 13 : 14.5, {al: 'right', c: '#6a6392', halo: 0, w: 500});

  const rodP = {
    k: '도는 막대', nick: '도는 막대의 구슬', s: {w: 2, r0: 20}, b: {w: 2, r0: 20}, act: 'r0', cols: '1fr 1.12fr 1.12fr',
    n: {
      w: {i: 1, at: [0, 0], n: '막대가 도는 빠르기', u: 'rad/s', fmt: x => trim(x), min: 1, max: 4, step: .5, x0: 0, c: WC},
      r0: {i: 1, at: [0, 1], n: '구슬의 처음 자리', u: 'cm', min: 10, max: 50, step: 5, x0: 10, c: TC, t: TT},
      ve: {at: [1, 0], n: H(`끝에서의 ${RD}`), u: 'm/s', d: 2, c: RC, f: VE, e: s => `${tint(WC, trim(s.w))} × √(1² − ${tint(TT, trim(s.r0 / 100, 2))}²)`},
      an: {at: [1, 1], n: '끝까지 돈 각', u: '°', c: PL, f: s => A0(s) / DEG, e: s => `cosh φ = 100 ÷ ${tint(TT, num(s.r0))} = ${trim(100 / s.r0, 2)}`},
      N: {at: [2, 0], n: '끝에서 미는 힘', u: 'N', d: 2, c: RED, f: NE, e: s => `2 × 0.1 kg × ${tint(RC, num(VE(s), 2))} × ${tint(WC, trim(s.w))}`},
      T: {at: [2, 1], n: '끝까지 걸린 시간', u: '초', d: 2, c: GO, f: s => M.endTime(s.r0 / 100, s.w), e: s => `${tint(PL, num(A0(s), 2) + ' rad')} ÷ ${tint(WC, trim(s.w))}`},
    },
    l: [['w', 've', '빨리 돌수록'], ['r0', 've'], ['r0', 'an', '길이의 비만 보면 돼요'], ['ve', 'N', '막대가 옆으로 밀어요'], ['w', 'N'], ['an', 'T'], ['w', 'T']],
    enter(m) { m.mem.own = 0; },
    touch(m) { m.t = HOLD * .6; },
    steps: [
      {
        k: '예상', h: '도는 막대에서 집게를 풀면<br>구슬은 어디로 갈까요?', p: '매끄러운 막대가 일정한 빠르기로 돌아요. 막대에 끼운 구슬은 집게가 붙잡고 있어서 함께 돌고 있어요. 위에서 내려다본 모습이에요.',
        s: {w: 2, r0: 20}, show: [], fix: 1, ui: {hold: 1}, ask: ['제자리에서 함께 돈다', '바깥으로 밀려 나간다', '가운데로 끌려온다'],
        a: {h: '점점 빨리<br>바깥으로 밀려 나가요', show: ['ve'], ui: {run: 1}, p: ['함께 돌려면 누가 안쪽으로 계속 당겨 줘야 해요. 집게가 하던 일이지요. 매끄러운 막대는 막대 쪽으로 당겨 주지 못해요.', '맞아요. 그런데 구슬을 바깥으로 미는 힘은 어디에도 없어요. 어떻게 된 일일까요?', '안쪽으로 당기던 것은 집게예요. 집게를 풀었으니 안쪽으로 당기는 힘도 사라졌어요.']},
        go: '누가 밀었을까요?',
      },
      {
        k: '곧게', h: '밀지 않아도 곧게 가면<br>가운데에서 멀어져요', p: '막대마저 없애 봐요. 구슬은 놓은 순간의 속도로 곧게 갈 뿐인데 거리 r은 20 cm에서 50 cm로 늘어요. 레이더의 비행기와 같아요. 먼저 돌아가 버린 막대는 뒤에서 구슬을 옆으로 밀게 돼요.',
        s: {w: 2, r0: 20}, show: [], lit: ['w', 'r0'], fix: 1, ui: {straight: 1},
      },
      {
        k: '점점 빨리', h: H(`2배 멀어지면 ${RD}이<br>2배 빨리 커져요`), p: H(`막대 쪽 힘이 0이니 <b>${RDD} − rω² = 0</b>이에요. 20 cm에서는 1초에 0.8, 40 cm에서는 1.6 m/s씩 빨라져요. 멀어질수록 더 빨라지니 눈덩이처럼 불어나요.`),
        s: {w: 2, r0: 20}, show: ['ve'], lit: ['w', 'r0', 've'], fix: 1, ui: {strip: 1},
      },
      {
        k: '옆 힘', h: '막대는 옆으로만 밀어요.<br>몫이 둘이라 2배예요', p: H(`멀리 갈수록 더 큰 원을 돌아야 해서 ${RD}ω, 바깥으로 가던 속도의 방향도 함께 돌아야 해서 또 ${RD}ω예요. 그래서 막대가 미는 힘은 <b>2m${RD}ω</b>예요.`),
        s: {w: 2, r0: 20}, show: ['ve', 'N'], lit: ['w', 've', 'N'], fix: 1, ui: {two: 1},
      },
      {
        k: '같은 길', h: '2배 빨리 돌려도<br>지나는 길은 똑같아요', p: '시간은 절반으로 줄지만 둘 다 131° 돌고 끝에 닿아요. 길의 모양은 도는 빠르기가 아니라 처음 자리와 막대 길이의 비가 정해요.',
        s: {w: 4, r0: 20}, b: {w: 2, r0: 20}, act: 'w', show: ['ve', 'N', 'an', 'T'], lit: ['w', 'an', 'T'], fix: 1, ui: {twin: 1},
      },
      {
        k: '합치기', h: '30° 돌 때마다 재면<br>20, 23, 32, 50, 82 cm예요', p: '땅에서 본 소용돌이를 막대에서 잰 거리로 펼쳤어요. 처음에는 느릿느릿, 갈수록 가파르게 늘어요. 이 곡선이 <b>r = r₀ cosh ωt</b>예요. 90° 돌면 2.5배, 131° 돌면 5배지요.',
        s: {w: 2, r0: 20}, fix: 1, ui: {rows: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(A0(s) / DEG)}° 돌고 ${num(M.endTime(s.r0 / 100, s.w), 2)}초 만에<br>끝에 닿아요`, p: H(`구슬의 처음 자리를 끌어 보세요. 가운데 가까이에서 놓을수록 오래 돌아요. 빨간 화살표는 막대가 미는 힘이에요. <b>${RDD} − rω² = 0</b>, <b>N = 2m${RD}ω</b>`),
        s: {w: 2, r0: 10}, b: {w: 2, r0: 20}, ui: {rows: 1, k: 1, N: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '25 cm 자리에서 놓으면<br>몇 바퀴 만에 끝에 닿을까요?', p: '막대의 길이는 1 m예요. 구슬의 자리는 r = r₀ cosh φ이고 φ는 막대가 돈 각이에요. cosh 1.3 ≈ 2, cosh 2.1 ≈ 4예요.',
            s: {w: 2, r0: 25}, b: {w: 2, r0: 25}, show: [], fix: 1, ui: {hold: 1}, after: {hold: 0, run: 1, arc: 1}, then: m => { m.t = 0; }, ask: ['약 5분의 1 바퀴', '약 3분의 1 바퀴', 'ω를 알아야 안다'], ok: 1,
            yes: '맞았어요.<br>약 3분의 1 바퀴예요', yp: 'cosh φ = 100 ÷ 25 = 4이니 φ는 약 2.1 rad, 118°예요. 360°로 나누면 약 0.33바퀴지요. 빨리 돌리면 시간만 짧아져요.',
            why: ['1.3 rad은 거리가 2배가 되는 각이에요. 25 cm는 100 cm의 몇 분의 1일까요?', '', '시간을 물었다면 필요해요. 돈 각 φ = ωt로 적으면 식에 ω가 따로 남지 않아요.'],
          },
          {
            h: '끝을 떠난 구슬은<br>어느 쪽으로 날아갈까요?', p: '이번에는 막대 끝의 마개를 뺐어요. 20 cm에서 놓은 구슬이 막 끝을 빠져나가요.',
            s: {w: 2, r0: 20}, b: {w: 2, r0: 20}, show: [], fix: 1, ui: {exit: 1}, after: {exit: 2}, then: m => { m.t = 0; }, ask: ['가: 막대가 가리키는 쪽', '나: 그 사이로 비스듬히', '다: 막대와 직각인 쪽'], ok: 1,
            yes: '맞았어요. 약 45° 비스듬히 가요', yp: H(`바깥쪽 속도 ${RD} = 1.96 m/s와 옆쪽 속도 rω = 2 m/s가 거의 같아요. 멀리서 온 구슬일수록 딱 45°에 가까워져요.`),
            why: ['구슬은 막대와 함께 돌고도 있었어요. 옆쪽 속도는 어디로 갔을까요?', '', '줄에 매단 공이라면 맞아요. 이 구슬은 바깥으로도 미끄러지고 있었어요.'],
          },
          {
            h: '구슬이 문으로 나가게<br>놓을 자리를 맞춰 보세요', p: '막대가 딱 4분의 1 바퀴 돌았을 때 끝에 닿아야 문으로 빠져나가요. 두 값을 모두 바꿀 수 있어요. cosh 1.57 ≈ 2.5예요.',
            s: {w: 2, r0: 20}, b: {w: 2, r0: 20}, show: [], ui: {gate: 1, wait: 1}, btn: '집게 풀기', throw: m => HOLD + A0(m.s) / (m.s.w / SLOW) + .75, after: {wait: 2}, then: m => { m.t = 0; },
            ok: m => m.s.r0 === 40, yes: '맞았어요. 40 cm예요', yp: '4분의 1 바퀴는 1.57 rad이고 cosh 1.57 ≈ 2.5예요. 100 ÷ 2.5 = 40 cm지요. 도는 빠르기는 아무리 바꿔도 길이 똑같아요.',
            no: ({s}) => `${num(A0(s) / DEG)}° 돌았을 때 끝에 닿아서 울타리에 부딪쳤어요. ${s.r0 < 40 ? '더 바깥' : '더 안쪽'}에서 놓아 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = lay(m), p = at(G, m.s.r0 / 100, 0); return [{id: 'r0', x: p[0], y: p[1], r: 34}]; },
    pull(m, id, x) { const G = lay(m); m.set({r0: clamp(round((x - G.cx) / G.R * 20) * 5, 10, 50)}, 'r0'); m.t = 0; },
    draw(g, w, h, m) {
      const {ui, s, small, fs} = m;
      bench(g, w, h, m);
      if (ui.strip) return strip(g, w, h, m);
      if (ui.two) return twoParts(g, w, h, m);
      if (ui.twin) return twin(g, w, h, m);
      if (ui.exit) return exit(g, w, h, m);
      if (ui.gate) return gate(g, w, h, m);
      const G = lay(m), r0 = s.r0 / 100, lw = small ? 2.4 : 4;
      if (ui.hold) {
        const a = still ? .5 : m.t * s.w / SLOW;
        plate(g, m, G, {start: 0}); ring(g, G.cx, G.cy, G.R * r0, 'rgba(217,100,12,.4)', small ? 1.4 : 2, 0, 7, [4, 5]); rod(g, m, G, a); spinArc(g, m, G, a); const p = bead(g, m, G, r0, a); clamp2(g, m, G, r0, a, 0);
        const q = at(G, r0 + .02, a - .62); pen.chip(g, `${num(s.r0)} cm`, G.cx + cos(a - 1.3) * G.R * (r0 + .22), G.cy - sin(a - 1.3) * G.R * (r0 + .16), fs, {c: TT, W: w}); void p; void q;
        return slow(g, m);
      }
      if (ui.straight) {
        /* 막대가 없는 구슬은 곧게, 옅은 것은 막대에 끼워진 구슬 */
        const Q = run(m, s, {tail: 2.2}), a = min(Q.a, Q.A), k = max(0, a), f = M.free(r0, 1, k), p1 = at(G, r0, 0);
        plate(g, m, G); ring(g, G.cx, G.cy, G.R * r0, 'rgba(217,100,12,.35)', small ? 1.3 : 2, 0, 7, [4, 5]);
        g.save(); g.globalAlpha = Q.al;
        const gone = clamp((Q.t - HOLD) / .5, 0, 1); rod(g, m, G, a, {a: 1 - gone}); if (gone > 0) rod(g, m, G, a, {dash: 1, a: .75 * gone});
        path(g, m, G, r0, k, 'rgba(120,125,140,.45)', small ? 1.6 : 2.6); if (k > .1) bead(g, m, G, Q.r, a, {c: '#a9b0b8', a: .75, flat: 1, z: .85});
        const p = at(G, f.r, Q.held ? a : f.a);
        if (k > 0) { pen.line(g, [p1, p], TC, lw); pen.line(g, [[G.cx, G.cy], p], RC, small ? 1.8 : 3, [6, 4]); if (!Q.end) pen.arrow(g, ...p, p[0], p[1] - (small ? 30 : 58), VC, small ? 3.4 : 5.4); }
        bead(g, m, G, f.r, Q.held ? a : f.a); if (Q.held) clamp2(g, m, G, r0, a, 0);
        if (k > .15) pen.chip(g, `r ${num(f.r * 100)} cm`, mix(G.cx, p[0], .5) + (small ? 26 : 44), mix(G.cy, p[1], .5) + (small ? 8 : 12), fs, {al: 'left', c: RC, W: w});
        if (k > 1.1) { const q = at(G, Q.r, min(Q.a, Q.A)); pen.text(g, '막대가 있으면', q[0] - (small ? 10 : 20), q[1] - (small ? 2 : 4), small ? 13 : 15, {al: 'right', c: '#6d7682'}); }
        g.restore();
        return slow(g, m);
      }
      const Q = run(m, s, {tail: ui.rows ? 3 : TAIL}), k = clamp(Q.a, 0, Q.A);
      plate(g, m, G);
      if (ui.k) { g.globalAlpha = .4; bead(g, m, G, r0, 0, {flat: 1}); g.globalAlpha = 1; }
      g.save(); g.globalAlpha = Q.al;
      if (ui.rows) for (let i = 0; i * 30 * DEG <= k + 1e-6 && !Q.held; i++) { const a = i * 30 * DEG; pen.line(g, [[G.cx, G.cy], at(G, M.rAt(r0, a), a)], 'rgba(35,96,196,.4)', small ? 1.4 : 2.2); bead(g, m, G, M.rAt(r0, a), a, {z: .62, flat: 1, a: .8}); }
      path(g, m, G, r0, k, TC, lw); rod(g, m, G, Q.a); if (!ui.rows) spinArc(g, m, G, Q.a);
      const p = bead(g, m, G, Q.r, Q.a);
      if (Q.held || Q.t < HOLD + .35) clamp2(g, m, G, r0, Q.held ? Q.a : Q.a, clamp((Q.t - HOLD) / .3, 0, 1));
      if (ui.N && !Q.held && !Q.end) { const f = M.push(s.w, M.vAt(r0, s.w, k)), n = [-sin(G.a0 + Q.a), -cos(G.a0 + Q.a)], L = f * (small ? 26 : 52); shot(g, ...p, p[0] + n[0] * L, p[1] + n[1] * L, RED, small ? 3.6 : 6); }
      if (ui.arc && Q.end) { ring(g, G.cx, G.cy, G.R * .34, PL, small ? 2.6 : 4, -Q.A, 0); pen.chip(g, `${num(Q.A / DEG)}°`, G.cx, G.cy + (small ? 27 : 46), fs, {c: PL, W: w}); }
      g.restore();
      if (ui.rows) rows(g, w, h, m, G, Q);
      if (ui.k) { const q = at(G, r0, 0); pen.knob(g, ...q, TC, 'x', m.hot || m.hold, small ? 10 : 13); }
      slow(g, m);
    },
  };

  /* 30° 마다 막대를 눕혀 쌓는다: 막대에서 본 자리 */
  const rows = (g, w, h, m, G, Q) => {
    const {A, small, s} = m, r0 = s.r0 / 100, x0 = G.cx + G.R * 1.12 + (small ? 40 : 74), x1 = w - (small ? 14 : 40), X = r => x0 + (x1 - x0) * r, n = floor(Q.A / (30 * DEG) + 1e-6), L = [...Array(n + 1)].map((_, i) => i * 30 * DEG), y0 = A.y0 + (small ? 14 : 46), H1 = h - (small ? 26 : 50) - y0, dy = min(H1 / (n + 1.6), small ? 27 : 52), px = small ? 13 : 15;
    if (abs(Q.A - L[n]) > .06) L.push(Q.A);
    const Y = i => y0 + dy * (i + .5), pts = [];
    pen.text(g, small ? '막대에서 잰 거리' : '막대에서 잰 거리 (cm)', x0 - (small ? 32 : 0), y0 - (small ? 4 : 8), px, {al: 'left', c: C.soft});
    L.forEach((a, i) => {
      const y = Y(i), r = min(1, M.rAt(r0, a)), k = still || !i ? 1 : Q.held ? 0 : clamp((Q.t - HOLD - a / (s.w / SLOW)) / .55, 0, 1);
      pen.text(g, `${num(a / DEG)}°`, x0 - (small ? 7 : 14), y, px, {al: 'right', c: i > n ? PL : C.soft, w: i > n ? 600 : 500});
      pen.line(g, [[X(0), y], [X(1), y]], '#cfd6dd', small ? 3 : 6);
      if (k <= 0) return;
      const p = at(G, r, a), e = ease(k), q = [mix(p[0], X(r), e), mix(p[1], y, e)];
      if (k >= 1) { pen.line(g, [[X(0), y], [X(r), y]], 'rgba(35,96,196,.6)', small ? 3 : 6); pts.push([X(r), y]); }
      pen.ball(g, ...q, max(4.4, G.R * .05), '#ee8a33');
      if (k >= 1) pen.text(g, num(r * 100), X(r) + (r > .72 ? -1 : 1) * (small ? 9 : 16), y + (r > .72 ? (small ? 9 : 15) : 0), px, {al: r > .72 ? 'right' : 'left', c: RC, w: 600});
    });
    if (pts.length === L.length) { const p = [], N = 40; for (let i = 0; i <= N; i++) { const a = Q.A * i / N, f = a / (30 * DEG), j = L.length - 1 > n ? (f <= n ? f : n + (a - L[n]) / (Q.A - L[n])) : f; p.push([X(min(1, M.rAt(r0, a))), Y(j)]); } pen.line(g, p, TC, small ? 1.8 : 3, [6, 4]); }
  };

  /* 막대를 따라 도는 카메라: 0.1초마다 찍은 사진을 아래로 쌓는다 */
  const strip = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, r0 = s.r0 / 100, x0 = A.x0 + W * (small ? .06 : .1), x1 = A.x0 + W * (small ? .86 : .84), X = r => x0 + (x1 - x0) * r, y = A.y0 + (small ? 50 : 104), T = M.endTime(r0, s.w), Q = run(m, s, {tail: 2.8}), t = clamp((Q.t - HOLD) / SLOW, 0, T), th = small ? 5 : 10, px = small ? 13 : 15, k = small ? 14 : 27, yr = y + (small ? 30 : 58), n = floor(T / .1), dy = (h - (small ? 8 : 22) - yr) / (n + 1);
    pen.line(g, [[X(-.03), y], [X(1.02), y]], '#6b7884', th); pen.line(g, [[X(-.03), y], [X(1.02), y]], '#c4ced7', th * .5); pen.dot(g, X(0), y, th * 1.6, '#56626e'); pen.dot(g, X(0), y, th * .9, '#9aa7b3');
    for (let i = 2; i <= 10; i += 2) { pen.line(g, [[X(i / 10), y + th], [X(i / 10), y + th + (small ? 5 : 8)]], '#8b84ad', 1.6); pen.text(g, i === 10 ? (small ? '100' : '100 cm') : `${i * 10}`, X(i / 10), y + th + (small ? 13 : 20), px, {c: C.soft, halo: 0}); }
    /* 20, 40, 80 cm 를 지날 때의 r̈ 을 남긴다 */
    const r = min(1, M.rAt(r0, s.w * t)), up = y - (small ? 17 : 36);
    for (const q of [.2, .4, .8]) if (r >= q - 1e-9 && (!Q.held || q === .2)) { pen.arrow(g, X(q), up, X(q) + q * 4 * k, up, RC, small ? 3.2 : 5.4); chip(g, `${num(q * 4, 1)}${q === .8 && !small ? ' m/s²' : ''}`, X(q) + (small ? 0 : 2), up - (small ? 14 : 25), small ? 13 : fs, {c: RC, W: w}); }
    if (!small) chip(g, `${RDD} = rω²`, X(0) - 20, up - 25, fs, {al: 'left', c: RC});
    for (let i = 0; i <= n; i++) {
      const Y = yr + dy * (i + .5), e = i * .1, on = t >= e - 1e-9 && !(Q.held && i);
      pen.line(g, [[X(0), Y], [X(1), Y]], 'rgba(130,125,170,.25)', small ? 1.4 : 2);
      if (i % 2 === 0 && (!small || i % 4 === 0)) pen.text(g, `${trim(e)}초`, X(1) + (small ? 6 : 14), Y, px, {al: 'left', c: C.soft, halo: 0});
      if (on) { const q = M.rAt(r0, s.w * e); pen.line(g, [[X(0), Y], [X(q), Y]], 'rgba(35,96,196,.35)', small ? 1.6 : 2.6); pen.ball(g, X(q), Y, small ? 4 : 7.5, '#ee8a33'); }
    }
    pen.ball(g, X(r), y, small ? 7.5 : 13, '#ee8a33');
    if (r < .999 && !Q.held && !still) pen.arrow(g, X(r), y, X(r) + r * s.w * s.w * k, y, RC, small ? 3.6 : 6);
    if (!small) { pen.text(g, '막대와 함께 도는 카메라로 0.1초마다 찍었어요', x0, h - 10, 14.5, {al: 'left', c: '#6a6392', halo: 0}); slow(g, {...m, h: h + 10}); }
  };

  /* 옆쪽 속도가 늘어야 하는 두 까닭. 구슬이 50 cm 를 지날 때 */
  const twoParts = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, q = still ? 1 : key(m.t, [[0, 0], [.9, 0], [3.2, 1], [6.8, 1], [7.7, 0]]), D = .46 * q, pw = W * (small ? .485 : .46), ph = HH * (small ? .76 : .74), py = A.y0 + (small ? 0 : 14), Z = min(pw * 1.16, ph * 1.12), kv = Z * .27, rd = .917, aw = small ? 3.8 : 6.4;
    [0, 1].forEach(i => {
      const px = A.x0 + W * (small ? (i ? .505 : .01) : i ? .515 : .015);
      card(g, px, py, pw, ph, small ? 9 : 14);
      g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, small ? 9 : 14); g.clip();
      const G = {cx: px + pw * .1, cy: py + ph * .86, R: Z * .82, a0: .3}, a = i ? D : 0, r = i ? .5 : .5 + rd * D / 2;
      ring(g, G.cx, G.cy, G.R * .5, 'rgba(150,140,195,.5)', 1.4, -1.5, 0, [4, 4]);
      if (!i && q > 0) ring(g, G.cx, G.cy, G.R * r, 'rgba(150,140,195,.8)', 1.4, -1.5, 0, [4, 4]);
      if (i && q > 0) rod(g, m, G, 0, {a: .25, stop: 0, len: 1.2});
      rod(g, m, G, a, {stop: 0, len: 1.2});
      const e = G.a0 + a, u = [cos(e), -sin(e)], n = [-sin(e), -cos(e)], p = at(G, r, a);
      if (i) {
        const u0 = [cos(G.a0), -sin(G.a0)], p0 = at(G, .5, 0), L = rd * kv * 1.25, tip = [p[0] + u[0] * L, p[1] + u[1] * L], old = [p[0] + u0[0] * L, p[1] + u0[1] * L];
        void p0;
        pen.arrow(g, ...p, ...old, 'rgba(35,96,196,.32)', aw); bead(g, m, G, r, a); shot(g, ...p, ...tip, RC, aw);
        if (q > .15) shot(g, ...old, ...tip, RED, aw);
        chip(g, RD, tip[0] + u[0] * (small ? 12 : 20), tip[1] + u[1] * (small ? 10 : 18), fs, {c: RC});
      } else {
        const v0 = 1 * kv * 1.25, v = r * 2 * kv * 1.25, f = small ? 6 : 11, t0 = [p[0] + n[0] * v0, p[1] + n[1] * v0], t1 = [p[0] + n[0] * v, p[1] + n[1] * v];
        bead(g, m, G, r, 0); pen.arrow(g, ...p, ...t0, TC, aw); if (v - v0 > 3) { pen.line(g, [t0, t1], '#fff', aw + 4); shot(g, ...t0, ...t1, RED, aw); }
        pen.chip(g, 'rω', p[0] + n[0] * v0 * .55 - u[0] * (f + (small ? 10 : 18)), p[1] + n[1] * v0 * .55 - u[1] * f, fs, {c: TT});
      }
      g.restore();
      pen.text(g, i ? '방향이 돌아서' : '멀리 가서', px + pw - (small ? 8 : 18), py + ph - (small ? 14 : 24), small ? 13.5 : fs, {al: 'right', c: C.ink, w: 600});
      if (q > .95) chip(g, small ? `+${RD}ω` : `1초에 ${RD}ω`, px + pw * (i ? (small ? .3 : .27) : small ? .74 : .72), py + (small ? 16 : 30), fs, {c: RED});
    });
    const y = py + ph + (h - py - ph) * (small ? .5 : .48), c = A.x0 + W * .5, L = kv * 1.25 * rd * .46 * (small ? 1 : 1.35), bh = small ? 12 : 18;
    if (q > .02) { pen.box(g, c - L * q - 1, y - bh / 2, L * q, bh, 3, RED); pen.box(g, c + 1, y - bh / 2, L * q, bh, 3, RED); }
    if (q > .95) { chip(g, `2${RD}ω`, c + L + (small ? 8 : 16), y, fs, {al: 'left', c: RED}); chip(g, `${RD}ω + ${RD}ω`, c - L - (small ? 8 : 16), y, fs, {al: 'right', c: RED}); }
    else pen.text(g, small ? '옆쪽 속도가 늘어나는 몫' : '옆쪽 속도가 늘어나는 몫', c - L * q - (small ? 10 : 18), y, small ? 13 : 15, {al: 'right', c: C.soft});
    if (!small) pen.text(g, '도는 각은 크게 그렸어요', w - 22, h - 14, 14.5, {al: 'right', c: '#6a6392', halo: 0});
  };

  /* 도는 빠르기만 다른 두 막대를 함께 놓는다 */
  const twin = (g, w, h, m) => {
    const {A, small, fs, s, b} = m, W = w - A.x0, HH = h - A.y0, R = min(HH * (A.x0 ? .36 : small ? .36 : .345), W * .205), slowest = min(s.w, b.w), all = HOLD + A0(s) / (slowest / SLOW) + 2.2;
    [[b, .26, GREY], [s, .74, WC]].forEach(([q, k, c]) => {
      const G = {cx: A.x0 + W * k, cy: A.y0 + HH * (small ? .46 : .5), R, a0: 0}, Q = run(m, q, {all}), a = clamp(Q.a, 0, Q.A);
      plate(g, m, G);
      g.save(); g.globalAlpha = Q.al;
      path(g, m, G, q.r0 / 100, a, TC, small ? 2.4 : 4);
      const e = Q.end ? Q.A : Q.a;
      rod(g, m, G, e); bead(g, m, G, Q.r, e); if (Q.held) clamp2(g, m, G, q.r0 / 100, e, 0);
      if (Q.end) { ring(g, G.cx, G.cy, G.R * .34, PL, small ? 2.4 : 3.6, -Q.A, 0); pen.chip(g, `${num(Q.A / DEG)}°`, G.cx, G.cy + (small ? 27 : 46), fs, {c: PL}); }
      g.restore();
      pen.chip(g, `${trim(q.w)} rad/s`, G.cx, G.cy - R * 1.12 - (small ? 12 : 22), fs, {c, W: w});
      const t = clamp((Q.t - HOLD) / SLOW, 0, M.endTime(q.r0 / 100, q.w));
      pen.chip(g, `${num(t, 2)}초`, G.cx, G.cy + R * 1.12 + (small ? 15 : 26), fs, {c: Q.end ? GO : C.soft, W: w});
    });
    if (!small) slow(g, m);
  };

  /* 문제: 끝을 떠나는 순간 */
  const exit = (g, w, h, m) => {
    const {small, fs, s, ui} = m, G = lay(m), on = ui.exit === 2, r0 = s.r0 / 100, A = A0(s), ws = s.w / SLOW, Te = HOLD + A / ws, STOP = on ? 1.5 : 2.6, FLY = 1.9, all = Te + STOP + (on ? FLY : 0), t = still ? Te + STOP * .9 : m.t % all, a = t < Te ? ws * (t - HOLD) : A + ws * max(0, t - Te - STOP), k = clamp(ws * (t - HOLD), 0, A), out = max(0, t - Te - STOP), frozen = t >= Te && !out, L = small ? 58 : 112, E = at(G, 1.04, A), e0 = G.a0 + A, lv = M.leave(r0, s.w);
    plate(g, m, G, {start: 0});
    path(g, m, G, r0, k, 'rgba(217,100,12,.6)', small ? 2 : 3.4);
    if (frozen || out) for (const [n, d, c] of [['가', 0, GREY], ['나', lv, on ? TC : GREY], ['다', PI / 2, GREY]]) { const q = [cos(e0 + d), -sin(e0 + d)], f = small ? 14 : 24; pen.line(g, [[E[0] + q[0] * 12, E[1] + q[1] * 12], [E[0] + q[0] * L, E[1] + q[1] * L]], on && d !== lv ? 'rgba(102,116,127,.35)' : c, small ? 1.8 : 2.8, [5, 6]); if (!on || (d === lv && out)) pen.chip(g, n, E[0] + q[0] * (L + f), E[1] + q[1] * (L + f), fs, {c: on ? TT : C.ink, W: w}); }
    rod(g, m, G, a, {stop: 0});
    if (!frozen && !out && t < HOLD) { bead(g, m, G, r0, a); clamp2(g, m, G, r0, a, 0); return slow(g, m); }
    if (!out) {
      const p = frozen ? E : bead(g, m, G, M.rAt(r0, k), a);
      if (frozen && on) { const u = [cos(e0), -sin(e0)], n = [-sin(e0), -cos(e0)], z = small ? 24 : 50, v = VE(s) * z, o = s.w * z; pen.line(g, [[p[0] + u[0] * v, p[1] + u[1] * v], [p[0] + u[0] * v + n[0] * o, p[1] + u[1] * v + n[1] * o], [p[0] + n[0] * o, p[1] + n[1] * o]], GREY, 1.4, [4, 4]); shot(g, ...p, p[0] + u[0] * v, p[1] + u[1] * v, RC, small ? 3.6 : 6); shot(g, ...p, p[0] + n[0] * o, p[1] + n[1] * o, TC, small ? 3.6 : 6); chip(g, `${RD} = 1.96`, p[0] + u[0] * v + (small ? 4 : 10), p[1] + u[1] * v + (small ? 10 : 18), fs, {al: 'left', c: RC, W: w}); pen.chip(g, 'rω = 2', p[0] + n[0] * o - (small ? 4 : 10), p[1] + n[1] * o - (small ? 8 : 10), fs, {al: 'right', c: TT, W: w}); }
      if (frozen) pen.ball(g, ...p, max(5, G.R * .062), '#ee8a33');
    } else { const v = hypot(VE(s), s.w) / SLOW * G.R * out, q = [cos(e0 + lv), -sin(e0 + lv)], p = [E[0] + q[0] * v, E[1] + q[1] * v]; pen.line(g, [E, p], TC, small ? 2.4 : 4); pen.ball(g, ...p, max(5, G.R * .062), '#ee8a33'); }
    slow(g, m);
  };

  /* 문제: 울타리의 문으로 내보내기 */
  const GATE = [91 * DEG, 103 * DEG], FENCE = 1.13;
  const gate = (g, w, h, m) => {
    const {small, fs, s, ui} = m, G = lay(m), {cx, cy, R} = G, r0 = s.r0 / 100, wait = ui.wait === 1, Q = run(m, s, ui.wait === 2 ? {tail: 2.4} : {once: 1, tail: 9, live: 1}), F = R * FENCE, lw = small ? 5 : 10;
    plate(g, m, G);
    ring(g, cx, cy, F, '#b98c4e', lw, -GATE[0], 2 * PI - GATE[1]); ring(g, cx, cy, F, '#d9b27c', lw * .4, -GATE[0], 2 * PI - GATE[1]);
    for (const a of GATE) pen.dot(g, cx + cos(a) * F, cy - sin(a) * F, lw * .85, GO);
    pen.chip(g, '문', cx + (small ? 24 : 40), cy - F - (small ? 5 : 16), fs, {al: 'left', c: GO, W: w});
    ring(g, cx, cy, R * r0, 'rgba(217,100,12,.4)', small ? 1.3 : 2, 0, 7, [4, 5]);
    if (wait || (still && ui.wait === 1)) { const a = still ? 0 : sin(m.t * .9) * .05; rod(g, m, G, 0, {stop: 0}); bead(g, m, G, r0, 0); clamp2(g, m, G, r0, 0, 0); if (!small) spinArc(g, m, G, a); pen.chip(g, `${num(s.r0)} cm`, cx + R * r0, cy + (small ? 24 : 40), fs, {c: TT, W: w}); return; }
    const a = clamp(Q.a, 0, Q.A), out = Q.end ? Q.e / SLOW * s.w : 0, vr = sqrt(1 - r0 * r0);
    path(g, m, G, r0, a, TC, small ? 2.4 : 4);
    rod(g, m, G, Q.a, {stop: 0});
    if (!Q.end) { bead(g, m, G, Q.r, Q.a); if (Q.held) clamp2(g, m, G, r0, Q.a, 0); return slow(g, m); }
    /* 끝을 떠난 뒤: 막대 방향으로 vr, 옆으로 1 (단위 ωL). 울타리에 닿으면 멈춘다 */
    const pos = q => { const u = 1 + vr * q, e = Q.A; return [cx + R * (u * cos(e) - q * sin(e)), cy - R * (u * sin(e) + q * cos(e))]; };
    const till = R0 => { let v = 0; while (hypot(1 + vr * v, v) < R0) v += .002; return v; }, q = till(FENCE - .07);
    const p1 = pos(till(FENCE)), th = atan2(cy - p1[1], p1[0] - cx), pass = th > GATE[0] && th < GATE[1], u = still ? (pass ? .5 : q) : pass ? out : min(q, out), p = pos(u);
    pen.line(g, [pos(0), p], TC, small ? 2.4 : 4); pen.ball(g, ...p, max(5, R * .062), '#ee8a33');
    if (!pass && out >= q) for (let i = 0; i < 6; i++) { const z = i * PI / 3 + .3; pen.line(g, [[p[0] + cos(z) * (small ? 9 : 17), p[1] + sin(z) * (small ? 9 : 17)], [p[0] + cos(z) * (small ? 14 : 27), p[1] + sin(z) * (small ? 14 : 27)]], RED, small ? 1.8 : 3); }
    if (out > .02) { ring(g, cx, cy, R * .3, PL, small ? 2.4 : 3.6, -Q.A, 0); pen.chip(g, `${num(Q.A / DEG)}°`, cx, cy + (small ? 27 : 46), fs, {c: PL}); }
    slow(g, m);
  };
  Flow.add('X11-01', {parts: [radar, rodP]});
})();
