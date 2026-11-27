/* Openframe — left sidebar: blocks/elements, layers, pages and theme. */
(function (WB) {
  'use strict';
  const M = WB.model;
  const S = WB.schema;
  const U = WB.util;
  const ui = WB.ui;
  const h = U.h;

  const el = {};
  const collapsed = new Set();

  function init(refs) {
    el.add = refs.add;
    el.layers = refs.layers;
    el.pages = refs.pages;
    el.theme = refs.theme;
  }

  /* ------------------------------------------------------------------ add */

  function renderAdd() {
    if (!el.add) return;
    const doc = WB.store.doc;
    el.add.innerHTML = '';

    const search = h('div', { class: 'search' },
      ui.icon('search'),
      h('input', { type: 'search', placeholder: 'Search blocks and elements', 'aria-label': 'Search blocks' })
    );
    el.add.appendChild(search);

    el.add.appendChild(h('div', { class: 'panel-title' }, 'Blocks', h('span', { class: 'count' }, String(WB.blocks.length))));
    const grid = h('div', { class: 'block-grid' });

    WB.blocks.forEach(function (b) {
      const card = h('button', {
        class: 'block-card', type: 'button', draggable: 'true',
        dataset: { block: b.id },
        title: b.desc,
        onclick: function () { WB.app.addBlockHere(b.id); }
      });
      const thumb = h('div', { class: 'block-thumb' });
      const inner = h('div', { class: 'block-thumb-inner' });
      inner.setAttribute('inert', '');
      try {
        const nodes = b.build();
        if (nodes[0]) inner.appendChild(WB.render.node(nodes[0], doc, 'desktop'));
      } catch (err) {
        inner.appendChild(h('div', { style: { padding: '20px', color: '#94a3b8', 'font-size': '12px' }, text: 'Preview unavailable' }));
      }
      thumb.appendChild(inner);
      card.appendChild(thumb);
      card.appendChild(h('span', { class: 'block-meta' },
        h('span', { class: 'block-name' }, b.name),
        h('span', { class: 'block-desc' }, b.desc)
      ));
      card.dataset.search = (b.name + ' ' + b.desc + ' ' + b.group).toLowerCase();
      grid.appendChild(card);
    });
    el.add.appendChild(grid);

    el.add.appendChild(h('div', { class: 'panel-title' }, 'Elements'));
    const tiles = h('div', { class: 'element-grid' });
    S.ELEMENT_ORDER.forEach(function (type) {
      const spec = S.ELEMENTS[type];
      const tile = h('button', {
        class: 'element-tile', type: 'button', draggable: 'true', title: spec.desc,
        dataset: { type: type, search: (spec.label + ' ' + spec.desc).toLowerCase() },
        onclick: function () { WB.app.addElementHere(type); }
      }, ui.icon(spec.icon && ['monitor', 'tablet', 'phone'].indexOf(spec.icon) === -1 ? spec.icon : 'container'), h('span', null, spec.label));
      tiles.appendChild(tile);
    });
    el.add.appendChild(tiles);
    el.add.appendChild(h('p', { class: 'hint' }, 'Drag anything onto the page, or click to add it after the selection. Blocks are plain sections — edit or detach any part.'));

    search.querySelector('input').addEventListener('input', function (e) {
      const q = e.target.value.trim().toLowerCase();
      U.$$('.block-card', el.add).forEach(function (card) {
        card.style.display = !q || card.dataset.search.indexOf(q) !== -1 ? '' : 'none';
      });
      U.$$('.element-tile', el.add).forEach(function (tile) {
        tile.style.display = !q || tile.dataset.search.indexOf(q) !== -1 ? '' : 'none';
      });
    });

    requestAnimationFrame(fitPreviews);
  }

  function fitPreviews() {
    U.$$('.block-thumb-inner').forEach(function (inner) {
      const thumb = inner.parentElement;
      const w = thumb.clientWidth || 118;
      inner.style.transform = 'scale(' + (w / 1200) + ')';
      inner.style.width = '1200px';
    });
  }

  /* --------------------------------------------------------------- layers */

  function renderLayers() {
    if (!el.layers) return;
    const doc = WB.store.doc;
    const page = WB.store.page();
    el.layers.innerHTML = '';
    if (!page) return;

    el.layers.appendChild(h('div', { class: 'panel-title' }, page.name + ' · layers', h('span', { class: 'count' }, String(page.nodes.length) + ' top')));
    const tree = h('div', { class: 'layer-tree' });
    page.nodes.forEach(function (node) { tree.appendChild(layerRow(node, doc, 0)); });
    el.layers.appendChild(tree);

    if (!page.nodes.length) {
      el.layers.appendChild(h('p', { class: 'hint' }, 'No elements yet. Add a block from the Add tab.'));
    }

    const selected = el.layers.querySelector('.layer-row.is-selected');
    if (selected) selected.scrollIntoView({ block: 'nearest' });
  }

  function layerRow(node, doc, depth) {
    const spec = S.ELEMENTS[node.type];
    const hasKids = node.children && node.children.length > 0;
    const isCollapsed = collapsed.has(node.id);
    const wrap = h('div', { class: 'layer-group' });
    const row = h('div', {
      class: 'layer-row' + (WB.store.selectedId === node.id ? ' is-selected' : '') + (node.hidden ? ' is-hidden' : ''),
      draggable: 'true',
      dataset: { layerId: node.id, depth: String(depth) },
      style: { paddingLeft: (2 + depth * 11) + 'px' },
      onclick: function () { WB.store.select(node.id); }
    });

    const caret = ui.icon('chevron', 'layer-caret' + (!hasKids ? ' is-leaf' : '') + (hasKids && !isCollapsed ? ' is-open' : ''));
    caret.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!hasKids) return;
      if (isCollapsed) collapsed.delete(node.id); else collapsed.add(node.id);
      renderLayers();
    });

    row.appendChild(caret);
    row.appendChild(ui.icon(spec ? spec.icon : 'container', 'layer-icon'));
    row.appendChild(h('span', { class: 'layer-name' }, node.name));
    const eye = h('button', { type: 'button', class: 'layer-eye', title: node.hidden ? 'Show' : 'Hide' }, ui.icon(node.hidden ? 'eye-off' : 'eye'));
    eye.addEventListener('click', function (e) {
      e.stopPropagation();
      WB.store.update('structure', function (d) {
        const f = M.find(d, node.id);
        if (f) f.node.hidden = !f.node.hidden;
      });
    });
    row.appendChild(eye);
    wrap.appendChild(row);

    if (hasKids && !isCollapsed) {
      const kids = h('div', { class: 'layer-children' });
      node.children.forEach(function (child) { kids.appendChild(layerRow(child, doc, depth + 1)); });
      wrap.appendChild(kids);
    }
    return wrap;
  }

  /* ---------------------------------------------------------------- pages */

  function renderPages() {
    if (!el.pages) return;
    const doc = WB.store.doc;
    el.pages.innerHTML = '';
    el.pages.appendChild(h('div', { class: 'panel-title' }, 'Pages', h('span', { class: 'count' }, String(doc.pages.length))));

    doc.pages.forEach(function (page) {
      const card = h('div', {
        class: 'page-card' + (page.id === WB.store.pageId ? ' is-active' : ''),
        dataset: { pageId: page.id },
        onclick: function () { WB.store.selectPage(page.id); }
      });
      card.appendChild(h('span', { class: 'page-icon' }, ui.icon('pages')));
      card.appendChild(h('span', { class: 'page-info' },
        h('span', { class: 'page-card-name' }, page.name),
        h('span', { class: 'page-card-path' }, M.pageFile(page))
      ));
      const actions = h('span', { class: 'page-actions' });
      actions.appendChild(h('button', {
        class: 'icon-btn', type: 'button', title: 'Duplicate page',
        onclick: function (e) { e.stopPropagation(); WB.store.duplicatePage(page.id); ui.toast('Page duplicated'); }
      }, ui.icon('duplicate')));
      if (doc.pages.length > 1) {
        actions.appendChild(h('button', {
          class: 'icon-btn', type: 'button', title: 'Delete page',
          onclick: function (e) { e.stopPropagation(); WB.store.deletePage(page.id); ui.toast('Page deleted'); }
        }, ui.icon('trash')));
      }
      card.appendChild(actions);
      el.pages.appendChild(card);
    });

    el.pages.appendChild(ui.button('New page', {
      icon: 'plus', block: true, variant: 'ghost',
      onClick: function () { const p = WB.store.addPage('Page'); if (p) ui.toast('Page created'); }
    }));
    el.pages.appendChild(h('p', { class: 'hint' }, 'Each page exports as its own HTML file. Link between them with a relative URL like about.html.'));
  }

  /* ---------------------------------------------------------------- theme */

  function renderTheme() {
    if (!el.theme) return;
    const doc = WB.store.doc;
    const theme = doc.theme;
    el.theme.innerHTML = '';
    el.theme.appendChild(h('div', { class: 'panel-title' }, 'Colors'));

    S.COLOR_TOKENS.forEach(function (tok) {
      const row = h('div', { class: 'theme-row' },
        h('span', { class: 'theme-label' }, tok.label),
        ui.color({
          value: theme.colors[tok.key],
          theme: theme,
          onChange: function (v) {
            WB.store.update('theme', function (d) { d.theme.colors[tok.key] = v; }, { coalesce: 'theme:color:' + tok.key });
          }
        })
      );
      el.theme.appendChild(row);
    });

    el.theme.appendChild(h('div', { class: 'panel-title' }, 'Typography'));
    const fontOptions = S.FONTS.map(function (f) { return [f.id, f.label]; });

    el.theme.appendChild(ui.field('Heading', ui.select({
      options: fontOptions, value: theme.fonts.heading,
      onChange: function (v) {
        WB.store.update('theme', function (d) { d.theme.fonts.heading = v; });
      }
    })));
    el.theme.appendChild(ui.field('Body', ui.select({
      options: fontOptions, value: theme.fonts.body,
      onChange: function (v) {
        WB.store.update('theme', function (d) { d.theme.fonts.body = v; });
      }
    })));

    el.theme.appendChild(h('p', { class: 'theme-note' }, 'Colors and fonts are exported as CSS variables in :root. Any element using a token updates when you change it — including elements inside blocks.'));
    el.theme.appendChild(ui.button('Reset theme', {
      icon: 'undo', variant: 'quiet', block: true,
      onClick: function () {
        WB.store.update('theme', function (d) { d.theme = M.defaultTheme(); });
        ui.toast('Theme reset');
      }
    }));
    el.theme.appendChild(h('div', { class: 'divider' }));
    el.theme.appendChild(h('p', { class: 'hint' }, 'Tip: override a token per element with the color picker in the inspector. Custom hex values stay custom.'));
  }

  function renderAll() {
    renderAdd();
    renderLayers();
    renderPages();
    renderTheme();
  }

  WB.panels = {
    init: init, renderAll: renderAll, renderAdd: renderAdd, renderLayers: renderLayers,
    renderPages: renderPages, renderTheme: renderTheme, fitPreviews: fitPreviews
  };
})(window.WB = window.WB || {});
