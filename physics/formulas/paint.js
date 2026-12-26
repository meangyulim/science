/* 공식 지도 — 그리기(캔버스). 무엇을 어디에 둘지는 map.js 가 정하고, 여기서는 받은 대로 그리기만 한다.
   수식은 KaTeX 를 돌리지 않는다. build-glyphs.cjs 가 재어 둔 글자 자리(data/*.glyphs.json)를 KaTeX 글꼴로 찍는다.
   어느 배율에서나 수식이 보인다: 멀리(cell) = 색칠한 칸에 수식만 크게 → 중간(mid) = 이름 한 줄 + 수식 → 가까이(full) = 역할 · 이름 · 수식
   겹(아래 → 위):  back  지도 전체를 작게 한 장 — 아직 못 그린 곳에 비친다
                    tiles 512px 조각들 — 한 번 그린 조각은 옮기고 늘이기만 하고(CSS transform), 새로 드러난 조각만 그린다. 배율이 멎으면 그 배율로 새 벌을 만든다
                    stage 배치가 바뀌는 동안만 쓰는 화면 크기 한 장(카드 그림 sprite 를 옮겨 붙인다)
                    over  마우스를 올린 공식의 테두리·선 · tip 크게 보기 · 붙어 있는 분야 이름(DOM)
   그래서 끌거나 확대하는 동안에는 거의 그리지 않는다 → 그래픽이 약해도 부드럽다. */
(function (root) {
  'use strict';
  const U = 32;                               // 수식 1em 을 이 크기로 놓고 배율만 바꾼다(글꼴 지정 횟수를 줄인다)
  const KR = '"Noto Sans KR",system-ui,sans-serif';
  const MODE = k => k < .3 ? 'cell' : k < .6 ? 'mid' : 'full';
  const rgb = c => { c = c.trim(); if (c[0] === '#') { if (c.length === 4) c = '#' + [...c.slice(1)].map(x => x + x).join(''); return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); } return c.match(/[\d.]+/g).slice(0, 3).map(Number); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v * t + y[i] * (1 - t))).join(',')})`; };
  const alpha = (a, t) => `rgba(${rgb(a).join(',')},${t})`;

  const TONES = ['mech', 'heat', 'em', 'wave', 'modern'];      // 분야 색(labs.json 의 fields 와 같다)
  const TS = 512, MAX_TILES = 40;              // 조각 크기(css px)와 들고 있을 조각 수

  function create(host) {
    const el = (tag, cls) => { const e = document.createElement(tag); e.className = cls; host.appendChild(e); return e; };
    const back = el('canvas', 'l-back'), bed = el('div', 'l-bed'), stage = el('canvas', 'l-stage'), over = el('canvas', 'l-over'), sticks = el('div', 'l-sticks'), tipCv = el('canvas', 'l-tip');
    back.hidden = stage.hidden = over.hidden = tipCv.hidden = true;
    const items = new Map();
    let T = null, dpr = 1, W = 0, H = 0, tipId = null, ver = 0;       // ver = 장면 번호. 바뀌면 조각을 새로 그린다

    /** 카드 그림 파일 하나를 더한다 */
    function add(file) {
      const fonts = file.fonts.map(f => { const [st, fam] = f.split('|'); return [st, `"${fam}"${fam[0] === 'N' ? '' : ',serif'}`]; }), paths = file.paths.map(d => new Path2D(d)), memo = new Map();
      const font = (i, z) => { const k = i + '|' + z; let v = memo.get(k); if (!v) { v = `${fonts[i][0]}${(z * U).toFixed(2)}px ${fonts[i][1]}`; memo.set(k, v); } return v; };
      for (const id in file.items) {
        const it = file.items[id];
        items.set(id, {w: it.w, h: it.h, n: it.n, s: it.s, tw: it.tw, th: it.th, r: it.r, t: it.t.map(g => [font(g[0], g[1]), g[2] * U, g[3] * U, g[4]]), p: it.p.map(q => [paths[q[0]]].concat(q.slice(1)))});
      }
    }
    const ruler = document.createElement('canvas').getContext('2d');
    /** 글자 폭(css px). 배치할 때 이름표·제목의 폭을 재는 데 쓴다 */
    const textW = (t, px, wt) => { ruler.font = `${wt || 600} ${px}px ${KR}`; return ruler.measureText(t).width; };
    /** 쓰는 글꼴을 모두 부른다(수식 글꼴 + 이름에 나오는 한글) */
    function loadFonts(file, text) {
      const jobs = file.fonts.map(f => { const [st, fam] = f.split('|'); return document.fonts.load(`${st}20px "${fam}"`, fam[0] === 'N' ? text : 'x'); });
      for (const w of ['400', '600', '700']) jobs.push(document.fonts.load(`${w} 20px "Noto Sans KR"`, text));
      return Promise.all(jobs.map(j => j.catch(() => {}))).then(() => { sprites.clear(); spritePx = 0; ver++; });
    }
    function theme() {
      const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
      const paper = v('--paper'), ink = v('--ink'), muted = v('--muted'), dark = rgb(paper)[0] < 100, u = {};
      // 분야 색 네 단계(진한 글자 · 본색 · 옅은 바탕 · 아주 옅은 바탕). none = 색 없음(과목 이름, 분야별의 큰 상자)
      for (const t of TONES) { const c = v('--' + t), d = v(`--${t}-ink`); u[t] = {c, ink: d, pale: v(`--${t}-pale`), wash: v(`--${t}-wash`), soft: v(`--${t}-wash`), line: alpha(c, .5), solid: dark ? c : d, on: dark ? '#0c1118' : '#ffffff'}; }
      u.none = {c: ink, ink, pale: mix(ink, paper, .12), wash: mix(ink, paper, .035), soft: mix(ink, v('--map-bg'), .035), line: alpha(muted, .4), solid: ink, on: paper};
      T = {paper, ink, ink2: v('--ink-2'), muted, line: v('--line'), bg: v('--map-bg'), from: v('--from'), to: v('--to'), dark, u, band: mix(ink, paper, .05), deep: mix(ink, paper, .025)};
      sprites.clear(); spritePx = 0; ver++; tipId = null;
    }
    function resize(w, h) {
      const q = Math.min(2, root.devicePixelRatio || 1); W = w; H = h;
      if (q !== dpr) { dpr = q; ver++; }
      over.hidden = true;
    }

    // ───────── 수식 · 카드 ─────────
    /** 수식을 (x, y) 왼쪽 위에 1em = s 로. 좌표는 세계, K·X·Y 는 세계 → 화소 */
    function tex(c, it, x, y, s, color, K, X, Y) {
      const q = K * s / U, tx = X + x * K, ty = Y + y * K;
      c.setTransform(q, 0, 0, q, tx, ty);
      c.fillStyle = color; c.textAlign = 'left';
      let f = '';
      for (const g of it.t) { if (g[0] !== f) c.font = f = g[0]; c.fillText(g[3], g[1], g[2]); }
      const e = K * s;
      if (it.r.length) { c.setTransform(1, 0, 0, 1, 0, 0); for (const r of it.r) c.fillRect(tx + r[0] * e, ty + r[1] * e, r[2] * e, Math.max(r[3] * e, .7)); }
      for (const p of it.p) {
        c.save(); c.setTransform(e, 0, 0, e, tx, ty); c.beginPath(); c.rect(p[1], p[2], p[3], p[4]); c.clip();
        c.setTransform(e * p[5], 0, 0, e * p[6], tx + p[7] * e, ty + p[8] * e); c.fill(p[0]); c.restore();
      }
    }
    const ROLE = {basis: '출발점', derived: '유도', applied: '응용'};
    /** 정거장: 출발점 = 채운 동그라미, 유도 = 고리, 응용 = 점선 고리(첫 화면의 「공식의 길」과 같다) */
    function stop(c, x, y, u, role) {
      c.beginPath(); c.arc(x, y, role === 'basis' ? 5.4 : 4.3, 0, 7);
      if (role === 'basis') { c.fillStyle = u.c; c.fill(); return; }
      c.strokeStyle = u.c; c.lineWidth = role === 'applied' ? 1.7 : 2.6; if (role === 'applied') c.setLineDash([2.6, 2.1]);
      c.stroke(); c.setLineDash([]);
    }
    /** 카드 하나. b = {x, y, w, h}(세계). 색 = 분야, 모양 = 역할(출발점은 옅게 칠하고 테두리를 진하게, 응용은 점선) */
    function card(c, d, b, mode, K, X, Y) {
      const it = d.it, n = d.n, u = T.u[d.c], basis = n.role === 'basis', applied = n.role === 'applied';
      c.setTransform(K, 0, 0, K, X, Y);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      if (mode === 'cell') {
        c.fillStyle = basis ? u.solid : applied ? u.wash : u.pale;
        c.beginPath(); c.roundRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 20); c.fill();
        if (applied) { c.strokeStyle = u.line; c.lineWidth = Math.max(1.5, 1 / K); c.stroke(); }
        const s = Math.min((b.w - 30) / it.tw, (b.h - 26) / it.th, 40);
        tex(c, it, b.x + (b.w - it.tw * s) / 2, b.y + (b.h - it.th * s) / 2, s, basis ? u.on : u.ink, K, X, Y);
        return;
      }
      c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 14);
      c.fillStyle = basis ? u.wash : T.paper; c.fill();
      c.lineWidth = Math.max(basis ? 2 : 1.5, 1 / K); c.strokeStyle = basis ? u.c : applied ? u.line : T.line;
      if (applied) c.setLineDash([6, 4]);
      c.stroke(); c.setLineDash([]);
      if (!basis) {                                  // 왼쪽 색 띠 = 분야 색
        c.fillStyle = applied ? alpha(u.c, .35) : u.c;
        c.beginPath(); c.roundRect(b.x, b.y + 12, 4, b.h - 24, [0, 4, 4, 0]); c.fill();
      }
      if (mode === 'mid') {
        let fs = 23; c.font = `600 ${fs}px ${KR}`;
        const nm = n.name, tw = c.measureText(nm).width, max = b.w - 24;
        if (tw > max) { fs = Math.max(13, fs * max / tw); c.font = `600 ${fs}px ${KR}`; }
        c.fillStyle = T.ink; c.textAlign = 'center'; c.fillText(nm, b.x + b.w / 2, b.y + 10 + fs * .86, max);
        const y0 = b.y + 16 + fs * 1.05, room = b.y + b.h - 8 - y0, s = Math.min((b.w - 24) / it.tw, room / it.th, 30);
        tex(c, it, b.x + (b.w - it.tw * s) / 2, y0 + (room - it.th * s) / 2, s, T.ink, K, X, Y);
        return;
      }
      // full
      stop(c, b.x + 20.5, b.y + 18.7, u, n.role);
      c.font = `600 12px ${KR}`; c.fillStyle = basis ? u.ink : T.muted;
      c.fillText(basis ? `출발점 · ${n.basis.type}` : ROLE[n.role], b.x + 31, b.y + 23);
      if (d.tag) { c.fillStyle = d.sub ? T.ink2 : T.muted; c.fillText(d.tag, b.x + b.w - 14 - c.measureText(d.tag).width, b.y + 23); }   // 귀퉁이: 과목 이름(d.sub) 또는 심화 · 기출
      c.font = `600 14.5px ${KR}`; c.fillStyle = T.ink;
      let y = b.y + 45;
      for (const ln of it.n) { c.fillText(ln, b.x + 15, y); y += 19.5; }
      const y0 = b.y + 31 + it.n.length * 19.5 + 4, room = b.y + b.h - 9 - y0, s = Math.min(it.s, room / it.th);
      tex(c, it, b.x + (b.w - it.tw * s) / 2, y0 + (room - it.th * s) / 2, s, T.ink, K, X, Y);
    }

    // 움직일 때 쓰는 카드 그림. 배율을 √2 칸으로 끊어 두고 옮겨 붙인다
    const sprites = new Map();
    let spritePx = 0, until = 0;               // until = 이번 프레임에 그림을 더 만들어도 되는 때
    function sprite(d, mode, K) {
      const j = Math.round(Math.log2(K) * 2), key = d.n.id + '|' + mode + '|' + j + '|' + d.c + d.tag + (d.w | 0) + 'x' + (d.h | 0);
      let s = sprites.get(key);
      if (s) { sprites.delete(key); sprites.set(key, s); return s; }
      if (performance.now() > until) return null;
      const q = Math.pow(2, j / 2), cv = document.createElement('canvas');
      cv.width = Math.ceil(d.w * q) + 2; cv.height = Math.ceil(d.h * q) + 2;
      card(cv.getContext('2d'), d, {x: 0, y: 0, w: d.w, h: d.h}, mode, q, 1, 1);
      s = {cv, q}; sprites.set(key, s); spritePx += cv.width * cv.height;
      for (const [k0, v0] of sprites) { if (spritePx < 14e6) break; sprites.delete(k0); spritePx -= v0.cv.width * v0.cv.height; v0.cv.width = 0; }
      return s;
    }

    // ───────── 이름표 ─────────
    const fit = (c, text, wt, fs, max, min) => { c.font = `${wt} ${fs}px ${KR}`; const w = c.measureText(text).width; if (w > max) { fs = Math.max(min, fs * max / w); c.font = `${wt} ${fs}px ${KR}`; } return fs; };
    function label(c, r, k) {
      const u = r.c === undefined ? null : T.u[r.c];
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      if (r.kind === 'subject') {
        const fs = Math.min(150, Math.max(58, 17 / k)); fit(c, r.text, 700, fs, r.w, 40);
        c.fillStyle = u ? u.ink : T.ink; c.fillText(r.text, r.x, r.y);
        const w = c.measureText(r.text).width; c.font = `400 ${Math.min(fs * .5, 60)}px ${KR}`; c.fillStyle = T.muted; c.fillText(r.sub, r.x + w + 20, r.y, Math.max(1, r.w - w - 20));
      } else if (r.kind === 'big') {
        const fs = fit(c, r.text, 700, Math.min(92, Math.max(42, 14 / k)), r.w - 80, 24);
        c.fillStyle = u.ink; c.fillText(r.text, r.x + 40, r.y + 78 + fs * .34);
      } else if (r.kind === 'unit') {
        const fs = fit(c, r.text, 700, Math.min(44, Math.max(25, 10 / k)), r.w - 52, 15);
        c.fillStyle = T.ink; c.fillText(r.text, r.x + 26, r.y + 32 + fs * .36);
        if (k > .3) { c.font = `600 15px ${KR}`; c.fillStyle = u.ink; c.fillText(r.sub, r.x + 26, r.y + 66, r.w - 52); }
      } else if (r.kind === 'group') {
        const fs = fit(c, r.text, 700, Math.min(140, Math.max(44, 16 / k)), r.w, 30);
        c.fillStyle = T.ink; c.fillText(r.text, r.x, r.y);
      } else if (r.kind === 'lane') {
        const want = Math.min(76, Math.max(28, 13 / k)), fs = fit(c, r.text, 700, want, r.w - 44, want * .8);
        c.fillStyle = T.ink; c.textAlign = 'center';
        const cx = r.x + r.w / 2;
        if (c.measureText(r.text).width > r.w - 30) {          // 좁은 레인: 두 줄
          const i = r.text.indexOf(' ', Math.max(1, Math.floor(r.text.length / 2) - 2)), a = i > 0 ? r.text.slice(0, i) : r.text, b = i > 0 ? r.text.slice(i + 1) : '';
          c.fillText(a, cx, r.y + 14 + fs * .9, r.w - 16); if (b) c.fillText(b, cx, r.y + 14 + fs * 2, r.w - 16);
        } else {
          c.fillText(r.text, cx, r.y + 22 + fs * .86);
          if (k > .45) { c.font = `400 15px ${KR}`; c.fillStyle = T.muted; wrap(c, r.sub, r.w - 50, 2).forEach((t, i) => c.fillText(t, cx, r.y + 34 + fs + 18 + i * 21)); }
        }
      } else if (r.kind === 'sec') {
        if (k < .16 && !r.strong) return;
        const fs = Math.min(r.strong ? 60 : 34, Math.max(20, (r.strong ? 11 : 9.5) / k)); c.font = `700 ${fs}px ${KR}`;
        const w = c.measureText(r.text).width + fs * 1.3, h = fs * 1.5;
        c.fillStyle = r.strong ? u.solid : T.paper; c.strokeStyle = r.strong ? u.solid : u.line; c.lineWidth = Math.max(1.5, 1 / k);
        c.beginPath(); c.roundRect(r.x + 14, r.y - h / 2, w, h, h / 2); c.fill(); c.stroke();
        c.fillStyle = r.strong ? u.on : u.ink; c.fillText(r.text, r.x + 14 + fs * .65, r.y + fs * .36);
      } else if (r.kind === 'title') {                // 과목 하나: 맨 위 과목 이름
        const fs = Math.min(64, Math.max(36, 15 / k)); c.font = `700 ${fs}px ${KR}`; c.fillStyle = u.ink; c.fillText(r.text, r.x + 6, r.y + 58);
        const w = c.measureText(r.text).width, f2 = Math.min(30, Math.max(14.5, 9 / k)); c.font = `400 ${f2}px ${KR}`; c.fillStyle = T.muted;
        const two = r.w < 560, y1 = r.y + (two ? 101 : 78);           // 좁으면 설명을 다음 줄에
        if (two) c.fillText(r.sub, r.x + 7, r.y + 83, r.w - 12); else c.fillText(r.sub, r.x + w + 22, r.y + 57, r.w - w - 28);
        if (k > .45) {                              // 둥근 이름표가 무엇인지 한 줄로
          c.beginPath(); c.roundRect(r.x + 7, y1, 20, 13, 7); c.fillStyle = u.wash; c.fill(); c.strokeStyle = u.line; c.lineWidth = 1.2; c.stroke();
          c.font = `400 13px ${KR}`; c.fillStyle = T.muted; c.fillText(r.tip, r.x + 34, y1 + 11, r.w - 44);
        }
      } else if (r.kind === 'area') {                 // 영역
        const fs = Math.min(52, Math.max(22, 12 / k)); c.fillStyle = u.c; c.beginPath(); c.roundRect(r.x + 16, r.y + 21, 5, 24, 3); c.fill();
        fit(c, r.text, 700, fs, r.w - 130, 16); c.fillStyle = T.ink; c.fillText(r.text, r.x + 31, r.y + 33 + fs * .36);
        if (k > .45) { c.font = `400 13.5px ${KR}`; c.fillStyle = T.muted; c.fillText(r.sub, r.x + r.w - 18 - c.measureText(r.sub).width, r.y + 38); }
      } else if (r.kind === 'std') {                  // 성취기준
        const fs = fit(c, r.text, 700, Math.min(34, Math.max(18, 10 / k)), r.w - 36, 12); c.fillStyle = T.ink; c.fillText(r.text, r.x + 18, r.y + 25 + fs * .36);
        if (k > .45) { c.font = `600 12.5px ${KR}`; c.fillStyle = u.ink; c.fillText(r.sub, r.x + 18, r.y + 54, r.w - 36); }
      } else if (r.kind === 'ref') {                  // 상자 밖에서 온 공식의 이름표
        c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, r.h / 2); c.fillStyle = u.wash; c.fill(); c.strokeStyle = u.line; c.lineWidth = Math.max(1.2, 1 / k); c.stroke();
        c.fillStyle = u.c; c.beginPath(); c.arc(r.x + 14, r.y + r.h / 2, 3.6, 0, 7); c.fill();
        if (k > .4) { c.font = `600 12.5px ${KR}`; c.fillStyle = T.ink2; c.fillText(r.text, r.x + 23, r.y + r.h / 2 + 4.5, r.w - 33); }
      } else if (r.kind === 'note') {
        c.font = `400 14px ${KR}`; c.fillStyle = T.muted; wrap(c, r.text, r.w, 6).forEach((t, i) => c.fillText(t, r.x, r.y + 15 + i * 22, r.w));
      } else if (r.kind === 'head') {
        const fs = 24; c.font = `700 ${fs}px ${KR}`; c.fillStyle = T.ink; c.fillText(r.text, r.x + 14, r.y + 38);
        const w = c.measureText(r.text).width; c.fillStyle = u.c; c.beginPath(); c.roundRect(r.x, r.y + 17, 5, 25, 3); c.fill();
        c.font = `400 14px ${KR}`; c.fillStyle = T.muted; const room = r.w - w - 32; if (room > 120) c.fillText(clip(c, r.sub, room), r.x + w + 30, r.y + 37);
      }
    }
    /** 폭을 넘는 글은 … 로 자른다 */
    function clip(c, text, max) {
      if (c.measureText(text).width <= max) return text;
      let n = text.length; while (n > 1 && c.measureText(text.slice(0, n) + '…').width > max) n--;
      return text.slice(0, n).replace(/[\s·,]+$/, '') + '…';
    }
    function wrap(c, text, max, lines) {
      const out = []; let cur = '';
      for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width <= max || !cur) cur = t; else { out.push(cur); cur = w; } }
      out.push(cur);
      if (out.length > lines) { out.length = lines; out[lines - 1] += ' …'; }
      return out;
    }

    // ───────── 한 장면 ─────────
    /** 삼차 곡선 p 를 길이에 맞춰 토막 낸다 → [[x0,y0,x1,y1,x2,y2,x3,y3, 왼,위,오른,아래]…]. 조각에 걸리는 토막만 그리면 긴 선이 많아도 싸다 */
    function chop(p, w, h) {
      const n = Math.max(1, Math.min(16, Math.ceil((w + h) / 260))), out = [];
      let [ax, ay, bx, by, cx, cy, dx, dy] = p;
      for (let i = n; i >= 1; i--) {
        const t = 1 / i, m = (u, v) => u + (v - u) * t;
        const abx = m(ax, bx), aby = m(ay, by), bcx = m(bx, cx), bcy = m(by, cy), cdx = m(cx, dx), cdy = m(cy, dy), px = m(abx, bcx), py = m(aby, bcy), qx = m(bcx, cdx), qy = m(bcy, cdy), ex = m(px, qx), ey = m(py, qy);
        out.push([ax, ay, abx, aby, px, py, ex, ey, Math.min(ax, abx, px, ex), Math.min(ay, aby, py, ey), Math.max(ax, abx, px, ex), Math.max(ay, aby, py, ey)]);
        ax = ex; ay = ey; bx = qx; by = qy; cx = cdx; cy = cdy;
      }
      return out;
    }
    const head = (c, p) => { const x = p[p.length - 2], y = p[p.length - 1]; c.moveTo(x - 5, y - 10); c.lineTo(x + 5, y - 10); c.lineTo(x, y); c.closePath(); };
    /** 선 묶음을 한 번에: 색·굵기·투명도 → 선 → 화살촉. box = [왼, 위, 오른, 아래](세계)에 걸리는 토막만 */
    function lines(c, es, col, a, w, dash, tip, box) {
      if (!es.length) return;
      c.globalAlpha = a; c.strokeStyle = c.fillStyle = col; c.lineWidth = w;
      if (dash) c.setLineDash(dash);
      for (const e of es) {
        let pen = false, any = false;
        for (const s of e.s) {
          if (box && (s[8] > box[2] || s[10] < box[0] || s[9] > box[3] || s[11] < box[1])) { pen = false; continue; }
          if (!any) { c.beginPath(); any = true; }
          if (!pen) c.moveTo(s[0], s[1]);
          c.bezierCurveTo(s[2], s[3], s[4], s[5], s[6], s[7]); pen = true;
        }
        if (any) c.stroke();                   // 하나씩 긋는 편이 한꺼번에 긋기보다 빠르다(겹친 곳 계산이 없다)
      }
      if (dash) c.setLineDash([]);
      if (tip) { c.beginPath(); for (const e of es) { const n = e.p.length, x = e.p[n - 2], y = e.p[n - 1]; if (!box || (x > box[0] && x < box[2] && y > box[1] && y - 12 < box[3])) head(c, e.p); } c.fill(); }
    }
    /** 화면(w × h css px, 화소 배율 q)에 view 로 S 를 그린다. how = {mode, sprites}
        S = {regions:[{a, boxes, labels}], edges:[{t:'base'|'cross'|'ref'|'in'|'out', p:[x0,y0,제어점 6개], s:[토막…], x,y,w,h}], nodes, marks:[고른 공식과 이어지는 이름표], sel, cur, sheet} */
    function render(c, w, h, q, view, S, how) {
      const k = view.k, K = k * q, X = view.x * q, Y = view.y * q, x0 = -view.x / k, y0 = -view.y / k, x1 = x0 + w / k, y1 = y0 + h / k, m = 8 / k;
      const seen = b => b.x < x1 + m && b.x + b.w > x0 - m && b.y < y1 + m && b.y + b.h > y0 - m;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.setLineDash([]); c.fillStyle = T.bg; c.fillRect(0, 0, Math.ceil(w * q), Math.ceil(h * q));
      c.setTransform(K, 0, 0, K, X, Y);
      for (const R of S.regions) {
        if (R.a <= 0) continue;
        c.globalAlpha = R.a;
        for (const b of R.boxes) {
          if (!seen(b)) continue;
          c.beginPath(); if (b.r) c.roundRect(b.x, b.y, b.w, b.h, b.r); else c.rect(b.x, b.y, b.w, b.h);
          const u = T.u[b.c];
          if (b.fill) { c.fillStyle = b.fill === 'paper' ? T.paper : b.fill === 'basis' ? T.band : b.fill === 'later' ? T.deep : u[b.fill]; c.fill(); }
          if (b.line) { c.strokeStyle = u.line; c.lineWidth = Math.max(1.5, 1 / k); c.stroke(); }
          if (b.dash) { c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + b.w, b.y); c.strokeStyle = u.line; c.lineWidth = Math.max(2, 1 / k); c.setLineDash([9, 7]); c.stroke(); c.setLineDash([]); }
        }
      }
      const sel = S.sel, far = k < .3;
      if (S.edges) {
        const g = {base: [], cross: [], ref: [], in: [], out: []}; for (const e of S.edges) if (seen(e)) g[e.t].push(e);
        const dim = sel ? .3 : 1, box = [x0 - m, y0 - m, x1 + m, y1 + m];
        lines(c, g.base, T.ink2, (far ? .2 : .42) * dim, (far ? 1 : 1.3) / k, null, !far, box);
        lines(c, g.cross, T.ink2, (far ? .09 : .22) * dim, 1.1 / k, far ? null : [5 / k, 6 / k], !far, box);
        lines(c, g.ref, T.ink2, .24 * dim, 1.1 / k, far ? null : [4 / k, 5 / k], false, box);      // 이름표에서 나오는 선은 화살촉 없이
        lines(c, g.in, T.from, 1, 2.6 / k, null, true, box); lines(c, g.out, T.to, 1, 2.6 / k, null, true, box);
      }
      const mode = how && how.mode || (S.sheet ? 'full' : MODE(k));
      let missed = 0;
      for (const d of S.nodes) {
        if (d.a <= .01 || !seen(d)) continue;
        const id = d.n.id, on = !sel || S.sheet || sel.on.has(id);
        c.globalAlpha = d.a * (on ? 1 : mode === 'cell' ? .34 : .36);
        if (how && how.sprites) {
          const s = sprite(d, mode, K);
          c.setTransform(1, 0, 0, 1, 0, 0);
          if (s) c.drawImage(s.cv, X + d.x * K - K / s.q, Y + d.y * K - K / s.q, s.cv.width * K / s.q, s.cv.height * K / s.q);
          else { missed++; c.setTransform(K, 0, 0, K, X, Y); c.fillStyle = mode === 'cell' ? (d.n.role === 'basis' ? T.u[d.c].solid : d.n.role === 'applied' ? T.u[d.c].wash : T.u[d.c].pale) : T.paper; c.fillRect(d.x + 2, d.y + 2, d.w - 4, d.h - 4); }
        } else card(c, d, d, mode, K, X, Y);
        if (sel) {
          const col = id === S.cur || sel.anc.has(id) ? T.from : sel.kids.has(id) ? T.to : null;
          if (col) { c.setTransform(K, 0, 0, K, X, Y); c.globalAlpha = d.a; ring(c, d, col, id === S.cur, mode, k); }
        }
      }
      c.setTransform(K, 0, 0, K, X, Y);      // 이름표는 카드 위에
      for (const R of S.regions) { if (R.a <= 0) continue; c.globalAlpha = R.a; for (const r of R.labels) if (r.x < x1 && r.x + r.w > x0 && r.y - 200 < y1 && r.y + 200 > y0) label(c, r, k); }
      c.globalAlpha = 1;
      for (const b of S.marks || []) if (seen(b)) { c.strokeStyle = b.t === 'in' ? T.from : T.to; c.lineWidth = Math.max(2, 1.6 / k); c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, b.h / 2); c.stroke(); }
      return missed;
    }
    function ring(c, d, col, cur, mode, k) {
      const o = cur ? Math.max(4, 3 / k) : 0;
      c.strokeStyle = col; c.lineWidth = Math.max(cur ? 3.5 : 2, (cur ? 3 : 1.6) / k);
      c.beginPath(); c.roundRect(d.x - o, d.y - o, d.w + 2 * o, d.h + 2 * o, (mode === 'cell' ? 20 : 14) + o); c.stroke();
    }

    // ───────── 겹 ─────────
    let S = null, sets = [], pool = [], backV = null, backVer = -1, stageV = null, kSeen = 0, kAt = 0, last = 0;
    // 조각에 그림 넘기기: 뒤에서 그린 그림을 통째로 넘겨받는 캔버스(bitmaprenderer)를 쓴다.
    // 보통 2d 캔버스는 그래픽 가속이 없는 기기에서 옮기기만 해도 프레임마다 화소를 복사해 스무 배쯤 느리다. 못 쓰는 브라우저는 보통 캔버스로
    let ink = null;
    function inkOf() {
      if (ink) return ink;
      ink = {bmp: false};
      try {
        const o = new OffscreenCanvas(8, 8), a = o.getContext('2d', {alpha: false}), b = document.createElement('canvas').getContext('2d'), f = `600 20px ${KR}`, g = '20px KaTeX_Math';
        const same = [f, g].every(q => { a.font = b.font = q; return Math.abs(a.measureText('가속도 mgh').width - b.measureText('가속도 mgh').width) < .01; });
        if (same && o.transferToImageBitmap && root.ImageBitmapRenderingContext) ink = {bmp: true, o, c: a};
      } catch (e) {}
      return ink;
    }
    function onto(cv, w, h, draw) {
      const I = inkOf();
      if (!I.bmp) { size(cv, w, h); draw(cv.getContext('2d', {alpha: false})); return; }
      size(I.o, w, h); draw(I.c); size(cv, w, h);
      cv.getContext('bitmaprenderer', {alpha: false}).transferFromImageBitmap(I.o.transferToImageBitmap());
    }
    const size = (cv, w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
    const put = (e, v0, v) => { const f = v.k / v0.k; e.style.transform = `translate3d(${v.x - v0.x * f}px,${v.y - v0.y * f}px,0) scale(${f})`; };
    /** 장면을 바꾼다. fresh = 배치가 달라졌다(예전 조각을 비치지 않는다) */
    function scene(s, fresh) { S = s; ver++; if (fresh) { while (sets.length) drop(sets.shift()); back.hidden = true; backVer = -1; } }
    function newSet(k) { const e = document.createElement('div'); e.className = 'l-set'; bed.appendChild(e); const s = {k, ver, e, tiles: new Map()}; sets.push(s); while (sets.length > 3) drop(sets.shift()); return s; }
    function free(t) { t.cv.remove(); if (pool.length < 12) pool.push(t.cv); else t.cv.width = 0; }
    function drop(s) { for (const t of s.tiles.values()) free(t); s.tiles.clear(); s.e.remove(); }
    function tile(s, i, j) {
      const cv = pool.pop() || document.createElement('canvas'), n = Math.round((TS + 1) * dpr);
      cv.style.cssText = `left:${i * TS}px;top:${j * TS}px;width:${TS + 1}px;height:${TS + 1}px`;
      onto(cv, n, n, c => render(c, TS + 1, TS + 1, dpr, {x: -i * TS, y: -j * TS, k: s.k}, S));
      s.e.appendChild(cv); s.tiles.set(i + ',' + j, {cv, i, j});
    }
    /** 지도 전체 한 장(작게) */
    function drawBack() {
      const b = S.bounds, k = Math.min(.5, Math.sqrt(3.2e6 / (b.w * b.h)));
      backV = {x: 0, y: 0, k}; onto(back, Math.ceil(b.w * k), Math.ceil(b.h * k), c => render(c, b.w * k, b.h * k, 1, backV, S, {mode: S.sheet ? 'full' : 'mid'})); backVer = ver; back.hidden = false;
    }
    /** 한 프레임. view = 지금 카메라, o = {moving, aim(날아가는 곳)}. 그릴 것이 남았으면 true */
    function frame(view, o) {
      const now = performance.now(), dst = o.aim || view, gap = now - last; last = now;
      if (Math.abs(view.k / kSeen - 1) > 1e-4) { kSeen = view.k; kAt = now; }
      let top = sets[sets.length - 1];
      const calm = !!o.aim || now - kAt > 90;                 // 배율이 멎었거나 갈 곳을 안다
      if (!top || top.ver !== ver || (calm && Math.abs(dst.k / top.k - 1) > .002)) {
        if (top && !top.tiles.size) { drop(top); sets.pop(); }
        top = newSet(!top || calm ? dst.k : top.ver !== ver ? top.k : dst.k);
      }
      const same = Math.abs(view.k / top.k - 1) < .002, r = v => Math.round(v * dpr) / dpr;
      const snap = same ? {x: r(view.x), y: r(view.y), k: top.k} : view;
      for (const s of sets) put(s.e, {x: 0, y: 0, k: s.k}, snap);
      if (!back.hidden) put(back, backV, view);
      if (!stage.hidden) put(stage, stageV, view);
      if (o.moving) over.hidden = true;
      let more = !calm, done = false;
      if (o.aim || same || calm) {
        const v = same && !o.aim ? view : {x: dst.x, y: dst.y, k: dst.k}, need = [], b = S.bounds, f = top.k;
        const col = (pad) => {
          const i0 = Math.max(Math.floor((b.x * f - 12) / TS), Math.floor((-v.x - pad) / TS)), i1 = Math.min(Math.floor(((b.x + b.w) * f + 12) / TS), Math.floor((W - v.x + pad) / TS));
          const j0 = Math.max(Math.floor((b.y * f - 12) / TS), Math.floor((-v.y - pad) / TS)), j1 = Math.min(Math.floor(((b.y + b.h) * f + 12) / TS), Math.floor((H - v.y + pad) / TS));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!top.tiles.has(i + ',' + j)) need.push([i, j]);
        };
        col(0); done = !need.length;
        const vis = need.length; if (done) col(TS * .5);
        const cx = (W / 2 - v.x) / TS - .5, cy = (H / 2 - v.y) / TS - .5; need.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
        const n = !vis || o.moving || (gap > 34 && gap < 400) ? 1 : 4;     // 움직이는 중이거나 기기가 벅차면 한 프레임에 하나씩
        for (const [i, j] of need.slice(0, n)) tile(top, i, j);
        more = more || need.length > n || (vis && need.length <= n);
        if (done) {
          while (sets.length > 1) drop(sets.shift());
          stage.hidden = true;
          if (!o.moving && !need.length && backVer !== ver) { drawBack(); put(back, backV, view); }
          if (top.tiles.size > MAX_TILES) {
            const far = [...top.tiles.values()].sort((p, q) => Math.hypot(q.i - cx, q.j - cy) - Math.hypot(p.i - cx, p.j - cy));
            for (const t of far.slice(0, top.tiles.size - MAX_TILES)) { top.tiles.delete(t.i + ',' + t.j); free(t); }
          }
        }
      }
      return more;
    }
    /** 배치가 바뀌는 동안: 화면 크기 한 장에 카드 그림을 옮겨 붙인다. 화소를 줄여 가볍게 */
    function flight(view, s) {
      const q = Math.min(dpr, 1.25); size(stage, Math.round(W * q), Math.round(H * q)); stage.style.width = W + 'px'; stage.style.height = H + 'px';
      until = performance.now() + 6; stageV = {x: view.x, y: view.y, k: view.k}; stage.hidden = false; over.hidden = true;
      stage.style.transform = 'none';
      return render(stage.getContext('2d', {alpha: false}), W, H, q, view, s, {sprites: true});
    }
    /** 마우스를 올린 공식 d 와 그 선(es). d 가 없으면 지운다 */
    function hover(view, d, es, sheet) {
      over.hidden = !d; if (!d) return;
      size(over, Math.round(W * dpr), Math.round(H * dpr)); over.style.width = W + 'px'; over.style.height = H + 'px';
      const c = over.getContext('2d'), k = view.k, K = k * dpr;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, over.width, over.height); c.setTransform(K, 0, 0, K, view.x * dpr, view.y * dpr);
      lines(c, es.filter(e => e.t === 'in'), T.from, 1, 2.4 / k, null, true); lines(c, es.filter(e => e.t === 'out'), T.to, 1, 2.4 / k, null, true);
      c.globalAlpha = 1; ring(c, d, T.ink2, false, sheet ? 'full' : MODE(k), k);
    }
    /** 멀리서 마우스를 올린 공식을 크게. t = {d, x, y, w(보이는 폭)} */
    function tip(t) {
      tipCv.hidden = !t; if (!t) { tipId = null; return; }
      const d = t.d, q = 1.12, w = d.it.w * q, h = d.it.h * q, x = Math.max(8, Math.min(t.w - w - 8, t.x - w / 2)), y = t.y - h - 18 > 44 ? t.y - h - 18 : t.y + 22;
      if (tipId !== d.n.id) {
        tipId = d.n.id; size(tipCv, Math.ceil(w * dpr), Math.ceil(h * dpr)); tipCv.style.width = w + 'px'; tipCv.style.height = h + 'px';
        const c = tipCv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, tipCv.width, tipCv.height); card(c, d, {x: 0, y: 0, w: d.it.w, h: d.it.h}, 'full', q * dpr, 0, 0);
      }
      tipCv.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    }
    /** 위로 지나간 분야 이름을 화면 위쪽에. list = [{x, w, text, c}](세계) */
    function sticky(view, list, w) {
      while (sticks.children.length < list.length) sticks.appendChild(document.createElement('span'));
      for (let i = 0; i < sticks.children.length; i++) {
        const e = sticks.children[i], s = list[i], x0 = s ? Math.max(8, s.x * view.k + view.x + 4) : 0, x1 = s ? Math.min(w - 8, (s.x + s.w) * view.k + view.x - 4) : 0;
        if (x1 - x0 < 64) { e.style.display = 'none'; continue; }
        if (e.textContent !== s.text) e.textContent = s.text;
        const cls = 't-' + s.c; if (e.className !== cls) e.className = cls;
        e.style.display = ''; e.style.maxWidth = (x1 - x0) + 'px'; e.style.transform = `translate3d(${((x0 + x1) / 2).toFixed(1)}px,0,0) translateX(-50%)`;
      }
    }

    // ───────── 작은 지도 ─────────
    const mini = {cv: document.createElement('canvas'), k: 1, w: 0, h: 0};
    function miniBuild(L, nodes, mw, mh) {
      mini.k = Math.min(mw / L.bounds.w, mh / L.bounds.h); mini.w = Math.ceil(L.bounds.w * mini.k); mini.h = Math.ceil(L.bounds.h * mini.k);
      const q = mini.k * dpr, m = mini.cv, c = m.getContext('2d'); m.width = mini.w * dpr; m.height = mini.h * dpr;
      c.setTransform(q, 0, 0, q, 0, 0);
      for (const g of Object.values(L.groups || L.bigs || {})) { const r = g; c.fillStyle = alpha(T.muted, .16); c.fillRect(r.x, r.y, r.w, r.h); }
      for (const d of nodes) { const p = L.nodes[d.n.id]; if (!p) continue; c.fillStyle = d.n.role === 'basis' ? T.u[d.c].solid : d.n.role === 'applied' ? alpha(T.u[d.c].c, .45) : T.u[d.c].c; c.fillRect(p.x, p.y, p.w, p.h); }
      return mini;
    }
    function miniDraw(cv, view, area) {
      if (cv.width !== mini.cv.width || cv.height !== mini.cv.height) { cv.width = mini.cv.width; cv.height = mini.cv.height; cv.style.width = mini.w + 'px'; cv.style.height = mini.h + 'px'; }
      const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); if (mini.cv.width) c.drawImage(mini.cv, 0, 0);
      const q = mini.k * dpr, x = -view.x / view.k * q, y = -view.y / view.k * q, w = area.w / view.k * q, h = area.h / view.k * q;
      const x0 = Math.max(1, x), y0 = Math.max(1, y), x1 = Math.min(cv.width - 1, x + w), y1 = Math.min(cv.height - 1, y + h);
      c.strokeStyle = T.ink; c.lineWidth = 2 * dpr; c.fillStyle = alpha(T.ink, .1); c.beginPath(); c.rect(x0, y0, Math.max(4, x1 - x0), Math.max(4, y1 - y0)); c.fill(); c.stroke();
    }
    return {add, items, loadFonts, textW, chop, theme, resize, scene, frame, flight, hover, tip, sticky, tex, miniBuild, miniDraw, mini, T: () => T, sets: () => sets, render: (c, w, h, q, v, over) => render(c, w, h, q, v, Object.assign({}, S, over), over && over.how)};
  }
  root.FormulaPaint = {create, MODE};
})(self);
