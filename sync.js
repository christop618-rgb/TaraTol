// TaraTol sync: keeps each online account's diary, photos, albums, featured spots and settings in the Supabase database
// (this device keeps a working copy, so the app still works offline and catches up later).
//   - Diary entries: one row each. Whatever changed on this device is pushed, whatever changed elsewhere is pulled.
//     If the same entry was edited on two devices before syncing, this device's version wins.
//   - Photos: compressed, uploaded to the private "photos" bucket (folder = your account id), downloaded on other devices.
//   - Albums / featured spots / settings: small documents, same rule as above.
// Needs: supabase.js (session + requests), image-compress.js (optional), and supabase-setup.sql run once.
//   - Achievement best results (posts, best post reacts, trip stops) merge by taking the HIGHEST value per field, never "last write wins",
//     so an old device can not lower a badge.
// Public API: TTSync.run() | TTSync.kick() | TTSync.status() | TTSync.onStatus(fn)
(function () {
  'use strict';
  var DOCS = [['albums', 'taratol_albums'], ['featured', 'taratol_user_featured'], ['settings', 'taratol_set'], ['achievements', 'taratol_ach_hw']];   // doc name -> localStorage key base
  var DIARY = 'taratol_diary_entries', MAX_PHOTO = 8 * 1024 * 1024, RECOMPRESS_ABOVE = 350 * 1024, RETRY_MISS_MS = 3600 * 1000;
  var S = window.TTSupa;
  var listeners = [], st = { state: 'off', last: 0, msg: '' }, running = null, kickTimer = 0;

  // ---------- small helpers ----------
  var who = function () { try { return localStorage.getItem('taratol_session') || ''; } catch (e) { return ''; } };
  var lk = function (base, name) { return base + ':' + name; };
  var rd = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
  var wr = function (key, val) { try { localStorage.setItem(key, val); return true; } catch (e) { return false; } };
  function hash(str) { var h = 5381; for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + str.length; }
  function canon(v) { return JSON.stringify(v, function (k, x) { if (x && typeof x === 'object' && !Array.isArray(x)) { var o = {}; Object.keys(x).sort().forEach(function (key) { o[key] = x[key]; }); return o; } return x; }); }
  var parse = function (raw, dflt) { try { var v = JSON.parse(raw); return v == null ? dflt : v; } catch (e) { return dflt; } };
  // an empty album list / settings object that was never synced is just the default, not something to upload over real data
  var isBlank = function (raw) { var v = parse(raw, null); return v === null || (Array.isArray(v) ? !v.length : typeof v === 'object' ? !Object.keys(v).length : false); };
  var eh = function (e) { return hash(JSON.stringify([e.title || '', e.content || '', e.entry_date || '', e.photoIds || []])); };
  var dh = function (raw) { try { return hash(canon(JSON.parse(raw))); } catch (e) { return hash(String(raw)); } };
  function setStatus(state, msg) { st.state = state; st.msg = msg || ''; listeners.forEach(function (f) { try { f(status()); } catch (e) { /* ignore */ } }); }
  function status() { return { state: st.state, last: st.last, msg: st.msg }; }

  function isOnlineAccount(name) {
    var u = parse(rd('taratol_users'), {})[name];
    return !!(u && u.email && u.role !== 'admin');
  }
  var stKey = function (name) { return lk('taratol_sync_state', name); };
  function loadState(name) { var s = parse(rd(stKey(name)), {}); s.pull = s.pull || {}; s.dh = s.dh || {}; s.docs = s.docs || {}; s.up = s.up || []; s.miss = s.miss || {}; return s; }
  function saveState(name, s) { wr(stKey(name), JSON.stringify(s)); }

  // ---------- requests ----------
  function HttpError(status, body) { var e = new Error('HTTP ' + status + ' ' + String(body || '').slice(0, 200)); e.status = status; return e; }
  function rest(path, tok, o) {
    o = o || {};
    var headers = { 'Content-Type': 'application/json' }; if (o.prefer) headers.Prefer = o.prefer;
    return S.raw('/rest/v1/' + path, { method: o.method || 'GET', token: tok, headers: headers, body: o.body ? JSON.stringify(o.body) : undefined, timeout: 25000 }).then(function (r) {
      return r.text().then(function (t) { if (!r.ok) throw HttpError(r.status, t); return t ? parse(t, null) : null; });
    });
  }
  var isNet = function (e) { return !e || e.status === undefined; };   // fetch failed / timed out = offline

  // ---------- photo storage on this device (IndexedDB, same store the app uses) ----------
  function idb() { return new Promise(function (res, rej) { var r = indexedDB.open('taratol_photos', 1); r.onupgradeneeded = function () { r.result.createObjectStore('p'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function idbGet(db, id) { return new Promise(function (res, rej) { var q = db.transaction('p').objectStore('p').get(id); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { rej(q.error); }; }); }
  function idbHas(db, id) { return new Promise(function (res) { var q = db.transaction('p').objectStore('p').count(id); q.onsuccess = function () { res(q.result > 0); }; q.onerror = function () { res(false); }; }); }
  function idbPut(db, id, blob) { return new Promise(function (res, rej) { var tx = db.transaction('p', 'readwrite'); tx.objectStore('p').put(blob, id); tx.oncomplete = res; tx.onerror = function () { rej(tx.error); }; }); }

  // ---------- diary ----------
  function syncDiary(name, uid, tok, s, ctx) {
    var key = lk(DIARY, name), raw = rd(key);
    if (raw === null && Object.keys(s.dh).length) { s.dh = {}; s.pull.diary = ''; }       // this device's copy is gone (site data cleared): re-download instead of treating it as "deleted"
    var list = parse(raw, []), map = {}; list.forEach(function (e) { map[String(e.id)] = e; });
    var since = s.pull.diary || '1970-01-01T00:00:00Z', changed = false, safety = 0;
    function pullPage() {
      return rest('diary_entries?select=id,title,content,entry_date,photo_ids,deleted,updated_at&updated_at=gte.' + encodeURIComponent(since) + '&order=updated_at.asc&limit=500', tok).then(function (rows) {
        rows = rows || [];
        rows.forEach(function (r) {
          var id = String(r.id), mine = map[id], last = s.dh[id], dirty = mine && eh(mine) !== last;
          if (r.deleted) { if (mine && !dirty) { delete map[id]; changed = true; } delete s.dh[id]; return; }
          var e = { id: Number(r.id), title: r.title, content: r.content, entry_date: r.entry_date, photoIds: (r.photo_ids || []).filter(function (i) { return /^[\w-]{1,64}$/.test(i); }) };
          if (!mine) {
            if (last !== undefined) return;                                       // known entry that is gone here = deleted on this device: the deletion is pushed below, not undone
            map[id] = e; s.dh[id] = eh(e); changed = true;
          }
          else if (!dirty) { if (eh(mine) !== eh(e)) { map[id] = e; changed = true; } s.dh[id] = eh(e); }   // unchanged here: take the server's version
          // else: edited here as well, this device's version wins and is pushed below
        });
        if (rows.length) since = rows[rows.length - 1].updated_at;
        if (rows.length >= 500 && ++safety < 50) return pullPage();
      });
    }
    return pullPage().then(function () {
      s.pull.diary = since;
      var local = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.id - a.id; });
      if (changed) { wr(key, JSON.stringify(local)); ctx.changed = true; }
      // push what is new / edited here, and the entries deleted here
      var rows = [], sent = {}, gone = [];
      local.forEach(function (e) { var id = String(e.id); if (eh(e) !== s.dh[id]) { rows.push({ user_id: uid, id: e.id, title: String(e.title || '').slice(0, 300), content: String(e.content || '').slice(0, 100000), entry_date: e.entry_date || null, photo_ids: e.photoIds || [], deleted: false }); sent[id] = eh(e); } });
      Object.keys(s.dh).forEach(function (id) { if (!map[id]) { rows.push({ user_id: uid, id: Number(id), title: '', content: '', entry_date: null, photo_ids: [], deleted: true }); gone.push(id); } });
      var chain = Promise.resolve();
      for (var i = 0; i < rows.length; i += 100) (function (chunk) { chain = chain.then(function () { return rest('diary_entries?on_conflict=user_id,id', tok, { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: chunk }); }); })(rows.slice(i, i + 100));
      return chain.then(function () { Object.keys(sent).forEach(function (id) { s.dh[id] = sent[id]; }); gone.forEach(function (id) { delete s.dh[id]; }); ctx.pushed += rows.length; });
    });
  }

  // ---------- documents: albums, featured spots, settings, achievement best results ----------
  function mergeBest(a, b) {
    var o = {}; a = a && typeof a === 'object' ? a : {}; b = b && typeof b === 'object' ? b : {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) { var x = Number(a[k]) || 0, y = Number(b[k]) || 0; o[k] = Math.max(x, y); });
    return o;
  }
  function syncDocs(name, uid, tok, s, ctx) {
    var since = s.pull.docs || '1970-01-01T00:00:00Z';
    return rest('user_docs?select=key,value,updated_at&updated_at=gte.' + encodeURIComponent(since) + '&order=updated_at.asc&limit=100', tok).then(function (rows) {
      (rows || []).forEach(function (r) {
        var d = DOCS.filter(function (x) { return x[0] === r.key; })[0]; if (!d) return;
        var key = lk(d[1], name), mine = rd(key), last = s.docs[r.key], serverH = hash(canon(r.value));
        var dirty = mine !== null && dh(mine) !== last && !(last === undefined && isBlank(mine));
        if (r.key === 'achievements') {                                              // best results: keep the higher number of each field, here and online
          var m = mergeBest(parse(mine, {}), r.value);
          if (mine === null || canon(m) !== canon(parse(mine, {}))) { wr(key, JSON.stringify(m)); ctx.changed = true; }
          s.docs[r.key] = serverH;                                                   // if this device is higher than the server, the push below sends the merged result
          if (r.updated_at > since) since = r.updated_at;
          return;
        }
        if (!dirty) { if (mine === null || dh(mine) !== serverH) { wr(key, JSON.stringify(r.value)); ctx.changed = true; } s.docs[r.key] = serverH; }
        if (r.updated_at > since) since = r.updated_at;
      });
      s.pull.docs = since;
      var out = [];
      DOCS.forEach(function (d) { var raw = rd(lk(d[1], name)); if (raw !== null && dh(raw) !== s.docs[d[0]] && !(s.docs[d[0]] === undefined && isBlank(raw))) out.push({ user_id: uid, key: d[0], value: parse(raw, null), _h: dh(raw) }); });
      out = out.filter(function (o) { return o.value !== null; });
      if (!out.length) return;
      return rest('user_docs?on_conflict=user_id,key', tok, { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: out.map(function (o) { return { user_id: o.user_id, key: o.key, value: o.value }; }) }).then(function () { out.forEach(function (o) { s.docs[o.key] = o._h; }); ctx.pushed += out.length; });
    });
  }

  // ---------- photos ----------
  function referenced(name) {
    var ids = {};
    parse(rd(lk(DIARY, name)), []).forEach(function (e) { (e.photoIds || []).forEach(function (i) { ids[i] = 1; }); });
    parse(rd(lk('taratol_albums', name)), []).forEach(function (a) { ((a && a.photoIds) || []).forEach(function (i) { ids[i] = 1; }); });
    return ids;
  }
  function syncPhotos(name, uid, tok, s, ctx) {
    var ref = referenced(name), upSet = {}; s.up.forEach(function (i) { upSet[i] = 1; });
    var now = Date.now(), jobs = [];
    ctx.tooBig = 0;
    // the admin-set limits (readable by everyone); if they cannot be read the last known (or default) values are used
    return rest('app_settings?key=eq.photo_limits&select=value', tok).then(function (r) { var v = r && r[0] && r[0].value; if (v) s.limits = { max_photos: Number(v.max_photos), max_kb: Number(v.max_kb) }; }, function () { /* keep the last known limits */ }).then(idb).then(function (db) {
      var ids = Object.keys(ref);
      return Promise.all(ids.map(function (id) { return idbHas(db, id).then(function (h) { return [id, h]; }); })).then(function (have) {
        var local = {}; have.forEach(function (x) { local[x[0]] = x[1]; });
        // 1) upload photos that exist here and are not on the server yet
        ids.filter(function (id) { return local[id] && !upSet[id]; }).forEach(function (id) { jobs.push(function () { return upload(db, id); }); });
        // 2) download photos other devices added
        ids.filter(function (id) { return !local[id] && !(s.miss[id] && now - s.miss[id] < RETRY_MISS_MS); }).forEach(function (id) { jobs.push(function () { return download(db, id); }); });
        // 3) remove from the server photos that were deleted here (not referenced any more and gone from this device)
        var del = s.up.filter(function (id) { return !ref[id]; });
        return Promise.all(del.map(function (id) { return idbHas(db, id).then(function (h) { return [id, h]; }); })).then(function (chk) {
          chk.forEach(function (x) { if (!x[1]) jobs.push(function () { return remove(x[0]); }); });
          return jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve());
        });
      });
      function upload(db, id) {
        var L = s.limits || { max_photos: 50, max_kb: 500 }, maxB = L.max_kb * 1024;
        if (ctx.limit) return;                                                                 // limit already reached in this run
        if (L.max_photos >= 0 && s.up.length >= L.max_photos) { ctx.limit = true; return; }
        return idbGet(db, id).then(function (blob) {
          if (!blob) return;
          var pre = (blob.size > maxB * 0.9 && window.TTCompress && /^image\//.test(blob.type || '')) ? window.TTCompress.image(blob, { targetKB: Math.floor(L.max_kb * 0.9) }) : Promise.resolve(blob);
          return pre.then(function (b) {
            if (b !== blob && b.size < blob.size) return idbPut(db, id, b).then(function () { return b; }, function () { return b; });   // keep the smaller copy on this device too
            return blob;
          }).then(function (b) {
            if (b.size > maxB) { ctx.tooBig++; return; }                                       // still over the per-photo limit: stays on this device only
            // 1) the row first (this is where the database enforces the limit), 2) then the file
            return rest('photos?on_conflict=user_id,id', tok, { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: [{ user_id: uid, id: id, size: b.size }] }).then(function () {
              return S.raw('/storage/v1/object/photos/' + uid + '/' + id, { method: 'POST', token: tok, headers: { 'Content-Type': b.type || 'image/jpeg', 'x-upsert': 'true' }, body: b, timeout: 90000 }).then(function (r) {
                if (r.ok) return;
                return r.text().then(function (t) { throw HttpError(r.status, t); });
              }).then(function () { s.up.push(id); ctx.pushed++; }, function (e) {
                return rest('photos?user_id=eq.' + uid + '&id=eq.' + encodeURIComponent(id), tok, { method: 'DELETE' }).catch(function () {}).then(function () { throw e; });   // undo the row so it is not counted
              });
            }, function (e) {
              if (e.status && /photo limit reached/i.test(e.message)) { ctx.limit = true; return; }
              if (e.status && /photo too large/i.test(e.message)) { ctx.tooBig++; return; }
              throw e;
            });
          });
        });
      }
      function download(db, id) {
        return S.raw('/storage/v1/object/authenticated/photos/' + uid + '/' + id, { token: tok, timeout: 60000 }).then(function (r) {
          if (r.status === 404 || r.status === 400) { s.miss[id] = Date.now(); return; }
          if (!r.ok) throw HttpError(r.status, '');
          return r.blob().then(function (b) { return idbPut(db, id, b); }).then(function () { if (s.up.indexOf(id) < 0) s.up.push(id); ctx.changed = true; });
        });
      }
      function remove(id) {
        return S.raw('/storage/v1/object/photos/' + uid + '/' + id, { method: 'DELETE', token: tok }).then(function (r) {
          if (!r.ok && r.status !== 404 && r.status !== 400) throw HttpError(r.status, '');
          return rest('photos?user_id=eq.' + uid + '&id=eq.' + encodeURIComponent(id), tok, { method: 'DELETE' });
        }).then(function () { s.up = s.up.filter(function (i) { return i !== id; }); ctx.pushed++; });
      }
    });
  }

  // ---------- one full sync ----------
  function doSync() {
    var name = who();
    if (!name || !S || !isOnlineAccount(name)) { setStatus('off'); return Promise.resolve(); }
    return S.session(name).then(function (se) {
      if (!se) { setStatus('login', 'Log in online again to keep syncing.'); return; }
      if (navigator.onLine === false) { setStatus('offline'); return; }
      setStatus('syncing');
      var s = loadState(name), ctx = { changed: false, pushed: 0, limit: false, tooBig: 0 };
      return syncDiary(name, se.uid, se.token, s, ctx)
        .then(function () { return syncDocs(name, se.uid, se.token, s, ctx); })
        .then(function () { return syncPhotos(name, se.uid, se.token, s, ctx); })
        .then(function () {
          st.last = Date.now(); s.last = st.last; saveState(name, s);
          setStatus('ok', ctx.limit ? 'photo limit reached, newer photos stay on this phone' : ctx.tooBig ? 'some photos are too large to upload' : '');
          if (ctx.changed) notify();
        }, function (e) {
          saveState(name, s);                                                              // keep the progress made before the failure
          if (isNet(e)) setStatus('offline');
          else if (e.status === 401 || e.status === 403) setStatus('login', 'Log in online again to keep syncing.');
          else if (e.status === 404 || /relation|schema cache|does not exist/i.test(e.message)) setStatus('error', 'The database tables are missing. Run supabase-setup.sql in Supabase.');
          else setStatus('error', e.message);
        });
    });
  }
  function run() {
    if (running) return running;
    var go = function () { return doSync(); };
    running = ((navigator.locks && navigator.locks.request) ? navigator.locks.request('taratol-sync', { ifAvailable: true }, function (lock) { return lock ? go() : undefined; }) : go())
      .catch(function () { /* never throw into the page */ }).then(function () { running = null; });
    return running;
  }
  function kick() { clearTimeout(kickTimer); kickTimer = setTimeout(run, 2500); }                // after a save: sync shortly (changes are batched)

  // "New data from your other device" bar (the page itself keeps what it already shows until refreshed)
  function notify() {
    if (document.getElementById('ttSyncBar')) return;
    var bar = document.createElement('div'); bar.id = 'ttSyncBar'; bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:76px;z-index:70;max-width:420px;margin:0 auto;background:#063B46;color:#fff;border:1px solid #38C5C8;border-radius:14px;padding:10px 14px;font:600 14px Inter,system-ui,sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 8px 24px rgba(0,0,0,.35)';
    bar.innerHTML = '<span>Synced new data from your account.</span><span><button type="button" id="ttSyncGo" style="background:#38C5C8;color:#063B46;border:0;border-radius:999px;padding:6px 14px;font-weight:700">Refresh</button> <button type="button" id="ttSyncX" aria-label="Dismiss" style="background:none;border:0;color:#fff;font-size:20px;line-height:1">&times;</button></span>';
    document.body.appendChild(bar);
    document.getElementById('ttSyncGo').onclick = function () { location.reload(); };
    document.getElementById('ttSyncX').onclick = function () { bar.remove(); };
    setTimeout(function () { if (bar.parentNode) bar.remove(); }, 15000);
  }

  window.TTSync = { run: run, kick: kick, status: status, onStatus: function (f) { listeners.push(f); }, isOnlineAccount: function () { return isOnlineAccount(who()); } };

  // when to sync: shortly after a page opens, when the connection returns, when the tab is shown again, and every minute while open
  if (S) {
    setTimeout(run, 1500);
    window.addEventListener('online', run);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) run(); });
    setInterval(function () { if (!document.hidden) run(); }, 60000);
  }
})();
