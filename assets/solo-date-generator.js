(function(){"use strict";
const form=document.getElementById("solo-form"),result=document.getElementById("solo-result"),button=document.getElementById("solo-submit");
if(!form||!result||!button)return;
const ideas=Array.from(document.querySelectorAll("[data-solo-idea]"));let key="",cursor=0;
function reset(){key="";cursor=0;result.hidden=true;result.replaceChildren();button.textContent="Find my solo date";}
form.addEventListener("submit",function(event){event.preventDefault();
const m=Number(form.elements.minutes.value),b=Number(form.elements.budget.value),s=form.elements.setting.value,v=form.elements.mood.value;
const next=[m,b,s,v].join(":");if(next!==key){key=next;cursor=0;}
const matches=ideas.filter(e=>Number(e.dataset.minutes)<=m&&Number(e.dataset.budget)<=b&&(s==="any"||e.dataset.setting===s)&&(v==="any"||e.dataset.mood===v));
result.replaceChildren();result.hidden=false;result.removeAttribute("data-match");
if(!matches.length){result.textContent="No idea fits all four preferences. Try any mood, a different setting or more time. You can also choose a free home café.";button.textContent="Find my solo date";return;}
const i=cursor%matches.length,choice=matches[i];cursor++;
const h=document.createElement("h3");h.textContent=choice.querySelector("h4").textContent.replace(/^\d+\.\s*/,"");result.append(h);
choice.querySelectorAll("p").forEach(p=>result.append(p.cloneNode(true)));
const note=document.createElement("p");note.className="small muted";note.textContent="Idea "+(i+1)+" of "+matches.length+" matching self-dates.";result.append(note);
result.dataset.match=String(ideas.indexOf(choice)+1);button.textContent="Try another idea";
});form.addEventListener("change",reset);form.addEventListener("reset",reset);
})();
