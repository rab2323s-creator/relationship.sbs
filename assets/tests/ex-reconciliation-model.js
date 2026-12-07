/* Original educational decision aid; not a validated scale. */
(function(root,factory){const model=factory();root.ExReconciliationModel=model;if(typeof module==="object"&&module.exports)module.exports=model;})(globalThis,function(){"use strict";const dims=[
  {
    "id": "cause",
    "name": "Breakup clarity",
    "summary": "Understanding the actual reasons the relationship ended, without rewriting the past.",
    "action": "Write the main cause of the breakup, one concrete example and what would need to be different. You do not need to contact your ex to do this."
  },
  {
    "id": "change",
    "name": "Evidence of lasting change",
    "summary": "Observable behavior, accountability and consistency rather than promises.",
    "action": "Separate what has actually changed from what has merely been promised. Do not monitor, investigate or test your ex."
  },
  {
    "id": "mutual",
    "name": "Mutual choice and boundaries",
    "summary": "Respect for no contact, unpressured consent and freedom to decide.",
    "action": "Respect existing limits. Only consider a conversation if both people freely want one and it is safe."
  },
  {
    "id": "motives",
    "name": "Motivation and independence",
    "summary": "Choosing the relationship itself, rather than needing relief from loss or pressure.",
    "action": "Imagine your future if you never reunite. Identify one support or plan you can keep regardless of the decision."
  },
  {
    "id": "future",
    "name": "Future compatibility and repair",
    "summary": "Present-day fit, practical circumstances and a specific approach to avoiding old patterns.",
    "action": "Identify your non-negotiable needs and any unresolved practical difference. A reunion cannot substitute for agreement about those things."
  }
],questions=[
  {
    "id": "memory",
    "dimension": "motives",
    "prompt": "Imagine your ex texted, “I miss you.” What would matter most before you responded?",
    "insight": "A message can activate hope without providing evidence of change.",
    "options": [
      {
        "label": "I would want the pain of the breakup to stop, even if nothing changed.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I would mainly want to know whether they still love me.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I would notice my feelings but also ask what is different now.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I could decide whether a conversation fits my needs, without needing a reunion.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "cause",
    "dimension": "cause",
    "prompt": "If you had to explain the breakup without rewriting the past, how clear is the reason it happened?",
    "insight": "Understanding the actual cause helps you evaluate whether it has changed.",
    "options": [
      {
        "label": "I cannot really explain why it ended.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I know some reasons, but important parts remain unclear.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I understand the main problem, though details are unresolved.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I can name specific patterns or circumstances and why they made the relationship unworkable.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "promise",
    "dimension": "change",
    "prompt": "What evidence do you have that the main problem behind the breakup is different today?",
    "insight": "A promise is not the same as a repeated action.",
    "options": [
      {
        "label": "None; I mostly hope things will be different.",
        "value": 0,
        "flag": null
      },
      {
        "label": "There are apologies or promises, but little observable change.",
        "value": 1,
        "flag": null
      },
      {
        "label": "There have been specific improvements, but I have not seen them consistently.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I have observed relevant, sustained changes through ordinary interactions or reliable information, without monitoring.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "future",
    "dimension": "future",
    "prompt": "If you met your ex for the first time today, knowing what you know now, how well would your current goals fit?",
    "insight": "A shared past does not guarantee a compatible present.",
    "options": [
      {
        "label": "Our important goals still conflict.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I have not compared our present-day goals.",
        "value": 1,
        "flag": null
      },
      {
        "label": "Some goals align, but an important difference needs attention.",
        "value": 2,
        "flag": null
      },
      {
        "label": "Our current needs and future goals appear compatible, based on actual information.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "mutual",
    "dimension": "mutual",
    "prompt": "What has your ex actually communicated about reconnecting?",
    "insight": "Explicit willingness matters more than interpreting signals.",
    "options": [
      {
        "label": "They have said no, asked for no contact, blocked contact, or there is a no-contact restriction.",
        "value": 0,
        "flag": "no_contact"
      },
      {
        "label": "They have not expressed a wish to reconnect; I am guessing from signs.",
        "value": 1,
        "flag": "unknown_interest"
      },
      {
        "label": "They are open to talking but have not expressed interest in discussing a possible reunion.",
        "value": 2,
        "flag": "unknown_interest"
      },
      {
        "label": "They have explicitly and freely expressed interest in discussing a possible reunion.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "loneliness",
    "dimension": "motives",
    "prompt": "On a day when you feel supported and less lonely, how does the idea of returning feel?",
    "insight": "The desire for relief and the desire for this relationship may be different.",
    "options": [
      {
        "label": "I mainly want them back when I feel alone or rejected.",
        "value": 0,
        "flag": null
      },
      {
        "label": "The urgency changes greatly depending on my mood.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I still consider returning, but can distinguish loneliness from the decision.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I can weigh the decision even on good days, without expecting them to rescue me from loneliness.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "pattern",
    "dimension": "cause",
    "prompt": "Looking back at the last months of the relationship, what do you understand about the repeated pattern that led to the breakup?",
    "insight": "Remembering the whole relationship is more useful than judging it by its best day.",
    "options": [
      {
        "label": "I focus mostly on good memories and avoid the difficult pattern.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I remember the problems but cannot explain how they repeated.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I can describe the pattern and some conditions that kept it going.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I can name the relevant pattern or circumstances, their impact and what would have to change, without excusing harm.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "accountability",
    "dimension": "change",
    "prompt": "When responsibility for the breakup has come up, what have you actually observed?",
    "insight": "Accountability identifies behavior and impact; responsibility for abuse belongs to the person who used it.",
    "options": [
      {
        "label": "Denial, blame or pressure to forget what happened.",
        "value": 0,
        "flag": null
      },
      {
        "label": "General apologies without a clear account of the behavior.",
        "value": 1,
        "flag": null
      },
      {
        "label": "Specific responsibility has been acknowledged, but repair is incomplete.",
        "value": 2,
        "flag": null
      },
      {
        "label": "Any harmful actions have been specifically acknowledged with relevant repair and no demand for forgiveness; or the cause was practical and accurately acknowledged.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "practical",
    "dimension": "future",
    "prompt": "If distance, timing, work, family or other circumstances contributed to the breakup, what is different now?",
    "insight": "A practical cause needs a practical solution, not only stronger feelings.",
    "options": [
      {
        "label": "The obstacle remains unchanged or we have no workable plan.",
        "value": 0,
        "flag": null
      },
      {
        "label": "We hope it resolves itself, but nothing concrete is arranged.",
        "value": 1,
        "flag": null
      },
      {
        "label": "There is a plausible plan, but important details are unresolved.",
        "value": 2,
        "flag": null
      },
      {
        "label": "The relevant obstacle has changed or we have a realistic, mutually acceptable plan; if none was involved, our practical needs are compatible.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "safety-history",
    "dimension": "mutual",
    "prompt": "During the relationship or since the breakup, have there been threats, violence, stalking, coercion, sexual pressure or fear of saying no?",
    "insight": "Safety and freedom to refuse cannot be averaged away.",
    "options": [
      {
        "label": "Yes, one or more of these has happened.",
        "value": 0,
        "flag": "safety"
      },
      {
        "label": "I am unsure whether some behavior was coercive or unsafe.",
        "value": 1,
        "flag": "safety_uncertain"
      },
      {
        "label": "No such behavior, but I still feel uneasy about asserting a boundary.",
        "value": 2,
        "flag": "safety_uncertain"
      },
      {
        "label": "No; I have not experienced or used these behaviors, and both of us could safely say no.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "changed-self",
    "dimension": "change",
    "prompt": "What have you done since the breakup about a pattern you personally had the ability to change?",
    "insight": "Personal growth is about choices you control, not carrying another person's responsibility.",
    "options": [
      {
        "label": "I expect my ex to make the changes while I do nothing about my own choices.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I know what I want to change, but have not practiced it.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I have made some changes, though I am still building consistency.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I have practiced relevant changes or maintained healthy boundaries, without taking responsibility for someone else's harmful behavior.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "decision",
    "dimension": "motives",
    "prompt": "If your ex decided they did not want to return, what would that mean for your decision today?",
    "insight": "Respecting a no is essential even when it hurts.",
    "options": [
      {
        "label": "I would feel I must find a way to convince them.",
        "value": 0,
        "flag": "boundary"
      },
      {
        "label": "I would struggle to accept it and might keep hoping they change their mind.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I would be hurt, but I could respect their decision.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I could respect their choice, grieve if needed and continue building my own life.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "repair",
    "dimension": "cause",
    "prompt": "Can you distinguish the problem that ended the relationship from the feelings that followed the breakup?",
    "insight": "Grief and regret do not establish that the cause of the breakup has been resolved.",
    "options": [
      {
        "label": "I take missing them as evidence the breakup was a mistake.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I know they are different, but tend to overlook the original problem.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I can usually separate the two, although I still feel torn.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I can hold both truths: the loss matters, and the original problem still needs an answer.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "boundaries",
    "dimension": "mutual",
    "prompt": "How have boundaries been handled since the breakup?",
    "insight": "Respect for autonomy is observable even when people are apart.",
    "options": [
      {
        "label": "One of us has ignored a clear request for space, used pressure or repeatedly contacted the other against their wishes.",
        "value": 0,
        "flag": "boundary"
      },
      {
        "label": "Boundaries have not been clarified, or contact is uncertain.",
        "value": 1,
        "flag": "unknown_interest"
      },
      {
        "label": "The stated boundaries are mostly respected, but some details are unclear.",
        "value": 2,
        "flag": "unknown_interest"
      },
      {
        "label": "Both respect stated limits, including no contact if requested, without guilt or pressure.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "consistency",
    "dimension": "change",
    "prompt": "When a disappointment or disagreement has occurred since the breakup, what have you observed?",
    "insight": "Consistency under stress is stronger evidence than behavior during a reunion conversation.",
    "options": [
      {
        "label": "The old harmful pattern has returned.",
        "value": 0,
        "flag": null
      },
      {
        "label": "There has been little opportunity to see how either person handles disagreement.",
        "value": 1,
        "flag": null
      },
      {
        "label": "There are some better responses, but the pattern is not yet consistent.",
        "value": 2,
        "flag": null
      },
      {
        "label": "Relevant changes have held through real disagreements, without pressure or retaliation.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "agreements",
    "dimension": "future",
    "prompt": "If you were to begin a new relationship together, how clear are the agreements about the issue that ended the old one?",
    "insight": "A new relationship needs a new agreement, not only a return to the old one.",
    "options": [
      {
        "label": "We would probably avoid talking about it.",
        "value": 0,
        "flag": null
      },
      {
        "label": "We have vague hopes, but no specific agreement.",
        "value": 1,
        "flag": null
      },
      {
        "label": "We can name what needs to change, but some details are unresolved.",
        "value": 2,
        "flag": null
      },
      {
        "label": "There are clear, mutually understood expectations and a realistic way to address setbacks, based on safe, voluntary discussion.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "cycle",
    "dimension": "cause",
    "prompt": "If there have been previous breakups and reunions, what explains why this one would be different?",
    "insight": "Repeated reunions are not proof that the underlying problem is improving.",
    "options": [
      {
        "label": "The same cycle has repeated and nothing relevant has changed.",
        "value": 0,
        "flag": null
      },
      {
        "label": "I hope this time will be different but cannot say why.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I can identify what must change, although evidence is incomplete.",
        "value": 2,
        "flag": null
      },
      {
        "label": "I can identify specific evidence of change; or this is the first breakup and I understand its actual cause.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "free-choice",
    "dimension": "mutual",
    "prompt": "Could both of you decline a reunion or ask for more time without consequences?",
    "insight": "A genuine choice requires the ability to refuse.",
    "options": [
      {
        "label": "No; there are threats, intimidation, punishment or serious pressure.",
        "value": 0,
        "flag": "safety"
      },
      {
        "label": "I am not sure either of us can safely or freely refuse.",
        "value": 1,
        "flag": "safety_uncertain"
      },
      {
        "label": "I think so, but mutual willingness has not been clearly confirmed.",
        "value": 2,
        "flag": "unknown_interest"
      },
      {
        "label": "Yes; both can freely refuse or take time, and neither treats a reunion as something owed.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "self-worth",
    "dimension": "motives",
    "prompt": "If a reunion were not available, could you still make plans that are meaningful to you?",
    "insight": "An independent future can make a decision less dependent on desperation.",
    "options": [
      {
        "label": "Right now, I feel that my future depends entirely on getting them back.",
        "value": 0,
        "flag": null
      },
      {
        "label": "It is hard to imagine a future without them.",
        "value": 1,
        "flag": null
      },
      {
        "label": "I can imagine my own future, even though the loss is painful.",
        "value": 2,
        "flag": null
      },
      {
        "label": "Yes; I have a life and plans that matter regardless of whether we reconnect.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  },
  {
    "id": "next",
    "dimension": "future",
    "prompt": "What would a careful next step look like, assuming contact is safe and freely welcomed by both?",
    "insight": "A conversation, if welcome and safe, is not a commitment to restart the relationship.",
    "options": [
      {
        "label": "Immediately resume the relationship and hope the problems are gone.",
        "value": 0,
        "flag": null
      },
      {
        "label": "Make a commitment first, then work out the details.",
        "value": 1,
        "flag": null
      },
      {
        "label": "Allow time to assess unresolved questions before making a decision.",
        "value": 2,
        "flag": null
      },
      {
        "label": "Keep commitments separate until real evidence, shared expectations and both people's choices support a decision.",
        "value": 3,
        "flag": null
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null,
        "flag": null
      }
    ]
  }
],profiles={
  "safety": {
    "title": "Safety and independence come first",
    "intro": "Your answers describe possible coercion, fear, threats or unsafe boundaries. A percentage cannot establish safety. Do not use this quiz as a reason to reconnect. Consider confidential independent support from a specialist or trusted person using a safer device if needed."
  },
  "boundary": {
    "title": "Respect the boundary — do not pursue a reunion",
    "intro": "Your answers indicate a stated no, a no-contact restriction, or difficulty respecting a boundary. A reunion requires two freely willing people. Do not bypass blocks, restrictions or requests for space. Focus on support and decisions within your control."
  },
  "uncertain": {
    "title": "Mutual readiness or safety is unconfirmed",
    "intro": "There is not enough clear evidence that both people freely want to discuss a reunion, or that it is safe. Silence, social media activity and indirect signals are not consent. You do not need to initiate contact to resolve uncertainty."
  },
  "insufficient": {
    "title": "Not enough answers for a full profile",
    "intro": "Your choice to skip is respected. You can review individual areas with enough answers, but a full decision profile would be misleading."
  },
  "notready": {
    "title": "The old reasons still need an answer",
    "intro": "Your answers suggest that important causes of the breakup, changed behavior or future compatibility are unresolved. Missing your ex can be meaningful without being a reason to return. Focus on what is known, not what you hope will happen."
  },
  "pause": {
    "title": "More evidence before a second chance",
    "intro": "Some conditions may have improved, but one or more areas still need clearer evidence. You do not have to decide now. A second chance should not depend on rushing past unresolved differences or making commitments before you are ready."
  },
  "explore": {
    "title": "Conditions for a cautious conversation",
    "intro": "Your answers describe stronger clarity, observable change, compatibility and mutual choice. This is not a recommendation to reunite or proof that your ex feels the same. If contact remains safe, explicitly welcome and unrestricted, you may choose whether to have a conversation without committing to a relationship."
  }
};function calculate(answers){
 if(!Array.isArray(answers)||answers.length!==questions.length)throw Error("Expected 20 answers");
 const selected=questions.map((q,i)=>{const a=answers[i];if(!Number.isInteger(a)||a<0||a>=q.options.length)throw Error("Invalid answer");return {q,choice:q.options[a]};});
 const ds=dims.map(d=>{const rows=selected.filter(x=>x.q.dimension===d.id),valid=rows.filter(x=>x.choice.value!==null);return {...d,answered:valid.length,total:rows.length,score:valid.length>=3?Math.round(valid.reduce((s,x)=>s+x.choice.value,0)/(valid.length*3)*100):null};});
 const count=selected.filter(x=>x.choice.value!==null).length,scores=Object.fromEntries(ds.map(d=>[d.id,d.score]));
 const flags=selected.filter(x=>x.choice.flag),has=f=>flags.some(x=>x.choice.flag===f);
 const enough=count>=16&&ds.every(d=>d.score!==null);
 const val=id=>selected.find(x=>x.q.id===id).choice.value;
 const criticalClear=["mutual","safety-history","free-choice","boundaries"].every(id=>val(id)===3);
 const evidenceClear=["promise","consistency","accountability","agreements"].every(id=>val(id)===3);
 const avg=enough?Math.round(ds.reduce((s,d)=>s+d.score,0)/5):null;
 let key;
 if(has("safety")||has("safety_uncertain"))key="safety";
 else if(has("no_contact")||has("boundary"))key="boundary";
 else if(!enough)key="insufficient";
 else if(!criticalClear||has("unknown_interest"))key="uncertain";
 else if(scores.cause<50||scores.change<50||scores.future<50||avg<50)key="notready";
 else if(evidenceClear&&ds.every(d=>d.score>=75)&&avg>=80)key="explore";
 else key="pause";
 const blocked=["safety","boundary","uncertain","insufficient"].includes(key);
 return {key,profile:profiles[key],count,overall:blocked?null:avg,dims:ds,flags,priorities:ds.filter(d=>d.score!==null).sort((a,b)=>a.score-b.score),examples:selected.filter(x=>x.choice.value!==null&&x.choice.value<=1&&!x.choice.flag).sort((a,b)=>a.choice.value-b.choice.value)};
}
return {dimensions:dims,questions,profiles,calculate};});