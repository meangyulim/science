/* G3-07 말뤼스 법칙: 편광판을 돌리며 잰 밝기, 여러 장을 조금씩 돌려 끼운 편광판의 계산 모형.
   브라우저(window.G3_07)와 Node 테스트(tests/G3-07-model.test.cjs)에서 같이 쓴다. 각은 °, 밝기는 lx 나 처음 빛에 대한 비율
   편광판은 투과축 방향의 빛을 모두 통과시키고 수직인 빛을 모두 막는다고 본다(실제 판은 투과축 방향의 빛도 조금 삼킨다) */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, zero = v => (Math.abs(v) < 1e-12 ? 0 : v);
  const amp = a => zero(Math.abs(Math.cos(a * RAD)));            // 남은 진폭의 비율
  const keep = a => amp(a) ** 2;                                 // 남은 밝기의 비율
  const lux = (I0, a) => I0 * keep(a);
  /* 온갖 방향의 빛이 한 장을 지날 때: 방향마다의 cos² 을 고르게 더해 평균한다 */
  const natural = (n = 180) => { let s = 0; for (let i = 0; i < n; i++) s += keep((i + .5) * 180 / n); return s / n; };
  /* 축의 방향이 dirs 인 판을 차례로 지난 빛. 보통 빛이 들어오고, 돌려주는 값은 판마다 지난 뒤의 밝기(처음 빛의 비율) */
  const chain = dirs => { const out = []; let I = 1, d0 = null; for (const d of dirs) { I *= d0 === null ? .5 : keep(d - d0); d0 = d; out.push(I); } return out; };
  /* 0° 와 T° 사이에 n 장을 똑같이 나누어 끼웠을 때 */
  const turn = (n, T) => T / (n + 1);
  const dirs = (n, T) => Array.from({length: n + 2}, (_, i) => T * i / (n + 1));
  const out = (n, T) => .5 * keep(turn(n, T)) ** (n + 1);
  const three = mid => .5 * keep(mid) * keep(90 - mid);          // 직각으로 겹친 두 판 사이에 mid° 로 끼운 한 장
  const api = {RAD, amp, keep, lux, natural, chain, turn, dirs, out, three};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_07 = api;
})(typeof window !== 'undefined' ? window : globalThis);
