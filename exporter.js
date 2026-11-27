/* Openframe — export to clean, readable HTML + CSS + vanilla JS. */
(function (WB) {
  'use strict';
  const M = WB.model;
  const S = WB.schema;
  const U = WB.util;

  const RESERVED = ['html', 'body', 'main', 'head', 'root', 'js', 'page', 'site', 'container', 'section'];

  function classMap(doc) {
    const map = new Map();
    const taken = new Set(RESERVED);
    doc.pages.forEach(function (page) {
      M.walk(page.nodes, function (node) {
        let base = U.slugify(node.name, node.type);
        if (/^[0-9]/.test(base)) base = 'n-' + base;
        let name = base;
        let i = 1;
        while (taken.has(name)) { i++; name = base + '-' + i; }
        taken.add(name);
        map.set(node.id, name);
      });
    });
    return map;
  }

  function rule(selector, obj) {
    const keys = Object.keys(obj);
    if (!keys.length) return '';
    return selector + '{' + keys.map(function (k) { return k + ':' + obj[k]; }).join(';') + '}';
  }

  function buildCss(doc, map) {
    const t = doc.theme;
    const rootVars = [];
    S.COLOR_TOKENS.forEach(function (tok) {
      const key = tok.key.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); });
      rootVars.push('--color-' + key + ':' + (t.colors[tok.key] || '#000000'));
    });
    rootVars.push('--font-heading:' + S.fontStack(t.fonts.heading));
    rootVars.push('--font-body:' + S.fontStack(t.fonts.body));

    let css = ':root{' + rootVars.join(';') + '}\n';
    css += '*,*::before,*::after{box-sizing:border-box}\n';
    css += 'html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}\n';
    css += 'body{margin:0;font-family:var(--font-body);color:var(--color-ink);background:var(--color-surface);line-height:1.6;-webkit-font-smoothing:antialiased}\n';
    css += 'h1,h2,h3,h4,h5,h6,p{margin:0}\n';
    css += 'a{color:inherit;text-decoration:none}\n';
    css += 'img,svg{max-width:100%;display:block}\n';
    css += 'button{border:0;background:none;font:inherit;color:inherit;cursor:pointer}\n';
    css += 'hr{border:0;margin:0;padding:0}\n';
    css += 'code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em;background:rgba(15,23,42,.06);padding:.12em .38em;border-radius:.35em}\n';
    css += 'input,select,textarea,button{font:inherit;color:inherit}\n';
    css += 'input,textarea,select{max-width:100%}\n';
    css += 'textarea{resize:vertical}\n';
    css += 'table{border-collapse:collapse;width:100%}\n';
    css += 'td,th{text-align:left;vertical-align:top}\n';
    css += 'ul,ol{padding-left:22px}\n';
    css += 'blockquote,figure,pre{margin:0}\n';
    css += 'details>summary{list-style:none;cursor:pointer}\n';
    css += 'details>summary::-webkit-details-marker{display:none}\n';
    css += 'video,iframe,progress{display:block;max-width:100%}\n';
    css += ':focus-visible{outline:2px solid var(--color-primary);outline-offset:3px}\n';
    css += '.js [data-anim]{opacity:0;will-change:opacity,transform}\n';
    css += '.js [data-anim="fade-up"]{transform:translateY(26px)}\n';
    css += '.js [data-anim="fade"]{transform:none}\n';
    css += '.js [data-anim="zoom"]{transform:scale(.96)}\n';
    css += '.js [data-anim="slide-left"]{transform:translateX(32px)}\n';
    css += '.js [data-anim="slide-right"]{transform:translateX(-32px)}\n';
    css += '.js [data-anim].is-in{opacity:1;transform:none;transition:opacity .7s ease,transform .7s cubic-bezier(.22,.61,.36,1)}\n';
    css += '@media (prefers-reduced-motion:reduce){.js [data-anim]{opacity:1!important;transform:none!important}}\n';

    const tablet = [];
    const mobile = [];

    doc.pages.forEach(function (page) {
      M.walk(page.nodes, function (node) {
        const cls = map.get(node.id);
        if (!cls || node.hidden) return;
        css += rule('.' + cls, M.toCss(node, doc.theme, 'desktop', 'export')) + '\n';

        const base = M.mergeStyles(node, 'desktop');
        if (base.hover === 'lift') {
          css += '.' + cls + ':hover{transform:translateY(-2px);box-shadow:0 14px 30px -16px rgba(15,23,42,.45)}\n';
        } else if (base.hover === 'fade') {
          css += '.' + cls + ':hover{opacity:.82}\n';
        } else if (base.hover === 'underline') {
          css += '.' + cls + ':hover{text-decoration:underline;text-underline-offset:3px}\n';
        }

        if (node.styles.tablet && Object.keys(node.styles.tablet).length) {
          tablet.push(rule('.' + cls, M.toCss(node, doc.theme, 'tablet', 'export')));
        }
        if (node.styles.mobile && Object.keys(node.styles.mobile).length) {
          mobile.push(rule('.' + cls, M.toCss(node, doc.theme, 'mobile', 'export')));
        }
      });
    });

    if (tablet.length) css += '@media (max-width:900px){\n' + tablet.join('\n') + '\n}\n';
    if (mobile.length) css += '@media (max-width:600px){\n' + mobile.join('\n') + '\n}\n';

    return css;
  }

  function attrsFor(node) {
    let out = '';
    if (node.props.anchor) out += ' id="' + U.esc(U.slugify(node.props.anchor, 'section')) + '"';
    if (node.props.attrs) {
      U.parseAttrs(node.props.attrs).forEach(function (pair) {
        out += ' ' + pair[0] + '="' + U.esc(pair[1]) + '"';
      });
    }
    return out;
  }

  function classAttr(node, map) {
    let cls = map.get(node.id) || U.slugify(node.name, node.type);
    if (node.styles.base.animation && node.styles.base.animation !== 'none') cls += ' wb-reveal';
    return cls;
  }

  /* ---- element specific HTML -------------------------------------------- */

  function inputAttrs(p, type) {
    let out = '';
    if (type) out += ' type="' + U.esc(type) + '"';
    if (p.id) out += ' id="' + U.esc(p.id) + '"';
    if (p.name) out += ' name="' + U.esc(p.name) + '"';
    if (p.placeholder) out += ' placeholder="' + U.esc(p.placeholder) + '"';
    if (p.value !== undefined && p.value !== null && p.value !== '') out += ' value="' + U.esc(p.value) + '"';
    if (p.required) out += ' required';
    if (p.checked) out += ' checked';
    if (p.multiple) out += ' multiple';
    if (p.rows) out += ' rows="' + Number(p.rows) + '"';
    return out;
  }

  function nodeHtml(node, doc, map) {
    if (node.hidden) return '';
    const cls = classAttr(node, map);
    const attrs = attrsFor(node);
    const anim = node.styles.base.animation && node.styles.base.animation !== 'none'
      ? ' data-anim="' + U.esc(node.styles.base.animation) + '"' : '';
    const p = node.props || {};
    let open = '';
    let close = '';

    const children = function () {
      return (node.children && node.children.length)
        ? node.children.map(function (child) { return nodeHtml(child, doc, map); }).join('')
        : '';
    };

    if (node.type === 'heading') {
      const lvl = Math.min(6, Math.max(1, Number(p.level) || 2));
      open = '<h' + lvl; close = '</h' + lvl + '>';
    } else if (node.type === 'text') {
      open = '<p'; close = '</p>';
    } else if (node.type === 'button') {
      if (p.href) {
        open = '<a href="' + U.esc(p.href) + '"';
        if (p.newTab) open += ' target="_blank" rel="noopener"';
        close = '</a>';
      } else {
        open = '<button type="' + U.esc(p.buttonType || 'button') + '"';
        close = '</button>';
      }
    } else if (node.type === 'link') {
      open = '<a href="' + U.esc(p.href || '#') + '"';
      if (p.newTab) open += ' target="_blank" rel="noopener"';
      close = '</a>';
    } else if (node.type === 'image') {
      return '<img class="' + cls + '"' + attrs + anim + ' src="' + U.esc(p.src || M.IMAGE_PLACEHOLDER) + '" alt="' + U.esc(p.alt || '') + '" loading="lazy" decoding="async">';
    } else if (node.type === 'icon') {
      open = '<span aria-hidden="true"'; close = '</span>';
    } else if (node.type === 'divider') {
      open = '<hr'; close = '';
    } else if (node.type === 'spacer') {
      open = '<div aria-hidden="true"'; close = '</div>';
    } else if (node.type === 'embed') {
      return p.html || '';
    } else if (node.type === 'section') {
      open = '<section'; close = '</section>';
    } else if (node.type === 'form') {
      open = '<form';
      if (p.action) open += ' action="' + U.esc(p.action) + '"';
      open += ' method="' + U.esc(p.method || 'post') + '"';
      if (p.target) open += ' target="' + U.esc(p.target) + '"';
      close = '</form>';
    } else if (node.type === 'input') {
      return '<input class="' + cls + '"' + attrs + anim + inputAttrs(p, p.type || 'text') + '>';
    } else if (node.type === 'checkbox' || node.type === 'radio') {
      return '<input class="' + cls + '"' + attrs + anim + inputAttrs(p, node.type) + '>';
    } else if (node.type === 'textarea') {
      return '<textarea class="' + cls + '"' + attrs + anim + inputAttrs(p, null) + '>' + U.esc(p.text || '') + '</textarea>';
    } else if (node.type === 'select') {
      open = '<select';
      if (p.id) open += ' id="' + U.esc(p.id) + '"';
      if (p.name) open += ' name="' + U.esc(p.name) + '"';
      if (p.multiple) open += ' multiple';
      close = '</select>';
    } else if (node.type === 'option') {
      open = '<option value="' + U.esc(p.value || p.text || '') + '"'; close = '</option>';
    } else if (node.type === 'label') {
      open = '<label';
      if (p.for) open += ' for="' + U.esc(p.for) + '"';
      close = '</label>';
    } else if (node.type === 'list') {
      open = p.ordered ? '<ol' : '<ul'; close = p.ordered ? '</ol>' : '</ul>';
    } else if (node.type === 'listitem') {
      open = '<li'; close = '</li>';
    } else if (node.type === 'table') {
      open = '<table'; close = '</table>';
    } else if (node.type === 'row') {
      open = '<tr'; close = '</tr>';
    } else if (node.type === 'cell') {
      open = '<td'; close = '</td>';
    } else if (node.type === 'headercell') {
      open = '<th'; close = '</th>';
    } else if (node.type === 'video') {
      open = '<video';
      if (p.src) open += ' src="' + U.esc(p.src) + '"';
      if (p.poster) open += ' poster="' + U.esc(p.poster) + '"';
      if (p.controls !== false) open += ' controls';
      if (p.autoplay) open += ' autoplay';
      if (p.loop) open += ' loop';
      if (p.muted) open += ' muted';
      close = '</video>';
    } else if (node.type === 'audio') {
      open = '<audio';
      if (p.src) open += ' src="' + U.esc(p.src) + '"';
      if (p.controls !== false) open += ' controls';
      if (p.loop) open += ' loop';
      close = '</audio>';
    } else if (node.type === 'iframe') {
      open = '<iframe';
      if (p.src) open += ' src="' + U.esc(p.src) + '"';
      if (p.title) open += ' title="' + U.esc(p.title) + '"';
      if (p.height) open += ' height="' + Number(p.height) + '"';
      open += ' loading="lazy"';
      close = '</iframe>';
    } else if (node.type === 'details') {
      open = '<details'; close = '</details>';
    } else if (node.type === 'summary') {
      open = '<summary'; close = '</summary>';
    } else if (node.type === 'figure') {
      open = '<figure'; close = '</figure>';
    } else if (node.type === 'figcaption') {
      open = '<figcaption'; close = '</figcaption>';
    } else if (node.type === 'blockquote') {
      open = '<blockquote'; close = '</blockquote>';
    } else if (node.type === 'code') {
      open = '<pre'; close = '</pre>';
    } else if (node.type === 'progress') {
      return '<progress class="' + cls + '"' + attrs + anim + ' value="' + Number(p.value || 0) + '" max="' + Number(p.max || 100) + '"></progress>';
    } else if (node.type === 'meter') {
      return '<meter class="' + cls + '"' + attrs + anim + ' value="' + Number(p.value || 0) + '" max="' + Number(p.max || 100) + '"' + (p.label ? ' title="' + U.esc(p.label) + '"' : '') + '></meter>';
    } else {
      open = '<div'; close = '</div>';
    }

    let inner = '';
    if (node.type === 'heading' || node.type === 'text') {
      inner = U.inlineMd(p.text || '');
    } else if (node.type === 'button') {
      inner = U.esc(p.text || 'Button');
    } else if (node.type === 'link') {
      inner = U.esc(p.text || 'Link');
    } else if (node.type === 'icon') {
      inner = U.esc(p.text || '✦');
    } else if (node.type === 'label' || node.type === 'summary' || node.type === 'option' ||
      node.type === 'listitem' || node.type === 'cell' || node.type === 'headercell' ||
      node.type === 'figcaption') {
      inner = U.inlineMd(p.text || '');
    } else if (node.type === 'blockquote') {
      inner = '<p>' + U.inlineMd(p.text || '') + '</p>';
    } else if (node.type === 'code') {
      inner = U.esc(p.text || '');
    } else if (node.children && node.children.length) {
      inner = children();
    }

    return open + ' class="' + cls + '"' + attrs + anim + '>' + inner + close;
  }

  function fontHref(doc) {
    const ids = [doc.theme.fonts.heading, doc.theme.fonts.body];
    const fams = [];
    ids.forEach(function (id) {
      const f = S.font(id);
      if (f && f.google && fams.indexOf(f.google) === -1) fams.push(f.google);
    });
    if (!fams.length) return '';
    return 'https://fonts.googleapis.com/css2?' + fams.map(function (g) { return 'family=' + g; }).join('&') + '&display=swap';
  }

  function pageHtml(doc, page, map, css, opts) {
    const o = opts || {};
    const font = fontHref(doc);
    const body = (page.nodes || []).map(function (node) { return nodeHtml(node, doc, map); }).join('\n');
    const head = [
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<title>' + U.esc(page.title || page.name || doc.name) + '</title>',
      page.description ? '<meta name="description" content="' + U.esc(page.description) + '">' : '',
      font ? '<link rel="preconnect" href="https://fonts.googleapis.com">' : '',
      font ? '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' : '',
      font ? '<link rel="stylesheet" href="' + font + '">' : '',
      o.inline ? '<style>\n' + css + '</style>' : '<link rel="stylesheet" href="styles.css">',
      '<script>document.documentElement.classList.add("js")</script>'
    ].filter(Boolean).join('\n');

    return '<!doctype html>\n<html lang="en">\n<head>\n' + head + '\n</head>\n<body>\n<main>\n' +
      body + '\n</main>\n' + (o.inline ? '<script>\n' + buildJs() + '</script>\n' : '<script src="script.js" defer></script>\n') +
      '</body>\n</html>\n';
  }

  function buildJs() {
    return [
      '(function () {',
      "  document.documentElement.classList.add('js');",
      '',
      '  /* Mobile navigation */',
      "  var toggle = document.querySelector('[data-nav-toggle]');",
      "  var links = document.querySelector('[data-nav-links]');",
      '  if (toggle && links) {',
      "    var setOpen = function (open) {",
      "      links.setAttribute('data-open', open ? 'true' : 'false');",
      "      links.style.display = open ? 'flex' : '';",
      "      links.style.width = open ? '100%' : '';",
      "      links.style.order = open ? '3' : '';",
      "      links.style.paddingTop = open ? '12px' : '';",
      '    };',
      "    toggle.addEventListener('click', function (event) {",
      '      event.preventDefault();',
      "      setOpen(links.getAttribute('data-open') !== 'true');",
      '    });',
      "    var mq = window.matchMedia('(max-width: 600px)');",
      "    var close = function () { setOpen(false); };",
      "    if (mq.addEventListener) mq.addEventListener('change', close);",
      "    else if (mq.addListener) mq.addListener(close);",
      '  }',
      '',
      '  /* Scroll reveal */',
      "  var items = document.querySelectorAll('[data-anim]');",
      "  if ('IntersectionObserver' in window) {",
      '    var io = new IntersectionObserver(function (entries) {',
      '      entries.forEach(function (entry) {',
      '        if (entry.isIntersecting) {',
      "          entry.target.classList.add('is-in');",
      '          io.unobserve(entry.target);',
      '        }',
      '      });',
      "    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });",
      '    items.forEach(function (el) { io.observe(el); });',
      '  } else {',
      "    items.forEach(function (el) { el.classList.add('is-in'); });",
      '  }',
      '',
      '  /* Current year helper: <span data-year></span> */',
      "  document.querySelectorAll('[data-year]').forEach(function (el) {",
      '    el.textContent = String(new Date().getFullYear());',
      '  });',
      '})();'
    ].join('\n');
  }

  function readme(doc, files) {
    return [
      '# ' + doc.name,
      '',
      'A static site exported from **Openframe** — visual editing, open code.',
      '',
      '## Files',
      '',
      files.map(function (f) { return '- `' + f.name + '`'; }).join('\n'),
      '',
      '## Run it',
      '',
      'Open `index.html` in a browser, or serve the folder:',
      '',
      '```bash',
      'python -m http.server 8080',
      '```',
      '',
      'Then visit http://localhost:8080.',
      '',
      '## Editing',
      '',
      'This is plain HTML, CSS and JavaScript with no build step and no dependencies.',
      'Styles are ordinary classes; theme colors live in `:root` inside `styles.css`.',
      'The only script is a small progressive-enhancement file (mobile nav + scroll reveal).',
      '',
      '## Deploy',
      '',
      'Upload the folder to Netlify, Vercel, GitHub Pages, or any static host.',
      ''
    ].join('\n');
  }

  function build(doc) {
    const map = classMap(doc);
    const css = buildCss(doc, map);
    const js = buildJs();
    const files = [];
    const used = new Set();

    doc.pages.forEach(function (page) {
      let name = M.pageFile(page);
      if (used.has(name)) {
        name = name.replace(/\.html$/i, '-' + U.slugify(page.name, 'page') + '.html');
      }
      used.add(name);
      files.push({ name: name, text: pageHtml(doc, page, map, css), kind: 'html', pageId: page.id });
    });

    files.push({ name: 'styles.css', text: css, kind: 'css' });
    files.push({ name: 'script.js', text: js, kind: 'js' });
    files.push({ name: 'README.md', text: readme(doc, files), kind: 'md' });

    return { files: files, css: css, js: js, map: map };
  }

  function standalone(doc, pageId) {
    const out = build(doc);
    const page = M.findPage(doc, pageId) || doc.pages[0];
    return pageHtml(doc, page, out.map, out.css, { inline: true });
  }

  function downloadZip(doc) {
    const out = build(doc);
    const blob = WB.zip.blob(out.files.map(function (f) { return { name: f.name, text: f.text }; }));
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = U.slugify(doc.name, 'site') + '.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    return out;
  }

  WB.exporter = {
    build: build, standalone: standalone, downloadZip: downloadZip,
    pageHtml: pageHtml, buildCss: buildCss, buildJs: buildJs
  };
})(window.WB = window.WB || {});
