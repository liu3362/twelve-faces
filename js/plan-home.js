/* Planning is the front door. Samples stay out of storage until the learner adopts one. */
(function (global) {
  'use strict';
  var U = PlanUI, PD = PlanData, el = U.el, btn = U.btn, ic = U.ic, main = U.main;

  function link(href, cls, text) {
    var a = el('a', cls, text); a.href = href; return a;
  }
  function path(p, s) { return '#/p/' + p.id + (s ? '/s/' + s.id : ''); }
  function count(p) { return t('pl.fromGoals.n', { n: p.steps.length }); }
  function stageNumber(p, i) { return t('pl.card.at', { i: i + 1, n: p.steps.length }); }
  function action(s) {
    var task = s.tasks.find(function (x) { return !x.done; });
    return { text: task ? task.t : s.tasks.length ? t('pl.nx.allDone') : s.goal || t('pl.home.empty'),
      resources: task ? PlanGuide.resources(s, task).slice(0, 2) : [] };
  }
  function materials(items) {
    var list = el('div', 'ph-materials');
    items.forEach(function (r) { list.appendChild(PlanStage.resourceRow(r, 'ph-source')); });
    return list;
  }
  function imports() {
    var wrap = el('div', 'ph-imports'), goals;
    try { goals = (JSON.parse(localStorage.getItem('tf-goals')) || {}).goals; } catch (e) {}
    if (Array.isArray(goals) && goals.length) {
      wrap.appendChild(btn(t('pl.fromGoals'), 'ghost sm', function () { U.openFromGoals(goals); }));
    }
    var paste = btn(t('pl.import'), 'ghost sm', function () { U.openCreate('paste'); });
    paste.appendChild(ic('ext', 13)); wrap.appendChild(paste);
    return wrap;
  }

  // A still of the study's crystal and the universe's constellation. No animation loop.
  function skyMarks(hero) {
    var marks = ['crystal', 'stars'].map(function (kind) {
      var canvas = el('canvas', 'ph-orbit ' + kind);
      canvas.width = 480; canvas.height = 400; canvas.setAttribute('aria-hidden', 'true');
      hero.appendChild(canvas); return canvas;
    });
    function paint() {
      marks.forEach(function (canvas, i) {
        var ctx = canvas.getContext('2d'), pale = !Theme.isDark();
        if (!ctx) return;
        ctx.setTransform(2, 0, 0, 2, 240, 200); ctx.clearRect(-120, -100, 240, 200);
        ctx.strokeStyle = pale ? '#537abb66' : '#abcaff70';
        function orbit(ry, angle, dashed) {
          ctx.setLineDash(dashed ? [3, 5] : []);
          ctx.beginPath(); ctx.ellipse(0, 0, 100, ry, angle, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        }
        orbit(34, i ? .48 : -.44, false);
        orbit(58, i ? -.40 : .32, true);
        Dodeca.paint(ctx, { x: 0, y: 0, r: i ? 62 : 52, spin: i ? .2 : .53, tilt: .25,
          style: i ? 'E' : 'B', hue: 217, sat: 78, lum: pale ? 73 : 65, lit: i ? 8 : 5, light: pale, gloss: .5 });
        [[i ? 89 : -91, i ? 45 : 42, 5, '#efb145'], [i ? -69 : 76, i ? 66 : -61, 3, '#749fe3']].forEach(function (pt) {
          ctx.fillStyle = pt[3]; ctx.beginPath(); ctx.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2); ctx.fill();
        });
      });
    }
    paint();
    return Theme.onChange(paint);
  }
  function invitation() {
    var hero = el('header', 'pl-hero'), form = el('form', 'ph-form'), input = el('input');
    hero.append(el('h1', '', t('pl.home.heading')), el('p', '', t('pl.slogan')));
    input.id = 'plGoal'; input.type = 'text'; input.maxLength = 100; input.value = U.getGoal();
    input.placeholder = t(matchMedia('(max-width: 540px)').matches ? 'pl.home.shortGoal' : 'pl.home.goal'); input.setAttribute('aria-label', t('pl.f.title'));
    input.addEventListener('input', function () { U.setGoal(input.value); input.setCustomValidity(''); });
    var tune = btn('', 'icon ghost', function () { U.openCreate('ai'); }, 'tune', t('pl.home.settings'));
    tune.setAttribute('aria-haspopup', 'dialog');
    var go = btn(t('pl.home.generate'), 'main', null, 'ai'); go.type = 'submit';
    form.append(ic('flag', 21), input, tune, go);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var goal = input.value.trim();
      if (!goal) { input.setCustomValidity(t('pl.err.title')); input.reportValidity(); return; }
      U.quickStart(goal);
    });
    var options = el('div', 'ph-options'), prompts = el('div', 'ph-prompts');
    prompts.appendChild(el('span', '', t('pl.home.try')));
    t('pl.home.prompts').forEach(function (idea) {
      prompts.appendChild(btn(idea, 'sm', function () {
        input.value = idea; input.dispatchEvent(new Event('input')); input.focus();
      }));
    });
    options.append(prompts, imports()); hero.append(form, options);
    return hero;
  }

  // The last stage worked on wins, then a stage in progress, then the first open stage.
  function pick(plans, last) {
    var p = last && PD.get(last.plan), i = p ? PD.indexOf(p, last.stage) : -1;
    if (p && !p.ex && i >= 0) {
      if (p.steps[i].status === 'done') i = PD.nextOpen(p, i);
      if (p.steps[i]) return { plan: p, index: i, resume: true };
    }
    var ordered = plans.filter(function (x) { return !x.ex; }).concat(plans.filter(function (x) { return x.ex; }));
    var first;
    for (var k = 0; k < ordered.length; k++) {
      p = ordered[k]; i = p.steps.findIndex(function (s) { return s.status === 'doing'; });
      if (i >= 0 && (!p.ex || !first)) return { plan: p, index: i, resume: true };
      i = PD.hereIndex(p);
      if (!first && p.steps[i]) first = { plan: p, index: i };
    }
    return first;
  }

  function render(last) {
    var plans = PD.list(), active = pick(plans, last), roads = [], offTheme;
    document.body.classList.add('v-home');
    PlanColor.apply(218);
    U.setCrumb([]); main.textContent = '';
    function draw(p, host, mini, focus) {
      var model = U.roadModel(p, mini), road = PlanRoad.create(host, { mini: mini });
      road.update(model);
      road.setFocus(focus, true); roads.push(road);
    }
    function card(p, key) {
      var sample = !!key, i = PD.hereIndex(p), stage = p.steps[i];
      var item = el('article', 'pl-card'), a = link(sample ? '#/sample/' + key : path(p), 'ph-cover');
      var graph = el('div', 'pl-mini'), copy = el('div', 'pl-cb');
      if (sample) a.title = t('pl.home.noSave');
      graph.setAttribute('aria-hidden', 'true');
      var description = sample ? count(p) + ' · ' + t('pl.home.includes') :
        stage ? stageNumber(p, i) : p.steps.length ? t('pl.card.complete', { n: p.steps.length }) : t('pl.card.empty');
      copy.append(el('h3', '', p.title || t('pl.untitled')), el('div', 'pl-cm', description), ic('chev', 17));
      a.append(graph, copy); item.appendChild(a);
      if (!sample && stage) {
        var step = link(path(p, stage), 'ph-card-step');
        step.append(el('strong', '', t('pl.nx.label')), el('span', '', stage.tasks.length ? action(stage).text : stage.title || t('pl.home.setup')));
        item.appendChild(step);
      }
      cards.appendChild(item); draw(p, graph, true, Math.min(i, p.steps.length - 1));
    }
    function feature() {
      var p = active.plan, i = active.index, s = p.steps[i], next = action(s);
      var section = el('section', 'pl-resume'), road = link(path(p), 'ph-road'), host = el('div');
      var label = el('span', 'ph-see', t('pl.start.road')); label.appendChild(ic('chev', 14));
      road.append(host, label);
      var copy = el('div', 'ph-current'), stage = link(path(p, s), 'ph-stage');
      var badge = el('div', 'ph-kicker', (p.ex ? t('pl.start.demo') + ' · ' : '') + stageNumber(p, i));
      if (s.title) badge.appendChild(el('span', '', s.title));
      stage.append(el('h2', '', p.title || t('pl.untitled')), badge);
      copy.append(stage, el('div', 'ph-next', t(active.resume ? 'pl.s.resume' : 'pl.home.next')), el('p', 'ph-task', next.text));
      if (next.resources.length) copy.appendChild(materials(next.resources));
      var begin = link(path(p, s), 'pl-btn main', t(active.resume || i > 0 ? 'pl.s.continue' : s.tasks.length ? 'pl.home.begin' : 'pl.home.setup'));
      begin.appendChild(ic('chev', 16)); copy.appendChild(begin);
      section.append(road, copy); main.appendChild(section);
      draw(p, host, false, i);
    }
    var cards = el('div', 'pl-cards');
    if (!plans.length) {
      offTheme = skyMarks(main.appendChild(invitation()));
      var samples = el('section', 'ph-samples');
      samples.append(el('h2', '', t('pl.home.samples')), cards); main.appendChild(samples);
      ['data', 'hardware', 'ski'].forEach(function (key) { card(PD.examplePlan(null, key), key); });
      var how = el('ol', 'pl-how');
      t('pl.home.how').forEach(function (text, i) {
        var li = el('li'); li.append(el('span', '', String(i + 1)), document.createTextNode(text)); how.appendChild(li);
      });
      main.appendChild(how);
    } else {
      var header = el('header', 'ph-library'), create = btn(t('pl.new'), 'main', function () { U.openCreate('ai'); }, 'plus');
      create.setAttribute('aria-haspopup', 'dialog');
      header.append(el('h1', '', t('pl.home.plan')), imports(), create);
      main.appendChild(header);
      if (active) feature();
      var others = plans.filter(function (p) { return !active || p !== active.plan; });
      if (others.length) {
        if (active) main.appendChild(el('h2', 'ph-others', t('pl.home.others')));
        if (others.length < 3) cards.classList.add('ph-short');
        main.appendChild(cards); others.forEach(function (p) { card(p); });
      }
    }
    return function () { if (offTheme) offTheme(); roads.forEach(function (road) { road.destroy(); }); };
  }

  function preview(key) {
    var p = PD.examplePlan(null, key), first = p.steps[0];
    PlanColor.apply(p.hue);
    U.setCrumb([{ text: t('pl.title'), href: '#/' }, { text: t('pl.start.demo') + ' · ' + p.title }]);
    main.textContent = ''; main.className = 'pl-main ph-preview';
    var scene = el('div', 'ph-scene'), host = el('div'), side = el('article', 'ph-syllabus');
    var cap = el('div', 'ph-kicker', t('pl.start.demo') + ' · ' + count(p));
    var use = btn(t('pl.home.use'), 'main', function () {
      use.disabled = true;
      var mine = PD.create(Object.assign({}, p, { ex: false }));
      U.goTo(path(mine, mine.steps[0]), PD.lastError() ? t('pl.s.saveFailed') : '', null, true);
    }, 'plus');
    cap.appendChild(use);
    side.append(cap, el('h1', '', p.title), el('p', 'ph-summary', p.summary),
      el('h2', '', t('pl.start.today')), el('p', 'ph-task', first.tasks[0].t), materials(first.res));
    var list = el('ol', 'ph-outline'), rows = [], selected;
    var details = el('div', 'ph-focus');
    scene.append(host, details);
    side.append(el('h2', '', t('pl.home.outline')), list);
    main.append(scene, side);
    function focus(i, scroll) {
      if (!rows[i]) return;
      if (selected) selected.removeAttribute('aria-current');
      selected = rows[i]; selected.setAttribute('aria-current', 'step');
      if (scroll) selected.scrollIntoView({ block: 'nearest' });
      road.setFocus(i);
      var s = p.steps[i];
      details.replaceChildren(el('span', '', stageNumber(p, i)), el('b', '', s.title));
      if (s.goal) details.appendChild(el('p', '', s.goal));
    }
    var road = PlanRoad.create(host, { style: key === 'data' ? 'E' : 'B', onPick: function (i) { focus(i, true); } });
    road.update(U.roadModel(p));
    p.steps.forEach(function (s, i) {
      var row = el('li'), b = btn(s.title, 'ghost', function () { focus(i, false); });
      if (!i || p.steps[i - 1].phase !== s.phase) row.appendChild(el('h3', '', s.phase));
      b.prepend(el('span', '', String(i + 1))); rows.push(b);
      row.appendChild(b); list.appendChild(row);
    });
    focus(0, false);
    return function () { road.destroy(); };
  }

  global.PlanHome = { render: render, preview: preview };
})(window);
