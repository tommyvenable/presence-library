(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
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

  function render(data) {
    if (data.title) document.title = data.title + " · The One Who Is Looking";
    if (data.tagline) $("tagline").textContent = data.tagline;
    var root = $("collections");
    data.collections.forEach(function (col) {
      var sec = el("section", "collection");
      var hid = "h-" + col.id;
      var h = el("h2", null, col.title); h.id = hid;
      sec.setAttribute("aria-labelledby", hid);
      sec.appendChild(h);
      if (col.description) sec.appendChild(el("p", null, col.description));
      if (col.pdf && col.pdf.href) {
        var pdfp = el("p", "book-files");
        var pdfl = el("a", "dl pdf", col.pdf.label || "Download PDF");
        pdfl.href = col.pdf.href;
        pdfl.setAttribute("download", col.pdf.href.split("/").pop());
        pdfl.setAttribute("aria-label", col.pdf.label || ("Download the print interior of " + col.title));
        pdfp.appendChild(pdfl);
        sec.appendChild(pdfp);
      }
      function renderList(items) {
        var ul = el("ul", "titles");
        items.forEach(function (item) { ul.appendChild(renderItem(col, item)); });
        sec.appendChild(ul);
      }
      if (col.groups && col.groups.length) {
        col.groups.forEach(function (group) {
          if (group.title) sec.appendChild(el("h3", "group-title", group.title));
          renderList(group.items || []);
        });
      } else {
        renderList(col.items || []);
      }
      root.appendChild(sec);
    });
    $("loading").hidden = true;
  }

  function renderItem(col, item) {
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
      a.href = item.audio;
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
    var playing = !audio.paused && !audio.ended;
    toggle.textContent = playing ? "❚❚" : "▶";
    toggle.setAttribute("aria-label", playing ? "Pause" : "Play");
    if (current) {
      current.button.textContent = playing ? "❚❚" : "▶";
      current.button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + current.item.title);
    }
  }

  function choose(item, btn, card) {
    if (current && current.item === item) { playPause(); return; }
    if (current) {
      current.card.classList.remove("playing");
      current.button.textContent = "▶";
      current.button.setAttribute("aria-label", "Play " + current.item.title);
    }
    current = { item: item, button: btn, card: card };
    card.classList.add("playing");
    audio.src = item.audio;
    audio.playbackRate = parseFloat($("speed").value);
    $("player-title").textContent = item.title;
    player.hidden = false;
    seek.value = 0; $("cur").textContent = "0:00";
    $("dur").textContent = item.duration ? fmt(item.duration) : "";
    audio.play().catch(function () { setIcons(); });
  }
  function playPause() {
    if (!current) return;
    if (audio.paused) audio.play().catch(function () {}); else audio.pause();
  }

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

  // Space toggles play/pause unless a control or field has focus.
  document.addEventListener("keydown", function (e) {
    if (e.code !== "Space" || !current) return;
    var t = e.target.tagName;
    if (t === "BUTTON" || t === "A" || t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
    e.preventDefault(); playPause();
  });

  fetch("catalog.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () {
      $("loading").textContent = "The library list could not be loaded. Please refresh the page.";
    });
})();
