/* G4-01 회전 좌표계: ① 도는 원판 위에서 굴린 공(위에서 내려다본 그림) ② 도는 지구의 바람과 진자.
   땅에서 본 자취와 원판에서 본 자취는 같은 시각끼리 같은 번호를 붙인다. 북반구처럼 반시계로 돈다. 계산은 G4-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_01;
  const {min, max, abs, round, floor, PI, sin, cos, hypot, atan2, sqrt} = Math, RAD = PI / 180;
  const TURN = C.orange, TURNT = C.orangeT, VEL = C.blue, TIME = '#46596a', BEND = C.plum, COR = C.red, CEN = C.green, GREY = '#76838f', LAT = '#2f7484', PULL = '#1d7f86';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7, dash) => { g.beginPath(); g.arc(x, y, r, a0, a1, a1 < a0); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const curl = (g, x, y, r, a0, a1, c, w) => {
    const d = a1 > a0 ? 1 : -1, L = abs(a1 - a0);
    if (L * r < 4) return;
    const e = a1 - d * min(L * .6, w * 2.4 / r);
    ring(g, x, y, r, c, w, a0, e);
    const p = [x + cos(a1) * r, y + sin(a1) * r], q = [x + cos(e) * r, y + sin(e) * r], n = [cos(e), sin(e)];
    pen.area(g, [p, [q[0] + n[0] * w * 1.8, q[1] + n[1] * w * 1.8], [q[0] - n[0] * w * 1.8, q[1] - n[1] * w * 1.8]], c);
  };
  const clip = (g, x, y, w, h, r, f) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); f(); g.restore(); };
  const frame = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = 'rgba(90,110,100,.28)'; g.lineWidth = 1.4; g.setLineDash([]); g.stroke(); };

  /* ══ 1. 원판 위의 공 ══ */
  const RD = M.R, UP = PI / 2;
  /* 위에서 본 사람. a 는 바라보는 방향(0 이면 위쪽) */
  const folk = (g, x, y, z, a, c, hair = '#4b3526') => {
    g.save(); g.translate(x, y); g.rotate(a);
    for (const q of [-1, 1]) { pen.line(g, [[q * .27 * z, .02 * z], [q * .2 * z, -.26 * z]], c, .13 * z); pen.dot(g, q * .19 * z, -.3 * z, .065 * z, '#f0c39c'); }
    oval(g, 0, 0, .34 * z, .19 * z, c); pen.dot(g, 0, -.02 * z, .17 * z, hair); oval(g, 0, -.13 * z, .1 * z, .05 * z, '#f0c39c');
    g.restore();
  };
  const tree = (g, x, y, r) => { pen.dot(g, x + r * .16, y + r * .2, r, 'rgba(60,90,40,.18)'); pen.dot(g, x, y, r, '#86b567'); pen.dot(g, x - r * .15, y - r * .16, r * .74, '#9cc97c'); pen.dot(g, x - r * .28, y - r * .3, r * .4, '#b7dc98'); };
  const AROUND = [[1.52, 38, .27], [1.78, 57, .34], [1.6, 141, .33], [1.86, 122, .25], [1.55, 222, .3], [1.85, 243, .36], [1.72, 308, .24], [2.2, 20, .4], [2.25, 163, .38], [2.3, 195, .34], [2.3, 345, .36], [2.6, 95, .4], [2.6, 268, .42]];
  /* 마당과 원판. B 는 {cx, cy, R}, a 는 원판이 돈 각, b 는 둘레의 풍경이 돈 각(원판에서 보면 거꾸로 돈다) */
  const yard = (g, B, a, b, o = {}) => {
    const {cx, cy, R} = B, P = (r, t) => [cx + R * r * cos(t), cy - R * r * sin(t)];
    if (!o.bare) {
      pen.dot(g, cx, cy, R * 1.24, '#efe5cb');
      for (const [r, t, s] of AROUND) { const p = P(r, t * RAD + b); tree(g, p[0], p[1], s * R * .6); }
      const [u, v] = P(1.38, -46 * RAD + b); folk(g, u, v, R * .34, -(-46 * RAD + b) - UP, '#5a8fc8');
      const q = 188 * RAD + b; g.save(); g.translate(...P(1.4, q)); g.rotate(-q); pen.box(g, -.06 * R, -.2 * R, .12 * R, .4 * R, 2, '#b98a5a'); pen.box(g, -.075 * R, -.2 * R, .03 * R, .4 * R, 1, '#8f6538'); g.restore();
    }
    pen.dot(g, cx + R * .02, cy + R * .035, R * 1.05, 'rgba(80,60,30,.22)');
    pen.dot(g, cx, cy, R * 1.05, '#8a6844'); pen.dot(g, cx, cy, R, '#f4e2bf');
    for (let i = 0; i < 12; i += 2) { const t = -(a + i * PI / 6 + PI / 12); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, t, t - PI / 6, true); g.closePath(); g.fillStyle = '#ecd3a6'; g.fill(); }
    for (const k of [.5, 1, 1.5]) ring(g, cx, cy, R * k / RD, 'rgba(150,110,60,.28)', 1.2);
    for (let i = 0; i < 12; i++) { const p = P(1.025, a + i * PI / 6 + PI / 12); pen.dot(g, p[0], p[1], R * .014 + .6, '#f3e2c4'); }
    /* 공을 굴리는 쪽의 노란 깃발 */
    g.save(); g.translate(...P(1.02, UP + a)); g.rotate(-a);
    pen.box(g, -.075 * R, -.035 * R, .15 * R, .08 * R, 2, '#e7a614'); pen.line(g, [[0, 0], [0, -.2 * R]], '#7b5a2e', max(1.6, R * .018)); pen.area(g, [[0, -.21 * R], [.15 * R, -.155 * R], [0, -.1 * R]], '#f0b01e');
    g.restore();
    if (o.rider !== 0) { const p = P(.2, a - UP); folk(g, p[0], p[1], R * .34, -a, '#c9693d'); }
  };
  const at = (B, [x, y]) => [B.cx + B.R * x / RD, B.cy - B.R * y / RD];
  const track = (f, T, n = 48) => Array.from({length: n + 1}, (_, i) => f(T * i / n));
  /* 시각 표: 같은 번호는 같은 때 */
  const mark = (g, p, n, c, small) => { const r = small ? 7.6 : 11; pen.dot(g, p[0], p[1], r, '#fff'); ring(g, p[0], p[1], r, c, small ? 1.6 : 2.2); pen.text(g, `${n}`, p[0], p[1] + .6, small ? 13 : 14, {halo: 0, c, w: 600}); };
  /* 굴린 뒤의 시간. 테두리에 닿으면 잠깐 멈춘다 */
  const roll = (m, T, o = {}) => {
    const k = o.k || .62, a = .6 + T / k, all = a + (o.rest || 2.4);
    if (still) return {t: T, end: 1};
    const u = o.once ? min(m.t, all - .01) : m.t % all, t = clamp((u - .6) * k, 0, T);
    return {t, end: t >= T, u};
  };
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 5 : 8), x1 = w - (small ? 5 : 16), y0 = A.y0 + (small ? 0 : 4), y1 = h - (small ? 6 : 16); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const two = m => {
    const {small} = m, Q = area(m), gap = small ? 6 : 12, W = (Q.W - gap) / 2, R = min(W * .5 - (small ? 13 : 30), Q.H * .5 - (small ? 23 : 42));
    return [0, 1].map(i => { const x = Q.x0 + i * (W + gap); return {x, y: Q.y0, w: W, h: Q.H, cx: x + W / 2, cy: Q.y0 + Q.H / 2 + (small ? 9 : 12), R}; });
  };
  const one = m => { const {small} = m, Q = area(m), cw = small ? 132 : clamp(Q.W * .34, 230, 290), W = Q.W - cw - (small ? 6 : 14), R = min(W * .5 - (small ? 10 : 24), Q.H * .5 - (small ? 14 : 32)); return {x: Q.x0, y: Q.y0, w: W, h: Q.H, cx: Q.x0 + W / 2, cy: Q.y0 + Q.H / 2 + (small ? 4 : 8), R, kx: Q.x0 + W + (small ? 6 : 14), kw: cw}; };
  const lawn = (g, B, f, r = 12, cs = ['#dcebc6', '#cbe0b0']) => { clip(g, B.x, B.y, B.w, B.h, r, () => { pen.fade(g, B.x, B.y, B.w, B.h, ...cs); f(); }); frame(g, B.x, B.y, B.w, B.h, r); };
  const names = (g, m, [L, Q], a, b) => { const px = m.small ? 13 : 16, d = m.small ? 14 : 24, z = m.small ? 5 : 12; pen.chip(g, a, L.x + z, L.y + d, px, {al: 'left', c: VEL}); pen.chip(g, b, Q.x + z, Q.y + d, px, {al: 'left', c: BEND}); };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#f4f8ee', '#fbfcf8');
  const ballR = B => max(4.6, B.R * .062);
  /* 두 눈으로 본 같은 공 */
  const eyes = (g, w, h, m, o) => {
    const {s, b, small} = m, sg = o.rev ? -1 : 1, W = s.w * sg, T = M.cross(s.v), q = o.wait ? {t: 0} : roll(m, T, {once: o.once}), P = two(m), [L, Q] = P, N = small ? 3 : 4, wd = small ? 2.4 : 4;
    back(g, w, h);
    lawn(g, L, () => {
      yard(g, L, W * q.t, 0);
      if (!o.hide) pen.line(g, track(t => at(L, M.ground(s.v, t)), T, 1), 'rgba(35,96,196,.25)', wd, [6, 5]);
      if (q.t) pen.line(g, [at(L, [0, 0]), at(L, M.ground(s.v, q.t))], VEL, wd);
      if (o.goal && !o.wait) goal(g, L, W * q.t, o.goal);
      if (o.goal && o.wait) goal(g, L, 0, o.goal);
    });
    lawn(g, Q, () => {
      yard(g, Q, 0, -W * q.t);
      if (o.old && (b.w !== s.w || b.v !== s.v)) pen.line(g, track(t => at(Q, M.disc(b.w, b.v, t)), M.cross(b.v)), 'rgba(110,122,134,.7)', wd * .8, [5, 4]);
      if (o.guess) [[0, '가'], [-1, '나'], [1, '다']].forEach(([k, n]) => { const f = t => at(Q, M.disc(k * .5, 1, t)), e = f(1.72); pen.line(g, track(f, 2), GREY, wd * .8, [5, 5]); pen.dot(g, e[0], e[1], small ? 9 : 13, '#fff'); pen.text(g, n, e[0], e[1] + .5, small ? 13 : 16, {halo: 0, w: 600}); });
      else if (!o.hide) pen.line(g, track(t => at(Q, M.disc(W, s.v, t)), T), 'rgba(160,58,148,.24)', wd, [6, 5]);
      if (q.t) pen.line(g, track(t => at(Q, M.disc(W, s.v, t)), q.t), BEND, wd);
      if (o.goal) goal(g, Q, 0, o.goal);
    });
    if (!o.hide || q.t) for (let i = 1; i <= N; i++) if (q.t >= T * i / N - 1e-9) { mark(g, at(L, M.ground(s.v, T * i / N)), i, VEL, small); mark(g, at(Q, M.disc(W, s.v, T * i / N)), i, BEND, small); }
    if (o.d && q.end) reach(g, Q, m, W, s.v);
    if (!q.end) { pen.ball(g, ...at(L, M.ground(s.v, q.t)), ballR(L), '#f0862e'); pen.ball(g, ...at(Q, M.disc(W, s.v, q.t)), ballR(L), '#f0862e'); }
    if (o.one) curl(g, L.cx, L.cy, L.R * 1.15, -UP, -UP - W, TURN, small ? 3 : 5);
    else curl(g, L.cx, L.cy, L.R * 1.15, -UP + .6 * sg, -UP - .55 * sg, TURN, small ? 3 : 5);
    names(g, m, P, '땅에서 본 모습', small ? '원판에서 본 모습' : '원판에 탄 사람이 본 모습');
    return P;
  };
  /* 깃발에서 공이 닿은 곳까지 테두리를 따라 잰 거리 */
  const reach = (g, B, m, W, v) => {
    const a = W * M.cross(v), {small} = m;
    if (abs(a) < .02) return;
    ring(g, B.cx, B.cy, B.R * 1.05, BEND, small ? 4 : 7, -UP, -UP + a);
    const t = -UP + clamp(a, -2.4, 2.4) * .5, r = B.R * (small ? .8 : .83);
    pen.chip(g, `${num(abs(RD * a), 1)} m`, B.cx + r * cos(t), B.cy + r * sin(t), small ? 13.5 : 18, {c: BEND});
  };
  /* 테두리에 앉은 친구: 깃발에서 오른쪽으로 d m */
  const goal = (g, B, a, d) => { const t = UP + a - d / RD, p = [B.cx + cos(t) * B.R * .9, B.cy - sin(t) * B.R * .9]; pen.dot(g, p[0], p[1], B.R * .19, 'rgba(47,143,138,.28)'); ring(g, p[0], p[1], B.R * .19, PULL, 2); folk(g, p[0], p[1], B.R * .32, -t - UP, '#2f8f8a'); };
  /* 땅의 눈: 공은 곧게, 원판은 그 밑에서 돈다 */
  const spinView = (g, w, h, m, o) => {
    const {s, small, fs} = m, B = one(m), T = M.cross(s.v), q = roll(m, T), wd = small ? 2.6 : 4.4, a = s.w * q.t, N = small ? 3 : 4;
    back(g, w, h);
    lawn(g, B, () => {
      yard(g, B, a, 0);
      if (a > .02) { g.beginPath(); g.moveTo(B.cx, B.cy); g.arc(B.cx, B.cy, B.R, -UP, -UP - a, true); g.closePath(); g.fillStyle = 'rgba(217,100,12,.2)'; g.fill(); pen.line(g, [[B.cx, B.cy], [B.cx - sin(a) * B.R, B.cy - cos(a) * B.R]], TURN, small ? 1.6 : 2.6, [6, 4]); }
      pen.line(g, [at(B, [0, 0]), at(B, [0, RD])], 'rgba(35,96,196,.25)', wd, [6, 5]);
      if (q.t) pen.line(g, [at(B, [0, 0]), at(B, M.ground(s.v, q.t))], VEL, wd);
      curl(g, B.cx, B.cy, B.R * 1.13, -UP, -UP - max(a, .001), TURN, small ? 3.4 : 6);
    });
    for (let i = 1; i <= N; i++) if (q.t >= T * i / N - 1e-9) mark(g, at(B, M.ground(s.v, T * i / N)), i, VEL, small);
    if (!q.end) pen.ball(g, ...at(B, M.ground(s.v, q.t)), ballR(B), '#f0862e');
    pen.chip(g, '땅에서 본 모습', B.x + (small ? 5 : 12), B.y + (small ? 14 : 24), small ? 13 : 16, {al: 'left', c: VEL});
    /* 스톱워치와 돈 각 */
    card(g, B.kx, B.y, B.kw, B.h);
    const cx = B.kx + B.kw / 2, r = small ? 27 : 60, y1 = B.y + B.h * .27, y2 = B.y + B.h * .72;
    pen.box(g, cx - r * .14, y1 - r * 1.32, r * .28, r * .24, 2, '#8794a0'); pen.dot(g, cx, y1, r * 1.1, '#5f6d7a'); pen.dot(g, cx, y1, r * .96, '#fff');
    for (let i = 0; i < 12; i++) { const t = i * PI / 6; pen.line(g, [[cx + sin(t) * r * .82, y1 - cos(t) * r * .82], [cx + sin(t) * r * .92, y1 - cos(t) * r * .92]], '#8794a0', i % 3 ? 1.2 : 2.2); }
    const th = q.t / 3 * PI; pen.line(g, [[cx - sin(th) * r * .16, y1 + cos(th) * r * .16], [cx + sin(th) * r * .8, y1 - cos(th) * r * .8]], COR, small ? 2 : 3.4); pen.dot(g, cx, y1, r * .08, '#23303b');
    pen.text(g, `${num(q.t, 1)}초`, cx, y1 + r * 1.1 + (small ? 12 : 20), small ? 15 : 22, {halo: 0, w: 600, c: TIME});
    const R2 = small ? 27 : 58; pen.dot(g, cx, y2, R2, '#f4e2bf'); g.beginPath(); g.moveTo(cx, y2); g.arc(cx, y2, R2, -UP, -UP - max(a, 1e-4), true); g.closePath(); g.fillStyle = TURN; g.fill(); ring(g, cx, y2, R2, '#8a6844', small ? 1.6 : 2.6);
    pen.text(g, small ? `${num(a, 1)} rad` : `${num(a, 1)} rad (${num(a / RAD)}°)`, cx, y2 + R2 + (small ? 11 : 20), small ? 15 : 20, {halo: 0, w: 600, c: TURNT});
  };
  /* 물감 묻은 공: 원판에 남은 자국 */
  const paint = (g, w, h, m) => {
    const {s, small} = m, P = two(m), [L, Q] = P, T = M.cross(s.v), q = roll(m, T, {k: .5}), wd = small ? 4 : 7, a = s.w * q.t;
    back(g, w, h);
    const ink = (B, f) => { if (!q.t) return; const p = track(f, q.t); pen.line(g, p, 'rgba(160,58,148,.4)', wd * 1.5); pen.line(g, p, BEND, wd * .8); for (let i = 1; i < 12; i++) { const t = T * i / 12; if (t < q.t) { const u = f(t); pen.dot(g, u[0] + (i % 3 - 1) * wd * .7, u[1] + (i % 2 ? .8 : -.8) * wd, wd * .3, BEND); } } };
    lawn(g, L, () => {
      yard(g, L, a, 0, {rider: 0});
      pen.line(g, [at(L, [0, 0]), at(L, [0, RD])], 'rgba(35,96,196,.6)', small ? 1.8 : 2.8, [6, 5]);
      ink(L, t => at(L, M.turn(M.disc(s.w, s.v, t), a)));
      curl(g, L.cx, L.cy, L.R * 1.14, -UP + .6, -UP - .55, TURN, small ? 3 : 5);
    });
    lawn(g, Q, () => { yard(g, Q, 0, 0, {bare: 1, rider: 0}); ink(Q, t => at(Q, M.disc(s.w, s.v, t))); }, 12, ['#f7f4ee', '#efe9dd']);
    const e = at(L, M.ground(s.v, q.t)); pen.dot(g, e[0], e[1], ballR(L) + (small ? 2 : 3), BEND); pen.ball(g, e[0], e[1], ballR(L), '#f0862e');
    names(g, m, P, '땅에서 본 모습', small ? '떼어 본 원판' : '원판만 떼어서 보면');
    if (!small) pen.chip(g, '점선은 공이 실제로 간 길', L.x + L.w / 2, L.y + L.h - 20, 15, {c: VEL});
  };
  /* 반지름만큼의 테두리가 1 rad */
  const arcView = (g, w, h, m) => {
    const {s, small} = m, B = one(m), a = M.angle(s.w, s.v), d = M.miss(s.w, s.v), wd = small ? 2.6 : 4.4, u = still ? 1 : clamp((m.t - .5) / 1.6, 0, 1), e = u * u * (3 - 2 * u);
    back(g, w, h);
    lawn(g, B, () => {
      yard(g, B, 0, 0, {bare: 1, rider: 0});
      g.beginPath(); g.moveTo(B.cx, B.cy); g.arc(B.cx, B.cy, B.R, -UP, -UP + a); g.closePath(); g.fillStyle = 'rgba(217,100,12,.22)'; g.fill();
      pen.line(g, track(t => at(B, M.disc(s.w, s.v, t)), M.cross(s.v)), BEND, wd);
      pen.line(g, [[B.cx, B.cy], [B.cx, B.cy - B.R]], TIME, small ? 2.2 : 3.6); pen.line(g, [[B.cx, B.cy], [B.cx + sin(a) * B.R, B.cy - cos(a) * B.R]], TIME, small ? 1.6 : 2.6, [6, 5]);
      /* 줄자: 반지름에 대었다가 테두리에 두른다 */
      ring(g, B.cx, B.cy, B.R * 1.05, '#f3d64f', small ? 6 : 11, -UP, -UP + a * e); for (let i = 0; i * .25 <= d * e + 1e-6; i++) { const t = -UP + i * .25 / RD, k = i % 4 ? .035 : .06; pen.line(g, [[B.cx + cos(t) * B.R * (1.05 + k), B.cy + sin(t) * B.R * (1.05 + k)], [B.cx + cos(t) * B.R * (1.05 - k), B.cy + sin(t) * B.R * (1.05 - k)]], '#7b5a2e', small ? 1.2 : 1.8); }
    }, 12, ['#f7f4ee', '#efe9dd']);
    pen.chip(g, '2 m', B.cx - (small ? 15 : 24), B.cy - B.R * .55, small ? 13.5 : 18, {c: TIME});
    pen.chip(g, `${num(a / RAD)}°`, B.cx + sin(a / 2) * B.R * .42, B.cy - cos(a / 2) * B.R * .42, small ? 13.5 : 18, {c: TURNT});
    pen.ball(g, B.cx + sin(a) * B.R * .97, B.cy - cos(a) * B.R * .97, ballR(B), '#f0862e');
    if (e > .98) pen.chip(g, `${trim(d, 1)} m`, B.cx + sin(a * .5) * B.R * (small ? .87 : .86), B.cy - cos(a * .5) * B.R * (small ? .87 : .86), small ? 13.5 : 18, {c: BEND});
    card(g, B.kx, B.y, B.kw, B.h);
    [['건너는 시간', `2 m ÷ ${trim(s.v)} m/s`, `${trim(M.cross(s.v), 1)}초`, TIME], ['그동안 돈 각', `${num(s.w, 1)} × ${trim(M.cross(s.v), 1)}초`, `${trim(a, 1)} rad`, TURNT], ['휘어 보이는 거리', `2 m × ${trim(a, 1)}`, `${trim(d, 1)} m`, BEND]].forEach(([n, f, v, c], i) => {
      const y = B.y + B.h * (.17 + i * .32), cx = B.kx + B.kw / 2;
      if (i) pen.line(g, [[B.kx + (small ? 12 : 26), y - B.h * .155], [B.kx + B.kw - (small ? 12 : 26), y - B.h * .155]], C.line, 1.4);
      pen.text(g, n, cx, y - (small ? 19 : 34), small ? 13 : 16, {halo: 0, c: C.soft}); pen.text(g, f, cx, y, small ? 13 : 17, {halo: 0}); pen.text(g, v, cx, y + (small ? 20 : 34), small ? 16 : 25, {halo: 0, w: 600, c});
    });
  };
  /* 옆으로 벗어난 거리: 떨어지는 공처럼 1 : 4 : 9 : 16 */
  const fall = (g, w, h, m) => {
    const {s, small} = m, P = two(m), [B, K] = P, T = M.cross(s.v), n = still ? 4 : min(4, floor(m.t % 7 / .9)), wd = small ? 2.4 : 4, col = ['#d79bcf', '#c777bd', '#b456a8', BEND];
    back(g, w, h);
    lawn(g, B, () => {
      yard(g, B, 0, 0, {bare: 1, rider: 0});
      pen.line(g, [at(B, [0, 0]), at(B, [0, RD])], TIME, small ? 1.6 : 2.6, [6, 5]);
      pen.line(g, track(t => at(B, M.disc(s.w, s.v, t)), T), 'rgba(160,58,148,.3)', wd);
      for (let i = 1; i <= n; i++) { const t = T * i / 4; ring(g, B.cx, B.cy, B.R * i / 4, col[i - 1], small ? 3.4 : 6, -UP, -UP + s.w * t); pen.ball(g, ...at(B, M.disc(s.w, s.v, t)), ballR(B), '#f0862e'); }
    }, 12, ['#f7f4ee', '#efe9dd']);
    card(g, K.x, K.y, K.w, K.h);
    const px = small ? 13 : 16, x0 = K.x + (small ? 24 : 48), y0 = K.y + (small ? 38 : 74), H = K.h - (small ? 62 : 124), dx = (K.w - (small ? 44 : 92)) / 3.3, X = i => x0 + dx * (i - .55), D = M.side(s.w, s.v, T), Y = t => y0 + H * M.side(s.w, s.v, t) / D;
    pen.text(g, small ? '벗어난 거리' : '0.5초마다 옆으로 벗어난 거리', K.x + K.w / 2, K.y + (small ? 13 : 26), px, {halo: 0, w: 600, c: BEND});
    pen.line(g, [[K.x + (small ? 8 : 20), y0], [K.x + K.w - (small ? 8 : 20), y0]], '#aab5be', 1.6);
    pen.line(g, track(t => [X(t / T * 4), Y(t)], T).filter(p => p[0] >= x0 - dx * .55), 'rgba(160,58,148,.28)', wd * .8, [5, 5]);
    for (let i = 1; i <= 4; i++) {
      const t = T * i / 4;
      pen.text(g, `${trim(t, 1)}초`, X(i), y0 - (small ? 9 : 16), px, {halo: 0, c: TIME});
      if (i > n) continue;
      pen.line(g, [[X(i), y0], [X(i), Y(t)]], col[i - 1], small ? 6 : 12); pen.ball(g, X(i), Y(t), ballR(B), '#f0862e');
      const up = i === 4; pen.text(g, small ? `${i * i}` : `${trim(M.side(s.w, s.v, t), 2)} m`, X(i) + (small ? 0 : up ? -14 : 0), Y(t) + (up ? (small ? 15 : -26) : small ? 15 : 24), px, {al: up && !small ? 'right' : 'center', w: 600, c: BEND});
      if (!small) pen.text(g, `${i * i}배`, X(i) + (up ? -14 : 0), Y(t) + (up ? -4 : 46), 15, {al: up ? 'right' : 'center', c: C.soft});
    }
    if (!small) { pen.text(g, '간 거리 × 돈 각', K.x + 26, K.y + K.h - 78, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, 'vt × ωt', K.x + 26, K.y + K.h - 54, 18, {al: 'left', halo: 0, w: 600}); pen.text(g, '= ½ × (2ωv) × t²', K.x + 26, K.y + K.h - 28, 18, {al: 'left', halo: 0, w: 600, c: BEND}); }
    pen.chip(g, small ? '원판에서 본 모습' : '원판에서 본 모습', B.x + (small ? 5 : 12), B.y + (small ? 14 : 24), px, {al: 'left', c: BEND});
  };
  /* 원판에 탄 사람이 더하는 두 힘 */
  const forces = (g, w, h, m) => {
    const {s, small} = m, B = one(m), T = M.cross(s.v), q = roll(m, T, {k: .3, rest: 1.6}), k = B.R * .4, wd = small ? 2.8 : 5;
    back(g, w, h);
    const arrows = (t, a) => { const p = M.disc(s.w, s.v, t), u = M.discV(s.w, s.v, t), f = M.fict(s.w, p, u), o = at(B, p); g.save(); g.globalAlpha = a; for (const [v, c] of [[f.cen, CEN], [f.cor, COR]]) pen.arrow(g, o[0], o[1], o[0] + v[0] * k, o[1] - v[1] * k, c, wd); g.restore(); return o; };
    lawn(g, B, () => {
      yard(g, B, 0, -s.w * q.t);
      pen.line(g, track(t => at(B, M.disc(s.w, s.v, t)), T), 'rgba(160,58,148,.45)', small ? 2.2 : 3.6);
      for (const t of [0, 1, 2]) if (t <= T) { const o = arrows(t, .3); pen.dot(g, o[0], o[1], ballR(B) * .8, 'rgba(240,134,46,.5)'); }
      const o = arrows(q.t, 1); pen.ball(g, o[0], o[1], ballR(B), '#f0862e');
      /* 가만히 앉은 아이 */
      const c = at(B, [-1.62, -.62]); folk(g, c[0], c[1], B.R * .36, atan2(-.62, 1.62) + UP + .74, '#7a5fb0'); const l = hypot(1.62, .62), z = s.w * s.w * l * k; pen.arrow(g, c[0], c[1], c[0] - 1.62 / l * z, c[1] + .62 / l * z, CEN, wd);
    });
    pen.chip(g, small ? '원판에서 본 모습' : '원판에 탄 사람이 본 모습', B.x + (small ? 5 : 12), B.y + (small ? 14 : 24), small ? 13 : 16, {al: 'left', c: BEND});
    card(g, B.kx, B.y, B.kw, B.h);
    const cx = B.kx + B.kw / 2, px = small ? 13 : 16;
    [[CEN, '원심력', 'mω²r', '바깥쪽으로', '멀수록 커요'], [COR, '코리올리 힘', '2mωv', '가는 방향의 오른쪽', '빠를수록 커요']].forEach(([c, n, f, a, b], i) => {
      const y = B.y + B.h * (.04 + i * .5), z = B.h * .46;
      if (i) pen.line(g, [[B.kx + 14, y], [B.kx + B.kw - 14, y]], C.line, 1.4);
      pen.text(g, n, cx, y + z * .16, small ? 14 : 19, {halo: 0, w: 600, c}); pen.text(g, f, cx, y + z * .4, small ? 17 : 27, {halo: 0, w: 600, c}); pen.text(g, a, cx, y + z * .66, px, {halo: 0}); pen.text(g, b, cx, y + z * .85, px, {halo: 0, c: C.soft});
    });
  };
  /* 빙글빙글 도는 우주 정거장: 반지름 100 m, 1분에 3바퀴 */
  const wheel = (g, w, h, m, show) => {
    const {small} = m, Q = area(m), R = min(Q.H * .43, Q.W * .3), cx = Q.x0 + Q.W * (small ? .36 : .42), cy = Q.y0 + Q.H / 2, a = still ? .3 : m.t * 3 * 2 * PI / 60;
    back(g, w, h);
    clip(g, Q.x0, Q.y0, Q.W, Q.H, 14, () => {
      pen.fade(g, Q.x0, Q.y0, Q.W, Q.H, '#1c2547', '#35406e');
      for (let i = 0; i < 70; i++) pen.dot(g, Q.x0 + (i * 137.5 + 20) % Q.W, Q.y0 + (i * 71.3 + 9) % Q.H, i % 6 ? .9 : 1.7, 'rgba(255,255,255,.75)');
      oval(g, Q.x1 - Q.W * .04, Q.y1 + Q.H * .32, Q.W * .28, Q.W * .28, '#4d8fd0'); oval(g, Q.x1 - Q.W * .07, Q.y1 + Q.H * .33, Q.W * .16, Q.W * .1, 'rgba(255,255,255,.35)', -.3);
      ring(g, cx, cy, R, '#dfe6ef', R * .17); ring(g, cx, cy, R * 1.085, '#9fb0c4', R * .03); ring(g, cx, cy, R * .915, '#c99c5e', R * .03);
      for (let i = 0; i < 4; i++) { const t = -a + i * UP; pen.line(g, [[cx, cy], [cx + cos(t) * R * .9, cy + sin(t) * R * .9]], '#b9c5d4', R * .05); }
      for (let i = 0; i < 16; i++) { const t = -a + i * PI / 8 + .2; ring(g, cx, cy, R, i % 8 ? '#7fb2e2' : '#f0a24a', R * .07, t, t + .17); }
      pen.dot(g, cx, cy, R * .16, '#e6ecf3'); pen.dot(g, cx, cy, R * .08, '#7fb2e2');
      curl(g, cx, cy, R * .42, .9, -.5, '#ffb36b', small ? 3 : 5);
      /* 바닥에 선 사람: 발이 바깥쪽 */
      const p = -a + UP + .22, z = R * .34; g.save(); g.translate(cx + cos(p) * R * .9, cy + sin(p) * R * .9); g.rotate(p - UP);
      for (const q of [-1, 1]) pen.line(g, [[q * .07 * z, -.05 * z], [q * .05 * z, -.38 * z]], '#a9c3e6', .11 * z); pen.box(g, -.14 * z, -.72 * z, .28 * z, .38 * z, .07 * z, '#ee935a'); for (const q of [-1, 1]) pen.line(g, [[q * .13 * z, -.66 * z], [q * .2 * z, -.42 * z]], '#ee935a', .08 * z); pen.dot(g, 0, -.84 * z, .12 * z, '#f1c7a1'); g.beginPath(); g.arc(0, -.86 * z, .125 * z, PI, 0); g.fillStyle = '#4b3526'; g.fill();
      g.restore();
    });
    pen.span(g, cx, cy, cx - R * .98, cy, '#ffe08a', small ? 2 : 3, small ? 4 : 7); pen.chip(g, '100 m', cx - R * .5, cy - (small ? 14 : 22), small ? 13.5 : 18, {c: '#8a5a00'});
    const x = Q.x1 - (small ? 8 : 24); pen.chip(g, '1분에 3바퀴', x, Q.y0 + (small ? 18 : 36), small ? 13.5 : 18, {al: 'right', c: TURNT});
    if (show) pen.chip(g, `${num(M.gravity(100, 3), 1)} m/s²`, x, Q.y0 + Q.H * .5, small ? 16 : 26, {al: 'right', c: CEN});
    if (!small) pen.text(g, '사람은 크게 그렸어요', x, Q.y1 - 20, 15, {al: 'right', halo: 0, c: '#e8edf8'});
  };

  const disc = {
    k: '원판', nick: '도는 원판',
    s: {w: .5, v: 1}, b: {w: .5, v: 1}, act: 'w', cols: '1.05fr 1fr 1.05fr 1.1fr',
    n: {
      w: {i: 1, at: [0, 0], n: '원판이 도는 빠르기', u: 'rad/s', d: 1, min: 0, max: 1.5, step: .1, x0: 0, c: TURN, t: TURNT},
      v: {i: 1, at: [0, 1], n: '공의 속력', u: 'm/s', d: 1, min: 1, max: 4, step: .5, x0: 1, c: VEL, fmt: x => trim(x, 1)},
      T: {at: [1, 1], n: '테두리까지 걸린 시간', u: '초', d: 1, c: TIME, f: s => M.cross(s.v), lo: () => 0, e: s => `2 m ÷ ${tint(VEL, trim(s.v, 1) + ' m/s')}`},
      a: {at: [2, .5], n: '그동안 원판이 돈 각', u: 'rad', d: 1, c: TURN, t: TURNT, f: s => M.angle(s.w, s.v), lo: () => 0, e: s => `${tint(TURNT, num(s.w, 1))} × ${tint(TIME, trim(M.cross(s.v), 1) + '초')} (${num(M.angle(s.w, s.v) / RAD)}°)`},
      d: {at: [3, .5], n: '휘어 보이는 거리', u: 'm', d: 1, c: BEND, f: s => M.miss(s.w, s.v), lo: () => 0, e: s => `반지름 2 m × ${tint(TURNT, num(M.angle(s.w, s.v), 1))}`},
    },
    l: [['w', 'a', '빨리 돌수록'], ['v', 'T'], ['T', 'a', '오래 걸릴수록'], ['a', 'd', '돈 만큼 비껴나요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '원판에 탄 사람에게는<br>공이 어떻게 굴러갈까요?', p: '반시계 방향으로 도는 원판 가운데에서 노란 깃발 쪽으로 공을 똑바로 굴려요. 공은 아주 잘 굴러서 원판이 끌고 가지 못해요.',
        s: {w: .5, v: 1}, show: [], fix: 1, ui: {eyes: 1, wait: 1, guess: 1, hide: 1}, ask: ['가: 곧게', '나: 왼쪽으로', '다: 오른쪽으로'],
        a: {h: '오른쪽으로 휘어서<br>굴러가요', show: [], ui: {eyes: 1}, p: ['땅에서 보면 정말 곧게 가요. 그런데 그동안 깃발이 왼쪽으로 돌아가 버려요. 같은 번호는 같은 순간이에요.', '휘는 것은 맞아요. 깃발이 왼쪽으로 돌아가니 공은 깃발의 오른쪽으로 가요. 같은 번호는 같은 순간이에요.', '맞아요. 땅에서 보면 곧게 가지만, 그동안 깃발이 왼쪽으로 돌아가 버려요. 같은 번호는 같은 순간이에요.']},
        go: '누구 말이 맞을까요?',
      },
      {
        k: '돈 각', h: '공이 가는 동안<br>원판이 밑에서 돌아요', p: '공은 2 m를 1 m/s로 가니 2초 걸려요. 원판은 1초에 0.5 rad씩 도니까 그동안 1 rad, 약 57° 돌아요. 1 rad은 반지름만큼의 테두리가 차지하는 각이에요.',
        s: {w: .5, v: 1}, show: ['T', 'a'], lit: ['w', 'v', 'T', 'a'], fix: 1, ui: {spin: 1},
      },
      {
        k: '물감', h: '공에 물감을 묻히면<br>원판에 휜 자국이 남아요', p: '공은 점선을 따라 곧게 가는데, 물감이 묻은 자리는 원판을 따라 돌아가요. 그래서 원판에는 휜 선이 그려져요. 두 사람의 말이 모두 맞아요.',
        s: {w: .5, v: 1}, show: ['T', 'a'], lit: [], fix: 1, ui: {paint: 1},
      },
      {
        k: '거리', h: '깃발에서 2 m 옆으로<br>벗어나요', p: '원판이 돈 각만큼 깃발이 비껴나요. 반지름이 2 m이니 1 rad이면 테두리를 따라 2 m예요. 천천히 굴리면 오래 걸려서 더 많이 휘어 보여요.',
        s: {w: .5, v: 1}, fix: 1, ui: {arc: 1},
      },
      {
        k: '제곱', h: '옆으로 벗어난 거리가<br>떨어지는 공처럼 늘어요', p: '간 거리도, 돈 각도 시간에 비례해요. 둘을 곱하면 1배, 4배, 9배, 16배예요. 그래서 옆으로 <b>2ωv</b>의 가속도로 떨어지는 것과 똑같아요.',
        s: {w: .5, v: 1}, show: ['T', 'a', 'd'], lit: ['w', 'v', 'd'], fix: 1, ui: {fall: 1},
      },
      {
        k: '두 힘', h: '원판 위에서 계산하려면<br>힘 두 개를 더해요', p: '미는 물체는 없지만 이 두 힘을 더하면 원판 위에서도 F = ma가 맞아요. 바깥으로 미는 것이 <b>원심력</b>, 움직일 때만 옆으로 미는 것이 <b>코리올리 힘</b>이에요. 화살표는 1 kg에 작용하는 크기예요.',
        s: {w: .5, v: 1}, show: ['T', 'a', 'd'], lit: [], fix: 1, ui: {force: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.w < .05 ? '돌지 않는 원판에서는<br>곧게 가요' : `${trim(s.w, 1)} rad/s로 돌면<br>${trim(M.miss(s.w, s.v), 1)} m 휘어 보여요`), p: '주황 화살표의 끝을 끌거나 막대를 움직여 보세요. 화살표는 원판이 1초에 도는 각이에요. 회색 점선은 처음 자취예요.',
        s: {w: 1, v: 1}, b: {w: .5, v: 1}, ui: {eyes: 1, d: 1, old: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '깃발에서 1 m 옆에 앉은<br>친구에게 공을 보내세요', p: '원판은 0.5 rad/s로 돌아요. 공은 깃발 쪽으로 똑바로 굴려요. 공의 속력을 얼마로 할까요?',
            s: {w: .5, v: 1}, b: {w: .5, v: 1}, act: 'v', show: ['T'], fix: ['w'], ui: {eyes: 1, goal: 1, wait: 1, hide: 1}, btn: '굴리기', throw: m => .7 + M.cross(m.s.v) / .62, after: {d: 1, wait: 0, hide: 0},
            ok: m => abs(m.s.v - 2) < .01, yes: '맞았어요. 2 m/s예요', yp: '1 m 옆은 1 ÷ 2 = 0.5 rad이에요. 0.5 rad/s로 그만큼 도는 데 1초 걸려요. 1초에 2 m를 가려면 2 m/s예요.',
            no: ({s}) => `깃발에서 ${trim(M.miss(s.w, s.v), 2)} m 옆에 닿았어요. ${s.v < 2 ? '더 빨리 굴리면 덜 휘어요.' : '조금 천천히 굴리면 더 휘어요.'}`,
          },
          {
            h: '우주 정거장 바닥에서 느끼는<br>중력은 얼마일까요?', p: '반지름 100 m인 바퀴 모양 정거장이 1분에 3바퀴 돌아요. 바닥에 가만히 선 사람에게는 원심력이 무게예요.',
            s: {w: .5, v: 1}, b: {w: .5, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {wheel: 1}, after: {wheel: 2}, ask: ['약 3 m/s²', '약 10 m/s²', '약 31 m/s²'], ok: 1,
            yes: '맞았어요. 지구와 거의 같아요', yp: '1분에 3바퀴는 3 × 2π ÷ 60 = 0.314 rad/s예요. <b>ω²r</b> = 0.314² × 100 = 9.9 m/s²이에요.',
            why: ['0.314 × 10의 값에 가까워요. 반지름은 100 m예요.', '', '각속도를 한 번만 곱했어요. 원심력에는 두 번 곱해요.'],
          },
          {
            h: '땅에 선 사람이 보기에<br>공을 옆으로 미는 힘은?', p: '원판에 탄 사람은 공이 오른쪽으로 휘니 옆으로 미는 힘이 있다고 말해요.',
            s: {w: .5, v: 1}, b: {w: .5, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {eyes: 1}, ask: ['코리올리 힘 2mωv', '원심력 mω²r', '그런 힘은 없다'], ok: 2,
            yes: '맞았어요. 땅에서는 힘이 없어요', yp: '땅에서 보면 공은 곧게, 같은 빠르기로 가요. 원심력과 코리올리 힘은 도는 자리에서 운동을 설명하려고 더한 관성력이에요.',
            why: ['땅에서 본 공의 길을 보세요. 옆으로 휘었나요?', '땅에서 본 공은 빨라지지도 휘지도 않아요.', ''],
          },
          {
            h: '원판이 시계 방향으로 돌면<br>공은 어느 쪽으로 휘어 보일까요?', p: '이번에는 원판을 거꾸로 돌려요. 가운데에서 깃발 쪽으로 똑바로 굴려요.',
            s: {w: .5, v: 1}, b: {w: .5, v: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {eyes: 1, rev: 1, wait: 1, hide: 1}, after: {wait: 0, hide: 0}, then: m => { m.t = 0; }, ask: ['왼쪽으로', '오른쪽으로', '휘지 않는다'], ok: 0,
            yes: '맞았어요. 왼쪽으로 휘어요', yp: '이번에는 깃발이 오른쪽으로 돌아가요. 그래서 공은 깃발의 왼쪽으로 가요. 지구의 북반구와 남반구가 꼭 이렇게 달라요.',
            why: ['', '반시계 방향으로 돌 때의 답이에요. 깃발이 어느 쪽으로 돌아가는지 보세요.', '깃발은 여전히 움직여요. 공이 닿을 때 깃발은 다른 곳에 있어요.'],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const L = two(m)[0], a = UP + m.s.w;
      return [{id: 'w', x: L.cx + cos(a) * L.R * 1.15, y: L.cy - sin(a) * L.R * 1.15, r: 34}];
    },
    pull(m, id, x, y) { const L = two(m)[0], a = atan2(L.cy - y, x - L.cx), t = a - UP; m.set({w: clamp(round((t < -PI ? t + 2 * PI : t) * 10) / 10, 0, 1.5)}, 'w'); m.t = 0; },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.spin) spinView(g, w, h, m);
      else if (ui.paint) paint(g, w, h, m);
      else if (ui.arc) arcView(g, w, h, m);
      else if (ui.fall) fall(g, w, h, m);
      else if (ui.force) forces(g, w, h, m);
      else if (ui.wheel) wheel(g, w, h, m, ui.wheel === 2);
      else {
        eyes(g, w, h, m, {wait: ui.wait, guess: ui.guess, hide: ui.hide, d: ui.d, old: ui.old, rev: ui.rev, goal: ui.goal, once: ui.goal, one: ui.k});
        for (const k of disc.knobs(m)) pen.knob(g, k.x, k.y, TURN, -m.s.w, m.hot === k.id || m.hold === k.id, m.small ? 11 : 13);
      }
    },
  };

  /* ══ 2. 도는 지구 ══ */
  const SEOUL = 37.6, LAND = {
    eurasia: [[-10, 36], [-9, 43], [-2, 44], [-4, 48], [3, 51], [8, 54], [10, 57], [6, 60], [12, 66], [25, 71], [40, 67], [60, 69], [75, 73], [100, 77], [115, 74], [140, 73], [170, 70], [180, 68], [178, 63], [163, 60], [160, 53], [156, 51], [155, 58], [142, 59], [135, 54], [141, 52], [135, 44], [130, 42], [129, 36], [126, 34], [126, 39], [121, 39], [118, 38], [122, 37], [120, 34], [122, 30], [117, 24], [110, 21], [106, 20], [109, 13], [105, 9], [100, 13], [103, 2], [98, 9], [97, 17], [90, 22], [80, 15], [77, 8], [73, 18], [67, 25], [57, 26], [50, 30], [56, 26], [60, 22], [52, 15], [43, 13], [35, 28], [35, 36], [27, 37], [26, 40], [20, 38], [13, 45], [9, 44], [3, 43], [0, 39], [-5, 36]],
    africa: [[-6, 35], [10, 37], [11, 33], [20, 31], [32, 31], [37, 20], [43, 12], [51, 12], [40, -3], [40, -15], [35, -24], [27, -34], [18, -34], [12, -17], [13, -5], [9, 4], [-5, 5], [-13, 9], [-17, 15], [-16, 22], [-10, 30]],
    australia: [[114, -22], [122, -18], [130, -12], [137, -12], [140, -17], [142, -11], [146, -19], [153, -27], [150, -37], [144, -38], [138, -34], [131, -31], [124, -33], [115, -34]],
    namerica: [[-168, 66], [-156, 71], [-125, 70], [-95, 72], [-82, 68], [-95, 60], [-80, 52], [-78, 62], [-65, 60], [-56, 52], [-65, 45], [-76, 35], [-81, 26], [-84, 30], [-97, 27], [-97, 20], [-88, 21], [-83, 9], [-95, 16], [-105, 20], [-112, 30], [-124, 40], [-125, 49], [-135, 58], [-152, 59], [-165, 55], [-158, 60]],
    samerica: [[-79, 8], [-62, 10], [-50, 0], [-35, -6], [-39, -18], [-48, -28], [-58, -38], [-66, -45], [-68, -54], [-74, -50], [-71, -30], [-70, -18], [-81, -5]],
    japan: [[130, 32], [136, 34], [141, 36], [142, 43], [145, 44], [141, 45], [139, 38], [132, 35]], greenland: [[-55, 60], [-45, 60], [-22, 70], [-20, 80], [-50, 82], [-70, 78], [-55, 70]],
    borneo: [[109, 1], [117, 7], [119, 1], [115, -4], [110, -3]], sumatra: [[95, 5], [104, -2], [106, -6], [100, -1]], guinea: [[131, -1], [141, -3], [150, -10], [138, -8]],
    antarctica: Array.from({length: 24}, (_, i) => [i * 15 - 180, -72 + 4 * sin(i * 1.7)]).concat([[180, -90], [-180, -90]]),
  };
  /* 적도 쪽에서 본 지구. lon 은 가운데로 보이는 경도 */
  const globe = (g, cx, cy, r, lon) => {
    const P = ([l, b]) => { const a = (l - lon) * RAD, q = b * RAD; let x = cos(q) * sin(a), y = sin(q); if (cos(a) < 0) { const n = hypot(x, y) || 1; x /= n; y /= n; } return [cx + x * r, cy - y * r]; };
    pen.dot(g, cx, cy, r * 1.07, 'rgba(150,200,240,.3)');
    const s = g.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r); s.addColorStop(0, '#8ed0f2'); s.addColorStop(1, '#2f78bd'); pen.dot(g, cx, cy, r, s);
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    for (const k in LAND) { const L = LAND[k]; if (k !== 'antarctica' && !L.some(([l]) => cos((l - lon) * RAD) > 0)) continue; pen.area(g, L.map(P), k === 'antarctica' || k === 'greenland' ? '#eef4f7' : '#7fb77a'); }
    for (let b = -60; b <= 60; b += 30) pen.line(g, [[cx - cos(b * RAD) * r, cy - sin(b * RAD) * r], [cx + cos(b * RAD) * r, cy - sin(b * RAD) * r]], b ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.75)', b ? 1 : 1.6);
    for (let i = 0; i < 6; i++) { const a = ((i * 30 - lon) % 180 + 180) % 180 - 90; g.beginPath(); g.ellipse(cx, cy, abs(sin(a * RAD)) * r, r, 0, a > 0 ? -PI / 2 : PI / 2, a > 0 ? PI / 2 : PI * 1.5); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.stroke(); }
    const d = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .5, cx, cy, r * 1.02); d.addColorStop(0, 'rgba(10,30,70,0)'); d.addColorStop(1, 'rgba(10,30,70,.32)'); pen.dot(g, cx, cy, r, d);
    g.restore();
  };
  /* 둘레의 위도 lat 자리에 선 사람과 작은 원판. 돌아가는 축 화살표와, 그 가운데 땅을 돌리는 몫(연직 방향) */
  const spot = (g, G, lat, o = {}) => {
    const {cx, cy, r, small} = G, a = lat * RAD, n = [cos(a), -sin(a)], u = [-sin(a), -cos(a)], p = [cx + n[0] * r, cy + n[1] * r], L = o.L || r * .44, z = r * .15, S = sin(a) * L;
    g.save(); g.translate(p[0], p[1]); g.rotate(-a + PI / 2); oval(g, 0, -2, z, z * .3, '#8a6844'); oval(g, 0, -z * .12 - 2, z * .92, z * .26, '#f4e2bf'); g.restore();
    if (!o.arrow) return p;
    const q = [p[0], p[1] - L], e = [p[0] + n[0] * S, p[1] + n[1] * S];
    if (abs(S) > 3 && abs(lat) < 88) pen.line(g, [q, e], 'rgba(255,255,255,.7)', small ? 1.2 : 1.8, [4, 4]);
    pen.arrow(g, p[0], p[1], q[0], q[1], '#ffc48f', small ? 2.6 : 4.4);
    if (abs(S) > 3) pen.arrow(g, p[0], p[1], e[0], e[1], '#ff7f1f', small ? 3.4 : 6);
    return p;
  };
  const space = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eef2fb', '#f8f9fd');
  const night = (g, x, y, w, h, r, f) => clip(g, x, y, w, h, r, () => { pen.fade(g, x, y, w, h, '#1c2547', '#3a4674'); for (let i = 0; i < 60; i++) pen.dot(g, x + (i * 137.5 + 20) % w, y + (i * 71.3 + 9) % h, i % 6 ? .9 : 1.6, 'rgba(255,255,255,.7)'); f(); });
  /* 위에서 내려다본 작은 원판과 사람 */
  const turnTable = (g, x, y, r, a, c = '#c9693d') => { yard(g, {cx: x, cy: y, R: r}, a, 0, {bare: 1, rider: 0}); folk(g, x, y, r * .8, -a, c); };
  /* 위도마다 땅이 도는 빠르기 */
  const lats = (g, w, h, m) => {
    const {small} = m, Q = area(m), t = still ? .9 : m.t, gw = small ? Q.W * .5 : Q.W * .5, r = min(gw * .34, Q.H * .34), G = {cx: Q.x0 + gw * (small ? .4 : .42), cy: Q.y0 + Q.H * .58, r, small}, deg = t * 36;   // 화면에서는 10초에 하루
    space(g, w, h);
    night(g, Q.x0, Q.y0, gw, Q.H, 12, () => {
      pen.line(g, [[G.cx, G.cy - r * 1.62], [G.cx, G.cy + r * 1.25]], 'rgba(255,190,130,.55)', small ? 1.4 : 2.2, [6, 5]);
      globe(g, G.cx, G.cy, r, 150 - deg % 360);
      curl(g, G.cx, G.cy - r * 1.22, r * .2, PI * .95, .1 * PI, '#ffb36b', small ? 2.4 : 4);
      for (const l of [90, SEOUL, 0]) spot(g, G, l, {arrow: 1});
    });
    const x0 = Q.x0 + gw + (small ? 6 : 12), cw = Q.x1 - x0, ch = (Q.H - (small ? 8 : 20)) / 3;
    [[90, '북극', '#5a8fc8'], [SEOUL, small ? '서울' : '서울 37.6°', '#c9693d'], [0, '적도', '#2f8f8a']].forEach(([l, n, c], i) => {
      const y = Q.y0 + i * (ch + (small ? 4 : 10)), R = ch * .4, a = M.spin(l) / 360 * deg * RAD;
      card(g, x0, y, cw, ch, small ? 8 : 12); turnTable(g, x0 + R * 1.05 + (small ? 9 : 24), y + ch / 2, R, a, c);
      const tx = x0 + R * 2.1 + (small ? 17 : 52);
      pen.text(g, n, tx, y + ch * .3, small ? 13 : 17, {al: 'left', halo: 0, w: 600}); pen.text(g, `${small ? '' : '하루에 '}${num(M.spin(l))}°`, tx, y + ch * .68, small ? 16 : 24, {al: 'left', halo: 0, w: 600, c: TURNT});
    });
  };
  /* 푸코 진자 */
  const hall = (g, w, h, m, o) => {
    const {small} = m, Q = area(m), sw = small ? 150 : clamp(Q.W * .38, 240, 310), W = Q.W - sw - (small ? 6 : 12), lat = o.lat, rate = M.spin(lat) / 24, end = o.end || 24, sp = o.sp || 2.4, hr = still ? end : o.once ? min(end, m.t * sp) : min(end, m.t % (end / sp + 2) * sp), run = hr < end;
    space(g, w, h);
    clip(g, Q.x0, Q.y0, W, Q.H, 12, () => {
      const cx = Q.x0 + W / 2, fy = Q.y0 + Q.H * .77, rx = min(W * .4, Q.H * .62), ry = rx * .3, top = Q.y0 - 10;
      pen.fade(g, Q.x0, Q.y0, W, Q.H * .58, '#f1e7d8', '#e6d8c2'); pen.fade(g, Q.x0, Q.y0 + Q.H * .58, W, Q.H * .42, '#cbb798', '#dccbb0');
      for (const k of [.1, .32, .68, .9]) { const x = Q.x0 + W * k, b = W * .065; pen.box(g, x - b, Q.y0 + Q.H * .1, b * 2, Q.H * .4, [b, b, 0, 0], '#bcd6ea'); pen.line(g, [[x, Q.y0 + Q.H * .1], [x, Q.y0 + Q.H * .5]], '#f1e7d8', small ? 2 : 4); pen.line(g, [[x - b, Q.y0 + Q.H * .3], [x + b, Q.y0 + Q.H * .3]], '#f1e7d8', small ? 2 : 4); }
      oval(g, cx, fy + 3, rx * 1.16, ry * 1.2, '#a98b62'); oval(g, cx, fy, rx * 1.12, ry * 1.14, '#f6efdf');
      const psi = UP - rate * hr * RAD, F = (k, t) => [cx + rx * k * cos(t), fy - ry * k * sin(t)];
      /* 지나간 자국: 한 시간마다 */
      for (let i = 0; i <= hr; i++) pen.line(g, [F(.86, UP - rate * i * RAD), F(-.86, UP - rate * i * RAD)], `rgba(160,58,148,${small ? .2 : .26})`, small ? 1.2 : 2);
      const pins = []; for (let i = 0; i < 36; i++) { const t = i * PI / 18, d = ((UP - t) % PI + PI) % PI, down = d * 180 / PI <= rate * hr + 1; pins.push([F(1, t), down]); }
      const pin = ([p, down]) => (down ? pen.line(g, [p, [p[0] + (small ? 4 : 8), p[1] + 1]], '#c9a35e', small ? 2 : 3.4) : pen.line(g, [p, [p[0], p[1] - (small ? 6 : 13)]], '#d9822b', small ? 2 : 3.4));
      pins.filter(q => q[0][1] < fy).forEach(pin);
      const A = run ? sin(m.t * 3.4) : .86, b = F(A * .86, psi), by = b[1] - ry * .2 - (small ? 7 : 14) - A * A * ry * .12;
      oval(g, b[0], b[1], small ? 9 : 17, small ? 3 : 6, 'rgba(70,45,15,.25)');
      pen.line(g, [[cx, top], [b[0], by]], '#7d8791', small ? 1.4 : 2.2); pen.ball(g, b[0], by, small ? 9 : 17, '#d8a53a'); pen.area(g, [[b[0] - (small ? 2 : 4), by + (small ? 8 : 15)], [b[0] + (small ? 2 : 4), by + (small ? 8 : 15)], [b[0], by + (small ? 14 : 26)]], '#8f6a1f');
      pins.filter(q => q[0][1] >= fy).forEach(pin);
    });
    frame(g, Q.x0, Q.y0, W, Q.H, 12);
    if (o.name) pen.chip(g, `${lat < 0 ? '남위' : '북위'} ${trim(abs(lat), 1)}°`, Q.x0 + (small ? 6 : 14), Q.y1 - (small ? 16 : 28), small ? 14 : 20, {al: 'left', c: LAT});
    if (!small) pen.chip(g, '빨리 감은 화면', Q.x0 + 12, Q.y0 + 24, 14, {al: 'left', c: C.soft});
    const x0 = Q.x0 + W + (small ? 6 : 12), cx = x0 + sw / 2, R = min(sw * .5 - (small ? 14 : 34), Q.H * .27), cy = Q.y0 + Q.H * .43;
    card(g, x0, Q.y0, sw, Q.H);
    pen.text(g, '위에서 본 자국', cx, Q.y0 + (small ? 14 : 28), small ? 13 : 16, {halo: 0, c: C.soft});
    pen.dot(g, cx, cy, R, '#f6efdf'); ring(g, cx, cy, R, '#a98b62', small ? 2 : 4);
    const an = rate * hr, dir = an < 0 ? -1 : 1;
    if (o.goal) { const t = UP - o.goal * RAD; pen.line(g, [[cx - cos(t) * R * 1.1, cy + sin(t) * R * 1.1], [cx + cos(t) * R * 1.1, cy - sin(t) * R * 1.1]], CEN, small ? 2.6 : 4, [5, 4]); }
    for (let i = 0; i <= hr; i++) { const t = UP - rate * i * RAD; pen.line(g, [[cx - cos(t) * R * .9, cy + sin(t) * R * .9], [cx + cos(t) * R * .9, cy - sin(t) * R * .9]], `rgba(160,58,148,${i ? .24 : .7})`, i ? 1.6 : small ? 2 : 3); }
    const t = UP - an * RAD; pen.line(g, [[cx - cos(t) * R * .9, cy + sin(t) * R * .9], [cx + cos(t) * R * .9, cy - sin(t) * R * .9]], BEND, small ? 3 : 5);
    pen.dot(g, cx + cos(t) * R * .9, cy - sin(t) * R * .9, small ? 4 : 7, '#d8a53a');
    if (abs(an) > 6) curl(g, cx, cy, R * .5, -UP, -UP + min(abs(an), 340) * RAD * dir, TURN, small ? 2.6 : 4.4);
    pen.text(g, `${num(hr)}시간 뒤`, cx, Q.y0 + Q.H * .82, small ? 13.5 : 17, {halo: 0, c: TIME, w: 600}); pen.text(g, o.hide ? '?' : `${num(abs(an))}°`, cx, Q.y0 + Q.H * .92, small ? 17 : 26, {halo: 0, c: TURNT, w: 600});
  };
  /* 바다 위의 바람: 1시간 동안 간 길을 눈금대로 그린다 */
  const seaIn = (g, x, y, w, h) => { pen.fade(g, x, y, w, h, '#b9dcf0', '#d6ecf5'); const n = clamp(round(w * h / 9000), 5, 34); for (let i = 0; i < n; i++) { const a = x + (i * .618 + .07) % 1 * w, b = y + (i + .5) / n * h; g.beginPath(); g.arc(a, b, 7, PI * 1.15, PI * 1.85); g.arc(a + 12.5, b, 7, PI * 1.15, PI * 1.85); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.stroke(); } };
  const isle = (g, x, y, r, k = 0) => { const p = Array.from({length: 18}, (_, i) => { const t = i * PI / 9, q = r * (1 + .16 * sin(t * 3 + k) + .1 * sin(t * 5 + 2 * k)); return [x + cos(t) * q * 1.25, y + sin(t) * q]; }); pen.area(g, p.map(([a, b]) => [x + (a - x) * 1.12, y + (b - y) * 1.12]), '#f1e3bd'); pen.area(g, p, '#a9cf95'); pen.dot(g, x - r * .3, y - r * .15, r * .3, '#8fbd79'); pen.dot(g, x + r * .4, y + r * .1, r * .22, '#8fbd79'); };
  const windMap = (g, B, m, s, o = {}) => {
    const {small} = m, km = (B.h - (small ? 44 : 84)) / 72 * min(1, o.fit || 1), x0 = B.x + B.w * (o.px || .42), y0 = B.y + B.h - (small ? 20 : 40), T = 3.4, u = still ? 1 : clamp(m.t % (T + 2) / T, 0, 1), dist = s.v * 3.6, D = M.bend(s.v, s.lat) / 1000, scl = min(1, 72 / dist), K = km * scl, f = q => [x0 + D * q * q * K, y0 - dist * q * K], wd = small ? 3 : 5;
    clip(g, B.x, B.y, B.w, B.h, 12, () => {
      seaIn(g, B.x, B.y, B.w, B.h); isle(g, x0 - (small ? 4 : 8), y0 + (small ? 8 : 16), small ? 15 : 30, 1); isle(g, x0 - B.w * .3, B.y + B.h * .34, small ? 11 : 26, 2.6); isle(g, x0 + B.w * .36, B.y + B.h * .62, small ? 13 : 30, 4);
      pen.line(g, [[x0, y0], [x0, y0 - dist * K]], TIME, small ? 1.6 : 2.6, [6, 5]);
      pen.line(g, track(q => f(q), 1), 'rgba(255,255,255,.7)', wd * 1.9);
      if (u > .01) pen.line(g, track(q => f(q), u), VEL, wd);
      for (const q of [.25, .5, .75, 1]) if (u >= q) { const p = f(q); if (abs(D * q * q * K) > 3) pen.line(g, [[x0, p[1]], p], BEND, small ? 2 : 3); pen.dot(g, p[0], p[1], small ? 3.4 : 5.4, VEL); }
      /* 바람에 실려 가는 구름 */
      const p = f(u), z = small ? 6 : 12; for (const [a, b, r] of [[-.9, .1, .8], [0, -.25, 1.05], [.95, .1, .75], [.1, .3, .8]]) pen.dot(g, p[0] + a * z, p[1] + b * z, r * z, 'rgba(255,255,255,.95)');
    });
    frame(g, B.x, B.y, B.w, B.h, 12);
    if (u === 1) {
      const p = f(1), sg = D < 0 ? -1 : 1, near = abs(D * K) < 2;
      pen.chip(g, near ? '휘지 않아요' : `${small ? '' : sg > 0 ? '오른쪽으로 ' : '왼쪽으로 '}${num(abs(D), 1)} km`, near ? p[0] : p[0] + sg * (small ? 12 : 22), p[1] + (small ? 1 : 0), small ? 13.5 : 18, {al: sg > 0 ? 'left' : 'right', c: BEND, W: B.x + B.w});
      if (o.km) pen.chip(g, `${num(dist)} km`, x0 - sg * (small ? 8 : 16), y0 - dist * K * .5, small ? 13.5 : 17, {al: sg > 0 ? 'right' : 'left', c: TIME});
    }
    return {x0, y0, f, K, D};
  };
  const wind = (g, w, h, m) => {
    const {s, small} = m, Q = area(m), cw = small ? 138 : clamp(Q.W * .34, 230, 290), B = {x: Q.x0, y: Q.y0, w: Q.W - cw - (small ? 6 : 12), h: Q.H};
    space(g, w, h); windMap(g, B, m, s, {km: 1});
    const x = Q.x1 - cw, cx = x + cw / 2, D = M.bend(s.v, s.lat) / 1000, px = small ? 13 : 16, u = still ? 1 : clamp(m.t % 5.4 / 3.4, 0, 1);
    card(g, x, Q.y0, cw, Q.H); pen.text(g, '옆으로 휜 거리', cx, Q.y0 + (small ? 16 : 32), px, {halo: 0, w: 600, c: BEND});
    [.25, .5, .75, 1].forEach((q, i) => { const y = Q.y0 + Q.H * (.24 + i * .19), on = u >= q, bl = x + (small ? 46 : 84), bw = cw - (small ? 106 : 164); pen.text(g, `${q * 60}분`, x + (small ? 8 : 20), y, px, {al: 'left', halo: 0, c: TIME}); if (!on) return; pen.box(g, bl, y - (small ? 5 : 9), max(2, bw * q * q), small ? 10 : 18, 2, BEND); pen.text(g, `${num(D * q * q, 1)} km`, x + cw - (small ? 6 : 18), y, px, {al: 'right', halo: 0, w: 600, c: BEND}); });
    if (!small) pen.text(g, '바람 20 m/s, 서울의 위도', B.x + B.w - 16, B.y + 24, 15, {al: 'right', c: C.soft});
  };
  /* 구름 소용돌이. dir 1 이면 반시계로 돈다(안으로 들어가며 도는 방향으로 감긴다) */
  const storm = (g, cx, cy, R, rot, dir, a = 1) => {
    const L = [], rn = i => { const v = sin(i * 127.1 + 3.7) * 43758.5; return v - floor(v); };
    for (let k = 0; k < 4; k++) for (let i = 0; i < 44; i++) {
      const j = k * 44 + i, q = i / 43 * (k % 2 ? .82 : 1), r = R * (.12 + .88 * q) * (1 + (rn(j) - .5) * .16), th = dir * (rot - 1.75 * Math.log(.12 + .88 * q) + k * PI / 2 + (rn(j + 500) - .5) * .3);
      L.push([cx + r * cos(th), cy - r * sin(th), R * (.075 + .07 * rn(j + 900)) * (1.3 - .55 * q), q]);
    }
    g.save(); g.globalAlpha = a;
    pen.dot(g, cx, cy, R * .4, 'rgba(255,255,255,.55)');
    for (const [x, y, r] of L) pen.dot(g, x + r * .25, y + r * .35, r, 'rgba(70,100,140,.13)');
    for (const [x, y, r, q] of L) pen.dot(g, x, y, r, `rgba(255,255,255,${.85 - .5 * q})`);
    pen.dot(g, cx, cy, R * .13, 'rgba(255,255,255,.95)'); pen.dot(g, cx, cy, R * .05, '#5f93bd');
    g.restore();
  };
  const low = (g, x, y, small) => { pen.dot(g, x, y, small ? 12 : 21, '#fff'); ring(g, x, y, small ? 12 : 21, COR, small ? 2 : 3); pen.text(g, '저', x, y + 1, small ? 14 : 23, {halo: 0, c: COR, w: 600}); };
  /* 저기압으로 모여드는 바람 */
  const TRK = {}; const tracks = f => TRK[f] || (TRK[f] = Array.from({length: 8}, (_, i) => M.swirl(f, i * PI / 4 + .2)));
  const gather = (g, w, h, m, o) => {
    const {small} = m, Q = area(m), cx = Q.x0 + Q.W * .5, cy = Q.y0 + Q.H * .5, R = min(Q.W * .42, Q.H * .44), L = tracks(1.6 * o.dir), t = still ? 40 : m.t % 6.2 / 4.4 * 130;
    space(g, w, h);
    clip(g, Q.x0, Q.y0, Q.W, Q.H, 12, () => {
      seaIn(g, Q.x0, Q.y0, Q.W, Q.H); isle(g, Q.x0 + Q.W * .1, Q.y0 + Q.H * .22, small ? 15 : 34, 2); isle(g, Q.x1 - Q.W * .1, Q.y1 - Q.H * .2, small ? 17 : 38, 4.4);
      for (const k of [.36, .68, 1]) ring(g, cx, cy, R * k * 1.06, 'rgba(70,89,106,.3)', 1.4);
      const P = ([x, y]) => [cx + x * R, cy - y * R];
      if (o.ask) for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .2; pen.arrow(g, cx + cos(a) * R, cy - sin(a) * R, cx + cos(a) * R * .42, cy - sin(a) * R * .42, PULL, small ? 3.4 : 6); }
      else {
        if (o.cloud) storm(g, cx, cy, R * 1.06, still ? 0 : m.t * .8, o.dir, o.cloud);
        if (!o.only) for (const p of L) { const q = p.slice(0, max(2, min(p.length, floor(t)))); pen.line(g, q.map(P), 'rgba(255,255,255,.75)', small ? 5 : 9); pen.line(g, q.map(P), VEL, small ? 2.4 : 4.2); const e = q.at(-1); if (t < p.length) { const v = hypot(e[2], e[3]) || 1, z = small ? 11 : 20, a = P(e); pen.arrow(g, a[0] - e[2] / v * z * .3, a[1] + e[3] / v * z * .3, a[0] + e[2] / v * z, a[1] - e[3] / v * z, VEL, small ? 2.6 : 4.4); } }
        if (o.force) {
          /* 한 덩어리에 작용하는 두 힘 */
          const p = L[3], e = p[min(p.length - 1, 9)], r = hypot(e[0], e[1]), v = hypot(e[2], e[3]), a = P(e), z = R * .3;
          pen.dot(g, a[0], a[1], small ? 5 : 9, '#fff'); pen.arrow(g, a[0], a[1], a[0] - e[0] / r * z, a[1] + e[1] / r * z, PULL, small ? 3.4 : 6); pen.arrow(g, a[0], a[1], a[0] + e[3] / v * z * .82 * o.dir, a[1] + e[2] / v * z * .82 * o.dir, COR, small ? 3.4 : 6); pen.dot(g, a[0], a[1], small ? 3.6 : 6, VEL);
        }
      }
      if (!o.only) low(g, cx, cy, small);
    });
    frame(g, Q.x0, Q.y0, Q.W, Q.H, 12);
    const px = small ? 13 : 16;
    if (o.force) [['기압이 낮은 쪽으로 미는 힘', '미는 힘', PULL], ['오른쪽으로 휘게 하는 코리올리 힘', '코리올리 힘', COR]].forEach(([a, b, c], i) => pen.chip(g, small ? b : a, Q.x0 + (small ? 5 : 12), Q.y1 - (small ? 40 : 60) + i * (small ? 26 : 34), px, {al: 'left', c}));
    if (o.ask) pen.chip(g, small ? '공기가 모여들어요' : '기압이 낮은 가운데로 공기가 모여들어요', Q.x0 + (small ? 5 : 12), Q.y0 + (small ? 14 : 24), px, {al: 'left', c: PULL});
    if (o.where) pen.chip(g, o.where, Q.x0 + (small ? 5 : 12), Q.y0 + (small ? 14 : 24), px, {al: 'left', c: TIME});
    if (o.way) { curl(g, cx, cy, R * 1.16, -.5, -.5 - 1.3 * o.dir, TURN, small ? 4 : 7); }
  };
  /* 지구와 바람 지도 나란히 */
  const play = (g, w, h, m) => {
    const {s, small} = m, Q = area(m), gw = Q.W * (small ? .44 : .42), G = earthGeo(m);
    space(g, w, h);
    night(g, Q.x0, Q.y0, gw, Q.H, 12, () => {
      pen.line(g, [[G.cx, G.cy - G.r * 1.3], [G.cx, G.cy + G.r * 1.3]], 'rgba(255,190,130,.55)', small ? 1.4 : 2.2, [6, 5]);
      globe(g, G.cx, G.cy, G.r, still ? 150 : 150 - m.t * 14 % 360);
      pen.line(g, [[G.cx - cos(s.lat * RAD) * G.r, G.cy - sin(s.lat * RAD) * G.r], [G.cx + cos(s.lat * RAD) * G.r, G.cy - sin(s.lat * RAD) * G.r]], '#ffe08a', small ? 2 : 3);
      spot(g, G, s.lat, {arrow: 1, L: G.r * .5});
    });
    const B = {x: Q.x0 + gw + (small ? 6 : 12), y: Q.y0, w: Q.W - gw - (small ? 6 : 12), h: Q.H};
    windMap(g, B, m, s, {px: s.lat < 0 ? .64 : .36, km: !small});
    const k = small ? 23 : 48, cx = s.lat < 0 ? B.x + k + (small ? 6 : 26) : B.x + B.w - k - (small ? 6 : 26), cy = small ? B.y + B.h - k - 5 : B.y + k + 10;
    if (abs(s.lat) > 5) { storm(g, cx, cy, k, still ? 0 : m.t * 1.1, s.lat < 0 ? -1 : 1); if (!small) pen.text(g, `태풍은 ${s.lat < 0 ? '시계' : '반시계'} 방향`, cx, cy + k + 14, 14, {c: TIME}); }
  };
  const earthGeo = m => { const {small} = m, Q = area(m), gw = Q.W * (small ? .44 : .42), r = min(gw * .33, Q.H * .34); return {cx: Q.x0 + gw * .43, cy: Q.y0 + Q.H * .52, r, small}; };
  /* 세면대와 태풍을 견준다 */
  const basin = (g, w, h, m, o) => {
    const {small} = m, Q = area(m), W = o ? Q.W * .5 : Q.W, cx = Q.x0 + W * .5, cy = Q.y0 + Q.H * .54, R = min(W * .42, Q.H * .42), t = still ? 1 : m.t;
    space(g, w, h);
    clip(g, Q.x0, Q.y0, Q.W, Q.H, 12, () => {
      pen.fade(g, Q.x0, Q.y0, Q.W, Q.H, '#e8dccb', '#d9c8b0');
      oval(g, cx + 3, cy + 8, R * 1.28, R * 1.02, 'rgba(90,70,40,.22)'); oval(g, cx, cy, R * 1.28, R, '#ffffff'); oval(g, cx, cy + R * .02, R * 1.14, R * .87, '#dfe8ee'); oval(g, cx, cy + R * .05, R * 1.04, R * .78, '#a9d6ee');
      for (let i = 0; i < 5; i++) { g.beginPath(); for (let j = 0; j <= 60; j++) { const q = j / 60, r = R * .74 * (1 - q * .9), a = i * PI * 2 / 5 + q * 4.6 + t * 1.6; const x = cx + cos(a) * r * 1.3, y = cy + R * .05 + sin(a) * r * .95; if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = small ? 1.6 : 2.8; g.stroke(); }
      oval(g, cx, cy + R * .05, R * .13, R * .1, '#5e6b77'); ring(g, cx, cy + R * .05, R * .07, '#aeb9c3', small ? 1.4 : 2.4);
      const y = cy - R * .92; pen.box(g, cx - R * .1, y - R * .16, R * .2, R * .42, R * .08, '#b8c3cd'); pen.box(g, cx - R * .075, y - R * .13, R * .06, R * .34, R * .03, '#eef2f5'); for (const q of [-1, 1]) { pen.dot(g, cx + q * R * .34, y, R * .1, '#c6d0d8'); pen.dot(g, cx + q * R * .34, y, R * .045, q < 0 ? COR : VEL); }
    });
    frame(g, Q.x0, Q.y0, Q.W, Q.H, 12);
    if (!o) return;
    const x = Q.x0 + W + (small ? 4 : 10), cw = Q.x1 - x - (small ? 6 : 14), px = small ? 13 : 16; card(g, x, Q.y0 + (small ? 6 : 14), cw, Q.H - (small ? 12 : 28));
    [['세면대', '물 10 cm/s, 2초', `${num(M.bend(.1, SEOUL, 2) * 1000, 2)} mm`, BEND], ['태풍 바람', '20 m/s, 1시간', `${num(M.bend(20, SEOUL) / 1000, 1)} km`, BEND]].forEach(([a, b, c, k], i) => { const y = Q.y0 + Q.H * (.1 + i * .43), xx = x + cw / 2; if (i) pen.line(g, [[x + 14, y - Q.H * .02], [x + cw - 14, y - Q.H * .02]], C.line, 1.4); pen.text(g, a, xx, y + Q.H * .07, small ? 14 : 19, {halo: 0, w: 600}); pen.text(g, b, xx, y + Q.H * .17, px, {halo: 0, c: C.soft}); pen.text(g, c, xx, y + Q.H * .295, small ? 17 : 28, {halo: 0, w: 600, c: k}); });
  };

  const side = l => (abs(l) < .5 ? '휘지 않아요' : l > 0 ? '오른쪽' : '왼쪽');
  const earth = {
    k: '지구', nick: '도는 지구',
    s: {lat: SEOUL, v: 20}, b: {lat: SEOUL, v: 20}, act: 'lat', cols: '1.05fr 1fr 1.1fr 1.15fr',
    n: {
      lat: {i: 1, at: [0, 0], n: '위도', u: '°', min: -90, max: 90, step: 1, x0: -90, c: LAT, fmt: x => `${abs(x) < .5 ? '적도 ' : x > 0 ? '북위 ' : '남위 '}${trim(abs(x), 1)}`},
      v: {i: 1, at: [0, 1], n: '바람의 속력', u: 'm/s', min: 5, max: 50, step: 5, x0: 0, c: VEL},
      W: {at: [1, 0], n: '하루 동안 도는 각', u: '°', c: TURN, t: TURNT, f: s => M.spin(s.lat), fmt: x => num(abs(x)), e: s => `360° × sin ${tint(LAT, trim(abs(s.lat), 1) + '°')}`},
      a: {at: [2, .5], n: '코리올리 가속도', u: 'mm/s²', d: 2, c: COR, f: s => M.cor(s.v, s.lat) * 1000, fmt: x => num(abs(x), 2), e: s => `2ω × ${tint(VEL, num(s.v) + ' m/s')} × sin ${tint(LAT, trim(abs(s.lat), 1) + '°')}`},
      d: {at: [3, .5], n: '1시간 동안 휜 거리', un: s => (abs(s.lat) < .5 ? 'km' : `km ${side(s.lat)}`), d: 1, c: BEND, f: s => M.bend(s.v, s.lat) / 1000, fmt: x => num(abs(x), 1), e: s => `½ × ${tint(COR, num(abs(M.cor(s.v, s.lat)) * 1000, 2) + ' mm/s²')} × 1시간²`},
    },
    l: [['lat', 'W', '극으로 갈수록'], ['W', 'a'], ['v', 'a', '빠를수록'], ['a', 'd', '오래 쌓여요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '우리나라로 오는 태풍은<br>어느 쪽으로 돌까요?', p: '태풍의 가운데는 기압이 낮아서 둘레의 공기가 모여들어요. 하늘에서 내려다보면 구름은 어느 쪽으로 돌까요?',
        show: [], fix: 1, ui: {ask: 1}, ask: ['반시계 방향', '시계 방향', '태풍마다 다르다'],
        a: {h: '언제나 반시계 방향으로<br>돌아요', show: [], ui: {cloud: 1, way: 1}, p: ['맞아요. 북반구에서는 모든 태풍이 이렇게 돌아요. 땅이 원판처럼 돌고 있기 때문이에요.', '그 반대예요. 북반구에서는 모든 태풍이 이렇게 돌아요. 땅이 원판처럼 돌고 있기 때문이에요.', '북반구에서는 모든 태풍이 똑같이 이렇게 돌아요. 땅이 원판처럼 돌고 있기 때문이에요.']},
        go: '땅이 돈다고요?',
      },
      {
        k: '도는 땅', h: '우리가 선 땅도<br>제자리에서 돌고 있어요', p: '북극에 서면 발밑이 하루에 한 바퀴 돌아요. 적도에서는 옆으로 실려 갈 뿐 제자리에서 돌지 않아요. 옅은 화살표가 지구가 도는 빠르기, 진한 화살표가 그 가운데 발밑을 돌리는 몫이에요.',
        s: {lat: SEOUL, v: 20}, show: ['W'], lit: ['lat', 'W'], fix: 1, ui: {lats: 1},
      },
      {
        k: '진자', h: '진자가 흔들리는 방향이<br>하루에 220° 돌아가요', p: '진자는 그대로 흔들리는데 밑에서 땅이 반시계로 돌아요. 그래서 진자가 시계 방향으로 돌아가는 것처럼 보여요. 서울에서 한 바퀴는 약 39시간이에요. 이것이 <b>푸코 진자</b>예요.',
        s: {lat: SEOUL, v: 20}, show: ['W'], lit: ['lat', 'W'], fix: 1, ui: {pend: 1},
      },
      {
        k: '바람', h: '1시간 분 바람은 오른쪽으로<br>11.5 km 휘어요', p: '원판 위의 공과 똑같아요. 땅이 왼쪽으로 도니 바람은 오른쪽으로 비껴가요. 코리올리 가속도는 1.78 mm/s²밖에 안 되지만 1시간 쌓이면 커져요. 지도의 거리는 눈금대로 그렸어요.',
        s: {lat: SEOUL, v: 20}, fix: 1, ui: {wind: 1},
      },
      {
        k: '태풍', h: '모여들다 오른쪽으로 비껴서<br>반시계 소용돌이가 돼요', p: '사방에서 가운데로 가던 공기가 저마다 오른쪽으로 비껴가요. 가운데를 왼쪽에 두고 돌게 되니 반시계 방향이에요.',
        s: {lat: SEOUL, v: 20}, show: ['W', 'a', 'd'], lit: ['a'], fix: 1, ui: {swirl: 1, force: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(s.lat) < .5 ? '적도에서는<br>바람이 휘지 않아요' : `${s.lat > 0 ? '북위' : '남위'} ${trim(abs(s.lat), 1)}°에서는 바람이<br>${side(s.lat)}으로 휘어요`), p: '지구 위의 점을 끌어 위도를 바꿔 보세요. 남반구로 내려가면 땅이 거꾸로 돌아서 휘는 쪽도 바뀌어요. 코리올리 가속도는 <b>2ωv sin(위도)</b>예요.',
        s: {lat: 60, v: 20}, b: {lat: SEOUL, v: 20}, ui: {play: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '진자가 6시간에 45° 도는<br>위도를 찾아보세요', p: '초록 점선까지 돌아야 해요. 북반구에서 찾아보세요. 하루에 도는 각은 360° × sin(위도)예요.',
            s: {lat: 60, v: 20}, b: {lat: 60, v: 20}, show: [], fix: ['v'], ui: {pend: 1, goal: 45, wait: 1}, btn: '6시간 흔들기', throw: () => 3.3, after: {wait: 0},
            ok: m => m.s.lat === 30, yes: '맞았어요. 북위 30°예요', yp: '6시간은 하루의 4분의 1이니 하루에는 45 × 4 = 180° 돌아요. 360° × sin θ = 180°에서 sin θ = 0.5이니 30°예요.',
            no: ({s}) => (s.lat <= 0 ? '남반구에서는 반대로 돌고, 적도에서는 돌지 않아요. 북반구에서 찾아보세요.' : `6시간 동안 ${num(M.spin(s.lat) / 4)}° 돌았어요. ${s.lat < 30 ? '극 쪽으로 더 가 보세요.' : '적도 쪽으로 내려가 보세요.'}`),
          },
          {
            h: '서울에서 진자가 90° 도는 데<br>몇 시간 걸릴까요?', p: '서울에서는 하루에 220° 돌아요.',
            s: {lat: SEOUL, v: 20}, b: {lat: SEOUL, v: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {pend: 1, stop: 1}, after: {quarter: 1, stop: 0}, then: m => { m.t = 0; }, ask: ['6시간', '약 10시간', '약 39시간'], ok: 1,
            yes: '맞았어요. 약 10시간이에요', yp: '90 ÷ 220 × 24시간 = 9.8시간이에요. 6시간은 하루에 360° 도는 북극에서의 값이에요.',
            why: ['하루에 한 바퀴 도는 북극에서의 값이에요. 서울은 더 천천히 돌아요.', '', '한 바퀴 도는 데 걸리는 시간이에요.'],
          },
          {
            h: '세면대 물이 도는 방향은<br>무엇이 정할까요?', p: '마개를 뽑으면 물이 소용돌이치며 내려가요. 물은 1초에 10 cm쯤 흐르고 2초면 가운데에 닿아요.',
            s: {lat: SEOUL, v: 20}, b: {lat: SEOUL, v: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {basin: 1}, after: {basin: 2}, ask: ['지구가 도는 방향', '물에 남아 있던 흐름', '지구의 자기장'], ok: 1,
            yes: '맞았어요. 코리올리 힘은 너무 약해요', yp: '코리올리 가속도는 중력의 100만분의 1이에요. 2초 동안 0.02 mm도 못 휘게 해요. 물을 받을 때 생긴 흐름과 세면대의 모양이 훨씬 커요.',
            why: ['코리올리 힘이 2초 동안 물을 얼마나 휘게 할지 떠올려 보세요. 바람은 1시간이나 쌓였어요.', '', '물은 자석에 거의 끌리지 않아요.'],
          },
          {
            h: '남반구의 저기압에서는<br>공기가 어느 쪽으로 돌까요?', p: '오스트레일리아 쪽 바다의 저기압이에요. 하늘에서 내려다본다고 생각해 보세요.',
            s: {lat: -30, v: 20}, b: {lat: -30, v: 20}, show: [], keep: 1, lit: [], fix: 1, ui: {ask: 1, south: 1}, after: {ask: 0, swirl: 1, cloud: .55, way: 1}, then: m => { m.t = 0; }, ask: ['반시계 방향', '시계 방향', '돌지 않는다'], ok: 1,
            yes: '맞았어요. 시계 방향이에요', yp: '남반구의 땅은 위에서 보면 시계 방향으로 돌아요. 모여드는 공기가 왼쪽으로 비껴가니 시계 방향으로 돌아요.',
            why: ['북반구의 답이에요. 남극에서 내려다보면 지구는 어느 쪽으로 돌까요?', '', '남반구의 땅도 돌고 있어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = earthGeo(m), a = m.s.lat * RAD; return [{id: 'lat', x: G.cx + cos(a) * G.r, y: G.cy - sin(a) * G.r, r: 34}]; },
    pull(m, id, x, y) { const G = earthGeo(m); m.set({lat: clamp(round(atan2(G.cy - y, max(1, x - G.cx)) / RAD), -90, 90)}, 'lat'); m.t = 0; },
    draw(g, w, h, m) {
      const {ui, s} = m;
      if (ui.lats) lats(g, w, h, m);
      else if (ui.pend) hall(g, w, h, m, ui.goal ? {lat: s.lat, goal: ui.goal, once: 1, end: ui.wait ? 1e-3 : 6, sp: 2, hide: ui.wait, name: 1} : ui.quarter ? {lat: SEOUL, end: 9.83, once: 1, sp: 3} : ui.stop ? {lat: SEOUL, end: 1e-3} : {lat: SEOUL});
      else if (ui.wind) wind(g, w, h, m);
      else if (ui.basin) basin(g, w, h, m, ui.basin === 2);
      else if (ui.play) { play(g, w, h, m); for (const k of earth.knobs(m)) pen.knob(g, k.x, k.y, LAT, s.lat * -RAD + UP, m.hot === k.id || m.hold === k.id, m.small ? 11 : 13); }
      else gather(g, w, h, m, {ask: ui.ask, dir: ui.south ? -1 : 1, cloud: ui.cloud, only: ui.cloud && !ui.swirl, force: ui.force, way: ui.way, where: ui.ask ? '' : ui.south ? '남반구' : '북반구'});
    },
  };
  Flow.add('G4-01', {parts: [disc, earth]});
})();
