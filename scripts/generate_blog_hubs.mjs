// Deterministic static blog directories. No network, AI or third-party packages.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
function generate(config,source,home,exists){
 const base="https://relationship.sbs",fallback="/assets/og/relationship-tests-tools-guides.webp";
 const e=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const json=s=>JSON.stringify(s,null,2).replace(/</g,"\\u003c");
 const check=(v,m)=>{if(!v)throw Error(m)};
 const field=(part,key,optional=false)=>{const m=part.match(new RegExp("\\b"+key+":\\s*(\"(?:\\\\.|[^\"\\\\])*\")"));if(!m){check(optional,"Missing "+key);return ""}return JSON.parse(m[1])};
 check(exists(fallback.slice(1)),"Missing fallback image");
 const posts=source.split(/^\s*slug:\s*/m).slice(1).map(part=>{const slug=JSON.parse(part.match(/^"(?:\\.|[^"\\])*"/)[0]);let p={slug};for(const k of ["title","excerpt","date","category","cover"])p[k]=field(part,k);p.updatedDate=field(part,"updatedDate",true);p.readingMinutes=Number(part.match(/\breadingMinutes:\s*(\d+)/)?.[1]||5);check(/^[a-z0-9-]+$/.test(slug)&&/^\d{4}-\d{2}-\d{2}$/.test(p.date),"Bad article "+slug);check(!p.updatedDate||/^\d{4}-\d{2}-\d{2}$/.test(p.updatedDate),"Bad updated date "+slug);check(exists("blog/"+slug+"/index.html"),"Missing article "+slug);return p});
 const by=new Map(posts.map(p=>[p.slug,p])),ids=new Set(),assigned=new Set(),corrected=[];
 check(by.size===posts.length,"Duplicate article");
 for(const p of posts)if(!p.cover.startsWith("/assets/")||!exists(p.cover.slice(1))){corrected.push(p.slug);p.cover=fallback}
 for(const h of config.hubs){check(/^[a-z0-9-]+$/.test(h.slug)&&!ids.has(h.slug)&&!by.has(h.slug),"Hub collision "+h.slug);ids.add(h.slug);check(h.articles.length&&h.title&&h.description&&h.intro&&h.guide,"Incomplete hub "+h.slug);for(const s of h.articles){check(by.has(s)&&!assigned.has(s),"Invalid or duplicate assignment "+s);assigned.add(s)}for(const [s] of h.tests)check(exists("tests/"+s+"/index.html"),"Missing quiz "+s)}
 check(assigned.size===posts.length,"Assign all articles: "+posts.filter(p=>!assigned.has(p.slug)).map(p=>p.slug).join(", "));
 const sorted=list=>[...list].sort((a,b)=>(b.updatedDate||b.date).localeCompare(a.updatedDate||a.date));
 const card=p=>`<article class="tile hub-article-card"><a class="hub-post-link" href="/blog/${p.slug}/" aria-label="Read ${e(p.title)}"><img class="postImg" src="${e(p.cover)}" alt="" width="640" height="360" loading="lazy" decoding="async"></a><div class="post-body"><div class="post-meta"><time datetime="${p.updatedDate||p.date}">${p.updatedDate||p.date}</time> · ${p.readingMinutes} min read</div><h3><a class="hub-post-link" href="/blog/${p.slug}/">${e(p.title)}</a></h3><p class="muted">${e(p.excerpt)}</p><span class="read-more">Read article ↗</span></div></article>`;
 const nav=(active="")=>`<nav class="hub-topic-nav" aria-label="Blog topics">${config.hubs.map(h=>`<a href="/blog/${h.slug}/"${active===h.slug?' aria-current="page"':''}>${e(h.name)} <span>${h.articles.length} guides</span></a>`).join("\n")}</nav>`;
 const files={};
 for(const h of config.hubs){
 const url=base+"/blog/"+h.slug+"/",list=sorted(h.articles.map(s=>by.get(s)));
 const schema={"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","@id":url+"#webpage",url,name:h.title,description:h.description,inLanguage:"en",isAccessibleForFree:true,isPartOf:{"@id":base+"/#website"},publisher:{"@id":base+"/#org"},breadcrumb:{"@id":url+"#breadcrumbs"},mainEntity:{"@id":url+"#articles"},about:{"@type":"Thing",name:h.name}},{"@type":"BreadcrumbList","@id":url+"#breadcrumbs",itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:base+"/"},{"@type":"ListItem",position:2,name:"Blog",item:base+"/blog/"},{"@type":"ListItem",position:3,name:h.name,item:url}]},{"@type":"ItemList","@id":url+"#articles",name:h.name+" guides",numberOfItems:list.length,itemListOrder:"https://schema.org/ItemListOrderDescending",itemListElement:list.map((p,i)=>({"@type":"ListItem",position:i+1,item:{"@type":"WebPage","@id":base+"/blog/"+p.slug+"/",url:base+"/blog/"+p.slug+"/",name:p.title}}))}]};
 files["blog/"+h.slug+"/index.html"]=`<!doctype html>
<html lang="en" data-blog-hub="${h.slug}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${e(h.title+" | Relationship.sbs")}</title>
  <meta name="description" content="${e(h.description)}">
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${e(h.title)}">
  <meta property="og:description" content="${e(h.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Relationship.sbs">
  <meta property="og:image" content="${base+fallback}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${e(h.title)}">
  <meta name="twitter:description" content="${e(h.description)}">
  <meta name="twitter:image" content="${base+fallback}">
  <meta name="theme-color" content="#fcf8f6">
  <link rel="stylesheet" href="/assets/styles.css">
  <link rel="stylesheet" href="/assets/discovery.css">
  <link rel="stylesheet" href="/assets/romance-editorial.css">
  <link rel="stylesheet" href="/assets/seo-landing.css">
  <link rel="stylesheet" href="/assets/blog-hubs.css">
  <script defer src="/assets/shared.js"></script>
  <script type="application/ld+json">${json(schema)}</script>
</head>
<body class="discovery-page blog-page hub-page">
  <header id="siteHeader"><nav class="wrap" aria-label="Primary"><a href="/">relationship.sbs</a> · <a href="/blog/">Blog</a> · <a href="/tests/">Tests</a></nav></header>
  <main class="wrap">
    <nav class="hub-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / <span aria-current="page">${e(h.name)}</span></nav>
    <section class="hero"><div class="heroCard"><span class="eyebrow">The relationship journal · ${list.length} guides</span><h1>${e(h.title)}</h1><p>${e(h.intro)}</p><a class="btn secondary" href="#hub-articles">Browse all ${list.length} guides</a></div></section>
    <section class="hub-section" aria-labelledby="hub-start"><h2 id="hub-start">Where to start</h2><p>${e(h.guide)}</p></section>
    <section class="hub-section" aria-labelledby="hub-articles"><div class="section-intro"><span class="eyebrow">All ${list.length} articles</span><h2 id="hub-articles">${e(h.name)} guides</h2><p>Browse the complete collection, with recently published or updated articles first.</p></div><div class="postsGrid hub-article-grid">${list.map(card).join("\n")}</div></section>
    <section class="hub-section" aria-labelledby="hub-tests"><h2 id="hub-tests">Related free self-reflection tests</h2><p>Use these educational tools to reflect on patterns and next steps, not to diagnose yourself or another person.</p><div class="hub-topic-nav">${h.tests.map(([s,label])=>`<a href="/tests/${s}/">${e(label)}</a>`).join("\n")}</div></section>
    <section class="hub-section" aria-labelledby="hub-more"><h2 id="hub-more">Explore more relationship topics</h2>${nav(h.slug)}<p><a href="/blog/">Browse or search all relationship guides</a></p></section>
    <p class="hub-editorial-note">Educational information only. Learn about our <a href="/methodology/">methodology</a> and <a href="/about/">editorial approach</a>.</p>
  </main>
  <footer id="siteFooter"><div class="wrap"><a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/privacy/">Privacy</a></div></footer>
</body>
</html>
`;
 }
 const topic=`<!-- BLOG_HUBS_START -->\n<section class="hub-section" aria-labelledby="blog-topics"><div class="section-intro"><span class="eyebrow">Explore by topic</span><h2 id="blog-topics">Relationship topics</h2><p>Open a topic directory to browse every related article, or use the search and topic filters above to refine the article list below.</p></div>${nav()}</section>\n<!-- BLOG_HUBS_END -->`;
 if(home.includes("<!-- BLOG_HUBS_START -->"))home=home.replace(/<!-- BLOG_HUBS_START -->[\s\S]*?<!-- BLOG_HUBS_END -->/,()=>topic);else{check(home.includes('<section class="blog-library">'),"Missing library");home=home.replace('<section class="blog-library">',()=>topic+'\n    <section class="blog-library">')}
 const latest=`<!-- BLOG_LATEST_START -->\n<div id="postsGrid" class="postsGrid" aria-live="polite">\n${sorted(posts).slice(0,12).map(card).join("\n")}\n</div>\n<!-- BLOG_LATEST_END -->`;
 if(home.includes("<!-- BLOG_LATEST_START -->"))home=home.replace(/<!-- BLOG_LATEST_START -->[\s\S]*?<!-- BLOG_LATEST_END -->/,()=>latest);else{check(home.includes('<div id="postsGrid" class="postsGrid" aria-live="polite"></div>'),"Missing grid");home=home.replace('<div id="postsGrid" class="postsGrid" aria-live="polite"></div>',()=>latest+'\n<noscript><p>Search and sorting require JavaScript. The topic pages above provide every article without JavaScript.</p></noscript>')}
 if(!home.includes('/assets/blog-hubs.css'))home=home.replace('</head>','  <link rel="stylesheet" href="/assets/blog-hubs.css">\n</head>');
 if(!home.includes('/assets/blog-hubs.js'))home=home.replace('<script defer src="/assets/blog-index.js"></script>','<script defer src="/assets/blog-hubs.js"></script>\n  <script defer src="/assets/blog-index.js"></script>');
 if(home.includes('<header id="siteHeader"></header>'))home=home.replace('<header id="siteHeader"></header>','<header id="siteHeader"><nav class="wrap" aria-label="Primary"><a href="/">relationship.sbs</a> · <a href="/blog/">Blog</a> · <a href="/tests/">Tests</a></nav></header>');
 home=home.replace('id="categorySelect" class="control" aria-label="Category"', 'id="categorySelect" class="control" aria-label="Filter by topic"').replace('<option value="">All categories</option>', '<option value="">All topics</option>');
 files["blog/index.html"]=home;
 files["assets/blog-hubs.js"]="// Generated by scripts/generate_blog_hubs.mjs; edit seo/blog-hubs.json.\nwindow.BLOG_HUBS = "+json(config.hubs.map(({slug,name,articles})=>({slug,name,articles})))+";\nwindow.BLOG_HUB_COVERS = "+json(Object.fromEntries(corrected.map(s=>[s,fallback])))+";\n";
 return {files,posts,corrected};
}
const mode=process.argv[2];
if(!["--write","--check"].includes(mode)||process.argv.length!==3)throw Error("Usage: node scripts/generate_blog_hubs.mjs --write|--check");
const read=p=>fs.readFileSync(path.join(ROOT,p),"utf8"),exists=p=>fs.existsSync(path.join(ROOT,p));
const config=JSON.parse(read("seo/blog-hubs.json"));
const result=generate(config,read("assets/blog-data.js"),read("blog/index.html"),exists);
const expected=new Set([...result.posts.map(p=>p.slug),...config.hubs.map(h=>h.slug)]);
for(const item of fs.readdirSync(path.join(ROOT,"blog"),{withFileTypes:true}))if(item.isDirectory()&&exists("blog/"+item.name+"/index.html")&&!expected.has(item.name))throw Error("Unregistered blog route: "+item.name);
const stale=[];
for(const [file,content] of Object.entries(result.files)){
 if(mode==="--write"){fs.mkdirSync(path.dirname(path.join(ROOT,file)),{recursive:true});if(!exists(file)||read(file)!==content)fs.writeFileSync(path.join(ROOT,file),content);}
 else if(!exists(file)||read(file)!==content)stale.push(file);
}
if(stale.length)throw Error("Stale blog output; run --write: "+stale.join(", "));
console.log("Blog hubs: "+config.hubs.length+" hubs, "+result.posts.length+" uniquely assigned articles; "+result.corrected.length+" missing legacy covers use fallback; "+mode+" passed.");
