/* =============================================================
   P. Sri Sai Charan — cinematic portfolio interactions
   Vanilla JS, no dependencies. Motion respects reduced-motion.
   ============================================================= */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var slice = function (n) { return Array.prototype.slice.call(n); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------- Intro overlay ---------- */
  var intro = document.getElementById('intro');
  function dismissIntro() {
    if (!intro) return;
    intro.classList.add('gone');
    document.body.style.overflow = '';
    setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 900);
    intro = null;
  }
  if (intro) {
    if (reduce) {
      dismissIntro();
    } else {
      document.body.style.overflow = 'hidden';
      var introT = setTimeout(dismissIntro, 2600);
      intro.addEventListener('click', function () { clearTimeout(introT); dismissIntro(); });
    }
  }

  /* ---------- Nav scrolled + progress ---------- */
  var nav = document.getElementById('nav');
  var progress = document.getElementById('progress');
  var ticking = false;

  /* ---------- Film scrub ---------- */
  var film = document.getElementById('film');
  var filmRed = document.getElementById('filmRed');
  var filmCap = document.getElementById('filmCap');
  var pfill = document.getElementById('pfill');
  var pstages = Array.prototype.slice.call(document.querySelectorAll('#pipeline .pstage'));
  if (filmCap && !reduce) filmCap.style.opacity = 0;

  function updateFilm() {
    if (!film) return;
    var r = film.getBoundingClientRect();
    var total = film.offsetHeight - window.innerHeight;
    var p = clamp(-r.top / (total || 1), 0, 1);
    if (reduce) {
      if (filmCap) { filmCap.style.opacity = 1; filmCap.style.transform = 'none'; }
      if (pfill) pfill.style.width = '75%';
      pstages.forEach(function (s) { s.classList.add('on'); });
      return;
    }
    if (filmRed) filmRed.style.opacity = (0.22 + 0.55 * p);
    if (filmCap) {
      var ci = clamp((p - 0.08) / 0.22, 0, 1);
      filmCap.style.opacity = ci;
      filmCap.style.transform = 'translateY(' + (26 * (1 - ci)) + 'px)';
    }
    // scroll-told pipeline: fill the track and light each stage in sequence
    var fillP = clamp((p - 0.22) / 0.62, 0, 1);
    if (pfill) pfill.style.width = (fillP * 75) + '%';
    pstages.forEach(function (s, i) { s.classList.toggle('on', fillP >= i / 3 - 0.001); });
  }

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('scrolled', y > 40);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
    updateFilm();
    updateTimeline();
    ticking = false;
  }
  function reqScroll() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener('scroll', reqScroll, { passive: true });
  window.addEventListener('resize', reqScroll, { passive: true });

  /* ---------- Active section → nav links + rail ---------- */
  var navLinks = slice(document.querySelectorAll('.nav-links a'));
  var railLinks = slice(document.querySelectorAll('.rail a'));
  function setActive(id) {
    navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + id); });
    railLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + id); });
  }
  if ('IntersectionObserver' in window) {
    var secs = slice(document.querySelectorAll('main section[id], header[id]'));
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) setActive(en.target.id === 'hero' ? 'top' : en.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { if (s.id) secObs.observe(s); });
  }

  /* ---------- Reveal ---------- */
  var revealEls = slice(document.querySelectorAll('.rv'));
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var rvObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rvObs.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { rvObs.observe(el); });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var mobileMenu = document.getElementById('mobileMenu');
  var mobileClose = document.getElementById('mobileClose');
  function closeMenu() { if (mobileMenu) mobileMenu.classList.remove('open'); if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  function openMenu() { if (mobileMenu) mobileMenu.classList.add('open'); if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; }
  if (menuBtn) menuBtn.addEventListener('click', openMenu);
  if (mobileClose) mobileClose.addEventListener('click', closeMenu);
  if (mobileMenu) slice(mobileMenu.querySelectorAll('a')).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Project filters ---------- */
  var filters = slice(document.querySelectorAll('.filter'));
  var entries = slice(document.querySelectorAll('#flagship .entry'));
  var scards = slice(document.querySelectorAll('#more .scard, #concepts .scard'));
  function applyFilter(f) {
    function match(el) {
      if (f === 'all') return true;
      if (f === 'flagship') return el.getAttribute('data-flag') === 'flagship';
      if (f === 'shipped' || f === 'progress' || f === 'concept') return el.getAttribute('data-status') === f;
      return ((el.getAttribute('data-cat') || '').split(' ')).indexOf(f) !== -1;
    }
    entries.forEach(function (el) { el.classList.toggle('hide', !match(el)); });
    scards.forEach(function (el) { el.classList.toggle('hide', !match(el)); });
  }
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  /* ---------- Accordion case studies ---------- */
  slice(document.querySelectorAll('.entry-head')).forEach(function (head) {
    head.addEventListener('click', function () {
      var open = head.getAttribute('aria-expanded') === 'true';
      var panel = document.getElementById(head.getAttribute('aria-controls'));
      head.setAttribute('aria-expanded', open ? 'false' : 'true');
      if (panel) panel.classList.toggle('open', !open);
    });
  });

  /* ---------- About narrative highlight ---------- */
  var narr = document.getElementById('narrative');
  if (narr && !reduce && 'IntersectionObserver' in window) {
    var pObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('lit', en.isIntersecting); });
    }, { rootMargin: '-35% 0px -40% 0px' });
    slice(narr.querySelectorAll('p')).forEach(function (p) { pObs.observe(p); });
  } else if (narr) {
    slice(narr.querySelectorAll('p')).forEach(function (p) { p.classList.add('lit'); });
  }

  /* ---------- Timeline draw ---------- */
  var timeline = document.getElementById('timeline');
  var tlFill = document.getElementById('tlFill');
  var tlItems = timeline ? slice(timeline.querySelectorAll('.tl')) : [];
  function updateTimeline() {
    if (!timeline || !tlFill) return;
    var rect = timeline.getBoundingClientRect();
    var vh = window.innerHeight;
    var prog = clamp((vh * 0.5 - rect.top) / rect.height, 0, 1);
    tlFill.style.height = (prog * rect.height) + 'px';
    tlItems.forEach(function (it) {
      it.classList.toggle('on', it.getBoundingClientRect().top < vh * 0.55);
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (!reduce && window.matchMedia('(pointer:fine)').matches) {
    slice(document.querySelectorAll('.magnetic')).forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28 - 2) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- Contact form (mailto handoff) ---------- */
  var form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('cf-msg');
      var name = (document.getElementById('cf-name').value || '').trim();
      var email = (document.getElementById('cf-email').value || '').trim();
      var subject = (document.getElementById('cf-subject').value || '').trim();
      var body = (document.getElementById('cf-message').value || '').trim();
      if (!name || !email || !body) {
        if (msg) { msg.textContent = 'Please fill in your name, email and a message.'; msg.className = 'form-msg err'; }
        return;
      }
      window.location.href = 'mailto:psrisaicharan5@gmail.com'
        + '?subject=' + encodeURIComponent(subject || ('Portfolio message from ' + name))
        + '&body=' + encodeURIComponent(body + '\n\n— ' + name + ' (' + email + ')');
      if (msg) { msg.textContent = 'Opening your email app… if nothing happens, email psrisaicharan5@gmail.com directly.'; msg.className = 'form-msg ok'; }
    });
  }

  onScroll();
})();
