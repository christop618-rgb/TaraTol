// Shows the notices the web admin published (admin.html > Notices): a floating banner on every page for notices
// marked "banner", and a Notices list on the Transparencies page. Plain script, no rebuild needed.
(function () {
  'use strict';
  if (window.__ttNotices) return; window.__ttNotices = true;
  var KEY = 'taratol_admin_catalog', DISMISS = 'taratol_notice_dismissed';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RANK = { alert: 3, warn: 2, info: 1 };
  var COL = { info: ['#E0F7F8', '#0e7490', '#38C5C8'], warn: ['#FEF3C7', '#92400E', '#F59E0B'], alert: ['#FEE2E2', '#B91C1C', '#EF4444'] };
  function list() {
    var c = {}; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { c = {}; }
    return (Array.isArray(c.notices) ? c.notices : []).filter(function (n) { return n && n.active !== false && (n.title || n.text) && (!n.time || Date.now() - n.time < 7 * 864e5); })
      .sort(function (a, b) { return (RANK[b.level] || 1) - (RANK[a.level] || 1) || (b.time || 0) - (a.time || 0); });
  }
  function dismissed() { try { return JSON.parse(sessionStorage.getItem(DISMISS)) || []; } catch (e) { return []; } }
  function dismiss(id) { try { var d = dismissed(); d.push(id); sessionStorage.setItem(DISMISS, JSON.stringify(d)); } catch (e) { /* private mode */ } }
  var tag = function (n) { return n.id + ':' + (n.time || 0); };

  var bannerOff = function () { try { return localStorage.getItem('taratol_pref_banner') === '0'; } catch (e) { return false; } };   // each user's own switch (Settings)
  window.addEventListener('taratol:prefs', function () { banner(); });
  function banner() {
    var old = document.getElementById('ttNoticeBar'); if (old) old.remove();
    if (bannerOff()) return;
    var gone = dismissed(), show = list().filter(function (n) { return n.banner && gone.indexOf(tag(n)) < 0; }).slice(0, 3);
    if (!show.length) return;
    if (!document.getElementById('ttNoticeCss')) {
      var st = document.createElement('style'); st.id = 'ttNoticeCss';
      st.textContent = '#ttNoticeBar{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:8px;width:min(560px,92vw);pointer-events:none}' +
        '#ttNoticeBar .nb{pointer-events:auto;display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:14px;border:1px solid;box-shadow:0 8px 24px rgba(6,59,70,.18);font:500 13px/1.4 Inter,system-ui,sans-serif;transition:transform .15s,filter .15s}' +
        '#ttNoticeBar .nb:hover{transform:translateY(-1px);filter:brightness(1.03)}' +
        '#ttNoticeBar .nb b{display:block;font-weight:700}#ttNoticeBar .nb div{flex:1;min-width:0;word-break:break-word}' +
        '#ttNoticeBar .nb button{border:0;background:rgba(255,255,255,.7);color:inherit;width:24px;height:24px;border-radius:50%;font-size:16px;line-height:1;cursor:pointer;flex-shrink:0;transition:background .15s}' +
        '#ttNoticeBar .nb button:hover{background:#fff}';
      document.head.appendChild(st);
    }
    var box = document.createElement('div'); box.id = 'ttNoticeBar'; box.setAttribute('role', 'status');
    box.innerHTML = show.map(function (n) {
      var c = COL[n.level] || COL.info;
      return '<div class="nb" style="background:' + c[0] + ';color:' + c[1] + ';border-color:' + c[2] + '"><div>' + (n.title ? '<b>' + esc(n.title) + '</b>' : '') + (n.text ? esc(n.text) : '') + '</div><button type="button" data-nx="' + esc(tag(n)) + '" aria-label="Dismiss">&times;</button></div>';
    }).join('');
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-nx]'); if (b) { dismiss(b.getAttribute('data-nx')); banner(); } });
    document.body.appendChild(box);
  }

  function page() {
    var host = document.getElementById('ttNotices'); if (!host) return;
    var l = list(); if (!l.length) { host.innerHTML = ''; return; }
    var open = location.hash === '#ttNotices'; try { open = open || localStorage.getItem('taratol_notices_open') === '1'; } catch (e) { /* private mode */ }
    host.innerHTML = '<section class="tr-acc' + (open ? ' open' : '') + '" style="margin-bottom:16px"><h2 class="font-serif text-lg font-bold"><button type="button" aria-expanded="' + open + '"><span>Notices</span><svg class="tr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></h2><div class="tr-body"' + (open ? '' : ' hidden') + '><div class="bg-cardSurface rounded-[18px] p-5 shadow-sm border border-gray-100">' + l.map(function (n, i) {
      var c = COL[n.level] || COL.info, d = n.time ? new Date(n.time) : null;
      return '<div style="' + (i ? 'margin-top:14px;padding-top:14px;border-top:1px solid #E5E7EB;' : '') + 'border-left:4px solid ' + c[2] + ';padding-left:12px">' +
        (n.title ? '<div style="font-weight:700">' + esc(n.title) + '</div>' : '') + (n.text ? '<div style="font-size:14px;line-height:1.5;word-break:break-word">' + esc(n.text) + '</div>' : '') +
        (d && !isNaN(d) ? '<div style="font-size:12px;opacity:.65;margin-top:2px">' + esc(d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })) + '</div>' : '') + '</div>';
    }).join('') + '</div></div></section>';
    var btn = host.querySelector('button'), body = host.querySelector('.tr-body');
    btn.onclick = function () { var o = body.hidden; body.hidden = !o; btn.setAttribute('aria-expanded', String(o)); host.firstChild.classList.toggle('open', o); try { localStorage.setItem('taratol_notices_open', o ? '1' : '0'); } catch (e) { /* private mode */ } };
  }

  function start() { banner(); page(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('storage', function (e) { if (e.key === KEY) start(); });
  window.addEventListener('taratol-site-updated', start);                 // new content published online arrived (site-sync.js)
})();
