/* 직접 맞추는 문제인데 움직일 수 있는 막대가 흐린 곳 */
const {chromium} = require('playwright'), fs = require('fs'); const root = '/tmp/claude-0/s/326878375690/scratchpad/wt1/physics';
const list = [...new Set((fs.readFileSync(root + '/data/labs.json', 'utf8').match(/"id": "([^"]+)"/g) || []).map(s => s.split('"')[3]))].filter(id => fs.existsSync(`${root}/${id.replace('-', '/')}/${id}-scene.js`));
(async () => { const b = await chromium.launch(), q = [...list]; let n = 0;
  await Promise.all([1, 2, 3].map(async () => { const p = await b.newPage();
    while (q.length) { const id = q.shift(); await p.goto(`http://localhost:8132/physics/${id.replace('-', '/')}/`); await p.waitForFunction(() => window.Flow && Flow.now);
      const r = await p.evaluate(id => { const o = []; Flow.lab[id].parts.forEach((P, k) => P.steps.forEach((s, i) => (s.tasks || []).forEach((t, j) => { if (!t.btn || !t.lit) return;
        for (const x of Object.keys(P.n)) { const N = P.n[x], fx = t.fix; if (!N.i || fx === 1 || fx?.includes?.(x)) continue; if (!t.lit.includes(x)) o.push(`${k + 1}-${i + 1}.${j + 1} ${N.n}${t.act === x ? ' *' : ''} | ${String(typeof t.p === 'function' ? '' : t.p).replace(/<[^>]*>/g, '').slice(-60)}`); } }))); return o; }, id);
      if (r.length) { n += r.length; console.log(id + '\n  ' + r.join('\n  ')); } } }));
  console.log(`${list.length}편, ${n}곳`); await b.close(); })();
