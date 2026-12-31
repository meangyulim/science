/* G4-07 상보성 원리: 길의 정보와 무늬의 또렷함. 브라우저(window.G4_07)와 Node 테스트(tests/G4-07-model.test.cjs)에서 같이 쓴다.
   ① 길 표시: 왼쪽 슬릿을 지난 빛은 세로(0°)로, 오른쪽을 지난 빛은 t° 기운 방향으로 흔들린다. 들어오는 빛은 두 방향의 한가운데로 흔들리게 해서
      두 길의 밝기가 같다. 그래서 상태가 순수하고 V² + D² = 1 이다. 지우개는 e° 기운 편광판(세로에서 오른쪽 표시 쪽으로 잰 각), null 이면 없음.
      p 는 두 길의 위상차(2π 가 줄무늬 한 칸). 밝기는 지우개가 없을 때의 평균을 1 로 둔다.
   ② 엿보기: 파장 L(nm)인 광자 하나가 슬릿 간격 d(nm)인 전자에 부딪혀 아무 방향으로나 튕긴다. 옆 방향 충격은 −h/L ~ h/L 에 고르게 퍼진다.
      등이 비스듬히 비춰 모든 전자를 똑같이 미는 몫은 무늬를 통째로 옮길 뿐이라 뺐다.
      충격 u·h/L 은 무늬를 u·d/L 칸 옮기므로, 고르게 더하면 V = |sin(2πd/L) ÷ (2πd/L)| */
(function (root) {
  'use strict';
  const {cos, sin, sqrt, abs, PI, max, log, exp, floor, min} = Math, RAD = PI / 180;
  /* ── ① ── */
  const amp = (t, e) => (e == null ? null : [cos(e * RAD), cos((t - e) * RAD)]);
  const light = (p, t, e = null) => { const A = amp(t, e); return A ? (A[0] ** 2 + A[1] ** 2 + 2 * A[0] * A[1] * cos(p)) / 2 : 1 + cos(t * RAD) * cos(p); };
  const pass = (t, e = null) => { const A = amp(t, e); return A ? (A[0] ** 2 + A[1] ** 2) / 2 : 1; };      // 스크린에 닿는 평균 밝기
  const clear = (t, e = null) => { const A = amp(t, e); return A ? abs(2 * A[0] * A[1]) / (A[0] ** 2 + A[1] ** 2) : abs(cos(t * RAD)); };
  const know = (t, e = null) => { const A = amp(t, e); return A ? abs(A[0] ** 2 - A[1] ** 2) / (A[0] ** 2 + A[1] ** 2) : abs(sin(t * RAD)); };
  const guess = D => (1 + D) / 2;                                                                          // 길을 맞힐 확률
  /* 표시를 a° 와 a + 90° 로 가려내어 길을 짚을 때 맞힐 확률. 가장 좋은 a 에서 guess(D) 가 된다 */
  const sort = (t, a) => (cos(a * RAD) ** 2 + sin((t - a) * RAD) ** 2) / 2;
  /* ── ② ── */
  const H = 6.62607015e-34, LAM = [100, 150, 200, 300, 400, 500, 600, 800, 1000, 1500, 2000, 3000, 4000, 6000];
  const lam = q => { const k = min(LAM.length - 1.000001, max(0, q)), i = floor(k); return abs(q - Math.round(q)) < 1e-9 ? LAM[Math.round(q)] : exp(log(LAM[i]) + (log(LAM[i + 1]) - log(LAM[i])) * (k - i)); };
  const kick = L => H / (L * 1e-9) * 1e27;                                                                 // ×10⁻²⁷ kg·m/s
  const blur = L => L / 2;                                                                                 // 알아볼 수 있는 가장 좁은 폭 (nm)
  const push = (u, L, d) => u * d / L;                                                                     // 무늬가 옮겨 간 칸 수
  const sinc = v => (abs(v) < 1e-9 ? 1 : sin(v) / v);
  const peekV = (L, d) => abs(sinc(2 * PI * d / L));
  const peekD = (L, d) => sqrt(max(0, 1 - peekV(L, d) ** 2));
  const washed = (p, L, d) => 1 + sinc(2 * PI * d / L) * cos(p);                                            // 옮겨 간 무늬를 모두 더한 밝기
  const api = {light, pass, clear, know, guess, sort, H, LAM, lam, kick, blur, push, peekV, peekD, washed};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_07 = api;
})(typeof window !== 'undefined' ? window : globalThis);
