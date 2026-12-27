/* E25-01 레이저: 유도 방출로 늘어나는 광자와 퍼지는 빛을 셈하는 모형. 브라우저(window.E25_01)와 Node 테스트(tests/E25-01-model.test.cjs)에서 같이 쓴다.
   증폭: 원자가 모두 들떠 있으면 한 번 지날 때 두 배, 모두 바닥이면 절반이 된다고 정한 모형이다. 들뜬 원자는 늘리고 바닥 원자는 삼키므로 그 차이가 지수에 들어간다.
   들뜬 원자의 비율은 빛이 늘어도 그대로라고 본다(실제로는 줄어들어 어느 세기에서 멈춘다).
   퍼짐: 레이저 포인터는 처음 지름 3 mm 에 1 m 마다 1 mm 씩(약 1 mrad), 손전등은 처음 지름 4 cm 에 10° 로 퍼진다. 빛의 양은 1 mW 와 1000 mW */
(function (root) {
  'use strict';
  const {PI, min, max, tan, floor} = Math, clamp = (v, a, b) => max(a, min(b, v));
  const gain = f => 2 ** (2 * f / 100 - 1);                                   // f 는 들뜬 원자의 비율(%)
  const count = (f, n) => gain(f) ** n;                                       // 광자 하나가 n 번 지난 뒤
  /* ── 퍼짐 ── */
  const DIST = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];                    // 막대의 칸(m)
  const dist = i => { const k = clamp(floor(i), 0, DIST.length - 2), u = clamp(i, 0, DIST.length - 1) - k; return DIST[k] * (DIST[k + 1] / DIST[k]) ** u; };
  const CONE = 2 * tan(5 * PI / 180), POWER = [1000, 1];                      // 손전등이 1 m 마다 넓어지는 폭(m), 나오는 빛(mW)
  const wide = (src, d) => (src ? .3 + .1 * d : 4 + 100 * CONE * d);          // 지름(cm). src 0 손전등 · 1 레이저
  const onto = (src, d) => { const P = POWER[src] * 1000, A = PI * (wide(src, d) / 2) ** 2; return A > 1 ? P / A : P; };   // 1 cm² 에 닿는 빛(μW)
  /* ── 쓰임새 ── */
  const C = 299792.458, range = t => C * t / 2;                               // 왕복 시간(초) → 거리(km)
  const code = bits => bits.reduce((a, b) => a * 2 + b, 0);
  const letter = n => (/[A-Za-z0-9]/.test(String.fromCharCode(n)) && n < 128 ? String.fromCharCode(n) : '');
  const api = {gain, count, DIST, dist, wide, onto, POWER, C, range, code, letter};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E25_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
