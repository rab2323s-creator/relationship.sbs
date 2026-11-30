# SEO maintenance

## Quiz result indexing

Every page under `/tests/*/results/`, including result profiles and results hubs, must be `noindex,follow`. Results remain publicly accessible and usable, but must never be included in `sitemap.xml`.

The GitHub Actions SEO workflow automatically runs `scripts/noindex_result_pages.py --write` on every push to main, regenerates the sitemap, validates the policy, and commits the generated changes. A pull request checks that result pages have noindex. Never block result pages in robots.txt because crawlers need access to see the noindex directive.

The old `seo/indexable-result-paths.txt` allowlist has been retired.

## Commands

- `python scripts/noindex_result_pages.py --write` — apply noindex to every quiz result page.
- `python scripts/noindex_result_pages.py --check` — fail if any result page could be indexed.
- `python scripts/generate_sitemap.py --write` — include only indexable non-result routes.
- `python scripts/seo_audit.py` — check titles, canonicals, JSON-LD, links, noindex, and sitemap.

## Static blog topic hubs

Edit `seo/blog-hubs.json` to assign every new article to exactly one curated hub. Existing URLs and result-page policy are unchanged. Run `node scripts/generate_blog_hubs.mjs --write`, then `python scripts/generate_sitemap.py --write`, `node scripts/generate_blog_hubs.mjs --check` and `python scripts/seo_audit.py`. The generator updates static cards and navigation, not editorial copy or keyword strategy. Search, topic filtering and sorting combine client-side without navigating away. Separate topic links open full static directories. Legacy category URLs remain supported. No new pagination or tag URLs are published. Missing old cover images use an existing fallback. Directory lastmod is omitted to avoid stale Git dates. CI regenerates on main and checks committed output in PRs. No external API or paid dependency.

## Editorial topic links

`seo/topic-link-groups.json` contains narrow public subject groups, not search performance data. Every article is assigned to one group in its existing hub. When publishing a new article, update both hub and subject-group assignments and run `python scripts/generate_topic_links.py --write` after generating hubs. Verify with `python scripts/generate_topic_links.py --check` and `python scripts/seo_audit.py`. The generator preserves existing article URLs, metadata, quiz behavior and contextual links; it materializes one four-step breadcrumb with matching schema and adds only missing related links, using curated groups and the existing test registry. No external service or network is required.

## Navigation and sitemap regression safeguards

Generated related links must precede the global footer even when older pages place the footer inside main. Article cards use the existing post-body container in static and dynamic views. The sitemap generator compares committed page revisions, ignoring generated breadcrumb markup, the breadcrumb schema, related-link blocks and their stylesheet; actual editorial markup and other schema remain significant. Directory dates remain omitted. Result pages remain excluded. Use `python scripts/test_topic_polish.py` and `node scripts/test_topic_polish_browser.mjs` for focused regressions.
