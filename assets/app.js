(function(){
  const $ = (s, r=document) => r.querySelector(s);
  const safeGet = (obj, path, fallback=null) => {
    try{
      return path.split(".").reduce((o,k)=> (o && (k in o)) ? o[k] : undefined, obj) ?? fallback;
    }catch(e){ return fallback; }
  };

  function getTestBySlug(slug){
    if (window.TEST && window.TEST.slug === slug) return window.TEST;
    return (window.TESTS||[]).find(t => t.slug === slug) || null;
  }

  function setInlineMessage(root, msg){
    root.innerHTML = `<div class="card"><h2>Oops</h2><p class="muted">${msg}</p></div>`;
  }

  function encodeProfile(p){
    // Small, URL-safe payload (base64url).
    const json = JSON.stringify(p);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return b64;
  }
  function decodeProfile(code){
    try{
      const b64 = code.replace(/-/g,"+").replace(/_/g,"/");
      const pad = b64 + "===".slice((b64.length+3)%4);
      const json = decodeURIComponent(escape(atob(pad)));
      return JSON.parse(json);
    }catch(e){ return null; }
  }

  function sumScores(test, answers){
    const totals = {};
    const tags = {};
    for (let qi=0; qi<test.questions.length; qi++){
      const q = test.questions[qi];
      const idx = answers[qi];
      const opt = safeGet(q, `options.${idx}`, null);
      if (!opt) continue;
      const score = opt.score || {};
      for (const [k,v] of Object.entries(score)){
        const add = Number(v);
        if (!Number.isFinite(add)) continue;
        totals[k] = (totals[k]||0) + add;
      }
      (opt.tags || []).forEach(t => tags[t] = (tags[t]||0) + 1);
    }

    // Optional consistency checks (adds totals.inconsistency).
    // A rule is triggered if both tags appear in the same run.
    if (Array.isArray(test.inconsistency_rules)){
      for (const r of test.inconsistency_rules){
        const a = r?.a, b = r?.b;
        if (!a || !b) continue;
        if ((tags[a]||0) > 0 && (tags[b]||0) > 0){
          totals.inconsistency = (totals.inconsistency||0) + 1;
        }
      }
    }
    return {totals, tags};
  }

  function pickTopKeys(obj, n=2){
    const arr = Object.entries(obj).map(([k,v])=>[k, Number(v)||0]);
    arr.sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]));
    return arr.slice(0,n).map(x=>x[0]);
  }

  function attachmentCore(anxiety, avoidance){
    // thresholds relative to max 36 (18*2)
    const high = 18;
    const low = 10;
    const anxHigh = anxiety >= high;
    const avoHigh = avoidance >= high;
    const anxLow  = anxiety <= low;
    const avoLow  = avoidance <= low;

    if (anxLow && avoLow) return "secure";
    if (anxHigh && !avoHigh) return "anxious";
    if (avoHigh && !anxHigh) return "avoidant";
    if (anxHigh && avoHigh) return "fearful";

    // In-between: decide by dominance, else mixed leaning secure.
    if (anxiety > avoidance + 2) return "anxious";
    if (avoidance > anxiety + 2) return "avoidant";
    if (anxiety + avoidance >= 26) return "fearful";
    return "secure";
  }

  function loveCore(totals){
    const recv = {
      words: totals.recv_words||0,
      time: totals.recv_time||0,
      service: totals.recv_service||0,
      touch: totals.recv_touch||0,
      gifts: totals.recv_gifts||0
    };
    const top2 = pickTopKeys(recv, 2);
    if (recv[top2[0]] === recv[top2[1]]) return {core:"mixed", top2};
    return {core: top2[0], top2};
  }

  function conflictCore(totals){
    const styles = {
      collaborate: totals.collaborate||0,
      compromise: totals.compromise||0,
      accommodate: totals.accommodate||0,
      avoid: totals.avoid||0,
      compete: totals.compete||0
    };
    const top2 = pickTopKeys(styles, 2);
    if (styles[top2[0]] === styles[top2[1]]) return {core:"mixed", top2};
    return {core: top2[0], top2};
  }

  function calcModifiers(test, totals, tags){
    const out = [];
    const mods = Array.isArray(test.modifiers) ? test.modifiers : [];
    for (const m of mods){
      const w = m.when || {};
      let ok = false;
      if (w.tag){
        ok = (tags[w.tag]||0) >= (w.min||1);
      }else if (w.calc === "giving_gap"){
        // Love: compare top giving vs receiving
        const recv = {
          words: totals.recv_words||0, time: totals.recv_time||0, service: totals.recv_service||0,
          touch: totals.recv_touch||0, gifts: totals.recv_gifts||0
        };
        const give = {
          words: totals.give_words||0, time: totals.give_time||0, service: totals.give_service||0,
          touch: totals.give_touch||0, gifts: totals.give_gifts||0
        };
        const rTop = pickTopKeys(recv,1)[0];
        const gTop = pickTopKeys(give,1)[0];
        ok = rTop && gTop && rTop !== gTop;
      }else if (w.calc === "stress_spike"){
        const stress = {
          words: totals.stress_words||0, time: totals.stress_time||0, service: totals.stress_service||0,
          touch: totals.stress_touch||0, gifts: totals.stress_gifts||0
        };
        const top = pickTopKeys(stress,1)[0];
        ok = (stress[top]||0) >= (w.min||3);
      }
      if (ok) out.push({id:m.id, title:m.title, copy:m.copy});
    }
    return out.slice(0,4);
  }

  function confidenceFromTotals(test, totals){
    if (test.id === "relationship_anxiety" && test.scoringVersion === 2) return {label:"Self-report",note:"Educational reflection points, not clinical confidence or a diagnosis."};
    // Light-weight consistency signal.
    // Some questions add `inconsistency` points when answers conflict.
    // We use it only to downgrade confidence.
    const incons = totals.inconsistency || 0;
    // simple: gap between top1 and top2 in core space
    let a = 0, b = 0;
    if (test.id === "attachment"){
      a = totals.anxiety||0; b = totals.avoidance||0;
      const spread = Math.abs(a-b);
      const intensity = a+b;
      let out = null;
      if (intensity >= 30 || spread >= 10) out = {label:"High", note:"Clear pattern + strong intensity."};
      else if (intensity >= 22 || spread >= 6) out = {label:"Medium", note:"Pattern is present, with some overlap."};
      else out = {label:"Low", note:"You’re balanced across patterns—context matters."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "conflict"){
      const styles = [totals.collaborate||0, totals.compromise||0, totals.accommodate||0, totals.avoid||0, totals.compete||0].sort((x,y)=>y-x);
      const gap = (styles[0]||0) - (styles[1]||0);
      let out = null;
      if (gap >= 6) out = {label:"High", note:"One style clearly leads."};
      else if (gap >= 3) out = {label:"Medium", note:"Two styles are close."};
      else out = {label:"Low", note:"You shift styles—stress and context drive you."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "love_language"){
      const recv = [totals.recv_words||0, totals.recv_time||0, totals.recv_service||0, totals.recv_touch||0, totals.recv_gifts||0].sort((x,y)=>y-x);
      const gap = (recv[0]||0) - (recv[1]||0);
      let out = null;
      if (gap >= 4) out = {label:"High", note:"Your top love language stands out."};
      else if (gap >= 2) out = {label:"Medium", note:"Your top two are close."};
      else out = {label:"Low", note:"You’re flexible—stress may decide what you need most."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "fear_intimacy"){
      const fear = totals.fear || 0;
      const dims = [totals.disclosure||0, totals.dependence||0, totals.distance||0, totals.autonomy||0, totals.physical||0].sort((a,b)=>b-a);
      const gap = (dims[0]||0) - (dims[1]||0);
      let out = null;
      if (fear <= 8 || fear >= 46 || gap >= 5) out = {label:"High", note:"Your answers form a relatively clear pattern."};
      else if (fear <= 18 || fear >= 35 || gap >= 3) out = {label:"Medium", note:"A pattern is visible, with some context-dependent variation."};
      else out = {label:"Low", note:"Your answers are mixed across situations, so context matters more than one label."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "does_he_like_me"){
      const signal = totals.interest_signal || 0;
      const dims = [totals.initiation||0, totals.attention_responsiveness||0, totals.consistency_followthrough||0, totals.investment_progression||0, totals.clarity_differentiation||0].sort((a,b)=>b-a);
      const gap = (dims[0]||0) - (dims[1]||0);
      let out = null;
      if (signal <= 22 || signal >= 84 || gap >= 9) out = {label:"High", note:"Your answers form a relatively clear behavioral pattern."};
      else if (signal <= 42 || signal >= 66 || gap >= 5) out = {label:"Medium", note:"A pattern is visible, with some mixed evidence."};
      else out = {label:"Low", note:"The evidence is mixed enough that one label should be held lightly."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "relationship_trauma"){
      const impact = totals.impact || 0;
      const dims = [totals.hypervigilance||0, totals.self_trust||0, totals.conflict_boundary||0, totals.intimacy||0, totals.carryover||0].sort((a,b)=>b-a);
      const gap = (dims[0]||0) - (dims[1]||0);
      let out = null;
      if (impact <= 8 || impact >= 34 || gap >= 4) out = {label:"High", note:"Your answers form a relatively clear pattern."};
      else if (impact <= 17 || impact >= 25 || gap >= 2) out = {label:"Medium", note:"A pattern is visible, with some context-dependent variation."};
      else out = {label:"Low", note:"Your answers are mixed across situations, so context matters more than one label."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "emotional_detachment"){
      const d = totals.detachment || 0;
      const g = totals.global || 0;
      const reach = totals.reach || 0;
      let out = null;
      if (g >= 7 || d <= 8 || d >= 40 || reach >= 26) out = {label:"High", note:"Your answers form a relatively consistent pattern."};
      else if (g >= 5 || d <= 18 || d >= 30) out = {label:"Medium", note:"A pattern is visible, with some context-dependent variation."};
      else out = {label:"Low", note:"Your answers are mixed, so stress and context may be especially important."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "breakup_clarity"){
      const vals = [
        totals.respect_safety||0,
        totals.repair_trust||0,
        totals.reciprocity||0,
        totals.emotional_cost||0,
        totals.future_fit||0
      ].sort((a,b)=>b-a);
      const spread = (vals[0]||0) - (vals[4]||0);
      const total = vals.reduce((s,v)=>s+v,0);
      let out = null;
      if (total <= 14 || total >= 58 || spread >= 9) out = {label:"High", note:"Your answers form a relatively distinct relationship pattern."};
      else if (total <= 25 || total >= 44 || spread >= 5) out = {label:"Medium", note:"A meaningful pattern is visible, with some mixed areas."};
      else out = {label:"Medium", note:"Your answers are mixed across dimensions, so the strongest two areas matter more than one overall label."};
      return downgradeConfidence(out, incons);
    }
    if (test.id === "codependency_reflection"){
      const vals = [
        totals.self_neglect||0,
        totals.external_focus||0,
        totals.approval_selfworth||0,
        totals.rescuing_control||0,
        totals.voice_identity||0
      ].sort((a,b)=>b-a);
      const total = vals.reduce((s,v)=>s+v,0);
      const spread = (vals[0]||0) - (vals[4]||0);
      let out = null;
      if (total <= 13 || total >= 59 || spread >= 9) out = {label:"High", note:"Your answers form a relatively distinct pattern."};
      else if (total <= 25 || total >= 43 || spread >= 5) out = {label:"Medium", note:"A meaningful pattern is visible, with some mixed areas."};
      else out = {label:"Medium", note:"Your answers are mixed across dimensions, so the strongest two areas matter more than one label."};
      return downgradeConfidence(out, incons);
    }
    return downgradeConfidence({label:"Medium", note:""}, incons);
  }

  function downgradeConfidence(conf, incons){
    if (!incons || incons <= 0) return conf;
    const steps = incons >= 2 ? 2 : 1;
    const order = ["Low","Medium","High"];
    let idx = order.indexOf(conf.label);
    if (idx === -1) idx = 1;
    idx = Math.max(0, idx - steps);
    const label = order[idx];
    const note = conf.note ? (conf.note + " Consistency was mixed.") : "Consistency was mixed.";
    return {label, note};
  }

  function buildProfile(test, answers){
    const {totals, tags} = sumScores(test, answers);

    let core = null, top2 = [];
    let extras = {};
    if (test.id === "attachment"){
      const anxiety = totals.anxiety||0;
      const avoidance = totals.avoidance||0;
      core = attachmentCore(anxiety, avoidance);
      top2 = (anxiety > avoidance) ? ["anxious","avoidant"] : ["avoidant","anxious"];
      extras = {anxiety, avoidance};
    }else if (test.id === "love_language"){
      const x = loveCore(totals); core = x.core; top2 = x.top2;
      const give = {
        words: totals.give_words||0, time: totals.give_time||0, service: totals.give_service||0,
        touch: totals.give_touch||0, gifts: totals.give_gifts||0
      };
      const recv = {
        words: totals.recv_words||0, time: totals.recv_time||0, service: totals.recv_service||0,
        touch: totals.recv_touch||0, gifts: totals.recv_gifts||0
      };
      const stress = {
        words: totals.stress_words||0, time: totals.stress_time||0, service: totals.stress_service||0,
        touch: totals.stress_touch||0, gifts: totals.stress_gifts||0
      };
      extras = {
        receivingTop2: pickTopKeys(recv,2),
        givingTop2: pickTopKeys(give,2),
        stressTop: pickTopKeys(stress,1)[0]
      };
    }else if (test.id === "conflict"){
      const x = conflictCore(totals); core = x.core; top2 = x.top2;
      extras = {top2};
    }else if (test.id === "relationship_anxiety" && test.scoringVersion === 2){
      const dimensions = Object.fromEntries(["abandonment","reassurance","worry","impact"].map(k=>[k,Math.max(0,Math.min(9,totals[k]||0))]));
      const score = Object.values(dimensions).reduce((a,b)=>a+b,0);
      core = score <= 8 ? "low_worry" : score <= 17 ? "situational_worry" : score <= 26 ? "recurring_anxiety" : "high_anxiety_impact";
      const max = Math.max(...Object.values(dimensions));
      top2 = max === 0 ? [] : Object.keys(dimensions).filter(k=>dimensions[k]===max);
      extras = {version:2, anxietyScore:score, maxScore:36, dimensions, leadingDimensions:top2};
    }else if (test.id === "fear_intimacy"){
      const fear = totals.fear || 0;
      if (fear <= 10) core = "open_to_closeness";
      else if (fear <= 21) core = "guarded_but_connected";
      else if (fear <= 32) core = "closeness_distance_conflict";
      else if (fear <= 43) core = "protective_distance";
      else core = "strong_intimacy_fear";

      const dims = {
        disclosure: totals.disclosure || 0,
        dependence: totals.dependence || 0,
        distance: totals.distance || 0,
        autonomy: totals.autonomy || 0,
        physical: totals.physical || 0
      };
      const rankedDims = Object.entries(dims)
        .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
        .map(([k])=>k);
      top2 = rankedDims.slice(0,2);
      extras = {
        fearScore: fear,
        maxFear: 54,
        fearPercent: Math.round((fear / 54) * 100),
        dominantDimensions: top2,
        dimensions: dims
      };
    }else if (test.id === "does_he_like_me"){
      const signal = Math.round(totals.interest_signal || 0);
      if (signal <= 24) core = "low_observable_investment";
      else if (signal <= 44) core = "friendly_or_passive";
      else if (signal <= 64) core = "mixed_signals";
      else if (signal <= 82) core = "consistent_interest_cautious";
      else core = "strong_observable_interest";

      const dims = {
        initiation: totals.initiation || 0,
        attention_responsiveness: totals.attention_responsiveness || 0,
        consistency_followthrough: totals.consistency_followthrough || 0,
        investment_progression: totals.investment_progression || 0,
        clarity_differentiation: totals.clarity_differentiation || 0
      };
      const maxDims = {
        initiation: 20,
        attention_responsiveness: 16,
        consistency_followthrough: 24,
        investment_progression: 25,
        clarity_differentiation: 15
      };
      const normalizedDims = Object.fromEntries(
        Object.entries(dims).map(([k,v])=>[k, Math.round((v / maxDims[k]) * 100)])
      );
      const rankedDims = Object.entries(normalizedDims)
        .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
        .map(([k])=>k);
      top2 = rankedDims.slice(0,2);
      extras = {
        interestScore: signal,
        maxInterest: 100,
        dominantDimensions: top2,
        dimensions: dims,
        normalizedDimensions: normalizedDims
      };
    }else if (test.id === "relationship_trauma"){
      const impact = totals.impact || 0;
      if (impact <= 7) core = "steady_recovery";
      else if (impact <= 15) core = "lingering_triggers";
      else if (impact <= 24) core = "protective_patterns_active";
      else if (impact <= 33) core = "past_shaping_present";
      else core = "high_trauma_related_impact";

      const dims = {
        hypervigilance: totals.hypervigilance || 0,
        self_trust: totals.self_trust || 0,
        conflict_boundary: totals.conflict_boundary || 0,
        intimacy: totals.intimacy || 0,
        carryover: totals.carryover || 0
      };
      const rankedDims = Object.entries(dims)
        .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
        .map(([k])=>k);
      top2 = rankedDims.slice(0,2);
      extras = {
        impactScore: impact,
        maxImpact: 45,
        impactPercent: Math.round((impact / 45) * 100),
        dominantDimensions: top2,
        dimensions: dims
      };
    }else if (test.id === "emotional_detachment"){
      const detachment = totals.detachment || 0;
      const global = totals.global || 0;
      const reach = totals.reach || 0;
      const relationshipSpecific = totals.relationship_specific || 0;

      if (global >= 7 && detachment >= 10){
        core = "broader_emotional_numbness_signal";
      }else if (detachment <= 10 && reach >= 22){
        core = "still_emotionally_engaged";
      }else if (detachment <= 22 && reach >= 14){
        core = "strained_but_reachable";
      }else if (detachment <= 34 && reach >= 6){
        core = "protective_withdrawal";
      }else{
        core = "relationship_specific_detachment";
      }

      const dims = {
        presence: totals.presence || 0,
        disclosure: totals.disclosure || 0,
        withdrawal: totals.withdrawal || 0,
        curiosity: totals.curiosity || 0,
        relief: totals.relief || 0,
        global_numbness: totals.global_numbness || 0
      };
      const rankedDims = Object.entries(dims)
        .filter(([k])=>k !== "global_numbness")
        .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
        .map(([k])=>k);
      top2 = rankedDims.slice(0,2);
      extras = {
        detachmentScore: detachment,
        maxDetachment: 47,
        detachmentPercent: Math.round((detachment / 47) * 100),
        globalNumbnessScore: global,
        maxGlobalNumbness: 9,
        reachScore: reach,
        relationshipSpecific,
        dominantDimensions: top2,
        dimensions: dims
      };
    }else if (test.id === "breakup_clarity"){
      const raw = {
        respect_safety: totals.respect_safety || 0,
        repair_trust: totals.repair_trust || 0,
        reciprocity: totals.reciprocity || 0,
        emotional_cost: totals.emotional_cost || 0,
        future_fit: totals.future_fit || 0
      };
      const max = 16;
      const normalized = Object.fromEntries(
        Object.entries(raw).map(([k,v]) => [k, Math.round((v / max) * 100)])
      );
      // Safety and repair are weighted slightly more heavily because repeated disrespect,
      // failed repair, and coercive dynamics should not be diluted by strengths elsewhere.
      const weights = {
        respect_safety: 0.25,
        repair_trust: 0.22,
        reciprocity: 0.20,
        emotional_cost: 0.18,
        future_fit: 0.15
      };
      const strainScore = Math.round(
        Object.entries(normalized).reduce((sum,[k,v]) => sum + v * weights[k], 0)
      );

      if (strainScore <= 20) core = "stable-but-strained";
      else if (strainScore <= 40) core = "repair-needs-proof";
      else if (strainScore <= 60) core = "ambivalent-and-depleted";
      else if (strainScore <= 78) core = "persistent-mismatch";
      else core = "high-relationship-strain";

      const rankedDims = Object.entries(normalized)
        .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
        .map(([k])=>k);
      top2 = rankedDims.slice(0,2);

      const safetySignalCount = (tags.safety_signal||0) + (tags.safety_high||0) + (tags.immediate_safety||0);
      const safetyLevel = (tags.immediate_safety||0) > 0 ? "urgent"
        : (tags.safety_high||0) > 0 ? "high"
        : (tags.safety_signal||0) > 0 ? "elevated"
        : "none";

      extras = {
        strainScore,
        maxScore: 100,
        dominantDimensions: top2,
        dimensions: raw,
        normalizedDimensions: normalized,
        weights,
        safetyLevel,
        safetySignalCount
      };
    }else if (test.id === "codependency_reflection"){
      const raw = {
        self_neglect: totals.self_neglect || 0,
        external_focus: totals.external_focus || 0,
        approval_selfworth: totals.approval_selfworth || 0,
        rescuing_control: totals.rescuing_control || 0,
        voice_identity: totals.voice_identity || 0
      };
      const max = 16;
      const normalized = Object.fromEntries(
        Object.entries(raw).map(([k,v]) => [k, Math.round((v / max) * 100)])
      );
      const weights = {
        self_neglect: 0.22,
        external_focus: 0.20,
        approval_selfworth: 0.19,
        rescuing_control: 0.21,
        voice_identity: 0.18
      };
      const patternScore = Math.round(
        Object.entries(normalized).reduce((sum,[k,v]) => sum + v * weights[k], 0)
      );

      const rankedDims = Object.entries(normalized)
        .sort((a,b)=> b[1]-a[1] || a[0].localeCompare(b[0]))
        .map(([k])=>k);
      top2 = rankedDims.slice(0,2);
      const dominant = rankedDims[0] || null;

      if (patternScore <= 20) core = "balanced-care-and-boundaries";
      else if (patternScore >= 78) core = "high-codependency-like-pattern";
      else if (dominant === "rescuing_control" && normalized.rescuing_control >= 63) core = "rescuer-overfunctioning-pattern";
      else if (dominant === "approval_selfworth" && normalized.approval_selfworth >= 63) core = "approval-linked-caretaking";
      else if (patternScore <= 40) core = "overgiving-under-stress";
      else if (patternScore >= 59) core = "rescuer-overfunctioning-pattern";
      else core = "approval-linked-caretaking";

      extras = {
        patternScore,
        maxScore: 100,
        dominantDimensions: top2,
        dimensions: raw,
        normalizedDimensions: normalized,
        weights
      };
    }else{
      // fallback to old behavior
      const entries = Object.entries(totals);
      entries.sort((a,b)=> (b[1]-a[1]) || a[0].localeCompare(b[0]));
      core = entries[0]?.[0] || Object.keys(test.results||{})[0] || null;
      top2 = entries.slice(0,2).map(x=>x[0]);
    }

    const mods = calcModifiers(test, totals, tags);
    const conf = confidenceFromTotals(test, totals);

    return {core, top2, totals, tags, mods, conf, extras};
  }

  function shareUrlFor(test, profile){
    // Prefer dedicated static result pages for better social previews.
    const coreKey = (profile.core || "").toString().toLowerCase();
    const resultPath = "/tests/" + test.slug + "/results/" + encodeURIComponent(coreKey) + "/";
    const url = new URL(window.location.origin + resultPath);
    url.searchParams.set("p", encodeProfile({
      t: test.slug,
      c: profile.core,
      x: profile.extras,
      m: profile.mods.map(mm=>mm.id),
      s: profile.totals
    }));
    url.searchParams.delete("result");
    return url.toString();
  }

  function renderShareCard(test, key, r){
    const btn = $("#shareCardBtn");
    if (!btn) return;

    btn.onclick = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 630;
      const ctx = canvas.getContext("2d");
      // background
      ctx.fillStyle = "#0b0f16";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      // title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 54px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      wrapText(ctx, "relationship.sbs", 70, 90, 1060, 60);
      ctx.font = "bold 64px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      wrapText(ctx, r.title, 70, 170, 1060, 72);

      ctx.font = "28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      let y = 300;
      (r.bullets || []).slice(0,3).forEach(b=>{
        wrapText(ctx, "• " + b, 90, y, 1020, 38);
        y += 70;
      });

      ctx.font = "24px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillStyle = "#9fb0c8";
      ctx.fillText("Take the test → " + window.location.origin + "/tests/" + test.slug + "/", 70, 585);

      const a = document.createElement("a");
      a.download = `${test.slug}-${key}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight){
    const words = text.split(" ");
    let line = "";
    for (let n=0; n<words.length; n++){
      const testLine = line + words[n] + " ";
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0){
        ctx.fillText(line, x, y);
        line = words[n] + " ";
        y += lineHeight;
      }else{
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
  }

  function renderCompare(test, p1, p2){
    const el = $("#compareBox");
    if (!el) return;
    const r1 = test.results[p1.core] || null;
    const r2 = test.results[p2.core] || null;
    if (!r1 || !r2){
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    const friction = [];

    if (test.id === "attachment"){
      if ((p1.core==="anxious" && p2.core==="avoidant") || (p1.core==="avoidant" && p2.core==="anxious")){
        friction.push("Classic anxious–avoidant loop: one pursues, one withdraws. You need rules for reassurance + space.");
      }
      if (p1.core==="fearful" || p2.core==="fearful"){
        friction.push("Push‑pull risk: intensity spikes, then distance. Slow pace + predictable repair helps.");
      }
    }
    if (test.id === "conflict"){
      if ((p1.core==="avoid" && p2.core==="compete") || (p2.core==="avoid" && p1.core==="compete")){
        friction.push("Pursue–withdraw: one wants it now, one floods and retreats. Use timed time-outs + return time.");
      }
    }
    if (test.id === "emotional_compatibility"){
      const pair = new Set([p1.core, p2.core]);
      if (pair.has("reassurance_space_mismatch")){
        friction.push("Closeness–space timing is likely the biggest friction point. Agree on a return time whenever someone needs space.");
      }
      if (pair.has("emotionally_out_of_sync")){
        friction.push("Care may be present but support is not landing consistently. Use explicit support choices: comfort, advice, action, reassurance, or space.");
      }
      if (pair.has("chronic_emotional_mismatch")){
        friction.push("One profile points to repeated unmet needs. Compare concrete behaviors and whether mutual adaptation is actually happening over time.");
      }
      if (pair.has("different_but_adaptable") && !pair.has("chronic_emotional_mismatch")){
        friction.push("Different emotional defaults can work when both people translate needs and make reciprocal adjustments.");
      }
      if (p1.core === "emotionally_aligned" && p2.core === "emotionally_aligned"){
        friction.push("Both profiles suggest a strong fit. Protect the pattern with clear check-ins, autonomy, and reliable repair.");
      }
    }

    el.innerHTML = `
      <h3 style="margin:0 0 8px;">Compare</h3>
      <div class="grid2">
        <div class="mini">
          <h4 style="margin:0 0 6px;">Person A</h4>
          <div class="muted">${r1.title}</div>
        </div>
        <div class="mini">
          <h4 style="margin:0 0 6px;">Person B</h4>
          <div class="muted">${r2.title}</div>
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="font-weight:800;margin:0 0 6px;">Likely friction</div>
        <ul style="margin:0; padding-left:18px;">
          ${(friction.length?friction:["Different styles can work—if you agree on repair rules and stop mind-reading."]).map(x=>`<li>${x}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function renderResult(test, profile){
    const key = profile.core;
    const r = test.results[key];
    const card = $("#resultCard");
    if (!card || !r) return;

    const url = shareUrlFor(test, profile);

    const modsHtml = (profile.mods||[]).length ? `
      <div style="margin:14px 0 0;">
        <div style="font-weight:900;margin:0 0 8px;">What may be shaping this result</div>
        <div class="grid2">
          ${profile.mods.map(m=>`
            <div class="mini">
              <h4 style="margin:0 0 6px;">${m.title}</h4>
              <p class="muted" style="margin:0;">${m.copy}</p>
            </div>
          `).join("")}
        </div>
      </div>` : "";

    const extraHtml = (() => {
      if (test.id === "relationship_anxiety" && test.scoringVersion === 2){
        const ex = profile.extras || {};
        const labels = {abandonment:"Fear of abandonment",reassurance:"Reassurance seeking",worry:"Relationship worry",impact:"Everyday impact"};
        const valid = ex.version === 2 && Number.isFinite(ex.anxietyScore) && ex.dimensions && Object.keys(labels).every(k=>Number.isFinite(ex.dimensions[k]));
        if (!valid) return '<p class="small muted">This is a general or earlier result preview. Retake the current quiz for the four-dimension reflection.</p>';
        const bounded = (v,m)=>Math.max(0,Math.min(m,Math.round(v)));
        const dims = Object.keys(labels).map(k=>[k,bounded(ex.dimensions[k],9)]);
        const highest = Math.max(...dims.map(x=>x[1]));
        const leads = highest ? dims.filter(x=>x[1]===highest).map(x=>labels[x[0]]).join(" / ") : "No leading concern in these answers";
        return `<section style="margin:14px 0"><h3>Your relationship anxiety reflection</h3><p><strong>${bounded(ex.anxietyScore,36)} / 36 reflection points</strong> — not a clinical score.</p><div class="grid2">${dims.map(([k,v])=>`<div class="mini"><h4 style="margin:0 0 6px">${labels[k]}</h4><progress value="${v}" max="9" aria-label="${labels[k]}" style="width:100%"></progress><p class="small muted">${v} / 9 points</p></div>`).join("")}</div><p><strong>Most endorsed area:</strong> ${leads}</p><p class="small muted">These are original self-reflection points, not percentages of a disorder. A low result cannot establish relationship safety. If anxiety interferes with everyday life, consider qualified support.</p></section>`;
      }
      if (test.id === "love_language"){
        const ex = profile.extras || {};
        const nice = (k)=>({
          words:"Words", time:"Quality Time", service:"Acts of Service", touch:"Touch", gifts:"Gifts"
        }[k]||k);
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your profile</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Receiving (top 2)</h4><p class="muted" style="margin:0;">${(ex.receivingTop2||[]).map(nice).join(" + ")}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Giving (top 2)</h4><p class="muted" style="margin:0;">${(ex.givingTop2||[]).map(nice).join(" + ")}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Under stress you crave</h4><p class="muted" style="margin:0;">${nice(ex.stressTop)}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
            </div>
          </div>`;
      }
      if (test.id === "fear_intimacy"){
        const ex = profile.extras || {};
        const niceDim = (k)=>({
          disclosure:"Emotional disclosure",
          dependence:"Receiving support & dependence",
          distance:"Distance after closeness",
          autonomy:"Autonomy / feeling crowded",
          physical:"Physically affectionate closeness"
        }[k]||k);
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your intimacy pattern</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Overall signal</h4><p class="muted" style="margin:0;">${ex.fearScore ?? 0} / ${ex.maxFear ?? 54} reflection points — not a clinical score.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Strongest trigger</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[0])}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Second trigger</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[1])}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
            </div>
            <p class="small muted" style="margin:10px 0 0;">This scoring system is original to relationship.sbs. It is not the 35-item Fear-of-Intimacy Scale and should not be interpreted as a diagnosis.</p>
          </div>`;
      }
      if (test.id === "does_he_like_me"){
        const ex = profile.extras || {};
        if (ex.interestScore == null){
          return `
            <div style="margin:14px 0 0;">
              <div style="font-weight:900;margin:0 0 8px;">Personalized interest pattern</div>
              <p class="muted" style="margin:0;">Take the full 15-question test to see your weighted interest signal, strongest two dimensions, and pattern clarity.</p>
            </div>`;
        }
        const niceDim = (k)=>({
          initiation:"Initiation",
          attention_responsiveness:"Attention & responsiveness",
          consistency_followthrough:"Consistency & follow-through",
          investment_progression:"Investment & progression",
          clarity_differentiation:"Clarity vs general friendliness"
        }[k]||k);
        const pct = ex.normalizedDimensions || {};
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your observable-interest pattern</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Weighted signal</h4><p class="muted" style="margin:0;"><strong>${ex.interestScore ?? 0} / 100</strong> — a behavior-based reflection score, not mind-reading.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Strongest signal</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[0])} (${pct[(ex.dominantDimensions||[])[0]] ?? 0}%)</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Second signal</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[1])} (${pct[(ex.dominantDimensions||[])[1]] ?? 0}%)</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
            </div>
            <p class="small muted" style="margin:10px 0 0;">The score weights repeated initiative, follow-through, effort, and progression more heavily than low-cost cues such as eye contact, emojis, or one fast reply.</p>
          </div>`;
      }
      if (test.id === "relationship_trauma"){
        const ex = profile.extras || {};
        if (ex.impactScore == null){
          return `
            <div style="margin:14px 0 0;">
              <div style="font-weight:900;margin:0 0 8px;">Personalized impact pattern</div>
              <p class="muted" style="margin:0;">Take the full 15-question test to see your relationship-impact signal, strongest two dimensions, and pattern clarity.</p>
            </div>`;
        }
        const niceDim = (k)=>({
          hypervigilance:"Hypervigilance & threat sensitivity",
          self_trust:"Self-trust & reality confidence",
          conflict_boundary:"Conflict & boundary fear",
          intimacy:"Intimacy & protective distance",
          carryover:"Past-to-present carryover"
        }[k]||k);
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your relationship-trauma pattern</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Overall impact signal</h4><p class="muted" style="margin:0;">${ex.impactScore ?? 0} / ${ex.maxImpact ?? 45} reflection points — not a clinical score.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Strongest dimension</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[0])}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Second dimension</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[1])}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
            </div>
            <p class="small muted" style="margin:10px 0 0;">This scoring system is original to relationship.sbs. It is not the PCL-5, PC-PTSD-5, or another validated PTSD instrument and does not diagnose trauma-related disorders.</p>
          </div>`;
      }
      if (test.id === "emotional_detachment"){
        const ex = profile.extras || {};
        if (ex.detachmentScore == null){
          return `
            <div style="margin:14px 0 0;">
              <div style="font-weight:900;margin:0 0 8px;">Personalized pattern</div>
              <p class="muted" style="margin:0;">Take the full 18-question test to see your relationship-detachment signal, strongest dimension, broader-numbness check, and pattern clarity.</p>
            </div>`;
        }
        const niceDim = (k)=>({
          presence:"Emotional presence",
          disclosure:"Sharing your inner world",
          withdrawal:"Withdrawal / futility",
          curiosity:"Curiosity & emotional interest",
          relief:"Relief through distance"
        }[k]||k);
        const globalLabel = (ex.globalNumbnessScore||0) >= 7 ? "High" : (ex.globalNumbnessScore||0) >= 4 ? "Moderate" : "Low";
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your detachment pattern</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Relationship detachment</h4><p class="muted" style="margin:0;">${ex.detachmentScore ?? 0} / ${ex.maxDetachment ?? 48} reflection points — not a clinical score.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Strongest relationship signal</h4><p class="muted" style="margin:0;">${niceDim((ex.dominantDimensions||[])[0])}</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Broader numbness signal</h4><p class="muted" style="margin:0;">${globalLabel} — based on the final three context questions.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
            </div>
            <p class="small muted" style="margin:10px 0 0;">This scoring system is original to relationship.sbs. It is not a validated clinical instrument and does not diagnose depression, attachment style, or relationship viability.</p>
          </div>`;
      }
      if (test.id === "breakup_clarity"){
        const ex = profile.extras || {};
        if (ex.strainScore == null){
          return `
            <div style="margin:14px 0 0;">
              <div style="font-weight:900;margin:0 0 8px;">Personalized decision pattern</div>
              <p class="muted" style="margin:0;">Take the full 20-question quiz to see your Relationship Strain Score, strongest two dimensions, and any independent safety flag.</p>
            </div>`;
        }
        const niceDim = (k)=>({
          respect_safety:"Respect & safety",
          repair_trust:"Repair & trust",
          reciprocity:"Reciprocity & effort",
          emotional_cost:"Emotional cost",
          future_fit:"Future fit"
        }[k]||k);
        const pct = ex.normalizedDimensions || {};
        const safetyHtml = ex.safetyLevel && ex.safetyLevel !== "none" ? `
          <div class="callout" style="margin:14px 0 0;">
            <strong>Safety signal detected.</strong>
            ${ex.safetyLevel === "urgent"
              ? " One or more answers involved serious fear, force, stalking, sexual coercion, threats, or concern about leaving safely. The overall score does not override that. Prioritize private, real-world safety support rather than a joint confrontation."
              : " One or more answers involved fear, control, intimidation, or boundary pressure. Treat that separately from ordinary compatibility or communication problems."}
          </div>` : "";
        const bars = (ex.dominantDimensions||[]).slice(0,2).map(k=>`
          <div class="mini">
            <h4 style="margin:0 0 6px;">${niceDim(k)}</h4>
            <p class="muted" style="margin:0;"><strong>${pct[k] ?? 0}%</strong> concern signal in this quiz</p>
          </div>`).join("");
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your relationship-decision pattern</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Relationship Strain Score</h4><p class="muted" style="margin:0;"><strong>${ex.strainScore ?? 0} / 100</strong> — a weighted reflection score, not a breakup probability.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
              ${bars}
            </div>
            ${safetyHtml}
            <p class="small muted" style="margin:10px 0 0;">Scoring weights respect/safety and repair slightly more than the other dimensions. This questionnaire is original to relationship.sbs and has not been psychometrically validated as a clinical instrument or outcome predictor.</p>
          </div>`;
      }
      if (test.id === "codependency_reflection"){
        const ex = profile.extras || {};
        if (ex.patternScore == null){
          return `
            <div style="margin:14px 0 0;">
              <div style="font-weight:900;margin:0 0 8px;">Personalized codependency pattern</div>
              <p class="muted" style="margin:0;">Take the full 20-question test to see your Codependency Pattern Score and strongest two dimensions.</p>
            </div>`;
        }
        const niceDim = (k)=>({
          self_neglect:"Self-neglect & needs suppression",
          external_focus:"External focus & emotional reactivity",
          approval_selfworth:"Approval-linked self-worth",
          rescuing_control:"Rescuing & overfunctioning",
          voice_identity:"Voice, boundaries & identity"
        }[k]||k);
        const pct = ex.normalizedDimensions || {};
        const ranked = (ex.dominantDimensions||[]).slice(0,2);
        const topValue = ranked.length ? (pct[ranked[0]] ?? 0) : 0;
        const secondValue = ranked.length > 1 ? (pct[ranked[1]] ?? 0) : 0;
        const bars = topValue === 0 ? `
          <div class="mini">
            <h4 style="margin:0 0 6px;">Strongest dimensions</h4>
            <p class="muted" style="margin:0;">No dimension was elevated in your answers.</p>
          </div>`
          : (topValue === secondValue ? `
          <div class="mini">
            <h4 style="margin:0 0 6px;">Pattern shape</h4>
            <p class="muted" style="margin:0;">Your top dimensions are tied, so no single area dominates the result.</p>
          </div>`
          : ranked.map(k=>`
          <div class="mini">
            <h4 style="margin:0 0 6px;">${niceDim(k)}</h4>
            <p class="muted" style="margin:0;"><strong>${pct[k] ?? 0}%</strong> signal in this quiz</p>
          </div>`).join(""));
        return `
          <div style="margin:14px 0 0;">
            <div style="font-weight:900;margin:0 0 8px;">Your codependency-like pattern</div>
            <div class="grid2">
              <div class="mini"><h4 style="margin:0 0 6px;">Codependency Pattern Score</h4><p class="muted" style="margin:0;"><strong>${ex.patternScore ?? 0} / 100</strong> — a reflection score, not a diagnosis.</p></div>
              <div class="mini"><h4 style="margin:0 0 6px;">Pattern clarity</h4><p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p></div>
              ${bars}
            </div>
            <p class="small muted" style="margin:10px 0 0;">This scoring system is original to relationship.sbs. Codependency is not a formal mental-health diagnosis, and this quiz has not been psychometrically validated as a clinical instrument.</p>
          </div>`;
      }
      return `
        <div style="margin:14px 0 0;">
          <div style="font-weight:900;margin:0 0 8px;">Pattern clarity</div>
          <p class="muted" style="margin:0;">${profile.conf.label} — ${profile.conf.note}</p>
        </div>`;
    })();

    const resultLeadHtml = (test.id === "codependency_reflection") ? `
      ${r.subtitle ? `<p style="font-weight:800;margin:0 0 8px;">${r.subtitle}</p>` : ""}
      ${r.summary ? `<p class="muted" style="margin:0 0 14px;line-height:1.65;">${r.summary}</p>` : ""}
    ` : "";

    card.classList.remove("hidden");
    card.innerHTML = `
      <h2 class="resultTitle">Your result: ${r.title}</h2>
      ${resultLeadHtml}
      <div class="row" style="margin:10px 0 14px; flex-wrap:wrap;">
        <button id="shareCardBtn" class="btn small">Share card</button>
        <a class="btn small secondary" href="${url}">See your detailed result</a>
        <button id="copyLinkBtn" class="btn small secondary">Copy link</button>
      </div>

      <ul style="margin:0 0 12px; padding-left:18px;">
        ${(r.bullets||[]).map(b=>`<li style="margin:0 0 6px;">${b}</li>`).join("")}
      </ul>

      <div class="grid2" style="margin-top:10px;">
        <div class="mini">
          <h3 style="margin:0 0 8px;">What it looks like</h3>
          <ul style="margin:0; padding-left:18px;">
            ${(r.what_it_looks_like||[]).map(x=>`<li>${x}</li>`).join("")}
          </ul>
        </div>
        <div class="mini">
          <h3 style="margin:0 0 8px;">Blind spots</h3>
          <ul style="margin:0; padding-left:18px;">
            ${(r.blindspots||[]).map(x=>`<li>${x}</li>`).join("")}
          </ul>
        </div>
      </div>

      ${modsHtml}

      <div style="margin:14px 0 0;">
        <div style="font-weight:900;margin:0 0 8px;">3 scripts you can use</div>
        <ul style="margin:0; padding-left:18px;">
          ${(r.scripts||[]).map(x=>`<li>${x}</li>`).join("")}
        </ul>
      </div>

      <div style="margin:14px 0 0;">
        <div style="font-weight:900;margin:0 0 8px;">Practical next steps</div>
        <ul style="margin:0; padding-left:18px;">
          ${(r.next_steps||[]).map(x=>`<li>${x}</li>`).join("")}
        </ul>
      </div>

      ${extraHtml}

      <div class="card" style="margin-top:14px;">
        <h3 style="margin:0 0 8px;">Compare mode</h3>
        <p class="muted" style="margin:0 0 10px;">Paste a friend/partner profile code (from their share link) to compare friction + repair.</p>
        <div class="row" style="flex-wrap:wrap;">
          <input id="compareInput" placeholder="Paste profile code…" style="flex:1; min-width:240px;" />
          <button id="compareBtn" class="btn small secondary">Compare</button>
        </div>
        <div id="compareBox" class="hidden" style="margin-top:12px;"></div>
      </div>

      <div class="card" style="margin-top:14px;">
        <h3 style="margin:0 0 8px;">What this result does — and does not — mean</h3>
        <p class="muted" style="margin:0; line-height:1.6;">
          This result summarizes patterns in your answers. It can help you notice themes and choose a next step,
          but it does not diagnose you or another person, prove someone’s motives, or replace professional support.
          If you feel unsafe in a relationship, prioritize real-world support and safety over any quiz result.
        </p>
      </div>
      <div class="row" style="margin-top:14px; flex-wrap:wrap;">
        <a class="btn small secondary" href="/tests/${test.slug}/">Retake test</a>
        <a class="btn small secondary" href="/#tests">Explore other tests</a>
      </div>
    `;

    const copyBtn = $("#copyLinkBtn");
    if (copyBtn){
      copyBtn.onclick = async () => {
        try{
          await navigator.clipboard.writeText(url);
          copyBtn.textContent = "Copied";
          setTimeout(()=> copyBtn.textContent="Copy link", 1200);
        }catch(e){
          copyBtn.textContent = "Copy failed";
          setTimeout(()=> copyBtn.textContent="Copy link", 1200);
        }
      };
    }

    renderShareCard(test, key, r);

    const compareBtn = $("#compareBtn");
    if (compareBtn){
      compareBtn.onclick = () => {
        const inp = $("#compareInput");
        const raw = (inp?.value || "").trim();
        const code = raw.includes("p=") ? (new URL(raw).searchParams.get("p")||"") : raw;
        const other = decodeProfile(code);
        if (!other || other.t !== test.slug){
          $("#compareBox").classList.remove("hidden");
          $("#compareBox").innerHTML = `<div class="muted">That code doesn’t look like a ${test.title} share link.</div>`;
          return;
        }
        renderCompare(test, {core: profile.core}, {core: other.c});
      };
    }
  }

  function renderQuizPage(){
    const root = $("#quizRoot");
    if (!root) return;

    const slug = root.dataset.slug;
    const test = getTestBySlug(slug);

    if (!test){
      setInlineMessage(root, "Test not found. This page may be missing a test configuration.");
      return;
    }

    const url = new URL(window.location.href);
    const pCode = url.searchParams.get("p");

    // Result-only pages (static) for better social previews.
    // These pages set data-core="<resultKey>" on #quizRoot.
    const coreOnly = (root.dataset.core || "").trim();
    if (!pCode && coreOnly && test.results && test.results[coreOnly]){
      renderShell(test);
      const profile = {
        core: coreOnly,
        top2: [coreOnly],
        totals: {},
        tags: {},
        mods: [],
        extras: {},
        conf: {label:"Preview", note:"Preview page for sharing. Take the full test for a personalized profile."}
      };
      renderResult(test, profile);
      const quizCard = $("#quizCard");
      if (quizCard) quizCard.classList.add("hidden");
      const questionCard = $("#questionCard");
      if (questionCard) questionCard.classList.add("hidden");
      return;
    }
    if (pCode){
      const p = decodeProfile(pCode);
      if (p && p.t === test.slug && p.c && test.results[p.c]){
        const profile = {core:p.c, totals:p.s||{}, mods:[], extras:p.x||{}, conf:{label:"Shared", note:"This view is reconstructed from a shared link."}};
        // reconstruct modifiers if we can (ids only)
        const ids = Array.isArray(p.m) ? p.m : [];
        const byId = {};
        (test.modifiers||[]).forEach(mm => byId[mm.id]=mm);
        profile.mods = ids.map(id=>byId[id]).filter(Boolean).map(mm=>({id:mm.id, title:mm.title, copy:mm.copy}));
        renderShell(test);
        renderResult(test, profile);
        const questionCard = $("#questionCard");
        if (questionCard) questionCard.classList.add("hidden");
        const quizCard = $("#quizCard");
        if (quizCard && test.compactShell) quizCard.classList.add("hidden");
        return;
      }
    }

    renderShell(test);

    const state = {i:0, answers: new Array(test.questions.length).fill(null)};
    const qWrap = $("#qWrap");
    const progress = $("#progress");
    const progressBar = $("#quizProgress");
    const qText = $("#qText");
    const opts = $("#opts");
    const back = $("#backBtn");

    function paint(){
      const i = state.i;
      const q = test.questions[i];
      progress.textContent = `${i+1} / ${test.questions.length}`;
      if (progressBar) progressBar.value = i + 1;
      qText.textContent = q.text;
      opts.innerHTML = "";
      q.options.forEach((o, idx) => {
        const b = document.createElement("button");
        b.className = "btn secondary full";
        b.style.textAlign = "left";
        b.textContent = o.label;
        b.onclick = () => {
          state.answers[i] = idx;
          if (i < test.questions.length - 1){
            state.i += 1;
            paint();
          }else{
            const profile = buildProfile(test, state.answers);

            // Always render the personalized result immediately on the quiz page.
            // Dedicated result URLs remain available from the result card for sharing/SEO,
            // but the user's answer should never depend on a redirect succeeding.
            renderResult(test, profile);

            const questionCard = $("#questionCard");
            if (questionCard) questionCard.classList.add("hidden");

            try{
              sessionStorage.setItem("lastQuizProfile:" + test.slug, JSON.stringify({
                core: profile.core,
                extras: profile.extras,
                totals: profile.totals,
                mods: (profile.mods||[]).map(m=>m.id),
                savedAt: Date.now()
              }));
            }catch(e){}

            $("#resultCard")?.scrollIntoView({behavior:"smooth", block:"start"});
          }
        };
        opts.appendChild(b);
      });

      back.disabled = i === 0;
    }

    back.onclick = () => {
      if (state.i > 0){ state.i -= 1; paint(); }
    };

    paint();

    // Small FAQ in sidebar spot (optional)
    const faq = $("#faqList");
    if (faq){
      faq.innerHTML = (test.faq || []).map(item => `
        <div style="margin:0 0 12px;">
          <div style="font-weight:800;margin:0 0 6px;">${item.q}</div>
          <div class="muted" style="line-height:1.55;">${item.a}</div>
        </div>
      `).join("");
    }
  }

  function renderShell(test){
    const root = $("#quizRoot");
    const hasPageH1 = Array.from(document.querySelectorAll("h1")).some(el => !root.contains(el));
    const headingTag = hasPageH1 ? "h2" : "h1";
    const editorialLanding = !root.dataset.core && (test.slug === "emotional-intimacy" || root.dataset.editorialLanding === "true");
    root.innerHTML = `
      ${(test.compactShell || editorialLanding) ? "" : `
      <section class="card" id="quizCard">
        <div class="kicker">
          <div class="crumbs">
            <a href="/">Home</a> / <a href="/#tests">Tests</a> / <span>${test.title}</span>
          </div>
          <div class="row">
            <a class="btn small secondary" href="/#tests">All tests</a>
            <a class="btn small secondary" href="/tools/text-decoder/">Text Decoder</a>
          </div>
        </div>

        <${headingTag} style="margin:0 0 8px;font-size:34px;line-height:1.1;">${test.title}</${headingTag}>
        <p class="muted" style="margin:0 0 8px;">${test.blurb}</p>
        <p class="small" style="margin:0;">
          Tip: finish, then share your result link or share card to compare with a friend/partner.
        </p>
      </section>`}

      <section class="card" id="questionCard">
        <div class="row" style="justify-content:space-between; align-items:center;">
          <div class="muted" id="progress" aria-live="polite">1 / ${test.questions.length}</div>
          <button class="btn small secondary" id="backBtn">Back</button>
        </div>
        <progress id="quizProgress" value="1" max="${test.questions.length}" style="width:100%;height:10px;margin:10px 0 4px;" aria-label="Quiz progress"></progress>
        <h2 id="qText" style="margin:10px 0 12px;"></h2>
        <div id="opts" class="stack"></div>
      </section>

      <section id="resultCard" class="card hidden"></section>

      ${(editorialLanding || test.hideShellFaq) ? "" : `
      <section class="card prose">
        <h2>FAQ</h2>
        <div id="faqList"></div>
      </section>`}
    `;
  }

  function renderHome(){
    const grid = $("#testsGrid");
    if (!grid) return;
    if (grid.dataset.prerendered === "true" && grid.children.length) return;
    grid.innerHTML = "";
    (window.TEST_INDEX || window.TESTS || []).forEach(t => {
      const href = `/tests/${t.slug}/`;
      const div = document.createElement("article");
      div.className = "tile";
      div.innerHTML = `
        <div class="meta">
          <span class="badge">${t.time}</span>
          <span class="badge">Deep profile</span>
        </div>
        <h3>${t.title}</h3>
        <p>${t.blurb}</p>
        <div class="row">
          <a class="btn small" href="${href}">Take test</a>
          <a class="btn small secondary" href="${t.guide || "/blog/"}">Read a related guide</a>
        </div>
      `;
      grid.appendChild(div);
    });
  }

  function initApp(){
    renderHome();
    renderQuizPage();
  }

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", initApp, { once:true });
  }else{
    initApp();
  }
})();
