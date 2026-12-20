/* A visitor can try the first lesson without creating a plan or contacting an AI. */
(function () {
  'use strict';
  if (document.documentElement.hidden) return;
  function $(id) { return document.getElementById(id); }
  I18N.apply(document);
  var lang = $('homeLang'), theme = $('homeTheme');
  lang.add(new Option(t('lang.system'), 'system'));
  I18N.langs().forEach(function (item) { lang.add(new Option(item.name, item.id)); });
  lang.value = I18N.preference();
  lang.addEventListener('change', function () { I18N.setLang(lang.value); location.reload(); });
  theme.value = Theme.get();
  theme.addEventListener('change', function () { Theme.set(theme.value); });

  // The light travels along the actual curve of the steps. Each stop marks one of
  // the three tasks in the first stage of the data-science sample.
  var motion = matchMedia('(prefers-reduced-motion: reduce)');
  var path = document.querySelector('.trail path'), light = $('trailLight');
  var length = path.getTotalLength(), travel = 0, moving = 0;
  function moveTo(fraction) {
    cancelAnimationFrame(moving);
    var start = performance.now(), from = travel;
    function move(now) {
      var p = motion.matches || fraction === 0 ? 1 : Math.min(1, (now - start) / 900);
      travel = from + (fraction - from) * p * p * (3 - 2 * p);
      var point = path.getPointAtLength(travel * length);
      light.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
      path.style.strokeDashoffset = 100 * (1 - travel);
      if (p < 1) moving = requestAnimationFrame(move);
    }
    move(start);
  }

  // Use the same 3D geometry as the learner's own road, with a fine orbital ring.
  var canvas = $('crystal'), ctx = canvas.getContext('2d'), frame = 0, last = 0, time = 0;
  function paint(now) {
    if (!ctx || document.hidden) return;
    if (!motion.matches) frame = requestAnimationFrame(paint);
    if (last && now - last < 33) return;
    if (last && !motion.matches) time += Math.min(now - last, 75) / 1000;
    last = now;
    ctx.setTransform(2, 0, 0, 2, 280, 220);
    ctx.clearRect(-140, -110, 280, 220);
    ctx.translate(0, Math.sin(time * 1.2) * 4);
    var halo = ctx.createRadialGradient(0, 0, 25, 0, 0, 109);
    halo.addColorStop(0, '#ffe098b0'); halo.addColorStop(1, '#ffe6aa00');
    ctx.fillStyle = halo; ctx.fillRect(-110, -110, 220, 220);
    function ring(start) {
      ctx.lineWidth = 1.1; ctx.strokeStyle = '#fff8d1ec'; ctx.beginPath();
      ctx.ellipse(0, 0, 111, 29, -.34, start, start + Math.PI);
      ctx.stroke();
    }
    ring(Math.PI);
    Dodeca.paint(ctx, { x: 0, y: 0, r: 52, spin: .34 + time * .22, tilt: .27, axis: 'face', gloss: .28,
      hue: 39, sat: 94, lum: Theme.isDark() ? 57 : 52, lit: 12 });
    ring(0);
    var a = time * .65 + 2.5;
    ctx.rotate(-.34);
    ctx.fillStyle = '#fff9df'; ctx.beginPath(); ctx.arc(111 * Math.cos(a), 29 * Math.sin(a), 4, 0, 2 * Math.PI); ctx.fill();
    for (var i = 0; i < 19; i++) {
      var x = (63 + (i * 31 % 54)) * Math.sin(i * 2.4), y = (58 + (i * 19 % 36)) * Math.cos(i * 2.4);
      var r = (i % 3 === 0 ? 4 : 1.8) * (.65 + .35 * Math.cos(i + time * 1.5));
      ctx.beginPath(); ctx.moveTo(x, y - r * 1.5); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.5); ctx.lineTo(x - r, y); ctx.fill();
    }
  }
  function repaint() {
    cancelAnimationFrame(frame); last = 0;
    theme.value = Theme.get();
    paint(performance.now());
  }
  Theme.onChange(repaint);
  motion.addEventListener('change', repaint);
  document.addEventListener('visibilitychange', repaint);
  repaint();

  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
    svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', '#' + name);
    svg.appendChild(use); return svg;
  }
  function resource(r) {
    var info = document.createElement('details'), title = document.createElement('summary'), copy = document.createElement('span');
    var name = document.createElement('strong'), note = document.createElement('small');
    name.textContent = r.title; note.textContent = r.note; copy.append(name, note);
    title.append(icon(r.kind), copy, icon('down'));
    var sites = document.createElement('div');
    PlanGuide.searchLinks(r).forEach(function (site) {
      var a = document.createElement('a');
      a.href = site.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = site.label;
      sites.appendChild(a);
    });
    info.append(title, sites);
    return info;
  }

  var stage, step = 0, message = $('message'), result = $('result'), next = $('next');
  var greeting = t('home.hello'), custom = t('home.name');
  var titles = t('home.titles'), tasks = t('home.tasks');
  function stepLink(i) { return i ? '#lesson/' + (i + 1) : '#lesson'; }
  titles.forEach(function (title, i) {
    var a = document.createElement('a');
    a.href = stepLink(i); a.textContent = i + 1; a.title = title;
    a.setAttribute('aria-label', t('home.step', { n: i + 1 }) + ' · ' + title);
    $('steps').appendChild(a);
  });

  // Preview a single string literal, never execute user input. The downloaded
  // Python source quotes the exact same literal, including quotes and slashes.
  $('example').addEventListener('submit', function (e) {
    e.preventDefault();
    result.textContent = message.value;
    if (!motion.matches) result.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  });
  message.addEventListener('input', function () {
    custom = message.value;
    result.textContent = '';
  });
  message.addEventListener('focus', function () { if (!message.readOnly) message.select(); });
  next.addEventListener('click', function () {
    if (step < titles.length - 1) location.hash = stepLink(step + 1);
    else location.href = 'plan.html#/sample/data';
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('lesson').hidden && !e.defaultPrevented) location.hash = '#home';
  });
  function show() {
    var match = /^#lesson(?:\/([123]))?$/.exec(location.hash);
    if (match) document.body.classList.remove('opening');
    document.body.classList.toggle('trying', !!match);
    $('lesson').hidden = !match;
    $('invitation').hidden = !!match;
    window.scrollTo(0, 0);
    if (!match) {
      moveTo(0);
      if (stage) document.querySelector('.try').focus({ preventScroll: true });
      return;
    }
    if (!stage) stage = PlanData.examplePlan(null, 'data').steps[0];
    step = Number(match[1] || 1) - 1;
    Array.from($('steps').children).forEach(function (a, i) {
      if (step === i) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    });
    $('topic').textContent = titles[step]; $('task').textContent = tasks[step];
    var lastStep = step === titles.length - 1;
    message.readOnly = $('editText').hidden = step !== 1;
    message.required = step === 1;
    message.value = step ? custom || greeting : greeting;
    $('literal').hidden = step === 1;
    $('literal').textContent = JSON.stringify(message.value);
    document.querySelector('.outline').hidden = lastStep;
    $('example').querySelector('button').hidden = lastStep;
    $('save').hidden = !lastStep;
    if (lastStep) {
      var program = 'print(' + JSON.stringify(message.value) + ')\n';
      $('save').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(program);
    }
    result.textContent = lastStep ? message.value : '';
    $('reading').replaceChildren(...PlanGuide.resources(stage, stage.tasks[step]).map(resource));
    next.firstElementChild.textContent = t(lastStep ? 'home.road' : 'home.next');
    moveTo([.12, .5, 1][step]);
    $('topic').focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', show);
  if (!motion.matches) document.body.classList.add('opening');
  show();
})();
