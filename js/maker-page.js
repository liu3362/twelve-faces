/* The modal is shared by the study, its settings panel and the shelf.
 * Keep matching, the live preview and the instant/AI decision together. */
window.PresetMaker = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const dlg = $('maker');
  const value = id => $(id).value.trim();
  const checked = name => dlg.querySelector('input[name="' + name + '"]:checked').value;
  let instant;
  const model = MakerCrystal($('mkDie'),i => { if (instant) guide('course',i); });

  function pick(p) {
    $('mkSchool').value = p?.school || '';
    $('mkDept').value = p?.subProgram || p?.department || '';
    $('mkMajorIn').value = p?.major || '';
    refresh();
  }
  const buttons = MODAL_FEATURED_PRESETS.map(p => {
    const button = document.createElement('button');
    button.type = 'button';
    const label = document.createElement('span');
    label.textContent = button.title = p.displayTitle;
    button.append(label);
    button.onclick = () => pick(p);
    $('presets').append(button);
    return button;
  });
  function match() {
    const school = value('mkSchool').toLowerCase(), dept = value('mkDept').toLowerCase();
    const major = value('mkMajorIn');
    return UNIVERSITY_PRESETS.find(p =>
      p.major === major && [p.shortSchool,p.school].some(name => name.toLowerCase() === school) &&
      (!dept || [p.subProgram,p.department].some(name => name?.toLowerCase() === dept)));
  }
  function refresh() {
    const job = checked('mkKind') === 'job', student = !job && checked('mkSelf') === '0';
    const p = job ? null : match();
    instant = p && !student && !value('mkPlan') && !value('mkReq') ? p : null;
    $('mkFeatured').hidden = $('mkMajor').hidden = $('mkOutline').hidden = job;
    $('mkJob').hidden = !job;
    $('mkYearRow').hidden = !student;
    $('mkExtra').querySelector('summary').textContent = t(job ? 'mk.req' : 'lib.extra');
    buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(MODAL_FEATURED_PRESETS[i] === p)));
    $('mkBadge').textContent = t(instant ? 'lib.ready' : 'lib.pending');
    $('mkBadge').classList.toggle('custom', !instant);
    $('mkName').textContent = job ? value('mkJobIn') || t('mk.job') :
      p?.displayTitle || [value('mkSchool'),value('mkDept'),value('mkMajorIn')].filter(Boolean).join(' · ') || t('mk.major');
    $('mkInfo').textContent = t(job ? 'lib.previewJob' : student ? 'lib.previewStudent' : 'lib.previewSelf');
    $('mkGo').textContent = t(instant ? 'lib.direct' : 'lib.generate');
    $('mkNote').textContent = student ? t('mk.noteMajor',{n:$('mkYears').querySelectorAll(':checked').length}) :
      t(job ? 'mk.noteJob' : 'lib.hint');
    const names = instant ? instant.courses.map(c => c.name) :
      Array.from({length:12}, (_,i) => i === 0 ? value(job ? 'mkJobIn' : 'mkMajorIn') || t('lib.placeholder') :
        t(job ? 'lib.skill' : 'lib.course',{n:i+1}));
    model.set(names,[1,2,3,4,5,0]);
    $('mkDie').setAttribute('aria-label', t('lib.die') + ' · ' + names.slice(0,6).join(' · '));
    return instant;
  }
  function guide(mode, index) {
    const body = $('mkGuideBody');
    body.replaceChildren();
    const selected = instant?.courses[index];
    $('mkGuideTitle').textContent = selected ? selected.name : t('lib.' + mode);
    const hint = document.createElement('p');
    hint.textContent = selected?.summary || (instant ? instant.displayTitle : t('lib.after'));
    body.append(hint);
    if (instant) instant.courses.forEach((course,i) => {
      if (selected) {
        if (course === selected) body.append(StudyShelf.resource(course,'book'), StudyShelf.resource(course,'class'));
        return;
      }
      if (mode === 'order') {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = course.order + ' · ' + course.name + ' →';
        button.onclick = () => { model.focus(i); guide('course',i); };
        body.append(button);
      } else {
        const label = document.createElement('b');
        label.textContent = course.order + ' · ' + course.name;
        body.append(label, StudyShelf.resource(course, mode === 'books' ? 'book' : 'class'));
      }
    });
    if (!$('mkGuide').open) $('mkGuide').showModal();
    $('mkGuide').scrollTop = 0;
  }
  $('mkOrder').onclick = () => guide('order');
  $('mkBooks').onclick = () => guide('books');
  $('mkCourses').onclick = () => guide('courses');
  $('mkForm').addEventListener('input',e => {
    if (e.target.name === 'mkKind') $('mkExtra').open = checked('mkKind') === 'job' || !!value('mkReq') || !!value('mkPlan');
    $('mkMsg').textContent = '';
    refresh();
  });
  function reset(custom) {
    dlg.querySelector('[name=mkKind][value=major]').checked = true;
    dlg.querySelector('[name=mkSelf][value="1"]').checked = true;
    $('mkYears').querySelectorAll('input').forEach((input,i) => { input.checked = i === 0; });
    $('mkExtra').open = false;
    $('mkPlan').value = $('mkReq').value = $('mkJobIn').value = '';
    pick(custom ? null : MODAL_FEATURED_PRESETS[0]);
  }
  return {refresh, reset};
})();
