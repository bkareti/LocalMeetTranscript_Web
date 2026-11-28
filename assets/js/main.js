/* MeetQyl site: mobile navigation, theme switch and scroll reveal.
   No tracking, no network requests. The theme choice is kept only in this browser (localStorage). */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });

    var wide = window.matchMedia("(min-width: 861px)");
    var onWide = function (e) { if (e.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- Theme switch: light or dark ----------
     Every element with a prefers-color-scheme media query (the light stylesheet, theme-color metas,
     app-icon <source>s) is switched to "all" or "not all", and the original query is kept in data-media. */
  var themeBtn = document.querySelector(".theme-toggle");
  var systemLight = window.matchMedia("(prefers-color-scheme: light)");

  function currentTheme() {
    return root.getAttribute("data-theme") || (systemLight.matches ? "light" : "dark");
  }
  function labelTheme() {
    if (themeBtn) themeBtn.setAttribute("aria-label", currentTheme() === "light" ? "Switch to dark mode" : "Switch to light mode");
  }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    var els = document.querySelectorAll('[media*="prefers-color-scheme"], [data-media]');
    for (var i = 0; i < els.length; i++) {
      var m = els[i].getAttribute("data-media") || els[i].getAttribute("media");
      els[i].setAttribute("data-media", m);
      els[i].setAttribute("media", m.indexOf(t) > 0 ? "all" : "not all");
    }
    labelTheme();
  }

  /* The head script already switched the stylesheet; this also catches the icons in the body. */
  if (root.getAttribute("data-theme")) applyTheme(root.getAttribute("data-theme"));
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var t = currentTheme() === "light" ? "dark" : "light";
      applyTheme(t);
      try { localStorage.setItem("theme", t); } catch (e) { /* private mode: the switch still works for this page */ }
    });
  }
  if (systemLight.addEventListener) systemLight.addEventListener("change", labelTheme);
  else if (systemLight.addListener) systemLight.addListener(labelTheme);
  labelTheme();

  /* ---------- Scroll reveal (off with reduced motion) ---------- */
  var items = document.querySelectorAll(".reveal");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showAll() {
    for (var i = 0; i < items.length; i++) items[i].classList.add("is-visible");
  }

  if (reduceMotion || !("IntersectionObserver" in window)) {
    showAll();
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

  for (var j = 0; j < items.length; j++) observer.observe(items[j]);
})();
