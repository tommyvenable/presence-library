#!/usr/bin/env python3
"""Fill in "duration" (seconds) in catalog.json from the MP3 files in audio/. Needs ffprobe.
Titles whose audio file is missing are set to "audio": null so the site shows "Narration coming soon"."""
import json, os, subprocess, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = os.path.join(root, "catalog.json")
cat = json.load(open(path, encoding="utf-8"))
for col in cat["collections"]:
    for it in col["items"]:
        f = os.path.join(root, it.get("audio") or "")
        if it.get("audio") and os.path.isfile(f):
            out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                           "-of", "csv=p=0", f], text=True)
            it["duration"] = round(float(out.strip()))
        else:
            print("no audio yet:", it["id"], file=sys.stderr)
            it["audio"], it["duration"] = None, None
json.dump(cat, open(path, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
open(path, "a").write("\n")
