#!/usr/bin/env python3
"""Resolve an in-progress `git merge upstream/main` as a platform-only sync.

Every path that differs between HEAD (SFI) and the upstream ref is resolved
by one rule:

* Platform paths (OpenCS shared infrastructure: theme engine, preferences,
  Sass, viewer, base layouts) take the upstream state. If a platform path
  exists only on the SFI side, it is SFI tooling and is kept.
* Everything else (classroom, course, game and capstone content, SFI pages
  and SFI deployment config) keeps the SFI state.

Writes upstream-merge-decisions.tsv (same columns as the previous sync) and
stages the result. Run from the repository root while the merge is in progress:

    python3 scripts/classify_upstream_merge.py [upstream-ref]
"""
import subprocess
import sys

UPSTREAM = sys.argv[1] if len(sys.argv) > 1 else "upstream/main"

# Prefixes (directories end in "/") whose upstream version is adopted.
PLATFORM = (
    "_sass/open-coding/",
    "_sass/minima/",
    "_sass/nighthawk/",
    "_sass/root-color-map.scss",
    "_sass/user-colors.scss",
    "_themes/",
    "_includes/page-viewer.html",
    "_includes/theme-selector.html",
    "_layouts/opencs.html",
    "assets/js/user-preferences.js",
    "assets/js/pages/viewer/",
    "assets/js/pages/dashboard/preferences.js",
    "assets/js/pages/dashboard/preferences-layout.js",
    "assets/js/pages/dashboard/ai-theme.js",
    "tests/theme_contrast.test.mjs",
    "tests/preferences_layout.test.mjs",
    "tests/dashboard_theme_preview.test.mjs",
)

# Platform-adjacent files deliberately kept on the SFI side.
SFI_OVERRIDES = {
    "Gemfile": "SFI builds with Jekyll 4.4 + dart-sass; upstream pins Jekyll 3.9 with a Ruby patch",
    "_config.yml": "SFI identity/deploy; new upstream keys configure excluded OpenCS systems",
    "Makefile": "SFI build targets",
    "_sass/open-coding/_main.scss": "Import manifest; upstream's imports partials generated from excluded _projects/",
    "_sass/minima/custom-styles.scss": "Import manifest; upstream's imports excluded capstone partials",
    "_includes/themes/minima/base.html": "OpenCS classroom shell; needs _includes/projects/* generated from excluded _projects/",
    "_includes/themes/minima/header.html": "OpenCS classroom shell; imports login/course/DM modules from excluded systems",
    "_layouts/opencsplus.html": "Needs aesthetihawk/header-shared.html from excluded content",
    "_layouts/base_chatog.html": "Upstream version hard-codes a third-party API key; not adopted",
    "_layouts/base_chatadpt.html": "Upstream version hard-codes a third-party API key; not adopted",
}


def git(*args, stdin=None):
    return subprocess.run(
        ["git", *args], input=stdin, capture_output=True, check=True
    ).stdout


def paths(*args):
    return [p.decode() for p in git(*args).split(b"\0") if p]


def blob(ref, path):
    try:
        return git("rev-parse", f"{ref}:{path}").decode().strip()
    except subprocess.CalledProcessError:
        return ""


def sass_key(path):
    """Sass import identity: directory + name without leading '_' or extension."""
    head, _, name = path.rpartition("/")
    for ext in (".scss", ".sass", ".css"):
        if name.endswith(ext):
            return f"{head}/{name[:-len(ext)].lstrip('_')}"
    return path


def is_platform(path):
    return any(path == p or (p.endswith("/") and path.startswith(p)) for p in PLATFORM)


def main():
    changed = paths("diff", "-z", "--no-renames", "--name-only", "HEAD", UPSTREAM)
    upstream_sass = {sass_key(p) for p in paths("ls-tree", "-z", "-r", "--name-only", UPSTREAM, "_sass/")}
    conflicted = set(paths("diff", "-z", "--name-only", "--diff-filter=U"))

    take_ours, take_theirs, remove = [], [], []
    rows = [("path", "conflicted", "decision", "reason", "sfi_blob", "upstream_blob")]

    for path in sorted(changed):
        ours, theirs = blob("HEAD", path), blob(UPSTREAM, path)
        if path in SFI_OVERRIDES:
            decision, reason = "retain-sfi", SFI_OVERRIDES[path]
        elif is_platform(path) and theirs:
            decision, reason = "accept-upstream-platform", "OpenCS shared platform (theme, preferences, Sass, viewer, layouts)"
        elif is_platform(path) and sass_key(path) in upstream_sass:
            # Same Sass import name as an upstream file (e.g. _states.scss vs states.scss):
            # keeping both makes the import ambiguous, so upstream's rename wins.
            decision, reason = "accept-upstream-platform", "Renamed upstream; old name would make the Sass import ambiguous"
        elif is_platform(path):
            decision, reason = "retain-sfi", "Still imported by the retained SFI Sass manifest; upstream has no copy"
        elif not ours:
            decision, reason = "exclude-upstream-only", "OpenCS classroom/course/project content; platform-only sync"
        else:
            decision, reason = "retain-sfi", "SFI content or deliberately excluded OpenCS content; platform-only sync"

        if decision == "accept-upstream-platform" and theirs:
            take_theirs.append(path)
        elif decision == "accept-upstream-platform":
            remove.append(path)
        elif ours:
            take_ours.append(path)
        else:
            remove.append(path)
        rows.append((path, str(path in conflicted), decision, reason, ours, theirs))

    def checkout(ref, items):
        if items:
            git("checkout", ref, "--pathspec-from-file=-", "--pathspec-file-nul",
                stdin=b"\0".join(p.encode() for p in items))

    checkout("HEAD", take_ours)
    checkout(UPSTREAM, take_theirs)
    if remove:
        git("rm", "-q", "-f", "--ignore-unmatch", "--pathspec-from-file=-",
            "--pathspec-file-nul", stdin=b"\0".join(p.encode() for p in remove))

    # Rename detection can leave upstream copies at paths that exist on neither
    # side (upstream moved a file SFI had deleted). Those are merge artifacts.
    leftovers = [p for p in paths("diff", "-z", "--name-only", "--diff-filter=U")
                 if not blob("HEAD", p) and not blob(UPSTREAM, p)]
    if leftovers:
        git("rm", "-q", "-f", "--pathspec-from-file=-", "--pathspec-file-nul",
            stdin=b"\0".join(p.encode() for p in leftovers))
        print(f"{len(leftovers):6d}  removed rename artifacts (on neither side)")

    with open("upstream-merge-decisions.tsv", "w", encoding="utf-8") as out:
        for row in rows:
            out.write("\t".join(row) + "\n")
    git("add", "upstream-merge-decisions.tsv")

    counts = {}
    for row in rows[1:]:
        counts[row[2]] = counts.get(row[2], 0) + 1
    for decision, n in sorted(counts.items()):
        print(f"{n:6d}  {decision}")


if __name__ == "__main__":
    main()
