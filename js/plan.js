/* plan.js — the page: your plans, one plan (the road and its outline), and the shared pieces (menus, dialogs, undo).
 * #/            the plans
 * #/p/<id>      one plan: the whole journey as a road on top, every stage as a row below
 * #/p/<id>/s/<stageId>   one stage (plan-stage.js)  */
(function (global) {
  'use strict';
  var PD = PlanData, GM = GoalMath, DAY = 864e5;
  var main = document.getElementById('plMain'), crumbEl = document.getElementById('plCrumb'), toastEl = document.getElementById('plToast'), dlg = document.getElementById('plDlg');
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  I18N.apply(document);

  /* ================= small tools ================= */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var ICON = {
    play: 'M4 2.5L13 8 4 13.5z', orbit: 'M10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0M2 12C-2 6 12-1 14 4S4 17 2 12zM4 5l-1-2m9 8 1 2',
    plus: 'M8 3v10M3 8h10', up: 'M4 10l4-4 4 4', down: 'M4 6l4 4 4-4', chev: 'M6 3l5 5-5 5', back: 'M10 3L5 8l5 5', x: 'M4 4l8 8M12 4l-8 8',
    edit: 'M3 13l1-3.5 7-7 2.5 2.5-7 7zM9.5 4l2.5 2.5', trash: 'M3.5 5h9M6 5V3.500h4V5M5 5l.5 8h5l.5-8', dup: 'M5.500 5.500h7v7h-7zM3.500 10.500v-7h7', check: 'M3 8.500l3.200 3.200L13 4.800',
    more: 'M3.500 8h.01M8 8h.01M12.500 8h.01', ai: 'M8 2l1.400 3.600L13 7l-3.600 1.400L8 12l-1.400-3.600L3 7l3.600-1.400zM12.500 11.500v3M11 13h3', split: 'M8 2v5M8 7L4 13M8 7l4 6',
    ext: 'M9 3h4v4M13 3L7.500 8.500M6 4H3.500v8.500H12V10', copy: 'M5.500 5.500h7v8h-7zM3.500 10.500v-8h7', down2: 'M8 3v8M4.500 8L8 11.500 11.500 8M3 13.500h10',
    book: 'M3 3.500c2-.8 3.700-.6 5 .6 1.300-1.200 3-1.400 5-.6v9c-2-.8-3.700-.6-5 .6-1.300-1.200-3-1.400-5-.6zM8 4.100v9',
    video: 'M2 4.500h8.500v7H2zM10.500 7l3.500-2v6l-3.500-2', course: 'M8 3L1.500 6 8 9l6.500-3zM4 7.600v3.400c1 1 2.500 1.500 4 1.500s3-.5 4-1.500V7.600',
    web: 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM2 8h12M8 2c2.300 2.200 2.300 9.800 0 12M8 2c-2.300 2.200-2.300 9.800 0 12', tool: 'M10 2.500a3.200 3.200 0 0 0-3 4.300L2.500 11.300l2.200 2.200 4.500-4.500a3.200 3.200 0 0 0 4.300-3l-2 1.500-1.800-1.800z',
    other: 'M4 2.500h5.500L12.500 5.500v8H4zM9.500 2.500v3h3', flag: 'M4 14V2.500M4 3h8l-2 3 2 3H4', fold: 'M4 6l4 4 4-4',
    cal: 'M2.500 4.500h11v9h-11zM2.500 7.500h11M5.500 2.500v3M10.500 2.500v3', clock: 'M8 2.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM8 5v3.200l2.200 1.300', steps: 'M2.500 4l1.500 1.500L6.200 3.300M2.500 9.500L4 11l2.200-2.200M8.500 4.500h5M8.500 10h5',
    grip: 'M3 5.500h10M3 10.500h10', dense: 'M3 4h10M3 8h10M3 12h10',
    sun: 'M8 5.300a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400zM8 1.500v1.500M8 13v1.500M1.500 8H3M13 8h1.500M3.400 3.400l1 1M11.600 11.600l1 1M3.400 12.600l1-1M11.600 4.400l1-1',
    moon: 'M12.800 9.600A5.200 5.200 0 0 1 6.400 3.200a5.200 5.200 0 1 0 6.400 6.400z',
    screen: 'M2.500 3h11v7.500h-11zM6 13h4M8 10.500V13',
    idea: 'M5.800 11.500h4.400M6.400 13.600h3.200M8 2.200a3.900 3.900 0 0 0-2.300 7c.5.400.8.900.8 1.500h3c0-.600.300-1.100.800-1.500A3.900 3.900 0 0 0 8 2.200z'
  };
  function ic(name, size) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('width', size || 15); s.setAttribute('height', size || 15); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', ICON[name] || ICON.other); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', name === 'more' ? 2.6 : 1.6);
    p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.appendChild(p);
    return s;
  }
  function btn(label, cls, fn, icon, title) {
    var b = el('button', 'pl-btn' + (cls ? ' ' + cls : '')); b.type = 'button';
    if (icon) b.appendChild(ic(icon, cls && /\bsm\b/.test(cls) ? 14 : 15));
    if (label) b.appendChild(document.createTextNode(label));
    if (title) { b.title = title; if (!label) b.setAttribute('aria-label', title); }
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function debounce(fn, ms) { var h = 0; var f = function () { var a = arguments, me = this; clearTimeout(h); h = setTimeout(function () { fn.apply(me, a); }, ms); }; f.flush = function () { }; f.cancel = function () { clearTimeout(h); }; return f; }
  function autosize(ta) { var f = function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 600) + 'px'; }; ta.addEventListener('input', f); setTimeout(f, 0); return f; }

  /* ---------- dates and lengths ---------- */
  function fmtD(iso, withYear) {
    var d = GM.parse(iso); if (!d) return iso || '';
    try { return d.toLocaleDateString(t('lang.html'), withYear ? { year: 'numeric', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' }); } catch (e) { return iso; }
  }
  function fmtRange(a, b) { return a === b ? fmtD(a) : fmtD(a) + ' – ' + fmtD(b); }
  function fmtDur(n) {
    if (n < 14) return t(n === 1 ? 'pl.dur.d1' : 'pl.dur.d', { n: n });
    if (n < 70) return t('pl.dur.w', { n: Math.round(n / 7) });
    if (n < 540) { var m = Math.round(n / 30.4); return t(m === 1 ? 'pl.dur.m1' : 'pl.dur.m', { n: m }); }
    var y = Math.round(n / 36.5) / 10; return t('pl.dur.y', { n: y.toLocaleString(t('lang.html'), { maximumFractionDigits: 1 }) });
  }
  function fmtMin(m) { m = Math.round(m); if (m < 60) return t('dur', { n: m, u: t('unit.min') }); var h = Math.floor(m / 60), r = m % 60; return t('dur', { n: h, u: t('unit.hour') }) + (r ? ' ' + t('dur', { n: r, u: t('unit.min') }) : ''); }
  /* The colour of stage i: it starts at the plan's own hue and warms toward gold by the end, so one road reads as one journey (teal, then green, then gold).
     A blue plan used to take the short way round and ended up violet, purple and magenta; blues now go the long way, through teal and green. */
  function journeyHue(base, i, n) {
    var f = n > 1 ? clamp(i / (n - 1), 0, 1) : 1, d = ((18 - base + 540) % 360) - 180;
    if (base > 195 && base < 262 && d > 0) d -= 360;
    return Math.round((base + d * Math.pow(f, 1.3) * 0.88 + 720) % 360);
  }
  function hue(plan, i) { return journeyHue(plan.hue, i, Math.max(1, plan.steps.length)); }
  /* the colours of a lit stage: one lightness for every hue, white writing on it (js/plan-color.js) */
  function slab(h) { return PlanColor.slab(h); }

  /* ---------- the toast, with an undo ---------- */
  var toastTimer = 0;
  function hideToast() { clearTimeout(toastTimer); toastEl.hidden = true; }
  function toast(msg, act) {
    toastEl.textContent = '';
    toastEl.appendChild(el('span', '', msg));
    if (act) { var b = el('button', '', act.label); b.type = 'button'; b.addEventListener('click', function () { hideToast(); act.fn(); }); toastEl.appendChild(b); }
    toastEl.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, act ? 10000 : 5000);
  }
  /* run an edit and offer to take it back */
  function withUndo(plan, label, fn, after) {
    var snap = PD.snapshot(plan); fn();
    toast(label, { label: t('pl.undo'), fn: function () { PD.restore(plan, snap); if (after) after(); } });
  }

  /* ---------- a small pop-up menu ---------- */
  var openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.node.remove(); document.removeEventListener('pointerdown', openMenu.off, true); document.removeEventListener('keydown', openMenu.key, true); window.removeEventListener('scroll', openMenu.sc, true); var a = openMenu.anchor; openMenu = null; if (a && a.isConnected) a.setAttribute('aria-expanded', 'false'); } }
  function menu(anchor, items, columns) {
    closeMenu();
    var node = el('div', columns ? 'pl-menu pl-sources' : 'pl-menu'); node.setAttribute('role', 'menu');
    if (columns) node.setAttribute('aria-orientation', 'horizontal');
    items.forEach(function (it) {
      if (it.sep) { node.appendChild(el('hr')); return; }
      var b = it.href ? el('a') : el('button'); if (!it.href) b.type = 'button'; else { b.href = it.href; b.target = '_blank'; b.rel = 'noopener noreferrer'; }
      b.setAttribute('role', 'menuitem'); if (it.danger) b.className = 'danger';
      if (it.icon) b.appendChild(ic(it.icon, 15)); b.appendChild(document.createTextNode(it.label));
      if (it.on != null) { b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', it.on ? 'true' : 'false'); if (it.on) { var ck = ic('check', 15); ck.classList.add('chosen'); b.appendChild(ck); } }
      if (it.off) b.disabled = true;
      b.addEventListener('click', function () { closeMenu(); if (it.fn) it.fn(); });
      node.appendChild(b);
    });
    // A modal dialog makes everything outside it inert, including menus on the body.
    (dlg.contains(anchor) ? dlg : document.body).appendChild(node);
    var r = (anchor.closest('.pl-choice') || anchor).getBoundingClientRect(), w = node.offsetWidth, h = node.offsetHeight;
    var left = clamp(r.right - w, 8, window.innerWidth - w - 8), top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    node.style.left = left + 'px'; node.style.top = top + 'px';
    anchor.setAttribute('aria-expanded', 'true');
    var m = { node: node, anchor: anchor, t0: Date.now() };
    m.off = function (e) { if (!node.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) closeMenu(); };
    m.key = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); if (anchor.isConnected) anchor.focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || (columns && (e.key === 'ArrowRight' || e.key === 'ArrowLeft'))) {
        e.preventDefault(); var bs = [].slice.call(node.querySelectorAll('button:not([disabled]),a')), k = bs.indexOf(document.activeElement);
        bs[(k + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length].focus();
      }
    };
    var sp = anchor.closest('.pl-panel, .pl-dlg'), y0 = sp ? sp.scrollTop : 0, w0 = window.scrollY;
    m.sc = function (e) {                                   // scrolling closes the menu, but not the scroll that brought the button into view (its event can arrive a few frames after the click)
      if (Date.now() - m.t0 < 300 || node.contains(e.target)) return;
      var cur = e.target === document ? window.scrollY : e.target.scrollTop, base = e.target === sp ? y0 : e.target === document ? w0 : null;
      if (base !== null && Math.abs(cur - base) < 3) return;
      closeMenu();
    };
    document.addEventListener('pointerdown', m.off, true); document.addEventListener('keydown', m.key, true); window.addEventListener('scroll', m.sc, true);
    openMenu = m;
    var first = node.querySelector('button:not([disabled]),a'); if (first) first.focus();
  }

  /* ---------- dialogs ---------- */
  function openDialog(node, opt) {
    closeMenu();
    dlg.textContent = ''; dlg.appendChild(node); dlg._onClose = opt && opt.onClose || null; dlg.classList.toggle('wide', !!(opt && opt.wide));
    if (!dlg.open) dlg.showModal();
  }
  function closeDialog() { if (dlg.open) { dlg.close(); onDialogClosed(); } }
  function onDialogClosed() {
    // A queued native close event can arrive after the dialog was reused for a retry.
    if (dlg.open) return;
    if (openMenu && dlg.contains(openMenu.node)) closeMenu();
    var f = dlg._onClose; dlg._onClose = null; dlg.textContent = ''; if (f) f();
  }
  dlg.addEventListener('close', onDialogClosed);
  dlg.addEventListener('click', function (e) { if (e.target === dlg && !dlg._locked) closeDialog(); });
  /* a one-line question */
  function askText(title, label, value, done, extra) {
    var f = el('form'); f.method = 'dialog';
    f.appendChild(el('h2', '', title));
    var p = el('div', 'pl-f'); var l = el('label', 'pl-lbl', label); var inp = el('input', 'pl-in'); inp.type = 'text'; inp.maxLength = 60; inp.value = value || ''; l.htmlFor = inp.id = 'plAsk' + Date.now(); p.append(l, inp); f.appendChild(p);
    if (extra) f.appendChild(el('p', 'pl-small', extra));
    var foot = el('div', 'pl-dfoot'); foot.append(btn(t('pl.cancel'), 'ghost', closeDialog)); var ok = el('button', 'pl-btn main', t('pl.save')); ok.type = 'submit'; foot.appendChild(ok); f.appendChild(foot);
    f.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); closeDialog(); done(v); });
    openDialog(f); setTimeout(function () { inp.focus(); inp.select(); }, 30);
  }

  /* ================= the AI, in short ================= */
  function aiReady() { return AI.ready().length > 0; }
  function aiFail(e) { return e && /^(bad_json|cut|empty)$/.test(e.code) ? t('pl.ai.fail') : AI.explain(e); }
  /* No AI set up yet? Nobody is sent back to the study room: the same list of platforms opens right here, and once an AI is ready the thing that was asked for goes ahead. */
  function openAiSetup(after) {                                  // `after(ready)` runs when the window is closed
    var box = el('div', 'pl-dbody'); box.appendChild(el('h2', '', t('pl.ai.setupTitle'))); box.appendChild(el('p', 'pl-dsub', t('pl.ai.setupSub')));
    var list = el('div', 'pl-prov-list'); AISetup.render(list, { ns: 'pl-prov', btn: 'pl-btn sm', fold: true }); box.appendChild(list);
    var foot = el('div', 'pl-dfoot'), st = el('span', 'pl-prov-state');
    foot.append(st, btn(t('pl.ai.done'), 'main', closeDialog)); box.appendChild(foot);
    function paint() { var ok = aiReady(); st.textContent = ok ? t('pl.ai.ready') : t('pl.ai.notYet'); st.classList.toggle('ok', ok); }
    paint(); document.addEventListener('ai-config', paint);
    openDialog(box, { onClose: function () { document.removeEventListener('ai-config', paint); if (after) after(aiReady()); } });
  }
  function withAi(fn) { if (aiReady()) { fn(); return; } openAiSetup(function (ok) { if (ok) fn(); }); }       // run fn now, or after the AI has been set up
  function aiNote(text, again) {                                 // a line saying the AI is not set up, with the button that sets it up
    var n = el('p', 'pl-note pl-ainote'); n.appendChild(el('span', '', text));
    n.appendChild(btn(t('pl.ai.setup'), 'sm main', function () { openAiSetup(again); }, 'ai')); return n;
  }

  /* ---------- the road's model ---------- */
  function timeMarks(plan) {
    var n = PD.totalDays(plan), out = [], start = GM.parse(plan.start); if (!n || !start) return out;
    var end = GM.addDays(start, n), unit = n <= 220 ? 'month' : n <= 800 ? 'quarter' : 'year';
    var d = new Date(start.getFullYear(), start.getMonth(), 1), guard = 0;
    function next() { if (unit === 'month') d = new Date(d.getFullYear(), d.getMonth() + 1, 1); else if (unit === 'quarter') d = new Date(d.getFullYear(), (Math.floor(d.getMonth() / 3) + 1) * 3, 1); else d = new Date(d.getFullYear() + 1, 0, 1); }
    next();
    while (d < end && guard++ < 200) {
      if (d > start) {
        var jan = d.getMonth() === 0, text;
        if (unit === 'year') text = String(d.getFullYear());
        else if (unit === 'quarter') text = jan ? String(d.getFullYear()) : t('pl.road.q', { n: d.getMonth() / 3 + 1 });
        else { try { text = d.toLocaleDateString(t('lang.html'), jan ? { month: 'short', year: 'numeric' } : { month: 'short' }); } catch (e) { text = String(d.getMonth() + 1); } }
        out.push({ x: PD.pos(plan, GM.iso(d)), text: text, major: unit === 'year' || jan });
      }
      next();
    }
    return out;
  }
  function roadModel(plan, mini) {
    var n = plan.steps.length, here = PD.hereIndex(plan);
    var stages = plan.steps.map(function (s, i) {
      // A preview starts at the plan colour even when its first stage is also its last.
      var color = mini ? Countdown.journeyHue(plan.hue, i, Math.max(2, n)) : hue(plan, i);
      return { title: s.title || t('pl.untitled'), status: s.status === 'done' ? 'done' : (i === here ? 'doing' : 'todo'),
        hue: color };
    });
    if (mini) return { stages: stages, here: here, hue: plan.hue, seed: plan.id };
    var ds = PD.dates(plan), end = PD.endDate(plan), left = GM.nDays(GM.startOfToday(), GM.parse(end));
    stages.forEach(function (s, i) { s.fill = PD.stageFill(plan, i); s.from = ds[i].from; s.to = ds[i].to; });
    return {
      stages: stages,
      phases: PD.phases(plan).filter(function (p) { return p.name; }), marks: timeMarks(plan), here: here, hue: plan.hue, seed: plan.id,
      goal: { lit: PD.progress(plan), text: fmtD(end, true), sub: left > 0 ? fmtDur(left) : t('pl.pastEnd'), long: Dodeca.isLong(PD.totalDays(plan)) }
    };
  }

  /* ---------- the breadcrumb at the top ---------- */
  function setCrumb(list) {
    crumbEl.textContent = '';
    list.forEach(function (c, i) {
      if (i) crumbEl.appendChild(el('span', 'sep', '›'));
      if (c.href) { var a = el('a', '', c.text); a.href = c.href; crumbEl.appendChild(a); } else crumbEl.appendChild(el('span', 'cur', c.text));
    });
  }

  /* ---------- the background: follow the system, light or dark (a quick menu in the top bar; the same choice lives in the study room's settings) ---------- */
  document.getElementById('plBack').prepend(ic('book', 16));
  document.getElementById('plUniverse').prepend(ic('orbit', 17));
  var langBtn = document.getElementById('plLang');
  langBtn.appendChild(ic('web', 17));
  langBtn.addEventListener('click', function () {
    if (openMenu && openMenu.anchor === langBtn) { closeMenu(); return; }
    var pref = I18N.preference();
    menu(langBtn, [{ id: 'system', name: t('lang.system') }].concat(I18N.langs()).map(function (l) {
      return { label: l.name, on: l.id === pref, fn: function () {
        if (l.id !== pref) { I18N.setLang(l.id); location.reload(); }
      } };
    }));
  });
  var themeBtn = document.getElementById('plTheme');
  function paintThemeBtn() { if (!themeBtn) return; themeBtn.textContent = ''; themeBtn.appendChild(ic(global.Theme && Theme.isDark() ? 'moon' : 'sun', 17)); }
  if (themeBtn && global.Theme) {
    paintThemeBtn(); Theme.onChange(paintThemeBtn);
    themeBtn.addEventListener('click', function () {
      if (openMenu && openMenu.anchor === themeBtn) { closeMenu(); return; }
      var c = Theme.get(), pick = function (v) { return function () { Theme.set(v); paintThemeBtn(); }; };
      menu(themeBtn, [
        { label: t('theme.system'), icon: 'screen', on: c === 'system', fn: pick('system') },
        { label: t('theme.light'), icon: 'sun', on: c === 'light', fn: pick('light') },
        { label: t('theme.dark'), icon: 'moon', on: c === 'dark', fn: pick('dark') }
      ]);
    });
  }

  /* ---------- small persistent view settings (which phases are folded) ---------- */
  function uiGet() {
    try {
      var o = JSON.parse(localStorage.getItem('tf-plans-ui') || '{}');
      if (o && typeof o === 'object' && !Array.isArray(o)) return o;
    } catch (e) {}
    return {};
  }
  function uiSet(o) { try { localStorage.setItem('tf-plans-ui', JSON.stringify(o)); } catch (e) {} }
  // Store only a pointer. Task names, completion and links always come from the live plan.
  function remember(plan, stage, worked) {
    if (plan.ex || stage.status === 'done' || (!worked && !stage.tasks.length && stage.status !== 'doing')) return;
    var ui = uiGet(), prev = ui['#resume'];
    if (prev && prev.plan === plan.id && prev.stage === stage.id && (!worked || prev.worked)) return;
    // Reading ahead should not displace work in progress.
    if (!worked && prev && prev.worked) {
      var p = PD.get(prev.plan), active = p && p.steps[PD.indexOf(p, prev.stage)];
      if (active && active.status !== 'done') return;
    }
    ui['#resume'] = { plan: plan.id, stage: stage.id, worked: !!worked };
    uiSet(ui);
  }
  function resumeLink() {
    var last = uiGet()['#resume'], plan = last && PD.get(last.plan);
    var idx;
    if (plan && !plan.ex) {
      idx = PD.indexOf(plan, last.stage);
      if (idx < 0 || plan.steps[idx].status === 'done') idx = PD.nextOpen(plan, idx);
    } else {
      // An older plan has no pointer. Use an unambiguous stage already in progress.
      var active = [];
      PD.list().forEach(function (p) {
        p.steps.forEach(function (s, i) { if (s.status === 'doing' && !p.ex) active.push({ plan: p, idx: i }); });
      });
      if (!active.length) PD.list().forEach(function (p) {
        var i = PD.hereIndex(p);
        if (!p.ex && p.steps[i] && p.steps[i].tasks.length) active.push({ plan: p, idx: i });
      });
      if (active.length !== 1) return null;
      plan = active[0].plan; idx = active[0].idx;
    }
    var s = plan.steps[idx];
    if (!s) return null;
    var task = s.tasks.find(function (x) { return !x.done; });
    var a = el('a', 'pl-resume'), copy = el('div', 'copy'), meta = [plan.title || t('pl.untitled'), t('pl.card.at', { i: idx + 1, n: plan.steps.length })];
    if (s.tasks.length) meta.push(t('pl.s.stepsDone', { done: s.tasks.filter(function (x) { return x.done; }).length, all: s.tasks.length }));
    a.href = '#/p/' + plan.id + '/s/' + s.id;
    PlanColor.setHue(a, hue(plan, idx));
    var line = el('div', 'meta');
    line.append(el('strong', '', t('pl.s.resume')), el('span', '', meta.join(' · ')));
    copy.append(line, el('b', '', task ? task.t : (s.tasks.length ? t('pl.nx.allDone') : s.title || t('pl.nx.addFirst'))));
    var go = el('span', 'pl-btn main', t('pl.s.continue')); go.appendChild(ic('chev', 14));
    a.append(copy, go);
    return a;
  }

  /* the soft fade under the floating top bar only shows once the page has been scrolled */
  var scRaf = 0;
  window.addEventListener('scroll', function () { if (scRaf) return; scRaf = requestAnimationFrame(function () { scRaf = 0; document.body.classList.toggle('scrolled', (window.scrollY || 0) > 8); }); }, { passive: true });

  /* ================= routing ================= */
  var leave = null, scrollMemo = {}, currentRefresh = null, pendingToast = null, cameFrom = null;
  function goTo(hash, msg, act) { pendingToast = msg ? { msg: msg, act: act } : null; if (location.hash === hash) route(); else location.hash = hash; }      // a message (with an optional action) to show once the next page is up
  function route() {
    closeMenu(); if (dlg.open) dlg.close();
    if (leave) { var f = leave; leave = null; f(); }
    hideToast();
    document.body.classList.remove('v-plan', 'v-home'); main.className = 'pl-main'; main.style.removeProperty('--roadh');
    var h = location.hash || '#/', m = /^#\/p\/([\w-]+)(?:\/s\/([\w-]+))?$/.exec(h);
    var plan = m ? PD.get(m[1]) : null;
    if (m && !plan) { location.replace('#/'); return; }
    window.scrollTo(0, 0);
    if (plan && m[2]) {
      var idx = PD.indexOf(plan, m[2]);
      if (idx < 0) { location.replace('#/p/' + plan.id); return; }
      cameFrom = { plan: plan.id, id: m[2] };
      leave = global.PlanStage.render(plan, idx) || null;
    } else if (plan) leave = renderPlan(plan);
    else leave = renderHome();
    if (!(plan && m[2]) && !plan) cameFrom = null;
    I18N.apply(main);
    document.title = (plan ? plan.title + ' · ' : '') + t('pl.title');
    if (pendingToast) { var pm = pendingToast; pendingToast = null; toast(pm.msg, pm.act); }
  }
  /* Opening a stage: its row on the road grows into the stage page's head, and shrinks back when you return (where the browser can do it). */
  var vtOff = false; try { vtOff = localStorage.getItem('tf-novt') === '1'; } catch (e) {}
  var canVT = typeof document.startViewTransition === 'function' && !reduced && !vtOff, prevHash = location.hash;
  function parseHash(h) { var m = /^#\/p\/([\w-]+)(?:\/s\/([\w-]+))?$/.exec(h || ''); return m ? { plan: m[1], sid: m[2] || '' } : null; }
  window.addEventListener('hashchange', function () {
    var to = parseHash(location.hash), from = parseHash(prevHash); prevHash = location.hash;
    if (!canVT || document.hidden) { route(); return; }
    var named = null;
    if (to && to.sid) { named = main.querySelector('.pl-row[data-id="' + to.sid + '"]'); if (named) named.style.viewTransitionName = 'slab'; }
    var vt;
    try {
      vt = document.startViewTransition(function () {
        route();
        if (from && from.sid && !(to && to.sid)) { var back = main.querySelector('.pl-row[data-id="' + from.sid + '"]'); if (back) { back.style.viewTransitionName = 'slab'; named = back; } }
      });
    } catch (e) { route(); return; }
    var clear = function () { if (named && named.isConnected) named.style.viewTransitionName = ''; };
    vt.finished.then(clear, clear);
  });
  prevHash = location.hash;

  /* ================= the plans (home) ================= */
  function countsLine(plan) {
    var c = PD.counts(plan), h = PD.hereIndex(plan);
    return h >= plan.steps.length && plan.steps.length ? t('pl.card.complete', { n: plan.steps.length }) : t('pl.card.at', { i: Math.min(h + 1, plan.steps.length), n: plan.steps.length });
  }
  // The same first action is visible on the road and in the lesson itself.
  function stageLink(plan) {
    var i = PD.hereIndex(plan), stage = plan.steps[i];
    if (!stage) return null;
    var a = el('a', 'pl-start-stage'), copy = el('span'), task = stage.tasks.find(function (x) { return !x.done; });
    a.href = '#/p/' + plan.id + '/s/' + stage.id;
    copy.append(el('strong', '', t(i === 0 ? 'pl.start.first' : 'pl.start.open', { i: i + 1 }) +
      (stage.res.length ? ' · ' + t('pl.row.res', { n: stage.res.length }) : '')),
      el('b', '', task ? task.t : (stage.tasks.length ? t('pl.nx.allDone') : stage.title || t('pl.nx.addFirst'))));
    a.append(copy, ic('chev', 18));
    return a;
  }

  function renderHome() {
    document.body.classList.add('v-home');
    setCrumb([]); main.textContent = '';
    var plans = PD.list(), fresh = !plans.length;
    PlanColor.apply(fresh ? 185 : 218);
    var resume = resumeLink();
    if (resume) main.appendChild(resume);

    var timer, cards = el('div', 'pl-cards'), minis = [], roads = [], gone = false;
    function openExample(stage) {
      var p = PD.example();
      goTo('#/p/' + p.id + (stage && p.steps.length ? '/s/' + p.steps[0].id : ''));
    }
    if (fresh) {
      var hero = el('header', 'pl-hero'), options = el('div', 'pl-intro-actions');
      var create = btn(t('pl.new'), 'main', function () { openCreate('ai'); }, 'plus');
      create.setAttribute('aria-haspopup', 'dialog');
      options.appendChild(create);
      hero.append(el('h1', '', t('pl.start.question')), el('p', '', t('pl.start.promise')), options);
      main.appendChild(hero);
      var sample = PD.examplePlan(), first = sample.steps[0];
      var preview = el('section', 'pl-tour'), scene = el('button', 'pl-tour-scene'), host = el('div'), lesson = el('div', 'pl-tour-lesson');
      scene.type = 'button'; scene.setAttribute('aria-label', t('pl.start.road'));
      scene.addEventListener('click', function () { openExample(false); });
      var caption = el('span', 'pl-tour-title'), sampleTitle = el('strong', '', sample.title);
      var status = el('small', '', t('pl.start.demo')); status.setAttribute('role', 'status');
      caption.append(status, sampleTitle);
      scene.append(host, caption);
      var label = el('div', 'pl-tour-label', t('pl.start.today') + ' · ' + t('pl.card.at', { i: 1, n: sample.steps.length }));
      lesson.append(label, el('h2', '', first.tasks[0].t));
      first.res.forEach(function (r) {
        var row = el('div', 'pl-tour-resource'), copy = el('div');
        copy.append(el('b', '', r.title), el('span', '', r.note)); row.append(ic(r.kind, 19), copy); lesson.appendChild(row);
      });
      var actions = el('div', 'pl-tour-actions');
      actions.append(btn(t('pl.start.road'), '', function () { openExample(false); }), btn(t('pl.start.first'), 'main', function () { openExample(true); }, 'steps'));
      lesson.appendChild(actions); preview.append(scene, lesson); main.appendChild(preview);
      var road = PlanRoad.create(host, {}); road.update(roadModel(sample)); roads.push(road);

      // Only animate the caption on the example. Never touch the learner’s draft.
      var play = btn(t('pl.start.watch'), '', tour, 'play');
      options.appendChild(play);
      var playing = false;
      function stopTour() {
        if (!playing) return;
        clearTimeout(timer); playing = false;
        sampleTitle.textContent = sample.title;
        status.textContent = t('pl.start.demo'); play.lastChild.textContent = t('pl.start.watch');
        preview.classList.remove('typing', 'unfold', 'reveal');
      }
      function tour() {
        if (playing) { stopTour(); return; }
        playing = true; play.lastChild.textContent = t('pl.cancel');
        status.textContent = t('pl.start.demoing');
        if (reduced) {
          timer = setTimeout(stopTour, 3600); return;
        }
        preview.classList.add('typing');
        var i = 0;
        function type() {
          sampleTitle.textContent = sample.title.slice(0, ++i);
          if (i < sample.title.length) { timer = setTimeout(type, 1450 / sample.title.length); return; }
          timer = setTimeout(function () {
            preview.classList.replace('typing', 'unfold');
            road.setFocus(7, true); road.setFocus(0);
            timer = setTimeout(function () {
              preview.classList.replace('unfold', 'reveal');
              timer = setTimeout(stopTour, 2600);
            }, 1150);
          }, 500);
        }
        type();
      }
      create.addEventListener('click', stopTour);
    }
    plans.forEach(function (p) {
      var a = el('a', 'pl-card'); a.href = '#/p/' + p.id;
      var mini = el('div', 'pl-mini'); a.appendChild(mini);
      var b = el('div', 'pl-cb'); b.appendChild(el('h3', '', p.title || t('pl.untitled')));
      b.appendChild(el('div', 'pl-cm', (p.ex ? t('pl.start.demo') + ' · ' : '') + countsLine(p)));
      var end = PD.endDate(p), left = GM.nDays(GM.startOfToday(), GM.parse(end)), prog = PD.progress(p), pc = Math.round(prog * 100);
      var fin = p.steps.length && p.steps.every(function (x) { return x.status === 'done'; });
      if (!p.steps.length) b.appendChild(el('div', 'pl-cm', t('pl.card.empty')));
      else b.appendChild(pill({ icon: 'goal', label: t('pl.card.finish'), sub: t('pl.card.pctDone', { n: pc }), days: left, date: fmtD(end, true), hue: p.hue, fill: prog, word: fin ? t('pl.card.done') : null }));
      a.appendChild(b); cards.appendChild(a); minis.push([p, mini]);
    });
    if (!fresh) {
      var nb = el('button', 'pl-card new'); nb.type = 'button';
      var plus = el('span', 'plus'); plus.appendChild(ic('plus', 24)); nb.append(plus, el('b', '', t('pl.new')), el('span', '', t('pl.new.sub')));
      nb.setAttribute('aria-haspopup', 'dialog');
      nb.addEventListener('click', function () { openCreate('ai'); });
      cards.appendChild(nb); main.appendChild(cards);
    }
    var bar2 = el('div', 'pl-hbar');
    bar2.appendChild(btn(t('pl.how.blank'), 'ghost', function () { openCreate('blank'); }, 'plus'));
    bar2.appendChild(btn(t('pl.import'), 'ghost', function () { openCreate('paste'); }, 'down2'));
    if (!fresh && !plans.some(function (p) { return p.ex; })) bar2.appendChild(btn(t('pl.example'), 'ghost', function () { openExample(false); }, 'flag'));
    var goals = []; try { goals = (JSON.parse(localStorage.getItem('tf-goals') || '{}') || {}).goals || []; } catch (e) {}
    if (goals.length) bar2.appendChild(btn(t('pl.fromGoals'), 'ghost', function () { openFromGoals(goals); }, 'chev'));
    main.appendChild(bar2);
    requestAnimationFrame(function () {
      if (gone) return;
      minis.forEach(function (x) {
        var r = PlanRoad.create(x[1], { mini: true }), model = roadModel(x[0], true);
        r.update(model); r.setFocus(Math.min(model.here, Math.max(0, model.stages.length - 1)), true);
        roads.push(r);
      });
    });
    return function () { gone = true; clearTimeout(timer); roads.forEach(function (r) { r.destroy(); }); };
  }

  function openFromGoals(goals) {
    var box = el('div', 'pl-dbody'); box.appendChild(el('h2', '', t('pl.fromGoals')));
    box.appendChild(el('p', 'pl-dsub', t('pl.fromGoals.sub')));
    goals.forEach(function (g) {
      var row = el('div', 'pl-res'); row.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      var c = el('div'); c.append(el('b', '', g.title), el('div', 'nt', t('pl.fromGoals.n', { n: (g.stages || []).length }))); row.appendChild(c);
      row.appendChild(btn(t('pl.fromGoals.make'), 'main sm', function () { var p = PD.fromGoal(g); closeDialog(); location.hash = '#/p/' + p.id; }));
      box.appendChild(row);
    });
    var foot = el('div', 'pl-dfoot'); foot.appendChild(btn(t('pl.close'), '', closeDialog)); box.appendChild(foot);
    openDialog(box);
  }

  /* ================= making a plan ================= */
  function emptyDraft() { return { title: '', end: '', hours: '8', level: '', note: '', text: '', how: 'ai' }; }
  var draft = emptyDraft();
  function isoPlus(days) { return GM.iso(GM.addDays(GM.startOfToday(), days)); }
  function openCreate(how) {
    if (how) draft.how = how;
    var f = el('form', 'pl-create'); f.noValidate = true;
    f.appendChild(el('h2', '', t('pl.new.title')));
    f.appendChild(el('p', 'pl-dsub', t('pl.new.sub2')));
    var seg = el('div', 'pl-seg'); seg.setAttribute('role', 'group');
    [['ai', 'pl.how.ai'], ['paste', 'pl.how.paste'], ['blank', 'pl.how.blank']].forEach(function (x) {
      var b = el('button', '', t(x[1])); b.type = 'button'; b.setAttribute('aria-pressed', draft.how === x[0] ? 'true' : 'false');
      b.addEventListener('click', function () { draft.how = x[0]; sync(); }); b.dataset.how = x[0]; seg.appendChild(b);
    });
    var fTitle = el('div', 'pl-f'), lT = el('label', 'pl-lbl', t('pl.f.title')), iT = el('input', 'pl-in'); iT.type = 'text'; iT.maxLength = 100; iT.id = 'plfTitle'; lT.htmlFor = 'plfTitle'; iT.placeholder = t('pl.f.titlePh'); iT.value = draft.title;
    fTitle.append(lT, iT); f.append(fTitle, seg);
    var fEnd = el('div', 'pl-f'), lE = el('label', 'pl-lbl', t('pl.f.endOpt')), iE = el('input', 'pl-in'); iE.type = 'date'; iE.id = 'plfEnd'; lE.htmlFor = 'plfEnd'; iE.value = draft.end;
    var chips = el('div', 'pl-chips');
    [[182, 'pl.c.6m'], [365, 'pl.c.1y'], [730, 'pl.c.2y'], [1095, 'pl.c.3y'], [1825, 'pl.c.5y']].forEach(function (c) {
      var b = el('button', 'pl-chip', t(c[1])); b.type = 'button'; b.addEventListener('click', function () { iE.value = isoPlus(c[0]); draft.end = iE.value; longHint(); }); chips.appendChild(b);
    });
    fEnd.append(lE, iE, chips);
    var hint3 = el('p', 'pl-small pl-long');                                                                  // three years or more is the twelve stars: said while the date is being chosen
    function longHint() {
      var e = GM.parse(iE.value), today = GM.startOfToday(), long = !!(e && e > today) && Dodeca.isLong(GM.nDays(today, e) + 1);
      hint3.textContent = t(long ? 'pl.long.is' : 'pl.long.not'); hint3.classList.toggle('on', long);
    }
    var fHrs = el('div', 'pl-f'), lH = el('label', 'pl-lbl', t('pl.f.hours')), iH = el('input', 'pl-in'); iH.type = 'number'; iH.min = 1; iH.max = 80; iH.inputMode = 'numeric'; iH.id = 'plfHours'; lH.htmlFor = 'plfHours'; iH.value = draft.hours; fHrs.append(lH, iH);
    var row2 = el('div', 'pl-f2'); row2.append(fEnd, fHrs); f.appendChild(row2); f.appendChild(hint3); longHint(); iE.addEventListener('input', longHint); iE.addEventListener('change', longHint);
    var fLvl = el('div', 'pl-f'), lL = el('label', 'pl-lbl', t('pl.f.level')), iL = el('input', 'pl-in'); iL.type = 'text'; iL.maxLength = 300; iL.id = 'plfLevel'; lL.htmlFor = 'plfLevel'; iL.placeholder = t('pl.f.levelPh'); iL.value = draft.level; fLvl.append(lL, iL); f.appendChild(fLvl);
    var fNote = el('div', 'pl-f'), lN = el('label', 'pl-lbl', t('pl.f.note')), iN = el('textarea', 'pl-ta'); iN.rows = 2; iN.maxLength = 700; iN.id = 'plfNote'; lN.htmlFor = 'plfNote'; iN.placeholder = t('pl.f.notePh'); iN.value = draft.note; fNote.append(lN, iN); f.appendChild(fNote);
    var fText = el('div', 'pl-f'), lX = el('label', 'pl-lbl', t('pl.f.text')), iX = el('textarea', 'pl-ta'); iX.rows = 8; iX.id = 'plfText'; lX.htmlFor = 'plfText'; iX.placeholder = t('pl.f.textPh'); iX.value = draft.text; iX.style.fontFamily = 'var(--f-mono)'; iX.style.fontSize = '13px';
    var file = el('input'); file.type = 'file'; file.accept = '.json,.txt,.md,text/plain,application/json'; file.hidden = true;
    var fb = btn(t('pl.f.file'), 'sm ghost', function () { file.click(); }, 'down2'); fb.style.marginTop = '8px';
    file.addEventListener('change', function () { var fl = file.files && file.files[0]; if (!fl) return; var r = new FileReader(); r.onload = function () { iX.value = String(r.result || ''); draft.text = iX.value; }; r.readAsText(fl); });
    fText.append(lX, iX, el('p', 'pl-small', t('pl.f.textHelp')), fb, file); f.appendChild(fText);
    var err = el('p', 'pl-err'); err.setAttribute('role', 'alert'); f.appendChild(err);
    var noAi = aiNote(t('pl.noAi'), function () { openCreate(); }); f.appendChild(noAi);                     // (what you typed is kept in `draft`, so the form comes back as you left it)
    var foot = el('div', 'pl-dfoot'); foot.appendChild(btn(t('pl.cancel'), 'ghost', closeDialog));
    var go = el('button', 'pl-btn main'); go.type = 'submit'; foot.appendChild(go); f.appendChild(foot);
    function sync() {
      [].forEach.call(seg.children, function (b) { b.setAttribute('aria-pressed', b.dataset.how === draft.how ? 'true' : 'false'); });
      var ai = draft.how === 'ai', paste = draft.how === 'paste';
      fText.hidden = !paste; fLvl.hidden = !ai; fNote.hidden = !ai; noAi.hidden = aiReady() || !ai;
      go.textContent = ai ? t('pl.go.ai') : paste ? t('pl.go.paste') : t('pl.go.blank');
    }
    function grab() { draft.title = iT.value; draft.end = iE.value; draft.hours = iH.value; draft.level = iL.value; draft.note = iN.value; draft.text = iX.value; err.textContent = ''; }
    [iT, iE, iH, iL, iN, iX].forEach(function (i) { i.addEventListener('input', grab); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); grab(); err.textContent = '';
      var title = draft.title.trim(), hours = clamp(parseInt(draft.hours, 10) || 8, 1, 80), end = GM.parse(draft.end), today = GM.startOfToday();
      if (draft.how === 'paste') {
        var plan = PD.importPlan(draft.text, { title: title, hours: hours, total: end && end > today ? GM.nDays(today, end) + 1 : 0 });
        if (!plan) { err.textContent = t('pl.err.paste'); return; }
        if (title && !/^\s*\{/.test(draft.text)) plan.title = title.slice(0, 100); else if (!plan.title) plan.title = t('pl.untitled');
        if (end && end > today) plan.target = draft.end;
        PD.save(); draft = emptyDraft(); closeDialog(); goTo('#/p/' + plan.id, t('pl.made', { n: plan.steps.length })); return;
      }
      if (!title) { err.textContent = t('pl.err.title'); iT.focus(); return; }
      if (draft.how === 'blank') {
        var p0 = PD.create({ title: title, hours: hours, target: end && end > today ? draft.end : '' });
        PD.addStage(p0, 0, { title: '', days: 14 });
        draft = emptyDraft(); closeDialog(); location.hash = '#/p/' + p0.id; return;
      }
      if (iE.validity.badInput || (draft.end && (!end || end <= today))) { err.textContent = t('pl.err.date'); iE.focus(); return; }
      var options = { title: title, end: draft.end, days: end ? GM.nDays(today, end) + 1 : 0, hours: hours, level: draft.level.trim(), note: draft.note.trim() };
      if (aiReady()) generate(options);
      else openAiSetup(function (ok) { if (ok) generate(options); else openCreate(); });
    });
    openDialog(f);
    sync(); setTimeout(function () { iT.focus(); }, 40);
  }

  // The outline is saved before the second request. A failed or skipped lesson
  // can be completed from the stage page without asking for the whole path again.
  async function generate(options) {
    var ctl = new AbortController(), plan, road, result;
    var box = el('div', 'pl-dbody'), title = el('h2', '', t('pl.ai.working'));
    var line = el('p', 'pl-dsub'), msg = el('p', 'pl-err'), foot = el('div', 'pl-dfoot');
    line.setAttribute('role', 'status');
    line.append(el('span', 'pl-spin'), document.createTextNode(' ' + t('pl.ai.workingSub')));
    var cancel = btn(t('pl.cancel'), 'ghost', function () {
      if (plan) { finish(); return; }
      ctl.abort(); dlg._locked = false; openCreate();
    });
    foot.appendChild(cancel); box.append(title, line, msg, foot);
    dlg._locked = true;
    function onEscape(e) {
      if (active()) { e.preventDefault(); cancel.click(); }
    }
    dlg.addEventListener('cancel', onEscape, { signal: ctl.signal });
    openDialog(box, { onClose: function () {
      dlg._locked = false; ctl.abort(); if (road) road.destroy();
    } });
    function active() { return dlg.open && box.isConnected && !ctl.signal.aborted; }
    function finish() {
      if (!active()) return;
      ctl.abort();
      var first = plan.steps[0], notice = [];
      if (PD.lastError()) notice.push(t('pl.s.saveFailed'));
      if (result.partial) notice.push(t('pl.made.partial', { n: plan.steps.length }));
      if (!first.tasks.length || !first.res.length || !first.practice.length) notice.push(t('pl.start.incomplete'));
      closeDialog(); goTo('#/p/' + plan.id, notice.join(' '));
    }
    try {
      result = await PlanAI.outline(options, ctl.signal);
      if (!active()) return;
      if (!result.ok) {
        dlg._locked = false; title.textContent = t('pl.ai.nope'); line.textContent = result.reason || t('pl.notScope');
        cancel.textContent = t('pl.back2form'); return;
      }
    } catch (e) {
      if (!active()) return;
      dlg._locked = false; title.textContent = t('pl.ai.failed'); line.textContent = ''; msg.textContent = aiFail(e);
      cancel.textContent = t('pl.back2form');
      foot.appendChild(btn(t('pl.retry'), 'main', function () { ctl.abort(); generate(options); }));
      return;
    }
    plan = PD.create({ title: options.title, hours: options.hours, level: options.level, note: options.note, target: options.end });
    PD.applyOutline(plan, result, { fit: options.days });
    draft = emptyDraft();
    title.textContent = t('pl.start.preparing');
    line.lastChild.textContent = ' ' + t('pl.start.materials');
    cancel.textContent = t('pl.start.skip');
    var host = el('div', 'pl-generating');
    box.insertBefore(host, msg);
    road = PlanRoad.create(host, {}); road.update(roadModel(plan));
    var first = plan.steps[0];
    try {
      var lesson = await PlanAI.draft(plan, 0, { goal: !first.goal, tasks: true, res: true, practice: true }, ctl.signal);
      if (!active()) return;
      PD.applyDraft(first, lesson); PD.save();
    } catch (e) { /* The outline still works. The stage can fill in the rest. */ }
    finish();
  }

  /* ================= one plan ================= */
  var ROADH = [0.27, 0.45, 0.63], READ = 64;       // how tall the road is on a phone (a share of the window: small, medium, tall); how far below the panel's top edge the reading line runs
  function pill(o) {                                 // the countdown card, in the colours of a lit stage (white writing on a deep fill, the same lightness for every hue)
    var d = Countdown.pill(o), sl = PlanColor.slab(o.hue == null ? 185 : o.hue); d.style.setProperty('--sa', sl.a); d.style.setProperty('--sb', sl.b); return d;
  }
  function numFor(plan, i, ds, here) {              // the big number on a stage's row: how long until it starts, or how long it has left
    var s = plan.steps[i]; if (s.status === 'done') return null;
    var today = GM.startOfToday(), from = GM.parse(ds.from), to = GM.parse(ds.to), n;
    if (i === here && from <= today) {
      if (to >= today) { n = GM.nDays(today, to) + 1; return { n: n, label: t(n === 1 ? 'pl.row.left1' : 'pl.row.left') }; }
      n = GM.nDays(to, today); return { n: n, label: t(n === 1 ? 'pl.row.over1' : 'pl.row.over'), over: true };
    }
    n = GM.nDays(today, from);
    if (n <= 0) return { word: t('pl.row.today') };
    return { n: n, label: t(n === 1 ? 'pl.row.away1' : 'pl.row.away') };
  }
  function renderPlan(plan) {
    PlanColor.apply(plan.hue);
    document.body.classList.add('v-plan'); main.className = 'pl-main v-plan';
    setCrumb([{ text: t('pl.title'), href: '#/' }, { text: plan.title || t('pl.untitled') }]);
    main.textContent = '';
    var V = { plan: plan, road: null, anchors: [], rowEls: [], folded: (uiGet()[plan.id] || {}), editing: null, readIdx: -1, raf: 0, busy: null, ctl: null, rh: 1, f: 0 };
    var ui0 = uiGet(); if (ui0['#rh'] >= 0 && ui0['#rh'] <= 2) V.rh = ui0['#rh'];
    V.compact = !!ui0['#compact'];                                            // one-line rows (the "Compact" button in the head of the list)
    var scene = el('section', 'pl-scene'), roadEl = el('div', 'pl-road'), rt = el('div', 'pl-rtools'), scrub = el('div', 'pl-scrub');
    scene.append(roadEl, rt, scrub);
    var panel = el('aside', 'pl-panel'), handle = el('button', 'pl-handle'), head = el('header', 'pl-phead'), notes = el('div', 'pl-pnotes'), outline = el('div', 'pl-outline');
    panel.classList.toggle('compact', V.compact);
    handle.type = 'button'; handle.setAttribute('role', 'separator'); handle.setAttribute('aria-orientation', 'horizontal'); handle.setAttribute('aria-label', t('pl.handle'));
    panel.append(handle, head, outline, el('div', 'pl-spacer'), notes);        // the notes come last in the markup: they float at the bottom of the list
    main.append(scene, panel);
    function applyRoadH() { main.style.setProperty('--roadh', Math.round(window.innerHeight * ROADH[V.rh]) + 'px'); }
    applyRoadH();

    /* ---------- the top of the panel: title, the finish line, and what you can do with the whole plan ---------- */
    /* the methods (ways of studying or working) that apply to the whole plan: the library window, with what is chosen kept in the plan */
    function openPlanMethods() {
      PlanModelsUI.openLibrary({
        scope: 'plan', name: plan.title || t('pl.untitled'), context: [plan.title, plan.level, plan.note].join(' '),
        have: function () { return plan.models; },
        onAdd: function (m) { if (!plan.models.some(function (x) { return x.id === m.id; })) { plan.models.push(m); PD.save(); } },
        onRemove: function (id) { plan.models = plan.models.filter(function (x) { return x.id !== id; }); PD.save(); },
        onClose: function () { buildHead(); }
      });
    }
    function buildHead() {
      head.textContent = '';
      head.appendChild(el('h1', 'pl-ptitle', plan.title || t('pl.untitled')));
      var n = plan.steps.length, end = PD.endDate(plan);
      head.appendChild(el('p', 'pl-pmeta', n ? t('pl.meta', { n: n, from: fmtD(plan.start, true), to: fmtD(end, true), h: plan.hours }) : t('pl.meta0', { h: plan.hours })));
      var nextStage = stageLink(plan);
      if (nextStage) head.appendChild(nextStage);
      if (n) {
        var prog = PD.progress(plan), pc = Math.round(prog * 100), left = GM.nDays(GM.startOfToday(), GM.parse(end)), c = PD.counts(plan), fin = plan.steps.every(function (x) { return x.status === 'done'; });
        head.appendChild(pill({ icon: 'goal', label: t('pl.card.finish'), sub: t('pl.card.pctDone', { n: pc }), days: left, date: fmtD(end, true), hue: plan.hue, fill: prog, word: fin ? t('pl.card.done') : null, state: fin ? '' : 'cur' }));
        var st = el('div', 'pl-pstat'); st.appendChild(el('span', 'pl-small', t('pl.counts', { done: c.done, all: n }))); head.appendChild(st);
      }
      if (plan.summary) head.appendChild(el('p', 'pl-psum', plan.summary));
      var act = el('div', 'pl-pact');
      act.appendChild(btn(t('pl.editPlan'), '', function () { openEditPlan(plan, refreshAll); }, 'edit'));
      act.appendChild(btn(t('pl.share'), '', function () { openShare(plan); }, 'down2'));
      act.appendChild(btn(plan.models.length ? t('pl.me.btnN', { n: plan.models.length }) : t('pl.me.btn'), '', openPlanMethods, 'idea'));
      var more = btn('', 'icon', null, 'more', t('pl.more')); more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
      more.addEventListener('click', function () {
        menu(more, [
          { label: t('pl.m.today'), icon: 'flag', fn: function () { withUndo(plan, t('pl.rescheduled'), function () { PD.reschedule(plan); refreshAll(); }, refreshAll); } },
          { label: t('pl.m.rebuild'), icon: 'ai', fn: function () { withAi(rebuild); } },
          { sep: true },
          { label: t('pl.m.delete'), icon: 'trash', danger: true, fn: function () { if (confirm(t('pl.delConfirm', { title: plan.title }))) { PD.remove(plan.id); location.hash = '#/'; } } }
        ]);
      });
      act.appendChild(more);
      head.appendChild(act);
      /* what the plan needs to say: you are behind, or the outline runs past your target date */
      notes.textContent = '';
      var here = PD.hereIndex(plan), cal = PD.calendarIndex(plan), nn = n;
      var dis = {}; try { dis = JSON.parse(sessionStorage.getItem('tf-pl-dis') || '{}') || {}; } catch (e) {}
      function closable(node, key) {                    // the notes float at the top of the list; ✕ puts one away for this visit (it comes back if things change)
        node.appendChild(btn('', 'ghost sm icon', function () { dis[key] = 1; try { sessionStorage.setItem('tf-pl-dis', JSON.stringify(dis)); } catch (e) {} node.remove(); }, 'x', t('pl.close')));
        return node;
      }
      var kb = plan.id + ':behind:' + cal + ':' + here;
      if (nn && here < nn && cal > here && GM.parse(plan.start) <= GM.startOfToday() && !dis[kb]) {
        var b1 = el('div', 'pl-note warn'); b1.appendChild(el('span', '', t('pl.behind', { cal: cal + 1, here: here + 1 })));
        b1.appendChild(btn(t('pl.behind.fix'), 'sm main', function () { withUndo(plan, t('pl.rescheduled'), function () { PD.reschedule(plan); refreshAll(); }, refreshAll); })); notes.appendChild(closable(b1, kb));
      }
      if (nn && plan.target) {
        var over = PD.dayOf(plan, end) - PD.dayOf(plan, plan.target);
        if (Math.abs(over) > 14) {
          var b2 = el('div', 'pl-note'); b2.appendChild(el('span', '', t(over > 0 ? 'pl.over' : 'pl.under', { n: fmtDur(Math.abs(over)), target: fmtD(plan.target, true) })));
          var ko = plan.id + ':over:' + (over > 0 ? 1 : 0) + ':' + Math.round(Math.abs(over) / 7);
          b2.appendChild(btn(t('pl.fit'), 'sm', function () { withUndo(plan, t('pl.fitted'), function () { PD.fitToTarget(plan); refreshAll(); }, refreshAll); })); if (!dis[ko]) notes.appendChild(closable(b2, ko));
        }
      }
    }
    function rebuild() {
      if (V.busy || !aiReady()) return;
      var has = plan.steps.some(function (s) { return s.status !== 'todo' || s.tasks.length || s.notes || s.results.length; });
      if (has && !confirm(t('pl.rebuildConfirm'))) return;
      var end = plan.target || PD.endDate(plan), days = Math.max(14, PD.dayOf(plan, end) + 1);
      busy(t('pl.ai.working'));
      V.ctl = new AbortController();
      PlanAI.outline({ title: plan.title, end: end, days: days, hours: plan.hours, level: plan.level, note: plan.note }, V.ctl.signal).then(function (r) {
        busy(null);
        if (!r.ok) { toast(r.reason || t('pl.notScope')); return; }
        withUndo(plan, t('pl.made', { n: r.stages.length }), function () { plan.start = PD.today(); PD.applyOutline(plan, r, { fit: days }); refreshAll(); }, refreshAll);
      }, function (e) { busy(null); if (!e || e.code !== 'cancelled') toast(aiFail(e)); });
    }
    function busy(msg) {
      V.busy = msg; rt.textContent = '';
      if (msg) { var s = el('span', 'pl-btn sm'); s.append(el('span', 'pl-spin'), document.createTextNode(' ' + msg)); rt.append(s, btn(t('pl.cancel'), 'sm', function () { if (V.ctl) V.ctl.abort(); })); }
    }

    /* ---------- the outline: phases and rows ---------- */
    function foldedKey(name) { return name || '·'; }
    function saveFold() { var o = uiGet(); o[plan.id] = V.folded; uiSet(o); }
    function phaseHead(g, gi) {
      var ds = V.ds, done = 0, k;
      for (k = g.from; k <= g.to; k++) if (plan.steps[k].status === 'done') done++;
      var open = !V.folded[foldedKey(g.name)];
      var h = el('div', 'pl-phase'); PlanColor.setHue(h, hue(plan, g.from)); h.dataset.from = g.from;
      var fold = el('button', 'pl-fold'); fold.type = 'button'; fold.setAttribute('aria-expanded', open ? 'true' : 'false'); fold.setAttribute('aria-label', t(open ? 'pl.phase.fold' : 'pl.phase.unfold', { name: g.name })); fold.appendChild(ic('fold', 14));
      fold.addEventListener('click', function () { if (open) V.folded[foldedKey(g.name)] = 1; else delete V.folded[foldedKey(g.name)]; saveFold(); renderOutline(); syncFocus(true); });
      h.append(fold, el('h2', '', g.name), el('span', 'm', t('pl.phase.meta', { n: g.n, done: done, range: fmtRange(ds[g.from].from, ds[g.to].to) })));
      var acts = el('div', 'acts');
      acts.appendChild(btn('', 'ghost sm icon', function () { askText(t('pl.phase.rename'), t('pl.phase.name'), g.name, function (v) { PD.renamePhase(plan, g.from, g.to, v); refreshAll(); }); }, 'edit', t('pl.phase.rename')));
      acts.appendChild(btn('', 'ghost sm icon', function () { addAfter(g.to); }, 'plus', t('pl.phase.add', { name: g.name })));
      h.appendChild(acts);
      return h;
    }
    function chip(icon, text, cls) { var sp = el('span', cls || ''); sp.appendChild(ic(icon, 13)); sp.appendChild(document.createTextNode(text)); return sp; }
    function stageRow(i, last) {
      var s = plan.steps[i], ds = V.ds[i], here = V.here, isHere = i === here, th = hue(plan, i), sl = slab(th);
      var row = el('article', 'pl-row' + (s.status === 'done' ? ' done' : '') + (isHere ? ' here' : '') + (last ? ' last' : '')); row.dataset.i = i; row.dataset.id = s.id;
      if (isHere) row.setAttribute('aria-current', 'step');
      PlanColor.setHue(row, th); row.style.setProperty('--tn', hue(plan, Math.min(i + 1, plan.steps.length - 1))); row.style.setProperty('--sa', sl.a); row.style.setProperty('--sb', sl.b);
      var n = el('button', 'pl-n'); n.type = 'button'; n.setAttribute('aria-pressed', s.status === 'done' ? 'true' : 'false'); n.setAttribute('aria-label', t('pl.row.toggle', { n: i + 1 })); n.title = t(s.status === 'done' ? 'pl.row.undone' : 'pl.row.done');
      if (s.status === 'done') n.appendChild(ic('check', 18)); else n.textContent = String(i + 1);
      n.addEventListener('click', function () { PD.setStatus(plan, s.id, s.status === 'done' ? 'todo' : 'done'); refreshAll(); });
      var c = el('div', 'pl-main-c'), a = el('a', 'pl-st', s.title || t('pl.untitled')); a.href = '#/p/' + plan.id + '/s/' + s.id; c.appendChild(a);
      if (s.goal) c.appendChild(el('p', 'pl-sg', s.goal));
      var meta = el('div', 'pl-meta');
      if (isHere) meta.appendChild(el('span', 'here-tag', t('pl.here')));
      meta.appendChild(chip('cal', fmtRange(ds.from, ds.to))); meta.appendChild(chip('clock', fmtDur(s.days)));
      if (s.tasks.length) meta.appendChild(chip('steps', t('pl.row.tasks', { done: s.tasks.filter(function (x) { return x.done; }).length, all: s.tasks.length })));
      if (s.res.length) meta.appendChild(chip('book', t('pl.row.res', { n: s.res.length })));
      c.appendChild(meta);
      var side = el('div', 'pl-side'), nf = numFor(plan, i, ds, here);
      if (nf) {
        var num = el('div', 'pl-num' + (nf.over ? ' over' : ''));
        if (nf.word) { var w = el('b', 'word', nf.word); num.appendChild(w); } else { var u = el('i', 'u', t('pl.row.d')); u.setAttribute('aria-hidden', 'true'); num.appendChild(el('b', '', String(nf.n))); num.appendChild(u); num.appendChild(el('small', '', nf.label)); }
        side.appendChild(num);
      } else side.appendChild(el('span'));
      var acts = el('div', 'pl-acts');
      var e = btn('', 'ghost sm icon hov', function () { openEditor(i); }, 'edit', t('pl.row.edit')); var ins = btn('', 'ghost sm icon hov', function () { insertAt(i + 1, s.phase); }, 'plus', t('pl.row.insBelow'));
      var mo = btn('', 'ghost sm icon', null, 'more', t('pl.more')); mo.setAttribute('aria-haspopup', 'menu'); mo.setAttribute('aria-expanded', 'false');
      mo.addEventListener('click', function () { rowMenu(mo, i); });
      acts.append(e, ins, mo); side.appendChild(acts);
      row.append(n, c, side);
      return row;
    }
    function rowMenu(anchor, i) {
      var s = plan.steps[i], last = plan.steps.length - 1;
      menu(anchor, [
        { label: t('pl.row.open'), icon: 'chev', fn: function () { location.hash = '#/p/' + plan.id + '/s/' + s.id; } },
        { label: t('pl.row.edit'), icon: 'edit', fn: function () { openEditor(i); } },
        { sep: true },
        { label: t('pl.row.insAbove'), icon: 'plus', fn: function () { insertAt(i, s.phase); } },
        { label: t('pl.row.insBelow'), icon: 'plus', fn: function () { insertAt(i + 1, s.phase); } },
        { label: t('pl.row.up'), icon: 'up', off: i === 0, fn: function () { PD.nudge(plan, s.id, -1); refreshAll(); } },
        { label: t('pl.row.down'), icon: 'down', off: i === last, fn: function () { PD.nudge(plan, s.id, 1); refreshAll(); } },
        { label: t('pl.row.dup'), icon: 'dup', fn: function () { PD.dupStage(plan, s.id); refreshAll(); toast(t('pl.dupDone')); } },
        { label: t('pl.row.split'), icon: 'split', fn: function () { withAi(function () { split(i); }); } },
        { label: t('pl.row.newPhase'), icon: 'flag', fn: function () { askText(t('pl.phase.new'), t('pl.phase.name'), '', function (v) { if (v) { PD.startPhaseAt(plan, i, v); refreshAll(); } }, t('pl.phase.newHelp')); } },
        { sep: true },
        { label: t('pl.row.delete'), icon: 'trash', danger: true, fn: function () { removeStage(i); } }
      ]);
    }
    function removeStage(i) {
      var s = plan.steps[i]; if (!s) return;
      withUndo(plan, t('pl.deleted', { title: s.title || t('pl.untitled') }), function () { PD.removeStage(plan, s.id); refreshAll(); }, refreshAll);
    }
    function split(i) {
      if (V.busy) return;
      var s = plan.steps[i], k = s.days >= 42 ? 4 : s.days >= 14 ? 3 : 2;
      busy(t('pl.splitting')); V.ctl = new AbortController();
      PlanAI.split(plan, i, k, V.ctl.signal).then(function (parts) {
        busy(null);
        withUndo(plan, t('pl.splitDone', { n: parts.length }), function () { PD.replaceStage(plan, s.id, parts); refreshAll(); }, refreshAll);
      }, function (e) { busy(null); if (!e || e.code !== 'cancelled') toast(aiFail(e)); });
    }
    function insertAt(at, phase) {
      var s = PD.addStage(plan, at, { title: '', days: 14, phase: phase });
      V.editing = s.id; V.newId = s.id; refreshAll(); scrollRowIntoView(PD.indexOf(plan, s.id));
    }
    function addAfter(i) { insertAt(i + 1, plan.steps[i] ? plan.steps[i].phase : ''); }

    /* the inline editor replaces a row's contents */
    function dropEmptyNew() {                                // a stage added a moment ago and never named is not kept
      if (V.newId) { var k = PD.indexOf(plan, V.newId); if (k >= 0 && !plan.steps[k].title) PD.removeStage(plan, V.newId); V.newId = null; }
    }
    function openEditor(i) {
      var s0 = plan.steps[i]; if (!s0) return;
      if (V.newId && V.newId !== s0.id) { dropEmptyNew(); i = PD.indexOf(plan, s0.id); }
      V.editing = s0.id; refreshAll(); scrollRowIntoView(PD.indexOf(plan, s0.id));
    }
    function editorIn(row, i) {
      var s = plan.steps[i], isNew = V.newId === s.id;
      row.textContent = ''; row.classList.add('editing'); row.appendChild(el('span'));   // keeps the grid's first column
      var n = row.firstChild; n.className = 'pl-n'; n.textContent = String(i + 1); n.style.cursor = 'default';
      var f = el('form', 'pl-edit'); f.noValidate = true; f.style.gridColumn = '2 / -1'; f.style.padding = '0';
      var fT = el('div', 'pl-f'), lT = el('label', 'pl-lbl', t('pl.e.title')), iT = el('input', 'pl-in'); iT.type = 'text'; iT.maxLength = 120; iT.value = s.title; iT.placeholder = t('pl.e.titlePh'); iT.id = 'ed' + s.id; lT.htmlFor = iT.id; fT.append(lT, iT);
      var fG = el('div', 'pl-f'), lG = el('label', 'pl-lbl', t('pl.e.goal')), iG = el('textarea', 'pl-ta'); iG.rows = 2; iG.maxLength = 500; iG.value = s.goal; iG.placeholder = t('pl.e.goalPh'); iG.id = 'eg' + s.id; lG.htmlFor = iG.id; fG.append(lG, iG);
      var r1 = el('div', 'row');
      var fD = el('div', 'pl-f'), lD = el('label', 'pl-lbl', t('pl.e.length')), dur = el('div', 'dur'), iD = el('input', 'pl-in'), uD = el('select', 'pl-sel');
      iD.type = 'number'; iD.min = 1; iD.max = 3650; iD.inputMode = 'numeric'; iD.id = 'ed2' + s.id; lD.htmlFor = iD.id;
      var wk = s.days >= 14 && s.days % 7 === 0;
      [['d', t('pl.u.days')], ['w', t('pl.u.weeks')]].forEach(function (u) { var o = el('option', '', u[1]); o.value = u[0]; uD.appendChild(o); });
      uD.value = wk ? 'w' : 'd'; iD.value = wk ? s.days / 7 : s.days; uD.setAttribute('aria-label', t('pl.e.unit'));
      dur.append(iD, uD); fD.append(lD, dur);
      var fP = el('div', 'pl-f'), lP = el('label', 'pl-lbl', t('pl.e.phase')), iP = el('input', 'pl-in'), dl = el('datalist'); iP.type = 'text'; iP.maxLength = 60; iP.value = s.phase; iP.setAttribute('list', 'phl' + s.id); iP.id = 'ep' + s.id; lP.htmlFor = iP.id; dl.id = 'phl' + s.id;
      PD.phases(plan).forEach(function (g) { if (g.name) { var o = el('option'); o.value = g.name; dl.appendChild(o); } });
      iP.placeholder = t('pl.e.phasePh'); fP.append(lP, iP, dl);
      r1.append(fD, fP); r1.style.alignItems = 'flex-start'; fP.style.flex = '1 1 180px';
      var shift = el('p', 'pl-small');
      function days() { return clamp(Math.round((parseFloat(iD.value) || 1) * (uD.value === 'w' ? 7 : 1)), 1, 3650); }
      function showShift() { var d = days() - s.days; shift.textContent = d === 0 ? t('pl.e.shift0') : t(d > 0 ? 'pl.e.shiftP' : 'pl.e.shiftM', { n: fmtDur(Math.abs(d)) }); }
      iD.addEventListener('input', showShift); uD.addEventListener('change', showShift); showShift();
      var foot = el('div', 'row');
      var ok = el('button', 'pl-btn main sm', t('pl.save')); ok.type = 'submit';
      var cancel = btn(t('pl.cancel'), 'sm ghost', function () { cancelEdit(); });
      var del = btn(t('pl.row.delete'), 'sm danger ghost', function () { V.editing = null; V.newId = null; removeStage(i); });
      foot.append(ok, cancel, del);
      f.append(fT, fG, r1, shift, foot); row.appendChild(f);
      function cancelEdit() { if (isNew && !s.title) { PD.removeStage(plan, s.id); } V.editing = null; V.newId = null; refreshAll(); }
      f.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); } });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = iT.value.trim(); if (!title) { iT.focus(); iT.style.borderColor = 'var(--bad)'; return; }
        s.title = title.slice(0, 120); s.goal = iG.value.slice(0, 500); s.days = days(); s.phase = iP.value.trim().slice(0, 60);
        PD.save(); V.editing = null; V.newId = null; refreshAll();
      });
      setTimeout(function () { iT.focus(); }, 20);
    }


    function renderOutline() {
      V.anchors = []; V.rowEls = []; outline.textContent = ''; V.ds = PD.dates(plan); V.here = PD.hereIndex(plan);
      var n = plan.steps.length;
      if (!n) {
        var e = el('div', 'pl-note'); e.appendChild(el('span', '', t('pl.empty')));
        e.appendChild(btn(t('pl.empty.add'), 'sm main', function () { insertAt(0, ''); }, 'plus'));
        e.appendChild(btn(t('pl.m.rebuild'), 'sm', function () { withAi(rebuild); }, 'ai'));
        outline.appendChild(e); return;
      }
      var vt = el('div', 'pl-vtools'), cb = btn(t('pl.compact'), 'sm', function () { setCompact(!V.compact); cb.setAttribute('aria-pressed', V.compact ? 'true' : 'false'); }, 'dense', t('pl.compact.tip'));
      cb.setAttribute('aria-pressed', V.compact ? 'true' : 'false'); vt.appendChild(cb); outline.appendChild(vt);                // how the list looks: one line per stage, or the full rows
      var groups = PD.phases(plan), named = groups.some(function (g) { return g.name; });
      groups.forEach(function (g, gi) {
        var folded = g.name && V.folded[foldedKey(g.name)];
        if (g.name) { var h = phaseHead(g, gi); outline.appendChild(h); if (folded) V.anchors.push({ from: g.from, to: g.to, el: h }); }
        if (!folded) for (var i = g.from; i <= g.to; i++) {
          var row = stageRow(i, i === g.to); outline.appendChild(row); V.rowEls[i] = row; V.anchors.push({ from: i, to: i, el: row });
          if (V.editing === plan.steps[i].id) editorIn(row, i);
        }
        if (g.name && !folded) { var add = el('div', 'pl-add'); add.appendChild(btn(t('pl.phase.add', { name: g.name }), 'sm ghost', function () { addAfter(g.to); }, 'plus')); outline.appendChild(add); }
      });
      var end = el('div', 'pl-add'); end.style.marginTop = '18px';
      end.appendChild(btn(t('pl.add'), 'sm', function () { addAfter(n - 1); }, 'plus'));
      end.appendChild(btn(t('pl.phase.new'), 'sm ghost', function () { askText(t('pl.phase.new'), t('pl.phase.name'), '', function (v) { if (!v) return; var s = PD.addStage(plan, n, { title: '', days: 14, phase: v }); V.editing = s.id; V.newId = s.id; refreshAll(); scrollRowIntoView(n); }, t('pl.phase.newHelp2')); }, 'flag'));
      outline.appendChild(end);
      if (named === false && n > 6) outline.appendChild(el('p', 'pl-endnote', t('pl.tipPhases')));
      outline.appendChild(el('p', 'pl-endnote', t('pl.endnote', { date: fmtD(PD.endDate(plan), true) })));
    }

    /* ---------- the gold knob under the road: walk the whole journey ---------- */
    function buildScrub() {
      var n = plan.steps.length; scrub.textContent = ''; scrub.hidden = !n; V.sc = null; V.paintSeg = null; if (!n) return;
      var ends = el('div', 'ends'), eA = el('span', '', fmtD(plan.start, true)), eB = el('span', '', fmtD(PD.endDate(plan), true));
      var trk = el('div', 'trk'), bar = el('div', 'bar'), mark = el('i', 'mark'), knob = el('i', 'knob'), tip = el('div', 'tip'), here = PD.hereIndex(plan);
      trk.tabIndex = 0; trk.setAttribute('role', 'slider'); trk.setAttribute('aria-label', t('pl.scrub')); trk.setAttribute('aria-valuemin', '1'); trk.setAttribute('aria-valuemax', String(n)); trk.setAttribute('aria-orientation', 'horizontal');
      function segCss() {                                                           // one colour per stage: done = full, here = bright, ahead = quiet (pale by day, dim by night)
        var day = !(global.Theme && Theme.isDark()), st = [];
        plan.steps.forEach(function (s, i) {
          var h = hue(plan, i), col = s.status === 'done' ? (day ? 'hsl(' + h + ' 56% 50%)' : 'hsl(' + h + ' 66% 58%)')
            : i === here ? (day ? 'hsl(' + h + ' 76% 36%)' : 'hsl(' + h + ' 84% 68%)')
            : (day ? 'hsl(' + h + ' 40% 82%)' : 'hsl(' + h + ' 40% 28% / .85)');
          st.push(col + ' ' + (i / n * 100).toFixed(3) + '% ' + ((i + 1) / n * 100).toFixed(3) + '%');
        });
        return 'linear-gradient(90deg,' + st.join(',') + ')';
      }
      bar.style.setProperty('--seg', segCss()); V.paintSeg = function () { bar.style.setProperty('--seg', segCss()); };
      mark.style.left = (clamp((here + 0.5) / n, 0, 1) * 100) + '%';
      trk.append(bar, mark, knob, tip);
      var back = btn(t('pl.scrub.here'), 'sm main', function () { if (here < n) scrollRowIntoView(here, true); }); back.classList.add('back'); back.hidden = true;
      ends.append(eA, back, eB); scrub.append(ends, trk);                          // "back to where you are" sits between the two dates, off the road
      V.sc = { trk: trk, knob: knob, tip: tip, back: back, here: here };
      var drag = false;
      function posF(e) { var r = trk.getBoundingClientRect(); return clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1) * n; }
      function move(e) { var f = posF(e); scrollForFocus(Math.min(f, n - 0.001)); showTip(f); }
      trk.addEventListener('pointerdown', function (e) { if (e.button > 0) return; drag = true; try { trk.setPointerCapture(e.pointerId); } catch (x) {} scrub.classList.add('drag'); move(e); e.preventDefault(); });
      trk.addEventListener('pointermove', function (e) { if (drag) move(e); });
      var end = function () { drag = false; scrub.classList.remove('drag'); };
      trk.addEventListener('pointerup', end); trk.addEventListener('pointercancel', end); trk.addEventListener('lostpointercapture', end);
      trk.addEventListener('keydown', function (e) {
        var cur = clamp(V.readIdx < 0 ? 0 : V.readIdx, 0, n - 1), to = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') to = cur + 1; else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') to = cur - 1;
        else if (e.key === 'PageUp') to = cur - 5; else if (e.key === 'PageDown') to = cur + 5; else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = n - 1;
        if (to == null) return; e.preventDefault(); scrollRowIntoView(clamp(to, 0, n - 1), false);
      });
    }
    function showTip(f) {
      var sc = V.sc, n = plan.steps.length; if (!sc) return;
      var i = clamp(Math.floor(f), 0, n - 1), s = plan.steps[i], ds = PD.dates(plan)[i];
      sc.tip.textContent = ''; sc.tip.append(el('b', '', (i + 1) + '/' + n + '  '), document.createTextNode(s.title || t('pl.untitled')), el('small', '', fmtRange(ds.from, ds.to)));
      var w = sc.trk.offsetWidth, tw = sc.tip.offsetWidth, x = clamp(f / n * w, tw / 2, Math.max(tw / 2, w - tw / 2));
      sc.tip.style.left = x + 'px';
    }
    function setKnob(f) {
      var sc = V.sc, n = plan.steps.length; if (!sc) return;
      sc.knob.style.left = (clamp(f / n, 0, 1) * 100) + '%';
      var i = clamp(Math.floor(f), 0, n - 1);
      sc.trk.setAttribute('aria-valuenow', String(i + 1)); sc.trk.setAttribute('aria-valuetext', (i + 1) + '/' + n + ' ' + (plan.steps[i].title || t('pl.untitled')));
      sc.back.hidden = Math.abs(f - (sc.here + 0.5)) < 1.6 || sc.here >= n;
    }

    /* ---------- the road follows the list: the stage at the reading line is lit, and the road looks where you look ---------- */
    function contentTop(node) { return node.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop; }
    function syncFocus(jump) {
      var n = plan.steps.length; if (!n || !V.road) return;
      var line = panel.getBoundingClientRect().top + READ, f = n, found = false;
      for (var k = 0; k < V.anchors.length; k++) {
        var a = V.anchors[k], r = a.el.getBoundingClientRect();
        if (line < r.top) { f = a.from; found = true; break; }
        if (line <= r.bottom) { f = a.from + clamp((line - r.top) / Math.max(1, r.height), 0, 0.999) * (a.to - a.from + 1); found = true; break; }
      }
      if (!found) f = n;
      V.f = f; V.road.setFocus(f, jump); setKnob(f);
      var fi = clamp(Math.floor(f), 0, n - 1);
      if (fi !== V.readIdx || jump) { V.readIdx = fi; [].forEach.call(outline.querySelectorAll('.pl-row.read'), function (e) { e.classList.remove('read'); }); if (V.rowEls[fi]) V.rowEls[fi].classList.add('read'); }
    }
    function scrollForFocus(f) {                       // the other way round: put the reading line at position f
      var n = plan.steps.length; f = clamp(f, 0, n);
      if (f >= n) { panel.scrollTop = panel.scrollHeight; return; }
      var fi = Math.floor(f), a = null, k;
      for (k = 0; k < V.anchors.length; k++) if (fi >= V.anchors[k].from && fi <= V.anchors[k].to) { a = V.anchors[k]; break; }
      if (!a) return;
      var frac = (f - a.from) / (a.to - a.from + 1);
      panel.scrollTop = contentTop(a.el) - READ + frac * a.el.offsetHeight;
    }
    function scrollRowIntoView(i, pulse, instant) {
      var row = V.rowEls[i];
      if (!row) {                                           // it sits in a folded phase: open the phase first
        var g = PD.phases(plan).filter(function (p) { return i >= p.from && i <= p.to; })[0];
        if (g && g.name && V.folded[foldedKey(g.name)]) { delete V.folded[foldedKey(g.name)]; saveFold(); renderOutline(); syncFocus(true); row = V.rowEls[i]; }
        if (!row) return;
      }
      panel.scrollTo({ top: Math.max(0, contentTop(row) - 52), behavior: (reduced || instant) ? 'auto' : 'smooth' });
      if (pulse) { setTimeout(function () { row.classList.remove('pulse'); void row.offsetWidth; row.classList.add('pulse'); }, reduced ? 0 : 350); }
    }
    function setCompact(on) {                          // one-line rows: the list keeps its place (the stage at the reading line stays there) and the choice is remembered
      var f = V.f, a0 = V.anchors[0], inHead = !a0 || panel.scrollTop <= contentTop(a0.el) - READ;      // at the top of the panel the title and buttons are what you are looking at: leave them there
      V.compact = !!on; panel.classList.toggle('compact', V.compact);
      var o = uiGet(); if (V.compact) o['#compact'] = 1; else delete o['#compact']; uiSet(o);
      if (!inHead) scrollForFocus(f);
      syncFocus(true);
    }
    function onScroll() { if (V.raf) return; V.raf = requestAnimationFrame(function () { V.raf = 0; syncFocus(false); }); }
    function onResize() { applyRoadH(); if (V.road) V.road.resize(); syncFocus(true); }
    panel.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onResize); currentRefresh = refreshAll;

    /* ---------- the handle between road and list (phones): drag it, tap it, or use the arrow keys ---------- */
    var hd = null;
    function saveRH() { var o = uiGet(); o['#rh'] = V.rh; uiSet(o); }
    handle.addEventListener('pointerdown', function (e) { hd = { y: e.clientY, h: scene.getBoundingClientRect().height, moved: false }; try { handle.setPointerCapture(e.pointerId); } catch (x) {} handle.classList.add('drag'); e.preventDefault(); });
    handle.addEventListener('pointermove', function (e) {
      if (!hd) return; var dy = e.clientY - hd.y; if (Math.abs(dy) > 4) hd.moved = true;
      if (hd.moved) main.style.setProperty('--roadh', Math.round(clamp(hd.h + dy, window.innerHeight * 0.2, window.innerHeight * 0.72)) + 'px');
    });
    var endHandle = function () {
      if (!hd) return; var moved = hd.moved; hd = null; handle.classList.remove('drag');
      if (moved) { var cur = scene.getBoundingClientRect().height / window.innerHeight, best = 0; ROADH.forEach(function (v, k) { if (Math.abs(v - cur) < Math.abs(ROADH[best] - cur)) best = k; }); V.rh = best; }
      else V.rh = (V.rh + 1) % 3;
      saveRH(); applyRoadH();
    };
    handle.addEventListener('pointerup', endHandle); handle.addEventListener('pointercancel', function () { if (hd) { hd = null; handle.classList.remove('drag'); applyRoadH(); } });
    handle.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); V.rh = clamp(V.rh + (e.key === 'ArrowDown' ? 1 : -1), 0, 2); saveRH(); applyRoadH(); } });

    function refreshAll() {
      closeMenu(); buildHead(); renderOutline(); var had = !scrub.hidden; buildScrub();
      if (V.road) { V.road.update(roadModel(plan)); if (had === scrub.hidden) V.road.resize(); }
      syncFocus(true);
    }
    function inset() {                                 // what the road must leave free: the panel beside it (wide screens) and the knob under it
      var sr = scene.getBoundingClientRect(), pr = panel.getBoundingClientRect(), sc = scrub.hidden ? null : scrub.getBoundingClientRect();
      return { r: pr.left > sr.left + sr.width * 0.4 ? Math.max(0, sr.right - pr.left + 20) : 0, b: sc ? Math.max(0, sr.bottom - sc.top + 6) : 16 };
    }

    if (plan.steps.length === 1 && !plan.steps[0].title) { V.editing = plan.steps[0].id; V.newId = plan.steps[0].id; }        // a blank plan: name the first stage right away
    buildHead(); renderOutline(); buildScrub();
    V.road = PlanRoad.create(roadEl, {
      inset: inset,
      onPick: function (i) { scrollRowIntoView(i, true); },
      onDrag: function (d) { var n = plan.steps.length || 1; panel.scrollTop += d * outline.offsetHeight / n; }
    });
    V.road.update(roadModel(plan));
    /* the wheel (or two fingers on the trackpad) over the road scrolls the list, just as it would over the list itself; the road follows. A mouse wheel's notch glides, a trackpad goes as it is. */
    var glide = { to: 0, raf: 0, last: 0 };
    function glideStep() {
      if (Math.abs(panel.scrollTop - glide.last) > 1.5) { glide.raf = 0; return; }                  // something else scrolled the list meanwhile (keys, the scroll bar, a finger): it wins
      var d = glide.to - panel.scrollTop;
      if (Math.abs(d) < 0.8) { panel.scrollTop = glide.to; glide.raf = 0; return; }
      panel.scrollTop += Math.abs(d) < 3 ? d : d * 0.28; glide.last = panel.scrollTop; glide.raf = requestAnimationFrame(glideStep);
    }
    scene.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;                                     // (pinch and ctrl+wheel are the browser's own zoom)
      var dy = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? panel.clientHeight : 1);
      if (!dy || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var max = Math.max(0, panel.scrollHeight - panel.clientHeight);
      if (reduced || Math.abs(dy) < 40) { if (glide.raf) { cancelAnimationFrame(glide.raf); glide.raf = 0; } panel.scrollTop = clamp(panel.scrollTop + dy, 0, max); return; }
      glide.to = clamp((glide.raf ? glide.to : panel.scrollTop) + dy, 0, max);
      if (!glide.raf) { glide.last = panel.scrollTop; glide.raf = requestAnimationFrame(glideStep); }
    }, { passive: false });
    var back = scrollMemo[plan.id], target = -1;
    if (cameFrom && cameFrom.plan === plan.id) { target = PD.indexOf(plan, cameFrom.id); cameFrom = null; }
    requestAnimationFrame(function () {
      V.road.resize();
      if (back != null) panel.scrollTop = back;
      var hi = PD.hereIndex(plan);
      if (target >= 0 && V.rowEls[target]) {                                          // coming back from a stage: it is still in view, lit
        var rr = V.rowEls[target].getBoundingClientRect(), pr = panel.getBoundingClientRect();
        if (back == null || rr.bottom < pr.top + 20 || rr.top > pr.bottom - 20) scrollRowIntoView(target, false, true);
      } else if (back == null && hi > 0 && hi < plan.steps.length) scrollRowIntoView(hi, false, true);                // open at where you are, not at the very first stage
      syncFocus(true);
    });

    var offTheme = global.Theme ? Theme.onChange(function () { if (V.paintSeg) V.paintSeg(); }) : null;         // day to night: the colours of the bar under the road

    return function () {
      if (offTheme) offTheme();
      scrollMemo[plan.id] = panel.scrollTop; currentRefresh = null;
      panel.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize);
      if (V.raf) cancelAnimationFrame(V.raf); if (glide.raf) cancelAnimationFrame(glide.raf); if (V.ctl) V.ctl.abort();
      if (V.road) V.road.destroy();
      PD.save();
    };
  }

  /* ================= editing the plan itself, and sharing it ================= */
  function openEditPlan(plan, done) {
    var f = el('form'); f.noValidate = true;
    f.appendChild(el('h2', '', t('pl.editPlan')));
    function field(label, node, id) { var d = el('div', 'pl-f'), l = el('label', 'pl-lbl', label); node.id = id; l.htmlFor = id; d.append(l, node); return d; }
    var iT = el('input', 'pl-in'); iT.type = 'text'; iT.maxLength = 100; iT.value = plan.title;
    var iS = el('input', 'pl-in'); iS.type = 'date'; iS.value = plan.start;
    var iE = el('input', 'pl-in'); iE.type = 'date'; iE.value = plan.target;
    var iH = el('input', 'pl-in'); iH.type = 'number'; iH.min = 1; iH.max = 80; iH.value = plan.hours;
    var iL = el('input', 'pl-in'); iL.type = 'text'; iL.maxLength = 300; iL.value = plan.level;
    var iN = el('textarea', 'pl-ta'); iN.rows = 2; iN.maxLength = 700; iN.value = plan.note;
    var iF = el('select', 'pl-sel'); var o0 = el('option', '', t('pl.f.faceNone')); o0.value = ''; iF.appendChild(o0);
    var faces = []; try { PROFILES.all().forEach(function (d) { (d.faces || []).forEach(function (fc) { faces.push({ key: fc.key, name: fc.name, die: d.label }); }); }); } catch (e) {}
    faces.forEach(function (fc) { var o = el('option', '', fc.name + ' · ' + fc.die); o.value = fc.key; iF.appendChild(o); }); iF.value = plan.face;
    f.appendChild(field(t('pl.f.title'), iT, 'epT'));
    var r1 = el('div', 'pl-f2'); r1.append(field(t('pl.f.start'), iS, 'epS'), field(t('pl.f.end'), iE, 'epE')); f.appendChild(r1);
    var r2 = el('div', 'pl-f2'); r2.append(field(t('pl.f.hours'), iH, 'epH'), field(t('pl.f.face'), iF, 'epF')); f.appendChild(r2);
    f.appendChild(el('p', 'pl-small', t('pl.f.faceHelp')));
    f.appendChild(field(t('pl.f.level'), iL, 'epL')); f.appendChild(field(t('pl.f.note'), iN, 'epN'));
    var hs = el('div', 'pl-f'); hs.appendChild(el('span', 'pl-lbl', t('pl.f.color')));
    var sw = el('div', 'pl-chips'); var hv = plan.hue;
    [5, 35, 55, 95, 155, 185, 215, 275, 320].forEach(function (h) {                  // the nine colours, in the order of the colour wheel; each dot is the colour the plan will wear
      var b = el('button', 'pl-sw'); b.type = 'button'; b.style.setProperty('--sw', PlanColor.swatch(h)); b.title = t('pl.hue.' + h); b.setAttribute('aria-label', t('pl.hue.' + h)); b.setAttribute('aria-pressed', h === hv ? 'true' : 'false');
      b.addEventListener('click', function () { hv = h; [].forEach.call(sw.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); }); sw.appendChild(b);
    });
    hs.appendChild(sw); f.appendChild(hs);
    var err = el('p', 'pl-err'); f.appendChild(err);
    var foot = el('div', 'pl-dfoot'); foot.appendChild(btn(t('pl.cancel'), 'ghost', closeDialog));
    var ok = el('button', 'pl-btn main', t('pl.save')); ok.type = 'submit'; foot.appendChild(ok); f.appendChild(foot);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!iT.value.trim()) { err.textContent = t('pl.err.title'); return; }
      plan.title = iT.value.trim().slice(0, 100); if (GM.parse(iS.value)) plan.start = iS.value; plan.target = GM.parse(iE.value) ? iE.value : '';
      plan.hours = clamp(parseInt(iH.value, 10) || plan.hours, 1, 80); plan.level = iL.value.slice(0, 400); plan.note = iN.value.slice(0, 800); plan.face = iF.value; plan.hue = hv;
      PD.save(); closeDialog(); PlanColor.apply(plan.hue); setCrumb([{ text: t('pl.title'), href: '#/' }, { text: plan.title }]); if (done) done();
    });
    openDialog(f);
  }
  function openShare(plan) {
    var box = el('div', 'pl-dbody'); box.appendChild(el('h2', '', t('pl.share')));
    box.appendChild(el('p', 'pl-dsub', t('pl.share.sub')));
    var full = false, ta = el('textarea', 'pl-ta'); ta.rows = 10; ta.readOnly = true; ta.style.fontFamily = 'var(--f-mono)'; ta.style.fontSize = '12px';
    var seg = el('div', 'pl-seg'); var b1 = el('button', '', t('pl.share.outline')), b2 = el('button', '', t('pl.share.full')); b1.type = b2.type = 'button'; seg.append(b1, b2);
    function fill() { ta.value = PD.exportPlan(plan, full); b1.setAttribute('aria-pressed', full ? 'false' : 'true'); b2.setAttribute('aria-pressed', full ? 'true' : 'false'); hint.textContent = t(full ? 'pl.share.fullHelp' : 'pl.share.outlineHelp'); }
    b1.addEventListener('click', function () { full = false; fill(); }); b2.addEventListener('click', function () { full = true; fill(); });
    var hint = el('p', 'pl-small'); box.appendChild(seg); box.appendChild(hint); ta.style.marginTop = '10px'; box.appendChild(ta);
    var foot = el('div', 'pl-dfoot');
    foot.appendChild(btn(t('pl.share.copy'), '', function () { try { navigator.clipboard.writeText(ta.value).then(function () { toast(t('pl.copied')); }, function () { ta.select(); }); } catch (e) { ta.select(); } }, 'copy'));
    foot.appendChild(btn(t('pl.share.save'), '', function () {
      var a = el('a'); a.href = URL.createObjectURL(new Blob([ta.value], { type: 'application/json' })); a.download = (plan.title || 'plan').replace(/[^\w一-鿿-]+/g, '-').slice(0, 40) + (full ? '-backup' : '-outline') + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }, 'down2'));
    foot.appendChild(btn(t('pl.close'), 'main', closeDialog)); box.appendChild(foot);
    fill(); openDialog(box);
  }

  global.PlanUI = { el: el, ic: ic, btn: btn, clamp: clamp, debounce: debounce, autosize: autosize, fmtD: fmtD, fmtRange: fmtRange, fmtDur: fmtDur, fmtMin: fmtMin, hue: hue, toast: toast, withUndo: withUndo, menu: menu, closeMenu: closeMenu, remember: remember,
    openDialog: openDialog, closeDialog: closeDialog, askText: askText, aiReady: aiReady, aiFail: aiFail, openAiSetup: openAiSetup, withAi: withAi, aiNote: aiNote, setCrumb: setCrumb, roadModel: roadModel, main: main, openEditPlan: openEditPlan, reduced: reduced, goTo: goTo, slab: slab, numFor: numFor, refresh: function () { if (currentRefresh) currentRefresh(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', route); else route();     // (plan-stage.js is loaded after this file, so wait for every script)
})(window);
