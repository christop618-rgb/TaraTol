// TaraTol Admin: DATA LAYER for the website content (catalog, towns, spots, featured, notices, achievements, Tara AI, fares).
// Those edits live in this browser's storage and are published online by site-sync.js. Everything that belongs to PEOPLE
// (accounts, admin sign-in, feed, photos, fare reports, activity log, statistics) is online and is implemented in
// admin-online.js. There is no built-in admin account: admins are ordinary accounts that were promoted.
(function () {
  'use strict';
  const A = window.TTAuth, LS = localStorage;
  const CAT = 'taratol_admin_catalog', LOG = 'taratol_admin_log', SESS = 'taratol_admin_session', FARES = 'taratol_admin_fares';
  const CHAIN_KEY = 'taratol_fare_chain_v1', RKEY = 'taratol_post_reports', REJ = 'taratol_admin_rejected';
  const J = (k, d) => { try { const v = JSON.parse(LS.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const S = (k, v) => LS.setItem(k, JSON.stringify(v));
  const lc = s => String(s == null ? '' : s).toLowerCase();
  const bytes = s => new Blob([s]).size;
  const fail = m => { throw new Error(m); };

  // ---------- built-in admin account ----------
  // ---------- catalog overrides ----------
  function cat() {
    const c = J(CAT, {});
    const f = c.featured || {}, sp = c.spots || {};
    return { added: c.added || [], edits: c.edits || {}, hidden: c.hidden || [], verified: c.verified || {},
             featured: { added: f.added || [], removed: f.removed || [] }, settings: c.settings || {},
             towns: c.towns || {}, notices: c.notices || [], achievements: c.achievements || {}, tara: c.tara || {},
             spots: { added: Array.isArray(sp.added) ? sp.added : [], edits: sp.edits && typeof sp.edits === 'object' ? sp.edits : {}, hidden: Array.isArray(sp.hidden) ? sp.hidden : [] } };
  }
  const saveCat = c => S(CAT, c);
  // ---------- admin session ----------
  // Stored as {n: name, exp: ms, keep: bool, pv: password fingerprint}. "Keep me signed in" = localStorage for 30 days;
  // otherwise sessionStorage (ends when the tab closes) with a 30 minute idle limit. Changing or resetting the password
  // changes the fingerprint, which signs every device out.
  const BELL = 'taratol_admin_bell_seen';
  const me = () => (window.TTAdminAuth ? window.TTAdminAuth.name() : '');
  function log(action, detail) { if (window.TTAdminOnline) window.TTAdminOnline.log(action, detail); }   // activity log is kept online (admin-online.js)
  const baseList = () => {
    const seen = new Set(), out = [];
    (window.TT_PLACES || []).concat(window.TT_EXTRA || []).forEach(p => { const k = lc(p.name); if (!seen.has(k)) { seen.add(k); out.push(p); } });
    return out;
  };

  // ---------- IndexedDB helpers ----------
  const idb = (name, store, create) => new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(store)) r.result.createObjectStore(store, create); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const feedDB = () => idb('taratol_newsfeed', 'posts', { keyPath: 'id' });
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const photoDB = () => idb('taratol_photos', 'p');
  const blobsDelete = async ids => { const db = await photoDB(); for (const id of ids) await new Promise(res => { const tx = db.transaction('p', 'readwrite'); tx.objectStore('p').delete(id); tx.oncomplete = res; tx.onerror = res; }); };
  const akey = s => lc(String(s == null ? '' : s).trim());
  const TRACKS = ['diary', 'photos', 'albums', 'popular', 'sharer', 'planner'];

  // ---------- spot helpers ----------
  const SPOT_FIELDS = ['categories', 'about', 'culture', 'image', 'travelTime', 'transit', 'fee', 'signal', 'hours', 'best', 'safety', 'lat', 'lon'];
  const SPOT_MAX = 200, SPOT_CATS = ['Heritage', 'Nature', 'Beach', 'Island'], BOX = { la: [13.7, 14.7], lo: [122.2, 123.3] };
  const txt = v => String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim();
  const line = v => txt(v).replace(/\s+/g, ' ');
  const hasVal = v => Array.isArray(v) ? v.length > 0 : v !== '' && v != null;
  const spotSig = (k, v) => k === 'categories' ? JSON.stringify((Array.isArray(v) ? v : []).map(lc).sort()) : (k === 'lat' || k === 'lon') ? (v == null || v === '' ? 'n' : String(+v)) : txt(v);
  function spotMerge(b, e) {
    const o = Object.assign({}, b);
    if (e) SPOT_FIELDS.forEach(k => { if (k in e) { if (e[k] === '' || e[k] == null) delete o[k]; else o[k] = e[k]; } });
    return o;
  }
  async function loadBase() {
    try { const r = await fetch('municipalities.json', { cache: 'no-store' }); if (!r.ok) throw new Error('x'); return await r.json(); }
    catch (e) { fail('The spot list could not be loaded (open this page over https or localhost).'); }
  }
  // Everything the Spots screen and the save checks need, built from one read of municipalities.json plus the admin's changes.
  async function spotCtx() {
    const base = await loadBase(), c = cat(), sp = c.spots, hidden = new Set(sp.hidden.map(lc)), townById = {}, baseSpot = {}, rows = [];
    base.forEach(t => { townById[t.id] = t; });
    const feat = await D.featured(), featNames = new Set(feat.filter(f => !f.removed).map(f => lc(f.name))), allFeat = new Set(feat.map(f => lc(f.name)));
    const row = (m, t, source, edited) => ({ key: m.name, name: m.name, townId: t.id, town: t.name, categories: Array.isArray(m.categories) ? m.categories.slice() : [], about: m.about || '', culture: m.culture || '',
      image: m.image || '', travelTime: m.travelTime || '', transit: m.transit || '', fee: m.fee || '', signal: m.signal || '', hours: m.hours || '', best: m.best || '', safety: m.safety || '', lat: m.lat == null ? null : +m.lat, lon: m.lon == null ? null : +m.lon,
      source, hidden: hidden.has(lc(m.name)), edited, featured: featNames.has(lc(m.name)) });
    base.forEach(t => (t.spots || []).forEach(s => { baseSpot[s.name] = s; rows.push(row(spotMerge(s, sp.edits[s.name]), t, 'base', !!sp.edits[s.name])); }));
    sp.added.forEach(a => { const t = a && townById[a.town]; if (t && a.name) rows.push(row(spotMerge({ name: a.name, categories: [] }, a), t, 'admin', false)); });
    const cats = [...new Set(SPOT_CATS.concat(rows.flatMap(r => r.categories)))];
    const imgs = []; base.forEach(t => (t.spots || []).forEach(s => { if (s.image && !imgs.some(i => i.key === s.image)) imgs.push({ key: s.image, label: s.name }); }));
    return { rows, baseSpot, townById, towns: base.map(t => ({ id: t.id, name: t.name })), categories: cats, images: imgs, featNames, allFeat };
  }
  // Validates one spot (add or edit) and returns the clean values. `cur` is the row being edited, null when adding.
  function prepSpot(p, ctx, cur) {
    p = p || {}; const needText = !cur || cur.source === 'admin', s = {};
    s.name = line(p.name);
    if (s.name.length < 2 || s.name.length > 60) fail('Name must be 2 to 60 characters.');
    if (/[<>]/.test(s.name)) fail('Name cannot contain < or >.');
    if (ctx.rows.some(r => lc(r.name) === lc(s.name) && (!cur || r.key !== cur.key))) fail('A spot with that name already exists.');
    if (ctx.towns.some(t => lc(t.name) === lc(s.name))) fail('That name is already a town.');
    const t = ctx.townById[p.townId]; if (!t) fail('Choose a town.');
    s.townId = t.id; s.town = t.name;
    const seen = new Set(); s.categories = [];
    (Array.isArray(p.categories) ? p.categories : []).forEach(x => { let v = line(x); if (!v) return; const known = ctx.categories.find(k => lc(k) === lc(v)); if (known) v = known; if (!seen.has(lc(v))) { seen.add(lc(v)); s.categories.push(v); } });
    if (s.categories.length < 1 || s.categories.length > 4) fail('Pick 1 to 4 categories.');
    if (s.categories.some(v => !/^[A-Za-z][A-Za-z0-9 '-]{1,23}$/.test(v))) fail('Each category must be 2 to 24 letters or numbers.');
    const long = (k, label, min, max) => { const v = txt(p[k]); if (v.length > max || ((needText || v) && v.length < min)) fail(label + ' must be ' + min + ' to ' + max + ' characters.'); return v; };
    s.about = long('about', 'About', 10, 1500); s.culture = long('culture', 'History', 10, 2500);
    s.image = txt(p.image);
    if (/^data:image\//.test(s.image)) { if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(s.image)) fail('That photo type is not supported. Use JPG, PNG or WebP.'); if (s.image.length > 220000) fail('That photo is too big. Pick a smaller one.'); }
    else if (s.image && !ctx.images.some(i => i.key === s.image)) fail('Choose an image from the list.');
    ['travelTime', 'transit', 'fee', 'signal'].forEach(k => { s[k] = line(p[k]); if (s[k].length > 60) fail('Keep each detail under 60 characters.'); });
    ['hours', 'best'].forEach(k => { s[k] = line(p[k]); if (s[k].length > 60) fail('Keep each detail under 60 characters.'); });
    s.safety = txt(p.safety); if (s.safety.length > 600) fail('Safety tips must be under 600 characters.');
    const has = v => v !== null && v !== undefined && v !== '';
    if (has(p.lat) !== has(p.lon)) fail('Give both latitude and longitude.');
    if (has(p.lat)) {
      const la = +p.lat, lo = +p.lon;
      if (!isFinite(la) || !isFinite(lo) || la < BOX.la[0] || la > BOX.la[1] || lo < BOX.lo[0] || lo > BOX.lo[1]) fail('Those numbers are outside Camarines Norte.');
      s.lat = la; s.lon = lo;
    } else { s.lat = null; s.lon = null; }
    s.featured = !!p.featured;
    if (s.featured && (s.lat == null || s.lon == null)) fail('Add coordinates to feature this spot.');
    return s;
  }
  // Featured is the Featured tab's own list: built-in featured spots (featured.js) are switched with `removed`, everything else lives in featured.added.
  function setFeat(c, name, want, s) {
    const nm = lc(name), F = c.featured, inBase = (window.TT_FEATURED || []).some(f => lc(f.name) === nm);
    if (want) {
      F.removed = F.removed.filter(n => lc(n) !== nm);
      if (!inBase) syncFeatCopy(c, name, s, true);
    } else {
      F.added = F.added.filter(f => lc(f.name) !== nm);
      if (inBase && !F.removed.some(n => lc(n) === nm)) F.removed.push(name);
    }
  }
  function syncFeatCopy(c, name, s, create) {
    const nm = lc(name), F = c.featured, i = F.added.findIndex(f => lc(f.name) === nm);
    if (i < 0 && !create) return;
    const old = i >= 0 ? F.added[i] : {}, lat = s.lat != null ? s.lat : old.lat, lon = s.lon != null ? s.lon : old.lon;
    if (lat == null || lon == null) return;
    const rec = { name, town: s.town, categories: s.categories, image: s.image || null, lat, lon };
    if (i >= 0) F.added[i] = rec; else F.added.push(rec);
  }

  const D = {
    // ================= places =================
    async places() {
      const c = cat(), hidden = new Set(c.hidden.map(lc)), rows = [];
      baseList().forEach(p => {
        const e = c.edits[p.name] || {}, q = Object.assign({}, p, e), v = c.verified[p.name];
        rows.push({ key: p.name, name: p.name, town: q.town, kind: q.kind, tags: q.tags || [], lat: q.lat, lon: q.lon, source: 'base',
          verified: !!(v || !p.approx), approx: !!(p.approx && !v), verifiedInfo: v || null, hidden: hidden.has(lc(p.name)), edited: !!c.edits[p.name] });
      });
      c.added.forEach(p => rows.push({ key: p.name, name: p.name, town: p.town, kind: p.kind, tags: p.tags || [p.kind], lat: p.lat, lon: p.lon, source: 'admin',
        verified: true, approx: false, verifiedInfo: p.verifiedInfo || null, hidden: hidden.has(lc(p.name)), edited: false }));
      return rows;
    },
    async addPlace(p) {
      const c = cat(), all = await D.places();
      if (all.some(x => lc(x.name) === lc(p.name))) fail('A place with that name already exists.');
      c.added.push({ name: p.name, town: p.town, kind: p.kind, tags: p.tags, lat: p.lat, lon: p.lon, verifiedInfo: { at: new Date().toISOString(), by: me(), note: p.note || '' } });
      saveCat(c); log('Added verified place', p.name);
    },
    async editPlace(key, patch) {
      const c = cat(), i = c.added.findIndex(x => x.name === key);
      if (i >= 0) {
        if (patch.name && lc(patch.name) !== lc(key) && (await D.places()).some(x => lc(x.name) === lc(patch.name))) fail('A place with that name already exists.');
        c.added[i] = Object.assign({}, c.added[i], patch);
      } else { const { name, ...rest } = patch; c.edits[key] = Object.assign({}, c.edits[key], rest); }
      saveCat(c); log('Edited place', key);
    },
    async setHidden(key, on) {
      const c = cat(); c.hidden = c.hidden.filter(n => lc(n) !== lc(key)); if (on) c.hidden.push(key);
      saveCat(c); log(on ? 'Hid place' : 'Showed place', key);
    },
    async setVerified(key, on, note) {
      const c = cat(); if (on) c.verified[key] = { at: new Date().toISOString(), by: me(), note: note || '' }; else delete c.verified[key];
      saveCat(c); log(on ? 'Verified place' : 'Unverified place', key);
    },
    async removePlace(key) {
      const c = cat(); c.added = c.added.filter(x => x.name !== key); c.hidden = c.hidden.filter(n => lc(n) !== lc(key)); saveCat(c); log('Deleted admin place', key);
    },
    async settings() { return Object.assign({ hideUnverified: false }, cat().settings); },
    async saveSettings(s) { const c = cat(); c.settings = Object.assign(c.settings, s); saveCat(c); log('Changed site settings', JSON.stringify(s)); },

    // ================= featured =================
    async featured() {
      const c = cat(), gone = new Set(c.featured.removed.map(lc));
      const base = (window.TT_FEATURED || []).map(f => Object.assign({ source: 'base', removed: gone.has(lc(f.name)) }, f));
      return base.concat(c.featured.added.map(f => Object.assign({ source: 'admin', removed: false }, f)));
    },
    async addFeatured(f) {
      const c = cat(), all = await D.featured();
      if (all.some(x => lc(x.name) === lc(f.name) && !x.removed)) fail('That spot is already featured.');
      c.featured.removed = c.featured.removed.filter(n => lc(n) !== lc(f.name));
      if (!(window.TT_FEATURED || []).some(x => lc(x.name) === lc(f.name))) c.featured.added.push(f);
      saveCat(c); log('Featured a spot', f.name);
    },
    async removeFeatured(name) {
      const c = cat();
      if (c.featured.added.some(x => x.name === name)) c.featured.added = c.featured.added.filter(x => x.name !== name); else c.featured.removed.push(name);
      saveCat(c); log('Un-featured a spot', name);
    },
    async restoreFeatured(name) { const c = cat(); c.featured.removed = c.featured.removed.filter(n => lc(n) !== lc(name)); saveCat(c); log('Restored featured spot', name); },

    // ================= fares =================
    async saveFares(rows) { S(FARES, rows); log('Updated fare table', rows.length + ' modes'); },

    // ================= towns =================
    async towns() {
      let base; try { const r = await fetch('municipalities.json', { cache: 'no-store' }); if (!r.ok) throw new Error('x'); base = await r.json(); }
      catch (e) { fail('The town list could not be loaded (open this page over https or localhost).'); }
      const te = cat().towns;
      return base.map(t => { const e = te[t.id] || {}, b = { description: t.description || '', attractions: t.attractions || '', travelInfo: t.travelInfo || '' };
        return { id: t.id, name: t.name, base: b, description: e.description || b.description, attractions: e.attractions || b.attractions, travelInfo: e.travelInfo || b.travelInfo, edited: !!te[t.id] }; });
    },
    async saveTown(id, patch) {
      const c = cat(), clean = {}; ['description', 'attractions', 'travelInfo'].forEach(k => { const v = String(patch[k] == null ? '' : patch[k]).trim(); if (v.length > 1200) fail('Keep each field under 1200 characters.'); if (v) clean[k] = v; });
      if (Object.keys(clean).length) c.towns[id] = clean; else delete c.towns[id];
      saveCat(c); log('Edited town text', id);
    },
    async resetTown(id) { const c = cat(); delete c.towns[id]; saveCat(c); log('Reset town text', id); },

    // ================= spots (municipalities.json > spots[]) =================
    // Built-in spots can be edited (only the changed fields are kept in spots.edits[name]) or hidden; spots the admin adds live in
    // spots.added and can also be deleted. Featured is NOT stored on the spot: it is the same featured.added / featured.removed list
    // the Featured tab uses, so both tabs always agree and the Dashboard, the map and Tara need no extra rule.
    async spots() { return spotCtx(); },
    async addSpot(p) {
      const ctx = await spotCtx(), c = cat();
      if (c.spots.added.length >= SPOT_MAX) fail('You can add up to ' + SPOT_MAX + ' spots.');
      const s = prepSpot(p, ctx, null);
      if (ctx.featNames.has(lc(s.name))) fail('That name is already in Featured spots.');
      const rec = { name: s.name, town: s.townId }; SPOT_FIELDS.forEach(k => { if (hasVal(s[k])) rec[k] = s[k]; });
      c.spots.added.push(rec);
      if (s.featured) setFeat(c, s.name, true, s);
      saveCat(c); log('Added spot', s.name + ' (' + s.town + ')'); if (s.featured) log('Featured a spot', s.name);
    },
    async editSpot(key, p) {
      const ctx = await spotCtx(), c = cat(), r = ctx.rows.find(x => x.key === key); if (!r) fail('That spot no longer exists.');
      const s = prepSpot(Object.assign({}, p, r.source === 'base' ? { name: r.name, townId: r.townId } : {}), ctx, r);
      if (r.source === 'admin') {
        const i = c.spots.added.findIndex(x => x.name === key); if (i < 0) fail('That spot no longer exists.');
        const rec = { name: s.name, town: s.townId }; SPOT_FIELDS.forEach(k => { if (hasVal(s[k])) rec[k] = s[k]; });
        c.spots.added[i] = rec;
        if (lc(s.name) !== lc(key)) {
          c.spots.hidden = c.spots.hidden.map(n => lc(n) === lc(key) ? s.name : n);
          c.featured.added.forEach(f => { if (lc(f.name) === lc(key)) f.name = s.name; });
        }
      } else {
        const b = ctx.baseSpot[key], diff = {};
        SPOT_FIELDS.forEach(k => { if (spotSig(k, b[k]) !== spotSig(k, s[k])) diff[k] = k === 'lat' || k === 'lon' ? (s[k] == null ? null : s[k]) : (s[k] == null ? '' : s[k]); });
        if (Object.keys(diff).length) c.spots.edits[key] = diff; else delete c.spots.edits[key];
      }
      if (s.featured !== r.featured) setFeat(c, s.name, s.featured, s);
      else if (s.featured) syncFeatCopy(c, s.name, s);
      saveCat(c); log('Edited spot', s.name); if (s.featured !== r.featured) log(s.featured ? 'Featured a spot' : 'Un-featured a spot', s.name);
    },
    async setSpotHidden(key, on) {
      const ctx = await spotCtx(), r = ctx.rows.find(x => x.key === key); if (!r) fail('That spot no longer exists.');
      const c = cat(); c.spots.hidden = c.spots.hidden.filter(n => lc(n) !== lc(key)); if (on) c.spots.hidden.push(r.name);
      saveCat(c); log(on ? 'Hid spot' : 'Showed spot', r.name);
    },
    async removeSpot(key) {
      const c = cat(), i = c.spots.added.findIndex(x => x.name === key); if (i < 0) fail('Only spots you added can be deleted. Hide a built-in spot instead.');
      c.spots.added.splice(i, 1); c.spots.hidden = c.spots.hidden.filter(n => lc(n) !== lc(key)); c.featured.added = c.featured.added.filter(f => lc(f.name) !== lc(key));
      saveCat(c); log('Deleted spot', key);
    },
    async resetSpot(key) {
      const ctx = await spotCtx(), c = cat(), r = ctx.rows.find(x => x.key === key && x.source === 'base'); if (!r) fail('That spot no longer exists.');
      delete c.spots.edits[key]; const m = spotMerge(ctx.baseSpot[key], null);
      syncFeatCopy(c, key, { name: key, town: r.town, categories: m.categories || [], image: m.image || '', lat: m.lat == null ? null : m.lat, lon: m.lon == null ? null : m.lon });
      saveCat(c); log('Reset spot', key);
    },

    // ================= notices (banner + Transparencies) =================
    async notices() { const c = cat(), keep = c.notices.filter(n => !n.time || Date.now() - n.time < 7 * 864e5); if (keep.length !== c.notices.length) { c.notices = keep; saveCat(c); log('Auto-deleted old notices', 'older than 7 days'); } return keep.slice().sort((a, b) => (b.time || 0) - (a.time || 0)); },
    async saveNotice(n) {
      const title = String(n.title || '').trim(), text = String(n.text || '').trim();
      if (!title && !text) fail('Add a title or some text.');
      if (title.length > 80) fail('Keep the title under 80 characters.');
      if (text.length > 400) fail('Keep the text under 400 characters.');
      const c = cat(), rec = { id: n.id || 'n' + Date.now().toString(36), title, text, level: ['info', 'warn', 'alert'].indexOf(n.level) >= 0 ? n.level : 'info', banner: !!n.banner, feed: !!n.feed, active: n.active !== false, time: Date.now() };
      const i = c.notices.findIndex(x => x.id === rec.id); if (i >= 0) c.notices[i] = rec; else c.notices.push(rec);
      saveCat(c); log(i >= 0 ? 'Edited notice' : 'Published notice', title || text.slice(0, 40));
    },
    async setNoticeActive(id, on) { const c = cat(), n = c.notices.find(x => x.id === id); if (!n) fail('That notice no longer exists.'); n.active = !!on; saveCat(c); log(on ? 'Showed notice' : 'Hid notice', n.title || n.text.slice(0, 40)); },
    async removeNotice(id) { const c = cat(); c.notices = c.notices.filter(x => x.id !== id); saveCat(c); log('Deleted notice', id); },

    // ================= achievements =================
    async achievements() { const a = cat().achievements; return { diary: a.diary || null, photos: a.photos || null, albums: a.albums || null, popular: a.popular || null, sharer: a.sharer || null, planner: a.planner || null, off: a.off || [] }; },
    async saveAchievements(a) {
      const out = {};
      TRACKS.forEach(k => { const t = a[k]; if (!t) return;
        if (!(Array.isArray(t) && t.length === 4 && t.every((n, i) => Number.isInteger(n) && n > 0 && n <= 100000 && (!i || n > t[i - 1])))) fail('Each track needs four whole numbers, each bigger than the one before.');
        out[k] = t; });
      const off = TRACKS.filter(k => (a.off || []).indexOf(k) >= 0); if (off.length >= TRACKS.length) fail('Keep at least one track on.'); if (off.length) out.off = off;
      const c = cat(); c.achievements = out; saveCat(c); log('Changed achievements', Object.keys(out).length ? Object.keys(out).join(', ') : 'back to defaults');
    },

    // ================= Tara AI =================
    async tara() { const t = cat().tara; return { enabled: t.enabled !== false, blocked: t.blocked || [], answers: t.answers || [] }; },
    async saveTara(t) {
      const clip = s => String(s == null ? '' : s).trim();
      const blocked = [...new Set((t.blocked || []).map(clip).filter(Boolean))];
      const answers = (t.answers || []).map(a => ({ keys: (a.keys || []).map(clip).filter(Boolean), answer: clip(a.answer) })).filter(a => a.keys.length || a.answer);
      if (answers.some(a => !a.keys.length || !a.answer)) fail('Each custom answer needs trigger words and an answer.');
      if (answers.some(a => a.answer.length > 600)) fail('Keep each answer under 600 characters.');
      if (blocked.length > 100 || answers.length > 100) fail('That is too many entries (100 at most in each list).');
      const c = cat(); c.tara = { enabled: !!t.enabled, blocked, answers }; saveCat(c); log('Changed Tara AI controls', (t.enabled ? 'on' : 'off') + ', ' + blocked.length + ' blocked, ' + answers.length + ' answers');
    },

  };
  window.TTAdminData = D;
})();
