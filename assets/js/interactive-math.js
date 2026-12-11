/*
 * Interactive math annotations.
 *
 * Every element with data-annot="<id>" (formula parts via \annot, text via
 * \annottext) is linked to the definition <id> from the note's front matter.
 * Hover, focus or tap highlights every occurrence of the same id and shows a
 * tooltip with its title and description.
 *
 * Runs after math.js (both are `defer`, so execution order is guaranteed).
 * Author text is only ever inserted with textContent, never innerHTML.
 */
(function () {
  'use strict';

  var dataEl = document.getElementById('annot-definitions');
  if (!dataEl) return;

  var defs;
  try {
    defs = JSON.parse(dataEl.textContent);
  } catch (e) {
    console.warn('[interactive-math] Could not parse annotation definitions:', e);
    return;
  }
  if (!defs || typeof defs !== 'object' || Array.isArray(defs)) defs = {};

  var root = document.querySelector('article') || document.body;
  var elements = root.querySelectorAll('[data-annot]');
  if (!elements.length) return;

  var ANNOT_ID = /^[A-Za-z][\w-]*$/;
  var PALETTE = ['#bfdbfe', '#fde68a', '#bbf7d0', '#fbcfe8',
                 '#ddd6fe', '#fed7aa', '#a5f3fc', '#fecaca'];

  // ---- Definitions: colours and screen-reader descriptions -----------------

  var colorFor = {};
  var descBox = document.createElement('div');
  descBox.hidden = true;
  document.body.appendChild(descBox);

  Object.keys(defs).forEach(function (id, i) {
    if (!ANNOT_ID.test(id)) {
      console.warn('[interactive-math] Invalid annotation id "' + id + '"');
      return;
    }
    var d = defs[id] || {};
    var c = d.color;
    colorFor[id] = (typeof c === 'string' && window.CSS && CSS.supports('color', c))
      ? c : PALETTE[i % PALETTE.length];

    var desc = document.createElement('span');
    desc.id = 'annot-desc-' + id;
    desc.textContent = [d.title, d.description].filter(Boolean).join(': ');
    descBox.appendChild(desc);
  });

  // ---- Annotated elements ---------------------------------------------------

  var byId = {};
  Array.prototype.forEach.call(elements, function (el) {
    var id = el.getAttribute('data-annot');
    if (!colorFor[id]) {
      console.warn('[interactive-math] No definition for annotation "' + id + '"');
      el.classList.add('annot-missing');
      return;
    }
    el.classList.add('annot');
    el.style.setProperty('--annot-color', colorFor[id]);
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-describedby', 'annot-desc-' + id);
    (byId[id] = byId[id] || []).push(el);

    // KaTeX hides its visual HTML from screen readers and exposes MathML
    // instead. Focusable elements must not live in an aria-hidden subtree, so
    // for annotated formulas swap which half assistive technology sees.
    var html = el.closest('.katex-html');
    if (html && html.getAttribute('aria-hidden') === 'true') {
      html.removeAttribute('aria-hidden');
      var mathml = html.parentNode.querySelector('.katex-mathml');
      if (mathml) mathml.setAttribute('aria-hidden', 'true');
    }
  });

  // ---- Tooltip --------------------------------------------------------------

  var tip = document.createElement('div');
  tip.className = 'annot-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  var tipTitle = document.createElement('strong');
  var tipBody = document.createElement('p');
  tip.appendChild(tipTitle);
  tip.appendChild(tipBody);
  document.body.appendChild(tip); // outside any overflow:hidden container

  var active = null;   // element the tooltip belongs to
  var pinned = false;  // opened by click/tap/Enter: survives pointer leaving
  var hideTimer = null;

  function setHighlight(id, on) {
    (byId[id] || []).forEach(function (el) {
      el.classList.toggle('annot-active', on);
    });
  }

  function position(el) {
    var gap = 8, margin = 8;
    var r = el.getBoundingClientRect();
    var t = tip.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var left = r.left + r.width / 2 - t.width / 2;
    left = Math.max(margin, Math.min(left, vw - t.width - margin));
    var top = r.top - t.height - gap;          // prefer above
    if (top < margin) top = r.bottom + gap;    // flip below near the top edge
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function show(el, pin) {
    clearTimeout(hideTimer);
    if (active && active !== el) hideNow();
    var id = el.getAttribute('data-annot');
    var d = defs[id] || {};
    active = el;
    pinned = !!pin;
    tipTitle.textContent = d.title || id;
    tipBody.textContent = d.description || '';
    tipBody.hidden = !d.description;
    tip.style.setProperty('--annot-color', colorFor[id]);
    tip.hidden = false;
    position(el);
    setHighlight(id, true);
    el.setAttribute('aria-expanded', 'true');
  }

  function hideNow() {
    clearTimeout(hideTimer);
    if (!active) return;
    setHighlight(active.getAttribute('data-annot'), false);
    active.setAttribute('aria-expanded', 'false');
    active = null;
    pinned = false;
    tip.hidden = true;
  }

  function hideSoon() {
    if (pinned) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideNow, 150); // time to move pointer onto tooltip
  }

  function annotFrom(node) {
    return node && node.closest ? node.closest('.annot') : null;
  }

  // Mouse / pen hover (touch has no hover: it goes through click below)
  root.addEventListener('pointerover', function (e) {
    var el = annotFrom(e.target);
    if (!el || e.pointerType === 'touch' || pinned) return;
    show(el, false);
  });
  root.addEventListener('pointerout', function (e) {
    var el = annotFrom(e.target);
    if (!el || e.pointerType === 'touch') return;
    var to = e.relatedTarget;
    if (to && (el.contains(to) || tip.contains(to))) return;
    hideSoon();
  });
  tip.addEventListener('pointerenter', function () { clearTimeout(hideTimer); });
  tip.addEventListener('pointerleave', hideSoon);

  // Keyboard focus
  root.addEventListener('focusin', function (e) {
    var el = annotFrom(e.target);
    if (el && el !== active) show(el, false);
  });
  root.addEventListener('focusout', function (e) {
    if (!annotFrom(e.target)) return;
    if (annotFrom(e.relatedTarget)) return; // focusin will take over
    hideNow();
  });

  // Click / tap / Enter / Space toggle a pinned tooltip
  function toggle(el) {
    if (active === el && pinned) hideNow();
    else show(el, true);
  }
  root.addEventListener('click', function (e) {
    var el = annotFrom(e.target);
    if (el) toggle(el);
  });
  root.addEventListener('keydown', function (e) {
    var el = annotFrom(e.target);
    if (el && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      toggle(el);
    }
  });

  // Dismiss: Escape, click/tap outside
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') hideNow();
  });
  document.addEventListener('click', function (e) {
    if (active && !annotFrom(e.target) && !tip.contains(e.target)) hideNow();
  });

  // Keep the tooltip attached while the page moves
  function reposition() { if (active) position(active); }
  window.addEventListener('scroll', reposition, { passive: true });
  window.addEventListener('resize', reposition);
})();
