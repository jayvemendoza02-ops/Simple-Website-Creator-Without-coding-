/* Openframe — application shell: canvas, selection, overlay, keyboard,
   file actions and the export dialog. */
(function (WB) {
  'use strict';
  const M = WB.model;
  const S = WB.schema;
  const U = WB.util;
  const ui = WB.ui;
  const h = U.h;
  const store = WB.store;

  const app = {
    refs: {},
    tab: 'add',
    editing: null
  };

  function normalizeDoc(doc) {
    if (!doc || !doc.pages || !doc.pages.length) return doc;
    const base = M.defaultTheme();
    doc.version = 1;
    doc.name = doc.name || 'Untitled site';
    doc.theme = doc.theme || {};
    doc.theme.colors = Object.assign({}, base.colors, doc.theme.colors || {});
    doc.theme.fonts = Object.assign({}, base.fonts, doc.theme.fonts || {});
    doc.pages.forEach(function (page) {
      page.id = page.id || U.uid('pg');
      page.name = page.name || 'Page';
      page.path = page.path || '/';
      page.title = page.title || page.name;
      page.description = page.description || '';
      page.nodes = page.nodes || [];
      M.walk(page.nodes, function (node) {
        node.props = node.props || {};
        node.styles = node.styles || {};
        node.styles.base = node.styles.base || {};
        node.styles.tablet = node.styles.tablet || {};
        node.styles.mobile = node.styles.mobile || {};
        node.children = node.children || [];
        node.name = node.name || (S.ELEMENTS[node.type] ? S.ELEMENTS[node.type].label : node.type);
      });
    });
    return doc;
  }

  /* ---------------------------------------------------------------- boot */

  app.init = function () {
    const r = app.refs = {
      docName: U.$('#docName'),
      undo: U.$('#undoBtn'),
      redo: U.$('#redoBtn'),
      saveState: U.$('#saveState'),
      device: U.$('#deviceSwitch'),
      preview: U.$('#previewBtn'),
      exportBtn: U.$('#exportBtn'),
      fileBtn: U.$('#fileBtn'),
      fileMenu: U.$('#fileMenu'),
      importFile: U.$('#importFile'),
      viewport: U.$('#viewport'),
      canvasOuter: U.$('#canvasOuter'),
      canvas: U.$('#canvas'),
      pageRoot: U.$('#pageRoot'),
      overlay: U.$('#overlay'),
      dropLine: U.$('#dropLine'),
      emptyState: U.$('#emptyState'),
      inspector: U.$('#inspector'),
      stageCrumb: U.$('#stageCrumb'),
      stageBp: U.$('#stageBp'),
      stagePages: U.$('#stagePages'),
      zoomValue: U.$('#zoomValue'),
      modalRoot: U.$('#modalRoot'),
      panelAdd: U.$('#panelAdd'),
      panelLayers: U.$('#panelLayers'),
      panelPages: U.$('#panelPages'),
      panelTheme: U.$('#panelTheme')
    };

    WB.panels.init({ add: r.panelAdd, layers: r.panelLayers, pages: r.panelPages, theme: r.panelTheme });
    WB.inspector.mount(r.inspector);
    WB.dnd.init({ canvas: r.canvas, pageRoot: r.pageRoot, viewport: r.viewport, dropLine: r.dropLine });

    bindChrome();
    bindCanvas();
    bindKeys();

    const saved = store.loadSaved();
    const doc = normalizeDoc(saved && saved.doc && saved.doc.pages && saved.doc.pages.length ? saved.doc : WB.demo.build());
    store.on(onChange);
    store.init(doc);
    if (saved && saved.pageId && M.findPage(store.doc, saved.pageId)) {
      store.pageId = saved.pageId;
    }
    store.emit('load');
    updateChrome();
    store.saveNow();
  };

  function onChange(evt) {
    const reason = evt.reason;
    if (reason === 'saved') { setSave('Saved', false); return; }
    if (reason === 'save-error') { setSave('Autosave blocked', true); return; }
    if (reason === 'select') {
      updateOverlay();
      WB.inspector.render();
      WB.panels.renderLayers();
      updateChrome();
      return;
    }
    if (reason === 'meta') { updateChrome(); return; }
    if (reason === 'breakpoint') {
      renderCanvas();
      WB.inspector.render();
      updateChrome();
      return;
    }

    setSave('Saving…', true);

    if (reason === 'style' || reason === 'content') {
      renderCanvas();
      WB.panels.renderLayers();
      if (!inspectorBusy()) WB.inspector.render();
      updateChrome();
      return;
    }
    if (reason === 'theme') {
      renderCanvas();
      if (!inspectorBusy()) WB.inspector.render();
      if (!document.querySelector('.popover') && !hasFocus(r('panelTheme'))) WB.panels.renderTheme();
      schedulePreviewRefresh();
      updateChrome();
      return;
    }
    if (reason === 'pages' || reason === 'page') {
      renderCanvas();
      WB.inspector.render();
      WB.panels.renderPages();
      WB.panels.renderLayers();
      updateChrome();
      return;
    }
    if (reason === 'structure') {
      renderCanvas();
      if (!inspectorBusy()) WB.inspector.render();
      WB.panels.renderLayers();
      updateChrome();
      return;
    }
    if (reason === 'history' || reason === 'load') {
      renderCanvas();
      WB.inspector.render();
      WB.panels.renderAll();
      updateChrome();
      if (reason === 'load') setSave('Saved', false);
      return;
    }
  }

  function r(key) { return app.refs[key]; }
  function hasFocus(el) { return !!(el && el.contains(document.activeElement)); }
  function inspectorBusy() { return hasFocus(r('inspector')) || !!document.querySelector('.popover'); }

  function setSave(text, dirty) {
    const el = r('saveState');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-dirty', !!dirty);
  }

  const schedulePreviewRefresh = U.debounce(function () {
    WB.panels.renderAdd();
  }, 400);

  /* ------------------------------------------------------------- rendering */

  function renderCanvas() {
    const page = store.page();
    if (!page) return;
    WB.render.page(r('pageRoot'), store.doc, page, store.breakpoint);
    r('emptyState').hidden = page.nodes.length > 0;
    requestAnimationFrame(function () {
      applyZoom();
      updateOverlay();
    });
  }

  function updateChrome() {
    const page = store.page();
    const doc = store.doc;
    r('undo').disabled = !store.canUndo();
    r('redo').disabled = !store.canRedo();
    U.$$('.device-btn', r('device')).forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.bp === store.breakpoint);
    });
    const bp = S.breakpoint(store.breakpoint);
    r('stageBp').textContent = bp.label + ' · ' + bp.width + 'px' + (bp.max ? ' (≤' + bp.max + ')' : '');
    if (page) r('stageCrumb').textContent = page.name;
    r('stagePages').textContent = 'Page ' + (doc.pages.indexOf(page) + 1) + ' of ' + doc.pages.length;
    if (document.activeElement !== r('docName')) r('docName').value = doc.name;
    document.title = doc.name + ' — Openframe';
  }

  function applyZoom() {
    const bp = S.breakpoint(store.breakpoint);
    const fit = Math.min(1, Math.max(0.2, (r('viewport').clientWidth - 88) / bp.width));
    const zoom = store.zoomMode === 'fit' ? fit : store.zoom;
    store.zoom = zoom;
    const canvas = r('canvas');
    canvas.style.width = bp.width + 'px';
    canvas.style.transform = 'scale(' + zoom + ')';
    canvas.style.setProperty('--inv', String(1 / zoom));
    const pageH = r('pageRoot').offsetHeight || 480;
    r('canvasOuter').style.width = Math.round(bp.width * zoom) + 'px';
    r('canvasOuter').style.height = Math.round(pageH * zoom) + 120 + 'px';
    r('zoomValue').textContent = Math.round(zoom * 100) + '%';
  }

  function setZoom(z, mode) {
    store.zoomMode = mode;
    if (mode === 'manual') store.zoom = U.clamp(z, 0.2, 2);
    applyZoom();
    requestAnimationFrame(positionOverlay);
  }

  /* --------------------------------------------------------------- overlay */

  function updateOverlay() {
    const overlay = r('overlay');
    const id = store.selectedId;
    const f = id ? M.find(store.doc, id) : null;
    if (!f) { overlay.innerHTML = ''; overlay.dataset.for = ''; return; }

    if (overlay.dataset.for !== id) {
      overlay.dataset.for = id;
      overlay.innerHTML = '';
      const outline = h('div', { class: 'ov-outline' });
      outline.appendChild(h('span', { class: 'ov-label' }, f.node.name));

      const tools = h('div', { class: 'ov-tools' });
      const tool = function (iconName, title, fn) {
        const b = h('button', { class: 'ov-tool', type: 'button', title: title }, ui.icon(iconName));
        b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(); });
        return b;
      };
      tools.appendChild(tool('duplicate', 'Duplicate', function () { app.duplicateSelected(); }));
      tools.appendChild(tool('eye' + (f.node.hidden ? '-off' : ''), 'Hide', function () {
        const nid = f.node.id;
        store.update('structure', function (d) {
          const ff = M.find(d, nid);
          if (ff) ff.node.hidden = !ff.node.hidden;
        }, { extra: {} });
      }));
      tools.appendChild(tool('trash', 'Delete', function () { app.deleteSelected(); }));
      outline.appendChild(tools);

      if (canResize(f.node.type)) {
        ['e', 's', 'se'].forEach(function (dir) {
          const handle = h('span', { class: 'ov-handle', dataset: { dir: dir }, title: 'Drag to resize' });
          handle.addEventListener('pointerdown', function (e) { startResize(e, dir, f.node.id); });
          outline.appendChild(handle);
        });
      }

      overlay.appendChild(outline);
    }
    positionOverlay();
  }

  function canResize(type) {
    return ['section', 'container', 'grid', 'image', 'heading', 'text', 'embed', 'spacer'].indexOf(type) !== -1;
  }

  function positionOverlay() {
    const overlay = r('overlay');
    const outline = overlay.querySelector('.ov-outline');
    if (!outline) return;
    const id = store.selectedId;
    const nodeEl = id ? r('pageRoot').querySelector('[data-node-id="' + id + '"]') : null;
    if (!nodeEl) { overlay.innerHTML = ''; overlay.dataset.for = ''; return; }
    const canvasRect = r('canvas').getBoundingClientRect();
    const rect = nodeEl.getBoundingClientRect();
    const scale = store.zoom || 1;
    outline.style.left = (rect.left - canvasRect.left) / scale + 'px';
    outline.style.top = (rect.top - canvasRect.top) / scale + 'px';
    outline.style.width = rect.width / scale + 'px';
    outline.style.height = rect.height / scale + 'px';
  }

  function startResize(e, dir, nodeId) {
    e.preventDefault();
    e.stopPropagation();
    const nodeEl = r('pageRoot').querySelector('[data-node-id="' + nodeId + '"]');
    const f = M.find(store.doc, nodeId);
    if (!nodeEl || !f) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const scale = store.zoom || 1;
    const startRect = nodeEl.getBoundingClientRect();
    const startW = startRect.width / scale;
    const startH = startRect.height / scale;
    const pending = {};
    let moved = false;

    function onMove(ev) {
      moved = true;
      span('ov-resizing', true);
      if (dir !== 's') {
        pending.maxWidth = Math.max(80, Math.round(startW + (ev.clientX - startX) / scale));
        nodeEl.style.maxWidth = pending.maxWidth + 'px';
        if (['section', 'container', 'grid'].indexOf(f.node.type) !== -1) {
          nodeEl.style.marginLeft = 'auto';
          nodeEl.style.marginRight = 'auto';
        }
      }
      if (dir !== 'e') {
        pending.minHeight = Math.max(16, Math.round(startH + (ev.clientY - startY) / scale));
        if (f.node.type === 'image') nodeEl.style.height = pending.minHeight + 'px';
        else nodeEl.style.minHeight = pending.minHeight + 'px';
      }
      positionOverlay();
    }

    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      span('ov-resizing', false);
      if (!moved) return;
      store.update('style', function (doc) {
        const ff = M.find(doc, nodeId);
        if (!ff) return;
        const bp = store.breakpoint;
        const target = bp === 'desktop' ? ff.node.styles.base : (ff.node.styles[bp] = ff.node.styles[bp] || {});
        Object.keys(pending).forEach(function (key) { target[key] = pending[key]; });
      }, { coalesce: 'resize:' + nodeId });
    }

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  function span(cls, on) {
    document.body.classList.toggle(cls, !!on);
  }

  /* ---------------------------------------------------------- canvas events */

  function bindCanvas() {
    const pageRoot = r('pageRoot');

    pageRoot.addEventListener('click', function (e) {
      if (app.editing) return;
      const link = e.target.closest('a');
      if (link) e.preventDefault();
      const nodeEl = e.target.closest('[data-node-id]');
      if (!nodeEl) { store.select(null); return; }
      if (store.selectedId !== nodeEl.dataset.nodeId) store.select(nodeEl.dataset.nodeId);
    });

    pageRoot.addEventListener('pointerover', function (e) {
      if (app.editing) return;
      const nodeEl = e.target.closest('[data-node-id]');
      U.$$('.is-hover', pageRoot).forEach(function (el) { el.classList.remove('is-hover'); });
      if (nodeEl) nodeEl.classList.add('is-hover');
    });
    pageRoot.addEventListener('pointerleave', function () {
      U.$$('.is-hover', pageRoot).forEach(function (el) { el.classList.remove('is-hover'); });
    });

    pageRoot.addEventListener('dblclick', function (e) {
      const nodeEl = e.target.closest('[data-node-id]');
      if (!nodeEl) return;
      e.preventDefault();
      const f = M.find(store.doc, nodeEl.dataset.nodeId);
      if (!f) return;
      const spec = S.ELEMENTS[f.node.type];
      if (!spec || !spec.editable) return;
      startEditing(nodeEl, f.node);
    });

    r('viewport').addEventListener('pointerdown', function (e) {
      if (!e.target.closest('[data-node-id]') && !e.target.closest('.overlay')) {
        store.select(null);
      }
    });

    let resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (store.zoomMode === 'fit') applyZoom();
        positionOverlay();
      }, 120);
    });
  }

  function startEditing(nodeEl, node) {
    if (app.editing) return;
    store.selectedId = node.id;
    updateOverlay();
    WB.inspector.render();

    const original = node.props.text || '';
    const state = { node: node, el: nodeEl, original: original, done: false };
    app.editing = state;

    nodeEl.classList.add('is-editing');
    nodeEl.removeAttribute('draggable');
    nodeEl.contentEditable = 'true';
    nodeEl.textContent = original;
    nodeEl.focus();

    const range = document.createRange();
    range.selectNodeContents(nodeEl);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function finish(save) {
      if (state.done) return;
      state.done = true;
      const value = nodeEl.innerText.replace(/\u00a0/g, ' ').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
      nodeEl.contentEditable = 'false';
      nodeEl.classList.remove('is-editing');
      app.editing = null;
      if (save && value !== original) {
        store.update('content', function (doc) {
          const ff = M.find(doc, node.id);
          if (ff) ff.node.props.text = value;
        });
      } else {
        renderCanvas();
        updateOverlay();
        WB.inspector.render();
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); finish(true); }
    }
    nodeEl.addEventListener('keydown', onKey);
    nodeEl.addEventListener('blur', function onBlur() {
      nodeEl.removeEventListener('keydown', onKey);
      nodeEl.removeEventListener('blur', onBlur);
      finish(true);
    });
  }

  /* --------------------------------------------------------------- actions */

  app.showTab = function (name) {
    app.tab = name;
    U.$$('.side-tab').forEach(function (b) { b.classList.toggle('is-active', b.dataset.tab === name); });
    U.$$('.panel').forEach(function (p) { p.classList.toggle('is-active', p.dataset.panel === name); });
    if (name === 'layers') WB.panels.renderLayers();
    if (name === 'pages') WB.panels.renderPages();
    if (name === 'theme') WB.panels.renderTheme();
    if (name === 'add') { WB.panels.renderAdd(); }
  };

  app.insertBlock = function (blockId, parentId, index, pageId) {
    const block = WB.blocks.filter(function (b) { return b.id === blockId; })[0];
    if (!block) return;
    const nodes = block.build();
    if (!nodes.length) return;
    const page = pageId || store.pageId;
    const at = index === null || index === undefined ? store.page().nodes.length : index;

    store.update('structure', function (doc) {
      nodes.forEach(function (node, i) {
        if (parentId) {
          const p = M.find(doc, parentId);
          if (p && M.canAccept(p.node.type)) p.node.children.splice(at + i, 0, node);
        } else {
          M.insertAtPage(doc, page, node, at + i);
        }
      });
    });
    if (nodes[0]) store.select(nodes[0].id);
    ui.toast(block.name + ' added');
  };

  app.insertElement = function (type, parentId, index, pageId) {
    const node = M.newNode(type);
    const page = pageId || store.pageId;
    let at = index;
    store.update('structure', function (doc) {
      const pg = M.findPage(doc, page);
      if (!pg) return;
      if (parentId) {
        const p = M.find(doc, parentId);
        if (p && M.canAccept(p.node.type)) {
          if (at === null || at === undefined) at = p.node.children.length;
          p.node.children.splice(at, 0, node);
          return;
        }
      }
      if (!pg.nodes.length && type !== 'section') {
        const wrap = M.newNode('section', {
          name: 'Section',
          styles: { padT: 64, padB: 64, padL: 24, padR: 24, display: 'flex', direction: 'column', gap: 20, width: 'full' }
        });
        wrap.children.push(node);
        pg.nodes.push(wrap);
        return;
      }
      if (at === null || at === undefined) at = pg.nodes.length;
      pg.nodes.splice(at, 0, node);
    });
    store.select(node.id);
  };

  app.addBlockHere = function (blockId) {
    const page = store.page();
    if (!page) return;
    let index = page.nodes.length;
    const f = store.selected();
    if (f) {
      let top = f.node;
      let p = f.parent;
      while (p) { top = p; p = M.find(store.doc, p.id).parent; }
      const i = page.nodes.indexOf(top);
      if (i !== -1) index = i + 1;
    }
    app.insertBlock(blockId, null, index, page.id);
  };

  app.addElementHere = function (type) {
    const f = store.selected();
    if (f) {
      if (M.canAccept(f.node.type)) {
        app.insertElement(type, f.node.id, f.node.children.length, f.page.id);
      } else {
        const siblings = f.parent ? f.parent.children : f.page.nodes;
        app.insertElement(type, f.parent ? f.parent.id : null, f.index + 1, f.page.id);
      }
    } else {
      app.insertElement(type, null, store.page().nodes.length, store.pageId);
    }
  };

  app.moveNodeTo = function (id, parentId, index, pageId) {
    const doc = store.doc;
    const f = M.find(doc, id);
    if (!f) return;
    if (parentId && (parentId === id || M.isDescendant(doc, id, parentId))) return;
    const parent = parentId ? M.find(doc, parentId) : null;
    if (parentId && !parent) return;

    store.update('structure', function (d) {
      const ff = M.find(d, id);
      if (!ff) return;
      ff.siblings.splice(ff.index, 1);
      if (!parentId) {
        M.insertAtPage(d, pageId || ff.page.id, ff.node, index);
      } else {
        const p = M.find(d, parentId);
        if (!p) return;
        const at = Math.max(0, Math.min(index === undefined || index === null ? p.node.children.length : index, p.node.children.length));
        p.node.children.splice(at, 0, ff.node);
      }
    });
    store.select(id);
  };

  app.duplicateSelected = function () {
    const f = store.selected();
    if (!f) return;
    const copy = M.cloneTree(f.node, true);
    store.update('structure', function (doc) {
      if (f.parent) {
        const p = M.find(doc, f.parent.id);
        if (p) p.node.children.splice(f.index + 1, 0, copy);
      } else {
        M.insertAtPage(doc, f.page.id, copy, f.index + 1);
      }
    });
    store.select(copy.id);
    ui.toast('Duplicated');
  };

  app.deleteSelected = function () {
    const f = store.selected();
    if (!f) return;
    const id = f.node.id;
    store.update('structure', function (doc) { M.remove(doc, id); });
    store.selectedId = null;
    store.emit('select');
    ui.toast('Removed');
  };

  /* ----------------------------------------------------------------- chrome */

  function bindChrome() {
    r('undo').addEventListener('click', function () { store.undo(); });
    r('redo').addEventListener('click', function () { store.redo(); });

    U.$$('.device-btn', r('device')).forEach(function (b) {
      b.addEventListener('click', function () {
        store.setBreakpoint(b.dataset.bp);
        if (store.zoomMode === 'fit') applyZoom();
        positionOverlay();
      });
    });

    U.$$('.side-tab').forEach(function (b) {
      b.addEventListener('click', function () { app.showTab(b.dataset.tab); });
    });

    U.$('#zoomIn').addEventListener('click', function () { setZoom(Math.min(2, (store.zoom || 1) + 0.1), 'manual'); });
    U.$('#zoomOut').addEventListener('click', function () { setZoom(Math.max(0.2, (store.zoom || 1) - 0.1), 'manual'); });
    U.$('#zoomFit').addEventListener('click', function () { setZoom(0, 'fit'); });
    r('zoomValue').addEventListener('click', function () { setZoom(0, 'fit'); });

    r('docName').addEventListener('input', function () {
      const v = r('docName').value;
      store.update('meta', function (doc) { doc.name = v; }, { coalesce: 'doc:name' });
    });

    r('preview').addEventListener('click', function () {
      try {
        const html = WB.exporter.standalone(store.doc, store.pageId);
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      } catch (err) {
        ui.toast('Preview failed: ' + err.message);
      }
    });

    r('exportBtn').addEventListener('click', function () { openExport(); });
    r('fileBtn').addEventListener('click', function (e) { e.stopPropagation(); toggleFileMenu(); });
    r('importFile').addEventListener('change', importJson);

    document.addEventListener('pointerdown', function (e) {
      if (!r('fileMenu').hidden && !r('fileMenu').contains(e.target) && e.target !== r('fileBtn')) {
        r('fileMenu').hidden = true;
      }
    });
  }

  function toggleFileMenu() {
    const menu = r('fileMenu');
    if (!menu.hidden) { menu.hidden = true; return; }
    menu.innerHTML = '';
    const item = function (iconName, label, shortcut, fn) {
      const b = h('button', { class: 'menu-item', type: 'button' },
        ui.icon(iconName), h('span', null, label));
      if (shortcut) b.appendChild(h('kbd', null, shortcut));
      b.addEventListener('click', function () { menu.hidden = true; fn(); });
      return b;
    };
    menu.appendChild(item('add', 'New blank site', null, newBlank));
    menu.appendChild(item('sparkle', 'Load demo site', null, loadDemo));
    menu.appendChild(h('div', { class: 'menu-sep' }));
    menu.appendChild(item('download', 'Save project (.json)', null, downloadJson));
    menu.appendChild(item('pages', 'Open project…', null, function () { r('importFile').click(); }));
    menu.appendChild(h('div', { class: 'menu-sep' }));
    menu.appendChild(item('code', 'Export code…', null, function () { openExport(); }));
    menu.hidden = false;

    const rect = r('fileBtn').getBoundingClientRect();
    menu.style.left = Math.max(8, rect.left) + 'px';
    menu.style.top = rect.bottom + 6 + 'px';
  }

  function newBlank() {
    if (!confirm('Start a new blank site? Unsaved changes in this site will be replaced (both are kept in local autosave until overwritten).')) return;
    const doc = M.newDoc({ name: 'Untitled site' });
    store.doc = doc;
    store.pageId = doc.pages[0].id;
    store.selectedId = null;
    store.past = [];
    store.future = [];
    store.emit('load');
    store.saveNow();
    ui.toast('Blank site ready');
  }

  function loadDemo() {
    if (!confirm('Load the Lumen demo site? This replaces the current document.')) return;
    store.doc = WB.demo.build();
    store.pageId = store.doc.pages[0].id;
    store.selectedId = null;
    store.past = [];
    store.future = [];
    store.emit('load');
    store.saveNow();
    ui.toast('Demo loaded');
  }

  function downloadJson() {
    U.download(U.slugify(store.doc.name, 'site') + '.openframe.json', JSON.stringify({ openframe: 1, doc: store.doc }, null, 2), 'application/json');
    ui.toast('Project JSON downloaded');
  }

  function importJson(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const raw = JSON.parse(String(reader.result));
        const doc = normalizeDoc(data.doc || data);
        if (!doc.pages || !doc.pages.length || !doc.theme) throw new Error('Not an Openframe project file');
        store.doc = doc;
        store.pageId = doc.pages[0].id;
        store.selectedId = null;
        store.past = [];
        store.future = [];
        store.emit('load');
        store.saveNow();
        ui.toast('Project opened');
      } catch (err) {
        ui.toast('Could not open file: ' + err.message);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  }

  /* ---------------------------------------------------------------- export */

  function highlight(code, kind) {
    let out = U.esc(code);
    if (kind === 'html') {
      out = out.replace(/(&lt;\/?)([\w-]+)/g, '$1<span class="tag">$2</span>');
      out = out.replace(/([\w-]+)=(&quot;[^&]*?&quot;)/g, '<span class="attr">$1</span>=<span class="str">$2</span>');
    } else if (kind === 'css') {
      out = out.replace(/(^|\n)([^\n{]+)(\{)/g, function (m, nl, sel, brace) {
        return nl + '<span class="tag">' + sel + '</span>' + brace;
      });
      out = out.replace(/([\w-]+)(\s*:)/g, '<span class="attr">$1</span>$2');
      out = out.replace(/(#[0-9a-fA-F]{3,8})/g, '<span class="str">$1</span>');
    } else if (kind === 'js') {
      out = out.replace(/\b(var|function|return|if|else|true|false|new)\b/g, '<span class="tag">$1</span>');
      out = out.replace(/(&#39;[^&\n]*?&#39;|&quot;[^&\n]*?&quot;)/g, '<span class="str">$1</span>');
      out = out.replace(/(\/\/[^\n]*)/g, '<span class="comm">$1</span>');
    }
    return out;
  }

  function openExport() {
    let out;
    try { out = WB.exporter.build(store.doc); }
    catch (err) { ui.toast('Export failed: ' + err.message); return; }

    const modalRoot = r('modalRoot');
    modalRoot.innerHTML = '';
    const files = out.files;
    let active = files[0];

    const backdrop = h('div', { class: 'modal-backdrop' });
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Export code' });
    const close = h('button', { class: 'icon-btn', type: 'button', title: 'Close' }, ui.icon('close'));
    close.addEventListener('click', function () { modalRoot.innerHTML = ''; });

    modal.appendChild(h('div', { class: 'modal-head' },
      h('div', null,
        h('div', { class: 'modal-title' }, 'Export code'),
        h('div', { class: 'modal-sub' }, 'Plain HTML, CSS and vanilla JS. No framework, no build step, no lock-in.')
      ),
      close
    ));

    const fileSide = h('div', { class: 'file-side' }, h('div', { class: 'file-side-title' }, files.length + ' files'));
    const codeArea = h('pre', { class: 'code-area' });
    const codeName = h('span', null, active.name);
    const copyBtn = ui.button('Copy', { small: true, icon: 'copy' });
    const downloadBtn = ui.button('Download file', { small: true, icon: 'download' });

    const showFile = function (file) {
      active = file;
      U.$$('.file-item', fileSide).forEach(function (b) { b.classList.toggle('is-active', b.dataset.name === file.name); });
      codeName.textContent = file.name + ' · ' + file.text.split('\n').length + ' lines';
      codeArea.innerHTML = highlight(file.text, file.kind);
      codeArea.scrollTop = 0;
    };

    files.forEach(function (file) {
      const b = h('button', { class: 'file-item', type: 'button', dataset: { name: file.name }, onclick: function () { showFile(file); } },
        ui.icon(file.kind === 'html' ? 'pages' : file.kind === 'css' ? 'theme' : file.kind === 'js' ? 'code' : 'text'),
        h('span', null, file.name));
      fileSide.appendChild(b);
    });

    copyBtn.addEventListener('click', function () { U.copy(active.text).then(function () { ui.toast('Copied ' + active.name); }); });
    downloadBtn.addEventListener('click', function () { U.download(active.name, active.text); });

    modal.appendChild(h('div', { class: 'modal-body' },
      fileSide,
      h('div', { class: 'code-pane' },
        h('div', { class: 'code-bar' }, codeName, h('span', { class: 'spacer' }), copyBtn, downloadBtn),
        codeArea
      )
    ));

    const zipBtn = ui.button('Download .zip', { variant: 'primary', icon: 'download' });
    zipBtn.addEventListener('click', function () {
      WB.exporter.downloadZip(store.doc);
      ui.toast('Site downloaded');
    });
    modal.appendChild(h('div', { class: 'modal-foot' },
      h('p', { class: 'hint' }, 'Tip: open index.html locally, or drag the folder into Netlify.'),
      h('span', { class: 'spacer' }),
      ui.button('Close', { variant: 'ghost', onClick: function () { modalRoot.innerHTML = ''; } }),
      zipBtn
    ));

    backdrop.appendChild(modal);
    backdrop.addEventListener('pointerdown', function (e) { if (e.target === backdrop) modalRoot.innerHTML = ''; });
    modalRoot.appendChild(backdrop);
    showFile(active);
  }

  /* ------------------------------------------------------------------ keys */

  function bindKeys() {
    document.addEventListener('keydown', function (e) {
      const inModal = !!document.querySelector('.modal-backdrop');
      if (e.key === 'Escape' && inModal) { r('modalRoot').innerHTML = ''; return; }
      if (inModal) return;

      const tag = (document.activeElement && document.activeElement.tagName) || '';
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (document.activeElement && document.activeElement.isContentEditable);
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        store.saveNow();
        ui.toast('Saved locally');
        return;
      }
      if (!typing && mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo(); else store.undo();
        return;
      }
      if (!typing && mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
        return;
      }
      if (!typing && mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        app.duplicateSelected();
        return;
      }
      if (typing) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedId) { e.preventDefault(); app.deleteSelected(); }
        return;
      }
      if (e.key === 'Escape') {
        if (app.editing) return;
        store.select(null);
        return;
      }
      if (e.key === 'Enter' && store.selectedId) {
        const nodeEl = r('pageRoot').querySelector('[data-node-id="' + store.selectedId + '"]');
        const f = store.selected();
        if (nodeEl && f && S.ELEMENTS[f.node.type].editable) {
          e.preventDefault();
          startEditing(nodeEl, f.node);
        }
      }
    });
  }

  WB.app = app;
  window.addEventListener('DOMContentLoaded', function () {
    try {
      app.init();
    } catch (err) {
      console.error(err);
      document.body.innerHTML = '<pre style="padding:24px;font:13px monospace;color:#b91c1c">Openframe failed to start:\n' + U.esc(err && err.stack || err) + '</pre>';
    }
  });
})(window.WB = window.WB || {});
