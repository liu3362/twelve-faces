/* The catalogue and maker share one route for opening a preset. Install it
 * before the focus view reads PROFILES.current() or restores a face. */
window.StudyShelf = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const url = new URL(location.href);
  const params = url.searchParams;
  const presetById = id => getPresetById(id) || getJobPresetById(id);
  const selected = presetById(params.get('preset'));
  let filter = 'all', jobs, catalogueTrack;
  let startKey;

  // Upgrade saved two-part titles in place so their face keys and study history stay linked.
  for (const die of PROFILES.all()) {
    if (typeof die.presetId !== 'string') continue;
    const preset = getPresetById(die.presetId);
    if (!preset?.subProgram || die.label !== preset.shortSchool + ' · ' + preset.major) continue;
    die.label = preset.displayTitle;
    if (die.meta) die.meta.dept = preset.subProgram;
    PROFILES.addSet(die);
  }

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function toast(key, preset) {
    const box = $('lib-toast');
    box.textContent = t(key, {name:preset.displayTitle});
    box.hidden = false;
    setTimeout(() => { box.hidden = true; }, 2600);
  }
  function courseTag(course) {
    return t(course.practiceTask ? 'job.first' : 'lib.first', {n:course.order}) + ' · ' + course.stage;
  }
  function items(preset, track) {
    if (!preset.skills) return preset.courses;
    return preset.skills.map(({starterTask,...skill}) => {
      if (track === 'starter') skill.practiceTask = starterTask;
      return skill;
    });
  }
  function activate(preset) {
    let die = PROFILES.all().find(d => d.presetId === preset.id);
    const added = !die;
    const job = preset.presetType === 'job';
    const track = params.get('track') === 'starter' ? 'starter' : 'pro';
    const rows = items(preset,track);
    if (!die) {
      const meta = job ? {kind:'job', job:preset.title, track, source:'preset'} :
        {kind:'major', school:preset.school, dept:preset.subProgram || preset.department,
        major:preset.major, year:t('lib.selfYear'), self:true, source:'preset'};
      const faces = rows.map(c => ({
        name:c.shortName, cap:String(c.order),
        tag:courseTag(c), focus:c.name + ' · ' + c.summary, todo:c.practiceTask || c.summary
      }));
      die = PROFILES.build({base:job ? 'work' : 'college', label:preset.displayTitle, meta}, {faces});
      die.presetId = preset.id;
    }
    if (added || (job && die.meta.track !== track)) {
      // Switching experience levels changes the exercise, never the face key or notes.
      if (job) die.meta.track = track;
      die.faces.forEach((face, i) => {
        if (job) {
          face.skill = rows[i];
          face.todo = t('cs.todo',{todo:rows[i].practiceTask});
        } else face.course = rows[i];
      });
      PROFILES.addSet(die);
    }
    PROFILES.setProfile(die.id);
    if (PROFILES.currentId() !== die.id) {
      toast('lib.storage', preset);
      return false;
    }
    // A course picked in the preview takes precedence only for this visit.
    const order = Number(params.get('course'));
    startKey = die.faces.find(face => (face.skill || face.course)?.order === order)?.key;
    params.delete('course');
    params.delete('track');
    params.delete('preset');
    params.delete('maker');
    const fromShelf = params.get('from') === 'shelf';
    if (fromShelf) params.delete('from');
    params.set('focus','1');
    url.hash = '';
    history.replaceState(null, '', url);
    toast(fromShelf && added ? 'lib.moved' : 'lib.opened', preset);
    return true;
  }
  // Select a desk only on entry to focus. Browsing a shelf must not switch the timer.
  const resume = params.get('desk');
  if (!selected && params.get('focus') === '1' && (resume === 'job' || resume === 'major')) {
    const target = PROFILES.lastDesk(resume)?.id || (resume === 'job' ? 'work' : 'college');
    PROFILES.setProfile(target);
    if (PROFILES.currentId() !== target) {
      params.delete('focus');
      params.set('kind',resume);
      toast('lib.storage');
    }
    // A later reload (e.g. switching dice in Settings) must honour the new choice.
    params.delete('desk');
    history.replaceState(null, '', url);
  }
  const active = selected ? !activate(selected) :
    params.get('focus') !== '1' && !/^#(study$|future(?:\/|$))/.test(location.hash);
  const jobDesk = !active && PROFILES.deskKind(PROFILES.get(PROFILES.currentId())) === 'job';
  if (jobDesk) $('lib-new').href = 'study.html?maker=1&kind=job';

  function presetLink(preset, order, track) {
    return 'study.html?preset=' + encodeURIComponent(preset.id) + '&from=shelf' +
      (preset.skills && track === 'starter' ? '&track=starter' : '') +
      (Number.isInteger(order) ? '&course=' + order : '');
  }
  function open(preset, order, track) {
    const target = presetLink(preset, order, track);
    if (active) location.assign(target);
    else window.switchDie(null, target); // let the running timer confirm first
  }
  function externalLink(label, url) {
    const link = element('a', label + ' ↗');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  const doubanBooks = 'https://search.douban.com/book/subject_search';
  let doubanReachable;
  function preferDouban(link, title) {
    // Check connectivity once per page, without sending the book title or cookies.
    // WorldCat remains clickable while the check is pending or if it fails.
    doubanReachable ??= fetch(doubanBooks, {
      method:'HEAD', mode:'no-cors', credentials:'omit', referrerPolicy:'no-referrer',
      signal:window.AbortSignal?.timeout?.(2500)
    }).then(() => true, () => false);
    doubanReachable.then(available => {
      if (!available) return;
      link.href = doubanBooks + '?search_text=' + encodeURIComponent(title);
      link.title = t('lib.douban');
    });
  }
  function textbookLinks(textbook) {
    const list = document.createDocumentFragment();
    // Some courses recommend two separately searchable books, with authors on either side.
    for (const entry of textbook.split(/\s+\/\s+/)) {
      const match = entry.match(/《([^》]+)》/);
      const title = (match?.[1] || entry).trim();
      const author = match ? entry.replace(match[0], '').trim().replace(/\s+等$/, '') : '';
      const query = [title, author].filter(Boolean).join(' ');
      const link = externalLink(t('lib.book') + ' · ' + entry,
        'https://search.worldcat.org/search?q=' + encodeURIComponent(query));
      link.title = 'WorldCat';
      if (/[\u3400-\u9fff]/.test(title)) preferDouban(link, title);
      list.append(link);
    }
    return list;
  }
  function resource(course, type) {
    if (type === 'book') return textbookLinks(course.textbook);
    const query = course.openCourseQuery;
    const prefix = query.startsWith('B站 ') ? 'https://search.bilibili.com/all?keyword=' :
      query.startsWith('中国大学MOOC ') ? 'https://www.icourse163.org/search.htm?search=' :
      query.startsWith('MIT OCW ') ? 'https://ocw.mit.edu/search/?q=' :
      'https://www.bing.com/search?q=';
    const term = query.replace(/^(B站|中国大学MOOC|MIT OCW) /,'');
    return externalLink(t('lib.class') + ' · ' + query, prefix + encodeURIComponent(term));
  }
  function skillResources(skill) {
    const task = element('p',skill.practiceTask);
    const tools = element('p',skill.tools);
    task.prepend(element('b',t('job.books')));
    tools.prepend(element('b',t('job.courses')));
    const block = element('div','','skill-resources');
    block.append(task,tools,externalLink(t('job.tutorial'),
      'https://search.bilibili.com/all?keyword=' + encodeURIComponent(skill.openCourseQuery)));
    return block;
  }
  function guide(face, title) {
    const box = $('course-guide'), course = face.skill || face.course;
    box.hidden = !course;
    if (!course && !jobDesk) return;
    const back = element('button', '← ' + t(jobDesk ? 'job.back' : 'lib.back'));
    back.type = 'button';
    back.onclick = () => window.switchDie(null, jobDesk ? 'study.html?kind=job' : 'study.html');
    if (!course) {
      $('spTag').replaceChildren(title + ' · ' + face.tag + '　',back);
      return;
    }
    $('spName').textContent = face.defaultName ? face.name : course.name;
    const tag = face.skill ? courseTag(course) : t('lib.first',{n:course.order});
    $('spTag').replaceChildren(title + ' · ' + tag + '　',back);
    box.replaceChildren(element('p', (face.defaultName ? course.name + ' · ' : '') + course.summary));
    if (face.skill) box.append(skillResources(course));
    else box.append(resource(course, 'book'), resource(course, 'class'));
  }

  // Render the small crystals once. Use the hue of each programme's theme colour.
  function crystal(canvas, hex = '#1B8A61') {
    const [r,g,b] = hex.match(/\w\w/g).map(x => parseInt(x,16));
    const hue = (360 + Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b)*180/Math.PI)%360;
    const ctx = canvas.getContext('2d'), size = canvas.width;
    ctx.clearRect(0,0,size,size);
    Dodeca.paint(ctx, {x:size/2, y:size/2, r:size*.42, style:'B', spin:.22, tilt:.43, lit:12,
      hue, sat:74, lum:68, light:true, gloss:.52, dwell:0});
  }
  function render() {
    const dice = PROFILES.all();
    const featured = !$('maker').hidden;
    const kind = featured ? document.querySelector('[name=mkKind]:checked').value : jobs ? 'job' : 'major';
    const current = PROFILES.lastDesk(kind,dice);
    const focusLink = 'study.html?focus=1&desk=' + kind;
    $('mk-resume').hidden = !featured || !current;
    if (featured) {
      const last = current && PROFILES.lastFace(current);
      $('mk-current').textContent = [current?.label,last?.skill?.name || last?.course?.name || last?.name].filter(Boolean).join(' · ');
      $('mk-resume').title = $('mk-current').textContent;
      $('mk-resume').href = focusLink;
      PresetMaker.updateEntry(dice);
      return;
    }
    const enterDesk = document.querySelector('.lib-continue');
    enterDesk.href = focusLink;
    enterDesk.textContent = t(current ? 'lib.continue' : 'lib.enter');
    const saved = new Map(dice.map(d => [d.presetId,d]));
    const p = presetById(current?.presetId);
    $('desk-name').textContent = !current ? t(jobs ? 'job.empty' : 'lib.empty') :
      p?.skills ? p.displayTitle + ' · ' + t(current.meta.track === 'starter' ? 'job.starter' : 'job.pro') :
      p ? t('lib.deskTitle', {name:p.displayTitle}) : current.label;
    crystal($('desk-icon'),p?.themeColor);
    const grid = $('lib-grid');
    grid.replaceChildren();
    const labels = t('job.categories',{n:JOB_PRESETS.length});
    for (const preset of jobs ? JOB_PRESETS : UNIVERSITY_PRESETS) {
      if (filter !== 'all' && preset.category !== filter) continue;
      const exists = saved.has(preset.id);
      const track = catalogueTrack || saved.get(preset.id)?.meta?.track || 'pro';
      const card = element('article', '', 'lib-card' + (exists ? ' saved' : ''));
      card.style.setProperty('--tint',preset.themeColor);
      const top = element('div','','lib-row');
      top.append(shelfIllustration(preset.id));
      if (jobs) {
        const i = JOB_PRESET_CATEGORIES.findIndex(c => c.id === preset.category);
        top.append(element('span',labels[i],'lib-category'));
        if (exists) top.append(element('span',t('job.saved'),'lib-speed'));
      } else top.append(element('span', t('lib.instant'), 'lib-speed'));
      const title = element('div','','lib-title');
      const heading = element('h2',preset.displayTitle);
      heading.title = preset.displayTitle;
      const courses = element('button',t(jobs ? 'job.count' : 'lib.count') + ' ›');
      courses.type = 'button';
      courses.setAttribute('aria-label', preset.displayTitle + ' · ' + t(jobs ? 'job.order' : 'lib.order'));
      courses.setAttribute('aria-haspopup','dialog');
      courses.onclick = () => PresetMaker.preview(preset,track);
      title.append(heading,courses);
      const preview = element('p',(preset.previewSkills || preset.previewCourses).join(' · '));
      preview.title = preview.textContent;
      const enter = element('a',t(exists ? (jobs ? 'job.resume' : 'lib.added') : 'lib.add'), 'lib-enter');
      enter.href = presetLink(preset,undefined,track);
      enter.setAttribute('aria-label', preset.displayTitle + ' · ' + enter.textContent);
      card.append(top,title,preview,enter);
      grid.append(card);
    }
  }
  if (active) {
    document.body.classList.add('library-open');
    $('library').hidden = false;
    crystal($('lib-icon'));
    window.switchLang = lang => { I18N.setLang(lang); location.reload(); };
    window.switchDie = pid => { PROFILES.setProfile(pid); location.assign('study.html?focus=1'); };
    $('lib-theme').onclick = Theme.toggle;
    $('lib-settings').onclick = () => window.openSettings();
    const filters = $('lib-filters');
    function selectFilter(id) {
      filter = id;
      for (const button of filters.children) button.setAttribute('aria-pressed',String(button.value === id));
    }
    function configureCatalogue(isJob) {
      const suffix = isJob ? '&kind=job' + (catalogueTrack ? '&track=' + catalogueTrack : '') : '';
      const featured = 'study.html?maker=1' + suffix;
      const custom = 'study.html?maker=custom' + suffix;
      $('lib-back').href = featured;
      $('lib-new').href = featured;
      $('lib-custom').href = custom;
      if (isJob === jobs) return;
      jobs = isJob;
      const key = jobs ? 'job.' : 'lib.';
      $('lib-list').classList.toggle('job-shelf',jobs);
      for (const name of ['title','custom']) $('lib-' + name).textContent = t(key + name);
      document.querySelector('.lib-heading p').textContent = t(key + 'subtitle');
      document.querySelector('#lib-list footer small').textContent = t(key + 'disclaimer');
      filters.setAttribute('aria-label',t(key + 'filter'));
      const names = t(key + 'categories',{n:jobs ? JOB_PRESETS.length : UNIVERSITY_PRESETS.length});
      filters.replaceChildren();
      (jobs ? JOB_PRESET_CATEGORIES : PRESET_CATEGORIES).forEach(({id},i) => {
        const button = element('button',names[i]);
        button.type = 'button';
        button.value = id;
        button.onclick = () => { selectFilter(id); render(); };
        filters.append(button);
      });
      selectFilter('all');
    }
    // The featured page and the catalogue have distinct URLs. Keep the form
    // and the crystal mounted while browsing so Back restores the same draft.
    let initialized = false;
    function showPage() {
      const page = new URLSearchParams(location.search);
      const mode = page.get('maker');
      const job = page.get('kind') === 'job';
      const featured = mode !== null;
      $('maker').hidden = $('lib-home').hidden = !featured;
      $('lib-list').hidden = $('lib-back').hidden = featured;
      document.title = t(featured ? 'mk.title' : job ? 'job.title' : 'lib.title') + ' · ' + t('app.name');
      if (!featured) {
        catalogueTrack = ['pro','starter'].includes(page.get('track')) ? page.get('track') : null;
        configureCatalogue(job);
      }
      if (featured && !initialized) {
        initialized = true;
        PresetMaker.reset(mode === 'custom',job,page.get('track'));
        if (mode === 'custom') $(job ? 'mkJobIn' : 'mkSchool').focus();
      }
      render();
    }
    function plainClick(e) {
      return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    }
    $('mkAll').onclick = e => {
      if (!plainClick(e)) return;
      e.preventDefault();
      history.pushState({fromMaker:true}, '', $('mkAll').href);
      selectFilter('all');
      showPage();
      window.scrollTo(0,0);
      $('lib-title').focus({preventScroll:true});
    };
    $('lib-back').onclick = e => {
      if (!history.state?.fromMaker || !plainClick(e)) return;
      e.preventDefault();
      history.back();
    };
    window.addEventListener('DOMContentLoaded',showPage);
    $('mkForm').addEventListener('change',e => {
      if (e.target.name === 'mkKind') render();
    });
    window.addEventListener('popstate',() => {
      if ($('mkGuide').open) $('mkGuide').close();
      showPage();
      ($('maker').hidden ? $('lib-title') : $('mkAll')).focus({preventScroll:true});
    });
    $('settings').addEventListener('close',render);
    window.addEventListener('pageshow',e => { if (e.persisted) render(); });
    window.addEventListener('storage',e => { if (['tf-profile','tf-sets','ds-last','tf-desk:major','tf-desk:job',null].includes(e.key)) render(); });
  }
  return {active, startKey, open, items, resource, skillResources, guide, courseTag};
})();
