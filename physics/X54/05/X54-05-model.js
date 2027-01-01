/* X54-05 제이만 효과의 계산 모형. 브라우저(window.X54_05)와 Node 테스트(tests/X54-05-model.test.cjs)에서 같이 쓴다.
   1부: 궤도의 작은 자석(스핀 0 인 상태). 위 칸 l, 아래 칸 l − 1, 자기장 B(T). m 이 1 늘 때마다 에너지가 μB B 만큼 오른다.
   2부: 철의 흡수선. 스핀까지 넣은 배수 g 를 곱한다. 파장은 nm, 벌어진 폭은 pm */
(function (root) {
  'use strict';
  const {sin, cos, PI, abs, exp, round, max, min} = Math;
  const E = 1.602176634e-19, ME = 9.1093837015e-31, LC = 299792458, H = 6.62607015e-34;
  const MUB = E * H / (4 * PI * ME) / E;                       // eV/T = 5.788e-5
  const HC = H * LC / E * 1e9;                                 // eV·nm
  const KZ = E / (4 * PI * ME * LC);                           // 46.69 /(T·m)
  /* ── 1부 ── */
  const LINES = [{n: '헬륨', L: 501.568, l: 1}, {n: '카드뮴', L: 643.847, l: 2}];
  const one = B => MUB * B * 1e6;                              // 한 칸의 에너지 μeV
  const ghz = B => MUB * B * E / H / 1e9;
  const energy = L => HC / L;
  /* 허용된 길: 위 칸 m → 아래 칸 k, q = m − k 는 −1, 0, +1. 세기 w 는 클렙시 고르단 계수의 제곱에 비례 */
  const paths = l => { const P = []; for (let m = l; m >= -l; m--) for (const q of [1, 0, -1]) { const k = m - q; if (abs(k) > l - 1) continue; P.push({m, k, q, w: q === 0 ? l * l - m * m : (l + q * m) * (l + q * m - 1) / 2}); } return P; };
  const shift = (p, B, gu = 1, gd = 1) => MUB * B * (gu * p.m - gd * p.k);   // 광자 에너지의 변화 eV
  const exact = (L, dE) => HC / (HC / L + dE);                 // 바뀐 파장 nm (직접)
  const delta = (L, B, g = 1) => g * KZ * (L * 1e-9) ** 2 * B * 1e12;        // 어림한 식 Δλ = g λ² e B / (4π m c), pm
  const distinct = (l, B, gu, gd) => new Set(paths(l).map(p => round(shift(p, B, gu, gd) * 1e12))).size;
  /* 보는 방향: a 는 자기장과 보는 방향 사이의 각(라디안). 가운데 선(π)과 바깥 선 하나(σ)의 세기 */
  const seen = a => ({mid: sin(a) ** 2, out: (1 + cos(a) ** 2) / 2});
  /* 세 움직임을 보는 쪽에서 본 모습: [오른쪽(옆에서 보면 자기장의 방향), 위쪽]. q = +1 은 자기장의 끝에서 볼 때 시계 반대로 돈다 */
  const motion = (q, f, a) => (q === 0 ? [cos(f) * sin(a), 0] : [cos(f) * cos(a), q * sin(f)]);
  /* ── 2부 ── */
  const IRON = [{L: 525.02, g: 3}, {L: 630.25, g: 2.5}, {L: 1564.85, g: 3}];
  const fe = i => IRON[max(0, min(2, round(i)))];
  const plain = (B, i) => delta(fe(i).L, B), width = (B, i) => delta(fe(i).L, B, fe(i).g), field = (pm, i) => pm / width(1, i);
  const TAU = 2.4;                                             // 선 한가운데의 진하기. 만든 값
  const wing = i => 4.2 * fe(i).L / 630.25;                    // 흡수선의 굵기(표준편차, pm). 만든 값
  const ramp = (x, a, b) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  /* 틈의 자리 y(−1~1, 0 이 흑점 한가운데)에서 자기장의 비율과 기운 각(라디안). 만든 모양 */
  const spot = y => { const r = abs(y); return {f: 1 - .5 * ramp(r, .16, .46) - .5 * ramp(r, .46, .68), a: 78 * PI / 180 * ramp(r, .2, .56), dark: .24 * (1 - ramp(r, .24, .32)) + .12 * (1 - ramp(r, .56, .64))}; };
  /* 삼킨 정도: 자리 y 에서 가운데로부터 x pm. pick 0 모두, +1 시계 반대로 도는 빛만, −1 시계 방향만 */
  const parts = (B, i, y, pick = 0) => { const p = spot(y), d = width(B, i) * p.f, c = cos(p.a), s2 = sin(p.a) ** 2, side = q => (pick ? ((1 + pick * q * c) / 2) ** 2 : (1 + c * c) / 4); return [[-d, side(1)], [0, s2 / 2], [d, side(-1)]]; };
  const deep = (x, B, i, y, pick) => { const w = wing(i); return 1 - exp(-TAU * parts(B, i, y, pick).reduce((s, [d, a]) => s + a * exp(-((x - d) ** 2) / (2 * w * w)), 0)); };
  const api = {MUB, HC, KZ, LINES, IRON, one, ghz, energy, paths, shift, exact, delta, distinct, seen, motion, fe, plain, width, field, wing, spot, parts, deep, TAU};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.X54_05 = api;
})(typeof window === 'object' ? window : globalThis);
