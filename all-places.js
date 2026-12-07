// One list of EVERY place the site knows, for every search box and "pick a spot" field:
//   the built-in tourist spots (+ spots the admin added), the Places list (towns, resorts, hotels, churches, hospitals, rivers...),
//   featured spots, and places the admin added online. Places the admin hid are left out, admin edits are applied.
// Use:  TTAllPlaces()        -> Promise of [{ name, town, kind, lat, lon, isSpot, ...spot fields }]
//       TTAllPlaces.watch(fn) -> fn(list) now, and again whenever new admin content arrives online (so a field never goes stale).
// Plain script, no rebuild needed. Load it BEFORE the script that uses it.
(function () {
  'use strict';
  if (window.TTAllPlaces) return;
  var CAT = 'taratol_admin_catalog', lc = function (v) { return String(v == null ? '' : v).toLowerCase(); };
  function need(src, ok) { return ok() ? Promise.resolve() : new Promise(function (res) { var s = document.createElement('script'); s.src = src; s.onload = s.onerror = res; document.head.appendChild(s); }); }
  function catalog() { try { return JSON.parse(localStorage.getItem(CAT)) || {}; } catch (e) { return {}; } }
  var spotsCache = null;
  function baseSpots() {                                   // tourist spots: from the page when it has them, else straight from the data file
    if (window.TTSpots) return window.TTSpots().catch(function () { return []; });
    if (spotsCache) return spotsCache;
    spotsCache = fetch('municipalities.json').then(function (r) { return r.json(); }).then(function (towns) {
      var c = catalog(), sp = c.spots || {}, ed = sp.edits || {}, added = Array.isArray(sp.added) ? sp.added : [];
      return towns.reduce(function (out, t) {
        return out.concat((t.spots || []).concat(added.filter(function (a) { return a && (a.town === t.id || a.town === t.name); })).map(function (s) {
          return Object.assign({}, s, ed[s.name] || {}, { town: t.name, townLat: t.lat, townLon: t.lon });
        }));
      }, []);
    }).catch(function () { return []; });
    setTimeout(function () { spotsCache = null; }, 5000);  // re-read soon: new admin content must show up
    return spotsCache;
  }
  function build() {
    return need('places.js', function () { return window.TT_PLACES; })
      .then(function () { return need('extra-places.js', function () { return window.TT_EXTRA; }); })
      .then(function () { return need('featured.js', function () { return window.TT_FEATURED; }); })
      .then(baseSpots).then(function (spots) {
        var c = catalog(), hidden = {}, edits = c.edits && typeof c.edits === 'object' ? c.edits : {}, seen = {}, out = [];
        (Array.isArray(c.hidden) ? c.hidden : []).forEach(function (n) { hidden[lc(n)] = 1; });
        ((c.spots && Array.isArray(c.spots.hidden)) ? c.spots.hidden : []).forEach(function (n) { hidden[lc(n)] = 1; });
        function add(p, isSpot) {
          if (!p || !p.name) return;
          var k = lc(p.name); if (seen[k] || hidden[k]) return;
          var e = edits[p.name]; if (e && typeof e === 'object') p = Object.assign({}, p, e);
          var lat = p.lat != null ? +p.lat : +p.townLat, lon = p.lon != null ? +p.lon : +p.townLon;
          if (!isSpot && !(isFinite(lat) && isFinite(lon))) return;   // a place with no pin cannot be routed to
          seen[k] = 1; out.push(Object.assign({}, p, { isSpot: !!isSpot, kind: p.kind || (isSpot ? 'Spot' : 'Place') }));
        }
        spots.forEach(function (s) { add(s, true); });
        (window.TT_FEATURED || []).forEach(function (f) { add(f, false); });
        (window.TT_PLACES || []).forEach(function (p) { add(p, false); });
        (window.TT_EXTRA || []).forEach(function (p) { add(p, false); });
        (Array.isArray(c.added) ? c.added : []).forEach(function (p) { add(p, false); });    // places the admin added online
        out.sort(function (a, b) { return lc(a.name) < lc(b.name) ? -1 : lc(a.name) > lc(b.name) ? 1 : 0; });
        return out;
      });
  }
  function TTAllPlaces() { return build(); }
  TTAllPlaces.watch = function (fn) {
    function run() { build().then(function (l) { try { fn(l); } catch (e) { /* a field must never break the page */ } }); }
    run();
    window.addEventListener('taratol-site-updated', run);
  };
  window.TTAllPlaces = TTAllPlaces;
})();
