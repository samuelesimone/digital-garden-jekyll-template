/*
 * Renders LaTeX in notes with KaTeX (self-hosted in /assets/vendor/katex).
 *
 * Delimiters: $...$ and \(...\) inline, $$...$$ and \[...\] display.
 * (Kramdown turns $$...$$ in Markdown into \(...\) or \[...\] before this runs.)
 *
 * Custom macro: \annot{id}{expr} tags part of a formula for interactive-math.js.
 * It expands to KaTeX's \htmlData, which is only trusted for a single
 * `annot` attribute with a safe id: no other HTML can be injected from LaTeX.
 */
(function () {
  'use strict';

  if (typeof renderMathInElement !== 'function') {
    console.warn('[math] KaTeX auto-render not loaded; formulas left as text.');
    return;
  }

  var ANNOT_ID = /^[A-Za-z][\w-]*$/;

  function isTrusted(ctx) {
    if (ctx.command !== '\\htmlData') return false;
    var keys = Object.keys(ctx.attributes || {});
    return keys.length === 1 && keys[0] === 'data-annot' &&
      ANNOT_ID.test(ctx.attributes['data-annot']);
  }

  var root = document.querySelector('article') || document.body;

  renderMathInElement(root, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '\\(', right: '\\)', display: false },
      { left: '$', right: '$', display: false }
    ],
    macros: {
      '\\annot': '\\htmlData{annot=#1}{#2}'
    },
    trust: isTrusted,
    strict: function (errorCode) {
      return errorCode === 'htmlExtension' ? 'ignore' : 'warn';
    },
    throwOnError: false
  });
})();
