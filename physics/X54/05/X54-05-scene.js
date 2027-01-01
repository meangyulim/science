/* X54-05 제이만 효과: 자기장 속에서 빛의 선 하나가 셋으로 갈라지고, 흑점에서 갈라진 폭으로 태양의 자기장을 잰다.
   계산은 X54-05-model.js. 에너지 칸의 간격과 선이 벌어진 폭은 크게 늘여 그리고 단계마다 밝힌다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still, light} = Flow, M = window.X54_05;
  const {min, max, abs, round, floor, PI, sin, cos, exp, log} = Math;
  const FB = C.plum, LV = C.orange, LVT = C.orangeT, LN = C.green, WD = C.red, DARK = '#171b26', NP = '#c9483b', SPO = '#4a74b8';
  const key = (t, K) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = u * u * (3 - 2 * u); return mix(K[i - 1][1], K[i][1], e); }
    return K[K.length - 1][1];
  };
  const clock = (m, L, st) => (still ? st : m.t % L), since = m => m.t - (m.mem.t0 || 0);
  const room = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#f4f3f9', '#fdfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 26), y0 = A.y0 + (small ? 4 : 16), y1 = h - (small ? 6 : 16); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const sub = (g, m, B, t) => pen.text(g, t, B.x0 + B.W / 2, B.y1 - (m.small ? 5 : 8), m.small ? 13 : 15, {halo: 0, c: C.soft});
  const steel = (g, y0, y1) => { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, '#8592a3'); s.addColorStop(.35, '#dfe5ec'); s.addColorStop(1, '#77859a'); return s; };
  const ATOM = s => M.LINES[clamp(round(s.tr), 0, 1)];
  const WIN = 66;                                              // 1부 분광 화면의 반폭(pm)
  /* 어두운 분광 화면. list = [[pm, 밝기]], o.q 이면 물음표로 가린다. 돌려주는 것은 pm → x */
  const spec = (g, m, x, y, w, h, L, list, o = {}) => {
    const {small} = m, win = o.win || WIN, X = d => x + w / 2 + d / win * w / 2, c = light.rgb(M.energy(L)).map(v => round(mix(v, 255, .22)));
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, small ? 5 : 8); g.fillStyle = DARK; g.fill(); g.clip();
    if (!o.q) for (const [d, a] of list) { if (a < .02) continue; const q = X(d), b = small ? 7 : 13, s = g.createLinearGradient(q - b, 0, q + b, 0); s.addColorStop(0, light.css(c, 0)); s.addColorStop(.5, light.css(c, .55 * min(1, a))); s.addColorStop(1, light.css(c, 0)); g.fillStyle = s; g.fillRect(q - b, y, b * 2, h); g.fillStyle = light.css(c, min(1, .25 + a * .75)); const u = small ? 1.3 : 2; g.fillRect(q - u, y, u * 2, h); }
    g.restore();
    if (o.q) pen.text(g, '?', x + w / 2, y + h / 2, min(h * .8, small ? 30 : 52), {halo: 0, w: 600, c: 'rgba(210,218,236,.85)'});
    return X;
  };
  const ends = (g, m, x, y, w) => { const px = m.small ? 13 : 14; pen.text(g, m.small ? '← 짧은 파장' : '← 파장이 짧다', x + 2, y, px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, m.small ? '긴 파장 →' : '파장이 길다 →', x + w - 2, y, px, {al: 'right', halo: 0, c: C.soft}); };
  /* 자기장과 분광 화면을 잇는 실험대: 위아래로 놓은 전자석, 그 사이의 등, 분광기, 화면 */
  const lab = (g, m, o) => {
    const {small} = m, B = area(m), {L, f} = o, cy = B.y0 + B.H * (small ? .5 : .47), pw = small ? 62 : clamp(B.W * .17, 96, 150), px = small ? 13 : 16, cx = B.x0 + pw / 2 + (small ? 6 : 16), gap = B.H * (small ? .22 : .2), ph = B.H * (small ? .2 : .19), xs = B.x0 + B.W * (small ? .45 : .5), sw = B.x1 - xs, sh = B.H * (small ? .56 : .5), E = M.energy(L);
    /* 전자석 */
    for (const d of [-1, 1]) { const y0 = d < 0 ? cy - gap - ph : cy + gap; pen.box(g, cx - pw / 2, y0, pw, ph, small ? 4 : 7, steel(g, y0, y0 + ph)); for (let i = 0; i < 5; i++) { const y = y0 + ph * (.16 + i * .17); pen.line(g, [[cx - pw / 2 - 3, y], [cx + pw / 2 + 3, y]], '#c98a4b', small ? 3 : 6); } }
    if (f > .02) for (const u of [-.4, .4]) { const x = cx + u * pw, l = gap * .8 * f; g.save(); g.globalAlpha = clamp(f * 2, 0, 1); pen.arrow(g, x, cy + l, x, cy - l, FB, small ? 3 : 5); g.restore(); }
    /* 등과 빛 */
    const r = small ? 9 : 17, c = light.rgb(E), s = g.createRadialGradient(cx, cy, 1, cx, cy, r * 2.1); s.addColorStop(0, '#fff'); s.addColorStop(.35, light.css(c, .8)); s.addColorStop(1, light.css(c, 0)); pen.dot(g, cx, cy, r * 2.1, s); pen.dot(g, cx, cy, r * .55, '#fffdf4');
    const bx = mix(cx + pw / 2, xs, .46), bw = small ? 34 : 66, bh = small ? 34 : 62; pen.line(g, [[cx + r, cy], [bx - bw / 2, cy]], light.css(c, .4), small ? 3 : 5); pen.area(g, [[bx + bw / 2, cy - 2], [xs, cy - sh * .42], [xs, cy + sh * .42], [bx + bw / 2, cy + 2]], light.css(c, .2));
    if (!still) for (let i = 0; i < 2; i++) { const u = (m.t * .4 + i / 2) % 1; light.packet(g, mix(cx + r + (small ? 16 : 28), bx - bw * .5 - (small ? 8 : 20), u), cy, 0, E, m.t, small); }
    pen.box(g, bx - bw / 2, cy - bh / 2, bw, bh, 6, '#55627a'); pen.line(g, [[bx - bw / 2 + 2, cy - bh * .2], [bx - bw / 2 + 2, cy + bh * .2]], '#dfe5ec', small ? 2 : 3); for (let i = 0; i < 5; i++) pen.line(g, [[bx - bw * .1 + i * bw * .1, cy - bh * .3], [bx - bw * .1 + i * bw * .1, cy + bh * .3]], '#a9b6ca', 1.2);
    pen.text(g, '분광기', bx, cy + bh / 2 + (small ? 11 : 16), px, {w: 600}); pen.text(g, small ? '전자석' : '전자석과 등', cx, cy + gap + ph + (small ? 11 : 18), px, {w: 600});
    const X = spec(g, m, xs, cy - sh / 2, sw, sh, L, o.list, {q: o.q}); pen.text(g, small ? '크게 늘인 화면' : '크게 늘여 본 선 하나', xs + sw / 2, cy - sh / 2 - (small ? 11 : 18), px, {w: 600}); ends(g, m, xs, cy + sh / 2 + (small ? 11 : 16), sw); return {X, B, xs, sw, sh, cy};
  };
  const trio = (L, B, a = 1, b = 1) => { const d = M.delta(L, B); return [[-d, a], [0, b], [d, a]]; };
  /* 도는 전자 = 작은 자석. al 은 각운동량이 위에서 기운 각 */
  const orbit = (g, x, y, r, al, f, small) => {
    const P = q => { const a = r * cos(q), b = -r * .34 * sin(q); return [x + a * cos(al) - b * sin(al), y + a * sin(al) + b * cos(al)]; }, arc = (a, b) => Array.from({length: 25}, (_, i) => P(mix(a, b, i / 24)));
    pen.line(g, arc(0, PI), 'rgba(70,90,130,.4)', small ? 1.6 : 2.6); const ux = sin(al), uy = -cos(al), K = r * .42, bw = r * .3;
    pen.line(g, [[x + ux * K, y + uy * K], [x, y]], SPO, bw); pen.line(g, [[x, y], [x - ux * K, y - uy * K]], NP, bw); pen.arrow(g, x + ux * K * 1.45, y + uy * K * 1.45, x + ux * r * 1.35, y + uy * r * 1.35, C.ink, small ? 2.2 : 3.6);
    pen.line(g, arc(PI, 2 * PI), '#46587f', small ? 2 : 3.2); const e = P(f); pen.ball(g, e[0], e[1], small ? 4.5 : 8, C.blue);
  };
  const magnets = (g, m) => {
    const {small} = m, B = area(m), t = clock(m, 8, 5), f = key(t, [[0, 0], [.8, 0], [3.2, 1], [7.2, 1], [8, 0]]), px = small ? 13 : 16, cw = B.W / 3, r = small ? 25 : min(62, B.H * .14), y = B.y0 + B.H * (small ? .3 : .3), yb = B.y0 + B.H * (small ? .74 : .74), K = B.H * (small ? .1 : .1);
    for (let i = 0; i < 6; i++) { const x = B.x0 + cw * (i / 2 + .07 + (i % 2 ? .36 : 0)), l = B.H * .24 * f; if (l > 4) pen.arrow(g, x, y + l, x, y - l, 'rgba(160,58,148,.34)', small ? 2.4 : 4); }
    pen.line(g, [[B.x0 + 4, yb], [B.x1 - 4, yb]], 'rgba(110,122,146,.55)', 1.6, [5, 5]);
    [1, 0, -1].forEach((q, i) => {
      const x = B.x0 + cw * (i + .5), al = [PI / 4, PI / 2, 3 * PI / 4][i], ly = yb - q * K * f; orbit(g, x, y, r, al, m.t * 2.4 + i, small);
      pen.line(g, [[x - cw * .32, ly], [x + cw * .32, ly]], LV, small ? 4 : 7);
      pen.text(g, `m = ${q > 0 ? '+1' : q < 0 ? '−1' : '0'}`, x, B.y0 + B.H * (small ? .56 : .545), px, {w: 600}); if (f > .6 || q === 0) pen.text(g, q > 0 ? '높아져요' : q < 0 ? '낮아져요' : '그대로', x, yb + (q < 0 ? -1 : 1) * (small ? 13 : 22) + (q > 0 ? 0 : 0), px, {w: 600, c: q ? LVT : C.soft});
    });
    sub(g, m, B, small ? '검은 화살은 각운동량, 주황 줄은 에너지' : '검은 화살은 각운동량, 가운데는 작은 자석, 주황 줄은 에너지예요');
  };
  /* 에너지 칸과 내려오는 길. o = {l, B, k(0 위 칸 차례, 1 같은 길이끼리), gu, L, q(가림), run} */
  const ladder = (g, m, o) => {
    const {small} = m, B = area(m), {l, L, k = 1, gu = 1} = o, px = small ? 13 : 15, sh = small ? 38 : clamp(B.H * .17, 54, 84), ys = B.y1 - sh - (small ? 34 : 50), top = B.y0 + (small ? 9 : 14), lw = small ? 46 : 74, x0 = B.x0 + lw, x1 = B.x1 - (small ? 4 : 16), H = ys - top - (small ? 12 : 22), Z = min(small ? 15 : 30, H * .62 / (2 * l * gu + 2 * (l - 1) + .01) / (l === 1 ? 1.6 : 1)), sp = Z * o.B / 3, yU = top + l * gu * Z + (l === 1 ? H * .06 : 0), yL = top + H - (l - 1) * Z - 4;
    const P = M.paths(l), n = P.length, W = x1 - x0, hU = q => yU - q * sp * gu, hD = q => yL - q * sp, pos = new Map(); const seq = [1, 0, -1].flatMap(q => P.filter(p => p.q === q)), gn = n / 3;
    P.forEach((p, i) => { const a = (i + .5) / n, j = seq.indexOf(p), b = ((1 - p.q) + .5) / 3 + (j % gn - (gn - 1) / 2) * min(.22 / gn, .075); pos.set(p, x0 + W * mix(a, b, k)); });
    for (let q = l; q >= -l; q--) pen.line(g, [[x0, hU(q)], [x1, hU(q)]], LV, small ? 2 : 3.4); for (let q = l - 1; q >= 1 - l; q--) pen.line(g, [[x0, hD(q)], [x1, hD(q)]], '#7c6bc0', small ? 2 : 3.4);
    const lab1 = (h, n, s) => { for (let q = n; q >= -n; q--) if (s > px * 1.02 || abs(q) === n && (s * n * 2 > px * 1.05 || q === n && s * n * 2 <= px * 1.05 && !(q = 0))) { const t = s * n * 2 <= px * 1.05 ? (n ? `m ${n * 2 + 1}칸` : 'm = 0') : `${small ? '' : 'm = '}${q > 0 ? '+' + q : q < 0 ? '−' + -q : 0}`; pen.text(g, t, x0 - 7, h(q), px, {al: 'right', halo: 0, w: 600, c: C.soft}); if (s * n * 2 <= px * 1.05) break; } };
    lab1(hU, l, sp * gu); lab1(hD, l - 1, sp);
    const win = o.win || WIN, unit = M.delta(L, 1), at = p => -(gu * p.m - p.k) * o.B * unit, on = new Map(), T = o.run, c = light.rgb(M.energy(L)), ink = light.dark(M.energy(L));
    const cx = (x0 + x1) / 2, sx = d => x0 + W / 2 + d / win * W / 2;
    P.forEach((p, i) => { const x = pos.get(p), a = hU(p.m), b = hD(p.k), hot = o.hi == null || o.hi === p.q; g.save(); g.globalAlpha = hot ? 1 : .25; pen.arrow(g, x, a + 1, x, b - 1, ink, small ? 1.8 : 3.2); g.restore(); });
    /* 내려온 전자와 나온 광자: T 초마다 한 길 */
    const all = o.all || still; P.forEach(p => on.set(p, all ? 1 : 0));
    if (T && !still) { const u = o.t / T, j = floor(u), f = u - j; seq.forEach((p, i) => { if (!all) on.set(p, i < j || (i === j && f > .92) ? 1 : 0); }); const p = seq[o.loop ? j % n : j]; if (p) { const x = pos.get(p), a = hU(p.m), b = hD(p.k); pen.ball(g, x, mix(a, b, clamp(f / .35, 0, 1) ** 1.6), small ? 5 : 9, C.blue); if (f > .35 && f < .95) { const v = (f - .35) / .6, y = mix(b + (small ? 8 : 16), ys - 4, v); light.packet(g, mix(x, sx(at(p)), v), y, PI / 2, M.energy(L), m.t, small); } } }
    const list = []; P.forEach(p => { const d = at(p), e = list.find(q => abs(q[0] - d) < .05); const v = on.get(p); if (e) e[1] = min(1, e[1] + v * 3 / n * 1); else list.push([d, v * (gu > 1.001 ? .85 : min(1, .34 + 3 / n * .66))]); });
    const X = spec(g, m, x0, ys, W, sh, L, list, {q: o.q, win}); ends(g, m, x0, ys + sh + (small ? 11 : 16), W); pen.text(g, small ? '빛' : '나온 빛', x0 - 7, ys + sh / 2, px, {al: 'right', halo: 0, w: 600, c: C.soft});
    return {B, X, ys, sh, x0, x1, W, yU, yL, hU, hD, ys, top, px};
  };
  const note = (g, m, B) => sub(g, m, B, m.small ? '칸의 간격은 크게 늘여 그렸어요' : '갈라진 칸의 간격은 크게 늘이고, 위아래 칸 사이는 줄여 그렸어요');
  const gapMark = (g, m, R, d, t) => { const y = R.ys + R.sh * .5; if (R.X(d) - R.X(0) > 8) pen.span(g, R.X(0), y, R.X(d), y, '#ffffff', m.small ? 1.6 : 2.4, m.small ? 3 : 5); pen.chip(g, t, max(R.X(d), R.X(0)) + (m.small ? 6 : 14), y, m.small ? 13 : 15, {al: 'left', c: WD, W: m.w}); };
  /* 보는 쪽을 바꾸기: 세 움직임을 보는 쪽에서 본 모습이 곧 빛의 편광이다 */
  const view = (g, m, o) => {
    const {small} = m, B = area(m), L = 643.847, a = o.a, px = small ? 13 : 16, iw = small ? 96 : clamp(B.W * .25, 150, 220), x0 = B.x0 + iw + (small ? 8 : 24), W = B.x1 - x0, sh = small ? 40 : clamp(B.H * .17, 54, 84), ys = B.y1 - sh - (small ? 20 : 32), r = min(W * .125, (ys - B.y0) * .24, small ? 30 : 74), cy = B.y0 + (ys - B.y0) * .47, S = M.seen(a), d = 44, X = spec(g, m, x0, ys, W, sh, L, [[-d, S.out], [0, S.mid], [d, S.out]]), f = still ? .9 : m.t * 2.6;
    [1, 0, -1].forEach((q, i) => {
      const x = X(-q * d), A = q ? 1 : S.mid; 
      const bl = r * 1.5 * sin(a); if (bl > 8) pen.arrow(g, x - bl, cy, x + bl, cy, 'rgba(160,58,148,.45)', small ? 2.4 : 4); if (bl < r * .8) { g.save(); g.globalAlpha = clamp(1 - bl / (r * .8), 0, 1); pen.dot(g, x, cy, small ? 5 : 9, '#fff'); g.beginPath(); g.arc(x, cy, small ? 5 : 9, 0, 7); g.strokeStyle = FB; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); pen.dot(g, x, cy, small ? 2 : 3.4, FB); g.restore(); }
      const P = u => { const [p, v] = M.motion(q, u, a); return [x + p * r, cy - v * r]; }, tr = Array.from({length: 61}, (_, j) => P(j / 60 * 2 * PI));
      pen.line(g, tr, light.css(light.rgb(M.energy(L)), .75), small ? 2.4 : 4);
      if (q && cos(a) > .5) { const u = .35, e = P(u * q * q), e2 = P(u + .25); for (const z of [PI * .5, PI * 1.5]) { const s = P(z), v = P(z + .28); pen.arrow(g, s[0], s[1], v[0], v[1], light.dark(M.energy(L)), small ? 2.6 : 4.4); } }
      const e = P(f * (1 + .06 * q)); pen.ball(g, e[0], e[1], small ? 5 : 9, C.blue);
      const y2 = cy + r + (small ? 15 : 28); pen.text(g, q ? (cos(a) > .9 ? (q > 0 ? (small ? '반시계' : '시계 반대로 돈다') : (small ? '시계 방향' : '시계 방향으로 돈다')) : sin(a) > .95 ? (small ? '세로' : '세로로 흔들린다') : '') : S.mid > .9 ? (small ? '가로' : '가로로 흔들린다') : S.mid < .1 ? (small ? '안 보임' : '이쪽으로 안 온다') : '', x, y2, px, {w: 600});
    });
    /* 위에서 내려다본 배치와 눈의 자리 */
    const ix = B.x0 + iw / 2, iy = B.y0 + (ys - B.y0) * .5, R = min(iw * .37, (ys - B.y0) * .38), bw = R * .36; pen.box(g, B.x0, iy - R * 1.28, iw, R * 2.56, 10, 'rgba(255,255,255,.82)');
    for (const u of [-1, 1]) { const q = ix + u * R * .5; pen.box(g, q - bw / 2, iy - R * .26, bw, R * .52, 3, steel(g, iy - R * .26, iy + R * .26)); } pen.box(g, ix + R * .5 - bw / 2 - 1, iy - R * .055, bw + 2, R * .11, 1, '#fff'); pen.arrow(g, ix - R * .25, iy, ix + R * .25, iy, FB, small ? 2 : 3.4); pen.dot(g, ix, iy, small ? 3 : 5, light.css(light.rgb(M.energy(L))));
    const ex = ix + cos(a) * R * 1.02, ey = iy + sin(a) * R * 1.02, z = small ? 7 : 12, an = Math.atan2(iy - ey, ix - ex); pen.line(g, [[mix(ix, ex, .2), mix(iy, ey, .2)], [mix(ix, ex, .8), mix(iy, ey, .8)]], light.css(light.rgb(M.energy(L)), .7), small ? 2 : 3, [4, 4]);
    g.save(); g.translate(ex, ey); g.rotate(an); g.beginPath(); g.moveTo(-z, 0); g.quadraticCurveTo(0, -z * .95, z, 0); g.quadraticCurveTo(0, z * .95, -z, 0); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); pen.dot(g, z * .2, 0, z * .34, C.ink); g.restore();
    pen.text(g, small ? '위에서 본 배치' : '위에서 내려다본 배치', ix, iy - R * 1.28 - (small ? 9 : 14), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, sin(a) > .95 ? '옆에서' : cos(a) > .95 ? '자기장을 따라' : '', ix, iy - R * .78, small ? 13 : 15, {halo: 0, w: 600, c: FB});
    ends(g, m, x0, ys + sh + (small ? 11 : 16), W);
  };
  /* 무지개에서 선 하나로 다가가기 */
  const zoom = (g, m) => {
    const {small} = m, B = area(m), L = 643.847, t = clock(m, 9, 7), u = key(t, [[0, 0], [1, 0], [5.2, 1], [8.4, 1], [9, 0]]), px = small ? 13 : 16, win = exp(mix(log(300), log(.08), u)), lo = mix(400, L - win / 2, min(1, u * 2.2)), c = light.rgb(M.energy(L)), th = B.H * (small ? .16 : .15), y0 = B.y0 + (small ? 24 : 36), y2 = y0 + th + B.H * (small ? .22 : .2), bh = B.H * (small ? .3 : .34), X0 = q => B.x0 + (q - 400) / 300 * B.W;
    const grad = (a, b) => { const s = g.createLinearGradient(B.x0, 0, B.x1, 0); for (let i = 0; i <= 20; i++) s.addColorStop(i / 20, light.css(light.rgb(M.HC / mix(a, b, i / 20)).map(v => round(v * .5)), 1)); return s; };
    pen.text(g, small ? '무지개 전체 400~700 nm' : '보이는 빛 전체, 400 nm에서 700 nm까지', B.x0 + 2, y0 - (small ? 11 : 16), px, {al: 'left', halo: 0, w: 600}); g.save(); g.beginPath(); g.roundRect(B.x0, y0, B.W, th, 5); g.clip(); g.fillStyle = grad(400, 700); g.fillRect(B.x0, y0, B.W, th); g.fillStyle = light.css(c.map(v => round(mix(v, 255, .45)))); g.fillRect(X0(L) - 1, y0, 2, th); g.restore();
    const a = clamp(lo, 400, 700), b = lo + win; pen.area(g, [[X0(a), y0 + th], [X0(min(700, b)) + 1, y0 + th], [B.x1, y2], [B.x0, y2]], 'rgba(120,130,170,.14)');
    g.save(); g.beginPath(); g.roundRect(B.x0, y2, B.W, bh, 7); g.clip(); g.fillStyle = grad(lo, lo + win); g.fillRect(B.x0, y2, B.W, bh); g.fillStyle = `rgba(15,18,28,${.25 + .6 * u})`; g.fillRect(B.x0, y2, B.W, bh); const X = q => B.x0 + (q - lo) / win * B.W, d = M.delta(L, 1) / 1e3, lw = small ? 1.4 : 2.4; for (const q of [-d, 0, d]) { const x = X(L + q); g.fillStyle = light.css(c.map(v => round(mix(v, 255, .4)))); g.fillRect(x - lw, y2, lw * 2, bh); } g.restore();
    const f = win >= 1 ? num(win, win >= 10 ? 0 : 1) + ' nm' : num(win, 2) + ' nm'; pen.text(g, `아래 화면의 폭 ${f}`, B.x0 + B.W / 2, y2 + bh + (small ? 12 : 20), px, {halo: 0, w: 600, c: C.soft});
    if (u > .97) { const y = y2 + bh * .5; pen.span(g, X(L), y, X(L + d), y, '#fff', small ? 1.8 : 2.6, small ? 3 : 6); pen.chip(g, `${num(d * 1e3, 1)} pm`, X(L + d) + (small ? 6 : 14), y, px, {al: 'left', c: WD, W: m.w}); }
    sub(g, m, B, small ? '선 사이는 파장의 약 3만분의 1' : '카드뮴의 붉은 선, 1 T. 이웃한 선 사이는 파장의 약 3만분의 1이에요');
  };
  const num1 = {B: 1, tr: 1};
  const part1 = {
    k: '세 줄', nick: '갈라지는 선', s: {...num1}, b: {...num1}, act: 'B', cols: '1fr 1.1fr 1.15fr',
    n: {
      B: {i: 1, at: [0, 0], n: '자기장', u: 'T', min: 0, max: 3, step: .1, d: 1, c: FB},
      tr: {i: 1, at: [0, 1], n: '궤도 l의 변화', opts: ['1 → 0', '2 → 1'], c: LN},
      E: {at: [1, 0], n: '칸 사이의 에너지', u: 'μeV', d: 1, c: LV, t: LVT, lo: () => 0, f: s => M.one(s.B), e: s => `57.9 × ${tint(FB, num(s.B, 1) + ' T')}`},
      L: {at: [1, 1], n: '원래 파장', u: 'nm', d: 1, c: LN, lo: () => 450, hi: () => 700, f: s => ATOM(s).L, e: s => `${ATOM(s).n}의 선`},
      w: {at: [2, .5], n: '이웃한 선까지', u: 'pm', d: 1, c: WD, lo: () => 0, f: s => M.delta(ATOM(s).L, s.B), e: s => `${tint(LN, '파장²')} × ${tint(LVT, '에너지')} ÷ hc`},
    },
    l: [['B', 'E', '셀수록 벌어져요'], ['tr', 'L', '원소마다'], ['E', 'w', '빛알의 차이'], ['L', 'w', '제곱으로']],
    steps: [
      {
        k: '예상', h: '빛을 내는 헬륨 등에<br>자기장을 걸면 선은 어떻게 될까요?', p: '헬륨 등이 내는 청록 선(약 501.6 nm) 하나를 분광기로 아주 크게 늘여 봐요. 이제 등을 전자석 사이에 놓고 옆에서 보면서 자기장을 켜요.',
        s: {B: 2, tr: 0}, b: {B: 2, tr: 0}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['한쪽으로 밀린다', '두 줄이 된다', '세 줄이 된다'],
        a: {h: '가운데 하나와 양옆 하나씩,<br>세 줄로 갈라져요', show: [], ui: {ask: 2}, p: ['한쪽으로만 밀리지 않아요. 가운데 선은 그대로 있고 양옆에 하나씩 새로 생겨요.', '자석을 지난 은 원자는 두 줄로 갈라지지만 이 빛은 세 줄이에요. 가운데에도 하나가 남아요.', '맞아요. 가운데 선은 제자리에 있고, 양옆으로 똑같은 간격만큼 떨어진 선이 생겨요.']},
        go: '왜 셋일까요?',
      },
      {
        k: '작은 자석', h: '도는 전자는 작은 자석이라<br>방향에 따라 에너지가 달라요', p: '전자가 돌면 전류 고리처럼 작은 자석이 돼요. 전자는 음전하라서 자석의 N극은 각운동량과 반대쪽이에요. l\u00a0=\u00a01이면 방향이 세 가지고, 자기장을 켜면 에너지가 <b>μ<sub>B</sub>B</b>씩 벌어져요.',
        s: {B: 2, tr: 0}, b: {B: 2, tr: 0}, show: ['B', 'E'], lit: ['B', 'E'], fix: 1, ui: {mag: 1},
      },
      {
        k: '세 길', h: '세 칸에서 내려온 빛이<br>저마다 다른 선이 돼요', p: '위는 l\u00a0=\u00a01의 세 칸, 아래는 l\u00a0=\u00a00의 한 칸이에요. 높은 칸에서 내려오면 에너지가 조금 커서 파장이 짧고, 낮은 칸에서 내려오면 길어요.',
        s: {B: 2, tr: 0}, b: {B: 2, tr: 0}, show: ['B', 'E'], lit: ['E'], fix: 1, ui: {three: 1},
      },
      {
        k: '아홉 길', h: '길은 아홉 가지인데<br>길이는 셋뿐이에요', p: '카드뮴의 붉은 선은 l\u00a0=\u00a02에서 1로 내려와요. 위 칸과 아래 칸이 똑같은 간격으로 벌어지니, 에너지는 m이 얼마나 바뀌었는지로만 정해져요. m은 한 번에 1까지만 바뀔 수 있어요.',
        s: {B: 2, tr: 1}, b: {B: 2, tr: 1}, show: ['B', 'E'], lit: ['E'], fix: 1, ui: {nine: 1},
      },
      {
        k: '옆에서', h: '옆에서 보면 세 줄 모두<br>한 방향으로만 흔들려요', p: '고전적으로 보면 전자의 떨림을 셋으로 나눌 수 있어요. 자기장을 따라 왕복하거나, 자기장 둘레로 두 방향 가운데 하나로 돌아요. 옆에서는 도는 것도 직선으로 보여서 셋 다 <b>직선 편광</b>이에요.',
        s: {B: 2, tr: 1}, b: {B: 2, tr: 1}, show: ['B', 'E'], lit: [], fix: 1, ui: {side: 1},
      },
      {
        k: '따라서', h: '자기장을 따라 보면<br>바깥 둘만 남아요', p: '극에 구멍을 뚫고 들여다봐요. 왕복하는 전자는 떨리는 방향으로 빛을 내지 못해 가운데 선이 사라져요. 도는 둘은 동그랗게 보여서 서로 반대로 도는 <b>원형 편광</b>이에요.',
        s: {B: 2, tr: 1}, b: {B: 2, tr: 1}, show: ['B', 'E'], lit: [], fix: 1, ui: {along: 1},
      },
      {
        k: '합치기', h: '1 T를 걸어도<br>겨우 19.4 pm 벌어져요', p: '1 T에서 칸 사이는 57.9 μeV예요. 붉은 빛알의 에너지 1.93 eV에 견주면 아주 작지요. 그래서 파장의 차이도 아주 작고, 좋은 분광기가 있어야 보여요.',
        s: {B: 1, tr: 1}, b: {B: 1, tr: 1}, show: ['B', 'tr', 'E', 'L', 'w'], lit: ['E', 'L', 'w'], fix: 1, ui: {zoom: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.B < .05 ? '자기장이 0이면<br>한 줄로 겹쳐요' : `${ATOM(s).l === 1 ? '세 길이' : '아홉 길이'} 세 줄로,<br>${num(M.delta(ATOM(s).L, s.B), 1)} pm씩 벌어져요`), p: '어느 선이든 줄은 셋이에요. 여기 두 선은 스핀이 0인 상태 사이의 빛이라 궤도만 생각하면 돼요. <b>ΔE = μ<sub>B</sub>Bm, μ<sub>B</sub> = eħ/2m<sub>e</sub></b>',
        s: {B: 1.5, tr: 1}, b: {B: 1, tr: 1}, act: 'B', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이웃한 선과의 에너지 차가<br>약 145 μeV가 되는 자기장은?', p: '점선은 그때의 자리예요. 1 T에서 칸 사이는 57.9 μeV였어요. 자기장을 맞춰 보세요.',
            s: {B: 1, tr: 0}, b: {B: 1, tr: 0}, act: 'B', show: [], lit: ['B'], fix: ['tr'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.B - 2.5) < .05,
            yes: '맞았어요.<br>2.5 T예요', yp: '에너지 차는 μ<sub>B</sub>B예요. 145 ÷ 57.9 ≈ 2.5 T예요.', no: ({s}) => (s.B < 2.5 ? '아직 점선보다 안쪽이에요. 145가 57.9의 몇 배인지 세어 보세요.' : '점선을 지나쳤어요. 자기장을 조금 줄여 보세요.'),
          },
          {
            h: 'l = 3에서 2로 내려오는 길은<br>열다섯 가지예요. 줄은 몇일까요?', p: '스핀은 0이라 위 칸과 아래 칸이 똑같은 간격으로 벌어져요. 어떤 원자의 푸른 선이라고 해요.',
            s: {B: 2, tr: 1}, b: {B: 2, tr: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {fif: 1}, after: {fif: 2}, ask: ['세 줄', '다섯 줄', '열다섯 줄'], ok: 0,
            yes: '맞았어요.<br>그래도 세 줄이에요', yp: '빛알의 에너지는 m이 바뀐 만큼(+1, 0, −1)으로만 달라져요. 다섯 길씩 같은 자리에 겹쳐요.',
            why: ['', '아래 칸의 수를 세었나요? 줄은 길의 길이가 몇 가지인지로 정해져요.', '길의 수를 세었어요. 길이가 같은 길은 같은 자리에 겹쳐요.'],
          },
          {
            h: '위 칸이 아래 칸보다<br>더 넓게 벌어진다면 몇 줄일까요?', p: 'l = 2에서 1로 내려오는 아홉 길은 그대로인데, 위 칸의 간격만 1.3배로 넓어졌다고 해요.',
            s: {B: 2, tr: 1}, b: {B: 2, tr: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {odd: 1}, after: {odd: 2}, ask: ['한 줄', '세 줄', '아홉 줄'], ok: 2,
            yes: '맞았어요.<br>아홉 줄로 흩어져요', yp: '스핀까지 있으면 실제로 위아래 간격이 달라져 셋보다 많은 줄이 생겨요. 이것을 <b>비정상 제이만 효과</b>라고 해요.',
            why: ['자기장이 있으면 칸이 벌어지니 한 줄로는 남지 않아요.', '세 줄은 위아래 간격이 같아서 길이가 겹친 덕분이었어요. 지금도 겹칠까요?', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; m.mem.t0 = 0; }, touch(m) { m.mem.own = 1; },
    draw(g, w, h, m) {
      const {ui, s, small} = m; room(g, w, h, m); const A = ATOM(s), q = m.mem.was !== JSON.stringify(ui); if (q) { m.mem.was = JSON.stringify(ui); m.mem.t0 = m.t; }
      if (ui.ask) { const t = ui.ask > 1 ? since(m) : m.t, f = ui.ask > 1 ? (still ? 1 : key(t % 8, [[0, 0], [1, 0], [3.4, 1], [7.4, 1], [8, 0]])) : still ? 1 : key(t % 7, [[.6, 0], [2.6, 1], [6.3, 1], [7, 0]]); lab(g, m, {L: 501.57, f, q: ui.ask < 2 && f > .03, list: trio(501.57, 2 * f, .75, 1)}); if (!small) sub(g, m, area(m), '벌어지는 폭은 크게 늘여 그렸어요'); return; }
      if (ui.mag) return magnets(g, m);
      if (ui.three) { const t = clock(m, 9, 8), R = ladder(g, m, {l: 1, L: 501.57, B: 2, run: 2.1, t, all: 0}); return note(g, m, R.B); }
      if (ui.nine) { const t = clock(m, 9, 6), k = key(t, [[0, 0], [1, 0], [3, 1], [8.3, 1], [9, 0]]), R = ladder(g, m, {l: 2, L: 643.847, B: 2, k, all: 1, run: t > 3.2 && t < 8.3 ? .56 : 0, loop: 1, t: t - 3.2}); if (k > .95) for (const p of [1, 0, -1]) pen.text(g, small ? '세 길' : '세 길이 겹침', R.X(-p * M.delta(643.847, 2)) + (small ? 9 : 16), R.ys + R.sh / 2, small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: '#f1f4fb'}); return note(g, m, R.B); }
      if (ui.side) return view(g, m, {a: PI / 2});
      if (ui.along) return view(g, m, {a: still ? 0 : key(m.t % 9, [[0, PI / 2], [1, PI / 2], [4, 0], [8.2, 0], [9, PI / 2]])});
      if (ui.zoom) return zoom(g, m);
      if (ui.aim) { const R = ladder(g, m, {l: 1, L: 501.57, B: s.B, all: 1, run: 1.5, loop: 1, t: m.t}), d = M.delta(501.57, 145 / M.one(1)); for (const z of [-1, 1]) pen.line(g, [[R.X(z * d), R.ys - (small ? 3 : 6)], [R.X(z * d), R.ys + R.sh + 2]], '#fff', small ? 1.6 : 2.4, [5, 4]); return note(g, m, R.B); }
      if (ui.fif) { const k = ui.fif > 1 ? (still ? 1 : key(since(m), [[.4, 0], [2.4, 1]])) : 0, R = ladder(g, m, {l: 3, L: 470, B: 2, k, all: 1, q: ui.fif < 2, run: 1, loop: 1, t: m.t}); return note(g, m, R.B); }
      if (ui.odd) { const k = ui.odd > 1 ? (still ? 1 : key(since(m), [[.5, 0], [3, 1]])) : 0, R = ladder(g, m, {l: 2, L: 643.847, B: 2, gu: ui.odd > 1 ? mix(1, 1.3, k) : 1.3, all: 1, q: ui.odd < 2, run: 1, loop: 1, t: m.t}); return note(g, m, R.B); }
      const R = ladder(g, m, {l: A.l, L: A.L, B: s.B, all: 1, run: 1.2, loop: 1, t: m.t}); if (s.B > .05) gapMark(g, m, R, M.delta(A.L, s.B), `${num(M.delta(A.L, s.B), 1)} pm`); note(g, m, R.B);
    },
  };
  /* ── 2. 흑점 ── */
  const QUIET = '#f3c267';
  /* 망원경으로 크게 본 흑점과 분광기의 틈. (x, y) 는 왼쪽 위, q 는 한 변, sx 는 틈의 자리(−1~1) */
  const rnd = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  /* 그대로인 그림은 담아 두고 다시 쓴다 */
  const sheet = (w, h, f) => { const k = min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = max(1, round(w * k)); c.height = max(1, round(h * k)); const q = c.getContext('2d'); q.scale(c.width / w, c.height / h); f(q); return c; };
  let SP = null, GR = null;
  const spotBase = (g, small, q, H) => {
    const x = 0, y = 0, cx = q / 2, cy = H / 2, R = H / 2; g.save(); g.beginPath(); g.roundRect(x, y, q, H, small ? 6 : 12); g.clip(); g.fillStyle = QUIET; g.fillRect(x, y, q, H);
    for (let i = 0; i < 110; i++) { const a = x + rnd(i) * q, b = y + rnd(i + 300) * H, r = R * (.05 + .05 * rnd(i + 600)); g.beginPath(); g.ellipse(a, b, r * 1.2, r, rnd(i + 900) * 3, 0, 7); g.fillStyle = i % 2 ? 'rgba(255,226,150,.55)' : 'rgba(222,160,70,.35)'; g.fill(); }
    pen.dot(g, cx, cy, R * .6, '#c98a3c'); for (let i = 0; i < 76; i++) { const a = i / 76 * 2 * PI, r1 = R * (.57 + .09 * rnd(i + 40)), r0 = R * .26; pen.line(g, [[cx + cos(a) * r0, cy + sin(a) * r0], [cx + cos(a + .05) * r1, cy + sin(a + .05) * r1]], i % 2 ? '#a9692a' : '#dc9f4c', small ? 1.6 : 3); }
    const s = g.createRadialGradient(cx, cy, 0, cx, cy, R * .32); s.addColorStop(0, '#2b1712'); s.addColorStop(.72, '#3a2016'); s.addColorStop(1, 'rgba(90,50,24,0)'); pen.dot(g, cx, cy, R * .32, s); g.restore();
  };
  const spotPic = (g, m, x, y, q, H, sx, row) => {
    const {small} = m, cx = x + q / 2, cy = y + H / 2, R = H / 2, id = `${q}|${H}|${small}`; if (!SP || SP.id !== id) SP = {id, c: sheet(q, H, c => spotBase(c, small, q, H))}; g.drawImage(SP.c, x, y, q, H); g.save(); g.beginPath(); g.roundRect(x, y, q, H, small ? 6 : 12); g.clip();
    const X = cx + sx * R; pen.line(g, [[X, y], [X, y + H]], 'rgba(20,24,40,.35)', small ? 5 : 8); pen.line(g, [[X, y], [X, y + H]], '#ffffff', small ? 2 : 3); g.restore();
    if (row != null) { const Y = cy + row * R; pen.dot(g, X, Y, small ? 4.5 : 7.5, '#fff'); pen.dot(g, X, Y, small ? 3 : 5, WD); }
    return X;
  };
  const winOf = i => (round(i) > 1 ? 200 : 50);
  const mixParts = (B, i, r, pk) => { const a = M.parts(B, i, r, 0); if (!pk) return a; const b = M.parts(B, i, r, pk > 0 ? 1 : -1); return a.map((c, j) => [c[0], mix(c[1], b[j][1], abs(pk))]); };
  const depth = (P, x, w) => 1 - exp(-M.TAU * P.reduce((s, [d, a]) => s + a * exp(-((x - d) ** 2) / (2 * w * w)), 0));
  /* 삼킨 선이 담긴 분광 사진: 가로 파장, 세로 틈의 자리. 한 줄씩 셈한다 */
  const gram = (g, m, x, y, w, h, o) => {
    const {small} = m, {B, i, pk = 0, sx = 0, win = winOf(i)} = o, id = [w, h, B, i, pk, sx, small].join('|');
    if (GR && GR.id === id) { if (!GR.c) GR.c = sheet(w, h, c => gramRows(c, small, 0, 0, w, h, B, i, pk, sx, win)); g.drawImage(GR.c, x, y, w, h); } else { GR = {id}; gramRows(g, small, x, y, w, h, B, i, pk, sx, win); }
    if (o.hide) { const a = h * .34, k = o.hide; g.fillStyle = `rgba(58,64,82,${k})`; g.fillRect(x, y + h / 2 - a, w, a * 2); if (k > .6) pen.text(g, '?', x + w / 2, y + h / 2, small ? 30 : 56, {halo: 0, w: 600, c: 'rgba(226,232,246,.9)'}); }
    return d => x + w / 2 + d / win * w / 2;
  };
  const gramRows = (g, small, x, y, w, h, B, i, pk, sx, win) => {
    const c = light.rgb(M.energy(M.fe(i).L)).map(v => round(mix(v, 255, .1))), X = d => x + w / 2 + d / win * w / 2, sg = M.wing(i) / win * w / 2, gr = g.createLinearGradient(-3 * sg, 0, 3 * sg, 0);
    for (let j = 0; j <= 16; j++) { const u = -3 + 6 * j / 16; gr.addColorStop(j / 16, `rgba(14,8,14,${((exp(-u * u / 2) - exp(-4.5)) * .99).toFixed(3)})`); }
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, small ? 5 : 8); g.clip(); g.fillStyle = light.css(c); g.fillRect(x, y, w, h); const y0 = round(y), n = Math.ceil(h / 2) + 1;
    for (let j = 0; j < n; j++) { const Y = y0 + j * 2, r = Math.hypot((j * 2 + 1) / h * 2 - 1, sx), sp = M.spot(r); if (sp.dark > .01) { g.fillStyle = `rgba(14,8,14,${sp.dark.toFixed(3)})`; g.fillRect(x, Y, w, 2); } g.fillStyle = gr; for (const [d, a] of mixParts(B, i, r, pk)) { if (a < .01) continue; g.save(); g.translate(X(d), Y); g.globalAlpha = 1 - exp(-M.TAU * a); g.fillRect(-3 * sg, 0, 6 * sg, 2); g.restore(); } }
    g.restore();
  };
  /* 밝기 곡선. base 아래로 파인 만큼이 삼킨 빛 */
  const curve = (g, m, x, y, w, h, win, f, c, lw) => { const q = []; for (let i = 0; i <= 160; i++) { const d = -win + 2 * win * i / 160; q.push([x + w * i / 160, y + h * f(d)]); } pen.line(g, q, c, lw || (m.small ? 2 : 3.2)); return q; };
  const lay = (m, tall) => { const {small} = m, B = area(m), head = small ? 18 : 30, H = 2 * round(B.H * (tall ? (small ? .33 : .35) : small ? .26 : .28)), q = round(min(H, B.W * .36)), x = round(B.x0 + (small ? 0 : 6)), y = round(B.y0 + head), gx = x + q + (small ? 10 : 26), gw = round(B.x1 - gx), py = y + H + (small ? 7 : 16), ph = B.y1 - py - (small ? 33 : 54); return {B, H, q, x, y, gx, gw, py, ph}; };
  const sun = (g, m, o) => {
    const {small} = m, Q = lay(m, o.row == null), {B, H, q, x, y, gx, gw, py, ph} = Q, {i, sx = 0, row} = o, win = winOf(i), px = small ? 13 : 16; spotPic(g, m, x, y, q, H, sx, row); const X = gram(g, m, gx, y, gw, H, o);
    pen.text(g, small ? '흑점과 틈' : '크게 본 흑점과 분광기의 틈', x + q / 2, y - (small ? 10 : 16), px, {w: 600}); pen.text(g, `${num(M.fe(i).L, round(i) === 1 ? 2 : 1)} nm 철의 선`, gx + gw / 2, y - (small ? 10 : 16), px, {w: 600});
    const Y = y + H / 2 + (row || 0) * H / 2; if (row != null) { pen.line(g, [[gx + 2, Y], [gx + gw - 2, Y]], 'rgba(255,255,255,.75)', small ? 1.2 : 1.8, [5, 5]); }
    if (row != null) { const P = mixParts(o.B, i, Math.hypot(row, sx), o.pk || 0), w = M.wing(i); pen.box(g, gx, py, gw, ph, small ? 5 : 8, '#fff'); curve(g, m, gx, py + ph * .1, gw, ph * .8, win, d => depth(P, d, w), WD); pen.text(g, small ? '밝기' : '이 자리의 밝기', gx - (small ? 6 : 12), py + ph * .5, px, {al: 'right', halo: 0, w: 600, c: WD}); }
    ends(g, m, gx, B.y1 - (small ? 24 : 38), gw); pen.text(g, small ? `가로 폭은 ${num(win * 2 / 1e3, 1)} nm뿐, 크게 늘였어요` : `사진의 가로 폭은 ${num(win * 2 / 1e3, 1)} nm뿐이에요. 아주 크게 늘여 그렸어요`, small ? B.x0 + B.W / 2 : gx + gw / 2, B.y1 - (small ? 5 : 10), small ? 13 : 15, {halo: 0, c: C.soft});
    return {...Q, X, win};
  };
  const spanC = (g, m, X, d, y, t, off = 0, under = 0) => { if (X(d) - X(0) > 6) pen.span(g, X(0), y, X(d), y, '#fff', m.small ? 1.6 : 2.6, m.small ? 3 : 5); if (t) pen.chip(g, t, under ? (X(0) + X(d)) / 2 : X(d) + off + (m.small ? 4 : 10), y + under, m.small ? 13 : 15, {al: under ? 'center' : 'left', c: WD, W: m.w}); };
  /* 셈: 자기장 없음, 스핀 없이 센 폭, 실제 선 */
  const three = (g, m) => {
    const {small} = m, B = area(m), t = clock(m, 9, 7), a = key(t, [[0, 0], [1, 0], [2.6, 1], [8.4, 1], [9, 0]]), b = key(t, [[0, 0], [3.4, 0], [5, 1], [8.4, 1], [9, 0]]), px = small ? 13 : 16, lw = small ? 92 : 170, x = B.x0 + lw, w = B.x1 - x, rh = B.H * (small ? .2 : .2), gap = B.H * (small ? .07 : .075), p = M.plain(.3, 1), c = light.rgb(M.energy(630.25)).map(v => round(mix(v, 255, .1))), win = 32, X = d => x + w / 2 + d / win * w / 2, sg = 1.5;
    [[0, '자기장 없음', ''], [p * a, small ? '스핀 없이' : '스핀 없이 센 폭', '5.6 pm'], [p * mix(a, 2.5, b), small ? '실제 철의 선' : '실제 철의 선 (g = 2.5)', '13.9 pm']].forEach(([d, n, v], i) => {
      const y = B.y0 + (small ? 2 : 8) + i * (rh + gap); g.save(); g.beginPath(); g.roundRect(x, y, w, rh, small ? 5 : 8); g.clip(); g.fillStyle = light.css(c); g.fillRect(x, y, w, rh); for (const u of d < .01 ? [0] : [-d, d]) { const s = g.createLinearGradient(X(u - 3 * sg), 0, X(u + 3 * sg), 0); for (let j = 0; j <= 12; j++) { const k = -3 + j / 2; s.addColorStop(j / 12, `rgba(14,8,14,${(.9 * (exp(-k * k / 2) - exp(-4.5)) * (i && d > .01 ? .8 : 1)).toFixed(3)})`); } g.fillStyle = s; g.fillRect(X(u - 3 * sg), y, X(6 * sg) - X(0), rh); } g.restore();
      pen.text(g, n, x - (small ? 8 : 14), y + rh / 2, px, {al: 'right', w: 600}); if (i === 1 && a > .98 || i === 2 && b > .98) spanC(g, m, X, d, y + rh / 2, v, X(2.4 * sg) - X(0));
    });
    const yb = B.y0 + 3 * (rh + gap) - gap + (small ? 2 : 8); pen.line(g, [[X(0), B.y0], [X(0), yb + 4]], 'rgba(255,255,255,.55)', small ? 1.2 : 1.8, [4, 5]); ends(g, m, x, yb + (small ? 13 : 20), w); sub(g, m, B, small ? '0.3 T, 가로는 크게 늘이고 선은 가늘게' : '0.3 T, 자기장을 따라 본 모습. 가로는 크게 늘이고 선은 실제보다 가늘게 그렸어요');
  };
  /* 거꾸로: 벌어진 폭에서 자기장을 읽는다 */
  const back = (g, m) => {
    const {small} = m, B = area(m), t = clock(m, 8, 6), px = small ? 13 : 16, u = key(t, [[0, 0], [.8, 0], [2.6, 1], [7.5, 1], [8, 0]]), v = key(t, [[0, 0], [2.8, 0], [4.4, 1], [7.5, 1], [8, 0]]), y0 = B.y0 + (small ? 22 : 34), y1 = B.y1 - (small ? 32 : 52), H = y1 - y0, sw = small ? 56 : 110, sx = B.x0 + (small ? 4 : 10), gx = sx + sw + (small ? 48 : 78), gw = B.x1 - gx - (small ? 10 : 30), Y = d => y1 - H * (d + 8) / 34, X = b => gx + gw * b / .5, W = M.width(.3, 1), c = light.rgb(M.energy(630.25)).map(q => round(mix(q, 255, .1)));
    g.save(); g.beginPath(); g.roundRect(sx, y0, sw, H, small ? 5 : 8); g.clip(); g.fillStyle = light.css(c); g.fillRect(sx, y0, sw, H); g.fillStyle = 'rgba(14,8,14,.6)'; g.fillRect(sx, y0, sw, H); { const q = Y(W), b = small ? 7 : 12, s = g.createLinearGradient(0, q - b, 0, q + b); s.addColorStop(0, 'rgba(10,6,10,0)'); s.addColorStop(.5, 'rgba(10,6,10,.95)'); s.addColorStop(1, 'rgba(10,6,10,0)'); g.fillStyle = s; g.fillRect(sx, q - b, sw, b * 2); } g.restore();
    pen.line(g, [[sx, Y(0)], [sx + sw, Y(0)]], 'rgba(255,255,255,.8)', 1.6, [4, 4]); pen.text(g, small ? '긴 파장 ↑' : '파장이 길다 ↑', sx + sw / 2 + (small ? 4 : 0), y0 - (small ? 11 : 16), px, {halo: 0, c: C.soft}); pen.text(g, small ? '원래 자리' : '원래 파장의 자리', sx + sw / 2 + (small ? 4 : 0), y1 + (small ? 11 : 18), px, {halo: 0, c: C.soft});
    pen.span(g, sx + sw * .5, Y(0), sx + sw * .5, Y(W), '#fff', small ? 1.8 : 2.8, small ? 3 : 6);
    pen.line(g, [[gx, y0], [gx, Y(0)], [gx + gw, Y(0)]], '#8b95a8', small ? 1.6 : 2.4); for (let b = 0; b <= 5; b++) { pen.line(g, [[X(b / 10), Y(0)], [X(b / 10), Y(0) + 5]], '#8b95a8', 1.6); if (!small || b % 2 || b === 0) pen.text(g, b ? num(b / 10, 1) : '0', X(b / 10), Y(0) + (small ? 14 : 20), px, {halo: 0, w: b === 3 && v > .98 ? 700 : 500, c: b === 3 && v > .98 ? FB : C.soft}); } pen.text(g, '자기장 (T)', gx + gw / 2, Y(0) + (small ? 31 : 46), px, {halo: 0, w: 600, c: FB}); pen.text(g, small ? '폭 (pm)' : '벌어진 폭 (pm)', gx, y0 - (small ? 11 : 16), px, {halo: 0, w: 600, c: WD}); for (const d of [10, 20]) { pen.line(g, [[gx - 5, Y(d)], [gx, Y(d)]], '#8b95a8', 1.6); pen.text(g, String(d), gx - 10, Y(d), px, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[X(0), Y(0)], [X(.5), Y(M.width(.5, 1))]], C.ink, small ? 2.2 : 3.4); pen.text(g, small ? 'g = 2.5' : '630.25 nm 철의 선', X(.4), Y(M.width(.4, 1)) - (small ? 15 : 24), px, {al: 'right', w: 600});
    const xe = mix(sx + sw, X(.3), u), ye = mix(Y(W), Y(0), v); if (u > .01) pen.line(g, [[sx + sw, Y(W)], [xe, Y(W)]], WD, small ? 1.8 : 2.8, [6, 5]); if (v > .01) pen.line(g, [[X(.3), Y(W)], [X(.3), ye]], FB, small ? 1.8 : 2.8, [6, 5]); pen.dot(g, v > .01 ? X(.3) : xe, v > .01 ? ye : Y(W), small ? 4.5 : 8, v > .01 ? FB : WD);
    if (u > .98) pen.chip(g, '13.9 pm', gx + (X(.3) - gx) * .42, Y(W) - (small ? 15 : 24), px, {c: WD}); if (v > .98) pen.chip(g, '0.30 T', X(.3) + (small ? 8 : 16), (Y(W) + Y(0)) / 2 + (small ? 4 : 8), px, {al: 'left', c: FB, W: m.w});
  };
  /* 세 철의 선을 같은 눈금으로 */
  const waves = (g, m) => {
    const {small} = m, B = area(m), t = clock(m, 8, 6), f = key(t, [[0, 0], [1, 0], [4, 1], [7.4, 1], [8, 0]]), px = small ? 13 : 16, lw = small ? 74 : 132, x = B.x0 + lw, w = B.x1 - x, rh = B.H * (small ? .2 : .21), gap = B.H * (small ? .06 : .065), win = 170;
    [0, 1, 2].forEach(i => {
      const y = B.y0 + (small ? 2 : 8) + i * (rh + gap), L = M.fe(i).L, c = light.rgb(M.energy(L)).map(v => round(mix(v, 255, .1))), X = d => x + w / 2 + d / win * w / 2, sg = M.wing(i), d = M.width(.3 * f, i), P = [[-d, .5], [d, .5]]; g.save(); g.beginPath(); g.roundRect(x, y, w, rh, small ? 5 : 8); g.clip();
      const s = g.createLinearGradient(x, 0, x + w, 0), N = 160; for (let j = 0; j <= N; j++) { const z = depth(P, -win + 2 * win * j / N, sg); s.addColorStop(j / N, light.css(c.map((v, k) => round(mix(v, [14, 8, 14][k], z))))); } g.fillStyle = s; g.fillRect(x, y, w, rh); g.restore();
      pen.text(g, `${num(L, i === 1 ? 2 : 1)} nm`, x - (small ? 6 : 14), y + rh / 2 - (i > 1 ? (small ? 9 : 12) : 0), px, {al: 'right', w: 600}); if (i > 1) pen.text(g, '적외선', x - (small ? 6 : 14), y + rh / 2 + (small ? 9 : 12), px, {al: 'right', c: C.soft});
      if (f > .98) spanC(g, m, X, d, y + rh / 2, `${num(d, i > 1 ? 0 : 1)} pm`, X(2.4 * sg) - X(0), i > 1 ? .01 : 0);
    });
    const yb = B.y0 + (small ? 2 : 8) + 3 * (rh + gap) - gap; ends(g, m, x, yb + (small ? 13 : 20), w); sub(g, m, B, small ? '모두 0.3 T, 같은 눈금. 적외선 색은 표시' : '모두 0.3 T, 같은 눈금이에요. 적외선은 눈에 안 보여서 어두운 붉은색으로 나타냈어요');
  };
  /* 약한 자기장: 겹쳐서 굵어 보이는 선 */
  const weak = (g, m, open) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, x = B.x0 + (small ? 4 : 20), w = B.x1 - x - (small ? 4 : 10), y = B.y0 + (small ? 22 : 40), h = B.y1 - y - (small ? 36 : 60), win = 26, sg = M.wing(1), one = [[0, 1]], W = M.width(.08, 1), t = open ? (still ? 9 : since(m)) : clock(m, 7, 4), f = open ? 1 : key(t, [[0, 0], [1, 0], [3, 1], [6.3, 1], [7, 0]]), k = open ? key(t, [[.3, 0], [2.3, 1]]) : 0, P = [[-W * f, .5], [W * f, .5]];
    pen.box(g, x, y, w, h, small ? 6 : 12, '#fff'); curve(g, m, x, y + h * .1, w, h * .82, win, d => depth(one, d, sg), '#aab3c2', small ? 1.8 : 2.6); const wob = open && !still && t > 2.5 ? (sin((t - 2.5) * 1.6 - PI / 2) + 1) / 2 : 0;
    if (k < 1) { g.save(); g.globalAlpha = 1 - k * .75; curve(g, m, x, y + h * .1, w, h * .82, win, d => depth(P, d, sg), WD); g.restore(); } else { g.save(); g.globalAlpha = .25; curve(g, m, x, y + h * .1, w, h * .82, win, d => depth(P, d, sg), WD); g.restore(); }
    if (k > 0) for (const q of [-1, 1]) { g.save(); g.globalAlpha = k * (q < 0 ? 1 - .7 * wob : .3 + .7 * wob); curve(g, m, x, y + h * .1, w, h * .82, win, d => depth([[q * W * k, 1]], d, sg), q < 0 ? SPO : LV); g.restore(); }
    pen.text(g, '회색: 흑점 밖', x + (small ? 8 : 18), y - (small ? 11 : 18), px, {al: 'left', halo: 0, w: 600, c: C.soft}); pen.text(g, '붉은색: 흑점 안', x + w - (small ? 8 : 18), y - (small ? 11 : 18), px, {al: 'right', halo: 0, w: 600, c: WD});
    if (k > .9) { const yy = y + h * .74; pen.text(g, small ? '시계 반대' : '시계 반대로 도는 빛', x + w * .5 - w * .18, yy, px, {al: 'right', w: 600, c: SPO}); pen.text(g, small ? '시계 방향' : '시계 방향으로 도는 빛', x + w * .5 + w * .18, yy, px, {al: 'left', w: 600, c: LVT}); } else pen.text(g, '아래로 깊을수록 어두워요', x + w * .04, y + h * .88, px, {al: 'left', halo: 0, c: C.soft});
    ends(g, m, x, B.y1 - (small ? 24 : 40), w); sub(g, m, B, small ? '가로 폭은 0.05 nm뿐, 크게 늘였어요' : '가로 폭은 0.05 nm뿐이에요. 아주 크게 늘여 그렸어요');
  };
  const num2 = {B: .3, fe: 1}, LIM = '흑점의 자기장 모양, 밝기, 선의 굵기는 만든 값이에요.';
  const part2 = {
    k: '흑점', nick: '흑점의 자기장', s: {...num2}, b: {...num2}, act: 'B', cols: '1fr 1.1fr 1.15fr',
    n: {
      B: {i: 1, at: [0, 0], n: '흑점의 자기장', u: 'T', min: 0, max: .5, step: .02, d: 2, c: FB},
      fe: {i: 1, at: [0, 1], n: '철의 선 (nm)', opts: ['525', '630', '1565'], c: LN},
      p: {at: [1, 0], n: '스핀 없이 센 폭', u: 'pm', d: 1, c: LV, t: LVT, lo: () => 0, f: s => M.plain(s.B, s.fe), e: s => `46.7 × ${tint(LN, num(M.fe(s.fe).L, round(s.fe) === 1 ? 2 : 1) + ' nm')}² × ${tint(FB, num(s.B, 2) + ' T')}`},
      g: {at: [1, 1], n: '선의 배수 g', d: 1, c: '#7c6bc0', lo: () => 0, hi: () => 4, f: s => M.fe(s.fe).g, e: () => '스핀까지 넣은 값'},
      w: {at: [2, .5], n: '벌어진 폭', u: 'pm', d: 1, c: WD, lo: () => 0, f: s => M.width(s.B, s.fe), e: s => `${tint('#7c6bc0', num(M.fe(s.fe).g, 1))} × ${tint(LVT, num(M.plain(s.B, s.fe), 1) + ' pm')}`},
    },
    l: [['B', 'p', '셀수록'], ['fe', 'p', '파장의 제곱으로'], ['fe', 'g'], ['p', 'w', '곱하면'], ['g', 'w', '몇 배로']],
    steps: [
      {
        k: '예상', h: '흑점을 지나는 틈으로 본<br>검은 철 선은 어떻게 될까요?', p: '햇빛을 나누면 태양의 철 원자가 삼킨 자리에 검은 선이 생겨요. 분광기의 좁은 틈을 흑점 위로 옮겨요. 사진의 가로는 파장, 세로는 틈의 자리예요.',
        s: {...num2}, b: {...num2}, show: [], lit: [], fix: 1, ui: {ask: 1}, ask: ['한쪽으로 휜다', '둘로 벌어진다', '그대로 곧다'],
        a: {h: '흑점 자리에서만<br>선이 둘로 벌어져요', show: [], ui: {ask: 2}, p: ['한쪽으로 휘면 가스가 움직인다는 뜻이에요. 여기서는 양쪽으로 똑같이 벌어졌어요.', '맞아요. 흑점 밖에서는 한 줄이던 선이 흑점에서만 양쪽으로 똑같이 벌어졌어요.', '흑점 밖에서는 곧은 한 줄이지만 흑점에서는 양쪽으로 똑같이 벌어졌어요.']},
        go: '왜 벌어졌을까요?',
      },
      {
        k: '벌어짐', h: '흑점 한가운데로 갈수록<br>더 넓게 벌어져요', p: `벌어진 폭은 그 자리의 자기장이 얼마나 센지 알려 줘요. 이 흑점의 한가운데는 자기장이 우리를 똑바로 향해서, 바깥 두 줄만 보여요. ${LIM}`,
        s: {...num2}, b: {...num2}, show: ['B', 'w'], lit: ['B', 'w'], fix: 1, ui: {walk: 1},
      },
      {
        k: '거름막', h: '도는 방향을 골라 보면<br>한 줄씩 사라져요', p: '자기장을 따라 본 두 선은 서로 반대로 도는 원형 편광이었지요. 한쪽으로 도는 빛만 지나가는 거름막을 바꿔 끼우면 선이 번갈아 사라져요. 1908년 헤일은 흑점에서 갈라진 선을 실험실의 선과 견주어 흑점에 자기장이 있다는 것을 알아냈어요.',
        s: {...num2}, b: {...num2}, show: ['B', 'w'], lit: ['w'], fix: 1, ui: {filt: 1},
      },
      {
        k: '셈', h: '스핀을 빼고 세면 5.6 pm,<br>실제 선은 2.5배 벌어져요', p: '0.3 T와 630.25 nm를 넣으면 5.6 pm예요. 실제로는 전자의 스핀까지 자석 노릇을 해서 칸의 간격이 달라져요. 이 철의 선은 그 배수 <b>g</b>가 2.5라서 13.9 pm가 돼요.',
        s: {...num2}, b: {...num2}, show: ['B', 'fe', 'p', 'g', 'w'], lit: ['p', 'g', 'w'], fix: 1, ui: {calc: 1},
      },
      {
        k: '거꾸로', h: '벌어진 폭을 재면<br>자기장이 나와요', p: '가운데에서 13.9 pm만큼 벌어졌다면 자기장은 0.30 T예요. 흑점의 한가운데는 보통 이쯤이고, 지구 자기장(약 0.05 mT)의 6000배쯤 돼요. 가 보지 않고 빛만으로 잰 값이에요.',
        s: {...num2}, b: {...num2}, show: ['B', 'fe', 'p', 'g', 'w'], lit: ['w', 'B'], fix: 1, ui: {back: 1},
      },
      {
        k: '파장', h: '파장이 긴 선일수록<br>훨씬 넓게 벌어져요', p: '벌어진 폭은 파장의 제곱에 비례해요. 선의 굵기는 파장에 비례해서만 늘어나니, 적외선에서는 두 줄이 더 또렷해요. 그래서 약한 자기장은 적외선으로 재기도 해요.',
        s: {B: .3, fe: 2}, b: {B: .3, fe: 1}, act: 'fe', show: ['B', 'fe', 'p', 'g', 'w'], lit: ['fe', 'p', 'w'], fix: 1, ui: {wave: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.B < .01 ? '자기장이 없으면<br>끝까지 한 줄이에요' : M.width(s.B, s.fe) < M.wing(s.fe) * 1.1 ? '벌어진 폭이 굵기보다 좁아<br>한 줄처럼 보여요' : `한가운데에서 양쪽으로<br>${num(M.width(s.B, s.fe), 1)} pm씩 벌어져요`), p: '자기장을 줄이면 어디서부터 두 줄로 보이지 않는지 찾아보세요. 46.7은 e/4πm<sub>e</sub>c를 T와 m로 센 값이에요. <b>Δλ = g λ²eB / 4πm<sub>e</sub>c</b>',
        s: {B: .4, fe: 1}, b: {...num2}, act: 'B', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '어떤 흑점에서 이 선이<br>점선만큼 벌어졌어요. 자기장은?', p: '630.25 nm 선이 가운데에서 약 18.5 pm씩 벌어졌어요. 0.30 T일 때는 13.9 pm였어요.',
            s: {B: .2, fe: 1}, b: {B: .2, fe: 1}, act: 'B', show: [], lit: ['B'], fix: ['fe'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.B - .4) < .01,
            yes: '맞았어요.<br>0.40 T예요', yp: '벌어진 폭은 자기장에 비례해요. 0.30 × 18.5 ÷ 13.9 ≈ 0.40 T예요.', no: ({s}) => (s.B < .4 ? '한가운데의 두 줄이 아직 점선보다 안쪽이에요.' : '한가운데의 두 줄이 점선을 지나쳤어요.'),
          },
          {
            h: '500 nm 선을 2 T에 넣으면<br>가운데 선에서 얼마나 벌어질까요?', p: '실험실의 전자석에 넣고 옆에서 봐요. 스핀이 0인 상태 사이의 빛이라 g = 1이에요. e/4πm<sub>e</sub>c = 46.7 T⁻¹m⁻¹이에요.',
            s: {...num2}, b: {...num2}, show: [], lit: [], fix: 1, keep: 1, ui: {lab: 1}, after: {lab: 2}, ask: ['약 12 pm', '약 23 pm', '약 47 pm'], ok: 1,
            yes: '맞았어요.<br>약 23 pm예요', yp: '46.7 × (5.0 × 10⁻⁷)² × 2 = 2.3 × 10⁻¹¹ m예요. 바깥 두 줄 사이는 그 두 배인 47 pm고요.',
            why: ['자기장이 1 T일 때의 값이에요. 2 T를 넣었나요?', '', '그것은 바깥 두 줄 사이의 폭이에요. 가운데 선에서 잰 폭은 얼마일까요?'],
          },
          {
            h: '선이 갈라지지 않고 조금 굵어지기만<br>했다면 어떻게 봐야 할까요?', p: '작은 흑점 하나를 쟀더니 630.25 nm 선이 흑점 안에서 한 줄로 보였고, 밖에서보다 조금 굵었어요.',
            s: {B: .08, fe: 1}, b: {B: .08, fe: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {weak: 1}, after: {weak: 2}, ask: ['자기장이 없다', '약한 자기장일 수 있다', '아주 센 자기장이다'], ok: 1,
            yes: '맞았어요. 벌어진 폭이<br>굵기에 묻혔을 수 있어요', yp: '그림은 0.08 T예요. 온도나 가스의 흐름 때문에 굵어질 수도 있어요. 도는 방향을 골라 봐서 두 선이 어긋나 있으면 자기장 때문이에요.',
            why: ['선은 처음부터 굵기가 있어요. 벌어진 폭이 그보다 좁으면 어떻게 보일까요?', '', '아주 세면 두 줄이 굵기보다 멀리 떨어져 또렷이 갈라져요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; m.mem.t0 = 0; }, touch(m) { m.mem.own = 1; },
    draw(g, w, h, m) {
      const {ui, s, small} = m; room(g, w, h, m); const k = JSON.stringify(ui); if (m.mem.was !== k) { m.mem.was = k; m.mem.t0 = m.t; } const t = since(m), px = small ? 13 : 16;
      if (ui.calc) return three(g, m);
      if (ui.back) return back(g, m);
      if (ui.wave) return waves(g, m);
      if (ui.weak) return weak(g, m, ui.weak > 1);
      if (ui.lab) { const f = still ? 1 : key(t % 8, [[0, 0], [.8, 0], [2.8, 1], [7.4, 1], [8, 0]]), R = lab(g, m, {L: 500, f, q: ui.lab < 2 && f > .03, list: trio(500, 2 * f, .75, 1)}); if (ui.lab > 1 && f > .98) { const d = M.delta(500, 2); pen.span(g, R.X(0), R.cy, R.X(d), R.cy, '#fff', small ? 1.6 : 2.6, small ? 3 : 5); pen.chip(g, '23 pm', (R.X(0) + R.X(d)) / 2, R.cy + (small ? 20 : 32), px, {c: WD, W: w}); } if (!small) sub(g, m, R.B, '벌어지는 폭은 크게 늘여 그렸어요'); return; }
      if (ui.ask) { const sx = still ? 0 : key(t % 8, [[0, -.86], [.8, -.86], [3.6, 0], [7.3, 0], [8, -.86]]); sun(g, m, {B: s.B, i: 1, sx, hide: ui.ask < 2 ? clamp((sx + .8) * 4, 0, 1) : 0}); return; }
      if (ui.walk) { const row = still ? 0 : key(t % 9, [[0, -.9], [1, -.9], [5, 0], [8, 0], [9, -.9]]), R = sun(g, m, {B: s.B, i: 1, row}); return R; }
      if (ui.filt) { const pk = still ? 1 : key(t % 9, [[0, 0], [1, 0], [2, 1], [4.2, 1], [5.6, -1], [8, -1], [9, 0]]), R = sun(g, m, {B: s.B, i: 1, row: 0, pk}); pen.chip(g, pk > .7 ? (small ? '시계 반대로 도는 빛만' : '시계 반대로 도는 빛만 지나가요') : pk < -.7 ? (small ? '시계 방향으로 도는 빛만' : '시계 방향으로 도는 빛만 지나가요') : '모든 빛', R.gx + R.gw / 2, R.y + R.H - (small ? 15 : 24), px, {W: w}); return; }
      const own = m.mem.own || ui.aim, row = own || still ? 0 : key(t % 8, [[0, -.8], [.6, -.8], [3, 0], [7.2, 0], [8, -.8]]), R = sun(g, m, {B: s.B, i: s.fe, row}), d = M.width(s.B, s.fe);
      if (ui.aim) { const D = 18.54; for (const z of [-1, 1]) pen.line(g, [[R.X(z * D), R.y + R.H * .36], [R.X(z * D), R.y + R.H * .64]], '#fff', small ? 1.8 : 2.8, [5, 4]); return; }
      if (abs(row) < .02 && d / R.win * R.gw / 2 > 10) spanC(g, m, R.X, d, R.y + R.H * .5, `${num(d, 1)} pm`, 0, small ? 21 : 36);
    },
  };
  Flow.add('X54-05', {parts: [part1, part2]});
})();
