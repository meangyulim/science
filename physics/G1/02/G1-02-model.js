/* G1-02 공기 저항이 있는 포물선: 야구공을 40 m/s 로 비스듬히 던진다. 저항은 속력의 제곱에 비례하고 언제나 속도의 반대쪽이다.
   브라우저(window.G1_02)와 Node 테스트(tests/G1-02-model.test.cjs)에서 같이 쓴다. g = 10 m/s², 회전(마그누스 힘)과 바람은 없다.
   야구공 145 g, 지름 7.3 cm, 저항 계수 약 0.34, 공기 1.2 kg/m³ → k = ½ρCA ≈ 8.5×10⁻⁴ kg/m. c 는 야구공이 보통 공기에서 받는 저항의 몇 배인지 */
(function (root) {
  'use strict';
  const G = 10, M = .145, K = .00085, V = 40, {sin, cos, atan2, hypot, exp, PI, min, max} = Math, RAD = PI / 180;
  const FAR = M / K;                                               // 가로 속력이 37% 로 줄어드는 길의 길이 (m): 약 171 m
  const drag = (v, c = 1) => c * K * v * v;                        // N
  const acc = (vx, vy, c) => { const q = c * K / M * hypot(vx, vy); return [-q * vx, -G - q * vy]; };
  const memo = new Map();
  /* 날아가는 길. 0.01초마다 (가운데 속도로 고쳐서) 이어 간다. at(t) 는 그때의 위치 · 속도 · 지나온 길 */
  function fly(c, th, v = V, dt = .01) {
    const key = `${c}|${th}|${v}|${dt}`;
    if (memo.has(key)) return memo.get(key);
    if (memo.size > 900) memo.clear();
    let p = {t: 0, x: 0, y: 0, vx: v * cos(th * RAD), vy: v * sin(th * RAD), s: 0}, top = p;
    const row = [p];
    for (let i = 0; i < 4000; i++) {
      const [a, b] = acc(p.vx, p.vy, c), mx = p.vx + a * dt / 2, my = p.vy + b * dt / 2, [a2, b2] = acc(mx, my, c);
      let q = {t: p.t + dt, x: p.x + mx * dt, y: p.y + my * dt, vx: p.vx + a2 * dt, vy: p.vy + b2 * dt, s: p.s + hypot(mx, my) * dt};
      if (q.y <= 0) { const k = p.y / (p.y - q.y), w = {}; for (const j in q) w[j] = p[j] + (q[j] - p[j]) * k; w.y = 0; row.push(w); break; }
      row.push(q);
      if (q.y > top.y) top = q;
      p = q;
    }
    const e = row[row.length - 1], at = t => {
      if (t <= 0) return row[0];
      if (t >= e.t) return e;
      const i = min(row.length - 2, Math.floor(t / dt)), a = row[i], b = row[i + 1], k = (t - a.t) / (b.t - a.t), w = {};
      for (const j in a) w[j] = a[j] + (b[j] - a[j]) * k;
      return w;
    };
    const r = {R: e.x, T: e.t, L: e.s, top, end: e, at, row, land: atan2(-e.vy, e.vx) / RAD, keep: e.vx / row[0].vx, mean: e.x / e.t};
    memo.set(key, r);
    return r;
  }
  /* 가장 멀리 가는 각 (0.1도까지) */
  const peak = new Map();
  function best(c, v = V) {
    const key = `${c}|${v}`;
    if (peak.has(key)) return peak.get(key);
    const f = a => fly(c, +a.toFixed(2), v, c > 8 ? .002 : .01).R;
    let a = 45, step = 4;
    while (step > .04) { while (a - step > 5 && f(a - step) > f(a)) a -= step; while (a + step < 85 && f(a + step) > f(a)) a += step; step /= 2; }
    a = Math.round(a * 10) / 10;
    const r = {th: a, R: f(a)};
    peak.set(key, r);
    return r;
  }
  /* 짧은 조각 dt 마다: 그때의 속도로 곧게 가고, 그때의 힘으로 속도를 고친다 */
  function pieces(c, th, dt, v = V) {
    const P = [{x: 0, y: 0, vx: v * cos(th * RAD), vy: v * sin(th * RAD)}];
    for (let i = 0; i < 400; i++) {
      const p = P[i], [a, b] = acc(p.vx, p.vy, c), q = {x: p.x + p.vx * dt, y: p.y + p.vy * dt, vx: p.vx + a * dt, vy: p.vy + b * dt, ax: a, ay: b};
      P.push(q);
      if (q.y < 0) break;
    }
    return P;
  }
  const keep = (s, c = 1) => exp(-c * s / FAR);                    // 길 s (m) 를 지난 뒤 남은 가로 속력의 비율
  const vacuum = (th, v = V) => v * v * sin(2 * th * RAD) / G;
  const api = {G, M, K, V, FAR, drag, acc, fly, best, pieces, keep, vacuum};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
