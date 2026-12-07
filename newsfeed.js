// TaraTol Feed page: Newsfeed. Plain script (not part of bundle.js), so no rebuild is needed.
// People post photos or videos (each file up to 10 MB). Posts are shared online (Supabase tables feed_posts / feed_likes / feed_reports and the private
// "feed" bucket), visible to every logged-in account, and disappear after 30 days. Photos are compressed before they are uploaded.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // vector icons (no emoji)
  const PIN_SVG = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-1px;margin-right:3px"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>';
  const heartSvg = on => '<svg viewBox="0 0 24 24" width="13" height="13" fill="' + (on ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px"><path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.7 4.8 6.9 4.8c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.2 0 5.3 3 4.1 6.4-1.7 4.7-9.2 9.3-9.2 9.3z"/></svg>';
  const MAX_BYTES = 10 * 1024 * 1024, MAX_FILES = 6;
  const mb = n => (n / 1048576).toFixed(1) + ' MB';
  const MIME_OK = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime))$/;
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };

  // ================= online data =================
  let S = window.TTSupa;                                      // set again when the page is ready (supabase.js loads after this file)
  const me = () => { try { return localStorage.getItem('taratol_session') || ''; } catch (e) { return ''; } };
  const REASONS = ['Spam', 'Inappropriate', 'Misleading', 'Other'];
  const urls = {};                                           // media path -> signed link
  let pending = [];                                          // files chosen in the composer, not posted yet
  let pendingUrls = [];
  let who = null;                                            // { token, uid } of the signed-in online account

  async function auth() {
    for (let i = 0; i < 30 && !window.TTSupa; i++) await new Promise(r => setTimeout(r, 100));   // supabase.js is loaded after this file
    S = window.TTSupa; const n = me(); who = (n && S) ? await S.session(n) : null; return who;
  }
  async function rest(path, o) {
    const se = who || await auth(); if (!se) throw new Error('login');
    o = o || {};
    const r = await S.raw('/rest/v1/' + path, { method: o.method || 'GET', token: se.token, headers: Object.assign({ 'Content-Type': 'application/json' }, o.prefer ? { Prefer: o.prefer } : {}), body: o.body ? JSON.stringify(o.body) : undefined, timeout: 20000 });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* not json */ }
    if (!r.ok) { const e = new Error((j && (j.message || j.hint)) || 'Server error ' + r.status); e.status = r.status; throw e; }
    return j;
  }
  const files = (bucket, method, body) => S.raw('/storage/v1/' + bucket, { method, token: who.token, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), timeout: 30000 });
  async function loadPosts() {
    const rows = await rest('feed_posts?select=id,user_id,author,body,place,media,created_at&order=created_at.desc&limit=100') || [];
    if (!rows.length) return [];
    const ids = rows.map(p => p.id).join(',');
    const [likes, mine] = await Promise.all([rest('feed_likes?select=post_id,user_id&post_id=in.(' + ids + ')'), rest('feed_reports?select=post_id')]);
    const paths = []; rows.forEach(p => (p.media || []).forEach(m => { if (!urls[m.path]) paths.push(m.path); }));
    if (paths.length) {
      const r = await files('object/sign/feed', 'POST', { expiresIn: 3600, paths });
      if (r.ok) ((await r.json()) || []).forEach(x => { if (x && x.path && x.signedURL) urls[x.path] = S.url('/storage/v1' + x.signedURL); });
    }
    const reported = new Set((mine || []).map(x => x.post_id));
    return rows.map(p => ({ id: p.id, uid: p.user_id, author: p.author, text: p.body, place: p.place, time: new Date(p.created_at).getTime(),
      likes: (likes || []).filter(l => l.post_id === p.id).map(l => l.user_id), reported: reported.has(p.id),
      media: (p.media || []).map(m => ({ type: m.type, name: m.name || '', path: m.path })) }));
  }
  const errText = e => e && e.message === 'login' ? 'Log in to your online account to use the feed.' : e && e.status === undefined ? 'Cannot reach the server. Check your connection.' : (e && e.message) || 'Something went wrong.';

  function ago(t) {
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'Just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  const say = (m, err) => { const e = $('nfMsg'); e.textContent = m; e.className = 'nf-msg' + (err ? ' err' : ''); if (err) TTErr([], 'Post problem', m); };

  function drawPreview() {
    pendingUrls.forEach(u => URL.revokeObjectURL(u)); pendingUrls = [];
    $('nfPrev').innerHTML = pending.map((f, i) => {
      const u = URL.createObjectURL(f); pendingUrls.push(u);
      const media = /^video\//.test(f.type) ? '<video src="' + u + '" muted playsinline preload="metadata"></video><span class="nf-vtag">VIDEO</span>' : '<img src="' + u + '" alt="">';
      return '<div class="nf-pv">' + media + '<button type="button" class="nf-pvx" data-rm="' + i + '" aria-label="Remove ' + esc(f.name) + '">&times;</button><span class="nf-pvs">' + mb(f.size) + '</span></div>';
    }).join('');
    $('nfPost').disabled = false;
  }
  function addFiles(list) {
    const rejected = [];
    [...list].forEach(f => {
      if (!MIME_OK.test(f.type)) return rejected.push(f.name + ' must be JPG, PNG, WebP, GIF, MP4, MOV or WebM');
      if (f.size > MAX_BYTES) return rejected.push(f.name + ' is ' + mb(f.size) + ' (limit is 10 MB)');
      if (pending.length >= MAX_FILES) return rejected.push('only ' + MAX_FILES + ' files per post');
      pending.push(f);
      if (window.TTCompress && /^image\//.test(f.type)) window.TTCompress.image(f).then(c => { const i = pending.indexOf(f); if (i >= 0 && c !== f) { pending[i] = c; drawPreview(); } });   // shrink photos (image-compress.js)
    });
    $('nfFiles').value = '';
    drawPreview();
    if (rejected.length) say('Not added: ' + rejected.join('; ') + '.', true); else say('');
  }

  async function submit() {
    const text = $('nfText').value.trim(), place = $('nfPlace').value.trim();
    if (!pending.length && !text) return say('Write something or add a photo or video.', true);
    const big = pending.find(f => f.size > MAX_BYTES);                // belt and braces: re-check before saving
    if (big) return say(big.name + ' is over the 10 MB limit.', true);
    const btn = $('nfPost'); btn.disabled = true; say('Posting\u2026');
    let id = '', up = [];
    try {
      const se = await auth(); if (!se) throw new Error('login');
      id = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
      const media = pending.map((f, i) => ({ type: /^video\//.test(f.type) ? 'video' : 'image', name: String(f.name || '').slice(0, 80), path: se.uid + '/' + id + '/' + i + '.' + EXT[f.type] }));
      await rest('feed_posts', { method: 'POST', prefer: 'return=minimal', body: { id, user_id: se.uid, body: text, place, media } });    // the row first (the database checks it), then the files
      for (let i = 0; i < pending.length; i++) {
        const r = await S.raw('/storage/v1/object/feed/' + media[i].path, { method: 'POST', token: se.token, headers: { 'Content-Type': pending[i].type }, body: pending[i], timeout: 120000 });
        if (!r.ok) throw new Error('Could not upload ' + (pending[i].name || 'a file') + ' (' + r.status + ').');
        up.push(media[i].path);
      }
      pending = []; $('nfText').value = ''; $('nfPlace').value = ''; drawPreview(); say(''); await drawFeed();
    } catch (e) {
      if (id && who) { try { if (up.length) await files('object/feed', 'DELETE', { prefixes: up }); await rest('feed_posts?id=eq.' + id, { method: 'DELETE' }); } catch (x) { /* best effort */ } }   // undo a half-finished post
      say(errText(e), true);
    }
    btn.disabled = false;
  }

  // notices the admin posted to the Feed (kept in the site catalog that every visit syncs)
  function noticeCards() {
    let c = {}; try { c = JSON.parse(localStorage.getItem('taratol_admin_catalog')) || {}; } catch (e) { c = {}; }
    const LV = { info: ['#E0F7F8', '#0e5f6f', '#38C5C8', 'Notice from admin'], warn: ['#FEF3C7', '#7c2d12', '#F59E0B', 'Important notice from admin'], alert: ['#FEE2E2', '#991b1b', '#EF4444', 'Urgent notice from admin'] };
    const ns = (Array.isArray(c.notices) ? c.notices : []).filter(n => n && n.feed && n.active !== false && (!n.time || Date.now() - n.time < 7 * 864e5) && (n.title || n.text)).sort((a, b) => (b.time || 0) - (a.time || 0));
    if (!ns.length) return '';
    return '<div id="ttNotices">' + ns.map(n => { const k = LV[n.level] || LV.info; return '<article class="nf-notice" style="border-left-color:' + k[2] + '"><span class="nf-nbadge" style="background:' + k[0] + ';color:' + k[1] + '">' + k[3] + '</span>' + (n.time ? '<time class="nf-ntime">' + esc(new Date(n.time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })) + '</time>' : '') + (n.title ? '<h3 class="nf-ntitle">' + esc(n.title) + '</h3>' : '') + (n.text ? '<p class="nf-ntext">' + esc(n.text) + '</p>' : '') + '</article>'; }).join('') + '</div>';
  }
  async function drawFeed() {
    let posts = [];
    try { posts = await loadPosts(); } catch (e) {
      $('nfFeed').innerHTML = '<p class="nf-empty">' + esc(errText(e)) + (e && e.message === 'login' ? ' <a href="login.html">Log in</a>' : '') + '</p>'; return;
    }
    const uid = who ? who.uid : '';
    $('nfFeed').innerHTML = noticeCards() + posts.map(p => {
      const media = (p.media || []).map(m => {
        const u = urls[m.path]; if (!u) return '';
        return m.type === 'video'
          ? '<video class="nf-media" src="' + esc(u) + '" controls playsinline preload="metadata"></video>'
          : '<button type="button" class="nf-img" data-img="' + esc(u) + '" data-cap="' + esc(p.text || p.place || '') + '" aria-label="Enlarge photo"><img src="' + esc(u) + '" alt="' + esc(p.text || 'Photo posted by ' + p.author) + '" loading="lazy"></button>';
      }).join('');
      const liked = p.likes.includes(uid), mineP = p.uid === uid;
      return '<article class="nf-post" id="post-' + esc(p.id) + '"><header class="nf-head"><button type="button" class="nf-av" data-card="' + esc(p.uid) + '" aria-label="View profile of ' + esc(p.author) + '">' + esc((p.author || 'G')[0].toUpperCase()) + '</button>' +
        '<div class="nf-who"><b>' + esc(p.author) + '</b><span>' + esc(ago(p.time)) + (p.place ? ' \u2022 ' + PIN_SVG + esc(p.place) : '') + '</span></div>' +
        (mineP ? '<div class="nf-menuwrap"><button type="button" class="nf-more" data-more="' + esc(p.id) + '" aria-label="Post options" aria-haspopup="menu" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><div class="nf-menu" role="menu" hidden><button type="button" role="menuitem" data-edit="' + esc(p.id) + '">Edit</button><button type="button" role="menuitem" class="danger" data-del="' + esc(p.id) + '">Delete</button></div></div>' : '') + '</header>' +
        (p.text ? '<p class="nf-text">' + esc(p.text) + '</p>' : '') +
        (media ? '<div class="nf-grid n' + Math.min((p.media || []).length, 4) + '">' + media + '</div>' : '') +
        '<footer class="nf-foot"><button type="button" class="nf-like' + (liked ? ' on' : '') + '" data-like="' + esc(p.id) + '" aria-pressed="' + liked + '">' + heartSvg(liked) + ' ' + p.likes.length + '</button>' +
        (mineP ? '' : p.reported ? '<span class="nf-rdone">Reported</span>' : '<span class="nf-rwrap"><button type="button" class="nf-rep" data-rep="' + esc(p.id) + '">Report</button></span>') + '</footer></article>';
    }).join('') || '<p class="nf-empty">No posts yet.</p>';
    cache = posts;
  }
  let cache = [];

  // ---- edit your own post (text and place; the photos and videos stay as they are) ----
  let editing = '';
  function startEdit(id) {
    const p = cache.find(x => x.id === id), art = $('post-' + id); if (!p || !art) return;
    editing = id;
    const old = art.querySelector('.nf-text'), box = document.createElement('div'); box.className = 'nf-edit';
    box.innerHTML = '<textarea class=\"nf-edit-text\" maxlength=\"2000\" rows=\"3\" aria-label=\"Edit your post\">' + esc(p.text || '') + '</textarea>' +
      '<input class=\"nf-edit-place\" type=\"text\" maxlength=\"80\" placeholder=\"Place (optional)\" aria-label=\"Place\" value=\"' + esc(p.place || '') + '\">' +
      '<div class=\"nf-edit-btns\"><button type=\"button\" class=\"nf-edit-save\" data-save=\"' + esc(id) + '\">Save</button><button type=\"button\" class=\"nf-edit-cancel\" data-cancel=\"1\">Cancel</button></div><p class=\"nf-edit-msg\" role=\"alert\"></p>';
    if (old) old.replaceWith(box); else art.querySelector('.nf-head').after(box);
    box.querySelector('textarea').focus();
  }
  async function saveEdit(id) {
    const art = $('post-' + id); if (!art) return;
    const text = art.querySelector('.nf-edit-text').value.trim(), place = art.querySelector('.nf-edit-place').value.trim(), msg = art.querySelector('.nf-edit-msg');
    const p = cache.find(x => x.id === id); if (!p) return;
    if (!text && !(p.media || []).length) { msg.textContent = 'A post needs some text or a photo or video.'; return; }
    const btn = art.querySelector('.nf-edit-save'); btn.disabled = true; msg.textContent = 'Saving\u2026';
    try {
      const rows = await rest('feed_posts?id=eq.' + encodeURIComponent(id), { method: 'PATCH', prefer: 'return=representation', body: { body: text, place } });
      if (!rows || !rows.length) throw new Error('The server did not allow this edit yet (the feed_posts table needs an update policy for the post owner).');
      editing = ''; await drawFeed();
    } catch (err) { btn.disabled = false; msg.textContent = errText(err); }
  }

  // ================= viewer + wiring =================
  function view(src, cap) { $('nfViewImg').src = src; $('nfViewImg').alt = cap || ''; $('nfViewCap').textContent = cap || ''; $('nfView').hidden = false; }
  function start() {
    S = window.TTSupa;
    try { indexedDB.deleteDatabase('taratol_newsfeed'); localStorage.removeItem('taratol_post_reports'); } catch (e) { /* the old device-only feed is gone: posts are online now */ }
    drawFeed(); drawPreview(); setInterval(() => { if (!document.hidden && !pending.length && !editing && !document.querySelector('.nf-menu:not([hidden])')) drawFeed(); }, 60000);   // new posts from other people
    const closeMenus = () => document.querySelectorAll('.nf-menu').forEach(m => { m.hidden = true; const b = m.parentNode.querySelector('.nf-more'); if (b) b.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });
    document.addEventListener('click', async e => {
      const mo = e.target.closest('[data-more]');
      if (mo) { const menu = mo.parentNode.querySelector('.nf-menu'), show = menu.hidden; closeMenus(); menu.hidden = !show; mo.setAttribute('aria-expanded', String(show)); return; }
      if (!e.target.closest('.nf-menu')) closeMenus();
      const ed = e.target.closest('[data-edit]');
      if (ed) { closeMenus(); startEdit(ed.dataset.edit); return; }
      const sv = e.target.closest('[data-save]'); if (sv) return saveEdit(sv.dataset.save);
      const cn = e.target.closest('[data-cancel]'); if (cn) { editing = ''; drawFeed(); return; }
      const ph = e.target.closest('.nf-img'); if (ph) return view(ph.dataset.img, ph.dataset.cap);
      const rm = e.target.closest('[data-rm]'); if (rm) { pending.splice(+rm.dataset.rm, 1); drawPreview(); say(''); return; }
      const lk = e.target.closest('[data-like]');
      if (lk) {
        try {
          const p = cache.find(x => x.id === lk.dataset.like); if (!p || !who) return;
          if (p.likes.includes(who.uid)) await rest('feed_likes?post_id=eq.' + p.id + '&user_id=eq.' + who.uid, { method: 'DELETE' });
          else await rest('feed_likes', { method: 'POST', prefer: 'return=minimal', body: { post_id: p.id, user_id: who.uid } });
          drawFeed();
        } catch (err) { say(errText(err), true); }
        return;
      }
      const rp = e.target.closest('[data-rep]');
      if (rp) { rp.parentNode.innerHTML = REASONS.map(r => '<button type="button" class="nf-rep" data-rpr="' + esc(r) + '" data-post="' + esc(rp.dataset.rep) + '">' + r + '</button>').join(''); return; }
      const rr = e.target.closest('[data-rpr]');
      if (rr) { try { await rest('feed_reports', { method: 'POST', prefer: 'return=minimal', body: { post_id: rr.dataset.post, user_id: who.uid, reason: rr.dataset.rpr } }); } catch (err) { /* already reported */ } drawFeed(); return; }
      const d = e.target.closest('[data-del]');
      if (d && await TTDialog.confirm('Delete this post? This cannot be undone.', { title: 'Delete post', ok: 'Delete', cancel: 'Keep it', danger: true })) {
        try {
          const p = cache.find(x => x.id === d.dataset.del);
          if (p && p.media.length) await files('object/feed', 'DELETE', { prefixes: p.media.map(m => m.path) }).catch(() => {});
          await rest('feed_posts?id=eq.' + encodeURIComponent(d.dataset.del), { method: 'DELETE' });
        } catch (err) { say(errText(err), true); }
        drawFeed();
      }
    });
    $('nfPick').onclick = () => $('nfFiles').click();
    $('nfFiles').onchange = e => addFiles(e.target.files);
    $('nfText').addEventListener('input', () => { $('nfPost').disabled = false; });
    $('nfPost').onclick = submit;
    $('nfClose').onclick = () => { $('nfView').hidden = true; };
    $('nfView').addEventListener('click', e => { if (e.target === $('nfView')) $('nfView').hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') $('nfView').hidden = true; });
    // "+" > New Post lands here: bring the composer into view and put the cursor in it
    const focusComposer = () => { const b = $('nfBox'); if (b) b.scrollIntoView({ block: 'center' }); $('nfText').focus({ preventScroll: true }); };
    if (location.hash === '#post') focusComposer();
    window.addEventListener('hashchange', () => { if (location.hash === '#post') focusComposer(); });
    window.focusNewPost = focusComposer;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
