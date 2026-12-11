// ratargul-bd — UI wiring. DATA / I18N / LOGIC are loaded before this file.
(function () {
  'use strict';
  var KEY = 'ratargul-bd-v1';
  var state = { lang: 'en', favourites: [], sightings: [], checklist: {}, quizBest: 0, quiz: null };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var s = JSON.parse(raw); if (s && typeof s === 'object') state = Object.assign(state, s); }
  } catch (e) { /* fresh start */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function t(k) { return (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k; }
  function L() { return state.lang; }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return LOGIC.fmtNum(n, L()); }
  function pick(en, bn) { return L() === 'bn' ? bn : en; }
  function tk(n) {
    var v = (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, '');
    return 'Tk ' + (L() === 'bn' ? LOGIC.bnDigits(v) : v);
  }

  // ---- i18n ----
  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    $('langBtn').textContent = L() === 'en' ? 'বাংলা' : 'English';
    document.documentElement.lang = L() === 'bn' ? 'bn' : 'en';
  }

  // ---- hero stats + season bar ----
  function renderHero() {
    $('stats').innerHTML =
      stat(DATA.facts.length, t('statFacts')) +
      stat(DATA.area.totalAcres, t('statAcres')) +
      stat('6–9 m', t('statDepth')) +
      stat(DATA.ghats.length, t('statGhats'));
    function stat(v, label) {
      return '<div class="stat"><strong>' + esc(L() === 'bn' ? LOGIC.bnDigits(v) : v) + '</strong><span>' + esc(label) + '</span></div>';
    }
    var now = new Date();
    var level = LOGIC.seasonLevel(DATA.months, now.getMonth() + 1);
    var pill = $('season-pill');
    if (level === 3) {
      pill.textContent = t('highNow');
      pill.classList.remove('off');
      $('season-note').textContent = t('highSeasonNow') + '.';
    } else {
      pill.textContent = t('lowNow');
      pill.classList.add('off');
      var d = LOGIC.daysToHighWater(now);
      $('season-note').textContent = num(d) + ' ' + t('daysToHigh') + '.';
    }
  }

  // ---- guide ----
  function renderGuide() {
    $('area-body').innerHTML =
      '<tr><th>' + esc(t('areaTotal')) + '</th><td>' + esc(num(DATA.area.totalAcres)) + ' ' + esc(L() === 'bn' ? 'একর' : 'acres') + ' (' + esc(L() === 'bn' ? LOGIC.bnDigits(DATA.area.totalHa) : DATA.area.totalHa) + ' ' + esc(L() === 'bn' ? 'হেক্টর' : 'ha') + ')</td></tr>' +
      '<tr><th>' + esc(t('areaCore')) + '</th><td>' + esc(num(DATA.area.coreAcres)) + ' ' + esc(L() === 'bn' ? 'একর' : 'acres') + ' (' + esc(L() === 'bn' ? LOGIC.bnDigits(DATA.area.coreHa) : DATA.area.coreHa) + ' ' + esc(L() === 'bn' ? 'হেক্টর' : 'ha') + ') — ' + esc(t('areaDeclared')) + ' ' + esc(L() === 'bn' ? '৩১ মে ২০১৫' : DATA.area.declared) + '</td></tr>';
    $('flood-text').textContent = pick(DATA.flood.en, DATA.flood.bn);
    $('fact-grid').innerHTML = DATA.facts.map(function (f) {
      return '<div class="fact"><p>' + esc(pick(f.en, f.bn)) + '</p><p class="src"><b>' + esc(t('sourceLabel')) + ':</b> ' + esc(f.src) + '</p></div>';
    }).join('');
    $('glossary').innerHTML = DATA.glossary.map(function (g) {
      return '<div class="fact"><p><b>' + esc(pick(g.termEn, g.termBn)) + '</b> — ' + esc(pick(g.defEn, g.defBn)) + '</p></div>';
    }).join('');
  }

  // ---- seasons ----
  var pickedMonth = new Date().getMonth() + 1;
  function renderSeasons() {
    var now = new Date();
    var cur = now.getMonth() + 1;
    var legend = [[0, 'seasonLegend0', '#f2f4f3'], [1, 'seasonLegend1', '#fbf8ec'], [2, 'seasonLegend2', '#eef6f1'], [3, 'seasonLegend3', '#d9efe8']];
    $('season-legend').innerHTML = legend.map(function (x) {
      return '<span><span class="sw" style="background:' + x[2] + ';border:1px solid #ccc"></span>' + esc(t(x[1])) + '</span>';
    }).join('');
    $('month-grid').innerHTML = DATA.months.map(function (m) {
      return '<div class="month l' + m.level + (m.m === cur ? ' now' : '') + (m.m === pickedMonth ? ' picked' : '') + '" data-month="' + m.m + '" role="button" tabindex="0"><b>' + esc(pick(m.en, m.bn)) + (m.m === cur ? ' · ' + esc(t('thisMonth')) : '') + '</b><span class="lvl">' + esc(t('seasonLegend' + m.level)) + '</span><br>' + esc(pick(m.depthEn, m.depthBn)) + '</div>';
    }).join('');
    var d = LOGIC.daysToHighWater(now);
    $('season-count').textContent = (LOGIC.seasonLevel(DATA.months, cur) === 3 ? t('highSeasonNow') : num(d) + ' ' + t('daysToHigh')) + '. ' + t('seasonsIntro');
    var sel = $('month-pick');
    sel.innerHTML = DATA.months.map(function (m) {
      return '<option value="' + m.m + '"' + (m.m === pickedMonth ? ' selected' : '') + '>' + esc(pick(m.en, m.bn)) + '</option>';
    }).join('');
    renderMonthDetail();
  }
  function renderMonthDetail() {
    var m = DATA.months.filter(function (x) { return x.m === pickedMonth; })[0];
    if (!m) return;
    $('month-detail').innerHTML =
      '<h3 style="margin:0 0 6px">' + esc(pick(m.en, m.bn)) + ' <span class="tag">' + esc(t('seasonLegend' + m.level)) + '</span></h3>' +
      '<p><b>' + esc(t('depthLabel')) + ':</b> ' + esc(pick(m.depthEn, m.depthBn)) + '</p>' +
      '<p><b>' + esc(t('accessLabel')) + ':</b> ' + esc(pick(m.accessEn, m.accessBn)) + '</p>' +
      '<p><b>' + esc(t('expectLabel')) + ':</b> ' + esc(pick(m.noteEn, m.noteBn)) + '</p>';
  }

  // ---- species ----
  var spType = 'all';
  function renderSpecies() {
    var q = $('sp-search').value;
    var favOnly = $('fav-only').checked;
    var list = LOGIC.filterSpecies(DATA.species, q, spType, favOnly, state.favourites);
    $('sp-nomatch').hidden = list.length !== 0;
    $('sp-grid').innerHTML = list.map(function (v) {
      var on = state.favourites.includes(v.id);
      return '<div class="fact variety">' +
        '<button class="star' + (on ? ' on' : '') + '" data-fav="' + v.id + '" type="button" aria-label="Favourite ' + esc(v.en) + '">★</button>' +
        '<h4>' + esc(pick(v.en, v.bn)) + '</h4>' +
        '<p class="sci">' + esc(v.sci) + '</p>' +
        '<span class="tag">' + esc(t('type' + v.type.charAt(0).toUpperCase() + v.type.slice(1))) + '</span>' +
        '<p style="margin-top:8px">' + esc(pick(v.whereEn, v.whereBn)) + '</p>' +
        '<p class="muted">' + esc(pick(v.noteEn, v.noteBn)) + '</p></div>';
    }).join('');
    renderFavs();
  }
  function renderFavs() {
    var favs = DATA.species.filter(function (v) { return state.favourites.includes(v.id); });
    $('fav-empty').hidden = favs.length !== 0;
    $('fav-grid').innerHTML = favs.map(function (v) {
      return '<div class="fact"><p><b>' + esc(pick(v.en, v.bn)) + '</b> <span class="sci"><i>' + esc(v.sci) + '</i></span></p></div>';
    }).join('');
  }

  // ---- planner ----
  function renderPlanner() {
    var gsel = $('plan-ghat');
    gsel.innerHTML = DATA.ghats.map(function (g) {
      return '<option value="' + g.id + '">' + esc(pick(g.en, g.bn)) + ' — ' + esc(tk(g.boat)) + ' ' + esc(t('perBoat')) + '</option>';
    }).join('');
    renderEstimate();
  }
  function renderEstimate() {
    var msg = $('plan-msg');
    var group = parseInt($('plan-group').value, 10);
    var students = parseInt($('plan-students').value, 10);
    if (isNaN(students)) students = 0;
    var r = LOGIC.estimateCost(DATA.ghats, $('plan-ghat').value, group, students);
    if (r.error) {
      msg.textContent = t(r.error);
      msg.className = 'msg err';
      $('plan-result').innerHTML = '';
      return;
    }
    msg.textContent = '';
    msg.className = 'msg';
    var g = DATA.ghats.filter(function (x) { return x.id === $('plan-ghat').value; })[0];
    $('plan-result').innerHTML =
      '<table class="cost-table"><tbody>' +
      '<tr><td>' + esc(pick(g.en, g.bn)) + ' — ' + num(r.boats) + ' ' + esc(t('boatsLabel')) + ' × ' + esc(tk(g.boat)) + '</td><td>' + esc(tk(r.boatCost)) + '</td></tr>' +
      '<tr><td>' + esc(t('entryFee')) + ' — ' + num(group) + ' ' + esc(L() === 'bn' ? 'জন' : 'people') + (students ? ' (' + num(students) + ' ' + esc(L() === 'bn' ? 'শিক্ষার্থী' : 'students') + ')' : '') + '</td><td>' + esc(tk(r.entryCost)) + '</td></tr>' +
      '<tr><td class="cost-total">' + esc(t('totalCost')) + '</td><td class="cost-total">' + esc(tk(r.total)) + '</td></tr>' +
      '</tbody></table>' +
      '<p class="muted">' + esc(t('plannerNote')) + '</p>';
  }

  // ---- checklist ----
  function renderChecklist() {
    $('check-list').innerHTML = DATA.checklist.map(function (c) {
      var done = !!state.checklist[c.id];
      return '<label class="check"><input type="checkbox" data-check="' + c.id + '"' + (done ? ' checked' : '') + '><span>' + esc(pick(c.en, c.bn)) + '</span></label>';
    }).join('');
    renderChecklistVerdict();
  }
  function renderChecklistVerdict() {
    var done = DATA.checklist.filter(function (c) { return state.checklist[c.id]; }).length;
    var total = DATA.checklist.length;
    var v = LOGIC.checklistVerdict(done, total);
    var el = $('check-verdict');
    el.textContent = num(done) + ' / ' + num(total) + ' ' + t('checklistDone') + ' — ' + t(v === 'ready' ? 'verdictReady' : v === 'almost' ? 'verdictAlmost' : 'verdictPlan');
    el.className = 'verdict' + (v === 'ready' ? ' good' : '');
  }

  // ---- quiz ----
  function startQuiz() {
    var order = LOGIC.shuffle(DATA.quiz.map(function (q, i) { return i; }));
    state.quiz = { order: order, idx: 0, score: 0, answered: false };
    renderQuizQ();
  }
  function renderQuizQ() {
    var qz = state.quiz;
    var qi = qz.order[qz.idx];
    var q = DATA.quiz[qi];
    var optIdx = LOGIC.shuffle([0, 1, 2, 3]);
    qz.currentOpts = optIdx;
    qz.currentQi = qi;
    $('quiz-box').innerHTML =
      '<p><b>' + num(qz.idx + 1) + '. ' + esc(pick(q.qEn, q.qBn)) + '</b></p>' +
      optIdx.map(function (oi) {
        return '<button class="quiz-opt" data-opt="' + oi + '" type="button">' + esc(pick(q.optsEn[oi], q.optsBn[oi])) + '</button>';
      }).join('') +
      '<div class="quiz-fb" id="quiz-fb" hidden></div>' +
      '<p><button class="btn" id="quiz-next" type="button" disabled>' + esc(t('quizNext')) + '</button></p>';
    document.querySelectorAll('.quiz-opt').forEach(function (btn) {
      btn.addEventListener('click', function () { answerQuiz(parseInt(btn.getAttribute('data-opt'), 10)); });
    });
    $('quiz-next').addEventListener('click', nextQuiz);
  }
  function answerQuiz(oi) {
    var qz = state.quiz;
    if (qz.answered) return;
    qz.answered = true;
    var q = DATA.quiz[qz.currentQi];
    var right = oi === q.a;
    if (right) qz.score++;
    document.querySelectorAll('.quiz-opt').forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-opt'), 10);
      btn.disabled = true;
      if (v === q.a) btn.classList.add('right');
      else if (v === oi) btn.classList.add('wrong-pick');
    });
    var fb = $('quiz-fb');
    fb.hidden = false;
    fb.className = 'quiz-fb' + (right ? '' : ' bad');
    fb.textContent = (right ? t('correct') : t('wrong')) + ' ' + pick(q.factEn, q.factBn);
    $('quiz-next').disabled = false;
    $('quiz-next').textContent = qz.idx + 1 >= qz.order.length ? t('quizScore') : t('quizNext');
  }
  function nextQuiz() {
    var qz = state.quiz;
    qz.idx++;
    qz.answered = false;
    if (qz.idx >= qz.order.length) {
      var best = Math.max(state.quizBest, qz.score);
      state.quizBest = best;
      save();
      $('quiz-best').textContent = num(best) + ' / ' + num(10);
      $('quiz-box').innerHTML =
        '<p><b>' + esc(t('quizScore')) + ': ' + num(qz.score) + ' / ' + num(10) + '</b></p>' +
        '<p>' + esc(t('quizBest')) + ': ' + num(best) + ' / ' + num(10) + '</p>' +
        '<button class="btn" id="quiz-restart" type="button">' + esc(t('quizRestart')) + '</button>';
      $('quiz-restart').addEventListener('click', startQuiz);
      state.quiz = null;
    } else {
      renderQuizQ();
    }
  }

  // ---- my visit ----
  function renderSightings() {
    var list = state.sightings;
    $('sight-empty').hidden = list.length !== 0;
    $('sight-list').innerHTML = list.map(function (s, i) {
      var sp = DATA.species.filter(function (v) { return v.id === s.species; })[0];
      var g = DATA.ghats.filter(function (x) { return x.id === s.ghat; })[0];
      return '<div class="list-row"><div><b>' + esc(s.date) + '</b> — ' + esc(sp ? pick(sp.en, sp.bn) : s.species) + '<br><span class="muted">' +
        esc(g ? pick(g.en, g.bn) : s.ghat) + (s.note ? ' · ' + esc(s.note) : '') + '</span></div>' +
        '<button class="mini-btn" data-del-sight="' + i + '" type="button">✕</button></div>';
    }).join('');
    document.querySelectorAll('[data-del-sight]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.sightings.splice(parseInt(btn.getAttribute('data-del-sight'), 10), 1);
        save(); renderSightings();
        $('sight-msg').textContent = t('deleted'); $('sight-msg').className = 'msg okm';
      });
    });
  }
  function renderAll() {
    applyI18n();
    renderHero();
    renderGuide();
    renderSeasons();
    renderSpecies();
    renderPlanner();
    renderChecklist();
    renderSightings();
    $('quiz-best').textContent = num(state.quizBest) + ' / ' + num(10);
    $('sight-species').innerHTML = DATA.species.map(function (v) {
      return '<option value="' + v.id + '">' + esc(pick(v.en, v.bn)) + '</option>';
    }).join('');
    $('sight-ghat').innerHTML = DATA.ghats.map(function (g) {
      return '<option value="' + g.id + '">' + esc(pick(g.en, g.bn)) + '</option>';
    }).join('');
  }

  // ---- events ----
  document.querySelectorAll('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
      $('tab-' + btn.getAttribute('data-tab')).classList.add('active');
    });
  });
  $('langBtn').addEventListener('click', function () {
    state.lang = state.lang === 'en' ? 'bn' : 'en';
    save(); renderAll();
  });
  $('sp-search').addEventListener('input', renderSpecies);
  $('fav-only').addEventListener('change', renderSpecies);
  document.querySelectorAll('[data-type]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-type]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      spType = btn.getAttribute('data-type');
      renderSpecies();
    });
  });
  document.addEventListener('click', function (e) {
    var star = e.target.closest ? e.target.closest('[data-fav]') : null;
    if (star) {
      var id = star.getAttribute('data-fav');
      var i = state.favourites.indexOf(id);
      if (i >= 0) state.favourites.splice(i, 1); else state.favourites.push(id);
      save(); renderSpecies();
      return;
    }
    var mc = e.target.closest ? e.target.closest('[data-month]') : null;
    if (mc) {
      pickedMonth = parseInt(mc.getAttribute('data-month'), 10);
      $('month-pick').value = String(pickedMonth);
      renderSeasons();
    }
  });
  $('month-pick').addEventListener('change', function () {
    pickedMonth = parseInt($('month-pick').value, 10);
    renderSeasons();
  });
  $('plan-ghat').addEventListener('change', renderEstimate);
  $('plan-group').addEventListener('input', renderEstimate);
  $('plan-students').addEventListener('input', renderEstimate);
  $('check-list').addEventListener('change', function (e) {
    var cb = e.target.closest ? e.target.closest('[data-check]') : null;
    if (!cb) return;
    state.checklist[cb.getAttribute('data-check')] = cb.checked;
    save(); renderChecklistVerdict();
  });
  $('check-reset').addEventListener('click', function () {
    state.checklist = {}; save(); renderChecklist();
  });
  $('quiz-start').addEventListener('click', startQuiz);
  $('sight-add').addEventListener('click', function () {
    var msg = $('sight-msg');
    var today = new Date();
    var todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    var s = {
      date: $('sight-date').value,
      species: $('sight-species').value,
      ghat: $('sight-ghat').value,
      note: $('sight-note').value.trim()
    };
    var errs = LOGIC.validateSighting(s, todayStr, DATA.species.map(function (v) { return v.id; }), DATA.ghats.map(function (g) { return g.id; }));
    if (errs.length) {
      msg.textContent = errs.map(function (k) { return t(k); }).join(' ');
      msg.className = 'msg err';
      return;
    }
    state.sightings.unshift(s);
    save(); renderSightings();
    $('sight-note').value = '';
    msg.textContent = t('added'); msg.className = 'msg okm';
  });
  $('my-export').addEventListener('click', function () {
    var msg = $('io-msg');
    if (!state.sightings.length && !state.favourites.length) {
      msg.textContent = t('exportEmpty'); msg.className = 'msg err'; return;
    }
    $('io-box').value = JSON.stringify({ app: DATA.app, exported: new Date().toISOString().slice(0, 10), state: { favourites: state.favourites, sightings: state.sightings, checklist: state.checklist, quizBest: state.quizBest } }, null, 2);
    msg.textContent = ''; msg.className = 'msg';
  });
  $('my-import').addEventListener('click', function () {
    var msg = $('io-msg');
    var obj;
    try { obj = JSON.parse($('io-box').value); } catch (e) { msg.textContent = t('importBad'); msg.className = 'msg err'; return; }
    var bad = LOGIC.validateImport(obj);
    if (bad) { msg.textContent = t(bad); msg.className = 'msg err'; return; }
    var st = obj.state;
    state.favourites = st.favourites || [];
    state.sightings = st.sightings || [];
    state.checklist = st.checklist || {};
    if (typeof st.quizBest === 'number') state.quizBest = st.quizBest;
    save(); renderAll();
    msg.textContent = t('importOk'); msg.className = 'msg okm';
  });
  $('my-erase').addEventListener('click', function () {
    var msg = $('io-msg');
    var ans = window.prompt(t('eraseConfirm'), '');
    if (ans === null) return;
    if (ans.trim() !== 'DELETE') { msg.textContent = t('eraseConfirm'); msg.className = 'msg err'; return; }
    state = { lang: state.lang, favourites: [], sightings: [], checklist: {}, quizBest: 0, quiz: null };
    save(); renderAll();
    $('io-box').value = '';
    msg.textContent = t('deleted'); msg.className = 'msg okm';
  });

  renderAll();
})();
