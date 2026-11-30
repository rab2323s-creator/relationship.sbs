import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require=createRequire(import.meta.url);
const root=path.resolve(import.meta.dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const json=p=>JSON.parse(read(p));
const core=require(path.join(root,"assets/baby-name-core.js"));
const manifest=json("assets/data/baby-names-20k-manifest.json");
const parts=core.validateManifest(manifest);
const shards=parts.map(p=>json(p.path.slice(1)));
const names=core.assembleCatalog(manifest,shards);
const legacy=json("assets/data/baby-names.json");
const regionsData=json("assets/data/baby-name-regions.json");
const regions=core.validateRegionData(regionsData);
const nameMap=new Map(names.map(n=>[core.keyOf(n.n),n]));
const html=read("tools/baby-name-finder/index.html");
const app=read("assets/baby-name-finder.js");
const css=read("assets/baby-name-finder.css");

test("manifest specifies exactly 20,000 names split into five stable 4k shards",()=>{
 assert.equal(manifest.version,2);
 assert.equal(manifest.total,20000);
 assert.equal(parts.length,5);
 assert.deepEqual(parts.map(p=>p.count),[4000,4000,4000,4000,4000]);
 assert.deepEqual(shards.map(p=>p.names.length),[4000,4000,4000,4000,4000]);
 assert.equal(names.length,20000);
});

test("names are unique, valid real recorded spellings without numeric or HTML injection",()=>{
 assert.equal(nameMap.size,20000);
 assert(names.every(n=>/^[A-Za-z]+$/.test(n.n)));
 assert(names.every(n=>["boy","girl","unisex"].includes(n.g)));
 assert(names.every(n=>Number.isInteger(n.c)&&n.c>=5&&Number.isInteger(n.r)&&n.r>0));
 assert(names.some(n=>n.g==="girl")&&names.some(n=>n.g==="boy")&&names.some(n=>n.g==="unisex"));
});

test("all original 1,000 names preserved with their original etymologies",()=>{
 assert.equal(legacy.names.length,1000);
 for(const old of legacy.names){
  const n=nameMap.get(core.keyOf(old.n));
  assert(n,"Lost original name: "+old.n);
  assert.equal(n.m,old.m,"Changed legacy etymology "+old.n);
  assert.equal(n.o,old.o,"Changed legacy origin "+old.n);
  assert.deepEqual(n.t,old.t,"Changed legacy categories "+old.n);
 }
});

test("source-derived meanings never invented; unknown etymology stays null",()=>{
 const documented=names.filter(n=>n.m!==null);
 const unknown=names.filter(n=>n.m===null);
 assert.equal(documented.length,2704);
 assert.equal(unknown.length,17296);
 assert(unknown.every(n=>n.o===null&&n.t.length===0));
 assert(documented.every(n=>typeof n.m==="string"&&n.m.length>0&&typeof n.o==="string"&&n.o.length>0));
 assert(!names.some(n=>n.m==="Unknown"||n.m==="null"||n.o==="Unknown"));
});

test("US 2025 birth counts and 2024 comparisons present and coherent",()=>{
 assert.equal(manifest.popularityYear,2025);
 assert.equal(manifest.previousYear,2024);
 const current=names.filter(n=>n.u);
 assert.equal(current.length,19999);
 assert(current.every(n=>n.u.s==="F"||n.u.s==="M"));
 assert(current.every(n=>n.u.c>=5&&n.u.r>=1&&n.gy===2025));
 const compare=current.filter(n=>n.u.p!==undefined);
 assert(compare.length>=17500);
 assert(compare.every(n=>Number.isInteger(n.u.d)&&n.u.p+n.u.d===n.u.c&&n.u.p>=5));
 const fallback=names.filter(n=>!n.u);
 assert.equal(fallback.length,1);
 assert.equal(fallback[0].gy,2020);
 assert.equal(nameMap.get("liam").u.c,20818);
 assert.equal(nameMap.get("olivia").u.c,13544);
});

test("meaning and origin filters never present unsourced names as documented",()=>{
 const meanings=["love","strength","nature","light","faith","peace","joy","hope","beauty"];
 for(const meaning of meanings){
  const group=core.filterNames(names,{meaning});
  assert(group.length>=1,"Empty meaning category "+meaning);
  assert(group.every(n=>n.m&&n.o&&n.t.includes(meaning)));
 }
 const french=core.filterNames(names,{origin:"French"});
 assert(french.every(n=>n.o==="French"&&n.m));
 assert(core.filterNames(names,{query:"Lucy"}).some(n=>n.n==="Lucy"));
 const light=core.filterNames(names,{query:"light"});
 assert(light.every(n=>(n.n+" "+(n.m??"")+" "+(n.o??"")).toLowerCase().includes("light")));
});

test("gender, first-letter and name-length filtering work at 20k scale",()=>{
 for(const sex of ["boy","girl"]){
  const group=core.filterNames(names,{gender:sex});
  assert(group.length>3000);
  assert(group.every(n=>n.g===sex||n.g==="unisex"));
 }
 const both=core.filterNames(names,{gender:"unisex"});
 assert(both.every(n=>n.g==="unisex"));
 const initial=core.filterNames(names,{letter:"Z"});
 assert(initial.length>0&&initial.every(n=>n.n.startsWith("Z")));
 for(const [len,pred] of [["short",n=>n.n.length<=4],["medium",n=>n.n.length>=5&&n.n.length<=6],["long",n=>n.n.length>=7]]){
   const list=core.filterNames(names,{length:len});
   assert(list.length>10&&list.every(pred));
 }
});

test("US 2025 sorting is stable and alphabetical filtering retains ordering",()=>{
 const popular=core.filterNames(names,{sort:"popular"});
 const rare=core.filterNames(names,{sort:"rare"});
 assert.equal(popular.length,20000);
 assert((popular[0].u?.c??popular[0].c)>=(popular.at(-1).u?.c??popular.at(-1).c));
 assert((rare[0].u?.c??rare[0].c)<=(rare.at(-1).u?.c??rare.at(-1).c));
 const az=core.filterNames(names,{sort:"az"});
 for(let i=1;i<az.length;i++)assert(az[i-1].n.localeCompare(az[i].n,"en")<=0);
 const za=core.filterNames(names,{sort:"za"});
 assert.equal(az[0].n,za.at(-1).n);
});

test("bad shards are rejected, never displayed as complete 20k catalog",()=>{
 const missing=[...shards.slice(0,4)];
 assert.throws(()=>core.assembleCatalog(manifest,missing),/Missing/);
 const changed=shards.map((s,i)=>i===0?{...s,names:[...s.names.slice(0,-1),s.names[0]]}:s);
 assert.throws(()=>core.assembleCatalog(manifest,changed),/Duplicate/);
 const corrupt={...shards[0],count:3999};
 assert.throws(()=>core.assembleCatalog(manifest,[corrupt,...shards.slice(1)]),/shard/);
 const noMeaning=shards.map((s,i)=>i===0?{...s,names:s.names.map((n,j)=>j===0?{...n,m:null,o:null,t:["love"]}:n)}:s);
 assert.throws(()=>core.assembleCatalog(manifest,noMeaning),/Unverified/);
});

test("favorites from previous 1,000-name catalog remain valid",()=>{
 const sample=legacy.names.slice(0,15).map(n=>n.n);
 assert.deepEqual(core.sanitizePicks(sample,names),sample.map(n=>n.toLowerCase()));
 assert.deepEqual(core.sanitizePicks([sample[0],sample[0],"not a real name",{},-1],names),[sample[0].toLowerCase()]);
 assert.equal(core.sanitizePicks(names.map(n=>n.n),names).length,40);
});

test("partner share links round trip, enforce origin and reject bad tokens",()=>{
 const favorites=names.slice(0,20).map(n=>n.n);
 const token=core.toUrlToken(favorites,names);
 assert.deepEqual(core.fromUrlToken(token,names),favorites.map(n=>n.toLowerCase()));
 const url="https://relationship.sbs/tools/baby-name-finder/?partner="+token;
 assert.deepEqual(core.parsePartnerLink(url,names,"https://relationship.sbs","/tools/baby-name-finder/"),favorites.map(n=>n.toLowerCase()));
 assert.deepEqual(core.parsePartnerLink(url,names,"https://evil.example","/tools/baby-name-finder/"),[]);
 assert.deepEqual(core.fromUrlToken("%ZZ",names),[]);
 assert.deepEqual(core.fromUrlToken("a".repeat(2000),names),[]);
 assert.deepEqual(core.parsePartnerLink("javascript:alert(1)",names,"https://relationship.sbs","/tools/baby-name-finder/"),[]);
});

test("partner comparison ignores unknown linguistic roots and excludes own picks",()=>{
 const unsourced=names.filter(n=>n.m===null);
 const mine=[unsourced[0].n.toLowerCase()];
 const partner=[unsourced[1].n.toLowerCase()];
 const themes=core.meaningfulCommonThemes(mine,partner,names);
 assert(!themes.origins.includes(null));
 assert(!themes.meanings.includes(null));
 const suggestions=core.suggestCompromises(mine,partner,names,6);
 assert.equal(suggestions.length,6);
 assert(suggestions.every(x=>x.name.n.toLowerCase()!==mine[0]&&x.name.n.toLowerCase()!==partner[0]));
 assert.deepEqual(core.suggestCompromises(mine,partner,names,6).map(x=>x.name.n),suggestions.map(x=>x.name.n));
 assert.deepEqual(core.intersection([mine[0],partner[0]],[partner[0]]),[partner[0]]);
 assert.deepEqual(core.suggestCompromises([],partner,names),[]);
});

test("quick-pick deck never repeats and caps requested count",()=>{
 const deck=core.makePickDeck(names,12,()=>.5);
 assert.equal(deck.length,12);
 assert.equal(new Set(deck.map(n=>n.n)).size,12);
 assert.equal(core.makePickDeck(names.slice(0,3),12,()=>.5).length,3);
});

test("country-specific 2025 ranks are scoped, and German grouped spellings stay together",()=>{
 assert.equal(regions.length,4);
 const countries=Object.fromEntries(regions.map(x=>[x.id,x]));
 assert.equal(countries.ew.girls[0].names[0],"Olivia");
 assert.equal(countries.ew.boys[0].names[0],"Muhammad");
 assert.equal(countries.fr.girls[0].names[0],"Louise");
 assert.equal(countries.fr.boys[0].names[0],"Gabriel");
 assert.deepEqual(countries.de.girls[0].names,["Sophia","Sofia"]);
 assert.equal(core.regionEntry("Sofia","girl",countries.de).rank,1);
 assert.equal(core.regionEntry("Matteo","boy",countries.de).rank,2);
 assert.equal(core.regionEntry("Leona","girl",countries.de),null);
 const invalid=structuredClone(regionsData);
 invalid.regions[1].girls[0].names.push(invalid.regions[1].girls[1].names[0]);
 assert.throws(()=>core.validateRegionData(invalid),/Duplicate/);
});

test("meaning text and all dynamic names are HTML escaped",()=>{
 assert.equal(core.escapeHtml('<img src="x" onerror="alert(1)">'),"&lt;img src=&quot;x&quot; onerror=&quot;alert(1)&quot;&gt;");
});

test("SEO HTML reflects exactly 20k names and documents missing etymologies",()=>{
 assert(html.includes('<link rel="canonical" href="https://relationship.sbs/tools/baby-name-finder/">'));
 assert(JSON.parse(html.split('<script type="application/ld+json">')[1].split("</script>")[0])["@graph"].some(x=>x["@type"]==="WebApplication"));
 assert(html.includes("20,000 baby-name spellings"));
 assert(!html.includes("Explore 1,000 names"));
 assert(html.includes("Do all 20,000 names have a verified meaning?"));
 assert(html.includes('id="babySourceStats"'));
 assert(html.includes('id="panelTogether"'));
 assert(!html.includes('id="regionSelect"'));
 assert(html.includes('id="startQuickPick"'));
 assert(html.includes('id="partnerLinkForm"'));
 assert(html.includes('id="resultCards"'));
});

test("browser uses five validated shards and hides missing meanings",()=>{
 assert(app.includes("baby-names-20k-manifest.json"));
 assert(app.includes("assembleCatalog(db,payloads)"));
 assert(app.includes("Meaning not yet independently documented"));
 assert(app.includes("Some")===false || app.includes("babySourceStats"));
 assert(app.includes('sort:"az"'));
 assert(css.includes(".baby-meaning-unverified"));
 assert(!app.includes('fetch("/assets/data/baby-names.json"'));
});

test("source notes disclose meaning coverage and regional differences",()=>{
 const notes=read("assets/data/BABY_NAMES_SOURCES.md");
 assert(notes.includes("20,000"));
 assert(notes.includes("Wiktionary"));
 assert(notes.includes("SSA"));
 assert(notes.includes("source-attributed"));
});

test("search-first SEO keeps a single accurate heading, stable canonical and accurate schema",()=>{
 const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
 assert.equal(title,"Baby Name Finder: 20,000 Girl &amp; Boy Names | Free");
 const headings=html.split("<h1 ").slice(1);
 assert.equal(headings.length,1);
 assert(headings[0].includes("Baby Name Finder: 20,000 Baby Girl &amp; Boy Names"));
 assert(html.includes('content="Find baby girl, boy and gender-neutral names from 20,000 options.'));
 assert(html.includes('<link rel="canonical" href="https://relationship.sbs/tools/baby-name-finder/">'));
 const json=html.split('<script type="application/ld+json">')[1]?.split("</script>")[0];
 const graph=JSON.parse(json)["@graph"];
 assert.equal(graph.find(x=>x["@type"]==="WebApplication").name,"Baby Name Finder");
 assert(!title.includes("Names & Meanings"));
 assert(html.includes("Do all 20,000 names have a verified meaning?"));
});

test("search and gender stay above collapsible advanced filters; results precede optional game",()=>{
 const position=str=>html.indexOf(str);
 assert(position('id="nameSearch"')>0);
 assert(position('id="genderOptions"')>position('id="nameSearch"'));
 assert(position('id="advancedFilters"')>position('id="genderOptions"'));
 assert(position('id="resultCards"')<position('class="baby-quick-pick"'));
 assert(position('id="originSelect"')>position('id="advancedFilters"'));
 assert(html.includes('<div class="baby-field" hidden><label for="originSelect">'));
 assert(html.includes('id="advancedFilterCount" hidden'));
 const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 assert(css.includes('.baby-more-filters>summary'));
 assert(css.includes('@media(max-width:720px)'));
 assert(app.includes('function updateAdvancedFilterCount()'));
});

test("related parenthood quiz links directly to the finder without changing its canonical",()=>{
 const quiz=read("tests/do-i-want-kids-quiz/index.html");
 assert(quiz.includes('href="/tools/baby-name-finder/"'));
 assert(quiz.includes('rel="canonical" href="https://relationship.sbs/tests/do-i-want-kids-quiz/"'));
});

test("Baby Name Finder schema describes real app features, sources and visible FAQs",()=>{
 const block=html.split('<script type="application/ld+json">')[1]?.split("</script>")[0];
 assert(block,"Page must include valid JSON-LD");
 const graph=JSON.parse(block)["@graph"];
 const appEntity=graph.find(x=>x["@type"]==="WebApplication");
 const page=graph.find(x=>x["@type"]==="WebPage");
 const faq=graph.find(x=>x["@type"]==="FAQPage");
 const image=graph.find(x=>x["@type"]==="ImageObject");
 assert(appEntity&&page&&faq&&image,"All connected entities must exist");
 assert.equal(appEntity.name,"Baby Name Finder");
 assert.equal(appEntity.isAccessibleForFree,true);
 assert.equal(appEntity.offers.price,"0");
 assert(appEntity.featureList.some(x=>x.includes("20,000")));
 assert(appEntity.featureList.some(x=>x.includes("shortlists")));
 assert(appEntity.description.includes("documented meanings"));
 assert.equal(appEntity.mainEntityOfPage["@id"],page["@id"]);
 assert.equal(page.mainEntity["@id"],appEntity["@id"]);
 assert.equal(page.hasPart["@id"],faq["@id"]);
 assert.equal(appEntity.image["@id"],image["@id"]);
 assert.equal(faq.mainEntity.length,11);
 for(const q of faq.mainEntity){
  assert(html.includes("<summary>"+q.name+"</summary>"));
  assert(q.acceptedAnswer.text.length>35);
 }
 const imgPath="assets/images/baby-name-finder-20000-baby-names-for-couples.webp";
 assert(fs.existsSync(path.join(root,imgPath)),"Card image file must exist before deployment");
 assert(fs.statSync(path.join(root,imgPath)).size>1000);
 assert.equal(image.contentUrl,"https://relationship.sbs/"+imgPath);
 assert(html.includes('name="twitter:image" content="'+image.contentUrl+'"'));
 assert(html.includes('property="og:image" content="'+image.contentUrl+'"'));
});

test("home tool card has accessible image and exact matching destinations",()=>{
 const homepage=read("index.html");
 const style=read("assets/seo-landing.css");
 assert(homepage.includes('class="baby-feature-card"'));
 assert(homepage.includes('src="/assets/images/baby-name-finder-20000-baby-names-for-couples.webp"'));
 assert(homepage.includes('alt="Baby Name Finder: browse 20,000 baby names and save your favorites"'));
 assert(homepage.includes('loading="lazy" decoding="async"'));
 assert(homepage.includes('width="1200" height="630"'));
 assert(homepage.includes('href="/tools/baby-name-finder/"'));
 assert(homepage.includes('Baby Name Finder — Search 20,000 Names'));
 assert(style.includes('.discovery-page .baby-feature-card'));
 assert(style.includes('@media(max-width:800px)'));
});

test("editorial baby-name internal links are topical, indexable and absolute-path safe",()=>{
 const relevant=[
  "blog/interfaith-relationships-before-marriage/index.html",
  "blog/partner-doesnt-want-kids-but-i-do/index.html",
  "tests/are-we-ready-for-marriage/index.html",
  "blog/age-gap-relationships/index.html",
  "tests/do-i-want-kids-quiz/index.html"
 ];
 for(const page of relevant){
  const content=read(page);
  assert(content.includes('href="/tools/baby-name-finder/"'),"Missing link: "+page);
  assert(!content.includes('rel="canonical" href="https://relationship.sbs/tools/baby-name-finder/"'),"Wrong canonical: "+page);
 }
});


test("approved baby girl and boy search intent stays above the functional finder",()=>{
 assert(html.includes("Baby Name Finder: 20,000 Baby Girl &amp; Boy Names"));
 assert(html.includes("Looking for beautiful baby girl names, cool baby boy names, or gender-neutral ideas?"));
 assert(html.includes("Free Baby Name Finder · Search A–Z · Save &amp; Compare Names"));
 assert(html.indexOf('id="babyFinder"')>html.indexOf('id="heroTitle"'));
 assert(html.indexOf('class="baby-discovery"')>html.indexOf('id="babyFinder"'));
 assert(html.indexOf('class="baby-discovery"')>html.indexOf('id="resultCards"'));
 assert(html.indexOf('class="baby-discovery"')>html.indexOf('id="panelTogether"'));
 assert(html.indexOf('class="baby-discovery"')<html.indexOf('class="baby-editorial"'));
 assert(html.indexOf('class="baby-faq"')>html.indexOf('class="baby-discovery"'));
});

test("A-Z browsing has 52 accessible category-specific real-name links",()=>{
 const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
 for(const gender of ["girl","boy"]){
  const matches=[...html.matchAll(new RegExp('data-baby-browse="letter" data-baby-gender="'+gender+'" data-baby-letter="([A-Z])"','g'))].map(m=>m[1]);
  assert.deepEqual(matches,letters);
  for(const letter of letters){
   assert(names.some(n=>(n.g===gender||n.g==="unisex")&&n.n.startsWith(letter)),"Missing real name "+gender+" "+letter);
  }
 }
 assert(app.includes('function browseFromGuide(link)'));
 assert(app.includes('link.dataset.babyLetter'));
 assert(app.includes('state.filters=filters'));
 assert(css.includes('.baby-alphabet-letters'));
 assert(css.includes('@media(max-width:720px)'));
});

test("all advertised example names and selected documented meanings exist in the catalog",()=>{
 const expected={
  girl:["Olivia","Aurora","Violet","Lily","Charlotte","Eleanor","Alice","Clara","Ada","Arabella","Amelia","Ava"],
  boy:["Kai","Milo","Axel","Finn","Liam","Noah","Oliver","Theodore","Arthur","Felix","Ezra","Rowan","Asher"],
  unisex:["Quinn","Riley"]
 };
 for(const [gender,examples] of Object.entries(expected)){
  for(const label of examples){
   const item=nameMap.get(core.keyOf(label));
   assert(item,"Name not found: "+label);
   assert.equal(item.g,gender,label+" category differs");
  }
 }
 for(const [name,gloss] of [["Violet","violet"],["Axel","father + peace"],["Riley","rye + clearing, meadow"]]){
  assert.equal(nameMap.get(core.keyOf(name)).m,gloss,"Meaning not documented as displayed: "+name);
 }
 for(const name of ["Olivia","Violet","Charlotte","Ada","Kai","Milo","Liam","Arthur","Axel","Riley"]){
  assert(html.includes('data-baby-name="'+name+'"'));
 }
 assert(!html.includes("Top 1000 Baby Girl Names"),"Don't imply a ranking we don't publish");
});

test("reader questions are on-page, source-safe and represented in FAQPage schema",()=>{
 const faq=JSON.parse(html.split('<script type="application/ld+json">')[1].split("</script>")[0])["@graph"].find(x=>x["@type"]==="FAQPage");
 for(const question of [
  "What's a good name for a boy?",
  "What is a cool name for a boy?",
  "What are beautiful baby girl names?",
  "What are classic girl names?",
  "How do I find baby names that start with A?"
 ]){
  assert(html.includes("<summary>"+question+"</summary>"));
  assert(faq.mainEntity.some(x=>x.name===question&&x.acceptedAnswer.text.length>50));
 }
});

test("breadcrumb stays truthful while top links provide direct Articles and Tests navigation",()=>{
 const nav=html.match(/<nav class="baby-breadcrumb"[\s\S]*?<\/nav>/)?.[0];
 assert(nav,"Top breadcrumb/navigation missing");
 assert(nav.includes('href="/"'));
 assert(nav.includes('aria-current="page">Baby Name Finder'));
 assert(nav.includes('href="/blog/">Articles</a>'));
 assert(nav.includes('href="/tests/">Tests</a>'));
 assert(nav.indexOf('href="/blog/"')<html.indexOf('id="heroTitle"'));
 assert(nav.indexOf('href="/tests/"')<html.indexOf('id="heroTitle"'));
 assert(!nav.includes('href="/tools/"'),"Do not link an unbuilt Tools hub");
 const graph=JSON.parse(html.split('<script type="application/ld+json">')[1].split("</script>")[0])["@graph"];
 const breadcrumb=graph.find(x=>x["@type"]==="BreadcrumbList");
 assert.deepEqual(breadcrumb.itemListElement.map(x=>x.name),["Home","Baby Name Finder"]);
 assert(css.includes(".baby-breadcrumb-links"));
 assert(css.includes("@media(max-width:520px)"));
});


test("international-first finder removes statistical and region UI without losing sources in project",()=>{
 assert(html.includes('id="nameSearch"'));
 assert(html.includes('id="meaningSelect"'));
 assert(html.includes('id="initialSelect"'));
 assert(html.includes('id="sortSelect"'));
 assert(html.includes('<option value="az">Name A–Z</option>'));
 assert(html.includes('<option value="za">Name Z–A</option>'));
 assert(!html.includes('value="popular"')&&!html.includes('value="rare"'));
 assert(!html.includes('id="regionRanking"')&&!html.includes('id="regionSelect"'));
 assert(!html.includes('class="baby-sources"'));
 assert(!html.includes("Does US popularity tell me what is popular in Europe?"));
 assert(!/\\bUS\\b|United States|2025|2024|2020|Social Security|SSA/.test(html));
 assert(!app.includes('baby-name-regions.json'));
 assert(!app.includes("US births")&&!app.includes("births vs"));
 assert(!app.includes("renderRegion"));
 const graph=JSON.parse(html.split('<script type="application/ld+json">')[1].split("</script>")[0])["@graph"];
 const application=graph.find(e=>e["@type"]==="WebApplication");
 const faqs=graph.find(e=>e["@type"]==="FAQPage");
 assert(application.description.includes("20,000"));
 assert(application.featureList.some(v=>v.includes("alphabetically")));
 assert(!application.isBasedOn);
 assert.equal(faqs.mainEntity.length,11);
 assert(read("assets/data/BABY_NAMES_SOURCES.md").includes("SSA"),"Preserve private technical provenance");
 assert(json("assets/data/baby-names-20k-manifest.json").popularityYear===2025,"Retain raw dataset unchanged");
});


test("new beautiful girl names article is indexed in blog and linked to the finder",()=>{
 const article=read("blog/beautiful-baby-girl-names/index.html");
 const blogData=read("assets/blog-data.js");
 assert(article.includes('<link rel="canonical" href="https://relationship.sbs/blog/beautiful-baby-girl-names/">'));
 assert.equal((article.match(/<h1\b/g)||[]).length,1);
 assert(article.includes("Beautiful Baby Girl Names: Classic, Modern &amp; Unique Ideas"));
 assert(article.includes('meta name="robots" content="index,follow'));
 assert(article.includes('href="/tools/baby-name-finder/"'));
 assert(html.includes('href="/blog/beautiful-baby-girl-names/"'));
 assert(blogData.includes('slug: "beautiful-baby-girl-names"'));
 assert(blogData.includes('category: "Baby Names & Family"'));
 assert(article.includes('src="/assets/images/blog/beautiful-baby-girl-names/beautiful-baby-girl-names-parents-choosing-names.webp"'));
 assert(fs.existsSync(path.join(root,"assets/images/blog/beautiful-baby-girl-names/beautiful-baby-girl-names-parents-choosing-names.webp")));
 const schema=JSON.parse(article.split('<script type="application/ld+json">')[1].split("</script>")[0]);
 const entities=schema["@graph"];
 assert(entities.some(x=>x["@type"]==="BlogPosting"&&x.datePublished==="2026-11-17"));
 const faq=entities.find(x=>x["@type"]==="FAQPage");
 assert.equal(faq.mainEntity.length,9);
 for(const q of faq.mainEntity)assert(article.includes("<summary>"+q.name+"</summary>"));
 for(const section of ["classic","modern","elegant","short","nature","distinctive","international","meaning","letters","pairings","choose","together","faq"]){
  assert(article.includes('id="'+section+'"'),"Missing content section "+section);
 }
 const toc=[...article.matchAll(/<a href="#([^"]+)">/g)].map(x=>x[1]);
 for(const id of toc)assert(article.includes('id="'+id+'"'),"Broken article jump link #"+id);
 const cards=[...article.matchAll(/<div class="bg-name"><h3>([^<]+)<\/h3>/g)].map(x=>x[1]);
 assert(cards.length>=50,"Substantive name examples required");
 for(const label of cards){
  const actual=nameMap.get(core.keyOf(label));
  assert(actual,"Name is absent from 20k catalog: "+label);
  assert.equal(actual.g,"girl","Article girl name classified differently: "+label);
 }
 const documented=[["Belle","beauty, beautiful"],["Mabel","lovable"],["Farah","joy"],["Nova","new"],["Florence","flowering, flourishing"],["Violet","violet"],["Thea","goddess"],["Esme","esteemed"],["Maeve","intoxicating"],["Lucia","light"],["Zara","flower"],["Cora","maiden"]];
 for(const [label,gloss] of documented){
  assert.equal(nameMap.get(core.keyOf(label))?.m,gloss,"Unverified meaning gloss: "+label);
  assert(article.includes("<th scope=\"row\">"+label+"</th>"),"Meaning missing from published article: "+label);
 }
});

test("cool boy names editorial page has verified name ideas, exact meanings, SEO and crosslinks",()=>{
 const article=read("blog/cool-baby-boy-names/index.html");
 const sister=read("blog/beautiful-baby-girl-names/index.html");
 const blogData=read("assets/blog-data.js");
 const uri="https://relationship.sbs/blog/cool-baby-boy-names/";
 assert(article.includes('<link rel="canonical" href="'+uri+'">'));
 assert.equal((article.match(/<h1\b/g)||[]).length,1);
 assert(article.includes("Cool Baby Boy Names: Modern, Short &amp; Unique Ideas"));
 assert(article.includes('meta name="robots" content="index,follow'));
 assert(article.includes('href="/tools/baby-name-finder/"'));
 assert(article.includes('href="/blog/beautiful-baby-girl-names/"'));
 assert(sister.includes('href="/blog/cool-baby-boy-names/"'));
 assert(html.includes('href="/blog/cool-baby-boy-names/"'));
 assert(!html.includes("compare the usage counts"));
 assert(blogData.includes('slug: "cool-baby-boy-names"'));
 assert(blogData.includes('category: "Baby Names & Family"'));
 assert(article.includes('src="/assets/images/blog/cool-baby-boy-names/cool-baby-boy-names-parents-choosing-names.webp"'));
 assert(fs.existsSync(path.join(root,"assets/images/blog/cool-baby-boy-names/cool-baby-boy-names-parents-choosing-names.webp")));
 for(const stylesheet of ["/article-ltr.css","/assets/digital-relationship-guides.css"]){
  assert(article.includes('href="'+stylesheet+'"'));
 }
 const graph=JSON.parse(article.split('<script type="application/ld+json">')[1].split("</script>")[0])["@graph"];
 const page=graph.find(x=>x["@type"]==="WebPage");
 const blogPost=graph.find(x=>x["@type"]==="BlogPosting");
 const breadcrumb=graph.find(x=>x["@type"]==="BreadcrumbList");
 const faqs=graph.find(x=>x["@type"]==="FAQPage");
 assert(page&&blogPost&&breadcrumb&&faqs);
 assert.equal(blogPost.headline,"Cool Baby Boy Names: Modern, Short & Unique Ideas");
 assert.equal(blogPost.datePublished,"2026-11-17");
 assert.deepEqual(breadcrumb.itemListElement.map(x=>x.name),["Home","Blog","Marriage, Family & Life","Cool Baby Boy Names"]);
 assert.deepEqual(breadcrumb.itemListElement.map(x=>x.item),["https://relationship.sbs/","https://relationship.sbs/blog/","https://relationship.sbs/blog/marriage-and-family/",uri]);
 assert.deepEqual(breadcrumb.itemListElement.map(x=>x.position),[1,2,3,4]);
 assert.match(article,/<nav[^>]*data-topic-breadcrumb[^>]*>[\s\S]*?href="\/blog\/marriage-and-family\/"[\s\S]*?<\/nav>/);
 assert.equal(faqs.mainEntity.length,12);
 for(const q of faqs.mainEntity)assert(article.includes("<summary>"+q.name+"</summary>"),"FAQ missing in HTML: "+q.name);
 for(const id of ["quick-answer","styles","modern","short","distinctive","classic","strong","nature","vintage","international","meaning","letters","pairings","checklist","together","faq","related"]){
  assert(article.includes('id="'+id+'"'),"Missing section: "+id);
 }
 for(const jump of [...article.matchAll(/<a href="#([^"]+)">/g)].map(x=>x[1])){
  assert(article.includes('id="'+jump+'"'),"Broken on-page link: "+jump);
 }
 const cards=[...article.matchAll(/<div class="bb-name"><h3>([^<]+)<\/h3>/g)].map(x=>x[1]);
 assert.equal(cards.length,94);
 for(const label of cards){
  const n=nameMap.get(core.keyOf(label));
  assert(n,"Not in the 20k catalog: "+label);
  assert(["boy","unisex"].includes(n.g),"Name not grouped as boy/unisex in catalog: "+label);
 }
 const meaningRows=[...article.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)];
 assert.equal(meaningRows.length,14);
 for(const row of meaningRows){
  const name=nameMap.get(core.keyOf(row[1]));
  assert(name,"Unknown named meaning: "+row[1]);
  assert.equal(name.m,row[2],"Meaning mismatch: "+row[1]);
  assert.equal(name.o,row[3],"Root mismatch: "+row[1]);
 }
 const letterRows=[...article.matchAll(/<div><strong>([A-Z])<\/strong> — <span>([^<]+)<\/span><\/div>/g)];
 assert.equal(letterRows.length,16);
 for(const [,letter,list] of letterRows)for(const label of list.split(", ")){
  const name=nameMap.get(core.keyOf(label));
  assert(name&&["boy","unisex"].includes(name.g)&&label.startsWith(letter),"Invalid A-Z name example: "+label);
 }
 assert(article.includes("min-width:540px")&&article.includes("@media(max-width:710px)"));
 assert(!article.includes("Most used in the US"));
});


test("two blog hero photos match HTML, index cards, social previews and structured data",()=>{
 const posts=[
  {slug:"beautiful-baby-girl-names",label:"girl"},
  {slug:"cool-baby-boy-names",label:"boy"}
 ];
 const blogData=read("assets/blog-data.js");
 for(const {slug,label} of posts){
  const htmlPage=read("blog/"+slug+"/index.html");
  const imgPath="/assets/images/blog/"+slug+"/"+slug+"-parents-choosing-names.webp";
  const absolute="https://relationship.sbs"+imgPath;
  const file=path.join(root,imgPath.slice(1));
  assert(fs.existsSync(file),"Dedicated hero image is missing: "+file);
  const data=fs.readFileSync(file);
  assert(data.length>10000,"Hero image is suspiciously small: "+slug);
  assert.equal(data.toString("ascii",0,4),"RIFF","Invalid WebP container: "+slug);
  assert.equal(data.toString("ascii",8,12),"WEBP","Not a WebP image: "+slug);
  const hero=htmlPage.match(/<img class="b[b g]-hero-image"[^>]*>/)?.[0]||htmlPage.match(/<img class="(?:bg|bb)-hero-image"[^>]*>/)?.[0];
  assert(hero,"Hero is missing: "+slug);
  assert(hero.includes('src="'+imgPath+'"'),"Hero src mismatch: "+slug);
  assert(hero.includes('alt="Expectant parents'),"Descriptive alt missing: "+slug);
  assert(hero.includes('width="1200" height="630"'),"Image dimensions missing: "+slug);
  assert(hero.includes('fetchpriority="high"')&&hero.includes('loading="eager"'),"Hero priority missing: "+slug);
  for(const tag of [
   '<meta property="og:image" content="'+absolute+'">',
   '<meta property="og:image:secure_url" content="'+absolute+'">',
   '<meta property="og:image:type" content="image/webp">',
   '<meta name="twitter:image" content="'+absolute+'">'
  ])assert(htmlPage.includes(tag),"Social image metadata missing: "+tag);
  assert(htmlPage.includes('property="og:image:alt"'),"OG descriptive image missing: "+slug);
  assert(htmlPage.includes('name="twitter:image:alt"'),"Twitter descriptive image missing: "+slug);
  const graph=JSON.parse(htmlPage.split('<script type="application/ld+json">')[1].split("</script>")[0])["@graph"];
  const image=graph.find(x=>x["@type"]==="ImageObject");
  const post=graph.find(x=>x["@type"]==="BlogPosting");
  assert(image&&post,"Missing structured data: "+slug);
  assert.equal(image.contentUrl,absolute);
  assert.equal(image.url,absolute);
  assert.equal(image.encodingFormat,"image/webp");
  assert.equal(image.width,1200);assert.equal(image.height,630);
  assert.equal(post.image["@id"],image["@id"]);
  assert(blogData.includes('slug: "'+slug+'"'),"Blog listing missing: "+slug);
  const entry=blogData.slice(blogData.indexOf('slug: "'+slug+'"'),blogData.indexOf('slug: "'+slug+'"')+900);
  assert(entry.includes('cover: "'+imgPath+'"'),"Blog thumbnail mismatch: "+slug);
  assert(!htmlPage.includes("/assets/images/baby-name-finder-20000-baby-names-for-couples.webp"),"Old image in article: "+slug);
 }
});
