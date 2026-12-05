#!/usr/bin/env python3
"""Generate a static stub page at books/<id>/index.html for each book in catalog.json.

Adding a book: put its files in books/<id>/, add an entry to catalog.json,
run this script and scripts/update_durations.py, then commit.

Existing assets (PDF, audio, cover) in books/<id>/ are left untouched.
"""
import html, json, os, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cat = json.load(open(os.path.join(root, "catalog.json"), encoding="utf-8"))
books = cat.get("books") or cat.get("collections") or []

TEMPLATE = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} · Presence Library</title>
  <meta name="description" content="{description}">
  <meta name="color-scheme" content="light dark">
  <link rel="stylesheet" href="../../styles.css">
</head>
<body class="page-book" data-page="book" data-book-id="{id}">
  <a class="skip" href="#book">Skip to the book</a>

  <header class="masthead slim">
    <p class="brand"><a href="../../">Presence Library</a></p>
  </header>

  <main id="library" tabindex="-1">
    <p class="back"><a href="../../">Back to the library</a></p>
    <noscript>
      <p class="notice">JavaScript is needed to play tracks here. You can still download the files below.</p>
      {noscript_links}
    </noscript>
    <p class="notice" id="loading" role="status">Loading the book…</p>
    <div id="book"></div>
  </main>

  <footer class="site-footer">
    <p>Free to listen and download. No accounts, no tracking, no ads.</p>
    <p class="fine">Narrations are made with synthetic voices.</p>
  </footer>

  <section class="player" id="player" aria-label="Audio player" hidden>
    <div class="player-info">
      <span class="player-label">Now playing</span>
      <strong id="player-title" aria-live="polite"></strong>
    </div>
    <audio id="audio" preload="none"></audio>
    <div class="player-controls">
      <button type="button" id="back" class="icon-btn" aria-label="Back 15 seconds">−15</button>
      <button type="button" id="toggle" class="icon-btn main" aria-label="Play">▶</button>
      <button type="button" id="fwd" class="icon-btn" aria-label="Forward 15 seconds">+15</button>
    </div>
    <div class="player-seek">
      <span id="cur" class="time">0:00</span>
      <input type="range" id="seek" min="0" max="100" step="0.1" value="0" aria-label="Seek">
      <span id="dur" class="time">0:00</span>
    </div>
    <label class="speed">Speed
      <select id="speed" aria-label="Playback speed">
        <option value="0.85">0.85×</option>
        <option value="1" selected>1×</option>
        <option value="1.15">1.15×</option>
        <option value="1.3">1.3×</option>
      </select>
    </label>
  </section>

  <script src="../../app.js"></script>
</body>
</html>
"""


def iter_items(book):
    if book.get("groups"):
        for group in book["groups"]:
            for it in group.get("items") or []:
                yield it
    for it in book.get("items") or []:
        yield it


def noscript_links(book):
    parts = ["<ul>"]
    if book.get("pdf") and book["pdf"].get("href"):
        href = "../../" + book["pdf"]["href"]
        label = html.escape(book["pdf"].get("label") or "Print interior (PDF)")
        parts.append(f'<li><a href="{html.escape(href, quote=True)}">{label}</a></li>')
    for it in iter_items(book):
        if not it.get("audio"):
            continue
        href = "../../" + it["audio"]
        parts.append(
            f'<li><a href="{html.escape(href, quote=True)}">{html.escape(it["title"])} (MP3)</a></li>'
        )
    parts.append("</ul>")
    return "\n      ".join(parts)


written = 0
for book in books:
    bid = book.get("id")
    if not bid:
        print("skipping book with no id", file=sys.stderr)
        continue
    folder = os.path.join(root, "books", bid)
    os.makedirs(folder, exist_ok=True)
    title = book.get("title") or bid
    desc = book.get("description") or (title + " — a spoken book in the Presence Library.")
    page = TEMPLATE.format(
        id=html.escape(bid, quote=True),
        title=html.escape(title),
        description=html.escape(desc, quote=True),
        noscript_links=noscript_links(book),
    )
    dest = os.path.join(folder, "index.html")
    with open(dest, "w", encoding="utf-8") as f:
        f.write(page)
    written += 1
    print("wrote", os.path.relpath(dest, root))

print("generated", written, "book page(s)")
