// Trip planner, "+ Trip" on destinations, and "Continue your trip" on Home.
// Trip Planner page: search every kind of place (spots, beaches, resorts, hotels, churches, hospitals, towns...), add your own stops,
// plan a few hours, half a day or several days, see the route on a Leaflet map, and get a budget that still works when nobody has
// reported a fare yet (it falls back to the fare rates in the fare ledger and the distance of each ride).
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var KEY = 'taratol_trip:' + (localStorage.getItem('taratol_session') || '');
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var OSRM = 'https://router.project-osrm.org/route/v1/driving/';
  var COLORS = ['#0e7c86', '#d9480f', '#2b8a3e', '#c2255c', '#7c5e10', '#495057', '#1971c2'];   // one colour per day
  var peso = function (n) { return '\u20b1' + Math.round(n).toLocaleString('en-US'); };

  function norm(t) {
    t = t && typeof t === 'object' ? t : {};
    t.stops = Array.isArray(t.stops) ? t.stops : [];
    t.days = +t.days > 0 ? +t.days : 1;
    t.len = t.len && /^(hours|half|days)$/.test(t.len.unit) ? t.len : { unit: 'days', n: t.days };   // trips saved before "hours / half day" existed
    t.len.n = Math.max(1, +t.len.n || 1);
    t.custom = Array.isArray(t.custom) ? t.custom : [];
    t.stay = t.stay && typeof t.stay === 'object' ? t.stay : {};
    t.start = t.start || 'first';
    t.mode = t.mode || '';
    t.food = +t.food > 0 ? +t.food : 0;
    t.time = /^\d\d:\d\d$/.test(t.time) ? t.time : '08:00';
    return t;
  }
  function load() { try { var t = JSON.parse(localStorage.getItem(KEY)); if (t && Array.isArray(t.stops)) return norm(t); } catch (e) { /* empty */ } return norm({}); }
  function save(t) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { /* storage full or blocked */ } }
  function has(n) { return load().stops.indexOf(n) > -1; }
  window.TTTrip = { has: has, toggle: function (n) { var t = load(), i = t.stops.indexOf(n); if (i < 0) t.stops.push(n); else t.stops.splice(i, 1); save(t); return i < 0; } };

  // first amount written by the admin, "free" counts as zero, anything else is unknown
  function amount(v) { v = String(v || ''); if (/^\s*free/i.test(v)) return 0; var m = v.replace(/,/g, '').match(/(?:\u20b1|php)\s*(\d+(\.\d+)?)/i) || v.match(/^\s*(\d+(\.\d+)?)\s*$/); return m ? +m[1] : null; }
  function km(a, b) { var r = Math.PI / 180, x = Math.sin((b.y - a.y) * r / 2), y = Math.sin((b.x - a.x) * r / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a.y * r) * Math.cos(b.y * r) * y * y)); }
  function ll(s) { var y = +(s.lat != null ? s.lat : s.townLat), x = +(s.lon != null ? s.lon : s.townLon); return { y: y, x: x, ok: isFinite(y) && isFinite(x) }; }
  var lc = function (v) { return String(v == null ? '' : v).toLowerCase(); };
  function hm(m) { m = Math.round(m); var h = Math.floor(m / 60) % 24, mm = ((m % 60) + 60) % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; }
  function dur(m) { m = Math.round(m); if (m < 60) return m + ' min'; var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); }
  function kindText(p) { return p.isSpot ? ((p.categories || [])[0] || 'Tourist spot') : (p.kind || 'Place'); }
  function defStay(s) {   // a sensible time to spend there, in minutes (the traveller can change it)
    var t = lc([s.kind].concat(s.tags || [], s.categories || []).join(' '));
    if (/hospital|clinic/.test(t)) return 30;
    if (/church|shrine/.test(t)) return 30;
    if (/hotel|inn|lodge/.test(t) && !/resort/.test(t)) return 30;
    if (/town/.test(t)) return 60;
    if (/beach|resort|island|camp|fall|spring|river/.test(t)) return 120;
    return 90;
  }
  var GROUPS = [['all', 'All'], ['spot', 'Tourist spots'], ['beach', 'Beaches'], ['stay', 'Resorts & hotels'], ['church', 'Churches'], ['health', 'Hospitals'], ['town', 'Towns'], ['nature', 'Rivers & falls']];
  var GROUP_RE = { beach: /beach|island/, stay: /resort|hotel|inn|lodge|camp/, church: /church|shrine/, health: /hospital|clinic/, town: /town/, nature: /river|fall|spring|lake|mountain|cave|park/ };
  function inGroup(p, g) {
    if (g === 'all') return true;
    if (g === 'spot') return !!p.isSpot;
    return GROUP_RE[g].test(lc([p.kind].concat(p.tags || [], p.categories || []).join(' ')));
  }

  async function page() {
    var all = [], grp = 'all', q = '', shown = 8, creating = false, pend = null, pendMarker = null, map = null, layer = null, lastSig = '', reports = null;
    var rcache = {}, pending = {}, failed = {};
    var T = function () { return window.TTChain; };

    // tourist spots carry no pin of their own, so borrow the real one from the featured list when it has it
    function enrich(list) {
      var fe = {}; (window.TT_FEATURED || []).forEach(function (f) { if (f && f.name && f.lat != null) fe[lc(f.name)] = f; });
      return list.map(function (s) { if (s.lat == null && fe[lc(s.name)]) return Object.assign({}, s, { lat: fe[lc(s.name)].lat, lon: fe[lc(s.name)].lon }); return s; });
    }
    function setAll(l) { all = enrich(l || []); }
    setAll(await (window.TTAllPlaces ? window.TTAllPlaces() : window.TTSpots()));
    function find(n) {
      var c = load().custom.find(function (x) { return x.name === n; });
      if (c) return { name: c.name, town: 'My own stop', kind: 'My stop', lat: c.lat, lon: c.lon, isSpot: false, custom: true };
      return all.find(function (s) { return s.name === n; });
    }
    var approx = function (s) { return s.lat == null && s.lon == null && !s.custom; };   // pin is only the town centre

    // ---------- settings ----------
    function fillStart() {
      var t = load(), towns = all.filter(function (p) { return /town center/i.test(p.kind || ''); }).map(function (p) { return p.name; });
      $('tpStart').innerHTML = '<option value="first">My first stop</option><option value="me">My current location</option>' + towns.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + ' town center</option>'; }).join('');
      $('tpStart').value = t.start;
      if ($('tpStart').value !== t.start) $('tpStart').value = 'first';
    }
    function modes() { var C = T(); return C && C.fares ? C.fares().map(function (f) { return f.mode; }) : []; }
    function fillMode() {
      var t = load(), ms = modes();
      $('tpModeWrap').hidden = !ms.length;
      if (!ms.length) return;
      $('tpMode').innerHTML = '<option value="*">Cheapest option for each ride</option>' + ms.map(function (m) { return '<option value="' + esc(m) + '">' + esc(m) + '</option>'; }).join('');
      var def = ms.find(function (m) { return /jeepney/i.test(m); }) || ms[0];
      $('tpMode').value = t.mode === '*' || ms.indexOf(t.mode) > -1 ? t.mode : def;
    }
    function fillSettings() {
      var t = load();
      $('tpLen').value = t.len.unit === 'hours' ? 'h' : t.len.unit === 'half' ? 'half' : 'd' + Math.min(7, t.len.n);
      $('tpHours').value = t.len.unit === 'hours' ? t.len.n : 3;
      $('tpHoursWrap').hidden = t.len.unit !== 'hours';
      $('tpTime').value = t.time;
      $('tpFood').value = t.food || '';
      fillStart(); fillMode();
    }

    // ---------- route (real roads from OSRM when online, straight line x 1.25 otherwise) ----------
    var keyOf = function (pts) { return pts.map(function (p) { return p.y.toFixed(5) + ',' + p.x.toFixed(5); }).join(';'); };
    function fallbackRoute(pts) {
      var legs = []; for (var i = 0; i < pts.length - 1; i++) { var d = km(pts[i], pts[i + 1]) * 1.25; legs.push({ km: d, min: d / 30 * 60 }); }
      return { legs: legs, geom: pts.map(function (p) { return [p.y, p.x]; }), road: false };
    }
    async function fetchRoute(pts) {
      try {
        var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 9000);
        var r = await fetch(OSRM + pts.map(function (p) { return p.x + ',' + p.y; }).join(';') + '?overview=full&geometries=geojson', { signal: ctl.signal });
        clearTimeout(to);
        var j = await r.json();
        if (j && j.code === 'Ok' && j.routes && j.routes[0] && j.routes[0].legs.length === pts.length - 1) {
          return { road: true, geom: j.routes[0].geometry.coordinates.map(function (c) { return [c[1], c[0]]; }), legs: j.routes[0].legs.map(function (l) { return { km: l.distance / 1000, min: l.duration / 60 * 1.3 }; }) };   // x1.3: jeepneys and tricycles are slower than a car
        }
      } catch (e) { /* offline or busy: use the straight-line estimate */ }
      return null;
    }
    function getRoute(pts) {
      if (pts.length < 2) return { legs: [], geom: [], road: true };
      var k = keyOf(pts); if (rcache[k]) return rcache[k];
      if (!pending[k] && !(failed[k] && Date.now() - failed[k] < 60000) && navigator.onLine !== false) {
        pending[k] = 1;
        fetchRoute(pts).then(function (r) { delete pending[k]; if (r) { rcache[k] = r; paint(); } else failed[k] = Date.now(); });
      }
      return fallbackRoute(pts);
    }

    // ---------- fare for one ride ----------
    function riderAvg(a, b, mode) {
      if (!reports || !a || !b || a === b) return null;
      var C = T(), r = reports[(C && C.canon ? C.canon(mode) : mode) + '|' + [a, b].sort().join('|')];
      return r && r.n >= 2 ? { avg: r.sum / r.n, n: r.n } : null;   // a single report is not enough to trust
    }
    function legCost(a, b, d, mode) {
      if (d < 0.5) return { amt: 0, walk: true, src: 'walk' };
      var C = T(); if (!C || !C.quote) return null;
      var q = C.quote(d); if (!q.ok) return null;
      var row = mode === '*' ? q.rows.slice().sort(function (x, y) { return x.min - y.min; })[0] : q.rows.find(function (r) { return r.mode === mode; });
      if (!row) return null;
      var rep = riderAvg(a.town, b.town, row.mode);
      if (rep) return { amt: rep.avg, src: 'riders', n: rep.n, mode: row.mode };
      return { amt: row.min, high: row.max, src: 'guide', mode: row.mode };
    }
    async function loadReports() {
      try {
        if (!window.TTSupa) return;
        var r = await window.TTSupa.raw('/rest/v1/fare_reports?select=mode,amount,from_town,to_town&rejected=eq.false&order=id.desc&limit=2000', { timeout: 12000 });
        if (!r.ok) return;
        var C = T(), rows = (await r.json()) || [], m = {};
        rows.forEach(function (x) { if (!x.from_town || !x.to_town || x.from_town === x.to_town) return; var k = (C && C.canon ? C.canon(x.mode) : x.mode) + '|' + [x.from_town, x.to_town].sort().join('|'), a = m[k] || (m[k] = { n: 0, sum: 0 }); a.n++; a.sum += Number(x.amount) || 0; });
        reports = m; paint();
      } catch (e) { /* the fare guide is used instead */ }
    }

    function startPoint(t) {
      if (t.start === 'me' && t.me && isFinite(t.me.y)) return { y: t.me.y, x: t.me.x, ok: true, name: 'My current location', start: true };
      if (t.start !== 'first' && t.start !== 'me') { var p = all.find(function (s) { return s.name === t.start && /town center/i.test(s.kind || ''); }); if (p) { var c = ll(p); return { y: c.y, x: c.x, ok: c.ok, name: p.name + ' town center', town: p.town, start: true }; } }
      return null;
    }

    // ---------- the plan: times, days, budget ----------
    function build(t, list, start, rt) {
      var pts = (start ? [start] : []).concat(list.map(ll));
      var len = t.len, startMin = (+t.time.slice(0, 2)) * 60 + (+t.time.slice(3));
      var cap = len.unit === 'hours' ? len.n * 60 : len.unit === 'half' ? 240 : 600;
      var per = len.unit === 'days' ? Math.max(1, Math.ceil(list.length / len.n)) : 1e9;
      var items = [], day = 1, clock = startMin, used = 0, inDay = 0;
      list.forEach(function (s, i) {
        var li = start ? i : i - 1, leg = li >= 0 ? rt.legs[li] : null, prev = li >= 0 ? (start && i === 0 ? start : list[i - 1]) : null;
        var d = leg ? leg.km : 0, mins = leg ? leg.min : 0, est = false;
        if (leg && prev && ((prev.start ? false : approx(prev)) || approx(s)) && d < 1) { d = 3; mins = 12; est = true; }   // two pins at the same town centre: assume a short ride
        var stay = +t.stay[s.name] > 0 ? +t.stay[s.name] : defStay(s);
        if (len.unit === 'days' && inDay > 0 && (inDay >= per || used + mins + stay > cap)) { day++; clock = startMin; used = 0; inDay = 0; }
        var arrive = clock + mins, leave = arrive + stay;
        items.push({ s: s, day: day, d: d, mins: mins, est: est, stay: stay, arrive: arrive, leave: leave, prev: prev, hasLeg: !!leg });
        clock = leave; used += mins + stay; inDay++;
      });
      return { items: items, startMin: startMin, cap: cap, days: day, endMin: items.length ? items[items.length - 1].leave : startMin, pts: pts };
    }
    function budget(t, plan, mode) {
      var transport = 0, high = 0, unknown = 0, rides = [], kmTot = 0, fees = 0, noFee = 0, riders = 0;
      plan.items.forEach(function (it) {
        if (it.hasLeg) {
          kmTot += it.d;
          var from = it.prev, c = legCost(from, it.s, it.d, mode);
          if (!c) unknown++; else { transport += c.amt; high += c.high != null ? c.high : c.amt; if (c.src === 'riders') riders++; }
          rides.push({ from: from ? from.name : '', to: it.s.name, d: it.d, est: it.est, c: c });
        }
        var f = amount(it.s.fee); if (f === null) { if (!it.s.custom && it.s.isSpot) noFee++; } else fees += f;
      });
      var len = t.len, factor = len.unit === 'hours' ? Math.min(1, len.n / 8) : len.unit === 'half' ? 0.5 : Math.max(plan.days, len.n);
      var food = t.food * factor;
      return { transport: transport, high: high, unknown: unknown, rides: rides, km: kmTot, fees: fees, noFee: noFee, riders: riders, food: food, total: transport + fees + food };
    }

    // ---------- search ----------
    function refPoint(t, list) {
      if (list.length) { var c = ll(list[list.length - 1]); if (c.ok) return c; }
      return startPoint(t);
    }
    function renderChips() {
      $('tpChips').innerHTML = GROUPS.map(function (g) { return '<button type="button" class="tp-chip' + (g[0] === grp ? ' on' : '') + '" data-grp="' + g[0] + '" aria-pressed="' + (g[0] === grp) + '">' + g[1] + '</button>'; }).join('');
    }
    function renderRes() {
      var t = load(), list = t.stops.map(find).filter(Boolean), inTrip = {}; t.stops.forEach(function (n) { inTrip[n] = 1; });
      var ref = refPoint(t, list), toks = lc(q).split(/\s+/).filter(Boolean);
      var rows = all.filter(function (p) { return inGroup(p, grp); }).filter(function (p) {
        if (!toks.length) return true;
        var h = lc([p.name, p.town, p.kind].concat(p.tags || [], p.categories || []).join(' '));
        return toks.every(function (k) { return h.indexOf(k) > -1; });
      }).map(function (p) { var c = ll(p); return { p: p, d: ref && c.ok ? km(ref, c) : null }; });
      rows.sort(function (a, b) {
        if (toks.length) { var x = lc(a.p.name).indexOf(toks[0]) === 0 ? 0 : 1, y = lc(b.p.name).indexOf(toks[0]) === 0 ? 0 : 1; if (x !== y) return x - y; }
        else if (!ref) { if (!!a.p.isSpot !== !!b.p.isSpot) return a.p.isSpot ? -1 : 1; }
        if (ref && a.d != null && b.d != null && a.d !== b.d) return a.d - b.d;
        return lc(a.p.name) < lc(b.p.name) ? -1 : 1;
      });
      var html = rows.slice(0, shown).map(function (r) {
        var p = r.p, on = inTrip[p.name];
        return '<div class="tp-card bg-cardSurface tp-res"><div><b class="font-serif">' + esc(p.name) + '</b><p class="text-xs">' + esc(kindText(p)) + ' &middot; ' + esc(p.town || '') + (r.d != null && ref ? ' &middot; ' + (r.d < 0.1 ? 'right here' : r.d.toFixed(1) + ' km from ' + (list.length ? 'your last stop' : 'your start')) : '') + '</p></div><button type="button" class="tp-btn tp-sm' + (on ? ' tp-on' : '') + '" data-add="' + esc(p.name) + '">' + (on ? 'Added \u2713' : 'Add') + '</button></div>';
      }).join('');
      $('tpRes').innerHTML = html || '<div class="tp-card bg-cardSurface">No places match. Try another word, pick a different group, or add your own stop.</div>';
      $('tpCount').textContent = rows.length + ' place' + (rows.length === 1 ? '' : 's') + (!toks.length && ref ? ', nearest to your ' + (list.length ? 'last stop' : 'start') + ' first' : '');
      $('tpMore').hidden = rows.length <= shown;
    }

    // ---------- map ----------
    function ensureMap() {
      if (map || !window.L) return;
      map = L.map('tpMap', { dragging: !L.Browser.mobile, scrollWheelZoom: false, tap: false }).setView([14.1139, 122.9441], 9);   // one finger scrolls the page on a phone; two fingers move the map
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      layer = L.layerGroup().addTo(map);
      map.on('click', function (e) {
        if (!creating) return;
        pend = { y: e.latlng.lat, x: e.latlng.lng };
        if (pendMarker) pendMarker.setLatLng(e.latlng); else pendMarker = L.marker(e.latlng).addTo(map);
        $('tpCStat').textContent = 'Location set. Type a name and tap Add stop.';
      });
    }
    function drawMap(plan, start, rt) {
      var show = plan.items.length > 0 || creating;
      $('tpMapBox').hidden = !show;
      if (!show) return;
      if (!window.L) { $('tpMapMsg').hidden = false; return; }
      $('tpMapMsg').hidden = true;
      ensureMap(); map.invalidateSize();
      layer.clearLayers();
      var bounds = [], seen = {};
      var shift = function (p) { var k = p.y.toFixed(4) + ',' + p.x.toFixed(4), n = seen[k] = (seen[k] || 0) + 1; if (n === 1) return [p.y, p.x]; var a = n * 2.4; return [p.y + Math.sin(a) * 0.0016 * Math.ceil(n / 3), p.x + Math.cos(a) * 0.0016 * Math.ceil(n / 3)]; };   // pins on the same spot are fanned out a little so each number shows
      if (rt.geom.length > 1) {
        L.polyline(rt.geom, { color: '#ffffff', weight: 8, opacity: .9 }).addTo(layer);
        L.polyline(rt.geom, { color: '#0e7c86', weight: 5, opacity: .95, dashArray: rt.road ? null : '8 8' }).addTo(layer);
        rt.geom.forEach(function (g) { bounds.push(g); });
      }
      if (start) { var sp = shift(start); bounds.push(sp); L.marker(sp, { icon: L.divIcon({ className: 'tp-pin', html: '<span style="background:#063b46">S</span>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).bindPopup('<b>Start</b><br>' + esc(start.name)).addTo(layer); }
      plan.items.forEach(function (it, i) {
        var c = ll(it.s); if (!c.ok) return;
        var pp = shift(c); bounds.push(pp);
        L.marker(pp, { icon: L.divIcon({ className: 'tp-pin', html: '<span style="background:' + COLORS[(it.day - 1) % COLORS.length] + '">' + (i + 1) + '</span>', iconSize: [30, 30], iconAnchor: [15, 15] }) })
          .bindPopup('<b>' + (i + 1) + '. ' + esc(it.s.name) + '</b><br>' + esc(kindText(it.s) + ' \u00b7 ' + (it.s.town || '')) + '<br>' + hm(it.arrive) + ' \u2013 ' + hm(it.leave) + (approx(it.s) ? '<br><i>Pin is the town center, not the exact spot</i>' : '')).addTo(layer);
      });
      var sig = plan.items.map(function (i) { return i.s.name; }).join('|') + '#' + (start ? start.name : '');
      if (bounds.length && sig !== lastSig) { lastSig = sig; map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 }); }
      var dp = $('tpRoadNote'); if (dp) dp.textContent = plan.items.length > 1 || start ? (rt.road ? 'Route follows real roads.' : 'Showing a straight-line estimate (the road route could not be loaded).') : '';
    }

    // ---------- itinerary + budget ----------
    function paint() {
      var t = load(), list = t.stops.map(find).filter(Boolean), start = startPoint(t);
      var pts = (start ? [start] : []).concat(list.map(ll)).filter(function (p) { return p.ok; });
      var rt = pts.length === (start ? 1 : 0) + list.length ? getRoute(pts) : fallbackRoute(pts);
      var mode = $('tpMode') && !$('tpModeWrap').hidden ? $('tpMode').value : '*';
      var plan = build(t, list, start, rt), b = budget(t, plan, mode), len = t.len, html = '', warn = '';
      var capTxt = len.unit === 'hours' ? len.n + ' hour' + (len.n > 1 ? 's' : '') : len.unit === 'half' ? 'half a day' : '';
      if (len.unit !== 'days' && plan.items.length && plan.endMin - plan.startMin > plan.cap) warn = 'This plan needs about ' + dur(plan.endMin - plan.startMin) + ' but you chose ' + capTxt + '. Remove a stop, shorten the time at a place, or choose a longer trip.';
      else if (len.unit === 'days' && plan.days > len.n) warn = 'These stops need ' + plan.days + ' days but you chose ' + len.n + '. Remove a stop or choose more days.';
      var lastDay = 0;
      plan.items.forEach(function (it, i) {
        if (it.day !== lastDay) {
          lastDay = it.day;
          var dayItems = plan.items.filter(function (x) { return x.day === it.day; });
          html += '<h2 class="font-serif text-lg font-bold tp-day"><span class="tp-dot" style="background:' + COLORS[(it.day - 1) % COLORS.length] + '"></span>' + (len.unit === 'days' ? 'Day ' + it.day : len.unit === 'half' ? 'Half-day trip' : 'Short trip') + ' <small>' + hm(dayItems[0].arrive - dayItems[0].mins) + ' \u2013 ' + hm(dayItems[dayItems.length - 1].leave) + '</small></h2>';
        }
        var fee = amount(it.s.fee);
        var ride = !it.hasLeg ? (start ? '' : 'Start here') : it.d < 0.5 ? 'Walkable from the last stop' : (it.est ? 'About ' : '') + it.d.toFixed(1) + ' km \u00b7 ride about ' + dur(it.mins) + (it.est ? ' (pins share a town center, so this is a guess)' : '');
        html += '<div class="bg-cardSurface tp-card tp-stop"><div class="tp-stopmain"><span class="tp-num" style="background:' + COLORS[(it.day - 1) % COLORS.length] + '">' + (i + 1) + '</span><div><a href="' + (it.s.custom ? 'javascript:void(0)' : it.s.isSpot === false ? 'map.html#' + encodeURIComponent(it.s.name) : 'detail.html#spot=' + encodeURIComponent(it.s.name) + '&town=' + encodeURIComponent(it.s.town)) + '"><b class="font-serif">' + esc(it.s.name) + '</b></a>' +
          '<p class="text-xs">' + hm(it.arrive) + ' \u2013 ' + hm(it.leave) + (ride ? ' &middot; ' + esc(ride) : '') + '</p>' +
          '<p class="text-xs">' + esc(kindText(it.s)) + (it.s.town && !it.s.custom ? ' &middot; ' + esc(it.s.town) : '') + (fee === null ? '' : ' &middot; ' + (fee === 0 ? 'Free entrance' : 'Entrance ' + peso(fee))) + '</p></div></div>' +
          '<div class="tp-ctl"><label class="text-xs">Stay <select data-stay="' + esc(it.s.name) + '" class="tp-sel">' + [15, 30, 45, 60, 90, 120, 180, 240, 300].map(function (m) { return '<option value="' + m + '"' + (m === it.stay ? ' selected' : '') + '>' + dur(m) + '</option>'; }).join('') + (([15, 30, 45, 60, 90, 120, 180, 240, 300].indexOf(it.stay) < 0) ? '<option value="' + it.stay + '" selected>' + dur(it.stay) + '</option>' : '') + '</select></label>' +
          '<span class="tp-arrows"><button type="button" class="tp-x2" data-up="' + esc(it.s.name) + '" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>&#9650;</button><button type="button" class="tp-x2" data-dn="' + esc(it.s.name) + '" aria-label="Move down"' + (i === plan.items.length - 1 ? ' disabled' : '') + '>&#9660;</button></span>' +
          '<button type="button" class="tp-x" data-no-result data-rm="' + esc(it.s.name) + '">Remove</button></div></div>';
      });
      if (warn) html = '<div class="tp-warn" role="alert">' + esc(warn) + '</div>' + html;
      if (list.length) {
        var tr = b.unknown && !b.rides.length ? 'unavailable' : peso(b.transport) + (b.high > b.transport + 0.5 ? ' \u2013 ' + peso(b.high) : '');
        var modeLbl = mode === '*' ? 'cheapest option' : mode;
        html += '<div class="bg-cardSurface tp-box"><b class="font-serif text-lg">Estimated budget</b><p class="text-xs">Per person, in pesos. Lodging and special-hire rides are not included.</p><div class="tp-bl">' +
          '<div><span>Transport<small>' + (b.rides.length ? b.rides.length + ' ride' + (b.rides.length > 1 ? 's' : '') + ', about ' + b.km.toFixed(1) + ' km, ' + esc(modeLbl) : (list.length < 2 && !start ? 'Add a second stop or a starting point to estimate rides' : 'No rides yet')) + '</small></span><b>' + tr + '</b></div>' +
          '<div><span>Entrance fees<small>' + (b.noFee ? b.noFee + ' place' + (b.noFee > 1 ? 's' : '') + ' with no fee listed yet' : 'From the places listed') + '</small></span><b>' + peso(b.fees) + '</b></div>' +
          (b.food ? '<div><span>Food &amp; extras<small>' + peso(t.food) + ' per day</small></span><b>' + peso(b.food) + '</b></div>' : '') +
          '<div class="tp-tot"><span>About</span><b>' + peso(b.total) + (b.high > b.transport + 0.5 ? ' \u2013 ' + peso(b.total + (b.high - b.transport)) : '') + '</b></div></div>' +
          (b.unknown ? '<p class="text-xs tp-note">' + b.unknown + ' ride' + (b.unknown > 1 ? 's' : '') + ' could not be priced because the fare ledger is not ready. Reload the page in a moment.</p>' : '') +
          '<p class="text-xs tp-note">Rides are priced from the TaraTol fare guide by distance' + (b.riders ? ', or from what riders reported for that route (' + b.riders + ' ride' + (b.riders > 1 ? 's' : '') + ')' : '') + '. Taxis and special-hire tricycles are charged per vehicle, not per person. Confirm the fare before you ride.</p>' +
          (b.rides.length ? '<details class="tp-det"><summary>How each ride was priced</summary>' + b.rides.map(function (r) { return '<p class="text-xs">' + esc(r.from ? r.from + ' \u2192 ' : '') + esc(r.to) + ': ' + (r.d < 0.5 ? 'walkable' : (r.est ? '~' : '') + r.d.toFixed(1) + ' km') + ' \u2192 ' + (!r.c ? 'not priced' : r.c.walk ? '\u20b10' : peso(r.c.amt) + (r.c.high != null && r.c.high > r.c.amt ? '\u2013' + peso(r.c.high) : '') + ' (' + (r.c.src === 'riders' ? 'average of ' + r.c.n + ' rider reports' : 'fare guide') + ', ' + esc(r.c.mode) + ')') + '</p>'; }).join('') + '</details>' : '') +
          '<button type="button" id="tpSort" class="tp-btn">Arrange by distance</button></div>';
      }
      $('tpList').innerHTML = html || '<div class="bg-cardSurface tp-card">No stops in your trip yet. Search above and tap Add.</div>';
      drawMap(plan, start, rt);
      renderRes();
    }

    // ---------- wiring ----------
    function setLen() {
      var t = load(), v = $('tpLen').value;
      if (v === 'h') t.len = { unit: 'hours', n: Math.min(12, Math.max(1, Math.round(+$('tpHours').value || 3))) };
      else if (v === 'half') t.len = { unit: 'half', n: 1 };
      else t.len = { unit: 'days', n: +v.slice(1) };
      t.days = t.len.unit === 'days' ? t.len.n : 1;
      save(t); $('tpHoursWrap').hidden = v !== 'h'; paint();
    }
    $('tpLen').onchange = function () { setLen(); window.TTOk && TTOk('Trip updated', $('tpLen').options[$('tpLen').selectedIndex].text + ' selected.'); };
    $('tpHours').onchange = setLen;
    $('tpTime').onchange = function () { var t = load(); t.time = this.value || '08:00'; save(t); paint(); };
    $('tpFood').onchange = function () { var t = load(); t.food = Math.max(0, +this.value || 0); save(t); paint(); };
    $('tpMode').onchange = function () { var t = load(); t.mode = this.value; save(t); paint(); };
    $('tpStart').onchange = function () {
      var t = load(), v = this.value;
      if (v !== 'me') { t.start = v; save(t); paint(); return; }
      if (!navigator.geolocation) { this.value = t.start === 'me' ? 'first' : t.start; return window.TTErr && TTErr([], 'Location not available', 'This device cannot share its location. Choose a town instead.'); }
      var sel = this;
      navigator.geolocation.getCurrentPosition(function (p) { var t2 = load(); t2.start = 'me'; t2.me = { y: p.coords.latitude, x: p.coords.longitude }; save(t2); paint(); }, function () { sel.value = load().start === 'me' ? 'first' : load().start; window.TTErr && TTErr([], 'Location not available', 'Allow location access for this site, or choose a town as your start.'); }, { timeout: 10000 });
    };
    $('tpInput').oninput = function () { q = this.value; shown = 8; renderRes(); };
    $('tpChips').onclick = function (e) { var g = e.target.getAttribute && e.target.getAttribute('data-grp'); if (!g) return; grp = g; shown = 8; renderChips(); renderRes(); };
    $('tpMore').onclick = function () { shown += 10; renderRes(); };
    $('tpRes').onclick = function (e) {
      var n = e.target.getAttribute && e.target.getAttribute('data-add'); if (!n) return;
      var on = window.TTTrip.toggle(n); paint(); window.TTOk && TTOk(on ? 'Added to trip' : 'Removed', n + (on ? ' is now in your trip.' : ' was removed from your trip.'));
    };
    // my own stop: tap the map (or use my location), give it a name
    function ownOpen(on) {
      creating = on; pend = null; if (pendMarker && map) { map.removeLayer(pendMarker); pendMarker = null; }
      $('tpOwnBox').hidden = !on; $('tpOwn').hidden = on; $('tpCName').value = '';
      $('tpCStat').textContent = on ? 'Tap the map where the stop is, or use your location.' : '';
      paint(); if (on) $('tpMapBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    $('tpOwn').onclick = function () { ownOpen(true); };
    $('tpCCancel').onclick = function () { ownOpen(false); };
    $('tpCGps').onclick = function () {
      if (!navigator.geolocation) return window.TTErr && TTErr([], 'Location not available', 'This device cannot share its location. Tap the map instead.');
      navigator.geolocation.getCurrentPosition(function (p) { pend = { y: p.coords.latitude, x: p.coords.longitude }; if (map) { map.setView([pend.y, pend.x], 15); if (pendMarker) pendMarker.setLatLng([pend.y, pend.x]); else pendMarker = L.marker([pend.y, pend.x]).addTo(map); } $('tpCStat').textContent = 'Using your location. Type a name and tap Add stop.'; }, function () { window.TTErr && TTErr([], 'Location not available', 'Allow location access for this site, or tap the map instead.'); }, { timeout: 10000 });
    };
    $('tpCAdd').onclick = function () {
      var name = $('tpCName').value.trim();
      if (!pend) return window.TTErr && TTErr([], 'Stop not added', 'Tap the map to place the stop first.');
      if (name.length < 2) return window.TTErr && TTErr([$('tpCName')], 'Stop not added', 'Type a name for this stop.');
      var t = load(), base = name, n = 2;
      while (find(name)) name = base + ' (' + n++ + ')';
      t.custom.push({ name: name, lat: pend.y, lon: pend.x }); t.stops.push(name); save(t);
      ownOpen(false); window.TTOk && TTOk('Added to trip', name + ' is now in your trip.');
    };
    $('tpList').onchange = function (e) { var n = e.target.getAttribute && e.target.getAttribute('data-stay'); if (!n) return; var t = load(); t.stay[n] = +e.target.value; save(t); paint(); };
    $('tpList').onclick = function (e) {
      var g = function (a) { return e.target.getAttribute && e.target.getAttribute(a); }, t, i;
      var n = g('data-rm');
      if (n) { t = load(); i = t.stops.indexOf(n); if (i > -1) t.stops.splice(i, 1); t.custom = t.custom.filter(function (c) { return c.name !== n; }); delete t.stay[n]; save(t); paint(); window.TTOk && TTOk('Removed', n + ' was removed from your trip.'); return; }
      var up = g('data-up'), dn = g('data-dn');
      if (up || dn) { t = load(); i = t.stops.indexOf(up || dn); var j = up ? i - 1 : i + 1; if (i > -1 && j > -1 && j < t.stops.length) { var x = t.stops[i]; t.stops[i] = t.stops[j]; t.stops[j] = x; save(t); paint(); } return; }
      if (e.target.id !== 'tpSort') return;
      t = load();
      var left = t.stops.map(find).filter(Boolean), start = startPoint(t), out = [];
      if (!start && left.length) out.push(left.shift());
      while (left.length) { var last = out.length ? ll(out[out.length - 1]) : start; left.sort(function (a, b) { return km(last, ll(a)) - km(last, ll(b)); }); out.push(left.shift()); }
      t.stops = out.map(function (s) { return s.name; }); save(t); paint();
      window.TTOk && TTOk(out.length > 1 ? 'Trip arranged' : 'Nothing to arrange', out.length > 1 ? 'Stops are ordered by straight-line distance.' : 'Add at least two stops.');
    };

    fillSettings(); renderChips(); paint();
    if (T() && T().ready) T().ready.then(function () { fillMode(); paint(); });   // the fare ledger finishes starting a moment after the page opens
    loadReports();
    if (window.TTAllPlaces) window.TTAllPlaces.watch(function (l) { setAll(l); fillStart(); paint(); });   // new admin content arrives after the page opens
  }

  function home() {
    var more = [].find.call(document.querySelectorAll('h2'), function (h) { return /Featured Spots/i.test(h.textContent); });
    if (!more) return;
    var n = load().stops.length, a = document.createElement('a');
    a.href = 'trip.html'; a.className = 'bg-cardSurface tp-card'; a.style.marginBottom = '16px';
    a.innerHTML = '<div><b class="font-serif">' + (n ? 'Continue your trip' : 'Plan a trip') + '</b><p class="text-xs">' + (n ? n + ' stop(s) added' : 'Pick places, see the route and estimate your budget') + '</p></div><b>›</b>';
    var row = more.parentElement; row.parentElement.insertBefore(a, row);
  }
  var css = document.createElement('style');
  css.textContent = '.tp-card{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px;border-radius:18px;color:#1e293b}.tp-btn{padding:12px 16px;border-radius:16px;background:#38C5C8;color:#063b46;font-weight:700}.tp-x{font-size:13px;font-weight:700;color:#b91c1c}.tp-day{color:#fff;display:flex;align-items:center;gap:8px}.tp-day small{font:600 12px Inter,sans-serif;opacity:.85}html[data-theme=light][data-style=solid] .tp-day{color:#0f2a33}html[data-theme=dark] .tp-card,html[data-theme=dark] .tp-box{color:#e8f4f5}html[data-theme=dark] body .tp-x{color:#fca5a5!important}' +
    '#tpSet [hidden],#tpFind [hidden],#tpMapBox [hidden],#tpMapBox[hidden]{display:none!important}.tp-box{padding:16px;border-radius:18px;color:#1e293b;display:flex;flex-direction:column;gap:10px}.tp-box label{font:700 11px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;display:block}.tp-box input,.tp-box select,.tp-sel{display:block;width:100%;margin-top:4px;border:1px solid rgba(6,59,70,.25);border-radius:12px;padding:10px;font:600 15px Inter,sans-serif;color:#063B46;background:rgba(255,255,255,.85);text-transform:none;letter-spacing:0}' +
    '.tp-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tp-chips{display:flex;flex-wrap:wrap;gap:6px}.tp-chip{border:1px solid rgba(6,59,70,.25);background:rgba(255,255,255,.6);color:#063B46;font:700 12px Inter,sans-serif;border-radius:999px;padding:8px 12px}.tp-chip.on{background:#0e7c86;color:#fff;border-color:#0e7c86}' +
    '.tp-sm{padding:8px 14px;font-size:13px;flex:0 0 auto}.tp-on{background:#d1fae5;color:#065f46}.tp-res b{font-size:15px}.tp-stop{flex-direction:column;align-items:stretch}.tp-stopmain{display:flex;gap:10px;align-items:flex-start}.tp-num{flex:0 0 auto;width:30px;height:30px;border-radius:50%;color:#fff;font:700 13px Inter,sans-serif;display:flex;align-items:center;justify-content:center}.tp-ctl{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;flex-wrap:wrap}.tp-ctl label{margin:0}.tp-ctl .tp-sel{width:auto;margin:0 0 0 4px;display:inline-block;padding:6px 8px;font-size:13px}' +
    '.tp-arrows{display:inline-flex;gap:4px}.tp-x2{width:36px;height:36px;border-radius:10px;border:1px solid rgba(6,59,70,.25);background:rgba(255,255,255,.7);color:#063b46;font-size:12px}.tp-x2:disabled{opacity:.35}.tp-dot{width:12px;height:12px;border-radius:50%;border:2px solid #fff;display:inline-block}' +
    '.tp-warn{padding:12px 14px;border-radius:14px;background:#fff7ed;border:1px solid #fdba74;color:#7c2d12;font:600 13px/1.4 Inter,sans-serif}.tp-bl>div{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(6,59,70,.12)}.tp-bl small{display:block;font:500 11px Inter,sans-serif;opacity:.75}.tp-tot{font-size:17px;border-bottom:0!important}.tp-note{opacity:.8}.tp-det summary{cursor:pointer;font:700 13px Inter,sans-serif;padding:6px 0}.tp-det p{padding:3px 0}' +
    '#tpMapBox{position:relative;z-index:0;isolation:isolate;border-radius:18px;overflow:hidden;border:1px solid rgba(6,59,70,.2);flex-shrink:0}#tpMap{height:300px;width:100%;background:#dfe9ea}.tp-pin span{display:flex;width:30px;height:30px;border-radius:50%;color:#fff;font:700 13px Inter,sans-serif;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)}#tpRoadNote{font-size:11px;padding:6px 10px;background:rgba(255,255,255,.9);color:#334155}#tpMapMsg{padding:20px;text-align:center;font-size:13px}' +
    'html[data-theme=dark] .tp-box input,html[data-theme=dark] .tp-box select,html[data-theme=dark] .tp-sel{background:#1b343d;color:#e8f4f5;border-color:#3b5b66}html[data-theme=dark] .tp-chip,html[data-theme=dark] .tp-x2{background:#1b343d;color:#e8f4f5;border-color:#3b5b66}html[data-theme=dark] .tp-chip.on{background:#0e7c86}html[data-theme=dark] .tp-on{background:#064e3b;color:#d1fae5}html[data-theme=dark] .tp-warn{background:#3b2410;color:#fed7aa;border-color:#9a3412}';
  document.head.appendChild(css);
  addEventListener('load', function () { if ($('tpList')) page(); else if (/dashboard/.test(location.pathname)) home(); });
})();
