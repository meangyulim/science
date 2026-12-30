/* G1-07 회전 운동 방정식: 무쇠 도르래에 걸린 두 추, 한쪽 끝이 바닥에 붙은 채 넘어지는 막대. 계산은 G1-07-model.js (g = 10 m/s²)
   도르래는 반지름 0.2 m 인 속이 찬 원판, 가벼운 쪽 추는 늘 1 kg, 막대는 3 kg */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_07;
  const {min, max, abs, round, PI, sin, cos, tan, atan2, cbrt} = Math, RAD = PI / 180;
  const IRON = '#4d5b68', HV = C.orange, HVT = C.orangeT, LT = C.blue, ACC = C.plum, SUM = C.green, DIF = C.red, MASS = '#7b5a2e', GREY = '#76838f';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const at = (g, x, y, a, z, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,70,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  /* 휘어진 화살표: a0 에서 a1 로 (캔버스 각) */
  const curl = (g, x, y, r, a0, a1, c, w) => {
    const d = a1 > a0 ? 1 : -1, e = a1 - d * min(abs(a1 - a0) * .5, w * 2.2 / r);
    g.beginPath(); g.arc(x, y, r, a0, e, d < 0); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash([]); g.stroke();
    const p = [x + cos(a1) * r, y + sin(a1) * r], q = [x + cos(e) * r, y + sin(e) * r], n = [cos(e), sin(e)];
    pen.area(g, [p, [q[0] + n[0] * w * 1.7, q[1] + n[1] * w * 1.7], [q[0] - n[0] * w * 1.7, q[1] - n[1] * w * 1.7]], c);
  };
  /* 글이 놓이는 왼쪽은 옅게 */
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 50, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 49, h);
    g.fillStyle = s; g.fillRect(x - 50, 0, 90, h);
  };

  /* ══ 1. 도르래 ══ */
  const DROP = .7, WAIT = .9, SLOW = .5, REST = 1.6;
  const aOf = s => M.acc(s.M, s.m), T1 = s => M.heavy(s.M, s.m), T2 = s => M.light(s.M, s.m);
  /* 작업장: 벽의 판자, 들보, 선반, 바닥 */
  const shop = (g, w, h, m, G) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 50 : 0, W = w - x0;
    pen.fade(g, 0, 0, w, h, '#eef1f3', '#faf8f4');
    for (let i = 0, d = small ? 36 : 74; x0 + i * d < w; i++) pen.line(g, [[x0 + i * d, 0], [x0 + i * d, G.fl]], 'rgba(120,130,140,.13)', 1.4);
    /* 공구를 건 판 */
    const px = w - (small ? 74 : 176), py = G.yb + (small ? 26 : 66), z = small ? .46 : 1;
    if (!m.ui.twin && !m.ui.pair && !m.ui.tape && !m.ui.share && !m.ui.two) at(g, px, py, 0, z, () => {
      g.globalAlpha = .5;
      pen.box(g, 0, 0, 140, 96, 6, '#dccfb8');
      pen.line(g, [[24, 16], [24, 62]], '#8b97a2', 7); pen.box(g, 12, 10, 24, 14, 3, '#6b7680');
      pen.line(g, [[62, 18], [62, 48]], '#b5483a', 9); pen.line(g, [[62, 48], [62, 78]], '#8b97a2', 4);
      ring(g, 104, 28, 12, '#8b97a2', 6); pen.line(g, [[104, 40], [104, 80]], '#8b97a2', 7);
    });
    pen.fade(g, 0, G.fl, w, h - G.fl, '#c9b190', '#b79c78');
    pen.box(g, 0, G.fl, w, small ? 2 : 4, 0, '#a78b64');
    pen.box(g, x0, G.yb - (small ? 9 : 20), W, small ? 9 : 20, 0, '#b88f5c');
    pen.box(g, x0, G.yb - (small ? 3 : 6), W, small ? 3 : 6, 0, '#987243');
    for (let i = 0; i < 9; i++) pen.line(g, [[x0 + W * i / 9, G.yb - (small ? 6 : 13)], [x0 + W * (i + .6) / 9, G.yb - (small ? 6 : 13)]], 'rgba(110,75,35,.28)', 1.2);
    veil(g, m, h, '249,249,248');
  };
  const geo = m => {
    const {w, h, A, small} = m, yb = A.y0 + (small ? 2 : 14), fl = h - (small ? 12 : 34), z = (fl - yb) / 1.76, W = w - A.x0;
    return {yb, fl, z, r: M.R * z, cy: yb + .33 * z, W, top: .36 * z, mid: A.x0 + W * .5, k: small ? 1.7 : 3};
  };
  /* 도르래 바퀴. kg 이 클수록 살이 메워지고 짙어진다 */
  const wheel = (g, x, y, r, kg, a) => at(g, x, y, a, 1, () => {
    const k = clamp(kg / 12, 0, 1), edge = `rgb(${[mix(148, 68, k), mix(162, 82, k), mix(176, 95, k)].map(round)})`;
    pen.dot(g, 0, 0, r * .95, `rgba(${[mix(205, 92, k), mix(216, 107, k), mix(226, 121, k)].map(round)},${mix(.25, 1, min(1, k * 1.6))})`);
    if (k > .05) ring(g, 0, 0, r * .62, 'rgba(255,255,255,.16)', r * .06);
    for (let i = 0; i < 5; i++) { const q = i * 2 * PI / 5; pen.line(g, [[cos(q) * r * .16, sin(q) * r * .16], [cos(q) * r * .86, sin(q) * r * .86]], k > .5 ? 'rgba(255,255,255,.2)' : edge, r * .12); }
    ring(g, 0, 0, r * .93, edge, r * .15);
    ring(g, 0, 0, r * 1.0, 'rgba(255,255,255,.35)', max(1, r * .03));
    pen.dot(g, r * .72, 0, r * .1, '#f4c04a');
    pen.dot(g, 0, 0, r * .17, '#dfe5ea'); pen.dot(g, 0, 0, r * .08, '#39434d');
  });
  const bracket = (g, x, yb, cy, r) => {
    pen.box(g, x - r * .62, yb, r * 1.24, r * .2, 2, '#5f6c78');
    for (const q of [-1, 1]) pen.line(g, [[x + q * r * .42, yb + r * .15], [x + q * r * .09, cy]], '#7b8894', max(3, r * .13));
  };
  /* 쇠 추: (x, y) 는 고리 끝 */
  const bob = (g, x, y, z, kg, c, pale) => {
    const f = cbrt(kg / 3), a = .31 * z * f, b = .27 * z * f, u = .05 * z, body = pale ? '#aeb7bf' : '#56626e';
    ring(g, x, y + u * .7, u * .7, '#39434d', max(1.6, z * .014));
    pen.box(g, x - a * .22, y + u * 1.2, a * .44, u, 2, body);
    pen.box(g, x - a / 2, y + u * 2, a, b, z * .025, body);
    pen.box(g, x - a / 2, y + u * 2, a, b * .16, z * .02, 'rgba(255,255,255,.22)');
    pen.box(g, x - a / 2, y + u * 2 + b * .24, a, b * .56, 0, pale ? '#8d98a2' : c);
    pen.text(g, `${num(kg)} kg`, x, y + u * 2 + b * .535, clamp(b * .4, 11.5, 20), {halo: 0, c: '#fff', w: 600});
    return {h: u * 2 + b, w: a};
  };
  /* 도르래 하나. o: d 움직인 거리(m), T 장력 화살표, pale 회색 */
  const rig = (g, m, G, cx, s, o) => {
    const {z, r, cy, yb, top, k} = G, {small, fs, w} = m, d = o.d || 0, y1 = cy + top + d * z, y2 = cy + top + (DROP - d) * z, rope = o.pale ? '#a3adb6' : '#c69a5b', lw = max(2, z * .017);
    pen.line(g, [[cx - r, cy], [cx - r, y1]], rope, lw); pen.line(g, [[cx + r, cy], [cx + r, y2]], rope, lw);
    wheel(g, cx, cy, r, o.pale && o.kg == null ? 0 : s.M, -d / M.R);
    ring(g, cx, cy, r, rope, lw, PI, 2 * PI);
    bracket(g, cx, yb, cy, r);
    const A1 = bob(g, cx - r, y1, z, max(1, round(s.m)), HV, o.pale), A2 = bob(g, cx + r, y2, z, 1, LT, o.pale);
    if (o.T) for (const [q, x, y, f, c, ct] of [[-1, cx - r, y1, T1(s), HV, HVT], [1, cx + r, y2, T2(s), LT, LT]]) {
      const L = o.ask ? (small ? 26 : 46) : f * k, col = o.pale ? GREY : c;
      pen.arrow(g, x, y + z * .02, x, y - L, col, small ? 4 : 7);
      const X = x + q * (small ? 9 : 16);
      pen.chip(g, o.ask ? '?' : `${trim(f)} N`, X, y - min(L, small ? 40 : 90) * .55, fs, {al: q < 0 ? 'right' : 'left', c: o.pale ? GREY : ct, W: w});
    }
    return {y1, y2, A1, A2};
  };
  /* 때: 잡고 있기 → 절반 빠르기로 움직이기 → 멈춰 있기. a 는 이 가운데 가장 느린 가속도 */
  const clock = (m, a) => {
    const T = a > .01 ? Math.sqrt(2 * DROP / a) / SLOW : 3, all = WAIT + T + REST;
    if (still) return {t: T * .72, all};
    return {t: clamp(m.t % all - WAIT, 0, T) * SLOW, all, run: m.t % all > WAIT && m.t % all < WAIT + T};
  };
  const go = (s, t) => min(DROP, M.drop(aOf(s), t));

  /* 두 도르래를 크게: 장력이 같을 때와 다를 때 */
  const twin = (g, m, G) => {
    const {A, w, h, small, fs, s} = m, W = w - A.x0 - (small ? 12 : 36), cw = (W - (small ? 8 : 20)) / 2, y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 22), r = small ? 35 : min(86, cw * .24), k = small ? 2.1 : 5.2;
    [[15, 15, '0 N·m', 0], [T1(s), T2(s), `${trim(M.torque(s.M, s.m), 2)} N·m`, 1]].forEach(([a, b, t, on], i) => {
      const x = A.x0 + (small ? 6 : 10) + i * (cw + (small ? 8 : 20)), cx = x + cw / 2, cy = y0 + (small ? 78 : 158);
      card(g, x, y0, cw, H);
      pen.text(g, on ? '장력이 다르면' : '장력이 같으면', cx, y0 + (small ? 15 : 28), small ? 13 : 17, {halo: 0, w: 600});
      const turn = on ? (still ? .7 : ((m.t % 3.4) ** 2 * .42)) : 0;
      wheel(g, cx, cy, r, 12, -turn);
      ring(g, cx, cy, r, '#c69a5b', small ? 2.4 : 4, PI, 2 * PI);
      for (const [q, f, c, ct] of [[-1, a, on ? HV : GREY, on ? HVT : GREY], [1, b, on ? LT : GREY, on ? LT : GREY]]) {
        const X = cx + q * r;
        pen.line(g, [[X, cy], [X, y0 + H - (small ? 10 : 18)]], 'rgba(198,154,91,.5)', small ? 2.4 : 4);
        pen.arrow(g, X, cy, X, cy + f * k, c, small ? 5 : 9);
        pen.text(g, `${trim(f)} N`, X + q * (small ? 7 : 14), cy + f * k * .55, fs, {al: q < 0 ? 'right' : 'left', c: ct, w: 600});
      }
      pen.line(g, [[cx, cy], [cx - r, cy]], '#fff', small ? 2 : 3); pen.line(g, [[cx, cy], [cx + r, cy]], '#fff', small ? 2 : 3);
      if (on && !small) pen.text(g, '0.2 m', cx, cy + r * .42, 15, {c: '#fff', halo: 0, w: 600});
      if (on) curl(g, cx, cy, r + (small ? 8 : 18), -PI * .3, -PI * .72, ACC, small ? 3.6 : 6);
      pen.chip(g, small ? t : `돌림힘 ${t}`, cx, y0 + H - (small ? 16 : 30), fs + (small ? 0 : 1), {c: on ? ACC : GREY});
    });
  };
  /* 밀기와 돌리기를 나란히: 위는 얼음 위의 상자, 아래는 도르래 */
  const pair = (g, m, G) => {
    const {A, w, h, small, fs} = m, x0 = A.x0 + (small ? 6 : 10), W = w - x0 - (small ? 6 : 30), y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 22), rh = (H - (small ? 6 : 16)) / 2, pw = W * (small ? .37 : .42), t = still ? 1.1 : m.t % 3.2;
    const rows = [
      [['미는 힘', '12 N', HVT], ['질량', '12 kg', MASS], ['가속도', '1 m/s²', ACC], '힘 = 질량 × 가속도'],
      [['돌림힘', '2.4 N·m', HVT], ['회전 관성', '0.24 kg·m²', MASS], ['각가속도', '10 rad/s²', ACC], '돌림힘 = 회전 관성 × 각가속도'],
    ];
    rows.forEach((R, i) => {
      const y = y0 + i * (rh + (small ? 6 : 16)), cy = y + rh * .5;
      card(g, x0, y, W, rh);
      g.save(); g.beginPath(); g.roundRect(x0, y, pw, rh, 12); g.clip();
      pen.fade(g, x0, y, pw, rh, '#eaf2f8', '#f7fafc');
      if (!i) {
        const gy = y + rh * .74, b = rh * .36, q = min(1, t / 2.2), x = x0 + (small ? 30 : 74) + (pw - (small ? 66 : 186)) * q * q;
        pen.box(g, x0, gy, pw, rh * .3, 0, '#cfe3f1'); pen.line(g, [[x0, gy], [x0 + pw, gy]], '#a9c8dc', small ? 1.6 : 3);
        pen.box(g, x, gy - b, b * 1.1, b, 3, '#b98848'); pen.box(g, x, gy - b, b * 1.1, b * .2, 3, '#d3a467'); pen.box(g, x + b * .44, gy - b, b * .22, b, 0, '#ecd3a8');
        pen.arrow(g, x - (small ? 26 : 62), gy - b * .5, x - 2, gy - b * .5, HV, small ? 4.5 : 8);
      } else {
        const r = rh * .34, cx = x0 + pw * .5;
        wheel(g, cx, cy, r, 12, -(t < 2.2 ? t * t * 1.1 : 2.2 * 2.2 * 1.1));
        curl(g, cx, cy, r + (small ? 6 : 13), PI * 1.72, PI * 1.2, HV, small ? 4.5 : 8);
      }
      g.restore();
      const X = x0 + pw, cw = (W - pw) / 3;
      if (small) R.slice(0, 3).forEach(([n, v, c], j) => { const Y = y + rh * (.2 + j * .3); pen.text(g, n, X + 8, Y, 13, {al: 'left', halo: 0, c: C.soft}); pen.text(g, v, x0 + W - 8, Y, 13.5, {al: 'right', halo: 0, c, w: 600}); });
      else {
        R.slice(0, 3).forEach(([n, v, c], j) => { const cx = X + cw * (j + .5); pen.text(g, n, cx, y + rh * .24, 15, {halo: 0, c: C.soft}); pen.text(g, v, cx, y + rh * .47, W < 640 ? 17 : 20, {halo: 0, c, w: 600}); if (j) pen.text(g, j === 1 ? '÷' : '=', X + cw * j, y + rh * .47, 19, {halo: 0, c: GREY, w: 600}); });
        pen.box(g, X + cw * .1, y + rh * .68, cw * 2.8, rh * .2, 7, '#f1f5f8');
        pen.text(g, R[3], X + cw * 1.5, y + rh * .785, W < 640 ? 15 : 17, {halo: 0, w: 600});
      }
    });
  };
  /* 줄이 풀린 만큼 테두리가 돈다 */
  const tape = (g, m, G) => {
    const {A, w, h, small, fs} = m, W = w - A.x0, r = small ? 42 : min(92, (h - A.y0) * .2), cx = A.x0 + W * (small ? .34 : .36), cy = G.yb + r + (small ? 14 : 34), ph = still ? 1.3 : min(1.6, max(0, m.t % 4.2 - .5) ** 2 * .3), s = r * ph, lw = small ? 5 : 9;
    bracket(g, cx, G.yb, cy, r);
    wheel(g, cx, cy, r, 12, -ph);
    ring(g, cx, cy, r, '#c69a5b', lw * .7, PI, 2 * PI);
    pen.line(g, [[cx + r, cy], [cx + r, G.fl - 4]], '#c69a5b', lw * .7);
    pen.line(g, [[cx - r, cy], [cx - r, cy + s + (small ? 24 : 52)]], '#c69a5b', lw * .7);
    /* 처음에 점이 있던 자리부터 지금 자리까지 */
    ring(g, cx, cy, r, ACC, lw, PI - ph, PI);
    pen.line(g, [[cx, cy], [cx - r * .9, cy]], 'rgba(255,255,255,.75)', 2, [5, 4]);
    pen.line(g, [[cx, cy], [cx + cos(PI - ph) * r * .9, cy + sin(PI - ph) * r * .9]], '#fff', small ? 2 : 3);
    pen.line(g, [[cx - r, cy], [cx - r, cy + s]], ACC, lw);
    bob(g, cx - r, cy + s + (small ? 22 : 50), small ? 105 : 210, 3, HV);
    const X = cx + r + (small ? 14 : 44);
    if (ph > .15) {
      pen.text(g, small ? '같은 길이' : '줄이 내려온 길이', cx - r - (small ? 9 : 16), cy + s * .5, small ? 13 : fs, {al: 'right', c: ACC, w: 600});
      if (!small) pen.text(g, '테두리가 돈 길이', cx - r * .1, cy + r + 26, fs, {c: ACC, w: 600});
    }
    if (small) { pen.chip(g, '1초마다 10 rad/s씩', X, cy - 26, 13, {al: 'left', c: IRON, W: w}); pen.chip(g, '반지름 0.2 m', X, cy + 6, 13, {al: 'left', c: IRON, W: w}); pen.chip(g, '추는 2 m/s²', X, cy + 38, 13.5, {al: 'left', c: ACC, W: w}); }
    else {
      const y = cy - 58, x1 = w - 34;
      card(g, X, y, x1 - X, 172);
      [['테두리의 각가속도', '10 rad/s²', IRON], ['반지름', '× 0.2 m', IRON], ['테두리와 줄의 가속도', '2 m/s²', ACC]].forEach(([n, v, c], i) => { const Y = y + 32 + i * 53; if (i === 2) pen.line(g, [[X + 18, Y - 26], [x1 - 18, Y - 26]], C.line, 1.5); pen.text(g, n, X + 18, Y, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, v, x1 - 18, Y, 19, {al: 'right', halo: 0, c, w: 600}); });
    }
  };
  /* 무게 차이 20 N 을 셋이 나눠 가진다 */
  const split = (g, m, G) => {
    const {A, w, small, fs, s} = m, W = w - A.x0, cx = A.x0 + W * (small ? .23 : .27), Q = M.share(s.M, s.m), all = M.extra(s.m), P = [['도르래', Q.pulley, IRON, IRON, s.M / 2], [`${num(s.m)} kg 추`, Q.heavy, HV, HVT, s.m], ['1 kg 추', Q.light, LT, LT, 1]];
    const o = clock(m, aOf(s)), R = rig(g, m, G, cx, s, {d: go(s, o.t)});
    const k = small ? 3.6 : 6;
    pen.arrow(g, cx - G.r - (small ? 23 : 44), R.y1 + R.A1.h * .5, cx - G.r - (small ? 23 : 44), R.y1 + R.A1.h * .5 + Q.heavy * k, HV, small ? 4 : 7);
    pen.arrow(g, cx + G.r + (small ? 18 : 34), R.y2 + R.A2.h * .7, cx + G.r + (small ? 18 : 34), R.y2 + R.A2.h * .7 - Q.light * k, LT, small ? 4 : 7);
    curl(g, cx, G.cy, G.r + (small ? 8 : 15), PI * 1.78, PI * 1.2, IRON, small ? 4 : 7);
    const x0 = A.x0 + W * (small ? .5 : .52), x1 = w - (small ? 8 : 34), y0 = A.y0 + (small ? 14 : 44), H = G.fl - y0 - (small ? 6 : 22), bw = small ? 40 : 84;
    card(g, x0, y0, x1 - x0, H);
    const top = y0 + (small ? 30 : 58), bh = H - (small ? 38 : 80), bx = x0 + (small ? 10 : 26);
    pen.text(g, small ? `차이 ${num(all)} N` : `두 추의 무게 차이 ${num(all)} N`, x0 + (small ? 10 : 26), y0 + (small ? 15 : 30), small ? 13.5 : 18, {al: 'left', halo: 0, c: DIF, w: 600});
    let y = top;
    const grow = still ? 1 : ease(m.t / 1.2);
    for (const [n, f, c, ct, kg] of P) {
      const q = bh * f / all * grow;
      g.fillStyle = c; g.fillRect(bx, y, bw, max(0, q - 2));
      pen.text(g, `${trim(f)} N`, bx + bw / 2, y + q / 2 - 1, small ? 13 : 17, {halo: 0, c: '#fff', w: 600});
      const X = bx + bw + (small ? 8 : 20), Y = y + max(q / 2, small ? 7 : 9);
      if (small) pen.text(g, `${trim(kg)} kg 몫`, X, Y, 13, {al: 'left', halo: 0, c: ct, w: 600});
      else { pen.text(g, n, X, Y - (q > 50 ? 12 : 0), 16, {al: 'left', halo: 0, c: ct, w: 600}); if (q > 50) pen.text(g, c === IRON ? `12 kg의 절반, 6 kg 몫` : `${trim(kg)} kg 몫`, X, Y + 13, 15, {al: 'left', halo: 0, c: C.soft}); else pen.text(g, `${trim(kg)} kg 몫`, X + 76, Y, 15, {al: 'left', halo: 0, c: C.soft}); }
      y += q;
    }
  };

  const pulley = {
    k: '도르래', nick: '무거운 도르래', s: {M: 12, m: 3}, b: {M: 12, m: 3}, act: 'M', fork: 'a', cols: '1fr 1.05fr 1.05fr 1.15fr',
    n: {
      M: {i: 1, at: [0, 0], n: '도르래의 질량', u: 'kg', min: 0, max: 12, step: 1, x0: 0, c: IRON},
      m: {i: 1, at: [0, 1], n: '무거운 쪽 추', u: 'kg', min: 1, max: 5, step: 1, x0: 1, c: MASS},
      S: {at: [1, 0], n: '함께 움직이는 질량', u: 'kg', d: 1, fmt: v => trim(v), c: SUM, f: s => M.total(s.M, s.m), e: s => `${tint(MASS, num(s.m))} + 1 + ½ × ${tint(IRON, num(s.M))}`},
      W: {at: [1, 1], n: '두 추의 무게 차이', u: 'N', c: DIF, f: s => M.extra(s.m), e: s => `${tint(MASS, num(s.m * 10) + ' N')} − 10 N`},
      a: {at: [2, .5], n: '추의 가속도', u: 'm/s²', d: 2, fmt: v => trim(v, 2), c: ACC, f: aOf, e: (s, m) => (m && m.show && !m.show.includes('S') ? `각가속도 ${trim(M.spin(s.M, s.m))} × 0.2 m` : `${tint(DIF, num(M.extra(s.m)) + ' N')} ÷ ${tint(SUM, trim(M.total(s.M, s.m)) + ' kg')}`)},
      T1: {at: [3, 0], n: '무거운 쪽 줄의 장력', u: 'N', d: 1, fmt: v => trim(v), c: HV, t: HVT, f: T1, e: (s, m) => (m && m.show && !m.show.includes('a') ? '' : `${tint(MASS, num(s.m) + ' kg')} × (10 − ${tint(ACC, trim(aOf(s), 2))})`)},
      T2: {at: [3, 1], n: '가벼운 쪽 줄의 장력', u: 'N', d: 1, fmt: v => trim(v), c: LT, f: T2, e: (s, m) => (m && m.show && !m.show.includes('a') ? '' : `1 kg × (10 + ${tint(ACC, trim(aOf(s), 2))})`)},
    },
    l: [['M', 'S', '절반만 보태요'], ['m', 'S'], ['m', 'W'], ['S', 'a', '클수록 천천히'], ['W', 'a'], ['a', 'T1'], ['a', 'T2']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '무거운 도르래가 돌기 시작할 때<br>양쪽 줄의 힘은 같을까요?', p: '12 kg 무쇠 도르래에 3 kg 추와 1 kg 추를 걸었어요. 손을 놓으면 3 kg 쪽이 내려가요. 줄이 추를 당기는 힘, 장력을 견줘 봐요.',
        show: [], fix: 1, ui: {T: 1, ask: 1}, ask: ['양쪽이 같다', '3 kg 쪽이 세다', '1 kg 쪽이 세다'],
        a: {h: '3 kg 쪽 줄이<br>2배 세게 당겨요', show: ['T1', 'T2'], ui: {T: 1, run: 1}, p: ['가벼운 도르래라면 맞아요. 그런데 이 도르래는 무거워서 힘이 들어야 돌기 시작해요. 24 N과 12 N으로 갈려요.', '맞아요. 24 N과 12 N이에요. 이 차이가 어디에 쓰이는지 볼까요?', '위로 끌어올리니 힘이 더 들 것 같지요. 그래도 1 kg 쪽은 12 N, 3 kg 쪽은 24 N이에요.']},
        go: '왜 다를까요?',
      },
      {
        k: '돌림힘', h: '장력이 달라야<br>도르래가 돌기 시작해요', p: '양쪽이 똑같이 당기면 돌리는 효과가 서로 지워져서 멈춘 도르래는 그대로 있어요. 24 N과 12 N이면 차이 12 N이 반지름 0.2 m에서 돌려요. 돌림힘은 12 × 0.2 = 2.4 N·m예요.',
        show: ['T1', 'T2'], lit: ['T1', 'T2'], fix: 1, ui: {twin: 1},
      },
      {
        k: '견주기', h: '돌리기도<br>밀기와 꼴이 똑같아요', p: '힘을 질량으로 나누면 가속도예요. 돌림힘을 회전 관성으로 나누면 1초마다 늘어나는 도는 빠르기, <b>각가속도</b>예요. 도르래의 회전 관성은 ½MR² = 0.24 kg·m²예요.',
        show: ['T1', 'T2'], lit: ['M'], fix: 1, ui: {pair: 1},
      },
      {
        k: '함께', h: '테두리가 돈 만큼<br>줄이 내려와요', p: '줄이 미끄러지지 않으니 테두리와 줄과 추가 똑같이 빨라져요. 각가속도에 반지름을 곱하면 추의 가속도예요. <b>a = Rα</b>',
        show: ['a', 'T1', 'T2'], lit: ['a'], fix: 1, ui: {tape: 1},
      },
      {
        k: '나눠 갖기', h: '20 N을<br>셋이 나눠 가져요', p: '두 추의 무게 차이 20 N이 추 둘과 도르래를 함께 움직여요. 12 kg 도르래는 6 kg짜리 추만큼만 가져가요. 축 가까이에 있는 쇠는 천천히 움직이기 때문이에요. 그래서 20 ÷ (3 + 1 + 6) = 2 m/s²예요.',
        fix: 1, ui: {share: 1},
      },
      {
        k: '가벼우면', h: '도르래가 가벼우면<br>두 장력이 같아져요', p: '질량이 없는 도르래는 돌리는 데 힘이 들지 않아요. 두 장력이 15 N으로 같고, 20 N이 4 kg만 움직여서 5 m/s²예요. 지금까지는 늘 이런 도르래로 셈했어요. 회색은 12 kg 도르래예요.',
        s: {M: 0, m: 3}, b: {M: 12, m: 3}, fix: 1, ui: {T: 1, run: 1, two: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.m < 1.01 ? '두 추가 똑같으면<br>두 장력도 같아요' : s.M < .01 ? `질량이 없는 도르래는<br>양쪽이 ${trim(T1(s))} N으로 같아요` : `장력은 ${trim(T1(s))} N과 ${trim(T2(s))} N,<br>추는 ${trim(aOf(s), 2)} m/s²로 빨라져요`), p: '아래 막대로 도르래와 추를 바꿔 보세요. 회색은 질량이 없는 도르래에 3 kg 추를 걸었을 때예요. <b>a = (m₁ − m₂)g ÷ (m₁ + m₂ + ½M)</b>',
        s: {M: 6, m: 3}, b: {M: 0, m: 3}, ui: {T: 1, run: 1, two: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '도르래가 2 kg이면<br>추의 가속도는 얼마일까요?', p: '3 kg 추와 1 kg 추를 걸었어요. 두 추의 무게 차이는 20 N이에요.',
            s: {M: 2, m: 3}, b: {M: 2, m: 3}, show: [], fix: 1, ui: {}, after: {T: 1, run: 1}, then: m => { m.t = 0; }, ask: ['5 m/s²', '4 m/s²', '약 3.3 m/s²'], ok: 1,
            yes: '맞았어요. 4 m/s²예요', yp: '도르래는 절반인 1 kg만 보태요. 20 ÷ (3 + 1 + 1) = 4 m/s²예요. 두 장력은 18 N과 14 N이고, 차이 4 N이 도르래를 돌려요.',
            why: ['추 4 kg만 움직인다고 본 값이에요. 도르래를 돌리는 데 드는 힘도 있어요.', '', '도르래의 2 kg을 그대로 더했어요. 속이 찬 원판은 제 질량의 얼마만큼만 보탤까요?'],
          },
          {
            h: '내내 같은 빠르기로 내려가요.<br>어느 줄이 더 세게 당길까요?', p: '12 kg 도르래에 1 kg 추를 하나씩 걸고 살짝 밀어 주었더니, 왼쪽 추가 빨라지지도 느려지지도 않고 내려가요.',
            s: {M: 12, m: 1}, b: {M: 12, m: 1}, act: 'm', show: [], fix: 1, ui: {even: 1, T: 1, ask: 1}, after: {ask: 0}, ask: ['내려가는 쪽', '올라가는 쪽', '둘이 똑같다'], ok: 2,
            yes: '맞았어요. 둘 다 10 N이에요', yp: '도는 빠르기가 그대로면 각가속도가 0이고 돌림힘도 0이에요. 장력의 차이는 도르래를 점점 빨리 돌릴 때만 필요해요.',
            why: ['그쪽이 더 세면 돌림힘이 남아서 도르래가 점점 빨라져야 해요.', '그쪽이 더 세면 도르래가 점점 느려져야 해요.', ''],
          },
          {
            h: '추가 2.5 m/s²로 빨라지게<br>도르래를 골라 보세요', p: '추는 3 kg과 1 kg이에요. 무게 차이 20 N으로 2.5 m/s²를 만들려면 모두 몇 kg이 함께 움직여야 할까요?',
            s: {M: 0, m: 3}, b: {M: 0, m: 3}, show: [], fix: ['m'], ui: {wait: 1}, btn: '놓기', throw: m => { m.t = WAIT; return Math.sqrt(2 * DROP / aOf(m.s)) / SLOW + .3; }, after: {T: 1, wait: 0, run: 1},
            ok: m => m.s.M === 8, yes: '맞았어요. 8 kg이에요', yp: '20 ÷ 2.5 = 8 kg이 함께 움직여야 해요. 추가 4 kg이니 도르래가 4 kg을 보태야 하고, 그 2배인 8 kg 도르래면 돼요.',
            no: ({s}) => `${trim(aOf(s), 2)} m/s²였어요. 더 ${aOf(s) > 2.5 ? '무거운' : '가벼운'} 도르래로 바꿔 보세요.`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, b, ui, small, fs, A} = m, G = geo(m);
      shop(g, w, h, m, G);
      if (ui.twin) return twin(g, m, G);
      if (ui.pair) return pair(g, m, G);
      if (ui.tape) return tape(g, m, G);
      if (ui.share) return split(g, m, G);
      if (ui.even) {
        const u = still ? .4 : (m.t * .11) % 1;
        rig(g, m, G, G.mid, s, {d: DROP * u, T: 1, ask: ui.ask});
        pen.chip(g, '12 kg', G.mid + G.r + (small ? 14 : 26), G.cy - G.r * .7, fs, {al: 'left', c: IRON, W: w});
        return;
      }
      const two = ui.two, move = ui.run || ui.wait === 0, c = move ? clock(m, two ? min(aOf(s), aOf(b)) || max(aOf(s), aOf(b)) : aOf(s)) : {t: 0};
      const X = two ? [A.x0 + G.W * (small ? .27 : .28), A.x0 + G.W * (small ? .74 : .74)] : [0, G.mid];
      [[b, X[0], 1], [s, X[1], 0]].forEach(([q, x, pale]) => {
        if (pale && !two) return;
        const d = move ? go(q, c.t) : 0;
        rig(g, m, G, x, q, {d, T: ui.T, ask: ui.ask, pale, kg: q.M});
        pen.chip(g, q.M < .01 ? (small ? '질량 0' : '질량 없는 도르래') : `${num(q.M)} kg`, x + G.r + (small ? 8 : 18), G.cy - G.r * .72, small ? 13 : fs, {al: 'left', c: pale ? GREY : IRON, W: w});
        if (move && two) pen.chip(g, `${trim(aOf(q), small ? 1 : 2)} m/s²`, x - G.r - (small ? 8 : 18), G.cy - G.r * .72, small ? 13 : fs, {al: 'right', c: pale ? GREY : ACC, W: w});
      });
      if (c.run) pen.chip(g, small ? '느린 화면' : '절반 빠르기', two ? (X[0] + X[1]) / 2 : X[1] + G.r + (small ? 74 : 150), G.yb + (small ? 13 : 24), small ? 13 : 14, {c: C.soft, W: w});
    },
  };

  /* ══ 2. 넘어지는 막대 ══ */
  const LONG = '#2b7f86', INR = '#7b5a2e';
  const tauOf = s => M.rodTorque(s.L, s.th), alOf = s => M.rodSpin(s.L, s.th), tipOf = s => M.tip(s.L, s.th);
  const table = (m, L, th) => { const c = m.mem.f || (m.mem.f = {}), k = L.toFixed(2) + ',' + th.toFixed(1); return c[k] || (Object.keys(c).length > 40 && (m.mem.f = {}), m.mem.f[k] = M.fall(L, th)); };
  const yard = (g, w, h, m, G) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 50 : 0, W = w - x0, z = small ? .5 : 1;
    pen.fade(g, 0, 0, w, G.fl, '#d9eaf6', '#f6faf6');
    for (const [k, y, r, c] of [[.16, 0, 90, '#cfe3d2'], [.42, 6, 120, '#d6e8d6'], [.78, 0, 105, '#cbe0ce'], [.98, 4, 80, '#d3e6d4']]) oval(g, x0 + W * k, G.fl + y, r * 1.7 * z, r * .55 * z, c);
    for (const k of [.3, .62, .9]) { const x = x0 + W * k, y = G.fl - 26 * z; pen.line(g, [[x, y], [x, G.fl]], '#b9a184', 5 * z); pen.dot(g, x, y - 18 * z, 20 * z, '#bcd8bd'); pen.dot(g, x - 13 * z, y - 8 * z, 13 * z, '#c5dec5'); pen.dot(g, x + 13 * z, y - 8 * z, 13 * z, '#b3d2b5'); }
    pen.fade(g, 0, G.fl, w, h - G.fl, '#dcd3bf', '#ece6d8');
    pen.box(g, 0, G.fl, w, small ? 2 : 4, 0, '#b9ab8d');
    veil(g, m, h, '249,250,249');
  };
  const room = (g, w, h, m, G) => {
    const {A, small} = m, x0 = A.x0 ? A.x0 - 10 : 0;
    pen.fade(g, 0, 0, w, h, '#f0f3f6', '#fbfaf7');
    for (let i = 0; i < 12; i++) pen.line(g, [[0, i * (small ? 28 : 56)], [w, i * (small ? 28 : 56)]], 'rgba(110,125,140,.09)', 1.2);
    veil(g, m, h, '250,250,249');
    if (!G) return;
    pen.box(g, x0, 0, G.x - x0 - (small ? 7 : 14), h, 0, '#c9d1d8'); pen.box(g, G.x - (small ? 9 : 19), 0, small ? 3 : 6, h, 0, '#a9b4be');
    pen.box(g, G.x - (small ? 9 : 19), G.y - (small ? 13 : 26), small ? 6 : 12, small ? 26 : 52, 3, '#6b7680');
  };
  /* 판자: 경첩 (x, y), 길이 L(px), 각 a(°, 위가 +) */
  const plank = (g, x, y, L, a, t, o = {}) => at(g, x, y, -a * RAD, 1, () => {
    g.globalAlpha = o.a ?? 1;
    pen.box(g, -t * .3, -t / 2, L + t * .3, t, t * .22, o.pale ? '#b4bec7' : '#cc9450');
    if (!o.pale) {
      pen.box(g, -t * .3, -t / 2, L + t * .3, t * .3, t * .2, 'rgba(255,255,255,.28)');
      for (let i = 0; i < 5; i++) pen.line(g, [[L * (.06 + i * .19), t * .14], [L * (.17 + i * .19), t * .1]], 'rgba(120,75,30,.35)', 1.3);
      pen.box(g, L - t * .55, -t / 2, t * .55, t, t * .2, '#8a5a26');
    }
    g.globalAlpha = 1;
  });
  const hinge = (g, x, y, t, fl) => {
    if (fl) pen.area(g, [[x - t * 1.3, fl], [x + t * 1.1, fl], [x + t * .5, y - t * .3], [x - t * .7, y - t * .3]], '#66737f');
    pen.dot(g, x, y, t * .52, '#39434d'); pen.dot(g, x, y, t * .24, '#dbe2e8');
  };
  const geo2 = m => {
    const {w, h, A, small, ui, s} = m, x = A.x0 + (small ? 24 : 54), fl = h - (ui.arm ? (small ? 66 : 108) : small ? 16 : 40), t = small ? 9 : 16, rb = small ? 7 : 13, need = ui.k ? 2.46 : ui.hi || 1.2, L = ui.k ? 2.5 : 2;
    return {x, fl, t, rb, y: fl - rb, z: min((fl - A.y0 - (small ? 22 : 34)) / need, (w - x - (small ? 34 : 110)) / (L + .32))};
  };
  const geo3 = m => {
    const {w, h, A, small, ui, s} = m, x = A.x0 + (small ? 22 : 44), L = ui.pick ? 2.5 : 2;
    return {x, y: A.y0 + (h - A.y0) * (ui.coin || ui.pick ? .25 : ui.spread ? .2 : ui.turn ? .27 : .36), t: small ? 9 : 16, z: (w - x - (small ? 22 : 74)) / L, L};
  };
  const redball = (g, x, y, r) => { pen.ball(g, x, y, r, '#d8483a'); };
  /* 공과 막대 끝의 겨루기. 놓기 전 .9초, 0.22배 빠르기 */
  const race = (g, w, h, m, G) => {
    const {s, ui, small, fs, A} = m, L = s.L, F = table(m, L, s.th), y0 = L * sin(s.th * RAD), tb = M.ball(y0), SL = .22, end = max(F.T, tb), all = .9 + end / SL + 1.9;
    let t = 0;
    if (ui.go) t = still ? .82 * min(F.T, tb) : clamp((m.t % all - .9) * SL, 0, end);
    if (ui.k && (m.hold || m.hot === 'th')) t = 0;
    const a = F.at(t), bx = G.x + (L + .16) * G.z, by = max(0, y0 - M.drop(M.G, t)), X = G.x + cos(a * RAD) * L * G.z, Y = G.y - sin(a * RAD) * L * G.z, start = t <= 0;
    if (!ui.k) {
      /* 실을 매단 받침대 */
      const yt = A.y0 + (small ? 0 : 6), px = min(w - (small ? 12 : 26), bx + (small ? 24 : 70)), d = small ? 4 : 8;
      pen.box(g, px - d / 2, yt, d, G.fl - yt, 2, '#a9b4be'); pen.box(g, px - d * 2, G.fl - d * .7, d * 4, d * .7, 2, '#8b97a2');
      pen.box(g, G.x + cos(s.th * RAD) * L * G.z - d * 2, yt - d / 2, px - G.x - cos(s.th * RAD) * L * G.z + d * 2.5, d, 3, '#a9b4be');
      for (const [x, y] of [[G.x + cos(s.th * RAD) * L * G.z, G.y - y0 * G.z], [bx, G.y - y0 * G.z]]) pen.line(g, [[x, yt], [x, start ? y : yt + (small ? 14 : 26)]], '#7b8894', 1.5);
    }
    pen.line(g, [[start ? X : G.x + cos(s.th * RAD) * L * G.z, G.y - y0 * G.z], [bx + G.rb * 2, G.y - y0 * G.z]], 'rgba(90,105,120,.45)', 1.5, [5, 5]);
    if (t > 0) plank(g, G.x, G.y, L * G.z, s.th, G.t, {pale: 1, a: .35});
    plank(g, G.x, G.y, L * G.z, a, G.t);
    hinge(g, G.x, G.y, G.t, G.fl);
    redball(g, bx, G.y - by * G.z, G.rb);
    if (ui.k && start) {
      const u = small ? 2.6 : 5, d = [sin(s.th * RAD), cos(s.th * RAD)];
      for (let i = 1; i <= 4; i++) { const x = L * i / 4, v = M.rodAt(L, s.th, x) * u, px = G.x + cos(s.th * RAD) * x * G.z, py = G.y - sin(s.th * RAD) * x * G.z; pen.arrow(g, px, py, px + d[0] * v, py + d[1] * v, i === 4 ? ACC : 'rgba(160,58,148,.5)', small ? 3 : 5); }
      pen.arrow(g, bx, G.y - y0 * G.z, bx, G.y - y0 * G.z + 10 * u, DIF, small ? 3 : 5);
      pen.chip(g, '10 m/s²', bx + (small ? 0 : 14), G.y - y0 * G.z + (small ? 40 : 34), small ? 13 : 15, {al: 'left', c: DIF, W: w});
    }
    if (ui.go && t >= F.T) pen.chip(g, `막대 끝 ${num(F.T, 2)}초`, G.x + L * G.z * .55, G.y - (small ? 22 : 40), fs, {c: ACC, W: w});
    if (ui.go && t >= tb) pen.chip(g, `공 ${num(tb, 2)}초`, bx, G.y - (small ? 44 : 46), fs, {c: DIF, W: w});
    if (ui.go && t > 0 && t < end) pen.chip(g, '아주 느린 화면', w - (small ? 8 : 34), A.y0 + (small ? 14 : 18), small ? 13 : 14, {al: 'right', c: C.soft, W: w});
    if (start) { const q = small ? 26 : 50; ring(g, G.x, G.y, q, C.blue, small ? 2 : 3, -s.th * RAD, 0); pen.text(g, `${num(s.th)}°`, G.x + cos(s.th * RAD / 2) * q * (small ? 1.9 : 1.5), G.y - sin(s.th * RAD / 2) * q * (small ? 1.75 : 1.5), fs, {c: C.blue, w: 600}); }
  };
  /* 눕힐수록 길어지는 팔 */
  const arms = (g, w, h, m, G) => {
    const {small, fs} = m, on = still ? 2 : min(2, floor3(m.t));
    [[60, '0.5 m', '15 N·m'], [30, '약 0.87 m', '약 26 N·m'], [0, '1 m', '30 N·m']].forEach(([a, d, q], i) => {
      const me = i === on, x = G.x + cos(a * RAD) * G.z, y = G.y - sin(a * RAD) * G.z, Y = G.fl + (small ? 15 : 26) + i * (small ? 19 : 29);
      plank(g, G.x, G.y, 2 * G.z, a, G.t, {pale: !me, a: me ? 1 : .55});
      if (i > on) return;
      pen.line(g, [[x, y], [x, Y]], me ? HV : 'rgba(120,132,145,.6)', small ? 1.4 : 2, [5, 4]);
      pen.arrow(g, x, y, x, min(y + (small ? 32 : 64), G.fl + (small ? 12 : 22)), me ? HV : '#a4aeb8', small ? 4 : 7);
      pen.dot(g, x, y, small ? 3.5 : 6, me ? HV : '#a4aeb8');
      pen.span(g, G.x, Y, x, Y, me ? SUM : '#9aa5af', small ? 2 : 3.2, small ? 3.5 : 6);
      pen.text(g, d, (G.x + x) / 2, Y, small ? 13 : 15, {c: me ? SUM : GREY, w: 600});
      pen.text(g, `${d.replace('약 ', '')}면 ${q}`, small ? w - 12 : G.x + 2 * G.z + 40, Y, small ? 13 : 16, {al: 'right', c: me ? ACC : GREY, w: 600});
      if (me) pen.text(g, '30 N', x + (small ? 8 : 14), y + (small ? -14 : 36), fs, {al: 'left', c: HVT, w: 600});
    });
    pen.line(g, [[G.x, G.y], [G.x, G.fl + (small ? 58 : 92)]], 'rgba(60,75,90,.5)', 1.5);
    hinge(g, G.x, G.y, G.t, G.fl);
  };
  const floor3 = t => Math.floor((t % 6.6) / 1.5);
  /* 같은 시간마다 찍은 넘어지는 막대 */
  const strobe = (g, w, h, m, G) => {
    const {s, small, fs} = m, F = table(m, 2, 60), n = 6, dt = F.T / n, T = still ? F.T : min(F.T, (m.t % 5.2) * .22), a = F.at(T);
    const on = floor3b(T, dt);
    for (let i = 0; i <= on; i++) plank(g, G.x, G.y, 2 * G.z, F.at(i * dt), G.t, {pale: 1, a: .28 + .08 * i});
    plank(g, G.x, G.y, 2 * G.z, a, G.t);
    hinge(g, G.x, G.y, G.t, G.fl);
    for (let i = 0; i <= on; i++) { const q = F.at(i * dt) * RAD; pen.dot(g, G.x + cos(q) * 2 * G.z, G.y - sin(q) * 2 * G.z, small ? 3 : 5, ACC); }
    const u = small ? 2.6 : 5.4;
    for (const [q, v] of [[60, '7.5 m/s²'], [30, '약 13 m/s²'], [0, '15 m/s²']]) {
      if (a > q + .5) continue;
      const x = G.x + cos(q * RAD) * 2 * G.z, y = G.y - sin(q * RAD) * 2 * G.z, f = M.tip(2, q) * u;
      if (q) pen.arrow(g, x, y, x + sin(q * RAD) * f, y + cos(q * RAD) * f, ACC, small ? 3.4 : 6);
      pen.chip(g, `${q}°, ${v}`, x + (small ? 8 : 16), y - (small ? 10 : 18), small ? 13 : fs, {al: 'left', c: ACC, W: w});
    }
  };
  const floor3b = (T, d) => min(6, Math.floor(T / d + 1e-6));
  /* 수평으로 단 막대: 돌기 시작 · 자리마다의 가속도 · 동전 */
  const swingOf = (m, L, k = 1) => { const T = .345 * Math.sqrt(L / 2) * k, all = .9 + T / .16 + 1.8, t = still ? T : clamp((m.t % all - .9) * .16, 0, T); return {t, T, a: -M.swing(L, t)}; };
  const turnIt = (g, w, h, m, G) => {
    const {small, fs} = m, q = swingOf(m, 2, .62), L = 2 * G.z, cx = G.x + L / 2;
    plank(g, G.x, G.y, L, 0, G.t, {pale: 1, a: .45});
    plank(g, G.x, G.y, L, q.a, G.t);
    hinge(g, G.x, G.y, G.t);
    const X = G.x + cos(q.a * RAD) * L / 2, Y = G.y - sin(q.a * RAD) * L / 2, al = small ? 40 : 84;
    pen.arrow(g, X, Y, X, Y + al, HV, small ? 5 : 8);
    pen.span(g, G.x, G.y - (small ? 18 : 34), cx, G.y - (small ? 18 : 34), SUM, small ? 2 : 3.2, small ? 4 : 6);
    pen.text(g, '1 m', G.x + L / 4, G.y - (small ? 18 : 34), fs, {c: SUM, w: 600});
    pen.text(g, '30 N', X - (small ? 8 : 14), Y + al * .7, fs, {al: 'right', c: HVT, w: 600});
    curl(g, G.x, G.y, L * .8, -q.a * RAD + .05, -q.a * RAD + .2, ACC, small ? 4 : 7);
    const y = h - (small ? 25 : 62), W = w - G.x, P = [[G.x + W * .15, '돌림힘', '30 N·m', HVT], [G.x + W * .47, '회전 관성', '4 kg·m²', INR], [G.x + W * .79, '각가속도', '7.5 rad/s²', ACC]];
    P.forEach(([x, n, v, c], i) => { const bw = small ? 96 : 176, bh = small ? 42 : 74; card(g, x - bw / 2, y - bh / 2, bw, bh, small ? 8 : 12); pen.text(g, n, x, y - bh * .22, small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, v, x, y + bh * .2, small ? 14 : 20, {halo: 0, c, w: 600}); if (i) pen.text(g, i === 1 ? '÷' : '=', (x + P[i - 1][0]) / 2, y, small ? 16 : 24, {c: GREY, w: 600}); });
  };
  const spread = (g, w, h, m, G) => {
    const {small, fs} = m, L = 2 * G.z, u = (h - G.y - (small ? 38 : 84)) / 15, grow = still ? 1 : ease(m.t / 1.4), y0 = G.y + G.t / 2, n = 8;
    pen.area(g, [[G.x, y0], [G.x + L, y0], [G.x + L, y0 + 15 * u * grow]], 'rgba(160,58,148,.1)');
    pen.area(g, [[G.x + L * 2 / 3, y0 + 10 * u], [G.x + L, y0 + 10 * u], [G.x + L, y0 + 15 * u]], `rgba(160,58,148,${.16 * grow})`);
    pen.line(g, [[G.x, y0 + 10 * u], [G.x + L + (small ? 8 : 30), y0 + 10 * u]], DIF, small ? 2 : 3, [8, 6]);
    pen.text(g, small ? '떨어지는 공 10 m/s²' : '자유롭게 떨어지는 공은 어디서나 10 m/s²', G.x + (small ? 4 : 10), y0 + 10 * u + (small ? 13 : 22), small ? 13 : fs, {al: 'left', c: DIF, w: 600});
    for (let i = 1; i <= n; i++) { const x = G.x + L * i / n, v = M.rodAt(2, 0, 2 * i / n); pen.arrow(g, x, y0, x, y0 + v * u * grow, v > 10 ? ACC : 'rgba(160,58,148,.55)', small ? 3.4 : 6); }
    plank(g, G.x, G.y, L, 0, G.t);
    hinge(g, G.x, G.y, G.t);
    for (const [k, t, v] of [[.5, small ? '1 m' : '가운데 1 m', '7.5'], [2 / 3, '⅔', '10'], [1, small ? '끝' : '끝 2 m', '15']]) {
      const x = G.x + L * k;
      pen.line(g, [[x, G.y - G.t * .7], [x, G.y - G.t * 1.3]], '#39434d', 2);
      if (!(small && k === 2 / 3)) pen.text(g, t, x, G.y - G.t * 1.3 - (small ? 9 : 14), small ? 13 : 16, {w: 600, al: k === 1 ? 'right' : 'center'});
      else pen.text(g, t, x + 3, G.y - G.t * 1.3 - 9, 14, {w: 600});
      if (k !== 2 / 3) pen.chip(g, small ? v : `${v} m/s²`, x - (k === 1 ? (small ? 9 : 14) : 0), y0 + v * u + (small ? (k === 1 ? -12 : 14) : k === 1 ? -14 : 20), small ? 13 : fs, {c: ACC, al: k === 1 ? 'right' : 'center', W: w});
    }
  };
  const coin = (g, x, y, r) => { oval(g, x, y, r, r * .36, '#a97a1c'); oval(g, x, y - r * .2, r, r * .36, '#eec14b'); oval(g, x, y - r * .2, r * .66, r * .22, '#f7d879'); };
  const coins = (g, w, h, m, G, L, list, go) => {
    const {small, fs} = m, q = go ? swingOf(m, L) : {t: 0, a: 0}, a = -q.a * RAD, y0 = G.y - G.t / 2, r = small ? 9 : 17, f = M.drop(M.G, q.t);
    plank(g, G.x, G.y, L * G.z, 0, G.t, {pale: 1, a: q.t ? .4 : 0});
    pen.line(g, [[G.x + L * G.z * 2 / 3, G.y - (small ? 26 : 52)], [G.x + L * G.z * 2 / 3, G.y + (small ? 15 : 28)]], q.t || !m.ui.pick ? SUM : 'rgba(0,0,0,0)', small ? 1.8 : 2.6, [6, 5]);
    plank(g, G.x, G.y, L * G.z, q.a, G.t);
    hinge(g, G.x, G.y, G.t);
    for (const x of list) {
      const free = x > L * 2 / 3 + 1e-6, X = G.x + x * G.z, onY = y0 + tan(a) * x * G.z, Y = free ? y0 + f * G.z : onY;
      if (free && q.t > .05 && onY - Y > r * .8) pen.line(g, [[X, Y + r * .4], [X, onY - 2]], DIF, small ? 1.6 : 2.4, [4, 4]);
      if (free) coin(g, X, Y - r * .2, r);
      else at(g, G.x + cos(a) * x * G.z + sin(a) * G.t / 2, G.y + sin(a) * x * G.z - cos(a) * G.t / 2, a, 1, () => coin(g, 0, -r * .2, r));
    }
    return q;
  };
  const palm = (g, x, y, z) => at(g, x, y, 0, z, () => {
    pen.line(g, [[-8, 14], [-64, 78]], '#3f78b5', 34); pen.line(g, [[-14, 20], [-26, 34]], '#dbe8f5', 34);
    pen.area(g, [[-34, 4], [34, 2], [40, 8], [26, 20], [-6, 28], [-32, 20]], '#f0c7a0');
    pen.line(g, [[20, 6], [46, 0]], '#f0c7a0', 11); pen.line(g, [[-26, 10], [-42, -6]], '#eabd94', 10);
    pen.line(g, [[-22, 6], [30, 5]], 'rgba(170,110,70,.35)', 1.6);
  });
  const topple = (g, w, h, m) => {
    const {A, small, fs, ui} = m, y = h - (small ? 44 : 96), z = (y - A.y0 - (small ? 8 : 20)) / 1.2, W = w - A.x0, go = ui.go, P = [[1.2, A.x0 + W * .3], [.2, A.x0 + W * (small ? .74 : .72)]];
    room(g, w, h, m, null);
    P.forEach(([L, x], i) => {
      const F = table(m, L, 80), t = !go ? 0 : still ? .33 : clamp((m.t % 5.4 - .6) * .25, 0, .83), a = F.at(t), t0 = small ? 6 : 11;
      pen.line(g, [[x, y], [x, y - L * z - (small ? 6 : 14)]], 'rgba(90,105,120,.4)', 1.4, [5, 5]);
      palm(g, x, y + 3, small ? .5 : 1);
      if (i) at(g, x, y, -a * RAD, 1, () => { pen.area(g, [[0, 0], [L * z * .16, -t0 / 2], [L * z * .16, t0 / 2]], '#f0d2a8'); pen.box(g, L * z * .16, -t0 / 2, L * z * .7, t0, 0, '#f0b429'); pen.box(g, L * z * .86, -t0 / 2, L * z * .14, t0, 2, '#dd7f8a'); });
      else plank(g, x, y, L * z, a, t0);
      if (go && t >= F.T) pen.chip(g, `${num(F.T, 2)}초 만에 넘어짐`, x + (small ? 0 : 20), y - (small ? 26 : 46), small ? 13 : fs, {c: ACC, W: w});
      else pen.text(g, i ? '0.2 m' : '1.2 m', x - (small ? 10 : 22), y - L * z * (i ? .8 : .5), fs, {al: 'right', w: 600, c: i ? '#9a6a00' : INR});
    });
    if (go) pen.chip(g, '느린 화면', w - (small ? 8 : 34), A.y0 + (small ? 14 : 18), small ? 13 : 14, {al: 'right', c: C.soft, W: w});
  };

  const rod = {
    k: '막대', nick: '넘어지는 막대', s: {th: 30, L: 2}, b: {th: 30, L: 2}, act: 'th', cols: '1fr 1.15fr 1.05fr 1.15fr',
    n: {
      th: {i: 1, at: [0, 0], n: '바닥과 이루는 각', u: '°', min: 0, max: 80, step: 5, x0: 0, c: C.blue},
      L: {i: 1, at: [0, 1], n: '막대의 길이', u: 'm', d: 1, fmt: v => trim(v), min: 1, max: 2.5, step: .5, x0: 0, c: LONG},
      tau: {at: [1, 0], n: '무게의 돌림힘', u: 'N·m', d: 1, fmt: v => trim(v), c: HV, t: HVT, f: tauOf, lo: () => 0, e: s => `30 N × ${tint(LONG, trim(s.L / 2, 2) + ' m')} × cos ${tint(C.blue, num(s.th) + '°')}`},
      I: {at: [1, 1], n: '막대의 회전 관성', u: 'kg·m²', d: 2, fmt: v => trim(v, 2), c: INR, f: s => M.rodI(s.L), e: s => `⅓ × 3 kg × (${tint(LONG, trim(s.L) + ' m')})²`},
      al: {at: [2, .5], n: '각가속도', u: 'rad/s²', d: 2, fmt: v => trim(v, 2), c: SUM, f: alOf, lo: () => 0, e: s => `${tint(HVT, trim(tauOf(s)))} ÷ ${tint(INR, trim(M.rodI(s.L), 2))}`},
      at: {at: [3, .5], n: '막대 끝의 가속도', u: 'm/s²', d: 1, fmt: v => trim(v), c: ACC, f: tipOf, lo: () => 0, hi: () => 17, e: s => `${tint(SUM, trim(alOf(s), 2))} × ${tint(LONG, trim(s.L) + ' m')}`},
    },
    l: [['th', 'tau', '눕힐수록 커요'], ['L', 'tau'], ['L', 'I'], ['tau', 'al'], ['I', 'al'], ['al', 'at', '멀수록 빨라요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '공과 막대 끝을 함께 놓으면<br>무엇이 먼저 닿을까요?', p: '막대의 아래쪽 끝은 경첩으로 바닥에 붙어 있어요. 반대쪽 끝과 공을 똑같은 높이에 실로 매달았다가 함께 끊어요.',
        show: [], fix: 1, ui: {race: 1}, ask: ['공이 먼저', '함께 닿는다', '막대 끝이 먼저'],
        a: {h: '막대 끝이<br>공을 앞질러요', show: [], ui: {race: 1, go: 1}, p: ['떨어지는 공보다 빠른 것은 없을 것 같지요. 막대 끝은 달라요.', '중력은 똑같이 작용해요. 그런데 막대는 한쪽 끝이 붙잡혀 있어서 도는 운동을 해요.', '맞아요. 자유롭게 떨어지는 공도 앞질러요. 어떻게 그럴 수 있을까요?']},
        go: '왜 더 빠를까요?',
      },
      {
        k: '돌림힘', h: '누울수록<br>무게가 더 세게 돌려요', p: '막대의 무게 30 N은 한가운데에 작용해요. 경첩에서 옆으로 잰 거리가 팔 길이라서, 막대가 누울수록 팔이 길어져요. 바닥에 닿기 바로 전이면 30 × 1 = 30 N·m예요.',
        s: {th: 0, L: 2}, b: {th: 60, L: 2}, show: ['tau'], lit: ['th', 'tau'], fix: 1, ui: {arm: 1, hi: 1.78},
      },
      {
        k: '각가속도', h: '돌림힘을 회전 관성으로<br>나누면 각가속도예요', p: '이번에는 막대를 벽에 달고 수평에서 놓아요. 끝을 잡고 돌리는 막대의 회전 관성은 ⅓ML² = 4 kg·m²예요. 30 ÷ 4 = 7.5, 1초마다 7.5 rad/s씩 빨리 돌게 돼요.',
        s: {th: 0, L: 2}, b: {th: 0, L: 2}, show: ['tau', 'I', 'al'], lit: ['tau', 'I', 'al'], fix: 1, ui: {turn: 1},
      },
      {
        k: '자리마다', h: '경첩에서 멀수록<br>더 빨리 내려와요', p: '막대는 통째로 도니까 각가속도는 어디나 같고, 가속도는 거리에 비례해요. 가운데는 7.5 m/s², 끝은 15 m/s²예요. 길이의 ⅔ 자리에서 떨어지는 공과 같아져요.',
        s: {th: 0, L: 2}, b: {th: 0, L: 2}, show: ['tau', 'I', 'al', 'at'], lit: ['L', 'al', 'at'], fix: 1, ui: {spread: 1},
      },
      {
        k: '동전', h: '⅔보다 바깥의 동전은<br>막대를 따라가지 못해요', p: '동전은 아무리 빨라도 10 m/s²로만 떨어져요. 초록 선 안쪽에서는 막대가 동전을 받친 채 내려가고, 바깥쪽에서는 막대가 먼저 달아나요.',
        s: {th: 0, L: 2}, b: {th: 0, L: 2}, lit: ['al', 'at'], fix: 1, ui: {coin: 1},
      },
      {
        k: '합치기', h: '넘어질수록<br>점점 더 세게 빨라져요', p: '60°에서는 30 × 1 × 0.5 = 15 N·m, 15 ÷ 4 = 3.75 rad/s², 끝은 7.5 m/s²예요. 누우면 15 m/s²까지 커져요. 같은 시간마다 찍은 막대의 사이가 점점 벌어져요.',
        s: {th: 60, L: 2}, b: {th: 60, L: 2}, fix: 1, ui: {strobe: 1, hi: 1.86},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.th < 1 ? '바닥에 닿기 바로 전,<br>끝은 15 m/s²로 빨라져요' : s.th > 47 ? '많이 세우면 처음이 느려서<br>공이 먼저 닿아요' : `${num(s.th)}°에서 놓으면 끝은<br>${trim(tipOf(s))} m/s²로 출발해요`), p: '막대 끝을 끌어 기울여 보세요. 길이를 바꾸면 돌림힘과 회전 관성이 함께 변해서 끝의 가속도는 그대로예요. <b>끝의 가속도 = 1.5 g cos θ</b>',
        s: {th: 30, L: 2}, b: {th: 60, L: 2}, ui: {race: 1, go: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '수평에서 놓는 순간<br>한가운데의 가속도는?', p: '3 kg, 2 m 막대의 끝은 15 m/s²예요. 떨어지는 공은 10 m/s²예요.',
            s: {th: 0, L: 2}, b: {th: 0, L: 2}, show: [], fix: 1, ui: {turn0: 1}, after: {turn0: 0, spread: 1}, then: m => { m.t = 0; }, ask: ['5 m/s²', '7.5 m/s²', '10 m/s²'], ok: 1,
            yes: '맞았어요. 7.5 m/s²예요', yp: '경첩에서 1 m 자리라 7.5 rad/s² × 1 m = 7.5 m/s²예요. 공보다 느린 까닭은 경첩이 받쳐 주기 때문이에요. 30 − 3 × 7.5 = 7.5 N으로 밀어 올려요.',
            why: ['끝의 3분의 1이에요. 한가운데는 경첩에서 끝까지의 어디쯤일까요?', '', '무게 중심이라 공처럼 떨어질 것 같지요. 그런데 경첩이 한쪽 끝을 받치고 있어요.'],
          },
          {
            h: '손바닥에 세우기<br>더 쉬운 것은 무엇일까요?', p: '1.2 m 막대와 0.2 m 연필을 세웠더니 둘 다 똑같이 10° 기울었어요. 손을 옮길 틈이 있는 쪽은 어디일까요?',
            s: {th: 80, L: 2}, b: {th: 80, L: 2}, act: 'L', show: [], lit: [], keep: 1, fix: 1, ui: {top: 1}, after: {go: 1}, then: m => { m.t = 0; }, ask: ['긴 막대', '짧은 연필', '둘이 똑같다'], ok: 0,
            yes: '맞았어요. 긴 막대예요', yp: '길이가 6배면 돌림힘은 길이에, 회전 관성은 길이의 제곱에 비례해서 각가속도가 6분의 1이 돼요. 천천히 넘어지니 손을 옮길 틈이 있어요.',
            why: ['', '가벼워서 쉬울 것 같지만, 짧은 막대는 순식간에 넘어져요. 회전 관성이 훨씬 작거든요.', '끝의 가속도는 같아요. 그런데 짧은 막대는 같은 가속도로 훨씬 큰 각을 돌아요.'],
          },
          {
            h: '동전이 떨어지지 않는<br>가장 짧은 막대를 골라 보세요', p: '동전은 경첩에서 1 m 자리에 있어요. 막대를 수평에서 놓을 때 동전과 막대가 벌어지지 않아야 해요.',
            s: {th: 0, L: 2.5}, b: {th: 0, L: 2.5}, act: 'L', show: [], fix: ['th'], ui: {pick: 1, wait: 1}, btn: '놓기', throw: m => { m.t = .9; return .345 * Math.sqrt(m.s.L / 2) / .16 + .5; }, after: {wait: 0},
            ok: m => m.s.L === 1.5, yes: '맞았어요. 1.5 m예요', yp: '길이의 ⅔까지는 공보다 천천히 내려가요. 1.5 × ⅔ = 1 m라서 동전이 딱 끝까지 붙어 있어요.',
            no: ({s}) => (s.L < 1.5 ? '동전이 막대에서 벌어졌어요. 길이의 ⅔가 1 m보다 짧아요. 더 긴 막대를 골라 보세요.' : '동전은 잘 붙어 있어요. 그런데 더 짧은 막대로도 될까요?'),
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const G = geo2(m), {s} = m;
      return [{id: 'th', x: G.x + cos(s.th * RAD) * s.L * G.z, y: G.y - sin(s.th * RAD) * s.L * G.z, r: 38}];
    },
    pull(m, id, x, y) { const G = geo2(m); m.set({th: clamp(round(atan2(G.y - y, x - G.x) / RAD / 5) * 5, 0, 80)}, 'th'); m.t = 0; },
    drop(m) { m.t = .5; },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      if (ui.top) return topple(g, w, h, m);
      if (ui.turn || ui.turn0 || ui.spread || ui.coin || ui.pick) {
        const G = geo3(m);
        room(g, w, h, m, G);
        if (ui.spread) return spread(g, w, h, m, G);
        if (ui.turn) return turnIt(g, w, h, m, G);
        if (ui.turn0) {
          plank(g, G.x, G.y, 2 * G.z, 0, G.t); hinge(g, G.x, G.y, G.t);
          pen.arrow(g, G.x + 2 * G.z - 6, G.y + G.t / 2, G.x + 2 * G.z - 6, G.y + G.t / 2 + (small ? 90 : 180), ACC, small ? 4 : 7);
          pen.chip(g, '15 m/s²', G.x + 2 * G.z - (small ? 14 : 24), G.y + (small ? 62 : 120), fs, {al: 'right', c: ACC, W: w});
          pen.dot(g, G.x + G.z, G.y, small ? 4 : 7, HV); pen.chip(g, '?', G.x + G.z, G.y + (small ? 28 : 54), fs + 2, {c: ACC});
          pen.text(g, '1 m', G.x + G.z / 2, G.y - (small ? 20 : 36), fs, {w: 600}); pen.text(g, '1 m', G.x + G.z * 1.5, G.y - (small ? 20 : 36), fs, {w: 600});
          return;
        }
        if (ui.coin) {
          const q = coins(g, w, h, m, G, 2, [.3, .65, 1, 1.24, 1.5, 1.85], 1);
          pen.chip(g, small ? '⅔ 자리' : '막대 길이의 ⅔', G.x + 2 * G.z * 2 / 3, G.y - (small ? 38 : 70), fs, {c: SUM, W: w});
          if (q.t > 0 && q.t < q.T) pen.chip(g, '아주 느린 화면', w - (small ? 8 : 34), m.A.y0 + (small ? 14 : 18), small ? 13 : 14, {al: 'right', c: C.soft, W: w});
          return;
        }
        const L = s.L, q = coins(g, w, h, m, G, L, [1], ui.wait !== 1 || m.after);
        pen.span(g, G.x, G.y - (small ? 32 : 62), G.x + G.z, G.y - (small ? 32 : 62), '#46596a', small ? 2 : 3, small ? 4 : 6);
        pen.text(g, '1 m', G.x + G.z / 2, G.y - (small ? 32 : 62), fs, {w: 600});
        if (!q.t) pen.chip(g, `막대 ${trim(L)} m`, G.x + L * G.z, G.y + (small ? 24 : 44), fs, {al: 'right', c: LONG, W: w});
        else pen.chip(g, '⅔ 자리', G.x + L * G.z * 2 / 3 + (small ? 6 : 10), G.y - (small ? 15 : 34), small ? 13 : 15, {al: 'left', c: SUM, W: w});
        return;
      }
      const G = geo2(m);
      yard(g, w, h, m, G);
      if (ui.arm) return arms(g, w, h, m, G);
      if (ui.strobe) return strobe(g, w, h, m, G);
      race(g, w, h, m, G);
      for (const k of rod.knobs(m)) { const a = m.hold || m.hot === 'th' || m.t < .9; if (a) pen.knob(g, k.x, k.y, C.blue, PI / 2 - s.th * RAD, m.hot === k.id || m.hold === k.id, small ? 11 : 14); }
    },
  };
  Flow.add('G1-07', {parts: [pulley, rod]});
})();
