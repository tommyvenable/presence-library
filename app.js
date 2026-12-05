(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var page = (document.body && document.body.getAttribute("data-page")) || "home";
  var bookId = document.body && document.body.getAttribute("data-book-id");

  // Book pages live at books/<id>/, two levels below the site root
  // (whether the site is served at / or at /presence-library/).
  function rootPrefix() {
    var path = (location.pathname || "/").replace(/\/index\.html$/, "");
    if (/\/books\/[^/]+\/?$/.test(path)) return "../../";
    return "";
  }
  function asset(path) {
    if (!path) return path;
    if (/^[a-z]+:/i.test(path) || path.charAt(0) === "/") return path;
    return rootPrefix() + path;
  }
  function booksOf(data) {
    return data.books || data.collections || [];
  }
  function homeHref() {
    return rootPrefix() || "./";
  }

  var audio = $("audio"), player = $("player"), toggle = $("toggle"), seek = $("seek");
  var current = null;           // { item, button, card }
  var seeking = false;
  var buttons = {};

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (sec < 10 ? "0" : "") + sec;
  }
  function spoken(s) {
    var m = Math.round(s / 60);
    return m < 1 ? "under a minute" : m + (m === 1 ? " minute" : " minutes");
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function coverEl(book, kind) {
    var wrap = el("div", "cover" + (book.cover ? "" : " placeholder"));
    if (book.cover) {
      var img = document.createElement("img");
      img.src = asset(book.cover);
      img.alt = "Cover of " + book.title;
      wrap.appendChild(img);
    } else {
      wrap.setAttribute("aria-hidden", "true");
      wrap.appendChild(el("span", "cover-title", book.title));
    }
    if (kind) wrap.className += " " + kind;
    return wrap;
  }

  function renderHome(data) {
    if (data.title) document.title = data.title;
    if (data.tagline && $("tagline")) $("tagline").textContent = data.tagline;
    var root = $("books");
    var ul = el("ul", "book-grid");
    booksOf(data).forEach(function (book) {
      var li = el("li");
      var a = el("a", "book-card");
      a.href = "books/" + encodeURIComponent(book.id) + "/";
      a.appendChild(coverEl(book, "card-cover"));
      var body = el("div", "card-body");
      body.appendChild(el("h2", null, book.title));
      if (book.description) body.appendChild(el("p", "summary", book.description));
      a.appendChild(body);
      li.appendChild(a);
      ul.appendChild(li);
    });
    root.appendChild(ul);
    if ($("loading")) $("loading").hidden = true;
  }

  function renderNotFound() {
    document.title = "Not found · Presence Library";
    var root = $("book") || $("books");
    var sec = el("section", "not-found");
    sec.appendChild(el("h1", null, "This book isn’t in the library"));
    sec.appendChild(el("p", null, "The page you opened doesn’t match a book we have."));
    var p = el("p");
    var a = el("a", null, "Back to the library");
    a.href = homeHref();
    p.appendChild(a);
    sec.appendChild(p);
    root.appendChild(sec);
    if ($("loading")) $("loading").hidden = true;
  }

  function renderBook(book) {
    document.title = book.title + " · Presence Library";
    var desc = document.querySelector('meta[name="description"]');
    if (desc && book.description) desc.setAttribute("content", book.description);
    var root = $("book");
    var art = el("article", "book");
    art.setAttribute("aria-labelledby", "book-title");

    var hero = el("header", "book-hero");
    hero.appendChild(coverEl(book, "page-cover"));
    var info = el("div", "book-info");
    var h = el("h1", null, book.title);
    h.id = "book-title";
    info.appendChild(h);
    if (book.description) info.appendChild(el("p", "lede", book.description));
    if (book.pdf && book.pdf.href) {
      var pdfp = el("p", "book-files");
      var pdfl = el("a", "dl pdf", book.pdf.label || "Download PDF");
      pdfl.href = asset(book.pdf.href);
      pdfl.setAttribute("download", book.pdf.href.split("/").pop());
      pdfl.setAttribute("aria-label", book.pdf.label || ("Download the print interior of " + book.title));
      pdfp.appendChild(pdfl);
      info.appendChild(pdfp);
    }
    hero.appendChild(info);
    art.appendChild(hero);

    function renderList(items) {
      var ul = el("ul", "titles");
      items.forEach(function (item) { ul.appendChild(renderItem(book, item)); });
      art.appendChild(ul);
    }
    if (book.groups && book.groups.length) {
      book.groups.forEach(function (group) {
        if (group.title) art.appendChild(el("h2", "group-title", group.title));
        renderList(group.items || []);
      });
    } else {
      renderList(book.items || []);
    }
    root.appendChild(art);
    if ($("loading")) $("loading").hidden = true;
  }

  function renderItem(book, item) {
    var li = el("li");
    var card = el("div", "title-card");
    var btn = el("button", "play");
    btn.type = "button";
    var body = el("div");
    body.appendChild(el("h3", null, item.title));
    if (item.summary) body.appendChild(el("p", "summary", item.summary));
    var meta = el("div", "meta");

    if (item.audio) {
      btn.textContent = "▶";
      btn.setAttribute("aria-label", "Play " + item.title);
      btn.addEventListener("click", function () { choose(item, btn, card); });
      if (item.duration) {
        var d = el("span", null, fmt(item.duration));
        d.setAttribute("aria-label", "Length " + spoken(item.duration));
        meta.appendChild(d);
      }
      var a = el("a", "dl", "Download MP3");
      a.href = asset(item.audio);
      a.setAttribute("download", item.audio.split("/").pop());
      a.setAttribute("aria-label", "Download " + item.title + " as MP3");
      meta.appendChild(a);
      buttons[item.id] = btn;
    } else {
      btn.textContent = "♪";
      btn.disabled = true;
      btn.setAttribute("aria-label", item.title + ": narration coming soon");
      meta.appendChild(el("span", "soon", "Narration coming soon"));
    }
    body.appendChild(meta);
    card.appendChild(btn); card.appendChild(body);
    li.appendChild(card);
    return li;
  }

  function setIcons() {
    if (!toggle || !audio) return;
    var playing = !audio.paused && !audio.ended;
    toggle.textContent = playing ? "❚❚" : "▶";
    toggle.setAttribute("aria-label", playing ? "Pause" : "Play");
    if (current) {
      current.button.textContent = playing ? "❚❚" : "▶";
      current.button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + current.item.title);
    }
  }

  function choose(item, btn, card) {
    if (!audio || !player) return;
    if (current && current.item === item) { playPause(); return; }
    if (current) {
      current.card.classList.remove("playing");
      current.button.textContent = "▶";
      current.button.setAttribute("aria-label", "Play " + current.item.title);
    }
    current = { item: item, button: btn, card: card };
    card.classList.add("playing");
    audio.src = asset(item.audio);
    if ($("speed")) audio.playbackRate = parseFloat($("speed").value);
    $("player-title").textContent = item.title;
    player.hidden = false;
    if (seek) seek.value = 0;
    if ($("cur")) $("cur").textContent = "0:00";
    if ($("dur")) $("dur").textContent = item.duration ? fmt(item.duration) : "";
    audio.play().catch(function () { setIcons(); });
  }
  function playPause() {
    if (!current || !audio) return;
    if (audio.paused) audio.play().catch(function () {}); else audio.pause();
  }

  function bindPlayer() {
    if (!audio || !player) return;
    toggle.addEventListener("click", playPause);
    $("back").addEventListener("click", function () { audio.currentTime = Math.max(0, audio.currentTime - 15); });
    $("fwd").addEventListener("click", function () { audio.currentTime = Math.min(audio.duration || 1e9, audio.currentTime + 15); });
    $("speed").addEventListener("change", function () { audio.playbackRate = parseFloat(this.value); });

    audio.addEventListener("play", setIcons);
    audio.addEventListener("pause", setIcons);
    audio.addEventListener("ended", setIcons);
    audio.addEventListener("loadedmetadata", function () { $("dur").textContent = fmt(audio.duration); });
    audio.addEventListener("timeupdate", function () {
      $("cur").textContent = fmt(audio.currentTime);
      if (!seeking && audio.duration) {
        seek.value = (audio.currentTime / audio.duration) * 100;
        seek.setAttribute("aria-valuetext", fmt(audio.currentTime) + " of " + fmt(audio.duration));
      }
    });
    audio.addEventListener("error", function () {
      if (current) $("player-title").textContent = current.item.title + " (could not load audio)";
    });
    seek.addEventListener("input", function () {
      seeking = true;
      if (audio.duration) $("cur").textContent = fmt(audio.duration * seek.value / 100);
    });
    seek.addEventListener("change", function () {
      if (audio.duration) audio.currentTime = audio.duration * seek.value / 100;
      seeking = false;
    });

    document.addEventListener("keydown", function (e) {
      if (e.code !== "Space" || !current) return;
      var t = e.target.tagName;
      if (t === "BUTTON" || t === "A" || t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
      e.preventDefault(); playPause();
    });
  }

  bindPlayer();

  fetch(asset("catalog.json"), { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      if (page === "book" || bookId) {
        var book = booksOf(data).filter(function (b) { return b.id === bookId; })[0];
        if (!book) renderNotFound();
        else renderBook(book);
      } else {
        renderHome(data);
      }
    })
    .catch(function () {
      if ($("loading")) $("loading").textContent = "The library list could not be loaded. Please refresh the page.";
    });
})();
