/* M33-01 도플러 효과: 구급차의 사이렌과 속도계의 전파. 브라우저(window.M33_01)와 Node 테스트(tests/M33-01-model.test.cjs)에서 같이 쓴다.
   단위 m·s·Hz. 소리의 속력은 340 m/s, 바람은 없고 듣는 사람은 서 있다. dir 1 은 다가오는 쪽(앞), −1 은 멀어지는 쪽(뒤) */
(function (root) {
  'use strict';
  const V = 340, C = 3e8;
  const lam = (f, v, dir) => (V - dir * v) / f;                 // 한 번 떨 때 소리는 V/f, 구급차는 v/f 만큼 간다
  const heard = (f, v, dir) => V / lam(f, v, dir);
  /* 길에서 d 만큼 떨어져 선 사람 앞을 지나간다. 귀에 닿는 때가 t 인 소리는 te 에 떠났다: V(t − te) = √((v·te)² + d²).
     loud 는 귀에 느껴지는 크기: 압력(거리에 반비례)의 0.6제곱쯤에 비례한다 */
  function pass(t, f, v, d) {
    const a = V * V - v * v, b = V * V * t, c = V * V * t * t - d * d, te = (b - Math.sqrt(Math.max(0, b * b - a * c))) / a, x = v * te, r = Math.hypot(x, d);
    return {te, x, r, f: f / (1 + v * x / r / V), loud: (d / r) ** .6};
  }
  /* 속도계: 다가오는 공이 받으면서 한 번, 되돌려 보내면서 또 한 번 촘촘해진다 */
  const shift = (f, v) => 2 * v * f / C;
  const speed = (df, f) => df * C / (2 * f);
  const api = {V, C, lam, heard, pass, shift, speed};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M33_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
