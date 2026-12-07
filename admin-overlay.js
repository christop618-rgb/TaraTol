// Applies what the web admin set (admin.html) to the public pages. Plain script, no rebuild needed.
// Reads localStorage "taratol_admin_catalog" (written by admin-data.js) and edits the place lists in place:
//   hidden places are removed, edited places are patched, places the admin added are appended,
//   featured spots are removed/added, and (optionally) unverified "approx." pins are hidden.
// Load it AFTER places.js, extra-places.js and featured.js. Safe to call more than once.
(function () {
  'use strict';
  if (window.TT_ADMIN) { window.TT_ADMIN.apply(); return; }
  var KEY = 'taratol_admin_catalog';
  function read() {
    var c = {}; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { c = {}; }
    var f = c.featured && typeof c.featured === 'object' ? c.featured : {};
    return {
      added: Array.isArray(c.added) ? c.added : [], edits: c.edits && typeof c.edits === 'object' ? c.edits : {},
      hidden: Array.isArray(c.hidden) ? c.hidden : [], verified: c.verified && typeof c.verified === 'object' ? c.verified : {},
      featured: { added: Array.isArray(f.added) ? f.added : [], removed: Array.isArray(f.removed) ? f.removed : [] },
      settings: c.settings && typeof c.settings === 'object' ? c.settings : {},
      spots: c.spots && typeof c.spots === 'object' ? c.spots : {}
    };
  }
  var cfg = read(), hidden = {};
  cfg.hidden.forEach(function (n) { hidden[String(n).toLowerCase()] = 1; });
  var isHidden = function (name) { return !!hidden[String(name).toLowerCase()]; };

  function patchPlaces(list, extra) {
    if (!Array.isArray(list) || list.__ttAdmin) return;
    var out = [];
    list.concat(extra || []).forEach(function (p) {
      if (!p || !p.name) return;
      var e = cfg.edits[p.name];
      if (e) p = Object.assign({}, p, e);
      if (cfg.verified[p.name] && p.approx) { p = Object.assign({}, p); delete p.approx; }
      if (isHidden(p.name)) return;
      if (cfg.settings.hideUnverified && p.approx && p.kind !== 'Town center') return;
      out.push(p);
    });
    list.splice.apply(list, [0, list.length].concat(out));
    Object.defineProperty(list, '__ttAdmin', { value: true });
  }
  function patchFeatured(list) {
    if (!Array.isArray(list) || list.__ttAdmin) return;
    var gone = {}; cfg.featured.removed.forEach(function (n) { gone[String(n).toLowerCase()] = 1; });
    // Spots hidden in admin.html > Spots leave the featured list too; edits to a built-in featured spot (admin.html > Spots) carry over to its pin.
    var hid = {}; (Array.isArray(cfg.spots.hidden) ? cfg.spots.hidden : []).forEach(function (n) { hid[String(n).toLowerCase()] = 1; });
    var ed = cfg.spots.edits && typeof cfg.spots.edits === 'object' ? cfg.spots.edits : {};
    var out = list.filter(function (f) { var k = String(f.name).toLowerCase(); return !gone[k] && !hid[k]; }).map(function (f) {
      var e = ed[f.name]; if (!e || typeof e !== 'object') return f;
      var o = Object.assign({}, f);
      if (Array.isArray(e.categories) && e.categories.length) o.categories = e.categories;
      if (typeof e.image === 'string') o.image = e.image || null;
      if (typeof e.lat === 'number' && typeof e.lon === 'number') { o.lat = e.lat; o.lon = e.lon; }
      return o;
    });
    cfg.featured.added.forEach(function (f) { if (!hid[String(f.name).toLowerCase()] && !out.some(function (o) { return o.name === f.name; })) out.push(f); });
    list.splice.apply(list, [0, list.length].concat(out));
    Object.defineProperty(list, '__ttAdmin', { value: true });
  }
  function apply() {
    patchPlaces(window.TT_PLACES);
    patchPlaces(window.TT_EXTRA, cfg.added.map(function (a) { return Object.assign({ tags: [a.kind] }, a); }));
    patchFeatured(window.TT_FEATURED);
  }
  window.TT_ADMIN = { cfg: cfg, isHidden: isHidden, apply: apply };
  apply();
})();
