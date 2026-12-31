/* G4-03 상대론적 속도 덧셈: 자 · 시계 · 어긋난 시계로 푼 속도 덧셈과 흐르는 물속의 빛. 브라우저(window.G4_03)와 Node 테스트(tests/G4-03-model.test.cjs)에서 같이 쓴다.
   속력 v(우주선), u(우주선에서 본 공)는 빛의 속력을 1 로 잰 값. 이야기 속의 길이는 m, 시간은 μs 이고 빛은 1 μs 에 300 m 를 간다.
   피조 실험(1851)의 값: 관 1.4875 m 를 두 번 지난다, 빛의 파장 526 nm, 물의 속력 7.059 m/s */
(function (root) {
  'use strict';
  const C = 299792458, LU = 300;                                // 빛의 속력 m/s, 이야기 속에서 빛이 1 μs 에 가는 거리(m)
  const gamma = v => 1 / Math.sqrt(1 - v * v);
  const plain = (v, u) => v + u;                                // 그냥 더한 값
  const share = (v, u) => 1 + v * u;                            // 나누는 값: 앞 시계가 어긋난 만큼 더 간 몫
  const add = (v, u) => plain(v, u) / share(v, u);
  /* 우주선 속의 자(길이 L m)를 공이 뒤에서 앞으로 건너는 일을 땅에서 다시 잰다 */
  function story(v, u, L = 240) {
    const g = gamma(v), t1 = L / (LU * u);                      // 우주선의 시계로 건너는 데 걸린 시간
    const len = L / g, lag = v * L / LU;                        // 짧아진 자, 뒤 시계가 0 일 때 앞 시계가 모자란 시간
    const run = t1 + lag, T = run * g;                          // 앞 시계가 간 시간, 느린 시계라 땅에서는 γ 배
    const ship = v * LU * T, D = ship + len;                    // 그동안 우주선이 간 거리, 공이 간 거리
    return {t1, len, lag, run, T, ship, D, rate: D / T, u: D / T / LU};
  }
  /* 가운데에서 번쩍인 빛이 앞뒤 시계를 켜는 때(땅의 시간 μs)와, 뒤 시계가 그동안 앞서 간 시간 */
  function flash(v, L = 240) {
    const half = L / gamma(v) / 2, back = half / (LU * (1 + v)), front = half / (LU * (1 - v));
    return {back, front, gap: (front - back) / gamma(v)};
  }
  /* ── 흐르는 물속의 빛 ── w 물의 속력 m/s, n 굴절률 */
  const TUBE = 1.4875, PASS = 2 * TUBE, WAVE = 526e-9, SEEN = .23, FLOW = 7.059;
  const drag = n => 1 - 1 / (n * n);                            // 물에 실려 가는 몫
  const gain = (w, n) => w * drag(n) / (1 + w / (n * C));       // (c/n + w)/(1 + w/nc) − c/n 를 정리한 것(자릿수를 잃지 않게)
  const late = (dp, dm, n) => PASS * (dp + dm) / ((C / n + dp) * (C / n - dm));   // 거슬러 간 빛이 늦는 시간
  const delay = (w, n) => late(gain(w, n), -gain(-w, n), n);
  const bands = t => t * C / WAVE;                              // 무늬가 밀린 칸 수 = 늦은 시간 ÷ 진동 한 번의 시간
  const shift = (w, n) => bands(delay(w, n));
  const whole = (w, n) => bands(late(w, w, n));                 // 물의 속력이 통째로 더해진다면
  const api = {C, LU, gamma, plain, share, add, story, flash, TUBE, PASS, WAVE, SEEN, FLOW, drag, gain, delay, shift, whole};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
