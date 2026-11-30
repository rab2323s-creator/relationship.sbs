#!/usr/bin/env python3
"""Regression checks for static navigation placement and sitemap date semantics."""
import json
import unittest
import xml.etree.ElementTree as ET
from generate_topic_links import Document, remove_related, related_block
from generate_sitemap import editorial_fingerprint, ROOT

class TopicPolish(unittest.TestCase):
    def test_footer_inside_main(self):
        original = '<html><body><main><h1>Title</h1><p>Text</p><footer id="siteFooter"></footer><script src="/assets/shared.js"></script></main></body></html>'
        new = related_block(original, [("/blog/", "Blog")], "Read next")
        self.assertLess(new.index("TOPIC_LINKS_START"), new.index('id="siteFooter"'))
        self.assertEqual(remove_related(new), original)
        self.assertEqual(related_block(new, [("/blog/", "Blog")], "Read next"), new)

    def test_navigation_only_fingerprint(self):
        original = '<html><head><script type="application/ld+json">{"@graph":[{"@type":"BlogPosting","headline":"Title"},{"@type":"BreadcrumbList","itemListElement":[]}]}</script></head><body><main><nav class="breadcrumb"><a href="/">Home</a><a href="/blog/">Blog</a></nav><h1>Title</h1><p>Text</p></main></body></html>'
        new = original.replace('<head>', '<head><link rel="stylesheet" href="/assets/topic-links.css">').replace('{"@type":"BreadcrumbList","itemListElement":[]}', '{"@type":"BreadcrumbList","itemListElement":[{"position":1}]}').replace('<nav class="breadcrumb">','<nav class="breadcrumb topic-path" data-topic-breadcrumb>')
        new = related_block(new,[("/tests/","Tests")],"Read next")
        self.assertEqual(editorial_fingerprint(original),editorial_fingerprint(new))
        self.assertNotEqual(editorial_fingerprint(new.replace("<p>Text</p>","<p>New text</p>")),editorial_fingerprint(new))
        self.assertNotEqual(editorial_fingerprint(new.replace('"headline":"Title"','"headline":"Updated"')),editorial_fingerprint(new))

    def test_all_generated_blocks_precede_footer(self):
        pages=list((ROOT/"blog").glob("*/index.html"))+list((ROOT/"tests").glob("*/index.html"))
        n=0
        for path in pages:
            html=path.read_text(encoding="utf-8")
            if "<!-- TOPIC_LINKS_START -->" not in html:
                continue
            doc=Document(html)
            blocks=[x for x in doc.nodes if x.tag=="section" and "topic-related" in (x.attrs.get("class") or "").split()]
            footer=[x for x in doc.nodes if x.attrs.get("id")=="siteFooter"]
            self.assertEqual(len(blocks),1,str(path))
            if footer:
                self.assertLessEqual(blocks[0].end,footer[0].start,str(path))
            n+=1
        self.assertGreater(n,0)

    def test_static_cards_and_sitemap(self):
        config=json.loads((ROOT/"seo/blog-hubs.json").read_text())["hubs"]
        for path,count in [(ROOT/"blog/index.html",12)]+[(ROOT/"blog"/h["slug"]/"index.html",len(h["articles"])) for h in config]:
            doc=Document(path.read_text(encoding="utf-8"))
            cards=[n for n in doc.nodes if n.tag=="article" and "hub-article-card" in (n.attrs.get("class") or "").split()]
            self.assertEqual(len(cards),count,str(path))
            for card in cards:
                bodies=[n for n in doc.nodes if n.tag=="div" and "post-body" in (n.attrs.get("class") or "").split() and n.inside(card)]
                self.assertEqual(len(bodies),1,str(path))
                self.assertTrue(any(n.tag=="h3" and n.inside(bodies[0]) for n in doc.nodes),str(path))
        ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
        entries=ET.parse(ROOT/"sitemap.xml").findall("s:url",ns)
        urls=[e.findtext("s:loc",namespaces=ns) for e in entries]
        self.assertEqual(len(urls),len(set(urls)))
        self.assertFalse(any("/results/" in u for u in urls))
        for h in config:
            route="https://relationship.sbs/blog/"+h["slug"]+"/"
            self.assertIn(route,urls)
            entry=entries[urls.index(route)]
            self.assertIsNone(entry.find("s:lastmod",ns))

if __name__=="__main__":
    unittest.main()
