/* M15-01 탈출 속도: ① 같은 빠르기로 여러 천체에서 쏘아 올리기 ② 공기 분자와 탈출 속도, 달에 공기가 없는 까닭.
   ①의 높이와 천체의 크기는 한 화면 안에서 같은 비율이다. ②의 분자는 크게 부풀리고 시간은 아주 빠르게 감았다. 계산은 M15-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M15_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt, exp, hypot} = Math;
  const VEL = C.blue, BODY = '#7a5a34', COST = C.plum, ESC = C.red, KE = C.orange, KET = C.orangeT, HIGH = C.green, GASC = '#2f7f86', SKY = '247,249,254';
  const body = x => M.BODY[clamp(round(x), 0, 4)], gas = x => M.GAS[clamp(round(x), 0, 4)];
  /* 받침이 있으면 「은」 */
  const jo = (t, a, b) => t + ((t.charCodeAt(t.length - 1) - 0xac00) % 28 ? a : b);
  const km = v => (v >= 1e4 ? num(round(v / 100) * 100) : num(round(v / 10) * 10)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const mj = v => (v >= 100 ? num(round(v / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : num(v, 1));
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const veil = (g, x0, h, c) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h);
  };
  const stars = (g, w, h, a = 1) => { for (let i = 0; i < 52; i++) pen.dot(g, (i * 137.5 + 40) % w, (i * 71.3 + 13) % h, i % 5 ? 1.2 : 2, `rgba(255,255,255,${.95 * a})`); };

  /* ── 천체 ── */
  const LOOK = [
    {c: ['#d9dbe0', '#a9adb7'], sky: ['#a9b3df', '#dcdff3']},
    {c: ['#e6b768', '#b98338'], sky: ['#c3b3dd', '#f3dfba']},
    {c: ['#d98a5c', '#a9593a'], sky: ['#bdb6e0', '#f2d6c4']},
    {c: ['#5fa3dc', '#2f6fb4'], sky: ['#9fb4ec', '#d5e8fb']},
    {c: ['#e3c9a4', '#b98c62'], sky: ['#b9b4e2', '#f0e0cb']},
  ];
  const oval = (g, x, y, a, b, r, c) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  /* 온 모습 */
  const globe = (g, k, x, y, R) => {
    const s = g.createRadialGradient(x - R * .35, y - R * .4, R * .1, x, y, R * 1.05); s.addColorStop(0, LOOK[k].c[0]); s.addColorStop(1, LOOK[k].c[1]);
    pen.dot(g, x, y, R, s);
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    if (k === 0) for (const [u, v, r] of [[-.4, -.3, .24], [.3, .1, .3], [-.15, .5, .18], [.45, -.5, .14]]) oval(g, x + u * R, y + v * R, r * R, r * R * .85, 0, 'rgba(120,126,140,.4)');
    if (k === 2) { oval(g, x, y - R * .98, R * .4, R * .16, 0, '#fff4ec'); for (const [u, v, a, b] of [[-.3, .1, .5, .14], [.4, -.2, .34, .1], [.2, .5, .4, .1]]) oval(g, x + u * R, y + v * R, a * R, b * R, .2, 'rgba(120,58,36,.4)'); }
    if (k === 3) { for (const [u, v, a, b, r] of [[-.35, -.35, .38, .22, .4], [-.15, .35, .2, .36, .2], [.5, -.15, .3, .34, -.2]]) oval(g, x + u * R, y + v * R, a * R, b * R, r, '#6fb277'); for (const [u, v, a] of [[0, -.65, .6], [.2, .1, .55], [-.3, .7, .5]]) oval(g, x + u * R, y + v * R, a * R, .07 * R, .1, 'rgba(255,255,255,.75)'); }
    if (k === 4) { for (const [v, t, c] of [[-.66, .14, '#c79a6c'], [-.3, .2, '#b9835a'], [.12, .14, '#cfa77b'], [.42, .16, '#bb895f'], [.76, .12, '#c79a6c']]) { g.fillStyle = c; g.fillRect(x - R, y + (v - t / 2) * R, R * 2, t * R); } oval(g, x + R * .3, y + R * .44, R * .2, R * .11, 0, '#c65f42'); }
    g.restore();
  };
  /* 땅의 둥근 등성이. yb 는 꼭대기의 높이, R 은 화면의 반지름 */
  const cap = (g, k, x, yb, R, w, h, small) => {
    const y = yb + R, q = small ? .5 : 1, P = (a, d) => { const t = -PI / 2 + a / R; return [x + cos(t) * (R - d), y + sin(t) * (R - d), t + PI / 2]; };
    if (k === 1 || k === 3 || k === 4) { const s = g.createRadialGradient(x, y, max(1, R - 2), x, y, R + 34 * q); const c = ['', '240,190,110', '', '130,195,250', '240,214,176'][k]; s.addColorStop(0, `rgba(${c},.75)`); s.addColorStop(1, `rgba(${c},0)`); pen.dot(g, x, y, R + 34 * q, s); }
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    pen.fade(g, x - min(R, w), yb, min(R, w) * 2, max(4, min(R * 2, h - yb + 40)), ...LOOK[k].c);
    const el = (a, d, rx, ry, c) => { if (a > R * 1.5) return; const [u, v, t] = P(a * q, d * q); oval(g, u, v, rx * q, ry * q, t, c); };
    if (k === 0) for (const [a, d, r] of [[-190, 24, 26], [-90, 12, 14], [-30, 34, 20], [66, 16, 18], [150, 34, 24], [240, 14, 12]]) { el(a, d, r, r * .34, 'rgba(120,126,140,.55)'); el(a, d + 2, r * .72, r * .2, 'rgba(150,156,168,.8)'); }
    if (k === 1) for (const [a, d, r] of [[-120, 22, 90], [60, 38, 110], [190, 14, 60]]) el(a, d, r, 7, 'rgba(160,104,40,.4)');
    if (k === 2) for (const [a, d, r] of [[-170, 20, 60], [-20, 36, 80], [110, 14, 46], [220, 34, 50]]) el(a, d, r, 8, 'rgba(120,58,36,.4)');
    if (k === 3) { for (const [a, d, r, b] of [[-170, 16, 70, 12], [-20, 34, 90, 12], [150, 18, 80, 13]]) el(a, d, r, b, '#6fb277'); for (const [a, d, r] of [[-90, 8, 60], [80, 28, 70], [250, 10, 50]]) el(a, d, r, 5, 'rgba(255,255,255,.8)'); }
    if (k === 4) for (const [d, c] of [[10, '#c79a6c'], [26, '#b9835a'], [44, '#cfa77b']]) { g.beginPath(); g.arc(x, y, R - d * q, 0, 7); g.strokeStyle = c; g.lineWidth = 7 * q; g.stroke(); }
    g.restore();
  };

  /* ── ① 쏘아 올리기 ── */
  /* 한 칸: (x0, x1) 안에서 b 천체의 v km/s 공. o.view 화면에 담을 높이(km), o.t 지난 시간(화면 초), o.k 화면 1초가 실제 몇 초 */
  const lane = (g, k, v, x0, x1, top, yb, h, m, o) => {
    const {small} = m, b = M.BODY[k], z = (yb - top) / o.view, R = b.R * z, cx = o.cx || (x0 + x1) / 2, c = M.climb(v, b, o.view * 1.25), t = min(o.t * o.k, c.T), hh = M.at(c, t), y = yb - hh * z, s = M.speedAt(v, b, hh), down = !c.out && t > c.T / 2;
    g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, h); g.clip();
    pen.fade(g, x0, 0, x1 - x0, h, ...LOOK[k].sky); stars(g, x1, yb * .8, .9);
    cap(g, k, cx, yb, R, x1 - x0, h, small);
    /* 발사대 */
    const q = small ? .55 : 1; pen.area(g, [[cx - 15 * q, yb + 5 * q], [cx + 15 * q, yb + 5 * q], [cx + 9 * q, yb - 6 * q], [cx - 9 * q, yb - 6 * q]], '#5b6673');
    const pk = c.out ? y : yb - min(c.h0, down ? c.h0 : hh) * z;
    pen.line(g, [[cx, yb - 6 * q], [cx, max(-20, pk)]], 'rgba(255,255,255,.75)', small ? 3 : 6); pen.line(g, [[cx, yb - 6 * q], [cx, max(-20, pk)]], 'rgba(224,112,28,.55)', small ? 1.6 : 3, [6, 6]);
    if (y > -30) {
      const L = max(small ? 12 : 22, s * (small ? 6 : 11)) * (s > .15 ? 1 : 0), e = down ? 1 : -1;
      if (L && o.num !== 0) pen.arrow(g, cx + 22 * q, y - e * L * .2, cx + 22 * q, y + e * L * .8, VEL, small ? 3 : 5);
      pen.ball(g, cx, y, small ? 6 : 10, '#f0943a');
      if (o.num !== 0 && y > top - 4) pen.chip(g, `${num(s, 1)} km/s`, cx + 36 * q, clamp(y, top + (small ? 26 : 34), yb - 18 * q), small ? 13 : 16, {al: 'left', c: VEL, W: x1});
    }
    if (o.peak && !c.out && t > c.T / 2) { const Y = yb - c.h0 * z; pen.line(g, [[cx - 24 * q, Y], [cx + 24 * q, Y]], HIGH, small ? 2 : 3); pen.chip(g, `${km(c.h0)} km`, cx - 32 * q, Y, small ? 13 : 16, {al: 'right', c: HIGH, W: x1}); }
    g.restore();
    return {c, cx, y, s, t, hh};
  };
  const viewOf = (v, b) => { const q = M.top(v, b); return Number.isFinite(q) ? max(3000, q * 1.28) : max(4500, b.R * 1.7); };
  /* 두 칸 견주기: 달과 지구에서 같은 빠르기로 */
  const pair = (g, w, h, m, go) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 0 : 6), W = w - x0, top = A.y0 + (small ? 30 : 56), yb = h - (small ? 30 : 58), T = 4.6, t = still ? 1.7 : go ? m.t % T : 0, px = small ? 13.5 : 18;
    [[0, 0], [3, 1]].forEach(([k, i]) => {
      const a = x0 + W * i / 2, z = a + W / 2 - (i ? 0 : small ? 3 : 6);
      lane(g, k, s.v, a, z, top, yb, h, m, {view: 4300, t, k: 330, num: go ? 1 : 0, peak: go});
      pen.chip(g, go ? (k ? '지구: 되돌아와요' : '달: 돌아오지 않아요') : M.BODY[k].n, (a + z) / 2, small ? 17 : A.y0 + 12, px, {c: k ? '#235fa0' : '#5a6070', W: w});
      if (!go) { pen.arrow(g, (a + z) / 2, yb - (small ? 14 : 24), (a + z) / 2, yb - (small ? 66 : 124), VEL, small ? 4 : 7); pen.chip(g, `${num(s.v)} km/s`, (a + z) / 2 + (small ? 12 : 22), yb - (small ? 44 : 84), px, {al: 'left', c: VEL, W: w}); }
    });
  };
  /* 한 천체에서 쏘고, 오른쪽에 1 kg 의 에너지 기둥 */
  const single = (g, w, h, m, o) => {
    const {A, small, s} = m, k = P4[clamp(round(s.p), 0, 3)], b = M.BODY[k], v = s.v, top = A.y0 + (small ? 14 : 14), yb = h - (small ? 26 : 50), cw = small ? 118 : 236, x1 = w - cw - (small ? 8 : 22), view = viewOf(v, b), c0 = M.climb(v, b, view * 1.25), dur = c0.out ? 3.4 : 4.2, kk = c0.T / dur, cyc = dur + (c0.out ? 1.2 : .9), t = still ? dur * .36 : o.once ? min(m.t, dur) : m.t % cyc;
    pen.fade(g, 0, 0, w, h, ...LOOK[k].sky);
    const L = lane(g, k, v, A.x0 - (small ? 0 : 60), w, top, yb, h, m, {view, t: o.wait ? 0 : t, k: kk, cx: A.x0 + (x1 - A.x0) * (small ? .42 : .4), peak: 1, num: o.wait ? 0 : 1});
    pen.chip(g, b.n, A.x0 + (x1 - A.x0) * (small ? .42 : .4), yb + (small ? 13 : 26), small ? 13.5 : 18, {c: BODY, W: w});
    if (c0.out && !o.wait && t > dur * .8) pen.chip(g, small ? '빠져나갔어요' : '우주로 빠져나갔어요', A.x0 + (x1 - A.x0) * (small ? .42 : .4), top + (small ? 8 : 22), small ? 13.5 : 18, {c: HIGH, W: w});
    /* 에너지 기둥 */
    const cx = x1 + (small ? 2 : 6), cy = A.y0 + (small ? 0 : 8), ch = h - cy - (small ? 8 : 22), px = small ? 13 : 15, D = M.cost(b.ve), K0 = M.kin(v), base = cy + ch - (small ? 12 : 22), H = ch - (small ? 52 : 88), z = H / max(D * 1.18, K0), bw = small ? 30 : 62, bx = cx + (small ? 9 : 22);
    card(g, cx, cy, cw, ch); pen.text(g, small ? '1 kg의 에너지' : '1 kg이 가진 에너지', cx + cw / 2, cy + (small ? 13 : 24), px + (small ? 0 : 1), {halo: 0, w: 600});
    const K = o.wait ? K0 : min(K0, M.kin(L.s)), up = K0 - K;
    pen.box(g, bx - 2, base - H - 2, bw + 4, H + 4, 5, '#eef1f5');
    g.fillStyle = HIGH; g.fillRect(bx, base - up * z, bw, up * z); g.fillStyle = KE; g.fillRect(bx, base - K0 * z, bw, K * z);
    const y = base - D * z; pen.line(g, [[bx - (small ? 4 : 8), y], [cx + cw - (small ? 6 : 14), y]], COST, small ? 2 : 3, [6, 4]);
    const tx = bx + bw + (small ? 5 : 12), near = y + (small ? 32 : 46) > base ? -1 : 1;
    pen.text(g, small ? '꺼내려면' : '꺼내는 데 드는', tx, y + near * (small ? 11 : 16), px, {al: 'left', halo: 0, c: COST}); pen.text(g, `${mj(D)}${small ? '' : ' MJ'}`, tx, y + near * (small ? 11 : 16) + (near > 0 ? 1 : -1) * (small ? 15 : 21), small ? 14 : 18, {al: 'left', halo: 0, w: 600, c: COST});
    const ky = clamp(base - (up + K / 2) * z, cy + (small ? 40 : 60), base - (small ? 6 : 10)), clash = abs(ky - y - near * (small ? 18 : 26)) < (small ? 30 : 40);
    if (o.lab && !clash && K * z > (small ? 12 : 16)) { pen.text(g, '빠르기', tx, ky, px, {al: 'left', halo: 0, w: 600, c: KET}); }
    if (o.lab && up * z > (small ? 16 : 22) && abs(base - up * z / 2 - ky) > 18) pen.text(g, '높이', tx, base - up * z / 2, px, {al: 'left', halo: 0, w: 600, c: HIGH});
  };
  /* 휘발유로 바꾸어 견주기. 그릇은 모두 같은 비율(1 cm = u px) */
  const petrol = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 24), W = x1 - x0, yb = h - (small ? 62 : 128), u = small ? 2.7 : 5.1, px = small ? 13 : 16, F = '#e9a63a', F2 = '#f6c86c';
    pen.fade(g, 0, 0, w, yb, '#f1ecfa', '#fdfbf7'); pen.fade(g, 0, yb, w, h - yb, '#ece3d6', '#f8f4ec'); pen.box(g, 0, yb, w, small ? 5 : 9, 0, '#c9a77e');
    const at = [.08, .25, .43, .755].map(q => x0 + W * q), grow = still ? 1 : clamp(m.t / 1.2, 0, 1);
    /* 종이컵 반 컵 */
    const cup = (x, f) => { const H = 8 * u, a = 3.6 * u, b = 2.6 * u, y = yb - H * f; pen.area(g, [[x - a, yb - H], [x + a, yb - H], [x + b, yb], [x - b, yb]], 'rgba(255,255,255,.9)'); pen.area(g, [[x - mix(b, a, f), y], [x + mix(b, a, f), y], [x + b, yb], [x - b, yb]], F); g.strokeStyle = '#b9c0c9'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - a, yb - H); g.lineTo(x - b, yb); g.lineTo(x + b, yb); g.lineTo(x + a, yb - H); g.closePath(); g.stroke(); };
    const bottle = (x, H, R, f) => { const n = R * .38, sh = H * .74; g.save(); g.beginPath(); g.moveTo(x - R, yb); g.lineTo(x - R, yb - sh); g.quadraticCurveTo(x - R, yb - H * .88, x - n, yb - H * .92); g.lineTo(x - n, yb - H); g.lineTo(x + n, yb - H); g.lineTo(x + n, yb - H * .92); g.quadraticCurveTo(x + R, yb - H * .88, x + R, yb - sh); g.lineTo(x + R, yb); g.closePath(); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.clip(); g.fillStyle = F; g.fillRect(x - R, yb - H * f, R * 2, H * f); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - R * .7, yb - H * .8, R * .3, H * .7); g.restore(); g.strokeStyle = '#b9c0c9'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - R, yb); g.lineTo(x - R, yb - sh); g.quadraticCurveTo(x - R, yb - H * .88, x - n, yb - H * .92); g.lineTo(x - n, yb - H); g.moveTo(x + n, yb - H); g.lineTo(x + n, yb - H * .92); g.quadraticCurveTo(x + R, yb - H * .88, x + R, yb - sh); g.lineTo(x + R, yb); g.lineTo(x - R, yb); g.stroke(); pen.box(g, x - n * 1.15, yb - H - R * .22, n * 2.3, R * .3, 2, '#4c7fc0'); };
    const can = (x, f) => { const H = 45 * u, a = 17 * u; pen.box(g, x - a - 1.5, yb - H - 1.5, a * 2 + 3, H + 1.5, 4 * u, '#f3d3cd'); pen.box(g, x - a, yb - H, a * 2, H, 4 * u, '#b8463a'); pen.box(g, x - a * .72, yb - H * .84, a * 1.44, H * .7, 2 * u, '#a53b30'); pen.line(g, [[x - a * .6, yb - H * .76], [x + a * .6, yb - H * .22]], '#cf6a5e', 1.4 * u); pen.line(g, [[x + a * .6, yb - H * .76], [x - a * .6, yb - H * .22]], '#cf6a5e', 1.4 * u); pen.box(g, x - a * .5, yb - H - 3 * u, a, 3.4 * u, u, '#8f3127'); pen.box(g, x + a * .5, yb - H - 2 * u, a * .4, 2.6 * u, u, '#3c4550'); if (f < 1) pen.box(g, x - a * .72, yb - H * .84, a * 1.44, H * .7 * (1 - f), 2 * u, 'rgba(255,255,255,.55)'); };
    cup(at[0], .5 * grow); bottle(at[1], 20 * u, 3.2 * u, .68 * grow); bottle(at[2], 31 * u, 5.4 * u, .8 * grow); const d = small ? 12 * u : 15 * u; can(at[3] - d, 1); can(at[3], 1); can(at[3] + d, .75);
    const T = [['달', '0.09 L', 0], ['화성', '0.4 L', 2], ['지구', '2 L', 3], ['목성', '55 L', 4]], r = small ? 8 : 17;
    T.forEach(([n, l, k], i) => {
      const y = yb + (small ? 21 : 42), nw = pen.wide(g, n, px); pen.chip(g, l, at[i], yb - [8, 20, 31, 48][i] * u - (small ? 14 : 26), small ? 13.5 : 18, {c: '#9a6410', W: w});
      globe(g, k, at[i] - nw / 2 - (small ? 3 : 6), y, r); pen.text(g, n, at[i] + r * .75, y, px, {halo: 0, w: 600});
      pen.text(g, `${mj(M.cost(M.BODY[k].ve))} MJ`, at[i], y + (small ? 21 : 38), px, {halo: 0, w: 600, c: COST});
    });
  };
  /* 천체 줄 세우기: 크기는 모두 같은 비율, 화살표는 탈출 속도 */
  const lineup = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 4 : 10), W = w - x0, e = small ? 10.5 : 21, yb = h - (small ? 58 : 112), px = small ? 13 : 16, RJ = 71492 / 6371 * e, jx = x0 + W * .93, ja = x0 + W * .72, jt = yb + RJ * .28 - sqrt(max(0, RJ * RJ - (ja - jx) ** 2)), L = min(4.6, (jt - A.y0 - 6) / 59.5);
    pen.fade(g, 0, 0, w, h, '#a9b5e6', '#e3e4f7'); stars(g, w, h);
    const X = [.08, .23, .42, .93].map(q => x0 + W * q);
    [0, 2, 3, 4].forEach((k, i) => {
      const b = M.BODY[k], R = b.R / 6371 * e, x = X[i], cy = i === 3 ? yb + R * .28 : yb - R;
      globe(g, k, x, cy, R);
      const ax = i === 3 ? ja : x, a = i === 3 ? cy - sqrt(max(0, R * R - (ax - x) ** 2)) : cy - R, len = b.ve * L;
      if (i < 3 || a > 0) pen.arrow(g, ax, a, ax, a - len, ESC, small ? 3.4 : 6);
      const ty = yb + (small ? 17 : 32), tx = i === 3 ? x0 + W * .83 : x; if (i < 3) { pen.text(g, b.n, tx, ty, px, {w: 600}); pen.text(g, `${num(b.ve, 1)}${small ? '' : ' km/s'}`, tx, ty + (small ? 18 : 28), px + (small ? .5 : 1), {w: 600, c: ESC}); }
      else { pen.chip(g, b.n, tx, ty, px, {W: w}); pen.chip(g, `${num(b.ve, 1)} km/s`, tx, ty + (small ? 24 : 38), px + (small ? .5 : 1), {c: ESC, W: w}); }
    });
  };
  /* 지구에서 떠날 때와 달에서 떠날 때의 로켓 */
  const apollo = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0 + (small ? 0 : 6), W = w - x0, yb = h - (small ? 30 : 60), px = small ? 13.5 : 17, u = (yb - A.y0 - (small ? 26 : 44)) / 111, x = x0 + W * .3, X = x0 + W * .77, q = small ? .5 : 1;
    g.save(); g.beginPath(); g.rect(0, 0, x0 + W * .55, h); g.clip(); pen.fade(g, 0, 0, w, h, '#bcd3f5', '#f1f6fb'); cap(g, 3, x, yb, 1500 * q, w, h, small); g.restore();
    g.save(); g.beginPath(); g.rect(x0 + W * .55, 0, w, h); g.clip(); pen.fade(g, 0, 0, w, h, ...LOOK[0].sky); stars(g, w, yb); cap(g, 0, X, yb, 700 * q, w, h, small); g.restore(); pen.line(g, [[x0 + W * .55, 0], [x0 + W * .55, h]], '#fff', 3);
    /* 새턴 5호(111 m) */
    const B = (y0, y1, r0, r1, c) => pen.area(g, [[x - r0 * u, yb - y0 * u], [x + r0 * u, yb - y0 * u], [x + r1 * u, yb - y1 * u], [x - r1 * u, yb - y1 * u]], c);
    pen.area(g, [[x - 9.5 * u, yb], [x - 5 * u, yb - 14 * u], [x + 5 * u, yb - 14 * u], [x + 9.5 * u, yb]], '#8d98a6'); B(2, 42, 5, 5, '#f4f6f9'); B(42, 46, 5, 5, '#39434f'); B(46, 67, 5, 5, '#f4f6f9'); B(67, 71, 5, 3.3, '#39434f'); B(71, 85, 3.3, 3.3, '#f4f6f9'); B(85, 93, 3.3, 1.95, '#cfd6de'); B(93, 100, 1.95, 1.95, '#9aa6b2'); B(100, 104, 1.95, .5, '#dfe4ea'); pen.line(g, [[x, yb - 104 * u], [x, yb - 111 * u]], '#7b8794', max(1.4, u));
    for (const [y, s] of [[8, -1], [8, 1], [30, -1], [30, 1], [52, -1], [52, 1]]) pen.box(g, x + (s < 0 ? -5 : 0) * u, yb - (y + 6) * u, 5 * u, 6 * u, 0, s < 0 === y > 20 ? '#39434f' : '#f4f6f9');
    /* 달 착륙선의 위쪽(2.8 m) 을 같은 비율로, 그 위에 크게 본 그림 */
    pen.box(g, X - 2.1 * u, yb - 2.8 * u, 4.2 * u, 2.8 * u, 1, '#8b7a4a');
    const R = small ? 34 : 74, cy = A.y0 + (small ? 66 : 126); pen.area(g, [[X - 2 * u, yb - 3 * u], [X + 2 * u, yb - 3 * u], [X + R * .8, cy + R * .6], [X - R * .8, cy + R * .6]], 'rgba(255,255,255,.35)');
    g.save(); g.beginPath(); g.arc(X, cy, R, 0, 7); g.clip(); pen.fade(g, X - R, cy - R, R * 2, R * 2, '#dfe3f6', '#f7f7fc'); const k = R / 74; g.translate(X, cy + 6 * k); g.scale(k, k);
    pen.area(g, [[-34, 20], [-40, -4], [-24, -26], [22, -26], [40, -6], [34, 20]], '#c9cdd4'); pen.box(g, -16, -40, 32, 16, 4, '#aeb4bd'); pen.area(g, [[-30, -4], [-14, -4], [-20, 12]], '#4b5a70'); pen.area(g, [[30, -4], [14, -4], [20, 12]], '#4b5a70'); pen.box(g, -7, 0, 14, 18, 3, '#8d95a1'); pen.box(g, -44, 2, 9, 9, 3, '#e0b85a'); pen.box(g, 35, 2, 9, 9, 3, '#e0b85a'); pen.area(g, [[-10, 20], [10, 20], [16, 34], [-16, 34]], '#5f6874'); g.restore();
    g.beginPath(); g.arc(X, cy, R, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = small ? 3 : 5; g.stroke();
    pen.chip(g, small ? '지구를 떠날 때 2,900톤' : '지구를 떠날 때 약 2,900톤', x, small ? 17 : A.y0 + 12, small ? 13 : px, {c: '#235fa0', W: x0 + W * .55 + (small ? 6 : 0)}); pen.chip(g, small ? '달을 떠날 때 5톤' : '달을 떠날 때 약 5톤', X, small ? 17 : A.y0 + 12, small ? 13 : px, {c: '#5a6070', W: w});
    if (done) { pen.chip(g, '11.2 km/s', x0 + W * .13, yb - (small ? 20 : 40), px, {c: ESC, W: w}); pen.chip(g, '2.4 km/s', X + (small ? 34 : 84), yb - (small ? 14 : 30), px, {c: ESC, W: w}); }
  };
  /* 지구를 누르면 */
  const squeeze = (g, w, h, m, done) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, cy = A.y0 + (h - A.y0) * .48, px = small ? 13.5 : 18, R = small ? 58 : 120, a = x0 + W * .24, T = 4.4, t = still ? 3 : done ? min(m.t, 3) : 0, k = done ? mix(1, .25, clamp(t / 1.8, 0, 1)) : 1, X = x0 + W * .72, r = R * k;
    pen.fade(g, 0, 0, w, h, '#a9b5e6', '#e3e4f7'); stars(g, w, h);
    globe(g, 3, a, cy, R); pen.chip(g, '11.2 km/s', a, cy - R - (small ? 13 : 26), px, {c: ESC, W: w}); pen.text(g, '지금의 지구', a, cy + R + (small ? 15 : 28), px, {w: 600});
    if (done) { g.beginPath(); g.arc(X, cy, R, 0, 7); g.setLineDash([6, 6]); g.strokeStyle = 'rgba(70,80,120,.5)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }
    globe(g, 3, X, cy, r);
    for (const q of [0, 1, 2, 3]) { const d = q * PI / 2 + PI / 4, s = r + (small ? 10 : 18), l = small ? 22 : 44; pen.arrow(g, X + cos(d) * (s + l), cy + sin(d) * (s + l), X + cos(d) * s, cy + sin(d) * s, C.ink, small ? 3 : 5); }
    pen.chip(g, done ? `${num(11.2 / sqrt(k), 1)} km/s` : '? km/s', X, cy - R - (small ? 13 : 26), px, {c: ESC, W: w}); pen.text(g, done ? '반지름이 ¼' : '꾹 누른 지구', X, cy + R + (small ? 15 : 28), px, {w: 600});
  };

  const P4 = [0, 2, 3, 4], b4 = s => M.BODY[P4[clamp(round(s.p), 0, 3)]];
  const shoot = {
    k: '쏘아 올리기', nick: '쏘아 올리기',
    s: {v: 5, p: 2}, b: {v: 5, p: 2}, act: 'v', cols: '1.05fr 1.05fr 1fr 1.1fr',
    n: {
      p: {i: 1, at: [0, 0], n: '천체', u: '', min: 0, max: 3, step: 1, x0: 0, c: BODY, fmt: x => M.BODY[P4[clamp(round(x), 0, 3)]].n, tag: () => ''},
      v: {i: 1, at: [0, 1], n: '쏘는 속력', u: 'km/s', d: 1, min: 1, max: 12, step: .2, x0: 0, c: VEL},
      D: {at: [1, 0], n: '1 kg을 꺼내는 에너지', u: 'MJ', d: 1, fmt: mj, c: COST, f: s => M.cost(b4(s).ve), lo: () => 0, tag: () => '', plain: 1, e: s => `휘발유 ${trim(M.cost(b4(s).ve) / M.PETROL, M.cost(b4(s).ve) < 10 ? 2 : 1)} L쯤`},
      e: {at: [2, 0], n: '탈출 속도', u: 'km/s', d: 1, c: ESC, f: s => b4(s).ve, lo: () => 0, tag: () => '', plain: 1, e: s => `√(2 × ${tint(COST, mj(M.cost(b4(s).ve)))})`},
      h: {at: [3, .5], n: '올라가는 높이', u: 'km', un: s => (Number.isFinite(M.top(s.v, b4(s))) ? 'km' : ''), c: HIGH, f: s => min(M.top(s.v, b4(s)), 3e5), fmt: (x, s) => (Number.isFinite(M.top(s.v, b4(s))) ? km(x) : '끝없이'), tag: () => '', plain: 1, e: s => (Number.isFinite(M.top(s.v, b4(s))) ? '멈췄다가 떨어져요' : '탈출 속도를 넘었어요')},
    },
    l: [['p', 'D', '무겁고 작을수록 많이'], ['D', 'e', '이만큼 가지려면'], ['e', 'h', '넘으면 빠져나가요'], ['v', 'h']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '똑같이 5 km/s로 쏘면<br>어디서나 우주로 나갈까요?', p: '1초에 5 km를 가는 빠르기예요. 총알보다 5배쯤 빨라요. 달과 지구에서 곧장 위로 쏘아 올려요. 공기는 없다고 해요.',
        s: {v: 5, p: 2}, show: [], fix: 1, ui: {pair: 1}, ask: ['둘 다 빠져나간다', '달에서만 빠져나간다', '둘 다 되돌아온다'],
        a: {h: '달에서는 나가고<br>지구에서는 되돌아와요', show: ['v'], ui: {pair: 2}, p: ['지구에서는 1,590 km쯤 올라갔다가 되돌아와요. 떠나는 데 필요한 속력이 천체마다 달라요.', '맞아요. 지구에서는 1,590 km쯤 올라갔다가 되돌아와요. 왜 다를까요?', '지구에서는 맞아요. 달에서는 느려지기는 해도 멈추지 않고 계속 멀어져요.']},
        go: '왜 다를까요?',
      },
      {
        k: '느려짐', h: '올라갈수록 빠르기가<br>높이로 바뀌어요', p: '올라가는 동안 운동 에너지가 줄고 그만큼 위치 에너지가 늘어요. 둘을 더하면 언제나 같아요. 운동 에너지를 다 쓰면 멈췄다가 떨어져요.',
        s: {v: 5, p: 2}, show: ['v', 'h'], lit: ['v', 'h'], fix: 1, ui: {one: 1},
      },
      {
        k: '드는 에너지', h: '1 kg을 꺼내는 데 드는<br>에너지는 정해져 있어요', p: '아주 멀리 꺼내는 데 드는 에너지예요. 같은 열을 내는 휘발유로 바꾸면 달은 반 컵, 지구는 큰 페트병 하나, 목성은 승용차 한 대를 가득 채울 만큼이에요.',
        s: {v: 5, p: 2}, show: ['p', 'D'], lit: ['p', 'D'], fix: 1, ui: {fuel: 1},
      },
      {
        k: '탈출 속도', h: '처음부터 그만큼 가지고<br>떠나면 돌아오지 않아요', p: '운동 에너지가 꺼내는 데 드는 에너지와 꼭 같아지는 속력이 <b>탈출 속도</b>예요. 지구에서는 11.2 km/s예요. 올라가면서 계속 느려지지만 멈추지 않아요.',
        s: {v: 11.2, p: 2}, b: {v: 11.2, p: 2}, fix: 1, ui: {one: 1},
      },
      {
        k: '천체마다', h: '무겁고 작을수록<br>탈출 속도가 커요', p: '목성은 지구보다 318배 무겁고 11배 커요. 그래서 꺼내는 데 28배의 에너지가 들고, 속력은 5.3배여야 해요. 에너지가 4배면 속력은 2배면 되니까요.',
        s: {v: 11.2, p: 3}, b: {v: 11.2, p: 3}, show: ['p', 'D', 'e'], lit: ['p', 'D', 'e'], fix: 1, ui: {line: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const b = b4(s), q = M.top(s.v, b); return Number.isFinite(q) ? `${b.n}에서는 ${km(q)} km까지<br>올라갔다가 떨어져요` : `${b.n}에서 ${num(s.v, 1)} km/s면<br>돌아오지 않아요`; }, p: '천체와 쏘는 속력을 바꿔 보세요. 겨우 빠져나가는 속력을 천체마다 찾아보세요. <b>½v² = GM/R</b>',
        s: {v: 5, p: 1}, b: {v: 5, p: 1}, ui: {one: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '화성에서 겨우 빠져나오는<br>속력으로 쏘아 보세요', p: '화성에서 1 kg을 꺼내는 데는 12.5 MJ이 들어요. 연료를 아끼려면 꼭 필요한 만큼만 빨라야 해요.',
            s: {v: 3, p: 1}, b: {v: 3, p: 1}, show: ['p', 'D'], fix: ['p'], ui: {one: 1, wait: 1}, btn: '쏘기', throw: m => { m.ui.wait = 0; m.ui.once = 1; m.t = 0; return 4.3; }, after: {wait: 0, once: 0},
            ok: m => abs(m.s.v - 5) < .01, yes: '맞았어요. 5.0 km/s예요', yp: '½ × 5.0² = 12.5니까 1 kg이 꼭 12.5 MJ을 가져요. 지구의 절반도 안 되는 빠르기예요.',
            no: ({s}) => (s.v < 5 ? `${km(M.top(s.v, M.BODY[2]))} km까지 올라갔다가 떨어졌어요. 더 빨라야 해요.` : '빠져나갔어요. 그런데 더 느려도 돼요.'),
          },
          {
            h: '달에서 돌아온 로켓은<br>왜 이렇게 작아도 될까요?', p: '아폴로 우주선이 지구를 떠날 때는 111 m짜리 로켓을 썼어요. 달을 떠날 때는 5톤쯤 되는 작은 로켓이면 됐어요.',
            s: {v: 5, p: 0}, b: {v: 5, p: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {apollo: 1}, after: {apollo: 2}, ask: ['달에는 공기가 있어서', '달의 탈출 속도가 작아서', '달에서는 로켓이 더 세져서'], ok: 1,
            yes: '맞았어요. 달은 얕은 우물이에요', yp: '달의 탈출 속도는 2.4 km/s로 지구의 5분의 1쯤이에요. 1 kg을 꺼내는 데 드는 에너지는 22분의 1이면 돼요. 가로막는 공기도 없어요.',
            why: ['달에는 공기가 거의 없어요. 있다면 오히려 방해가 돼요.', '', '로켓이 미는 힘은 달에서도 같아요. 떠나는 데 드는 에너지를 견주어 보세요.'],
          },
          {
            h: '지구를 꾹 눌러 작게 만들면<br>탈출 속도는 어떻게 될까요?', p: '무게는 그대로 두고 반지름만 4분의 1로 줄였어요.',
            s: {v: 5, p: 2}, b: {v: 5, p: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {press: 1}, after: {press: 2}, ask: ['작아진다', '그대로다', '2배로 커진다'], ok: 2,
            yes: '맞았어요. 22.4 km/s가 돼요', yp: '가운데에 더 가까운 곳에서 떠나니 더 깊은 곳에서 나오는 셈이에요. 지구를 구슬만 하게 누르면 탈출 속도가 빛보다 빨라져요. 빛도 나오지 못하는 이런 천체가 블랙홀이에요.',
            why: ['작아진 땅은 가운데에 더 가까워요. 끌어당기는 힘은 어떻게 될까요?', '무게가 같아도 떠나는 자리가 가운데에 가까워졌어요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.pair) pair(g, w, h, m, ui.pair === 2);
      else if (ui.fuel) petrol(g, w, h, m);
      else if (ui.line) lineup(g, w, h, m);
      else if (ui.apollo) apollo(g, w, h, m, ui.apollo === 2);
      else if (ui.press) squeeze(g, w, h, m, ui.press === 2);
      else single(g, w, h, m, {wait: ui.wait, once: ui.once, lab: 1});
      veil(g, A.x0, h, SKY);
    },
  };

  /* ── ② 대기 ── */
  const ATOM = {H: ['#e3e9f1', .62], He: ['#f2c14e', .8], O: ['#e2574c', .95], N: ['#4f7fd6', .98], C: ['#5b6470', 1]};
  const MOL = [[['H', -.5, 0], ['H', .5, 0]], [['He', 0, 0]], [['H', -.98, .62], ['H', .98, .62], ['O', 0, 0]], [['N', -.62, 0], ['N', .62, 0]], [['O', -1.2, 0], ['O', 1.2, 0], ['C', 0, 0]]];
  const mol = (g, k, x, y, r, a = 0) => { for (const [e, u, v] of MOL[k]) { const [c, q] = ATOM[e], X = x + (u * cos(a) - v * sin(a)) * r, Y = y + (u * sin(a) + v * cos(a)) * r; pen.ball(g, X, Y, q * r, c); g.beginPath(); g.arc(X, Y, q * r, 0, 7); g.strokeStyle = 'rgba(60,75,95,.5)'; g.lineWidth = max(.9, r * .1); g.stroke(); } };
  const Q = i => .45 + 1.25 * ((i * .618) % 1);                                 // 분자마다 다른 빠르기(평균의 몇 배)
  const seed = m => { m.mem.a = 0; m.mem.L = Array.from({length: 30}, (_, i) => ({x: (i * .7549 + .1) % 1, h: ((i * .5698) % 1) * .5, a: PI * (.12 + .76 * ((i * .37) % 1)) * 1, dir: i % 2 ? 1 : -1, vy: ((i * .29) % 1 - .5) * .5, r: i * 1.3, out: 0, gone: 0})); };
  const leave = (i, rat) => 1.2 + (i * .7 % 30) / 30 * clamp(rat, 1.2, 6) * 1.25;
  const fly = (m, e) => {
    const {s, mem} = m; if (!mem.L) return;
    const rat = M.hold(body(s.p), gas(s.g)), go = rat <= M.KEEP && m.ui.go !== 0, V = clamp(.2 * sqrt(M.molecule(gas(s.g).w, body(s.p).T)), .1, .34);
    mem.a += e;
    if (go && mem.L.every(p => p.gone) && mem.a > leave(29, rat) + 4.2) return seed(m);
    mem.L.forEach((p, i) => {
      if (p.gone) return;
      if (go && !p.out && mem.a > leave(i, rat)) p.out = 1;
      const v = V * Q(i); p.r += e * 1.6 * p.dir;
      if (p.out) { p.h += e * .55; p.x += e * .16 * p.dir; if (p.h > 1.25) p.gone = 1; return; }
      p.x += e * v * .62 * p.dir; if (p.x < 0 || p.x > 1) { p.dir *= -1; p.x = clamp(p.x, 0, 1); }
      const G = V * V / .5; p.vy -= G * e; p.h += p.vy * e; if (p.h < 0) { p.h = 0; p.vy = v * (.75 + .25 * Q(i)); }
    });
  };
  /* 속력의 자: 평균, 드물게 있는 6배, 탈출 속도 */
  const ruler = (g, x, y, cw, ch, m, o) => {
    const {small, s} = m, b = body(s.p), k = gas(s.g), u = M.molecule(k.w, b.T), px = small ? 13 : 15, top = max(b.ve, u * 6) * 1.12, x0 = x + (small ? 12 : 26), x1 = x + cw - (small ? 12 : 26), X = v => x0 + (x1 - x0) * v / top, yy = y + ch * (small ? .56 : .55), th = small ? 9 : 16;
    card(g, x, y, cw, ch);
    pen.box(g, x0, yy - th / 2, x1 - x0, th, th / 2, '#e9edf2');
    const s6 = g.createLinearGradient(X(0), 0, X(u * 6), 0); s6.addColorStop(0, 'rgba(47,127,134,.95)'); s6.addColorStop(.25, 'rgba(47,127,134,.7)'); s6.addColorStop(1, 'rgba(47,127,134,.18)'); pen.box(g, X(0), yy - th / 2, X(u * 6) - X(0), th, th / 2, s6);
    if (u * 6 > b.ve) pen.box(g, X(b.ve), yy - th / 2, X(u * 6) - X(b.ve), th, 2, 'rgba(194,58,43,.75)');
    pen.dot(g, X(u), yy, small ? 5 : 8, GASC);
    pen.line(g, [[X(b.ve), yy - th * 1.35], [X(b.ve), yy + th * 1.35]], ESC, small ? 3 : 4.5);
    const fu = u < 1 ? num(u, 2) : num(u, 1);
    pen.text(g, small ? `평균 ${fu}` : `평균 ${fu} km/s`, clamp(X(u), x0 + (small ? 26 : 56), x1), yy + (small ? 17 : 32), px, {halo: 0, w: 600, c: GASC});
    const te = `탈출 속도 ${num(b.ve, 1)}`, wt = pen.wide(g, te, px) / 2; pen.text(g, te, clamp(X(b.ve), x0 + wt - 6, x1 - wt + 6), yy - (small ? 18 : 33), px, {halo: 0, w: 600, c: ESC});
    if (o.six && !small) { const a = X(u * 6), t6 = '6배까지 빠른 분자도 드물게', w6 = pen.wide(g, t6, px) / 2, c6 = clamp(a, x0 + w6 + 130, x1 - w6 + 8); pen.line(g, [[a, yy + th * .5], [a, yy + 20]], '#7b8794', 1.6); pen.text(g, t6, c6, yy + 32, px, {halo: 0, c: C.soft}); }
  };
  const air = (g, w, h, m, o) => {
    const {A, small, s, mem} = m, k = clamp(round(s.p), 0, 4), b = M.BODY[k], q = clamp(round(s.g), 0, 4), rat = M.hold(b, M.GAS[q]), x0 = A.x0 - (small ? 0 : 30), W = w - x0, rh = o.rule ? (small ? 58 : 116) : 0, top = A.y0 + (small ? -4 : 0), yb = h - (small ? 26 : 58), R = small ? 700 : 1500, cx = x0 + W * .5;
    const L = mem.L || [], live = still && rat <= 6 ? .4 : L.length ? L.filter(p => !p.out).length / L.length : 1, S = LOOK[k].sky;
    pen.fade(g, 0, 0, w, h, '#a5abd0', '#d9d9ec'); stars(g, w, h * .8, 1);
    g.save(); g.globalAlpha = clamp(live * 1.05, 0, 1) * .95; pen.fade(g, 0, 0, w, h, S[0], S[1], '#fff'); g.restore();
    cap(g, k, cx, yb, R, w, h, small);
    const H = yb - top - (o.rule ? rh + (small ? 6 : 26) : 0), r = small ? 5 : 9;
    L.slice(0, small ? 18 : 30).forEach((p, i) => {
      if (p.gone || (still && rat <= 6 && i % 5 > 1)) return;
      const x = x0 + (small ? 10 : 46) + p.x * (W - (small ? 20 : 70)), dx = x - cx, y = yb + dx * dx / (2 * R) - r * 1.3 - p.h * H * (p.out ? 1.6 : 1.05);
      if (y < -30) return;
      if (p.out) pen.line(g, [[x - p.dir * (small ? 6 : 14), y + (small ? 26 : 60)], [x, y]], 'rgba(194,58,43,.5)', small ? 2.4 : 5);
      mol(g, q, x, y, r, p.r);
    });
    const px = small ? 13.5 : 18; pen.chip(g, `${b.n}의 ${M.GAS[q].n}`, cx, yb + (small ? 12 : 28), px, {c: BODY, W: w});
    if (o.end) pen.chip(g, rat > 6 ? '오래 붙잡아요' : live < .05 ? '모두 달아났어요' : '달아나고 있어요', x0 + W * (small ? .5 : .5), yb - H * (small ? .9 : .92), px, {c: rat > 6 ? HIGH : ESC, W: w});
    if (o.rule) ruler(g, x0 + (small ? 6 : 48), small ? 6 : A.y0 + 2, W - (small ? 12 : 68), rh, m, {six: o.six});
  };
  /* 달과 지구 나란히: 처음에는 둘 다 공기가 있다 */
  const twin = (g, w, h, m, go) => {
    const {A, small, mem} = m, x0 = A.x0 + (small ? 0 : 6), W = w - x0, yb = h - (small ? 34 : 66), T = 9, t = still ? 5 : go ? min(m.t, T) : 0, px = small ? 13.5 : 18, r = small ? 5 : 9;
    [[0, 0], [3, 1]].forEach(([k, i]) => {
      const a = x0 + W * i / 2, z = a + W / 2 - (i ? 0 : small ? 3 : 6), cx = (a + z) / 2, R = small ? (k ? 420 : 170) : (k ? 900 : 360), H = yb - A.y0;
      const f = k ? 1 : clamp(1 - (t - 1) / 5.4, 0, 1);
      g.save(); g.beginPath(); g.rect(a, 0, z - a, h); g.clip(); pen.fade(g, a, 0, z - a, h, '#a5abd0', '#d9d9ec'); stars(g, w, h * .8);
      g.save(); g.globalAlpha = f * .95; pen.fade(g, a, 0, z - a, h, '#9dbcf0', '#d5e8fb', '#fff'); g.restore(); cap(g, k, cx, yb, R, w, h, small);
      const N = small ? 9 : 15;
      for (let j = 0; j < N; j++) {
        const tj = 1 + (j * .618 % 1) * 5, out = !k && t > tj ? t - tj : 0, s = Q(j), ph = m.t * .9 * s + j * 2.1, x = a + (z - a) * ((j * .7549 + .08) % 1 * .84 + .08) + (small ? 8 : 18) * sin(ph * .7) + out * (j % 2 ? 1 : -1) * (small ? 18 : 40), dx = x - cx, y = yb + dx * dx / (2 * R) - r * 1.4 - H * .62 * s / 1.7 * abs(sin(ph)) - out * (small ? 90 : 210);
        if (y < -20) continue; if (out) pen.line(g, [[x - (j % 2 ? 1 : -1) * (small ? 5 : 12), y + (small ? 24 : 56)], [x, y]], 'rgba(194,58,43,.5)', small ? 2.4 : 5); mol(g, 3, x, y, r, ph);
      }
      pen.chip(g, go ? (k ? '지구: 남아 있어요' : t > 6.6 ? '달: 모두 달아났어요' : '달: 달아나요') : M.BODY[k].n, cx, small ? 17 : A.y0 + 12, px, {c: go ? (k ? HIGH : ESC) : C.ink, W: w});
      g.restore();
    });
  };
  /* 같은 온도의 다섯 분자 */
  const race = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), W = x1 - x0, top = A.y0 + (small ? 0 : 4), H = (h - top - (small ? 6 : 20)) / 5, px = small ? 13 : 16, tag = small ? 76 : 134, vw = small ? 56 : 100;
    pen.fade(g, 0, 0, w, h, '#e4f0f1', '#f9fbfb');
    M.GAS.forEach((G, i) => {
      const y = top + H * (i + .5), u = M.molecule(G.w, 1000), a = x0 + tag, z = x1 - vw, L = z - a, x = a + (still ? L * u / 4 : ((m.t * u * (small ? 42 : 92)) % L));
      pen.box(g, x0, y - H * .42, W, H * .84, small ? 6 : 12, 'rgba(255,255,255,.85)'); pen.text(g, G.n, x0 + (small ? 8 : 18), y, px, {al: 'left', halo: 0, w: 600});
      const tl = min(x - a, u * (small ? 14 : 34)); if (tl > 2) { const s = g.createLinearGradient(x - tl, 0, x, 0); s.addColorStop(0, 'rgba(47,127,134,0)'); s.addColorStop(1, 'rgba(47,127,134,.45)'); g.fillStyle = s; g.fillRect(x - tl, y - (small ? 3 : 6), tl, small ? 6 : 12); }
      mol(g, i, x, y, small ? 6 : 12, still ? 0 : m.t * 1.4 + i); pen.text(g, `${num(u, small ? 1 : 2)}${small ? '' : ' km/s'}`, x1 - (small ? 8 : 16), y, px, {al: 'right', halo: 0, w: 600, c: GASC});
    });
  };
  /* 분자마다 다른 빠르기: 느린 것에서 빠른 것까지 줄 세운 막대 */
  const crowd = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 8 : 18), x1 = w - (small ? 8 : 26), top = A.y0 + (small ? 2 : 6), yb = h - (small ? 32 : 62), px = small ? 13 : 16, X = v => x0 + (x1 - x0) * v / 3.4, f = v => v * v * exp(-1.5 * v * v), fm = f(sqrt(2 / 3)), H = yb - top - (small ? 34 : 60);
    pen.fade(g, 0, 0, w, h, '#e4f0f1', '#f9fbfb'); card(g, x0 - (small ? 4 : 10), top, x1 - x0 + (small ? 8 : 20), h - top - (small ? 4 : 14));
    /* 분자 100개쯤을 쌓은 그림. 속력은 평균의 몇 배 */
    const d = small ? 9.6 : 20, n = floor((x1 - x0) / d), F = Array.from({length: n}, (_, i) => f((i + .5) / n * 3.4) / fm), rows = floor(H / d), r = d * .4; let c = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < max(F[i] * rows, i / n * 3.4 > 2.2 && i / n * 3.4 < 2.75 && i % 2 ? 1 : 0) - .3; j++) {
      const v = (i + .5) / n * 3.4, wob = still ? 0 : sin(m.t * (1.5 + v * 3) + c * 1.7) * r * .3 * v; c++;
      mol(g, 3, x0 + (i + .5) * d + wob, yb - (j + .5) * d, r * .62, c);
    }
    pen.line(g, [[x0, yb], [x1, yb]], '#8b97a2', 2);
    for (const [v, t, cc] of [[1, '평균', GASC], [2, '2배', C.soft], [3, '3배', C.soft]]) { pen.line(g, [[X(v), yb], [X(v), yb + (small ? 5 : 9)]], '#8b97a2', 2); pen.text(g, t, X(v), yb + (small ? 15 : 26), px, {halo: 0, w: 600, c: cc}); }
    pen.text(g, small ? '느림' : '느린 분자', x0 + (small ? 2 : 6), yb + (small ? 15 : 26), px, {al: 'left', halo: 0, c: C.soft});
    pen.line(g, [[X(1), yb], [X(1), top + (small ? 26 : 46)]], GASC, small ? 2 : 3, [6, 5]);
    pen.chip(g, small ? '드물지만 아주 빨라요' : '드물지만 아주 빠른 분자가 있어요', X(2.62), yb - H * .42, px, {c: ESC, W: w - 6}); pen.arrow(g, X(2.55), yb - H * .42 + (small ? 14 : 24), X(2.5), yb - d * 1.7, ESC, small ? 3 : 5);
  };

  const hold = {
    k: '대기', nick: '공기가 있는 별, 없는 별',
    s: {p: 3, g: 3}, b: {p: 3, g: 3}, act: 'g', cols: '1.05fr 1.15fr 1.2fr',
    n: {
      p: {i: 1, at: [0, 0], n: '천체', u: '', min: 0, max: 4, step: 1, x0: 0, c: BODY, fmt: x => body(x).n, tag: () => ''},
      g: {i: 1, at: [0, 1], n: '기체', u: '', min: 0, max: 4, step: 1, x0: 0, c: C.plum, fmt: x => gas(x).n, tag: () => '', e: () => '오른쪽으로 갈수록 무거워요'},
      e: {at: [1, 0], n: '탈출 속도', u: 'km/s', d: 1, c: ESC, f: s => body(s.p).ve, lo: () => 0, tag: () => '', plain: 1, e: () => '이보다 빠르면 떠나요'},
      u: {at: [1, 1], n: '분자의 평균 속력', u: 'km/s', d: 2, c: GASC, f: s => M.molecule(gas(s.g).w, body(s.p).T), lo: () => 0, tag: () => '', plain: 1, e: s => (body(s.p) === M.BODY[0] ? '달의 한낮 약 390 K' : `높은 하늘 약 ${num(body(s.p).T).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} K`)},
      r: {at: [2, .5], n: '탈출 속도는 분자 속력의', u: '배', d: 1, c: HIGH, col: s => (M.hold(body(s.p), gas(s.g)) > 6 ? HIGH : ESC), f: s => M.hold(body(s.p), gas(s.g)), lo: () => 0, plain: 1, tag: s => (M.hold(body(s.p), gas(s.g)) > 6 ? '붙잡아요' : '놓쳐요'), e: s => `${tint(ESC, num(body(s.p).ve, 1))} ÷ ${tint(GASC, num(M.molecule(gas(s.g).w, body(s.p).T), 2))}`},
    },
    l: [['p', 'e', '무겁고 작을수록 커요'], ['g', 'u', '가벼울수록 빨라요'], ['e', 'r'], ['u', 'r', '6배가 넘으면 붙잡아요']],
    enter(m) { seed(m); }, touch(m) { seed(m); }, tick(m, e) { fly(m, e); },
    steps: [
      {
        k: '예상', h: '달은 태양에서 지구만큼 먼데<br>왜 공기가 없을까요?', p: '달과 지구에 똑같이 공기를 채워 놓았다고 해 봐요. 아주 오랜 시간이 지나면 어떻게 될까요?',
        s: {p: 0, g: 3}, show: [], fix: 1, ui: {twin: 1}, ask: ['달의 공기가 얼어붙는다', '달의 공기가 달아난다', '둘 다 그대로 남는다'],
        a: {h: '달의 공기는<br>우주로 달아나요', show: [], ui: {twin: 2}, p: ['달의 한낮은 물이 끓을 만큼 뜨거워요. 얼어붙는 대신 우주로 달아나요. 시간을 아주 빠르게 감은 그림이에요.', '맞아요. 분자가 하나씩 달을 떠나요. 시간을 아주 빠르게 감은 그림이에요.', '지구의 공기는 남지만 달의 공기는 하나씩 떠나요. 시간을 아주 빠르게 감은 그림이에요.']},
        go: '어떻게 달아날까요?',
      },
      {
        k: '분자', h: '공기 분자는 총알만큼 빠르고<br>가벼울수록 더 빨라요', p: '같은 온도면 분자 하나의 평균 운동 에너지가 같아요. 그래서 가벼운 수소가 가장 빨라요. 지구의 공기가 새어 나가는 아주 높은 하늘에서 잰 빠르기예요.',
        s: {p: 3, g: 0}, show: ['g', 'u'], lit: ['g', 'u'], fix: 1, ui: {race: 1},
      },
      {
        k: '제각각', h: '평균보다 훨씬 빠른 분자가<br>드물게 있어요', p: '분자들은 서로 부딪치면서 빨라지기도 하고 느려지기도 해요. 평균이 탈출 속도보다 느려도, 아주 빠른 몇 개는 떠날 수 있어요.',
        s: {p: 3, g: 3}, show: ['g', 'u'], lit: ['u'], fix: 1, ui: {crowd: 1},
      },
      {
        k: '6배', h: '탈출 속도가 평균의 6배보다<br>작으면 조금씩 새어 나가요', p: '달에서 질소의 평균 속력은 0.59 km/s예요. 탈출 속도의 4분의 1이라 빠른 분자부터 떠나고, 수억 년이 지나면 하나도 남지 않아요.',
        s: {p: 0, g: 3}, fix: 1, ui: {rule: 1, six: 1, end: 1},
      },
      {
        k: '지구', h: '지구는 질소를 붙잡고<br>수소는 놓쳐요', p: '질소에게 지구의 탈출 속도는 평균의 12배예요. 하지만 수소에게는 3배라서 수소는 지구의 공기에 거의 남아 있지 않아요.',
        s: {p: 3, g: 0}, fix: ['p'], ui: {rule: 1, six: 1, end: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const b = body(s.p), G = gas(s.g); return `${jo(b.n, '은', '는')} ${jo(G.n, '을', '를')}<br>${M.keeps(b, G) ? '오래 붙잡아요' : '조금씩 놓쳐요'}`; }, p: '천체와 기체를 바꿔 보세요. 6배는 수십억 년을 어림한 규칙이에요. 화성은 이산화탄소를 붙잡을 수 있지만 태양에서 불어오는 바람이 깎아 가서 공기가 아주 옅어요.',
        s: {p: 2, g: 4}, b: {p: 2, g: 4}, act: 'p', ui: {rule: 1, six: 1, end: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '목성의 대기에는 왜<br>수소가 이렇게 많을까요?', p: '목성의 대기는 거의 수소와 헬륨이에요. 지구에는 거의 없는 기체예요.',
            s: {p: 4, g: 0}, b: {p: 4, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {}, after: {rule: 1, six: 1, end: 1}, ask: ['목성이 수소를 만들어 내서', '목성의 수소가 더 무거워서', '탈출 속도가 아주 커서'], ok: 2,
            yes: '맞았어요. 59.5 km/s나 돼요', yp: '수소 분자의 평균 속력의 18배예요. 가장 가벼운 수소도 떠나지 못하니 태어날 때의 기체를 그대로 가지고 있어요.',
            why: ['목성이 태어날 때부터 둘레에 많던 기체예요. 지구는 왜 잃어버렸을까요?', '수소 분자의 질량은 어디서나 같아요.', ''],
          },
          {
            h: '지구가 붙잡는 기체 가운데<br>가장 가벼운 것을 찾아보세요', p: '기체를 골라 지구의 하늘에 풀어 보세요.',
            s: {p: 3, g: 0}, b: {p: 3, g: 0}, show: ['e', 'u'], fix: ['p'], ui: {go: 0}, btn: '풀어 보기', throw: m => { seed(m); m.ui.go = 1; m.ui.end = 1; return 4; }, after: {rule: 1, six: 1, end: 1, go: 1},
            ok: m => round(m.s.g) === 2, yes: '맞았어요. 수증기예요', yp: '탈출 속도가 평균의 9.5배예요. 물을 붙잡아 두었기 때문에 바다가 있어요. 헬륨은 4.5배라 풍선에서 나온 헬륨은 결국 우주로 떠나요.',
            no: ({s}) => (s.g < 2 ? `${jo(gas(s.g).n, '은', '는')} 달아나고 있어요. 더 무거워야 해요.` : `${jo(gas(s.g).n, '은', '는')} 남아 있어요. 그런데 더 가벼운 것도 남아요.`),
          },
          {
            h: '달과 비슷한 타이탄에는<br>왜 공기가 짙을까요?', p: '타이탄은 토성의 위성이에요. 탈출 속도는 달과 비슷한 2.6 km/s인데, 질소로 된 공기가 지구보다 짙어요.',
            s: {p: 1, g: 3}, b: {p: 1, g: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {}, after: {rule: 1, six: 1, end: 1}, ask: ['아주 추워서 분자가 느려서', '토성이 공기를 나누어 줘서', '질소가 더 무거워서'], ok: 0,
            yes: '맞았어요. 추우면 분자가 느려요', yp: '태양에서 지구보다 10배 먼 곳이라 아주 추워요. 질소의 평균 속력이 0.37 km/s로 줄어서 탈출 속도가 7배가 돼요. 공기가 있으려면 크기와 온도가 모두 중요해요.',
            why: ['', '토성의 공기는 타이탄까지 닿지 않아요. 분자의 빠르기는 무엇이 정했나요?', '질소 분자의 질량은 달에서나 타이탄에서나 같아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.twin) twin(g, w, h, m, ui.twin === 2);
      else if (ui.race) race(g, w, h, m);
      else if (ui.crowd) crowd(g, w, h, m);
      else air(g, w, h, m, {rule: ui.rule, six: ui.six, end: ui.end});
      veil(g, A.x0, h, SKY);
    },
  };
  Flow.add('M15-01', {parts: [shoot, hold]});
})();
