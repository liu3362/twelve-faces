/* Featured programmes, job skills and custom creation share the live preview. */
window.PresetMaker = (function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const maker = $('maker');
  const value = id => $(id).value.trim();
  const checked = name => maker.querySelector('input[name="' + name + '"]:checked').value;
  const track = () => checked('mkLevel');
  const isJob = () => checked('mkKind') === 'job';
  let instant, otherRequest = '';
  // Keep the typed draft intact when browsing roles. Clearing it resumes the last pick.
  const jobInput = $('mkJobIn');
  let featuredJob, useJobInput = false;
  const jobTitle = () => useJobInput ? value('mkJobIn') : featuredJob?.title || '';
  const model = MakerCrystal($('mkDie'),i => { if (instant) guide('course',i); });

  function fillMajor(p) {
    $('mkSchool').value = p?.school || '';
    $('mkDept').value = p?.subProgram || p?.department || '';
    $('mkMajorIn').value = p?.major || '';
  }
  function featuredButton(p) {
    const button = document.createElement('button');
    button.type = 'button';
    if (!p.skills) {
      const school = document.createElement('small');
      school.textContent = [p.shortSchool,p.subProgram].filter(Boolean).join(' · ');
      button.append(school);
    }
    const name = document.createElement('span');
    name.textContent = p.major || p.title;
    button.append(name);
    button.title = p.displayTitle;
    button.setAttribute('aria-label',p.displayTitle);
    button.onclick = () => {
      if (p.skills) {
        featuredJob = p;
        useJobInput = false;
      } else fillMajor(p);
      $('mkMsg').textContent = '';
      refresh();
    };
    $(p.skills ? 'jobPresets' : 'presets').append(button);
    return button;
  }
  const majors = MODAL_FEATURED_PRESETS.map(featuredButton);
  const roles = MODAL_FEATURED_JOB_PRESETS.map(featuredButton);
  function match(subject) {
    if (isJob()) {
      if (!useJobInput) return featuredJob;
      const normalized = s => s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
      const input = normalized(subject);
      return JOB_PRESETS.find(p => normalized(p.title) === input);
    }
    const school = value('mkSchool').toLowerCase(), dept = value('mkDept').toLowerCase();
    return UNIVERSITY_PRESETS.find(p =>
      p.major === subject && [p.shortSchool,p.school].some(name => name.toLowerCase() === school) &&
      (!dept || [p.subProgram,p.department].some(name => name?.toLowerCase() === dept)));
  }
  function updateEntry(dice = PROFILES.all()) {
    if (!instant) return;
    const saved = dice.find(d => d.presetId === instant.id);
    const face = saved && PROFILES.lastFace(saved);
    const last = face?.skill || face?.course;
    const job = !!instant.skills;
    const course = last || instant.courses?.[0];
    $('mkGo').textContent = t(saved ? (job ? 'job.resume' : 'lib.resume') : 'lib.direct');
    $('mkNote').textContent = course ? (last ? t('lib.recent') + ' · ' : '') +
      t(job ? 'job.first' : 'lib.first',{n:course.order}) + ' · ' + course.name : t('job.note');
    return last;
  }
  function setKind(job) {
    const key = job ? 'job.' : 'lib.';
    maker.classList.toggle('job-maker',job);
    $('mkMajor').hidden = $('mkOutline').hidden = $('presets').hidden = job;
    $('mkJob').hidden = $('mkJobDesc').hidden = $('jobPresets').hidden = !job;
    $('mkSubtitle').textContent = t(key + 'makerIntro');
    $('mkHot').textContent = t(key + 'hot');
    $('mkAll').textContent = t(key + 'browse',{n:job ? JOB_PRESETS.length : UNIVERSITY_PRESETS.length});
    $('mkExtra').querySelector('summary').textContent = t(key + 'extra');
    $('mkReq').placeholder = t(job ? 'job.reqHint' : 'mk.reqPh');
    $('mkExtra').open = !!value('mkReq') || !!value(job ? 'mkJD' : 'mkPlan');
    $('mkDisclaimer').textContent = t(key + 'disclaimer');
    for (const mode of ['Books','Courses','Order']) $('mk' + mode).textContent = t(key + mode.toLowerCase());
  }
  function refresh() {
    const job = isJob(), student = !job && checked('mkSelf') === '0';
    const subject = job ? jobTitle() : value('mkMajorIn');
    const p = match(subject);
    jobInput.required = !featuredJob;
    instant = p && !student && !value(job ? 'mkJD' : 'mkPlan') && !value('mkReq') ? p : null;
    $('mkAll').href = job ? 'study.html?kind=job&track=' + track() : 'study.html';
    $('mkYearRow').hidden = !student;
    const featured = job ? MODAL_FEATURED_JOB_PRESETS : MODAL_FEATURED_PRESETS;
    (job ? roles : majors).forEach((b,i) => b.setAttribute('aria-pressed', String(featured[i] === p)));
    $('mkBadge').textContent = t(instant ? (job ? 'job.ready' : 'lib.ready') : 'lib.pending');
    $('mkBadge').classList.toggle('custom', !instant);
    $('mkName').textContent = job ? subject || t('mk.job') :
      p?.displayTitle || [value('mkSchool'),value('mkDept'),subject].filter(Boolean).join(' · ') || t('mk.major');
    $('mkInfo').textContent = job ? t('job.' + track()) + ' · ' + t('job.count') :
      t(student ? 'lib.previewStudent' : 'lib.previewSelf');
    maker.querySelector('.mk-tools').hidden = $('mkDisclaimer').hidden = !instant;
    if (!instant) {
      $('mkGo').textContent = t('lib.generate');
      $('mkNote').textContent = student ? t('mk.noteMajor',{n:$('mkYears').querySelectorAll(':checked').length}) :
        t(job ? 'job.customNote' : 'lib.after');
    }
    const names = instant ? (instant.skills || instant.courses).map(c => job ? c.shortName : c.name) :
      Array.from({length:12}, (_,i) => i === 0 ? subject || t('lib.placeholder') :
        t(job ? 'lib.skill' : 'lib.course',{n:i+1}));
    const last = instant && updateEntry();
    const front = last ? last.order - 1 : 0;
    const ring = [0,1,2,3,4,5].filter(i => i !== front).slice(0,5);
    const layout = instant?.previewFaces && track() === 'pro' && !last
      ? instant.previewFaces.map(n => n - 1) : [...ring,front];
    model.set(names,layout);
    $('mkDie').setAttribute('aria-label', t(instant ? (job ? 'job.die' : 'lib.die') : 'lib.pending') +
      ' · ' + layout.map(i => names[i]).join(' · '));
    return instant;
  }

  function guide(mode, index, preset = instant, level = track(), from = 'order') {
    if (!preset) return;
    const body = $('mkGuideBody');
    body.replaceChildren();
    const job = !!preset.skills, key = job ? 'job.' : 'lib.';
    const rows = StudyShelf.items(preset,level);
    const selected = rows[index];
    $('mkGuideTitle').textContent = selected ? selected.name : t(key + mode);
    const context = document.createElement('p');
    context.textContent = preset.displayTitle + (job ? ' · ' + t('job.' + level) : '');
    body.append(context);
    if (selected) {
      context.textContent += ' · ' + t(key + 'first',{n:selected.order});
      const summary = document.createElement('div');
      summary.textContent = selected.summary;
      body.append(summary);
      const actions = document.createElement('div');
      actions.className = 'mk-guide-actions';
      const back = document.createElement('button');
      back.type = 'button';
      back.textContent = '← ' + t(key + from);
      back.onclick = () => {
        guide(from,undefined,preset,level);
        body.querySelectorAll('button')[index].focus();
      };
      const start = document.createElement('button');
      start.type = 'button';
      start.className = 'mk-start';
      start.textContent = t(key + 'start');
      start.onclick = () => StudyShelf.open(preset,selected.order,level);
      actions.append(back,start);
      if (job) body.append(StudyShelf.skillResources(selected));
      else body.append(StudyShelf.resource(selected,'book'), StudyShelf.resource(selected,'class'));
      body.append(actions);
    } else rows.forEach((course,i) => {
      if (mode === 'order' || job) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = course.order + ' · ' + course.name + ' →';
        if (mode !== 'order') {
          const detail = document.createElement('small');
          detail.textContent = mode === 'books' ? course.practiceTask : course.tools;
          button.append(detail);
        }
        button.onclick = () => {
          if (!maker.hidden) model.focus(i);
          guide('course',i,preset,level,mode);
        };
        body.append(button);
      } else {
        const label = document.createElement('b');
        label.textContent = course.order + ' · ' + course.name;
        body.append(label, StudyShelf.resource(course, mode === 'books' ? 'book' : 'class'));
      }
    });
    if (!$('mkGuide').open) $('mkGuide').showModal();
    else $('mkGuideTitle').focus({preventScroll:true});
    $('mkGuide').scrollTop = 0;
  }
  $('mkOrder').onclick = () => guide('order');
  $('mkBooks').onclick = () => guide('books');
  $('mkCourses').onclick = () => guide('courses');
  jobInput.addEventListener('focus', () => {
    if (!useJobInput && value('mkJobIn')) {
      useJobInput = true;
      $('mkMsg').textContent = '';
      refresh();
    }
  });
  $('mkForm').addEventListener('input',e => {
    if (e.target === jobInput) useJobInput = !!value('mkJobIn');
    if (e.target.name === 'mkKind') {
      // Keep work preferences out of the university prompt, and vice versa.
      [otherRequest,$('mkReq').value] = [$('mkReq').value,otherRequest];
      setKind(isJob());
    }
    if (e.target.name === 'mkKind' || e.target.name === 'mkLevel') {
      const page = new URL(location.href);
      if (isJob()) {
        page.searchParams.set('kind','job');
        page.searchParams.set('track',track());
      } else {
        page.searchParams.delete('kind');
        page.searchParams.delete('track');
      }
      history.replaceState(history.state,'',page);
    }
    $('mkMsg').textContent = '';
    refresh();
  });
  function reset(custom,job,level) {
    const dice = PROFILES.all();
    const majorDesk = PROFILES.lastDesk('major',dice);
    const jobDesk = PROFILES.lastDesk('job',dice);
    const featured = MODAL_FEATURED_PRESETS.find(p => p.id === majorDesk?.presetId);
    const role = MODAL_FEATURED_JOB_PRESETS.find(p => p.id === jobDesk?.presetId);
    const starter = (level || jobDesk?.meta?.track) === 'starter';
    maker.querySelector('[name=mkKind][value=' + (job ? 'job' : 'major') + ']').checked = true;
    maker.querySelector('[name=mkLevel][value=' + (starter ? 'starter' : 'pro') + ']').checked = true;
    maker.querySelector('[name=mkSelf][value="1"]').checked = true;
    $('mkYears').querySelectorAll('input').forEach((input,i) => { input.checked = i === 0; });
    $('mkPlan').value = $('mkReq').value = $('mkJD').value = otherRequest = '';
    fillMajor(custom && !job ? null : featured || MODAL_FEATURED_PRESETS[0]);
    featuredJob = custom && job ? null : role || MODAL_FEATURED_JOB_PRESETS[0];
    useJobInput = false;
    jobInput.value = '';
    setKind(job);
    refresh();
  }
  return {refresh, reset, updateEntry, track, jobTitle, preview:(preset,level) => guide('order',undefined,preset,level)};
})();
