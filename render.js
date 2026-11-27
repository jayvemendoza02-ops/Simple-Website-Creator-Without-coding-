/* Openframe — turns the document into DOM for the canvas (and is mirror-tested
   against the exporter, which uses the same style mapping). */
(function (WB) {
  'use strict';
  const M = WB.model;
  const S = WB.schema;
  const U = WB.util;

  const TEXTY = ['heading', 'text', 'button', 'link', 'icon', 'label', 'summary', 'option',
    'listitem', 'cell', 'headercell', 'figcaption', 'blockquote', 'code'];

  function tagFor(node) {
    const p = node.props || {};
    if (node.type === 'heading') {
      const lvl = Math.min(6, Math.max(1, Number(p.level) || 2));
      return 'h' + lvl;
    }
    if (node.type === 'text') return 'p';
    if (node.type === 'button') return p.href ? 'a' : 'button';
    if (node.type === 'list') return p.ordered ? 'ol' : 'ul';
    if (node.type === 'icon') return 'span';
    if (node.type === 'divider') return 'hr';
    if (node.type === 'spacer') return 'div';
    if (node.type === 'section') return 'section';
    if (node.type === 'form') return 'form';
    return S.ELEMENTS[node.type] ? S.ELEMENTS[node.type].tag : 'div';
  }

  function applyStyles(el, node, theme, bp) {
    const css = M.toCss(node, theme, bp, 'editor');
    Object.keys(css).forEach(function (prop) { el.style.setProperty(prop, css[prop]); });
  }

  function setAttrs(el, node) {
    const p = node.props || {};
    const set = function (k, v) { if (v !== undefined && v !== null && v !== '') el.setAttribute(k, v); };

    if (node.type === 'input') {
      set('type', p.type || 'text');
      set('id', p.id); set('name', p.name); set('placeholder', p.placeholder);
      if (p.required) el.setAttribute('required', '');
    } else if (node.type === 'checkbox' || node.type === 'radio') {
      set('type', node.type);
      set('id', p.id); set('name', p.name);
      if (p.checked) el.setAttribute('checked', '');
    } else if (node.type === 'textarea') {
      set('id', p.id); set('name', p.name); set('placeholder', p.placeholder);
      if (p.rows) set('rows', p.rows);
      if (p.required) el.setAttribute('required', '');
    } else if (node.type === 'select') {
      set('id', p.id); set('name', p.name);
      if (p.multiple) el.setAttribute('multiple', '');
    } else if (node.type === 'option') {
      set('value', p.value || p.text || '');
    } else if (node.type === 'form') {
      set('action', p.action);
      set('method', p.method || 'post');
      set('target', p.target);
    } else if (node.type === 'video') {
      set('src', p.src); set('poster', p.poster);
      if (p.controls !== false) el.setAttribute('controls', '');
      if (p.autoplay) el.setAttribute('autoplay', '');
      if (p.loop) el.setAttribute('loop', '');
      if (p.muted) el.setAttribute('muted', '');
    } else if (node.type === 'audio') {
      set('src', p.src);
      if (p.controls !== false) el.setAttribute('controls', '');
      if (p.loop) el.setAttribute('loop', '');
    } else if (node.type === 'iframe') {
      set('src', p.src); set('title', p.title);
      if (p.height) set('height', p.height);
      el.setAttribute('loading', 'lazy');
    } else if (node.type === 'progress') {
      set('value', p.value || 0); set('max', p.max || 100);
    } else if (node.type === 'meter') {
      set('value', p.value || 0); set('max', p.max || 100);
      if (p.label) set('title', p.label);
    } else if (node.type === 'label') {
      set('for', p.for);
    }
  }

  function nodeEl(node, doc, bp) {
    const el = document.createElement(tagFor(node));
    el.className = 'wb-node wb-' + node.type;
    el.dataset.nodeId = node.id;
    el.dataset.type = node.type;

    applyStyles(el, node, doc.theme, bp);

    if (S.ELEMENTS[node.type] && S.ELEMENTS[node.type].container) el.dataset.accepts = '1';
    if (node.hidden) el.classList.add('is-hidden');
    if (node.locked) el.classList.add('is-locked');
    el.draggable = node.type !== 'embed' && !node.locked;

    if (node.styles.base.hover && node.styles.base.hover !== 'none') {
      el.classList.add('wb-hover-' + node.styles.base.hover);
    }
    if (node.styles.base.animation && node.styles.base.animation !== 'none') {
      el.dataset.anim = node.styles.base.animation;
    }

    const props = node.props || {};

    if (node.type === 'heading' || node.type === 'text') {
      el.innerHTML = U.inlineMd(props.text || '');
      el.style.whiteSpace = 'pre-wrap';
      el.classList.add('is-editable');
    } else if (node.type === 'button') {
      el.textContent = props.text || 'Button';
      if (props.href) el.setAttribute('href', props.href);
      else el.setAttribute('type', props.buttonType || 'button');
      el.classList.add('is-editable');
    } else if (node.type === 'link') {
      el.textContent = props.text || 'Link';
      el.setAttribute('href', props.href || '#');
      el.classList.add('is-editable');
    } else if (node.type === 'icon') {
      el.textContent = props.text || '✦';
      el.classList.add('is-editable');
    } else if (node.type === 'image') {
      el.src = props.src || M.IMAGE_PLACEHOLDER;
      el.alt = props.alt || '';
      el.draggable = false;
    } else if (node.type === 'embed') {
      el.innerHTML = props.html || '';
    } else if (node.type === 'textarea') {
      el.value = props.text || '';
    } else if (TEXTY.indexOf(node.type) !== -1) {
      el.innerHTML = U.inlineMd(props.text || '');
      el.classList.add('is-editable');
    }

    setAttrs(el, node);

    if (props.attrs) {
      U.parseAttrs(props.attrs).forEach(function (pair) {
        try { el.setAttribute(pair[0], pair[1]); } catch (e) { /* ignore */ }
      });
    }

    (node.children || []).forEach(function (child) {
      if (child.hidden) return;
      el.appendChild(nodeEl(child, doc, bp));
    });

    return el;
  }

  function page(pageEl, doc, page, bp) {
    pageEl.innerHTML = '';
    pageEl.style.background = doc.theme.colors.surface || '#ffffff';
    (page.nodes || []).forEach(function (node) {
      if (node.hidden) return;
      pageEl.appendChild(nodeEl(node, doc, bp));
    });
  }

  WB.render = { page: page, node: nodeEl, applyStyles: applyStyles, tagFor: tagFor };
})(window.WB = window.WB || {});
