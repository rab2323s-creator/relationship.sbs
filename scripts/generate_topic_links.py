#!/usr/bin/env python3
"""Materialize editorial topic breadcrumbs and links without changing article bodies.
Uses only public site metadata and Python's standard library. No network or SEO API.
"""
from __future__ import annotations
import argparse
import html
import json
import re
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://relationship.sbs"
CSS = "/assets/topic-links.css"
RELATED = re.compile(r'\n?<!-- TOPIC_LINKS_START -->[\s\S]*?<!-- TOPIC_LINKS_END -->\n?')
SCHEMA = re.compile(r'(<script\b[^>]*\btype=["\']application/ld\+json["\'][^>]*>)([\s\S]*?)(</script\s*>)', re.I)
VOID = set("area base br col embed hr img input link meta param source track wbr".split())

def read(path):
    return (ROOT / path).read_text(encoding="utf-8")

def esc(s):
    return html.escape(str(s), quote=True)

def text(s):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", s)).split())

def url(kind, slug):
    return f"/{kind}/{slug}/"

def file_for(route):
    return ROOT / route.strip("/") / "index.html"

def require(ok, message):
    if not ok:
        raise ValueError(message)

class Node:
    def __init__(self, tag, attrs, start, opening_end, parent):
        self.tag, self.attrs, self.start, self.opening_end, self.parent = tag, dict(attrs), start, opening_end, parent
        self.end_start = self.end = None
    def inside(self, node):
        return node.start <= self.start < (node.end or 0)

class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.offsets = [0]
        for m in re.finditer("\n", source):
            self.offsets.append(m.end())
        self.stack, self.nodes = [], []
        self.feed(source)
        self.close()
    def pos(self):
        line, col = self.getpos()
        return self.offsets[line - 1] + col
    def handle_starttag(self, tag, attrs):
        start = self.pos()
        node = Node(tag, attrs, start, start + len(self.get_starttag_text()), self.stack[-1] if self.stack else None)
        self.nodes.append(node)
        if tag in VOID:
            node.end_start = node.end = node.opening_end
        else:
            self.stack.append(node)
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            node = self.stack.pop()
            node.end_start = node.end = node.opening_end
    def handle_endtag(self, tag):
        start = self.pos()
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i].tag == tag:
                n = self.stack[i]
                n.end_start = start
                n.end = self.source.index(">", start) + 1
                del self.stack[i:]
                return
    def find(self, tag):
        return [n for n in self.nodes if n.tag == tag and n.end is not None]
    def links(self):
        routes = set()
        for n in self.nodes:
            if n.tag != "a":
                continue
            h = n.attrs.get("href") or ""
            try:
                u = urlsplit(h)
            except ValueError:
                continue
            if (not u.netloc and h.startswith("/") and not h.startswith("//")) or u.netloc == "relationship.sbs":
                routes.add(u.path.rstrip("/") + "/")
        return routes
    def raw(self, n):
        return self.source[n.opening_end:n.end_start]

def walk(obj):
    if isinstance(obj, dict):
        yield obj
        for v in obj.values():
            yield from walk(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from walk(v)

def decode(raw):
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return json.loads(html.unescape(raw))

def is_crumb(obj):
    t = obj.get("@type", [])
    return t == "BreadcrumbList" or isinstance(t, list) and "BreadcrumbList" in t

def crumb_nodes(source):
    return [n for m in SCHEMA.finditer(source) for n in walk(decode(m[2])) if is_crumb(n)]

def short_name(old, fallback):
    if old:
        items = old[0].get("itemListElement", [])
        if items:
            last = items[-1]
            name = last.get("name") or (last.get("item", {}).get("name") if isinstance(last.get("item"), dict) else None)
            if isinstance(name, str) and name.strip():
                return " ".join(name.split())
    return fallback

def safe_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("&", r"\u0026").replace("<", r"\u003c").replace(">", r"\u003e")

def schema_for(entries):
    return [{"@type": "ListItem", "position": i, "name": label, "item": BASE + route} for i, (route, label) in enumerate(entries, 1)]

def update_schema(source, entries, route):
    desired = schema_for(entries)
    old = crumb_nodes(source)
    require(len(old) <= 1, f"Multiple existing BreadcrumbLists: {route}")
    if old:
        def update(m):
            data = decode(m[2])
            nodes = [n for n in walk(data) if is_crumb(n)]
            if not nodes or nodes[0].get("itemListElement") == desired:
                return m[0]
            nodes[0]["itemListElement"] = desired
            return m[1] + safe_json(data) + m[3]
        return SCHEMA.sub(update, source)
    data = {"@context": "https://schema.org", "@type": "BreadcrumbList", "@id": BASE + route + "#breadcrumbs", "itemListElement": desired}
    marker = '<script type="application/ld+json" data-topic-breadcrumb-schema>' + safe_json(data) + "</script>\n"
    head = re.search(r"</head\s*>", source, re.I)
    require(head, f"No head: {route}")
    return source[:head.start()] + marker + source[head.start():]

def crumb_candidates(doc):
    out = []
    for n in doc.nodes:
        if n.tag not in ("nav", "div", "ol", "ul") or n.end is None:
            continue
        label = (n.attrs.get("aria-label") or "").lower()
        classes = (n.attrs.get("class") or "").lower().split()
        if label in ("breadcrumb", "breadcrumbs") or any(c in ("crumbs", "breadcrumb", "breadcrumbs", "article-breadcrumb") or c.endswith("-breadcrumb") for c in classes) or "data-topic-breadcrumb" in n.attrs:
            raw = doc.raw(n)
            if re.search(r'href\s*=\s*["\'](?:https://relationship\.sbs)?/blog/?["\']', raw, re.I):
                out.append(n)
    # A nested ol within an existing nav is not a second breadcrumb.
    return [n for n in out if not any(n is not p and n.inside(p) for p in out)]

def add_crumb(source, entries, route):
    doc = Document(source)
    candidates = crumb_candidates(doc)
    require(len(candidates) <= 1, f"Ambiguous visible breadcrumb: {route}")
    old = candidates[0] if candidates else None
    cls = (old.attrs.get("class") or "") if old else ""
    classes = " ".join(dict.fromkeys((cls + " topic-path").split()))
    body = '<span class="topic-path-separator" aria-hidden="true">/</span>'.join(
        f'<a href="{esc(path)}">{esc(label)}</a>' if i < len(entries)-1 else f'<span aria-current="page">{esc(label)}</span>'
        for i, (path, label) in enumerate(entries))
    nav = f'<nav class="{esc(classes)}" aria-label="Breadcrumb" data-topic-breadcrumb>{body}</nav>'
    if old:
        return source[:old.start] + nav + source[old.end:]
    h1 = doc.find("h1")
    require(len(h1) == 1, f"No unique H1: {route}")
    return source[:h1[0].start] + nav + "\n" + source[h1[0].start:]

def with_css(source):
    if re.search(r'href=["\']' + re.escape(CSS) + r'["\']', source):
        return source
    head = re.search(r"</head\s*>", source, re.I)
    require(head, "Missing head")
    return source[:head.start()] + f'<link rel="stylesheet" href="{CSS}">\n' + source[head.start():]

def remove_related(source):
    return RELATED.sub("", source)

def related_block(source, links, label):
    existing = Document(source).links()
    new = []
    for target, name in links:
        if target not in existing:
            new.append((target, name))
            existing.add(target)
    if not new:
        return source
    block = "\n<!-- TOPIC_LINKS_START -->\n" + '<section class="topic-related" aria-label="' + esc(label) + '"><h2>' + esc(label) + '</h2><ul>' + "".join(f'<li><a href="{esc(route)}">{esc(name)}</a></li>' for route, name in new) + "</ul></section>\n<!-- TOPIC_LINKS_END -->\n"
    doc = Document(source)
    h1 = doc.find("h1")
    require(len(h1) == 1, "Expected a unique page heading")
    # Legacy templates do not always use a closed main element. Prefer
    # the editorial column, then the innermost main enclosing the heading.
    articles = [a for a in doc.find("article") if h1[0].inside(a)]
    content = [a for a in doc.find("div") if h1[0].inside(a) and "article-content" in (a.attrs.get("class") or "").split()]
    mains = [a for a in doc.find("main") if h1[0].inside(a)]
    footers = [n for n in doc.nodes if n.attrs.get("id") == "siteFooter" and n.start > h1[0].start]
    require(len(footers) <= 1, "Ambiguous site footer")
    footer = footers[0] if footers else None
    if content or articles or mains:
        target = (content or articles or mains)[-1]
        point = min(target.end_start, footer.start) if footer else target.end_start
    else:
        # Legacy pages without a closed editorial container use the global footer.
        require(footer, "No safe editorial insertion point")
        point = footer.start
        block = '<div class="wrap">' + block + '</div>'
        # Keep the wrapper inside the generated markers for idempotence.
        block = block.replace('<div class="wrap">\n<!-- TOPIC_LINKS_START -->\n', '\n<!-- TOPIC_LINKS_START -->\n<div class="wrap">').replace('\n<!-- TOPIC_LINKS_END -->\n</div>', '</div>\n<!-- TOPIC_LINKS_END -->\n')
    require(not any(n.tag in ("form", "script", "style", "template", "footer") and n.start < point < (n.end or len(source)) for n in doc.nodes), "Unsafe editorial insertion point")
    return source[:point] + block + source[point:]

def validate_original(before, after, route, breadcrumb=False):
    old, new = Document(before), Document(after)
    for tag in ("title", "h1"):
        require([old.raw(n) for n in old.find(tag)] == [new.raw(n) for n in new.find(tag)], f"Changed {tag}: {route}")
    for selector in ("canonical",):
        a = [n.attrs.get("href") for n in old.nodes if n.tag == "link" and n.attrs.get("rel") == selector]
        b = [n.attrs.get("href") for n in new.nodes if n.tag == "link" and n.attrs.get("rel") == selector]
        require(a == b == [BASE + route], f"Canonical changed: {route}")
    require([n.attrs for n in old.nodes if n.tag == "meta" and n.attrs.get("name") in ("robots", "description")] ==
            [n.attrs for n in new.nodes if n.tag == "meta" and n.attrs.get("name") in ("robots", "description")], f"Metadata changed: {route}")
    require(old.links() <= new.links(), f"Existing internal link removed: {route}")
    # All structured data other than the breadcrumb itself must remain equivalent.
    def other_data(s):
        def remove(obj):
            if isinstance(obj, list):
                return [remove(x) for x in obj if not (isinstance(x, dict) and is_crumb(x))]
            if isinstance(obj, dict):
                return {k: remove(v) for k, v in obj.items()}
            return obj
        return [remove(x) for m in SCHEMA.finditer(s) if not (isinstance(x := decode(m[2]), dict) and is_crumb(x))]
    require(other_data(before) == other_data(after), f"Non-breadcrumb structured data changed: {route}")
    if breadcrumb:
        nodes = crumb_nodes(after)
        require(len(nodes) == 1, f"Wrong schema count: {route}")
        crumbs = nodes[0]["itemListElement"]
        require(len(crumbs) == 4 and [x["position"] for x in crumbs] == [1, 2, 3, 4], f"Wrong crumb positions: {route}")
        navs = [n for n in new.nodes if "data-topic-breadcrumb" in n.attrs]
        require(len(navs) == 1, f"Wrong visible crumb count: {route}")
        inside = [n for n in new.nodes if n.tag == "a" and n.inside(navs[0])]
        require([(BASE+n.attrs["href"], text(new.raw(n))) for n in inside] == [(x["item"],x["name"]) for x in crumbs[:-1]], f"Visible/schema mismatch: {route}")
        current = [n for n in new.nodes if n.inside(navs[0]) and n.attrs.get("aria-current") == "page"]
        require(len(current) == 1 and text(new.raw(current[0])) == crumbs[-1]["name"] and crumbs[-1]["item"] == BASE+route, f"Wrong current crumb: {route}")
    generated = [n for n in new.nodes if n.tag == "section" and "topic-related" in (n.attrs.get("class") or "").split()]
    footers = [n for n in new.nodes if n.attrs.get("id") == "siteFooter"]
    require(len(generated) <= 1, f"Duplicate related section: {route}")
    if generated and footers:
        require(generated[0].end is not None and generated[0].end <= footers[0].start, f"Related links after footer: {route}")
    for href in new.links() - old.links():
        require(file_for(href).is_file(), f"Missing generated target: {route} -> {href}")

def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()
    hubs = json.loads(read("seo/blog-hubs.json"))["hubs"]
    groups = json.loads(read("seo/topic-link-groups.json"))["groups"]
    hub_by = {}
    group_by = {}
    for h in hubs:
        require(file_for(url("blog", h["slug"])).is_file(), f"Missing hub {h['slug']}")
        for slug in h["articles"]:
            require(slug not in hub_by, f"Duplicate hub article {slug}")
            hub_by[slug] = h
    for g in groups:
        for slug in g["articles"]:
            require(slug in hub_by and slug not in group_by, f"Invalid or duplicate group article {slug}")
            group_by[slug] = g
        require(len({hub_by[s]["slug"] for s in g["articles"]}) == 1, f"Cross-hub group {g['name']}")
    require(set(hub_by) == set(group_by), f"Update editorial groups for: {sorted(set(hub_by)-set(group_by))}")
    registry = read("assets/tests-index.js")
    tests = json.loads(re.search(r"window\.TEST_INDEX\s*=\s*(\[[\s\S]*\])\s*;", registry)[1])
    test_by = {t["slug"]: t for t in tests}
    require(len(test_by) == len(tests), "Duplicate test registry")
    article_titles = {}
    originals = {}
    existing = {}
    for slug in hub_by:
        route = url("blog", slug)
        before = file_for(route).read_text(encoding="utf-8")
        doc = Document(before)
        h1 = doc.find("h1")
        require(len(h1) == 1, f"Bad article H1 {slug}")
        originals[slug] = before
        article_titles[slug] = short_name(crumb_nodes(before), text(doc.raw(h1[0])))
        existing[slug] = Document(remove_related(before)).links()
    direct = defaultdict(list)
    test_hubs = defaultdict(dict)
    for slug,t in test_by.items():
        guide = re.fullmatch(r"/blog/([a-z0-9-]+)/", t.get("guide") or "")
        if guide and guide[1] in hub_by:
            direct[guide[1]].append(slug)
            h = hub_by[guide[1]]
            test_hubs[slug][h["slug"]] = h
    for h in hubs:
        for slug,_ in h["tests"]:
            require(slug in test_by, f"Missing test {slug}")
            test_hubs[slug][h["slug"]] = h
    for g in groups:
        for slug in g["tests"]:
            require(slug in test_by, f"Unknown group test {slug}")
            h = hub_by[g["articles"][0]]
            test_hubs[slug][h["slug"]] = h
    def test_title(slug):
        return test_by[slug]["title"].split(" | ")[0]
    changes = {}
    article_added = 0
    test_added = 0
    for slug,h in hub_by.items():
        route = url("blog",slug)
        before = originals[slug]
        clean = remove_related(before)
        entries = [("/", "Home"), ("/blog/", "Blog"), (url("blog", h["slug"]), h["name"]), (route, article_titles[slug])]
        out = add_crumb(clean, entries, route)
        out = update_schema(out, entries, route)
        out = with_css(out)
        group = group_by[slug]
        # Select missing peer links only within the human-curated narrow subject.
        peers = [p for p in group["articles"] if p != slug and url("blog",p) not in existing[slug]]
        # Prefer reciprocal edges when a related article already links to this one.
        peers.sort(key=lambda p: (route not in existing[p], p))
        # Keep link blocks small; existing contextual links are preserved.
        peer_links = [(url("blog",p),article_titles[p]) for p in peers[:2]]
        quiz_ids = list(dict.fromkeys(direct[slug] + group["tests"]))
        quiz_ids = [s for s in quiz_ids if url("tests",s) not in existing[slug]][:1]
        links = peer_links + [(url("tests",s),test_title(s)) for s in quiz_ids]
        try:
            out = related_block(out, links, "Related guides and self-reflection")
        except ValueError as exc:
            raise ValueError(f"{route}: {exc}") from exc
        validate_original(clean, out, route, True)
        if out != before:
            changes[file_for(route)] = out
        article_added += len(Document(out).links() - Document(clean).links())
    for slug, related_hubs in test_hubs.items():
        route = url("tests",slug)
        before = file_for(route).read_text(encoding="utf-8")
        clean = remove_related(before)
        t = test_by[slug]
        links = [(url("blog",h["slug"]),h["name"]+" guides") for h in related_hubs.values()]
        guide = t.get("guide") or ""
        m = re.fullmatch(r"/blog/([a-z0-9-]+)/",guide)
        if m and m[1] in article_titles:
            links.insert(0,(guide,article_titles[m[1]]))
        try:
            out = related_block(clean,links,"Explore related relationship guides")
        except ValueError as exc:
            raise ValueError(f"{route}: {exc}") from exc
        if out != clean:
            out = with_css(out)
        validate_original(clean,out,route)
        if out != before:
            changes[file_for(route)] = out
        test_added += len(Document(out).links() - Document(clean).links())
    if args.check:
        require(not changes, f"Stale generated links in {len(changes)} files; run scripts/generate_topic_links.py --write")
    else:
        for path, content in changes.items():
            path.write_text(content,encoding="utf-8")
    print(f"Topic links: {len(hub_by)} article breadcrumbs, {len(test_hubs)} eligible tests, {article_added} added article routes, {test_added} added test routes; {len(changes)} files changed.")

if __name__ == "__main__":
    main()
