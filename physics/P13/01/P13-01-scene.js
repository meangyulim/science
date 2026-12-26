/* P13-01 작용 반작용과 분리: 얼음판에서 서로 미는 두 사람, 뒷단을 떼어 내는 로켓. 계산은 P13-01-model.js
   주고받는 힘의 크기가 같으니 운동량도 같은 만큼 반대로 변한다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.P13_01;
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math;
  const FORCE = C.orange, FORCET = C.orangeT, P = C.plum, L = C.blue, R = C.green, MASS = '#7b5a2e', GREY = '#5d6b77';
  const at = (g, x, y, z, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(z, z); f(); g.restore(); };
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, m, h, c) => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 40, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 100, h);
  };
  const card = (g, x, y, w, h) => {
    g.save();
    g.shadowColor = 'rgba(30,50,75,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3;
    pen.box(g, x, y, w, h, 11, 'rgba(255,255,255,.96)');
    g.restore();
  };
  const joint = (a, b, p, q, k) => {
    const d = clamp(hypot(b[0] - a[0], b[1] - a[1]), 1e-3, (p + q) * .999), r = atan2(b[1] - a[1], b[0] - a[0]), c = clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1), t = r + k * Math.acos(c);
    return [a[0] + cos(t) * p, a[1] + sin(t) * p];
  };

  /* ══ 1. 얼음판에서 서로 밀기: 왼쪽 60 kg, 미는 시간 0.2초 ══ */
  const ME = 60, T0 = .2, GO = 1;
  const imp = s => M.impulse(s.F, T0), vL = s => M.speed(s.F, T0, ME), vR = s => M.speed(s.F, T0, s.b);
  /* 키는 질량의 세제곱근을 따른다: 60 kg 이면 1.7 m */
  const size = kg => Math.cbrt(kg / 60);
  const BLUE = {top: '#3f7fd0', dark: '#2f62a6', leg: '#34465a', hat: '#f2b632', skin: '#efc4a0', hair: '#4a372b'};
  const GREEN = {top: '#3f9d68', dark: '#2c7a4d', leg: '#4d4460', hat: '#e4694f', skin: '#f0c9a6', hair: '#2f2822'};
  /* 옆에서 본 스케이트 선수. (x, y) 는 날이 얼음에 닿는 자리, z 는 1 m, d 는 보는 쪽(1 오른쪽, −1 왼쪽), hand 는 손의 자리(화면 좌표) */
  const skater = (g, x, y, z, d, kg, c, o = {}) => {
    const k = z * size(kg), {lean = 0, bend = .06} = o, to = q => [(q[0] - x) / k * d, (q[1] - y) / k];
    g.save();
    g.translate(x, y);
    g.scale(k * d, k);
    oval(g, 0, .02, .42, .05, 'rgba(40,70,100,.18)');
    const hip = [-.05 - lean * .15, -.94 + bend], sh = [hip[0] + sin(lean) * .5, hip[1] - cos(lean) * .47];
    const leg = (f, col, boot) => {
      const n = joint(hip, f, .43, .42, -1);
      pen.line(g, [hip, n, f], col, .15);
      pen.line(g, [[f[0] - .02, f[1] - .02], [f[0] + .12, f[1] + .03]], boot, .1);
      pen.line(g, [[f[0] - .02, f[1] + .05], [f[0] - .02, f[1] + .09]], '#8795a1', .03);
      pen.line(g, [[f[0] + .1, f[1] + .05], [f[0] + .1, f[1] + .09]], '#8795a1', .03);
      pen.line(g, [[f[0] - .1, f[1] + .1], [f[0] + .19, f[1] + .1]], '#6e7d8a', .028);
    };
    const arm = (t, col) => {
      const s = [sh[0] + .02, sh[1] + .07], e = joint(s, t, .29, .29, t[0] < s[0] ? -1 : 1);
      pen.line(g, [s, e], col, .115);
      pen.line(g, [e, t], col, .095);
      pen.dot(g, ...t, .055, '#f6f1e6');
    };
    leg([-.2, -.11], '#2b3a4c', '#dfe5ea');
    const T = o.hand ? to(o.hand) : o.fold ? [sh[0] + .1, sh[1] + .34] : [sh[0] + .1, sh[1] + .58];
    if (o.hand) arm([T[0], T[1] + .1], c.dark);
    leg([.1, -.11], c.leg, '#f7f9fa');
    pen.line(g, [[hip[0], hip[1] + .01], [sh[0], sh[1] + .1]], c.top, .29);
    pen.line(g, [[hip[0] - .12, hip[1] + .1], [hip[0] + .13, hip[1] + .1]], c.dark, .05);
    /* 목도리와 머리 */
    pen.line(g, [[sh[0] - .06, sh[1] - .03], [sh[0] + .08, sh[1] - .02]], c.hat, .09);
    if (o.wind) pen.line(g, [[sh[0] - .05, sh[1] - .02], [sh[0] - .05 + o.wind * .14, sh[1] + .06], [sh[0] - .05 + o.wind * .3, sh[1] + .03]], c.hat, .07);
    const hx = sh[0] + .03, hy = sh[1] - .2;
    pen.dot(g, hx, hy, .115, c.skin);
    pen.area(g, [[hx + .1, hy], [hx + .15, hy + .035], [hx + .09, hy + .05]], c.skin);
    pen.line(g, [[hx - .09, hy + .04], [hx - .1, hy - .02]], c.hair, .06);
    g.beginPath(); g.arc(hx - .005, hy - .03, .125, PI * .98, PI * 2.02); g.closePath(); g.fillStyle = c.hat; g.fill();
    pen.line(g, [[hx - .12, hy - .035], [hx + .115, hy - .035]], '#fff', .045);
    pen.dot(g, hx - .02, hy - .17, .04, '#fff');
    pen.dot(g, hx + .068, hy + .005, .015, '#26313b');
    if (o.fold) { pen.line(g, [[sh[0] + .02, sh[1] + .07], [sh[0] - .06, sh[1] + .28], [sh[0] + .17, sh[1] + .27]], c.dark, .1); pen.dot(g, sh[0] + .17, sh[1] + .27, .05, '#f6f1e6'); }
    else arm(T, c.dark);
    g.restore();
  };
  const geo = m => {
    const {w, h, A, small} = m, W = w - A.x0, near = m.ui.plate || m.ui.lazy, z = W / (near ? 7.4 : 12), iy = A.y0 + (h - A.y0) * (near ? .8 : small ? .56 : .54);
    return {W, z, iy, X0: A.x0 + W * (near ? .42 : .37), ry: iy + (small ? 14 : 27), ky: small ? .95 : clamp((h - iy - 76) / 82, 1, 1.7), gap: .33};
  };
  /* 아이스링크: 관중석, 담장, 얼음 */
  const rink = (g, w, h, m, G) => {
    const {small, A} = m, {iy} = G, top = iy - (small ? 12 : 26), bh = small ? 24 : 50, y1 = top - bh, r = small ? 3.4 : 7;
    pen.fade(g, 0, 0, w, y1, '#c9d8ea', '#dfe8f2');
    for (let j = 0; r * 3.1 * j < y1 + r; j++) for (let x = A.x0 - 40 + (j % 2) * r * 1.6, i = 0; x < w + r; x += r * 3.2, i++) {
      const y = y1 - 2 - j * r * 3.1, q = (i * 7 + j * 13) % 9;
      if (q === 3) continue;
      pen.box(g, x - r * 1.05, y - r * .2, r * 2.1, r * 1.9, r * .7, ['#aebfd6', '#c4b4cf', '#d6c0a8', '#a9c6c0', '#b9c3cf'][q % 5]);
      pen.dot(g, x, y - r * .7, r * .72, '#e6d3c2');
    }
    g.fillStyle = 'rgba(223,232,242,.66)'; g.fillRect(0, 0, w, y1);
    /* 유리와 담장 */
    for (let x = A.x0 - 30; x < w; x += small ? 60 : 118) pen.box(g, x, y1 - bh * .95, small ? 1.5 : 3, bh, 0, 'rgba(255,255,255,.75)');
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, y1 - bh * .95, w, bh);
    pen.box(g, 0, y1, w, bh, 0, '#f8fafb');
    pen.box(g, 0, y1, w, small ? 3 : 6, 0, '#4d86c6');
    pen.box(g, 0, top - (small ? 4 : 9), w, small ? 4 : 9, 0, '#f0c64a');
    for (let x = A.x0 - 30, i = 0; x < w; x += small ? 60 : 118, i++) {
      const c = x + (small ? 30 : 59), y = y1 + bh * .47, s = small ? 6 : 13, k = ['#bcd6ee', '#f3cfc4', '#cfe5cf'][i % 3];
      if (i % 2) R6(g, c, y, s, k); else { pen.box(g, c - s * 1.7, y - s * .5, s * 3.4, s, s * .5, k); }
      pen.line(g, [[x, y1 + 3], [x, top - 4]], '#dfe6eb', small ? 1 : 1.6);
    }
    pen.fade(g, 0, top, w, h - top, '#cfe5f2', '#eaf5fb', '#f7fbfd');
    /* 가운데 선과 날 자국 */
    pen.area(g, [[G.X0 - (small ? 2 : 4), top], [G.X0 + (small ? 2 : 4), top], [G.X0 + (small ? 4 : 9), h], [G.X0 - (small ? 4 : 9), h]], 'rgba(220,90,80,.28)');
    for (let i = 0; i < 9; i++) { const x = A.x0 + ((i * 137) % 100) / 100 * G.W, y = iy + 6 + ((i * 53) % 100) / 100 * (h - iy); pen.line(g, [[x, y], [x + (small ? 26 : 60), y - (small ? 2 : 5)]], 'rgba(255,255,255,.85)', small ? 1 : 2); }
    veil(g, m, h, '243,248,251');
  };
  /* 눈꽃 무늬 */
  const R6 = (g, x, y, s, c) => { for (let i = 0; i < 3; i++) { const a = i * PI / 3; pen.line(g, [[x - cos(a) * s, y - sin(a) * s], [x + cos(a) * s, y + sin(a) * s]], c, s * .28); } };
  /* 넓이가 운동량인 사각형: 가로는 1초 동안 가는 거리, 세로는 질량 */
  const block = (g, x, y, kg, v, d, c, t, G, m, o = {}) => {
    const {small, fs} = m, W = v * G.z, H = kg * G.ky, X = d < 0 ? x - W : x;
    pen.box(g, X, y, W, H, 3, c);
    for (let i = 1; i < v - 1e-6; i++) pen.line(g, [[x + d * i * G.z, y], [x + d * i * G.z, y + H]], 'rgba(255,255,255,.8)', small ? 1.2 : 2);
    const n = num(kg * v), inside = pen.wide(g, `${n} kg·m/s`, fs) + 10 < W ? `${n} kg·m/s` : n, px = small ? 13 : fs;
    if (!o.bare) pen.text(g, inside, X + W / 2, y + H / 2, px, {c: P, w: 600, halo: 4});
    const s = `${num(kg)} kg`, sw = pen.wide(g, s, px, 500) + 8, out = d < 0 ? X - sw > (m.A.x0 || 0) + 2 : X + W + sw < m.w - 2;
    if (out) pen.text(g, s, d < 0 ? X - 6 : X + W + 6, y + H / 2, px, {al: d < 0 ? 'right' : 'left', c: MASS, w: 500});
    pen.text(g, `${num(v, 1)} m/s`, X + W * (o.half ? .26 : .5), min(y + H + (small ? 9 : 14), m.h - 8), px, {c: t, w: 600});
    return {X, W, H};
  };
  /* 힘–시간 그래프: 위는 오른쪽 사람, 아래는 왼쪽 사람 */
  const ft = (g, m, G, u) => {
    const {s, small, fs} = m, W = small ? 236 : 372, H = min(m.h - G.iy - (small ? 14 : 34), small ? 92 : 178), x = clamp(G.X0 - W / 2, m.A.x0 + 6, m.w - W - 6), y = m.h - H - (small ? 5 : 12), px = small ? 13 : 15;
    card(g, x, y, W, H);
    const X = q => x + (small ? 58 : 84) + (W - (small ? 122 : 178)) * q, z = y + H / 2, top = H / 2 - (small ? 9 : 20), hh = top * (.42 + .58 * s.F / 750), a = X(.2), b = X(.2 + .6 * u), B = X(.8);
    pen.line(g, [[X(0), y + 7], [X(0), y + H - 7]], C.mute, 1.5);
    pen.line(g, [[X(0), z], [X(1), z]], C.mute, 1.5);
    for (const [d, c, n, t] of [[-1, 'rgba(31,127,76,.26)', '오른쪽', R], [1, 'rgba(35,96,196,.24)', '왼쪽', L]]) {
      if (u > .01) pen.area(g, [[a, z], [a, z + d * hh], [b, z + d * hh], [b, z]], c);
      pen.line(g, [[a, z], [a, z + d * hh], [B, z + d * hh], [B, z]], t, small ? 2 : 3);
      pen.text(g, n, x + (small ? 8 : 14), z + d * hh * .72, px, {al: 'left', halo: 0, c: t, w: 600});
      if (u > .97) pen.text(g, num(imp(s)), (a + B) / 2, z + d * hh / 2, small ? 14 : 18, {c: P, w: 600});
      pen.text(g, `${num(s.F)} N`, X(1) + (small ? 2 : 4), z + d * hh * .72, px, {al: 'left', halo: 0, c: FORCET, w: 600});
    }
    pen.text(g, '0.2초', X(1) + (small ? 2 : 4), z, px, {al: 'left', halo: 3, c: C.soft});
  };
  /* 화면 시계 → 실제 시간. 미는 0.2초는 5배 느리게 보여 준다 */
  const PRE = .7, SLOW = 5;
  const clock = u => (u < PRE ? -1 : u < PRE + T0 * SLOW ? (u - PRE) / SLOW : T0 + (u - PRE - T0 * SLOW) * .8);
  const CYC = PRE + T0 * SLOW + GO / .8 + 1.4;
  const push = {
    k: '서로 밀기', nick: '얼음판의 두 사람', s: {F: 600, b: 30}, b: {F: 600, b: 60}, act: 'b', cols: '1.12fr 1.1fr 1.05fr', fork: 'p',
    n: {
      F: {i: 1, at: [0, 0], n: '서로 미는 힘', u: 'N', min: 300, max: 750, step: 50, x0: 0, c: FORCE, t: FORCET},
      b: {i: 1, at: [0, 1], n: '오른쪽 사람의 질량', u: 'kg', min: 25, max: 80, step: 5, x0: 25, c: MASS},
      p: {at: [1, 0], n: '각자 얻은 운동량', u: 'kg·m/s', c: P, f: imp, e: s => `${tint(FORCET, num(s.F) + ' N')} × 0.2초`},
      va: {at: [2, 0], n: '왼쪽 사람의 속력', u: 'm/s', d: 1, c: L, f: vL, lo: () => 0, hi: () => 6.4, e: s => `${tint(P, num(imp(s)))} ÷ 60 kg`},
      vb: {at: [2, 1], n: '오른쪽 사람의 속력', u: 'm/s', d: 1, c: R, f: vR, lo: () => 0, hi: () => 6.4, e: s => `${tint(P, num(imp(s)))} ÷ ${tint(MASS, num(s.b) + ' kg')}`},
    },
    l: [['F', 'p', '0.2초 동안'], ['p', 'va', '60 kg으로 나눠요'], ['p', 'vb'], ['b', 'vb', '무거울수록 천천히']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '어른과 아이가 서로 밀면<br>누가 더 센 힘을 받을까요?', p: '얼음판 위에서 60 kg인 어른과 30 kg인 아이가 손바닥을 맞대고 밀어요. 손바닥 사이에는 힘을 재는 판이 두 장 있어요.',
        s: {F: 600, b: 30}, show: [], fix: 1, ui: {wait: 1, plate: 1}, ask: ['아이가 더 센 힘을 받는다', '어른이 더 센 힘을 받는다', '둘이 똑같은 힘을 받는다'],
        a: {h: '둘 다 똑같이<br>600 N으로 밀려요', show: [], ui: {plate: 2, hold: 1}, p: ['아이가 더 멀리 밀려나서 그렇게 보여요. 하지만 판의 눈금은 둘이 똑같아요. 방향만 반대예요.', '아이가 어른을 미는 힘도 어른이 아이를 미는 힘과 똑같아요. 방향만 반대예요.', '맞아요. 두 힘은 크기가 같고 방향이 반대예요. 이 한 쌍을 <b>작용과 반작용</b>이라고 해요.']},
        go: '그럼 왜 아이가 더 빠를까요?',
      },
      {
        k: '짝', h: '한 사람만 밀어도<br>두 사람이 함께 밀려나요', p: '아이는 팔짱만 끼고 있어요. 그래도 어른이 미는 순간 어른도 똑같은 힘으로 뒤로 밀려요. 힘은 언제나 짝으로 생기고, 짝은 서로 다른 사람에게 작용해요.',
        s: {F: 600, b: 30}, show: [], lit: ['F'], fix: 1, ui: {lazy: 1, force: 1},
      },
      {
        k: '같은 시간', h: '힘도 시간도 같으니<br>얻은 운동량이 같아요', p: '손이 닿아 있던 0.2초도 둘이 같아요. 600 N × 0.2초 = 120 kg·m/s예요. 그래프에서 위와 아래의 넓이가 똑같아요.',
        s: {F: 600, b: 30}, show: ['p'], lit: ['F', 'p'], fix: 1, ui: {ft: 1, force: 1},
      },
      {
        k: '속력', h: '운동량이 같으면<br>가벼운 쪽이 더 빨라요', p: '사각형의 세로는 질량, 가로는 속력이에요. 넓이가 똑같이 120인데 아이는 높이가 절반이라 옆으로 2배 길어요.',
        s: {F: 600, b: 30}, lit: ['p', 'va', 'vb', 'b'], fix: 1, ui: {rect: 1},
      },
      {
        k: '더하면 0', h: '두 운동량을 더하면<br>밀기 전처럼 0이에요', p: '방향까지 따져 오른쪽을 +로 하면 어른은 −120, 아이는 +120이에요. 멈춰 있던 두 사람이 서로 밀어도 합은 늘 0이에요. <b>운동량 보존 법칙</b>이라고 해요.',
        s: {F: 600, b: 30}, fix: 1, ui: {rect: 1, sum: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.b === ME ? '질량이 같으면<br>똑같은 속력으로 밀려나요' : `${s.b < ME ? '가벼운' : '무거운'} 상대는 나보다<br>${s.b < ME ? +(ME / s.b).toFixed(1) + '배 빨라요' : '천천히 밀려나요'}`), p: '초록 사각형의 아래쪽을 끌면 오른쪽 사람의 질량이 바뀌어요. 왼쪽 사람의 속력은 상대가 누구든 그대로예요. <b>m₁v₁ = m₂v₂</b>',
        s: {F: 600, b: 40}, b: {F: 600, b: 60}, ui: {rect: 1, sum: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '포탄을 쏜 대포는<br>얼마나 빠르게 밀려날까요?', p: '바퀴 달린 1000 kg 대포가 10 kg 포탄을 200 m/s로 쏘았어요.',
            s: {F: 600, b: 30}, show: [], lit: [], fix: 1, keep: 1, ui: {gun: 1}, after: {gun: 2}, then: m => { m.t = 0; }, ask: ['2 m/s', '20 m/s', '200 m/s'], ok: 0,
            yes: '맞았어요. 2 m/s로 밀려요', yp: '포탄의 운동량은 10 × 200 = 2000 kg·m/s예요. 대포도 반대쪽으로 2000을 얻으니 2000 ÷ 1000 = 2 m/s예요.',
            why: ['', '운동량을 다시 나눠 보세요. 10 × 200을 대포의 질량으로 나눠요.', '운동량의 크기가 같은 것이지 속력이 같은 것은 아니에요.'],
          },
          {
            h: '줄을 한 사람만 당기면<br>누가 움직일까요?', p: '두 사람이 줄의 양 끝을 잡고 얼음 위에 서 있어요. 왼쪽 사람만 줄을 당기고, 오른쪽 사람은 놓치지 않게 잡고만 있어요.',
            s: {F: 600, b: 30}, show: [], lit: [], fix: 1, keep: 1, ui: {rope: 1}, after: {rope: 2}, then: m => { m.t = 0; }, ask: ['당긴 왼쪽 사람만', '끌려오는 오른쪽 사람만', '두 사람 모두'], ok: 2,
            yes: '맞았어요. 둘 다 끌려와요', yp: '밀 때와 같아요. 줄이 두 사람을 똑같은 힘으로 서로에게 당겨요. 가벼운 사람이 더 빨리 움직이니 무거운 사람 가까이에서 만나요.',
            why: ['당기는 힘은 오른쪽 사람에게도 작용해요.', '왼쪽 사람이 줄을 당기면 줄도 왼쪽 사람을 당겨요.', ''],
          },
          {
            h: '1초 뒤 깃발에 닿게<br>미는 힘을 맞춰 보세요', p: '40 kg인 친구 앞 3 m에 깃발이 있어요. 손을 뗀 뒤 1초 만에 지나가려면 얼마나 세게 밀어야 할까요?',
            s: {F: 400, b: 40}, b: {F: 400, b: 40}, act: 'F', show: [], fix: ['b'], ui: {flag: 3, wait: 1}, btn: '밀기', throw: m => { m.t = PRE; return T0 * SLOW + GO / .8 + .35; }, after: {rect: 1, flag: 3, wait: 0},
            ok: m => abs(m.s.F - 600) < 1, yes: '맞았어요. 600 N이에요', yp: '3 m/s가 되어야 하니 운동량은 40 × 3 = 120 kg·m/s예요. 0.2초 동안 밀었으니 120 ÷ 0.2 = 600 N이에요.',
            no: ({s}) => (s.F < 600 ? `1초 동안 ${trim(vR(s), 2)} m만 갔어요. 더 세게 밀어 보세요.` : `1초 동안 ${trim(vR(s), 2)} m나 갔어요. 조금 약하게 밀어 보세요.`),
          },
          {
            h: '얼음 위에 가만히 선 사람.<br>중력의 짝은 어느 힘일까요?', p: '지구가 사람을 아래로 당기고 있어요. 이 힘과 작용 반작용인 힘을 골라 보세요.',
            s: {F: 600, b: 30}, show: [], lit: [], fix: 1, keep: 1, ui: {pair: 1}, after: {pair: 2}, ask: ['얼음이 사람을 떠받치는 힘', '사람이 얼음을 누르는 힘', '사람이 지구를 당기는 힘'], ok: 2,
            yes: '맞았어요.<br>사람도 지구를 당겨요', yp: '짝은 「누가 누구를」을 뒤집은 힘이에요. 떠받치는 힘은 중력과 함께 한 사람에게 작용해서 평형을 이루는 힘이라 짝이 아니에요.',
            why: ['크기가 같고 방향도 반대지만 두 힘이 모두 사람에게 작용해요. 짝은 서로 다른 물체에 작용해야 해요.', '이 힘은 얼음이 사람을 떠받치는 힘의 짝이에요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'b', x: G.X0 + (G.gap + vR(m.s) * .74) * G.z, y: G.ry + m.s.b * G.ky, r: 34}]; },
    pull(m, id, x, y) { const G = geo(m); m.set({b: clamp(round((y - G.ry) / G.ky / 5) * 5, 25, 80)}, 'b'); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo(m), {z, iy, X0} = G, px = small ? 13 : fs;
      if (ui.gun) return cannon(g, w, h, m);
      if (ui.pair) return standing(g, w, h, m);
      rink(g, w, h, m, G);
      if (ui.rope) return rope(g, w, h, m, G);
      let u = m.t % CYC;
      if (ui.wait) u = ui.wait === 1 && !m.ui.go ? 0 : m.t;
      if (ui.wait === 0 && 'flag' in ui) u = min(m.t, CYC - .2);
      if (still || m.hold) u = CYC - .2;
      let t = clock(u);
      if (ui.hold) t = T0 * .5 * (1 - cos(min(1, m.t) * PI)) * .5;
      const tt = min(max(0, t), T0 + GO), dL = M.moved(s.F, T0, ME, tt), dR = M.moved(s.F, T0, s.b, tt), xL = X0 - (G.gap + dL) * z, xR = X0 + (G.gap + dR) * z, touch = t <= T0, hL = size(ME), hR = size(s.b);
      const vl = t < 0 ? 0 : s.F / ME * min(tt, T0), vr = t < 0 ? 0 : s.F / s.b * min(tt, T0);
      if (ui.rect) {
        const e = clamp((t - T0) / GO, 0, 1), on = still || m.hold || ui.k || t >= T0;
        const a = block(g, X0 - G.gap * z, G.ry, ME, vL(s), -1, 'rgba(120,165,225,.55)', L, G, m), b = block(g, X0 + G.gap * z, G.ry, s.b, vR(s), 1, 'rgba(110,190,145,.55)', R, G, m, {half: ui.k});
        if (on && e > 0) for (const [k, d] of [[a, -1], [b, 1]]) pen.line(g, [[X0 + d * G.gap * z, G.ry - (small ? 4 : 7)], [X0 + d * (G.gap * z + k.W * e), G.ry - (small ? 4 : 7)]], d < 0 ? L : R, small ? 2.4 : 4);
      }
      if (ui.flag) {
        const x = X0 + (G.gap + M.moved(s.F, T0, s.b, T0) + ui.flag) * z, H = z * 1.9;
        pen.line(g, [[x, iy - 2], [x, iy - H]], '#76838f', small ? 2 : 3.4);
        pen.area(g, [[x, iy - H], [x + z * .62, iy - H + z * .2], [x, iy - H + z * .42]], C.red);
        if (!ui.rect) { const y = iy + (small ? 12 : 22); pen.span(g, X0 + G.gap * z, y, x, y, GREY, small ? 2 : 2.6, 5); pen.chip(g, '3 m', (X0 + G.gap * z + x) / 2, y + (small ? 16 : 24), fs, {c: GREY, W: w}); }
      }
      /* 두 사람: 손바닥이 닿은 자리는 키에 맞춰 나눈다 */
      const cy = iy - mix(1.12 * hL, 1.12 * hR, .5) * z, g0 = xR - xL, cx = xL + g0 * hL / (hL + hR), away = clamp((t - T0) * 4, 0, 1);
      const reach = (x, d, H) => [mix(cx, x + d * .5 * H * z, away), mix(cy, iy - 1.06 * H * z, away)];
      const ln = touch ? .16 - .1 * clamp(t / T0, 0, 1) : mix(.06, -.1, away), wd = t > T0 ? .8 : 0;
      skater(g, xL, iy, z, 1, ME, BLUE, {lean: ln, bend: touch ? .1 : .05, wind: wd, hand: ui.lazy && touch ? [xR - .16 * hR * z, iy - 1.12 * hR * z] : reach(xL, 1, hL)});
      skater(g, xR, iy, z, -1, s.b, GREEN, ui.lazy ? {lean: touch ? 0 : -.08, fold: 1, bend: .05, wind: wd} : {lean: ln, bend: touch ? .1 : .05, wind: wd, hand: reach(xR, -1, hR)});
      const aw = small ? 4 : 7, yL = iy - 1.7 * hL * z - (small ? 10 : 20), yR = yL, kf = z * 1.9 / 600, L0 = small ? 21 : 24;
      if (ui.plate) {
        const q = small ? 3 : 6, H = z * .42;
        for (const d of [-1, 1]) pen.box(g, cx + (d < 0 ? -q : 0), cy - H / 2, q, H, 1.5, d < 0 ? L : R);
      }
      const show = ui.plate === 2 || (ui.force && t >= 0 && touch) || (ui.ft && touch && t >= 0) || (ui.rect && touch && t >= 0);
      if (show) {
        const f = ui.plate === 2 ? clamp(m.t * 2, 0, 1) : 1, len = s.F * kf * f;
        pen.arrow(g, xL + z * .1, yL, xL + z * .1 - len, yL, FORCE, aw);
        pen.arrow(g, xR - z * .1, yR, xR - z * .1 + len, yR, FORCE, aw);
        if (f > .7) { pen.chip(g, `${num(s.F)} N`, xL + z * .1 - len, yL - L0, fs, {c: FORCET, W: w, al: small ? 'left' : 'center'}); pen.chip(g, `${num(s.F)} N`, xR - z * .1 + len, yR - L0, fs, {c: FORCET, W: w}); }
      } else if (ui.plate === 1) {
        pen.chip(g, '? N', xL - z * .7, yL, fs, {c: FORCET, W: w}); pen.chip(g, '? N', xR + z * .7, yL, fs, {c: FORCET, W: w});
      } else if (ui.wait === 1 && u < PRE) {
        pen.chip(g, '60 kg', xL - z * (small ? .75 : .3), yL, fs, {c: MASS, W: w}); pen.chip(g, `${num(s.b)} kg`, xR + z * (small ? .75 : .3), yL, fs, {c: MASS, W: w});
      }
      if (t > T0) {
        const Y = small ? yL + 4 : yL, q = ui.rect ? 0 : 1;
        if (q) { pen.chip(g, `${num(vL(s), 1)} m/s`, xL, Y, fs, {c: L, W: w}); pen.chip(g, `${num(vR(s), 1)} m/s`, xR, iy - 1.7 * hR * z - (small ? 8 : 20), fs, {c: R, W: w}); }
      }
      if (touch && t >= 0 && !ui.hold && !ui.plate) pen.chip(g, '5배 느리게', w - (small ? 6 : 24), A.y0 + (small ? 12 : 26), small ? 13 : 15, {al: 'right', c: GREY, W: w});
      if (ui.ft) ft(g, m, G, t < 0 ? 0 : clamp(t / T0, 0, 1));
      if (ui.sum) {
        /* 두 운동량을 0 을 가운데 둔 막대로 */
        const y = A.y0 + (small ? 14 : 34), K = min(G.W * .3, small ? 118 : 250) / 150, l = imp(s) * K * clamp(t < 0 ? 0 : t / T0, 0, 1), H = small ? 15 : 24, q = t > T0 * .98;
        if (l > 1) { pen.box(g, X0 - l, y - H / 2, l, H, 3, '#86abe6'); pen.box(g, X0, y - H / 2, l, H, 3, '#84c6a1'); }
        pen.line(g, [[X0, y - H * .85], [X0, y + H * .85]], C.ink, small ? 2 : 3);
        if (q) { pen.text(g, `−${num(imp(s))}`, X0 - l / 2, y, small ? 13 : 17, {c: L, w: 600, halo: 3}); pen.text(g, `+${num(imp(s))}`, X0 + l / 2, y, small ? 13 : 17, {c: R, w: 600, halo: 3}); }
        pen.chip(g, '합 0', X0 + (small ? 0 : 0), y + H * .85 + (small ? 13 : 20), fs, {c: P, W: w});
      }
      if (ui.k) for (const k of push.knobs(m)) pen.knob(g, k.x, k.y, R, 'y', m.hot || m.hold, small ? 11 : 13);
    },
  };

  /* 문제: 대포의 반동 */
  const cannon = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, gy = h * (small ? .8 : .76), z = small ? 36 : 74, on = ui.gun === 2, t = on ? (still ? 9 : m.t % 5) : 0, X = A.x0 + W * .3, back = on ? min(t, 1.6) * 2 * z * .32 : 0;
    pen.fade(g, 0, 0, w, gy, '#cfe6f8', '#f4f9fc');
    pen.area(g, [[0, gy], [A.x0, gy - h * .1], [A.x0 + W * .24, gy - h * .17], [A.x0 + W * .5, gy - h * .07], [A.x0 + W * .78, gy - h * .15], [w, gy - h * .06], [w, gy]], '#cfe3cb');
    pen.fade(g, 0, gy, w, h - gy, '#a9cf8e', '#94bf7a');
    veil(g, m, h, '246,250,252');
    const x = X - back, y = gy;
    if (on && back > 2) pen.line(g, [[X - z * .3, y + 3], [x - z * .3, y + 3]], 'rgba(90,70,40,.35)', small ? 4 : 8);
    at(g, x, y, z, 0, () => {
      oval(g, 0, .02, 1.5, .1, 'rgba(40,60,30,.25)');
      pen.area(g, [[-1.5, -.02], [-1.35, -.2], [.2, -.75], [.35, -.55]], '#8a5a2c');
      g.save(); g.translate(.05, -.86);
      pen.area(g, [[-1.05, -.25], [1.55, -.17], [1.55, .17], [-1.05, .25]], '#46525d');
      pen.area(g, [[-1.05, -.25], [1.55, -.17], [1.55, -.07], [-1.05, -.1]], '#6b7883');
      for (const a of [-.95, -.2, .7]) pen.box(g, a, -.27, .12, .54, .04, '#38434d');
      pen.box(g, 1.43, -.24, .2, .48, .05, '#38434d'); pen.dot(g, -1.12, 0, .13, '#38434d'); pen.dot(g, -1.3, 0, .09, '#38434d');
      g.restore();
      const r = -back / z / .55;
      pen.dot(g, 0, -.55, .55, '#6f4520'); pen.dot(g, 0, -.55, .44, '#d9ecf7');
      for (let i = 0; i < 6; i++) pen.line(g, [[0, -.55], [cos(r + i * PI / 3) * .47, -.55 + sin(r + i * PI / 3) * .47]], '#8a5a2c', .08);
      pen.dot(g, 0, -.55, .13, '#6f4520');
    });
    const my = y - .86 * z, mx = x + 1.7 * z, bx = on ? min(X + 1.75 * z + t * W * .62, w + 60) : X + 2.05 * z;
    if (on && t < .55 && !still) for (let i = 0; i < 9; i++) oval(g, X + 1.8 * z + ((i * 37) % 50) / 50 * z * 1.1 * (t + .3) * 2, my + (((i * 23) % 40) / 40 - .5) * z * (.3 + t), z * (.12 + t * .4), z * (.1 + t * .34), `rgba(235,238,240,${.8 - t * 1.4 > 0 ? (.8 - t * 1.4).toFixed(2) : 0})`);
    const shown = still ? w - (small ? 70 : 170) : bx;
    if (shown < w + 40) pen.ball(g, shown, my, z * .16, '#333d46');
    const cy = my - z * .62;
    if (!on) { pen.chip(g, '대포 1000 kg', X - z * .2, cy - z * .1, fs, {c: MASS, W: w}); pen.chip(g, small ? '10 kg' : '포탄 10 kg', bx + z * .1, my - z * (small ? .62 : .42), fs, {c: MASS, W: w}); pen.arrow(g, bx + z * .3, my, bx + z * 2.2, my, R, small ? 4 : 7); pen.chip(g, '200 m/s', bx + z * 2.4, my, fs, {al: 'left', c: R, W: w}); pen.arrow(g, X - z * 1.5, my, X - z * 2.1, my, L, small ? 4 : 7); pen.chip(g, '?', X - z * 2.2, my, fs, {al: 'right', c: L, W: w}); }
    else {
      pen.arrow(g, x - z * 1.5, my, x - z * 2.05, my, L, small ? 4 : 7); pen.chip(g, '2 m/s', x - z * 1.2, my - z * .62, fs, {c: L, W: w});
      /* 넓이가 아니라 길이로: 두 운동량이 같다 */
      const K = small ? 104 : 230, yb = A.y0 + (small ? 16 : 40), c = A.x0 + W * .5, H = small ? 16 : 26;
      pen.box(g, c - K, yb - H / 2, K, H, 3, '#86abe6'); pen.box(g, c, yb - H / 2, K, H, 3, '#84c6a1'); pen.line(g, [[c, yb - H * .8], [c, yb + H * .8]], C.ink, small ? 2 : 3);
      pen.text(g, small ? '1000 × 2' : '대포 1000 × 2 = 2000', c - K / 2, yb, px13(m), {c: L, w: 600, halo: 3}); pen.text(g, small ? '10 × 200' : '포탄 10 × 200 = 2000', c + K / 2, yb, px13(m), {c: R, w: 600, halo: 3});
    }
  };
  const px13 = m => (m.small ? 13 : m.fs);

  /* 문제: 줄을 한 사람만 당기기 */
  const rope = (g, w, h, m, G) => {
    const {small, fs, ui, s} = m, {z, iy} = G, on = ui.rope === 2, D = min(6.6, G.W / z - 3), x1 = m.A.x0 + (G.W - D * z) / 2, x2 = x1 + D * z, near = 1.1, go = D - near, tm = 2.2, u = on ? (still ? 1 : clamp((m.t % 4.4) / tm, 0, 1)) : 0, q = u * u, a = go * q * s.b / (ME + s.b), b = go * q * ME / (ME + s.b);
    const xl = x1 + a * z, xr = x2 - b * z, hy = iy - 1.0 * z, hl = [xl + .46 * z, hy], hr = [xr - .4 * z, iy - .84 * z];
    pen.line(g, [hl, hr], '#b98c4e', small ? 2.6 : 5);
    pen.line(g, [hl, [hl[0] - z * .28, hl[1] + z * .3], [hl[0] - z * .1, iy - z * .1]], '#b98c4e', small ? 2 : 4);
    skater(g, xl, iy, z, 1, ME, BLUE, {lean: -.16, bend: .1, hand: hl});
    skater(g, xr, iy, z, -1, s.b, GREEN, {lean: -.06, bend: .06, hand: hr});
    const y = iy - 1.7 * z - (small ? 12 : 24);
    if (!on) { pen.chip(g, '당겨요', xl, y, fs, {c: L, W: w}); pen.chip(g, '잡고만 있어요', xr, y + z * .2, fs, {c: R, W: w}); return; }
    if (u < .98) { const yy = iy - .52 * z, l = clamp((xr - xl) / 2 - z * .36, 0, z * 1.1); pen.arrow(g, xl + z * .3, yy, xl + z * .3 + l, yy, FORCE, small ? 4 : 7); pen.arrow(g, xr - z * .3, yy, xr - z * .3 - l, yy, FORCE, small ? 4 : 7); }
    const yy = iy + (small ? 14 : 30);
    pen.line(g, [[x1, yy], [xl, yy]], L, small ? 3 : 5); pen.line(g, [[x2, yy], [xr, yy]], R, small ? 3 : 5);
    pen.dot(g, x1, yy, small ? 4 : 6, L); pen.dot(g, x2, yy, small ? 4 : 6, R);
    if (u > .98) { pen.chip(g, '60 kg', (x1 + xl) / 2, yy + (small ? 18 : 28), fs, {c: L, W: w}); pen.chip(g, '30 kg은 2배 멀리', (x2 + xr) / 2, yy + (small ? 18 : 28), fs, {c: R, W: w}); }
  };

  /* 문제: 가만히 선 사람이 받는 힘과 그 짝 */
  const standing = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, on = ui.pair === 2, cx = A.x0 + W * (small ? .5 : .48), z = small ? 56 : 118, iy = A.y0 + (h - A.y0) * (small ? .56 : .6), Rr = W * 1.25, k = small ? 4 : 7;
    pen.fade(g, 0, 0, w, h, '#d5e6f5', '#f2f8fc');
    for (const [x, y, r] of [[.12, .2, 1], [.86, .3, 1.3], [.7, .1, .8]]) oval(g, A.x0 + W * x, A.y0 + (h - A.y0) * y, W * .07 * r, W * .018 * r, 'rgba(255,255,255,.8)');
    /* 둥근 지구 */
    g.save(); g.beginPath(); g.arc(cx, iy + Rr, Rr, 0, 7); const q = g.createRadialGradient(cx, iy + Rr, Rr * .72, cx, iy + Rr, Rr); q.addColorStop(0, '#7fb2d8'); q.addColorStop(.9, '#9cc7e4'); q.addColorStop(1, '#e8f4fb'); g.fillStyle = q; g.fill(); g.restore();
    g.beginPath(); g.arc(cx, iy + Rr, Rr, PI, 0); g.strokeStyle = '#fff'; g.lineWidth = small ? 3 : 7; g.stroke();
    veil(g, m, h, '240,247,251');
    skater(g, cx, iy, z, 1, ME, BLUE, {bend: .03});
    const y0 = iy - .82 * z, l = z * .72, dx = z * .08;
    pen.arrow(g, cx - dx, y0, cx - dx, y0 + l, FORCE, k);
    pen.chip(g, '지구가 사람을 당기는 힘', cx - z * .62, y0 + l * .55, fs, {al: 'right', c: FORCET, W: w});
    pen.arrow(g, cx + dx * 2.2, iy, cx + dx * 2.2, iy - l, '#76838f', k);
    if (!small || !on) pen.chip(g, small ? '떠받치는 힘' : '얼음이 사람을 떠받치는 힘', cx + z * .62, iy - l * .62, fs, {al: 'left', c: GREY, W: w});
    if (on) {
      const yy = h - (small ? 12 : 26), f = still ? 1 : clamp(m.t * 1.6, 0, 1);
      pen.dot(g, cx, yy, small ? 5 : 8, FORCE); pen.arrow(g, cx, yy, cx, yy - l * f, FORCE, k);
      pen.chip(g, '사람이 지구를 당기는 힘', cx + z * .3, yy - l * .5, fs, {al: 'left', c: FORCET, W: w});
      pen.chip(g, '작용 반작용', cx - z * .62, yy - l * .5, fs, {al: 'right', c: P, W: w});
    }
  };

  /* ══ 2. 뒷단을 떼어 내는 로켓: 앞부분 2000 kg, 함께 100 m/s ══ */
  const M1 = 2000, V0 = 100, SPACE = '239,242,252';
  const lost = s => M.lost(s.m2, V0, s.v2), v1 = s => M.front(M1, s.m2, V0, s.v2), man = p => trim(p / 1e4, 1) + '만';
  const geo2 = m => {
    const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0;
    const big = !m.ui.bar;
    return {W, y: A.y0 + H * (big ? .42 : small ? .37 : .36), u: (small ? 20 : clamp(W / 18, 34, 46)) * (big ? 1.35 : 1), kv: W / (small ? 460 : 520), X: A.x0 + W * .42, by: A.y0 + H * (small ? .7 : .68), bh: small ? 17 : 28, kb: (W - (small ? 24 : 90)) / 60e4, bx: A.x0 + (small ? 12 : 34)};
  };
  const len2 = s => 1.5 + s.m2 / 1000 * .62;
  const space = (g, w, h, m, G, roll) => {
    const {A, small} = m;
    pen.fade(g, 0, 0, w, h, '#a9b9e6', '#dfe6f8');
    for (let i = 0; i < 46; i++) { const x = A.x0 + (((i * 97.3 - roll * (.4 + (i % 3) * .3)) % G.W) + G.W) % G.W, y = ((i * 61.7) % 100) / 100 * h; pen.dot(g, x, y, (i % 4 ? 1.1 : 1.9) * (small ? .8 : 1.2), 'rgba(255,255,255,.9)'); }
    /* 지구의 가장자리 */
    const r = G.W * 1.7, cx = A.x0 + G.W * .55, cy = h + r - h * (small ? .3 : .24);
    pen.dot(g, cx, cy, r + (small ? 5 : 12), 'rgba(255,255,255,.35)'); pen.dot(g, cx, cy, r, '#8fc0e6');
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    for (let i = 0; i < 9; i++) { const a = -PI / 2 + (((i * .155 - roll * .00025) % 1.1) + 1.1) % 1.1 - .55; oval(g, cx + cos(a) * r * (.985 - (i % 3) * .02), cy + sin(a) * r * (.985 - (i % 3) * .02), r * .05, r * .007, i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(150,196,140,.85)', a + PI / 2); }
    g.restore();
    veil(g, m, h, SPACE);
  };
  /* 앞부분: 오른쪽을 본다. (x, y) 는 뒤쪽 끝의 가운데, u 는 1 단위 */
  const nose = (g, x, y, u) => at(g, x, y, u, 0, () => {
    pen.box(g, -.02, -.34, .16, .68, .04, '#8e9aa8');
    pen.box(g, .1, -.42, 1.35, .84, .06, '#fbfcfd');
    g.beginPath(); g.moveTo(1.44, -.42); g.quadraticCurveTo(2.15, -.34, 2.5, 0); g.quadraticCurveTo(2.15, .34, 1.44, .42); g.closePath(); g.fillStyle = '#e4694f'; g.fill();
    g.fillStyle = 'rgba(70,95,125,.13)'; g.fillRect(.1, .14, 1.35, .28);
    pen.box(g, .1, -.42, .16, .84, 0, L); pen.dot(g, .72, -.06, .17, '#7c8b99'); pen.dot(g, .72, -.06, .125, '#cfe8f7'); pen.dot(g, 1.16, -.06, .17, '#7c8b99'); pen.dot(g, 1.16, -.06, .125, '#cfe8f7');
  });
  /* 뒷단: (x, y) 는 앞쪽 끝의 가운데, n 은 길이 */
  const rear = (g, x, y, u, n) => at(g, x, y, u, 0, () => {
    pen.area(g, [[-n + .1, -.4], [-n - .32, -.78], [-n - .32, -.4]], '#c4570a'); pen.area(g, [[-n + .1, .4], [-n - .32, .78], [-n - .32, .4]], '#c4570a');
    pen.area(g, [[-n, -.2], [-n - .42, -.34], [-n - .42, .34], [-n, .2]], '#5d6a77');
    pen.box(g, -n, -.42, n, .84, .06, '#f3f5f7');
    g.fillStyle = 'rgba(70,95,125,.13)'; g.fillRect(-n, .14, n, .28);
    pen.box(g, -.2, -.42, .16, .84, 0, FORCE); pen.box(g, -n + .16, -.42, .14, .84, 0, FORCE);
    for (let a = .75; a < n - .5; a += .62) pen.line(g, [[-a, -.4], [-a, .4]], 'rgba(90,110,130,.28)', .03);
  });
  const stage = {
    k: '움직이다 나뉘기', nick: '뒷단을 떼는 로켓', s: {v2: 80, m2: 4000}, b: {v2: 80, m2: 4000}, act: 'v2', cols: '1.12fr 1.2fr 1.1fr',
    n: {
      v2: {i: 1, at: [0, 0], n: '뒷단의 나중 속도', u: 'm/s', min: 0, max: 100, step: 10, c: FORCE, t: FORCET},
      m2: {i: 1, at: [0, 1], n: '뒷단의 질량', u: 'kg', min: 1000, max: 4000, step: 500, x0: 0, c: MASS},
      d: {at: [1, .5], n: '뒷단이 잃은 운동량', u: 'kg·m/s', c: P, f: lost, fmt: man, e: s => `${tint(MASS, num(s.m2) + ' kg')} × (100 − ${tint(FORCET, num(s.v2))}) m/s`},
      v1: {at: [2, .5], n: '앞부분의 나중 속도', u: 'm/s', c: L, f: v1, e: s => `100 + ${tint(P, man(lost(s)))} ÷ 2000 kg`},
    },
    l: [['v2', 'd', '느려진 만큼'], ['m2', 'd', '무거울수록 많이'], ['d', 'v1', '앞부분이 그대로 얻어요']],
    touch(m) { m.t = 0; },
    steps: [
      {
        k: '예상', h: '뒷단을 떼어 내면<br>앞부분의 속도는 어떻게 될까요?', p: '로켓이 100 m/s로 날고 있어요. 다 쓴 뒷단을 용수철로 뒤로 밀어 떼어 내면 뒷단은 80 m/s로 느려져요.',
        s: {v2: 80, m2: 4000}, show: [], fix: 1, ui: {join: 1, bar: 1}, ask: ['똑같이 100 m/s다', '더 빨라진다', '함께 느려진다'],
        a: {h: '앞부분은 더 빨라져요', show: ['v1'], ui: {apart: 1, vel: 1}, p: ['엔진은 껐지만 뒷단을 민 만큼 앞부분도 앞으로 밀려요. 두 사람이 서로 민 것과 같아요.', '맞아요. 뒷단을 뒤로 민 힘의 짝이 앞부분을 앞으로 밀어요. 두 사람이 서로 민 것과 같아요.', '느려진 것은 뒤로 밀린 뒷단뿐이에요. 앞부분은 그 짝인 힘을 앞으로 받아요.']},
      },
      {
        k: '잃은 만큼', h: '뒷단이 잃은 운동량을<br>앞부분이 그대로 얻어요', p: '뒷단은 1 kg마다 20씩, 모두 4000 × 20 = 8만 kg·m/s를 잃어요. 주고받는 힘과 시간이 같으니 앞부분은 똑같이 8만을 얻어요.',
        s: {v2: 80, m2: 4000}, show: ['d'], lit: ['v2', 'm2', 'd'], fix: 1, ui: {apart: 1, bar: 2, give: 1},
      },
      {
        k: '빨라진 속도', h: '얻은 운동량을 나누면<br>빨라진 속도예요', p: '8만을 앞부분의 2000 kg으로 나누면 40이에요. 100 m/s에 40을 더해 140 m/s가 돼요. 앞부분이 가벼워서 뒷단이 느려진 20보다 더 많이 빨라졌어요.',
        s: {v2: 80, m2: 4000}, lit: ['d', 'v1'], fix: 1, ui: {apart: 1, vel: 1, gain: 1},
      },
      {
        k: '합은 그대로', h: '나누어도 운동량을<br>모두 더한 값은 같아요', p: '나누기 전에는 6000 × 100 = 60만, 나눈 뒤에는 28만 + 32만 = 60만이에요. 서로 주고받기만 했으니 길이가 같아요. <b>(m₁ + m₂)v₀ = m₁v₁ + m₂v₂</b>',
        s: {v2: 80, m2: 4000}, fix: 1, ui: {apart: 1, bar: 2, vel: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v2 === 100 ? '뒷단을 밀지 않으면<br>앞부분도 그대로예요' : `뒷단이 ${num(V0 - s.v2)} 느려지면<br>앞부분은 ${trim(v1(s) - V0)} 빨라져요`), p: '주황 화살표의 끝을 끌어 뒷단의 나중 속도를 바꿔 보세요. 파란 막대와 주황 막대를 더한 길이는 늘 나누기 전과 같아요.',
        s: {v2: 50, m2: 3000}, b: {v2: 80, m2: 3000}, ui: {apart: 1, bar: 2, vel: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '공기가 없는 우주에서도<br>로켓은 왜 빨라질까요?', p: '엔진을 켜자 뒤로 뜨거운 가스가 뿜어져 나와요.',
            s: {v2: 80, m2: 2000}, show: [], lit: [], fix: 1, keep: 1, ui: {jet: 1}, after: {jet: 2}, ask: ['가스가 뒤쪽 공기를 밀어서', '로켓이 민 가스가 로켓을 밀어서', '우주에서는 힘이 없어도 빨라져서'], ok: 1,
            yes: '맞았어요. 가스가 짝이에요', yp: '로켓이 가스를 뒤로 밀면 가스도 로켓을 앞으로 밀어요. 뒤로 간 가스의 운동량만큼 로켓이 앞으로 운동량을 얻어요. 공기는 필요 없어요.',
            why: ['우주에는 밀어 줄 공기가 없어요. 로켓이 직접 미는 것은 무엇일까요?', '', '힘이 없으면 속도는 그대로예요. 로켓을 앞으로 미는 힘이 있어요.'],
          },
          {
            h: '질량이 같은 뒷단이<br>그 자리에 멈춘다면?', p: '앞부분도 뒷단도 2000 kg이고, 함께 100 m/s로 날고 있었어요. 떼어 낸 뒷단의 속도가 0이 되면 앞부분은 몇 m/s일까요?',
            s: {v2: 0, m2: 2000}, b: {v2: 0, m2: 2000}, show: [], fix: 1, ui: {join: 1, bar: 1}, after: {join: 0, apart: 1, vel: 1, bar: 2}, then: m => { m.t = 0; }, ask: ['100 m/s', '150 m/s', '200 m/s'], ok: 2,
            yes: '맞았어요. 200 m/s예요', yp: '나누기 전의 운동량 4000 × 100 = 40만을 앞부분 혼자 가져요. 40만 ÷ 2000 = 200 m/s예요.',
            why: ['뒷단이 가지고 있던 운동량은 어디로 갔을까요?', '뒷단이 잃은 운동량을 모두 앞부분이 얻어요. 절반만 센 값이에요.', ''],
          },
          {
            h: '앞부분이 130 m/s가 되게<br>뒷단을 떼어 내세요', p: '뒷단은 3000 kg이에요. 얼마나 느려지게 밀어야 할까요?',
            s: {v2: 50, m2: 3000}, b: {v2: 50, m2: 3000}, show: [], fix: ['m2'], ui: {join: 1, goal: 1, k: 1}, btn: '떼어 내기', throw: m => { m.ui.join = 0; m.ui.apart = 1; m.t = 0; return 2; }, after: {join: 0, apart: 1, vel: 1, bar: 2, k: 0},
            ok: m => m.s.v2 === 80, yes: '맞았어요. 80 m/s예요', yp: '앞부분은 2000 × 30 = 6만을 얻어야 해요. 뒷단이 6만을 잃으려면 6만 ÷ 3000 = 20만큼 느려져야 해요.',
            no: ({s}) => `앞부분이 ${trim(v1(s))} m/s가 됐어요. ${v1(s) > 130 ? '조금 약하게' : '더 세게'} 밀어 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo2(m); return [{id: 'v2', x: G.X - G.u * 2.6 + max(m.s.v2 * G.kv, 0) + (m.small ? 12 : 20), y: G.y + G.u * 1.25, r: 36}]; },
    pull(m, id, x) { const G = geo2(m); m.set({v2: clamp(round((x - (m.small ? 12 : 20) - G.X + G.u * 2.6) / G.kv / 10) * 10, 0, 100)}, 'v2'); if (!m.ui.join) m.t = min(m.t, 9); },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      /* 빗나간 뒤에는 떼어 내기 전으로 돌아간다 */
      const {s, small, fs, A} = m, ui = m.ui.wait === 1 && m.ui.goal ? {...m.ui, join: 1, apart: 0} : m.ui, G = geo2(m), {y, u, X, kv} = G, aw = small ? 4 : 7;
      space(g, w, h, m, G, still ? 0 : m.t * (small ? 40 : 70));
      if (ui.jet) return jet(g, w, h, m, G);
      const go = ui.apart ? 1 : 0, f1 = v1(s) - V0, f2 = V0 - s.v2, T = 3.6, room = min(G.W * .16, G.W * .52 - u * 2.6), k = min(.32, room / max(f1, f2, 1) / 1.6), t = go ? (still || m.hold || ui.k ? 1.6 : ui.give || ui.vel || ui.bar ? min(1.6, (m.t % T)) : 1.6) : 0;
      const x1 = X + f1 * k * t, x2 = X - f2 * k * t, n = len2(s);
      /* 떼어 낼 때의 용수철과 불꽃 */
      if (go && f2 > 0) {
        const d = x1 - x2, q = clamp(1 - t * 1.4, 0, 1);
        if (d < u * 1.1) pen.line(g, Array.from({length: 9}, (_, i) => [x2 + d * i / 8, y + (i % 2 ? 1 : -1) * u * .16]), '#6e7d8a', small ? 1.6 : 2.6);
        if (q > 0) for (let i = 0; i < 8; i++) { const a = i * PI / 4; pen.dot(g, X + cos(a) * u * (.3 + t), y + sin(a) * u * (.5 + t), u * .07 * q, '#f7c64f'); }
      }
      rear(g, x2, y, u, n); nose(g, x1, y, u);
      const ya = y - u * 1.02, yb = y + u * 1.25 + (small ? 4 : 0), gx = X - u * 2.6;
      if (ui.join && !ui.k) { pen.arrow(g, X - 50 * kv, ya, X + 50 * kv, ya, C.ink, aw); pen.chip(g, '함께 100 m/s', X, ya - (small ? 20 : 26), fs, {W: w}); if (!small) pen.chip(g, `앞부분 2000 kg`, X + u * 1.4, yb, fs, {c: L, W: w}); if (!small) pen.chip(g, `뒷단 ${num(s.m2)} kg`, X - u * n / 2 - 40, yb, fs, {c: FORCET, W: w}); }
      if (ui.give && t < 1.2) { const l = u * 1.8; pen.arrow(g, x2 - u * .4, ya, x2 - u * .4 - l, ya, P, aw); pen.arrow(g, x1 + u * .4, ya, x1 + u * .4 + l, ya, P, aw); }
      if (ui.vel || ui.goal || ui.k) {
        const l1 = v1(s) * kv, xs = min(x1 + u * .2, w - l1 - (small ? 78 : 96));
        if (!ui.join && go) {
          pen.line(g, [[xs, ya + (small ? 7 : 13)], [xs + V0 * kv, ya + (small ? 7 : 13)]], 'rgba(80,95,110,.45)', small ? 2.4 : 4);
          pen.arrow(g, xs, ya, xs + l1, ya, L, aw);
          pen.chip(g, `${trim(v1(s))} m/s`, xs + l1 + 6, ya, fs, {al: 'left', c: L, W: w});
          if (ui.gain && f1 > 0) { pen.span(g, xs + V0 * kv, ya - (small ? 10 : 16), xs + l1, ya - (small ? 10 : 16), P, small ? 2 : 3, small ? 4 : 6); pen.text(g, `+${trim(f1)}`, xs + (V0 + f1 / 2) * kv, ya - (small ? 20 : 34), fs, {c: P, w: 600}); }
        }
        if (ui.goal && ui.join) { pen.arrow(g, X + u * .2, ya, X + u * .2 + 130 * kv, ya, 'rgba(35,96,196,.4)', aw); pen.chip(g, '130 m/s로', X + u * .2 + 130 * kv + 6, ya, fs, {al: 'left', c: L, W: w}); }
        const ax = gx, l2 = s.v2 * kv;
        pen.line(g, [[ax, yb + (small ? 7 : 13)], [ax + V0 * kv, yb + (small ? 7 : 13)]], 'rgba(80,95,110,.45)', small ? 2.4 : 4);
        if (l2 > 3) pen.arrow(g, ax, yb, ax + l2, yb, FORCE, aw); else pen.dot(g, ax, yb, small ? 4 : 6, FORCE);
        pen.chip(g, `${num(s.v2)} m/s`, ax - 8, yb, fs, {al: 'right', c: FORCET, W: w});
      }
      if (ui.bar) bars(g, m, G, go && ui.bar === 2 ? 1 : 0, clamp(t / .8, 0, 1));
      if (ui.k) for (const q of stage.knobs(m)) pen.knob(g, q.x, q.y, FORCE, 'x', m.hot || m.hold, small ? 11 : 13);
    },
  };
  /* 운동량 막대: 위는 나누기 전, 아래는 나눈 뒤 */
  const bars = (g, m, G, after, e) => {
    const {s, ui, small, fs, A, w} = m, {bx, by, bh, kb} = G, all = (M1 + s.m2) * V0, p1 = M1 * mix(V0, v1(s), e), p2 = all - p1, px = small ? 13 : fs, gap = small ? 31 : 52;
    card(g, bx - (small ? 7 : 14), by - bh / 2 - (small ? 19 : 32), 60e4 * kb + (small ? 14 : 28), (after ? gap : 0) + bh + (small ? 25 : 44));
    pen.text(g, '운동량 (kg·m/s)', bx, by - bh / 2 - (small ? 9 : 15), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft});
    pen.box(g, bx, by - bh / 2, all * kb, bh, 3, '#c6cfd8'); pen.text(g, `나누기 전 ${man(all)}`, bx + all * kb / 2, by, px, {halo: 0, w: 600});
    if (!after) return;
    const y = by + gap, a = p2 * kb, tx = (t, x, W, c) => { if (pen.wide(g, t, px) + 4 < W) pen.text(g, t, x, y, px, {halo: 3, c, w: 600}); };
    if (a > .5) pen.box(g, bx, y - bh / 2, a, bh, 3, '#f6b98a');
    pen.box(g, bx + a, y - bh / 2, p1 * kb, bh, 3, '#8fb3ea');
    if (ui.give && e > .05) { const L0 = M1 * V0 * kb, X = bx + a, W = lost(s) * e * kb; pen.box(g, X, y - bh / 2, W, bh, 3, '#cf8fc6'); pen.text(g, man(lost(s) * e), X + W / 2, y, px, {halo: 3, c: P, w: 600}); void L0; tx(`앞부분`, X + W + (p1 * kb - W) / 2, p1 * kb - W, L); } else tx(a > .5 ? `앞부분 ${man(p1)}` : `앞부분 혼자 ${man(p1)}`, bx + a + p1 * kb / 2, p1 * kb, L);
    tx(small && ui.give ? '뒷단' : `뒷단 ${man(p2)}`, bx + a / 2, a, FORCET);
    pen.line(g, [[bx + all * kb, by - bh / 2 - 3], [bx + all * kb, y + bh / 2 + 3]], C.ink, small ? 1.4 : 2, [4, 4]);
  };
  /* 문제: 가스를 뿜는 로켓 */
  const jet = (g, w, h, m, G) => {
    const {small, fs, ui} = m, {u: u0, X} = G, u = u0, y = G.y + (small ? 6 : 14), n = len2({m2: 2000}), on = ui.jet === 2, x = X + u, tail = x - (n + .42) * u;
    for (let i = 0; i < 26; i++) { const q = ((still ? .4 : m.t * 1.3) + i / 26) % 1, L = min(u * 4.6, tail - m.A.x0 + 10); oval(g, tail - q * L, y + sin(i * i * 2.4 + i) * u * (.1 + q * .42), u * (.16 + q * .2), u * (.1 + q * .13), i % 3 ? `rgba(247,176,80,${(.75 - q * .7).toFixed(2)})` : `rgba(255,232,150,${(.85 - q * .8).toFixed(2)})`); }
    rear(g, x, y, u, n); nose(g, x, y, u);
    if (!on) return;
    const yy = y - u * 1.15, aw = small ? 4 : 7;
    pen.arrow(g, tail - u * .2, yy, tail - u * 2.4, yy, FORCE, aw); pen.arrow(g, x - u * .6, yy, x + u * 1.6, yy, L, aw);
    pen.chip(g, small ? '가스를 뒤로' : '로켓이 가스를 뒤로', tail - u * 1.3, yy - (small ? 16 : 28), fs, {c: FORCET, W: w}); pen.chip(g, small ? '로켓을 앞으로' : '가스가 로켓을 앞으로', x + u * .8, yy - (small ? 16 : 28), fs, {c: L, W: w});
  };

  Flow.add('P13-01', {parts: [push, stage]});
})();
