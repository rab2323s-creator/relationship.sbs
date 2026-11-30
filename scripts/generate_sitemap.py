#!/usr/bin/env python3
"""Generate sitemap.xml from indexable static HTML pages.

Rules:
- Indexable non-result index.html pages are discovered automatically.
- All quiz result pages are always excluded from the sitemap.
- <lastmod> reflects the latest substantive page revision, not generated topic navigation.
- Generated blog directories omit lastmod rather than publishing a stale date.
- changefreq/priority are intentionally omitted because Google ignores them.
"""

from __future__ import annotations

import argparse
import json
import html
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse
from generate_topic_links import Document, SCHEMA, crumb_candidates, decode, is_crumb, remove_related

ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "https://relationship.sbs"
SITEMAP = ROOT / "sitemap.xml"

ROBOTS_RE = re.compile(
    r'<meta\b[^>]*\bname=["\']robots["\'][^>]*\bcontent=["\']([^"\']*)["\']',
    re.I,
)
CANONICAL_RE = re.compile(
    r'<link\b[^>]*\brel=["\']canonical["\'][^>]*\bhref=["\']([^"\']+)["\']',
    re.I,
)


def route_for(path: Path) -> str | None:
    rel = path.relative_to(ROOT).as_posix()
    if rel == "index.html":
        return "/"
    if not rel.endswith("/index.html"):
        return None
    return "/" + rel[: -len("index.html")]


def meta_robots(content: str) -> str:
    match = ROBOTS_RE.search(content)
    return match.group(1).lower() if match else ""


def canonical(content: str) -> str | None:
    match = CANONICAL_RE.search(content)
    return html.unescape(match.group(1)).strip() if match else None


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True, encoding="utf-8")


def editorial_fingerprint(source: str) -> tuple[str, str]:
    """Ignore generated navigation, its stylesheet and breadcrumb data.
    Preserve other markup, metadata, scripts and structured-data values.
    """
    source = remove_related(source)
    doc = Document(source)
    ranges = [(n.start, n.end) for n in crumb_candidates(doc)]
    ranges += [(n.start, n.end) for n in doc.nodes
               if n.tag == "link" and n.attrs.get("href") == "/assets/topic-links.css" and n.end is not None]
    for start, end in sorted(ranges, reverse=True):
        source = source[:start] + source[end:]

    def without_breadcrumb(obj):
        if isinstance(obj, list):
            return [without_breadcrumb(x) for x in obj
                    if not (isinstance(x, dict) and is_crumb(x))]
        if isinstance(obj, dict):
            return {k: without_breadcrumb(v) for k, v in obj.items()}
        return obj

    data = []
    def extract(match):
        value = decode(match[2])
        if not (isinstance(value, dict) and is_crumb(value)):
            filtered = without_breadcrumb(value)
            if filtered:
                data.append(filtered)
        return ""
    source = SCHEMA.sub(extract, source)
    source = re.sub(r">\s+<", "><", source).strip()
    return source, json.dumps(data, sort_keys=True, ensure_ascii=False)


def has_generated_navigation(source: str) -> bool:
    return "data-topic-breadcrumb" in source or "<!-- TOPIC_LINKS_START -->" in source


def git_lastmod(path: Path) -> str:
    rel = path.relative_to(ROOT).as_posix()
    history = [line.split("\t", 1) for line in git("log", "--format=%H%x09%cs", "--", rel).splitlines() if line]
    if not history:
        raise SystemExit(f"Could not determine lastmod from Git history: {rel}")
    if not (rel.startswith("blog/") or rel.startswith("tests/")):
        return history[0][1]
    newest = git("show", f"{history[0][0]}:{rel}")
    if not has_generated_navigation(newest):
        return history[0][1]
    previous = editorial_fingerprint(newest)
    for i, (sha, date) in enumerate(history[1:], 1):
        try:
            raw = git("show", f"{sha}:{rel}")
            older = editorial_fingerprint(raw)
        except (subprocess.CalledProcessError, ValueError):
            return history[i-1][1]
        if older != previous:
            return history[i-1][1]
        if not has_generated_navigation(raw):
            return date
    return history[-1][1]


def discover() -> list[tuple[str, Path]]:
    pages: list[tuple[str, Path]] = []

    for path in sorted(ROOT.rglob("index.html")):
        route = route_for(path)
        if route is None:
            continue

        if "/results/" in route:
            continue

        content = path.read_text(encoding="utf-8")
        robots = meta_robots(content)
        if "noindex" in {token.strip() for token in robots.split(",")}:
            continue

        canon = canonical(content)
        expected = BASE_URL + route
        if canon != expected:
            raise SystemExit(
                f"Canonical mismatch in {path.relative_to(ROOT)}: "
                f"expected {expected!r}, found {canon!r}"
            )

        pages.append((route, path))

    pages.sort(key=lambda item: (item[0] != "/", item[0]))
    return pages


def render() -> str:
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for route, path in discover():
        lines.extend(["  <url>", f"    <loc>{html.escape(BASE_URL + route)}</loc>"])
        generated_blog = route == "/blog/" or 'data-blog-hub="' in path.read_text(encoding="utf-8")[:300]
        if not generated_blog:
            lines.append(f"    <lastmod>{git_lastmod(path)}</lastmod>")
        lines.append("  </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args = parser.parse_args()

    generated = render()

    if args.write:
        SITEMAP.write_text(generated, encoding="utf-8")
        print(f"Wrote {SITEMAP.relative_to(ROOT)}")
        return 0

    current = SITEMAP.read_text(encoding="utf-8")
    if current != generated:
        print(
            "sitemap.xml is not synchronized. Run: "
            "python scripts/generate_sitemap.py --write",
            file=sys.stderr,
        )
        return 1
    print("sitemap.xml is synchronized.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
