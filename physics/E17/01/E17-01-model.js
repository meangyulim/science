/* E17-01 정류 회로: 다이오드로 교류를 한쪽으로, 스위치로 만드는 AND·OR·NOT. 브라우저(window.E17_01)와 Node 테스트(tests/E17-01-model.test.cjs)에서 같이 쓴다.
   교류는 최고 10 V, 60 Hz. 휴대폰은 100 Ω 저항으로, 다이오드는 켜지면 전압을 하나도 쓰지 않는 이상적인 것으로 셈한다.
   d: 0 다이오드 없음, 1 하나, 2 넷(브리지). C: 축전기(μF) */
(function (root) {
  'use strict';
  const PEAK = 10, HZ = 60, OHM = 100, NEED = 5, N = 720, memo = new Map();
  const src = p => PEAK * Math.sin(2 * Math.PI * p);                                             // p 는 지나간 바퀴
  const wave = (d, C) => {
    const k = `${d}|${Math.round(C)}`; if (memo.has(k)) return memo.get(k);
    const v = [], on = [], dt = 1 / HZ / N, q = d && C > 0 ? Math.exp(-dt / (OHM * C * 1e-6)) : 0; let u = 0;
    for (let i = 0; i < N * 3; i++) {
      const s = src(i / N), r = d === 0 ? s : d === 1 ? Math.max(0, s) : Math.abs(s), hold = u * q, c = d === 0 || (r >= hold && r > 1e-9);
      u = d === 0 ? s : Math.max(r, hold); if (i >= N * 2) { v.push(u); on.push(c); }
    }
    const share = f => v.filter(f).length / N, w = {v, on, avg: v.reduce((a, b) => a + b, 0) / N, rip: Math.max(...v) - Math.min(...v), ch: Math.max(0, share(x => x > NEED) - share(x => x < -NEED)) * 100};
    if (Math.abs(w.avg) < 1e-9) w.avg = 0; if (w.ch < .5) w.ch = 0;
    memo.set(k, w); return w;
  };
  const at = (d, C, p) => { const w = wave(d, C), i = Math.floor(((p % 1) + 1) % 1 * N) % N; return {v: w.v[i], on: w.on[i]}; };
  /* 논리: g 0 AND, 1 OR, 2 NOT(A 만 쓴다) */
  const GATE = ['AND', 'OR', 'NOT'], gate = (g, a, b) => (g === 0 ? a & b : g === 1 ? a | b : 1 - a);
  const add = (a, b) => { const c = gate(0, a, b); return {carry: c, sum: gate(0, gate(1, a, b), gate(2, c))}; };     // 반가산기
  const api = {PEAK, HZ, OHM, NEED, src, wave, at, GATE, gate, add};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E17_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
