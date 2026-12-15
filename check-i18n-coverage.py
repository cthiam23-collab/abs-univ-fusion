#!/usr/bin/env python3
"""Reconcile TRANSLATED_PATHS with the pages the locale trees actually contain.

Each of app/en, app/es, app/de, app/ar holds one static page per entry of
TRANSLATED_PATHS plus the dynamic /programs/masters/[slug] route, so the
expected file count is len(TRANSLATED_PATHS) + 1. This check proves that, and
names the exact path when it stops being true, instead of leaving a count to
be remembered.

A page translated in only some of the locale trees is listed in
TRANSLATED_PATHS_BY_LOCALE (and its dynamic route in
TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE) in lib/i18n.ts: today the SAP pack is
French + English only (/programs/sap and /programs/sap/<code> under app/en).
Those entries count as expected for that locale, and for no other.

stdlib only. Exit codes: 0 in sync, 1 drift, 2 usage error.
"""

from __future__ import annotations

import pathlib
import re
import sys

LOCALES = ("en", "es", "de", "ar")
DYNAMIC_MARKER = "["


def repo_root() -> pathlib.Path:
    here = pathlib.Path(__file__).resolve().parent
    for candidate in (here, pathlib.Path.cwd()):
        if (candidate / "lib" / "i18n.ts").is_file():
            return candidate
    sys.exit("usage: run from the repository root (lib/i18n.ts not found)")


def listed_paths(root: pathlib.Path) -> tuple[list[str], list[str]]:
    source = (root / "lib" / "i18n.ts").read_text(encoding="utf-8")
    try:
        static_block = source.split("TRANSLATED_PATHS: readonly string[] = [", 1)[1].split("]", 1)[0]
    except IndexError:
        sys.exit("usage: TRANSLATED_PATHS not found in lib/i18n.ts")
    static = re.findall(r'"([^"]+)"', static_block)

    prefixes: list[str] = []
    if "TRANSLATED_DYNAMIC_PREFIXES" in source:
        dynamic_block = source.split("TRANSLATED_DYNAMIC_PREFIXES: readonly string[] = [", 1)[1].split("]", 1)[0]
        prefixes = re.findall(r'"([^"]+)"', dynamic_block)
    return static, prefixes


def locale_map(source: str, marker: str) -> dict[str, list[str]]:
    """Read a `{ en: ["..."], ... }` map in lib/i18n.ts into {locale: [paths]}."""
    if marker not in source:
        return {}
    block = source.split(marker, 1)[1].split("}", 1)[0]
    out: dict[str, list[str]] = {}
    for locale, body in re.findall(r"(en|es|de|ar)\s*:\s*\[([^\]]*)\]", block, re.S):
        out[locale] = re.findall(r'"([^"]+)"', body)
    return out


def tree(root: pathlib.Path, locale: str) -> tuple[set[str], set[str]]:
    base = root / "app" / locale
    static: set[str] = set()
    dynamic: set[str] = set()
    for page in base.rglob("page.tsx"):
        rel = str(page.parent.relative_to(base)).replace("\\", "/")
        path = "/" if rel in (".", "") else f"/{rel}"
        (dynamic if DYNAMIC_MARKER in path else static).add(path)
    return static, dynamic


def main() -> int:
    root = repo_root()
    source = (root / "lib" / "i18n.ts").read_text(encoding="utf-8")
    static_listed, dynamic_prefixes = listed_paths(root)
    listed = set(static_listed)
    dupes = sorted({p for p in static_listed if static_listed.count(p) > 1})
    per_locale_static = locale_map(source, "TRANSLATED_PATHS_BY_LOCALE")
    per_locale_prefixes = locale_map(source, "TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE")

    problems: list[str] = []
    if dupes:
        problems.append(f"TRANSLATED_PATHS repeats: {', '.join(dupes)}")
    if len(static_listed) != len(listed):
        problems.append(f"TRANSLATED_PATHS has {len(static_listed)} entries, {len(listed)} unique")
    for locale, paths in per_locale_static.items():
        if locale not in LOCALES:
            problems.append(f"TRANSLATED_PATHS_BY_LOCALE names unknown locale: {locale}")
        for path in paths:
            if path in listed:
                problems.append(
                    f"TRANSLATED_PATHS_BY_LOCALE[{locale}]: {path} is already in TRANSLATED_PATHS"
                )
        if len(paths) != len(set(paths)):
            problems.append(f"TRANSLATED_PATHS_BY_LOCALE[{locale}] repeats a path")
    for locale, prefixes in per_locale_prefixes.items():
        if locale not in LOCALES:
            problems.append(f"TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE names unknown locale: {locale}")
        for prefix in prefixes:
            if prefix in dynamic_prefixes:
                problems.append(
                    f"TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE[{locale}]: {prefix} is already in "
                    "TRANSLATED_DYNAMIC_PREFIXES"
                )

    print(f"TRANSLATED_PATHS: {len(static_listed)} static path(s)")
    print(f"TRANSLATED_PATHS_BY_LOCALE: {per_locale_static or 'none'}")
    print(f"TRANSLATED_DYNAMIC_PREFIXES: {dynamic_prefixes or 'none'}")
    print(f"TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE: {per_locale_prefixes or 'none'}")

    for locale in LOCALES:
        if not (root / "app" / locale).is_dir():
            problems.append(f"app/{locale}: tree missing")
            continue
        expected_static = listed | set(per_locale_static.get(locale, []))
        expected_prefixes = list(dynamic_prefixes) + list(per_locale_prefixes.get(locale, []))
        pages, dynamic_pages = tree(root, locale)
        missing_entry = sorted(pages - expected_static)     # page exists, list does not name it
        stale_entry = sorted(expected_static - pages)       # list names it, no page exists
        uncovered_dynamic = [
            d for d in sorted(dynamic_pages)
            if not any(d.startswith(prefix) for prefix in expected_prefixes)
        ]
        total = len(pages) + len(dynamic_pages)
        status = "OK" if not (missing_entry or stale_entry or uncovered_dynamic) else "DRIFT"
        print(
            f"app/{locale}: {total} page.tsx = {len(pages)} static + {len(dynamic_pages)} dynamic"
            f"  [{status}]"
            + (f" dynamic routes: {', '.join(sorted(dynamic_pages))}" if dynamic_pages else "")
        )
        for path in missing_entry:
            problems.append(f"app/{locale}{path}: page exists but is absent from TRANSLATED_PATHS")
        for path in stale_entry:
            problems.append(f"app/{locale}{path}: listed in TRANSLATED_PATHS but no page.tsx")
        for path in uncovered_dynamic:
            problems.append(f"app/{locale}{path}: dynamic route not covered by TRANSLATED_DYNAMIC_PREFIXES")

    if problems:
        print("\nFAIL")
        for problem in problems:
            print(f"  - {problem}")
        return 1

    print("\nOK: every locale tree matches TRANSLATED_PATHS plus its dynamic route(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
