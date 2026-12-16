/* i18n.js — interface text lives in language packs (locales/*.js), never in the code.
 * Code asks for a key:            t('timer.start')            → "Start" / "开始"
 * with values filled in:          t('todo.count', {done: 2, all: 5})
 * Static HTML marks its text:     <span data-i18n="timer.sound"></span>
 *                                 data-i18n-placeholder / -aria-label / -title / -content work the same way.
 * Follow the system on each page load unless the user picked a language. English is the fallback. */
(function (global) {
  'use strict';
  var packs = Object.create(null), order = [], KEY = 'tf-lang', DEFAULT = 'en', cur = null, missing = {};

  function add(lang, table) {
    if (!packs[lang]) { packs[lang] = {}; order.push(lang); }
    for (var k in table) packs[lang][k] = table[k];
  }
  function preference() {
    var v = null;
    try { v = localStorage.getItem(KEY); } catch (e) {}
    return v && packs[v] ? v : 'system';
  }
  function systemLang() {
    try {
      var nav = global.navigator;
      var tags = nav.languages && nav.languages.length ? nav.languages : [nav.language];
      for (var i = 0; i < tags.length; i++) {
        var locale;
        try { locale = new Intl.Locale(tags[i].replace(/_/g, '-')); } catch (e) { continue; }
        var id = locale.language;
        // Respect explicit scripts, and infer the script for regional tags such as zh-HK.
        if (id === 'zh' && locale.maximize().script === 'Hant') id = 'zh-TW';
        if (id === 'pt') id = 'pt-BR';
        if (packs[id]) return id;
      }
    } catch (e) { /* Browser language preferences may be unavailable. */ }
    return DEFAULT;
  }
  function lang() {
    if (cur) return cur;
    var choice = preference();
    cur = choice === 'system' ? systemLang() : choice;
    return cur;
  }
  function raw(key) {
    var l = lang();
    if (packs[l] && Object.prototype.hasOwnProperty.call(packs[l], key)) return packs[l][key];
    if (packs[DEFAULT] && Object.prototype.hasOwnProperty.call(packs[DEFAULT], key)) return packs[DEFAULT][key];
    if (!missing[key]) { missing[key] = 1; if (global.console) console.warn('[i18n] missing key: ' + key); }
    return undefined;
  }
  function fill(s, vars) {
    return !vars ? s : s.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m; });
  }
  /* t(key, vars): a string (with {name} placeholders filled), or the array/number stored under the key */
  function t(key, vars) {
    var v = raw(key);
    if (v === undefined) return key;
    if (typeof v === 'string') return fill(v, vars);
    if (Array.isArray(v)) return v.map(function (x) { return typeof x === 'string' ? fill(x, vars) : x; });
    return v;
  }
  function has(key) { return raw(key) !== undefined; }

  var ATTRS = [['data-i18n-placeholder', 'placeholder'], ['data-i18n-aria-label', 'aria-label'], ['data-i18n-title', 'title'], ['data-i18n-content', 'content']];
  function apply(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll('[data-i18n]'), function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    ATTRS.forEach(function (a) {
      Array.prototype.forEach.call(root.querySelectorAll('[' + a[0] + ']'), function (el) { el.setAttribute(a[1], t(el.getAttribute(a[0]))); });
    });
    document.documentElement.lang = t('lang.html');
  }
  function setLang(l) {
    try {
      if (l === 'system') localStorage.removeItem(KEY);
      else if (packs[l]) localStorage.setItem(KEY, l);
    } catch (e) {}
  }
  /* every loaded language, named in its own language (from that pack's 'lang.name') */
  function langs() { return order.map(function (l) { return { id: l, name: packs[l]['lang.name'] || l }; }); }

  global.I18N = { add: add, t: t, has: has, apply: apply, lang: lang, preference: preference, setLang: setLang, langs: langs };
  global.t = t;
})(window);
