/* X55-04 동일 입자: 폭 1 nm 상자 속 서로 힘을 주지 않는 두 입자와, 여럿을 채운 바닥 상태.
   kind 0 구별되는 둘 ψa(x₁)ψb(x₂), 1 더한 모양, 2 뺀 모양 [ψa(x₁)ψb(x₂) ± ψb(x₁)ψa(x₂)]/√2
   fill 0 전자(한 칸에 스핀 반대로 둘), 1 스핀이 나란한 전자(한 칸에 하나), 2 보스 입자(모두 바닥) */
(function (root) {
  'use strict';
  const {sin, PI, sqrt, max, min, round, floor} = Math;
  const L = 1, E1 = .37603; /* h²/(8mL²), 전자, L = 1 nm */
  const PAIR = [[1, 2], [1, 3], [2, 3]];
  const pair = i => PAIR[max(0, min(2, round(i)))];
  const phi = (n, x) => (x <= 0 || x >= L ? 0 : sqrt(2 / L) * sin(n * PI * x / L));
  const R2 = Math.SQRT1_2;
  const A = (a, b, x1, x2) => phi(a, x1) * phi(b, x2);
  const psi = (kind, a, b, x1, x2) => (kind === 0 ? A(a, b, x1, x2) : R2 * (A(a, b, x1, x2) + (kind === 1 ? 1 : -1) * A(b, a, x1, x2)));
  const prob = (kind, a, b, x1, x2) => psi(kind, a, b, x1, x2) ** 2;
  /* ⟨x²⟩ 과 두 상태를 잇는 ⟨x⟩ab */
  const x2n = n => L * L * (1 / 3 - 1 / (2 * n * n * PI * PI));
  const xab = (a, b) => (a === b ? L / 2 : (a + b) % 2 === 0 ? 0 : -8 * a * b * L / (PI * PI * (a * a - b * b) ** 2));
  const dist2 = (kind, a, b) => x2n(a) + x2n(b) - L * L / 2 - (kind === 0 ? 0 : (kind === 1 ? 2 : -2) * xab(a, b) ** 2);
  const dist = (kind, a, b) => sqrt(dist2(kind, a, b));
  /* 같은 자리에서 찾을 확률 밀도를 모두 더한 값. 구별되는 둘(a ≠ b)이 1 */
  const same = kind => [1, 2, 0][kind];
  /* 사이 거리 r 의 확률 분포: 두 차례(x₂ = x₁ ± r)를 모두 더한다 */
  const sep = (kind, a, b, r, N = 80) => { let s = 0; const w = (L - r) / N; for (let i = 0; i < N; i++) { const x = (i + .5) * w; s += prob(kind, a, b, x, x + r) + prob(kind, a, b, x + r, x); } return s * w; };
  /* 확률대로 뽑은 「잰 자리」. 늘 같은 차례 */
  const cache = {};
  const sample = (kind, a, b, n) => {
    const k = [kind, a, b].join(), q = cache[k] || (cache[k] = {s: 1237 + kind * 91 + a * 17 + b * 5, p: []});
    const rnd = () => (q.s = (q.s * 16807) % 2147483647) / 2147483647;
    while (q.p.length < n) { const u = rnd(), v = rnd(); if (rnd() * 8.1 < prob(kind, a, b, u, v)) q.p.push([u, v]); }
    return q.p;
  };
  /* 채우기: i 번째(0부터) 입자가 들어가는 칸, 맨 위 칸, 바닥 에너지(E₁ 의 배수) */
  const slot = (fill, i) => (fill === 2 ? 1 : fill === 1 ? i + 1 : floor(i / 2) + 1);
  const top = (fill, N) => slot(fill, max(1, round(N)) - 1);
  const units = (fill, N) => { let s = 0; for (let i = 0; i < round(N); i++) s += slot(fill, i) ** 2; return s; };
  const energy = (fill, N) => units(fill, N) * E1;
  const api = {L, E1, PAIR, pair, phi, psi, prob, x2n, xab, dist2, dist, same, sep, sample, slot, top, units, energy, HE: [19.82, 20.62]};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X55_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
