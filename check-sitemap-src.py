#!/usr/bin/env python3
"""Cross-check the sitemap sources against the rendered sitemap.

Nothing here is a snapshot of a previous build. Every expectation is derived at
run time from the three source files that define the URL set:

  app/sitemap.tsx          CANONICAL_ROUTES + the master route assembly
  lib/masters-data.ts      DYNAMIC_MASTER_SLUGS (asserted non-empty)
  lib/legacy-redirects.ts  routes that redirect, which must never be listed

What is asserted:

1. DYNAMIC_MASTER_SLUGS is a real input. An empty list is a failure, not a
   sitemap that quietly loses its master pages.
2. The master assembly still targets /programs/masters/<slug>. If the prefix is
   emptied, masters would be published at root level; that fails here.
3. Consistency — no duplicate <loc>, no route LEGACY_REDIRECTS serves as a
   redirect, every declared route served, every served route declared, and every
   master URL present.
4. The sitemap stays clean — no <lastmod>. Dates came from a committed manifest
   that only re-expressed git history; the sitemap is a URL list, and a frozen
   copy of the build output is exactly what this file refuses to check against.

Adding or removing a page needs no edit here: change the source, and the
expected set moves with it.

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
MASTER_PREFIX = "/programs/masters"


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
    if not canonical:
        print("FAIL no CANONICAL_ROUTES found in app/sitemap.tsx")
        return 1

    prefix_match = re.search(r'const MASTER_ROUTE_PREFIX = "([^"]*)"', sitemap_src)
    prefix = prefix_match.group(1) if prefix_match else ""
    if prefix.rstrip("/") != MASTER_PREFIX:
        print(
            f'FAIL MASTER_ROUTE_PREFIX is {prefix!r}, expected "{MASTER_PREFIX}" — '
            "master pages would be published outside /programs/masters"
        )
        return 1

    masters = re.findall(
        r'"([^"]+)"',
        block_after((repo / MASTERS_SRC).read_text(encoding="utf-8"), "DYNAMIC_MASTER_SLUGS"),
    )
    if not masters:
        print(
            "FAIL DYNAMIC_MASTER_SLUGS is empty in lib/masters-data.ts — the sitemap "
            "would silently publish zero master pages. Fill the list or remove the "
            "assembly deliberately."
        )
        return 1

    legacy = set(
        re.findall(r'^\s*"([^"]+)"\s*:', (repo / LEGACY_SRC).read_text(encoding="utf-8"), re.M)
    )

    declared = [route for route in canonical if route != "/" and route in legacy]
    listed = {route for route in canonical if route not in legacy}
    master_urls = {f"{MASTER_PREFIX}/{slug}" for slug in masters}
    expected = listed | master_urls

    locs, text = read_build(repo)
    served = set(locs)

    problems: list[str] = []

    duplicates = sorted({path for path in locs if locs.count(path) > 1})
    if duplicates:
        problems.append(f"duplicate <loc>: {duplicates}")

    if declared:
        problems.append(f"redirected routes listed in CANONICAL_ROUTES: {sorted(declared)}")

    redirected = sorted(served & legacy)
    if redirected:
        problems.append(f"redirected routes listed in the sitemap: {redirected}")

    missing = sorted(expected - served)
    if missing:
        problems.append(f"declared routes not served by the build: {missing}")

    unexpected = sorted(served - expected)
    if unexpected:
        problems.append(f"served routes that no source declares: {unexpected}")

    absent_masters = sorted(master_urls - served)
    if absent_masters:
        problems.append(
            f"{len(absent_masters)} of {len(master_urls)} master pages missing from the "
            f"sitemap: {absent_masters}"
        )

    lastmod_tags = re.findall(r"<lastmod[^>]*>", text)
    if lastmod_tags:
        problems.append(
            f"the sitemap must stay a plain URL list, found {len(lastmod_tags)} <lastmod> tag(s)"
        )

    campus_life = {route for route in listed if route.startswith("/campus-life/")}
    print(
        f"loc {len(locs)} unique {len(served)} lastmod {len(lastmod_tags)} | "
        f"canonical {len(listed)} ({len(campus_life)} campus-life) | "
        f"masters {len(master_urls & served)}/{len(master_urls)} | legacy redirected {len(legacy)}"
    )

    if problems:
        for problem in problems:
            print(f"FAIL {problem}")
        return 1
    print(f"OK {len(locs)} URLs, sources and build agree")
    return 0


if __name__ == "__main__":
    if len(sys.argv) > 1:
        print("usage: python3 check-sitemap-src.py", file=sys.stderr)
        sys.exit(2)
    sys.exit(main())
