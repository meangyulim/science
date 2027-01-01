/* X22-04 홀 효과: 자기장 속의 납작한 띠에 전류를 흘릴 때 옆으로 생기는 전압. 브라우저(window.X22_04)와 Node 테스트(tests/X22-04-model.test.cjs)에서 같이 쓴다.
   전류 mA, 자기장 T, 두께와 폭 mm, 농도 n 은 1 m³ 에 있는 운반자의 수, 속력 m/s, 옆 전기장 V/m, 전압 mV.
   띠는 위에서 내려다본다. 전류는 오른쪽(+x), 자기장은 이쪽으로 나오는 쪽(+z)이 +. 전압은 위쪽 가장자리에서 아래쪽 가장자리를 뺀 값이다 */
(function (root) {
  'use strict';
  const {cos, atan2, exp, PI} = Math;
  const Q = 1.6e-19, W = 4 /* mm, 띠의 폭 */, N1 = 1.25e21 /* 첫 부분의 띠 */, CU = 8.5e28;
  const speed = (I, t, n = N1, w = W) => I * 1e-3 / (n * Q * w * 1e-3 * t * 1e-3);          // m/s
  const side = (v, B) => v * B;                                                                // V/m: 비겼을 때의 옆 전기장
  const volt = (I, B, t, n = N1, sign = -1) => -sign * I * 1e-3 * B / (n * Q * t * 1e-3) * 1e3; // mV, 전자(−)면 +
  const count = (I, B, t, V) => I * 1e-3 * B / (Q * V * 1e-3 * t * 1e-3);                       // 잰 전압에서 n
  /* 나르는 전하가 받는 자기력의 y 성분(부호만). 전하의 부호 q, 속도 vx, 자기장 Bz: F = q v×B → Fy = −q·vx·Bz */
  const push = (q, vx, Bz) => -Math.sign(q * vx * Bz) || 0;
  const go = (q, I) => Math.sign(I) * Math.sign(q);                                            // 나르는 것이 가는 쪽
  const pile = (t, T) => (t <= 0 ? 0 : 1 - exp(-t / T));                                       // 쌓인 몫: 남은 힘에 비례해서 쌓인다
  const tilt = (V, deg) => V * cos(deg * PI / 180);                                            // 띠를 기울이면 수직 성분만
  /* 수평 자기장의 북쪽 · 동쪽 성분이 가리키는 쪽(북에서 동으로 잰 각) */
  const heading = (north, east) => atan2(east, north) * 180 / PI;
  const api = {Q, W, N1, CU, speed, side, volt, count, push, go, pile, tilt, heading};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X22_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
