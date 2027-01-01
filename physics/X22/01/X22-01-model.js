/* X22-01 유전체의 경계: 비스듬한 전기장이 꺾이는 것, 고른 전기장 속의 유전체 공, 반만 채운 축전기. 브라우저(window.X22_01)와 Node 테스트(tests/X22-01-model.test.cjs)에서 같이 쓴다.
   전기장 kV/m, 각 도(법선에서), 전하 밀도 nC/m². 공기는 진공처럼 κ = 1 로 본다 */
(function (root) {
  'use strict';
  const {sin, cos, tan, atan, atan2, sqrt, hypot, PI, abs} = Math, R = PI / 180, E0 = 8.854;      // ε₀ × 1 kV/m = 8.854 nC/m²

  /* ── 경계 하나 ── 위는 공기, 아래는 유전체. E 는 공기 쪽 세기, th 는 법선에서 잰 각 */
  const bend = (E, th, k) => { const p = E * sin(th * R), n1 = E * cos(th * R), n2 = n1 / k; return {p, n1, n2, E2: hypot(p, n2), th2: atan2(p, n2) / R, D: E0 * n1, bound: E0 * n1 * (1 - 1 / k)}; };
  const turn = (th, k) => atan(k * tan(th * R)) / R;
  const need = (t1, t2) => tan(t2 * R) / tan(t1 * R);                     // 꺾인 각에서 거꾸로 구한 κ
  const back = (t2, k) => atan(tan(t2 * R) / k) / R;                      // 유전체 속의 각에서 공기 쪽의 각
  const light = (th, n) => Math.asin(sin(th * R) / n) / R;
  /* 경계에 걸친 네모(가로 L, 세로 h)를 따라 전하 q 를 한 바퀴 돌린 일. s 는 0~1 로 나아간 정도, 변마다 4분의 1 */
  const loop = (E, th, k, q, L, h, s) => { const b = bend(E, th, k), W = [b.p * L, (b.n1 + b.n2) * h / 2, -b.p * L, -(b.n1 + b.n2) * h / 2]; let u = s * 4, w = 0; for (const x of W) { w += x * Math.min(1, Math.max(0, u)); u -= 1; } return q * w; };
  /* 선 n 개 가운데 유전체 속으로 이어지는 것. 고르게 골라 낸다 */
  const goes = (i, k) => Math.floor((i + 1) / k + 1e-9) > Math.floor(i / k + 1e-9);

  /* ── 고른 전기장 속의 유전체 공 ── 반지름 1, 전기장은 +x */
  const inE = k => 3 / (k + 2), inD = k => 3 * k / (k + 2);
  const field = (k, x, y) => { const r = hypot(x, y); if (r < 1) return [inE(k), 0]; const c = (k - 1) / (k + 2); return [1 + c * (3 * x * x / r ** 2 - 1) / r ** 3, 3 * c * x * y / r ** 5]; };
  /* 먼 곳에서 축과 y0 만큼 떨어져 있던 D 의 선이 x 에서 지나는 높이 */
  const flux = (k, x, y) => { const r = hypot(x, y); return r < 1 ? inD(k) * y * y : y * y * (1 + 2 * (k - 1) / (k + 2) / r ** 3); };
  const ride = (k, x, y0) => { const a = y0 / sqrt(inD(k)); if (x * x + a * a <= 1) return a; let lo = sqrt(Math.max(0, 1 - x * x)), hi = Math.max(lo, y0) + .01; if (flux(k, x, hi) < y0 * y0) hi += 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (flux(k, x, m) < y0 * y0) lo = m; else hi = m; } return (lo + hi) / 2; };

  /* ── 반만 채운 축전기 ── w 0 옆으로, 1 겹쳐. f 는 빈 틈의 몫(겹칠 때). E 는 빈 축전기의 세기를 1 로 */
  const gap = (k, f = .5) => k / (k * f + 1 - f);
  const half = (w, k, f = .5) => w ? {air: gap(k, f), in: gap(k, f) / k, C: gap(k, f), D: [gap(k, f), gap(k, f)]} : {air: 1, in: 1, C: f + (1 - f) * k, D: [1, k]};
  /* 겹쳐 채웠을 때 위 판에서 z(0~1) 만큼 내려온 곳의 전위(판 사이 전위차를 1 로) */
  const pot = (k, z, f = .5) => { const h = half(1, k, f); return 1 - h.air * Math.min(z, f) - h.in * Math.max(0, z - f); };
  const fill = C => C / (2 - C);                                          // 겹쳐서 C 배가 되는 κ
  const pancake = (E, k) => E * k, needle = E => E;                       // 유전체 속의 납작한 틈(전기장에 수직) · 길쭉한 구멍(전기장과 나란히)

  const api = {E0, bend, turn, need, back, light, loop, goes, inE, inD, field, flux, ride, gap, half, pot, fill, pancake, needle};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X22_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
