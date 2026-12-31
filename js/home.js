/* Landing page. The planner owns the draft and generation. */
(function () {
  'use strict';
  I18N.apply(document);

  // Both study links share a destination. Choosing a mode never opens the link.
  var modeKey = 'tf-home-study-mode', modePicker = document.querySelector('.study-mode');
  var studyLinks = document.querySelectorAll('[data-study-link]');
  function setStudyMode(mode) {
    var focus = mode === 'focus';
    modePicker.querySelector(focus ? '[value="focus"]' : '[value="pick"]').checked = true;
    studyLinks.forEach(function (link) {
      link.href = focus ? 'study.html?focus=1' : 'study.html?maker=1';
    });
  }
  function restoreStudyMode() {
    try { setStudyMode(localStorage.getItem(modeKey)); } catch (e) { /* Keep this page's choice. */ }
  }
  restoreStudyMode();
  modePicker.addEventListener('change', function (event) {
    setStudyMode(event.target.value);
    try { localStorage.setItem(modeKey, event.target.value); } catch (e) {}
  });
  window.addEventListener('storage', function (event) {
    if (event.key === modeKey || event.key === null) restoreStudyMode();
  });

  window.addEventListener('pageshow', function (event) {
    if (event.persisted) restoreStudyMode();
  });

  var goal = document.getElementById('goal'), examples = document.getElementById('examples');
  var compact = matchMedia('(max-width: 670px)');
  function showHint() { goal.placeholder = t(compact.matches ? 'home.ask' : 'home.placeholder'); }
  showHint();
  compact.addEventListener('change', showHint);
  t('home.examples').forEach(function (example) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = example;
    button.addEventListener('click', function () {
      goal.value = example;
      goal.setCustomValidity('');
      goal.focus();
    });
    examples.appendChild(button);
  });
  goal.addEventListener('input', function () { goal.setCustomValidity(''); });
  document.getElementById('start').addEventListener('submit', function (event) {
    event.preventDefault();
    var title = goal.value.trim();
    if (!title) {
      goal.setCustomValidity(t('home.ask'));
      goal.reportValidity();
      return;
    }
    // Keep the goal out of browser history. With storage disabled, prefill only.
    try {
      sessionStorage.setItem('tf-home-goal', title);
      location.href = 'plan.html#generate';
    } catch (e) {
      location.href = 'plan.html#new?' + new URLSearchParams({ goal: title });
    }
  });

  // Actions used by the same settings dialog as the study and maker.
  window.switchLang = function (lang) {
    I18N.setLang(lang);
    location.reload();
  };
  window.switchDie = function (pid) {
    PROFILES.setProfile(pid);
    location.assign('study.html?focus=1');
  };
  window.openMaker = function () { location.assign('study.html?maker=1'); };
  document.getElementById('theme').addEventListener('click', Theme.toggle);

  // Preview the round badge on the same page with ?logo=a.
  if (new URLSearchParams(location.search).get('logo') === 'a') {
    var mark = document.querySelector('.brand-stars');
    function syncBadge() { mark.src = 'brand/xingo-logo-' + Theme.scheme() + '.svg'; }
    syncBadge();
    Theme.onChange(syncBadge);
  }
})();
