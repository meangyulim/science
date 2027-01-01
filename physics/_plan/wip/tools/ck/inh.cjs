/* 앞 단계에서 손으로 바꾼 값을 물려받아야 하는 단계가 있는지: need/btn 단계 바로 뒤에 s 가 없는 단계 */
const {chromium}=require('playwright'),fs=require('fs');const ids=JSON.parse(fs.readFileSync(__dirname+'/../wt1/physics/data/built.json')).built;
(async()=>{const b=await chromium.launch();const Q=[...ids];const all=[];
await Promise.all([0,1,2].map(async()=>{const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
while(Q.length){const id=Q.shift();await p.goto(`http://127.0.0.1:8132/physics/${id.replace('-','/')}/`);await p.waitForFunction(()=>window.Flow&&Flow.now,null,{timeout:9000});
all.push(...await p.evaluate(id=>{const o=[];Flow.lab[id].parts.forEach((P,k)=>{const inp=Object.keys(P.n).filter(q=>P.n[q].i);let src=null;
P.steps.forEach((s,i)=>(s.tasks||[s]).forEach((t,j)=>{const miss=inp.filter(q=>!t.s||!(q in t.s));const tag=`${id} ${k+1}-${i+1}${s.tasks?'.'+(j+1):''} ${s.k}`;
if(src&&miss.length&&!s.free)o.push(`${src} → ${tag} [${miss}] ${String(t.h).replace(/<br>/g,' ').slice(0,70)}`);
src=(t.need||t.btn||s.free||(t.a&&(t.a.enter||t.a.try))||t.then)?`${s.k}${t.need?'(need)':t.btn?'(맞추기)':s.free?'(자유)':t.then?'(then)':'(a.enter/try)'}`:(t.s?null:src)}))});return o},id))}}));
console.log(all.length);console.log(all.sort().join('\n'));await b.close()})()
