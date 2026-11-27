/* Openframe — the right-hand inspector, generated from the style schema. */
(function (WB) {
  'use strict';
  const M = WB.model;
  const S = WB.schema;
  const U = WB.util;
  const ui = WB.ui;
  const h = U.h;

  const state = { root: null, tab: 'design' };

  function mount(root) {
    state.root = root;
    render();
  }

  function chain(doc, id) {
    const out = [];
    let f = M.find(doc, id);
    while (f && f.parent) {
      out.unshift(f.parent);
      f = M.find(doc, f.parent.id);
    }
    return out;
  }

  function hasOverride(node, key) {
    const bp = WB.store.breakpoint;
    if (bp === 'desktop') return false;
    return Object.prototype.hasOwnProperty.call(node.styles[bp] || {}, key);
  }

  function setStyle(key, value) {
    const id = WB.store.selectedId;
    const bp = WB.store.breakpoint;
    if (!id) return;
    WB.store.update('style', function (doc) {
      const f = M.find(doc, id);
      if (!f) return;
      const node = f.node;
      if (!node.styles[bp]) node.styles[bp] = {};
      if (bp === 'desktop') {
        if (value === undefined || value === null || value === '') delete node.styles.base[key];
        else node.styles.base[key] = value;
      } else {
        const inherited = Object.assign({}, node.styles.base, bp === 'mobile' ? node.styles.tablet : {})[key];
        if (value === undefined || value === null || value === '' || value === inherited) delete node.styles[bp][key];
        else node.styles[bp][key] = value;
      }
    }, { coalesce: 'style:' + id + ':' + bp + ':' + key });
  }

  function setProp(key, value) {
    const id = WB.store.selectedId;
    WB.store.update('content', function (doc) {
      const f = M.find(doc, id);
      if (f) f.node.props[key] = value;
    }, { coalesce: 'prop:' + id + ':' + key });
  }

  function pageUpdate(patch, coalesce) {
    WB.store.update('page', function (doc) {
      const page = M.findPage(doc, WB.store.pageId);
      if (!page) return;
      Object.keys(patch).forEach(function (k) { page[k] = patch[k]; });
    }, { coalesce: coalesce });
  }

  function hrefControl(node, val) {
    const input = ui.text({
      value: val || '',
      placeholder: '#features or about.html',
      onChange: function (v) { setProp('href', v); }
    });

    const pages = WB.store.doc && WB.store.doc.pages ? WB.store.doc.pages : [];
    if (!pages.length) return input;

    const options = [['', 'Custom URL / anchor']].concat(pages.map(function (page) {
      const href = M.pageFile(page);
      return [href, page.name + ' (' + href + ')'];
    }));

    const match = pages.find(function (page) {
      const href = M.pageFile(page);
      return String(val || '') === href || String(val || '') === page.path || String(val || '') === ('/' + page.path).replace(/\/+/g, '/');
    });

    const select = ui.select({
      options: options,
      value: match ? M.pageFile(match) : (String(val || '') || ''),
      onChange: function (v) {
        const next = v || '';
        input.value = next;
        setProp('href', next);
      }
    });

    const wrap = h('div', { class: 'stack' }, input, select);
    return wrap;
  }

  function fieldFor(node, styles, f) {
    const key = f.k;
    const val = styles[key];
    const reset = hasOverride(node, key) ? function () {
      setStyle(key, undefined);
      render();
    } : null;
    let control = null;

    if (f.type === 'segmented') {
      control = ui.segmented({ options: f.options, value: val, small: true, onChange: function (v) { setStyle(key, v); } });
    } else if (f.type === 'select') {
      control = ui.select({ options: f.options, value: val, onChange: function (v) { setStyle(key, v); } });
    } else if (f.type === 'number') {
      control = ui.number({
        value: val, min: f.min, max: f.max, step: f.step, unit: f.unit,
        onChange: function (v) { setStyle(key, v); }
      });
    } else if (f.type === 'color') {
      control = ui.color({ value: val, theme: WB.store.doc.theme, allowNone: true, onChange: function (v) { setStyle(key, v); } });
    } else if (f.type === 'range') {
      control = ui.range({ value: val, min: f.min, max: f.max, step: f.step, suffix: '%', scale: 100, onChange: function (v) { setStyle(key, v); } });
    } else if (f.type === 'toggle') {
      control = ui.toggle({ value: !!val, onChange: function (v) { setStyle(key, v); } });
    } else if (f.type === 'text') {
      if (key === 'href' && (node.type === 'button' || node.type === 'link')) control = hrefControl(node, val || '');
      else control = ui.text({ value: val || '', placeholder: f.placeholder, onChange: function (v) { setStyle(key, v); } });
    } else if (f.type === 'code') {
      control = ui.textarea({ value: val || '', rows: 4, mono: true, onChange: function (v) { setStyle(key, v); } });
    }
    return ui.field(f.label, control, { reset: reset });
  }

  /* ---- custom widgets ---------------------------------------------------- */

  function spacingWidget(node, s) {
    const wrap = h('div', { class: 'spacing-widget' });
    let linked = true;

    function rows(prefix, label) {
      const box = h('div', { class: 'spacing-row' });
      const keys = ['T', 'R', 'B', 'L'];
      const names = ['Top', 'Right', 'Bottom', 'Left'];
      const inputs = {};
      keys.forEach(function (k, i) {
        const inp = ui.number({
          value: s[prefix + k] || 0, min: 0, max: 400, step: 1,
          onChange: function (v) {
            if (linked) { keys.forEach(function (kk) { setStyle(prefix + kk, v); }); }
            else setStyle(prefix + k, v);
            keys.forEach(function (kk) { if (inputs[kk] && kk !== k) inputs[kk].querySelector('input').value = linked ? v : (s[prefix + kk] || 0); });
          }
        });
        inputs[k] = inp;
        box.appendChild(h('label', { class: 'spacing-cell' }, h('span', null, names[i]), inp));
      });
      const head = h('div', { class: 'spacing-head' },
        h('span', null, label),
        h('button', { type: 'button', class: 'mini-btn' + (linked ? ' is-active' : ''), title: 'Link all sides', onclick: function (e) {
          linked = !linked;
          e.currentTarget.classList.toggle('is-active', linked);
        } }, '⛓')
      );
      return h('div', { class: 'spacing-block' }, head, box);
    }

    wrap.appendChild(rows('pad', 'Padding'));
    wrap.appendChild(rows('mar', 'Margin'));
    return ui.group('Spacing', wrap);
  }

  function backgroundWidget(node, s) {
    const theme = WB.store.doc.theme;
    const content = h('div', { class: 'stack' });

    content.appendChild(ui.field('Color', ui.color({
      value: s.bg, theme: theme, allowNone: true, onChange: function (v) { setStyle('bg', v); }
    })));

    content.appendChild(ui.field('Image URL', ui.text({
      value: s.bgImage || '', placeholder: 'https://…', onChange: function (v) { setStyle('bgImage', v); }
    })));

    if (s.bgImage) {
      content.appendChild(ui.field('Image size', ui.segmented({
        options: [['cover', 'Cover'], ['contain', 'Contain'], ['auto', 'Auto']],
        value: s.bgSize || 'cover', small: true, onChange: function (v) { setStyle('bgSize', v); }
      })));
    }

    content.appendChild(ui.field('Overlay', ui.range({
      value: s.bgOverlay || 0, min: 0, max: 1, step: 0.05, suffix: '%', scale: 100,
      onChange: function (v) { setStyle('bgOverlay', v); }
    })));

    if (s.bgOverlay) {
      content.appendChild(ui.field('Overlay color', ui.color({
        value: s.bgOverlayColor || '$ink', theme: theme, onChange: function (v) { setStyle('bgOverlayColor', v); }
      })));
    }

    return ui.group('Background', content);
  }

  function contentFields(node) {
    const spec = S.ELEMENTS[node.type];
    const fields = (spec && spec.content) || [];
    const wrap = h('div', { class: 'stack' });

    fields.forEach(function (f) {
      const val = node.props[f.k];
      let control;
      if (f.k === 'href' && (node.type === 'button' || node.type === 'link')) {
        control = h('div', { class: 'stack' });
        const textInput = ui.text({
          value: val || '',
          placeholder: '#features or about.html',
          mono: f.mono,
          onChange: function (v) { setProp(f.k, v); }
        });
        control.appendChild(textInput);

        const pages = WB.store.doc && WB.store.doc.pages ? WB.store.doc.pages : [];
        const options = [['', 'Custom URL / anchor']].concat(pages.map(function (page) {
          const href = M.pageFile(page);
          return [href, page.name + ' (' + href + ')'];
        }));

        const pageSelect = ui.select({
          options: options,
          value: String(val || ''),
          onChange: function (v) {
            const next = v || '';
            textInput.value = next;
            setProp(f.k, next);
          }
        });
        control.appendChild(pageSelect);
      } else if (f.type === 'textarea') {
        control = ui.textarea({ value: val || '', rows: f.rows || 4, mono: f.mono, onChange: function (v) { setProp(f.k, v); } });
      } else if (f.type === 'select') {
        control = ui.select({ options: f.options, value: val, onChange: function (v) {
          setProp(f.k, isNaN(Number(v)) ? v : Number(v));
        } });
      } else if (f.type === 'toggle') {
        control = ui.toggle({ value: !!val, onChange: function (v) { setProp(f.k, v); } });
      } else if (f.type === 'number') {
        control = ui.number({
          value: val, min: f.min, max: f.max, step: f.step, unit: f.unit,
          onChange: function (v) { setProp(f.k, v); }
        });
      } else {
        control = ui.text({ value: val || '', placeholder: f.placeholder, mono: f.mono, onChange: function (v) { setProp(f.k, v); } });
      }
      wrap.appendChild(ui.field(f.label, control, { wide: f.type === 'textarea' }));
      if (f.hint) wrap.appendChild(h('p', { class: 'hint' }, f.hint));
    });

    if (!fields.length) {
      wrap.appendChild(h('p', { class: 'empty-note' }, 'This element has no content fields. Use the Design tab to style it.'));
    }

    wrap.appendChild(h('div', { class: 'divider' }));
    wrap.appendChild(ui.field('data-* attributes', ui.text({
      value: node.props.attrs || '', placeholder: 'data-nav-toggle', mono: true,
      onChange: function (v) { setProp('attrs', v); }
    })));
    wrap.appendChild(h('p', { class: 'hint' }, 'Only data-*, aria-* and role attributes are exported. Used by the built-in mobile nav and scroll reveal.'));

    return wrap;
  }

  /* ---- node panel -------------------------------------------------------- */

  function actionButton(iconName, title, onClick, active) {
    return h('button', { type: 'button', class: 'icon-btn' + (active ? ' is-active' : ''), title: title, onclick: onClick }, ui.icon(iconName));
  }

  function nodePanel(f) {
    const node = f.node;
    const doc = WB.store.doc;
    const root = h('div', { class: 'inspector-inner' });

    const crumbs = h('div', { class: 'crumbs' });
    chain(doc, node.id).forEach(function (ancestor) {
      crumbs.appendChild(h('button', { type: 'button', class: 'crumb', onclick: function () { WB.store.select(ancestor.id); } },
        S.ELEMENTS[ancestor.type] ? S.ELEMENTS[ancestor.type].label : ancestor.type));
      crumbs.appendChild(h('span', { class: 'crumb-sep' }, '/'));
    });
    crumbs.appendChild(h('span', { class: 'crumb is-current' }, S.ELEMENTS[node.type].label));
    root.appendChild(crumbs);

    const header = h('div', { class: 'node-head' });
    const nameInput = h('input', { class: 'node-name', type: 'text', value: node.name, spellcheck: 'false', title: 'Element name (used for the exported CSS class)' });
    nameInput.addEventListener('input', function () {
      WB.store.update('content', function (d) {
        const ff = M.find(d, node.id);
        if (ff) ff.node.name = nameInput.value;
      }, { coalesce: 'name:' + node.id });
    });
    header.appendChild(h('div', { class: 'node-title' }, h('span', { class: 'type-chip' }, S.ELEMENTS[node.type].label), nameInput));
    header.appendChild(h('div', { class: 'node-actions' },
      actionButton('duplicate', 'Duplicate (Ctrl+D)', function () { WB.app.duplicateSelected(); }),
      actionButton('eye' + (node.hidden ? '-off' : ''), node.hidden ? 'Show' : 'Hide', function () {
        WB.store.update('structure', function (d) {
          const ff = M.find(d, node.id);
          if (ff) ff.node.hidden = !ff.node.hidden;
        });
      }, node.hidden),
      actionButton(node.locked ? 'lock' : 'unlock', node.locked ? 'Unlock' : 'Lock', function () {
        WB.store.update('structure', function (d) {
          const ff = M.find(d, node.id);
          if (ff) ff.node.locked = !ff.node.locked;
        });
      }, node.locked),
      actionButton('trash', 'Delete (Del)', function () { WB.app.deleteSelected(); })
    ));
    root.appendChild(header);

    if (f.parent) {
      root.appendChild(h('div', { class: 'parent-note' }, 'Inside ',
        h('button', { class: 'crumb', type: 'button', onclick: function () { WB.store.select(f.parent.id); } }, f.parent.name)));
    }

    const tabs = h('div', { class: 'tabs' },
      h('button', { type: 'button', class: 'tab' + (state.tab === 'design' ? ' is-active' : ''), onclick: function () { state.tab = 'design'; render(); } }, 'Design'),
      h('button', { type: 'button', class: 'tab' + (state.tab === 'content' ? ' is-active' : ''), onclick: function () { state.tab = 'content'; render(); } }, 'Content')
    );
    root.appendChild(tabs);

    const body = h('div', { class: 'inspector-body' });

    if (state.tab === 'content') {
      body.appendChild(contentFields(node));
    } else {
      if (WB.store.breakpoint !== 'desktop') {
        const bp = S.breakpoint(WB.store.breakpoint);
        body.appendChild(h('div', { class: 'bp-note' },
          ui.icon('tablet'),
          h('span', null, 'Editing ' + bp.label + ' (≤' + bp.max + 'px). Changes become overrides; ↺ clears one.')));
      }
      const styles = M.mergeStyles(node, WB.store.breakpoint);
      S.STYLE_GROUPS.forEach(function (g) {
        if (g.when && !g.when(node, styles)) return;
        if (g.custom === 'spacing') { body.appendChild(spacingWidget(node, styles)); return; }
        if (g.custom === 'background') { body.appendChild(backgroundWidget(node, styles)); return; }
        const fields = g.fields.filter(function (f) { return !f.when || f.when(node, styles); });
        if (!fields.length) return;
        const content = h('div', { class: 'stack' });
        fields.forEach(function (f) { content.appendChild(fieldFor(node, styles, f)); });
        body.appendChild(ui.group(g.label, content));
      });
    }

    root.appendChild(body);

    const footer = h('div', { class: 'inspector-foot' },
      h('span', { class: 'muted' }, 'Exports as '),
      h('code', null, '.' + U.slugify(node.name, node.type))
    );
    root.appendChild(footer);
    return root;
  }

  /* ---- page / site panel -------------------------------------------------- */

  function pagePanel() {
    const page = WB.store.page();
    const doc = WB.store.doc;
    if (!page) return h('div');
    const root = h('div', { class: 'inspector-inner' });
    root.appendChild(h('div', { class: 'crumbs' }, h('span', { class: 'crumb is-current' }, 'Page')));
    root.appendChild(h('div', { class: 'node-head' },
      h('div', { class: 'node-title' }, h('span', { class: 'type-chip' }, 'Page'), h('span', { class: 'page-name-static' }, page.name))
    ));

    const body = h('div', { class: 'inspector-body' });
    const settings = h('div', { class: 'stack' });
    settings.appendChild(ui.field('Page name', ui.text({
      value: page.name, onChange: function (v) { pageUpdate({ name: v }, 'page:name'); }
    })));
    settings.appendChild(ui.field('URL path', ui.text({
      value: page.path, placeholder: '/about', mono: true,
      onChange: function (v) {
        let path = v.trim();
        if (path && path[0] !== '/') path = '/' + path;
        pageUpdate({ path: path }, 'page:path');
      }
    })));
    settings.appendChild(h('p', { class: 'hint' }, 'Exports to ', h('code', null, M.pageFile(page))));
    settings.appendChild(ui.field('Browser title', ui.text({
      value: page.title, placeholder: page.name,
      onChange: function (v) { pageUpdate({ title: v }, 'page:title'); }
    })));
    settings.appendChild(ui.field('Meta description', ui.textarea({
      value: page.description, rows: 3, placeholder: 'A short description for search engines',
      onChange: function (v) { pageUpdate({ description: v }, 'page:desc'); }
    })));
    body.appendChild(ui.group('Page settings', settings));

    const themeInfo = h('div', { class: 'stack' });
    themeInfo.appendChild(h('div', { class: 'theme-swatches' },
      S.COLOR_TOKENS.slice(0, 6).map(function (t) {
        return h('span', {
          class: 'theme-swatch', title: t.label + ' · ' + doc.theme.colors[t.key],
          style: { background: doc.theme.colors[t.key] }
        });
      })
    ));
    themeInfo.appendChild(h('p', { class: 'hint' }, 'Edit colors and fonts in the Theme tab on the left. Elements that use tokens update automatically.'));
    themeInfo.appendChild(ui.button('Open theme', { icon: 'theme', onClick: function () { WB.app.showTab('theme'); } }));
    body.appendChild(ui.group('Site theme', themeInfo));

    body.appendChild(h('div', { class: 'stats-grid' },
      h('div', { class: 'stat-card' }, h('strong', null, String(doc.pages.length)), h('span', null, 'pages')),
      h('div', { class: 'stat-card' }, h('strong', null, String(countAll(page))), h('span', null, 'elements'))
    ));

    body.appendChild(h('div', { class: 'shortcut-list' },
      h('p', { class: 'hint' }, 'Double-click text to edit on canvas. Drag blocks from the Add tab. Del deletes, Ctrl+D duplicates, Ctrl+Z undoes.'),
      h('p', { class: 'hint' }, 'Nothing selected — click any element to edit its design and content.')
    ));

    root.appendChild(body);
    return root;
  }

  function countAll(page) {
    let n = 0;
    M.walk(page.nodes, function () { n++; });
    return n;
  }

  function render() {
    if (!state.root) return;
    const active = document.activeElement;
    const isTypingInInspector = !!(active && state.root.contains(active) && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
    if (isTypingInInspector) return;
    state.root.innerHTML = '';
    if (!WB.store.doc) return;
    const f = WB.store.selected();
    state.root.appendChild(f ? nodePanel(f) : pagePanel());
    state.root.scrollTop = 0;
  }

  WB.inspector = { mount: mount, render: render };
})(window.WB = window.WB || {});
