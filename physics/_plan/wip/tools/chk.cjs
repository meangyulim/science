/* node chk.cjs <ID…>: 맨 위 막대(810·820·1180·1280), 잘린 제목(네 화면), 맞추기 문제의 흐린 막대, 해 보기가 저절로 풀리는지 */
const {chromium}=require('playwright');const ids=process.argv.slice(2);
(async()=>{const b=await chromium.launch(),out=[];const url=id=>`http://127.0.0.1:8131/physics/${id.replace('-','/')}/`;
const BAR=() => { const bar = document.querySelector('.bar'), t = bar.querySelector('strong'), bad = [];
      const tx = [...bar.querySelectorAll('strong,.bk span,.pt button,.sp button')].filter(e => e.offsetWidth && getComputedStyle(e).fontSize !== '0px').map(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return {s: e.textContent.trim(), l: q.left, r: q.right, h: q.height, x: e.getBoundingClientRect()}; }).sort((a, b) => a.l - b.l);
      let gap = 1e9; for (let i = 0; i < tx.length; i++) { const e = tx[i]; if (e.r > e.x.right + .5 || e.l < e.x.left - .5) bad.push('밖 ' + e.s); if (e.r > innerWidth - 14) bad.push('끝 ' + e.s); if (e.h > 30) bad.push('줄 ' + e.s); if (i) { const d = e.l - tx[i - 1].r; gap = Math.min(gap, d); if (d < 7) bad.push(`붙음 ${tx[i - 1].s}/${e.s} ${d.toFixed(1)}`); } }
      return {bad, gap}; };
const TTL=() => [...document.querySelectorAll('.bar *, header *, .nav *')].filter(e => { if (getComputedStyle(e).textOverflow !== 'ellipsis') return false; const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width > e.getBoundingClientRect().width + .01; }).map(e => e.textContent.trim());
const DIM=id => { const o = []; Flow.lab[id].parts.forEach((P, k) => P.steps.forEach((s, i) => (s.tasks || []).forEach((t, j) => { if (!t.btn || !t.lit) return;
        for (const x of Object.keys(P.n)) { const N = P.n[x], fx = t.fix; if (!N.i || fx === 1 || fx?.includes?.(x)) continue; if (!t.lit.includes(x)) o.push(`${k + 1}-${i + 1}.${j + 1} ${N.n}${t.act === x ? ' *' : ''} | ${String(typeof t.p === 'function' ? '' : t.p).replace(/<[^>]*>/g, '').slice(-60)}`); } }))); return o; };
const p=await b.newPage({reducedMotion:'reduce'});p.on('pageerror',e=>out.push('오류 '+e.message));
for(const id of ids){for(const [w,h] of [[810,1080],[820,1180],[1180,820],[1280,800],[390,844]]){await p.setViewportSize({width:w,height:h});await p.goto(url(id));await p.waitForFunction(()=>window.Flow&&Flow.now);await p.waitForTimeout(150);
if(w!==390){const r=await p.evaluate(BAR);if(r.bad.length)out.push(`막대 ${w} ${id} ${r.bad.join(', ')}`)}const t=await p.evaluate(TTL);if(t.length)out.push(`잘린 제목 ${w} ${id} ${t.join('|')}`)}
const m=await p.evaluate(DIM,id);if(m.length)out.push(`흐린 막대 ${id} ${m.join(' / ')}`);
await p.setViewportSize({width:1280,height:800});await p.goto(url(id));await p.waitForFunction(()=>window.Flow&&Flow.now);
const N=await p.evaluate(id=>Flow.lab[id].parts.map(P=>P.steps.map(s=>!!s.need)),id);
for(let a=0;a<N.length;a++)for(let k=0;k<N[a].length;k++)if(N[a][k])for(let j=0;j<N[a].length;j++)if(j!==k){await p.evaluate(([a,j])=>{Flow.now.open(a);Flow.now.go(j)},[a,j]);await p.waitForTimeout(200);await p.evaluate(k=>Flow.now.go(k),k);const T=()=>p.evaluate(()=>document.getElementById('say').textContent);const x=await T();await p.waitForTimeout(800);if(x!==await T())out.push(`저절로 풀림 ${id} ${a+1}-${j+1} → ${a+1}-${k+1}`)}}
console.log(out.join('\n')||'문제 없음');await b.close()})()
