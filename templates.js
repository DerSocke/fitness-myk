/*
 * Vorlagen-Seite: baut die Karten aus dem JSON im Block #template-data und die Links in die App.
 * Link: fitnessmyk://template?d=<base64url des Vorlagen-JSON> (auf Android als intent://-Link mit
 * Play-Store als Rückfall, falls die App fehlt; auf iPhone/iPad der einfache Link, und bleibt die Seite
 * danach sichtbar, erscheint ein Hinweis mit Link in den App Store). Format siehe shared/transfer/Template.kt und
 * ios/FitnessCore/Sources/FitnessCore/Template.swift.
 */
(function () {
  var data = JSON.parse(document.getElementById('template-data').textContent);
  var ui = data.ui;
  var PACKAGE = 'de.socke.fitnessmaik';
  var PLAY = 'https://play.google.com/store/apps/details?id=' + PACKAGE;
  var APP_STORE = 'https://apps.apple.com/app/id6840125599';
  var ua = navigator.userAgent;
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

  function fmt(text, values) {
    return text.replace(/\{(\w+)\}/g, function (_, k) {
      var v = values[k];
      return typeof v === 'number' ? v.toLocaleString(data.lang) : v;
    });
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function base64url(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /** Das Vorlagen-JSON für die App: nur die benutzten Übungen, Pausen aus der Übung ergänzt. */
  function build(t) {
    var plans = (t.plans || []).map(function (p) {
      return {
        name: p.name, notes: p.notes, autoAdvance: p.autoAdvance !== false,
        entries: p.entries.map(function (e) {
          var entry = { exercise: e.exercise };
          if (e.rows) entry.rows = e.rows;
          else {
            entry.sets = e.sets;
            if (e.reps != null) entry.reps = e.reps;
            entry.pause = e.pause != null ? e.pause : data.exercises[e.exercise].pause;
          }
          return entry;
        })
      };
    });
    var keys = [];
    plans.forEach(function (p) { p.entries.forEach(function (e) { if (keys.indexOf(e.exercise) < 0) keys.push(e.exercise); }); });
    var exercises = keys.map(function (k) {
      var x = data.exercises[k];
      return { key: k, name: x.name, notes: x.notes, pause: x.pause };
    });
    return {
      format: 'fitness-maik', kind: 'template', version: 1,
      title: t.title, description: t.description,
      exercises: exercises, plans: plans, challenges: t.challenges || []
    };
  }

  function link(t) {
    var d = base64url(JSON.stringify(build(t)));
    if (android) {
      return 'intent://template?d=' + d + '#Intent;scheme=fitnessmyk;package=' + PACKAGE +
        ';S.browser_fallback_url=' + encodeURIComponent(PLAY) + ';end';
    }
    return 'fitnessmyk://template?d=' + d;
  }

  function entryText(e) {
    var pause = e.rows ? e.rows[e.rows.length - 1].pause : (e.pause != null ? e.pause : data.exercises[e.exercise].pause);
    var sets;
    if (e.rows) {
      var warm = e.rows.filter(function (r) { return r.warmup; });
      var work = e.rows.filter(function (r) { return !r.warmup; });
      var same = work.every(function (r) { return r.reps === work[0].reps; });
      sets = same && work.length
        ? fmt(ui.sets, { sets: work.length, reps: work[0].reps })
        : work.map(function (r) { return r.reps; }).join(' · ');
      if (warm.length) sets = fmt(ui.warmup, { n: warm.length }) + ' + ' + sets;
    } else {
      sets = fmt(ui.sets, { sets: e.sets, reps: e.reps != null ? e.reps : '–' });
    }
    return sets + ' · ' + fmt(ui.pause, { s: pause });
  }

  function challengeText(c) {
    var total, detail;
    if (c.dailyTargets) {
      total = c.dailyTargets.reduce(function (a, b) { return a + b; }, 0);
      detail = '';
    } else if (c.total != null) {
      total = c.total;
      detail = ui.rhythm;
    } else if (c.start != null) {
      var last = c.start + (c.days - 1) * (c.step || 0);
      total = (c.start + last) * c.days / 2;
      detail = fmt(ui.rising, { a: c.start, b: last });
    } else {
      total = c.reps * c.days;
      detail = fmt(ui.daily, { reps: c.reps });
    }
    var days = c.dailyTargets ? c.dailyTargets.length : c.days;
    return fmt(ui.challenge, { days: days, total: total }) + (detail ? ' · ' + detail : '');
  }

  function card(t) {
    var details = el('details', {}, [el('summary', { text: t.plans ? ui.showExercises : ui.showDetails })]);
    (t.plans || []).forEach(function (p) {
      var list = el('ol');
      p.entries.forEach(function (e) {
        var x = data.exercises[e.exercise];
        list.appendChild(el('li', {}, [
          el('strong', { text: x.name }),
          document.createTextNode(' '),
          el('span', { class: 'sets', text: entryText(e) }),
          x.img ? el('img', { src: x.img, alt: x.name, loading: 'lazy' }) : null,
          x.notes ? el('span', { class: 'enote', text: x.notes }) : null
        ]));
      });
      details.appendChild(el('div', { class: 'tpl-plan' }, [
        el('h3', { text: p.name }),
        p.notes ? el('p', { class: 'pnote', text: p.notes }) : null,
        list
      ]));
    });
    (t.challenges || []).forEach(function (c) {
      details.appendChild(el('div', { class: 'tpl-plan' }, [
        el('h3', { text: c.name }),
        el('p', { class: 'pnote', text: challengeText(c) })
      ]));
    });

    var action = android || ios
      ? el('a', { class: 'tpl-add', href: link(t), text: ui.add })
      : el('p', { class: 'tpl-only', text: ui.phoneOnly });
    // iOS has no fallback in the link itself: if the app is missing (or too old), the page stays visible.
    // No automatic redirect, Safari may still be asking whether to open the app.
    var missing = null;
    if (ios) {
      missing = el('p', { class: 'tpl-missing', hidden: '' }, [
        document.createTextNode(ui.iosMissing + ' '),
        el('a', { href: APP_STORE, text: ui.appStore })
      ]);
      action.addEventListener('click', function () { hintIfStillHere(missing); });
    }

    return el('article', { class: 'tpl-card', 'data-type': t.type, id: t.id }, [
      el('h2', { text: t.title }),
      el('div', { class: 'tpl-tags' }, (t.tags || []).map(function (s) { return el('span', { text: s }); })),
      el('p', { text: t.description }),
      details,
      el('div', { class: 'spacer' }),
      action,
      missing
    ]);
  }

  var grid = document.getElementById('templates');
  data.templates.forEach(function (t) { grid.appendChild(card(t)); });

  function hintIfStillHere(hint) {
    var left = false;
    function away() { left = true; }
    document.addEventListener('visibilitychange', away, { once: true });
    window.addEventListener('pagehide', away, { once: true });
    setTimeout(function () {
      if (!left && !document.hidden) hint.hidden = false;
    }, 2500);
  }

  var notice = document.getElementById('notice');
  if (!android && !ios) {
    notice.textContent = ui.desktopNote;
    notice.hidden = false;
  }

  var buttons = document.querySelectorAll('.tpl-filter button');
  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(buttons, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      var type = b.getAttribute('data-filter');
      Array.prototype.forEach.call(grid.children, function (c) {
        c.hidden = type !== 'all' && c.getAttribute('data-type') !== type;
      });
    });
  });
})();
