(function(){"use strict";
const model=window.AsexualReflectionModel,root=document.getElementById("asexualQuiz");if(!model||!root)return;
const N=model.questions.length;let answers=Array(N).fill(null),index=0,locked=false;
function add(parent,tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;parent.append(el);return el}
function btn(parent,text,fn,cls){const b=add(parent,"button",cls,text);b.type="button";b.addEventListener("click",fn);return b}
function link(parent,text,url){const a=add(parent,"a","",text);a.href=url;return a}
function focus(){const h=root.querySelector('[tabindex="-1"]');if(h)h.focus({preventScroll:true});root.scrollIntoView({block:"start",behavior:"auto"});}
function choose(i){if(locked)return;locked=true;answers[index]=i;if(index===N-1){result();return}index++;question(true)}
function question(move){locked=false;root.replaceChildren();const q=model.questions[index],card=add(root,"section","sc-quiz-card");card.setAttribute("aria-label","Question "+(index+1)+" of "+N);
const top=add(card,"div","sc-quiz-top");add(top,"span","sc-counter","Question "+(index+1)+" of "+N);if(index)btn(top,"← Back",()=>{index--;question(true)},"sc-back");
const track=add(card,"div","sc-progress");track.setAttribute("role","progressbar");track.setAttribute("aria-label","Quiz progress");track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",String(N));track.setAttribute("aria-valuenow",String(index+1));add(track,"span","sc-progress-fill").style.width=(100*(index+1)/N)+"%";
const h=add(card,"h2","sc-question",q.prompt);h.tabIndex=-1;
const options=add(card,"div","sc-options");options.setAttribute("role","group");options.setAttribute("aria-label","Choose the answer closest to your experience");
q.options.forEach((o,i)=>{const b=btn(options,o.text,()=>choose(i),"sc-choice");if(answers[index]===i){b.classList.add("sc-choice-selected");b.setAttribute("aria-pressed","true")}});
add(card,"p","sc-fineprint","Choose what fits your experience. You can skip any question.");if(move)focus();}
function section(card,title){const s=add(card,"section","sc-section");add(s,"h3","",title);return s}
function list(parent,items){const ul=add(parent,"ul","sc-next");items.forEach(x=>add(ul,"li","",x));return ul}
function result(){locked=false;const r=model.calculate(answers);root.replaceChildren();const card=add(root,"section","sc-results sd-result");card.setAttribute("aria-label","Your private self-reflection results");card.dataset.pattern=r.key;
add(card,"p","sc-result-kicker","Your reflection — "+N+" questions completed");const h=add(card,"h2","sc-result-title",r.profile.title);h.tabIndex=-1;
const box=add(card,"div","sd-result-box");add(box,"p","sd-result-answer",r.profile.lead);add(box,"p","sd-result-boundary","Only you can decide whether an identity term describes you. No result determines an orientation.");
const breakdown=section(card,"Your five response indicators");add(breakdown,"p","sc-result-intro","These percentages summarize your answer positions separately. None is a percentage of being asexual; they do not add to 100%.");
r.indicators.forEach(d=>{const block=add(breakdown,"div","sc-dimension sd-dimension"),top=add(block,"div","sc-dimension-top");add(top,"strong","",d.label);add(top,"strong","",d.percent===null?"Not enough answers":d.percent+"%");
if(d.percent!==null){const meter=add(block,"div","sc-meter");meter.setAttribute("role","meter");meter.setAttribute("aria-label",d.label);meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax","100");meter.setAttribute("aria-valuenow",String(d.percent));meter.setAttribute("aria-valuetext",d.percent+" percent of this response scale");add(meter,"span").style.width=d.percent+"%";}
add(block,"p","sc-dimension-description",d.answered+" of "+d.total+" prompts answered. "+d.note);});
const evidence=section(card,"What your answers actually said");add(evidence,"p","","These are examples of your own choices, not a diagnosis.");const ul=add(evidence,"ul","sc-evidence");
r.evidence.forEach(x=>{const li=add(ul,"li","");add(li,"strong","",x.prompt);add(li,"span","","You chose: “"+x.answer+"”")});
if(r.uncertainCount)add(evidence,"p","sc-fineprint",r.uncertainCount+" unsure or skipped choices were excluded from the indicators.");
const meaning=section(card,"What to take from this pattern");add(meaning,"p","",r.profile.strength);add(meaning,"p","",r.profile.notice);
const pressure=r.indicators.find(x=>x.id==="pressure");if(pressure.percent!==null&&pressure.percent>=67)add(meaning,"p","","Your answers also described substantial external expectations. You do not need to tell anyone about this result, justify a boundary or change your identity to make someone else comfortable.");
const next=section(card,"Three next steps");list(next,r.profile.steps);const prompts=section(card,"Questions worth keeping");list(prompts,r.profile.questions);
const more=section(card,"Explore the question that matters to you next");const links=add(more,"div","sc-related");for(const [label,url,copy] of [["Aromantic vs. Asexual","/blog/aromantic-vs-asexual/","Compare romantic and sexual attraction."],["Am I Aromantic?","/tests/am-i-aromantic-quiz/","Explore romantic attraction separately."],["Why Don't I Want Sex With My Partner?","/tests/why-dont-i-want-sex-with-my-partner/","Reflect on current desire, not identity."]]){const a=link(links,label,url);add(a,"span","",copy)}
const method=section(card,"How your result was calculated");add(method,"p","",r.method);
const actions=add(card,"div","sc-result-actions");btn(actions,"Review my answers",()=>{index=0;question(true)},"sc-restart");btn(actions,"Retake — clear answers",()=>{answers=Array(N).fill(null);index=0;question(true)},"sc-back");
add(card,"p","sc-fineprint","Educational self-reflection for adults, not a validated assessment. This quiz does not save, send or share your answers.");focus();}
question(false);
})();
