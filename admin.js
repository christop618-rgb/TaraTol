// TaraTol Admin screens. Talks only to window.TTAdminData (admin-data.js), so the data layer can be swapped for a backend.
(function () {
  'use strict';
  const D = window.TTAdminData;
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = n => '\u20B1' + (Math.round(n * 100) / 100).toLocaleString('en-PH');
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '-' : d.toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }); };
  const kb = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  const lc = s => String(s == null ? '' : s).toLowerCase();

  // ---------- vector icons ----------
  const IC = {
    dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    star: '<path d="M12 2.4l2.95 6.05 6.65.95-4.8 4.65 1.15 6.6L12 17.55 6.05 20.65l1.15-6.6L2.4 9.4l6.65-.95z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14.5c2.4.3 3.7 1.9 4 4.5"/>',
    feed: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-4.5L7 20"/>',
    fare: '<circle cx="12" cy="12" r="9"/><path d="M9 7.5h4.5a2.5 2.5 0 0 1 0 5H9m0-5v9M8 14h5"/>',
    db: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    log: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    town: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>', photo: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.8"/><path d="M21 15l-5-5L5 21"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>', trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>', spot: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', down: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>', up: '<path d="M12 20V9m0 0l-4 4m4-4l4 4M5 4h14"/>'
  };
  const svg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>';

  const TABS = [
    ['dashboard', 'Dashboard', 'dash'],
    ['alerts', 'Notifications', 'bell'],
    ['places', 'Places', 'pin'],
    ['towns', 'Towns', 'town'],
    ['spots', 'Spots', 'spot'],
    ['featured', 'Featured spots', 'star'],
    ['users', 'Users', 'users'],
    ['online', 'Online accounts', 'db'],
    ['feed', 'Feed moderation', 'feed'],
    ['media', 'Photos & albums', 'photo'],
    ['fares', 'Fares & ledger', 'fare'],
    ['achievements', 'Achievements', 'trophy'],
    ['notices', 'Notices', 'bell'],
    ['tara', 'Tara AI', 'chat'],
    ['data', 'Database', 'db'],
    ['log', 'Activity log', 'log'],
    ['settings', 'Settings', 'cog']
  ];
  // Sidebar sections: each holds related screens, switched with the small tabs under the title (the page address still names the screen, e.g. #spots).
  const GROUPS = [
    ['dashboard', 'Dashboard', 'dash', ['dashboard', 'alerts']],
    ['catalog', 'Catalog', 'pin', ['places', 'spots', 'towns', 'featured']],
    ['community', 'Community', 'users', ['users', 'online', 'feed', 'media']],
    ['fares', 'Fares & ledger', 'fare', ['fares']],
    ['content', 'Site content', 'bell', ['notices', 'achievements', 'tara']],
    ['system', 'System', 'cog', ['data', 'log', 'settings']]
  ];
  // One line under each page title: what this screen is for.
  const SUBTITLE = {
    dashboard: 'Live totals and charts for users, places, posts, fares and storage',
    alerts: 'Things that need an admin: reports, deletion requests and system warnings',
    places: 'Every place on the site. Edit details, verify pins, hide or add places',
    towns: 'The towns of Camarines Norte and their information',
    spots: 'Tourist spots shown on Home and the map. Add, edit or hide them',
    featured: 'Spots highlighted on the site',
    users: 'Accounts on this device and online. Roles, status and sign-ups',
    online: 'Online accounts in the database, deletion requests and storage limits',
    feed: 'Review and remove posts in the community feed',
    media: 'Photos and albums stored by accounts',
    fares: 'The fare table, rider fare reports and the fare ledger',
    achievements: 'Milestone badges: set the targets for each tier',
    notices: 'Announcements shown to visitors on every page',
    tara: 'Settings for Tara, the site assistant',
    data: 'Back up, restore and clean the stored site data',
    log: 'A record of what admins did',
    settings: 'Your admin account and security'
  };
  const SUBLABEL = { dashboard: 'Overview', featured: 'Featured', feed: 'Feed', media: 'Photos & albums', online: 'Online' }, lastSub = {};
  const KINDS = ['Resort', 'Hotel', 'Beach', 'River', 'Falls', 'Church', 'Hospital', 'Campsite', 'Attraction', 'Farm', 'Terminal', 'Port', 'Mall', 'Restaurant', 'School', 'College'];

  // ---------- small UI helpers ----------
  let toastT = 0;
  function toast(m, err) { const t = $('adToast'); t.textContent = m; t.className = 'show' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 3200); }
  const rt = r => esc(r.from) + ' &rarr; ' + esc(r.to) + (r.from === r.to && r.fromPlace && r.toPlace ? ' <span class="muted">(' + esc(r.fromPlace) + ' to ' + esc(r.toPlace) + ')</span>' : '');   // same town: show the places too
  const done = (m, t) => { toast(m); TTDialog.done(m, { title: t || 'Done', auto: 3500 }); };   // success: toast + card
  const bad = (m, t) => { toast(m, true); TTDialog.alert(m, { title: t || 'Please check' }); };         // a problem: toast + card
  async function run(fn, ok) {   // every admin action ends with a card: what was done, or why it did not work
    try { await fn(); if (ok) { toast(ok); TTDialog.done(ok, { title: 'Done', auto: 3500 }); } return true; }
    catch (e) { const m = e && e.message ? e.message : String(e); toast(m, true); TTDialog.alert(m, { title: 'Could not finish' }); return false; }
  }
  function modal(html, ready) {
    const el = document.createElement('div'); el.className = 'ad-modal';
    el.innerHTML = '<div class="ad-mcard" role="dialog" aria-modal="true">' + html + '</div>';
    $('modalRoot').appendChild(el);
    const close = () => el.remove();
    el.addEventListener('mousedown', e => { if (e.target === el) close(); });
    el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
    if (ready) ready(el, close);
    const f = el.querySelector('input:not([type=checkbox]),select,textarea'); if (f) f.focus();
    return close;
  }
  const ask = (title, text, okLabel, danger) => new Promise(res => {
    modal('<h3>' + esc(title) + '</h3><p class="sub">' + esc(text) + '</p><div class="ad-mbtns"><button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn' + (danger ? ' danger' : '') + '" type="button" id="aYes">' + esc(okLabel || 'OK') + '</button></div>',
      (el, close) => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
        el.querySelector('#aYes').onclick = () => { close(); fin(true); };
        el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => fin(false))); el.addEventListener('mousedown', e => { if (e.target === el) fin(false); }); });
  });
  // Window prompt for sensitive account changes: the admin must type the account's username before the button unlocks.
  const confirmType = (title, text, word, okLabel, danger) => new Promise(res => {
    modal('<h3>' + esc(title) + '</h3><p class="sub">' + esc(text) + '</p><label>Type <b>' + esc(word) + '</b> to confirm<input class="ad-in" id="cfW" autocomplete="off" autocapitalize="none" spellcheck="false"></label><div class="ad-mbtns"><button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn' + (danger ? ' danger' : '') + '" type="button" id="cfYes" disabled>' + esc(okLabel || 'Confirm') + '</button></div>',
      (el, close) => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
        const inp = el.querySelector('#cfW'), yes = el.querySelector('#cfYes');
        inp.addEventListener('input', () => { yes.disabled = lc(inp.value.trim()) !== lc(word); });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !yes.disabled) yes.click(); });
        yes.onclick = () => { close(); fin(true); };
        el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => fin(false))); el.addEventListener('mousedown', e => { if (e.target === el) fin(false); }); });
  });
  // Delete form: the admin must give a reason; the person sees it in their notifications.
  const REASONS = ['Spam or advertising', 'Inappropriate or offensive content', 'Harassment or hate', 'Shows private information', 'Not their own photo (copyright)', 'Off-topic or misleading', 'Other'];
  const askReason = (title, text, opts) => new Promise(res => {
    opts = opts || {};
    modal('<h3>' + esc(title) + '</h3><p class="sub">' + esc(text) + '</p>' +
      '<label>Reason for deleting<select class="ad-in" id="rsP"><option value="">Choose a reason\u2026</option>' + REASONS.map(r => '<option>' + esc(r) + '</option>').join('') + '</select></label>' +
      '<label>Details for the user <span class="muted">(required for \u201COther\u201D)</span><textarea class="ad-in" id="rsT" rows="3" maxlength="200" placeholder="Explain briefly so they understand."></textarea></label>' +
      (opts.diary ? '<label class="ck"><input type="checkbox" id="rsD"> Also delete the diary entry text</label>' : '') +
      '<p class="sub">The person sees this reason in their notifications.</p><p id="rsE" class="ad-err" role="alert" style="color:#DC2626"></p>' +
      '<div class="ad-mbtns"><button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn danger" type="button" id="rsYes">Delete and notify</button></div>',
      (el, close) => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
        el.querySelector('#rsYes').onclick = () => {
          const p = el.querySelector('#rsP').value, t = el.querySelector('#rsT').value.trim(), err = m => { el.querySelector('#rsE').textContent = m; };
          if (!p) return err('Choose a reason.');
          if (p === 'Other' && t.length < 5) return err('Please explain the reason (at least 5 characters).');
          const d = el.querySelector('#rsD');
          close(); fin({ reason: (p === 'Other' ? t : p + (t ? ': ' + t : '')).slice(0, 280), diary: !!(d && d.checked) });
        };
        el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => fin(null))); el.addEventListener('mousedown', e => { if (e.target === el) fin(null); }); });
  });
  const sent = m => m + (window.TTAdminOnline && window.TTAdminOnline.notified ? '. The user was notified.' : '. The user could not be notified yet (run supabase-notices-update.sql once).');
  const bars = (rows, unit) => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? '<div class="bars">' + rows.map(r => '<div class="bar"><span title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><i style="width:' + (r[1] / max * 100) + '%"></i><em>' + r[1] + '</em></div>').join('') + '</div>' + (unit ? '<p class="cap" style="margin:8px 0 0">Bar length and number = ' + esc(unit) + '</p>' : '') : '<p class="empty">No data yet.</p>'; };
  // ---------- charts (plain SVG, no libraries, work offline) ----------
  const PAL = ['#38C5C8', '#f6d365', '#0b5563', '#F97316', '#8B5CF6', '#22C55E', '#EF4444', '#0EA5E9', '#EC4899', '#64748B'];
  function pie(rows, donut, centre, unit) {
    rows = rows.filter(r => r[1] > 0);
    const tot = rows.reduce((n, r) => n + r[1], 0); if (!tot) return '<p class="empty">No data yet.</p>';
    if (rows.length > 8) rows = rows.slice(0, 7).concat([['Other', rows.slice(7).reduce((n, r) => n + r[1], 0)]]);
    const R = 62, r = donut ? 38 : 0, C = 70, P = (a, rad) => (C + rad * Math.cos(a)).toFixed(2) + ' ' + (C + rad * Math.sin(a)).toFixed(2);
    let a0 = -Math.PI / 2, shapes = '';
    rows.forEach((x, i) => {
      const col = PAL[i % PAL.length], tip = '<title>' + esc(x[0]) + ': ' + x[1] + ' (' + Math.round(x[1] / tot * 100) + '%)</title>';
      if (rows.length === 1) { shapes += '<circle cx="70" cy="70" r="' + R + '" fill="' + col + '">' + tip + '</circle>'; return; }
      const a1 = a0 + x[1] / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0;
      const d = donut ? 'M' + P(a0, R) + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + P(a1, R) + ' L' + P(a1, r) + ' A' + r + ' ' + r + ' 0 ' + big + ' 0 ' + P(a0, r) + ' Z'
                      : 'M70 70 L' + P(a0, R) + ' A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + P(a1, R) + ' Z';
      shapes += '<path d="' + d + '" fill="' + col + '" stroke="#fff" stroke-width="1.5">' + tip + '</path>'; a0 = a1;
    });
    if (donut) shapes += (rows.length === 1 ? '<circle cx="70" cy="70" r="' + r + '" fill="#fff"/>' : '') + '<text x="70" y="68" text-anchor="middle" class="pc-n">' + (centre == null ? tot : centre) + '</text><text x="70" y="83" text-anchor="middle" class="pc-l">' + esc(unit || 'total') + '</text>';
    return '<div class="pie"><svg viewBox="0 0 140 140" role="img" aria-label="Pie chart">' + shapes + '</svg><ul class="legend"><li class="lh"><i></i><span>Category</span><b>Count</b><em>Share</em></li>' +
      rows.map((x, i) => '<li><i style="background:' + PAL[i % PAL.length] + '"></i><span>' + esc(x[0]) + '</span><b>' + x[1] + '</b><em>' + Math.round(x[1] / tot * 100) + '%</em></li>').join('') + '</ul></div>';
  }
  function line(rows, color, yTitle, xTitle) {
    color = color || '#0b8f94';
    const W = 340, H = 184, L = 44, Rt = 10, T = 16, B = 42, n = rows.length, vals = rows.map(r => r[1]), mx = Math.max(1, ...vals);
    const top = mx <= 4 ? 4 : Math.ceil(mx / 4) * 4, X = i => L + (n < 2 ? (W - L - Rt) / 2 : i * (W - L - Rt) / (n - 1)), Y = v => T + (H - T - B) * (1 - v / top);
    let g = ''; for (let k = 0; k <= 4; k++) { const v = top * k / 4, y = Y(v).toFixed(1); g += '<line x1="' + L + '" x2="' + (W - Rt) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (L - 5) + '" y="' + (+y + 3) + '" text-anchor="end" class="ax">' + (Math.round(v * 10) / 10) + '</text>'; }
    const pts = rows.map((r, i) => X(i).toFixed(1) + ',' + Y(r[1]).toFixed(1)).join(' ');
    const area = 'M' + X(0).toFixed(1) + ',' + (H - B) + ' L' + pts.split(' ').join(' L') + ' L' + X(n - 1).toFixed(1) + ',' + (H - B) + ' Z';
    const step = Math.ceil(n / 7);
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Line graph">' + g + '<path d="' + area + '" fill="' + color + '" opacity=".14"/><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>' +
      rows.map((r, i) => '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(r[1]).toFixed(1) + '" r="3.4" fill="#fff" stroke="' + color + '" stroke-width="2"><title>' + esc(r[0]) + ': ' + r[1] + '</title></circle>' + (i % step === 0 || i === n - 1 ? '<text x="' + X(i).toFixed(1) + '" y="' + (H - B + 12) + '" text-anchor="middle" class="ax">' + esc(r[2] || r[0]) + '</text>' : '') + (r[1] > 0 ? '<text x="' + X(i).toFixed(1) + '" y="' + (Y(r[1]) - 7).toFixed(1) + '" text-anchor="middle" class="vl">' + r[1] + '</text>' : '')).join('') +
      (yTitle ? '<text transform="rotate(-90)" x="' + (-(T + (H - B)) / 2) + '" y="10" text-anchor="middle" class="ax ttl">' + esc(yTitle) + '</text>' : '') +
      (xTitle ? '<text x="' + ((L + W - Rt) / 2) + '" y="' + (H - 6) + '" text-anchor="middle" class="ax ttl">' + esc(xTitle) + '</text>' : '') + '</svg>';
  }
  function perDay(list, getT, days) {
    return [...Array(days)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1 - i)); const t0 = +d, t1 = t0 + 864e5;
      return [d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }), list.filter(x => { const t = +new Date(getT(x)); return t >= t0 && t < t1; }).length, d.getDate()]; });
  }
  const stat = (n, l, sub, tip) => '<div class="stat"' + (tip ? ' data-tip="' + tip + '" tabindex="0"' : '') + '><b>' + n + '</b><span>' + l + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
  const chip = (t, c) => '<span class="chip' + (c ? ' ' + c : '') + '">' + esc(t) + '</span>';
  const countBy = (list, f) => { const m = {}; list.forEach(x => { const k = f(x) || 'Other'; m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };

  // ---------- paging (20 rows per page) ----------
  const PER = 20;
  const pageOf = (list, st) => { const pages = Math.max(1, Math.ceil(list.length / PER)); st.page = Math.min(Math.max(1, st.page || 1), pages); return { items: list.slice((st.page - 1) * PER, st.page * PER), pages }; };
  const pagerHtml = (st, pg) => pg.pages < 2 ? '' : '<div class="ad-pager"><button class="ad-btn sm sec" data-pg="-1" type="button"' + (st.page <= 1 ? ' disabled' : '') + '>Previous</button><span class="muted">Page ' + st.page + ' of ' + pg.pages + '</span><button class="ad-btn sm sec" data-pg="1" type="button"' + (st.page >= pg.pages ? ' disabled' : '') + '>Next</button></div>';
  const sortOpts = (list, cur) => list.map(x => '<option value="' + x[0] + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');

  function parseCoords(t) {
    t = String(t || '');
    const m = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/) || t.match(/(-?\d{1,2}\.\d+)\s*[,\s]\s*(-?\d{2,3}\.\d+)/);
    if (!m) return null;
    const lat = +m[1], lon = +m[2];
    return (lat >= 13.7 && lat <= 14.7 && lon >= 122.2 && lon <= 123.3) ? { lat, lon } : { bad: true };
  }
  function initPicker(el, input) {
    if (!window.L) { el.remove(); return; }
    const m = L.map(el).setView([14.15, 122.85], 9);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(m);
    let mk = null;
    const put = (lat, lon, fly) => {
      if (mk) mk.setLatLng([lat, lon]); else { mk = L.marker([lat, lon], { draggable: true }).addTo(m); mk.on('dragend', () => { const p = mk.getLatLng(); input.value = p.lat.toFixed(5) + ', ' + p.lng.toFixed(5); }); }
      if (fly) m.setView([lat, lon], 15);
    };
    m.on('click', e => { input.value = e.latlng.lat.toFixed(5) + ', ' + e.latlng.lng.toFixed(5); put(e.latlng.lat, e.latlng.lng); });
    input.addEventListener('change', () => { const c = parseCoords(input.value); if (c && !c.bad) put(c.lat, c.lon, true); });
    const c = parseCoords(input.value); if (c && !c.bad) put(c.lat, c.lon, true);
    setTimeout(() => m.invalidateSize(), 150);
  }

  // ---------- state ----------
  let tab = 'dashboard', token = 0, user = null;
  const PS = { q: '', kind: '', town: '', status: '', sort: 'name', page: 1 };
  const view = () => $('view');

  // ======================================================================= Dashboard
  // ---------- hover reports: rest the pointer on a dashboard card for 3 seconds (or hold a finger there) and a short report pops up ----------
  const TIP_MS = 3000; let tipTimer = 0, tipHide = 0, tipEl = null, tipFor = null, TIPS = {};
  const tipHtml = (title, lines, go, label) => '<h4>' + esc(title) + '</h4>' + (lines.length ? '<ul>' + lines.map(l => '<li>' + l + '</li>').join('') + '</ul>' : '<p class="muted">Nothing to report yet.</p>') +
    (go ? '<button class="ad-btn sm" type="button" data-go="' + go + '">' + esc(label || 'Open') + '</button>' : '');
  const top3 = rows => rows.slice(0, 3).map(r => esc(r[0]) + ' <b>' + r[1] + '</b>').join(' &middot; ') || 'none';
  function closeTip() { clearTimeout(tipTimer); clearTimeout(tipHide); if (tipEl) { tipEl.remove(); tipEl = null; } tipFor = null; document.querySelectorAll('.tip-on').forEach(x => x.classList.remove('tip-on')); }
  function showTip(card) {
    const html = TIPS[card.dataset.tip]; if (!html) return; closeTip(); tipFor = card; card.classList.add('tip-on');
    tipEl = document.createElement('div'); tipEl.id = 'tipPop'; tipEl.setAttribute('role', 'dialog'); tipEl.innerHTML = html + '<button class="tip-x" type="button" aria-label="Close report">&times;</button>';
    document.body.appendChild(tipEl);
    const r = card.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const below = r.bottom + 10 + h < innerHeight || r.top - 10 - h < 0;
    tipEl.style.top = Math.max(8, below ? r.bottom + 10 : r.top - h - 10) + 'px'; tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tipEl.addEventListener('mouseenter', () => clearTimeout(tipHide)); tipEl.addEventListener('mouseleave', () => { tipHide = setTimeout(closeTip, 250); });
    tipEl.addEventListener('click', e => { if (e.target.closest('.tip-x') || e.target.closest('[data-go]')) closeTip(); });
  }
  function wireTips(root) {
    if (root.__tipsWired) return; root.__tipsWired = true;
    const arm = t => { if (t === tipFor) { clearTimeout(tipHide); return; } clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(t), TIP_MS); };
    const leave = () => { clearTimeout(tipTimer); if (tipEl) tipHide = setTimeout(closeTip, 250); };
    root.addEventListener('mouseover', e => { const t = e.target.closest('[data-tip]'); if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) arm(t); });
    root.addEventListener('mouseout', e => { const t = e.target.closest('[data-tip]'); if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) leave(); });
    root.addEventListener('touchstart', e => { const t = e.target.closest('[data-tip]'); if (t) arm(t); }, { passive: true });
    ['touchend', 'touchcancel', 'touchmove'].forEach(ev => root.addEventListener(ev, () => clearTimeout(tipTimer), { passive: true }));
    root.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t && (e.key === 'Enter' || e.key === ' ') && e.target === t) { e.preventDefault(); showTip(t); } });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTip(); });
  window.addEventListener('scroll', () => { if (tipEl) closeTip(); }, true);

  async function vDashboard() {
    const s = await D.stats(), p = s.places;
    const vis = p.filter(x => !x.hidden), unver = vis.filter(x => !x.verified), hidden = p.filter(x => x.hidden);
    const rep = s.fares.reports || [], ok = s.fares.status && s.fares.status.ok;
    const postsDay = perDay(s.posts, x => x.time, 14), repDay = perDay(rep, x => x.time, 14), usersDay = perDay(s.users, x => x.created || 0, 14);
    const log = (await D.log()).slice(0, 6);
    const admins = s.users.filter(u => u.role === 'admin').length, newest = s.users.filter(u => u.role !== 'admin').sort((a, b) => String(b.created).localeCompare(String(a.created))).slice(0, 3);
    const likes = s.posts.reduce((n, p) => n + (p.likes || []).length, 0), authors = countBy(s.posts, p => p.author || 'Guest');
    const sum = rows => rows.reduce((n, r) => n + r[1], 0), peak = rows => rows.reduce((m, r) => r[1] > m[1] ? r : m, ['-', 0]);
    TIPS = {
      users: tipHtml('Users report', ['<b>' + (s.users.length - admins) + '</b> travelers, <b>' + admins + '</b> admin', 'Email confirmed: <b>' + s.users.filter(u => u.confirmed).length + '</b>', 'Newest: ' + (newest.map(u => esc(u.username)).join(', ') || 'none')], 'users', 'Open Users'),
      places: tipHtml('Places report', ['<b>' + (vis.length - unver.length) + '</b> verified, <b>' + unver.length + '</b> approximate', 'Top types: ' + top3(countBy(vis, x => x.kind)), 'Top towns: ' + top3(countBy(vis, x => x.town))], 'places', 'Open Places'),
      hidden: tipHtml('Hidden places', hidden.slice(0, 5).map(x => esc(x.name) + ' <span class="muted">' + esc(x.town) + '</span>').concat(hidden.length > 5 ? ['and ' + (hidden.length - 5) + ' more'] : []), 'places', 'Open Places'),
      featured: tipHtml('Featured spots', s.featured.slice(0, 6).map(f => esc(f.name) + (f.town ? ' <span class="muted">' + esc(f.town) + '</span>' : '')), 'featured', 'Open Featured'),
      posts: tipHtml('Feed report', ['<b>' + s.posts.length + '</b> posts, <b>' + likes + '</b> likes in total', 'Last 14 days: <b>' + sum(postsDay) + '</b> posts', 'Most active: ' + top3(authors)], 'feed', 'Open Feed moderation'),
      diary: tipHtml('Diary & albums', ['<b>' + s.diary + '</b> diary entries', '<b>' + s.albums + '</b> albums', s.users.length ? 'About <b>' + (s.diary / Math.max(1, s.users.length)).toFixed(1) + '</b> entries per account' : 'No accounts yet'], 'media', 'Open Photos & albums'),
      photos: tipHtml('Photos report', ['<b>' + s.photos + '</b> photos stored online', 'Across <b>' + s.albums + '</b> albums'], 'media', 'Open Photos & albums'),
      fares: tipHtml('Fare reports', ['<b>' + rep.length + '</b> reports in total, <b>' + sum(repDay) + '</b> in the last 14 days', 'By mode: ' + top3(countBy(rep, x => x.mode)), 'Ledger: ' + (ok ? 'verified' : ok === false ? '<b style="color:#DC2626">FAILED</b>' : 'starting')], 'fares', 'Open Fares & ledger'),
      data: tipHtml('Storage report', ['Database: <b>' + kb(s.lsBytes) + '</b>', s.quota ? 'Used: <b>' + kb(s.quota.usage) + '</b> of ' + kb(s.quota.quota) : 'Limit unavailable'], 'data', 'Open Database'),
      pVer: tipHtml('Place verification', [['Verified', vis.length - unver.length], ['Approx. pin', unver.length], ['Hidden', hidden.length]].map(r => r[0] + ': <b>' + r[1] + '</b> (' + Math.round(r[1] / Math.max(1, p.length) * 100) + '%)'), 'places', 'Open Places'),
      pType: tipHtml('Places by type', countBy(vis, x => x.kind).slice(0, 6).map(r => esc(r[0]) + ': <b>' + r[1] + '</b>').concat(['<span class="muted">' + vis.length + ' places on the site</span>']), 'places', 'Open Places'),
      pMode: tipHtml('Fare reports by mode', countBy(rep, x => x.mode).slice(0, 6).map(r => esc(r[0]) + ': <b>' + r[1] + '</b>').concat(rep.length ? ['<span class="muted">' + rep.length + ' reports in total</span>'] : []), 'fares', 'Open Fares & ledger'),
      pStore: tipHtml('Stored content', [['Feed posts', s.posts.length], ['Diary entries', s.diary], ['Albums', s.albums], ['Photos', s.photos]].map(r => r[0] + ': <b>' + r[1] + '</b>'), 'data', 'Open Database'),
      cPosts: tipHtml('Posts, last 14 days', ['Total: <b>' + sum(postsDay) + '</b>', 'Busiest day: <b>' + esc(peak(postsDay)[0]) + '</b> (' + peak(postsDay)[1] + ')'], 'feed', 'Open Feed moderation'),
      cFares: tipHtml('Fare reports, last 14 days', ['Total: <b>' + sum(repDay) + '</b>', 'Busiest day: <b>' + esc(peak(repDay)[0]) + '</b> (' + peak(repDay)[1] + ')'], 'fares', 'Open Fares & ledger'),
      cUsers: tipHtml('New accounts, last 14 days', ['Total: <b>' + sum(usersDay) + '</b>', 'Busiest day: <b>' + esc(peak(usersDay)[0]) + '</b> (' + peak(usersDay)[1] + ')'], 'users', 'Open Users')
    };
    const todo = [];
    if (unver.length) todo.push('<li>' + chip(unver.length + ' unverified', 'warn') + ' places are only approximate pins. <button class="ad-btn sm sec" data-go="places" data-status="unverified" type="button">Review</button></li>');
    if (ok === false) todo.push('<li>' + chip('Ledger problem', 'bad') + ' The fare ledger did not verify. <button class="ad-btn sm sec" data-go="fares" type="button">Open</button></li>');
    if (!s.users.some(u => u.role !== 'admin')) todo.push('<li>' + chip('No users yet', 'info') + ' Nobody has signed up yet.</li>');
    view().innerHTML = '<div class="ad-grid g-stats">' +
      stat(s.users.length, 'Users', admins + ' admin', 'users') +
      stat(vis.length, 'Places on site', vis.length - unver.length + ' verified, ' + unver.length + ' approx.', 'places') +
      stat(hidden.length, 'Hidden places', '', 'hidden') + stat(s.featured.length, 'Featured spots', '', 'featured') +
      stat(s.posts.length, 'Feed posts', '', 'posts') + stat(s.diary, 'Diary entries', s.albums + ' albums', 'diary') + stat(s.photos, 'Photos stored', '', 'photos') +
      stat(rep.length, 'Fare reports', ok ? 'Ledger verified' : ok === false ? 'Ledger FAILED' : 'Ledger starting', 'fares') +
      stat(kb(s.lsBytes), 'Database used', s.quota ? kb(s.quota.usage) + ' of ' + kb(s.quota.quota) + ' total' : '', 'data') + '</div>' +
      '<div class="ad-grid g-2"><div class="ad-card"><h3>Needs attention</h3>' + (todo.length ? '<ul style="margin:0;padding-left:18px;line-height:2.1">' + todo.join('') + '</ul>' : '<p class="empty">All clear.</p>') + '</div>' +
      '<div class="ad-card"><h3>Recent admin activity</h3>' + (log.length ? '<ul style="margin:0;padding-left:18px;line-height:1.9">' + log.map(l => '<li><b>' + esc(l.action) + '</b> <span class="muted">' + esc(l.detail) + ' &middot; ' + when(l.t) + '</span></li>').join('') + '</ul>' : '<p class="empty">No activity yet.</p>') + '</div></div>' +
      '<div class="ad-grid g-2 g-w"><div class="ad-card" data-tip="pVer"><h3>Place verification</h3><p class="cap">How many places have a confirmed pin</p>' + pie([['Verified', vis.length - unver.length], ['Approx. pin', unver.length], ['Hidden', hidden.length]], true) + '</div>' +
      '<div class="ad-card" data-tip="pType"><h3>Places by type</h3><p class="cap">Number of places of each kind</p>' + pie(countBy(vis, x => x.kind), false) + '</div>' +
      '<div class="ad-card" data-tip="pMode"><h3>Fare reports by mode</h3><p class="cap">Rider reports for each vehicle</p>' + pie(countBy(rep, x => x.mode), true, null, 'reports') + '</div>' +
      '<div class="ad-card" data-tip="pStore"><h3>Stored content</h3><p class="cap">Items saved online, by type</p>' + pie([['Feed posts', s.posts.length], ['Diary entries', s.diary], ['Albums', s.albums], ['Photos', s.photos]], true) + '</div></div>' +
      '<div class="ad-grid g-2 g-w"><div class="ad-card" data-tip="cPosts"><h3>Feed posts, last 14 days</h3><p class="cap">Posts published each day</p>' + line(postsDay, '#0b8f94', 'Posts per day', 'Date (last 14 days)') + '</div>' +
      '<div class="ad-card" data-tip="cFares"><h3>Fare reports, last 14 days</h3><p class="cap">Rider fare reports sent each day</p>' + line(repDay, '#F97316', 'Reports per day', 'Date (last 14 days)') + '</div>' +
      '<div class="ad-card" data-tip="cUsers"><h3>New accounts, last 14 days</h3><p class="cap">Sign-ups each day</p>' + line(usersDay, '#8B5CF6', 'New accounts per day', 'Date (last 14 days)') + '</div>' +
      '<div class="ad-card"><h3>Places by town</h3><p class="cap">Top 8 towns</p>' + bars(countBy(vis, x => x.town).slice(0, 8), 'number of places in that town') + '</div></div>';
    wireTips(view());
  }

  // ======================================================================= Places
  async function vPlaces() {
    const rows = await D.places(), towns = [...new Set(rows.map(r => r.town))].sort(), kinds = [...new Set(rows.map(r => r.kind))].sort();
    const opt = (list, cur, all) => '<option value="">' + all + '</option>' + list.map(x => '<option' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
    const SORTS = [['name', 'Name A-Z'], ['nameDesc', 'Name Z-A'], ['town', 'Town'], ['kind', 'Type'], ['unver', 'Unverified first']];
    const CMP = { name: (a, b) => a.name.localeCompare(b.name), nameDesc: (a, b) => b.name.localeCompare(a.name), town: (a, b) => a.town.localeCompare(b.town) || a.name.localeCompare(b.name),
      kind: (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name), unver: (a, b) => (a.verified - b.verified) || a.name.localeCompare(b.name) };
    view().innerHTML = '<form id="pForm" class="ad-bar"><input id="pq" class="ad-in grow" type="search" placeholder="Search" aria-label="Search places" value="' + esc(PS.q) + '"><button class="ad-btn" type="submit">Search</button>' +
      '<select id="pk" class="ad-in" aria-label="Type">' + opt(kinds, PS.kind, 'All types') + '</select><select id="pt" class="ad-in" aria-label="Town">' + opt(towns, PS.town, 'All towns') + '</select>' +
      '<select id="ps" class="ad-in" aria-label="Status"><option value="">Any status</option>' + [['verified', 'Verified'], ['unverified', 'Unverified (approx.)'], ['hidden', 'Hidden'], ['admin', 'Added by admin']].map(x => '<option value="' + x[0] + '"' + (PS.status === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' +
      '<select id="po" class="ad-in" aria-label="Sort">' + sortOpts(SORTS, PS.sort || 'name') + '</select><span id="pCount" class="muted"></span>' +
      '<button class="ad-btn" data-act="add" type="button">' + svg('plus') + 'Add verified place</button></form>' +
      '<div class="ad-tw"><table class="ad-t"><thead><tr><th>Name</th><th>Town</th><th>Type</th><th>Coordinates</th><th>Status</th><th></th></tr></thead><tbody id="pBody"></tbody></table></div><div id="pPg"></div>';
    const draw = () => {
      const q = lc(PS.q.trim());
      const f = rows.filter(r => (!q || lc(r.name + ' ' + r.town + ' ' + r.kind + ' ' + r.tags.join(' ')).includes(q)) && (!PS.kind || r.kind === PS.kind) && (!PS.town || r.town === PS.town) &&
        (!PS.status || (PS.status === 'verified' && r.verified && !r.hidden) || (PS.status === 'unverified' && !r.verified) || (PS.status === 'hidden' && r.hidden) || (PS.status === 'admin' && r.source === 'admin'))).sort(CMP[PS.sort || 'name']);
      const pg = pageOf(f, PS);
      $('pBody').innerHTML = pg.items.map(r => '<tr class="' + (r.hidden ? 'dim' : '') + '"><td><b>' + esc(r.name) + '</b>' + (r.tags.length ? '<div class="muted">' + esc(r.tags.join(', ')) + '</div>' : '') + '</td><td>' + esc(r.town) + '</td><td>' + esc(r.kind) + '</td>' +
        '<td class="muted">' + (+r.lat).toFixed(4) + ', ' + (+r.lon).toFixed(4) + '</td><td>' +
        (r.hidden ? chip('Hidden', 'bad') + ' ' : '') + (r.verified ? chip('Verified', 'ok') : chip('Approx. pin', 'warn')) + (r.source === 'admin' ? ' ' + chip('Admin-added', 'info') : '') + (r.edited ? ' ' + chip('Edited') : '') + '</td>' +
        '<td class="act"><button class="ad-btn sm sec" data-act="edit" data-key="' + esc(r.key) + '" type="button">Edit</button>' +
        (r.source === 'base' && (!r.verified || r.verifiedInfo) ? '<button class="ad-btn sm sec" data-act="verify" data-key="' + esc(r.key) + '" data-on="' + (r.verified ? '0' : '1') + '" type="button">' + (r.verified ? 'Unverify' : 'Verify') + '</button>' : '') +
        '<button class="ad-btn sm sec" data-act="hide" data-key="' + esc(r.key) + '" data-on="' + (r.hidden ? '0' : '1') + '" type="button">' + (r.hidden ? 'Show' : 'Hide') + '</button>' +
        (r.source === 'admin' ? '<button class="ad-btn sm red" data-act="del" data-key="' + esc(r.key) + '" type="button">Delete</button>' : '') + '</td></tr>').join('') || '<tr><td colspan="6" class="empty">No places match.</td></tr>';
      $('pCount').textContent = f.length + (f.length === 1 ? ' place' : ' places'); $('pPg').innerHTML = pagerHtml(PS, pg);
    };
    draw();
    const again = () => { PS.q = $('pq').value; PS.kind = $('pk').value; PS.town = $('pt').value; PS.status = $('ps').value; PS.sort = $('po').value; PS.page = 1; draw(); };
    ['pk', 'pt', 'ps', 'po'].forEach(i => $(i).addEventListener('change', again));
    $('pq').addEventListener('input', again); $('pForm').addEventListener('submit', e => { e.preventDefault(); again(); });
    view().onclick = async e => {
      const pgb = e.target.closest('[data-pg]'); if (pgb) { PS.page += +pgb.dataset.pg; draw(); return $('pBody').scrollIntoView({ block: 'nearest' }); }
      const b = e.target.closest('[data-act]'); if (!b) return; const key = b.dataset.key, act = b.dataset.act, r = rows.find(x => x.key === key);
      if (act === 'add') return placeForm(null, rows, towns);
      if (act === 'edit') return placeForm(r, rows, towns);
      if (act === 'hide') { if (await run(() => D.setHidden(key, b.dataset.on === '1'), b.dataset.on === '1' ? 'Hidden from the site' : 'Visible again')) vPlaces(); }
      if (act === 'verify') {
        if (b.dataset.on === '1') { if (await ask('Mark as verified?', 'Confirm that "' + key + '" is a real place and its pin is at the real spot. Edit the coordinates first if the pin is only the town center.', 'Yes, verified') && await run(() => D.setVerified(key, true, 'Checked by admin'), 'Marked verified')) vPlaces(); }
        else if (await run(() => D.setVerified(key, false), 'Verification removed')) vPlaces();
      }
      if (act === 'del' && await ask('Delete this place?', '"' + key + '" will be removed for good.', 'Delete', true) && await run(() => D.removePlace(key), 'Deleted')) vPlaces();
    };
  }
  function placeForm(r, rows, towns) {
    const isNew = !r, isAdmin = r && r.source === 'admin';
    const tagsDefault = r ? r.tags.join(', ') : '';
    modal('<form id="pf" novalidate><h3>' + (isNew ? 'Add a verified place' : 'Edit place') + '</h3>' +
      '<label>Name<input class="ad-in" id="fN" maxlength="60" value="' + esc(r ? r.name : '') + '"' + (r && !isAdmin ? ' disabled' : '') + '></label>' +
      '<div class="two"><label>Town<select class="ad-in" id="fT">' + towns.map(t => '<option' + (r && r.town === t ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>' +
      '<label>Type<select class="ad-in" id="fK">' + [...new Set(KINDS.concat(r ? [r.kind] : []))].map(k => '<option' + (r && r.kind === k ? ' selected' : '') + '>' + esc(k) + '</option>').join('') + '</select></label></div>' +
      '<label>Tags<input class="ad-in" id="fG" value="' + esc(tagsDefault) + '"></label>' +
      '<label>Coordinates<input class="ad-in" id="fC" autocomplete="off" value="' + (r ? (+r.lat).toFixed(5) + ', ' + (+r.lon).toFixed(5) : '') + '"></label><div id="pickMap"></div>' +
      (isNew || (r && !r.verified) ? '<label>Verification source<input class="ad-in" id="fV" maxlength="120"></label>' : '') +
      (r && !r.verified && !isAdmin ? '<label class="ck"><input type="checkbox" id="fOK"> I checked that these coordinates are the real spot</label>' : '') +
      '<p id="fE" class="ad-err" role="alert" style="color:#DC2626"></p><div class="ad-mbtns"><button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn" type="submit">Save</button></div></form>',
      (el, close) => {
        initPicker(el.querySelector('#pickMap'), el.querySelector('#fC'));
        el.querySelector('#fK').addEventListener('change', () => { const g = el.querySelector('#fG'); if (!g.value.trim()) g.value = el.querySelector('#fK').value; });
        el.querySelector('#pf').addEventListener('submit', async ev => {
          ev.preventDefault(); const err = m => { el.querySelector('#fE').textContent = m; };
          const name = el.querySelector('#fN').value.trim(), c = parseCoords(el.querySelector('#fC').value), kind = el.querySelector('#fK').value;
          const tags = el.querySelector('#fG').value.split(',').map(s => s.trim()).filter(Boolean), note = (el.querySelector('#fV') || {}).value || '';
          if (name.length < 2) return err('Type the place name.');
          if (!c) return err('Paste coordinates like 14.0459, 122.8851, a Google Maps link with @lat,lon, or click the map.');
          if (c.bad) return err('Those numbers are outside Camarines Norte.');
          const patch = { town: el.querySelector('#fT').value, kind, tags: tags.length ? tags : [kind], lat: c.lat, lon: c.lon };
          let ok;
          if (isNew) { if (note.trim().length < 3) return err('Add how this place was verified (a short source).'); ok = await run(() => D.addPlace(Object.assign({ name, note: note.trim() }, patch)), 'Place added'); }
          else {
            const verify = el.querySelector('#fOK') && el.querySelector('#fOK').checked;
            ok = await run(async () => { await D.editPlace(r.key, isAdmin ? Object.assign({ name }, patch) : patch); if (verify) await D.setVerified(r.key, true, note.trim() || 'Checked by admin'); }, 'Saved');
          }
          if (ok) { close(); vPlaces(); }
        });
      });
  }

  // ======================================================================= Featured
  async function vFeatured() {
    const f = await D.featured();
    view().innerHTML = '<div class="ad-bar"><span class="grow"></span><button class="ad-btn" data-act="add" type="button">' + svg('plus') + 'Feature a spot</button></div>' +
      '<div class="ad-tw"><table class="ad-t"><thead><tr><th>Name</th><th>Town</th><th>Categories</th><th>Source</th><th></th></tr></thead><tbody>' +
      (f.map(x => '<tr class="' + (x.removed ? 'dim' : '') + '"><td><b>' + esc(x.name) + '</b></td><td>' + esc(x.town) + '</td><td>' + esc((x.categories || []).join(', ')) + '</td><td>' + chip(x.source === 'admin' ? 'Added by admin' : 'Built-in', x.source === 'admin' ? 'info' : '') + (x.removed ? ' ' + chip('Removed', 'bad') : '') + '</td>' +
        '<td class="act">' + (x.removed ? '<button class="ad-btn sm sec" data-act="restore" data-key="' + esc(x.name) + '" type="button">Restore</button>' : '<button class="ad-btn sm red" data-act="rm" data-key="' + esc(x.name) + '" type="button">Remove</button>') + '</td></tr>').join('') || '<tr><td colspan="5" class="empty">No featured spots.</td></tr>') + '</tbody></table></div>';
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'rm' && await ask('Remove from Featured?', '"' + b.dataset.key + '" will no longer be featured. You can restore it later.', 'Remove', true) && await run(() => D.removeFeatured(b.dataset.key), 'Removed')) vFeatured();
      if (b.dataset.act === 'restore' && await run(() => D.restoreFeatured(b.dataset.key), 'Restored')) vFeatured();
      if (b.dataset.act === 'add') {
        const places = (await D.places()).filter(p => !p.hidden && p.verified);
        const byTown = {}; places.forEach(p => (byTown[p.town] = byTown[p.town] || []).push(p));
        modal('<form id="ff" novalidate><h3>Feature a spot</h3><label>Place<select class="ad-in" id="gN"><option value="">Choose a place</option>' +
          Object.keys(byTown).sort().map(t => '<optgroup label="' + esc(t) + '">' + byTown[t].sort((x, y) => x.name.localeCompare(y.name)).map(p => '<option value="' + esc(p.name) + '">' + esc(p.name) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
          '<label>Categories<input class="ad-in" id="gC" autocomplete="off"></label><p id="gE" class="ad-err" style="color:#DC2626"></p><div class="ad-mbtns"><button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn" type="submit">Feature</button></div></form>',
          (el, close) => {
            const sel = el.querySelector('#gN'), cin = el.querySelector('#gC');
            sel.addEventListener('change', () => { const p = places.find(x => x.name === sel.value); if (p && !cin.value.trim()) cin.value = p.kind; el.querySelector('#gE').textContent = ''; });
            el.querySelector('#ff').addEventListener('submit', async ev => {
              ev.preventDefault(); const p = places.find(x => x.name === sel.value);
              if (!p) return (el.querySelector('#gE').textContent = 'Choose a place.');
              const cats = cin.value.split(',').map(s => s.trim()).filter(Boolean);
              try { await D.addFeatured({ name: p.name, town: p.town, categories: cats.length ? cats : [p.kind], image: null, lat: p.lat, lon: p.lon }); done('Featured'); close(); vFeatured(); }
              catch (ex) { el.querySelector('#gE').textContent = ex.message || String(ex); }
            });
          });
      }
    };
  }

  // ======================================================================= Users
  async function vUsers() {
    const us = await D.users(); let q = '';
    const acts = u => u.username === user ? '' : (u.role === 'admin' ? '<button class="ad-btn sm sec" data-act="unadmin" data-u="' + esc(u.username) + '" type="button">Remove admin</button>'
      : '<button class="ad-btn sm sec" data-act="role" data-u="' + esc(u.username) + '" type="button">Make admin</button><button class="ad-btn sm red" data-act="del" data-u="' + esc(u.username) + '" type="button">Delete</button>');
    const draw = () => {
      const f = us.filter(u => !q || lc(u.username + ' ' + (u.email || '')).includes(q));
      $('uBody').innerHTML = f.map(u => '<tr><td><b>' + esc(u.username) + '</b>' + (u.username === user ? ' ' + chip('You', 'info') : '') + '<br><small class="muted">' + esc(u.email || '') + '</small></td><td>' + (u.no ? String(u.no).padStart(4, '0') : '-') + '</td><td>' +
        (u.role === 'admin' ? chip('Admin', 'ok') : chip('User')) + (u.confirmed ? '' : ' ' + chip('Not confirmed', 'warn')) + '</td><td>' + (u.created ? when(u.created) : '-') + '</td><td>' + (u.last_seen ? when(u.last_seen) : '-') + '</td><td>' + u.diary + ' / ' + u.photos + '</td><td class="act">' + acts(u) + '</td></tr>').join('') || '<tr><td colspan="7" class="empty">No accounts.</td></tr>';
    };
    view().innerHTML = '<div class="ad-bar"><input id="uq" class="ad-in grow" type="search" placeholder="Search username or email" aria-label="Search accounts" autocomplete="off"><span class="muted">' + us.length + ' account' + (us.length === 1 ? '' : 's') + '</span></div>' +
      '<div class="ad-tw"><table class="ad-t"><thead><tr><th>Account</th><th>ID</th><th>Role</th><th>Joined</th><th>Last active</th><th>Diary / photos</th><th></th></tr></thead><tbody id="uBody"></tbody></table></div>';
    draw(); $('uq').addEventListener('input', e => { q = lc(e.target.value.trim()); draw(); });
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const u = b.dataset.u;
      if (b.dataset.act === 'role' && await confirmType('Make this user an admin?', '"' + u + '" will be able to change the website, see every account and delete accounts, posts and photos. Only do this for someone you fully trust.', u, 'Make admin') && await run(() => D.makeAdmin(u), 'Now an admin')) vUsers();
      if (b.dataset.act === 'unadmin' && await ask('Remove admin access?', '"' + u + '" goes back to a normal account.', 'Remove admin') && await run(() => D.removeAdmin(u), 'Admin access removed')) vUsers();
      if (b.dataset.act === 'del' && await confirmType('Delete account?', 'Deletes "' + u + '" with the diary, photos, posts and settings saved under that account. This cannot be undone.', u, 'Delete', true) && await run(() => D.removeUser(u), 'Account deleted')) vUsers();
    };
  }

  // ======================================================================= Feed
  let feedUrls = [];
  // Full-size viewer: every file of the post, uncropped, scrolled to the one that was tapped.
  function openMedia(p, start) {
    const urls = (p.media || []).map(m => ({ t: m.type, u: m.url }));
    modal('<div class="lb-h"><b>' + esc(p.author || 'Guest') + '</b><button class="ad-btn sm sec" type="button" data-close>Close</button></div><div class="lb">' + urls.map((x, i) => '<figure id="lb' + i + '">' + (x.t === 'video' ? '<video src="' + x.u + '" controls playsinline preload="metadata"></video>' : '<img src="' + x.u + '" alt="">') + '</figure>').join('') + '</div>' + (p.text ? '<p class="sub" style="margin:10px 0 0">' + esc(p.text) + '</p>' : ''),
      (el, close) => { el.firstChild.classList.add('wide'); const done = () => {}; el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', done)); el.addEventListener('mousedown', e => { if (e.target === el) done(); });
        const t = el.querySelector('#lb' + start); if (t) setTimeout(() => t.scrollIntoView({ block: 'start' }), 30); });
  }
  async function vFeed() {
    feedUrls.forEach(u => URL.revokeObjectURL(u)); feedUrls = [];
    let posts = []; try { posts = await D.posts(); } catch (e) { view().innerHTML = '<p class="empty">Posts cannot be read in this browser.</p>'; return; }
    const authors = [...new Set(posts.map(p => p.author || 'Guest'))].sort(); let who = view().dataset.who || '', onlyRep = view().dataset.rep === '1', reps = {};
    try { (await D.reports()).forEach(r => (reps[r.post] = reps[r.post] || []).push(r)); } catch (e) { reps = {}; }
    const nRep = posts.filter(p => reps[p.id]).length;
    const draw = () => {
      const f = posts.filter(p => (!who || (p.author || 'Guest') === who) && (!onlyRep || reps[p.id]));
      $('fBody').innerHTML = f.map(p => {
        const all = p.media || [], urls = all.map(m => m.url), shown = Math.min(all.length, 4);
        const media = all.slice(0, shown).map((m, i) => '<button type="button" class="t" data-act="open" data-id="' + esc(p.id) + '" data-i="' + i + '" aria-label="View file ' + (i + 1) + ' of ' + all.length + '">' + (m.type === 'video' ? '<video src="' + urls[i] + '#t=0.1" muted playsinline preload="metadata"></video><span class="play">&#9654;</span>' : '<img src="' + urls[i] + '" alt="" loading="lazy">') + (i === 3 && all.length > 4 ? '<span class="more">+' + (all.length - 4) + '</span>' : '') + '</button>').join('');
        return '<article class="post">' + (media ? '<div class="m n' + shown + '">' + media + '</div>' : '') + '<div class="b"><b>' + esc(p.author || 'Guest') + '</b> <span class="muted">' + when(p.time) + '</span>' + (p.place ? '<div class="muted">' + esc(p.place) + '</div>' : '') + (reps[p.id] ? '<div style="margin-top:4px">' + chip(reps[p.id].length + ' report' + (reps[p.id].length === 1 ? '' : 's'), 'bad') + ' <span class="muted">' + esc([...new Set(reps[p.id].map(r => r.reason))].join(', ')) + '</span></div>' : '') + (p.text ? '<p>' + esc(p.text) + '</p>' : '') + '</div>' +
          '<div class="f"><span class="muted">' + (p.likes || []).length + ' like' + ((p.likes || []).length === 1 ? '' : 's') + ' &middot; ' + (p.media || []).length + ' file' + ((p.media || []).length === 1 ? '' : 's') + '</span><span>' + (reps[p.id] ? '<button class="ad-btn sm sec" data-act="dismiss" data-id="' + esc(p.id) + '" type="button">Dismiss reports</button> ' : '') + '<button class="ad-btn sm red" data-act="del" data-id="' + esc(p.id) + '" type="button">Delete</button></span></div></article>';
      }).join('') || '<p class="empty" style="grid-column:1/-1">No posts.</p>';
      $('fAll').hidden = !who;
    };
    view().innerHTML = '<div class="ad-bar"><select id="fa" class="ad-in"><option value="">All authors</option>' + authors.map(a => '<option' + (a === who ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select><select id="fr" class="ad-in"><option value="">All posts</option><option value="1"' + (onlyRep ? ' selected' : '') + '>Reported only (' + nRep + ')</option></select><span class="muted grow">' + posts.length + ' post' + (posts.length === 1 ? '' : 's') + '</span><button id="fAll" class="ad-btn sm red" data-act="delAll" type="button" hidden>Delete all by this author</button></div><div id="fBody" class="posts"></div>';
    draw(); $('fa').addEventListener('change', e => { who = e.target.value; view().dataset.who = who; draw(); });
    $('fr').addEventListener('change', e => { onlyRep = e.target.value === '1'; view().dataset.rep = e.target.value; draw(); });
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'open') { const p = posts.find(x => String(x.id) === b.dataset.id); if (p) openMedia(p, +b.dataset.i); return; }
      if (b.dataset.act === 'dismiss' && await run(() => D.dismissReports(b.dataset.id), 'Reports dismissed')) vFeed();
      if (b.dataset.act === 'del') { const rr = await askReason('Delete this post?', 'It is removed for everyone. This cannot be undone.'); if (rr && await run(() => D.deletePost(b.dataset.id, rr.reason))) { done(sent('Post deleted'), 'Deleted'); vFeed(); } }
      if (b.dataset.act === 'delAll') { const mine = posts.filter(p => (p.author || 'Guest') === who); const rr = await askReason('Delete ' + mine.length + ' posts by ' + who + '?', 'This cannot be undone.'); if (rr && await run(async () => { for (const p of mine) await D.deletePost(p.id, rr.reason, true); if (mine[0]) await D.notifyUser(mine[0].uid, 'post', mine.length + ' posts', rr.reason); })) { done(sent('Posts deleted'), 'Deleted'); view().dataset.who = ''; vFeed(); } }
    };
  }

  // ======================================================================= Fares
  async function vFares() {
    let F; try { F = await D.fares(); } catch (e) { view().innerHTML = '<p class="empty">' + esc(e.message) + '</p>'; return; }
    let table = JSON.parse(JSON.stringify(F.table));
    const ok = F.status && F.status.ok, agg = {};
    F.reports.forEach(r => { const a = agg[r.mode] || (agg[r.mode] = { n: 0, sum: 0 }); a.n++; a.sum += r.amount; });
    const drawTable = () => {
      $('frBody').innerHTML = table.map((r, i) => '<tr><td><input class="ad-in w" data-i="' + i + '" data-f="mode" value="' + esc(r.mode) + '"></td><td><input class="ad-in w" data-i="' + i + '" data-f="basis" value="' + esc(r.basis || '') + '"></td>' +
        ['min', 'max', 'baseKm', 'perKm', 'discMin'].map(f => '<td><input class="ad-in" type="number" step="0.01" min="0" data-i="' + i + '" data-f="' + f + '" value="' + (r[f] == null ? '' : r[f]) + '"></td>').join('') + '<td class="act"><button class="ad-btn sm red" data-act="rmrow" data-i="' + i + '" type="button">Remove</button></td></tr>').join('');
    };
    view().innerHTML = '<div class="ad-grid g-stats">' + stat(ok ? 'Valid' : ok === false ? 'FAILED' : '...', 'Ledger status', F.blocks + ' blocks') + stat(F.reports.length, 'Rider reports') + stat(table.length, 'Fare modes') + '</div>' +
      '<div class="ad-card" style="margin-bottom:14px"><h3>Fare table</h3>' +
      '<div class="ad-tw"><table class="ad-t" style="min-width:860px"><thead><tr><th>Mode</th><th>Basis</th><th>Min</th><th>Max</th><th>Base km</th><th>Per km</th><th>Disc. min</th><th></th></tr></thead><tbody id="frBody"></tbody></table></div>' +
      '<div class="ad-bar" style="margin:12px 0 0"><button class="ad-btn sec" data-act="addrow" type="button">' + svg('plus') + 'Add mode</button><button class="ad-btn" data-act="save" type="button">Save fare table</button></div></div>' +
      '<div class="ad-grid g-2"><div class="ad-card"><h3>Rider reports by mode</h3><p class="cap">Average fare reported (₱) for each vehicle; bar length = number of reports</p>' + (Object.keys(agg).length ? '<div class="bars">' + Object.keys(agg).map(m => '<div class="bar" style="grid-template-columns:130px 1fr 80px"><span>' + esc(m) + '</span><i style="width:' + Math.min(100, agg[m].n * 12) + '%"></i><em>' + peso(agg[m].sum / agg[m].n) + ' avg</em></div>').join('') + '</div>' : '<p class="empty">No rider reports yet.</p>') + '</div>' +
      '<div class="ad-card"><h3>Latest reports</h3>' + (F.reports.length ? '<ul style="margin:0;padding-left:18px;line-height:1.9">' + F.reports.slice(0, 8).map(r => '<li>' + esc(r.mode) + ': <b>' + peso(r.amount) + '</b> <span class="muted">' + esc(r.from) + ' to ' + esc(r.to) + ' &middot; ' + when(r.time) + '</span></li>').join('') + '</ul>' : '<p class="empty">None.</p>') + '</div></div>' +
      '<div class="ad-card" style="margin-top:14px"><h3>Review rider reports</h3><div class="ad-tw"><table class="ad-t"><thead><tr><th>Reported by</th><th>Mode</th><th>Route</th><th>Paid</th><th>When</th><th>Status</th><th></th></tr></thead><tbody id="rvBody"></tbody></table></div></div>' +
      '';
    drawTable();
    const rej = new Set(await D.rejected());
    const drawRev = () => {
      const by = {}; F.reports.forEach(r => (by[r.mode] = by[r.mode] || []).push(r.amount));
      const mid = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
      $('rvBody').innerHTML = F.reports.slice(0, 40).map(r => { const md = by[r.mode].length >= 4 ? mid(by[r.mode]) : null, odd = md != null && (r.amount > md * 3 || r.amount < md / 3), off = rej.has(r.index);
        return '<tr class="' + (off ? 'dim' : '') + '"><td><b>' + esc(r.by || 'Not available') + '</b></td><td>' + esc(r.mode) + '</td><td>' + rt(r) + '</td><td><b>' + peso(r.amount) + '</b></td><td>' + when(r.time) + '</td><td>' + (off ? chip('Rejected', 'bad') : odd ? chip('Unusual', 'warn') : chip('Counted', 'ok')) + '</td><td class="act"><button class="ad-btn sm ' + (off ? 'sec' : 'red') + '" data-act="rev" data-i="' + r.index + '" type="button">' + (off ? 'Restore' : 'Reject') + '</button></td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">No rider reports yet.</td></tr>';
    };
    drawRev();
    view().oninput = e => { const i = e.target.dataset.i, f = e.target.dataset.f; if (i == null || !f) return; const v = e.target.value; table[i][f] = (f === 'mode' || f === 'basis') ? v : (v === '' ? (f === 'discMin' ? undefined : 0) : +v); };
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'rev') { const i = +b.dataset.i, on = !rej.has(i); if (await run(() => D.setRejected(i, on), on ? 'Report rejected' : 'Report restored')) { if (on) rej.add(i); else rej.delete(i); drawRev(); } return; }
      if (b.dataset.act === 'rmrow') { table.splice(+b.dataset.i, 1); drawTable(); }
      if (b.dataset.act === 'addrow') { table.push({ mode: '', basis: 'First 4 km', min: 15, max: 15, baseKm: 4, perKm: 2 }); drawTable(); }
      if (b.dataset.act === 'save') {
        const names = new Set();
        for (const r of table) {
          if (!String(r.mode).trim()) return bad('Every row needs a mode name.');
          if (names.has(lc(r.mode))) return bad('Mode names must be different: ' + r.mode); names.add(lc(r.mode));
          if (![r.min, r.max, r.baseKm, r.perKm].every(x => isFinite(x) && x >= 0)) return bad('Check the numbers for ' + r.mode + '.');
          if (r.min > r.max) return bad('Min cannot be more than Max for ' + r.mode + '.');
        }
        if (!table.length) return bad('Keep at least one fare mode.');
        if (await ask('Save the fare table?', 'A new ledger block will be added and the site will use these rates.', 'Save') && await run(() => D.saveFares(table.map(r => { const o = Object.assign({}, r, { mode: r.mode.trim() }); if (o.discMin == null || o.discMin === '') delete o.discMin; return o; })), 'Fare table saved')) vFares();
      }
    };
  }

  // ======================================================================= Database
  async function vData() {
    const parts = [['taratol_admin_catalog', 'Spots, towns, notices, featured, achievements and Tara'], ['taratol_admin_fares', 'Fares table']];
    const sz = k => { const v = localStorage.getItem(k); return v == null ? 0 : v.length; };
    view().innerHTML = '<div class="ad-card" style="margin-bottom:14px"><h3>Backup & restore</h3>' +
      '<div class="ad-bar" style="margin:0"><button class="ad-btn" data-act="export" type="button">' + svg('down') + 'Export JSON</button><button class="ad-btn sec" data-act="import" type="button">' + svg('up') + 'Import JSON</button><input id="impFile" type="file" accept="application/json,.json" hidden></div></div>' +
      '<div class="ad-card"><h3>Website content</h3><div class="ad-tw"><table class="ad-t"><thead><tr><th>Part</th><th>Size</th></tr></thead><tbody>' + parts.map(p => '<tr><td>' + esc(p[1]) + '</td><td>' + (sz(p[0]) ? kb(sz(p[0])) : '<span class="muted">not edited</span>') + '</td></tr>').join('') + '</tbody></table></div></div>' +
      '';
    $('impFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return; let obj; try { obj = JSON.parse(await f.text()); } catch (er) { return bad('That file is not valid JSON.'); }
      if (await ask('Import this backup?', 'It replaces the website content and is published online for everyone.', 'Import') && await run(async () => { const n = await D.importAll(obj); done(n + ' parts restored', 'Imported'); }, '')) vData();
    });
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'export') await run(async () => { const o = await D.exportAll(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' })); a.download = 'taratol-website-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'Exported');
      if (b.dataset.act === 'import') $('impFile').click();
    };
  }

  // ======================================================================= Log
  const LS_ = { q: '', page: 1 };
  async function vLog() {
    const l = await D.log();
    view().innerHTML = '<form id="lForm" class="ad-bar"><input id="lq" class="ad-in grow" type="search" placeholder="Search" aria-label="Search log" value="' + esc(LS_.q) + '"><button class="ad-btn" type="submit">Search</button><span id="lCount" class="muted"></span><button class="ad-btn sm red" data-act="clear" type="button">Clear log</button></form><div class="ad-tw"><table class="ad-t"><thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Detail</th></tr></thead><tbody id="lBody"></tbody></table></div><div id="lPg"></div>';
    const draw = () => {
      const q = lc(LS_.q.trim()), f = l.filter(x => !q || lc(x.action + ' ' + x.detail + ' ' + x.by).includes(q)), pg = pageOf(f, LS_);
      $('lBody').innerHTML = pg.items.map(x => '<tr><td class="muted">' + when(x.t) + '</td><td>' + esc(x.by) + '</td><td><b>' + esc(x.action) + '</b></td><td>' + esc(x.detail) + '</td></tr>').join('') || '<tr><td colspan="4" class="empty">Nothing logged yet.</td></tr>';
      $('lCount').textContent = f.length + (f.length === 1 ? ' entry' : ' entries'); $('lPg').innerHTML = pagerHtml(LS_, pg);
    };
    draw();
    const again = () => { LS_.q = $('lq').value; LS_.page = 1; draw(); };
    $('lq').addEventListener('input', again); $('lForm').addEventListener('submit', e => { e.preventDefault(); again(); });
    view().onclick = async e => {
      const pgb = e.target.closest('[data-pg]'); if (pgb) { LS_.page += +pgb.dataset.pg; draw(); return; }
    };
  }

  // ======================================================================= Settings
  async function vSettings() {
    const s = await D.settings(), mail = window.TTAdminAuth.email();
    view().innerHTML = '<div class="ad-card" style="margin-bottom:14px"><h3>Site rules</h3><div class="sw"><div><b>Hide unverified places on the site</b></div><label><input type="checkbox" id="sHide"' + (s.hideUnverified ? ' checked' : '') + '> On</label></div></div>' +
      '<div class="ad-card" style="max-width:460px"><h3>My admin account</h3><p class="muted" style="margin-top:-6px">Signed in as <b>' + esc(user) + '</b><br>' + esc(mail) + '</p>' +
      '<div class="ad-bar" style="margin:12px 0 0"><button class="ad-btn" id="pwMail" type="button">Email me a password reset link</button></div></div>';
    $('sHide').addEventListener('change', e => run(() => D.saveSettings({ hideUnverified: e.target.checked }), e.target.checked ? 'Unverified places are now hidden' : 'Unverified places are shown again'));
    $('pwMail').addEventListener('click', async () => { const r = await TTSupa.recover(mail); (r === 'sent' ? done : bad)(r === 'sent' ? 'Reset link sent. Check your email.' : r === 'wait' ? 'Please wait a minute and try again.' : 'Could not send the email.', r === 'sent' ? 'Sent' : 'Could not send'); });
  }

  // ======================================================================= Towns
  async function vTowns() {
    const t = await D.towns();
    view().innerHTML = '<div class="ad-tw"><table class="ad-t"><thead><tr><th>Town</th><th>Description</th><th>Status</th><th></th></tr></thead><tbody>' +
      t.map(x => '<tr><td><b>' + esc(x.name) + '</b></td><td style="max-width:420px">' + esc(x.description.length > 110 ? x.description.slice(0, 110) + '...' : x.description) + '</td><td>' + (x.edited ? chip('Edited', 'info') : chip('Built-in')) + '</td><td class="act"><button class="ad-btn sm" data-act="edit" data-id="' + esc(x.id) + '" type="button">Edit</button></td></tr>').join('') + '</tbody></table></div>';
    view().onclick = e => {
      const b = e.target.closest('[data-act="edit"]'); if (!b) return;
      const x = t.find(r => r.id === b.dataset.id); if (!x) return;
      modal('<form id="tf"><h3>' + esc(x.name) + '</h3><label>Description<textarea class="ad-in" id="tD" rows="4" maxlength="1200">' + esc(x.description) + '</textarea></label>' +
        '<label>Attractions<textarea class="ad-in" id="tA" rows="2" maxlength="1200">' + esc(x.attractions) + '</textarea></label>' +
        '<label>Getting there<textarea class="ad-in" id="tT" rows="3" maxlength="1200">' + esc(x.travelInfo) + '</textarea></label><p id="tE" class="ad-err" style="color:#DC2626"></p>' +
        '<div class="ad-mbtns">' + (x.edited ? '<button class="ad-btn red" type="button" id="tR">Reset to built-in</button>' : '') + '<button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn" type="submit">Save</button></div></form>',
        (el, close) => {
          el.querySelector('#tf').addEventListener('submit', async ev => {
            ev.preventDefault();
            if (await run(() => D.saveTown(x.id, { description: el.querySelector('#tD').value, attractions: el.querySelector('#tA').value, travelInfo: el.querySelector('#tT').value }), 'Saved')) { close(); vTowns(); }
          });
          const r = el.querySelector('#tR');
          if (r) r.onclick = async () => { if (await run(() => D.resetTown(x.id), 'Reset')) { close(); vTowns(); } };
        });
    };
  }

  // ======================================================================= Spots
  const SS = { q: '', town: '', status: '', sort: 'town', page: 1 };
  async function vSpots() {
    const data = await D.spots(), rows = data.rows;
    const opt = (list, cur, all) => '<option value="">' + all + '</option>' + list.map(x => '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
    const SORTS = [['town', 'Town'], ['name', 'Name A-Z'], ['nameDesc', 'Name Z-A'], ['status', 'Hidden first']];
    const CMP = { town: (a, b) => a.town.localeCompare(b.town) || a.name.localeCompare(b.name), name: (a, b) => a.name.localeCompare(b.name), nameDesc: (a, b) => b.name.localeCompare(a.name),
      status: (a, b) => (b.hidden - a.hidden) || a.name.localeCompare(b.name) };
    view().innerHTML = '<form id="sForm" class="ad-bar"><input id="sq" class="ad-in grow" type="search" placeholder="Search" aria-label="Search spots" value="' + esc(SS.q) + '"><button class="ad-btn" type="submit">Search</button>' +
      '<select id="st" class="ad-in" aria-label="Town">' + opt(data.towns.map(t => [t.id, t.name]), SS.town, 'All towns') + '</select>' +
      '<select id="ss" class="ad-in" aria-label="Status">' + opt([['visible', 'Visible'], ['hidden', 'Hidden'], ['featured', 'Featured'], ['admin', 'Added by admin'], ['edited', 'Edited']], SS.status, 'Any status') + '</select>' +
      '<select id="so" class="ad-in" aria-label="Sort">' + sortOpts(SORTS, SS.sort) + '</select>' +
      '<span id="sCount" class="muted"></span><button class="ad-btn" data-act="add" type="button">' + svg('plus') + 'Add spot</button></form>' +
      '<div class="ad-tw"><table class="ad-t"><thead><tr><th>Name</th><th>Categories</th><th>Status</th><th></th></tr></thead><tbody id="sBody"></tbody></table></div><div id="sPg"></div>';
    const draw = () => {
      const q = lc(SS.q.trim());
      const f = rows.filter(r => (!q || lc(r.name + ' ' + r.town + ' ' + r.categories.join(' ')).includes(q)) && (!SS.town || r.townId === SS.town) &&
        (!SS.status || (SS.status === 'visible' && !r.hidden) || (SS.status === 'hidden' && r.hidden) || (SS.status === 'featured' && r.featured) || (SS.status === 'admin' && r.source === 'admin') || (SS.status === 'edited' && r.edited)))
        .sort(CMP[SS.sort] || CMP.town);
      const pg = pageOf(f, SS);
      let last = null, html = '';
      pg.items.forEach(r => {
        if (SS.sort === 'town' && r.town !== last) { last = r.town; html += '<tr class="grp"><td colspan="4">' + esc(r.town) + '</td></tr>'; }
        html += '<tr class="' + (r.hidden ? 'dim' : '') + '"><td><b>' + esc(r.name) + '</b>' + (SS.sort === 'town' ? '' : '<div class="muted">' + esc(r.town) + '</div>') + '</td><td>' + esc(r.categories.join(', ')) + '</td><td>' +
          (r.hidden ? chip('Hidden', 'bad') + ' ' : '') + (r.featured ? chip('Featured', 'warn') + ' ' : '') + (r.source === 'admin' ? chip('Added by admin', 'info') : chip('Built-in')) + (r.edited ? ' ' + chip('Edited') : '') + '</td>' +
          '<td class="act"><button class="ad-btn sm sec" data-act="edit" data-key="' + esc(r.key) + '" type="button">Edit</button>' +
          '<button class="ad-btn sm sec" data-act="hide" data-key="' + esc(r.key) + '" data-on="' + (r.hidden ? '0' : '1') + '" type="button">' + (r.hidden ? 'Show' : 'Hide') + '</button>' +
          (r.source === 'admin' ? '<button class="ad-btn sm red" data-act="del" data-key="' + esc(r.key) + '" type="button">Delete</button>' : '') + '</td></tr>';
      });
      $('sBody').innerHTML = html || '<tr><td colspan="4" class="empty">No spots match.</td></tr>';
      $('sCount').textContent = f.length + (f.length === 1 ? ' spot' : ' spots'); $('sPg').innerHTML = pagerHtml(SS, pg);
    };
    draw();
    const again = () => { SS.q = $('sq').value; SS.town = $('st').value; SS.status = $('ss').value; SS.sort = $('so').value; SS.page = 1; draw(); };
    $('sq').addEventListener('input', again); ['st', 'ss', 'so'].forEach(i => $(i).addEventListener('change', again)); $('sForm').addEventListener('submit', e => { e.preventDefault(); again(); });
    view().onclick = async e => {
      const pgb = e.target.closest('[data-pg]'); if (pgb) { SS.page += +pgb.dataset.pg; draw(); return $('sBody').scrollIntoView({ block: 'nearest' }); }
      const b = e.target.closest('[data-act]'); if (!b) return; const key = b.dataset.key, r = rows.find(x => x.key === key);
      if (b.dataset.act === 'add') return spotForm(null, data);
      if (b.dataset.act === 'edit' && r) return spotForm(r, data);
      if (b.dataset.act === 'hide' && await run(() => D.setSpotHidden(key, b.dataset.on === '1'), b.dataset.on === '1' ? 'Hidden from the site' : 'Visible again')) vSpots();
      if (b.dataset.act === 'del' && await ask('Delete this spot?', '"' + key + '" will be removed for good.', 'Delete', true) && await run(() => D.removeSpot(key), 'Deleted')) vSpots();
    };
  }
  function spotForm(r, data) {
    const isNew = !r, isAdmin = !!r && r.source === 'admin', locked = !isNew && !isAdmin, cur = r || { categories: [] };
    const known = data.categories, other = cur.categories.filter(c => !known.includes(c)).join(', ');
    const inp = (id, label, val, max) => '<label>' + label + '<input class="ad-in" id="' + id + '" maxlength="' + max + '" autocomplete="off" value="' + esc(val || '') + '"></label>';
    modal('<form id="sf" novalidate><h3>' + (isNew ? 'Add spot' : 'Edit spot') + '</h3>' +
      '<label>Name<input class="ad-in" id="sN" maxlength="60" autocomplete="off" value="' + esc(cur.name || '') + '"' + (locked ? ' disabled' : '') + '></label>' +
      '<label>Town<select class="ad-in" id="sT"' + (locked ? ' disabled' : '') + '>' + (isNew ? '<option value="">Choose a town</option>' : '') + data.towns.map(t => '<option value="' + esc(t.id) + '"' + (cur.townId === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select></label>' +
      '<fieldset class="ad-pick" id="sC"><legend>Categories</legend><div class="row">' + known.map(c => '<label class="pk' + (cur.categories.includes(c) ? ' on' : '') + '"><input type="checkbox" value="' + esc(c) + '"' + (cur.categories.includes(c) ? ' checked' : '') + '>' + esc(c) + '</label>').join('') + '</div></fieldset>' +
      inp('sO', 'Other categories', other, 80) +
      '<label>About<textarea class="ad-in" id="sA" rows="4" maxlength="1500">' + esc(cur.about || '') + '</textarea></label>' +
      '<label>History<textarea class="ad-in" id="sH" rows="5" maxlength="2500">' + esc(cur.culture || '') + '</textarea></label>' +
      '<label>Image<select class="ad-in" id="sI"><option value="">None</option>' + data.images.map(i => '<option value="' + esc(i.key) + '"' + (cur.image === i.key ? ' selected' : '') + '>' + esc(i.label) + '</option>').join('') + '</select></label>' +
      '<label>Or upload a photo<input class="ad-in" type="file" id="sU" accept="image/jpeg,image/png,image/webp"></label>' +
      '<div id="sUp" style="margin:-4px 0 10px"></div>' +
      '<div class="two">' + inp('sTT', 'Travel time', cur.travelTime, 60) + inp('sTR', 'Transit', cur.transit, 60) + inp('sFE', 'Entry fee', cur.fee, 60) + inp('sSG', 'Signal', cur.signal, 60) + inp('sHR', 'Opening hours', cur.hours, 60) + inp('sBT', 'Best time to visit', cur.best, 60) + inp('sSF', 'Safety tips (separate with semicolons)', cur.safety, 600) + '</div>' +
      '<label class="ck"><input type="checkbox" id="sF"' + (cur.featured ? ' checked' : '') + '> Featured</label>' +
      '<label>Coordinates<input class="ad-in" id="sL" autocomplete="off" value="' + (cur.lat != null && cur.lon != null ? esc(cur.lat.toFixed(5) + ', ' + cur.lon.toFixed(5)) : '') + '"></label><div id="pickMap"></div>' +
      '<p id="sE" class="ad-err" role="alert" style="color:#DC2626"></p>' +
      '<div class="ad-mbtns">' + (r && r.source === 'base' && r.edited ? '<button class="ad-btn red" type="button" id="sR">Reset to built-in</button>' : '') + '<button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn" type="submit" id="sS">Save</button></div></form>',
      (el, close) => {
        el.firstChild.classList.add('mid');
        const q = s => el.querySelector(s), err = m => { q('#sE').textContent = m; };
        if (window.L) initPicker(q('#pickMap'), q('#sL')); else q('#pickMap').remove();
        // Photo upload: shrink it first, keep it as a small data URL inside the spot (published with the website content).
        let upImg = /^data:image\//.test(cur.image || '') ? cur.image : '';
        const showUp = () => { q('#sUp').innerHTML = upImg ? '<img src="' + upImg + '" alt="" style="width:100%;max-width:240px;aspect-ratio:4/3;object-fit:cover;border-radius:12px;display:block"><button class="ad-btn sec sm" type="button" id="sUx" style="margin-top:6px">Remove uploaded photo</button>' : ''; const x = q('#sUx'); if (x) x.onclick = () => { upImg = ''; q('#sU').value = ''; showUp(); }; };
        showUp();
        q('#sI').addEventListener('change', () => { if (q('#sI').value) { upImg = ''; showUp(); } });
        q('#sU').addEventListener('change', async () => {
          const f = q('#sU').files && q('#sU').files[0]; if (!f) return; err('');
          try {
            const small = window.TTCompress ? await window.TTCompress.image(f, { targetKB: 90, max: 960 }) : f;
            const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('read')); r.readAsDataURL(small); });
            if (String(url).length > 220000) { q('#sU').value = ''; return err('That photo is too big even after shrinking. Pick a smaller one.'); }
            upImg = String(url); q('#sI').value = ''; showUp();
          } catch (ex) { q('#sU').value = ''; err('Could not read that photo.'); }
        });
        q('#sC').addEventListener('change', ev => { const l = ev.target.closest('label.pk'); if (l) l.classList.toggle('on', ev.target.checked); });
        const save = async fn => { const btn = q('#sS'); btn.disabled = true; try { await fn(); close(); vSpots(); } catch (ex) { err(ex && ex.message ? ex.message : String(ex)); btn.disabled = false; } };
        const rs = q('#sR'); if (rs) rs.onclick = () => { if (!q('#sS').disabled) save(async () => { await D.resetSpot(r.key); done('Reset'); }); };
        q('#sf').addEventListener('submit', ev => {
          ev.preventDefault(); err(''); if (q('#sS').disabled) return;
          const was = cur.categories.map(lc), cats = [...el.querySelectorAll('#sC input:checked')].map(i => i.value).concat(q('#sO').value.split(','));
          cats.sort((x, y) => { const i = was.indexOf(lc(x.trim())), j = was.indexOf(lc(y.trim())); return (i < 0 ? 1e3 : i) - (j < 0 ? 1e3 : j); });   // keep the order the spot already had
          const ct = q('#sL').value.trim(), c = ct ? parseCoords(ct) : null;
          if (ct && !c) return err('Coordinates not recognised.');
          if (c && c.bad) return err('Those numbers are outside Camarines Norte.');
          const p = { name: q('#sN').value, townId: q('#sT').value, categories: cats, about: q('#sA').value, culture: q('#sH').value, image: upImg || q('#sI').value,
            travelTime: q('#sTT').value, transit: q('#sTR').value, fee: q('#sFE').value, signal: q('#sSG').value, hours: q('#sHR').value, best: q('#sBT').value, safety: q('#sSF').value, lat: c ? c.lat : null, lon: c ? c.lon : null, featured: q('#sF').checked };
          save(async () => { if (isNew) await D.addSpot(p); else await D.editSpot(r.key, p); done(isNew ? 'Spot added' : 'Saved', 'Saved'); });
        });
      });
  }

  // ======================================================================= Photos & albums
  let mediaUrls = [], mediaTok = 0;
  async function vMedia() {
    mediaUrls.forEach(u => URL.revokeObjectURL(u)); mediaUrls = [];
    let rows = []; try { rows = await D.media(); } catch (e) { view().innerHTML = '<p class="empty">Photos cannot be read in this browser.</p>'; return; }
    const owners = [...new Set(rows.map(r => r.owner))].sort(); let who = view().dataset.mwho || '';
    const draw = async () => {
      const my = ++mediaTok; mediaUrls.forEach(u => URL.revokeObjectURL(u)); mediaUrls = [];
      const f = rows.filter(r => !who || r.owner === who), cards = [];
      for (const r of f) {
        const th = await D.photoUrls(r.ids.slice(0, 4)); if (my !== mediaTok) { th.forEach(x => URL.revokeObjectURL(x.url)); return; }
        th.forEach(x => mediaUrls.push(x.url));
        cards.push('<article class="post">' + (th.length ? '<div class="m n' + th.length + '">' + th.map(x => '<button type="button" class="t" data-act="view" data-k="' + rows.indexOf(r) + '" aria-label="View photos"><img src="' + x.url + '" alt=""></button>').join('') + '</div>' : '') +
          '<div class="b"><b>' + esc(r.name) + '</b> <span class="muted">' + esc(r.owner) + '</span><div class="muted">' + r.ids.length + ' photo' + (r.ids.length === 1 ? '' : 's') + '</div></div>' +
          '<div class="f"><span></span><span><button class="ad-btn sm sec" data-act="view" data-k="' + rows.indexOf(r) + '" type="button">View</button> <button class="ad-btn sm red" data-act="delAlbum" data-k="' + rows.indexOf(r) + '" type="button">Delete album</button></span></div></article>');
      }
      $('mBody').innerHTML = cards.join('') || '<p class="empty" style="grid-column:1/-1">No albums.</p>';
    };
    view().innerHTML = '<div class="ad-bar"><select id="mw" class="ad-in"><option value="">All accounts</option>' + owners.map(o => '<option' + (o === who ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select><span class="muted grow">' + rows.length + ' album' + (rows.length === 1 ? '' : 's') + '</span></div><div id="mBody" class="posts"></div>';
    draw(); $('mw').addEventListener('change', e => { who = e.target.value; view().dataset.mwho = who; draw(); });
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const r = rows[+b.dataset.k]; if (!r) return;
      if (b.dataset.act === 'delAlbum') {
        const hd = D.hasDiary(r.owner, r.name), rr = await askReason('Delete this album?', '"' + r.name + '" by ' + r.owner + ' and its ' + r.ids.length + ' photo' + (r.ids.length === 1 ? '' : 's') + ' will be removed. This cannot be undone.', { diary: hd });
        if (rr && await run(() => D.deleteAlbum(r.owner, r.name, rr.reason, rr.diary))) { done(sent(rr.diary ? 'Diary entry deleted' : 'Album deleted'), 'Deleted'); vMedia(); }
        return;
      }
      if (b.dataset.act === 'view') {
        const ph = await D.photoUrls(r.ids), urls = ph.map(x => x.url);
        modal('<div class="lb-h"><b>' + esc(r.name) + ' <span class="muted">' + esc(r.owner) + '</span></b><button class="ad-btn sm sec" type="button" data-close>Close</button></div><div class="lb">' +
          (ph.map(x => '<figure data-f="' + esc(x.id) + '"><img src="' + x.url + '" alt=""><div class="lb-h" style="margin:0;padding:8px 10px;background:#fff"><span class="muted">Photo</span><button class="ad-btn sm red" data-pdel="' + esc(x.id) + '" type="button">Delete photo</button></div></figure>').join('') || '<p class="empty">The photo files for this album are missing.</p>') + '</div>',
          (el, close) => {
            el.firstChild.classList.add('wide');
            const done = () => urls.forEach(u => URL.revokeObjectURL(u));
            el.querySelectorAll('[data-close]').forEach(x => x.addEventListener('click', done)); el.addEventListener('mousedown', ev => { if (ev.target === el) done(); });
            el.addEventListener('click', async ev => {
              const d = ev.target.closest('[data-pdel]'); if (!d) return;
              const rr = await askReason('Delete this photo?', 'It is removed from the album and from the account. This cannot be undone.');
              if (rr && await run(() => D.deletePhoto(d.dataset.pdel, rr.reason))) {
                done(sent('Photo deleted'), 'Deleted');
                const fig = el.querySelector('figure[data-f="' + d.dataset.pdel + '"]'); if (fig) fig.remove();
                r.ids = r.ids.filter(i => i !== d.dataset.pdel);
                if (!r.ids.length) { done(); close(); vMedia(); } else draw();
              }
            });
          });
      }
    };
  }


  // ======================================================================= Notifications (everything the bell lists, without the cap)
  async function vAlerts() {
    const b = await D.bell(true);
    const AC = { post: [IC.feed, 'New post', 'feed'], diary: [BI.bell, 'Diary entry', 'media'], photo: [IC.photo || IC.feed, 'Photos', 'media'], fare: [IC.fare, 'Fare report', 'fares'], deletion: [BI.flag, 'Deletion request', 'online'] };
    const ago = t => { const m = Math.round((Date.now() - new Date(t).getTime()) / 60000); if (!isFinite(m)) return ''; if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; return Math.round(h / 24) + ' d ago'; };
    const row = (ic, cls, title, text, go, when) => '<button class="bi" type="button" data-go="' + go + '"><span class="ic ' + cls + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic + '</svg></span><span class="tx"><b>' + esc(title) + '</b><span class="t">' + esc(text) + '</span></span>' + (when ? '<span class="when">' + esc(when) + '</span>' : '') + '</button>';
    const needs = [];
    if (b.defaultPw) needs.push(row(BI.key, 'bad', 'Change the default password', 'This admin account still uses the password it shipped with.', 'settings'));
    if (b.reports) needs.push(row(BI.flag, 'warn', b.reports + ' reported post' + (b.reports === 1 ? '' : 's'), 'Review them in Feed moderation.', 'feed'));
    if (b.newUsers.length) needs.push(row(BI.users, '', b.newUsers.length + ' user' + (b.newUsers.length === 1 ? '' : 's') + ' joined', b.newUsers.slice(0, 8).join(', ') + (b.newUsers.length > 8 ? ' and more' : ''), 'users'));
    const act = (b.activity || []).map(a => { const c = AC[a.kind] || AC.post; return row(c[0] || BI.bell, a.kind === 'deletion' ? 'warn' : '', c[1] + ' by ' + a.who, a.text, c[2], ago(a.at || a.time || a.created_at)); });
    view().innerHTML = '<div class="ad-alerts">' +
      '<div class="ad-card"><h3>Needs your attention</h3>' + (needs.join('') || '<p class="empty">Nothing needs your attention.</p>') + '</div>' +
      '<div class="ad-card"><h3>Recent user activity <span class="muted">' + act.length + '</span></h3>' + (act.join('') || '<p class="empty">' + (b.activityError ? 'User activity could not be loaded. Run supabase-notices-update.sql once in the Supabase SQL editor, then reopen this screen.' : 'No user activity yet.') + '</p>') + '</div>' +
      '<div class="ad-card"><h3>Notices shown to travelers</h3><p class="muted" style="margin:0 0 10px">These are the announcements shown on the Transparency page. ' + (b.liveCount ? b.liveCount + ' live right now.' : 'None yet.') + ' They are not the same as the notifications above.</p><button class="ad-btn sec sm" type="button" data-go="notices">Manage traveler notices</button></div>' +
      '</div>';
  }

  // ======================================================================= Notices
  const LV = { info: ['Info', 'info'], warn: ['Warning', 'warn'], alert: ['Urgent', 'bad'] };
  async function vNotices() {
    const l = await D.notices();
    view().innerHTML = '<div class="ad-bar"><span class="muted grow">' + l.length + ' notice' + (l.length === 1 ? '' : 's') + '</span><button class="ad-btn" data-act="add" type="button">' + svg('plus') + 'New notice</button></div>' +
      '<div class="ad-tw"><table class="ad-t"><thead><tr><th>Notice</th><th>Level</th><th>Shown</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>' +
      (l.map(n => '<tr class="' + (n.active === false ? 'dim' : '') + '"><td style="max-width:360px"><b>' + esc(n.title) + '</b><div class="muted">' + esc(n.text.length > 90 ? n.text.slice(0, 90) + '...' : n.text) + '</div></td><td>' + chip(LV[n.level][0], LV[n.level][1]) + '</td><td>' + (n.feed ? chip('Feed + alert', 'info') + ' ' : '') + (n.banner ? chip('Banner', 'info') + ' ' : '') + chip('Transparencies') + '</td><td>' + (n.active === false ? chip('Hidden') : chip('Live', 'ok')) + '</td><td>' + when(n.time) + '</td>' +
        '<td class="act"><button class="ad-btn sm" data-act="edit" data-id="' + esc(n.id) + '" type="button">Edit</button> <button class="ad-btn sm sec" data-act="tog" data-id="' + esc(n.id) + '" type="button">' + (n.active === false ? 'Show' : 'Hide') + '</button> <button class="ad-btn sm red" data-act="rm" data-id="' + esc(n.id) + '" type="button">Delete</button></td></tr>').join('') || '<tr><td colspan="6" class="empty">No notices.</td></tr>') + '</tbody></table></div>';
    const form = n => modal('<form id="nf"><h3>' + (n ? 'Edit notice' : 'New notice') + '</h3><label>Title<input class="ad-in" id="nT" maxlength="80" value="' + esc(n ? n.title : '') + '"></label>' +
      '<label>Text<textarea class="ad-in" id="nX" rows="4" maxlength="400">' + esc(n ? n.text : '') + '</textarea></label>' +
      '<label>Level<select class="ad-in" id="nL">' + Object.keys(LV).map(k => '<option value="' + k + '"' + ((n ? n.level : 'info') === k ? ' selected' : '') + '>' + LV[k][0] + '</option>').join('') + '</select></label>' +
      '<label style="display:flex;align-items:flex-start;gap:8px;margin-top:10px"><input type="checkbox" id="nF"' + (!n || n.feed ? ' checked' : '') + '><span><b>Post in the Feed</b> (recommended)<br><span class="muted">Shows at the top of everyone\'s Feed and sends every user a notification that an admin posted a notice.</span></span></label>' +
      '<label style="display:flex;align-items:flex-start;gap:8px;margin-top:10px"><input type="checkbox" id="nB"' + (n && n.banner ? ' checked' : '') + '><span><b>Also show a banner on every page</b><br><span class="muted">For urgent news only. Users can switch banners off in their Settings.</span></span></label>' +
      '<label style="display:flex;align-items:center;gap:8px;margin-top:6px"><input type="checkbox" id="nA"' + (!n || n.active !== false ? ' checked' : '') + '> Live</label>' +
      '<div class="ad-mbtns"><button class="ad-btn sec" type="button" data-close>Cancel</button><button class="ad-btn" type="submit">Save</button></div></form>',
      (el, close) => el.querySelector('#nf').addEventListener('submit', async ev => {
        ev.preventDefault();
        if (await run(() => D.saveNotice({ id: n ? n.id : null, title: el.querySelector('#nT').value, text: el.querySelector('#nX').value, level: el.querySelector('#nL').value, banner: el.querySelector('#nB').checked, feed: el.querySelector('#nF').checked, active: el.querySelector('#nA').checked }), 'Notice saved. ' + (el.querySelector('#nA').checked ? (el.querySelector('#nF').checked ? 'It is now in everyone\'s Feed and notifications.' : 'It is live.') : 'It is saved but hidden.'))) { close(); vNotices(); }
      }));
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const n = l.find(x => x.id === b.dataset.id);
      if (b.dataset.act === 'add') return form(null);
      if (!n) return;
      if (b.dataset.act === 'edit') return form(n);
      if (b.dataset.act === 'tog' && await run(() => D.setNoticeActive(n.id, n.active === false), n.active === false ? 'Notice is live' : 'Notice hidden')) vNotices();
      if (b.dataset.act === 'rm' && await ask('Delete this notice?', 'It disappears from every page. This cannot be undone.', 'Delete', true) && await run(() => D.removeNotice(n.id), 'Deleted')) vNotices();
    };
  }

  // ======================================================================= Achievements
  const ACH = { diary: ['Diary Keeper', 'Diary entries', [1, 5, 10, 25]], photos: ['Photo Archivist', 'Photos', [20, 50, 100, 250]], albums: ['Album Builder', 'Albums with photos', [1, 3, 5, 10]], popular: ['Popular Traveler', 'Reacts on one single post', [5, 10, 15, 20]], sharer: ['Trip Sharer', 'Feed posts shared', [1, 5, 10, 25]], planner: ['Route Planner', 'Stops in the Trip Planner', [3, 6, 10, 15]] };
  async function vAchievements() {
    const a = await D.achievements(), keys = Object.keys(ACH);
    view().innerHTML = '<div class="ad-card"><div class="ad-tw"><table class="ad-t"><thead><tr><th>Track</th><th>Bronze</th><th>Silver</th><th>Gold</th><th>Diamond</th><th>Shown</th></tr></thead><tbody>' +
      keys.map(k => '<tr><td><b>' + ACH[k][0] + '</b><div class="muted">' + ACH[k][1] + '</div></td>' + (a[k] || ACH[k][2]).map((n, i) => '<td><input class="ad-in" type="number" min="1" max="100000" step="1" data-k="' + k + '" data-i="' + i + '" value="' + n + '"></td>').join('') + '<td><label><input type="checkbox" data-on="' + k + '"' + (a.off.indexOf(k) < 0 ? ' checked' : '') + '> On</label></td></tr>').join('') +
      '</tbody></table></div><div class="ad-bar" style="margin:12px 0 0"><button class="ad-btn sec" data-act="reset" type="button">Back to defaults</button><button class="ad-btn" data-act="save" type="button">Save</button></div></div>';
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'reset' && await ask('Back to defaults?', 'All tracks return to their built-in numbers and are shown again.', 'Reset') && await run(() => D.saveAchievements({ off: [] }), 'Defaults restored')) vAchievements();
      if (b.dataset.act === 'save') {
        const out = { off: keys.filter(k => !view().querySelector('[data-on="' + k + '"]').checked) };
        keys.forEach(k => { const v = [0, 1, 2, 3].map(i => { const s = view().querySelector('input[data-k="' + k + '"][data-i="' + i + '"]').value.trim(); return s === '' ? NaN : +s; }); if (v.join() !== ACH[k][2].join()) out[k] = v; });
        if (await run(() => D.saveAchievements(out), 'Saved')) vAchievements();
      }
    };
  }

  // ======================================================================= Tara AI
  async function vTara() {
    const t = await D.tara(), ans = t.answers.map(a => ({ keys: a.keys.slice(), answer: a.answer }));
    const drawAns = () => { $('tAns').innerHTML = ans.map((a, i) => '<div class="ad-card" style="margin-bottom:10px"><label class="muted">Trigger words<input class="ad-in" style="display:block;width:100%" data-ak="' + i + '" value="' + esc(a.keys.join(', ')) + '"></label>' +
      '<label class="muted" style="display:block;margin-top:8px">Answer<textarea class="ad-in" style="display:block;width:100%" rows="3" maxlength="600" data-aa="' + i + '">' + esc(a.answer) + '</textarea></label>' +
      '<div class="ad-bar" style="margin:8px 0 0"><button class="ad-btn sm red" data-act="rm" data-i="' + i + '" type="button">Remove</button></div></div>').join(''); };
    view().innerHTML = '<div class="ad-card" style="margin-bottom:14px"><div class="sw"><div><b>Tara AI</b></div><label><input type="checkbox" id="tOn"' + (t.enabled ? ' checked' : '') + '> On</label></div></div>' +
      '<div class="ad-card" style="margin-bottom:14px"><h3>Blocked topics</h3><textarea class="ad-in" id="tBl" rows="4" style="width:100%" aria-label="Blocked words">' + esc(t.blocked.join('\n')) + '</textarea></div>' +
      '<div class="ad-card" style="margin-bottom:14px"><h3>Custom answers</h3><div id="tAns"></div><button class="ad-btn sec" data-act="add" type="button">' + svg('plus') + 'Add answer</button></div>' +
      '<div class="ad-bar"><button class="ad-btn" data-act="save" type="button">Save</button></div>';
    drawAns();
    view().oninput = e => { const d = e.target.dataset; if (d.ak != null) ans[+d.ak].keys = e.target.value.split(','); if (d.aa != null) ans[+d.aa].answer = e.target.value; };
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'add') { ans.push({ keys: [], answer: '' }); drawAns(); }
      if (b.dataset.act === 'rm') { ans.splice(+b.dataset.i, 1); drawAns(); }
      if (b.dataset.act === 'save') await run(() => D.saveTara({ enabled: $('tOn').checked, blocked: $('tBl').value.split('\n'), answers: ans }), 'Saved');
    };
  }

  // ======================================================================= Dashboard remote
  // Live clock, database status (online / paused / error + speed), wake & keep-awake, and live counters of what is stored online.
  // Free Supabase projects pause after about a week with no activity: this page's checks count as activity while it is open.
  const RMK = 'taratol_admin_keepawake';
  let rmTimers = [];
  const rmStop = () => { rmTimers.forEach(clearInterval); rmTimers = []; };
  const purgePhotos = uid => window.TTAdminOnline.purgeFiles(uid);   // photos and feed files of one account
  function paintRemote(my) {
    rmStop();
    if (tab !== 'dashboard' || my !== token || !window.TTSupa) return;
    const keep = localStorage.getItem(RMK) !== '0', ref = TTSupa.ref, el = id => document.getElementById(id);
    view().insertAdjacentHTML('afterbegin',
      '<div class="ad-card" id="rm" style="margin-bottom:14px"><div class="rm-top"><div><div id="rmClock" class="rm-clock">--:--:--</div><div id="rmDate" class="muted"></div></div>' +
      '<div class="rm-db"><span id="rmDot" class="rm-dot"></span><div><b id="rmState">Checking the database...</b><div id="rmDetail" class="muted"></div></div></div></div>' +
      '<div class="rm-btns"><button class="ad-btn sm" id="rmPing" type="button">Wake / ping now</button><button class="ad-btn sm sec" id="rmLive" type="button">Refresh live data</button>' +
      '<label class="rm-keep"><input id="rmKeep" type="checkbox"' + (keep ? ' checked' : '') + '> Keep awake (checks every 20 s while this page is open)</label></div>' +
      '<div id="rmStats" class="rm-stats" aria-live="polite"></div><p id="rmSite" class="sub" style="margin:8px 0 0"></p><p id="rmHelp" class="sub" style="margin:4px 0 0"></p></div>');
    const tick = () => {
      if (!el('rmClock')) { rmStop(); return; }                                   // left the dashboard: stop everything
      const d = new Date(), tz = { timeZone: 'Asia/Manila' };
      el('rmClock').textContent = d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, ...tz });
      el('rmDate').textContent = d.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', ...tz }) + ' (Philippine time)';
    };
    const setDb = (cls, state, detail, help) => { if (!el('rmDot')) return; el('rmDot').className = 'rm-dot ' + cls; el('rmState').textContent = state; el('rmDetail').textContent = detail || ''; el('rmHelp').innerHTML = help || ''; };
    const stamp = () => new Date().toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZone: 'Asia/Manila' });
    const ping = async (tries) => {
      let r;
      for (let i = 1; i <= tries; i++) {
        if (tries > 1) setDb('warn', 'Waking the database... (' + i + '/' + tries + ')', '');
        r = await TTSupa.ping(); if (r.ok || r.status === 404) break;
        if (i < tries) await new Promise(res => setTimeout(res, 4000));
      }
      if (!el('rmDot')) return;
      if (r.ok) setDb('ok', 'Database online', r.ms + ' ms \u00b7 checked ' + stamp(), '');
      else if (r.status === 404) setDb('warn', 'Reachable, but the tables are missing', 'Run supabase-setup.sql in the Supabase SQL Editor. \u00b7 checked ' + stamp(), '');
      else if (r.status >= 500) setDb('bad', 'Database error (' + r.status + ')', 'checked ' + stamp(), 'Open the <a href="https://supabase.com/dashboard/project/' + esc(ref) + '" target="_blank" rel="noopener">Supabase dashboard</a> and look at the project status.');
      else setDb('bad', 'Not responding', 'checked ' + stamp(), 'A free project that was idle for about a week gets paused. Open the <a href="https://supabase.com/dashboard/project/' + esc(ref) + '" target="_blank" rel="noopener">Supabase dashboard</a> and tap <b>Restore project</b>, then press Wake / ping again. (Also check this device\u2019s internet.)');
    };
    const siteLine = () => {
      if (!el('rmSite') || !window.TTSite) return; const i = TTSite.info();
      el('rmSite').textContent = !sbTok() ? 'Website edits: sign in again to publish them.' : (i.state === 'error' || i.state === 'offline') ? 'Website edits: ' + i.msg : i.pending ? 'Website edits: waiting to publish...' : 'Website edits: published online';
    };
    if (window.TTSite) TTSite.onStatus(siteLine);
    const tile = (n, label) => '<div class="rm-stat"><b>' + n + '</b><span>' + label + '</span></div>';
    const stats = async () => {
      if (!el('rmStats')) return;
      if (!sbTok()) { el('rmStats').innerHTML = '<p class="sub" style="grid-column:1/-1;margin:0">Connect to the online database for live counters: <button class="ad-btn sm sec" type="button" data-go="online">Open Online accounts</button></p>'; return; }
      try {
        const x = await sbRpc('admin_sync_stats'); if (!el('rmStats')) return;
        el('rmStats').innerHTML = tile(x.accounts, 'online accounts') + tile(x.active_24h, 'active in 24 h') + tile(x.diary_entries, 'diary entries') + tile(x.photos + ' \u00b7 ' + kb(x.photo_bytes), 'photos') + tile(x.docs, 'albums / settings docs') + tile(x.last_write ? when(x.last_write) : '-', 'last data change');
      } catch (e) { if (el('rmStats')) el('rmStats').innerHTML = '<p class="sub" style="grid-column:1/-1;margin:0">' + esc(/fetch|abort|network/i.test(e.message) ? 'Live counters unavailable: the database cannot be reached right now.' : e.message) + '</p>'; }
    };
    tick(); siteLine(); rmTimers.push(setInterval(tick, 1000)); rmTimers.push(setInterval(siteLine, 5000));
    ping(1); stats();
    if (keep) { rmTimers.push(setInterval(() => ping(1), 20000)); rmTimers.push(setInterval(stats, 10000)); }
    el('rmPing').onclick = () => ping(3);
    el('rmLive').onclick = () => { ping(1); stats(); };
    el('rmKeep').onchange = e => { localStorage.setItem(RMK, e.target.checked ? '1' : '0'); rmStop(); el('rm').remove(); paintRemote(my); };
  }

  // ======================================================================= Online accounts (Supabase)
  // Capacity warning, account-deletion requests (approve / decline) and inactive accounts. Needs the online admin sign-in below.
  let capAt = 0, capData = null;
  const sbTok = () => (window.TTAdminAuth && window.TTAdminAuth.token()) || '';   // the admin's own online sign-in
  async function sbRpc(name, args) {
    const t = sbTok(); if (!t) throw new Error('Connect to the online database first.');
    const r = await TTSupa.rpc(name, args, t);
    if (!r.ok) {
      const m = (r.json && (r.json.message || r.json.hint)) || ('Server error ' + r.status);
      throw new Error(m === 'not allowed' ? 'That online account is not an admin. Add it to the admins table (see supabase-setup.sql).' : m);
    }
    return r.json;
  }
  if (window.TTSite) TTSite.enableAdmin(sbTok);      // edits made on these pages are published online once connected (site-sync.js)
  // Someone (you, on another device) published a newer version: refresh what is on screen, unless something is being edited
  window.addEventListener('taratol-site-updated', () => {
    const typing = document.querySelector('.ad-modal') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
    if (typing) { toast('Updated from another device. Reopen this page to see it.'); return; }
    if (typeof tab === 'string' && tab !== 'online') show(tab);
    toast('Updated from another device');
  });
  const pct = (a, b) => b ? Math.min(100, a / b * 100) : 0;
  const capCol = p => p >= 90 ? '#ef4444' : p >= 70 ? '#f59e0b' : '#22c55e';
  const capBar = (label, used, limit) => { const p = pct(used, limit); return '<div class="cap"><div class="cap-h"><b>' + esc(label) + '</b><span>' + p.toFixed(p < 10 ? 1 : 0) + '% &middot; ' + kb(used) + ' of ' + kb(limit) + '</span></div><div class="cap-t" role="progressbar" aria-label="' + esc(label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(p) + '"><div class="cap-f" style="width:' + p + '%;background:' + capCol(p) + '"></div></div></div>'; };
  const capWorst = o => Math.max(pct(o.db_bytes, o.db_limit), pct(o.storage_bytes, o.storage_limit));
  const capBanner = o => { const w = capWorst(o); return w < 70 ? '' : '<div class="cap-banner ' + (w >= 90 ? 'red' : 'amber') + '" role="alert"><b>' + (w >= 90 ? 'Online storage is almost full.' : 'Online storage is getting full.') + '</b> ' + Math.round(w) + '% is used. Remove inactive accounts, clear large photos, or upgrade the Supabase plan before it runs out.<button class="ad-btn sm sec" type="button" data-go="online">Open</button></div>'; };
  // a warning at the top of every screen once the online sign-in is active (checked at most every 5 minutes)
  async function paintCap(my) {
    if (!sbTok() || tab === 'online') return;
    try {
      if (!capData || Date.now() - capAt > 300000) { capData = await sbRpc('admin_overview'); capAt = Date.now(); }
      if (my === token) view().insertAdjacentHTML('afterbegin', capBanner(capData));
    } catch (e) { /* not connected or not an admin: stay quiet */ }
  }
  async function vOnline() {
    if (!sbTok()) { view().innerHTML = '<p class="empty">Your online sign-in expired. Please log in again.</p>'; return; }
    const days = +(view().dataset.days || 90); let o, reqs, old, lim, use, purged = 0;
    try { for (const d of await sbRpc('admin_due_deletions')) { await purgePhotos(d.user_id); await sbRpc('admin_delete_account', { uid: d.user_id, why: 'requested by the user' }); purged++; }   // grace period over: photo files first, then the account
      o = await sbRpc('admin_overview');
      lim = await sbRpc('photo_limits').catch(() => null); use = await sbRpc('admin_photo_usage').catch(() => []); reqs = await sbRpc('admin_deletion_requests'); old = await sbRpc('admin_inactive_accounts', { d: days }); }
    catch (e) { view().innerHTML = '<div class="ad-card"><p class="empty">' + esc(e.message) + '</p><button class="ad-btn sec" data-act="out" type="button">Log out</button></div>'; view().onclick = ev => { if (ev.target.closest('[data-act="out"]')) { window.ttAdminConfirmOut(() => D.logout().then(() => location.reload())); } }; return; }
    capData = o; capAt = Date.now(); if (purged) toast(purged + ' account' + (purged === 1 ? '' : 's') + ' deleted (grace period over)');
    const chipFor = s => s === 'approved' ? chip('Approved', 'info') : s === 'declined' ? chip('Declined') : chip('Pending', 'warn');
    const id4 = n => n ? String(n).padStart(4, '0') : '-';
    const reqRows = reqs.map(r => '<tr><td><b>' + esc(r.username) + '</b><br><small class="muted">' + esc(r.email || '') + '</small></td><td>' + chipFor(r.status) + (r.status === 'approved' && r.scheduled_for ? '<br><small class="muted">deletes ' + when(r.scheduled_for) + '</small>' : '') + '</td><td>' + when(r.requested_at) + '</td><td>' + esc(r.reason || '-') + '</td><td class="act">' +
      (r.status === 'pending' ? '<button class="ad-btn sm" data-act="approve" data-id="' + esc(r.user_id) + '" data-u="' + esc(r.username) + '" type="button">Approve</button><button class="ad-btn sm sec" data-act="decline" data-id="' + esc(r.user_id) + '" data-u="' + esc(r.username) + '" type="button">Decline</button>' : r.status === 'approved' ? '<button class="ad-btn sm red" data-act="nowdel" data-id="' + esc(r.user_id) + '" data-u="' + esc(r.username) + '" type="button">Delete now</button>' : '') + '</td></tr>').join('') || '<tr><td colspan="5" class="empty">No deletion requests.</td></tr>';
    const oldRows = old.map(a => '<tr><td><b>' + esc(a.username) + '</b><br><small class="muted">' + esc(a.email || '') + '</small></td><td>' + id4(a.member_no) + '</td><td>' + when(a.last_seen) + '<br><small class="muted">' + Math.floor((Date.now() - new Date(a.last_seen)) / 864e5) + ' days ago</small></td><td class="act"><button class="ad-btn sm red" data-act="del" data-id="' + esc(a.user_id) + '" data-u="' + esc(a.username) + '" type="button">Delete</button></td></tr>').join('') || '<tr><td colspan="4" class="empty">No accounts inactive for ' + days + '+ days.</td></tr>';
    const SITE = [['catalog', 'Spots, towns, notices, featured, achievements & Tara'], ['fares', 'Fares table'], ['rejected', 'Rejected fare reports']];
    const si = window.TTSite ? TTSite.info() : { keys: {}, state: 'off', msg: '' };
    const siteRows = SITE.map(([k, name]) => { const x = si.keys[k] || {}; return '<tr><td><b>' + esc(name) + '</b></td><td>' + (x.pending ? chip('Waiting to publish', 'warn') : x.published ? chip('Published', 'info') + '<br><small class="muted">' + when(x.published) + '</small>' : x.has ? chip('Not published') : '<span class="muted">Nothing edited yet</span>') + '</td><td class="act"><button class="ad-btn sm sec" data-act="versions" data-k="' + k + '" type="button">Earlier versions</button></td></tr>'; }).join('');
    const siteCard = '<div class="ad-card" style="margin-bottom:14px"><h3>Website publishing</h3><div class="ad-tw"><table class="ad-t"><thead><tr><th>Content</th><th>Online</th><th></th></tr></thead><tbody>' + siteRows + '</tbody></table></div>' +
      (si.state === 'error' || si.state === 'offline' ? '<p class="ad-err" role="alert" style="margin:8px 0 0">' + esc(si.msg) + '</p>' : '') +
      '<div class="ad-bar" style="margin:10px 0 0"><button class="ad-btn" data-act="publish" type="button">Publish now</button></div><div id="verBox"></div></div>';
    const useRows = (use || []).map(u => '<tr><td><b>' + esc(u.username) + '</b></td><td>' + u.photos + '</td><td>' + kb(u.bytes) + '</td></tr>').join('') || '<tr><td colspan="3" class="empty">No photos stored yet.</td></tr>';
    const limCard = '<div class="ad-card" style="margin-bottom:14px"><h3>Photo limits</h3>' + (lim && lim.max_photos !== undefined ?
      '<form id="limForm" class="ad-bar" novalidate><label class="grow">Photos per account<input id="limN" class="ad-in" type="number" min="0" max="1000" value="' + Number(lim.max_photos) + '"></label><label class="grow">Largest photo (KB)<input id="limK" class="ad-in" type="number" min="50" max="8192" value="' + Number(lim.max_kb) + '"></label><button class="ad-btn" id="limGo">Save limits</button></form>' +
      '<p class="sub" id="limEst" style="margin:8px 0 10px"></p><div class="ad-tw"><table class="ad-t"><thead><tr><th>Most photo space</th><th>Photos</th><th>Size</th></tr></thead><tbody>' + useRows + '</tbody></table></div>'
      : '<p class="sub" style="margin:0">Run the latest supabase-setup.sql (Part 5) to turn on photo limits.</p>') + '</div>';
    view().innerHTML = capBanner(o) +
      '<div class="ad-card" style="margin-bottom:14px"><h3>Capacity</h3>' + capBar('Database', o.db_bytes, o.db_limit) + capBar('File storage (photos)', o.storage_bytes, o.storage_limit) +
      '<p class="sub" style="margin:0">' + o.users + ' online account' + (o.users === 1 ? '' : 's') + ' &middot; limits shown are the Supabase free plan (change them in supabase-setup.sql if you upgrade). Warns at 70% and 90%.</p></div>' +
      siteCard + limCard +
      '<div class="ad-card" style="margin-bottom:14px"><h3>Deletion requests' + (o.pending ? ' ' + chip(o.pending + ' waiting', 'warn') : '') + '</h3><p class="sub">Approving starts a 14-day grace period; the person can still cancel. The account is removed automatically when the time is up (this page does it when opened), or use Delete now.</p><div class="ad-tw"><table class="ad-t"><thead><tr><th>Account</th><th>Status</th><th>Requested</th><th>Reason</th><th></th></tr></thead><tbody>' + reqRows + '</tbody></table></div></div>' +
      '<div class="ad-card" style="margin-bottom:14px"><h3>Inactive accounts</h3><div class="ad-bar"><span class="muted grow">Not logged in for</span><select id="dDays" class="ad-in" aria-label="Inactive for"><option value="60"' + (days === 60 ? ' selected' : '') + '>60+ days</option><option value="90"' + (days === 90 ? ' selected' : '') + '>90+ days</option><option value="180"' + (days === 180 ? ' selected' : '') + '>180+ days</option></select></div><div class="ad-tw"><table class="ad-t"><thead><tr><th>Account</th><th>ID</th><th>Last active</th><th></th></tr></thead><tbody>' + oldRows + '</tbody></table></div></div>' +
      '';
    const est = () => { const n = +($('limN') || {}).value, k = +($('limK') || {}).value, e = $('limEst'); if (!e) return; const full = n * k * 1024; e.textContent = full > 0 ? 'About ' + Math.max(0, Math.floor(o.storage_limit / full)) + ' accounts could use their whole quota before the ' + kb(o.storage_limit) + ' of storage is full.' : 'No photos can be uploaded at these limits.'; };
    if ($('limForm')) { est(); $('limForm').addEventListener('input', est); $('limForm').addEventListener('submit', async e => { e.preventDefault(); if (await run(() => sbRpc('admin_set_photo_limits', { max_photos: +$('limN').value, max_kb: +$('limK').value }), 'Photo limits saved')) vOnline(); }); }
    view().oninput = e => { if (e.target.id !== 'accQ') return; const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('#accT tbody tr[data-q]').forEach(r => { r.style.display = !q || r.dataset.q.indexOf(q) >= 0 ? '' : 'none'; }); };
    view().onchange = e => { if (e.target.id === 'dDays') { view().dataset.days = e.target.value; vOnline(); } };
    view().onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, id = b.dataset.id, u = b.dataset.u;
      if (a === 'out') { window.ttAdminConfirmOut(async () => { await D.logout(); location.reload(); }); return; }
      if (a === 'publish') { b.disabled = true; await TTSite.run(true); b.disabled = false; const i = TTSite.info(); if (i.state === 'ok') done('Published online', 'Published'); else bad(i.msg || 'Could not publish', 'Could not publish'); vOnline(); return; }
      if (a === 'versions') {
        const box = $('verBox'); box.innerHTML = '<p class="sub">Loading...</p>';
        try { const v = await sbRpc('admin_site_versions', { k: b.dataset.k });
          box.innerHTML = '<h3 style="margin-top:14px">Earlier versions</h3>' + (v.length ? v.map(x => '<div class="ad-bar" style="margin:6px 0"><span class="grow">' + when(x.saved_at) + ' <small class="muted">' + kb(x.size) + '</small></span><button class="ad-btn sm" data-act="restore" data-id="' + x.id + '" type="button">Restore</button></div>').join('') : '<p class="sub">No earlier versions yet. A version is kept each time something is published over an older one.</p>');
        } catch (err) { box.innerHTML = '<p class="ad-err">' + esc(err.message) + '</p>'; }
        return;
      }
      if (a === 'restore' && await ask('Restore this version?', 'Everyone will see it. The current version is kept in the list.', 'Restore') && await run(async () => { await sbRpc('admin_restore_site_doc', { hid: +b.dataset.id }); await TTSite.pull(); }, 'Restored')) vOnline();
      if (a === 'approve' && await ask('Approve deletion?', '"' + u + '" will be deleted after a 14-day grace period. They can cancel until then.', 'Approve') && await run(() => sbRpc('admin_decide_deletion', { uid: id, approve: true }), 'Approved')) vOnline();
      if (a === 'decline' && await ask('Decline this request?', '"' + u + '" keeps the account.', 'Decline') && await run(() => sbRpc('admin_decide_deletion', { uid: id, approve: false }), 'Declined')) vOnline();
      if ((a === 'nowdel' || a === 'del' || a === 'adel') && await confirmType('Delete this online account?', 'Deletes "' + u + '" from the online database for good. Their device may keep a local copy until they log in again. This cannot be undone.', u, 'Delete', true) && await run(async () => { await purgePhotos(id); return sbRpc('admin_delete_account', { uid: id, why: a === 'del' ? 'inactive ' + days + '+ days' : a === 'adel' ? 'removed by an admin' : 'requested by the user' }); }, 'Account deleted')) vOnline();
    };
  }

  // ======================================================================= shell
  const V = { dashboard: vDashboard, alerts: vAlerts, places: vPlaces, towns: vTowns, spots: vSpots, featured: vFeatured, users: vUsers, online: vOnline, feed: vFeed, media: vMedia, fares: vFares, achievements: vAchievements, notices: vNotices, tara: vTara, data: vData, log: vLog, settings: vSettings };
  async function show(t) {
    if (!V[t]) t = 'dashboard'; tab = t; const my = ++token; const meta = TABS.find(x => x[0] === t);
    const grp = GROUPS.find(g => g[3].includes(t)); lastSub[grp[0]] = t;
    document.querySelectorAll('#adNav button').forEach(b => b.classList.toggle('on', b.dataset.t === grp[0]));
    $('adSub').hidden = grp[3].length < 2; $('adSub').innerHTML = grp[3].length < 2 ? '' : grp[3].map(s => '<button type="button" data-s="' + s + '"' + (s === t ? ' class="on"' : '') + '>' + esc(SUBLABEL[s] || TABS.find(x => x[0] === s)[1]) + '</button>').join('');
    $('viewTitle').textContent = meta[1]; $('viewSub').textContent = SUBTITLE[t] || ''; document.title = meta[1] + ' - TaraTol Admin';
    closeTip(); view().onclick = view().oninput = null; view().innerHTML = '<p class="empty">Loading...</p>';
    try { await V[t](); if (my === token) { paintRemote(my); paintCap(my); } } catch (e) { if (my === token) view().innerHTML = '<p class="empty">Could not load this section: ' + esc(e.message || e) + '</p>'; }
    if (my === token && location.hash.slice(1) !== t) history.replaceState(null, '', '#' + t);
  }
  document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { if (g.dataset.status) { PS.status = g.dataset.status; PS.page = 1; } show(g.dataset.go); } });
  window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (user && t !== tab) show(t); });

  // ---------- notification bell (shortcuts to what needs the admin) ----------
  const BI = {
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>', users: IC.users, bell: IC.bell, key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'
  };
  const bi = (ic, cls, title, text, go) => '<button class="bi" type="button" data-go="' + go + '"><span class="ic ' + cls + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ic + '</svg></span><span><b>' + esc(title) + '</b><span class="t">' + esc(text) + '</span></span></button>';
  let bellOpen = false;
  const closeBell = () => { const p = $('bellPanel'); if (p) p.remove(); bellOpen = false; document.querySelectorAll('[data-bell]').forEach(b => b.setAttribute('aria-expanded', 'false')); };
  async function paintBadge() {
    let n = 0; try { const b = await D.bell(); n = b.reports + b.newUsers.length + (b.activity || []).length + (b.defaultPw ? 1 : 0); } catch (e) { /* ignore */ }
    document.querySelectorAll('.ad-badge').forEach(el => { el.hidden = !n; el.textContent = n > 9 ? '9+' : n; });
  }
  async function openBell(btn) {
    if (bellOpen) return closeBell();
    const b = await D.bell(); bellOpen = true;
    document.querySelectorAll('[data-bell]').forEach(x => x.setAttribute('aria-expanded', String(x === btn)));
    const items = [];
    if (b.defaultPw) items.push(bi(BI.key, 'bad', 'Change the default password', 'This admin account still uses the password it shipped with.', 'settings'));
    if (b.reports) items.push(bi(BI.flag, 'warn', b.reports + ' reported post' + (b.reports === 1 ? '' : 's'), 'Review them in Feed moderation.', 'feed'));
    if (b.newUsers.length) items.push(bi(BI.users, '', b.newUsers.length + ' new user' + (b.newUsers.length === 1 ? '' : 's') + ' since you last looked', b.newUsers.slice(0, 3).join(', ') + (b.newUsers.length > 3 ? ' and more' : ''), 'users'));
    const AC = { post: [IC.feed, 'New post', 'feed'], diary: [BI.bell, 'Diary entry', 'media'], photo: [IC.photo || IC.feed, 'Photos', 'media'], fare: [IC.fare, 'Fare report', 'fares'], deletion: [BI.flag, 'Deletion request', 'online'] };
    (b.activity || []).slice(0, 6).forEach(a => { const c = AC[a.kind] || AC.post; items.push(bi(c[0] || BI.bell, a.kind === 'deletion' ? 'warn' : '', c[1] + ' by ' + a.who, a.text, c[2])); });
    if ((b.activity || []).length > 6) items.push(bi(BI.bell, '', (b.activity.length - 6) + ' more user activities', 'Open Feed moderation or Photos & albums.', 'feed'));
    b.live.forEach(n => items.push(bi(BI.bell, n.level === 'alert' ? 'bad' : n.level === 'warn' ? 'warn' : '', 'Live notice: ' + n.title, 'Shown to travelers. Tap to manage.', 'notices')));
    const p = document.createElement('div'); p.id = 'bellPanel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Notifications');
    p.innerHTML = '<h3>Notifications</h3>' + (items.join('') || '<p class="empty">Nothing needs your attention.</p>') +
      '<div class="bf"><button class="ad-btn sm" type="button" data-go="alerts">Show all notifications</button></div>';
    document.body.appendChild(p);
    const r = btn.getBoundingClientRect(), w = p.offsetWidth;
    p.style.top = Math.round(r.bottom + 8) + 'px'; p.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.right - w)) + 'px';
    p.addEventListener('click', e => { if (e.target.closest('[data-go]')) closeBell(); });
    await D.bellSeen(); paintBadge();
  }

  function enter(name) {
    user = name; $('authBox').hidden = true; $('app').hidden = false; $('meName').textContent = name;
    $('adNav').innerHTML = GROUPS.map(g => '<button type="button" data-t="' + g[0] + '">' + svg(g[2]) + '<span>' + g[1] + '</span></button>').join('');
    const side = document.querySelector('.ad-side'), burger = $('navToggle');
    const setMenu = o => { side.classList.toggle('open', o); burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Close menu' : 'Menu'); if (o) closeBell(); };
    burger.onclick = e => { e.stopPropagation(); setMenu(!side.classList.contains('open')); };
    document.addEventListener('click', e => { if (!side.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); closeBell(); } });
    window.addEventListener('resize', () => { if (innerWidth > 860) setMenu(false); closeBell(); });
    $('adNav').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { setMenu(false); const g = GROUPS.find(x => x[0] === b.dataset.t); show(lastSub[g[0]] || g[3][0]); } };
    $('adSub').onclick = e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s); };
    document.querySelectorAll('[data-bell]').forEach(b => { b.onclick = e => { e.stopPropagation(); setMenu(false); openBell(b); }; });
    document.addEventListener('click', e => { if (bellOpen && !e.target.closest('#bellPanel') && !e.target.closest('[data-bell]')) closeBell(); });
    paintBadge(); setInterval(paintBadge, 60000);
    // idle sign-out (a "kept" sign-in lasts 30 days, otherwise 30 minutes without activity or until the tab closes)
    let lastTouch = 0; const touch = () => { const t = Date.now(); if (t - lastTouch > 30000) { lastTouch = t; D.touch(); } };
    ['click', 'keydown', 'pointerdown'].forEach(ev => document.addEventListener(ev, touch, { passive: true }));
    setInterval(async () => { if (!await D.session()) { toast('Signed out. Please log in again.', true); setTimeout(() => location.reload(), 1200); } }, 30000);
    show(location.hash.slice(1) || 'dashboard');
  }
  const out = () => window.ttAdminConfirmOut(async () => { await D.logout(); location.reload(); });
  $('btnOut').onclick = $('btnOut2').onclick = out;

  async function boot() {
    const name = await D.session(); if (name) return enter(name);
    const auth = $('authBox'); auth.hidden = false;
    $('authTitle').textContent = 'TaraTol Admin';
    const mem = D.rememberedUser(); if (mem) { $('aUser').value = mem; $('aKeep').checked = true; setTimeout(() => $('aPass').focus(), 0); }
    $('authForm').addEventListener('submit', async e => {
      e.preventDefault(); const btn = $('authBtn'); btn.disabled = true; $('authErr').textContent = '';
      try {
        const nm = await D.login($('aUser').value, $('aPass').value, $('aKeep').checked);
        await TTDialog.done('Welcome, ' + nm + '! Opening the dashboard\u2026', { title: 'Login successful', auto: 1500 });
        enter(nm);
      } catch (er) { const m = er.message || String(er); $('authErr').textContent = m; TTDialog.alert(m, { title: 'Login failed' }); } finally { btn.disabled = false; }
    });
  }
  boot();
})();
