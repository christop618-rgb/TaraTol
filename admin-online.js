// TaraTol Admin: ONLINE layer. Admin sign-in is an ordinary Supabase account that has been promoted (rows in public.admins).
// Everything about people (accounts, feed, photos, fare reports, activity log, statistics) is read and changed online, so the
// admin works from any device. Every call is checked again by the database (is_admin()), so hiding a button here is never the only protection.
(function () {
  'use strict';
  const S = window.TTSupa, D = window.TTAdminData;
  if (!S || !D) return;
  const SK = 'taratol_admin_auth', IDLE = 30 * 60 * 1000, KEEP = 30 * 24 * 3600 * 1000;
  const fail = m => { throw new Error(m); };
  const J = raw => { try { return JSON.parse(raw); } catch (e) { return null; } };
  const lc = x => String(x == null ? '' : x).toLowerCase();
  const akey = n => lc(String(n == null ? '' : n).trim() || 'Untitled');

  // ---------- admin session (access + refresh token; "keep me signed in" = localStorage, otherwise this tab only) ----------
  const rec = () => J(localStorage.getItem(SK)) || J(sessionStorage.getItem(SK));
  const put = r => { const to = r.keep ? localStorage : sessionStorage, other = r.keep ? sessionStorage : localStorage; to.setItem(SK, JSON.stringify(r)); other.removeItem(SK); };
  const clear = () => { localStorage.removeItem(SK); sessionStorage.removeItem(SK); };
  async function checkAdmin(token) { const r = await S.rpc('is_admin', {}, token); return !!(r.ok && r.json === true); }
  async function refresh(r) {
    try {
      const res = await S.raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: r.rt }), timeout: 15000 });
      const j = J(await res.text());
      if (!res.ok || !j || !j.access_token) { if (res.status === 400 || res.status === 401) clear(); return res.status === 400 || res.status === 401 ? null : r; }
      if (!(await checkAdmin(j.access_token))) { clear(); return null; }                       // demoted while signed in: out at the next refresh
      const n = Object.assign({}, r, { at: j.access_token, rt: j.refresh_token || r.rt, exp: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600) });
      put(n); return n;
    } catch (e) { return r; }                                                                 // offline: keep what we have for now
  }
  const Auth = {
    token() { const r = rec(); return r && r.exp * 1000 > Date.now() + 5000 ? r.at : ''; },
    name() { const r = rec(); return r && Date.now() < r.until ? r.name : ''; },
    email() { const r = rec(); return r ? r.email : '' },
    uid() { const r = rec(); return r ? r.uid : ''; }
  };
  window.TTAdminAuth = Auth;
  setInterval(() => { const r = rec(); if (r && r.exp * 1000 < Date.now() + 300000) refresh(r); }, 60000);   // keep the token fresh while the page is open

  async function rpc(name, args) {
    const t = Auth.token(); if (!t) fail('Please log in again.');
    const r = await S.rpc(name, args || {}, t);
    if (!r.ok) {
      if (r.status === 401) clear();
      const m = (r.json && (r.json.message || r.json.hint)) || ('Server error ' + r.status);
      fail(m === 'not allowed' ? 'This account is not an admin.' : m);
    }
    return r.json;
  }
  async function rest(path, o) {
    const t = Auth.token(); if (!t) fail('Please log in again.'); o = o || {};
    const r = await S.raw('/rest/v1/' + path, { method: o.method || 'GET', token: t, headers: { 'Content-Type': 'application/json' }, timeout: 20000 });
    const txt = await r.text(); if (!r.ok) fail((J(txt) && J(txt).message) || 'Server error ' + r.status); return J(txt);
  }
  const storage = (path, method, body) => S.raw('/storage/v1/' + path, { method, token: Auth.token(), headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, timeout: 30000 });

  // every admin action goes into the online activity log (best effort; never blocks the action)
  const online = { log(action, detail) { if (Auth.token()) S.rpc('admin_log_add', { action: String(action || ''), detail: String(detail == null ? '' : detail) }, Auth.token()).catch(() => {}); } };
  window.TTAdminOnline = online;

  // ---------- files: list / delete everything a person has in a bucket ----------
  async function listAll(bucket, prefix) {                      // folders come back without an id: walk into them
    const out = [];
    const r = await storage('object/list/' + bucket, 'POST', { prefix, limit: 100, offset: 0 });
    if (!r.ok) fail('Could not list files (' + r.status + ').');
    for (const x of (await r.json()) || []) {
      if (!x || !x.name) continue;
      if (x.id) out.push(prefix + x.name); else out.push(...await listAll(bucket, prefix + x.name + '/'));
    }
    return out;
  }
  async function removeFiles(bucket, paths) {
    for (let i = 0; i < paths.length; i += 50) {
      const r = await storage('object/' + bucket, 'DELETE', { prefixes: paths.slice(i, i + 50) });
      if (!r.ok) fail('Could not delete files (' + r.status + ').');
    }
  }
  online.purgeFiles = async uid => { for (const b of ['photos', 'feed']) for (let i = 0; i < 30; i++) { const l = await listAll(b, uid + '/'); if (!l.length) break; await removeFiles(b, l); } };
  const signUrls = async (bucket, paths) => {
    if (!paths.length) return {};
    const r = await storage('object/sign/' + bucket, 'POST', { expiresIn: 3600, paths });
    const out = {}; if (!r.ok) return out;
    ((await r.json()) || []).forEach(x => { if (x && x.signedURL && x.path) out[x.path] = S.url('/storage/v1' + x.signedURL); });
    return out;
  };

  // ---------- accounts ----------
  let accCache = [];
  const mapAcc = a => ({ username: a.username, role: a.is_admin ? 'admin' : 'user', builtin: false, created: a.created, hasRecovery: false, confirmed: !!a.confirmed,
    diary: a.diary, photos: a.photos, albums: 0, email: a.email, uid: a.user_id, no: a.member_no, last_seen: a.last_seen });
  const uidOf = name => { const a = accCache.find(x => x.username === name); if (!a) fail('No such account. Reload the list.'); return a.user_id; };

  Object.assign(D, {
    // ===== sign-in =====
    async hasAdmin() { return true; },
    async login(email, pw, keep) {
      email = String(email || '').trim().toLowerCase();
      if (!email || !pw) fail('Enter your email and password.');
      const r = await S.login(email, pw);
      if (!r.ok) fail(({ unconfirmed: 'Confirm your email first (open the link we sent you).', offline: 'Cannot reach the server. Check the connection.', invalid: 'Wrong email or password.' })[r.reason] || 'Could not log in. Try again.');
      if (!(await checkAdmin(r.token))) fail('This account is not an admin.');
      const name = r.username || email;
      put({ at: r.token, rt: r.refresh, exp: r.expires, uid: r.id, email, name, keep: !!keep, until: Date.now() + (keep ? KEEP : IDLE) });
      online.log('Admin logged in', name + (keep ? ' (kept signed in)' : ''));
      return name;
    },
    async logout() { const t = Auth.token(); online.log('Admin logged out', Auth.name()); if (t) { try { await S.raw('/auth/v1/logout', { method: 'POST', token: t, timeout: 5000 }); } catch (e) { /* offline */ } } clear(); },
    async session() {
      let r = rec(); if (!r) return null;
      if (Date.now() > r.until) { clear(); return null; }
      if (r.exp * 1000 < Date.now() + 120000) { r = await refresh(r); if (!r) return null; }
      return r.name;
    },
    touch() { const r = rec(); if (!r) return; r.until = Date.now() + (r.keep ? KEEP : IDLE); put(r); },
    rememberedUser() { const r = rec(); return r ? r.email : ''; },
    async usingDefaultPassword() { return false; },

    // ===== bell =====
    async bell(all) {
      const seen = all ? '1970-01-01T00:00:00Z' : (localStorage.getItem(BELL_KEY) || '1970-01-01'), users = await D.users(), reps = await D.reports(), notes = await D.notices();
      const live = notes.filter(n => n.active !== false);
      let activity = [], activityError = false; try { activity = (await rpc('admin_activity', { since: seen })) || []; } catch (e) { activityError = true; /* run supabase-notices-update.sql once */ }
      return { activity, activityError, reports: new Set(reps.map(r => r.post)).size, newUsers: users.filter(u => u.role !== 'admin' && u.created && u.created > seen).map(u => u.username),
               live: live.slice(0, 3).map(n => ({ title: n.title || n.text.slice(0, 50), level: n.level })), liveCount: live.length, defaultPw: false };
    },
    async bellSeen() { localStorage.setItem(BELL_KEY, new Date().toISOString()); },

    // ===== accounts =====
    async users() { accCache = (await rpc('admin_list_accounts')) || []; return accCache.map(mapAcc).sort((a, b) => a.username.localeCompare(b.username)); },
    async makeAdmin(name) { await rpc('admin_set_admin', { uid: uidOf(name), make: true }); },
    async removeAdmin(name) { if (uidOf(name) === Auth.uid()) fail('You cannot remove your own admin access.'); await rpc('admin_set_admin', { uid: uidOf(name), make: false }); },
    async removeUser(name) {
      const uid = uidOf(name); if (uid === Auth.uid()) fail('You cannot delete the account you are logged in with.');
      await online.purgeFiles(uid); await rpc('admin_delete_account', { uid, why: 'removed by an admin' });
    },

    // ===== feed =====
    async posts() {
      const rows = (await rpc('admin_feed_posts')) || [], want = [];
      rows.forEach(p => (p.media || []).slice(0, 12).forEach(m => want.push(m.path)));
      const urls = await signUrls('feed', want);
      return rows.map(p => ({ id: p.id, uid: p.user_id, time: new Date(p.created_at).getTime(), author: p.author, text: p.body, place: p.place,
        likes: new Array(Number(p.likes) || 0).fill(''), reports: p.reports || [], media: (p.media || []).map(m => ({ type: m.type, name: m.name || '', path: m.path, url: urls[m.path] || '' })) }));
    },
    async deletePost(id, reason, quiet) {
      const p = (await rpc('admin_feed_posts')).find(x => x.id === id);
      if (p && (p.media || []).length) await removeFiles('feed', p.media.map(m => m.path)).catch(() => {});
      await rest('feed_posts?id=eq.' + encodeURIComponent(id), { method: 'DELETE' }); online.log('Deleted feed post', (p ? p.author + ': ' : '') + id + (reason ? ' | reason: ' + reason : ''));
      if (!quiet && p) await tell(p.user_id, 'post', (p.body || '').slice(0, 60) || 'A post with photos', reason);
    },
    async notifyUser(uid, kind, item, reason) { return tell(uid, kind, item, reason); },
    hasDiary(owner, name) { const k = akey(name); return (((D._mediaRaw || {}).diary) || []).some(e => e.owner === owner && akey(e.title) === k); },
    async reports() { const out = []; ((await rpc('admin_feed_posts')) || []).forEach(p => (p.reports || []).forEach(r => out.push({ post: p.id, by: r.by, reason: r.reason, time: new Date(r.at).getTime() }))); return out; },
    async dismissReports(pid) { await rpc('admin_dismiss_reports', { pid }); },

    // ===== fare reports (shared ledger) =====
    async fares() {
      const E = window.TTChain; await (E && E.ready);
      const q = c => 'fare_reports?select=' + c + '&order=id.desc&limit=500';
      const [rows, ver] = await Promise.all([rest(q('id,mode,amount,from_town,to_town,from_place,to_place,km,created_at,rejected')).catch(() => rest(q('id,mode,amount,from_town,to_town,km,created_at,rejected'))), S.rpc('verify_fare_ledger', {}, Auth.token())]);   // the place columns may not exist yet
      const reports = (rows || []).map(r => ({ mode: r.mode, from: r.from_town, to: r.to_town, fromPlace: r.from_place || '', toPlace: r.to_place || '', amount: Number(r.amount), time: new Date(r.created_at).getTime(), index: r.id, rejected: !!r.rejected }));
      const who = {};   // admin-only: the database refuses everyone else
      const names = await S.rpc('admin_fare_reporters', {}, Auth.token()).catch(() => null);
      if (names && names.ok) (names.json || []).forEach(n => { who[n.id] = n.username; });
      reports.forEach(r => { r.by = names && names.ok ? who[r.index] || 'Deleted account' : 'Not available'; });
      D._rejectedIds = reports.filter(r => r.rejected).map(r => r.index);
      return { table: E ? E.fares() : [], status: { ok: ver.ok && ver.json ? ver.json.ok : null }, blocks: ver.ok && ver.json ? ver.json.count : 0, reports, archive: {} };
    },
    async rejected() { return D._rejectedIds || []; },
    async setRejected(id, on) { await rpc('admin_set_report_rejected', { rid: id, rej: !!on }); },

    // ===== photos & albums (every account) =====
    async media() {
      const raw = await rpc('admin_media_raw'), by = new Map(); D._photoOwner = {}; D._mediaRaw = raw;
      const add = (owner, uid, name, ids) => { const k = uid + '\u0001' + akey(name); let r = by.get(k); if (!r) by.set(k, r = { owner, uid, name: String(name == null ? '' : name).trim() || 'Untitled', ids: [] }); (ids || []).forEach(i => { if (r.ids.indexOf(i) < 0) r.ids.push(i); D._photoOwner[i] = uid; }); };
      (raw.albums || []).forEach(d => (Array.isArray(d.value) ? d.value : []).forEach(a => add(d.owner, d.uid, a && a.name, a && a.photoIds)));
      (raw.diary || []).forEach(e => add(e.owner, e.uid, e.title, e.ids));
      return [...by.values()].filter(r => r.ids.length).sort((a, b) => a.owner.localeCompare(b.owner) || a.name.localeCompare(b.name));
    },
    async photoUrls(ids) {
      const out = [];
      for (const id of ids) {
        const uid = (D._photoOwner || {})[id]; if (!uid) continue;
        const r = await S.raw('/storage/v1/object/authenticated/photos/' + uid + '/' + id, { token: Auth.token(), timeout: 30000 }).catch(() => null);
        if (r && r.ok) out.push({ id, url: URL.createObjectURL(await r.blob()) });
      }
      return out;
    },
    async deleteAlbum(owner, name, reason, alsoDiary) {
      const raw = await rpc('admin_media_raw'), k = akey(name), ids = new Set(); let uid = '';
      for (const d of raw.albums || []) if (d.owner === owner) {
        uid = d.uid; const list = Array.isArray(d.value) ? d.value : [];
        const keep = list.filter(a => { if (akey(a && a.name) !== k) return true; ((a && a.photoIds) || []).forEach(i => ids.add(i)); return false; });
        if (keep.length !== list.length) await rpc('admin_set_doc', { uid, k: 'albums', v: keep });
      }
      for (const e of raw.diary || []) if (e.owner === owner && akey(e.title) === k) { uid = e.uid; (e.ids || []).forEach(i => ids.add(i)); await rpc('admin_set_entry_photos', { uid, eid: e.id, ids: [] }); if (alsoDiary) await rpc('admin_delete_diary_entry', { uid, eid: e.id }); }
      await removePhotos(uid, [...ids]); online.log(alsoDiary ? 'Deleted diary entry' : 'Deleted album', owner + ': ' + name + (reason ? ' | reason: ' + reason : ''));
      await tell(uid, alsoDiary ? 'diary' : 'album', name, reason);
    },
    async deletePhoto(id, reason) {
      const raw = await rpc('admin_media_raw'), uid = (D._photoOwner || {})[id]; if (!uid) fail('Photo not found.');
      for (const d of raw.albums || []) if (d.uid === uid && Array.isArray(d.value) && d.value.some(a => a && (a.photoIds || []).indexOf(id) >= 0))
        await rpc('admin_set_doc', { uid, k: 'albums', v: d.value.map(a => a && (a.photoIds || []).indexOf(id) >= 0 ? Object.assign({}, a, { photoIds: a.photoIds.filter(i => i !== id) }) : a) });
      for (const e of raw.diary || []) if (e.uid === uid && (e.ids || []).indexOf(id) >= 0) await rpc('admin_set_entry_photos', { uid, eid: e.id, ids: e.ids.filter(i => i !== id) });
      await removePhotos(uid, [id]); online.log('Deleted photo', id + (reason ? ' | reason: ' + reason : ''));
      await tell(uid, 'photo', 'A photo', reason);
    },

    // ===== statistics, activity log, backup =====
    async stats() {
      const [users, places, feat, st, ov] = await Promise.all([D.users(), D.places(), D.featured(), rpc('admin_sync_stats'), rpc('admin_overview').catch(() => null)]);
      let posts = []; try { posts = await D.posts(); } catch (e) { /* feed not set up yet */ }
      let fares = { reports: [], status: { ok: null }, blocks: 0 }; try { fares = await D.fares(); } catch (e) { /* ledger not set up yet */ }
      return { users, places, featured: feat.filter(f => !f.removed), posts, photos: st.photos, fares, lsBytes: ov ? ov.db_bytes : 0, quota: ov ? { usage: ov.db_bytes, quota: ov.db_limit } : null, diary: st.diary_entries, albums: st.albums };
    },
    async log() { return ((await rpc('admin_log_list', { n: 300 })) || []).map(l => ({ t: l.t, by: l.by, action: l.action, detail: l.detail })); },
    async exportAll() {
      const keys = {}; ['taratol_admin_catalog', 'taratol_admin_fares'].forEach(k => { const v = localStorage.getItem(k); if (v !== null) keys[k] = v; });
      online.log('Exported website content', Object.keys(keys).length + ' parts');
      return { format: 'taratol-admin-export', version: 2, exported: new Date().toISOString(), keys };
    },
    async importAll(obj) {
      if (!obj || obj.format !== 'taratol-admin-export' || !obj.keys || typeof obj.keys !== 'object') fail('This is not a TaraTol export file.');
      let n = 0;
      ['taratol_admin_catalog', 'taratol_admin_fares'].forEach(k => { const v = obj.keys[k]; if (typeof v !== 'string') return; const p = J(v); if (p === null || typeof p !== 'object') return; localStorage.setItem(k, v); n++; });
      online.log('Imported website content', n + ' parts'); return n;
    },
    async resetAdminData() { localStorage.setItem('taratol_admin_catalog', '{}'); localStorage.setItem('taratol_admin_fares', '[]'); online.log('Cleared all website content edits'); }
  });
  const BELL_KEY = 'taratol_admin_bell_seen';

  // Tell the person why something of theirs was removed (best effort: the deletion itself never fails because of this).
  async function tell(uid, kind, item, reason) {
    online.notified = false; if (!uid || !reason) return false;
    try { await rpc('admin_notify_user', { uid, k: kind, what: item || '', why: reason }); online.notified = true; } catch (e) { online.notified = false; }
    return online.notified;
  }
  async function removePhotos(uid, ids) {
    if (!uid || !ids.length) return;
    await removeFiles('photos', ids.map(i => uid + '/' + i)).catch(() => {});
    await rest('photos?user_id=eq.' + encodeURIComponent(uid) + '&id=in.(' + ids.map(encodeURIComponent).join(',') + ')', { method: 'DELETE' }).catch(() => {});
  }
})();
