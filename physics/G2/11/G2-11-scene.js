/* G2-11 전자기파의 발생: 흔들리는 전하가 만든 전기력선과 안테나, 두 법칙이 정하는 파면의 속력. 계산은 G2-11-model.js
   전기력선은 헤르츠 쌍극자의 정확한 식으로 그린다. 색은 III1-08 과 같다(전기장 주황, 자기장 파랑) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_11;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, atan2, hypot, sqrt} = Math, RAD = PI / 180, TAU = 2 * PI;
  const EF = C.orange, EFT = C.orangeT, MAG = C.blue, FQ = C.green, WV = C.plum, ANG = '#2b7f86', ROD = '#7b5a2e', POW = C.red, POS = '#d2473a', NEG = '#3b6cc0', GREY = '#76838f', CU = '#c98a4e';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, dash, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, max(.1, r), a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '252,251,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 30, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 90, h);
  };
  const tip = (g, a, b, c, s) => { const t = atan2(b[1] - a[1], b[0] - a[0]); pen.area(g, [[b[0] + cos(t) * s * .6, b[1] + sin(t) * s * .6], [b[0] - cos(t - .75) * s, b[1] - sin(t - .75) * s], [b[0] - cos(t + .75) * s, b[1] - sin(t + .75) * s]], c); };
  const plus = (g, x, y, r, neg) => { pen.dot(g, x, y, r, neg ? NEG : POS); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', max(1, r * .3)); if (!neg) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', max(1, r * .3)); };
  const sky = (g, w, h, m, a = '#ece7f7', b = '#fbf9fe') => { pen.fade(g, 0, 0, w, h, a, b); veil(g, m, h); };

  /* 선이 가득한 그림에서 맨 위 막대의 글씨가 읽히게 */
  const roof = (g, w, m) => { if (!m.A.x0) return; const s = g.createLinearGradient(0, 0, 0, m.A.y0 + 8); s.addColorStop(0, 'rgba(250,249,253,.97)'); s.addColorStop(.72, 'rgba(250,249,253,.93)'); s.addColorStop(1, 'rgba(250,249,253,0)'); g.fillStyle = s; g.fillRect(0, 0, w, m.A.y0 + 8); };

  /* ══ 1. 흔들리는 전하 ══ */
  /* 전하 셋: 멈춤, 고르게 달림, 흔들림. seen 이면 전기력선을 보인다 */
  const three = (g, w, h, m, seen) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 8), W = w - x0 - (small ? 6 : 30), gp = small ? 6 : 14, cw = (W - gp * 2) / 3, y0 = A.y0 + (small ? 0 : 6), H = h - y0 - (small ? 8 : 26), ty = small ? 24 : 40, ch = H - ty, t = still ? 3.3 : m.t, v = small ? 42 : 72, r = small ? 8 : 14;
    sky(g, w, h, m);
    ['멈춘 전하', small ? '고르게 달림' : '고르게 달리는 전하', small ? '흔들림' : '흔들리는 전하'].forEach((n, i) => {
      const x = x0 + i * (cw + gp), cx = x + cw / 2, cy = y0 + ch / 2;
      card(g, x, y0, cw, H); g.save(); g.beginPath(); g.roundRect(x, y0, cw, H, 12); g.clip();
      const R = hypot(cw, ch) * .62, N = 14, P = (a, b) => [cx + a, cy + b];
      if (i === 2) {
        const per = small ? .95 : 1.15, S = M.shake(.24 / (TAU / per), TAU / per), now = S.pos(t) * v;
        if (seen) for (let j = 0; j < N; j++) { const a = (j + .5) / N * TAU, p = [P(0, -now)]; for (let q = 1; q <= 90; q++) { const s = t - R / v * q / 90, k = M.news(a, s, t, S.pos, S.vel); p.push(P(k[1] * v, -k[0] * v)); } pen.line(g, p, EF, small ? 1.6 : 2.6); }
        plus(g, cx, cy - now * (seen ? 1 : 2.4), r);
        if (!seen) for (const s of [-1, 1]) pen.arrow(g, cx + r * 2.1, cy + s * r * .3, cx + r * 2.1, cy + s * r * 2.3, GREY, small ? 2.4 : 4);
      } else {
        const T = 7, u = i ? ((t + 1.5) % T) / T - .5 : 0, X = u * cw * .62;
        if (seen) for (let j = 0; j < N; j++) { const a = (j + .5) / N * TAU; pen.line(g, [P(X, 0), P(X + cos(a) * R * 1.5, sin(a) * R * 1.5)], EF, small ? 1.6 : 2.6); }
        plus(g, cx + X, cy, r); if (i) pen.arrow(g, cx + X + r * 1.4, cy, cx + X + r * (small ? 3.6 : 4.2), cy, GREY, small ? 2.6 : 4.4);
      }
      pen.box(g, x, y0 + ch, cw, ty + 2, 0, 'rgba(255,255,255,.95)'); pen.text(g, n, cx, y0 + ch + ty / 2 - 1, small ? 13 : 16, {halo: 0, w: 600});
      if (seen) pen.chip(g, i === 2 ? (small ? '파동이 나가요' : '물결이 퍼져 나가요') : (small ? '곧은 선 그대로' : '선은 곧은 그대로예요'), cx, y0 + (small ? 14 : 24), small ? 13 : 15, {c: i === 2 ? EFT : C.soft, W: w});
      g.restore();
    });
  };
  /* 갑자기 움직인 전하: 소식이 닿은 곳까지만 새 자리를 가리킨다 */
  const jolt = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, v = small ? 40 : 84, V = .42, T = .55, all = small ? 4.4 : 5, t = still ? 2.1 : (m.t % all) - .7, Q = M.push(V, T), cx = A.x0 + W * (small ? .42 : .42), cy = A.y0 + H * .5, R = hypot(W, H) * .62, now = Q.pos(t) * v, N = 20, P = p => [cx + p[0] * v, cy - p[1] * v];
    sky(g, w, h, m, '#ece9f6');
    if (t > 0) { pen.dot(g, cx, cy, t * v, 'rgba(255,255,255,.75)'); ring(g, cx, cy, t * v, 'rgba(110,100,150,.55)', small ? 1.2 : 2, [6, 6]); }
    for (let j = 0; j < N; j++) {
      const a = (j + .5) / N * TAU, L = (s0, s1, n) => Array.from({length: n + 1}, (_, i) => P(M.news(a, mix(s0, s1, i / n), t, Q.pos, Q.vel)));
      if (t <= 0) { pen.line(g, [[cx, cy], [cx + cos(a) * R, cy - sin(a) * R]], EF, small ? 1.6 : 2.6); continue; }
      const s1 = min(t, T), far = t - R / v;
      if (t > T) pen.line(g, L(t, T, 2), EF, small ? 1.6 : 2.6);
      pen.line(g, L(0, min(0, far), 2), EF, small ? 1.6 : 2.6);
      pen.line(g, L(s1, 0, 14), '#c23a2b', small ? 2.6 : 5);
    }
    veil(g, m, h); roof(g, w, m);
    plus(g, cx + now, cy, small ? 9 : 16);
    if (t > .1) { pen.dot(g, cx, cy, small ? 3 : 5, 'rgba(110,100,150,.45)'); pen.arrow(g, cx + now + (small ? 12 : 22), cy, cx + now + (small ? 28 : 54), cy, GREY, small ? 3 : 5); }
    if (t > .8 || still) {
      pen.chip(g, small ? '안쪽: 지금 자리' : '안쪽: 지금 자리를 가리켜요', A.x0 + W * .98, A.y0 + (small ? 12 : 22), small ? 13 : fs, {al: 'right', c: EFT, W: w});
      pen.chip(g, small ? '바깥: 옛 자리' : '바깥: 아직 옛 자리를 가리켜요', A.x0 + W * .98, h - (small ? 14 : 38), small ? 13 : fs, {al: 'right', c: EFT, W: w});
      pen.chip(g, small ? '꺾인 곳이 파동' : '꺾인 곳이 빛의 속력으로 퍼져요', A.x0 + W * (small ? .02 : .03), h - (small ? 14 : 38), small ? 13 : fs, {al: 'left', c: '#b3301f', W: w});
    } else if (t <= 0) pen.chip(g, '멈춰 있는 전하', cx, cy - (small ? 24 : 40), fs, {W: w});
  };

  /* 헤르츠 쌍극자의 전기력선. k 는 x = 2πr/λ 의 1 이 몇 화소인가 */
  const LV = [.2, .62, 1.3, 2.7], X0 = .6;
  const loops = (g, cx, cy, k, ph, x1, w, a = 1, tips = 1) => {
    g.save(); g.globalAlpha *= a;
    for (const l0 of LV) for (const s of [1, -1]) for (const L of M.lines(l0 * s, ph, X0, x1)) {
      const p = L.p, n = p.length, c = s > 0 ? EF : '#e8a566'; if (n < 2) continue;
      for (const q of [-1, 1]) {
        const up = p.map(([x, t]) => [cx + q * x * sin(t) * k, cy - x * cos(t) * k]), dn = up.map(([x, y]) => [x, 2 * cy - y]);
        if (L.cut) { pen.line(g, up, c, w); pen.line(g, dn, c, w); } else pen.line(g, [...up, ...dn.reverse(), ...(L.open ? [] : [up[0]])], c, w);
        /* 방향: 식의 값이 + 인 고리의 안쪽은 위로, 바깥쪽은 아래로 */
        if (tips && !L.open && p[0][0] > 1.4 && l0 < .3) { const x = cx + q * p[0][0] * k; tip(g, [x, cy + s * 4], [x, cy - s * 4], s > 0 ? EFT : '#c97f36', w * 3); }
        if (tips && !L.cut && p[n - 1][0] > 1.4 && l0 < .3) { const x = cx + q * p[n - 1][0] * k; tip(g, [x, cy - s * 4], [x, cy + s * 4], s > 0 ? EFT : '#c97f36', w * 3); }
      }
    }
    g.restore();
  };
  /* 짧은 안테나: 위아래 끝의 전하가 바뀐다 */
  const stick = (g, x, y, L, ph, small) => {
    const c = cos(ph), n = 3, w = small ? 6 : 11;
    pen.line(g, [[x, y - L], [x, y + L]], '#5c6b79', w); pen.line(g, [[x - w * .2, y - L], [x - w * .2, y + L]], 'rgba(255,255,255,.4)', w * .25);
    pen.box(g, x - w * .8, y - w * .5, w * 1.6, w, 2, '#2f3b47');
    for (const s of [-1, 1]) { const q = c * -s; g.save(); g.globalAlpha = clamp(abs(q) * 1.3, 0, 1); for (let i = 0; i < n; i++) plus(g, x, y + s * (L - i * w * 1.05), (small ? 4.4 : 8), q < 0); g.restore(); }
  };
  const lam = s => M.lam(s.f), SLOWP = 2.6;                          // 100 MHz 의 한 번 흔들림을 2.6초로 늘린다
  const waves = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, H = h - A.y0, k = (small ? 12.5 : 25), cx = A.x0 + W * (small ? .36 : .4), cy = A.y0 + H * (small ? .5 : .49), ph = still ? .9 : m.t * TAU / SLOWP, far = hypot(max(cx - A.x0 + 60, w - cx), H * .55) / k;
    sky(g, w, h, m, '#ebe8f6');
    g.save(); g.beginPath(); g.rect(A.x0 ? A.x0 - 58 : 0, 0, w, h); g.clip(); loops(g, cx, cy, k, ph, far, small ? 1.8 : 3); g.restore(); veil(g, m, h); roof(g, w, m);
    stick(g, cx, cy, k * 1.45, ph, small);
    /* 파장: 같은 쪽을 가리키는 고리 끝에서 다음 고리 끝까지 */
    const z = TAU * k, u0 = (ph % TAU + TAU) % TAU, x1 = cx + k * (u0 + (u0 < 2.2 ? TAU : 0)), y = cy + H * (small ? .41 : .4);
    for (const x of [x1, x1 + z]) pen.line(g, [[x, cy], [x, y + 6]], 'rgba(160,58,148,.6)', 1.6, [5, 5]);
    pen.span(g, x1, y, x1 + z, y, WV, small ? 2.4 : 4, small ? 5 : 8); pen.chip(g, `한 파장 ${num(lam(s), 1)} m`, x1 + z / 2, y - (small ? 14 : 22), fs, {c: WV, W: w});
    if (!small) pen.text(g, '1초에 1억 번을 아주 천천히 늘려 보여 줘요', w - 30, h - 16, 13.5, {al: 'right', c: C.soft, w: 400});
  };
  /* 안테나의 길이 셋: 위아래로 미는 때와 전하가 달리는 때 */
  const rods = (g, w, h, m) => {
    const {A, small, fs, s} = m, x0 = A.x0 + (small ? 6 : 8), W = w - x0 - (small ? 6 : 30), H = h - A.y0, y0 = A.y0 + (small ? 0 : 6), ch = H - (small ? 8 : 26), base = y0 + ch - (small ? 26 : 48), mpx = (ch - (small ? 36 : 74)) / 3.05, L0 = [.75, 1.5, 3], T = 2.4, t = still ? .3 : m.t, u = (t % T) / T, up = u < .5;
    sky(g, w, h, m, '#ece9f6'); card(g, x0, y0, W, ch);
    /* 자 */
    const rx = x0 + (small ? 22 : 40);
    for (let i = 0; i <= 3; i++) { const y = base - i * mpx; pen.line(g, [[rx, y], [x0 + W - (small ? 8 : 20), y]], '#ece9f3', 1.4); pen.text(g, `${i} m`, rx - 2, y - (small ? 7 : 10), small ? 13 : 14, {al: 'center', halo: 0, c: C.soft}); }
    L0.forEach((L, i) => {
      const x = x0 + W * [.27, .54, .82][i], l = L * mpx, q = (t * 3 / T) % (2 * L), pos = q < L ? q : 2 * L - q, dir = q < L, ok = i === 1, agree = dir === up, wd = small ? 7 : 13;
      /* 방송 전파가 미는 방향 */
      pen.line(g, [[x, base], [x, base - l]], ok ? '#b8863f' : '#a9b3bd', wd); pen.line(g, [[x - wd * .22, base], [x - wd * .22, base - l]], 'rgba(255,255,255,.45)', wd * .25);
      const y = base - clamp(pos * mpx, wd * .5, l - wd * .5), n = ok ? 5 : 2;
      if (ok) { const s = g.createRadialGradient(x, y, 1, x, y, small ? 20 : 40); s.addColorStop(0, 'rgba(217,100,12,.45)'); s.addColorStop(1, 'rgba(217,100,12,0)'); pen.dot(g, x, y, small ? 20 : 40, s); }
      for (let j = 0; j < n; j++) plus(g, x + ((j % 3) - (n > 2 ? 1 : .5)) * wd * .62, y + (dir ? 1 : -1) * floor(j / 3) * wd * .8, small ? 4 : 7.4);
      const ax = x + wd * 1.9, a = small ? 15 : 34; pen.arrow(g, ax, base - l / 2 + (up ? a : -a) * .5, ax, base - l / 2 - (up ? a : -a) * .5, agree ? FQ : POW, small ? 3.4 : 6);
      if (!small) pen.text(g, agree ? '도와요' : '막아요', ax + 13, base - l / 2, 15, {al: 'left', halo: 0, c: agree ? FQ : POW, w: 600});
      pen.text(g, `${trim(L, 2)} m`, x, base + (small ? 13 : 23), fs + (small ? 0 : 2), {halo: 0, w: 600, c: ok ? ROD : C.soft});
    });
    pen.chip(g, small ? `파장 ${num(lam(s), 1)} m` : `방송 전파의 파장 ${num(lam(s), 1)} m`, x0 + W * (small ? .36 : .33), y0 + (small ? 13 : 26), fs, {c: WV, W: w});
  };

  /* 세기의 모양: 세로축으로 돌린 sin²θ. 도넛 */
  const donut = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, H = h - A.y0, R = min(W * .36, H * .5), cx = A.x0 + W * .45, cy = A.y0 + H * (small ? .62 : .61), e = 24 * RAD, spin = still ? .3 : m.t * .25;
    sky(g, w, h, m, '#ece9f6');
    const P = (t, f, r = M.power(t / RAD)) => { const X = r * sin(t) * cos(f), Y = r * cos(t), Z = r * sin(t) * sin(f); return [cx + X * R, cy - (Y * cos(e) - Z * sin(e)) * R, Z * cos(e) + Y * sin(e)]; };
    const NF = 30, NT = 16, Q = [];
    for (let i = 0; i < NF; i++) for (let j = 0; j < NT; j++) {
      const f = i / NF * TAU + spin % (TAU / NF), t = (.02 + .96 * j / NT) * PI, t2 = (.02 + .96 * (j + 1) / NT) * PI, p = [P(t, f), P(t2, f), P(t2, f + TAU / NF), P(t, f + TAU / NF)], z = (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4;
      const nx = (p[1][0] - p[0][0]) * (p[3][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[3][0] - p[0][0]); Q.push([z, p, M.power((t + t2) / 2 / RAD), nx]);
    }
    Q.sort((a, b) => a[0] - b[0]);
    for (const [z, p, k] of Q) { const l = .5 + .5 * clamp(z * 1.4, -1, 1); pen.area(g, p, `rgba(${round(mix(238, 226, k))},${round(mix(196, 118, k) + 30 * l)},${round(mix(150, 60, k) + 34 * l)},.62)`); pen.line(g, [p[0], p[1]], 'rgba(255,255,255,.45)', .8); pen.line(g, [p[1], p[2]], 'rgba(150,70,20,.18)', .8); }
    /* 안테나와 받는 쪽 */
    const T = s.a * RAD, D = 1.16, q = [cx + sin(T) * R * D, cy - cos(T) * R * D * cos(e)], k = M.power(s.a);
    pen.line(g, [[cx, cy - R * .8], [cx, cy + R * .62]], '#8b97a2', 1.6, [5, 5]);
    stick(g, cx, cy, R * .2, still ? .4 : m.t * 3.4, small);
    pen.line(g, [[cx, cy], q], 'rgba(43,127,134,.65)', small ? 1.6 : 2.4, [6, 5]);
    ring(g, cx, cy, R * .3, ANG, small ? 1.8 : 3, 0, -PI / 2, -PI / 2 + T);
    meter(g, q[0], q[1], small ? .62 : 1.05, k);
    pen.chip(g, `${num(s.a)}°`, cx + sin(T / 2) * R * .46, cy - cos(T / 2) * R * .46 * cos(e), fs, {c: ANG, W: w});
    return {cx, cy, R, e};
  };
  /* 전파의 세기를 재는 기계 */
  const meter = (g, x, y, z, k) => {
    pen.line(g, [[x, y - 20 * z], [x, y - 46 * z]], '#4d5b69', 3 * z);
    g.save(); g.shadowColor = 'rgba(30,40,60,.25)'; g.shadowBlur = 8; pen.box(g, x - 25 * z, y - 22 * z, 50 * z, 44 * z, 7 * z, '#4d5b69'); g.restore();
    pen.box(g, x - 20 * z, y - 17 * z, 40 * z, 25 * z, 3 * z, '#fff'); const a = -PI * .82 + PI * .64 * k; ring(g, x, y + 5 * z, 17 * z, '#c9d2da', 2 * z, 0, -PI * .82, -PI * .18); pen.line(g, [[x, y + 5 * z], [x + cos(a) * 17 * z, y + 5 * z + sin(a) * 17 * z]], POW, 2.4 * z); pen.dot(g, x, y + 5 * z, 2.6 * z, '#4d5b69');
    for (let i = 0; i < 4; i++) pen.box(g, x + (-18 + i * 10) * z, y + 12 * z, 7 * z, 6 * z, 1.5, k > (i + .5) / 4 ? '#7ddb95' : '#33404c');
  };
  /* 방송국 언덕 */
  const town = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, gy = h - (small ? 26 : 62), x = A.x0 + W * .36, z = small ? .52 : 1, top = gy - (small ? 84 : 176), X = q => A.x0 + W * q;
    pen.fade(g, 0, 0, w, h, '#dfe7f7', '#f9f8fb');
    pen.area(g, [[A.x0 - 60, h], [A.x0 - 60, gy + 14 * z], [X(.12), gy - 16 * z], [X(.27), gy - 52 * z], [X(.46), gy - 52 * z], [X(.62), gy - 6 * z], [w, gy + 6 * z], [w, h]], '#b9cfa6'); pen.area(g, [[A.x0 - 60, h], [X(.2), gy + 26 * z], [X(.6), gy + 18 * z], [w, gy + 30 * z], [w, h]], '#a3bf90');
    /* 철탑과 안테나 */
    const b = gy - 50 * z; for (const s of [-1, 1]) pen.line(g, [[x + s * 22 * z, b], [x + s * 5 * z, top + 22 * z]], '#8a97a5', 3.4 * z); for (let i = 0; i < 5; i++) { const u = i / 5, v = (i + 1) / 5, y1 = mix(b, top + 22 * z, u), y2 = mix(b, top + 22 * z, v), r1 = mix(22, 5, u) * z, r2 = mix(22, 5, v) * z; pen.line(g, [[x - r1, y1], [x + r2, y2]], '#a3aebb', 2 * z); pen.line(g, [[x + r1, y1], [x - r2, y2]], '#a3aebb', 2 * z); }
    const L = 26 * z, t = still ? .8 : m.t; pen.line(g, [[x, top - L], [x, top + L]], ROD, 7 * z); 
    /* 세기에 맞춘 물결: 옆으로 진하고 위로 옅다 */
    for (let i = 0; i < 6; i++) { const r = ((t * .34 + i / 6) % 1) * W * .62 + 30 * z, a = 1 - r / (W * .66); for (let j = 0; j < 32; j++) { const D = (PI + .5) / 32, f = -PI - .25 + j * D, k = cos(f + D / 2) ** 2; if (k * a > .03) ring(g, x, top, r, `rgba(217,100,12,${.8 * k * a})`, (small ? 1.8 : 3.4), 0, f, f + D + .004); } }
    veil(g, m, h); roof(g, w, m);
    /* 집과 헬리콥터 */
    const hx = X(.83), hy = gy + 4 * z, S = small ? .62 : 1.15; pen.box(g, hx - 34 * S, hy - 44 * S, 68 * S, 44 * S, 2, '#fbf3e4'); pen.area(g, [[hx - 42 * S, hy - 42 * S], [hx, hy - 74 * S], [hx + 42 * S, hy - 42 * S]], '#c9684a'); pen.box(g, hx - 8 * S, hy - 24 * S, 16 * S, 24 * S, 1, '#8a6a46'); for (const q of [-24, 14]) pen.box(g, hx + q * S, hy - 33 * S, 11 * S, 11 * S, 1, '#a9d3ec'); pen.line(g, [[hx + 26 * S, hy - 52 * S], [hx + 26 * S, hy - 92 * S]], '#5a6673', 2.4 * S);
    const bird = (px, py, q) => { oval(g, px, py, 24 * q, 13 * q, '#5a7fb8'); oval(g, px - 9 * q, py - 2 * q, 11 * q, 8 * q, '#cfe6f5'); pen.line(g, [[px + 18 * q, py - 2 * q], [px + 50 * q, py - 6 * q]], '#5a7fb8', 6 * q); pen.line(g, [[px + 50 * q, py - 16 * q], [px + 50 * q, py + 3 * q]], '#3d5a80', 3 * q); const f = still ? 1 : cos(m.t * 16); pen.line(g, [[px, py - 12 * q], [px, py - 19 * q]], '#3d4a57', 3 * q); pen.line(g, [[px - 40 * q * f, py - 19 * q], [px + 40 * q * f, py - 19 * q]], 'rgba(60,75,90,.7)', 3 * q); pen.line(g, [[px - 18 * q, py + 17 * q], [px + 16 * q, py + 17 * q]], '#3d4a57', 2.4 * q); };
    const d = small ? 62 : 176, y45 = top - d * .8; bird(x, A.y0 + (small ? 22 : 46), small ? .5 : .95); bird(x + (top - (A.y0 + (small ? 26 : 74))) * 1, A.y0 + (small ? 26 : 74), small ? .5 : .95);
    pen.chip(g, '세기 0', x - (small ? 16 : 34), A.y0 + (small ? 22 : 46), fs, {al: 'right', c: POW, W: w}); pen.chip(g, small ? '45° 50%' : '45° 방향 50%', x + (top - (A.y0 + (small ? 26 : 74))) + (small ? 28 : 62), A.y0 + (small ? 26 : 74), fs, {al: 'left', c: POW, W: w}); pen.chip(g, small ? '100%' : '옆 방향 100%', hx, hy - 92 * S - (small ? 8 : 14), fs, {c: POW, W: w});
    pen.chip(g, small ? '1.5 m' : '안테나 1.5 m', x - (small ? 8 : 16), top + (small ? 2 : 4), fs, {al: 'right', c: ROD, W: w});
  };
  /* 바꿔 보기: 전기력선과 받는 기계, 사람과 견준 안테나 */
  const freeGeo = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0; return {W, H, cx: A.x0 + W * (small ? .47 : .47), cy: A.y0 + H * .53, R: min(H * .33, W * .3)}; };
  const lab = (g, w, h, m) => {
    const {A, small, fs, s} = m, {W, H, cx, cy, R} = freeGeo(m), k = (small ? 13 : 27) * 100 / s.f, ph = still ? .9 : m.mem.ph || 0, far = min(60, hypot(max(cx - A.x0 + 60, w - cx), H * .56) / k);
    sky(g, w, h, m, '#ebe8f6');
    loops(g, cx, cy, k, ph, far, small ? 1.4 : 2.2, .6, 0); veil(g, m, h); roof(g, w, m);
    stick(g, cx, cy, max(small ? 9 : 18, k * 1.2), ph, small);
    const T = s.a * RAD, d = [sin(T), -cos(T)], q = [cx + d[0] * R, cy + d[1] * R], e = M.amp(s.a) * -cos(R / k - ph) * (small ? 22 : 46), nx = [-d[1], d[0]];
    pen.line(g, [[cx, cy], q], 'rgba(43,127,134,.7)', small ? 1.6 : 2.4, [6, 5]); ring(g, cx, cy, R * .34, ANG, small ? 1.8 : 3, 0, -PI / 2, -PI / 2 + T);
    /* 받는 자리의 전기장: 시선에 수직 */
    const amp = M.amp(s.a) * (small ? 22 : 46); pen.line(g, [[q[0] - nx[0] * amp, q[1] - nx[1] * amp], [q[0] + nx[0] * amp, q[1] + nx[1] * amp]], 'rgba(179,79,5,.3)', small ? 4 : 8);
    pen.arrow(g, q[0], q[1], q[0] + nx[0] * e, q[1] + nx[1] * e, EFT, small ? 4 : 7);
    meter(g, cx + d[0] * (R + (small ? 26 : 48)), cy + d[1] * (R + (small ? 26 : 48)) + (small ? 4 : 0), small ? .56 : .95, M.power(s.a));
    /* 사람과 안테나 */
    const cw = small ? 82 : 158, ch = small ? 118 : 216, x = w - cw - (small ? 5 : 26), y = A.y0 + (small ? 0 : 6), u = (ch - (small ? 30 : 52)) / 3.05, b = y + ch - (small ? 20 : 34), L = M.half(s.f);
    card(g, x, y, cw, ch, 10); pen.line(g, [[x + 8, b], [x + cw - 8, b]], '#b9b3c9', 1.6);
    const px = x + cw * .3; pen.dot(g, px, b - 1.55 * u, .14 * u, '#f1c7a1'); pen.box(g, px - .2 * u, b - 1.38 * u, .4 * u, .62 * u, .1 * u, '#5b7fb5'); pen.box(g, px - .17 * u, b - .8 * u, .15 * u, .8 * u, .05 * u, '#3d4a63'); pen.box(g, px + .02 * u, b - .8 * u, .15 * u, .8 * u, .05 * u, '#3d4a63'); g.beginPath(); g.arc(px, b - 1.58 * u, .145 * u, PI, 0); g.fillStyle = '#4a3324'; g.fill();
    pen.line(g, [[x + cw * .68, b], [x + cw * .68, b - L * u]], ROD, small ? 5 : 9); pen.box(g, x + cw * .68 - (small ? 4 : 7), b - L * u / 2 - (small ? 2 : 4), small ? 8 : 14, small ? 4 : 8, 1.5, '#2f3b47');
    pen.text(g, `${trim(L, 2)} m`, x + cw * .5, b + (small ? 10 : 18), small ? 13 : 16, {halo: 0, c: ROD, w: 600});
  };
  /* 스위치와 라디오 */
  const click = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, z = small ? .56 : clamp(W / 760, .85, 1.1), y = A.y0 + H * .74, done = ui.dc === 2, T = 3.6, t = still ? .2 : m.t % T, on = done ? t < T / 2 : 1, edge = done ? (t < T / 2 ? t : t - T / 2) : 9, hit = edge > .25 && edge < .75;
    pen.fade(g, 0, 0, w, h, '#ece9f6', '#fbfafe'); pen.fade(g, 0, y, w, h - y, '#e2d5c0', '#d4c3a5'); veil(g, m, h);
    const x0 = A.x0 + W * (small ? .06 : .08), x1 = A.x0 + W * .56, top = y - 150 * z, X = A.x0 + W * .82;
    /* 전지 · 스위치 · 전구 */
    pen.line(g, [[x0 + 50 * z, y - 16 * z], [x0, y - 16 * z], [x0, top], [x1, top], [x1, y - 16 * z], [x0 + 118 * z, y - 16 * z]], CU, 5 * z);
    pen.box(g, x0 + 46 * z, y - 34 * z, 76 * z, 34 * z, 6 * z, '#3f8f6b'); pen.box(g, x0 + 122 * z, y - 24 * z, 7 * z, 14 * z, 2, '#c4ced6'); pen.text(g, '−', x0 + 60 * z, y - 17 * z, 20 * z, {halo: 0, c: '#fff', w: 600}); pen.text(g, '+', x0 + 108 * z, y - 17 * z, 20 * z, {halo: 0, c: '#fff', w: 600});
    const sx = mix(x0, x1, .42); pen.line(g, [[sx - 22 * z, top], [sx + 22 * z, top]], '#efecf7', 9 * z); pen.line(g, [[sx - 22 * z, top], on ? [sx + 22 * z, top] : [sx + 15 * z, top - 26 * z]], '#c23a2b', 6 * z); for (const s of [-1, 1]) pen.dot(g, sx + s * 22 * z, top, 6 * z, C.ink);
    if (on) for (let i = 0; i < 9; i++) { const P = [[x1, y - 16 * z], [x1, top], [x0, top], [x0, y - 16 * z]], seg = [y - 16 * z - top, x1 - x0, y - 16 * z - top], tot = seg[0] * 2 + seg[1]; let d = ((i / 9 + (still ? 0 : m.t * .09)) % 1) * tot, j = 0; while (j < 2 && d > seg[j]) d -= seg[j++]; const u = d / seg[j]; plus(g, mix(P[j][0], P[j + 1][0], u), mix(P[j][1], P[j + 1][1], u), 6.4 * z); }
    /* 켜고 끄는 순간의 전파 */
    if (done && edge < 1.1) for (let i = 0; i < 2; i++) { const r = edge * 520 * z - i * 22 * z; if (r > 10) ring(g, sx, top, r, `rgba(217,100,12,${.8 * (1 - edge / 1.1)})`, (small ? 2.4 : 4.4), 0, -.5, 1.25); }
    /* 라디오 */
    pen.line(g, [[X + 44 * z, y - 74 * z], [X + 78 * z, y - 170 * z]], '#8b97a2', 3.4 * z); pen.box(g, X - 62 * z, y - 78 * z, 124 * z, 78 * z, 9 * z, '#7a4f33'); pen.box(g, X - 54 * z, y - 70 * z, 60 * z, 62 * z, 5 * z, '#d9b98f'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) pen.dot(g, X - 47 * z + i * 9 * z, y - 62 * z + j * 9.4 * z, 2.2 * z, '#8a6240'); pen.box(g, X + 13 * z, y - 68 * z, 42 * z, 20 * z, 3 * z, '#fff2cf'); pen.line(g, [[X + 30 * z, y - 68 * z], [X + 30 * z, y - 48 * z]], '#c23a2b', 2 * z); pen.dot(g, X + 34 * z, y - 24 * z, 13 * z, '#e8d5b8');
    if (hit || (still && done)) { for (let i = 0; i < 2; i++) ring(g, X - 24 * z, y - 39 * z, (44 + i * 15) * z, C.ink, 3 * z, 0, PI * .8, PI * 1.2); pen.text(g, '지직', X - 24 * z, y - 104 * z, small ? 15 : 24, {w: 600, c: POW}); }
    pen.text(g, on ? '고르게 흐르는 전류' : '끊긴 전류', mix(x0, x1, .5), mix(top, y - 16 * z, .42), fs, {halo: 0, c: C.soft, w: 600});
    pen.text(g, 'AM 라디오', X, y + (small ? 13 : 22), small ? 13 : 16, {halo: 4, w: 600});
  };
  const mhz = v => num(v), pct = v => `${num(v * 100)}`;
  const shake = {
    k: '흔들기', nick: '흔들리는 전하', s: {f: 100, a: 90}, b: {f: 100, a: 90}, act: 'f', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      f: {i: 1, at: [0, 0], n: '1초에 흔드는 횟수', u: 'MHz', min: 50, max: 300, step: 10, x0: 40, c: FQ},
      a: {i: 1, at: [0, 1], n: '안테나를 보는 각', u: '°', min: 0, max: 90, step: 5, x0: 0, c: ANG},
      L: {at: [1, 0], n: '파장', u: 'm', d: 2, fmt: v => trim(v, 2), c: WV, f: lam, lo: () => 0, hi: () => 7, e: s => `3 × 10⁸ m/s ÷ (${tint(FQ, num(s.f))} × 10⁶)`},
      E: {at: [1, 1], n: '전기장', u: '%', c: EF, t: EFT, f: s => M.amp(s.a) * 100, lo: () => 0, hi: () => 110, e: s => `sin ${tint(ANG, num(s.a) + '°')} × 100%`},
      H: {at: [2, 0], n: '알맞은 안테나 길이', u: 'm', d: 2, fmt: v => trim(v, 2), c: ROD, f: s => M.half(s.f), lo: () => 0, hi: () => 3.6, e: s => `½ × ${tint(WV, trim(lam(s), 2) + ' m')}`},
      P: {at: [2, 1], n: '받는 세기', u: '%', c: POW, f: s => M.power(s.a) * 100, lo: () => 0, hi: () => 110, e: s => `(${tint(EFT, trim(M.amp(s.a), 2))})² × 100%`},
    },
    l: [['f', 'L', '빠를수록 짧아요'], ['L', 'H', '절반이 알맞아요'], ['a', 'E', '옆에서 가장 세요'], ['E', 'P', '세기는 제곱']],
    steps: [
      {
        k: '예상', h: '어느 전하가<br>파동을 내보낼까요?', p: '전하 셋이 있어요. 하나는 멈춰 있고, 하나는 고르게 달리고, 하나는 위아래로 흔들려요. 모두 둘레에 전기장이 있어요.',
        show: [], fix: 1, ui: {three: 1}, ask: ['전하면 모두 낸다', '움직이는 둘 다', '흔들리는 것만'],
        a: {h: '흔들리는 전하만<br>물결을 내보내요', show: [], ui: {three: 2}, p: ['전기장은 셋 다 있어요. 그런데 물결이 되어 떠나는 것은 하나뿐이에요.', '고르게 달리는 전하의 전기력선은 곧은 채로 함께 옮겨 가요. 물결이 떠나지 않아요.', '맞아요. 고르게 달리는 전하의 전기력선은 곧은 채로 함께 옮겨 가요.']},
        go: '왜 흔들려야 할까요?',
      },
      {
        k: '꺾임', h: '빠르기가 바뀌면<br>전기력선이 꺾여요', p: '전하가 갑자기 움직여도 그 소식은 빛의 속력으로만 퍼져요. 안쪽 선은 지금 자리를, 바깥 선은 옛 자리를 가리켜서 사이가 꺾여요. 멀어지는 이 꺾임이 <b>전자기파</b>예요.',
        s: {f: 100, a: 90}, show: [], lit: ['f'], fix: 1, ui: {jolt: 1},
      },
      {
        k: '고리', h: '계속 흔들면 전기력선이<br>고리가 되어 떠나요', p: '안테나의 위아래 전하가 바뀔 때마다 전기력선이 끊겨 고리로 닫혀요. 고리는 빛의 속력으로 나아가요. 한 번 흔드는 동안 간 거리가 한 <b>파장</b>이에요.',
        s: {f: 100, a: 90}, show: ['L'], lit: ['f', 'L'], fix: 1, ui: {wave: 1},
      },
      {
        k: '길이', h: '안테나는 파장의 절반일 때<br>가장 크게 출렁여요', p: '전파는 안테나 속 전하를 위아래로 번갈아 밀어요. 길이가 파장의 절반이면 전하가 끝에 닿을 때마다 미는 방향도 바뀌어요. 그네를 때맞춰 미는 것과 같아요.',
        s: {f: 100, a: 90}, show: ['L', 'H'], lit: ['L', 'H'], fix: 1, ui: {rods: 1},
      },
      {
        k: '방향', h: '옆으로 가장 세고<br>위아래로는 나오지 않아요', p: '안테나 끝에서 바라보면 전하가 옆으로 움직이지 않아요. 그래서 선도 꺾이지 않아요. 방향마다 세기만큼 거리를 두어 그리면 <b>도넛</b> 모양이에요.',
        s: {f: 100, a: 90}, b: {f: 100, a: 90}, act: 'a', show: ['L', 'H', 'E', 'P'], lit: ['a', 'E', 'P'], fix: 1, ui: {donut: 1, sway: 1},
      },
      {
        k: '합치기', h: '100 MHz 방송이면<br>안테나는 1.5 m예요', p: '3 × 10⁸ ÷ 10⁸ = 3 m, 그 절반은 1.5 m예요. 세워 둔 안테나는 옆에 있는 마을로 가장 세게 보내요. 45° 위에서는 전기장이 0.71배, 세기는 절반이에요.',
        s: {f: 100, a: 45}, b: {f: 100, a: 90}, act: 'a', fix: 1, ui: {town: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.a < 3 ? '안테나 끝에서 보면<br>전파가 오지 않아요' : `${num(s.f)} MHz면 ${trim(M.half(s.f), 2)} m,<br>${num(s.a)}°에서는 ${num(M.power(s.a) * 100)}%예요`), p: '청록색 손잡이를 끌어 받는 자리를 옮겨 보세요. 빨리 흔들면 고리가 촘촘해지고 안테나는 짧아져요. <b>c = fλ, 세기 ∝ sin²θ</b>',
        s: {f: 150, a: 60}, b: {f: 100, a: 90}, ui: {lab: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '길이가 1 m인 안테나에 맞는<br>진동수를 찾아 보세요', p: '전파는 1초에 3 × 10⁸ m를 가요. 안테나의 길이가 파장의 절반이 되어야 해요.',
            s: {f: 100, a: 90}, b: {f: 100, a: 90}, show: [], fix: ['a'], ui: {tune: 1}, btn: '전파 보내기', throw: m => { m.ui.sent = 1; return 2; }, after: {sent: 2},
            ok: m => m.s.f === 150, yes: '맞았어요. 150 MHz예요', yp: '파장은 1 m의 2배인 2 m여야 해요. 3 × 10⁸ ÷ 2 = 1.5 × 10⁸ Hz, 곧 150 MHz예요.',
            no: m => { m.ui.sent = 0; return `파장이 ${trim(lam(m.s), 2)} m라서 ${trim(M.half(m.s.f), 2)} m 안테나에 맞아요. ${m.s.f < 150 ? '더 빨리' : '더 천천히'} 흔들어 보세요.`; },
          },
          {
            h: '안테나 축에서 30° 방향의<br>세기는 옆의 몇 배일까요?', p: '옆(90°)에서 받는 세기를 1이라고 해요. sin 30° = 0.5예요.',
            s: {f: 100, a: 30}, b: {f: 100, a: 90}, act: 'a', show: [], fix: 1, ui: {donut: 1, mask: 1}, after: {mask: 0}, ask: ['3분의 1', '절반', '4분의 1'], ok: 2,
            yes: '맞았어요. 4분의 1이에요', yp: '전기장이 sin 30°인 0.5배이고, 세기는 전기장의 제곱에 비례해요. 0.5 × 0.5 = 0.25배예요.',
            why: ['30°가 90°의 3분의 1이라고 세기도 그런 것은 아니에요. sin 30°를 써 보세요.', '전기장이 절반인 것은 맞아요. 세기는 전기장을 두 번 곱해요.', ''],
          },
          {
            h: '전지에 이은 도선에서도<br>전파가 나올까요?', p: '전지를 이으면 전하가 한쪽으로 고르게 흘러요. 옆에는 AM 라디오를 켜 두었어요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {dc: 1}, after: {dc: 2}, then: m => { m.t = 0; }, ask: ['계속 나온다', '켜고 끌 때만 나온다', '절대 나오지 않는다'], ok: 1,
            yes: '맞았어요. 켜고 끌 때만 나와요', yp: '고르게 흐르는 동안에는 선이 꺾이지 않아요. 스위치를 켜고 끄는 순간에는 전하의 빠르기가 바뀌어 전파가 나가요. 그때 라디오에서 「지직」 소리가 나요.',
            why: ['고르게 달리는 전하의 전기력선은 어떤 모양이었나요?', '', '전류가 흐르기 시작하는 순간을 생각해 보세요. 전하의 빠르기는 그대로일까요?'],
          },
        ],
      },
    ],
    tick(m, e) {
      m.mem.ph = (m.mem.ph || 0) + e * TAU / SLOWP * m.s.f / 100;
      if (m.ui.sway && !m.tw) { const t = still ? 3.4 : m.t % 9, a = round(90 * (.5 + .5 * cos(PI * clamp((t - .8) / 3.6, 0, 1))) + 90 * (.5 - .5 * cos(PI * clamp((t - 5) / 3.6, 0, 1)))); if (abs(a - m.s.a) > 1e-6) { m.s.a = min(90, a); m.dirty = true; } }
    },
    knobs(m) { if (!m.ui.k) return []; const F = freeGeo(m), T = m.s.a * RAD; return [{id: 'a', x: F.cx + sin(T) * F.R, y: F.cy - cos(T) * F.R, r: 38}]; },
    pull(m, id, x, y) { const F = freeGeo(m); m.set({a: clamp(round(atan2(max(0, x - F.cx), F.cy - y) / RAD / 5) * 5, 0, 90)}, 'a'); },
    draw(g, w, h, m) {
      const {ui, small, A, s, fs} = m;
      if (ui.three) return three(g, w, h, m, ui.three === 2);
      if (ui.jolt) return jolt(g, w, h, m);
      if (ui.wave) return waves(g, w, h, m);
      if (ui.rods) return rods(g, w, h, m);
      if (ui.donut) { const D = donut(g, w, h, m); if (ui.mask) { const T = s.a * RAD; pen.chip(g, '세기 ?', D.cx + sin(T) * D.R * 1.16 + (small ? 22 : 40), D.cy - cos(T) * D.R * 1.16 * cos(D.e), fs, {al: 'left', c: POW, W: w}); } return; }
      if (ui.town) return town(g, w, h, m);
      if (ui.dc) return click(g, w, h, m);
      if (ui.tune) return tuneRod(g, w, h, m);
      lab(g, w, h, m);
      for (const k of shake.knobs(m)) pen.knob(g, k.x, k.y, ANG, s.a * RAD, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  /* 1 m 안테나에 전파 보내기 */
  const tuneRod = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, H = h - A.y0, y = A.y0 + H * .5, x = A.x0 + W * .74, L = min(H * .62, 270), k = L, lm = lam(s) * k, ph = m.mem.ph || 0, x0 = A.x0 + W * .1, x1 = x - (small ? 30 : 70), good = 1 / (1 + ((s.f - 150) / 12) ** 2), a = ui.sent ? .12 + .88 * good : 0;
    sky(g, w, h, m, '#ebe8f6');
    /* 파장을 안테나와 같은 눈금으로 */
    const am = small ? 26 : 54; pen.line(g, [[x0, y], [x1, y]], '#cdc6de', 1.6);
    pen.line(g, Array.from({length: 161}, (_, i) => { const X = mix(x0, x1, i / 160); return [X, y - am * sin((X - x0) / lm * TAU - (ui.sent ? ph * 1.6 : 0))]; }), EF, small ? 3 : 5);
    pen.box(g, x - (small ? 4 : 7), y - L / 2, small ? 8 : 14, L, 4, '#b8863f'); pen.box(g, x - (small ? 6 : 11), y - 5, small ? 12 : 22, 10, 2, '#2f3b47');
    pen.span(g, x + (small ? 18 : 36), y - L / 2, x + (small ? 18 : 36), y + L / 2, ROD, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, '1 m', x + (small ? 24 : 48), y, fs, {al: 'left', c: ROD, W: w});
    if (a) { const q = sin(ph * 1.6); for (const S of [-1, 1]) { const n = round(1 + a * 5); g.save(); g.globalAlpha = clamp(abs(q) * 1.4, .15, 1); for (let i = 0; i < n; i++) plus(g, x, y + S * (L / 2 - (small ? 5 : 9) - i * (small ? 9 : 17)), small ? 4.4 : 8, q * S > 0); g.restore(); } if (ui.sent === 2 || good > .5) pen.dot(g, x, y, (small ? 22 : 44) * a, 'rgba(255,196,70,.4)'); }
    pen.chip(g, ui.sent && good < .5 ? '조금만 출렁여요' : ui.sent ? '크게 출렁여요' : '받는 안테나', x, y - L / 2 - (small ? 10 : 24), fs, {c: ui.sent ? (good > .5 ? FQ : POW) : C.ink, W: w});
    pen.text(g, small ? '같은 눈금의 전파' : '안테나와 같은 눈금으로 그린 전파', (x0 + x1) / 2, y + am + (small ? 20 : 34), small ? 13 : 15, {halo: 0, c: C.soft});
  };

  /* ══ 2. 빛의 속력 ══ x 나아가는 쪽, y 위(전기장), z 앞(자기장) */
  const FA = C.blue, MX = C.plum, SPD = C.green;
  const eye = (x, y, z, a, e) => { const c = cos(a), s = sin(a), ce = cos(e), se = sin(e); return p => { const X = p[0] * c + p[2] * s, Z = -p[0] * s + p[2] * c; return [x + X * z, y - (p[1] * ce - Z * se) * z, Z * ce + p[1] * se]; }; };
  const Vv = s => s.v * 1e8, Bf = s => M.byFaraday(s.E, Vv(s)) * 1e6, Bm = s => M.byMaxwell(s.E, Vv(s)) * 1e6, gap = s => abs(Bf(s) - Bm(s)), fit = s => gap(s) < .02 * s.E / 300 + .001;
  /* 두 상수를 잰 실험대 */
  const bench = (g, w, h, m, done) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, y = A.y0 + H * (small ? .86 : .84), z = small ? .56 : clamp(W / 760, .85, 1.08), t = still ? 1 : m.t;
    pen.fade(g, 0, 0, w, y, '#ece8f6', '#faf8fe'); pen.fade(g, 0, y, w, h - y, '#e2d5c0', '#d4c3a5'); veil(g, m, h);
    /* 칠판 */
    const bw = min(W * .84, 520 * (small ? 1 : 1)), bh = small ? 74 : 136, bx = A.x0 + W * .5 - bw / 2, by = A.y0 + (small ? 2 : 8);
    pen.box(g, bx - 6 * z, by - 6 * z, bw + 12 * z, bh + 12 * z, 6 * z, '#a9835a'); pen.box(g, bx, by, bw, bh, 3, '#2f4f46');
    const T = (t, x, yy, px, c = '#f3f6ee') => pen.text(g, t, x, yy, px, {halo: 0, c, w: 500, al: 'left'});
    const px = small ? 14 : 23, L = bx + (small ? 12 : 28), y1 = by + bh * .3, y2 = by + bh * .7;
    const a0 = pen.wide(g, '1 ÷ ', px, 500), a1 = px * .62, a2 = pen.wide(g, 'ε₀ × μ₀', px, 500), X1 = L + a0 + a1 + 3;
    T('1 ÷ ', L, y1, px); T('ε₀ × μ₀', X1, y1, px); T('=', X1 + a2 + px * .5, y1, px); pen.line(g, [[L + a0, y1 + px * .08], [L + a0 + a1 * .3, y1 - px * .02], [L + a0 + a1 * .58, y1 + px * .5], [L + a0 + a1 * .95, y1 - px * .72], [X1 + a2 + 2, y1 - px * .72]], '#f3f6ee', max(1.4, px * .075));
    T(done ? '2.998 × 10⁸ m/s' : '?', X1 + a2 + px * 1.5, y1, px + (small ? 1 : 3), '#ffd97a');
    if (done) { const q = still ? 1 : clamp(m.t / 1.4, 0, 1), X = mix(L, bx + bw - (small ? 14 : 30), q); const s = g.createLinearGradient(L, 0, X, 0); s.addColorStop(0, 'rgba(255,240,170,0)'); s.addColorStop(1, 'rgba(255,240,170,.95)'); g.strokeStyle = s; g.lineWidth = small ? 4 : 7; g.lineCap = 'round'; g.setLineDash([]); g.beginPath(); g.moveTo(L, y2); g.lineTo(X + .1, y2); g.stroke(); pen.dot(g, X, y2, small ? 5 : 9, '#fff6cf'); pen.text(g, '빛의 속력', L + (bw - (small ? 24 : 56)) / 2, y2 - (small ? 0 : 0), px, {c: '#fff', hc: '#2f4f46', halo: 6, w: 600}); }
    else T('두 상수로 만든 수', L, y2, small ? 13 : 17, '#b9cdc4');
    /* 왼쪽: 축전기 */
    const x = A.x0 + W * .24;
    pen.box(g, x - 74 * z, y - 14 * z, 148 * z, 14 * z, 4 * z, '#6d5a48'); for (const s of [-1, 1]) { pen.line(g, [[x + s * 26 * z, y - 14 * z], [x + s * 26 * z, y - 44 * z]], 'rgba(140,185,215,.95)', 9 * z); oval(g, x + s * 26 * z, y - 78 * z, 11 * z, 40 * z, s < 0 ? '#9aa7b4' : '#c0cad4'); oval(g, x + s * 26 * z + 3 * z, y - 78 * z, 9 * z, 37 * z, s < 0 ? '#c0cad4' : '#dbe2e8'); }
    for (const q of [-22, 0, 22]) pen.arrow(g, x - 13 * z, y + (-78 + q) * z, x + 15 * z, y + (-78 + q) * z, EF, 3.4 * z); for (const [s, c] of [[-1, POS], [1, NEG]]) pen.line(g, [[x + s * 32 * z, y - 78 * z], [x + s * 62 * z, y - 78 * z], [x + s * 62 * z, y - 14 * z]], c, 3 * z);
    /* 오른쪽: 나란한 두 도선 */
    const X = A.x0 + W * .76, sep = 34 * z + sin(t * 1.6) * 2.5 * z; pen.box(g, X - 82 * z, y - 14 * z, 164 * z, 14 * z, 4 * z, '#6d5a48'); for (const s of [-1, 1]) { pen.line(g, [[X + s * 70 * z, y - 14 * z], [X + s * 70 * z, y - 116 * z]], '#8b97a2', 6 * z); } pen.line(g, [[X - 70 * z, y - 112 * z], [X + 70 * z, y - 112 * z]], '#8b97a2', 6 * z);
    for (const s of [-1, 1]) { const cx = X + s * sep; pen.line(g, [[X + s * 44 * z, y - 110 * z], [cx, y - 96 * z]], '#b9a184', 2 * z); pen.line(g, [[cx, y - 96 * z], [cx, y - 26 * z]], CU, 7 * z); pen.arrow(g, cx, y - 40 * z, cx, y - 86 * z, POS, 3.4 * z); pen.arrow(g, cx - s * 6 * z, y - 58 * z, cx - s * 25 * z, y - 58 * z, MAG, 4 * z); }
    const f = small ? 13 : 16; pen.text(g, small ? 'ε₀ = 8.85 × 10⁻¹²' : '전기 실험: ε₀ = 8.85 × 10⁻¹²', x, y + (small ? 13 : 26), f, {halo: 3, c: EFT, w: 600}); pen.text(g, small ? 'μ₀ = 1.26 × 10⁻⁶' : '자기 실험: μ₀ = 1.26 × 10⁻⁶', X, y + (small ? 13 : 26), f, {halo: 3, c: MAG, w: 600});
  };
  /* 나아가는 파면과 네모. kind 1 세로 네모(패러데이), 2 누운 네모(맥스웰) */
  const plane = (g, w, h, m, kind) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, z = min(W / 5.6, H / 3.2), V = eye(A.x0 + W * (small ? .14 : .13), A.y0 + H * (small ? .36 : .345), z, -27 * RAD, 24 * RAD), LX = 5.2, HH = .78, r0 = 1.75, r1 = 3.75, T = 4.2, u = still ? .62 : (m.t % T) / T, f = .5 + 4.3 * clamp(u * 1.12, 0, 1), P = (...a) => V(a);
    sky(g, w, h, m, '#ebe8f6');
    const S = .95, sheet = [P(f, -S, -S), P(f, S, -S), P(f, S, S), P(f, -S, S)];
    pen.arrow(g, ...P(-.1, 0, 0).slice(0, 2), ...P(LX, 0, 0).slice(0, 2), '#8f98a8', small ? 1.6 : 2.6);
    const xs = []; for (let x = .15; x < f - .05; x += .42) xs.push(x);
    const E = (x, zz, c = EF, k = 1) => { const a = P(x, 0, zz), b = P(x, HH * k, zz); pen.arrow(g, a[0], a[1], b[0], b[1], c, small ? 2 : 3.6); }, B = (x, y, c = MAG, k = 1) => { const a = P(x, y, 0), b = P(x, y, HH * k); pen.arrow(g, a[0], a[1], b[0], b[1], c, small ? 2 : 3.6); };
    const lit = clamp(f, r0, r1), rc = kind === 1 ? [[r0, -.62, 0], [r1, -.62, 0], [r1, .62, 0], [r0, .62, 0]] : [[r0, 0, -.62], [r1, 0, -.62], [r1, 0, .62], [r0, 0, .62]], cov = rc.map(p => [min(p[0], lit), p[1], p[2]]), q = a => a.map(p => V(p));
    if (kind === 1) {
      /* 세로 네모를 뚫고 나오는 자기장 */
      for (const x of xs) if (x < r0 - .1 || x > r1 + .1) { g.save(); g.globalAlpha = .45; E(x, 0); B(x, 0); g.restore(); }
      pen.area(g, q(cov), 'rgba(35,96,196,.26)');
      pen.line(g, q([...rc, rc[0]]), C.ink, small ? 2 : 3.4);
      for (const x of xs) if (x > r0 + .06 && x < r1 - .06) for (const y of [-.38, 0, .38]) B(x, y, MAG, .62);
      if (f > r0) { const a = P(r0, -.62, 0), b = P(r0, .62, 0); pen.arrow(g, a[0], a[1], b[0], b[1], EF, small ? 5 : 9); }
    } else {
      pen.area(g, q(cov), 'rgba(217,100,12,.24)');
      for (const x of xs) if (x < r0 - .1 || x > r1 + .1) { g.save(); g.globalAlpha = .45; E(x, 0); B(x, 0); g.restore(); }
      pen.line(g, q([...rc, rc[0]]), C.ink, small ? 2 : 3.4);
      for (const zz of [-.4, 0, .4]) for (const x of xs) if (x > r0 + .06 && x < r1 - .06) E(x, zz, EF, .72);
      if (f > r0) { const a = P(r0, 0, -.62), b = P(r0, 0, .62); pen.arrow(g, a[0], a[1], b[0], b[1], MAG, small ? 5 : 9); }
    }
    pen.area(g, sheet, 'rgba(255,214,120,.3)'); pen.line(g, [...sheet, sheet[0]], 'rgba(190,130,20,.7)', small ? 1.4 : 2.2);
    const e = P(f, .0, 0), a2 = P(f + .55, 0, 0); pen.arrow(g, e[0], e[1], a2[0], a2[1], SPD, small ? 4 : 7);
    pen.chip(g, '파면', sheet[1][0], sheet[1][1] - (small ? 10 : 18), fs, {c: '#8a6410', W: w});
    /* 셈 */
    const cw = small ? 128 : 276, ch = small ? 62 : 122, x = A.x0 + (small ? 5 : 8), y = h - ch - (small ? 6 : 26);
    card(g, x, y, cw, ch, 10);
    const R = kind === 1 ? [['1초에 휩쓴 넓이', '높이 × v', SPD], ['느는 자기선속', 'B × 높이 × v', MAG], ['한 바퀴 전압', 'E × 높이', EFT]] : [['1초에 휩쓴 넓이', '너비 × v', SPD], ['느는 전기 선속', 'E × 너비 × v', EFT], ['한 바퀴 자기장', 'B × 너비', MAG]];
    R.forEach(([n, t, c], i) => { const yy = y + ch * (i + .5) / 3 * .94 + ch * .03; if (!small) pen.text(g, n, x + 16, yy, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? [`넓이 = ${t}`, `선속 = ${t}`, `${kind === 1 ? '전압' : '둘레'} = ${t}`][i] : t, x + cw - (small ? 8 : 16), yy, small ? 13 : 17, {al: 'right', halo: 0, c, w: 600}); });
  };
  /* 두 답을 견주는 양팔 저울과 그래프 */
  const scale = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, H = h - A.y0, a = Bf(s), b = Bm(s), gx0 = A.x0 + W * (small ? .52 : .52), bx = A.x0 + W * .252, top = A.y0 + H * (small ? .2 : .2), arm = min(W * .155, small ? 60 : 134), th = clamp((b - a) / (a + b) * .62, -.36, .36), base = h - (small ? 20 : 48), ok = fit(s), k = (small ? 26 : 52) * 300 / 300;
    pen.fade(g, 0, 0, w, h, '#ebe8f6', '#fbf9fe'); pen.fade(g, 0, base, w, h - base, '#e2d5c0', '#d4c3a5'); veil(g, m, h);
    pen.box(g, bx - (small ? 30 : 58), base - (small ? 7 : 13), small ? 60 : 116, small ? 9 : 16, 4, '#7b5a2e'); pen.line(g, [[bx, base - 6], [bx, top]], '#b98a3e', small ? 6 : 11); pen.dot(g, bx, top, small ? 6 : 11, '#8a6428');
    const E1 = [bx - cos(th) * arm, top - sin(th) * arm], E2 = [bx + cos(th) * arm, top + sin(th) * arm]; pen.line(g, [E1, E2], '#b98a3e', small ? 5 : 9); pen.dot(g, bx, top, small ? 3 : 5, '#f3dba8');
    /* 바늘 */
    pen.line(g, [[bx, top], [bx - sin(th) * (small ? -34 : -66), top + cos(th) * (small ? 34 : 66)]], ok ? SPD : POW, small ? 2.4 : 4);
    const pan = (P, v, c, n, up) => {
      const r = small ? 34 : 70, y = P[1] + (small ? 74 : 178), mu = (small ? 20 : 44) * 300 / 300; for (const q of [-1, 1]) pen.line(g, [P, [P[0] + q * r * .9, y]], '#a9885a', small ? 1.2 : 2); oval(g, P[0], y, r, small ? 6 : 12, '#c99f55'); oval(g, P[0], y - (small ? 1.5 : 3), r * .94, small ? 4 : 8, '#efd9a6');
      /* 자기장의 크기만큼 쌓은 추 */
      const hh = min(v * mu, small ? 62 : 150), bw = small ? 26 : 50; pen.box(g, P[0] - bw / 2, y - (small ? 2 : 4) - hh, bw, hh, 4, c); for (let i = 1; i * mu * .25 < hh; i++) pen.line(g, [[P[0] - bw / 2 + 3, y - 4 - i * mu * .25], [P[0] + bw / 2 - 3, y - 4 - i * mu * .25]], 'rgba(255,255,255,.35)', 1);
      /* 네모 표시 */
      const iy = y + (small ? 16 : 34), S = small ? 8 : 15; if (up) pen.line(g, [[P[0] - S * 1.3, iy - S], [P[0] + S * 1.3, iy - S], [P[0] + S * 1.3, iy + S], [P[0] - S * 1.3, iy + S], [P[0] - S * 1.3, iy - S]].map(([x, y]) => [x - (small ? 24 : 54), y]), C.ink, small ? 1.6 : 2.6); else pen.line(g, [[P[0] - S * 1.1, iy + S * .6], [P[0] + S * 1.5, iy + S * .6], [P[0] + S * .9, iy - S * .6], [P[0] - S * 1.7, iy - S * .6], [P[0] - S * 1.1, iy + S * .6]].map(([x, y]) => [x - (small ? 24 : 54), y]), C.ink, small ? 1.6 : 2.6);
      pen.text(g, `${trim(v, 2)} μT`, P[0] - (small ? 8 : 22), iy, small ? 13.5 : 18, {al: 'left', halo: 4, c, w: 600});
    };
    pan(E1, a, FA, '세로 네모', 1); pan(E2, b, MX, '누운 네모', 0);
    if (ok) pen.chip(g, small ? '두 답이 같아요' : '두 네모의 답이 같아요', bx, A.y0 + (small ? 10 : 20), fs, {c: SPD, W: w});
    /* 그래프 */
    const x0 = gx0, gw = w - x0 - (small ? 5 : 30), y0 = A.y0 + (small ? 0 : 6), gh = H - (small ? 8 : 26), l = small ? 22 : 44, bb = small ? 33 : 52, top2 = ui.fixE ? 6.6 : 3.3 * s.E / 300, X = v => x0 + l + (gw - l - (small ? 9 : 22)) * v / 6, Y = q => y0 + gh - bb - (gh - bb - (small ? 28 : 54)) * q / top2;
    card(g, x0, y0, gw, gh); pen.text(g, small ? '자기장 (μT)' : '두 법칙이 말하는 자기장 (μT)', x0 + (small ? 7 : 16), y0 + (small ? 13 : 25), small ? 13 : 16, {al: 'left', halo: 0, w: 600});
    pen.text(g, small ? '속력 (× 10⁸ m/s)' : '파면의 속력 (× 10⁸ m/s)', x0 + gw - (small ? 6 : 16), y0 + gh - (small ? 9 : 14), small ? 12.5 : 15, {al: 'right', halo: 0, w: 600, c: SPD}); for (const v of [1, 2, 3, 4, 5, 6]) if (!small || v % 2 === 0) pen.text(g, `${v}`, X(v), Y(0) + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(top2)], [X(0), Y(0)], [X(6), Y(0)]], '#8b97a2', 1.6);
    const cv = (f, c, E, q) => { const p = []; for (let i = 0; i <= 60; i++) { const v = .5 + 5.5 * i / 60, y = f({v, E}); if (y <= top2) p.push([X(v), Y(y)]); } pen.line(g, p, c, q); };
    if (ui.fixE && s.E !== m.b.E) { cv(Bf, '#c3cbe0', m.b.E, small ? 2 : 3); cv(Bm, '#ddc3da', m.b.E, small ? 2 : 3); }
    cv(Bf, FA, s.E, small ? 2.6 : 4.4); cv(Bm, MX, s.E, small ? 2.6 : 4.4);
    if (!small) { pen.text(g, '세로 네모', X(ui.fixE ? 1.25 : 1.02) + 24, Y(Bf({v: 1.25, E: s.E})), 15, {al: 'left', c: FA, w: 600}); pen.text(g, '누운 네모', X(5.4), Y(Bm({v: 5.4, E: s.E})) - 26, 15, {al: 'right', c: MX, w: 600}); }
    pen.line(g, [[X(s.v), Y(0)], [X(s.v), Y(min(top2, max(a, b)))]], SPD, small ? 1.4 : 2, [5, 4]); for (const [q, c] of [[a, FA], [b, MX]]) if (q <= top2) { pen.dot(g, X(s.v), Y(q), small ? 5 : 9, '#fff'); pen.dot(g, X(s.v), Y(q), small ? 3.6 : 6.6, c); }
    if (ok) ring(g, X(s.v), Y((a + b) / 2), small ? 9 : 17, SPD, small ? 2 : 3.4);
  };
  /* 얇은 파면을 이어 붙인 물결 */
  const slabs = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, H = h - A.y0, z = min(W / 6.1, H / 3.1), V = eye(A.x0 + W * .1, A.y0 + H * (small ? .36 : .38), z, -27 * RAD, 24 * RAD), LX = 5.7, WL = 3.1, T = still ? 7 : m.t, st = o.n ? 0 : T % 10, N = o.n || (st < 3 ? 6 : st < 6 ? 12 : 48), dx = WL / N, sh = (still ? .5 : T * .55) % dx, off = still ? 0 : floor(T * .55 / dx), am = o.am || 1, bm = o.bm || 1;
    sky(g, w, h, m, '#ebe8f6');
    const cells = []; for (let i = -1; i * dx + sh < LX; i++) { const a = max(0, i * dx + sh), b = min(LX, (i + 1) * dx + sh); if (b > a + 1e-4) cells.push([a, b, sin(TAU * ((i - off) + .5) / N)]); }
    const poly = p => p.map(q => V(q)), thin = N > 30;
    const Bs = f => cells.filter(c => (c[2] > 0) === f).forEach(([a, b, k]) => { const p = poly([[a, 0, 0], [b, 0, 0], [b, 0, k * bm], [a, 0, k * bm]]); pen.area(g, p, 'rgba(35,96,196,.3)'); if (!thin) pen.line(g, [...p, p[0]], MAG, small ? 1.3 : 2); });
    Bs(false);
    for (const [a, b, k] of cells) { const p = poly([[a, 0, 0], [b, 0, 0], [b, k * am, 0], [a, k * am, 0]]); pen.area(g, p, 'rgba(217,100,12,.3)'); if (!thin) pen.line(g, [...p, p[0]], EF, small ? 1.3 : 2); }
    Bs(true);
    if (thin) { const mid = f => cells.map(([a, b, k]) => V(f((a + b) / 2, k))); pen.line(g, mid((x, k) => [x, 0, k * bm]), MAG, small ? 2.4 : 4); pen.line(g, mid((x, k) => [x, k * am, 0]), EF, small ? 2.4 : 4); }
    const a = V([-.15, 0, 0]), b = V([LX + .35, 0, 0]); pen.arrow(g, a[0], a[1], b[0], b[1], '#6f7e8b', small ? 1.8 : 3);
    if (!o.n) { pen.chip(g, N > 30 ? '아주 잘게 나누면' : `한 파장을 ${N}조각으로`, A.x0 + W * (small ? .5 : .6), A.y0 + (small ? 12 : 26), fs + (small ? 0 : 2), {c: N > 30 ? SPD : C.ink, W: w}); }
    const P = V([LX * .62, 0, 0]);
    pen.chip(g, o.e || (small ? '전기장' : '전기장 300 V/m'), A.x0 + W * (small ? .98 : .97), A.y0 + (small ? 40 : 76), fs, {al: 'right', c: EFT, W: w}); pen.chip(g, o.b || (small ? '자기장' : '자기장 1 μT'), A.x0 + W * (small ? .02 : .06), h - (small ? 15 : 44), fs, {al: 'left', c: MAG, W: w});
    return {V, z};
  };
  /* 지붕 위 1 m² 에 닿는 햇빛 */
  const sun = (g, w, h, m, k) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, z = small ? .5 : clamp(W / 780, .85, 1.1), t = still ? .3 : m.t, S = [A.x0 + W * .13, A.y0 + H * .16], P = [A.x0 + W * .68, A.y0 + H * .66];
    pen.fade(g, 0, 0, w, h, k < 1 ? '#c9d3e2' : '#c4def5', '#f4f7fb'); veil(g, m, h);
    /* 집 */
    const gy = h - (small ? 14 : 34); pen.fade(g, 0, gy, w, h - gy, '#b5cc9f', '#a3bf90'); veil(g, m, h, k < 1 ? '252,251,254' : '252,251,254');
    pen.area(g, [[P[0] - 120 * z, gy], [P[0] - 120 * z, P[1] + 74 * z], [P[0] + 150 * z, P[1] - 30 * z], [P[0] + 150 * z, gy]], '#f6ecdb'); pen.area(g, [[P[0] - 150 * z, P[1] + 94 * z], [P[0] + 176 * z, P[1] - 44 * z], [P[0] + 176 * z, P[1] - 24 * z], [P[0] - 150 * z, P[1] + 114 * z]], '#b5604a'); pen.box(g, P[0] + 40 * z, P[1] + 60 * z, 46 * z, 44 * z, 3, '#a9d3ec');
    /* 빛기둥 */
    const d = [P[0] - S[0], P[1] - S[1]], L = hypot(...d), u = [d[0] / L, d[1] / L], n = [-u[1], u[0]], hw = 46 * z, Q = (a, b) => [S[0] + u[0] * a + n[0] * b, S[1] + u[1] * a + n[1] * b], a = k < 1 ? .3 : .62;
    pen.area(g, [Q(0, -hw), Q(L, -hw), Q(L, hw), Q(0, hw)], `rgba(255,224,110,${a})`);
    const lm = 62 * z, amp = hw * .8 * (ui.half ? .5 : k < 1 ? .8 : 1); pen.line(g, Array.from({length: 161}, (_, i) => { const x = L * i / 160; return Q(x, amp * sin((x / lm - t * .9) * TAU)); }), EF, small ? 2.4 : 4); pen.line(g, Array.from({length: 161}, (_, i) => { const x = L * i / 160; return Q(x, amp * .42 * sin((x / lm - t * .9) * TAU)); }), MAG, small ? 1.8 : 3);
    const G = g.createRadialGradient(S[0], S[1], 4, S[0], S[1], 92 * z); G.addColorStop(0, '#fff'); G.addColorStop(.4, '#ffe27a'); G.addColorStop(1, 'rgba(255,214,90,0)'); pen.dot(g, S[0], S[1], 92 * z, G); pen.dot(g, S[0], S[1], 38 * z, '#ffd64d');
    /* 1 m² 판 */
    const c = [Q(L, -hw - 4), Q(L, hw + 4)], T = [u[0] * 12 * z, u[1] * 12 * z]; pen.area(g, [c[0], c[1], [c[1][0] + T[0], c[1][1] + T[1]], [c[0][0] + T[0], c[0][1] + T[1]]], '#274a7e'); pen.line(g, c, '#8db5e6', 3 * z);
    if (k < 1) for (const [x, y, r] of [[.3, .2, 1], [.42, .33, .8], [.24, .36, .85]]) { const X = A.x0 + W * x, Y = A.y0 + H * y; for (const [a, b, q] of [[-34, 4, 24], [-8, -8, 32], [24, 0, 27], [44, 8, 18]]) pen.dot(g, X + a * z * r, Y + b * z * r, q * z * r, 'rgba(236,240,246,.94)'); }
    /* 기둥의 길이 */
    if (k === 1) { const p = Q(L * .16, -hw - 16 * z), q = Q(L * .95, -hw - 16 * z); pen.span(g, ...p, ...q, SPD, small ? 2 : 3.4, small ? 4 : 7); pen.chip(g, small ? '30만 km' : '1초 동안 닿는 빛: 30만 km', (p[0] + q[0]) / 2 + 26 * z, (p[1] + q[1]) / 2 - 18 * z, small ? 13 : 15, {al: 'left', c: SPD, W: w}); }
    pen.chip(g, k < 1 ? (small ? '세기 4분의 1' : '1초에 250 J') : (small ? '1초 1000 J' : '1 m²에 1초마다 약 1000 J'), P[0] + 30 * z, P[1] + (small ? 34 : 40) * z, fs, {al: small ? 'center' : 'left', c: '#8a6410', W: w});
    const y = h - (small ? 16 : 42); if (!ui.mask) { pen.chip(g, `${small ? '' : '전기장 '}약 ${num(M.peakE(1000 * (ui.half ? .25 : 1)) / 10) * 10 - (ui.half ? -0 : 0)} V/m`.replace('430', '435'), A.x0 + (small ? 6 : 20), y - (small ? 28 : 46), fs + (small ? 0 : 1), {al: 'left', c: EFT, W: w}); pen.chip(g, `${small ? '' : '자기장 '}약 ${trim(M.peakE(1000 * (ui.half ? .25 : 1)) / M.C0 * 1e6)} μT`, A.x0 + (small ? 6 : 20), y, fs + (small ? 0 : 1), {al: 'left', c: MAG, W: w}); }
  };
  const light = {
    k: '빛의 속력', nick: '빛의 속력', s: {v: 1.5, E: 300}, b: {v: 1.5, E: 300}, act: 'v', cols: '1.05fr 1.25fr 1.15fr',
    n: {
      v: {i: 1, at: [0, 0], n: '파면의 속력', u: '× 10⁸ m/s', d: 1, min: 1, max: 6, step: .1, x0: 1, c: SPD},
      E: {i: 1, at: [0, 1], n: '전기장', u: 'V/m', min: 100, max: 900, step: 50, x0: 0, c: EF, t: EFT},
      F: {at: [1, 0], n: '세로 네모의 자기장', u: 'μT', d: 2, fmt: v => trim(v, 2), c: FA, f: Bf, lo: () => 0, e: s => `${tint(EFT, num(s.E))} ÷ (${tint(SPD, num(s.v, 1))} × 10⁸)`},
      X: {at: [1, 1], n: '누운 네모의 자기장', u: 'μT', d: 2, fmt: v => trim(v, 2), c: MX, f: Bm, lo: () => 0, e: s => `μ₀ε₀ × ${tint(EFT, num(s.E))} × ${tint(SPD, num(s.v, 1))} × 10⁸`},
      D: {at: [2, .5], n: '두 답의 차이', u: 'μT', d: 2, fmt: (v, s) => (s && fit(s) ? '0' : trim(v, 2)), c: POW, col: s => (fit(s) ? SPD : POW), f: gap, lo: () => 0, tag: s => (fit(s) ? '함께 맞아요' : ''), e: s => { const a = Bf(s), b = Bm(s), p = tint(FA, trim(a, 2)), q = tint(MX, trim(b, 2)); return a >= b ? `${p} − ${q}` : `${q} − ${p}`; }},
    },
    l: [['v', 'F', '빠를수록 작아도 돼요'], ['E', 'F'], ['E', 'X'], ['v', 'X'], ['F', 'D', '같아야 해요'], ['X', 'D']],
    steps: [
      {
        k: '예상', h: '전기 상수와 자기 상수로 만든<br>이 수는 무엇일까요?', p: 'ε₀은 축전기로, μ₀은 나란한 두 도선의 힘으로 잰 값이에요. 빛은 전혀 쓰지 않았어요. 두 수를 곱해 제곱근을 씌우고 1을 나눴어요.',
        show: [], fix: 1, ui: {bench: 1}, ask: ['아무 뜻 없는 수', '소리의 속력', '빛의 속력'],
        a: {h: '1초에 약 3억 m,<br>빛의 속력이에요', show: [], ui: {bench: 2}, p: ['그럴 것 같지만 이미 알던 값과 꼭 같았어요. 우연이 아니에요.', '소리는 1초에 약 340 m를 가요. 이 수는 그보다 약 88만 배 커요.', '맞아요. 맥스웰도 이것을 보고 빛이 전기와 자기의 파동이라고 생각했어요.']},
        go: '왜 이 속력일까요?',
      },
      {
        k: '세로 네모', h: '자기장이 네모를 채우면<br>전기장이 둘러져요', p: '전기장과 자기장이 함께 밀려와 세로 네모를 채워요. 네모를 지나는 자기선속이 1초에 B × 높이 × v씩 늘어요. 패러데이 법칙대로면 전압 E × 높이와 같아야 해요. <b>E = vB</b>',
        s: {v: 1.5, E: 300}, show: ['F'], lit: ['v', 'E', 'F'], fix: 1, ui: {plane: 1},
      },
      {
        k: '누운 네모', h: '전기장이 네모를 채우면<br>자기장이 둘러져요', p: '이번에는 네모를 눕혔어요. 전기 선속이 늘어나니 맥스웰의 조각대로 자기장이 둘러져요. 높이 대신 너비로 똑같이 세면 돼요. <b>B = μ₀ε₀ × vE</b>',
        s: {v: 1.5, E: 300}, show: ['F', 'X'], lit: ['v', 'E', 'X'], fix: 1, ui: {plane: 2},
      },
      {
        k: '맞추기', h: '두 네모의 답이 같아지는<br>속력을 찾아 보세요', p: '전기장은 300 V/m예요. 지금은 두 법칙이 서로 다른 자기장을 말해요. 파면의 속력을 바꿔서 저울을 수평으로 맞춰 보세요.',
        s: {v: 1.5, E: 300}, show: ['F', 'X', 'D'], fix: ['E'], ui: {scale: 1}, need: m => (m.mem.ok || 0) > .5,
        a: {h: '1초에 3억 m,<br>바로 빛의 속력이에요', show: ['F', 'X', 'D'], ui: {scale: 1}, p: '느리면 세로 네모가, 빠르면 누운 네모가 더 큰 자기장을 말해요. 둘 다 맞는 속력은 하나뿐이에요. E = vB와 B = μ₀ε₀vE를 합치면 <b>v = 1/√(μ₀ε₀)</b>이에요.'},
      },
      {
        k: '물결', h: '얇은 파면을 이어 붙이면<br>물결이 돼요', p: '파면 하나하나가 빛의 속력으로 나란히 나아가요. 잘게 나눌수록 매끈한 물결이 돼요. 전기장이 큰 조각은 자기장도 커서, 어디서나 300 V/m ÷ 1 μT = 3 × 10⁸ m/s예요. <b>E = cB</b>',
        s: {v: 3, E: 300}, b: {v: 3, E: 300}, show: ['F', 'X', 'D'], lit: [], fix: 1, ui: {slab: 1},
      },
      {
        k: '햇빛', h: '햇빛의 전기장은<br>약 870 V/m예요', p: '맑은 날 햇빛은 1 m²에 1초마다 약 1000 J을 실어 와요. 길이가 30만 km인 빛기둥에 든 에너지예요. 에너지는 전기장의 제곱에 비례해요. <b>세기 = ½cε₀E²</b>에 넣으면 최댓값이 나와요.',
        s: {v: 3, E: 870}, b: {v: 3, E: 870}, show: [], lit: [], fix: 1, ui: {sun: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (fit(s) ? '3 × 10⁸ m/s에서만<br>두 법칙이 함께 맞아요' : `${num(s.v, 1)} × 10⁸ m/s면<br>두 답이 ${trim(gap(s), 2)} μT 어긋나요`), p: '속력과 전기장을 바꿔 보세요. 전기장을 키워도 두 곡선이 만나는 속력은 그대로예요. <b>∂²E/∂x² = μ₀ε₀ ∂²E/∂t²</b>',
        s: {v: 4, E: 300}, b: {v: 3, E: 300}, ui: {scale: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '전기장을 2배로 세게 하면<br>더 빨리 나아갈까요?', p: '전기장이 300 V/m인 전자기파가 3 × 10⁸ m/s로 나아가요. 전기장을 600 V/m로 키웠어요.',
            s: {v: 3, E: 300}, b: {v: 3, E: 300}, act: 'E', show: [], fix: 1, ui: {scale: 1, fixE: 1}, after: {}, then: m => m.to({E: 600}, 1100), ask: ['2배 빨라진다', '그대로다', '절반으로 느려진다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '전기장이 2배면 두 네모가 말하는 자기장도 똑같이 2배가 돼요. 만나는 점은 위로만 올라가고 속력은 3 × 10⁸ m/s 그대로예요. 센 빛도 약한 빛도 똑같이 빨라요.',
            why: ['두 네모의 답이 모두 2배가 되면 만나는 속력도 바뀔까요?', '', '자기장도 함께 커져요. E ÷ B는 어떻게 될까요?'],
          },
          {
            h: '햇빛이 4분의 1로 약해지면<br>전기장의 최댓값은?', p: '구름이 끼어 세기가 1000 W/m²에서 250 W/m²로 줄었어요. 맑을 때 전기장의 최댓값은 약 870 V/m였어요.',
            s: {v: 3, E: 870}, b: {v: 3, E: 870}, show: [], lit: [], keep: 1, fix: 1, ui: {sun: 1, cloud: 1, mask: 1}, after: {mask: 0, half: 1}, then: m => m.to({E: 435}), ask: ['약 218 V/m', '약 435 V/m', '약 870 V/m'], ok: 1,
            yes: '맞았어요. 약 435 V/m예요', yp: '세기는 전기장의 제곱에 비례해요. 세기가 4분의 1이면 전기장은 절반이에요. 870 ÷ 2 = 435 V/m예요.',
            why: ['세기처럼 4분의 1로 줄였어요. 세기는 전기장을 두 번 곱한 값에 비례해요.', '', '세기가 줄면 전기장도 줄어요. 얼마나 줄면 제곱이 4분의 1이 될까요?'],
          },
          {
            h: '자기장이 1.5 μT인 빛의<br>전기장을 맞춰 보세요', p: '어디서나 E = cB예요. 파란 자기장은 1.5 μT로 그대로 두고 주황 전기장을 정해 보세요.',
            s: {v: 3, E: 150}, b: {v: 3, E: 150}, act: 'E', show: [], fix: ['v'], ui: {slab: 2}, btn: '확인하기', after: {},
            ok: m => m.s.E === 450, yes: '맞았어요. 450 V/m예요', yp: '3 × 10⁸ × 1.5 × 10⁻⁶ = 450 V/m예요. 자기장의 수가 아주 작아 보이는 것은 단위 때문이에요.',
            no: ({s}) => `${num(s.E)} V/m면 E ÷ B가 ${trim(s.E / 150, 2)} × 10⁸ m/s예요. 빛의 속력이 되려면 전기장이 더 ${s.E < 450 ? '커야' : '작아야'} 해요.`,
          },
        ],
      },
    ],
    enter(m) { m.mem.ok = 0; },
    tick(m, e) { if (m.ui.scale) m.mem.ok = fit(m.s) && !m.tw ? (m.mem.ok || 0) + max(e, .016) : 0; },
    draw(g, w, h, m) {
      const {ui, s, small} = m;
      if (ui.bench) return bench(g, w, h, m, ui.bench === 2);
      if (ui.plane) return plane(g, w, h, m, ui.plane);
      if (ui.sun) return sun(g, w, h, m, ui.cloud ? .5 : 1);
      if (ui.slab) { if (ui.slab === 2) slabs(g, w, h, m, {n: 60, am: clamp(s.E / 450, .1, 1.35) * .85, bm: .85, e: `전기장 ${num(s.E)} V/m`, b: '자기장 1.5 μT'}); else slabs(g, w, h, m); return; }
      scale(g, w, h, m);
    },
  };
  Flow.add('G2-11', {parts: [shake, light]});
})();
