/* X53-01 고리 위의 입자: ① 고리에 드는 파장(이음매, 파장, n = 0, 짝, 벤젠의 전자 여섯, 흡수하는 빛) ② 꿴 선속(에너지가 밀리고 h/e 마다 되풀이).
   높이나 바깥쪽으로 나온 정도가 ψ 의 실수부. 위상은 에너지에 비례해 돌지만 실제보다 아주 느리게 보인다. 계산은 X53-01-model.js
   부호: 위에서 보아 시계 반대 방향이 n > 0, 아래로 내려가는 선속이 Φ > 0 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X53_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, atan2, hypot, sign} = Math, TAU = PI * 2, RAD = PI / 180;
  const NC = C.orangeT, RC = C.green, WV = C.blue, PC = '#3c5a86', EC = C.plum, CU = '#c87941', CUD = '#8a4b22', WIRE = '#8f98a8', R0 = .14, BG = '242,241,250';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const veil = (g, m, c) => {
    const x0 = m.A.x0, h = m.h;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eae9f6', '#faf9ff');
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const split = (m, k) => { const R = room(m), gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al});
  const say = (g, m, t, x, y, o = {}) => pen.text(g, t, x, y, m.small ? 13 : o.px || 15, {al: o.al, c: o.c || C.soft, w: o.w || 600, halo: o.halo ?? 4});
  /* 비스듬히 보는 눈. 각 f 는 위에서 보아 시계 반대 방향, 보는 사람 앞이 −90° */
  const cam = (cx, cy, k, el = 32) => { const ce = cos(el * RAD), se = sin(el * RAD); return (f, y = 0, r = 1) => [cx + k * r * cos(f), cy - k * (y * ce + r * sin(f) * se)]; };
  const arcP = (P, a, b, y = 0, r = 1, n = 48) => Array.from({length: n + 1}, (_, i) => { const f = mix(a, b, i / n); return P(f, typeof y === 'function' ? y(f) : y, r); });
  const wireHalf = (g, m, P, front, c = WIRE) => { const q = front ? arcP(P, -PI, 0) : arcP(P, 0, PI); pen.line(g, q, c, m.small ? 3 : 5); };
  /* 고리 위의 물결: 고리에서 물결까지를 채우고 물결 선을 긋는다. half 0 뒤, 1 앞 */
  const curtain = (g, m, P, y, half, o = {}) => {
    const N = 60, a0 = half ? -PI : 0, c = o.c || WV;
    for (let i = 0; i < N;) { const at = j => a0 + PI * j / N, q = y(at(i + .5)) > 0; let j = i; while (j < N && y(at(j + .5)) > 0 === q) j++; pen.area(g, [...Array.from({length: j - i + 1}, (_, k) => P(at(i + k))), ...Array.from({length: j - i + 1}, (_, k) => P(at(j - k), y(at(j - k))))], (q ? 'rgba(35,96,196,' : 'rgba(96,108,140,') + (half ? '.26)' : '.16)')); i = j; }
    pen.line(g, arcP(P, a0, a0 + PI, y, 1, 90), c, (m.small ? 2.6 : 4.6) * (half ? 1 : .8));
  };
  const loop = (g, m, P, y, o) => { for (const h of [0, 1]) { wireHalf(g, m, P, h); curtain(g, m, P, y, h, o); } };
  const turnArrow = (g, m, P, d, c, r = 1.2, y = 0) => { const q = arcP(P, -PI / 2 - .55 * d, -PI / 2 + .5 * d, y, r, 20), e = q[20], b = P(-PI / 2 + .78 * d, y, r); pen.line(g, q, c, m.small ? 2.6 : 4.4); pen.arrow(g, e[0], e[1], b[0], b[1], c, m.small ? 2.6 : 4.4); };
  const fit = (Q, a = .34, el = 32) => { const k = min(Q.w / 2.5, Q.h / (2 * (sin(el * RAD) + a * cos(el * RAD)) + .5)); return cam(Q.x + Q.w / 2, Q.y + Q.h / 2, k, el); };
  const ghost = (g, x, y, r) => { pen.dot(g, x, y, r, '#a86f00'); pen.dot(g, x, y, r * .78, '#ffcb3d'); };
  const elec = (g, x, y, r, up) => { ghost(g, x, y, r); const d = up ? -1 : 1; pen.line(g, [[x, y - d * r * .48], [x, y + d * r * .48]], '#5a3a00', max(1.2, r * .2)); pen.line(g, [[x - r * .3, y + d * r * .12], [x, y + d * r * .5], [x + r * .3, y + d * r * .12]], '#5a3a00', max(1.2, r * .2)); };

  /* 에너지 사다리. 세로는 E₁ 의 몇 배(또는 eV) */
  const ladder = (g, m, Q, top, o = {}) => {
    const {small} = m, y1 = Q.y + Q.h - (small ? 26 : 46), y0 = Q.y + (small ? 32 : 60), Y = e => y1 - (y1 - y0) * e / top, X = i => Q.x + Q.w * (.57 + .245 * i), hw = Q.w * .1;
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, o.t || '에너지', Q.x + (small ? 8 : 16), Q.y + (small ? 14 : 27), {al: 'left', c: EC, halo: 0, px: 16});
    const ax = Q.x + (small ? 12 : 30); pen.arrow(g, ax, y1, ax, y0 - (small ? 2 : 6), '#a9b2c0', small ? 1.6 : 2.4);
    return {X, Y, hw, step: (i, e, t, c = '#4a5570', al = 1) => faint(g, al, () => { pen.line(g, [[X(i) - hw, Y(e)], [X(i) + hw, Y(e)]], c, small ? 3 : 5); if (t) say(g, m, t, X(i), Y(e) + (small ? 11 : 18), {c, halo: 0}); })};
  };

  /* 곧은 줄이 휘어 고리가 된다: u 0 곧음, 1 고리. d(s) 는 바깥쪽으로 나온 정도(px), s 는 0~1 */
  const bend = (L, cx, cy, u) => {
    const q = TAU * max(u, 1e-4), R = L / q, off = mix(0, L / TAU, u);
    return (s, d = 0) => { const a = q * (s - .5); return [cx + (R + d) * sin(a), cy + off - (R - (R + d) * cos(a))]; };
  };
  const strand = (g, m, P, d, o = {}) => {
    const N = 120, q = Array.from({length: N + 1}, (_, i) => i / N), s = m.small;
    for (let i = 0; i < N; i += 2) { const a = q[i], b = q[i + 2], u = d(a), v = d(b); pen.area(g, [P(a), P(b), P(b, v), P(a, u)], u + v > 0 ? 'rgba(35,96,196,.2)' : 'rgba(96,108,140,.18)'); }
    pen.line(g, q.map(a => P(a)), o.w || WIRE, s ? 3 : 5); pen.line(g, q.map(a => P(a, d(a))), o.c || WV, s ? 2.6 : 4.6);
  };
  const walls = (g, m, P, z, a = 1) => faint(g, a, () => { for (const [s, e] of [[0, -1], [1, 1]]) { const p = P(s, -z), q = P(s, z), t = m.small ? 7 : 13, dx = (q[1] - p[1]) / (2 * z) * t * -e, dy = -(q[0] - p[0]) / (2 * z) * t * -e; pen.area(g, [p, q, [q[0] - dx, q[1] - dy], [p[0] - dx, p[1] - dy]], '#77839a'); } });

  /* 1-1. 상자를 휘어 고리로 */
  const guess = (g, m, done) => {
    const {small} = m, t = still ? 5 : m.t, z = small ? 22 : 44;
    if (!done) {
      const R = room(m), u = key(t, [[0, 0], [2.2, 0], [4.6, 1], [7, 1], [8.6, 0], [9, 0]]), L = min(R.w * .84, R.h * 2.1), P = bend(L, R.x + R.w / 2, R.y + R.h * .5, u), a = clamp(1 - u * 12, 0, 1);
      walls(g, m, P, z * 1.15, clamp(1 - u * 1.1, 0, 1)); pen.line(g, Array.from({length: 121}, (_, i) => P(i / 120)), WIRE, small ? 4 : 7);
      faint(g, a, () => strand(g, m, P, s => z * sin(PI * s) * cos(t * 2.2)));
      if (u > .97) pen.text(g, '?', R.x + R.w / 2, R.y + R.h * .5, small ? 34 : 64, {c: EC, w: 700, halo: 0}); else if (u < .03) pill(g, m, '상자: 양 끝이 벽', R.x + R.w / 2, R.y + R.h * .5 + z * 1.9, C.soft);
      return;
    }
    split(m, .5).forEach((Q, i) => {
      card(g, Q.x, Q.y, Q.w, Q.h); const L = Q.w * (i ? .98 : .78), cx = Q.x + Q.w / 2, cy = Q.y + Q.h * .46, P = bend(i ? min(L, Q.h * 1.55) : L, cx, cy, i);
      if (!i) walls(g, m, P, z * 1.1); strand(g, m, P, i ? () => z * .55 : s => z * .95 * sin(PI * s) * cos(t * 2.2)); pen.text(g, i ? '고리' : '상자', cx, Q.y + (small ? 15 : 28), small ? 13 : 17, {w: 600, halo: 0}); pill(g, m, i ? '가장 낮은 에너지 0' : '0보다 커요', cx, Q.y + Q.h - (small ? 18 : 36), EC);
    });
  };
  /* 1-2. 이음매 */
  const seam = (g, m) => {
    const {small} = m, R = room(m), P = fit({...R, y: R.y + (small ? 24 : 44), h: R.h - (small ? 46 : 88)}), u = still ? 2 : key(m.t, [[0, 2.5], [1.3, 2.5], [3.2, 2], [6.6, 2], [7.9, 1.5], [8.8, 1.5], [10, 2], [11, 2], [12, 2.5]]), A = .34, y = f => { const s = ((f + PI / 2) % TAU + TAU) % TAU; return A * cos(u * s); };
    /* 앞쪽 이음매에서 끊어 그린다 */
    wireHalf(g, m, P, 0); curtain(g, m, P, y, 0); wireHalf(g, m, P, 1);
    const S0 = -PI / 2, e1 = A * cos(u * TAU), lw = small ? 2.6 : 4.6, seg = (a, b) => { const n = 44; for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), h = f => (f >= S0 ? A * cos(u * (f - S0)) : A * cos(u * (f - S0 + TAU))), v = [p, q], yy = v.map(f => (b <= S0 && abs(f - S0) < 1e-9 ? e1 : h(f))); pen.area(g, [P(p), P(q), P(q, yy[1]), P(p, yy[0])], yy[0] + yy[1] > 0 ? 'rgba(35,96,196,.26)' : 'rgba(96,108,140,.26)'); pen.line(g, [P(p, yy[0]), P(q, yy[1])], WV, lw); } };
    seg(-PI, S0); seg(S0, 0);
    const a = P(S0, A), b = P(S0, e1), off = M.miss(u), ok = off < .012; if (!ok) pen.line(g, [a, b], C.red, small ? 3 : 5, [5, 4]); for (const q of [a, b]) { pen.dot(g, q[0], q[1], small ? 5 : 8.5, '#fff'); pen.dot(g, q[0], q[1], small ? 3.6 : 6.4, ok ? C.green : C.red); }
    pill(g, m, `한 바퀴에 ${num(u, 1)}개`, R.x + R.w / 2, R.y + (small ? 14 : 26), NC, {px: 18}); pill(g, m, ok ? '딱 이어져요' : '어긋나요', R.x + R.w / 2, R.y + R.h - (small ? 12 : 22), ok ? C.green : C.red, {px: 17});
  };
  /* 1-3. 고리를 펴서 파장을 잰다 */
  const unroll = (g, m) => {
    const {small, s} = m, R = room(m), n = max(1, round(abs(s.n))), u = still ? 0 : key(m.t, [[0, 1], [1, 1], [3.2, 0], [7.2, 0], [8.8, 1], [9, 1]]), L = min(R.w * .9, R.h * 2.1), z = small ? 20 : 40, P = bend(L, R.x + R.w / 2, R.y + R.h * .46, u), a = clamp(1 - u * 9, 0, 1);
    strand(g, m, P, q => z * cos(TAU * n * (q - .5)));
    faint(g, a, () => { const y = z * 1.75; for (let i = 0; i < n; i++) { const p = P(i / n, -y), q = P((i + 1) / n, -y); pen.span(g, p[0] + 2, p[1], q[0] - 2, q[1], WV, small ? 2 : 3); pill(g, m, `λ ${num(M.wave(n, s.r), 2)} nm`, (p[0] + q[0]) / 2, p[1] - (small ? 15 : 26), WV); } const p = P(0, y * .95), q = P(1, y * .95); pen.span(g, p[0], p[1], q[0], q[1], RC, small ? 2 : 3); pill(g, m, `둘레 2πr = ${num(M.around(s.r), 2)} nm`, (p[0] + q[0]) / 2, p[1] + (small ? 16 : 28), RC); });
    if (u > .97) pill(g, m, `n = ${n}`, R.x + R.w / 2, R.y + R.h * .46, NC, {px: 18});
  };
  /* 1-4. n = 0: 어디서나 같은 높이 */
  const SPOT = Array.from({length: 240}, (_, i) => ((i * .61803398875 + .13 * sin(i * 12.9898)) % 1 + 1) % 1);
  const flat = (g, m) => {
    const {small} = m, [L, Q] = split(m, .6), c = 9, t = still ? 7 : m.t % c, n = floor(clamp((t - .6) / 5, 0, 1) * 240), al = 1 - ease((t - 8.3) / .6), P = fit({...L, h: L.h - (small ? 20 : 40)}), B = new Array(12).fill(0);
    loop(g, m, P, () => .3); faint(g, al, () => { for (let i = 0; i < n; i++) { const f = TAU * SPOT[i], p = P(f, 0, 1 + .05 * sin(i * 7.7)); pen.dot(g, p[0], p[1], small ? 1.6 : 2.8, '#c9820a'); B[floor(SPOT[i] * 12)]++; } });
    pill(g, m, 'ψ가 어디서나 같아요', L.x + L.w / 2, L.y + L.h - (small ? 12 : 22), WV);
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, small ? '재어 본 자리' : '재어 본 전자의 자리', Q.x + Q.w / 2, Q.y + (small ? 15 : 28), {halo: 0, px: 16, c: '#8a5a00'});
    const cx = Q.x + Q.w / 2, cy = Q.y + Q.h * .55, r0 = min(Q.w, Q.h * .8) * .17, rr = min(Q.w, Q.h * .8) * .235; pen.dot(g, cx, cy, r0, '#f0eef8'); faint(g, al, () => { for (let i = 0; i < 12; i++) { const a = -TAU * i / 12 - .03, b = -TAU * (i + 1) / 12 + .03, r = r0 + rr * B[i] / 20, k = [0, .25, .5, .75, 1]; pen.area(g, [...k.map(v => [cx + r0 * cos(mix(a, b, v)), cy + r0 * sin(mix(a, b, v))]), ...k.map(v => [cx + r * cos(mix(b, a, v)), cy + r * sin(mix(b, a, v))])], '#f0b64a'); } }); pen.text(g, `${n}번`, cx, cy, small ? 13 : 16, {w: 600, halo: 0, c: C.soft});
  };
  /* 1-5. 짝 */
  const pair = (g, m) => {
    const {small} = m, [L, Q] = split(m, .66), t = still ? .5 : m.t, D = ladder(g, m, Q, 4.3, {});
    [1, -1].forEach((n, i) => { const q = {x: L.x + L.w / 2 * i, y: L.y + (small ? 16 : 26), w: L.w / 2, h: L.h - (small ? 32 : 60)}, P = fit(q, .3); loop(g, m, P, f => .3 * cos(n * f - .9 * t)); turnArrow(g, m, P, n, NC, 1.2, -.36); const c = P(0, 0, 0); pill(g, m, `n = ${num(n)}`, c[0], L.y + (small ? 14 : 26), NC, {px: 18}); });
    say(g, m, '아주 느리게 보여 줘요', L.x + L.w / 2, L.y + L.h - (small ? 9 : 14));
    D.step(0, 0, '0'); const b = still ? 1 : .55 + .45 * sin(t * 2); for (const n of [-1, 1]) { faint(g, .22 * b + .05, () => pen.box(g, D.X(n) - D.hw * 1.15, D.Y(1) - (small ? 5 : 9), D.hw * 2.3, small ? 10 : 18, 6, EC)); D.step(n, 1, small ? num(n) : `n = ${num(n)}`, EC); D.step(n, 4, small ? num(2 * n) : `n = ${num(2 * n)}`); }
  };
  /* 벤젠: 위에서 본 탄소 여섯과 수소 여섯 */
  const benzene = (g, m, cx, cy, k, a = 1) => faint(g, a, () => {
    const {small} = m, V = (i, r) => [cx + r * k * cos(PI / 3 * i + PI / 6), cy + r * k * sin(PI / 3 * i + PI / 6)];
    for (let i = 0; i < 6; i++) { pen.line(g, [V(i, 1), V(i + 1, 1)], '#aab3c1', small ? 4 : 8); pen.line(g, [V(i, 1), V(i, 1.62)], '#c6cdd7', small ? 3 : 5); }
    g.beginPath(); g.arc(cx, cy, k, 0, 7); g.strokeStyle = 'rgba(31,127,76,.55)'; g.lineWidth = small ? 1.6 : 2.6; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 6; i++) { const p = V(i, 1), q = V(i, 1.62); pen.dot(g, p[0], p[1], k * .2, '#4b5566'); pen.dot(g, p[0] - k * .05, p[1] - k * .06, k * .08, '#7d8899'); pen.dot(g, q[0], q[1], k * .13, '#aeb7c4'); pen.dot(g, q[0] - k * .03, q[1] - k * .03, k * .06, '#fff'); }
  });
  const SLOT = [[0, 0, -1], [0, 0, 1], [1, 1, -1], [-1, 1, -1], [1, 1, 1], [-1, 1, 1]];
  const seat = (m, D, i, r) => { const [x, e, q] = SLOT[i]; return [D.X(x) + q * D.hw * .5, D.Y(e) - r - (m.small ? 2 : 3)]; };
  const steps3 = (m, D) => { D.step(0, 0, '0'); for (const n of [-1, 1]) { D.step(n, 1, num(n)); D.step(n, 4, num(2 * n)); } };
  /* 1-6. 여섯을 채운다 */
  const fill = (g, m) => {
    const {small} = m, [L, Q] = split(m, .5), c = 9.5, t = still ? 8 : m.t % c, cx = L.x + L.w / 2, cy = L.y + L.h * .46, k = min(L.w / 3.9, L.h / 4.4), D = ladder(g, m, Q, 4.3, {}), r = min(D.hw * .42, small ? 6.5 : 12), al = 1 - ease((t - 8.8) / .5); benzene(g, m, cx, cy, k); steps3(m, D);
    faint(g, al, () => { for (let i = 0; i < 6; i++) { const a = -PI / 3 * i - .5 * min(t, .6 + i * .75), p = [cx + k * cos(a), cy + k * sin(a)], q = seat(m, D, i, r), u = ease((t - .6 - i * .75) / .65); elec(g, mix(p[0], q[0], u), mix(p[1], q[1], u) - sin(PI * u) * (small ? 14 : 34), r, i % 4 < 2 ? i !== 1 : 0); } if (t > 5.3) pill(g, m, '꽉 찼어요', D.X(0), D.Y(2.45), EC); });
    pill(g, m, '벤젠 C₆H₆', cx, L.y + L.h - (small ? 14 : 26), C.soft);
  };
  const ray = (g, m, x0, x1, y, lam, amp, ph, c) => { if (x1 - x0 < 2) return; const n = max(8, round((x1 - x0) / 2)); pen.line(g, Array.from({length: n + 1}, (_, i) => { const x = mix(x0, x1, i / n), e = min(1, (x - x0) / lam, (x1 - x) / lam); return [x, y + amp * max(0, e) * sin(TAU * x / lam - ph)]; }), c, m.small ? 2.4 : 4); };
  /* 1-7. 빛을 흡수한다 */
  const absorb = (g, m) => {
    const {small} = m, [L, Q] = split(m, .5), c = 8.5, t = still ? 6 : m.t % c, cx = L.x + L.w / 2, cy = L.y + L.h * .46, k = min(L.w / 3.9, L.h / 4.4), D = ladder(g, m, Q, 4.3, {}), r = min(D.hw * .42, small ? 6.5 : 12), u = ease((t - 2.5) / .9) * (1 - ease((t - 7.6) / .8)), len = L.w * .55, h = L.x - len + (len + k * 1 + cx - L.x) * clamp(t / 2.4, 0, 1);
    benzene(g, m, cx, cy, k); g.save(); g.beginPath(); g.rect(L.x, L.y, cx - L.x, L.h); g.clip(); ray(g, m, h, h + len, cy, small ? 15 : 28, small ? 8 : 15, t * 6, '#7b3fd0'); g.restore(); steps3(m, D);
    for (let i = 0; i < 6; i++) { const p = seat(m, D, i, r), j = i === 4 ? u : 0; elec(g, p[0], mix(p[1], D.Y(4) - r - 3, j), r, i % 4 < 2 ? i !== 1 : 0); }
    if (u > .02) { faint(g, u, () => { pen.arrow(g, D.X(0), D.Y(1), D.X(0), D.Y(4), EC, small ? 2.6 : 4.4); pill(g, m, `3E₁ = ${num(M.gap(R0), 1)} eV`, D.X(0), D.Y(2.5), EC); }); }
    pill(g, m, '약 210 nm 자외선', cx, L.y + L.h - (small ? 14 : 26), '#6a35b8');
  };
  /* 1-8. 바꿔 보기 */
  const free = (g, m) => {
    const {small, s, mem} = m, [L, Q] = split(m, .58), n = round(s.n), P0 = fit({...L, h: L.h - (small ? 20 : 30)}), k = s.r / .3, P = (f, y = 0, r = 1) => P0(f, y * (.45 + .55 * k), r * k), D = ladder(g, m, Q, 20, {t: small ? 'E (eV)' : '에너지 (eV)'});
    loop(g, m, P, f => .32 * cos(n * f - (mem.ph || 0)));  if (n) turnArrow(g, m, P, sign(n), NC, 1.12, -.5); const K = grip(m), o = P(0, 0, 0), e = P(.0, 0, 1); pen.line(g, [o, e], RC, small ? 1.6 : 2.6, [5, 4]); pen.knob(g, K.x, K.y, RC, 0, m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
    say(g, m, '아주 느리게 보여 줘요', L.x + L.w / 2, L.y + L.h - (small ? 7 : 12));
    g.save(); g.beginPath(); g.rect(Q.x, Q.y, Q.w, Q.h); g.clip(); for (let q = 0; q < 4; q++) { const E = M.energy(q, s.r); if (E > 20) continue; for (const d of q ? [-1, 1] : [0]) D.step(d, E, '', d * q === n ? EC : '#a7b0bf'); } g.restore();
    const E = M.energy(n, s.r); if (E <= 20) { const x = D.X(sign(n)); ghost(g, x, D.Y(E) - (small ? 7 : 12), small ? 5.5 : 9); pill(g, m, `${num(E, 1)} eV`, x, D.Y(E) + (E > 17 ? 1 : -1) * (small ? 25 : 44), EC); } else pill(g, m, `↑ ${num(E, 1)} eV`, D.X(0), Q.y + (small ? 42 : 76), EC);
  };
  const grip = m => { const [L] = split(m, .58), P = fit({...L, h: L.h - (m.small ? 20 : 30)}), p = P(0, 0, m.s.r / .3); return {id: 'r', x: p[0], y: p[1], r: m.small ? 30 : 42, P}; };
  /* 막대 둘로 에너지를 견준다 */
  const bars = (g, m, x, y, h, v, c, t) => { const w = m.small ? 16 : 30; pen.box(g, x - w / 2, y - h, w, h, 4, 'rgba(120,110,160,.12)'); pen.box(g, x - w / 2, y - h * v, w, h * v, 3, c); if (t) pill(g, m, t, x, y - h * v - (m.small ? 14 : 24), c); };
  /* 문제 1: 에너지가 같은 반지름 */
  const tune = (g, m) => {
    const {small, s, ui} = m, go = !ui.wait, t = still ? .4 : m.t, u = go ? (still ? 1 : ease(t / 1.2)) : 0, E0 = M.energy(1, .1), E = M.energy(2, s.r);
    split(m, .44).forEach((Q, i) => {
      card(g, Q.x, Q.y, Q.w, Q.h); const n = i + 1, r = i ? s.r : .1, W = {x: Q.x, y: Q.y + (small ? 20 : 34), w: Q.w * .8, h: Q.h - (small ? 40 : 70)}, k0 = min(split(m, .44)[0].w * .8 / 2.5, W.h / 2.1) * 2.1, P0 = cam(W.x + W.w / 2 + (small ? 2 : 6), W.y + W.h / 2, min(k0, W.w / 2.3)), k = r / .3, P = (f, y = 0, q = 1) => P0(f, y * .5, q * k), e = i ? E : E0;
      loop(g, m, P, f => .32 * cos(n * f - (i && !go ? 0 : .9 * t * e / E0))); say(g, m, i ? 'n = 2인 고리' : 'n = 1인 고리', Q.x + Q.w * .44, Q.y + (small ? 15 : 28), {halo: 0, c: NC, px: 16}); pill(g, m, `반지름 ${num(r, 2)} nm`, Q.x + Q.w * .44, Q.y + Q.h - (small ? 16 : 30), RC);
      const x = Q.x + Q.w * .88, y = Q.y + Q.h - (small ? 14 : 28), H = Q.h * .62; if (i && !go) { bars(g, m, x, y, H, 0, EC); pen.text(g, '?', x, y - H / 2, small ? 22 : 36, {c: EC, w: 700, halo: 0}); } else { bars(g, m, x, y, H, min(1, e / 15.4) * (i ? u : 1), EC); say(g, m, `${num(e, 1)} eV`, x - (small ? 6 : 8), y - H - (small ? 12 : 20), {c: EC, halo: 0}); }
    });
  };
  /* 문제 2: 같은 길이의 상자와 고리 */
  const versus = (g, m, done) => {
    const {small} = m, [L, Q] = done ? split(m, .62) : [room(m)], t = still ? .3 : m.t, z = small ? 17 : 34, W = min(L.w * .76, L.h * 1.9), cx = L.x + L.w / 2, P = bend(W, cx, L.y + L.h * .2, 0), N = bend(W, cx, L.y + L.h * .66, 1);
    walls(g, m, P, z * 1.15); strand(g, m, P, s => z * sin(PI * s) * cos(1.1 * t)); strand(g, m, N, s => z * .8 * cos(TAU * s + (done ? 4.4 : 1.1) * t)); say(g, m, '길이 L인 상자의 바닥', cx, L.y + L.h * .2 + z * 1.55, {c: C.soft}); if (done) say(g, m, '둘레 L인 고리의 n = 1', cx, L.y + L.h - (small ? 12 : 26), {c: RC}); else { say(g, m, '둘레 L', cx, L.y + L.h * .66 - (small ? 8 : 12), {c: RC, px: 16}); say(g, m, 'n = 1', cx, L.y + L.h * .66 + (small ? 9 : 13), {c: NC, px: 16}); }
    if (done) { card(g, Q.x, Q.y, Q.w, Q.h); const u = still ? 1 : ease(t / 1.3), y = Q.y + Q.h - (small ? 28 : 52), H = (Q.h - (small ? 76 : 140)); say(g, m, '에너지', Q.x + Q.w / 2, Q.y + (small ? 15 : 28), {c: EC, halo: 0, px: 16}); [[.28, .25, '상자', '1'], [.72, 1, '고리', '4']].forEach(([x, v, a, b]) => { const X = Q.x + Q.w * x; bars(g, m, X, y, H, v * u, EC, u > .9 ? b : ''); say(g, m, a, X, y + (small ? 13 : 22), {halo: 0}); }); }
  };
  /* 문제 3: 반지름이 두 배인 고리 */
  const larger = (g, m, done) => {
    const {small} = m, t = still ? 1.2 : m.t; split(m, .5).forEach((Q, i) => {
      card(g, Q.x, Q.y, Q.w, Q.h); const k = min(Q.w / 2.6, Q.h * (done ? .175 : .215)) * (i ? 1 : .5), cx = Q.x + Q.w / 2, cy = Q.y + Q.h * (done ? .395 : .46); g.beginPath(); g.arc(cx, cy, k, 0, 7); g.strokeStyle = WIRE; g.lineWidth = small ? 3 : 5; g.stroke(); for (let j = 0; j < 6; j++) { const a = -j * PI / 3 - .5 * t / (i ? 4 : 1); ghost(g, cx + k * cos(a), cy + k * sin(a), small ? 4.5 : 8); }
      say(g, m, i ? '반지름 2배' : '처음 고리', cx, Q.y + (small ? 15 : 28), {c: RC, halo: 0, px: 16}); const y = Q.y + Q.h * .76; if (done) { const l = Q.w * .2 * (i ? 4 : 1); g.save(); g.beginPath(); g.rect(Q.x, Q.y, Q.w, Q.h); g.clip(); const n = 90; pen.line(g, Array.from({length: n + 1}, (_, j) => { const x = Q.x + Q.w * (.08 + .84 * j / n); return [x, y + Q.h * .065 * sin(TAU * (x - Q.x) / l - 2 * t)]; }), '#7b3fd0', small ? 2.4 : 4); g.restore(); pill(g, m, i ? '파장 4배' : '파장 1', cx, Q.y + Q.h - (small ? 14 : 26), '#6a35b8'); } else pill(g, m, '전자 여섯 개', cx, Q.y + Q.h - (small ? 16 : 30), '#8a5a00');
    });
  };

  const LAM = s => M.wave(round(s.n), s.r), lamT = s => (round(s.n) ? `h ÷ ${tint(WV, num(LAM(s), 2) + ' nm')}` : '파장이 끝없이 길어 0');
  const circle = {
    k: '드는 파장', nick: '고리에 드는 파장',
    s: {n: 2, r: R0}, b: {n: 1, r: R0}, act: 'n', cols: '1fr 1.15fr 1.15fr',
    n: {
      n: {i: 1, at: [0, 0], n: '드는 파장의 수 n', u: '', min: -3, max: 3, step: 1, c: NC},
      r: {i: 1, at: [0, 1], n: '고리의 반지름 r', u: 'nm', d: 2, min: .1, max: .3, step: .01, c: RC},
      p: {at: [1, .5], n: '운동량의 크기', u: '10⁻²⁴ kg·m/s', d: 2, c: PC, f: s => M.mom(s.n, s.r), lo: () => 0, hi: () => 3.3, e: lamT},
      E: {at: [2, .5], n: '에너지', u: 'eV', d: 1, c: EC, f: s => M.energy(s.n, s.r), lo: () => 0, hi: s => 1.05 * max(M.energy(3, s.r), M.energy(s.n, .1)), e: s => `(${tint(PC, num(M.mom(s.n, s.r), 2) + ' × 10⁻²⁴')})² ÷ 2m`},
    },
    l: [['n', 'p', '많이 들수록 짧은 파장'], ['r', 'p', '둘레 2πr'], ['p', 'E', '제곱에 비례']],
    enter(m) { m.mem.own = 0; },
    tick(m, e) { if (!still) m.mem.ph = (m.mem.ph || 0) + e * .5 * M.energy(round(m.s.n), m.s.r) / M.E1(R0); },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    knobs(m) { return m.ui.free ? [grip(m)] : []; },
    pull(m, id, x) { const P = grip(m).P, a = P(0, 0, 0)[0], b = P(0, 0, 1)[0]; m.set({r: clamp(round((x - a) / (b - a) * 30) / 100, .1, .3)}, 'r'); },
    steps: [
      {
        k: '예상', h: '상자를 휘어 고리로 만들면<br>가장 낮은 에너지는요?', p: '상자에 갇힌 전자는 가장 낮은 칸에서도 에너지가 0이 아니었어요. 벽을 없애고 두 끝을 이어 고리로 만들었어요.',
        s: {n: 2, r: R0}, show: [], fix: 1, ui: {guess: 1}, ask: ['여전히 0보다 크다', '0이 될 수 있다', '상자보다 더 커진다'],
        a: {h: '고리에서는 에너지가<br>0이 될 수 있어요', show: [], ui: {guess: 2}, p: ['상자에서는 벽 때문에 물결이 꼭 휘어야 해요. 고리에는 벽이 없어서 평평한 물결도 돼요.', '맞아요. 벽이 없으니 어디서나 높이가 같은 평평한 물결도 돼요. 휘지 않으니 에너지가 0이에요.', '벽이 없어져서 물결이 억지로 휠 까닭이 없어졌어요. 평평한 물결도 돼요.']},
        go: '다른 에너지는요?',
      },
      {
        k: '이음매', h: '한 바퀴에 파장이<br>딱 맞게 들어가야 해요', p: '물결이 고리를 한 바퀴 돌아오면 처음 높이와 이어져야 해요. 2.5개가 들면 이음매가 어긋나고, 2개가 들면 매끄럽게 이어져요. 그래서 n은 정수만 돼요.',
        s: {n: 2, r: R0}, show: ['n'], lit: ['n'], fix: 1, ui: {seam: 1},
      },
      {
        k: '파장', h: '둘레를 n으로 나눈 것이<br>파장이에요', p: '고리를 펴서 재면 파장 두 개가 둘레를 꼭 채워요. 파장이 짧을수록 <b>운동량 h ÷ λ</b>가 커요.',
        s: {n: 2, r: R0}, b: {n: 1, r: R0}, show: ['n', 'r', 'p'], lit: ['p'], fix: 1, ui: {unroll: 1},
      },
      {
        k: '바닥', h: '파장이 하나도 안 들면<br>에너지가 0이에요', p: 'n = 0이면 물결이 평평해서 운동량도 에너지도 0이에요. 대신 전자의 자리를 재면 고리 어디서나 고르게 나와요. 자리를 전혀 모르니 불확정성 원리에도 맞아요.',
        s: {n: 0, r: R0}, b: {n: 1, r: R0}, show: ['n', 'r', 'p', 'E'], lit: ['n', 'E'], fix: 1, ui: {flat: 1},
      },
      {
        k: '짝', h: '반대로 도는 두 물결은<br>에너지가 같아요', p: 'n = 1은 위에서 보아 시계 반대 방향, n = −1은 시계 방향으로 돌아요. 운동량의 크기가 같아 에너지도 같아요. 이렇게 에너지가 같은 상태가 여럿인 것을 <b>축퇴</b>라고 해요.',
        s: {n: 1, r: R0}, b: {n: 1, r: R0}, show: ['n', 'r', 'p', 'E'], lit: ['n', 'E'], fix: 1, ui: {pair: 1},
      },
      {
        k: '벤젠', h: '전자 여섯이면<br>±1 칸까지 꽉 차요', p: '벤젠에서는 전자 여섯 개가 반지름 약 0.14 nm인 고리를 함께 돌아요. 한 상태에 둘씩 낮은 칸부터 넣으면 빈자리 없이 끝나요. 벤젠이 유난히 안정한 까닭이에요. 전자끼리 미는 힘은 무시했어요.',
        s: {n: 1, r: R0}, b: {n: 1, r: R0}, show: ['n', 'r', 'p', 'E'], lit: ['r', 'E'], fix: 1, ui: {fill: 1},
      },
      {
        k: '빛', h: '5.8 eV의 빛을 만나면<br>한 칸 위로 뛰어요', p: '꽉 찬 ±1 칸에서 빈 ±2 칸까지는 4E₁ − E₁ = 3E₁이에요. 파장으로 약 210 nm인 자외선이지요. 실제 벤젠은 전자끼리 밀어서 184, 204, 256 nm 부근의 세 띠로 갈라져요.',
        s: {n: 2, r: R0}, b: {n: 1, r: R0}, show: ['n', 'r', 'p', 'E'], lit: ['n', 'E'], fix: 1, ui: {absorb: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const n = round(s.n); return n ? `파장 ${abs(n)}개가 들어<br>에너지는 ${num(M.energy(n, s.r), 1)} eV예요` : '파장이 들지 않아<br>에너지가 0이에요'; }, p: '고리의 손잡이를 끌거나 막대로 n과 반지름을 바꿔 보세요. 고리가 작을수록 칸 사이가 벌어져요. <b>E = n²ħ² ÷ 2mr²</b>',
        s: {n: 2, r: R0}, b: {n: 1, r: R0}, act: 'r', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 고리의 에너지가<br>같아지게 해 보세요', p: '왼쪽은 n = 1이고 반지름이 0.10 nm예요. 오른쪽은 n = 2예요. 오른쪽 고리의 반지름을 정해 보세요.',
            s: {n: 2, r: .14}, b: {n: 2, r: .14}, act: 'r', show: ['n', 'r'], lit: ['r'], fix: ['n'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '에너지 재기', throw: () => 1.4,
            ok: ({s}) => abs(s.r - .2) < .004, yes: '맞았어요. 0.20 nm예요', yp: '둘레가 두 배면 파장이 두 개 들어도 파장의 길이가 같아요. 에너지는 둘 다 3.8 eV예요.',
            no: ({s}) => (s.r < .2 ? '에너지가 더 커요. 파장이 너무 짧아요.' : '에너지가 더 작아요. 파장이 너무 길어요.'),
          },
          {
            h: '고리의 n = 1은 상자<br>바닥 에너지의 몇 배일까요?', p: '상자의 길이와 고리의 둘레가 똑같이 L이에요. 같은 전자를 넣었어요.',
            s: {n: 1, r: R0}, b: {n: 1, r: R0}, show: [], lit: [], keep: 1, fix: 1, ui: {versus: 1}, after: {versus: 2}, then: m => { m.t = 0; }, ask: ['1배', '2배', '4배'], ok: 2,
            yes: '맞았어요. 4배예요', yp: '상자는 h²/8mL²이고, 고리는 r = L/2π를 넣으면 h²/2mL²이에요. 상자에는 반파장이, 고리에는 한 파장이 들어서 파장이 절반이에요.',
            why: ['L에 들어 있는 물결의 개수가 서로 달라요.', '파장이 몇 배인지까지는 맞아요. 에너지는 운동량의 제곱에 비례해요.', ''],
          },
          {
            h: '고리의 반지름이 두 배면<br>흡수하는 빛은요?', p: '전자 여섯 개는 그대로예요. 꽉 찬 칸에서 바로 위 칸으로 뛸 때를 생각해요.',
            s: {n: 2, r: R0}, b: {n: 1, r: R0}, show: [], lit: [], keep: 1, fix: 1, ui: {larger: 1}, after: {larger: 2}, then: m => { m.t = 0; }, ask: ['파장이 4배', '파장이 2배', '파장이 ¼배'], ok: 0,
            yes: '맞았어요. 파장이 4배예요', yp: '칸 사이 3ħ²/2mr²이 4분의 1로 줄어요. 빛의 파장은 hc ÷ 에너지라 4배로 길어져요.',
            why: ['', '에너지는 반지름의 제곱에 반비례해요.', '줄어드는 것은 에너지예요. 에너지가 작은 빛의 파장은 긴가요, 짧은가요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h);
      if (ui.guess) guess(g, m, ui.guess > 1);
      else if (ui.seam) seam(g, m);
      else if (ui.unroll) unroll(g, m);
      else if (ui.flat) flat(g, m);
      else if (ui.pair) pair(g, m);
      else if (ui.fill) fill(g, m);
      else if (ui.absorb) absorb(g, m);
      else if (ui.tune) tune(g, m);
      else if (ui.versus) versus(g, m, ui.versus > 1);
      else if (ui.larger) larger(g, m, ui.larger > 1);
      else free(g, m);
      veil(g, m, BG);
    },
  };

  /* ══ 2. 꿴 선속 ══ 고리의 반지름 50 nm */
  const MAGT = C.orangeT, KC = '#3c5a86', RB = 50, NCOL = {'-2': '#8a6a2a', '-1': C.green, 0: '#5a6679', 1: C.blue, 2: '#8a5a9a', 3: '#a0522d', '-3': '#77839a'}, col = n => NCOL[n] || '#77839a', En = (n, F) => (n - F) ** 2, mu = (n, F) => M.energy(n, RB, F) * 1e6;
  /* 고리 가운데의 가는 코일. 선속은 아래로 내려가는 쪽이 + */
  const tube = (g, m, P, F, o = {}) => {
    const {small} = m, r = .2, H = .5, N = 8, cw = small ? 3 : 5.5, d = 2 * H / N, k = o.k || 1;
    for (let i = 0; i < N; i++) faint(g, .5, () => pen.line(g, arcP(P, 0, PI, -H + d * (i + .5), r, 12), CUD, cw));
    if (abs(F) > .02) { const q = sign(F), l = min(1, abs(F)), a = P(0, q * (H + .08 + .14 * l), 0), b = P(0, -q * (H + .2 + .26 * l), 0); pen.arrow(g, a[0], a[1], b[0], b[1], C.orange, (small ? 4 : 7.5) * mix(.55, 1, l) * k); }
    for (let i = 0; i < N; i++) { const q = arcP(P, -PI, 0, -H + d * (i + .5), r, 12); pen.line(g, q, CUD, cw); pen.line(g, q, CU, cw * .62); }
  };
  /* 전자 한 개와 평균 빠르기 화살표 */
  const rider = (g, m, P, a, v, c) => {
    const {small} = m, p = P(a), l = clamp(v, -2.6, 2.6) * .5, q = Array.from({length: 13}, (_, i) => P(a + l * i / 12, 0, 1)); if (abs(v) > .04) { const e = q[12], f = q[10]; pen.line(g, q.slice(0, 12), c, small ? 3 : 5.5); head(g, e[0], e[1], atan2(e[1] - f[1], e[0] - f[0]), min(small ? 8 : 14, hypot(e[0] - p[0], e[1] - p[1]) * .6), c); } ghost(g, p[0], p[1], small ? 6 : 10.5);
  };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  const RIDE = n => 'a' + n, angle = (m, n) => (still ? -PI / 2 + .9 * n : -PI / 2 + (m.mem[RIDE(n)] || 0));
  const track = (g, m, P, F, L, o = {}) => { wireHalf(g, m, P, 0); const up = [], dn = []; for (const n of L) { const a = angle(m, n); (sin(a) > 0 ? up : dn).push([n, a]); } for (const [n, a] of up) rider(g, m, P, a, n - F, col(n)); tube(g, m, P, F, o); wireHalf(g, m, P, 1); for (const [n, a] of dn) rider(g, m, P, a, n - F, col(n)); };
  const fitT = Q => fit(Q, .62, 32);

  const askF = (g, m, done) => {
    const {small, mem} = m, t = still ? 3 : m.t;
    if (!done) { const R = room(m), P = fitT(R), F = still ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [5.4, 1], [7, 0]]); wireHalf(g, m, P, 0); tube(g, m, P, F); wireHalf(g, m, P, 1); const p = P(-.9); ghost(g, p[0], p[1], small ? 6 : 10.5); const q = P(0, .5, 0); pill(g, m, F > .05 ? '선속 켬' : '선속 끔', q[0] + (small ? 30 : 60), R.y + (small ? 16 : 30), MAGT, {al: 'left'}); const e = P(PI, 0, 1.05); pen.text(g, '?', e[0] - (small ? 14 : 30), e[1], small ? 30 : 56, {c: EC, w: 700, halo: 0}); return; }
    const [L, Q] = split(m, .62), F = still ? .3 : key(t, [[0, 0], [.8, 0], [2.6, .3], [6.6, .3], [7.8, 0]]), P = fitT(L), D = ladder(g, m, Q, 2, {}); mem.F = F; track(g, m, P, F, [1]); D.step(0, 1, '', '#c6cdd7'); D.step(0, En(1, F), '', EC); ghost(g, D.X(0), D.Y(En(1, F)) - (small ? 8 : 13), small ? 5.5 : 9); pill(g, m, F > .02 ? '내려가요' : '처음', D.X(0), D.Y(1) - (small ? 32 : 56), EC);
  };
  /* 2-2. 느려지는 쪽과 빨라지는 쪽 */
  const slow = (g, m) => {
    const {small, mem} = m, R = room(m), t = still ? 5 : m.t, F = key(t, [[0, 0], [1.6, 0], [3.4, .3], [8, .3], [9, 0]]); mem.F = F;
    [1, -1].forEach((n, i) => { const q = {x: R.x + R.w / 2 * i, y: R.y + (small ? 24 : 42), w: R.w / 2, h: R.h - (small ? 46 : 84)}, P = fitT(q); track(g, m, P, F, [n]); const x = q.x + q.w / 2; pill(g, m, `n = ${num(n)}`, x, R.y + (small ? 13 : 24), col(n), {px: 17}); pill(g, m, F < .01 ? '빠르기 1' : `${n > 0 ? '느려져요' : '빨라져요'} ${num(abs(n - F), 2)}`, x, R.y + R.h - (small ? 12 : 22), col(n)); }); say(g, m, small ? '아주 느리게' : '실제보다 아주 느리게', R.x + R.w / 2, R.y + R.h - (small ? 12 : 22));
  };
  /* 포물선 위의 점들: 가로는 n − F */
  const bowl = (g, m, Q, F, o = {}) => {
    const {small} = m, px = small ? 13 : 15, X = v => Q.x + Q.w * (.5 + v / 6.6), y1 = Q.y + Q.h - (small ? 42 : 76), y0 = Q.y + (small ? 30 : 52), Y = e => y1 - (y1 - y0) * e / 5.2, lim = 2.28;
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, '에너지', Q.x + (small ? 8 : 16), Q.y + (small ? 14 : 26), {al: 'left', c: EC, halo: 0, px: 16}); pen.line(g, [[X(-2.6), y1], [X(2.6), y1]], '#9aa6b5', 1.8);
    for (let v = -2; v <= 2; v++) { pen.line(g, [[X(v), y1 - 4], [X(v), y1 + 4]], '#9aa6b5', 1.8); say(g, m, num(v), X(v), y1 + (small ? 12 : 20), {halo: 0, px}); } say(g, m, small ? '남은 수 n − Φ/(h/e)' : '남은 도는 수 n − Φ/(h/e)', Q.x + Q.w / 2, y1 + (small ? 29 : 50), {halo: 0, c: KC, px});
    pen.line(g, Array.from({length: 81}, (_, i) => mix(-lim, lim, i / 80)).map(v => [X(v), Y(v * v)]), '#c9cfdb', small ? 2.6 : 4.4);
    for (let n = -2; n <= 2; n++) if (o.was) { pen.dot(g, X(n), Y(n * n), small ? 5.5 : 9, '#d9dde6'); pen.dot(g, X(n), Y(n * n), small ? 3.8 : 6.4, '#fff'); }
    for (let n = -3; n <= 4; n++) { const v = n - F, a = clamp((lim - abs(v)) / .15 + .2, 0, 1); faint(g, a, () => { const x = X(v), y = Y(v * v), hit = !o.on || o.on.includes(n); pen.line(g, [[x, y], [x, y1]], col(n) + '55', small ? 1.4 : 2.2, [4, 4]); pen.dot(g, x, y, small ? (hit ? 6 : 4.6) : hit ? 10.5 : 8, col(n)); const w = abs(v), z = small ? .6 : 1; if (w < lim - .02) say(g, m, `${small ? '' : 'n = '}${num(n)}`, x + sign(v) * (small ? 15 : 36) * min(1, w / .3), y + z * (w < .3 ? mix(-24, -13, w / .3) : mix(-13, 3, min(1, (w - .3) / .5))), {c: col(n), px: 16}); }); }
    return {X, Y, y1};
  };
  const slide = (g, m) => { const {small} = m, R = room(m), F = still ? .3 : key(m.t, [[0, 0], [1.2, 0], [3, .3], [7, .3], [8.2, 0]]), W = {...R, x: R.x + R.w * .06, w: R.w * .88}, B = bowl(g, m, W, F, {was: 1, on: [1]}); pill(g, m, `Φ = ${num(F, 2)} h/e`, B.X(0), W.y + (small ? 16 : 30), MAGT); };
  /* 2-4. 갈라지는 짝 */
  const parted = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, .5), F = still ? .3 : key(m.t, [[0, 0], [1.2, 0], [3, .3], [7, .3], [8.2, 0]]), P = fitT({...L, h: L.h - (small ? 20 : 34)}), D = ladder(g, m, Q, 2.05, {}); mem.F = F; track(g, m, P, F, [1, -1]); pill(g, m, `Φ = ${num(F, 2)} h/e`, L.x + L.w / 2, L.y + L.h - (small ? 12 : 22), MAGT);
    for (const n of [-1, 1]) D.step(n, 1, '', '#d3d8e1'); pen.line(g, [[D.X(-1) + D.hw, D.Y(1)], [D.X(1) - D.hw, D.Y(1)]], '#d3d8e1', 1.6, [4, 4]); for (const n of [-1, 0, 1]) { const e = En(n, F); D.step(n, e, '', col(n)); say(g, m, small ? num(n) : `n = ${num(n)}`, D.X(n), D.Y(e) + (small ? 11 : 18), {c: col(n), halo: 3}); if (F > .29) say(g, m, `${num(e, 2)}E₁`, D.X(n), D.Y(e) - (small ? 11 : 18), {c: EC, halo: 3, px: 16}); }
  };
  /* 선속과 에너지의 그래프 */
  const curves = (g, m, Q, a, b, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 26 : 50, top = o.top || 2.4, y1 = Q.y + Q.h - (small ? 38 : 66), y0 = Q.y + (small ? 28 : 52), X = v => Q.x + l + (Q.w - l - (small ? 12 : 26)) * (v - a) / (b - a), Y = e => y1 - (y1 - y0) * e / top;
    card(g, Q.x, Q.y, Q.w, Q.h); say(g, m, small ? 'E ÷ E₁' : '에너지 (E₁의 몇 배)', Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 26), {al: 'left', c: EC, halo: 0, px: 16}); for (let e = 0; e <= top; e++) { pen.line(g, [[X(a), Y(e)], [X(b), Y(e)]], e ? '#e9ebf2' : '#9aa6b5', e ? 1.2 : 1.8); say(g, m, `${e}`, X(a) - (small ? 12 : 22), Y(e), {halo: 0, px}); }
    for (let v = a; v <= b + .01; v += o.dx || 1) { pen.line(g, [[X(v), y1], [X(v), y1 + 5]], '#9aa6b5', 1.6); say(g, m, trim(v, 1), X(v), y1 + (small ? 12 : 19), {halo: 0, px}); } say(g, m, '선속 Φ (h/e)', X((a + b) / 2), y1 + (small ? 28 : 45), {halo: 0, c: MAGT, px});
    const line = (n, c, w, p = a, q = b) => { const s = sqrt(top), u = max(p, n - s), v = min(q, n + s); if (v > u) pen.line(g, Array.from({length: 61}, (_, i) => mix(u, v, i / 60)).map(f => [X(f), Y(En(n, f))]), c, w); }; return {X, Y, y1, y0, line};
  };
  /* 2-5. 꼭 한 칸 */
  const whole = (g, m) => { const {small} = m, [L, Q] = split(m, .5), F = still ? 1 : key(m.t, [[0, 0], [1, 0], [4.4, 1], [7.6, 1], [8.8, 0]]); bowl(g, m, L, F, {was: 1, on: [1]}); const D = curves(g, m, Q, 0, 1, {dx: .5, top: 4.2}); for (const n of [-1, 0, 1, 2, 3]) { D.line(n, col(n) + '30', small ? 2 : 3); D.line(n, col(n), small ? 2.6 : 4.4, 0, F); const e = En(n, F); if (e <= 4.2) pen.dot(g, D.X(F), D.Y(e), small ? 4 : 7.5, col(n)); } if (F > .97) pill(g, m, small ? '똑같아요' : '처음과 똑같아요', D.X(.5), D.Y(1.3), EC); };
  /* 2-6. 가장 낮은 칸 */
  const lowest = (g, m) => {
    const {small} = m, R = room(m), F = still ? 1.5 : key(m.t, [[0, 0], [.6, 0], [6.4, 2], [7.6, 2], [9, 0]]), D = curves(g, m, R, 0, 2, {dx: .5, top: 1.3}); for (const n of [-1, 0, 1, 2, 3]) D.line(n, col(n) + '45', small ? 2 : 3.2); pen.line(g, [[D.X(0), D.Y(.25)], [D.X(2), D.Y(.25)]], 'rgba(160,58,148,.45)', small ? 1.4 : 2, [5, 5]);
    for (let n = 0; n < 3; n++) D.line(n, col(n), small ? 3.6 : 6.4, max(0, n - .5), min(F, n + .5)); for (let n = 0; n < 3; n++) { const v = [.13, 1, 1.87][n]; say(g, m, `n = ${n}`, D.X(v), D.Y(.47), {c: col(n), px: 16}); } pill(g, m, '¼E₁', D.X(.5), D.Y(.25) - (small ? 25 : 46), EC); ghost(g, D.X(F), D.Y(M.low(F)), small ? 6.5 : 11);
  };
  const freeF = (g, m) => {
    const {small, s, mem} = m, [L, Q] = split(m, .46), n = round(s.n), P = fitT({...L, h: L.h - (small ? 18 : 30)}); mem.F = s.F; track(g, m, P, s.F, [n]); say(g, m, '화살표는 평균 빠르기', L.x + L.w / 2, L.y + L.h - (small ? 7 : 12));
    const D = curves(g, m, Q, -2, 2, {top: 4.2}); for (let q = -2; q <= 2; q++) D.line(q, q === n ? col(q) : '#cdd3de', q === n ? (small ? 3 : 5) : small ? 1.8 : 2.6); const e = En(n, s.F), x = D.X(s.F); pen.line(g, [[x, D.y1], [x, D.y0]], 'rgba(179,79,5,.35)', 1.6, [4, 4]); if (e <= 4.2) { ghost(g, x, D.Y(e), small ? 6 : 10); } pill(g, m, `${e > 4.2 ? '↑ ' : ''}${trim(e, 2)}E₁`, clamp(x, Q.x + (small ? 50 : 90), Q.x + Q.w - (small ? 34 : 60)), e > 2.4 ? D.Y(min(e, 4.2)) + (small ? 26 : 46) : D.Y(e) - (small ? 22 : 40), EC);
  };
  const stop = (g, m) => {
    const {small, s, ui, mem} = m, R = room(m), go = !ui.wait, t = still ? 3 : m.t, F = go ? s.F * ease(t / 1.4) : 0, P = fitT({...R, h: R.h - (small ? 20 : 34)}), n = -1; mem.F = F; track(g, m, P, F, [n]); const q = P(0, .5, 0); pill(g, m, 'n = −1', P(PI, 0, 1.1)[0] + (small ? 6 : 0), R.y + (small ? 16 : 30), col(n), {px: 18}); pill(g, m, go ? '선속 켬' : '선속 끔', q[0] + (small ? 30 : 60), R.y + (small ? 16 : 30), MAGT, {al: 'left'}); pill(g, m, go ? `빠르기 ${num(abs(n - F), 2)}` : '빠르기 1', R.x + R.w / 2, R.y + R.h - (small ? 12 : 20), EC);
  };
  /* 문제: 고른 자기장을 건 50 nm 고리 */
  const howB = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? 3 : m.t, u = done ? 1 : still ? 1 : key(t, [[0, .15], [2.4, 1], [4.6, 1], [6.6, .15]]), P = fit({...R, h: R.h - (small ? 26 : 44)}, .55, 38); wireHalf(g, m, P, 0); const A = [[0, 0], ...[0, 1, 2, 3, 4, 5].map(i => [i * PI / 3 + .3, .62])].sort((a, b) => b[1] * sin(b[0]) - a[1] * sin(a[0])); pen.area(g, arcP(P, 0, TAU), `rgba(238,128,40,${.06 + .16 * u})`);
    for (const [f, r] of A) { const a = P(f, .5 * u, r), b = P(f, -.5 * u, r); pen.arrow(g, a[0], a[1], b[0], b[1], C.orange, small ? 3.2 : 5.6); } wireHalf(g, m, P, 1); const c = P(0, 0, 1); pill(g, m, '반지름 50 nm', R.x + R.w / 2, R.y + R.h - (small ? 12 : 22), C.soft); pill(g, m, done ? 'B = 0.53 T' : 'B = ?', c[0] + (small ? 8 : 20), c[1] - (small ? 50 : 96), MAGT, {px: 18, al: 'left'});
  };
  const half = (g, m, done) => {
    const {small, mem} = m, t = still ? 3 : m.t; if (!done) { const R = room(m), P = fitT({...R, h: R.h - (small ? 20 : 34)}), F = still ? .5 : key(t, [[0, 0], [1, 0], [2.6, .5], [6, .5], [7.4, 0]]); wireHalf(g, m, P, 0); tube(g, m, P, F * 2); wireHalf(g, m, P, 1); pill(g, m, F > .48 ? 'Φ = ½ h/e' : `Φ = ${num(F, 2)} h/e`, R.x + R.w / 2, R.y + R.h - (small ? 12 : 20), MAGT, {px: 18}); const e = P(PI, 0, 1.05); pen.text(g, 'E = ?', e[0] - (small ? 26 : 50), e[1], small ? 18 : 28, {c: EC, w: 700, halo: 0}); mem.F = F; return; }
    const R = room(m), F = still ? .5 : .5 * ease(t / 1.6), W = {...R, x: R.x + R.w * .06, w: R.w * .88}, B = bowl(g, m, W, F, {was: 1, on: [0, 1]}); if (F > .48) pill(g, m, '둘 다 ¼E₁', B.X(0), B.Y(.25) - (small ? 40 : 64), EC);
  };

  const flux = {
    k: '꿴 선속', nick: '선속을 꿴 고리',
    s: {F: 0, n: 1}, b: {F: 0, n: 1}, act: 'F', cols: '1fr 1.15fr 1.1fr',
    n: {
      F: {i: 1, at: [0, 0], n: '꿴 선속 Φ', u: 'h/e', d: 2, min: -2, max: 2, step: .05, c: MAGT},
      n: {i: 1, at: [0, 1], n: '도는 수 n', u: '', min: -2, max: 2, step: 1, c: '#5a6679'},
      B: {at: [1, 0], n: '고리 안 평균 B', u: 'T', d: 2, c: '#9a5b12', f: s => M.field(s.F, RB), lo: () => -1.2, hi: () => 1.2, e: s => `${tint(MAGT, num(s.F, 2) + ' h/e')} ÷ π(50 nm)²`},
      k: {at: [1, 1], n: '남은 도는 수', u: '', d: 2, c: KC, f: s => s.n - s.F, lo: () => -4.2, hi: () => 4.2, e: s => `${num(s.n)} − ${s.F < 0 ? '(' : ''}${tint(MAGT, num(s.F, 2))}${s.F < 0 ? ')' : ''}`},
      E: {at: [2, .5], n: '에너지', u: 'μeV', d: 1, c: EC, f: s => mu(s.n, s.F), lo: () => 0, hi: () => 250, e: s => `15.2 μeV × ${tint(KC, `(${num(s.n - s.F, 2)})`)}²`},
    },
    l: [['F', 'B'], ['F', 'k', '선속만큼 빠져요'], ['n', 'k'], ['k', 'E', '제곱에 비례']],
    enter(m) { m.mem.own = 0; m.mem.F = m.s.F; for (const n of [-2, -1, 0, 1, 2]) m.mem[RIDE(n)] = .3 * n; },
    tick(m, e) { if (!still) for (const n of [-2, -1, 0, 1, 2]) m.mem[RIDE(n)] = (m.mem[RIDE(n)] || 0) + e * .9 * (n - (m.mem.F || 0)); },
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '고리 가운데에 선속을 꿰면<br>전자의 에너지는요?', p: '아주 긴 코일을 고리 가운데에 세웠어요. 자기장은 코일 안에만 있어서 고리에 닿는 자기장은 0이에요.',
        s: {F: 0, n: 1}, show: [], fix: 1, ui: {ask: 1}, ask: ['그대로다', '달라진다', '고리를 벗어난다'],
        a: {h: '닿지 않아도<br>에너지가 달라져요', show: [], ui: {ask: 2}, p: ['고리에 닿는 자기장은 0이지만, 시계 반대 방향으로 돌던 전자의 에너지가 내려가요.', '맞아요. 시계 반대 방향으로 돌던 전자의 에너지가 내려가요. 왜 그럴까요?', '전자는 고리 위에 그대로 있어요. 달라지는 것은 도는 빠르기와 에너지예요.']},
        go: '왜 달라질까요?',
      },
      {
        k: '빠르기', h: '한쪽은 느려지고<br>반대쪽은 빨라져요', p: '아래로 향하는 선속이 커지는 동안 고리를 따라 전기장이 생겨 전자를 시계 방향으로 밀어요. 그래서 n = 1은 느려지고 n = −1은 빨라져요. 아래로 향하는 선속을 +로 정했어요.',
        s: {F: .3, n: 1}, b: {F: 0, n: 1}, show: ['F', 'n', 'k'], lit: ['F', 'k'], fix: 1, ui: {slow: 1},
      },
      {
        k: '밀리기', h: '에너지의 점들이<br>모두 옆으로 밀려요', p: '파장이 드는 수 n은 여전히 정수예요. 그런데 빠르기를 정하는 것은 n에서 선속을 뺀 <b>n − Φ/(h/e)</b>예요. 그래서 점들이 곡선을 따라 0.3칸씩 밀려요.',
        s: {F: .3, n: 1}, b: {F: 0, n: 1}, show: ['F', 'n', 'k', 'E'], lit: ['k', 'E'], fix: 1, ui: {slide: 1},
      },
      {
        k: '갈라짐', h: '에너지가 같던 짝이<br>둘로 갈라져요', p: '선속이 없을 때 n = 1과 n = −1은 에너지가 같았어요. 선속 0.3 h/e를 꿰면 0.49E₁과 1.69E₁이 돼요. E₁은 선속이 없을 때 n = 1의 에너지예요.',
        s: {F: .3, n: -1}, b: {F: 0, n: -1}, show: ['F', 'n', 'k', 'E'], lit: ['F', 'E'], fix: 1, ui: {parted: 1},
      },
      {
        k: '한 칸', h: '선속이 h/e가 되면<br>처음과 똑같아져요', p: '점들이 꼭 한 칸씩 밀려서 n = 1이 0의 자리에, n = 2가 1의 자리에 와요. 에너지만 재면 선속이 0일 때와 구별할 수 없어요. 벡터 퍼텐셜 실험의 줄무늬가 h/e마다 되풀이된 것과 같은 까닭이에요.',
        s: {F: 1, n: 1}, b: {F: 0, n: 1}, show: ['F', 'n', 'k', 'E'], lit: ['F', 'E'], fix: 1, ui: {whole: 1},
      },
      {
        k: '바닥', h: '가장 낮은 에너지는<br>¼E₁을 넘지 않아요', p: '전자가 늘 가장 낮은 칸에 있다면 반 칸을 지날 때마다 n이 하나 큰 칸으로 갈아타요. 그래서 바닥 에너지는 0과 ¼E₁ 사이를 오르내려요.',
        s: {F: 1.5, n: 1}, b: {F: 0, n: 1}, show: ['F', 'n', 'k', 'E'], lit: ['F', 'E'], fix: 1, ui: {lowest: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const k = s.n - s.F; return abs(k) < .01 ? '딱 비겨서<br>전자가 멈췄어요' : `${k > 0 ? '시계 반대' : '시계'} 방향으로 돌고<br>에너지는 ${num(mu(s.n, s.F), 1)} μeV예요`; }, p: '선속과 n을 바꿔 보세요. 고리의 반지름은 50 nm예요. <b>E = (n − Φ/(h/e))² ħ² ÷ 2mr²</b>',
        s: {F: .3, n: 1}, b: {F: 0, n: 1}, act: 'F', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'n = −1인 전자를<br>멈춰 세워 보세요', p: '위에서 보아 시계 방향으로 돌고 있어요. 아래로 향하는 선속이 +예요.',
            s: {F: 0, n: -1}, b: {F: 0, n: -1}, act: 'F', show: ['F', 'n'], lit: ['F'], fix: ['n'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '선속 켜기', throw: () => 2.2,
            ok: ({s}) => abs(s.F + 1) < .02, yes: '맞았어요. −1 h/e예요', yp: '−1 − (−1) = 0이라 빠르기도 에너지도 0이에요. 위로 향하는 선속이 커질 때 생긴 전기장이 전자를 시계 반대 방향으로 밀었어요.',
            no: ({s}) => (s.F >= 0 ? '느려지지 않았어요. 선속의 방향을 살펴보세요.' : s.F > -1 ? '느려졌지만 아직 시계 방향으로 돌아요.' : '너무 밀어서 반대쪽으로 돌아요.'),
          },
          {
            h: '선속 h/e를 꿰려면<br>자기장은 몇 T일까요?', p: '이번에는 반지름 50 nm인 고리 전체에 고른 자기장을 걸어요. h/e = 4.14 × 10⁻¹⁵ Wb예요.',
            s: {F: 1, n: 1}, b: {F: 0, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {howB: 1}, after: {howB: 2}, then: m => { m.t = 0; }, ask: ['0.13 T', '0.53 T', '1.7 T'], ok: 1,
            yes: '맞았어요. 0.53 T예요', yp: '고리의 넓이는 π × (50 nm)² = 7.85 × 10⁻¹⁵ m²이에요. 4.14 ÷ 7.85 = 0.53이에요.',
            why: ['반지름 자리에 지름 100 nm를 넣었어요.', '', '넓이에서 π를 빠뜨렸어요.'],
          },
          {
            h: '선속이 ½ h/e일 때<br>바닥 에너지는요?', p: 'E₁은 선속이 없을 때 n = 1의 에너지예요. 전자는 한 개예요.',
            s: {F: .5, n: 0}, b: {F: 0, n: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {half: 1}, after: {half: 2}, then: m => { m.t = 0; }, ask: ['0이다', '¼E₁이다', '½E₁이다'], ok: 1,
            yes: '맞았어요. ¼E₁이에요', yp: '남은 도는 수가 n = 0은 −½, n = 1은 ½이에요. 제곱하면 둘 다 ¼이라 바닥 상태가 둘이 돼요.',
            why: ['n = 0이어도 선속이 있으면 남은 도는 수가 0이 아니에요.', '', '남은 도는 수는 ½이 맞아요. 에너지는 그 제곱에 비례해요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      back(g, w, h);
      if (ui.ask) askF(g, m, ui.ask > 1);
      else if (ui.slow) slow(g, m);
      else if (ui.slide) slide(g, m);
      else if (ui.parted) parted(g, m);
      else if (ui.whole) whole(g, m);
      else if (ui.lowest) lowest(g, m);
      else if (ui.tune) stop(g, m);
      else if (ui.howB) howB(g, m, ui.howB > 1);
      else if (ui.half) half(g, m, ui.half > 1);
      else freeF(g, m);
      veil(g, m, BG);
    },
  };

  Flow.add('X53-01', {parts: [circle, flux]});
})();
