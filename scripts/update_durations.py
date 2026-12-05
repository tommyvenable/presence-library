#!/usr/bin/env python3
"""Fill in "duration" (seconds) in catalog.json from the audio files on disk. Needs ffprobe.
Tracks whose audio file is missing are set to "audio": null so the site shows "Narration coming soon"."""
import json, os, subprocess, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = os.path.join(root, "catalog.json")
cat = json.load(open(path, encoding="utf-8"))


def iter_items(book):
    if book.get("groups"):
        for group in book["groups"]:
            for it in group.get("items") or []:
                yield it
    for it in book.get("items") or []:
        yield it


def probe(rel):
    f = os.path.join(root, rel)
    if not rel or not os.path.isfile(f):
        return None
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
        text=True,
    )
    return round(float(out.strip()))


books = cat.get("books") or cat.get("collections") or []
for book in books:
    for it in iter_items(book):
        dur = probe(it.get("audio") or "")
        if dur is not None:
            it["duration"] = dur
        else:
            print("no audio yet:", it.get("id"), file=sys.stderr)
            it["audio"], it["duration"] = None, None

json.dump(cat, open(path, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
open(path, "a").write("\n")
