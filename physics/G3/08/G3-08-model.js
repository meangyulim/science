/* G3-08 브루스터 각: 물이나 유리에서 비스듬히 튕긴 빛의 편광, 편광 선글라스로 본 눈부심의 계산 모형.
   브라우저(window.G3_08)와 Node 테스트(tests/G3-08-model.test.cjs)에서 같이 쓴다. 각은 °, 면에 수직인 선에서 잰다
   반사율은 프레넬 식 그대로다. S 는 면에 나란하게(수평으로) 흔들리는 빛, P 는 그에 수직으로(위아래로) 흔들리는 빛 */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, N = [1.33, 1.5, 2.42];              // 물, 유리, 다이아몬드
  const bend = (a, n) => Math.asin(Math.sin(a * RAD) / n) / RAD; // 꺾인 각
  /* 진폭 반사 계수 */
  const rs = (a, n) => { const p = Math.cos(a * RAD), q = Math.cos(bend(a, n) * RAD); return (p - n * q) / (p + n * q); };
  const rp = (a, n) => { const p = Math.cos(a * RAD), q = Math.cos(bend(a, n) * RAD); return (n * p - q) / (n * p + q); };
  const Rs = (a, n) => rs(a, n) ** 2, Rp = (a, n) => rp(a, n) ** 2;
  const brewster = n => Math.atan(n) / RAD;
  const sunUp = n => 90 - brewster(n);                           // 눈부심이 가장 잘 지워지는 해의 높이
  /* 보통 빛은 두 흔들림이 절반씩이다. 세로축 선글라스는 P 만 통과시킨다 */
  const bare = (a, n) => (Rs(a, n) + Rp(a, n)) / 2, worn = (a, n) => Rp(a, n) / 2;
  const left = (a, n) => worn(a, n) / bare(a, n);                // 맨눈으로 본 눈부심 가운데 선글라스를 지나는 몫
  /* 튕긴 광선과 꺾인 광선 사이의 각. 물속 전자는 꺾인 광선에 수직으로 흔들리고, 흔들리는 쪽으로는 빛을 내지 못한다 */
  const gap = (a, n) => 180 - a - bend(a, n);
  const shine = f => Math.sin(f * RAD) ** 2;                     // 흔들리는 방향에서 f° 벗어난 쪽으로 나가는 빛의 비율
  const toward = (a, n) => shine(Math.abs(gap(a, n) - 90));      // 튕기는 쪽으로 나가는 비율
  const index = b => Math.tan(b * RAD);                          // 브루스터 각에서 굴절률 거꾸로 구하기
  const api = {RAD, N, bend, rs, rp, Rs, Rp, brewster, sunUp, bare, worn, left, gap, shine, toward, index};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_08 = api;
})(typeof window !== 'undefined' ? window : globalThis);
