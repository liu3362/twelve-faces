/* Local decisions for a stage. No network requests, extra AI calls or browsing history. */
(function (global) {
  'use strict';

  // Prefer the named source, then fill the two distinct slots from the usual local choices.
  function searchLinks(r) {
    var zh = /^zh/i.test(t('lang.html')), host = '';
    if (r.url) { try { host = new URL(r.url).hostname; } catch (e) {} }
    var text = [r.q, r.title].find(function (v) { return v && v.trim() && !/^https?:\/\//i.test(v.trim()); });
    var q = encodeURIComponent(text || host);
    var sites = {
      yt: ['YouTube', 'https://www.youtube.com/results?search_query='],
      bili: ['Bilibili', 'https://search.bilibili.com/all?keyword='],
      douban: ['豆瓣读书', 'https://search.douban.com/book/subject_search?search_text='],
      books: ['Google Books', 'https://www.google.com/search?tbm=bks&q='],
      library: ['Open Library', 'https://openlibrary.org/search?q='],
      mooc: ['中国大学MOOC', 'https://www.icourse163.org/search.htm?search='],
      coursera: ['Coursera', 'https://www.coursera.org/search?query='],
      edx: ['edX', 'https://www.edx.org/search?q='],
      github: ['GitHub', 'https://github.com/search?q='],
      python: ['Python Docs', 'https://docs.python.org/3/search.html?q='],
      bing: ['Bing', 'https://www.bing.com/search?q='],
      video: ['Bing Videos', 'https://www.bing.com/videos/search?q='],
      google: ['Google', 'https://www.google.com/search?q=']
    };
    var web = zh ? ['bing', 'google'] : ['google', 'bing'];
    var defaults = {
      video: zh ? ['bili', 'yt'] : ['yt', 'video'],
      book: zh ? ['douban', 'bing'] : ['library', 'books'],
      course: zh ? ['mooc', 'bili'] : ['coursera', 'yt'],
      tool: ['github', web[0]]
    };
    function source(v) {
      if (/youtube|youtu\.be/i.test(v)) return 'yt';
      if (/bilibili|b23\.tv|哔哩哔哩|嗶哩嗶哩|B站/i.test(v)) return 'bili';
      if (/中国大学\s*MOOC|中國大學\s*MOOC|icourse163|爱课程/i.test(v)) return 'mooc';
      if (/coursera/i.test(v)) return 'coursera';
      if (/\b(edx|harvardx|mitx)\b/i.test(v)) return 'edx';
      if (/github/i.test(v)) return 'github';
      if (/豆瓣|douban/i.test(v)) return 'douban';
      if (/open\s*library/i.test(v)) return 'library';
      if (/google\s*books|books\.google/i.test(v)) return 'books';
      if (/docs\.python\.org/i.test(v)) return 'python';
    }
    var first = source(host) || source(r.title) || source(r.q) || source(r.note);
    if (!first && r.kind === 'course' && /\bcs50\w*\b/i.test(r.title)) first = 'edx';
    var order = [first].concat(defaults[r.kind] || web, web);
    return order.filter(function (k, i) { return k && order.indexOf(k) === i; }).slice(0, 2)
      .map(function (k) { return { label: sites[k][0], href: sites[k][1] + q }; });
  }

  // Older plans and hand-written steps have no associations. Suggest only on
  // shared terms, never by position (ten tasks need not mean ten resources).
  function terms(text) {
    var set = new Set();
    var words = String(text).normalize('NFKC').toLowerCase().match(/[\u3400-\u9fff]+|[\p{L}\p{N}]+/gu) || [];
    words.forEach(function (word) {
      if (/^[\u3400-\u9fff]/.test(word)) {
        for (var i = 1; i < word.length; i++) {
          var pair = word.slice(i - 1, i + 1);
          if (!/^(学习|使用|完成|阅读|练习|一个|相关|课程|视频|教程|基础|入门|了解|掌握|部分)$/.test(pair)) set.add(pair);
        }
      } else if (word.length >= 3 && !/^(the|and|for|with|from|that|this|how|use|using|read|learn|write|your|course|chapter|video|practice|introduction|tutorial|basics)$/.test(word)) set.add(word);
    });
    return set;
  }
  function ranked(task, items, describe) {
    var keys = terms(task.t);
    return items.map(function (item) {
      var score = 0;
      terms(describe(item)).forEach(function (key) { if (keys.has(key)) score++; });
      return { item: item, score: score };
    }).filter(function (x) { return x.score; }).sort(function (a, b) { return b.score - a.score; })
      .map(function (x) { return x.item; });
  }
  function resources(s, task) {
    if (!task) return [];
    if (task.resIds) return s.res.filter(function (r) { return task.resIds.indexOf(r.id) >= 0; });
    return ranked(task, s.res, function (r) { return [r.title, r.note, r.q].join(' '); }).slice(0, 2);
  }
  function exercise(s, task) {
    var exact = s.practice.find(function (q) { return q.q === task.t; });
    if (exact) return exact;
    var matches = ranked(task, s.practice, function (q) { return q.q + ' ' + q.hint; });
    return matches.find(function (q) { return q.v !== 'right'; }) || matches[0];
  }
  global.PlanGuide = { searchLinks: searchLinks, resources: resources, exercise: exercise };
})(typeof window !== 'undefined' ? window : globalThis);
