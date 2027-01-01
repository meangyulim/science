/* node two.cjs <ID> <부분0> <단계0> <문제0> '{"K":1,"N":2}' <w> <h> <초> <이름>: 값을 직접 넣고 확인 단추를 눌러 찍는다 */
const {chromium}=require('playwright');const [,,id,k,i,q,set,w,h,t,name]=process.argv;(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:+w,height:+h}});
await p.goto(`http://localhost:8131/physics/${id.replace('-','/')}/`);await p.waitForFunction(()=>window.Flow&&Flow.now);
await p.evaluate(([k,i,q])=>{Flow.now.open(k);Flow.now.go(i,q)},[+k,+i,+q]);await p.waitForTimeout(500);
const r=await p.evaluate(s=>{const m=Flow.now.m||Flow.now;if(m.set)m.set(s);else if(Flow.now.set)Flow.now.set(s);return Object.keys(Flow.now).join()},JSON.parse(set));
await p.waitForTimeout(300);const B=p.locator('button:visible');const T=await B.allInnerTexts();console.log(r,'|',T.join(' / '));
const n=T.findIndex(x=>/재기|확인|켜기|흘리기|달구기|걸기|보기$|놓기|쏘기|닫기|돌리기|당기기|맞추기|비추기/.test(x)&&!/바꿔 보기/.test(x));await B.nth(n).click();await p.waitForTimeout(t*1000);await p.screenshot({path:`now/${name}.png`});await b.close()})();
