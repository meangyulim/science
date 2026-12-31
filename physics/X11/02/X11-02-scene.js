/* X11-02 로켓 방정식: 얼음판 썰매에서 짐을 뒤로 던지기, 빈 통을 떼어 버리는 로켓. 계산은 X11-02-model.js
   던지는 속력 u 는 언제나 던진 뒤 썰매(로켓)에서 본 속력이다. 마찰은 없다고 본다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X11_02;
  const {min, max, abs, round, floor, PI, sin, cos, hypot, atan2, log, cbrt} = Math;
  const FUEL = C.orange, FUELT = C.orangeT, V = C.blue, AREA = C.plum, KG = '#7b5a2e', GREY = '#66747f', PUSH = C.red, OK = C.green;
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,55,85,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  const shot = (g, a, b, c, d, col, w) => { if (hypot(c - a, d - b) < 3) return; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 6; pen.arrow(g, a, b, c, d, col, w); pen.arrow(g, a, b, c, d, col, w); g.restore(); };
  /* 되풀이하는 단계의 시작과 끝에서 부드럽게 바뀌게 */
  const fade = (t, T, q = .3) => clamp(min(t / q, (T - t) / q), 0, 1);

  /* ══ 1. 얼음판의 썰매: 처음 100 kg ══ */
  const NN = [1, 2, Infinity], many = s => NN[round(s.n)], fr = s => s.f / 100, K = s => M.gain(fr(s), many(s)), W1 = s => K(s) * s.u, left = s => 100 - s.f;
  /* 겨울 호수. y 는 얼음 높이, cam 은 카메라가 지나온 거리(px) */
  const lake = (g, w, h, m, y, cam = 0) => {
    const {A, small} = m, W = w - A.x0, q = small ? .5 : 1, wrap = (x, L) => A.x0 - 60 + (((x - A.x0) % L) + L) % L;
    pen.fade(g, 0, 0, w, y, '#cfe0f4', '#eef4fb', '#fdf4ee');
    const L1 = W + 240; for (const [x, a, k] of [[40, 150, 74], [260, 190, 96], [520, 170, 66], [760, 200, 88]]) { const c = wrap(A.x0 + x * W / 780 - cam * .04, L1), t = y - 12 * q; pen.area(g, [[c - a * q, t], [c, t - k * q], [c + a * q, t]], '#d5dfec'); pen.area(g, [[c - a * .3 * q, t - k * .7 * q], [c, t - k * q], [c + a * .3 * q, t - k * .7 * q], [c + a * .1 * q, t - k * .62 * q], [c - a * .08 * q, t - k * .74 * q]], '#fbfdff'); }
    const L2 = W + 120; for (let i = 0; i < 15; i++) { const c = wrap(A.x0 + i * L2 / 15 + (i * 37 % 23) - cam * .22, L2), k = (24 + (i * 29) % 17) * q, t = y - 6 * q; pen.box(g, c - 1.6 * q, t - 6 * q, 3.2 * q, 7 * q, 0, '#8d745c'); for (const e of [0, .3, .58]) pen.area(g, [[c - k * (.42 - e * .4), t - 4 * q - k * e], [c, t - 4 * q - k * (e + .52)], [c + k * (.42 - e * .4), t - 4 * q - k * e]], e ? '#7ea596' : '#6e9788'); }
    pen.box(g, 0, y - 8 * q, w, 9 * q, 0, '#f6fafd');
    pen.fade(g, 0, y, w, max(1, h - y), '#cfe4f2', '#e3f0f8', '#f1f8fc');
    const st = 96 * q; for (let x = wrap(A.x0 - cam, st); x < w + st; x += st) pen.line(g, [[x, y + 5 * q], [x - 16 * q, y + 17 * q]], 'rgba(110,150,185,.55)', small ? 1.4 : 2.2);
    for (let i = 0; i < 9; i++) { const x = wrap(A.x0 + i * W / 8 - cam, W + 120), v = y + (26 + (i * 47) % 60) * q; pen.line(g, [[x, v], [x + 52 * q, v - 4 * q]], 'rgba(255,255,255,.9)', 2 * q); }
    veil(g, m, h, '248,251,254');
  };
  /* 썰매: (x, y) 는 뒤쪽 날이 얼음에 닿는 자리. load 는 [남은 짐(kg), 한 조각(kg)], tank 면 물통과 노즐 */
  const LEN = 150;
  const sled = (g, x, y, z, o) => {
    g.save(); g.translate(x, y); g.scale(z, z);
    oval(g, 78, 3, 88, 5, 'rgba(60,90,130,.18)');
    g.beginPath(); g.moveTo(2, 0); g.lineTo(142, 0); g.quadraticCurveTo(168, -2, 166, -22); g.strokeStyle = '#7c8b99'; g.lineWidth = 4.5; g.lineCap = 'round'; g.stroke();
    for (const a of [22, 74, 126]) pen.line(g, [[a, -1], [a, -14]], '#93634a', 4.5);
    pen.box(g, 0, -20, 156, 7, 3, '#b9764f'); pen.box(g, 0, -20, 156, 2.4, 1, '#d79a72');
    pen.line(g, [[150, -20], [150, -52]], '#93634a', 5);
    pen.line(g, [[153, -50], [153, -70]], '#6b7884', 2); pen.area(g, [[153, -70], [153 - (o.wind ?? .6) * 24, -65], [153, -59]], '#d9483a');
    const [kg, one] = o.load;
    if (o.tank) {
      /* 물통: 남은 양이 옆에서 보인다 */
      pen.box(g, 14, -58, 128, 38, 17, '#dfe7ee');
      g.save(); g.beginPath(); g.roundRect(17, -55, 122, 32, 14); g.clip(); g.fillStyle = '#fff6ec'; g.fillRect(17, -55, 122, 32); const q = 122 * kg / 100; g.fillStyle = '#f0a25c'; g.fillRect(139 - q, -55, q, 32); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(139 - q, -55, q, 7); g.restore();
      for (const a of [48, 108]) pen.line(g, [[a, -58], [a, -20]], '#9aa8b5', 2.4);
      pen.area(g, [[16, -45], [2, -49], [-9, -53], [-9, -25], [2, -29], [16, -33]], '#5d6b78');
    } else if (kg > .01) {
      const k = 1.24, n = max(1, round(kg / one)), q = one * k; /* 1 kg 이 1.24 만큼의 길이 */
      for (let i = 0; i < n; i++) { const a = 145 - (i + 1) * q; pen.box(g, a + .6, -56, q - 1.2, 36, min(4, q * .3), '#f0a25c'); pen.box(g, a + .6, -56, q - 1.2, 9, min(4, q * .3), '#f8c591'); if (q > 16) pen.line(g, [[a + q * .5, -46], [a + q * .5, -21]], 'rgba(150,80,20,.35)', 2); }
    }
    g.restore();
  };
  const block = (g, x, y, z, kg, a = 1) => { const q = kg * 1.24 * z, hh = 36 * z; g.save(); g.globalAlpha *= a; oval(g, x - q / 2, y + 2, q * .55, 4 * z, 'rgba(60,90,130,.16)'); pen.box(g, x - q, y - hh, q, hh, min(4, q * .3), '#f0a25c'); pen.box(g, x - q, y - hh, q, 9 * z, min(4, q * .3), '#f8c591'); if (q > 14) pen.line(g, [[x - q / 2, y - hh * .72], [x - q / 2, y - 2]], 'rgba(150,80,20,.35)', 2 * z); g.restore(); };
  /* 던져진 짐은 썰매 바닥 높이로 나가 뒤로 벗어난 다음 얼음에 내려앉는다. xs 는 썰매의 뒤 끝 */
  const lift = (x, xs, z) => 20 * z * (1 - clamp((xs - x + 12 * z) / (46 * z), 0, 1) ** 2);
  /* 뿜어 나온 물보라: 썰매에서 보면 u 로 멀어진다. far 는 1초에 멀어지는 거리(px) */
  const spray = (g, x, y, z, t, far, a = 1, len = 1) => { for (let i = 0; i < 22; i++) { const k = ((t * 1.1 * far / 260 + i / 22) % 1), d = k * 230 * z * len, s = (3.4 + 9 * k) * z; g.globalAlpha = a * .62 * (1 - k); pen.dot(g, x - 10 * z - d, y - 39 * z + sin(i * 7.3) * 15 * z * k + 10 * z * k * k, s, i % 3 ? '#f3b57c' : '#fbdcbd'); } g.globalAlpha = 1; };
  const rear = (n, one, z) => { /* 뒤에서 첫 짐의 오른쪽 끝 */ return (145 - (n - 1) * one * 1.24) * z; };

  /* 두 썰매: 위는 한꺼번에, 아래는 둘로 */
  const race = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, HH = h - A.y0, full = ui.race === 2, z = small ? .52 : .84, T = full ? 7.2 : 4.4, t = still ? (full ? 5.2 : .5) : m.t % T, al = fade(t, T), k = W * (small ? .0142 : .0146), x0 = A.x0 + W * (small ? .15 : .13), Y = [A.y0 + HH * (small ? .46 : .47), A.y0 + HH * (small ? .93 : .93)], t1 = .9, t2 = 1.9;
    lake(g, w, h, m, Y[0]);
    pen.fade(g, A.x0 ? A.x0 - 30 : 0, Y[0] + (small ? 18 : 36), w, h - Y[0], 'rgba(214,230,243,.0)', 'rgba(214,230,243,.75)'); pen.box(g, A.x0 ? A.x0 - 30 : 0, Y[1] - 1, w, 3, 0, 'rgba(130,165,195,.45)'); veil(g, m, h, '248,251,254');
    [[1, 80], [2, 40]].forEach(([n, one], i) => {
      const y = Y[i], q = M.throws(.8, n, 10), end = full ? 4.5 : 99, tt = min(t, end), th = [t1, t2], on = q.filter((_, j) => tt >= th[j] && (full || j === 0)).length;
      const pos = u => { let x = 0; for (let j = 0; j < (full ? n : 1); j++) if (u > th[j]) x += q[j].v * (min(u, j + 1 < (full ? n : 1) ? th[j + 1] : 1e9) - th[j]); return x0 + x * k * 1.0; };
      g.save(); g.globalAlpha = al;
      const x = pos(tt), jig = tt < t1 && !still ? sin(tt * 30) * max(0, tt - .5) * 2 : 0;
      for (let j = 0; j < on; j++) { const u = tt - th[j], a = pos(th[j]) + rear(n - j, one, z) + q[j].load * k * u; block(g, a, y - lift(a, x, z), z, one, clamp(2.4 - u * .8, 0, 1)); }
      sled(g, x + jig, y, z, {load: [80 - on * one, one]});
      const v = on ? q[on - 1].v : 0, cx = x + 78 * z, cy = y - (small ? 47 : 84);
      if (on && full) { shot(g, x + 168 * z, y - 36 * z, x + 168 * z + v * (small ? 3 : 6), y - 36 * z, V, small ? 3.6 : 6); if (small) pen.chip(g, `${num(v, 1)} m/s`, x + 84 * z, y - 47, fs, {c: V, W: w}); else pen.chip(g, `${num(v, 1)} m/s`, x + 168 * z + v * 6 + 6, y - 36 * z, fs, {al: 'left', c: V, W: w}); }
      else if (on) pen.chip(g, n === 1 ? '다 던졌어요' : '40 kg 남았어요', cx + (small ? 20 : 40), cy + (small ? 4 : 10), fs, {c: n === 1 ? GREY : FUELT, W: w});
      g.restore();
      if (full && !i && t > 4.5 && !still) pen.text(g, small ? '잠깐 멈춤' : '잠깐 멈춘 화면', A.x0 ? w - 24 : small ? 8 : 24, A.y0 + (small ? 8 : 26), small ? 13 : 14.5, {al: A.x0 ? 'right' : 'left', c: C.soft});
      pen.text(g, i ? (small ? '40 + 40 kg' : '40 kg씩 두 번') : (small ? '80 kg' : '80 kg을 한 번에'), w - (small ? 8 : 24), y - (small ? 80 : 150), small ? 13.5 : fs, {al: 'right', c: FUELT, w: 600});
    });
  };

  /* 한 번 던지기: 땅에 세운 카메라 */
  const once = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, z = small ? .62 : 1.02, y = A.y0 + HH * (small ? .5 : .5), T = 7.6, t = still ? 5 : m.t % T, k = W * (small ? .029 : .034), t1 = 1, u = clamp(t - t1, 0, 1.5), X0 = A.x0 + W * (small ? .36 : .32), al = fade(t, T), xs = X0 + 8 * k * u - 46 * z;
    lake(g, w, h, m, y);
    const b = X0 - 2 * k * u;
    g.save(); g.globalAlpha = al;
    const jig = t < t1 && !still ? sin(t * 30) * max(0, t - .6) * 2 : 0;
    if (u <= 0) sled(g, X0 - (145 - 99) * z + jig, y, z, {load: [80, 80]});
    else { block(g, b + 99 * z, y - lift(b + 99 * z, xs, z), z, 80); sled(g, xs, y, z, {load: [0, 80]}); }
    if (u > 0) {
      const p = X0 + 99 * z, B = p - 2 * k * u, S = p + 8 * k * u, y1 = y + (small ? 26 : 50), y2 = y1 + (small ? 40 : 78), sw = small ? 2.4 : 4, e = small ? 4 : 7;
      pen.line(g, [[p, y - 60 * z], [p, y2 + 6]], 'rgba(60,80,105,.55)', small ? 1.4 : 2, [5, 5]);
      pen.arrow(g, p, y1, B, y1, FUEL, sw * 1.5); pen.arrow(g, p, y1, S, y1, V, sw * 1.5);
      if (u >= 1.5) {
        pen.chip(g, '짐 2 m/s', B - (small ? 4 : 8), y1, fs, {al: 'right', c: FUELT, W: w}); pen.chip(g, '썰매 8 m/s', S + (small ? 4 : 8), y1, fs, {al: 'left', c: V, W: w});
        pen.span(g, B, y2, S, y2, GREY, sw * .8, e); pen.chip(g, '썰매에서 본 짐 10 m/s', (B + S) / 2, y2 + (small ? 16 : 27), fs, {c: GREY, W: w});
        pen.chip(g, '80 kg', B - 50 * z, y - 36 * z - (small ? 14 : 24), fs, {c: KG, W: w}); pen.chip(g, '20 kg', xs + 78 * z, y - (small ? 40 : 66), fs, {c: KG, W: w});
      }
    } else pen.chip(g, '모두 100 kg', X0 + 34 * z, y - (small ? 56 : 92), fs, {c: KG, W: w});
    g.restore();
    if (u >= 1.5 && !still) pen.text(g, small ? '잠깐 멈춤' : '잠깐 멈춘 화면', w - (small ? 8 : 24), A.y0 + (small ? 8 : 26), small ? 13 : 14.5, {al: 'right', c: C.soft});
  };

  /* 두 번 던지기: 썰매를 따라가는 카메라와, 던진 짐이 차지하는 몫 */
  const twice = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, HH = h - A.y0, z = small ? .6 : 1, y = A.y0 + HH * (small ? .46 : .46), T = 8, t = still ? 6 : m.t % T, Q = M.throws(.8, 2, 10), th = [1, 3.1], on = Q.filter((_, j) => t >= th[j]).length, k = small ? 17 : 32, x = A.x0 + W * (small ? .28 : .36), al = fade(t, T);
    let cam = 0; Q.forEach((q, j) => { if (t > th[j]) cam += q.v * (min(t, j ? 1e9 : th[1]) - th[j]); });
    lake(g, w, h, m, y, cam * k);
    g.save(); g.globalAlpha = al;
    for (let j = 0; j < on; j++) { const u = t - th[j], x1 = x + rear(2 - j, 40, z) - 10 * k * u - (j ? 0 : max(0, t - th[1]) * Q[1].dv * k); if (x1 > A.x0 - 60) block(g, x1, y - lift(x1, x, z), z, 40); }
    sled(g, x + (still || t % 2.1 > 1 || t > 3.2 ? 0 : sin(t * 30) * max(0, t % 2.1 - .5) * 1.4), y, z, {load: [80 - on * 40, 40]});
    /* 속도 화살표를 이어 붙인다 */
    const kv = small ? 7.4 : 19, vx = x + 172 * z, vy = y - 38 * z;
    let a = vx; Q.slice(0, on).forEach((q, j) => { const L = q.dv * kv * ease((t - th[j]) / .5); if (j) shot(g, a, vy, a + L, vy, '#5b91e6', small ? 4.4 : 8); else shot(g, a, vy, a + L, vy, V, small ? 4.4 : 8); a += L; });
    if (on) pen.chip(g, `${num(Q[on - 1].v, 1)} m/s`, a + (small ? 5 : 10), vy, fs, {al: 'left', c: V, W: w});
    g.restore();
    /* 썰매 전체에서 던진 짐이 차지하는 몫 */
    const cy = y + (small ? 24 : 40), ch = h - cy - (small ? 6 : 18), cx = A.x0 + (small ? 6 : 14), cw = W - (small ? 12 : 34), bx = cx + (small ? 66 : 130), bw = (cw - (small ? 152 : 350)) / 100;
    card(g, cx, cy, cw, ch, small ? 9 : 12);
    Q.forEach((q, j) => {
      const yy = cy + ch * (.3 + j * .42), bh = small ? 24 : 46, see = t >= th[j];
      pen.text(g, j ? (small ? '둘째' : '둘째 던지기') : small ? '첫째' : '첫째 던지기', bx - (small ? 8 : 16), yy, small ? 13 : 15.5, {al: 'right', halo: 0, c: C.ink, w: 600});
      pen.box(g, bx, yy - bh / 2, q.m * bw, bh, 4, '#e3dccf'); pen.box(g, bx, yy - bh / 2, q.d * bw * (see ? ease((t - th[j]) / .4) : 0), bh, 4, '#f0a25c');
      pen.text(g, `${num(q.m)} kg`, bx + q.m * bw - (small ? 4 : 10), yy, small ? 13 : 15.5, {al: 'right', halo: 0, c: KG});
      if (see) { pen.text(g, small ? '40' : '던진 짐 40', bx + q.d * bw / 2, yy, small ? 13 : 15.5, {halo: 0, c: '#5c2b00', w: 600}); pen.text(g, small ? `+${num(q.dv, 1)} m/s` : `10 × 40 ÷ ${num(q.m)} = ${num(q.dv, 1)} m/s`, cx + cw - (small ? 8 : 16), yy + (small ? 0 : 0), small ? 13 : 15.5, {al: 'right', halo: 4, c: V, w: 600}); }
    });
  };

  /* 1 ÷ 남은 질량의 곡선. 가로는 남은 질량(왼쪽 100 kg → 오른쪽 0), 넓이가 속력 ÷ u */
  const axes = (g, m, x, y, w, h, YM = .108) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 12 : 24, b = small ? 19 : 32, t = small ? 18 : 30, X = kg => x + l + (w - l * 2) * (1 - kg / 100), Y = v => y + h - b - (h - b - t) * min(v, YM * 1.02) / YM;
    card(g, x, y, w, h, small ? 9 : 12);
    for (const k of [100, 75, 50, 25, 0]) { pen.line(g, [[X(k), Y(0)], [X(k), Y(0) + 5]], '#93a0ab', 1.4); pen.text(g, k === 100 ? '100 kg' : `${k}`, X(k) + (k === 100 ? (small ? 10 : 8) : 0), Y(0) + (small ? 11 : 17), px, {halo: 0, c: KG}); }
    pen.text(g, small ? '세로 1 ÷ 질량' : '세로는 1 ÷ 남은 질량, 넓이는 속력 ÷ u', x + (small ? 8 : 16), y + (small ? 10 : 17), px, {al: 'left', halo: 0, c: C.soft});
    return {X, Y, YM};
  };
  const curve = (g, m, G, a, b, c, w) => { const p = []; for (let i = 0; i <= 60; i++) { const k = mix(a, b, i / 60); if (1 / k <= G.YM * 1.02) p.push([G.X(k), G.Y(1 / k)]); } pen.line(g, p, c, w); };
  const under = (g, G, a, b, c) => { const p = [[G.X(a), G.Y(0)]]; for (let i = 0; i <= 40; i++) { const k = mix(a, b, i / 40); p.push([G.X(k), G.Y(1 / k)]); } p.push([G.X(b), G.Y(0)]); pen.area(g, p, c); };
  /* 높이가 h0(kg 자리의 앞선 높이)에서 자라는 막대들 */
  const bars = (g, m, G, f, n, prev, q, upto = 1) => {
    const d = 100 * f / n;
    for (let i = 0; i < n; i++) {
      if (i >= upto * n - 1e-9) break;
      const a = 100 - i * d, old = prev ? 1 / (100 - floor(i * prev / n + 1e-9) * 100 * f / prev) : 0, v = mix(old, 1 / a, q), x0 = G.X(a), x1 = G.X(a - d);
      pen.box(g, x0, G.Y(v), x1 - x0, G.Y(0) - G.Y(v), 0, n > 20 ? 'rgba(160,58,148,.5)' : 'rgba(160,58,148,.42)');
      if (n <= 10) pen.line(g, [[x0, G.Y(0)], [x0, G.Y(v)], [x1, G.Y(v)], [x1, G.Y(0)]], AREA, m.small ? 1.4 : 2);
    }
  };
  const SPLIT = [1, 2, 5, 10, 40], EACH = 1.25;
  const fine = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, T = EACH * 5 + 2.4, t = still ? T - .5 : m.t % T, i = min(4, floor(t / EACH)), n = SPLIT[i], q = ease((t - i * EACH) / .55), f = fr(s), z = small ? .42 : .62, y = A.y0 + HH * (small ? .2 : .19), al = fade(t, T, .22);
    lake(g, w, h, m, y + (small ? 2 : 4));
    const x = A.x0 + W * (small ? .06 : .1); g.save(); g.globalAlpha = al; sled(g, x, y, z, {load: [s.f, s.f / n]}); g.restore();
    const cx = A.x0 + (small ? 6 : 14), cy = y + (small ? 13 : 24), G = axes(g, m, cx, cy, W - (small ? 12 : 34), h - cy - (small ? 6 : 16), .062);
    g.save(); g.globalAlpha = al; bars(g, m, G, f, n, i ? SPLIT[i - 1] : 0, q); g.restore();
    curve(g, m, G, 100, 100 - s.f, C.ink, small ? 2 : 3); curve(g, m, G, 100 - s.f, 9.6, 'rgba(35,48,59,.28)', small ? 1.6 : 2.4);
    const v = M.gain(f, n), X = x + LEN * z * 1.35;
    pen.chip(g, n === 1 ? '한꺼번에' : `${n}번으로 나눠`, X, y - (small ? 18 : 34), fs, {al: 'left', c: FUELT, W: w});
    pen.chip(g, `u × ${num(v, 2)}`, X + (small ? 108 : 150), y - (small ? 18 : 34), fs, {al: 'left', c: AREA, W: w});
    if (!small) pen.text(g, `곡선 아래 전체는 ${num(M.gain(f, Infinity), 2)}`, w - 24, y - 34, 15, {al: 'right', c: C.soft});
  };

  /* 잘게 뿜기: 추진력은 그대로, 질량이 줄어 가속도가 커진다 */
  const burn = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, z = small ? .62 : 1, y = A.y0 + HH * (small ? .47 : .46), T = 7.8, t = still ? 4.2 : m.t % T, e = clamp((t - .7) / 4, 0, 1) * 8, on = t > .7 && t < 4.7, kg = 100 - 10 * e, v = M.speedAt(kg, s.u), k = small ? 9 : 17, x = A.x0 + W * (small ? .42 : .42), al = fade(t, T);
    /* 지나온 거리: 연료가 타는 동안은 적분 u(τ·(1 − ln) …) 대신 잘게 더한 값 */
    let cam = 0; for (let i = 0; i < 40; i++) cam += M.speedAt(100 - 10 * e * (i + .5) / 40, s.u) * e / 40 / 2; cam += t > 4.7 ? v * (t - 4.7) : 0;
    lake(g, w, h, m, y, cam * k * 1.6);
    g.save(); g.globalAlpha = al;
    if (on || still) spray(g, x, y, z, still ? .4 : m.t, 260, 1);
    sled(g, x, y, z, {load: [80 - 10 * e, 1], tank: 1, wind: .4 + v * .05});
    const vy = y - 39 * z, a0 = x - 9 * z, ka = small ? 9 : 19, a = 100 / kg;
    if (on || still) { shot(g, x - (small ? 2 : 4), y - 66 * z, x - (small ? 2 : 4) + (small ? 40 : 76), y - 66 * z, PUSH, small ? 4 : 7); pen.chip(g, '100 N', x - (small ? 6 : 12), y - 66 * z, fs, {al: 'right', c: PUSH, W: w}); shot(g, x + 172 * z, vy, x + 172 * z + a * ka, vy, OK, small ? 4 : 7); pen.chip(g, `${num(a, 1)} m/s²`, x + 172 * z + a * ka + (small ? 5 : 9), vy, fs, {al: 'left', c: OK, W: w}); }
    void a0;
    g.restore();
    /* 속력–시간 */
    const cy = y + (small ? 22 : 38), ch = h - cy - (small ? 6 : 16), cx = A.x0 + (small ? 6 : 14), cw = W - (small ? 12 : 34), l = small ? 40 : 76, X = q => cx + l + (cw - l - (small ? 58 : 110)) * q / 8, Y = q => cy + ch - (small ? 19 : 32) - (ch - (small ? 31 : 52)) * q / 17;
    card(g, cx, cy, cw, ch, small ? 9 : 12);
    for (const q of [0, 10]) { pen.line(g, [[X(0), Y(q)], [X(8), Y(q)]], q ? '#e6ecf2' : '#b9c4ce', 1.4); pen.text(g, `${q}`, X(0) - (small ? 6 : 10), Y(q), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
    for (const q of [0, 2, 4, 6, 8]) pen.text(g, q === 8 ? '8초' : `${q}`, X(q), Y(0) + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.text(g, small ? 'm/s' : '속력 m/s', X(0) - (small ? 6 : 10), cy + (small ? 11 : 20), small ? 13 : 15, {al: 'right', halo: 0, c: V, w: 600});
    const p = []; for (let i = 0; i <= 60; i++) p.push([X(8 * i / 60), Y(M.speedAt(100 - 80 * i / 60, s.u))]);
    pen.line(g, p, 'rgba(35,96,196,.16)', small ? 2.4 : 4); const cut = p.slice(0, floor(e / 8 * 60) + 1); cut.push([X(e), Y(v)]); pen.line(g, cut, V, small ? 2.8 : 4.6);
    /* 접선: 지금의 가속도 */
    if (on || still) { const d = 1.1, c = 10 * s.u / kg; pen.line(g, [[X(e - d), Y(v - c * d)], [X(e + d), Y(v + c * d)]], OK, small ? 1.8 : 3); }
    pen.dot(g, X(e), Y(v), small ? 4 : 6.5, V); pen.text(g, `${num(v, 1)}`, X(e) + (small ? 9 : 15), Y(v) + (v < 2 ? (small ? -9 : -15) : small ? 4 : 8), small ? 14 : 17, {al: 'left', c: V, w: 600});
    if (!small) pen.text(g, '2배 빠르게', X(0) + 18, cy + 20, 14.5, {al: 'left', halo: 0, c: C.soft});
  };

  /* 절반이 될 때마다 같은 넓이 */
  const halves = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, T = 9, t = still ? 7 : m.t % T, z = small ? .5 : .78, y = A.y0 + HH * (small ? .27 : .27), al = fade(t, T), S = [[100, 50], [50, 25], [25, 12.5]], go = [clamp((t - .5) / .9, 0, 1), ease((t - 2) / 1.3), ease((t - 4) / 1.3)], n = go[2] >= 1 ? 3 : go[1] >= 1 ? 2 : go[0] >= 1 ? 1 : 0, kg = go[2] > 0 ? mix(25, 12.5, go[2]) : go[1] > 0 ? mix(50, 25, go[1]) : mix(100, 50, go[0]), v = M.speedAt(kg, s.u), x = A.x0 + W * (small ? .2 : .22), k = small ? 5 : 11.5;
    lake(g, w, h, m, y, still ? 0 : v * 9 * (t - 0) * .9);
    g.save(); g.globalAlpha = al;
    if ((go[0] > 0 && go[0] < 1) || (go[1] > 0 && go[1] < 1) || (go[2] > 0 && go[2] < 1)) spray(g, x, y, z, m.t, 260, 1, .8);
    sled(g, x, y, z, {load: [max(0, kg - 12.5), 1], tank: 1});
    const vy = y - 38 * z; let a = x + 172 * z; for (let i = 0; i < 3; i++) { const L = 6.93 * k * (i < n ? 1 : i === n ? go[i] : 0) * s.u / 10; if (L > 3) shot(g, a, vy, a + L, vy, i % 2 ? '#5b91e6' : V, small ? 4.2 : 7); a += L; }
    if (v > .3) pen.chip(g, `${num(v, 1)} m/s`, a + (small ? 5 : 10), vy, fs, {al: 'left', c: V, W: w});
    g.restore();
    const cx = A.x0 + (small ? 6 : 14), cy = y + (small ? 15 : 26), G = axes(g, m, cx, cy, W - (small ? 12 : 34), h - cy - (small ? 6 : 16), .088);
    const COL = ['rgba(160,58,148,.34)', 'rgba(160,58,148,.5)', 'rgba(160,58,148,.66)'];
    g.save(); g.globalAlpha = al;
    if (go[0] > 0) under(g, G, 100, mix(100, 50, go[0]), COL[0]);
    /* 앞 조각의 본을 떠서 가로는 절반, 세로는 2배로 */
    const slab = (i, q, c) => { const [a0, b0] = S[i - 1], sx = mix(1, .5, q), p = [], X0 = G.X(a0), X1 = mix(X0, G.X(S[i][0]), q); p.push([X1, G.Y(0)]); for (let j = 0; j <= 30; j++) { const u = mix(a0, b0, j / 30); p.push([X1 + (G.X(u) - X0) * sx, G.Y(1 / u * mix(1, 2, q))]); } p.push([X1 + (G.X(b0) - X0) * sx, G.Y(0)]); pen.area(g, p, c); pen.line(g, [...p, p[0]], AREA, small ? 1.4 : 2.2); };
    if (go[1] > 0) slab(1, go[1], COL[1]);
    if (go[2] > 0) slab(2, go[2], COL[2]);
    g.restore();
    curve(g, m, G, 100, 9.6, C.ink, small ? 2 : 3);
    S.forEach(([a0, b0], i) => { if (go[i] >= 1) pen.text(g, small ? '.69' : '0.69', (G.X(a0) + G.X(b0)) / 2, i ? G.Y(.45 / a0) : G.Y(.0052), small ? 13 : 17, {c: AREA, w: 600}); });
    if (!small && go[1] >= 1 && al > .9) pen.text(g, '가로는 절반, 세로는 2배', G.X(74), G.Y(.055), 15.5, {c: AREA, w: 600});
  };

  /* 짐을 던지며 달리기: 위는 썰매, 아래는 넓이 */
  const TB = 2.8;
  const drive = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, HH = h - A.y0, big = ui.q, z = small ? (big ? .72 : .55) : big ? 1.15 : .84, y = A.y0 + HH * (big ? .62 : small ? .33 : .34), n = many(s), cont = !isFinite(n), T = TB + 3.4, t = still ? T - .6 : m.t % T, q = clamp((t - .5) / TB, 0, 1), al = fade(t, T), f = fr(s), N = cont ? 40 : n;
    const cntAt = u => (cont ? clamp((u - .5) / TB, 0, 1) : u < .5 ? 0 : min(n, floor((u - .5) / (TB / n) + 1e-9) + 1) / n), c = cntAt(t), kg = 100 - s.f * c, vv = cc => (cont ? M.speedAt(100 - s.f * cc, s.u) : cc > 0 ? M.throws(f, n, s.u)[round(cc * n) - 1].v : 0), v = vv(c), kp = small ? 7 : 13, x = A.x0 + W * (small ? .3 : big ? .38 : .3);
    let cam = 0; const ns = 60; for (let i = 0; i < ns; i++) cam += vv(cntAt(t * (i + .5) / ns)) * t / ns;
    lake(g, w, h, m, y, cam * kp);
    g.save(); g.globalAlpha = al;
    if (cont) { if (q > 0 && q < 1) spray(g, x, y, z, m.t, 26 * s.u, 1); }
    else for (let i = 0; i < round(c * n); i++) { const xx = x + rear(n - i, s.f / n, z) - s.u * kp * max(0, t - .5 - i * TB / n); if (xx > A.x0 - 80) block(g, xx, y - lift(xx, x, z), z, s.f / n); }
    sled(g, x, y, z, {load: [s.f * (1 - c), s.f / N], tank: cont});
    const vy = y - 38 * z, L = v * (small ? 2.2 : 6.6);
    if (!big) { if (v > .2) { shot(g, x + 172 * z, vy, x + 172 * z + L, vy, V, small ? 4 : 7); pen.chip(g, `${num(v, 1)} m/s`, x + 172 * z + L + (small ? 5 : 10), vy, fs, {al: 'left', c: V, W: w}); } }
    else pen.chip(g, q >= 1 ? '? m/s' : `${num(kg)} kg`, x + 84 * z, y - (small ? 66 : 108), fs, {c: q >= 1 ? V : KG, W: w});
    g.restore();
    if (big) { pen.chip(g, `u = ${num(s.u)} m/s`, x - (small ? 34 : 70), y + (small ? 24 : 42), fs, {c: FUELT, W: w}); return; }
    const cx = A.x0 + (small ? 6 : 14), cy = y + (small ? 16 : 28), G = axes(g, m, cx, cy, W - (small ? 12 : 34), h - cy - (small ? 6 : 16));
    if (cont) under(g, G, 100, max(100 - s.f * c, 1), 'rgba(160,58,148,.45)'); else bars(g, m, G, f, n, 0, 1, c);
    curve(g, m, G, 100, 100 - s.f, C.ink, small ? 2 : 3); curve(g, m, G, 100 - s.f, 9.6, 'rgba(35,48,59,.28)', small ? 1.6 : 2.4);
    if (c > .99) { const X = G.X(100 - s.f * .3); if (s.f > 24) pen.text(g, num(K(s), 2), X, G.Y(.0052), small ? 14 : 18, {c: AREA, w: 600}); }
    if (ui.k) pen.knob(g, G.X(100 - s.f), G.Y(0), KG, 'x', m.hot || m.hold, small ? 10 : 13);
  };
  const chartX = m => { const {w, h, A, small} = m, W = w - A.x0, x = A.x0 + (small ? 6 : 14), cw = W - (small ? 12 : 34), l = small ? 12 : 24, y = h - (small ? 6 : 16) - (small ? 19 : 32); return {X: kg => x + l + (cw - l * 2) * (1 - kg / 100), kg: q => 100 * (1 - (q - x - l) / (cw - l * 2)), y}; };

  /* 문제: 이미 u 보다 빠르게 달리는 썰매 */
  const faster = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, HH = h - A.y0, on = ui.gas === 2, z = small ? .72 : 1.15, y = A.y0 + HH * .6, T = 6.2, t = still ? 3 : m.t % T, k = small ? 14 : 26, e = on ? clamp((t - .6) / 3.4, 0, 1) : 0, kg = mix(30, 15, e), v = 12 + 10 * log(30 / kg), x = A.x0 + W * (small ? .42 : .44), al = on ? fade(t, T) : 1;
    const run = on ? t : m.t; let cam = 0; if (on) for (let i = 0; i < 40; i++) { const u = clamp((t * (i + .5) / 40 - .6) / 3.4, 0, 1); cam += (12 + 10 * log(30 / mix(30, 15, u))) * t / 40; } else cam = 12 * run;
    lake(g, w, h, m, y, still ? 0 : cam * k);
    const firing = on && e > 0 && e < 1;
    if (firing || (on && still)) spray(g, x, y, z, still ? .4 : m.t, 260, al, 1.2);
    g.save(); g.globalAlpha = al; sled(g, x, y, z, {load: [kg - 12, 1], tank: 1, wind: 1}); g.restore();
    const vy = y - 39 * z, L = v * (small ? 4 : 9);
    shot(g, x + 172 * z, vy, x + 172 * z + L, vy, V, small ? 4.4 : 8); pen.chip(g, `${num(v, 1)} m/s`, x + 172 * z + (small ? 30 : L * .5), vy - (small ? 20 : 32), fs, {c: V, W: w});
    if (firing || (on && still)) { const a = x - (small ? 74 : 150), yy = y - (small ? 58 : 104); shot(g, a, yy, a + (v - 10) * (small ? 5 : 9), yy, FUEL, small ? 3.6 : 6); pen.chip(g, small ? `땅에서 본 물 +${num(v - 10, 1)} m/s` : `막 뿜은 물도 땅에서 보면 앞으로 ${num(v - 10, 1)} m/s`, a - 6, yy - (small ? 18 : 28), fs, {c: FUELT, W: w}); const b = y + (small ? 26 : 46); pen.chip(g, small ? '썰매에서 보면 10 m/s로 뒤로' : '썰매에서 보면 뒤로 10 m/s', x - (small ? 40 : 90), b, fs, {c: GREY, W: w}); }
    if (!on) pen.chip(g, 'u = 10 m/s', x - (small ? 40 : 80), y - (small ? 28 : 46), fs, {c: FUELT, W: w});
  };

  /* 문제: 나란히 달리는 썰매. 다 뿜는 순간에 나란해진다 */
  const beside = (g, w, h, m) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, HH = h - A.y0, wait = ui.wait === 1, z = small ? .58 : .92, Y1 = A.y0 + HH * (small ? .46 : .48), Y2 = A.y0 + HH * (small ? .88 : .86), T = TB + 3.6, t = wait ? 0 : still ? TB + 1.6 : ui.wait === 2 ? m.t % T : m.t, q = clamp((t - .4) / TB, 0, 1), kg = 100 - s.f * q, v = M.speedAt(kg, s.u), vf = W1(s), k = small ? 14 : 26, x = A.x0 + W * (small ? .3 : .34);
    let cam = 0; for (let i = 0; i < 50; i++) cam += M.speedAt(100 - s.f * clamp((t * (i + .5) / 50 - .4) / TB, 0, 1), s.u) * t / 50;
    if (wait) cam = 0;
    let gap = 0; const te = .4 + TB; if (t >= te) gap = (10 - vf) * (t - te); else for (let i = 0; i < 40; i++) { const u = mix(t, te, (i + .5) / 40); gap -= (10 - M.speedAt(100 - s.f * clamp((u - .4) / TB, 0, 1), s.u)) * (te - t) / 40; }
    lake(g, w, h, m, Y1, cam * k);
    const xp = x + gap * k;
    if (!wait && xp > (A.x0 || 0) - 200 && xp < w + 60) { sled(g, xp, Y1, z * .9, {load: [0, 1], wind: 1}); if (xp > A.x0) pen.chip(g, '10 m/s', clamp(xp + 78 * z, A.x0 + 60, w - 60), Y1 - (small ? 46 : 82), fs, {c: GREY, W: w}); }
    if (q > 0 && q < 1) spray(g, x, Y2, z, m.t, 260);
    sled(g, x, Y2, z, {load: [s.f * (1 - q), 1], tank: 1});
    if (wait) {
      const q = still ? .62 : (m.t % 4.4) / 4.4, xw = A.x0 - 170 * z + (W + 190 * z) * q; sled(g, xw, Y1, z * .9, {load: [0, 1], wind: 1});
      pen.chip(g, '10 m/s', clamp(xw + 78 * z, A.x0 + (small ? 34 : 60), w - (small ? 34 : 60)), Y1 - (small ? 46 : 82), fs, {c: GREY, W: w});
      pen.chip(g, `물 ${trim(s.f)} kg + 썰매 ${trim(100 - s.f)} kg`, x + 84 * z, Y2 - (small ? 50 : 86), fs, {c: KG, W: w}); return;
    }
    const vy = Y2 - 38 * z, L = v * (small ? 5 : 11); if (v > .3) { shot(g, x + 172 * z, vy, x + 172 * z + L, vy, V, small ? 4 : 7); pen.chip(g, `${num(v, 1)} m/s`, x + 172 * z + L + (small ? 5 : 9), vy, fs, {al: 'left', c: V, W: w}); }
    if (t > te + .5 && abs(vf - 10) < .16) pen.chip(g, '나란히!', x + 84 * z, (Y1 + Y2 - (small ? 22 : 40)) / 2, fs + 1, {c: OK, W: w});
  };

  const toss = {
    k: '던지기', nick: '뒤로 던지기', s: {f: 80, n: 2, u: 10}, b: {f: 80, n: 2, u: 10}, act: 'f', cols: '1.12fr 1.08fr 1.06fr',
    n: {
      f: {i: 1, at: [0, 0], n: '던질 짐의 비율', u: '%', fmt: x => trim(x), min: 10, max: 90, step: .5, x0: 0, c: KG},
      n: {i: 1, at: [0, 1], n: '나눠 던지기', opts: ['한 번', '두 번', '잘게'], short: ['1', '2', '잘게'], c: FUEL, t: FUELT},
      k: {at: [1, 0], n: '속력 ÷ u (넓이)', u: '배', d: 2, c: AREA, f: K, e: s => { const n = many(s), d = s.f / n; return !isFinite(n) ? `ln(100 ÷ ${tint(KG, trim(left(s)))})` : n === 1 ? `${tint(KG, trim(s.f))} ÷ 100` : n === 2 ? `${trim(d, 2)} ÷ 100 + ${trim(d, 2)} ÷ ${trim(100 - d, 2)}` : `${trim(d, 2)} ÷ 100 + … + ${trim(d, 2)} ÷ ${trim(left(s) + d, 1)}`; }},
      u: {i: 1, at: [1, 1], n: '던지는 속력 u', u: 'm/s', min: 5, max: 20, step: 1, x0: 0, c: GREY},
      v: {at: [2, .5], n: '마지막 속력', u: 'm/s', d: 1, c: V, f: W1, e: s => `${tint(GREY, num(s.u) + ' m/s')} × ${tint(AREA, num(K(s), 2))}`},
    },
    l: [['f', 'k', '무엇을 얼마나 버리나'], ['n', 'k'], ['k', 'v'], ['u', 'v', '썰매에서 본 속력']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '어떻게 던져야<br>더 빨라질까요?', p: '얼음판 위의 20 kg 썰매에 짐이 80 kg 실려 있어요. 짐을 뒤로 던지면 썰매는 앞으로 가요. 던지는 속력은 언제나 썰매에서 보아 10 m/s예요.',
        s: {f: 80, n: 1, u: 10}, show: [], fix: 1, ui: {race: 1}, ask: ['80 kg을 한꺼번에', '40 kg씩 두 번에', '어떻게 던지든 같다'],
        a: {h: '나눠 던진 쪽이<br>나중에 앞질러요', show: ['v'], ui: {race: 2}, p: ['한 번에 던지면 처음에는 앞서요. 하지만 8 m/s에서 끝이에요.', '맞아요. 한꺼번에 던지면 8 m/s, 둘로 나누면 10.7 m/s예요. 왜 그럴까요?', '던진 짐은 똑같이 80 kg인데 8 m/s와 10.7 m/s로 달라요. 왜 그럴까요?']},
        go: '왜 그럴까요?',
      },
      {
        k: '한 번', h: '던지는 속력 10 m/s를<br>가벼운 쪽이 더 가져가요', p: '던진 뒤 땅에서 보면 썰매는 8, 짐은 2 m/s예요. 20 × 8 = 80 × 2로 운동량이 같아야 하니까요. 썰매의 몫은 10 m/s에 <b>던진 짐 ÷ 던지기 전 전체</b>를 곱한 값이에요.',
        s: {f: 80, n: 0, u: 10}, b: {f: 80, n: 0, u: 10}, show: ['k', 'v'], fix: 1, ui: {once: 1},
      },
      {
        k: '두 번', h: '둘째 짐은<br>가벼워진 썰매를 밀어요', p: '첫 짐은 100 kg 가운데 40 kg이라 4 m/s, 둘째 짐은 60 kg 가운데 40 kg이라 6.7 m/s예요. 똑같은 짐인데 나중에 던질수록 값어치가 커져요.',
        s: {f: 80, n: 1, u: 10}, b: {f: 80, n: 0, u: 10}, act: 'n', show: ['k', 'v'], fix: 1, ui: {twice: 1},
      },
      {
        k: '잘게', h: '잘게 나눌수록 막대가<br>곡선 아래를 꽉 채워요', p: '막대 하나의 넓이가 한 번 던져 얻는 속력이에요(u를 한 칸으로 셌어요). 나눌수록 조금씩 커지지만 끝없이 커지지는 않고 <b>1.61</b>에서 멈춰요. 곡선 1 ÷ m 아래의 넓이예요.',
        s: {f: 80, n: 2, u: 10}, b: {f: 80, n: 0, u: 10}, act: 'n', show: ['k'], lit: ['f', 'n', 'k'], fix: 1, ui: {fine: 1},
      },
      {
        k: '로켓', h: '미는 힘은 그대로인데<br>점점 더 빨라져요', p: '아주 잘게 던지는 것이 로켓이에요. 1초에 10 kg씩 10 m/s로 뿜으면 미는 힘은 10 × 10 = 100 N, 이것이 <b>추진력</b>이에요. 100 kg이 20 kg으로 가벼워지니 가속도는 1에서 5 m/s²로 커져요.',
        s: {f: 80, n: 2, u: 10}, show: ['k', 'v'], lit: ['f', 'u', 'v'], fix: 1, ui: {burn: 1},
      },
      {
        k: '절반마다', h: '무게가 절반이 될 때마다<br>똑같이 0.69u씩 빨라져요', p: '100 → 50, 50 → 25, 25 → 12.5 kg의 넓이가 모두 같아요. 가로가 절반이면 세로가 2배니까요. 이렇게 배수를 덧셈으로 바꾸는 것이 로그예요. <b>Δv = u ln(m₀/m)</b>',
        s: {f: 87.5, n: 2, u: 10}, b: {f: 50, n: 2, u: 10}, fix: 1, ui: {half: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `처음의 ${trim(s.f)}%를 던지면<br>${num(W1(s), 1)} m/s가 돼요`, p: '그래프의 손잡이를 오른쪽으로 끌면 짐이 많아져요. u를 2배로 하면 속력도 2배지만, 짐을 2배로 늘리는 것은 그렇지 않아요. <b>Δv = u ln(m₀/m)</b>',
        s: {f: 60, n: 2, u: 10}, b: {f: 80, n: 2, u: 10}, ui: {drive: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '90%가 물인 썰매는<br>몇 m/s까지 빨라질까요?', p: '물을 20 m/s로 아주 잘게 뿜어요. 처음에는 멈춰 있었어요. ln 10은 약 2.3이에요.',
            s: {f: 90, n: 2, u: 20}, b: {f: 90, n: 2, u: 20}, show: [], fix: 1, ui: {drive: 1, q: 1}, after: {q: 0}, then: m => { m.t = 0; }, ask: ['18 m/s', '46 m/s', '180 m/s'], ok: 1,
            yes: '맞았어요. 46 m/s예요', yp: '남은 질량이 10분의 1이니 m₀/m = 10이에요. 20 × ln 10 = 20 × 2.3 = 46 m/s예요. 내뿜는 속력의 2배가 넘어요.',
            why: ['90%를 한꺼번에 던졌을 때의 값이에요. 잘게 나누면 나중 것일수록 가벼운 썰매를 밀어요.', '', '20 × 90 ÷ 10으로 셌네요. 빈 썰매만 민 것이 아니라 아직 뿜지 않은 물도 함께 밀었어요.'],
          },
          {
            h: '이미 u보다 빠를 때<br>더 뿜으면 어떻게 될까요?', p: '썰매가 12 m/s로 달리고 있어요. 물은 썰매에서 보아 10 m/s로 뿜어요. 땅에서 보면 물도 썰매와 같은 쪽으로 가게 돼요.',
            s: {f: 70, n: 2, u: 10}, b: {f: 70, n: 2, u: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {gas: 1}, after: {gas: 2}, then: m => { m.t = 0; }, ask: ['여전히 빨라진다', '더는 빨라지지 않는다', '오히려 느려진다'], ok: 0,
            yes: '맞았어요. 계속 빨라져요', yp: '처음 뿜은 물은 12에서 2 m/s로 느려졌어요. 물이 잃은 운동량을 썰매가 얻으니 땅에서 본 방향과는 관계없어요. 그래서 로켓은 내뿜는 속력보다 빨라질 수 있어요.',
            why: ['', '운동량은 물의 속도가 얼마나 변했는지로 따져요. 뿜기 전의 물은 몇 m/s로 달리고 있었나요?', '물이 앞으로 가더라도 썰매보다는 느려졌어요. 느려진 만큼은 누가 얻었을까요?'],
          },
          {
            h: '10 m/s로 달리는 썰매와<br>나란히 달리게 하세요', p: '아래 썰매는 멈춰 있다가 물을 10 m/s로 아주 잘게 뿜어요. 처음 무게의 몇 %를 물로 채우면 될까요? ln 2.7은 약 1이에요.',
            s: {f: 40, n: 2, u: 10}, b: {f: 40, n: 2, u: 10}, show: [], fix: ['n', 'u'], ui: {side: 1, wait: 1}, btn: '뿜기', throw: () => .4 + TB + 1.9, after: {wait: 2}, then: m => { m.t = 0; },
            ok: m => abs(W1(m.s) - 10) < .16, yes: '맞았어요. 약 63%예요', yp: 'v = u가 되려면 ln(m₀/m) = 1, 곧 m₀/m = e ≈ 2.7이에요. 남는 것이 1 ÷ 2.7 = 0.37이니 물은 0.63이지요. 로켓은 63%를 태워야 겨우 내뿜는 속력에 닿아요.',
            no: ({s}) => (W1(s) < 10 ? `${num(W1(s), 1)} m/s라 뒤처졌어요. 물을 더 채워 보세요.` : `${num(W1(s), 1)} m/s라 앞질러 버렸어요. 물을 조금 덜어 보세요.`),
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = chartX(m); return [{id: 'f', x: G.X(100 - m.s.f), y: G.y, r: 34}]; },
    pull(m, id, x) { const G = chartX(m); m.set({f: clamp(round((100 - G.kg(x)) * 2) / 2, 10, 90)}, 'f'); if (m.t < .5 + TB || m.t > TB + 2.6) m.t = .5 + TB; },
    drop(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.race) return race(g, w, h, m);
      if (ui.once) return once(g, w, h, m);
      if (ui.twice) return twice(g, w, h, m);
      if (ui.fine) return fine(g, w, h, m);
      if (ui.burn) return burn(g, w, h, m);
      if (ui.half) return halves(g, w, h, m);
      if (ui.gas) return faster(g, w, h, m);
      if (ui.side) return beside(g, w, h, m);
      return drive(g, w, h, m);
    },
  };

  /* ══ 2. 여러 단: 처음 100 t, 모든 단이 3.5 km/s 로 내뿜는다 ══ */
  const SKY = '#3a6fb6', TANK = '#8794a1', LOAD = '#1f7f4c', BURN = '#ee8f45', U = M.U;
  const nn = s => round(s.N) + 1, RK = s => M.rocket(nn(s), s.e / 100, s.p / 100), ROOT = ['', '√', '∛'];
  const sky = (g, w, h, m, o = {}) => {
    const {A, small} = m, W = w - A.x0, q = small ? .5 : 1, d = o.cam || 0;
    if (o.high) pen.fade(g, 0, 0, w, h, '#a9c3e8', '#cfdff4', '#eaf1fa'); else pen.fade(g, 0, 0, w, h, '#c6dbf4', '#e6f0fb', '#fbf6ee');
    if (o.stars) for (let i = 0; i < 26; i++) pen.dot(g, A.x0 + W * ((i * .377 + .03) % 1), ((h * ((i * .213) % 1) + d * .5) % h + h) % h, (i % 3 ? 1.3 : 2.1) * (small ? .7 : 1), 'rgba(255,255,255,.95)');
    if (!o.bare) for (let i = 0; i < 6; i++) { const x = A.x0 + W * ((i * .37 + .1) % 1), L = h + 160, y = ((i * 137 * q + d) % L + L) % L - 80; oval(g, x, y, 58 * q, 10 * q, 'rgba(255,255,255,.7)'); oval(g, x + 16 * q, y - 8 * q, 32 * q, 12 * q, 'rgba(255,255,255,.7)'); }
    veil(g, m, h, '249,251,254');
  };
  /* 속이 보이는 로켓. (x, yb) 는 맨 아래 노즐의 끝, Z 는 크기. from 단부터 그린다. fuel[i] 는 남은 연료의 비율 */
  const sizes = (R, p) => { const f = q => cbrt(q / 100); return R.list.map(q => ({w: f(q.m0), h: f(q.m0) * (1 - R.r) + .06})).concat({w: f(p * 100) * 1.02, h: f(p * 100) * 1.9}); };
  const tall = (R, p, from = 0) => { const D = sizes(R, p); let y = 0; for (let i = from; i < D.length - 1; i++) y += D[i].h * 3.1 + D[i].w * .32; return y + D[D.length - 1].h; };
  const flame = (g, x, y, k, t, a = 1) => { const f = still ? 1 : 1 + .12 * sin(t * 31) + .07 * sin(t * 47); g.save(); g.globalAlpha *= a; for (const [b, c, l] of [[1, 'rgba(240,140,50,.75)', 1], [.66, 'rgba(255,196,84,.9)', .7], [.34, '#fffbe6', .42]]) { g.beginPath(); g.moveTo(x - k * .5 * b, y); g.quadraticCurveTo(x - k * .55 * b, y + k * 1.5 * l * f, x, y + k * 3 * l * f); g.quadraticCurveTo(x + k * .55 * b, y + k * 1.5 * l * f, x + k * .5 * b, y); g.closePath(); g.fillStyle = c; g.fill(); } g.restore(); };
  const stage = (g, x, y, D, Z, e, fuel, up) => { /* 한 단: 아래 끝 y. 위쪽 단과 잇는 고깔까지 */
    const w = D.w * Z, hh = D.h * Z * 3.1, n = w * .32, t = max(1.6, w * (.035 + e * .4)), top = y - n - hh;
    pen.area(g, [[x - w * .13, y - n], [x + w * .13, y - n], [x + w * .24, y], [x - w * .24, y]], '#5d6a77');
    if (up) pen.area(g, [[x - w / 2, top + 1], [x + w / 2, top + 1], [x + up * Z / 2, top - 0], [x - up * Z / 2, top - 0]], '#dfe5ea');
    pen.box(g, x - w / 2, top, w, hh, min(8, w * .14), TANK);
    pen.box(g, x - w / 2, top, w * .3, hh, min(8, w * .14), 'rgba(255,255,255,.22)');
    const t1 = min(t, w * .3, hh * .3), ih = hh - t1 * 2.4, iw = w - t1 * 2, iy = top + t1 * 1.2, r = max(0, min(6, iw * .16, ih * .3));
    pen.box(g, x - iw / 2, iy, iw, ih, r, '#fdf8f1');
    if (fuel > .002) { g.save(); g.beginPath(); g.roundRect(x - iw / 2, iy, iw, ih, r); g.clip(); g.fillStyle = BURN; g.fillRect(x - iw / 2, iy + ih * (1 - fuel), iw, ih * fuel); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - iw / 2, iy + ih * (1 - fuel), iw, max(1.4, ih * .012)); g.restore(); }
    return top;
  };
  const nose = (g, x, y, D, Z) => { const w = D.w * Z, hh = D.h * Z; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - hh * .42); g.quadraticCurveTo(x - w * .44, y - hh * .85, x, y - hh); g.quadraticCurveTo(x + w * .44, y - hh * .85, x + w / 2, y - hh * .42); g.lineTo(x + w / 2, y); g.closePath(); g.fillStyle = LOAD; g.fill(); pen.box(g, x - w * .24, y - hh * .4, w * .48, hh * .2, 2, '#e8f5ec'); return y - hh; };
  const ship = (g, x, yb, Z, R, s, o = {}) => {
    const D = sizes(R, s.p / 100), n = R.list.length, at = [];
    let y = yb;
    for (let i = o.from || 0; i < n; i++) { const t = stage(g, x, y, D[i], Z, s.e / 100, o.fuel ? o.fuel[i] : 1, D[i + 1].w * (i + 1 === n ? 1 : 1)); at.push([y, t]); y = t; }
    const top = nose(g, x, y, D[n], Z);
    return {at, top, y, w: D[o.from || 0].w * Z};
  };
  /* 태우고 버리는 때: 단마다 태우는 시간은 얻는 속력에 비례한다. 돌아오는 값: 지금 단, 단마다 남은 연료, 속력, 질량 */
  const clock = (R, t, o) => {
    const {t0 = .7, sec, gap = .75} = o, n = R.list.length, fuel = Array(n).fill(1);
    let a = t0, v = 0, mass = 100, now = 0, on = false, off = 0, end = t0 + sec + gap * (n - 1);
    for (let i = 0; i < n; i++) {
      const d = sec / n, q = clamp((t - a) / d, 0, 1), S = R.list[i];
      if (q > 0) { now = i; fuel[i] = 1 - q; mass = S.m0 - S.fuel * q; v = (i ? R.list[i - 1].v : 0) + U * log(S.m0 / mass); on = q < 1; if (q >= 1) off = t - a - d; }
      a += d + gap;
    }
    if (off > .25 && now < n - 1) mass = R.list[now].m2;
    return {now, fuel, v, mass, on, off, end};
  };
  /* 속력 눈금: 위로 갈수록 빠르다 */
  const TOP = 13.2;
  const gauge = (g, m, x, y0, y1, w, parts, o = {}) => {
    const {small} = m, px = small ? 13 : 15, Y = v => y1 - (y1 - y0) * v / TOP;
    pen.box(g, x, Y(TOP), w, y1 - Y(TOP), 5, 'rgba(255,255,255,.85)');
    for (let v = 0; v <= 12; v += 3) { pen.line(g, [[x - (small ? 4 : 7), Y(v)], [x, Y(v)]], '#8b97a2', 1.4); pen.text(g, `${v}`, x - (small ? 7 : 12), Y(v), px, {al: 'right', c: C.soft}); }
    let v = 0; parts.forEach((d, i) => { if (d > .01) pen.box(g, x, Y(v + d), w, Y(v) - Y(v + d), 3, i % 2 ? '#7fabf0' : V); v += d; });
    pen.line(g, [[x - 3, Y(M.NEED)], [x + w + (small ? 5 : 9), Y(M.NEED)]], OK, small ? 2.4 : 3.4, [6, 4]);
    pen.text(g, small ? '궤도 9.4' : '궤도 9.4 km/s', x + w + (small ? 8 : 14), Y(M.NEED), small ? 13 : 15.5, {al: 'left', c: OK, w: 600});
    if (v > .05 && o.tag !== 0) pen.chip(g, `${num(v, 1)}${small ? '' : ' km/s'}`, x + w + (small ? 6 : 12), Y(v) + (abs(v - M.NEED) * (y1 - y0) / TOP < (small ? 18 : 28) ? (v > M.NEED ? -1 : 1) * (small ? 18 : 27) : 0), small ? 13 : 16, {al: 'left', c: V, W: m.w});
    return Y;
  };
  const partsOf = (R, k) => { const p = []; let v = k.v; for (const S of R.list) { const d = clamp(v, 0, S.dv); p.push(d); v -= d; } return p; };

  /* 발사대 */
  const pad = (g, w, h, m) => {
    const {A, small} = m, W = w - A.x0, HH = h - A.y0, T = 4.6, t = still ? .4 : m.t % T, R = RK(m.s), gy = h - (small ? 22 : 46), Z = (HH - (small ? 40 : 84)) / tall(R, m.s.p / 100) * .92, up = t < 1.2 ? 0 : 30 * (t - 1.2) ** 2 * (small ? .5 : 1), x = A.x0 + W * .46, shake = t > .5 && t < 1.7 && !still ? sin(t * 60) * 1.2 : 0, al = fade(t, T);
    sky(g, w, h, m);
    pen.area(g, [[0, gy], [A.x0, gy - (small ? 14 : 30)], [A.x0 + W * .3, gy - (small ? 26 : 52)], [A.x0 + W * .6, gy - (small ? 12 : 26)], [w, gy - (small ? 24 : 46)], [w, gy]], '#d6e3d6');
    pen.fade(g, 0, gy, w, h - gy, '#c9c0ae', '#b8ad98'); veil(g, m, h, '249,251,254');
    /* 발사탑 */
    const bx = x + (small ? 34 : 74), th = HH * .72, bw = small ? 12 : 24;
    for (let i = 0; i < 9; i++) { const a = gy - th * i / 9, b = gy - th * (i + 1) / 9; pen.line(g, [[bx, a], [bx + bw, b], [bx + bw, a], [bx, b]], 'rgba(110,122,135,.75)', small ? 1 : 1.8); }
    for (const e of [0, bw]) pen.line(g, [[bx + e, gy], [bx + e, gy - th]], '#7d8a97', small ? 1.8 : 3.2);
    pen.box(g, x - (small ? 26 : 56), gy - (small ? 4 : 8), small ? 92 : 190, small ? 5 : 10, 2, '#7a7365');
    g.save(); g.globalAlpha = al;
    if (t > .5) { for (let i = 0; i < 16; i++) { const k = ((t - .5) * .55 + i / 16) % 1, a = min(1, (t - .5) * 2) * (1 - k) * .75 * clamp(1 - up / 700, .15, 1); g.globalAlpha = al * a; const s = i % 2 ? 1 : -1; pen.dot(g, x + s * k * (small ? 74 : 170) * (.6 + (i * .13) % .5), gy - (small ? 5 : 10) - k * (small ? 12 : 30) * ((i * .37) % 1), (small ? 8 : 18) * (.5 + k), i % 3 ? '#f4f3f0' : '#e6e2da'); } g.globalAlpha = al; }
    if (t > .5) flame(g, x + shake, gy - (small ? 6 : 10) - up, sizes(R, m.s.p / 100)[0].w * Z * .5, m.t);
    const S = ship(g, x + shake, gy - (small ? 6 : 10) - up, Z, R, m.s, {});
    g.restore();
    if (up < 4 && al > .9) { const px = small ? 13.5 : m.fs, a = S.at[0]; pen.chip(g, small ? '연료 88 t' : '연료 88.2 t', x - S.w * .5 - (small ? 8 : 18), mix(a[0], a[1], .5), px, {al: 'right', c: FUELT, W: w}); pen.chip(g, '짐 2 t', x - S.w * .5 - (small ? 8 : 18), S.y - (small ? 6 : 12), px, {al: 'right', c: LOAD, W: w}); pen.chip(g, '빈 통 9.8 t', x - S.w * .5 - (small ? 8 : 18), mix(a[0], a[1], .5) + (small ? 27 : 44), px, {al: 'right', c: '#5d6a77', W: w}); }
  };

  /* 지구 둘레의 길. 높이 200 km 에서 옆으로 떠난다 */
  const globe = (g, m, x, y, rad, v, q, o = {}) => {
    const {small, fs, w} = m, k = rad / M.RE, on = M.orbit(v), pos = (a, r) => [x + sin(a) * r * k, y - cos(a) * r * k];
    const s = g.createRadialGradient(x - rad * .35, y - rad * .4, rad * .1, x, y, rad); s.addColorStop(0, '#a9d4f0'); s.addColorStop(.75, '#6aa9d8'); s.addColorStop(1, '#5594c8');
    pen.dot(g, x, y, rad * 1.05, 'rgba(150,195,235,.35)'); pen.dot(g, x, y, rad, s);
    g.save(); g.beginPath(); g.arc(x, y, rad, 0, 7); g.clip();
    for (const [a, b, c, d, e] of [[-.45, -.35, .4, .26, .3], [.35, -.5, .3, .2, -.4], [.1, .2, .34, .24, .2], [-.5, .45, .28, .2, -.3], [.62, .25, .24, .34, .1]]) oval(g, x + a * rad, y + b * rad, c * rad, d * rad, 'rgba(142,196,140,.85)', e);
    for (const [a, b, c] of [[-.2, -.62, .4], [.4, -.1, .36], [-.35, .1, .3], [.15, .62, .42]]) oval(g, x + a * rad, y + b * rad, c * rad, .06 * rad, 'rgba(255,255,255,.7)', .1);
    g.restore();
    g.beginPath(); g.arc(x, y, M.R0 * k, 0, 7); g.strokeStyle = 'rgba(31,127,76,.55)'; g.lineWidth = small ? 1.4 : 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
    const end = on.down ?? (v <= 0 ? 0 : 2 * PI), a = end * q, p = [], n = 70, lim = (o.lim || 9) * rad;
    for (let i = 0; i <= n; i++) { const z = a * i / n; p.push(pos(z, min(on.r(z), lim / k))); }
    if (a > .01) pen.line(g, p, on.down ? PUSH : V, small ? 2.6 : 4);
    const e = p[p.length - 1], e0 = pos(0, M.R0);
    if (on.down && q >= 1) for (let i = 0; i < 7; i++) { const z = end - PI / 2 + (i - 3) * .42; pen.line(g, [[e[0] + cos(z) * (small ? 4 : 7), e[1] + sin(z) * (small ? 4 : 7)], [e[0] + cos(z) * (small ? 9 : 18), e[1] + sin(z) * (small ? 9 : 18)]], PUSH, small ? 1.6 : 2.8); }
    pen.dot(g, ...e, small ? 4 : 7, '#fff'); pen.dot(g, ...e, small ? 2.8 : 5, LOAD); void e0; void fs; void w;
    return {end: e, down: on.down != null, pos};
  };
  const fallen = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, R = RK(s), T = 7, t = still ? 6 : m.t % T, k = {v: R.v * ease((t - .3) / 1.7)}, q = clamp((t - 2.2) / 2, 0, 1), al = fade(t, T);
    sky(g, w, h, m, {high: 1, bare: 1, stars: 1});
    const rad = min(HH * .34, W * .22), gx = A.x0 + W * (small ? .7 : .68), gy = A.y0 + HH * .55;
    g.save(); g.globalAlpha = al;
    const o = globe(g, m, gx, gy, rad, R.v - M.LOSS, q);
    gauge(g, m, A.x0 + W * (small ? .1 : .12), A.y0 + (small ? 10 : 34), h - (small ? 14 : 34), small ? 22 : 40, partsOf(R, k));
    if (q >= 1) pen.chip(g, '떨어졌어요', o.end[0] + (small ? 12 : 26), o.end[1] - (small ? 12 : 24), fs, {al: 'left', c: PUSH, W: w});
    g.restore();
    pen.text(g, small ? '점선이 궤도' : '점선이 올라가야 할 궤도예요', gx, gy + rad + (small ? 16 : 32), small ? 13 : 15, {c: OK, w: 600});
  };

  /* 다 태운 뒤에 남는 것 */
  const empty = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, R = RK(s), S = R.list[0], T = 8.6, t = still ? 7 : m.t % T, q = clamp((t - .7) / 2.6, 0, 1), z = ease((t - 3.5) / 1), al = fade(t, T), Z = (HH - (small ? 38 : 84)) / tall(R, s.p / 100) * .9, x = A.x0 + W * (small ? .13 : .16), yb = h - (small ? 34 : 66);
    sky(g, w, h, m, {cam: t * 150});
    g.save(); g.globalAlpha = al;
    if (q > 0 && q < 1) flame(g, x, yb, sizes(R, s.p / 100)[0].w * Z * .46, m.t);
    ship(g, x, yb, Z, R, s, {fuel: [1 - q]});
    /* 질량 기둥 */
    const y1 = h - (small ? 16 : 40), y0 = A.y0 + (small ? 20 : 40), bx = A.x0 + W * (small ? .3 : .37), bw = small ? 30 : 58, k = (y1 - y0) / 100, f = S.fuel * (1 - q), px = small ? 13.5 : fs;
    const seg = (X, wd, a, b, c) => pen.box(g, X, y1 - b, wd, b - a, 2, c);
    pen.line(g, [[bx - 3, y0], [bx + bw + 3, y0]], '#8b97a2', 1.5, [4, 4]);
    seg(bx, bw, 0, 9.8 * k, TANK); seg(bx, bw, 9.8 * k, 11.8 * k, LOAD); if (f > .1) seg(bx, bw, 11.8 * k, (11.8 + f) * k, BURN);
    pen.text(g, `${num(11.8 + f, q >= 1 ? 1 : 0)} t`, bx + bw / 2, y1 - (11.8 + f) * k - (small ? 9 : 16), px, {c: KG, w: 600});
    if (f > 20) pen.text(g, '연료', bx + bw / 2, y1 - (11.8 + f / 2) * k, px, {halo: 0, c: '#5c2b00', w: 600});
    /* 남은 것을 확대 */
    if (z > 0) {
      const X = A.x0 + W * (small ? .52 : .58), wd = W * (small ? .2 : .17), kk = mix(k, (y1 - y0) / 11.8, z);
      pen.area(g, [[bx + bw, y1 - 11.8 * k], [X, y1 - 11.8 * kk], [X, y1], [bx + bw, y1]], 'rgba(120,132,145,.18)');
      seg(X, wd, 0, 9.8 * kk, TANK); seg(X, wd, 9.8 * kk, 11.8 * kk, LOAD);
      if (z >= 1) { pen.text(g, '빈 통', X + wd / 2, y1 - 4.9 * kk - (small ? 9 : 13), px + (small ? 0 : 2), {halo: 0, c: '#fff', w: 600}); pen.text(g, '9.8 t', X + wd / 2, y1 - 4.9 * kk + (small ? 9 : 14), px + (small ? 0 : 2), {halo: 0, c: '#fff', w: 600}); pen.text(g, '짐 2 t', X + wd / 2, y1 - 10.8 * kk, px, {halo: 0, c: '#fff', w: 600}); if (!small || w > 380) pen.chip(g, small ? '83%가 통' : '남은 무게의 83%가 빈 통', X + wd + (small ? 6 : 14), y1 - 4.9 * kk, small ? 13 : fs, {al: 'left', c: '#4d5964', W: w}); }
    }
    g.restore();
  };

  /* 로켓이 단을 버리며 빨라진다. 속력 눈금을 옆에 둔다. o.hide 면 숫자를 숨긴다 */
  const climb = (g, w, h, m, o = {}) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, R = RK(s), n = R.list.length, sec = 3.6, T = .7 + sec + .75 * (n - 1) + 2.6, t = still ? T - .6 : m.t % T, k = clock(R, t, {sec}), al = fade(t, T), Z = (HH - (small ? 40 : 86)) / tall(R, s.p / 100) * .92, x = A.x0 + W * (small ? .2 : .24), yb = h - (small ? 30 : 58), D = sizes(R, s.p / 100);
    sky(g, w, h, m, {cam: t * (60 + 30 * t), high: 1, stars: 1});
    g.save(); g.globalAlpha = al;
    /* 떨어져 나간 단은 제자리보다 아래로 */
    let y = yb; const base = [];
    for (let i = 0; i < n; i++) { base.push(y); y -= D[i].h * Z * 3.1 + D[i].w * Z * .32; }
    for (let i = 0; i < n - 1; i++) { const te = .7 + (i + 1) * sec / n + i * .75 + .3, u = t - te; if (u > 0 && u < 3) { g.save(); g.globalAlpha = al * clamp(1.7 - u, 0, 1); g.translate(x, base[i] + u * u * (small ? 60 : 130)); g.rotate(u * .22); stage(g, 0, 0, D[i], Z, s.e / 100, 0, 0); g.restore(); } }
    const gone = k.off > .3 && k.now < n - 1 ? k.now + 1 : k.now;
    if (k.on) flame(g, x, base[k.now], D[k.now].w * Z * .46, m.t);
    const S = ship(g, x, base[gone], Z, R, s, {fuel: k.fuel, from: gone});
    /* 단마다의 무게 */
    if (!o.hide || o.kg) R.list.forEach((q, i) => { const left = q.fuel * k.fuel[i]; if (i < gone || left < .05) return; const yy = (base[i] + (i + 1 < n ? base[i + 1] : S.y)) / 2; pen.chip(g, `${small ? '' : '연료 '}${num(left, q.fuel < 20 ? 1 : 0)} t`, x - D[i].w * Z / 2 - (small ? 5 : 14), yy, small ? 13 : fs, {al: 'right', c: FUELT}); });
    g.restore();
    const gx = A.x0 + W * (small ? .46 : .5), y0 = A.y0 + (small ? 10 : 34), y1 = h - (small ? 14 : 34);
    if (o.hide) { /* 문제: 무게만 */
      R.list.forEach((q, i) => { const yy = h - (small ? 68 : 130) - i * (small ? 74 : 150), X = A.x0 + W * .42, see = i <= k.now && (i === 0 ? t > .7 : t > .7 + i * (sec / n + .75)), a = small ? 13.5 : fs; pen.text(g, `${i ? '둘째' : '첫째'} 단`, X, yy - (small ? 15 : 30), a, {al: 'left', c: C.ink, w: 600}); pen.chip(g, o.ratio ? `무게가 ${o.ratio}분의 1로` : `${num(q.m0, q.m0 < 20 ? 1 : 0)} t → ${num(q.m1, 1)} t`, X, yy + (small ? 9 : 6), a, {al: 'left', c: see ? KG : GREY, W: w}); if (see) pen.chip(g, o.ans ? `+${num(o.ans, 1)} km/s` : '+? km/s', X + (small ? 124 : 210), yy + (small ? 9 : 6), a, {al: 'left', c: V, W: w}); });
      if (o.ans && t > k.end + .2) pen.chip(g, `${num(o.ans, 1)} + ${num(o.ans, 1)} = ${num(o.ans * 2, 1)} km/s`, A.x0 + W * .42, h - (small ? 18 : 48), small ? 15 : 20, {al: 'left', c: V, W: w});
      return;
    }
    const Y = gauge(g, m, gx, y0, y1, small ? 22 : 40, partsOf(R, k));
    if (o.ghost) { const v1 = M.rocket(1, s.e / 100, s.p / 100).v; pen.line(g, [[gx - 3, Y(v1)], [gx + (small ? 22 : 40) + 5, Y(v1)]], GREY, small ? 2 : 3); pen.text(g, small ? '한 단 7.5' : `한 단이면 ${num(v1, 1)}`, gx - (small ? 7 : 12), Y(v1), small ? 13 : 15, {al: 'right', c: GREY}); }
    if (o.mass !== 0) pen.chip(g, `지금 ${num(k.mass, k.mass < 20 ? 1 : 0)} t`, gx + (small ? 78 : 200), y1 - (small ? 12 : 26), small ? 13 : fs, {al: 'left', c: KG, W: w});
  };

  /* 로그 자: 질량이 절반이 될 때마다 같은 칸 */
  const LN = log(50);
  const ruler = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, T = 9, t = still ? 8 : m.t % T, al = fade(t, T), x0 = A.x0 + W * (small ? .14 : .12), x1 = A.x0 + W * (small ? .95 : .93), X = kg => x0 + (x1 - x0) * log(100 / kg) / LN, sc = (x1 - x0) / LN, px = small ? 13 : 15.5, bh = small ? 26 : 46;
    sky(g, w, h, m, {high: 1, bare: 1});
    card(g, A.x0 + (small ? 5 : 12), A.y0 + (small ? 0 : 12), W - (small ? 10 : 30), HH - (small ? 8 : 26), small ? 10 : 14);
    const yt = A.y0 + (small ? 14 : 44);
    for (const q of [100, 50, 25, 12.5, 6.25, 3.125, 2]) { const big = q !== 2; pen.line(g, [[X(q), yt + (small ? 9 : 14)], [X(q), A.y0 + HH * (small ? .92 : .86)]], big ? '#e0e6ec' : '#b9d8c5', 1.4); if (q > 3.2 || q === 2) pen.text(g, q === 100 ? '100 t' : `${trim(q, 1)}`, X(q), yt, px, {halo: 0, c: q === 2 ? LOAD : KG}); }
    const prog = clamp((t - .5) / 3.4, 0, 1) * LN, down = ease((t - 4.4) / 1.3);
    [1, 2].forEach((n, i) => {
      const R = M.rocket(n, s.e / 100, s.p / 100), y = A.y0 + HH * (small ? .27 : .27) + i * HH * (small ? .36 : .34), yb = y + HH * (small ? .145 : .135);
      pen.text(g, `${n}단`, x0 - (small ? 7 : 16), y, small ? 13.5 : fs, {al: 'right', halo: 0, c: C.ink, w: 600});
      let a = 0, acc = 0;
      g.save(); g.globalAlpha = al;
      const seg = (L, c, isB, k) => {
        const cut = clamp(prog - a, 0, L), xa = x0 + a * sc;
        if (cut > .005) { pen.box(g, xa + 1, y - bh / 2, cut * sc - 2, bh, 4, c); if (cut >= L - 1e-6 && L * sc > (small ? 24 : 40)) pen.text(g, isB ? '태우기' : small ? '통' : '통 버리기', xa + L * sc / 2, y, L * sc > (small ? 44 : 74) ? px : px - 0, {halo: 0, c: isB ? '#5c2b00' : '#fff', w: 600}); }
        /* 주황 칸만 아래로 모은다 */
        if (isB && down > 0) { const xx = mix(xa, x0 + acc * sc, down), yy = mix(y, yb, down); pen.box(g, xx + 1, yy - bh / 2, L * sc - 2, bh, 4, k ? '#f4b078' : BURN); }
        a += L; if (isB) acc += L;
      };
      R.list.forEach((q, k) => { seg(log(q.m0 / q.m1), BURN, 1, k); seg(log(q.m1 / q.m2), TANK, 0, k); });
      if (down >= 1) { pen.text(g, small ? `${num(R.v, 1)} km/s` : `3.5 × ${num(R.v / U, 2)} = ${num(R.v, 1)} km/s`, x0 + acc * sc / 2, yb, small ? 13 : 16, {halo: 0, c: '#5c2b00', w: 600}); }
      g.restore();
    });
    if (down >= 1 && al > .95) [0, 1].forEach(i => { const X9 = x0 + M.NEED / U * sc, yb = A.y0 + HH * (small ? .27 : .27) + i * HH * (small ? .36 : .34) + HH * (small ? .145 : .135); pen.line(g, [[X9, yb - bh * .66], [X9, yb + bh * .66]], OK, small ? 2.6 : 3.6, [6, 4]); if (!i) pen.text(g, small ? '9.4' : '궤도 9.4 km/s', X9 + (small ? 5 : 10), yb, small ? 13 : 15.5, {al: 'left', halo: 4, c: OK, w: 600}); });
  };

  /* 속력의 탑: 한 단, 두 단, 세 단 */
  const tower = (g, w, h, m) => {
    const {A, small, fs, s} = m, W = w - A.x0, HH = h - A.y0, T = 7.6, t = still ? 6 : m.t % T, al = fade(t, T), y1 = h - (small ? 26 : 44), y0 = A.y0 + (small ? 34 : 70), Y = v => y1 - (y1 - y0) * v / TOP, lim = M.limit(s.e / 100, s.p / 100), px = small ? 13 : 15.5, xa = A.x0 + W * (small ? .02 : .04);
    sky(g, w, h, m, {high: 1, stars: 1, cam: 0});
    pen.box(g, A.x0 ? A.x0 - 20 : 0, y1, w, h, 0, '#c9c0ae'); veil(g, m, h, '249,251,254');
    for (const [v, c, tx] of [[M.NEED, OK, small ? '궤도 9.4' : '궤도 9.4 km/s'], [lim, AREA, small ? '한계 12.3' : `끝없이 나눠도 ${num(lim, 1)} km/s`]]) { pen.line(g, [[xa, Y(v)], [w - (small ? 8 : 24), Y(v)]], c, small ? 2 : 3, [7, 5]); pen.text(g, tx, xa + 2, Y(v) - (small ? 9 : 14), px, {al: 'left', c, w: 600}); }
    [1, 2, 3].forEach((n, i) => {
      const R = M.rocket(n, s.e / 100, s.p / 100), x = A.x0 + W * (small ? .36 + i * .25 : .4 + i * .22), v = min(R.v, max(0, t - .5) * 3.6), bw = small ? 36 : 50;
      let a = 0; const now = R.list.findIndex(q => v < q.v - 1e-9), from = now < 0 ? n - 1 : now;
      g.save(); g.globalAlpha = al;
      R.list.forEach((q, k) => { const d = clamp(v - a, 0, q.dv); if (d > .01) pen.box(g, x - bw / 2, Y(a + d), bw, Y(a) - Y(a + d) - 1, 3, k % 2 ? '#7fabf0' : V); if (d >= q.dv - 1e-6 && Y(a) - Y(a + d) > (small ? 16 : 22)) pen.text(g, `+${num(q.dv, 1)}`, x, (Y(a) + Y(a + d)) / 2, px, {halo: 0, c: k % 2 ? '#0e3470' : '#fff', w: 600}); a += q.dv; });
      const Z = (small ? 46 : 96) / tall(M.rocket(3, .1, .02), .02), D = sizes(R, s.p / 100), yb = Y(v) - 1;
      if (now >= 0 && t > .5) flame(g, x, yb, D[from].w * Z * .4, m.t + i, .8);
      ship(g, x, yb - (now >= 0 && t > .5 ? (small ? 3 : 6) : 0), Z, R, s, {from, fuel: R.list.map((q, k) => (k < from ? 0 : k > from ? 1 : clamp(1 - (v - (q.v - q.dv)) / q.dv, 0, 1)))});
      g.restore();
      pen.text(g, now < 0 && al > .9 ? `${n}단 ${num(R.v, 1)}${small ? '' : ' km/s'}` : `${n}단`, x, y1 + (small ? 13 : 22), small ? 13.5 : fs, {halo: 0, c: now < 0 && al > .9 ? '#174a9c' : '#4b4231', w: 600});
    });
  };

  /* 바꿔 보기와 문제: 로켓 → 로그 자 → 지구 둘레의 길 */
  const launch = (g, w, h, m, o = {}) => {
    const {A, small, fs, s, ui} = m, W = w - A.x0, HH = h - A.y0, R = RK(s), n = R.list.length, sec = 3, B = .5 + sec + .5 * (n - 1), T = B + 4, wait = ui.wait === 1, t = wait ? 0 : still ? T - .5 : ui.wait === 2 || ui.free ? m.t % T : min(m.t, T - .4), k = clock(R, t, {t0: .5, sec, gap: .5}), al = wait ? 1 : fade(t, T), Z = (HH - (small ? 30 : 76)) / tall(R, s.p / 100) * .88, x = A.x0 + W * (small ? .11 : .13), yb = h - (small ? 26 : 50), D = sizes(R, s.p / 100);
    sky(g, w, h, m, {high: 1, stars: 1, cam: wait ? 0 : t * 90});
    g.save(); g.globalAlpha = al;
    let y = yb; const base = []; for (let i = 0; i < n; i++) { base.push(y); y -= D[i].h * Z * 3.1 + D[i].w * Z * .32; }
    for (let i = 0; i < n - 1; i++) { const u = t - (.5 + (i + 1) * sec / n + i * .5 + .2); if (u > 0 && u < 2) { g.save(); g.globalAlpha = al * clamp(1.4 - u, 0, 1); g.translate(x, base[i] + u * u * (small ? 60 : 130)); g.rotate(-u * .22); stage(g, 0, 0, D[i], Z, s.e / 100, 0, 0); g.restore(); } }
    const from = k.off > .2 && k.now < n - 1 ? k.now + 1 : k.now;
    if (k.on) flame(g, x, base[k.now], D[k.now].w * Z * .46, m.t);
    ship(g, x, base[from], Z, R, s, {fuel: k.fuel, from});
    g.restore();
    /* 로그 자 한 줄 */
    const lx = A.x0 + W * (small ? .25 : .27), lw = w - lx - (small ? 8 : 26), ly = A.y0 + (small ? 34 : 72), lh = small ? 20 : 34, full = log(1 / (s.p / 100)), sc = lw / log(100), px = small ? 13 : 15;
    card(g, lx - (small ? 5 : 12), A.y0 + (small ? 0 : 10), lw + (small ? 10 : 24), small ? 50 : 98, small ? 8 : 12);
    for (const q of [100, 50, 20, 10, 5, 2, 1]) if (q >= s.p - 1e-9 || q === 100) { pen.text(g, q === 100 ? '100 t' : `${q}`, lx + log(100 / q) * sc + (q === 100 ? (small ? 12 : 14) : 0), A.y0 + (small ? 12 : 30), px, {halo: 0, c: KG}); pen.line(g, [[lx + log(100 / q) * sc, ly - lh / 2 - (small ? 3 : 6)], [lx + log(100 / q) * sc, ly - lh / 2]], '#93a0ab', 1.3); }
    pen.box(g, lx, ly - lh / 2, full * sc, lh, 4, '#eef1f4');
    let a = 0; const at = log(100 / k.mass); g.save(); g.globalAlpha = al;
    R.list.forEach((q, i) => { for (const [L, c] of [[log(q.m0 / q.m1), i % 2 ? '#f4b078' : BURN], [log(q.m1 / q.m2), TANK]]) { const last = i === n - 1 && c === TANK, d = last ? (t > B ? L : 0) : clamp(at - a, 0, L); if (d > .003) pen.box(g, lx + a * sc + .7, ly - lh / 2, d * sc - 1.4, lh, 3, c); a += L; } });
    g.restore();
    /* 지구 */
    const top = A.y0 + (small ? 54 : 116), ah = h - top - (small ? 4 : 14), rad = min(ah * (small ? .3 : .3), lw * .2), gx = lx + lw * (small ? .72 : .68), gy = top + ah * (small ? .54 : .54), q = clamp((t - B - .2) / 2.2, 0, 1);
    g.save(); g.beginPath(); g.rect(lx - 12, top, w, h - top); g.clip(); g.globalAlpha = al;
    const O = globe(g, m, gx, gy, rad, R.v - M.LOSS, t > B ? q : 0, {lim: 1.75});
    g.restore();
    const vx = lx + (small ? 0 : 6), vy = top + ah * (small ? .3 : .3);
    pen.chip(g, `${num(wait ? 0 : k.v, 1)} km/s`, vx, vy, small ? 15 : 22, {al: 'left', c: V, W: w});
    pen.text(g, small ? '궤도 9.4 km/s' : '궤도까지 9.4 km/s', vx + (small ? 2 : 6), vy + (small ? 23 : 38), small ? 13 : 15.5, {al: 'left', c: OK, w: 600});
    if (t > B + 1.2 && al > .9) pen.chip(g, O.down ? '떨어져요' : '궤도에 올랐어요', vx, vy + (small ? 48 : 80), small ? 13.5 : fs, {al: 'left', c: O.down ? PUSH : OK, W: w});
    if (ui.free === 1 && !small) pen.text(g, '길은 200 km 높이에서 옆으로 쏜 셈이에요', w - 22, h - 12, 14.5, {al: 'right', c: C.soft});
    void o;
  };

  const stages = {
    k: '여러 단', nick: '여러 단 로켓', s: {N: 0, p: 2, e: 10}, b: {N: 0, p: 2, e: 10}, act: 'N', cols: '1fr .95fr .95fr 1.1fr',
    n: {
      N: {i: 1, at: [0, 0], n: '단의 수', opts: ['한 단', '두 단', '세 단'], short: ['1', '2', '3'], c: SKY},
      p: {i: 1, at: [0, 1], n: '실어 나를 짐', u: 't', fmt: x => trim(x), min: 1, max: 5, step: .5, x0: 1, c: LOAD},
      e: {i: 1, at: [1, 0], n: '빈 통의 비율', u: '%', min: 5, max: 20, step: 1, x0: 5, c: GREY},
      r: {at: [1, 1], n: '한 단에서 남길 비율', u: '', d: 2, c: LOAD, f: s => RK(s).r, e: s => (nn(s) === 1 ? `${tint(LOAD, trim(s.p))} ÷ 100` : nn(s) === 2 ? `√(${trim(s.p / 100, 3)})` : `${trim(s.p / 100, 3)}의 세제곱근`)},
      k: {at: [2, .5], n: '한 단의 m₀/m', u: '배', d: 1, c: FUEL, t: FUELT, f: s => RK(s).k, e: s => `1 ÷ (${tint(LOAD, num(RK(s).r, 2))} + ${tint(GREY, trim(s.e / 100, 2))} × ${num(1 - RK(s).r, 2)})`},
      v: {at: [3, .5], n: '마지막 속력', u: 'km/s', d: 1, c: V, f: s => RK(s).v, e: s => `${tint(SKY, nn(s) + '단')} × 3.5 × ln ${tint(FUELT, num(RK(s).k, 1))}`, under(g, x, y, w) { const Y = y(M.NEED); pen.line(g, [[4, Y], [w - 4, Y]], OK, 1.6, [4, 3]); }, hi: () => 14, lo: () => 0},
    },
    l: [['N', 'r'], ['p', 'r', '나눠서 줄여요'], ['e', 'k', '끌고 가는 통'], ['r', 'k'], ['k', 'v', '단마다 u ln(m₀/m)씩']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '한 단짜리 로켓은<br>궤도에 오를 수 있을까요?', p: '100 t 로켓의 88.2 t이 연료예요. 3.5 km/s로 내뿜어요. 궤도에 오르려면 중력과 공기로 잃는 몫까지 약 9.4 km/s가 필요해요.',
        s: {N: 0, p: 2, e: 10}, show: [], fix: 1, ui: {pad: 1}, ask: ['넉넉히 오른다', '아슬아슬하게 오른다', '오르지 못한다'],
        a: {h: '7.5 km/s밖에 안 돼서<br>다시 떨어져요', show: ['v'], ui: {fall: 1}, p: ['거의 모두가 연료인데도 모자라요. 속력은 m₀/m의 로그로만 늘어서 연료를 더 실어도 조금씩만 커져요.', '3.5 × ln(100 ÷ 11.8) = 7.5 km/s로 꽤 모자라요. 무엇이 발목을 잡았을까요?', '맞아요. 88%가 연료인데도 3.5 × ln(100 ÷ 11.8) = 7.5 km/s예요. 무엇이 발목을 잡았을까요?']},
        go: '무엇이 문제일까요?',
      },
      {
        k: '빈 통', h: '마지막에는 연료를<br>빈 통을 미는 데 써요', p: '다 태우고 남은 11.8 t 가운데 9.8 t이 빈 통과 엔진이에요. 실어 나를 짐은 2 t뿐이지요. 이 무게를 끝까지 끌고 가니 m₀/m이 8.5배에서 멈춰요.',
        s: {N: 0, p: 2, e: 10}, show: ['r', 'k', 'v'], lit: ['p', 'e', 'k', 'v'], fix: 1, ui: {empty: 1},
      },
      {
        k: '떼기', h: '같은 연료, 같은 통인데<br>둘로 나누면 10.4 km/s예요', p: '첫째 단의 연료를 다 쓰면 그 통을 버려요. 가벼워진 로켓이 다시 100%에서 시작하는 셈이라 한 번 더 5.2 km/s가 붙어요. 연료는 모두 88.2 t으로 똑같아요.',
        s: {N: 1, p: 2, e: 10}, b: {N: 0, p: 2, e: 10}, fix: 1, ui: {climb: 1},
      },
      {
        k: '로그 자', h: '통을 일찍 버릴수록<br>태우는 칸이 길어져요', p: '가로는 무게예요. 절반이 될 때마다 한 칸씩 가요. 100 t에서 2 t까지 가는 길은 같은데, <b>주황은 빨라지는 칸</b>이고 회색은 통을 버리느라 그냥 가벼워진 칸이에요.',
        s: {N: 1, p: 2, e: 10}, b: {N: 0, p: 2, e: 10}, fix: 1, ui: {ruler: 1},
      },
      {
        k: '세 단', h: '단을 더 나누면<br>갈수록 조금씩만 늘어요', p: '두 단으로 나누면 2.9, 세 단이면 0.8 km/s 더 빨라져요. 끝없이 나눠도 12.3 km/s를 넘지 못해요. 단마다 엔진이 필요해서 실제 로켓은 두세 단이 많아요.',
        s: {N: 2, p: 2, e: 10}, b: {N: 1, p: 2, e: 10}, fix: 1, ui: {tower: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const v = RK(s).v; return `${['한 단', '두 단', '세 단'][round(s.N)]}으로 ${num(v, 1)} km/s,<br>${v >= M.NEED ? '궤도에 올라요' : '궤도에 못 올라요'}`; }, p: '빈 통을 가볍게, 짐을 적게 해 보세요. 한 단으로 오르려면 통을 5%까지 줄이고도 짐은 1.5 t뿐이에요. 단마다 얻은 속력을 더해요. <b>v = Σ u ln(m₀/m)</b>',
        s: {N: 1, p: 4, e: 10}, b: {N: 0, p: 2, e: 10}, ui: {launch: 1, free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 단이 저마다 5배씩<br>가벼워지면 몇 km/s일까요?', p: '이번 로켓은 3 km/s로 내뿜어요. 첫째 단도 둘째 단도 연료를 다 태우면 그때 무게의 5분의 1이 돼요. ln 5는 약 1.6이에요.',
            s: {N: 1, p: 1.2, e: 10}, b: {N: 1, p: 1.2, e: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {climb: 1, hide: 1, ratio: 5}, after: {ans: 4.8}, then: m => { m.t = 0; }, ask: ['4.8 km/s', '6.9 km/s', '9.6 km/s'], ok: 2,
            yes: '맞았어요. 9.6 km/s예요', yp: '한 단에서 3 × 1.6 = 4.8 km/s씩 두 번이에요. 4.8 + 4.8 = 9.6 km/s지요. 한 단짜리로 이만큼 내려면 25배 가벼워져야 해요.',
            why: ['한 단이 얻은 속력이에요. 둘째 단도 그만큼 더 빨라져요.', '5 + 5 = 10배로 셌네요. 5분의 1이 된 것이 다시 5분의 1이 되면 모두 몇 배일까요?', ''],
          },
          {
            h: '연료를 7배 태운 첫째 단은<br>속력도 7배 더 낼까요?', p: '첫째 단은 연료 77 t을 태워 100 t에서 22.7 t이 되고, 둘째 단은 10.9 t을 태워 14.1 t에서 3.2 t이 돼요. 내뿜는 속력은 같아요.',
            s: {N: 1, p: 2, e: 10}, b: {N: 1, p: 2, e: 10}, show: [], lit: [], fix: 1, ui: {climb: 1, hide: 1}, after: {hide: 0}, then: m => { m.t = 0; }, ask: ['첫째 단이 7배 더 낸다', '둘이 똑같이 낸다', '둘째 단이 7배 더 낸다'], ok: 1,
            yes: '맞았어요. 둘 다 5.2 km/s예요', yp: '속력은 연료의 양이 아니라 무게의 비가 정해요. 100 ÷ 22.7과 14.1 ÷ 3.2가 모두 4.4배라서 3.5 × ln 4.4 = 5.2 km/s로 같아요.',
            why: ['첫째 단은 훨씬 무거운 로켓을 밀어야 했어요. 두 단이 몇 배씩 가벼워졌는지 나눠 보세요.', '', '둘째 단은 가볍지만 태운 연료도 적어요. 몇 배씩 가벼워졌는지 나눠 보세요.'],
          },
          {
            h: '가장 튼튼한 통으로<br>궤도에 올려 보세요', p: '통을 두껍게 만들수록 안전하지만 무거워요. 두 단 로켓이 짐 2 t을 싣고도 9.4 km/s를 넘기는 가장 무거운 통의 비율을 찾아보세요.',
            s: {N: 1, p: 2, e: 6}, b: {N: 1, p: 2, e: 6}, act: 'e', show: [], fix: ['N', 'p'], ui: {launch: 1, wait: 1}, btn: '발사', throw: () => .5 + 3 + .5 + 2.6, after: {wait: 2}, then: m => { m.t = 0; },
            ok: m => m.s.e === 13, yes: '맞았어요. 13%까지 괜찮아요', yp: '13%면 9.6, 14%면 9.4에 조금 못 미쳐요. 통이 1% 무거워질 때마다 약 0.25 km/s씩 잃어요. 로켓 통을 음료수 캔처럼 얇게 만드는 까닭이에요.',
            no: ({s}) => (s.e > 13 ? `${num(RK(s).v, RK(s).v > 9.3 ? 2 : 1)} km/s라 모자라서 떨어졌어요. 통을 조금 가볍게 해 보세요.` : `${num(RK(s).v, 1)} km/s로 궤도에 올랐어요. 통을 더 두껍게 해도 될까요?`),
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.pad) return pad(g, w, h, m);
      if (ui.fall) return fallen(g, w, h, m);
      if (ui.empty) return empty(g, w, h, m);
      if (ui.climb) return climb(g, w, h, m, ui.hide ? {hide: 1, ratio: ui.ratio, ans: ui.ans} : {ghost: 1});
      if (ui.ruler) return ruler(g, w, h, m);
      if (ui.tower) return tower(g, w, h, m);
      return launch(g, w, h, m);
    },
  };
  Flow.add('X11-02', {parts: [toss, stages]});
})();
