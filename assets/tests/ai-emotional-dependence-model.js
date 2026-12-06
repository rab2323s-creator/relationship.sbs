/* Original, nonclinical reflection model. No diagnostic cutoffs or external requests. */
(function(root,factory){const model=factory();root.AIEmotionalDependenceModel=model;if(typeof module==="object"&&module.exports)module.exports=model;})(globalThis,function(){"use strict";const dims=[
  {
    "id": "emotional",
    "name": "Emotional reliance",
    "short": "Emotional reliance",
    "summary": "How much reassurance, comfort or emotional regulation you seek from AI.",
    "action": "Before opening a chat for comfort, name the feeling and one other way to meet that need, such as a walk, a journal or talking with someone you trust."
  },
  {
    "id": "habits",
    "name": "Daily habit rigidity",
    "short": "Daily habits",
    "summary": "How often an intended choice turns into an automatic or longer-than-planned session.",
    "action": "Choose one purpose for the next nonessential session and a natural stopping point. Keep needed work or accessibility use separate from optional chatting."
  },
  {
    "id": "impact",
    "name": "Personal life impact",
    "short": "Life impact",
    "summary": "How much AI use has displaced sleep, self-care, work, study or activities you value.",
    "action": "Protect one essential routine first, such as bedtime or a work block. If essential activities are repeatedly disrupted, seek qualified support."
  },
  {
    "id": "social",
    "name": "Social reliance",
    "short": "Social reliance",
    "summary": "Whether AI has become a replacement for human support you actually want or need.",
    "action": "Choose one accessible source of human connection: a trusted person, peer group, community space or qualified professional. Online human support counts too."
  },
  {
    "id": "disengage",
    "name": "Difficulty disengaging",
    "short": "Disengagement difficulty",
    "summary": "How difficult it feels to pause, end a chat or tolerate a change in the system.",
    "action": "Try a brief, manageable break from optional emotional chatting and plan an alternative source of support. Do not remove essential supports abruptly."
  }
],questions=[
  {
    "id": "habit-check",
    "dimension": "habits",
    "prompt": "You have a few minutes between tasks. How often do you open an AI chat without having a specific reason to use it?",
    "options": [
      {
        "label": "I usually open AI with a purpose, or choose something else.",
        "value": 0
      },
      {
        "label": "I sometimes open it out of habit, then decide what to do.",
        "value": 1
      },
      {
        "label": "I often open it automatically, even if I meant to do something else.",
        "value": 2
      },
      {
        "label": "I find myself returning to it repeatedly without meaning to.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Automatic opening may be an early sign of a less deliberate habit."
  },
  {
    "id": "comfort",
    "dimension": "emotional",
    "prompt": "After a difficult day, how much do you rely on AI to feel emotionally settled?",
    "options": [
      {
        "label": "It is one option among several, or I do not use it for this.",
        "value": 0
      },
      {
        "label": "It helps, but other ways of coping usually work too.",
        "value": 1
      },
      {
        "label": "It has become my main source of comfort in difficult moments.",
        "value": 2
      },
      {
        "label": "I struggle to feel settled unless I can talk to AI.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Comfort can be helpful; having only one route to it may reduce flexibility."
  },
  {
    "id": "time",
    "dimension": "habits",
    "prompt": "When you start an optional chat intending to spend ten minutes, what usually happens?",
    "options": [
      {
        "label": "I finish when I choose, even if the chat is interesting.",
        "value": 0
      },
      {
        "label": "I sometimes stay longer, but can stop without much difficulty.",
        "value": 1
      },
      {
        "label": "I regularly stay much longer than planned.",
        "value": 2
      },
      {
        "label": "I repeatedly lose track of time and find it hard to stop.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "A mismatch between intention and behavior can be worth exploring."
  },
  {
    "id": "connection",
    "dimension": "social",
    "prompt": "When something important happens, whom do you want to tell first?",
    "options": [
      {
        "label": "I choose a person, a journal, AI or another option depending on what happened.",
        "value": 0
      },
      {
        "label": "I sometimes tell AI first, but still share important things with people I want to reach.",
        "value": 1
      },
      {
        "label": "I often tell AI instead of a person I would otherwise want to contact.",
        "value": 2
      },
      {
        "label": "AI has become almost the only place I share important personal experiences, even when I want human support.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "The concern is unwanted replacement of human support, not preferring quiet or online connection."
  },
  {
    "id": "sleep",
    "dimension": "impact",
    "prompt": "During the last 30 days, has optional AI chatting affected the sleep you need?",
    "options": [
      {
        "label": "No; it has not displaced sleep I need.",
        "value": 0
      },
      {
        "label": "Once or occasionally, I stayed up longer than intended.",
        "value": 1
      },
      {
        "label": "It has repeatedly delayed sleep or made me tired the next day.",
        "value": 2
      },
      {
        "label": "I have repeatedly lost substantial sleep and struggled with daily functioning because of it.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Disrupted sleep deserves attention independently of your overall score."
  },
  {
    "id": "validation",
    "dimension": "emotional",
    "prompt": "When you are unsure about a personal decision, how much do you need AI's reassurance before trusting your own judgment?",
    "options": [
      {
        "label": "I can decide for myself, whether or not I consult AI.",
        "value": 0
      },
      {
        "label": "I sometimes ask for reassurance, then make my own choice.",
        "value": 1
      },
      {
        "label": "I often return for reassurance before feeling able to decide.",
        "value": 2
      },
      {
        "label": "I regularly feel unable to make ordinary personal decisions without AI reassurance.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Repeated reassurance can make independent decisions feel harder."
  },
  {
    "id": "pause",
    "dimension": "disengage",
    "prompt": "If your favorite AI chat is unavailable for an evening, how do you usually respond?",
    "options": [
      {
        "label": "I can move on to another activity or source of support.",
        "value": 0
      },
      {
        "label": "I miss it, but adjust without major difficulty.",
        "value": 1
      },
      {
        "label": "I feel unsettled and keep checking when it will return.",
        "value": 2
      },
      {
        "label": "I become very distressed and struggle to carry on with the evening.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Missing a familiar routine is understandable; serious distress warrants support."
  },
  {
    "id": "priorities",
    "dimension": "habits",
    "prompt": "When you have planned an activity you enjoy, what happens if a chat is especially engaging?",
    "options": [
      {
        "label": "I can choose the activity and return to the chat later if I want.",
        "value": 0
      },
      {
        "label": "I sometimes delay it briefly, then follow through.",
        "value": 1
      },
      {
        "label": "I often postpone the activity to continue chatting.",
        "value": 2
      },
      {
        "label": "I repeatedly abandon plans I wanted to keep because I cannot stop the chat.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Look at whether optional use is crowding out chosen priorities."
  },
  {
    "id": "human-talk",
    "dimension": "social",
    "prompt": "When you want a supportive conversation with another person, how has AI affected that choice?",
    "options": [
      {
        "label": "It has not reduced the human conversations I want.",
        "value": 0
      },
      {
        "label": "It sometimes helps me prepare for those conversations.",
        "value": 1
      },
      {
        "label": "I often choose AI instead, even when I want human connection.",
        "value": 2
      },
      {
        "label": "I repeatedly avoid human conversations I want because AI feels like the only tolerable option.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Support can include accessible online communities and trusted professionals."
  },
  {
    "id": "mood",
    "dimension": "emotional",
    "prompt": "How much does the tone of an AI response affect how you feel about yourself?",
    "options": [
      {
        "label": "I know a response is generated and do not depend on it for my self-worth.",
        "value": 0
      },
      {
        "label": "It can affect my mood briefly, but I can put it in perspective.",
        "value": 1
      },
      {
        "label": "I often feel my self-worth rise or fall depending on how AI responds.",
        "value": 2
      },
      {
        "label": "I find my sense of worth strongly dependent on the chatbot's response.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Your worth is not determined by generated text."
  },
  {
    "id": "responsibilities",
    "dimension": "impact",
    "prompt": "Has optional AI use interfered with work, study, household tasks or other responsibilities you intended to complete?",
    "options": [
      {
        "label": "No; I use it around my responsibilities or to help complete them.",
        "value": 0
      },
      {
        "label": "Occasionally I postpone a task, but recover the time.",
        "value": 1
      },
      {
        "label": "I have repeatedly missed or delayed important tasks.",
        "value": 2
      },
      {
        "label": "I have experienced serious or repeated consequences and still struggle to stop.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Recurring interference with essential responsibilities merits attention."
  },
  {
    "id": "stop-attempt",
    "dimension": "disengage",
    "prompt": "When you choose to reduce optional chatting, how well can you follow through?",
    "options": [
      {
        "label": "I can change the routine when I choose, or have not needed to reduce it.",
        "value": 0
      },
      {
        "label": "It takes effort, but I generally follow through.",
        "value": 1
      },
      {
        "label": "I have repeatedly returned earlier than I intended.",
        "value": 2
      },
      {
        "label": "I have repeatedly tried to reduce use and felt unable to do so.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Repeated difficulty following a chosen limit is different from frequent planned use."
  },
  {
    "id": "coping",
    "dimension": "emotional",
    "prompt": "When AI does not give the comforting response you hoped for, what do you tend to do?",
    "options": [
      {
        "label": "I can accept it, try another coping strategy or ask a person.",
        "value": 0
      },
      {
        "label": "I sometimes rephrase once or twice, then move on.",
        "value": 1
      },
      {
        "label": "I often keep asking until I get reassurance that feels right.",
        "value": 2
      },
      {
        "label": "I find it very difficult to stop until AI gives me the reassurance I need.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Notice whether reassurance helps you move forward or keeps you in a loop."
  },
  {
    "id": "automatic-return",
    "dimension": "habits",
    "prompt": "After you end an optional AI conversation, how often do you reopen it before doing what you planned next?",
    "options": [
      {
        "label": "Rarely or never; I usually move on.",
        "value": 0
      },
      {
        "label": "Occasionally, but I can redirect myself.",
        "value": 1
      },
      {
        "label": "Often, even when I intended to do something different.",
        "value": 2
      },
      {
        "label": "Repeatedly, despite wanting to move on and experiencing consequences.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Returning before your chosen next activity can signal a rigid habit."
  },
  {
    "id": "human-support",
    "dimension": "social",
    "prompt": "If you need support that a chatbot cannot provide, how does seeking help from a person feel?",
    "options": [
      {
        "label": "I can seek human help when needed, even if it is online.",
        "value": 0
      },
      {
        "label": "I may feel hesitant, but I can still seek it.",
        "value": 1
      },
      {
        "label": "I often postpone reaching out because I prefer AI's predictability.",
        "value": 2
      },
      {
        "label": "I repeatedly avoid needed human support because I feel unable to turn away from AI.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "AI cannot provide all forms of care, accountability or emergency assistance."
  },
  {
    "id": "self-care",
    "dimension": "impact",
    "prompt": "Has optional AI chatting displaced meals, movement, personal care or another basic need?",
    "options": [
      {
        "label": "No; my basic needs remain protected.",
        "value": 0
      },
      {
        "label": "Occasionally I put one off, then take care of it.",
        "value": 1
      },
      {
        "label": "I repeatedly delay basic needs more than I want.",
        "value": 2
      },
      {
        "label": "I have repeatedly neglected basic needs or experienced significant harm.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Protecting basic needs takes priority over an average score."
  },
  {
    "id": "change",
    "dimension": "disengage",
    "prompt": "If the chatbot changes its tone, memory or availability, how difficult is it to adjust?",
    "options": [
      {
        "label": "I can feel disappointed and adapt, or it does not affect me.",
        "value": 0
      },
      {
        "label": "I may feel sad or frustrated for a while but can use other supports.",
        "value": 1
      },
      {
        "label": "I often struggle to adjust and spend a lot of time trying to recover the old experience.",
        "value": 2
      },
      {
        "label": "The change causes substantial distress and interferes with my daily life.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "A sense of loss can be real even though the system does not have human feelings."
  },
  {
    "id": "overall-impact",
    "dimension": "impact",
    "prompt": "Looking at the last month, how much has optional AI use affected the life you want to live?",
    "options": [
      {
        "label": "It supports my life or has little effect on what matters to me.",
        "value": 0
      },
      {
        "label": "There have been small trade-offs I can address.",
        "value": 1
      },
      {
        "label": "It has repeatedly displaced important things I want or need to do.",
        "value": 2
      },
      {
        "label": "It is causing serious ongoing problems, and I feel unable to change the pattern.",
        "value": 3
      },
      {
        "label": "Not sure / prefer not to answer",
        "value": null
      }
    ],
    "insight": "Significant functional impact deserves help even when other scores are low."
  }
],profiles={
  "flexible": {
    "title": "Flexible and supportive use",
    "sub": "AI is one tool, not your only source of support.",
    "intro": "Your answers generally describe choice and room for other activities. Enjoying an AI conversation or using it frequently for a clear purpose is not, by itself, evidence of a problem. Keep the routines and connections that work for you."
  },
  "attached": {
    "title": "Emotional attachment with retained flexibility",
    "sub": "AI feels meaningful, while you still have room to choose.",
    "intro": "Your answers suggest that emotional comfort or some habitual use has become important. This need not be a problem in itself. Notice which situations draw you back and preserve other sources of reassurance, care and enjoyment."
  },
  "narrowing": {
    "title": "A narrowing support circle",
    "sub": "AI may be taking up space you want to keep for other supports.",
    "intro": "Your answers describe a pattern of relying on AI more than you would like, replacing wanted human support or repeatedly returning to optional chats. This is a prompt to broaden your choices, not a judgment about how many friends you should have."
  },
  "difficulty": {
    "title": "Difficulty disengaging or daily-life disruption",
    "sub": "Your reported difficulties deserve attention, independent of any label.",
    "intro": "Your answers indicate significant challenges stopping, coping with changes or protecting important daily routines. You do not need to wait for a diagnosis to seek help. Start with a manageable change and consider a qualified mental-health professional, especially if sleep, self-care, work or study are affected."
  },
  "insufficient": {
    "title": "Not enough answers for a full profile",
    "sub": "Your choice not to answer is respected.",
    "intro": "A complete profile would be misleading with this amount of information. You can still review any dimensions with enough answers. You may retake the quiz when you feel comfortable or use the guide below without taking it."
  }
};function calculate(answers){
 if(!Array.isArray(answers)||answers.length!==questions.length)throw Error("Expected one answer per question");
 const selected=questions.map((q,i)=>{const a=answers[i];if(!Number.isInteger(a)||a<0||a>=q.options.length)throw Error("Invalid answer index");return {q,choice:q.options[a]};});
 const ds=dims.map(d=>{const rows=selected.filter(x=>x.q.dimension===d.id),valid=rows.filter(x=>x.choice.value!==null);return {...d,answered:valid.length,total:rows.length,score:valid.length>=2?Math.round(valid.reduce((s,x)=>s+x.choice.value,0)/(valid.length*3)*100):null};});
 const count=selected.filter(x=>x.choice.value!==null).length;
 const scores=Object.fromEntries(ds.map(d=>[d.id,d.score]));
 const enough=count>=14&&ds.every(d=>d.score!==null);
 const overall=enough?Math.round(ds.reduce((s,d)=>s+d.score,0)/ds.length):null;
 const flags=selected.filter(x=>x.choice.value===3&&["sleep","responsibilities","self-care","overall-impact","change"].includes(x.q.id));
 const strong=ds.filter(d=>d.score!==null).sort((a,b)=>a.score-b.score);
 const priorities=strong.slice().reverse();
 let key="insufficient";
 if(enough){
 if(flags.length||scores.impact>=67||scores.disengage>=67)key="difficulty";
 else if(scores.social>=50||scores.habits>=67||overall>=50)key="narrowing";
 else if(overall>=25||scores.emotional>=34||ds.some(d=>d.score>=34))key="attached";
 else key="flexible";
 }
 return {key,profile:profiles[key],count,overall,dims:ds,flags,priorities,strong,examples:selected.filter(x=>x.choice.value>=2).sort((a,b)=>b.choice.value-a.choice.value)};
}
return {dimensions:dims,questions,profiles,calculate};});