(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Scroll progress + active section dot
  var bar = $('#progress');
  var sections = $$('[data-section]');
  var dots = $$('.dots a');
  function onScroll() {
    var h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
    var idx = 0;
    sections.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * 0.4) idx = i; });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal + counters
  function count(el) {
    var end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
    (function tick(t) {
      var p = Math.min((t - t0) / 1200, 1);
      el.textContent = Math.round(end * p) + (p === 1 ? suf : '');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(count);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  $$('.reveal').forEach(function (el) { io.observe(el); });

  // Card flip (touch)
  $$('.card').forEach(function (c) {
    c.addEventListener('click', function () {
      var f = c.classList.toggle('flip');
      c.setAttribute('aria-pressed', f);
    });
  });

  // Carousel
  var track = $('#carousel .track'), pos = 0;
  function perView() { return innerWidth <= 820 ? 1 : 3; }
  function move(d) {
    var max = track.children.length - perView();
    pos = Math.max(0, Math.min(max, pos + d));
    if (d && pos === 0 && d < 0 && false) pos = max;
    track.style.transform = 'translateX(' + (-pos * 100 / perView()) + '%)';
  }
  $('#carousel .prev').onclick = function () { move(-1); };
  $('#carousel .next').onclick = function () { move(1); };
  setInterval(function () {
    var max = track.children.length - perView();
    if (pos >= max) { pos = -1; }
    move(1);
  }, 5000);

  // Lead form -> WhatsApp
  var form = $('#leadForm'), msg = $('#formMsg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form), name = (d.get('name') || '').trim(), phone = (d.get('phone') || '').trim();
    if (!name || !/^[0-9+\s-]{8,}$/.test(phone)) { msg.textContent = 'Please enter your name and a valid phone number.'; return; }
    msg.textContent = 'Opening WhatsApp...';
    var text = 'Hi EsselenTech, I am ' + name + ' (' + phone + '). I need: ' + d.get('need') + '.';
    window.open('https://wa.me/919488667470?text=' + encodeURIComponent(text), '_blank');
  });
})();
