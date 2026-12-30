/* E33-01 터널 효과: 네모난 벽을 만난 전자와 주사 터널링 현미경(STM)의 계산 모형. 브라우저(window.E33_01)와 Node 테스트(tests/E33-01-model.test.cjs)에서 같이 쓴다.
   에너지 eV, 길이 nm, 전류 nA. 전자의 에너지는 1 eV 로 둔다 */
(function (root) {
  'use strict';
  const E = 1, K = 5.123, {sqrt, sinh, exp, round, min, max, abs} = Math;   // K = √(2m · 1 eV)/ħ (nm⁻¹)
  const kappa = U => K * sqrt(U - E);                        // 벽 안에서 확률 파동의 진폭이 줄어드는 빠르기
  const pass = (L, U) => 1 / (1 + U * U * sinh(kappa(U) * L) ** 2 / (4 * E * (U - E)));   // 벽을 지날 확률
  const left = (L, U) => sqrt(pass(L, U));                   // 벽 끝에 남은 확률 파동의 진폭(들어간 것이 1)
  /* 그림에 쓰는 진폭: 벽 앞에서 1, 벽 안에서 지수로 줄어 벽 끝에서 left 가 된다. z 는 벽 앞면에서 잰 거리 */
  const amp = (z, L, U) => (z <= 0 ? 1 : left(L, U) ** min(1, z / L));
  /* 씨앗이 같으면 늘 같은 난수 */
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ── STM ── 사이가 0.1 nm 벌어질 때마다 전류가 10분의 1. 0.6 nm 에서 1 nA 로 둔 모형 */
  const REF = .6, current = d => 10 ** ((REF - d) / .1), gapFor = I => REF - .1 * Math.log10(I);
  /* 표면: 0.3 nm 마다 원자, 그 위에 얹힌 원자 하나(x = 1.35 nm)와 빠진 자리 하나(x = 2.7 nm). 높낮이(nm)는 크게 부풀렸다 */
  const STEP = .3, ATOMS = Array.from({length: 13}, (_, i) => i * STEP), EXTRA = 1.35, HOLE = 2.7, WIDE = 3.6;
  const bump = (x, c, a, w) => a * exp(-(((x - c) / w) ** 2));
  const surface = x => ATOMS.reduce((s, c) => s + (abs(c - HOLE) < 1e-6 ? 0 : bump(x, c, .08, .105)), 0) + bump(x, EXTRA, .26, .15);
  const gap = (x, z) => max(.3, z - surface(x));             // 바늘 높이 z(평평한 바닥에서)일 때 표면까지의 사이
  const follow = (x, I = 1) => surface(x) + gapFor(I);       // 전류를 I 로 지키는 바늘의 높이
  const api = {E, K, kappa, pass, left, amp, dice, REF, current, gapFor, STEP, ATOMS, EXTRA, HOLE, WIDE, surface, gap, follow};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E33_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
