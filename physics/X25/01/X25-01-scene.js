/* X25-01 복사압: ① 햇빛이 검은 돛과 거울 돛을 미는 힘 ② 먼지에서 겨루는 빛과 중력.
   힘과 길은 모두 모형의 식과 적분이고, 빛 덩어리의 빠르기와 돛이 움직인 거리는 화면에 맞게 키웠다. 계산은 X25-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X25_01;
  const {min, max, abs, round, floor, ceil, PI, cos, sin, tan, sqrt, hypot, atan2, exp, log10} = Math, TAU = 2 * PI, RAD = PI / 180;
  const RAY = '#ffd35a', RAYT = '#8f6200', TH = '#2a7f86', KC = '#55636f', PC = C.orange, PT = C.orangeT, AC = C.green, FC = C.red, VC = C.plum, GC = C.blue, EF = C.orange, MAG = C.blue;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const sheet = (g, b, small, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,50,90,.2)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, c); g.restore(); };
  const ring = (g, x, y, r, c, w = 2, dash, a = 0, z = 7) => { g.beginPath(); g.arc(x, y, max(0, r), a, z); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const force = (g, x, y, X, Y, c, w = 6, edge = 'rgba(255,255,255,.92)') => {
    const L = hypot(X - x, Y - y); if (L < 3) return;
    const u = [(X - x) / L, (Y - y) / L], n = [-u[1], u[0]], a = min(w * 2.4, L * .6), q = min(w, L) / 2, b = min(w * 1.45, L * .6), at = (d, e) => [x + u[0] * d + n[0] * e, y + u[1] * d + n[1] * e], P = [at(0, -q), at(L - a, -q), at(L - a, -b), at(L, 0), at(L - a, b), at(L - a, q), at(0, q)];
    pen.line(g, [...P, P[0]], edge, 3); pen.area(g, P, c);
  };
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 8), y0 = A.y0 + (small ? 0 : 6); return {x: x0, y: y0, w: w - (small ? 6 : 24) - x0, h: h - y0 - (small ? 8 : 22)}; };
  const cut = (m, ...q) => { const S = stage(m), gap = m.small ? 6 : 16, W = S.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = S.x; return q.map(k => { const b = {x, y: S.y, w: W * k / sum, h: S.h}; x += b.w + gap; return b; }); };
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e6eaf5', '#f7f8fc');
  const lab = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {c: '#eef2ff', hc: 'rgba(17,23,46,.85)', halo: 4, ...o});

  /* ── 우주: 별은 같은 자리에서 시작해 (ox, oy) 만큼 흐른다 ── */
  const STAR = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({length: 84}, () => [r(), r(), .5 + r() * 1.1, .25 + r() * .55, .35 + r() * .65]); })();
  const space = (g, m, b, f, o = {}) => {
    const {small} = m;
    g.save(); g.shadowColor = 'rgba(40,50,90,.28)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, '#151c36'); g.restore();
    g.save(); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, small ? 8 : 12); g.clip();
    pen.fade(g, b.x, b.y, b.w, b.h, '#131a33', '#1e2848');
    const n = small ? 46 : STAR.length;
    for (let i = 0; i < n; i++) {
      const [x, y, r, a, z] = STAR[i], X = b.x + ((((x * b.w + (o.ox || 0) * z) % b.w) + b.w) % b.w), Y = b.y + ((((y * b.h + (o.oy || 0) * z) % b.h) + b.h) % b.h), l = min(26, hypot(o.vx || 0, o.vy || 0) * z);
      g.globalAlpha = a; if (l > 1.5) { const q = hypot(o.vx || 0, o.vy || 0); pen.line(g, [[X, Y], [X - (o.vx || 0) / q * l, Y - (o.vy || 0) / q * l]], '#cfd9f5', r); } else { g.fillStyle = '#dfe6fb'; g.fillRect(X, Y, r * 1.5, r * 1.5); }
    }
    g.globalAlpha = 1;
    if (o.sun !== 0) { const R = b.h * .95, y = b.y + b.h / 2, q = g.createRadialGradient(b.x - R * .25, y, 1, b.x - R * .25, y, R); q.addColorStop(0, 'rgba(255,236,196,.62)'); q.addColorStop(.35, 'rgba(255,214,150,.26)'); q.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = q; g.fillRect(b.x, b.y, R, b.h); }
    f(); g.restore();
  };
  /* 빛 덩어리 하나. 가운데 (x, y), 가는 쪽 a */
  const pack = (g, x, y, a, L, A, c, w, al = 1) => {
    if (al <= .02) return; const ca = cos(a), sa = sin(a), P = [];
    for (let i = 0; i <= 26; i++) { const u = -1 + i / 13, X = u * L / 2, Y = A * exp(-u * u * 3.2) * sin(u * PI * 3.4); P.push([x + X * ca - Y * sa, y + X * sa + Y * ca]); }
    g.save(); g.globalAlpha *= al; pen.line(g, P, c, w); const q = L / 2 + w * 2.6, z = w * 1.9, tip = (d, e) => [x + d * ca - e * sa, y + d * sa + e * ca]; pen.area(g, [tip(q, 0), tip(q - z * 1.7, -z), tip(q - z * 1.7, z)], c); g.restore();
  };

  /* ── 돛: 가운데 (cx, cy), 한 변 S, 기운 각 th(라디안). 깊이는 왼쪽 아래로 그려서 기울여도 빛을 받는 면이 보인다 ── */
  const DX = -.3, DY = .17;
  const sail = (g, cx, cy, S, th, k, o = {}) => {
    const h = S / 2, n = [cos(th), sin(th)], u = [-n[1], n[0]], at = (a, b, d = 0) => [cx + u[0] * a + n[0] * d + b * DX, cy - (u[1] * a + n[1] * d) + b * DY], w = o.box || clamp(S * .09, 4, 13), d0 = w * .5, d1 = d0 + w * 3.2;
    if (o.craft !== 0) {
      pen.area(g, [at(w, -w, d0), at(w, -w, d1), at(-w, -w, d1), at(-w, -w, d0)], '#c9a24a'); pen.area(g, [at(-w, -w, d0), at(-w, -w, d1), at(-w, w, d1), at(-w, w, d0)], '#a07f35');
      pen.line(g, [at(w * .1, -w, d0 + w), at(w * .1, -w, d1 - w * .3)], '#7d6226', max(1, w * .3)); pen.line(g, [at(0, 0, d1), at(0, 0, d1 + w * 1.3)], '#cfd8e6', max(1, w * .2));
    }
    const K = [at(h, h), at(h, -h), at(-h, -h), at(-h, h)], q = g.createLinearGradient(...at(h, 0), ...at(-h, 0));
    if (k) { q.addColorStop(0, '#fbfdff'); q.addColorStop(.45, '#b4c6de'); q.addColorStop(.62, '#edf4fc'); q.addColorStop(1, '#9fb3cf'); } else { q.addColorStop(0, '#434a59'); q.addColorStop(1, '#262b36'); }
    pen.area(g, K, q); if (o.dark) for (const [a, b] of o.dark) pen.area(g, [at(h - a * S, h - b * S), at(h - a * S, h - (b + .2) * S), at(h - (a + .2) * S, h - (b + .2) * S), at(h - (a + .2) * S, h - b * S)], '#333946');
    for (const [a, b] of [[0, 2], [1, 3]]) pen.line(g, [K[a], K[b]], k ? 'rgba(80,100,130,.55)' : 'rgba(170,182,204,.5)', max(1, S * .011)); pen.line(g, [...K, K[0]], k ? '#ffffff' : '#8e99ad', max(1, S * .012));
    return {at, n, u, h};
  };
  /* 줄지어 오는 빛 덩어리. 거울이면 되튀고 검으면 사라진다. mir(i) 는 i 번째 줄이 되튀는가 */
  const rays = (g, o) => {
    const {cx, cy, S, th, x0, x1, n, V = 120, gap = 92, t, L = 34, A = 7, w = 2, mir, y0, y1} = o, c = cos(th), h = S / 2, a2 = atan2(sin(2 * th), -cos(2 * th)), back = o.back || (cx - x0) * .9;
    for (let i = 0; i < n; i++) {
      const y = mix(y0, y1, (i + .5) / n), up = cy - y, hit = o.S && abs(up) < h * c - 1, xh = cx - up * tan(th) - L * .5, L1 = xh - x0, R = hit && mir(i), end = hit ? (R ? L1 + back : L1) : x1 - x0;
      for (let q = (t * V + i * gap * .382) % gap; q < end; q += gap) {
        if (!hit || q <= L1) pack(g, x0 + q, y, 0, L, A, RAY, w, min(1, q / 26) * (hit && !R ? clamp((L1 - q) / 16, 0, 1) : hit ? 1 : .55) * (hit ? 1 : clamp((end - q) / 30, 0, 1)));
        else { const d = q - L1, sh = o.shift ?? 8; pack(g, xh + cos(a2) * d, y + sin(a2) * d + sh * ease(d / 30), a2, L, A, '#fff3c4', w, clamp((back - d) / 60, 0, 1) * .8 * (o.fadeBack ?? 1)); }
      }
    }
  };
  const uF = s => M.force(s.A, s.th, s.k) * 1e6, uP = s => M.unit(s.th, s.k) * 1e6, uV = s => M.gain(M.force(s.A, s.th, s.k)), NM = ['검은 돛', '거울 돛'], g3 = x => (x >= 100 ? num(x) : trim(x, x >= 10 ? 1 : 2));

  /* ══ 1. 태양 돛 ══ */
  /* 검은 돛과 거울 돛의 경주 */
  const race = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, on = ui.race === 2, T = 7, x = still ? 4 : t % T, q = on ? min(x, 3.9) : x, u = on ? clamp((q - .7) / 3.2, 0, 1) : 0, al = on && !still ? min(1, x / .35 + (t < T ? 1 : 0), (T - x) / .35) : 1, S = B.h * (small ? .33 : .3), X0 = B.x + B.w * .33, D = B.w * .215 * u * u, px = small ? 13 : 16;
    space(g, m, B, () => {
      pen.line(g, [[B.x + 12, B.y + B.h / 2], [B.x + B.w - 12, B.y + B.h / 2]], 'rgba(200,212,245,.2)', 1);
      [0, 1].forEach(k => {
        const cy = B.y + B.h * (k ? .755 : .255), cx = X0 + D * (k ? 2 : 1); rays(g, {cx, cy, S, th: 0, x0: B.x - 10, x1: B.x + B.w, n: 3, t: q + k * .4, V: small ? 70 : 130, gap: small ? 62 : 108, L: small ? 22 : 36, A: small ? 4 : 7, w: small ? 1.4 : 2.2, mir: () => k, y0: cy - S * .42, y1: cy + S * .42, shift: S * .13});
        if (on) { pen.line(g, [[X0, cy - S * .62], [X0, cy + S * .62]], 'rgba(220,228,250,.55)', 1.5, [4, 4]); }
        g.save(); g.globalAlpha = al; sail(g, cx, cy, S, 0, k); g.restore();
        lab(g, NM[k], B.x + (small ? 8 : 18), B.y + B.h * (k ? .5 : 0) + (small ? 12 : 22), px, {al: 'left', w: 600});
        if (!on) lab(g, '?', cx + S * (small ? .75 : .7), cy, small ? 26 : 44, {w: 600, c: RAY});
        else if (u >= 1) { const y = cy + S * .62; pen.span(g, X0, y, cx, y, RAY, small ? 2 : 3, small ? 4 : 6); { const w2 = px * 2, h2 = px * .72; g.beginPath(); g.roundRect((X0 + cx) / 2 - w2, y - h2, w2 * 2, h2 * 2, h2); g.fillStyle = '#171f3f'; g.fill(); } lab(g, k ? '거리 2' : '거리 1', (X0 + cx) / 2, y, px, {w: 600, c: RAY}); }
      });
      if (on && !small) lab(g, '움직인 거리는 아주 크게 키웠어요', B.x + B.w - 18, B.y + 22, 14, {al: 'right', c: '#b9c5e6'});
    });
  };
  /* 돛 겉면의 전하 하나 */
  const inner = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 15, P = 2.9, ph = still ? .5 : t * TAU / P, top = B.h * (small ? .62 : .64), y0 = B.y + top * .54, Am = top * (small ? .3 : .29), xs = B.x + B.w * (small ? .6 : .6), Wd = small ? 42 : 84, K = TAU / (B.w * .36), x0 = B.x + (small ? 10 : 24);
    sheet(g, B, small); g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip();
    const E = x => cos(ph - K * (x - xs)), st = small ? 15 : 25, cu = []; pen.line(g, [[x0, y0], [xs, y0]], '#cdd5df', 1.5);
    for (let x = x0; x <= xs; x += 4) cu.push([x, y0 - Am * E(x)]); cu.push([xs, y0 - Am * E(xs)]); pen.line(g, cu, 'rgba(217,100,12,.45)', small ? 1.6 : 2.4);
    for (let x = xs - st * .7; x > x0; x -= st) { const e = E(x); if (abs(e) > .12) pen.arrow(g, x, y0, x, y0 - Am * e, EF, small ? 1.8 : 3); }
    for (let x = xs - st * 1.2; x > x0; x -= st) { const e = E(x), r = (small ? 4.6 : 8) * abs(e); if (r < 1.3) continue; pen.dot(g, x, y0, r + .8, '#fff'); ring(g, x, y0, r, MAG, small ? 1.2 : 1.8); if (e > 0) pen.dot(g, x, y0, r * .34, MAG); else { const q = r * .55; pen.line(g, [[x - q, y0 - q], [x + q, y0 + q]], MAG, small ? 1.1 : 1.7); pen.line(g, [[x + q, y0 - q], [x - q, y0 + q]], MAG, small ? 1.1 : 1.7); } }
    const s = g.createLinearGradient(xs, 0, xs + Wd, 0); s.addColorStop(0, '#5a6373'); s.addColorStop(1, '#39404d'); pen.box(g, xs, B.y + (small ? 24 : 42), Wd, top - (small ? 28 : 50), small ? 4 : 7, s);
    const q = M.sway(ph), cx = xs + Wd / 2, cy = y0 - Am * .55 * q.y, r = small ? 9 : 17, FL = small ? 62 : 150;
    if (abs(q.v) > .08) force(g, cx, cy - Math.sign(q.v) * r * .8, cx, cy - Math.sign(q.v) * r * .8 - q.v * Am * .6, TH, small ? 4 : 7); force(g, cx, cy, cx + r + FL * q.F, cy, FC, small ? 5 : 9);
    pen.ball(g, cx, cy, r, '#d2473a'); pen.text(g, '+', cx, cy, r * 1.5, {c: '#fff', halo: 0, w: 600});
    pen.text(g, small ? '전기장' : '전기장 E', x0, B.y + (small ? 12 : 22), px, {al: 'left', c: PT, w: 600, halo: 0}); pen.text(g, small ? '자기장 ⊙⊗' : '자기장 B (⊙ 나오는 쪽, ⊗ 들어가는 쪽)', x0 + (small ? 50 : 92), B.y + (small ? 12 : 22), px, {al: 'left', c: MAG, w: 600, halo: 0}); pen.text(g, '돛의 겉면', xs + Wd / 2, B.y + (small ? 12 : 22), px, {halo: 0, w: 600, c: KC});
    const rx = xs + Wd + (small ? 8 : 20); pen.text(g, small ? '속도 v' : '전하의 속도 v', rx, B.y + (small ? 32 : 66), px, {al: 'left', halo: 0, w: 600, c: TH}); pen.text(g, small ? '자기력 qvB' : '자기력 qvB는 늘 앞쪽', rx, B.y + top - (small ? 9 : 24), px, {al: 'left', halo: 0, w: 600, c: FC});
    /* 지나온 힘의 기록 */
    const b0 = B.y + B.h - (small ? 9 : 18), b1 = B.y + top + (small ? 25 : 46), l = x0, rr = B.x + B.w - (small ? 64 : 130), W = 2.6 * TAU, Y = f => b0 - (b0 - b1) * f, L = []; pen.line(g, [[B.x + 10, B.y + top + 3], [B.x + B.w - 10, B.y + top + 3]], '#e4e9f0', 1.4);
    for (let i = 0; i <= 150; i++) L.push([mix(l, rr, i / 150), Y(M.sway(ph - W * (1 - i / 150)).F)]); pen.area(g, [[l, b0], ...L, [rr, b0]], 'rgba(194,58,43,.16)'); pen.line(g, [[l, b0], [rr, b0]], '#aab4c0', 1.5); pen.line(g, L, FC, small ? 2.2 : 3.4); pen.line(g, [[l, Y(.5)], [rr, Y(.5)]], VC, small ? 1.6 : 2.4, [6, 5]); pen.dot(g, rr, Y(q.F), small ? 4 : 6.5, FC);
    pen.text(g, small ? '앞으로 미는 힘' : '앞으로 미는 힘 (0 아래로 내려가지 않아요)', l, B.y + top + (small ? 14 : 24), px, {al: 'left', halo: 0, w: 600, c: FC}); pen.text(g, small ? '평균' : '평균은 절반', rr + (small ? 9 : 16), Y(.5), px, {al: 'left', halo: 0, w: 600, c: VC}); g.restore();
  };
  /* 빛 덩어리 하나가 부딪치기 전과 뒤 */
  const twice = (g, w, h, m) => {
    const {small, t} = m, T = 7.2, x = still ? 5 : t % T, hit = 2, px = small ? 13 : 16;
    cut(m, 1, 1).forEach((Q, k) => {
      const sh = small ? 74 : 138, b = {x: Q.x, y: Q.y, w: Q.w, h: Q.h - sh - (small ? 5 : 12)}, S = min(b.h * .62, b.w * .42), cy = b.y + b.h * .56, d = max(0, x - hit), xs = b.x + b.w * .42 + d * (small ? 2 : 4) * (k + 1), V = (b.w * .42 - 10) / hit, U = small ? 36 : min(84, Q.w * .2), al = still ? 1 : min(1, x / .3, (T - x) / .3), lw = small ? 4.4 : 8;
      space(g, m, b, () => {
        lab(g, k ? '거울 돛: 되튕겨요' : '검은 돛: 삼켜요', b.x + (small ? 7 : 16), b.y + (small ? 12 : 22), px, {al: 'left', w: 600}); g.save(); g.globalAlpha = al; sail(g, xs, cy, S, 0, k, {box: small ? 6 : 12});
        const L = small ? 30 : 58, A = small ? 7 : 13, wd = small ? 2 : 3.4; if (x < hit) { const X = b.x + b.w * .42 - V * (hit - x) - L / 2; pack(g, X, cy, 0, L, A, RAY, wd); force(g, X - U / 2, cy - A * 2.3, X + U / 2, cy - A * 2.3, '#e0a21c', lw, 'rgba(20,26,50,.6)'); } else {
          if (k) { const X = b.x + b.w * .42 - V * d - L / 2; pack(g, X, cy, PI, L, A, '#fff3c4', wd); force(g, X + U / 2, cy - A * 2.3, X - U / 2, cy - A * 2.3, '#e0a21c', lw, 'rgba(20,26,50,.6)'); }
          else if (d < .5) { const q = g.createRadialGradient(xs, cy, 1, xs, cy, S * .4); q.addColorStop(0, `rgba(255,210,90,${.7 * (1 - d / .5)})`); q.addColorStop(1, 'rgba(255,210,90,0)'); pen.dot(g, xs, cy, S * .4, q); }
          const q = ease(d / .5); force(g, xs + (small ? 10 : 20), cy + S * .36, xs + (small ? 10 : 20) + U * (k + 1) * q, cy + S * .36, FC, lw);
        }
        g.restore();
      }, {sun: 0});
      /* 화살표 더하기: 앞뒤의 끝이 같은 자리 */
      const c = {x: Q.x, y: b.y + b.h + (small ? 5 : 12), w: Q.w, h: sh}, z = c.x + c.w * (k ? .5 : .44), y1 = c.y + sh * .24, y2 = c.y + sh * .56, y3 = c.y + sh * .82; sheet(g, c, small); pen.line(g, [[z + U, y1], [z + U, y3 + lw]], '#aeb9c6', 1.3, [4, 4]); pen.line(g, [[z, y1 - lw], [z, y3 + lw]], '#d6dde5', 1.3);
      pen.text(g, '전', c.x + (small ? 8 : 18), y1, px, {al: 'left', halo: 0, w: 600, c: C.soft}); pen.text(g, '뒤', c.x + (small ? 8 : 18), (y2 + y3) / 2, px, {al: 'left', halo: 0, w: 600, c: C.soft}); force(g, z, y1, z + U, y1, '#e0a21c', lw); pen.text(g, '빛 1', z + U + (small ? 6 : 12), y1, px, {al: 'left', halo: 0, w: 600, c: RAYT});
      const a = x < hit ? 0 : ease((x - hit) / .7); if (a > 0) { g.save(); g.globalAlpha = still ? 1 : min(1, (T - x) / .3); if (k) { force(g, z, y2, z - U * a, y2, '#e0a21c', lw); force(g, z - U, y3, z - U + 2 * U * a, y3, FC, lw); pen.text(g, '빛 −1', z + (small ? 5 : 12), y2, px, {al: 'left', halo: 4, w: 600, c: RAYT}); pen.text(g, '돛 2', z + U + (small ? 6 : 12), y3, px, {al: 'left', halo: 0, w: 600, c: FC}); } else { pen.text(g, '빛 0', z + (small ? 5 : 12), y2, px, {al: 'left', halo: 4, w: 600, c: RAYT}); force(g, z, y3, z + U * a, y3, FC, lw); pen.text(g, '돛 1', z + U + (small ? 6 : 12), y3, px, {al: 'left', halo: 0, w: 600, c: FC}); } g.restore(); }
    });
  };
  /* 저울에 올린 1 m² 돛 */
  const scale = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 16, T = 10, x = still ? 8 : t % T, k2 = key(x, [[0, 0], [4.1, 0], [4.7, 1], [9.6, 1], [T, 0]]), on = clamp((x - .7) / .4, 0, 1) * clamp((T - .2 - x) / .4, 0, 1), tip = key(x, [[0, 0], [1, 0], [1.7, 1], [2.7, 1], [3.4, 0], [4.5, 0], [5.2, 1], [6.1, 1], [6.8, 0], [T, 0]]) * .1;
    pen.box(g, B.x, B.y, B.w, B.h, small ? 8 : 12, '#fbfcfe'); g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, small ? 8 : 12); g.clip(); pen.fade(g, B.x, B.y, B.w, B.h, '#dfe7f4', '#f6f8fc'); const ty = B.y + B.h - (small ? 20 : 42); pen.fade(g, B.x, ty, B.w, B.h, '#cdb796', '#b89f79'); pen.line(g, [[B.x, ty], [B.x + B.w, ty]], '#a98f67', 2);
    const cx = B.x + B.w * .55, L = B.w * (small ? .28 : .27), y0 = B.y + B.h * (small ? .5 : .47), dn = B.h * (small ? .2 : .2), pt = [-1, 1].map(s => [cx + s * L * cos(tip), y0 - s * L * sin(tip) * 1]), S = small ? 62 : 138;
    /* 기둥과 저울대 */
    pen.area(g, [[cx - 5, y0], [cx + 5, y0], [cx + (small ? 9 : 16), ty], [cx - (small ? 9 : 16), ty]], '#8a7a5c'); pen.box(g, cx - (small ? 32 : 62), ty - (small ? 6 : 11), small ? 64 : 124, small ? 7 : 12, 4, '#6f6048'); pen.line(g, pt, '#7d6c4c', small ? 5 : 9); pen.line(g, pt, '#c9b27c', small ? 2 : 4); pen.dot(g, cx, y0, small ? 5 : 9, '#6f6048'); pen.line(g, [[cx, y0], [cx - sin(tip) * dn * 1.4, y0 + cos(tip) * dn * 1.4]], C.red, small ? 1.6 : 2.6);
    pt.forEach(([X, Y]) => { for (const q of [-1, 1]) pen.line(g, [[X, Y], [X + q * S * .34, Y + dn]], '#8c99a8', small ? 1 : 1.5); g.beginPath(); g.ellipse(X, Y + dn, S * .44, S * .07, 0, 0, 7); g.fillStyle = '#9fabb9'; g.fill(); g.beginPath(); g.ellipse(X, Y + dn - 2, S * .44, S * .06, 0, 0, 7); g.fillStyle = '#dde4ec'; g.fill(); });
    /* 1 m² 판: 검은 면이 뒤집혀 거울이 된다 */
    const [X, Y] = pt[0], py = Y + dn - (small ? 6 : 11), f = abs(cos(k2 * PI)), a = S * .5, b = S * .13 * f, mir = k2 > .5, P = [[X - a, py + b], [X + a * .72, py + b], [X + a, py - b], [X - a * .72, py - b]];
    pen.area(g, P.map(([u, v]) => [u, v + 3]), '#8fa0b6'); const q = g.createLinearGradient(X - a, 0, X + a, 0); if (mir) { q.addColorStop(0, '#c2d2e6'); q.addColorStop(.5, '#ffffff'); q.addColorStop(1, '#a9bdd6'); } else { q.addColorStop(0, '#2b303b'); q.addColorStop(1, '#474e5d'); } pen.area(g, P, q); pen.line(g, [...P, P[0]], mir ? '#8fa6c2' : '#1f232b', 1.2);
    /* 위에서 쏟아지는 빛 */
    const V = small ? 80 : 150, gap = small ? 44 : 78, pl = small ? 18 : 30, yt = B.y - 6; if (on > 0) { const z = g.createLinearGradient(0, B.y, 0, py); z.addColorStop(0, `rgba(255,205,80,${.34 * on})`); z.addColorStop(1, `rgba(255,205,80,${.16 * on})`); pen.area(g, [[X - a * .86, B.y], [X + a * .86, B.y], [X + a * .86, py], [X - a * .86, py]], z); for (let i = 0; i < 4; i++) { const xx = X + a * (-.6 + i * .4); for (let d = ((still ? .4 : t) * V + i * gap * .37) % gap; d < (py - yt) * (mir ? 1.9 : 1); d += gap) { const H = py - yt - pl * .6; if (d <= H) pack(g, xx, yt + d, PI / 2, pl, small ? 3.4 : 6, '#d08a06', small ? 1.4 : 2, on); else if (mir) pack(g, xx + (small ? 6 : 12), py - pl * .6 - (d - H), -PI / 2, pl, small ? 3.4 : 6, '#c99a3c', small ? 1.4 : 2, on * .75); } } force(g, X, py + (small ? 5 : 10), X, py + (small ? 5 : 10) + (small ? 15 : 34) * (mir ? 2 : 1) * on, FC, small ? 4.4 : 8); }
    /* 오른쪽 추 */
    const [X2, Y2] = pt[1], ws = small ? 11 : 20, yp = Y2 + dn - 3; [[2.7, -.62], [6.1, .62]].forEach(([t0, o]) => { const v = x > 9.6 ? 1 - (x - 9.6) / .4 : clamp((x - t0 + .35) / .1, 0, 1), fall = 1 - clamp((x - t0 + .35) / .35, 0, 1) ** 2; if (v <= 0) return; g.save(); g.globalAlpha = v; const Y = yp - fall * (small ? 40 : 90); pen.box(g, X2 + o * ws * 1.15 - ws / 2, Y - ws, ws, ws, 3, '#c99b3a'); pen.box(g, X2 + o * ws * 1.15 - ws * .2, Y - ws * 1.3, ws * .4, ws * .34, 2, '#a97f29'); g.restore(); });
    const say = mir ? '거울 9.1 μN' : '검은 판 4.5 μN', wt = x < 2.7 ? 0 : x < 6.1 ? 1 : 2; if (on > .5) pen.chip(g, say, B.x + (small ? 142 : 16), B.y + (small ? 45 : B.h * .3), px, {al: 'left', c: FC, W: w}); if (wt && x < 9.6) pen.chip(g, wt > 1 ? '추 0.93 mg' : '추 0.46 mg', X2, yp + (small ? 15 : 30), px, {c: '#7a5a14', W: w}); pen.chip(g, '햇빛 1361 W/m²', B.x + (small ? 142 : 16), B.y + (small ? 15 : 24), px, {al: 'left', c: RAYT, W: w}); g.restore();
  };
  /* 기울인 거울 돛과 곡선 */
  /* 그림이 도는 차례. 아래 정거장의 값도 이것을 따른다 */
  const dTilt = t => (still ? 40 : key(t, [[0, 0], [.8, 0], [3.4, 50], [5.6, 50], [7.6, 0]]));
  const tilted = (g, w, h, m) => {
    const {small, t, ui} = m, Q = ui.hide ? [stage(m)] : cut(m, 1.35, 1), B = Q[0], px = small ? 13 : 16, d = ui.hide ? key(t, [[0, 0], [1, 0], [3, 60], [7, 60], [8, 0]]) * (still ? 0 : 1) + (still ? 60 : 0) : dTilt(t), th = d * RAD, S = min(B.h * .6, B.w * .5), cx = B.x + B.w * .5, cy = B.y + B.h * (small ? .54 : .52), U = S * (small ? .62 : .58);
    space(g, m, B, () => {
      const hh = S / 2 * cos(th); const e = hh * tan(th); pen.area(g, [[B.x, cy - hh], [cx - e, cy - hh], [cx + e, cy + hh], [B.x, cy + hh]], 'rgba(255,211,90,.13)'); for (const s of [-1, 1]) pen.line(g, [[B.x, cy + s * hh], [cx + s * e, cy + s * hh]], 'rgba(255,211,90,.5)', 1.3, [5, 4]);
      rays(g, {cx, cy, S, th, x0: B.x - 8, x1: B.x + B.w + 20, n: small ? 7 : 9, y0: cy - S * .62, y1: cy + S * .62, t, V: small ? 70 : 120, gap: small ? 74 : 120, L: small ? 20 : 32, A: small ? 3.4 : 6, w: small ? 1.3 : 2, mir: () => 1, shift: (small ? 5 : 9) * max(0, cos(2 * th)), fadeBack: .8, back: B.w * .45});
      const Z = sail(g, cx, cy, S, th, 1, {box: small ? 5 : 11}), L = 2 * U * cos(th) ** 2, off = small ? 20 : 42, a = [cx + Z.n[0] * off, cy - Z.n[1] * off];
      if (!ui.hide || ui.hide === 2) { force(g, a[0], a[1], a[0] + Z.n[0] * L * .62, a[1] - Z.n[1] * L * .62, FC, small ? 5 : 9); if (d > 3) { ring(g, cx, cy, S * .8, 'rgba(160,225,230,.9)', small ? 1.4 : 2.2, 0, -th, 0); pen.line(g, [[cx, cy], [cx + S * .9, cy]], 'rgba(200,215,245,.5)', 1.2, [4, 4]); } }
      lab(g, `기운 각 ${num(d)}°`, B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600, c: '#9fe3e8'}); if (ui.hide === 1) lab(g, '?', cx + S * .75, cy - S * .2, small ? 28 : 48, {w: 600, c: RAY}); if (ui.hide === 2 && d > 58) lab(g, '4분의 1', a[0] + Z.n[0] * L * .62 + (small ? 6 : 12), a[1] - Z.n[1] * L * .62 - (small ? 8 : 14), px, {al: 'left', w: 600});
    });
    if (ui.hide) return; const R = Q[1], l = R.x + (small ? 12 : 30), r = R.x + R.w - (small ? 10 : 24), y0 = R.y + R.h - (small ? 34 : 60), y1 = R.y + (small ? 40 : 74), X = a => l + (r - l) * a / 90, Y = v => y0 - (y0 - y1) * v / 2, f = (a, k) => M.unit(a, k) / M.unit(0, 0), cu = k => Array.from({length: 61}, (_, i) => [X(i * 1.5), Y(f(i * 1.5, k))]);
    sheet(g, R, small); pen.text(g, '1 m²을 미는 힘', R.x + (small ? 7 : 16), R.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: PT}); pen.line(g, [[l, y1 - 6], [l, y0], [r, y0]], '#aab4c0', 1.6); for (const a of [0, 45, 90]) pen.text(g, `${a}°`, clamp(X(a), l + 3, r - 6), y0 + (small ? 10 : 16), small ? 13 : 14, {halo: 0, c: C.soft}); pen.text(g, '기운 각', r, y0 + (small ? 24 : 38), px, {al: 'right', halo: 0, w: 600, c: TH});
    pen.line(g, cu(0), '#8b95a3', small ? 1.8 : 2.8); pen.line(g, cu(1), PC, small ? 2.4 : 4); pen.line(g, [[X(d), y0], [X(d), Y(f(d, 1))]], 'rgba(42,127,134,.6)', 1.4, [4, 4]); pen.text(g, small ? '거울 cos²' : '거울 cos²θ', X(0) + (small ? 6 : 10), Y(2) - (small ? 9 : 14), px, {al: 'left', halo: 4, w: 600, c: PT}); pen.text(g, small ? '검정 cos' : '검은 돛 cosθ', X(0) + (small ? 6 : 10), Y(1) + (small ? 25 : 42), px, {al: 'left', halo: 4, w: 600, c: '#5e6a78'}); pen.dot(g, X(d), Y(f(d, 0)), small ? 3.4 : 5.4, '#5e6a78'); pen.dot(g, X(d), Y(f(d, 1)), small ? 4.6 : 7.4, PC);
  };
  /* 30일의 항해: 속력은 날마다 5 m/s 씩 */
  const trip = (g, w, h, m) => {
    const B = stage(m), {small, t, s} = m, px = small ? 13 : 16, T = 8.6, x = still ? 7 : t % T, day = 30 * clamp((x - .5) / 5.4, 0, 1), sh = small ? 88 : 168, b = {x: B.x, y: B.y, w: B.w, h: B.h - sh - (small ? 5 : 12)}, v = uV(s), al = still ? 1 : min(1, x / .3, (T - x) / .3), full = (b.w * 1.5), S = b.h * (small ? .56 : .58), cx = b.x + b.w * .5, cy = b.y + b.h * .54, q = day / 30;
    space(g, m, b, () => { g.save(); rays(g, {cx, cy, S, th: 0, x0: b.x - 8, x1: b.x + b.w, n: 3, y0: cy - S * .4, y1: cy + S * .4, t: still ? .5 : t, V: small ? 80 : 150, gap: small ? 70 : 120, L: small ? 22 : 36, A: small ? 4 : 7, w: small ? 1.4 : 2.2, mir: () => 1, shift: S * .12}); sail(g, cx, cy, S, 0, 1, {box: small ? 5 : 11}); const a = cx + (small ? 24 : 50); force(g, a, cy, a + (small ? 34 : 74), cy, FC, small ? 5 : 9); g.restore(); lab(g, small ? '5 kg, 32 m²' : '5 kg 우주선, 32 m² 거울 돛', b.x + (small ? 7 : 16), b.y + (small ? 12 : 22), px, {al: 'left', w: 600}); lab(g, `${num(uF(s))} μN`, a + (small ? 20 : 40), cy + (small ? 15 : 28), px, {w: 600, c: '#ffb3a6'}); }, {ox: -full * q * q, vx: 26 * q * al});
    const c = {x: B.x, y: b.y + b.h + (small ? 5 : 12), w: B.w, h: sh}, l = c.x + (small ? 34 : 62), r = c.x + c.w - (small ? 74 : 150), y0 = c.y + sh - (small ? 20 : 32), y1 = c.y + (small ? 22 : 44), X = d => l + (r - l) * d / 30, Y = u => y0 - (y0 - y1) * u / (30 * v); sheet(g, c, small);
    for (let d = 1; d <= 30; d++) if (d <= day + .001) { g.fillStyle = 'rgba(160,58,148,.24)'; g.fillRect(X(d - 1) + .8, Y(v * d), X(1) - X(0) - 1.6, y0 - Y(v * d)); }
    for (const u of [0, 50, 100, 150]) { pen.line(g, [[l, Y(u)], [r, Y(u)]], '#edf0f5', 1.2); if (!small || u % 100 === 0 || u === 150) pen.text(g, `${u}`, l - (small ? 5 : 9), Y(u), small ? 13 : 14, {al: 'right', halo: 0, c: C.soft}); } for (const d of [0, 10, 20, 30]) pen.text(g, d ? `${d}일` : '0', X(d), y0 + (small ? 10 : 15), small ? 13 : 14, {halo: 0, c: C.soft});
    pen.line(g, [[l, y0], [r, y0]], '#aab4c0', 1.6); pen.line(g, [[X(0), Y(0)], [X(day), Y(v * day)]], VC, small ? 2.6 : 4.4); pen.dot(g, X(day), Y(v * day), small ? 4.4 : 7, VC); pen.text(g, '속력 (m/s)', c.x + (small ? 7 : 16), c.y + (small ? 11 : 20), px, {al: 'left', halo: 0, w: 600, c: VC}); pen.text(g, `${num(v * day)} m/s`, r + (small ? 10 : 22), mix(y0, y1, .62), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: VC}); pen.text(g, `${num(day)}일째`, r + (small ? 10 : 22), mix(y0, y1, .28), px, {al: 'left', halo: 0, c: C.soft});
  };
  /* 돛 하나를 마음대로 */
  const fgeo = m => { const B = stage(m), {small} = m, Sm = small ? 118 : min(250, B.h * .58); return {B, cx: B.x + B.w * .42, cy: B.y + B.h * (small ? .55 : .53), Sm, S: Sm * sqrt(m.s.A / 200), R: Sm / 2 + (small ? 22 : 36)}; };
  const freeSail = (g, w, h, m) => {
    const {small, s, t, ui, mem} = m, F = fgeo(m), {B, cx, cy, S, R} = F, th = s.th * RAD, px = small ? 13 : 16, k = s.k > .5 ? 1 : 0, v = M.vec(s.th, k), f = uF(s), nn = hypot(...v) || 1, d = [v[0] / nn, -v[1] / nn], z = small ? .062 : .135, L = f * z, off = small ? 9 : 18;
    space(g, m, B, () => {
      rays(g, {cx, cy, S, th, x0: B.x - 8, x1: B.x + B.w + 20, n: small ? 7 : 9, y0: cy - F.Sm * .56, y1: cy + F.Sm * .56, t, V: small ? 70 : 120, gap: small ? 74 : 120, L: small ? 20 : 32, A: small ? 3.4 : 6, w: small ? 1.3 : 2, mir: () => k, shift: (small ? 5 : 9) * max(0, cos(2 * th)), back: B.w * .4});
      const Z = sail(g, cx, cy, S, th, k); if (ui.c) { pen.line(g, [Z.at(Z.h, 0), [cx + Z.u[0] * (R - 10), cy - Z.u[1] * (R - 10)]], 'rgba(160,225,230,.7)', 1.4, [4, 4]); ring(g, cx, cy, R, 'rgba(160,225,230,.28)', 1.4, [3, 5], -PI / 2 - 82 * RAD, -PI / 2); }
      if (!ui.hide) { const a = [cx + d[0] * off, cy + d[1] * off]; force(g, a[0], a[1], a[0] + d[0] * L, a[1] + d[1] * L, FC, small ? 5 : 9); lab(g, `${g3(f)} μN`, min(B.x + B.w - (small ? 34 : 60), a[0] + d[0] * L + (small ? 30 : 52)), max(B.y + (small ? 30 : 50), a[1] + d[1] * L), px, {w: 600, c: '#ffb3a6'}); }
      if (ui.hide) lab(g, `돛 ${num(s.A)} m²`, B.x + B.w - (small ? 8 : 18), B.y + (small ? 12 : 22), px, {al: 'right', w: 600, c: '#bfe8cb'}); else lab(g, small ? `하루 ${g3(uV(s))} m/s` : `하루에 ${g3(uV(s))} m/s씩 빨라져요`, B.x + B.w - (small ? 8 : 18), B.y + B.h - (small ? 12 : 22), px, {al: 'right', w: 600, c: '#f0c2ea'});
      lab(g, NM[k], B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600}); if (ui.c) { const n = sun.knobs(m)[0]; pen.knob(g, n.x, n.y, TH, -th, m.hot === 'th' || m.hold === 'th', small ? 10 : 13); }
    }, {ox: mem.ox || 0, oy: mem.oy || 0, vx: 0});
  };
  /* 80% 만 되튕기는 돛 */
  const mixed = (g, w, h, m) => {
    const {small, t, ui} = m, on = ui.mixed === 2, Q = cut(m, 1.35, 1), B = Q[0], R = Q[1], px = small ? 13 : 16, S = min(B.h * .62, B.w * .46), cx = B.x + B.w * .62, cy = B.y + B.h * .54, T = 7, x = still ? 5 : t % T;
    space(g, m, B, () => { rays(g, {cx, cy, S, th: 0, x0: B.x - 8, x1: B.x + B.w, n: 5, y0: cy - S * .5, y1: cy + S * .5, t, V: small ? 70 : 120, gap: small ? 70 : 112, L: small ? 20 : 32, A: small ? 3.4 : 6, w: small ? 1.4 : 2.2, mir: i => i !== 2, shift: S * .08}); sail(g, cx, cy, S, 0, 1, {dark: [[0, .4], [.2, .8], [.4, .2], [.6, .6], [.8, 0]]}); lab(g, small ? '반사 80%, 흡수 20%' : '빛의 80%는 되튕기고 20%는 삼켜요', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600}); });
    sheet(g, R, small); const y0 = R.y + R.h - (small ? 26 : 50), y1 = R.y + (small ? 32 : 62), Y = v => y0 - (y0 - y1) * v / 9.08, bw = R.w * .26, x1 = R.x + R.w * .3, x2 = R.x + R.w * .72; pen.text(g, '1 m²을 미는 힘 (μN)', R.x + (small ? 7 : 16), R.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: PT}); pen.line(g, [[R.x + 10, y0], [R.x + R.w - 10, y0]], '#aab4c0', 1.6);
    for (const v of [4.54, 9.08]) pen.line(g, [[R.x + 10, Y(v)], [R.x + R.w - 10, Y(v)]], '#c3ccd6', 1.3, [5, 4]); pen.text(g, '검은 돛', x1, y0 + (small ? 12 : 20), px, {halo: 0, c: C.soft}); pen.text(g, '이 돛', x2, y0 + (small ? 12 : 20), px, {halo: 0, w: 600}); pen.box(g, x1 - bw / 2, Y(4.54), bw, y0 - Y(4.54), 3, '#5e6a78'); pen.text(g, '4.5', x1, Y(4.54) - (small ? 9 : 14), px, {halo: 4, w: 600, c: '#5e6a78'});
    if (!on) { g.strokeStyle = '#b9c3ce'; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.strokeRect(x2 - bw / 2, Y(9.08) - 8, bw, y0 - Y(9.08) + 8); g.setLineDash([]); pen.text(g, '?', x2, (y0 + Y(8.17)) / 2, small ? 26 : 44, {halo: 0, w: 600, c: PT}); return; }
    const a = ease((x - .4) / 1.4), c = ease((x - 2) / 1), v1 = 7.26 * a, v2 = .91 * c; pen.box(g, x2 - bw / 2, Y(v1), bw, y0 - Y(v1), 2, PC); if (v2 > .02) pen.box(g, x2 - bw / 2, Y(v1 + v2), bw, Y(v1) - Y(v1 + v2), 2, '#5e6a78'); if (a > .9) pen.text(g, '7.3', x2, mix(Y(0), Y(7.26), .5), px, {halo: 0, w: 600, c: '#fff'}); if (c > .9) pen.text(g, '8.2', x2, Y(8.17) - (small ? 8 : 15), px, {halo: 4, w: 600, c: FC});
  };
  /* 제 배에 실은 레이저 */
  const laser = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, on = ui.laser === 2, px = small ? 13 : 16, cy = B.y + B.h * .5, x1 = B.x + B.w * .24, x2 = B.x + B.w * .7, S = B.h * .46, z = small ? .5 : 1;
    space(g, m, B, () => {
      const y = cy + S * (small ? .62 : .56); pen.line(g, [[x1, cy], [x1, y], [x2 + 8 * z, y], [x2 + 8 * z, cy]], '#9fabbd', small ? 4 : 8); pen.line(g, [[x1, y], [x2 + 8 * z, y]], '#d5dde9', small ? 1.4 : 3);
      pen.box(g, x1 - 40 * z, cy - 20 * z, 78 * z, 40 * z, 7 * z, '#55627a'); pen.box(g, x1 - 40 * z, cy - 20 * z, 78 * z, 13 * z, 6 * z, '#7f8da8'); pen.box(g, x1 + 36 * z, cy - 9 * z, 14 * z, 18 * z, 3 * z, '#e7c25c');
      const a = x1 + 54 * z, V = small ? 80 : 150, gap = small ? 62 : 110, L = small ? 22 : 36; for (let q = (still ? .5 : t) * V % gap; q < x2 - a - L * .4; q += gap) pack(g, a + q + L * .3, cy, 0, L, small ? 5 : 8, '#ff8d7a', small ? 1.6 : 2.6, min(1, q / 20, (x2 - a - L * .4 - q) / 14));
      sail(g, x2, cy, S, 0, 0, {craft: 0}); lab(g, '레이저', x1 - 2, cy - (small ? 19 : 36), px, {w: 600}); lab(g, '검은 돛', x2, cy - S * .5 - (small ? 13 : 26), px, {w: 600});
      const k = still ? 1 : on ? ease(t / .8) * (.8 + .2 * cos(t * 2.4)) : 0, U = small ? 40 : 100; if (on) { force(g, x1 - 42 * z, cy, x1 - 42 * z - U * k, cy, FC, small ? 5 : 9); force(g, x2 + 16 * z, cy, x2 + 16 * z + U * k, cy, FC, small ? 5 : 9); lab(g, small ? '반동' : '내보낸 반동', x1 - 42 * z - U * .5, cy + (small ? 15 : 28), px, {w: 600, c: '#ffb3a6'}); lab(g, small ? '미는 힘' : '돛이 받은 힘', x2 + 16 * z + U * .6, cy + (small ? 15 : 28), px, {w: 600, c: '#ffb3a6'}); } else lab(g, '?', x2 + (small ? 46 : 96), cy, small ? 28 : 48, {w: 600, c: RAY});
    }, {sun: 0});
  };
  const sun = {
    k: '태양 돛', nick: '태양 돛',
    s: {k: 1, th: 0, A: 32}, b: {k: 1, th: 0, A: 32}, act: 'A', cols: '1fr 1.15fr 1.1fr 1.15fr',
    n: {
      k: {i: 1, at: [0, 0], n: '돛의 겉면', opts: ['검정', '거울'], c: KC},
      th: {i: 1, at: [0, 1], n: '기운 각 θ', u: '°', min: 0, max: 80, step: 5, x0: 0, c: TH},
      p: {at: [1, 0], n: '1 m²을 미는 힘', u: 'μN', d: 2, fmt: g3, c: PC, t: PT, f: uP, lo: () => 0, hi: () => 10, e: s => (s.k > .5 ? `2 × ${tint(RAYT, '1361')} ÷ c × cos²${tint(TH, num(s.th) + '°')}` : `${tint(RAYT, '1361')} ÷ c × cos ${tint(TH, num(s.th) + '°')}`)},
      A: {i: 1, at: [1, 1], n: '돛의 넓이', u: 'm²', min: 4, max: 200, step: 4, x0: 0, c: AC},
      F: {at: [2, .5], n: '미는 힘', u: 'μN', fmt: g3, c: FC, f: uF, lo: () => 0, e: s => `${tint(PT, g3(uP(s)) + ' μN')} × ${tint(AC, num(s.A) + ' m²')}`},
      v: {at: [3, .5], n: '하루 동안 붙는 속력', u: 'm/s', d: 2, fmt: g3, c: VC, f: uV, lo: () => 0, e: s => `${tint(FC, g3(uF(s)) + ' μN')} ÷ 5 kg × 86400초`},
    },
    l: [['k', 'p', '되튕기면 두 배'], ['th', 'p'], ['p', 'F'], ['A', 'F', '넓을수록 많이'], ['F', 'v', '쉬지 않고 밀어요']],
    enter(m) { Object.assign(m.mem, {own: 0, ox: 0, oy: 0}); }, touch(m) { m.mem.own = 1; },
    tick(m, e) { if (m.ui.tilted && !m.ui.hide) { const v = round(dTilt(m.t)); if (v !== m.s.th) { m.s.th = v; m.dirty = true; } } if (!m.ui.free) return; const v = M.vec(m.s.th, m.s.k > .5 ? 1 : 0), q = e * m.s.A * 5e4; m.mem.ox = (m.mem.ox || 0) - v[0] * q; m.mem.oy = (m.mem.oy || 0) + v[1] * q; },
    steps: [
      {
        k: '예상', h: '검은 돛과 거울 돛,<br>어느 쪽이 더 세게 밀릴까요?', p: '우주에 넓이가 같은 돛 두 장을 펴고 햇빛을 똑같이 비춰요. 검은 돛은 빛을 모두 삼키고 거울 돛은 모두 되튕겨요.',
        show: [], fix: 1, ui: {race: 1}, ask: ['검은 돛', '거울 돛', '둘이 똑같다'],
        a: {h: '거울 돛이 꼭 두 배로<br>세게 밀려요', show: [], ui: {race: 2}, p: ['빛을 더 많이 받으니 그럴 것 같지요. 그런데 힘을 정하는 것은 받은 에너지가 아니라 빛의 운동량이 얼마나 바뀌었는지예요.', '맞아요. 같은 시간에 거울 돛이 두 배 멀리 갔어요. 왜 꼭 두 배인지 따라가 볼까요?', '들어온 빛의 양은 같아요. 그런데 나가는 빛이 달라요. 거울 돛은 되튕기면서 한 번 더 밀려요.']},
        go: '빛이 어떻게 밀까요?',
      },
      {
        k: '까닭', h: '전기장이 흔들고<br>자기장이 앞으로 밀어요', p: '돛 겉면의 전하는 전기장을 따라 위아래로 흔들려요. 움직이는 전하는 자기력도 받아요. 전기장이 뒤집히면 자기장도 함께 뒤집혀서, 자기력은 언제나 빛이 가는 쪽이에요. B = E/c라서 <b>힘 = 받은 일률 ÷ c</b>예요.',
        show: [], lit: [], fix: 1, ui: {inner: 1},
      },
      {
        k: '두 배', h: '거울은 빛의 운동량을<br>두 번 받아요', p: '에너지 E인 빛은 운동량 E/c를 날라요. 삼키면 돛이 그만큼 받아요. 되튕기면 빛이 −1이 되어 돌아가니, 합이 그대로이려면 돛은 2를 받아야 해요. 돛의 빠르기는 크게 키웠어요.',
        show: ['p'], lit: ['k', 'p'], act: 'k', fix: 1, ui: {twice: 1},
      },
      {
        k: '압력', h: '1 m² 거울을 미는 힘은<br>1 mg 추의 무게쯤이에요', p: '지구 거리에서는 1초 동안 1 m²에 1361 J의 빛이 들어와요. 광속 3×10⁸ m/s로 나누면 4.5 μN이고, 거울이면 9.1 μN이에요. 1 m²을 미는 이 힘이 <b>복사압</b>이에요.',
        show: ['p'], lit: ['k', 'p'], act: 'k', fix: 1, ui: {scale: 1},
      },
      {
        k: '기울기', h: '기울이면 덜 받고,<br>돛에 수직인 쪽으로 밀려요', p: '빛이 걸리는 폭이 cosθ로 줄고, 거울에 수직인 운동량만 바뀌니 cosθ가 한 번 더 곱해져요. 대신 힘의 방향을 틀 수 있어서 태양에서 멀어지거나 태양 쪽으로 돌아올 수 있어요.',
        show: ['p'], lit: ['th', 'p'], act: 'th', fix: 1, ui: {tilted: 1},
      },
      {
        k: '합치기', h: '하루에 5 m/s,<br>한 달이면 150 m/s예요', p: '2019년에 뜬 라이트세일 2가 32 m²에 5 kg쯤이었어요. 9.1 × 32 = 291 μN이면 아주 작은 힘이에요. 그래도 연료 없이 날마다 밀어서 속력이 쌓여요. 내내 해를 마주 보는 완전한 거울로 셈했어요.',
        fix: 1, ui: {trip: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, act}) => (act === 'th' && s.th > 0 ? (s.k > .5 ? `${num(s.th)}° 기울이면 힘은<br>정면의 ${num(100 * cos(s.th * RAD) ** 2)}%예요` : `검은 돛은 기울여도<br>빛이 가는 쪽으로만 밀려요`) : s.k < .5 ? '검은 돛은 거울 돛의<br>절반만 밀려요' : `${num(s.A)} m² 거울 돛이면<br>하루에 ${g3(uV(s))} m/s예요`), p: '청록 손잡이를 끌어 돛을 기울여 보세요. 우주선은 돛까지 5 kg으로 두었어요. <b>F = (2I/c) A cos²θ</b> (거울)',
        s: {k: 1, th: 0, A: 100}, b: {k: 1, th: 0, A: 32}, act: 'A', ui: {free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '하루에 10 m/s씩 빨라지는<br>거울 돛을 만들어 보세요', p: '우주선은 5 kg이고 돛은 해를 마주 봐요. 지구 거리에서 1 m² 거울은 9.1 μN으로 밀려요. 하루는 86400초예요.',
            s: {k: 1, th: 0, A: 20}, b: {k: 1, th: 0, A: 20}, act: 'A', show: [], fix: ['k', 'th'], ui: {free: 1, hide: 1}, btn: '이 넓이예요', after: {hide: 0}, ok: ({s}) => s.A === 64,
            yes: '맞았어요. 64 m²예요', yp: '가속도가 10 ÷ 86400 = 0.116 mm/s²이니 힘은 5 × 0.116 mN = 579 μN이에요. 579 ÷ 9.08 ≈ 64 m²예요.',
            no: ({s}) => `지금 돛은 하루에 ${g3(uV(s))} m/s예요. ${s.A < 64 ? '더 넓어야' : '더 좁아야'} 해요. 속력은 넓이에 비례해요.`,
          },
          {
            h: '빛의 80%만 되튕기는 돛은<br>1 m²마다 얼마로 밀릴까요?', p: '나머지 20%는 삼켜요. 햇빛을 수직으로 받을 때 모두 삼키면 4.5 μN, 모두 되튕기면 9.1 μN이에요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {mixed: 1}, after: {mixed: 2}, then: m => { m.t = 0; }, ask: ['3.6 μN', '7.3 μN', '8.2 μN'], ok: 2,
            yes: '맞았어요. 8.2 μN이에요', yp: '되튕긴 몫은 두 번, 삼킨 몫은 한 번 밀어요. 4.54 × (2 × 0.8 + 0.2) = 4.54 × 1.8이에요. 일반으로는 (1 + R)I/c예요.',
            why: ['되튕긴 빛을 한 번만 셌어요. 되튕긴 빛은 들어올 때와 나갈 때 모두 밀어요.', '되튕긴 몫은 맞게 셌어요. 삼킨 20%의 빛은 운동량을 어디에 두고 갔을까요?', ''],
          },
          {
            h: '거울 돛을 60° 기울이면<br>미는 힘은 몇 배가 될까요?', p: '처음에는 해를 마주 보고 있었어요. cos 60° = 0.5예요.',
            s: {k: 1, th: 60, A: 32}, b: {k: 1, th: 0, A: 32}, act: 'th', show: [], lit: [], keep: 1, fix: 1, ui: {tilted: 1, hide: 1}, after: {hide: 2}, then: m => { m.t = 0; }, ask: ['절반', '4분의 1', '8분의 1'], ok: 1,
            yes: '맞았어요. 4분의 1이에요', yp: '빛이 걸리는 폭이 절반이고, 그 빛의 운동량 가운데 돛에 수직인 몫도 절반이에요. 0.5 × 0.5 = 0.25예요.',
            why: ['빛이 걸리는 폭만 셌어요. 거울이 바꾸는 것은 돛에 수직인 운동량뿐이에요.', '', 'cosθ가 세 번 곱해질 까닭은 없어요. 걸리는 폭에서 한 번, 그다음에는 어디에서 한 번일까요?'],
          },
          {
            h: '레이저를 배에 싣고 제 돛에<br>비추면 앞으로 나아갈까요?', p: '레이저와 검은 돛은 한 배에 단단히 묶여 있어요. 햇빛은 없고, 돛은 레이저 빛을 모두 삼켜요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {laser: 1}, after: {laser: 2}, then: m => { m.t = 0; }, ask: ['앞으로 나아간다', '뒤로 밀린다', '나아가지 못한다'], ok: 2,
            yes: '맞았어요. 나아가지 못해요', yp: '레이저가 빛을 내보낼 때 받는 반동이 돛이 받는 힘과 꼭 같아요. 배 밖으로 나가는 운동량이 없으니 배의 운동량도 그대로예요.',
            why: ['돛이 밀리는 것은 맞아요. 그 빛을 내보낸 레이저에는 무슨 일이 생길까요?', '레이저가 뒤로 밀리는 것은 맞아요. 그 빛은 배를 떠나지 않고 어디에 닿았나요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const F = fgeo(m), a = m.s.th * RAD; return [{id: 'th', x: F.cx - sin(a) * F.R, y: F.cy - cos(a) * F.R, r: 36}]; },
    pull(m, id, x, y) { const F = fgeo(m); m.mem.own = 1; m.set({th: clamp(round(atan2(F.cx - x, max(1, F.cy - y)) / RAD / 5) * 5, 0, 80)}, 'th'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.race) race(g, w, h, m); else if (ui.inner) inner(g, w, h, m); else if (ui.twice) twice(g, w, h, m); else if (ui.scale) scale(g, w, h, m); else if (ui.tilted) tilted(g, w, h, m); else if (ui.trip) trip(g, w, h, m); else if (ui.mixed) mixed(g, w, h, m); else if (ui.laser) laser(g, w, h, m); else freeSail(g, w, h, m); },
  };

  /* ══ 2. 빛과 중력 ══ */
  const SZ = C.green, DC = '#7b5a2e', RC = '#2a7f86', BC = VC, LC = C.orange, LT = C.orangeT, QC = C.orangeT, sz = s => 10 ** s.a, bt = s => M.beta(sz(s), s.d), gn = s => M.net(s.r, bt(s)), qf = s => min(99, M.far(s.r, bt(s))), um = x => trim(x, x >= 2 ? 1 : 2);
  const BUMP = Array.from({length: 13}, (_, i) => .9 + .13 * sin(i * 2.4) + .05 * cos(i * 5.1));
  const rock = (g, x, y, r, a = 0, ice = 0) => {
    const P = BUMP.map((k, i) => [x + cos(a + i * TAU / 13) * r * k, y + sin(a + i * TAU / 13) * r * k]), q = g.createRadialGradient(x - r * .5, y - r * .25, r * .1, x, y, r * 1.15); q.addColorStop(0, ice ? '#ffffff' : '#f0dcb8'); q.addColorStop(.55, ice ? '#b9d6ea' : '#b3946a'); q.addColorStop(1, ice ? '#6f9cbd' : '#5f4a31'); pen.area(g, P, q);
    if (r > 9) { g.save(); g.globalAlpha *= .4; for (const [u, v, k] of [[.35, .4, .2], [2.5, .5, .15], [4.4, .35, .24]]) pen.dot(g, x + cos(a + u) * r * v, y + sin(a + u) * r * v, r * k, ice ? '#86aecb' : '#6d5435'); g.restore(); }
  };
  const star = (g, x, y, r, c = ['#fffbe8', '#ffd75e', '#f0a01e'], glow = 'rgba(255,200,90,') => { const q = g.createRadialGradient(x, y, r * .6, x, y, r * 3.4); q.addColorStop(0, glow + '.55)'); q.addColorStop(1, glow + '0)'); pen.dot(g, x, y, r * 3.4, q); const z = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); z.addColorStop(0, c[0]); z.addColorStop(.6, c[1]); z.addColorStop(1, c[2]); pen.dot(g, x, y, r, z); };
  /* 알갱이에 걸린 두 힘. 1 kg 마다 받는 힘이라 중력은 크기와 상관없다. U 는 중력 화살표의 길이 */
  const pullpush = (g, x, y, r, U, b, w, dy = 0) => { force(g, x - r, y - dy, x - r - U, y - dy, '#5b93ee', w); force(g, x + r, y + dy, x + r + U * b, y + dy, '#f08a2c', w); };
  /* 가만히 놓은 큰 알갱이와 작은 알갱이 */
  const duel = (g, w, h, m) => {
    const B = stage(m), {small, t, ui} = m, on = ui.duel === 2, T = 7.4, x = still ? 4.2 : t % T, u = on ? clamp((x - .8) / 3.2, 0, 1) : 0, al = on && !still ? min(1, x / .35, (T - x) / .35) : 1, px = small ? 13 : 16, R = small ? 21 : 40, X0 = B.x + B.w * .44, D = B.w * .3 * u * u, U = small ? 42 : 86;
    space(g, m, B, () => {
      star(g, B.x - B.h * .12, B.y + B.h / 2, B.h * .3);
      [[.6, R, 0], [.12, R / 5, 1]].forEach(([a, r, k]) => { const b = M.beta(a, 2.5), cy = B.y + B.h * (k ? .76 : .29), cx = X0 + D * (b - 1);
        rays(g, {cx: cx - r * .8, cy, S: r * 2, th: 0, x0: B.x + B.w * .16, x1: B.x + B.w + 20, n: 3, y0: cy - R * 1.5, y1: cy + R * 1.5, t: t + k * .5, V: small ? 70 : 125, gap: small ? 74 : 124, L: small ? 20 : 32, A: small ? 3.4 : 6, w: small ? 1.3 : 2, mir: () => 0});
        if (on) pen.line(g, [[X0, cy - R * 1.3], [X0, cy + R * 1.3]], 'rgba(220,228,250,.45)', 1.5, [4, 4]); g.save(); g.globalAlpha = al; if (on) pullpush(g, cx, cy, r + 2, U, b, small ? 4.4 : 8); rock(g, cx, cy, r, t * .35 * (k ? 1.6 : 1)); g.restore(); lab(g, k ? '반지름 0.12 μm' : '반지름 0.6 μm', B.x + B.w - (small ? 8 : 18), cy - R * (small ? 1.75 : 1.9), px, {al: 'right', w: 600});
        if (!on) lab(g, '?', cx + R + (small ? 20 : 40), cy, small ? 26 : 44, {w: 600, c: RAY}); });
      if (on) { lab(g, '중력', B.x + (small ? 8 : 18), B.y + B.h - (small ? 12 : 22), px, {al: 'left', w: 600, c: '#9fc0ff'}); lab(g, small ? '빛의 힘' : '빛이 미는 힘', B.x + (small ? 42 : 66), B.y + B.h - (small ? 12 : 22), px, {al: 'left', w: 600, c: '#ffc48f'}); }
    }, {sun: 0});
  };
  /* 부수기: 1 → 8 → 64 조각 */
  const split = (g, w, h, m) => {
    const {small, t} = m, [B, Q] = cut(m, 1.3, 1), px = small ? 13 : 16, z = still ? 1 : key(t, [[0, 0], [1.1, 0], [2.3, 1], [4, 1], [5.2, 2], [8, 2], [9, 0]]), R0 = min(B.w / 5, (B.h - (small ? 26 : 50)) / 4.7), cx = B.x + B.w / 2, cy = B.y + B.h / 2 + (small ? 7 : 14), P8 = i => [((i % 4) - 1.5) * 1.15, (floor(i / 4) - .5) * 1.15], P64 = (i, j) => [((i % 4) * 2 + (j % 2) - 3.5) * .54, (floor(i / 4) * 4 + floor(j / 2) - 3.5) * .54], e1 = clamp(z, 0, 1), e2 = clamp(z - 1, 0, 1);
    space(g, m, B, () => {
      if (e1 < 1) { g.save(); g.globalAlpha = 1 - ease(e1 * 1.6); rock(g, cx, cy, R0, .3); g.restore(); }
      if (e1 > 0) for (let i = 0; i < 8; i++) { const p = P8(i), d = mix(.3, 1, e1), a = [cx + p[0] * R0 * d, cy + p[1] * R0 * d]; if (e2 < 1) { g.save(); g.globalAlpha = min(1, e1 * 2.5) * (1 - ease(e2 * 1.6)); rock(g, a[0], a[1], R0 / 2, i); g.restore(); } if (e2 > 0) for (let j = 0; j < 8; j++) { const q = P64(i, j); g.save(); g.globalAlpha = min(1, e2 * 2.5); rock(g, mix(a[0] + (q[0] - p[0]) * R0 * .2, cx + q[0] * R0, e2), mix(a[1] + (q[1] - p[1]) * R0 * .2, cy + q[1] * R0, e2), R0 / 4, i + j * 1.7); g.restore(); } }
      lab(g, small ? '태양 쪽에서 본 모습' : '태양 쪽에서 본 모습: 보이는 넓이만큼 빛을 받아요', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600});
    }, {sun: 0});
    sheet(g, Q, small); const y0 = Q.y + Q.h - (small ? 42 : 76), y1 = Q.y + (small ? 34 : 64), Y = v => y0 - (y0 - y1) * v / 4, bw = Q.w * .25, hold = abs(z - round(z)) < .02, n = ['1개', '8개', '64개'][round(z)];
    pen.line(g, [[Q.x + 10, Y(1)], [Q.x + Q.w - 10, Y(1)]], '#c9d2dc', 1.3, [5, 4]); pen.line(g, [[Q.x + 10, y0], [Q.x + Q.w - 10, y0]], '#aab4c0', 1.6); pen.text(g, hold ? n : '부수는 중', Q.x + Q.w / 2, Q.y + (small ? 13 : 26), small ? 14 : 18, {halo: 0, w: 600});
    [['무게', '중력', 1, GC], ['그림자', '빛의 힘', 2 ** z, LC]].forEach(([a, b, v, c], i) => { const x = Q.x + Q.w * (i ? .71 : .29); pen.box(g, x - bw / 2, Y(v), bw, y0 - Y(v), 3, c); pen.text(g, a, x, y0 + (small ? 12 : 20), px, {halo: 0, w: 600, c: i ? LT : GC}); pen.text(g, b, x, y0 + (small ? 29 : 44), px, {halo: 0, c: C.soft}); if (hold) pen.text(g, `${round(v)}`, x, Y(v) - (small ? 9 : 16), small ? 14 : 20, {halo: 4, w: 600, c: i ? LT : GC}); });
  };
  /* 거리를 바꾸어도 비는 그대로 */
  const rAway = t => (still ? 1 : key(t, [[0, .7], [.9, .7], [3.9, 2], [5.3, 2], [8.3, .7]]));
  const away = (g, w, h, m) => {
    const {small, t} = m, [B, Q] = cut(m, 1.9, .8), px = small ? 13 : 16, r = rAway(t), X0 = B.x + B.w * .05, k = (B.w * .87 - 10) / 2, cy = B.y + B.h * .5, X = a => X0 + a * k, U = small ? 21 : 46, b = .5, x = X(r), R = small ? 7 : 13;
    space(g, m, B, () => {
      const y = B.y + B.h - (small ? 20 : 38); g.save(); g.beginPath(); g.rect(B.x, B.y + (small ? 22 : 40), B.w, y - B.y - (small ? 30 : 54)); g.clip();
      for (let i = -7; i <= 7; i++) { const a = i * 7.2 * RAD, L = B.w * 1.1; pen.line(g, [[X0, cy], [X0 + cos(a) * L, cy + sin(a) * L]], 'rgba(255,214,110,.2)', 1.1); for (let d = ((still ? .4 : t) * (small ? 80 : 140) + (i + 7) * 37) % 120; d < L; d += 120) if (i || d < (x - X0 - R)) pack(g, X0 + cos(a) * d, cy + sin(a) * d, a, small ? 16 : 26, small ? 2.6 : 4.4, RAY, small ? 1.2 : 1.8, min(.85, d / 90)); }
      g.restore(); star(g, X0 - 4, cy, small ? 15 : 30); pen.line(g, [[X0, y], [B.x + B.w - 10, y]], 'rgba(205,216,245,.6)', 1.4); for (const a of [.5, 1, 1.5, 2]) { pen.line(g, [[X(a), y - 4], [X(a), y + 4]], 'rgba(205,216,245,.8)', 1.4); lab(g, small ? num(a, a % 1 ? 1 : 0) : `${trim(a)} AU`, X(a), y + (small ? 11 : 18), small ? 13 : 14, {c: '#cfd9f5'}); } pen.line(g, [[x, cy + R], [x, y]], 'rgba(160,225,230,.6)', 1.2, [4, 4]);
      for (const a of [.7, 1, 1.5, 2]) if (a < r - .04) { g.save(); g.globalAlpha = .4; pullpush(g, X(a), cy, 3, U / a / a, b, small ? 2.6 : 4.4); g.restore(); } pullpush(g, x, cy, R, U / r / r, b, small ? 4.4 : 8); rock(g, x, cy, R, t * .3);
      lab(g, small ? '중력' : '중력', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600, c: '#9fc0ff'}); lab(g, small ? '빛의 힘' : '빛이 미는 힘', B.x + (small ? 42 : 62), B.y + (small ? 12 : 22), px, {al: 'left', w: 600, c: '#ffc48f'}); if (!small) lab(g, '지구까지가 1 AU', B.x + B.w - 16, B.y + 22, 14, {al: 'right', c: '#b9c5e6'});
    }, {sun: 0});
    sheet(g, Q, small); const y0 = Q.y + Q.h - (small ? 42 : 86), y1 = Q.y + (small ? 18 : 40), Y = v => y0 - (y0 - y1) * v / 2.05, bw = Q.w * .25; pen.line(g, [[Q.x + 8, y0], [Q.x + Q.w - 8, y0]], '#aab4c0', 1.6); [[1, GC], [b, LC]].forEach(([v, c], i) => { const q = Q.x + Q.w * (i ? .7 : .3), z = v / r / r; pen.box(g, q - bw / 2, Y(z), bw, y0 - Y(z), 3, c); }); pen.text(g, '중력', Q.x + Q.w * .3, y0 + (small ? 11 : 20), px, {halo: 0, w: 600, c: GC}); pen.text(g, '빛', Q.x + Q.w * .7, y0 + (small ? 11 : 20), px, {halo: 0, w: 600, c: LT}); pen.text(g, small ? '늘 절반' : '빛은 늘 중력의 절반', Q.x + Q.w / 2, Q.y + Q.h - (small ? 13 : 30), px, {halo: 0, w: 600, c: BC});
  };
  /* 크기와 비의 그래프 (로그 눈금) */
  const curve = (g, m, R, a, d, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = R.x + (small ? 30 : 56), r = R.x + R.w - (small ? 10 : 24), y0 = R.y + R.h - (small ? 34 : 58), y1 = R.y + (small ? 26 : 48), X = v => l + (r - l) * (log10(v) + 1) / 2, Y = v => y0 - (y0 - y1) * (log10(v) + 1.4) / 2.2; sheet(g, R, small); pen.text(g, '빛 ÷ 중력', R.x + (small ? 7 : 16), R.y + (small ? 12 : 22), px, {al: 'left', halo: 0, w: 600, c: BC});
    for (const v of [.1, 1]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#edf0f5', 1.2); pen.text(g, `${v}`, l - (small ? 4 : 8), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } for (const v of [.1, 1, 10]) { pen.line(g, [[X(v), y1], [X(v), y0]], '#edf0f5', 1.2); pen.text(g, `${v}`, clamp(X(v), l, r - 6), y0 + (small ? 10 : 15), px, {halo: 0, c: C.soft}); } pen.text(g, small ? '반지름 (μm)' : '알갱이의 반지름 (μm)', r, y0 + (small ? 24 : 38), px, {al: 'right', halo: 0, w: 600, c: SZ}); pen.line(g, [[l, y1], [l, y0], [r, y0]], '#aab4c0', 1.6); pen.line(g, [[l, Y(1)], [r, Y(1)]], C.red, small ? 1.6 : 2.4, [6, 5]);
    g.save(); g.beginPath(); g.rect(l, y1 - 4, r - l, y0 - y1 + 4); g.clip(); pen.line(g, [[X(.1), Y(M.beta(.1, d))], [X(10), Y(M.beta(10, d))]], BC, small ? 2.4 : 4); g.restore(); pen.line(g, [[X(a), y0], [X(a), Y(M.beta(a, d))]], 'rgba(31,127,76,.6)', 1.4, [4, 4]); pen.dot(g, X(a), Y(M.beta(a, d)), small ? 4.6 : 7.4, BC); if (o.tag) pen.chip(g, o.tag, X(a) + (small ? 9 : 16), Y(M.beta(a, d)) - (small ? 14 : 22), px, {al: 'left', c: SZ, W: m.w});
    return {X, Y, l, r};
  };
  const aEven = t => (still ? log10(.23) : key(t, [[0, log10(1.5)], [.9, log10(1.5)], [3.9, log10(.23)], [7, log10(.23)], [8, log10(1.5)]]));
  const even = (g, w, h, m) => {
    const {small, t} = m, [B, R] = cut(m, 1, 1.05), px = small ? 13 : 16, a = 10 ** aEven(t), b = M.beta(a, 2.5), cx = B.x + B.w * .52, cy = B.y + B.h * .52, rr = max(3, a * (small ? 24 : 44)), U = small ? 44 : 84;
    space(g, m, B, () => { star(g, B.x - B.h * .2, cy, B.h * .26); const S = rr * 2; rays(g, {cx: cx - rr * .8, cy, S, th: 0, x0: B.x + B.w * .08, x1: B.x + B.w + 16, n: small ? 7 : 9, y0: cy - B.h * .36, y1: cy + B.h * .36, t, V: small ? 70 : 120, gap: small ? 74 : 124, L: small ? 18 : 28, A: small ? 3 : 5, w: small ? 1.2 : 1.8, mir: () => 0}); pullpush(g, cx, cy, rr + 1, min(U, cx - rr - B.x - 8), b, small ? 4.4 : 8); rock(g, cx, cy, rr, t * .3); lab(g, `반지름 ${um(a)} μm`, B.x + B.w - (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'right', w: 600, c: '#bfe8cb'}); lab(g, '중력', cx - rr - U * .6, cy + (small ? 15 : 28), px, {w: 600, c: '#9fc0ff'}); lab(g, '빛', cx + rr + max(small ? 12 : 20, U * b * .5), cy + (small ? 15 : 28), px, {w: 600, c: '#ffc48f'}); }, {sun: 0});
    curve(g, m, R, a, 2.5, {tag: abs(b - 1) < .02 ? (small ? '0.23' : '0.23 μm에서 1') : ''});
  };
  /* 위에서 본 태양 둘레 */
  const kept = new Map(), once = (k, f) => { if (kept.has(k)) return kept.get(k); if (kept.size > 24) kept.clear(); const v = f(); kept.set(k, v); return v; };
  const along = (P, u) => { const i = clamp(floor(u), 0, P.length - 2), f = clamp(u - i, 0, 1); return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)]; };
  const FATE = [[0, '#8fb7ff'], [.2, '#8ce0b4'], [.5, '#ffd35a'], [1, '#ff9d6b']];
  const orbits = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 16, k = (B.h - (small ? 39 : 60)) / 2.72, cx = B.x + B.w * (small ? .33 : .33), cy = B.y + (small ? 18 : 32) + 1.68 * k, T = 9, x = still ? 6.4 : t % T, Y = 1.78, u = clamp((x - .6) / 6, 0, 1), al = still ? 1 : min(1, x / .3, (T - x) / .3), S = ([a, b]) => [cx + a * k, cy - b * k];
    space(g, m, B, () => {
      ring(g, cx, cy, k, 'rgba(200,214,248,.4)', 1.3, [4, 5]); star(g, cx, cy, small ? 10 : 19); g.save(); g.globalAlpha = al;
      FATE.forEach(([b, c]) => { const P = once('f' + b, () => M.release(1, b, Y, 700, 10)), e = u * 700, i = floor(e), L = P.slice(0, i + 1).map(S); const p = S(along(P, e)); L.push(p); pen.line(g, L, c, small ? 2 : 3.2); if (p[0] < B.x + B.w + 20 && p[1] > B.y - 20) rock(g, p[0], p[1], small ? 4 : 7, t); }); g.restore();
      const q = S([0, -1]), v = small ? 34 : 66; if (u < .02) { force(g, q[0] + 8, q[1], q[0] + 8 + v, q[1], '#dfe6fb', small ? 3.4 : 6, 'rgba(20,26,50,.5)'); rock(g, q[0], q[1], small ? 5 : 9, t); }
      lab(g, '놓은 곳', q[0] - (small ? 8 : 14), q[1] + (small ? 11 : 20), small ? 13 : 14, {al: 'right', c: '#cfd9f5'});
      const X = B.x + B.w - (small ? 10 : 24), dy = small ? 17 : 27, y0 = q[1] - (small ? 14 : 30); FATE.forEach(([b, c], i) => { const y = y0 - dy * i; lab(g, `${b}`, X, y, px, {al: 'right', w: 600, c}); pen.line(g, [[X - (small ? 46 : 70), y], [X - (small ? 26 : 38), y]], c, small ? 2.4 : 4); }); lab(g, '빛 ÷ 중력', X, y0 - dy * 4, px, {al: 'right', w: 600});
    }, {sun: 0});
  };
  /* 혜성과 먼지 꼬리 */
  const BL = r => 10 ** (-1.55 + 1.6 * r), HUE = b => { const k = clamp((log10(b) + 1.55) / 1.6, 0, 1); return `rgb(${round(mix(232, 255, k))},${round(mix(150, 244, k))},${round(mix(70, 214, k))})`; };
  const tail = (g, w, h, m) => {
    const B = stage(m), {small, t} = m, px = small ? 13 : 16, k = min(B.w / 3.15, B.h / 1.78), cx = B.x + B.w * .45, cy = B.y + B.h * (small ? .37 : .35), T = 10, x = still ? 7 : t % T, D = 70, day = D + mix(-60, 62, clamp(x / 9.2, 0, 1)), al = still ? 1 : min(1, x / .4, (T - x) / .4), S = ([a, b]) => [cx + a * k, cy - b * k], Cm = once('C', () => M.comet(.6, .9, D)), P = once('D', () => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return M.dust(Cm, () => Array.from({length: small ? 12 : 22}, () => BL(r())), 2, 56).map(q => ({...q, c: HUE(q.b), o: r() * 2, z: [(r() - .5) * .035, (r() - .5) * .035]})); });
    space(g, m, B, () => {
      pen.line(g, Cm.map(S), 'rgba(200,214,248,.35)', 1.3, [4, 5]); star(g, cx, cy, small ? 10 : 20); g.save(); g.globalAlpha = al; const n = along(Cm, day), N = S(n);
      for (const q of P) { const age = day - q.i - q.o * .5; if (age < 0 || age > q.p.length - 1) continue; const p = along(q.p, age), f = age / 56, r = (small ? 1 : 1.5) * mix(1.5, .85, clamp((log10(q.b) + 1.55) / 1.6, 0, 1)), a = [p[0] + q.z[0] * (1 + f * 2), p[1] + q.z[1] * (1 + f * 2)], X = S(a); g.globalAlpha = al * (1 - f) ** .5 * .9; g.fillStyle = q.c; g.fillRect(X[0] - r, X[1] - r, r * 2, r * 2); }
      g.globalAlpha = al; const z = g.createRadialGradient(...N, 1, ...N, small ? 13 : 26); z.addColorStop(0, 'rgba(255,250,230,.95)'); z.addColorStop(1, 'rgba(255,240,200,0)'); pen.dot(g, ...N, small ? 13 : 26, z); rock(g, ...N, small ? 3.4 : 6, t); g.restore();
      const L = (c, s, i) => { const X = B.x + (small ? 12 : 22), y = B.y + (small ? 13 : 24) + i * (small ? 18 : 27); pen.dot(g, X, y, small ? (i ? 2.2 : 4) : i ? 3 : 6, c); lab(g, s, X + (small ? 9 : 16), y, px, {al: 'left', w: 600, c}); }; L(HUE(.03), small ? '큰 알갱이' : '큰 알갱이: 혜성 곁에 남아요', 0); L(HUE(1), small ? '작은 알갱이' : '작은 알갱이: 멀리 밀려나요', 1); lab(g, `${day < D ? '' : '+'}${num(round(day - D))}일`, B.x + B.w - (small ? 8 : 18), B.y + (small ? 12 : 22), px, {al: 'right', w: 600, c: '#cfd9f5'});
    }, {sun: 0});
  };
  /* 바꿔 보기: 가까이 본 알갱이와 놓은 뒤의 길 */
  const pgeo = m => { const B = stage(m), {small} = m, k = (B.h - (small ? 22 : 40)) / 4.15; return {B, k, cx: B.x + B.w * (small ? .68 : .62), cy: B.y + B.h * .5 - (small ? 4 : 6)}; };
  const roam = (g, w, h, m) => {
    const {small, t, s} = m, G = pgeo(m), {B, k, cx, cy} = G, px = small ? 13 : 16, b = bt(s), held = m.hold === 'r', per = b < .5 ? (s.r * (1 - b) / (1 - 2 * b)) ** 1.5 / sqrt(1 - b) : 9, Y = clamp(per * 1.02, .3, 4.5), P = once(['o', s.r.toFixed(2), b.toFixed(4)].join(), () => M.release(s.r, b, Y, 420, 14)), T = 7.6, x = still ? 6 : t % T, u = held ? 0 : clamp((x - .5) / 5.6, 0, 1), al = still ? 1 : min(1, x / .3, (T - x) / .3), S = ([a, c]) => [cx + a * k, cy - c * k], q = S([0, -s.r]);
    space(g, m, B, () => {
      ring(g, cx, cy, k * s.r, 'rgba(200,214,248,.45)', 1.3, [4, 5]); star(g, cx, cy, small ? 8 : 15); if (abs(s.r - 1) > .05) { ring(g, cx, cy, k, 'rgba(120,160,235,.35)', 1.2); lab(g, '지구', cx + k * .71 + (small ? 3 : 6), cy - k * .71 - (small ? 3 : 6), small ? 13 : 14, {al: 'left', c: '#a9c3f5', w: 400}); }
      const e = u * 420, L = P.slice(0, floor(e) + 1).map(S), p = S(along(P, e)); L.push(p); g.save(); g.globalAlpha = al; pen.line(g, L, b >= .5 ? '#ff9d6b' : '#8ce0b4', small ? 2.2 : 3.6); rock(g, p[0], p[1], small ? 4.4 : 7.5, t); g.restore();
      /* 가까이 본 알갱이. 화살표는 1 kg 마다 받는 힘의 비 */
      const c = {x: B.x + (small ? 6 : 16), y: B.y + (small ? 6 : 16), w: small ? 134 : 250, h: small ? 92 : 178}, X = c.x + c.w * (small ? .46 : .44), y = c.y + c.h * .6, r = clamp(sz(s) * (small ? 10 : 20), small ? 3 : 5, small ? 22 : 44), U = small ? 34 : 62; pen.box(g, c.x, c.y, c.w, c.h, 8, 'rgba(255,255,255,.96)'); pen.text(g, '가까이 본 알갱이', c.x + (small ? 7 : 12), c.y + (small ? 12 : 19), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: SZ}); if (!small) pen.text(g, `빛 ÷ 중력 = ${trim(b, 2)}`, c.x + 12, c.y + 46, 16, {al: 'left', halo: 0, w: 600, c: BC});
      g.save(); g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 8); g.clip(); const cr = min(r, small ? 15 : 30); pullpush(g, X, y, cr + 1, min(U, X - cr - c.x - 4), b, small ? 4 : 7); rock(g, X, y, cr, t * .3); g.restore(); pen.text(g, '중력', X - cr - U * .5, y + (small ? 15 : 27), small ? 13 : 14, {halo: 3, w: 600, c: GC}); pen.text(g, '빛', X + cr + (small ? 12 : 22), y + (small ? 15 : 27), small ? 13 : 14, {halo: 3, w: 600, c: LT});
      if (m.ui.c) pen.knob(g, q[0], q[1], RC, 'y', m.hot === 'r' || held, small ? 10 : 13);
    }, {sun: 0});
  };
  /* 얼음 알갱이를 가만히 놓아 본다 */
  const ice = (g, w, h, m) => {
    const B = stage(m), {small, t, s, ui} = m, px = small ? 13 : 16, go = ui.wait === 0 || ui.ice === 2, b = bt(s), u = go ? min(t, 2.6) / 2.4 : 0, cx = clamp(B.x + B.w * .5 + B.w * .34 * (b - 1) * u * u, B.x + B.w * .14, B.x + B.w + 60), cy = B.y + B.h * .52, r = clamp(sz(s) * (small ? 20 : 40), 3, small ? 60 : 130);
    space(g, m, B, () => { star(g, B.x - B.h * .12, cy, B.h * .26); rays(g, {cx: cx - r * .8, cy, S: r * 2, th: 0, x0: B.x + B.w * .14, x1: B.x + B.w + 20, n: small ? 7 : 9, y0: cy - B.h * .4, y1: cy + B.h * .4, t: still ? .5 : t, V: small ? 70 : 120, gap: small ? 74 : 124, L: small ? 20 : 32, A: small ? 3.4 : 6, w: small ? 1.3 : 2, mir: () => 0}); if (go) { pen.line(g, [[B.x + B.w * .5, B.y + B.h * .2], [B.x + B.w * .5, B.y + B.h * .84]], 'rgba(220,228,250,.5)', 1.5, [4, 4]); pullpush(g, cx, cy, r + 2, small ? 42 : 86, b, small ? 4.4 : 8); } rock(g, cx, cy, r, still ? 0 : t * .3, 1); lab(g, `얼음, 반지름 ${um(sz(s))} μm`, B.x + B.w - (small ? 8 : 18), B.y + (small ? 12 : 22), px, {al: 'right', w: 600, c: '#cfe9fb'}); }, {sun: 0});
  };
  /* 가만히 놓기와 혜성에서 놓기 */
  const rest = (g, w, h, m) => {
    const {small, t, ui} = m, on = ui.rest === 2, px = small ? 13 : 16, T = 6.4, x = still ? 1.9 : t % T, b = .7, al = on && !still ? min(1, x / .3, (T - x) / .3) : 1;
    cut(m, 1, 1).forEach((B, i) => { const k = B.w * (small ? .36 : .33), cx = B.x + B.w * (i ? .38 : .24), cy = B.y + B.h * (i ? .72 : .56), P = once('r' + i, () => M.fly(1, 0, 0, i ? TAU : 0, b, i ? 1 : .34, 400, 20, .09)), u = on ? clamp((x - .6) / (i ? 3.4 : 2.4), 0, 1) ** (i ? 1 : 1) : 0, e = u * 400, S = ([a, c]) => [cx + a * k, cy - c * k];
      space(g, m, B, () => { ring(g, cx, cy, k, 'rgba(200,214,248,.35)', 1.3, [4, 5]); for (let j = 0; j < 16; j++) { const a = (j + .5) * TAU / 16, d = ((still ? .4 : t) * (small ? 45 : 80) + j * 23) % (k * 1.5); pack(g, cx + cos(a) * (d + 24), cy + sin(a) * (d + 24), a, small ? 14 : 24, small ? 2.4 : 4.2, RAY, small ? 1.1 : 1.7, min(.8, d / 30) * clamp((k * 1.5 - d) / 40, 0, 1)); } star(g, cx, cy, small ? 9 : 17); g.save(); g.globalAlpha = al; const L = P.slice(0, floor(e) + 1).map(S), p = S(along(P, e)); L.push(p); if (on) pen.line(g, L, i ? '#ff9d6b' : '#8fb7ff', small ? 2.2 : 3.6); if (i && u < .02) { const v = (small ? 32 : 62) * (still ? 1 : .8 + .2 * sin(t * 3)); force(g, p[0], p[1] - 6, p[0], p[1] - 6 - v, '#dfe6fb', small ? 3.4 : 6, 'rgba(20,26,50,.5)'); } if (!(on && !i && u >= 1)) rock(g, p[0], p[1], small ? 6 : 10, t * .5); g.restore(); if (!on) lab(g, '?', p[0] + (small ? 20 : 38), p[1] + (i ? 4 : 0), small ? 24 : 40, {w: 600, c: RAY}); lab(g, i ? '혜성에서 놓기' : '가만히 놓기', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600}); }, {sun: 0}); });
  };
  /* 태양과 더 밝은 별 */
  const bright = (g, w, h, m) => {
    const {small, t, ui} = m, on = ui.bright === 2, px = small ? 13 : 16, U = small ? 30 : 56, grow = on ? (still ? 1 : ease((t - .5) / 1.8)) : 0;
    cut(m, 1, 1).forEach((B, i) => { const cy = B.y + B.h * .54, a0 = small ? 3.2 : 6, r = i ? mix(a0, a0 * 8, grow) : a0, cx = B.x + B.w * (i ? .66 : .6), sx = B.x + B.w * (i ? .06 : .08); space(g, m, B, () => { star(g, sx, cy, B.h * (i ? .2 : .13), i ? ['#ffffff', '#dbe9ff', '#9fc2ff'] : undefined, i ? 'rgba(170,205,255,' : undefined); rays(g, {cx: cx - r * .8, cy, S: r * 2, th: 0, x0: B.x + B.w * .2, x1: B.x + B.w + 14, n: i ? 9 : 5, y0: cy - B.h * .36, y1: cy + B.h * .36, t, V: small ? 70 : 120, gap: small ? (i ? 48 : 90) : i ? 74 : 150, L: small ? 18 : 28, A: small ? 3 : 5, w: small ? 1.2 : 1.9, mir: () => 0}); if (!i || grow > .98) pullpush(g, cx, cy, r + 2, i && small ? U * .9 : U, 1, small ? 4 : 7.4); rock(g, cx, cy, r, t * .3); if (i && !on) { pen.dot(g, cx, cy - (small ? 26 : 46), small ? 15 : 26, '#1a2342'); lab(g, '?', cx, cy - (small ? 25 : 45), small ? 24 : 42, {w: 600, c: RAY, halo: 0}); } if (i && grow > .98) pen.chip(g, '8배', cx, cy - r - (small ? 12 : 22), px, {c: SZ, W: w}); lab(g, i ? (small ? '빛 16, 질량 2' : '16배 밝고 2배 무거운 별') : '태양', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600}); }, {sun: 0}); });
  };
  /* 파장보다 큰 알갱이와 훨씬 작은 알갱이 */
  const tiny = (g, w, h, m) => {
    const {small, t, ui} = m, on = ui.tiny === 2, px = small ? 13 : 16; cut(m, 1, 1).forEach((B, i) => { const lam = small ? 30 : 58, R = i ? (small ? 1.6 : 2.4) : lam * 1, cx = B.x + B.w * .4, cy = B.y + B.h * .54, off = ((still ? .3 : t) * lam * .55) % lam, x1 = on ? B.x + B.w : cx - (i ? 6 : 0);
      space(g, m, B, () => { for (let x = B.x - lam + off; x < x1; x += lam) { const q = g.createLinearGradient(x, 0, x + lam, 0); q.addColorStop(0, 'rgba(255,211,90,0)'); q.addColorStop(.5, 'rgba(255,211,90,.5)'); q.addColorStop(1, 'rgba(255,211,90,0)'); g.fillStyle = q; const X = max(B.x, x), W = min(x + lam, x1) - X; if (W <= 0) continue; if (!i && x + lam > cx) { const y = [[B.y, cy - R - B.y], [cy + R, B.y + B.h - cy - R]]; for (const [a, b] of y) g.fillRect(X, a, W, b); const e = min(W, max(0, cx - X)); if (e > 0) g.fillRect(X, cy - R, e, R * 2); } else g.fillRect(X, B.y, W, B.h); } rock(g, cx, cy, R, .4); if (i) ring(g, cx, cy, small ? 9 : 16, '#fff', small ? 1.4 : 2); if (!on) lab(g, '?', B.x + B.w * .76, cy, small ? 28 : 48, {w: 600, c: RAY}); else lab(g, i ? (small ? '비껴가요' : '물결이 그냥 지나가요') : small ? '가로막아요' : '제 넓이만큼 가로막아요', B.x + B.w - (small ? 8 : 16), B.y + B.h - (small ? 13 : 24), px, {al: 'right', w: 600}); lab(g, i ? '반지름 0.01 μm' : '반지름 0.5 μm', B.x + (small ? 7 : 16), B.y + (small ? 12 : 22), px, {al: 'left', w: 600}); const y = B.y + B.h - (small ? 30 : 56); if (!i) { pen.span(g, B.x + 12, y, B.x + 12 + lam, y, '#fff', 2, 4); lab(g, small ? '파장' : '파장 0.5 μm', B.x + 12 + lam / 2 + (small ? 0 : 14), y + (small ? 14 : 20), small ? 13 : 14, {}); } }, {sun: 0}); });
  };

  const dusty = {
    k: '빛과 중력', nick: '빛과 중력',
    s: {a: 0, d: 2.5, r: 1}, b: {a: 0, d: 2.5, r: 1}, act: 'a', cols: '1.05fr 1.05fr 1.2fr 1.1fr',
    n: {
      a: {i: 1, at: [0, 0], n: '알갱이의 반지름', u: 'μm', min: -1, max: 1, step: .02, x0: -1, fmt: x => um(10 ** x), tag: (s, b) => Flow.times(10 ** (s.a - b.a)), c: SZ},
      d: {i: 1, at: [0, 1], n: '밀도', u: 'g/cm³', d: 1, fmt: x => trim(x, 1), min: 1, max: 8, step: .5, x0: 1, c: DC},
      b: {at: [1, 0], n: '빛 ÷ 중력', d: 2, fmt: x => trim(x, x >= 10 ? 1 : 2), c: BC, f: bt, lo: () => 0, hi: () => 3, e: s => `0.57 ÷ (${tint(DC, trim(s.d, 1))} × ${tint(SZ, um(sz(s)))})`},
      r: {i: 1, at: [1, 1], n: '태양까지 거리', u: 'AU', d: 1, fmt: x => trim(x, 1), min: .5, max: 2, step: .1, x0: .5, c: RC},
      g: {at: [2, .5], n: s => (gn(s) < -.05 ? '밀어내는 가속도' : '남은 중력 가속도'), u: 'mm/s²', d: 1, fmt: x => trim(abs(x), 1), c: GC, col: s => (gn(s) < -.05 ? LT : GC), f: gn, lo: () => -8, hi: () => 12, tag: () => '', e: s => `5.93 ÷ ${tint(RC, trim(s.r, 1))}² × (1 − ${tint(BC, trim(bt(s), 2))})`},
      Q: {at: [3, .5], n: '궤도에서 놓으면', un: s => (bt(s) < .5 ? 'AU까지' : ''), d: 1, fmt: (x, s) => (bt(s) < .5 ? trim(x, x >= 10 ? 0 : 1) : '떠나요'), c: QC, f: qf, lo: () => 0, hi: () => 8, tag: () => '', e: s => (bt(s) < .5 ? `${tint(RC, trim(s.r, 1))} ÷ (1 − 2 × ${tint(BC, trim(bt(s), 2))})` : '빛이 중력의 절반을 넘어요')},
    },
    l: [['a', 'b', '잘수록 커져요'], ['d', 'b'], ['b', 'g', '밀린 만큼 덜 당겨요'], ['r', 'g', ''], ['g', 'Q', '덜 당기면 더 멀리']],
    tick(m) { const {ui, s, t} = m, q = ui.away ? {r: round(rAway(t) * 20) / 20} : ui.even ? {a: round(aEven(t) * 1000) / 1000} : null; if (q) for (const k in q) if (s[k] !== q[k]) { s[k] = q[k]; m.dirty = true; } },
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; m.t = 0; if (m.ui.ice) m.ui.wait = null; },
    steps: [
      {
        k: '예상', h: '가만히 놓은 두 알갱이,<br>어느 쪽이 밀려날까요?', p: '태양 가까이에 암석 먼지 두 알을 가만히 놓아요. 태양은 중력으로 당기고 햇빛은 바깥으로 밀어요. 큰 알갱이는 작은 것보다 반지름이 5배예요.',
        show: [], fix: 1, ui: {duel: 1}, ask: ['빛을 많이 받는 큰 것', '가벼운 작은 것', '둘 다 끌려간다'],
        a: {h: '작은 것은 밀려나고<br>큰 것은 끌려가요', show: [], ui: {duel: 2}, p: ['큰 것이 빛을 25배 더 받는 것은 맞아요. 그런데 무게는 125배예요. 그래서 1 kg마다 받는 빛의 힘은 오히려 작아요.', '맞아요. 화살표는 1 kg마다 받는 힘이에요. 중력은 크기와 상관없이 같고 빛의 힘만 작은 쪽이 5배예요.', '큰 것은 그래요. 작은 것은 1 kg마다 받는 빛의 힘이 중력보다 커서 바깥으로 가요.']},
        go: '왜 작은 쪽일까요?',
      },
      {
        k: '부수기', h: '잘게 부수면 무게는 그대로,<br>받는 빛은 늘어요', p: '알갱이 하나를 여덟으로 나눠 다시 둥글게 빚어요. 무게의 합은 그대로인데 빛을 받는 넓이의 합은 2배예요. 한 번 더 나누면 4배예요. 중력은 부피에, 빛의 힘은 넓이에 비례하기 때문이에요.',
        show: [], lit: ['a'], fix: 1, ui: {split: 1},
      },
      {
        k: '거리', h: '멀어지면 둘 다 약해져서<br>비는 그대로예요', p: '햇빛은 퍼지면서 거리의 제곱에 반비례해 약해져요. 중력도 똑같이 약해져요. 그래서 둘의 비는 태양에서 얼마나 먼지와 상관없이 알갱이의 크기와 밀도만으로 정해져요.',
        s: {a: -.34, d: 2.5, r: 1}, b: {a: -.34, d: 2.5, r: 1}, act: 'r', show: ['b'], lit: ['r', 'b'], fix: 1, ui: {away: 1},
      },
      {
        k: '비김', h: '암석이라면 반지름<br>0.23 μm에서 비겨요', p: '비는 0.57 ÷ (밀도 × 반지름)이에요. 받은 빛을 모두 흡수하는 공으로 셈했어요. 햇빛의 파장과 비슷한 크기라서 실제 먼지는 이 값에서 조금 벗어나요.',
        s: {a: -.64, d: 2.5, r: 1}, show: ['b', 'g'], lit: ['a', 'd', 'b', 'g'], fix: 1, ui: {even: 1},
      },
      {
        k: '궤도', h: '중력이 절반만 지워져도<br>태양을 떠나요', p: '원 궤도를 돌던 혜성에서 떨어진 알갱이는 혜성의 빠르기를 그대로 가져요. 중력이 절반이 되면 그 빠르기가 바로 <b>탈출 속력</b>이에요. 그보다 덜 밀리면 길쭉한 타원을 돌아요.',
        s: {a: -.34, d: 2.5, r: 1}, b: {a: 0, d: 2.5, r: 1}, lit: ['b', 'g', 'Q'], fix: 1, ui: {orbits: 1},
      },
      {
        k: '합치기', h: '그래서 먼지 꼬리는<br>태양 반대쪽으로 펴져요', p: '혜성이 태양 곁을 지나며 먼지를 쏟아 내요. 큰 알갱이는 혜성 곁에 남고 작은 알갱이는 멀리 밀려나서 넓게 휘어진 꼬리가 돼요. 알갱이마다 남은 중력으로 길을 적분해 그렸어요.',
        s: {a: -.34, d: 2.5, r: 1}, b: {a: 0, d: 2.5, r: 1}, fix: 1, ui: {tail: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s, act}) => { const b = bt(s); return act === 'r' && s.r !== 1 ? `거리가 달라져도<br>빛 ÷ 중력은 ${trim(b, 2)} 그대로예요` : b >= 1 ? '가만히 놓아도<br>태양에서 밀려나요' : b >= .5 ? '궤도에서 놓으면<br>태양을 떠나요' : b < .03 ? '이만큼 크면 햇빛에<br>거의 꿈쩍하지 않아요' : `${trim(qf(s), 1)} AU까지 나가는<br>타원을 돌아요`; }, p: '원 궤도에서 놓은 알갱이의 길이에요. 청록 손잡이를 끌면 놓는 거리가 바뀌어요. 밀도는 얼음 1, 암석 2.5, 철 8쯤이에요. <b>빛 ÷ 중력 = 3L / (16πGMc · ρa)</b>',
        s: {a: 0, d: 2.5, r: 1}, b: {a: .3, d: 2.5, r: 1}, ui: {free: 1, c: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '놓은 자리에 그대로 떠 있는<br>얼음 알갱이를 만들어 보세요', p: '얼음의 밀도는 1 g/cm³예요. 밀도가 2.5 g/cm³인 암석은 반지름 0.23 μm에서 비겼어요. 받은 빛은 모두 흡수한다고 봐요.',
            s: {a: 0, d: 1, r: 1}, b: {a: 0, d: 1, r: 1}, act: 'a', show: [], fix: ['d', 'r'], ui: {ice: 1}, btn: '놓아 보기', throw: () => 2.7, after: {ice: 2}, ok: ({s}) => abs(bt(s) - 1) < .06,
            yes: ({s}) => `맞았어요. ${um(sz(s))} μm예요`, yp: '비는 밀도 × 반지름에 반비례해요. 밀도가 2.5분의 1이니 반지름은 2.5배여야 해요. 0.23 × 2.5 ≈ 0.57 μm예요.',
            no: ({s}) => (bt(s) > 1 ? `바깥으로 밀려났어요. 빛이 중력의 ${trim(bt(s), 2)}배였어요. 더 커야 해요.` : `태양 쪽으로 끌려갔어요. 빛이 중력의 ${trim(bt(s), 2)}배뿐이었어요. 더 작아야 해요.`),
          },
          {
            h: '빛이 중력의 70%인 알갱이는<br>놓으면 어떻게 될까요?', p: '왼쪽은 태양에서 1 AU 떨어진 곳에 가만히 놓고, 오른쪽은 같은 거리에서 원 궤도를 도는 혜성에서 놓아요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {rest: 1}, after: {rest: 2}, then: m => { m.t = 0; }, ask: ['둘 다 태양으로 떨어진다', '둘 다 태양을 떠난다', '왼쪽은 떨어지고 오른쪽은 떠난다'], ok: 2,
            yes: '맞았어요. 빠르기가 갈라요', yp: '아직 30%의 중력이 남아서 가만히 놓으면 떨어져요. 혜성의 빠르기로 달리던 알갱이는 v² = GM/r이라, 남은 중력에서 벗어나는 데 드는 2 × 0.3 GM/r보다 커요.',
            why: ['남은 중력이 30%뿐이에요. 혜성처럼 빠르게 달리던 것도 붙잡을 수 있을까요?', '가만히 놓은 쪽은 빛이 중력보다 약해요. 알짜힘은 어느 쪽일까요?', ''],
          },
          {
            h: '16배 밝고 2배 무거운 별이면<br>비기는 크기는 몇 배일까요?', p: '같은 암석 먼지가 그 별 둘레에 있어요. 태양 둘레에서는 반지름 0.23 μm에서 빛과 중력이 비겨요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {bright: 1}, after: {bright: 2}, then: m => { m.t = 0; }, ask: ['8배', '16배', '32배'], ok: 0,
            yes: '맞았어요. 8배예요', yp: '빛의 힘은 16배, 중력은 2배라서 비가 8배예요. 비는 반지름에 반비례하니 반지름이 8배인 1.8 μm에서 다시 비겨요.',
            why: ['', '별의 밝기만 셌어요. 별이 무거우면 중력도 세져요.', '별이 무거워지면 비기는 크기는 커질까요, 작아질까요?'],
          },
          {
            h: '더 잘게 부수면 끝없이<br>더 세게 밀릴까요?', p: '식대로면 반지름 0.01 μm인 암석 먼지는 빛이 중력의 23배예요. 그런데 햇빛의 파장은 0.5 μm쯤이에요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {tiny: 1}, after: {tiny: 2}, then: m => { m.t = 0; }, ask: ['식대로 끝없이 커진다', '파장보다 작으면 식이 깨진다', '무게가 없어져 튕겨 나간다'], ok: 1,
            yes: '맞았어요. 식이 깨져요', yp: '파장보다 훨씬 작은 알갱이는 빛의 물결을 가로막지 못해요. 제 넓이만큼 빛을 받지 못해서 비가 식처럼 계속 커지지 않아요. 그늘은 단순하게 그렸어요.',
            why: ['이 식은 알갱이가 제 넓이만큼 빛을 가로막는다고 봤어요. 물결보다 훨씬 작아도 그럴까요?', '', '무게는 줄어들 뿐 없어지지 않아요. 빛을 얼마나 받는지를 생각해 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.c) return []; const G = pgeo(m); return [{id: 'r', x: G.cx, y: G.cy + m.s.r * G.k, r: 34}]; },
    pull(m, id, x, y) { const G = pgeo(m); m.mem.own = 1; m.t = 0; m.set({r: clamp(round((y - G.cy) / G.k * 10) / 10, .5, 2)}, 'r'); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.duel) duel(g, w, h, m); else if (ui.split) split(g, w, h, m); else if (ui.away) away(g, w, h, m); else if (ui.even) even(g, w, h, m); else if (ui.orbits) orbits(g, w, h, m); else if (ui.tail) tail(g, w, h, m); else if (ui.ice) ice(g, w, h, m); else if (ui.rest) rest(g, w, h, m); else if (ui.bright) bright(g, w, h, m); else if (ui.tiny) tiny(g, w, h, m); else roam(g, w, h, m); },
  };

  /* 값을 적지 않은 단계는 처음 값에서 시작한다 (바꿔 보던 값이 남지 않게) */
  for (const X of [sun, dusty]) for (const q of X.steps.flatMap(q => q.tasks || [q])) q.s = q.s || {...X.s};
  Flow.add('X25-01', {parts: [sun, dusty]});
})();
