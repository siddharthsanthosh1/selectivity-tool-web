/* CyanoSelect site scripts, shared by every content page: the header menu, opening an accordion from
   the URL hash, and the Outreach section bar. Each does nothing on a page without its elements. The
   Outreach lightbox and carousel are in outreach.js. */
/* Site header: hamburger menu below 820 px. */
(function(){
  var nav = document.querySelector(".cs-nav"), toggle = document.getElementById("csToggle"), menu = document.getElementById("csMenu");
  if (!nav || !toggle || !menu) return;
  function setOpen(open){
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  function isOpen(){ return nav.classList.contains("is-open"); }
  toggle.addEventListener("click", function(e){ e.stopPropagation(); setOpen(!isOpen()); });
  menu.addEventListener("click", function(e){ if (e.target.tagName === "A") setOpen(false); });
  document.addEventListener("click", function(e){ if (isOpen() && !nav.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && isOpen()){ setOpen(false); toggle.focus(); } });
  window.addEventListener("resize", function(){ if (isOpen() && window.innerWidth > 820) setOpen(false); });
})();

/* Accordions: a link to #sources or #limits opens that section. */
(function(){
  function openFromHash(){
    var id = location.hash.slice(1);
    var el = id && document.getElementById(id);
    if (el && el.tagName === "DETAILS"){
      el.open = true;
      el.scrollIntoView();
    }
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
})();

/* Section bar on a one-page section (Outreach): mark the link for the section in view, and keep it
   visible when the bar scrolls sideways on phones. */
(function(){
  var links = Array.prototype.slice.call(document.querySelectorAll('.cs-sub-links a[href^="#"]'));
  if (!links.length) return;
  var bar = document.querySelector(".cs-sub-in");
  var items = links.map(function(a){ return { a: a, el: document.getElementById(a.getAttribute("href").slice(1)) }; })
    .filter(function(x){ return x.el; });
  var last = null, queued = false;
  function update(){
    queued = false;
    var line = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cs-head")) || 92) + 40;
    var cur = items[0];
    var atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd) cur = items[items.length - 1];
    else items.forEach(function(x){ if (x.el.getBoundingClientRect().top <= line) cur = x; });
    if (cur === last) return;
    last = cur;
    items.forEach(function(x){
      if (x === cur) x.a.setAttribute("aria-current", "true"); else x.a.removeAttribute("aria-current");
    });
    if (bar && bar.scrollWidth > bar.clientWidth) {
      var r = cur.a.getBoundingClientRect(), b = bar.getBoundingClientRect();
      if (r.left < b.left || r.right > b.right) bar.scrollLeft += r.left - b.left - (b.width - r.width) / 2;
    }
  }
  window.addEventListener("scroll", function(){ if (!queued){ queued = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

/* Home: the header is see-through over the hero photo and turns navy once the hero has scrolled past it.
   Without JavaScript the header simply stays navy. */
(function(){
  var nav = document.querySelector(".cs-nav"), hero = document.querySelector(".hero");
  if (!nav || !hero || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function(es){ nav.classList.toggle("is-clear", es[0].isIntersecting); },
    { rootMargin: "-60px 0px 0px 0px" }).observe(hero);
})();

/* On scroll, once: a section's label, heading and first paragraph rise into place, and large images settle from
   98% to full size. Skipped when the reader asks for reduced motion. Only elements still below the fold get the
   starting state, and this same code reveals them, so nothing already on screen ever disappears. */
(function(){
  if (!("IntersectionObserver" in window) || !window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var fold = window.innerHeight, seen = [];
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -6% 0px" });
  function add(el, cls){
    if (!el || seen.indexOf(el) >= 0 || el.closest(".tour-grid,.carousel,.marquee,.page-head,.hero")) return;
    seen.push(el);
    if (el.getBoundingClientRect().top > fold) { el.classList.add(cls); io.observe(el); }
  }
  var q = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
  q("main h2").forEach(function(h){
    var a = h.previousElementSibling, b = h.nextElementSibling;
    if (a && a.classList.contains("label")) add(a, "rv");
    add(h, "rv");
    if (b && b.tagName === "P") add(b, "rv");
  });
  q("main .pbreak-line, main figure.showcase, main figure.fig, main .team-fig, main .bio .headshot, main .ref .shot").forEach(function(el){
    add(el, el.classList.contains("pbreak-line") ? "rv" : "rv-img");
  });
})();

/* Outreach logo strip: hold the loop until the strip is on screen, and start it at the point where Duke Energy and
   SePRO (the pair that opens the list) sit in the middle of the strip. Without JavaScript the loop simply runs from
   the start; with reduced motion the strip is a still row and this does nothing. */
(function(){
  var strip = document.querySelector(".marquee"), track = strip && strip.querySelector(".marquee-track");
  if (!track || !("IntersectionObserver" in window) || !window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var lists = track.querySelectorAll(".marquee-list"), pair = lists.length > 1 ? lists[1].querySelectorAll("li.key") : [];
  if (pair.length < 2) return;
  track.classList.add("is-waiting");
  function place(){
    var loop = lists[0].offsetWidth, dur = parseFloat(getComputedStyle(track).animationDuration) || 45;
    var mid = (pair[0].offsetLeft + pair[1].offsetLeft + pair[1].offsetWidth) / 2;   /* the pair, in the repeated list */
    var phase = ((mid - strip.clientWidth / 2) / loop) % 1;
    if (phase < 0) phase += 1;
    track.style.animationDelay = (-phase * dur).toFixed(2) + "s";
  }
  place();
  var io = new IntersectionObserver(function(es){
    if (es[0].isIntersecting) { place(); track.classList.remove("is-waiting"); io.disconnect(); }
  }, { threshold: 0.5 });
  io.observe(strip);
})();
