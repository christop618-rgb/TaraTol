// TaraTol user notifications: a bell in the page header with system notifications (new featured spots, milestones,
// reactions on your posts, notices from the admin). Plain script, no rebuild needed. Kept per account in this browser:
//   taratol_notif:<user>       the list     |     taratol_notif_seen:<user>   what has already been announced
(function () {
  'use strict';
  if (window.TTNotify) return;
  var ME = function () { try { return localStorage.getItem('taratol_session') || ''; } catch (e) { return ''; } };
  var who = function () { return ME() || 'guest'; };
  var LK = function (u) { return 'taratol_notif:' + u; }, SK = function (u) { return 'taratol_notif_seen:' + u; };
  var J = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var S = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full */ } };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MAX = 50;

  // ---- the list ----
  function push(user, n) {
    user = user || 'guest'; var l = J(LK(user), []);
    if (l.some(function (x) { return x.id === n.id; })) return false;
    l.unshift({ id: n.id, type: n.type, title: n.title, text: n.text || '', href: n.href || '', t: n.t || Date.now(), read: false });
    l.sort(function (a, b) { return b.t - a.t; });   // newest activity first
    S(LK(user), l.slice(0, MAX)); if (user === who()) paint(); return true;
  }
  var when = function (v) { var t = typeof v === 'number' ? v : Date.parse(v); return isFinite(t) && t > 0 && t <= Date.now() + 60000 ? t : 0; };   // the real time of the activity, 0 = unknown
  var list = function () { return J(LK(who()), []); };
  var unread = function () { return list().filter(function (n) { return !n.read; }).length; };

  // ---- generators: compare today's state with what was already announced (first visit only records, it never floods) ----
  function seenState() { return J(SK(who()), null); }
  function loadScript(src) { return new Promise(function (res) { var s = document.createElement('script'); s.src = src; s.onload = s.onerror = function () { res(); }; document.head.appendChild(s); }); }
  async function featuredNow() {
    if (!window.TT_FEATURED) { await loadScript('featured.js'); await loadScript('admin-overlay.js'); }
    else if (window.TT_ADMIN && window.TT_ADMIN.apply) window.TT_ADMIN.apply();
    return Array.isArray(window.TT_FEATURED) ? window.TT_FEATURED : [];
  }
  async function check() {
    var u = who(), seen = seenState(), first = !seen; seen = seen || { featured: [], ach: {}, notice: [] };
    seen.featured = seen.featured || []; seen.ach = seen.ach || {}; seen.notice = seen.notice || [];
    try {   // new featured spots
      (await featuredNow()).forEach(function (f) {
        if (!f || !f.name || seen.featured.indexOf(f.name) >= 0) return; seen.featured.push(f.name);
        if (!first) push(u, { id: 'feat:' + f.name, type: 'featured', title: 'New featured spot', text: f.name + (f.town ? ' in ' + f.town : '') + ' is now featured.', href: 'map.html' });
      });
    } catch (e) { /* featured list unavailable */ }
    try {   // milestones (the tiers come from the same code as the Achievements page)
      if (typeof window.TTAchievements === 'function') (await window.TTAchievements()).forEach(function (a) {
        var prev = seen.ach[a.id]; seen.ach[a.id] = a.earnedCount;
        if (first || prev == null) return;
        for (var i = prev; i < a.earnedCount; i++) push(u, { id: 'ms:' + a.id + ':' + i, type: 'milestone', title: 'Milestone achieved', text: a.title + ': ' + a.tiers[i].name + ' (' + a.tiers[i].target + ' ' + a.unit + ').', href: 'awards.html' });
      });
    } catch (e) { /* achievements unavailable */ }
    try {   // notices the admin published
      var cat = J('taratol_admin_catalog', {}), ns = Array.isArray(cat.notices) ? cat.notices : [];
      ns.filter(function (n) { return n && n.active !== false && (!n.time || Date.now() - n.time < 7 * 864e5) && (n.title || n.text); }).forEach(function (n) {
        var k = n.id + ':' + (n.time || 0); if (seen.notice.indexOf(k) >= 0) return; seen.notice.push(k);
        if (!first) push(u, n.feed ? { id: 'notice:' + k, type: 'notice', title: 'Notice from admin', text: 'An admin posted a notice in the Feed: ' + (n.title || String(n.text || '').slice(0, 60)), href: 'feed.html#ttNotices', t: when(n.time) } : { id: 'notice:' + k, type: 'notice', title: n.title || 'Notice', text: n.title ? n.text : '', href: 'transparencies.html', t: when(n.time) });
      });
    } catch (e) { /* ignore */ }
    try {   // likes other people gave this account's posts (the feed is online now)
      if (window.TTSupa && u && u !== 'guest') {
        var se = await window.TTSupa.session(u);
        if (se) {
          var r = await window.TTSupa.rpc('my_reactions', { since: seen.react || '1970-01-01T00:00:00Z' }, se.token);
          if (r.ok && Array.isArray(r.json)) {
            r.json.forEach(function (x) { if (!first) push(u, { id: 'react:' + x.post_id + ':' + x.by, type: 'reaction', title: 'New reaction', text: x.by + ' liked your post' + (x.text ? ': \u201C' + x.text + '\u201D' : ''), href: 'feed.html#post-' + x.post_id, t: when(x.at) }); });
            seen.react = r.json[0] ? r.json[0].at : (seen.react || new Date().toISOString());
          }
        }
      }
    } catch (e) { /* offline */ }
    try {   // something of this account was removed by an admin (always shown, with the reason)
      if (window.TTSupa && u && u !== 'guest') {
        var se2 = await window.TTSupa.session(u);
        if (se2) {
          var r2 = await window.TTSupa.rpc('my_notices', { since: seen.removed || '1970-01-01T00:00:00Z' }, se2.token);
          if (r2.ok && Array.isArray(r2.json) && r2.json.length) {
            var WHAT = { post: ['Your post was removed', 'feed.html'], photo: ['A photo of yours was removed', 'photos.html'], album: ['One of your albums was removed', 'photos.html'], diary: ['A diary entry of yours was removed', 'diary.html'] };
            r2.json.slice().reverse().forEach(function (x) {
              var w = WHAT[x.kind] || ['Something of yours was removed', 'dashboard.html'];
              push(u, { id: 'removed:' + x.id, type: 'removed', title: w[0], text: (x.item ? '\u201C' + x.item + '\u201D. ' : '') + 'Reason: ' + x.reason, href: w[1], t: when(x.at) });
            });
            seen.removed = r2.json[0].at;
          }
        }
      }
    } catch (e) { /* offline */ }
    S(SK(u), seen); paint();
  }

  // ---- where a notification leads: the page AND the section it is about ----
  function target(n) {
    var pid = n.type === 'reaction' ? String(n.id).split(':')[1] : '';
    if (n.type === 'featured') return 'dashboard.html#featuredList';
    if (n.type === 'milestone') return 'awards.html#achievementsList';
    if (n.type === 'reaction') return 'feed.html' + (pid ? '#post-' + pid : '');
    if (n.type === 'notice') return /^feed\.html/.test(n.href || '') ? n.href : 'transparencies.html#ttNotices';
    return n.href || '';
  }
  function flash(el) { el.style.transition = 'box-shadow .3s'; el.style.boxShadow = '0 0 0 3px #38C5C8, 0 0 24px rgba(56,197,200,.6)'; setTimeout(function () { el.style.boxShadow = ''; }, 2200); }
  function toSection(hash) {   // sections can be drawn a moment after the page loads, so keep looking for ~4 s
    var id = decodeURIComponent(String(hash || '').replace(/^#/, '')); if (!id) return; var tries = 0;
    (function look() { var el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); flash(el); } else if (++tries < 16) setTimeout(look, 250); })();
  }
  function go(url) {
    if (!url) return; var p = url.split('#'), here = location.pathname.split('/').pop() || 'index.html';
    if (p[0] === here) { if (p[1]) { history.replaceState(null, '', '#' + p[1]); toSection('#' + p[1]); } return; }
    location.href = url;
  }

  // ---- UI ----
  var ICON = {
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    featured: '<path d="M12 2.4l2.95 6.05 6.65.95-4.8 4.65 1.15 6.6L12 17.55 6.05 20.65l1.15-6.6L2.4 9.4l6.65-.95z"/>',
    milestone: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/>',
    reaction: '<path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.8a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10-7.5 10z"/>',
    notice: '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',
    removed: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'
  };
  var svg = function (k, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 20) + '" height="' + (w || 20) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>'; };
  var ago = function (t) { var m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; var h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return Math.round(h / 24) + ' d ago'; };
  var btn = null, panel = null;

  function css() {
    if (document.getElementById('ttNotifCss')) return;
    var st = document.createElement('style'); st.id = 'ttNotifCss';
    st.textContent = '.tt-bell{position:absolute;top:12px;right:14px;z-index:30;width:42px;height:42px;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s,transform .15s}' +
      '.tt-bell:hover{background:rgba(255,255,255,.28);transform:translateY(-1px)}.tt-bell[aria-expanded=true]{background:#38C5C8}' +
      '.tt-bell.floating{position:fixed;top:12px;right:14px;background:#063B46;box-shadow:0 4px 14px rgba(0,0,0,.25)}' +
      '.tt-bell .b{position:absolute;top:-2px;right:-2px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#DC2626;color:#fff;font:700 10px/18px Inter,system-ui,sans-serif;text-align:center;border:2px solid #063B46;box-sizing:content-box}' +
      '.tt-hasbell{position:relative}.tt-hasbell>p,.tt-hasbell>h1,.tt-hasbell>h2{padding-right:48px}' +
      '#ttNotifPanel{position:fixed;z-index:2147482000;width:min(380px,calc(100vw - 20px));max-height:min(520px,76dvh);overflow-y:auto;background:#fff;color:#1F2937;border:1px solid #E5E9EC;border-radius:18px;box-shadow:0 20px 50px rgba(6,40,50,.3);padding:6px;font:500 13px/1.4 Inter,system-ui,sans-serif}' +
      '#ttNotifPanel h2{margin:0;padding:10px 10px 6px;font:700 17px "Playfair Display",Georgia,serif;color:#063B46;text-shadow:none;display:flex;justify-content:space-between;align-items:center}' +
      '#ttNotifPanel .ni{display:flex;gap:11px;align-items:flex-start;width:100%;border:0;background:transparent;text-align:left;padding:10px;border-radius:12px;cursor:pointer;color:inherit;font:inherit;position:relative}' +
      '#ttNotifPanel .ni:hover{background:#F2F7F8}#ttNotifPanel .ni.un{background:#EAF9FA}' +
      '#ttNotifPanel .ic{width:36px;height:36px;border-radius:11px;background:#E0F7F8;color:#0e7490;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
      '#ttNotifPanel .ic.milestone{background:#FEF3C7;color:#B45309}#ttNotifPanel .ic.reaction{background:#FFE4E6;color:#E11D48}#ttNotifPanel .ic.notice{background:#EDE9FE;color:#6D28D9}#ttNotifPanel .ic.removed{background:#FEE2E2;color:#B91C1C}' +
      '#ttNotifPanel b{display:block;font-weight:700}#ttNotifPanel .tx{color:#475569;font-size:12px}#ttNotifPanel .tm{color:#94A3B8;font-size:11px;margin-top:1px}' +
      '#ttNotifPanel .dot{position:absolute;right:10px;top:14px;width:8px;height:8px;border-radius:50%;background:#38C5C8}' +
      '#ttNotifPanel .em{text-align:center;color:#64748B;padding:26px 10px}' +
      '#ttNotifPanel .ft{display:flex;gap:8px;padding:8px 6px 4px;border-top:1px solid #E5E9EC;margin-top:4px}' +
      '#ttNotifPanel .ft button{flex:1;height:32px;border:0;border-radius:999px;background:#E8EEF0;color:#1F2937;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}#ttNotifPanel .ft button:hover{background:#d7e4e7}';
    document.head.appendChild(st);
  }
  function paint() {
    if (!btn) return; var n = unread(), b = btn.querySelector('.b');
    b.hidden = !n; b.textContent = n > 9 ? '9+' : n; btn.setAttribute('aria-label', n ? 'Notifications, ' + n + ' unread' : 'Notifications');
    if (panel) draw();
  }
  function draw() {
    var l = list();
    panel.innerHTML = '<h2>Notifications</h2>' + (l.length ? l.map(function (n, i) {
      return '<button type="button" class="ni' + (n.read ? '' : ' un') + '" data-i="' + i + '"><span class="ic ' + esc(n.type) + '">' + svg(ICON[n.type] ? n.type : 'bell') + '</span><span><b>' + esc(n.title) + '</b>' + (n.text ? '<span class="tx">' + esc(n.text) + '</span>' : '') + '<span class="tm">' + esc(ago(n.t)) + '</span></span>' + (n.read ? '' : '<i class="dot"></i>') + '</button>';
    }).join('') : '<p class="em">You\u2019re all caught up.<br>New featured spots, milestones and reactions show up here.</p>') +
      (l.length ? '<div class="ft"><button type="button" data-a="read">Mark all as read</button><button type="button" data-a="clear">Clear all</button></div>' : '');
  }
  function close() { if (panel) { panel.remove(); panel = null; } if (btn) btn.setAttribute('aria-expanded', 'false'); }
  function open() {
    if (panel) return close(); check();
    panel = document.createElement('div'); panel.id = 'ttNotifPanel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Notifications');
    document.body.appendChild(panel); draw(); btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect(), w = panel.offsetWidth;
    panel.style.top = Math.round(r.bottom + 8) + 'px'; panel.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.right - w)) + 'px';
    panel.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'), it = e.target.closest('[data-i]'), l = list();
      if (a) { if (a.dataset.a === 'read') l.forEach(function (n) { n.read = true; }); else l = []; S(LK(who()), l); paint(); return; }
      if (it) { var n = l[+it.dataset.i]; if (!n) return; n.read = true; S(LK(who()), l); close(); paint(); go(target(n)); }
    });
  }
  function mount() {
    css();
    var head = document.querySelector('body > .bg-tealDark'), b = document.createElement('button');
    b.type = 'button'; b.className = 'tt-bell' + (head ? '' : ' floating'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Notifications');
    b.innerHTML = svg('bell', 22) + '<span class="b" hidden></span>';
    if (head) { head.classList.add('tt-hasbell'); head.appendChild(b); } else document.body.appendChild(b);
    btn = b; b.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    document.addEventListener('click', function (e) { if (panel && !e.target.closest('#ttNotifPanel') && !e.target.closest('.tt-bell')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', close);
    window.addEventListener('storage', function (e) { if (e.key && (e.key.indexOf('taratol_notif') === 0 || e.key === 'taratol_admin_catalog')) { paint(); if (e.key === 'taratol_admin_catalog') check(); } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    paint();
  }
  window.TTNotify = { push: push, check: check };
  window.addEventListener('hashchange', function () { if (/^#(featuredList|achievementsList|ttNotices|post-)/.test(location.hash)) toSection(location.hash); });
  function start() { if (!document.getElementById('sideNav')) return; mount(); if (/^#(featuredList|achievementsList|ttNotices|post-)/.test(location.hash)) toSection(location.hash); check(); setInterval(check, 25000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
