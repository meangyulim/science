/* M35-01 악기의 정상파: 기타 줄과 관. 브라우저(window.M35_01)와 Node 테스트(tests/M35-01-model.test.cjs)에서 같이 쓴다.
   줄은 66 cm, 관 속 공기에서 소리는 340 m/s. 가장 낮은 소리(기본 진동)만 셈한다. 열린 끝의 보정은 넣지 않는다 */
(function (root) {
  'use strict';
  const LEN = .66, V = 340, NAME = ['라', '라♯', '시', '도', '도♯', '레', '레♯', '미', '파', '파♯', '솔', '솔♯'];
  const STR = [{n: '굵은 줄', f: 110}, {n: '중간 줄', f: 195.998}, {n: '가는 줄', f: 329.628}];
  const len = n => LEN / 2 ** (n / 12);                         // n 번째 칸을 누르면 울리는 길이
  const run = g => 2 * LEN * STR[g].f;                          // 줄을 달리는 물결의 속력
  const lamS = n => 2 * len(n);
  const freqS = (n, g) => run(g) / lamS(n);
  const step = f => Math.round(12 * Math.log2(f / 110)), note = f => NAME[(step(f) % 12 + 12) % 12];
  /* 관: 열린 관은 반파장이, 한쪽이 막힌 관은 4분의 1 파장이 들어간다 */
  const lamP = (L, shut) => (shut ? 4 : 2) * L;
  const freqP = (L, shut) => V / lamP(L, shut);
  /* 공기 알갱이가 흔들리는 폭. x 는 막힌 끝(열린 관은 왼쪽 끝)에서 잰 자리 0–1 */
  const sway = (x, shut) => (shut ? Math.sin(Math.PI / 2 * x) : Math.cos(Math.PI * x));
  /* 소리굽쇠를 대었을 때 한쪽이 막힌 관이 울리는 정도(0–1). ¼, ¾ 파장에서 가장 크다 */
  const ring = (L, f) => { const c = Math.cos(2 * Math.PI * L * f / V); return 1 / (1 + 14 * c * c); };
  const api = {LEN, V, STR, len, run, lamS, freqS, note, lamP, freqP, sway, ring};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M35_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
