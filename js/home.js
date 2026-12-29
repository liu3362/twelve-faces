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

  // A projection, not a live user count. Every browser uses the same UTC+8
  // calendar and the same repeating daily rates, from 0.20% through 0.50%.
  var baseTime = Date.parse('2026-12-21T00:00:00+08:00'), dayMs = 86400000, estimateTimer;
  function showPlanningEstimate() {
    var now = Date.now(), days = Math.floor((now - baseTime) / dayMs);
    var people = 14200;
    for (var i = 0; i < days; i++) people *= 1 + (20 + 5 * (i % 7)) / 10000;
    // Round once to thousands so 14,500 shows as 1.5w in Chinese.
    var k = Math.round(people / 1000);
    document.getElementById('planningEstimate').textContent = t('home.plan.more', { w: (k / 10).toFixed(1), k: k });
    clearTimeout(estimateTimer);
    estimateTimer = setTimeout(showPlanningEstimate, baseTime + (days + 1) * dayMs - now);
  }
  showPlanningEstimate();
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) { showPlanningEstimate(); restoreStudyMode(); }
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
