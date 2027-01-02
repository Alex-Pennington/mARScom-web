#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""tools/tutorial_check.py: check the tutorial lesson files (tutorial/lessons/T*.md) against the real walks and screens.

  python3 -I tools/tutorial_check.py [--root DIR]

Each lesson starts with a front matter block (see tutorial/lessons/_template.md). The check fails when a lesson

  - misses a template field, or has an id that does not match its file name, or lacks lesson instructions;
  - names a screen id that apps/gale-web/src/screens.ts does not define;
  - names a walk-tasks section, or a step row, that docs/ui-review/walk-tasks.new.md does not hold, or a
    guide-page step that is not a line of its core guide page;
  - cites a block as FILE:LINE: text, and that line does not hold the text.

NOT CHECKED until real-core lesson pictures and walks exist (tutorials#1, #2): that a lesson's capture is a shot
of one of its screens and a real PNG, and that an e2e walk covers the lesson. Both were checked against the stub core's
walks and pictures, which are deleted. Stdlib only.
"""
import argparse
import glob
import os
import re
import sys

FIELDS = ("id", "title", "track", "task", "walk", "steps", "screens", "captures", "blocked")
LIST_FIELDS = ("steps", "screens", "captures")
TRACKS = ("member", "keymaster")
PLACEHOLDER = "waits until after stage 8"
WALK_TASKS = "docs/ui-review/walk-tasks.new.md"
SCREENS_TS = "apps/gale-web/src/screens.ts"
GUIDE_DIR = "apps/gale-web/src/core/core-guide"

def read(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return f.read()


def parse_lesson(text):
    """(fields, body) of a lesson; fields maps name to a string, or to a list for the list fields."""
    m = re.match(r"---\n(.*?)\n---\n(.*)\Z", text, re.S)
    if not m:
        return None, text
    fields, cur = {}, None
    for line in m.group(1).split("\n"):
        item = re.match(r"\s+-\s+(.*)$", line)
        if item and cur in LIST_FIELDS:
            fields[cur].append(item.group(1).strip())
            continue
        kv = re.match(r"([a-z]+):\s*(.*)$", line)
        if kv:
            cur = kv.group(1)
            fields[cur] = [] if cur in LIST_FIELDS else kv.group(2).strip()
    return fields, m.group(2)


def screen_ids(root):
    return set(re.findall(r"\bid: '([^']+)'", read(root, SCREENS_TS)))


def task_sections(root):
    """letter -> {row number -> (key cell, screen cell)} from the walk-tasks record."""
    out, cur = {}, None
    for line in read(root, WALK_TASKS).split("\n"):
        h = re.match(r"## ([a-z])\. ", line)
        if h:
            cur = h.group(1)
            out[cur] = {}
            continue
        r = re.match(r"\| (\d+) \|", line)
        if r and cur:
            cells = [c.strip() for c in line.split("|")[1:-1]]
            out[cur][int(r.group(1))] = (cells[1], cells[2])
    return out


def check_lesson(root, name, text, screens, sections):
    """The errors of one lesson file."""
    errs = []
    f, body = parse_lesson(text)
    if f is None:
        return [f"{name}: no front matter block (--- ... ---)"]
    for k in FIELDS:
        if k not in f:
            errs.append(f"{name}: missing field '{k}'")
        elif k != "blocked" and not f[k]:
            errs.append(f"{name}: field '{k}' is empty")
    if errs:
        return errs, [], ""
    if not name.startswith(f["id"] + "-"):
        errs.append(f"{name}: id '{f['id']}' does not start the file name")
    if f["track"] not in TRACKS:
        errs.append(f"{name}: track '{f['track']}' is not one of {', '.join(TRACKS)}")
    prose = re.sub(r"<!--.*?-->|^#[^\n]*$", "", body, flags=re.M | re.S)
    if PLACEHOLDER in body or not re.search(r"^\d+\.\s+\w", prose, re.M):
        errs.append(f"{name}: missing lesson instructions or placeholder remains")
    for s in f["screens"]:
        if s not in screens:
            errs.append(f"{name}: screen '{s}' is not in {SCREENS_TS}")
    # The walk and its steps.
    walk = f["walk"]
    m = re.fullmatch(r"task ([a-z])", walk)
    p = re.fullmatch(r"page ([A-Z][A-Z-]*)", walk)
    if m:
        letter = m.group(1)
        rows = sections.get(letter)
        if rows is None:
            errs.append(f"{name}: walk-tasks section '{letter}' not in {WALK_TASKS}")
        else:
            for st in f["steps"]:
                sm = re.match(r"(\d+): (.+)$", st)
                if not sm:
                    errs.append(f"{name}: step '{st}' is not 'N: key' for a walk-tasks section")
                elif int(sm.group(1)) not in rows:
                    errs.append(f"{name}: section {letter} has no step {sm.group(1)}")
                elif sm.group(2) not in rows[int(sm.group(1))][0]:
                    errs.append(f"{name}: section {letter} step {sm.group(1)} is not '{sm.group(2)}'")
    elif p:
        page = p.group(1)
        path = os.path.join(GUIDE_DIR, page + ".page")
        if not os.path.exists(os.path.join(root, path)):
            errs.append(f"{name}: guide page {path} does not exist")
        else:
            page_text = read(root, path)
            for st in f["steps"]:
                if st not in page_text:
                    errs.append(f"{name}: step '{st}' is not a line of {path}")
    else:
        errs.append(f"{name}: walk '{walk}' is not 'task <letter>' or 'page <NAME>'")
    # A cited block: FILE:LINE: text.
    if f["blocked"]:
        b = re.match(r"(\S+):(\d+): (.+)$", f["blocked"])
        if b:
            try:
                lines = read(root, b.group(1)).split("\n")
                if b.group(3) not in lines[int(b.group(2)) - 1]:
                    errs.append(f"{name}: {b.group(1)} line {b.group(2)} does not hold '{b.group(3)}'")
            except (OSError, IndexError):
                errs.append(f"{name}: cited block {b.group(1)}:{b.group(2)} cannot be read")
    return errs


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    a = ap.parse_args(argv)
    lessons = sorted(glob.glob(os.path.join(a.root, "tutorial", "lessons", "T*.md")))
    if [os.path.basename(p).split("-")[0] for p in lessons] != [f"T{i:02}" for i in range(1, 12)]:
        print("tutorial_check: expected T01 to T11 under tutorial/lessons/", file=sys.stderr)
        return 1
    screens, sections = screen_ids(a.root), task_sections(a.root)
    bad = 0
    for path in lessons:
        name = os.path.basename(path)
        with open(path, encoding="utf-8") as fh:
            errs = check_lesson(a.root, name, fh.read(), screens, sections)
        print(f"{name[:-3]}: {'FAIL' if errs else 'ok'}")
        for e in errs:
            print(f"  {e}")
        bad += bool(errs)
    print(f"{len(lessons)} lessons, {bad} failing")
    print("not checked until real-core lesson pictures and walks exist (tutorials#1, #2): captures, and the walk that covers each lesson")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
