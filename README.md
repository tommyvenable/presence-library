# presence-library

A free web library of spoken books — playable and downloadable in the browser.

It is a plain static site: no build step at serve time, no frameworks, no external fonts, CDNs or trackers. Every asset URL is relative to the site root, so it works on GitHub Pages under `/presence-library/` and from the root of any static host.

## What's in it

The home page is a grid of book cards. Each card opens that book’s own page, with a print-interior download (when there is one) and a shared audio player for its tracks.

Right now the library holds one book:

- *The One Who Is Looking* — a print-interior PDF (6×9, 76 pages) and a full narration in nine tracks (the preface, “A Note Before You Begin,” then eight parts). There is no designed cover yet, so the card uses a typographic placeholder.

Each track has a play button (one shared player at the bottom of the book page, with ±15 s, seek bar and speed control) and a **Download MP3** link.

## Layout

```
index.html            home page: masthead and the book-card grid
styles.css            warm, quiet, responsive design (light and dark)
app.js                loads catalog.json; renders the home or a book page; drives the player
catalog.json          books, descriptions, optional covers, PDF and audio paths, durations
404.html              friendly not-found page (used by GitHub Pages)
books/<id>/           one folder per book
  index.html          generated book page (title, PDF, tracks, player)
  cover.*             optional cover image
  *.pdf               print interior, if any
  audio/              MP3 narrations
scripts/update_durations.py   refresh durations in catalog.json from the audio files
scripts/build_pages.py        generate books/<id>/index.html from catalog.json
.nojekyll             tells GitHub Pages to serve files as-is
```

Book pages are at `/presence-library/books/<id>/`. Existing PDF and MP3 paths are unchanged, for example `/presence-library/books/the-one-who-is-looking/the-one-who-is-looking-print-interior.pdf`.

## Run it locally

To match the GitHub Pages URL, serve the parent folder so the site lives at `/presence-library/`:

```
mkdir -p /tmp/pl-serve
ln -sfn "$PWD" /tmp/pl-serve/presence-library
python3 -m http.server 8000 --directory /tmp/pl-serve
# open http://localhost:8000/presence-library/
# book page: http://localhost:8000/presence-library/books/the-one-who-is-looking/
```

Serving the repo folder itself at `http://localhost:8000/` also works (relative paths resolve in both cases).

(Opening `index.html` straight from disk won’t work in most browsers, because `catalog.json` is loaded with `fetch`.)

## Publish on GitHub Pages

Repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
The home page will then be at `https://tommyvenable.github.io/presence-library/`, and a book at `https://tommyvenable.github.io/presence-library/books/<id>/`.

## Adding a book

1. Create `books/<id>/` and put the print-interior PDF and audio files there (and an optional `cover.jpg` or `cover.png`, kept under about 500 KB).
2. Add a book object to `catalog.json` (`id`, `title`, `description`, optional `cover`, `pdf`, and `groups` or `items` with `audio` paths). Leave `"audio": null` if a narration isn’t ready. Put the book in the list where you want it to appear on the home page.
3. Run `python3 scripts/update_durations.py` and `python3 scripts/build_pages.py`.
4. Check the home and book pages locally, then commit and push.

Keep each file under 100 MB (GitHub’s hard limit); mono MP3 at 96–128 kbps is plenty for speech. Don’t invent a cover if you don’t have one — the card will show a typographic placeholder.

## About the narrations

The narrations use synthetic (text-to-speech) voices. *The One Who Is Looking* has a preface and an eight-part narration of the book.
