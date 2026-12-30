/* G1-03 퍼텐셜 에너지 곡선: 용수철과 자석 사이를 오가는 수레, 그리고 아르곤 원자 둘.
   브라우저(window.G1_03)와 Node 테스트(tests/G1-03-model.test.cjs)에서 같이 쓴다.
   수레: 1 kg, 마찰 없음, 자리 x 는 cm(가운데 자석이 0). U(x) = A(z² − 1)² + Bz + C, z = x/50 인 모형이고
   왼쪽 바닥 0 J, 봉우리 3 J, 오른쪽 바닥 1 J 이 되도록 A, B, C 를 맞췄다.
   원자: 레너드존스 꼴의 모형. 바닥 자리 0.376 nm 와 깊이 12.3 meV 는 아르곤 두 원자의 값에 맞췄다 */
(function (root) {
  'use strict';
  const {sqrt, min, max, cos, PI} = Math;
  /* ── 수레 ── */
  const MASS = 1, L = 50, A = 2.48107, B = .50016, CC = .50631;
  const U = x => { const z = x / L; return A * (z * z - 1) ** 2 + B * z + CC; };                 // J
  const slope = x => { const z = x / L; return (4 * A * z * (z * z - 1) + B) / (L / 100); };     // J/m
  const force = x => -slope(x);                                                                  // N
  /* 기울기가 0 인 곳: 바닥 둘과 봉우리 */
  const root0 = (a, b) => { const s = slope(a); for (let i = 0; i < 60; i++) { const c = (a + b) / 2; slope(c) * s > 0 ? a = c : b = c; } return (a + b) / 2; };
  const LEFT = root0(-70, -30), TOP = root0(-20, 20), RIGHT = root0(30, 70);
  const END = 100;
  /* U(x) ≤ E 인 구간들. 꼭 봉우리 높이이면 넘지 못하는 것으로 친다 */
  function ranges(E) {
    if (Math.abs(E - U(TOP)) < 1e-3) E = U(TOP) - 1e-3;
    const out = [], n = 400, f = x => U(x) - E, cut = (a, b) => { for (let i = 0; i < 50; i++) { const c = (a + b) / 2; f(a) * f(c) <= 0 ? b = c : a = c; } return (a + b) / 2; };
    let from = null;
    for (let i = 0; i < n; i++) {
      const a = -END + 2 * END * i / n, b = a + 2 * END / n;
      if (f(a) > 0 && f(b) <= 0) from = cut(a, b);
      if (f(a) <= 0 && f(b) > 0) { out.push([from === null ? a : from, cut(a, b)]); from = null; }
    }
    return out;
  }
  /* 왼쪽 골짜기에서 출발한 수레가 갈 수 있는 곳 */
  const reach = E => ranges(max(E, .02)).find(([a, b]) => a <= LEFT && LEFT <= b) || [LEFT, LEFT];
  const speed = (E, x) => sqrt(2 * max(0, E - U(x)) / MASS);
  /* 왕복: 왼쪽 끝에서 가만히 놓은 뒤의 자리. at(t) 는 cm */
  const memo = new Map();
  function swing(E, side = 0) {
    const key = E.toFixed(3) + side;
    if (memo.has(key)) return memo.get(key);
    if (memo.size > 200) memo.clear();
    const R = side ? ranges(E).pop() : reach(E), dt = .002, row = [R[0] + 1e-4];
    let x = R[0] / 100 + 1e-6, v = 0;
    for (let i = 0; i < 6000; i++) { v += force(x * 100) / MASS * dt / 2; x += v * dt; v += force(x * 100) / MASS * dt / 2; if (v <= 0 && i > 5) break; row.push(x * 100); }
    const T = (row.length - 1) * dt, at = t => { const u = ((t % (2 * T)) + 2 * T) % (2 * T), k = min(row.length - 1, (u < T ? u : 2 * T - u) / dt), i = Math.floor(k); return i >= row.length - 1 ? row[row.length - 1] : row[i] + (row[i + 1] - row[i]) * (k - i); };
    const r = {T, at, range: R};
    memo.set(key, r);
    return r;
  }

  /* ── 두 원자: 거리 r (nm), 에너지 meV, 힘 pN ── */
  const EPS = 12.3, RM = .376, PN = .1602177;                     // 1 meV/nm = 0.160 pN
  const pair = r => { const y = (RM / r) ** 6; return EPS * (y * y - 2 * y); };
  const pull = r => { const y = (RM / r) ** 6; return PN * 12 * EPS / r * (y * y - y); };         // + 밀기, − 당기기
  /* 바닥에서 e 만큼 가진 두 원자가 오가는 양 끝 (y = 1 ± √(e/ε)) */
  const ends = e => { const q = sqrt(min(.9999, max(0, e) / EPS)); return [RM * (1 + q) ** (-1 / 6), RM * (1 - q) ** (-1 / 6)]; };
  const middle = e => { const [a, b] = ends(e); return (a + b) / 2; };
  const STIFF = 72 * EPS / RM ** 2 * PN / 1000;                   // 바닥에서의 휘어진 정도 = 용수철 상수 (N/m)
  const bowl = r => 36 * EPS / RM ** 2 * (r - RM) ** 2 - EPS;     // 바닥에 맞댄 포물선 (meV)
  /* 오가는 움직임: 한 번 오가는 시간을 1 로 맞춘 자리 */
  const osc = new Map();
  function shake(e) {
    const key = e.toFixed(3);
    if (osc.has(key)) return osc.get(key);
    if (osc.size > 200) osc.clear();
    const [a, b] = ends(e), n = 600, m = (a + b) / 2, h = (b - a) / 2, t = [0];
    /* r = m − h cosθ 로 바꾸면 양 끝에서도 dt 가 유한하다 */
    for (let i = 0; i < n; i++) { const th = PI * (i + .5) / n, r = m - h * cos(th), k = max(1e-9, e - EPS - pair(r)); t.push(t[i] + h * Math.sin(th) / sqrt(k)); }
    const T = t[n], at = u => { let q = ((u % 1) + 1) % 1; q = (q < .5 ? q * 2 : 2 - q * 2) * T; let lo = 0, hi = n; while (hi - lo > 1) { const c = (lo + hi) >> 1; t[c] <= q ? lo = c : hi = c; } const i = lo + (q - t[lo]) / max(1e-12, t[hi] - t[lo]); return m - h * cos(PI * i / n); };
    const w = {at, T, ends: [a, b]};
    osc.set(key, w);
    return w;
  }
  const api = {MASS, U, slope, force, LEFT, TOP, RIGHT, ranges, reach, speed, swing, EPS, RM, PN, pair, pull, ends, middle, STIFF, bowl, shake};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
