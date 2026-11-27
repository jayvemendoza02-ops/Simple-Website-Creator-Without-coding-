/* Openframe — first-run demo site, assembled from blocks. */
(function (WB) {
  'use strict';
  const M = WB.model;

  function block(id) {
    const b = WB.blocks.filter(function (x) { return x.id === id; })[0];
    return b ? b.build() : [];
  }

  function build() {
    const home = M.newPage('Home', '/');
    home.title = 'Lumen — clarity for product teams';
    home.description = 'Plan, design and ship in one calm workspace.';
    home.nodes = [].concat(
      block('navbar'), block('hero'), block('logos'), block('features'),
      block('hero-split'), block('testimonial'), block('pricing'),
      block('cta'), block('faq'), block('footer')
    );

    const about = M.newPage('About', '/about');
    about.title = 'About — Lumen';
    about.description = 'A small team building calm tools for product teams.';

    const aboutHero = M.newNode('section', {
      name: 'About hero',
      props: { anchor: 'top' },
      styles: { display: 'flex', direction: 'column', gap: 0, width: 'full', padT: 96, padR: 24, padB: 72, padL: 24, bg: '$canvas' },
      children: [
        M.newNode('container', {
          name: 'About intro',
          styles: { display: 'flex', direction: 'column', gap: 20, width: 'full', maxWidth: 820 },
          children: [
            M.newNode('text', { name: 'Eyebrow', props: { text: 'ABOUT US' }, styles: { fontSize: 12, weight: 600, letterSpacing: 1.8, transform: 'uppercase', color: '$primary' } }),
            M.newNode('heading', { name: 'About title', props: { text: 'We build calm software\nfor busy teams.', level: 1 }, styles: { fontSize: 56, lineHeight: 1.05, letterSpacing: -2, color: '$ink', fontFamily: '$heading' } }),
            M.newNode('text', { name: 'About lead', props: { text: 'Lumen started as an internal tool for a design studio in Lisbon. We wanted one place where the plan, the pixels and the production code stayed in sync. Today it is used by teams in 40 countries.' }, styles: { fontSize: 19, lineHeight: 1.7, color: '$muted', maxWidth: 660 } })
          ]
        })
      ]
    });
    aboutHero.children[0].children[1].styles.mobile = { fontSize: 34, letterSpacing: -1 };

    const aboutBody = M.newNode('section', {
      name: 'About values',
      styles: { display: 'flex', direction: 'column', gap: 0, width: 'full', padT: 80, padR: 24, padB: 96, padL: 24, bg: '$surface' },
      children: [
        M.newNode('container', {
          name: 'Values inner',
          styles: { display: 'flex', direction: 'column', gap: 40, width: 'full', maxWidth: 1120 },
          children: [
            M.newNode('heading', { name: 'Values title', props: { text: 'Three things we refuse to compromise', level: 2 }, styles: { fontSize: 36, letterSpacing: -1.2, color: '$ink' } }),
            M.newNode('grid', {
              name: 'Values grid',
              styles: { display: 'grid', columns: 3, gap: 24, width: 'full' },
              mobile: { columns: 1 },
              children: [
                valueCard('01', 'Clarity', 'The interface should explain itself. We delete more than we add.'),
                valueCard('02', 'Craft', 'Details are not decoration. They are how a tool earns trust.'),
                valueCard('03', 'Ownership', 'Your code is yours. Export it, host it, extend it — no lock-in.')
              ]
            })
          ]
        })
      ]
    });
    aboutBody.children[0].children[0].styles.mobile = { fontSize: 29 };

    about.nodes = [].concat(block('navbar'), [aboutHero, aboutBody], block('stats'), block('cta'), block('footer'));

    const login = M.newPage('Log in', '/login');
    login.title = 'Log in — Lumen';
    login.description = 'Log in to your Lumen workspace.';
    login.nodes = [].concat(block('navbar'), block('login'), block('footer'));

    const contact = M.newPage('Contact', '/contact');
    contact.title = 'Contact — Lumen';
    contact.description = 'Tell us what you need and we will reply within one working day.';
    contact.nodes = [].concat(block('navbar'), block('contact'), block('footer'));

    const doc = M.newDoc({ name: 'Lumen', pages: [home, about, login, contact] });
    return doc;


    function valueCard(num, title, body) {
      return M.newNode('container', {
        name: 'Value ' + num,
        styles: { display: 'flex', direction: 'column', gap: 12, width: 'full', maxWidth: 0, padT: 28, padR: 24, padB: 28, padL: 24, bg: '$canvas', borderWidth: 1, borderColor: '$border', borderStyle: 'solid', radius: 16 },
        children: [
          M.newNode('text', { name: 'Value number', props: { text: num }, styles: { fontSize: 13, weight: 600, letterSpacing: 1.4, color: '$primary' } }),
          M.newNode('heading', { name: 'Value title', props: { text: title, level: 3 }, styles: { fontSize: 22, letterSpacing: -0.5, color: '$ink' } }),
          M.newNode('text', { name: 'Value body', props: { text: body }, styles: { fontSize: 15, lineHeight: 1.7, color: '$muted' } })
        ]
      });
    }
  }

  WB.demo = { build: build };
})(window.WB = window.WB || {});
