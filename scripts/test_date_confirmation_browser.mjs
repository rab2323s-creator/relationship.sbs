import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import http from 'node:http';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const route='/blog/we-made-plans-and-he-never-texted/';const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');
const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
assert.equal(graph.find(n=>n['@type']==='BlogPosting').headline,'We Made Plans and He Never Texted: Confirm or Move On?');
assert.equal(graph.find(n=>n['@type']==='ItemList').numberOfItems,16);
assert.equal(graph.find(n=>n['@type']==='FAQPage').mainEntity.length,12);
for(const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)){let p=m[1];assert.ok(fs.existsSync(path.join(root,p,p.endsWith('/')?'index.html':'')),p)}
for(const p of ["blog/he-texts-every-day-but-never-makes-plans/index.html","blog/ghosted-after-first-date/index.html","blog/what-to-text-after-a-first-date/index.html","blog/second-date-ideas/index.html","blog/left-on-read-meaning/index.html","blog/slow-fade-dating/index.html","blog/index.html"])assert.ok(fs.readFileSync(path.join(root,p),'utf8').includes(route),p);
assert.ok(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes('https://relationship.sbs'+route));
const exe=['google-chrome','google-chrome-stable','chromium','chromium-browser'].find(x=>spawnSync('which',[x]).status===0);assert.ok(exe,'Chrome or Chromium required');
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname;
 const f=path.resolve(root,'.'+u,u.endsWith('/')?'index.html':'');
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end('not found')}
 res.setHeader('content-type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}[path.extname(f)]||'application/octet-stream'));
 res.end(fs.readFileSync(f));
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
  profile=fs.mkdtempSync(path.join(os.tmpdir(),'confirmation-chrome-'));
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
 await send('Page.enable');await send('Runtime.enable');
 for(const [width,height,mobile] of [[320,700,true],[375,812,true],[768,1024,false],[1440,900,false]]){
  errors.length=0;
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+route+'?viewport='+width});
  let ready=false;
  for(let i=0;i<100;i++){try{const r=await send('Runtime.evaluate',{expression:'document.readyState === "complete" && location.search === "?viewport='+width+'" && !!document.querySelector(".pd-hero")',returnByValue:true});if(r.result.value){ready=true;break}}catch{}await delay(100)}
  assert.ok(ready,'page loaded '+width);
  const result=await send('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const issues=[];const a=document.querySelector(".pd-article"),im=document.querySelector(".pd-hero");if(!im.complete||im.naturalWidth!==1200)issues.push("hero");if(a.scrollWidth>a.clientWidth+3||document.documentElement.scrollWidth>document.documentElement.clientWidth+3)issues.push("overflow");if(document.querySelectorAll(".pd-idea").length!==16)issues.push("ideas");for(const el of document.querySelectorAll("a[href^='#']"))if(!document.getElementById(el.getAttribute("href").slice(1)))issues.push("anchor "+el.href);for(const d of document.querySelectorAll(".digital-faq details")){d.querySelector("summary").click();if(!d.open)issues.push("FAQ");d.querySelector("summary").click();if(d.open)issues.push("FAQ close")}const cols=getComputedStyle(document.querySelector(".pd-ideas")).gridTemplateColumns.split(" ").length;if(cols!==(innerWidth<=710?1:2))issues.push("grid");for(const table of document.querySelectorAll(".pd-table"))if(table.scrollWidth>table.clientWidth+3)issues.push("table overflow");if(document.querySelectorAll("h1").length!==1)issues.push("H1");return {width:innerWidth,clientWidth:document.documentElement.clientWidth,screenWidth:screen.width,issues,overflow:[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>document.documentElement.clientWidth+3 && getComputedStyle(e).position!=="fixed").slice(0,12).map(e=>[e.tagName,e.className?.baseVal||e.className,Math.round(e.getBoundingClientRect().right)])}})()`});
  assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));const r=result.result.value;console.log('Date confirmation Chromium',width,JSON.stringify(r));assert.equal(r.width,width,JSON.stringify(r));assert.ok(mobile?r.clientWidth===width:r.clientWidth<=width&&width-r.clientWidth<=20,JSON.stringify(r));assert.deepEqual(r.issues,[]);assert.deepEqual(errors,[]);
  const copy=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{const messages=[...document.querySelectorAll(".pd-message")];const buttons=[...document.querySelectorAll(".pd-copy[data-copy]")];let value="";Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async t=>{value=t}}});buttons[0].click();await new Promise(r=>setTimeout(r,30));return {count:buttons.length,distinct:new Set(messages.map(x=>x.textContent)).size,copied:value===messages[0].textContent.trim(),visible:!buttons[0].hidden,status:buttons[0].parentElement.querySelector(".pd-copy-status").textContent,tap:buttons[0].getBoundingClientRect().height}})()`});assert.ok(!copy.exceptionDetails,JSON.stringify(copy.exceptionDetails));const cr=copy.result.value;assert.equal(cr.count,16);assert.equal(cr.distinct,16);assert.equal(cr.copied,true);assert.equal(cr.visible,true);assert.equal(cr.status,"Copied to clipboard.");assert.ok(cr.tap>=44);
  const decision=await send('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const f=document.getElementById("plan-form"),p=document.getElementById("plan-status-input"),r=document.getElementById("plan-reply"),c=document.getElementById("plan-cutoff"),out=document.getElementById("plan-result");const cases=[["vague","none","before","Clarify the arrangement"],["tentative","none","after","Release your time"],["firm","none","before","One optional confirmation"],["firm","none","after","Decide and communicate"],["firm","yes","before","The plan is confirmed"],["firm","cancel","after","Tonight is off"],["tentative","yes","after","Check the missing details"]];let fail=[];for(const [a,b,d,expected] of cases){p.value=a;r.value=b;c.value=d;f.requestSubmit();if(out.querySelector("strong")?.textContent!==expected||!document.getElementById(out.querySelector("a").hash.slice(1)))fail.push(expected)}return {visible:!f.hidden,fail,count:cases.length,tap:f.querySelector("button").getBoundingClientRect().height}})()`});assert.ok(!decision.exceptionDetails,JSON.stringify(decision.exceptionDetails));const dr=decision.result.value;assert.equal(dr.visible,true);assert.deepEqual(dr.fail,[]);assert.equal(dr.count,7);assert.ok(dr.tap>=44);
 }
}finally{await stopBrowser();await new Promise(r=>server.close(r))}
