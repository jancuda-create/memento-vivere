/* MEMENTO VIVERE – main.js
   Menü (<dialog> mit Fallback), Video-Fassaden, gemeinsame Helfer.
   Keine Speicherung, keine Netzwerkanfragen. Alle Texte stammen aus dem HTML. */
(function () {
  'use strict';

  /* ---------- Rundgang-Menü [UI-04] (B7) ---------- */
  function initMenu() {
    var dialog = document.getElementById('menu');
    if (!dialog || typeof dialog.showModal !== 'function') {
      return; // Fallback: Links springen zur Liste #rundgang im Fußbereich
    }
    var opener = null;

    function open(e) {
      e.preventDefault();
      opener = e.currentTarget;
      dialog.showModal();
      var first = dialog.querySelector('.menu__list a');
      if (first) first.focus();
    }
    function close() {
      if (dialog.open) dialog.close();
    }

    var openers = document.querySelectorAll('[data-menu-open]');
    for (var i = 0; i < openers.length; i++) {
      openers[i].addEventListener('click', open);
      openers[i].setAttribute('role', 'button');
      openers[i].addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); this.click(); }
      });
    }
    var closer = dialog.querySelector('[data-menu-close]');
    if (closer) closer.addEventListener('click', close);

    // Klick auf den abgedunkelten Hintergrund schließt ebenfalls
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) close();
    });
    // Esc schließt nativ; Fokus danach zurück zur auslösenden Schaltfläche
    dialog.addEventListener('close', function () {
      if (opener && typeof opener.focus === 'function') opener.focus();
      opener = null;
    });
    // Link auf die aktuelle Seite: nur schließen
    var links = dialog.querySelectorAll('.menu__list a');
    for (var j = 0; j < links.length; j++) {
      links[j].addEventListener('click', function (e) {
        if (this.getAttribute('aria-current') === 'page') { e.preventDefault(); close(); }
      });
    }
  }

  /* ---------- "Zurück zum Rundgang" auf der Quellenseite (B7) ---------- */
  function initHistoryBack() {
    var el = document.querySelector('[data-history-back]');
    if (!el) return;
    el.addEventListener('click', function (e) {
      if (window.history.length > 1) {
        e.preventDefault();
        window.history.back();
      }
    });
  }

  /* ---------- Video-Fassaden (B9) ---------- */
  var VIDEO_TIMEOUT = 8000;

  function initVideos() {
    var videos = document.querySelectorAll('[data-video]');
    for (var i = 0; i < videos.length; i++) setupVideo(videos[i]);
  }

  function setupVideo(box) {
    var btn = box.querySelector('[data-video-load]');
    var frame = box.querySelector('.video__frame');
    var facade = box.querySelector('.video__facade');
    var error = box.querySelector('.video__error');
    var link = box.querySelector('.video__actions a');
    if (!btn || !frame || !facade || !error) return;

    function showError() {
      var iframe = frame.querySelector('iframe');
      if (iframe) iframe.parentNode.removeChild(iframe);
      if (!facade.parentNode) frame.appendChild(facade);
      var old = box.querySelector('.video__fallback-link');
      if (old) old.parentNode.removeChild(old);
      error.hidden = false;
    }

    btn.addEventListener('click', function () {
      error.hidden = true;
      if (navigator.onLine === false) { showError(); return; }

      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(box.getAttribute('data-video'));
      iframe.title = box.getAttribute('data-video-title') || '';
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('loading', 'lazy');
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      iframe.setAttribute('allow', 'encrypted-media; picture-in-picture; fullscreen');

      var loaded = false;
      var timer = window.setTimeout(function () { if (!loaded) showError(); }, VIDEO_TIMEOUT);
      iframe.addEventListener('load', function () { loaded = true; window.clearTimeout(timer); });

      frame.removeChild(facade);
      frame.appendChild(iframe);

      // Der Link "Auf YouTube öffnen" bleibt unter dem Video erreichbar
      if (link && !box.querySelector('.video__fallback-link')) {
        var keep = link.cloneNode(true);
        keep.className = 'btn btn--secondary video__fallback-link';
        box.insertBefore(keep, error);
      }
      iframe.focus();
    });
  }

  /* ---------- Druck: Vertiefungen öffnen (B11) ---------- */
  function initPrint() {
    var opened = [];
    window.addEventListener('beforeprint', function () {
      var d = document.querySelectorAll('details:not([open])');
      for (var i = 0; i < d.length; i++) { d[i].open = true; opened.push(d[i]); }
    });
    window.addEventListener('afterprint', function () {
      while (opened.length) opened.pop().open = false;
    });
  }

  function init() {
    initMenu();
    initHistoryBack();
    initVideos();
    initPrint();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
