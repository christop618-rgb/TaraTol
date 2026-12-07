// Live field checks for the sign-up, recovery, change-password and admin password screens. Plain script, no rebuild.
//  - Password strength bar under every NEW password box: red (weak), orange (fair), yellow (good), green (strong),
//    with a checklist (length, number, symbol ...) that ticks off as you type.
//  - Very easy passwords ("password", "111111" ...) are stopped when the form is sent.
//  - Borders: red when invalid, green when valid. "Confirm" turns green only while it matches. Every colour also has a
//    mark (check / cross) and text, so it never relies on colour alone.
//  - Username box on Create account: a spinner runs inside it while the name is checked, then green (available) or red.
//    The username box on "Recover your password" uses the same check the other way round (green = account found).
//    To check names against a real server too, define window.TTAuth.remoteUsernameTaken = async name => true/false.
//  - Phone keyboard: Enter moves to the next box, the last box sends, and the focused box scrolls clear of the keyboard.
//  - Email boxes turn green / red by format.
//  - Profile current-password boxes turn green / red once you pause typing.
//  - A failed log-in / form error shakes and (on log-in) turns both boxes red.
// Load AFTER pw-toggle.js so the bar sits under the show/hide eye wrapper.
(function () {
  'use strict';
  var CHECK_MS = 350;                     // how long the spinner shows before the username result appears
  var COLORS = { 1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#22c55e' };
  var COLORS_LIGHT = { 1: '#b91c1c', 2: '#c2410c', 3: '#a16207', 4: '#15803d' };   // darker text for white backgrounds (admin cards)
  var LABELS = { 1: 'Weak', 2: 'Fair', 3: 'Good', 4: 'Strong' };
  var COMMON = ['password', 'password1', '123456', '1234567', '12345678', '123456789', '1234567890', 'qwerty', 'qwerty123', 'abc123', '111111', '000000', 'iloveyou', 'taratol', 'admin123'];

  var PW = [
    { id: 'sPass', confirm: 'sPass2' },        // Create account
    { id: 'rNew', confirm: 'rNew2' },          // Recover password (public page and admin page)
    { id: 'cNew', confirm: 'cNew2' },          // Profile > Change password
    { id: 'nPw', confirm: 'nPw2' },            // Recover password: new password chosen after the email link
    { id: 'cN' }                               // Admin > Settings > My admin account (built later, so the observer picks it up)
  ];
  var EMAILS = ['sEmail', 'eEmail'];             // email boxes: green = looks like an email address
  var USERS = [
    { id: 'sUser', mode: 'new' },              // Create account: green = available
    { id: 'rUser', mode: 'exists', page: 'vFind' }   // Recover password (public page only): green = account found
  ];

  var css = document.createElement('style');
  css.textContent =
    '.fc-bad,.fc-bad:focus{border-color:#ef4444!important;box-shadow:0 0 0 1px rgba(239,68,68,.35)!important}' +
    '.fc-ok,.fc-ok:focus{border-color:#22c55e!important;box-shadow:0 0 0 1px rgba(34,197,94,.35)!important}' +
    '.fc-mid,.fc-mid:focus{border-color:#f97316!important;box-shadow:0 0 0 1px rgba(249,115,22,.35)!important}' +
    '.fc-meter{display:block;max-height:0;opacity:0;overflow:hidden;transition:max-height .25s,opacity .25s,margin .25s;margin:var(--fc-off,0) 0 0}' +
    '.fc-meter.on{max-height:90px;opacity:1;margin-top:var(--fc-on,6px)}' +
    '.fc-row{display:flex;align-items:center;gap:8px}' +
    '.fc-track{flex:1;height:6px;border-radius:999px;background:rgba(128,128,128,.28);overflow:hidden}' +
    '.fc-fill{height:100%;width:0;border-radius:999px;background:#ef4444;transition:width .3s ease,background-color .3s ease}' +
    '.fc-lab{font-size:12px;font-weight:600;min-width:62px;text-align:right;line-height:1}' +
    '.fc-checks{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:6px;font-size:12px;line-height:1.3}' +
    '.fc-chk{opacity:.7}.fc-chk::before{content:"\\25CB\\00a0"}.fc-chk.met{color:#22c55e;opacity:1}.fc-chk.met::before{content:"\\2713\\00a0"}' +
    '.fc-warn{margin:6px 0 0;font-size:12px;line-height:1.25;color:#ef4444;display:none}.fc-warn.show{display:block}' +
    '.fc-uwrap{position:relative;display:block;width:100%}' +
    '.fc-uwrap>input{display:block;width:100%;box-sizing:border-box;padding-right:44px!important}' +
    '.fc-ind{position:absolute;right:14px;top:0;bottom:0;margin:auto 0;width:20px;height:20px;display:none;align-items:center;justify-content:center;pointer-events:none}' +
    '.fc-ind.show{display:flex}' +
    '.fc-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(128,128,128,.35);border-top-color:#38C5C8;animation:fcSpin .7s linear infinite}' +
    '@keyframes fcSpin{to{transform:rotate(360deg)}}' +
    '.fc-msg{font-size:12px;line-height:1.2;max-height:0;opacity:0;overflow:hidden;transition:max-height .2s,opacity .2s,margin .2s;margin:var(--fc-off,0) 0 0}' +
    '.fc-msg.on{max-height:18px;opacity:1;margin-top:var(--fc-on,6px)}' +
    '.fc-msg.bad{color:#ef4444}.fc-msg.ok{color:#22c55e}.fc-msg.hint{color:#9ca3af}' +
    '.fc-light .fc-chk.met,.fc-light.fc-msg.ok{color:#15803d}.fc-light .fc-warn,.fc-light.fc-msg.bad{color:#b91c1c}.fc-light.fc-msg.hint{color:#6b7280}' +
    '@keyframes fcShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}' +
    '.fc-shake{animation:fcShake .4s ease}' +
    '@media (prefers-reduced-motion:reduce){.fc-spin{animation-duration:1.6s}.fc-meter,.fc-fill,.fc-msg{transition:none}.fc-shake{animation:none}}';
  document.head.appendChild(css);

  // ---------- helpers ----------
  var $ = function (id) { return document.getElementById(id); };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var norm = function (s) { return String(s || '').trim().toLowerCase(); };
  var isAdminPage = function () { return !!$('recBox') || !!$('aUser'); };
  var isStrict = isAdminPage;                                                 // admin page = stricter password rule
  var minLen = function () { return 8; };
  function setState(el, s) { el.classList.toggle('fc-bad', s === 'bad'); el.classList.toggle('fc-ok', s === 'ok'); el.classList.toggle('fc-mid', s === 'mid'); if (s) el.setAttribute('aria-invalid', s === 'bad'); else el.removeAttribute('aria-invalid'); }
  function shake(el) { if (!el) return; el.classList.remove('fc-shake'); void el.offsetWidth; el.classList.add('fc-shake'); }

  // Put a helper element right under a field. Inside the forms' flex columns the row gap is cancelled while the helper is
  // collapsed (so empty fields keep their normal spacing) and pulled up tight under the field while it is showing.
  function placeUnder(anchor, node) {
    anchor.parentNode.insertBefore(node, anchor.nextSibling);
    var p = anchor.parentNode, cs = window.getComputedStyle(p);
    var flex = /\bflex\b/.test(p.className) || (cs.display || '').indexOf('flex') > -1;
    var gap = flex ? (parseFloat(cs.rowGap) || 12) : 0;
    node.style.setProperty('--fc-off', (-gap) + 'px');
    node.style.setProperty('--fc-on', (6 - gap) + 'px');
    if (onLight(anchor)) node.classList.add('fc-light');
  }
  // is the field sitting on a light background? (decides between the bright and the darker text colours)
  function onLight(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(window.getComputedStyle(n).backgroundColor || '');
      if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) return (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) > 160;
    }
    return !document.body.classList.contains('glass-page');
  }
  function describe(input, node) { if (!node.id) node.id = 'fc' + Math.random().toString(36).slice(2, 8); input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '') + ' ' + node.id).trim()); }

  // 0 = empty, 1 weak, 2 fair, 3 good, 4 strong. Level 1 also means "invalid" (too short, or breaks the admin rule).
  function tooEasy(pw) { return /^(.)\1+$/.test(pw) || COMMON.indexOf(pw.toLowerCase()) > -1; }
  function strength(pw, strict) {
    if (!pw) return 0;
    var len = pw.length, min = 8;
    var classes = (/[a-z]/.test(pw) ? 1 : 0) + (/[A-Z]/.test(pw) ? 1 : 0) + (/\d/.test(pw) ? 1 : 0) + (/[^A-Za-z0-9]/.test(pw) ? 1 : 0);
    if (len < min) return 1;
    if (strict && !(/[A-Za-z]/.test(pw) && /\d/.test(pw))) return 1;
    if (tooEasy(pw)) return 1;
    var pts = (len >= 8 ? 1 : 0) + (len >= 12 ? 1 : 0) + (classes - 1);
    var level = pts >= 3 && len >= 10 ? 4 : pts >= 2 ? 3 : 2;
    return len < 8 ? Math.min(level, 2) : level;
  }
  function checklist() {
    var s = isStrict();
    return s ? [['8+ characters', function (p) { return p.length >= 8; }], ['Letter', function (p) { return /[A-Za-z]/.test(p); }], ['Number', function (p) { return /\d/.test(p); }], ['Symbol', function (p) { return /[^A-Za-z0-9]/.test(p); }]]
             : [['8+ characters', function (p) { return p.length >= 8; }], ['Number', function (p) { return /\d/.test(p); }], ['Symbol', function (p) { return /[^A-Za-z0-9]/.test(p); }], ['Upper & lower case', function (p) { return /[a-z]/.test(p) && /[A-Z]/.test(p); }]];
  }

  // ---------- password strength bar + checklist + borders ----------
  var pwFields = [];
  function initPw(cfg) {
    var input = $(cfg.id);
    if (!input || input.dataset.fcPw) return;
    input.dataset.fcPw = '1';
    var items = checklist();
    var meter = document.createElement('div');
    meter.className = 'fc-meter';
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-label', 'Password strength');
    meter.setAttribute('aria-valuemin', '0'); meter.setAttribute('aria-valuemax', '4'); meter.setAttribute('aria-valuenow', '0');
    meter.innerHTML = '<div class="fc-row"><div class="fc-track"><div class="fc-fill"></div></div><span class="fc-lab"></span></div>' +
      '<div class="fc-checks">' + items.map(function (i) { return '<span class="fc-chk">' + i[0] + '</span>'; }).join('') + '</div><p class="fc-warn" role="alert"></p>';
    placeUnder(input.closest('.pw-wrap') || input, meter);
    var f = { input: input, confirm: cfg.confirm, meter: meter, fill: meter.querySelector('.fc-fill'), lab: meter.querySelector('.fc-lab'), chks: [].slice.call(meter.querySelectorAll('.fc-chk')), items: items, warn: meter.querySelector('.fc-warn'), cmsg: null, last: null };
    pwFields.push(f);
    input.addEventListener('input', function () { paintPw(f); });
    var c = cfg.confirm && $(cfg.confirm);
    if (c && !c.dataset.fcConf) {
      c.dataset.fcConf = '1';
      f.cmsg = document.createElement('p'); f.cmsg.className = 'fc-msg'; f.cmsg.setAttribute('aria-live', 'polite');
      placeUnder(c.closest('.pw-wrap') || c, f.cmsg); describe(c, f.cmsg);
      c.addEventListener('input', function () { paintPw(f); });
      c.addEventListener('blur', function () { c.dataset.fcTouched = '1'; paintPw(f); });
    }
    // refuse very easy passwords when the form is sent (runs before the page's own submit code)
    var form = input.closest('form');
    if (form && !form.dataset.fcGuard) {
      form.dataset.fcGuard = '1';
      form.addEventListener('submit', function (e) {
        for (var i = 0; i < pwFields.length; i++) {
          var g = pwFields[i], pw = g.input.value;
          if (g.input.closest('form') === form && document.body.contains(g.input) && pw.length >= minLen() && tooEasy(pw)) {
            e.preventDefault(); e.stopImmediatePropagation();
            g.warn.textContent = '\u2715 That password is too easy to guess. Add more characters, numbers or symbols.'; g.warn.classList.add('show');
            shake(g.meter); g.input.focus(); return;
          }
        }
      }, true);
    }
    paintPw(f);
  }
  function paintPw(f) {
    var pw = f.input.value, strict = isStrict(), lvl = strength(pw, strict), c = f.confirm && $(f.confirm);
    f.last = pw + '\u0000' + (c ? c.value : '');
    f.warn.classList.remove('show');
    f.meter.classList.toggle('on', lvl > 0);
    f.meter.setAttribute('aria-valuenow', lvl);
    f.fill.style.width = (lvl * 25) + '%';
    f.fill.style.backgroundColor = COLORS[lvl] || COLORS[1];
    var text = lvl ? (lvl === 1 && pw.length >= minLen() ? 'Too easy' : LABELS[lvl]) : '';
    f.lab.textContent = lvl ? (lvl === 1 ? '\u2715 ' : '\u2713 ') + text : '';
    f.lab.style.color = (f.meter.classList.contains('fc-light') ? COLORS_LIGHT : COLORS)[lvl] || '';
    f.meter.setAttribute('aria-valuetext', text);
    f.items.forEach(function (it, i) { f.chks[i].classList.toggle('met', !!pw && it[1](pw)); });
    setState(f.input, !pw ? '' : lvl === 1 ? 'bad' : lvl === 2 ? 'mid' : 'ok');
    if (c) {
      var cv = c.value, st = !cv ? '' : cv === pw ? 'ok' : (c.dataset.fcTouched || pw.indexOf(cv) !== 0) ? 'bad' : '';   // still typing a matching start = neutral
      setState(c, st);
      f.cmsg.className = 'fc-msg' + (st ? ' on ' + st : '') + (f.cmsg.classList.contains('fc-light') ? ' fc-light' : '');
      f.cmsg.textContent = st === 'ok' ? '\u2713 Passwords match' : st === 'bad' ? '\u2715 Passwords do not match' : '';
    }
  }

  // ---------- username check ----------
  var userFields = [];
  function initUser(cfg) {
    var input = $(cfg.id);
    if (!input || input.dataset.fcUser) return;
    if (cfg.page && !$(cfg.page)) return;              // admin.html has its own rUser: leave it alone
    if (!window.TTAuth) return;
    input.dataset.fcUser = '1';
    var wrap = document.createElement('div'); wrap.className = 'fc-uwrap';
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    var ind = document.createElement('span'); ind.className = 'fc-ind'; ind.setAttribute('aria-hidden', 'true'); wrap.appendChild(ind);
    var msg = document.createElement('p'); msg.className = 'fc-msg'; msg.setAttribute('aria-live', 'polite');
    placeUnder(wrap, msg); describe(input, msg);
    var f = { input: input, mode: cfg.mode, ind: ind, msg: msg, timer: 0, last: input.value };
    userFields.push(f);
    input.addEventListener('input', function () { startUser(f); });
    if (input.value) startUser(f);
  }
  var TICK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function showUser(f, state, text) {
    setState(f.input, state === 'ok' || state === 'bad' ? state : '');
    f.ind.classList.toggle('show', !!state);
    f.ind.innerHTML = state === 'busy' ? '<span class="fc-spin"></span>' : state === 'ok' ? TICK : state === 'bad' ? CROSS : '';
    f.msg.className = 'fc-msg' + (text ? ' on ' + state : '') + (f.msg.classList.contains('fc-light') ? ' fc-light' : '');
    f.msg.textContent = text ? (state === 'ok' ? '\u2713 ' : state === 'bad' ? '\u2715 ' : '') + text : '';
  }
  function startUser(f) {
    clearTimeout(f.timer);
    f.last = f.input.value;
    var name = norm(f.input.value), A = window.TTAuth;
    if (!name) return showUser(f, '', '');
    if (f.mode === 'exists' && name.indexOf('@') > -1) return EMAIL_RE.test(name) ? showUser(f, 'ok', '') : showUser(f, '', '');   // email instead of username
    if (f.mode === 'new') {                            // instant format checks first, no spinner needed
      if (name.length < 3) return showUser(f, 'bad', 'At least 3 characters.');
      if (!/^[a-z0-9._]{3,20}$/.test(name)) return showUser(f, 'bad', name.length > 20 ? 'At most 20 characters.' : 'Use only letters, numbers, . or _');
    }
    showUser(f, 'busy', 'Checking\u2026');
    f.timer = setTimeout(function () {
      if (norm(f.input.value) !== name) return;        // typed more while checking
      var u = A.users()[name], remote = typeof A.remoteUsernameTaken === 'function', where = remote ? '' : ' on this device';
      var stale = function () { return norm(f.input.value) !== name; };
      if (f.mode !== 'new') return u && u.role !== 'admin' ? showUser(f, 'ok', 'Account found.') : showUser(f, 'bad', 'No account with that username on this device.');
      if (A.RESERVED.indexOf(name) > -1) return showUser(f, 'bad', 'That username is reserved.');
      if (u && !u.pending) return showUser(f, 'bad', 'Username is already taken' + where + '.');
      if (!remote) return showUser(f, 'ok', 'Username is available' + where + '.');
      Promise.resolve().then(function () { return A.remoteUsernameTaken(name); }).then(function (taken) {
        if (stale()) return;
        taken ? showUser(f, 'bad', 'Username is already taken.') : showUser(f, 'ok', 'Username is available.');
      }, function () { if (!stale()) showUser(f, 'ok', 'Available (server not reachable).'); });
    }, CHECK_MS);
  }

  // ---------- email address check (format only; the confirmation email proves it is real) ----------
  var emailFields = [];
  function initEmail(id) {
    var input = $(id);
    if (!input || input.dataset.fcMail) return;
    input.dataset.fcMail = '1';
    var msg = document.createElement('p'); msg.className = 'fc-msg'; msg.setAttribute('aria-live', 'polite');
    placeUnder(input, msg); describe(input, msg);
    var f = { input: input, msg: msg, last: input.value, touched: false };
    emailFields.push(f);
    input.addEventListener('input', function () { paintEmail(f); });
    input.addEventListener('blur', function () { f.touched = true; paintEmail(f); });
    paintEmail(f);
  }
  function paintEmail(f) {
    var v = f.input.value.trim(), ok = EMAIL_RE.test(v);
    f.last = f.input.value;
    var st = !v ? '' : ok ? 'ok' : f.touched ? 'bad' : '';                  // no red while still typing
    setState(f.input, st);
    f.msg.className = 'fc-msg' + (st ? ' on ' + st : '') + (f.msg.classList.contains('fc-light') ? ' fc-light' : '');
    f.msg.textContent = st === 'ok' ? '\u2713 Email address looks valid' : st === 'bad' ? '\u2715 Enter a valid email address' : '';
  }

  // ---------- current-password check (Profile: Change password, Recovery question): green = it is your password ----------
  var CUR = ['cOld', 'qPw', 'dPw'], curFields = [];
  function initCur(id) {
    var input = $(id), A = window.TTAuth;
    if (!input || input.dataset.fcCur || !A || isAdminPage()) return;
    var name = localStorage.getItem(A.K.session); if (!name) return;
    input.dataset.fcCur = '1';
    var msg = document.createElement('p'); msg.className = 'fc-msg'; msg.setAttribute('aria-live', 'polite');
    placeUnder(input.closest('.pw-wrap') || input, msg); describe(input, msg);
    var f = { input: input, msg: msg, timer: 0, seq: 0, last: input.value, name: name };
    curFields.push(f);
    input.addEventListener('input', function () { startCur(f, 700); });          // wait for a pause in typing, so no red flicker mid-word
    input.addEventListener('blur', function () { if (input.value) startCur(f, 0); });
  }
  function paintCur(f, st) {
    setState(f.input, st);
    f.msg.className = 'fc-msg' + (st ? ' on ' + st : '') + (f.msg.classList.contains('fc-light') ? ' fc-light' : '');
    f.msg.textContent = st === 'ok' ? '\u2713 That is your current password' : st === 'bad' ? '\u2715 That is not your current password' : '';
  }
  function startCur(f, delay) {
    clearTimeout(f.timer); f.last = f.input.value; var v = f.input.value, my = ++f.seq;
    paintCur(f, '');
    if (!v) return;
    f.timer = setTimeout(function () {
      var A = window.TTAuth, u = A.users()[f.name];
      if (!u || u.role === 'admin') return;
      A.hashPw(v, u.salt).then(function (h) { if (my === f.seq) paintCur(f, h === u.hash ? 'ok' : 'bad'); }, function () {});
    }, delay);
  }

  // ---------- phone keyboard: Enter = next box, last box sends; focused box scrolls clear of the keyboard ----------
  function wireKeyboard() {
    if (isAdminPage()) return;
    [].forEach.call(document.querySelectorAll('form[novalidate]'), function (form) {
      if (form.dataset.fcKeys) return; form.dataset.fcKeys = '1';
      var fields = function () { return [].filter.call(form.querySelectorAll('input'), function (i) { return i.type !== 'checkbox' && i.type !== 'hidden' && i.type !== 'button' && i.offsetParent !== null; }); };
      [].forEach.call(form.querySelectorAll('input'), function (i) {
        if (i.type === 'checkbox') return;
        if (/(User|Email)$/.test(i.id) || i.type === 'email') { i.setAttribute('autocorrect', 'off'); i.setAttribute('spellcheck', 'false'); i.setAttribute('autocapitalize', 'none'); }
        i.setAttribute('enterkeyhint', 'next');
      });
      form.addEventListener('focusin', function () { [].forEach.call(form.querySelectorAll('input'), function (i) { if (i.type !== 'checkbox') i.setAttribute('enterkeyhint', 'next'); }); var l = fields(); if (l.length) l[l.length - 1].setAttribute('enterkeyhint', 'go'); });
      form.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
        var l = fields(), at = l.indexOf(e.target);
        if (at > -1 && at < l.length - 1) { e.preventDefault(); l[at + 1].focus(); }   // last box: the browser sends the form as usual
      });
    });
  }
  var scrollTimer = 0;
  function keepVisible() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { var a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT') && window.innerWidth < 1024) { try { a.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { a.scrollIntoView(); } } }, 280);
  }
  document.addEventListener('focusin', keepVisible);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', keepVisible);   // keyboard opened / closed

  // ---------- form errors: shake; a failed log-in also turns both boxes red ----------
  var watched = [];
  function wireErrors() {
    if (isAdminPage() || !window.MutationObserver) return;
    [].forEach.call(document.querySelectorAll('form [role="alert"]'), function (p) {
      if (p.dataset.fcWatch || p.classList.contains('fc-warn')) return; p.dataset.fcWatch = '1';
      new MutationObserver(function () {
        if (!p.textContent.trim()) return;
        shake(p);
        if (p.id === 'lErr') [$('lUser'), $('lPass')].forEach(function (el) { if (!el) return; setState(el, 'bad'); shake(el); });
      }).observe(p, { childList: true, characterData: true, subtree: true });
    });
    ['lUser', 'lPass'].forEach(function (id) { var el = $(id); if (el && !el.dataset.fcLogin) { el.dataset.fcLogin = '1'; el.addEventListener('input', function () { setState($('lUser'), ''); setState($('lPass'), ''); }); } });
  }

  // ---------- start-up, late-built fields (admin settings) and values set by code / autofill ----------
  function scan() { PW.forEach(initPw); USERS.forEach(initUser); CUR.forEach(initCur); EMAILS.forEach(initEmail); wireKeyboard(); wireErrors(); }
  scan();
  if (window.MutationObserver) new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
  setInterval(function () {
    if (document.hidden) return;
    pwFields.forEach(function (f) {
      if (!document.body.contains(f.input)) return;
      var c = f.confirm && $(f.confirm), key = f.input.value + '\u0000' + (c ? c.value : '');
      if (key !== f.last) paintPw(f);
    });
    userFields.forEach(function (f) { if (document.body.contains(f.input) && f.input.value !== f.last) startUser(f); });
    emailFields.forEach(function (f) { if (document.body.contains(f.input) && f.input.value !== f.last) paintEmail(f); });
    curFields.forEach(function (f) { if (document.body.contains(f.input) && f.input.value !== f.last) startCur(f, 700); });
  }, 300);
})();
