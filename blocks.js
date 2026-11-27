/* Openframe — ready-made page blocks. Everything is ordinary nodes with
   theme tokens, so a block can be edited like anything else after insert. */
(function (WB) {
  'use strict';
  const M = WB.model;

  function n(type, name, o) {
    const opts = o || {};
    const node = M.newNode(type, {
      name: name,
      props: opts.props || {},
      styles: opts.styles || {},
      tablet: opts.tablet || {},
      mobile: opts.mobile || {},
      children: opts.children || []
    });
    return node;
  }

  const sec = function (name, styles, children, props) {
    return n('section', name, { styles: styles, children: children, props: props });
  };
  const box = function (name, styles, children, mobile) {
    return n('container', name, { styles: styles, children: children, mobile: mobile });
  };
  const txt = function (name, text, styles, mobile) {
    return n('text', name, { props: { text: text }, styles: styles, mobile: mobile });
  };
  const hd = function (name, text, level, styles, mobile) {
    return n('heading', name, { props: { text: text, level: level }, styles: styles, mobile: mobile });
  };
  const btn = function (name, text, href, styles) {
    return n('button', name, { props: { text: text, href: href }, styles: styles });
  };
  const img = function (name, src, alt, styles, mobile) {
    return n('image', name, { props: { src: src, alt: alt }, styles: styles, mobile: mobile });
  };
  const link = function (name, text, href, styles) {
    return n('link', name, { props: { text: text, href: href }, styles: styles });
  };

  const ghost = {
    bg: 'transparent', color: '$ink', borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
    shadow: 'none', hover: 'lift'
  };

  const field = function (name, labelText, inputName, type, placeholder, id) {
    return n('container', name, {
      styles: { display: 'flex', direction: 'column', gap: 6, width: 'full' },
      children: [
        n('label', labelText, {
          props: { text: labelText, for: id },
          styles: { display: 'block', fontFamily: '$body', fontSize: 14, weight: 600, color: '$ink' }
        }),
        n('input', inputName, {
          props: { type: type, id: id, name: id, placeholder: placeholder, required: true },
          styles: {
            display: 'block', width: 'full', padT: 11, padR: 13, padB: 11, padL: 13,
            radius: 9, borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
            bg: '$surface', fontFamily: '$body', fontSize: 15, color: '$ink'
          }
        })
      ]
    });
  };

  const submit = function (name, text) {
    return n('button', name, {
      props: { text: text, href: '', buttonType: 'submit' },
      styles: {
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: 'full',
        padT: 13, padR: 22, padB: 13, padL: 22, radius: 10, bg: '$primary', color: '#ffffff',
        fontFamily: '$body', fontSize: 15, weight: 600, align: 'center', borderWidth: 0, hover: 'lift'
      }
    });
  };

  const blocks = [
    /* ---------------------------------------------------------------- navbar */
    {
      id: 'navbar', name: 'Navbar', group: 'Structure',
      desc: 'Logo, links and a call to action.',
      build: function () {
        return [sec('Navbar', { padT: 16, padR: 24, padB: 16, padL: 24, bg: '$surface', gap: 0, shadow: 'sm', animation: 'none' }, [
          n('container', 'Nav inner', {
            styles: { display: 'flex', direction: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24, width: 'full', maxWidth: 1120 },
            mobile: { gap: 12, wrap: 'wrap' },
            children: [
              hd('Logo', 'Lumen', 4, { fontSize: 22, letterSpacing: -0.6, fontFamily: '$heading', weight: 700, color: '$ink' }),
              n('container', 'Nav links', {
                props: { attrs: 'data-nav-links' },
                styles: { display: 'flex', direction: 'row', alignItems: 'center', gap: 28, width: 'auto', maxWidth: 0 },
                mobile: { display: 'none' },
                children: [
                  link('Nav link', 'Features', '#features', { color: '$ink', weight: 500, fontSize: 15 }),
                  link('Nav link', 'Pricing', '#pricing', { color: '$ink', weight: 500, fontSize: 15 }),
                  link('Nav link', 'About', 'about.html', { color: '$ink', weight: 500, fontSize: 15 }),
                  link('Nav link', 'Log in', 'login.html', { color: '$ink', weight: 500, fontSize: 15 }),
                  link('Nav link', 'Contact', 'contact.html', { color: '$ink', weight: 500, fontSize: 15 })
                ]
              }),
              n('button', 'Menu button', {
                props: { text: 'Menu', href: '#', attrs: 'data-nav-toggle' },
                styles: { display: 'none', bg: 'transparent', color: '$ink', borderWidth: 1, borderColor: '$border', borderStyle: 'solid', padT: 8, padR: 14, padB: 8, padL: 14, radius: 8, fontSize: 14, weight: 600 },
                mobile: { display: 'inline-flex' }
              }),
              btn('Nav CTA', 'Get started', '#cta', { padT: 10, padR: 18, padB: 10, padL: 18, fontSize: 14 })
            ]
          })
        ])];
      }
    },

    /* ------------------------------------------------------------------ hero */
    {
      id: 'hero', name: 'Hero, centered', group: 'Heroes',
      desc: 'Big headline, supporting copy and two buttons.',
      build: function () {
        return [sec('Hero', { padT: 104, padR: 24, padB: 104, padL: 24, bg: '$canvas', gap: 0, animation: 'fade-up' }, [
          n('container', 'Hero content', {
            styles: { display: 'flex', direction: 'column', alignItems: 'center', gap: 22, width: 'full', maxWidth: 880 },
            children: [
              txt('Eyebrow', 'NEW · DESIGN TO CODE', { fontFamily: '$body', fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary', align: 'center' }),
              hd('Hero title', 'Clarity for your\nproduct team.', 1, { fontSize: 66, lineHeight: 1.02, letterSpacing: -2.6, align: 'center', maxWidth: 820 },
                { fontSize: 40, letterSpacing: -1.4 }),
              txt('Hero lead', 'Plan, design and ship in one calm workspace. Lumen keeps every decision in reach so the work can move.', { fontSize: 19, lineHeight: 1.65, color: '$muted', align: 'center', maxWidth: 620 },
                { fontSize: 16 }),
              box('Hero actions', { display: 'flex', direction: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, width: 'auto', maxWidth: 0, wrap: 'wrap' }, [
                btn('Primary button', 'Start free', '#pricing', { padT: 14, padR: 24, padB: 14, padL: 24 }),
                btn('Secondary button', 'See features', '#features', Object.assign({ padT: 14, padR: 24, padB: 14, padL: 24 }, ghost))
              ]),
              txt('Hero microcopy', 'Free 14-day trial · No credit card', { fontSize: 13, color: '$muted', align: 'center' })
            ]
          })
        ], { anchor: 'top' })];
      }
    },

    /* ------------------------------------------------------------- hero split */
    {
      id: 'hero-split', name: 'Hero, split', group: 'Heroes',
      desc: 'Text on one side, image on the other.',
      build: function () {
        return [sec('Split hero', { padT: 88, padR: 24, padB: 88, padL: 24, bg: '$surface', gap: 0 }, [
          n('container', 'Split inner', {
            styles: { display: 'grid', columns: 2, gap: 56, width: 'full', maxWidth: 1120, alignItems: 'center' },
            mobile: { columns: 1, gap: 32 },
            children: [
              box('Split copy', { display: 'flex', direction: 'column', gap: 20, width: 'full', maxWidth: 0 }, [
                txt('Eyebrow', 'WHY LUMEN', { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary' }),
                hd('Split title', 'A workspace that\nthinks in systems.', 2, { fontSize: 48, lineHeight: 1.06, letterSpacing: -1.6 }, { fontSize: 32, letterSpacing: -1 }),
                txt('Split text', 'Components, tokens and content stay connected. Change the system once and watch every page follow.', { fontSize: 17, lineHeight: 1.7, color: '$muted' }),
                btn('Split button', 'Explore the system', '#features', { alignSelf: 'flex-start', padT: 13, padR: 22, padB: 13, padL: 22 })
              ]),
              img('Split image', 'https://picsum.photos/seed/lumen-split/1100/900', 'Product interface on a desk', { radius: 18, minHeight: 420, shadow: 'lg' }, { minHeight: 280 })
            ]
          })
        ])];
      }
    },

    /* -------------------------------------------------------------- features */
    {
      id: 'features', name: 'Feature cards', group: 'Content',
      desc: 'Three cards with icon, title and copy.',
      build: function () {
        const card = function (icon, title, body) {
          return n('container', 'Feature card', {
            styles: { display: 'flex', direction: 'column', gap: 12, width: 'full', maxWidth: 0, padT: 28, padR: 24, padB: 28, padL: 24, bg: '$canvas', borderWidth: 1, borderColor: '$border', borderStyle: 'solid', radius: 16 },
            children: [
              n('icon', 'Feature icon', { props: { text: icon }, styles: { fontSize: 24, color: '$primary' } }),
              hd('Feature title', title, 3, { fontSize: 20, letterSpacing: -0.4 }),
              txt('Feature text', body, { fontSize: 15, lineHeight: 1.65, color: '$muted' })
            ]
          });
        };
        return [sec('Features', { padT: 96, padR: 24, padB: 96, padL: 24, bg: '$surface', gap: 0 }, [
          n('container', 'Features inner', {
            styles: { display: 'flex', direction: 'column', gap: 44, width: 'full', maxWidth: 1120 },
            children: [
              n('container', 'Section header', {
                styles: { display: 'flex', direction: 'column', gap: 14, width: 'full', maxWidth: 640, alignItems: 'center' },
                children: [
                  txt('Eyebrow', 'BUILT IN', { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary', align: 'center' }),
                  hd('Section title', 'Everything, already connected', 2, { fontSize: 40, letterSpacing: -1.4, align: 'center' }, { fontSize: 30 }),
                  txt('Section lead', 'A small, sharp set of tools. No plugin maze, no lock-in.', { fontSize: 17, color: '$muted', align: 'center' })
                ]
              }),
              n('grid', 'Feature grid', {
                styles: { display: 'grid', columns: 3, gap: 20, width: 'full' },
                mobile: { columns: 1 },
                children: [
                  card('✦', 'Live code export', 'Every edit becomes clean HTML, CSS and a little vanilla JS. Read it, own it, host it anywhere.'),
                  card('◐', 'Design tokens', 'Colors and fonts live in one theme. Update a token and the whole site follows instantly.'),
                  card('▤', 'Responsive by design', 'Tune desktop, tablet and mobile separately. The inspector writes real media queries.')
                ]
              })
            ]
          })
        ], { anchor: 'features' })];
      }
    },

    /* ----------------------------------------------------------------- stats */
    {
      id: 'stats', name: 'Stats row', group: 'Social proof',
      desc: 'Three numbers on a dark band.',
      build: function () {
        const stat = function (value, label) {
          return n('container', 'Stat', {
            styles: { display: 'flex', direction: 'column', gap: 6, width: 'full', maxWidth: 0 },
            children: [
              hd('Stat value', value, 3, { fontSize: 44, letterSpacing: -1.8, color: '#ffffff' }, { fontSize: 34 }),
              txt('Stat label', label, { fontSize: 14, color: '#94a3b8' })
            ]
          });
        };
        return [sec('Stats', { padT: 72, padR: 24, padB: 72, padL: 24, bg: '$ink', gap: 0 }, [
          n('container', 'Stats inner', {
            styles: { display: 'grid', columns: 3, gap: 32, width: 'full', maxWidth: 960 },
            mobile: { columns: 1, gap: 28 },
            children: [
              stat('12k+', 'Teams shipping with Lumen'),
              stat('38%', 'Faster from idea to launch'),
              stat('99.9%', 'Uptime across regions')
            ]
          })
        ])];
      }
    },

    /* --------------------------------------------------------------- gallery */
    {
      id: 'gallery', name: 'Gallery', group: 'Media',
      desc: 'Six-image grid with a short intro.',
      build: function () {
        const seeds = ['studio', 'grid', 'paper', 'desk', 'form', 'light'];
        return [sec('Gallery', { padT: 96, padR: 24, padB: 96, padL: 24, bg: '$canvas', gap: 0 }, [
          n('container', 'Gallery inner', {
            styles: { display: 'flex', direction: 'column', gap: 36, width: 'full', maxWidth: 1120 },
            children: [
              hd('Gallery title', 'Selected work', 2, { fontSize: 40, letterSpacing: -1.4 }, { fontSize: 30 }),
              n('grid', 'Gallery grid', {
                styles: { display: 'grid', columns: 3, gap: 14, width: 'full' },
                mobile: { columns: 1 },
                children: seeds.map(function (seed, i) {
                  return img('Gallery image ' + (i + 1), 'https://picsum.photos/seed/lumen-' + seed + '/900/700', 'Project photo ' + (i + 1), { minHeight: 220, radius: 12, hover: 'fade' });
                })
              })
            ]
          })
        ])];
      }
    },

    /* ----------------------------------------------------------- testimonial */
    {
      id: 'testimonial', name: 'Testimonial', group: 'Social proof',
      desc: 'A large quote with attribution.',
      build: function () {
        return [sec('Testimonial', { padT: 104, padR: 24, padB: 104, padL: 24, bg: '$ink', gap: 0 }, [
          n('container', 'Quote inner', {
            styles: { display: 'flex', direction: 'column', alignItems: 'center', gap: 24, width: 'full', maxWidth: 880 },
            children: [
              n('icon', 'Quote mark', { props: { text: '“' }, styles: { fontSize: 64, lineHeight: 0.6, color: '$accent', fontFamily: '$heading' } }),
              txt('Quote', 'Lumen replaced four tools for us. The team finally argues about the work, not about where the work lives.', { fontFamily: '$heading', fontSize: 30, lineHeight: 1.4, color: '#f8fafc', weight: 500, align: 'center' }, { fontSize: 23 }),
              txt('Quote author', 'Maya Chen · Head of Product, Northwind', { fontSize: 14, color: '#94a3b8', align: 'center' })
            ]
          })
        ])];
      }
    },

    /* --------------------------------------------------------------- pricing */
    {
      id: 'pricing', name: 'Pricing', group: 'Commerce',
      desc: 'Three plans with a highlighted middle tier.',
      build: function () {
        const plan = function (name, price, note, features, featured) {
          const card = n('container', 'Plan · ' + name, {
            styles: {
              display: 'flex', direction: 'column', gap: 16, width: 'full', maxWidth: 0, padT: 30, padR: 26, padB: 30, padL: 26,
              bg: '$surface', borderWidth: 1, borderColor: featured ? '$primary' : '$border', borderStyle: 'solid',
              radius: 16, shadow: featured ? 'md' : 'none'
            },
            children: [
              txt('Plan name', name, { fontSize: 12, weight: 600, letterSpacing: 1.6, transform: 'uppercase', color: featured ? '$primary' : '$muted' }),
              hd('Plan price', price, 3, { fontSize: 40, letterSpacing: -1.6 }),
              txt('Plan note', note, { fontSize: 14, color: '$muted' }),
              n('divider', 'Plan divider', { styles: { borderWidth: 1, borderColor: '$border' } }),
              txt('Plan features', features.join('\n'), { fontSize: 14.5, lineHeight: 2, color: '$ink' }),
              btn('Plan button', featured ? 'Choose ' + name : 'Get ' + name, '#cta', featured
                ? { padT: 12, padR: 20, padB: 12, padL: 20, alignSelf: 'stretch', push: true }
                : Object.assign({ padT: 12, padR: 20, padB: 12, padL: 20, alignSelf: 'stretch', push: true }, ghost))
            ]
          });
          return card;
        };
        return [sec('Pricing', { padT: 96, padR: 24, padB: 96, padL: 24, bg: '$surface', gap: 0 }, [
          n('container', 'Pricing inner', {
            styles: { display: 'flex', direction: 'column', gap: 40, width: 'full', maxWidth: 1120 },
            children: [
              n('container', 'Pricing header', {
                styles: { display: 'flex', direction: 'column', gap: 12, alignItems: 'center', width: 'full', maxWidth: 0 },
                children: [
                  hd('Pricing title', 'Simple, honest pricing', 2, { fontSize: 40, letterSpacing: -1.4, align: 'center' }, { fontSize: 30 }),
                  txt('Pricing lead', 'Start free. Upgrade when the team grows.', { fontSize: 17, color: '$muted', align: 'center' })
                ]
              }),
              n('grid', 'Pricing grid', {
                styles: { display: 'grid', columns: 3, gap: 20, width: 'full', alignItems: 'stretch' },
                mobile: { columns: 1 },
                children: [
                  plan('Starter', '$0', 'For one project', ['1 workspace', '3 pages', 'Community support'], false),
                  plan('Studio', '$24', 'Per editor, monthly', ['Unlimited pages', 'Design tokens', 'Code export', 'Priority support'], true),
                  plan('Scale', '$79', 'For growing teams', ['Everything in Studio', 'SSO and audit log', 'Dedicated success'], false)
                ]
              })
            ]
          })
        ], { anchor: 'pricing' })];
      }
    },

    /* ----------------------------------------------------------------- login */
    {
      id: 'login', name: 'Log in', group: 'Commerce',
      desc: 'Email and password form in a centered card.',
      build: function () {
        return [sec('Login', { display: 'flex', direction: 'column', gap: 0, width: 'full', padT: 64, padR: 24, padB: 96, padL: 24, bg: '$canvas' }, [
          n('container', 'Login shell', {
            styles: { display: 'flex', direction: 'column', gap: 18, width: 'full', maxWidth: 470 },
            children: [
              n('container', 'Login card', {
                styles: {
                  display: 'flex', direction: 'column', gap: 16, width: 'full', maxWidth: 0,
                  padT: 36, padR: 34, padB: 36, padL: 34,
                  bg: '$surface', borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
                  radius: 20, shadow: 'md'
                },
                mobile: { padT: 26, padR: 22, padB: 28, padL: 22 },
                children: [
                  txt('Login eyebrow', 'MEMBERS', { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary' }),
                  hd('Login title', 'Welcome back', 1, { fontFamily: '$heading', fontSize: 34, lineHeight: 1.1, letterSpacing: -1.1, color: '$ink' }, { fontSize: 28, letterSpacing: -0.8 }),
                  txt('Login lead', 'Log in to your Lumen workspace. Your projects are right where you left them.', { fontSize: 15.5, lineHeight: 1.6, color: '$muted' }),
                  n('form', 'Login form', {
                    props: { action: '/login', method: 'post' },
                    styles: { display: 'flex', direction: 'column', gap: 16, width: 'full' },
                    children: [
                      field('Email field', 'Email', 'Email', 'email', 'you@company.com', 'email'),
                      field('Password field', 'Password', 'Password', 'password', 'Your password', 'password'),
                      n('container', 'Form options', {
                        styles: { display: 'flex', direction: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: 'full' },
                        children: [
                          n('container', 'Remember me', {
                            styles: { display: 'flex', direction: 'row', alignItems: 'center', gap: 8, width: 'auto' },
                            children: [
                              n('checkbox', 'Remember checkbox', { props: { id: 'remember', name: 'remember' }, styles: { display: 'inline-block', width: 'auto', accentColor: '$primary' } }),
                              n('label', 'Remember label', { props: { text: 'Remember me', for: 'remember' }, styles: { display: 'inline-block', fontFamily: '$body', fontSize: 13.5, color: '$muted', cursor: 'pointer' } })
                            ]
                          }),
                          n('link', 'Forgot password', { props: { text: 'Forgot password?', href: '#' }, styles: { display: 'inline-block', fontFamily: '$body', fontSize: 13.5, color: '$primary' } })
                        ]
                      }),
                      submit('Log in button', 'Log in')
                    ]
                  })
                ]
              }),
              txt('Login note', 'New to Lumen? [Start a free trial](index.html) — no credit card.', { fontSize: 13, lineHeight: 1.6, color: '$muted', align: 'center' })
            ]
          })
        ], { anchor: 'login' })];
      }
    },

    /* --------------------------------------------------------------- contact */
    {
      id: 'contact', name: 'Contact form', group: 'Commerce',
      desc: 'Name, email and message — a real, editable form.',
      build: function () {
        return [sec('Contact', { display: 'flex', direction: 'column', gap: 0, width: 'full', padT: 80, padR: 24, padB: 96, padL: 24, bg: '$canvas' }, [
          n('container', 'Contact inner', {
            styles: { display: 'flex', direction: 'column', gap: 28, width: 'full', maxWidth: 620 },
            children: [
              n('container', 'Contact header', {
                styles: { display: 'flex', direction: 'column', gap: 10, width: 'full', maxWidth: 0 },
                children: [
                  txt('Contact eyebrow', 'CONTACT', { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary' }),
                  hd('Contact title', 'Talk to us', 2, { fontFamily: '$heading', fontSize: 36, letterSpacing: -1.2, color: '$ink' }, { fontSize: 28 }),
                  txt('Contact lead', 'Tell us what you need and we will reply within one working day.', { fontSize: 16, lineHeight: 1.7, color: '$muted' })
                ]
              }),
              n('form', 'Contact form', {
                props: { action: '/contact', method: 'post' },
                styles: { display: 'flex', direction: 'column', gap: 16, width: 'full' },
                children: [
                  field('Name field', 'Your name', 'Name', 'text', 'Ada Lovelace', 'name'),
                  field('Email field', 'Email address', 'Email', 'email', 'you@company.com', 'email'),
                  n('container', 'Message field', {
                    styles: { display: 'flex', direction: 'column', gap: 6, width: 'full' },
                    children: [
                      n('label', 'Message label', { props: { text: 'Message', for: 'message' }, styles: { display: 'block', fontFamily: '$body', fontSize: 14, weight: 600, color: '$ink' } }),
                      n('textarea', 'Message textarea', {
                        props: { id: 'message', name: 'message', placeholder: 'How can we help?', rows: 6, required: true },
                        styles: {
                          display: 'block', width: 'full', minHeight: 140, padT: 12, padR: 13, padB: 12, padL: 13,
                          radius: 9, borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
                          bg: '$surface', fontFamily: '$body', fontSize: 15, lineHeight: 1.6, color: '$ink'
                        }
                      })
                    ]
                  }),
                  submit('Send button', 'Send message')
                ]
              })
            ]
          })
        ], { anchor: 'contact' })];
      }
    },

    /* ------------------------------------------------------------------- faq */
    {
      id: 'faq', name: 'FAQ', group: 'Content',
      desc: 'Collapsible questions built with accordion elements.',
      build: function () {
        const item = function (question, answer) {
          return n('details', 'Question', {
            styles: {
              display: 'block', width: 'full', bg: '$surface', borderWidth: 1, borderColor: '$border',
              borderStyle: 'solid', radius: 12, padT: 2, padR: 20, padB: 2, padL: 20, fontFamily: '$body',
              fontSize: 15, lineHeight: 1.75, color: '$muted'
            },
            children: [
              n('summary', 'Question title', {
                props: { text: question },
                styles: { display: 'block', width: 'full', padT: 16, padB: 16, fontFamily: '$body', fontSize: 16.5, weight: 600, color: '$ink', cursor: 'pointer' }
              }),
              n('text', 'Question answer', {
                props: { text: answer },
                styles: { fontFamily: '$body', fontSize: 15, lineHeight: 1.75, color: '$muted', padB: 16 }
              })
            ]
          });
        };
        return [sec('FAQ', { display: 'flex', direction: 'column', gap: 0, width: 'full', padT: 80, padR: 24, padB: 96, padL: 24, bg: '$surface' }, [
          n('container', 'FAQ inner', {
            styles: { display: 'flex', direction: 'column', gap: 28, width: 'full', maxWidth: 760 },
            children: [
              n('container', 'FAQ header', {
                styles: { display: 'flex', direction: 'column', gap: 10, width: 'full', maxWidth: 0 },
                children: [
                  txt('FAQ eyebrow', 'FAQ', { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary' }),
                  hd('FAQ title', 'Questions, answered', 2, { fontFamily: '$heading', fontSize: 36, letterSpacing: -1.2, color: '$ink' }, { fontSize: 28 })
                ]
              }),
              n('container', 'FAQ list', {
                styles: { display: 'flex', direction: 'column', gap: 12, width: 'full' },
                children: [
                  item('Can I export my site at any time?', 'Yes. Every edit is plain HTML, CSS and JavaScript you can read, copy and host yourself. There is no lock-in and no export fee.'),
                  item('Do I need to know how to code?', 'No. You build with blocks and controls. If you do know code, the export is ordinary markup with readable class names.'),
                  item('Can I use my own fonts and colors?', 'Yes. The theme tab holds your color and font tokens, and every element follows them. You can also add your own font files.'),
                  item('How do responsive layouts work?', 'Tune a page on desktop, tablet and mobile separately. Openframe writes the differences as real media queries in the exported CSS.')
                ]
              })
            ]
          })
        ], { anchor: 'faq' })];
      }
    },

    /* ----------------------------------------------------------------- table */
    {
      id: 'table', name: 'Comparison table', group: 'Content',
      desc: 'Rows and cells you can edit like any other element.',
      build: function () {
        const cell = function (name, text, head) {
          return n(head ? 'headercell' : 'cell', name, {
            props: { text: text },
            styles: {
              display: 'block', width: 'full', flexGrow: 1, padT: 14, padR: 18, padB: 14, padL: 18,
              borderWidth: 1, borderColor: '$border', borderStyle: 'solid',
              bg: head ? '$canvas' : '$surface', fontFamily: '$body',
              fontSize: head ? 14 : 15, weight: head ? 600 : 400, color: '$ink'
            }
          });
        };
        const row = function (name, cells, head) {
          return n('row', name, {
            styles: { display: 'flex', direction: 'row', gap: 0, width: 'full', alignItems: 'stretch' },
            children: cells.map(function (c, i) { return cell('Cell ' + (i + 1), c, head); })
          });
        };
        return [sec('Table', { display: 'flex', direction: 'column', gap: 0, width: 'full', padT: 80, padR: 24, padB: 96, padL: 24, bg: '$surface' }, [
          n('container', 'Table inner', {
            styles: { display: 'flex', direction: 'column', gap: 24, width: 'full', maxWidth: 900 },
            children: [
              n('container', 'Table header', {
                styles: { display: 'flex', direction: 'column', gap: 10, width: 'full', maxWidth: 0 },
                children: [
                  txt('Table eyebrow', 'COMPARE', { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary' }),
                  hd('Table title', 'What is included', 2, { fontFamily: '$heading', fontSize: 36, letterSpacing: -1.2, color: '$ink' }, { fontSize: 28 })
                ]
              }),
              n('table', 'Comparison table', {
                styles: { display: 'block', width: 'full', borderWidth: 1, borderColor: '$border', borderStyle: 'solid', radius: 14, overflow: 'hidden', fontFamily: '$body', fontSize: 15, color: '$ink' },
                children: [
                  row('Head row', ['Feature', 'Starter', 'Studio', 'Scale'], true),
                  row('Row 1', ['Pages', '3', 'Unlimited', 'Unlimited']),
                  row('Row 2', ['Design tokens', '—', 'Included', 'Included']),
                  row('Row 3', ['Code export', '—', 'Included', 'Included']),
                  row('Row 4', ['Support', 'Community', 'Priority', 'Dedicated'])
                ]
              })
            ]
          })
        ], { anchor: 'table' })];
      }
    },

    /* ---------------------------------------------------------------- logos */
    {
      id: 'logos', name: 'Logo row', group: 'Social proof',
      desc: 'A quiet band of client wordmarks.',
      build: function () {
        const names = ['Northwind', 'Acme Co', 'Sable', 'Kite', 'Orbit'];
        return [sec('Logos', { padT: 44, padR: 24, padB: 44, padL: 24, bg: '$surface', gap: 0 }, [
          n('container', 'Logo row', {
            styles: { display: 'flex', direction: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24, width: 'full', maxWidth: 980, wrap: 'wrap' },
            mobile: { justifyContent: 'center', gap: 18 },
            children: names.map(function (name) {
              return hd('Logo · ' + name, name, 5, { fontFamily: '$heading', fontSize: 18, weight: 600, letterSpacing: -0.3, color: '$muted' }, { fontSize: 15 });
            })
          })
        ])];
      }
    },

    /* ------------------------------------------------------------------ cta */
    {
      id: 'cta', name: 'Call to action', group: 'Conversion',
      desc: 'A bold closing band with one button.',
      build: function () {
        return [sec('CTA', { padT: 88, padR: 24, padB: 88, padL: 24, bg: '$primary', gap: 0, animation: 'fade-up' }, [
          n('container', 'CTA inner', {
            styles: { display: 'flex', direction: 'column', alignItems: 'center', gap: 18, width: 'full', maxWidth: 720 },
            children: [
              hd('CTA title', 'Make the next thing', 2, { fontSize: 46, letterSpacing: -1.8, color: '#ffffff', align: 'center' }, { fontSize: 32 }),
              txt('CTA lead', 'A calmer way to plan, design and ship. Start with a blank page or a template.', { fontSize: 17, lineHeight: 1.7, color: '#e0e7ff', align: 'center' }),
              btn('CTA button', 'Start building', '#top', { bg: '#ffffff', color: '$primary', padT: 14, padR: 26, padB: 14, padL: 26, marT: 6, hover: 'lift' })
            ]
          })
        ], { anchor: 'cta' })];
      }
    },

    /* --------------------------------------------------------------- footer */
    {
      id: 'footer', name: 'Footer', group: 'Structure',
      desc: 'Brand, link columns and a fine-print row.',
      build: function () {
        const col = function (title, items) {
          return n('container', 'Footer column', {
            styles: { display: 'flex', direction: 'column', gap: 12, width: 'full', maxWidth: 0 },
            children: [txt('Footer heading', title, { fontSize: 12, weight: 600, letterSpacing: 1.6, transform: 'uppercase', color: '#94a3b8' })].concat(
              items.map(function (item) {
                return link('Footer link', item, '#', { color: '#e2e8f0', fontSize: 14, weight: 400 });
              })
            )
          });
        };
        return [sec('Footer', { padT: 64, padR: 24, padB: 40, padL: 24, bg: '$ink', gap: 40 }, [
          n('container', 'Footer inner', {
            styles: { display: 'flex', direction: 'column', gap: 36, width: 'full', maxWidth: 1120 },
            children: [
              n('grid', 'Footer grid', {
                styles: { display: 'grid', columns: 3, gap: 40, width: 'full', alignItems: 'start' },
                mobile: { columns: 1, gap: 28 },
                children: [
                  n('container', 'Footer brand', {
                    styles: { display: 'flex', direction: 'column', gap: 12, width: 'full', maxWidth: 300 },
                    children: [
                      hd('Footer logo', 'Lumen', 4, { fontSize: 22, letterSpacing: -0.6, color: '#ffffff' }),
                      txt('Footer blurb', 'A calm workspace for teams who care about the details.', { fontSize: 14, lineHeight: 1.7, color: '#94a3b8' })
                    ]
                  }),
                  col('Product', ['Features', 'Pricing', 'Changelog', 'Roadmap']),
                  col('Company', ['About', 'Careers', 'Contact', 'Press'])
                ]
              }),
              n('divider', 'Footer divider', { styles: { borderWidth: 1, borderColor: '#1e293b' } }),
              txt('Footer legal', '© 2026 Lumen. Built with Openframe — visual editing, open code.', { fontSize: 13, color: '#64748b' })
            ]
          })
        ])];
      }
    }
  ];

  WB.blocks = blocks;
})(window.WB = window.WB || {});
