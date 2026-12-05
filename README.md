# presence-library

A free web library for the spoken book *The One Who Is Looking* — playable and downloadable in the browser.

It is a plain static site: no build step, no frameworks, no external fonts, CDNs or trackers. Every URL is relative, so it works on GitHub Pages under `/presence-library/` and from any folder on any static host.

## What's in it

*The One Who Is Looking* — a print-interior PDF (6×9, 76 pages) and a full narration in nine tracks (the preface, “A Note Before You Begin,” then eight parts).

Each track has a play button (one shared player at the bottom of the page, with ±15 s, seek bar and speed control) and a **Download MP3** link. The print interior has its own download button.

## Layout

```
index.html            page shell and the shared player
styles.css            warm, quiet, responsive design (light and dark)
app.js                loads catalog.json, builds the list, drives the player
catalog.json          titles, summaries, audio paths and durations
books/the-one-who-is-looking/   print-interior PDF and narration audio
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
The site will then be at `https://tommyvenable.github.io/presence-library/`, and the book files at `https://tommyvenable.github.io/presence-library/books/the-one-who-is-looking/`.

## Adding a title

1. Put the audio in `books/` (or another folder of audio files) with a clean lowercase-hyphenated name.
2. Add an entry to `catalog.json` (`id`, `title`, `summary`, `audio`). Leave `"audio": null` if the narration isn't ready.
3. Run `python3 scripts/update_durations.py`, commit, and push.

Keep each file under 100 MB (GitHub's hard limit); mono MP3 at 96–128 kbps is plenty for speech.

## About the narrations

The narrations use synthetic (text-to-speech) voices. *The One Who Is Looking* has a preface and an eight-part narration of the book.
