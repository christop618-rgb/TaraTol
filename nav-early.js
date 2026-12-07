// Runs synchronously at the top of <body> so the navigation is drawn before the page content (no pop-in).
// A slim icon-only rail on narrow screens that grows into a full sidebar on wide screens (see src/input.css).
(function () {
const ICONS = {"dashboard.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6\"></path></svg>", "map.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7\"></path></svg>", "diary.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253\"></path></svg>", "photos.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z\"></path></svg>", "feed.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M21 11.5c0 4.14-4.03 7.5-9 7.5-1.06 0-2.08-.15-3.02-.44L4 20l1.4-3.6C3.9 15.1 3 13.4 3 11.5 3 7.36 7.03 4 12 4s9 3.36 9 7.5z\"></path><path stroke-linecap=\"round\" d=\"M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01\"></path></svg>", "transparencies.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z\"></path></svg>", "awards.html": "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z\"></path></svg>"};
const USER_ICON = "<svg class=\"w-5 h-5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z\"/></svg>";
ICONS["trip.html"] = "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><circle cx=\"6\" cy=\"19\" r=\"2.5\"/><circle cx=\"18\" cy=\"5\" r=\"2.5\"/><path d=\"M8.5 19H16a3.5 3.5 0 000-7H8a3.5 3.5 0 010-7h7.5\"/></svg>";
ICONS["guide.html"] = "<svg class=\"w-6 h-6 mb-0.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z\"/></svg>";
const TABS = [['dashboard.html', 'Home'], ['map.html', 'Map'], ['diary.html', 'Diary'], ['photos.html', 'Photos'], ['awards.html', 'Achievements'], ['feed.html', 'Feed'], ['trip.html', 'Trip Planner'], ['guide.html', 'Local Guide'], ['transparencies.html', 'Transparencies']];
const GROUPS = [TABS.slice(0, 2), TABS.slice(2, 5), TABS.slice(5)];   // Home + Map | Diary, Photos, Achievements | Feed + Transparency (set apart)
const icon = s => s.replace('w-6 h-6 mb-0.5', 'w-6 h-6 shrink-0').replace('w-5 h-5', 'w-6 h-6 shrink-0');
const LOGO = '<svg viewBox="0 0 48 48" class="w-9 h-9 shrink-0" aria-hidden="true"><defs><linearGradient id="lgn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38C5C8"/><stop offset="1" stop-color="#f6d365"/></linearGradient></defs><rect width="48" height="48" rx="12" fill="url(#lgn)"/><path d="M24 11c-5.5 0-9.5 4.2-9.5 9.4 0 6.8 9.5 16.6 9.5 16.6s9.5-9.8 9.5-16.6C33.5 15.2 29.5 11 24 11z" fill="#063B46"/><circle cx="24" cy="20.5" r="3.6" fill="#fff"/></svg>';

function currentUser() { try { return localStorage.getItem('taratol_session'); } catch (e) { return null; } }

function renderNav() {
    const cur = location.pathname.split('/').pop() || 'index.html';
    const active = (cur === 'search.html' || cur === 'detail.html') ? 'dashboard.html' : cur;
    const CAP = { 'transparencies.html': 'Transparency' };
    const item = ([h, l]) => `<a href="${h}" class="nav-item${h === active ? ' active' : ''}" title="${l}" aria-label="${l}"${h === active ? ' aria-current="page"' : ''}>${icon(ICONS[h])}<span class="nav-label">${l}</span><span class="nav-cap" aria-hidden="true">${CAP[h] || l}</span></a>`;
    const side = document.createElement('aside');
    side.id = 'sideNav';
    side.setAttribute('aria-label', 'Main navigation');
    side.innerHTML = `
        <a href="dashboard.html" class="nav-logo" aria-label="TaraTol home">${LOGO}<span class="nav-label nav-brand">TaraTol</span><span class="nav-cap nav-cap-brand" aria-hidden="true">TaraTol</span></a>
        <a href="diary.html#new" class="nav-item nav-new" title="New entry" aria-label="New entry"><span class="nav-plus">+</span><span class="nav-label">New entry</span><span class="nav-cap" aria-hidden="true">New</span></a>
        <nav class="nav-group" aria-label="Explore"><p class="nav-gname">Explore</p>${GROUPS[0].map(item).join('')}</nav>
        <div class="nav-sep"></div>
        <nav class="nav-group" aria-label="My Travels"><p class="nav-gname">My Travels</p>${GROUPS[1].map(item).join('')}</nav>
        <div class="nav-sep"></div>
        <nav class="nav-group" aria-label="Plan &amp; Community"><p class="nav-gname">Plan &amp; Community</p>${GROUPS[2].map(item).join('')}</nav>
        <div class="nav-bottom">
            <a href="login.html" class="nav-item" id="acct" title="Account" aria-label="Account">${icon(USER_ICON)}<span id="acctName" class="nav-label"></span><span id="acctCap" class="nav-cap" aria-hidden="true"></span></a>
        </div>`;
    document.body.classList.add('has-nav');
    document.body.appendChild(side);
    const gs = document.createElement('style');   // group names, desktop sidebar
    gs.textContent = '#sideNav .nav-gname{margin:0;padding:2px 12px 4px;font:700 11px/1.4 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7fe3e5;white-space:nowrap}@media(max-height:820px){#sideNav .nav-item{padding-top:7px!important;padding-bottom:7px!important;min-height:0!important}}#sideNav{overflow-y:auto}';
    document.head.appendChild(gs);
    const fold = document.createElement('button');   // collapse / expand, desktop only
    fold.type = 'button'; fold.id = 'navFold';
    const setFold = on => {
        document.body.classList.toggle('nav-min', on);
        fold.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="' + (on ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6') + '"/></svg><span>Collapse</span>';
        fold.title = on ? 'Expand sidebar' : 'Collapse sidebar'; fold.setAttribute('aria-label', fold.title); fold.setAttribute('aria-expanded', String(!on));
        side.querySelectorAll('.nav-item').forEach(e => { if (on) e.title = e.textContent.trim(); });
    };
    const logo = side.querySelector('.nav-logo'); if (logo) logo.after(fold); else side.prepend(fold);
    let folded = false; try { folded = localStorage.getItem('taratol_nav_min') === '1'; } catch (e) { folded = false; }
    setFold(folded);
    fold.onclick = () => { folded = !folded; try { localStorage.setItem('taratol_nav_min', folded ? '1' : '0'); } catch (e) { /* private mode */ } setFold(folded); };
    gs.textContent += '#navFold{display:none}@media(min-width:768px){#navFold{display:flex;flex-shrink:0;align-items:center;gap:10px;align-self:stretch;margin:4px 10px;padding:7px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;font:600 13px Inter,sans-serif;cursor:pointer}' +
        '#sideNav>*{flex-shrink:0}#sideNav{padding-top:10px!important;padding-bottom:10px!important}#sideNav .nav-logo{margin-bottom:4px!important}#sideNav .nav-new{height:40px!important;min-height:40px!important;margin:4px auto 6px!important}' +
        '#sideNav nav .nav-item{height:36px!important;min-height:36px!important;margin:0!important;padding-top:0!important;padding-bottom:0!important}#sideNav .nav-group{gap:2px!important}#sideNav .nav-sep{margin:6px 0!important}#sideNav .nav-gname{align-self:stretch;margin:2px 0 0}' +
        'body.has-nav.nav-min{padding-left:76px!important}body.nav-min #sideNav{width:76px!important}body.nav-min #sideNav .nav-gname,body.nav-min #navFold span,body.nav-min #sideNav .nav-item>span:not(.nav-plus),body.nav-min #sideNav .nav-logo>span{display:none!important}' +
        'body.nav-min #sideNav .nav-item,body.nav-min #sideNav .nav-logo,body.nav-min #navFold{justify-content:center!important;width:52px!important;margin-left:auto!important;margin-right:auto!important;padding-left:0!important;padding-right:0!important;align-self:center}}';

    // ---- Phones: the same links as a top bar (icons in a row, whatever does not fit goes into the hamburger menu) ----
    const BURGER = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    const LOGO_SM = LOGO.replace('w-9 h-9', 'w-8 h-8').replace('id="lgn"', 'id="lgt"').replace('url(#lgn)', 'url(#lgt)');
    const PHONE_TABS = TABS.filter(t => t[0] !== 'awards.html' && t[0] !== 'trip.html' && t[0] !== 'guide.html' && t[0] !== 'transparencies.html');   // icons in the top bar; Achievements and Transparencies always live in the hamburger menu instead
    const MENU_ONLY = TABS.filter(t => !PHONE_TABS.includes(t));
    const top = document.createElement('header');
    top.id = 'topNav';
    top.setAttribute('aria-label', 'Main navigation');
    top.innerHTML = `
        <a href="dashboard.html" class="tn-logo" aria-label="TaraTol home">${LOGO_SM}</a>
        <nav class="tn-tabs">${PHONE_TABS.map(([h, l]) => `<a href="${h}" class="tn-item${h === active ? ' active' : ''}" data-h="${h}" title="${l}" aria-label="${l}"${h === active ? ' aria-current="page"' : ''}>${icon(ICONS[h])}</a>`).join('')}</nav>
        <button type="button" class="tn-burger" id="tnBurger" aria-label="Menu" aria-haspopup="true" aria-expanded="false">${BURGER}<i class="tn-dot" aria-hidden="true"></i></button>`;
    const menu = document.createElement('div');
    menu.id = 'tnMenu';
    menu.setAttribute('hidden', '');
    menu.innerHTML = `<div class="tn-back"></div><div class="tn-panel" role="menu"><div class="tn-rows"></div>
        <div class="tn-sepline"></div>
        <a href="${currentUser() ? 'profile.html' : 'login.html'}" class="tn-row" role="menuitem" id="tnAcct">${icon(USER_ICON)}<span>${currentUser() ? 'Profile (' + currentUser().replace(/[<>&"]/g, '') + ')' : 'Log in'}</span></a></div>`;
    document.body.appendChild(top);
    document.body.appendChild(menu);
    const burger = top.querySelector('#tnBurger'), tabs = top.querySelector('.tn-tabs'), rows = menu.querySelector('.tn-rows');
    const setMenu = open => { menu.hidden = !open; burger.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    burger.addEventListener('click', () => setMenu(menu.hidden));
    menu.querySelector('.tn-back').addEventListener('click', () => setMenu(false));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    // show as many tabs as the width allows; the rest become rows in the menu
    const MIN_W = 42;   // all five icons still fit on a 320 px phone
    function fitTabs() {
        const items = [...tabs.querySelectorAll('.tn-item')];
        const room = Math.max(0, Math.floor(tabs.clientWidth / MIN_W));
        let hiddenActive = false;
        rows.innerHTML = '';
        items.forEach((a, i) => {
            const hide = i >= room;
            a.hidden = hide;
            if (hide) {
                const [h, l] = PHONE_TABS[i];
                if (h === active) hiddenActive = true;
                rows.insertAdjacentHTML('beforeend', `<a href="${h}" class="tn-row${h === active ? ' active' : ''}" role="menuitem">${icon(ICONS[h])}<span>${l}</span></a>`);
            }
        });
        MENU_ONLY.forEach(([h, l]) => {   // always in the dropdown, after any tabs that did not fit
            if (h === active) hiddenActive = true;
            rows.insertAdjacentHTML('beforeend', `<a href="${h}" class="tn-row${h === active ? ' active' : ''}" role="menuitem">${icon(ICONS[h])}<span>${l}</span></a>`);
        });
        burger.classList.toggle('has-active', hiddenActive);
        menu.querySelector('.tn-sepline').style.display = rows.children.length ? '' : 'none';
    }
    fitTabs();
    window.addEventListener('resize', fitTabs);
    if (window.ResizeObserver) new ResizeObserver(fitTabs).observe(tabs);
    const who = currentUser();
    side.querySelector('#acctName').textContent = who || 'Log in';
    side.querySelector('#acctCap').textContent = who ? 'Profile' : 'Log in';
    side.querySelector('#acct').title = who ? 'Account: ' + who : 'Log in';
    side.querySelector('#acct').href = who ? 'profile.html' : 'login.html';
    side.classList.toggle('signed-in', !!who);

    // "+" (new entry), sidebar and phone button alike: ask what to create (Photo Album, Diary or New Post), then go there.
    // The choice is passed on with a session flag so the target page opens the right form even if the address loses its #hash.
    const flag = (k) => { try { sessionStorage.setItem(k, '1'); } catch (err) {} };
    const ICO = {
        album: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.8"/><path d="M21 15l-5-5L5 21"/></svg>',
        diary: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v16H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M4 20.5A1.5 1.5 0 0 0 5.5 22H19v-3"/><path d="M9 8h6M9 12h6"/></svg>',
        post: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'
    };
    function pickNew() {
        let m = document.getElementById('newChooser');
        if (!m) {
            const st = document.createElement('style');
            st.textContent = '#newChooser{position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.55)}#newChooser.open{display:flex}' +
                '#newChooser .nc-box{width:100%;max-width:340px;border-radius:24px;background:#fff;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.4);font-family:Inter,system-ui,sans-serif}' +
                '#newChooser h2{text-shadow:none;margin:0 0 12px;font:700 18px "Playfair Display",serif;color:#063B46}' +
                '#newChooser .nc-opt{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 8px;padding:13px 16px;border:1px solid rgba(6,59,70,.15);border-radius:16px;background:#f4f9fa;color:#063B46;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;text-align:left}' +
                '#newChooser .nc-opt:hover,#newChooser .nc-opt:focus-visible{background:#d9f3f4;border-color:#38C5C8;outline:none}' +
                '#newChooser .nc-ico{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#6AF0F2,#33D2D8);color:#06424D;flex-shrink:0}' +
                '#newChooser .nc-cancel{display:block;margin:6px auto 0;border:0;background:none;color:#64748B;font:700 13px Inter,system-ui,sans-serif;padding:8px 16px;cursor:pointer}';
            document.head.appendChild(st);
            m = document.createElement('div'); m.id = 'newChooser'; m.setAttribute('role', 'presentation');
            m.innerHTML = '<div class="nc-box" role="dialog" aria-modal="true" aria-labelledby="ncTitle"><h2 id="ncTitle">Create new</h2>' +
                '<button type="button" class="nc-opt" data-go="album"><span class="nc-ico">' + ICO.album + '</span>Photo Album</button>' +
                '<button type="button" class="nc-opt" data-go="diary"><span class="nc-ico">' + ICO.diary + '</span>Diary</button>' +
                '<button type="button" class="nc-opt" data-go="post"><span class="nc-ico">' + ICO.post + '</span>New Post</button>' +
                '<button type="button" class="nc-cancel">Cancel</button></div>';
            document.body.appendChild(m);
            const close = () => m.classList.remove('open');
            m.addEventListener('click', e => {
                if (e.target === m || e.target.closest('.nc-cancel')) return close();
                const b = e.target.closest('[data-go]'); if (!b) return;
                close();
                const go = b.dataset.go;
                if (go === 'diary') {
                    if (cur === 'diary.html' && typeof window.openNewDiaryModal === 'function') return window.openNewDiaryModal();
                    flag('taratol_open_new'); location.href = 'diary.html#new';
                } else if (go === 'album') {
                    if (cur === 'photos.html' && typeof window.openNewAlbumModal === 'function') return window.openNewAlbumModal();
                    flag('taratol_open_album'); location.href = 'photos.html#album';
                } else {
                    if (cur === 'feed.html' && typeof window.focusNewPost === 'function') return window.focusNewPost();
                    location.href = 'feed.html#post';
                }
            });
            document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
        }
        m.classList.add('open');
        const f = m.querySelector('.nc-opt'); if (f) f.focus();
    }
    const goNew = e => { e.preventDefault(); pickNew(); };
    side.querySelector('.nav-new').addEventListener('click', goNew);

    // Floating buttons, identical on every page: the round "+" (CSS shows it on phones only) and the Tara chat button + panel.
    // tara-fab.js makes the Tara button draggable and folds the "+" into it like a chat head.
    document.body.setAttribute('data-has-fab', '');
    const fab = document.createElement('a');
    fab.id = 'newFab';
    fab.className = 'new-fab bg-turquoise text-white';
    fab.href = 'diary.html#new';
    fab.title = 'New entry';
    fab.setAttribute('aria-label', 'New entry');
    fab.innerHTML = '<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>';
    fab.addEventListener('click', goNew);
    document.body.appendChild(fab);

    if (!document.getElementById('taraFab')) {
        const wrap = document.createElement('div');
        wrap.innerHTML = `<button id="taraFab" onclick="toggleChat()" aria-label="Ask Tara (drag to move)" title="Drag me anywhere" class="tara-fab fixed right-4 bottom-6 z-40 w-14 h-14 rounded-full bg-turquoise text-white shadow-xl flex items-center justify-center text-sm font-bold">Tara</button>
<div id="chatPanel" class="hidden fixed left-[84px] right-3 top-24 bottom-24 md:left-auto md:right-6 md:w-[380px] z-40 bg-white rounded-[20px] shadow-2xl border border-gray-100 flex flex-col overflow-hidden">
    <div class="bg-tealDark text-white px-4 py-3 flex justify-between items-center"><span class="font-serif font-bold">Ask Tara</span><span class="flex items-center gap-3"><button onclick="toggleChat()" aria-label="Close chat" class="text-xl leading-none">&times;</button></span></div>
    <div id="chatHistory" class="flex-1 overflow-y-auto p-4 flex flex-col gap-3"></div>
    <div id="taraSuggest" class="tara-suggest" role="group" aria-label="Suggestions">
        <button type="button" data-say="nearest hospital">Nearest hospital</button>
        <button type="button" data-say="take me to Bagasbas Beach">Take me to Bagasbas Beach</button>
        <button type="button" data-say="take me home">Take me home</button>
        <button type="button" data-say="create album My trip">Create an album</button>
        <button type="button" data-say="open the map">Open the map</button>
    </div>
    <div class="p-3 border-t border-gray-100 flex gap-2">
        <input id="chatInput" onkeydown="if(event.key==='Enter')sendMessage()" placeholder="Ask Tara or tap the mic" class="flex-1 min-w-0 w-full border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-turquoise">
        <button id="taraMic" type="button" onclick="toggleTaraMic()" aria-label="Speak a command" aria-pressed="false" title="Speak a command" class="tara-mic shrink-0 w-10 h-10 rounded-full bg-gray-100 text-tealDark flex items-center justify-center"><svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"/></svg></button>
        <button id="chatSend" onclick="sendMessage()" class="shrink-0 bg-turquoise text-white font-bold text-sm px-4 py-2 rounded-full">Send</button>
    </div>
</div>`;
        while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    }
}
renderNav();
// Suggestion strips in the Ask Tara chat: tap one to send it as if typed
// (labels switch to Filipino when Profile > Settings > Voice Option is Filipino/Tagalog)
document.addEventListener('DOMContentLoaded', () => {
    let fil = false; try { fil = (JSON.parse(localStorage.getItem('taratol_set:' + (localStorage.getItem('taratol_session') || 'guest'))) || {}).voice === 'fil-PH'; } catch (e) {}
    if (!fil) return;
    const L = { 0: ['pinakamalapit na ospital', 'Pinakamalapit na ospital'], 1: ['dalhin mo ako sa Bagasbas Beach', 'Dalhin ako sa Bagasbas Beach'], 2: ['dalhin mo ako sa bahay', 'Dalhin ako sa bahay'], 3: ['gumawa ng album My trip', 'Gumawa ng album'], 4: ['buksan ang mapa', 'Buksan ang mapa'] };
    document.querySelectorAll('#taraSuggest button').forEach((b, i) => { if (L[i]) { b.dataset.say = L[i][0]; b.textContent = L[i][1]; } });
});
document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#taraSuggest [data-say]'); if (!b) return;
    const i = document.getElementById('chatInput'); if (!i || typeof window.sendMessage !== 'function') return;
    i.value = b.dataset.say; window.sendMessage();
});
})();
