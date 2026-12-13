(function () {
  "use strict";
  const form=document.getElementById("errand-form");
  const result=document.getElementById("errand-result");
  if(!form||!result)return;
  const ideas=Array.from(document.querySelectorAll("[data-errand-idea]"));
  let previous="",cursor=0;
  form.addEventListener("submit",function(event){
    event.preventDefault();
    const minutes=Number(form.elements.minutes.value);
    const budget=Number(form.elements.budget.value);
    const stage=form.elements.stage.value;
    const key=[minutes,budget,stage].join(":");
    const matches=ideas.filter(el=>Number(el.dataset.minutes)<=minutes&&Number(el.dataset.budget)<=budget&&(stage==="trusted"||el.dataset.stage==="public"));
    if(key!==previous){cursor=0;previous=key;}
    result.replaceChildren();
    result.hidden=false;
    if(!matches.length){result.textContent="No matching idea. Try a little more time or choose a free walk together.";return;}
    const choice=matches[cursor%matches.length];
    cursor++;
    const heading=document.createElement("h3");
    heading.textContent=choice.querySelector("h4").textContent.replace(/^\d+\.\s*/,"");
    result.append(heading);
    choice.querySelectorAll("p").forEach(p=>result.append(p.cloneNode(true)));
    const note=document.createElement("p");
    note.className="small muted";
    note.textContent="Suggestion "+(((cursor-1)%matches.length)+1)+" of "+matches.length+" matching ideas. Choose it together, or try another.";
    result.append(note);
    document.getElementById("errand-submit").textContent="Try another idea";
  });
  form.addEventListener("change",function(){previous="";cursor=0;result.hidden=true;result.replaceChildren();document.getElementById("errand-submit").textContent="Find an errand date";});
  form.addEventListener("reset",function(){previous="";cursor=0;result.hidden=true;result.replaceChildren();document.getElementById("errand-submit").textContent="Find an errand date";});
})();
