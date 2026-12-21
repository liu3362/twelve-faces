/* The previews share an SVG coordinate system. Each scene keeps its own
 * pointer targets, while the surrounding link handles clicks and Enter. */
(function () {
  'use strict';
  var tau = 2 * Math.PI, reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function svg(parent, tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    parent.appendChild(node);
    return node;
  }
  function group(parent, name, transform) {
    var g = svg(parent, 'g', { class: name });
    if (transform) g.setAttribute('transform', transform);
    return g;
  }
  function translate(x, y) { return 'translate(' + x + ' ' + y + ')'; }
  function gradient(defs, id, colors, attrs, radial) {
    var g = svg(defs, radial ? 'radialGradient' : 'linearGradient', Object.assign({ id: id }, attrs));
    colors.forEach(function (color, i) {
      svg(g, 'stop', { offset: i / (colors.length - 1), 'stop-color': color });
    });
    return 'url(#' + id + ')';
  }
  function label(parent, value, x, y, size, weight, fill, max) {
    var el = svg(parent, 'text', { x: x, y: y, 'font-size': size, 'font-weight': weight, fill: fill });
    el.textContent = value;
    if (max && el.getComputedTextLength() > max) {
      el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      el.setAttribute('textLength', max);
    }
    return el;
  }
  function glow(parent, cx, cy, r, color) {
    var scene = parent.ownerSVGElement || parent, id = scene.id + '-light-' + color.replace(/[^a-zA-Z0-9]/g, '');
    if (!document.getElementById(id)) {
      var g = svg(scene.querySelector('defs'), 'radialGradient', { id: id });
      svg(g, 'stop', { offset: 0, 'stop-color': color });
      svg(g, 'stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0 });
    }
    return svg(parent, 'circle', { class: 'glow', cx: cx, cy: cy, r: r, fill: 'url(#' + id + ')' });
  }

  // Keyboard focus lights one representative part. Touch gives feedback on
  // press without delaying navigation, capturing the pointer or blocking scroll.
  function interact(scene, selector, initial, change) {
    var card = scene.closest('a'), current = null;
    function select(next) {
      if (next === current) return;
      if (current) current.classList.remove('hot');
      if (next) next.classList.add('hot');
      current = next;
      if (change) change(next);
    }
    function point(event) { select(event.target.closest(selector)); }
    function clear() { select(null); }
    scene.addEventListener('pointerover', point);
    scene.addEventListener('pointerdown', point);
    scene.addEventListener('pointerleave', clear);
    scene.addEventListener('pointercancel', clear);
    scene.addEventListener('pointerup', function (event) { if (event.pointerType === 'touch') clear(); });
    card.addEventListener('focus', function () { if (card.matches(':focus-visible')) select(initial); });
    card.addEventListener('blur', clear);
    window.addEventListener('pagehide', clear);
  }

  function road(scene) {
    var defs = svg(scene, 'defs'), year = new Date().getFullYear();
    var vertical = { x2: 0, y2: 1 };
    var grid = group(scene, 'grid'), lines = '';
    for (var i = -9; i <= 9; i++) lines += 'M180 36L' + (180 + 55 * i) + ' 216';
    [57, 61, 66, 72, 80, 91, 105, 123, 147, 182].forEach(function (y) { lines += 'M0 ' + y + 'H360'; });
    svg(grid, 'path', { d: lines, stroke: gradient(defs, 'grid-ink', ['#5595d300', '#6399c831', '#6f9dcc41'], vertical), 'stroke-width': .75 });
    glow(scene, 180, 57, 106, 'var(--horizon)');
    var top = gradient(defs, 'tread', ['var(--step-top)', 'var(--step-mid)', 'var(--step-edge)'], vertical);
    var front = gradient(defs, 'riser', ['#4b94e7', '#74b4fc', '#94ceff', '#76b8fc', '#5297e9']);
    var lit = gradient(defs, 'lit-step', ['#1674f5', '#2baaff', '#75f5ff', '#2baaff', '#1674f5']);
    var labels = { 2: year + 4, 4: year + 2, 6: year, 8: t('home.begin') };
    var rows = [57, 63, 71, 81, 94, 111, 134, 162, 196], first;
    rows.forEach(function (y, k) {
      var half = 16 + (y - 52) * .73, height = 3 + (y - 56) * .125;
      var x = 180 - half, right = 180 + half, edge = y + height * .56, inset = height * .71;
      var step = group(scene, 'step'), slab = group(step, 'slab'), block = group(slab, 'block');
      step.dataset.step = rows.length - k;
      slab.style.setProperty('--lift', -Math.min(height * .07, .75) + 'px');
      slab.style.setProperty('--rest', .34 + .0825 * k);
      var points = [[x + inset, y], [right - inset, y], [right, edge], [x, edge]];
      svg(block, 'polygon', { class: 'tread', points: points, fill: top, stroke: '#548bd1', 'stroke-width': .75 });
      svg(block, 'rect', { x: x, y: edge, width: 2 * half, height: height * .5, fill: front });
      svg(block, 'rect', { class: 'lit-edge', x: x, y: edge, width: 2 * half, height: height * .5, fill: lit });
      svg(block, 'path', { d: 'M' + x + ' ' + edge + 'H' + right, stroke: '#fff' });
      if (labels[k]) {
        var mid = edge + height * .12;
        svg(slab, 'path', { d: 'M' + (right + 3) + ' ' + mid + 'h10', stroke: 'currentColor' });
        label(slab, labels[k], right + 32, mid, 12.2, 520, 'currentColor', 37);
      }
      // Cover the gap below each floating step. The hit area never lifts.
      svg(step, 'rect', { x: x, y: y, width: half * 2 + (labels[k] ? 54 : 0), height: (rows[k + 1] || 216) - y, fill: 'transparent' });
      if (k === rows.length - 1) first = step;
    });
    interact(scene, '.step', first);
  }

  // Use the study's 20 vertices and 12 face normals for both the large
  // die and the rotating crystals. Screen coordinates are orthographic.
  function rotation(yaw, pitch) {
    var c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), v = Math.sin(pitch);
    return function (p) {
      var z = s * p[0] + c * p[2];
      return [c * p[0] - s * p[2], u * p[1] - v * z, v * p[1] + u * z];
    };
  }
  function project(vertices, turn, scale) {
    return vertices.map(function (vertex) {
      var p = turn(vertex);
      return [p[0] * scale, p[1] * scale];
    });
  }
  function corners(face, points) { return face.idx.map(function (i) { return points[i]; }); }

  function study(scene) {
    var defs = svg(scene, 'defs'), names = t('home.faces');
    var colors = [['#e7ffb0', '#85eaae'], ['#ffdac1', '#ffad89'], ['#ffcaea', '#c290fd'],
      ['#b7d6ff', '#83b8ff'], ['#b2ffef', '#60d7ee'], ['#b6fff4', '#f2f1ff', '#ffd2da']];
    var accents = ['#18a56b', '#ef6b2c', '#a558e8', '#3576e9', '#0099b9', '#5880e6'];
    var matrix = Dodeca.orientations.face;
    function faceOn(p) {
      function dot(i) { return matrix[i] * p[0] + matrix[i + 1] * p[1] + matrix[i + 2] * p[2]; }
      return [dot(0), -dot(6), dot(3)];
    }
    var vertices = Dodeca.vertices.map(faceOn), faces = [];
    glow(scene, 145, 110, 130, 'var(--mist)');
    var halo = group(scene, 'halo', translate(100, 132)), die = group(scene, 'die', translate(100, 132));
    Dodeca.faces.forEach(function (face) {
      var n = faceOn(face.n);
      if (n[2] < 0) return;
      var center = n[2] > .99, angle = Math.atan2(n[0], -n[1]);
      var i = center ? 5 : Math.round(angle * 5 / tau + 4.5) % 5;
      var x = n[0] / .894, y = n[1] / .894;
      if (!center) glow(halo, 54 * x, 54 * y + 4, 48, colors[i][1] + '97');
      var fill = gradient(defs, 'subject-' + i, colors[i], center ? { x2: 1, y2: 1 } :
        { x1: .5 - .5 * x, y1: .5 - .5 * y, x2: .5 + .5 * x, y2: .5 + .5 * y });
      var g = group(die, 'subject');
      g.dataset.face = i;
      g.style.setProperty('--accent', accents[i]);
      var polygon = svg(g, 'polygon', { fill: fill });
      var name = label(g, names[i], 0, 0, center ? 11 : 10.1, center ? 690 : 560, '#102335', center ? 60 : 51);
      faces[i] = { node: g, face: face, polygon: polygon, label: name };
    });
    // The tilt is bounded so all six front-facing subjects remain legible.
    function render(yaw, pitch) {
      var points = project(vertices, rotation(yaw, pitch), 37);
      faces.forEach(function (f, i) {
        var vertices = corners(f.face, points), x = 0, y = 0;
        vertices.forEach(function (p) { x += p[0]; y += p[1]; });
        f.polygon.setAttribute('points', vertices);
        f.label.setAttribute('transform', translate(x / 5, y / 5) + ' rotate(' + [36, -72, 0, 72, -36, 0][i] + ')');
      });
    }
    render(0, 0);
    var timer = studyTimer(scene, defs);
    var subject = label(scene, '', 267, 72, 12, 690, 'var(--blue)');
    subject.setAttribute('class', 'subject-name');
    var yaw = 0, pitch = 0, targetX = 0, targetY = 0, frame = 0, last = 0;
    function tilt(now) {
      var amount = 1 - Math.exp(-Math.max(0, Math.min(now - last, 48)) / 165);
      last = now;
      yaw += (targetX - yaw) * amount; pitch += (targetY - pitch) * amount;
      if (reduced.matches || Math.abs(targetX - yaw) + Math.abs(targetY - pitch) < .001) {
        frame = 0;
        yaw = reduced.matches ? 0 : targetX;
        pitch = reduced.matches ? 0 : targetY;
      } else frame = requestAnimationFrame(tilt);
      render(yaw, pitch);
    }
    function aim(x, y) {
      targetX = x; targetY = y;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tilt); }
    }
    die.addEventListener('pointermove', function (event) {
      if (reduced.matches || event.pointerType === 'touch') return;
      var p = new DOMPoint(event.clientX, event.clientY).matrixTransform(die.getScreenCTM().inverse());
      // About three degrees at the rim of the die.
      aim(p.x / 1250, p.y / 1250);
    });
    interact(scene, '.subject, .clock, .tomato', faces[5].node, function (node) {
      var active = node && node.classList.contains('subject');
      if (active) subject.textContent = names[node.dataset.face];
      else aim(0, 0);
      subject.classList.toggle('shown', !!active);
      timer.classList.toggle('ready', !!active);
    });
    reduced.addEventListener('change', function () { aim(0, 0); });
  }

  function studyTimer(scene, defs) {
    var timer = group(scene, 'clock');
    svg(timer, 'rect', { x: 203, y: 85, width: 128, height: 74, fill: 'transparent' });
    label(timer, '25:00', 267, 105, 40, 740, 'var(--ink)');
    var start = group(timer, 'start');
    svg(start, 'rect', { x: 217, y: 132, width: 45, height: 25, rx: 6 });
    label(start, t('timer.start'), 239.5, 145, 12.4, 600, '#fff', 37);
    var red = gradient(defs, 'tomato', ['#ffb279', '#ff6a42', '#d83831'], { cx: .35, cy: .35, r: .65 }, true);
    [279, 297, 315].forEach(function (x) {
      var fruit = group(scene, 'tomato', translate(x, 145));
      svg(fruit, 'circle', { r: 8, fill: 'transparent' });
      var icon = group(fruit, 'fruit');
      svg(icon, 'circle', { r: 6.3, fill: red });
      svg(icon, 'path', { d: 'M-4 -5 0 -4 1 -7 1.4 -5 4 -5 0 -2Z', fill: '#629a56' });
      glow(icon, -2.5, -1.8, 1.8, '#fff');
    });
    svg(scene, 'path', { d: 'M205 168H329', stroke: 'var(--rail)', 'stroke-width': 4, 'stroke-linecap': 'round' });
    var progress = svg(scene, 'path', { stroke: '#488ee8', 'stroke-width': 4, 'stroke-linecap': 'round' });
    var minutes = label(scene, '', 267, 184, 11.1, 500, 'var(--muted)');
    function refresh() {
      var today = new Date().toLocaleDateString('sv'), profile = PROFILES.current(), done = 0, total = 0;
      profile.faces.forEach(function (face) {
        try {
          var data = JSON.parse(localStorage.getItem('ds:' + face.key));
          if (data && data.focus && data.focus.d === today) done += Number(data.focus.m) || 0;
          if (data && data.plan && data.plan.d === today) total += Number(data.plan.m) || 0;
        } catch (e) { /* No saved schedule. */ }
      });
      total = total || profile.dayCap;
      progress.setAttribute('d', done ? 'M205 168h' + 124 * Math.min(done / total, 1) : '');
      minutes.textContent = t('home.minutes', { done: done, total: total });
      minutes.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      minutes.removeAttribute('textLength');
      if (minutes.getComputedTextLength() > 159) minutes.setAttribute('textLength', 159);
    }
    refresh();
    window.addEventListener('pageshow', function (event) { if (event.persisted) refresh(); });
    return timer;
  }

  function sky(scene) {
    var back = group(scene, 'sky'), seed = 276, stars = ['', '', ''];
    function random() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    glow(back, 277, 80, 115, '#4476d138');
    glow(back, 79, 205, 120, '#af72f83a');
    // Combine the distant star field into three paths. Only the brightest twinkle.
    for (var i = 0; i < 380; i++) {
      var x = Math.round(random() * 360), y = Math.round(random() * 216), radius = random();
      stars[radius > .94 ? 2 : radius > .65 ? 1 : 0] += 'M' + x + ' ' + y + 'h.1';
      if (radius > .96) glow(back, x, y, 5, '#aabfff88');
    }
    stars.forEach(function (d, i) {
      svg(back, 'path', { d: d, stroke: '#dfedff', 'stroke-linecap': 'round', 'stroke-width': .55 + .4 * i, opacity: .4 + .25 * i });
    });
    var galaxy = group(back, 'galaxy', 'translate(51 72) rotate(9) scale(1 .42)');
    glow(galaxy, 0, 0, 36, '#b1b7ff82');
    var spiral = '';
    for (var j = 0; j < 390; j++) {
      var r = random() * 26, a = r / 4 + Math.PI * (j % 2) + random();
      spiral += 'M' + Math.round(Math.cos(a) * r) + ' ' + Math.round(Math.sin(a) * r) + 'h1';
    }
    svg(galaxy, 'path', { d: spiral, stroke: '#ffe7e05c', 'stroke-width': 1.4 });
    glow(galaxy, 0, 0, 12, '#ffcda4fa'); glow(galaxy, 0, 0, 6, '#fff');
    glow(back, 180, 125, 89, '#7291e65e');
  }

  function globe(scene, defs) {
    var ball = group(scene, 'globe', translate(180, 125));
    var glass = gradient(defs, 'glass', ['#bbf2ff7d', '#508ddd3b', '#7291e75e', '#b7edffac'], { fx: .3, fy: .18 }, true);
    var rim = gradient(defs, 'rim', ['#e2fcff', '#94bbff66', '#dc96ffac'], { x2: 1, y2: 1 });
    svg(ball, 'circle', { r: 57, fill: glass, stroke: rim });
    var lines = group(ball, 'meridians');
    for (var i = 1; i <= 6; i++) svg(lines, 'ellipse', { rx: 57, ry: 7 * i });
    glow(ball, -23, -38, 26, '#b6e5ff6a'); glow(ball, 38, 37, 30, '#d792ff55');
  }

  function orbit(scene, radius, index) {
    var g = group(scene, 'orbit', 'translate(180 125) rotate(' + (-14 + 3 * index) + ')');
    g.dataset.orbit = index;
    ['track', 'trail', 'comet', 'hit'].forEach(function (name) {
      svg(g, 'ellipse', { class: name, rx: radius, ry: radius * .265, pathLength: 100 });
    });
    return g;
  }

  // Turn the selected crystal in three dimensions, shading its visible faces
  // against a fixed light. The other seven crystals need no frame updates.
  function crystal(scene, p, i, name) {
    var r = p[2], hue = p[3], g = group(scene, 'crystal', translate(p[0], p[1]));
    g.dataset.crystal = i;
    var color = 'hsl(' + hue + ' 95% 76%)';
    g.style.setProperty('--gem', color);
    svg(g, 'circle', { r: r + 5, fill: 'transparent' });
    var body = group(g, 'gem');
    glow(body, 0, 0, r * 2, 'hsl(' + hue + ' 95% 68% / .65)');
    var sides = Dodeca.faces.map(function () { return svg(body, 'polygon'); });
    glow(body, -.32 * r, -.45 * r, .7 * r, '#ffffff85');
    if (name) label(g, name, p[4] - p[0], p[5] - p[1], 9.1, 530, '#f1f6ff', i === 3 ? 42 : 54);
    function draw(spin) {
      var turn = rotation(.31 + .7 * i + spin, .26), points = project(Dodeca.vertices, turn, r / 1.58);
      Dodeca.faces.forEach(function (face, k) {
        var normal = turn(face.n), poly = sides[k];
        if (normal[2] <= 0) { poly.removeAttribute('points'); return; }
        var light = -.4 * normal[0] - .7 * normal[1] + .6 * normal[2];
        poly.setAttribute('fill', 'hsl(' + hue + ' 83% ' + (65 + 21 * light) + '%)');
        poly.setAttribute('points', corners(face, points));
      });
    }
    draw(0);
    var frame, angle = 0;
    function rotate(on) {
      cancelAnimationFrame(frame);
      if (reduced.matches) { angle = 0; draw(0); return; }
      // A small turn catches the light and stops, even if the pointer stays.
      var start = performance.now(), from = angle, to = on ? .18 : 0;
      function tick(now) {
        var t = Math.max(0, Math.min(1, (now - start) / 670));
        angle = from + (to - from) * t * t * (3 - 2 * t);
        draw(angle);
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    return { node: g, rotate: rotate, color: color, orbit: p[6] };
  }

  function cosmos(scene) {
    var defs = svg(scene, 'defs');
    sky(scene);
    var rings = [140, 106, 74].map(function (r, i) { return orbit(scene, r, i); });
    globe(scene, defs);
    [[57, 134], [155, 98], [294, 117]].forEach(function (p) {
      glow(scene, p[0], p[1], 10, '#b6c9ff9f'); glow(scene, p[0], p[1], 4, '#fff');
    });
    var names = t('home.stars');
    // Centre, radius, hue, label position and associated orbit.
    var gems = [[102, 108, 10, 149, 103, 87, 0], [81, 151, 12, 258, 81, 175, 1],
      [263, 132, 12, 28, 267, 156, 1], [262, 76, 9, 272, 296, 76, 0],
      [141, 125, 7.5, 7, 142, 142, 2], [219, 97, 7, 201, 222, 112, 2],
      [187, 156, 8.5, 224, 185, 174, 1], [179, 122, 15.5, 190, 0, 0, 2]
    ].map(function (p, i) { return crystal(scene, p, i, names[i]); });
    svg(scene, 'path', { d: 'M49 199H152', stroke: '#d8e3ff', 'stroke-width': 1.6 });
    svg(scene, 'path', { d: 'M208 199H311', stroke: '#a9b4d66b' });
    label(scene, t('un.past'), 29, 199, 11, 500, '#d2d8f5', 33);
    label(scene, t('un.today'), 180, 199, 12, 640, '#fff', 48);
    label(scene, t('un.future'), 331, 199, 11, 500, '#d2d8f5', 36);

    var active, ring;
    interact(scene, '.crystal, .orbit', gems[7].node, function (node) {
      if (active) active.rotate(false);
      if (ring) ring.classList.remove('lit');
      active = node && gems[node.dataset.crystal];
      ring = active ? rings[active.orbit] : node;
      if (ring) {
        ring.style.setProperty('--shine', active ? active.color : '#91e5ff');
        ring.classList.add('lit');
      }
      if (active) active.rotate(true);
    });
    reduced.addEventListener('change', function () { if (active) active.rotate(true); });
  }

  road(document.getElementById('road'));
  study(document.getElementById('study'));
  cosmos(document.getElementById('cosmos'));
})();
