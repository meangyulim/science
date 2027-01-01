/* 새 틀의 실험을 처음부터 끝까지 눌러 본다: node walk.cjs <폭> <높이> <ID> <ID> …
   - 예상은 고른 답마다, 문제는 틀린 답을 모두 누른 뒤 맞는 답을 누른다
   - 가로 넘침, 콘솔 오류, 글이 장면 밖으로 나감, 정거장끼리 겹침, 글자가 잘림, 막대를 양 끝으로 옮겼을 때의 넘침을 찾는다 */
const {chromium} = require('playwright');
const [w, h, ...ids] = process.argv.slice(2);
const U = 'http://localhost:8131/physics/';

const look = () => {
  const out = [], W = document.documentElement.clientWidth, R = e => e.getBoundingClientRect(), hit = (a, b, p = 1) => a.left < b.right - p && b.left < a.right - p && a.top < b.bottom - p && b.top < a.bottom - p;
  const over = document.documentElement.scrollWidth - W;
  if (over > 0) out.push('가로 넘침 ' + over);
  const wide = innerWidth >= 1000, say = R(document.getElementById('say')), cv = R(document.getElementById('cv'));
  const last = [...document.querySelectorAll('#say h1,#say p:not([hidden]),#say button:not([hidden])')].filter(e => e.offsetWidth).map(R).reduce((a, b) => Math.max(a, b.bottom), 0);
  if (wide && last > cv.bottom + 1) out.push('글이 장면보다 아래로 ' + Math.round(last - cv.bottom));
  const N = [...document.querySelectorAll('#ch .n')].map(n => ({t: n.querySelector('.nm').textContent, k: [...n.querySelectorAll('.nm,.vl b,.vl span,.vl em,.eq,.mg,.sw,.rg')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden' && (e.textContent.trim() || e.matches('canvas,.rg'))).map(e => { const r = R(e); if (!e.matches('.rg')) return [e, r]; const y = (r.top + r.bottom) / 2; return [e, {left: r.left, right: r.right, top: y - 14, bottom: y + 14}]; })}));
  N.forEach((a, i) => {
    for (const [e, r] of a.k) if (r.right > W + 1) out.push(`${a.t}: ${e.className || e.tagName} 화면 밖`);
    N.slice(i + 1).forEach(b => { if (a.k.some(p => b.k.some(q => hit(p[1], q[1], 2)))) out.push(`정거장 겹침: ${a.t} / ${b.t}`); });
    /* 한 정거장 안에서 값 · 단위 · 배수가 겹치는지 */
    const v = a.k.filter(p => p[0].closest('.vl') && !p[0].matches('.sw'));
    v.forEach((p, x) => v.slice(x + 1).forEach(q => { if (hit(p[1], q[1], 1.5)) out.push(`${a.t}: 값 겹침`); }));
  });
  const bar = [...document.querySelectorAll('.bar > *')].filter(e => e.offsetWidth).map(R);
  bar.forEach((a, i) => bar.slice(i + 1).forEach(b => { if (hit(a, b, 1)) out.push('맨 위 막대 겹침'); }));
  /* 선 위의 말이 정거장 이름과 겹치는지 */
  const why = [...document.querySelectorAll('#ch .why')].filter(e => e.textContent).map(e => [e.textContent, R(e)]);
  why.forEach(([t, r], i) => {
    if (r.right > W) out.push('선 위의 말이 화면 밖: ' + t);
    why.slice(i + 1).forEach(([u, q]) => { if (hit(r, q, 2)) out.push(`선 위의 말 겹침: ${t} / ${u}`); });
    N.forEach(a => { if (a.k.some(p => hit(p[1], r, 3))) out.push(`선 위의 말이 정거장과 겹침: ${t} / ${a.t}`); });
  });
  return out;
};

async function walk(b, id) {
  const p = await b.newPage({viewport: {width: +w, height: +h}});
  const bad = [];
  let at = '';
  const note = t => { const s = `${id} ${w} ${at}: ${t}`; if (!bad.includes(s)) bad.push(s); };
  p.on('pageerror', e => note('오류 ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/WebGL|GPU|favicon|ERR_/.test(m.text())) note('콘솔 ' + m.text()); });
  await p.goto(U + id.replace('-', '/') + '/');
  await p.waitForFunction(() => window.Flow && Flow.now);
  await p.evaluate(() => document.fonts.ready);
  const see = async () => { await p.waitForTimeout(40); for (const t of await p.evaluate(look)) note(t); };
  const parts = await p.evaluate(id => Flow.lab[id].parts.map(P => P.steps.map(s => (s.tasks ? s.tasks.length : 0))), id);
  let n = 0, made = 0;
  for (let k = 0; k < parts.length; k++) for (let i = 0; i < parts[k].length; i++) for (let j = 0; j < Math.max(1, parts[k][i]); j++) {
    at = `${k + 1}-${i + 1}${parts[k][i] ? '.' + (j + 1) : ''}`;
    await p.evaluate(([k, i, j]) => { if (Flow.now.part !== k) Flow.now.open(k); Flow.now.go(i, j); }, [k, i, j]);
    await see();
    n++;
    const q = await p.evaluate(() => { const s = Flow.now.step; return {ask: s.ask ? s.ask.length : 0, ok: s.ok, task: !!s.task, btn: !!s.btn, need: !!s.need}; });
    if (q.ask && !q.task) for (let c = 0; c < q.ask; c++) {
      if (c) await p.evaluate(([i, j]) => Flow.now.go(i, j), [i, j]);
      await p.evaluate(c => document.querySelectorAll('#op button')[c].click(), c);
      await see();
      if (!await p.evaluate(() => Flow.now.done && !document.getElementById('nx').hidden)) note('예상을 골랐는데 다음이 안 나옴');
    }
    if (q.ask && q.task) {
      for (let c = 0; c < q.ask; c++) if (c !== q.ok) {
        await p.evaluate(c => document.querySelectorAll('#op button')[c].click(), c);
        await see();
        if (!await p.evaluate(() => document.getElementById('hn').textContent.length > 5)) note(`틀린 답 ${c + 1}에 도움말이 없음`);
      }
      await p.evaluate(c => document.querySelectorAll('#op button')[c].click(), q.ok);
      await see();
      if (!await p.evaluate(() => Flow.now.done)) note('맞는 답을 골랐는데 끝나지 않음');
    }
    /* 직접 맞추는 문제: 맞는 값을 찾아 넣고 단추를 누른다. 먼저 틀린 값으로도 눌러 본다 */
    if (q.btn) {
      const plan = await p.evaluate(() => {
        const {m, step: st} = Flow.now, X = m.X, save = {...m.s}, free = Object.keys(m.s).filter(k => typeof m.s[k] === 'number' && (X.n[k] ? st.fix !== 1 && !(st.fix || []).includes(k) : true));
        const vals = k => { const n = X.n[k]; if (!n) return Array.from({length: 241}, (_, i) => i / 2 - 20); return n.opts ? n.opts.map((_, i) => i) : Array.from({length: Math.round((n.max - n.min) / n.step) + 1}, (_, i) => +(n.min + i * n.step).toFixed(6)); };
        const ok = v => { Object.assign(m.s, save, v); let r = false; try { r = !!st.ok(m); } catch (e) { /* 없는 값 */ } return r; };
        const all = free.flatMap(k => vals(k).map(v => ({[k]: v})));
        let yes = all.find(ok), no = all.find(v => !ok(v));
        if (!yes) for (const a of free) for (const c of free) if (a < c && !yes) for (const x of vals(a)) { const y = vals(c).find(z => ok({[a]: x, [c]: z})); if (y != null) { yes = {[a]: x, [c]: y}; break; } }
        Object.assign(m.s, save);
        return {yes, no, sec: st.throw ? 1 : 0};
      });
      const press = async v => {
        await p.evaluate(v => { Flow.now.m.set(v); }, v);
        await p.evaluate(() => { const e = document.querySelector('#op .do'); if (e) e.click(); });
        if (plan.sec) await p.waitForFunction(() => Flow.now.done || (document.getElementById('hn').textContent.length > 5 && !document.querySelector('#op .do').disabled), null, {timeout: 12000}).catch(() => note('단추를 눌렀는데 판정이 없음'));
        await see();
      };
      if (plan.no) { await press(plan.no); if (!await p.evaluate(() => !Flow.now.done && document.getElementById('hn').textContent.length > 5)) note('틀린 값인데 도움말이 없음 ' + JSON.stringify(plan.no)); }
      if (!plan.yes) note('맞는 값을 찾지 못함');
      else { await press(plan.yes); if (!await p.evaluate(() => Flow.now.done)) note('맞는 값인데 끝나지 않음 ' + JSON.stringify(plan.yes)); }
      made++;
      await p.evaluate(([i, j]) => Flow.now.go(i, j), [i, j]);
    }
    /* 단계마다 열려 있는 막대를 양 끝으로 */
    const ins = await p.evaluate(() => [...document.querySelectorAll('#ch input[type=range]')].filter(e => !e.disabled).map(e => e.id));
    for (const e of ins) for (const z of ['min', 'max']) {
      await p.evaluate(([e, z]) => { const r = document.getElementById(e); r.value = r[z]; r.dispatchEvent(new Event('input')); }, [e, z]);
      await see();
    }
  }
  /* 공부한 표시가 남는지 */
  await p.close();
  return [n, bad, made];
}

(async () => {
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const R = await Promise.all(ids.map(id => walk(b, id).catch(e => [0, [`${id}: ${e.message}`]])));
  await b.close();
  console.log(`${w}×${h}: 단계와 문제 ${R.reduce((a, r) => a + r[0], 0)}개, 직접 맞추는 문제 ${R.reduce((a, r) => a + (r[2] || 0), 0)}개`);
  const all = R.flatMap(r => r[1]);
  console.log(all.length ? all.slice(0, 60).join('\n') : '문제 없음');
})();
