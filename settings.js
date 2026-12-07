// TaraTol settings: Home address (shown as a house pin on the maps, can be changed once a week) and Voice option
// (Filipino/Tagalog or English (Philippines)) for Tara's mic and spoken replies. Saved per signed-in user in this browser.
// Plain script, no rebuild needed. Opened from Profile > Settings (profile.html#settings opens it directly).
(function () {
    'use strict';
    const WEEK = 7 * 24 * 60 * 60 * 1000;
    const user = () => { try { return localStorage.getItem('taratol_session') || 'guest'; } catch (e) { return 'guest'; } };
    const KEY = () => 'taratol_set:' + user();
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY())) || {}; } catch (e) { return {}; } };
    const write = o => { try { localStorage.setItem(KEY(), JSON.stringify(o)); return true; } catch (e) { return false; } };
    const fmtDate = ts => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const T = {
        getHome: () => { const h = read().home; return h && isFinite(h.lat) && isFinite(h.lon) ? h : null; },
        canChangeHome: () => { const h = read().home; return !h || Date.now() >= (h.setAt || 0) + WEEK; },
        nextHomeChange: () => { const h = read().home; return h ? (h.setAt || 0) + WEEK : 0; },
        setHome: (name, lat, lon) => {
            if (!T.canChangeHome()) return { ok: false, reason: 'locked' };
            if (!isFinite(lat) || !isFinite(lon)) return { ok: false, reason: 'invalid' };
            const s = read(); s.home = { name: String(name || 'Home').trim().slice(0, 60) || 'Home', lat: +lat, lon: +lon, setAt: Date.now() };
            return write(s) ? { ok: true } : { ok: false, reason: 'storage' };
        },
        getVoice: () => read().voice === 'fil-PH' ? 'fil-PH' : 'en-PH',
        // which speech voice this device will use for Tara in the chosen language (exact = a real Filipino voice)
        voiceInfo: v => {
            let vs = []; try { vs = window.speechSynthesis ? (window.speechSynthesis.getVoices() || []) : []; } catch (e) { vs = []; }
            if (v === 'fil-PH') {
                const exact = vs.find(x => /^(fil|tl)([-_]|$)/i.test(x.lang) || /filipino|tagalog/i.test(x.name));
                if (exact) return { voice: exact, exact: true };
                return { voice: vs.find(x => /^id[-_]/i.test(x.lang)) || vs.find(x => /^ms[-_]/i.test(x.lang)) || vs.find(x => /^es[-_]/i.test(x.lang)) || null, exact: false };
            }
            return { voice: vs.find(x => /^en[-_]PH/i.test(x.lang)) || vs.find(x => /^en[-_]/i.test(x.lang)) || null, exact: true };
        },
        setVoice: v => { const s = read(); s.voice = v === 'fil-PH' ? 'fil-PH' : 'en-PH'; return write(s); }
    };

    // ---------- vector icons (no emoji) ----------
    const svg = (inner, px, st) => '<svg viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-3px;flex-shrink:0' + (st || '') + '">' + inner + '</svg>';
    const IC = {
        house: px => svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>', px || 16, ';margin-right:6px'),
        nav: px => svg('<path d="M3 11.5L21 3l-8.5 18-2.3-7.2z"/>', px || 14, ';margin-right:5px'),
        speaker: px => svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>', px || 16, ';margin-right:6px'),
        play: px => svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', px || 12, ';margin-right:5px')
    };

    // ---------- home pin on a Leaflet map ----------
    let homeMarker = null;
    T.addHomeMarker = function (map) {
        if (!window.L || !map) return;
        if (homeMarker) { try { map.removeLayer(homeMarker); } catch (e) { /* ignore */ } homeMarker = null; }
        const h = T.getHome(); if (!h) return;
        const icon = L.divIcon({ className: 'tts-home-pin', html: '<span>' + IC.house(18) + '</span>', iconSize: [34, 34], iconAnchor: [17, 17] });
        homeMarker = L.marker([h.lat, h.lon], { icon, zIndexOffset: 1200, title: 'Home: ' + h.name, keyboard: true }).addTo(map);
        const d = document.createElement('div');
        d.innerHTML = '<div style="font-weight:700;font-size:13px;color:#063B46">' + IC.house(14) + 'Home</div><div style="font-size:12px;color:#475569;margin-top:2px">' + esc(h.name) + '</div>' +
            '<a href="map.html#spot=' + encodeURIComponent('Home - ' + h.name) + '&lat=' + h.lat + '&lon=' + h.lon + '&nav=1" style="display:inline-flex;align-items:center;margin-top:8px;background:#6AF0F2;color:#06424D;font:700 11px Inter,sans-serif;padding:7px 12px;border-radius:999px;text-decoration:none">' + IC.nav(13) + 'Navigate home</a>';
        homeMarker.bindPopup(d);
    };

    // ---------- styles ----------
    function css() {
        if (document.getElementById('ttsCss')) return;
        const st = document.createElement('style'); st.id = 'ttsCss';
        st.textContent = [
            '.tts-home-pin span{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:#fff;border:3px solid #0e7c86;color:#0e7c86;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
            '.tts-ov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;font-family:Inter,system-ui,sans-serif}',
            '.tts-card{background:#fff;color:#0f2a30;width:100%;max-width:380px;max-height:92dvh;overflow-y:auto;border-radius:22px;padding:18px 18px 16px;box-shadow:0 20px 50px rgba(0,0,0,.45)}',
            '.tts-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.tts-h h2{font:700 20px "Playfair Display",Georgia,serif;margin:0}',
            '.tts-x{font-size:26px;line-height:1;color:#64748b;background:none;border:0;cursor:pointer;padding:0 4px}',
            '.tts-sec{border-top:1px solid #e5e7eb;margin-top:12px;padding-top:12px}.tts-sec h3{font:700 14px Inter,sans-serif;margin:0 0 6px;color:#063B46}',
            '.tts-note{font-size:12px;color:#64748b;line-height:1.45;margin:4px 0 8px}.tts-lock{background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:12px;padding:8px 10px;font-size:12px;margin:6px 0 8px}',
            '.tts-in{width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:12px;padding:9px 12px;font-size:14px;background:#fff;color:#0f2a30}.tts-in:focus{outline:none;border-color:#0e7c86}.tts-in:disabled{background:#f3f4f6;color:#9ca3af}',
            '.tts-inline .tts-card{max-width:none;max-height:none;box-shadow:none}',
            '@media(min-width:1024px){#ttsSearch{width:65%}}',
            '#ttsMap{height:170px;border-radius:14px;margin:8px 0;background:#e2e8f0;overflow:hidden}',
            '.tts-res{display:flex;flex-direction:column;gap:2px;margin-top:6px;max-height:130px;overflow-y:auto}.tts-res button{text-align:left;background:#f1f5f9;border:0;border-radius:10px;padding:7px 10px;font-size:13px;color:#0f2a30;cursor:pointer}.tts-res small{color:#64748b}',
            '.tts-row{display:flex;gap:8px;margin-top:8px}.tts-btn{border:0;border-radius:999px;padding:10px 14px;font:700 13px Inter,sans-serif;cursor:pointer;background:#e5e7eb;color:#334155}.tts-btn.pri{background:#0e7c86;color:#fff;flex:1}.tts-btn:disabled{opacity:.45;cursor:not-allowed}',
            '.tts-opt{display:flex;align-items:center;gap:10px;border:1px solid #d1d5db;border-radius:12px;padding:10px 12px;margin-top:6px;cursor:pointer;font-size:14px}.tts-opt input{accent-color:#0e7c86;width:18px;height:18px}.tts-opt.on{border-color:#0e7c86;background:#ecfeff}',
            '.tts-msg{font-size:12px;font-weight:600;min-height:16px;margin-top:6px}.tts-ok{color:#166534}.tts-err{color:#991b1b}',
            '.tts-ab{display:flex;gap:12px;align-items:center;margin:2px 0 10px}.tts-logo{width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#38C5C8,#e6d36a);color:#063B46;display:flex;align-items:center;justify-content:center;flex:none}',
            '.tts-ab b{font:700 16px "Playfair Display",Georgia,serif;color:#063B46}.tts-ab span.sub{display:block;font-size:12px;color:#334155;margin-top:1px}',
            '.tts-dl{margin:0;border:1px solid rgba(6,59,70,.25);border-radius:12px;overflow:hidden;background:rgba(255,255,255,.45)}.tts-dl div{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;font-size:13px}.tts-dl div+div{border-top:1px solid rgba(6,59,70,.15)}.tts-dl dt{color:#334155}.tts-dl dd{margin:0;font-weight:600;text-align:right}',
            '.tts-copy{font-size:12px;color:#334155;text-align:center;margin:10px 0 0}'
        ].join('');
        document.head.appendChild(st);
    }
    function loadLeaflet() {
        return new Promise(res => {
            if (window.L) return res(true);
            const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
            const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => res(!!window.L); s.onerror = () => res(false); document.head.appendChild(s);
        });
    }
    function loadPlaces() {
        const add = src => new Promise(res => { const s = document.createElement(script); s.src = src; s.onload = s.onerror = () => res(); document.head.appendChild(s); });
        const older = () => Promise.all([window.TT_PLACES ? 0 : add(places.js), window.TT_FEATURED ? 0 : add(featured.js)]).then(() =>
            (window.TT_FEATURED || []).map(f => ({ name: f.name, town: f.town, lat: f.lat, lon: f.lon })).concat((window.TT_PLACES || []).map(p => ({ name: p.name, town: p.town, lat: p.lat, lon: p.lon }))));
        // every spot and place, including the ones the admin added, minus the ones the admin hid
        return (window.TTAllPlaces ? Promise.resolve() : add(all-places.js)).then(() => window.TTAllPlaces
            ? window.TTAllPlaces().then(l => l.map(p => ({ name: p.name, town: p.town, lat: p.lat != null ? p.lat : p.townLat, lon: p.lon != null ? p.lon : p.townLon })))
            : older()).catch(older);
    }

    // ---------- the small window ----------
    T.openModal = async function (host) {
        css();
        if (document.getElementById('ttsOv')) return;
        const ov = document.createElement('div'); ov.className = 'tts-ov'; ov.id = 'ttsOv';
        ov.innerHTML = '<div class="tts-card" role="dialog" aria-modal="true" aria-labelledby="ttsTitle">' +
            '<div class="tts-h"><h2 id="ttsTitle">Settings</h2><button type="button" class="tts-x" id="ttsClose" aria-label="Close">&times;</button></div>' +
            '<div class="tts-sec" style="border-top:0;margin-top:0;padding-top:0"><h3>Appearance</h3>' +
            [['theme', 'Theme', [['light', 'Light mode'], ['dark', 'Dark mode'], ['auto', 'Auto detect']]], ['style', 'Theme style', [['glass', 'Glass morphism'], ['solid', 'Solid']]]].map(g => '<label style="display:block;font-size:13px;margin-top:8px">' + g[1] + '<select class="tts-in" data-look="' + g[0] + '">' + g[2].map(o => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select></label>').join('') + '</div>' +
            '<div class="tts-sec"><h3>' + IC.house(16) + 'Set Home Address</h3>' +
            '<div id="ttsLock" class="tts-lock" hidden></div>' +
            '<input id="ttsSearch" class="tts-in" type="search" autocomplete="off" placeholder="Search a town, resort or landmark" aria-label="Search a place for home">' +
            '<div id="ttsRes" class="tts-res"></div><div id="ttsMap"></div>' +
            '<input id="ttsName" class="tts-in" type="text" maxlength="60" placeholder="Name this place (e.g. Home)" aria-label="Home name">' +
            '<div class="tts-row"><button type="button" class="tts-btn" id="ttsGps">Use my location</button><button type="button" class="tts-btn pri" id="ttsSave">Save home</button></div>' +
            '<div class="tts-msg" id="ttsHomeMsg" role="status"></div></div>' +
            '<div class="tts-sec"><h3>' + IC.speaker(16) + 'Tara\'s Voice</h3>' +
            '<label class="tts-opt" id="ttsOptFil"><input type="radio" name="ttsVoice" value="fil-PH"><span>Filipino / Tagalog</span></label>' +
            '<label class="tts-opt" id="ttsOptEn"><input type="radio" name="ttsVoice" value="en-PH"><span>English (Philippines)</span></label>' +
            '<div class="tts-row"><button type="button" class="tts-btn" id="ttsHear">' + IC.play(12) + 'Hear Tara</button></div>' +
            '<div class="tts-msg" id="ttsVoiceMsg" role="status"></div></div>' +
            '<div class="tts-sec"><h3>Notices</h3><label class="tts-opt" id="ttsOptBanner"><input type="checkbox" id="ttsBanner"><span>Show admin notice banners on every page</span></label><div class="tts-msg">Notices from the admin always stay in your Feed and in your notifications.</div></div>' +
            '<div class="tts-sec"><h3><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-3px;margin-right:6px"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>About</h3>' +
            '<div class="tts-ab"><span class="tts-logo"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg></span><div><b>TaraTol</b><span class="sub">Your travel tour guide for Camarines Norte</span></div></div>' +
            '<dl class="tts-dl"><div><dt>Version</dt><dd>1.0</dd></div><div><dt>Made by</dt><dd>BigBrewCrewmates</dd></div><div><dt>Map data</dt><dd>&copy; OpenStreetMap contributors</dd></div></dl>' +
            '<p class="tts-copy">&copy; 2026 BigBrewCrewmates. All rights reserved.</p></div>' +
            '<div class="tts-row"><button type="button" class="tts-btn pri" id="ttsDone">Done</button></div></div>';
        if (host) { ov.className = 'tts-inline'; ov.querySelector('.tts-card').removeAttribute('role'); ov.querySelector('.tts-h').remove(); ov.querySelector('#ttsDone').parentNode.remove(); host.appendChild(ov); } else document.body.appendChild(ov);
        const $ = id => ov.querySelector('#' + id);
        const close = () => { try { if (map) map.remove(); } catch (e) { /* ignore */ } ov.remove(); document.removeEventListener('keydown', onKey); };
        const onKey = e => { if (e.key === 'Escape') close(); };
        document.addEventListener('keydown', onKey);
        ov.querySelectorAll('[data-look]').forEach(el => { if (!window.TTTheme) return; el.value = TTTheme.get(el.dataset.look, el.dataset.look === 'theme' ? 'light' : 'glass'); el.onchange = () => TTTheme.set(el.dataset.look, el.value); });
        if (!host) $('ttsClose').onclick = $('ttsDone').onclick = close; else document.removeEventListener('keydown', onKey);
        $('ttsBanner').checked = localStorage.getItem('taratol_pref_banner') !== '0';
        $('ttsBanner').addEventListener('change', () => { try { localStorage.setItem('taratol_pref_banner', $('ttsBanner').checked ? '1' : '0'); } catch (e) { /* private mode */ } $('ttsOptBanner').classList.toggle('on', $('ttsBanner').checked); window.dispatchEvent(new Event('taratol:prefs')); });
        $('ttsOptBanner').classList.toggle('on', $('ttsBanner').checked);
        ov.addEventListener('mousedown', e => { if (!host && e.target === ov) close(); });

        // --- voice ---
        const paintVoice = () => { const v = T.getVoice(); ov.querySelectorAll('input[name=ttsVoice]').forEach(r => { r.checked = r.value === v; r.closest('.tts-opt').classList.toggle('on', r.checked); }); };
        paintVoice();
        const voiceNote = () => {
            const i = T.voiceInfo('fil-PH');
            return i.exact ? 'Voice: ' + i.voice.name + ' (native, works offline).' : 'This device has no Filipino voice, so Tara speaks with a native Tagalog voice streamed online (needs internet). Offline she falls back to the closest installed voice. For a native voice that works offline: phone Settings > Text-to-speech > Google > Install voice data > Filipino.';
        };
        $('ttsHear').addEventListener('click', () => {
            if (!window.speechSynthesis && !window.TaraVoice) { const m = $('ttsVoiceMsg'); m.className = 'tts-msg tts-err'; m.textContent = 'This browser cannot speak aloud.'; return; }
            const fil = T.getVoice() === 'fil-PH', i = T.voiceInfo(T.getVoice());
            const line = fil ? 'Kumusta! Ako si Tara, ang gabay mo sa Camarines Norte.' : 'Hi! I am Tara, your guide around Camarines Norte.';
            if (window.TaraVoice) { window.TaraVoice.speak(line, true); return; }
            try {
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(line);
                if (i.voice) { u.voice = i.voice; u.lang = i.voice.lang.replace('_', '-'); } else u.lang = T.getVoice();
                window.speechSynthesis.speak(u);
            } catch (e) { /* speech is optional */ }
        });
        ov.querySelectorAll('input[name=ttsVoice]').forEach(r => r.addEventListener('change', () => {
            const ok = T.setVoice(r.value); paintVoice();
            const m = $('ttsVoiceMsg'); m.className = 'tts-msg ' + (ok ? 'tts-ok' : 'tts-err');
            m.textContent = ok ? (r.value === 'fil-PH' ? 'Saved: Tara speaks Filipino / Tagalog. ' + voiceNote() : 'Saved: Tara speaks English (Philippines).') : 'This browser blocked saving. Turn off private mode and try again.';
        }));

        // --- home ---
        const home = T.getHome(), locked = !T.canChangeHome();
        let sel = home ? { lat: home.lat, lon: home.lon } : null, marker = null, map = null;
        if (home) $('ttsName').value = home.name;
        if (locked) {
            $('ttsLock').hidden = false;
            $('ttsLock').innerHTML = 'Your home is <b>' + esc(home.name) + '</b>. You changed it recently, so you can change it again on <b>' + fmtDate(T.nextHomeChange()) + '</b>.';
            ['ttsSearch', 'ttsName', 'ttsGps', 'ttsSave'].forEach(id => { $(id).disabled = true; });
        }
        const setSel = (lat, lon, name, fly) => {
            sel = { lat, lon };
            if (name) $('ttsName').value = name;
            if (map) {
                if (!marker) { marker = L.marker([lat, lon], { draggable: true }).addTo(map); marker.on('dragend', () => { const p = marker.getLatLng(); setSel(p.lat, p.lng, null, false); }); }
                else marker.setLatLng([lat, lon]);
                if (fly) map.setView([lat, lon], Math.max(map.getZoom(), 13));
            }
            $('ttsSave').disabled = false; $('ttsHomeMsg').textContent = '';
        };
        loadLeaflet().then(ok => {
            const box = $('ttsMap');
            if (!ok) { box.style.display = 'none'; return; }          // offline and never cached: search / GPS still work
            map = L.map(box, { zoomControl: true }).setView(home ? [home.lat, home.lon] : [14.1139, 122.9441], home ? 14 : 9);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '\u00a9 OpenStreetMap', crossOrigin: true, maxZoom: 19 }).addTo(map);
            if (home) { marker = L.marker([home.lat, home.lon], { draggable: !locked }).addTo(map); if (!locked) marker.on('dragend', () => { const p = marker.getLatLng(); setSel(p.lat, p.lng, null, false); }); }
            if (!locked) map.on('click', e => setSel(e.latlng.lat, e.latlng.lng, $('ttsName').value ? null : 'Home', false));
            setTimeout(() => map.invalidateSize(), 120);
        });
        if (!locked) {
            let list = [];
            loadPlaces().then(l => { list = l; });
            $('ttsSearch').addEventListener('input', e => {
                const q = e.target.value.trim().toLowerCase(), box = $('ttsRes');
                if (q.length < 2) { box.innerHTML = ''; return; }
                const f = list.filter(p => (p.name + ' ' + p.town).toLowerCase().includes(q)).slice(0, 6);
                box.innerHTML = '';
                f.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = esc(p.name) + ' <small>' + esc(p.town) + '</small>'; b.onclick = () => { setSel(p.lat, p.lon, p.name, true); box.innerHTML = ''; $('ttsSearch').value = ''; }; box.appendChild(b); });
                if (!f.length) box.innerHTML = '<p class="tts-note">No place matches. Tap the map instead.</p>';
            });
            $('ttsGps').onclick = () => {
                const m = $('ttsHomeMsg'); m.className = 'tts-msg'; m.textContent = 'Finding you...';
                if (!navigator.geolocation) { m.className = 'tts-msg tts-err'; m.textContent = 'This browser has no location. Tap the map instead.'; return; }
                navigator.geolocation.getCurrentPosition(p => setSel(p.coords.latitude, p.coords.longitude, $('ttsName').value || 'Home', true),
                    () => { m.className = 'tts-msg tts-err'; m.textContent = 'Could not get your location. Allow location for this site or tap the map.'; }, { enableHighAccuracy: true, timeout: 10000 });
            };
            $('ttsSave').onclick = () => {
                const m = $('ttsHomeMsg'); if (!sel) { if (window.TTErr) TTErr([$('ttsSearch'), $('ttsName')], 'Home not saved', 'Search for a place, tap the map, or use your location first.'); return; }
                const r = T.setHome($('ttsName').value || 'Home', sel.lat, sel.lon);
                if (r.ok) {
                    m.className = 'tts-msg tts-ok'; m.textContent = 'Home saved. You can change it again in 7 days.';
                    document.dispatchEvent(new CustomEvent('tts:home')); setTimeout(() => { close(); T.openModal(host); }, 900);
                } else { m.className = 'tts-msg tts-err'; m.textContent = r.reason === 'locked' ? 'You can only change your home once a week.' : r.reason === 'storage' ? 'This browser blocked saving. Turn off private mode and try again.' : 'Pick a place first.'; }
            };
        }
    };

    window.TTSettings = T;
})();
