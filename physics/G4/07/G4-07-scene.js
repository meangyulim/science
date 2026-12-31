/* G4-07 상보성 원리: 길을 아는 만큼 무늬가 흐려진다. ① 편광으로 길에 표시하기 ② 빛으로 전자를 엿보기.
   줄무늬는 크게 넓혀 그렸다. ②에서 빛의 파장 · 슬릿 간격 · 흐릿한 점은 같은 눈금(nm)으로 그린다. 계산은 G4-07-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, light} = Flow, M = window.G4_07;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot, exp, log} = Math, RAD = PI / 180;
  const LEFT = C.blue, RIGHT = C.orange, RIGHTT = C.orangeT, ERA = C.green, KNOW = '#46596a', CLEAR = C.plum, SUN = '#8a5a00', NIGHT = '#15161d', BEAM = [255, 92, 72];
  const big = v => round(v).toLocaleString('en-US');
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const clock = m => m.t - (m.mem.t0 || 0);
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,50,80,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const room = (g, w, h, m) => {
    pen.fade(g, 0, 0, w, h, '#f3edf7', '#fcfafd');
    const x = m.A.x0; if (!x) return;
    const s = g.createLinearGradient(x - 80, 0, x + 12, 0); s.addColorStop(0, 'rgba(253,252,254,1)'); s.addColorStop(1, 'rgba(253,252,254,0)');
    g.fillStyle = '#fdfcfe'; g.fillRect(0, 0, x - 79, h); g.fillStyle = s; g.fillRect(x - 80, 0, 92, h);
  };
  const area = m => { const {A, w, h, small} = m, x = A.x0 + (small ? 6 : 16), y = A.y0 + (small ? 0 : 12); return {x, y, w: w - (small ? 6 : 26) - x, h: h - (small ? 6 : 16) - y}; };
  const cut = (r, ks, gap) => { const s = ks.reduce((a, b) => a + b, 0), W = r.w - gap * (ks.length - 1); let x = r.x; return ks.map(k => { const q = {x, y: r.y, w: W * k / s, h: r.h}; x += q.w + gap; return q; }); };
  const arc = (g, x, y, r, a0, a1, c, w) => { g.beginPath(); g.arc(x, y, max(0, r), min(a0, a1), max(a0, a1)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash([]); g.stroke(); };
  const up = a => [sin(a * RAD), -cos(a * RAD)];                         // 세로에서 오른쪽으로 기운 각 → 화면 방향
  const both = (g, x, y, a, L, c, w) => { const [u, v] = up(a); pen.arrow(g, x, y, x + u * L, y + v * L, c, w); pen.arrow(g, x, y, x - u * L, y - v * L, c, w); };
  /* 앞에서 본 편광판 */
  const plate = (g, x, y, R, a, c, small, o = {}) => {
    const [u, v] = up(a);
    pen.dot(g, x, y, R, o.bg || 'rgba(214,220,232,.92)');
    g.save(); g.beginPath(); g.arc(x, y, R * .9, 0, 7); g.clip(); for (let q = -R; q <= R; q += R * .24) pen.line(g, [[x - v * q - u * R, y + u * q - v * R], [x - v * q + u * R, y + u * q + v * R]], 'rgba(60,70,95,.3)', small ? 1.1 : 1.8); g.restore();
    arc(g, x, y, R, 0, 7, '#5b6675', small ? 2.4 : 4); both(g, x, y, a, R * .82, c, small ? 2.6 : 4.6);
  };
  /* 편광판을 지난 빛이 흔들리는 모습. 빛의 흔들림은 아주 빨라서 느리게 그린다. k 는 흔들리는 폭 */
  const sway = (g, m, x, y, R, a, k = 1) => {
    if (still) return;
    const [u, v] = up(a), d = R * .68 * k * sin(m.t * 4), X = x + u * d, Y = y + v * d, r = m.small ? 3.6 : 6.4;
    const s = g.createRadialGradient(X, Y, 0, X, Y, r * 2.6); s.addColorStop(0, 'rgba(255,92,60,.75)'); s.addColorStop(1, 'rgba(255,92,60,0)'); g.fillStyle = s; g.beginPath(); g.arc(X, Y, r * 2.6, 0, 7); g.fill();
    pen.dot(g, X, Y, r, '#fff'); pen.dot(g, X, Y, r * .72, '#ff5c48');
  };
  const env = x => { const v = x * PI * .92; return abs(v) < 1e-6 ? 1 : (sin(v) / v) ** 2; };      // 슬릿 폭 때문에 가장자리로 갈수록 어두워진다
  const N = 3.5;                                                         // 화면의 절반에 들어가는 줄의 수
  const beam = (I, c = BEAM) => { const k = clamp(I, 0, 1) ** .62; return `rgb(${c.map((v, i) => round(mix([21, 22, 29][i], v, k))).join()})`; };
  /* 스크린: f(p) 는 위상차 p 에서의 밝기(평균 1). o.film 이 있으면 광자가 하나씩 찍힌 점을 함께 그린다 */
  const RND = Array.from({length: 3}, (_, k) => Float32Array.from({length: 2600}, (_, i) => { const v = sin(i * 12.9898 + k * 78.233 + 3.7) * 43758.5453; return v - floor(v); }));
  const falls = (i, f) => { const u = RND[0][i] * 2 - 1; return RND[2][i] * 2 < f(u * N * 2 * PI) * env(u); };   // i 번째 자리에 광자가 찍히는지: 밝은 곳일수록 잘 찍힌다
  /* 광자가 쌓이는 움직임. a 고른 밝기의 진하기, n 찍힌 몫, d 점의 진하기, t 시각. 값을 만진 뒤에는 다 쌓인 무늬에 새 광자만 더 찍힌다 */
  const film = (m, t = clock(m)) => {
    if (still) return null;
    if (m.mem.own || m.hold) return {a: 1, n: 0, d: 0, t: m.t};
    const u = t % 8.8, out = ease((u - 8.1) / .7);
    return {a: mix(mix(.2, 1, ease((u - 4.4) / 1.6)), .2, out), n: clamp(.05 + .95 * (u / 5) ** 1.5, 0, 1), d: 1 - out, t: m.t};
  };
  const grains = (g, x, y, w, h, f, F, o = {}) => {
    const n0 = o.n || (w > 300 ? 2000 : w > 160 ? 1300 : 800), R = o.dot || (w > 300 ? 1.7 : 1.3), at = i => [x + (RND[0][i] * w), y + 2 + RND[1][i] * (h - 4)];
    if (F.n && F.d > .02) {
      g.globalAlpha = F.d * .9; g.fillStyle = o.p || '#ffc9ba'; g.beginPath();
      for (let i = o.from || 0, e = i + n0 * F.n; i < e; i++) if (falls(i, f)) { const [X, Y] = at(i); g.moveTo(X + R, Y); g.arc(X, Y, R, 0, 7); }
      g.fill();
    }
    /* 방금 찍힌 광자는 잠깐 밝다 */
    for (let c = floor(F.t * 5), j = 0; j < 4; j++) {
      const age = F.t * 5 - (c - j), i0 = ((c - j) * 37 + (o.from || 0)) % 2500; let i = i0; while (i < i0 + 90 && !falls(i, f)) i++;
      if (i >= i0 + 90) continue;
      const [X, Y] = at(i), k = 1 - age / 4; g.globalAlpha = k; pen.dot(g, X, Y, R * (1.6 + k * 1.8), 'rgba(255,190,170,.45)'); pen.dot(g, X, Y, R * 1.35, '#fff');
    }
    g.globalAlpha = 1;
  };
  const strip = (g, x, y, w, h, f, o = {}) => {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, o.r ?? 6); g.clip(); g.fillStyle = NIGHT; g.fillRect(x, y, w, h);
    if (o.film) g.globalAlpha = o.film.a;
    const G = g.createLinearGradient(x, 0, x + w, 0), n = min(200, round(w / 2)); for (let q = 0; q <= n; q++) { const u = q / n * 2 - 1; G.addColorStop(q / n, beam(f(u * N * 2 * PI) * env(u) / 2, o.c)); }
    g.fillStyle = G; g.fillRect(x, y, w, h);
    g.globalAlpha = 1;
    if (o.film) (o.kinds || [{}]).forEach(k => grains(g, x, y, w, h, k.f || f, o.film, k));
    g.restore();
  };
  const curve = (g, x, y, w, h, f, c, lw, o = {}) => {
    const p = []; for (let i = 0; i <= 220; i++) { const u = i / 110 - 1; p.push([x + w * i / 220, y + h - h * f(u * N * 2 * PI) * (o.flat ? 1 : env(u)) / (o.top || 2.05)]); }
    if (o.fill) pen.area(g, [[x, y + h], ...p, [x + w, y + h]], o.fill); pen.line(g, p, c, lw, o.dash); if (o.base !== 0) pen.line(g, [[x, y + h], [x + w, y + h]], '#b8b2c4', 1.5);
  };

  /* ══ 1. 길 표시 ══ */
  const E = [null, 45, -45], er = s => E[round(s.e)], D1 = s => M.know(s.t, er(s)), V1 = s => M.clear(s.t, er(s)), B1 = s => M.pass(s.t, er(s)) * 100;
  /* 저절로 벌어지는 표시의 각. 장면에만 쓴다. 손잡이나 막대를 만진 뒤에는 null 이라 지금 값을 따른다 */
  const swing = m => {
    const {s, ui, mem} = m;
    if (still || mem.own || m.hold || m.task) return null;
    if (ui.guess || ui.clear) return s.t * key(clock(m), [[0, 0], [.8, 0], [3.2, 1], [7.5, 1], [8.5, 0]]);
    return ui.quad ? key(clock(m), [[0, 5], [.5, 5], [2.6, 85], [3.1, 85], [4.6, s.t], [8.2, s.t], [9, 5]]) : null;
  };
  const seen = m => ({...m.s, t: m.mem.a ?? m.s.t});                     // 지금 화면에 그리는 값
  const place = (m, r) => { const k = m.ui.er || round(m.s.e) ? 1 : 0, [a, b, c] = cut(r, k ? [1, .52, 1.25] : [1, .0001, 1.4], m.small ? 5 : 12); return {a, b: k ? b : null, c: k ? c : {...c, x: b.x, w: c.w + c.x - b.x}}; };
  const discs = (m, a) => { const R = min(a.w * .215, a.h * .27); return {R, y: a.y + a.h * .46, xs: [a.x + a.w * .26, a.x + a.w * .74]}; };
  /* 두 슬릿과 그 앞의 편광판 */
  const gate = (g, m, a, t, o = {}) => {
    const {small} = m, {R, y, xs} = discs(m, a), px = small ? 13 : 16;
    card(g, a.x, a.y, a.w, a.h, 12, '#3b4350');
    g.save(); g.beginPath(); g.roundRect(a.x, a.y, a.w, a.h, 12); g.clip();
    for (const x of xs) { const h0 = a.h * .36, w0 = small ? 6 : 12, s = g.createRadialGradient(x, y, 0, x, y, h0 * 1.15); s.addColorStop(0, 'rgba(255,110,84,.5)'); s.addColorStop(1, 'rgba(255,110,84,0)'); g.fillStyle = s; g.fillRect(x - h0, y - h0 * 1.2, h0 * 2, h0 * 2.4); pen.box(g, x - w0 / 2, y - h0, w0, h0 * 2, 2, '#ffd6c9'); }
    g.restore();
    if (!o.bare) { plate(g, xs[0], y, R, 0, LEFT, small); plate(g, xs[1], y, R, t, RIGHT, small); sway(g, m, xs[0], y, R, 0); sway(g, m, xs[1], y, R, t); }
    pen.text(g, '두 슬릿', a.x + a.w / 2, a.y + (small ? 14 : 25), px, {halo: 0, c: '#fff', w: 600});
    pen.text(g, small ? '세로' : '왼쪽 세로', xs[0], a.y + a.h - (small ? 26 : 54), px, {halo: 0, c: '#bcd2ff', w: 600}); pen.text(g, t < .5 ? '세로' : t > 89.5 ? '가로' : `${num(t)}°`, xs[1], a.y + a.h - (small ? 26 : 54), px, {halo: 0, c: '#ffcf9f', w: 600});
    pen.text(g, small ? '밝기는 똑같게' : '두 길의 밝기는 똑같게 맞췄어요', a.x + a.w / 2, a.y + a.h - (small ? 10 : 24), small ? 13 : 14, {halo: 0, c: 'rgba(255,255,255,.72)'});
  };
  /* 스크린과 그 위의 밝기 곡선 */
  const wall = (g, m, c, f, o = {}) => {
    const {small} = m, px = small ? 13 : 16, x = c.x + (small ? 7 : 18), w = c.w - (small ? 14 : 36), y0 = c.y + (small ? 22 : 40), H = c.h - (small ? 30 : 58), hc = H * .44, hs = H - hc - (small ? 5 : 10);
    card(g, c.x, c.y, c.w, c.h);
    pen.text(g, o.t || '스크린', c.x + (small ? 8 : 18), c.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600});
    if (o.v == null && !still) pen.text(g, small ? '흔들림은 느리게 그림' : '빛의 흔들림은 느리게 그렸어요', c.x + c.w - (small ? 8 : 18), c.y + (small ? 13 : 24), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft});
    if (o.ask) { strip(g, x, y0, w, H, () => 0); pen.text(g, '?', x + w / 2, y0 + H / 2, small ? 44 : 84, {halo: 0, c: 'rgba(255,170,150,.9)', w: 600}); return; }
    curve(g, x, y0, w, hc, f, CLEAR, small ? 2.4 : 3.6, {fill: 'rgba(160,58,148,.14)'});
    strip(g, x, y0 + hc + (small ? 5 : 10), w, hs, f, {film: o.film});
    if (o.v != null) pen.chip(g, o.v, c.x + c.w - (small ? 6 : 14), c.y + (small ? 14 : 25), px, {al: 'right', c: CLEAR});
  };
  /* 두 표시를 한 점에 모아 견주는 그림 */
  const dial = (g, m, r, t, o = {}) => {
    const {small} = m, R = min(r.w * .36, r.h * (small ? .36 : .34)), x = r.x + r.w / 2, y = r.y + r.h * (small ? .5 : .5), px = small ? 13 : 16, [u, v] = up(t);
    card(g, r.x, r.y, r.w, r.h);
    pen.dot(g, x, y, R, '#f6f4fa'); arc(g, x, y, R, 0, 7, '#cfcada', small ? 2 : 3);
    if (o.shadow) { const k = R * .94 * cos(t * RAD); pen.line(g, [[x + u * R * .94, y + v * R * .94], [x, y - k]], '#8f8a9e', small ? 1.6 : 2.4, [5, 4]); }
    both(g, x, y, 0, R * .94, LEFT, small ? 4 : 7); both(g, x, y, t, R * .94, RIGHT, small ? 4 : 7);
    if (t > 4) { arc(g, x, y, R * .42, -PI / 2, -PI / 2 + t * RAD, KNOW, small ? 2.4 : 4); const [a, b] = up(t / 2); if (t > 45 || abs(t - m.s.t) < 1) pen.chip(g, `${num(t)}°`, x + a * R * .72, y + b * R * .72, px, {c: KNOW}); }   // 좁게 벌어지며 지나가는 동안에는 숫자를 숨긴다
    if (o.shadow) { const k = R * .94 * cos(t * RAD); pen.line(g, [[x, y], [x, y - k]], CLEAR, small ? 6 : 11); pen.chip(g, num(cos(t * RAD), 2), x - (small ? 9 : 16), y - k * .5, px, {al: 'right', c: CLEAR}); }
    return {x, y, R};
  };
  const mark = {
    k: '길 표시', nick: '길에 표시하기', s: {t: 90, e: 0}, b: {t: 0, e: 0}, act: 't', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      t: {i: 1, at: [0, 0], n: '두 표시 사이의 각', u: '°', min: 0, max: 90, step: 5, c: RIGHT, t: RIGHTT, tag: () => ''},
      e: {i: 1, at: [0, 1], n: '지우개 편광판', opts: ['없음', '45°', '−45°'], c: ERA},
      D: {at: [1, 0], n: '길을 아는 정도 D', d: 2, c: KNOW, f: D1, tag: () => '', hi: () => 1.08, e: s => (er(s) == null ? `sin ${tint(RIGHTT, num(s.t) + '°')}` : '지우개를 지난 빛으로')},
      B: {at: [1, 1], n: '남은 밝기', u: '%', c: '#c99a00', t: SUN, f: B1, tag: () => '', hi: () => 108, e: s => (er(s) == null ? '지우개가 없어요' : '지우개가 나머지를 막아요')},
      V: {at: [2, .5], n: '무늬의 또렷함 V', d: 2, c: CLEAR, f: V1, tag: () => '', hi: () => 1.08, e: s => `√(1 − ${tint(KNOW, num(D1(s), 2))}²)`},
    },
    l: [['t', 'D', '다를수록 잘 알아요'], ['e', 'D'], ['e', 'B'], ['D', 'V', '아는 만큼 흐려져요']],
    steps: [
      {
        k: '예상', h: '슬릿마다 다른 표시를 달면<br>줄무늬는 어떻게 될까요?', p: '두 슬릿을 지난 빛은 겹쳐서 줄무늬를 만들어요. 이제 편광판을 달아 왼쪽 빛은 세로로, 오른쪽 빛은 가로로만 흔들리게 했어요. 스크린에 닿은 광자마다 지나온 길이 표시로 남아요.',
        s: {t: 90, e: 0}, show: [], fix: 1, ui: {bench: 1, ask: 1}, ask: ['그대로다', '조금 흐려진다', '사라진다'],
        a: {h: '빛을 쳐다보지 않았는데도<br>줄무늬가 사라져요', show: [], ui: {bench: 1}, p: ['두 길은 그대로 열려 있지요. 그런데 표시를 다르게 단 것만으로 줄이 모두 없어졌어요. 단추를 눌러 견주어 보세요.', '표시가 조금만 다르면 흐려져요. 직각으로 다르면 줄이 모두 없어져요. 단추를 눌러 견주어 보세요.', '맞아요. 표시를 읽는 사람이 없어도, 길을 알려 줄 표시가 남아 있으면 줄이 생기지 않아요.'], try: [['세로와 가로', {t: 90}], ['둘 다 세로', {t: 0}]], s: {t: 90}},
        go: '표시가 비슷하면요?',
      },
      {
        k: '맞히기', h: ({s}) => `광자 100개 가운데<br>${round(M.guess(M.know(s.t)) * 100)}개의 길을 맞혀요`, p: '흔들리는 방향을 보고 지나온 슬릿을 짚어요. 그냥 찍어도 50개는 맞지요. 나머지 50개 가운데 표시 덕분에 더 맞힌 몫이 길을 아는 정도 D예요. 주황 화살표를 돌려 보세요. <b>D = sin θ</b>',
        s: {t: 30, e: 0}, show: ['D'], lit: ['t', 'D'], fix: ['e'], ui: {guess: 1, k: 1},
      },
      {
        k: '또렷함', h: '같은 방향으로 흔들리는<br>몫만 줄무늬를 만들어요', p: '두 표시가 60° 벌어지면 겹치는 몫은 cos 60° = 0.5예요. 밝은 줄은 1.5, 어두운 줄은 0.5가 돼요. 둘의 차이를 합으로 나눈 값이 또렷함 V예요. (1.5 − 0.5) ÷ (1.5 + 0.5) = 0.5이지요. <b>V = cos θ</b>',
        s: {t: 60, e: 0}, show: ['D', 'V'], lit: ['t', 'V'], fix: ['e'], ui: {clear: 1, k: 1},
      },
      {
        k: '사분원', h: ({s}) => `길을 ${num(D1(s), 2)}만큼 알면<br>또렷함은 ${num(V1(s), 2)}예요`, p: '가로를 길, 세로를 무늬로 하면 점은 늘 반지름 1인 원 위에 있어요. 하나를 얻으면 다른 하나를 내줘야 해요. 가장 좋은 장치일 때이고, 빛이 흐트러지면 원 안쪽으로 들어와요. <b>V² + D² = 1</b>',
        s: {t: 35, e: 0}, show: ['D', 'V'], lit: ['t', 'D', 'V'], fix: ['e'], ui: {quad: 1, k: 1},
      },
      {
        k: '지우개', h: '표시를 지우면<br>줄무늬가 돌아와요', p: '스크린 앞에 45° 편광판을 더 놓으면 세로였던 빛도 가로였던 빛도 모두 45°로만 흔들려요. 지나온 길을 알 수 없게 되자 줄무늬가 돌아와요. 대신 빛의 절반은 판에 막혀요.',
        s: {t: 90, e: 1}, b: {t: 90, e: 0}, act: 'e', lit: ['e', 'D', 'B', 'V'], fix: 1, ui: {bench: 1, er: 1},
      },
      {
        k: '엇갈림', h: '반대로 기울이면<br>밝은 줄과 어두운 줄이 바뀌어요', p: '−45° 판을 지난 무늬는 45° 무늬와 꼭 엇갈려요. 둘을 더하면 줄이 모두 메워져요. 지우개가 없을 때 줄이 안 보인 까닭은 엇갈린 두 무늬가 함께 찍혔기 때문이에요.',
        s: {t: 90, e: 2}, b: {t: 90, e: 0}, act: 'e', lit: ['e', 'B', 'V'], fix: 1, ui: {pair: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const v = V1(s); return `길을 아는 정도 ${num(D1(s), 2)}<br>무늬의 또렷함 ${num(v, 2)}`; }, p: '오른쪽 편광판을 돌리고 지우개도 바꿔 보세요. 줄무늬는 크게 넓혀 그렸어요. 밝기는 지우개가 없을 때의 평균을 1로 봤어요. <b>V² + D² = 1</b>',
        s: {t: 45, e: 0}, b: {t: 0, e: 0}, ui: {bench: 1, er: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '무늬의 또렷함이 0.5가 되게<br>표시를 맞춰 보세요', p: '오른쪽 편광판을 돌려요. 지우개는 없어요. 이때 길을 아는 정도는 얼마일까요?',
            s: {t: 0, e: 0}, b: {t: 0, e: 0}, show: [], fix: ['e'], ui: {bench: 1, k: 1}, after: {bench: 0, quad: 1}, btn: '확인', ok: m => m.s.t === 60,
            yes: '맞았어요. 60°예요', yp: 'cos 60° = 0.5예요. 길을 아는 정도는 √(1 − 0.5²) = 0.87이에요. 무늬가 반쯤 남았는데 길은 100개 가운데 93개나 맞혀요. 둘을 더해서 1이 되는 것은 아니에요.',
            no: ({s}) => `지금은 또렷함이 ${num(V1(s), 2)}예요. ${s.t < 60 ? '더 돌려야 해요.' : '너무 돌렸어요.'}`,
          },
          {
            h: '길을 아는 정도가 0.6이면<br>무늬의 또렷함은 얼마일까요?', p: '표시를 달아 길을 알아보게 했어요. 점은 반지름 1인 원 위에 있어요.',
            s: {t: 0, e: 0}, b: {t: 0, e: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {quad: 2}, after: {quad: 3}, then: m => { m.mem.t0 = m.t; }, ask: ['0.4', '0.64', '0.8'], ok: 2,
            yes: '맞았어요. 0.8이에요', yp: '0.6² = 0.36이니 V² = 0.64, V = 0.8이에요. 세 변이 0.6, 0.8, 1인 직각 삼각형이지요. 길을 조금 알아내는 동안에는 무늬가 별로 흐려지지 않아요.',
            why: ['더해서 1이 된다고 본 값이에요. 원 위에서는 무엇의 합이 1이었지요?', '1 − 0.36까지는 맞았어요. 그 값은 V일까요, V²일까요?', ''],
          },
          {
            h: '표시를 아무도 읽지 않으면<br>줄무늬가 생길까요?', p: '세로와 가로로 표시를 달아 두었어요. 스크린에 닿은 빛의 흔들림 방향을 재는 사람도 기계도 없어요.',
            s: {t: 90, e: 0}, b: {t: 90, e: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {bench: 1, ask: 1}, after: {ask: 0}, then: m => { m.mem.t0 = m.t; }, ask: ['줄무늬가 생긴다', '여전히 줄무늬가 없다', '볼 때만 사라진다'], ok: 1,
            yes: '맞았어요.<br>여전히 줄무늬가 없어요', yp: '사람이 보는지는 상관없어요. 길을 알려 줄 정보가 빛에 남아 있으니 두 물결이 서로 지우지 못해요. 정보를 지울 때만 무늬가 돌아와요.',
            why: ['지우개를 놓기 전에도 표시를 읽은 사람은 없었어요. 그때 스크린은 어땠나요?', '', '표시는 보든 안 보든 빛에 남아 있어요.'],
          },
        ],
      },
    ],
    geoQ(m) { const r = cut(area(m), [1.25, 1], m.small ? 6 : 14)[0], R = min(r.w * (m.small ? .7 : .72), r.h * (m.small ? .74 : .74)); return {r, R, x: r.x + (r.w - R) / 2 + (m.small ? 6 : 14), y: r.y + r.h - (m.small ? 26 : 52)}; },
    dialAt(m) { const r = cut(area(m), [1, m.ui.guess ? 1.2 : 1.45], m.small ? 6 : 14)[0]; return {r, x: r.x + r.w / 2, y: r.y + r.h * .5, R: min(r.w * .36, r.h * (m.small ? .36 : .34))}; },
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0}); },
    touch(m) { m.mem.own = 1; },
    /* 저절로 움직이던 표시를 잡으면 그 각에서 이어서 끈다 */
    grab(m) { const t = clamp(round(seen(m).t / 5) * 5, 0, 90); m.mem.own = 1; if (t !== m.s.t) m.set({t}, 't'); },
    tick(m, e) { const q = m.mem, a = swing(m); q.a = a == null ? m.s.t : q.a == null || abs(a - q.a) < .05 ? a : mix(q.a, a, 1 - exp(-e * 9)); },
    knobs(m) {
      if (!m.ui.k) return [];
      const t = seen(m).t, [u, v] = up(t);
      if (m.ui.quad) { const q = this.geoQ(m); return [{id: 't', x: q.x + q.R * sin(t * RAD), y: q.y - q.R * cos(t * RAD), r: 38}]; }
      if (m.ui.bench) { const d = discs(m, place(m, area(m)).a); return [{id: 't', x: d.xs[1] + u * d.R, y: d.y + v * d.R, r: 34}]; }
      const q = this.dialAt(m); return [{id: 't', x: q.x + u * q.R, y: q.y + v * q.R, r: 38}];
    },
    pull(m, id, x, y) { let c; if (m.ui.quad) { const q = this.geoQ(m); c = [q.x, q.y]; } else if (m.ui.bench) { const d = discs(m, place(m, area(m)).a); c = [d.xs[1], d.y]; } else { const q = this.dialAt(m); c = [q.x, q.y]; } m.set({t: clamp(round(Math.atan2(x - c[0], c[1] - y) / RAD / 5) * 5, 0, 90)}, 't'); },
    draw(g, w, h, m) {
      const {s, ui, small} = m, r = area(m), px = small ? 13 : 16, e = er(s), f = p => M.light(p, s.t, e);
      room(g, w, h, m);
      if (ui.guess) this.guess(g, m, r);
      else if (ui.clear) {
        const z = seen(m), f = p => M.light(p, z.t), [a, c] = cut(r, [1, 1.45], small ? 6 : 14);
        dial(g, m, a, z.t, {shadow: 1}); pen.text(g, '겹치는 몫', a.x + a.w / 2, a.y + (small ? 14 : 26), px, {halo: 0, c: CLEAR, w: 600});
        card(g, c.x, c.y, c.w, c.h);
        const x = c.x + (small ? 30 : 58), wd = c.w - (small ? 40 : 82), y0 = c.y + (small ? 26 : 48), H = c.h * (small ? .52 : .54), v = V1(z), Y = q => y0 + H - H * q / 2.05;
        for (const q of [1, 2]) { pen.line(g, [[x, Y(q)], [x + wd, Y(q)]], '#e9e5f0', 1.3); pen.text(g, `${q}`, x - (small ? 6 : 12), Y(q), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
        curve(g, x, y0, wd, H, f, CLEAR, small ? 2.6 : 4, {fill: 'rgba(160,58,148,.12)', flat: 1});
        pen.line(g, [[x, Y(1 + v)], [x + wd, Y(1 + v)]], '#c0398a', small ? 1.6 : 2.2, [6, 5]); pen.line(g, [[x, Y(1 - v)], [x + wd, Y(1 - v)]], KNOW, small ? 1.6 : 2.2, [6, 5]);
        pen.chip(g, `밝은 줄 ${num(1 + v, 2)}`, x + wd * .5, min(Y(1 + v) - (small ? 5 : 8), Y(1) - (small ? 13 : 18)) + (1 + v > 1.8 ? (small ? 8 : 12) : 0), small ? 13 : 15, {c: '#a32a73'}); pen.chip(g, `어두운 줄 ${num(1 - v, 2)}`, x + wd * .5, max(Y(1 - v) + (small ? 6 : 8), Y(1) + (small ? 13 : 18)) - (1 - v < .2 ? (small ? 12 : 18) : 0), small ? 13 : 15, {c: KNOW});
        g.save(); g.beginPath(); g.rect(x, y0 + H, wd, c.h); g.clip(); strip(g, x, y0 + H + (small ? 8 : 16), wd, c.y + c.h - y0 - H - (small ? 16 : 34), p => f(p)); g.restore();
        pen.text(g, '밝기', c.x + (small ? 8 : 18), c.y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: CLEAR, w: 600});
      } else if (ui.quad) this.quad(g, m, ui.quad);
      else if (ui.pair) this.pair(g, m, r);
      else {
        /* 지우개 단계: 지우개가 내려와 끼워지기 전과 뒤를 견준다. k 는 지우개를 지나는 빛의 몫 */
        const {a, b, c} = place(m, r), slide = !still && ui.er && !ui.k, u = m.t % 9, k = slide ? key(m.t, [[0, 0], [1.5, 0], [2.5, 1], [8.3, 1], [9, 0]]) : 1;
        const F = k < 1 ? p => mix(M.light(p, s.t), f(p), k) : f, hi = F(0), lo = F(PI), roll = still ? null : slide ? {a: u < 2.5 ? 1 - .8 * k : mix(.2, 1, ease((u - 5.4) / 1.3)), n: clamp((u - 2.4) / 3.6, 0, 1) ** 1.3, d: k, t: m.t} : film(m);
        gate(g, m, a, s.t);
        if (b) {
          card(g, b.x, b.y, b.w, b.h);
          const R = min(b.w * .4, b.h * .25), x = b.x + b.w / 2, y = a.y + a.h * .46, none = k => { g.save(); g.globalAlpha = k; g.beginPath(); g.arc(x, y, R, 0, 7); g.setLineDash([6, 6]); g.strokeStyle = '#b9b3c6'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); pen.text(g, '없음', x, y, px, {halo: 0, c: C.soft}); g.restore(); };
          if (e == null) none(1); else {
            if (k < 1) none(max(0, 1 - k * 2));
            g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.globalAlpha = min(1, k * 3); const Y = y - (1 - k) * R * 1.9; plate(g, x, Y, R, e, ERA, small); g.restore();
            if (k > .97) sway(g, m, x, y, R, e, abs(cos(e * RAD)));
          }
          pen.text(g, '지우개', x, b.y + (small ? 14 : 25), px, {halo: k < 1 ? 5 : 0, c: ERA, w: 600});
          pen.text(g, e == null || k < .5 ? '' : `${e < 0 ? '−' : ''}45°`, x, b.y + b.h - (small ? 26 : 54), px, {halo: 0, c: ERA, w: 600}); pen.text(g, e == null || k < .5 ? '100%' : `${num((hi + lo) * 50)}%${small ? '' : ' 지나감'}`, x, b.y + b.h - (small ? 10 : 24), small ? 13 : 15, {halo: 0, c: SUN, w: 600});
        }
        wall(g, m, c, F, {ask: ui.ask, film: roll, v: m.show && !m.show.includes('V') ? null : `V ${num(k < 1 ? abs(hi - lo) / (hi + lo) : V1(s), 2)}`});
      }
      for (const k of mark.knobs(m)) pen.knob(g, k.x, k.y, RIGHT, seen(m).t * RAD, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
    /* 100개의 길 맞히기: 찍어도 맞는 50, 알아서 더 맞힌 몫, 틀린 몫 */
    guess(g, m, r) {
      const {small} = m, s = seen(m), [a, c] = cut(r, [1, 1.2], small ? 6 : 14), px = small ? 13 : 16, D = M.know(s.t), more = round(D * 50);
      dial(g, m, a, s.t); pen.text(g, small ? '두 표시' : '왼쪽 표시와 오른쪽 표시', a.x + a.w / 2, a.y + (small ? 14 : 26), px, {halo: 0, w: 600});
      card(g, c.x, c.y, c.w, c.h);
      const u = min((c.w - (small ? 16 : 60)) / 10, (c.h - (small ? 62 : 118)) / 10), x0 = c.x + (c.w - u * 10) / 2, y0 = c.y + (small ? 10 : 22);
      for (let i = 0; i < 100; i++) {
        const x = x0 + (i % 10 + .5) * u, y = y0 + (floor(i / 10) + .5) * u, R = u * .36;
        if (i < 50) pen.dot(g, x, y, R, '#b9c2cc'); else if (i < 50 + more) pen.dot(g, x, y, R, KNOW); else { arc(g, x, y, R * .86, 0, 7, C.red, small ? 1.6 : 2.4); pen.line(g, [[x - R * .42, y - R * .42], [x + R * .42, y + R * .42]], C.red, small ? 1.4 : 2); pen.line(g, [[x + R * .42, y - R * .42], [x - R * .42, y + R * .42]], C.red, small ? 1.4 : 2); }
      }
      const ly = y0 + u * 10 + (small ? 12 : 24), L = [[small ? '찍은 50' : '찍어도 맞는 50', '#7f8a96', '#b9c2cc'], [small ? `더 ${more}` : `더 맞힌 ${more}`, KNOW, KNOW], [small ? `틀린 ${50 - more}` : `틀린 ${50 - more}`, C.red, C.red]], gap = (c.w - (small ? 14 : 40)) / 3;
      L.forEach(([t, tc, dc], i) => { const x = c.x + (small ? 9 : 24) + gap * i; pen.dot(g, x + 5, ly, small ? 4 : 6, dc); pen.text(g, t, x + (small ? 12 : 18), ly, small ? 13 : 15, {al: 'left', halo: 0, c: tc, w: 600}); });
      pen.text(g, `D = ${more} ÷ 50 = ${num(more / 50, 2)}`, c.x + c.w / 2, ly + (small ? 21 : 40), small ? 14 : 20, {halo: 0, c: KNOW, w: 600});
    },
    quad(g, m, mode) {
      const {small} = m, s = seen(m), q = this.geoQ(m), {r, R, x, y} = q, b = cut(area(m), [1.25, 1], small ? 6 : 14)[1], px = small ? 13 : 16, D = mode > 1 ? (mode > 2 && !still ? .6 * key(clock(m), [[0, 0], [.6, 0], [2.6, 1], [7, 1], [8, 0]]) : .6) : D1(s), V = mode > 1 ? sqrt(1 - D * D) : V1(s), X = x + R * D, Y = y - R * V, on = mode !== 2;
      card(g, r.x, r.y, r.w, r.h);
      pen.area(g, [[x, y], ...Array.from({length: 41}, (_, i) => [x + R * sin(i * PI / 80), y - R * cos(i * PI / 80)])], 'rgba(160,58,148,.06)');
      arc(g, x, y, R, -PI / 2, 0, '#c9c2d8', small ? 3 : 5); pen.line(g, [[x, y - R * 1.08], [x, y], [x + R * 1.1, y]], '#8f8a9e', 1.8);
      if (on) { pen.line(g, [[X, y], [X, Y]], CLEAR, small ? 4 : 7); pen.line(g, [[x, y], [X, y]], KNOW, small ? 4 : 7); pen.line(g, [[x, y], [X, Y]], '#8f8a9e', small ? 1.8 : 2.6, [6, 5]); pen.dot(g, X, Y, small ? 6 : 10, '#fff'); pen.dot(g, X, Y, small ? 4.6 : 7.5, CLEAR); const side = D > .82; pen.chip(g, `V ${num(V, 2)}`, X + (side ? -1 : 1) * (small ? 7 : 13), mix(y, Y, .5), px, {al: side ? 'right' : 'left', c: CLEAR}); } else { pen.line(g, [[x, y], [x + R * .6, y]], KNOW, small ? 4 : 7); pen.line(g, [[X, y], [X, y - R]], '#b9b3c6', small ? 1.6 : 2.4, [6, 5]); pen.text(g, '?', X + (small ? 15 : 28), y - R * .42, small ? 30 : 52, {halo: 0, c: CLEAR, w: 600}); }
      pen.text(g, `D ${num(D, 2)}`, clamp(x + R * D / 2, x + (small ? 24 : 34), x + R), y + (small ? 13 : 23), px, {halo: 4, c: KNOW, w: 600});
      pen.text(g, small ? '무늬 V' : '무늬의 또렷함 V', r.x + (small ? 7 : 16), r.y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: CLEAR, w: 600}); pen.text(g, small ? '길 D' : '길을 아는 정도 D', r.x + r.w - (small ? 7 : 16), y + (small ? 13 : 23), px, {al: 'right', halo: 0, c: KNOW, w: 600});
      /* 오른쪽: 이때의 무늬와 길 맞히기 */
      const H = (b.h - (small ? 6 : 14)) / 2, f = p => 1 + V * cos(p); card(g, b.x, b.y, b.w, H); card(g, b.x, b.y + b.h - H, b.w, H);
      pen.text(g, '스크린', b.x + (small ? 8 : 18), b.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600});
      const sy = b.y + (small ? 24 : 44), sh = H - (small ? 31 : 62); if (on) strip(g, b.x + (small ? 7 : 18), sy, b.w - (small ? 14 : 36), sh, f); else { strip(g, b.x + (small ? 7 : 18), sy, b.w - (small ? 14 : 36), sh, () => 0); pen.text(g, '?', b.x + b.w / 2, sy + sh / 2 + 3, small ? 30 : 50, {halo: 0, c: 'rgba(255,170,150,.9)', w: 600}); }
      const n = round(M.guess(D) * 100), by = b.y + b.h - H; pen.text(g, small ? `길 맞히기 ${n}%` : `길을 맞힌 광자 100개 중 ${n}개`, b.x + (small ? 8 : 18), by + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600});
      const u = min((b.w - (small ? 14 : 36)) / 20, (H - (small ? 28 : 54)) / 5); for (let i = 0; i < 100; i++) { const X1 = b.x + b.w / 2 + (i % 20 - 9.5) * u, Y1 = by + (small ? 22 : 40) + (H - (small ? 27 : 54) - u * 5) / 2 + (floor(i / 20) + .5) * u; pen.dot(g, X1, Y1, u * .36, i < 50 ? '#b9c2cc' : i < n ? KNOW : '#f0b8b0'); }
    },
    /* 45° 와 −45° 의 무늬, 그리고 더한 것 */
    pair(g, m, r) {
      const {small} = m, px = small ? 13 : 16, x0 = r.x + (small ? 70 : 150), wd = r.w - (small ? 80 : 178), H = r.h / 3, roll = film(m);
      card(g, r.x, r.y, r.w, r.h);
      [[45, ERA, '45° 지우개'], [-45, '#b4680c', '−45° 지우개'], [0, C.ink, '둘을 더하면']].forEach(([a, c, t], i) => {
        const y = r.y + H * i + (small ? 6 : 12), h = H - (small ? 9 : 20), f = a ? p => M.light(p, 90, a) : p => M.light(p, 90, 45) + M.light(p, 90, -45), k = small ? .52 : .54;
        if (i) pen.line(g, [[r.x + 12, r.y + H * i], [r.x + r.w - 12, r.y + H * i]], '#e6e2ee', 1.5);
        const cx = r.x + (small ? 35 : 76); if (a) { plate(g, cx, y + h * (small ? .36 : .4), min(small ? 17 : 34, h * .33), a, c, small); pen.text(g, `${a < 0 ? '−' : ''}45°`, cx, y + h * (small ? .88 : .9), px, {halo: 0, c, w: 600}); } else { pen.text(g, small ? '더하면' : '둘을 더하면', cx, y + h * .42, px, {halo: 0, w: 600}); pen.text(g, '줄이 없음', cx, y + h * .42 + (small ? 17 : 26), px, {halo: 0, c: C.soft}); }
        if (!a) { curve(g, x0, y, wd, h * k, p => M.light(p, 90, 45), ERA, small ? 1.4 : 2, {dash: [5, 4]}); curve(g, x0, y, wd, h * k, p => M.light(p, 90, -45), '#b4680c', small ? 1.4 : 2, {dash: [5, 4]}); }
        curve(g, x0, y, wd, h * k, f, c, small ? 2.4 : 3.8, a ? {fill: a > 0 ? 'rgba(31,127,76,.14)' : 'rgba(180,104,12,.14)'} : {});
        /* 광자 하나는 두 판 가운데 하나로만 지나간다. 초록과 주황 점이 아래 스크린에는 함께 찍힌다 */
        const G45 = {f: p => M.light(p, 90, 45), p: '#9af0bd', n: 1200}, G_45 = {f: p => M.light(p, 90, -45), p: '#ffc583', n: 1200, from: 1300};
        strip(g, x0, y + h * k + (small ? 3 : 6), wd, h * (1 - k) - (small ? 3 : 6), f, {r: 4, film: roll, kinds: a > 0 ? [G45] : a ? [G_45] : [G45, G_45]});
      });
    },
  };

  /* ══ 2. 엿보기 ══ */
  const EL = '#e08a1c', KICK = '#b23a2e', ELT = '#8f4e00', PHOS = [150, 240, 205];
  const lamQ = s => M.lam(s.q), hue = L => light.rgb(clamp(1239.84 / L, 1.62, 4.3)), hueT = L => light.dark(clamp(1239.84 / L, 1.62, 3.4)), ratio = s => M.blur(lamQ(s)) / s.d;
  const h1 = (i, k) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - floor(v); };
  const HALF = d => 4 * d / 500;                                          // 화면 절반에 들어가는 줄의 수. 간격이 넓을수록 촘촘하다
  /* 전자가 찍히는 자리. i 번째 후보가 무늬 f 에서 찍히는지 */
  const SEED = [1, 2, 3].map(k => Float32Array.from({length: 2300}, (_, i) => h1(i, k)));
  const lands = (i, f, d) => { const u = SEED[0][i] * 2 - 1; return SEED[2][i] * 2 <= f(u * HALF(d || 500) * 2 * PI) * env(u); };
  const elec = (g, x, y, r, a = 1) => { pen.ball(g, x, y, r, '#f0a13c', a); g.save(); g.globalAlpha *= a; pen.text(g, '−', x, y + r * .05, r * 1.7, {halo: 0, c: '#5c3205', w: 700}); g.restore(); };
  const wavy = (g, x0, y0, x1, y1, wl, amp, c, lw, ph = 0) => {
    const L = hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, p = [], n = max(8, round(L / 1.5));
    for (let i = 0; i <= n; i++) { const u = i / n * L, d = sin(u / wl * 2 * PI - ph) * amp; p.push([x0 + ux * u - uy * d, y0 + uy * u + ux * d]); }
    pen.line(g, p, c, lw);
  };
  /* 전자가 하나씩 찍힌 스크린. dir 1 이면 세로로 긴 스크린. f(p) 는 평균이 1 인 밝기, sh 는 옮겨 간 칸 수 */
  const spray = (g, x, y, w, h, f, o = {}) => {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, o.r ?? 6); g.clip(); g.fillStyle = '#14201f'; g.fillRect(x, y, w, h);
    /* part: 지금까지 찍힌 몫. 막 찍힌 점들은 조금 크다 */
    const n = o.n || 900, R = o.dot || 1.5, n1 = n * (o.part ?? 1);
    g.fillStyle = `rgba(${PHOS.join()},.92)`; g.beginPath();
    for (let i = 0; i < n1; i++) { if (!lands(i, f, o.d)) continue; const u = SEED[0][i], v = SEED[1][i], X = o.dir ? x + 3 + v * (w - 6) : x + u * w, Y = o.dir ? y + u * h : y + 3 + v * (h - 6), r = n1 < n && n1 - i < n * .03 ? R * 1.5 : R; g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); }
    g.fill();
    g.restore();
  };
  /* 슬릿 둘을 같은 눈금(nm)으로 본 모습. k 는 1 nm 의 픽셀 */
  const glow = (g, r, x, W, L, mid) => {
    const c = hue(L), H = min(r.h * .92, W * 1.06), st = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let i = 0; i <= 8; i++) st.addColorStop(i / 8, `rgba(${c.map(v => round(mix(v, 255, .5 * exp(-((i / 2.4) ** 2)))))},${exp(-.693 * (i / 4) ** 2 * 1.0).toFixed(3)})`);
    /* 반지름 1 이 반값 폭(W)이 되게: exp(−ln2·(2ρ/W)²) */
    g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 6); g.clip(); g.translate(x, mid); g.scale(W, H); g.fillStyle = st; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  const rows = (g, m, r, k, o = {}) => {
    const {s, small} = m, L = lamQ(s), W = M.blur(L) * k, cx = r.x + r.w / 2, px = small ? 13 : 15, gap = small ? 18 : 30, H = (r.h - gap * 2) / 2, hide = o.hide;
    [-1, 1].forEach((q, i) => {
      const y = r.y + i * (H + gap) + gap, b = {x: r.x, y, w: r.w, h: H}, x = cx + q * s.d / 2 * k;
      pen.text(g, `${i ? '오른쪽' : '왼쪽'}을 지난 전자`, r.x + 2, y - gap / 2, px, {al: 'left', halo: 0, w: 600});
      pen.box(g, b.x, b.y, b.w, b.h, 6, '#171b28');
      if (!hide) glow(g, b, x, max(W, small ? 5 : 9), L, y + H / 2); else pen.text(g, '?', x, y + H / 2, small ? 24 : 44, {halo: 0, c: '#ffd9a8', w: 600});
      for (const z of [-1, 1]) { const X = cx + z * s.d / 2 * k; pen.line(g, [[X, y + 2], [X, y + H - 2]], 'rgba(255,255,255,.75)', small ? 1.2 : 1.8, [4, 4]); }
      if (o.span && !i && !hide) { const Y = y + H - (small ? 9 : 16); if (W > (small ? 12 : 20)) pen.span(g, max(b.x + 2, x - W / 2), Y, min(b.x + b.w - 2, x + W / 2), Y, '#fff', small ? 1.8 : 2.6, small ? 3 : 5); }
    });
    return {cx, W, H};
  };
  const verdict = s => { const R = ratio(s); return R > 1.02 ? '어느 쪽인지 몰라요' : R > .98 ? '겨우 나뉘어요' : '길이 보여요'; };
  const scope = (g, m, r, o = {}) => {
    const {s, small} = m, px = small ? 13 : 16, p = small ? 7 : 16;
    card(g, r.x, r.y, r.w, r.h);
    if (!small) pen.text(g, '튕긴 빛으로 본 전자', r.x + p, r.y + 25, px, {al: 'left', halo: 0, w: 600});
    const k = (r.w - p * 2) / 2400, b = {x: r.x + p, y: r.y + (small ? 3 : 38), w: r.w - p * 2, h: r.h - (small ? 31 : 90)};
    rows(g, m, b, k, {hide: o.ask});
    if (!o.ask) pen.chip(g, verdict(s), r.x + r.w / 2, r.y + r.h - (small ? 14 : 27), px, {c: ratio(s) > .98 ? KNOW : hueT(lamQ(s))});
  };
  /* 위에서 본 장치: 전자총, 두 슬릿, 슬릿 뒤를 비추는 등, 스크린 */
  const bench = (g, m, r, o = {}) => {
    const {s, small} = m, px = small ? 13 : 15, L = lamQ(s), z = small ? .5 : 1, y = r.y + r.h * .47, X1 = r.x + r.w * .36, sw = small ? 26 : 58, X2 = r.x + r.w - sw - (small ? 7 : 16), G = (24 + s.d * .05) * z * 1.15, top = r.y + (small ? 24 : 42), bot = r.y + r.h - (small ? 26 : 50);
    card(g, r.x, r.y, r.w, r.h);
    g.save(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 12); g.clip();
    /* 빛: 스크린 쪽 아래에서 슬릿 쪽으로 비스듬히 비춘다 */
    const c = hue(L), lx = X1 + (small ? 16 : 34), lamp = [mix(X1, X2, .6), r.y + r.h - (small ? 30 : 62)], la = Math.atan2(y - lamp[1], lx - lamp[0]), ll = hypot(y - lamp[1], lx - lamp[0]);
    if (!o.dark) { g.save(); g.translate(...lamp); g.rotate(la); const cone = g.createLinearGradient(0, 0, ll + 30 * z, 0); cone.addColorStop(0, `rgba(${c},.55)`); cone.addColorStop(1, `rgba(${c},.06)`); pen.area(g, [[0, -10 * z], [ll + 20 * z, -G * .5 - 14 * z], [ll + 20 * z, G * .5 + 14 * z], [0, 10 * z]], cone); g.restore(); }
    /* 두 슬릿에서 퍼지는 물결 */
    g.save(); g.beginPath(); g.rect(X1 + 6 * z, r.y, X2 - X1 - 6 * z, r.h); g.clip(); for (const [q, col] of [[-1, '35,96,196'], [1, '224,112,28']]) for (let i = 1; i < 16; i++) arc(g, X1, y + q * G / 2, (i - (still ? 0 : 1 - (m.t * .5) % 1)) * 26 * z, -PI / 2, PI / 2, `rgba(${col},.17)`, small ? 1.3 : 2); g.restore();
    /* 전자총 */
    pen.box(g, r.x - 8, y - 24 * z, 62 * z + 8, 48 * z, 7 * z, '#5a6877'); pen.box(g, r.x - 8, y - 24 * z, 62 * z + 8, 13 * z, 6 * z, '#7b8998'); pen.box(g, r.x + 60 * z, y - 11 * z, 14 * z, 22 * z, 3 * z, '#37434e');
    pen.line(g, [[r.x + 74 * z, y], [X1, y - G / 2]], 'rgba(224,138,28,.4)', small ? 1.6 : 2.6, [6, 5]); pen.line(g, [[r.x + 74 * z, y], [X1, y + G / 2]], 'rgba(224,138,28,.4)', small ? 1.6 : 2.6, [6, 5]);
    /* 슬릿 판 */
    const hw = 6 * z, op = 7 * z; for (const [a, b] of [[top, y - G / 2 - op], [y - G / 2 + op, y + G / 2 - op], [y + G / 2 + op, bot]]) pen.box(g, X1 - hw, a, hw * 2, b - a, 2, '#3b4350');
    if (!o.dark) light.lamp(g, ...lamp, la, `rgb(${c})`, small ? .5 : .9);
    g.restore();
    /* 스크린 */
    const f = p => M.washed(p, L, s.d);
    if (o.ask) { pen.box(g, X2, top, sw, bot - top, 6, '#14201f'); pen.text(g, '?', X2 + sw / 2, (top + bot) / 2, small ? 26 : 50, {halo: 0, c: '#96f0cd', w: 600}); } else {
      /* 점이 하나씩 쌓인다. 만진 뒤에는 다 쌓인 무늬를 보인다 */
      const part = still || m.mem.own ? 1 : clamp(.06 + .94 * (clock(m) / 7.5) ** 1.4, 0, 1);
      spray(g, X2, top, sw, bot - top, o.dark ? p => 1 + cos(p) : f, {dir: 1, d: s.d, n: small ? 700 : 1500, dot: small ? .9 : 1.5, part});
      if (part < 1) pen.text(g, '빨리 감기', r.x + r.w - (small ? 2 : 12), bot + (small ? 15 : 18), small ? 13 : 14, {al: 'right', halo: 3, c: C.soft});
    }
    /* 날아가는 전자와 튕긴 빛 */
    const T = 2.6, i = floor(m.t / T), u = still ? .62 : (m.t % T) / T, side = h1(i, 5) < .5 ? -1 : 1, spot = still || o.ask ? null : [...Array(80).keys()].map(j => (i * 83 + j) % 1500).find(j => lands(j, f, s.d)), land = spot == null ? y + (h1(i, 6) - .5) * (bot - top) * .5 : top + SEED[0][spot] * (bot - top), hit = [lx, mix(y + side * G / 2, land, (lx - X1) / (X2 - X1))];
    const pos = u < .3 ? [mix(r.x + 74 * z, X1, u / .3), mix(y, y + side * G / 2, u / .3)] : [mix(X1, X2, (u - .3) / .55), mix(y + side * G / 2, land, clamp((u - .3) / .55, 0, 1))];
    if (u < .85) elec(g, ...pos, small ? 5.5 : 10);
    /* 닿은 자리에 점 하나가 찍힌다 */
    if (spot != null && u >= .85) { const k = (1 - u) / .15; pen.dot(g, X2 + 3 + SEED[1][spot] * (sw - 6), land, (small ? 2 : 3.4) * (1 + k), `rgba(${PHOS.join()},${.35 * k})`); pen.dot(g, X2 + 3 + SEED[1][spot] * (sw - 6), land, small ? 1.6 : 2.8, '#e9fff6'); }
    if (!o.dark && u > .42 && u < .95) { const k = (u - .42) * (small ? 150 : 330), a = -2.6 + h1(i, 7) * 1.4; light.packet(g, hit[0] + cos(a) * k, hit[1] + sin(a) * k, a, clamp(1239.84 / L, 1.62, 4.3), m.t, small); }
    pen.text(g, '전자총', r.x + (small ? 6 : 14), y + (small ? 21 : 42), px, {al: 'left', c: ELT, w: 600}); if (!small) pen.text(g, '두 슬릿', X1, top - 15, px, {halo: 0, w: 600}); pen.text(g, '스크린', X2 + sw / 2 - (small ? 4 : 0), top - (small ? 11 : 15), px, {halo: 0, w: 600});
    if (!o.dark) pen.text(g, small ? `${big(L)} nm` : `비춘 빛 ${big(L)} nm`, small ? r.x + 6 : lamp[0] - 60, r.y + r.h - (small ? 12 : 23), px, {al: small ? 'left' : 'right', halo: 3, c: hueT(L), w: 600});
  };
  const peek = {
    k: '엿보기', nick: '빛으로 엿보기', s: {q: 5, d: 500}, b: {q: 5, d: 500}, act: 'q', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      q: {i: 1, at: [0, 0], n: '비춘 빛의 파장', u: 'nm', min: 0, max: 13, step: 1, c: '#c99a00', t: SUN, fmt: v => big(M.lam(v)), tag: () => ''},
      d: {i: 1, at: [0, 1], n: '슬릿 간격', u: 'nm', min: 200, max: 1000, step: 100, c: C.blue, fmt: big, tag: () => ''},
      P: {at: [1, 0], n: '전자가 받는 충격', u: '×10⁻²⁷ kg·m/s', d: 2, c: KICK, f: s => M.kick(lamQ(s)), tag: () => '', e: s => `h ÷ ${tint(SUN, big(lamQ(s)) + ' nm')}`, hi: () => 7},
      R: {at: [1, 1], n: '흐릿한 폭 ÷ 간격', u: '배', d: 2, c: KNOW, f: ratio, tag: () => '', e: s => `${tint(SUN, big(M.blur(lamQ(s))))} ÷ ${tint(C.blueT || C.blue, big(s.d))}`, hi: s => M.blur(6000) / s.d},
      V: {at: [2, .5], n: '무늬의 또렷함 V', d: 2, c: CLEAR, f: s => M.peekV(lamQ(s), s.d), tag: () => '', e: () => '밀린 무늬를 모두 더한 값', hi: () => 1.08},
    },
    l: [['q', 'P', '짧을수록 세요'], ['q', 'R'], ['d', 'R'], ['P', 'V'], ['R', 'V', '흐릿해야 남아요']],
    steps: [
      {
        k: '예상', h: '긴 파장의 빛으로 살살 비추면<br>길도 무늬도 볼 수 있을까요?', p: '전자는 하나씩 날아가 점을 찍고, 점이 쌓이면 줄무늬가 돼요. 슬릿 뒤를 빛으로 비추면 전자에 튕긴 빛을 보고 길을 알 수 있어요. 파장이 긴 빛은 전자를 약하게 밀어요.',
        s: {q: 11, d: 500}, show: [], fix: 1, ui: {bench: 1, ask: 1}, ask: ['둘 다 볼 수 있다', '무늬만 남는다', '길만 보인다'],
        a: {h: '무늬는 남지만<br>길이 보이지 않아요', show: [], ui: {bench: 1}, p: ['무늬는 남아요. 그런데 전자가 있던 곳이 넓고 흐릿하게 보여서 어느 슬릿인지 알 수 없어요.', '맞아요. 약하게 미는 빛은 흐릿하게 보여 줘요. 전자가 어느 슬릿에 있었는지 알 수 없어요.', '반대예요. 파장이 긴 빛은 전자를 약하게 밀어 무늬를 남기지만, 전자가 있던 곳은 흐릿하게 보여요.'], try: [['긴 파장', {q: 11}], ['짧은 파장', {q: 1}]], s: {q: 11}},
        go: '왜 흐릿할까요?',
      },
      {
        k: '흐릿함', h: ({s}) => `전자가 있던 곳이<br>${big(M.blur(lamQ(s)))} nm 폭으로 번져 보여요`, p: '현미경으로 봐도 빛의 물결이 겹쳐서 점이 번져요. 가장 좋은 현미경에서도 번진 폭은 파장의 절반쯤이에요. 이 폭이 슬릿 간격보다 넓으면 두 자리를 가릴 수 없어요.',
        s: {q: 5, d: 500}, show: ['R'], lit: ['q', 'R'], fix: ['d'], ui: {look: 1},
      },
      {
        k: '충격', h: ({s}) => `${big(lamQ(s))} nm 빛에 맞으면<br>무늬가 ${num(s.d / lamQ(s), s.d / lamQ(s) < .1 ? 2 : 1)}칸까지 밀려요`, p: '광자의 운동량은 h/λ예요. 파장이 짧을수록 전자를 세게 밀어요. 옆으로 밀린 전자가 찍는 무늬는 통째로 옆으로 옮겨 가요. 꺾인 각은 크게 그렸어요.',
        s: {q: 6, d: 500}, b: {q: 6, d: 500}, show: ['P'], lit: ['q', 'P'], fix: ['d'], ui: {bump: 1},
      },
      {
        k: '밀린 무늬', h: ({s}) => (M.peekV(lamQ(s), s.d) < .2 ? '저마다 다르게 밀린 무늬를<br>더하면 줄이 메워져요' : '조금씩만 밀리면<br>더해도 줄이 남아요'), p: '광자는 아무 방향으로나 튕겨서 전자마다 다르게 밀려요. 전자 하나하나에는 무늬가 있어도, 밀린 자리가 제각각이라 모으면 흐려져요. 모두 똑같이 밀린 몫은 빼고 그렸어요.',
        s: {q: 8, d: 500}, show: ['P', 'V'], lit: ['q', 'P', 'V'], fix: ['d'], ui: {pile: 1},
      },
      {
        k: '같은 때', h: ({s}) => (ratio(s) > 1.02 ? '길을 가릴 수 없는 동안에는<br>무늬가 남아 있어요' : ratio(s) > .98 ? '길이 겨우 보이는 바로 그때<br>무늬가 사라져요' : '길이 또렷이 보이면<br>무늬는 거의 남지 않아요'), p: '흐릿한 폭이 슬릿 간격과 같아지는 곳에서 또렷함이 0이 돼요. 1995년에 원자로 잰 실험에서도 두 길의 간격이 파장의 절반쯤일 때 무늬가 사라졌어요. 점을 끌어 보세요.',
        s: {q: 8, d: 500}, lit: ['q', 'R', 'V'], fix: ['d'], ui: {when: 1, k: 1},
      },
      {
        k: '새는 정보', h: '밀어서가 아니라<br>길의 정보가 새어 나가서예요', p: '편광 표시는 빛을 밀지 않았는데도 무늬를 지웠어요. 2004년 실험에서는 뜨겁게 달군 C₇₀ 분자가 스스로 낸 빛 때문에 무늬가 흐려졌어요. 그 빛을 본 사람은 없지만, 길의 정보가 빛에 실려 나갔어요.',
        s: {q: 5, d: 500}, show: [], lit: [], fix: 1, ui: {leak: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (ratio(s) > 1.02 ? `길은 보이지 않고<br>무늬는 ${num(M.peekV(lamQ(s), s.d), 2)}만큼 남아요` : `길이 보이고<br>무늬의 또렷함은 ${num(M.peekV(lamQ(s), s.d), 2)}예요`), p: '빛의 파장과 슬릿 간격을 바꿔 보세요. 두 모습은 함께 볼 수 없지만 둘 다 있어야 온전해요. 이것이 보어의 <b>상보성 원리</b>예요. 보어는 자기 문장(紋章)에 「맞서는 것은 서로를 채운다」고 새겼어요.',
        s: {q: 9, d: 400}, b: {q: 5, d: 500}, ui: {bench: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '간격이 300 nm인 두 슬릿을<br>겨우 가려내는 파장을 찾으세요', p: '번진 폭이 슬릿 간격과 똑같아지게 맞춰 보세요.',
            s: {q: 11, d: 300}, b: {q: 11, d: 300}, show: [], fix: ['d'], ui: {look: 2}, after: {look: 0, when: 1}, then: m => { m.mem.own = 0; m.mem.t0 = m.t; }, btn: '확인', ok: m => M.lam(m.s.q) === 600,
            yes: '맞았어요. 600 nm예요', yp: '번진 폭은 파장의 절반이니 600 ÷ 2 = 300 nm예요. 이보다 긴 빛으로는 길을 가릴 수 없고, 바로 이 파장에서 무늬도 사라져요.',
            no: ({s}) => `지금 번진 폭은 ${big(M.blur(lamQ(s)))} nm예요. ${lamQ(s) > 600 ? '파장을 더 줄여야 해요.' : '파장을 더 늘려야 해요.'}`,
          },
          {
            h: '빛을 아주 어둡게 하면<br>길도 무늬도 볼 수 있을까요?', p: '파장 300 nm인 빛을 어둡게 해서 광자의 수만 줄였어요. 광자를 만나지 못하고 지나가는 전자가 많아져요.',
            s: {q: 3, d: 500}, b: {q: 3, d: 500}, show: [], lit: [], fix: 1, keep: 1, ui: {dim: 1}, after: {dim: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['둘 다 볼 수 있다', '길이 보인 전자는 무늬가 없다', '무늬가 모두 사라진다'], ok: 1,
            yes: '맞았어요. 길이 보인<br>전자들은 무늬가 없어요', yp: '어두운 빛은 광자의 수가 적을 뿐, 광자 하나가 미는 세기는 그대로예요. 맞은 전자는 길이 보이고 무늬가 없어요. 맞지 않은 전자는 무늬를 만들지만 길을 몰라요.',
            why: ['광자 하나하나가 전자를 미는 세기는 무엇이 정했나요? 밝기일까요, 파장일까요?', '', '광자를 만나지 못한 전자도 있어요. 그 전자들은 어떤 무늬를 만들까요?'],
          },
          {
            h: '파장을 600 nm에서 200 nm로<br>줄이면 충격은 얼마가 될까요?', p: '600 nm 빛에 맞은 전자의 충격은 1.1×10⁻²⁷ kg·m/s예요. 충격은 광자의 운동량 h/λ만큼이에요.',
            s: {q: 6, d: 500}, b: {q: 6, d: 500}, show: [], fix: 1, ui: {bump: 1, hush: 1}, after: {hush: 0}, then: m => m.to({q: 2}), ask: ['0.37×10⁻²⁷ kg·m/s', '1.1×10⁻²⁷ kg·m/s', '3.3×10⁻²⁷ kg·m/s'], ok: 2,
            yes: '맞았어요.<br>3.3×10⁻²⁷ kg·m/s예요', yp: '파장이 3분의 1이면 운동량은 3배예요. 1.1 × 3 = 3.3이지요. 자세히 보려고 파장을 줄일수록 전자를 세게 밀게 돼요.',
            why: ['파장이 짧아지면 광자의 운동량은 커질까요, 작아질까요?', '충격은 파장에 따라 달라졌어요. 충격 단계에서 파장을 줄였을 때를 떠올려 보세요.', ''],
          },
        ],
      },
    ],
    frame(m) { const r = cut(area(m), [1.35, 1], m.small ? 6 : 14)[0], {small} = m; return {r, x0: r.x + (small ? 32 : 58), x1: r.x + r.w - (small ? 12 : 26), y0: r.y + (small ? 28 : 52), y1: r.y + r.h - (small ? 34 : 54), lo: .085, hi: 11}; },
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0}); },
    /* 값을 바꾸면 바꾼 뒤의 모습부터 보인다 */
    touch(m) { m.mem.own = 1; m.mem.t0 = m.t - 3.6; },
    grab(m) { const q = round(this.look1(m, 1).q); m.mem.own = 1; if (q !== m.s.q) m.set({q}, 'q'); },
    /* 「같은 때」에서 그리는 값: 긴 파장에서 이 단계의 파장까지 천천히 줄어든다. 점이나 막대를 만지면 그 값을 따른다 */
    look1(m, held) { return still || m.mem.own || m.hold && !held || !m.ui.when ? m.s : {...m.s, q: key(clock(m), [[0, 12], [.7, 12], [3.8, m.s.q], [7.8, m.s.q], [9, 12]])}; },
    knobs(m) { if (!m.ui.k) return []; const F = this.frame(m), s = this.look1(m); return [{id: 'q', x: mix(F.x0, F.x1, log(ratio(s) / F.lo) / log(F.hi / F.lo)), y: mix(F.y1, F.y0, M.peekV(lamQ(s), s.d)), r: 40}]; },
    pull(m, id, x) { const F = this.frame(m), L = exp(log(F.lo) + (x - F.x0) / (F.x1 - F.x0) * log(F.hi / F.lo)) * 2 * m.s.d; let b = 0; M.LAM.forEach((v, i) => { if (abs(log(v / L)) < abs(log(M.LAM[b] / L))) b = i; }); m.set({q: b}, 'q'); },
    draw(g, w, h, m) {
      const {ui, small} = m, r = area(m);
      room(g, w, h, m);
      if (ui.look) this.look(g, m, r); else if (ui.bump) this.bump(g, m, r); else if (ui.pile) this.pile(g, m, r); else if (ui.when) this.when(g, m, r); else if (ui.leak) this.leak(g, m, r); else if (ui.dim) this.dim(g, m, r);
      else { const [a, b] = cut(r, [1.45, 1], small ? 6 : 14); bench(g, m, a, {ask: ui.ask}); scope(g, m, b, {ask: ui.ask}); }
      for (const k of this.knobs(m)) pen.knob(g, k.x, k.y, CLEAR, 0, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
    /* 물결의 파장, 번진 폭, 슬릿 간격을 같은 눈금으로 */
    look(g, m, r) {
      const {s, small} = m, px = small ? 13 : 16, p = small ? 9 : 24, k = (r.w - p * 2) / 2600, L = lamQ(s), W = M.blur(L) * k, cx = r.x + r.w / 2, wy = r.y + (small ? 34 : 60), a = min(small ? 11 : 20, L * k * .3);
      card(g, r.x, r.y, r.w, r.h);
      g.save(); g.beginPath(); g.rect(r.x + p, r.y, r.w - p * 2, r.h); g.clip(); wavy(g, r.x + p, wy, r.x + r.w - p, wy, L * k, a, `rgb(${hue(L)})`, L * k < 20 ? 1.3 : small ? 2.4 : 3.8, still ? 0 : m.t * 2); g.restore();
      pen.text(g, `빛의 파장 ${big(L)} nm`, r.x + p, r.y + (small ? 12 : 24), px, {al: 'left', c: hueT(L), w: 600});
      const b = {x: r.x + p, y: wy + (small ? 15 : 28), w: r.w - p * 2, h: r.y + r.h - wy - (small ? 40 : 84)};
      rows(g, m, b, k, {span: 1});
      pen.text(g, `번진 폭 ${big(M.blur(L))} nm`, b.x + b.w - 2, b.y + (small ? 9 : 15), px, {al: 'right', halo: 0, c: KNOW, w: 600});
      const y = r.y + r.h - (small ? 13 : 28), X = s.d / 2 * k; pen.span(g, cx - X, y, cx + X, y, C.blue, small ? 2.2 : 3.2, small ? 4 : 6); pen.text(g, `슬릿 간격 ${big(s.d)} nm`, cx + X + (small ? 7 : 14), y, px, {al: 'left', halo: 0, c: C.blue, w: 600});
      if (m.ui.look < 2) pen.text(g, verdict(s), r.x + p, y, px, {al: 'left', halo: 0, w: 600}); else if (!small) pen.text(g, '눈에 안 보이는 빛에도 색을 입혔어요', r.x + p, y, 14, {al: 'left', halo: 0, c: C.soft});
    },
    /* 광자 하나가 전자를 옆으로 민다 */
    bump(g, m, r) {
      const {s, ui, small} = m, px = small ? 13 : 16, [a, b] = cut(r, [1, 1.2], small ? 6 : 14), L = lamQ(s), c = hue(L), P = M.kick(L), z = small ? .5 : 1, hit = [a.x + a.w * .42, a.y + a.h * .54], T = 5.4, v0 = m.t % T, t = still ? .8 : v0 < 1.4 ? v0 / 1.4 * .4 : .4 + (v0 - 1.4) / 1.8 * .5, u = clamp((t - .4) / .5, 0, 1), go = still ? u : max(0, (t - .4) / .5), far = a.w * .5, slope = clamp(P * .16, .012, 1.1);
      card(g, a.x, a.y, a.w, a.h);
      g.save(); g.beginPath(); g.roundRect(a.x, a.y, a.w, a.h, 12); g.clip();
      for (const q of [[-1, a.y - 5, hit[1] - 26 * z], [1, hit[1] + 26 * z, a.y + a.h + 5]]) pen.box(g, a.x + a.w * .13 - 6 * z, q[1], 12 * z, q[2] - q[1], 2, '#3b4350');
      pen.line(g, [[a.x, hit[1]], [a.x + a.w, hit[1]]], '#b9b3c6', small ? 1.6 : 2.4, [6, 6]); pen.line(g, [hit, [hit[0] + far, hit[1] - far * slope]], 'rgba(224,138,28,.65)', small ? 2 : 3.4, [7, 5]);
      const wl = clamp(L * (small ? .028 : .055), 3, 60), q = clamp(t / .4, 0, 1), am = small ? 5 : 10, lw = small ? 2 : 3.4, inn = mix(a.x + a.w + 20 * z, hit[0] + 16 * z, still ? .9 : q), ln = 90 * z;
      /* 들어오는 빛은 스크린 쪽에서 곧장, 나가는 빛은 아래로. 그만큼 전자는 위로 밀린다 */
      wavy(g, inn + ln, hit[1], inn, hit[1], wl, am, t < .4 && !still ? `rgb(${c})` : `rgba(${c},.22)`, lw, m.t * 6);
      if (t >= .4 || still) { const y3 = hit[1] + 18 * z + u * a.h * .1; wavy(g, hit[0], y3, hit[0], y3 + ln, wl, am, `rgb(${c})`, lw, m.t * 6); pen.area(g, [[hit[0] - 8 * z, y3 + ln], [hit[0] + 8 * z, y3 + ln], [hit[0], y3 + ln + 16 * z]], `rgb(${c})`); }
      const e = t < .4 && !still ? [mix(a.x, hit[0], q), hit[1]] : [hit[0] + far * go, hit[1] - far * slope * go]; elec(g, ...e, small ? 6.5 : 12);
      g.restore();
      const len = P * (small ? 11 : 22); g.save(); if (t < .4 && !still) g.globalAlpha = .22; pen.arrow(g, hit[0], hit[1] - 3, hit[0], hit[1] - 3 - len, KICK, small ? 3.6 : 6); g.restore();   // 맞기 전에는 옅게
      pen.text(g, small ? '충격' : '미는 충격', hit[0] - (small ? 7 : 14), hit[1] - max(len * .6, small ? 14 : 26), px, {al: 'right', c: KICK, w: 600});
      pen.text(g, small ? '튕긴 빛' : `튕겨 나가는 빛 ${big(L)} nm`, hit[0] + (small ? 11 : 22), hit[1] + a.h * .25, px, {al: 'left', c: hueT(L), w: 600});
      pen.text(g, small ? '슬릿' : '슬릿 하나', a.x + a.w * .13 + 12 * z, a.y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: C.soft});
      /* 옮겨 간 무늬 */
      card(g, b.x, b.y, b.w, b.h);
      const x = b.x + (small ? 8 : 20), wd = b.w - (small ? 16 : 40), H = (b.h - (small ? 60 : 108)) / 2, y1 = b.y + (small ? 24 : 46), y2 = y1 + H + (small ? 24 : 44), N1 = HALF(s.d), shift = s.d / L / N1, view = 2;
      const pat = (Y, k, col, tt, dash) => { const pts = [], F = v => (1 + cos(v * N1 * 2 * PI)) * env(v); for (let i = 0; i <= 260; i++) { const v = (i / 260 * 2 - 1) * view * .55 + .45; pts.push([x + wd * i / 260, Y + H - H * .94 * F(v - k) / 2 * (abs(v - k) > 1 ? 0 : 1)]); } pen.area(g, [[x, Y + H], ...pts, [x + wd, Y + H]], col === CLEAR ? 'rgba(160,58,148,.14)' : 'rgba(224,138,28,.18)'); pen.line(g, pts, col, small ? 2 : 3.2); pen.line(g, [[x, Y + H], [x + wd, Y + H]], '#b8b2c4', 1.5); pen.text(g, tt, x, Y - (small ? 10 : 17), px, {al: 'left', halo: 4, c: col === CLEAR ? CLEAR : ELT, w: 600}); };
      const at = v => x + wd * ((v - .45) / (view * .55) + 1) / 2, sh = still ? shift : shift * ease(clamp(u * 1.6, 0, 1));   // 맞는 순간부터 무늬가 밀린다
      pat(y1, 0, CLEAR, small ? '맞지 않은 전자' : '빛에 맞지 않은 전자들의 무늬'); if (ui.hush) { pen.text(g, '?', x + wd / 2, y2 + H * .5, small ? 34 : 70, {halo: 0, c: ELT, w: 600}); pen.text(g, small ? '200 nm에 맞으면' : '200 nm 빛에 맞은 전자들의 무늬', x, y2 - (small ? 10 : 17), px, {al: 'left', halo: 0, c: ELT, w: 600}); } else pat(y2, sh, EL, small ? '같은 쪽으로 밀리면' : '이만큼 밀린 전자들의 무늬');
      if (!ui.hush) { pen.line(g, [[at(0), y1], [at(0), y1 + H]], '#8f8a9e', 1.6, [5, 4]); pen.line(g, [[at(0), y2 - 2], [at(0), y2 + H]], '#8f8a9e', 1.6, [5, 4]); if (at(sh) < x + wd) { pen.line(g, [[at(sh), y2 - 2], [at(sh), y2 + H]], '#8f8a9e', 1.6, [5, 4]); } if (sh * wd > 14) pen.arrow(g, at(0), y2 + H + (small ? 8 : 14), min(at(sh), x + wd), y2 + H + (small ? 8 : 14), KICK, small ? 2.6 : 4.4); }
    },
    /* 밀린 무늬 다섯과 그 합 */
    pile(g, m, r) {
      const {s, small} = m, px = small ? 13 : 16, L = lamQ(s), [a, b] = cut(r, [1.25, 1], small ? 6 : 14), U = [-1, -.5, 0, .5, 1], N1 = HALF(s.d), x = a.x + (small ? 8 : 24), wd = a.w - (small ? 16 : 48), y0 = a.y + (small ? 24 : 46), H = (a.h - (small ? 32 : 66)) / 5, go = still ? 1 : key(clock(m), [[0, 0], [1.1, 0], [3.4, 1], [7.6, 1], [8.6, 0]]), V = M.peekV(L / max(go, 1e-6), s.d);   // go 는 저마다 제 자리까지 밀린 정도

      card(g, a.x, a.y, a.w, a.h); pen.text(g, small ? '밀린 정도가 다른 전자들' : '밀린 정도가 저마다 다른 전자들의 무늬', a.x + (small ? 8 : 18), a.y + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600});
      const cx = x + wd / 2;
      pen.line(g, [[cx, y0], [cx, y0 + H * 5]], '#b9b3c6', 1.5, [5, 4]);
      U.forEach((u, i) => {
        const sh = u * go * s.d / L / N1, Y = y0 + H * (i + 1) - 2, pts = [], hh = H * .8, col = ['#8d3fa8', '#a03a94', CLEAR, '#b8447a', '#c4502f'][i];
        g.save(); g.beginPath(); g.rect(x, a.y, wd, a.h); g.clip();
        for (let k = 0; k <= 260; k++) { const v = k / 130 - 1, q = v - sh; pts.push([x + wd * k / 260, Y - hh * (abs(q) > 1 ? 0 : (1 + cos(q * N1 * 2 * PI)) * env(q) / 2)]); }
        pen.area(g, [[x, Y], ...pts, [x + wd, Y]], 'rgba(160,58,148,.12)'); pen.line(g, pts, col, small ? 1.8 : 2.8); g.restore(); pen.line(g, [[x, Y], [x + wd, Y]], '#d3cedd', 1.2);
        if (abs(sh) * wd / 2 > 4) pen.arrow(g, cx, Y - hh * .5, clamp(cx + sh * wd / 2, x, x + wd), Y - hh * .5, KICK, small ? 1.7 : 2.6);
      });
      card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? '모두 더하면' : '모두 더한 스크린', b.x + (small ? 8 : 18), b.y + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600});
      const bx = b.x + (small ? 8 : 18), bw = b.w - (small ? 16 : 36), h1h = b.h * .34, by = b.y + (small ? 24 : 46), f = p => M.washed(p, L / max(go, 1e-6), s.d), pts = []; for (let k = 0; k <= 220; k++) { const v = k / 110 - 1; pts.push([bx + bw * k / 220, by + h1h - h1h * f(v * N1 * 2 * PI) * env(v) / 2.05]); }
      pen.area(g, [[bx, by + h1h], ...pts, [bx + bw, by + h1h]], 'rgba(160,58,148,.14)'); pen.line(g, pts, CLEAR, small ? 2.2 : 3.6); const sy = by + h1h + (small ? 5 : 10); spray(g, bx, sy, bw, b.y + b.h - sy - (small ? 28 : 54), f, {d: s.d, n: small ? 1100 : 2200, dot: small ? .9 : 1.5});
      pen.text(g, `V ${num(V, 2)}`, b.x + b.w / 2, b.y + b.h - (small ? 13 : 26), small ? 14 : 18, {halo: 0, c: CLEAR, w: 600});
    },
    /* 흐릿한 폭과 또렷함 */
    when(g, m, r) {
      const {small} = m, s = this.look1(m), F = this.frame(m), px = small ? 13 : 15, X = v => mix(F.x0, F.x1, log(v / F.lo) / log(F.hi / F.lo)), Y = v => mix(F.y1, F.y0, v), R = ratio(s), V = M.peekV(lamQ(s), s.d), b = cut(r, [1.35, 1], small ? 6 : 14)[1];
      card(g, F.r.x, F.r.y, F.r.w, F.r.h);
      pen.area(g, [[F.x0, F.y0 - 6], [X(1), F.y0 - 6], [X(1), F.y1], [F.x0, F.y1]], 'rgba(201,154,0,.13)'); pen.area(g, [[X(1), F.y0 - 6], [F.x1, F.y0 - 6], [F.x1, F.y1], [X(1), F.y1]], 'rgba(70,89,106,.06)');
      for (const v of [.5, 1]) { pen.line(g, [[F.x0, Y(v)], [F.x1, Y(v)]], '#e3dfec', 1.2); pen.text(g, `${v}`, F.x0 - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
      pen.line(g, [[F.x0, F.y0 - 6], [F.x0, F.y1], [F.x1, F.y1]], '#8f8a9e', 1.7); for (const v of small ? [.1, 1] : [.1, .3, 1]) { pen.line(g, [[X(v), F.y1], [X(v), F.y1 + 5]], '#8f8a9e', 1.5); pen.text(g, `${v}`, X(v), F.y1 + (small ? 18 : 26), px, {halo: 0, c: C.soft}); }
      const p = []; for (let v = F.lo; v <= F.hi; v *= 1.006) p.push([X(v), Y(abs(sin(PI / v) / (PI / v)))]); pen.line(g, p, CLEAR, small ? 2.4 : 4);
      pen.line(g, [[X(1), F.y0 - 6], [X(1), F.y1]], KNOW, small ? 1.6 : 2.4, [6, 5]);
      pen.text(g, '무늬의 또렷함 V', F.r.x + (small ? 7 : 16), F.r.y + (small ? 13 : 25), px, {al: 'left', halo: 0, c: CLEAR, w: 600}); pen.text(g, small ? '폭 ÷ 간격' : '흐릿한 폭 ÷ 간격', F.x1, F.y1 + (small ? 18 : 26), px, {al: 'right', halo: 0, c: KNOW, w: 600});
      pen.text(g, '길이 보임', mix(F.x0, X(1), .5), F.y0 + (small ? 6 : 10), small ? 13 : 14, {halo: 3, c: SUN, w: 600}); pen.text(g, '길이 안 보임', mix(X(1), F.x1, .62), F.y1 - (small ? 14 : 24), small ? 13 : 15, {halo: 0, c: KNOW, w: 600});
      if (R <= F.hi) { pen.dot(g, X(R), Y(V), small ? 6 : 10, '#fff'); pen.dot(g, X(R), Y(V), small ? 4.6 : 7.5, CLEAR); }
      const H = (b.h - (small ? 6 : 14)), h1h = H * .62; scope(g, {...m, s}, {x: b.x, y: b.y, w: b.w, h: h1h});
      const by = b.y + h1h + (small ? 6 : 14), bh = H - h1h; card(g, b.x, by, b.w, bh); spray(g, b.x + (small ? 7 : 16), by + (small ? 7 : 16), b.w - (small ? 14 : 32), bh - (small ? 14 : 32), p => M.washed(p, lamQ(s), s.d), {d: s.d, n: small ? 900 : 1700, dot: small ? .9 : 1.5});
    },
    /* 길의 정보가 새어 나가는 세 가지 */
    leak(g, m, r) {
      const {small} = m, px = small ? 13 : 16, cs = cut(r, [1, 1, 1], small ? 5 : 14), t = still ? .5 : m.t;
      cs.forEach((c, i) => {
        card(g, c.x, c.y, c.w, c.h);
        g.save(); g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 12); g.clip();
        const x = c.x + c.w / 2, y = c.y + c.h * .34, R = min(c.w * .2, c.h * .13);
        if (i === 0) { for (const [q, a, col] of [[-1, 0, LEFT], [1, 90, RIGHT]]) { const X = x + q * c.w * .23, Y = y; plate(g, X, Y, R, a, col, small); sway(g, m, X, Y, R, a); } }
        else if (i === 1) { elec(g, x, y + R * .3, small ? 9 : 17); const k = still ? .5 : (t * .5) % 1; for (const [a, d] of [[-.6, 0], [2.9, .35], [-2.3, .68]]) { const q = (k + d) % 1; g.save(); g.globalAlpha = 1 - q * .7; const X = x + cos(a) * (R * .7 + q * R * 1.8), Y = y + R * .3 + sin(a) * (R * .7 + q * R * 1.8); light.packet(g, X, Y, a, 2.4, m.t, small); g.restore(); } }
        else {
          const Rx = R * 1.15, Ry = R * .95, s0 = g.createRadialGradient(x, y, R * .3, x, y, R * 2.1); s0.addColorStop(0, 'rgba(255,120,50,.5)'); s0.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = s0; g.fillRect(x - R * 2.2, y - R * 2.2, R * 4.4, R * 4.4);
          const k = still ? .5 : (t * .35) % 1; for (const [a, d] of [[-.5, 0], [3.5, .5]]) { const q = (k + d) % 1; g.save(); g.globalAlpha = 1 - q * .7; light.packet(g, x + cos(a) * (R + q * R * 1.7), y + sin(a) * (R + q * R * 1.7), a, 1.65, m.t, small); g.restore(); }
          g.save(); g.translate(x, y); g.rotate(-.3); g.beginPath(); g.ellipse(0, 0, Rx, Ry, 0, 0, 7); g.fillStyle = '#5a2b22'; g.fill(); g.clip(); const u = R * .3; for (let j = -4; j <= 4; j++) for (let n = -4; n <= 4; n++) { const X = (n + (j & 1 ? .5 : 0)) * u * 1.732, Y = j * u * 1.5, f = 1 - .32 * hypot(X / Rx, Y / Ry) ** 2; pen.line(g, Array.from({length: 7}, (_, z) => [(X + u * sin(z * PI / 3)) * f, (Y + u * cos(z * PI / 3)) * f]), '#ffae72', small ? 1.1 : 2); } g.restore(); g.save(); g.translate(x, y); g.rotate(-.3); g.beginPath(); g.ellipse(0, 0, Rx, Ry, 0, 0, 7); g.strokeStyle = '#ffae72'; g.lineWidth = small ? 1.6 : 3; g.stroke(); g.restore();
        }
        g.restore();
        pen.text(g, ['편광 표시', '튕긴 빛', small ? '뜨거운 C₇₀' : '뜨거운 C₇₀ 분자'][i], x, c.y + (small ? 14 : 26), px, {halo: 0, w: 600});
        pen.text(g, [small ? '밀지 않음' : '빛을 밀지 않음', small ? '조금 밂' : '전자를 조금 밂', '스스로 낸 빛'][i], x, c.y + c.h * .57, px, {halo: 0, c: i ? KICK : KNOW, w: 600});
        const sx = c.x + (small ? 6 : 18), sw = c.w - (small ? 12 : 36), sy = c.y + c.h * .63, sh = c.h * .2, f = p => 1 + [0, 0, .12][i] * cos(p);
        if (i) spray(g, sx, sy, sw, sh, f, {n: small ? 420 : 1000, dot: small ? .9 : 1.5}); else strip(g, sx, sy, sw, sh, f);
        pen.text(g, i === 2 ? (small ? '흐려짐' : '달굴수록 흐려짐') : '줄무늬 없음', x, c.y + c.h - (small ? 16 : 30), px, {halo: 0, c: CLEAR, w: 600});
      });
    },
    /* 어두운 빛: 맞은 전자와 맞지 않은 전자를 나눠 본다 */
    dim(g, m, r) {
      const {s, ui, small} = m, px = small ? 13 : 16, on = ui.dim > 1, L = lamQ(s), n = small ? 520 : 1000;
      if (!on) { const [a, b] = cut(r, [1.45, 1], small ? 6 : 14); bench(g, m, a, {ask: 1}); card(g, b.x, b.y, b.w, b.h); pen.text(g, small ? '광자의 수' : '비춘 광자의 수', b.x + (small ? 8 : 18), b.y + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600});
        [[24, '밝은 빛'], [4, '어두운 빛']].forEach(([N0, t], i) => { const H = (b.h - (small ? 26 : 50)) / 2, y = b.y + (small ? 22 : 44) + i * H; pen.box(g, b.x + (small ? 7 : 18), y, b.w - (small ? 14 : 36), H - (small ? 24 : 40), 8, '#20263a'); for (let k = 0; k < N0; k++) { const c = i ? k * 5 + 7 : k, X = b.x + (small ? 26 : 56) + (c % 6) / 5 * (b.w - (small ? 52 : 112)), Y = y + (H - (small ? 24 : 40)) * ((floor(c / 6) + .5) / 4); const e = small ? 6 : 13; wavy(g, X - e, Y, X + e, Y, small ? 5 : 9, small ? 2.4 : 5, '#c9a6ff', small ? 1.4 : 2.4, m.t * 6 + c); } pen.text(g, t, b.x + b.w / 2, y + H - (small ? 13 : 22), px, {halo: 0, c: i ? KNOW : SUN, w: 600}); }); return; }
      cut(r, [1, 1], small ? 6 : 14).forEach((c, i) => {
        card(g, c.x, c.y, c.w, c.h);
        pen.text(g, i ? '빛에 맞지 않은 전자' : '빛에 맞은 전자', c.x + (small ? 8 : 18), c.y + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600});
        spray(g, c.x + (small ? 7 : 18), c.y + (small ? 26 : 50), c.w - (small ? 14 : 36), c.h * .6, i ? p => 1 + cos(p) : p => M.washed(p, L, s.d), {n: i ? n * 2 : n * .8, d: 500, dot: small ? 1 : 1.7, part: still ? 1 : clamp(.05 + .95 * (clock(m) / 5.5) ** 1.3, 0, 1)});
        const y = c.y + (small ? 26 : 50) + c.h * .6; pen.text(g, i ? '줄무늬 있음' : '줄무늬 없음', c.x + c.w / 2, y + (small ? 17 : 30), px, {halo: 0, c: CLEAR, w: 600}); pen.text(g, i ? '길을 모름' : '길을 앎', c.x + c.w / 2, y + (small ? 35 : 60), px, {halo: 0, c: KNOW, w: 600});
      });
    },
  };
  Flow.add('G4-07', {parts: [mark, peek]});
})();
