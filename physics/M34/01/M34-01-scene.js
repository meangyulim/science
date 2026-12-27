/* M34-01 소음 제거: ① 거꾸로 된 소리를 더하는 이어폰 ② 조금 늦으면 ③ 갈라졌다 만나는 관과 공연장.
   어긋난 정도는 반파장 한 칸으로 잰다(III1-11 과 같은 자). 1칸이면 지워지고 0칸 · 2칸이면 커진다. 계산은 M34-01-model.js.
   「소리 듣기」를 누르면 남는 소리가 난다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M34_01;
  const {min, max, abs, floor, round, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const NOI = C.plum, ANTI = C.blue, SUM = C.orange, SUMT = C.orangeT, GAP = C.green, SKIN = '#f0c8a4', HAIR = '#4b3526';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, a, b, q, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, x0, h) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 80, 0, x0 + 6, 0);
    s.addColorStop(0, 'rgba(249,251,254,1)'); s.addColorStop(1, 'rgba(249,251,254,0)');
    g.fillStyle = '#f9fbfe'; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 86, h);
  };
  const curve = (g, f, a, b, c, wd, dash) => pen.line(g, Array.from({length: 181}, (_, i) => { const x = mix(a, b, i / 180); return [x, f(x)]; }), c, wd, dash);

  /* ── 소리: 단추를 눌러야만 난다 ── */
  let AC = null, osc = null, gain = null, on = false;
  const hush = () => { if (AC) gain.gain.setTargetAtTime(0, AC.currentTime, .03); on = false; };
  const sing = (f, v) => { if (!on || !AC) return; osc.frequency.setTargetAtTime(f, AC.currentTime, .02); gain.gain.setTargetAtTime(clamp(v, 0, 1) * .16, AC.currentTime, .03); };
  const toggle = () => {
    if (on) return hush();
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!AC) { AC = new A(); osc = AC.createOscillator(); osc.type = 'triangle'; gain = AC.createGain(); gain.gain.value = 0; osc.connect(gain); gain.connect(AC.destination); osc.start(); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); }
    AC.resume(); on = true;
  };
  const ear = m => ({x: m.w - (m.small ? 56 : 84), y: m.h - (m.small ? 17 : 26), w: m.small ? 50 : 66, h: m.small ? 16 : 20, id: 'snd'});
  const earDraw = (g, m) => { const k = ear(m); pen.chip(g, on ? '♪ 소리 끄기' : '♪ 소리 듣기', k.x, k.y, m.small ? 13 : 16, {c: '#fff', bg: on ? '#1f7a86' : m.hot === 'snd' ? '#3a4855' : C.ink}); };
  const word = v => (v < 4 ? '거의 0' : v < 97 ? '작아져요' : v <= 103 ? '그대로' : '커져요');

  /* ── 비행기 안 ── */
  const face = (g, x, y, k, yb) => {
    /* 의자와 어깨, 머리. (x, y) 는 얼굴 가운데 */
    pen.box(g, x - 62 * k, y - 78 * k, 124 * k, yb - y + 120 * k, 26 * k, '#6f86b4'); pen.box(g, x - 48 * k, y - 66 * k, 96 * k, 60 * k, 18 * k, '#87a0cc');
    g.beginPath(); g.moveTo(x - 80 * k, yb + 6); g.quadraticCurveTo(x - 80 * k, y + 62 * k, x - 20 * k, y + 56 * k); g.lineTo(x + 20 * k, y + 56 * k); g.quadraticCurveTo(x + 80 * k, y + 62 * k, x + 80 * k, yb + 6); g.closePath(); g.fillStyle = '#e7a14f'; g.fill();
    pen.box(g, x - 13 * k, y + 30 * k, 26 * k, 34 * k, 8 * k, '#e2b38c');
    for (const q of [-1, 1]) oval(g, x + q * 41 * k, y + 4 * k, 8 * k, 12 * k, '#e6b78f');
    oval(g, x, y, 40 * k, 47 * k, SKIN); g.beginPath(); g.ellipse(x, y - 8 * k, 43 * k, 44 * k, 0, PI * 1.02, PI * 1.98); g.quadraticCurveTo(x, y - 34 * k, x - 43 * k, y - 11 * k); g.closePath(); g.fillStyle = HAIR; g.fill();
    for (const q of [-1, 1]) { g.beginPath(); g.arc(x + q * 15 * k, y + 2 * k, 6 * k, .15 * PI, .85 * PI); g.strokeStyle = '#4b3526'; g.lineWidth = 2.6 * k; g.lineCap = 'round'; g.stroke(); }
    g.beginPath(); g.arc(x, y + 16 * k, 10 * k, .2 * PI, .8 * PI); g.strokeStyle = '#b5684f'; g.lineWidth = 2.8 * k; g.stroke();
    for (const q of [-1, 1]) { pen.box(g, x + q * 43 * k - 6 * k, y - 4 * k, 12 * k, 14 * k, 6 * k, '#fff'); pen.box(g, x + q * 46 * k - 3 * k, y + 2 * k, 6 * k, 26 * k, 3 * k, '#fff'); g.strokeStyle = '#a9b5c6'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(x + q * 46 * k - 3 * k, y + 2 * k, 6 * k, 26 * k, 3 * k); g.stroke(); }
  };
  const cabin = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, k = small ? .56 : 1.12, cx = x0 + W * .5, cy = A.y0 + (h - A.y0) * (small ? .44 : .42), t = still ? 0 : m.t, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#e9eef6', '#f7f4ef'); pen.box(g, 0, h * .84, w, h * .16, 0, '#d9d2c6');
    for (const u of [.1, .3, .72, .92]) { const x = x0 + W * u, a = 25 * k, b = 36 * k, y = cy - 34 * k; oval(g, x, y, a + 8 * k, b + 8 * k, '#d3dbe8'); g.save(); g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.clip(); pen.fade(g, x - a, y - b, a * 2, b * 2, '#8fc1ee', '#d9ecfa'); if (u < .4) { pen.area(g, [[x - a, y + 12 * k], [x + a, y + 2 * k], [x + a, y + 9 * k], [x - a, y + 24 * k]], '#b4bfcd'); if (u < .2) pen.box(g, x - 16 * k, y + 16 * k, 30 * k, 15 * k, 7 * k, '#7d8b9c'); } g.restore(); }
    if (o.baby) { const x = x0 + W * .82, y = cy + 72 * k, s = 30 * k; pen.box(g, x - 50 * k, y - 46 * k, 100 * k, h, 20 * k, '#87a0cc'); oval(g, x, y + 66 * k, 37 * k, 44 * k, '#f2d06b'); oval(g, x, y, s, s, SKIN); g.beginPath(); g.arc(x, y - s * .75, s * .3, PI, 0); g.fillStyle = HAIR; g.fill(); oval(g, x, y + s * .42, s * .3, s * .28, '#a8402f'); for (const q of [-1, 1]) { pen.line(g, [[x + q * s * .55, y - s * .18], [x + q * s * .22, y - s * .05]], HAIR, 2.4 * k); pen.line(g, [[x + q * s * .55, y + s * .08], [x + q * s * .22, y - s * .05]], HAIR, 2.4 * k); } }
    face(g, cx, cy, k, h); for (const q of [-1, 1]) pen.box(g, cx + q * 92 * k - 12 * k, cy + 132 * k, 24 * k, h, 8 * k, '#5d739f');
    /* 귀로 오는 소리 */
    const en = (a, b, l, am, v, c) => curve(g, x => cy + 6 * k + am * sin(TAU * ((x - a) / l * (b > a ? 1 : -1) - t * v)) * clamp(abs(x - b) / (60 * k), 0, 1) ** .7, a, b, c, small ? 2.8 : 4.6);
    const L = cx - 58 * k, R = cx + 58 * k;
    en(x0 + (small ? 6 : 12), L, small ? 66 : 128, small ? 11 : 21, .55, NOI);
    if (o.baby) en(x0 + W * .82 - 36 * k, R, small ? 15 : 27, small ? 8 : 15, 1.5, '#c0503a'); else en(w - (small ? 6 : 16), R, small ? 66 : 128, small ? 11 : 21, .55, NOI);
    pen.chip(g, small ? '엔진의 웅 소리' : '엔진의 웅 하는 소리', x0 + W * (small ? .19 : .16), cy + (small ? 36 : 62), px, {c: NOI, W: w});
    if (o.baby) pen.chip(g, small ? '아기 울음' : '아기 울음소리', x0 + W * .82, cy + (small ? 13 : 12), px, {c: '#a83d29', W: w});
  };

  /* ── 귀에 꽂은 이어폰을 잘라 본 모습 ── */
  const bud = (g, w, h, m, o = {}) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, H = h - A.y0, cy = A.y0 + H * .52, r = small ? 25 : 50, k = small ? .5 : 1, ex = x0 + W * .37, dx = x0 + W * .9, t = still ? .2 : m.t, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#eaf1f8', '#f8f9fb');
    /* 귀의 살과 귓구멍 */
    g.beginPath(); g.moveTo(w + 4, -12); g.lineTo(ex + 76 * k, -12); g.quadraticCurveTo(ex - 50 * k, A.y0 + H * .1, ex + 6 * k, cy - r - 6 * k); g.lineTo(ex + 6 * k, cy + r + 6 * k); g.quadraticCurveTo(ex - 36 * k, h * .9, ex + 50 * k, h + 6); g.lineTo(w + 4, h + 6); g.closePath(); g.fillStyle = '#f3cdb0'; g.fill(); g.strokeStyle = '#d9a57d'; g.lineWidth = small ? 1.6 : 2.6; g.stroke();
    pen.box(g, ex - 2, cy - r, dx - ex + 2, r * 2, 0, '#fff6ee'); for (const q of [-1, 1]) pen.line(g, [[ex, cy + q * r], [dx, cy + q * r]], '#d9a57d', small ? 1.6 : 2.6);
    /* 고막 */
    const shake = o.sum ? 0 : sin(t * 5) * (small ? 3 : 6); g.beginPath(); g.moveTo(dx - 6 * k, cy - r); g.quadraticCurveTo(dx + 14 * k + shake, cy, dx - 6 * k, cy + r); g.strokeStyle = '#c7694f'; g.lineWidth = small ? 4 : 7; g.stroke();
    pen.text(g, '고막', min(dx + (small ? 0 : 6), w - (small ? 18 : 26)), cy + r + (small ? 14 : 24), px, {c: '#8a4632', w: 600});
    /* 이어폰 */
    const bx = ex - 128 * k, tip = ex + 66 * k;
    for (const [a, q] of [[ex + 6 * k, 1], [ex + 26 * k, .96], [ex + 46 * k, .9]]) pen.box(g, a, cy - r * q, 15 * k, r * 2 * q, 7 * k, o.block ? '#6d7f93' : '#a9b7c6');
    pen.box(g, ex - 16 * k, cy - 20 * k, 82 * k, 40 * k, 6 * k, '#dfe6ee');
    pen.box(g, bx, cy - 66 * k, 134 * k, 132 * k, 34 * k, '#ffffff'); g.strokeStyle = '#aab7c5'; g.lineWidth = small ? 1.6 : 2.6; g.beginPath(); g.roundRect(bx, cy - 66 * k, 134 * k, 132 * k, 34 * k); g.stroke();
    pen.box(g, bx - 6 * k, cy - 15 * k, 16 * k, 30 * k, 5 * k, '#39434d'); for (const q of [-1, 0, 1]) pen.dot(g, bx + 2 * k, cy + q * 8 * k, 2.4 * k, '#cfd8df');
    pen.box(g, bx + 32 * k, cy - 22 * k, 46 * k, 44 * k, 5 * k, '#2f7d5b'); for (const q of [-1, 0, 1]) for (const z of [-1, 1]) pen.line(g, [[bx + 55 * k + z * 23 * k, cy + q * 13 * k], [bx + 55 * k + z * 31 * k, cy + q * 13 * k]], '#c2a24a', 2.4 * k);
    pen.area(g, [[bx + 98 * k, cy - 10 * k], [bx + 98 * k, cy + 10 * k], [bx + 122 * k, cy + 26 * k], [bx + 122 * k, cy - 26 * k]], ANTI);
    for (const [a, b] of [[14, 28], [84, 96]]) pen.arrow(g, bx + a * k, cy, bx + b * k, cy, '#5b6875', small ? 2 : 3.4);
    const lb = (s, x, y, c) => pen.chip(g, s, x, y, px, {c, W: w});
    lb('마이크', bx - 2 * k, cy - (small ? 48 : 92), '#39434d'); lb(o.clock ? `뒤집는 데 ${trim(m.s.d, 2)} ms` : '뒤집기', bx + 55 * k, cy + (small ? 48 : 92), '#2f7d5b'); if (!small || !o.clock) lb('스피커', bx + (small ? 150 : 128) * k, cy - (small ? 48 : 92), ANTI);
    /* 소리: 밖에서 온 소음, 귓속의 소음과 거꾸로 된 소리, 그 합 */
    const l = small ? 62 : 124, am = r * .62, low = x => sin(TAU * (x / l - t * .7)), a0 = x0 + (small ? 4 : 14), a1 = bx - 10 * k, c0 = tip + (small ? 4 : 8), c1 = dx - (small ? 4 : 10), half = mix(c0, c1, o.sum ? .58 : 1);
    if (o.block) {
      const hi = x => sin(TAU * (x / (l * .17) - t * 1.6)), y1 = cy - r * 1.1, y2 = cy + r * 1.1;
      curve(g, x => y1 + am * .6 * hi(x), a0, a1, '#c0503a', small ? 2.4 : 4); curve(g, x => y2 + am * .7 * low(x), a0, a1, NOI, small ? 2.6 : 4.4);
      curve(g, x => cy + am * .8 * low(x) * (1 - .8 * clamp((x - c0) / (c1 - c0) * 1.6, 0, 1)), c0, c1, NOI, small ? 2.6 : 4.4);
      lb(small ? '높은 소리는 막아요' : '높은 소리는 마개가 막아요', x0 + W * (small ? .7 : .68), A.y0 + H * (small ? .1 : .12), '#a83d29'); lb('낮은 소리는 지워요', x0 + W * (small ? .7 : .68), A.y0 + H * .92, NOI);
      return;
    }
    curve(g, x => cy + am * low(x), a0, a1, NOI, small ? 2.8 : 5);
    curve(g, x => cy + am * low(x), c0, half, NOI, small ? 2.4 : 4.2);
    if (o.anti !== 0) curve(g, x => cy - am * low(x + (o.clock ? l * .07 : 0)), c0, half, ANTI, small ? 2.4 : 4.2);
    if (o.sum) pen.line(g, [[half, cy], [c1, cy]], SUM, small ? 3 : 5.4);
    lb('소음', a0 + (a1 - a0) / 2, cy + (small ? 30 : 58), NOI);
    lb(small ? '소음 + 거꾸로' : '소음 + 거꾸로 된 소리', mix(c0, c1, .5), cy - r - (small ? 15 : 26), SUMT);
  };

  /* ── 두 소리와 더한 소리: 세 줄. k 칸 어긋나고 크기는 a ── */
  const rows = (g, w, h, m, o = {}) => {
    const {A, small, s} = m, k = s.k, a = s.a / 100, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 5 : 16), gap = small ? 5 : 12, hh = (H - gap * 2) / 3, px = small ? 13 : 16, S = M.left(k, a);
    pen.fade(g, 0, 0, w, h, '#ebe7f7', '#fbf8f4');
    const ax = x0 + (small ? 10 : 26), bx = x1 - (small ? 48 : 104), l = small ? 108 : 212, t = still ? .12 : m.t * .32, amp = hh * (small ? .135 : .15), z = ['소음', '더한 소리', '귀에 남는 소리'];
    const y1 = x => sin(TAU * ((x - ax) / l - t)), y2 = x => a * sin(TAU * ((x - ax) / l - t) + PI * k), c0 = [NOI, ANTI, SUM];
    [y1, y2, x => y1(x) + y2(x)].forEach((f, i) => {
      if (o.one && i) return;
      const y = top + i * (hh + gap), cy = y + hh * .6;
      card(g, x0, y, x1 - x0, hh, small ? 8 : 12);
      if (i < 2) for (let n = -1; n < 24; n++) { const u = ax + ((t % 1) + n / 2) * l; if (n % 2) continue; const p = clamp(u, ax, bx), q = clamp(u + l / 2, ax, bx); if (q > p) { g.fillStyle = 'rgba(47,143,91,.07)'; g.fillRect(p, cy - hh * .3, q - p, hh * .6); } }
      pen.line(g, [[ax, cy], [bx, cy]], '#dbe1e8', small ? 1.2 : 1.8);
      if (o.q && i === 2) pen.text(g, '?', (ax + bx) / 2, cy, small ? 26 : 46, {c: SUMT, w: 600});
      else curve(g, x => cy - amp * f(x), ax, bx, c0[i], small ? 2.8 : 4.8);
      pen.text(g, i === 1 && !small ? (a === 1 && abs(k - 1) < .05 ? '더한 소리: 딱 거꾸로' : z[i]) : z[i], ax, y + (small ? 11 : 20), px, {al: 'left', halo: 4, w: 600, c: [NOI, ANTI, SUMT][i]});
      /* 오른쪽: 귀에서 떨리는 폭 */
      const ex = x1 - (small ? 24 : 52), v = o.q && i === 2 ? 0 : [1, a, S][i];
      pen.line(g, [[ex, cy - amp * v], [ex, cy + amp * v]], c0[i], small ? 9 : 18); if (!(o.q && i === 2)) pen.dot(g, ex, cy - amp * f(bx), small ? 3 : 6, '#fff');
      if (!(o.q && i === 2)) pen.text(g, `${num(v * 100)}%`, ex, y + (small ? 11 : 20), small ? 13 : 16, {halo: 4, w: 600, c: [NOI, ANTI, SUMT][i]});
    });
    /* 마루가 어긋난 칸 */
    if (o.gap && !o.one) {
      const n = round(.62 * (bx - ax) / l - t % 1), cr = ax + (t % 1 + .25 + max(1, n)) * l, u = cr - k * l / 2, yy = top + hh + gap / 2, y = top + hh * .6 - amp, yb = top + hh + gap + hh * .6 - amp * a;
      if (cr < bx && u > ax) { pen.line(g, [[cr, y], [cr, yb]], GAP, small ? 1.4 : 2, [5, 4]); pen.dot(g, cr, y, small ? 3.4 : 6, GAP); if (a > .02) { pen.dot(g, u, yb, small ? 3.4 : 6, GAP); } if (k > .05) { pen.line(g, [[u, yy], [cr, yy]], '#fff', small ? 7 : 12); pen.span(g, u, yy, cr, yy, GAP, small ? 2.4 : 4, small ? 4 : 7); pen.line(g, [[u, yy], [u, yb]], GAP, small ? 1.4 : 2, [5, 4]); } pen.chip(g, `${trim(k, 1)}칸`, k > .05 ? (u + cr) / 2 : cr, yy, small ? 13 : 17, {c: GAP, W: w}); }
    }
  };
  const loud = s => M.left(s.k, s.a / 100) * 100;
  const phone = {
    k: '이어폰', nick: '거꾸로 된 소리',
    s: {k: 1, a: 100}, b: {k: 1, a: 100}, act: 'k', cols: '1.1fr 1.5fr',
    n: {
      k: {i: 1, at: [0, 0], n: '어긋난 정도', u: '칸', d: 1, min: 0, max: 2, step: .1, x0: 0, c: GAP, fmt: x => trim(x, 1), tag: () => ''},
      a: {i: 1, at: [0, 1], n: '더한 소리의 크기', u: '%', min: 0, max: 150, step: 10, x0: 0, c: ANTI, tag: () => ''},
      S: {at: [1, .5], n: '귀에 남는 소리의 크기', u: '%', c: SUM, t: SUMT, f: loud, lo: () => 0, hi: () => 262, tag: s => word(loud(s)), e: s => `소음 100% + ${trim(s.k, 1)}칸 어긋난 ${tint(ANTI, num(s.a) + '%')}`, under(g, x, y, w) { pen.line(g, [[7, y(100)], [w - 8, y(100)]], '#b9c3cc', 1.4, [4, 4]); }},
    },
    l: [['k', 'S', '1칸이면 마루와 골이 만나요'], ['a', 'S']],
    enter() { hush(); }, tick(m) { if (m.ui.snd) sing(330, loud(m.s) / 200); },
    knobs: m => (m.ui.snd ? [ear(m)] : []), drop(m, id) { if (id === 'snd') toggle(); },
    steps: [
      {
        k: '예상', h: '소리를 하나 더하면<br>조용해질 수 있을까요?', p: '비행기 안은 엔진 소리로 웅웅거려요. 이어폰이 귀에 소리를 하나 더 들려줘요.',
        show: [], fix: 1, ui: {cabin: 1}, ask: ['소리가 둘이니 더 시끄럽다', '잘 맞추면 조용해진다', '소리가 섞여 그대로다'],
        a: {h: '딱 거꾸로 된 소리를 더하면<br>거의 사라져요', show: ['S'], ui: {rows: 1}, p: ['똑같은 소리를 그대로 더하면 더 커져요. 그런데 거꾸로 뒤집어 더하면 서로 지워요.', '맞아요. 소음을 거꾸로 뒤집은 소리를 더하면 서로 지워요.', '섞이면서 달라져요. 거꾸로 뒤집어 더하면 서로 지워요.']},
        go: '어떻게 만들까요?',
      },
      {
        k: '뒤집기', h: '이어폰은 소음을 듣고<br>거꾸로 뒤집어 내보내요', p: '바깥의 마이크가 소음을 듣고, 작은 회로가 모양을 뒤집고, 스피커가 귓속으로 내보내요. 소음이 고막을 밀 때 이어폰은 당겨요.',
        show: [], lit: ['k', 'a'], fix: 1, ui: {bud: 1, sum: 1},
      },
      {
        k: '더하기', h: '1칸 어긋나면<br>마루와 골이 만나요', p: '초록 띠 하나가 반파장, 곧 한 칸이에요. 한 칸 어긋나면 한쪽의 마루가 다른 쪽의 골과 만나 더한 높이가 늘 0이에요.',
        show: ['S'], lit: ['k', 'S'], fix: 1, ui: {rows: 1, gap: 1},
      },
      {
        k: '겹치기', h: '똑같이 겹치면<br>2배로 커져요', p: '어긋나지 않으면 마루와 마루가 만나요. 공연장에서 스피커 여러 대를 똑같이 떨게 해 소리를 키우는 것도 같은 원리예요.',
        s: {k: 0, a: 100}, b: {k: 0, a: 100}, show: ['S'], lit: ['k', 'S'], fix: 1, ui: {rows: 1, gap: 1},
      },
      {
        k: '크기', h: '크기까지 같아야<br>모두 지워져요', p: '더한 소리가 60%뿐이면 40%가 남아요. 너무 크면 이번에는 더한 소리가 남아요.',
        s: {k: 1, a: 60}, b: {k: 1, a: 60}, act: 'a', show: ['S'], lit: ['a', 'S'], fix: 1, ui: {rows: 1, gap: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(s.k, 1)}칸 어긋나게 더하면<br>${num(loud(s))}%가 남아요`, p: '어긋난 정도와 크기를 바꿔 보세요. 소음만 있을 때가 100%예요. 소리로도 들어 볼 수 있어요.',
        s: {k: .8, a: 100}, b: {k: 1, a: 100}, ui: {rows: 1, gap: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '반의반 파장, 곧 0.5칸만<br>어긋나게 더하면 어떨까요?', p: '크기가 같은 두 소리예요. 0칸이면 2배로 커지고 1칸이면 사라져요.',
            s: {k: .5, a: 100}, b: {k: .5, a: 100}, show: [], keep: 1, fix: 1, ui: {rows: 1, gap: 1, q: 1}, after: {q: 0}, ask: ['소음보다 작아진다', '소음 그대로 들린다', '소음보다 커진다'], ok: 2,
            yes: '맞았어요. 141%로 커져요', yp: '0.67칸을 넘게 어긋나야 소음보다 작아져요. 거의 거꾸로가 아니면 오히려 시끄러워져요.',
            why: ['줄 하나를 골라 두 높이를 더해 보세요. 마루끼리 많이 겹쳐요.', '0칸과 1칸의 한가운데라고 해서 꼭 100%가 되지는 않아요.', ''],
          },
          {
            h: '소음이 딱 절반만<br>남게 해 보세요', p: '한 칸 어긋난 소리예요. 더한 소리의 크기를 정하세요.',
            s: {k: 1, a: 100}, b: {k: 1, a: 100}, act: 'a', show: [], fix: ['k'], ui: {rows: 1, q: 1}, after: {q: 0}, btn: '더해 보기',
            ok: m => abs(loud(m.s) - 50) < 1, yes: '맞았어요. 50%가 남아요', yp: ({s}) => (s.a > 100 ? '더한 소리가 150%라서 100%를 지우고 50%가 남았어요. 더한 소리를 50%로 줄여도 절반이 남아요.' : '100%에서 50%를 지워 50%가 남았어요. 더한 소리를 150%로 키워도 절반이 남아요.'),
            no: ({s}) => `${num(loud(s))}%가 남았어요. 소음과 더한 소리의 크기 차이를 생각해 보세요.`,
          },
          {
            h: '이어폰을 끼지 않은<br>옆 사람에게는 어떨까요?', p: '내 이어폰이 엔진 소리를 지우고 있어요. 옆자리에도 조용해질까요?',
            s: {k: 1, a: 100}, b: {k: 1, a: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {cabin: 1}, after: {cabin: 0, bud: 1, sum: 1}, ask: ['옆자리도 조용해진다', '옆자리는 그대로 시끄럽다', '옆자리는 더 조용해진다'], ok: 1,
            yes: '맞았어요. 그대로 시끄러워요', yp: '거꾸로 된 소리는 내 귓속에서만 소음과 딱 맞게 겹쳐요. 넓은 곳에서는 자리마다 어긋난 정도가 달라 모두 지우기 어려워요.',
            why: ['거꾸로 된 소리는 작은 스피커에서 귓속으로만 나가요.', '', '옆 사람의 귀에는 거꾸로 된 소리가 거의 닿지 않아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui, A} = m; if (ui.cabin) cabin(g, w, h, m, {}); else if (ui.bud) bud(g, w, h, m, ui); else rows(g, w, h, m, ui); veil(g, A.x0, h); if (ui.snd) earDraw(g, m); },
  };

  /* ── 2. 늦은 소리: 낮은 소리와 높은 소리에 같은 늦음 ── */
  const rest = s => M.rest(s.f, s.d / 1000) * 100, cell = s => 1 + M.late(s.f, s.d / 1000);
  const duo = (g, w, h, m, o) => {
    const {A, small, s} = m, L = o.list || [s.f], n = L.length, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 18), gap = small ? 6 : 16, cw = (x1 - x0 - gap * (n - 1)) / n, px = small ? 13 : 16, T = 5, d = s.d;
    pen.fade(g, 0, 0, w, h, '#ebe7f7', '#fbf8f4');
    L.forEach((f, i) => {
      const x = x0 + i * (cw + gap), ax = x + (small ? 8 : 20), bx = x + cw - (small ? 8 : 20), K = (bx - ax) / T, c1 = top + H * (o.sum ? .36 : .52), c2 = top + H * .78, am = H * (o.sum ? .13 : .2), t = still ? .4 : m.t * .22, lo = f < 500;
      card(g, x, top, cw, H); pen.text(g, n > 1 ? `${lo ? '낮은' : '높은'} 소리 ${num(f)} Hz` : `소음 ${num(f)} Hz`, ax, top + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600, c: NOI});
      const u = q => (q - ax) / K, y1 = q => sin(TAU * (f * (u(q) - t) / 1000)), y2 = q => -sin(TAU * (f * (u(q) - t + d) / 1000));
      pen.line(g, [[ax, c1], [bx, c1]], '#dbe1e8', 1.4); curve(g, q => c1 - am * -y1(q), ax, bx, 'rgba(35,96,196,.35)', small ? 1.6 : 2.4, [5, 5]);
      curve(g, q => c1 - am * y1(q), ax, bx, NOI, small ? 2.4 : 4.2); curve(g, q => c1 - am * y2(q), ax, bx, ANTI, small ? 2.4 : 4.2);
      /* 늦은 만큼: 거꾸로 된 소리의 마루가 제때(점선)보다 뒤에 있다 */
      const P = 1000 / f, k0 = Math.ceil((bx - ax) / K * .45 / P - t / P - .75), cr = ax + (t + (.75 + k0) * P) * K, yy = c1 - am - (small ? 8 : 15);
      if (cr < bx - 4 && cr - d * K > ax) { pen.line(g, [[cr, yy], [cr, c1 - am]], GAP, small ? 1.6 : 2.4); pen.line(g, [[cr - d * K, yy], [cr - d * K, c1 - am]], GAP, small ? 1.6 : 2.4); pen.line(g, [[cr - d * K, yy], [cr, yy]], GAP, small ? 3.4 : 6); { const far = cr > bx - (small ? 50 : 66); pen.text(g, `${trim(d, 2)} ms`, far ? cr - d * K - (small ? 5 : 9) : cr + (small ? 5 : 9), yy - (small ? 1 : 3), small ? 13 : 15, {al: far ? 'right' : 'left', c: GAP, w: 600}); } }
      if (!o.sum) { pen.chip(g, `딱 거꾸로에서 ${trim(M.late(f, d / 1000), 2)}칸 더`, (ax + bx) / 2, top + H * (small ? .9 : .9), small ? 13 : 16, {c: GAP}); return; }
      pen.line(g, [[ax, c2], [bx, c2]], '#dbe1e8', 1.4);
      if (o.q) { pen.text(g, '?', (ax + bx) / 2, c2, small ? 26 : 46, {c: SUMT, w: 600}); return; }
      curve(g, q => c2 - am * (y1(q) + y2(q)), ax, bx, SUM, small ? 3 : 5); pen.chip(g, `${num(M.rest(f, d / 1000) * 100)}% 남아요`, bx, top + H * (small ? .56 : .56), small ? 13 : 17, {al: 'right', c: SUMT});
    });
  };
  const late = {
    k: '늦으면', nick: '늦게 온 소리',
    s: {f: 200, d: .15}, b: {f: 200, d: .15}, act: 'f', cols: '1.15fr 1.05fr 1.15fr',
    n: {
      f: {i: 1, at: [0, 0], n: '소음의 진동수', u: 'Hz', min: 100, max: 3000, step: 100, x0: 0, c: NOI, tag: () => ''},
      d: {i: 1, at: [0, 1], n: '거꾸로 된 소리가 늦는 시간', u: 'ms', d: 2, min: .05, max: .3, step: .05, x0: 0, c: ANTI, tag: () => ''},
      k: {at: [1, .5], n: '모두 어긋난 정도', u: '칸', d: 2, fmt: x => trim(x, 2), c: GAP, f: cell, lo: () => 0, tag: () => '', e: s => `딱 거꾸로 1칸 + 늦은 ${trim(M.late(s.f, s.d / 1000), 2)}칸`},
      S: {at: [2, .5], n: '귀에 남는 소리의 크기', u: '%', c: SUM, t: SUMT, f: rest, lo: () => 0, hi: () => 212, tag: s => word(rest(s)), e: () => '소음만 있을 때가 100%', under(g, x, y, w) { pen.line(g, [[7, y(100)], [w - 8, y(100)]], '#b9c3cc', 1.4, [4, 4]); }},
    },
    l: [['f', 'k', '빨리 떨수록 많이 어긋나요'], ['d', 'k'], ['k', 'S', '1칸에서 멀수록 남아요']],
    enter() { hush(); }, tick(m) { if (m.ui.snd) sing(m.s.f, rest(m.s) / 200); },
    knobs: m => (m.ui.snd ? [ear(m)] : []), drop(m, id) { if (id === 'snd') toggle(); },
    steps: [
      {
        k: '예상', h: '이어폰은 어느 소리를<br>더 잘 지울까요?', p: '한쪽에서는 엔진이 낮게 웅웅거리고, 다른 쪽에서는 아기가 높은 소리로 울어요.',
        show: [], fix: 1, ui: {cabin: 1, baby: 1}, ask: ['낮은 엔진 소리', '높은 아기 울음소리', '둘 다 똑같이'],
        a: {h: '낮은 소리는 잘 지우고<br>높은 소리는 거의 못 지워요', show: [], ui: {duo: 1, list: [200, 1000], sum: 1}, p: ['맞아요. 거꾸로 된 소리가 조금 늦게 나오는데, 높은 소리일수록 그 늦음이 커다란 어긋남이 돼요.', '반대예요. 거꾸로 된 소리가 조금 늦게 나오는데, 높은 소리일수록 그 늦음이 커다란 어긋남이 돼요.', '늦는 시간은 같지만 남는 소리는 달라요. 높은 소리일수록 많이 어긋나요.']},
      },
      {
        k: '늦음', h: '듣고 뒤집어 내보내는 데<br>아주 짧은 시간이 걸려요', p: '이 이어폰은 0.15 ms, 곧 1만분의 1.5초가 걸린다고 해 볼게요. 그만큼 거꾸로 된 소리가 늦게 나와요.',
        show: [], lit: ['d'], fix: 1, ui: {bud: 1, clock: 1},
      },
      {
        k: '어긋남', h: '똑같이 늦어도<br>높은 소리가 더 많이 어긋나요', p: '200 Hz는 한 칸이 2.5 ms라서 0.06칸만 어긋나요. 1,000 Hz는 한 칸이 0.5 ms라서 0.3칸이나 어긋나요.',
        s: {f: 1000, d: .15}, b: {f: 1000, d: .15}, show: ['k'], lit: ['f', 'd', 'k'], fix: 1, ui: {duo: 1, list: [200, 1000]},
      },
      {
        k: '남는 소리', h: '200 Hz는 19%만 남고<br>1,000 Hz는 91%가 남아요', p: '낮고 고른 엔진 소리나 에어컨 소리는 잘 지워지고, 말소리나 아기 울음은 잘 들리는 까닭이에요.',
        s: {f: 1000, d: .15}, b: {f: 1000, d: .15}, show: ['k', 'S'], lit: ['k', 'S'], fix: 1, ui: {duo: 1, list: [200, 1000], sum: 1},
      },
      {
        k: '마개', h: '더 높은 소리는<br>귀마개처럼 막아요', p: '2,000 Hz를 이렇게 지우려 하면 오히려 162%로 커져요. 그래서 높은 소리는 말랑한 마개로 막고, 막기 어려운 낮은 소리만 거꾸로 된 소리로 지워요.',
        s: {f: 2000, d: .15}, b: {f: 2000, d: .15}, show: ['k', 'S'], lit: ['f', 'S'], fix: 1, ui: {bud: 1, block: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.f)} Hz 소음은<br>${num(rest(s))}%${rest(s) > 103 ? '로 커져요' : '가 남아요'}`, p: '진동수를 높이거나 더 늦게 내보내 보세요. 점선은 딱 제때 나온 소리예요. 늦는 시간은 모형으로 정한 값이에요.',
        s: {f: 600, d: .15}, b: {f: 200, d: .15}, ui: {duo: 1, sum: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1,000 Hz 소음을<br>3분의 1 아래로 줄여 보세요', p: '더 빠른 회로를 쓰면 늦는 시간을 줄일 수 있어요. 지금은 91%가 남아요.',
            s: {f: 1000, d: .15}, b: {f: 1000, d: .15}, act: 'd', show: ['k'], fix: ['f'], ui: {duo: 1, sum: 1, q: 1}, after: {q: 0}, btn: '들어 보기',
            ok: m => rest(m.s) < 33.4, yes: '맞았어요. 31%만 남아요', yp: '0.05 ms만 늦으면 0.1칸 어긋나요. 높은 소리를 지우려면 그만큼 빨라야 해요.',
            no: ({s}) => `${num(rest(s))}%가 남아요. 1칸에 더 가까워지게 해 보세요.`,
          },
          {
            h: '갑자기 나는 쾅 소리는<br>왜 잘 못 지울까요?', p: '엔진 소리는 똑같은 모양이 계속 되풀이돼요. 문이 쾅 닫히는 소리는 한 번뿐이에요.',
            s: {f: 200, d: .15}, b: {f: 200, d: .15}, show: [], lit: [], keep: 1, fix: 1, ui: {bang: 1}, after: {}, ask: ['소리가 너무 빨리 와서', '다음 모양을 미리 알 수 없어서', '낮은 소리라서'], ok: 1,
            yes: '맞았어요. 미리 알 수 없어요', yp: '되풀이되는 소리는 다음 모양을 미리 짐작해 때맞춰 거꾸로 만들 수 있어요. 갑자기 난 소리는 듣고 나서 뒤집으면 이미 늦어요.',
            why: ['소리의 속력은 쾅 소리나 엔진 소리나 똑같아요.', '', '낮은 소리는 오히려 잘 지워져요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.cabin) cabin(g, w, h, m, ui); else if (ui.bud) bud(g, w, h, m, ui); else if (ui.bang) bang(g, w, h, m); else duo(g, w, h, m, ui);
      veil(g, A.x0, h); if (ui.snd) earDraw(g, m);
    },
  };
  const bang = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 18), gap = small ? 7 : 16, hh = (H - gap) / 2, px = small ? 13 : 16, t = still ? 2 : m.t * .5 % 3;
    pen.fade(g, 0, 0, w, h, '#ebe7f7', '#fbf8f4');
    [['엔진 소리', NOI], ['문이 쾅 닫히는 소리', '#a83d29']].forEach(([n, c], i) => {
      const y = top + i * (hh + gap), ax = x0 + (small ? 78 : 170), bx = x1 - (small ? 10 : 24), cy = y + hh * .56, ix = x0 + (small ? 38 : 84), k = small ? .5 : 1;
      card(g, x0, y, x1 - x0, hh); pen.text(g, n, ax, y + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600, c});
      pen.line(g, [[ax, cy], [bx, cy]], '#dbe1e8', 1.4); const am = hh * .24, now = mix(ax, bx, .62), T = q => (q - now) / (small ? 46 : 90) + t * 2;
      const f = q => (i ? (u => (u < 0 ? 0 : sin(u * 9) * Math.exp(-u * 1.5)))(T(q) - 2.6) : sin(T(q) * 3.4));
      curve(g, q => cy - am * f(q), ax, now, c, small ? 2.8 : 4.6); if (!i) curve(g, q => cy - am * f(q), now, bx, 'rgba(160,58,148,.4)', small ? 2.2 : 3.4, [6, 6]); else pen.text(g, '?', (now + bx) / 2, cy, small ? 24 : 42, {halo: 0, c, w: 600});
      pen.line(g, [[now, cy - am * 1.35], [now, cy + am * 1.35]], '#8b97a2', small ? 1.6 : 2.4); pen.text(g, '지금', now, y + (small ? 14 : 26), px, {halo: 0, c: C.soft}); if (!small || !i) pen.text(g, i ? '아직 몰라요' : small ? '짐작' : '짐작할 수 있어요', (now + bx) / 2 + (small ? 8 : 0), y + hh * .9, px, {halo: 0, c: C.soft});
      if (!i) { oval(g, ix, cy, 40 * k, 34 * k, '#8d9bb0'); oval(g, ix, cy, 32 * k, 27 * k, '#eef2f7'); for (let j = 0; j < 9; j++) { const a = j * TAU / 9 + (still ? 0 : m.t * 7); pen.line(g, [[ix, cy], [ix + cos(a) * 29 * k, cy + sin(a) * 24 * k]], '#6d7b90', 4.6 * k); } pen.dot(g, ix, cy, 8 * k, '#c9553f'); }
      else { pen.box(g, ix - 30 * k, cy - 48 * k, 60 * k, 96 * k, 3, '#cfd6de'); const op = clamp(1.3 - t, 0, 1) * 22 * k; pen.area(g, [[ix - 24 * k, cy - 42 * k], [ix + 24 * k - op, cy - 42 * k + op * .4], [ix + 24 * k - op, cy + 48 * k - op * .2], [ix - 24 * k, cy + 48 * k]], '#b98550'); pen.dot(g, ix + 15 * k - op, cy + 4 * k, 4 * k, '#f2d06b'); if (t > 1.3 && t < 1.9) for (let j = 0; j < 7; j++) { const a = -1.4 + j * .47; pen.line(g, [[ix + 34 * k + cos(a) * 6 * k, cy + sin(a) * 26 * k], [ix + 34 * k + cos(a) * 22 * k, cy + sin(a) * 46 * k]], '#d9674a', 4 * k); } }
    });
  };

  /* ── 3. 갈라졌다 만나는 관 ── */
  const DIF = C.orange, cel = s => M.cells(s.f, s.D), out = s => M.out(s.f, s.D) * 100;
  const pipe = (g, w, h, m, o = {}) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 0 : 0), W = w - x0, H = h - A.y0, U = small ? 62 : 126, R = small ? 9 : 19, k = small ? .5 : 1, px = small ? 13 : 16, yc = A.y0 + H * (small ? .7 : .7), h0 = small ? 26 : 54, xa = x0 + W * (small ? .3 : .27), xb = x0 + W * (small ? .72 : .72), yu = yc - h0 - s.D / 2 * U, yl = yc + h0, lam = M.V / s.f * U, t = still ? .15 : m.t * .42 * (s.f / 170) ** .5, xi = x0 + (small ? 46 : 92), xo = w - (small ? 62 : 120);
    pen.fade(g, 0, 0, w, h, '#e8eef6', '#f7f6f3'); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const bw = small ? 56 : 104, bh = small ? 24 : 44; pen.box(g, x0 - 40 + i * bw + (j % 2) * bw / 2, j * bh, bw - 3, bh - 3, 2, 'rgba(255,255,255,.4)'); }
    const rr = R * 1.5, bend = (y, q) => { const p = [[xa, yc]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; p.push([xa + rr - rr * cos(a), y - q * (rr - rr * sin(a))]); } for (let i = 0; i <= 8; i++) { const a = i / 8 * PI / 2; p.push([xb - rr + rr * sin(a), y - q * (rr - rr * cos(a))]); } p.push([xb, yc]); return p; };
    const upper = bend(yu, -1), lower = bend(yl, 1), all = [[[xi, yc], [xa, yc]], upper, lower, [[xb, yc], [xo, yc]]], line = o.single ? [[[xi, yc], [xo, yc]]] : all;
    for (const p of line) pen.line(g, p, '#8b99a8', R * 2 + (small ? 5 : 9), [1e5]); for (const p of line) pen.line(g, p, '#f7fafc', R * 2, [1e5]); if (!o.single) for (const x of [xa, xb]) pen.box(g, x - R, yc - R, R * 2, R * 2, 0, '#f7fafc');
    /* 소리의 빽빽한 곳과 성긴 곳. 길을 따라 d 만큼 간 곳의 떨림 */
    const base = xa - xi, side = 2 * h0 + xb - xa, tone = v => (v > 0 ? `rgba(160,58,148,${(.82 * v).toFixed(3)})` : `rgba(35,96,196,${(-.16 * v).toFixed(3)})`), wave = d => cos(TAU * (d / lam - t)), st = small ? 4 : 6;
    const paint = (p, d0, f) => { let d = d0; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let q = 0; q < L - .01; q += st) { const e = min(L, q + st + .6), v = f(d + q + st / 2); if (abs(v) > .04) pen.line(g, [[mix(a[0], b[0], q / L), mix(a[1], b[1], q / L)], [mix(a[0], b[0], e / L), mix(a[1], b[1], e / L)]], tone(v), R * 1.86, [1e4]); } d += L; } };
    if (o.single) paint(line[0], 0, wave);
    else { const cut = R * .9, slim = p => { const q = p.slice(); q[0] = [xa, yc + (p[1][1] < yc ? -1 : 1) * cut * .2]; return q; }; paint([[xi, yc], [xa - cut, yc]], 0, wave); paint(slim(upper), base, wave); paint(slim(lower), base, wave); const j = base + side; if (!o.q) paint([[xb + cut, yc], [xo, yc]], j, d => (wave(d) + wave(d + s.D * U)) / 2); }
    /* 더 긴 만큼 */
    if (!o.single && s.D > .02 && o.dif !== 0) { for (const x of [xa - R - (small ? 7 : 13), xb + R + (small ? 7 : 13)]) pen.span(g, x, yc - h0, x, yu, DIF, small ? 2.8 : 4.6, small ? 4 : 7); pen.chip(g, `윗길이 ${trim(s.D, 1)} m 더 길어요`, (xa + xb) / 2, yu - R - (small ? 14 : 26), px, {c: SUMT, W: w}); }
    if (o.half) { const l = lam / 2, y = yl + R + (small ? 8 : 18), a = xa + (small ? 6 : 14); if (y < h - 8) { pen.span(g, a, y, min(a + l, xb + (small ? 40 : 60)), y, GAP, small ? 2.4 : 4, small ? 4 : 6); pen.chip(g, `반파장 ${trim(M.half(s.f), 2)} m`, a + l / 2, y + (small ? 0 : 0), px, {c: GAP, W: w}); } }
    /* 왼쪽 송풍기 */
    const fx = xi - (small ? 18 : 38), fr = small ? 24 : 50; pen.box(g, fx - fr, yc - fr, fr * 2, fr * 2, 8 * k, '#7b8a9b'); pen.dot(g, fx, yc, fr * .86, '#dfe6ee'); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + (still ? 0 : m.t * 6); g.save(); g.translate(fx, yc); g.rotate(a); oval(g, fr * .42, 0, fr * .38, fr * .17, '#5a92c4', .35); g.restore(); } pen.dot(g, fx, yc, fr * .16, '#39434d');
    pen.text(g, '송풍기', fx, yc + fr + (small ? 11 : 20), px, {w: 600, c: C.ink});
    /* 오른쪽 나오는 소리와 귀 */
    pen.box(g, xo - 3, yc - R - (small ? 6 : 11), small ? 8 : 14, R * 2 + (small ? 12 : 22), 3, '#6d7b8a');
    const v = o.single ? 1 : M.out(s.f, s.D), ox = xo + (small ? 9 : 16);
    if (o.q) pen.text(g, '?', ox + (small ? 26 : 50), yc, small ? 34 : 62, {c: SUMT, w: 600});
    else { for (let i = 0; i < 4; i++) { const u = (i / 4 + (still ? .1 : m.t * .5)) % 1, r = (small ? 6 : 12) + u * (small ? 34 : 66); g.beginPath(); g.arc(ox - 4, yc, r, -.75, .75); g.strokeStyle = `rgba(224,112,28,${(v * (1 - u * .75)).toFixed(3)})`; g.lineWidth = (small ? 3 : 6) * v + .3; g.stroke(); } pen.chip(g, `${num(v * 100)}%`, w - (small ? 26 : 54), yc - (small ? 36 : 76), small ? 14 : 20, {c: SUMT, W: w}); }
  };
  const hall = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 2 : 6), x1 = w - (small ? 4 : 16), W = x1 - x0, top = A.y0 + (small ? 2 : 6), yb = h - (small ? 10 : 24), H = yb - top, X = u => x0 + W * u, Y = v => top + H * v, px = small ? 13 : 16, k = small ? .5 : 1, t = still ? .6 : m.t;
    pen.fade(g, 0, 0, w, h, '#f1e8dc', '#f8f3ea');
    g.beginPath(); g.moveTo(X(0), Y(.94)); g.lineTo(X(0), Y(.3)); g.lineTo(X(.1), Y(.14)); g.lineTo(X(.92), Y(.03)); g.lineTo(X(1), Y(.1)); g.lineTo(X(1), Y(.62)); g.lineTo(X(.32), Y(.94)); g.closePath(); g.fillStyle = '#fffaf1'; g.fill(); g.strokeStyle = '#a98a66'; g.lineWidth = small ? 3 : 6; g.stroke();
    pen.box(g, X(0), Y(.82), W * .24, H * .12, 2, '#c08a52');
    /* 뒤쪽 벽의 커튼 */
    for (let i = 0; i < 6; i++) pen.box(g, X(1) - (small ? 11 : 24), Y(.12 + i * .083), small ? 11 : 24, H * .085, small ? 4 : 8, i % 2 ? '#b4574a' : '#c76a5b');
    /* 객석 */
    for (let i = 0; i < 9; i++) { const u = .38 + i * .066, y = Y(.94 - (u - .32) / .68 * .32) - 3; pen.box(g, X(u) + 9 * k, y - 34 * k, 9 * k, 32 * k, 4 * k, '#b4574a'); pen.box(g, X(u) - 10 * k, y - 13 * k, 24 * k, 9 * k, 4 * k, '#c76a5b'); pen.box(g, X(u) - 7 * k, y - 33 * k, 15 * k, 22 * k, 5 * k, ['#6b8fc0', '#7aa884', '#c79a55'][i % 3]); pen.dot(g, X(u), y - 41 * k, 8 * k, SKIN); }
    /* 천장에 매단 반사판 */
    const P = [[.3, .2, .1], [.48, .17, .04], [.66, .14, 0]].map(([u, v, q]) => [X(u), Y(v), q]);
    P.forEach(([x, y, q]) => { pen.line(g, [[x, y], [x, y - H * .1]], '#8b97a2', small ? 1 : 2); g.save(); g.translate(x, y); g.rotate(-.05 - q); g.beginPath(); g.moveTo(-44 * k, -4 * k); g.quadraticCurveTo(0, 15 * k, 44 * k, -4 * k); g.strokeStyle = '#c08a52'; g.lineWidth = 9 * k; g.lineCap = 'round'; g.stroke(); g.restore(); });
    /* 노래하는 사람과 소리의 길 */
    const sx = X(.13), sy = Y(.6); pen.box(g, sx - 13 * k, sy + 14 * k, 26 * k, Y(.82) - sy - 14 * k, 8 * k, '#7a4fa0'); pen.dot(g, sx, sy, 13 * k, SKIN); g.beginPath(); g.arc(sx, sy - 2 * k, 14 * k, PI, 0); g.fillStyle = HAIR; g.fill(); oval(g, sx + 6 * k, sy + 5 * k, 4 * k, 4.6 * k, '#a8402f');
    const run = (p, c, n) => { const L = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1])), S = L.reduce((a, b) => a + b); pen.line(g, p, c.replace(')', ',.28)').replace('rgb', 'rgba'), small ? 1.8 : 3); let d = ((t * .32 + n) % 1) * S, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const q = min(1, d / L[i]); pen.dot(g, mix(p[i][0], p[i + 1][0], q), mix(p[i][1], p[i + 1][1], q), small ? 3.6 : 7, c); };
    const s0 = [sx + 10 * k, sy + 4 * k], G = 'rgb(47,143,91)', E = 'rgb(192,80,58)';
    run([s0, [P[0][0], P[0][1] + 5 * k], [X(.62), Y(.68)]], G, 0); run([s0, [P[1][0], P[1][1] + 5 * k], [X(.8), Y(.6)]], G, .3); run([s0, [P[2][0], P[2][1] + 5 * k], [X(.92), Y(.54)]], G, .6); run([s0, [X(1) - (small ? 11 : 24), Y(.33)]], E, .45);
    pen.chip(g, small ? '반사판: 뒤까지 보내요' : '반사판: 뒤쪽 객석까지 보내요', X(.34), Y(small ? .33 : .32), px, {c: '#2b7a4f', W: w}); pen.chip(g, small ? '천: 빨아들여요' : '천과 의자: 소리를 빨아들여요', X(small ? .8 : .8), Y(.42), px, {c: '#a83d29', W: w});
  };
  /* 선을 거꾸로 이은 스피커 한 쌍 */
  const pair = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 24), cx = (x0 + x1) / 2, k = small ? .52 : 1.05, yb = h - (small ? 18 : 40), cy = yb - 118 * k, t = still ? .1 : m.t * .6, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, yb, '#ebe7f7', '#fbf9fd'); pen.fade(g, 0, yb, w, h - yb, '#e2c9a4', '#cfae80');
    [[x0 + 44 * k, 1, NOI], [x1 - 44 * k, -1, ANTI]].forEach(([x, q, c], i) => {
      pen.box(g, x - 42 * k, yb - 210 * k, 84 * k, 210 * k, 8 * k, '#46525d'); const z = sin(TAU * t) * (i ? -1 : 1) * 7 * k; pen.dot(g, x, yb - 168 * k, 19 * k, '#2b3640'); pen.dot(g, x, yb - 168 * k, 9 * k, '#8b97a2'); pen.dot(g, x, cy + 30 * k, 35 * k, '#2b3640'); pen.dot(g, x, cy + 30 * k, (28 + z * .5) * k, '#7f8d9a'); pen.dot(g, x, cy + 30 * k, (12 + z * .6) * k, '#cfd8df');
      const a = x + q * 48 * k, b = cx - q * 46 * k, l = small ? 60 : 124; curve(g, X => cy + 30 * k - 26 * k * sin(TAU * (abs(X - a) / l - t)) * (i ? -1 : 1) * clamp(abs(X - b) / (60 * k), 0, 1) ** .7, a, b, c, small ? 2.8 : 4.8);
      pen.chip(g, i ? '선을 거꾸로' : '선을 바로', x, yb - 210 * k - (small ? 13 : 24), px, {c, W: w});
    });
    pen.box(g, cx - 26 * k, yb - 92 * k, 52 * k, 92 * k, 18 * k, '#5a9f78'); oval(g, cx, cy + 6 * k, 26 * k, 30 * k, SKIN); g.beginPath(); g.ellipse(cx, cy + 1 * k, 28 * k, 28 * k, 0, PI, 0); g.fillStyle = HAIR; g.fill(); for (const q of [-1, 1]) oval(g, cx + q * 27 * k, cy + 8 * k, 6 * k, 8 * k, '#e2ad86');
    pen.chip(g, o.q ? '한가운데에서는?' : '한가운데에서는 작게', cx, cy - (small ? 32 : 64), px, {c: SUMT, W: w});
  };
  /* 길가의 방음벽 */
  const wall = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, yb = h - (small ? 22 : 52), k = small ? .52 : 1.05, wx = x0 + W * .5, wt = yb - 176 * k, px = small ? 13 : 16, t = still ? .3 : m.t;
    pen.fade(g, 0, 0, w, yb, '#d9e9f8', '#f8fbfd'); pen.box(g, 0, yb, wx, h - yb, 0, '#aeb6c1'); pen.box(g, wx, yb, w - wx, h - yb, 0, '#b9d3b2');
    /* 집 */
    const hx = x0 + W * .84; pen.box(g, hx - 62 * k, yb - 84 * k, 124 * k, 84 * k, 2, '#f3e3cb'); pen.area(g, [[hx - 76 * k, yb - 82 * k], [hx, yb - 134 * k], [hx + 76 * k, yb - 82 * k]], '#c76a5b'); pen.box(g, hx - 42 * k, yb - 62 * k, 30 * k, 28 * k, 2, '#a9c9e4'); pen.box(g, hx + 12 * k, yb - 56 * k, 28 * k, 56 * k, 2, '#a4754a');
    /* 자동차 */
    const cx = x0 + W * .2; pen.box(g, cx - 62 * k, yb - 40 * k, 124 * k, 28 * k, 9 * k, '#4d86c8'); pen.area(g, [[cx - 38 * k, yb - 38 * k], [cx - 24 * k, yb - 62 * k], [cx + 22 * k, yb - 62 * k], [cx + 40 * k, yb - 38 * k]], '#6d9fd8'); pen.area(g, [[cx - 27 * k, yb - 41 * k], [cx - 18 * k, yb - 57 * k], [cx + 18 * k, yb - 57 * k], [cx + 29 * k, yb - 41 * k]], '#d8ecfb'); for (const q of [-36, 36]) { pen.dot(g, cx + q * k, yb - 11 * k, 12 * k, '#2b3640'); pen.dot(g, cx + q * k, yb - 11 * k, 5 * k, '#cfd8df'); }
    /* 벽과 위의 장치 */
    pen.box(g, wx - 9 * k, wt, 18 * k, yb - wt, 2, '#8fa3b5'); for (let y = wt + 26 * k; y < yb - 8; y += 26 * k) pen.line(g, [[wx - 9 * k, y], [wx + 9 * k, y]], '#76899b', 1.4);
    pen.box(g, wx - 40 * k, wt - 46 * k, 80 * k, 48 * k, 22 * k, '#6d8299'); pen.box(g, wx - 33 * k, wt - 26 * k, 66 * k, 15 * k, 6 * k, '#eef3f7');
    const P = i => { const y = i ? wt - 18 * k : wt - 62 * k; return [[cx + 56 * k, yb - 62 * k], [wx - 44 * k, y], [wx + 44 * k, y], [hx - 60 * k, yb - 72 * k]]; };
    [0, 1].forEach(i => { const p = P(i), q = [[p[0], p[1]], [p[1], p[2]]]; q.forEach(z => pen.line(g, z, i ? 'rgba(35,96,196,.55)' : 'rgba(160,58,148,.55)', small ? 2.6 : 5)); for (let n = 0; n < 3; n++) { const u = (t * .3 + n / 3) % 1, a = u < .7 ? [p[0], p[1], u / .7] : [p[1], p[2], (u - .7) / .3 * (i ? .5 : 1)]; pen.dot(g, mix(a[0][0], a[1][0], min(1, a[2])), mix(a[0][1], a[1][1], min(1, a[2])), small ? 3.4 : 6.5, i ? ANTI : NOI); } });
    const v = o.q ? .75 : .22; for (let i = 0; i < 3; i++) { const u = (i / 3 + (still ? 0 : t * .4)) % 1, r = (18 + u * 118) * k; g.beginPath(); g.arc(wx + 40 * k, wt - 40 * k, r, -.35, 1.05); g.strokeStyle = `rgba(224,112,28,${(v * (1 - u * .7)).toFixed(3)})`; g.lineWidth = (small ? 3 : 6) * v + .4; g.stroke(); }
    pen.chip(g, '방음벽 위의 장치', wx, wt - (small ? 50 : 104), px, {c: '#4a5d72', W: w});
  };
  const duct = {
    k: '갈라진 관', nick: '갈라진 관',
    s: {f: 170, D: 1}, b: {f: 170, D: 1}, act: 'D', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      f: {i: 1, at: [0, 0], n: '소음의 진동수', u: 'Hz', min: 85, max: 680, step: 85, x0: 0, c: NOI, tag: () => ''},
      D: {i: 1, at: [0, 1], n: '윗길이 더 긴 만큼', u: 'm', d: 1, min: 0, max: 2, step: .1, x0: 0, c: DIF, t: SUMT, fmt: x => trim(x, 1), tag: () => ''},
      k: {at: [1, .5], n: '어긋난 정도', u: '칸', d: 2, fmt: x => trim(x, 2), c: GAP, f: cel, lo: () => 0, tag: () => '', e: s => `${tint(SUMT, trim(s.D, 1) + ' m')} ÷ 반파장 ${tint(NOI, trim(M.half(s.f), 2) + ' m')}`},
      S: {at: [2, .5], n: '나오는 소리의 크기', u: '%', c: SUM, t: SUMT, f: out, lo: () => 0, hi: () => 108, tag: s => (out(s) < 4 ? '거의 0' : out(s) > 97 ? '그대로' : '작아져요'), e: s => (n => (abs(cel(s) - n) < .06 ? (n % 2 ? '홀수 칸: 마루와 골이 만나요' : '짝수 칸: 마루끼리 만나요') : '마루와 골이 비껴 만나요'))(round(cel(s)))},
    },
    l: [['f', 'k', '높을수록 한 칸이 짧아요'], ['D', 'k'], ['k', 'S', '홀수 칸이면 지워져요']],
    enter() { hush(); }, tick(m) { if (m.ui.snd) sing(m.s.f, out(m.s) / 100); },
    knobs: m => (m.ui.snd ? [ear(m)] : []), drop(m, id) { if (id === 'snd') toggle(); },
    steps: [
      {
        k: '예상', h: '환기관이 웅웅거려요.<br>길을 하나 더 내면 어떨까요?', p: '송풍기 소리가 관을 타고 나와요. 관을 두 갈래로 나누었다가 다시 만나게 하려고 해요.',
        show: [], fix: 1, ui: {pipe: 1, single: 1}, ask: ['길이 둘이라 더 시끄럽다', '길이를 잘 맞추면 조용해진다', '똑같은 소리니 그대로다'],
        a: {h: '한쪽 길이 1 m 더 길면<br>170 Hz 소리가 사라져요', show: ['S'], ui: {pipe: 1, single: 0}, p: ['소리를 둘로 나눈 것이니 더 커지지는 않아요. 길이가 다르면 만날 때 서로 지울 수 있어요.', '맞아요. 스피커도 마이크도 없이 길이만으로 소리를 지웠어요.', '같은 소리라도 늦게 도착하면 모양이 어긋나요. 그래서 서로 지울 수 있어요.']},
      },
      {
        k: '두 길', h: '먼 길로 온 소리는<br>한 칸 늦게 도착해요', p: '170 Hz 소리의 파장은 2 m, 반파장은 1 m예요. 윗길이 1 m 더 길어서 꼭 한 칸 어긋나 만나요.',
        show: ['k'], lit: ['f', 'D', 'k'], fix: 1, ui: {pipe: 1, half: 1, q: 1},
      },
      {
        k: '지우기', h: '빽빽한 곳과 성긴 곳이<br>만나서 지워져요', p: '색이 진한 곳은 공기가 빽빽한 곳이에요. 두 길이 만날 때 하나는 빽빽하고 하나는 성겨요. 소리 에너지는 없어지지 않고 들어온 쪽으로 되돌아가요.',
        show: ['k', 'S'], lit: ['k', 'S'], fix: 1, ui: {pipe: 1},
      },
      {
        k: '한 소리만', h: '340 Hz 소리는<br>그대로 빠져나와요', p: '340 Hz는 반파장이 0.5 m라서 2칸 어긋나요. 그러면 마루끼리 다시 만나요. 그래서 늘 같은 소리를 내는 송풍기에 알맞고, 여러 소리가 섞이면 소리를 빨아들이는 재료를 함께 써요.',
        s: {f: 340, D: 1}, b: {f: 340, D: 1}, show: ['k', 'S'], lit: ['f', 'k', 'S'], fix: 1, ui: {pipe: 1},
      },
      {
        k: '공연장', h: '공연장에서는 지우는 대신<br>보내고 빨아들여요', p: '넓은 곳은 자리마다 어긋난 정도가 달라 지우기 어려워요. 그래서 반사판으로 소리를 뒤쪽까지 보내고, 천과 푹신한 의자로 남는 울림을 빨아들여요.',
        show: [], lit: [], fix: 1, ui: {hall: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${num(s.f)} Hz 소리는<br>${num(out(s))}%가 나와요`, p: '길이와 진동수를 바꿔 보세요. 소리가 두 길로 똑같이 나뉜다고 보았어요. 아주 낮은 소리는 휴대폰 스피커로 잘 들리지 않아요.',
        s: {f: 340, D: .7}, b: {f: 170, D: 1}, ui: {pipe: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '340 Hz 소음을<br>지우는 길이를 찾아보세요', p: '소리의 속력은 340 m/s라서 340 Hz의 파장은 1 m예요. 윗길의 길이를 바꿔 보세요.',
            s: {f: 340, D: 1}, b: {f: 340, D: 1}, show: [], fix: ['f'], ui: {pipe: 1, q: 1}, after: {q: 0}, btn: '틀어 보기',
            ok: m => out(m.s) < 4, yes: '맞았어요. 소리가 사라졌어요', yp: ({s}) => `반파장이 0.5 m라서 0.5 m와 1.5 m처럼 홀수 칸일 때 지워져요. 지금은 ${num(cel(s))}칸이에요.`,
            no: ({s}) => `${trim(cel(s), 1)}칸 어긋나서 ${num(out(s))}%가 나와요. 반파장의 홀수 배로 맞춰 보세요.`,
          },
          {
            h: '스피커 한 대의 선을<br>거꾸로 이으면 어떻게 될까요?', p: '똑같은 소리를 내는 스피커 두 대 사이, 한가운데에 앉아 있어요. 거꾸로 이으면 한쪽이 밀 때 다른 쪽은 당겨요.',
            s: {f: 170, D: 1}, b: {f: 170, D: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {pair: 1, q: 1}, after: {q: 0}, ask: ['소리가 2배로 커진다', '소리가 작아진다', '아무 차이가 없다'], ok: 1,
            yes: '맞았어요. 작아져요', yp: '두 길의 길이는 같지만 출발부터 한 칸 어긋나 있어요. 그래서 가운데에서는 서로 지워져요. 낮은 소리가 유난히 약하면 선을 확인해 보세요.',
            why: ['2배로 커지려면 두 스피커가 함께 밀고 함께 당겨야 해요.', '', '한쪽이 밀 때 다른 쪽이 당기면 공기는 어떻게 될까요?'],
          },
          {
            h: '방음벽 위의 둥근 장치는<br>어떻게 소리를 줄일까요?', p: '벽을 넘어오는 소리를 줄이려고 붙여요. 속에 소리가 지나가는 길이 하나 더 있는 것도 있어요.',
            s: {f: 170, D: 1}, b: {f: 170, D: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {wall: 1, q: 1}, after: {q: 0}, ask: ['소리를 하늘로 빨리 보낸다', '두 길로 보내 서로 지운다', '소리의 높이를 낮춘다'], ok: 1,
            yes: '맞았어요. 두 길로 보내요', yp: '장치 속을 지난 소리와 바로 넘어온 소리가 어긋나 만나 서로 지워요. 소리를 빨아들이는 재료를 넣은 장치도 있어요.',
            why: ['공기 속에서 소리의 속력은 바꾸기 어려워요.', '', '길을 지난다고 소리의 높이가 바뀌지는 않아요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui, A} = m; if (ui.hall) hall(g, w, h, m); else if (ui.pair) pair(g, w, h, m, ui); else if (ui.wall) wall(g, w, h, m, ui); else pipe(g, w, h, m, ui); veil(g, A.x0, h); if (ui.snd) earDraw(g, m); },
  };
  Flow.add('M34-01', {parts: [phone, late, duct]});
})();
