(function app(){
"use strict";
const data=window.ParasocialReflectionModel,root=document.getElementById("parasocialQuiz");if(!data||!root)return;
const N=data.questions.length;let answers=Array(N).fill(null),index=0,finished=false;
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const append=(p,tag,cls,txt)=>{const e=make(tag,cls,txt);p.append(e);return e;};
const button=(p,txt,fn,cls)=>{const b=append(p,"button",cls,txt);b.type="button";b.addEventListener("click",fn);return b;};
function focus(){const h=root.querySelector('[tabindex="-1"]');if(h)h.focus({preventScroll:true});const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;root.scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"});}
function choose(i,at){if(finished||at!==index)return;answers[index]=i;if(index===N-1){finished=true;renderResults();return;}index++;renderQuestion(true);}
function renderQuestion(shouldFocus){finished=false;root.replaceChildren();const q=data.questions[index],at=index,card=append(root,"section","sc-quiz-card");card.setAttribute("aria-label","Question "+(index+1)+" of "+N);
const top=append(card,"div","sc-quiz-top");append(top,"span","sc-counter","Question "+(index+1)+" of "+N);if(index>0)button(top,"← Back",()=>{index--;renderQuestion(true)},"sc-back");
const bar=append(card,"div","sc-progress");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Question progress");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(N));bar.setAttribute("aria-valuenow",String(index+1));append(bar,"span","sc-progress-fill").style.width=((index+1)/N*100)+"%";
append(card,"p","mi-dimension-label",data.dimensions.find(d=>d.id===q.dimension).name);const h=append(card,"h2","sc-question",q.prompt);h.tabIndex=-1;
const opts=append(card,"div","sc-options");opts.setAttribute("role","group");opts.setAttribute("aria-label","Select your answer");q.options.forEach((o,i)=>{const b=button(opts,o.text,()=>choose(i,at),"sc-choice");if(answers[index]===i){b.classList.add("sc-choice-selected");b.setAttribute("aria-pressed","true");}else b.setAttribute("aria-pressed","false");});append(card,"p","sc-fineprint",index===N-1?"Choose your final answer to see your full personal report instantly.":"Keep the same figure in mind. Think about your actual experience, not what you think is the ideal answer.");if(shouldFocus)focus();}
function section(p,title){const s=append(p,"section","sc-section");append(s,"h3","",title);return s;}
function examples(card,title,items){if(!items.length)return;const s=section(card,title),ul=append(s,"ul","sc-evidence");items.forEach(e=>{const li=append(ul,"li");append(li,"strong","",e.choice.insight);append(li,"span","","Question "+(e.index+1)+": “"+e.choice.text+"”");});}
function renderResults(){const r=data.calculate(answers),p=r.profile;root.replaceChildren();const card=append(root,"section","sc-results");card.setAttribute("aria-label","Parasocial relationship quiz results");append(card,"p","sc-result-kicker","Your result: Am I in a parasocial relationship?");const h=append(card,"h2","sc-result-title",p.title);h.tabIndex=-1;
const summary=append(card,"div","sc-score-area");append(summary,"p","sc-score-label","The short answer, based on your 16 responses");append(summary,"p","sc-result-intro",p.sub);append(summary,"p","sc-score-note",r.known+" of "+N+" answers contained an observation. This is a reflection, not a diagnosis.");
append(card,"p","sc-result-intro",p.intro);
const meaning=section(card,"What this means for you");append(meaning,"p","",p.meaning);
examples(card,"Why you received this result",r.signals);examples(card,"Strengths and boundaries in your answers",r.protective);examples(card,"Important consequences you reported",r.impact);examples(card,"A boundary to take seriously",r.boundary);examples(card,"What remains uncertain",r.uncertain);
const dims=section(card,"Your four reflection areas");append(dims,"p","","The bars describe reported features in each area, not probabilities or clinical severity. Strong closeness alone does not mean harm.");
r.dims.forEach(d=>{const wrap=append(dims,"div","sc-dimension"),top=append(wrap,"div","sc-dimension-top");append(top,"strong","",d.name);append(top,"span","",d.level);const bar=append(wrap,"div","sc-meter");bar.setAttribute("aria-hidden","true");if(d.mean!==null)append(bar,"span").style.width=(d.mean/3*100)+"%";append(wrap,"p","sc-dimension-description",d.summary+" ("+d.known+"/4 observations). "+d.interpretation);});
const watch=section(card,"What to pay attention to");append(watch,"p","",p.watch);
const plan=section(card,"Your personal next steps");const ol=append(plan,"ol","sc-next");p.steps.forEach(t=>append(ol,"li","",t));
const priorities=section(card,"Two areas to explore");const ul=append(priorities,"ul","sc-evidence");r.priority.forEach(d=>{const li=append(ul,"li");append(li,"strong","",d.name);append(li,"span","",d.action);});
const reflection=section(card,"A question worth sitting with");append(reflection,"p","",p.script);
const takeaway=section(card,"Your takeaway");append(takeaway,"p","sc-result-intro",p.takeaway);
const method=section(card,"How this result was calculated");append(method,"p","","Four original questions per area. Each known answer contributes 0–3 editorial points. Unknown answers are excluded, and two known answers are needed per area. Meaningful life-impact and boundary concerns can override the general pattern. Profiles are descriptive and not scientifically validated.");
const further=section(card,"Explore a related question");const links=r.key==="reliance"||r.key==="impact"?[["/tests/ai-emotional-dependence-quiz/","AI emotional dependence quiz — if the connection is with a chatbot"],["/tests/limerence-test/","Limerence test — if romantic preoccupation is the main concern"]]:[["/tests/limerence-test/","Limerence test — explore intense romantic preoccupation"],["/blog/falling-in-love-with-potential/","Falling in love with potential — distinguish hope from what you know"]];links.forEach(([url,label])=>{const a=append(further,"a","sc-guide-link",label);a.href=url;});
const actions=append(card,"div","sc-result-actions");button(actions,"Retake the 16 questions",()=>{answers=Array(N).fill(null);index=0;renderQuestion(true)},"sc-restart");button(actions,"Review last answer",()=>{index=N-1;renderQuestion(true)},"sc-restart");
append(card,"p","sc-fineprint","Your answers are processed locally in this tab, not submitted or stored by the quiz. Reloading clears them. Educational information only.");focus();}
renderQuestion(false);
})();
