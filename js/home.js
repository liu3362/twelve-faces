/* Landing page. The planner owns the draft, AI setup and generation. */
(function () {
  'use strict';
  I18N.apply(document);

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
  window.addEventListener('pageshow', function (event) { if (event.persisted) showPlanningEstimate(); });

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

  var settings = document.getElementById('settings'), lang = document.getElementById('language');
  var appearance = document.getElementById('appearance');
  lang.add(new Option(t('lang.system'), 'system'));
  I18N.langs().forEach(function (l) { lang.add(new Option(l.name, l.id)); });
  lang.value = I18N.preference();
  lang.addEventListener('change', function () {
    I18N.setLang(lang.value);
    location.reload();
  });
  appearance.value = Theme.get();
  appearance.addEventListener('change', function () { Theme.set(appearance.value); });
  document.getElementById('theme').addEventListener('click', function () {
    Theme.set(Theme.isDark() ? 'light' : 'dark');
  });
  settings.addEventListener('toggle', function () { appearance.value = Theme.get(); });
  function dismiss(event) { if (!settings.contains(event.target)) settings.open = false; }
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);
  document.addEventListener('keydown', function (event) {
    if (settings.open && event.key === 'Escape') {
      settings.open = false;
      settings.querySelector('summary').focus();
    }
  });
})();
