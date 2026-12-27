/* P12-01 등가속도 운동: 멈춰 있다가 고르게 빨라지는 오토바이, 위험을 보고 멈추는 자동차 */
(function (root) {
  'use strict';
  /* ── 빨라지기: 처음 속도 0, 가속도 a (m/s²) ── */
  const speed = (a, t) => a * t;
  const dist = (a, t) => .5 * a * t * t;
  const mean = (a, t) => speed(a, t) / 2;
  /* n 번째 1초 동안 간 거리 */
  const nth = (a, n) => dist(a, n) - dist(a, n - 1);
  const timeFor = (a, s) => Math.sqrt(2 * Math.max(0, s) / a);

  /* ── 멈추기: 속력 v, 반응 시간 r, 1초마다 dec 씩 느려진다 ── */
  const reactDist = (v, r) => v * r;
  const brakeTime = (v, dec) => v / dec;
  const brakeDist = (v, dec) => v / 2 * brakeTime(v, dec);
  const stopDist = (v, r, dec) => reactDist(v, r) + brakeDist(v, dec);
  const stopTime = (v, r, dec) => r + brakeTime(v, dec);
  /* 위험을 본 뒤 t 초일 때 */
  const carAt = (v, r, dec, t) => {
    if (t <= r) return {x: v * t, v};
    const u = Math.min(t - r, brakeTime(v, dec));
    return {x: v * r + v * u - .5 * dec * u * u, v: v - dec * u};
  };
  /* L m 안에 서려면 늦어도 몇 초 안에 밟아야 하나 */
  const latest = (L, v, dec) => (L - brakeDist(v, dec)) / v;
  const kmh = v => v * 3.6;

  const api = {speed, dist, mean, nth, timeFor, reactDist, brakeTime, brakeDist, stopDist, stopTime, carAt, latest, kmh};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P12_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
