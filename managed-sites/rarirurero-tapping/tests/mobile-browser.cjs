const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'../dist');
 const server=http.createServer(async(req,res)=>{try{const file=path.join(root,new URL(req.url,'http://local').pathname.endsWith('/')?new URL(req.url,'http://local').pathname+'index.html':new URL(req.url,'http://local').pathname);if(!file.startsWith(root+path.sep))throw Error();const data=await fs.readFile(file);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html');res.end(data);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
 for(const viewport of [{width:360,height:640},{width:390,height:700}]){
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await context.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.fulfill({status:200,body:''}));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  assert.equal(await page.locator('#share-x').isVisible(),false);
  await page.locator('#robot').evaluate(img=>img.decode());
  await page.evaluate(()=>document.getElementById('start').addEventListener('click',()=>window.testStartedAt=performance.now(),{capture:true,once:true}));
  await page.locator('#start').tap();
  const target=await page.locator('#character').boundingBox();
  const cdp=await context.newCDPSession(page);
  const frames=[];let sent=0;
  for(let i=0;i<130;i++){
   if(await page.evaluate(()=>performance.now()-window.testStartedAt>7500))break;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:target.x+target.width/2,y:target.y+target.height*.6}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});sent++;
   if(i%5===0)frames.push(await page.evaluate(()=>{const r=document.getElementById('robot').getBoundingClientRect(),a=document.getElementById('arena').getBoundingClientRect();return {transform:document.querySelector('.reaction-motion').style.transform,inside:r.left>=a.left-1&&r.right<=a.right+1&&r.top>=a.top-1&&r.bottom<=a.bottom+1,animations:document.getElementById('robot').getAnimations().length,effects:document.querySelectorAll('.reaction-back>* , .reaction-front>*').length};}));
   await page.waitForTimeout(16);
  }
  assert.ok(new Set(frames.map(f=>f.transform)).size>12,'Character must keep moving during rapid taps');
  assert.ok(frames.every(f=>f.inside),'Full character image stays within stage');
  assert.ok(frames.every(f=>f.effects<=24),'Effect count bounded');
  await page.waitForFunction(()=>document.querySelector('.machine.result'),{},{timeout:14000});
  assert.ok(sent>=30,'Sufficient continuous touches within the real deadline');
  assert.ok((await page.locator('#message p').textContent()).startsWith(sent+'回タップ！'),'Each in-time physical touch counts exactly once');
  const score=await page.locator('#score').textContent();
  const forms=JSON.parse(await fs.readFile(path.join(root,'manifest.json'),'utf8'));
  assert.equal(forms.length,40);
  const expected=forms[Number(score.replaceAll(',',''))%forms.length];
  assert.equal(await page.locator('#message .result-points').textContent(),score+'ポイント獲得！');
  assert.ok(await page.locator('#message').evaluate(e=>e.firstElementChild.classList.contains('result-points')));
  assert.ok(await page.locator('#start').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
  assert.equal(await page.locator('#message .result-form').textContent(),expected.name+'になった！');
  const share=page.locator('#share-x');assert.ok(await share.isVisible());
  const href=new URL(await share.getAttribute('href'));
  assert.equal(href.origin,'https://x.com');assert.equal(href.pathname,'/intent/post');
  const resultURL=new URL(href.searchParams.get('url'));
  assert.equal(resultURL.origin,'https://rarirurero-tapping-public.pages.dev');
  assert.equal(resultURL.pathname,'/share/'+expected.id+'/');
  assert.equal(resultURL.searchParams.get('score'),score.replaceAll(',',''));
  const shared=await context.newPage();
  await shared.goto(`http://127.0.0.1:${server.address().port}${resultURL.pathname}${resultURL.search}`);
  assert.equal(await shared.locator('#shared-score').textContent(),score+'ポイント獲得！');
  assert.equal(await shared.locator('h1').textContent(),expected.name+'になった！');
  await shared.locator('.result-image').evaluate(img=>img.decode());
  assert.equal(await shared.locator('.play').getAttribute('href'),'/');
  await shared.close();
  assert.equal(href.searchParams.get('text'),`らりるれろタッピングで${score}ポイント獲得！\n${expected.name}になった！\n#らりるれろタッピング`);
  assert.ok(await share.evaluate(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}));
  const popupPromise=page.waitForEvent('popup');await share.tap();const popup=await popupPromise;
  await popup.waitForLoadState();assert.equal(new URL(popup.url()).searchParams.get('text'),href.searchParams.get('text'));await popup.close();

  assert.ok((await page.locator('#robot').getAttribute('src')).endsWith(expected.image));
  await page.locator('#robot').evaluate(img=>img.decode());
  assert.ok(await page.locator('#robot').evaluate(img=>img.naturalWidth>0));
  // All supplied candidates decode in an actual browser, without preloading during gameplay.
  await page.evaluate(async forms=>{
   let next=0;await Promise.all(Array.from({length:6},async()=>{while(next<forms.length){const f=forms[next++];const img=new Image();img.src=f.image;await img.decode();if(!img.naturalWidth)throw Error(f.image);}}));
  },forms);

  await page.touchscreen.tap(target.x+target.width/2,target.y+target.height*.6);
  assert.equal(await page.locator('#score').textContent(),score,'Result cannot receive points');
  assert.equal(await page.locator('.reaction-motion').evaluate(e=>e.style.transform),'','Motion clears after finish');
  await page.locator('#start').tap();assert.equal(await page.locator('#score').textContent(),'0');assert.equal(await share.isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log(`PASS mobile touch ${viewport.width}x${viewport.height}: ${sent}/${sent} in-time taps, all 40 results decoded, image visible, bounded effects, deadline, replay, no browser errors`);
  await context.close();
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
