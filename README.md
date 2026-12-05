# presence-library

A free web library of spoken books — Dzogchen contemplations, *The Number of Kisses*, and *The One Who Is Looking* — playable and downloadable in the browser.

It is a plain static site: no build step, no frameworks, no external fonts, CDNs or trackers. Every URL is relative, so it works on GitHub Pages under `/presence-library/` and from any folder on any static host.

## What's in it

| Collection | Titles |
| --- | --- |
| Contemplations | The Long Forgetting and the Short Return · Before the Story · The Invitation · What Was Never Lost |
| The Number of Kisses | Chapter One |
| The One Who Is Looking | Print interior (PDF, 6×9, 76 pages) · Chapter One: The Number of Kisses (five narration versions) · Full narration (preface and eight parts) |

Each title has a play button (one shared player at the bottom of the page, with ±15 s, seek bar and speed control) and a **Download MP3** link. A title with no audio yet shows a calm "Narration coming soon" note. *The One Who Is Looking* has a **Print interior (PDF, 6×9, 76 pages)** download, five playable narration versions of Chapter One: The Number of Kisses, and a full narration in nine tracks (the preface, then eight parts).

## Layout

```
index.html            page shell and the shared player
styles.css            warm, quiet, responsive design (light and dark)
app.js                loads catalog.json, builds the list, drives the player
catalog.json          titles, summaries, audio paths and durations
audio/                MP3 narrations (mono)
books/the-one-who-is-looking/   print-interior PDF and chapter audio
scripts/update_durations.py   refresh durations in catalog.json from the audio paths
.nojekyll             tells GitHub Pages to serve files as-is
```

## Run it locally

```
python3 -m http.server 8000
# open http://localhost:8000/
```

(Opening `index.html` straight from disk won't work in most browsers, because `catalog.json` is loaded with `fetch`.)

## Publish on GitHub Pages

Repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
The site will then be at `https://tommyvenable.github.io/presence-library/`, and the audio at `https://tommyvenable.github.io/presence-library/audio/<file>.mp3`.

## Adding a title

1. Put the MP3 in `audio/` with a clean lowercase-hyphenated name.
2. Add an entry to `catalog.json` (`id`, `title`, `summary`, `audio`). Leave `"audio": null` if the narration isn't ready.
3. Run `python3 scripts/update_durations.py`, commit, and push.

Keep each file under 100 MB (GitHub's hard limit); mono MP3 at 96–128 kbps is plenty for speech.

## About the narrations

The narrations use synthetic (text-to-speech) voices. *The Long Forgetting and the Short Return* is read in a warm, unhurried voice made with Qwen3-TTS. *The Number of Kisses* Chapter One is a separate rendering with a synthetic neural voice (Edge TTS). The book *The One Who Is Looking* offers that chapter in five narration versions, plus a preface and an eight-part narration of the book, also with synthetic voices. The other three contemplations are listed and will be added as narrations when they are ready.
