/* MEMENTO VIVERE – interactions.js
   Alle zwölf Interaktionen nach Pflichtenheft B8, initialisiert über data-interaction.
   Grundsätze: Alle Rückmeldetexte stehen im HTML (Bereich [data-fb-root]); dieses Skript
   blendet sie nur passend ein. Keine Daten verlassen den Arbeitsspeicher; beim Verlassen
   der Seite wird jede Interaktion in den Ausgangszustand zurückgesetzt. */
(function () {
  'use strict';

  // Kurze Bedien-Texte, die das Pflichtenheft (B8) vorgibt
  var T = {
    fits: 'passt',
    notYet: 'noch nicht',
    fitsAssign: 'passt zu unserer Zuordnung',
    yourChoice: 'Deine Wahl: ',
    ourChoice: 'Unsere Zuordnung: ',
    sep: ' · ',
    necessary: 'notwendig',
    notNecessary: 'nicht notwendig'
  };

  /* ---------- Helfer ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function uiText(id) { return text($('[data-id="' + id + '"]')); }
  function show(el, on) { if (el) el.hidden = !on; }
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }

  function mark(target, label, kind) {
    var s = document.createElement('span');
    s.className = 'mark mark--' + kind;
    s.textContent = label;
    target.appendChild(s);
    return s;
  }
  function fbItems(root) { return $$('[data-fb]', root); }
  function hideAllFb(root) {
    fbItems(root).forEach(function (el) { el.hidden = true; });
    root.classList.remove('is-visible');
  }
  function showFb(root, key) {
    $$('[data-fb="' + key + '"]', root).forEach(function (el) { el.hidden = false; });
    root.classList.add('is-visible');
  }
  function setStatus(section, msg) {
    var st = $('[data-status]', section);
    if (!st) return;
    st.textContent = '';
    // kurzer Neusatz, damit Screenreader dieselbe Meldung erneut ansagen
    window.setTimeout(function () { st.textContent = msg || ''; }, 30);
  }
  function radiosValue(fieldset) {
    var c = $('input:checked', fieldset);
    return c ? parseInt(c.value, 10) : null;
  }
  function optionLabel(fieldset, value) {
    var input = $('input[value="' + value + '"]', fieldset);
    return input ? text($('.option__text', input.parentNode)) : '';
  }
  function uncheckAll(section) {
    $$('input[type="radio"], input[type="checkbox"]', section).forEach(function (i) { i.checked = false; });
  }
  function clearMarks(section) { $$('[data-mark]', section).forEach(clear); }
  function on(section, action, fn) {
    var b = $('[data-action="' + action + '"]', section);
    if (b) b.addEventListener('click', fn);
  }

  /* ---------- Zuordnung (ENTRY-13, S2-15) ---------- */
  function initAssign(section, fb) {
    var mode = section.getAttribute('data-assign-mode'); // reflect | compare
    var items = $$('fieldset[data-solution]', section);
    var check = $('[data-action="check"]', section);
    var devSource = $('[data-fb="dev"]', fb);

    function updateCheckState() {
      var any = items.some(function (f) { return radiosValue(f) !== null; });
      check.setAttribute('aria-disabled', any ? 'false' : 'true');
    }
    function reset() {
      uncheckAll(section); clearMarks(section); hideAllFb(fb); setStatus(section, ''); updateCheckState();
    }
    section.addEventListener('change', updateCheckState);

    on(section, 'check', function () {
      var answered = items.filter(function (f) { return radiosValue(f) !== null; });
      if (!answered.length) { setStatus(section, uiText('UI-13')); return; }
      setStatus(section, '');
      items.forEach(function (f) {
        var m = $('[data-mark]', f);
        clear(m);
        var v = radiosValue(f);
        var sol = parseInt(f.getAttribute('data-solution'), 10);
        if (mode === 'reflect') {
          var parts = [];
          if (v !== null) parts.push(T.yourChoice + optionLabel(f, v));
          parts.push(T.ourChoice + optionLabel(f, sol));
          mark(m, parts.join(T.sep), 'neutral');
        } else if (v !== null) {
          if (v === sol) {
            mark(m, T.fitsAssign, 'ok');
          } else {
            var p = document.createElement('span');
            p.className = 'int__mark-dev';
            p.textContent = text(devSource);
            m.appendChild(p);
          }
        }
      });
      showFb(fb, 'all');
    });
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Wissenscheck Furcht/Angst (S1-11) ---------- */
  function initQuiz(section, fb) {
    var items = $$('fieldset[data-solution]', section);
    function reset() { uncheckAll(section); clearMarks(section); hideAllFb(fb); setStatus(section, ''); }

    on(section, 'check', function () {
      var allAnswered = items.every(function (f) { return radiosValue(f) !== null; });
      if (!allAnswered) { setStatus(section, uiText('UI-13')); return; }
      setStatus(section, '');
      hideAllFb(fb);
      var allRight = true;
      items.forEach(function (f) {
        var m = $('[data-mark]', f);
        clear(m);
        var right = radiosValue(f) === parseInt(f.getAttribute('data-solution'), 10);
        if (!right) allRight = false;
        mark(m, right ? T.fits : T.notYet, right ? 'ok' : 'hint');
      });
      showFb(fb, allRight ? 'ok' : 'hint');
      showFb(fb, 'explain');
    });
    on(section, 'solve', function () {
      setStatus(section, '');
      hideAllFb(fb);
      items.forEach(function (f) {
        var m = $('[data-mark]', f);
        clear(m);
        mark(m, optionLabel(f, f.getAttribute('data-solution')), 'neutral');
      });
      showFb(fb, 'explain');
    });
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Haltungsfrage mit sofortiger Rückmeldung (S1-21, S3-15, S4-04) ---------- */
  function initChoice(section, fb) {
    function reset() { uncheckAll(section); hideAllFb(fb); setStatus(section, ''); }
    section.addEventListener('change', function (e) {
      if (!e.target || e.target.type !== 'radio') return;
      hideAllFb(fb);
      showFb(fb, e.target.value);
    });
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Mehrfachauswahl Bedürfnis-Check (S2-24) ---------- */
  function initMulti(section, fb) {
    var boxes = $$('input[type="checkbox"]', section);
    function reset() { uncheckAll(section); clearMarks(section); hideAllFb(fb); setStatus(section, ''); }
    on(section, 'check', function () {
      if (!boxes.some(function (b) { return b.checked; })) { setStatus(section, uiText('UI-13')); return; }
      setStatus(section, '');
      boxes.forEach(function (b) {
        var m = $('[data-mark]', b.parentNode);
        clear(m);
        var nec = b.getAttribute('data-necessary') === 'true';
        mark(m, nec ? T.necessary : T.notNecessary, nec ? 'neutral' : 'muted');
      });
      showFb(fb, 'all');
    });
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Beziehungskarten (S2-30) ---------- */
  function initCards(section) {
    var toggles = $$('[data-card-toggle]', section);
    function set(btn, open, animate) {
      var back = document.getElementById(btn.getAttribute('aria-controls'));
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (back) back.hidden = !open;
      var card = btn.parentNode;
      if (animate) {
        card.classList.remove('is-turning');
        void card.offsetWidth; // Animation neu starten
        card.classList.add('is-turning');
      }
    }
    toggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        set(btn, btn.getAttribute('aria-expanded') !== 'true', true);
      });
      btn.parentNode.addEventListener('animationend', function () { btn.parentNode.classList.remove('is-turning'); });
    });
    function reset() { toggles.forEach(function (b) { set(b, false, false); }); }
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Argument und Einwand (S4-09) ---------- */
  function initReveal(section, fb) {
    var buttons = $$('[data-reveal]', section);
    function set(btn, open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = btn.getAttribute(open ? 'data-label-hide' : 'data-label-show');
      var item = $('[data-fb="' + btn.getAttribute('data-reveal') + '"]', fb);
      show(item, open);
      var anyOpen = buttons.some(function (b) { return b.getAttribute('aria-expanded') === 'true'; });
      fb.classList.toggle('is-visible', anyOpen);
    }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { set(btn, btn.getAttribute('aria-expanded') !== 'true'); });
    });
    function reset() { buttons.forEach(function (b) { set(b, false); }); hideAllFb(fb); }
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Reiter Religionen-Vergleich (S4-15, WAI-ARIA Tabs) ---------- */
  function initTabs(section) {
    var wrap = $('[data-tabs]', section);
    var panels = $$('[data-tab-panel]', wrap);
    var list = document.createElement('div');
    list.className = 'tabs__list';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-labelledby', section.getAttribute('aria-labelledby'));
    var tabs = panels.map(function (panel, i) {
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'tabs__tab';
      tab.id = panel.id + '-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tab.textContent = text($('[data-tab-label]', panel));
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.setAttribute('tabindex', '0');
      tab.addEventListener('click', function () { select(i, false); });
      tab.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'Right') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'Left') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); select(n, true); }
      });
      list.appendChild(tab);
      return tab;
    });
    function select(idx, focus) {
      tabs.forEach(function (t, k) {
        var sel = k === idx;
        t.setAttribute('aria-selected', sel ? 'true' : 'false');
        t.setAttribute('tabindex', sel ? '0' : '-1');
        panels[k].hidden = !sel;
      });
      if (focus) tabs[idx].focus();
    }
    wrap.insertBefore(list, wrap.firstChild);
    wrap.classList.add('is-enhanced');
    select(0, false);
    function reset() { select(0, false); }
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Was nehme ich mit? – höchstens drei (END-04) ---------- */
  function initPick3(section, fb) {
    var boxes = $$('input[type="checkbox"]', section);
    var list = $('[data-fb-sentences]', fb);
    var order = [];
    var MAX = 3;
    var COMBOS = [['7', '8', 'c7-8'], ['1', '2', 'c1-2'], ['3', '6', 'c3-6']];

    section.addEventListener('change', function (e) {
      var b = e.target;
      if (!b || b.type !== 'checkbox') return;
      if (b.checked) {
        if (order.length >= MAX) {
          b.checked = false;
          setStatus(section, text($('[data-fb="max"]', fb)));
          return;
        }
        order.push(b.value);
      } else {
        order = order.filter(function (v) { return v !== b.value; });
      }
      setStatus(section, '');
    });

    on(section, 'summarize', function () {
      hideAllFb(fb);
      if (!order.length) { setStatus(section, text($('[data-fb="empty"]', fb))); return; }
      setStatus(section, '');
      showFb(fb, 'head');
      order.forEach(function (v) {
        var li = $('[data-fb="s' + v + '"]', fb);
        list.appendChild(li); // Auswahlreihenfolge
        li.hidden = false;
      });
      COMBOS.forEach(function (c) {
        if (order.indexOf(c[0]) > -1 && order.indexOf(c[1]) > -1) showFb(fb, c[2]);
      });
      showFb(fb, 'final');
    });

    function reset() {
      uncheckAll(section); order = []; hideAllFb(fb); setStatus(section, '');
      // ursprüngliche Reihenfolge 1–9 wiederherstellen
      for (var i = 1; i <= 9; i++) { var li = $('[data-fb="s' + i + '"]', fb); if (li) list.appendChild(li); }
    }
    on(section, 'reset', reset);
    return reset;
  }

  /* ---------- Privates Notizfeld (END-07) ---------- */
  function initNote(section) {
    var field = $('textarea', section);
    var counter = $('[data-counter]', section);
    var max = parseInt(field.getAttribute('maxlength'), 10) || 600;
    function update() { counter.textContent = field.value.length + '/' + max; }
    field.addEventListener('input', update);
    function reset() { field.value = ''; update(); }
    on(section, 'clear', function () { reset(); field.focus(); });
    return reset;
  }

  /* ---------- Start ---------- */
  var INIT = {
    assign: initAssign, quiz: initQuiz, choice: initChoice, multi: initMulti, cards: initCards,
    reveal: initReveal, tabs: initTabs, pick3: initPick3, note: initNote
  };
  var resets = [];

  function showError(section) {
    if ($('.int__error', section)) return;
    var p = document.createElement('p');
    p.className = 'int__error';
    p.setAttribute('role', 'alert');
    p.textContent = uiText('UI-12');
    section.appendChild(p);
  }

  function init() {
    $$('[data-interaction]').forEach(function (section) {
      try {
        var fn = INIT[section.getAttribute('data-interaction')];
        if (!fn) throw new Error('Unbekannter Interaktionstyp');
        var fb = $('[data-fb-root]', section);
        var reset = fn(section, fb);
        if (typeof reset === 'function') { reset(); resets.push(reset); }
      } catch (err) {
        showError(section);
        if (window.console && console.error) console.error(err);
      }
    });
  }

  function resetAll() {
    resets.forEach(function (r) { try { r(); } catch (e) { /* bewusst leer */ } });
  }
  // Nichts behalten: beim Verlassen und bei Rückkehr aus dem Verlaufs-Cache zurücksetzen
  window.addEventListener('pagehide', resetAll);
  window.addEventListener('pageshow', function (e) { if (e.persisted) resetAll(); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
