(function () {
  var $ = function (s) { return document.querySelector(s); };
  var panel = $('#panel'), msgs = $('#msgs'), chips = $('#chips'), nudge = $('#nudge'), fab = $('#fab');
  var PHONE = '919488667470', answers = {}, started = false;

  function say(text, who) {
    var d = document.createElement('div');
    d.className = 'm ' + (who || 'bot');
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function options(list) {
    chips.innerHTML = '';
    list.forEach(function (o) {
      var el = document.createElement(o.href ? 'a' : 'button');
      el.className = 'chip' + (o.cls ? ' ' + o.cls : '');
      el.textContent = o.label;
      if (o.href) { el.href = o.href; el.target = o.href.indexOf('http') === 0 ? '_blank' : ''; el.rel = 'noopener'; }
      else el.onclick = function () { say(o.label, 'me'); o.next(o.label); };
      chips.appendChild(el);
    });
  }

  function askNeed() {
    say('What do you need help with?');
    options(['Get a website', 'Logo and branding', 'Grow on Google and Instagram', 'Online store'].map(function (l) {
      return { label: l, next: function (v) { answers.need = v; askType(); } };
    }));
  }
  function askType() {
    say('Great choice! What kind of business do you run?');
    options(['Retail / shop', 'Food', 'Services / clinic', 'Startup', 'Other'].map(function (l) {
      return { label: l, next: function (v) { answers.type = v; askWhen(); } };
    }));
  }
  function askWhen() {
    say('When do you want to start?');
    options(['This week', 'This month', 'Just exploring'].map(function (l) {
      return { label: l, next: function (v) { answers.when = v; finish(); } };
    }));
  }
  function finish() {
    say('Perfect! Let us talk. Pick how you would like to reach us:');
    var text = 'Hi EsselenTech! I need: ' + answers.need + '. Business: ' + answers.type + '. Start: ' + answers.when + '.';
    options([
      { label: 'WhatsApp us', cls: 'wa', href: 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(text) },
      { label: 'Call now', href: 'tel:+' + PHONE },
      { label: 'Fill quote form', href: '#contact' },
      { label: 'Start over', next: function () { askNeed(); } }
    ]);
  }


  // ---- Always-on narrator: wolf explains what is on screen ----
  var timer = null, current = '', lastSection = '';
  function narrate(text) {
    if (!text || text === current) return;
    current = text;
    clearTimeout(timer);
    if (!panel.hidden) return;
    if (window.Wolf3D) Wolf3D.talk(Math.min(text.length * 55 + 400, 9000));
    nudge.classList.remove('hide');
    var i = 0;
    (function type() {
      nudge.textContent = text.slice(0, i);
      var c = document.createElement('span'); c.className = 'cur'; nudge.appendChild(c);
      if (i++ < text.length) timer = setTimeout(type, 18);
      else nudge.removeChild(c);
    })();
  }

  function open() {
    panel.hidden = false; nudge.classList.add('hide');
    if (!started) { started = true; say('Hi, I am Esselen! I will help you get more customers online.'); askNeed(); }
  }
  function close() { panel.hidden = true; var t = current; current = ''; narrate(t); }
  fab.onclick = function () { panel.hidden ? open() : close(); };
  $('#closePanel').onclick = close;

  var lines = {
    hero: 'Welcome! I am Esselen. I will walk you through how we can bring you more customers. Just scroll!',
    services: 'These are our four big services. Hover or tap a card and I will explain each one.',
    work: 'Here is some of our work. Websites, branding, SEO and social, all built for results.',
    process: 'Working with us is easy: four simple steps from hello to launch.',
    faq: 'Got questions? Tap one and you get a straight answer.',
    contact: 'Ready to grow? Tell us what you need and we will reply on WhatsApp.'
  };
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) {
        lastSection = e.target.id;
        var a = homes[lastSection];
        home = a ? { el: document.querySelector(a[0]), opts: a[1] } : null;
        goHome();
        narrate(lines[lastSection]);
      }
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('main section[id]').forEach(function (s) { io.observe(s); });

  // Where the wolf stands in each section (selector, options)
  var homes = {
    hero: ['#hero .stage', { mode: 'inside', scale: 1.6 }],
    services: ['.cards', { mode: 'top' }],
    work: ['#carousel', { mode: 'top' }],
    process: ['.steps', { mode: 'top' }],
    faq: ['#faq details', { mode: 'top' }],
    contact: ['.cta .stage', { mode: 'inside', scale: 1.5 }]
  };
  var home = null, leaveTimer = null;
  function goHome() { if (window.Wolf3D && home && home.el) Wolf3D.go(home.el, home.opts); }

  // Item-level explanations: the wolf walks over and explains on hover / tap / focus
  function bindSay(el) {
    var go = function () {
      clearTimeout(leaveTimer);
      if (window.Wolf3D) Wolf3D.go(el, { mode: 'top' });
      narrate(el.getAttribute('data-say'));
    };
    el.addEventListener('mouseenter', go);
    el.addEventListener('focus', go);
    el.addEventListener('click', go);
    el.addEventListener('mouseleave', function () { leaveTimer = setTimeout(goHome, 1500); });
  }
  document.querySelectorAll('[data-say]').forEach(bindSay);
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      setTimeout(function () {
        var t = document.querySelector('#carousel .track'), n = t.children;
        var m = /-?([\d.]+)%/.exec(t.style.transform), idx = m ? Math.round(m[1] / (100 / (innerWidth <= 820 ? 1 : 3))) : 0;
        if (n[idx]) { if (window.Wolf3D) Wolf3D.go(n[idx], { mode: 'top' }); narrate(n[idx].getAttribute('data-say')); }
      }, 60);
    });
  });
  // Detail on FAQ open
  document.querySelectorAll('#faq details').forEach(function (d) {
    d.addEventListener('toggle', function () { if (d.open) narrate('Good question! Still unsure? Tap the chat or WhatsApp and I will connect you.'); });
  });

  // Timed offer
  setTimeout(function () {
    if (panel.hidden && !started) narrate('Psst! Want a free 10-point website and SEO check? Tap me!');
  }, 30000);
})();
