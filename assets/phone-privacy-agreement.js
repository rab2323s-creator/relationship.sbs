/* Local conversation aid; no network, storage or secret inputs. */
(function(){
"use strict";
const by=id=>document.getElementById(id);
const form=by("privacy-form");if(!form)return;
const fields=[{"key":"practical","label":"Borrowing a phone for a practical task","opts":[["ask","Ask each time; owner unlocks"],["together","Use together while owner is present"],["private","Keep devices separate"]]},{"key":"emergency","label":"Emergency contact information","opts":[["contacts","Use emergency contacts or a separate plan"],["limited","Discuss emergency-only code access (not technically enforced)"],["private","Keep device code private; discuss alternatives"]]},{"key":"messages","label":"Private messages, photos and journals","opts":[["private","Private; no searching"],["specific","Discuss or show a specific item only with fresh consent"]]},{"key":"accounts","label":"Email, social media and financial accounts","opts":[["separate","Separate personal credentials"],["shared","Separate personal credentials; authorized shared household services"]]},{"key":"review","label":"When to revisit the agreement","opts":[["anytime","Whenever either person requests a change"],["month","In a month and whenever either person requests"],["quarter","In three months and whenever either person requests"]]}];
const heading=by("privacy-heading"), advice=by("privacy-advice"), output=by("privacy-output"),copy=by("privacy-copy"),status=by("privacy-status");
function clear(){output.textContent="";output.hidden=true;copy.hidden=true;status.textContent="";}
function build(){
 clear();
 if(by("privacy-safety").value!=="yes"){
 heading.textContent="No agreement should be made under pressure";
 advice.textContent="Do not negotiate or share codes if saying no feels unsafe. Keep your choices private and consider independent support from a safer device. If consent has not been discussed, use the sample for reflection only.";
 return;
 }
 const lines=fields.map(f=>{const selected=f.opts.find(o=>o[0]===by("privacy-"+f.key).value)||f.opts[0];return f.label+": "+selected[1]+".";});
 const warning=by("privacy-emergency").value==="limited"?"Emergency-only permission is a promise, not a technical restriction. Consider less expansive alternatives first.":"";
 heading.textContent="Your digital privacy discussion draft";
 advice.textContent="Review every point together only if safe. Neither person has agreed until both freely accept it. Keep the more private option while there is disagreement.";
 output.textContent=["DIGITAL PRIVACY DISCUSSION DRAFT","We agree only after both people freely accept each point.",...lines,"Knowing a code does not authorize searching, copying, forwarding, or monitoring.","No secret checking or coerced access. Either person can withdraw permission at any time without punishment.","We keep personal account passwords and authentication codes separate.",warning].filter(Boolean).join("\n\n");
 output.hidden=false;copy.hidden=false;
}
form.hidden=false;
form.addEventListener("submit",event=>{event.preventDefault();build();});
form.addEventListener("change",()=>{clear();heading.textContent="Start with consent, not a code.";advice.textContent="Review the options and select Build my privacy agreement.";});
document.querySelectorAll("button[data-copy-id]").forEach(button=>{
 if(button.id!=="privacy-copy")button.hidden=false;
 button.addEventListener("click",async()=>{const node=by(button.dataset.copyId),target=button.id==="privacy-copy"?status:by("script-status");if(!node||!node.textContent.trim())return;try{await navigator.clipboard.writeText(node.textContent.trim());target.textContent="Copied. Remember that clipboard contents may be visible on shared devices.";}catch(error){target.textContent="Copy is unavailable. Select and copy the text manually only if safe.";}});
});
})();