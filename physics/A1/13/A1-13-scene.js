/* A1-13 만유인력과 인공위성: 산꼭대기 대포, 위성 궤도, 탈출 속력. 계산은 A1-13-model.js
   위성은 계속 떨어지고 있다. 떨어지는 만큼 땅이 둥글게 굽어 내려갈 뿐이다 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.A1_13;
  const {min, max, abs, round, floor, PI, cos, sin, sqrt, hypot, atan2, ceil} = Math, TAU = 2 * PI;
  const VEL = C.blue, PULL = C.red, TIME = C.green, SOIL = '#8a5a24', DEEP = C.plum, HEAT = C.orange, HEATT = C.orangeT, GREY = '#5a6874';
  const one = k => abs(k - 1) < .005, be = t => t + (/반$|0$/.test(t) ? '이에요' : '예요');
  const oval = (g, x, y, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), r, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w = 2, dash) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  /* 흰 테를 두른 화살표 */
  const force = (g, x, y, X, Y, c, w = 6) => {
    const L = hypot(X - x, Y - y);
    if (L < 4) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = w / 2, b = w * 1.45, at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e];
    const P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], 'rgba(255,255,255,.9)', 3.4); pen.area(g, P, c);
  };
  const air = (g, w, h, a = '#bfdcf6', b = '#f3f9fe') => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, w, h); };

  /* 행성: 지구 · 달 · 화성 */
  const SKIN = [['#4f9ad8', '#2f6fb4'], ['#cfd2d6', '#a4a9b0'], ['#dd8a5c', '#b9603a']];
  const LAND = [[-.42, -.42, .42, .3, -.5], [-.2, .08, .26, .4, .3], [.44, -.3, .34, .26, .4], [.55, .22, .24, .34, -.3], [-.62, .45, .2, .14, 0], [.12, .74, .34, .14, .1]];
  const PITS = [[-.4, -.4, .2], [.3, -.52, .13], [.42, .1, .24], [-.2, .3, .16], [-.62, .16, .1], [.12, .66, .15], [.68, -.2, .09], [-.05, -.12, .09]];
  const world = (g, x, y, R, p = 0) => {
    if (p === 0) { const a = g.createRadialGradient(x, y, R * .96, x, y, R * 1.16); a.addColorStop(0, 'rgba(255,255,255,.85)'); a.addColorStop(1, 'rgba(255,255,255,0)'); pen.dot(g, x, y, R * 1.16, a); }
    const s = g.createRadialGradient(x - R * .35, y - R * .4, R * .1, x, y, R * 1.05);
    s.addColorStop(0, SKIN[p][0]); s.addColorStop(1, SKIN[p][1]);
    pen.dot(g, x, y, R, s);
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    if (p === 0) {
      for (const [a, b, c, d, r] of LAND) oval(g, x + a * R, y + b * R, c * R, d * R, '#7dbb6c', r);
      for (const [a, b, c, d, r] of LAND) oval(g, x + (a + .05) * R, y + (b + .06) * R, c * R * .5, d * R * .45, '#a9cd84', r);
      oval(g, x, y - R, R * .34, R * .1, '#fff'); oval(g, x, y + R, R * .4, R * .12, '#fff');
      for (const [a, b, c] of [[-.1, -.42, .3], [.34, .02, .26], [-.5, .24, .24], [.1, .44, .32]]) { oval(g, x + a * R, y + b * R, c * R, R * .035, 'rgba(255,255,255,.75)'); oval(g, x + (a + .08) * R, y + (b + .05) * R, c * R * .7, R * .03, 'rgba(255,255,255,.6)'); }
    } else for (const [a, b, c] of PITS) { pen.dot(g, x + a * R, y + b * R, c * R, p === 1 ? 'rgba(110,116,126,.3)' : 'rgba(130,56,28,.2)'); pen.dot(g, x + (a + .025) * R, y + (b + .025) * R, c * R * .82, p === 1 ? 'rgba(230,232,236,.4)' : 'rgba(240,170,130,.3)'); }
    const d = g.createLinearGradient(x - R * .5, y - R * .5, x + R * .9, y + R * .9);
    d.addColorStop(.45, 'rgba(20,40,80,0)'); d.addColorStop(1, 'rgba(20,40,80,.34)'); g.fillStyle = d; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    g.restore();
  };
  const shell = (g, x, y, r) => pen.ball(g, x, y, r, '#46525d');
  /* 대포: 포구가 오른쪽 */
  const cannon = (g, x, y, z) => {
    g.save(); g.translate(x, y); g.scale(z, z);
    pen.area(g, [[-20, 0], [-8, -14], [12, -14], [18, 0]], '#9b6a3c');
    pen.box(g, -18, -23, 46, 13, 5, '#37434e'); pen.box(g, 24, -25, 6, 17, 2, '#4d5b67'); pen.dot(g, -19, -16.5, 4.5, '#37434e'); pen.box(g, -14, -21, 34, 3, 1.5, 'rgba(255,255,255,.28)');
    pen.dot(g, -2, -4, 10, '#6e4726'); pen.dot(g, -2, -4, 7, '#c79a63');
    for (let i = 0; i < 3; i++) { const a = i * PI / 3; pen.line(g, [[-2 - cos(a) * 8, -4 - sin(a) * 8], [-2 + cos(a) * 8, -4 + sin(a) * 8]], '#6e4726', 2); }
    g.restore();
  };

  /* ══ 1. 산꼭대기 대포 ══ 거리의 단위는 발사점까지의 거리, 땅은 0.9 (산을 과장했다) */
  const PL = [['지구', M.M_E, M.R_E], ['달', 7.35e22, 1.74e6], ['화성', 6.42e23, 3.39e6]], GROUND = .9;
  const V1 = p => M.vCirc(PL[p][1], PL[p][2]) / 1000, V2 = p => M.vEsc(PL[p][1], PL[p][2]) / 1000;
  const qv = (v, p) => (abs(v - V1(p)) < .05 ? 1 : (v / V1(p)) ** 2);
  const KIND = ['떨어져요', '원 궤도', '타원 궤도', '탈출'], KC = [HEAT, TIME, VEL, DEEP], KT = [HEATT, TIME, VEL, DEEP];
  const kind = (v, p) => ({fall: 0, circle: 1, ellipse: 2, escape: 3})[M.classify(qv(v, p), GROUND, 1e-6)];
  const bend = s => (s.v * 1000) ** 2 / (2 * PL[s.p][2]), fall = s => M.gAt(PL[s.p][1], PL[s.p][2]) / 2;
  const ways = {}, wayOf = q => ways[round(q * 1e4)] || (ways[round(q * 1e4)] = M.trajectory(q, {ground: GROUND, rMax: 9, dt: TAU / 720, tMax: 60}));
  const SPEED = 1.25, now1 = m => (m.ui.series ? m.ui.series[m.mem.i || 0] : m.s.v);
  const farOf = q => (q <= 1.02 ? 1.1 : q >= 2 ? 3.2 : min(3.2, q / (2 - q) + .14));
  const gun = {
    k: '대포', nick: '산꼭대기 대포',
    s: {v: 7.9, p: 0}, b: {v: 5, p: 0}, act: 'v', cols: '1.1fr 1.15fr 1.25fr',
    n: {
      v: {i: 1, at: [0, 0], n: '발사 속력', u: 'km/s', min: 1, max: 12, step: .1, d: 1, x0: 0, c: VEL},
      p: {i: 1, at: [0, 1], n: '쏘는 곳', opts: ['지구', '달', '화성'], c: GREY},
      bend: {at: [1, 0], n: '1초 동안 땅이 굽은 높이', u: 'm', d: 1, c: SOIL, f: bend, e: s => `${tint(VEL, num(s.v, 1) + ' km')} 앞은 이만큼 낮아요`},
      fall: {at: [1, 1], n: '1초 동안 떨어지는 높이', u: 'm', d: 1, c: PULL, f: fall, e: s => `중력 가속도 ${num(fall(s) * 2, 1)} m/s²의 절반`},
      S: {
        at: [2, .5], n: '포탄의 길', c: TIME, col: s => KT[kind(s.v, s.p)], f: s => kind(s.v, s.p), fmt: v => KIND[round(v)], tag: () => '',
        e: s => ['땅보다 많이 떨어져요', '떨어진 만큼 땅도 굽어요', s.v < V1(s.p) ? '반대쪽에서 땅에 가까워져요' : '땅이 더 굽어서 멀어져요', '느려져도 멈추지 않아요'][kind(s.v, s.p)],
        pic(g, w, h, m) {
          const {s} = m, a = V1(s.p), b = V2(s.p), hi = b * 1.28, X = v => 8 + min(v, hi) / hi * (w - 16), y = h * .5, z = [[0, a, HEAT], [a, b, VEL], [b, hi, DEEP]];
          for (const [p, q, c] of z) pen.line(g, [[X(p) + 2, y], [X(q) - 2, y]], c, 6);
          pen.dot(g, X(a), y, 6, TIME);
          pen.text(g, num(a, 1), X(a), y + 20, 13, {halo: 0, c: TIME, w: 600}); pen.text(g, num(b, 1), X(b), y + 20, 13, {halo: 0, c: DEEP, w: 600});
          pen.area(g, [[X(s.v), y - 8], [X(s.v) - 7, y - 20], [X(s.v) + 7, y - 20]], C.ink);
        },
      },
    },
    l: [['v', 'bend'], ['p', 'bend'], ['p', 'fall'], ['bend', 'S', '땅이 굽은 만큼'], ['fall', 'S', '떨어지면 원이에요']],
    claim(m) {
      const {s} = m, k = kind(s.v, s.p), n = PL[s.p][0];
      return [`${n}에서 ${num(s.v, 1)} km/s로 쏘면<br>땅에 떨어져요`, `${n}에서 ${num(s.v, 1)} km/s로 쏘면<br>원을 그리며 돌아요`, `${n}에서 ${num(s.v, 1)} km/s로 쏘면<br>타원을 그리며 돌아요`, `${n}에서 ${num(s.v, 1)} km/s로 쏘면<br>돌아오지 않아요`][k];
    },
    enter(m) { const v = m.ui.series ? m.ui.series[0] : m.s.v; m.mem = {t: 0, rest: 0, i: 0, v, p: m.s.p, old: [], z: farOf(qv(v, m.s.p))}; },
    tick(m, e) {
      const {mem, ui, s} = m, v = now1(m);
      if (v !== mem.v || s.p !== mem.p) {
        if (s.p === mem.p && mem.shot && abs(v - mem.v) > .05 && !ui.series) { mem.old = [...mem.old.filter(a => abs(a - mem.v) > .05), mem.v].slice(-3); }
        if (s.p !== mem.p) mem.old = [];
        mem.v = v; mem.p = s.p; mem.t = 0; mem.rest = 0; mem.shot = 0;
      }
      if (ui.wait || ui.hush) { mem.t = 0; mem.z = mix(mem.z, 1.1, min(1, e * 5)); return; }
      if (ui.near) { mem.t += e * .85; if (mem.t > 4.6) mem.t = 0; return; }
      const q = qv(v, s.p), W = wayOf(q), end = W.pts[W.pts.length - 1].t;
      let z = ui.drop ? 1.3 : farOf(q);
      for (const o of [...(ui.fan || []), ...mem.old]) z = max(z, farOf(qv(o, s.p)));
      mem.z = mix(mem.z, z, still ? 1 : min(1, e * 3.5));
      mem.t += e * SPEED * (q > 1.3 ? 1.35 : 1);
      if (mem.t > .5) mem.shot = 1;
      if (W.end === 'orbit') { if (mem.t > end) { mem.t -= end; mem.lap = 1; } } else if (mem.t >= end) { mem.t = end; mem.rest += e; if (mem.rest > (ui.series ? .5 : 1.5)) { mem.rest = 0; mem.t = 0; if (ui.series && mem.i < ui.series.length - 1) mem.i++; } }
    },
    steps: [
      {
        k: '예상', h: '포탄을 점점 세게 쏘면<br>어떻게 될까요?', p: '아주 높은 산꼭대기에서 대포를 옆으로 쏴요. 공기는 없다고 생각해요. 산과 포탄은 크게 그렸어요.',
        s: {v: 4, p: 0}, show: [], ui: {hush: 1}, ask: ['아무리 세게 쏴도 땅에 떨어진다', '지구를 돌아 제자리로 온다', '지구를 떠나 곧게 날아간다'], ok: 1,
        a: {
          h: '7.9 km/s로 쏘면<br>지구를 돌아 제자리로 와요', s: {v: 7.9, p: 0}, show: ['S'], ui: {series: [5, 6.9, 7.5, 7.9]},
          p: ['약하게 쏘면 떨어져요. 세게 쏠수록 멀리 가다가, 7.9 km/s에서는 땅에 닿지 않고 한 바퀴를 돌아요.', '맞아요. 세게 쏠수록 멀리 가서 떨어지다가, 7.9 km/s에서는 땅에 닿지 않아요. 이것이 인공위성이에요.', '중력이 계속 끌어당겨서 곧게 가지는 못해요. 7.9 km/s에서는 지구를 돌아 제자리로 와요.'],
        },
        go: '왜 안 떨어질까요?',
      },
      {
        k: '굽은 땅', h: '포탄이 땅과 같은 높이로<br>날아가게 해 보세요', p: '발사 속력을 바꿔 보세요. 포탄은 어떤 속력으로 쏴도 1초에 4.9 m 떨어져요. 땅도 둥글어서 멀리 갈수록 낮아져요. 높이는 크게 그렸어요.',
        s: {v: 5, p: 0}, show: ['bend', 'fall'], fix: ['p'], ui: {near: 1}, need: m => !m.tw && abs(m.s.v - 7.9) < .05 && !m.hold,
        a: {h: '떨어지는 만큼<br>땅도 굽어 내려가요', show: ['bend', 'fall', 'S'], ui: {near: 1}, p: '7.9 km/s면 1초에 7.9 km를 가요. 그만큼 앞의 땅은 4.9 m 낮아요. 떨어진 높이와 같아서 땅과의 거리가 그대로예요.'},
      },
      {
        k: '떨어지는 중', h: '인공위성은 지금도<br>떨어지고 있어요', p: '점선은 중력이 없을 때 갈 길이에요. 위성은 늘 점선에서 지구 쪽으로 떨어져 있어요. 위성에 작용하는 힘은 중력 하나뿐이고, 앞으로 미는 힘은 없어요.',
        s: {v: 7.9, p: 0}, lit: ['bend', 'fall', 'S'], ui: {drop: 1, f: 1},
      },
      {
        k: '더 세게', h: '더 세게 쏘면<br>길쭉한 타원을 돌아요', p: '7.9 km/s보다 빠르면 쏜 곳이 지구에서 가장 가까운 점이에요. 11 km/s면 아주 멀리까지 갔다가 돌아오고, 11.2 km/s부터는 돌아오지 않아요.',
        s: {v: 9, p: 0}, lit: ['v', 'bend', 'S'], ui: {fan: [7.9, 9, 10, 11, 11.2]},
      },
      {
        k: '바꿔 보기', free: 1, h: m => gun.claim(m), p: '속력과 쏘는 곳을 바꿔 보세요. 달은 중력이 약해서 1.7 km/s면 원을 돌아요. 원으로 도는 속력은 <b>v = √(GM/r)</b>이에요.',
        s: {v: 7.2, p: 0}, ui: {k: 1, f: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '달에서 쏜 포탄을<br>원으로 돌게 해 보세요', p: '발사 속력을 맞추고 쏴 보세요. 아래 두 높이가 도움이 될 거예요.',
            s: {v: 4, p: 1}, b: {v: 4, p: 1}, show: ['bend', 'fall'], fix: ['p'], ui: {wait: 1}, btn: '쏘기',
            throw: m => { const W = wayOf(qv(m.s.v, 1)), t = W.pts[W.pts.length - 1].t; return W.end === 'ground' ? t / SPEED + .4 : 4.8; },
            ok: m => kind(m.s.v, 1) === 1, yes: '맞았어요. 1.7 km/s예요', yp: '달에서는 1초에 0.8 m밖에 떨어지지 않아요. 달은 작아서 땅도 빨리 굽으니, 1.7 km/s면 떨어지는 만큼 땅이 굽어요.',
            no: m => (m.s.v < 1.7 ? '땅에 떨어졌어요. 땅이 굽은 높이가 떨어진 높이보다 작아요.' : '너무 빨라요. 땅이 굽은 높이가 떨어진 높이보다 커서 멀어져요.'),
          },
          {
            h: '원을 도는 위성에는<br>어떤 힘이 작용할까요?', p: '엔진은 껐고 공기도 없어요.',
            s: {v: 7.9, p: 0}, b: {v: 7.9, p: 0}, show: [], fix: 1, ui: {sat: 1}, after: {f: 1, drop: 1},
            ask: ['중력과 앞으로 미는 힘', '중력 하나', '중력과 바깥으로 당기는 힘', '아무 힘도 없다'], ok: 1, yes: '맞았어요. 중력 하나예요', yp: '중력이 속도의 방향을 계속 꺾어서 원을 돌아요. 원으로 도는 데 필요한 구심력을 중력이 그대로 맡아요.',
            why: ['앞으로 가는 데는 힘이 필요 없어요. 밀지 않아도 가던 속도로 계속 가요.', '', '바깥으로 당기는 힘이 있다면 두 힘이 비겨서 곧게 날아가 버려요.', '아무 힘도 없으면 곧게 날아가요. 길이 휘려면 힘이 있어야 해요.'],
          },
          {
            h: '10배 무거운 포탄을<br>원으로 돌리려면요?', p: '가벼운 포탄은 7.9 km/s에서 지구를 돌았어요. 같은 산에서 쏴요.',
            s: {v: 7.9, p: 0}, b: {v: 7.9, p: 0}, show: [], fix: 1, ui: {hush: 1, heavy: 1}, after: {hush: 0, pair: 1},
            ask: ['더 빠르게 쏜다', '같은 속력으로 쏜다', '더 느리게 쏜다'], ok: 1, yes: '맞았어요. 똑같이 7.9 km/s예요', yp: '당기는 힘이 10배지만 질량도 10배라서 떨어지는 빠르기가 같아요. 그래서 가벼운 포탄과 나란히 돌아요.',
            why: ['무거우면 세게 당겨지기는 해요. 그런데 1초에 떨어지는 높이도 달라질까요?', '', '무거운 물체와 가벼운 물체를 함께 떨어뜨리면 어떻게 될지 떠올려 보세요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, fs = m.fs, W = w - A.x0, H = h - A.y0;
      if (ui.near) return slope(g, w, h, m);
      air(g, w, h);
      const k = (H - (small ? 14 : 26)) / (1.2 + mem.z), cx = A.x0 + W * (mem.z > 1.2 ? mix(.5, .42, min(1, mem.z - 1.2)) : .5), cy = A.y0 + (small ? 6 : 8) + 1.2 * k, X = x => cx + x * k, Y = y => cy - y * k, z = clamp(k / 165, small ? .36 : .5, 1.15), R = GROUND * k;
      const path = (v, c, lw, dash, t = 1e9) => { const T = wayOf(qv(v, s.p)), L = []; for (let i = 0; i < T.pts.length && T.pts[i].t <= t; i += 4) L.push([X(T.pts[i].x), Y(T.pts[i].y)]); if (t > 1e8 || T.pts[T.pts.length - 1].t <= t) { const e = T.pts[T.pts.length - 1]; L.push([X(e.x), Y(e.y)]); } else { const e = M.at(T, t); L.push([X(e.x), Y(e.y)]); } if (L.length > 1) pen.line(g, L, c, lw, dash); return T; };
      world(g, cx, cy, R, s.p);
      /* 산과 대포 */
      const col = [['#9aa58f', '#84907b', '#fff'], ['#b3b7bd', '#9a9fa6', '#dfe2e5'], ['#c0704a', '#a65b38', '#eec0a4']][s.p], bw = .27 * k, top = Y(1), foot = Y(GROUND * .965);
      pen.area(g, [[cx - bw, foot], [cx - bw * .45, mix(foot, top, .55)], [cx - bw * .16, top], [cx + bw * .16, top], [cx + bw * .4, mix(foot, top, .6)], [cx + bw, foot]], col[0]);
      pen.area(g, [[cx + bw * .02, top], [cx + bw * .16, top], [cx + bw * .4, mix(foot, top, .6)], [cx + bw, foot], [cx + bw * .1, foot]], col[1]);
      pen.area(g, [[cx - bw * .16, top], [cx + bw * .16, top], [cx + bw * .27, mix(foot, top, .8)], [cx + bw * .1, mix(foot, top, .7)], [cx, mix(foot, top, .82)], [cx - bw * .14, mix(foot, top, .7)], [cx - bw * .29, mix(foot, top, .8)]], col[2]);
      const v = now1(m), q = qv(v, s.p), kd = kind(v, s.p);
      const label = (u, c) => { const T = wayOf(qv(u, s.p)), kk = kind(u, s.p), e = kk === 0 ? T.pts[T.pts.length - 1] : T.pts[floor(T.pts.length * (kk === 3 ? 0 : .5))]; return [T, e, c]; };
      const tags = [], seen = ui.series ? ui.series.slice(0, mem.i) : ui.fan ? ui.fan : mem.old;
      for (const u of seen) {
        if (abs(u - v) < .05 && !ui.fan) continue;
        const kk = kind(u, s.p), [, e] = label(u);
        path(u, KC[kk] + (ui.fan ? '88' : '70'), small ? 1.8 : 2.6, ui.fan ? [7, 6] : null);
        if (kk === 0) tags.push([`${num(u, 1)}`, X(e.x * .82), Y(e.y * .82), KT[kk]]);
        else if (ui.fan) { const o = {7.9: [0, -1.1], 9: [0, -1.85], 10: [1.5, -1.9], 11: [2.35, -1.3], 11.2: [2.7, -.62]}[u]; if (o) pen.chip(g, `${num(u, 1)}`, u < 9.5 ? X(o[0]) : min(X(o[0]), w - 30), min(Y(o[1]) + (u < 9.5 ? 0 : 0), h - 14), fs - 1, {c: KT[kk], W: w}); }
      }
      const ball = small ? 4.4 : 8, start = [X(0), Y(1)];
      if (ui.hush || ui.wait) {
        cannon(g, cx, top, z);
        const y = top - 16 * z, x = cx + 34 * z;
        if (ui.heavy) { shell(g, x + 14 * z, y, ball * 1.7); pen.chip(g, '10배 무거워요', x + (small ? 74 : 110), y, fs, {c: C.ink, W: w}); } else { force(g, x, y, x + v * (small ? 5 : 9), y, VEL, small ? 4 : 7); if (!ui.hush) pen.chip(g, `${num(v, 1)} km/s`, x + v * (small ? 5 : 9) + (small ? 34 : 52), y, fs, {c: VEL, W: w}); }
        return;
      }
      if (ui.sat && !ui.f) { const T = path(7.9, 'rgba(35,96,196,.35)', small ? 2 : 3), e = M.at(T, mem.t); probe(g, X(e.x), Y(e.y), small ? 7 : 13, '#c46a2c'); cannon(g, cx, top, z); return; }
      const T = path(v, KC[kd], small ? 3 : 4.5, null, mem.lap && T_(q) ? 1e9 : mem.t), e = M.at(T, mem.t), x = X(e.x), y = Y(e.y), r = hypot(e.x, e.y);
      cannon(g, cx, top, z);
      if (mem.t < .22) { const a = 1 - mem.t / .22; for (const [i, j, c] of [[38, -17, 11], [50, -22, 8], [48, -10, 7]]) pen.dot(g, cx + i * z, top + j * z, c * z * (1.4 - a * .4), `rgba(120,130,140,${.5 * a})`); }
      if (ui.drop) {
        /* 점선: 중력이 없을 때 갈 길, 붉은 선: 그동안 떨어진 거리 */
        const D = .78;
        for (let i = 0; i < 8; i++) {
          const t0 = i * D, t1 = min(mem.lap ? 1e9 : mem.t, t0 + D);
          if (t1 <= t0) break;
          const live = mem.t >= t0 && mem.t < t0 + D, a = M.at(T, t0), t = live ? mem.t : t0 + D;
          if (!live && t0 + D > TAU) continue;
          const b = M.at(T, t), d = t - t0, L = [a.x + a.vx * d, a.y + a.vy * d];
          pen.line(g, [[X(a.x), Y(a.y)], [X(L[0]), Y(L[1])]], live ? '#5a6874' : 'rgba(90,104,116,.45)', live ? 2.4 : 1.6, [6, 5]);
          pen.line(g, [[X(L[0]), Y(L[1])], [X(b.x), Y(b.y)]], live ? PULL : 'rgba(194,58,43,.4)', live ? (small ? 3 : 5) : 2);
          if (live && d > .4) { const u = hypot(L[0], L[1]); pen.chip(g, '떨어진 거리', clamp(X(L[0] / u * (u + (small ? .24 : .17))), A.x0 + 50, w - 50), clamp(Y(L[1] / u * (u + (small ? .2 : .13))), A.y0 + 12, h - 14), fs, {c: PULL, W: w}); }
        }
      }
      if (ui.f) {
        const lv = k * .34, lf = k * .27 / r ** 2;
        force(g, x, y, x + e.vx * lv, y - e.vy * lv, VEL, small ? 4 : 6);
        force(g, x, y, x - e.x / r * lf, y + e.y / r * lf, PULL, small ? 4 : 6);
      }
      if (ui.sat || ui.drop) probe(g, x, y, small ? 7 : 13, '#c46a2c');
      else if (ui.pair) { shell(g, x, y, ball * 1.7); const o = M.at(T, max(0, mem.t - .16)); if (mem.t > .16) shell(g, X(o.x), Y(o.y), ball * .8); }
      else shell(g, x, y, ball);
      if (T.end === 'ground' && mem.t >= T.pts[T.pts.length - 1].t - 1e-6) {
        for (let i = 0; i < 7; i++) { const a = atan2(e.y, e.x) + (i - 3) * .32, L = (small ? 9 : 18) * (.6 + min(1, mem.rest * 3) * .6); pen.line(g, [[x + cos(a) * 5, y - sin(a) * 5], [x + cos(a) * L, y - sin(a) * L]], HEAT, small ? 2 : 3); }
      }
      if (!ui.drop && !ui.sat && !ui.pair && !(ui.fan && small)) {
        const u = kd === 3 && r > 3 ? null : 1;
        if (u) pen.chip(g, `${num(hypot(e.vx, e.vy) * V1(s.p), 1)} km/s`, clamp(x + e.x / r * (small ? 38 : 62), A.x0 + 46, w - 46), clamp(y - e.y / r * (small ? 18 : 34), A.y0 + 12, h - 14), fs, {c: VEL, W: w});
      }
      for (const [a, X_, Y_, c] of tags) pen.chip(g, a, X_, Y_, fs - 1, {c, W: w});
      if (ui.fan && !small) pen.chip(g, '단위 km/s', A.x0 + W * .9, A.y0 + 20, 14, {c: C.soft, w: 500, W: w});
    },
  };
  const T_ = q => q < 2;
  const probe = (g, x, y, r, c) => { pen.box(g, x - r * 1.8, y - r * .42, r * 3.6, r * .84, 2, '#4e78c4'); for (const i of [-1.4, -1, 1, 1.4]) pen.line(g, [[x + i * r, y - r * .42], [x + i * r, y + r * .42]], 'rgba(255,255,255,.55)', 1); pen.box(g, x - r * .62, y - r * .72, r * 1.24, r * 1.44, 3, c); pen.dot(g, x, y, r * .28, '#fff'); };
  /* 가까이에서 본 땅: 1초마다 떨어진 높이와 땅이 굽은 높이 */
  const slope = (g, w, h, m) => {
    const {s, small, mem, A} = m, fs = m.fs, W = w - A.x0, H = h - A.y0, x0 = A.x0 + W * (small ? .1 : .1), px = W * (small ? .27 : .255) / 7.9, k = H * .037 / 4.9, yb = A.y0 + H * (small ? .2 : .22), yg = A.y0 + H * (small ? .5 : .5), f = fall(s), gy = x => yg + k * 4.876 * ((x - x0) / px / 7.905) ** 2;
    air(g, w, h, '#c3dff8', '#fbfdff');
    for (const [a, b, c] of [[.3, .12, 1], [.72, .3, .8], [.95, .1, .9]]) for (const [i, j, r] of [[0, 0, 20], [22, 4, 15], [-22, 5, 14], [6, -9, 15]]) pen.dot(g, A.x0 + W * a + i * c * (small ? .5 : 1), A.y0 + H * b + j * c * (small ? .5 : 1), r * c * (small ? .5 : 1), 'rgba(255,255,255,.8)');
    const L = []; for (let x = -20; x <= w + 20; x += 12) L.push([x, gy(x)]);
    pen.area(g, [...L, [w + 20, h + 40], [-20, h + 40]], '#dcbf8d');
    pen.area(g, [...L, ...[...L].reverse().map(([x, y]) => [x, y + (small ? 7 : 13)])], '#8fbf72');
    for (const [a, r] of [[.4, 1], [.45, .8], [.52, .9], [.63, 1.1], [.68, .8], [.86, 1], [.95, .85]]) { const x = A.x0 + W * a, y = gy(x), z = r * (small ? .5 : 1); pen.box(g, x - 2 * z, y - 9 * z, 4 * z, 11 * z, 1, '#8a6239'); pen.area(g, [[x - 11 * z, y - 7 * z], [x, y - 32 * z], [x + 11 * z, y - 7 * z]], '#5b9a5f'); pen.area(g, [[x - 9 * z, y - 16 * z], [x, y - 38 * z], [x + 9 * z, y - 16 * z]], '#6fae6c'); }
    /* 대포가 선 바위 */
    const z = small ? .5 : 1, cy = yb + 16 * z;
    pen.area(g, [[x0 - 62 * z, gy(x0 - 62 * z) + 4], [x0 - 30 * z, cy + 20 * z], [x0 - 22 * z, cy], [x0 + 20 * z, cy], [x0 + 30 * z, cy + 40 * z], [x0 + 48 * z, gy(x0 + 48 * z) + 4]], '#a8a294');
    pen.area(g, [[x0 + 2 * z, cy], [x0 + 20 * z, cy], [x0 + 30 * z, cy + 40 * z], [x0 + 48 * z, gy(x0 + 48 * z) + 4], [x0 + 6 * z, gy(x0) + 4]], '#8e8878');
    cannon(g, x0, cy, z);
    pen.line(g, [[x0 + 30 * z, yb], [w - 8, yb]], '#5a6874', 2, [7, 6]); pen.line(g, [[x0 + 50 * z, yg], [w - 8, yg]], SOIL, 2, [7, 6]);
    pen.text(g, '중력이 없다면', w - (small ? 10 : 20), yb - (small ? 21 : 36), fs, {al: 'right', c: C.soft}); pen.text(g, small ? '평평한 땅' : '땅이 평평하다면', x0 + (small ? 26 : 56), yg - (small ? 9 : 15), fs, {al: 'left', c: SOIL});
    /* 땅에 닿는 시각 */
    const at = t => [x0 + s.v * t * px, yb + k * f * t * t], gap = yg - yb, d = k * (f - bend(s)), hit = d > 1e-6 ? sqrt(gap / d) : 99, t = min(still ? 3 : mem.t, hit);
    const tr = []; for (let i = 0; i <= 40; i++) tr.push(at(t * i / 40));
    const ok = abs(s.v - 7.9) < .05;
    pen.line(g, tr, ok ? TIME : HEAT, small ? 3 : 4.5);
    for (const i of [1, 2, 3]) {
      const [x, y] = at(i);
      if (x > w - 6) continue;
      pen.line(g, [[x, yg], [x, gy(x)]], SOIL, small ? 3 : 5);
      if (t < i) continue;
      pen.line(g, [[x, yb], [x, y]], PULL, small ? 3 : 5);
      shell(g, x, y, small ? 4 : 7);
      if (!small || x < w - 60) pen.text(g, `${i}초`, x + (small ? 7 : 12), yb - (small ? 9 : 14), fs - 1, {al: 'left', c: C.soft});
      if (i === 2) pen.chip(g, `약 ${num(f * 4)} m`, x + (small ? 30 : 46), (yb + y) / 2 + (small ? 4 : 0), fs, {c: PULL, W: w});
    }
    { const x = at(2)[0]; if (x < w - 60) pen.chip(g, `약 ${num(bend(s) * 4)} m`, x + (small ? 30 : 46), (yg + gy(x)) / 2 + (small ? 4 : 3), fs, {c: SOIL, W: w}); }
    const [x, y] = at(t);
    if (t >= hit) { for (let i = 0; i < 6; i++) { const a = PI * (.1 + i * .16); pen.line(g, [[x + cos(a) * 8 * z, y - sin(a) * 8 * z], [x + cos(a) * 22 * z, y - sin(a) * 22 * z]], HEAT, small ? 2 : 3); } }
    shell(g, x, y, small ? 5 : 9);
  };

  /* ══ 2. 위성 궤도 ══ 북극 위에서 내려다본 지구. 거리의 단위는 지구 반지름 */
  const MASS = [1, 2, 4], gr = s => M.gAt(M.M_E, s.r * M.R_E), vr = s => M.vCirc(M.M_E, s.r * M.R_E) / 1000, Tr = s => M.period(M.M_E, s.r * M.R_E) / 3600;
  const geo2 = m => {
    const {w, h, A, small, ui, s, mem} = m, W = w - A.x0, H = h - A.y0, big = mem.z || 4;
    return {k: min(W, H - (small ? 4 : 10)) / 2 * .95 / big, cx: A.x0 + W * .5 + (ui.laps && small ? 34 : 0), cy: A.y0 + H * .5, small, W, H};
  };
  const fit2 = m => (m.ui.geo ? 7.1 : m.ui.k ? clamp(m.s.r * 1.8, 3.4, 7.1) : m.ui.z || max(m.s.r, 1) + .15);
  const pole = (g, x, y, R, a) => {
    const s = g.createRadialGradient(x, y, R * .97, x, y, R * 1.2); s.addColorStop(0, 'rgba(120,175,235,.55)'); s.addColorStop(1, 'rgba(120,175,235,0)'); pen.dot(g, x, y, R * 1.2, s);
    pen.ball(g, x, y, R, '#4f94d4');
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.translate(x, y); g.rotate(-a);
    for (const [r, t, c, d, o] of [[.62, .2, .42, .3, .4], [.7, 1.2, .3, .36, .2], [.6, 2.5, .3, .42, .1], [.82, 3.2, .3, .22, .4], [.66, 4.4, .44, .24, .9], [.86, 5.4, .24, .2, 0]]) oval(g, cos(t) * r * R, sin(t) * r * R, c * R, d * R, '#7dbb6c', o + t);
    oval(g, 0, 0, R * .24, R * .2, '#fff', .4); oval(g, R * .08, -R * .1, R * .16, R * .12, '#eef5fb', .4);
    g.restore();
  };
  const sats = {
    k: '위성', nick: '위성 궤도',
    s: {r: 4, m: 0}, b: {r: 1, m: 0}, act: 'r', cols: '1.05fr 1fr .85fr 1.1fr',
    n: {
      r: {i: 1, at: [0, 0], n: '지구 중심까지 거리', u: '× R', min: 1, max: 7, step: .1, d: 1, x0: 0, c: DEEP},
      m: {i: 1, at: [0, 1], n: '위성의 질량', opts: ['1톤', '2톤', '4톤'], c: GREY},
      g: {at: [1, 0], n: '중력 가속도', u: 'm/s²', d: 2, c: HEAT, t: HEATT, f: gr, e: s => `9.8 ÷ ${tint(DEEP, num(s.r, 1))}²`},
      F: {at: [1, 1], n: '당기는 힘', u: 'kN', d: 1, c: PULL, f: s => MASS[s.m] * gr(s), e: s => `${tint(GREY, MASS[s.m] + ' t')} × ${tint(HEATT, num(gr(s), 2) + ' m/s²')}`},
      v: {at: [2, 0], n: '도는 속력', u: 'km/s', d: 1, c: VEL, f: vr, e: () => '√(중력 가속도 × 거리)'},
      T: {at: [3, .5], n: '한 바퀴 도는 시간', u: '시간', d: 1, c: TIME, f: Tr, e: s => `${num(TAU * s.r * 6400 / 1e4, 1)}만 km를 ${tint(VEL, num(vr(s), 1) + ' km/s')}로`},
    },
    l: [['r', 'g'], ['r', 'F'], ['m', 'F'], ['g', 'v', '약하면 느리게'], ['v', 'T']],
    claim(m) {
      const {s, b} = m, k = s.r / b.r;
      return one(k) ? (s.m !== b.m ? '무거워져도 같은 길을<br>같은 빠르기로 돌아요' : '위성을 끌어<br>먼 궤도로 옮겨 보세요') : `${trim(k, 1)}배 먼 곳에서는 속력이 ${times(1 / sqrt(k))},<br>한 바퀴 도는 시간은 ${be(times(k ** 1.5))}`;
    },
    enter(m) { const o = m.mem; m.mem = {a: 1.1, b: m.ui.at ?? 1.1, e: .4, n: 0, rest: 0}; m.mem.z = fit2(m); if (m.ui.lock) { m.mem.e = o.e ?? .4; m.mem.b = m.mem.e; } },
    tick(m, e) {
      const {mem, ui, s} = m, z = fit2(m);
      if (m.hold !== 'b') mem.z = mix(mem.z, z, still ? 1 : min(1, e * 4));
      if (ui.hush || ui.wait) return;
      if (ui.geo) { const day = TAU / 5; mem.e += e * day; if (ui.lock) mem.b = mem.e; else if (m.hold !== 'b') mem.b += e * day * 23.95 / Tr(s); return; }
      if (mem.rest) { mem.rest += e; if (mem.rest > 1.5) { mem.rest = 0; mem.a = mem.b = 1.1; mem.n = 0; } return; }
      const d = e * TAU / 1.7;
      mem.e += e * .12; mem.a += d;
      if (m.hold !== 'b') { mem.b += d / s.r ** 1.5; mem.n += d / s.r ** 1.5; }
      if (ui.laps && mem.n >= TAU) { const o = (mem.n - TAU) * s.r ** 1.5; mem.a -= o; mem.b -= mem.n - TAU; mem.n = TAU; mem.rest = .01; }
    },
    steps: [
      {
        k: '예상', h: '더 높이 있는 위성은<br>더 빨리 돌까요?', p: '북극 위에서 내려다본 지구예요. A는 땅 가까이, B는 지구 중심에서 4배 먼 곳을 돌아요.',
        s: {r: 4, m: 0}, show: [], ui: {hush: 1, two: 1}, ask: ['B가 더 빠르다', '둘이 같다', 'B가 더 느리다'], ok: 2,
        a: {
          h: '4배 먼 위성은<br>절반의 빠르기로 돌아요', show: ['v'], ui: {two: 1, v: 1, dots: 1},
          p: ['높이 올라갔으니 빠를 것 같지요. 같은 시간마다 찍은 점을 보세요. B의 점이 더 촘촘해요.', '같은 시간마다 찍은 점을 견주어 보세요. B의 점이 더 촘촘하니 느린 거예요.', '맞아요. 같은 시간마다 찍은 점이 B 쪽에서 더 촘촘해요.'],
        },
        go: '왜 느릴까요?',
      },
      {
        k: '중력', h: m => (one(m.s.r) ? '위성을 끌어<br>먼 곳으로 옮겨 보세요' : `${trim(m.s.r, 1)}배 멀어지면<br>중력은 ${m.s.r % 1 < .01 ? `${round(m.s.r ** 2)}분의 1이에요` : `${be(times(1 / m.s.r ** 2))}`}`), p: '위성을 끌어 보세요. 붉은빛이 짙을수록 중력이 세요. 거리의 제곱에 반비례해서 2배 멀면 4분의 1, 3배 멀면 9분의 1이에요. <b>g = GM/r²</b>',
        s: {r: 2, m: 0}, show: ['g'], lit: ['r', 'g'], fix: ['m'], ui: {g: 1, F: 1, c: 1, z: 4.2, still: 1},
      },
      {
        k: '속력', h: '중력이 약한 곳에서는<br>천천히 돌아야 해요', p: '먼 곳에서 빠르면 중력이 다 꺾지 못해 바깥으로 벗어나요. 당기는 힘이 그대로 구심력이에요. <b>GMm/r² = mv²/r</b>에서 <b>v = √(GM/r)</b>이 나와요.',
        s: {r: 4, m: 0}, show: ['g', 'v'], lit: ['r', 'g', 'v'], ui: {two: 1, F: 1, v: 1},
      },
      {
        k: '질량', h: '2배 무거운 위성도<br>같은 빠르기로 돌아요', p: '당기는 힘은 2배지만 질량도 2배라서 가속도가 같아요. 식에서도 위성의 질량 m이 지워져요. 궤도와 속력은 위성의 질량과 상관없어요.',
        s: {r: 2, m: 1}, b: {r: 2, m: 0}, act: 'm', show: ['g', 'F', 'v'], lit: ['m', 'F', 'g', 'v'], ui: {twin: 1, F: 1, v: 1},
      },
      {
        k: '한 바퀴', h: 'A가 8바퀴 도는 동안<br>B는 한 바퀴 돌아요', p: 'B의 길은 4배 길고 빠르기는 절반이에요. 그래서 4 × 2 = 8배가 걸려요. <b>T = 2π√(r³/GM)</b>, 케플러의 셋째 법칙과 같아요.',
        s: {r: 4, m: 0}, lit: ['r', 'v', 'T'], ui: {two: 1, laps: 1},
      },
      {
        k: '정지 궤도', h: '하루에 한 바퀴 도는<br>자리를 찾아보세요', p: '위성을 끌어 옮기세요. 지구가 한 바퀴 도는 24시간과 똑같이 맞추면 접시 안테나 위에 늘 떠 있어요.',
        s: {r: 3, m: 0}, show: ['v', 'T'], fix: ['m'], ui: {geo: 1, c: 1}, need: m => !m.tw && abs(m.s.r - 6.6) < .04 && !m.hold,
        a: {h: '지구와 함께 돌아서<br>늘 같은 하늘에 떠 있어요', ui: {geo: 1, lock: 1}, p: '이런 길을 정지 궤도라고 해요. 적도 위에 있고, 지구 중심에서 약 42,000 km예요. 땅에서 잰 높이는 지구 반지름을 뺀 약 36,000 km예요. 방송 위성이 여기 있어요.'},
      },
      {
        k: '바꿔 보기', free: 1, h: m => sats.claim(m), p: '위성을 끌거나 질량을 바꿔 보세요. 거리는 땅이 아니라 지구 중심에서 재요. 땅에서 잰 높이와 헷갈리지 마세요.',
        s: {r: 2, m: 0}, ui: {k: 1, two: 1, v: 1, F: 1, c: 1, g: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '땅에서 높이가 R인 곳에<br>위성을 놓아 보세요', p: 'R은 지구 반지름이에요. 위성을 끌거나 거리를 맞추고 놓아 보세요.',
            s: {r: 4, m: 0}, b: {r: 1, m: 0}, show: [], fix: ['m'], ui: {k: 1, wait: 1, c: 1}, btn: '놓기', throw: () => 2, after: {v: 1, F: 1, rule: 1},
            ok: m => abs(m.s.r - 2) < .04, yes: '맞았어요. 중심에서는 2R이에요', yp: '높이 R에 지구 반지름 R을 더해요. 중력 가속도는 땅에서의 4분의 1이고, 속력은 땅을 스치며 도는 위성의 1/√2배예요.',
            no: m => (m.s.r < 1.05 ? '여기는 땅바로 위라서 높이가 0이에요. 지구 중심에서 잰 거리로 바꿔 보세요.' : `여기는 땅에서 높이가 ${trim(m.s.r - 1, 1)}R이에요. 거리는 지구 중심에서 재요.`),
          },
          {
            h: '두 위성을 견준 것으로<br>옳은 것은 무엇일까요?', p: '질량이 같은 위성이에요. A는 지구 중심에서 r, B는 4r인 원을 돌아요. 앞에 적은 것이 A예요.',
            s: {r: 4, m: 0}, b: {r: 1, m: 0}, show: [], fix: 1, ui: {hush: 1, two: 1, rr: 1}, after: {hush: 0, F: 1, v: 1},
            ask: ['속력은 1 : 2', '주기는 1 : 4', '가속도는 16 : 1', '당기는 힘은 4 : 1'], ok: 2, yes: '맞았어요. 16 : 1이에요', yp: '속력은 2 : 1, 주기는 1 : 8이에요. 역학적 에너지는 A가 −GMm/2r, B가 −GMm/8r이라서 느리게 도는 B가 오히려 더 커요.',
            why: ['먼 위성이 더 느려요. v = √(GM/r)이에요.', '길이만 견준 값이에요. B는 길이 4배 길고, 느리기까지 해요.', '', '힘은 거리의 제곱에 반비례해요. 4를 제곱해 보세요.'],
          },
          {
            h: 'B는 A보다<br>몇 배 멀리 있을까요?', p: '두 위성이 받는 중력의 크기는 같아요. B의 질량은 A의 4배예요.',
            s: {r: 1.5, m: 0}, b: {r: 1.5, m: 0}, show: [], fix: 1, keep: 1, ui: {hush: 1, lone: 1, z: 3.25}, after: {both: 1},
            ask: ['거리도 같다', '2배', '4배', '16배'], ok: 1, yes: '맞았어요. 2배예요', yp: '질량이 4배인데 힘이 같으니 가속도는 4분의 1이에요. 거리의 제곱이 4배, 거리는 2배예요. 힘의 비를 곧바로 거리의 비로 바꾸면 안 돼요.',
            why: ['질량이 같다면 그래요. B는 4배 무거운데도 같은 힘을 받아요.', '', '거리는 제곱해서 힘에 들어가요. 제곱해서 4가 되는 수를 찾아보세요.', '거리의 제곱으로 나눈다는 것을 거꾸로 썼어요. 가속도의 비부터 구해 보세요.'],
          },
          {
            h: '옳은 것만<br>모두 고른 것은 무엇일까요?', p: '땅에서 높이가 R인 원을 도는 위성이에요. 땅에서의 중력 가속도는 g예요.<br>ㄱ. 위성의 가속도는 g/4예요.<br>ㄴ. 질량이 2배여도 주기는 같아요.<br>ㄷ. 속력은 땅을 스치며 도는 위성의 1/√2배예요.',
            s: {r: 2, m: 0}, b: {r: 1, m: 0}, show: [], fix: 1, ui: {hush: 1, rule: 1}, after: {hush: 0, two: 1, v: 1, F: 1},
            ask: ['ㄱ, ㄴ', 'ㄱ, ㄷ', 'ㄴ, ㄷ', 'ㄱ, ㄴ, ㄷ'], ok: 3, yes: '맞았어요. 셋 다 옳아요', yp: '중심에서 2R이니 가속도는 4분의 1, 속력은 1/√2배예요. 위성의 질량은 식에서 지워져서 주기를 바꾸지 않아요.',
            why: ['ㄷ도 살펴보세요. 거리가 2배면 v = √(GM/r)은 얼마가 될까요?', 'ㄴ도 살펴보세요. 위성의 질량이 속력이나 주기를 바꿀까요?', 'ㄱ도 살펴보세요. 중심에서 잰 거리는 R이 아니라 2R이에요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = geo2(m), t = m.mem.b; return [{id: 'b', x: G.cx + cos(t) * m.s.r * G.k, y: G.cy - sin(t) * m.s.r * G.k, r: 40}]; },
    pull(m, id, x, y) { const G = geo2(m), d = hypot(x - G.cx, y - G.cy) / G.k; m.mem.b = atan2(G.cy - y, x - G.cx); m.mem.n = 0; m.mem.a = m.mem.b; m.set({r: clamp(round(d * 10) / 10, 1, 7)}, 'r'); },
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, G = geo2(m), {k, cx, cy} = G, fs = m.fs, R = k * .94, z = small ? 6.5 : 13;
      air(g, w, h, '#d9e6f8', '#f7fafe');
      if (ui.g) { const a = g.createRadialGradient(cx, cy, k * .9, cx, cy, k * 7); for (const r of [1, 1.3, 1.7, 2.2, 3, 4, 5.5]) a.addColorStop((r - .9) / 6.1, `rgba(226,96,60,${.6 / r ** 2})`); a.addColorStop(1, 'rgba(226,96,60,0)'); pen.dot(g, cx, cy, k * 7, a); }
      if (ui.g && !ui.k) for (const r of [2, 3, 4]) { ring(g, cx, cy, r * k, 'rgba(150,70,50,.3)', 1.6, [5, 6]); pen.text(g, `${r}R`, cx + r * k * cos(-.75), cy - r * k * sin(-.75), fs, {c: DEEP, w: 600}); }
      const spot = (r, t) => [cx + cos(t) * r * k, cy - sin(t) * r * k], two = ui.two || ui.laps, rb = ui.lone && ui.both ? 3 : s.r;
      ring(g, cx, cy, s.r * k, ui.lone ? 'rgba(35,96,196,.5)' : 'rgba(196,106,44,.55)', small ? 2 : 3);
      if (ui.lone && ui.both) ring(g, cx, cy, rb * k, 'rgba(196,106,44,.55)', small ? 2 : 3);
      if (two) ring(g, cx, cy, k, 'rgba(35,96,196,.55)', small ? 2 : 3);
      pole(g, cx, cy, R, mem.e);
      if (ui.geo) {
        /* 접시 안테나와 똑바로 위 */
        const t = mem.e, q = spot(1, t), f = spot(7, t);
        pen.line(g, [q, f], 'rgba(31,127,76,.5)', small ? 2 : 3, [7, 6]);
        g.save(); g.translate(...q); g.rotate(-t + PI / 2); const y = small ? .7 : 1.25;
        pen.line(g, [[0, 4 * y], [0, -5 * y]], '#4a5662', 3 * y); g.beginPath(); g.arc(0, -13 * y, 9 * y, .1 * PI, .9 * PI); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#4a5662'; g.lineWidth = 2 * y; g.stroke(); g.restore();
      }
      const p = spot(s.r, mem.b), sat = (q, c, y = 1) => probe(g, q[0], q[1], z * y, c), OR = '#c46a2c', BL = '#3a62b8';
      const arrows = (q, r, t, f, v) => {
        const L = (small ? 13 : 26) * vr({r}) / 3.95, d = [-sin(t), -cos(t)], F = f ? min((r - .5) * k, k * (small ? 1.5 : 1.35) * 4 / r ** 2 * f * .5 + (small ? 10 : 20)) : 0;
        if (ui.v && v) force(g, q[0], q[1], q[0] + d[0] * L * 1.6, q[1] + d[1] * L * 1.6, VEL, small ? 4 : 6);
        if (f) force(g, q[0], q[1], q[0] - cos(t) * F, q[1] + sin(t) * F, PULL, small ? 4 : 6);
      };
      if (ui.dots) for (const [r, c] of [[1, BL], [s.r, OR]]) { const st = TAU / 8 / r ** 1.5, t = r === 1 ? mem.a : mem.b; for (let i = 0; i < (r === 1 ? 8 : 64); i++) { const n = floor((t - 1.1) / st) - i; if (n < 0) break; const q = spot(r, 1.1 + n * st); pen.dot(g, q[0], q[1], small ? 2.2 : 4, c); } }
      if (two) {
        const q = spot(1, mem.a);
        if (ui.F) { const L = k * .8; force(g, q[0], q[1], q[0] - cos(mem.a) * L, q[1] + sin(mem.a) * L, PULL, small ? 4 : 6); }
        if (ui.v) { const L = (small ? 13 : 26) * 2 * 1.6; force(g, q[0], q[1], q[0] - sin(mem.a) * L, q[1] - cos(mem.a) * L, VEL, small ? 4 : 6); }
        sat(q, BL, .85);
        const o = small ? 13 : 24; pen.chip(g, ui.rr ? 'A: r' : 'A', q[0] + cos(mem.a) * o * (ui.rr ? 1.5 : 1), q[1] - sin(mem.a) * o, fs, {c: BL, W: w});
      }
      if (ui.twin) {
        /* 1톤짜리와 2톤짜리가 마주 보고 돈다 */
        for (const [t, y, f, c, n] of [[mem.b, 1.35, 2, OR, '2톤'], [mem.b + PI, .9, 1, BL, '1톤']]) { const q = spot(s.r, t); arrows(q, s.r, t, f * .8, 1); sat(q, c, y); pen.chip(g, n, q[0] + cos(t) * (small ? 26 : 46), q[1] - sin(t) * (small ? 18 : 32), fs, {c: c === OR ? HEATT : c, W: w}); }
      } else if (ui.lone) {
        const qa = spot(s.r, .9), qb = spot(3, 2.5), F = k * .95;
        if (ui.both) { force(g, qb[0], qb[1], qb[0] - cos(2.5) * F, qb[1] + sin(2.5) * F, PULL, small ? 4 : 6); sat(qb, OR, 1.6); pen.chip(g, 'B: 2배 먼 곳', qb[0] - (small ? 10 : 20), qb[1] - (small ? 20 : 38), fs, {c: HEATT, W: w}); }
        force(g, qa[0], qa[1], qa[0] - cos(.9) * F, qa[1] + sin(.9) * F, PULL, small ? 4 : 6); sat(qa, BL); pen.chip(g, 'A', qa[0] + (small ? 16 : 28), qa[1] - (small ? 10 : 18), fs, {c: BL, W: w});
        if (!ui.both) { const x = A.x0 + (small ? 34 : 60), y = h - (small ? 26 : 56); probe(g, x, y, z * 1.6, OR); pen.chip(g, 'B: 질량 4배, 어디일까요?', x + (small ? 60 : 90), y - (small ? 22 : 40), fs, {c: HEATT, W: w}); }
      } else {
        if (ui.F || ui.v) arrows(p, s.r, mem.b, ui.F ? MASS[s.m] : 0, 1);
        if (ui.F && two && !ui.k && !ui.rule) { const t = 5.2; pen.chip(g, 'A 9.8 m/s²', cx + cos(t) * k * 1.9, cy - sin(t) * k * 1.55, fs, {c: PULL, W: w}); pen.chip(g, `B ${num(gr(s), 1)} m/s²`, cx + cos(t) * k * 1.9, cy - sin(t) * k * 1.55 + (small ? 20 : 34), fs, {c: PULL, W: w}); }
        sat(p, OR, 1 + s.m * .25);
        if (two) { const o = small ? 14 : 26; pen.chip(g, ui.rr ? 'B: 4r' : 'B', clamp(p[0] + cos(mem.b) * o * (ui.rr ? 1.5 : 1), A.x0 + 20, w - 20), clamp(p[1] - sin(mem.b) * o, A.y0 + 10, h - 12), fs, {c: HEATT, W: w}); }
      }
      if (ui.rule) { const a = spot(1, 0), b = spot(s.r, 0); pen.line(g, [[cx, cy], a], DEEP, 2.4); pen.line(g, [a, b], HEAT, 2.4); pen.dot(g, cx, cy, 3.5, DEEP); pen.chip(g, 'R', (cx + a[0]) / 2, cy + (small ? 14 : 22), fs, {c: DEEP, W: w}); pen.chip(g, `높이 ${trim(s.r - 1, 1) === '1' ? '' : trim(s.r - 1, 1)}R`, (a[0] + b[0]) / 2 + (small ? 8 : 0), cy + (small ? 14 : 22), fs, {c: HEATT, W: w}); }
      if (ui.c && !m.used && !m.hold && !ui.wait) pen.knob(g, p[0], p[1], OR, PI / 2 - mem.b + PI / 2, m.hot === 'b', small ? 11 : 14);
      if (ui.laps) {
        const a = (mem.a - 1.1) / TAU, b = mem.n / TAU, y0 = A.y0 + (small ? 14 : 30), x0 = small ? 8 : A.x0 + 4, r = small ? 4.4 : 8, n = ceil(s.r ** 1.5 - 1e-6);
        for (const [t, v, c, i, N] of [['A', a, BL, 0, n], ['B', b, OR, 1, 1]]) { const y = small ? h - 30 + i * 18 : h - 58 + i * 30; pen.text(g, t, x0 + 6, y, fs + 1, {c, w: 700}); for (let j = 0; j < N; j++) { const x = x0 + (small ? 22 : 34) + j * (r * 2 + (small ? 3 : 4)), f = clamp(v - j, 0, 1); pen.dot(g, x, y, r, '#fff'); ring(g, x, y, r, c, 1.6); if (f > 0) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -PI / 2, -PI / 2 + TAU * f); g.closePath(); g.fillStyle = c; g.fill(); } } }
      }
      if (ui.geo && !ui.lock && abs(s.r - 6.6) > .04 && !m.hold) { const t = Tr(s); pen.chip(g, t < 24 ? '지구보다 빨리 돌아요' : '지구보다 늦게 돌아요', cx, h - (small ? 14 : 26), fs, {c: GREY, W: w}); }
    },
  };

  /* ══ 3. 탈출 속력 ══ 중력의 우물: 높이가 퍼텐셜 에너지. 거리의 단위는 행성 반지름 */
  const esc = s => M.vEsc(s.M * M.M_E, s.R * M.R_E) / 1000, part = s => (s.v / esc(s)) ** 2, out = s => s.v > esc(s) - .02;
  const well = {
    k: '탈출', nick: '탈출 속력',
    s: {M: 1, R: 1, v: 8}, b: {M: 1, R: 1, v: 7.9}, act: 'v', cols: '1fr 1.05fr 1.3fr',
    n: {
      M: {i: 1, at: [0, 0], n: '행성의 질량', u: '× 지구', min: .5, max: 8, step: .1, d: 1, x0: 0, c: DEEP},
      R: {i: 1, at: [0, 1], n: '행성의 반지름', u: '× 지구', min: .5, max: 4, step: .1, d: 1, x0: 0, c: TIME},
      esc: {at: [1, 0], n: '탈출 속력', u: 'km/s', d: 1, c: PULL, f: esc, e: s => `11.2 × √(${tint(DEEP, num(s.M, 1))} ÷ ${tint(TIME, num(s.R, 1))})`},
      v: {i: 1, at: [1, 1], n: '쏘는 속력', u: 'km/s', min: 1, max: 20, step: .1, d: 1, x0: 0, c: VEL},
      E: {at: [2, .5], n: '탈출에 필요한 에너지의', u: '%', d: 0, c: HEAT, t: HEATT, f: s => 100 * part(s), fmt: x => num(x > 110 ? 5 * Math.round(x / 5) : x), tag: () => '', e: s => (out(s) ? '돌아오지 않아요' : `땅에서 행성 반지름의 ${num(part(s) / (1 - part(s)), 1)}배까지 올라가요`)},
    },
    l: [['M', 'esc'], ['R', 'esc'], ['esc', 'E'], ['v', 'E', '속력이 2배면 에너지는 4배예요']],
    claim(m) { const {s} = m; return out(s) ? `이 행성에서 ${num(s.v, 1)} km/s면<br>우물을 빠져나가요` : `이 행성에서 ${num(s.v, 1)} km/s면<br>올라갔다가 떨어져요`; },
    enter(m) { m.mem = {r: 1, u: 0, key: '', go: 0, rest: 0}; },
    tick(m, e) {
      const {mem, ui, s} = m, key = `${s.v}|${s.M}|${s.R}`;
      if (ui.two) return;
      if (ui.wait) { mem.key = ''; mem.r = 1; mem.u = s.v / esc(s); return; }
      if (key !== mem.key) { mem.key = key; mem.r = 1; mem.u = s.v / esc(s); mem.rest = 0; mem.go = 0; }
      mem.go += e;
      if (mem.go < .35) return;
      if (mem.rest) { mem.rest += e; if (mem.rest > 1.1) mem.key = ''; return; }
      /* 단위: 반지름 1, 탈출 속력 1, GM = 1/2 */
      const n = 24, d = e * 2.1 / n;
      for (let i = 0; i < n; i++) { mem.u -= .5 / mem.r ** 2 * d; mem.r += mem.u * d; if (mem.r <= 1 && mem.u < 0) { mem.r = 1; mem.rest = .01; break; } }
      if (mem.r > 11) mem.rest = .01;
    },
    steps: [
      {
        k: '예상', h: '하늘로 쏘아 올린 포탄은<br>언제나 돌아올까요?', p: '행성은 깊은 우물 바닥에 있는 것과 같아요. 멀리 갈수록 중력이 약해져서 비탈이 완만해져요. 지금은 8 km/s로 쐈어요.',
        s: {M: 1, R: 1, v: 8}, show: [], ui: {}, ask: ['언제나 돌아온다', '어느 속력부터는 돌아오지 않는다', '조금만 세게 쏴도 돌아오지 않는다'], ok: 1,
        a: {
          h: '11.2 km/s로 쏘면<br>우물을 빠져나가요', s: {M: 1, R: 1, v: 11.2}, show: ['E'], ui: {E: 1},
          p: ['우물의 깊이가 끝없지는 않아요. 멀리서는 중력이 아주 약해져서, 11.2 km/s면 빠져나가요.', '맞아요. 우물의 깊이는 정해져 있어요. 그만큼의 운동 에너지로 쏘면 빠져나가요.', '생각보다 우물이 깊어요. 8 km/s로도 다시 떨어졌고, 11.2 km/s는 되어야 빠져나가요.'],
        },
        go: '우물의 깊이',
      },
      {
        k: '높이', h: m => (out(m.s) ? '에너지가 우물 깊이보다 커서<br>빠져나가요' : `우물의 ${num(100 * part(m.s))}%를 올라가면<br>멈췄다가 떨어져요`), p: '주황 막대가 쏘는 순간의 운동 에너지예요. 막대의 높이까지만 올라갈 수 있어요. 속력을 바꿔 보세요. 아주 먼 곳을 0으로 잡으면 우물 바닥은 <b>U = −GMm/r</b>이에요.',
        s: {M: 1, R: 1, v: 9}, show: ['E'], fix: ['M', 'R'], lit: ['v', 'E'], ui: {E: 1, d: 1},
      },
      {
        k: '절반', h: '원으로 도는 위성은<br>필요한 에너지의 절반만 있어요', p: '땅 가까이를 도는 7.9 km/s로는 우물의 절반이에요. 에너지를 2배로 하려면 속력은 √2배면 돼요. 7.9 × 1.41 ≈ 11.2 km/s예요. <b>½mv² = GMm/R</b>',
        s: {M: 1, R: 1, v: 7.9}, show: ['esc', 'E'], fix: ['M', 'R'], lit: ['v', 'esc', 'E'], ui: {E: 1, d: 1, half: 1},
      },
      {
        k: '질량·방향', h: '무거운 포탄도, 비스듬히 쏴도<br>탈출 속력은 같아요', p: '포탄이 10배 무거우면 필요한 에너지가 10배지만, 같은 속력에서 가진 에너지도 10배예요. 방향이 달라도 우물의 깊이는 같아요. <b>v = √(2GM/R)</b>',
        s: {M: 1, R: 1, v: 11.2}, fix: ['M', 'R'], ui: {E: 1, trio: 1}, lit: ['esc', 'v', 'E'],
      },
      {
        k: '바꿔 보기', free: 1, h: m => well.claim(m), p: '점선은 지구의 우물이에요. 질량이 크면 우물이 깊고, 반지름이 크면 땅이 우물의 얕은 곳에 있어요.',
        s: {M: 2, R: 1, v: 11.2}, b: {M: 1, R: 1, v: 11.2}, act: 'M', ui: {E: 1, d: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '우물을 겨우 빠져나오는<br>가장 작은 속력으로 쏴 보세요', p: '질량은 지구와 같고 반지름은 지구의 4배인 행성이에요. 지구의 탈출 속력은 11.2 km/s예요.',
            s: {M: 1, R: 4, v: 11.2}, b: {M: 1, R: 1, v: 11.2}, show: [], fix: ['M', 'R'], ui: {wait: 1}, btn: '쏘기', throw: () => 3.6, after: {E: 1, d: 1},
            ok: m => abs(m.s.v - 5.6) < .05, yes: '맞았어요. 5.6 km/s예요', yp: '반지름이 4배면 우물의 깊이가 4분의 1이에요. 에너지가 4분의 1이면 속력은 절반이에요.',
            no: m => (out(m.s) ? '빠져나가기는 해요. 더 느려도 빠져나갈 수 있어요.' : '올라갔다가 떨어졌어요. 우물의 깊이가 지구의 몇 배인지 생각해 보세요.'),
          },
          {
            h: '이 행성의 탈출 속력은<br>얼마일까요?', p: '질량 M, 반지름 R인 행성의 탈출 속력은 v예요. 질량 2M, 반지름 8R인 행성이라면요?',
            s: {M: 2, R: 8, v: 11.2}, b: {M: 1, R: 1, v: 11.2}, show: [], fix: 1, ui: {two: 1, names: 1}, after: {two: 0, E: 1, d: 1, k: 1},
            ask: ['v의 4분의 1', 'v의 절반', 'v와 같다', 'v의 2배'], ok: 1, yes: '맞았어요. v의 절반이에요', yp: 'M ÷ R이 2 ÷ 8 = 4분의 1이에요. 속력은 이것의 제곱근에 비례하니 절반이에요.',
            why: ['우물의 깊이는 4분의 1이 맞아요. 속력으로 바꿀 때 제곱근을 빠뜨렸어요.', '', '질량도 크고 반지름도 커요. M ÷ R이 몇 배인지 구해 보세요.', '질량만 견주었어요. 반지름이 커서 땅이 우물의 얕은 곳에 있어요.'],
          },
          {
            h: '이 행성의 땅에서<br>중력 가속도는 몇 배일까요?', p: '지구와 밀도가 같고 반지름만 2배인 행성이에요.',
            s: {M: 8, R: 2, v: 11.2}, b: {M: 1, R: 1, v: 11.2}, show: [], fix: 1, keep: 1, ui: {two: 1}, after: {grav: 1},
            ask: ['4분의 1', '절반', '같다', '2배'], ok: 3, yes: '맞았어요. 2배예요', yp: '밀도가 같으면 부피가 8배라서 질량도 8배예요. 거리가 2배라 4로 나누면 8 ÷ 4 = 2배예요. 밀도가 같으면 큰 행성일수록 중력이 세요.',
            why: ['질량이 같을 때의 값이에요. 이 행성은 부피가 8배라 질량도 커요.', '질량이 몇 배인지부터 구해 보세요. 반지름이 2배면 부피는 몇 배일까요?', '질량과 거리가 함께 커졌어요. 질량은 8배, 거리의 제곱은 4배예요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {s, ui, small, mem, A} = m, fs = m.fs, W = w - A.x0, H = h - A.y0;
      if (ui.two) return pairOf(g, w, h, m);
      g.clearRect(0, 0, w, h);
      const d0 = s.M / s.R, sc = min(1, 1 / d0), D = H * (small ? .62 : .64), top = A.y0 + H * (small ? .17 : .16), dep = D * d0 * sc, pr = (small ? 15 : 31) * clamp(s.R, .4, 8) ** .3, xc = A.x0 + W * (small ? .18 : .2), xs = xc + pr, xe = w - 6;
      const X = r => xs + (r - 1) / 5.4 * (xe - xs), Y = r => top + dep / r;
      /* 우물의 단면 */
      const right = []; for (let i = 0; i <= 90; i++) { const r = 1 + 5.8 * (i / 90) ** 1.8; right.push([X(r), Y(r)]); }
      const left = []; for (let i = 90; i >= 0; i--) { const r = 1 + 5.8 * (i / 90) ** 1.8; left.push([xc - pr - (X(r) - xs), Y(r)]); }
      const L = [...left, ...right], soil = g.createLinearGradient(0, top, 0, h); soil.addColorStop(0, '#f1ddb8'); soil.addColorStop(1, '#d9b680');
      pen.area(g, [...L, [w + 40, h + 40], [min(-40, left[0][0]), h + 40]], soil);
      for (const q of [.32, .6, .86]) { const P = L.map(([x, y]) => [x, mix(y, h + 60, q * .55)]); pen.line(g, P, 'rgba(150,105,50,.16)', small ? 2 : 4); }
      pen.line(g, L, '#7fb765', small ? 4 : 8);
      /* 글이 놓인 왼쪽은 하늘로 지운다 */
      if (A.x0 > 40) { const f = g.createLinearGradient(A.x0 - 20, 0, A.x0 + 70, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, 0, A.x0 + 70, h); }
      g.globalCompositeOperation = 'destination-over'; air(g, w, h, '#cfe3f8', '#f6fafe'); g.globalCompositeOperation = 'source-over';
      if (ui.k && abs(d0 - 1) > .02) { const P = []; for (let i = 0; i <= 60; i++) { const r = 1 + 5.4 * (i / 60) ** 1.8; P.push([X(r), top + D * sc / r]); } pen.line(g, P, '#5a6874', 2, [6, 5]); pen.chip(g, '지구', X(3.4), top + D * sc / 3.4 + (d0 > 1 ? -1 : 1) * (small ? 14 : 24), fs, {c: GREY, W: w}); }
      /* 아주 먼 곳의 높이 */
      pen.line(g, [[xc - pr * 1.6, top], [w - 6, top]], DEEP, 2, [8, 6]);
      if (!(small && ui.half)) pen.text(g, '빠져나가는 높이', w - (small ? 8 : 18), top - (small ? 9 : 15), fs, {al: 'right', c: DEEP, w: 600});
      const earth = one(s.M) && one(s.R); world(g, xc, Y(1), pr, earth ? 0 : s.R > 3 ? 1 : 2);
      const k = part(s), hb = Y(1) - dep * min(k, 1.12), bx = xc - pr - (small ? 12 : 24), bw = small ? 9 : 18;
      if (ui.E) {
        /* 막대: 우물의 깊이(보라 테)와 처음 운동 에너지(주황) */
        pen.box(g, bx - bw / 2 - 2, top, bw + 4, dep, 3, 'rgba(255,255,255,.85)'); g.strokeStyle = DEEP; g.lineWidth = 2; g.strokeRect(bx - bw / 2 - 2, top, bw + 4, dep);
        pen.box(g, bx - bw / 2, hb, bw, Y(1) - hb, 2, HEAT);
        if (k < 1) { const r = 1 / (1 - k); pen.line(g, [[bx + bw / 2, hb], [min(X(r), w - 6), hb]], HEAT, small ? 1.8 : 2.6, [5, 5]); if (X(r) < w - 60 && !ui.half) pen.chip(g, '여기까지', X(r), hb - (small ? 14 : 24), fs, {c: HEATT, W: w}); }
        if (ui.half) { pen.line(g, [[bx + bw / 2, hb], [bx + bw / 2 + (small ? 8 : 12), hb]], HEATT, 3); pen.chip(g, '7.9 km/s', bx + (small ? 38 : 64), hb - (small ? 13 : 20), fs, {c: HEATT, W: w}); pen.chip(g, '11.2 km/s', bx + (small ? 42 : 68), top + (small ? 0 : 0), fs, {c: DEEP, W: w}); }
      }
      const shot = (r, z = 1, lift = 0) => { const x = X(r), y = Y(r), t = atan2(-dep / r ** 2 / 1, (xe - xs) / 5.4), n = [sin(t), -cos(t)], q = (small ? 5 : 9) * z; const P = [x + n[0] * (q + 3), y + n[1] * (q + 3) - lift]; if (P[0] < w + 20) shell(g, P[0], P[1], q); return [P, t]; };
      if (ui.trio) { const [P] = shot(mem.r, 1.8); if (P[0] < w - 90) pen.chip(g, '10배 무거운 포탄', min(P[0] + (small ? 58 : 100), w - (small ? 52 : 80)), P[1] + (small ? 20 : 34), fs, {c: C.ink, W: w}); if (mem.r > 1.35) shot(max(1, mem.r * .86 - .12), .8); } else {
        const [P, t] = shot(mem.r), u = mem.u, l = (small ? 30 : 58) * u, sg = 1;
        if (abs(u) > .06 && P[0] < w - 10 && !mem.rest) force(g, P[0], P[1], P[0] + cos(t) * l * sg, P[1] + sin(t) * l * sg, VEL, small ? 4 : 6);
        if (mem.r <= 6 && P[0] < w - 30) pen.chip(g, `${num(abs(u) * esc(s), 1)} km/s`, clamp(P[0] - (small ? 6 : 10) + (small ? 48 : 86), A.x0 + 60, w - 48), clamp(P[1] + (small ? 16 : 30), A.y0 + 12, h - 14), fs, {c: VEL, W: w});
      }
      if (mem.r > 6) pen.chip(g, out(s) ? '돌아오지 않아요' : mem.u > 0 ? '아주 멀리까지 가요' : '다시 떨어져요', w - (small ? 62 : 100), top + (small ? 22 : 40), fs, {c: out(s) ? DEEP : HEATT, W: w});
      if (ui.trio) { const x = xc, y = Y(1); for (const a of [.75, 1.45, 2.2]) force(g, x + cos(a) * pr * 1.05, y - sin(a) * pr * 1.05, x + cos(a) * pr * (small ? 2 : 1.85), y - sin(a) * pr * (small ? 2 : 1.85), VEL, small ? 3 : 5); }
    },
  };
  /* 두 행성을 나란히: 크기는 실제 비율 */
  const pairOf = (g, w, h, m) => {
    const {s, ui, small, A} = m, fs = m.fs, W = w - A.x0, H = h - A.y0, big = s.R > 4, R = min(H * .4, W * .27) * (big ? 1 : .82), r = R / s.R, x1 = A.x0 + W * (big ? .2 : .24), x2 = A.x0 + W * .64, y = A.y0 + H * .47;
    air(g, w, h, '#cfe3f8', '#f6fafe');
    world(g, x1, y, r, 0); world(g, x2, y, R, 2);
    const o = small ? 14 : 26;
    if (ui.names) { pen.chip(g, '질량 M, 반지름 R', x1, y + r + o, fs, {c: C.ink, W: w}); pen.chip(g, small ? '2M, 8R' : '질량 2M, 반지름 8R', x2, min(h - 16, y + R + (small ? 4 : 12)), fs, {c: C.ink, W: w}); } else {
      pen.line(g, [[x1, y], [x1 + r, y]], '#fff', 3); pen.line(g, [[x2, y], [x2 + R, y]], '#fff', 3);
      pen.chip(g, 'R', x1 + r / 2, y + o * .8, fs, {c: TIME, W: w}); pen.chip(g, '2R', x2 + R / 2, y + o * .8, fs, {c: TIME, W: w});
    }
    if (ui.grav) for (const [x, q, k, t] of [[x1, r, 1, 'g'], [x2, R, 2, '2g']]) { const L = (small ? 17 : 38) * k, a = 2.2, X = x + cos(a) * q, Y = y - sin(a) * q; force(g, X - (small ? 4 : 8), Y - (small ? 6 : 10), X - (small ? 4 : 8) - cos(a) * L, Y - (small ? 6 : 10) + sin(a) * L, PULL, small ? 4 : 7); shell(g, X - (small ? 4 : 8), Y - (small ? 6 : 10), small ? 5 : 8); pen.chip(g, t, X - (small ? 14 : 28), Y - (small ? 14 : 26), fs + 1, {c: PULL, W: w}); }
  };

  Flow.add('A1-13', {parts: [gun, sats, well]});
})();
