/* ISCOL 2026 event photos: homepage carousel + full-screen lightbox (no dependencies). */
(function () {
  'use strict';

  /* ---------- Lightbox ---------- */
  var items = [];
  var current = 0;
  var lastFocus = null;
  var box = null, boxImg = null, boxCount = null;

  function buildLightbox() {
    box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Photo viewer');
    box.hidden = true;
    box.innerHTML =
      '<button class="lightbox-btn lightbox-close" aria-label="Close">&times;</button>' +
      '<button class="lightbox-btn lightbox-prev" aria-label="Previous photo">&#8249;</button>' +
      '<img class="lightbox-img" alt="" />' +
      '<button class="lightbox-btn lightbox-next" aria-label="Next photo">&#8250;</button>' +
      '<div class="lightbox-count" aria-live="polite"></div>';
    document.body.appendChild(box);
    boxImg = box.querySelector('.lightbox-img');
    boxCount = box.querySelector('.lightbox-count');

    box.querySelector('.lightbox-close').addEventListener('click', close);
    box.querySelector('.lightbox-prev').addEventListener('click', function () { show(current - 1); });
    box.querySelector('.lightbox-next').addEventListener('click', function () { show(current + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });

    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(current - 1);
      else if (e.key === 'ArrowRight') show(current + 1);
    });

    var startX = null;
    box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  function show(i) {
    current = (i + items.length) % items.length;
    var a = items[current];
    var img = a.querySelector('img');
    boxImg.src = a.getAttribute('href');
    boxImg.alt = img ? img.alt : '';
    boxCount.textContent = (current + 1) + ' / ' + items.length;
    // Preload neighbours for snappy navigation
    [current + 1, current - 1].forEach(function (j) {
      var n = items[(j + items.length) % items.length];
      (new Image()).src = n.getAttribute('href');
    });
  }

  function open(group, i) {
    items = group;
    lastFocus = document.activeElement;
    box.hidden = false;
    document.body.classList.add('lightbox-open');
    show(i);
    box.querySelector('.lightbox-close').focus();
  }

  function close() {
    box.hidden = true;
    boxImg.removeAttribute('src');
    document.body.classList.remove('lightbox-open');
    if (lastFocus) lastFocus.focus();
  }

  function initLightboxGroups() {
    document.querySelectorAll('[data-lightbox]').forEach(function (group) {
      var links = Array.prototype.slice.call(group.querySelectorAll('a.lb-item'));
      links.forEach(function (a, i) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          open(links, i);
        });
      });
    });
  }

  /* ---------- Carousel ---------- */
  function initCarousel(root) {
    var track = root.querySelector('.carousel-track');
    var slides = track.querySelectorAll('.carousel-slide');
    var counter = root.querySelector('.carousel-count');
    var prev = root.querySelector('.carousel-prev');
    var next = root.querySelector('.carousel-next');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null;

    function index() { return Math.round(track.scrollLeft / track.clientWidth); }
    function go(i) {
      var n = (i + slides.length) % slides.length;
      track.scrollTo({ left: n * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    function update() { if (counter) counter.textContent = (index() + 1) + ' / ' + slides.length; }

    prev.addEventListener('click', function () { stop(); go(index() - 1); });
    next.addEventListener('click', function () { stop(); go(index() + 1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { stop(); go(index() - 1); }
      else if (e.key === 'ArrowRight') { stop(); go(index() + 1); }
    });

    function start() {
      if (reduceMotion || timer) return;
      timer = window.setInterval(function () {
        if (!document.hidden && box.hidden) go(index() + 1);
      }, 5000);
    }
    function stop() { window.clearInterval(timer); timer = null; }

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    track.addEventListener('touchstart', stop, { passive: true });

    update();
    start();
  }

  document.addEventListener('DOMContentLoaded', function () {
    buildLightbox();
    initLightboxGroups();
    document.querySelectorAll('.carousel').forEach(initCarousel);
  });
})();
