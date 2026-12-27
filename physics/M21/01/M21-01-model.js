/* M21-01 열의 이동과 단열: 벽을 지나는 열과 보온병의 계산 모형. 브라우저(window.M21_01)와 Node 테스트(tests/M21-01-model.test.cjs)에서 같이 쓴다.
   단위 m·s·W·°C. 벽은 양쪽 면의 온도로 셈한다(벽 겉의 공기층은 넣지 않는다). 보온병은 바깥벽이 방과 같은 20 °C 라고 본 모형이다 */
(function (root) {
  'use strict';
  /* 열전도율 W/(m·°C). 재료마다 폭이 있어 대표값을 쓴다 */
  const K = {foam: .035, wood: .14, brick: .7, glass: .8, air: .025, steel: 50};
  const flow = (k, A, dT, d) => k * A * dT / d;                 // 전도로 1초에 지나는 열
  const night = (Q, h = 10) => Q * h / 1000;                    // 같은 만큼 채우는 데 드는 에너지 kWh
  const same = (k1, d1, k2) => d1 * k2 / k1;                    // 똑같이 막는 두께

  /* 손(33 °C)이 닿은 자리의 온도: 열을 빨아들이는 정도 √(kρc) 로 나눈 평균 */
  const SOAK = {skin: 1100, steel: Math.sqrt(50 * 7850 * 460), wood: Math.sqrt(.14 * 600 * 1700)};
  const touch = (m, T = 20, skin = 33) => (SOAK.skin * skin + SOAK[m] * T) / (SOAK.skin + SOAK[m]);

  /* 보온병: 90 °C 물 0.5 L, 속벽 350 cm² */
  const SIG = 5.67e-8, BOT = {T0: 90, room: 20, A: .035, C: 4200 * .5, gapH: 6, black: .9, silver: .015, lid: 2 / 70};
  const kel = t => t + 273;
  /* gap 0 공기 1 진공, coat 0 검정 1 은빛. T 는 지금 물의 온도 */
  const cond = (gap, T = BOT.T0) => (gap ? 0 : BOT.gapH * BOT.A * (T - BOT.room));
  const rad = (coat, T = BOT.T0) => (coat ? BOT.silver : BOT.black) * SIG * BOT.A * (kel(T) ** 4 - kel(BOT.room) ** 4);
  const lid = (T = BOT.T0) => BOT.lid * (T - BOT.room);
  const leak = (gap, coat, T = BOT.T0) => cond(gap, T) + rad(coat, T) + lid(T);
  /* h 시간 뒤 물의 온도 */
  function after(gap, coat, h, T = BOT.T0) {
    const n = Math.max(1, Math.round(h * 60)), dt = h * 3600 / n;
    for (let i = 0; i < n; i++) { const a = leak(gap, coat, T), b = leak(gap, coat, T - a * dt / BOT.C); T -= (a + b) / 2 * dt / BOT.C; }
    return T;
  }
  const api = {K, flow, night, same, touch, SIG, BOT, cond, rad, lid, leak, after};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M21_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
