/* Openframe — document model, tree helpers and style -> CSS mapping. */
(function (WB) {
  'use strict';
  const U = WB.util;
  const S = WB.schema;

  const IMAGE_PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs>' +
    '<rect width="1200" height="800" fill="url(#g)"/>' +
    '<g fill="#94a3b8"><circle cx="560" cy="340" r="46"/><path d="M470 520l120-140 90 100 60-60 100 120z"/></g>' +
    '<text x="600" y="610" font-family="system-ui,sans-serif" font-size="30" fill="#64748b" text-anchor="middle">Image placeholder</text>' +
    '</svg>');

  function defaultTheme() {
    return {
      colors: {
        primary: '#4f46e5', primaryDark: '#3730a3', accent: '#f97316', ink: '#0f172a',
        muted: '#64748b', surface: '#ffffff', canvas: '#f8fafc', border: '#e2e8f0'
      },
      fonts: { heading: 'space-grotesk', body: 'inter' }
    };
  }

  function newNode(type, patch) {
    const spec = S.ELEMENTS[type];
    if (!spec) throw new Error('Unknown element type: ' + type);
    const p = patch || {};
    const node = {
      id: U.uid(type.slice(0, 2)),
      type: type,
      name: p.name || spec.label,
      props: Object.assign({}, spec.defaults.props || {}, p.props || {}),
      styles: {
        base: Object.assign({}, spec.defaults.styles || {}, p.styles || {}),
        tablet: Object.assign({}, p.tablet || {}),
        mobile: Object.assign({}, p.mobile || {})
      },
      children: [],
      hidden: false,
      locked: false
    };
    if (p.children) node.children = p.children;
    if (p.hidden) node.hidden = true;
    if (p.locked) node.locked = true;
    return node;
  }

  function newPage(name, path) {
    return {
      id: U.uid('pg'),
      name: name || 'Page',
      path: path || '/',
      title: name || 'Page',
      description: '',
      nodes: []
    };
  }

  function newDoc(opts) {
    const o = opts || {};
    return {
      version: 1,
      name: o.name || 'Untitled site',
      theme: o.theme || defaultTheme(),
      pages: o.pages || [newPage('Home', '/')]
    };
  }

  /* ---- tree helpers ----------------------------------------------------- */

  function walk(nodes, fn, parent, page) {
    (nodes || []).forEach(function (node, index) {
      fn(node, parent, page, index);
      if (node.children && node.children.length) walk(node.children, fn, node, page);
    });
  }

  function find(doc, id) {
    let found = null;
    doc.pages.forEach(function (page) {
      walk(page.nodes, function (node, parent, pg, index) {
        if (!found && node.id === id) found = { node: node, parent: parent, page: pg, index: index, siblings: parent ? parent.children : pg.nodes };
      }, null, page);
    });
    return found;
  }

  function findPage(doc, id) {
    return doc.pages.filter(function (p) { return p.id === id; })[0] || null;
  }

  function cloneTree(node, freshIds) {
    const copy = JSON.parse(JSON.stringify(node));
    if (freshIds) {
      (function reid(n) {
        n.id = U.uid(n.type.slice(0, 2));
        n.children.forEach(reid);
      })(copy);
    }
    return copy;
  }

  function remove(doc, id) {
    const f = find(doc, id);
    if (!f) return null;
    f.siblings.splice(f.index, 1);
    return f.node;
  }

  function insert(doc, node, parentId, index) {
    let siblings = null;
    if (!parentId) {
      /* top level of the active page is resolved by the caller via doc._page */
      return false;
    }
    const f = find(doc, parentId);
    if (!f) return false;
    siblings = f.node.children;
    if (index === undefined || index === null || index > siblings.length) index = siblings.length;
    siblings.splice(index, 0, node);
    return true;
  }

  function insertAtPage(doc, pageId, node, index) {
    const page = findPage(doc, pageId);
    if (!page) return false;
    if (index === undefined || index === null || index > page.nodes.length) index = page.nodes.length;
    page.nodes.splice(index, 0, node);
    return true;
  }

  function canAccept(type) {
    const spec = S.ELEMENTS[type];
    return !!(spec && spec.container);
  }

  function isDescendant(doc, ancestorId, maybeChildId) {
    const f = find(doc, ancestorId);
    if (!f) return false;
    let hit = false;
    walk(f.node.children, function (n) {
      if (n.id === maybeChildId) hit = true;
    });
    return hit;
  }

  /* ---- styles ----------------------------------------------------------- */

  function mergeStyles(node, bp) {
    const out = Object.assign({}, node.styles.base || {});
    if (bp === 'tablet' || bp === 'mobile') Object.assign(out, node.styles.tablet || {});
    if (bp === 'mobile') Object.assign(out, node.styles.mobile || {});
    return out;
  }

  function tokenVar(name) {
    if (name === 'heading' || name === 'body') return 'var(--font-' + name + ')';
    const key = name.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); });
    return 'var(--color-' + key + ')';
  }

  function value(v, theme, mode) {
    if (typeof v === 'string' && v[0] === '$') {
      const key = v.slice(1);
      if (mode === 'export') return tokenVar(key);
      if (key === 'heading' || key === 'body') return S.fontStack(theme.fonts[key]);
      if (theme.colors[key]) return theme.colors[key];
      return v;
    }
    return v;
  }

  function px(v) { return typeof v === 'number' ? v + 'px' : v; }

  function alpha(v, a, theme, mode) {
    if (mode === 'export' && typeof v === 'string' && v[0] === '$') {
      return 'color-mix(in srgb, ' + tokenVar(v.slice(1)) + ' ' + Math.round(a * 100) + '%, transparent)';
    }
    return U.withAlpha(value(v, theme, 'editor'), a);
  }

  function toCss(node, theme, bp, mode) {
    const s = mergeStyles(node, bp);
    const o = {};
    function put(prop, v) {
      if (v === undefined || v === null || v === '') return;
      o[prop] = v;
    }
    const color = function (v) { return value(v, theme, mode); };

    put('display', s.display || (node.type === 'section' ? 'flex' : 'block'));

    if (s.display === 'flex') {
      put('flex-direction', s.direction || 'column');
      put('align-items', s.alignItems);
      put('justify-content', s.justifyContent);
      put('flex-wrap', s.wrap);
    }
    if (s.display === 'grid') {
      put('grid-template-columns', 'repeat(' + (s.columns || 2) + ', minmax(0, 1fr))');
      put('align-items', s.alignItems);
    }
    if (s.gap !== undefined && s.gap !== null) put('gap', px(s.gap));
    put('align-self', s.alignSelf === 'auto' ? null : s.alignSelf);

    if (s.width === 'full') put('width', '100%');
    else if (s.width === 'auto') put('width', 'auto');
    else if (s.width !== undefined && s.width !== null && s.width !== '') put('width', px(s.width));

    if (s.maxWidth) {
      put('max-width', px(s.maxWidth));
      if (['section', 'container', 'grid'].indexOf(node.type) !== -1 && !s.marL && !s.marR) {
        put('margin-left', 'auto');
        put('margin-right', 'auto');
      }
    }

    if (node.type === 'image') {
      if (s.minHeight) put('height', px(s.minHeight));
      put('object-fit', s.objectFit || 'cover');
    } else if (s.minHeight) {
      put('min-height', px(s.minHeight));
    }

    function spacing(prop, v) {
      if (v === undefined || v === null || v === '') return;
      put(prop, px(v));
    }
    spacing('padding-top', s.padT);
    spacing('padding-right', s.padR);
    spacing('padding-bottom', s.padB);
    spacing('padding-left', s.padL);
    spacing('margin-top', s.marT);
    spacing('margin-right', s.marR);
    spacing('margin-bottom', s.marB);
    spacing('margin-left', s.marL);
    if (s.push) put('margin-top', 'auto');

    if (s.fontFamily) put('font-family', color(s.fontFamily));
    if (s.fontSize) put('font-size', px(s.fontSize));
    if (s.weight) put('font-weight', s.weight);
    if (s.lineHeight) put('line-height', s.lineHeight);
    if (s.letterSpacing !== undefined && s.letterSpacing !== null) put('letter-spacing', px(s.letterSpacing));
    if (s.align) put('text-align', s.align);
    if (s.transform && s.transform !== 'none') put('text-transform', s.transform);
    if (s.color) put('color', color(s.color));

    if (node.type === 'divider') {
      put('border', '0');
      put('border-top', (s.borderWidth || 1) + 'px ' + (s.borderStyle || 'solid') + ' ' + color(s.borderColor || '$border'));
      put('height', '0');
    } else {
      if (s.borderWidth) {
        put('border-width', px(s.borderWidth));
        put('border-style', s.borderStyle || 'solid');
        put('border-color', color(s.borderColor || '$border'));
      }
      if (s.radius) put('border-radius', px(s.radius));
    }

    if (s.bg) put('background-color', color(s.bg));

    if (s.bgImage) {
      put('background-image', 'url("' + String(s.bgImage).replace(/"/g, '%22') + '")');
      put('background-size', s.bgSize || 'cover');
      put('background-position', 'center');
      put('background-repeat', 'no-repeat');
    }
    if (s.bgOverlay) {
      const layer = 'linear-gradient(' + alpha(s.bgOverlayColor || '$ink', s.bgOverlay, theme, mode) + ', ' +
        alpha(s.bgOverlayColor || '$ink', s.bgOverlay, theme, mode) + ')';
      const prior = o['background-image'];
      put('background-image', prior ? layer + ', ' + prior : layer);
      if (!s.bgImage && !o['background-size']) put('background-size', 'cover');
    }

    if (s.shadow && s.shadow !== 'none') put('box-shadow', S.SHADOWS[s.shadow] || s.shadow);
    if (s.opacity !== undefined && s.opacity !== null && s.opacity !== 1) put('opacity', s.opacity);
    if (s.hover && s.hover !== 'none' && s.hover !== 'underline') {
      put('transition', 'transform .2s ease, box-shadow .2s ease, opacity .2s ease');
    }
    if (node.type === 'spacer' && !s.minHeight) put('min-height', '48px');
    if (node.type === 'button' && s.display === 'inline-flex') put('text-decoration', 'none');
    if (node.type === 'heading' || node.type === 'text') {
      if (!o['white-space']) put('white-space', 'pre-wrap');
    }
    if (node.type === 'code') {
      if (!o['white-space']) put('white-space', 'pre-wrap');
    }

    /* every extra CSS property the inspector can set */
    S.CSS_PROPS.forEach(function (p) {
      const v = s[p.k];
      if (v === undefined || v === null || v === '') return;
      if (p.type === 'number') put(p.css, px(v));
      else if (p.type === 'unitless') put(p.css, String(v));
      else if (p.type === 'color') put(p.css, color(v));
      else put(p.css, String(v));
    });

    /* free-form CSS declarations typed by hand */
    if (s.customCSS) {
      String(s.customCSS).split(';').forEach(function (decl) {
        const i = decl.indexOf(':');
        if (i < 1) return;
        const k = decl.slice(0, i).trim();
        const v = decl.slice(i + 1).trim();
        if (!/^-?[a-zA-Z][a-zA-Z0-9-]*$/.test(k) || !v) return;
        o[k] = v;
      });
    }

    return o;
  }

  function pageFile(page) {
    let p = String(page.path || '').trim();
    if (!p || p === '/') return 'index.html';
    p = p.replace(/^\/+/, '');
    p = p.replace(/[^a-zA-Z0-9/_\-.]+/g, '-');
    if (!/\.html?$/i.test(p)) p += '.html';
    return p;
  }

  WB.model = {
    defaultTheme: defaultTheme,
    IMAGE_PLACEHOLDER: IMAGE_PLACEHOLDER,
    newNode: newNode, newPage: newPage, newDoc: newDoc,
    walk: walk, find: find, findPage: findPage, cloneTree: cloneTree,
    remove: remove, insert: insert, insertAtPage: insertAtPage,
    canAccept: canAccept, isDescendant: isDescendant,
    mergeStyles: mergeStyles, toCss: toCss, pageFile: pageFile,
    value: value, tokenVar: tokenVar
  };
})(window.WB = window.WB || {});
