import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,copyFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
let playwright;
try{playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');}
catch{throw Error('Install Playwright or set PLAYWRIGHT_MODULE to an existing module directory.');}
const [inputArg,recordsArg]=process.argv.slice(2);
if(!inputArg||!recordsArg)throw Error('Usage: node scripts/verify.mjs output.html records-dir [--webkit]');
const input=resolve(inputArg),records=resolve(recordsArg);
mkdirSync(records,{recursive:true});
const isolated=mkdtempSync(resolve(tmpdir(),'clean-html-'));
const file=resolve(isolated,'reader.html');copyFileSync(input,file);
assert.deepEqual(readdirSync(isolated),['reader.html']);
const html=readFileSync(file,'utf8');
const build=existsSync(input+'.build.json')?JSON.parse(readFileSync(input+'.build.json','utf8')):null;
const expected=(html.match(/<figure class="slide"/g)||[]).length;
if(build)assert.equal(expected,build.images);
const report={input,bytes:Buffer.byteLength(html),isolated,isolatedFiles:readdirSync(isolated),expectedImages:expected,cases:[],limitation:'Actual iOS/KakaoTalk attachment preview was not tested.'};
const server=createServer((req,res)=>{if(req.url!=='/reader.html'){res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(readFileSync(file));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));server.unref();
const local=`http://127.0.0.1:${server.address().port}/reader.html`;
try{
 for(const engine of process.argv.includes('--webkit')?['chromium','webkit']:['chromium']){
  const browser=await playwright[engine].launch({headless:true});
  try{
   for(const [label,width,height,javaScriptEnabled] of [['pc',1440,1000,true],['mobile',390,844,true],['no-js',390,844,false]]){
    const context=await browser.newContext({viewport:{width,height},javaScriptEnabled,offline:engine==='chromium'});
    try{
     const page=await context.newPage(),requests=[],errors=[];
     page.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(r.url());});
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(engine==='chromium'?pathToFileURL(file).href:local,{waitUntil:'load'});
     await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.slide img')].map(i=>i.decode()));});
     const state=await page.evaluate(()=>({
      title:document.querySelector('h1').textContent,
      language:document.documentElement.lang,
      contentsLabel:document.querySelector('.mobile-menu').textContent,
      closeLabel:document.querySelector('#zoom button').textContent,
      imageCount:document.querySelectorAll('.slide img').length,
      images:[...document.querySelectorAll('.slide img')].map(i=>({loaded:i.complete&&i.naturalWidth>0,width:i.getBoundingClientRect().width,height:i.getBoundingClientRect().height,loading:i.loading})),
      paragraphs:document.querySelectorAll('.text p').length,
      typesettingErrors:[...document.querySelectorAll('[data-typesetting-error]')].map(e=>e.dataset.typesettingError),
      leadWidths:[...document.querySelectorAll('.lead>p')].map(p=>({width:p.getBoundingClientRect().width,mode:p.dataset.widthMode,consecutive:p.previousElementSibling?.tagName==='P',previousWidth:p.previousElementSibling?.getBoundingClientRect().width})),
      chapters:document.querySelectorAll('.chapter').length,
      tocLinks:[...document.querySelectorAll('.toc a')].map(a=>({href:a.getAttribute('href'),exists:!!document.getElementById(a.hash.slice(1))})),
      overflow:document.documentElement.scrollWidth>innerWidth,
      externalResources:[...document.querySelectorAll('img[src],source[srcset],script[src],link[href]')].map(e=>e.getAttribute('src')||e.getAttribute('srcset')||e.getAttribute('href')).filter(u=>!u.startsWith('data:')),
      cssExternalURLs:[...document.querySelectorAll('style')].flatMap(s=>[...s.textContent.matchAll(/url\(['"]?([^)'"\s]+)/g)].map(m=>m[1])).filter(u=>!u.startsWith('data:')),
      fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),
      toggle:{width:document.querySelector('.theme-toggle').offsetWidth,height:document.querySelector('.theme-toggle').offsetHeight,text:document.querySelector('.theme-toggle').textContent}
     }));
     assert.equal(state.imageCount,expected);
     if(build?.lang){
      assert.equal(state.language,build.lang);
      assert.equal(state.contentsLabel,build.lang==='en'?'Contents':'목차');
      assert.equal(state.closeLabel,build.lang==='en'?'Close ×':'닫기 ×');
     }
     assert(state.images.every(i=>i.loaded&&i.width>0&&i.height>0&&i.loading==='eager'));
     assert.equal(state.overflow,false,'Horizontal overflow');
     assert.deepEqual(state.externalResources,[]);
     assert.deepEqual(state.cssExternalURLs,[]);
     assert.deepEqual(errors,[]);
     assert.deepEqual(state.typesettingErrors,[]);
     if(javaScriptEnabled)for(const p of state.leadWidths){
      if(p.consecutive){assert.equal(p.mode,'inherited');assert(Math.abs(p.width-p.previousWidth)<.5,'Consecutive lead paragraphs must share a width.');}
     }
     assert.equal(requests.length,1,'Only the HTML document may be requested.');
     assert(state.chapters>0&&state.tocLinks.every(a=>a.exists));
     assert.deepEqual(state.toggle,{width:48,height:26,text:''});
     assert(state.fonts.every(f=>f.status==='loaded'));
     if(javaScriptEnabled){
      await page.locator('.theme-toggle').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      await page.locator('.theme-toggle').click();
      if(width<760){await page.locator('.mobile-menu').click();assert(await page.locator('.toc').isVisible());}
      await page.locator('.toc a').last().click();
      assert.equal(new URL(page.url()).hash,state.tocLinks.at(-1).href);
      if(expected){
       await page.locator('.image-open').first().click();assert(await page.locator('#zoom').isVisible());
       await page.locator('#zoom img').evaluate(i=>i.decode());
       await page.screenshot({path:resolve(records,`${engine}-${label}-zoom.png`)});
       await page.locator('#zoom button').click();assert(!(await page.locator('#zoom').isVisible()));
      }
      state.interactions=true;
     }
     await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
     await page.screenshot({path:resolve(records,`${engine}-${label}.png`)});
     if(expected){await page.locator('.slide').last().scrollIntoViewIfNeeded();await page.screenshot({path:resolve(records,`${engine}-${label}-image.png`)});}
     report.cases.push({engine,label,transport:engine==='chromium'?'offline-file':'localhost-http (Windows WebKit file navigation limitation)',javaScriptEnabled,...state,requests,errors});
    }finally{await context.close();}
   }
  }finally{await browser.close();}
 }
}finally{server.close();}
writeFileSync(resolve(records,'verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({file:basename(input),bytes:report.bytes,images:expected,cases:report.cases.length,records},null,2));
