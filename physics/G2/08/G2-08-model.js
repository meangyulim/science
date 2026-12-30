/* G2-08 암페어 법칙: 전류 둘레를 한 바퀴 돌며 (길에 나란한 자기장 × 간 거리)를 더하는 계산 모형.
   브라우저(window.G2_08)와 Node 테스트(tests/G2-08-model.test.cjs)에서 같이 쓴다. 자리는 cm, 전류는 A(나오는 쪽 +), 자기장은 μT, 합은 μT·m
   길은 위에서 보아 반시계로 돈다. 곧은 도선은 끝없이 길고, 솔레노이드는 끝에서 먼 가운데만 본다 */
(function (root) {
  'use strict';
  const {PI, hypot, atan2, sin, cos} = Math, MU = 4e-7 * PI, TAU = 2 * PI;
  const wire = (I, r) => 20 * I / r;                             // μ₀I/2πr
  const field = (W, x, y) => W.reduce(([a, b], w) => { const u = x - w.x, v = y - w.y, q = 20 * w.I / (u * u + v * v); return [a - v * q, b + u * q]; }, [0, 0]);
  /* 도선에서 본 각의 변화. 곧게 가는 동안의 합은 정확히 (μ₀I/2π) × 돈 각이다 */
  const turn = (w, a, b) => { const p = [a[0] - w.x, a[1] - w.y], q = [b[0] - w.x, b[1] - w.y]; return atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]); };
  const step = (W, a, b) => W.reduce((s, w) => s + .2 * w.I * turn(w, a, b), 0);
  /* 지금까지 더한 합의 표: 길의 점마다 [간 거리 m, 합 μT·m, 돈 각] */
  const walk = (W, P) => {
    let l = 0, s = 0, t = 0; const T = [[0, 0, 0]];
    for (let i = 1; i < P.length; i++) { l += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 100; s += step(W, P[i - 1], P[i]); t += turn(W[0], P[i - 1], P[i]); T.push([l, s, t]); }
    return T;
  };
  const closed = (f, n = 240) => Array.from({length: n + 1}, (_, i) => f(i === n ? 0 : i / n * TAU));
  const circle = (R, x = 0, y = 0, a0 = 0) => closed(t => [x + R * cos(t + a0), y + R * sin(t + a0)]);
  const odd = t => 7.1 + 2.1 * sin(3 * t + .9) + 1.1 * sin(5 * t + 2.2);
  /* 네 가지 길: 작은 원 · 큰 원 · 삐뚤빼뚤 · 도선을 비켜 간 길 */
  const PATHS = [circle(5), circle(10), closed(t => [odd(t) * cos(t), odd(t) * sin(t)]), circle(4.5, 8.5, 0, PI + Math.acos(4.5 / 8.5))];   // 비켜 간 길은 도선에서 본 접점에서 출발한다: 먼 쪽에서 얻고 가까운 쪽에서 잃는다
  const T1 = PATHS.map(P => walk([{x: 0, y: 0, I: 1}], P));
  const length = k => T1[k][T1[k].length - 1][0];
  const sum = (k, I) => I * T1[k][T1[k].length - 1][1];
  const mean = (k, I) => sum(k, I) / length(k);                  // 길에 나란한 자기장의 평균
  const loop = I => MU * I * 1e6;                                // μ₀I, μT·m
  /* 솔레노이드와 토로이드: n 은 1 m 에 감은 수 */
  const inside = (n, l, I) => n * l * I;                         // 네모가 둘러싼 전류. l 은 네모의 길이(m)
  const coil = (n, I) => MU * n * I * 1e3;                       // mT
  const donut = (NI, r) => MU * NI / (TAU * r);                  // T, r 은 m
  /* 굵은 도선: 반지름 a 안쪽에서는 그 안을 지나는 전류만 센다. 겉의 자기장을 1 로 */
  const thick = q => (q < 1 ? q : 1 / q);
  const api = {MU, wire, field, turn, step, walk, circle, PATHS, T1, length, sum, mean, loop, inside, coil, donut, thick};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_08 = api;
})(typeof window !== 'undefined' ? window : globalThis);
