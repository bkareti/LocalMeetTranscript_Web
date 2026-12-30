/* MeetQyl site: product demos on the home page.
   No tracking, no network requests, no storage, no microphone. Every demo uses made-up sample content. */
(function () {
  "use strict";

  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isMac = /Mac|iP(hone|ad|od)/.test(navigator.platform || navigator.userAgent);

  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function clock(s) { return pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60); }
  function editable(el) { return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)); }

  /* Calls cb(true/false) as el enters or leaves the viewport. */
  function onView(el, cb, threshold) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (entries) {
      cb(entries[entries.length - 1].isIntersecting);
    }, { threshold: threshold || 0.25 }).observe(el);
  }

  /* A pausable timeline: steps is [[ms, fn], ...]; frame(t) runs every frame. */
  function Timeline(steps, total, loop, frame) {
    var t = 0, i = 0, last = 0, raf = 0, on = false;
    function tick(now) {
      t += Math.min(now - last, 100);
      last = now;
      while (i < steps.length && steps[i][0] <= t) steps[i++][1]();
      if (frame) frame(t);
      if (t >= total) {
        if (!loop) { on = false; return; }
        t = 0; i = 0;
      }
      raf = requestAnimationFrame(tick);
    }
    return {
      play: function () {
        if (on || (!loop && t >= total)) return;
        on = true; last = performance.now(); raf = requestAnimationFrame(tick);
      },
      pause: function () { on = false; cancelAnimationFrame(raf); },
      reset: function () { t = 0; i = 0; }
    };
  }

  /* Plays a timeline only while its demo is on screen and the visitor has not paused it.
     With reduced motion it starts stopped, so it only plays when the visitor asks. */
  function autoplay(root, tl, startStopped) {
    var btn = $(".demo-toggle", root), stopped = !!startStopped, seen = false;
    if (btn && stopped) btn.textContent = "Play demo";
    function sync() {
      var run = seen && !stopped;
      if (run) tl.play(); else tl.pause();
      root.classList.toggle("is-paused", !run);
    }
    if (btn) {
      btn.addEventListener("click", function () {
        stopped = !stopped;
        btn.textContent = stopped ? "Play demo" : "Pause demo";
        sync();
      });
    }
    onView(root, function (visible) { seen = visible; sync(); });
  }

  /* Audio level bars, like a voice recorder: thin bars whose heights follow a speech-like envelope.
     Each bar moves at its own speed and offset, so the meter never looks like it repeats. */
  $$(".wave").forEach(function (w, k) {
    var n = +w.dataset.bars || 44, html = "", i, h;
    for (i = 0; i < n; i++) {
      h = 0.2 + 0.8 * Math.abs(Math.sin(i * 0.45 + k * 1.7)) * (0.55 + 0.45 * Math.sin(i * 0.31 + k * 3.1));
      html += '<i style="--h:' + h.toFixed(2) + ";--t:" + (0.45 + ((i * 37 + k * 11) % 50) / 100).toFixed(2) + "s;--d:-" + ((i * 137 + k * 211) % 900) + 'ms"></i>';
    }
    w.innerHTML = html;
  });

  /* ---------- 1. Recording demo (Features): live call → alert → overlay records, pauses, resumes, stops → transcribed → notes → source link ---------- */
  var hero = $("#call-demo");
  if (hero) {
    var stage = $(".hd-stage", hero), win = $(".hd", hero), status = $(".hd-status", hero);
    var alertBox = $(".hd-alert", hero), hPill = $(".rec-pill", hero), hLabel = $(".rp-label", hPill), hTime = $(".rp-time", hPill);
    var cursor = $(".hd-cursor", hero), heroParts = $$("[data-at]", hero), heroLinks = $$(".lk", hero), tiles = $$(".hd-grid li", hero);
    var recording = false, recMs = 0, lastT = 0, shownSec = -1, talker = -1;

    var show = function (n) { heroParts.forEach(function (el) { el.classList.toggle("on", +el.dataset.at <= n); }); };
    var link = function (on) { heroLinks.forEach(function (el) { el.classList.toggle("link", on); }); };
    var step = function (n) { return function () { show(n); }; };
    var talk = function (i) { talker = i; tiles.forEach(function (t, k) { t.classList.toggle("talk", k === i); }); };
    var phase = function (s, text) {
      win.dataset.s = s;
      win.classList.toggle("call", /idle|rec|paused/.test(s));
      win.classList.toggle("tx", s === "tx");
      if (text) status.textContent = text;
      win.classList.toggle("paused", s === "paused");
      hPill.classList.toggle("paused", s === "paused");
    };
    var rec = function (on) { recording = on; win.classList.toggle("rec", on); hPill.classList.toggle("rec", on); if (!on) talk(-1); };
    /* Moves the pointer onto an element (reads layout once per move); press() "clicks" it. */
    var aim = function (sel) {
      var el = $(sel, hero), s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
      cursor.classList.add("on");
      cursor.style.transform = "translate(" + Math.round(r.left - s.left + r.width * 0.55) + "px," + Math.round(r.top - s.top + r.height * 0.45) + "px)";
    };
    var press = function (sel) {
      var el = $(sel, hero);
      el.classList.add("press");
      setTimeout(function () { el.classList.toggle("press", false); }, 180);
    };
    var toggleShow = function (el, on) { el.classList.toggle("show", on); };
    var reset = function () {
      phase("idle", "Call in progress");
      rec(false); recMs = 0; shownSec = -1;
      show(0); link(false); talk(1);
      toggleShow(alertBox, false); toggleShow(hPill, false);
      hLabel.textContent = "Recording"; hTime.textContent = "00:00";
      cursor.classList.toggle("on", false);
      cursor.style.transform = "translate(" + Math.round(stage.offsetWidth * 0.8) + "px," + Math.round(stage.offsetHeight * 0.85) + "px)";
    };
    var finished = function () { phase("done", "Notes drafted on your Mac"); show(99); link(true); talk(-1); };

    var heroTl = Timeline([
      [0, reset],
      [500, function () { toggleShow(alertBox, true); }],
      [1300, function () { aim(".hd-yes"); }],
      [2100, function () { press(".hd-yes"); }],
      [2400, function () { toggleShow(alertBox, false); toggleShow(hPill, true); phase("rec", "Recording"); rec(true); }],
      [4000, function () { aim(".rp-pause"); }],
      [4700, function () { press(".rp-pause"); phase("paused", "Paused"); rec(false); hLabel.textContent = "Paused"; }],
      [5900, function () { press(".rp-pause"); phase("rec"); rec(true); hLabel.textContent = "Recording"; }],
      [6700, function () { aim(".rp-stop"); }],
      [7400, function () { press(".rp-stop"); phase("tx", "Transcribing on your Mac…"); rec(false); hLabel.textContent = "Saved"; }],
      [7900, function () { toggleShow(hPill, false); cursor.classList.toggle("on", false); }],
      [9000, function () { phase("done", "Notes drafted on your Mac"); }],
      [9100, step(1)], [9350, step(2)], [9600, step(3)], [9850, step(4)],
      [10200, step(5)], [10500, step(6)], [10800, step(7)],
      [11400, function () { aim(".src"); }],
      [12100, function () { press(".src"); link(true); }],
      [12900, function () { cursor.classList.toggle("on", false); }]
    ], 16000, true, function (t) {
      /* Recording time runs only while recording, so a pause visibly stops the clock and the speakers. */
      var dt = t - lastT;
      lastT = t;
      if (recording && dt > 0) recMs += dt;
      var sec = Math.floor(recMs / 1000), who = Math.floor(recMs / 1300) % 4;
      if (recording && sec !== shownSec) {
        shownSec = sec;
        hTime.textContent = clock(sec);
        status.textContent = "Recording " + clock(sec);
      }
      if (recording && who !== talker) talk(who);
    });

    if (reduce) finished(); else reset();
    autoplay(hero, heroTl, reduce);
  }

  /* ---------- 3. Search: type or pick a word; matching lines are marked across 4 sample meetings ---------- */
  var sd = $("#search-demo");
  if (sd) {
    var sdInput = $("input", sd), sdCount = $(".sd-count", sd), sdSugg = $$(".sd-sugg button", sd);
    var meetings = $$(".sd-m", sd).map(function (m) {
      return { el: m, lines: $$(".line", m).map(function (li) { var p = $("p", li); return { li: li, p: p, text: p.textContent }; }) };
    });
    var plural = function (n, word) { return n + " " + word + (n === 1 ? "" : "s"); };

    var search = function () {
      var raw = sdInput.value.trim(), q = raw.toLowerCase(), lines = 0, mtgs = 0;
      meetings.forEach(function (m) {
        var hits = 0;
        m.lines.forEach(function (l) {
          var lower = l.text.toLowerCase(), from = 0, at = q ? lower.indexOf(q) : -1;
          l.p.textContent = "";
          while (at > -1) {
            l.p.appendChild(doc.createTextNode(l.text.slice(from, at)));
            var mark = doc.createElement("mark");
            mark.textContent = l.text.slice(at, at + q.length);
            l.p.appendChild(mark);
            from = at + q.length;
            at = lower.indexOf(q, from);
          }
          l.p.appendChild(doc.createTextNode(l.text.slice(from)));
          l.li.classList.toggle("hit", from > 0);
          if (from > 0) hits++;
        });
        m.el.classList.toggle("miss", !!q && !hits);
        lines += hits;
        if (hits) mtgs++;
      });
      sd.classList.toggle("q", !!q);
      sdCount.textContent = !q ? "Type a word to search the 4 sample meetings." :
        lines ? plural(lines, "line") + " in " + plural(mtgs, "meeting") : "No lines match “" + raw + "”.";
      sdSugg.forEach(function (b) { b.setAttribute("aria-pressed", b.textContent === q ? "true" : "false"); });
    };

    sdInput.addEventListener("input", search);
    sdSugg.forEach(function (b) {
      b.addEventListener("click", function () { sdInput.value = b.textContent; search(); });
    });
    /* "/" jumps to the demo search box, unless the visitor is typing somewhere. */
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || editable(e.target)) return;
      e.preventDefault();
      sdInput.focus({ preventScroll: true });
      sdInput.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      sdInput.select();
    });
    search();
  }

  /* ---------- 4. Data flow: audio stays on the Mac; cloud AI is off until switched on, and sends text only ---------- */
  var fl = $("#flow-demo");
  if (fl) {
    var flSwitch = $(".fl-switch", fl), flSend = $(".fl-send", fl), flLog = $(".fl-log", fl), flDot = $(".fl-line i", fl), flState = $(".fl-state", fl), flLinkLabel = $(".fl-link small", fl), flSent = 0;

    flSwitch.addEventListener("click", function () {
      var on = flSwitch.getAttribute("aria-checked") !== "true";
      flSwitch.setAttribute("aria-checked", on ? "true" : "false");
      fl.classList.toggle("on", on);
      flSend.disabled = !on;
      flState.textContent = on ? "On" : "Off";
      flLinkLabel.textContent = on ? "Text only" : "Off";
      if (!flSent) flLog.firstElementChild.textContent = on ? "Cloud AI is on. Each send will be listed here." : "Nothing sent. Cloud AI is off.";
    });

    flSend.addEventListener("click", function () {
      var d = new Date(), li = doc.createElement("li");
      li.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes()) + "  Sent meeting text. No audio.";
      if (!flSent) flLog.textContent = "";
      flLog.insertBefore(li, flLog.firstChild);
      flSent++;
      while (flLog.children.length > 3) flLog.removeChild(flLog.lastChild);
      /* The connector is rotated on phones, so moving along X works in both layouts. */
      if (!reduce && flDot.animate) flDot.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(10%)" }], { duration: 900, easing: "ease-in-out" });
    });
  }

  /* ---------- 5. How it works: each card plays its own sample in turn (about 9 s), then holds; Replay runs it again ---------- */
  var hw = $("#steps-demo");
  if (hw) {
    var cards = $$(".step", hw), svs = cards.map(function (c) { return $(".sv", c); }), stepFill = $(".steps-track i", hw);
    var part = function (k, n) { $$("[data-at]", svs[k]).forEach(function (el) { el.classList.toggle("on", +el.dataset.at <= n); }); };
    var lightUp = function (n) {
      cards.forEach(function (c, k) { c.classList.toggle("lit", k < n); c.classList.toggle("now", k === n - 1); });
      stepFill.style.setProperty("--p", n / cards.length);
    };
    var svState = function (k, cls, on) { svs[k].classList.toggle(cls, on); };
    var stepsReset = function () {
      lightUp(0);
      cards.forEach(function (c, k) { part(k, 0); svState(k, "done", false); svState(k, "rec", false); });
    };
    var stepsEnd = function () {
      lightUp(cards.length); cards[2].classList.toggle("now", false);
      cards.forEach(function (c, k) { part(k, 9); svState(k, "done", true); });
    };
    var stepsTl = Timeline([
      [0, stepsReset],
      [300, function () { lightUp(1); part(0, 1); }],
      [800, function () { $(".sv-key", hw).classList.add("press"); }],
      [1000, function () { $(".sv-key", hw).classList.toggle("press", false); part(0, 2); svState(0, "rec", true); }],
      [2300, function () { part(0, 3); svState(0, "done", true); }],
      [3300, function () { svState(0, "rec", false); lightUp(2); part(1, 1); }],
      [3900, function () { part(1, 2); }],
      [5300, function () { part(1, 3); }], [5600, function () { part(1, 4); }],
      [6500, function () { lightUp(3); part(2, 1); }], [6900, function () { part(2, 2); }],
      [7700, function () { svState(2, "done", true); part(2, 3); }],
      [8900, function () { cards[2].classList.toggle("now", false); }]
    ], 8900, false);

    if (reduce) stepsEnd(); else stepsReset();
    if (!reduce) autoplay(hw, stepsTl);
    $(".demo-replay", hw).addEventListener("click", function () { stepsTl.reset(); stepsTl.play(); });
  }

  /* ---------- 6. Floating recorder: ⌥⌘R (Alt+Ctrl+R elsewhere) or the "Try the floating recorder" button toggles a draggable pill ---------- */
  var pill = $("#rec-pill"), tryBtn = $(".rec-try");
  if (pill) {
    var pLabel = $(".rp-label", pill), pTime = $(".rp-time", pill), pStop = $(".rp-stop", pill), pPause = $(".rp-pause", pill);
    var pTick = 0, pSecs = 0, pHide = 0, pPaused = false, opener = null, dx = 0, dy = 0;
    $$("[data-keys]").forEach(function (k) { k.textContent = isMac ? "⌥⌘R" : "Alt+Ctrl+R"; });

    var move = function (x, y) {
      var maxX = window.innerWidth - pill.offsetWidth - 40, maxY = window.innerHeight - pill.offsetHeight - 40;
      dx = Math.min(0, Math.max(-maxX, x));
      dy = Math.min(0, Math.max(-maxY, y));
      pill.style.transform = "translate(" + dx + "px," + dy + "px)";
    };
    var open = function (from) {
      clearTimeout(pHide);
      pSecs = 0; pTime.textContent = clock(0);
      setPaused(false); pill.hidden = false;
      pTick = setInterval(function () { if (!pPaused) pTime.textContent = clock(++pSecs); }, 1000);
      if (!reduce && pill.animate) pill.animate([{ opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1 }], { duration: 220, easing: "ease-out" });
      opener = from;
      if (from) pStop.focus();
      if (tryBtn) tryBtn.setAttribute("aria-pressed", "true");
    };
    var close = function () {
      clearInterval(pTick); pTick = 0;
      setPaused(false);
      pill.classList.toggle("rec", false);
      pLabel.textContent = "Saved. Transcribing on your Mac…";
      if (tryBtn) tryBtn.setAttribute("aria-pressed", "false");
      pHide = setTimeout(function () {
        var hadFocus = pill.contains(doc.activeElement);
        pill.hidden = true;
        if (hadFocus && (opener || tryBtn)) (opener || tryBtn).focus({ preventScroll: true });
      }, 1600);
    };
    var toggle = function (from) { if (pTick) close(); else open(from); };
    /* Pause keeps the recorder open but stops the clock and the waveform, like the app's overlay. */
    function setPaused(on) {
      pPaused = on;
      pill.classList.toggle("paused", on);
      pill.classList.toggle("rec", !on);
      pLabel.textContent = on ? "Paused" : "Recording";
      pPause.setAttribute("aria-label", on ? "Resume the demo recorder" : "Pause the demo recorder");
    }
    pPause.addEventListener("click", function () { if (pTick) setPaused(!pPaused); });

    if (tryBtn) tryBtn.addEventListener("click", function () { toggle(tryBtn); });
    pStop.addEventListener("click", close);
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && pTick) { close(); return; }
      if (e.code !== "KeyR" || !e.altKey || e.shiftKey || !(isMac ? e.metaKey : e.ctrlKey) || editable(e.target)) return;
      e.preventDefault();
      toggle(null);
    });

    /* Drag with a pointer, or move with arrow keys while the pill has focus. */
    var sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;
    pill.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      dragging = true; sx = e.clientX; sy = e.clientY; ox = dx; oy = dy;
      pill.setPointerCapture(e.pointerId);
    });
    pill.addEventListener("pointermove", function (e) { if (dragging) move(ox + e.clientX - sx, oy + e.clientY - sy); });
    pill.addEventListener("pointerup", function () { dragging = false; });
    pill.addEventListener("pointercancel", function () { dragging = false; });
    pill.addEventListener("keydown", function (e) {
      var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!k || e.target !== pill) return;
      e.preventDefault();
      move(dx + k[0] * 24, dy + k[1] * 24);
    });
  }
  /* ---------- 7. Who it's for: tabs (click, or Left/Right/Home/End when a tab has focus) ---------- */
  var uses = $("#use-cases");
  if (uses) {
    var useTabs = $$("[role=tab]", uses), usePanels = $$("[role=tabpanel]", uses);
    var pick = function (i, focus) {
      useTabs.forEach(function (tab, k) {
        var on = k === i;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        usePanels[k].tabIndex = on ? 0 : -1;
        usePanels[k].classList.toggle("on", on);
      });
      if (focus) useTabs[i].focus();
    };
    useTabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { pick(i); });
      tab.addEventListener("keydown", function (e) {
        var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: useTabs.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        pick((n + useTabs.length) % useTabs.length, true);
      });
    });
  }

  /* ---------- 8. App Store launch: one confetti burst on load, and one when #download first shows ---------- */
  function burst(host, n, spread) {
    if (reduce || !host) return;
    spread = Math.min(spread, window.innerWidth * 0.36); /* stays inside narrow screens, so nothing scrolls sideways */
    var box = doc.createElement("span"), hues = ["cyan", "blue", "violet", "magenta"];
    box.className = "launch-burst";
    box.setAttribute("aria-hidden", "true");
    for (var k = 0; k < n; k++) {
      var bit = doc.createElement("i"), a = (k / n) * 2 * Math.PI, far = spread * (0.55 + Math.random() * 0.6);
      bit.style.setProperty("--x", Math.round(Math.cos(a) * far) + "px");
      bit.style.setProperty("--y", Math.round(Math.sin(a) * far * 0.6 - 24) + "px");
      bit.style.setProperty("--r", Math.round(Math.random() * 540 - 270) + "deg");
      bit.style.setProperty("--t", Math.round(1300 + Math.random() * 900) + "ms");
      bit.style.setProperty("--c", "var(--brand-" + hues[k % 4] + ")");
      box.appendChild(bit);
    }
    host.appendChild(box);
    setTimeout(function () { box.remove(); }, 2400);
  }
  setTimeout(function () { burst($(".launch-wrap"), 32, 190); }, 900);

  var cta = $("#download .cta-band");
  if (cta) {
    onView(cta, function (visible) {
      if (!visible || cta.classList.contains("launched")) return;
      cta.classList.add("launched");
      setTimeout(function () { burst(cta, 40, 260); }, 400);
    }, 0.4);
  }
})();
