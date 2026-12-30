/* G1-10 궤도의 모양과 에너지: 브라우저(window.G1_10)와 Node 테스트(tests/G1-10-model.test.cjs)에서 같이 쓴다.
   ① 지구: 단위 km · km/s · 초, 에너지는 1 kg 에 MJ(= km²/s²). GM = 4.0 × 10¹⁴ N·m²/kg = 4.0 × 10⁵ km³/s², R = 6400 km.
      쏘는 자리는 지구 중심에서 16,000 km(= 2.5R). 원 궤도 속력 5.0 km/s, 벗어나는 속력 5√2 km/s
   ② 태양: 단위 AU · 년. 1 AU 에서 지구의 속력(2π AU/년 ≈ 29.8 km/s)의 몇 배로, 옆에서 몇 도 바깥쪽으로 던지는지로 궤도가 정해진다 */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, tan, atan, atan2, hypot, PI, abs, sinh, cosh, tanh, atanh, asinh} = Math, TAU = 2 * PI;
  const GM = 4.0e5, R = 6400, R0 = 16000, SUN = TAU * TAU, KMS = 29.785;
  const kin = v => v * v / 2;                                  // 1 kg 의 운동 에너지
  const pot = (r, gm = GM) => -gm / r;                         // 1 kg 의 위치 에너지(아주 먼 곳이 0)
  const energy = (v, r = R0, gm = GM) => kin(v) + pot(r, gm);
  const axis = (E, gm = GM) => (E < 0 ? gm / (-2 * E) : Infinity);        // 긴반지름 a = −GMm/2E
  const period = (a, gm = GM) => TAU * sqrt(a * a * a / gm);
  const vCirc = (r = R0, gm = GM) => sqrt(gm / r), vEsc = (r = R0, gm = GM) => sqrt(2 * gm / r);
  const left = v => { const E = energy(v); return E > 0 ? sqrt(2 * E) : 0; };   // 아주 먼 곳에서 남는 속력

  /* 자리 (x, y) 와 속도 (u, w) 에서 궤도 하나. 타원과 쌍곡선(꼭 0 인 에너지는 쓰지 않는다) */
  function orbit(x, y, u, w, gm = GM) {
    const r = hypot(x, y), h = x * w - y * u, E = (u * u + w * w) / 2 - gm / r, sg = h < 0 ? -1 : 1;
    const ex = w * h / gm - x / r, ey = -u * h / gm - y / r, e = hypot(ex, ey), a = gm / (-2 * E), p = h * h / gm;
    const dir = e < 1e-9 ? atan2(y, x) : atan2(ey, ex);        // 가장 가까운 점의 방향
    const nu = q => { let d = sg * (q - dir); d = atan2(sin(d), cos(d)); return d; }, f0 = nu(atan2(y, x));
    const n = sqrt(gm / abs(a) ** 3), T = E < 0 ? TAU / n : Infinity, b = E < 0 ? a * sqrt(1 - e * e) : NaN;
    const M0 = E < 0 ? (() => { const A = 2 * atan(sqrt((1 - e) / (1 + e)) * tan(f0 / 2)); return A - e * sin(A); })() : (() => { const F = 2 * atanh(sqrt((e - 1) / (e + 1)) * tan(f0 / 2)); return e * sinh(F) - F; })();
    const pt = f => { const q = p / (1 + e * cos(f)), t = dir + sg * f; return {x: q * cos(t), y: q * sin(t), r: q}; };
    /* 쏜 뒤 t 만큼 지난 때의 자리와 속력 */
    const at = t => {
      const M = M0 + n * t; let f;
      if (E < 0) {
        const m = atan2(sin(M), cos(M)); let A = m + e * sin(m);
        for (let i = 0; i < 40; i++) { const d = (A - e * sin(A) - m) / (1 - e * cos(A)); A -= d; if (abs(d) < 1e-13) break; }
        f = 2 * atan2(sqrt(1 + e) * sin(A / 2), sqrt(1 - e) * cos(A / 2));
      } else {
        let F = asinh(M / e);
        for (let i = 0; i < 60; i++) { const d = (e * sinh(F) - F - M) / (e * cosh(F) - 1); F -= d; if (abs(d) < 1e-13) break; }
        f = 2 * atan(sqrt((e + 1) / (e - 1)) * tanh(F / 2));
      }
      const q = pt(f); q.f = f; q.v = sqrt(2 * (E + gm / q.r)); return q;
    };
    return {E, a, b, e, h: abs(h), p, dir, sg, f0, T, near: p / (1 + e), far: E < 0 ? a * (1 + e) : Infinity, pt, at};
  }
  /* ① 지구 왼쪽 16,000 km 에서 아래로(지구를 시계 반대 방향으로 돌게) 쏜다 */
  const shoot = v => orbit(-R0, 0, 0, -v, GM);
  const kind = v => { const o = shoot(v); return o.E >= 0 ? 'escape' : o.near < R ? 'fall' : abs(v / vCirc() - 1) < .005 ? 'circle' : 'ellipse'; };

  /* ② 태양에서 1 AU 떨어진 곳에서 지구 속력의 k 배로, 옆에서 deg 도 바깥쪽으로 */
  function toss(k, deg, at = 0) {
    const q = deg * PI / 180, v = TAU * k, c = cos(at), s = sin(at), o = v * sin(q), t = v * cos(q);
    return orbit(c, s, o * c - t * s, o * s + t * c, SUN);
  }
  const sweep = (k, deg) => PI * k * cos(deg * PI / 180);      // 1년에 쓸고 가는 넓이(AU²) = r v⊥ / 2
  const sizeAU = k => 1 / (2 - k * k), yearOf = a => a ** 1.5; // 긴반지름(AU) → 주기(년)
  const ecc = (k, deg) => sqrt(Math.max(0, 1 - (k * cos(deg * PI / 180)) ** 2 / sizeAU(k)));
  /* 뉴턴의 그림: dt 동안 곧게 가다가 태양 쪽으로 툭 당기기를 n 번. 세모의 넓이가 모두 같다 */
  function kicks(k, deg, dt, n, at = 0) {
    const o = toss(k, deg, at), P = [{x: cos(at), y: sin(at)}], q = deg * PI / 180, v = TAU * k; let u = v * (sin(q) * cos(at) - cos(q) * sin(at)), w = v * (sin(q) * sin(at) + cos(q) * cos(at));
    for (let i = 0; i < n; i++) { const a = P[i], x = a.x + u * dt, y = a.y + w * dt, r = hypot(x, y); P.push({x, y, s: (a.x * y - a.y * x) / 2}); u -= SUN * x / r ** 3 * dt; w -= SUN * y / r ** 3 * dt; }
    return {P, o};
  }
  /* 가까운 점과 먼 점의 거리(AU) → 두 곳의 속력(km/s) */
  const ends = (r1, r2) => { const a = (r1 + r2) / 2, v = r => KMS * sqrt(2 / r - 1 / a); return [v(r1), v(r2)]; };

  const api = {GM, R, R0, SUN, KMS, kin, pot, energy, axis, period, vCirc, vEsc, left, orbit, shoot, kind, toss, sweep, sizeAU, yearOf, ecc, kicks, ends};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_10 = api;
})(typeof window !== 'undefined' ? window : globalThis);
