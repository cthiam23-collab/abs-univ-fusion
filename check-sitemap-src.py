#!/usr/bin/env python3
"""Cross-check the sitemap sources against the rendered sitemap.

Two things are asserted:

1. Consistency — no duplicate <loc>, no route that LEGACY_REDIRECTS serves as a
   redirect, every canonical route the source declares is served, and every
   served <loc> is declared by a source.
2. The published contract — 127 URLs, made of 110 editorial routes, 4
   campus-life routes and 13 master pages under /programs/masters/<slug>, with
   no <lastmod> at all. These numbers are the contract, not a copy of the last
   build: if the route set changes, the sitemap and this block move together.

The repository is resolved from this file's location and the working directory,
so the script runs from the site checkout or from the parent operations root,
from any CWD, with no relative path assumptions.

stdlib only. Exit codes: 0 consistent, 1 mismatch, 2 usage.
"""
import re
import sys
from pathlib import Path

SITEMAP_SRC = Path("app") / "sitemap.tsx"
LEGACY_SRC = Path("lib") / "legacy-redirects.ts"
MASTERS_SRC = Path("lib") / "masters-data.ts"
BUILD_BODIES = (
    Path(".next") / "standalone" / ".next" / "server" / "app" / "sitemap.xml.body",
    Path(".next") / "server" / "app" / "sitemap.xml.body",
)
MASTER_PREFIX = "/programs/masters/"

# Contrat de publication : 110 routes éditoriales + 4 pages campus-life + 13
# masters = 127 URL, et aucun <lastmod> (les dates venaient de l'heure de clone
# Coolify, pas du contenu, et ont été retirées du sitemap).
#
# EXPECTED_CANONICAL compte les routes éditoriales hors campus-life ; les pages
# campus-life sont comptées à part. /campus-life/dining et /campus-life/housing
# sont arrivées le 2026-12-08 (les anciennes URL /dining et /housing y mènent),
# d'où 2 -> 4 ici sans toucher au total éditorial.
# Le pack SAP ajoute 6 routes le 2026-12-15 (/programs/sap + les 5 modules), d'où
# 104 -> 110 routes éditoriales.
EXPECTED_TOTAL = 127
EXPECTED_CANONICAL = 110
EXPECTED_CAMPUS_LIFE = 4
EXPECTED_MASTERS = 13
EXPECTED_LASTMOD = 0


def find_repo() -> Path:
    """The abs-univ-fusion checkout, wherever this script is run from."""
    here = Path(__file__).resolve().parent
    cwd = Path.cwd().resolve()
    for probe in (here, here / "abs-univ-fusion", here.parent, cwd, cwd / "abs-univ-fusion"):
        if (probe / SITEMAP_SRC).is_file():
            return probe
    raise SystemExit(f"cannot find app/sitemap.tsx next to {here}")


def block_after(src: str, marker: str) -> str:
    """The first [...] literal following `marker`."""
    idx = src.find(marker)
    if idx < 0:
        return ""
    start = src.find("[", idx)
    if start < 0:
        return ""
    depth = 0
    for pos in range(start, len(src)):
        char = src[pos]
        if char == "[":
            depth += 1
        elif char == "]":
            depth -= 1
            if depth == 0:
                return src[start : pos + 1]
    return ""


def read_build(repo: Path) -> tuple[list[str], str]:
    """Paths and raw text of the rendered sitemap."""
    for rel in BUILD_BODIES:
        body = repo / rel
        if body.is_file():
            text = body.read_text(encoding="utf-8", errors="replace")
            paths = []
            for url in re.findall(r"<loc>([^<]+)</loc>", text):
                path = re.sub(r"^[a-zA-Z][a-zA-Z0-9+.-]*://[^/]+", "", url.strip())
                paths.append(path or "/")
            if paths:
                return paths, text
    raise SystemExit(
        "no rendered sitemap body — run `pnpm build` first (looked for "
        + ", ".join(str(repo / rel) for rel in BUILD_BODIES)
        + ")"
    )


def main() -> int:
    repo = find_repo()
    sitemap_src = (repo / SITEMAP_SRC).read_text(encoding="utf-8")
    canonical = re.findall(r'"([^"]+)"', block_after(sitemap_src, "const CANONICAL_ROUTES ="))

    legacy_src = (repo / LEGACY_SRC).read_text(encoding="utf-8")
    legacy = set(re.findall(r'^\s*"([^"]+)"\s*:', legacy_src, re.M))

    masters = re.findall(
        r'"([^"]+)"', block_after((repo / MASTERS_SRC).read_text(encoding="utf-8"), "DYNAMIC_MASTER_SLUGS")
    )

    locs, text = read_build(repo)
    served = set(locs)
    listed = {route for route in canonical if route not in legacy}
    master_urls = {MASTER_PREFIX + slug for slug in masters}
    served_masters = served & master_urls
    campus_life = {route for route in listed if route.startswith("/campus-life/")}
    editorial = listed - campus_life
    lastmod_tags = re.findall(r"<lastmod[^>]*>", text)

    problems: list[str] = []

    duplicates = sorted({path for path in locs if locs.count(path) > 1})
    if duplicates:
        problems.append(f"duplicate <loc>: {duplicates}")

    redirected = sorted(served & legacy)
    if redirected:
        problems.append(f"redirected routes listed in the sitemap: {redirected}")

    missing = sorted(listed - served)
    if missing:
        problems.append(f"declared canonical routes not served by the build: {missing}")

    unexpected = sorted(served - listed - master_urls)
    if unexpected:
        problems.append(f"served routes that no source declares: {unexpected}")

    if len(locs) != EXPECTED_TOTAL:
        problems.append(f"expected {EXPECTED_TOTAL} <loc>, emitted {len(locs)}")
    if EXPECTED_TOTAL != EXPECTED_CANONICAL + EXPECTED_CAMPUS_LIFE + EXPECTED_MASTERS:
        problems.append(
            f"contract is inconsistent: {EXPECTED_CANONICAL} + {EXPECTED_CAMPUS_LIFE} + "
            f"{EXPECTED_MASTERS} != {EXPECTED_TOTAL}"
        )
    if len(editorial) != EXPECTED_CANONICAL:
        problems.append(
            f"expected {EXPECTED_CANONICAL} canonical routes (hors campus-life), got {len(editorial)}"
        )
    if len(campus_life) != EXPECTED_CAMPUS_LIFE:
        problems.append(
            f"expected {EXPECTED_CAMPUS_LIFE} campus-life routes, got {sorted(campus_life)}"
        )
    if len(served_masters) != EXPECTED_MASTERS:
        absent = sorted(master_urls - served)
        problems.append(
            f"expected {EXPECTED_MASTERS} master pages served, got {len(served_masters)}"
            + (f"; missing {absent}" if absent else "")
        )
    if len(lastmod_tags) != EXPECTED_LASTMOD:
        problems.append(
            f"expected {EXPECTED_LASTMOD} <lastmod> tags, found {len(lastmod_tags)} "
            "(dates retirées : elles suivaient l'heure de clone, pas le contenu)"
        )

    print(
        f"loc {len(locs)} unique {len(served)} lastmod {len(lastmod_tags)} | "
        f"canonical {len(editorial)}+{len(campus_life)} campus-life | "
        f"masters {len(served_masters)}/{len(masters)} | legacy redirected {len(legacy)}"
    )

    if problems:
        for problem in problems:
            print(f"FAIL {problem}")
        return 1
    print(f"OK {EXPECTED_TOTAL} URLs, {EXPECTED_LASTMOD} lastmod, sources and build agree")
    return 0


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print("usage: python3 check-sitemap-src.py", file=sys.stderr)
        sys.exit(2)
    sys.exit(main())
