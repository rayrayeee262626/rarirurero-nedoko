"""Build crawler-readable result pages without a Worker, database, or login."""
from pathlib import Path
import json,html,re
ROOT=Path(__file__).resolve().parents[1]/'managed-sites/rarirurero-tapping/dist'
ORIGIN='https://rarirurero-tapping-public.pages.dev'
forms=json.loads((ROOT/'manifest.json').read_text())
for form in forms:
 id=str(form['id']);assert re.fullmatch(r'[0-9]+',id)
 name=html.escape(form['name'],quote=True)
 image=html.escape(ORIGIN+'/'+form['image'],quote=True)
 url=ORIGIN+'/share/'+id+'/'
 title=name+'になった！｜らりるれろタッピング'
 description='10秒タップの変身結果は「'+name+'」！ あなたはどの姿になる？'
 page=f'''<!doctype html><html lang="ja"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="らりるれろタッピング">
<meta property="og:title" content="{title}"><meta property="og:description" content="{description}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{image}"><meta property="og:image:alt" content="{name}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{description}"><meta name="twitter:image" content="{image}"><meta name="twitter:image:alt" content="{name}">
<link rel="stylesheet" href="/share.css"><script type="module" src="/share-page.js"></script></head>
<body><main><p class="label">らりるれろタッピング · 変身結果</p>
<p id="shared-score" hidden></p><h1>{name}になった！</h1>
<img class="result-image" src="/{html.escape(form['image'],quote=True)}" alt="{name}">
<p class="tagline">10秒タップで、何になる？</p><a class="play" href="/">自分も遊ぶ →</a>
</main></body></html>'''
 out=ROOT/'share'/id/'index.html';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(page)
print(f'Built {len(forms)} static result-sharing pages with image metadata')
