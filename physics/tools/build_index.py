"""물리 실험실 페이지 갱신: python3 physics/tools/build_index.py

실험의 이름 · 바꾸는 것 · 변하는 것 · 차례는 physics/data/labs.json 한 곳에만 적는다. 이 스크립트는 그것을 읽어서

- 실험마다 index.html 을 새로 만든다(<ID>-scene.js 가 있어야 한다). 이 파일은 손으로 고치지 않는다.
- 실험이 있는 개념을 physics/data/built.json 에 적는다(공식 지도와 첫 화면이 읽는다).

실험을 새로 만들거나 이름 · 차례를 바꾸면 한 번 돌린다. 여러 번 돌려도 결과는 같다."""
import html, json, os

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
labs = DATA['labs']
order = {c['id']: i for i, c in enumerate(load('physics_concepts.json')['concepts'] + load('concepts_advanced.json')['concepts'])}
formulas = load('formulas.json')['nodes']


def folder(i):
    unit, no = i.split('-')
    return os.path.join(ROOT, unit, no)


def href(a, b):
    """실험 a 에서 실험 b 로 가는 상대 주소"""
    (ua, _), (ub, nb) = a.split('-'), b.split('-')
    return f'../{nb}/' if ua == ub else f'../../{ub}/{nb}/'


FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap">')


def page(x, nxt):
    i = x['id']
    js = lambda v: json.dumps(v, ensure_ascii=False).replace('</', '<\\/')
    more = [{'href': f"../../formulas/#f={n['id']}", 'name': n['name']} for n in formulas if i in n['concepts']][:3]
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


for n, x in enumerate(labs):
    if not os.path.exists(os.path.join(folder(x['id']), f"{x['id']}-scene.js")):
        raise SystemExit(f"{x['id']}: 장면 파일 {x['id']}-scene.js 가 없다")
    save(os.path.join(folder(x['id']), 'index.html'), page(x, labs[(n + 1) % len(labs)]))

built = sorted((x['id'] for x in labs), key=order.get)
save(os.path.join(ROOT, 'data', 'built.json'), json.dumps({'built': built}, ensure_ascii=False, indent=1))
print(f'실험 {len(built)}개')
