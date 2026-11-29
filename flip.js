/* Flag Flip: memory-match game with flag tiles. Self-contained; uses window.App only for screen switching. */
(function () {
  'use strict';
  var I = window.I18N;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function A() { return window.App; }
  function langIdx() { var l = document.documentElement.lang; return l === 'zh' ? 0 : l === 'ru' ? 2 : l === 'kk' ? 3 : 1; }

  var FLAGS = {
    DE: { n: ["德国", "Germany", "Германия", "Германия"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect x=\"0\" width=\"20\" height=\"72\" fill=\"#1A1A1A\"/><rect x=\"20\" width=\"20\" height=\"72\" fill=\"#DD0000\"/><rect x=\"40\" width=\"20\" height=\"72\" fill=\"#FFCE00\"/></svg>" },
    US: { n: ["美国", "USA", "США", "АҚШ"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#FFF\"/><g fill=\"#B22234\"><rect y=\"0\" width=\"60\" height=\"6\"/><rect y=\"11\" width=\"60\" height=\"6\"/><rect y=\"22\" width=\"60\" height=\"6\"/><rect y=\"33\" width=\"60\" height=\"6\"/><rect y=\"44\" width=\"60\" height=\"6\"/><rect y=\"55\" width=\"60\" height=\"6\"/><rect y=\"66\" width=\"60\" height=\"6\"/></g><rect width=\"30\" height=\"39\" fill=\"#3C3B6E\"/><g fill=\"#FFF\"><circle cx=\"8\" cy=\"10\" r=\"2\"/><circle cx=\"22\" cy=\"10\" r=\"2\"/><circle cx=\"15\" cy=\"20\" r=\"2\"/><circle cx=\"8\" cy=\"30\" r=\"2\"/><circle cx=\"22\" cy=\"30\" r=\"2\"/></g></svg>" },
    FR: { n: ["法国", "France", "Франция", "Франция"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect x=\"0\" width=\"20\" height=\"72\" fill=\"#002395\"/><rect x=\"20\" width=\"20\" height=\"72\" fill=\"#FFF\"/><rect x=\"40\" width=\"20\" height=\"72\" fill=\"#ED2939\"/></svg>" },
    BR: { n: ["巴西", "Brazil", "Бразилия", "Бразилия"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#009B3A\"/><polygon points=\"30,8 54,36 30,64 6,36\" fill=\"#FEDF00\"/><circle cx=\"30\" cy=\"36\" r=\"13\" fill=\"#002776\"/><path d=\"M18,33 Q30,29 42,38\" stroke=\"#FFF\" stroke-width=\"2.5\" fill=\"none\"/></svg>" },
    UK: { n: ["英国", "UK", "Британия", "Ұлыбритания"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#012169\"/><path d=\"M0,0 L60,72 M60,0 L0,72\" stroke=\"#FFF\" stroke-width=\"11\"/><path d=\"M0,0 L60,72 M60,0 L0,72\" stroke=\"#C8102E\" stroke-width=\"6\"/><path d=\"M30,0 L30,72 M0,36 L60,36\" stroke=\"#FFF\" stroke-width=\"16\"/><path d=\"M30,0 L30,72 M0,36 L60,36\" stroke=\"#C8102E\" stroke-width=\"10\"/></svg>" },
    AR: { n: ["阿根廷", "Argentina", "Аргентина", "Аргентина"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect x=\"0\" width=\"20\" height=\"72\" fill=\"#74ACDF\"/><rect x=\"20\" width=\"20\" height=\"72\" fill=\"#FFF\"/><rect x=\"40\" width=\"20\" height=\"72\" fill=\"#74ACDF\"/><circle cx=\"30\" cy=\"36\" r=\"6.5\" fill=\"#F6B40E\" stroke=\"#855B00\" stroke-width=\"1\"/></svg>" },
    JP: { n: ["日本", "Japan", "Япония", "Жапония"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#FFF\"/><circle cx=\"30\" cy=\"36\" r=\"14\" fill=\"#BC002D\"/></svg>" },
    KZ: { n: ["哈萨克斯坦", "Kazakhstan", "Казахстан", "Қазақстан"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#00AFCA\"/><circle cx=\"32\" cy=\"34\" r=\"11\" fill=\"#FEC50C\"/><path d=\"M18,50 Q32,56 46,50\" stroke=\"#FEC50C\" stroke-width=\"3\" fill=\"none\"/><rect x=\"4\" y=\"6\" width=\"3.5\" height=\"60\" fill=\"#FEC50C\" rx=\"1\"/></svg>" },
    IT: { n: ["意大利", "Italy", "Италия", "Италия"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect x=\"0\" width=\"20\" height=\"72\" fill=\"#009246\"/><rect x=\"20\" width=\"20\" height=\"72\" fill=\"#FFF\"/><rect x=\"40\" width=\"20\" height=\"72\" fill=\"#CE2B37\"/></svg>" },
    SE: { n: ["瑞典", "Sweden", "Швеция", "Швеция"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#006AA7\"/><rect x=\"18\" width=\"10\" height=\"72\" fill=\"#FECC02\"/><rect y=\"31\" width=\"60\" height=\"10\" fill=\"#FECC02\"/></svg>" },
    CH: { n: ["瑞士", "Switzerland", "Швейцария", "Швейцария"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#D52B1E\"/><rect x=\"24\" y=\"18\" width=\"12\" height=\"36\" fill=\"#FFF\"/><rect x=\"12\" y=\"30\" width=\"36\" height=\"12\" fill=\"#FFF\"/></svg>" },
    KR: { n: ["韩国", "Korea", "Корея", "Корея"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#FFF\"/><path d=\"M30,22 A14,14 0 0,1 30,50 A7,7 0 0,1 30,36 A7,7 0 0,0 30,22\" fill=\"#CD2E3A\"/><path d=\"M30,50 A14,14 0 0,1 30,22 A7,7 0 0,1 30,36 A7,7 0 0,0 30,50\" fill=\"#0047A0\"/></svg>" },
    CA: { n: ["加拿大", "Canada", "Канада", "Канада"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect x=\"0\" width=\"14\" height=\"72\" fill=\"#FF0000\"/><rect x=\"14\" width=\"32\" height=\"72\" fill=\"#FFF\"/><rect x=\"46\" width=\"14\" height=\"72\" fill=\"#FF0000\"/><polygon points=\"30,20 34,31 43,31 36,38 39,49 30,43 21,49 24,38 17,31 26,31\" fill=\"#FF0000\"/></svg>" },
    UA: { n: ["乌克兰", "Ukraine", "Украина", "Украина"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect y=\"0\" width=\"60\" height=\"36\" fill=\"#0057B7\"/><rect y=\"36\" width=\"60\" height=\"36\" fill=\"#FFD700\"/></svg>" },
    CN: { n: ["中国", "China", "Китай", "Қытай"], svg: "<svg viewBox=\"0 0 60 72\" width=\"100%\" height=\"100%\" preserveAspectRatio=\"none\"><rect width=\"60\" height=\"72\" fill=\"#DE2910\"/><polygon points=\"15,10 17,17 24,17 18,21 20,28 15,24 10,28 12,21 6,17 13,17\" fill=\"#FFDE00\"/><circle cx=\"29\" cy=\"11\" r=\"2\" fill=\"#FFDE00\"/><circle cx=\"33\" cy=\"17\" r=\"2\" fill=\"#FFDE00\"/><circle cx=\"33\" cy=\"24\" r=\"2\" fill=\"#FFDE00\"/><circle cx=\"28\" cy=\"29\" r=\"2\" fill=\"#FFDE00\"/></svg>" }
  };

  var TX = {
    zh: { title: '国旗翻牌', sub: '记住位置，翻出相同国旗', moves: '步数', l1: '4×4 热身', l2: '4×5 进阶', l3: '5×6 大师', memo: '记忆时间！即将扣牌…', go: '翻开两张相同的国旗！', hint: '提示', shuffle: '洗牌', peek: '偷看',
      matched: '配对成功', combo: '连击', hintB: '💡 提示：高亮的两张都是', shuffleB: '🔀 剩余的牌已重新洗牌！', peekB: '👁 全场偷看 1.5 秒！', clear: '全部配对完成！', next: '挑战下一难度', replay: '再玩一次本关', level: '难度', steps: '总步数', time: '用时', score: '最终得分', best: '最佳', newBest: '🎉 新纪录！', sec: '秒' },
    en: { title: 'Flag Flip', sub: 'Remember where flags are and match the pairs', moves: 'Moves', l1: '4×4 Warm-up', l2: '4×5 Advanced', l3: '5×6 Master', memo: 'Memorize! Cards flip soon…', go: 'Flip two matching flags!', hint: 'Hint', shuffle: 'Shuffle', peek: 'Peek',
      matched: 'Matched', combo: 'Combo', hintB: '💡 Hint: both highlighted cards are', shuffleB: '🔀 Remaining cards reshuffled!', peekB: '👁 Peek for 1.5s!', clear: 'All pairs matched!', next: 'Next level', replay: 'Play again', level: 'Level', steps: 'Moves', time: 'Time', score: 'Score', best: 'Best', newBest: '🎉 New record!', sec: 's' },
    ru: { title: 'Флаги', sub: 'Запомни места и найди пары флагов', moves: 'Ходы', l1: '4×4 Разминка', l2: '4×5 Средний', l3: '5×6 Мастер', memo: 'Запоминай! Карты скоро закроются…', go: 'Открой два одинаковых флага!', hint: 'Подсказка', shuffle: 'Мешать', peek: 'Взгляд',
      matched: 'Пара', combo: 'Комбо', hintB: '💡 Подсказка: обе выделенные карты —', shuffleB: '🔀 Оставшиеся карты перемешаны!', peekB: '👁 Взгляд на 1,5 с!', clear: 'Все пары найдены!', next: 'Следующий уровень', replay: 'Ещё раз', level: 'Уровень', steps: 'Ходы', time: 'Время', score: 'Очки', best: 'Рекорд', newBest: '🎉 Новый рекорд!', sec: 'с' },
    kk: { title: 'Ту аудару', sub: 'Орнын есте сақта, жұп туларды тап', moves: 'Қадам', l1: '4×4 Жаттығу', l2: '4×5 Орташа', l3: '5×6 Шебер', memo: 'Есте сақта! Карталар жабылады…', go: 'Бірдей екі туды ашыңыз!', hint: 'Кеңес', shuffle: 'Араластыр', peek: 'Қарау',
      matched: 'Жұп', combo: 'Комбо', hintB: '💡 Кеңес: белгіленген екеуі де', shuffleB: '🔀 Қалған карталар араласты!', peekB: '👁 1,5 секунд қарау!', clear: 'Барлық жұп табылды!', next: 'Келесі деңгей', replay: 'Қайта ойна', level: 'Деңгей', steps: 'Қадам', time: 'Уақыт', score: 'Ұпай', best: 'Рекорд', newBest: '🎉 Жаңа рекорд!', sec: 'с' }
  };
  function tx(k) { var l = document.documentElement.lang; return (TX[l] || TX.en)[k]; }
  // home-screen strings (so data-i18n works)
  if (I && I.T) {
    var HM = { zh: ['国旗翻牌', '翻牌记忆，配对消除'], en: ['Flag Flip', 'Memory match with flags'], ru: ['Флаги', 'Найди пары флагов'], kk: ['Ту аудару', 'Жұп туларды тап'] };
    Object.keys(HM).forEach(function (l) { if (I.T[l]) { I.T[l].flipTitle = HM[l][0]; I.T[l].flipSub = HM[l][1]; } });
  }

  var LEVELS = { 1: { cols: 4, rows: 4, pairs: 8 }, 2: { cols: 4, rows: 5, pairs: 10 }, 3: { cols: 5, rows: 6, pairs: 15 } };
  var JADE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(38,72,53,.42)" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 4v16M4 12h16"/><rect x="8" y="8" width="8" height="8" rx="1.5"/></svg>';

  /* ---------- audio / vibration (follows the app's sound & effects settings) ---------- */
  var AC = null;
  function cfg() { try { return A().getSettings(); } catch (e) { return {}; } }
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} } return AC; }
  function tone(f, t0, d, type, vol) {
    if (cfg().sound === false) return; var a = ac(); if (!a) return;
    var s = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, s);
    g.gain.setValueAtTime(vol || .15, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g); g.connect(a.destination); o.start(s); o.stop(s + d + .02);
  }
  var SFX = {
    flip: function () { tone(440, 0, .08, 'sine', .15); tone(690, .025, .07, 'triangle', .12); },
    match: function (c) { var b = 523.25 * Math.pow(1.08, Math.min(c - 1, 6)); tone(b, 0, .18, 'triangle', .22); tone(b * 1.25, .07, .22, 'sine', .22); tone(b * 1.5, .14, .26, 'sine', .24); },
    miss: function () { tone(230, 0, .14, 'sine', .14); tone(185, .06, .16, 'sine', .14); },
    win: function () { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (n, i) { tone(n, i * .1, .28, 'triangle', .22); }); }
  };
  function vib(p) { if (cfg().effects === false) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function fxOn() { return cfg().effects !== false; }

  /* ---------- particles ---------- */
  var cv = null, cx = null, P = [], loopOn = false;
  function burst(x, y, color, n) {
    if (!fxOn()) return;
    if (!cv) { cv = el('canvas', 'fl-fx'); cv.width = innerWidth; cv.height = innerHeight; cx = cv.getContext('2d'); document.body.appendChild(cv); }
    for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n + (Math.random() - .5) * .4, s = 2.2 + Math.random() * 4.2; P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, size: 3 + Math.random() * 3.8, a: 1, c: i % 2 ? '#fff' : color }); }
    if (!loopOn) { loopOn = true; requestAnimationFrame(loop); }
  }
  function loop() {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (var i = P.length - 1; i >= 0; i--) { var p = P[i]; p.x += p.vx; p.y += p.vy; p.vy += .15; p.a -= .026; if (p.a <= 0) { P.splice(i, 1); continue; } cx.globalAlpha = p.a; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.size, 0, 6.283); cx.fill(); }
    cx.globalAlpha = 1;
    if (P.length) requestAnimationFrame(loop); else { loopOn = false; cv.remove(); cv = null; }
  }
  function floatText(x, y, text, color) {
    if (!fxOn()) return; var e = el('div', 'fl-float', text); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.color = color; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 900);
  }

  /* ---------- state ---------- */
  var root = null, S = null, bestKey = 'sdk_flip';
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function loadBest() { try { return JSON.parse(localStorage.getItem(bestKey) || '{}'); } catch (e) { return {}; } }
  function saveBest(b) { try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} }

  function build() {
    if (root) return;
    root = el('section', 'screen'); root.id = 'screen-flip';
    root.innerHTML =
      '<div class="fl-shell"><div class="fl-hud"><div class="fl-grp"><button id="fl-back" class="fl-circ" type="button" aria-label="Back">←</button><button id="fl-restart" class="fl-circ" type="button" aria-label="Restart">↻</button></div>' +
      '<div class="fl-grp"><div class="fl-pill"><span id="fl-mv-l"></span><b id="fl-mv">0</b></div><div class="fl-pill"><span class="star">★</span><b id="fl-sc">0</b></div><div class="fl-pill"><span>⏱</span><b id="fl-tm">00:00</b></div></div></div>' +
      '<div class="fl-tabs"><button type="button" data-l="1"></button><button type="button" data-l="2"></button><button type="button" data-l="3"></button></div>' +
      '<div class="fl-status"><div id="fl-banner" class="fl-banner"></div><div class="fl-prog"><div id="fl-fill"></div></div></div>' +
      '<div class="fl-tray" id="fl-tray"><div id="fl-grid" class="fl-grid"></div></div>' +
      '<div class="fl-powers"><button id="fl-p-hint" class="fl-pw" type="button"><i id="fl-c-hint">3</i><span>💡</span><b id="fl-n-hint"></b></button>' +
      '<button id="fl-p-shuffle" class="fl-pw" type="button"><i id="fl-c-shuffle">2</i><span>🔀</span><b id="fl-n-shuffle"></b></button>' +
      '<button id="fl-p-peek" class="fl-pw" type="button"><i id="fl-c-peek">2</i><span>👁</span><b id="fl-n-peek"></b></button></div></div>' +
      '<div id="fl-modal" class="fl-modal"><div class="fl-mcard"><div class="fl-chip">STAGE CLEAR!</div><h2 id="fl-m-t"></h2><div id="fl-m-s" class="fl-m-s"></div><p id="fl-m-d"></p><button id="fl-m-next" class="fl-mb p" type="button"></button><button id="fl-m-again" class="fl-mb s" type="button"></button></div></div>';
    var home = document.getElementById('screen-home'); (home ? home.parentNode : document.body).appendChild(root);
    $('#fl-back').addEventListener('click', function () { stopTimer(); A().show('home'); });
    $('#fl-restart').addEventListener('click', function () { SFX.flip(); start(S ? S.level : 1); });
    $$('.fl-tabs button').forEach(function (b) { b.addEventListener('click', function () { SFX.flip(); start(+b.getAttribute('data-l')); }); });
    $('#fl-p-hint').addEventListener('click', usHint); $('#fl-p-shuffle').addEventListener('click', usShuffle); $('#fl-p-peek').addEventListener('click', usPeek);
    $('#fl-m-next').addEventListener('click', function () { $('#fl-modal').classList.remove('show'); start(S.level < 3 ? S.level + 1 : 1); });
    $('#fl-m-again').addEventListener('click', function () { $('#fl-modal').classList.remove('show'); start(S.level); });
    window.addEventListener('resize', function () { if (S && root.classList.contains('active')) fit(); });
  }
  function texts() {
    $('#fl-mv-l').textContent = tx('moves');
    $$('.fl-tabs button').forEach(function (b) { b.textContent = tx('l' + b.getAttribute('data-l')); });
    $('#fl-n-hint').textContent = tx('hint'); $('#fl-n-shuffle').textContent = tx('shuffle'); $('#fl-n-peek').textContent = tx('peek');
    $('#fl-m-next').textContent = tx('next'); $('#fl-m-again').textContent = tx('replay'); $('#fl-m-t').textContent = tx('clear');
  }
  function open() { build(); texts(); A().show('flip'); start(S ? S.level : 1); }

  function fit() {
    var c = LEVELS[S.level], tray = $('#fl-tray'), shell = $('.fl-shell', root), top = tray.getBoundingClientRect().top - shell.getBoundingClientRect().top;
    var availH = innerHeight - top - 120, pad = 28, w = shell.clientWidth - 32;
    var maxByH = (availH - pad - (c.rows - 1) * 8) / c.rows / 1.26 * c.cols + (c.cols - 1) * 8 + pad;
    tray.style.width = Math.max(220, Math.min(w, maxByH)) + 'px';
  }

  function start(level) {
    stopTimer();
    var c = LEVELS[level], keys = shuffle(Object.keys(FLAGS)).slice(0, c.pairs), deck = shuffle(keys.concat(keys));
    S = { level: level, tiles: deck.map(function (f, i) { return { id: i, f: f, up: true, done: false }; }), open: [], locked: true, moves: 0, score: 0, sec: 0, combo: 0, last: 0, timer: null, pw: { hint: 3, shuffle: 2, peek: 2 } };
    $('#fl-modal').classList.remove('show'); texts();
    $$('.fl-tabs button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-l') === level); });
    var g = $('#fl-grid'); g.style.gridTemplateColumns = 'repeat(' + c.cols + ',1fr)'; g.style.gap = (c.cols === 5 ? 7 : 9) + 'px';
    render(); hud(); banner(tx('memo'), false); fit();
    setTimeout(function () {
      if (!S || S.level !== level || S.tiles.length !== deck.length) return;
      S.tiles.forEach(function (t) { if (!t.done) t.up = false; }); S.locked = false; render(); banner(tx('go'), true); startTimer();
    }, 1800);
  }
  function startTimer() { stopTimer(); S.timer = setInterval(function () { if (!root.classList.contains('active')) return; S.sec++; hud(); }, 1000); }
  function stopTimer() { if (S && S.timer) { clearInterval(S.timer); S.timer = null; } }

  function render() {
    var g = $('#fl-grid'); g.innerHTML = '';
    S.tiles.forEach(function (t, i) {
      var slot = el('div', 'fl-slot'), card = el('div', 'fl-tile'); if (t.up) card.classList.add('up'); if (t.done) card.classList.add('done');
      card.innerHTML = '<div class="fl-face fl-back"><div class="fl-jade">' + JADE + '</div></div><div class="fl-face fl-front"><div class="fl-flag">' + FLAGS[t.f].svg + '</div></div>';
      card.addEventListener('click', function () { onTile(i); }); slot.appendChild(card); g.appendChild(slot);
    });
  }
  function cardEl(i) { var s = $('#fl-grid').children[i]; return s && s.firstChild; }
  function hud() {
    $('#fl-mv').textContent = S.moves; $('#fl-sc').textContent = S.score;
    $('#fl-tm').textContent = ('0' + Math.floor(S.sec / 60)).slice(-2) + ':' + ('0' + S.sec % 60).slice(-2);
    var d = S.tiles.filter(function (t) { return t.done; }).length; $('#fl-fill').style.width = Math.max(6, Math.round(d / S.tiles.length * 100)) + '%';
    ['hint', 'shuffle', 'peek'].forEach(function (k) { $('#fl-c-' + k).textContent = S.pw[k]; $('#fl-p-' + k).disabled = S.pw[k] <= 0; });
  }
  function banner(t, pop) { var b = $('#fl-banner'); b.textContent = t; if (pop) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
  function clearHints() { $$('.fl-tile.hint', root).forEach(function (e) { e.classList.remove('hint'); }); }
  function fname(f) { return FLAGS[f].n[langIdx()]; }

  function onTile(i) {
    if (!S || S.locked) return; var t = S.tiles[i];
    if (t.done || t.up || S.open.indexOf(i) >= 0) return;
    clearHints(); SFX.flip(); vib(8); t.up = true; S.open.push(i); var c = cardEl(i); if (c) c.classList.add('up');
    if (S.open.length < 2) return;
    S.moves++; hud();
    var a = S.open[0], b = S.open[1], ta = S.tiles[a], tb = S.tiles[b];
    if (ta.f === tb.f) {
      S.locked = true; var now = Date.now(); S.combo = (now - S.last < 4500) ? S.combo + 1 : 1; S.last = now;
      var pts = 100 * S.combo; S.score += pts; SFX.match(S.combo); vib(S.combo > 1 ? [20, 30, 20] : 20);
      var ra = cardEl(a).getBoundingClientRect(), rb = cardEl(b).getBoundingClientRect();
      burst(ra.left + ra.width / 2, ra.top + ra.height / 2, '#FFD54F', 16); burst(rb.left + rb.width / 2, rb.top + rb.height / 2, '#FFD54F', 16);
      floatText((ra.left + rb.left + ra.width) / 2, Math.min(ra.top, rb.top), S.combo > 1 ? tx('combo') + ' ×' + S.combo + ' +' + pts : '+' + pts, S.combo > 1 ? '#EC4899' : '#F59E0B');
      banner(S.combo > 1 ? '🔥 ' + tx('combo') + ' ×' + S.combo + '！' + fname(ta.f) + ' +' + pts : tx('matched') + ' · ' + fname(ta.f) + ' +' + pts, true);
      setTimeout(function () { if (!S) return; ta.done = tb.done = true; S.open = []; S.locked = false; var ea = cardEl(a), eb = cardEl(b); if (ea) ea.classList.add('done'); if (eb) eb.classList.add('done'); hud(); win(); }, 360);
    } else {
      S.locked = true; S.combo = 0;
      setTimeout(function () { if (!S) return; SFX.miss(); ta.up = tb.up = false; S.open = []; S.locked = false; var ea = cardEl(a), eb = cardEl(b); if (ea) ea.classList.remove('up'); if (eb) eb.classList.remove('up'); }, 680);
    }
  }

  function usHint() {
    if (!S || S.locked || S.pw.hint <= 0) return; clearHints(); var map = {};
    for (var i = 0; i < S.tiles.length; i++) {
      var t = S.tiles[i]; if (t.done) continue;
      if (map[t.f] !== undefined) { S.pw.hint--; SFX.match(1); hud(); var ea = cardEl(map[t.f]), eb = cardEl(i); if (ea) ea.classList.add('hint'); if (eb) eb.classList.add('hint'); banner(tx('hintB') + ' ' + fname(t.f), true); return; }
      map[t.f] = i;
    }
  }
  function usShuffle() {
    if (!S || S.locked || S.pw.shuffle <= 0) return; S.pw.shuffle--; SFX.flip();
    var idx = [], fl = []; S.tiles.forEach(function (t, i) { if (!t.done) { idx.push(i); fl.push(t.f); t.up = false; } });
    var m = shuffle(fl); idx.forEach(function (k, j) { S.tiles[k].f = m[j]; }); S.open = []; render(); hud(); banner(tx('shuffleB'), true);
  }
  function usPeek() {
    if (!S || S.locked || S.pw.peek <= 0) return; S.pw.peek--; S.locked = true; SFX.flip(); hud();
    var was = {}; S.open.forEach(function (i) { was[i] = 1; }); S.tiles.forEach(function (t) { if (!t.done) t.up = true; }); render(); banner(tx('peekB'), true);
    setTimeout(function () { if (!S) return; S.tiles.forEach(function (t, i) { if (!t.done && !was[i]) t.up = false; }); S.locked = false; render(); }, 1500);
  }

  function win() {
    if (!S.tiles.every(function (t) { return t.done; })) return;
    stopTimer(); SFX.win(); vib([40, 60, 40, 60, 90]);
    burst(innerWidth * .3, innerHeight * .4, '#FACC15', 28); burst(innerWidth * .7, innerHeight * .4, '#4ADE80', 28);
    var c = LEVELS[S.level], stars = S.moves <= c.pairs * 1.6 ? '⭐⭐⭐' : S.moves <= c.pairs * 2.4 ? '⭐⭐' : '⭐';
    var best = loadBest(), b = best[S.level] || {}, rec = !b.score || S.score > b.score;
    if (rec) { best[S.level] = { score: S.score, sec: S.sec }; saveBest(best); }
    $('#fl-m-s').textContent = stars;
    $('#fl-m-d').innerHTML = tx('level') + ': <b>' + tx('l' + S.level) + '</b><br>' + tx('steps') + ': <b>' + S.moves + '</b> · ' + tx('time') + ': <b>' + S.sec + tx('sec') + '</b><br>' + tx('score') + ': <b>' + S.score + '</b>' +
      (rec ? '<br>' + tx('newBest') : (b.score ? '<br>' + tx('best') + ': <b>' + b.score + '</b>' : ''));
    setTimeout(function () { $('#fl-modal').classList.add('show'); }, 500);
  }

  var hb = document.getElementById('btn-flip'); if (hb) hb.addEventListener('click', open);
  window.Flip = { open: open };
})();
