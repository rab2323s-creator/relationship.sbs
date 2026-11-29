import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import http from 'node:http';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const route='/tests/ai-cheating-quiz/';const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];assert.equal(graph.find(n=>n['@type']==='Quiz').hasPart.length,16);assert.equal(graph.find(n=>n['@type']==='FAQPage').mainEntity.length,12);for(const p of ["index.html","tests/index.html","blog/ai-cheating-in-relationships/index.html","blog/chatgpt-relationship-advice/index.html","blog/partner-uses-chatgpt-to-text-me/index.html","blog/emotionally-attached-to-ai/index.html","blog/is-having-an-ai-girlfriend-cheating/index.html","blog/is-character-ai-cheating/index.html","blog/partner-shares-private-messages-with-chatgpt/index.html","tests/emotional-cheating-quiz/index.html","blog/boundaries-vs-control/index.html"])assert.ok(fs.readFileSync(path.join(root,p),'utf8').includes(route),p);assert.ok(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes('https://relationship.sbs/tests/ai-cheating-quiz/'));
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
  profile=fs.mkdtempSync(path.join(os.tmpdir(),'ai-cheating-chrome-'));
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
for(const [width,height,mobile] of [[320,700,true],[375,812,true],[768,1024,false],[1440,900,false]]){errors.length=0;await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+route+'?viewport='+width});let ready=false;for(let i=0;i<100;i++){try{const r=await send('Runtime.evaluate',{expression:'document.readyState === "complete" && location.search === "?viewport='+width+'" && !!document.querySelector(".sc-choice")',returnByValue:true});if(r.result.value){ready=true;break}}catch{}await delay(100)}assert.ok(ready);
const r=await send('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const issues=[];const check=()=>{if(document.documentElement.scrollWidth>document.documentElement.clientWidth+3)issues.push("overflow");if(innerWidth!==${width})issues.push("viewport")};check();const root=document.getElementById("aiCheatingQuiz");if(document.querySelectorAll("h1").length!==1||document.querySelectorAll(".sc-intro p").length!==3)issues.push("intro");const choice=i=>{const b=root.querySelectorAll(".sc-choice")[i];if(!b||b.getBoundingClientRect().height<44)issues.push("choice");b.click()};choice(3);root.querySelector(".sc-back").click();if(!root.querySelectorAll(".sc-choice")[3].classList.contains("sc-choice-selected"))issues.push("back");for(const [pattern,title] of [[[0,0,0,0],"Few Reported"],[[0,3,0,0],"Personal AI Intimacy"],[[1,0,0,0],"Specific Concerns"],[[0,0,0,1],"Reported Agreement"],[[0,0,0,4],"Boundaries or Information"]]){for(let i=0;i<16;i++){if(root.querySelector(".sc-counter").textContent!=="Question "+(i+1)+" of 16")issues.push("counter");choice(pattern[i%4]);check()}if(!root.querySelector(".sc-result-title").textContent.startsWith(title))issues.push("profile "+title);if(root.querySelectorAll(".sc-dimension").length!==4)issues.push("dimensions");root.querySelector(".sc-restart").click();check()}return {width:innerWidth,issues}})()`});assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));console.log('AI cheating Chromium',width,r.result.value);assert.deepEqual(r.result.value.issues,[]);assert.deepEqual(errors,[]);}
}finally{await stopBrowser();await new Promise(r=>server.close(r))}
