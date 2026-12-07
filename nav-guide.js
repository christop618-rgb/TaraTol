// "Start Navigation" for the Province Map (window.TTNav).
//
// What works with NO internet: your GPS position, the straight-line distance and compass direction to the spot, the
// remaining distance along a saved road route (with turn-by-turn steps), and the fare estimate (it is computed from the
// fare ledger stored in this browser, see fare-engine.js). What needs internet once: the road route itself (fetched from
// the public OSRM server and then saved on this device) and map tiles (sw.js saves the tiles you view or prefetch).
// Without a saved route the guide falls back to a straight-line arrow, which is accurate for distance and direction but
// does not follow roads.
// Needs location permission, and a secure page (https or localhost) for GPS, the compass, and offline caching.
// Plain script (not part of bundle.js), so no rebuild needed.
(function () {
  'use strict';

  const ROUTE_KEY = 'taratol_nav_routes_v1';
  const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
  const OFF_ROUTE_M = 100, ARRIVE_M = 30, REFETCH_MS = 20000, MAX_SAVED = 6;
  const R = 6371008.8;
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const peso = n => '\u20b1' + Number(n).toFixed(2);

  // ---------- geometry ----------
  function dist(a, b) {                                   // metres between [lat, lon] points (haversine)
    const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function bearing(a, b) {                                // degrees clockwise from north
    const dLon = rad(b[1] - a[1]);
    const y = Math.sin(dLon) * Math.cos(rad(b[0]));
    const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(dLon);
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const dirName = b => DIRS[Math.round(b / 45) % 8];
  const fmtDist = m => m < 100 ? Math.round(m) + ' m' : m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1) + ' km';
  // distance from point p to segment a-b in metres (local flat approximation), plus how far along the segment (0..1)
  function toSeg(p, a, b) {
    const k = Math.cos(rad(p[0])), mx = 111320 * k, my = 110574;
    const ax = (a[1] - p[1]) * mx, ay = (a[0] - p[0]) * my, bx = (b[1] - p[1]) * mx, by = (b[0] - p[0]) * my;
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    return { d: Math.hypot(ax + t * dx, ay + t * dy), t };
  }

  // ---------- routes: prepare, locate on, save ----------
  function prep(r) {
    const c = r.coords, cum = [0];
    for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + dist(c[i - 1], c[i]));
    let from = 0;
    const sIdx = r.steps.map(s => {                       // the polyline vertex each manoeuvre happens at
      let best = from, bd = Infinity;
      for (let i = from; i < c.length; i++) { const d = dist(c[i], s.loc); if (d < bd) { bd = d; best = i; } }
      from = best; return best;
    });
    return Object.assign({}, r, { cum, sIdx, total: cum[cum.length - 1] });
  }
  function progress(r, p) {                               // where on the route am I, and how far off it
    const here = [p.lat, p.lon], c = r.coords;
    let bi = 0, bd = Infinity;
    const k = Math.cos(rad(p.lat));
    for (let i = 0; i < c.length; i++) { const dy = c[i][0] - p.lat, dx = (c[i][1] - p.lon) * k, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
    let best = { d: dist(here, c[bi]), along: r.cum[bi] };
    [[bi - 1, bi], [bi, bi + 1]].forEach(([i, j]) => {
      if (i < 0 || j >= c.length) return;
      const s = toSeg(here, c[i], c[j]);
      if (s.d < best.d) best = { d: s.d, along: r.cum[i] + s.t * (r.cum[j] - r.cum[i]) };
    });
    return { off: best.d, along: best.along };
  }
  function instruction(s) {
    const on = s.name ? ' onto ' + s.name : '', mod = s.mod || '';
    switch (s.type) {
      case 'depart': return 'Head ' + (mod || 'out') + (s.name ? ' on ' + s.name : '');
      case 'arrive': return 'Arrive at your destination';
      case 'turn': return (mod === 'straight' ? 'Continue straight' : 'Turn ' + mod) + on;
      case 'end of road': return 'Turn ' + (mod || 'around') + ' at the end of the road' + on;
      case 'fork': return 'Keep ' + (mod || 'on') + ' at the fork' + on;
      case 'merge': return 'Merge' + (mod ? ' ' + mod : '') + on;
      case 'roundabout': case 'rotary': case 'roundabout turn': return 'At the roundabout take exit ' + (s.exit || '') + on;
      case 'on ramp': case 'off ramp': return 'Take the ramp' + on;
      default: return 'Continue' + (mod && mod !== 'straight' ? ' ' + mod : '') + on;
    }
  }
  function savedRoutes() { try { const o = JSON.parse(localStorage.getItem(ROUTE_KEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function saveRoute(dest, r) {
    try {
      const all = savedRoutes();
      all[dest.name] = { coords: r.coords, steps: r.steps, dist: r.dist, from: r.from, savedAt: r.savedAt };
      Object.keys(all).sort((a, b) => all[b].savedAt - all[a].savedAt).slice(MAX_SAVED).forEach(k => delete all[k]);
      localStorage.setItem(ROUTE_KEY, JSON.stringify(all));
    } catch (e) { /* storage full: the route still works for this session */ }
  }
  async function fetchRoute(p, d) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000);
    try {
      const res = await fetch(OSRM + p.lon + ',' + p.lat + ';' + d.lon + ',' + d.lat + '?overview=full&geometries=geojson&steps=true', { signal: ctl.signal });
      const j = await res.json();
      if (j.code !== 'Ok' || !j.routes || !j.routes[0]) return null;
      const rt = j.routes[0];
      return {
        coords: rt.geometry.coordinates.map(c => [+c[1].toFixed(5), +c[0].toFixed(5)]),
        steps: ((rt.legs[0] || {}).steps || []).map(s => ({ name: s.name || '', type: s.maneuver.type, mod: s.maneuver.modifier || '', exit: s.maneuver.exit || 0, loc: [s.maneuver.location[1], s.maneuver.location[0]] })),
        dist: rt.distance, from: [p.lat, p.lon], savedAt: Date.now()
      };
    } finally { clearTimeout(timer); }
  }

  // ---------- offline map tiles: ask the service worker (sw.js) to keep tiles around the places that matter ----------
  const tileXY = (lat, lon, z) => { const n = 2 ** z; return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(rad(lat)) + 1 / Math.cos(rad(lat))) / Math.PI) / 2 * n)]; };
  async function prefetch(spots) {                        // spots: [{ lat, lon, zooms, ring }]
    if (!(navigator.serviceWorker && navigator.serviceWorker.controller) || navigator.onLine === false) return;
    const urls = new Set();
    spots.forEach(s => s.zooms.forEach(z => {
      const [x, y] = tileXY(s.lat, s.lon, z);
      for (let dx = -s.ring; dx <= s.ring; dx++) for (let dy = -s.ring; dy <= s.ring; dy++) urls.add('https://' + 'abc'[(x + dx + y + dy) % 3] + '.tile.openstreetmap.org/' + z + '/' + (x + dx) + '/' + (y + dy) + '.png');
    }));
    const list = [...urls].slice(0, 120);                 // a small, polite number of tiles, not a bulk download
    for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(u => fetch(u, { mode: 'cors' }).catch(() => {})));
  }

  // ---------- state ----------
  let S = null;                                           // the active navigation, or null

  function ensurePanel() {
    let el = $('ngPanel');
    if (el) return el;
    el = document.createElement('section');
    el.id = 'ngPanel'; el.className = 'ng-panel'; el.hidden = true; el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="ng-head"><div><div class="ng-kicker">Navigating to</div><div class="ng-dest" id="ngDest"></div></div>
        <button type="button" class="ng-btn mic" id="ngMic" aria-pressed="false" title="Tell Tara where to go instead"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Ask Tara</button><button type="button" class="ng-btn voice" id="ngVoice" aria-pressed="true">Voice: On</button><button type="button" class="ng-btn" id="ngRecenter">Recenter</button><button type="button" class="ng-btn stop" id="ngStop">Stop</button></div>
      <div class="ng-main">
        <div class="ng-compass" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#f2f9fa" stroke="#bfe0e3" stroke-width="3"/>
          <text x="50" y="14" text-anchor="middle" font-size="9" font-weight="700" fill="#4b6a70">N</text>
          <g id="ngArrow"><path d="M50 18 L66 66 L50 56 L34 66 Z" fill="#0e7c86" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></g></svg></div>
        <div class="ng-nums"><div class="ng-dist" id="ngDist">--</div><div class="ng-sub" id="ngSub"></div></div>
      </div>
      <div class="ng-safety" id="ngSafety" role="note"><b>Drive safely.</b> Set up your route before you go, keep your eyes on the road, and let the voice guide you. Do not handle your phone while the vehicle is moving.</div>
      <div class="ng-step" id="ngStep"></div>
      <div class="ng-chips" id="ngChips"></div>
      <div class="ng-msg" id="ngMsg"></div>
      <div class="ng-fare" id="ngFare"></div>`;
    const dock = $('navDock'), anchor = $('featHint');      // the Navigate page has a dock; any other page falls back to below the hint
    if (dock) dock.appendChild(el);
    else if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling); else document.body.appendChild(el);
    $('ngStop').addEventListener('click', () => stop());
    $('ngRecenter').addEventListener('click', () => recenter());
    $('ngVoice').addEventListener('click', toggleVoice); paintVoiceBtn();
    // Mic: say a new destination ("dalhin mo ako sa SM City Daet") and Tara switches the route without leaving the page
    (function () {
      const b = $('ngMic'); if (!b) return;
      if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { b.hidden = true; return; }       // this browser cannot listen
      let watching = false;
      b.addEventListener('click', () => {
        window.__ttMicNav = true;                                                                       // the map closes the chat again once the new route starts
        if (typeof window.openTara === 'function') window.openTara();
        if (typeof window.toggleTaraMic === 'function') window.toggleTaraMic();
        const m = document.getElementById('taraMic');
        if (m && !watching && window.MutationObserver) { watching = true; const sync = () => { const on = m.classList.contains('listening') || m.classList.contains('starting'); b.classList.toggle('listening', on); b.setAttribute('aria-pressed', String(on)); }; new MutationObserver(sync).observe(m, { attributes: true, attributeFilter: ['class'] }); sync(); }
      });
    })();
    return el;
  }
  const say = (msg, cls) => { const m = $('ngMsg'); if (!m) return; m.className = 'ng-msg' + (cls ? ' ' + cls : ''); m.textContent = msg || ''; };
  function setStep(txt, cls) { const s = $('ngStep'); s.className = 'ng-step' + (cls ? ' ' + cls : ''); s.textContent = txt || ''; }
  function chips() {
    if (!S) return;
    const p = S.pos, list = [];
    if (p) list.push(['GPS \u00b1' + Math.round(p.acc) + ' m', p.acc <= 50 ? 'good' : p.acc > 150 ? 'warn' : '']);
    list.push([S.mode === 'road' ? 'Road route' + (S.routeSrc === 'saved' ? ' (saved offline)' : '') : 'Straight-line guide', S.mode === 'road' ? 'good' : 'warn']);
    list.push([navigator.onLine === false ? 'Offline' : 'Online', navigator.onLine === false ? 'warn' : '']);
    list.push([S.hSrc === 'compass' ? 'Compass on' : S.hSrc === 'gps' ? 'Heading from movement' : 'North is up', S.hSrc ? 'good' : '']);
    $('ngChips').innerHTML = list.map(c => '<span class="ng-chip ' + c[1] + '">' + esc(c[0]) + '</span>').join('');
  }

  // ---------- voice guidance (text-to-speech) and the driving safety protocol ----------
  // Uses the browser's built-in speechSynthesis, so it needs no key and works offline if the phone has a voice installed.
  // Spoken: a safety briefing at the start, each turn ahead (about 300 m, 100 m and at the turn), going off route,
  // arrival, a lost GPS signal, and a gentle high-speed reminder. The on/off choice is remembered on this device.
  const VOICE_KEY = 'taratol_voice', HIGH_SPEED_MS = 25;          // 25 m/s is 90 km/h: a reminder, not a speed limit
  const TTS = ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) ? window.speechSynthesis : null;
  const voiceOn = () => { try { return localStorage.getItem(VOICE_KEY) !== 'off'; } catch (e) { return true; } };
  let lastSpoken = { text: '', t: 0 }, ttsVoice = null;
  // Settings > Voice Option is about Tara's voice (the speaker), not the person talking: it is read here on every sentence.
  const filOn = () => { try { return (JSON.parse(localStorage.getItem('taratol_set:' + (localStorage.getItem('taratol_session') || 'guest'))) || {}).voice === 'fil-PH'; } catch (e) { return false; } };
  const TR = (en, fil) => filOn() ? fil : en;
  function pickVoice() {
    if (!TTS) return null;
    const vs = TTS.getVoices() || [];
    if (filOn()) {   // a real Filipino voice first; if the device has none, the closest-sounding one reads Tagalog far better than English does
      return vs.find(v => /^(fil|tl)([-_]|$)/i.test(v.lang)) || vs.find(v => /filipino|tagalog/i.test(v.name)) ||
             vs.find(v => /^id[-_]/i.test(v.lang)) || vs.find(v => /^ms[-_]/i.test(v.lang)) || vs.find(v => /^es[-_]/i.test(v.lang)) || null;
    }
    return vs.find(v => /^en[-_]PH/i.test(v.lang)) || vs.find(v => /^en[-_]/i.test(v.lang)) || null;
  }
  if (TTS) { try { TTS.addEventListener('voiceschanged', () => { ttsVoice = pickVoice(); }); } catch (e) { /* older browsers */ } }
  // urgent = interrupt whatever is being said (a turn is coming); otherwise wait in line behind the current sentence
  function speak(text, urgent) {
    if (!TTS || !text || !voiceOn()) return;
    const now = Date.now();
    if (text === lastSpoken.text && now - lastSpoken.t < 5000) return;      // never repeat the same sentence in a rush
    lastSpoken = { text, t: now };
    try {
      if (window.TaraVoice) { window.TaraVoice.speak(text, urgent); return; }   // native Filipino voice (see tara-voice.js)
      if (urgent) TTS.cancel();
      const u = new SpeechSynthesisUtterance(text);
      ttsVoice = pickVoice();                        // picked every time, so changing the Voice Option takes effect at once
      if (ttsVoice) { u.voice = ttsVoice; u.lang = ttsVoice.lang.replace('_', '-'); } else u.lang = filOn() ? 'fil-PH' : 'en-PH';
      u.rate = 0.95; u.volume = 1;
      TTS.speak(u);
    } catch (e) { /* speech is a bonus: never break navigation */ }
  }
  const spokenDist = m => m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + (filOn() ? ' metro' : ' meters') : (m / 1000).toFixed(1).replace(/\.0$/, '') + (filOn() ? ' kilometro' : ' kilometers');
  const safetySpeech = () => TR('Drive safely. Keep your eyes on the road and both hands on the wheel. Do not use your phone while the vehicle is moving. Follow traffic rules and the posted speed limit. Voice directions will guide you.',
    'Magmaneho nang maingat. Nasa daan ang iyong mga mata at nasa manibela ang dalawang kamay. Huwag gumamit ng cellphone habang umaandar ang sasakyan. Sundin ang batas trapiko at ang speed limit. Gagabayan ka ng boses na ito.');
  // Filipino wording of one OSRM step (spoken only; the text panel stays as it was)
  const dirFil = m => ({ left: 'pakaliwa', right: 'pakanan', 'slight left': 'bahagyang pakaliwa', 'slight right': 'bahagyang pakanan', 'sharp left': 'matalim na pakaliwa', 'sharp right': 'matalim na pakanan', uturn: 'pabalik (U-turn)', straight: 'diretso' }[m] || '');
  function instructionFil(s) {
    const on = s.name ? ' papunta sa ' + s.name : '', mod = s.mod || '', d = dirFil(mod);
    switch (s.type) {
      case 'depart': return 'Magsimula' + (s.name ? ' sa ' + s.name : '');
      case 'arrive': return 'Makakarating ka na sa iyong destinasyon';
      case 'turn': return (mod === 'straight' ? 'Dumiretso' : mod === 'uturn' ? 'Mag-U-turn' : 'Lumiko ' + (d || 'dito')) + on;
      case 'end of road': return 'Lumiko ' + (d || 'pabalik') + ' sa dulo ng daan' + on;
      case 'fork': return 'Manatili sa ' + (/left/.test(mod) ? 'kaliwa' : /right/.test(mod) ? 'kanan' : 'gitna') + ' sa sangandaan' + on;
      case 'merge': return 'Sumanib sa daan' + on;
      case 'roundabout': case 'rotary': case 'roundabout turn': return 'Sa rotonda, kunin ang exit ' + (s.exit || '') + on;
      case 'on ramp': case 'off ramp': return 'Kunin ang ramp' + on;
      default: return 'Magpatuloy' + (mod && mod !== 'straight' ? ' ' + d : '') + on;
    }
  }
  function paintVoiceBtn() {
    const b = $('ngVoice'); if (!b) return;
    if (!TTS) { b.hidden = true; return; }
    const on = voiceOn();
    b.className = 'ng-btn voice' + (on ? ' on' : ''); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? 'Voice: On' : 'Voice: Off';
  }
  function toggleVoice() {
    const on = !voiceOn();
    try { localStorage.setItem(VOICE_KEY, on ? 'on' : 'off'); } catch (e) { /* private mode: lasts until reload */ }
    if (!on) { if (window.TaraVoice) window.TaraVoice.cancel(); else if (TTS) TTS.cancel(); }
    paintVoiceBtn();
    if (on) speak(TR('Voice guidance on.', 'Bukas na ang gabay na boses.'), true);
  }
  // called on every position update, once the live guide has worked out the next step
  function announce(info) {
    if (!S || !voiceOn()) return;
    if (!S.said) S.said = {};
    const once = (key, text, urgent) => { if (S.said[key]) return; S.said[key] = 1; speak(text, urgent); };
    if (S.arrived) { once('arrive', TR('You have arrived at ' + S.dest.name + '. Please park safely before using your phone.', 'Nakarating ka na sa ' + S.dest.name + '. Pumarada nang ligtas bago gumamit ng cellphone.'), true); return; }
    if (info.off) {
      if (!S.lastOffSpeech || Date.now() - S.lastOffSpeech > 20000) { S.lastOffSpeech = Date.now(); speak(TR('You are off the route. Recalculating.', 'Wala ka na sa ruta. Kinakalkula muli ang ruta.'), true); }
      return;
    }
    if (info.step && info.stepKey != null) {
      const a = info.ahead, k = info.stepKey, text = info.step, arriving = text === 'Arrive at your destination';
      if (filOn()) {
        const ft = info.stepFil || text, fphrase = ft.charAt(0).toLowerCase() + ft.slice(1);
        if (a <= 40) once(k + ':now', arriving ? 'Nakarating ka na sa iyong destinasyon.' : ft + ' ngayon.', true);
        else if (a <= 130) once(k + ':100', 'Sa loob ng ' + spokenDist(a) + ', ' + fphrase + '.', true);
        else if (a <= 330) once(k + ':300', 'Sa loob ng ' + spokenDist(a) + ', ' + fphrase + '.', false);
      } else {
        const phrase = arriving ? 'you will arrive at your destination' : text.charAt(0).toLowerCase() + text.slice(1);
        if (a <= 40) once(k + ':now', text.replace(/^Arrive at your destination$/, 'You have reached your destination') + ' now.', true);
        else if (a <= 130) once(k + ':100', 'In ' + spokenDist(a) + ', ' + phrase + '.', true);
        else if (a <= 330) once(k + ':300', 'In ' + spokenDist(a) + ', ' + phrase + '.', false);
      }
    }
    if (S.speedMs > HIGH_SPEED_MS && (!S.lastFastSpeech || Date.now() - S.lastFastSpeech > 120000)) {
      S.lastFastSpeech = Date.now(); speak(TR('You are driving fast. Please observe the speed limit and keep a safe distance.', 'Mabilis ang takbo mo. Sundin ang speed limit at magpanatili ng ligtas na distansya.'), false);
    }
  }

  // ---------- starting and stopping ----------
  async function start(map, dest) {
    stop(true);
    if (!map || !dest || !isFinite(dest.lat) || !isFinite(dest.lon)) return;
    S = { map, dest, pos: null, route: null, routeSrc: 'direct', mode: 'direct', heading: null, hSrc: null, bearingTo: 0, lastFetch: 0, fareKm: -1, routeTried: false, fitted: false, arrived: false, layers: {} };
    const panel = ensurePanel(); panel.hidden = false;
    paintVoiceBtn(); speak(TR('Navigation started to ' + dest.name + '. ', 'Nagsimula na ang nabigasyon papuntang ' + dest.name + '. ') + safetySpeech(), true);
    $('ngDest').textContent = dest.name; $('ngDist').textContent = '--'; $('ngSub').textContent = ''; $('ngFare').innerHTML = ''; setStep(''); chips();
    S.layers.dest = L.circleMarker([dest.lat, dest.lon], { radius: 14, color: '#0e7c86', weight: 3, fillColor: '#33D2D8', fillOpacity: .25, interactive: false }).addTo(map);
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    if (!window.isSecureContext || !navigator.geolocation) {
      say('This page cannot read your location. Open TaraTol over https (or localhost) in a browser that supports location, then try again.', 'err');
      return;
    }
    say('Waiting for your location. Please choose Allow when your browser asks, so the distance is accurate.');
    await requestCompass();
    if (!S) return;
    S.onOnline = () => { chips(); if (S && S.pos && navigator.onLine !== false && S.mode !== 'road') loadRoute(); };
    window.addEventListener('online', S.onOnline); window.addEventListener('offline', S.onOnline);
    watch();
    prefetch([{ lat: dest.lat, lon: dest.lon, zooms: [13, 14, 15, 16], ring: 1 }]);
  }
  function watch() {
    if (!S) return;
    S.watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 1500, timeout: 25000 });
  }
  function stop(quiet) {
    if (!S) return;
    if (S.watchId != null) navigator.geolocation.clearWatch(S.watchId);
    if (S.orient) { window.removeEventListener(S.orient.name, S.orient.fn, true); }
    if (S.onOnline) { window.removeEventListener('online', S.onOnline); window.removeEventListener('offline', S.onOnline); }
    Object.values(S.layers).forEach(l => { try { S.map.removeLayer(l); } catch (e) { /* already gone */ } });
    const panel = $('ngPanel'); if (panel) panel.hidden = true;
    if (TTS) { try { TTS.cancel(); } catch (e) { /* nothing speaking */ } }
    S = null;
    if (!quiet) document.dispatchEvent(new Event('ttnav:stop'));
  }
  function recenter() {
    if (!S) return;
    const pts = [[S.dest.lat, S.dest.lon]]; if (S.pos) pts.push([S.pos.lat, S.pos.lon]);
    if (pts.length > 1) S.map.fitBounds(pts, { padding: [40, 40], maxZoom: 17 }); else S.map.flyTo(pts[0], 16, { duration: .8 });
    S.map.getContainer().scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---------- compass ----------
  async function requestCompass() {
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        if (await DeviceOrientationEvent.requestPermission() !== 'granted') return;     // iPhone: must be asked from a tap
      }
    } catch (e) { return; }
    const name = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    let last = 0;
    const fn = e => {
      let h = null;
      if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;                       // iPhone
      else if ((e.absolute === true || name === 'deviceorientationabsolute') && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;   // Android
      if (h == null || !S) return;
      const now = Date.now(); if (now - last < 120) return; last = now;
      S.heading = (h + ((screen.orientation && screen.orientation.angle) || 0) + 360) % 360; S.hSrc = 'compass';
      paintArrow();
    };
    if (!S) return;                                      // stopped while the permission prompt was open
    window.addEventListener(name, fn, true);
    S.orient = { name, fn };
  }
  function paintArrow() {
    if (!S || !S.pos) return;
    const a = $('ngArrow'); if (!a) return;
    const rel = S.heading == null ? S.bearingTo : S.bearingTo - S.heading;     // without a heading the arrow is relative to north
    a.style.transform = 'rotate(' + Math.round(rel) + 'deg)';
  }

  // ---------- location updates ----------
  function onPos(g) {
    if (!S) return;
    const c = g.coords;
    S.pos = { lat: c.latitude, lon: c.longitude, acc: c.accuracy || 0 };
    S.speedMs = typeof c.speed === 'number' && isFinite(c.speed) ? c.speed : 0;
    if (S.hSrc !== 'compass' && typeof c.heading === 'number' && isFinite(c.heading) && (c.speed || 0) > 1.5) { S.heading = c.heading; S.hSrc = 'gps'; }
    say('');
    if (!S.layers.me) {
      S.layers.me = L.marker([S.pos.lat, S.pos.lon], { icon: L.divIcon({ className: 'ng-me', html: '<b></b><i></i>', iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 2000, interactive: false, keyboard: false }).addTo(S.map);
      S.layers.acc = L.circle([S.pos.lat, S.pos.lon], { radius: S.pos.acc, color: '#2563eb', weight: 1, fillColor: '#2563eb', fillOpacity: .08, interactive: false }).addTo(S.map);
    } else { S.layers.me.setLatLng([S.pos.lat, S.pos.lon]); S.layers.acc.setLatLng([S.pos.lat, S.pos.lon]).setRadius(S.pos.acc); }
    if (!S.fitted) { S.fitted = true; recenter(); prefetch([{ lat: S.pos.lat, lon: S.pos.lon, zooms: [13, 14, 15, 16], ring: 1 }]); }
    if (!S.routeTried) { S.routeTried = true; loadRoute(); }
    update();
  }
  function onErr(e) {
    if (!S) return;
    if (e.code === 1) {
      if (S.watchId != null) navigator.geolocation.clearWatch(S.watchId); S.watchId = null;
      speak(TR('Location permission is blocked. Allow location for this site to hear directions.', 'Naka-block ang pahintulot sa lokasyon. Payagan ang lokasyon para sa site na ito para marinig ang direksyon.'), true);
      say('Location permission is blocked, so the distance and fare cannot be worked out. Allow location for this site in your browser settings (the lock icon near the address), then tap Try again.', 'err');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ng-btn'; b.textContent = 'Try again';
      b.addEventListener('click', () => { say('Waiting for your location\u2026'); watch(); });
      $('ngMsg').appendChild(document.createElement('br')); $('ngMsg').appendChild(b);
    } else {
      if (e.code === 2 && S.pos && (!S.lastGpsSpeech || Date.now() - S.lastGpsSpeech > 60000)) { S.lastGpsSpeech = Date.now(); speak(TR('GPS signal lost. Keep following the road and drive carefully.', 'Nawala ang GPS signal. Sundan ang daan at magmaneho nang maingat.'), false); }
      say(e.code === 2 ? 'Your position is not available yet. Turn on GPS / Location, and step outside if you are indoors.' : 'Still looking for a GPS signal\u2026 this can take a minute.', 'err');
    }
  }

  // ---------- route ----------
  async function loadRoute() {
    if (!S) return;
    const me = S, p = S.pos, d = S.dest;
    S.lastFetch = Date.now();
    if (navigator.onLine !== false) {
      try {
        const r = await fetchRoute(p, d);
        if (r && S === me) { saveRoute(d, r); me.route = prep(r); me.routeSrc = 'road'; drawRoute(); prefetchAlong(me.route); if (!me.said || !me.said.route) { me.said = me.said || {}; me.said.route = 1; speak(TR('Route found. About ' + spokenDist(me.route.total) + ' by road.', 'May nakitang ruta. Mga ' + spokenDist(me.route.total) + ' sa kalsada.'), false); } update(); return; }
      } catch (e) { /* no connection or server busy: fall through to a saved route */ }
    }
    if (S !== me) return;
    const saved = savedRoutes()[d.name];
    if (saved) {
      const r = prep(saved);
      if (progress(r, p).off <= OFF_ROUTE_M * 1.5) { me.route = r; me.routeSrc = 'saved'; drawRoute(); update(); return; }
    }
    me.route = null; me.routeSrc = 'direct'; drawRoute(); update();
  }
  function prefetchAlong(r) {
    const spots = [], step = Math.max(3000, r.total / 40);
    for (let m = 0, i = 0; i < r.coords.length && spots.length < 40; i++) if (r.cum[i] >= m) { spots.push({ lat: r.coords[i][0], lon: r.coords[i][1], zooms: [13], ring: 0 }); m += step; }
    prefetch(spots);
  }
  function drawRoute() {
    if (!S) return;
    if (S.layers.route) { S.map.removeLayer(S.layers.route); S.layers.route = null; }
    if (S.route) S.layers.route = L.polyline(S.route.coords, { color: '#0e7c86', weight: 5, opacity: .85, interactive: false }).addTo(S.map);
  }

  // ---------- the live guide ----------
  function update() {
    if (!S || !S.pos) return;
    const p = S.pos, here = [p.lat, p.lon], to = [S.dest.lat, S.dest.lon];
    const direct = dist(here, to);
    let remaining = direct, target = to, stepTxt = '', stepCls = '';
    let vInfo = { off: false, step: '', stepKey: null, ahead: 0 };
    S.mode = 'direct';
    if (S.route) {
      const g = progress(S.route, p);
      if (g.off <= OFF_ROUTE_M) {
        S.mode = 'road';
        remaining = Math.max(0, S.route.total - g.along) + dist(S.route.coords[S.route.coords.length - 1], to);
        const k = S.route.steps.findIndex((s, i) => i > 0 && S.route.cum[S.route.sIdx[i]] > g.along + 10);
        if (k >= 0) {
          const s = S.route.steps[k], ahead = S.route.cum[S.route.sIdx[k]] - g.along;
          target = s.loc; stepTxt = (s.type === 'arrive' ? 'Arrive at your destination' : instruction(s)) + ' in ' + fmtDist(ahead);
          vInfo = { off: false, step: s.type === 'arrive' ? 'Arrive at your destination' : instruction(s), stepFil: s.type === 'arrive' ? '' : instructionFil(s), stepKey: k, ahead };
        } else stepTxt = 'Continue to your destination';
      } else {
        vInfo.off = true;
        stepTxt = 'You are about ' + fmtDist(g.off) + ' off the route, so the arrow points straight at the spot.'; stepCls = 'warn';
        if (navigator.onLine !== false && Date.now() - S.lastFetch > REFETCH_MS) loadRoute();
      }
    } else if (S.routeTried && navigator.onLine === false) {
      stepTxt = 'No saved road route for this spot, so this is a straight-line guide. Roads may bend around it.'; stepCls = 'warn';
    }
    S.bearingTo = bearing(here, target);
    const toDest = bearing(here, to);

    if (direct <= ARRIVE_M && !S.arrived) { S.arrived = true; }
    if (direct > ARRIVE_M * 2) S.arrived = false;
    if (S.arrived) { stepTxt = 'You have arrived at ' + S.dest.name + '.'; stepCls = 'ok'; remaining = direct; }

    $('ngDist').textContent = fmtDist(remaining);
    $('ngSub').textContent = (S.mode === 'road' ? 'by road' : 'straight line') + ' \u2022 spot is ' + dirName(toDest) + ' (' + Math.round(toDest) + '\u00b0)';
    setStep(stepTxt, stepCls);
    if (S.layers.direct) { S.map.removeLayer(S.layers.direct); S.layers.direct = null; }
    if (S.mode !== 'road') S.layers.direct = L.polyline([here, to], { color: '#FF9B50', weight: 3, dashArray: '6 8', interactive: false }).addTo(S.map);
    paintArrow(); chips();
    announce(vInfo);
    if (Math.abs(remaining - S.fareKm) > 100 || S.fareMode !== S.mode) { S.fareKm = remaining; S.fareMode = S.mode; renderFare(remaining / 1000, S.mode); }
  }

  // Modes that do not travel to a destination (matched on the destination name).
  const NO_SERVICE = [{ dest: /bagasbas/i, modes: /bus/i, note: 'No bus runs to Bagasbas, so bus fares are not shown; from Daet proper use a tricycle or taxi.' }];

  // ---------- fare: read from the ledger by fare-engine.js, never typed in here ----------
  async function renderFare(km, mode) {
    const box = $('ngFare'); if (!box) return;
    const T = window.TTChain;
    if (!T) { box.innerHTML = '<p class="ng-fare-err">Fare unavailable: the fare ledger (fare-engine.js) did not load.</p>'; return; }
    await T.ready;
    const q = T.quote(km);
    if (!$('ngFare') || !S) return;
    if (!q.ok) { box.innerHTML = '<p class="ng-fare-err">' + esc(q.reason) + '</p>'; return; }
    // Destinations a mode does not serve are left out so nobody is told to take a bus that does not go there.
    const skip = NO_SERVICE.find(x => S && S.dest && x.dest.test(S.dest.name));
    const rows = skip ? q.rows.filter(r => !skip.modes.test(r.mode)) : q.rows;
    const text = r => r.min === r.max ? peso(r.min) : peso(r.min) + ' \u2013 ' + peso(r.max);
    box.innerHTML = '<div class="ng-fare-title">Estimated fare from where you are<span>' + q.km.toFixed(2) + ' km ' + (mode === 'road' ? 'by road' : 'straight line') + '</span></div>' +
      rows.map(r => '<div class="ng-fare-row"><span>' + esc(r.mode) + '<small>' + (r.extraKm ? (r.baseMin === r.baseMax ? peso(r.baseMin) : peso(r.baseMin) + '\u2013' + peso(r.baseMax)) + ' + ' + r.extraKm + ' km \u00d7 ' + peso(r.perKm) : 'Within the first ' + r.baseKm + ' km: base fare') + '</small>' + (r.discMin != null ? '<small>Student / senior / PWD: ' + peso(r.discMin) + '</small>' : '') + '</span><b>' + text(r) + '</b></div>').join('') +
      '<p class="ng-fare-note"><b>Fare guide only.</b> Based on the fare rates updated ' + new Date(q.block.time).toLocaleDateString([], { month: 'short', day: 'numeric' }) + '. Actual fares may differ, so confirm with the driver or operator. Each started km after the base distance is charged.' +
      (mode === 'road' ? '' : ' A straight line is shorter than the real road, so the actual fare can be higher.') + ' Tricycle fares are set by each local government and taxis run on the meter; confirm the rate before you ride.' + (skip ? ' ' + skip.note : '') + '</p>';
  }

  window.TTNav = { start, stop, dist, bearing };

  // ---------- keep the map and the guide available offline (needs https or localhost) ----------
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* offline caching is a bonus: the guide still works */ }));
  }
})();
