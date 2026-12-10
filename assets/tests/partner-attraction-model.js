/* Original observation-based educational model; no network or storage. */
(function(root,factory){const data=factory();root.PartnerAttractionModel=data;if(typeof module==="object"&&module.exports)module.exports=data;})(typeof globalThis!=="undefined"?globalThis:this,function factory() {
"use strict";
const dimensions=[
{id:"initiative",name:"Initiative & chosen closeness",summary:"Whether your partner voluntarily makes room for connection.",action:"Ask what kind of time together would feel welcome this week."},
{id:"expression",name:"Expressions of attraction",summary:"How your partner communicates interest in ways meaningful to you, without assuming sex or compliments are required.",action:"Ask which expressions of affection feel natural to each of you."},
{id:"response",name:"Response to bids for closeness",summary:"Whether invitations for connection receive a respectful, engaged response; declining touch is always allowed.",action:"Offer a low-pressure invitation and respect the answer."},
{id:"pattern",name:"Change across ordinary circumstances",summary:"Whether observable changes are persistent, intermittent or associated with circumstances you know about.",action:"Discuss when the change began and what else was happening; avoid guessing a cause."},
{id:"dialogue",name:"Openness & respect",summary:"Whether you can discuss attraction, uncertainty and boundaries without pressure or humiliation.",action:"Choose a calm time to ask how closeness has felt lately, without demanding reassurance."}
];
const q=(id,dimension,prompt,opts)=>({id,dimension,prompt,options:opts.map(x=>({text:x[0],value:x[1],insight:x[2],flag:x[3]||""}))});
const u=["I haven't seen enough to answer, or this doesn't fit our relationship.",null,"There is not enough information here to interpret this behavior."];
const questions=[
q("ordinary","initiative","When you are both free for a little while, what does your partner usually do?",[
["They sometimes choose to sit with me or suggest something we can enjoy together.",3,"You report voluntary shared time."],["They join me when I suggest it, but rarely suggest it themselves.",2,"You report participation, with less initiative."],["They are often distracted or postpone time together.",1,"Shared time sounds harder to arrange."],["They routinely choose separate activities even when we could comfortably spend time together.",0,"You report little voluntary time together; the reason is not established."],u]),
q("notice","expression","Think of a recent ordinary moment. How did your partner express that they found you appealing or enjoyed being close?",[
["They expressed it in a way I recognize, such as a warm look, words or playful attention.",3,"You report recognizable expressions of interest."],["There are occasional signs, but they are quieter than before.",2,"Expressions are present but less easy to notice."],["I mostly notice these expressions after asking for them.",1,"You report few spontaneous expressions."],["I cannot recall a recent expression of that kind despite opportunities.",0,"You report a lack of observable expressions, not proof of absent attraction."],u]),
q("small-bid","response","When you invite them to share a small moment—a walk, a conversation or sitting close—how do they respond?",[
["They often engage, or kindly offer another time if they are unavailable.",3,"You describe engaged responses, including respectful alternatives."],["They sometimes join in, though other times they seem preoccupied.",2,"Responses appear mixed."],["They frequently brush past the invitation without addressing it.",1,"Several invitations seem to go unanswered."],["They regularly dismiss invitations without discussion or an alternative.",0,"You report a recurring lack of engagement with invitations."],u]),
q("reunion","initiative","After time apart, what happens when you reconnect?",[
["They often show that they are glad to reconnect, in their own way.",3,"Reconnection seems to be mutually welcomed."],["We reconnect comfortably, but I usually start the conversation or activity.",2,"You report comfortable but mostly user-initiated reconnection."],["Reconnecting tends to feel like an item on the schedule.",1,"You describe limited intentional reconnection."],["They rarely make room to reconnect when they have the opportunity.",0,"You report few voluntary reconnection moments."],u]),
q("flirt","expression","In whatever way flirting or romantic interest normally looks for you two, what has been happening lately?",[
["Their familiar expressions of interest still appear.",3,"You report continuity in your partner's own style."],["They appear occasionally, though less often or differently.",2,"The style or frequency has changed."],["They are now unusual, even in situations where they used to happen.",1,"You notice a decline from your own baseline."],["They have largely stopped across ordinary situations.",0,"You report a broad reduction in recognizable expressions."],u]),
q("decline","response","When either of you does not want physical affection, what usually follows?",[
["They respect the answer and warmth between us can continue in other ways.",3,"You report respect and continued non-demanding connection."],["The moment can feel awkward, but we can still reconnect later.",2,"You describe awkwardness with some repair."],["We tend to avoid the subject and have trouble reconnecting.",1,"You report difficulty discussing and recovering from a mismatch."],["A refusal leads to pressure, punishment, humiliation or fear.",0,"Pressure or punishment after refusal is a safety concern, not an attraction measure.","safety"],u]),
q("quiet-day","pattern","Compare a busy week with a genuinely calmer day. What do you notice?",[
["Their familiar warmth appears in both, even if it is expressed differently.",3,"You report continuity across circumstances."],["Warmth often returns when the pressure of the week eases.",2,"You notice a change associated with circumstances; it does not prove a cause.","context"],["Even on calmer days, the earlier warmth is hard to find.",1,"The reported change extends beyond busier periods."],["The change seems consistent across both busy and calm periods.",0,"You describe a persistent observable shift."],u]),
q("make-time","initiative","When a plan for enjoyable time together falls through, what does your partner tend to do?",[
["They sometimes suggest a realistic alternative on their own.",3,"You report active efforts to reconnect."],["They agree to an alternative if I suggest one.",2,"They participate, though initiative often comes from you."],["They say we'll do something later, but it seldom becomes a plan.",1,"You describe intentions without much follow-through."],["They rarely revisit canceled opportunities for connection.",0,"You report few attempts to restore shared time."],u]),
q("words","expression","When your partner talks about enjoying you or being drawn to you, how does it usually sound?",[
["They occasionally express specific things they enjoy about me or our closeness.",3,"You report specific verbal or communicated interest."],["They show appreciation in a quieter or less direct way that I can recognize.",2,"Their expression appears understated but recognizable."],["They usually give a brief answer only when I ask.",1,"You report limited unprompted communication about interest."],["They rarely communicate enjoyment or attraction in ways I can recognize.",0,"You report few recognizable expressions; communication styles may differ."],u]),
q("invitation","response","If you suggest an affectionate activity that both of you have enjoyed before, how does your partner typically respond?",[
["They engage when they want to, or clearly and kindly decline.",3,"You report a clear, respectful response; a no is not a negative sign by itself."],["Their interest varies, but we can usually find something comfortable for both of us.",2,"You describe variation with some mutual flexibility."],["Their response is often unclear and we rarely find another form of connection.",1,"You report uncertainty about shared alternatives."],["They routinely shut down the conversation without responding to the invitation.",0,"You report difficulty engaging around closeness."],u]),
q("baseline","pattern","Compared with your relationship's usual pattern—not someone else's relationship—what has changed in the last month?",[
["The familiar pattern of interest is mostly still there.",3,"You report a stable personal baseline."],["There has been a noticeable change alongside a specific life event or demanding period.",2,"You report a change occurring with known circumstances, not a verified explanation.","context"],["Interest has become harder to recognize over several weeks, without a clear pattern.",1,"You describe a noticeable but unclear shift."],["The change has been sustained in many settings for a longer period.",0,"You report sustained changes rather than one difficult day."],u]),
q("known-context","pattern","When circumstances affecting closeness change, such as time, rest or privacy, what happens?",[
["Their ways of connecting remain recognizable.",3,"You report recognizable connection across different conditions."],["I have seen them reconnect when those circumstances improve.",2,"You report some observable return of connection.","context"],["Better circumstances have not changed much so far.",1,"You report little observed improvement."],["There is a lasting reduction in connection even when conditions are comfortable.",0,"You report a change that is not limited to obvious difficult conditions."],u]),
q("ask","dialogue","If you say, 'I've missed feeling close to you lately,' how does your partner respond?",[
["They listen and share their perspective, even if it differs from mine.",3,"You describe a respectful exchange."],["They seem unsure what to say but are willing to revisit it.",2,"You report uncertainty alongside willingness to talk."],["They change the subject or offer reassurance without discussing the concern.",1,"You report limited clarity in the conversation."],["They belittle me, threaten me or punish me for raising the subject.",0,"Belittling or threats deserve attention independent of attraction.","safety"],["I have not had this conversation yet, or cannot safely judge their response.",null,"There is insufficient information about their response to this conversation."]]),
q("words-actions","dialogue","When your partner explains how closeness has felt to them, what do you observe afterward?",[
["Their words and actions are generally consistent, even when they want space.",3,"You report consistency without requiring constant affection."],["Their intentions seem clear, but everyday follow-through is uneven.",2,"You report understandable intentions with variable follow-through."],["Their words and behavior often leave me uncertain.",1,"You describe a discrepancy that may need clarification."],["They avoid answering or repeatedly make promises they do not follow through on.",0,"You report an ongoing gap between conversation and behavior."],["We have not discussed this clearly enough for me to answer.",null,"This question needs more direct information."]]),
q("safety","dialogue","If you ask for clarity about attraction or say no to something you do not want, how free do you feel to be honest?",[
["I can speak freely and both of us can say no without punishment.",3,"You report freedom to express needs and limits."],["It is uncomfortable, but I believe we can discuss it respectfully.",2,"You report discomfort without an identified safety issue."],["I hold back because conversations usually end without understanding.",1,"You report difficulty expressing uncertainty."],["I fear threats, unwanted pressure, retaliation or humiliation.",0,"Your freedom and safety matter more than interpreting attraction.","safety"],["I am unsure or prefer not to answer.",null,"No conclusion about safety can be drawn from this answer."]])
];
const profiles={
  "present": {
    "title": "Yes — your partner still shows signs of attraction",
    "sub": "Based on your answers, there are several recognizable signs that your partner continues to feel drawn toward you or enjoys closeness with you. The pattern is more consistent with ongoing interest than with a broad withdrawal of connection.",
    "intro": "You may have taken this quiz because the excitement you remember from earlier in the relationship feels less obvious now. Attraction does not always announce itself through grand gestures or constant sexual initiation. Choosing time together, expressing enjoyment and responding with care can be meaningful, especially when they match the ways your partner has always communicated interest.",
    "meaning": "Your answers point to behaviors that are still present in ordinary life, not simply words offered in response to a request for reassurance. That distinction matters. Even so, affection, care and sexual desire are different experiences. These observations cannot establish exactly what your partner feels internally or whether every kind of attraction is unchanged.",
    "watch": "Notice what already works between you. If one particular form of intimacy is missing, you can raise that specific need without interpreting the rest of the relationship as a failure. You deserve clarity about what you need, not a constant stream of proof that you are desirable.",
    "steps": [
      "Choose one form of closeness you both already enjoy and make time for it without expectations.",
      "Tell your partner one specific way they make you feel wanted, and ask what makes them feel wanted.",
      "If a particular kind of attraction or intimacy worries you, discuss that concern directly rather than looking for new signs every day."
    ],
    "script": "“I love the moments when we naturally connect. I've been wondering how attraction and intimacy feel for you these days. Is there anything you'd like us to have more of, or do differently?”",
    "takeaway": "There are encouraging signs in your answers. Build on the connection you can actually observe, while leaving room for your partner to describe their own feelings."
  },
  "context": {
    "title": "Yes, there are signs of attraction — but closeness may be affected by circumstances",
    "sub": "Your answers suggest that expressions of interest have not disappeared entirely. You notice them returning in some situations, while they are harder to recognize in others. That makes a complete loss of attraction an unsupported conclusion.",
    "intro": "It can feel confusing to see your partner affectionate one day and unavailable the next. If you have been wondering whether something about you has changed, it is worth considering what else has changed around the relationship. Work, caregiving, fatigue, health, privacy and unresolved concerns can all affect how people make room for closeness. The fact that two things change together does not prove that one caused the other.",
    "meaning": "Your pattern suggests that the circumstances in which you connect deserve attention. The important distinction is between the possibility of attraction and the opportunities or willingness to express it. A calmer day can reveal a welcome moment of closeness without proving what your partner feels at every other time. Your needs still matter even if a difficult period has an understandable explanation.",
    "watch": "Look for whether your partner can acknowledge the change and participate in finding a workable way forward. Do not assume that reducing stress will automatically restore desire, or take responsibility for fixing every difficulty yourself. A shared response is different from one person carrying the entire relationship.",
    "steps": [
      "Name a concrete difference between the times you feel close and the times you do not.",
      "Ask whether your partner notices the same pattern and what conditions they think matter.",
      "Agree on one realistic, mutually welcome opportunity for connection; revisit it together rather than treating it as a test."
    ],
    "script": "“I've noticed that we sometimes feel close when things are calmer, but other times we seem far apart. I miss that connection. What has been affecting it for you, and is there something we both want to try?”",
    "takeaway": "Your observations leave room for continuing attraction. Focus on the circumstances and the communication around it, rather than assuming either that everything is fine or that desire is gone."
  },
  "distance": {
    "title": "Your partner may be losing attraction — the changes you report deserve attention",
    "sub": "Your answers describe a sustained reduction in several familiar expressions of interest and closeness, including outside particularly busy or difficult moments. A change in attraction is one possible explanation, but it is not the only one.",
    "intro": "If you have felt that you are the person who always starts the conversation, makes the plans or asks for affection, the uncertainty can become exhausting. A pattern like the one you describe is worth taking seriously. It does not mean you have become less attractive as a person, and it does not mean you should work harder to earn someone's desire.",
    "meaning": "The most useful information here is that the change appears in multiple areas, rather than in a single missed invitation or a temporary difference in sexual frequency. It may involve attraction, emotional distance, health, changing preferences or circumstances neither of you has discussed. The quiz cannot distinguish those explanations reliably. Your partner's own perspective and willingness to address the difference are necessary for greater clarity.",
    "watch": "Pay attention to whether your partner is willing to discuss what has changed and whether both of you can acknowledge each other's needs. Repeatedly promising that things will improve is different from openly discussing what each person actually wants. A respectful refusal or a difference in desire is not mistreatment; coercion or humiliation is a separate concern.",
    "steps": [
      "Write down two specific changes you have observed, without assigning a motive.",
      "Ask directly how your partner experiences attraction and closeness now, if it is safe to do so.",
      "Consider what you need to feel connected and whether you can both agree on a realistic next step. If needs remain incompatible, qualified relationship support may help you clarify your options."
    ],
    "script": "“I've noticed several changes in how we connect, and I've been feeling uncertain about whether you still feel drawn to me. I don't want to pressure you or assume the answer. Can we talk honestly about what has changed for each of us?”",
    "takeaway": "The change you describe is meaningful, but it is not a verdict about your worth or proof that your partner no longer desires you. Seek clarity about the actual pattern instead of blaming yourself."
  },
  "mixed": {
    "title": "Possibly — your partner's signs of attraction are mixed",
    "sub": "Your answers do not point consistently toward either ongoing attraction or a sustained decline. Some forms of connection remain visible, while other observations leave you unsure. It would be premature to conclude either yes or no.",
    "intro": "Mixed signals can be difficult because a reassuring moment may be followed by another moment of distance. You may feel tempted to decide which one represents the real relationship. In practice, someone can enjoy shared time while expressing less romantic interest, or communicate affection while wanting less physical contact. Different dimensions of closeness do not always move together.",
    "meaning": "The pattern in your answers deserves to be separated into specific questions. Is your concern mostly about initiative, expressions of desire, responsiveness or the ability to talk? The answer may be different in each area. A partner's words and behavior may also need clarification, especially if you are interpreting them through different expectations about affection.",
    "watch": "Resist the urge to run experiments on your partner, withdraw affection to see whether they chase you, or monitor their devices. Those actions cannot reliably establish attraction. Identify the difference that affects you most, and see whether an honest conversation can make it clearer.",
    "steps": [
      "Identify one reassuring behavior and one behavior that leaves you uncertain.",
      "Discuss the difference using specific examples instead of a general accusation.",
      "Ask what forms of affection and intimacy each of you wants, and decide whether a mutually acceptable change is possible."
    ],
    "script": "“There are moments when I feel very close to you and other moments when I'm unsure where we stand. I'd like to understand the difference rather than keep guessing. How do you experience our connection lately?”",
    "takeaway": "There are meaningful observations on both sides. Your next useful answer comes from clarifying the specific mismatch, not from forcing a yes-or-no conclusion from incomplete evidence."
  },
  "unclear": {
    "title": "Uncertain — there is not enough evidence to tell if your partner is still attracted to you",
    "sub": "Your answers contain too many unknowns, or too little information across key areas, to support a reliable interpretation. This does not mean attraction is absent. It means the available observations cannot distinguish continuing interest from a change.",
    "intro": "You may be unsure because your relationship is new, you spend limited time together, your partner expresses interest in unfamiliar ways, or you have not discussed this concern directly. Some situations may simply not apply to your relationship. Whatever the reason, choosing an uncertain answer is more informative than guessing.",
    "meaning": "The quiz deliberately excludes unknown answers instead of treating them as negative signs. Otherwise, a person who has not had a particular conversation or does not recognize a particular expression of affection might receive an unfairly alarming result. A lack of information is not the same as a lack of desire.",
    "watch": "You do not need to collect evidence by checking messages, watching your partner's movements or repeatedly testing their reactions. If you feel safe and have an established connection, a direct discussion about how you each experience closeness may provide better information than another quiz. If the relationship is new, allow yourself time without assuming a future outcome.",
    "steps": [
      "Identify which areas were difficult to answer and whether the situations actually apply to you.",
      "If appropriate and safe, ask your partner which kinds of closeness they enjoy and how they usually express interest.",
      "Give yourself permission to remain uncertain until you have enough direct information. You do not need an immediate verdict."
    ],
    "script": "“I'd like to understand you better. What makes you feel close to someone, and how do you usually express attraction or affection?”",
    "takeaway": "The result is inconclusive, not negative. Your answers protect you from drawing a strong conclusion from situations you cannot yet interpret."
  },
  "safety": {
    "title": "Attraction is not the most important question right now — your safety comes first",
    "sub": "At least one answer describes pressure, fear, retaliation or humiliation. That concern takes priority over deciding whether your partner is attracted to you. Attraction cannot make coercion acceptable.",
    "intro": "When closeness feels tied to consequences for saying no or expressing a concern, it may be difficult to separate wanting affection from wanting to avoid a negative reaction. You do not have to demonstrate desire, accept unwanted contact or provide reassurance to deserve respectful treatment.",
    "meaning": "Your reported experience is important independently of any other answer. Even if your partner often expresses interest, those behaviors cannot cancel out threats, coercion or humiliation. This quiz does not diagnose your relationship or tell you what decision to make; it identifies a reported concern that deserves attention on its own.",
    "watch": "Do not use the result to confront someone if doing so could put you at risk. Consider speaking privately with a trusted person or a specialist who can help you explore your options safely. If you believe your device is monitored, use a safer device or setting where possible.",
    "steps": [
      "Prioritize your immediate safety and your freedom to decline contact.",
      "Seek trusted, independent support in a setting that feels safe.",
      "If you are in immediate danger, contact local emergency services when it is safe to do so."
    ],
    "script": "You are not required to discuss this result with your partner. If a conversation might lead to retaliation, consider speaking privately with someone you trust instead.",
    "takeaway": "Your safety and autonomy are more important than getting reassurance about attraction. You deserve relationships in which your choices and boundaries are respected."
  }
};
function valid(a){return Array.isArray(a)&&a.length===questions.length&&a.every((n,i)=>Number.isInteger(n)&&n>=0&&n<questions[i].options.length);}
function calculate(a){
if(!valid(a))throw Error("Complete all 15 questions.");
const evidence=questions.map((q,i)=>({index:i,question:q,choice:q.options[a[i]],dimension:q.dimension}));
const dims=dimensions.map(d=>{const items=evidence.filter(x=>x.dimension===d.id&&x.choice.value!==null);const mean=items.length>=2?items.reduce((s,x)=>s+x.choice.value,0)/items.length:null;const level=mean===null?"Insufficient information":mean>=2.5?"Often reported":mean>=1.5?"Mixed / variable":mean>=.5?"Less often reported":"Rarely reported";return {...d,mean,level,known:items.length,items};});
const safety=evidence.filter(x=>x.choice.flag==="safety"),context=evidence.filter(x=>x.choice.flag==="context"),known=evidence.filter(x=>x.choice.value!==null).length;
const core=dims.filter(d=>["initiative","expression","response"].includes(d.id)),lowCore=core.filter(d=>d.mean!==null&&d.mean<1.5).length,highCore=core.filter(d=>d.mean!==null&&d.mean>=2.5).length;
const pattern=dims.find(d=>d.id==="pattern"),dialogue=dims.find(d=>d.id==="dialogue");
let key="mixed";
if(safety.length)key="safety";
else if(known<10||core.filter(d=>d.mean!==null).length<3)key="unclear";
else if(context.length>=2&&lowCore<2)key="context";
else if(lowCore>=2&&pattern.mean!==null&&pattern.mean<1.5)key="distance";
else if(highCore>=2&&lowCore===0&&pattern.mean!==null&&pattern.mean>=2&&dialogue.mean!==null&&dialogue.mean>=1.5)key="present";
const attention=dims.slice().sort((a,b)=>(a.mean??-1)-(b.mean??-1));const priority=key==="safety"?[]:attention.slice(0,3);
const examples=key==="safety"?safety:evidence.filter(x=>x.choice.value!==null).sort((a,b)=>a.choice.value-b.choice.value||a.index-b.index).slice(0,3);
const supportive=evidence.filter(x=>x.choice.value===3&&["initiative","expression","response"].includes(x.dimension));
const concerns=evidence.filter(x=>x.choice.value!==null&&x.choice.value<=1&&!x.choice.flag);
const uncertain=evidence.filter(x=>x.choice.value===null);
const detail=(d)=>{if(d.mean===null)return "You supplied fewer than two observations in this area, so it remains unresolved.";if(d.mean>=2.5)return "Your answers describe relatively consistent behaviors in this area.";if(d.mean>=1.5)return "Your answers describe variable behaviors in this area; some situations are clearer than others.";return "You report relatively few of the behaviors described in this area. This is worth clarifying, but it does not establish a motive.";};
const distinct=(items,n)=>{const seen=new Set(),out=[];for(const x of items){if(seen.has(x.dimension))continue;seen.add(x.dimension);out.push(x);if(out.length===n)break;}return out;};
return{key,profile:profiles[key],dims:dims.map(d=>({...d,interpretation:detail(d)})),known,safety,context,examples,priority,supportive:distinct(supportive,3),concerns:distinct(concerns,3),uncertain:distinct(uncertain,3)};
}
return{dimensions,questions,profiles,valid,calculate};
});
