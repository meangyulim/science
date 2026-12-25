/* 공식 지도: 노선 그리기(DOM · SVG). 어디에 놓을지는 nets.js 가 정하고, 여기서는 그 자리에 선과 정거장을 만든다.
   정거장은 진짜 링크다. 그래서 글쇠와 화면 낭독기로도 따라갈 수 있다. 수식은 KaTeX 를 받는 대로 채우고, 자리는 미리 정해져 있어 밀리지 않는다. */
(function (root) {
  'use strict';
  const FN = root.FormulaNets;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  /* ── 수식 ── */
  let job = null;
  const katexReady = () => (root.katex ? Promise.resolve() : job || (job = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = document.getElementById('katexSrc').href;
    s.crossOrigin = 'anonymous';
    s.onload = ok;
    s.onerror = () => { job = null; no(new Error('katex')); };
    document.head.appendChild(s);
  })));
  const tex = (t, display) => { try { return root.katex.renderToString(t, {throwOnError: false, displayMode: !!display, strict: 'ignore', output: 'html'}); } catch (e) { return esc(t); } };
  /** box 안의 [data-tex] 를 수식으로 바꾼다. 많으면 화면이 멈추지 않게 나누어, 먼저 부른 것부터(first 면 맨 앞에) */
  const queue = [];
  let busy = false;
  function fill(box, first) {
    const L = [...box.querySelectorAll('[data-tex]')];
    if (!L.length) return Promise.resolve();
    return katexReady().then(() => new Promise(ok => { queue[first ? 'unshift' : 'push']({L, ok}); if (!busy) { busy = true; work(); } }));
  }
  function work() {
    const t = performance.now();
    while (queue.length) {
      const {L, ok} = queue[0];
      while (L.length && performance.now() - t < 9) { const e = L.shift(), d = e.dataset; if (!e.isConnected || d.tex === undefined) continue; e.innerHTML = tex(d.tex, d.one === undefined); delete d.tex; if (d.fit !== undefined) shrink(e); }
      if (L.length) { requestAnimationFrame(work); return; }
      queue.shift();
      ok();
    }
    busy = false;
  }
  /** 폭을 넘는 수식은 글자를 줄인다 */
  function shrink(e) {
    e.style.fontSize = '';
    const k = e.querySelector('.katex-html');
    if (!k) return;
    const b = [...k.querySelectorAll(':scope>.base')], W = e.clientWidth, w = b.length ? b[b.length - 1].getBoundingClientRect().right - b[0].getBoundingClientRect().left : 0;
    if (w > W && W) e.style.fontSize = Math.max(14, parseFloat(getComputedStyle(e).fontSize) * W / w * .985) + 'px';
  }

  /* 유니코드 위 · 아래 첨자를 진짜 첨자로. 숫자와 단위는 줄이 바뀌어도 떨어지지 않게 */
  const raise = t => esc(t).replace(/(\d) (?=[A-Za-z°Ω%])/g, '$1\u00a0')
    .replace(/[⁰¹²³⁴-⁹⁻⁺]*[⁰⁴-⁹⁻⁺][⁰¹²³⁴-⁹⁻⁺]*/g, q => `<sup>${[...q].map(c => '0123456789−+'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺'.indexOf(c)]).join('')}</sup>`)
    .replace(/[₀-₉]+/g, q => `<sub>${[...q].map(c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join('')}</sub>`);

  /* ── 노선 하나 ── */
  const NS = 'http://www.w3.org/2000/svg';
  /** 두 선이 엇갈리는 곳: 위에 그린 선 Q 를 따라 잰 거리와, 흰 틈의 반 길이. 같은 역으로 모이는 곳 가까이는 세지 않는다 */
  function crossings(P, Q, meet) {
    const out = [];
    let s = 0;
    for (let j = 1; j < Q.length; j++) {
      const [cx, cy] = Q[j - 1], dx = Q[j][0] - cx, dy = Q[j][1] - cy, l = Math.hypot(dx, dy);
      for (let i = 1; l && i < P.length; i++) {
        const [ax, ay] = P[i - 1], bx = P[i][0] - ax, by = P[i][1] - ay, k = bx * dy - by * dx, m = Math.hypot(bx, by);
        if (!m || Math.abs(k) < 1e-6) continue;
        const t = ((cx - ax) * dy - (cy - ay) * dx) / k, u = ((cx - ax) * by - (cy - ay) * bx) / k;
        if (t < 0 || t > 1 || u < 0 || u >= 1) continue;
        const x = cx + dx * u, y = cy + dy * u, sin = Math.abs(k) / m / l;
        if (sin > .12 && !meet.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 20 + 6 / sin)) out.push([s + l * u, Math.min(34, 8 / sin + 3)]);
      }
      s += l;
    }
    return out;
  }
  /**
   * L = wide() 또는 tall() 의 결과. o.hue(id) → [진한 글자색, 선 색], o.node(id) → 공식, o.href(id), o.down(위 → 아래인가), o.each(선마다 점을 따로)
   * 돌려주는 요소에는 net 이 붙는다: {L, el: {id: 정거장}, line: [{a, b, p(선), f(점)}]}
   */
  function draw(L, o) {
    const box = document.createElement('div'), el = {}, by = new Map(), line = [];
    box.className = 'nt' + (o.down ? ' down' : '');
    box.style.width = Math.ceil(L.w) + 'px';
    box.style.height = Math.ceil(L.h) + 'px';
    for (const l of L.lines) { if (!by.has(l.a)) by.set(l.a, []); by.get(l.a).push(l); }
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', Math.ceil(L.w));
    svg.setAttribute('height', Math.ceil(L.h));
    svg.setAttribute('aria-hidden', 'true');
    const path = (cls, d, to) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); p.setAttribute('d', d); (to || svg).appendChild(p); return p; };
    /* 한 공식에서 나온 선들을 한 묶음으로. 다른 묶음을 가로지르는 곳에는 흰 틈을 두어 어느 선이 이어지는지 보이게 한다 */
    const groups = [...by].sort((p, q) => L.at[p[0]].y - L.at[q[0]].y || L.at[p[0]].x - L.at[q[0]].x), under = [];
    for (const [a, ls] of groups) {
      const g = document.createElementNS(NS, 'g');
      g.style.setProperty('--c', o.hue(a)[1]);
      if (L.at[a].kind === 'via') g.setAttribute('class', 'via');
      for (const l of ls) for (const m of under) for (const [s, h] of crossings(m.pts, l.pts, l.b === m.b ? [L.at[l.a], L.at[l.b]] : [L.at[l.a]])) path('cs', l.d, g).style.strokeDasharray = `0 ${Math.max(0, s - h).toFixed(1)} ${(2 * h).toFixed(1)} 9999`;
      for (const l of ls) line.push({a: l.a, b: l.b, d: l.d, p: path('ln', l.d, g)});
      under.push(...ls);
      svg.appendChild(g);
    }
    if (o.each) for (const l of line) l.f = path('fl', l.d); else if (line.length) box.flow = path('fl', line.map(l => l.d).join(''));
    box.appendChild(svg);
    for (const id of L.order || Object.keys(L.at).sort((p, q) => L.at[p].x - L.at[q].x || L.at[p].y - L.at[q].y)) {
      const s = L.at[id], t = s.tag, b = s.box, x = Math.min(s.x - s.r, b.x), top = Math.min(s.y - s.r, b.y), high = Math.max(s.y + s.r, b.y + b.h) - top, pad = Math.max(0, 44 - high), y = top - (o.down ? pad / 2 : 0), a = document.createElement(o.href(id) ? 'a' : 'button'), c = o.hue(id);
      a.className = 'sn ' + s.kind + (/^(end|self)$/.test(s.kind) && o.node(id).role === 'basis' ? ' basis' : '');
      if (o.href(id)) a.href = o.href(id); else a.type = 'button';
      a.dataset.id = FN.baseId(id);
      a.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(44, s.x + s.r - x, b.x + b.w - x)}px;height:${high + pad}px;--c:${c[1]};--d:${c[0]}`;
      const role = / basis/.test(a.className) ? '<span class="sr">출발점</span>' : '';
      a.innerHTML = `<i style="left:${s.x - s.r - x}px;top:${s.y - s.r - y}px;width:${2 * s.r}px;height:${2 * s.r}px"></i><span class="tg" style="left:${b.x - x}px;top:${b.y - y}px;font-size:${t.st.fs}px;line-height:${t.st.lh}px">${role}${t.name.map(esc).join('<br>')}${t.f ? forms(o.node(id), t.f) : ''}</span>`;
      el[id] = a;
      box.appendChild(a);
    }
    box.net = {L, el, line};
    return box;
  }
  const forms = (n, f) => FN.pieces(n.tex)[f.o].map((p, i) => `<span class="fx" style="height:${f.hs[i]}px;font-size:${f.em}px" data-tex="${esc(p)}"></span>`).join('');

  root.FormulaView = {draw, forms, fill, tex, raise, esc, shrink, katexReady};
})(self);
