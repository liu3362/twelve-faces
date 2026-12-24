/* The catalogue and maker share one route for opening a preset. Install it
 * before the focus view reads PROFILES.current() or restores a face. */
window.StudyShelf = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const url = new URL(location.href);
  const params = url.searchParams;
  const selected = getPresetById(params.get('preset'));
  let filter = 'all';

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
  function activate(preset) {
    let die = PROFILES.all().find(d => d.presetId === preset.id);
    const added = !die;
    if (!die) {
      const meta = {kind:'major', school:preset.school, dept:preset.subProgram || preset.department,
        major:preset.major, year:t('lib.selfYear'), self:true, source:'preset'};
      const faces = preset.courses.map(c => ({
        name:c.shortName, cap:String(c.order),
        tag:t('lib.first', {n:c.order}) + ' · ' + c.stage, focus:c.name + ' · ' + c.summary, todo:c.summary
      }));
      die = PROFILES.build({base:'college', label:preset.displayTitle, meta}, {faces});
      die.presetId = preset.id;
      // Keep the full course names separate from short, user-editable face labels.
      die.faces.forEach((face, i) => { face.course = preset.courses[i]; });
      PROFILES.addSet(die);
    }
    PROFILES.setProfile(die.id);
    if (PROFILES.currentId() !== die.id) {
      toast('lib.storage', preset);
      return false;
    }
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
  const active = selected ? !activate(selected) :
    params.get('focus') !== '1' && !/^#(study$|future(?:\/|$))/.test(location.hash);

  function presetLink(preset) {
    return 'study.html?preset=' + encodeURIComponent(preset.id) + '&from=shelf';
  }
  function open(preset) {
    const target = presetLink(preset);
    if (active) location.assign(target);
    else window.switchDie(null, target); // let the running timer confirm first
  }
  function resource(course, type) {
    const book = type === 'book';
    const query = book ? course.textbook : course.openCourseQuery;
    const link = element('a', (book ? t('lib.book') : t('lib.class')) + ' · ' + query + ' ↗');
    const prefix = book ? 'https://search.douban.com/book/subject_search?search_text=' :
      query.startsWith('B站 ') ? 'https://search.bilibili.com/all?keyword=' :
      query.startsWith('中国大学MOOC ') ? 'https://www.icourse163.org/search.htm?search=' :
      query.startsWith('MIT OCW ') ? 'https://ocw.mit.edu/search/?q=' :
      'https://www.bing.com/search?q=';
    const term = book ? (query.match(/《([^》]+)》/)?.[1] || query) : query.replace(/^(B站|中国大学MOOC|MIT OCW) /,'');
    link.href = prefix + encodeURIComponent(term);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function guide(face, title) {
    const box = $('course-guide'), course = face.course;
    box.hidden = !course;
    if (!course) return;
    $('spName').textContent = face.defaultName ? face.name : course.name;
    const back = element('button', '← ' + t('lib.back'));
    back.type = 'button';
    back.onclick = () => window.switchDie(null, 'study.html');
    $('spTag').replaceChildren(title + ' · ' + t('lib.first',{n:course.order}) + '　',back);
    box.replaceChildren(element('p', (face.defaultName ? course.name + ' · ' : '') + course.summary),
      resource(course, 'book'), resource(course, 'class'));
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
    const saved = new Set(dice.map(d => d.presetId));
    const currentId = PROFILES.currentId();
    const current = dice.find(d => d.id === currentId);
    const p = getPresetById(current?.presetId);
    let hasDesk = dice.length > PROFILES.list.length;
    try { hasDesk ||= !!(localStorage.getItem('tf-profile') || localStorage.getItem('ds-last')); } catch (e) {}
    $('desk-name').textContent = !hasDesk ? t('lib.empty') :
      p ? t('lib.deskTitle', {name:p.displayTitle}) : current.label;
    crystal($('desk-icon'),p?.themeColor);
    const grid = $('lib-grid');
    grid.replaceChildren();
    for (const preset of UNIVERSITY_PRESETS) {
      if (filter !== 'all' && preset.category !== filter) continue;
      const exists = saved.has(preset.id);
      const card = element('a', '', 'lib-card' + (exists ? ' saved' : ''));
      card.href = presetLink(preset);
      card.style.setProperty('--tint',preset.themeColor);
      const top = element('div','','lib-row');
      top.append(shelfIllustration(preset.id),element('span', t('lib.instant'), 'lib-speed'));
      const title = element('div','','lib-title');
      const heading = element('h2',preset.displayTitle);
      heading.title = preset.displayTitle;
      title.append(heading,element('small',t('lib.count')));
      const preview = element('p',preset.previewCourses.join(' · '));
      preview.title = preview.textContent;
      card.append(top,title,preview,element('strong',t(exists ? 'lib.added' : 'lib.add')));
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
    $('lib-new').onclick = () => window.openMaker();
    $('lib-custom').onclick = () => window.openMaker({custom:true});
    const names = t('lib.categories',{n:UNIVERSITY_PRESETS.length});
    const filters = $('lib-filters');
    PRESET_CATEGORIES.forEach(({id},i) => {
      const button = element('button',names[i]);
      button.type = 'button';
      button.setAttribute('aria-pressed',String(id === filter));
      button.onclick = () => {
        filter = id;
        filters.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
        button.setAttribute('aria-pressed','true');
        render();
      };
      filters.append(button);
    });
    render();
    $('settings').addEventListener('close',render);
    $('maker').addEventListener('close',render);
    window.addEventListener('pageshow',e => { if (e.persisted) render(); });
    window.addEventListener('storage',e => { if (['tf-profile','tf-sets',null].includes(e.key)) render(); });
    if (params.has('maker')) {
      params.delete('maker');
      history.replaceState(null, '', url);
      window.addEventListener('DOMContentLoaded',() => window.openMaker());
    }
  }
  return {active, open, resource, guide};
})();
