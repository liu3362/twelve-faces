/* plan-data.js — the long-range plans: one big goal cut into dozens of stages, like a syllabus.
 * A plan:  { id, title, start, target, hours, level, note, hue, created, face, sourceGoalId, summary, ex, models: [method], steps: [stage] }
 * A stage: { id, title, phase, days, goal, status: 'todo'|'doing'|'done', doneOn,
 *            tasks: [{id, t, done, resIds?}], res: [{id, kind, title, note, url, q}], practice: [{id, q, hint, a, fb, model, v}],
 *            notes, results: [{id, text, url, date}], log: [{id, date, min, text}], models: [method] }
 * A method (a way of studying or working, copied into the plan or stage that uses it, so a shared plan carries them):
 *            { id, name, sum, steps: [text], d: [domain ids like 'sci.phys'], src: url, more: pasted text, by: 'lib'|'own'|'web'|'ai' }
 * Stages are chained: a stage lasts `days` and the next one starts the day after, so inserting, deleting, moving or resizing a stage moves everything after it
 * (dates are worked out from plan.start and the durations, never stored). Phases are just a name on each stage; neighbours with the same name form a phase.
 * Kept on this device (localStorage "tf-plans"). Nothing here touches the page, so it can be tested on its own. */
(function (global) {
  'use strict';
  var KEY = 'tf-plans', KINDS = ['book', 'video', 'course', 'web', 'tool', 'other'], STATUS = ['todo', 'doing', 'done'], VERDICTS = ['right', 'partly', 'wrong'];
  var HUES = [185, 215, 155, 35, 5, 275];
  var GM = global.GoalMath, seq = 0;

  /* ---------- small helpers ---------- */
  function uid(p) { seq = (seq + 1) % 1296; return (p || '') + Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 4); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function str(v, n) { return String(v == null ? '' : v).replace(/\r\n?/g, '\n').slice(0, n); }
  function line(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }
  function int(v, lo, hi, d) { var n = parseInt(v, 10); if (isNaN(n)) n = d; return clamp(n, lo, hi); }
  function isoOk(s) { return typeof s === 'string' && !!GM.parse(s); }
  function today() { return GM.iso(GM.startOfToday()); }
  function url(v) {
    v = String(v == null ? '' : v).trim();
    if (!/^https?:\/\/[^\s]+$/i.test(v) || v.length > 600) return '';
    try { return new URL(v).hostname ? v : ''; } catch (e) { return ''; }
  }
  function arr(v) { return Array.isArray(v) ? v : []; }

  /* ---------- cleaning (everything read from storage or an import goes through here) ---------- */
  var DOM_RE = /^[a-z]{2,5}(\.[a-z]{2,8})?$/, BY = ['lib', 'own', 'web', 'ai'];
  function cleanModel(m) {
    m = m || {};
    var seen = {};
    return {
      id: m.id ? String(m.id).slice(0, 40) : uid('m'), name: line(m.name, 80), sum: line(m.sum, 400),
      steps: arr(m.steps).map(function (x) { return line(x, 240); }).filter(Boolean).slice(0, 15),
      d: arr(m.d).map(function (x) { return String(x == null ? '' : x).toLowerCase(); }).filter(function (x) { if (!DOM_RE.test(x) || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 4),
      src: url(m.src), more: str(m.more, 4000), by: BY.indexOf(m.by) >= 0 ? m.by : 'own'
    };
  }
  function cleanModels(v, max) {
    var seen = {};
    return arr(v).map(cleanModel).filter(function (m) { if (!m.name || seen[m.id]) return false; seen[m.id] = 1; return true; }).slice(0, max);
  }
  function cleanStage(s) {
    s = s || {};
    var st = STATUS.indexOf(s.status) >= 0 ? s.status : 'todo';
    var stage = {
      id: s.id ? String(s.id).slice(0, 40) : uid('s'), title: line(s.title, 120), phase: line(s.phase, 60), days: int(s.days, 1, 3650, 14), goal: str(s.goal, 500),
      status: st, doneOn: st === 'done' && isoOk(s.doneOn) ? s.doneOn : '',
      tasks: arr(s.tasks).map(function (x) {
        x = x || {};
        var task = { id: x.id ? String(x.id).slice(0, 40) : uid('t'), t: line(x.t, 240), done: !!x.done };
        if (Array.isArray(x.resIds)) task.resIds = x.resIds.slice(0, 100);
        return task;
      }).filter(function (x) { return x.t; }).slice(0, 300),
      res: arr(s.res).map(function (x) { x = x || {}; return { id: x.id ? String(x.id).slice(0, 40) : uid('r'), kind: KINDS.indexOf(x.kind) >= 0 ? x.kind : 'other', title: line(x.title, 160), note: line(x.note, 300), url: url(x.url), q: line(x.q, 120) }; })
        .filter(function (x) { return x.title || x.url; }).slice(0, 100),
      practice: arr(s.practice).map(function (x) { x = x || {}; return { id: x.id ? String(x.id).slice(0, 40) : uid('q'), q: str(x.q, 1000), hint: str(x.hint, 400), a: str(x.a, 6000), fb: str(x.fb, 2000), model: str(x.model, 3000), v: VERDICTS.indexOf(x.v) >= 0 ? x.v : '' }; })
        .filter(function (x) { return x.q.trim(); }).slice(0, 100),
      notes: str(s.notes, 30000),
      results: arr(s.results).map(function (x) { x = x || {}; return { id: x.id ? String(x.id).slice(0, 40) : uid('z'), text: str(x.text, 1200), url: url(x.url), date: isoOk(x.date) ? x.date : '' }; })
        .filter(function (x) { return x.text.trim() || x.url; }).slice(0, 300),
      log: arr(s.log).map(function (x) { x = x || {}; return { id: x.id ? String(x.id).slice(0, 40) : uid('l'), date: isoOk(x.date) ? x.date : today(), min: int(x.min, 0, 1440, 0), text: line(x.text, 300) }; }).slice(0, 500),
      models: cleanModels(s.models, 12)
    };
    // Missing means automatic suggestions. An explicit [] means no resources for this step.
    var valid = new Set(stage.res.map(function (r) { return r.id; }));
    stage.tasks.forEach(function (x) {
      if (x.resIds) x.resIds = Array.from(new Set(x.resIds.filter(function (id) { return valid.has(id); })));
    });
    return stage;
  }
  function cleanPlan(p) {
    p = p || {};
    return {
      id: p.id ? String(p.id).slice(0, 40) : uid('p'), title: line(p.title, 100), start: isoOk(p.start) ? p.start : today(), target: isoOk(p.target) ? p.target : '',
      hours: int(p.hours, 1, 80, 6), level: str(p.level, 400), note: str(p.note, 800), hue: int(p.hue, 0, 359, 185), created: isoOk(p.created) ? p.created : today(),
      face: line(p.face, 60), sourceGoalId: line(p.sourceGoalId, 80), summary: str(p.summary, 400), ex: !!p.ex, models: cleanModels(p.models, 30), steps: arr(p.steps).slice(0, 400).map(cleanStage)
    };
  }

  /* ---------- storage ---------- */
  var state = null, lastError = null;
  function load() {
    var o = null;
    try { o = JSON.parse(global.localStorage.getItem(KEY) || 'null'); } catch (e) {}
    state = { v: 1, plans: o && Array.isArray(o.plans) ? o.plans.map(cleanPlan) : [] };
    return state;
  }
  function S() { return state || load(); }
  function save() {
    try { global.localStorage.setItem(KEY, JSON.stringify(S())); lastError = null; return true; }
    catch (e) { lastError = e; return false; }
  }
  function list() { return S().plans; }
  function get(id) { var a = S().plans; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function create(o) {
    o = o || {};
    var p = cleanPlan({ title: o.title, start: o.start || today(), target: o.target, hours: o.hours, level: o.level, note: o.note, face: o.face, sourceGoalId: o.sourceGoalId, hue: o.hue != null ? o.hue : HUES[S().plans.length % HUES.length], steps: o.steps || [], models: o.models, summary: o.summary, ex: o.ex });
    S().plans.push(p); save(); return p;
  }
  function remove(id) { S().plans = S().plans.filter(function (p) { return p.id !== id; }); save(); }
  /* one-step undo: a plan as text, and putting it back (into the same object, so everyone holding it sees the change) */
  function snapshot(plan) { return JSON.stringify(plan); }
  function restore(plan, snap) {
    var o = cleanPlan(JSON.parse(snap));
    Object.keys(plan).forEach(function (k) { delete plan[k]; });
    Object.keys(o).forEach(function (k) { plan[k] = o[k]; });
    save(); return plan;
  }

  /* ---------- time: the chain of stages ---------- */
  function dates(plan) {
    var d = GM.parse(plan.start) || GM.startOfToday(), out = [];
    plan.steps.forEach(function (s) { out.push({ from: GM.iso(d), to: GM.iso(GM.addDays(d, s.days - 1)) }); d = GM.addDays(d, s.days); });
    return out;
  }
  function totalDays(plan) { return plan.steps.reduce(function (a, s) { return a + s.days; }, 0); }
  function endDate(plan) { var n = totalDays(plan); return GM.iso(GM.addDays(GM.parse(plan.start) || GM.startOfToday(), Math.max(0, n - 1))); }
  function dayOf(plan, iso) { var d = GM.parse(iso); return d ? GM.nDays(GM.parse(plan.start) || GM.startOfToday(), d) : 0; }   // days after the start (0 = the first day)
  /* where a day falls on the road: a stage index with a fraction (3.5 = halfway through the fourth stage); before the start < 0, after the end > N */
  function pos(plan, iso) {
    var n = dayOf(plan, iso), a = 0;
    if (n < 0) return n / Math.max(1, plan.steps[0] ? plan.steps[0].days : 14);
    for (var i = 0; i < plan.steps.length; i++) { var dd = plan.steps[i].days; if (n < a + dd) return i + (n - a) / dd; a += dd; }
    return plan.steps.length + (n - a) / 14;
  }
  /* the stage you are really in: the first one not finished (a late plan is still where you are, not where the calendar says) */
  function hereIndex(plan) {
    for (var i = 0; i < plan.steps.length; i++) if (plan.steps[i].status !== 'done') return i;
    return plan.steps.length;
  }
  function nextOpen(plan, idx) {
    for (var i = idx + 1; i < plan.steps.length; i++) if (plan.steps[i].status !== 'done') return i;
    return hereIndex(plan);
  }
  /* the stage the calendar puts today in */
  function calendarIndex(plan) { var p = pos(plan, today()); return p < 0 ? 0 : Math.min(plan.steps.length, Math.floor(p)); }
  /* start counting from today: the first unfinished stage begins today, everything after follows */
  function reschedule(plan) {
    var k = hereIndex(plan), days = 0;
    for (var i = 0; i < k; i++) days += plan.steps[i].days;
    plan.start = GM.iso(GM.addDays(GM.startOfToday(), -days)); save(); return plan.start;
  }

  /* stretch or squeeze the durations so they add up to `total` days (never below a day each) */
  function fitDays(steps, total) {
    var n = steps.length; if (!n) return steps;
    total = Math.max(total, n);
    var sum = steps.reduce(function (a, s) { return a + s.days; }, 0); if (!sum) return steps;
    var k = total / sum, got = 0, rest = [];
    steps.forEach(function (s, i) { var raw = s.days * k, d = Math.max(1, Math.floor(raw)); s.days = d; got += d; rest.push({ i: i, f: raw - Math.floor(raw) }); });
    rest.sort(function (a, b) { return b.f - a.f; });
    for (var j = 0; got < total; j = (j + 1) % n) { steps[rest[j].i].days++; got++; }      // the largest remainders get the spare days
    for (var m = 0; got > total && m < 5000; m++) { var big = 0; for (var q = 1; q < n; q++) if (steps[q].days > steps[big].days) big = q; if (steps[big].days <= 1) break; steps[big].days--; got--; }
    return steps;
  }
  function fitToTarget(plan) {
    if (!plan.target) return false;
    var want = dayOf(plan, plan.target) + 1; if (want < plan.steps.length) return false;
    fitDays(plan.steps, want); save(); return true;
  }

  /* ---------- progress ---------- */
  function stageFill(plan, i) {
    var s = plan.steps[i]; if (!s) return 0;
    if (s.status === 'done') return 1;
    var n = s.tasks.length, d = n ? s.tasks.filter(function (x) { return x.done; }).length / n : 0;
    return Math.min(0.99, d);
  }
  function progress(plan) {
    var num = 0, den = 0;
    plan.steps.forEach(function (s, i) { num += stageFill(plan, i) * s.days; den += s.days; });
    return den ? num / den : 0;
  }
  function counts(plan) {
    var c = { done: 0, doing: 0, todo: 0 };
    plan.steps.forEach(function (s) { c[s.status]++; });
    return c;
  }
  function minutes(s) { return s.log.reduce(function (a, x) { return a + x.min; }, 0); }

  /* ---------- editing the outline ---------- */
  function indexOf(plan, id) { for (var i = 0; i < plan.steps.length; i++) if (plan.steps[i].id === id) return i; return -1; }
  function addStage(plan, at, init) {
    init = init || {};
    at = clamp(at == null ? plan.steps.length : at, 0, plan.steps.length);
    var near = plan.steps[at - 1] || plan.steps[at] || null;
    var s = cleanStage({ title: init.title || '', days: init.days || (near ? Math.min(near.days, 28) : 14), phase: init.phase != null ? init.phase : (near ? near.phase : ''), goal: init.goal, tasks: init.tasks, res: init.res, practice: init.practice });
    plan.steps.splice(at, 0, s); save(); return s;
  }
  function removeStage(plan, id) { var i = indexOf(plan, id); if (i < 0) return false; plan.steps.splice(i, 1); save(); return true; }
  /* one place up or down. At the edge of a phase the stage crosses into the neighbouring phase (it keeps its place in the order); inside a phase it swaps with its neighbour */
  function nudge(plan, id, dir) {
    var i = indexOf(plan, id), j = i + dir; if (i < 0 || j < 0 || j >= plan.steps.length) return false;
    var a = plan.steps[i], b = plan.steps[j];
    if (a.phase !== b.phase) a.phase = b.phase; else { plan.steps[i] = b; plan.steps[j] = a; }
    save(); return true;
  }
  function moveStage(plan, id, to) {
    var i = indexOf(plan, id); if (i < 0) return false;
    to = clamp(to, 0, plan.steps.length - 1); if (to === i) return false;
    var a = plan.steps.splice(i, 1)[0];
    plan.steps.splice(to, 0, a);
    var nb = plan.steps[to - 1] || plan.steps[to + 1]; if (nb) a.phase = (plan.steps[to - 1] ? plan.steps[to - 1].phase : nb.phase);
    save(); return true;
  }
  function dupStage(plan, id) {
    var i = indexOf(plan, id); if (i < 0) return null;
    var o = JSON.parse(JSON.stringify(plan.steps[i]));
    o.id = uid('s'); o.status = 'todo'; o.doneOn = ''; o.notes = ''; o.results = []; o.log = [];
    var copies = new Map();
    o.res.forEach(function (x) { var original = x.id; x.id = uid('r'); copies.set(original, x.id); });
    o.tasks.forEach(function (x) {
      x.id = uid('t'); x.done = false;
      if (x.resIds) x.resIds = x.resIds.map(function (id) { return copies.get(id); });
    });
    o.practice.forEach(function (x) { x.id = uid('q'); x.a = ''; x.fb = ''; x.model = ''; x.v = ''; });
    var s = cleanStage(o); plan.steps.splice(i + 1, 0, s); save(); return s;
  }
  /* put several stages in place of one (splitting a stage). Together they last as long as the one they replace; they keep its phase and, for the first, its status */
  function replaceStage(plan, id, parts) {
    var i = indexOf(plan, id); if (i < 0 || !parts.length) return false;
    var old = plan.steps[i], total = old.days;
    var ps = parts.map(function (p) { return cleanStage({ title: p.title, goal: p.goal, days: p.days || 1, phase: old.phase, models: old.models }); });          // the way of working carries on into each part
    if (ps.length > total) total = ps.length;
    fitDays(ps, total);
    plan.steps.splice.apply(plan.steps, [i, 1].concat(ps)); save(); return ps;
  }
  function setStatus(plan, id, status) {
    var s = plan.steps[indexOf(plan, id)]; if (!s || STATUS.indexOf(status) < 0) return false;
    s.status = status; s.doneOn = status === 'done' ? today() : ''; save(); return true;
  }
  /* phases: runs of neighbouring stages with the same (non-empty) name */
  function phases(plan) {
    var out = [];
    plan.steps.forEach(function (s, i) {
      var last = out[out.length - 1];
      if (last && last.name === s.phase) { last.to = i; last.n++; } else out.push({ name: s.phase, from: i, to: i, n: 1 });
    });
    return out;
  }
  function renamePhase(plan, from, to, name) { name = line(name, 60); for (var i = from; i <= to && i < plan.steps.length; i++) plan.steps[i].phase = name; save(); }
  /* a new phase begins at stage i: it and the rest of its old phase take the name */
  function startPhaseAt(plan, i, name) {
    name = line(name, 60); var old = plan.steps[i] && plan.steps[i].phase; if (!plan.steps[i]) return false;
    for (var k = i; k < plan.steps.length && plan.steps[k].phase === old; k++) plan.steps[k].phase = name;
    save(); return true;
  }

  /* ---------- an outline from the AI, or typed in ---------- */
  /* outline: { summary, stages: [{ phase, title, goal, days }] }.  opts.fit: make the durations add up to this many days */
  function applyOutline(plan, outline, opts) {
    opts = opts || {};
    var steps = arr(outline && outline.stages).slice(0, 300).map(function (x) { x = x || {}; return cleanStage({ phase: x.phase, title: x.title, goal: x.goal, days: x.days }); }).filter(function (s) { return s.title; });
    if (!steps.length) return false;
    if (opts.fit) fitDays(steps, opts.fit);
    plan.steps = steps; if (outline.summary) plan.summary = str(outline.summary, 400);
    save(); return true;
  }
  /* Merge a PlanAI.draft result into one stage. The caller saves after the merge. */
  function applyDraft(s, r) {
    if (r.goal && !s.goal.trim()) s.goal = r.goal;
    var tasks = new Map(s.tasks.map(function (x) { return [x.t.toLowerCase(), x]; }));
    (r.tasks || []).forEach(function (x) {
      if (tasks.has(x.toLowerCase())) return;
      var task = { id: uid('t'), t: x, done: false };
      s.tasks.push(task); tasks.set(x.toLowerCase(), task);
    });
    var resources = new Map(s.res.map(function (x) { return [x.title.toLowerCase(), x]; }));
    (r.res || []).forEach(function (x) {
      if (resources.has(x.title.toLowerCase())) return;
      var resource = { id: uid('r'), kind: x.kind, title: x.title, note: x.note, url: '', q: x.q };
      s.res.push(resource); resources.set(x.title.toLowerCase(), resource);
    });
    // Resolve draft positions after deduplication. Never overwrite a learner's choices.
    var links = new Map();
    (r.links || []).forEach(function (pair) {
      var task = typeof pair[0] === 'string' ? tasks.get(pair[0].toLowerCase()) : pair[0];
      var res = pair[1].id ? pair[1] : resources.get(pair[1].title.toLowerCase());
      if (s.tasks.indexOf(task) < 0 || s.res.indexOf(res) < 0 || task.resIds) return;
      var ids = links.get(task) || [];
      if (ids.length < 2 && ids.indexOf(res.id) < 0) ids.push(res.id);
      links.set(task, ids);
    });
    links.forEach(function (ids, task) { task.resIds = ids; });
    var seen = new Set(s.practice.map(function (x) { return x.q.slice(0, 60).toLowerCase(); }));
    (r.practice || []).forEach(function (x) {
      var key = x.q.slice(0, 60).toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      s.practice.push({ id: uid('q'), q: x.q, hint: x.hint, a: '', fb: '', model: '', v: '' });
    });
  }
  /* A typed or pasted outline: "# Phase" (or "Phase name:") lines name phases, other lines are stages, an indented line under a stage is its goal,
   * and "(14d)", "(2 weeks)", "（3个月）" at the end of a line sets how long it takes. Stages without a length share what is left of opts.total evenly. */
  var UNIT = { d: 1, day: 1, days: 1, '天': 1, '日': 1, w: 7, wk: 7, week: 7, weeks: 7, '周': 7, '星期': 7, m: 30, mo: 30, month: 30, months: 30, '个月': 30, '月': 30 };
  var LEN = /\s*[（(\[【]\s*(\d+(?:\.\d+)?)\s*(d|days?|w|wk|weeks?|mo|months?|m|天|日|周|星期|个月|月)\s*[）)\]】]\s*$/i;
  function parseOutlineText(text, opts) {
    opts = opts || {};
    var stages = [], phase = '', lastStage = null;
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      if (!raw.trim()) return;
      var indented = /^[ \t]{2,}|^\t/.test(raw), s = raw.trim();
      var head = /^#+\s*(.+)$/.exec(s) || /^(.{1,60}?)[:：]$/.exec(s);
      if (head && !indented) { phase = line(head[1].replace(/[#*]+/g, '').replace(/\s*[:：]\s*$/, ''), 60); lastStage = null; return; }
      s = s.replace(/^([-*•·▪◦►]|\d+[.)、．]|\(\d+\)|[（(]?[一二三四五六七八九十]+[）).、])\s*/, '');
      if (!s) return;
      if (indented && lastStage) { lastStage.goal = line((lastStage.goal ? lastStage.goal + '; ' : '') + s, 500); return; }
      var days = 0, m = LEN.exec(s);
      if (m) { days = Math.max(1, Math.round(parseFloat(m[1]) * (UNIT[m[2].toLowerCase()] || 1))); s = s.slice(0, m.index); }
      s = line(s, 120); if (!s) return;
      lastStage = { phase: phase, title: s, goal: '', days: days };
      stages.push(lastStage);
    });
    var fixed = stages.filter(function (x) { return x.days; }), free = stages.filter(function (x) { return !x.days; });
    if (free.length) {
      var used = fixed.reduce(function (a, x) { return a + x.days; }, 0), each = opts.total ? Math.max(1, Math.round((opts.total - used) / free.length)) : 14;
      free.forEach(function (x) { x.days = each; });
    }
    return { stages: stages.slice(0, 300), fixed: fixed.length };
  }

  /* ---------- sharing an outline: what a predecessor worked out, without anyone's notes or answers ---------- */
  function exportPlan(plan, full) {
    var o = JSON.parse(JSON.stringify(plan));
    var out = { app: 'twelve-faces', kind: 'plan', v: 1, plan: { title: o.title, hours: o.hours, level: o.level, note: o.note, summary: o.summary, hue: o.hue, models: o.models, steps: o.steps.map(function (s) {
      var r = { title: s.title, phase: s.phase, days: s.days, goal: s.goal, tasks: s.tasks.map(function (x) { return { t: x.t, done: full ? x.done : false, resIds: x.resIds }; }),
        res: s.res.map(function (x) { return { id: x.id, kind: x.kind, title: x.title, note: x.note, url: x.url, q: x.q }; }), practice: s.practice.map(function (x) { return full ? { q: x.q, hint: x.hint, a: x.a, fb: x.fb, model: x.model, v: x.v } : { q: x.q, hint: x.hint }; }) };
      r.models = s.models;
      if (full) { r.status = s.status; r.doneOn = s.doneOn; r.notes = s.notes; r.results = s.results; r.log = s.log; }
      return r;
    }) } };
    if (full) { out.plan.start = plan.start; out.plan.target = plan.target; out.plan.created = plan.created; out.plan.face = plan.face; out.full = true; }
    return JSON.stringify(out, null, 1);
  }
  /* text (JSON from exportPlan, or an outline typed line by line) -> a new plan, saved; null when there is nothing in it */
  function importPlan(text, opts) {
    opts = opts || {};
    var o = null; text = String(text || '').trim(); if (!text) return null;
    if (text.charAt(0) === '{') { try { o = JSON.parse(text); } catch (e) { o = null; } }
    if (o && o.kind === 'plan' && o.plan && Array.isArray(o.plan.steps)) {
      var src = o.plan, p = cleanPlan({ title: src.title, hours: src.hours, level: src.level, note: src.note, summary: src.summary, hue: src.hue, models: src.models, steps: src.steps });
      if (o.full) { p.start = isoOk(src.start) ? src.start : today(); p.target = isoOk(src.target) ? src.target : ''; p.face = line(src.face, 60); }
      else p.start = today();
      if (!p.steps.length) return null;
      p.id = uid('p'); p.created = today(); p.hue = src.hue != null ? p.hue : HUES[S().plans.length % HUES.length];
      S().plans.push(p); save(); return p;
    }
    var parsed = parseOutlineText(text, opts);
    if (!parsed.stages.length) return null;
    var q = create({ title: opts.title || '', hours: opts.hours, steps: parsed.stages.map(function (x) { return cleanStage(x); }) });
    if (!parsed.fixed && opts.total) { fitDays(q.steps, opts.total); save(); }      // no lengths typed: spread the stages over the time given
    return q;
  }

  /* ---------- from the "Beyond today" road: each of its stages becomes a stage here (a copy; the two are not linked) ---------- */
  function fromGoal(g) {
    var steps = arr(g.stages).map(function (s) {
      var a = GM.parse(s.from), b = GM.parse(s.to), n = a && b ? Math.max(1, GM.nDays(a, b) + 1) : 14;
      return { title: s.label, days: n, tasks: arr(s.tasks).map(function (x) { return { t: x.t, done: !!x.done }; }), status: arr(s.tasks).length && s.tasks.every(function (x) { return x.done; }) ? 'done' : 'todo' };
    });
    var p = create({ title: g.title, sourceGoalId: g.id, start: isoOk(g.created) && arr(g.stages)[0] && isoOk(g.stages[0].from) ? g.stages[0].from : today(), target: g.date, hours: g.hours, level: g.level, hue: g.hue, face: g.face, summary: g.summary, steps: steps });
    return p;
  }

  /* ---------- Offline sample paths. Building a preview never changes the learner's plans. ---------- */
  var EX = [   // [phase, days]  (the titles and goals come from the language pack: pl.ex.s<n> and pl.ex.g<n>)
    [0, 10], [0, 14], [0, 14], [0, 14], [0, 21], [0, 14],
    [1, 21], [1, 21], [1, 28], [1, 28], [1, 21], [1, 28], [1, 28],
    [2, 35], [2, 35], [2, 35], [2, 42], [2, 42], [2, 35],
    [3, 42], [3, 56], [3, 56], [3, 49],
    [4, 56], [4, 56], [4, 70], [4, 70],
    [5, 84], [5, 98], [5, 112], [5, 105], [5, 120]
  ];
  function firstLesson(stage, tasks, res, practice) {
    applyDraft(stage, { tasks: tasks, res: res,
      links: [[tasks[0], res[0]], [tasks[0], res[1]], [tasks[1], res[0]], [tasks[2], res[1]]],
      practice: [{ q: practice[0], hint: practice[1] }] });
  }
  function examplePlan(start, key) {
    if (key === 'hardware' || key === 'ski') {
      var spec = t('pl.ex.' + key), ski = key === 'ski', outline = [];
      spec.phases.forEach(function (phase) {
        phase[1].forEach(function (title) { outline.push({ phase: phase[0], title: title, days: ski ? 3 : 10 }); });
      });
      var sample = cleanPlan({ title: spec.title, start: start || today(), hours: ski ? 4 : 8, hue: ski ? 155 : 35,
        summary: spec.summary, ex: true, steps: outline });
      sample.target = endDate(sample);
      sample.steps[0].goal = spec.goal;
      firstLesson(sample.steps[0], spec.tasks, spec.resources.map(function (r) {
        return { kind: r[0], title: r[1], note: r[2], q: r[1] };
      }), spec.practice);
      return sample;
    }
    var steps = EX.map(function (e, i) { return { phase: t('pl.ex.p' + e[0]), days: e[1], title: t('pl.ex.s' + (i + 1)), goal: t('pl.ex.g' + (i + 1)) }; });
    steps.splice(11, 0, { phase: t('pl.ex.p1'), days: 14, title: t('pl.ex.s33'), goal: t('pl.ex.g33') });
    steps.splice(14, 0, { phase: t('pl.ex.p1'), days: 14, title: t('pl.ex.s34'), goal: t('pl.ex.g34') });
    fitDays(steps, 4 * 365);
    var p = cleanPlan({ title: t('pl.ex.title'), start: start || today(), hours: 8, level: t('pl.ex.level'), hue: 218, summary: t('pl.ex.summary'), ex: true, steps: steps });
    p.target = endDate(p);
    var first = p.steps[0];
    var book = { kind: 'book', title: t('pl.ex.book'), note: t('pl.ex.chapter'), q: t('pl.ex.book') };
    var video = { kind: 'video', title: t('pl.ex.video'), note: t('pl.ex.lesson'), q: t('pl.ex.video') };
    var tasks = [t('pl.ex.start'), t('pl.ex.change'), t('pl.ex.run')];
    firstLesson(first, tasks, [book, video], [t('pl.ex.try'), t('pl.ex.hint')]);
    var chapters = { kind: 'book', title: t('pl.ex.r1'), note: t('pl.ex.r1n'), q: t('pl.ex.r1') };
    var lectures = { kind: 'video', title: t('pl.ex.r2'), note: t('pl.ex.r2n'), q: t('pl.ex.r2') };
    var files = [1, 2, 3, 4, 5].map(function (i) { return t('pl.ex.t' + i); });
    applyDraft(p.steps[3], { tasks: files, res: [chapters, lectures],
      links: [[files[0], chapters], [files[1], lectures], [files[2], chapters], [files[2], lectures], [files[3], chapters]],
      practice: [{ q: t('pl.ex.q1'), hint: t('pl.ex.q1h') }, { q: t('pl.ex.q2'), hint: t('pl.ex.q2h') }] });
    return p;
  }

  global.PlanData = {
    KEY: KEY, KINDS: KINDS, HUES: HUES, load: load, save: save, list: list, get: get, create: create, remove: remove, snapshot: snapshot, restore: restore,
    uid: uid, today: today, url: url, cleanStage: cleanStage, cleanPlan: cleanPlan, cleanModel: cleanModel, cleanModels: cleanModels, lastError: function () { return lastError; },
    dates: dates, totalDays: totalDays, endDate: endDate, dayOf: dayOf, pos: pos, hereIndex: hereIndex, calendarIndex: calendarIndex, reschedule: reschedule, fitDays: fitDays, fitToTarget: fitToTarget,
    stageFill: stageFill, progress: progress, counts: counts, minutes: minutes, nextOpen: nextOpen,
    indexOf: indexOf, addStage: addStage, removeStage: removeStage, nudge: nudge, moveStage: moveStage, dupStage: dupStage, replaceStage: replaceStage, setStatus: setStatus,
    phases: phases, renamePhase: renamePhase, startPhaseAt: startPhaseAt,
    applyOutline: applyOutline, applyDraft: applyDraft, parseOutlineText: parseOutlineText, exportPlan: exportPlan, importPlan: importPlan, fromGoal: fromGoal, examplePlan: examplePlan
  };
})(typeof window !== 'undefined' ? window : globalThis);
