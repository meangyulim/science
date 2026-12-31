"""물리 실험실 페이지 갱신: python3 physics/tools/build_index.py

실험의 이름 · 바꾸는 것 · 변하는 것 · 차례는 physics/data/labs.json 한 곳에만 적는다. 이 스크립트는 그것을 읽어서

- 새 틀로 만든 실험(<ID>-scene.js 가 있는 폴더)의 index.html 을 새로 만든다. 이 파일은 손으로 고치지 않는다.
- 아직 예전 틀인 실험은 분야(<html data-f>) · 글꼴 · <title>, 그리고 아래 세 자리만 채운다. 나머지는 손으로 고친 그대로 둔다.
  맨 위 막대 <!-- topbar -->, 제목 <!-- title -->, 끝의 이전 · 다음 <!-- nextprev -->
- 실험이 있는 개념을 physics/data/built.json 에 적는다(공식 지도와 첫 화면이 읽는다).

실험을 새로 만들거나 이름 · 차례를 바꾸면 한 번 돌린다. 여러 번 돌려도 결과는 같다."""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
esc = html.escape


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def save(path, text):
    """달라졌을 때만 쓴다"""
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else None
    if old != text:
        open(path, 'w', encoding='utf-8').write(text)
        print('씀', os.path.relpath(path, ROOT))


DATA = load('labs.json')
labs, fields = DATA['labs'], DATA['fields']
order = {c['id']: i for i, c in enumerate(load('physics_concepts.json')['concepts'] + load('concepts_advanced.json')['concepts'])}   # 예전 번호의 차례. 성취기준으로 번호를 붙인 새 실험은 labs.json 차례로 그 뒤에 둔다
formulas = load('formulas.json')['nodes']
exam = load('formulas-exam.json')['nodes']   # 임용 물리의 공식. labs.json 의 formulas 에 적은 것만 이어 준다


def folder(i):
    unit, no = i.split('-')
    return os.path.join(ROOT, unit, no)


def href(a, b):
    """실험 a 에서 실험 b 로 가는 상대 주소"""
    (ua, _), (ub, nb) = a.split('-'), b.split('-')
    return f'../{nb}/' if ua == ub else f'../../{ub}/{nb}/'


BACK = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap">')


def page(x, nxt):
    i = x['id']
    js = lambda v: json.dumps(v, ensure_ascii=False).replace('</', '<\\/')
    more = [{'href': f"../../formulas/#f={n['id']}", 'name': n['name']} for n in [n for n in formulas if i in n['concepts'] or n['id'] in x.get('formulas', [])] + [n for n in exam if n['id'] in x.get('formulas', [])]][:3]
    scripts = [f'../../kit/{f}.js' for f in ['flow'] + x.get('use', [])]
    if os.path.exists(os.path.join(folder(i), f'{i}-model.js')):
        scripts.append(f'{i}-model.js')
    scripts.append(f'{i}-scene.js')
    tags = '\n'.join(f'<script src="{s}"></script>' for s in scripts)
    more_js = '[\n    ' + ',\n    '.join(js(m) for m in more) + '\n  ]' if more else '[]'
    return f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(x['name'])} · 물리 실험실</title>
<meta name="description" content="{esc(x['ask'])}">
{FONTS}
<link rel="stylesheet" href="../../kit/flow.css">
</head>
<body>
<!-- physics/tools/build_index.py 가 만든 파일. 이름과 차례는 data/labs.json, 내용은 {i}-scene.js 에서 고친다 -->
<main id="lab"><h1>{esc(x['name'])}</h1><p>{esc(x['ask'])}</p></main>
{tags}
<script>
Flow.page({{
  id: {js(i)},
  name: {js(x['name'])},
  next: {js({'href': href(i, nxt['id']), 'name': nxt['name']})},
  more: {more_js}
}});
</script>
</body>
</html>
'''


def topbar(x, prev, nxt):
    i = x['id']
    return (f'<header class="topbar"><div class="tb">\n'
            f'  <a class="home" href="../../">{BACK}<span class="lg">실험 목록</span></a>\n'
            f'  <strong class="tname">{esc(x["name"])}</strong>\n'
            f'  <div class="pn"><a href="{href(i, prev["id"])}" rel="prev">이전</a><a href="{href(i, nxt["id"])}" rel="next">다음</a></div>\n'
            f'</div></header>')


def title(x):
    return f'<div class="title"><p class="fn">{esc(fields[x["f"]]["name"])}</p><h1>{esc(x["ask"])}</h1></div>'


def nextprev(x, prev, nxt):
    i = x['id']
    one = lambda o, rel, t: f'<a href="{href(i, o["id"])}" rel="{rel}"><small>{t}</small><b>{esc(o["name"])}</b></a>'
    return f'<nav class="nextprev" aria-label="이전 · 다음 실험">{one(prev, "prev", "이전 실험")}{one(nxt, "next", "다음 실험")}</nav>'


def fill(s, name, body):
    return re.sub(rf'(<!-- {name} -->).*?(<!-- /{name} -->)', lambda m: m.group(1) + '\n' + body + '\n' + m.group(2), s, count=1, flags=re.S)


def old_page(s, x, prev, nxt):
    s = re.sub(r'<html[^>]*>', f'<html lang="ko" data-f="{x["f"]}">', s, count=1)
    s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{esc(x["name"])} · 물리 실험실</title>', s, count=1, flags=re.S)
    s = re.sub(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">.*?display=swap">', lambda m: FONTS, s, count=1, flags=re.S)
    for name, body in (('topbar', topbar(x, prev, nxt)), ('title', title(x)), ('nextprev', nextprev(x, prev, nxt))):
        s = fill(s, name, body)
    return s


new = 0
for n, x in enumerate(labs):
    prev, nxt = labs[n - 1], labs[(n + 1) % len(labs)]
    index = os.path.join(folder(x['id']), 'index.html')
    if os.path.exists(os.path.join(folder(x['id']), f"{x['id']}-scene.js")):
        save(index, page(x, nxt))
        new += 1
    elif not os.path.exists(index):
        print('아직 장면이 없음', x['id'])
    else:
        s = open(index, encoding='utf-8').read()
        if '<!-- topbar -->' in s:
            save(index, old_page(s, x, prev, nxt))

built = sorted((x['id'] for x in labs), key=lambda i: order.get(i, len(order)))
save(os.path.join(ROOT, 'data', 'built.json'), json.dumps({'built': built}, ensure_ascii=False, indent=1))
print(f'실험 {len(built)}개 가운데 새 틀 {new}개')
