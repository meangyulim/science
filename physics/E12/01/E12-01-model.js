/* E12-01 정전기 유도와 유전분극: 대전된 막대와 금속 캔, 대전된 풍선과 벽. 브라우저(window.E12_01)와 Node 테스트(tests/E12-01-model.test.cjs)에서 같이 쓴다.
   전하 nC, 길이 cm, 힘 mN, k = 9 × 10⁹ N·m²/C². 실제 값이 아니라 어림을 돕는 모형이다.
   금속 캔: 대전되지 않은 반지름 3 cm 금속 공으로 본다. 겉면으로 쏠린 전하의 효과는 공 안의 두 점전하와 같다(거울 전하).
   벽: 두꺼운 부도체 평면으로 본다. 유전 상수 κ 인 벽이 당기는 힘은 금속일 때의 (κ − 1)/(κ + 1) 배다. */
(function (root) {
  'use strict';
  const K = 9e9, R = 3, KAPPA = 3, WEIGHT = 20, GRIP = .5;             // WEIGHT 풍선의 무게(mN), GRIP 벽과 풍선의 마찰 계수
  const coul = (q1, q2, r) => K * Math.abs(q1 * q2) * 1e-18 / (r / 100) ** 2 * 1000;            // nC, cm → mN
  /* 막대의 전하 q, 막대 끝에서 캔 겉면까지 d */
  const share = d => R / (R + d);                                       // 막대 전하 가운데 몇 배만큼 쏠리는지
  const moved = (q, d) => Math.abs(q) * share(d);
  const pull = (q, d) => coul(q, moved(q, d), R + d - R * R / (R + d)); // 가까운 쪽에 드러난 다른 부호가 당기는 힘
  const push = (q, d) => coul(q, moved(q, d), R + d);                   // 먼 쪽으로 간 같은 부호가 미는 힘
  const net = (q, d) => pull(q, d) - push(q, d);
  /* 풍선의 전하 q(크기), 전하에서 벽까지 d. 치우친 정도는 60 nC 이 2 cm 앞에 있을 때를 1 로 센다 */
  const lean = (q, d) => Math.abs(q) / 60 / (d / 2) ** 2;
  const stick = (q, d, kappa = KAPPA) => coul(q, q, 2 * d) * (kappa - 1) / (kappa + 1);
  const NEED = WEIGHT / GRIP;                                            // 미끄러지지 않으려면 벽에 이만큼 눌려야 한다
  const holds = (q, d) => stick(q, d) >= NEED;
  const api = {K, R, KAPPA, WEIGHT, GRIP, NEED, share, moved, pull, push, net, lean, stick, holds};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E12_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
