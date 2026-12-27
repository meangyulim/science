/* P32-01 볼록렌즈의 상: ① 촛불·렌즈·스크린을 자 위에 놓고 빛줄기를 따라간다 ② 같은 렌즈로 회로 무늬를 줄여 찍는다(포토 리소그래피).
   세로는 가로보다 1.4배쯤 크게 그린다. 계산은 P32-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P32_01;
  const {min, max, abs, round, PI, sin, cos, hypot} = Math;
  const OBJ = C.orange, OBJT = C.orangeT, LENS = '#2d6fb8', AT = C.plum, SIZE = C.green, RAY = '#e2a01c', RAYD = '#c07d08', HALF = 3.5, LH = 7.6;
  const vv = s => M.meet(s.f, s.d), mm = s => M.size(s.f, s.d), kind = s => (abs(s.d - s.f) < .02 ? 'none' : s.d > s.f ? 'real' : 'virtual');
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.18)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, x0, h, c = '252,252,254') => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 60, 0, x0 + 14, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 59, h);
    g.fillStyle = s; g.fillRect(x0 - 60, 0, 74, h);
  };

  /* ── 자리: 렌즈가 0 cm ── */
  const geo = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 8), x1 = w - (small ? 4 : 14), z = (x1 - x0) / 85, cx = x0 + 42 * z, top = A.y0, yb = h - (small ? 27 : 46), ay = top + (yb - top) * .485;
    return {x0, x1, z, cx, top, yb, ay, zy: min((yb - top) * .47 / 12.4, z * 1.55), X: v => cx + v * z};
  };

  /* 촛불. (x, y) 가 가운데, H 는 키(px, 음수면 위아래와 좌우가 뒤집힌 상). k 가로 비율, sk 기울임 */
  const candle = (g, x, y, H, o = {}) => {
    const a = o.a ?? 1, t = still ? 0 : o.t || 0, soft = o.blur > 1 && 'filter' in g, n = o.blur > 1 && !soft ? 40 : 1;
    for (let i = 0; i < n; i++) {
      const r = n > 1 ? o.blur * Math.sqrt((i + .5) / n) : 0, q = i * 2.4;
      g.save();
      if (soft) g.filter = `blur(${o.blur * .55 * (o.q || 1)}px)`;
      g.globalAlpha *= n > 1 ? a * .06 : a;
      g.transform(o.k || 1, o.sk || 0, 0, 1, x, y);
      g.translate(r * cos(q), r * sin(q));
      g.scale(o.up ? H : H, H);
      const lit = g.createRadialGradient(0, -.33, 0, 0, -.33, .42);
      lit.addColorStop(0, 'rgba(255,205,95,.5)'); lit.addColorStop(1, 'rgba(255,205,95,0)');
      pen.dot(g, 0, -.33, .42, lit);
      g.beginPath(); g.arc(.27, .4, .065, 0, 7); g.strokeStyle = '#8f6c3e'; g.lineWidth = .036; g.stroke();
      g.beginPath(); g.ellipse(0, .45, .25, .05, 0, 0, 7); g.fillStyle = '#a9824f'; g.fill();
      g.beginPath(); g.ellipse(0, .435, .2, .032, 0, 0, 7); g.fillStyle = '#c9a26a'; g.fill();
      pen.box(g, -.095, -.13, .19, .57, .03, '#fbf1dc');
      pen.box(g, .035, -.13, .06, .57, .03, '#ecdab8');
      g.beginPath(); g.ellipse(0, -.13, .095, .022, 0, 0, 7); g.fillStyle = '#fffaf0'; g.fill();
      pen.box(g, -.105, -.13, .035, .17, .017, '#fffaf0');
      g.beginPath(); g.moveTo(0, -.13); g.lineTo(0, -.2); g.strokeStyle = '#4b3a2c'; g.lineWidth = .016; g.stroke();
      const f = 1 + .05 * sin(t * 9) + .03 * sin(t * 23), s = .012 * sin(t * 5);
      const drop = (w, h, c) => { g.beginPath(); g.moveTo(s, -.17 - h); g.quadraticCurveTo(w * 1.15, -.17 - h * .42, w * .62, -.175); g.quadraticCurveTo(0, -.14, -w * .62, -.175); g.quadraticCurveTo(-w * 1.15, -.17 - h * .42, s, -.17 - h); g.fillStyle = c; g.fill(); };
      drop(.088, .33 * (o.t == null ? 1 : min(1, f)), '#f28a1c'); drop(.056, .22, '#ffcf4a'); drop(.03, .11, '#fff6cf');
      g.restore();
    }
  };
  /* 먼 산. 봉우리가 (x, y0), 기슭이 y1. 거꾸로 선 상은 y0 > y1 */
  const mount = (g, x, y0, y1) => {
    const T = y1 - y0, P = L => L.map(([a, b]) => [x + a * abs(T) * .72, y0 + (b + .5) * T]);
    pen.area(g, P([[-1.5, .5], [-1.05, -.12], [-.82, .02], [-.5, -.3], [-.1, .2], [.3, .5]]), '#b9d0c4');
    pen.area(g, P([[-.95, .5], [-.62, .12], [-.36, -.08], [-.2, -.12], [0, -.5], [.17, -.24], [.3, -.2], [.62, .2], [.95, .5]]), '#7fae92');
    pen.area(g, P([[0, -.5], [.17, -.24], [.3, -.2], [.62, .2], [.95, .5], [.3, .5], [.12, .1], [.07, -.16]]), '#68987d');
    pen.area(g, P([[-.115, -.275], [0, -.5], [.115, -.325], [.07, -.24], [.03, -.29], [-.03, -.2]]), '#fbfdff');
  };
  /* 볼록렌즈. 반쪽 가리개 half */
  const lens = (g, G, m, o = {}) => {
    const {cx, ay, zy, z, yb} = G, r = LH * zy, b = (m.small ? 1.7 : 1.5) * z;
    pen.box(g, cx - (m.small ? 2 : 4), ay + r, m.small ? 4 : 8, yb - ay - r, 2, '#7f8d9a');
    const s = g.createLinearGradient(cx - b, 0, cx + b, 0);
    s.addColorStop(0, 'rgba(120,176,232,.62)'); s.addColorStop(.5, 'rgba(214,234,252,.55)'); s.addColorStop(1, 'rgba(120,176,232,.62)');
    g.beginPath(); g.moveTo(cx, ay - r); g.quadraticCurveTo(cx + b * 2, ay, cx, ay + r); g.quadraticCurveTo(cx - b * 2, ay, cx, ay - r); g.closePath();
    g.fillStyle = s; g.fill(); g.strokeStyle = '#5b95cf'; g.lineWidth = m.small ? 1.4 : 2; g.stroke();
    pen.box(g, cx - (m.small ? 4 : 7), ay - r - (m.small ? 3 : 5), m.small ? 8 : 14, m.small ? 5 : 8, 2, '#7f8d9a');
    pen.box(g, cx - (m.small ? 4 : 7), ay + r - 2, m.small ? 8 : 14, m.small ? 5 : 8, 2, '#7f8d9a');
    if (o.half) { pen.box(g, cx - b * 1.7, ay - r - 6, b * 1.35, r + 6, 2, '#39434d'); }
  };
  /* 스크린: 비스듬히 본 흰 판 */
  const board = (g, G, m, x) => {
    const {ay, zy, z, yb} = G, a = (m.small ? 3 : 2.5) * z, q = a * .34, r = 9 * zy;
    pen.box(g, x - (m.small ? 2 : 4), ay + r, m.small ? 4 : 8, max(0, yb - ay - r), 2, '#7f8d9a');
    const P = [[x - a, ay - r + q], [x + a, ay - r - q], [x + a, ay + r - q], [x - a, ay + r + q]];
    g.save(); g.shadowColor = 'rgba(40,50,80,.25)'; g.shadowBlur = 8; pen.area(g, P, '#ffffff'); g.restore();
    pen.line(g, [...P, P[0]], '#aab6c1', m.small ? 1.4 : 2);
    return {a, q, r, clip: () => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip(); }};
  };
  /* 꺾인 선을 앞에서부터 k 만큼, 그 위를 달리는 빛 알갱이 */
  const ray = (g, P, m, o = {}) => {
    const L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])), all = L.reduce((a, b) => a + b, 0), k = o.k ?? 1;
    const spot = d => { for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const q = L[i] ? d / L[i] : 0; return [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q)]; } d -= L[i]; } };
    let d = all * k, Q = [P[0]];
    for (let i = 0; i < L.length && d > 0; i++) { if (d >= L[i]) Q.push(P[i + 1]); else Q.push([mix(P[i][0], P[i + 1][0], d / L[i]), mix(P[i][1], P[i + 1][1], d / L[i])]); d -= L[i]; }
    pen.line(g, Q, o.c || RAY, o.w || (m.small ? 1.8 : 2.8));
    if (!still && o.run !== 0) for (let e = m.t * (m.small ? 60 : 120) % (m.small ? 34 : 62); e < all * k; e += m.small ? 34 : 62) { const p = spot(e); pen.dot(g, p[0], p[1], (o.w || (m.small ? 1.8 : 2.8)) * .95, o.d || RAYD); }
  };

  /* ── 촛불과 스크린 ── */
  const desk = (g, w, h, m, G) => {
    const {small} = m, {yb, x0, x1, X} = G;
    pen.fade(g, 0, 0, w, yb, '#f0f1fb', '#fdf7ec');
    pen.fade(g, 0, yb, w, h - yb, '#d8c3a0', '#c9b088');
    pen.box(g, x0, yb - (small ? 3 : 6), x1 - x0, small ? 7 : 12, 3, '#96a3af');
    for (let v = -40; v <= 40; v += 5) {
      const big = v % 10 === 0;
      pen.line(g, [[X(v), yb + (small ? 4 : 6)], [X(v), yb + (small ? (big ? 9 : 7) : big ? 14 : 10)]], '#6d5a40', big ? 1.8 : 1.1);
      if (big && !(small && (abs(v) % 20 || v === 40))) pen.text(g, `${abs(v)}`, X(v), yb + (small ? 18 : 27), small ? 13 : 15, {halo: 0, c: '#5b4a33'});
    }
    pen.text(g, 'cm', small ? x1 - 9 : X(40) + 28, yb + (small ? 18 : 27), small ? 13 : 14, {halo: 0, c: '#5b4a33'});
  };
  const focus = (g, G, m, f) => {
    for (const q of [-1, 1]) { const x = G.X(q * f); pen.dot(g, x, G.ay, m.small ? 3.4 : 5.5, LENS); pen.text(g, m.small ? '초점' : '초점', x, G.ay + (m.small ? 13 : 21), m.small ? 13 : 15, {c: LENS, w: 600}); }
  };
  /* 스크린에 비친(눈에 보이는) 모습을 정면에서 */
  const view = (g, G, m, s, sx, o) => {
    const {small} = m, q = small ? 62 : 122, v = vv(s), K = kind(s), y = G.top + (small ? 0 : 4), x = K !== 'virtual' && G.X(sx) + (small ? 18 : 40) < G.x1 - q ? G.x1 - q - (small ? 2 : 6) : G.x0 + (small ? 2 : 8);
    card(g, x, y, q, q + (small ? 0 : 26), small ? 8 : 12);
    g.save(); g.beginPath(); g.roundRect(x + 3, y + 3, q - 6, q - 6, small ? 6 : 9); g.clip();
    pen.box(g, x, y, q, q, 0, K === 'virtual' ? '#eaf2fb' : '#f7f4ec');
    if (K !== 'none') {
      const z = abs(mm(s)), H = q * .82 * min(z, 1.6) / 1.6 * (z > 1.6 ? 1 + min(.5, (z - 1.6) * .2) : 1), blur = K === 'virtual' ? 0 : min(q * .3, abs(sx - v) / v * LH * G.zy * .75);
      candle(g, x + q / 2, y + q / 2, K === 'virtual' ? H : -H, {blur, q: m.q, a: o.half ? .5 : 1, t: m.t});
    } else pen.dot(g, x + q / 2, y + q / 2, q * .4, 'rgba(255,205,95,.35)');
    g.restore();
    if (!small) pen.text(g, K === 'virtual' ? '눈에 보이는 모습' : '스크린을 앞에서 보면', x + q / 2, y + q + 10, 13, {halo: 0, c: C.soft, w: 600});
  };
  const eye = (g, x, y, r) => {
    g.save(); g.translate(x, y); g.scale(-1, 1);
    g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 1.15, r * 1.15, -r * .1); g.quadraticCurveTo(0, r * .95, -r, 0); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#4b3a2c'; g.lineWidth = max(1.6, r * .1); g.stroke();
    pen.dot(g, r * .42, -r * .05, r * .4, '#6b4d33'); pen.dot(g, r * .5, -r * .05, r * .19, '#17212a'); pen.dot(g, r * .56, -r * .15, r * .07, '#fff');
    pen.line(g, [[-r * 1.05, -r * .55], [0, -r * 1.05], [r * 1.1, -r * .62]], '#4b3a2c', max(1.8, r * .15));
    g.restore();
  };

  const bench = {
    k: '촛불', nick: '촛불과 스크린',
    s: {d: 30, f: 10}, b: {d: 30, f: 10}, act: 'd', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      d: {i: 1, at: [0, 0], n: '물체까지의 거리', u: 'cm', min: 5, max: 40, step: 1, x0: 5, c: OBJ, t: OBJT},
      f: {i: 1, at: [0, 1], n: '렌즈의 초점 거리', u: 'cm', min: 8, max: 15, step: 1, x0: 8, c: LENS},
      v: {at: [1, 0], n: '상까지의 거리', u: 'cm', un: s => (kind(s) === 'none' ? '' : 'cm'), d: 1, c: AT, plain: 1, f: s => clamp(vv(s), -400, 400), fmt: (x, s) => (kind(s) === 'none' ? '안 맺혀요' : trim(abs(x), 1)), tag: () => '', e: s => ({real: '렌즈 뒤, 두 빛줄기가 만난 곳', virtual: '렌즈 앞쪽에 있는 것처럼 보여요', none: '빛이 나란히 나가요'}[kind(s)])},
      M: {at: [2, .5], n: '상의 크기', un: s => (kind(s) === 'none' ? '' : '배'), d: 2, c: SIZE, f: s => min(9, abs(mm(s))), fmt: (x, s) => (kind(s) === 'none' ? '?' : trim(abs(mm(s)), 2)), tag: () => '', lo: () => 0, hi: () => 4.2, e: s => (kind(s) === 'none' ? '' : `${tint(AT, trim(abs(vv(s)), 1) + ' cm')} ÷ ${tint(OBJT, num(s.d) + ' cm')}, ${kind(s) === 'real' ? '거꾸로' : '바로'}`)},
    },
    l: [['d', 'v', '빛이 꺾여 만나는 곳'], ['f', 'v'], ['v', 'M', '멀리 맺힐수록 커요'], ['d', 'M']],
    enter(m, st) { m.mem.sx = st.ui && st.ui.sx || null; },
    touch(m) { m.t = 9; },
    steps: [
      {
        k: '예상', h: '렌즈를 지난 촛불은<br>스크린에 어떻게 비칠까요?', p: '볼록렌즈 앞 30 cm에 촛불을 두고, 뒤에 흰 스크린을 세웠어요. 스크린을 앞뒤로 옮기니 어느 자리에서 촛불이 또렷하게 비쳤어요.',
        s: {d: 30, f: 10}, show: [], fix: 1, ui: {scr: 1, ask: 1}, ask: ['똑바로 선 촛불', '거꾸로 선 촛불', '모양 없이 밝은 빛'],
        a: {h: '거꾸로 선<br>작은 촛불이 비쳐요', show: [], ui: {scr: 1, view: 1}, p: ['스크린에 비친 촛불은 위아래와 좌우가 모두 뒤집혀 있어요. 돋보기로 가까운 글씨를 볼 때와는 다르지요.', '맞아요. 위아래와 좌우가 모두 뒤집혀요. 왜 그런지 빛줄기를 따라가 볼까요?', '스크린이 다른 자리에 있으면 그렇게 번져 보여요. 딱 한 자리에서는 촛불 모양이 또렷해요.']},
        go: '왜 뒤집힐까요?',
      },
      {
        k: '모이기', h: '한 점에서 퍼진 빛이<br>다시 한 점에 모여요', p: '불꽃 끝에서 나온 빛은 사방으로 퍼져요. 렌즈는 그 빛을 꺾어 한 점에 모아요. 그 자리에 불꽃 끝의 모습이 생겨요. 이렇게 생긴 모습을 <b>상</b>이라고 해요.',
        s: {d: 30, f: 10}, show: [], lit: ['d'], fix: 1, ui: {scr: 1, many: 1},
      },
      {
        k: '두 줄기', h: '두 줄기만 그으면<br>상의 자리를 알 수 있어요', p: '축에 나란한 빛은 렌즈를 지나 초점으로 가요. 렌즈 한가운데를 지나는 빛은 곧게 가요. 두 줄기가 만나는 15 cm 뒤가 상의 자리예요.',
        s: {d: 30, f: 10}, show: ['v'], lit: ['d', 'f', 'v'], fix: 1, ui: {two: 1, seq: 1, F: 1, tip: 1},
      },
      {
        k: '뒤집힘', h: '위에서 나온 빛은 아래로,<br>아래에서 나온 빛은 위로', p: '가운데를 지나는 빛은 곧게 가니 렌즈에서 서로 엇갈려요. 그래서 위아래가 바뀌어요. 왼쪽과 오른쪽도 같은 까닭으로 바뀌어요.',
        s: {d: 30, f: 10}, show: ['v'], lit: ['d', 'v'], fix: 1, ui: {ends: 1, scr: 1, view: 1},
      },
      {
        k: '크기', h: '2배 멀리 맺히면<br>크기도 2배예요', p: '촛불을 15 cm로 당기면 상은 30 cm 뒤로 물러나요. 가운데를 지나는 빛이 양쪽에 만든 두 세모는 모양이 같으니, 거리가 2배면 키도 2배예요.',
        s: {d: 15, f: 10}, b: {d: 15, f: 10}, fix: 1, ui: {ends: 1, scr: 1, tri: 1},
      },
      {
        k: '돋보기', h: '초점보다 가까이 두면<br>크고 바로 선 상이 보여요', p: '6 cm까지 당기면 빛이 모이지 못하고 퍼져 나가요. 눈은 그 빛이 곧게 왔다고 여겨서, 뒤로 이은 곳에 큰 촛불이 있는 것처럼 봐요. 스크린에는 맺히지 않아요.',
        s: {d: 6, f: 10}, b: {d: 6, f: 10}, fix: 1, ui: {F: 1, eye: 1, tip: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => ({real: `렌즈 앞 ${num(s.d)} cm에 두면<br>거꾸로 선 ${trim(mm(s), 2)}배 상이 맺혀요`, virtual: `초점 안쪽 ${num(s.d)} cm에 두면<br>바로 선 ${trim(-mm(s), 2)}배 상이 보여요`, none: '초점에 두면 빛이 나란히 나가<br>상이 맺히지 않아요'}[kind(s)]), p: '촛불을 좌우로 끌어 보세요. 초점을 지나는 순간 상이 바로 서요. 초점 거리가 짧은 렌즈일수록 빛을 더 많이 꺾어요.',
        s: {d: 18, f: 10}, b: {d: 18, f: 10}, ui: {two: 1, F: 1, scr: 1, view: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '스크린을 옮겨서<br>또렷한 촛불을 찾으세요', p: '촛불은 렌즈 앞 15 cm에 있어요. 사진기도 이렇게 렌즈와 센서 사이를 조절해서 초점을 맞춰요.',
            s: {d: 15, f: 10}, b: {d: 15, f: 10}, show: [], fix: 1, ui: {scr: 1, view: 1, sx: 18, ks: 1}, btn: '여기예요', after: {ks: 0, two: 1, F: 1},
            ok: m => abs(m.mem.sx - 30) <= 1.2, yes: '맞았어요. 30 cm 뒤예요', yp: '두 줄기가 만나는 자리와 같아요. 이보다 앞이나 뒤에서는 빛이 한 점에 모이지 않아서 번져 보여요.',
            no: m => (m.mem.sx < 30 ? '아직 번져 보여요. 빛이 모이기 전이에요.' : '번져 보여요. 빛이 모였다가 다시 퍼진 뒤예요.'),
          },
          {
            h: '렌즈의 위쪽 절반을 가리면<br>스크린의 상은 어떻게 될까요?', p: '검은 종이로 렌즈의 위쪽 절반을 덮었어요. 촛불과 스크린은 그대로예요.',
            s: {d: 20, f: 10}, b: {d: 20, f: 10}, show: [], fix: 1, ui: {scr: 1, half: 1, ask: 1}, after: {ask: 0, many: 1, view: 1}, ask: ['위쪽 절반이 사라진다', '아래쪽 절반이 사라진다', '온전한 모습이 어두워진다'], ok: 2,
            yes: '맞았어요. 어두워질 뿐이에요', yp: '불꽃 끝에서 나온 빛은 렌즈 아래쪽 절반만 지나도 같은 점에 모여요. 촛불의 다른 점도 모두 그래요. 모이는 빛의 양만 절반이 돼요.',
            why: ['불꽃 끝의 빛이 렌즈 위쪽으로만 지나갈까요? 렌즈 전체로 퍼져서 들어가요.', '상의 아래쪽은 불꽃 끝에서 온 빛이에요. 그 빛은 가리지 않은 아래쪽 렌즈로도 지나가요.', ''],
          },
          {
            h: '돋보기로 먼 산을 보면<br>왜 거꾸로 보일까요?', p: '가까운 글씨를 볼 때는 크고 바로 보였는데, 팔을 뻗어 먼 산을 보니 작고 거꾸로 보여요.',
            s: {d: 36, f: 10}, b: {d: 36, f: 10}, show: [], fix: 1, ui: {far: 1}, after: {two: 1, F: 1}, ask: ['돋보기를 뒤집어 들어서', '산이 초점보다 훨씬 멀리 있어서', '산이 렌즈보다 훨씬 커서'], ok: 1,
            yes: '맞았어요. 초점 밖이에요', yp: '초점보다 멀리 있는 물체의 빛은 렌즈 뒤에 모여 거꾸로 선 상을 만들어요. 글씨는 초점 안쪽에 있어서 바로 보였어요.',
            why: ['볼록렌즈는 앞뒤 모양이 같아서 뒤집어 들어도 똑같이 꺾어요.', '', '작은 촛불도 초점보다 멀리 두면 거꾸로 보였어요. 크기와는 관계없어요.'],
          },
          {
            h: '촛불과 똑같은 크기의<br>상을 만들어 보세요', p: '초점 거리는 10 cm예요. 촛불을 좌우로 끌어 자리를 맞추세요.',
            s: {d: 30, f: 10}, b: {d: 30, f: 10}, show: [], fix: ['f'], ui: {scr: 1, k: 1}, btn: '확인하기', after: {two: 1, F: 1, view: 1},
            ok: m => m.s.d === 20, yes: '맞았어요. 20 cm예요', yp: '초점 거리의 2배에 두면 상도 20 cm 뒤에 같은 크기로 맺혀요. 이보다 멀면 작아지고, 초점 쪽으로 다가가면 커져요.',
            no: ({s}) => (s.d > 20 ? `상이 ${trim(mm(s), 2)}배로 작아요. 촛불을 렌즈 쪽으로 옮겨 보세요.` : s.d > s.f ? `상이 ${trim(mm(s), 2)}배로 커요. 조금 멀리 옮겨 보세요.` : '초점 안쪽이라 스크린에 맺히지 않아요. 더 멀리 옮겨 보세요.'),
          },
        ],
      },
    ],
    knobs(m) {
      const G = geo(m), L = [];
      if (m.ui.k) L.push({id: 'd', x: G.X(-m.s.d), y: G.yb - (m.small ? 1 : 2), r: 34});
      if (m.ui.ks) L.push({id: 'sx', x: G.X(m.mem.sx || 18), y: G.yb - (m.small ? 1 : 2), r: 34});
      return L;
    },
    pull(m, id, x) {
      const G = geo(m), v = (x - G.cx) / G.z;
      if (id === 'd') { m.set({d: clamp(round(-v), 5, 40)}, 'd'); m.t = 9; } else { m.mem.sx = clamp(v, 8, 40); m.dirty = true; }
    },
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m, G = geo(m), {X, ay, zy, z, yb, x1, cx} = G, K = kind(s), v = vv(s), k = mm(s), H = HALF * zy, D = X(-s.d), px = small ? 13 : 16;
      desk(g, w, h, m, G);
      const sx = ui.ks || ui.sx && m.mem.sx ? m.mem.sx || 18 : clamp(K === 'real' ? v : 40, 8, 40), off = K === 'real' && v > 40.5, scr = ui.scr && K === 'real' && !off;
      pen.line(g, [[G.x0, ay], [x1, ay]], 'rgba(110,125,145,.55)', 1.3, [7, 5]);
      /* 스크린과 상 */
      const Y = q => ay - q * zy;
      if (scr) {
        const B = board(g, G, m, X(sx));
        if (!ui.ask) {
          g.save(); B.clip();
          candle(g, X(sx), ay, -2 * H * k * (ui.sx ? sx / v : 1), {k: .62, sk: -.2, blur: min(22 * zy / 10, abs(sx - v) / v * LH * zy * .7), q: m.q, a: ui.half ? .5 : 1, t: m.t});
          g.restore();
        } else pen.text(g, '?', X(sx), ay, small ? 26 : 46, {halo: 0, c: '#9aa7b3', w: 600});
      }
      if (ui.far) { mount(g, X(-s.d), ay - H, yb - (small ? 3 : 6)); pen.text(g, '먼 산', X(-s.d + 1), yb - (small ? 18 : 34), px, {c: '#35614a', w: 600}); }
      /* 물체 */
      if (!ui.far) {
        pen.box(g, D - (small ? 1.6 : 3), ay + H, small ? 3.2 : 6, yb - ay - H, 2, '#7f8d9a');
        candle(g, D, ay, 2 * H, {t: m.t});
      }
      /* 빛줄기 */
      const xe = scr ? sx : ui.eye ? 27 : 43, go = (hy, y, o = {}) => {
        const x = o.to ?? xe, S = [X(-s.d), Y(hy)], L = [cx, Y(y)], E = [X(x), Y(M.at(s.f, s.d, hy, y, x))];
        ray(g, [S, L, E], m, o);
      };
      const T = ui.seq && !still ? m.t : 99, back = (hy, y) => { if (K === 'virtual') pen.line(g, [[cx, Y(y)], [X(v), Y(M.at(s.f, s.d, hy, y, v))]], 'rgba(192,125,8,.7)', small ? 1.3 : 2, [6, 5]); };
      g.save(); g.beginPath(); g.rect(G.x0 - 4, G.top - (small ? 8 : 0), x1 - G.x0 + 8, yb - G.top - (small ? -5 : 6)); g.clip();
      if (ui.many) for (let y = -6.6; y <= 6.7; y += small ? 2.64 : 1.65) { if (ui.half && y > .1) { ray(g, [[D, Y(HALF)], [cx - 2.2 * z, Y(mix(HALF, y, 1 - 2.2 / s.d))]], m, {c: 'rgba(226,160,28,.5)', w: small ? 1.2 : 1.8}); continue; } go(HALF, y, {w: small ? 1.3 : 2}); }
      if (ui.two) {
        const hy = HALF;
        back(hy, hy); back(hy, 0);
        go(hy, hy, {k: clamp(T / 1.6, 0, 1), run: T > 3.6 ? 1 : 0});
        if (T > 1.8) go(hy, 0, {k: clamp((T - 1.8) / 1.6, 0, 1), run: T > 3.6 ? 1 : 0});
      }
      if (ui.eye) for (const e of [1.3, -1.1]) { /* 눈동자의 위와 아래로 들어가는 두 줄기 */
        const q = 30, y = (e + q * HALF / s.d) / (1 + q * (1 / s.d - 1 / s.f));
        back(HALF, y); go(HALF, y, {to: q});
      }
      if (ui.ends) {
        if (ui.tri) for (const [a, b, c] of [[-s.d, HALF, OBJ], [sx, -k * HALF, SIZE]]) { g.save(); g.globalAlpha = .13; pen.area(g, [[cx, ay], [X(a), Y(b)], [X(a), Y(-b)]], c); g.restore(); }
        go(HALF, 0, {c: '#e07a1c', d: '#b5560a'}); go(-HALF, 0, {c: '#3f7fd0', d: '#1f56a0'});
      }
      /* 스크린이 없는 상 */
      if ((ui.two || ui.eye) && !scr && T > 3.4) {
        if (K === 'virtual') { if (abs(v) < 42) candle(g, X(v), ay, 2 * H * -k, {a: .45, t: m.t}); }
        else if (K === 'real' && !off) { if (ui.far) mount(g, X(v), ay + H * k, ay - (yb - ay) * k); else candle(g, X(v), ay, -2 * H * k, {a: .75, t: m.t}); }
      }
      g.restore();
      lens(g, G, m, ui);
      if (ui.F) focus(g, G, m, s.f);
      if (ui.eye) eye(g, X(small ? 33 : 32), ay - (small ? 1 : 2), small ? 14 : 26);
      if (ui.tip && T > 3.4) pen.dot(g, X(K === 'virtual' ? v : min(v, 43)), Y(-k * HALF), small ? 3.6 : 6, AT);
      /* 이름표 */
      if (ui.many && !ui.half) { pen.chip(g, '퍼진 빛', X(-s.d / 2), Y(HALF + 4.6), px, {c: RAYD, W: w}); pen.chip(g, '모인 점', X(sx) - (small ? 24 : 54), Y(-k * HALF) + (small ? 17 : 32), px, {c: AT, W: w}); }
      if (ui.seq && !small) {
        if (T > .5) pen.chip(g, '축에 나란하게', X(-s.d / 2 - 2), Y(HALF) - 20, 15, {c: RAYD});
        if (T > 1.4) pen.chip(g, '초점을 지나요', X(s.f + 6), Y(HALF) - 6, 15, {c: LENS});
        if (T > 2.4) pen.chip(g, '한가운데는 곧게', X(-19.5), Y(-1.9), 15, {c: RAYD});
      }
      if (ui.tri) {
        const y = Y(-9.6), q = small ? 4 : 6;
        pen.span(g, D, y, cx, y, OBJ, small ? 2 : 3, q); pen.span(g, cx, y, X(sx), y, AT, small ? 2 : 3, q);
        pen.chip(g, `${num(s.d)} cm`, X(-s.d / 2), y - (small ? 1 : 0), px, {c: OBJT}); pen.chip(g, `${trim(sx, 1)} cm`, X(sx / 2), y - (small ? 1 : 0), px, {c: AT});
      }
      if (ui.eye && !small) pen.chip(g, '있는 것처럼 보이는 상', X(v), Y(-k * HALF) - 26, 15, {c: AT, W: w});
      if (ui.view) view(g, G, m, s, sx, ui);
      if (off && (ui.two || ui.scr)) pen.chip(g, `${num(v)} cm 뒤에 맺혀요`, x1 - 6, G.top + (small ? 12 : 26), px, {al: 'right', c: AT, W: w});
      if (K === 'virtual' && ui.k) pen.chip(g, '스크린에는 안 맺혀요', x1 - 6, G.top + (small ? 12 : 26), px, {al: 'right', c: C.soft, W: w});
      veil(g, m.A.x0, h);
      for (const q of bench.knobs(m)) pen.knob(g, q.x, q.y, q.id === 'd' ? OBJT : AT, 'x', m.hot === q.id || m.hold === q.id, small ? 11 : 14);
    },
  };

  /* ── 회로 인쇄하기 ── */
  const UV = '#7a4fd0', MASK = '#5d6b78', RES = '#e08a5a', OX = '#7fb0d8', SI = '#aab4bf', RATE = ['그대로', '2분의 1', '4분의 1'];
  const out = s => M.line(s.w, s.r), man = v => (v >= 1e4 ? `${trim(v / 1e4, 1)}만` : num(v));
  /* 가운데가 cx, 폭이 W 인 줄무늬의 선 자리 */
  const bars = (cx, W, n) => Array.from({length: n}, (_, i) => cx - W / 2 + (i + .25) * W / n);
  const printer = (g, m, P) => {
    const {small, s, fs, t} = m, {cx, top, yb, hw} = P, H = yb - top, yS = top + H * .06, yM = top + H * .25, yL = top + H * .53, yW = top + H * .9, k = M.CUT[s.r], n = 5, W = hw * 1.5 * clamp(s.w / 400, .5, 2) / 1.35, px = small ? 13 : 16;
    /* 기둥 */
    for (const q of [-1, 1]) pen.box(g, cx + q * hw * 1.16 - (small ? 3 : 5), top, small ? 6 : 10, H, 3, '#cdd6de');
    /* 빛 */
    const beam = (P2, a) => { g.save(); g.globalAlpha = a; pen.area(g, P2, '#a68bee'); g.restore(); };
    beam([[cx - hw * .3, yS + 8], [cx + hw * .3, yS + 8], [cx + hw * .82, yM], [cx - hw * .82, yM]], .28);
    const lw = W / n * .5, ew = lw * k;
    bars(cx, W, n + 1).slice(0, -1).forEach(x0 => { const a = x0 + lw, b = x0 + W / (n + 1), q = hw * .6; beam([[a, yM + 5], [b, yM + 5], [cx + q, yL], [cx - q, yL]], .13); beam([[cx - q, yL], [cx + q, yL], [cx - (a - cx) * k, yW], [cx - (b - cx) * k, yW]], .16); });
    /* 등 */
    pen.box(g, cx - hw * .42, yS - (small ? 7 : 12), hw * .84, small ? 14 : 24, small ? 5 : 9, '#4b5763');
    pen.box(g, cx - hw * .3, yS + (small ? 4 : 8), hw * .6, small ? 4 : 7, 3, '#cbb8ff');
    /* 마스크: 유리판과 가리는 선 */
    pen.box(g, cx - hw, yM - (small ? 3 : 5), hw * 2, small ? 6 : 10, 2, 'rgba(172,206,236,.85)');
    for (const x of bars(cx, W, n + 1)) pen.box(g, x, yM + (small ? 1 : 2), lw, small ? 5 : 8, 1, '#2f3b46');
    /* 렌즈 묶음 */
    for (const [y, r] of [[yL - (small ? 9 : 17), .72], [yL, .84], [yL + (small ? 9 : 17), .66]]) { g.beginPath(); g.ellipse(cx, y, hw * r, small ? 5.5 : 10, 0, 0, 7); g.fillStyle = 'rgba(150,196,238,.72)'; g.fill(); g.strokeStyle = '#5b95cf'; g.lineWidth = 1.4; g.stroke(); }
    /* 웨이퍼 */
    pen.box(g, cx - hw * 1.02, yW + (small ? 4 : 7), hw * 2.04, small ? 7 : 12, 3, '#8d99a6');
    g.beginPath(); g.ellipse(cx, yW + 2, hw * .95, small ? 6 : 10, 0, 0, 7); g.fillStyle = '#b9c6d4'; g.fill(); g.strokeStyle = '#8f9fb0'; g.lineWidth = 1.2; g.stroke();
    for (const x of bars(cx, W * k, n + 1)) pen.box(g, x, yW, max(1.2, ew), small ? 3 : 5, 1, '#5d3fae');
    return {yM, yL, yW, yS, W, k};
  };
  /* 웨이퍼 단면을 크게: 순서 0 바르기 · 1 비추기 · 2 녹이기 · 3 깎기 · 4 걷어 내기 */
  const layers = (g, m, x, y, w, h, q, scale = 1) => {
    const {small} = m, n = round(clamp(3 / scale, 3, 12)), p = w / n, lw = p * .5, si = h * .34, ox = h * .2, re = h * .2, ys = y + h - si, px = small ? 13 : 15, f = q - Math.floor(q), j = Math.floor(q);
    pen.box(g, x, ys, w, si, 0, SI);
    pen.text(g, '규소', x + w / 2, ys + si * .55, px, {halo: 0, c: '#35414c', w: 600});
    const etch = j < 3 ? 0 : j === 3 ? f : 1, melt = j < 2 ? 0 : j === 2 ? f : 1, peel = j < 4 ? 0 : f < 1 && j === 4 ? f : 1;
    for (let i = 0; i < n; i++) {
      const a = x + i * p + p * .25, b = a + lw;
      g.fillStyle = OX; g.fillRect(a, ys - ox, lw, ox);
      g.fillStyle = OX; g.fillRect(x + i * p, ys - ox * (1 - etch), p * .25, ox * (1 - etch)); g.fillRect(b, ys - ox * (1 - etch), p * .25, ox * (1 - etch));
      g.fillStyle = RES; g.globalAlpha = 1 - peel; g.fillRect(a, ys - ox - re, lw, re); g.globalAlpha = 1;
      const hit = j === 1 ? f : 0, c = j === 1 ? `rgb(${[224, 138, 90].map((v, z) => round(mix(v, [176, 128, 226][z], hit))).join()})` : j > 1 ? '#b080e2' : RES;
      g.fillStyle = c; g.fillRect(x + i * p, ys - ox - re * (1 - melt), p * .25, re * (1 - melt)); g.fillRect(b, ys - ox - re * (1 - melt), p * .25, re * (1 - melt));
      if (j === 1) { g.save(); g.globalAlpha = .35 + .2 * sin(m.t * 6); g.fillStyle = '#a68bee'; g.fillRect(x + i * p, y, p * .25, ys - ox - re - y); g.fillRect(b, y, p * .25, ys - ox - re - y); g.restore(); }
      if (j === 3 && !still) for (const cxx of [x + i * p + p * .125, b + p * .125]) { const yy = y + ((m.t * 1.4 + i * .3) % 1) * (ys - ox * .5 - y); pen.dot(g, cxx, yy, small ? 1.8 : 3, '#4f7fae'); }
    }
    return {ys, ox, re};
  };
  const STAGE = ['감광액을 발라요', '무늬대로 빛을 비춰요', '빛이 닿은 곳만 녹여 내요', '덮이지 않은 곳을 깎아요', '남은 감광액을 걷어 내요'];
  const chip = {
    k: '회로 인쇄', nick: '반도체 회로 인쇄',
    s: {w: 400, r: 2}, b: {w: 400, r: 2}, act: 'w', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      w: {i: 1, at: [0, 0], n: '마스크의 선 폭', u: 'nm', min: 200, max: 800, step: 100, x0: 0, c: MASK},
      r: {i: 1, at: [0, 1], n: '렌즈로 줄이기', opts: ['1배', '½배', '¼배'], c: LENS},
      o: {at: [1, .5], n: '웨이퍼에 찍힌 선 폭', u: 'nm', c: UV, f: out, e: s => `${tint(MASK, num(s.w) + ' nm')}의 ${tint(LENS, ['1배', '½', '¼'][s.r] || '')}`},
      n: {at: [2, .5], n: '1 cm 안에 들어가는 선', u: '줄', c: SIZE, f: s => M.lines(out(s)), fmt: man, e: s => `1 cm ÷ (선 ${tint(UV, num(out(s)))} + 틈 ${num(out(s))} nm)`},
    },
    l: [['w', 'o', '무늬가 줄어들어'], ['r', 'o'], ['o', 'n', '가늘수록 많이']],
    steps: [
      {
        k: '예상', h: '머리카락 굵기 안에<br>선 500줄을 어떻게 그릴까요?', p: '휴대폰 속 반도체의 회로는 선이 아주 가늘어요. 선 폭이 100 nm(나노미터)면 머리카락 굵기(약 0.1 mm) 안에 500줄이 들어가요.',
        s: {w: 400, r: 2}, show: [], fix: 1, ui: {hair: 1}, ask: ['아주 가는 펜으로 긋는다', '빛으로 무늬를 줄여 비춘다', '작은 칼로 하나씩 깎는다'],
        a: {h: '빛과 렌즈로 무늬를<br>줄여서 한 번에 찍어요', show: [], ui: {pr: 1, one: 1}, p: ['선이 수십억 개라 하나씩 그으면 끝이 없어요. 사진처럼 한 번에 찍어요.', '맞아요. 큰 무늬를 렌즈로 줄여서 사진처럼 한 번에 찍어요.', '이렇게 가는 칼도 없고, 하나씩 깎으면 끝이 없어요. 사진처럼 한 번에 찍어요.']},
      },
      {
        k: '줄이기', h: '마스크의 무늬가<br>4분의 1로 맺혀요', p: '촛불을 렌즈에서 멀리 두면 상이 작아졌지요. 회로를 그려 둔 유리판(마스크)도 렌즈를 지나면 작은 상이 돼요. 400 nm 선이 100 nm로 줄어요.',
        s: {w: 400, r: 2}, show: ['o'], fix: 1, ui: {pr: 1, tag: 1},
      },
      {
        k: '감광액', h: '빛이 닿은 곳만<br>녹아 없어져요', p: '웨이퍼에는 빛을 받으면 성질이 변하는 감광액을 발라 둬요. 무늬대로 빛을 비추고 약품에 담그면 빛이 닿은 곳만 녹아요.',
        s: {w: 400, r: 2}, show: ['o'], lit: ['o'], fix: 1, ui: {pr: 1, lay: [0, 3]},
      },
      {
        k: '깎기', h: '남은 감광액이<br>아래층을 지켜 줘요', p: '덮이지 않은 곳만 깎고 감광액을 걷어 내면 가는 선이 남아요. 이 일을 여러 번 되풀이해 층층이 쌓아요. 이 방법을 <b>포토 리소그래피</b>라고 해요. 디스플레이 화면도 이렇게 만들어요.',
        s: {w: 400, r: 2}, show: ['o'], lit: ['o'], fix: 1, ui: {pr: 1, lay: [2, 5]},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `선 폭이 ${trim(out(s), 1)} nm면<br>1 cm에 ${man(M.lines(out(s)))} 줄이 들어가요`, p: '마스크의 선 폭과 렌즈가 줄이는 정도를 바꿔 보세요. 선이 가늘수록 같은 크기의 칩에 더 많은 회로를 넣을 수 있어요.',
        s: {w: 400, r: 2}, b: {w: 400, r: 0}, act: 'r', ui: {pr: 1, tag: 1, top: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '선과 틈을 모두 절반으로 줄이면<br>칩에 몇 배가 들어갈까요?', p: '같은 넓이의 칩에 똑같은 모양의 회로를 가로와 세로 모두 절반 크기로 줄여 찍어요.',
            s: {w: 400, r: 2}, b: {w: 400, r: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {pack: 1}, after: {pack: 2}, ask: ['2배', '4배', '8배'], ok: 1,
            yes: '맞았어요. 4배예요', yp: '가로로 2배, 세로로 2배가 들어가니 2 × 2 = 4배예요. 그래서 선을 조금만 가늘게 해도 칩의 성능이 크게 올라가요.',
            why: ['가로 한 줄만 세면 2배예요. 세로로도 줄었어요.', '', '회로는 납작하게 펼쳐져 있어요. 가로와 세로만 세면 돼요.'],
          },
          {
            h: '선을 더 가늘게 찍으려면<br>어떤 빛이 좋을까요?', p: '빛은 좁은 무늬를 지날 때 물결처럼 번져요. 번진 폭이 선보다 넓으면 이웃한 선이 붙어 버려요.',
            s: {w: 400, r: 2}, b: {w: 400, r: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {blur: 1}, after: {blur: 2}, ask: ['파장이 긴 빨간빛', '파장이 짧은 자외선', '아주 밝은 흰빛'], ok: 1,
            yes: '맞았어요. 파장이 짧은 빛이에요', yp: '파장이 짧을수록 덜 번져요. 파장 193 nm인 자외선을 많이 쓰고, 더 가는 선은 13.5 nm인 극자외선으로 찍어요. 극자외선은 유리에 흡수되어서 렌즈 대신 거울로 줄여요.',
            why: ['파장이 길수록 더 넓게 번져요.', '', '밝기를 키워도 번지는 폭은 그대로예요.'],
          },
          {
            h: '웨이퍼에 75 nm 선이<br>찍히게 하세요', p: '이 렌즈는 무늬를 4분의 1로 줄여요. 마스크의 선 폭을 정해 보세요.',
            s: {w: 600, r: 2}, b: {w: 600, r: 2}, show: [], fix: ['r'], ui: {pr: 1, tag: 2}, btn: '찍기', after: {tag: 1, top: 1},
            ok: m => m.s.w === 300, yes: '맞았어요. 300 nm예요', yp: '75 nm의 4배인 300 nm로 그리면 돼요. 마스크는 실제 회로보다 크게 만들 수 있어서 만들기도 쉽고 흠도 덜 보여요.',
            no: ({s}) => `${trim(out(s), 1)} nm로 찍혔어요. ${out(s) > 75 ? '더 가늘어야 해요.' : '너무 가늘어요.'}`,
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    draw(g, w, h, m) {
      const {A, small, s, ui, fs} = m, px = small ? 13 : 16, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 24), W = x1 - x0, top = A.y0 + (small ? 2 : 10), yb = h - (small ? 12 : 30);
      pen.fade(g, 0, 0, w, h, '#f4f1fc', '#fbf7f1');
      /* 깨끗한 방의 벽 */
      for (let x = A.x0 + 20; x < w; x += small ? 62 : 120) pen.line(g, [[x, 0], [x, h]], 'rgba(140,130,175,.13)', 1.5);
      if (ui.hair) {
        const cy = (top + yb) / 2, R = min(W * .2, (yb - top) * .4), a = x0 + W * .27, b = x0 + W * .74;
        for (let i = 0; i < 7; i++) { const x = a - R * .85 + i * R * .28; g.beginPath(); g.moveTo(x, top); g.bezierCurveTo(x + R * .3, cy - R * .4, x - R * .3, cy + R * .4, x + R * .12, yb); g.strokeStyle = i === 3 ? '#5a3c28' : 'rgba(120,88,62,.4)'; g.lineWidth = small ? 2 : 3.6; g.stroke(); }
        pen.chip(g, small ? '0.1 mm' : '머리카락 약 0.1 mm', a, top + (small ? 13 : 24), px, {c: '#5a3c28', W: w});
        card(g, b - R, cy - R, R * 2, R * 2, R);
        g.save(); g.beginPath(); g.arc(b, cy, R - 4, 0, 7); g.clip();
        g.fillStyle = '#a47f5e'; g.fillRect(b - R, cy - R, R * 2, R * 2);
        for (let i = -8; i < 9; i++) pen.line(g, [[b - R, cy + i * R * .16 + 6], [b + R, cy + i * R * .16 - 6]], 'rgba(90,60,40,.28)', 1.4);
        const q = R * 2 / 46;
        for (let i = 0; i < 24; i++) { g.fillStyle = '#efe6ff'; g.fillRect(b - R + i * 2 * q, cy - R * .42, q, R * .84); }
        g.restore();
        pen.line(g, [[a + R * .08, cy - 5], [b - R * .8, cy - R * .6]], 'rgba(90,80,120,.5)', 1.5); pen.line(g, [[a + R * .08, cy + 5], [b - R * .8, cy + R * .6]], 'rgba(90,80,120,.5)', 1.5);
        pen.chip(g, '크게 보면', b, cy - R + (small ? 13 : 24), px, {c: C.soft});
        pen.chip(g, '선 하나 100 nm', b, cy + R - (small ? 14 : 28), px, {c: UV, W: w});
        return veil(g, A.x0, h);
      }
      if (ui.pack) {
        const n = ui.pack === 2 ? 2 : 1, q = min((yb - top) * .82, W * .4), cy = (top + yb) / 2;
        [[x0 + W * .27, 1, '처음 크기'], [x0 + W * .75, ui.pack === 2 ? 2 : 0, '절반 크기로']].forEach(([cx, k, t]) => {
          pen.box(g, cx - q / 2 - 7, cy - q / 2 - 7, q + 14, q + 14, 8, '#dfe5ec'); pen.box(g, cx - q / 2, cy - q / 2, q, q, 4, '#c5d2df');
          const cell = (x, y, z) => { const L = (P, c) => pen.line(g, P.map(p => [x + p[0] * z, y + p[1] * z]), c, z * .045); pen.box(g, x + z * .3, y + z * .3, z * .4, z * .4, z * .04, '#6b57b8'); for (const v of [.38, .5, .62]) { L([[.06, v], [.3, v]], '#e0a03c'); L([[.7, v], [.94, v]], '#e0a03c'); L([[v, .06], [v, .3]], '#e0a03c'); L([[v, .7], [v, .94]], '#e0a03c'); } };
          if (k) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) cell(cx - q / 2 + i * q / k, cy - q / 2 + j * q / k, q / k); else pen.text(g, '?', cx, cy, small ? 34 : 64, {halo: 0, c: '#7d8b99', w: 600});
          pen.chip(g, t, cx, cy - q / 2 - (small ? 2 : 4), px, {c: C.ink, W: w});
        });
        return veil(g, A.x0, h);
      }
      if (ui.blur) {
        const L = ui.blur === 2 ? [['긴 파장', '#d8483a', 1.1], ['짧은 파장', UV, .28]] : [['번진 무늬', '#9aa7b3', 1.1]], q = L.length, cw = min(W / q - (small ? 8 : 24), 360), H = (yb - top) * .94;
        L.forEach(([t, c, b], i) => {
          const cx = x0 + W * (i + .5) / q, a = cx - cw / 2, y0 = top + (yb - top - H) / 2, yM = y0 + H * .3, yW = y0 + H * .86;
          card(g, a, y0, cw, H); const n = 4, p = cw * .72 / n, X = j => cx + (j - (n - 1) / 2) * p;
          pen.box(g, cx - cw * .44, yM, cw * .88, small ? 7 : 12, 1, '#c8ddef');
          for (let j = 0; j <= n; j++) pen.box(g, X(j - .5) - p * .25, yM, p * .5, small ? 7 : 12, 1, '#2f3b46');
          pen.box(g, cx - cw * .44, yW, cw * .88, small ? 8 : 14, 2, '#b9c6d4');
          for (let j = 0; j < n; j++) { for (let u = 0; u < 5; u++) { const y = y0 + H * .12 + ((u / 5 + (still ? 0 : m.t * .25)) % 1) * (yM - y0 - H * .12); pen.line(g, [[X(j) - p * .24, y], [X(j) + p * .24, y]], c, small ? 1.4 : 2.2); } g.save(); g.globalAlpha = .3; pen.area(g, [[X(j) - p * .24, yM + 8], [X(j) + p * .24, yM + 8], [X(j) + p * (.24 + b * .5), yW], [X(j) - p * (.24 + b * .5), yW]], c); g.restore(); g.save(); g.globalAlpha = b > .5 ? .55 : .95; pen.box(g, X(j) - p * (.24 + b * .24), yW, p * (.48 + b * .48), small ? 8 : 14, 2, c); g.restore(); }
          pen.chip(g, t, cx, y0 + (small ? 13 : 24), px, {c: c === '#9aa7b3' ? C.soft : c});
          pen.text(g, b > .5 ? '이웃한 선이 붙어요' : '선이 나뉘어요', cx, yW - (small ? 14 : 26), small ? 13 : 16, {c: C.ink, w: 600});
        });
        return veil(g, A.x0, h);
      }
      const two = ui.lay || ui.top, cx = x0 + W * (two ? (small ? .24 : .25) : .5), hw = min(two ? W * .19 : W * .26, small ? 74 : 170), P = printer(g, m, {cx, top: top + (small ? 6 : 10), yb: yb - (small ? 12 : 16), hw});
      const tx = cx + hw * 1.16 + (small ? 8 : 16);
      if (!two) {
        const L = (t, y, c, al) => pen.chip(g, t, small ? tx - 2 : tx, y, px, {al: 'left', c, W: w});
        L('자외선', P.yS, UV); L(ui.tag ? `마스크 ${num(s.w)} nm` : '마스크', P.yM, MASK); L(small ? '렌즈' : `렌즈 ${RATE[s.r]}`, P.yL, LENS); L(ui.tag === 1 ? `웨이퍼 ${trim(out(s), 1)} nm` : ui.tag === 2 ? '웨이퍼 ? nm' : '웨이퍼', P.yW, UV);
      }
      if (ui.lay) {
        const [a, b] = ui.lay, D = 2.1, n = b - a, all = n * D + 1.4, t = still ? 99 : m.t % all, q = min(b - .001, a + t / D), j = Math.floor(q), bx = x0 + W * .47, bw = W * .53, by = top + (small ? 2 : 8), bh = yb - by - (small ? 0 : 6);
        /* 웨이퍼의 한 부분을 크게 */
        pen.line(g, [[cx + 8, P.yW], [bx, by + bh * .3]], 'rgba(90,80,140,.4)', 1.4); pen.line(g, [[cx + 8, P.yW + 4], [bx, by + bh * .92]], 'rgba(90,80,140,.4)', 1.4);
        card(g, bx, by, bw, bh);
        const in0 = small ? 8 : 22, th = small ? 24 : 52, Q = layers(g, m, bx + in0, by + th, bw - in0 * 2, bh - th - in0, q);
        pen.text(g, `${j + 1}. ${small ? ['바르기', '비추기', '녹이기', '깎기', '걷어 내기'][j] : STAGE[j]}`, bx + in0, by + (small ? 13 : 26), small ? 13.5 : 17, {al: 'left', halo: 0, w: 600, c: j === 1 ? UV : C.ink});
        if (!small) { if (j < 4 || q % 1 < .4) pen.text(g, '감광액', bx + bw / 2, Q.ys - Q.ox - Q.re / 2, 14, {halo: 0, c: '#6b2d10', w: 600}); pen.text(g, '깎을 층', bx + bw / 2, Q.ys - Q.ox / 2, 14, {halo: 0, c: '#1f4a70', w: 600}); }
      }
      if (ui.top) {
        const q = min(yb - top - (small ? 26 : 50), W * .5), bx = x0 + W * (small ? .72 : .74), cy = top + (small ? 24 : 42) + q / 2, o = out(s), n = clamp(round(1600 / (o * 2)), 1, 16);
        pen.line(g, [[cx + 8, P.yW], [bx - q / 2, cy - q / 2]], 'rgba(90,80,140,.4)', 1.4); pen.line(g, [[cx + 8, P.yW + 4], [bx - q / 2, cy + q / 2]], 'rgba(90,80,140,.4)', 1.4);
        card(g, bx - q / 2, cy - q / 2, q, q, small ? 8 : 12);
        g.save(); g.beginPath(); g.roundRect(bx - q / 2 + 4, cy - q / 2 + 4, q - 8, q - 8, small ? 6 : 9); g.clip();
        g.fillStyle = '#c5d2df'; g.fillRect(bx - q / 2, cy - q / 2, q, q);
        const p = q * (o * 2) / 1600;
        for (let i = 0; i <= n; i++) { g.fillStyle = UV; g.fillRect(bx - q / 2 + p * (i + .25), cy - q / 2, p / 2, q); }
        g.restore();
        pen.chip(g, `선 폭 ${trim(o, 1)} nm`, bx, cy - q / 2 - (small ? 8 : 14), px, {c: UV, W: w});
        if (!small) pen.chip(g, '웨이퍼를 위에서 크게 본 모습', bx, cy + q / 2 - 4, 14, {c: C.soft, W: w});
      }
      veil(g, A.x0, h);
    },
  };
  Flow.add('P32-01', {parts: [bench, chip]});
})();
