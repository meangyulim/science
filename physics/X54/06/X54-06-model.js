/* X54-06 라모어 세차와 자기 공명의 계산 모형. 브라우저(window.X54_06)와 Node 테스트(tests/X54-06-model.test.cjs)에서 같이 쓴다.
   화살 M 은 물속 양성자(수소 원자핵)의 자기 모멘트를 아주 많이 더한 자기화. dM/dt = γ M × B (γ > 0).
   z 는 자기장 B₀ 의 쪽(위). x, y, z 는 오른손. γ > 0 이라 위에서 보면 시계 방향(z 축 둘레의 각속도 −γB)으로 돈다.
   진동수는 f = ω/2π 로 쓴다: B₀ 는 T → MHz, B₁ 은 μT → Hz. 어긋남 D 는 전파의 진동수 − 세차의 진동수(Hz). */
(function (root) {
  'use strict';
  const {sin, cos, sqrt, PI, hypot, atan2, acos, max, min, tanh} = Math, RAD = PI / 180, TAU = 2 * PI;
  const G = 42.58, H = 6.62607015e-34, KB = 1.380649e-23;      // γ/2π (MHz/T = Hz/μT), 플랑크 상수, 볼츠만 상수
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* ── 1부 ── 길이 1 인 화살 */
  const larmor = B => G * B;                                    // MHz
  const torque = (B, th) => B * sin(th * RAD);                  // 화살의 길이 M 을 1 로 본 돌림힘(M·T)
  const side = th => sin(th * RAD);                             // 도는 원의 반지름(M)
  const precess = (th, turns, ph = 0) => [sin(th * RAD) * cos(ph - TAU * turns), sin(th * RAD) * sin(ph - TAU * turns), cos(th * RAD)];   // 몇 바퀴 돈 뒤의 화살
  const gap = B => H * larmor(B) * 1e6;                         // J. 원자핵 하나의 위와 아래의 에너지 차 hf
  const excess = (B, T) => tanh(gap(B) / (2 * KB * T));         // (위의 수 − 아래의 수) / 모두
  /* ── 2부 ── */
  const nut = b1 => G * b1;                                     // Hz. 함께 도는 자리에서 화살이 B₁ 둘레로 도는 진동수
  const eff = (D, b1) => hypot(D, nut(b1));                     // Hz
  const most = (D, b1) => { const a = nut(b1), e = a * a + D * D; return e ? a * a / e : 0; };   // 가장 많이 뒤집힌 정도 (1 − Mz)/2 의 최댓값
  /* k 축(길이 1) 둘레로 a 라디안 돌리기 */
  const spin = (v, k, a) => { const c = cos(a), s = sin(a), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c), w = cross(k, v); return [0, 1, 2].map(i => v[i] * c + w[i] * s + k[i] * d); };
  /* 함께 도는 자리에서 본 화살. 처음은 위(0, 0, 1), 전파의 도는 반쪽은 x′ 축. 전파와 함께 도는 자리에서는 자기장이 (B₁, 0, −D/γ) 로 보인다:
     전파가 화살보다 빠르면(D > 0) 화살은 뒤처져 위에서 보아 반시계로 밀린다 */
  const rot = (D, b1, us) => { const e = eff(D, b1); return e ? spin([0, 0, 1], [nut(b1) / e, 0, -D / e], -TAU * e * us * 1e-6) : [0, 0, 1]; };
  /* 밖에서 본 화살: 함께 도는 자리를 n 바퀴(시계 방향) 돌려 놓은 것 */
  const out = (v, n) => { const a = -TAU * n, c = cos(a), s = sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
  const tilt = (D, b1, us) => acos(max(-1, min(1, rot(D, b1, us)[2]))) / RAD;   // 지금 기운 각
  const flip = (b1, us) => 360 * nut(b1) * us * 1e-6;           // 박자가 맞을 때 눕는 각 γB₁t (도)
  const quarter = b1 => .25e6 / nut(b1);                        // μs. 90° 눕는 시간
  /* 수치로 풀기(4차 룽게 쿠타). field(t) 는 자기장, k 는 γ. 단위는 부르는 쪽이 맞춘다 */
  const solve = (M, field, k, T, n) => {
    let v = M.slice(); const h = T / n, f = (u, t) => cross(u, field(t)).map(x => x * k), go = (u, d, q) => u.map((x, i) => x + d[i] * q);
    for (let i = 0; i < n; i++) { const t = i * h, a = f(v, t), b = f(go(v, a, h / 2), t + h / 2), c = f(go(v, b, h / 2), t + h / 2), d = f(go(v, c, h), t + h); v = v.map((x, j) => x + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); }
    return v;
  };
  /* ── 자리마다 다른 자기장 ── 기울기는 mT/m, 거리는 cm, 결과는 kHz */
  const shift = (grad, cm) => G * grad * cm / 100;              // 42.58 kHz/mT × mT/m × m
  const where = (grad, kHz) => kHz / (G * grad) * 100;
  /* 늘 같은 난수 */
  const roll = (k, j = 0) => { let x = (k * 2654435761 + j * 40503 * 65537 + 1013904223) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const api = {G, H, KB, cross, larmor, torque, side, precess, gap, excess, nut, eff, most, spin, rot, out, tilt, flip, quarter, solve, shift, where, roll};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.X54_06 = api;
})(typeof window === 'object' ? window : globalThis);
