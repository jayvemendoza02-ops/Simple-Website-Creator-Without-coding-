/* Openframe — small shared helpers. */
(function (WB) {
  'use strict';

  const uid = function (prefix) {
    return (prefix || 'n') + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
  };

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Tiny hyperscript: h('div', {class:'x', onclick:fn, dataset:{a:1}}, 'text') */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    const a = attrs || {};
    Object.keys(a).forEach(function (k) {
      const v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') {
        Object.keys(v).forEach(function (p) { el.style.setProperty(p, v[p]); });
      } else if (k === 'dataset') {
        Object.keys(v).forEach(function (p) { el.dataset[p] = v[p]; });
      } else if (k.slice(0, 2) === 'on' && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else {
        el.setAttribute(k, v === true ? '' : v);
      }
    });
    for (let i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }

  function append(el, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(el, c); }); return; }
    if (child instanceof Node) el.appendChild(child);
    else el.appendChild(document.createTextNode(String(child)));
  }

  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  const slugify = function (s, fallback) {
    const out = String(s || '').toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return out || (fallback || 'block');
  };

  const clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };

  function debounce(fn, ms) {
    let t = 0;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  /* Inline markdown: **bold**, *italic*, `code`, [label](url), line breaks. */
  function inlineMd(text) {
    let out = esc(text);
    out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    out = out.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, function (m, label, href) {
      const safe = /^(https?:\/\/|mailto:|tel:|\/|#|\.)/i.test(href);
      if (!safe) return label;
      return '<a href="' + href + '">' + label + '</a>';
    });
    return out;
  }

  function withAlpha(color, alpha) {
    const a = clamp(Number(alpha) || 0, 0, 1);
    const c = String(color || '#000000').trim();
    if (c[0] === '#') {
      let hex = c.slice(1);
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
        return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + a + ')';
      }
    }
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1].split(',').map(function (x) { return x.trim(); });
      return 'rgba(' + p[0] + ', ' + p[1] + ', ' + p[2] + ', ' + a + ')';
    }
    return c;
  }

  function parseAttrs(str) {
    const out = [];
    String(str || '').replace(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g, function (m, name, value) {
      const n = name.toLowerCase();
      if (n.indexOf('data-') === 0 || n.indexOf('aria-') === 0 || n === 'role') {
        out.push([n, value === undefined ? '' : value]);
      }
      return m;
    });
    return out;
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    ta.remove();
  }

  WB.util = {
    uid: uid, $: $, $$: $$, h: h, append: append, esc: esc, slugify: slugify,
    clamp: clamp, debounce: debounce, inlineMd: inlineMd, withAlpha: withAlpha,
    parseAttrs: parseAttrs, download: download, copy: copy
  };
})(window.WB = window.WB || {});
