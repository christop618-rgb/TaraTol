// Website content published online by the admin (see supabase-setup.sql, Part 6).
//   Everyone (no log-in needed): pulls the latest published content in the background and keeps it in the same storage keys the
//   pages already read, so spots, towns, notices, featured spots, achievements, Tara settings and fares update for all visitors.
//   Admin (connected under Community > Online): edits made in the admin pages are published automatically a moment after saving.
// The latest version is used on the next page load; notices update immediately.
// Public API: TTSite.run(force) | TTSite.pull() | TTSite.info() | TTSite.onStatus(fn) | TTSite.enableAdmin(getToken)
(function () {
  'use strict';
  var S = window.TTSupa;
  if (!S || window.TTSite) return;
  var MAP = { catalog: 'taratol_admin_catalog', fares: 'taratol_admin_fares', rejected: 'taratol_admin_rejected' };
  var STATE_KEY = 'taratol_site_state';
  var getToken = null, running = null, kickTimer = 0, listeners = [], st = { state: 'off', last: 0, msg: '' }, lastPull = 0;
  var rawSet = Storage.prototype.setItem;                                   // the real setItem (our own writes must not trigger a publish)

  // ---------- helpers ----------
  var rd = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var parse = function (raw) { try { return JSON.parse(raw); } catch (e) { return undefined; } };
  function canon(v) { return JSON.stringify(v, function (k, x) { if (x && typeof x === 'object' && !Array.isArray(x)) { var o = {}; Object.keys(x).sort().forEach(function (key) { o[key] = x[key]; }); return o; } return x; }); }
  function hash(str) { var h = 5381; for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + str.length; }
  var hv = function (v) { return hash(canon(v)); };
  var isBlank = function (v) { return v === null || v === undefined || (Array.isArray(v) ? !v.length : typeof v === 'object' ? !Object.keys(v).length : false); };
  function load() { var s = parse(rd(STATE_KEY)); return (s && typeof s === 'object') ? { h: s.h || {}, v: s.v || {} } : { h: {}, v: {} }; }
  function save(s) { try { rawSet.call(localStorage, STATE_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  function setStatus(state, msg) { st.state = state; st.msg = msg || ''; listeners.forEach(function (f) { try { f(info()); } catch (e) { /* ignore */ } }); }
  function HttpError(status, body) { var e = new Error('HTTP ' + status + ' ' + String(body || '').slice(0, 160)); e.status = status; return e; }
  var isNet = function (e) { return !e || e.status === undefined; };

  // what the admin has changed here since the last publish
  function dirtyKeys(s) {
    return Object.keys(MAP).filter(function (k) {
      var raw = rd(MAP[k]); if (raw === null) return false;
      var v = parse(raw); if (v === undefined) return false;
      if (s.h[k] === undefined) return !isBlank(v);                          // never synced: only real edits count
      return hv(v) !== s.h[k];
    });
  }
  function info() {
    var s = load(), dirty = dirtyKeys(s), keys = {};
    Object.keys(MAP).forEach(function (k) { keys[k] = { published: s.v[k] || '', pending: dirty.indexOf(k) >= 0, has: rd(MAP[k]) !== null }; });
    return { state: st.state, last: st.last, msg: st.msg, keys: keys, pending: dirty.length, admin: !!getToken };
  }

  // ---------- pull: everyone ----------
  function pull() {
    return S.raw('/rest/v1/site_docs?select=key,value,updated_at', { token: getToken && getToken() || '', headers: { 'Content-Type': 'application/json' }, timeout: 15000 }).then(function (r) {
      return r.text().then(function (t) { if (!r.ok) throw HttpError(r.status, t); return parse(t) || []; });
    }).then(function (rows) {
      var s = load(), changed = false;
      rows.forEach(function (r) {
        var lk = MAP[r.key]; if (!lk) return;
        var mineRaw = rd(lk), mine = mineRaw === null ? undefined : parse(mineRaw), known = s.h[r.key];
        var edited = mine !== undefined && !(known === undefined && isBlank(mine)) && (known === undefined ? true : hv(mine) !== known);
        // edited here since the last sync = this admin's unpublished work: keep it (it is published next); otherwise take the server's version
        if (edited && known !== undefined) return;
        if (mine === undefined || hv(mine) !== hv(r.value)) { try { rawSet.call(localStorage, lk, JSON.stringify(r.value)); changed = true; } catch (e) { return; } }
        s.h[r.key] = hv(r.value); s.v[r.key] = r.updated_at;
      });
      save(s); lastPull = Date.now();
      if (changed) try { window.dispatchEvent(new Event('taratol-site-updated')); } catch (e) { /* old browser */ }
    });
  }

  // ---------- push: admin ----------
  function push(force) {
    var tok = getToken && getToken(); if (!tok) return Promise.resolve(0);
    var s = load(), keys = force ? Object.keys(MAP).filter(function (k) { var v = parse(rd(MAP[k]) || 'null'); return rd(MAP[k]) !== null && v !== undefined && !isBlank(v); }) : dirtyKeys(s);
    if (!keys.length) return Promise.resolve(0);
    var body = keys.map(function (k) { return { key: k, value: parse(rd(MAP[k])) }; });
    return S.raw('/rest/v1/site_docs?on_conflict=key', { method: 'POST', token: tok, headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(body), timeout: 25000 }).then(function (r) {
      return r.text().then(function (t) {
        if (!r.ok) throw HttpError(r.status, t);
        var now = new Date().toISOString();
        keys.forEach(function (k) { s.h[k] = hv(parse(rd(MAP[k]))); s.v[k] = now; });
        save(s); return keys.length;
      });
    });
  }

  function run(force) {
    if (running) return running;
    running = (navigator.onLine === false ? Promise.reject(Object.assign(new Error('offline'))) : pull()).then(function () { return push(force); }).then(function (n) {
      st.last = Date.now(); setStatus(getToken && getToken() ? 'ok' : 'off', n ? 'published ' + n : '');
    }, function (e) {
      if (isNet(e)) setStatus('offline', 'cannot reach the server');
      else if (e.status === 401 || e.status === 403) setStatus('error', 'This online account is not allowed to publish. Reconnect as an admin.');
      else if (e.status === 404 || /relation|schema cache|does not exist/i.test(e.message)) setStatus('error', 'The website tables are missing. Run supabase-setup.sql (Part 6).');
      else setStatus('error', e.message);
    }).then(function () { running = null; });
    return running;
  }
  function kick() { clearTimeout(kickTimer); kickTimer = setTimeout(function () { run(); }, 1500); }

  // ---------- admin: publish edits automatically ----------
  function enableAdmin(tokenFn) {
    getToken = tokenFn;
    Storage.prototype.setItem = function (k, v) {                          // an edit saved in the admin pages = publish it shortly after
      rawSet.call(this, k, v);
      if (this === localStorage) for (var x in MAP) if (MAP[x] === k) { kick(); break; }
    };
    setInterval(function () { if (!document.hidden && getToken()) run(); }, 30000);
    run();
  }

  window.TTSite = { run: run, pull: pull, info: info, onStatus: function (f) { listeners.push(f); }, enableAdmin: enableAdmin };

  // visitors: fetch shortly after a page opens, when the connection returns, and when the tab is shown again
  var auto = function () { if (!getToken && Date.now() - lastPull > 45000) run(); };
  setTimeout(auto, 700);
  window.addEventListener('online', function () { run(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) auto(); });
})();
