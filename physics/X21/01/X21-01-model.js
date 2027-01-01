/* X21-01 라플라스 방정식: 네 벽의 전위가 정해진 네모 관의 단면을 9×9 칸으로 나누고, 칸마다 이웃 넷의 평균으로 바꾸기를 되풀이한다.
   브라우저(window.X21_01)와 Node 테스트(tests/X21-01-model.test.cjs)에서 같이 쓴다. 전위는 V, 벽 T 위 · R 오른쪽 · B 아래 · L 왼쪽.
   한 번 번진다 = 체스판처럼 흰 칸을 모두 바꾼 다음 검은 칸을 모두 바꾼다(가우스–자이델). 식이 선형이라 벽 하나 · 전하 · 처음 채운 값의 몫을 따로 풀어 두고 더해 쓴다.
   전하가 있는 칸은 이웃의 평균보다 q 만큼 높다: q = ρh²/4ε₀ (V) */
(function (root) {
  'use strict';
  const N = 9, W = N + 2, MID = (N + 1) / 2, LAST = 80, {abs, max, min, PI, sin, cosh, hypot} = Math;
  const at = (i, j) => j * W + i;                                           // i 오른쪽, j 위쪽
  const edge = (i, j) => i === 0 || j === 0 || i === W - 1 || j === W - 1;
  /* 둘레를 벽의 전위로 채운다. 모서리는 두 벽의 가운데 값 */
  const frame = (w, v = new Float64Array(W * W)) => {
    for (let k = 1; k <= N; k++) { v[at(k, W - 1)] = w.T; v[at(W - 1, k)] = w.R; v[at(k, 0)] = w.B; v[at(0, k)] = w.L; }
    v[at(0, 0)] = (w.L + w.B) / 2; v[at(W - 1, 0)] = (w.R + w.B) / 2; v[at(0, W - 1)] = (w.L + w.T) / 2; v[at(W - 1, W - 1)] = (w.R + w.T) / 2;
    return v;
  };
  const ring = (v, i, j) => (v[at(i - 1, j)] + v[at(i + 1, j)] + v[at(i, j - 1)] + v[at(i, j + 1)]) / 4;   // 이웃 넷의 평균
  const sweep = (v, q) => { for (const c of [0, 1]) for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) if ((i + j) % 2 === c) v[at(i, j)] = ring(v, i, j) + (q ? q[at(i, j)] || 0 : 0); return v; };
  /* 평균에서 가장 크게 벗어난 정도(잔차) */
  const residual = (v, q) => { let r = 0; for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) r = max(r, abs(ring(v, i, j) + (q ? q[at(i, j)] || 0 : 0) - v[at(i, j)])); return r; };
  const film = (v, q) => { const H = [v.slice()]; for (let n = 0; n < LAST; n++) H.push(sweep(v, q).slice()); for (let n = 0; n < 500; n++) sweep(v, q); H.push(v.slice()); return H; };      // 마지막 칸이 다 멈춘 답
  const zero = {T: 0, R: 0, B: 0, L: 0}, src = (i, j) => { const q = new Float64Array(W * W); q[at(i, j)] = 1; return q; };
  const noise = (() => { let s = 20; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) r(); return Array.from({length: W * W}, () => 100 * r()); })();
  const fill = f => { const v = frame(zero); for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) v[at(i, j)] = f === 1 ? noise[at(i, j)] : f === 2 ? 100 : 0; return v; };
  /* 몫마다 미리 풀어 둔 장면: 벽(1 V), 처음 채운 값(V), 칸 (i, j) 의 전하(1 V) */
  const B = {}, base = k => B[k] || (B[k] = typeof k === 'string' ? film(frame({...zero, [k]: 1})) : film(fill(k))), C = {}, charge = (i, j) => C[i + ',' + j] || (C[i + ',' + j] = film(frame(zero), src(i, j)));
  /* n 번 번진 뒤의 칸들. w {T, R, B, L}, f 처음 채우기(0 모두 0 V, 1 뒤죽박죽, 2 모두 100 V), qs [[i, j, q], …]. n = Infinity 면 답 */
  const state = (w, n, f = 0, qs = []) => {
    const v = new Float64Array(W * W), a = n === Infinity ? LAST + 1 : min(LAST, Math.floor(n)), b = n === Infinity ? a : min(LAST, a + 1), u = n === Infinity ? 0 : min(1, n - a);
    const add = (H, k) => { if (k) for (let i = 0; i < v.length; i++) v[i] += k * (H[a][i] + (H[b][i] - H[a][i]) * u); };
    for (const k of ['T', 'R', 'B', 'L']) add(base(k), w[k]);
    if (f) add(base(f), 1);
    for (const [i, j, q] of qs) add(charge(i, j), q);
    return v;
  };
  const mean = w => (w.T + w.R + w.B + w.L) / 4;
  /* 한가운데 칸과, 답에서 가장 크게 벗어난 칸 */
  const pick = (H, n, c = at(MID, MID)) => { const a = min(LAST, Math.floor(n)), b = min(LAST, a + 1); return H[a][c] + (H[b][c] - H[a][c]) * min(1, n - a); };
  const centre = (w, n, f = 0, q = 0) => (w.T + w.R + w.B + w.L) * pick(base('T'), n) + (f ? pick(base(f), n) : 0) + q * pick(charge(MID, MID), n);
  const gap = (w, n, f = 0) => { const a = state(w, n, f), b = state(w, Infinity); let d = 0; for (let i = 0; i < a.length; i++) d = max(d, abs(a[i] - b[i])); return d; };
  /* 칸 사이를 곧게 이은 높이. x, y 는 0..10 */
  const height = (v, x, y) => { const i = max(0, min(W - 2, Math.floor(x))), j = max(0, min(W - 2, Math.floor(y))), a = x - i, b = y - j; return (v[at(i, j)] * (1 - a) + v[at(i + 1, j)] * a) * (1 - b) + (v[at(i, j + 1)] * (1 - a) + v[at(i + 1, j + 1)] * a) * b; };
  /* 가로 a · 세로 1 인 관의 정확한 답(급수). 위아래 벽 1, 양옆 0 */
  const series = (x, y, a = 1, n1 = 41) => { let s = 0; for (let n = 1; n < n1; n += 2) s += 4 / (n * PI) * sin(n * PI * x / a) * cosh(n * PI * (y - .5) / a) / cosh(n * PI / 2 / a); return s; };
  /* 칸들의 기울기대로 밀리며 가만히 있던 전하가 지나는 길(1초에 60번). 자리는 0..10, 부호 s. 벽에 닿으면 멈춘다 */
  const slide = (v, x, y, s, k = .19, T = 6) => { const P = [[x, y]], h = 1 / 120, e = .5; let u = 0, w = 0, go = true; for (let i = 1; i <= T * 120; i++) { if (go) { u -= s * k * (height(v, x + e, y) - height(v, x - e, y)) * h; w -= s * k * (height(v, x, y + e) - height(v, x, y - e)) * h; x += u * h; y += w * h; go = x > .15 && x < 9.85 && y > .15 && y < 9.85; } if (i % 2 === 0) P.push([x, y]); } return P; };
  /* 위 벽만 1, 나머지 0 인 가로 a · 세로 1 관의 한가운데 */
  const long = a => { let s = 0; for (let n = 1; n < 60; n += 2) s += 4 / (n * PI) * sin(n * PI / 2) * .5 / cosh(n * PI / 2 / a); return s; };
  /* 안쪽 칸이 넷뿐인 격자: 위 벽만 V */
  const four = (V, n = 200) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { a = (V + a + b) / 4; b = (a + b) / 4; } return [a, b]; };
  /* 겹친 두 공 껍질 r1, r2 사이: V = A + B/r */
  const shell = (V1, r1, V2, r2) => { const b = (V1 - V2) / (1 / r1 - 1 / r2), a = V1 - b / r1; return {a, b, V: r => a + b / r}; };
  const api = {N, W, MID, LAST, at, edge, frame, ring, sweep, residual, film, state, mean, centre, gap, height, series, slide, long, four, shell, noise, charge, base, zero};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X21_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
