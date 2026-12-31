/* G4-05 흑체 복사와 양자 가설: 달군 쇠와 별의 색, 그리고 빛을 덩어리로 주고받는다는 생각.
   물체의 색은 플랑크 곡선에서 셈한 값이다(밝기는 눈에 보이게 줄였다). 첫째 내용의 그래프는 가로가 파장, 둘째 내용의 그래프는 가로가 진동수다.
   계산은 G4-05-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G4_05;
  const {min, max, abs, round, floor, ceil, PI, sin, cos, sqrt, log10, exp, hypot} = Math;
  const HOT = C.red, PEAK = C.blue, POW = C.orange, POWT = C.orangeT, SEE = C.green, NIGHT = '#1a1f29';
  const big = v => round(v).toLocaleString('en-US');
  const ev = L => 1239.84 / L;                                       // 파장(nm) → 광자의 에너지(eV)
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(50,50,80,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const room = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#f6f0e8', '#fdfbf8');
    const x = m.A.x0; if (!x) return;
    const s = g.createLinearGradient(x - 80, 0, x + 12, 0); s.addColorStop(0, 'rgba(255,254,253,1)'); s.addColorStop(1, 'rgba(255,254,253,0)');
    g.fillStyle = '#fffefd'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 92, h);
  };
  const area = m => { const {A, w, h, small} = m, x = A.x0 + (small ? 6 : 16), y = A.y0 + (small ? 0 : 12); return {x, y, w: w - (small ? 6 : 26) - x, h: h - (small ? 6 : 16) - y}; };
  const cut = (r, ks, gap) => { const s = ks.reduce((a, b) => a + b, 0), W = r.w - gap * (ks.length - 1); let x = r.x; return ks.map(k => { const q = {x, y: r.y, w: W * k / s, h: r.h}; x += q.w + gap; return q; }); };
  const halo = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(.45, `rgba(${c},${a * .35})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.beginPath(); g.arc(x, y, max(1, r), 0, 7); g.fill(); };

  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  /* 0..1 사이의 정해진 난수. 같은 a, b 면 언제나 같은 값이다 */
  const chance = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return v - floor(v); };

  /* 온도 → 색. 자주 쓰므로 20 K 마다 셈해 둔다 */
  const tint0 = new Map();
  const hue = T => { const k = round(T / 20); if (!tint0.has(k)) tint0.set(k, M.color(k * 20).map(round)); return tint0.get(k); };
  const L0 = log10(M.luma(M.DRAPER)), L1 = log10(M.luma(1500));
  const glow = T => clamp((log10(M.luma(max(400, T))) - L0) / (L1 - L0) * .86 + .14, 0, 1) * (T < M.DRAPER ? 0 : 1);
  const skin = (T, cold = [58, 62, 70]) => { const c = hue(T), k = glow(T) ** .7; return c.map((v, i) => round(mix(cold[i], v, k))).join(); };

  /* ── 빛나는 물체: 쇠 · 전구 · 별 ── */
  const iron = (g, x, y, z, T) => {
    const P = p => p.map(([a, b]) => [x + a * z, y + b * z]), k = glow(T);
    pen.area(g, P([[-62, 0], [56, 0], [96, 5], [60, 19], [32, 26], [24, 50], [46, 68], [46, 82], [-46, 82], [-46, 68], [-24, 50], [-32, 26], [-62, 19]]), '#4a545f');
    pen.area(g, P([[-62, 0], [56, 0], [96, 5], [56, 7], [-62, 7]]), '#7c8894');
    if (k) halo(g, x + 14 * z, y - 10 * z, 100 * z, hue(T).join(), .55 * k);
    const s = g.createLinearGradient(x - 96 * z, 0, x + 76 * z, 0), c = skin(T);
    s.addColorStop(0, '#3c4047'); s.addColorStop(.18, '#3f4249'); s.addColorStop(.48, `rgb(${c})`); s.addColorStop(1, `rgb(${c})`);
    pen.box(g, x - 96 * z, y - 19 * z, 172 * z, 18 * z, 4 * z, s);
    pen.box(g, x - 20 * z, y - 17.6 * z, 92 * z, 4 * z, 2 * z, `rgba(255,255,255,${.28 * k})`);
    for (const q of [-1, 1]) pen.line(g, P([[-168, -34 + q * 13], [-128, -15 + q * 5], [-84, -10 + q * 11], [-72, -10 + q * 11]]), '#8b97a4', 5 * z);
    pen.dot(g, x - 124 * z, y - 13.5 * z, 4.4 * z, '#5d6975');
  };
  const bulb = (g, x, y, z, T) => {
    const c = hue(T).join();
    halo(g, x, y - 14 * z, 118 * z, c, .5);
    g.beginPath(); g.arc(x, y - 14 * z, 50 * z, .72 * PI, .28 * PI); g.quadraticCurveTo(x + 21 * z, y + 40 * z, x + 19 * z, y + 52 * z); g.lineTo(x - 19 * z, y + 52 * z); g.quadraticCurveTo(x - 21 * z, y + 40 * z, x - 50 * z * cos(.28 * PI), y - 14 * z + 50 * z * sin(.28 * PI)); g.closePath();
    g.fillStyle = `rgba(${c},.13)`; g.fill(); g.strokeStyle = 'rgba(235,240,248,.6)'; g.lineWidth = 2.2 * z; g.stroke();
    for (const q of [-1, 1]) pen.line(g, [[x + q * 6 * z, y + 50 * z], [x + q * 7 * z, y + 18 * z], [x + q * 25 * z, y - 18 * z]], '#9aa5b0', 2 * z);
    const p = []; for (let i = 0; i <= 90; i++) { const a = i / 90; p.push([x + (-25 + 50 * a) * z, y - 18 * z + sin(a * PI) * 5 * z + sin(a * 20 * PI) * 5.6 * z]); }
    pen.line(g, p, `rgba(${c},.4)`, 8 * z); pen.line(g, p, `rgb(${hue(T).map(v => round(mix(v, 255, .35))).join()})`, 2.6 * z);
    pen.box(g, x - 21 * z, y + 51 * z, 42 * z, 25 * z, 4 * z, '#8f9aa5');
    for (let i = 0; i < 3; i++) pen.line(g, [[x - 21 * z, y + (57 + i * 7) * z], [x + 21 * z, y + (54 + i * 7) * z]], '#5f6a75', 2 * z);
    pen.box(g, x - 9 * z, y + 76 * z, 18 * z, 7 * z, 3 * z, '#5f6a75');
  };
  const star = (g, x, y, R, T, k = 1) => {
    const c = hue(T), s = g.createRadialGradient(x, y, 0, x, y, R);
    halo(g, x, y, R * 2.1, c.join(), .55 * k);
    s.addColorStop(0, `rgb(${c.map(v => round(mix(v, 255, .4))).join()})`); s.addColorStop(.7, `rgb(${c.join()})`); s.addColorStop(1, `rgb(${c.map(v => round(v * .84)).join()})`);
    pen.dot(g, x, y, R, s);
  };
  const DOTS = Array.from({length: 40}, (_, i) => [(i * .6180339) % 1, (i * .7548777) % 1, .5 + (i % 4) * .28]);
  const sky = (g, r) => { for (const [a, b, q] of DOTS) pen.dot(g, r.x + a * r.w, r.y + b * r.h, q, 'rgba(255,255,255,.5)'); };
  const dark = (g, r, f) => { g.save(); g.shadowColor = 'rgba(40,40,60,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, r.x, r.y, r.w, r.h, 12, NIGHT); g.restore(); g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12); g.clip(); f(); g.restore(); };
  const WHAT = T => (T < 1850 ? (T < 798 ? '아직 어두운 쇠' : '달군 쇠') : T < 3400 ? '전구 필라멘트' : T < 5600 ? '태양보다 찬 별' : T < 6000 ? '태양' : '태양보다 뜨거운 별');
  /* soft: 온도가 저절로 오르내릴 때는 물체가 바뀌는 온도 앞뒤에서 두 그림을 겹쳐 넘긴다 */
  const thing = (g, r, T, soft) => {
    const x = r.x + r.w / 2, y = r.y + r.h / 2;
    const one = (i, a) => {
      if (a <= .01) return;
      g.save(); g.globalAlpha = a;
      if (i > 1) { sky(g, r); star(g, x, y, min(r.w * .3, r.h * .33), T); } else if (i) bulb(g, x, y - 6, min(r.w / 200, r.h / 190), T); else { const z = min(r.w / 262, r.h / 168); iron(g, x + 18 * z, y - 12 * z, z, T); }
      g.restore();
    };
    if (!soft) return one(T >= 3400 ? 2 : T >= 1850 ? 1 : 0, 1);
    const k = c => clamp(log10(T / c) / .1 + .5, 0, 1), a = k(1850), b = k(3400);
    one(0, 1 - a); one(1, min(a, 1 - b)); one(2, b);
  };
  /* 온도마다의 색을 늘어놓은 자. T 자리에 표시를 단다 */
  const TMIN = 300, TMAX = 12000, BAND = Array.from({length: 118}, (_, i) => skin(TMIN + i * 100, [36, 40, 48]));
  const ruler = (g, x, y, w, h, T, o = {}) => {
    const X = t => x + w * (t - TMIN) / (TMAX - TMIN);
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 4); g.clip();
    if (o.plain) { g.fillStyle = '#39414d'; g.fillRect(x, y, w, h); } else for (let i = 0; i < 118; i++) { g.fillStyle = `rgb(${BAND[i]})`; g.fillRect(x + w * i / 118 - .5, y, w / 118 + 1, h); }
    g.restore();
    pen.area(g, [[X(T), y + h + 2], [X(T) - 6, y + h + 11], [X(T) + 6, y + h + 11]], o.c || '#fff');
    pen.line(g, [[X(T), y - 3], [X(T), y + h + 2]], o.c || '#fff', 2);
  };

  /* ── 파장으로 그린 세기 곡선 ── o: end 가로 끝(nm), ticks, list [{T, c, w, fill, k}] (k 는 높이의 배율), top 세로 끝 */
  const frame = (r, small, o = {}) => { const x0 = r.x + (small ? 12 : 26), x1 = r.x + r.w - (small ? 10 : 22), y0 = r.y + (o.head ?? (small ? 24 : 44)), y1 = r.y + r.h - (small ? 32 : 46); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const chart = (g, m, r, o) => {
    const {small} = m, px = small ? 13 : 15, F = frame(r, small, o), X = L => F.x0 + F.W * L / o.end, Y = v => F.y1 - F.H * min(1.04, v / o.top);
    card(g, r.x, r.y, r.w, r.h);
    for (const q of o.list) {
      const f = L => M.spec(L, q.T) * (q.k || 1), a = [[X(0), F.y1]], N = small ? 110 : 200;
      for (let i = 1; i <= N; i++) { const L = o.end * i / N; a.push([X(L), Y(f(L))]); }
      if (q.fill) {
        pen.area(g, [...a, [X(o.end), F.y1]], 'rgba(194,58,43,.13)');
        const U = [[X(0), F.y1]]; for (let L = 8; L <= 380; L += 12) U.push([X(L), Y(f(L))]); U.push([X(380), Y(f(380))], [X(380), F.y1]); pen.area(g, U, 'rgba(110,80,190,.34)');
        for (let L = 380; L < 750; L += 5) { g.fillStyle = light.css(light.rgb(ev(L + 2))); const y = Y(f(L + 2.5)); g.fillRect(X(L), y, X(L + 5) - X(L) + .6, F.y1 - y); }
      }
      pen.line(g, a, q.c || C.ink, q.w || (small ? 2.2 : 3), q.dash);
    }
    /* 가로축과 무지개 띠 */
    pen.line(g, [[F.x0, F.y0 - 4], [F.x0, F.y1], [F.x1, F.y1]], '#a59a8c', 1.6);
    for (let L = 380; L < 750; L += 5) { g.fillStyle = light.css(light.rgb(ev(L + 2))); g.fillRect(X(L), F.y1 + 2, X(L + 5) - X(L) + .6, small ? 4 : 6); }
    for (const t of o.ticks) { pen.line(g, [[X(t), F.y1], [X(t), F.y1 + 5]], '#a59a8c', 1.4); pen.text(g, `${t}`, X(t), F.y1 + (small ? 15 : 20), px, {halo: 0, c: C.soft}); }
    pen.text(g, '파장 (nm)', F.x1, F.y1 + (small ? 15 : 20) + (o.low ? (small ? 0 : 0) : 0), px, {al: 'right', halo: 0, c: PEAK, w: 600});
    if (o.y !== 0) pen.text(g, o.y || '세기', r.x + (small ? 8 : 16), r.y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: POWT, w: 600});
    return {X, Y, F};
  };
  const zones = (g, m, r, q) => { if (m.small || r.w < 420 || q.X(200) < r.x + 84) return; const y = r.y + 22, s = {halo: 0, w: 500}; pen.text(g, '자외선', q.X(200), y, 14, {...s, c: '#6e50be'}); pen.text(g, '보이는 빛', q.X(565), y, 14, {...s, c: SEE}); pen.text(g, '적외선', q.X(1100), y, 14, {...s, c: HOT}); };

  /* ══ 1. 달군 쇠 ══ */
  const END = 3000;
  const flat = (r, small) => frame(r, small);
  const pane = m => { const r = area(m), [a, b] = cut(r, m.small ? [.62, 1] : [.6, 1], m.small ? 6 : 14); return {r, a, b}; };
  /* 저절로 오르내리는 온도. 장면에만 쓰고 노선의 값은 그대로 둔다. 막대 · 손잡이 · 단추를 만진 뒤에는 null 이라 지금 값을 따른다 */
  const HEAT = [[0, 0], [.9, 0], [3.2, 1], [7.2, 1], [8.4, 0]];
  const sweep = m => {
    const {s, b, ui, mem} = m, t = m.t - (mem.t0 || 0), go = (a, z, K = HEAT) => a * (z / a) ** key(t, K);
    if (still || mem.own || m.hold) return null;
    if (ui.obj) return ui.plain ? go(420, s.T, [[0, 0], [.5, 0], [2.6, 1], [7, 1], [8, 0]]) : ui.tiles ? go(3000, 4500) : m.task || m.live ? null : go(1000, 12000, [[0, 0], [1, 0], [6.2, 1], [7.4, 1], [8.8, 0]]);
    return m.task ? null : ui.peak || ui.both ? go(b.T, s.T) : null;
  };
  const warm = m => m.mem.T ?? m.s.T;                                // 지금 화면에 그리는 온도
  const rise = m => (m.ui.both && m.mem.auto ? min(1, (warm(m) / m.s.T) ** 5) : 1), lift = m => m.mem.up ?? rise(m);   // 봉우리의 키는 온도의 다섯제곱에 비례한다
  const heat = {
    k: '달군 쇠', nick: '달군 쇠의 색', s: {T: 1000}, b: {T: 1000}, act: 'T', cols: '1.1fr 1.15fr 1.2fr', fork: 'T',
    n: {
      T: {i: 1, at: [0, .5], n: '물체의 온도', u: 'K', min: 300, max: 12000, step: 100, x0: 300, c: HOT, fmt: v => big(v)},
      L: {at: [1, 0], n: '봉우리 파장', u: 'nm', c: PEAK, f: s => M.peak(s.T), fmt: v => big(v), e: s => `2,898,000 ÷ ${tint(HOT, num(s.T))}`, hi: () => 3400},
      I: {at: [1, 1], n: '내는 에너지', c: POW, t: POWT, f: s => M.total(s.T) / 1000, un: s => (M.total(s.T) < 1e6 ? 'kW/m²' : 'MW/m²'), fmt: v => (v < 1000 ? (v < 10 ? num(v, 1) : num(v)) : v < 1e5 ? num(v / 1000, 1) : num(v / 1000)), e: s => `5.67×10⁻⁸ × ${tint(HOT, num(s.T))}⁴`},
      K: {
        at: [2, .5], n: '눈에 보이는 색', c: SEE, f: s => M.visible(s.T) * 100, fmt: (v, s) => M.name(s.T), tag: () => '',
        e: s => { const v = M.visible(s.T) * 100; return `빛의 ${v < .01 ? '0.01%보다 적게' : trim(v, v < 1 ? 2 : 0) + '%만'} 보여요`; },
        pic(g, w, h, m) { const y = min(h - 30, h * .36), x = 7, W = w - 15; ruler(g, x, y, W, 24, m.s.T, {c: C.ink}); return true; },
      },
    },
    l: [['T', 'L', '온도 하나가 정해요'], ['T', 'I'], ['L', 'K', '색을 정해요'], ['I', 'K', '밝기를 정해요']],
    steps: [
      {
        k: '예상', h: '벌건 쇠보다 더 뜨거워지면<br>무슨 색으로 빛날까요?', p: '1000 K으로 달군 쇠는 붉은색으로 빛나요. 전구 속 필라멘트나 태양은 이보다 훨씬 뜨거워요.',
        s: {T: 1000}, show: [], fix: 1, ui: {obj: 1, plain: 1}, ask: ['더 새빨간 색', '주황을 지나 흰색', '그대로 붉은색'],
        a: {h: '주황색을 지나 흰색,<br>더 뜨거우면 푸른빛이 돌아요', show: ['K'], ui: {obj: 1}, enter: m => { m.live = 0; }, p: ['뜨거울수록 더 빨개질 것 같지요. 단추를 눌러 온도를 올려 보면 오히려 붉은 기운이 옅어져요.', '맞아요. 단추를 눌러 온도를 올려 보세요. 색은 온도만으로 셈한 값이에요.', '밝기만 세지는 것이 아니에요. 단추를 눌러 보면 색까지 바뀌어요.'], try: [['쇠 1000 K', {T: 1000}], ['전구 2800 K', {T: 2800}], ['태양 5800 K', {T: 5800}], ['리겔 12000 K', {T: 12000}]]},
        go: '왜 색이 바뀔까요?',
      },
      {
        k: '적외선', h: '벌건 쇠의 빛은<br>거의 다 눈에 안 보여요', p: '빛을 나누어 파장마다 세기를 쟀어요. 1000 K에서는 거의 모두 적외선이고, 눈에 보이는 몫은 100만분의 6뿐이에요. 그마저도 붉은 끝에 몰려 있어서 붉게 보여요.',
        s: {T: 1000}, show: ['K'], lit: ['T', 'K'], fix: 1, ui: {ir: 1},
      },
      {
        k: '봉우리', h: ({s}) => `${big(s.T)} K의 봉우리는<br>${big(M.peak(s.T))} nm에 있어요`, p: '뜨거울수록 봉우리가 짧은 파장으로 옮겨 가요. 온도와 봉우리 파장을 곱하면 언제나 2,898,000 nm·K(2.898 mm·K)이에요. 봉우리를 좌우로 끌어 보세요.',
        s: {T: 6000}, b: {T: 3000}, show: ['L'], lit: ['T', 'L'], ui: {peak: 1, k: 1},
      },
      {
        k: '네제곱', h: '온도가 2배면<br>에너지는 16배가 나와요', p: '3000 K에서 6000 K이 되면 곡선의 키가 32배로 자라고 폭은 절반으로 좁아져요. 넓이는 32 × ½ = 16배예요. 2를 네 번 곱한 수지요.',
        s: {T: 6000}, b: {T: 3000}, show: ['L', 'I'], lit: ['T', 'I'], fix: 1, ui: {four: 1},
      },
      {
        k: '섞인 색', h: '보이는 빛의 기울기가<br>색을 정해요', p: '눈에 보이는 부분만 떼어 봐요. 붉은 쪽만 있으면 붉은색, 고르게 있으면 흰색, 푸른 쪽이 더 많으면 푸른 흰색이에요. 봉우리가 초록빛에 있어도 다른 색이 함께 섞여 초록으로 보이지 않아요.',
        s: {T: 5800}, b: {T: 1000}, lit: ['T', 'L', 'K'], fix: 1, ui: {mix: 1},
      },
      {
        k: '검은 구멍', h: '가장 검은 구멍이<br>달구면 가장 밝게 빛나요', p: '화로의 작은 구멍으로 들어간 빛은 벽에 부딪힐 때마다 먹혀서 못 나와요. 이렇게 빛을 모두 삼키는 물체를 <b>흑체</b>라고 해요. 달군 구멍의 빛은 벽이 쇠든 벽돌이든 온도만으로 정해져요.',
        s: {T: 1500}, b: {T: 1000}, lit: ['T', 'K'], fix: 1, ui: {hole: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.T < 800 ? `${big(s.T)} K에서는<br>눈에 빛이 안 보여요` : `${big(s.T)} K이면<br>${M.name(s.T)}으로 빛나요`), p: '온도를 바꿔 보세요. 약 800 K부터 눈에 보이기 시작해요. 회색 선은 3000 K의 곡선이에요. <b>λ = 2.898 mm·K ÷ T</b>',
        s: {T: 4000}, b: {T: 3000}, ui: {both: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '봉우리 파장이 500 nm인<br>별의 온도를 맞춰 보세요', p: '별빛을 나누어 쟀더니 봉우리가 점선 자리에 있었어요. 온도와 봉우리 파장의 곱은 2,898,000 nm·K이에요.',
            s: {T: 3000}, b: {T: 3000}, show: [], ui: {peak: 1, aim: 500, k: 1}, after: {aim: 0, solo: 1}, btn: '확인', ok: m => abs(m.s.T - 5800) <= 100, then: m => m.to({T: 5800}),
            yes: '맞았어요. 약 5800 K,<br>태양의 온도예요', yp: '2,898,000 ÷ 500 = 5796 K이에요. 별에 가 보지 않고도 빛만으로 표면의 온도를 알 수 있어요.',
            no: ({s}) => (s.T < 5700 ? `봉우리가 ${big(M.peak(s.T))} nm에 있어요. 점선보다 긴 쪽이니 더 뜨거워야 해요.` : `봉우리가 ${big(M.peak(s.T))} nm로 너무 짧아요. 온도를 낮춰 보세요.`),
          },
          {
            h: '3000 K을 4500 K으로 올리면<br>에너지는 약 몇 배가 될까요?', p: '온도는 1.5배예요. 1 m²에서 1초에 나오는 에너지를 견주어요.',
            s: {T: 3000}, b: {T: 3000}, show: [], fix: 1, ui: {obj: 1}, after: {tiles: 1}, then: m => { m.mem.t0 = m.t; m.to({T: 4500}); }, ask: ['약 1.5배', '약 2.3배', '약 5배'], ok: 2,
            yes: '맞았어요. 약 5배예요', yp: '1.5를 네 번 곱해요. 1.5 × 1.5 × 1.5 × 1.5 = 5.06이에요. 온도가 조금만 올라도 에너지는 크게 늘어요.',
            why: ['온도가 오른 만큼만 늘었다고 본 값이에요.', '1.5를 두 번만 곱한 값이에요. 온도를 몇 번 곱해야 했지요?', ''],
          },
          {
            h: '약 300 K인 사람은<br>어떤 빛을 가장 세게 낼까요?', p: '사람의 몸도 빛을 내고 있어요. 봉우리 파장을 셈해 보세요. 1000 nm = 1 μm예요.',
            s: {T: 300}, b: {T: 300}, show: [], fix: 1, keep: 1, lit: ['T'], ui: {man: 1}, after: {man: 2}, ask: ['0.97 μm 적외선', '9.7 μm 적외선', '빛을 내지 않는다'], ok: 1,
            yes: '맞았어요.<br>약 9.7 μm 적외선이에요', yp: '2,898,000 ÷ 300 = 9660 nm, 약 9.7 μm예요. 열화상 카메라는 이 빛을 찍어서 캄캄한 곳에서도 사람을 찾아요. 화면의 색은 온도를 나타내려고 칠한 색이에요.',
            why: ['자릿수가 하나 어긋났어요. 9660 nm는 몇 μm일까요?', '', '눈에 안 보일 뿐이에요. 온도가 있는 물체는 모두 빛을 내요.'],
          },
          {
            h: '빨간빛만 골라 찍으면<br>어느 별이 더 밝을까요?', p: '크기가 같은 3000 K의 붉은 별과 12000 K의 푸른 별이에요. 카메라 앞에 빨간빛만 지나는 유리를 댔어요.',
            s: {T: 12000}, b: {T: 3000}, show: [], fix: 1, keep: 1, lit: [], ui: {two: 1}, after: {two: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['붉은 별', '푸른 별', '둘이 똑같다'], ok: 1,
            yes: '맞았어요. 푸른 별이<br>약 300배 밝아요', yp: '뜨거운 물체는 모든 파장에서 더 세게 빛나요. 붉은 별이 붉은 까닭은 빨간빛이 많아서가 아니라 다른 색이 모자라서예요.',
            why: ['붉게 보인다고 빨간빛을 더 많이 내는 것은 아니에요. 그 별이 내는 다른 색은 어떤가요?', '', '온도가 4배면 나오는 에너지가 256배예요. 빨간빛만 똑같을까요?'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0, up: null}); },
    touch(m) { m.mem.own = 1; },
    /* 저절로 움직이는 곡선의 봉우리를 잡으면 그 온도에서 이어서 끈다 */
    grab(m) { const T = round(warm(m) / 100) * 100; m.mem.own = 1; if (T !== m.s.T) m.set({T}, 'T'); },
    tick(m, e) {
      const T = sweep(m), q = m.mem;
      q.auto = T != null;
      q.T = T == null ? m.s.T : q.T == null || abs(T - q.T) < 1 ? T : q.T * (T / q.T) ** (1 - exp(-e * 9));
      /* 잡는 순간 곡선의 키가 건너뛰지 않게 천천히 맞춘다 */
      const to = rise(m);
      q.up = still || q.auto || q.up == null || abs(to - q.up) < .004 ? to : mix(q.up, to, 1 - exp(-e * 5));
    },
    knobs(m) {
      if (!m.ui.k) return [];
      const r = m.ui.both ? pane(m).b : area(m), F = flat(r, m.small), end = m.ui.both ? END : 2500, T = warm(m);
      return [{id: 'T', x: min(F.x1, F.x0 + F.W * M.peak(T) / end), y: F.y1 - F.H * .93 * lift(m), r: 36}];
    },
    pull(m, id, x) { const r = m.ui.both ? pane(m).b : area(m), F = flat(r, m.small), end = m.ui.both ? END : 2500; m.set({T: clamp(round(M.WIEN / max(60, (x - F.x0) / F.W * end) / 100) * 100, m.ui.both ? 300 : 1200, 12000)}, 'T'); },
    draw(g, w, h, m) {
      const {s, b, ui, small} = m, r = area(m), px = small ? 13 : 16, T = warm(m), auto = m.mem.auto, near10 = v => big(round(v / 10) * 10);
      room(g, w, h, m);
      /* 물체와 온도 자 */
      const show = (q, o = {}) => dark(g, q, () => {
        const H = small ? 44 : 74, z = small ? 12 : 26;
        thing(g, {x: q.x, y: q.y, w: q.w, h: q.h - H * .7}, T, auto);
        ruler(g, q.x + z, q.y + q.h - (small ? 30 : 48), q.w - z * 2, small ? 10 : 17, T, {plain: ui.plain});
        if (!small && q.w > 400) for (const [t, a] of [[300, 'left'], [3000, 'center'], [6000, 'center'], [9000, 'center'], [12000, 'right']]) pen.text(g, `${big(t)} K`, q.x + z + (q.w - z * 2) * (t - TMIN) / (TMAX - TMIN), q.y + q.h - 14, 14, {al: a, halo: 0, c: 'rgba(255,255,255,.72)'});
        pen.text(g, o.t || WHAT(T), q.x + (small ? 10 : 20), q.y + (small ? 15 : 26), px, {al: 'left', halo: 0, c: '#fff', w: 600});
        if (q.w > 200) pen.text(g, `${near10(T)} K`, q.x + q.w - (small ? 10 : 20), q.y + (small ? 15 : 26), px, {al: 'right', halo: 0, c: '#fff', w: 600});
      });
      if (ui.obj) {
        if (ui.tiles) {
          const [a, c] = cut(r, [1, 1], small ? 6 : 14);
          show(a); card(g, c.x, c.y, c.w, c.h);
          const u = min(c.w / (small ? 5 : 5.6), c.h / 5.2), x = c.x + c.w / 2, y = c.y + c.h * (small ? .56 : .54), K = hue(3000).join();
          pen.text(g, small ? '3000 K일 때가 한 장' : '3000 K일 때의 에너지를 한 장으로', x, c.y + (small ? 16 : 28), small ? 13 : 15, {halo: 0, c: C.soft});
          const n = (T / 3000) ** 4;
          for (let i = 0; i < 5; i++) { const X = x + (i - 2) * u * .92 - u * .42, Y = y - u * .42, k = clamp(n - i, 0, 1); if (auto) pen.box(g, X, Y, u * .84, u * .84, 5, '#f1ece5'); if (k > .03) pen.box(g, X, Y + u * .84 * (1 - k), u * .84, u * .84 * k, min(5, u * .4 * k), `rgb(${K})`); }
          pen.text(g, `${num(n, abs(T - s.T) > 1 ? 1 : 2)}장`, x, y + u * (small ? .95 : .9), small ? 20 : 28, {halo: 0, c: POWT, w: 600});
        } else show(r);
      } else if (ui.ir) this.ir(g, m, r, T);
      else if (ui.peak) {
        const list = [];
        if (!ui.aim) for (const [t, c] of [[3000, '#b7aca0'], [4500, '#b7aca0'], [6000, '#b7aca0']]) if (abs(t - T) > 60 && !ui.solo) list.push({T: t, k: 1 / M.spec(M.peak(t), t), c, w: small ? 1.6 : 2});
        list.push({T, k: 1 / M.spec(M.peak(T), T), fill: 1, c: C.ink});
        const q = chart(g, m, r, {end: 2500, ticks: small ? [500, 1000, 1500] : [500, 1000, 1500, 2000], top: 1.08, list}), L = M.peak(T);
        if (!small) zones(g, m, r, q);
        const y = q.Y(1);
        if (!ui.aim) for (const t of [3000, 4500, 6000]) if (abs(t - T) > 400 && !ui.solo && !(small && t === 4500)) {
          /* 6000 K 이름표는 왼쪽에 달아 4500 K 과 겹치지 않게 하고, 저절로 옮겨 가는 봉우리가 지나는 동안에는 숨긴다 */
          const d = t === 6000 ? -1 : 1, x = q.X(M.peak(t)) + d * (small ? 4 : 8), far = max(d * (x - q.X(L)), d * (q.X(L) - x) - 56);
          g.save(); if (auto) g.globalAlpha = clamp((far - 14) / 14, 0, 1); pen.text(g, `${big(t)} K`, x, y - (small ? 8 : 12), small ? 13 : 14, {al: d > 0 ? 'left' : 'right', c: '#7d7266'}); g.restore();
        }
        pen.line(g, [[q.X(L), y], [q.X(L), q.F.y1]], PEAK, small ? 1.8 : 2.4, [6, 5]);
        if (ui.aim) { pen.line(g, [[q.X(ui.aim), q.F.y0 - 6], [q.X(ui.aim), q.F.y1]], SEE, small ? 2 : 3, [4, 4]); pen.chip(g, '500 nm', q.X(ui.aim) + (small ? 6 : 10), q.F.y1 - (small ? 16 : 26), px, {al: 'left', c: SEE, W: w}); } else pen.chip(g, `${big(L)} nm`, q.X(L) + (small ? 6 : 10), q.F.y1 - (small ? 16 : 26), px, {al: 'left', c: PEAK, W: w});
        pen.chip(g, `${near10(T)} K`, q.F.x1, r.y + (small ? 44 : 72), px, {al: 'right', c: HOT});
        pen.text(g, small ? '키를 맞춰 그림' : '봉우리의 키를 같게 맞춰 그렸어요', q.F.x1, r.y + (small ? 68 : 104), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
      } else if (ui.four) this.four(g, m, r);
      else if (ui.mix) this.mixed(g, m, r);
      else if (ui.hole) this.hole(g, m, r);
      else if (ui.man) this.man(g, m, r, ui.man > 1);
      else if (ui.two) this.two(g, m, r, ui.two > 1);
      else {
        const {a, b: c} = pane(m), q0 = flat(c, small), L = M.peak(T), top = M.spec(L, T) * 1.08 / lift(m), ky = q0.y1 - q0.H * .93 * lift(m);   // 저절로 움직일 때는 세로 눈금을 묶어 두고 키가 자라는 것을 보인다
        show(a);
        const q = chart(g, m, c, {end: END, ticks: small ? [1000] : [1000, 2000], top, list: [...(abs(b.T - T) > 1 ? [{T: b.T, c: '#a89d90', w: small ? 1.8 : 2.4}] : []), {T, fill: 1, c: C.ink}]});
        zones(g, m, c, q);
        if (L > END) { pen.arrow(g, q.F.x1 - (small ? 44 : 90), q.F.y0 + q.F.H * .3, q.F.x1, q.F.y0 + q.F.H * .3, PEAK, small ? 3.4 : 5); pen.chip(g, `봉우리는 ${big(L)} nm`, q.F.x1, q.F.y0 + q.F.H * .3 + (small ? 22 : 30), small ? 13 : 15, {al: 'right', c: PEAK}); } else { pen.line(g, [[q.X(L), q.Y(M.spec(L, T))], [q.X(L), q.F.y1]], PEAK, small ? 1.6 : 2.2, [6, 5]); const right = L < END * .62; pen.chip(g, `${big(L)} nm`, q.X(L) + (right ? 1 : -1) * (small ? 14 : 22), ky, small ? 13 : 15, {al: right ? 'left' : 'right', c: PEAK}); }
      }
      for (const k of heat.knobs(m)) pen.knob(g, k.x, k.y, PEAK, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
    /* 프리즘으로 나눈 빛과, 눈에 보이는 부분을 크게 키운 그림 */
    ir(g, m, r, T) {
      const {small} = m, [a, c] = cut(r, small ? [.42, 1] : [.46, 1], small ? 6 : 14), px = small ? 13 : 15;
      /* 검출기가 재고 있는 파장(nm): 보이는 붉은 끝에서 시작해 적외선 쪽으로 훑는다 */
      const Ls = still ? 0 : key(m.t, [[0, 640], [1.3, 640], [3.6, 2900], [5.8, 2900], [7.4, 6800], [7.8, 6800], [9, 640]]), tone = L => (L < 750 ? '#ff6a45' : '#ff9d8c');
      dark(g, a, () => {
        const z = min(a.w / 300, a.h / 330), ix = a.x + a.w * .5, iy = a.y + a.h * (small ? .32 : .3), X = a.x + a.w * .7, Y = a.y + a.h * .61, R = small ? 13 : 30, floorY = a.y + a.h - (small ? 17 : 36);
        iron(g, ix + 16 * z, iy, z * (small ? 1 : .92), T);
        /* 밑면(두꺼운 쪽)으로 꺾인 빛: 파장이 짧을수록 많이 꺾인다. 보이는 색은 아주 조금, 나머지는 보이지 않는 적외선 */
        const c0 = hue(T).join(), out = [X + R * .1, Y + R * .5], land = k => out[0] - (floorY - out[1]) * mix(1.12, .16, k), n = 7;
        pen.line(g, [[X + R * .3, iy - 4 * z], [X + R * .16, Y - R * .48]], `rgba(${c0},.75)`, small ? 2 : 4);
        for (let i = 0; i < n; i++) { const k = i / (n - 1), vis = i < 2; pen.line(g, [out, [land(k), floorY]], vis ? (i ? 'rgba(255,70,40,.95)' : 'rgba(255,110,60,.7)') : 'rgba(255,120,100,.3)', vis ? (small ? 1.6 : 2.6) : small ? 1.4 : 2.4, vis ? null : [5, 5]); }
        const tri = [[X + R, Y], [X - R * .5, Y - R * .87], [X - R * .5, Y + R * .87]];
        pen.area(g, tri, 'rgba(190,215,245,.4)'); pen.line(g, [...tri, tri[0]], 'rgba(230,240,255,.85)', small ? 1.4 : 2.2);
        pen.line(g, [[land(-.12), floorY + (small ? 5 : 9)], [land(1.12), floorY + (small ? 5 : 9)]], 'rgba(255,255,255,.35)', small ? 1.4 : 2);
        if (Ls) { const x = land(Ls < 900 ? .08 : mix(.24, 1, (Ls - 900) / 5900)), u = small ? 5 : 10; halo(g, x, floorY, u * 1.6, '255,150,120', .5); pen.box(g, x - u, floorY - 1, u * 2, u * 1.5, small ? 2 : 4, '#dfe6ee'); pen.box(g, x - u * .6, floorY - 1, u * 1.2, u * .5, 1.5, tone(Ls)); }
        pen.text(g, `${big(T)} K`, a.x + (small ? 9 : 20), a.y + (small ? 15 : 26), small ? 13 : 16, {al: 'left', halo: 0, c: '#fff', w: 600});
      });
      const top = M.spec(M.peak(T), T) * 1.1, q = chart(g, m, c, {end: 8000, ticks: small ? [4000] : [2000, 4000, 6000], top, list: [{T, fill: 1, c: C.ink}]});
      if (Ls) { const x = q.X(Ls), y = q.Y(M.spec(Ls, T)); pen.line(g, [[x, q.F.y1], [x, y]], tone(Ls), small ? 2.4 : 4); pen.dot(g, x, y, small ? 5 : 8, '#fff'); pen.dot(g, x, y, small ? 3.8 : 6, Ls < 750 ? '#e0402a' : HOT); }
      g.save(); g.globalAlpha = Ls ? clamp((abs(q.X(Ls) - q.X(4350)) - (small ? 24 : 38)) / 20, 0, 1) : 1; pen.text(g, '적외선', q.X(4350), q.F.y0 + q.F.H * .74, small ? 15 : 22, {halo: 0, c: HOT, w: 600}); g.restore();
      /* 돋보기 */
      const W = small ? 104 : 190, H = small ? 66 : 128, x = c.x + c.w - W - (small ? 7 : 18), y = c.y + (small ? 7 : 16), up = M.spec(M.peak(T), T) / M.spec(750, T), f = L => M.spec(L, T) / M.spec(750, T);
      pen.line(g, [[q.X(565), q.F.y1 - 2], [x, y + H]], 'rgba(31,127,76,.55)', 1.6, [4, 4]);
      card(g, x, y, W, H, 9, '#fff'); g.strokeStyle = 'rgba(31,127,76,.6)'; g.lineWidth = 2; g.setLineDash([]); g.beginPath(); g.roundRect(x, y, W, H, 9); g.stroke();
      const bx = x + (small ? 9 : 16), bw = W - (small ? 18 : 32), by = y + H - (small ? 9 : 14), bh = H - (small ? 34 : 56);
      for (let L = 380; L < 750; L += 5) { const v = max(.012, f(L + 2.5)) * bh; g.fillStyle = light.css(light.rgb(ev(L + 2))); g.fillRect(bx + bw * (L - 380) / 370, by - v, bw * 5 / 370 + .6, v); }
      pen.line(g, [[bx, by], [bx + bw, by]], '#a59a8c', 1.4);
      pen.text(g, small ? '보이는 빛' : `보이는 빛만 ${big(round(up / 100) * 100)}배로`, x + W / 2, y + (small ? 13 : 21), px, {halo: 0, c: SEE, w: 600});
      if (small) pen.text(g, `${big(round(up / 100) * 100)}배로`, bx, y + 30, 13, {al: 'left', halo: 0, c: SEE});
    },
    /* 키 32배, 폭 절반 → 넓이 16배 */
    four(g, m, r) {
      /* 에너지가 1장에서 16장이 될 때까지, 온도(에너지의 네제곱근)와 곡선이 함께 자란다 */
      const {small} = m, [a, c] = cut(r, [1.25, 1], small ? 6 : 14), px = small ? 13 : 16, top = M.spec(M.peak(6000), 6000) * 1.06, much = still ? 16 : key(m.t, [[0, 1], [.7, 1], [3.6, 16], [7.4, 16], [8.4, 1]]), T = 3000 * much ** .25, n = floor(much + .01);
      const q = chart(g, m, a, {end: 2500, ticks: small ? [1000] : [500, 1000, 1500], top, list: [{T, fill: 1, c: C.ink}, {T: 3000, c: HOT, w: small ? 2.4 : 3.4}]});
      const x = q.X(small ? 1080 : 900), y = q.Y(M.spec(M.peak(T), T)), foot = q.F.y1 - (small ? 12 : 20);
      pen.line(g, [[q.X(M.peak(T)), y], [x + 4, y]], POW, 1.6, [5, 4]);
      if (foot - y > 6) pen.arrow(g, x, foot, x, y, POW, small ? 3 : 5);
      pen.chip(g, `키 ${round((T / 3000) ** 5)}배`, x + (small ? 6 : 12), q.F.y0 + q.F.H * .3, px, {al: 'left', c: POWT});
      pen.chip(g, `${round(T / 100) * 100} K`, x + (small ? 6 : 12), q.F.y0 + q.F.H * .04, px, {al: 'left', c: C.ink});
      pen.chip(g, '3000 K', q.X(small ? 1650 : 1750), q.F.y1 - (small ? 20 : 34), px, {c: HOT});
      card(g, c.x, c.y, c.w, c.h);
      const u = min((c.w - (small ? 16 : 40)) / 5.7, (c.h - (small ? 48 : 90)) / 4), K = hue(3000).join(), x0 = c.x + (c.w - u * 5.7) / 2, y0 = c.y + (small ? 24 : 46) + max(0, (c.h - (small ? 48 : 90) - u * 4) / 2);
      const tile = (X, Y, on = 1) => { pen.box(g, X + 1.5, Y + 1.5, u - 3, u - 3, small ? 3 : 6, on ? `rgb(${K})` : '#f1ece5'); if (on) pen.box(g, X + 4, Y + 4, u - 8, (u - 8) * .3, 3, 'rgba(255,255,255,.4)'); };
      tile(x0, y0 + u * 3);
      for (let i = 0; i < 16; i++) tile(x0 + u * 1.7 + (i % 4) * u, y0 + (3 - floor(i / 4)) * u, i < n);
      pen.text(g, '넓이', c.x + c.w / 2, c.y + (small ? 13 : 24), px, {halo: 0, c: POWT, w: 600});
      pen.text(g, '1', x0 + u / 2, y0 + u * 4 + (small ? 13 : 22), small ? 14 : 20, {halo: 0, c: HOT, w: 600});
      pen.text(g, `${min(16, n)}`, x0 + u * 3.7, y0 + u * 4 + (small ? 13 : 22), small ? 14 : 20, {halo: 0, c: C.ink, w: 600});
    },
    /* 온도마다 눈에 보이는 색의 막대와 섞은 색 */
    mixed(g, m, r) {
      const {small} = m, px = small ? 13 : 16;
      cut(r, [1, 1, 1, 1], small ? 5 : 12).forEach((c, i) => {
        const T = [1000, 3000, 5800, 12000][i], n = 9, v = Array.from({length: n}, (_, k) => M.spec(400 + k * 41, T)), t = max(...v), hb = c.h * (small ? .4 : .42), y1 = c.y + hb + (small ? 22 : 42), bw = (c.w - (small ? 12 : 28)) / n, x = c.x + (small ? 6 : 14);
        card(g, c.x, c.y, c.w, c.h);
        pen.text(g, `${big(T)} K`, c.x + c.w / 2, c.y + (small ? 13 : 24), small ? 13.5 : 17, {halo: 0, c: HOT, w: 600});
        v.forEach((q, k) => { const H = max(1.5, q / t * hb * .92); pen.box(g, x + k * bw + bw * .1, y1 - H, bw * .8, H, small ? 1.5 : 3, light.css(light.rgb(ev(400 + k * 41)))); });
        pen.line(g, [[x, y1], [x + bw * n, y1]], '#a59a8c', 1.4);
        const y2 = y1 + (small ? 8 : 16), H2 = c.y + c.h - y2 - (small ? 26 : 44), R = min(c.w * .3, H2 * .34);
        g.save(); g.beginPath(); g.roundRect(c.x + (small ? 5 : 12), y2, c.w - (small ? 10 : 24), H2, 8); g.clip(); g.fillStyle = NIGHT; g.fillRect(c.x, y2, c.w, H2); star(g, c.x + c.w / 2, y2 + H2 / 2, R, T, .8); g.restore();
        /* 막대마다 그 색의 빛이 세기만큼의 크기로 흘러내려 한데 섞인다 */
        if (!still) v.forEach((q, k) => {
          const z = sqrt(q / t), d = mix(-1.15, 1.15, k / (n - 1)), X = c.x + c.w / 2 + sin(d) * R * .84, Y = y2 + H2 / 2 - cos(d) * R * .84;
          if (z > .16) for (let j = 0; j < 2; j++) {
            const u = (m.t / 2.4 + j / 2 + k * .37) % 1;
            g.save(); g.globalAlpha = min(1, u * 8, (1 - u) * 5); pen.dot(g, mix(x + (k + .5) * bw, X, u), mix(y1 + 2, Y, u), (small ? 2.6 : 5.4) * z, light.css(light.rgb(ev(400 + k * 41)))); g.restore();
          }
        });
        pen.text(g, M.name(T), c.x + c.w / 2, c.y + c.h - (small ? 13 : 21), px, {halo: 0, w: 600});
      });
    },
    /* 화로의 작은 구멍 */
    hole(g, m, r) {
      const {small} = m, px = small ? 13 : 16;
      cut(r, [1, 1], small ? 6 : 14).forEach((c, k) => {
        card(g, c.x, c.y, c.w, c.h);
        const H = c.h - (small ? 34 : 60), bx = c.x + (small ? 8 : 22), by = c.y + (small ? 8 : 20), bw = c.w * (small ? .68 : .64), bh = H - (small ? 6 : 14), rows = small ? 6 : 8, T = 1500, hot = hue(T).join();
        g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.clip();
        g.fillStyle = k ? '#b9643f' : '#a9795c'; g.fillRect(bx, by, bw, bh);
        for (let i = 0; i <= rows; i++) { const y = by + bh * i / rows; pen.line(g, [[bx, y], [bx + bw, y]], 'rgba(255,240,225,.45)', 1.6); for (let j = 0; j < 6; j++) { const x = bx + bw * (j + (i % 2) * .5) / 5; pen.line(g, [[x, y], [x, y + bh / rows]], 'rgba(255,240,225,.45)', 1.6); } }
        g.restore();
        const cx = bx + bw * .46, cy = by + bh * .5, a = bw * .33, b = bh * .34, gap = small ? 6 : 12, col = k ? `rgb(${hot})` : '#100e0d';
        g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.fillStyle = col; g.fill();
        g.fillStyle = col; g.fillRect(cx + a * .9, cy - gap / 2, bx + bw - cx - a * .9 + 1, gap);
        const at = d => [cx + a * cos(d) * .98, cy + b * sin(d) * .98];
        if (!k) {
          /* 들어간 빛이 부딪힐 때마다 옅어진다 */
          const P = [[c.x + c.w - (small ? 6 : 14), cy - (small ? 8 : 16)], [cx + a, cy], at(2.75), at(-.62), at(2.05), at(-1.9), at(.75), at(-2.6)];
          const left = [1, .95, .62, .42, .28, .17, .09], beam = (i, a, q = 1) => pen.line(g, [P[i], [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]], `rgba(255,214,110,${left[i] * a})`, small ? 2.2 : 3.6);
          if (still) left.forEach((_, i) => beam(i, 1));
          else {
            /* 빛 한 줄기가 들어와 벽에서 벽으로 튄다. 부딪힌 자리는 먹은 에너지만큼 잠깐 달아오른다 */
            const long = left.map((_, i) => hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])), all = long.reduce((a, b) => a + b, 0), t = m.t % 8, go = clamp((t - .3) / 4, 0, 1) * all, gone = clamp((8 - t) / .7, 0, 1);
            let at0 = 0;
            left.forEach((a, i) => {
              const q = clamp((go - at0) / long[i], 0, 1), hit = (go - at0 - long[i]) / all * 4;
              beam(i, .22);
              if (q > 0) beam(i, .78 * gone, q);
              if (hit >= 0 && i && i < 6) halo(g, ...P[i + 1], (small ? 9 : 20), '255,120,50', (a - left[i + 1]) * 2.6 * exp(-(go < all ? hit : hit + t - 4.3) * 1.6));
              if (q > 0 && q < 1) { const X = mix(P[i][0], P[i + 1][0], q), Y = mix(P[i][1], P[i + 1][1], q), v = max(.3, a); halo(g, X, Y, small ? 8 : 16, '255,226,140', v); pen.dot(g, X, Y, (small ? 2.6 : 4.4) * sqrt(v), `rgba(255,246,214,${v})`); }
              at0 += long[i];
            });
          }
          pen.arrow(g, P[0][0], P[0][1], mix(P[0][0], P[1][0], small ? .55 : .5), mix(P[0][1], P[1][1], small ? .55 : .5), '#e0a51e', small ? 3 : 4.6);
        } else {
          const s = g.createRadialGradient(cx, cy, 0, cx, cy, a * 1.1); s.addColorStop(0, 'rgba(255,225,150,.55)'); s.addColorStop(1, 'rgba(255,225,150,0)'); g.fillStyle = s; g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.fill();
          const x = bx + bw, L = c.x + c.w - x - (small ? 7 : 16);
          pen.area(g, [[x, cy - gap / 2], [x + L, cy - gap * 1.7], [x + L, cy + gap * 1.7], [x, cy + gap / 2]], `rgba(${hot},.35)`);
          for (const q of [-1, 0, 1]) pen.arrow(g, x + 2, cy + q * gap * .3, x + L * .92, cy + q * gap * 1.4, `rgb(${hot})`, small ? 2.6 : 4.2);
          /* 뜨거운 벽이 낸 빛이 구멍으로 나온다 */
          if (!still) [2.3, 2.75, 3.15, 3.6, 4.05].forEach((d, i) => {
            const u = (m.t / 2.4 + i * .2) % 1, A = at(d), B = [cx + a, cy], q = [-1, 1, 0, 1, -1][i], D = [x + L * .8, cy + q * gap * 1.2], k = u / .62, z = (u - .62) / .38, [X, Y] = k < 1 ? [mix(A[0], B[0], k), mix(A[1], B[1], k)] : z < .3 ? [mix(B[0], x, z / .3), cy + q * gap * .3 * z / .3] : [mix(x, D[0], (z - .3) / .7), mix(cy + q * gap * .3, D[1], (z - .3) / .7)];
            g.save(); g.globalAlpha = min(1, u * 7, (1 - u) * 7); halo(g, X, Y, small ? 6 : 12, '255,244,200', .9); pen.dot(g, X, Y, small ? 2 : 3.6, '#fffbe8'); g.restore();
          });
        }
        if (!small) {
          /* 앞에서 본 구멍 */
          const u = min(c.w * .27, 96), X = c.x + c.w - u - 14, Y = by + 2; pen.box(g, X, Y, u, u, 8, k ? '#c96e45' : '#a9795c'); for (let i = 1; i < 4; i++) pen.line(g, [[X, Y + u * i / 4], [X + u, Y + u * i / 4]], 'rgba(255,240,225,.45)', 1.5);
          if (k) halo(g, X + u / 2, Y + u / 2, u * .5, '255,200,120', .8);
          pen.dot(g, X + u / 2, Y + u / 2, u * .2, k ? '#ffb84e' : '#0c0a0a'); pen.text(g, '앞에서', X + u / 2, Y + u + 14, 14, {halo: 0, c: C.soft});
        }
        pen.text(g, k ? (small ? '달군 구멍' : '달군 구멍: 주위보다 밝아요') : small ? '찬 구멍' : '찬 구멍: 들어간 빛이 못 나와요', c.x + c.w / 2, c.y + c.h - (small ? 16 : 28), px, {halo: 0, w: 600, c: k ? HOT : C.ink});
      });
    },
    /* 어두운 방의 사람과 열화상 카메라 */
    man(g, m, r, on) {
      const {small} = m;
      dark(g, r, () => {
        const x = r.x + r.w * (small ? .34 : .36), z = r.h / 330, y = r.y + r.h, v = still ? 0 : .3 * sin(m.t * 2.6), turn = (a, b) => [98 + (a - 98) * cos(v) - (b + 150) * sin(v), -150 + (a - 98) * sin(v) + (b + 150) * cos(v)], S = (X, Y, s, c) => {   // 손을 흔드는 사람. 카메라 속에서도 똑같이 흔든다
          const el = turn(104, -214), hd = turn(105, -226);
          const oval = (a, b, u, v, q) => { g.beginPath(); g.ellipse(X + a * s, Y + b * s, u * s, v * s, 0, 0, 7); g.fillStyle = c(q); g.fill(); };
          pen.line(g, [[X - 50 * s, Y - 118 * s], [X - 84 * s, Y - 60 * s], [X - 92 * s, Y]], c(.55), 30 * s); pen.line(g, [[X + 50 * s, Y - 118 * s], [X + 98 * s, Y - 150 * s], [X + el[0] * s, Y + el[1] * s]], c(.55), 28 * s); pen.dot(g, X + hd[0] * s, Y + hd[1] * s, 18 * s, c(.8));
          pen.box(g, X - 64 * s, Y - 142 * s, 128 * s, 170 * s, 42 * s, c(.6)); pen.box(g, X - 40 * s, Y - 128 * s, 80 * s, 150 * s, 30 * s, c(.72)); pen.box(g, X - 17 * s, Y - 172 * s, 34 * s, 44 * s, 10 * s, c(.95)); oval(0, -208, 40, 50, .9); oval(0, -196, 26, 30, 1);
        };
        S(x, y, z, q => `rgb(${round(34 + q * 14)},${round(39 + q * 14)},${round(50 + q * 14)})`);
        if (on) {
          /* 열화상: 뜨거운 곳은 노랑, 차가운 곳은 남색 */
          const W = r.w * (small ? .5 : .46), H = r.h * (small ? .7 : .74), X = r.x + r.w - W - (small ? 10 : 34), Y = r.y + r.h * .1, heatc = q => { const P = [[40, 30, 110], [150, 40, 140], [225, 80, 60], [250, 170, 40], [255, 240, 170]], k = clamp(q, 0, .999) * 4, i = floor(k); return `rgb(${P[i].map((v, j) => round(mix(v, P[i + 1][j], k - i))).join()})`; };
          pen.box(g, X - 8, Y - 8, W + 16, H + (small ? 32 : 40), 12, '#4c5661');
          g.save(); g.beginPath(); g.roundRect(X, Y, W, H, 6); g.clip(); g.fillStyle = heatc(.02); g.fillRect(X, Y, W, H); S(X + W * .46, Y + H + 4, H / 290, q => heatc(.25 + q * .72)); g.restore();
          pen.text(g, '9.7 μm 적외선으로 본 모습', X + W / 2, Y + H + (small ? 13 : 16), small ? 13 : 16, {halo: 0, c: '#fff', w: 600});
        } else pen.text(g, '불을 끈 방', r.x + r.w - (small ? 12 : 28), r.y + (small ? 18 : 32), small ? 14 : 18, {al: 'right', halo: 0, c: 'rgba(255,255,255,.8)'});
      });
    },
    /* 빨간 유리로 본 두 별. 맞힌 뒤에는 두 곡선을 세로 한 칸에 10배인 그래프로 견준다 */
    two(g, m, r, on) {
      const {small} = m, [a, c] = on ? cut(r, [.8, 1], small ? 6 : 14) : [r], px = small ? 13 : 16;
      dark(g, a, () => {
        sky(g, a);
        const R = min(a.w * .13, a.h * .18), X = [a.x + a.w * .28, a.x + a.w * .72], y = a.y + a.h * (on ? .28 : .42);
        [3000, 12000].forEach((T, i) => { star(g, X[i], y, R, T); pen.text(g, `${big(T)} K`, X[i], y + R + (small ? 15 : 26), px, {halo: 0, c: '#fff', w: 600}); });
        const gy = a.y + a.h * (on ? .56 : .74), gh = a.h * (on ? .36 : .18);
        pen.box(g, a.x + a.w * .08, gy, a.w * .84, gh, 8, 'rgba(210,40,30,.42)'); g.strokeStyle = 'rgba(255,150,140,.8)'; g.lineWidth = 2; g.setLineDash([]); g.beginPath(); g.roundRect(a.x + a.w * .08, gy, a.w * .84, gh, 8); g.stroke();
        if (on) { pen.dot(g, X[0], gy + gh / 2, R * .8, 'rgba(150,24,18,.9)'); halo(g, X[1], gy + gh / 2, R * 2, '255,90,70', .95); pen.dot(g, X[1], gy + gh / 2, R * .8, '#ff8a78'); } else pen.text(g, '빨간빛만 지나는 유리', a.x + a.w / 2, gy + gh / 2, small ? 14 : 18, {halo: 0, c: '#fff', w: 600});
      });
      if (!on) return;
      card(g, c.x, c.y, c.w, c.h);
      const F = frame(c, small), Xx = L => F.x0 + F.W * (L - 200) / 1300, Y = v => F.y1 - F.H * clamp((log10(max(1e-9, v)) - 1) / 6, 0, 1);
      for (let i = 1; i <= 6; i++) pen.line(g, [[F.x0, F.y1 - F.H * i / 6], [F.x1, F.y1 - F.H * i / 6]], '#ece7e0', 1.2);
      for (const [T, col] of [[3000, HOT], [12000, PEAK]]) { const p = []; for (let L = 200; L <= 1500; L += 10) if (M.spec(L, T) > 10) p.push([Xx(L), Y(M.spec(L, T))]); pen.line(g, p, col, small ? 2.6 : 4); }
      pen.line(g, [[F.x0, F.y0 - 4], [F.x0, F.y1], [F.x1, F.y1]], '#a59a8c', 1.6);
      for (let L = 380; L < 750; L += 5) { g.fillStyle = light.css(light.rgb(ev(L + 2))); g.fillRect(Xx(L), F.y1 + 2, Xx(L + 5) - Xx(L) + .6, small ? 4 : 6); }
      const x = Xx(650), far = M.spec(650, 12000) / M.spec(650, 3000), up = still ? far : far ** key(m.t - (m.mem.t0 || 0), [[0, 0], [.5, 0], [2.6, 1], [6.4, 1], [7.2, 0]]);
      pen.arrow(g, x, Y(M.spec(650, 3000)), x, Y(M.spec(650, 3000) * up), '#d0342a', small ? 3 : 4.6);
      pen.chip(g, up > far * .97 ? '약 300배' : `${round(up)}배`, x + (small ? 6 : 12), (Y(M.spec(650, 3000)) + Y(M.spec(650, 12000))) / 2, px, {al: 'left', c: '#b3261c'});
      pen.text(g, '650', x, F.y1 + (small ? 15 : 20), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, '파장 (nm)', F.x1, F.y1 + (small ? 15 : 20), small ? 13 : 15, {al: 'right', halo: 0, c: PEAK, w: 600});
      pen.text(g, small ? '세로 한 칸에 10배' : '세기 (세로 한 칸에 10배)', c.x + (small ? 8 : 16), c.y + (small ? 13 : 24), small ? 13 : 15, {al: 'left', halo: 0, c: POWT, w: 600});
    },
  };

  /* ══ 2. 에너지 덩어리 ══  여기서부터는 가로축이 모두 진동수(10¹⁴ Hz)다 */
  const FREQ = C.blue, LUMP = C.plum, KT = C.orange, KTT = C.orangeT, RAT = '#46596a', GOT = C.green, FMAX = 12;
  const KICK = [.1, .28, .52, .6, .9, 1.45];
  const X0 = s => M.ratio(s.f, s.T), tintF = f => light.rgb(M.chunk(f));
  const wave = (g, x, y, w, a, n, c, lw) => { const p = []; for (let i = 0; i <= 12 * n; i++) p.push([x + w * i / (12 * n), y - a * sin(PI * i / 12)]); pen.line(g, p, c, lw); };
  /* 100개의 떨림을 계단에 나눠 놓는다: 아래에서부터 몇 개씩인지 */
  const spread = x => { const a = []; let left = 100, sum = 0; for (let n = 0; left > 0 && n < 60; n++) { sum += M.at(x, n) * 100; const k = min(left, round(sum) - (100 - left)); a.push(max(0, k)); left -= max(0, k); } return a; };
  const curveF = (g, m, r, T, o) => {
    const {small} = m, px = small ? 13 : 15, F = frame(r, small), fp = 2.8214 * M.heat(T) / M.chunk(1), top = o.top || M.real(fp, T) * (o.room || 1.75), X = f => F.x0 + F.W * f / FMAX, Y = v => F.y1 - F.H * min(1.02, v / top);
    card(g, r.x, r.y, r.w, r.h);
    /* o.upto: 여기까지만 진하게 그린다(진동수를 올리며 훑는 움직임). o.ghost 는 아직 안 지난 곳의 진하기 */
    const seen = f => (o.upto == null ? 1 : mix(o.ghost, 1, clamp((o.upto - f) / .3, 0, 1)));
    if (o.bars) for (let f = .25; f < FMAX; f += .5) {
      const a = X(f - .25), wd = X(f + .25) - a, yo = Y(M.old(f, T)), yr = mix(yo, Y(M.real(f, T)), o.cut ?? 1);
      g.fillStyle = 'rgba(224,112,28,.14)'; g.fillRect(a + 1, yo, wd - 2, F.y1 - yo);
      g.fillStyle = light.css(tintF(f), f > 3.9 && f < 8 ? .95 : .55); g.fillRect(a + 1, yr, wd - 2, F.y1 - yr);
    } else if (o.fill) {
      for (let f = .05; f < FMAX; f += .1) { const y = Y(M.real(f, T)); g.globalAlpha = seen(f); g.fillStyle = f < 4 ? 'rgba(194,58,43,.13)' : f > 7.9 ? 'rgba(110,80,190,.34)' : light.css(tintF(f)); g.fillRect(X(f - .05), y, X(f + .05) - X(f - .05) + .5, F.y1 - y); }
      g.globalAlpha = 1;
    }
    const line = (fn, c, w, dash, end = FMAX) => { const p = []; for (let f = 0; f <= end + 1e-9; f += .06) { const v = fn(f, T); if (v > top * 1.02) { p.push([X(f), Y(v)]); break; } p.push([X(f), Y(v)]); } pen.line(g, p, c, w, dash); return p.at(-1); };
    if (o.upto != null) {
      g.save(); g.globalAlpha = o.ghost; line(M.old, KT, small ? 2.6 : 4, [9, 6]); line(M.real, C.ink, small ? 2.4 : 3.4); g.restore();
      const e = line(M.old, KT, small ? 2.6 : 4, [9, 6], o.upto); if (e[1] < F.y0 + 6) pen.arrow(g, e[0], e[1] + (small ? 14 : 24), e[0] + (small ? 2 : 4), e[1] - (small ? 4 : 10), KT, small ? 3 : 4.6); else pen.dot(g, ...e, small ? 4 : 6.5, KT);
      const r1 = line(M.real, C.ink, small ? 2.4 : 3.4, null, o.upto); if (o.upto < FMAX - .1) pen.dot(g, ...r1, small ? 4 : 6.5, C.ink);
    } else if (o.old) { const e = line(M.old, KT, small ? 2.6 : 4, [9, 6]); if (e[1] < F.y0 + 6) pen.arrow(g, e[0], e[1] + (small ? 14 : 24), e[0] + (small ? 2 : 4), e[1] - (small ? 4 : 10), KT, small ? 3 : 4.6); o.oldAt = e; }
    if (o.real !== 0 && o.upto == null) line(M.real, C.ink, small ? 2.4 : 3.4, null, o.end);
    pen.line(g, [[F.x0, F.y0 - 4], [F.x0, F.y1], [F.x1, F.y1]], '#a59a8c', 1.6);
    for (let f = 4; f < 7.9; f += .1) { g.fillStyle = light.css(tintF(f)); g.fillRect(X(f), F.y1 + 2, X(f + .1) - X(f) + .6, small ? 4 : 6); }
    for (const t of small ? (r.w < 260 ? [2] : [4]) : r.w < 480 ? [2, 4, 6] : [2, 4, 6, 8]) pen.text(g, `${t}`, X(t), F.y1 + (small ? 15 : 20), px, {halo: 0, c: C.soft});
    pen.text(g, small ? (r.w < 260 ? '10¹⁴ Hz' : '진동수 (10¹⁴ Hz)') : '진동수 (×10¹⁴ Hz)', F.x1, F.y1 + (small ? 15 : 20), px, {al: 'right', halo: 0, c: FREQ, w: 600});
    pen.text(g, '세기', r.x + (small ? 8 : 16), r.y + (small ? 13 : 22), px, {al: 'left', halo: 0, c: C.ink, w: 600});
    if (!small && r.w > 420) for (const [t, f, c] of [['적외선', o.old ? 3.1 : 2, HOT], ['보이는 빛', 5.95, SEE], ['자외선', 10, '#6e50be']]) pen.text(g, t, X(f), r.y + 22, 14, {halo: 0, c, w: 500});
    /* 19세기 이론의 곡선이 그래프를 벗어나는 곳 */
    let fo = 0; while (fo < FMAX && M.old(fo, T) < top * 1.02) fo += .06;
    return {X, Y, F, top, old: [X(fo), Y(M.old(fo, T))]};
  };
  /* 계단과 100개의 떨림. 점은 왼쪽에, 덩어리의 높이는 오른쪽에 둔다 */
  const EV = 3.4;
  const flight = (g, m, r, s, o = {}) => {
    const {small} = m, px = small ? 13 : 15, q = M.chunk(s.f), kT = M.heat(s.T), x = q / kT, avg = M.share(x) * kT, narrow = r.w < 420, y1 = r.y + r.h - (small ? 12 : 24), y0 = r.y + (narrow ? (small ? 60 : 84) : 56), Y = e => y1 - (y1 - y0) * e / EV, x0 = r.x + (small ? 8 : 18), wd = r.w - (small ? 16 : 36), dots = wd * (narrow ? 1 : .74), gapY = (y1 - y0) * q / EV, N = spread(x), col = light.css(tintF(s.f).map(v => round(v * .9))), got = 100 - (N[0] || 0);
    card(g, r.x, r.y, r.w, r.h);
    let dw = small ? 8 : 13;
    const per = d => max(1, floor((dots - 6) / d));
    while (dw > 3.2 && N.some((c, n) => n * q < EV && ceil(c / per(dw)) > 1 && ceil(c / per(dw)) * dw > min(gapY, y1 - Y(kT)) - 3)) dw -= .5;
    const spot = (n, i) => { const k = per(dw); return [x0 + 4 + (i % k + .5) * dw, Y(n * q) - (floor(i / k) + .5) * dw - 2]; };
    /* 벽과 덩어리를 주고받는 떨림들. 하나가 덩어리를 받을 때 다른 하나가 내주므로 칸마다의 개수는 그대로다 */
    const hops = [], busy = new Set();
    if (!still) {
      const P = 2.4, c = floor(m.t / P), u = m.t % P, pairs = [], last = (n, i) => { const k = per(dw), a = i % k; return a < N[n] ? a + k * floor((N[n] - 1 - a) / k) : floor(chance(c, n) * N[n]); };
      const put = (a, b, t0, o) => { const id = [a, b].filter(Boolean).map(z => z.join('/')); if (id.some(z => busy.has(z))) return; const k = clamp((u - t0) / 1.05, 0, 1); if (k <= 0 || k >= 1) { if (b && k >= 1) return; return; } id.forEach(z => busy.add(z)); hops.push({a, b, k, ...o}); if (b) hops.push({a: b, b: a, k, bow: .3}); };
      for (let n = 0; (n + 1) * q <= EV; n++) if (N[n] && N[n + 1]) pairs.push(n);
      for (let j = 0; j < min(3, pairs.length + 1) && pairs.length; j++) { const n = pairs[j ? floor(chance(c, 9 + j) * pairs.length) : 0], i = floor(chance(c, 3 + j) * N[n + 1]); put([n, last(n, i)], [n + 1, i], .1 + j * .6, {bow: 1.8}); }
      if (N[0]) for (let j = 0; j < 5; j++) { const E = -kT * Math.log(1 - .97 * chance(c, 20 + j)), i = floor(chance(c, 40 + j) * N[0]); if (E < q * .86 && E / EV * (y1 - y0) > 4) put([0, last(0, i)], null, .05 + j * .28, {up: E, bow: 0}); }
    }
    for (let n = 0; n * q <= EV; n++) {
      const y = Y(n * q); pen.line(g, [[x0, y], [x0 + wd, y]], n ? 'rgba(160,58,148,.55)' : '#8b8175', n ? (gapY < 10 ? 1.2 : 2.4) : 3);
      for (let i = 0; i < (N[n] || 0); i++) if (!busy.has(n + '/' + i)) pen.dot(g, ...spot(n, i), dw * .41, n ? col : '#b5bcc4');
    }
    for (const {a, b, k, up, bow} of hops) {
      /* 덩어리를 받으면 올라가고 내주면 내려온다. 모자라면 튀어 올랐다가 도로 떨어진다 */
      const [xa, ya] = spot(...a), [xb, yb] = b ? spot(...b) : [xa, ya], e = k * k * (3 - 2 * k), top = b ? 0 : up / EV * (y1 - y0) * 4 * k * (1 - k), n = b ? (k < .5 ? a[0] : b[0]) : a[0];
      pen.dot(g, mix(xa, xb, e) + sin(k * PI) * bow * dw * 1.3, mix(ya, yb, e) - top, dw * .46, n ? col : '#98a2ac');
    }
    pen.line(g, [[x0, Y(kT)], [x0 + wd, Y(kT)]], KT, small ? 2 : 3, [7, 5]);
    if (o.avg) pen.line(g, [[x0, Y(avg)], [x0 + wd, Y(avg)]], GOT, small ? 2.4 : 4);
    if (o.q !== 0 && !narrow) {
      const X = x0 + wd * .88, up = q > EV;
      if (up) { pen.arrow(g, X, Y(0), X, y0 - 4, LUMP, small ? 3 : 4.6); } else if (gapY > 26) pen.span(g, X, Y(0) - 1, X, Y(q) + 1, LUMP, small ? 2.2 : 3.4, small ? 4 : 6);
      if (gapY > 26) pen.chip(g, up ? `첫 칸은 ${num(q, 2)} eV` : `${num(q, 2)} eV`, up ? X - (small ? 7 : 12) : X, up ? y0 + (small ? 14 : 24) : Y(q * .6), px, {al: up ? 'right' : 'center', c: LUMP, W: m.w});
    }
    /* 머리글: 센 수와 두 선의 뜻 */
    const hx = r.x + (small ? 8 : 18), hy = r.y + (small ? 14 : 26);
    pen.text(g, small || narrow ? `100개 중 ${got}개` : `떨림 100개 가운데 덩어리를 가진 것 ${got}개`, hx, hy, px, {al: 'left', halo: 0, w: 600});
    const key = (X, Yk, c, tc, t, d) => { pen.line(g, [[X, Yk], [X + (small ? 16 : 26), Yk]], c, small ? 2.4 : 3.4, d); pen.text(g, t, X + (small ? 20 : 33), Yk, px, {al: 'left', halo: 0, c: tc, w: 600}); };
    if (narrow) { key(hx, hy + (small ? 17 : 26), KT, KTT, `kT ${num(kT, 2)} eV`, [5, 4]); if (o.avg) key(hx, hy + (small ? 33 : 48), GOT, GOT, `평균 ${num(avg, 2)} eV`); } else { const R = r.x + r.w; key(R - (small ? 108 : 172), hy, KT, KTT, `kT ${num(kT, 2)} eV`, [5, 4]); if (o.avg) key(R - (small ? 232 : 344), hy, GOT, GOT, `평균 ${num(avg, 2)} eV`); }
  };
  const lump = {
    k: '덩어리', nick: '에너지 덩어리', s: {f: 4, T: 5800}, b: {f: 4, T: 5800}, act: 'f', cols: '1.05fr 1fr 1fr 1.15fr',
    n: {
      f: {i: 1, at: [0, 0], n: '빛의 진동수', u: '×10¹⁴ Hz', min: .5, max: 12, step: .5, d: 1, x0: 0, c: FREQ},
      T: {i: 1, at: [0, 1], n: '온도', u: 'K', min: 1000, max: 6000, step: 100, x0: 0, c: HOT, fmt: v => big(v)},
      q: {at: [1, 0], n: '덩어리 하나 hf', u: 'eV', d: 2, c: LUMP, f: s => M.chunk(s.f), e: s => `0.414 × ${tint(FREQ, num(s.f, 1))}`},
      k: {at: [1, 1], n: '열이 주는 몫 kT', u: 'eV', d: 2, c: KT, t: KTT, f: s => M.heat(s.T), e: s => `8.62×10⁻⁵ × ${tint(HOT, num(s.T))}`},
      x: {at: [2, .5], n: '덩어리 ÷ 열', u: '배', d: 1, c: RAT, f: X0, tag: () => '', e: s => `${tint(LUMP, num(M.chunk(s.f), 2))} ÷ ${tint(KTT, num(M.heat(s.T), 2))}`},
      r: {at: [3, .5], n: '실제로 받는 몫', u: '%', c: GOT, f: s => M.share(X0(s)) * 100, fmt: v => (v < .05 ? '거의 0' : num(v, v < 9.95 ? 1 : 0)), un: s => (M.share(X0(s)) < .0005 ? '' : '%'), tag: () => '', hi: () => 108, e: () => '고전 이론의 kT와 견준 값'},
    },
    l: [['f', 'q', '진동수에 비례'], ['T', 'k', '온도에 비례'], ['q', 'x'], ['k', 'x'], ['x', 'r', '비쌀수록 못 받아요']],
    steps: [
      {
        k: '예상', h: '진동수가 클수록 빛은<br>끝없이 세질까요?', p: '이번에는 가로가 진동수예요. 오른쪽으로 갈수록 파장이 짧아요. 19세기 이론은 빨리 떨리는 빛일수록 세다고 셈했어요. 태양 같은 5800 K 물체를 재면 어떨까요?',
        s: {f: 4, T: 5800}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['끝없이 세진다', '세지다가 다시 줄어든다', '모두 똑같다'],
        a: {h: '어느 진동수를 넘으면<br>다시 줄어들어요', show: [], ui: {first: 2}, p: ['19세기 이론의 답이에요. 주황 점선이지요. 그런데 잰 값은 검은 선처럼 도로 내려왔어요.', '맞아요. 주황 점선이 19세기 이론, 검은 선이 잰 값이에요. 왼쪽 끝에서만 서로 맞아요.', '진동수마다 세기가 달라요. 주황 점선이 19세기 이론, 검은 선이 잰 값이에요.']},
        go: '이론은 어디서 틀렸을까요?',
      },
      {
        k: '끝없이', h: '빨리 떨리는 빛일수록<br>떨리는 방법이 많아요', p: '화로 안에서 빛은 벽에 꼭 맞게 떨려요. 진동수가 2배, 3배면 방법은 4배, 9배예요. 저마다 똑같이 kT씩 받는다면 에너지의 합이 끝이 없어요. 이 모순을 <b>자외선 파탄</b>이라고 해요.',
        s: {f: 4, T: 5800}, show: ['k'], lit: ['T', 'k'], act: 'T', fix: 1, ui: {modes: 1},
      },
      {
        k: '계단', h: '플랑크는 에너지를<br>덩어리로만 주고받게 했어요', p: '1900년에 나온 생각이에요. 진동수 f인 떨림은 hf의 0배, 1배, 2배만 가질 수 있어요. 진동수가 크면 계단 한 칸이 높아져서, 열이 주는 몫으로는 첫 칸에도 못 올라가요. <b>E = nhf</b>',
        s: {f: 9, T: 5800}, b: {f: 1, T: 5800}, show: ['q', 'k'], lit: ['f', 'q', 'k'], fix: 1, ui: {stairs: 1},
      },
      {
        k: '잔돈', h: '주머니가 가벼우면<br>비싼 물건은 못 사요', p: '주머니에 평균 500원이 든 사람이 100명 있어요. 돈은 열처럼 고르지 않게 나뉘어 있어요. 사탕은 82명이 사지만 시계는 아무도 못 사요. 쪼개 팔지도 않아요. 열이 주는 kT가 가진 돈, 덩어리 hf가 물건값이에요.',
        s: {f: 9, T: 5800}, b: {f: 1, T: 5800}, show: ['q', 'k', 'x'], lit: ['q', 'k', 'x'], fix: 1, ui: {shop: 1},
      },
      {
        k: '빈손', h: ({s}) => { const n = 100 - (spread(X0(s))[0] || 0); return n ? `100개 가운데 ${n}개만<br>덩어리를 받았어요` : '100개가 모두<br>빈손이에요'; }, p: '점 하나가 떨림 하나예요. 회색은 덩어리를 하나도 못 가진 것이에요. 진동수를 올리면 계단이 높아져 빈손이 늘고, 평균 에너지가 kT보다 훨씬 작아져요.',
        s: {f: 3.5, T: 5800}, b: {f: 3.5, T: 5800}, lit: ['f', 'q', 'x', 'r'], fix: ['T'], ui: {dots: 1},
      },
      {
        k: '합치기', h: '방법은 늘고 몫은 줄어서<br>봉우리가 생겨요', p: '옅은 막대는 모두 kT씩 받았을 때, 진한 막대는 덩어리로만 받았을 때예요. 진한 막대가 잰 값과 꼭 맞았어요. 가로가 진동수라서 봉우리의 자리는 파장으로 그린 그래프와 달라요.',
        s: {f: 3.5, T: 5800}, b: {f: 3.5, T: 5800}, fix: 1, ui: {bars: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const x = X0(s), r = M.share(x) * 100; return x < 1 ? `덩어리가 작아서<br>몫의 ${num(r)}%를 받아요` : `덩어리가 열의 ${num(x, 1)}배라서<br>몫의 ${r < .05 ? '0.1%도 못' : num(r, r < 9.95 ? 1 : 0) + '%만'} 받아요`; }, p: '진동수와 온도를 바꿔 보세요. 5년 뒤 아인슈타인은 빛 자체가 덩어리라고 보고 광전 효과를 풀었어요. <b>받는 몫 = x ÷ (eˣ − 1), x = hf/kT</b>',
        s: {f: 6, T: 5800}, b: {f: 3.5, T: 5800}, ui: {both: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '덩어리가 kT의 5배인<br>진동수를 맞춰 보세요', p: '2900 K에서 kT는 0.25 eV예요. 덩어리는 진동수 1×10¹⁴ Hz마다 0.414 eV씩 커져요. 셈한 뒤에 진동수를 맞추세요.',
            s: {f: 1, T: 2900}, b: {f: 1, T: 2900}, show: ['k'], fix: ['T'], ui: {dots: 1, ask: 1}, after: {ask: 0}, btn: '확인', ok: m => abs(m.s.f - 3) < .01,
            yes: '맞았어요.<br>3.0×10¹⁴ Hz예요', yp: '0.25 eV의 5배는 1.25 eV예요. 1.25 ÷ 0.414 = 3.0이지요. 이런 떨림은 100개 가운데 1개쯤만 덩어리를 받아요.',
            no: ({s}) => `덩어리가 ${num(M.chunk(s.f), 2)} eV로 kT의 ${num(X0(s), 1)}배예요. ${s.f < 3 ? '더 커야 해요.' : '너무 커요.'}`,
          },
          {
            h: '온도를 2배로 올리면<br>초록빛 덩어리의 크기는?', p: '3000 K의 전구를 6000 K까지 올렸다고 해요. 진동수가 5.5×10¹⁴ Hz인 초록빛만 봐요.',
            s: {f: 5.5, T: 3000}, b: {f: 5.5, T: 3000}, act: 'T', show: [], fix: 1, ui: {dots: 1}, after: {}, then: m => m.to({T: 6000}), ask: ['2배로 커진다', '그대로다', '절반으로 준다'], ok: 1,
            yes: '맞았어요. 덩어리의<br>크기는 그대로예요', yp: '덩어리 hf는 진동수만으로 정해져요. 온도가 오르면 덩어리를 받는 떨림의 수가 늘어나요. 그래서 빛이 세져요.',
            why: ['커진 것은 열이 주는 몫 kT예요. hf에 온도가 들어 있나요?', '', '덩어리의 크기를 정하는 것은 무엇이었지요?'],
          },
          {
            h: '우주에 가득한 2.725 K의 빛이<br>눈에 안 보이는 까닭은?', p: '빅뱅이 남긴 우주 배경 복사예요. 초록빛 한 덩어리는 2.3 eV예요. 2.725 K의 kT는 8.62×10⁻⁵ × 2.725 eV이고요. 덩어리는 kT의 몇 배일까요?',
            s: {f: 5.5, T: 1000}, b: {f: 5.5, T: 1000}, show: [], lit: [], fix: 1, keep: 1, ui: {cmb: 1}, after: {cmb: 2}, ask: ['약 10배', '약 100배', '약 1만 배'], ok: 2,
            yes: '맞았어요.<br>약 1만 배예요', yp: 'kT는 2.35×10⁻⁴ eV뿐이에요. 2.3을 이것으로 나누면 약 9800배예요. 보이는 빛은 한 덩어리도 못 나와요. 이 빛은 파장이 1 mm쯤인 전파라서 안테나로 받아요.',
            why: ['kT를 먼저 셈해 보세요. 8.62×10⁻⁵에 2.725를 곱해요.', 'kT는 2.35×10⁻⁴ eV예요. 2.3을 이것으로 나누어 보세요.', ''],
          },
        ],
      },
    ],
    knobs(m) {
      if (!m.ui.k) return [];
      const q = cut(area(m), [1.35, 1], m.small ? 6 : 14)[0], F = frame(q, m.small);
      return [{id: 'f', x: F.x0 + F.W * m.s.f / FMAX, y: F.y1, r: 36}];
    },
    enter(m) { m.mem.own = 0; },
    touch(m) { m.mem.own = 1; },
    grab(m) { m.mem.own = 1; },
    pull(m, id, x) { const F = frame(cut(area(m), [1.35, 1], m.small ? 6 : 14)[0], m.small); m.set({f: clamp(round((x - F.x0) / F.W * FMAX * 2) / 2, .5, 12)}, 'f'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, r = area(m), px = small ? 13 : 16;
      room(g, w, h, m);
      if (ui.first) {
        /* 답: 진동수를 올리며 두 곡선을 나란히 긋는다. 다시 시작할 때는 옅게 물러난다 */
        const o = {room: 2.3, old: ui.first > 1, fill: ui.first > 1, end: ui.first > 1 ? FMAX : 1.4}, u = m.t % 8.6;
        if (ui.first > 1 && !still) { o.upto = u > 8.2 ? FMAX : key(m.t, [[0, 1.4], [.5, 1.4], [4.2, 12], [8.6, 12]]); o.ghost = u > 8.2 ? 1 - (u - 8.2) / .4 * .75 : .25; }
        const q = curveF(g, m, r, s.T, o);
        if (ui.first < 2) {
          /* 잰 곳까지는 점이 곡선을 따라오고, 그다음은 세 갈래를 차례로 가리킨다(어느 쪽도 답이 아니다) */
          const x = q.X(1.4), y = q.Y(M.real(1.4, s.T)), v = m.t % 7.2, f = still ? 1.4 : 1.4 * clamp(v / 1.6, 0, 1), now = still || v < 1.8 ? -1 : floor((v - 1.8) / 1.8);
          pen.dot(g, q.X(f), q.Y(M.real(f, s.T)), small ? 5 : 8, C.ink);
          [-.95, -.35, .12].forEach((a, i) => {
            const [A, B] = small ? [14, 54] : [24, 120], z = clamp((v - 1.8 - i * 1.8) / .9, 0, 1), k = still || i === now ? 1 : .45;
            pen.arrow(g, x + cos(a) * A, y + sin(a) * A, x + cos(a) * B, y + sin(a) * B, `rgba(120,130,140,${.55 * k})`, small ? 3 : 5);
            if (i === now) { const L = mix(A * .6, B, z); pen.arrow(g, x + cos(a) * A, y + sin(a) * A, x + cos(a) * max(A + 4, L), y + sin(a) * max(A + 4, L), '#7d8892', small ? 3 : 5); }
          });
          pen.text(g, '?', x + (small ? 86 : 180), y - (small ? 18 : 40), small ? 34 : 60, {halo: 0, c: '#9aa4ad', w: 600});
        } else {
          /* 이름표는 곡선이 거기까지 간 뒤에 단다 */
          const [e] = q.old, at = f => (o.upto == null ? 1 : max(o.ghost < .25 ? 0 : (o.ghost - .25) / .75, clamp((o.upto - f) / .5, 0, 1)));
          for (const [t, a, b, c, f] of [['19세기 이론', e + (small ? 12 : 22), q.F.y0 + (small ? 12 : 20), KTT, 2.4], ['잰 값', q.X(5.4), q.Y(M.real(5.4, s.T)) - (small ? 14 : 24), C.ink, 5.4]]) if (at(f) > .02) { g.save(); g.globalAlpha = at(f); pen.chip(g, t, a, b, px, {al: 'left', c, W: w}); g.restore(); }
        }
      } else if (ui.modes) this.modes(g, m, r);
      else if (ui.stairs) this.stairs(g, m, r);
      else if (ui.shop) this.shop(g, m, r);
      else if (ui.cmb) this.cmb(g, m, r, ui.cmb > 1);
      else if (ui.bars) {
        /* 진한 막대가 모두 kT씩 받은 키에서 덩어리로만 받은 키로 줄어든다 */
        const o = {bars: 1, old: 1, room: 2, cut: still ? 1 : key(m.t, [[0, 0], [.9, 0], [3, 1], [7, 1], [8.2, 0]])}, q = curveF(g, m, r, s.T, o);
        pen.chip(g, small ? '모두 kT씩' : '모두 kT씩 받으면', o.oldAt[0] + (small ? 12 : 24), q.F.y0 + (small ? 12 : 22), px, {al: 'left', c: KTT, W: w});
        g.save(); g.globalAlpha = clamp((o.cut - .8) * 5, 0, 1); pen.chip(g, small ? '덩어리로 받으면' : '덩어리로만 받으면', q.X(small ? 5.2 : 5.6), q.Y(M.real(5.2, s.T)) - (small ? 14 : 24), px, {al: 'left', c: C.ink, W: w}); g.restore();
      } else if (ui.both) {
        const [a, c] = cut(r, [1.35, 1], small ? 6 : 14), q = curveF(g, m, a, s.T, {fill: 1, old: 1, room: 1.9}), x = q.X(s.f), yo = q.Y(M.old(s.f, s.T)), y = mix(yo, q.Y(M.real(s.f, s.T)), still || m.mem.own ? 1 : key(m.t, [[0, 0], [.8, 0], [2.6, 1], [7, 1], [8, 0]]));   // 만지기 전에는 kT 만큼에서 실제 몫으로 줄어드는 것을 보인다
        pen.line(g, [[x, q.F.y1], [x, yo]], 'rgba(224,112,28,.55)', small ? 4 : 7); pen.line(g, [[x, q.F.y1], [x, y]], GOT, small ? 4 : 7); pen.dot(g, x, y, small ? 4.5 : 7, GOT);
        flight(g, m, c, s, {avg: 1});
      } else {
        flight(g, m, r, s, {q: ui.ask ? 0 : 1, avg: !ui.ask});
      }
      for (const k of lump.knobs(m)) pen.knob(g, k.x, k.y, FREQ, 'x', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
    /* 진동수마다 떨리는 방법의 수 */
    modes(g, m, r) {
      const {small} = m, px = small ? 13 : 16;
      card(g, r.x, r.y, r.w, r.h);
      const gap = small ? 9 : 24, u = min((r.w - gap * 4 - (small ? 20 : 90)) / 10, (r.h - (small ? 56 : 104)) / 4), W = u * 10 + gap * 3, base = r.y + r.h - (small ? 26 : 48);
      let x = r.x + (r.w - W - (small ? 0 : 46)) / 2;
      [1, 2, 3, 4].forEach(k => {
        const t = still ? 1 : cos(m.t * 1.7 * k);                       // 진동수가 k배면 k배 빨리 떨린다
        const c = light.css(tintF([3.6, 4.6, 5.8, 8.5][k - 1]).map(v => round(v * .88)));
        for (let i = 0; i < k * k; i++) {
          const X = x + (i % k) * u, Y = base - (floor(i / k) + 1) * u;
          pen.box(g, X + 1.5, Y + 1.5, u - 3, u - 3, small ? 4 : 8, '#fbf6ee'); pen.line(g, [[X + 3, Y + 6], [X + 3, Y + u - 6]], '#c9a27f', small ? 2 : 3.4); pen.line(g, [[X + u - 3, Y + 6], [X + u - 3, Y + u - 6]], '#c9a27f', small ? 2 : 3.4);
          wave(g, X + 4, Y + u * .4, u - 8, u * .2 * t * (i % 2 ? -1 : 1), k, c, small ? 1.5 : 2.6);
          pen.dot(g, X + u / 2, Y + u * .79, small ? 3.4 : u * .1, KT);
        }
        pen.text(g, `${k * k}가지`, x + k * u / 2, base - k * u - (small ? 10 : 17), px, {halo: 0, c: C.ink, w: 600});
        pen.text(g, k === 1 ? '진동수' : `${k}배`, x + k * u / 2, base + (small ? 12 : 22), px, {halo: 0, c: FREQ, w: 600});
        x += k * u + gap;
      });
      if (!small) pen.arrow(g, x - 10, base - u * 3.4, x + 30, base - u * 4, KT, 5);
      const lx = r.x + (small ? 14 : 26), ly = r.y + (small ? 15 : 30); pen.dot(g, lx, ly, small ? 4 : 7, KT); pen.text(g, '하나마다 kT씩', lx + (small ? 9 : 16), ly, px, {al: 'left', halo: 0, c: KTT, w: 600});
    },
    /* 비탈 · 낮은 계단 · 높은 계단. KICK 은 공들이 그때그때 받는 에너지(eV) */
    stairs(g, m, r) {
      const {small, s} = m, px = small ? 13 : 16, kT = M.heat(s.T), E = 4.3, A = [['비탈', '19세기 이론', 0, KT], ['낮은 계단', '적외선', 1, HOT], ['높은 계단', '자외선', 9, '#7a5cc4']];
      cut(r, [1, 1, 1], small ? 6 : 14).forEach((c, i) => {
        const [t, u, f, col] = A[i], y1 = c.y + c.h - (small ? 26 : 46), y0 = c.y + (small ? 40 : 70), Y = e => y1 - (y1 - y0) * e / E, x0 = c.x + (small ? 7 : 16), W = c.w - (small ? 14 : 32), q = M.chunk(f);
        card(g, c.x, c.y, c.w, c.h);
        pen.text(g, t, c.x + c.w / 2, c.y + (small ? 13 : 25), small ? 14 : 18, {halo: 0, w: 600}); pen.text(g, u, c.x + c.w / 2, c.y + (small ? 30 : 50), small ? 13 : 15, {halo: 0, c: col === KT ? KTT : col, w: 600});
        const P = [[x0, y1]], n = f ? floor(E / q) + 1 : 0, R = small ? 4.4 : 8, wd = W / max(1, n);
        if (!f) P.push([x0 + W, Y(E)], [x0 + W, y1]); else { for (let k = 0; k < n; k++) { const a = x0 + W * k / n, b = x0 + W * (k + 1) / n; P.push([a, Y(k * q)], [b, Y(k * q)]); } P.push([x0 + W, y1]); }
        pen.area(g, P, i ? 'rgba(160,58,148,.2)' : 'rgba(224,112,28,.2)'); pen.line(g, P.slice(f ? 1 : 0, -1), i ? LUMP : KT, small ? 2 : 3.2);
        /* 세 그림의 공은 같은 에너지로 튄다. 비탈에서는 받은 만큼의 자리에, 낮은 계단에서는 그 아래 칸에 선다. 높은 계단에서는 첫 칸에 못 미쳐 도로 떨어진다 */
        const list = f && f < 2 ? KICK : KICK.filter((_, j) => j !== 3), cnt = list.length, turn = still ? 0 : floor(m.t / 2.3), z = still ? 0 : m.t % 2.3;
        const rest = c => { const seen = {}, out = []; [...list.keys()].sort((a, b) => list[(a + c * 2) % cnt] - list[(b + c * 2) % cnt]).forEach(j => { const e = list[(j + c * 2) % cnt]; if (!f) { out[j] = [x0 + W * e / E, Y(e)]; return; } const k = f < 2 ? floor(e / q) : 0; seen[k] = (seen[k] || 0) + 1; out[j] = f < 2 ? [x0 + wd * (k + .5), Y(k * q) - (seen[k] - 1) * (small ? 8 : 15)] : [x0 + wd * (.18 + .16 * j), Y(0)]; }); return out; };
        const A0 = rest(turn), A1 = rest(turn + 1);
        list.forEach((_, j) => {
          const k = clamp((z - .9 - j * .06) / 1, 0, 1), v = k * k * (3 - 2 * k), e = list[(j + (turn + 1) * 2) % cnt], up = f > 5 ? Y(0) - Y(e) : (Y(0) - Y(.42)) * (k && f ? 1 : 0);
          pen.ball(g, mix(A0[j][0], A1[j][0], v), mix(A0[j][1], A1[j][1], v) - up * 4 * k * (1 - k) - R, R, col);
        });
        if (f > 5) pen.chip(g, `hf ${num(q, 1)} eV`, x0 + W * .5, Y(q * .58), px, {c: LUMP});
        if (f && f < 5) pen.chip(g, `hf ${num(q, 1)} eV`, x0 + (small ? 0 : 4), Y(2.5), px, {al: 'left', c: LUMP});
        pen.line(g, [[c.x + 3, Y(kT)], [c.x + c.w - 3, Y(kT)]], KT, small ? 2 : 3, [7, 5]);
        pen.text(g, i ? 'kT 0.5 eV' : (small ? 'kT 0.5 eV' : '열이 주는 몫 kT 0.5 eV'), c.x + c.w / 2, c.y + c.h - (small ? 11 : 20), small ? 13 : 15, {halo: 0, c: KTT, w: 600});
      });
    },
    /* 100원짜리 사탕, 1,000원짜리 빵, 5,000원짜리 시계 */
    shop(g, m, r) {
      const {small} = m, px = small ? 13 : 16;
      cut(r, [1, 1, 1], small ? 6 : 14).forEach((c, i) => {
        const won = [100, 1000, 5000][i], n = round(M.have(won / 500) * 100), x = c.x + c.w / 2, hh = c.h * (small ? .36 : .38), y = c.y + hh * .52, z = small ? hh / 105 : hh / 118;
        card(g, c.x, c.y, c.w, c.h);
        pen.area(g, [[c.x + 8, c.y + hh], [c.x + c.w - 8, c.y + hh], [c.x + c.w - 2, c.y + hh + (small ? 7 : 12)], [c.x + 2, c.y + hh + (small ? 7 : 12)]], '#d3a873');
        if (i === 0) { const k = 26 * z; pen.area(g, [[x - k, y], [x - k * 2.1, y - k * .7], [x - k * 2.1, y + k * .7]], '#f0a7b8'); pen.area(g, [[x + k, y], [x + k * 2.1, y - k * .7], [x + k * 2.1, y + k * .7]], '#f0a7b8'); pen.ball(g, x, y, k * 1.12, '#e0567a'); } else if (i === 1) {
          pen.box(g, x - 46 * z, y - 12 * z, 92 * z, 40 * z, 10 * z, '#c98842'); g.beginPath(); g.ellipse(x, y - 8 * z, 52 * z, 27 * z, 0, 0, 7); g.fillStyle = '#dca052'; g.fill(); for (const q of [-24, 0, 24]) pen.line(g, [[x + (q - 6) * z, y - 20 * z], [x + (q + 6) * z, y - 2 * z]], '#b97630', 4 * z);
        } else { for (const q of [-1, 1]) pen.box(g, x - 14 * z, y + (q > 0 ? 24 : -52) * z, 28 * z, 28 * z, 5 * z, '#7a5b3c'); pen.dot(g, x, y, 31 * z, '#d8b04a'); pen.dot(g, x, y, 25 * z, '#fffdf5'); pen.line(g, [[x, y], [x, y - 17 * z]], C.ink, 3 * z); pen.line(g, [[x, y], [x + 11 * z, y + 6 * z]], C.ink, 3 * z); }
        pen.chip(g, `${big(won)}원`, x, c.y + hh + (small ? 16 : 28), small ? 13 : 17, {c: LUMP});
        /* 사람 100명 */
        const y0 = c.y + hh + (small ? 32 : 54), H = c.y + c.h - y0 - (small ? 20 : 42), u = min((c.w - (small ? 10 : 30)) / 10, H / 10.2), X = x - u * 5;
        /* 돈이 많은 사람부터 한 사람씩 사러 온다. 돈이 되면 초록, 모자라면 회색으로 돌아선다 */
        const z8 = m.t % 8.4, come = still ? 110 : 110 * clamp((z8 - .5) / 3.7, 0, 1), fresh = still ? 0 : clamp((z8 - 7.9) / .5, 0, 1), sold = min(n, floor(come));
        const crowd = {};                                               // 색과 진하기가 같은 사람은 한 번에 칠한다
        for (let k = 0; k < 100; k++) {
          const d = come - k, hop = still || d < 0 || d > 9 ? 0 : sin(d / 9 * PI) * u * .3, a = X + (k % 10 + .5) * u, b = y0 + (floor(k / 10) + .45) * u - hop, put = (c, al) => (crowd[c + '|' + al.toFixed(1)] ||= []).push([a, b]);
          if (d < 1 || fresh) put('#e3e8ec', 1);
          if (d > 0) put(k < n ? GOT : hop ? '#8d98a3' : '#c3cad1', min(1, d) * (1 - fresh));
        }
        for (const c of Object.keys(crowd).sort((a, b) => (b[1] === 'e') - (a[1] === 'e'))) {
          const [col, al] = c.split('|');
          g.beginPath();
          for (const [a, b] of crowd[c]) { g.moveTo(a + u * .2, b - u * .16); g.arc(a, b - u * .16, u * .2, 0, 7); g.roundRect(a - u * .27, b + u * .06, u * .54, u * .36, u * .16); }
          g.globalAlpha = +al; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
        }
        pen.text(g, come < 100 && !fresh ? `${sold}명이 사요` : n ? `${n}명이 사요` : '아무도 못 사요', x, c.y + c.h - (small ? 11 : 22), px, {halo: 0, w: 600, c: n ? GOT : C.soft});
      });
    },
    /* 하늘 지도의 얼룩 */
    blots(g, x, y, a, b) {
      g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.clip(); g.fillStyle = '#3d7fc4'; g.fillRect(x - a, y - b, a * 2, b * 2);
      let sd = 4711; const rd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 420; i++) { const u = rd(), v = rd(), q = rd(); g.beginPath(); g.ellipse(x - a + u * a * 2, y - b + v * b * 2, a * (.018 + q * .05), a * (.014 + q * .03), q * 3, 0, 7); g.fillStyle = ['rgba(240,200,70,.6)', 'rgba(60,170,170,.55)', 'rgba(225,110,50,.55)', 'rgba(35,70,170,.6)'][i % 4]; g.fill(); }
    },
    /* 우주 배경 복사: 하늘 지도와 안테나 */
    cmb(g, m, r, on) {
      const {small} = m, px = small ? 13 : 16;
      dark(g, r, () => {
        sky(g, r);
        const x = r.x + r.w * .5, y = r.y + r.h * (small ? .44 : .43), a = min(r.w * .4, r.h * .72), b = a * .5;
        /* 얼룩 420개는 크기가 바뀔 때만 그려 두고 다시 쓴다 */
        const k = min(2, devicePixelRatio || 1);
        if (!this.map || this.map.a !== a || this.map.k !== k) {
          const cv = document.createElement('canvas'), q = cv.getContext('2d');
          cv.width = Math.ceil(a * 2 * k); cv.height = Math.ceil(b * 2 * k); q.scale(k, k); q.translate(a - x, b - y);
          this.map = {a, k, cv, w: cv.width / k, h: cv.height / k}; this.blots(q, x, y, a, b);
        }
        g.drawImage(this.map.cv, x - a, y - b, this.map.w, this.map.h);
        g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.setLineDash([]); g.stroke();
        pen.text(g, '2.725 K의 하늘', x, y, small ? 16 : 26, {halo: 5, hc: 'rgba(20,30,50,.7)', c: '#fff', w: 600});
        pen.text(g, small ? '무늬는 10만분의 1 차이를 과장한 것' : '얼룩은 10만분의 1만큼의 온도 차이를 크게 과장해서 칠했어요', x, r.y + r.h - (small ? 13 : 24), small ? 13 : 15, {halo: 0, c: 'rgba(255,255,255,.75)'});
        if (on) pen.chip(g, '파장 약 1 mm의 전파', x, y + b * (small ? .6 : 1) + (small ? 0 : 30), px, {c: PEAK, W: m.w});
      });
    },
  };
  Flow.add('G4-05', {parts: [heat, lump]});
})();
