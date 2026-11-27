/* Openframe — drag & drop: blocks from the library, elements, moving and
   reordering nodes on the canvas and in the layers panel. */
(function (WB) {
  'use strict';
  const M = WB.model;
  const U = WB.util;

  const state = {
    drag: null,
    canvas: null,
    pageRoot: null,
    viewport: null,
    line: null,
    layerLine: null
  };

  function init(refs) {
    state.canvas = refs.canvas;
    state.pageRoot = refs.pageRoot;
    state.viewport = refs.viewport;
    state.line = refs.dropLine;

    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragend', onDragEnd);

    state.viewport.addEventListener('dragover', onDragOver);
    state.viewport.addEventListener('dragleave', onDragLeave);
    state.viewport.addEventListener('drop', onDrop);

    const layers = document.getElementById('panelLayers');
    layers.addEventListener('dragover', onLayerOver);
    layers.addEventListener('dragleave', onLayerLeave);
    layers.addEventListener('drop', onLayerDrop);
  }

  function onDragStart(e) {
    const block = e.target.closest && e.target.closest('.block-card');
    const tile = e.target.closest && e.target.closest('.element-tile');
    const layerRow = e.target.closest && e.target.closest('.layer-row');
    const nodeEl = e.target.closest && e.target.closest('.page [data-node-id]');

    if (!block && !tile && !layerRow && !nodeEl) return;

    if (nodeEl) {
      if (nodeEl.isContentEditable || nodeEl.closest('.is-editing')) { e.preventDefault(); return; }
      const f = M.find(WB.store.doc, nodeEl.dataset.nodeId);
      if (f && f.node.locked) { e.preventDefault(); return; }
    }

    let drag = null;
    if (block) drag = { kind: 'block', id: block.dataset.block };
    else if (tile) drag = { kind: 'element', type: tile.dataset.type };
    else if (layerRow) drag = { kind: 'node', id: layerRow.dataset.layerId };
    else if (nodeEl) drag = { kind: 'node', id: nodeEl.dataset.nodeId };
    if (!drag) return;

    state.drag = drag;
    document.body.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'copyMove';
    try { e.dataTransfer.setData('text/plain', drag.kind + ':' + (drag.id || drag.type)); } catch (err) { /* ignore */ }

    const el = block || tile || layerRow || nodeEl;
    if (el && el.classList) {
      setTimeout(function () { el.classList.add('is-dragging'); }, 0);
    }
  }

  function onDragEnd() {
    state.drag = null;
    hideLine();
    clearLayerMarks();
    document.body.classList.remove('is-dragging');
    U.$$('.is-dragging').forEach(function (el) { el.classList.remove('is-dragging'); });
    state.viewport.classList.remove('is-drop');
  }

  function hideLine() {
    if (state.line) state.line.hidden = true;
  }

  /* ---------------------------------------------------------- canvas drop */

  function elementUnder(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el || !state.canvas.contains(el)) return null;
    return el;
  }

  function containerFor(el, draggedId) {
    let nodeEl = el && el.closest ? el.closest('[data-node-id]') : null;
    while (nodeEl && nodeEl !== state.pageRoot) {
      if (nodeEl.dataset.accepts === '1') {
        const id = nodeEl.dataset.nodeId;
        if (id !== draggedId && !(draggedId && M.isDescendant(WB.store.doc, draggedId, id))) {
          return { el: nodeEl, id: id };
        }
      }
      const parent = nodeEl.parentElement;
      nodeEl = parent ? parent.closest('[data-node-id]') : null;
    }
    return { el: state.pageRoot, id: null };
  }

  function insertion(containerEl, x, y, draggedId) {
    const kids = Array.prototype.slice.call(containerEl.children).filter(function (el) {
      return el.dataset && el.dataset.nodeId && el.dataset.nodeId !== draggedId;
    });
    if (!kids.length) return { index: 0, rect: containerEl.getBoundingClientRect(), mode: 'vertical', at: 'inside' };

    const cs = window.getComputedStyle(containerEl);
    const isGrid = cs.display === 'grid';
    const isRow = cs.display === 'flex' && cs.flexDirection.indexOf('row') === 0;

    if (isGrid) {
      let best = null;
      kids.forEach(function (el) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (!best || d < best.d) best = { el: el, r: r, d: d, cx: cx };
      });
      const idx = kids.indexOf(best.el);
      const before = x < best.cx;
      return { index: idx + (before ? 0 : 1), rect: best.r, mode: 'vertical', at: before ? 'before' : 'after' };
    }

    if (isRow) {
      for (let i = 0; i < kids.length; i++) {
        const r = kids[i].getBoundingClientRect();
        if (x < r.left + r.width / 2) return { index: i, rect: r, mode: 'horizontal', at: 'before' };
      }
      const last = kids[kids.length - 1];
      return { index: kids.length, rect: last.getBoundingClientRect(), mode: 'horizontal', at: 'after' };
    }

    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) return { index: i, rect: r, mode: 'vertical', at: 'before' };
    }
    const last = kids[kids.length - 1];
    return { index: kids.length, rect: last.getBoundingClientRect(), mode: 'vertical', at: 'after' };
  }

  function topLevelInsertion(x, y) {
    const kids = Array.prototype.slice.call(state.pageRoot.children).filter(function (el) {
      return el.dataset && el.dataset.nodeId;
    });
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) return { index: i, rect: r, mode: 'vertical', at: 'before' };
    }
    const last = kids[kids.length - 1];
    if (!last) return { index: 0, rect: state.pageRoot.getBoundingClientRect(), mode: 'vertical', at: 'inside' };
    return { index: kids.length, rect: last.getBoundingClientRect(), mode: 'vertical', at: 'after' };
  }

  function showLine(ins) {
    const line = state.line;
    if (!line || !ins) return;
    const canvasRect = state.canvas.getBoundingClientRect();
    const scale = WB.store.zoom || 1;
    const r = ins.rect;
    const left = (r.left - canvasRect.left) / scale;
    const top = (r.top - canvasRect.top) / scale;
    const width = r.width / scale;
    const height = r.height / scale;

    line.hidden = false;
    line.className = 'drop-line';

    if (ins.mode === 'horizontal') {
      line.classList.add('vertical');
      let x = left;
      if (ins.at === 'after') x = left + width;
      line.style.left = x + 'px';
      line.style.top = top + 'px';
      line.style.height = height + 'px';
      line.style.width = '';
    } else {
      line.classList.add('horizontal');
      let y = top;
      if (ins.at === 'after') y = top + height;
      line.style.left = left + 'px';
      line.style.top = y + 'px';
      line.style.width = width + 'px';
      line.style.height = '';
    }
  }

  function onDragOver(e) {
    const drag = state.drag;
    if (!drag) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = drag.kind === 'node' ? 'move' : 'copy';
    state.viewport.classList.add('is-drop');

    if (drag.kind === 'block') {
      showLine(topLevelInsertion(e.clientX, e.clientY));
      return;
    }

    const el = elementUnder(e.clientX, e.clientY);
    if (!el) { hideLine(); return; }
    if (el.closest('.overlay') && el.closest('.overlay') !== el) {
      showLine(topLevelInsertion(e.clientX, e.clientY));
      return;
    }

    const container = containerFor(el, drag.kind === 'node' ? drag.id : null);
    showLine(insertion(container.el, e.clientX, e.clientY, drag.kind === 'node' ? drag.id : null));
  }

  function onDragLeave(e) {
    if (e.target === state.viewport || !state.viewport.contains(e.relatedTarget)) {
      hideLine();
      state.viewport.classList.remove('is-drop');
    }
  }

  function onDrop(e) {
    const drag = state.drag;
    if (!drag) return;
    e.preventDefault();
    state.viewport.classList.remove('is-drop');
    hideLine();

    const pageId = WB.store.pageId;

    if (drag.kind === 'block') {
      const ins = topLevelInsertion(e.clientX, e.clientY);
      WB.app.insertBlock(drag.id, null, ins.index, pageId);
      return;
    }

    const el = elementUnder(e.clientX, e.clientY);
    const container = containerFor(el, drag.kind === 'node' ? drag.id : null);
    const ins = insertion(container.el, e.clientX, e.clientY, drag.kind === 'node' ? drag.id : null);

    if (drag.kind === 'element') {
      WB.app.insertElement(drag.type, container.id, ins.index, pageId);
    } else if (drag.kind === 'node') {
      WB.app.moveNodeTo(drag.id, container.id, ins.index, pageId);
    }
    state.drag = null;
  }

  /* ---------------------------------------------------------- layers drop */

  function clearLayerMarks() {
    U.$$('.layer-drop').forEach(function (el) { el.remove(); });
  }

  function onLayerOver(e) {
    if (!state.drag || state.drag.kind !== 'node') return;
    const row = e.target.closest('.layer-row');
    if (!row) return;
    e.preventDefault();
    clearLayerMarks();
    const rect = row.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    const line = document.createElement('div');
    line.className = 'layer-drop';
    if (before) row.parentElement.insertBefore(line, row);
    else row.parentElement.insertBefore(line, row.nextSibling);
  }

  function onLayerLeave(e) {
    if (!state.drag) return;
    if (e.target === e.currentTarget || !e.currentTarget.contains(e.relatedTarget)) clearLayerMarks();
  }

  function onLayerDrop(e) {
    if (!state.drag || state.drag.kind !== 'node') return;
    const row = e.target.closest('.layer-row');
    if (!row) return;
    e.preventDefault();
    e.stopPropagation();
    clearLayerMarks();

    const targetId = row.dataset.layerId;
    const draggedId = state.drag.id;
    if (targetId === draggedId) return;
    if (M.isDescendant(WB.store.doc, draggedId, targetId)) return;

    const f = M.find(WB.store.doc, targetId);
    if (!f) return;
    const dragF = M.find(WB.store.doc, draggedId);
    if (!dragF) return;
    const rect = row.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    const parentId = f.parent ? f.parent.id : null;
    let index = f.index + (before ? 0 : 1);
    const sameParent = (dragF.parent ? dragF.parent.id : null) === parentId;
    if (sameParent && dragF.index < index) index -= 1;
    WB.app.moveNodeTo(draggedId, parentId, index, f.page.id);
    state.drag = null;
  }

  WB.dnd = { init: init, hideLine: hideLine };
})(window.WB = window.WB || {});
