/* Openframe — small UI control kit used by the inspector and panels. */
(function (WB) {
  'use strict';
  const U = WB.util;
  const S = WB.schema;
  const h = U.h;

  let openPopover = null;

  function closePopover() {
    if (openPopover) {
      openPopover.el.remove();
      openPopover.trigger.classList.remove('is-open');
      openPopover = null;
    }
  }

  document.addEventListener('pointerdown', function (e) {
    if (!openPopover) return;
    if (openPopover.el.contains(e.target) || openPopover.trigger.contains(e.target)) return;
    closePopover();
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closePopover();
  });

  function popover(trigger, content, opts) {
    const o = opts || {};
    if (openPopover && openPopover.trigger === trigger) { closePopover(); return; }
    closePopover();
    const el = h('div', { class: 'popover' + (o.wide ? ' is-wide' : '') }, content);
    document.body.appendChild(el);
    trigger.classList.add('is-open');

    const r = trigger.getBoundingClientRect();
    const pr = el.getBoundingClientRect();
    let left = o.align === 'right' ? r.right - pr.width : r.left;
    let top = r.bottom + 8;
    if (top + pr.height > window.innerHeight - 8) top = Math.max(8, r.top - pr.height - 8);
    left = Math.max(8, Math.min(left, window.innerWidth - pr.width - 8));
    el.style.left = left + 'px';
    el.style.top = top + 'px';

    openPopover = { el: el, trigger: trigger };
    return el;
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function icon(name, cls) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon ' + (cls || ''));
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#i-' + name);
    svg.appendChild(use);
    return svg;
  }

  function field(label, control, opts) {
    const o = opts || {};
    const wrap = h('label', { class: 'field' + (o.wide ? ' is-wide' : '') + (o.inline ? ' is-inline' : '') },
      h('span', { class: 'field-label' }, label, o.reset ? h('button', {
        class: 'field-reset', type: 'button', title: 'Reset to inherited value',
        onclick: function (e) { e.preventDefault(); e.stopPropagation(); o.reset(); }
      }, '↺') : null),
      h('span', { class: 'field-control' }, control)
    );
    if (o.title) wrap.title = o.title;
    return wrap;
  }

  function number(opts) {
    const o = opts || {};
    const input = h('input', { class: 'input input-number', type: 'number', value: o.value === undefined || o.value === null ? '' : o.value });
    if (o.min !== undefined) input.min = o.min;
    if (o.max !== undefined) input.max = o.max;
    input.step = o.step !== undefined ? o.step : 1;
    if (o.placeholder) input.placeholder = o.placeholder;
    input.addEventListener('input', function () {
      if (input.value === '') { if (o.onEmpty) o.onEmpty(); return; }
      const v = parseFloat(input.value);
      if (!isNaN(v)) o.onChange(v);
    });
    return h('span', { class: 'input-wrap' }, input, o.unit ? h('span', { class: 'input-unit' }, o.unit) : null);
  }

  function text(opts) {
    const o = opts || {};
    const input = h('input', { class: 'input', type: 'text', value: o.value || '', placeholder: o.placeholder || '' });
    input.addEventListener('input', function () { o.onChange(input.value); });
    if (o.mono) input.classList.add('is-mono');
    return input;
  }

  function textarea(opts) {
    const o = opts || {};
    const input = h('textarea', { class: 'input is-textarea' + (o.mono ? ' is-mono' : ''), rows: o.rows || 4, placeholder: o.placeholder || '' });
    input.value = o.value || '';
    input.addEventListener('input', function () { o.onChange(input.value); });
    return input;
  }

  function select(opts) {
    const o = opts || {};
    const sel = h('select', { class: 'input input-select' });
    (o.options || []).forEach(function (pair) {
      const opt = h('option', { value: String(pair[0]) }, pair[1]);
      if (String(pair[0]) === String(o.value)) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () { o.onChange(sel.value); });
    return sel;
  }

  function segmented(opts) {
    const o = opts || {};
    const wrap = h('div', { class: 'seg' + (o.small ? ' is-small' : '') });
    (o.options || []).forEach(function (pair) {
      const b = h('button', {
        type: 'button', class: 'seg-btn' + (String(pair[0]) === String(o.value) ? ' is-active' : ''),
        title: pair[1],
        onclick: function () {
          wrap.querySelectorAll('.seg-btn').forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
          o.onChange(pair[0]);
        }
      }, pair[1]);
      wrap.appendChild(b);
    });
    return wrap;
  }

  function color(opts) {
    const o = opts || {};
    const theme = o.theme;
    const btn = h('button', { type: 'button', class: 'color-btn' });
    const swatch = h('span', { class: 'color-swatch' });
    const label = h('span', { class: 'color-label' });
    btn.appendChild(swatch);
    btn.appendChild(label);

    function describe(v) {
      if (!v) return 'None';
      if (v[0] === '$') {
        const tok = S.COLOR_TOKENS.filter(function (t) { return t.key === v.slice(1); })[0];
        return tok ? tok.label : v;
      }
      return v;
    }

    function paint(v) {
      const real = v && v[0] === '$' ? (theme.colors[v.slice(1)] || v) : v;
      swatch.style.background = real || 'transparent';
      swatch.classList.toggle('is-none', !v || v === 'transparent');
      label.textContent = describe(v);
    }

    function set(v) {
      paint(v);
      o.onChange(v);
      const inner = btn.querySelector('.color-label');
      if (inner) inner.textContent = describe(v);
    }

    paint(o.value);
    btn.addEventListener('click', function () {
      const content = h('div', { class: 'color-pop' });
      content.appendChild(h('div', { class: 'color-pop-title' }, 'Theme colors'));
      const grid = h('div', { class: 'color-tokens' });
      S.COLOR_TOKENS.forEach(function (t) {
        grid.appendChild(h('button', {
          type: 'button', class: 'color-token', title: t.label,
          onclick: function () { set('$' + t.key); }
        }, h('span', { class: 'color-swatch', style: { background: theme.colors[t.key] } }), h('span', null, t.label)));
      });
      content.appendChild(grid);
      content.appendChild(h('div', { class: 'color-pop-title' }, 'Custom'));
      const row = h('div', { class: 'color-custom' });
      const native = h('input', { type: 'color', class: 'color-native', value: (o.value && o.value[0] !== '$') ? (o.value === 'transparent' ? '#ffffff' : o.value) : theme.colors.primary });
      native.addEventListener('input', function () { set(native.value); });
      const hex = h('input', { type: 'text', class: 'input is-mono', value: o.value && o.value[0] !== '$' ? o.value : '', placeholder: '#4f46e5' });
      hex.addEventListener('input', function () {
        const v = hex.value.trim();
        if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) set(v);
      });
      row.appendChild(native);
      row.appendChild(hex);
      content.appendChild(row);
      if (o.allowNone) {
        content.appendChild(h('button', { type: 'button', class: 'btn btn-quiet btn-block', onclick: function () { set('transparent'); closePopover(); } }, 'Remove color'));
      }
      popover(btn, content, { wide: true });
    });

    btn._refresh = function (v) {
      o.value = v;
      paint(v);
    };
    return btn;
  }

  function toggle(opts) {
    const o = opts || {};
    const btn = h('button', { type: 'button', class: 'switch' + (o.value ? ' is-on' : ''), role: 'switch', 'aria-checked': o.value ? 'true' : 'false' },
      h('span', { class: 'switch-knob' }));
    btn.addEventListener('click', function () {
      const next = !btn.classList.contains('is-on');
      btn.classList.toggle('is-on', next);
      btn.setAttribute('aria-checked', next ? 'true' : 'false');
      o.onChange(next);
    });
    return btn;
  }

  function range(opts) {
    const o = opts || {};
    const val = h('span', { class: 'range-value' }, Math.round((o.value === undefined ? 1 : o.value) * (o.scale || 100)) + (o.suffix || ''));
    const input = h('input', { type: 'range', class: 'range', min: o.min === undefined ? 0 : o.min, max: o.max === undefined ? 100 : o.max, step: o.step || 1, value: o.value === undefined ? 0 : o.value });
    input.addEventListener('input', function () {
      const v = parseFloat(input.value);
      val.textContent = Math.round(v * (o.scale || 100)) + (o.suffix || '');
      o.onChange(v);
    });
    return h('span', { class: 'range-wrap' }, input, val);
  }

  function button(label, opts) {
    const o = opts || {};
    const b = h('button', { type: 'button', class: 'btn' + (o.variant ? ' btn-' + o.variant : '') + (o.block ? ' btn-block' : '') + (o.small ? ' is-small' : '') },
      o.icon ? icon(o.icon) : null, label ? h('span', null, label) : null);
    if (o.onClick) b.addEventListener('click', o.onClick);
    if (o.title) b.title = o.title;
    return b;
  }

  function group(title, content, opts) {
    const o = opts || {};
    return h('section', { class: 'group' + (o.open === false ? ' is-closed' : '') },
      h('header', { class: 'group-head' + (o.collapsible === false ? ' is-static' : ''), onclick: function (e) {
        if (o.collapsible === false) return;
        if (e.target.closest('button') && !e.target.closest('.group-toggle')) return;
        const sec = e.currentTarget.parentElement;
        sec.classList.toggle('is-closed');
      } },
      h('span', { class: 'group-title' }, title),
      o.extra || null,
      o.collapsible === false ? null : h('span', { class: 'group-toggle' }, icon('chevron'))
      ),
      h('div', { class: 'group-body' }, content)
    );
  }

  let toastTimer = 0;
  function toast(message, ms) {
    const root = document.getElementById('toastRoot');
    if (!root) return;
    root.innerHTML = '';
    const el = h('div', { class: 'toast' }, message);
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-in'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-in');
      setTimeout(function () { el.remove(); }, 250);
    }, ms || 2200);
  }

  WB.ui = {
    h: h, icon: icon, field: field, number: number, text: text, textarea: textarea,
    select: select, segmented: segmented, color: color, toggle: toggle, range: range,
    button: button, group: group, popover: popover, closePopover: closePopover, toast: toast
  };
})(window.WB = window.WB || {});
