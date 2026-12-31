/* E13-01 전류가 만드는 자기장
   ① 도선: 판을 뚫고 선 도선 둘레의 나침반. 비스듬히 보다가 위에서 내려다본다(위쪽이 북쪽).
   ② 코일: 도선을 고리로 말고, 여러 번 감고, 철심을 넣어 전자석을 만든다.
   계산은 E13-01-model.js. 자기력선은 원형 전류의 자기장을 따라가며 그린다. 클립의 수는 모형 값 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.E13_01;
  const {min, max, abs, round, ceil, PI, sin, cos, atan2, hypot, floor, sign, exp, log} = Math;
  const AMP = '#9a6b00', DIST = C.green, MAG = C.orange, MAGT = C.orangeT, ANG = C.plum, EAR = '#4a7a8c', CU = '#c97d47', CUD = '#8a4f22', NP = '#d2473a', SP = '#3b6cc0', TURN = '#2360c4';
  const ease = k => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  /* 되풀이하는 시간표 [[초, 값], …]. 사이는 부드럽게 잇는다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const again = m => { m.t = 0; };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '250,249,254') => {
    const {A} = m;
    if (!A.x0) return;
    const s = g.createLinearGradient(A.x0 - 76, 0, A.x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, A.x0 - 75, h);
    g.fillStyle = s; g.fillRect(A.x0 - 76, 0, 84, h);
  };
  /* 넓은 화면: 자기력선이 맨 위 단계 이름을 지나가지 않게 옅게 지운다 */
  const roof = (g, m) => { const {A, w} = m; if (!A.x0) return; const s = g.createLinearGradient(0, A.y0 - 8, 0, A.y0 + 34); s.addColorStop(0, 'rgba(244,240,251,1)'); s.addColorStop(1, 'rgba(244,240,251,0)'); g.fillStyle = '#f4f0fb'; g.fillRect(0, 0, w, A.y0 - 7); g.fillStyle = s; g.fillRect(0, A.y0 - 8, w, 42); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  /* 도선의 단면: 나오는 전류 ⊙ (d > 0), 들어가는 전류 ⊗ (d < 0) */
  const cut = (g, x, y, r, d) => {
    pen.dot(g, x, y, r + max(1.5, r * .16), CUD); pen.dot(g, x, y, r, '#f0b482');
    if (d > 0) pen.dot(g, x, y, r * .36, '#4a2508');
    if (d < 0) for (const q of [-1, 1]) pen.line(g, [[x - r * .55, y - q * r * .55], [x + r * .55, y + q * r * .55]], '#4a2508', max(1.6, r * .24));
  };
  /* 자기장의 방향을 나타내는 작은 ⊙ ⊗ */
  const mark = (g, x, y, r, d, a = 1) => {
    g.save(); g.globalAlpha *= a; pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = MAG; g.lineWidth = max(1.4, r * .2); g.stroke();
    if (d > 0) pen.dot(g, x, y, r * .36, MAG); else for (const q of [-1, 1]) pen.line(g, [[x - r * .5, y - q * r * .5], [x + r * .5, y + q * r * .5]], MAG, max(1.4, r * .22));
    g.restore();
  };
  /* 옆에서 본 화살. (x, y) 가운데, dir 1 오른쪽이 촉 */
  const dart = (g, x, y, L, dir) => {
    const a = x - dir * L / 2, b = x + dir * L / 2, q = L * .1;
    pen.line(g, [[a, y], [b - dir * q, y]], '#8a6a48', max(2, L * .045));
    pen.area(g, [[b, y], [b - dir * L * .22, y - q], [b - dir * L * .22, y + q]], '#4b5865');
    for (const s of [-1, 1]) pen.area(g, [[a + dir * L * .02, y], [a - dir * L * .08, y + s * q], [a + dir * L * .16, y + s * q], [a + dir * L * .26, y]], '#c2584a');
  };
  /* 오른손: 엄지가 위, 손가락은 앞에서 왼쪽에서 오른쪽으로 감아쥔다. rot 만큼 돌린다 */
  const hand = (g, x, y, s, rot, o = {}) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    const SK = '#f0c39c', SD = '#dfa67b';
    if (o.ring) { g.beginPath(); g.ellipse(0, 1.5 * s, 1.75 * s, .5 * s, 0, PI * 1.02, PI * 1.98); g.strokeStyle = 'rgba(217,100,12,.4)'; g.lineWidth = .16 * s; g.stroke(); }
    pen.box(g, -3.5 * s, -.55 * s, 1.75 * s, 1.35 * s, .2 * s, '#6a7fb5'); pen.box(g, -1.95 * s, -.6 * s, .32 * s, 1.45 * s, .1 * s, '#53659a');
    pen.box(g, -1.75 * s, -.42 * s, 1.1 * s, 1.1 * s, .25 * s, SK);
    pen.box(g, -1.2 * s, -.82 * s, 1.35 * s, 1.85 * s, .45 * s, SK);
    pen.line(g, [[-.6 * s, -.5 * s], [-.42 * s, -1.7 * s]], SD, .56 * s); pen.line(g, [[-.6 * s, -.5 * s], [-.42 * s, -1.7 * s]], SK, .48 * s); pen.box(g, -.55 * s, -1.9 * s, .24 * s, .32 * s, .1 * s, '#fbe3cf');
    if (o.bar) pen.box(g, -.24 * s, -2.7 * s, .48 * s, 5.2 * s, .06 * s, '#a7b1bc'); else { pen.line(g, [[0, -2.7 * s], [0, 2.6 * s]], CUD, .3 * s); pen.line(g, [[0, -2.7 * s], [0, 2.6 * s]], CU, .2 * s); }
    for (let i = 0; i < 4; i++) { const Y = (-.8 + i * .45) * s; pen.box(g, -.85 * s, Y, 1.75 * s, .44 * s, .21 * s, SD); pen.box(g, -.85 * s, Y, 1.72 * s, .4 * s, .2 * s, SK); pen.box(g, .58 * s, Y + .07 * s, .26 * s, .24 * s, .1 * s, '#fbe3cf'); }
    pen.arrow(g, .75 * s, -1.2 * s, .75 * s, -2.6 * s, o.thumb || AMP, .2 * s);
    if (o.ring) { const f = mix(PI * .97, .42, o.sweep ?? 1); g.globalAlpha *= o.ra ?? 1; g.beginPath(); g.ellipse(0, 1.5 * s, 1.75 * s, .5 * s, 0, PI * .98, f, true); g.strokeStyle = MAG; g.lineWidth = .2 * s; g.lineCap = 'round'; g.stroke(); if (o.sweep == null) head(g, 1.68 * s, 1.62 * s, -.75, .36 * s, MAG); else head(g, 1.75 * s * cos(f), (1.5 + .5 * sin(f)) * s, atan2(-.5 * cos(f), 1.75 * sin(f)), .36 * s, MAG); }
    g.restore();
  };

  /* ═══ ① 도선 ═══ */
  const HX = m => (m.ui.side ? (m.small ? 11.4 : 13) : m.ui.tilt ? 14.5 : m.small ? 18.4 : 17.5), HY = 11;
  const geo = m => {
    const {w, h, A, small, mem, ui} = m, W = w - A.x0, H = h - A.y0, k = mem.k ?? 1, z = small ? H / 23.4 : min((H - 26) / 22, W * .72 / 30), sq = mix(.46, 1, k), cx = A.x0 + (ui.side ? (small ? 11.8 * z + 4 : W * .385) : W * .5), c1 = A.y0 + (small ? H * .5 : 6 + 11 * z);
    const cy = mix(A.y0 + H * (small ? .58 : .56), c1, k);
    return {k, z, sq, cx, cy, vz: Math.sqrt(1 - sq * sq), R: (small ? 1.5 : 1.55) * z, T: (x, y) => { const p = 1 / (1 + y * .02 * (1 - k)); return [cx + x * z * p, cy - y * z * sq * p, p]; }};
  };
  const compass = (g, G, x, y, a, R, o = {}) => {
    const [X, Y, p] = G.T(x, y), r = R * p, q = G.sq, L = r * .84, b = r * .2;
    g.save(); g.globalAlpha *= o.a ?? 1;
    oval(g, X, Y + r * .12 + (1 - q) * r * .28, r * 1.04, r * 1.04 * q, 'rgba(60,50,90,.28)');
    oval(g, X, Y + (1 - q) * r * .22, r, r * q, '#8b97a2'); oval(g, X, Y, r, r * q, o.hot ? '#5d6b78' : '#aab4be'); oval(g, X, Y, r * .87, r * .87 * q, '#fdfefe');
    for (let i = 0; i < 8; i++) { const t = i * PI / 4; pen.line(g, [[X + sin(t) * r * .72, Y - cos(t) * r * .72 * q], [X + sin(t) * r * .83, Y - cos(t) * r * .83 * q]], '#9aa5b0', max(1, r * .04)); }
    const u = [sin(a) * L, -cos(a) * L * q], v = [cos(a) * b, sin(a) * b * q];
    pen.area(g, [[X + u[0], Y + u[1]], [X + v[0], Y + v[1]], [X - v[0], Y - v[1]]], NP); pen.area(g, [[X - u[0], Y - u[1]], [X + v[0], Y + v[1]], [X - v[0], Y - v[1]]], '#b9c3cd');
    pen.dot(g, X, Y, max(1.6, r * .08), '#3a4650');
    g.restore();
  };
  const ringsOf = (I, r0) => { const q = exp(log(1.32) * 6 / max(.5, abs(I))), v = []; for (let r = r0; r < 19; r *= q) v.push(r); return v; };
  const board = (g, m, G) => {
    const {small} = m, X = HX(m), c = [[-X, HY], [X, HY], [X, -HY], [-X, -HY]].map(q => G.T(...q)), t = (1 - G.k) * (small ? 6 : 13);
    if (t > .5) { pen.area(g, [c[3], c[2], [c[2][0], c[2][1] + t], [c[3][0], c[3][1] + t]], '#b9c0cc'); for (const q of [3, 2]) { const s = q === 3 ? 1 : -1; pen.box(g, c[q][0] + s * (small ? 12 : 26) - (small ? 3 : 7), c[q][1] + t, small ? 6 : 14, 200, 2, '#a4adb9'); } }
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.area(g, c, '#fff'); g.restore();
    pen.area(g, c, '#fffdf8');
  };
  /* 자기력선: 촘촘할수록 센 곳 */
  const rings = (g, m, G, I, x0, y0, al = 1) => {
    if (abs(I) < .5) return;
    const {small} = m, X = HX(m), c = [[-X, HY], [X, HY], [X, -HY], [-X, -HY]].map(q => G.T(...q));
    g.save(); g.beginPath(); c.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip(); g.globalAlpha *= al;
    ringsOf(I, small ? 1.9 : 1.5).forEach((r, i) => {
      const P = Array.from({length: 65}, (_, j) => G.T(x0 + r * cos(j * PI / 32), y0 + r * sin(j * PI / 32)));
      pen.line(g, P, MAG, small ? 1.3 : 2);
      if (i % (abs(m.s.I) > 7 && !m.ui.two && !m.ui.null || abs(I) > 7 ? 3 : 2) === 0 && r > 2.6) for (const t of [i * 1.1 + .7, i * 1.1 + .7 + PI]) { const d = sign(I), a = G.T(x0 + r * cos(t - d * .04), y0 + r * sin(t - d * .04)), b = G.T(x0 + r * cos(t + d * .04), y0 + r * sin(t + d * .04)); head(g, b[0], b[1], atan2(b[1] - a[1], b[0] - a[0]), small ? 4.4 : 8, MAG); }
    });
    g.restore();
  };
  const post = (g, m, G, x, y, I, on = 1) => {
    /* 판을 뚫고 선 도선. 비스듬히 보면 막대로, 위에서 보면 단면으로 보인다 */
    const {small, A} = m, [X, Y] = G.T(x, y), wd = small ? 6 : 11, H = (m.h - A.y0) * .62 * G.vz;
    if (G.k < .98) {
      oval(g, X, Y, wd * .9, wd * .9 * G.sq, '#7b6a58');
      const top = Y - H; pen.line(g, [[X, Y], [X, top]], CUD, wd); pen.line(g, [[X, Y], [X, top]], CU, wd * .7); pen.line(g, [[X - wd * .14, Y], [X - wd * .14, top]], 'rgba(255,240,220,.6)', wd * .16);
      if (I && on > .3 && G.k < .5) for (let i = 0; i < 4; i++) { const u = still ? (i + .5) / 4 : (m.t * .22 + i / 4) % 1, q = I > 0 ? u : 1 - u; g.save(); g.globalAlpha = min(1, 4 * u, 4 * (1 - u)) * on; head(g, X, Y - H * q, I > 0 ? -PI / 2 : PI / 2, wd * .95, '#ffd34d'); g.restore(); }
    }
    if (G.k > .5) { g.save(); g.globalAlpha = min(1, (G.k - .5) * 3); cut(g, X, Y - H, small ? 9 : 16, on > .5 ? sign(I) : 0); g.restore(); }
  };
  const north = (g, m, G) => {
    const {small} = m, X = HX(m), [x, y] = G.T(-X + (small ? 1.5 : 1.4), HY - (small ? 4 : 3.4)), L = (small ? 2.1 : 2.2) * G.z * (.4 + .6 * G.sq);
    pen.arrow(g, x, y, x, y - L, EAR, small ? 3 : 5); pen.text(g, '북쪽', x + (small ? 7 : 12), y - L * .55, small ? 13 : 16, {al: 'left', c: EAR, w: 600});
  };
  const side = (m, G) => { const x = G.cx + HX(m) * G.z + (m.small ? 6 : 22); return {x, w: m.w - x - (m.small ? 5 : 22)}; };
  const mini = b => abs(b) < .05 ? 0 : b;
  const S0 = {I: 6, r: 4};
  const aim = s => { const [a, b] = M.needle(s.I, 0, -s.r); return atan2(mini(a), b); };
  /* 지금 그릴 값. 켜고 끄기, 전류를 올리기, 나침반을 옮기기. 직접 만지면 그 값을 따른다 */
  const look = m => {
    const {ui, mem} = m, s = {...m.s};
    if (still || mem.own) return s;
    if (ui.up) s.I = key(m.t, [[0, 6], [1.2, 6], [2.6, 12], [7.4, 12], [8.4, 6]]);
    if (ui.walk) s.r = key(m.t, [[0, 4], [1, 4], [2, 2], [4.8, 2], [5.6, 4], [6.8, 4], [7.6, 6], [9.2, 6], [10.2, 4]]);
    if (ui.mixup) s.I *= key(m.t, [[0, 0], [1, 0], [2.6, 1], [8.2, 1], [9.2, 0]]);
    return s;
  };
  /* 나란한 두 도선: 위쪽만, 아래쪽만, 둘 다 */
  const both = m => still ? [1, 1] : [key(m.t, [[0, 1], [5.2, 1], [5.5, 0], [8, 0], [8.3, 1], [11.6, 1]]), key(m.t, [[0, 1], [.8, 1], [1.1, 0], [3.6, 0], [3.9, 1], [11.6, 1]])];
  const RING = m => Array.from({length: 8}, (_, i) => [m.s.r * 1.45 * cos(i * PI / 4), m.s.r * 1.45 * sin(i * PI / 4), i]);
  /* 지금 놓인 나침반마다 그 자리의 자기장(도선 + 지구) */
  const spotsOf = (m, s, on) => {
    const {ui} = m;
    if (ui.two) { const [a, b] = both(m), k = ui.two === 2 ? M.B(6, 5.2) * (a - b) : 0; return {t: [k, M.EARTH]}; }
    if (ui.all) { const o = {}; for (const [x, y, i] of RING(m)) o[i] = M.needle(s.I * on * (abs(s.I) < 12 ? 1 : 1.35), x, y); return o; }
    if (ui.one) { const [a, b] = M.needle(s.I * on, 0, -s.r); return {o: ui.still ? [0, 1] : [mini(a), b]}; }
    return {};
  };
  /* 바늘의 운동: 자기장이 바늘을 돌리는 돌림힘과 마찰. 그래서 조금 지나쳤다가 멎는다 */
  const sway = (q, [a, b], e) => {
    const n = max(1, ceil(e * 120)), h = e / n;
    for (let i = 0; i < n; i++) { const F = hypot(a, b), c = (a * sin(q[0]) + b * cos(q[0])) / F; q[1] += h * (7.8 * (a * cos(q[0]) - b * sin(q[0]) + .06 * (1 - c)) - 3.6 * q[1]); q[0] += h * q[1]; }
  };
  const wirePart = {
    k: '도선', nick: '곧은 도선', s: S0, b: S0, act: 'I', cols: '1.05fr 1.1fr 1.05fr',
    n: {
      I: {i: 1, at: [0, 0], n: '전류', u: 'A', min: -12, max: 12, step: 3, x0: -12, c: AMP, fmt: v => num(v)},
      r: {i: 1, at: [0, 1], n: '도선까지의 거리', u: 'cm', min: 2, max: 10, step: 1, x0: 1.5, c: DIST},
      B: {at: [1, .5], n: '도선의 자기장', u: '× 10⁻⁵ T', d: 1, fmt: v => trim(v, 1), c: MAG, t: MAGT, f: s => M.B(s.I, s.r), e: s => `(2 × 10⁻⁷) × ${tint(AMP, num(abs(s.I)))} ÷ ${tint(DIST, trim(s.r / 100, 2))}`},
      a: {at: [2, .5], n: '나침반이 돌아간 각', u: '°', c: ANG, f: s => M.turn(s.I, s.r), e: s => `tan θ = ${tint(MAGT, trim(M.B(s.I, s.r), 1))} ÷ 3`},
    },
    l: [['I', 'B', '셀수록 세요'], ['r', 'B', '멀수록 약해요'], ['B', 'a', '지구 자기장과 겨뤄요']],
    steps: [
      {
        k: '예상', h: '전류를 켜면<br>둘레의 나침반은 어떻게 될까요?', p: '흰 판을 뚫고 도선이 곧게 서 있어요. 지금은 전류가 흐르지 않아서 나침반이 모두 북쪽을 가리켜요.',
        s: {I: 12, r: 4}, b: {I: 12, r: 4}, show: [], lit: [], fix: 1, ui: {tilt: 1, all: 1, off: 1, flick: 1}, ask: ['모두 도선을 가리켜요', '도선 둘레를 빙 둘러요', '그대로 북쪽이에요'],
        a: {h: '나침반이 도선을 가운데 두고<br>빙 둘러 늘어서요', show: [], ui: {tilt: 1, all: 1, rings: 1, sw: 1}, p: ['자석이라면 끌어당기는 쪽을 가리켰겠지요. 전류의 자기장은 도선 쪽이 아니라 도선을 도는 방향이에요.', '맞아요. 전류는 둘레에 자기장을 만들고, 그 자기장이 떨어져 있는 나침반을 돌려요. 지구 자기장도 함께 있어서 조금씩 어긋나요.', '구리는 자석이 아니에요. 그런데 전류가 흐르면 둘레에 자기장이 생겨요.']},
        go: '어느 쪽으로 돌까요?',
      },
      {
        k: '방향', h: ({s}) => (s.I < 0 ? '전류가 아래로 흐르면<br>시계 방향으로 돌아요' : s.I ? '전류가 위로 흐르면<br>시계 반대 방향으로 돌아요' : '전류가 없으면<br>자기장도 없어요'), p: '이제 위에서 내려다봐요. 오른손 엄지를 전류 쪽으로 세우고 감아쥐면 네 손가락이 자기장의 방향이에요. 주황 화살표는 방향만 나타낼 뿐 흐르는 것이 아니에요. 전류를 거꾸로도 흘려 보세요.',
        s: {I: 12, r: 4}, b: {I: 12, r: 4}, act: 'I', show: [], lit: ['I'], fix: ['r'], ui: {all: 1, rings: 1, side: 1, rise: 1, arc: 1},
      },
      {
        k: '전류', h: '전류가 2배면<br>자기장도 2배예요', p: '자기력선이 촘촘할수록 자기장이 센 곳이에요. 전류를 6 A에서 12 A로 올리면 선이 2배로 촘촘해져요. 회색 바늘은 6 A일 때예요.',
        s: {I: 12, r: 4}, b: {I: 6, r: 4}, act: 'I', show: ['B'], lit: ['I', 'B'], fix: ['r'], ui: {rings: 1, one: 1, ghost: 1, tag: 1, up: 1},
      },
      {
        k: '거리', h: '거리가 절반이면<br>자기장은 2배예요', p: '도선에 가까울수록 선이 촘촘하지요. 나침반을 끌어 보세요. 거리가 2배, 3배가 되면 자기장은 절반, 3분의 1이 돼요. <b>B = kI/r</b>, k = 2 × 10⁻⁷ T·m/A',
        s: {I: 6, r: 2}, b: {I: 6, r: 4}, act: 'r', show: ['B'], lit: ['r', 'B'], fix: ['I'], ui: {rings: 1, one: 1, ghost: 1, tag: 1, grab: 1, walk: 1},
      },
      {
        k: '각도', h: '지구 자기장과 같아지는 곳에서<br>나침반은 45° 돌아가요', p: '나침반은 두 자기장을 합친 쪽을 가리켜요. 북쪽을 향한 지구 자기장은 약 3 × 10⁻⁵ T로 보았어요. 도선의 자기장도 3 × 10⁻⁵ T이면 한가운데인 45°예요.',
        s: S0, b: S0, act: 'I', show: ['B', 'a'], lit: ['B', 'a'], fix: 1, ui: {one: 1, vec: 1, rings: 1, faint: 1, mixup: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.I ? `나침반이 ${s.I > 0 ? '동쪽' : '서쪽'}으로<br>${num(M.turn(s.I, s.r))}° 돌아가요` : '전류가 없으면<br>나침반은 북쪽을 가리켜요'), p: '나침반을 끌고 전류도 바꿔 보세요. 전류가 거꾸로면 반대쪽으로 돌아요. 아무리 가까이 대도 지구 자기장이 있어서 90°까지는 못 가요.',
        s: {I: 12, r: 4}, b: {I: 6, r: 4}, ui: {one: 1, vec: 1, rings: 1, faint: 1, grab: 1, ghost: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '6 cm 떨어진 나침반을<br>동쪽으로 45° 돌려 보세요', p: '전류를 정하고 확인을 눌러 보세요. 지구 자기장은 약 3 × 10⁻⁵ T예요.',
            s: {I: 3, r: 6}, b: {I: 3, r: 6}, act: 'I', show: ['B'], fix: ['r'], ui: {one: 1, rings: 1, faint: 1, still: 1, tag: 1}, after: {vec: 1, still: 0, tag: 0}, then: again, btn: '확인', ok: m => m.s.I === 9,
            yes: '맞았어요. 9 A예요', yp: '4 cm일 때 6 A였지요. 거리가 1.5배로 멀어졌으니 전류도 1.5배여야 자기장이 똑같이 3 × 10⁻⁵ T가 돼요.',
            no: ({s}) => (s.I === -9 ? '각은 맞지만 서쪽으로 돌아가요. 전류를 뒤집어 보세요.' : `자기장이 ${trim(M.B(s.I, s.r), 1)} × 10⁻⁵ T예요. 지구 자기장과 같아야 45°예요.`),
          },
          {
            h: '가려진 도선의 전류는<br>어느 쪽으로 흐를까요?', p: '위에서 내려다본 나침반이에요. 붉은 끝이 가리키는 쪽을 따라가 보세요.',
            s: {I: -12, r: 4}, b: {I: -12, r: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {all: 1, lid: 1}, after: {lid: 0, rings: 1, arc: 1}, then: again, ask: ['위로, 나에게 와요', '아래로, 멀어져요', '흐르지 않아요'], ok: 1,
            yes: '맞았어요. 아래로 흘러요', yp: '바늘이 시계 방향으로 돌아요. 오른손 네 손가락을 시계 방향으로 감으면 엄지는 화면 속을 가리켜요. 그래서 ⊗예요.',
            why: ['위로 흐르면 시계 반대 방향으로 돌아요. 바늘은 어느 쪽으로 도나요?', '', '흐르지 않으면 모두 북쪽을 가리켜야 해요.'],
          },
          {
            h: '나란한 두 도선 한가운데에<br>나침반을 두면?', p: '두 도선에 같은 세기의 전류가 같은 방향으로 흘러요.',
            s: S0, b: S0, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, then: again, ask: ['동쪽으로 돌아가요', '서쪽으로 돌아가요', '그대로 북쪽이에요'], ok: 2,
            yes: '맞았어요. 그대로 북쪽이에요', yp: '한가운데에서 위쪽 도선은 동쪽으로, 아래쪽 도선은 서쪽으로 똑같이 밀어요. 서로 지워져서 지구 자기장만 남아요.',
            why: ['위쪽 도선만 있다면 그렇지요. 아래쪽 도선은 어느 쪽으로 밀까요?', '아래쪽 도선만 있다면 그렇지요. 위쪽 도선은 어느 쪽으로 밀까요?', ''],
          },
          {
            h: '두 도선의 자기장이<br>서로 지워지는 곳은?', p: '두 도선이 12 cm 떨어져 있어요. 3 A와 9 A가 모두 위로 흘러요.',
            s: S0, b: S0, show: [], lit: [], keep: 1, fix: 1, ui: {null: 1}, after: {null: 2}, then: again, ask: ['자리 P', '자리 Q', '자리 R'], ok: 0,
            yes: '맞았어요. P예요', yp: '3 A ÷ 3 cm와 9 A ÷ 9 cm가 같아서 두 자기장의 크기가 똑같아요. 도선 사이에서는 방향이 반대라 0이 돼요.',
            why: ['', '한가운데에서는 거리가 같으니 전류가 센 쪽이 이겨요.', '9 A 도선에 가까워서 9 A 쪽이 훨씬 세요. 약한 쪽으로 더 가 보세요.'],
          },
        ],
      },
    ],
    enter(m) { const {ui, mem} = m; mem.k = ui.tilt || (ui.rise && !still) ? 0 : 1; mem.on = ui.off ? 0 : 1; mem.own = 0; mem.tap = null; if (ui.lid || ui.two) mem.q = {}; },
    touch(m) { m.mem.own = 1; if (m.ui.vec) m.t = 0; },
    tick(m, e) {
      const {ui, mem} = m, go = (k, v, sp) => { mem[k] = still ? v : mem[k] + clamp(v - mem[k], -e * sp, e * sp); };
      if (mem.k == null) { mem.k = ui.tilt ? 0 : 1; mem.on = ui.off ? 0 : 1; }
      go('k', ui.tilt ? 0 : 1, .6); if (ui.sw && !still) mem.on = key(m.t, [[0, 0], [.6, 0], [.9, 1], [8, 1], [8.3, 0], [10.4, 0]]); else go('on', ui.off ? 0 : 1, .8);
      if (still) return;
      const Q = mem.q || (mem.q = {}), F = spotsOf(m, look(m), ease(mem.on)), tap = ui.flick ? floor((m.t + 4.6) / 5.2) : null;
      for (const id in F) { const q = Q[id] || (Q[id] = [atan2(F[id][0], F[id][1]), 0]); if (ui.still) { q[0] = q[1] = 0; continue; } if (tap !== mem.tap && tap) q[1] += (id % 2 ? -1 : 1) * (8 + 2 * cos(id * 2.1)); sway(q, F[id], min(e, .1)); }
      mem.tap = tap;
    },
    knobs(m) { if (!m.ui.grab) return []; const G = geo(m), [x, y] = G.T(0, -look(m).r); return [{id: 'r', x, y, r: 44}]; },
    pull(m, id, x, y) { const G = geo(m); m.mem.own = 1; if (m.ui.vec) m.t = 0; m.set({r: clamp(round((y - G.cy) / G.z), 2, 10)}, 'r'); },
    draw(g, w, h, m) {
      const {b, ui, small, fs, A, mem} = m, s = look(m), T = m.t, G = geo(m), on = ease(mem.on ?? 1), F = spotsOf(m, s, on), {cx, cy, z} = G;
      const at = id => still || !mem.q || !mem.q[id] ? atan2(F[id][0], F[id][1]) : mem.q[id][0];
      pen.fade(g, 0, 0, w, h, '#e8e1f7', '#faf8fe');
      if (G.k < .98) { /* 판 아래로 나온 도선 */ const wd = small ? 6 : 11; pen.line(g, [[cx, cy], [cx, h]], CUD, wd); pen.line(g, [[cx, cy], [cx, h]], CU, wd * .7); }
      board(g, m, G);
      if (ui.two || ui.null) { twoWires(g, m, G, at); north(g, m, G); veil(g, m, h); return; }
      if (ui.rings) rings(g, m, G, s.I, 0, 0, on * (ui.faint ? .38 : 1));
      north(g, m, G);
      if (ui.all) {
        const L = RING(m).sort((p, q) => q[1] - p[1]);
        const one = q => compass(g, G, q[0], q[1], at(q[2]), G.R);
        if (ui.arc && !still) arc(g, m, G, s.I);
        L.filter(q => q[1] > .1).forEach(one);
        if (!ui.lid) post(g, m, G, 0, 0, s.I, on);
        L.filter(q => q[1] <= .1).forEach(one);
        if (ui.lid) { const [X, Y] = G.T(0, 0), r = small ? 17 : 32; pen.dot(g, X, Y + 3, r, 'rgba(60,50,90,.2)'); pen.dot(g, X, Y, r, '#5b6876'); pen.text(g, '?', X, Y, small ? 18 : 32, {halo: 0, c: '#fff', w: 700}); }
      } else post(g, m, G, 0, 0, s.I, on);
      if (ui.one) {
        const [X, Y] = G.T(0, -s.r), a = at('o'), R = G.R * 1.12, U = small ? 9 : 16;
        /* 거리 */
        const gx = X - (ui.vec ? (s.I < 0 ? -1 : 1) * (small ? 66 : 112) : small ? 24 : 44); pen.span(g, gx, cy, gx, Y, DIST, small ? 2.2 : 3.4, small ? 4 : 6); { const q = ui.vec && s.I < 0 ? 1 : -1; if (ui.vec) for (const y of [cy, Y]) pen.line(g, [[X, y], [gx, y]], 'rgba(31,127,76,.35)', 1.4, [4, 4]); pen.chip(g, `${num(s.r)} cm`, gx + q * (small ? 7 : 12), (cy + Y) / 2, fs, {al: q < 0 ? 'right' : 'left', c: DIST, W: w}); }
        if (ui.ghost && (b.I !== s.I || b.r !== s.r)) { const q = aim(b), [gX, gY] = G.T(0, -b.r); if (b.r !== s.r) compass(g, G, 0, -b.r, q, R, {a: .38}); else { compass(g, G, 0, -s.r, a, R, {hot: m.hot || m.hold}); pen.line(g, [[gX, gY], [gX + sin(q) * R * .82, gY - cos(q) * R * .82]], '#8b97a2', small ? 2 : 4); } }
        if (!(ui.ghost && b.r === s.r && b.I !== s.I)) compass(g, G, 0, -s.r, a, R, {hot: m.hot || m.hold});
        const Bw = M.B(s.I, s.r) * sign(s.I);
        if (ui.tag && s.I) { const x = X + sign(s.I) * R * 1.15, L = clamp(abs(Bw) * U, small ? 14 : 24, small ? 88 : 190); pen.arrow(g, x, Y, x + sign(s.I) * L, Y, MAG, small ? 4.5 : 8); pen.chip(g, `도선 ${trim(abs(Bw), 1)}`, x + sign(s.I) * (L + (small ? 6 : 12)), Y, small ? 13 : fs, {al: s.I > 0 ? 'left' : 'right', c: MAGT, W: w}); }
        /* 지금 전류 */
        if ((ui.up || ui.mixup) && !still && !mem.own) pen.chip(g, `${num(round(s.I))} A`, X - (small ? 13 : 26), cy - (small ? 15 : 26), small ? 13 : 15, {al: 'right', c: AMP, W: w});
        if (ui.vec) {
          const V = small ? 11 : 20, e = M.EARTH * V, q = clamp(Bw * V, -(small ? 86 : 230), small ? 86 : 230), wd = small ? 4 : 7;
          if (abs(q) > 2) { pen.line(g, [[X + q, Y], [X + q, Y - e]], '#a9b3bf', 1.6, [4, 4]); pen.line(g, [[X, Y - e], [X + q, Y - e]], '#a9b3bf', 1.6, [4, 4]); pen.arrow(g, X, Y, X + q, Y, MAG, wd); }
          pen.arrow(g, X, Y, X, Y - e, EAR, wd);
          const nx = X + q, ny = Y - e;
          /* 도선 몫을 지구 몫의 끝에 이어 붙이면 합이 된다 */
          if (!still && !m.hold && abs(q) > (small ? 12 : 20)) { const u = ui.mixup ? T % 9.2 - 2.9 : T % 6 - .8, up = ease(u / 1.1), al = clamp(min(u / .25, (4.9 - u) / .4), 0, 1); if (al > 0) { g.save(); g.globalAlpha = al * .62; pen.arrow(g, X, Y - e * up, X + q, Y - e * up, MAG, wd); g.restore(); } }
          if (abs(q) > 2) pen.arrow(g, X, Y, nx, ny, ANG, wd);
          const t = atan2(q, e), rr = small ? 17 : 32; if (abs(t) > .1) { g.beginPath(); g.arc(X, Y, rr, -PI / 2, -PI / 2 + t, t < 0); g.strokeStyle = ANG; g.lineWidth = small ? 2 : 3.4; g.stroke(); }
          const sg = q < 0 ? -1 : 1;
          pen.chip(g, `지구 3`, X - sg * (small ? 8 : 13), Y - e * .62, small ? 13 : 15, {al: sg > 0 ? 'right' : 'left', c: EAR, W: w});
          const by = ui.grab && abs(q) / 2 < (small ? 40 : 50);
          if (abs(q) > (ui.mixup && small && !still ? 12 : 2)) { if (by) pen.chip(g, `도선 ${trim(abs(Bw), 1)}`, nx + sg * (small ? 6 : 12), Y + (small ? 4 : 6), small ? 13 : 15, {al: sg > 0 ? 'left' : 'right', c: MAGT, W: w}); else pen.chip(g, `도선 ${trim(abs(Bw), 1)}`, X + q / 2, Y + (small ? 26 : 42), small ? 13 : 15, {c: MAGT, W: w}); pen.chip(g, `${num(M.turn(s.I, s.r))}°`, nx + sg * (small ? 6 : 12), ny - (small ? 8 : 12), fs + (small ? 0 : 2), {al: sg > 0 ? 'left' : 'right', c: ANG, W: w}); }
        }
        if (ui.grab) { pen.knob(g, X, Y + R + (small ? 9 : 14), DIST, 'y', m.hot || m.hold, small ? 10 : 13); }
      }
      if (ui.side) sideCard(g, m, G);
      veil(g, m, h);
    },
  };
  /* 도는 방향을 한 바퀴 그려 보인다. 흐르는 것이 아니라 화살표를 그리는 것 */
  const turnAt = m => m.t < (m.ui.rise ? 2 : .2) ? 0 : key(m.t - (m.ui.rise ? 2 : .2), [[0, 0], [.4, 0], [2.4, 1], [5.6, 1], [5.61, 0], [5.9, 0]]);
  const arc = (g, m, G, I) => {
    const u = turnAt(m), {small} = m, v = (m.t - (m.ui.rise ? 2 : .2)) % 5.9, a = clamp((5.5 - v) / .5, 0, 1); if (u < .02 || abs(I) < 1 || G.k < .98) return;
    const n = 2 + round(46 * u), d = sign(I), P = Array.from({length: n + 1}, (_, i) => { const t = -.5 + d * 5.3 * u * i / n; return G.T(2.9 * cos(t), 2.9 * sin(t)); }), [e, f] = [P[n], P[n - 1]], k = small ? 3.6 : 7;
    g.save(); g.globalAlpha = a; pen.line(g, P, '#fffdf8', k * 2.6); pen.line(g, P, MAGT, k); head(g, e[0], e[1], atan2(e[1] - f[1], e[0] - f[0]), k * 2, MAGT); g.restore();
  };
  /* 화살의 앞뒤로 ⊙ ⊗ 를 알려 주고, 오른손을 보여 준다 */
  const sideCard = (g, m, G) => {
    const {small, h, A, s} = m, q = side(m, G), x = q.x, W = q.w, y0 = A.y0 + (small ? 1 : 6), H = h - y0 - (small ? 7 : 20), h1 = H * (small ? .47 : .46), up = s.I >= 0;
    g.save(); g.globalAlpha = ease((G.k - .6) / .4);
    card(g, x, y0, W, h1); card(g, x, y0 + h1 + (small ? 5 : 12), W, H - h1 - (small ? 5 : 12));
    [[1, '나에게 와요'], [-1, '멀어져요']].forEach(([d, t], i) => {
      const y = y0 + h1 * (.27 + i * .48), r = small ? 9 : 17, on = s.I && (d > 0) === up;
      if (on) pen.box(g, x + (small ? 3 : 6), y0 + h1 * (.03 + i * .48), W - (small ? 6 : 12), h1 * .46, small ? 7 : 10, '#fdf1e2');
      cut(g, x + (small ? 17 : 34), y - (small ? 0 : 4), r, d);
      if (small) { pen.text(g, d > 0 ? '화살촉' : '화살 깃', x + 33, y - 9, 13, {al: 'left', halo: 0, c: C.soft}); pen.text(g, t, x + 33, y + 8, 13, {al: 'left', halo: 0, w: 600}); }
      else { const u = still || !on ? .5 : m.t * .45 % 1; g.save(); if (u !== .5) g.globalAlpha *= clamp(min(u, 1 - u) * 5, 0, 1); dart(g, x + 34 + (W - 34) / 2 + 6 - d * (u - .5) * 20, y - 14, min(78, W - 96), -d); g.restore(); pen.text(g, t, x + 34 + (W - 34) / 2 + 6, y + 14, 15, {halo: 0, w: 600}); }
    });
    const hy = y0 + h1 + (H - h1) * .53, sz = small ? 15.5 : min(34, W / 5.6);
    hand(g, x + W * (up ? .6 : .42), hy, sz, up ? 0 : PI, still || !s.I ? {ring: 1} : {ring: 1, sweep: max(.04, turnAt(m)), ra: m.t < 2.4 ? 0 : clamp(min((m.t - 2.2) % 5.9 / .3, (5.4 - (m.t - 2) % 5.9) / .5), 0, 1)});
    g.restore();
  };
  const twoWires = (g, m, G, at) => {
    const {small, fs, ui, w} = m, U = small ? 13 : 24, wd = small ? 4.5 : 8;
    if (ui.two) {
      const D = 5.2, on = ui.two === 2, [a, b] = on ? both(m) : [1, 1];
      if (on) { rings(g, m, G, 6, 0, D, .3 * a); rings(g, m, G, 6, 0, -D, .3 * b); }
      post(g, m, G, 0, D, 1, a); post(g, m, G, 0, -D, 1, b);
      compass(g, G, 0, 0, at('t'), G.R * 1.15);
      const [X, Y] = G.T(0, 0), r = G.R * 1.3, L = small ? 34 : 70;
      if (on) for (const [k, d, n] of [[a, 1, '위쪽 도선'], [b, -1, '아래쪽 도선']]) { if (k < .02) continue; g.save(); g.globalAlpha = k; pen.arrow(g, X + d * r, Y, X + d * (r + L), Y, MAG, wd); if (small) pen.chip(g, n, X + d * (r + L + 6), Y, 13, {al: d > 0 ? 'left' : 'right', c: MAGT, W: w}); else pen.chip(g, n, X + d * (r + L * .5), Y + 30, 15, {c: MAGT, W: w}); g.restore(); }
      return;
    }
    /* 재는 점이 R, Q, P 로 옮겨 가며 두 화살표의 길이를 견준다 */
    const D = 12, f = 1, on = ui.null === 2, go = on && !still, v = m.t % 10.6, q = go ? key(m.t, [[0, 9], [1.4, 9], [2.8, 6], [3.6, 6], [5, 3], [10.59, 3], [10.6, 9]]) : 0, al = go ? clamp(min(v / .4, (10.5 - v) / .5), 0, 1) : 1;
    const pairOf = (d, r) => { const [X, Y] = G.T(-D / 2 + d, 0), k = U * (small ? .9 : 1.1); g.save(); g.globalAlpha *= al; pen.arrow(g, X, Y - r, X, Y - r - 6 / d * k, MAG, wd); pen.arrow(g, X, Y + r, X, Y + r + min(18 / (12 - d) * k, small ? 70 : 150), MAG, wd); g.restore(); };
    if (on) { rings(g, m, G, 3, -D / 2, 0, .3); rings(g, m, G, 9, D / 2, 0, .3); }
    const a = G.T(-D / 2, 0), b = G.T(D / 2, 0);
    pen.line(g, [a, b], '#c3cad3', small ? 1.4 : 2, [5, 5]);
    post(g, m, G, -D / 2, 0, 1); post(g, m, G, D / 2, 0, 1);
    pen.chip(g, '3 A', a[0], a[1] + (small ? 24 : 42), fs, {c: AMP, W: w}); pen.chip(g, '9 A', b[0], b[1] + (small ? 24 : 42), fs, {c: AMP, W: w});
    [['P', 3], ['Q', 6], ['R', 9]].forEach(([n, d]) => {
      const [X, Y] = G.T(-D / 2 + d * f, 0), ok = on && n === 'P' && (!go || q < 3.05 && al > .5);
      pen.dot(g, X, Y, small ? 10 : 18, ok ? MAG : '#fff'); g.beginPath(); g.arc(X, Y, small ? 10 : 18, 0, 7); g.strokeStyle = ok ? MAGT : '#7c8893'; g.lineWidth = small ? 1.8 : 3; g.stroke(); pen.text(g, n, X, Y, small ? 13 : 20, {halo: 0, w: 700, c: ok ? '#fff' : C.ink});
      if (on && (!go || q <= d + .02)) pairOf(d, small ? 13 : 23);
    });
    if (go && [3, 6, 9].every(d => abs(q - d) > .02)) { const [X, Y] = G.T(-D / 2 + q, 0), r = min(1, ...[3, 6, 9].map(d => abs(q - d))); pairOf(q, mix(small ? 13 : 23, small ? 5 : 8, r)); if (r > .7) pen.dot(g, X, Y, small ? 3 : 5, MAGT); }
  };

  /* ═══ ② 코일 ═══ */
  const cache = {};
  /* 자기력선: 코일 한가운데를 고르게 나눈 자리에서 출발한다. n 은 위쪽 절반의 수 */
  const lines = (N, n) => {
    const k = N + ':' + n;
    if (!cache[k]) {
      const f = (x, y) => M.coil(N, x, y);
      cache[k] = Array.from({length: n}, (_, j) => {
        const y = (j + .5) / n * .9, a = M.trace(f, 0, y, {h: .08, n: 420, R: 9}), e = a[a.length - 1];
        if (hypot(e[0], e[1] - y) < .01) return a;
        return M.trace(f, 0, y, {h: .08, n: 420, R: 9, back: 1}).reverse().concat(a);
      });
    }
    return cache[k];
  };
  const field = (g, m, G, N, n, d, al = 1, grow = 1) => {
    const {small} = m, {cx, cy, R} = G;
    g.save(); g.globalAlpha *= al;
    for (const L of lines(N, n)) for (const q of [-1, 1]) {
      const all = L.map(([x, y]) => [cx + x * R, cy + q * y * R]), P = grow < 1 ? all.slice(0, max(2, ceil(all.length * grow))) : all;
      pen.line(g, P, MAG, small ? 1.4 : 2.4);
      if (!d) continue;
      const at = i => { if (i > P.length - 2) return; const p = P[clamp(i, 1, P.length - 2)], u = P[clamp(i, 1, P.length - 2) + 1]; head(g, p[0], p[1], atan2(u[1] - p[1], u[0] - p[0]) + (d < 0 ? PI : 0), small ? 4.6 : 8.5, MAG); };
      /* 안쪽 한가운데와 바깥쪽 맨 먼 자리 */
      let far = 0; L.forEach((p, i) => { if (abs(p[1]) > abs(L[far][1])) far = i; });
      const mid = L.reduce((b, p, i) => (abs(p[0]) + abs(p[1]) * .5 < abs(L[b][0]) + abs(L[b][1]) * .5 && i > 0 && i < L.length - 2 ? i : b), 1);
      at(mid); if (far > 3 && far < L.length - 4) at(far);
    }
    g.restore();
  };
  /* 감는 동안 선의 수가 바뀔 때 갑자기 튀지 않게 겹쳐 넘긴다 */
  const fieldOf = (g, m, G, s, d, al = 1) => {
    const f = force(s) * 1.5, n = nOf(m, s), top = m.small ? 7 : 12, k = f % 1;
    if (still || k < .3 || k >= .5 || f < 1 || f >= top) return field(g, m, G, 10, n, d, al);
    const u = (k - .3) / .2; field(g, m, G, 10, floor(f), d, al * (1 - u)); field(g, m, G, 10, floor(f) + 1, d, al * u);
  };
  const geo2 = m => {
    const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, R = small ? 30 : clamp(W / 13, 54, 64);
    return {cx: A.x0 + W * (ui.core ? (small ? .43 : .44) : .5), cy: A.y0 + H * (ui.core ? .4 : .48), R, W, H};
  };
  const strands = (g, m, G, N, I, front, o = {}) => {
    const {small} = m, {cx, cy, R} = G, q = clamp((N - 10) / 10, 0, 2), wd = small ? 3.6 - .8 * q : q < 1 ? 7.5 - 1.5 * q : 7.6 - 1.6 * q, rx = R * .2, C0 = m.ui.wind ? m.s.N : N;
    /* 감는 동안(소수)에는 끝 고리에서 하나가 갈라져 나온다 */
    const at = M.spots(N); if (N % 1 > .02 && N % 1 < .98) at.push(M.LEN / 2);
    at.forEach((x, i) => {
      const X = cx + x * R, path = () => { g.beginPath(); g.ellipse(X, cy, rx, R, 0, -PI / 2, PI / 2, !front); };
      if (o.wipe != null && X > o.wipe) return;
      g.lineCap = 'round'; path(); g.strokeStyle = front ? CUD : '#a9764f'; g.lineWidth = wd; g.stroke(); path(); g.strokeStyle = front ? CU : '#c79c78'; g.lineWidth = wd * .68; g.stroke();
      if (front && I && i % (C0 > 25 ? 4 : C0 > 15 ? 2 : 1) === (C0 > 15 ? 1 : 0)) { const u = still ? 0 : ((m.t * .5 + i * .37) % 1 - .5) * 1.7, t = (I > 0 ? 1 : -1) * u, y = sin(clamp(t, -1.3, 1.3)), c = cos(clamp(t, -1.3, 1.3)); g.save(); g.globalAlpha = min(1, (1 - abs(u) / .85) * 5); head(g, X + rx * c, cy + y * R, atan2(cos(t) * R, -sin(t) * rx) + (I < 0 ? PI : 0), small ? 4.6 : 8.5, '#ffd34d'); g.restore(); }
    });
  };
  const leads = (g, m, G, wipe) => {
    const {small, h} = m, {cx, cy, R} = G, L = M.LEN / 2 * R, wd = small ? 3 : 6;
    for (const q of [-1, 1]) { const x = cx + q * L; if (wipe != null && x > wipe) continue; const P = [[x, cy + R], [x + q * R * .1, cy + R * 1.2], [x + q * R * .1, h]]; pen.line(g, P, CUD, wd); pen.line(g, P, CU, wd * .66); }
  };
  const poles = (g, m, G, d, off) => {
    const {small} = m, {cx, cy, R} = G, r = small ? 11 : 20;
    for (const q of [-1, 1]) { const n = q * d > 0, x = cx + q * (M.LEN / 2 * R + (off || R * .72)); g.save(); g.shadowColor = 'rgba(30,50,70,.25)'; g.shadowBlur = 6; pen.box(g, x - r, cy - r, r * 2, r * 2, r * .4, n ? NP : SP); g.restore(); pen.text(g, n ? 'N' : 'S', x, cy + 1, small ? 14 : 24, {halo: 0, c: '#fff', w: 700}); }
  };
  const bar = (g, m, G, d, from) => {
    const {cx, cy, R} = G, L = M.LEN / 2 * R + R * .1, y = cy - R * .92, H = R * 1.84;
    g.save(); g.beginPath(); g.rect(from, y - 20, 4000, H + 40); g.clip();
    g.shadowColor = 'rgba(30,50,70,.3)'; g.shadowBlur = 10; pen.box(g, cx - L, y, L * 2, H, R * .1, '#999'); g.shadowBlur = 0;
    g.beginPath(); g.roundRect(cx - L, y, L * 2, H, R * .1); g.clip();
    g.fillStyle = d > 0 ? SP : NP; g.fillRect(cx - L, y, L, H); g.fillStyle = d > 0 ? NP : SP; g.fillRect(cx, y, L, H); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(cx - L, y, L * 2, H * .16);
    for (const q of [-1, 1]) pen.text(g, q * d > 0 ? 'N' : 'S', cx + q * L * .62, cy + 1, R * .8, {halo: 0, c: '#fff', w: 700});
    g.restore();
  };
  const paper = (g, x, y, L, a) => {
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#6b7886'; g.lineWidth = max(1.1, L * .055); const b = L * .3;
    g.beginPath(); g.roundRect(-b / 2, 0, b, L, b / 2); g.stroke(); g.beginPath(); g.roundRect(-b * .28, L * .2, b * .56, L * .62, b * .28); g.stroke(); g.restore();
  };
  const force = s => M.strength(s.N, s.I);
  const nOf = (m, s) => clamp(round(force(s) * 1.5), force(s) ? 1 : 0, m.small ? 7 : 12);
  const N0 = {N: 10, I: 1};
  /* 지금 그릴 값: 감는 동안의 감은 수, 철심이 들어온 정도(1 밖, 0 안) */
  const look2 = m => { const s = {...m.s}; if (m.ui.wind && !still && !m.mem.own) s.N = key(m.t, [[0, 10], [1.4, 10], [3.6, 20], [8, 20], [9.4, 10]]); return s; };
  const away = m => m.ui.slide && !still ? key(m.t, [[0, 1], [1.2, 1], [2.6, 0], [9.4, 0], [10.8, 1]]) : 0;
  const coilPart = {
    k: '코일', nick: '코일과 전자석', s: N0, b: N0, act: 'N', cols: '1.05fr 1fr 1fr',
    n: {
      N: {i: 1, at: [0, 0], n: '감은 수', u: '번', min: 10, max: 40, step: 10, x0: 0, c: TURN},
      I: {i: 1, at: [0, 1], n: '전류', u: 'A', d: 1, fmt: v => trim(v, 1), min: -2, max: 2, step: .5, x0: -2, c: AMP},
      S: {at: [1, .5], n: '코일 속 자기장', u: '배', d: 1, fmt: v => trim(v, 1), tag: () => '', c: MAG, t: MAGT, f: force, e: s => `${tint(TURN, trim(s.N / 10, 1))} × ${tint(AMP, trim(abs(s.I), 1))}`},
      K: {at: [2, .5], n: '철심에 붙은 클립', u: '개', c: '#5b6876', f: s => force(s) * 2, e: s => `${tint(MAGT, trim(force(s), 1))} × 2, 모형 값`},
    },
    l: [['N', 'S', '많을수록 겹쳐요'], ['I', 'S', '셀수록 세요'], ['S', 'K', '철심을 자석으로']],
    steps: [
      {
        k: '예상', h: '곧은 도선을 동그랗게 말면<br>안쪽 자기장은 어떻게 될까요?', p: '⊙는 화면 밖으로 나오는 자기장, ⊗는 화면 속으로 들어가는 자기장이에요. 도선 위쪽은 모두 ⊙예요.',
        s: N0, b: N0, show: [], lit: [], fix: 1, ui: {bend: 1}, ask: ['서로 지워져요', '한쪽으로 겹쳐서 세져요', '곧을 때와 똑같아요'],
        a: {h: '고리 안쪽에는<br>같은 방향의 자기장이 모여요', show: [], ui: {bend: 2}, p: ['지워지려면 ⊙와 ⊗가 만나야 해요. 안쪽에는 나오는 자기장만 모이지요.', '맞아요. 도선의 어느 토막이든 안쪽에는 ⊙를 만들어요. 그래서 겹쳐서 세져요.', '바깥의 ⊗는 멀리 흩어지고 안쪽의 ⊙는 한데 모여요.']},
        go: '옆에서 잘라 볼까요?',
      },
      {
        k: '고리', h: '자기력선은 고리를<br>꿰뚫고 돌아서 나와요', p: '고리를 세로로 자르면 위에서는 전류가 나오고 아래에서는 들어가요. 두 곳의 자기장이 안쪽에서는 모두 오른쪽을 향해요.',
        s: N0, b: N0, show: [], lit: [], fix: 1, ui: {ring: 1},
      },
      {
        k: '감기', h: '같은 길이에 2배로 감으면<br>코일 속 자기장도 2배예요', p: '고리를 줄지어 놓은 것이 코일이에요. 고리마다 만든 자기장이 겹쳐서 안쪽은 고르고 세요. 10번 감고 1 A일 때를 1배로 세었어요.',
        s: {N: 20, I: 1}, b: N0, show: ['S'], lit: ['N', 'S'], fix: ['I'], ui: {lines: 1, wind: 1},
      },
      {
        k: '닮은꼴', h: ({s}) => (s.I < 0 ? '전류를 뒤집으면<br>N극과 S극도 바뀌어요' : s.I ? '코일의 자기장은<br>막대자석과 똑 닮았어요' : '전류를 끊으면<br>자석이 아니에요'), p: '코일 자리에 막대자석을 겹쳐 봤어요. 바깥의 자기력선이 거의 같아요. 오른손 네 손가락을 전류 쪽으로 감으면 엄지 쪽이 N극이에요. 전류를 거꾸로도 흘려 보세요.',
        s: {N: 20, I: 1}, b: {N: 20, I: 1}, act: 'I', show: ['S'], lit: ['I', 'S'], fix: ['N'], ui: {lines: 1, wipe: 1, hand: 1},
      },
      {
        k: '철심', h: '철심을 넣으면<br>훨씬 센 전자석이 돼요', p: '코일의 자기장이 철심을 자석으로 만들어요. 코일만으로는 거의 안 붙던 클립이 줄줄이 붙어요. 클립의 수는 어림을 돕는 모형 값이에요.',
        s: {N: 20, I: 1.5}, b: {N: 20, I: 1.5}, act: 'I', show: ['S', 'K'], lit: ['S', 'K'], fix: 1, ui: {core: 1, lines: 1, slide: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.I ? `${num(s.N)}번 감고 ${trim(abs(s.I), 1)} A를 흘리면<br>클립이 ${num(M.clips(s.N, s.I, 1))}개 붙어요` : '전류를 끊으면<br>클립이 모두 떨어져요'), p: '감은 수와 전류를 바꿔 보세요. 전류를 거꾸로 흘리면 극은 바뀌지만 클립은 똑같이 붙어요. 쇠는 N극에도 S극에도 끌리기 때문이에요.',
        s: {N: 40, I: 1}, b: {N: 20, I: 1}, ui: {core: 1, lines: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '이 코일의 N극은<br>어느 쪽 끝일까요?', p: '노란 화살표가 앞쪽 도선에 흐르는 전류예요. 오른손으로 감아쥐어 보세요.',
            s: {N: 10, I: -1}, b: {N: 10, I: -1}, show: [], lit: [], keep: 1, fix: 1, ui: {quiz: 1}, after: {quiz: 0, lines: 1, hand: 1, pole: 1}, ask: ['왼쪽 끝', '오른쪽 끝', '양쪽 모두'], ok: 0,
            yes: '맞았어요. 왼쪽 끝이에요', yp: '앞쪽에서 전류가 위로 흘러요. 네 손가락을 앞에서 위로 감아쥐면 엄지가 왼쪽을 가리켜요.',
            why: ['', '네 손가락이 앞쪽에서 위를 향하게 감아쥐어 보세요. 엄지는 어느 쪽인가요?', '자석의 한쪽 끝이 N극이면 반대쪽 끝은 S극이에요.'],
          },
          {
            h: '클립을 꼭 12개<br>붙여 보세요', p: '20번 감고 1 A일 때 4개가 붙었어요. 감은 수와 전류를 정하고 확인을 눌러 보세요.',
            s: {N: 10, I: 2}, b: {N: 10, I: 2}, act: 'N', show: ['S'], ui: {core: 1, lines: 1, bare: 1}, after: {bare: 0}, btn: '확인', ok: m => M.clips(m.s.N, m.s.I, 1) === 12,
            yes: '맞았어요. 12개예요', yp: '감은 수 × 전류가 60이면 돼요. 30번에 2 A도 되고 40번에 1.5 A도 돼요.',
            no: ({s}) => `클립이 ${num(M.clips(s.N, s.I, 1))}개 붙었어요. ${M.clips(s.N, s.I, 1) < 12 ? '더 감거나 전류를 올려 보세요.' : '조금 약하게 해 보세요.'}`,
          },
          {
            h: '고철을 옮기는 기중기는 왜<br>영구 자석을 쓰지 않을까요?', p: '이 기중기의 둥근 판은 커다란 전자석이에요.',
            s: N0, b: N0, show: [], lit: [], keep: 1, fix: 1, ui: {crane: 1}, after: {crane: 2}, ask: ['전기를 아끼려고', '원하는 곳에 내려놓으려고', '고철이 녹슬지 않게 하려고'], ok: 1,
            yes: '맞았어요. 끌 수 있어서예요', yp: '전류를 끊으면 자석의 성질이 사라져서 고철이 한꺼번에 떨어져요. 영구 자석이라면 붙은 고철을 떼어 내기 어려워요.',
            why: ['전자석은 붙이는 동안 전류를 계속 써요.', '', '자석이 녹을 막아 주지는 않아요. 고철을 다 옮긴 다음에 할 일을 떠올려 보세요.'],
          },
        ],
      },
    ],
    enter(m) { const {ui, mem} = m; mem.b = 0; mem.d = 0; mem.own = 0; mem.c = []; m.t = 0; if (still && ui.bend === 2) mem.b = 1; },
    touch(m) { m.mem.own = 1; },
    tick(m, e) {
      const {ui, mem, s} = m; mem.b = ui.bend === 2 ? (still ? 1 : key(m.t, [[0, 0], [.3, 0], [2.9, 1], [8.6, 1], [10.6, 0], [11, 0]])) : 0;
      /* 클립: 앞의 것이 붙어야 다음 것이 매달린다. 가까울수록 세게 끌리고, 힘이 사라지면 한꺼번에 떨어진다. [바닥 0, 붙음 1, 빠르기] */
      const c = mem.c || (mem.c = []), n = ui.core && !ui.bare && away(m) < .02 ? M.clips(s.N, s.I, 1) : 0;
      for (let i = 0; i < 20; i++) {
        const q = c[i] || (c[i] = [0, 0]); if (ui.bare || !ui.core) { q[0] = q[1] = 0; continue; }
        if (i < n) { if (i && c[i - 1][0] < .4 || i > 3 && c[i - 4][0] < 1) { if (!q[0]) continue; } if (q[0] < 1) { q[1] += e * (3 + 22 * q[0]); q[0] = min(1, q[0] + q[1] * e); if (q[0] === 1) q[1] = 0; } } else if (q[0] > 0) { if (q[1] > 0) q[1] = 0; q[1] -= e * 9; q[0] = max(0, q[0] + q[1] * e); if (!q[0]) q[1] = 0; }
      }
      mem.d = ui.crane === 2 ? (still ? 1 : (mem.d || 0) + e) : 0; },
    draw(g, w, h, m) {
      const {ui, small, fs, A} = m, s = look2(m), off = away(m);
      if (ui.crane) return crane(g, w, h, m);
      pen.fade(g, 0, 0, w, h, '#f3effb', '#fbfaff');
      if (ui.bend) return bend(g, w, h, m);
      const G = geo2(m), {cx, cy, R} = G, d = sign(s.I);
      if (ui.ring) return hoop(g, w, h, m, G);
      const L = M.LEN / 2 * R, wipe = ui.wipe && s.I ? cx + L * 1.25 * (still ? 0 : cos(m.t * .7) * 1.25) : null;
      if (ui.lines && s.I) { fieldOf(g, m, G, s, d, ui.core ? mix(.55, .25, off) : .9); roof(g, m); }
      if (!ui.quiz) leads(g, m, G, wipe);
      strands(g, m, G, s.N, s.I, 0, {wipe});
      if (ui.core) {
        const X = L + R * 1.05, y = R * .56, q = g.createLinearGradient(0, cy - y, 0, cy + y); q.addColorStop(0, '#e3e8ee'); q.addColorStop(.4, '#aab4c0'); q.addColorStop(1, '#6f7c8a');
        const sh = off * (w - cx + X + 12); pen.box(g, cx - X + sh, cy - y, X * 2, y * 2, small ? 3 : 6, q);
        if (s.I && off < .3) for (const p of [-1, 1]) pen.text(g, p * d > 0 ? 'N' : 'S', cx + sh + p * (X - R * .34), cy, small ? 14 : 24, {halo: small ? 2 : 3, c: p * d > 0 ? NP : SP, w: 700});
      } else if (ui.lines && s.I && wipe == null) { /* 안쪽 자기력선이 뒤쪽 도선보다 앞에 보이게 한 번 더 */ g.save(); g.beginPath(); g.rect(cx - L, cy - R, L * 2, R * 2); g.clip(); fieldOf(g, m, G, s, d); g.restore(); }
      if (ui.wind && !still && s.I) { /* 코일 속 자기장: 길이가 세기 */ const a = force({N: ceil(s.N - .02), I: s.I}) * R * .58; pen.arrow(g, cx - d * a, cy, cx + d * a, cy, MAGT, small ? 7 : 13); }
      strands(g, m, G, s.N, s.I, 1, {wipe});
      if (wipe != null) { bar(g, m, G, d, max(wipe, cx - L * 1.1)); }
      if (ui.wipe && !s.I) pen.chip(g, '자기장 없음', cx, cy - R - (small ? 14 : 26), fs, {c: C.soft, W: w});
      if ((ui.wipe || ui.pole) && s.I) poles(g, m, G, d, small ? R * .7 : R * .62);
      if (ui.quiz) for (const q of [-1, 1]) pen.chip(g, q < 0 ? '왼쪽 끝' : '오른쪽 끝', cx + q * (L + R * (small ? .36 : 1.1)), cy, small ? 13 : fs, {W: w, al: small ? (q < 0 ? 'right' : 'left') : 0});
      if (ui.hand && s.I) { const x = small ? w - 44 : w - 116, y = small ? h - 40 : h - 88; if (!small) { card(g, x - 92, y - 74, 184, 148); } hand(g, x + (d > 0 ? -1 : 1) * (small ? 2 : 8), y - (small ? 4 : 0), small ? 12 : 25, d * PI / 2, {bar: 1, thumb: NP}); }
      if (ui.core && !ui.bare) {
        const goal = M.clips(s.N, s.I, 1), C1 = m.mem.c || [], n = still ? goal : C1.filter(q => q[0] >= 1).length, len = small ? 15 : 31, x1 = cx + L + R * 1.05, gap = small ? 7.4 : 14.5, wob = still ? 0 : .05;
        for (let i = 0; i < (still ? n : 20); i++) { const c = i % 4, r = i >> 2, p = still ? 1 : C1[i] ? C1[i][0] : 0; if (!p) continue; const Y = cy + R * .56 - (small ? 2 : 4) + r * len * .86; g.save(); g.globalAlpha = min(1, p * 9); paper(g, x1 - (small ? 4 : 8) - c * gap + (1 - p) * ((i * 5) % 7 - 3) * (small ? 1.5 : 3), mix(h - (small ? 18 : 42), Y, p), len, sin(m.t * 1.7 + c * 1.3 + r) * wob * (r + 1) * .6 + (1 - p) * sin(i * 2.3 + 1.2) * 1.2); g.restore(); }
        if (n) pen.chip(g, `${n}개`, x1 + (small ? 6 : 16), cy + R * .56 + (small ? 18 : 40), fs + (small ? 0 : 1), {al: 'left', W: w}); else if (still || !goal && !C1.some(q => q[0] > 0)) pen.chip(g, '안 붙어요', x1 - gap, cy + R * .56 + (small ? 18 : 34), small ? 13 : fs, {c: C.soft, W: w});
      }
      if (ui.core) { const x = cx + L + R * .4, y = h - (small ? 9 : 26); oval(g, x, y, small ? 44 : 92, small ? 6 : 13, 'rgba(90,75,130,.16)'); for (let i = 0; i < 9; i++) paper(g, x + (i - 4) * (small ? 8 : 17), y - (small ? 6 : 10) + (i % 3) * (small ? 1 : 3), small ? 14 : 27, i * 2.3 + 1.2); }
      if (ui.wind && !still) pen.chip(g, `${ceil(s.N - .02)}번, ${trim(force({N: ceil(s.N - .02), I: s.I}), 1)}배`, cx, cy + R + (small ? 17 : 30), small ? 13 : fs, {c: TURN, W: w});
      else if (!small && !ui.quiz && !ui.core) pen.chip(g, `${num(s.N)}번`, cx - L * .0, cy + R + 30, fs, {c: TURN, W: w});
      veil(g, m, h);
    },
  };
  /* 곧은 도선을 고리로 만다 */
  const bend = (g, w, h, m) => {
    const {A, small, fs, ui, mem} = m, W = w - A.x0, H = h - A.y0, R = small ? 50 : min(104, H * .25), k = max(.001, ease(mem.b || 0)) * .97, cx = A.x0 + W * .5, cy = A.y0 + H * .52 + R * k * (small ? .8 : .8), kap = k / R, half = PI * R;
    const at = (s, off = 0) => { const t = s * kap; return [cx + sin(t) / kap - sin(t) * off, cy - (1 - cos(t)) / kap - cos(t) * off]; };
    const wd = small ? 5.5 : 11, P = Array.from({length: 73}, (_, i) => at(-half + 2 * half * i / 72)), n = 11, r = small ? 6.4 : 12;
    for (let i = 0; i < n; i++) { const s = -half + 2 * half * (i + .5) / n; for (const o of [.36, .7]) { const p = at(s, o * R); mark(g, p[0], p[1], r, 1, o > .5 ? .62 : 1); } for (const o of [.36, .7]) { const p = at(s, -o * R); mark(g, p[0], p[1], r, -1, o > .5 ? .5 : .85); } }
    for (const e of [P[0], P[72]]) { const y = max(A.y0 - (small ? 8 : 0), 0); pen.line(g, [e, [e[0], y]], CUD, wd * .7); pen.line(g, [e, [e[0], y]], CU, wd * .46); }
    pen.line(g, P, CUD, wd); pen.line(g, P, CU, wd * .68);
    for (let i = 0; i < 6; i++) { const u = still ? (i + .5) / 6 : (m.t * .09 + i / 6) % 1, s = -half + 2 * half * u, p = at(s), t = -s * kap; head(g, p[0], p[1], t, wd * .95, '#ffd34d'); }
    if (mem.b >= .98) { const x = cx + R * 1.95, y = cy - R * 1.05; pen.line(g, [[cx + R * .5, y], [x, y]], '#8a5a34', small ? 1.6 : 2.4); pen.dot(g, cx + R * .5, y, small ? 3 : 5, '#8a5a34'); pen.chip(g, small ? '⊙만 가득' : '안쪽은 ⊙만 가득', x, y, small ? 13 : fs, {al: 'left', c: MAGT, W: w}); }
    else if (!ui.bend || (mem.b || 0) < .02) { pen.chip(g, '나오는 자기장 ⊙', cx, cy - R * 1.02 - (small ? 10 : 6), small ? 13 : fs, {c: MAGT, W: w}); pen.chip(g, '들어가는 자기장 ⊗', cx, cy + R * 1.02 + (small ? 10 : 6), small ? 13 : fs, {c: MAGT, W: w}); }
    veil(g, m, h);
  };
  /* 세로로 자른 고리 */
  const hoop = (g, w, h, m, G0) => {
    const {small, fs} = m, G = {...G0, R: small ? 48 : 104}, {cx, cy, R} = G, wd = small ? 7 : 14, rx = R * .3;
    const half = (f, a) => { g.save(); g.globalAlpha = a; g.lineCap = 'butt'; for (const [c, q] of [[CUD, 1], [CU, .68]]) { g.beginPath(); g.ellipse(cx, cy, rx, R, 0, -PI / 2, PI / 2, !f); g.strokeStyle = c; g.lineWidth = wd * q; g.stroke(); } g.restore(); };
    half(0, .9);
    /* 두 단면 둘레의 방향을 그린 다음, 자기력선을 한 줄씩 그려 나간다 */
    const T = m.t % 10.4, ink = still ? 1 : clamp((10.3 - T) / .7, 0, 1);
    if (still) field(g, m, G, 1, 4, 1); else { field(g, m, G, 1, 4, 0, .2); if (T > 2.8) field(g, m, G, 1, 4, 1, ink, ease((T - 2.8) / 3)); }
    roof(g, m);
    half(1, .28);
    /* 뒤쪽 절반: 아래로 들어간 전류가 위로 올라와 다시 나온다 */
    const u = still ? .3 : (m.t * .25) % 1; for (const q of [u, (u + .5) % 1]) head(g, cx - rx * sin(PI * q), cy + R * cos(PI * q), atan2(-R * sin(PI * q), -rx * cos(PI * q)), small ? 6 : 11, '#ffd34d');
    cut(g, cx, cy - R, small ? 9 : 17, 1); cut(g, cx, cy + R, small ? 9 : 17, -1);
    if (!still && T > .7) for (const q of [-1, 1]) {
      const v = ease((T - .7) / 1.5), n = 2 + round(28 * v), r = small ? 13.5 : 25, P = Array.from({length: n + 1}, (_, i) => { const a = q * (PI * .5 - .3 - 3.6 * v * i / n) + PI; return [cx + r * cos(a), cy - q * R + r * sin(a)]; }), [e, f] = [P[n], P[n - 1]];
      g.save(); g.globalAlpha = ink; pen.line(g, P, 'rgba(250,249,254,.9)', small ? 5.5 : 10); pen.line(g, P, MAGT, small ? 2.4 : 4.4); head(g, e[0], e[1], atan2(e[1] - f[1], e[0] - f[0]), small ? 6 : 10, MAGT); g.restore();
    }
    pen.chip(g, '전류가 나와요', cx + (small ? 16 : 30), cy - R - (small ? 2 : 4), small ? 13 : fs, {al: 'left', c: AMP, W: w}); pen.chip(g, '전류가 들어가요', cx + (small ? 16 : 30), cy + R + (small ? 2 : 4), small ? 13 : fs, {al: 'left', c: AMP, W: w});
    veil(g, m, h);
  };
  /* 고철을 옮기는 전자석 기중기 */
  const crane = (g, w, h, m) => {
    const {A, small, fs, ui, mem} = m, W = w - A.x0, H = h - A.y0, yb = h - (small ? 16 : 44), X = A.x0 + W * (small ? .6 : .6), u = small ? .5 : 1, y = A.y0 + H * (small ? .34 : .36), dw = 118 * u;
    pen.fade(g, 0, 0, w, yb, '#d8e6f6', '#f6f9fd'); pen.fade(g, 0, yb, w, h - yb, '#cbb994', '#b7a37d');
    /* 팔 */
    const bx = A.x0 + W * .1, by = yb - 70 * u; pen.box(g, bx - 48 * u, by, 118 * u, 46 * u, 8 * u, '#e6a52c'); pen.box(g, bx + 14 * u, by - 46 * u, 52 * u, 54 * u, 6 * u, '#e6a52c'); pen.box(g, bx + 24 * u, by - 38 * u, 34 * u, 28 * u, 4 * u, '#cfe6f5');
    pen.box(g, bx - 52 * u, by + 44 * u, 130 * u, 26 * u, 13 * u, '#4b5865'); for (let i = 0; i < 4; i++) pen.dot(g, bx + (-36 + i * 32) * u, by + 57 * u, 8 * u, '#98a4b0');
    const tipY = A.y0 + (small ? 4 : 2); pen.line(g, [[bx - 6 * u, by + 6 * u], [X, tipY]], '#c98a16', 15 * u); pen.line(g, [[bx - 6 * u, by + 6 * u], [X, tipY]], '#f0b93f', 9 * u);
    const sw = still ? 0 : sin(m.t * .9) * .02, cxm = X + sw * 300 * u; pen.line(g, [[X, tipY], [cxm, y]], '#3a4650', 4 * u);
    /* 트럭 짐칸 */
    const tx = X, ty = yb - 62 * u; pen.area(g, [[tx - 128 * u, ty], [tx + 128 * u, ty], [tx + 116 * u, yb - 14 * u], [tx - 116 * u, yb - 14 * u]], '#3f7d63'); for (const q of [-78, 78]) { pen.dot(g, tx + q * u, yb - 8 * u, 17 * u, '#2f3a44'); pen.dot(g, tx + q * u, yb - 8 * u, 7 * u, '#a9b4be'); }
    /* 고철 */
    const t = ui.crane === 2 ? (still ? 9 : mem.d || 0) : 0, B = [[-88, 0], [-56, 4], [-24, 0], [8, 5], [42, 0], [76, 3], [-70, 26], [-36, 28], [-2, 30], [32, 27], [62, 25], [-18, 52], [20, 54]], goal = yb - 62 * u;
    const scrap = (i, x, Y, a) => { g.save(); g.translate(x, Y); g.rotate(a); const c = ['#8795a3', '#a9763f', '#6d7a88', '#b0835a', '#94a1ae'][i % 5], s = u; if (i % 3 === 0) { pen.box(g, -18 * s, -7 * s, 36 * s, 14 * s, 3 * s, c); pen.box(g, -18 * s, -7 * s, 36 * s, 4 * s, 2 * s, 'rgba(255,255,255,.3)'); } else if (i % 3 === 1) { g.beginPath(); g.arc(0, 0, 11 * s, 0, 7); g.strokeStyle = c; g.lineWidth = 7 * s; g.stroke(); } else { pen.line(g, [[-15 * s, -8 * s], [0, 6 * s], [16 * s, -4 * s]], c, 9 * s); } g.restore(); };
    B.forEach(([a, b], i) => { const y0 = y + (30 + b) * u, end = goal - (52 - b) * u * .55 + 8 * u, dt = max(0, t - .25 - (i % 4) * .05), Y = min(end, y0 + 420 * u * dt * dt); scrap(i, (t ? X : cxm) + a * u, Y, i * 1.9 + (Y - y0) * .004); });
    pen.area(g, [[tx - 128 * u, ty + 4 * u], [tx + 128 * u, ty + 4 * u], [tx + 116 * u, yb - 14 * u], [tx - 116 * u, yb - 14 * u]], '#4a9174'); pen.box(g, tx - 132 * u, ty - 2 * u, 264 * u, 9 * u, 3 * u, '#35694f');
    /* 전자석 판 */
    pen.box(g, cxm - dw, y - 14 * u, dw * 2, 32 * u, 9 * u, '#56636f'); pen.box(g, cxm - dw, y - 14 * u, dw * 2, 10 * u, 6 * u, '#8391a0'); pen.box(g, cxm - 34 * u, y - 32 * u, 68 * u, 20 * u, 6 * u, '#3a4650');
    const on = !(ui.crane === 2 && t > .1); pen.chip(g, on ? '전류 켬' : '전류 끔', cxm + dw + (small ? 6 : 14), y + 2, small ? 13 : fs, {al: 'left', c: on ? MAGT : C.soft, W: w});
    veil(g, m, h, '247,250,254');
  };
  Flow.add('E13-01', {parts: [wirePart, coilPart]});
})();
