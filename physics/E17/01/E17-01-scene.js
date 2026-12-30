/* E17-01 정류 회로: 다이오드로 교류를 한쪽으로, 스위치로 만드는 AND·OR·NOT 과 더하기. 계산은 E17-01-model.js
   교류 한 바퀴(1/60초)를 3.2초에 보여 준다: 약 200배 느리게 */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.E17_01;
  const {min, max, abs, round, PI, sin, cos, floor, hypot, atan2, log10} = Math, TAU = PI * 2;
  const DIO = '#4d5bb5', CAP = '#0b7f86', AVG = C.plum, RIP = C.orange, RIPT = C.orangeT, CHG = C.green, CUR = '#e08a00', WIRE = '#8a949e', GREY = '#aab4bd', RED = C.red, SA = C.blue, SB = '#a03a94', LAMP = '#9a6b00', GATEC = '#4d5bb5';
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k)), SLOW = 3.2;
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const board = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#e4eaf7', '#f8f9fe');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 90, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,254,255,1)'); s.addColorStop(1, 'rgba(253,254,255,0)'); g.fillStyle = '#fdfeff'; g.fillRect(0, 0, A.x0 - 89, h); g.fillStyle = s; g.fillRect(A.x0 - 90, 0, 96, h); }
  };
  /* 길을 따라 흐르는 화살촉. 멈춘 그림에서도 방향이 보인다 */
  const along = (g, p, off, small, c = CUR, a = 1) => {
    const gap = small ? 23 : 40, r = small ? 4.4 : 8; let s0 = ((off % gap) + gap) % gap, acc = 0; g.globalAlpha = a;
    for (let i = 1; i < p.length; i++) {
      const [x0, y0] = p[i - 1], [x1, y1] = p[i], L = hypot(x1 - x0, y1 - y0), q = atan2(y1 - y0, x1 - x0);
      while (s0 <= acc + L) { const k = (s0 - acc) / (L || 1); g.save(); g.translate(mix(x0, x1, k), mix(y0, y1, k)); g.rotate(q); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * .7, -r * .85); g.lineTo(-r * .25, 0); g.lineTo(-r * .7, r * .85); g.closePath(); g.fillStyle = c; g.fill(); g.restore(); s0 += gap; }
      acc += L;
    }
    g.globalAlpha = 1;
  };
  const live = (g, p, small, a = 1) => { g.globalAlpha = a; pen.line(g, p, '#ffd589', small ? 7 : 13); pen.line(g, p, '#fff3da', small ? 4 : 8); g.globalAlpha = 1; };
  const wires = (g, small, ...ps) => { for (const p of ps) pen.line(g, p, WIRE, small ? 2 : 3.4); };
  const node = (g, x, y, small) => pen.dot(g, x, y, small ? 3 : 5.5, '#5d6873');

  /* ── 1. 정류 ── */
  /* 다이오드: 화살표 쪽으로만. on 1 열림, 0 막힘, -1 끊어짐 */
  const diode = (g, x, y, r, q, on) => {
    g.save(); g.shadowColor = 'rgba(40,50,90,.2)'; g.shadowBlur = 6; pen.dot(g, x, y, r * 1.45, '#fff'); g.restore(); g.beginPath(); g.arc(x, y, r * 1.45, 0, 7); g.strokeStyle = on > 0 ? DIO : GREY; g.lineWidth = max(1.4, r * .13); g.stroke();
    g.save(); g.translate(x, y); g.rotate(q); const c = on > 0 ? DIO : GREY; g.beginPath(); g.moveTo(r * .62, 0); g.lineTo(-r * .62, -r * .76); g.lineTo(-r * .62, r * .76); g.closePath(); g.fillStyle = c; g.fill(); pen.line(g, [[r * .7, -r * .8], [r * .7, r * .8]], c, max(2.4, r * .24)); g.restore();
    if (on < 0) for (const s of [-1, 1]) pen.line(g, [[x - r * .95, y - s * r * .95], [x + r * .95, y + s * r * .95]], RED, max(2.6, r * .26));
  };
  /* 전기를 밀어 주는 쪽: 교류(~) 또는 전지. V 의 부호가 미는 방향 */
  const source = (g, x, y, r, V, o = {}) => {
    const k = clamp(abs(V) / 10, 0, 1), s = V >= 0 ? 1 : -1;
    if (o.cell) { const L = r * 1.7, H = r * .78; g.save(); g.translate(x, y); if (s < 0) g.scale(-1, 1); pen.box(g, -L, -H, L * 1.75, H * 2, H * .25, '#3f4d59'); pen.box(g, L * .1, -H, L * .82, H * 2, H * .25, '#d99a2b'); pen.box(g, L * .9, -H * .4, L * .14, H * .8, 2, '#c9d1d8'); g.restore(); pen.text(g, '−', x - s * L * .5, y, max(13, r * .8), {halo: 0, c: '#fff', w: 700}); pen.text(g, '+', x + s * L * .5, y, max(13, r * .8), {halo: 0, c: '#fff', w: 700}); return; }
    g.save(); g.shadowColor = 'rgba(40,50,90,.22)'; g.shadowBlur = 8; pen.dot(g, x, y, r, '#fff'); g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = '#5d6d88'; g.lineWidth = max(2, r * .09); g.stroke();
    if (!o.mark) pen.line(g, Array.from({length: 25}, (_, i) => [x + (i / 12 - 1) * r * .56, y - sin(i / 24 * TAU) * r * .3]), '#5d6d88', max(2, r * .1));
    const d = o.vert ? [0, -1] : [1, 0]; for (const q of [-1, 1]) { const px = x + d[0] * q * r * (o.vert ? 0 : 1), py = y + d[1] * q * r, pos = q * s > 0; g.globalAlpha = .25 + .75 * k; pen.dot(g, px, py, r * .36, pos ? RED : C.blue); g.globalAlpha = 1; pen.text(g, pos ? '+' : '−', px, py, max(13, r * .56), {halo: 0, c: '#fff', w: 700}); }
  };
  const tank = (g, x, y, h, v, small) => {
    const w = h * .62; for (const s of [-1, 1]) pen.line(g, [[x, y + s * h * .5], [x, y + s * h * .62]], WIRE, small ? 2 : 3.4);
    pen.box(g, x - w / 2, y - h / 2, w, h, small ? 4 : 8, '#fff', CAP, small ? 1.8 : 3); const q = (h - 6) * clamp(v / 10, 0, 1); if (q > 1) pen.box(g, x - w / 2 + 3, y + h / 2 - 3 - q, w - 6, q, small ? 2 : 5, 'rgba(11,150,160,.6)');
    pen.text(g, '+', x, y - h * .5 + (small ? 9 : 14), small ? 13 : 17, {c: CAP, w: 700}); pen.text(g, '−', x, y + h * .5 - (small ? 8 : 13), small ? 13 : 17, {c: CAP, w: 700});
  };
  /* 휴대폰: 5 V 가 넘으면 번개가 켜진다. 거꾸로 걸리면 붉은색 */
  const phone = (g, x, y, h, v, lv) => {
    const w = h * .56, r = h * .09, on = v > M.NEED, back = v < -M.NEED, c = on ? CHG : back ? RED : GREY;
    if (on || back) { const s = g.createRadialGradient(x, y, h * .2, x, y, h * .85); s.addColorStop(0, on ? 'rgba(40,170,90,.4)' : 'rgba(220,60,50,.4)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x - h, y - h, h * 2, h * 2); }
    pen.box(g, x - w / 2, y - h / 2, w, h, r, '#26313b'); pen.box(g, x - w / 2 + r * .42, y - h / 2 + r * .5, w - r * .84, h - r, r * .6, on ? '#e9f9ee' : back ? '#fdeceb' : '#eef2f6');
    const bw = w * .52, bh = h * .4; pen.box(g, x - bw * .18, y - bh / 2 - h * .035, bw * .36, h * .05, 1, c); pen.box(g, x - bw / 2, y - bh / 2, bw, bh, r * .5, '#fff', c, max(1.4, h * .016)); const q = (bh - 4) * clamp(lv, 0, 1); pen.box(g, x - bw / 2 + 2, y + bh / 2 - 2 - q, bw - 4, q, r * .3, on ? 'rgba(40,170,90,.45)' : back ? 'rgba(220,60,50,.35)' : 'rgba(150,165,180,.4)');
    g.save(); g.translate(x, y); const z = h * .115; g.beginPath(); [[.35, -1.2], [-.7, .2], [-.05, .2], [-.35, 1.2], [.7, -.25], [.05, -.25]].forEach(([a, b], i) => (i ? g.lineTo(a * z, b * z) : g.moveTo(a * z, b * z))); g.closePath(); g.fillStyle = c; g.fill(); g.restore();
  };
  /* 회로 하나. o: d(다이오드), C, V(지금 미는 전압), v(휴대폰 전압), on(다이오드가 열렸는지), off(흐른 거리) */
  const circuit = (g, m, R, o) => {
    const {small} = m, {x0, x1, yT, yB} = R, W = x1 - x0, ym = (yT + yB) / 2, xl = x0 + W * .92, xc = x0 + W * .7, a = x0 + W * (o.d > 1 ? .07 : .12), b = x0 + W * (o.d > 1 ? .5 : .42), r = small ? 9.5 : 19, sr = small ? 14 : 27, dir = o.V >= 0 ? 1 : -1, f = o.off, cap = o.C > 0, k = clamp(abs(o.V) / 3, 0, 1);
    const load = [[xl, yT], [xl, yB]];
    wires(g, small, ...(o.d > 1 ? [[[a, yT], [xl, yT], ...load.slice(1), [a, yB], [a, yT]], [[b, yT], [b, yB]], [[a, ym], [b, ym]]] : [[[a, ym], [a, yT], ...load, [a, yB], [a, ym]]]), ...(cap ? [[[xc, yT], [xc, yB]]] : []));
    const path = o.d > 1 ? (dir > 0 ? [[(a + b) / 2, ym], [b, ym], [b, yT], ...load, [a, yB], [a, ym], [(a + b) / 2, ym]] : [[(a + b) / 2, ym], [a, ym], [a, yT], ...load, [b, yB], [b, ym], [(a + b) / 2, ym]]) : dir > 0 ? [[a, ym], [a, yT], ...load, [a, yB], [a, ym]] : [[a, ym], [a, yB], [xl, yB], [xl, yT], [a, yT], [a, ym]];
    const go = o.on && k > .04 && !(o.d === 1 && dir < 0) && !(o.cut && dir > 0);
    if (go) { live(g, path, small, k); along(g, path, f, small, CUR, k); }
    if (cap && !go && o.v > .3) { const p = [[xc, ym], [xc, yT], ...load, [xc, yB], [xc, ym]]; live(g, p, small, .9); along(g, p, f, small, CAP); }
    if (o.d > 1) { for (const [x, y] of [[a, ym], [b, ym], [b, yT], [b, yB]]) node(g, x, y, small); const u = (yT + ym) / 2, l = (yB + ym) / 2; diode(g, b, u, r, -PI / 2, o.cut ? -1 : go && dir > 0 ? 1 : 0); diode(g, a, l, r, -PI / 2, go && dir > 0 ? 1 : 0); diode(g, a, u, r, -PI / 2, go && dir < 0 ? 1 : 0); diode(g, b, l, r, -PI / 2, go && dir < 0 ? 1 : 0); }
    else if (o.d) diode(g, b, yT, r, 0, go ? 1 : 0);
    if (cap) { for (const y of [yT, yB]) node(g, xc, y, small); tank(g, xc, ym, (small ? 38 : 76) * (.75 + .35 * o.C / 1000), o.v, small); }
    if (!o.box) source(g, o.d > 1 ? (a + b) / 2 : a, ym, sr, o.V, {vert: o.d < 2, cell: o.cell, mark: o.mark});
    if (!o.noload) phone(g, xl, ym, min(yB - yT - (small ? 22 : 44), small ? 82 : 190), o.v, o.lv ?? .45);
    return {a, b, xl, xc, ym, sr};
  };
  /* 화면 두 줄 오실로스코프: 회색은 들어온 교류, 보라는 휴대폰에 걸린 전압 */
  const scope = (g, m, x, y, W, H, fs, o = {}) => {
    const {small} = m, px = small ? 13 : 15, y0 = y + (small ? 24 : 44), y1 = y + H - (small ? (o.leg === 0 ? 8 : 20) : 40), zy = o.pos ? y1 - 6 : (y0 + y1) / 2, K = o.pos ? y1 - 12 - y0 : (y1 - y0) / 2 - 2, l = x + (small ? 7 : 16), r = x + W - (small ? 10 : 22), Y = v => zy - v / 10.5 * K;
    card(g, x, y, W, H); pen.text(g, small ? '휴대폰의 전압' : '휴대폰에 걸린 전압', x + (small ? 8 : 18), y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: AVG, w: 600});
    for (let i = 0; i <= 6; i++) pen.line(g, [[mix(l, r, i / 6), y0], [mix(l, r, i / 6), y1]], '#edf1f7', 1); for (const v of o.pos ? [5, 10] : [-10, -5, 5, 10]) pen.line(g, [[l, Y(v)], [r, Y(v)]], '#edf1f7', 1);
    pen.line(g, [[l, zy], [r, zy]], '#aeb8c2', small ? 1.2 : 1.8);
    const n = small ? 110 : 200; fs.forEach(([f, c, w, dash]) => { const p = []; for (let i = 0; i <= n; i++) { const v = f(1 - i / n); if (v == null) continue; p.push([mix(l, r, i / n), Y(v)]); } if (p.length > 1) { pen.line(g, p, c, small ? w * .62 : w, dash); } if (!dash && p.length) pen.dot(g, p[p.length - 1][0], p[p.length - 1][1], small ? 3.4 : 6, c); });
    if (o.leg !== 0) { const b = y + H - (small ? 9 : 19); pen.line(g, [[l, b], [l + (small ? 12 : 26), b]], GREY, small ? 2 : 3, [5, 4]); pen.text(g, '들어온 전압', l + (small ? 16 : 34), b, small ? 13 : 14.5, {al: 'left', halo: 0, c: C.soft}); }
    if (o.mark) { const [lo, hi] = o.mark, xx = r - (small ? 34 : 76); if (hi - lo > .25) { pen.line(g, [[l, Y(hi)], [r, Y(hi)]], RIP, 1.4, [4, 4]); pen.line(g, [[l, Y(lo)], [r, Y(lo)]], RIP, 1.4, [4, 4]); } pen.chip(g, `출렁임 ${num(hi - lo, 1)} V`, (l + r) / 2, Y(lo) + (small ? 15 : 26), small ? 13 : 15, {c: RIPT, W: m.w}); }
    return {Y, l, r};
  };
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 28), x1 = w - (small ? 8 : 26), W = x1 - x0; return {x0, x1, W, y0: A.y0 + (small ? 4 : 18), y1: h - (small ? 8 : 26)}; };
  const WIN = 2.2;
  const main = (g, w, h, m, o = {}) => {
    const {small, s, ui} = m, a = area(m), d = o.d ?? clamp(round(s.d), 0, 2), Cp = o.C ?? s.C, ph = still ? (o.ph ?? .27) : m.t / SLOW, q = o.cut ? ph + .5 : ph, z = M.at(o.cut ? 1 : d, Cp, q), V = o.freeze ? 7 : M.src(ph), wv = M.wave(o.cut ? 1 : d, Cp);
    board(g, w, h, m); const cw = a.W * (small ? .56 : .57), R = {x0: a.x0 + (small ? 6 : 22), x1: a.x0 + cw - (small ? 14 : 36), yT: a.y0 + (small ? 14 : 34), yB: a.y1 - (small ? 14 : 38)};
    /* 흐른 거리: 다이오드가 없으면 왔다 갔다, 있으면 앞으로만 */
    const amp = small ? 60 : 110, off = d === 0 ? (V >= 0 ? -cos(ph * TAU) : cos(ph * TAU)) * amp * .5 : ph * amp * 2;
    const G = circuit(g, m, R, {d, C: d ? Cp : 0, V, v: o.freeze ? 0 : z.v, on: o.freeze ? 0 : z.on, off, cut: o.cut, lv: d === 0 ? .5 - .2 * cos(ph * TAU) : .55});
    const sx = a.x0 + cw + (small ? 4 : 10), f = p => (o.freeze ? null : M.at(o.cut ? 1 : d, Cp, q - p * WIN).v);
    scope(g, m, sx, a.y0, a.x1 - sx, a.y1 - a.y0, [[p => M.src(ph - p * WIN), GREY, 2.6, [6, 5]], [f, AVG, 5]], {mark: ui.rip && Cp > 0 ? [Math.min(...wv.v), Math.max(...wv.v)] : null});
    if (o.freeze) pen.text(g, '?', (sx + a.x1) / 2, (a.y0 + a.y1) / 2, small ? 38 : 76, {c: AVG, w: 700});
    return {G, R, a, ph, z, V};
  };
  /* 직접 뒤집어 보기 */
  const FG = m => { const a = area(m), {small} = m, cw = a.W * (small ? .56 : .57), R = {x0: a.x0 + (small ? 6 : 22), x1: a.x0 + cw - (small ? 14 : 36), yT: a.y0 + (small ? 14 : 34), yB: a.y1 - (small ? 14 : 38)}, W = R.x1 - R.x0; return {a, cw, R, bx: R.x0 + W * .285, by: (R.yT + R.yB) / 2 + (small ? 34 : 72)}; };
  const flipDraw = (g, w, h, m) => {
    const {small, mem} = m, F = FG(m), u = mem.u ?? 1, V = u * 9, v = abs(V); board(g, w, h, m);
    circuit(g, m, F.R, {d: 2, C: 0, V, v, on: abs(u) > .1, off: m.t * (small ? 34 : 64), mark: 1});
    const on = mem.down > 0, bw = small ? 56 : 108, bh = small ? 24 : 40; g.save(); g.shadowColor = 'rgba(30,50,110,.35)'; g.shadowBlur = on ? 3 : 9; g.shadowOffsetY = on ? 1 : 4; pen.box(g, F.bx - bw / 2, F.by - bh / 2 + (on ? 2 : 0), bw, bh, bh / 2, C.blue); g.restore(); pen.text(g, '뒤집기', F.bx, F.by + (on ? 2 : 0), small ? 13.5 : 18, {halo: 0, c: '#fff', w: 600});
    const sx = F.a.x0 + F.cw + (small ? 4 : 10), H = mem.H || [], T = mem.T || 0, pick = i => p => { const t = T - p * 5; for (let j = H.length - 1; j >= 0; j--) if (H[j][0] <= t) return H[j][i]; return null; };
    scope(g, m, sx, F.a.y0, F.a.x1 - sx, F.a.y1 - F.a.y0, [[pick(1), GREY, 2.6, [6, 5]], [pick(2), AVG, 5]]);
  };
  /* 어댑터 속: 자리마다 전압의 모양 */
  const adapter = (g, w, h, m) => {
    const {small} = m, a = area(m), n = 5, sw = a.W / n, ph = still ? .3 : m.t / SLOW, H = a.y1 - a.y0, yi = a.y0 + H * (small ? .73 : .72), ch = H * (small ? .4 : .42), cy = a.y0 + (small ? 0 : 6); board(g, w, h, m);
    const X = i => a.x0 + sw * (i + .5), sz = small ? 25 : 50;
    for (const s of [-1, 1]) { const p = [[X(0), yi + s * sz * .5], [X(4), yi + s * sz * .5]]; wires(g, small, p); }
    along(g, [[X(1) + sz * .8, yi - sz * .5], [X(4), yi - sz * .5]], still ? 10 : m.t * (small ? 30 : 56), small, CUR); along(g, [[X(4), yi + sz * .5], [X(1) + sz * .8, yi + sz * .5]], still ? 10 : m.t * (small ? 30 : 56), small, CUR);
    /* 콘센트 */
    pen.box(g, X(0) - sz, yi - sz, sz * 2, sz * 2, sz * .35, '#fff', '#b9c5d3', small ? 1.4 : 2.5); pen.dot(g, X(0), yi, sz * .72, '#e6ebf2'); for (const s of [-1, 1]) pen.dot(g, X(0) + s * sz * .3, yi, sz * .13, '#39444f');
    /* 변압기: 철심에 감은 두 코일 */
    pen.box(g, X(1) - sz * .85, yi - sz * .9, sz * 1.7, sz * 1.8, sz * .1, '#8a96a3'); pen.box(g, X(1) - sz * .38, yi - sz * .5, sz * .76, sz, 2, '#eef2f9'); for (let i = 0; i < 7; i++) pen.line(g, [[X(1) - sz * .98, yi - sz * .48 + i * sz * .16], [X(1) - sz * .26, yi - sz * .42 + i * sz * .16]], '#c8743a', small ? 2 : 4); for (let i = 0; i < 3; i++) pen.line(g, [[X(1) + sz * .26, yi - sz * .25 + i * sz * .22], [X(1) + sz * .98, yi - sz * .19 + i * sz * .22]], '#c8743a', small ? 2.6 : 5.4);
    /* 다이오드 넷 */
    card(g, X(2) - sz, yi - sz, sz * 2, sz * 2, sz * .2); const on = M.src(ph) >= 0; [[-1, -1, !on], [1, -1, on], [-1, 1, on], [1, 1, !on]].forEach(([p, q, k]) => diode(g, X(2) + p * sz * .48, yi + q * sz * .48, sz * .26, -PI / 2, k ? 1 : 0));
    const zc = M.at(2, 500, ph).v; tank(g, X(3), yi, sz * 1.7, zc, small); phone(g, X(4), yi, sz * 2.3, zc, .6);
    const wv = [[p => M.src(p) * 1, '#5d6d88'], [p => M.src(p) * .42, '#5d6d88'], [p => abs(M.src(p)) * .42, AVG], [p => M.at(2, 500, p).v * .42, AVG]];
    wv.forEach(([f, c], i) => {
      const x = a.x0 + sw * i + (small ? 2 : 8), W = sw - (small ? 4 : 16), zy = cy + ch * .56, K = ch * (small ? .37 : .36); card(g, x, cy, W, ch, small ? 7 : 12); pen.line(g, [[x + 5, zy], [x + W - 5, zy]], '#c3ccd5', 1.2); const nn = 80; pen.line(g, Array.from({length: nn + 1}, (_, j) => [mix(x + 6, x + W - (small ? 7 : 12), j / nn), zy - f(ph - (1 - j / nn) * 1.7) / 10 * K]), c, small ? 2.2 : 3.8);
      if (!small) pen.arrow(g, X(i), cy + ch + 4, X(i), yi - sz - 34, '#c3ccd5', 3);
    });
    const t = small ? ['콘센트', '변압기', '다이오드', '축전기'] : ['콘센트', '변압기', '다이오드 넷', '축전기', '휴대폰'], u = ['왕복해요', '작게 낮춰요', '한쪽으로', '고르게']; t.forEach((q, i) => pen.text(g, q, X(i), small ? cy + ch + 11 : yi + sz + 22, small ? 13 : 16, {w: 600, c: C.ink}));
    if (!small) u.forEach((q, i) => pen.text(g, q, X(i), cy + 17, 14.5, {halo: 0, c: i < 2 ? '#5d6d88' : AVG, w: 600}));
  };
  /* 전지를 거꾸로 넣어도 가는 장난감 */
  const toy = (g, w, h, m) => {
    const {small, ui} = m, a = area(m), open = ui.toy > 1, t = still ? .8 : m.t, dir = open ? (floor(t / 2.6) % 2 ? -1 : 1) : 1, z = small ? 1 : 1.9, f = h - (small ? 9 : 26), H = f - a.y0; board(g, w, h, m); pen.box(g, a.x0 - 30, f, a.W + 60, h, 0, '#cfd8e6');
    const x0 = a.x0 + a.W * .08, x1 = a.x1 - a.W * .04, wr = small ? 19 : 38, yb = f - wr * 1.05, yt = a.y0 + (small ? 6 : 14);
    g.beginPath(); g.roundRect(x0, yt, x1 - x0, yb - yt, small ? 16 : 34); g.fillStyle = '#ffd9d2'; g.fill(); g.strokeStyle = '#e0705c'; g.lineWidth = small ? 3 : 6; g.stroke();
    const R = {x0: x0 + (small ? 26 : 60), x1: x1 - (small ? 32 : 70), yT: yt + (small ? 17 : 38), yB: yb - (small ? 15 : 34)};
    for (const q of [.2, .8]) { const X = mix(x0, x1, q), b = open ? t * 3 : 0; pen.dot(g, X, f - wr, wr, '#2b3640'); pen.dot(g, X, f - wr, wr * .55, '#dbe3ea'); for (let i = 0; i < 3; i++) pen.line(g, [[X, f - wr], [X + cos(b + i * TAU / 3) * wr * .5, f - wr + sin(b + i * TAU / 3) * wr * .5]], '#8794a0', small ? 2 : 4); }
    const G = circuit(g, m, R, {d: 2, C: 0, V: dir * 9, v: 9, on: open, off: t * 34 * z, cell: 1, noload: 1});
    const X = G.xl, Y = G.ym, r = small ? 20 : 42, b = open ? t * 5 : .4; pen.dot(g, X, Y, r, '#5b6b7e'); pen.dot(g, X, Y, r * .82, '#eef2f7'); for (let i = 0; i < 3; i++) { g.save(); g.translate(X, Y); g.rotate(b + i * TAU / 3); g.beginPath(); g.ellipse(r * .42, 0, r * .4, r * .17, 0, 0, 7); g.fillStyle = open ? CHG : GREY; g.fill(); g.restore(); } pen.dot(g, X, Y, r * .13, '#39444f');
    pen.chip(g, '전동기', X, Y + r + (small ? 11 : 22), small ? 13 : 15, {c: C.ink, W: w});
    if (!open) { const y = Y; for (const X2 of [G.a, G.b]) { pen.box(g, X2 - (small ? 17 : 34), R.yT - (small ? 9 : 14), small ? 34 : 68, R.yB - R.yT + (small ? 14 : 22), 8, '#dfe5ee', '#aab6c4', 2); pen.text(g, '?', X2, y, small ? 24 : 46, {halo: 0, c: '#5d6d88', w: 700}); } }
    else pen.chip(g, dir > 0 ? '바르게 넣음' : '거꾸로 넣음', (G.a + G.b) / 2, Y + G.sr * .8 + (small ? 14 : 28), small ? 13 : 15, {c: dir > 0 ? C.ink : RED, W: w});
  };
  const W_ = s => M.wave(clamp(round(s.d), 0, 2), s.C);

  const rect = {
    k: '정류', nick: '교류를 한쪽으로',
    s: {d: 2, C: 500}, b: {d: 2, C: 500}, act: 'd', cols: '1.1fr 1.15fr 1fr',
    n: {
      d: {i: 1, at: [0, 0], n: '다이오드', opts: ['없음', '1개', '4개'], c: DIO},
      C: {i: 1, at: [0, 1], n: '축전기의 크기', u: 'μF', min: 0, max: 1000, step: 100, x0: 0, c: CAP},
      avg: {at: [1, 0], n: '평균 전압', u: 'V', d: 1, c: AVG, f: s => W_(s).avg, e: s => (round(s.d) ? '최고 10 V' : '앞뒤가 서로 지워요')},
      rip: {at: [1, 1], n: '출렁이는 폭', u: 'V', d: 1, c: RIP, t: RIPT, f: s => W_(s).rip, e: s => (round(s.d) ? '가장 높을 때 − 낮을 때' : '+10 V에서 −10 V까지')},
      ch: {at: [2, .5], n: '충전되는 시간', u: '%', c: CHG, f: s => W_(s).ch, e: s => (round(s.d) ? '5 V가 넘는 동안만' : '넣은 만큼 도로 빼요')},
    },
    l: [['d', 'avg', '한쪽으로'], ['d', 'rip'], ['C', 'avg'], ['C', 'rip', '빈 곳을 메워'], ['avg', 'ch'], ['rip', 'ch']],
    steps: [
      {
        k: '예상', h: '콘센트의 전기를 그대로 이으면<br>휴대폰이 충전될까요?', p: '콘센트의 전류는 1초에 60번씩 왔다 갔다 하는 <b>교류</b>예요. 전압만 10 V로 낮춰 이었어요. 200배쯤 느리게 보여 줘요.',
        s: {d: 0, C: 0}, show: [], fix: 1, ui: {ask: 1}, ask: ['빨리 충전된다', '넣었다 도로 뺀다', '천천히 충전된다'],
        a: {h: '넣은 만큼<br>도로 빼 가요', show: ['avg'], ui: {ask: 0}, p: ['전류가 많이 흘러도 방향이 계속 바뀌면 소용없어요. 정말로 이으면 고장 나고 위험해요.', '맞아요. 앞으로 흐른 만큼 뒤로 흘러 평균은 0이에요. 정말로 이으면 고장 나고 위험해요.', '앞으로 흐른 만큼 뒤로도 흘러요. 정말로 이으면 고장 나고 위험해요.']},
        go: '한쪽으로만 흐르게 하려면?',
      },
      {
        k: '하나', h: '다이오드는 전류를<br>한쪽으로만 보내요', p: '삼각형이 가리키는 쪽으로만 흘러요. 거꾸로 밀 때는 길이 닫혀요. 그래서 반 바퀴는 살고 반 바퀴는 버려져요.',
        s: {d: 1, C: 0}, b: {d: 1, C: 0}, show: ['avg', 'ch'], lit: ['d', 'avg', 'ch'], fix: 1,
      },
      {
        k: '넷', h: '콘센트의 두 끝을<br>직접 뒤집어 보세요', p: '이번에는 다이오드가 넷이에요. 뒤집기 단추를 두 번 눌러, 전류가 어느 다이오드를 지나는지 따라가 보세요.',
        s: {d: 2, C: 0}, b: {d: 2, C: 0}, show: [], lit: ['d'], fix: 1, ui: {flip: 1}, need: m => m.mem.flips >= 2,
        a: {h: '어느 쪽으로 밀어도<br>휴대폰에는 같은 방향이에요', p: '한쪽일 때는 대각선의 두 개가, 뒤집으면 나머지 두 개가 길을 열어요. 휴대폰에는 언제나 위에서 아래로 흘러요.', ui: {flip: 1}},
        go: '교류를 넣어 볼까요?',
      },
      {
        k: '반반', h: '버리던 반 바퀴까지 살려<br>평균이 2배가 돼요', p: '교류를 이렇게 한쪽으로 바꾸는 일을 <b>정류</b>라고 해요. 실제로는 다이오드를 하나 지날 때마다 0.7 V쯤 줄어들어요.',
        s: {d: 2, C: 0}, b: {d: 1, C: 0}, show: ['avg', 'ch'], lit: ['d', 'avg', 'ch'], fix: 1,
      },
      {
        k: '축전기', h: '축전기가 물통처럼<br>빈 곳을 메워요', p: '전압이 높을 때 채워 두었다가 낮아지면 내보내요. 0 V까지 떨어지던 전압이 이제 조금만 출렁여요.',
        s: {d: 2, C: 500}, b: {d: 2, C: 0}, act: 'C', lit: ['C', 'avg', 'rip', 'ch'], fix: 1, ui: {rip: 1},
      },
      {
        k: '어댑터', h: '어댑터 속에서<br>차례로 다듬어요', p: '전압을 낮추고, 한쪽으로 바꾸고, 고르게 만들어요. 요즘 충전기는 순서를 바꿔 더 작게 만들지만 하는 일은 같아요.',
        s: {d: 2, C: 500}, b: {d: 2, C: 500}, lit: [], fix: 1, ui: {chain: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (round(s.d) ? (W_(s).ch > 99 ? '쉬지 않고 충전돼요' : `전체 시간의 ${num(W_(s).ch)}%만<br>충전돼요`) : '한쪽으로 모이지 않아<br>충전되지 않아요'), p: '다이오드의 수와 축전기의 크기를 바꿔 보세요. 휴대폰은 5 V가 넘는 동안만 충전된다고 셈했어요.',
        s: {d: 1, C: 100}, b: {d: 2, C: 500}, ui: {rip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '출렁임을 3 V 아래로 줄이는<br>가장 작은 축전기를 고르세요', p: '축전기가 크면 자리를 많이 차지하고 값도 비싸요.',
            s: {d: 2, C: 0}, b: {d: 2, C: 0}, act: 'C', show: [], fix: ['d'], ui: {rip: 1}, btn: '확인',
            ok: ({s}) => W_(s).rip < 3 && W_({d: 2, C: s.C - 100}).rip >= 3, yes: ({s}) => `맞았어요. ${num(s.C)} μF예요`, yp: '100 μF로는 4.2 V, 200 μF로는 2.7 V가 출렁여요. 물통이 클수록 다음번에 채울 때까지 덜 줄어들어요.',
            no: ({s}) => (W_(s).rip >= 3 ? `아직 ${num(W_(s).rip, 1)} V나 출렁여요.` : `${num(W_(s).rip, 1)} V로 줄었지만 더 작은 축전기로도 돼요.`),
          },
          {
            h: '다이오드 넷 가운데<br>하나가 끊어지면?', p: '붉은 X 표시가 된 다이오드에는 이제 전류가 흐르지 않아요. 축전기는 뗐어요.',
            s: {d: 2, C: 0}, b: {d: 2, C: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {cut: 1}, after: {cut: 2}, then: m => { m.t = 0; }, ask: ['전혀 안 나온다', '반 바퀴만 나온다', '그대로 나온다'], ok: 1,
            yes: '맞았어요. 반만 나와요', yp: '끊어진 다이오드를 지나던 길만 막히고, 반대로 밀 때의 길은 그대로예요. 다이오드 하나를 쓴 것과 같아져요.',
            why: ['전류의 길은 두 가지였어요. 하나는 아직 살아 있어요.', '', '끊어진 다이오드를 지나던 반 바퀴는 어디로 갈까요?'],
          },
          {
            h: '전지를 거꾸로 넣어도 가는<br>장난감에는 무엇이 들었을까요?', p: '전동기에는 언제나 같은 방향으로 전류가 흘러야 앞으로 가요.',
            s: {d: 2, C: 0}, b: {d: 2, C: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {toy: 1}, after: {toy: 2}, then: m => { m.t = 0; }, ask: ['축전기 하나', '다이오드 넷', '다이오드 하나'], ok: 1,
            yes: '맞았어요. 다이오드 넷이에요', yp: '교류에 쓰던 회로 그대로예요. 전지를 어느 쪽으로 넣어도 전동기에는 같은 방향으로 흘러요.',
            why: ['축전기는 고르게 할 뿐 방향을 바꾸지 못해요.', '', '하나만 있으면 거꾸로 넣었을 때 고장은 막지만 움직이지는 않아요.'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {u: 1, dir: 1, flips: 0, H: [], T: 0, down: 0}); },
    touch(m) { m.live = 2.5; },
    tick(m, e) {
      if (!m.ui.flip || !e) return; const q = m.mem; q.T = (q.T || 0) + e; q.down = max(0, (q.down || 0) - e); q.u = clamp((q.u ?? 1) + clamp((q.dir || 1) - (q.u ?? 1), -e * 5, e * 5), -1, 1);
      q.H = (q.H || []).filter(z => z[0] > q.T - 5.3); q.H.push([q.T, q.u * 9, abs(q.u) * 9]);
    },
    knobs(m) { if (!m.ui.flip) return []; const F = FG(m); return [{id: 'flip', x: F.bx, y: F.by, w: m.small ? 64 : 116, h: m.small ? 40 : 50}]; },
    grab(m) { const q = m.mem; q.dir = -(q.dir || 1); q.flips = (q.flips || 0) + 1; q.down = .16; m.live = 2.5; m.dirty = true; },
    pull() {},
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.flip) return flipDraw(g, w, h, m);
      if (ui.chain) return adapter(g, w, h, m);
      if (ui.toy) return toy(g, w, h, m);
      if (ui.cut) return main(g, w, h, m, {d: 2, C: 0, cut: 1, freeze: ui.cut < 2, ph: .77});
      if (ui.ask) return main(g, w, h, m, {freeze: 1});
      main(g, w, h, m);
    },
  };

  /* ── 2. 논리 ── */
  const bulb = (g, x, y, r, k) => {
    if (k > .02) { const s = g.createRadialGradient(x, y, r * .3, x, y, r * 2.7); s.addColorStop(0, `rgba(255,205,70,${.85 * k})`); s.addColorStop(1, 'rgba(255,215,90,0)'); pen.dot(g, x, y, r * 2.7, s); }
    pen.box(g, x - r * .4, y + r * .8, r * .8, r * .62, r * .14, '#8794a0'); pen.dot(g, x, y, r, `rgb(255,${round(mix(250, 216, k))},${round(mix(240, 100, k))})`); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = k > .5 ? '#c98a00' : '#9aa6b1'; g.lineWidth = max(1.5, r * .09); g.stroke();
    pen.line(g, [[x - r * .3, y + r * .8], [x - r * .38, y - r * .05], [x - r * .18, y + r * .2], [x, y - r * .1], [x + r * .18, y + r * .2], [x + r * .38, y - r * .05], [x + r * .3, y + r * .8]], k > .5 ? '#b9641a' : '#9aa6b1', max(1.4, r * .08));
  };
  /* 누름 스위치. rot 1 이면 세로 길에 놓고 왼쪽에서 누른다 */
  const button = (g, x, y, r, on, t, c, rot) => {
    g.save(); g.translate(x, y); if (rot) g.rotate(-PI / 2); const d = on ? 0 : -r * .5;
    pen.box(g, -r * 1.05, -r * .28, r * 2.1, r * .56, 2, '#f1f4fa'); for (const s of [-1, 1]) pen.dot(g, s * r * .85, 0, r * .2, '#5d6873');
    pen.line(g, [[0, d], [0, d - r * .8]], '#7b8792', max(2, r * .16)); pen.line(g, [[-r * .98, d], [r * .98, d]], on ? CUR : '#5d6873', max(3, r * .22));
    g.save(); g.shadowColor = 'rgba(30,40,80,.3)'; g.shadowBlur = on ? 2 : 6; g.shadowOffsetY = on ? 1 : 3; pen.box(g, -r * .72, d - r * 1.75, r * 1.44, r * 1.05, r * .3, c); g.restore();
    g.translate(0, d - r * 1.22); if (rot) g.rotate(PI / 2); pen.text(g, t, 0, 0, max(13, r * .8), {halo: 0, c: '#fff', w: 700}); g.restore();
  };
  const cell = (g, x, y, r) => { pen.box(g, x - r * .62, y - r * 1.25, r * 1.24, r * 2.5, r * .2, '#3f4d59'); pen.box(g, x - r * .62, y - r * 1.25, r * 1.24, r * .95, r * .2, '#d99a2b'); pen.box(g, x - r * .24, y - r * 1.42, r * .48, r * .2, 1, '#aab4bd'); pen.text(g, '+', x, y - r * .74, max(13, r * .8), {halo: 0, c: '#fff', w: 700}); pen.text(g, '−', x, y + r * .7, max(13, r * .8), {halo: 0, c: '#fff', w: 700}); };
  const LG = m => {
    const a = area(m), {small} = m, cw = a.W * (small ? .57 : .6), x0 = a.x0 + (small ? 16 : 46), x1 = a.x0 + cw - (small ? 22 : 74), W = x1 - x0, yT = a.y0 + (small ? 44 : 104), yB = a.y1 - (small ? 13 : 38), G = clamp(round(m.s.G), 0, 2), r = small ? 15 : 30, H = yB - yT;
    const K = G === 0 ? [[x0 + W * .3, yT], [x0 + W * .68, yT]] : G === 1 ? [[x0 + W * .5, yT], [x0 + W * .5, yT + H * (small ? .56 : .5)]] : [[x0 + W * .62, yT + H * .55]];
    return {a, cw, x0, x1, W, yT, yB, G, r, H, K, ym: (yT + yB) / 2};
  };
  const logic = (g, w, h, m) => {
    const {small, s, ui, mem} = m, L = LG(m), {x0, x1, yT, yB, G, r, K, ym, H} = L, A = round(s.A), B = round(s.B), q = M.gate(G, A, B), f = still ? 9 : m.t * (small ? 36 : 66); board(g, w, h, m);
    const top = [x0, yT], end = [[x1, yT], [x1, yB], [x0, yB]], back = [[x0, ym], top]; let paths = [], ws;
    if (G === 0) { ws = [[[x0, ym], top, ...end, [x0, ym]]]; if (q) paths = [[...back, ...end, [x0, ym]]]; }
    else if (G === 1) { const l = x0 + L.W * .2, rr = x0 + L.W * .8, y2 = K[1][1]; ws = [[[x0, ym], top, ...end, [x0, ym]], [[l, yT], [l, y2], [rr, y2], [rr, yT]]]; if (A) paths.push([...back, ...end, [x0, ym]]); if (B) paths.push([...back, [l, yT], [l, y2], [rr, y2], [rr, yT], ...end, [x0, ym]]); }
    else { const n = K[0][0]; ws = [[[x0, ym], top, ...end, [x0, ym]], [[n, yT], [n, yB]]]; paths = [A ? [...back, [n, yT], [n, yB], [x0, yB], [x0, ym]] : [...back, ...end, [x0, ym]]]; }
    wires(g, small, ...ws); for (const p of paths) live(g, p, small); for (const p of paths) along(g, p, f, small);
    if (G === 1) for (const k of [.2, .8]) node(g, x0 + L.W * k, yT, small);
    if (G === 2) { const n = K[0][0], X = x0 + L.W * .3, z = small ? .5 : 1; node(g, n, yT, small); node(g, n, yB, small); pen.box(g, X - 44 * z, yT - 13 * z, 88 * z, 26 * z, 11 * z, '#e7cfa4', '#c9a86d', 1.5); for (const [v, c] of [[-22, '#a35a22'], [0, '#2b3640'], [22, '#c23a2b']]) pen.box(g, X + v * z - 3 * z, yT - 13 * z, 6 * z, 26 * z, 0, c); pen.text(g, '저항', X, yT - (small ? 16 : 32), small ? 13 : 15, {c: C.soft, w: 600}); }
    cell(g, x0, ym, small ? 13 : 26); bulb(g, x1, ym, small ? 16 : 34, q);
    button(g, K[0][0], K[0][1], r, A, 'A', SA, G === 2); if (G < 2) button(g, K[1][0], K[1][1], r, B, 'B', SB);
    if (!mem.hit && !ui.nohint) { const k = K[0], bob = still ? 0 : abs(sin(m.t * 3)) * (small ? 3 : 6); if (G < 2) { const y = k[1] - r * (A ? 1.9 : 2.4) - (small ? 2 : 6) - bob; if (!small) pen.arrow(g, k[0], y - 30, k[0], y, SA, 6); } }
    /* 진리표 */
    const tx = L.a.x0 + L.cw + (small ? 4 : 0), tw = L.a.x1 - tx, ty = L.a.y0, th = L.a.y1 - ty, n = G === 2 ? 2 : 4, hd = small ? 27 : 58, rh = min((th - hd - (small ? 4 : 14)) / n, small ? 33 : 70), cs = G === 2 ? [.28, .72] : [.18, .46, .8], seen = (mem.seen || {})[G] || {}; card(g, tx, ty, tw, hd + rh * n + (small ? 5 : 14));
    const X = i => tx + tw * cs[i], P = small ? 14 : 20; (G === 2 ? ['A', '전구'] : ['A', 'B', '전구']).forEach((t, i) => pen.text(g, t, X(i), ty + hd * .52, t === '전구' ? (small ? 13 : 17) : P, {halo: 0, w: 700, c: t === 'A' ? SA : t === 'B' ? SB : LAMP}));
    pen.line(g, [[tx + (small ? 7 : 16), ty + hd], [tx + tw - (small ? 7 : 16), ty + hd]], '#d5dce4', 1.5);
    for (let i = 0; i < n; i++) {
      const av = G === 2 ? i : i >> 1, bv = i & 1, y = ty + hd + rh * (i + .5), now = G === 2 ? av === A : av === A && bv === B, k = seen[G === 2 ? av * 2 : i] || ui.full || (G === 2 && seen[av * 2 + 1]), o = M.gate(G, av, bv);
      if (now) pen.box(g, tx + (small ? 5 : 12), y - rh / 2 + 2, tw - (small ? 10 : 24), rh - 4, small ? 6 : 10, '#fff2d4');
      (G === 2 ? [av] : [av, bv]).forEach((v, j) => pen.text(g, `${v}`, X(j), y, P, {halo: 0, w: v ? 700 : 400, c: v ? (j ? SB : SA) : '#7b8792'}));
      const lx = X(G === 2 ? 1 : 2), br = small ? 8 : 15; if (k) { if (o) { const z = g.createRadialGradient(lx, y, 1, lx, y, br * 2); z.addColorStop(0, 'rgba(255,200,60,.8)'); z.addColorStop(1, 'rgba(255,210,90,0)'); pen.dot(g, lx, y, br * 2, z); } pen.dot(g, lx, y, br, o ? '#ffd45e' : '#e8ecf1'); g.beginPath(); g.arc(lx, y, br, 0, 7); g.strokeStyle = o ? '#c98a00' : '#b5bfc9'; g.lineWidth = small ? 1.4 : 2.2; g.stroke(); pen.text(g, `${o}`, lx, y + .5, small ? 13 : 17, {halo: 0, w: 700, c: o ? '#6b4700' : '#7b8792'}); } else pen.text(g, '?', lx, y, P, {halo: 0, c: '#aab4bd', w: 700});
    }
    if (!small && th - hd - rh * n > 60) pen.text(g, '1은 켜짐, 0은 꺼짐', tx + tw / 2, ty + hd + rh * n + 38, 15, {c: C.soft});
  };
  /* 트랜지스터 세 개: 앞의 출력이 다음 스위치를 누른다 */
  const CG = m => { const a = area(m), {small} = m, H = a.y1 - a.y0, sw = a.W * (small ? .235 : .235), x0 = a.x0 + a.W * .17; return {a, H, sw, X: i => x0 + sw * (i + .5), yT: a.y0 + (small ? 10 : 34), yB: a.y1 - (small ? 10 : 24), bx: a.x0 + (small ? 29 : 58), by: a.y0 + H * .69}; };
  const chainDraw = (g, w, h, m) => {
    const {small, s} = m, c = CG(m), {a, X, yT, yB} = c, A = round(s.A), f = still ? 9 : m.t * (small ? 34 : 60), z = small ? .46 : 1, out = [1 - A, A, 1 - A], inp = [A, 1 - A, A], yo = mix(yT, yB, .42), yt = c.by; board(g, w, h, m);
    const xe = a.x1 - (small ? 20 : 60); wires(g, small, [[a.x0 + 4, yT], [xe, yT]], [[a.x0 + 4, yB], [xe, yB]]); pen.text(g, '+', a.x0 + (small ? 4 : 0), yT + (small ? 11 : 20), small ? 15 : 22, {c: RED, w: 700}); pen.text(g, '−', a.x0 + (small ? 4 : 0), yB - (small ? 10 : 18), small ? 15 : 22, {c: C.blue, w: 700});
    for (let i = 0; i < 3; i++) {
      const x = X(i), nx = i < 2 ? X(i + 1) - 40 * z : xe, mid = x + c.sw * .52, p = [[x, yo], [mid, yo], ...(i < 2 ? [[mid, yt], [nx, yt]] : [[xe, yo]])]; wires(g, small, [[x, yT], [x, yB]], p);
      if (out[i]) { const q = [[x, yT], ...p, ...(i < 2 ? [] : [[xe, yB]])]; live(g, q, small); along(g, q, f, small); } else { const q = [[x, yT], [x, yB]]; live(g, q, small); along(g, q, f, small); }
      node(g, x, yo, small); pen.box(g, x - 11 * z, yT + 14 * z, 22 * z, (yo - yT) * .5, 6 * z, '#e7cfa4', '#c9a86d', 1.4);
      /* 트랜지스터: 검은 몸통 속의 스위치 */
      const on = inp[i], bw = 46 * z, bh = 46 * z; pen.box(g, x - bw * .85, yt - bh, bw * 1.7, bh * 2, 10 * z, '#2c3640'); pen.line(g, [[x, yt - bh], [x, yt - bh * .42]], on ? '#ffd589' : '#8d99a5', 5 * z + 1); pen.line(g, [[x, yt + bh * .42], [x, yt + bh]], on ? '#ffd589' : '#8d99a5', 5 * z + 1); pen.line(g, [[x, yt + bh * .42], on ? [x, yt - bh * .42] : [x + bw * .55, yt - bh * .3]], on ? '#ffb32e' : '#c3ccd5', 6 * z + 1.5); pen.line(g, [[x - bw * .85, yt], [x - bw * .22, yt]], on ? '#ffb32e' : '#8d99a5', 4 * z + 1); pen.dot(g, x - bw * .22, yt, 6 * z + 1, on ? '#ffb32e' : '#8d99a5');
      if (i < 2) pen.chip(g, `${out[i]}`, mid, yo, small ? 14 : 20, {c: out[i] ? '#8a5a00' : '#66727e', W: w});
    }
    /* 손으로 누르는 첫 스위치 */
    const p0 = [[c.bx, yT], [c.bx, yt], [X(0) - 40 * z, yt]]; wires(g, small, p0); if (A) { live(g, p0, small); along(g, p0, f, small); } button(g, c.bx, mix(yT, yt, .5), small ? 14 : 26, A, 'A', SA, 1);
    wires(g, small, [[xe, yo], [xe, yB]]); bulb(g, xe, mix(yo, yB, .4), small ? 13 : 28, out[2]);
    if (!small) pen.text(g, '트랜지스터', X(0) + 48, yt + 30, 15, {al: 'left', c: C.ink, w: 600});
  };
  /* 반가산기 */
  const HG = m => { const a = area(m), {small} = m, H = a.y1 - a.y0, X = k => a.x0 + a.W * k, Y = k => a.y0 + H * k; return {a, X, Y, H, r: small ? 15 : 30, K: [[X(small ? .07 : .06), Y(small ? .4 : .38)], [X(small ? .07 : .06), Y(small ? .86 : .8)]]}; };
  const adder = (g, w, h, m) => {
    const {small, s} = m, L = HG(m), {X, Y, K, r} = L, A = round(s.A), B = round(s.B), o = A | B, c = A & B, n = 1 - c, sum = o & n, f = still ? 9 : m.t * (small ? 34 : 60); board(g, w, h, m);
    const bw = small ? 44 : 92, bh = small ? 27 : 56, OR = [X(.34), Y(small ? .3 : .28)], AN = [X(.34), Y(small ? .8 : .74)], NO = [X(.52), Y(small ? .56 : .52)], A2 = [X(.68), Y(small ? .36 : .33)], ya = K[0][1], yb = K[1][1];
    const x1 = X(.17), x2 = X(.215), in1 = OR[0] - bw / 2, d = bh * .22, lx = X(small ? .87 : .86);
    const W = [[A, [[K[0][0] + r, ya], [x1, ya], [x1, OR[1] - d], [in1, OR[1] - d]]], [A, [[x1, ya], [x1, AN[1] - d], [in1, AN[1] - d]]], [B, [[K[1][0] + r, yb], [x2, yb], [x2, OR[1] + d], [in1, OR[1] + d]]], [B, [[x2, yb], [x2, AN[1] + d], [in1, AN[1] + d]]], [o, [[OR[0] + bw / 2, OR[1]], [X(.6) - bw * .1, OR[1]], [X(.6) - bw * .1, A2[1] - d], [A2[0] - bw / 2, A2[1] - d]]], [c, [[AN[0] + bw / 2, AN[1]], [lx, AN[1]]]], [c, [[NO[0], AN[1]], [NO[0], NO[1] + bh / 2]]], [n, [[NO[0], NO[1] - bh / 2], [NO[0], A2[1] + d], [A2[0] - bw / 2, A2[1] + d]]], [sum, [[A2[0] + bw / 2, A2[1]], [lx, A2[1]]]]];
    for (const [, p] of W) wires(g, small, p); for (const [v, p] of W) if (v) { live(g, p, small); along(g, p, f, small); }
    for (const [p, v] of [[[x1, ya], A], [[x2, yb], B], [[NO[0], AN[1]], c]]) node(g, p[0], p[1], small);
    for (const [[x, y], t, v] of [[OR, 'OR', o], [AN, 'AND', c], [NO, 'NOT', n], [A2, 'AND', sum]]) { g.save(); g.shadowColor = 'rgba(40,50,90,.25)'; g.shadowBlur = 8; pen.box(g, x - bw / 2, y - bh / 2, bw, bh, small ? 7 : 13, v ? GATEC : '#fff', v ? GATEC : '#9aa8c4', small ? 1.4 : 2.4); g.restore(); pen.text(g, t, x, y, small ? 13.5 : 20, {halo: 0, w: 700, c: v ? '#fff' : '#5d6d88'}); }
    button(g, K[0][0], ya, r, A, 'A', SA); button(g, K[1][0], yb, r, B, 'B', SB);
    bulb(g, lx, A2[1], small ? 13 : 27, sum); bulb(g, lx, AN[1], small ? 13 : 27, c); pen.text(g, small ? '1의 자리' : '1의 자리', lx, A2[1] - (small ? 22 : 46), small ? 13 : 16, {w: 600, c: LAMP}); pen.text(g, small ? '2의 자리' : '2의 자리', lx, AN[1] - (small ? 22 : 46), small ? 13 : 16, {w: 600, c: LAMP});
    pen.chip(g, `${A} + ${B} = ${c}${sum}`, small ? X(.6) : X(.5), Y(small ? .06 : .07), small ? 15 : 24, {c: C.ink, W: w}); if (!small) pen.text(g, `이진수 ${c}${sum}은 ${A + B}`, X(.72), Y(.07), 16, {al: 'left', c: C.soft});
  };
  /* 칩: 쌀알로 세어 보기 */
  const chip = (g, w, h, m) => {
    const {small} = m, a = area(m), H = a.y1 - a.y0, gap = small ? 7 : 20, W = (a.W - gap) * .36, k = still ? 1 : smooth(m.t / 1.6); board(g, w, h, m);
    [[a.x0, W, '1971년', '2,300개', 0], [a.x0 + W + gap, a.W - W - gap, '2023년', '190억 개', 1]].forEach(([x, cw, t, n, i]) => {
      card(g, x, a.y0, cw, H); pen.text(g, small ? t : i ? `${t} 휴대폰 칩` : `${t} 첫 CPU 칩`, x + cw / 2, a.y0 + (small ? 14 : 28), small ? 13 : 17, {halo: 0, c: C.soft, w: 600}); pen.text(g, n, x + cw / 2, a.y0 + (small ? 34 : 64), small ? 17 : 30, {halo: 0, c: GATEC, w: 700});
      const f = a.y1 - (small ? 26 : 56), cx = x + cw / 2; pen.line(g, [[x + (small ? 8 : 18), f], [x + cw - (small ? 8 : 18), f]], '#c3ccd5', small ? 1.5 : 2.5);
      if (!i) { const r = small ? 31 : 72; g.beginPath(); g.ellipse(cx, f - r * .62, r * .86, r * .34 * k, 0, PI, 0); g.fillStyle = '#fffdf3'; g.fill(); g.strokeStyle = '#d8d0b4'; g.lineWidth = 1.2; g.stroke(); for (let j = 0; j < 26; j++) { const u = (j * .7549) % 1 * 2 - 1, v = (j * .5698) % 1; g.beginPath(); g.ellipse(cx + u * r * .72, f - r * .64 - v * r * .27 * k * (1 - u * u), r * .055, r * .026, j, 0, 7); g.fillStyle = j % 3 ? '#efe8cf' : '#fff'; g.fill(); } g.beginPath(); g.moveTo(cx - r, f - r * .66); g.bezierCurveTo(cx - r * .95, f - r * .1, cx - r * .5, f - r * .06, cx - r * .4, f - r * .04); g.lineTo(cx + r * .4, f - r * .04); g.bezierCurveTo(cx + r * .5, f - r * .06, cx + r * .95, f - r * .1, cx + r, f - r * .66); g.closePath(); g.fillStyle = '#5f8fc4'; g.fill(); pen.line(g, [[cx - r * .97, f - r * .56], [cx + r * .97, f - r * .56]], '#fff', small ? 1.4 : 3); }
      else { const cols = 8, rows = 5, z = (cw - (small ? 16 : 40)) / cols, all = 40; for (let j = 0; j < all * k; j++) { const c = j % cols, q = floor(j / cols), X = x + (small ? 8 : 20) + z * c, rh = min((f - a.y0 - (small ? 50 : 92)) / rows, z * .8), Y = f - rh * q - 2, l = z * .84, u = rh * .7; pen.box(g, X, Y - u, l * .66, u * .72, 1.5, '#f3ecd2', '#cdbf90', 1); pen.box(g, X + l * .7, Y - u * .72, l * .28, u * .48, 1.5, '#4f7fc0'); for (const e of [.16, .48, .84]) pen.dot(g, X + l * e, Y - u * .14, u * .15, '#2b3640'); } }
      pen.text(g, i ? (small ? '10톤 트럭 약 40대' : '쌀알로 치면 10톤 트럭 약 40대') : small ? '쌀 반 공기' : '쌀알로 치면 반 공기', cx, a.y1 - (small ? 12 : 27), small ? 13 : 17, {halo: 0, w: 600, c: C.ink});
    });
  };
  const hits = m => (m.ui.chain ? (c => [['A', c.bx, mix(c.yT, c.by, .5), m.small ? 14 : 26, 1]])(CG(m)) : m.ui.add ? (L => [['A', ...L.K[0], L.r, 0], ['B', ...L.K[1], L.r, 0]])(HG(m)) : m.ui.chip || m.ui.lampq || m.ui.nand ? [] : (L => L.K.map((k, i) => ['AB'[i], k[0], k[1], L.r, L.G === 2 ? 1 : 0]))(LG(m)));
  /* 가로등과 빛 감지기 */
  const street = (g, w, h, m) => {
    const {small, ui, A} = m, a = area(m), T = 6, t = still ? 4.5 : m.t % T, open = ui.lampq > 1, dk = open ? smooth((t - 1.4) / 1) - smooth((t - 5) / .9) : 0, x0 = max(A.x0 - 20, 0), f = h - (small ? 12 : 30);
    board(g, w, h, m); const bx = a.x0, by = a.y0, bw = a.W, bh = f - by; g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh + 6, small ? 10 : 18); g.clip(); const s = g.createLinearGradient(0, by, 0, f), q = (p, r) => `rgb(${p.map((v, i) => round(mix(v, r[i], dk)))})`; s.addColorStop(0, q([150, 200, 245], [22, 28, 62])); s.addColorStop(1, q([232, 243, 252], [66, 62, 110])); g.fillStyle = s; g.fillRect(bx, by, bw, bh + 6);
    pen.dot(g, bx + bw * .13, by + bh * (.24 + dk * .9), small ? 13 : 28, '#ffd86b'); if (dk > .4) for (let i = 0; i < 26; i++) pen.dot(g, bx + bw * ((i * .7549) % 1), by + bh * .55 * ((i * .5698) % 1), small ? .9 : 1.6, `rgba(255,255,255,${(dk - .4) * 1.3})`);
    pen.box(g, bx, f - (small ? 9 : 22), bw, 60, 0, q([150, 178, 140], [48, 58, 66])); const px = bx + bw * .84, on = open && dk > .5 ? 1 : 0, py = by + bh * .2; pen.line(g, [[px, f - 6], [px, py], [px - bw * .07, py]], '#5d6873', small ? 4 : 9); if (on) { const z = g.createLinearGradient(0, py, 0, f); z.addColorStop(0, 'rgba(255,225,120,.75)'); z.addColorStop(1, 'rgba(255,225,120,.08)'); g.beginPath(); g.moveTo(px - bw * .09, py + 6); g.lineTo(px - bw * .05, py + 6); g.lineTo(px + bw * .06, f - 6); g.lineTo(px - bw * .2, f - 6); g.closePath(); g.fillStyle = z; g.fill(); } pen.box(g, px - bw * .1, py - (small ? 3 : 6), bw * .06, small ? 8 : 16, 4, on ? '#ffe28a' : '#d5dce4');
    g.restore();
    /* 감지기 → 문 → 가로등 */
    const y = by + bh * .66, X = k => bx + bw * k, sv = dk > .5 ? 0 : 1, p1 = [[X(.2), y], [X(.46), y]], p2 = [[X(.46), y], [px, y]]; for (const p of [p1, p2]) { pen.line(g, p, '#fff', small ? 5 : 9); wires(g, small, p); } if (sv) { live(g, p1, small); along(g, p1, still ? 9 : m.t * 40, small); } if (on) { live(g, p2, small); along(g, p2, still ? 9 : m.t * 40, small); }
    const z = small ? .5 : 1; pen.box(g, X(.2) - 50 * z, y - 30 * z, 100 * z, 60 * z, 12 * z, '#fff', '#8794a0', 2); pen.dot(g, X(.2), y, 19 * z, sv ? '#ffd45e' : '#c9d1da'); pen.box(g, X(.46) - 52 * z, y - 32 * z, 104 * z, 64 * z, 14 * z, open ? GATEC : '#fff', GATEC, 2.4); pen.text(g, open ? 'NOT' : '?', X(.46), y, small ? 14 : 24, {halo: 0, c: open ? '#fff' : GATEC, w: 700});
    pen.chip(g, small ? `감지기 ${sv}` : `빛 감지기: ${sv}`, X(.2), y - (small ? 27 : 54), small ? 13 : 16, {c: sv ? '#8a5a00' : '#66727e', W: w}); if (open) pen.chip(g, `${on}`, X(.66), y - (small ? 14 : 26), small ? 14 : 18, {c: on ? '#8a5a00' : '#66727e', W: w});
  };
  /* AND 뒤에 NOT */
  const nand = (g, w, h, m) => {
    const {small, ui} = m, a = area(m), H = a.y1 - a.y0, X = k => a.x0 + a.W * k, Y = k => a.y0 + H * k, open = ui.nand > 1, f = still ? 9 : m.t * 40, r = small ? 16 : 32, y1 = Y(.38), y2 = Y(.78), ym = (y1 + y2) / 2, bw = small ? 50 : 104, bh = small ? 34 : 70; board(g, w, h, m);
    const ps = [[[X(.1), y1], [X(.24), y1], [X(.24), ym - bh * .22], [X(.38), ym - bh * .22]], [[X(.1), y2], [X(.24), y2], [X(.24), ym + bh * .22], [X(.38), ym + bh * .22]]], p2 = [[X(.38), ym], [X(.64), ym]], p3 = [[X(.64), ym], [X(.88), ym]]; wires(g, small, ...ps, p2, p3); for (const p of open ? [...ps, p2] : ps) { live(g, p, small); along(g, p, f, small); }
    for (const [x, t] of [[X(.38), 'AND'], [X(.64), 'NOT']]) { const v = t === 'AND' && open; g.save(); g.shadowColor = 'rgba(40,50,90,.25)'; g.shadowBlur = 8; pen.box(g, x - bw / 2, ym - bh / 2, bw, bh, small ? 8 : 15, v ? GATEC : '#fff', v ? GATEC : '#9aa8c4', small ? 1.5 : 2.5); g.restore(); pen.text(g, t, x, ym, small ? 14 : 22, {halo: 0, w: 700, c: v ? '#fff' : '#5d6d88'}); }
    button(g, X(.1), y1, r, 1, 'A', SA); button(g, X(.1), y2, r, 1, 'B', SB); bulb(g, X(.88), ym, small ? 19 : 38, 0); if (open) { pen.chip(g, '1', X(.51), ym - (small ? 16 : 30), small ? 14 : 19, {c: '#8a5a00', W: w}); pen.chip(g, '0', X(.76), ym - (small ? 16 : 30), small ? 14 : 19, {c: '#66727e', W: w}); } else pen.text(g, '?', X(.88), ym - (small ? 32 : 64), small ? 22 : 36, {c: LAMP, w: 700});
  };
  const Q = s => M.gate(clamp(round(s.G), 0, 2), round(s.A), round(s.B)), none = () => '';
  const SW = {A: 1, B: 1, G: 0};
  const gates = {
    k: '논리', nick: '스위치로 하는 셈',
    s: {A: 1, B: 0, G: 0}, b: {A: 1, B: 0, G: 0}, act: 'A', cols: '1.1fr 1.15fr 1fr',
    n: {
      A: {i: 1, at: [0, 0], n: '스위치 A', opts: ['끔', '켬'], c: SA},
      B: {i: 1, at: [0, 1], n: '스위치 B', opts: ['끔', '켬'], c: SB},
      G: {i: 1, at: [1, 1], n: '잇는 방법', opts: ['AND', 'OR', 'NOT'], c: GATEC},
      on: {at: [1, 0], n: '켠 스위치', u: '개', c: '#0b7f86', plain: 1, tag: none, f: s => round(s.A) + (round(s.G) === 2 ? 0 : round(s.B)), e: s => (round(s.G) === 2 ? 'A만 써요' : '')},
      out: {at: [2, .5], n: '전구', c: LAMP, plain: 1, tag: none, fmt: x => (x > .5 ? '켜짐' : '꺼짐'), f: Q, e: s => ['두 개를 다 켜야 해요', '하나만 켜도 돼요', '누르면 꺼져요'][clamp(round(s.G), 0, 2)]},
    },
    l: [['A', 'on'], ['B', 'on'], ['on', 'out'], ['G', 'out']],
    steps: [
      {
        k: '해 보기', h: '두 스위치를 눌러<br>표를 다 채워 보세요', p: '그림의 단추를 누르면 켜지고 다시 누르면 꺼져요. 네 가지를 모두 해 보세요. 1은 켜짐, 0은 꺼짐이에요.',
        s: {A: 0, B: 0, G: 0}, b: {A: 0, B: 0, G: 0}, show: ['on'], lit: ['A', 'B', 'on'], fix: ['G'], need: m => Object.keys((m.mem.seen || {})[0] || {}).length === 4,
        a: {h: '둘 다 켜야만<br>불이 들어와요', p: 'A <b>그리고</b> B라서 <b>AND 문</b>이라고 불러요. 손이 끼지 않게 두 손으로 두 단추를 함께 눌러야 움직이는 기계가 이렇게 생겼어요.', show: ['on', 'out']},
        go: '나란히 이으면?',
      },
      {
        k: 'OR', h: '갈래를 나누면<br>하나만 켜도 돼요', p: '전류가 갈 수 있는 길이 둘이에요. A <b>또는</b> B 가운데 하나만 이어져도 켜지는 <b>OR 문</b>이에요.',
        s: {A: 0, B: 1, G: 1}, b: {A: 0, B: 1, G: 1}, fix: ['G'], ui: {full: 1},
      },
      {
        k: 'NOT', h: '누르면 오히려<br>꺼지게 할 수도 있어요', p: '스위치를 누르면 전류가 쉬운 길로 다 가 버려서 전구가 꺼져요. 입력을 뒤집는 <b>NOT 문</b>이에요. 문을 닫으면 단추가 눌려 꺼지는 냉장고 전등도 이렇게 뒤집어요.',
        s: {A: 0, B: 0, G: 2}, b: {A: 0, B: 0, G: 2}, fix: ['G', 'B'], ui: {full: 1},
      },
      {
        k: '손 대신', h: '트랜지스터는<br>전기가 누르는 스위치예요', p: '손가락 대신 작은 전류가 눌러요. 그래서 앞의 출력이 다음 스위치를 누를 수 있어요. A를 눌러 차례로 뒤집히는 것을 보세요.',
        s: {A: 1, B: 0, G: 2}, b: {A: 1, B: 0, G: 2}, lit: ['A'], show: [], fix: ['G', 'B'], ui: {chain: 1},
      },
      {
        k: '더하기', h: ({s}) => `문 네 개를 이으면<br>${round(s.A)} + ${round(s.B)}을 셈해요`, p: '컴퓨터는 0과 1만 써서 세요. 둘 다 1이면 1의 자리는 0이 되고 2의 자리로 올라가요. 단추를 눌러 네 가지를 다 셈해 보세요.',
        s: {A: 1, B: 1, G: 0}, b: {A: 1, B: 1, G: 0}, lit: ['A', 'B'], show: [], fix: ['G'], ui: {add: 1},
      },
      {
        k: '칩', h: '손톱만 한 칩 하나에<br>스위치가 190억 개', p: '반도체에 아주 작은 스위치를 새긴 덕분이에요. 사진도 지도도 인공지능도 이 스위치들이 셈해요. 스위치 하나를 0.02 g쯤 되는 쌀 한 톨로 쳐서 모아 봤어요.',
        s: {A: 1, B: 1, G: 0}, b: {A: 1, B: 1, G: 0}, lit: [], show: [], fix: 1, ui: {chip: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${M.GATE[clamp(round(s.G), 0, 2)]} 문에서<br>전구가 ${Q(s) ? '켜져요' : '꺼져요'}`, p: '잇는 방법을 바꾸면 회로도 표도 바뀌어요. 그림의 단추를 눌러도 돼요. 작은 신호를 키우는 증폭은 「바이어스와 증폭 회로」에서 볼 수 있어요.',
        s: {A: 1, B: 0, G: 1}, b: {A: 1, B: 0, G: 1}, act: 'G', ui: {full: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '버스의 하차 벨에 맞게<br>스위치를 이어 보세요', p: 'A와 B는 서로 다른 자리의 단추예요. 어느 자리에서 눌러도 불이 켜져야 해요.',
            s: {A: 1, B: 0, G: 0}, b: {A: 1, B: 0, G: 0}, act: 'G', show: ['on'], fix: ['A', 'B'], ui: {nohint: 1, lock: 1}, btn: '확인',
            ok: ({s}) => round(s.G) === 1, yes: '맞았어요. OR 문이에요', yp: '단추마다 갈래를 하나씩 만들면 어느 길로든 전류가 흘러요. 단추가 스무 개여도 갈래를 스무 개로 늘리면 돼요.',
            no: ({s}) => (round(s.G) ? '아무도 누르지 않을 때 불이 켜져 있게 돼요.' : 'A만 눌러서는 켜지지 않아요. 두 사람이 함께 눌러야 해요.'),
          },
          {
            h: '어두워지면 켜지는 가로등에는<br>어떤 문이 필요할까요?', p: '빛 감지기는 밝으면 1, 어두우면 0을 내보내요.',
            s: SW, b: SW, show: [], lit: [], keep: 1, fix: 1, ui: {lampq: 1}, after: {lampq: 2}, then: m => { m.t = 0; }, ask: ['AND 문', 'OR 문', 'NOT 문'], ok: 2,
            yes: '맞았어요. NOT 문이에요', yp: '어두워서 0이 들어오면 1로 뒤집어 불을 켜요. 밝을 때는 1이 0으로 바뀌어 저절로 꺼져요.',
            why: ['들어오는 신호가 하나뿐이고, 0일 때 1을 내보내야 해요.', '들어오는 신호가 하나뿐이고, 0일 때 1을 내보내야 해요.', ''],
          },
          {
            h: 'AND 문에 NOT 문을 이으면<br>둘 다 눌렀을 때 전구는?', p: '앞 문의 출력이 뒤 문의 입력이 돼요.',
            s: SW, b: SW, show: [], lit: [], keep: 1, fix: 1, ui: {nand: 1}, after: {nand: 2}, then: m => { m.t = 0; }, ask: ['켜진다', '꺼진다', '깜박인다'], ok: 1,
            yes: '맞았어요. 꺼져요', yp: 'AND 문이 1을 내고 NOT 문이 0으로 뒤집어요. 이렇게 묶은 문을 여러 개 이으면 AND, OR, NOT을 모두 만들 수 있어요.',
            why: ['AND 문은 1을 내보내요. 그다음 NOT 문이 하는 일은 무엇일까요?', '', '스위치를 누른 채로 두면 출력도 그대로예요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.seen = {}; m.mem.hit = 0; },
    tick(m) { const q = m.mem, G = clamp(round(m.s.G), 0, 2), k = round(m.s.A) * 2 + round(m.s.B); q.seen = q.seen || {}; (q.seen[G] = q.seen[G] || {})[k] = 1; },
    knobs(m) { if (m.ui.lock || m.task && m.ui.nohint) return []; return hits(m).map(([id, x, y, r, rot]) => (rot ? {id, x: x - r * .8, y, w: r * 2.8, h: max(34, r * 2.4)} : {id, x, y: y - r * .8, w: max(36, r * 2.4), h: r * 2.8})); },
    grab(m, id) { m.mem.hit = 1; m.set({[id]: 1 - round(m.s[id])}, id); m.live = 2.5; },
    pull() {},
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.chain) return chainDraw(g, w, h, m);
      if (ui.add) return adder(g, w, h, m);
      if (ui.chip) return chip(g, w, h, m);
      if (ui.lampq) return street(g, w, h, m);
      if (ui.nand) return nand(g, w, h, m);
      logic(g, w, h, m);
    },
  };
  Flow.add('E17-01', {parts: [rect, gates]});
})();
