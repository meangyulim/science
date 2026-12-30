/* G1-16 엔트로피와 자발적 과정: ① 두 물의 온도가 같아질 때까지 조각마다 열 ÷ 온도 ② 진공으로 퍼진 기체와 되돌리는 값.
   통은 열이 새지 않는다고 본다. 온도가 같아지는 데 걸리는 시간은 짧게 줄여 보여 준다. 계산은 G1-16-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G1_16;
  const {min, max, abs, round, floor, exp, PI, sin, cos} = Math, TAU = PI * 2;
  const HOT = C.orange, HOTT = C.orangeT, COLD = C.blue, MIX = C.plum, LOSE = '#9a5b12', GAIN = '#2f6fb3', ENT = '#0f7d84', WORK = C.green, BAD = C.red, GREY = '#76838f';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(40,70,80,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const ring = (g, x, y, r, c, w, a = 0, b = 7) => { g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, tri = u => abs(2 * (u - floor(u)) - 1);
  const back = (g, w, h, a = '#e6f1f3', b = '#fbfaf8') => pen.fade(g, 0, 0, w, h, a, b);
  const zone = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 12), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 20); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`, soft = (c, a) => c.replace('rgb', 'rgba').replace(')', `,${a})`);
  const water = t => (t < 50 ? lerp([66, 134, 214], [168, 112, 176], (t - 10) / 40) : lerp([168, 112, 176], [226, 88, 48], (t - 50) / 40));
  const flame = (g, x, y, s, t) => [[1, '#f0862b'], [.62, '#ffcf4a']].forEach(([k, c], i) => { const H = 46 * s * k * (1 + .08 * sin(t * 17 + i * 2 + x)), W = 15 * s * k; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.3, y - H * .45, x - W * .2, y - H * .6, x, y - H); g.bezierCurveTo(x + W * .4, y - H * .6, x + W * 1.3, y - H * .4, x + W, y); g.closePath(); g.fillStyle = c; g.fill(); });
  const foam = (g, x, y, w, h, r, k) => { pen.box(g, x, y, w, h, r, '#ead9b4'); for (let j = 0; j < 46; j++) pen.dot(g, x + 3 + (w - 6) * rnd(j, 1), y + 3 + (h - 6) * rnd(j, 2), (1.4 + rnd(j, 3) * 1.8) * k, '#d6bf8c'); };
  const thermo = (g, x, yb, H, t, k) => { pen.box(g, x - 5 * k, yb - H, 10 * k, H, 5 * k, '#fff'); frame(g, x - 5 * k, yb - H, 10 * k, H, 5 * k, '#9fb0bd', 1.4); const u = clamp(t / 100, .04, 1); pen.box(g, x - 2.5 * k, yb - H * u, 5 * k, H * u, 2, '#d23f31'); pen.dot(g, x, yb, 9 * k, '#d23f31'); };
  const degC = t => `${num(t)} ℃`, JK = (v, d = 0) => `${d ? v.toFixed(d) : num(v)} J/K`, mark = (g, x, y, r, ok) => { pen.dot(g, x, y, r, ok ? WORK : BAD); const q = r * .42; ok ? pen.line(g, [[x - q, y], [x - q * .2, y + q * .8], [x + q * 1.1, y - q * .8]], '#fff', r * .24) : [[-1, 1], [1, 1]].forEach(([d, e]) => pen.line(g, [[x - q * d, y - q * e], [x + q * d, y + q * e]], '#fff', r * .24)); };

  /* ══ 1. 섞이는 물 ══ */
  const TF = s => M.meet(s.a, s.z, s.m), LS = s => M.lose(s.a, s.z, s.m), GN = s => M.gain(s.a, s.z, s.m), TT = s => M.total(s.a, s.z, s.m);
  /* 스티로폼 통, 가운데 금속판. ta·tz 는 지금 온도, per 는 물 1 kg 의 높이 */
  const tub = (g, x, y, w, h, m, o) => {
    const k = o.k, p = 13 * k, dv = 8 * k, iw = (w - p * 2 - dv) / 2, yb = y + h - p, ih = h - p * 1.7, L = [[x + p, o.ta, o.mh || 1], [x + p + iw + dv, o.tz, 1]], q = m.mem.ph || 0; foam(g, x, y, w, h, 12 * k, k); pen.box(g, x + p, y + p * .7, w - p * 2, ih, 4 * k, '#f8fbfc');
    L.forEach(([X, t, mm], s) => { const H = o.per * mm, c = water(t); pen.box(g, X, yb - H, iw, H, 0, soft(c, .72)); g.save(); g.beginPath(); g.rect(X, yb - H, iw, H); g.clip(); const n = round((o.dots || 13) * mm), v = .5 + t / 60; for (let i = 0; i < n; i++) pen.dot(g, X + 5 * k + (iw - 10 * k) * tri(rnd(i, 3 + s) + q * v * (rnd(i, 1) - .5)), yb - H + 6 * k + (H - 12 * k) * tri(rnd(i, 5 + s) + q * v * (rnd(i, 2) - .5)), 3.6 * k, 'rgba(255,255,255,.72)'); g.restore(); pen.line(g, [[X, yb - H], [X + iw, yb - H]], c, 2.4 * k); });
    const Gd = g.createLinearGradient(x + p + iw, 0, x + p + iw + dv, 0); Gd.addColorStop(0, '#8d9aa6'); Gd.addColorStop(.5, '#dfe7ec'); Gd.addColorStop(1, '#8d9aa6'); pen.box(g, x + p + iw, y + p * .4, dv, ih + p * .3, 0, Gd); pen.box(g, x - 4 * k, y - 11 * k, w + 8 * k, 15 * k, 5 * k, '#d9c391');
    if (o.th !== 0) L.forEach(([X, t], s) => thermo(g, X + iw * (s ? .82 : .18), yb - 14 * k, ih * .94, t, k)); return {iw, yb, ih, cx: [L[0][0] + iw / 2, L[1][0] + iw / 2], mid: x + w / 2, top: y};
  };
  const near = (m, s, T0 = m.t) => { const u = still ? 1 : 1 - exp(-max(0, T0 - .5) * 1.5), f = TF(s); return {u, ta: mix(s.a, f, u), tz: mix(s.z, f, u)}; };
  const mixing = (g, w, h, m, on) => {   // 묻는 동안에는 되풀이해서 보여 준다
    const {small, s} = m, Z = zone(m), k = small ? .55 : 1, W = min(Z.W * .92, Z.H * 1.75), x = Z.x0 + (Z.W - W) / 2, y = Z.y0 + (small ? 34 : 62), H = Z.H - (small ? 68 : 124), q = near(m, s, on ? m.t : still ? 9 : m.t % 7), B = tub(g, x, y, W, H, m, {k, ta: q.ta, tz: q.tz, per: H * .62});
    return {B, q, Z, W, x, y, H, k};
  };
  const first = (g, w, h, m, on) => {
    back(g, w, h); const {small, s} = m, {B, q, Z, y, H, k} = mixing(g, w, h, m, on), lab = small ? 13 : 18, yb = y + H; [[0, '뜨거운 물 1 kg', s.a, HOTT], [1, '찬물 1 kg', s.z, COLD]].forEach(([i, t, a, c]) => { pen.text(g, `${t}, ${degC(a)}`, B.cx[i], y - (small ? 22 : 38), lab, {w: 600, c, W: 0}); pen.chip(g, degC(i ? q.tz : q.ta), B.cx[i], B.yb - H * .62 * .5, small ? 14 : 20, {c: MIX}); });
    for (const d of [-1, 0, 1]) if (q.u < .97 || still) pen.arrow(g, B.mid - 20 * k, B.yb - H * (.31 + d * .19), B.mid + 26 * k, B.yb - H * (.31 + d * .19), HOT, 7 * k); const Y = yb + (small ? 17 : 32); if (!on) { pen.text(g, '열 126 kJ이 옮겨 가요', B.mid, Y, small ? 14 : 19, {w: 600, c: HOTT}); return; }
    const v = still ? 1 : ease((m.t - 1.6) / 1); pen.text(g, `${JK(LS(s) * v)} 잃음`, B.cx[0], Y, small ? 15 : 23, {w: 600, c: LOSE}); pen.text(g, `${JK(GN(s) * v)} 얻음`, B.cx[1], Y, small ? 15 : 23, {w: 600, c: GAIN});
  };
  /* 뜨거운 쪽을 세 조각으로 */
  const cut = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), gap = small ? 5 : 14, cw = (Z.W - gap * 2) / 3, foot = small ? 28 : 56, H = Z.H - foot, S = M.slices(s.a, s.z, 3), d = (s.a - s.z) / 6; back(g, w, h);
    S.forEach((q, i) => { const on = still ? 1 : ease((m.t - i * .9) / .5); if (on <= 0) return; g.save(); g.globalAlpha = on; const x = Z.x0 + i * (cw + gap), cx = x + cw / 2, bw = min(cw * .5, H * .42), y0 = Z.y0 + (small ? 26 : 46), bh = H * .3, t0 = s.a - d * i; card(g, x, Z.y0, cw, H, small ? 9 : 12); pen.text(g, `${num(t0)} → ${num(t0 - d)} ℃`, cx, Z.y0 + (small ? 13 : 24), small ? 14 : 19, {halo: 0, w: 600, c: HOTT}); pen.box(g, cx - bw / 2, y0 + bh * .16, bw, bh * .84, small ? 3 : 6, soft(water(t0 - d / 2), .75)); pen.line(g, [[cx - bw / 2, y0], [cx - bw / 2, y0 + bh], [cx + bw / 2, y0 + bh], [cx + bw / 2, y0]], '#9fb0bd', small ? 2 : 4); for (let j = 0; j < 8; j++) pen.dot(g, cx + bw * .42 * (2 * tri(rnd(j, 3) + (m.mem.ph || 0) * (rnd(j, 1) - .5)) - 1), y0 + bh * (.24 + .68 * tri(rnd(j, 4) + (m.mem.ph || 0) * (rnd(j, 2) - .5))), small ? 1.8 : 3.4, 'rgba(255,255,255,.75)');
      const y1 = y0 + bh, by = y1 + H * .07, B = small ? 22 : 40; pen.arrow(g, cx, y1 + 2, cx, by + (small ? 2 : 6), HOT, small ? 4 : 7); pen.box(g, cx - bw * .56, by + (small ? 6 : 12), bw * 1.12, B, small ? 4 : 7, '#f3a766'); pen.text(g, '42 kJ', cx, by + (small ? 6 : 12) + B / 2, small ? 14 : 20, {halo: 0, w: 600, c: '#6b3206'}); const y2 = by + (small ? 6 : 12) + B; pen.text(g, `÷ ${num(q.h)} K`, cx, mix(y2, Z.y0 + H, .32), small ? 14 : 19, {halo: 0, c: C.soft, w: 600}); pen.text(g, small ? num(q.lose) : JK(q.lose), cx, mix(y2, Z.y0 + H, .72), small ? 17 : 27, {halo: 0, c: LOSE, w: 600}); g.restore(); });
    if (still || m.t > 2.9) pen.text(g, `${S.map(q => num(q.lose)).join(' + ')} = 약 ${JK(S.reduce((a, q) => a + q.lose, 0))} 잃음`, Z.x0 + Z.W / 2, Z.y1 - (small ? 8 : 18), small ? 15 : 22, {w: 600, c: LOSE});
  };
  /* 조각끼리 견주기 */
  const pairs = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), S = M.slices(s.a, s.z, 3), foot = small ? 28 : 56, H = Z.H - foot, yb = Z.y0 + H - (small ? 24 : 44), yt = Z.y0 + (small ? 38 : 62), gw = Z.W / 3; back(g, w, h); card(g, Z.x0, Z.y0, Z.W, H, small ? 9 : 12);
    S.forEach((q, i) => { const u = still ? 1 : ease((m.t - i * 1.1) / .8), v = still ? 1 : ease((m.t - i * 1.1 - .7) / .5), cx = Z.x0 + gw * (i + .5), bw = gw * .3, Y = x => yb - (yb - yt) * x / 145; pen.box(g, cx - bw * 1.08, mix(yb, Y(q.lose), u), bw, yb - mix(yb, Y(q.lose), u), 3, '#eeb079'); pen.box(g, cx + bw * .08, mix(yb, Y(q.lose), u), bw, yb - mix(yb, Y(q.lose), u), 3, '#9cc3ea'); if (v > 0) { pen.box(g, cx + bw * .08, mix(Y(q.lose), Y(q.gain), v), bw, Y(q.lose) - mix(Y(q.lose), Y(q.gain), v), 2, ENT); pen.line(g, [[cx - bw * 1.08, Y(q.lose)], [cx + bw * 1.08, Y(q.lose)]], C.ink, 1.4, [4, 3]); }
      const px = small ? 13 : 18; pen.text(g, `${num(q.h)} K`, cx - bw * .58, yb + (small ? 11 : 20), px, {halo: 0, w: 600, c: HOTT}); pen.text(g, `${num(q.c)} K`, cx + bw * .58, yb + (small ? 11 : 20), px, {halo: 0, w: 600, c: COLD}); if (u > .9) { pen.text(g, num(q.lose), cx - bw * .58, mix(Y(q.lose), yb, .5), small ? 14 : 20, {halo: 0, w: 600, c: LOSE}); pen.text(g, num(q.gain), cx + bw * .58, mix(Y(q.lose), yb, .5), small ? 14 : 20, {halo: 0, w: 600, c: '#17508f'}); } if (v > .9) pen.text(g, `+${num(q.gain - q.lose)}`, cx + bw * .58, Y(q.gain) - (small ? 9 : 16), small ? 16 : 25, {w: 600, c: ENT}); });
    pen.text(g, small ? '열 42 kJ씩 (J/K)' : '열 42 kJ이 건너갈 때마다 (J/K)', Z.x0 + (small ? 8 : 18), Z.y0 + (small ? 12 : 22), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: C.soft}); if (still || m.t > 3.9) pen.text(g, '20 + 12 + 4 = 36 J/K 늘어남', Z.x0 + Z.W / 2, Z.y1 - (small ? 8 : 18), small ? 15 : 22, {w: 600, c: ENT});
  };
  /* 더 잘게: 1도마다의 엔트로피 곡선 */
  const strips = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), l = Z.x0 + (small ? 30 : 60), r = Z.x1 - (small ? 10 : 22), t = Z.y0 + (small ? 30 : 56), b = Z.y1 - (small ? 26 : 50), f = TF(s) + M.K, a = s.a + M.K, z = s.z + M.K, X = T => l + (r - l) * (T - 283) / 80, Y = v => b - (b - t) * v / 16, S = T => M.C / T, st = still ? 3 : min(3, floor(m.t / 1.4)), n = [3, 6, 15, 60][st], px = small ? 13 : 16; back(g, w, h); card(g, Z.x0, Z.y0, Z.W, Z.H, small ? 9 : 12);
    for (const [p, q, c, d] of [[z, f, 'rgba(47,111,179,.42)', 'rgba(47,111,179,.9)'], [f, a, 'rgba(217,100,12,.38)', 'rgba(217,100,12,.9)']]) for (let i = 0; i < n; i++) { const x0 = mix(p, q, i / n), x1 = mix(p, q, (i + 1) / n), y = Y(S((x0 + x1) / 2)); pen.box(g, X(x0), y, X(x1) - X(x0) - (n > 20 ? -.4 : 1.4), b - y, 0, c); }
    pen.line(g, Array.from({length: 41}, (_, i) => { const T = 283 + 80 * i / 40; return [X(T), Y(S(T))]; }), ENT, small ? 2.2 : 3.6); pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 1.8); for (const v of [5, 10, 15]) pen.text(g, v, l - 6, Y(v), px, {al: 'right', halo: 0, c: C.soft}); for (const [T, c] of [[z, COLD], [f, MIX], [a, HOTT]]) pen.text(g, `${num(T)} K`, X(T), b + (small ? 12 : 20), px, {halo: 0, w: 600, c}); pen.text(g, small ? '1 K마다의 엔트로피 (J/K)' : '온도 1 K가 바뀔 때마다의 엔트로피 (J/K)', Z.x0 + (small ? 8 : 16), Z.y0 + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: ENT});
    pen.text(g, `얻음 ${num(GN(s))}`, X((z + f) / 2), Y(6), small ? 15 : 25, {w: 600, c: '#17508f'}); pen.text(g, `잃음 ${num(LS(s))}`, X((a + f) / 2), Y(6), small ? 15 : 25, {w: 600, c: LOSE}); pen.text(g, st > 2 ? '아주 잘게' : `${n}조각씩`, r - 2, Z.y0 + (small ? 13 : 24), px, {al: 'right', halo: 0, w: 600, c: C.soft});
  };
  /* 저절로 다시 나뉠까: 에너지 장부와 엔트로피 장부 */
  const undo = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .42 : .8, f = TF(s), tw = Z.W * .4, th = Z.H * .4, y = Z.y0 + (small ? 12 : 26); back(g, w, h, '#f1ecec', '#fbfaf8'); tub(g, Z.x0 + 4, y, tw, th, m, {k, ta: f, tz: f, per: th * .6, th: 0, dots: 10}); g.save(); g.globalAlpha = .75; tub(g, Z.x1 - tw - 4, y, tw, th, m, {k, ta: s.a, tz: s.z, per: th * .6, th: 0, dots: 10}); g.restore(); const px = small ? 14 : 20, cy = y + th * .6; [[Z.x0 + 4, f, f], [Z.x1 - tw - 4, s.a, s.z]].forEach(([x, a, z], i) => { pen.chip(g, degC(a), x + tw * .28, cy, px, {c: i ? HOTT : MIX}); pen.chip(g, degC(z), x + tw * .72, cy, px, {c: i ? COLD : MIX}); }); pen.arrow(g, Z.x0 + Z.W * .46, cy, Z.x0 + Z.W * .54, cy, BAD, small ? 6 : 10); pen.text(g, '저절로?', Z.x0 + Z.W / 2, cy - (small ? 16 : 30), small ? 13 : 19, {w: 600, c: BAD});
    const y1 = y + th + (small ? 10 : 26), hh = (Z.y1 - y1 - (small ? 6 : 14)) / 2; [['에너지', '126 − 126 = 0', '그대로라 괜찮아요', 1, C.ink], ['엔트로피', `${num(LS(s))} − ${num(GN(s))} = −${num(TT(s))}`, '줄어서 안 돼요', 0, BAD]].forEach(([n, e, t, ok, c], i) => { const Y = y1 + i * (hh + (small ? 6 : 14)); card(g, Z.x0, Y, Z.W, hh, small ? 8 : 12, ok ? 'rgba(255,255,255,.97)' : '#fdeeea'); const M1 = Y + hh / 2; pen.text(g, n, Z.x0 + (small ? 10 : 24), M1, small ? 14 : 20, {al: 'left', halo: 0, w: 600}); pen.text(g, e + (small ? '' : ok ? ' kJ' : ' J/K'), Z.x0 + Z.W * (small ? .39 : .38), M1, small ? 14 : 22, {halo: 0, w: 600, c}); pen.text(g, t, Z.x1 - (small ? 32 : 66), M1, small ? 13 : 17, {al: 'right', halo: 0, w: 600, c: ok ? WORK : BAD}); mark(g, Z.x1 - (small ? 17 : 36), M1, small ? 9 : 16, ok); });
  };
  /* 바꿔 보기 */
  const bg1 = m => { const Z = zone(m), {small} = m, k = small ? .5 : 1, W = Z.W * (small ? .58 : .6), y = Z.y0 + (small ? 16 : 30), H = Z.H - (small ? 38 : 72); return {Z, k, W, y, H, per: H * .29, yb: y + H - 13 * k, x: Z.x0 + 4, iw: (W - 34 * k) / 2}; };
  const bench1 = (g, w, h, m) => {
    const {small, s, ui} = m, B = bg1(m), {Z, k, W, y, H} = B, q = near(m, s, m.mem.run || 0), hid = ui.hide; back(g, w, h); const st = hid ? {ta: s.a, tz: s.z} : q, Tb = tub(g, B.x, y, W, H, m, {k, ta: st.ta, tz: st.tz, per: B.per, mh: s.m, dots: 9}), px = small ? 13 : 18; pen.chip(g, degC(st.ta), Tb.cx[0] + (small ? 6 : 10), B.yb - B.per * s.m * .5, px, {c: MIX}); pen.chip(g, degC(st.tz), Tb.cx[1] - (small ? 6 : 10), B.yb - B.per * .5, px, {c: MIX}); pen.text(g, `${trim(s.m, 1)} kg`, Tb.cx[0], y + H + (small ? 11 : 20), px, {w: 600, c: HOTT}); pen.text(g, '1 kg', Tb.cx[1], y + H + (small ? 11 : 20), px, {w: 600, c: COLD}); if (ui.knob) pen.knob(g, Tb.cx[0] + (small ? 6 : 10), B.yb - B.per * s.m, HOTT, 'y', m.hot === 'm' || m.hold === 'm', small ? 11 : 14);
    const X = Z.x0 + W + (small ? 12 : 30), cw = Z.x1 - X, H1 = Z.H, y1 = Z.y0 + H1 - (small ? 46 : 96), y0 = Z.y0 + (small ? 34 : 64); card(g, X, Z.y0, cw, H1, small ? 9 : 12); pen.text(g, small ? '엔트로피' : '엔트로피 (J/K)', X + cw / 2, Z.y0 + (small ? 12 : 22), small ? 13 : 16, {halo: 0, w: 600}); const top = max(450, GN(s) * 1.05); [[LS(s), '잃음', '#eeb079', LOSE], [GN(s), '얻음', '#9cc3ea', '#17508f']].forEach(([v, t, c, d], i) => { const cx = X + cw * (.28 + .44 * i), bw = cw * .32, hh = (y1 - y0) * v / top; pen.text(g, t, cx, y1 + (small ? 11 : 19), small ? 13 : 16, {halo: 0, w: 600, c: C.soft}); if (hid) return pen.text(g, '?', cx, (y0 + y1) / 2, small ? 20 : 34, {halo: 0, w: 600, c: d}); pen.box(g, cx - bw / 2, y1 - hh, bw, hh, 3, c); if (i) { const e = (y1 - y0) * TT(s) / top; pen.box(g, cx - bw / 2, y1 - hh, bw, e, 2, ENT); } pen.text(g, num(v), cx, y1 - hh - (small ? 9 : 15), small ? 14 : 20, {halo: 0, w: 600, c: d}); }); pen.line(g, [[X + cw * .08, y1], [X + cw * .92, y1]], '#8b97a2', 1.6); pen.text(g, hid ? '전체 ?' : TT(s) < .05 ? '전체 0' : `전체 +${trim(TT(s), 1)}`, X + cw / 2, Z.y0 + H1 - (small ? 16 : 34), small ? 16 : 26, {halo: 0, w: 600, c: hid ? C.soft : ENT});
  };
  /* 데우기 하나: 126 kJ 을 가운데 온도로 */
  const kettle = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), k = small ? .55 : 1, cx = Z.x0 + Z.W * .33, bw = min(Z.W * .34, 250), yb = Z.y1 - (small ? 40 : 78), bh = Z.H * .52, u = still ? 1 : ease((m.t - .3) / 2.4), t = mix(20, 50, u); back(g, w, h); for (let i = -1; i < 2; i++) flame(g, cx + i * bw * .24, yb + 30 * k, .8 * k, m.t + i); pen.box(g, cx - bw * .56, yb + 30 * k, bw * 1.12, 7 * k, 3, '#4f5d69'); pen.box(g, cx - bw / 2, yb - bh * .8, bw, bh * .8, 5 * k, soft(water(t), .75)); pen.line(g, [[cx - bw / 2, yb - bh], [cx - bw / 2, yb], [cx + bw / 2, yb], [cx + bw / 2, yb - bh]], '#8ea1b0', 6 * k); const q = m.mem.ph || 0; for (let i = 0; i < 16; i++) pen.dot(g, cx + bw * .43 * (2 * tri(rnd(i, 3) + q * (rnd(i, 1) - .5)) - 1), yb - bh * (.06 + .68 * tri(rnd(i, 5) + q * (rnd(i, 2) - .5))), 3.8 * k, 'rgba(255,255,255,.72)'); thermo(g, cx + bw * .32, yb - 16 * k, bh * 1.02, t, k); pen.chip(g, degC(t), cx - bw * .1, yb - bh * .42, small ? 14 : 21, {c: MIX}); pen.text(g, '물 1 kg', cx, yb - bh - (small ? 11 : 20), small ? 14 : 19, {w: 600, c: C.ink});
    const X = Z.x0 + Z.W * (small ? .78 : .76), T = [['받은 열', '126 kJ', HOTT], ['20 ℃에서 50 ℃로', on ? '가운데 308 K' : '온도가 변해요', MIX], ['얻은 엔트로피', on ? '409 J/K' : '몇 J/K?', on ? ENT : C.soft]]; T.forEach(([a, b, c], i) => { const Y = Z.y0 + Z.H * (.2 + .29 * i); pen.text(g, a, X, Y - (small ? 9 : 16), small ? 13 : 17, {c: C.soft, w: 600}); pen.text(g, b, X, Y + (small ? 10 : 16), small ? 16 : 26, {c, w: 600}); });
  };
  /* 섞지 않고 사이에 카르노 기관을 두었다면 */
  const crane = (g, w, h, m, on) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, gy = Z.y1 - (small ? 20 : 38), u = on ? (still ? 1 : ease((m.t - .3) / 3)) : 0; pen.fade(g, 0, 0, w, h, '#d6e8f4', '#f7f6f1'); const mx = Z.x0 + Z.W * .82; pen.area(g, [[mx - Z.W * .34, gy], [mx - Z.W * .17, gy - Z.H * .42], [mx - Z.W * .1, gy - Z.H * .36], [mx + Z.W * .02, gy - Z.H * .74], [mx + Z.W * .12, gy - Z.H * .5], [w, gy - Z.H * .3], [w, gy]], '#a9bfae'); pen.area(g, [[mx + Z.W * .02, gy - Z.H * .74], [mx - Z.W * .022, gy - Z.H * .608], [mx + Z.W * .005, gy - Z.H * .63], [mx + Z.W * .03, gy - Z.H * .59], [mx + Z.W * .062, gy - Z.H * .643]], '#fff'); pen.box(g, 0, gy, w, h - gy, 0, '#c9d3b4');
    const T = mix(1, 0, u), f = Math.sqrt((s.a + M.K) * (s.z + M.K)) - M.K, ta = mix(f, s.a, T), tz = mix(f, s.z, T), bw = Z.W * .15, bh = Z.H * .32, cup = (x, t, c, nm) => { pen.box(g, x, gy - bh, bw, bh, 2, '#f3f8fa'); pen.box(g, x, gy - bh * .82, bw, bh * .82, 4 * k, soft(water(t), .8)); pen.line(g, [[x, gy - bh], [x, gy], [x + bw, gy], [x + bw, gy - bh]], '#8396a5', 5 * k); pen.chip(g, degC(t), x + bw / 2, gy - bh * .4, small ? 13 : 18, {c}); pen.text(g, nm, x + bw / 2, gy + (small ? 11 : 19), small ? 13 : 16, {w: 600, c}); }, x0 = Z.x0 + Z.W * .02, x1 = Z.x0 + Z.W * .39; cup(x0, ta, HOTT, '1 kg'); cup(x1, tz, COLD, '1 kg'); const ex = (x0 + bw + x1) / 2, ey = gy - bh * .5, R0 = bh * .32; pen.line(g, [[x0 + bw, ey], [x1, ey]], '#c98a5e', 9 * k); const a = still ? 0 : -u * 26; pen.box(g, ex - R0 * .9, gy - 7 * k, R0 * 1.8, 7 * k, 2, '#5d6a76'); pen.box(g, ex - 5 * k, ey, 10 * k, gy - ey, 0, '#7f8d99'); ring(g, ex, ey, R0, '#7a8b99', R0 * .28); for (let i = 0; i < 6; i++) pen.line(g, [[ex, ey], [ex + R0 * cos(a + i * TAU / 6), ey + R0 * sin(a + i * TAU / 6)]], '#93a3b0', R0 * .12); pen.dot(g, ex, ey, R0 * .24, '#4f5d69');
    const top = gy - Z.H * .82, px0 = Z.x0 + Z.W * .665, wy = mix(gy - 26 * k, gy - Z.H * .7, u); pen.line(g, [[ex, ey - R0], [ex, top], [px0, top], [px0, wy - 12 * k]], '#58646f', 2.4 * k); for (const X of [ex, px0]) { pen.dot(g, X, top, 8 * k, '#6f7e8b'); pen.dot(g, X, top, 3 * k, '#fff'); } pen.box(g, px0 - 16 * k, wy - 12 * k, 32 * k, 36 * k, 4 * k, '#4c5864'); pen.text(g, small ? '1' : '1 kg', px0, wy + 6 * k, small ? 13 : 14, {halo: 0, c: '#fff', w: 600}); if (on) { pen.span(g, px0 + 28 * k, gy, px0 + 28 * k, wy + 24 * k, WORK, small ? 1.6 : 2.6, 6 * k); pen.text(g, `약 ${num(round(M.best(s.a, s.z) / 9.8 * u / 100) * 100)} m`, px0 + 40 * k, mix(gy, wy, .42), small ? 15 : 24, {al: 'left', w: 600, c: WORK}); pen.text(g, `일 ${trim(M.best(s.a, s.z) * u / 1000, 1)} kJ`, (ex + px0) / 2, top - (small ? 11 : 20), small ? 15 : 23, {w: 600, c: WORK}); } else pen.text(g, '기관을 두면?', (ex + px0) / 2, top - (small ? 11 : 20), small ? 14 : 21, {w: 600, c: C.ink});
  };

  const blend = {
    k: '섞이는 물', nick: '섞이는 물',
    s: {a: 80, z: 20, m: 1}, b: {a: 80, z: 20, m: 1}, act: 'a', cols: '1fr .9fr 1fr 1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '뜨거운 물', u: '℃', min: 50, max: 90, step: 5, x0: 50, c: HOT, t: HOTT},
      z: {i: 1, at: [0, 1], n: '찬물', u: '℃', min: 10, max: 50, step: 5, x0: 10, c: COLD},
      T: {at: [1, .5], n: '나중 온도', u: '℃', d: 1, fmt: v => trim(v, 1), c: MIX, f: TF, lo: () => 0, hi: () => 90, tag: () => '', e: s => (abs(s.m - 1) < .01 ? `(${tint(HOTT, num(s.a))} + ${tint(COLD, num(s.z))}) ÷ 2` : `(${trim(s.m, 1)} × ${tint(HOTT, num(s.a))} + ${tint(COLD, num(s.z))}) ÷ ${trim(s.m + 1, 1)}`)},
      lose: {at: [2, 0], n: '잃은 엔트로피', u: 'J/K', c: LOSE, f: LS, lo: () => 0, hi: () => 850, e: s => `${num(4200 * s.m)} × ln(${tint(HOTT, num(s.a + 273))}/${tint(MIX, trim(TF(s) + 273, 1))})`},
      gain: {at: [2, 1], n: '얻은 엔트로피', u: 'J/K', c: GAIN, f: GN, lo: () => 0, hi: () => 850, e: s => `4200 × ln(${tint(MIX, trim(TF(s) + 273, 1))}/${tint(COLD, num(s.z + 273))})`},
      S: {at: [3, .5], n: '전체 엔트로피 변화', u: 'J/K', c: ENT, f: TT, fmt: v => (abs(v) < .05 ? '0' : `+${trim(v, 1)}`), lo: () => 0, hi: () => 100, tag: () => '', e: s => `${tint(GAIN, num(GN(s)))} − ${tint(LOSE, num(LS(s)))}`},
    },
    l: [['a', 'T'], ['z', 'T'], ['T', 'lose', '열 ÷ 절대 온도'], ['T', 'gain'], ['lose', 'S'], ['gain', 'S']],
    steps: [
      {
        k: '예상', h: '열은 똑같이 주고받아요<br>엔트로피도 그럴까요?', p: '80 ℃와 20 ℃ 물이 얇은 금속판을 사이에 두고 닿아 있어요. 126 kJ이 옮겨 가면 둘 다 50 ℃가 돼요. 판을 빼고 섞어도 결과는 같아요.',
        s: {a: 80, z: 20, m: 1}, show: ['T'], fix: 1, ui: {first: 1}, ask: ['똑같이 주고받는다', '잃은 쪽이 더 크다', '얻은 쪽이 더 크다'],
        a: {h: '얻은 엔트로피가<br>더 커요', show: ['T', 'lose', 'gain'], ui: {first: 2}, p: ['열은 똑같은 126 kJ이에요. 하지만 엔트로피는 열을 온도로 나눈 값이라 찬 쪽이 더 많이 얻어요.', '거꾸로예요. 엔트로피는 열을 온도로 나눈 값이라 같은 열이면 찬 쪽이 더 많이 얻어요.', '맞아요. 엔트로피는 열을 온도로 나눈 값이에요. 같은 열이면 찬 쪽이 더 많이 얻어요.']},
        go: '373은 어떻게 셌을까요?',
      },
      {
        k: '세 조각', h: '식는 동안 온도가 변하니<br>열을 조각내어 나눠요', p: '80 ℃에서 50 ℃까지 식는 동안 42 kJ씩 세 번 나눠 줘요. 조각마다 그때의 절대 온도로 나누어 더해요. 식을수록 같은 열에도 많이 잃어요.',
        s: {a: 80, z: 20, m: 1}, show: ['T', 'lose'], lit: ['a', 'T', 'lose'], fix: 1, ui: {cut: 1},
      },
      {
        k: '견주기', h: '건너갈 때마다<br>얻는 쪽이 조금 더 커요', p: '같은 42 kJ이라도 찬 쪽은 더 작은 수로 나눠요. 처음에는 20이 남고, 온도가 가까워질수록 12, 4로 줄어요. 온도가 같아지면 차이도 0이에요.',
        s: {a: 80, z: 20, m: 1}, show: ['T', 'lose', 'gain', 'S'], lit: ['lose', 'gain', 'S'], fix: 1, ui: {pairs: 1},
      },
      {
        k: '더 잘게', h: '아주 잘게 나누면<br>곡선 아래 넓이가 돼요', p: '두 쪽 모두 30 K씩 바뀌었어요. 그런데 차가울수록 막대가 높아서 왼쪽이 더 넓어요. 넓이를 모두 더한 값이 <b>ΔS = mc ln(T<sub>나중</sub>/T<sub>처음</sub>)</b>이에요.',
        s: {a: 80, z: 20, m: 1}, show: ['T', 'lose', 'gain', 'S'], lit: ['T', 'lose', 'gain'], fix: 1, ui: {strips: 1},
      },
      {
        k: '거꾸로', h: '미지근한 물은<br>저절로 나뉘지 않아요', p: '50 ℃ 물이 다시 80 ℃와 20 ℃로 나뉘어도 에너지는 맞아요. 하지만 전체 엔트로피가 36 J/K 줄어야 해요. 저절로 일어나는 일에서는 줄지 않아요.',
        s: {a: 80, z: 20, m: 1}, show: ['T', 'lose', 'gain', 'S'], lit: ['S'], fix: 1, ui: {undo: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (TT(s) < .05 ? '온도가 같으면<br>아무 일도 일어나지 않아요' : `${num(s.a)} ℃와 ${num(s.z)} ℃를 섞으면<br>${trim(TT(s), 1)} J/K 늘어나요`), p: '두 물의 온도를 바꿔 보세요. 왼쪽 물의 높이를 끌면 뜨거운 물의 양도 바뀌어요. 어떻게 섞어도 전체는 줄지 않아요.',
        s: {a: 80, z: 40, m: 1}, ui: {bench: 1, knob: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '60 ℃를 만들면서 엔트로피를<br>가장 많이 늘려 보세요', p: '1 kg씩 섞어서 60 ℃가 되게 해요. 여러 방법 가운데 전체 엔트로피가 가장 많이 늘어나는 것은 무엇일까요?',
            s: {a: 70, z: 40, m: 1}, b: {a: 70, z: 40, m: 1}, show: [], ui: {bench: 1, hide: 1}, after: {hide: 0}, btn: '섞어 보기', then: m => { m.mem.run = 0; }, ok: m => m.s.a === 90 && m.s.z === 30,
            yes: '맞았어요. 90 ℃와 30 ℃예요', yp: '합이 120이면 언제나 60 ℃가 돼요. 70 ℃와 50 ℃라면 4 J/K도 안 늘지만 90 ℃와 30 ℃는 34 J/K 늘어요. 처음 온도 차이가 클수록 많이 늘어나요.',
            no: ({s}) => (abs(TF(s) - 60) > .1 ? `${trim(TF(s), 1)} ℃가 돼요. 두 온도의 합을 살펴보세요.` : `60 ℃는 맞아요. 이때는 ${trim(TT(s), 1)} J/K 늘어요. 더 늘릴 수 있어요.`),
          },
          {
            h: '20 ℃ 물 1 kg을 50 ℃로 데우면<br>엔트로피는 얼마나 늘까요?', p: '받은 열은 126 kJ이에요. 온도가 20 ℃에서 50 ℃까지 변하니 가운데 온도로 어림해 보세요.',
            s: {a: 80, z: 20, m: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {kettle: 1}, after: {kettle: 2}, ask: ['약 409 J/K', '약 3600 J/K', '약 4200 J/K'], ok: 0,
            yes: '맞았어요. 약 409 J/K예요', yp: '가운데 온도는 35 ℃, 곧 308 K이에요. 126000 ÷ 308 = 409 J/K이에요. 아주 잘게 나누어 더한 4200 × ln(323/293)도 409예요.',
            why: ['', '섭씨 35도로 나눈 값이에요. 절대 온도로 바꾸어 보세요.', '온도가 변한 만큼인 30으로 나눈 값이에요. 그것은 물의 비열이에요.'],
          },
          {
            h: '물을 그냥 섞어 버리면<br>무엇을 잃을까요?', p: '80 ℃와 20 ℃ 물 사이에 카르노 기관을 두면 추를 들어 올릴 수 있어요. 섞으면 그냥 50 ℃ 물이 돼요.',
            s: {a: 80, z: 20, m: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {crane: 1}, after: {crane: 2}, then: m => { m.t = 0; }, ask: ['물이 가진 에너지', '일을 시킬 기회', '아무것도 잃지 않는다'], ok: 1,
            yes: '맞았어요. 일을 시킬 기회예요', yp: '섞어도 에너지는 그대로예요. 하지만 기관을 두었다면 약 11.7 kJ의 일을 얻었어요. 1 kg을 약 1200 m 들어 올릴 일이에요. 섞고 나면 온도 차이가 없어 더는 시킬 수 없어요.',
            why: ['에너지는 126 kJ을 주고받았을 뿐 하나도 사라지지 않았어요.', '', '온도가 같아진 물 사이에서는 기관이 돌지 않아요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.run = 0; }, touch(m) { m.mem.run = 0; },
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e * .8; m.mem.run = (m.mem.run || 0) + e; },
    knobs(m) { if (!m.ui.knob) return []; const B = bg1(m); return [{id: 'm', x: B.x + 13 * B.k + B.iw / 2 + (m.small ? 6 : 10), y: B.yb - B.per * m.s.m, r: 34}]; },
    pull(m, id, x, y) { const B = bg1(m), v = clamp(round((B.yb - y) / B.per * 2) / 2, .5, 3); if (v !== m.s.m) m.mem.run = 0; m.set({m: v}); },
    draw(g, w, h, m) { const {ui} = m; if (ui.first) first(g, w, h, m, ui.first === 2); else if (ui.cut) cut(g, w, h, m); else if (ui.pairs) pairs(g, w, h, m); else if (ui.strips) strips(g, w, h, m); else if (ui.undo) undo(g, w, h, m); else if (ui.kettle) kettle(g, w, h, m, ui.kettle === 2); else if (ui.crane) crane(g, w, h, m, ui.crane === 2); else bench1(g, w, h, m); },
  };
  /* ══ 2. 퍼지는 기체 ══ 언제나 300 K, 헬륨 */
  const WB = s => M.back(s.n, s.r), DS = s => M.spread(s.n, s.r), GAS = 'rgb(150,92,176)', kelvin = T => (T < 300 ? lerp([66, 134, 214], [150, 92, 176], (T - 180) / 120) : lerp([150, 92, 176], [226, 88, 48], (T - 300) / 200));
  const atoms = (g, x, y, w, h, n, r, c, q) => { for (let i = 0; i < n; i++) pen.dot(g, x + r + (w - r * 2) * tri(rnd(i, 3) + q * (rnd(i, 1) - .5)), y + r + (h - r * 2) * tri(rnd(i, 4) + q * (rnd(i, 2) - .5)), r, c); };
  /* 스티로폼에 싸인 통. 칸막이는 전체의 at, 퍼진 정도 p, open 이면 칸막이가 위로 빠진다 */
  const room = (g, x, y, w, h, m, o) => { const k = o.k, p = 12 * k, X = x + p, Y = y + p, W = w - p * 2, H = h - p * 2, wx = X + W * o.at, up = ease(o.up) * (H + 26 * k); foam(g, x, y, w, h, 11 * k, k); pen.box(g, X, Y, W, H, 3 * k, '#fbfdfe'); const gw = W * mix(o.at, 1, o.p); pen.box(g, X, Y, gw, H, 3 * k, soft(o.c || GAS, mix(.3, .3 * Math.sqrt(o.at) + .04, o.p))); atoms(g, X, Y, gw, H, o.n, o.r, o.c || GAS, m.mem.ph || 0); if (o.up < 1) { g.save(); pen.box(g, wx - 4 * k, Y - up, 8 * k, H, 2, '#6f7e8b'); pen.box(g, wx - 11 * k, Y - up - 9 * k, 22 * k, 9 * k, 3, '#4f5d69'); g.restore(); } return {X, Y, W, H, wx}; };
  const burst = (m, per) => { const t = still ? 3 : m.t % per; return {up: clamp((t - .7) / .35, 0, 1), p: ease((t - .8) / .9)}; };
  /* 예상: 칸막이를 빼면 */
  const open1 = (g, w, h, m, on) => {
    const {small, s} = m, Z = zone(m), k = small ? .55 : 1, W = min(Z.W * .86, Z.H * 1.75), x = Z.x0 + (Z.W - W) * .4, y = Z.y0 + (small ? 40 : 74), H = Z.H - (small ? 72 : 132), b = on === 2 ? {up: 1, p: 1} : burst(m, 5); back(g, w, h, '#eee9f5', '#fbfaf8'); const R = room(g, x, y, W, H, m, {k, at: .5, p: b.p, up: b.up, n: small ? 24 : 44, r: small ? 2.6 : 4.6}), px = small ? 13 : 18, Y = y + H + (small ? 15 : 28); if (b.p < .1) { pen.text(g, '헬륨 1몰', R.X + R.W * .25, R.Y + R.H * .5, small ? 15 : 22, {w: 600, c: '#5f3480'}); pen.text(g, '진공', R.X + R.W * .75, R.Y + R.H * .5, small ? 15 : 22, {w: 600, c: C.soft}); } pen.text(g, '열이 드나들지 못하는 통', x + W / 2, Y, px, {c: C.soft, w: 600});
    const tx = x + W + (small ? 13 : 30); thermo(g, tx, y + H - 14 * k, H * .9, 60, k); pen.chip(g, on > 1 ? '300 K 그대로' : '처음 300 K', x + W * .78, y - (small ? 24 : 46), small ? 14 : 20, {c: on > 1 ? MIX : C.ink, W: w}); if (on < 2) pen.text(g, '퍼지면 몇 K?', x + W * .32, y - (small ? 24 : 46), small ? 14 : 20, {w: 600, c: MIX}); else pen.text(g, on > 2 ? '받은 열 0' : '받은 열 0, 한 일 0', x + W * .32, y - (small ? 24 : 46), small ? 14 : 20, {w: 600, c: C.ink});
  };
  /* 피스톤을 밀 때와 진공일 때 */
  const shove = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, gap = small ? 6 : 14, hh = (Z.H - gap) / 2, t = still ? 9 : m.t % 6, u = ease((t - .8) / 2.4); back(g, w, h, '#eee9f5', '#fbfaf8');
    [0, 1].forEach(i => { const y = Z.y0 + i * (hh + gap), W = Z.W * (small ? .56 : .6), x = Z.x0 + (small ? 8 : 18), ch = hh * .6, cy = y + hh * (small ? .3 : .27), V = i ? 1 + ease((t - .9) / .5) : 1 + u, T = i ? 300 : M.cool(V), c = kelvin(T), wd = W * (small ? .78 : .74); card(g, Z.x0, y, Z.W, hh, small ? 9 : 12); pen.text(g, i ? '진공으로 퍼지면' : '피스톤을 밀면', x, y + (small ? 12 : 24), small ? 13 : 18, {al: 'left', halo: 0, w: 600}); pen.box(g, x - 4 * k, cy - 4 * k, wd + 8 * k, ch + 8 * k, 5 * k, '#c3ced7'); pen.box(g, x, cy, wd, ch, 2, '#fbfdfe'); pen.box(g, x, cy, wd * V / 2, ch, 2, soft(c, i ? mix(.34, .2, V - 1) : .3)); atoms(g, x, cy, wd * V / 2, ch, small ? 14 : 26, small ? 2.4 : 4, c, (m.mem.ph || 0) * Math.sqrt(T / 300)); if (i) { if (V < 1.02) pen.box(g, x + wd / 2 - 3 * k, cy, 6 * k, ch, 2, '#6f7e8b'); } else { const X = x + wd * V / 2; pen.box(g, X - 9 * k, cy, 9 * k, ch, 2, '#5d6a76'); pen.box(g, X, cy + ch * .42, W * .3 + 30 * k, ch * .16, 2, '#96a4af'); if (u > 0 && u < 1 || still) for (const d of [.2, .8]) pen.arrow(g, X - 34 * k, cy + ch * d, X - 11 * k, cy + ch * d, WORK, 5 * k); }
      const rx = Z.x0 + Z.W * (small ? .84 : .85), done = i ? V > 1.98 : 1; pen.text(g, i ? '한 일 0' : `한 일 ${num(M.shove(1, V))} J`, rx, y + hh * .36, small ? 14 : 21, {halo: 0, w: 600, c: WORK}); pen.text(g, `${num(T)} K`, rx, y + hh * .68, small ? 17 : 28, {halo: 0, w: 600, c}); });
  };
  /* 천천히 되누르기 */
  const squeeze = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), k = small ? .5 : 1, t = still ? 9 : m.t % 7, u = ease((t - .8) / 4.2), V = 2 - u, q = M.back(1, 2) - M.back(1, V), W = Z.W * (small ? .62 : .66), x = Z.x0 + (small ? 14 : 34), ch = Z.H * .3, cy = Z.y0 + Z.H * (small ? .24 : .22), wd = W * .74; back(g, w, h, '#eee9f5', '#fbfaf8'); const by = cy + ch * .62, bh = Z.H * .42; pen.box(g, x - 24 * k, by, wd + 48 * k, bh, 8 * k, '#8ea1b0'); pen.box(g, x - 18 * k, by, wd + 36 * k, bh - 6 * k, 6 * k, '#bcdcf0'); pen.box(g, x - 4 * k, cy - 4 * k, wd + 8 * k, ch + 8 * k, 5 * k, '#c3ced7'); pen.box(g, x, cy, wd, ch, 2, '#fbfdfe'); pen.box(g, x, cy, wd * V / 2, ch, 2, soft(GAS, mix(.2, .36, u))); atoms(g, x, cy, wd * V / 2, ch, small ? 16 : 32, small ? 2.5 : 4.4, GAS, m.mem.ph || 0); const X = x + wd * V / 2; pen.box(g, X, cy, 9 * k, ch, 2, '#5d6a76'); pen.box(g, X + 9 * k, cy + ch * .42, wd * .62, ch * .16, 2, '#96a4af'); pen.arrow(g, X + wd * .62 + 58 * k, cy + ch / 2, X + wd * .62 + 14 * k, cy + ch / 2, WORK, 9 * k);
    for (const d of [.12, .27, .42]) pen.arrow(g, x + wd * d, cy + ch - 10 * k, x + wd * d, cy + ch + 34 * k, HOT, 7 * k); pen.text(g, '300 K 물', x + wd * .72, by + bh * .72, small ? 13 : 18, {w: 600, c: '#1f5a86', halo: 0}); pen.chip(g, '300 K 그대로', x + wd * .3, cy - (small ? 17 : 34), small ? 13 : 18, {c: MIX, W: w});
    const rx = Z.x0 + Z.W * (small ? .85 : .87); [['눌러 준 일', WORK, .56], ['버린 열', HOTT, .8]].forEach(([n, c, f]) => { pen.text(g, n, rx, Z.y0 + Z.H * f - (small ? 9 : 16), small ? 13 : 16, {c: C.soft, w: 600}); pen.text(g, `${num(q)} J`, rx, Z.y0 + Z.H * f + (small ? 9 : 14), small ? 17 : 28, {c, w: 600}); });
  };
  /* 압력 × 부피 조각 더하기 */
  const sum = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), l = Z.x0 + (small ? 22 : 44), r = Z.x1 - (small ? 10 : 24), t = Z.y0 + (small ? 28 : 52), b = Z.y1 - (small ? 26 : 48), X = v => l + (r - l) * (v - .7) / 1.6, Y = p => b - (b - t) * p / 1.25, st = still ? 3 : min(3, floor(m.t / 1.4)), n = [4, 8, 20, 80][st], nRT = M.R * M.T0, px = small ? 13 : 17; back(g, w, h, '#eee9f5', '#fbfaf8'); card(g, Z.x0, Z.y0, Z.W, Z.H, small ? 9 : 12); let S = 0; for (let i = 0; i < n; i++) { const v = 1 + (i + .5) / n, d = 1 / n; S += nRT * d / v; pen.box(g, X(1 + i / n), Y(1 / v), X(1 + (i + 1) / n) - X(1 + i / n) - (n > 30 ? -.4 : 1.5), b - Y(1 / v), 0, 'rgba(31,127,76,.42)'); }
    pen.line(g, Array.from({length: 61}, (_, i) => { const v = .82 + 1.46 * i / 60; return [X(v), Y(1 / v)]; }), MIX, small ? 2.4 : 4); pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8b97a2', small ? 1.4 : 1.8); pen.text(g, '압력', Z.x0 + (small ? 6 : 14), Z.y0 + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600}); pen.text(g, '처음 부피', X(1), b + (small ? 12 : 21), px, {halo: 0, w: 600, c: C.soft}); pen.text(g, '2배', X(2), b + (small ? 12 : 21), px, {halo: 0, w: 600, c: C.soft}); pen.arrow(g, X(1.78), b - (small ? 12 : 24), X(1.3), b - (small ? 12 : 24), WORK, small ? 5 : 8); pen.text(g, small ? '누르기' : '천천히 누르기', X(1.54), b - (small ? 27 : 52), px, {w: 600, c: WORK});
    pen.text(g, st > 2 ? '아주 잘게' : `${n}조각`, X(1.86), Y(.98), px, {halo: 0, w: 600, c: C.soft}); pen.text(g, `한 일 ${num(S)} J`, X(1.86), Y(.98) + (small ? 20 : 36), small ? 17 : 28, {halo: 0, w: 600, c: WORK});
  };
  /* 퍼지기와 되돌리기의 장부 */
  const books = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), gap = small ? 5 : 14, cw = (Z.W - gap * 2) / 3, H = Z.H - (small ? 0 : 6), k = small ? .42 : .8; back(g, w, h, '#eee9f5', '#fbfaf8');
    [['퍼지기', 1, '+5.76', '0', '+5.76'], ['되누르기', 2, '−5.76', '+5.76', '0'], ['돌아온 뒤', 0, '0', '+5.76', '+5.76']].forEach(([n, f, a, b, c], i) => { const on = still ? 1 : ease((m.t - i * .9) / .5); if (on <= 0) return; g.save(); g.globalAlpha = on; const x = Z.x0 + i * (cw + gap), px = small ? 13 : 17, y = Z.y0 + (small ? 26 : 48), ih = H * .26, X = x + cw * .1, W = cw * .8; card(g, x, Z.y0, cw, H, small ? 9 : 12); pen.text(g, n, x + cw / 2, Z.y0 + (small ? 13 : 25), small ? 14 : 19, {halo: 0, w: 600}); pen.box(g, X - 3, y - 3, W + 6, ih + 6, 4, '#c3ced7'); pen.box(g, X, y, W, ih, 2, '#fbfdfe'); const gw = i === 0 ? W : W / 2; pen.box(g, X, y, gw, ih, 2, soft(GAS, i ? .34 : .2)); atoms(g, X, y, gw, ih, small ? 10 : 18, small ? 2 : 3.6, GAS, m.mem.ph || 0); if (i) pen.box(g, X + W / 2, y, 8 * k, ih, 1, '#5d6a76'); if (i === 1) { pen.box(g, X + W / 2 + 8 * k, y + ih * .42, W * .4, ih * .16, 1, '#96a4af'); pen.arrow(g, X + W * .22, y + ih - 2, X + W * .22, y + ih + (small ? 12 : 26), HOT, small ? 4 : 7); }
      const y0 = y + ih + (small ? 27 : 52), dy = (Z.y0 + H - y0 - (small ? 26 : 48)) / 2; [['기체', a, MIX], ['바깥', b, HOTT]].forEach(([t, v, col], j) => { const Y = y0 + dy * j; pen.text(g, t, x + cw * .1, Y, px, {al: 'left', halo: 0, c: C.soft, w: 600}); pen.text(g, v, x + cw * .9, Y, small ? 14 : 22, {al: 'right', halo: 0, c: v === '0' ? C.soft : col, w: 600}); }); const yl = Z.y0 + H - (small ? 30 : 56); pen.line(g, [[x + cw * .08, yl], [x + cw * .92, yl]], C.line, 1.5); pen.text(g, '전체', x + cw * .1, Z.y0 + H - (small ? 15 : 28), px, {al: 'left', halo: 0, w: 600}); pen.text(g, c, x + cw * .9, Z.y0 + H - (small ? 15 : 28), small ? 16 : 25, {al: 'right', halo: 0, w: 600, c: c === '0' ? C.soft : ENT}); g.restore(); });
  };
  /* 분자마다 자리가 2배 */
  const seats = (g, w, h, m) => {
    const {small, s} = m, Z = zone(m), W1 = Z.W * (small ? .5 : .5), k = small ? .5 : 1, H = Z.H - (small ? 0 : 6); back(g, w, h, '#eee9f5', '#fbfaf8'); [[4, '퍼지기 전', '자리 12개'], [8, '퍼진 뒤', '자리 24개']].forEach(([cols, t, n], i) => { const hh = (H - (small ? 6 : 14)) / 2, y = Z.y0 + i * (hh + (small ? 6 : 14)), a = min((W1 - (small ? 20 : 50)) / 8, (hh - (small ? 34 : 60)) / 3), x0 = Z.x0 + (small ? 10 : 24), y0 = y + (small ? 26 : 46); card(g, Z.x0, y, W1, hh, small ? 9 : 12); pen.text(g, small ? `${i ? '뒤' : '전'} ${n}` : `${t}, ${n}`, x0, y + (small ? 13 : 24), small ? 13 : 18, {al: 'left', halo: 0, w: 600, c: i ? ENT : C.ink}); const f = still ? 5 : floor(m.t * 2.2), pick = floor(rnd(f, i + 1) * cols * 3) % (cols * 3); for (let c = 0; c < cols; c++) for (let r = 0; r < 3; r++) { pen.box(g, x0 + c * a + 1, y0 + r * a + 1, a - 2, a - 2, 3 * k, c < 4 ? '#ebe2f4' : '#d9eeee'); if (c * 3 + r === pick) pen.dot(g, x0 + (c + .5) * a, y0 + (r + .5) * a, a * .32, GAS); else ring(g, x0 + (c + .5) * a, y0 + (r + .5) * a, a * .16, 'rgba(120,132,145,.4)', 1); } });
    const X = Z.x0 + W1 + (small ? 6 : 16), cw = Z.x1 - X, cx = X + cw / 2; card(g, X, Z.y0, cw, H, small ? 9 : 12); [[small ? '분자 하나에' : '분자 하나에 자리가 2배', 'k ln 2', MIX, .13], ['1몰은', small ? '× 6.02×10²³' : '× 6.02×10²³개', C.ink, .43], [small ? '합치면' : '모두 합치면', '5.76 J/K', ENT, .74]].forEach(([a, b, c, f]) => { pen.text(g, a, cx, Z.y0 + H * f, small ? 13 : 17, {halo: 0, c: C.soft, w: 600}); pen.text(g, b, cx, Z.y0 + H * f + (small ? 21 : 38), small ? 17 : 29, {halo: 0, c, w: 600}); });
  };
  /* 바꿔 보기: 칸막이까지의 부피는 그대로, 벽을 끌어 8배까지 */
  const bg2 = m => { const Z = zone(m), {small} = m, k = small ? .5 : 1, W = Z.W * (small ? .62 : .64); return {Z, k, W, x: Z.x0 + 2, y: Z.y0 + (small ? 26 : 46), H: Z.H * (small ? .56 : .6), one: (W - 24 * k) / 8}; };
  const bench2 = (g, w, h, m) => {
    const {small, s, ui} = m, B = bg2(m), {Z, k, W, x, y, H, one} = B, hid = ui.hide, t = hid ? 0 : still ? 9 : m.mem.run || 0, up = clamp((t - .4) / .3, 0, 1), p = ease((t - .5) / .8), p0 = 12 * k, X = x + p0, Y = y + p0, ih = H - p0 * 2, wd = one * s.r; back(g, w, h, '#eee9f5', '#fbfaf8'); g.save(); g.setLineDash([6, 6]); frame(g, x + 1, y + 1, one * 8 + p0 * 2 - 2, H - 2, 11 * k, 'rgba(120,120,140,.35)', 1.4); g.restore(); foam(g, x, y, wd + p0 * 2, H, 11 * k, k); pen.box(g, X, Y, wd, ih, 2, '#fbfdfe'); const gw = mix(one, wd, p); pen.box(g, X, Y, gw, ih, 2, soft(GAS, .1 + .22 * s.n / 3 + .1 * one / gw)); atoms(g, X, Y, gw, ih, round(14 * s.n), small ? 2.4 : 4.2, GAS, m.mem.ph || 0); pen.line(g, [[X + one, Y], [X + one, Y + ih]], 'rgba(90,100,112,.5)', 1.4, [4, 4]); if (up < 1) pen.box(g, X + one - 4 * k, Y - up * (ih + 20 * k), 8 * k, ih, 2, '#6f7e8b'); const px = small ? 13 : 17; pen.text(g, `헬륨 ${trim(s.n, 1)}몰`, X + 2, y - (small ? 12 : 22), px, {al: 'left', w: 600, c: '#5f3480'}); if (ui.knob) pen.knob(g, X + wd + p0 * .5, Y + ih / 2, ENT, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 14);
    const sy = y + H + (small ? 12 : 24); pen.span(g, X, sy, X + one, sy, C.soft, small ? 1.6 : 2.4, 5 * k); pen.text(g, '1배', X + one / 2, sy + (small ? 13 : 22), px, {c: C.soft, w: 600}); if (s.r > 1.05) { pen.span(g, X, sy + (small ? 27 : 46), X + wd, sy + (small ? 27 : 46), ENT, small ? 1.6 : 2.6, 5 * k); pen.text(g, `${trim(s.r, 1)}배`, X + wd / 2, sy + (small ? 40 : 68), px, {c: ENT, w: 600}); }
    const cx0 = Z.x0 + W + (small ? 8 : 24), cw = Z.x1 - cx0, cx = cx0 + cw / 2, H1 = Z.H; card(g, cx0, Z.y0, cw, H1, small ? 9 : 12); [['퍼질 때 드나든 열', '0', C.soft, .1], ['되돌릴 때 버릴 열', hid ? '? J' : `${num(WB(s))} J`, HOTT, .4], [small ? '÷ 300 K' : '열 ÷ 300 K', hid ? '? J/K' : `+${trim(DS(s), DS(s) < 9.95 ? 2 : 1)}`, ENT, .71]].forEach(([a, b, c, f]) => { pen.text(g, small ? a.replace('퍼질 때 드나든 열', '드나든 열').replace('되돌릴 때 버릴 열', '버릴 열') : a, cx, Z.y0 + H1 * f, small ? 13 : 16, {halo: 0, c: C.soft, w: 600, W: 0}); pen.text(g, b, cx, Z.y0 + H1 * f + (small ? 21 : 38), small ? 17 : 28, {halo: 0, c, w: 600}); });
  };
  /* 2배씩 세 번 */
  const triple = (g, w, h, m, on) => {
    const {small} = m, Z = zone(m), k = small ? .5 : 1, n = 4, gap = small ? 7 : 16, hh = (Z.H - gap * 3 - (small ? 4 : 10)) / 4, W = Z.W * (small ? .66 : .7); back(g, w, h, '#eee9f5', '#fbfaf8'); [1, 2, 4, 8].forEach((v, i) => { const y = Z.y0 + i * (hh + gap), wd = W * v / 8; pen.box(g, Z.x0, y, wd + 8 * k, hh, 4 * k, '#ead9b4'); pen.box(g, Z.x0 + 4 * k, y + 4 * k, wd, hh - 8 * k, 2, '#fbfdfe'); pen.box(g, Z.x0 + 4 * k, y + 4 * k, wd, hh - 8 * k, 2, soft(GAS, .1 + .26 / v)); atoms(g, Z.x0 + 4 * k, y + 4 * k, wd, hh - 8 * k, small ? 12 : 20, small ? 2.2 : 3.8, GAS, m.mem.ph || 0); pen.text(g, `${v}배`, Z.x0 + wd + (small ? 14 : 24), y + hh / 2, small ? 14 : 19, {al: 'left', w: 600, c: '#5f3480'}); });
    const X = Z.x0 + W + (small ? 48 : 90); [0, 1, 2].forEach(i => { const y0 = Z.y0 + i * (hh + gap) + hh * .5, y1 = y0 + hh + gap; if (i < 2 || 1) { pen.arrow(g, X, y0 + 4, X, y1 - 4, ENT, small ? 5 : 8); pen.text(g, on || !i ? '+5.76' : '+ ?', X + (small ? 9 : 18), (y0 + y1) / 2, small ? 14 : 20, {al: 'left', w: 600, c: ENT}); } }); if (on) pen.chip(g, '모두 17.3 J/K', Z.x0 + W * (small ? .66 : .6), Z.y0 + hh * .5, small ? 14 : 22, {c: ENT, W: w});
  };

  const vacuum = {
    k: '퍼지는 기체', nick: '진공으로 퍼지는 기체',
    s: {r: 2, n: 1}, b: {r: 2, n: 1}, act: 'r', cols: '1fr 1.1fr 1.1fr',
    n: {
      r: {i: 1, at: [0, 0], n: '퍼진 부피', u: '배', d: 1, fmt: v => trim(v, 1), min: 1, max: 8, step: .5, x0: 1, c: '#7a4a9c'},
      n: {i: 1, at: [0, 1], n: '기체의 양', u: '몰', d: 1, fmt: v => trim(v, 1), min: .5, max: 3, step: .5, x0: 0, c: C.orange, t: HOTT},
      W: {at: [1, .5], n: '되돌리는 데 드는 일', u: 'J', c: WORK, f: WB, lo: () => 0, hi: s => max(M.back(s.n, 8), M.back(3, s.r)) * 1.04, e: s => `${tint(HOTT, trim(s.n, 1))} × 8.31 × 300 × ln ${tint('#7a4a9c', trim(s.r, 1))}`},
      S: {at: [2, .5], n: '늘어난 엔트로피', u: 'J/K', c: ENT, f: DS, fmt: v => (v < .005 ? '0' : `+${trim(v, v < 9.95 ? 2 : 1)}`), lo: () => 0, hi: s => max(M.spread(s.n, 8), M.spread(3, s.r)) * 1.04, e: s => `${tint(WORK, num(WB(s)))} J ÷ 300 K`},
    },
    l: [['r', 'W', '많이 퍼질수록'], ['n', 'W'], ['W', 'S', '그만큼 열로 버려요']],
    steps: [
      {
        k: '예상', h: '칸막이를 빼면 기체가<br>진공으로 퍼져요. 온도는?', p: '왼쪽에는 300 K 헬륨, 오른쪽은 텅 빈 진공이에요. 통은 단단하고 열이 드나들지 못해요. 헬륨은 이상 기체로 봐요.',
        s: {r: 2, n: 1}, show: [], fix: 1, ui: {open: 1}, ask: ['낮아진다', '그대로다', '높아진다'],
        a: {h: '온도는<br>300 K 그대로예요', show: [], ui: {open: 2}, p: ['부풀면 식는다고 본 거예요. 식으려면 무언가를 밀며 일을 해야 하는데 진공에는 밀 것이 없어요.', '맞아요. 열도 안 들어오고, 진공에는 밀 것이 없어 일도 안 해요. 그래서 분자의 빠르기가 그대로예요.', '열이 들어오지 않았고 누가 누르지도 않았어요. 분자의 빠르기가 그대로라 온도도 그대로예요.']},
        go: '밀 때와 견주기',
      },
      {
        k: '일은 0', h: '피스톤을 밀면 식지만<br>진공에서는 안 식어요', p: '둘 다 열을 막고 2배로 부풀렸어요. 피스톤을 천천히 밀면 일을 한 만큼 식어서 189 K이 돼요. 진공에서는 일이 0이니 에너지도 그대로예요.',
        s: {r: 2, n: 1}, show: [], lit: ['r'], fix: 1, ui: {shove: 1},
      },
      {
        k: '되돌리기', h: '되돌리려면 일을 해 주고<br>그만큼 열을 버려야 해요', p: '저절로는 돌아오지 않아요. 300 K 물에 담그고 천천히 누르면 1728 J의 일이 들어요. 온도가 그대로이니 똑같은 1728 J이 열로 나가요.',
        s: {r: 2, n: 1}, show: ['W'], lit: ['r', 'n', 'W'], fix: 1, ui: {squeeze: 1},
      },
      {
        k: '더하기', h: '누를수록 압력이 세져서<br>조각내어 더해요', p: '조각 하나의 넓이가 압력 × 줄어든 부피, 곧 그 조각의 일이에요. 잘게 나누어 모두 더하면 1728 J에 다가가요. <b>W = nRT ln(V₂/V₁)</b>',
        s: {r: 2, n: 1}, show: ['W'], lit: ['r', 'n', 'W'], fix: 1, ui: {sum: 1},
      },
      {
        k: '장부', h: '되돌릴 때 버린 엔트로피가<br>퍼질 때 생긴 거예요', p: '바깥은 1728 ÷ 300 = 5.76 J/K를 얻어요. 천천히 누르면 전체는 그대로이니 기체는 5.76을 잃어요. 처음으로 돌아왔으니 퍼질 때 5.76이 늘었던 거예요.',
        s: {r: 2, n: 1}, show: ['W', 'S'], lit: ['W', 'S'], fix: 1, ui: {books: 1},
      },
      {
        k: '자리', h: '분자마다 갈 수 있는<br>자리가 2배가 됐어요', p: '분자 하나에 자리가 2배면 엔트로피는 k ln 2, 약 9.57 × 10⁻²⁴ J/K예요. 1몰의 분자를 모두 더하면 똑같이 5.76 J/K가 나와요.',
        s: {r: 2, n: 1}, show: ['W', 'S'], lit: ['r', 'S'], fix: 1, ui: {seats: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.r < 1.05 ? '퍼지지 않으면<br>엔트로피도 그대로예요' : `${trim(s.r, 1)}배로 퍼지면<br>엔트로피가 ${trim(DS(s), DS(s) < 9.95 ? 2 : 1)} J/K 늘어요`), p: '통의 오른쪽 벽을 끌거나 아래 막대를 옮겨 보세요. 드나든 열은 언제나 0이에요. <b>ΔS = nR ln(V₂/V₁)</b>',
        s: {r: 3, n: 1}, ui: {bench: 1, knob: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '늘어난 엔트로피를<br>11.5 J/K로 맞춰 보세요', p: '1몰이 2배로 퍼지면 5.76 J/K 늘어요. 그 2배가 되게 부피와 양을 정해 보세요. 답은 하나가 아니에요.',
            s: {r: 3, n: .5}, b: {r: 3, n: .5}, show: [], ui: {bench: 1, hide: 1, knob: 1}, after: {hide: 0}, btn: '칸막이 빼기', then: m => { m.mem.run = 0; }, ok: m => abs(DS(m.s) - 11.52) < .05,
            yes: '맞았어요. 5.76의 2배예요', yp: '1몰을 4배로 퍼지게 하면 2배씩 두 번이라 5.76 × 2예요. 2몰을 2배로 퍼지게 해도 분자가 2배라 11.5 J/K예요.',
            no: ({s}) => `${trim(s.n, 1)}몰이 ${trim(s.r, 1)}배로 퍼지면 ${trim(DS(s), 1)} J/K예요. ${DS(s) < 11.52 ? '더 늘려야 해요.' : '더 줄여야 해요.'}`,
          },
          {
            h: '1몰이 8배로 퍼지면<br>엔트로피는 얼마나 늘까요?', p: '2배로 퍼지면 5.76 J/K 늘어요. 8배는 2배로 몇 번 퍼진 것일까요?',
            s: {r: 8, n: 1}, b: {r: 8, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {triple: 1}, after: {triple: 2}, ask: ['17.3 J/K', '23.0 J/K', '46.1 J/K'], ok: 0,
            yes: '맞았어요. 17.3 J/K예요', yp: '2배, 4배, 8배로 세 번 퍼진 것과 같아요. 5.76 × 3 = 17.3 J/K예요. 부피는 곱해지는데 엔트로피는 더해져요.',
            why: ['', '5.76 × 4예요. 1에서 8까지 가려면 2를 몇 번 곱해야 할까요?', '5.76 × 8이에요. 부피가 8배라고 엔트로피까지 8배가 되지는 않아요.'],
          },
          {
            h: '퍼질 때 드나든 열은 0이에요<br>엔트로피 변화도 0일까요?', p: '열 ÷ 온도에 0을 넣으면 0 ÷ 300 = 0이 나와요. 단단한 통 속에서 1몰이 2배로 퍼졌어요.',
            s: {r: 2, n: 1}, b: {r: 2, n: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {open: 3}, after: {open: 0, books: 1}, then: m => { m.t = 0; }, ask: ['0이다', '5.76 J/K 늘어난다', '알 수 없다'], ok: 1,
            yes: '맞았어요. 5.76 늘어나요', yp: '열 ÷ 온도로 셀 수 있는 것은 언제든 되돌릴 수 있게 천천히 갈 때뿐이에요. 확 퍼질 때는 처음과 끝을 천천히 잇는 길로 바꾸어 세어야 해요. 1728 ÷ 300 = 5.76이에요.',
            why: ['그렇다면 저절로 다시 모일 수도 있어야 해요. 확 퍼지는 동안에는 열 ÷ 온도로 셀 수 없어요.', '', '처음과 끝을 천천히 잇는 길로 되돌리며 버린 열을 재면 알 수 있어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.run = 0; }, touch(m) { m.mem.run = 0; },
    tick(m, e) { m.mem.ph = (m.mem.ph || 0) + e * .9; m.mem.run = (m.mem.run || 0) + e; },
    knobs(m) { if (!m.ui.knob) return []; const B = bg2(m), p = 12 * B.k; return [{id: 'r', x: B.x + p + B.one * m.s.r + p * .5, y: B.y + B.H / 2, r: 36}]; },
    pull(m, id, x, y) { const B = bg2(m), p = 12 * B.k, v = clamp(round((x - B.x - p * 1.5) / B.one * 2) / 2, 1, 8); if (v !== m.s.r) m.mem.run = 0; m.set({r: v}, 'r'); },
    draw(g, w, h, m) { const {ui} = m; if (ui.open) open1(g, w, h, m, ui.open); else if (ui.shove) shove(g, w, h, m); else if (ui.squeeze) squeeze(g, w, h, m); else if (ui.sum) sum(g, w, h, m); else if (ui.books) books(g, w, h, m); else if (ui.seats) seats(g, w, h, m); else if (ui.triple) triple(g, w, h, m, ui.triple === 2); else bench2(g, w, h, m); },
  };
  Flow.add('G1-16', {parts: [blend, vacuum]});
})();
