/* Openframe — design tokens, element types and the style schema that drives
   both the inspector and the CSS generator. */
(function (WB) {
  'use strict';

  const FONTS = [
    { id: 'inter', label: 'Inter', stack: "'Inter', ui-sans-serif, system-ui, sans-serif", google: 'Inter:wght@400;500;600;700' },
    { id: 'dm-sans', label: 'DM Sans', stack: "'DM Sans', ui-sans-serif, system-ui, sans-serif", google: 'DM+Sans:wght@400;500;700' },
    { id: 'space-grotesk', label: 'Space Grotesk', stack: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif", google: 'Space+Grotesk:wght@500;700' },
    { id: 'fraunces', label: 'Fraunces', stack: "'Fraunces', Georgia, serif", google: 'Fraunces:wght@600;700' },
    { id: 'jetbrains', label: 'JetBrains Mono', stack: "'JetBrains Mono', ui-monospace, monospace", google: 'JetBrains+Mono:wght@400;600' },
    { id: 'georgia', label: 'Georgia (system)', stack: "Georgia, 'Times New Roman', serif" },
    { id: 'system', label: 'System UI', stack: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }
  ];

  const COLOR_TOKENS = [
    { key: 'primary', label: 'Primary' },
    { key: 'primaryDark', label: 'Primary dark' },
    { key: 'accent', label: 'Accent' },
    { key: 'ink', label: 'Ink' },
    { key: 'muted', label: 'Muted text' },
    { key: 'surface', label: 'Surface' },
    { key: 'canvas', label: 'Canvas' },
    { key: 'border', label: 'Border' }
  ];

  const BREAKPOINTS = [
    { id: 'desktop', label: 'Desktop', width: 1280, max: null, icon: 'monitor' },
    { id: 'tablet', label: 'Tablet', width: 900, max: 900, icon: 'tablet' },
    { id: 'mobile', label: 'Mobile', width: 390, max: 600, icon: 'phone' }
  ];

  const SHADOWS = {
    none: 'none',
    sm: '0 1px 2px rgba(15, 23, 42, .06), 0 1px 3px rgba(15, 23, 42, .10)',
    md: '0 4px 10px -2px rgba(15, 23, 42, .08), 0 12px 28px -12px rgba(15, 23, 42, .16)',
    lg: '0 18px 40px -18px rgba(15, 23, 42, .28), 0 6px 16px -8px rgba(15, 23, 42, .12)',
    xl: '0 40px 80px -32px rgba(15, 23, 42, .35)'
  };

  const ANIMATIONS = {
    none: 'None',
    'fade-up': 'Fade up',
    fade: 'Fade in',
    zoom: 'Zoom in',
    'slide-left': 'Slide left',
    'slide-right': 'Slide right'
  };

  const HOVERS = {
    none: 'None',
    lift: 'Lift',
    fade: 'Fade',
    underline: 'Underline'
  };

  /* ---- element types ---------------------------------------------------- */

  const ELEMENTS = {
    section: {
      label: 'Section', icon: 'section', tag: 'section', container: true,
      desc: 'Full-width band. The main building block of a page.',
      defaults: {
        styles: { display: 'flex', direction: 'column', alignItems: 'stretch', gap: 0, width: 'full', padT: 96, padR: 24, padB: 96, padL: 24 }
      },
      content: [{ k: 'anchor', label: 'Anchor id', type: 'text', placeholder: 'features' }]
    },
    container: {
      label: 'Container', icon: 'container', tag: 'div', container: true,
      desc: 'Centered wrapper with a max width.',
      defaults: {
        styles: { display: 'flex', direction: 'column', gap: 20, width: 'full', maxWidth: 1120 }
      },
      content: []
    },
    grid: {
      label: 'Grid', icon: 'grid', tag: 'div', container: true,
      desc: 'Responsive column grid for cards and galleries.',
      defaults: {
        styles: { display: 'grid', columns: 3, gap: 24, width: 'full' }
      },
      content: []
    },
    heading: {
      label: 'Heading', icon: 'heading', tag: 'h2', editable: true,
      desc: 'Display or section title.',
      defaults: {
        props: { text: 'A headline that lands', level: 2 },
        styles: { display: 'block', fontFamily: '$heading', fontSize: 44, weight: 700, lineHeight: 1.08, letterSpacing: -1, color: '$ink', align: 'left' }
      },
      content: [
        { k: 'text', label: 'Text', type: 'textarea', rows: 3, hint: '**bold**, *italic*, [link](url)' },
        { k: 'level', label: 'Level', type: 'select', options: [[1, 'H1'], [2, 'H2'], [3, 'H3'], [4, 'H4'], [5, 'H5'], [6, 'H6']] }
      ]
    },
    text: {
      label: 'Text', icon: 'text', tag: 'p', editable: true,
      desc: 'Paragraph, eyebrow or caption.',
      defaults: {
        props: { text: 'Write something worth reading. Double-click any text to edit it on the canvas.' },
        styles: { display: 'block', fontFamily: '$body', fontSize: 17, weight: 400, lineHeight: 1.7, color: '$muted', align: 'left' }
      },
      content: [{ k: 'text', label: 'Text', type: 'textarea', rows: 5, hint: '**bold**, *italic*, [link](url)' }]
    },
    button: {
      label: 'Button', icon: 'button', tag: 'a', editable: true,
      desc: 'Call to action. Link it to a page, anchor or URL.',
      defaults: {
        props: { text: 'Get started', href: '#', newTab: false, buttonType: 'button' },
        styles: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: 'auto', padT: 13, padR: 22, padB: 13, padL: 22, radius: 10, bg: '$primary', color: '#ffffff', fontFamily: '$body', fontSize: 15, weight: 600, align: 'center', borderWidth: 0, hover: 'lift' }
      },
      content: [
        { k: 'text', label: 'Label', type: 'text' },
        { k: 'href', label: 'Link', type: 'text', placeholder: '#features or about.html' },
        { k: 'newTab', label: 'Open in new tab', type: 'toggle' },
        { k: 'buttonType', label: 'Button type', type: 'select', options: [['button', 'Button'], ['submit', 'Submit'], ['reset', 'Reset']] }
      ]
    },
    link: {
      label: 'Link', icon: 'link', tag: 'a', editable: true,
      desc: 'Inline text link for navigation.',
      defaults: {
        props: { text: 'Learn more', href: '#', newTab: false },
        styles: { display: 'inline-block', fontFamily: '$body', fontSize: 15, weight: 500, color: '$primary', hover: 'underline' }
      },
      content: [
        { k: 'text', label: 'Label', type: 'text' },
        { k: 'href', label: 'Link', type: 'text' },
        { k: 'newTab', label: 'Open in new tab', type: 'toggle' }
      ]
    },
    image: {
      label: 'Image', icon: 'image', tag: 'img',
      desc: 'Photo or illustration. Paste any image URL.',
      defaults: {
        props: { src: '', alt: '', objectFit: 'cover' },
        styles: { display: 'block', width: 'full', radius: 14, minHeight: 280, objectFit: 'cover' }
      },
      content: [
        { k: 'src', label: 'Image URL', type: 'text', placeholder: 'https://…' },
        { k: 'alt', label: 'Alt text', type: 'text', placeholder: 'Describe the image' }
      ]
    },
    icon: {
      label: 'Icon', icon: 'star', tag: 'span', editable: true,
      desc: 'Emoji or symbol used as a small graphic.',
      defaults: {
        props: { text: '✦' },
        styles: { display: 'inline-block', fontFamily: '$body', fontSize: 28, lineHeight: 1, color: '$primary' }
      },
      content: [{ k: 'text', label: 'Glyph', type: 'text', hint: 'Paste an emoji or symbol' }]
    },
    divider: {
      label: 'Divider', icon: 'divider', tag: 'hr',
      desc: 'Thin rule to separate content.',
      defaults: {
        styles: { display: 'block', width: 'full', borderWidth: 1, borderStyle: 'solid', borderColor: '$border' }
      },
      content: []
    },
    spacer: {
      label: 'Spacer', icon: 'spacer', tag: 'div',
      desc: 'Vertical breathing room.',
      defaults: { styles: { display: 'block', width: 'full', minHeight: 48 } },
      content: []
    },
    embed: {
      label: 'Embed', icon: 'code', tag: 'div',
      desc: 'Drop in custom HTML, an iframe or a widget.',
      defaults: { props: { html: '<div style="padding:24px;border:1px dashed #cbd5e1;border-radius:12px;text-align:center;color:#64748b;font-family:system-ui">Custom HTML</div>' }, styles: { display: 'block', width: 'full' } },
      content: [{ k: 'html', label: 'HTML', type: 'textarea', rows: 8, mono: true }]
    },

    /* ---- forms ----------------------------------------------------------- */
    form: {
      label: 'Form', icon: 'form', tag: 'form', container: true,
      desc: 'Form wrapper. Set where it posts and how.',
      defaults: {
        props: { action: '', method: 'post', target: '' },
        styles: { display: 'flex', direction: 'column', gap: 16, width: 'full' }
      },
      content: [
        { k: 'action', label: 'Action URL', type: 'text', placeholder: '/subscribe or https://…' },
        { k: 'method', label: 'Method', type: 'select', options: [['get', 'GET'], ['post', 'POST']] },
        { k: 'target', label: 'Opens in', type: 'select', options: [['', 'Same tab'], ['_blank', 'New tab']] }
      ]
    },
    label: {
      label: 'Label', icon: 'label', tag: 'label', editable: true,
      desc: 'Field label. Point it at a field with the same id.',
      defaults: {
        props: { text: 'Email address', for: '' },
        styles: { display: 'block', fontFamily: '$body', fontSize: 14, weight: 600, color: '$ink', marB: 6 }
      },
      content: [
        { k: 'text', label: 'Text', type: 'text' },
        { k: 'for', label: 'Field id', type: 'text', placeholder: 'email' }
      ]
    },
    input: {
      label: 'Input', icon: 'input', tag: 'input',
      desc: 'Single-line field: text, email, password, number, date and more.',
      defaults: {
        props: { type: 'text', id: '', name: '', placeholder: '', value: '', required: false },
        styles: {
          display: 'block', width: 'full', padT: 11, padR: 13, padB: 11, padL: 13,
          radius: 9, borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
          bg: '$surface', fontFamily: '$body', fontSize: 15, color: '$ink'
        }
      },
      content: [
        { k: 'type', label: 'Type', type: 'select', options: [['text', 'Text'], ['email', 'Email'], ['password', 'Password'], ['number', 'Number'], ['tel', 'Phone'], ['url', 'URL'], ['search', 'Search'], ['date', 'Date'], ['time', 'Time'], ['color', 'Color'], ['file', 'File']] },
        { k: 'id', label: 'Field id', type: 'text', placeholder: 'email' },
        { k: 'name', label: 'Name', type: 'text', placeholder: 'email' },
        { k: 'placeholder', label: 'Placeholder', type: 'text' },
        { k: 'value', label: 'Value', type: 'text' },
        { k: 'required', label: 'Required', type: 'toggle' }
      ]
    },
    textarea: {
      label: 'Textarea', icon: 'textarea', tag: 'textarea',
      desc: 'Multi-line field for messages.',
      defaults: {
        props: { id: '', name: '', placeholder: '', rows: 5, required: false },
        styles: {
          display: 'block', width: 'full', minHeight: 120, padT: 11, padR: 13, padB: 11, padL: 13,
          radius: 9, borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
          bg: '$surface', fontFamily: '$body', fontSize: 15, lineHeight: 1.6, color: '$ink'
        }
      },
      content: [
        { k: 'id', label: 'Field id', type: 'text' },
        { k: 'name', label: 'Name', type: 'text' },
        { k: 'placeholder', label: 'Placeholder', type: 'text' },
        { k: 'rows', label: 'Rows', type: 'number', min: 2, max: 40, step: 1 },
        { k: 'required', label: 'Required', type: 'toggle' }
      ]
    },
    select: {
      label: 'Select', icon: 'select', tag: 'select', container: true,
      desc: 'Dropdown built from Option elements.',
      defaults: {
        props: { id: '', name: '', multiple: false },
        styles: {
          display: 'block', width: 'full', padT: 11, padR: 13, padB: 11, padL: 13,
          radius: 9, borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
          bg: '$surface', fontFamily: '$body', fontSize: 15, color: '$ink'
        }
      },
      content: [
        { k: 'id', label: 'Field id', type: 'text' },
        { k: 'name', label: 'Name', type: 'text' },
        { k: 'multiple', label: 'Allow multiple', type: 'toggle' }
      ]
    },
    option: {
      label: 'Option', icon: 'select', tag: 'option', editable: true,
      desc: 'One choice inside a Select.',
      defaults: {
        props: { text: 'Option', value: '' },
        styles: { display: 'block', fontFamily: '$body', fontSize: 15, color: '$ink' }
      },
      content: [
        { k: 'text', label: 'Text', type: 'text' },
        { k: 'value', label: 'Value', type: 'text' }
      ]
    },
    checkbox: {
      label: 'Checkbox', icon: 'check', tag: 'input',
      desc: 'Tick box for terms, reminders and switches.',
      defaults: {
        props: { id: '', name: '', checked: false },
        styles: { display: 'inline-block', width: 'auto', accentColor: '$primary' }
      },
      content: [
        { k: 'id', label: 'Field id', type: 'text' },
        { k: 'name', label: 'Name', type: 'text' },
        { k: 'checked', label: 'Checked', type: 'toggle' }
      ]
    },
    radio: {
      label: 'Radio', icon: 'radio', tag: 'input',
      desc: 'One choice from a set.',
      defaults: {
        props: { id: '', name: '', checked: false },
        styles: { display: 'inline-block', width: 'auto', accentColor: '$primary' }
      },
      content: [
        { k: 'id', label: 'Field id', type: 'text' },
        { k: 'name', label: 'Name', type: 'text' },
        { k: 'checked', label: 'Selected', type: 'toggle' }
      ]
    },

    /* ---- lists, tables, media ------------------------------------------- */
    list: {
      label: 'List', icon: 'list', tag: 'ul', container: true,
      desc: 'Bulleted or numbered list built from List item elements.',
      defaults: {
        props: { ordered: false },
        styles: { display: 'block', width: 'full', gap: 8, marL: 22, fontFamily: '$body', fontSize: 16, lineHeight: 1.7, color: '$muted' }
      },
      content: [{ k: 'ordered', label: 'Numbered', type: 'toggle' }]
    },
    listitem: {
      label: 'List item', icon: 'list', tag: 'li', editable: true,
      desc: 'One line of a list.',
      defaults: {
        props: { text: 'List item' },
        styles: { display: 'block', fontFamily: '$body', fontSize: 16, lineHeight: 1.7, color: '$muted' }
      },
      content: [{ k: 'text', label: 'Text', type: 'text' }]
    },
    table: {
      label: 'Table', icon: 'table', tag: 'table', container: true,
      desc: 'Data table built from rows and cells.',
      defaults: {
        styles: { display: 'block', width: 'full', borderWidth: 1, borderColor: '$border', borderStyle: 'solid', radius: 12, fontFamily: '$body', fontSize: 15, color: '$ink' }
      },
      content: []
    },
    row: {
      label: 'Table row', icon: 'table', tag: 'tr', container: true,
      desc: 'One row of a table.',
      defaults: {
        styles: { display: 'flex', direction: 'row', gap: 0, width: 'full', alignItems: 'stretch' }
      },
      content: []
    },
    cell: {
      label: 'Table cell', icon: 'table', tag: 'td', editable: true,
      desc: 'A cell of a table row.',
      defaults: {
        props: { text: 'Cell' },
        styles: { display: 'block', width: 'full', padT: 12, padR: 16, padB: 12, padL: 16, borderWidth: 1, borderColor: '$border', borderStyle: 'solid', fontFamily: '$body', fontSize: 15, color: '$ink' }
      },
      content: [{ k: 'text', label: 'Text', type: 'text' }]
    },
    headercell: {
      label: 'Header cell', icon: 'table', tag: 'th', editable: true,
      desc: 'A heading cell of a table row.',
      defaults: {
        props: { text: 'Heading' },
        styles: { display: 'block', width: 'full', padT: 12, padR: 16, padB: 12, padL: 16, borderWidth: 1, borderColor: '$border', borderStyle: 'solid', bg: '$canvas', fontFamily: '$body', fontSize: 14, weight: 600, color: '$ink' }
      },
      content: [{ k: 'text', label: 'Text', type: 'text' }]
    },
    video: {
      label: 'Video', icon: 'video', tag: 'video',
      desc: 'Self-hosted or embedded video file.',
      defaults: {
        props: { src: '', poster: '', controls: true, autoplay: false, loop: false, muted: false },
        styles: { display: 'block', width: 'full', radius: 14, bg: '#0f172a' }
      },
      content: [
        { k: 'src', label: 'Video URL', type: 'text', placeholder: 'https://…/clip.mp4' },
        { k: 'poster', label: 'Poster image URL', type: 'text' },
        { k: 'controls', label: 'Show controls', type: 'toggle' },
        { k: 'autoplay', label: 'Autoplay', type: 'toggle' },
        { k: 'loop', label: 'Loop', type: 'toggle' },
        { k: 'muted', label: 'Muted', type: 'toggle' }
      ]
    },
    audio: {
      label: 'Audio', icon: 'audio', tag: 'audio',
      desc: 'Sound file with a player.',
      defaults: {
        props: { src: '', controls: true, loop: false },
        styles: { display: 'block', width: 'full' }
      },
      content: [
        { k: 'src', label: 'Audio URL', type: 'text', placeholder: 'https://…/clip.mp3' },
        { k: 'controls', label: 'Show controls', type: 'toggle' },
        { k: 'loop', label: 'Loop', type: 'toggle' }
      ]
    },
    iframe: {
      label: 'Embed frame', icon: 'video', tag: 'iframe',
      desc: 'Embedded page, map or third-party widget.',
      defaults: {
        props: { src: '', height: 420, title: 'Embedded content' },
        styles: { display: 'block', width: 'full', radius: 14, borderWidth: 1, borderColor: '$border', borderStyle: 'solid' }
      },
      content: [
        { k: 'src', label: 'URL', type: 'text', placeholder: 'https://…' },
        { k: 'height', label: 'Height', type: 'number', min: 80, max: 1200, step: 10, unit: 'px' },
        { k: 'title', label: 'Title', type: 'text' }
      ]
    },
    details: {
      label: 'Accordion', icon: 'details', tag: 'details', container: true,
      desc: 'Collapsible section. Put Summary elements inside.',
      defaults: {
        styles: { display: 'block', width: 'full', borderWidth: 1, borderColor: '$border', borderStyle: 'solid', radius: 12, padT: 4, padR: 18, padB: 4, padL: 18, bg: '$surface', fontFamily: '$body', fontSize: 15, lineHeight: 1.7, color: '$muted' }
      },
      content: []
    },
    summary: {
      label: 'Summary', icon: 'details', tag: 'summary', editable: true,
      desc: 'The clickable title of an accordion.',
      defaults: {
        props: { text: 'More details' },
        styles: { display: 'block', width: 'full', padT: 14, padB: 14, fontFamily: '$body', fontSize: 16, weight: 600, color: '$ink', cursor: 'pointer' }
      },
      content: [{ k: 'text', label: 'Text', type: 'text' }]
    },
    figure: {
      label: 'Figure', icon: 'image', tag: 'figure', container: true,
      desc: 'Image with an optional caption.',
      defaults: {
        styles: { display: 'flex', direction: 'column', gap: 10, width: 'full' }
      },
      content: []
    },
    figcaption: {
      label: 'Caption', icon: 'text', tag: 'figcaption', editable: true,
      desc: 'Caption under a figure.',
      defaults: {
        props: { text: 'Caption' },
        styles: { display: 'block', fontFamily: '$body', fontSize: 13.5, lineHeight: 1.6, color: '$muted', align: 'center' }
      },
      content: [{ k: 'text', label: 'Text', type: 'text' }]
    },
    blockquote: {
      label: 'Quote', icon: 'quote', tag: 'blockquote', editable: true,
      desc: 'Pull quote or citation.',
      defaults: {
        props: { text: 'A short, memorable line.' },
        styles: { display: 'block', width: 'full', padT: 8, padR: 8, padB: 8, padL: 20, borderWidth: 1, borderColor: '$border', borderStyle: 'solid', fontFamily: '$body', fontSize: 19, lineHeight: 1.6, color: '$ink' }
      },
      content: [{ k: 'text', label: 'Text', type: 'textarea', rows: 3 }]
    },
    code: {
      label: 'Code', icon: 'code', tag: 'pre',
      desc: 'Preformatted code or terminal output.',
      defaults: {
        props: { text: 'npm run build' },
        styles: { display: 'block', width: 'full', padT: 16, padR: 18, padB: 16, padL: 18, radius: 12, bg: '$ink', fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 14, lineHeight: 1.7, color: '#e2e8f0' }
      },
      content: [{ k: 'text', label: 'Code', type: 'textarea', rows: 6, mono: true }]
    },
    progress: {
      label: 'Progress bar', icon: 'progress', tag: 'progress',
      desc: 'Progress indicator.',
      defaults: {
        props: { value: 60, max: 100 },
        styles: { display: 'block', width: 'full', accentColor: '$primary' }
      },
      content: [
        { k: 'value', label: 'Value', type: 'number', min: 0, max: 100, step: 1 },
        { k: 'max', label: 'Maximum', type: 'number', min: 1, max: 1000, step: 1 }
      ]
    },
    meter: {
      label: 'Meter', icon: 'progress', tag: 'meter',
      desc: 'Value inside a known range.',
      defaults: {
        props: { value: 40, max: 100, label: '' },
        styles: { display: 'block', width: 'full', accentColor: '$primary' }
      },
      content: [
        { k: 'value', label: 'Value', type: 'number', min: 0, max: 1000, step: 1 },
        { k: 'max', label: 'Maximum', type: 'number', min: 1, max: 1000, step: 1 },
        { k: 'label', label: 'Label', type: 'text' }
      ]
    }
  };

  const ELEMENT_ORDER = ['section', 'container', 'grid', 'heading', 'text', 'button', 'link', 'image', 'icon', 'divider', 'spacer', 'embed',
    'form', 'label', 'input', 'textarea', 'select', 'option', 'checkbox', 'radio',
    'list', 'listitem', 'table', 'row', 'cell', 'headercell',
    'video', 'audio', 'iframe', 'details', 'summary', 'figure', 'figcaption', 'blockquote', 'code', 'progress', 'meter'];

  const FONT_OPTIONS = [
    ['$heading', 'Heading font'],
    ['$body', 'Body font']
  ].concat(FONTS.map(function (f) { return [f.stack, f.label + ' (fixed)']; }));

  /* ---- inspector schema ------------------------------------------------- */

  /* ---- full CSS property table -------------------------------------------
     Every entry here becomes an inspector field AND a declaration in the
     exported stylesheet, so the builder can express anything CSS can. */

  const CSS_PROPS = [
    /* position */
    { k: 'position', css: 'position', type: 'select', label: 'Position', group: 'position', options: [['static', 'Static'], ['relative', 'Relative'], ['absolute', 'Absolute'], ['fixed', 'Fixed'], ['sticky', 'Sticky']] },
    { k: 'top', css: 'top', type: 'number', label: 'Top', group: 'position', min: -1200, max: 1200, step: 1, unit: 'px' },
    { k: 'right', css: 'right', type: 'number', label: 'Right', group: 'position', min: -1200, max: 1200, step: 1, unit: 'px' },
    { k: 'bottom', css: 'bottom', type: 'number', label: 'Bottom', group: 'position', min: -1200, max: 1200, step: 1, unit: 'px' },
    { k: 'left', css: 'left', type: 'number', label: 'Left', group: 'position', min: -1200, max: 1200, step: 1, unit: 'px' },
    { k: 'zIndex', css: 'z-index', type: 'unitless', label: 'Layer', group: 'position', min: -10, max: 999, step: 1 },
    { k: 'float', css: 'float', type: 'select', label: 'Float', group: 'position', options: [['none', 'None'], ['left', 'Left'], ['right', 'Right']] },
    { k: 'clear', css: 'clear', type: 'select', label: 'Clear', group: 'position', options: [['none', 'None'], ['left', 'Left'], ['right', 'Right'], ['both', 'Both']] },

    /* flex & grid */
    { k: 'rowGap', css: 'row-gap', type: 'number', label: 'Row gap', group: 'flexgrid', min: 0, max: 400, step: 1, unit: 'px' },
    { k: 'columnGap', css: 'column-gap', type: 'number', label: 'Column gap', group: 'flexgrid', min: 0, max: 400, step: 1, unit: 'px' },
    { k: 'flexGrow', css: 'flex-grow', type: 'unitless', label: 'Grow', group: 'flexgrid', min: 0, max: 12, step: 0.1 },
    { k: 'flexShrink', css: 'flex-shrink', type: 'unitless', label: 'Shrink', group: 'flexgrid', min: 0, max: 12, step: 0.1 },
    { k: 'flexBasis', css: 'flex-basis', type: 'text', label: 'Basis', group: 'flexgrid', placeholder: 'auto, 200px, 30%' },
    { k: 'order', css: 'order', type: 'unitless', label: 'Order', group: 'flexgrid', min: -10, max: 20, step: 1 },
    { k: 'justifyItems', css: 'justify-items', type: 'select', label: 'Justify items', group: 'flexgrid', options: [['auto', 'Auto'], ['start', 'Start'], ['center', 'Center'], ['end', 'End'], ['stretch', 'Stretch']] },
    { k: 'alignContent', css: 'align-content', type: 'select', label: 'Align content', group: 'flexgrid', options: [['normal', 'Normal'], ['start', 'Start'], ['center', 'Center'], ['end', 'End'], ['stretch', 'Stretch'], ['space-between', 'Space between']] },
    { k: 'gridTemplateColumns', css: 'grid-template-columns', type: 'text', label: 'Grid columns', group: 'flexgrid', placeholder: 'repeat(3, 1fr)' },
    { k: 'gridTemplateRows', css: 'grid-template-rows', type: 'text', label: 'Grid rows', group: 'flexgrid', placeholder: 'auto 1fr' },
    { k: 'gridAutoFlow', css: 'grid-auto-flow', type: 'select', label: 'Auto flow', group: 'flexgrid', options: [['row', 'Row'], ['column', 'Column'], ['row dense', 'Row dense'], ['column dense', 'Column dense']] },
    { k: 'gridColumn', css: 'grid-column', type: 'text', label: 'Grid column', group: 'flexgrid', placeholder: '1 / -1' },
    { k: 'gridRow', css: 'grid-row', type: 'text', label: 'Grid row', group: 'flexgrid', placeholder: '1 / 3' },

    /* box model */
    { k: 'height', css: 'height', type: 'number', label: 'Height', group: 'box', min: 0, max: 2400, step: 1, unit: 'px' },
    { k: 'maxHeight', css: 'max-height', type: 'number', label: 'Max height', group: 'box', min: 0, max: 2400, step: 10, unit: 'px' },
    { k: 'minWidth', css: 'min-width', type: 'number', label: 'Min width', group: 'box', min: 0, max: 2400, step: 10, unit: 'px' },
    { k: 'aspectRatio', css: 'aspect-ratio', type: 'text', label: 'Aspect ratio', group: 'box', placeholder: '16 / 9' },
    { k: 'boxSizing', css: 'box-sizing', type: 'select', label: 'Box sizing', group: 'box', options: [['border-box', 'Border box'], ['content-box', 'Content box']] },
    { k: 'overflow', css: 'overflow', type: 'select', label: 'Overflow', group: 'box', options: [['visible', 'Visible'], ['hidden', 'Hidden'], ['scroll', 'Scroll'], ['auto', 'Auto']] },
    { k: 'overflowX', css: 'overflow-x', type: 'select', label: 'Overflow X', group: 'box', options: [['visible', 'Visible'], ['hidden', 'Hidden'], ['scroll', 'Scroll'], ['auto', 'Auto']] },
    { k: 'overflowY', css: 'overflow-y', type: 'select', label: 'Overflow Y', group: 'box', options: [['visible', 'Visible'], ['hidden', 'Hidden'], ['scroll', 'Scroll'], ['auto', 'Auto']] },
    { k: 'objectPosition', css: 'object-position', type: 'select', label: 'Image position', group: 'box', options: [['center', 'Center'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']] },
    { k: 'bgPosition', css: 'background-position', type: 'select', label: 'Background position', group: 'box', options: [['center', 'Center'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']] },
    { k: 'bgRepeat', css: 'background-repeat', type: 'select', label: 'Background repeat', group: 'box', options: [['no-repeat', 'No repeat'], ['repeat', 'Repeat'], ['repeat-x', 'Repeat X'], ['repeat-y', 'Repeat Y']] },
    { k: 'bgAttachment', css: 'background-attachment', type: 'select', label: 'Background attach', group: 'box', options: [['scroll', 'Scroll'], ['fixed', 'Fixed'], ['local', 'Local']] },
    { k: 'bgBlendMode', css: 'background-blend-mode', type: 'select', label: 'Blend mode', group: 'box', options: [['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['soft-light', 'Soft light'], ['difference', 'Difference']] },
    { k: 'accentColor', css: 'accent-color', type: 'color', label: 'Accent color', group: 'box' },

    /* borders & outline */
    { k: 'borderTopWidth', css: 'border-top-width', type: 'number', label: 'Border top', group: 'bordersides', min: 0, max: 24, step: 1, unit: 'px' },
    { k: 'borderRightWidth', css: 'border-right-width', type: 'number', label: 'Border right', group: 'bordersides', min: 0, max: 24, step: 1, unit: 'px' },
    { k: 'borderBottomWidth', css: 'border-bottom-width', type: 'number', label: 'Border bottom', group: 'bordersides', min: 0, max: 24, step: 1, unit: 'px' },
    { k: 'borderLeftWidth', css: 'border-left-width', type: 'number', label: 'Border left', group: 'bordersides', min: 0, max: 24, step: 1, unit: 'px' },
    { k: 'borderTopColor', css: 'border-top-color', type: 'color', label: 'Border top color', group: 'bordersides' },
    { k: 'borderRightColor', css: 'border-right-color', type: 'color', label: 'Border right color', group: 'bordersides' },
    { k: 'borderBottomColor', css: 'border-bottom-color', type: 'color', label: 'Border bottom color', group: 'bordersides' },
    { k: 'borderLeftColor', css: 'border-left-color', type: 'color', label: 'Border left color', group: 'bordersides' },
    { k: 'outlineWidth', css: 'outline-width', type: 'number', label: 'Outline', group: 'bordersides', min: 0, max: 24, step: 1, unit: 'px' },
    { k: 'outlineStyle', css: 'outline-style', type: 'select', label: 'Outline style', group: 'bordersides', options: [['none', 'None'], ['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']] },
    { k: 'outlineColor', css: 'outline-color', type: 'color', label: 'Outline color', group: 'bordersides' },
    { k: 'outlineOffset', css: 'outline-offset', type: 'number', label: 'Outline offset', group: 'bordersides', min: 0, max: 40, step: 1, unit: 'px' },

    /* text detail */
    { k: 'fontStyle', css: 'font-style', type: 'select', label: 'Style', group: 'textadvanced', options: [['normal', 'Normal'], ['italic', 'Italic'], ['oblique', 'Oblique']] },
    { k: 'textIndent', css: 'text-indent', type: 'number', label: 'Indent', group: 'textadvanced', min: -200, max: 200, step: 1, unit: 'px' },
    { k: 'wordSpacing', css: 'word-spacing', type: 'number', label: 'Word spacing', group: 'textadvanced', min: -20, max: 40, step: 0.5, unit: 'px' },
    { k: 'whiteSpace', css: 'white-space', type: 'select', label: 'White space', group: 'textadvanced', options: [['normal', 'Normal'], ['pre', 'Pre'], ['pre-wrap', 'Pre wrap'], ['pre-line', 'Pre line'], ['nowrap', 'No wrap']] },
    { k: 'textDecoration', css: 'text-decoration', type: 'select', label: 'Decoration', group: 'textadvanced', options: [['none', 'None'], ['underline', 'Underline'], ['line-through', 'Line through'], ['overline', 'Overline']] },
    { k: 'textDecorationColor', css: 'text-decoration-color', type: 'color', label: 'Decoration color', group: 'textadvanced' },
    { k: 'textUnderlineOffset', css: 'text-underline-offset', type: 'number', label: 'Underline offset', group: 'textadvanced', min: -10, max: 40, step: 1, unit: 'px' },
    { k: 'verticalAlign', css: 'vertical-align', type: 'select', label: 'Vertical align', group: 'textadvanced', options: [['baseline', 'Baseline'], ['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom'], ['sub', 'Sub'], ['super', 'Super']] },
    { k: 'textOverflow', css: 'text-overflow', type: 'select', label: 'Text overflow', group: 'textadvanced', options: [['clip', 'Clip'], ['ellipsis', 'Ellipsis']] },
    { k: 'textWrap', css: 'text-wrap', type: 'select', label: 'Text wrap', group: 'textadvanced', options: [['wrap', 'Wrap'], ['nowrap', 'No wrap'], ['balance', 'Balance'], ['pretty', 'Pretty']] },
    { k: 'hyphens', css: 'hyphens', type: 'select', label: 'Hyphens', group: 'textadvanced', options: [['none', 'None'], ['auto', 'Auto'], ['manual', 'Manual']] },
    { k: 'listStyleType', css: 'list-style-type', type: 'select', label: 'Bullet style', group: 'textadvanced', options: [['disc', 'Disc'], ['circle', 'Circle'], ['square', 'Square'], ['decimal', 'Number'], ['none', 'None']] },
    { k: 'listStylePosition', css: 'list-style-position', type: 'select', label: 'Bullet position', group: 'textadvanced', options: [['outside', 'Outside'], ['inside', 'Inside']] },

    /* advanced effects */
    { k: 'transform', css: 'transform', type: 'text', label: 'Transform', group: 'effectsadvanced', placeholder: 'rotate(-3deg) scale(1.05)' },
    { k: 'filter', css: 'filter', type: 'text', label: 'Filter', group: 'effectsadvanced', placeholder: 'blur(2px) saturate(1.2)' },
    { k: 'backdropFilter', css: 'backdrop-filter', type: 'text', label: 'Backdrop filter', group: 'effectsadvanced', placeholder: 'blur(12px)' },
    { k: 'mixBlendMode', css: 'mix-blend-mode', type: 'select', label: 'Blend with page', group: 'effectsadvanced', options: [['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['soft-light', 'Soft light'], ['luminosity', 'Luminosity']] },
    { k: 'transition', css: 'transition', type: 'text', label: 'Transition', group: 'effectsadvanced', placeholder: 'all .25s ease' },
    { k: 'cursor', css: 'cursor', type: 'select', label: 'Cursor', group: 'effectsadvanced', options: [['auto', 'Auto'], ['pointer', 'Pointer'], ['default', 'Default'], ['text', 'Text'], ['move', 'Move'], ['grab', 'Grab'], ['not-allowed', 'Not allowed']] },
    { k: 'userSelect', css: 'user-select', type: 'select', label: 'Text selection', group: 'effectsadvanced', options: [['auto', 'Auto'], ['none', 'None'], ['text', 'Text'], ['all', 'All']] },
    { k: 'pointerEvents', css: 'pointer-events', type: 'select', label: 'Clicks pass through', group: 'effectsadvanced', options: [['auto', 'No'], ['none', 'Yes']] },
    { k: 'visibility', css: 'visibility', type: 'select', label: 'Visibility', group: 'effectsadvanced', options: [['visible', 'Visible'], ['hidden', 'Hidden']] },
    { k: 'resize', css: 'resize', type: 'select', label: 'Resizable', group: 'effectsadvanced', options: [['none', 'No'], ['both', 'Both'], ['horizontal', 'Horizontal'], ['vertical', 'Vertical']] }
  ];

  const isTexty = function (node) {
    return ['heading', 'text', 'button', 'link', 'icon', 'label', 'option', 'summary', 'figcaption', 'blockquote', 'code', 'cell', 'headercell', 'listitem'].indexOf(node.type) !== -1;
  };

  const STYLE_GROUPS = [
    {
      id: 'layout', label: 'Layout',
      fields: [
        { k: 'display', label: 'Display', type: 'segmented', options: [['block', 'Block'], ['flex', 'Flex'], ['grid', 'Grid'], ['none', 'None']] },
        { k: 'direction', label: 'Direction', type: 'segmented', options: [['column', 'Column'], ['row', 'Row']], when: function (n, s) { return s.display === 'flex'; } },
        { k: 'wrap', label: 'Wrap', type: 'segmented', options: [['nowrap', 'No wrap'], ['wrap', 'Wrap']], when: function (n, s) { return s.display === 'flex'; } },
        { k: 'alignItems', label: 'Align items', type: 'select', options: [['stretch', 'Stretch'], ['flex-start', 'Start'], ['center', 'Center'], ['flex-end', 'End'], ['baseline', 'Baseline']] },
        { k: 'justifyContent', label: 'Justify', type: 'select', options: [['flex-start', 'Start'], ['center', 'Center'], ['flex-end', 'End'], ['space-between', 'Space between'], ['space-around', 'Space around']] },
        { k: 'gap', label: 'Gap', type: 'number', min: 0, max: 200, step: 1, unit: 'px' },
        { k: 'columns', label: 'Columns', type: 'number', min: 1, max: 6, step: 1, when: function (n, s) { return s.display === 'grid'; } },
        { k: 'alignSelf', label: 'Self align', type: 'select', options: [['auto', 'Auto'], ['flex-start', 'Start'], ['center', 'Center'], ['flex-end', 'End'], ['stretch', 'Stretch']] },
        { k: 'push', label: 'Push to bottom', type: 'toggle' },
        { k: 'width', label: 'Width', type: 'segmented', options: [['auto', 'Auto'], ['full', 'Full']] },
        { k: 'maxWidth', label: 'Max width', type: 'number', min: 0, max: 2400, step: 10, unit: 'px' },
        { k: 'minHeight', label: 'Min height', type: 'number', min: 0, max: 2400, step: 10, unit: 'px' },
        { k: 'objectFit', label: 'Image fit', type: 'segmented', options: [['cover', 'Cover'], ['contain', 'Contain']], when: function (n) { return n.type === 'image'; } }
      ]
    },
    {
      id: 'type', label: 'Typography', when: function (n) { return isTexty(n); },
      fields: [
        { k: 'fontFamily', label: 'Font', type: 'select', options: FONT_OPTIONS },
        { k: 'fontSize', label: 'Size', type: 'number', min: 8, max: 200, step: 1, unit: 'px' },
        { k: 'weight', label: 'Weight', type: 'select', options: [[300, 'Light 300'], [400, 'Regular 400'], [500, 'Medium 500'], [600, 'Semibold 600'], [700, 'Bold 700'], [800, 'Extrabold 800']] },
        { k: 'lineHeight', label: 'Line height', type: 'number', min: 0.8, max: 3, step: 0.05 },
        { k: 'letterSpacing', label: 'Tracking', type: 'number', min: -8, max: 20, step: 0.1, unit: 'px' },
        { k: 'align', label: 'Align', type: 'segmented', options: [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] },
        { k: 'transform', label: 'Case', type: 'select', options: [['none', 'None'], ['uppercase', 'UPPERCASE'], ['capitalize', 'Capitalize']] },
        { k: 'color', label: 'Text color', type: 'color' }
      ]
    },
    { id: 'spacing', label: 'Spacing', custom: 'spacing' },
    { id: 'background', label: 'Background', custom: 'background' },
    {
      id: 'border', label: 'Border & shadow',
      fields: [
        { k: 'radius', label: 'Radius', type: 'number', min: 0, max: 200, step: 1, unit: 'px' },
        { k: 'borderWidth', label: 'Border', type: 'number', min: 0, max: 24, step: 1, unit: 'px' },
        { k: 'borderStyle', label: 'Border style', type: 'select', options: [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']] },
        { k: 'borderColor', label: 'Border color', type: 'color' },
        { k: 'shadow', label: 'Shadow', type: 'select', options: [['none', 'None'], ['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large'], ['xl', 'Extra large']] }
      ]
    },
    {
      id: 'effects', label: 'Effects',
      fields: [
        { k: 'opacity', label: 'Opacity', type: 'range', min: 0, max: 1, step: 0.01 },
        { k: 'hover', label: 'Hover', type: 'select', options: Object.keys(HOVERS).map(function (k) { return [k, HOVERS[k]]; }), when: function (n) { return ['button', 'link', 'image', 'container', 'grid'].indexOf(n.type) !== -1; } },
        { k: 'animation', label: 'On scroll', type: 'select', options: Object.keys(ANIMATIONS).map(function (k) { return [k, ANIMATIONS[k]]; }) }
      ]
    },
    { id: 'position', label: 'Position', fields: CSS_PROPS.filter(function (p) { return p.group === 'position'; }) },
    { id: 'flexgrid', label: 'Flex & grid', fields: CSS_PROPS.filter(function (p) { return p.group === 'flexgrid'; }) },
    { id: 'box', label: 'Box & background', fields: CSS_PROPS.filter(function (p) { return p.group === 'box'; }) },
    { id: 'bordersides', label: 'Border sides', fields: CSS_PROPS.filter(function (p) { return p.group === 'bordersides'; }) },
    { id: 'textadvanced', label: 'Text detail', when: isTexty, fields: CSS_PROPS.filter(function (p) { return p.group === 'textadvanced'; }) },
    { id: 'effectsadvanced', label: 'Advanced effects', fields: CSS_PROPS.filter(function (p) { return p.group === 'effectsadvanced'; }) },
    {
      id: 'custom', label: 'Custom CSS',
      fields: [{ k: 'customCSS', label: 'Extra CSS declarations', type: 'code' }]
    }
  ];

  WB.schema = {
    FONTS: FONTS, COLOR_TOKENS: COLOR_TOKENS, BREAKPOINTS: BREAKPOINTS, SHADOWS: SHADOWS,
    ANIMATIONS: ANIMATIONS, HOVERS: HOVERS, ELEMENTS: ELEMENTS, ELEMENT_ORDER: ELEMENT_ORDER,
    STYLE_GROUPS: STYLE_GROUPS, CSS_PROPS: CSS_PROPS,
    fontStack: function (id) {
      const f = FONTS.filter(function (x) { return x.id === id; })[0];
      return f ? f.stack : FONTS[0].stack;
    },
    font: function (id) { return FONTS.filter(function (x) { return x.id === id; })[0]; },
    breakpoint: function (id) {
      return BREAKPOINTS.filter(function (b) { return b.id === id; })[0] || BREAKPOINTS[0];
    }
  };
})(window.WB = window.WB || {});
