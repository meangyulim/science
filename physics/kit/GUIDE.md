# 개념 실험 페이지 만드는 법

물리 실험실(`physics/`)의 개념 실험은 개념서 「그림 물리」의 개념 158개(`physics/data/physics_concepts.json`)를 **개념 하나 = 페이지 하나**로 만든다. 대단원 Ⅲ(III1·III2, 21개)이 첫 묶음이고, 앞으로 만드는 페이지도 이 기준을 따른다.

배치는 **관찰 노트**(사용자가 고른 A안)다. 왼쪽 실험대(무대 + 조작)는 화면에 붙어 있고, 오른쪽 노트를 ①부터 차례로 읽으며 무대를 그 장면으로 바꿔 본다. 기준 페이지는 `physics/III1/04/`(굴절과 스넬 법칙)다.

## 사용자가 정한 기준
- 그림물리 웹사이트의 예전 시뮬(작은 캔버스 + 슬라이더)처럼 만들지 않는다. **그 개념을 눈으로 이해하게 하는** 실험이어야 한다. 원리가 움직임으로 보여야 한다.
- 공식의 변수는 슬라이더로 바꾼다. **예제 수치는 기본값**으로 넣고, **예제의 답은 검증값**으로 쓴다(화면에 그 답이 나오고, 테스트로도 확인).
- 정성 개념은 원리가 보이는 애니메이션으로 만든다.
- 폰과 아이패드(가로·세로)에서 잘 보여야 하고, 가로 스크롤이 없어야 한다.
- 배경은 흰색이나 옅은 회색(민트빛 X). 본문은 Noto Sans KR, 맨 위 제목은 Black Han Sans. **숫자도 Noto Sans KR**(코드 글꼴 X).
- **굵기는 아껴 쓴다.** 본문 400, 강조 600, 제목·카드 제목 700. 굵은 글씨(`<b>`)는 한 문단에 하나 정도, 정말 중요한 곳에만.
- 순서와 연결: 무엇부터 볼지 안내하고(관찰 ①②③…), 공식에는 지금 값을 넣어 보여 주고(「지금 값」 카드), 단원 속 위치(맨 위 개념 점)와 이전·다음 개념이 늘 보여야 한다.

## 파일
- `physics/<단원>/<번호>/index.html` — 예: `physics/III1/04/index.html`
- `physics/<단원>/<번호>/<ID>-model.js`
  - 순수 함수로 만든 계산 모형이다.
  - 끝은 `if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.<단원>_<번호> = api;` 로 한다.
- `tests/<ID>-model.test.cjs`
  - `node:test` 로 예제 값 → 예제 답을 그대로 검증한다.
  - 개념의 핵심 성질도 2~4개 검증한다.
  - 정성 개념도 판정·분류 함수를 만들어 테스트한다.
- `physics/data/short_names.json`: 맨 위 막대와 끝의 이전·다음에 쓰는 짧은 이름(예: `"III1-04": "굴절과 스넬 법칙"`). 새 개념을 만들면 한 줄 더한다.
- 새 페이지를 만든 뒤에는 두 가지를 돌린다.
  1. `python3 physics/tools/build_index.py`
     - 첫 화면 개념 지도(`data/built.json`)와 단원 목록(`<단원>/index.html`)을 갱신한다.
     - 개념 페이지마다 `<!-- topbar -->…<!-- /topbar -->` 사이에 맨 위 막대(실험실로 · 단원 이름과 개념 점 · 이전/다음)를, `<!-- nextprev -->…<!-- /nextprev -->` 사이에 쪽 끝 이전·다음 카드를 채운다. **이 두 곳은 손으로 쓰지 않는다**(표시만 두면 된다).
  2. `node physics/tools/thumbs.cjs <ID>`: 그 페이지의 무대(`.stage`)를 밝은·어두운 테마로 찍어 카드 그림 `data/thumbs/<ID>.webp`, `<ID>-dark.webp`(폭 560px)을 만든다. 첫 화면과 단원 목록 카드가 이 그림을 쓴다. 무대 모양을 크게 바꿨을 때도 다시 찍는다. ID 없이 돌리면 전부 다시 찍는다.
- 첫 화면(`physics/index.html`)은 개념 목록을 JSON에서 읽으므로 손으로 고칠 일은 거의 없다. 첫 화면도 `kit/lab.css` 의 토큰·`body`·`.page`·`.back`·`h1`·`--font-num` 을 쓰므로, 이것들을 바꿀 때는 첫 화면도 같이 확인한다.
- 첫 화면의 과목 탭·개념 지도·목록은 **2022 개정 과목별**(물리학 · 역학과 에너지 · 전자기와 양자 · 고급 물리학)이다. 개념마다 들어갈 자리(과목 → 영역 → 성취기준)는 `physics/data/concepts_2022.json` 에 있다.
  - 개념을 새로 더하면 여기 `concepts` 에도 ID를 한 번 넣는다. 빠지면 `tests/concepts-2022.test.cjs` 가 알려 주고, 화면에는 「자리를 정하지 않은 개념」으로 보인다.
  - `also` 는 다른 성취기준에 넣었지만 함께 볼 개념, `reuse` 는 고급 물리학에서 다시 쓰는 앞 과목의 개념이다.
  - 개념 번호(`III1-04`)와 페이지 주소는 물리학 Ⅰ·Ⅱ 때 정한 그대로 쓴다. 번호는 이름표일 뿐 과목 차례가 아니다.
- 고급 물리학에서 새로 배우는 개념(`G1-01` ~ `G4-15`)은 `physics_concepts.json` 이 아니라 `physics/data/concepts_advanced.json` 에 있다. 꼴은 같고, `formula` 는 실험을 준비하는 동안 「공식」으로 이어 줄 공식 지도의 공식 ID다. 실험을 만들면 자리는 `physics/G1/01/` 처럼 하고, `build_index.py` 와 `thumbs.cjs` 가 이 파일도 읽게 해야 한다(지금은 `physics_concepts.json` 만 읽는다).
- 직류 전동기는 II2-06 자리(`physics/II2/06/`)에 있다. 이 페이지만 `lab.css`·`lab.js` 를 쓰지 않는 3D 페이지다(three.js). 옛 주소 `physics/dc-motor/` 는 `404.html` 이 새 주소로 보낸다.

## 페이지 골격 (관찰 노트)
```html
<head>
  …<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="../../kit/lab.css">
  <style>/* 이 페이지만의 것: 무대·그래프 비율(#stage{aspect-ratio:16/10.5} …) 정도 */</style>
</head>
<body class="cx">
<!-- topbar -->
<!-- /topbar -->
<div class="page">
  <div class="title">
    <div class="crumb"><span class="id">III1-04</span><span>물리학 Ⅰ · 파동의 성질과 활용</span></div>
    <h1>굴절과 스넬 법칙</h1>
    <p class="question"><i>Q</i>(physics_concepts.json 의 question)</p>
  </div>
  <main class="lay">
    <section class="bench" aria-label="실험대">
      <div class="stage">
        <canvas id="stage" aria-label="…"></canvas>
        <div class="hud">…<span class="pill" id="hud1">…</span></div>
        <div class="legend">…</div>                       <!-- 좁은 화면에서는 lab.js 가 시트 안으로 옮긴다 -->
        <span class="nowstep" id="nowstep" hidden></span>  <!-- 지금 읽는 단계 이름 (lab.js) -->
      </div>
      <div class="dock">
        <div class="row r1">
          <button type="button" class="play" id="play" aria-pressed="true"></button>
          <div class="slider"><label for="th"><span class="lg">입사각 </span>θ₁</label><input id="th" type="range" …><output id="thOut">60°</output></div>
          <button type="button" class="btn sheet-btn" id="sheetBtn" aria-expanded="false" aria-controls="sheet">(아이콘)<span class="lg">매질·보기</span><span class="sm">매질</span></button>
        </div>
        <div class="sheet" id="sheet" role="group" aria-label="매질과 보기">
          <div class="sheet-head"><b>매질 · 보기 바꾸기</b><button type="button" class="btn ghost" id="sheetClose">닫기</button></div>
          <div class="row">…버튼 묶음(.group), 막대(.grow + .ctl-label)…</div>
          <div class="toggles"><label class="chk"><input type="checkbox" id="cX">…</label></div>
        </div>
      </div>
    </section>
    <section class="notes" aria-label="관찰 노트">
      <div class="answer">                                   <!-- 지금 값 -->
        <div class="lab"><span>지금 굴절각</span><span id="ansCtx">공기 1 → 유리 √3</span></div>
        <div class="big" id="ansBig">θ₂ = 30°</div>
        <div class="sub"><span class="f" id="ansF">n₁ sin θ₁ = n₂ sin θ₂ 에 지금 값을 넣으면</span><span id="ansLines">…</span></div>
        <div class="minis"><div class="mini"><span>…</span><b id="rV2">…</b></div>…</div>
        <p class="check" id="exCheck"></p>
      </div>
      <ol class="steps">
        <li class="card step" data-step="① 파면이 도는 까닭"><div class="kind">관찰 1</div><h3>…</h3><p>…</p><canvas class="flat" id="…"></canvas><p class="cap">…</p><div class="acts">…</div></li>
        …관찰 2~4…
        <li class="card step sum" data-step="⑤ 정리"><div class="kind">핵심 정리</div><h3>…</h3><ul><li>…</li></ul></li>
        <li class="card step ex" data-step="⑥ 개념서 예제"><div class="kind">개념서 예제</div><h3>(예제 문제)</h3><div class="acts"><button class="btn go" data-try="ex">예제 상황으로</button></div><details class="ans"><summary>풀이 보기</summary><p>…</p></details></li>
        <li class="card step" data-step="⑦ 스스로 확인"><div class="kind">스스로 확인</div><div class="q"><h3>…</h3><div class="acts">…data-try…</div><details class="ans">…</details></div>…</li>
      </ol>
<!-- nextprev -->
<!-- /nextprev -->
    </section>
  </main>
</div>
<script src="../../kit/lab.js"></script>
<script src="III1-04-model.js"></script>
<script>(function () { 'use strict'; … })();</script>
</body>
```

## 설계
- 만들기 전에 **“학생이 이 개념에서 눈으로 봐야 할 것” 2~4가지**를 원고 본문, 그림, 핵심 관계, 자주 하는 실수에서 뽑는다. 이것이 그대로 **관찰 ①②③…** 이 된다. 공식만 슬라이더로 바꾸는 계산기는 실패작이다.
- **무대** (`.stage` 의 큰 캔버스)
  - 현상 자체를 움직임으로 보여 준다. 실제 물체를 공들여 그린다.
  - 관찰 대상(점 P, 마루, 광자 하나…)을 구리색으로 강조한다.
  - 시간이 중요한 개념에는 느린 화면과 「한 단계 앞으로」 버튼을 둔다.
- **지금 값** (`.answer`): 이 개념의 핵심 식에 **지금 값을 넣는 과정**을 보여 준다.
  - 큰 결과(`#ansBig`) 하나 + 식 줄 2~3개(`#ansLines`). 바뀌는 값은 `<em>` 으로 구리색. 예: `1 × sin <em>60°</em> = √3 × sin θ₂` → `sin θ₂ = 0.5 → <em>θ₂ = 30°</em>`.
  - 페이지 스크립트의 수치 갱신 함수에서 `Lab.ans(big, lines, {tone, lab, ctx, f})` 로 채운다(큰 결과에 아래첨자가 필요하면 `html: true`). 장면마다 카드 제목이 다르면 제목 칸을 `<span id="ansLab">` 로 두고 `lab` 으로 바꾼다.
  - 무대의 HUD·지금 값 카드에는 ①②③ 같은 동그라미 숫자를 쓰지 않는다(관찰 단계 번호와 헷갈린다). 단계나 조건은 “조건 1”, “1단계”처럼 쓴다. 장면마다 식이 다르면 `f`(식 안내 줄)와 `ctx`(오른쪽 위 상황)도 바꾼다. 매 프레임이 아니라 값이 바뀔 때만 부른다.
  - 결과가 물리적으로 없을 때(전반사, 광전자 없음 …)는 `tone: 'neg'` 로 까닭을 식 줄에 쓴다.
  - 정성 개념은 판정 결과를 크게(예: `보강 간섭`), 판정 근거를 식 줄에(예: `경로차 = <em>1.0λ</em> = 정수 × λ`).
  - 나머지 수치는 `.minis .mini`(이름 + 값) 2~6칸. 예제 확인 줄(`Lab.check('exCheck', …)`)은 카드 맨 아래.
- **관찰 단계** (`ol.steps > li.card.step`): 위에서 아래로 읽는 순서가 곧 이해의 순서다.
  - 관찰 2~4개 → 정리 1개 → 개념서 예제 → 스스로 확인. 단계마다 `data-step="① 짧은 이름"`(무대 오른쪽 아래 표시에 쓰임)과 `.kind`(관찰 1, 핵심 정리, 개념서 예제, 스스로 확인).
  - 관찰 카드: `h3` 에 **관찰한 사실 한 문장**(예: “먼저 닿은 끝부터 느려진다”), `p` 에 무대에서 무엇을 보면 되는지, 필요하면 그 관찰과 짝인 그래프(`canvas.flat`)와 짧은 설명(`.cap`), 그리고 무대를 그 장면으로 바꾸는 버튼(`.acts`).
  - 예전 오른쪽 패널의 그래프는 그것을 설명하는 관찰 카드 안으로 옮긴다. 예전 「개념 정리」 카드 3개와 비교 한 줄(`.compare`)의 내용은 관찰 카드와 정리 카드에 나눠 담는다(내용을 버리지 않는다).
  - 정리 카드(`.step.sum`): 핵심 식과 관계 2~4줄(`ul`). 자주 하는 실수가 있으면 여기 한 줄.
  - 개념서 예제(`.step.ex`): 예제 문제, `data-try="ex"` 버튼(예제 상황 = 기본값), 풀이는 `details.ans`.
  - 스스로 확인: 나머지 문항을 `.q` 로 하나씩(문제 `h3`, 상황 버튼, `details.ans` 답).
- **단계 버튼**
  - 상황 전체를 바꾸는 버튼은 `data-try="키"` 로 하고 페이지 스크립트의 `Lab.tries({키: () => {…}}, after)` 에 넣는다. 같은 키를 여러 버튼이 써도 된다.
  - 조작판의 버튼을 대신 눌러 주기만 하면 되는 것은 `data-do` 로 쓴다: `data-do="click:#step"`, `data-do="check:#cHuy"`, `data-do="click:[data-m2=glass]"`, `data-do="set:#th=45"` (세미콜론으로 여러 개). 숫자로 시작하는 속성 값은 따옴표로 감싼다: `data-do='click:[data-speed="0.5"]'`.
- **조작** (`.dock`)
  - 첫 줄(`.r1`): 재생(`Lab.play`) + **가장 중요한 조작 하나**(대개 핵심 변수 막대 `.slider`, 장면이 여럿이면 장면 버튼 묶음) + 시트 버튼(`#sheetBtn`). 폰에서도 한 줄에 들어가야 한다(폰에서는 `.lg` 글자가 숨고 `.sm` 글자가 보인다).
  - 나머지는 시트(`.sheet`)에 넣는다. 넓은 화면에서는 시트가 첫 줄 아래에 그냥 펼쳐지고, 좁은 화면에서는 시트 버튼으로 아래에서 올라온다. 시트 버튼과 제목은 내용에 맞게 쓴다(매질·보기, 장면·보기 …).
  - 공식의 변수는 막대(`Lab.slider` 또는 `input[type=range]`), 상황 전환은 버튼 묶음(`.group` + `Lab.group`), 켜고 끄기는 `.chk`. 끌면 직관적인 것은 `Lab.pointer` 로 끌게 한다.
  - 막대 이름은 짧게(“입사각 θ₁”). 긴 설명(“무대의 광원을 끌어도 된다” 등)은 관찰 카드 글로 옮긴다.
- **맨 위**: 제목 아래 `.question` 에 이 개념의 질문(JSON 의 question)을 Q 로 한 줄. 예전의 긴 리드 글은 관찰 1에 녹인다.

## 화면 규칙
- 색은 `Lab.C` 토큰만 쓴다. 투명도는 `Lab.alpha`, 픽셀 계산은 `Lab.rgb`, 빛의 실제 색은 `Lab.wlColor` 를 쓴다.
  - 의미 색: vel(파랑) = 진행·물체·광선, acc(초록) = 결과·보강, force(빨강) = 힘·(+), neg(빨강) = 음수·상쇄, energy(주황) = 에너지, violet = 장·진폭, copper = 관찰 대상·치수.
- 캔버스 글자는 `Lab.text` / `Lab.rich`(아래첨자) / `Lab.tag`(바탕 있는 이름표)를 쓴다. 13px 이상이다.
  - 굵기 `w`: **기본 500**(눈금·설명), **600** 이름표·값, **700** 무대에서 정말 중요한 것 하나(예: 매질 이름). 모든 글자를 700 으로 쓰지 않는다.
  - 숫자도 본문 글꼴이다(`mono` 옵션은 남아 있지만 글꼴이 같다).
- 주요 곡선 굵기는 2.6 이상, 점 반지름은 4 이상으로 한다.
- **무대 크기**
  - 넓은 화면: 페이지 CSS 의 `#stage{aspect-ratio:…}` 를 따르되, 조작 줄까지 화면에 들어오게 lab.css 가 높이를 줄일 수 있다(그러면 무대가 조금 납작해진다). 그림은 늘 `W`·`H` 에 맞춰 그린다.
  - 좁은 화면(가로 999px 이하): 무대 높이는 `--stage-h` 로 정해진다. 아이패드 세로 `min(80vw, 42vh)`(약 790 × 500), 폰 `min(100vw − 32px, 42vh)`(약 **358 × 354, 거의 정사각형**). 폰 배치(`W < 520`)는 이 정사각형에 다 들어가게 그린다. 정말 더 높아야 하면 페이지 CSS 에서 `.bench{--stage-h:…}` 로 조금만 늘린다(폰 화면에서 노트를 읽을 자리가 줄어든다).
  - 납작한 무대: 폰 가로 화면(약 810 × 300)이나 가로 999px 남짓한 창(약 965 × 336)은 `W ≥ 520` 이라 넓은 배치로 그려지지만 높이가 아주 낮다. 이름표를 줄이거나 높이에 맞춰 크기를 정해 겹치지 않게 한다.
  - 그리기 함수에서 오류가 나도 `Lab.loop` 는 멈추지 않지만(오류는 콘솔에 한 번 찍힌다), 크기가 음수가 되지 않게 하한을 둔다.
- 폰 폭(`W < 520`)에서는 배치를 따로 잡는다. HUD(왼쪽 위), 지금 단계 표시(오른쪽 아래), 눈금이 그림과 겹치지 않게 한다. 범례는 좁은 화면에서 시트 안으로 옮겨지므로 무대에서 사라진다.
- `.btn`, `.ctl-label`, `.chk`, 범례의 항목(`.legend > span`) 안에 `<sub>` 를 쓰면 글자를 `<span>` 으로 감싼다(flex 라서 따로 떨어진다). 범례 견본은 항목 바로 아래의 `<b>`(선)·`<i>`(점)다.
- 좁은 화면인지는 `matchMedia('(max-width: 999px)')` 로 안다(이때 범례는 시트 안에 있다).
- 무대 위 고정 자리: HUD 알약은 위에서 약 12~44px(왼쪽부터), 지금 단계 표시(`#nowstep`)는 오른쪽 아래 약 38px 높이. 그림의 중요한 글자를 이 자리에 두지 않는다.
- 버튼 안 `.lg`·`.sm` 글자의 양 끝에는 띄어쓰기를 넣지 않는다(flex 간격과 겹쳐 「얇은  막」처럼 벌어진다).
- `.r1` 의 시트 버튼은 늘 오른쪽 끝에 붙는다. “y-t”, “y-x” 처럼 붙임표에서 줄이 바뀌면 안 되는 말은 `<span class="nw">` 로 감싼다.
- `Lab.reduceMotion` 이면 처음에 멈춘 상태로 연다.
- 원고와 같은 기호·상수를 쓴다(c = 3 × 10⁸ m/s, h = 6.6 × 10⁻³⁴ J·s …). 그림을 과장했으면 화면에 밝힌다.

## 확인
1. `node --test tests/<ID>-model.test.cjs` (전체는 `node --test tests/*.test.cjs`)
2. `python3 -m http.server` 로 띄운 뒤 헤드리스 Chromium(Playwright)으로 찍어 직접 본다.
   - 크기·테마: 1366×900 밝게(첫 화면, 관찰 ③쯤 내린 화면), 1180×820 어둡게, 820×1180 밝게(내린 화면), 390×844 밝게(첫 화면, 내린 화면)·어둡게(시트 연 화면)
   - 내린 화면에서 무대와 첫 조작 줄이 위에 붙어 있고, 지금 읽는 단계에 테두리와 무대 표시가 생기는지
   - `data-try` 장면마다 한 번씩, `data-do` 버튼도 한 번씩
   - 가로 넘침 0, 콘솔 오류 0
3. 물리 수치를 따로 계산해 화면 값(특히 「지금 값」 카드의 식)과 맞춰 본다.

## 자료
- 원고(개념 설명·그림·예제·개념 체크)의 원본은 사용자 구글 드라이브 `시험준비/4_그림물리_웹사이트/그림물리_원본_코드.zip` 의 `cx/<단원>.py`, `qz/<단원>.py` 이다.
- 개념서 그림은 공개 사이트 `https://meangyulim.github.io/visual-physics/assets/img/<단원>_s<절>_<a|b|c>.webp` 에 있다.
- `physics_concepts.json` 의 `page` 는 개념서 웹 페이지의 해당 절이다.

## 공식 지도
2022 개정 교육과정의 물리 과목 셋(물리학 · 역학과 에너지 · 전자기와 양자)마다 공식을 유도 관계로 이은 지도다(`physics/formulas/`). **과목이 맨 앞이다.** 열면 물리학이 나오고, 맨 위 탭으로 과목을 바꾼다. 「전체」는 세 과목을 한 지도에 잇는다. 「임용」 키를 켜면 「임용 물리」 과목이 하나 더 생긴다. 첫 화면 머리판의 「공식 지도」 카드로 들어간다. 카드의 작은 그림과 과목별 공식 수는 `data/formulas.json` 과 `formulas/formulas-graph.js` 로 그리므로 공식을 더하면 저절로 바뀐다. 개념 실험 페이지와 따로 돌아가며, `kit/lab.css` 의 토큰만 빌려 쓴다.

- **파일**
  - `physics/data/formulas.json`: 2022 개정 세 과목의 공식. 지도와 유도 과정이 이 파일에서 나온다.
  - `physics/data/formulas-exam.json`: 임용 물리 공식. 같은 모양이고, 키를 처음 켤 때만 불러온다.
  - `physics/data/formulas.glyphs.json` · `formulas-exam.glyphs.json`: 카드 크기와 수식 글자의 자리. **손으로 고치지 않는다.** `node physics/formulas/build-glyphs.cjs` 가 만든다(Playwright 와 인터넷이 있어야 한다).
  - `physics/formulas/index.html`(뼈대) · `map.css`(모양) · `map.js`(과목·보기·움직임·패널·찾기·주소) · `paint.js`(캔버스에 그리기) · `formulas-graph.js`(배치·찾기·과목 뽑기 같은 순수 계산, 테스트도 같이 씀)
  - 수식은 KaTeX(`katex@0.16.22`, jsdelivr) 모양이다. 지도 카드는 미리 재어 둔 글자를 KaTeX 글꼴로 캔버스에 찍고, 패널과 찾기 결과만 KaTeX 를 돌린다. 판을 올리면 `package.json` 의 개발 의존성도 같이 올리고 glyphs 를 다시 만든다.
- **과목 → 영역 → 단원**(교육부 고시 제2022-33호 [별책 9])
  - `subjects`(과목. `id`: P 물리학 · M 역학과 에너지 · E 전자기와 양자 · X 임용 물리) → `bigUnits`(영역) → `units`(성취기준 한두 개, `std: ["12물리01-01"]`) → 공식의 `unit`. 공식 하나는 과목 하나에만 든다(먼저 배우는 과목에). 공식이 없는 성취기준도 단원은 두고 `note` 에 까닭을 적는다.
  - **과목마다 색이 하나다**(`color`): 1 파랑 물리학 · 3 초록 역학과 에너지 · 2 보라 전자기와 양자 · 4 먹색 임용 물리. 카드, 탭, 칩, 작은 지도가 모두 이 색을 쓴다. 출발점은 과목과 상관없이 구리색이다. 영역 색은 과목 색과 같게 둔다.
  - `scope: "deep"` = 심화(성취기준에 따로 나오지 않거나 정성적으로만 다룸. 과목 하나만 볼 때 카드 귀퉁이에 「심화」). `why` 에 까닭을 적는다(비우면 기본 문장).
  - 예전 교육과정에는 있었지만 2022 세 과목에 없는 공식은 `formulas-exam.json` 의 관련 임용 단원에 `scope: "out"` 과 `why` 를 적어 둔다.
  - id 앞부분(`I2.` 등)은 예전 단원 번호가 남은 것이라 지금 단원과 다를 수 있다. **주소에 쓰이므로 바꾸지 않는다.** 과목과 단원은 `unit` 만 본다.
- **임용 키**: `FG.compose(고교, 임용 또는 null)` 이 화면에 나올 공식을 고른다. 켜면 `ext: true` 인 임용 공식이 더해진다. 고교 → 임용 선만 있고 거꾸로는 없다. 고른 공식이 없을 때 켜면 「임용 물리」로 바로 간다. 전체 · 분야별에서는 고교 공식 아래로 이어지고 고교 공식의 자리는 바뀌지 않는다. `exam: ["2024B"]` 는 그 소재가 나온 학년도·전공 A/B 다(2020~2024 문제지를 직접 확인한 것만 적는다). 이 키는 보기 단추일 뿐 자물쇠가 아니다(정적 사이트라 데이터 파일은 누구나 받을 수 있다).
- **노드(공식)** 하나: `id`, `unit`, `field`(분야), `name`, `role`, `tex`, `concepts`(관련 개념 ID), 있으면 `forms`(같은 식의 다른 꼴), `calc`(참고: 미적분), `note`, `keys`(찾기 낱말), `scope`·`why`.
  - `role: "basis"` 출발점(정의·법칙): `basis: {type, what, check}`. `type` 은 정의·법칙·실험 법칙·원리·모형·측정값 가운데 하나. `what` 은 무엇을 정한 것인지, `check` 는 무엇으로 확인하는지. 들어오는 간선이 없어야 한다.
  - `role: "derived"`(유도) · `"applied"`(응용): `steps: [{tex, say, uses}]`. 한 줄 = LaTeX 한 줄 + 한국어 설명 한 줄. `uses` 는 그 줄에 쓴 앞 공식의 id 들이다(화면에서 칩이 된다). 말로만 하는 줄은 `tex` 를 빼도 된다. 같은 과목 안에서 응용 공식을 다시 쓰는 유도 공식이 있으면 그 응용도 「유도」로 둔다.
- **간선** `edges: [{from, to, kind}]`: `kind` 는 `kinds` 의 키. **한 노드의 `uses` 를 모두 모은 것과 그 노드로 들어오는 간선의 `from` 이 정확히 같아야 한다.** 과목을 넘나드는 간선도 그대로 적는다.
- **내용 기준**: 고교 공식은 고교 수준(대수, 그래프의 넓이·기울기, 기하·벡터 분해)으로 유도하고, 미적분이 더 자연스러우면 `calc` 에 따로 둔다. 임용 공식은 미적분·벡터 해석을 그대로 쓴다. 고교에서 결과로만 쓰는 것은 그렇다고 단계 설명에 밝힌다. 용어는 교육과정을 따른다(위치 에너지, 시간 팽창).
- **무엇을(과목 탭) × 어떻게(보기 셋)**. 어느 배율에서나 수식이 보이고, 확대·축소를 하지 않아도 쓸 수 있어야 한다.
  - **과목 하나 · 단원별**(처음 화면, `pageLayout`): 화면 폭에 맞춘 쪽지. 위아래로만 넘긴다. 영역 = 큰 상자, 성취기준 = 그 안의 상자. 한 줄에 상자를 1~3개씩, 전체 높이가 낮아지게 나눈다(길쭉한 상자는 벌점). 상자 밖의 공식을 쓰면 상자 맨 위에 **둥근 이름표**로 두고 점선으로 잇는다. 이름표를 누르면 그 공식으로 간다(다른 과목이면 과목도 바뀐다). 그래서 상자를 넘나드는 긴 선이 없다.
  - **전체 · 단원별**(`layout`): 과목 = 세로 줄, 영역 = 가로 띠, 성취기준 = 상자. 자유롭게 옮겨 다니는 지도.
  - **분야별**(`fieldLayout`): 분야 하나 = 세로 레인. 위에서 아래로 출발점 띠 → 유도 → 응용 → (전체에서 키를 켜면) 임용 칸. 공식은 언제나 부모보다 아래에 있고 될 수 있는 대로 위로 당긴다(`settle`). 레인 순서는 분야 사이 선이 가장 짧은 순서를 부분집합 동적 계획법으로, 줄 안의 자리는 무게중심 + PAVA 로 구한다. 과목 하나만 볼 때는 다른 과목에서 온 공식이 레인 위쪽에 이름표로 붙는다. 분야 묶음(`fieldGroups`) 이름은 과목·영역 이름과 겹치지 않게 짓는다.
  - **공식표**(`sheetLayout`): 선 없이 카드만 촘촘하게. 과목 하나면 성취기준마다, 전체면 분야마다 묶는다.
  - **뿌리만 모아 보기**(`chainLayout`, 패널 단추): 고른 공식의 조상 전부와 바로 이어지는 공식만 한눈에 모은다(과목을 가리지 않는다).
- **움직이기**: 끌기·휠 = 이동, 두 손가락·Ctrl+휠·단추 = 확대. 둘째 줄의 영역(분야) 단추로 바로 가고, 같은 과목 탭을 다시 누르면 맨 위로 간다. 멀리서, 또는 이름표에 마우스를 올리면 그 공식이 크게 뜬다. 휴대폰에서는 보기 셋과 임용 키가 「단원별 ▾」 단추 안에 들어간다.
- **그리기(`paint.js`)**: DOM 카드를 쓰지 않는다. 지도를 512px 조각으로 나눠 한 번만 그리고, 끌거나 확대하는 동안에는 조각을 옮기고 늘이기만 한다. 배율이 멎으면 그 배율로 새 조각을 그린다. 조각은 `bitmaprenderer` 캔버스로 넘긴다(보통 2d 캔버스는 그래픽 가속이 없으면 옮길 때마다 화소를 복사해 느리다). 긴 선은 토막 내어 조각에 걸리는 곳만 긋는다. 여기를 고치면 CPU 4배 느리게 한 상태로 끌기·확대 프레임을 꼭 다시 잰다.
- **늘리는 순서**: ① 데이터 파일에 노드(`unit`·`field` 포함)와 간선을 더한다 → ② `npm install`(처음 한 번) 뒤 `node physics/formulas/build-glyphs.cjs` → ③ `node --test tests/formulas-*.test.cjs` → ④ `python3 -m http.server` 로 띄워 폰(390×844)·아이패드(820×1180, 1180×820)·데스크톱(1366×900)에서 과목마다 세 보기와 임용 켬·끔을 눌러 본다.
- **테스트** (`tests/formulas-data.test.cjs`, `formulas-katex.test.cjs`, `formulas-graph.test.cjs`, `formulas-field.test.cjs`): 성취기준이 빠짐없이 한 번씩 있다 · 공식마다 과목이 하나다 · 순환이 없고 모든 유도가 출발점에 닿는다 · `uses` = 들어오는 간선 · 끈 화면이 숨은 공식에 기대지 않는다 · glyphs 가 데이터와 맞는다 · 모든 LaTeX 가 KaTeX 로 렌더링된다 · 배치마다 카드와 이름표가 겹치지 않고 선이 아래로 내려간다 · 쪽지의 상자가 교육과정 차례대로 놓인다 · 레인 순서가 가장 좋은 순서다.
- **주소**: `formulas/#s=<P|M|E|X|A>&m=<u|f|s>&x=1&f=<공식 id>`. `s` 과목(A = 전체), `m` 보기(단원별·분야별·공식표), `x=1` 임용 켬, `f` 고른 공식. 자리는 쪽지면 `u=<단원 또는 분야>`, 지도면 `c=<가운데 x>,<가운데 y>,<배율>`. 모두 빼도 된다. 개념 실험 페이지에서 보낼 때는 `formulas/#f=I2.mcons` 처럼 쓰면 그 공식의 과목으로 열린다. 과목이 없는 예전 주소 `#m=f&f=<id>` 는 전체로 열린다.
