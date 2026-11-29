/* Sudoku app: UI, game state, settings, stats. Online features live in online.js. */
(function () {
  'use strict';
  var C = SudokuCore, I = I18N;
  function t(k) { return I.t(k); }

  /* shop strings (fallback so the shop never shows raw keys) */
  (function () {
    var F = {
      zh: { shop: '道具商店', shopTip: '联网对战中最多可用 3 个道具。钻石靠通关赚取。', owned: '拥有', notEnoughGems: '钻石不够', it_hint: '提示卡', it_hintD: '自动填对 1 格，并造成伤害', it_shield: '护盾', it_shieldD: '挡住下一次受到的攻击', it_heal: '回血药', it_healD: '恢复 30 点血量', it_freeze: '冰冻', it_freezeD: '对手 4 秒内无法输入', it_bomb: '炸弹', it_bombD: '炸飞对手一个宫格已填的数字，并扣 6 血', it_smoke: '烟雾弹', it_smokeD: '对手一个宫格被浓雾遮住 8 秒' },
      en: { shop: 'Item shop', shopTip: 'Up to 3 items per online battle. Earn gems by winning games.', owned: 'Owned', notEnoughGems: 'Not enough gems', it_hint: 'Hint card', it_hintD: 'Fills one correct cell and deals damage', it_shield: 'Shield', it_shieldD: 'Blocks the next incoming hit', it_heal: 'Heal potion', it_healD: 'Restores 30 HP', it_freeze: 'Freeze', it_freezeD: 'Opponent cannot input for 4 seconds', it_bomb: 'Bomb', it_bombD: 'Wipes the opponent\'s filled digits in one box, -6 HP', it_smoke: 'Smoke bomb', it_smokeD: 'Covers one opponent box in fog for 8s' },
      ru: { shop: 'Магазин', shopTip: 'До 3 предметов за онлайн-бой. Кристаллы дают за победы.', owned: 'Есть', notEnoughGems: 'Не хватает кристаллов', it_hint: 'Подсказка', it_hintD: 'Ставит верную цифру и наносит урон', it_shield: 'Щит', it_shieldD: 'Блокирует следующий удар', it_heal: 'Лечение', it_healD: '+30 здоровья', it_freeze: 'Заморозка', it_freezeD: 'Соперник не может вводить 4 секунды', it_bomb: 'Бомба', it_bombD: 'Стирает цифры соперника в одном блоке, -6 здоровья', it_smoke: 'Дымовая шашка', it_smokeD: 'Закрывает блок соперника дымом на 8 с' },
      kk: { shop: 'Дүкен', shopTip: 'Онлайн шайқаста 3 затқа дейін. Гемдерді жеңіспен табасыз.', owned: 'Бар', notEnoughGems: 'Гем жеткіліксіз', it_hint: 'Кеңес картасы', it_hintD: 'Бір ұяшықты дұрыс толтырып, зақым келтіреді', it_shield: 'Қалқан', it_shieldD: 'Келесі соққыны тоқтатады', it_heal: 'Дәрі', it_healD: '30 өмір қосады', it_freeze: 'Мұздату', it_freezeD: 'Қарсылас 4 секунд енгізе алмайды', it_bomb: 'Бомба', it_bombD: 'Қарсылас блогындағы цифрларды өшіреді, -6 өмір', it_smoke: 'Түтін бомбасы', it_smokeD: 'Қарсылас блогын 8 сек түтінмен жабады' }
    };
    Object.keys(F).forEach(function (l) { if (!I.T[l]) return; Object.keys(F[l]).forEach(function (k) { if (!I.T[l][k]) I.T[l][k] = F[l][k]; }); });
  })();
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  function newPlayerId() {
    var al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += al.charAt(Math.floor(Math.random() * al.length));
    return 'Player-' + s;
  }
  var settings = Object.assign({ theme: 'dark', themeSet: false, showErrors: true, highlightSame: true, autoNotes: true, showTimer: true, sound: true, effects: true, flyFx: 'cyber', name: '', playerId: '' }, LS.get('sdk_settings', {}));
  if (!settings.themeSet) settings.theme = 'dark';
  if (!settings.playerId) { settings.playerId = newPlayerId(); LS.set('sdk_settings', settings); }
  function displayName() { return (settings.name || '').trim().slice(0, 20) || settings.playerId; }
  function ico(id, cls) { return '<svg class="ic ' + (cls || '') + '"><use href="#' + id + '"/></svg>'; }
  var stats = Object.assign({ wins: { easy: 0, medium: 0, hard: 0 }, best: {}, streak: 0, lastDaily: '', dailyDone: {}, gems: 0, items: {}, car: 0, easyDay: '', easyN: 0 }, LS.get('sdk_stats', {}));
  if (stats.sz !== 2) { stats.sz = 2; stats.best = {}; stats.wins = { easy: 0, medium: 0, hard: 0 }; LS.set('sdk_stats', stats); LS.del('sdk_save'); }
  function saveSettings() { LS.set('sdk_settings', settings); }
  function saveStats() { LS.set('sdk_stats', stats); }

  var G = null;          // current game
  var current = 'home';  // current screen
  var cells = [];
  var deferredPrompt = null;

  /* ---------- helpers ---------- */
  function fmt(secs) {
    var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    var mm = (m < 10 ? '0' : '') + m, ss = (s < 10 ? '0' : '') + s;
    return h ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /* ---------- modal ---------- */
  function closeModal() { $('#modal').classList.remove('open'); }
  function showInfo(o) {
    $('#modal-title').textContent = o.title || '';
    var body = $('#modal-body'); body.innerHTML = '';
    (o.body || []).forEach(function (n) {
      if (typeof n === 'string') body.appendChild(el('p', '', n)); else body.appendChild(n);
    });
    var act = $('#modal-actions'); act.innerHTML = '';
    (o.buttons || []).forEach(function (b) {
      var x = el('button', 'btn ' + (b.cls || 'ghost'), b.label); x.type = 'button';
      x.onclick = function () { closeModal(); if (b.onClick) b.onClick(); };
      act.appendChild(x);
    });
    $('#modal').classList.add('open');
  }

  function ask(msg, yes) { showInfo({ title: msg, body: [], buttons: [{ label: t('cancel'), cls: 'ghost' }, { label: t('ok'), cls: 'primary', onClick: yes }] }); }

  /* ---------- theme ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var th = settings.theme === 'auto' ? (mq && mq.matches ? 'dark' : 'light') : settings.theme;
    document.documentElement.setAttribute('data-theme', th);
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', th === 'dark' ? '#0c1020' : '#eef1f9');
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);

  /* ---------- screens ---------- */
  function show(name) {
    current = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === 'screen-' + name); });
    var scr = $('#screen-' + name); if (scr) scr.scrollTop = 0;
    if (name === 'home') renderHome();
    if (name === 'shop') renderShop();
    if (name === 'board' && window.Online) window.Online.renderBoard();
  }

  /* ---------- stats / home ---------- */
  function computeStreak() {
    var today = C.dailySeed(), y = C.dailySeed(Date.now() - 86400000);
    return (stats.lastDaily === today || stats.lastDaily === y) ? stats.streak : 0;
  }
  function statBox(label, value, icon, color) {
    var d = el('div', 'stat');
    if (icon) { d.innerHTML = ico(icon); d.firstChild.style.color = color || 'var(--muted)'; }
    d.appendChild(el('b', '', value)); d.appendChild(el('span', '', label)); return d;
  }
  function buildLangMenu() {
    var m = $('#lang-menu'); m.innerHTML = '';
    I.LANGS.forEach(function (l) {
      var on = l[0] === I.get();
      var b = el('button', 'lang-item' + (on ? ' on' : ''), ''); b.type = 'button'; b.setAttribute('role', 'option');
      b.innerHTML = '<span>' + l[1] + '</span>' + (on ? ico('i-check') : '');
      b.onclick = function () { closeLangMenu(); if (!on) setLang(l[0]); };
      m.appendChild(b);
    });
  }
  function closeLangMenu() { var m = $('#lang-menu'); if (m && !m.hidden) { m.hidden = true; $('#btn-lang').setAttribute('aria-expanded', 'false'); } }
  function toggleLangMenu() {
    var m = $('#lang-menu'), open = m.hidden;
    if (open) buildLangMenu();
    m.hidden = !open; $('#btn-lang').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  /* ---------- gems & car ---------- */
  var GEM_BASE = { easy: 5, medium: 10, hard: 20 };
  function gemAmount(mode, diff, hints, streak) {
    var a;
    if (mode === 'daily') a = 15 + 2 * Math.min(streak || 0, 5);
    else if (diff === 'easy') {
      var d = C.dailySeed();
      if (stats.easyDay !== d) { stats.easyDay = d; stats.easyN = 0; }
      stats.easyN++;
      a = stats.easyN <= 5 ? 5 : 1;
    } else a = GEM_BASE[diff] || 5;
    if (hints > 0) a = Math.max(1, Math.floor(a / 2));
    return a;
  }
  function addGems(n) { stats.gems = (stats.gems || 0) + n; }
  function renderGems() { $('#gem-txt').textContent = stats.gems || 0; }

  function renderHome() {
    $('#lang-label').textContent = I.LANGS.filter(function (l) { return l[0] === I.get(); })[0][1];
    var sv = LS.get('sdk_save', null);
    var cont = $('#btn-continue');
    if (sv) {
      cont.hidden = false;
      $('#cont-text').innerHTML = '<span class="g1">' + t('continueGame') + ' · ' + (sv.mode === 'daily' ? t('daily') : t(sv.diff)) + '</span><span class="g2">' + ico('i-timer') + fmt(Math.floor(sv.ms / 1000)) + '</span>';
    } else cont.hidden = true;
    var today = C.dailySeed();
    var done = stats.dailyDone[today] !== undefined;
    $('#daily-title').textContent = t('daily') + ' · ' + today.slice(5).replace('-', '/');
    $('#daily-go').hidden = done;
    var stk = computeStreak();
    $('#streak-txt').textContent = stk > 0 ? t('streakDays').replace('{n}', stk) : t('streakNone');
    ['easy', 'medium', 'hard'].forEach(function (d) { var e = $('#best-' + d); if (e) e.textContent = stats.best[d] !== undefined ? t('bestShort') + ' ' + fmt(stats.best[d]) : ''; });
    $('#daily-check').hidden = !done;
    var g = $('#stats-grid'); g.innerHTML = '';
    var total = stats.wins.easy + stats.wins.medium + stats.wins.hard;
    g.appendChild(statBox(t('wins'), String(total), 'i-check', '#8fa3c8'));
    g.appendChild(statBox(t('streak'), String(computeStreak()), 'i-flame', '#ff8a4c'));
    g.appendChild(statBox(t('best') + ' · ' + t('medium'), stats.best.medium !== undefined ? fmt(stats.best.medium) : '00:00', 'i-timer', '#9aa5c0'));
    renderGems();
    buildLangMenu();
    updateInstallBtn();
  }
  function renderMyBest(container) {
    container.innerHTML = '';
    ['easy', 'medium', 'hard'].forEach(function (d) {
      container.appendChild(statBox(t(d), stats.best[d] !== undefined ? fmt(stats.best[d]) : '–'));
    });
  }

  /* ---------- game core ---------- */
  function makeGame(mode, diff, seed) {
    var gen = C.generate(seed, diff);
    var g = {
      mode: mode, diff: diff, seed: seed,
      puz: gen.puzzle.split('').map(Number), sol: gen.solution.split('').map(Number),
      n: gen.n, geo: C.geom(gen.n), notes: new Array(gen.n * gen.n).fill(0), hist: [], sel: null, notesMode: false,
      mist: 0, hints: 0, ms: 0, last: Date.now(), finished: false, paused: false, replay: false
    };
    g.cur = g.puz.slice();
    return g;
  }
  function firstEmpty(g) { for (var i = 0; i < g.n * g.n; i++) if (!g.puz[i]) return i; return null; }

  function enterGame(g) {
    G = g; G.last = Date.now();
    if (G.sel === null) G.sel = firstEmpty(G);
    $('#battle-bar').hidden = G.mode !== 'battle';
    $('#g-pause').hidden = G.mode === 'battle';
    $('#g-restart').hidden = G.mode === 'battle';
    $('#g-pause').innerHTML = ico(G.paused ? 'i-play' : 'i-pause');
    $('#pause-overlay').hidden = !G.paused;
    setBattleBars(G.mode === 'battle' ? 100 : 0, G.mode === 'battle' ? 100 : 0);
    renderItemBar(); renderChat();
    $$('.smoke-ov, .freeze-ov, .blast-ring').forEach(function (e) { e.remove(); });
    var bw0 = $('#board-wrap'); if (bw0) bw0.classList.remove('shield-on');
    show('game');
    renderAll();
  }

  function newGame(diff) {
    var seed = C.randomSeed();
    var g = makeGame('solo', diff, seed);
    enterGame(g); save();
    if (window.Track) Track.log('start', { mode: 'solo', diff: diff });
  }
  function startDaily(replay) {
    var g = makeGame('daily', 'medium', C.dailySeed());
    g.replay = !!replay;
    enterGame(g); save();
    if (window.Track && !replay) Track.log('start', { mode: 'daily', diff: 'medium' });
  }
  function startBattleGame(o) {
    var g = makeGame('battle', o.diff, o.seed);
    g.battle = o; g.hp = 100; g.oppHp = 100; g.dealt = {}; g.scorch = {}; g.smoke = null; g.shield = false;
    var empt = 0; for (var q = 0; q < g.n * g.n; q++) if (!g.puz[q]) empt++;
    g.base = 50 / Math.max(1, empt); g.ub = 50 / (3 * g.n);
    enterGame(g);
  }

  function save() {
    if (!G || G.finished || G.mode === 'battle') return;
    tick();
    LS.set('sdk_save', {
      v: 2, mode: G.mode, diff: G.diff, seed: G.seed, cur: G.cur.join(''), notes: G.notes,
      mist: G.mist, hints: G.hints, ms: G.ms, replay: G.replay
    });
  }
  function loadSave() {
    var s = LS.get('sdk_save', null); if (!s || s.v !== 2) { LS.del('sdk_save'); return; }
    var g = makeGame(s.mode, s.diff, s.seed);
    g.cur = String(s.cur).split('').map(Number);
    g.notes = s.notes || g.notes; g.mist = s.mist || 0; g.hints = s.hints || 0; g.ms = s.ms || 0; g.replay = !!s.replay;
    enterGame(g);
  }

  /* timer */
  function running() { return G && !G.finished && !G.paused && current === 'game'; }
  function tick() {
    if (!G) return;
    var now = Date.now();
    if (running()) G.ms += now - G.last;
    G.last = now;
  }
  setInterval(function () {
    if (!G) return;
    tick();
    $('#g-timer').textContent = fmt(Math.floor(G.ms / 1000));
  }, 250);

  function setPaused(p) {
    if (!G || G.finished || G.mode === 'battle') return;
    tick(); G.paused = p;
    $('#pause-overlay').hidden = !p;
    $('#g-pause').innerHTML = ico(p ? 'i-play' : 'i-pause');
    if (p) save();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G && !G.finished && current === 'game') { if (G.mode === 'battle') tick(); else setPaused(true); }
    else if (G) G.last = Date.now();
  });
  window.addEventListener('pagehide', function () { save(); });

  /* moves */
  function peersOf(i, fn) {
    var geo = G.geo;
    for (var p = 0; p < G.n * G.n; p++) {
      if (p !== i && (geo.ROW[p] === geo.ROW[i] || geo.COL[p] === geo.COL[i] || geo.BOX[p] === geo.BOX[i])) fn(p);
    }
  }
  function place(i, v, force) {
    var ch = [];
    ch.push([i, G.cur[i], G.notes[i]]);
    G.cur[i] = v; G.notes[i] = 0;
    if (v && !force && v !== G.sol[i]) G.mist++;
    if (v && settings.autoNotes) {
      var bit = 1 << (v - 1);
      peersOf(i, function (p) {
        if (G.notes[p] & bit) { ch.push([p, G.cur[p], G.notes[p]]); G.notes[p] &= ~bit; }
      });
    }
    pushHist(ch);
  }
  function pushHist(ch) { G.hist.push(ch); if (G.hist.length > 400) G.hist.shift(); }

  function input(v) {
    if (!G || G.finished || G.paused || G.sel === null) return;
    if (G.frozenUntil && Date.now() < G.frozenUntil) return;
    if (G.sel !== null && smokedAt(G.sel)) return;
    var i = G.sel;
    if (G.puz[i] || v > G.n) return;
    if (v === 0) {
      if (G.cur[i] === 0 && G.notes[i] === 0) return;
      pushHist([[i, G.cur[i], G.notes[i]]]); G.cur[i] = 0; G.notes[i] = 0;
    } else if (G.notesMode) {
      if (G.cur[i] !== 0) return;
      pushHist([[i, G.cur[i], G.notes[i]]]); G.notes[i] ^= (1 << (v - 1));
    } else {
      if (G.cur[i] === v) return;
      place(i, v, false); flyIn = { i: i, v: v, ok: v === G.sol[i] };
    }
    afterMove();
    if (flyIn) { var f = flyIn; flyIn = null; flyNum(f.i, f.v, f.ok); }
  }
  var flyIn = null, padFrom = null;
  /* ---------- flying-number engine (cyber laser / meteor / arcane) ---------- */
  var vfx = { cv: null, c: null, P: [], R: [], B: [], U: [], on: false };
  var FLYNAMES = {
    zh: { t: '数字飞行特效', cyber: '⚡激光', meteor: '☄️陨石', arcane: '🔮魔法', classic: '经典' },
    en: { t: 'Number fly effect', cyber: '⚡Laser', meteor: '☄️Meteor', arcane: '🔮Arcane', classic: 'Classic' },
    ru: { t: 'Полёт цифры', cyber: '⚡Лазер', meteor: '☄️Метеор', arcane: '🔮Магия', classic: 'Классика' },
    kk: { t: 'Сан ұшу эффектісі', cyber: '⚡Лазер', meteor: '☄️Метеор', arcane: '🔮Сиқыр', classic: 'Классика' }
  };
  var flyCombo = 0;
  function flyName(k) { var l = document.documentElement.lang; return (FLYNAMES[l] || FLYNAMES.en)[k]; }
  function vfxInit() {
    if (vfx.cv && vfx.cv.isConnected) return;
    var cv = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:997';
    document.body.appendChild(cv); vfx.cv = cv; vfx.c = cv.getContext('2d'); vfx.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!vfx.on) { vfx.on = true; requestAnimationFrame(vfxLoop); }
  }
  function vfxParticles(x, y, n, pal, sp, sz, g) {
    vfxInit();
    for (var k = 0; k < n; k++) { var a = Math.random() * 6.283, s = (1.8 + Math.random() * 5.2) * sp; vfx.P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: (2.2 + Math.random() * 3.8) * sz, col: pal[Math.floor(Math.random() * pal.length)], a: 1, d: .022 + Math.random() * .024, g: g }); }
  }
  function vfxRing(x, y, mr, col, lw, d) { vfxInit(); vfx.R.push({ x: x, y: y, r: 6, mr: mr, col: col, lw: lw, a: 1, d: d }); }
  function vfxBeam(x1, y1, x2, y2, col, w) { vfxInit(); vfx.B.push({ x1: x1, y1: y1, x2: x2, y2: y2, col: col, w: w, a: .95, d: .065 }); }
  function vfxPortal(x, y, ms, sz) { vfxInit(); vfx.U.push({ x: x, y: y, r: sz, ang: 0, t0: performance.now(), dur: ms + 320 }); }
  function vfxLoop(now) {
    var c = vfx.c; if (!c || !vfx.cv || !vfx.cv.isConnected) { vfx.on = false; return; }
    c.clearRect(0, 0, innerWidth, innerHeight); c.save(); c.globalCompositeOperation = 'lighter';
    var i;
    for (i = vfx.U.length - 1; i >= 0; i--) {
      var u = vfx.U[i], p = (now - u.t0) / u.dur; if (p >= 1) { vfx.U.splice(i, 1); continue; }
      var al = p < .2 ? p / .2 : p > .75 ? (1 - p) / .25 : 1, sc = p < .2 ? .4 + p / .2 * .6 : 1; u.ang += .07;
      c.save(); c.translate(u.x, u.y); c.rotate(u.ang); c.scale(sc, sc); c.globalAlpha = Math.max(0, al * .9); c.strokeStyle = '#c084fc'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, u.r, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, u.r * .78, 0, 6.283); c.stroke();
      for (var tt = 0; tt < 2; tt++) { c.save(); c.rotate(tt * Math.PI / 3); c.beginPath(); for (var k = 0; k < 3; k++) { var a = k * 6.283 / 3; if (k) c.lineTo(Math.cos(a) * u.r * .78, Math.sin(a) * u.r * .78); else c.moveTo(Math.cos(a) * u.r * .78, Math.sin(a) * u.r * .78); } c.closePath(); c.strokeStyle = '#e879f9'; c.stroke(); c.restore(); }
      c.restore();
    }
    for (i = vfx.B.length - 1; i >= 0; i--) { var b = vfx.B[i]; b.a -= b.d; if (b.a <= 0) { vfx.B.splice(i, 1); continue; } c.globalAlpha = b.a; c.strokeStyle = b.col; c.lineWidth = b.w * b.a; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x1, b.y1); c.lineTo(b.x2, b.y2); c.stroke(); }
    for (i = vfx.R.length - 1; i >= 0; i--) { var r = vfx.R[i]; r.r += (r.mr - r.r) * .16; r.a -= r.d; if (r.a <= 0) { vfx.R.splice(i, 1); continue; } c.globalAlpha = r.a; c.strokeStyle = r.col; c.lineWidth = r.lw * r.a; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.283); c.stroke(); }
    for (i = vfx.P.length - 1; i >= 0; i--) { var q = vfx.P[i]; q.x += q.vx; q.y += q.vy; q.vy += q.g; q.vx *= .96; q.vy *= .96; q.a -= q.d; if (q.a <= 0) { vfx.P.splice(i, 1); continue; } c.globalAlpha = q.a; c.fillStyle = q.col; c.beginPath(); c.arc(q.x, q.y, q.size * q.a, 0, 6.283); c.fill(); }
    c.restore();
    if (vfx.P.length || vfx.R.length || vfx.B.length || vfx.U.length) requestAnimationFrame(vfxLoop); else { vfx.on = false; vfx.cv.remove(); vfx.cv = null; }
  }
  function boardShake(heavy) {
    var w = $('#board-wrap'); if (!w || !w.animate) return;
    var m = heavy ? 6 : 3;
    w.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + -m + 'px,' + m * .8 + 'px)' }, { transform: 'translate(' + m + 'px,' + -m * .7 + 'px)' }, { transform: 'translate(' + -m * .6 + 'px,' + -m * .5 + 'px)' }, { transform: 'translate(' + m * .5 + 'px,' + m * .5 + 'px)' }, { transform: 'translate(0,0)' }], { duration: heavy ? 420 : 240, easing: 'ease-out' });
  }
  function flyNum(i, v, ok, kind) {
    var mode = settings.flyFx || 'cyber';
    if (settings.effects === false || !padFrom) return;
    if (mode === 'classic') { flyNumClassic(i, v, ok); return; }
    var cell = $('#board .cell[data-i="' + i + '"]'); if (!cell || !cell.animate) return;
    var cr = cell.getBoundingClientRect(), pr = padFrom, n = G.n, fs = Math.max(26, parseFloat(getComputedStyle(cell).fontSize) || 28);
    var sx = pr.left + pr.width / 2, sy = pr.top + pr.height / 2, ex = cr.left + cr.width / 2, ey = cr.top + cr.height / 2;
    var hint = kind === 'hint', dur = mode === 'cyber' ? 320 : 400;
    flyCombo = ok ? flyCombo + 1 : 0; var boost = Math.min(2.2, 1 + flyCombo * .15);
    var startCol = { cyber: '#38bdf8', meteor: '#f97316', arcane: '#c084fc' }[mode];
    cell.classList.add('fly-hide');
    vfxRing(sx, sy, 44 * boost, startCol, 3.5, .045);
    if (mode === 'arcane') vfxPortal(ex, ey, dur, cr.width * .62);
    var mx = (sx + ex) / 2, my = (sy + ey) / 2, dx = ex - sx, cx, cy;
    if (mode === 'meteor') { cx = mx + (dx >= 0 ? -65 : 65); cy = Math.min(sy, ey) - 95; }
    else if (mode === 'arcane') { cx = mx + (dx >= 0 ? 50 : -50); cy = my - 25; }
    else { cx = mx + (dx >= 0 ? -24 : 24); cy = my - 14; }
    var fl = document.createElement('div'); fl.className = 'fly-n fly-' + mode + (ok ? '' : ' fly-bad'); fl.textContent = v;
    var sz = fs * 1.15; fl.style.cssText = 'font-size:' + sz + 'px;width:' + sz * 1.3 + 'px;height:' + sz * 1.3 + 'px;line-height:' + sz * 1.3 + 'px;left:' + (sx - sz * .65) + 'px;top:' + (sy - sz * .65) + 'px';
    document.body.appendChild(fl);
    var t0 = performance.now(), px = sx, py = sy;
    function ease(t) { return mode === 'meteor' ? (t < .4 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) : 1 - Math.pow(1 - t, 3); }
    function step(now) {
      var rp = Math.min(1, (now - t0) / dur), t = ease(rp), o = 1 - t;
      var x = o * o * sx + 2 * o * t * cx + t * t * ex, y = o * o * sy + 2 * o * t * cy + t * t * ey, sc = 1 + Math.sin(rp * Math.PI) * .42 * boost, rot = 0;
      if (mode === 'meteor') { rot = rp * 360; vfxParticles(x, y, 2, ['#fef08a', '#f97316', '#ef4444'], .45, 1.1, .02); vfxBeam(px, py, x, y, '#f97316', 10 * boost); }
      else if (mode === 'cyber') { rot = Math.sin(rp * Math.PI) * (dx >= 0 ? 10 : -10); vfxBeam(px, py, x, y, hint ? '#34d399' : ok ? '#38bdf8' : '#f87171', 8 * boost); if (Math.random() < .65) vfxParticles(x, y, 1, ['#bae6fd', '#38bdf8', '#818cf8'], .35, .75, 0); }
      else { if (rp > .35 && rp < .65) sc *= .55; vfxParticles(x, y, 2, ['#f3e8ff', '#c084fc', '#e879f9'], .4, .85, -.02); }
      fl.style.left = (x - sz * .65) + 'px'; fl.style.top = (y - sz * .65) + 'px'; fl.style.transform = 'scale(' + sc + ') rotate(' + rot + 'deg)';
      px = x; py = y;
      if (rp < 1) requestAnimationFrame(step); else { fl.remove(); land(); }
    }
    requestAnimationFrame(step);
    function land() {
      cell.classList.remove('fly-hide');
      var col = ok ? (hint ? '#10b981' : '#3b82f6') : '#ef4444', cm = Math.min(2, 1 + (flyCombo - 1) * .15), rd = cr.width;
      cell.animate([{ transform: 'scale(1.2)', boxShadow: '0 0 0 0 ' + col }, { transform: 'scale(.94)', offset: .45 }, { transform: 'scale(1)', boxShadow: '0 0 0 12px transparent' }], { duration: 380, easing: 'ease-out' });
      if (!ok) { vfxRing(ex, ey, rd * .9, '#ef4444', 4.5, .04); vfxParticles(ex, ey, 16, ['#fca5a5', '#ef4444', '#b91c1c'], 1.1, 1.1, .15); boardShake(false); return; }
      if (mode === 'cyber') {
        boardShake(false); vfxRing(ex, ey, rd * 1.1 * cm, '#38bdf8', 5, .032); vfxParticles(ex, ey, Math.round(18 * cm), ['#ffffff', '#38bdf8', '#3b82f6', '#818cf8'], 1.15, 1.05, .06);
        var r0 = Math.floor(i / n), c0 = i % n;
        for (var q = 0; q < n * n; q++) { var rr = Math.floor(q / n), cc = q % n; if (q === i || (rr !== r0 && cc !== c0)) continue; var ce = $('#board .cell[data-i="' + q + '"]'); if (ce) ce.animate([{ boxShadow: 'inset 0 0 16px 3px rgba(56,189,248,.85)' }, { boxShadow: 'inset 0 0 0 0 rgba(56,189,248,0)' }], { duration: 520, delay: (Math.abs(rr - r0) + Math.abs(cc - c0)) * 45, easing: 'ease-out' }); }
      } else if (mode === 'meteor') {
        boardShake(true); vfxRing(ex, ey, rd * 1.3 * cm, '#f97316', 6.5, .028); vfxRing(ex, ey, rd * .8 * cm, '#fef08a', 4, .04); vfxParticles(ex, ey, Math.round(24 * cm), ['#fef08a', '#fb923c', '#ef4444', '#dc2626'], 1.35, 1.25, .18);
        if (flyCombo >= 2) floatLabel('💥 CRITICAL ×' + flyCombo, 30, '#f97316');
      } else {
        vfxRing(ex, ey, rd * 1.15 * cm, '#c084fc', 4.5, .03); vfxRing(ex, ey, rd * .7 * cm, '#f0abfc', 3, .042); vfxParticles(ex, ey, Math.round(20 * cm), ['#fae8ff', '#d8b4fe', '#c084fc', '#818cf8'], 1, 1.1, -.04);
      }
    }
    setTimeout(function () { cell.classList.remove('fly-hide'); }, dur + 250);
  }

  function flyNumClassic(i, v, ok) {
    if (settings.effects === false || !padFrom) return;
    var cell = $('#board .cell[data-i="' + i + '"]'); if (!cell || !cell.animate) return;
    var cr = cell.getBoundingClientRect(), pr = padFrom, cs = getComputedStyle(cell), fs = parseFloat(cs.fontSize) || 28;
    var x0 = pr.left + pr.width / 2, y0 = pr.top + pr.height / 2, x1 = cr.left + cr.width / 2, y1 = cr.top + cr.height / 2;
    var col = ok ? '#4f6ef0' : '#ef4444', dur = 340, arc = -Math.min(90, Math.abs(y1 - y0) * .35 + 30);
    var held = cell.firstElementChild || cell; cell.classList.add('fly-hide');
    for (var k = 0; k < 4; k++) {
      (function (k) {
        var d = document.createElement('div'); d.textContent = v;
        d.style.cssText = 'position:fixed;left:' + (x0 - fs / 2) + 'px;top:' + (y0 - fs / 2) + 'px;width:' + fs + 'px;height:' + fs + 'px;line-height:' + fs + 'px;text-align:center;font-weight:800;font-size:' + fs + 'px;color:' + col + ';z-index:' + (998 - k) + ';pointer-events:none;will-change:transform,opacity;' + (k ? '' : 'text-shadow:0 0 12px ' + col + ',0 6px 10px rgba(0,0,0,.3)');
        document.body.appendChild(d);
        var dx = x1 - x0, dy = y1 - y0, s0 = .8;
        var a = d.animate([
          { transform: 'translate(0,0) scale(' + s0 + ') rotate(-200deg)', opacity: k ? .5 - k * .1 : 1 },
          { transform: 'translate(' + dx * .5 + 'px,' + (dy * .5 + arc) + 'px) scale(1.5) rotate(-80deg)', opacity: k ? .45 - k * .1 : 1, offset: .55 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1) rotate(0deg)', opacity: k ? 0 : 1 }
        ], { duration: dur, delay: k * 30, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' });
        a.onfinish = function () {
          d.remove();
          if (k === 0) {
            cell.classList.remove('fly-hide');
            cell.animate([{ transform: 'scale(1.18)', boxShadow: '0 0 0 0 ' + col }, { transform: 'scale(1)', boxShadow: '0 0 0 12px transparent' }], { duration: 360, easing: 'ease-out' });
            if (ok) { var ring = document.createElement('div'); ring.style.cssText = 'position:fixed;left:' + (x1 - 4) + 'px;top:' + (y1 - 4) + 'px;width:8px;height:8px;border-radius:50%;border:3px solid ' + col + ';z-index:997;pointer-events:none'; document.body.appendChild(ring); var ra = ring.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(' + (cr.width / 8 * 1.1) + ')', opacity: 0 }], { duration: 420, easing: 'ease-out' }); ra.onfinish = function () { ring.remove(); }; }
          }
        };
      })(k);
    }
    setTimeout(function () { cell.classList.remove('fly-hide'); }, dur + 160);
  }
  function undo() {
    if (!G || G.finished || G.paused || !G.hist.length) return;
    var ch = G.hist.pop();
    for (var k = ch.length - 1; k >= 0; k--) { G.cur[ch[k][0]] = ch[k][1]; G.notes[ch[k][0]] = ch[k][2]; }
    G.sel = ch[0][0];
    afterMove(true);
  }
  function hint() {
    if (!G || G.finished || G.paused) return;
    if (G.mode === 'battle') { toast(t('noHintsBattle')); return; }
    var i = G.sel;
    if (i === null || G.puz[i] || G.cur[i] === G.sol[i]) {
      var cand = [];
      for (var k = 0; k < G.n * G.n; k++) if (!G.puz[k] && G.cur[k] !== G.sol[k]) cand.push(k);
      if (!cand.length) return;
      i = cand[Math.floor(Math.random() * cand.length)];
    }
    place(i, G.sol[i], true);
    G.hints++; G.sel = i;
    afterMove();
    var hb = $('#t-hint'); if (hb) { padFrom = hb.getBoundingClientRect(); flyNum(i, G.sol[i], true, 'hint'); }
  }
  function restart() {
    if (!G || G.mode === 'battle') return;
    ask(t('confirmRestart'), doRestart);
  }
  function doRestart() {
    if (!G) return;
    G.cur = G.puz.slice(); G.notes = new Array(G.n * G.n).fill(0); G.hist = [];
    G.mist = 0; G.hints = 0; G.ms = 0; G.last = Date.now();
    G.finished = false; G.paused = false; G.notesMode = false; G.sel = firstEmpty(G);
    $('#pause-overlay').hidden = true;
    $('#g-pause').innerHTML = ico('i-pause');
    renderAll(); save();
  }
  function isSolved() { for (var i = 0; i < G.n * G.n; i++) if (G.cur[i] !== G.sol[i]) return false; return true; }
  function progressPct() {
    var total = 0, ok = 0;
    for (var i = 0; i < G.n * G.n; i++) if (!G.puz[i]) { total++; if (G.cur[i] === G.sol[i]) ok++; }
    return total ? Math.round(ok * 100 / total) : 100;
  }


  /* ---- sound (synthesised, no files) ---- */
  var AC = null, fxStreak = 0;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} } return AC; }
  function tone(f, t0, d, type, vol) {
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t0;
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol || .14, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d);
    o.connect(g); g.connect(a.destination); o.start(s); o.stop(s + d + .05);
  }
  function arp(notes, gap, d, type, vol) { notes.forEach(function (f, k) { tone(f, k * gap, d, type, vol); }); }
  var PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568];
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function bell(f, t0, d, vol) {
    var a = ac(); if (!a) return; var s = a.currentTime + t0, g = a.createGain(), o = a.createOscillator(), m = a.createOscillator(), mg = a.createGain();
    o.type = 'sine'; o.frequency.value = f; m.type = 'sine'; m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 1.6, s); mg.gain.exponentialRampToValueAtTime(1, s + d * .7);
    m.connect(mg); mg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol || .13, s + .006); g.gain.exponentialRampToValueAtTime(.0006, s + d);
    o.connect(g); g.connect(a.destination); o.start(s); m.start(s); o.stop(s + d + .05); m.stop(s + d + .05);
    tone(f * 2.76, t0, d * .45, 'sine', (vol || .13) * .3);
  }
  function marimba(f, t0, vol) { tone(f, t0, .28, 'sine', vol || .16); tone(f * 4, t0, .07, 'sine', (vol || .16) * .5); }
  function noise(t0, d, freq, q, vol, sweepTo) {
    var a = ac(); if (!a) return; var n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), data = buf.getChannelData(0);
    for (var k = 0; k < n; k++) data[k] = Math.random() * 2 - 1;
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), s = a.currentTime + t0;
    src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, s); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, s + d); f.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol || .1, s + d * .15); g.gain.exponentialRampToValueAtTime(.0005, s + d);
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(s); src.stop(s + d);
  }
  function kick(t0, vol) {
    var a = ac(); if (!a) return; var s = a.currentTime + t0, o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(160, s); o.frequency.exponentialRampToValueAtTime(40, s + .16); g.gain.setValueAtTime(vol || .3, s); g.gain.exponentialRampToValueAtTime(.001, s + .2);
    o.connect(g); g.connect(a.destination); o.start(s); o.stop(s + .22);
  }
  function sparkle(t0, n, vol) { for (var k = 0; k < n; k++) bell(rnd([1568, 1760, 2093, 2349, 2637, 3136]), t0 + k * (.04 + Math.random() * .04), .35, vol || .06); }
  function coin(t0) { tone(988, t0, .09, 'square', .07); tone(1319, t0 + .08, .45, 'square', .07); bell(1976, t0 + .08, .5, .07); }
  function sfx(name, v) {
    if (settings.sound === false) return;
    try {
      if (name === 'ok') marimba(PENT[((v || 1) - 1) % PENT.length], 0, .17);
      else if (name === 'bad') { tone(150, 0, .2, 'sawtooth', .1); tone(110, .09, .22, 'sawtooth', .09); kick(0, .18); }
      else if (name === 'line') {
        var k = Math.floor(Math.random() * 3);
        if (k === 0) [0, 2, 4, 5].forEach(function (x, n) { bell(PENT[x], n * .07, .5, .13); });
        else if (k === 1) { coin(0); sparkle(.15, 3, .05); }
        else { [0, 1, 2, 3, 4, 5, 6].forEach(function (x, n) { marimba(PENT[x], n * .045, .12); }); bell(1568, .32, .6, .1); }
      }
      else if (name === 'combo') {
        noise(0, .35, 800, 1.2, .07, 6000);
        [0, 2, 4, 5].forEach(function (x, n) { bell(PENT[x], .12 + n * .06, .7, .14); });
        bell(PENT[7], .42, 1, .12); sparkle(.4, 6, .06);
        if (Math.random() < .5) coin(.6);
      }
      else if (name === 'mega') {
        kick(0, .3); noise(0, .5, 1200, .8, .1, 8000);
        [0, 2, 3, 4, 5, 7, 8].forEach(function (x, n) { bell(PENT[x], .1 + n * .055, .9, .15); });
        [523, 659, 784, 1047].forEach(function (f) { tone(f, .5, .9, 'triangle', .07); });
        sparkle(.45, 14, .07); noise(.55, 1.1, 5000, .5, .08); coin(.9);
      }
      else if (name === 'streak') { coin(0); }
      else if (name === 'win') {
        kick(0, .35); kick(.45, .3); noise(0, .6, 1000, .7, .12, 9000);
        [523, 523, 523, 659, 784, 659, 784, 1047].forEach(function (f, n) { tone(f, .1 + n * .12, .35, 'square', .06); bell(f, .1 + n * .12, .8, .12); });
        [523, 659, 784, 1047, 1319].forEach(function (f) { tone(f, 1.1, 1.6, 'triangle', .08); bell(f, 1.1, 1.8, .1); });
        for (var c = 0; c < 18; c++) noise(1.1 + c * .09, .18, 2500 + Math.random() * 3000, .9, .05 + Math.random() * .03);
        sparkle(1.15, 24, .07); kick(1.1, .3); noise(1.1, 1.8, 6000, .4, .08);
      }
    } catch (e) { if (window.console) console.warn('sfx', e); }
  }
  function vib(p) { if (settings.effects === false) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function floatLabel(txt, size, color) {
    var wrap = $('#board-wrap'); if (!wrap || !wrap.animate) return;
    var lab = document.createElement('div'); lab.textContent = txt;
    lab.style.cssText = 'position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-weight:900;font-size:' + size + 'px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.45),0 0 18px ' + color + ';pointer-events:none;z-index:6;white-space:nowrap';
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    wrap.appendChild(lab);
    lab.animate([{ opacity: 0, transform: 'translate(-50%,-30%) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-60%) scale(1.15)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-110%) scale(1)' }], { duration: 950, easing: 'ease-out' }).onfinish = function () { lab.remove(); };
  }
  function flash(color) {
    var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:998;background:' + color;
    document.body.appendChild(d); if (!d.animate) { d.remove(); return; }
    d.animate([{ opacity: .45 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = function () { d.remove(); };
  }
  function fxCorrect(i) {
    fxStreak++;
    var units = fxUnits(i), n = units.length;
    sfx(n >= 3 ? 'mega' : n === 2 ? 'combo' : n === 1 ? 'line' : 'ok', G.cur[i]);
    if (settings.effects === false) return;
    if (!n && cells[i] && cells[i].el.animate) cells[i].el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: .4 }, { transform: 'scale(1)' }], { duration: 220 });
    if (n) celebrate(i, units);
    if (n >= 3) { flash('radial-gradient(circle,rgba(255,213,74,.9),rgba(255,213,74,0) 70%)'); confetti(70); }
    if (!n && fxStreak > 0 && fxStreak % 5 === 0) { floatLabel('🔥 ' + fxStreak, 30, '#ff9f43'); setTimeout(function () { sfx('streak'); }, 120); }
  }
  function fxMistake() {
    fxStreak = 0; sfx('bad'); vib(70);
    if (settings.effects === false) return;
    var b = $('#board'); if (b && b.animate) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 300 });
  }

  /* ---- completion effects ---- */
  function fxUnits(i) {
    var g = G.geo, out = [];
    [['ROW', '#ffd54a'], ['COL', '#4fc3f7'], ['BOX', '#66e08a']].forEach(function (u) {
      var key = u[0], list = [], ok = true;
      for (var k = 0; k < G.n * G.n; k++) if (g[key][k] === g[key][i]) { list.push(k); if (G.cur[k] !== G.sol[k]) ok = false; }
      if (ok) out.push({ list: list, color: u[1] });
    });
    return out;
  }
  function celebrate(i, units) {
    if (!cells || !cells[i] || !cells[i].el.animate) return;
    units = units || fxUnits(i); if (!units.length) return;
    var geo = G.geo;
    units.forEach(function (u) {
      u.list.slice().sort(function (a, b) { return Math.abs(a - i) - Math.abs(b - i); }).forEach(function (k, idx) {
        cells[k].el.animate([
          { transform: 'scale(1)', boxShadow: '0 0 0 0 ' + u.color, backgroundColor: u.color, offset: 0 },
          { transform: 'scale(1.22)', boxShadow: '0 0 14px 4px ' + u.color, backgroundColor: u.color, offset: .35, zIndex: 3 },
          { transform: 'scale(1)', boxShadow: '0 0 0 0 transparent', offset: 1 }
        ], { duration: 650, delay: idx * 50, easing: 'ease-out' });
      });
    });
    vib(units.length > 1 ? [25, 40, 25] : 25);
    floatLabel(units.length >= 3 ? 'PERFECT ×3 🌟' : units.length > 1 ? 'COMBO ×' + units.length + ' 🔥' : '✨', units.length > 1 ? 38 : 34, units[0].color);
  }
  function confetti(cnt) {
    var cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:999';
    var w = cv.width = innerWidth, h = cv.height = innerHeight, c = cv.getContext('2d'), cols = ['#ffd54a', '#4fc3f7', '#66e08a', '#ff7a8a', '#b388ff', '#ffffff'], P = [];
    for (var n = 0; n < (cnt || 140); n++) P.push({ x: w / 2, y: h * 0.4, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, col: cols[n % cols.length] });
    document.body.appendChild(cv); var t0 = Date.now();
    (function f() {
      var el = Date.now() - t0; c.clearRect(0, 0, w, h);
      P.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.max(0, 1 - el / 2600); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); c.restore(); });
      if (el < 2600) requestAnimationFrame(f); else cv.remove();
    })();
  }

  function afterMove(noWinCheck) {
    renderAll();
    if (!noWinCheck && G.sel !== null && !G.puz[G.sel] && G.cur[G.sel]) {
      if (G.cur[G.sel] === G.sol[G.sel]) fxCorrect(G.sel); else fxMistake();
    }
    if (G.mode === 'battle') {
      var sel = G.sel;
      if (!noWinCheck && sel !== null && !G.puz[sel] && G.cur[sel]) {
        if (G.cur[sel] !== G.sol[sel]) selfHit(8);
        else if (!G.dealt[sel]) {
          G.dealt[sel] = 1;
          var nu = fxUnits(sel).length, dmg = Math.max(1, Math.round(G.base + nu * G.ub));
          if (G.battle && G.battle.onHit) G.battle.onHit(dmg);
          if (!nu && settings.effects !== false) floatLabel('⚔️ -' + dmg, 26, '#ff7a4a');
        }
      }
    } else save();
    if (!noWinCheck && isSolved()) finish();
  }


  /* ---------- items & shop ---------- */
  var ITEMS = { hint: { ic: '💡', price: 3 }, shield: { ic: '🛡️', price: 4 }, heal: { ic: '💚', price: 3 }, freeze: { ic: '🧊', price: 5 }, bomb: { ic: '💣', price: 6 }, smoke: { ic: '🌫️', price: 4 } };
  var ITEM_ORDER = ['hint', 'shield', 'heal', 'freeze', 'bomb', 'smoke'], ITEM_LIMIT = 3;
  function itemCount(k) { return (stats.items && stats.items[k]) || 0; }
  var ITEM_COL = { hint: ['#ffe9a8', '#ffc94d'], shield: ['#cfe6ff', '#7fb6ff'], heal: ['#d3f5dc', '#5fd48a'], freeze: ['#d6f4ff', '#6fd3f2'], bomb: ['#ffd9c2', '#ff7a45'], smoke: ['#e3e8ef', '#9aa7b8'] };
  function renderShop() {
    $('#shop-gems').textContent = stats.gems || 0;
    var box = $('#shop-list'); box.innerHTML = '';
    ITEM_ORDER.forEach(function (k) {
      var it = ITEMS[k], card = el('div', 'shop-card'), col = ITEM_COL[k];
      card.style.setProperty('--c1', col[0]); card.style.setProperty('--c2', col[1]);
      var ic = el('div', 'shop-ic', it.ic); card.appendChild(ic);
      card.appendChild(el('b', 'shop-name', t('it_' + k)));
      card.appendChild(el('small', 'shop-desc', t('it_' + k + 'D')));
      card.appendChild(el('span', 'shop-own', t('owned') + ' ×' + itemCount(k)));
      var can = (stats.gems || 0) >= it.price, b = el('button', 'shop-buy', '💎 ' + it.price); b.type = 'button'; b.disabled = !can;
      b.addEventListener('click', function () {
        if ((stats.gems || 0) < it.price) { toast(t('notEnoughGems')); return; }
        stats.gems -= it.price; stats.items = stats.items || {}; stats.items[k] = itemCount(k) + 1; saveStats(); renderGems(); renderShop(); sfx('streak'); vib(20);
        var nc = $('#shop-list').children[ITEM_ORDER.indexOf(k)]; if (nc && nc.animate) nc.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: .4 }, { transform: 'scale(1)' }], { duration: 300 });
      });
      card.appendChild(b); box.appendChild(card);
    });
  }
  function renderItemBar() {
    var bar = $('#item-bar'); if (!bar) return;
    if (!G || G.mode !== 'battle') { bar.hidden = true; return; }
    bar.hidden = false; bar.innerHTML = '';
    ITEM_ORDER.forEach(function (k) {
      var b = el('button', 'item-btn', ITEMS[k].ic); b.type = 'button';
      var n = itemCount(k); b.appendChild(el('i', '', 'x' + n));
      b.setAttribute('data-k', k); b.disabled = n <= 0 || G.finished || (G.itemUsed || 0) >= ITEM_LIMIT || (k === 'heal' && G.hp >= 100);
      b.addEventListener('click', function () { useItem(k); });
      bar.appendChild(b);
    });
    var c = el('span', 'item-left', (ITEM_LIMIT - (G.itemUsed || 0)) + '/' + ITEM_LIMIT); bar.appendChild(c);
  }
  function useItem(k) {
    if (!G || G.mode !== 'battle' || G.finished || itemCount(k) <= 0 || (G.itemUsed || 0) >= ITEM_LIMIT) return;
    if (k === 'heal' && G.hp >= 100) return;
    if (k === 'hint') {
      var i = G.sel, cand = [];
      if (i === null || G.puz[i] || G.cur[i] === G.sol[i]) {
        for (var q = 0; q < G.n * G.n; q++) if (!G.puz[q] && G.cur[q] !== G.sol[q]) cand.push(q);
        if (!cand.length) return; i = cand[Math.floor(Math.random() * cand.length)];
      }
      place(i, G.sol[i], true); G.sel = i;
    } else if (k === 'shield') { setShield(true); floatLabel('🛡️', 40, '#4fc3f7'); }
    else if (k === 'heal') { G.hp = Math.min(100, G.hp + 30); setBattleBars(G.hp, null); if (G.battle && G.battle.onHp) G.battle.onHp(G.hp); floatLabel('💚 +30', 30, '#3fcf6a'); }
    else if (k === 'bomb' || k === 'smoke') {
      var bx = Math.floor(Math.random() * G.n); if (G.battle) { if (k === 'bomb' && G.battle.onBomb) G.battle.onBomb(bx); if (k === 'smoke' && G.battle.onSmoke) G.battle.onSmoke(bx); }
      var btnEl = $('#item-bar .item-btn[data-k="' + k + '"]'), ob = $('#bb-opp');
      if (btnEl && ob) { var r1 = btnEl.getBoundingClientRect(), r2 = ob.getBoundingClientRect(); flyEmoji(ITEMS[k].ic, r1.left + r1.width / 2, r1.top, r2.left + r2.width / 2, r2.top + 4, 520, function () { floatLabel(k === 'bomb' ? '💥' : '🌫️', 40, '#ff9f43'); }); }
    }
    else if (k === 'freeze') { if (G.battle && G.battle.onFreeze) G.battle.onFreeze(4); floatLabel('🧊', 40, '#8fd8ff'); }
    stats.items[k] = itemCount(k) - 1; G.itemUsed = (G.itemUsed || 0) + 1; saveStats(); sfx(k === 'freeze' ? 'combo' : 'line');
    if (k === 'hint') afterMove();
    renderItemBar();
  }

  function setShield(on) { G.shield = !!on; var w = $('#board-wrap'); if (w) w.classList.toggle('shield-on', !!on); }
  function flyEmoji(emoji, x0, y0, x1, y1, dur, done) {
    var d = document.createElement('div'); d.textContent = emoji;
    d.style.cssText = 'position:fixed;left:' + (x0 - 18) + 'px;top:' + (y0 - 18) + 'px;font-size:34px;z-index:997;pointer-events:none;filter:drop-shadow(0 8px 10px rgba(0,0,0,.35))';
    document.body.appendChild(d);
    if (!d.animate) { d.remove(); if (done) done(); return; }
    var a = d.animate([{ transform: 'translate(0,0) scale(.7) rotate(0deg)' }, { transform: 'translate(' + (x1 - x0) + 'px,' + (y1 - y0) + 'px) scale(1.3) rotate(540deg)' }], { duration: dur, easing: 'cubic-bezier(.2,.8,.3,1)' });
    a.onfinish = function () { d.remove(); if (done) done(); };
  }
  function boxRect(b) {
    var g = G.geo, n = G.n, r0 = 99, r1 = -1, c0 = 99, c1 = -1;
    for (var k = 0; k < n * n; k++) if (g.BOX[k] === b) { r0 = Math.min(r0, g.ROW[k]); r1 = Math.max(r1, g.ROW[k]); c0 = Math.min(c0, g.COL[k]); c1 = Math.max(c1, g.COL[k]); }
    return { r0: r0, r1: r1, c0: c0, c1: c1 };
  }
  function smokedAt(i) { return G && G.smoke && G.smoke.until > Date.now() && G.geo.BOX[i] === G.smoke.box; }

  /* ---- realistic blast & smoke (canvas particles) ---- */
  function blastFx(x, y, size) {
    var cv = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:996';
    document.body.appendChild(cv); var c = cv.getContext('2d'); c.scale(dpr, dpr);
    var P = [], r = Math.random, s = size;
    var k, a, sp;
    for (k = 0; k < 30; k++) { a = r() * 6.283; sp = 40 + r() * 200 * s / 150; P.push({ t: 'fire', x: x + (r() - .5) * s * .3, y: y + (r() - .5) * s * .3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: .5 + r() * .5, r0: s * (.14 + r() * .12), age: 0 }); }
    for (k = 0; k < 46; k++) { a = r() * 6.283; sp = 120 + r() * 380 * s / 150; P.push({ t: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: .6 + r() * .7, age: 0 }); }
    for (k = 0; k < 20; k++) { a = r() * 6.283; sp = 20 + r() * 70; P.push({ t: 'smoke', x: x + (r() - .5) * s * .6, y: y + (r() - .5) * s * .4, vx: Math.cos(a) * sp, vy: -30 - r() * 60, life: 1.2 + r() * .7, r0: s * (.18 + r() * .16), age: 0 }); }
    var t0 = performance.now(), last = t0;
    (function frame(now) {
      var dt = Math.min(.05, (now - last) / 1000), el = (now - t0) / 1000; last = now; c.clearRect(0, 0, W, H);
      if (el < .18) { c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(x, y, 0, x, y, s * 1.3); g.addColorStop(0, 'rgba(255,255,255,' + (1 - el / .18) + ')'); g.addColorStop(.5, 'rgba(255,200,100,' + (.6 * (1 - el / .18)) + ')'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, s * 1.3, 0, 6.283); c.fill(); }
      if (el < .5) { c.globalCompositeOperation = 'source-over'; c.beginPath(); c.arc(x, y, s * (.2 + el * 2.4), 0, 6.283); c.lineWidth = 6 * (1 - el / .5) + 1; c.strokeStyle = 'rgba(255,235,200,' + (.8 * (1 - el / .5)) + ')'; c.stroke(); }
      var alive = false;
      P.forEach(function (p) {
        p.age += dt; var u = p.age / p.life; if (u >= 1) return; alive = true;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.t === 'fire') {
          p.vx *= .93; p.vy *= .93; var rad = p.r0 * (.6 + u * 1.5); c.globalCompositeOperation = 'lighter';
          var col = u < .3 ? '255,235,160' : u < .6 ? '255,140,40' : '200,50,20', gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          gr.addColorStop(0, 'rgba(' + col + ',' + (.85 * (1 - u)) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, rad, 0, 6.283); c.fill();
        } else if (p.t === 'spark') {
          p.vy += 520 * dt; c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,' + (190 - u * 90) + ',60,' + (1 - u) + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke();
        } else {
          p.vx *= .97; p.vy *= .98; var rd = p.r0 * (.7 + u * 1.6); c.globalCompositeOperation = 'source-over';
          var gs = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rd); gs.addColorStop(0, 'rgba(45,45,50,' + (.6 * (1 - u)) + ')'); gs.addColorStop(1, 'rgba(60,60,66,0)'); c.fillStyle = gs; c.beginPath(); c.arc(p.x, p.y, rd, 0, 6.283); c.fill();
        }
      });
      if (alive || el < .5) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  function smokeFx(ov, w, h, sm) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), pad = Math.max(w, h) * .35, cw = w + pad * 2, ch = h + pad * 2, cv = document.createElement('canvas');
    cv.width = cw * dpr; cv.height = ch * dpr; cv.style.cssText = 'position:absolute;left:' + (-pad) + 'px;top:' + (-pad) + 'px;width:' + cw + 'px;height:' + ch + 'px;pointer-events:none';
    ov.appendChild(cv); var c = cv.getContext('2d'); c.scale(dpr, dpr);
    var P = [], cols = 6, rows = 5, cell = Math.max(w / cols, h / rows), k, r = Math.random;
    for (k = 0; k < 44; k++) { var gx = k % cols, gy = Math.floor(k / cols) % rows; P.push({ x: pad + (gx + .5) / cols * w + (r() - .5) * cell * .8, y: pad + (gy + .5) / rows * h + (r() - .5) * cell * .8, r: cell * (.75 + r() * .7), vx: (r() - .5) * 8, vy: (r() - .5) * 6, ph: r() * 6.283, sh: 196 + Math.floor(r() * 34), grow: 0 }); }
    var dens = 0, t0 = performance.now(), last = t0, alive = true;
    ov._smk = { disperse: function (px, py) { P.forEach(function (p) { var dx = p.x - (pad + px), dy = p.y - (pad + py), d = Math.hypot(dx, dy) || 1; p.vx += dx / d * 140; p.vy += dy / d * 140; }); } };
    (function frame(now) {
      if (!alive || !ov.isConnected) return;
      var dt = Math.min(.05, (now - last) / 1000), el = (now - t0) / 1000; last = now; c.clearRect(0, 0, cw, ch);
      var target = 1, rem = sm.until - Date.now(); if (rem < 1200) target = Math.min(target, Math.max(0, rem / 1200));
      dens += (target - dens) * Math.min(1, dt * 3.5); var grow = Math.min(1, el / .6);
      P.forEach(function (p) {
        p.ph += dt * .9; p.x += (p.vx + Math.sin(p.ph) * 5) * dt; p.y += (p.vy + Math.cos(p.ph * .8) * 4) * dt; p.vx *= .985; p.vy *= .985;
        var rad = p.r * (.5 + .5 * grow) * (1 + .06 * Math.sin(p.ph)), a = Math.min(1, dens * 1.15) * .92, sh = p.sh;
        var g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad); g.addColorStop(0, 'rgba(' + sh + ',' + (sh + 3) + ',' + (sh + 10) + ',' + a + ')'); g.addColorStop(.55, 'rgba(' + (sh - 28) + ',' + (sh - 24) + ',' + (sh - 14) + ',' + (a * .75) + ')'); g.addColorStop(1, 'rgba(150,158,172,0)');
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, rad, 0, 6.283); c.fill();
      });
      if (dens < .02 && (sm.taps <= 0 || rem <= 0)) { alive = false; return; }
      requestAnimationFrame(frame);
    })(t0);
    ov._stop = function () { alive = false; };
  }

  function receiveBomb(b) {
    if (!G || G.finished || G.mode !== 'battle') return;
    if (G.shield) { setShield(false); floatLabel('🛡️ ✕💣', 30, '#4fc3f7'); sfx('line'); renderItemBar(); return; }
    var wrap = $('#board-wrap'), r = boxRect(b), n = G.n, cx = (r.c0 + r.c1 + 1) / 2 / n, cy = (r.r0 + r.r1 + 1) / 2 / n, wr = wrap.getBoundingClientRect();
    flyEmoji('💣', wr.left + wr.width * cx, -30, wr.left + wr.width * cx, wr.top + wr.height * cy, 480, function () {
      var bpx = wr.width * ((r.c1 - r.c0 + 1) / n); if (settings.effects !== false) blastFx(wr.left + wr.width * cx, wr.top + wr.height * cy, Math.max(90, bpx * 1.1));
      var cnt = 0, now = Date.now();
      for (var k = 0; k < n * n; k++) if (G.geo.BOX[k] === b) { if (!G.puz[k]) { if (G.cur[k]) cnt++; G.cur[k] = 0; G.notes[k] = 0; } else G.scorch[k] = now + 6000; }
      G.hist = [];
      if (settings.effects !== false) { flash('rgba(255,120,40,.4)'); var bd = $('#board'); if (bd && bd.animate) bd.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-8px,6px) rotate(-1.2deg)' }, { transform: 'translate(8px,-5px) rotate(1.2deg)' }, { transform: 'translate(-5px,-4px)' }, { transform: 'translate(0,0)' }], { duration: 420 }); floatLabel('💥 BOOM -' + cnt, 30, '#ff5a2a'); }
      sfx('mega'); vib([80, 40, 80]); renderAll();
      setTimeout(function () { if (G && !G.finished) renderAll(); }, 6100);
      G.hp = Math.max(0, G.hp - 6); setBattleBars(G.hp, null); if (G.battle && G.battle.onHp) G.battle.onHp(G.hp); if (G.hp <= 0) ko();
    });
  }
  function receiveSmoke(b) {
    if (!G || G.finished || G.mode !== 'battle') return;
    if (G.shield) { setShield(false); floatLabel('🛡️ ✕🌫️', 30, '#4fc3f7'); sfx('line'); renderItemBar(); return; }
    var wrap = $('#board-wrap'), r = boxRect(b), n = G.n;
    $$('.smoke-ov').forEach(function (e) { e.remove(); });
    var ov = el('div', 'smoke-ov'); ov.style.left = (r.c0 / n * 100) + '%'; ov.style.top = (r.r0 / n * 100) + '%'; ov.style.width = ((r.c1 - r.c0 + 1) / n * 100) + '%'; ov.style.height = ((r.r1 - r.r0 + 1) / n * 100) + '%';
    G.smoke = { box: b, until: Date.now() + 8000, taps: 2 };
    var sm = G.smoke;
    wrap.appendChild(ov);
    var ow = wrap.getBoundingClientRect(), bw = ow.width * (r.c1 - r.c0 + 1) / n, bh = ow.height * (r.r1 - r.r0 + 1) / n;
    smokeFx(ov, bw, bh, sm);
    sfx('combo'); vib(60);

    setTimeout(function () { if (G && G.smoke === sm) { sm.until = 0; } setTimeout(function () { ov.remove(); }, 1400); }, 8000);
  }

  function receiveFreeze(sec) {
    if (!G || G.finished || G.mode !== 'battle') return;
    G.frozenUntil = Date.now() + (sec || 4) * 1000;
    var wrap = $('#board-wrap'); if (!wrap) return;
    var ov = el('div', 'freeze-ov', '🧊'); wrap.appendChild(ov); sfx('mega'); vib(80);
    setTimeout(function () { ov.remove(); }, (sec || 4) * 1000);
  }

  /* ---- battle HP ---- */
  function hpColor(h) { return h > 60 ? '#3fcf6a' : h > 30 ? '#f2c14e' : '#ee5a50'; }
  function ko() {
    if (!G || G.finished) return;
    tick(); G.finished = true; renderAll(); sfx('bad');
    var secs = Math.floor(G.ms / 1000);
    if (G.battle && G.battle.onKo) G.battle.onKo(secs);
  }
  function selfHit(d) {
    if (!G || G.finished) return;
    G.hp = Math.max(0, G.hp - d); setBattleBars(G.hp, null);
    if (G.battle && G.battle.onHp) G.battle.onHp(G.hp);
    if (G.hp <= 0) ko();
  }
  function receiveHit(d) {
    if (!G || G.finished || G.mode !== 'battle') return;
    if (G.shield) { setShield(false); floatLabel('🛡️ 0', 30, '#4fc3f7'); sfx('line'); renderItemBar(); return; }
    G.hp = Math.max(0, G.hp - (d | 0)); setBattleBars(G.hp, null);
    if (settings.effects !== false) { flash('rgba(255,40,40,.35)'); var b = $('#board'); if (b && b.animate) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 }); floatLabel('💔 -' + (d | 0), 28, '#ff4d42'); }
    sfx('bad'); vib(50);
    if (G.battle && G.battle.onHp) G.battle.onHp(G.hp);
    if (G.hp <= 0) ko();
  }

  function finish() {
    tick(); G.finished = true; confetti(); sfx('win'); vib([60, 50, 60, 50, 120]);
    var secs = Math.floor(G.ms / 1000);
    G.score = secs + 30 * G.hints;
    renderAll();
    if (G.mode === 'battle') { if (G.battle && G.battle.onDone) G.battle.onDone(secs); return; }
    LS.del('sdk_save');
    var today = C.dailySeed();
    var counts = !G.replay, gain = 0;
    if (counts) {
      stats.wins[G.diff] = (stats.wins[G.diff] || 0) + 1;
      if (stats.best[G.diff] === undefined || G.score < stats.best[G.diff]) stats.best[G.diff] = G.score;
      if (G.mode === 'daily' && G.seed === today && stats.dailyDone[today] === undefined) {
        var y = C.dailySeed(Date.now() - 86400000);
        stats.streak = stats.lastDaily === y ? stats.streak + 1 : 1;
        stats.lastDaily = today; stats.dailyDone[today] = G.score;
        gain = gemAmount('daily', G.diff, G.hints, stats.streak);
      }
      if (G.mode !== 'daily') gain = gemAmount('solo', G.diff, G.hints, 0);
      addGems(gain);
      saveStats();
    }
    if (counts && window.Track) Track.log('finish', { mode: G.mode, diff: G.diff, secs: G.score });
    showWin(counts, gain);
  }

  function showWin(counts, gain) {
    var body = [];
    body.push(el('div', 'big-time', fmt(G.score)));
    body.push(t('mistakes') + ': ' + G.mist + (G.hints ? ' · ' + t('hintsUsed') + ': ' + G.hints + ' (+' + (30 * G.hints) + 's)' : ''));
    if (gain) body.push(el('div', 'gain', '+' + gain + ' 💎'));
    var canSubmit = counts && window.Online && window.Online.configured();
    if (canSubmit) {
      var msg = el('p', '', '');
      var retry = el('button', 'btn ghost', t('submit')); retry.type = 'button'; retry.hidden = true;
      body.push(msg); body.push(retry);
      var dayVal = (G.mode === 'daily' && G.seed === C.dailySeed()) ? G.seed : null;
      var modeVal = dayVal ? 'daily' : 'solo';
      var diffVal = G.diff, scoreVal = G.score, name = displayName();
      var send = function () {
        retry.hidden = true; msg.textContent = t('loading');
        window.Online.submitScore({ mode: modeVal, diff: diffVal, day: dayVal, name: name, secs: scoreVal }).then(function (r) {
          if (r === 'ok' || r === 'dup') msg.textContent = '✓ ' + t('submitted') + ' · ' + name;
          else { msg.textContent = t('submitFail'); retry.hidden = false; }
        });
      };
      retry.onclick = send; send();
    }
    var d = G.diff, mode = G.mode;
    var buttons = [{ label: t('home'), cls: 'ghost', onClick: function () { show('home'); } }];
    if (mode === 'solo') buttons.push({ label: t('again'), cls: 'primary', onClick: function () { newGame(d); } });
    showInfo({ title: t('win'), body: body, buttons: buttons });
  }

  /* ---------- rendering ---------- */
  var builtN = 0;
  function bcls(geo, i) {
    var r = geo.ROW[i], c = geo.COL[i], n = geo.n;
    return 'cell' + ((c + 1) % geo.bc === 0 && c !== n - 1 ? ' bR' : '') + ((r + 1) % geo.br === 0 && r !== n - 1 ? ' bB' : '');
  }
  function buildBoard(n) {
    if (builtN === n) return;
    builtN = n;
    var geo = C.geom(n), b = $('#board'), nc = n === 4 ? 2 : 3, nr = n === 4 ? 2 : (n === 6 ? 2 : 3);
    b.innerHTML = ''; cells = [];
    b.style.setProperty('--n', n);
    b.setAttribute('data-n', n);
    var notesHtml = '<span class="n" style="grid-template-columns:repeat(' + nc + ',1fr);grid-template-rows:repeat(' + nr + ',1fr)">';
    for (var k = 0; k < n; k++) notesHtml += '<i></i>';
    notesHtml += '</span>';
    for (var i = 0; i < n * n; i++) {
      var d = document.createElement('div');
      d.className = bcls(geo, i);
      d.setAttribute('data-i', i);
      d.innerHTML = '<span class="v"></span>' + notesHtml;
      b.appendChild(d);
      cells.push({ el: d, v: d.firstChild, ns: d.lastChild.children });
    }
    var pad = $('#pad');
    pad.innerHTML = ''; pad.style.setProperty('--n', n);
    for (var q = 1; q <= n; q++) {
      var bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'pad-btn'; bt.setAttribute('data-n', q);
      bt.innerHTML = '<span class="d">' + q + '</span><span class="r"></span>';
      pad.appendChild(bt);
    }
  }
  function bindBoard() {
    $('#board').addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.cell') : null;
      if (!c || !G || G.paused) return;
      G.sel = +c.getAttribute('data-i'); renderAll();
    });
    $('#pad').addEventListener('click', function (e) {
      var b2 = e.target.closest ? e.target.closest('.pad-btn') : null;
      if (b2 && !b2.disabled) { padFrom = b2.getBoundingClientRect(); input(+b2.getAttribute('data-n')); }
    });
  }

  function renderAll() {
    if (!G) return;
    buildBoard(G.n);
    var geo = G.geo, n = G.n;
    var sel = G.sel, selVal = sel !== null ? G.cur[sel] : 0;
    var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < n * n; i++) {
      var c = cells[i], v = G.cur[i], cls = bcls(geo, i);
      if (G.puz[i]) cls += ' given';
      if (sel !== null) {
        if (i === sel) cls += ' sel';
        else if (geo.ROW[i] === geo.ROW[sel] || geo.COL[i] === geo.COL[sel] || geo.BOX[i] === geo.BOX[sel]) cls += ' peer';
        if (i !== sel && selVal && v === selVal && settings.highlightSame) cls += ' same';
      }
      if (settings.showErrors && v && !G.puz[i] && v !== G.sol[i]) cls += ' err';
      if (G.scorch && G.scorch[i] > Date.now()) cls += ' scorch';
      if (v && v === G.sol[i]) counts[v]++;
      c.el.className = cls;
      c.v.textContent = v ? v : '';
      var nm = v ? 0 : G.notes[i];
      for (var k = 0; k < n; k++) c.ns[k].textContent = (nm >> k) & 1 ? k + 1 : '';
    }
    var pads = $$('.pad-btn');
    for (var q = 1; q <= n; q++) {
      var rem = n - counts[q];
      pads[q - 1].querySelector('.r').textContent = rem > 0 ? rem : '';
      pads[q - 1].disabled = rem <= 0 || G.finished;
    }
    $('#g-mist').textContent = G.mist;
    $('#g-hintct').textContent = G.mode === 'battle' ? '' : t('hint') + ': ' + G.hints;
    $('#g-title').textContent = G.mode === 'daily' ? t('daily') + ' · ' + G.seed : (G.mode === 'battle' ? t('online') + ' · ' : '') + (G.mode === 'daily' ? '' : t(G.diff));
    $('#t-notes').classList.toggle('on', G.notesMode);
    $('#t-undo').disabled = !G.hist.length;
    $('#t-hint').disabled = G.mode === 'battle';
    $('#g-timer').hidden = !settings.showTimer;
    $('#g-timer').textContent = fmt(Math.floor(G.ms / 1000));
  }

  function setBattleBars(you, opp) {
    if (you !== null) { $('#bb-you').style.width = you + '%'; $('#bb-you').style.background = hpColor(you); $('#bb-you-pct').textContent = '❤️' + you; }
    if (opp !== null) { $('#bb-opp').style.width = opp + '%'; $('#bb-opp').style.background = hpColor(opp); $('#bb-opp-pct').textContent = '❤️' + opp; }
  }


  /* ---------- quick chat (preset phrases only) ---------- */
  var CHAT = [
    ['gl', '👍', { zh: '加油！', en: 'Good luck!', ru: 'Удачи!', kk: 'Сәттілік!' }],
    ['gg', '👏', { zh: '好棋！', en: 'Nice move!', ru: 'Отлично!', kk: 'Жарайсың!' }],
    ['slow', '🐢', { zh: '手慢了~', en: 'Too slow~', ru: 'Медленно~', kk: 'Баяу~' }],
    ['hurry', '⏰', { zh: '快点呀', en: 'Hurry up', ru: 'Быстрее', kk: 'Тезірек' }],
    ['wow', '😲', { zh: '哇！', en: 'Wow!', ru: 'Ого!', kk: 'Уау!' }],
    ['haha', '😂', { zh: '哈哈', en: 'Haha', ru: 'Ха-ха', kk: 'Ха-ха' }],
    ['cry', '😭', { zh: '呜呜', en: 'Oh no', ru: 'Ой-ой', kk: 'Ой-ой' }],
    ['fire', '🔥', { zh: '燃起来了', en: "I'm on fire", ru: 'Я в ударе', kk: 'Жалын!' }],
    ['again', '🔁', { zh: '再来一局', en: 'Rematch?', ru: 'Ещё раз?', kk: 'Тағы бір рет?' }],
    ['thx', '🙏', { zh: '谢谢', en: 'Thanks', ru: 'Спасибо', kk: 'Рахмет' }]
  ];
  var chatLast = 0, chatTm = { you: 0, opp: 0 };
  function chatDef(k) { for (var i = 0; i < CHAT.length; i++) if (CHAT[i][0] === k) return CHAT[i]; return null; }
  function chatText(d) { var l = document.documentElement.lang; return d[1] + ' ' + (d[2][l] || d[2].en); }
  function chatShow(who, k) {
    var d = chatDef(k); if (!d) return; var b = $('#cb-' + who); if (!b) return;
    b.textContent = chatText(d); b.hidden = false; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    clearTimeout(chatTm[who]); chatTm[who] = setTimeout(function () { b.hidden = true; }, 2600);
    if (who === 'opp') { sfx('ok'); vib(20); }
  }
  function chatSend(k) {
    if (!G || G.mode !== 'battle' || !chatDef(k)) return;
    var now = Date.now(); if (now - chatLast < 1500) return; chatLast = now;
    chatShow('you', k); if (G.battle && G.battle.onChat) G.battle.onChat(k);
    $('#chat-panel').hidden = true;
  }
  function receiveChat(k) { if (G && G.mode === 'battle') chatShow('opp', k); }
  function renderChat() {
    var btn = $('#chat-btn'), pan = $('#chat-panel'); if (!btn) return;
    btn.hidden = !(G && G.mode === 'battle'); pan.hidden = true;
    if (pan.getAttribute('data-l') === document.documentElement.lang && pan.children.length) return;
    pan.setAttribute('data-l', document.documentElement.lang); pan.innerHTML = '';
    CHAT.forEach(function (d) { var x = el('button', 'chat-opt', chatText(d)); x.type = 'button'; x.onclick = function () { chatSend(d[0]); }; pan.appendChild(x); });
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    $$('#set-theme button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-th') === settings.theme); });
    $('#set-errors').checked = !!settings.showErrors;
    $('#set-same').checked = !!settings.highlightSame;
    $('#set-autonotes').checked = !!settings.autoNotes;
    $('#set-timer').checked = !!settings.showTimer;
    $('#set-sound').checked = settings.sound !== false;
    $('#set-fx').checked = settings.effects !== false;
    $('#fly-t').textContent = flyName('t');
    $$('#set-fly button').forEach(function (b) { var k = b.getAttribute('data-f'); b.textContent = flyName(k); b.classList.toggle('on', (settings.flyFx || 'cyber') === k); });
    $('#set-name').value = settings.name || '';
    $('#set-name').placeholder = settings.playerId;
    $('#set-pid').textContent = settings.playerId;
    var sv = $('#set-ver'); if (sv) sv.textContent = 'v2026.11.28-c · ' + (window.Online && Online.ver ? 'online ' + Online.ver : 'online old');
  }
  function setLang(l) {
    I.set(l); I.apply(); renderHome(); if (G) renderAll();
    if (window.Online && window.Online.refresh) window.Online.refresh();
  }

  /* ---------- install ---------- */
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function isStandalone() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }
  function updateInstallBtn() { $('#btn-install').hidden = isStandalone() || !(deferredPrompt || isIOS); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; updateInstallBtn(); });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; updateInstallBtn(); if (window.Track) Track.log('install'); });

  /* ---------- events ---------- */
  function bind() {
    $$('.btn.diff').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = b.getAttribute('data-diff');
        if (LS.get('sdk_save', null)) ask(t('confirmNew'), function () { newGame(d); }); else newGame(d);
      });
    });
    $('#chat-btn').addEventListener('click', function () { var p = $('#chat-panel'); p.hidden = !p.hidden; });
    $('#btn-continue').addEventListener('click', loadSave);
    $('#btn-daily').addEventListener('click', function () {
      var today = C.dailySeed();
      var sv = LS.get('sdk_save', null);
      if (sv && sv.mode === 'daily' && sv.seed === today) { loadSave(); return; }
      if (stats.dailyDone[today] !== undefined) {
        showInfo({
          title: t('dailyDone'), body: [el('div', 'big-time', fmt(stats.dailyDone[today]))],
          buttons: [{ label: t('ok'), cls: 'ghost' }, { label: t('again'), cls: 'primary', onClick: function () { startDaily(true); } }]
        });
        return;
      }
      if (sv) { ask(t('confirmNew'), function () { startDaily(false); }); return; }
      startDaily(false);
    });
    $('#btn-online').addEventListener('click', function () { show('online'); if (window.Online) window.Online.openLobby(); });
    $('#btn-board').addEventListener('click', function () { show('board'); });
    $('#lb-back').addEventListener('click', function () { show('home'); });
    $('#btn-lang').addEventListener('click', function (e) { e.stopPropagation(); toggleLangMenu(); });
    $('#lang-menu').addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', closeLangMenu);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLangMenu(); });
    $('#btn-shop').addEventListener('click', function () { show('shop'); });
    $('#shop-back').addEventListener('click', function () { show('home'); });
    $('#btn-settings').addEventListener('click', function () { renderSettings(); $('#modal-settings').classList.add('open'); });
    $('#set-close').addEventListener('click', function () { $('#modal-settings').classList.remove('open'); });
    $('#modal-settings').addEventListener('click', function (e) { if (e.target.id === 'modal-settings') e.target.classList.remove('open'); });
    $$('#set-theme button').forEach(function (b) {
      b.addEventListener('click', function () { settings.theme = b.getAttribute('data-th'); settings.themeSet = true; saveSettings(); applyTheme(); renderSettings(); });
    });
    $('#set-errors').addEventListener('change', function (e) { settings.showErrors = e.target.checked; saveSettings(); if (G) renderAll(); });
    $('#set-same').addEventListener('change', function (e) { settings.highlightSame = e.target.checked; saveSettings(); if (G) renderAll(); });
    $('#set-autonotes').addEventListener('change', function (e) { settings.autoNotes = e.target.checked; saveSettings(); });
    $('#set-sound').addEventListener('change', function (e) { settings.sound = e.target.checked; saveSettings(); if (settings.sound) sfx('line'); });
    $$('#set-fly button').forEach(function (b) { b.addEventListener('click', function () { settings.flyFx = b.getAttribute('data-f'); saveSettings(); renderSettings(); }); });
    $('#set-fx').addEventListener('change', function (e) { settings.effects = e.target.checked; saveSettings(); });
    $('#set-timer').addEventListener('change', function (e) { settings.showTimer = e.target.checked; saveSettings(); if (G) renderAll(); });
    $('#set-copy').addEventListener('click', function () {
      var id = settings.playerId;
      function ok() { toast(t('copied') + ': ' + id); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(ok, function () { window.prompt(t('playerId'), id); });
      else window.prompt(t('playerId'), id);
    });
    $('#set-name').addEventListener('input', function (e) { settings.name = e.target.value.slice(0, 20); saveSettings(); });
    $('#btn-install').addEventListener('click', function () {
      if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.then(function () { deferredPrompt = null; updateInstallBtn(); }); }
      else if (isIOS) showInfo({ title: t('install'), body: [t('iosInstall')], buttons: [{ label: t('ok'), cls: 'primary' }] });
    });

    $('#g-back').addEventListener('click', function () {
      if (!G) { show('home'); return; }
      if (G.mode === 'battle' && !G.finished) {
        ask(t('confirmNew'), function () { if (G.battle && G.battle.onLeave) G.battle.onLeave(); });
        return;
      }
      if (G.mode === 'battle') { if (G.battle && G.battle.onLeave) G.battle.onLeave(); return; }
      save(); show('home');
    });
    $('#g-pause').addEventListener('click', function () { setPaused(!G.paused); });
    $('#g-restart').addEventListener('click', restart);
    $('#btn-restart').addEventListener('click', restart);
    $('#btn-resume').addEventListener('click', function () { setPaused(false); });
    $('#t-undo').addEventListener('click', undo);
    $('#t-erase').addEventListener('click', function () { input(0); });
    $('#t-notes').addEventListener('click', function () { if (G) { G.notesMode = !G.notesMode; renderAll(); } });
    $('#t-hint').addEventListener('click', hint);

    document.addEventListener('keydown', function (e) {
      if (current !== 'game' || !G || e.target.tagName === 'INPUT') return;
      if (e.key >= '1' && e.key <= String(G.n)) { input(+e.key); e.preventDefault(); }
      else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') { input(0); e.preventDefault(); }
      else if (e.key === 'n' || e.key === 'N') { G.notesMode = !G.notesMode; renderAll(); }
      else if (e.key === 'h' || e.key === 'H') hint();
      else if (e.key === 'z' || e.key === 'Z') undo();
      else if (e.key.indexOf('Arrow') === 0 && G.sel !== null && !G.paused) {
        var r = G.geo.ROW[G.sel], c = G.geo.COL[G.sel], mx = G.n - 1;
        if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
        if (e.key === 'ArrowDown') r = Math.min(mx, r + 1);
        if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
        if (e.key === 'ArrowRight') c = Math.min(mx, c + 1);
        G.sel = r * G.n + c; renderAll(); e.preventDefault();
      }
    });
  }

  function awardBattle() { var n = 8; addGems(n); saveStats(); return n; }

  /* ---------- public API for online.js ---------- */
  window.App = {
    t: t, show: show, toast: toast, showInfo: showInfo, closeModal: closeModal, fmt: fmt, el: el,
    startBattleGame: startBattleGame, awardBattle: awardBattle,
    setOppHp: function (h) { if (G && G.mode === 'battle') { G.oppHp = h | 0; setBattleBars(null, G.oppHp); } },
    receiveChat: receiveChat, receiveHit: receiveHit, receiveFreeze: receiveFreeze, receiveBomb: receiveBomb, receiveSmoke: receiveSmoke,
    winByKo: function () { if (G && G.mode === 'battle' && !G.finished) finish(); },
    freeze: function () { if (G) { tick(); G.finished = true; renderAll(); } },
    getSettings: function () { return settings; },
    displayName: displayName,
    saveSettings: saveSettings,
    renderMyBest: renderMyBest,
    getConfig: function () { return window.SUDOKU_CONFIG || {}; }
  };

  /* ---------- init ---------- */
  bindBoard(); bind(); applyTheme(); I.apply(); renderHome();
  if (window.Track) Track.open();
})();
