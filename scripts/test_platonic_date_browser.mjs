import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import http from 'node:http';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const route='/blog/platonic-date-meaning/';const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');
const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
assert.equal(graph.find(n=>n['@type']==='BlogPosting').headline,'What Is a Platonic Date? Meaning, 15 Ideas & Boundaries');
assert.equal(graph.find(n=>n['@type']==='ItemList').numberOfItems,15);
assert.equal(graph.find(n=>n['@type']==='FAQPage').mainEntity.length,8);
for(const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)){let p=m[1];assert.ok(fs.existsSync(path.join(root,p,p.endsWith('/')?'index.html':'')),p)}
for(const p of ['blog/platonic-relationship-meaning/index.html','blog/how-to-make-friends-as-an-adult/index.html','blog/in-love-with-same-sex-best-friend/index.html','blog/index.html'])assert.ok(fs.readFileSync(path.join(root,p),'utf8').includes(route),p);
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
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'platonic-chrome-'));
const child=spawn(exe,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let ws;const delay=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const portFile=path.join(profile,'DevToolsActivePort');
 for(let i=0;i<100&&!fs.existsSync(portFile);i++)await delay(100);
 assert.ok(fs.existsSync(portFile),'Chrome DevTools port');
 const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const target=targets.find(t=>t.type==='page');assert.ok(target,'Chrome page target');
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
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
  const result=await send('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const issues=[];const a=document.querySelector(".pd-article"),im=document.querySelector(".pd-hero");if(!im.complete||im.naturalWidth!==1200)issues.push("hero");if(a.scrollWidth>a.clientWidth+3||document.documentElement.scrollWidth>document.documentElement.clientWidth+3)issues.push("overflow");if(document.querySelectorAll(".pd-idea").length!==15)issues.push("ideas");for(const el of document.querySelectorAll("a[href^='#']"))if(!document.getElementById(el.getAttribute("href").slice(1)))issues.push("anchor "+el.href);for(const d of document.querySelectorAll(".digital-faq details")){d.querySelector("summary").click();if(!d.open)issues.push("FAQ");d.querySelector("summary").click();if(d.open)issues.push("FAQ close")}const cols=getComputedStyle(document.querySelector(".pd-ideas")).gridTemplateColumns.split(" ").length;if(cols!==(innerWidth<=710?1:2))issues.push("grid");const table=document.querySelector(".pd-table");if(table.scrollWidth>table.clientWidth+3)issues.push("table overflow");if(document.querySelectorAll("h1").length!==1)issues.push("H1");return {width:innerWidth,clientWidth:document.documentElement.clientWidth,screenWidth:screen.width,issues,overflow:[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>document.documentElement.clientWidth+3 && getComputedStyle(e).position!=="fixed").slice(0,12).map(e=>[e.tagName,e.className?.baseVal||e.className,Math.round(e.getBoundingClientRect().right)])}})()`});
  assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));const r=result.result.value;console.log('Platonic date Chromium',width,JSON.stringify(r));assert.equal(r.width,width,JSON.stringify(r));assert.ok(mobile?r.clientWidth===width:r.clientWidth<=width&&width-r.clientWidth<=20,JSON.stringify(r));assert.deepEqual(r.issues,[]);assert.deepEqual(errors,[]);
 }
}finally{if(ws)ws.close();child.kill();server.close();await delay(300);try{fs.rmSync(profile,{recursive:true,force:true})}catch{}}
