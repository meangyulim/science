/* G4-04 중력 시간 지연과 GPS 의 계산 모형. 브라우저(window.G4_04)와 Node 테스트(tests/G4-04-model.test.cjs)에서 같이 쓴다.
   기준은 언제나 땅(지표면)의 시계다. +면 땅의 시계보다 빨리 가고 −면 늦게 간다.
   지구는 반지름 6371 km 의 공으로 보고, 지구의 자전(하루 0.1 μs 쯤)과 위성 궤도의 찌그러짐은 뺐다 */
(function (root) {
  'use strict';
  const C = 299792458, G = 9.8, GM = 3.986004e14, R = 6.371e6, DAY = 86400, YEAR = 365.25 * DAY;
  /* ── 가까운 높이: gh/c² ── */
  const climb = h => h / C;                                     // 빛이 올라가는 시간
  const gained = h => G * climb(h);                             // 그동안 천장이 얻은 속력
  const slow = h => gained(h) / C;                              // 신호 사이가 늘어난 몫 = gh/c²
  const apart = (h, t) => slow(h) * t;                          // t 초 동안 벌어진 시간
  /* 빨라지는 로켓(그림용: 빛의 속력 c, 가속도 a, 바닥과 천장 사이 H). te 에 바닥을 떠난 신호가 천장에 닿는 때 */
  function reach(te, a, H, c) {
    const k = H + c * te - a * te * te / 2;
    return a ? (c - Math.sqrt(c * c - 2 * a * k)) / a : k / c;
  }
  const stretch = (te, T, a, H, c) => (reach(te + T, a, H, c) - reach(te, a, H, c)) / T;
  /* ── 멀리: 올라갈수록 약해지는 중력 ── */
  const grav = r => GM / (r * r);
  const high = h => GM / (C * C) * (1 / R - 1 / (R + h));       // 높이 몫
  const mean = h => GM / (R * (R + h));                        // 땅에서 h 까지의 평균 중력. mean × h ÷ c² 이 높이 몫과 같다
  /* 조금씩 올라가며 중력 × 걸음을 더한다 */
  function steps(h, n) { let s = 0; const d = h / n; for (let i = 0; i < n; i++) s += grav(R + (i + .5) * d) * d; return s / (C * C); }
  const speed = h => Math.sqrt(GM / (R + h));                   // 둥근 궤도를 도는 속력 m/s
  const fast = h => -(speed(h) ** 2) / (2 * C * C);             // 속력 몫 −v²/2c²
  const net = h => high(h) + fast(h);
  const us = k => k * DAY * 1e6;                                // 하루에 몇 μs
  const off = h => Math.abs(net(h)) * DAY * C / 1000;           // 하루 동안 생기는 거리 오차(km): 시간 차에 빛의 속력을 곱한 단순한 셈
  const EVEN = R / 2;                                           // 두 몫이 비기는 높이: 1/R = 3/(2r) → r = 1.5R
  /* 지구 중심의 시계(고른 공으로 볼 때): 중심에서 지표까지 오르는 동안의 gh 를 더한다. g 는 안쪽에서 r 에 비례 */
  const core = GM / (2 * R * C * C);
  const api = {C, G, GM, R, DAY, YEAR, climb, gained, slow, apart, reach, stretch, grav, high, mean, steps, speed, fast, net, us, off, EVEN, core};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
