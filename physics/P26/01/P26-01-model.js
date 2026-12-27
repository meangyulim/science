/* P26-01 무선 충전: 두 코일 사이로 건너가는 에너지와 전지 없는 카드의 계산 모형.
   브라우저(window.P26_01)와 Node 테스트(tests/P26-01-model.test.cjs)에서 같이 쓴다. 길이는 mm(패드)와 cm(카드), 전력 W, 전압 V
   코일을 반지름 20 mm 의 고리 하나로 보고, 건너가는 비율은 두 공진 코일의 식을 쓴다. 전력과 전압은 실제 제품의 값이 아니라 모형의 값이다 */
(function (root) {
  'use strict';
  const {sqrt, cos, sin, PI, max} = Math;
  /* ① 충전 패드 */
  const R = 20, DEEP = 4, PAD = 10, FULL = 15, Q = 8;                        // 코일 반지름, 겉면에서 코일까지의 깊이(둘을 더한 값), 패드가 쓰는 전기(W), 전지(Wh), 코일의 좋은 정도
  const N = 40, CS = Array.from({length: N}, (_, i) => [cos(2 * PI * (i + .5) / N), sin(2 * PI * (i + .5) / N)]);
  /* 나란한 두 고리의 상호 유도(상수는 뺀 값): 높이 h, 옆으로 어긋난 거리 o */
  const mutual = (h, o) => {
    let s = 0;
    for (const [a, b] of CS) for (const [c, d] of CS) s += (a * c + b * d) / sqrt((R * (a - c) - o) ** 2 + (R * (b - d)) ** 2 + h * h);
    return s / N / N;
  };
  const M0 = mutual(3, 0);
  const share = (d, o) => max(0, mutual(d + DEEP, o) / M0);                  // 휴대폰 코일을 지나는 자기장의 몫(0~1)
  const cross = k => { const x = (k * Q) ** 2; return x / (1 + sqrt(1 + x)) ** 2; };   // 건너가는 비율
  const power = (d, o) => PAD * cross(share(d, o));
  const heat = (d, o) => PAD - power(d, o);
  const hours = (d, o) => FULL / power(d, o);
  /* ② 전지 없는 카드: 단말기 코일에서 d cm 떨어지고 a 도 기울인 카드 코일의 전압 */
  const V0 = 15, RR = 7.5, NEED = 3;
  const volt = (d, a = 0) => V0 / (1 + (d / RR) ** 2) ** 1.5 * Math.abs(cos(a * PI / 180));
  const awake = (d, a = 0) => volt(d, a) >= NEED;
  const api = {R, DEEP, PAD, FULL, Q, NEED, mutual, share, cross, power, heat, hours, volt, awake};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P26_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
