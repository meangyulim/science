/* G3-09 3D 영상과 화면의 편광: 3D 안경으로 나눠 보는 두 그림, 화면이 되돌려 보내는 바깥 빛의 계산 모형.
   브라우저(window.G3_09)와 Node 테스트(tests/G3-09-model.test.cjs)에서 같이 쓴다. 각은 °, 밝기는 cd/m², 둘레 밝기는 lx
   화면: 흰 곳은 500 cd/m². 둘레가 고르게 밝다고 보고 되돌아온 빛 = 반사율 × lx ÷ π 로 셈한다.
   반사율은 모형 값이다: 앞 유리에서 5%, 편광판을 뗀 OLED 는 속의 금속까지 더해 50% */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, clean = v => (Math.abs(v) < 1e-12 ? 0 : v);
  /* 안경: t 고개를 기울인 각, p 0 직선 편광 · 1 원형 편광 */
  const own = (t, p) => (p ? 1 : clean(Math.cos(t * RAD) ** 2));
  const leak = (t, p) => (p ? 0 : clean(Math.sin(t * RAD) ** 2));
  /* 두 그림이 d 만큼 엇갈려 있을 때 눈에서 떠 보이는 곳까지의 거리. 스크린까지 D, 두 눈 사이 e */
  const EYE = 6.5;
  const pop = (D, d, e = EYE) => D * e / (e + d);
  /* LCD 화소: 엇갈린 두 판 사이에서 액정이 빛을 t° 돌리면 지나가는 비율 */
  const pixel = t => clean(Math.sin(t * RAD) ** 2);
  const level = I => Math.round(255 * Math.max(0, Math.min(1, I)) ** (1 / 2.2));   // 빛의 양 → 화면 색
  /* 편광의 진행: 두 성분 복소수 [x, y]. 4분의 1 파장판의 빠른 축은 판과 45° */
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], sc = (a, k) => [a[0] * k, a[1] * k];
  const quarter = v => { const f = sc(add(v[0], v[1]), .5), s = sc(add(v[0], sc(v[1], -1)), .5), q = mul(s, [0, 1]); return [add(f, q), add(f, sc(q, -1))]; };   // 45° 축에 나란한 몫은 그대로, 수직인 몫은 90° 늦게
  /* 판을 지나 들어온 빛(y 방향)이 되돌아와 판을 다시 지나는 비율. film 0 이면 4분의 1 파장판이 없다. 고정된 두 축으로 적으면 거울은 두 성분을 똑같이 뒤집는다 */
  const back = film => { let v = [[0, 0], [1, 0]]; if (film) v = quarter(v); v = v.map(c => sc(c, -1)); if (film) v = quarter(v); return clean(v[1][0] ** 2 + v[1][1] ** 2); };
  const WHITE = 500, LEAK = .5, GLASS = .05, METAL = .45, LUX = [1, 10, 100, 500, 1000, 10000, 100000];
  /* k 0 LCD · 1 편광판을 붙인 OLED · 2 편광판을 뗀 OLED */
  const rho = k => GLASS + (k === 2 ? METAL : 0);
  const refl = (k, E) => rho(k) * E / Math.PI;
  const black = (k, E) => refl(k, E) + (k ? 0 : LEAK);
  const contrast = (k, E) => (WHITE + refl(k, E)) / black(k, E);
  const api = {RAD, own, leak, EYE, pop, pixel, level, quarter, back, WHITE, LEAK, GLASS, METAL, LUX, rho, refl, black, contrast};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_09 = api;
})(typeof window !== 'undefined' ? window : globalThis);
