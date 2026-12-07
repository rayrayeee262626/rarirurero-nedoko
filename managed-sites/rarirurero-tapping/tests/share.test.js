import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const forms=JSON.parse(readFileSync('dist/manifest.json','utf8'));
test('all forty static result pages expose correct X and Open Graph images without JavaScript',()=>{
 assert.equal(forms.length,40);
 for(const f of forms){
  const html=readFileSync(`dist/share/${f.id}/index.html`,'utf8');
  assert.ok(html.includes(`<meta name="twitter:card" content="summary_large_image">`));
  assert.ok(html.includes(`<meta name="twitter:image" content="https://rarirurero-tapping-public.pages.dev/${f.image}">`));
  assert.ok(html.includes(`<meta property="og:image" content="https://rarirurero-tapping-public.pages.dev/${f.image}">`));
  assert.ok(html.includes(f.name+'になった！'));
  assert.ok(html.includes(`https://rarirurero-tapping-public.pages.dev/share/${f.id}/`));
  assert.ok(existsSync('dist/'+f.image));
 }
});
