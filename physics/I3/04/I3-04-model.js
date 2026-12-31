/* I3-04 동시성의 상대성: 기차의 앞뒤에 친 번개와, 굴에 들어간 긴 기차의 계산 모형. 브라우저(window.I3_04)와 Node 테스트(tests/I3-04-model.test.cjs)에서 같이 쓴다.
   길이 m, 시간 μs, 속력은 빛의 속력에 대한 비 b (c = 300 m/μs). 기차는 오른쪽(+)으로 달린다.
   L0 는 기차에 탄 사람이 잰 길이(제 길이). 두 관성계의 0 은 기차 한가운데가 땅에 선 사람(굴의 한가운데) 앞을 지나는 순간이다 */
(function (root) {
  'use strict';
  const c = 300;
  const gamma = b => 1 / Math.sqrt(1 - b * b);
  const short = (L, b) => L / gamma(b);                                   // 움직이는 쪽의 길이
  /* 땅의 (x, t) → 기차의 (x′, t′) */
  const boost = (x, t, b) => ({x: gamma(b) * (x - b * c * t), t: gamma(b) * (t - b * x / c)});
  /* ── 번개 둘: 땅에서는 t = 0 에 기차의 앞뒤(±L/2)에 동시에 친다 ── */
  const half = L0 => L0 / 2 / c;                                          // 기차에서: 앞이나 뒤에서 한가운데까지 빛이 온 시간
  const struck = (L0, b) => ({front: -half(L0) * b, back: half(L0) * b}); // 기차에서 잰 번개의 시각
  const meetFront = (L0, b) => half(L0) * (1 - b);                        // 한가운데 사람이 앞의 빛을 만난 때(기차 시계)
  const meetBack = (L0, b) => half(L0) * (1 + b);
  const gap = (L0, b) => b * L0 / c;                                      // 기차에서 잰 두 번개의 시간 차 vL₀/c²
  const meetGround = (L0, b) => { const h = short(L0, b) / 2 / c; return {front: h / (1 + b), back: h / (1 - b), stand: h}; };   // 땅의 시계
  const daily = (v, L) => v * L / (3e8) ** 2;                             // 보통 기차(m/s, m) → 초
  /* ── 굴: 땅에서는 t = 0 에 두 문이 동시에 닫혔다가 바로 열린다 ── */
  const TRAIN = 300, HOLE = 240;                                          // 제 길이
  const room = b => HOLE - short(TRAIN, b);                               // 땅에서: 굴 안에 남는 길이(음수면 들어가지 못한다)
  const hole = b => short(HOLE, b);                                       // 기차에서 잰 굴
  const doors = b => ({out: boost(HOLE / 2, 0, b), into: boost(-HOLE / 2, 0, b)});   // 기차에서 본 두 문: 닫힌 자리와 시각
  const doorGap = b => { const d = doors(b); return d.into.t - d.out.t; };           // = γ v D / c²
  const spare = b => doors(b).out.x - TRAIN / 2;                          // 기차에서: 나가는 문이 닫힐 때 기차 앞 끝에서 문까지
  const api = {c, gamma, short, boost, half, struck, meetFront, meetBack, gap, meetGround, daily, TRAIN, HOLE, room, hole, doors, doorGap, spare};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.I3_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
