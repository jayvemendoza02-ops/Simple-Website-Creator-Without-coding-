/* Openframe — single source of truth, undo/redo and local autosave. */
(function (WB) {
  'use strict';
  const M = WB.model;
  const U = WB.util;
  const KEY = 'openframe.doc.v1';

  const store = {
    doc: null,
    pageId: null,
    selectedId: null,
    breakpoint: 'desktop',
    zoom: 1,
    zoomMode: 'fit',
    past: [],
    future: [],
    listeners: [],
    _last: { key: null, time: 0 },
    _saveTimer: 0,

    init: function (doc) {
      this.doc = doc;
      this.pageId = doc.pages[0] ? doc.pages[0].id : null;
      this.selectedId = null;
      this.past = [];
      this.future = [];
      this._last = { key: null, time: 0 };
      this.emit('load');
    },

    on: function (fn) { this.listeners.push(fn); return fn; },
    emit: function (reason, extra) {
      const evt = Object.assign({ reason: reason, selectedId: this.selectedId }, extra || {});
      this.listeners.slice().forEach(function (fn) { fn(evt); });
    },

    page: function () { return M.findPage(this.doc, this.pageId); },
    selected: function () {
      if (!this.selectedId) return null;
      return M.find(this.doc, this.selectedId);
    },

    node: function (id) { return M.find(this.doc, id); },

    /* Run a mutation, snapshot for undo, notify listeners, autosave. */
    update: function (reason, fn, opts) {
      if (!this.doc) return false;
      const o = opts || {};
      const before = JSON.stringify(this.doc);
      fn(this.doc, this);
      const after = JSON.stringify(this.doc);
      if (before === after) return false;

      if (!o.noHistory) {
        const now = Date.now();
        const coalescing = o.coalesce && this._last.key === o.coalesce && (now - this._last.time) < 900;
        if (!coalescing) {
          this.past.push(before);
          if (this.past.length > 120) this.past.shift();
        }
        this._last = { key: o.coalesce || null, time: now };
        this.future.length = 0;
      }

      this.validate();
      this.emit(reason, o.extra);
      if (!o.noSave) this.scheduleSave();
      return true;
    },

    /* Validate page/selection after arbitrary mutations (undo, deletes). */
    validate: function () {
      if (!this.doc.pages.length) this.doc.pages.push(M.newPage('Home', '/'));
      if (!M.findPage(this.doc, this.pageId)) this.pageId = this.doc.pages[0].id;
      if (this.selectedId && !M.find(this.doc, this.selectedId)) this.selectedId = null;
    },

    select: function (id) {
      if (this.selectedId === id) return;
      this.selectedId = id;
      this.emit('select');
    },

    selectPage: function (id) {
      if (this.pageId === id) return;
      this.pageId = id;
      this.selectedId = null;
      this.emit('page');
    },

    setBreakpoint: function (id) {
      if (this.breakpoint === id) return;
      this.breakpoint = id;
      this.emit('breakpoint');
    },

    undo: function () {
      if (!this.past.length) return;
      this.future.push(JSON.stringify(this.doc));
      this.doc = JSON.parse(this.past.pop());
      this._last.key = null;
      this.validate();
      this.emit('history');
      this.scheduleSave();
    },

    redo: function () {
      if (!this.future.length) return;
      this.past.push(JSON.stringify(this.doc));
      this.doc = JSON.parse(this.future.pop());
      this._last.key = null;
      this.validate();
      this.emit('history');
      this.scheduleSave();
    },

    canUndo: function () { return this.past.length > 0; },
    canRedo: function () { return this.future.length > 0; },

    /* ---- pages ---------------------------------------------------------- */

    addPage: function (name) {
      const self = this;
      let page = null;
      this.update('pages', function (doc) {
        let n = 1;
        const base = (name || 'Page').trim() || 'Page';
        let label = base;
        while (doc.pages.some(function (p) { return p.name === label; })) { n++; label = base + ' ' + n; }
        const slug = U.slugify(label, 'page');
        let path = '/' + slug;
        let i = 1;
        while (doc.pages.some(function (p) { return p.path === path; })) { i++; path = '/' + slug + '-' + i; }
        page = M.newPage(label, path);
        page.title = label;
        doc.pages.push(page);
        self.pageId = page.id;
        self.selectedId = null;
      }, { noSave: true });
      this.emit('page');
      this.scheduleSave();
      return page;
    },

    duplicatePage: function (id) {
      const self = this;
      this.update('pages', function (doc) {
        const src = M.findPage(doc, id);
        if (!src) return;
        const copy = JSON.parse(JSON.stringify(src));
        copy.id = U.uid('pg');
        copy.name = src.name + ' copy';
        copy.title = copy.name;
        let path = src.path.replace(/\/$/, '') + '-copy';
        if (path[0] !== '/') path = '/' + path;
        let i = 1;
        while (doc.pages.some(function (p) { return p.path === path; })) { i++; path = src.path.replace(/\/$/, '') + '-copy-' + i; }
        copy.path = path;
        copy.nodes.forEach(function reid(n) {
          n.id = U.uid(n.type.slice(0, 2));
          n.children.forEach(reid);
        });
        const index = doc.pages.indexOf(src);
        doc.pages.splice(index + 1, 0, copy);
        self.pageId = copy.id;
        self.selectedId = null;
      }, { noSave: true });
      this.emit('page');
      this.scheduleSave();
    },

    deletePage: function (id) {
      if (this.doc.pages.length <= 1) return false;
      this.update('pages', function (doc) {
        const idx = doc.pages.findIndex(function (p) { return p.id === id; });
        if (idx === -1) return;
        doc.pages.splice(idx, 1);
        store.pageId = doc.pages[Math.max(0, idx - 1)].id;
        store.selectedId = null;
      }, { noSave: true });
      this.emit('page');
      this.scheduleSave();
      return true;
    },

    /* ---- persistence ---------------------------------------------------- */

    scheduleSave: function () {
      const self = this;
      clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(function () { self.saveNow(); }, 400);
    },

    saveNow: function () {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          doc: this.doc, pageId: this.pageId, savedAt: Date.now()
        }));
        this.emit('saved');
      } catch (e) {
        this.emit('save-error', { error: e });
      }
    },

    loadSaved: function () {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || !data.doc || !data.doc.pages) return null;
        return data;
      } catch (e) { return null; }
    },

    clearSaved: function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    }
  };

  WB.store = store;
})(window.WB = window.WB || {});
