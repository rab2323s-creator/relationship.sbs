import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import http from 'node:http';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const exe=['google-chrome','google-chrome-stable','chromium','chromium-browser'].find(x=>spawnSync('which',[x]).status===0);assert.ok(exe,'Chrome or Chromium required');
const server=http.createServer((req,res)=>{
 const requested=new URL(req.url,'http://localhost');const u=requested.pathname;
 const f=path.resolve(root,'.'+u,u.endsWith('/')?'index.html':'');
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end('not found')}
 res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream'));
 const body=fs.readFileSync(f);
 if(requested.searchParams.has('static')&&f.endsWith('.html'))return res.end(body.toString('utf8').replace(/<script\b[^>]*\bsrc=["'][^"']+["'][^>]*>[\s\S]*?<\/script>/gi,''));
 res.end(body);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let profile,child,ws;const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function stopBrowser(){
 if(ws){try{ws.close()}catch{}ws=undefined}
 if(child&&child.exitCode===null&&child.signalCode===null){
  child.kill('SIGTERM');
  for(let i=0;i<20&&child.exitCode===null&&child.signalCode===null;i++)await delay(100);
  if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');
 }
 child=undefined;
 if(profile){try{fs.rmSync(profile,{recursive:true,force:true})}catch{}profile=undefined}
}
async function startBrowser(){
 const failures=[];
 for(let attempt=1;attempt<=3;attempt++){
  profile=fs.mkdtempSync(path.join(os.tmpdir(),'chatgpt-refusal-chrome-'));
  let stderr='',spawnError;
  child=spawn(exe,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
  child.stderr.on('data',v=>{stderr=(stderr+v.toString()).slice(-5000)});
  child.on('error',e=>{spawnError=e});
  const portFile=path.join(profile,'DevToolsActivePort');
  try{
   const deadline=Date.now()+30000;
   while(Date.now()<deadline){
    if(spawnError)throw spawnError;
    if(child.exitCode!==null||child.signalCode!==null)throw Error('Chrome exited: '+child.exitCode+'/'+child.signalCode);
    if(fs.existsSync(portFile)){
     try{
      const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
      if(!/^\d+$/.test(port))throw Error('Incomplete port file');
      const response=await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)});
      if(!response.ok)throw Error('DevTools HTTP '+response.status);
      const target=(await response.json()).find(t=>t.type==='page'&&t.webSocketDebuggerUrl);
      if(target){
       ws=new WebSocket(target.webSocketDebuggerUrl);
       await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('WebSocket startup timeout')),5000);
        ws.addEventListener('open',()=>{clearTimeout(timer);resolve()},{once:true});
        ws.addEventListener('error',()=>{clearTimeout(timer);reject(Error('WebSocket startup error'))},{once:true});
       });
       console.log('Chrome DevTools connected on launch attempt',attempt);
       return;
      }
     }catch(e){if(ws){try{ws.close()}catch{}ws=undefined}}
    }
    await delay(200);
   }
   throw Error('Chrome DevTools did not become ready within 30 seconds');
  }catch(e){
   const info='Launch '+attempt+': '+String(e)+'\n'+stderr;
   failures.push(info);console.warn(info);
   await stopBrowser();
  }
 }
 throw Error('Chrome startup failed after 3 attempts:\n'+failures.join('\n'));
}

try{
 await startBrowser();
 let id=0;const pending=new Map();const errors=[];
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)});
 function send(method,params={}){return new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}));setTimeout(()=>{if(pending.delete(key))reject(Error('Timeout '+method))},10000).unref()})}
 async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true});assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value}
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 await send('Network.setBlockedURLs',{urls:['https://fonts.googleapis.com/*','https://fonts.gstatic.com/*','https://www.googletagmanager.com/*','https://www.google-analytics.com/*']});
 const config=JSON.parse(fs.readFileSync(path.join(root,'seo/blog-hubs.json'),'utf8')).hubs;
 const origin='http://127.0.0.1:'+server.address().port;
 async function visit(route,width,mobile,query=''){
   errors.length=0;
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile});
   const url=origin+route+query;
   await send('Page.navigate',{url});
   let ready=false;
   for(let i=0;i<120;i++){try{if(await evaluate('document.readyState==="complete" && location.href==='+JSON.stringify(url))){ready=true;break}}catch{}await delay(100)}
   assert.ok(ready,'Page loaded: '+url);
 }
 function layout(){
   const cards=[...document.querySelectorAll('.postsGrid .hub-article-card')],issues=[];
   for(const card of cards){
     const b=card.querySelector('.post-body'),h=card.querySelector('h3'),im=card.querySelector('img');
     if(!b||!b.contains(h)||!im){issues.push('missing body');continue}
     const box=card.getBoundingClientRect(),hr=h.getBoundingClientRect(),br=b.getBoundingClientRect();
     if(hr.left-box.left<12||box.right-hr.right<12||parseFloat(getComputedStyle(b).paddingLeft)<12)issues.push('card text padding');
     if(br.width>box.width+2||card.scrollWidth>card.clientWidth+3)issues.push('card overflow');
     if(im.getBoundingClientRect().width>box.width+2)issues.push('image overflow');
   }
   return {count:cards.length,width:innerWidth,issues,grid:document.querySelector('.hub-article-grid')?getComputedStyle(document.querySelector('.hub-article-grid')).gridTemplateColumns.split(' ').length:0,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,clientWidth:document.documentElement.clientWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>document.documentElement.clientWidth+3&&!e.closest('#tagsRow')}).slice(0,15).map(e=>[e.tagName,e.className?.baseVal||e.className,Math.round(e.getBoundingClientRect().right)])};
 }
 function interact(){
   const issues=[],q=document.getElementById('qInput'),cat=document.getElementById('categorySelect'),sort=document.getElementById('sortSelect');
   const change=(el,value,type='change')=>{el.value=value;el.dispatchEvent(new Event(type,{bubbles:true}))};
   const params=()=>new URLSearchParams(location.search);
   change(q,'dating','input');change(sort,'title');change(cat,'dating-advice');
   const p=params();
   if(location.pathname!='/blog/'||p.get('q')!=='dating'||p.get('sort')!=='title'||p.get('category')!=='dating-advice'||p.get('page')!=='1')issues.push('filter state');
   const selected=window.BLOG_HUBS.find(h=>h.slug==='dating-advice');
   const expected=window.BLOG_POSTS.filter(x=>selected.articles.includes(x.slug)&&[x.title,x.excerpt,x.category,...(x.tags||[])].join(' ').toLowerCase().includes('dating')).sort((a,b)=>a.title.localeCompare(b.title,'en',{sensitivity:'base'})).slice(0,12).map(x=>'/blog/'+x.slug+'/');
   const actual=[...document.querySelectorAll('#postsGrid h3 a')].map(a=>a.getAttribute('href'));
   if(!expected.length||JSON.stringify(actual)!==JSON.stringify(expected))issues.push('filter results');
   const tag=document.querySelector('#tagsRow button');
   if(!tag)issues.push('missing tag');else{tag.click();if(!params().get('tag')||params().get('q')!=='dating'||params().get('category')!=='dating-advice'||params().get('sort')!=='title')issues.push('tag state')}
   document.getElementById('clearBtn').click();
   if(location.search||q.value||cat.value||sort.value!=='newest'||document.querySelectorAll('#postsGrid article').length!==12)issues.push('clear');
   return issues;
 }
 function articleLayout(){
   const root=document.querySelector('.article-main'), content=root.querySelector('.article-content'), image=root.querySelector('.pd-hero'), form=root.querySelector('#audit-form');
   const bounds=content.getBoundingClientRect();
   const bad=[...root.querySelectorAll('.pd-ideas,.pd-idea,.pd-table,.pd-table table,.pd-jumps,.digital-related-grid,.digital-related-card,#audit-form,#audit-form select,#audit-form button,#audit-result,figure')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>bounds.right+3||r.left<bounds.left-3||e.scrollWidth>e.clientWidth+3)}).map(e=>[e.tagName,e.id,e.className]);
   const overflow=document.documentElement.scrollWidth-document.documentElement.clientWidth;
   return {bad,overflow,image: image.complete&&image.naturalWidth===1200,questions:form.querySelectorAll('select').length,faq:root.querySelectorAll('#faq details').length};
 }
 function articleInteract(){
   const f=document.getElementById('audit-form'), r=document.getElementById('audit-result');
   const run=(answers)=>{for(const [k,v] of Object.entries(answers))f.elements[k].value=v;f.requestSubmit();return !r.hidden&&r.querySelector('h3')?.textContent};
   const good={intent:'real',truth:'yes',choice:'yes',evidence:'pattern',talk:'yes',safety:'no'};
   const result=[run(good),run({...good,truth:'no'}),run({...good,evidence:'single'}),run({...good,safety:'yes'})];
   f.reset();const faq=document.querySelector('#faq details');faq.querySelector('summary').click();
   return {result,reset:r.hidden&&f.elements.intent.value==='',faq:faq.open};
 }
 function loverQuizLayout(){
   const main=document.querySelector('.lover-quiz-main'),root=document.getElementById('quizRoot'),bound=main.getBoundingClientRect();
   const visible=e=>e&&e.getClientRects().length&&getComputedStyle(e).display!=='none';
   const bad=[...main.querySelectorAll('.card,.grid2,.mini,#opts button,#compareInput,#resultCard .btn')].filter(e=>{if(!visible(e))return false;const b=e.getBoundingClientRect();return b.right>bound.right+3||b.left<bound.left-3||e.scrollWidth>e.clientWidth+3}).map(e=>[e.tagName,e.id,e.className]);
   return {bad,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,duplicate:!!visible(root.querySelector('#quizCard')),h1:document.querySelectorAll('h1').length,options:root.querySelectorAll('#opts button').length};
 }
 function finishLoverQuiz(){
   const q=document.getElementById('questionCard'),p=document.getElementById('progress'),back=document.getElementById('backBtn');
   const click=()=>document.querySelector('#opts button').click();
   const steps=[];if(!back.disabled)return {error:'Back enabled at question 1'};
   click();if(p.textContent.trim()!=='2 / 15')return {error:'Question 2 missing'};
   back.click();if(p.textContent.trim()!=='1 / 15')return {error:'Back did not return to first question'};
   for(let i=0;i<15;i++){steps.push(p.textContent.trim());click();}
   const r=document.getElementById('resultCard');
   return {steps,result:r.querySelector('.resultTitle')?.textContent,hidden:q.classList.contains('hidden'),visible:!r.classList.contains('hidden'),share:!!r.querySelector('#copyLinkBtn'),compare:!!r.querySelector('#compareInput')};
 }
 function footerOrder(){const f=document.querySelector('#siteFooter'),r=document.querySelector('.topic-related');return !!f&&!!r&&Boolean(r.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!document.getElementById('quizRoot')}
 for(const [width,mobile] of [[320,true],[768,false],[1440,false]]){
   for(const h of config){
     await visit('/blog/'+h.slug+'/',width,mobile);
     const r=await evaluate('('+layout.toString()+')()');
     assert.equal(r.width,width,h.slug+' viewport '+JSON.stringify(r));assert.equal(r.count,h.articles.length,h.slug);assert.deepEqual(r.issues,[],h.slug+' '+width);assert.equal(r.grid,width<=560?1:width<=920?2:3,h.slug+' columns');assert.ok(r.overflow<=3,h.slug+' overflow '+JSON.stringify(r));assert.deepEqual(errors,[]);
   }
   await visit('/blog/',width,mobile,'?static=1');
   const r=await evaluate('('+layout.toString()+')()');assert.equal(r.count,12);assert.deepEqual(r.issues,[]);assert.ok(r.overflow<=3,'static blog overflow '+JSON.stringify(r));
   await visit('/blog/',width,mobile);
   const live=await evaluate('('+layout.toString()+')()');assert.equal(live.count,12);assert.deepEqual(live.issues,[]);
   const interactions=await evaluate('('+interact.toString()+')()');
   assert.deepEqual(interactions,[],width+' blog filter behavior');assert.deepEqual(errors,[]);
   await visit('/blog/soft-auditing-in-dating/',width,mobile);
   const auditLayout=await evaluate('('+articleLayout.toString()+')()');
   assert.deepEqual(auditLayout.bad,[],width+' soft auditing elements overflow '+JSON.stringify(auditLayout));
   assert.ok(auditLayout.overflow<=3,width+' soft auditing page overflow '+JSON.stringify(auditLayout));
   assert.ok(auditLayout.image,'soft auditing image loaded');assert.equal(auditLayout.questions,6);assert.equal(auditLayout.faq,10);
   const ai=await evaluate('('+articleInteract.toString()+')()');
   assert.deepEqual(ai.result,['Observe and communicate','Stop the hidden test or pressure','Clarify what you actually know','Prioritize your safety']);assert.ok(ai.reset&&ai.faq);assert.deepEqual(errors,[]);
   console.log('Soft auditing article Chromium',width,'layout, image, all four checker outcomes and FAQ verified');
   await visit('/tests/what-kind-of-lover-are-you-test/',width,mobile);
   const loverStart=await evaluate('('+loverQuizLayout.toString()+')()');
   assert.equal(loverStart.h1,1);assert.equal(loverStart.duplicate,false);assert.equal(loverStart.options,4);assert.deepEqual(loverStart.bad,[],width+' lover quiz initial layout '+JSON.stringify(loverStart));assert.ok(loverStart.overflow<=3,JSON.stringify(loverStart));
   const loverEnd=await evaluate('('+finishLoverQuiz.toString()+')()');
   assert.deepEqual(loverEnd.steps,Array.from({length:15},(_,i)=>(i+1)+' / 15'));assert.ok(loverEnd.result?.includes('Lover')&&loverEnd.hidden&&loverEnd.visible&&loverEnd.share&&loverEnd.compare,JSON.stringify(loverEnd));
   const loverResult=await evaluate('('+loverQuizLayout.toString()+')()');
   assert.deepEqual(loverResult.bad,[],width+' lover quiz result layout '+JSON.stringify(loverResult));assert.ok(loverResult.overflow<=3,JSON.stringify(loverResult));assert.deepEqual(errors,[]);
   console.log('Love personality quiz Chromium',width,'all 15 questions, back, result and responsive bounds verified');
   await visit('/blog/choremance-errand-dating/',width,mobile);
   const errand=await evaluate(`(()=>{
     const f=document.getElementById('errand-form'),r=document.getElementById('errand-result');
     const ideas=[...document.querySelectorAll('[data-errand-idea]')],checks=[];
     for(const m of ['20','45','90'])for(const b of ['0','10','25'])for(const s of ['public','trusted']){
       f.elements.minutes.value=m;f.elements.budget.value=b;f.elements.stage.value=s;
       f.requestSubmit();
       const name=r.querySelector('h3')?.textContent;
       const item=ideas.find(e=>e.querySelector('h4').textContent.endsWith(name||'NOT FOUND'));
       checks.push(!!item&&!r.hidden&&+item.dataset.minutes<=+m&&+item.dataset.budget<=+b&&(s==='trusted'||item.dataset.stage==='public'));
     }
     f.reset();
     const bounds=document.querySelector('.article-content').getBoundingClientRect();
     const bad=[...f.querySelectorAll('select,button')].filter(e=>{const b=e.getBoundingClientRect();return b.right>bounds.right+3||b.left<bounds.left-3}).length;
     return {count:ideas.length,faq:document.querySelectorAll('#faq .faq-item').length,checks,reset:r.hidden,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,h1:document.querySelectorAll('h1').length,template:!!document.querySelector('.article-shell .article-layout .article-main .article-content')};
   })()`);
   assert.equal(errand.count,25);assert.equal(errand.faq,12);assert.ok(errand.checks.every(Boolean)&&errand.checks.length===18&&errand.reset,JSON.stringify(errand));
   assert.ok(errand.overflow<=3&&errand.bad===0&&errand.h1===1&&errand.template,JSON.stringify(errand));assert.deepEqual(errors,[]);
   console.log('Choremance article Chromium',width,'layout, 18 generator combinations and FAQ verified');
   await visit('/blog/solo-date-ideas/',width,mobile);
   const solo=await evaluate(`(()=>{
     const f=document.getElementById('solo-form'),r=document.getElementById('solo-result'),ideas=[...document.querySelectorAll('[data-solo-idea]')],checks=[];
     for(const m of ['20','45','120'])for(const b of ['0','10','40'])for(const s of ['any','home','indoor','outdoor'])for(const v of ['any','quiet','creative','active']){
       Object.assign(f.elements.minutes,{value:m});f.elements.budget.value=b;f.elements.setting.value=s;f.elements.mood.value=v;
       const possible=ideas.filter(e=>+e.dataset.minutes<=+m&&+e.dataset.budget<=+b&&(s==='any'||e.dataset.setting===s)&&(v==='any'||e.dataset.mood===v));
       f.requestSubmit();const item=ideas[Number(r.dataset.match)-1];checks.push(!r.hidden&&(possible.length?possible.includes(item):!r.dataset.match&&r.textContent.includes('No idea fits')));
     }
     f.reset();f.requestSubmit();const first=r.dataset.match;f.requestSubmit();const second=r.dataset.match;f.reset();
     const bounds=document.querySelector('.article-content').getBoundingClientRect();
     const bad=[...f.querySelectorAll('select,button')].filter(e=>{const b=e.getBoundingClientRect();return b.right>bounds.right+3||b.left<bounds.left-3}).length;
     const img=document.querySelector('.article-figure img');
     return {count:ideas.length,days:document.querySelectorAll('[data-solo-day]').length,faq:document.querySelectorAll('#faq .faq-item').length,checks:checks.length,all:checks.every(Boolean),cycle:first!==second,reset:r.hidden,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,h1:document.querySelectorAll('h1').length,template:!!document.querySelector('.article-shell .article-layout .article-main .article-content'),image:img.complete&&img.naturalWidth===1200};
   })()`);
   assert.equal(solo.count,45);assert.equal(solo.days,30);assert.equal(solo.faq,14);assert.ok(solo.checks===144&&solo.all&&solo.cycle&&solo.reset,JSON.stringify(solo));assert.ok(solo.overflow<=3&&solo.bad===0&&solo.h1===1&&solo.template&&solo.image,JSON.stringify(solo));assert.deepEqual(errors,[]);
   console.log('Solo date article Chromium',width,'144 filter combinations, 30-day plan and layout verified');
   await visit('/tests/am-i-asexual-quiz/',width,mobile);
   const ace=await evaluate(`(()=>{
     const root=document.getElementById('asexualQuiz'),model=window.AsexualReflectionModel,issues=[];
     const start=root.querySelector('.sc-question');if(!start||root.querySelectorAll('.sc-choice').length!==5)issues.push('first question');
     const button=root.querySelector('.sc-choice');if(button.getBoundingClientRect().height<44)issues.push('touch size');
     root.querySelectorAll('.sc-choice')[0].click();root.querySelector('.sc-back').click();if(!root.textContent.includes('Question 1 of 20')||!root.querySelector('.sc-choice-selected'))issues.push('back');
     const patterns=[[3,3,4,0,0,'little'],[2,2,1,0,0,'rare'],[1,2,3,0,0,'bond'],[0,0,0,3,3,'familiar'],[0,3,1,0,0,'mixed'],[4,4,4,4,4,'exploring']];
     const keys=['attraction','frequency','bond','desire','pressure'];
     for(const p of patterns){
       for(let i=0;i<20;i++){if(!root.textContent.includes('Question '+(i+1)+' of 20'))issues.push('step '+i);const choice=p[keys.indexOf(model.questions[i].domain)];root.querySelectorAll('.sc-choice')[choice].click();}
       const r=root.querySelector('.sc-results');if(!r||r.dataset.pattern!==p[5])issues.push('profile '+p[5]);
       if(root.querySelectorAll('.sc-dimension').length!==5)issues.push('dimensions');
       if(document.documentElement.scrollWidth>document.documentElement.clientWidth+3)issues.push('result overflow '+p[5]);
       root.querySelectorAll('.sc-result-actions button')[1].click();if(!root.textContent.includes('Question 1 of 20')||root.querySelector('.sc-choice-selected'))issues.push('reset');
     }
     return {issues,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,h1:document.querySelectorAll('h1').length,questions:model.questions.length,faq:document.querySelectorAll('#faq .ar-faq').length};
   })()`);
   assert.deepEqual(ace.issues,[],JSON.stringify(ace));assert.ok(ace.overflow<=3&&ace.h1===1&&ace.questions===20&&ace.faq===14,JSON.stringify(ace));assert.deepEqual(errors,[]);
   console.log('Asexual spectrum quiz Chromium',width,'all six complete result paths, back, reset and layout verified');
   await visit('/blog/valentines-day-gifts/',width,mobile);
   const vg=await evaluate(`(()=>{
     const f=document.getElementById('vg-form'),r=document.getElementById('vg-result'),items=[...document.querySelectorAll('[data-gift]')],order={today:0,week:1,order:2},issues=[];let checks=0;
     for(const b of ['0','15','25','50','100'])for(const s of ['any','new','established','distance'])for(const l of ['today','week','order'])for(const i of ['any','food','creative'])for(const p of ['any','time','words']){
       f.elements.budget.value=b;f.elements.stage.value=s;f.elements.lead.value=l;f.elements.interest.value=i;f.elements.preference.value=p;f.requestSubmit();
       const matched=[...r.querySelectorAll('[data-gift-match]')];if(r.hidden||!matched.length||matched.length>3||matched.some(e=>{const x=items[+e.dataset.giftMatch-1];return !x||+x.dataset.budget>+b||order[x.dataset.lead]>order[l]||(s!=='any'&&x.dataset.stage!=='any'&&x.dataset.stage!==s)||e.querySelector('a').getAttribute('href')!=='#'+x.id}))issues.push([b,s,l,i,p]);checks++;
     }
     f.reset();const bounds=document.querySelector('.article-content').getBoundingClientRect();const bad=[...f.querySelectorAll('select,button')].filter(e=>{const q=e.getBoundingClientRect();return q.right>bounds.right+3||q.left<bounds.left-3}).length;
     const image=document.querySelector('.article-figure img');
     return {count:items.length,faq:document.querySelectorAll('#faq .faq-item').length,checks,issues,reset:r.hidden,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,h1:document.querySelectorAll('h1').length,image:image.complete&&image.naturalWidth===1200};
   })()`);
   assert.equal(vg.count,50);assert.equal(vg.faq,16);assert.equal(vg.checks,540);assert.deepEqual(vg.issues,[]);assert.ok(vg.reset&&vg.overflow<=3&&vg.bad===0&&vg.h1===1&&vg.image,JSON.stringify(vg));assert.deepEqual(errors,[]);
   console.log('Valentine gift guide Chromium',width,'540 filter combinations, 50 gifts and responsive layout verified');
   await visit('/blog/best-apps-for-couples/',width,mobile);
   const ca=await evaluate(`(()=>{
     const f=document.getElementById('ca-form'),r=document.getElementById('ca-result'),items=[...document.querySelectorAll('[data-app]')],issues=[];let checks=0;
     for(const g of ['any','communication','connection','fun','planning'])for(const s of ['any','together','distance'])for(const b of ['free','paid']){
       f.elements.goal.value=g;f.elements.situation.value=s;f.elements.budget.value=b;f.requestSubmit();
       const matched=[...r.querySelectorAll('[data-app-match]')];
       if(r.hidden||!matched.length||matched.length>3||matched.some(e=>{const x=items[+e.dataset.appMatch-1];return !x||(b==='free'&&x.dataset.free==='limited')||(g!=='any'&&x.dataset.goal!==g)||e.querySelector('a').getAttribute('href')!=='#'+x.id}))issues.push([g,s,b]);checks++;
     }
     f.reset();const bounds=document.querySelector('.article-content').getBoundingClientRect();const bad=[...f.querySelectorAll('select,button')].filter(e=>{const q=e.getBoundingClientRect();return q.right>bounds.right+3||q.left<bounds.left-3}).length;
     const image=document.querySelector('.article-figure img');
     return {count:items.length,faq:document.querySelectorAll('#faq .faq-item').length,checks,issues,reset:r.hidden,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,h1:document.querySelectorAll('h1').length,image:image.complete&&image.naturalWidth===1200};
   })()`);
   assert.equal(ca.count,15);assert.equal(ca.faq,16);assert.equal(ca.checks,30);assert.deepEqual(ca.issues,[]);assert.ok(ca.reset&&ca.overflow<=3&&ca.bad===0&&ca.h1===1&&ca.image,JSON.stringify(ca));assert.deepEqual(errors,[]);
   console.log('Couples apps Chromium',width,'30 filter combinations, 15 app profiles and responsive layout verified');
   await visit('/blog/romantic-experience-gifts/',width,mobile);
   const eg=await evaluate(`(()=>{
     const f=document.getElementById('eg-form'),r=document.getElementById('eg-result'),items=[...document.querySelectorAll('[data-experience]')],order={short:0,half:1,day:2,overnight:3},issues=[];let checks=0;
     for(const b of ['0','50','100','500'])for(const i of ['any','food','adventure','remote'])for(const o of ['any','new','milestone','distance'])for(const d of ['short','overnight'])for(const l of ['today','advance']){
       f.elements.budget.value=b;f.elements.interest.value=i;f.elements.occasion.value=o;f.elements.duration.value=d;f.elements.lead.value=l;f.requestSubmit();
       const possible=items.filter(x=>+x.dataset.min<=+b&&order[x.dataset.duration]<=order[d]&&(l==='advance'||x.dataset.lead==='today')&&(o==='any'||(o==='distance'?x.dataset.occasion==='distance'||x.dataset.interest==='flexible':x.dataset.occasion==='any'||(o==='milestone'&&x.dataset.occasion==='milestone'))));
       const exact=possible.filter(x=>i==='any'||x.dataset.interest===i);const matched=[...r.querySelectorAll('[data-experience-match]')];
       if(r.hidden||matched.length>3||(possible.length&&!matched.length)||(!possible.length&&matched.length)||matched.some(z=>{const x=items[+z.dataset.experienceMatch-1];return !x||!(exact.length?exact:possible).includes(x)||z.querySelector('a').getAttribute('href')!=='#'+x.id||(+x.dataset.max>+b&&!z.textContent.includes('exceeds your budget'))}))issues.push([b,i,o,d,l]);checks++;
     }
     f.reset();const bounds=document.querySelector('.article-content').getBoundingClientRect();const bad=[...f.querySelectorAll('select,button')].filter(e=>{const q=e.getBoundingClientRect();return q.right>bounds.right+3||q.left<bounds.left-3}).length;const image=document.querySelector('.article-figure img');
     return {count:items.length,faq:document.querySelectorAll('#faq .faq-item').length,checks,issues,reset:r.hidden,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,h1:document.querySelectorAll('h1').length,image:image.complete&&image.naturalWidth===1200};
   })()`);
   assert.equal(eg.count,50);assert.equal(eg.faq,17);assert.equal(eg.checks,256);assert.deepEqual(eg.issues,[]);assert.ok(eg.reset&&eg.overflow<=3&&eg.bad===0&&eg.h1===1&&eg.image,JSON.stringify(eg));assert.deepEqual(errors,[]);
   console.log('Experience gifts Chromium',width,'256 filter combinations, 50 ideas and responsive layout verified');
   await visit('/blog/personalized-love-story-gifts/',width,mobile);
   const ls=await evaluate(`(()=>{
     const f=document.getElementById('ls-form'),r=document.getElementById('ls-result'),items=[...document.querySelectorAll('[data-story-gift]')],order={today:0,week:1,custom:2},issues=[];let checks=0;
     for(const b of ['0','25','50','100','250','500'])for(const g of ['any','book','song','film','art','mixed'])for(const l of ['today','week','custom'])for(const t of ['any','sentimental','playful','adventure']){
       f.elements.budget.value=b;f.elements.format.value=g;f.elements.lead.value=l;f.elements.tone.value=t;f.requestSubmit();
       const possible=items.filter(x=>+x.dataset.min<=+b&&order[x.dataset.lead]<=order[l]);const exact=possible.filter(x=>g==='any'||x.dataset.format===g);const matched=[...r.querySelectorAll('[data-story-match]')];
       if(r.hidden||matched.length>3||(possible.length&&!matched.length)||(!possible.length&&matched.length)||matched.some(z=>{const x=items[+z.dataset.storyMatch-1];return !x||!(exact.length?exact:possible).includes(x)||z.querySelector('a').getAttribute('href')!=='#'+x.id||(+x.dataset.max>+b&&!z.textContent.includes('exceeds your budget'))}))issues.push([b,g,l,t]);checks++;
     }
     f.reset();const bounds=document.querySelector('.article-content').getBoundingClientRect();const bad=[...f.querySelectorAll('select,button')].filter(e=>{const q=e.getBoundingClientRect();return q.right>bounds.right+3||q.left<bounds.left-3}).length;const image=document.querySelector('.article-figure img');
     const external=[...document.querySelectorAll('.article-content a[href]')].filter(x=>/^https?:/.test(x.getAttribute('href'))&&x.origin!==location.origin).length;
     return {count:items.length,faq:document.querySelectorAll('#faq .faq-item').length,checks,issues,reset:r.hidden,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,h1:document.querySelectorAll('h1').length,image:image.complete&&image.naturalWidth===1200,external,contact:!!document.querySelector('#partnership a[href="/contact/"]')};
   })()`);
   assert.equal(ls.count,25);assert.equal(ls.faq,17);assert.equal(ls.checks,432);assert.deepEqual(ls.issues,[]);assert.ok(ls.reset&&ls.overflow<=3&&ls.bad===0&&ls.h1===1&&ls.image&&ls.external===0&&ls.contact,JSON.stringify(ls));assert.deepEqual(errors,[]);
   console.log('Love story gifts Chromium',width,'432 filter combinations, 25 ideas, no external links and responsive layout verified');
   await visit('/tests/attachment-style/',width,mobile);
   assert.equal(await evaluate('('+footerOrder.toString()+')()'),true,'attachment-style footer order');
   console.log('Topic polish Chromium',width,'8 hubs, static and dynamic blog cards, combined filters, quiz footer verified');
 }
}finally{await stopBrowser();await new Promise(r=>server.close(r))}
