/* M25-01 엔트로피: 두 칸에 퍼지는 입자와 열의 이동의 계산 모형. 브라우저(window.M25_01)와 Node 테스트(tests/M25-01-model.test.cjs)에서 같이 쓴다.
   입자 하나하나는 왼쪽과 오른쪽에 있을 확률이 똑같이 절반이라고 본다. 기다리는 시간은 1초에 한 번씩 새로 섞인다고 셈한 평균 */
(function (root) {
  'use strict';
  const YEAR = 365.25 * 86400, AGE = 1.38e10;                   // 1년(초), 우주의 나이(년)
  const ways = N => 2 ** N;                                     // 나올 수 있는 배열의 수
  const pick = (N, k) => { let c = 1; for (let i = 0; i < k; i++) c = c * (N - i) / (i + 1); return Math.round(c); };   // N 개 가운데 왼쪽에 k 개
  const share = (N, k) => { let c = 0; for (let i = 0; i < k; i++) c += Math.log((N - i) / (i + 1)); return Math.exp(c - N * Math.log(2)); };
  const all = N => 1 / ways(N);                                 // 모두 왼쪽에 모일 확률
  const wait = N => ways(N);                                    // 모두 왼쪽에 모일 때까지 평균(초)
  const years = N => wait(N) / YEAR;
  const even = N => { let s = 0; for (let k = 0; k <= N; k++) if (Math.abs(k / N - .5) <= .1 + 1e-9) s += share(N, k); return s; };   // 왼쪽이 40 ~ 60 % 일 확률
  /* 배열을 하나하나 적는다: 비트가 1 이면 왼쪽 */
  const list = N => Array.from({length: 2 ** N}, (_, i) => Array.from({length: N}, (_, j) => (i >> j) & 1));

  const HEAT = 1200;                                            // 옮겨 가는 열 J
  const lose = T => HEAT / T;                                   // 열을 준 쪽이 잃은 엔트로피 J/K
  const gain = T => HEAT / T;                                   // 열을 받은 쪽이 얻은 엔트로피 J/K
  const total = (a, b) => gain(b) - lose(a);
  const FRIDGE = {Tc: 270, Th: 300, Qc: 1080, W: 240};          // 냉장고: 안에서 1080 J 을 빼내려고 전기 240 J 을 쓴다
  FRIDGE.Qh = FRIDGE.Qc + FRIDGE.W; FRIDGE.dc = FRIDGE.Qc / FRIDGE.Tc; FRIDGE.dh = FRIDGE.Qh / FRIDGE.Th;
  const api = {YEAR, AGE, ways, pick, share, all, wait, years, even, list, HEAT, lose, gain, total, FRIDGE};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M25_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
