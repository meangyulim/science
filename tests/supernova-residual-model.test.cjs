const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../sims/supernova-residual/supernova-residual-model.js');
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const {om,ol}=M.MODELS.ours;

test('보충 자료 그래프의 세 지점: 꼭대기 · 전환 · 0선',()=>{
  const L=M.landmarks(om,ol);
  // 꼭대기: z ≈ 0.5 에서 약 +0.12 등급, 약 50억 년 전
  close(L.peak.z,0.50,0.01); close(L.peak.value,0.12,0.005); close(L.peak.t,50,1);
  assert.ok(L.peak.exists);
  // 감속 → 가속 전환: z ≈ 0.67, 약 61억 년 전
  close(L.accel.z,0.67,0.005); close(L.accel.t,61,0.5);
  // 0선을 지나는 곳: z ≈ 1.26, 약 86억 년 전
  close(L.cross.z,1.26,0.01); close(L.cross.t,86,0.5);
  // 세 지점은 모두 다른 때다 (꼭대기 < 전환 < 0선)
  assert.ok(L.peak.z<L.accel.z && L.accel.z<L.cross.z);
  // 그래프 오른쪽 끝(z = 1.6)은 약 −0.09
  close(M.dmu(1.6,om,ol),-0.094,0.005);
});

test('위쪽 눈금: 빛이 출발한 때 (보충 자료와 같은 값)',()=>{
  const want=[[0.1,13],[0.3,34],[0.5,50],[0.7,63],[1.0,77],[1.3,87],[1.5,93]];
  for(const [z,t] of want) close(M.lookback(z,om,ol),t,0.6);
  const rows=M.history(om,ol);
  close(M.zAtLookback(rows,M.lookback(0.9,om,ol)),0.9,1e-3);
  assert.equal(M.zAtLookback(rows,0),0);
});

test('등속 팽창(텅 빈 우주)이 0선이고, Δμ 는 허블 상수와 상관없다',()=>{
  for(const z of [0.1,0.7,1.5]){
    close(M.dmu(z,0,0),0);
    close(M.dmu(z,om,ol),M.distModulus(z,om,ol,50)-M.distModulus(z,0,0,50),1e-9);
    close(M.dmu(z,om,ol),M.distModulus(z,om,ol,90)-M.distModulus(z,0,0,90),1e-9);
  }
  // 텅 빈 우주의 광도 거리: (c/H0)·z(1 + z/2)
  close(M.lumDistance(1,0,0),M.C_KMS/M.H0*1.5,1e-6);
  close(M.coastLookback(1),M.HUBBLE_TIME/2,1e-9);
});

test('곡선이 내려가도 실제 거리는 z 와 함께 계속 늘어난다',()=>{
  let prev=0;
  for(let z=0.05;z<=1.6;z+=0.05){const d=M.lumDistance(z,om,ol); assert.ok(d>prev); prev=d;}
});

test('팽창 속도: 전환 때 가장 느렸고, 그 앞(감속)과 뒤(가속)는 더 빨랐다',()=>{
  const zA=M.accelZ(om,ol), sA=M.speed(zA,om,ol);
  assert.ok(sA<1);
  assert.ok(M.speed(zA-0.2,om,ol)>sA && M.speed(zA+0.2,om,ol)>sA);
  close(M.speed(0,om,ol),1);
  close(sA,0.867,0.002);
});

test('감속 시기가 없으면 꺾이지 않고, 가속 시기가 없으면 처음부터 0선 아래',()=>{
  const a=M.MODELS.accel, d=M.MODELS.decel;
  const La=M.landmarks(a.om,a.ol), Ld=M.landmarks(d.om,d.ol);
  assert.equal(La.peak.exists,false); assert.equal(La.cross.z,null); assert.equal(La.accel.z,Infinity);
  assert.equal(Ld.peak.exists,false); assert.equal(Ld.cross.z,null); assert.equal(Ld.accel.z,null);
  for(let z=0.1;z<=1.6;z+=0.1){assert.ok(M.dmu(z,a.om,a.ol)>0); assert.ok(M.dmu(z,d.om,d.ol)<0);}
});

test('관측 자료: 우리 우주가 감속만 한 우주보다 잘 맞는다',()=>{
  const best=[0,0.3,0.5,0.6,0.7,0.8,0.9].map(x=>[x,M.fit(1-x,x).rms]).sort((p,q)=>p[1]-q[1])[0][0];
  close(best,0.7,1e-9);
  assert.ok(M.fit(om,ol).rms<M.fit(1,0).rms/3);
  assert.equal(M.dataResiduals().length,M.SN_DATA.length);
});

test('등급 차이 → 밝기·거리의 비',()=>{
  close(M.brightnessFraction(0.12),0.8954,1e-4);   // 예상 밝기의 약 90%
  close(M.distanceRatio(0.12),1.0568,1e-4);        // 예상보다 약 6% 멀다
  close(M.distanceRatio(5),10,1e-9);
});

test('빛의 경주: 같은 z 의 빛, 두 우주',()=>{
  for(const z of [0.3,1.0,1.6]){
    const L=M.journey(z,om,ol), C=M.journey(z,0,0);
    close(L.chi,M.comoving(z,om,ol),1e-6); close(C.chi,Math.log(1+z),1e-6);
    close(L.t,M.lookback(z,om,ol),1e-3); close(C.t,M.coastLookback(z),1e-3);
    // 빛이 지나온 길과 걸린 시간은 z = 1.6 까지 언제나 우리 우주가 더 길다
    assert.ok(L.chi>C.chi && L.t>C.t);
    close(M.journeyAt(L,L.ae).chi,0); close(M.journeyAt(L,1).chi,L.chi,1e-9);
    const mid=M.journeyAt(L,Math.sqrt(L.ae)); assert.ok(mid.chi>0&&mid.chi<L.chi);
  }
});

test('보충 자료 그래프 = 길이 효과 + 퍼짐 효과',()=>{
  for(const z of [0.2,0.5,1.0,1.26,1.6]){
    const e=M.effects(z,om,ol);
    close(e.total,M.dmu(z,om,ol),1e-9);
    assert.ok(e.path>0 && e.spread<0);   // 길이는 늘 더 길고, 퍼짐은 늘 기준을 더 어둡게
  }
  // 0선을 지나는 곳(z ≈ 1.26)에서 두 효과가 맞먹는다
  const c=M.effects(L0().cross.z,om,ol); close(c.path,-c.spread,1e-6);
  // 앞선 길의 비율은 z ≈ 1.2 근처에서 가장 크고 다시 줄어든다 (감속 시기의 몫)
  assert.ok(M.effects(1.2,om,ol).path>M.effects(0.6,om,ol).path);
  assert.ok(M.effects(1.2,om,ol).path>M.effects(1.6,om,ol).path);
});
function L0(){return M.landmarks(om,ol);}
