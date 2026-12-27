/* P36-01 시간 팽창: 빛 시계와 뮤온의 계산 모형. 브라우저(window.P36_01)와 Node 테스트(tests/P36-01-model.test.cjs)에서 같이 쓴다.
   속력 b 는 빛의 속력을 1 로 잰 값. 고시에서 정량 계산은 다루지 않으므로 화면에서는 결과만 보여 준다 */
(function (root) {
  'use strict';
  const C = 299792458;                                        // 빛의 속력 m/s
  const gamma = b => 1 / Math.sqrt(1 - b * b);
  /* 빛 시계: 거울 사이가 1 일 때 땅에서 본 빛의 길(한 번 오르는 동안). 옆으로 b·t, 위로 1, 빗변이 t */
  const path = b => gamma(b);
  const own = (t, b) => t / gamma(b);                         // 땅에서 t 가 지나는 동안 우주선의 시계가 간 시간
  /* 땅에서 본 빛 알갱이의 자리. t 는 땅의 시간(똑딱 = 거울 사이를 한 번 오르내리는 시간 2 가 땅 시계의 한 똑딱) */
  function photon(t, b) {
    const k = t / gamma(b), u = k % 2;                        // 오르는 데 γ, 내리는 데 γ
    return {x: b * t, y: u < 1 ? u : 2 - u, n: Math.floor(k / 2)};
  }
  const LIFE = 2.2e-6;                                        // 뮤온의 평균 수명(초)
  const life = b => LIFE * gamma(b);
  const reach = b => b * C * life(b);                         // 평균 수명 동안 가는 거리(m)
  const reach0 = b => b * C * LIFE;                           // 시간이 느려지지 않는다면
  const GPS = {speed: 7, gravity: 45, net: 38, drift: 38e-6 * C};
  const api = {C, gamma, path, own, photon, LIFE, life, reach, reach0, GPS};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P36_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
