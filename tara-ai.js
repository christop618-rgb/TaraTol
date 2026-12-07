// Tara (offline). No server, no API key: Tara understands a fixed set of in-app commands with plain keyword
// matching and then drives the app itself (navigation, albums, pages, nearest places by tag, home address).
// Plain script (not part of bundle.js), so no rebuild is needed to edit the commands below.
//
// Settings (Profile > Settings) it respects: Voice Option (English (Philippines) or Filipino/Tagalog: mic language,
// spoken answers and the language of Tara's replies) and Home Address ("take me home", "nearest resort to home").
// Place tags (Beach, Resort, Hotel, River, Church, Hospital) come from places.js, extra-places.js and featured.js.
//
// Voice: the mic button uses the browser's SpeechRecognition. Normal recognition first (fast); if that fails for lack
// of internet, it tries ON-DEVICE recognition (Chrome with the language pack installed). Typing always works offline.
(function () {
    'use strict';

    // ---------- settings ----------
    const sess = () => { try { return localStorage.getItem('taratol_session') || 'guest'; } catch (e) { return 'guest'; } };
    const settings = () => { try { return JSON.parse(localStorage.getItem('taratol_set:' + sess())) || {}; } catch (e) { return {}; } };
    const voice = () => settings().voice === 'fil-PH' ? 'fil-PH' : 'en-PH';
    const tr = (en, fil) => voice() === 'fil-PH' ? fil : en;
    const home = () => { const h = settings().home; return h && isFinite(h.lat) && isFinite(h.lon) ? h : null; };

    // ---------- helpers ----------
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s']/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
    const STOP = new Set(['the', 'a', 'an', 'to', 'of', 'in', 'at', 'on', 'for', 'me', 'my', 'please', 'tara', 'resort', 'hotel', 'beach', 'island', 'falls', 'spring', 'inn', 'lodge', 'and', 'sa', 'ang', 'ng']);
    const tokens = s => norm(s).split(' ').filter(Boolean);
    const km = (a, b) => {                                   // haversine distance in km
        const R = 6371, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lon - a.lon);
        const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(h));
    };
    const fmtKm = d => d < 1 ? Math.round(d * 1000) + ' m' : d.toFixed(1) + ' km';
    const here = () => location.pathname.split('/').pop() || 'index.html';

    // ---------- data (same list the map page uses; loaded on demand on pages that don't have it) ----------
    let places = null;
    function loadScript(src) {
        return new Promise(res => {
            if (document.querySelector('script[data-tara="' + src + '"]')) return res();
            const s = document.createElement('script'); s.src = src; s.dataset.tara = src; s.onload = s.onerror = () => res(); document.head.appendChild(s);
        });
    }
    async function getPlaces() {
        if (places) return places;
        if (!window.TT_PLACES) await loadScript('places.js');
        if (!window.TT_FEATURED) await loadScript('featured.js');
        if (!window.TT_EXTRA) await loadScript('extra-places.js');
        if (window.TT_ADMIN) window.TT_ADMIN.apply(); else await loadScript('admin-overlay.js');   // places the web admin hid/added/verified
        const seen = new Set();
        places = (window.TT_FEATURED || []).map(f => ({ name: f.name, town: f.town, kind: 'Featured', tags: (f.categories || []).filter(c => c === 'Beach' || c === 'River'), cats: (f.categories || []).join(', '), lat: f.lat, lon: f.lon }))
            .concat(window.TT_PLACES || [], window.TT_EXTRA || [])
            .filter(p => isFinite(p.lat) && isFinite(p.lon) && !seen.has(p.name.toLowerCase()) && seen.add(p.name.toLowerCase()))
            .map(p => Object.assign({ tags: [] }, p));
        return places;
    }
    const TOWNS = ['Daet', 'Labo', 'Paracale', 'Mercedes', 'Jose Panganiban', 'Vinzons', 'San Vicente', 'Talisay', 'San Lorenzo Ruiz', 'Basud', 'Santa Elena', 'Capalonga'];

    // ---------- tags ----------
    // What the person says -> the tag it means. Anything not listed here is matched against place names instead.
    const TAG_RE = /\b(hospitals?|ospital|medical|beach(?:es)?|dalampasigan|baybayin|resorts?|hotels?|otel|inns?|lodges?|pensions?|rivers?|ilog|churches|church|chapels?|shrines?|simbahan|campsites?|camp sites?|campgrounds?|camping|kampo|schools?|paaralan|eskwela|colleges?|kolehiyo|universit(?:y|ies))\b/;
    function termTags(w) {
        w = norm(w);
        if (/hospital|ospital|medical/.test(w)) return ['Hospital'];
        if (/beach|dalampasigan|baybayin/.test(w)) return ['Beach'];
        if (/resort/.test(w)) return ['Resort'];
        if (/hotel|otel|^inn|lodge|pension/.test(w)) return ['Hotel'];
        if (/river|^ilog/.test(w)) return ['River'];
        if (/church|chapel|shrine|simbahan/.test(w)) return ['Church'];
        if (/universit|college|kolehiyo/.test(w)) return ['College'];
        if (/school|paaralan|eskwela/.test(w)) return ['School'];
        if (/camp|kampo/.test(w)) return ['Campsite'];
        if (/^(town|municipalit\w*|city|bayan)/.test(w)) return ['Town'];
        if (/^(stay|accommodation|lodging|tuluyan|matutuluyan)/.test(w)) return ['Resort', 'Hotel'];
        if (/^(spot|place|lugar)/.test(w)) return ['*'];
        return null;
    }
    const TAG_LABEL = { Beach: ['beach', 'beach'], Resort: ['resort', 'resort'], Hotel: ['hotel', 'hotel'], River: ['river', 'ilog'], Church: ['church', 'simbahan'], Campsite: ['campsite', 'campsite'], Hospital: ['hospital', 'ospital'], School: ['school', 'paaralan'], College: ['college', 'kolehiyo'], Town: ['town', 'bayan'] };
    const tagLabel = t => (TAG_LABEL[t] || [String(t).toLowerCase(), String(t).toLowerCase()])[voice() === 'fil-PH' ? 1 : 0];
    const plural = n => voice() === 'fil-PH' ? n : n === 'waterfall' ? 'waterfalls' : /(ch|s|sh)$/.test(n) ? n + 'es' : n + 's';
    const hasTag = (p, tags) => tags.includes('*') ? p.kind !== 'Town center' : (p.tags || []).some(t => tags.includes(t)) || (tags.includes('Town') && p.kind === 'Town center');
    const approxNote = list => list.some(x => (x.p || x).approx) ? '\n' + tr('Pins marked (approx.) sit at the town center, so confirm the exact spot locally.', 'Ang may markang (approx.) ay nasa sentro ng bayan, kaya kumpirmahin ang eksaktong lugar sa lugar mismo.') : '';

    // ---------- place matching ----------
    // Returns the places that best fit what the person said. One entry = confident, several = ask which one.
    function findPlaces(query, list) {
        const q = norm(query); if (!q) return [];
        const qt = tokens(q).filter(t => !STOP.has(t));
        const scored = list.map(p => {
            const n = norm(p.name); let s = 0;
            if (n === q) s = 10;
            else if (n.includes(q) && q.length >= 3) s = 6;
            else if (q.includes(n) && n.length >= 4) s = 5;
            else if (qt.length) {
                const nt = tokens(n); const hit = qt.filter(t => nt.some(x => x === t || (t.length >= 4 && (x.startsWith(t) || t.startsWith(x))))).length;
                if (hit && hit === qt.length) s = 4 + hit * .1; else if (hit) s = hit / qt.length * 3;
            }
            if (s && p.kind === 'Town center' && n !== q) s -= .5;
            return { p, s };
        }).filter(x => x.s >= 2.5).sort((a, b) => b.s - a.s);
        if (!scored.length) return [];
        if (scored[0].s >= 10) return [scored[0].p];
        const top = scored[0].s;
        return scored.filter(x => x.s >= top - .6).slice(0, 4).map(x => x.p);
    }

    // ---------- UI helpers (chat bubbles come from app.js; chips are added here) ----------
    function say(text, chips) {
        if (typeof window.addMessageBubble === 'function') window.addMessageBubble('AI', text);
        if (typeof speak === 'function') speak(text);
        if (chips && chips.length) {
            const hist = document.getElementById('chatHistory'); if (!hist) return;
            const bubble = hist.lastElementChild && hist.lastElementChild.firstElementChild; if (!bubble) return;
            const row = document.createElement('div'); row.className = 'tara-chips';
            chips.forEach(c => {
                const b = document.createElement('button'); b.type = 'button'; b.className = 'tara-chip'; b.textContent = c.label;
                b.addEventListener('click', () => { if (c.say && window.addMessageBubble) window.addMessageBubble('You', c.say); c.run(); });
                row.appendChild(b);
            });
            bubble.appendChild(row); hist.scrollTop = hist.scrollHeight;
        }
    }

    // ---------- actions ----------
    function goTo(url, delay) { setTimeout(() => {
        if (url.indexOf('map.html#') === 0 && here() === 'map.html' && typeof window.TT_mapGo === 'function') {      // already on the map: switch the route in place
            const q = new URLSearchParams(url.slice(url.indexOf('#') + 1)), lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon'));
            if (q.get('nav') === '1' && isFinite(lat) && isFinite(lon)) { window.TT_mapGo({ name: q.get('spot') || 'Selected place', lat, lon, town: q.get('town') || '' }); return; }
        }
        if (here() === url.split('#')[0]) { location.href = url; location.reload(); } else location.href = url; }, delay || 900); }
    async function startNav(p) {
        if (p.approx && typeof window.TT_refine === 'function') { try { p = await window.TT_refine(p); } catch (e) { /* keep the town pin */ } }   // find the real building first
        say(tr('Starting navigation to ', 'Sinisimulan ang navigation papuntang ') + p.name + (p.town ? ' (' + p.town + ')' : '') + '.' +
            (p.approx ? '\n' + tr('Note: this pin is only the town center, not the exact building. Check the exact spot locally.', 'Paalala: sentro lang ng bayan ang pin na ito, hindi ang eksaktong gusali. Kumpirmahin ang eksaktong lugar.') : ''));
        goTo('map.html#spot=' + encodeURIComponent(p.name) + '&lat=' + p.lat + '&lon=' + p.lon + '&town=' + encodeURIComponent(p.town || '') + '&nav=1');
    }
    const openSettings = () => goTo('profile.html#settings', 300);
    function noHome() {
        say(tr("You haven't set a home address yet. You can set it in Profile > Settings.", 'Wala ka pang naka-set na Home address. Itakda ito sa Profile > Settings.'), [{ label: tr('Open Settings', 'Buksan ang Settings'), run: openSettings }]);
    }
    function goHome() {
        const h = home(); if (!h) return noHome();
        startNav({ name: 'Home - ' + h.name, town: '', lat: h.lat, lon: h.lon });
    }
    function chooseOne(found, onPick) {
        say(tr('Which one do you mean?', 'Alin ang ibig mong sabihin?'), found.map(p => ({ label: p.name + (p.town ? ' - ' + p.town : ''), say: p.name, run: () => onPick(p) })));
    }
    function addAlbum(name) {
        let l = []; try { l = JSON.parse(localStorage.getItem('taratol_albums')) || []; } catch (e) { l = []; }
        const open = [{ label: tr('Open Photos', 'Buksan ang Photos'), run: () => goTo('photos.html', 200) }];
        if (l.some(a => norm(a.name) === norm(name))) return say(tr('You already have an album called "' + name + '". You can add photos to it in Photos.', 'Mayroon ka nang album na "' + name + '". Magdagdag ng mga larawan sa Photos.'), open);
        l.push({ name, photoIds: [] });
        try { localStorage.setItem('taratol_albums', JSON.stringify(l)); } catch (e) { return say(tr("This browser blocked saving, so I couldn't create the album. Turn off private mode and try again.", 'Hinarang ng browser ang pag-save kaya hindi ko nagawa ang album. I-off ang private mode at subukan ulit.')); }
        say(tr('Done. I created the album "' + name + '". Open it in Photos to add pictures.', 'Tapos na. Ginawa ko ang album na "' + name + '". Buksan ito sa Photos para magdagdag ng mga larawan.'), open);
        if (here() === 'photos.html') setTimeout(() => location.reload(), 1200);
    }

    function userPos() {
        return new Promise((res, rej) => {
            if (!navigator.geolocation) return rej(new Error('nogeo'));
            navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), rej, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
        });
    }

    // term = what the person asked for. Tag words (hospital, church, river, beach, resort, hotel) use the place tags;
    // anything else ("waterfall", "spring"...) is matched against place names.
    async function nearest(term, aroundText, navigateNow) {
        const list = await getPlaces();
        let tags = termTags(term), want, label;
        if (tags) { want = p => hasTag(p, tags); label = tags[0] === '*' ? tr('place', 'lugar') : tags.length > 1 ? tr('place to stay', 'matutuluyan') : tagLabel(tags[0]); }
        else {
            let w = norm(term).replace(/s$/, ''); if (w === 'waterfall') w = 'fall';
            want = p => p.kind !== 'Town center' && norm(p.name + ' ' + (p.cats || '')).includes(w); label = w === 'fall' ? 'waterfall' : w;
        }
        const byName = !tags;

        let origin = null, originName = '';
        const at = norm(aroundText);
        if (/^(home|my home|bahay|bahay ko)$/.test(at)) { const h = home(); if (!h) return noHome(); origin = h; originName = tr('home', 'bahay'); }
        else if (aroundText) {                                           // "nearest resort to Labo"
            const f = findPlaces(aroundText, list.filter(p => p.kind === 'Town center' || p.kind === 'Featured'));
            if (f.length) { origin = f[0]; originName = f[0].name; }
        }
        if (!origin) {
            say(tr('Checking where you are...', 'Tinitingnan ko kung nasaan ka...'));
            try { origin = await userPos(); originName = 'you'; }
            catch (e) {
                const h = home(), chips = ['Daet', 'Labo', 'Paracale'].map(t => ({ label: tr('Near ', 'Malapit sa ') + t, say: tr('nearest ' + label + ' to ', 'pinakamalapit na ' + label + ' sa ') + t, run: () => nearest(term, t, navigateNow) }));
                if (h) chips.unshift({ label: tr('Near home', 'Malapit sa bahay'), say: tr('nearest ' + label + ' to home', 'pinakamalapit na ' + label + ' sa bahay'), run: () => nearest(term, 'home', navigateNow) });
                return say(tr("I can't get your location (location may be off or blocked). Tell me a town instead, for example \"nearest " + label + ' to Daet".',
                    'Hindi ko makuha ang lokasyon mo (maaaring naka-off o naka-block). Magsabi ng bayan, halimbawa "pinakamalapit na ' + label + ' sa Daet".'), chips);
            }
        }
        const top = list.filter(want).filter(p => !(origin.name && p.name === origin.name)).map(p => ({ p, d: km(origin, p) })).sort((a, b) => a.d - b.d).slice(0, 3);
        if (!top.length) return say(tr('I have no ' + plural(label) + " in my places, so I can't find the nearest one. I can look for the nearest resort, beach or church instead.",
            'Wala akong ' + label + ' sa mga lugar ko kaya hindi ko mahanap ang pinakamalapit. Maaari kong hanapin ang pinakamalapit na resort, beach o simbahan.'),
            [{ label: tr('Nearest resort', 'Pinakamalapit na resort'), run: () => nearest('resort', aroundText, false) }, { label: tr('Nearest beach', 'Pinakamalapit na beach'), run: () => nearest('beach', aroundText, false) }]);
        const who = originName === 'you' ? tr(' to you', ' sa iyo') : tr(' to ', ' sa ') + originName;
        const how = byName ? tr(' (places with "' + norm(term) + '" in the name, straight-line distance):\n', ' (mga lugar na may "' + norm(term) + '" sa pangalan, tuwid na layo):\n') : tr(' (straight-line distance):\n', ' (tuwid na layo):\n');
        say(tr('Nearest ', 'Pinakamalapit na ') + (top.length > 1 ? plural(label) : label) + who + how +
            top.map((x, i) => (i + 1) + '. ' + x.p.name + ' (' + x.p.town + ')' + (x.p.approx ? ' (approx.)' : '') + ' - ' + fmtKm(x.d)).join('\n') + approxNote(top),
            top.map(x => ({ label: tr('Navigate: ', 'Pumunta sa: ') + x.p.name, run: () => startNav(x.p) })));
        if (navigateNow) setTimeout(() => startNav(top[0].p), 1800);      // "navigate me to the nearest X": go to the closest one
    }

    // "list the hospitals", "what churches are there"
    async function listTag(tags) {
        const list = (await getPlaces()).filter(p => hasTag(p, tags)).sort((a, b) => a.name.localeCompare(b.name));
        const label = tagLabel(tags[0]);
        if (!list.length) return say(tr('I have no ' + plural(label) + ' in my places yet.', 'Wala pa akong ' + label + ' sa mga lugar ko.'));
        const shown = list.slice(0, 8);
        say(tr('I have ' + list.length + ' ' + (list.length > 1 ? plural(label) : label) + ':\n', 'Mayroon akong ' + list.length + ' ' + label + ':\n') +
            shown.map(p => '- ' + p.name + ' (' + p.town + ')' + (p.approx ? ' (approx.)' : '')).join('\n') + (list.length > 8 ? '\n' + tr('...and ' + (list.length - 8) + ' more. Ask for the nearest one.', '...at ' + (list.length - 8) + ' pa. Itanong ang pinakamalapit.') : '') + approxNote(shown),
            [{ label: tr('Nearest ' + label, 'Pinakamalapit na ' + label), say: tr('nearest ' + label, 'pinakamalapit na ' + label), run: () => nearest(label, '', false) }]);
    }

    const PAGES = [
        [/\b(map|maps|mapa)\b/, 'map.html', ['the map', 'ang mapa']], [/\b(diary|journal|travel log)\b/, 'diary.html', ['your travel diary', 'ang travel diary mo']],
        [/\b(feed|newsfeed|news feed|tourism|tourist|turismo)\b/, 'feed.html', ['the Feed', 'ang Feed']], [/\b(photos?|gallery|albums?|larawan)\b/, 'photos.html', ['Photos', 'Photos']], [/\b(awards?|achievements?|badges?)\b/, 'awards.html', ['your achievements', 'ang mga achievement mo']],
        [/\b(profile|account)\b/, 'profile.html', ['your profile', 'ang profile mo']], [/\b(home|dashboard)\b/, 'dashboard.html', ['the dashboard', 'ang dashboard']],
        [/\b(search|explore)\b/, 'search.html', ['Search', 'Search']], [/\b(transparenc\w+|fares?)\b/, 'transparencies.html', ['the transparency page', 'ang transparency page']]
    ];

    const HELP_EN = 'I work offline and can do these inside TaraTol:\n' +
        '- Navigate: "take me to Bagasbas Beach", "take me home"\n' +
        '- Nearest by type: "nearest hospital", "nearest church", "nearest river", "nearest campsite", "nearest beach", "nearest resort to Labo"\n' +
        '- Lists: "list the hospitals", "list the churches", "list the rivers", "list the campsites"\n' +
        '- Albums: "create album Mercedes trip"\n' +
        '- Diary: "new diary entry"\n' +
        '- Pages: "open photos", "open feed", "show the map", "open settings"\n' +
        '- Places: "tell me about Calaguas Island", "history of Mercedes Fish Port", "what can I visit in Mercedes"\n' +
        '- Distance: "how far is Calaguas Island from Daet"\n' +
        '- Fare: "fare for 5 km" (from the simulated fare ledger), "is the blockchain real?"\n' +
        '- Chat: "stop talking", "clear chat", "speak Filipino" / "speak English"\n' +
        'Tap the mic and speak, or just type.';
    const HELP_FIL = 'Gumagana ako kahit offline at kaya kong gawin ito sa loob ng TaraTol:\n' +
        '- Navigate: "dalhin mo ako sa Bagasbas Beach", "dalhin mo ako sa bahay"\n' +
        '- Pinakamalapit: "pinakamalapit na ospital", "pinakamalapit na simbahan", "pinakamalapit na ilog", "pinakamalapit na beach"\n' +
        '- Listahan: "ilista ang mga ospital", "ilista ang mga simbahan"\n' +
        '- Album: "gumawa ng album Mercedes trip"\n' +
        '- Diary: "bagong diary entry"\n' +
        '- Mga page: "buksan ang photos", "buksan ang feed", "buksan ang mapa", "buksan ang settings"\n' +
        '- Mga lugar: "ano ang Calaguas Island", "kasaysayan ng Mercedes Fish Port", "ano ang puwedeng puntahan sa Mercedes"\n' +
        '- Layo: "gaano kalayo ang Calaguas Island mula sa Daet"\n' +
        '- Pamasahe: "pamasahe para sa 5 km" (mula sa simulated na fare ledger)\n' +
        '- Chat: "tumigil ka", "burahin ang chat", "magsalita ka ng English" / "magsalita ka ng Tagalog"\n' +
        'Pindutin ang mic at magsalita, o mag-type lang.';

    // ---------- place facts (what the place is + its history) from municipalities.json, same text as the detail page ----------
    let facts = null;
    async function getFacts() {
        if (facts) return facts;
        try {
            const d = await (await fetch('municipalities.json')).json(), f = { spots: [], towns: [] };
            try { const te = (JSON.parse(localStorage.getItem('taratol_admin_catalog')) || {}).towns || {}; d.forEach(t => { const e = te[t.id]; if (e) ['description', 'attractions', 'travelInfo'].forEach(k => { if (typeof e[k] === 'string' && e[k].trim()) t[k] = e[k]; }); }); } catch (e) { /* built-in text */ }
            try {   // spots the admin edited, hid or added (admin.html > Spots)
                const sp = (JSON.parse(localStorage.getItem('taratol_admin_catalog')) || {}).spots || {}, low = v => String(v).toLowerCase();
                const hid = new Set((Array.isArray(sp.hidden) ? sp.hidden : []).map(low)), ed = sp.edits && typeof sp.edits === 'object' ? sp.edits : {};
                const KEYS = ['about', 'culture'], good = v => typeof v === 'string';
                const patch = (s, e) => { const o = Object.assign({}, s); if (e && typeof e === 'object') KEYS.forEach(k => { if (k in e && good(e[k])) { if (e[k] === '') delete o[k]; else o[k] = e[k]; } }); return o; };
                d.forEach(t => { t.spots = (t.spots || []).filter(s => !hid.has(low(s.name))).map(s => patch(s, ed[s.name])); });
                (Array.isArray(sp.added) ? sp.added : []).forEach(a => {
                    const t = a && d.find(x => x.id === a.town);
                    if (t && typeof a.name === 'string' && a.name && !hid.has(low(a.name)) && !d.some(x => x.spots.some(s => low(s.name) === low(a.name)))) t.spots.push(patch({ name: a.name }, a));
                });
            } catch (e) { /* built-in spots */ }
            d.forEach(t => {
                f.towns.push({ name: t.name, description: t.description, attractions: t.attractions, spots: (t.spots || []).map(s => s.name) });
                (t.spots || []).forEach(s => f.spots.push({ name: s.name, town: t.name, about: s.about, culture: s.culture }));
            });
            return (facts = f);
        } catch (e) { return { spots: [], towns: [] }; }       // offline and not cached yet: try again next time
    }
    function findFact(query, f) {
        const q = norm(query).replace(/^(the|ang|si|ni|kay)\s+/, ''); if (q.length < 3) return null;
        const spot = f.spots.map(s => { const n = norm(s.name); return { s, sc: n === q ? 10 : (n.includes(q) ? 6 : (q.includes(n) && n.length >= 4 ? 5 : 0)) }; }).filter(x => x.sc).sort((a, b) => b.sc - a.sc)[0];
        if (spot) return { spot: spot.s };
        const town = f.towns.find(x => norm(x.name) === q || (q.length >= 4 && norm(x.name).includes(q)));
        return town ? { town } : null;
    }
    const quiet = text => { if (typeof window.addMessageBubble === 'function') window.addMessageBubble('AI', text); };   // shown, not read aloud

    async function tellAbout(hit, list) {
        if (hit.spot) {
            const sp = hit.spot, p = findPlaces(sp.name, list)[0];
            const body = sp.name + ' (' + sp.town + ')\n\n' + tr('The place: ', 'Ang lugar: ') + (sp.about || tr('not added yet.', 'wala pa.')) + '\n\n' + tr('History: ', 'Kasaysayan: ') + (sp.culture || tr('not added yet.', 'wala pa.'));
            const chips = [{ label: tr('Open full details', 'Buksan ang buong detalye'), run: () => goTo('detail.html#spot=' + encodeURIComponent(sp.name) + '&town=' + encodeURIComponent(sp.town), 200) }];
            if (p) chips.unshift({ label: tr('Navigate to ', 'Pumunta sa ') + p.name, run: () => startNav(p) });
            if (voice() === 'fil-PH') { quiet(body); return say('Iyan ang paglalarawan ng ' + sp.name + '. Nasa English ito, kaya hindi ko binasa nang malakas.', chips); }
            return say(body, chips);
        }
        const t = hit.town;
        const chips = t.spots.slice(0, 4).map(n => ({ label: tr('About ', 'Tungkol sa ') + n, say: n, run: () => handle(tr('tell me about ', 'ano ang ') + n) }));
        const body = t.name + ': ' + (t.description || '') + (t.attractions ? '\n' + tr('Attractions: ', 'Mga atraksyon: ') + t.attractions : '');
        if (voice() === 'fil-PH') { quiet(body); return say('Iyan ang paglalarawan ng ' + t.name + '. Nasa English ito, kaya hindi ko binasa nang malakas.', chips); }
        return say(body, chips);
    }

    // "how far is Calaguas Island from Daet", "how far is Bagasbas Beach" (from home, or your location)
    async function distance(rest, list) {
        const parts = rest.split(/\s+(?:from|and|to|mula sa|mula|at)\s+/);
        const A = findPlaces(parts[0].replace(/^(the|ang)\s+/, ''), list);
        if (!A.length) return say(tr("I couldn't find that place. Try the name of a town, resort or beach.", 'Hindi ko makita ang lugar na iyon. Subukan ang pangalan ng bayan, resort o beach.'));
        let b = null, label = '';
        if (parts[1]) {
            const B = findPlaces(parts[1].replace(/^(the|ang)\s+/, ''), list);
            if (!B.length) return say(tr("I couldn't find the second place.", 'Hindi ko makita ang pangalawang lugar.'));
            b = B[0]; label = b.name;
        } else {
            b = home(); label = tr('your home', 'bahay mo');
            if (!b) { try { b = await userPos(); label = tr('your location', 'kinaroroonan mo'); } catch (e) { return say(tr('Tell me the second place, for example "how far is Calaguas Island from Daet", or set your Home Address in Settings.', 'Sabihin ang pangalawang lugar, halimbawa "gaano kalayo ang Calaguas Island mula sa Daet", o itakda ang Home Address sa Settings.')); } }
        }
        const a = A[0], d = km(a, b);
        say(tr(a.name + ' is about ' + fmtKm(d) + ' from ' + label + ' in a straight line. Roads wind, so the real trip is longer.', 'Mga ' + fmtKm(d) + ' ang layo ng ' + a.name + ' mula sa ' + label + ' kung diretso. Paliko-liko ang daan kaya mas malayo ang aktwal na biyahe.'),
            [{ label: tr('Navigate to ', 'Pumunta sa ') + a.name, run: () => startNav(a) }]);
    }

    // "fare for 5 km": answered from the fare ledger (a SIMULATION kept on this device, not official fares)
    async function fareFor(d) {
        if (!window.TTChain) await loadScript('fare-engine.js');
        const E = window.TTChain;
        if (!E) return say(tr("The fare ledger isn't available right now.", 'Hindi available ang fare ledger ngayon.'));
        try { await E.ready; } catch (e) { /* quote() explains */ }
        const q = E.quote(d); if (!q.ok) return say(q.reason);
        const lines = q.rows.map(r => '- ' + r.mode + ': \u20b1' + r.min.toFixed(2) + (r.max > r.min ? ' to \u20b1' + r.max.toFixed(2) : '') + (r.discMin != null ? ' (student/senior/PWD: \u20b1' + r.discMin.toFixed(2) + ')' : '')).join('\n');
        say(tr('Estimated fare for ' + d + ' km (fare guide only, not an official fare):\n', 'Tinatayang pamasahe para sa ' + d + ' km (gabay lang, hindi opisyal na pamasahe):\n') + lines,
            [{ label: tr('Open fare ledger', 'Buksan ang fare ledger'), run: () => goTo('transparencies.html', 200) }]);
    }

    // ---------- the brain ----------
    async function handle(raw) {
        const text = String(raw || '').trim(); const t = norm(text);
        if (!t) return;
        // budget suggestions from the admin's fares and entrance fees
        const money = text.replace(/,/g, '').match(/(?:₱|php|budget\D{0,12})\s*(\d+)|(\d+)\s*(?:pesos|php|budget)/i);
        if (money) {
            if (!window.TTSpots) { say('Open the Home page, then ask me about your budget again.'); return; }
            const max = +(money[1] || money[2]), cost = v => { v = String(v || '').replace(/,/g, ''); if (/^\s*free/i.test(v)) return 0; const m = v.match(/(?:₱|php)\s*(\d+)/i) || v.match(/^\s*(\d+)\s*$/); return m ? +m[1] : null; };
            const fit = (await window.TTSpots()).map(s => { const a = cost(s.transit), b = cost(s.fee); return a === null || b === null ? null : { n: s.name, town: s.town, c: a + b }; }).filter(x => x && x.c <= max).sort((a, b) => a.c - b.c).slice(0, 5);
            say(fit.length ? 'Within ₱' + max + ' per person: ' + fit.map(x => x.n + ' in ' + x.town + ' (about ₱' + x.c + ')').join('; ') + '. Check current prices before you go.' : 'I found no spot with a saved fare and entrance fee within ₱' + max + '.');
            return;
        }
        // Controls the web admin set (admin.html > Tara AI): on/off, blocked topics, custom answers
        const AD = (() => { try { return (JSON.parse(localStorage.getItem('taratol_admin_catalog')) || {}).tara || {}; } catch (e) { return {}; } })();
        const has = k => { const w = norm(k); return !!w && (' ' + t + ' ').includes(' ' + w + ' '); };
        if (AD.enabled === false) return say(tr('Tara AI is not available right now.', 'Hindi muna available si Tara AI ngayon.'));
        if ((AD.blocked || []).some(has)) return say(tr("Sorry, I can't help with that topic.", 'Pasensya na, hindi ko matutulungan ang paksang iyon.'));
        const custom = (AD.answers || []).find(a => a && a.answer && (a.keys || []).some(has));
        if (custom) return say(custom.answer);
        const list = await getPlaces();

        if (/^(hi|hello|hey|good (morning|afternoon|evening)|kumusta|mabuhay|magandang (umaga|hapon|gabi))\b/.test(t) && t.split(' ').length <= 4) return say(tr("Hi! I'm Tara. Tell me where you'd like to go, or ask for the nearest resort.", 'Kumusta! Ako si Tara. Sabihin mo kung saan ka pupunta, o itanong ang pinakamalapit na resort.'));
        if (/\b(help|what can you do|commands|ano kaya mo|tulong)\b/.test(t)) return say(tr(HELP_EN, HELP_FIL));
        if (/\b(thanks|thank you|salamat)\b/.test(t)) return say(tr("You're welcome! Ask me anytime.", 'Walang anuman! Magtanong ka lang kahit kailan.'));

        // 0) settings and home
        if (/\b(settings?|set (my )?home|home address|voice option|change (my )?home|itakda ang bahay|baguhin ang bahay)\b/.test(t)) { say(tr('Opening Settings.', 'Binubuksan ang Settings.')); return openSettings(); }
        if (/\b(go home|take me home|bring me home|navigate home|drive me home|dalhin mo ako sa bahay|dalhin ako sa bahay|ihatid mo ako|umuwi|pauwi|uwi na)\b/.test(t) || /\b(navigate|route|directions?|dalhin|punta|pumunta)\b.*\b(to )?(my )?(home|bahay)\b$/.test(t)) return goHome();

        // 0b) small helpers: stop talking, clear the chat, change language
        if (/^(stop|tigil|tumigil|quiet|tahimik)( (talking|speaking|reading|na))?$/.test(t) || /\b(stop|tigil|tumigil)\b.*\b(talking|speaking|reading|voice|magsalita|pagsasalita|pagbabasa)\b/.test(t)) {
            try { window.TaraVoice && window.TaraVoice.cancel(); } catch (e) { /* ignore */ }
            return say(tr('Okay, I stopped talking.', 'Sige, tumigil na ako sa pagsasalita.'));
        }
        if (/\b(clear|reset|erase|delete|burahin|linisin)\b.*\b(chat|conversation|usapan)\b/.test(t)) {
            if (typeof window.clearChat === 'function') window.clearChat();
            return say(tr('Chat cleared. How can I help?', 'Nabura na ang chat. Ano ang maitutulong ko?'));
        }
        const lang = t.match(/\b(?:speak|talk|reply|respond|answer|use|switch(?: to)?|change(?: to)?|gamitin|magsalita(?: ka)?(?: ng)?|mag)\b.*\b(filipino|tagalog|english|ingles)\b/);
        if (lang && !/\b(navigate|take me|nearest|album|diary)\b/.test(t)) {
            const fil = /filipino|tagalog/.test(lang[1]);
            try { localStorage.setItem('taratol_set:' + sess(), JSON.stringify(Object.assign({}, settings(), { voice: fil ? 'fil-PH' : 'en-PH' }))); } catch (e) { /* ignore */ }
            return say(fil ? 'Sige, Filipino/Tagalog na ang gagamitin ko mula ngayon.' : "Okay, I'll use English from now on.");
        }

        // 0c) fares (from the simulated fare ledger), distance, what is the ledger
        const rawL = text.toLowerCase().replace(/,(?=\d{3}\b)/g, '');
        let fm = rawL.match(/\b(?:fare|pamasahe|magkano)\b.*?(\d+(?:[.,]\d+)?)\s*(?:km|kms|kilometers?|kilometres?|kilometro)\b/) || rawL.match(/(\d+(?:[.,]\d+)?)\s*(?:km|kms|kilometers?|kilometres?|kilometro)\b.*\b(?:fare|pamasahe|magkano)\b/);
        if (fm) return fareFor(parseFloat(fm[1].replace(',', '.')));
        if (/\b(how much|magkano|what is|what s|whats|ano ang)\b.*\b(fare|pamasahe)\b/.test(t) && !/\b(open|show|buksan)\b/.test(t))
            return say(tr('Tell me the distance and I will work out the fare, for example "fare for 5 km".', 'Sabihin ang layo at kukuwentahin ko ang pamasahe, halimbawa "pamasahe para sa 5 km".'));
        if (/\b(blockchain|ledger)\b/.test(t) && /\b(what|explain|real|fake|simulat\w+|ano|totoo|paano)\b/.test(t) && !/\b(open|show|buksan)\b/.test(t))
            return say(tr('The fare blockchain is a SIMULATION. Your browser builds a small chain of blocks, each holding the hash of the one before, and adds a new block about every 30 seconds so you can see how a ledger works. There is no public network, nothing is shared, and the fares are not official.',
                'Ang fare blockchain ay SIMULATION. Gumagawa ang browser mo ng maliit na chain ng mga block na may hash ng nauna, at nagdadagdag ng bagong block kada 30 segundo para makita kung paano gumagana ang ledger. Walang public network, walang nakikibahagi, at hindi opisyal ang mga pamasahe.'),
                [{ label: tr('Open fare ledger', 'Buksan ang fare ledger'), run: () => goTo('transparencies.html', 200) }]);
        const far = t.match(/\b(?:how far(?: is| to)?|distance(?: between| from| to| of)?|gaano kalayo(?: ang)?|layo(?: ng| ni| ang)?)\s+(.+)$/);
        if (far && !/\b(nearest|closest|pinakamalapit)\b/.test(t)) return distance(far[1], list);

        // 0d) "tell me about X" / "history of X": what the place is and its history; "what can I visit in <town>"
        const ab = t.match(/^(?:tell me (?:more )?about|tell me|about|what is|what s|whats|what about|describe|the history of|history of|history|ano ang|ano yung|kasaysayan ng|kasaysayan ni|sabihin mo ang tungkol sa|tungkol sa)\s+(.+)$/);
        if (ab && !/\b(nearest|closest|near|nearby|fare|album|diary|photos?|settings?|map|ledger|blockchain)\b/.test(ab[1])) {
            const hit = findFact(ab[1], await getFacts());
            if (hit) return tellAbout(hit, list);
        }
        const twn = TOWNS.find(x => new RegExp('\\b' + norm(x) + '\\b').test(t));
        if (twn && /\b(visit|see|attractions?|spots?|places?|puntahan|pasyalan|tourist|sights?|things to do|mapuntahan|what(?: is|s)? in|ano ang nasa)\b/.test(t) && !/\b(nearest|closest|navigate|take me|dalhin)\b/.test(t)) {
            const town = (await getFacts()).towns.find(x => norm(x.name) === norm(twn));
            if (town) {
                const chips = town.spots.slice(0, 4).map(n => ({ label: tr('About ', 'Tungkol sa ') + n, say: n, run: () => handle(tr('tell me about ', 'ano ang ') + n) }));
                return say(tr('In ' + town.name + ' you can visit: ', 'Sa ' + town.name + ' puwede mong puntahan: ') + (town.attractions || town.spots.join(', ')) + (town.spots.length ? tr('\nSpots with photos and history: ', '\nMga lugar na may larawan at kasaysayan: ') + town.spots.join(', ') + '.' : ''), chips);
            }
        }

        // 1) nearest ...
        let m = t.match(/\b(nearest|closest|nearby|near me|pinakamalapit|malapit)\b(.*)/);
        if (m || /\bnear\b/.test(t)) {
            const rest = m ? m[2] : t;
            const known = rest.match(TAG_RE) || rest.match(/\b(waterfalls?|falls|springs?|islands?|towns?|municipalit\w+|farms?|gardens?|spots?|places?|stays?|accommodations?|matutuluyan|bayan)\b/);
            const guess = (rest.replace(/\b(to|me|the|a|an|from|in|near|around|of|sa|my|here|location|na|ng|mga|ang|ko|ako)\b/g, ' ').trim().split(' ')[0]) || 'resort';
            const term = known ? known[1] : guess;
            const around = (rest.match(/\b(?:to|from|near|around|in|sa)\s+(?!me\b)([a-z0-9' ]+)$/) || [])[1] || '';
            const go = /\b(navigate|navigation|take me|bring me|guide me|drive me|directions?|route|go|pumunta|dalhin)\b/.test(t);
            return nearest(term, around.replace(/\b(me|here|my location|the)\b/g, '').trim(), go);
        }

        // 2) create / add album
        m = t.match(/\b(?:create|add|make|new|start|gumawa(?: ng)?|magdagdag(?: ng)?|lumikha(?: ng)?)\b\s*(?:a |an |new )?\balbum\b\s*(?:called|named|for|of)?\s*(.*)$/) || t.match(/\balbum\b\s*(?:called|named)\s+(.+)$/);
        if (m) {
            const name = (m[1] || '').replace(/^(called|named)\s+/, '').trim();
            if (!name) return say(tr('What should the album be called? Say for example "create album Daet trip".', 'Ano ang ipapangalan sa album? Sabihin halimbawa ang "gumawa ng album Daet trip".'));
            const pretty = text.replace(/^.*?\balbum\b\s*(called|named|for|of)?\s*/i, '').trim() || name;
            return addAlbum(pretty.charAt(0).toUpperCase() + pretty.slice(1));
        }

        // 3) new diary entry
        if (/\b(new|add|write|create|bagong|sumulat|gumawa)\b.*\b(diary|journal)\b|\b(diary|journal)\b.*\b(new|add|write|bago)\b/.test(t)) {
            say(tr('Opening a new diary entry.', 'Binubuksan ang bagong diary entry.')); try { sessionStorage.setItem('taratol_open_new', '1'); } catch (e) { /* ignore */ }
            return goTo('diary.html#new');
        }

        // 4) lists by tag ("list the hospitals") and towns
        const listAsk = /\b(list|show|what|which|name|all|ilista|anong|anu-ano|mga)\b/.test(t) && !/\b(take me|navigate|directions?|go to|dalhin|pumunta)\b/.test(t);
        const tagWord = t.match(TAG_RE);
        if (listAsk && tagWord && !/\b(open|buksan)\b/.test(t)) { const tg = termTags(tagWord[1]); if (tg) return listTag(tg); }
        if (/\b(list|show|what are|name|ilista)\b.*\b(towns|municipalities|bayan)\b|\b(towns|municipalities)\b/.test(t) && !/\b(nearest|navigate|take me)\b/.test(t))
            return say(tr('Camarines Norte has 12 municipalities: ', 'May 12 bayan ang Camarines Norte: ') + TOWNS.join(', ') + tr('. Say "take me to" and any of them.', '. Sabihin ang "dalhin mo ako sa" at alinman sa mga ito.'));

        // 5) navigate / directions
        m = t.match(/\b(?:navigate|navigation|route|directions?|take me|bring me|guide me|drive me|go|going|head|pumunta|dalhin mo ako|dalhin ako|puntahan|punta)\b\s*(?:me\s+)?(?:to|towards|toward|sa|papuntang|papunta sa|kay)?\s*(.*)$/);
        if (m && /\b(navigate|navigation|route|directions?|take|bring|guide|drive|go|going|head|pumunta|dalhin|puntahan|punta)\b/.test(t)) {
            const dest = (m[1] || '').replace(/^(the|a|an|ang)\s+/, '').trim();
            if (dest) {
                const found = findPlaces(dest, list);
                if (found.length === 1) return startNav(found[0]);
                if (found.length > 1) return chooseOne(found, startNav);
                const page = PAGES.find(([re]) => re.test(dest));
                if (page) { say(tr('Opening ', 'Binubuksan ang ') + page[2][voice() === 'fil-PH' ? 1 : 0] + '.'); return goTo(page[1]); }
                return say(tr("I couldn't find \"" + dest + '" in my places. Try the name of a town, resort or beach, for example "take me to Calaguas Island".',
                    'Hindi ko makita ang "' + dest + '" sa mga lugar ko. Subukan ang pangalan ng bayan, resort o beach, halimbawa "dalhin mo ako sa Calaguas Island".'));
            }
            return say(tr('Where would you like to go? Say for example "take me to Bagasbas Beach".', 'Saan mo gustong pumunta? Sabihin halimbawa ang "dalhin mo ako sa Bagasbas Beach".'));
        }

        // 6) open a page
        m = t.match(/\b(open|show|see|view|check|buksan|bukas|ipakita)\b\s*(.*)$/);
        if (m) {
            const page = PAGES.find(([re]) => re.test(m[2]));
            if (page) { say(tr('Opening ', 'Binubuksan ang ') + page[2][voice() === 'fil-PH' ? 1 : 0] + '.'); return goTo(page[1]); }
        }

        // 6b) adding photos happens on the Photos page (needs the device's file picker)
        if (/\b(add|upload|put|save|magdagdag)\b.*\b(photos?|pictures?|images?|larawan)\b/.test(t)) {
            say(tr('Photos are added from the Photos page: open an album or tap "+ Add Album" and pick your pictures.', 'Sa Photos page nagdaragdag ng larawan: buksan ang album o pindutin ang "+ Add Album" at pumili ng mga larawan.'), [{ label: tr('Open Photos', 'Buksan ang Photos'), run: () => goTo('photos.html', 200) }]);
            return;
        }

        // 7) just a place name -> say what it is (with its tags) and offer navigation
        const found = findPlaces(t, list);
        if (found.length) {
            const nav = p => ({ label: tr('Navigate to ', 'Pumunta sa ') + p.name, run: () => startNav(p) });
            const about = p => p.name + (p.kind === 'Town center' ? tr(' is one of the 12 towns of Camarines Norte.', ' ay isa sa 12 bayan ng Camarines Norte.') : tr(' is in ', ' ay nasa ') + p.town + (p.tags.length ? ' [' + p.tags.join(', ') + ']' : '') + '.') + (p.approx ? '\n' + tr('Its pin is approximate (town center).', 'Tinatayang lokasyon lang ang pin nito (sentro ng bayan).') : '') + '\n' + tr('Want directions?', 'Gusto mo ba ng direksyon?');
            if (found.length === 1) return say(about(found[0]), [nav(found[0])]);
            return chooseOne(found, p => say(about(p), [nav(p)]));
        }

        say(tr("Sorry, I only handle things inside TaraTol while offline: navigation, nearest places, albums, the diary and opening pages. Say \"help\" to see examples.",
            'Pasensya na, ang kaya ko lang habang offline ay nasa loob ng TaraTol: navigation, pinakamalapit na lugar, album, diary at pagbubukas ng mga page. Sabihin ang "help" para sa mga halimbawa.'));
    }

    // Called by ai.js (and so by the chat's Send button). Never throws.
    window.TaraAI = { reply: async text => { try { window.TaraAI._voiceStart && window.TaraAI._voiceStart(); await handle(text); } catch (e) { say(tr('Something went wrong on my side. Please try again.', 'May nangyaring mali sa akin. Pakisubukan ulit.')); } } };

    // ---------- microphone (speech to text) ----------
    // Tap the mic, say a command, stop talking: the words appear in the box and are sent. The mic always stops by
    // itself (when you finish speaking, after 7 s of silence, or after 20 s at most) so it can never listen forever.
    // Because it is meant for hands-free use while travelling, Tara reads her answer aloud when you used the mic.
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null, listening = false, pendingVoice = false;
    let silenceT = 0, maxT = 0, stopT = 0;

    function setMic(on, ready) {                          // on + !ready = starting up (don't speak yet), on + ready = speak now
        listening = on;
        const b = document.getElementById('taraMic'); if (!b) return;
        b.classList.toggle('listening', on && ready); b.classList.toggle('starting', on && !ready); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.title = on ? (ready ? 'Listening... tap to stop' : 'Getting ready...') : 'Speak a command';
        const i = document.getElementById('chatInput'); if (i) i.placeholder = on ? (ready ? tr('Listening... speak now', 'Nakikinig... magsalita na') : tr('Getting ready...', 'Naghahanda...')) : tr('Ask Tara or tap the mic', 'Tanungin si Tara o pindutin ang mic');
    }
    function cue() {                                      // short beep + buzz the moment the mic is really open
        try { navigator.vibrate && navigator.vibrate(40); } catch (e) { /* ignore */ }
        try {
            const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
            const c = new C(), o = c.createOscillator(), g = c.createGain();
            o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(c.destination); o.start();
            setTimeout(() => { try { o.stop(); c.close(); } catch (e) { /* ignore */ } }, 120);
        } catch (e) { /* ignore */ }
    }
    const clearTimers = () => { clearTimeout(silenceT); clearTimeout(maxT); clearTimeout(stopT); };
    function killRec() {                                  // make sure nothing keeps listening
        clearTimers();
        if (rec) { const r = rec; rec = null; r.onresult = r.onerror = r.onend = r.onspeechend = null; try { r.abort(); } catch (e) { /* already stopped */ } }
        setMic(false);
    }
    function stopListening() {                            // ask nicely, then force it if the browser doesn't end
        if (!rec) return setMic(false);
        try { rec.stop(); } catch (e) { /* ignore */ }
        clearTimeout(stopT); stopT = setTimeout(() => { const r = rec; if (r) { r.onend && r.onend(); } }, 1500);
    }

    function startListening(useLocal) {
        if (!SR) return say(tr("Voice commands aren't supported in this browser. Try Chrome or Edge, or type your command.", "Hindi suportado ng browser na ito ang voice command. Subukan ang Chrome o Edge, o mag-type."));
        killRec();
        try { window.TaraVoice ? window.TaraVoice.cancel() : window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        let heard = '', failed = '', done = false, opened = false;
        const r = new SR(); rec = r;
        r.lang = 'en-PH'; r.interimResults = true;   // the mic is for the person talking (English / Taglish); the Voice Option is Tara's own voice
        r.continuous = false; r.maxAlternatives = 1;
        if (useLocal) { try { r.processLocally = true; } catch (e) { /* not supported */ } }
        const ready = () => {                             // the mic is really open: now it is safe to talk
            if (opened || rec !== r) return; opened = true;
            clearTimeout(stopT); setMic(true, true); cue();
            silenceT = setTimeout(stopListening, 7000);   // nobody spoke
            maxT = setTimeout(stopListening, 20000);      // hard limit
        };
        r.onaudiostart = ready; r.onstart = () => { /* wait for audiostart */ };
        r.onresult = e => {
            ready(); clearTimeout(silenceT);
            heard = Array.from(e.results).map(x => x[0].transcript).join(' ');
            const i = document.getElementById('chatInput'); if (i) i.value = heard;
            if (e.results[e.results.length - 1].isFinal) stopListening();
        };
        r.onspeechend = () => stopListening();
        r.onerror = e => { failed = e.error || 'error'; };
        r.onend = () => {
            if (done) return; done = true;
            const same = rec === r; clearTimers(); if (same) rec = null; setMic(false);
            if (!same) return;
            if (failed === 'network' && !useLocal && 'processLocally' in r) return startListening(true);   // offline: try on-device recognition
            if (failed === 'language-not-supported' && useLocal) return say(tr("Offline voice needs the speech pack for this language on this device, so I can't hear you without internet. You can still type your command.", "Kailangan ng offline voice ng speech pack ng wikang ito sa device mo, kaya hindi kita marinig nang walang internet. Maaari ka pa ring mag-type."));
            if (failed === 'not-allowed' || failed === 'service-not-allowed') return say(tr('I need microphone permission to hear you. Allow the mic for this site, then tap the mic again.', 'Kailangan ko ng pahintulot sa mikropono. Payagan ang mic para sa site na ito, tapos pindutin ulit ang mic.'));
            if (failed === 'network') return say(tr("This browser's voice recognition needs a connection right now. You can still type your command.", "Kailangan ng koneksyon ng voice recognition ng browser na ito ngayon. Maaari ka pa ring mag-type."));
            if (failed === 'audio-capture') return say(tr("I can't find a microphone on this device.", "Walang nakitang mikropono sa device na ito."));
            const i = document.getElementById('chatInput');
            if (heard.trim()) { if (i) i.value = heard.trim(); pendingVoice = true; if (typeof window.sendMessage === 'function') window.sendMessage(); }
            else if (failed !== 'aborted') say(opened ? tr("I didn't hear anything. Tap the mic and try again.", "Wala akong narinig. Pindutin ulit ang mic.") : tr("The mic didn't start. Tap it again and wait for the beep before speaking.", "Hindi nagsimula ang mic. Pindutin ulit at hintayin ang beep bago magsalita."));
        };
        try { r.start(); setMic(true, false); } catch (e) { killRec(); return; }
        stopT = setTimeout(() => { if (!opened) stopListening(); }, 5000);   // never get stuck on "Getting ready"
    }
    window.toggleTaraMic = function () {
        try { window.TaraVoice ? window.TaraVoice.cancel() : window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        if (listening) return stopListening();
        startListening(false);
    };
    // Leaving the page, hiding the tab or closing the chat must switch the mic off. Collapsing the chat does NOT stop Tara's voice: she finishes speaking.
    document.addEventListener('visibilitychange', () => { if (document.hidden) killRec(); });
    window.addEventListener('pagehide', killRec);
    document.addEventListener('DOMContentLoaded', () => {
        if (!SR) { const b = document.getElementById('taraMic'); if (b) b.style.display = 'none'; }
        const cp = document.getElementById('chatPanel');
        if (cp && window.MutationObserver) new MutationObserver(() => { if (cp.classList.contains('hidden')) killRec(); }).observe(cp, { attributes: true, attributeFilter: ['class'] });
    });

    // ---------- reading answers aloud (only after a spoken command) ----------
    let speakNow = false;
    // Voice Option = how TARA sounds and replies. A real Filipino voice is used when the device has one; if not, the
    // closest-sounding voice (Indonesian / Malay / Spanish read Tagalog spelling far better than an English voice does).
    const isFilVoice = v => /^(fil|tl)([-_]|$)/i.test(v.lang) || /filipino|tagalog/i.test(v.name);
    function pickSpeechVoice() {
        let vs = []; try { vs = window.speechSynthesis.getVoices() || []; } catch (e) { return null; }
        if (voice() === 'fil-PH') return vs.find(isFilVoice) || vs.find(v => /^id[-_]/i.test(v.lang)) || vs.find(v => /^ms[-_]/i.test(v.lang)) || vs.find(v => /^es[-_]/i.test(v.lang)) || null;
        return vs.find(v => /^en[-_]PH/i.test(v.lang)) || vs.find(v => /^en[-_]/i.test(v.lang)) || null;
    }
    try { if (window.speechSynthesis) { window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged = () => { /* voices are read fresh on every sentence */ }; } } catch (e) { /* ignore */ }
    function speak(text) {
        if (!speakNow) return;
        if (window.TaraVoice) { window.TaraVoice.speak(String(text).slice(0, 400), false); return; }   // native Filipino voice (see tara-voice.js)
        if (!window.speechSynthesis) return;
        try {
            const u = new SpeechSynthesisUtterance(String(text).replace(/\s*\n\s*/g, '. ').slice(0, 280));
            const v = pickSpeechVoice();
            if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); } else u.lang = voice();
            u.rate = 1; window.speechSynthesis.speak(u);
        } catch (e) { /* ignore */ }
    }
    window.TaraAI._voiceStart = () => { speakNow = pendingVoice; pendingVoice = false; };
})();
