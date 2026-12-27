/* M34-01 소음 제거: 이어폰, 늦은 소리, 갈라진 관. 브라우저(window.M34_01)와 Node 테스트(tests/M34-01-model.test.cjs)에서 같이 쓴다.
   어긋난 정도는 반파장(반 번 떠는 시간)을 한 칸으로 잰다. 1칸이면 마루와 골이 만난다(III1-11 과 같은 자) */
(function (root) {
  'use strict';
  const V = 340, PI = Math.PI;
  /* 소음(크기 1)에 크기 a 인 소리를 k 칸 어긋나게 더했을 때 남는 크기 */
  const left = (k, a) => Math.hypot(1 + a * Math.cos(PI * k), a * Math.sin(PI * k));
  const wave = (u, k, a) => a * Math.sin(2 * PI * u - PI * k);
  /* 거꾸로 만든 소리가 d 초 늦으면: 1칸에 늦은 만큼을 더한다. 한 칸은 1/(2f) 초 */
  const late = (f, d) => 2 * f * d;
  const rest = (f, d) => left(1 + late(f, d), 1);
  const same = d => 1 / (6 * d);                                // 이 진동수부터는 지우기 전보다 작아지지 않는다: 2 sin(πfd) = 1
  /* 둘로 똑같이 갈라졌다 만나는 관: 길이 차 D (m) */
  const half = f => V / f / 2;
  const cells = (f, D) => D / half(f);
  const out = (f, D) => left(cells(f, D), 1) / 2;
  const api = {V, left, wave, late, rest, same, half, cells, out};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M34_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
