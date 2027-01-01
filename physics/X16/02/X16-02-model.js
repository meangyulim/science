/* X16-02 토리첼리와 사이펀: 구멍 난 물통과 사이펀의 계산 모형. 브라우저(window.X16_02)와 Node 테스트(tests/X16-02-model.test.cjs)에서 같이 쓴다.
   g = 10 m/s², 대기압 100 kPa, 물 1000 kg/m³. 끈적임으로 잃는 에너지가 없고 수면은 구멍보다 훨씬 넓다고 본다.
   물통의 길이는 cm, 사이펀의 길이는 m, 속력은 m/s, 압력은 kPa */
(function (root) {
  'use strict';
  const {sqrt, max, min} = Math;
  const G = 10, P0 = 100, RHOG = 10 /* kPa/m */, PV = 2.3 /* 20 °C 물의 증기압 kPa */, HG = 13.6, PIPE = 10 /* cm² */;
  const out = d => sqrt(2 * G * max(0, d) / 100);                  // 수면에서 d cm 아래 구멍의 속력
  const fall = y => sqrt(2 * max(0, y) / 100 / G);                 // y cm 를 떨어지는 시간
  const reach = (H, y) => (y < H ? 2 * sqrt(y * (H - y)) : 0);     // 바닥에 닿는 거리(cm)
  const jet = (H, y, t) => ({x: out(H - y) * t * 100, y: y - G * t * t / 2 * 100});
  /* 물을 채우지 않을 때: 다 빠지는 시간 T 의 u(0~1)만큼 지난 뒤 구멍 위에 남은 깊이 */
  const left = (d0, u) => d0 * (1 - min(1, max(0, u))) ** 2;
  const empty = (d0, ratio) => ratio * sqrt(2 * d0 / 100 / G);     // ratio = 물통의 넓이 ÷ 구멍의 넓이, 초
  /* 사이펀: h 는 수면에서 출구까지 내려간 높이, u 는 수면에서 꼭대기까지 올라간 높이 */
  const top = (h, u) => max(0, P0 - RHOG * (h + u));
  const broken = (h, u) => P0 - RHOG * (h + u) < PV;
  const speed = (h, u = 0) => (broken(h, u) ? 0 : sqrt(2 * G * max(0, h)));
  const inside = (h, y) => P0 - RHOG * (h + y);                    // 관 속, 수면에서 y 만큼 높은 곳의 압력
  const litre = (h, u) => PIPE * 1e-4 * speed(h, u) * 1000;        // 1초에 나오는 물
  const limit = (rel = 1) => 10.3 / rel;                           // 1기압(101 kPa)이 받칠 수 있는 액체 기둥(m)
  /* 두 물통을 이은 사이펀: 두 수면의 차이가 d0 에서 0 이 되기까지 T 초. 시각 t 의 차이 */
  const level = (d0, T, t) => d0 * (1 - min(1, max(0, t / T))) ** 2;
  const api = {G, P0, RHOG, PV, HG, PIPE, out, fall, reach, jet, left, empty, top, broken, speed, inside, litre, limit, level};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X16_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
