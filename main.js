/* ============================================================
   P. Sri Sai Charan — portfolio interactions
   Vanilla JS, no dependencies. Motion respects reduced-motion.
   ============================================================ */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav: stuck state + scroll progress + active link ---------- */
  var nav = document.getElementById('nav');
  var progress = document.getElementById('progress');
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id], header[id]'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));

  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('stuck', y > 40);
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (docH > 0 ? (y / docH) * 100 : 0) + '%';

    var current = '';
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= 120) current = sections[i].id;
    }
    navLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var mobileMenu = document.getElementById('mobileMenu');
  var mobileClose = document.getElementById('mobileClose');
  function setMenu(open) {
    if (!mobileMenu) return;
    mobileMenu.classList.toggle('open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(true); });
  if (mobileClose) mobileClose.addEventListener('click', function () { setMenu(false); });
  if (mobileMenu) mobileMenu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Scroll reveal / scrub (cinematic motion on EVERY section) ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  var rvSmall = window.matchMedia('(max-width: 820px)').matches;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    /* Continuous, reversible scroll-scrub across every section — the same
       cinematic feel as the hero, page-wide. Content rises + fades as it
       enters and reverses on scroll-up; headings drift and gently zoom;
       labels and cards get a bounded parallax so the page reads in layers.
       Stays readable (only the lower edge fades) and runs only while
       scrolling (rAF-throttled). Motion is scaled down on small screens. */
    var mo = rvSmall ? 0.72 : 1;                          // motion scale (a touch gentler on phones)
    revealEls.forEach(function (el) { el.classList.add('in'); el.style.transition = 'none'; });
    var rvTops = new Array(revealEls.length);
    var rvH = new Array(revealEls.length);
    function clampR(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function bound(v, m) { return v > m ? m : (v < -m ? -m : v); }
    function scrubReveal() {
      var vh = window.innerHeight, i;
      for (i = 0; i < revealEls.length; i++) {            // read pass (batched → no layout thrash)
        var rect = revealEls[i].getBoundingClientRect();
        rvTops[i] = rect.top; rvH[i] = rect.height;
      }
      for (i = 0; i < revealEls.length; i++) {             // write pass (transforms only)
        var el = revealEls[i], cl = el.classList;
        var r = rvTops[i] / vh;
        var k = clampR((0.98 - r) / 0.30);                 // wider reveal band → more visible fade
        var rise = (1 - k) * 54 * mo;                      // bold entrance rise
        var c = bound((rvTops[i] + rvH[i] / 2) / vh - 0.5, 0.92);  // centre offset from mid-viewport
        var tf;
        if (cl.contains('h-sec')) {
          tf = 'translateY(' + (rise + c * 80 * mo).toFixed(1) + 'px) scale(' + (0.90 + 0.10 * k).toFixed(4) + ')';  // bold heading parallax + zoom
        } else if (cl.contains('label')) {
          tf = 'translateY(' + (rise + c * 58 * mo).toFixed(1) + 'px)';  // label drift
        } else if (cl.contains('scard')) {
          // strong entrance, but clear the transform once settled so the card hover-lift still works
          tf = k >= 1 ? '' : 'translateY(' + rise.toFixed(1) + 'px) scale(' + (0.965 + 0.035 * k).toFixed(4) + ')';
        } else if (cl.contains('entry') || cl.contains('fcard') ||
                   cl.contains('tl') || cl.contains('hack') || cl.contains('skgroup')) {
          tf = 'translateY(' + (rise + c * 26 * mo).toFixed(1) + 'px) scale(' + (0.965 + 0.035 * k).toFixed(4) + ')';  // depth parallax + lift
        } else {
          tf = (rise > 0.1) ? 'translateY(' + rise.toFixed(1) + 'px)' : 'none';
        }
        el.style.opacity = k.toFixed(3);
        el.style.transform = tf;
      }
    }
    var rvTick = false;
    function rvOnScroll() {
      if (!rvTick) { rvTick = true; requestAnimationFrame(function () { scrubReveal(); rvTick = false; }); }
    }
    window.addEventListener('scroll', rvOnScroll, { passive: true });
    window.addEventListener('resize', rvOnScroll, { passive: true });
    scrubReveal();
  }

  /* ---------- Hero typed effect ---------- */
  var typed = document.getElementById('typed');
  var phrases = [
    'I build the systems around the models.',
    'Developer intelligence · AI agents · modular architecture.',
    'From ML serving to knowledge graphs.',
    'Open to internships — SWE / ML / AI systems.'
  ];
  if (typed) {
    if (reduceMotion) {
      typed.textContent = phrases[0];
    } else {
      var pi = 0, ci = 0, deleting = false;
      var tick = function () {
        var p = phrases[pi];
        if (!deleting) {
          typed.textContent = p.slice(0, ++ci);
          if (ci === p.length) { setTimeout(function () { deleting = true; tick(); }, 2000); return; }
        } else {
          typed.textContent = p.slice(0, --ci);
          if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; }
        }
        setTimeout(tick, deleting ? 30 : 55);
      };
      setTimeout(tick, 900);
    }
  }

  /* ---------- Cinematic case-study overlay ---------- */
  var overlay, dialog, lastFocus;

  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }

  function buildOverlay() {
    overlay = document.createElement('div');
    overlay.className = 'cs-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Project case study');
    overlay.innerHTML = '<div class="cs-scrim" data-close></div><article class="cs-dialog" tabindex="-1"></article>';
    document.body.appendChild(overlay);
    dialog = overlay.querySelector('.cs-dialog');
    overlay.addEventListener('click', function (e) {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-close')) closeOverlay();
    });
    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('open')) return;
      if (e.key === 'Escape') { closeOverlay(); return; }
      if (e.key === 'Tab') trapTab(e);
    });
  }

  function trapTab(e) {
    var f = Array.prototype.filter.call(
      dialog.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null; }
    );
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function diagramHTML(entry) {
    var flow = entry.querySelector('.entry-detail .flow');
    if (flow) {
      var steps = Array.prototype.map.call(flow.querySelectorAll('b'), function (b) { return b.textContent; });
      if (!steps.length) return '';
      var inner = '', delay = 0;
      steps.forEach(function (s, idx) {
        inner += '<span class="cs-node lit" style="animation-delay:' + delay.toFixed(2) + 's">' + esc(s) + '</span>';
        delay += 0.12;
        if (idx < steps.length - 1) { inner += '<span class="cs-arrow" style="animation-delay:' + delay.toFixed(2) + 's">→</span>'; delay += 0.04; }
      });
      return '<div class="cs-diagram"><div class="cs-diagram-h">Architecture — pipeline</div><div class="cs-pipe">' + inner + '</div></div>';
    }
    var layers = entry.querySelectorAll('.entry-detail .layer');
    if (layers.length) {
      var li = '', d = 0;
      Array.prototype.forEach.call(layers, function (L) {
        var numEl = L.querySelector('.lnum'); var num = numEl ? numEl.textContent : '';
        var nameEl = L.querySelector('.lname'); var name = '', sub = '';
        if (nameEl) {
          var small = nameEl.querySelector('small'); sub = small ? small.textContent : '';
          name = (nameEl.childNodes[0] && nameEl.childNodes[0].textContent || nameEl.textContent).trim();
        }
        li += '<div class="cs-layer" style="animation-delay:' + d.toFixed(2) + 's"><span class="n">' + esc(num) +
          '</span><span class="t">' + esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></div>';
        d += 0.09;
      });
      return '<div class="cs-diagram"><div class="cs-diagram-h">Architecture — modules</div><div class="cs-layers">' + li + '</div></div>';
    }
    return '';
  }

  function render(num, statusHTML, title, pos, diagram, bodyHTML) {
    dialog.innerHTML =
      '<button class="cs-close" data-close aria-label="Close case study">✕ Close</button>' +
      '<div class="cs-head"><div class="cs-kicker">' + (num ? '<span class="cs-num">' + num + '</span>' : '') + statusHTML + '</div>' +
      '<h2 class="cs-title">' + title + '</h2>' + (pos ? '<p class="cs-pos">' + pos + '</p>' : '') + '</div>' +
      diagram + bodyHTML;
    openOverlay();
  }

  function openFromEntry(entry) {
    var g = function (sel) { var el = entry.querySelector(sel); return el ? el.innerHTML : ''; };
    var statusEl = entry.querySelector('.entry-right .status');
    var diagram = diagramHTML(entry);
    var src = entry.querySelector('.entry-detail .detail-body');
    var bodyHTML = '';
    if (src) {
      var clone = src.cloneNode(true);
      if (diagram) { var arch = clone.querySelector('.arch'); if (arch && arch.parentNode) arch.parentNode.removeChild(arch); }
      bodyHTML = '<div class="cs-body">' + clone.innerHTML + '</div>';
    }
    render(g('.entry-num'), statusEl ? statusEl.outerHTML : '', g('.entry-title'), g('.entry-pos'), diagram, bodyHTML);
  }

  function openFromCard(card) {
    var titleEl = card.querySelector('h3');
    var statusEl = card.querySelector('.status');
    var posEl = card.querySelector('.pos');
    var chips = card.querySelector('.chips');
    var links = card.querySelector('.scard-links');
    var body = '<div class="cs-body">';
    body += '<div class="detail-block"><span class="k">Overview</span><p>' + (posEl ? posEl.innerHTML : '') + '</p></div>';
    if (chips) body += '<div class="detail-block"><span class="k">Tech</span>' + chips.outerHTML + '</div>';
    if (links) body += links.outerHTML;
    body += '</div>';
    render('', statusEl ? statusEl.outerHTML : '', titleEl ? titleEl.innerHTML : '', '', '', body);
  }

  function openOverlay() {
    lastFocus = document.activeElement;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    overlay.scrollTop = 0;
    var close = dialog.querySelector('.cs-close');
    if (close) close.focus();
  }
  function closeOverlay() {
    if (!overlay) return;
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  buildOverlay();

  /* Flagship entries → cinematic case study */
  Array.prototype.slice.call(document.querySelectorAll('.entry-head')).forEach(function (head) {
    head.setAttribute('aria-haspopup', 'dialog');
    head.removeAttribute('aria-expanded');
    head.addEventListener('click', function () {
      var entry = head.closest('.entry');
      if (entry) openFromEntry(entry);
    });
  });

  /* Compact cards → case study (with glow + view cue), links still work */
  Array.prototype.slice.call(document.querySelectorAll('.scard')).forEach(function (card) {
    var glow = document.createElement('span'); glow.className = 'glow'; glow.setAttribute('aria-hidden', 'true');
    card.insertBefore(glow, card.firstChild);

    var cue = document.createElement('button');
    cue.className = 'view-cue'; cue.type = 'button';
    cue.innerHTML = 'View case study <span aria-hidden="true">→</span>';
    cue.addEventListener('click', function (e) { e.stopPropagation(); openFromCard(card); });
    card.appendChild(cue);

    card.addEventListener('click', function (e) {
      if (e.target.closest('a') || e.target.closest('.view-cue')) return;
      openFromCard(card);
    });
  });

  /* ---------- Pointer-tracked hover glow (fine pointers only, flat) ---------- */
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer) {
    Array.prototype.slice.call(document.querySelectorAll('.scard')).forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var glow = el.querySelector('.glow');
        if (!glow) return;
        var r = el.getBoundingClientRect();
        glow.style.left = (e.clientX - r.left) + 'px';
        glow.style.top = (e.clientY - r.top) + 'px';
      });
    });
  }

  /* ---------- Project filter ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('.filter'));
  var items = Array.prototype.slice.call(document.querySelectorAll('.entry[data-status], .scard[data-status]'));
  var bands = [
    { grid: document.getElementById('flagship'), label: null },
    { grid: document.getElementById('more'), label: null },
    { grid: document.getElementById('concepts'), label: null }
  ];
  bands.forEach(function (b) { if (b.grid) b.label = b.grid.previousElementSibling; });

  function matches(item, f) {
    if (f === 'all') return true;
    if (f === 'flagship') return item.getAttribute('data-flag') === 'flagship';
    if (f === 'shipped' || f === 'progress' || f === 'concept') return item.getAttribute('data-status') === f;
    var cat = ' ' + (item.getAttribute('data-cat') || '') + ' ';
    if (f === 'ai') return cat.indexOf(' ai ') > -1 || cat.indexOf(' ml ') > -1;
    return cat.indexOf(' ' + f + ' ') > -1;
  }

  function applyFilter(f) {
    items.forEach(function (item) {
      var show = matches(item, f);
      item.classList.toggle('hide', !show);
    });
    // Hide a band's label when the band has no visible items
    bands.forEach(function (b) {
      if (!b.grid || !b.label) return;
      var anyVisible = Array.prototype.some.call(b.grid.children, function (c) { return !c.classList.contains('hide'); });
      b.label.style.display = anyVisible ? '' : 'none';
    });
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  /* ---------- Contact form (FormSubmit AJAX) ---------- */
  var form = document.getElementById('contactForm');
  var msg = document.getElementById('cf-msg');
  var submitBtn = document.getElementById('cf-submit');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        subject: form.subject.value.trim() || 'Portfolio contact',
        message: form.message.value.trim(),
        _template: 'table'
      };
      msg.className = 'form-msg';
      msg.textContent = 'Sending…';
      submitBtn.disabled = true;

      fetch('https://formsubmit.co/ajax/psrisaicharan5@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (res) {
          if (res && (res.success === true || res.success === 'true')) {
            msg.className = 'form-msg ok';
            msg.textContent = '✓ Message sent — I\'ll get back to you.';
            form.reset();
          } else {
            msg.className = 'form-msg err';
            msg.textContent = (res && res.message)
              ? res.message
              : 'Could not send right now — please email psrisaicharan5@gmail.com directly.';
          }
        })
        .catch(function () {
          msg.className = 'form-msg err';
          msg.textContent = 'Network error — please email psrisaicharan5@gmail.com directly.';
        })
        .finally(function () { submitBtn.disabled = false; });
    });
  }
})();

/* ============================================================
   Cinematic scroll-told hero — still-scrub (Ken-Burns + parallax)
   The pinned hero is driven by ONE smoothed scroll value, so the
   push-in, copy drift and fade hand-off all reverse on scroll-up.
   No video, no 3D. Static layout handles mobile / reduced-motion.
   ============================================================ */
(function () {
  'use strict';
  var cinema = document.getElementById('heroCinema');
  if (!cinema) return;
  var pin  = cinema.querySelector('.hero-pin');
  var copy = cinema.querySelector('.hero-copy');
  var img  = cinema.querySelector('.hero-photo img');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var noPin  = window.matchMedia('(max-width: 820px)').matches;
  if (reduce || noPin || !pin) return;   // CSS static layout covers these

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var top = 0, dist = 1;
  function measure() {
    var r = cinema.getBoundingClientRect();
    top = r.top + window.scrollY;
    dist = Math.max(1, cinema.offsetHeight - window.innerHeight);
  }
  measure();
  window.addEventListener('resize', measure, { passive: true });

  var target = clamp((window.scrollY - top) / dist);
  var p = target, applied = -1;
  window.addEventListener('scroll', function () {
    target = clamp((window.scrollY - top) / dist);
  }, { passive: true });

  function apply(v) {
    var eo = 1 - Math.pow(1 - v, 3);
    if (img)  img.style.transform  = 'scale(' + (1.06 + 0.16 * eo).toFixed(4) + ') translateY(' + (-v * 20).toFixed(1) + 'px)';
    if (copy) copy.style.transform = 'translateY(' + (-v * 42).toFixed(1) + 'px)';
    var ex = clamp((v - 0.72) / 0.28);
    pin.style.opacity = (1 - ex * 0.5).toFixed(3);
    pin.style.transform = 'translateY(' + (-ex * 42).toFixed(1) + 'px)';
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    p += (target - p) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - p) < 0.0004) p = target;
    if (p !== applied) { apply(p); applied = p; }
    requestAnimationFrame(frame);
  }
  apply(p); applied = p;
  requestAnimationFrame(frame);
})();
