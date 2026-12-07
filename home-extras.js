// TaraTol Home page extra, below "Towns": "Historical features" (places to visit with each spot's description and history).
// Plain script (not part of bundle.js), so no rebuild is needed.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;

  // ================= 1. Historical features =================
  const PLACES = [
    { img: 'calaguas', title: 'Calaguas Island', town: 'Vinzons', cats: ['Beach', 'Island'], spots: ['Calaguas Island'], own: true },
    { img: 'bagasbas', title: 'Bagasbas Beach', town: 'Daet', cats: ['Beach'], spots: ['Bagasbas Beach'], own: true },
    { img: 'mercedes', title: 'Mercedes', town: 'Mercedes', cats: ['Beach', 'Island'], spots: ['Mercedes Fish Port', 'Siete Indios Islands', 'Apuao Grande Island'] },
    { img: 'josepanganiban', title: 'Jose Panganiban', town: 'Jose Panganiban', cats: ['Heritage', 'Beach'], spots: ['Plaridel Park', 'Paracale-Jose Panganiban Mining Trail', 'Luklukan Waters'] },
    { img: 'capalonga', title: 'Capalonga', town: 'Capalonga', cats: ['Heritage', 'Island', 'Beach'], spots: ['Capalonga Shrine', 'Mangkudo Island', 'San Roque Beach'] },
    // Shown only after "Show more places" is pressed. No photos yet, so they use the province map.
    { img: 'firstrizal', title: 'First Rizal Monument', town: 'Daet', cats: ['Heritage'], spots: ['First Rizal Monument'], own: true, more: true, nophoto: true, src: 'img/camarines_norte_map.png' },
    { img: 'museobulawan', title: 'Museo Bulawan', town: 'Daet', cats: ['Heritage'], spots: ['Museo Bulawan'], own: true, more: true, nophoto: true, src: 'img/camarines_norte_map.png' },
    { img: 'vinzonschurch', title: 'Vinzons Church', town: 'Vinzons', cats: ['Heritage'], spots: ['Vinzons Church (one of the oldest in the province)'], own: true, more: true, nophoto: true, src: 'img/camarines_norte_map.png' },
    { img: 'mtlabo', title: 'Mount Labo', town: 'Labo', cats: ['Nature'], spots: ['Mt. Labo eco-trail'], own: true, more: true, nophoto: true, src: 'img/camarines_norte_map.png' },
    { img: 'maculabo', title: 'Maculabo Island', town: 'Paracale', cats: ['Island'], spots: ['Maculabo Island'], own: true, more: true, nophoto: true, src: 'img/camarines_norte_map.png' }
  ];
  let filter = 'All', showMore = false, CARDS = PLACES;      // CARDS = PLACES minus spots the admin hid, plus a card for each spot the admin added (admin.html > Spots)
  const INFO = {}, PICK = {};

  const shown = () => CARDS.filter(p => showMore || !p.more);
  function drawChips() {
    const cats = ['All'].concat([...new Set(shown().flatMap(p => p.cats))]);
    if (filter !== 'All' && !cats.includes(filter)) filter = 'All';
    $('hfChips').innerHTML = cats.map(c => '<button type="button" class="hf-chip' + (c === filter ? ' on' : '') + '" data-c="' + esc(c) + '" aria-pressed="' + (c === filter) + '">' + esc(c) + '</button>').join('');
  }
  function infoHtml(p, spot) {
    const i = INFO[spot] || {};
    const para = t => String(t).split(/\n\s*\n/).map(x => '<p>' + esc(x.trim()) + '</p>').join('');
    return '<h5>The place</h5>' + (i.about ? para(i.about) : '<p>A description has not been added yet.</p>') +
      '<h5>History</h5>' + (i.culture ? para(i.culture) : '<p>A history has not been added yet.</p>') +
      '<a class="hf-more" href="detail.html#spot=' + enc(spot) + '&town=' + enc(p.town) + '">Open full details &rarr;</a>';
  }
  function drawPlaces() {
    const list = shown().filter(p => filter === 'All' || p.cats.includes(filter));
    const extra = CARDS.filter(p => p.more).length;
    const mb = $('hfMore'); if (mb) { mb.hidden = !extra; mb.textContent = showMore ? 'Show fewer places' : 'Show more places (' + extra + ')'; mb.setAttribute('aria-expanded', showMore); }
    $('hfGrid').innerHTML = list.map(p => {
      const cur = PICK[p.img] || p.spots[0];
      const tag = '<span class="hf-tag">' + esc(p.cats.join(' \u2022 ')) + '</span>';
      const pic = p.nophoto
        ? '<div class="hf-photo hf-nophoto"><img src="' + esc(photo(p)) + '" alt="" loading="lazy">' + tag + '</div>'
        : '<button type="button" class="hf-photo" data-img="' + esc(photo(p)) + '" data-cap="' + esc(p.title + ', ' + p.town) + '" aria-label="Enlarge photo of ' + esc(p.title) + '">' +
          '<img src="' + esc(photo(p)) + '" alt="' + esc(p.title + ', ' + p.town) + '" loading="lazy">' + tag + '</button>';
      return '<article class="hf-card">' + pic +
        '<div class="hf-body"><span class="hf-town">' + esc(p.town) + ', Camarines Norte</span><h3 class="hf-title">' + esc(p.title) + '</h3>' +
        (p.spots.length < 2 ? '' : '<div class="hf-spots" role="group" aria-label="Spots in ' + esc(p.title) + '">' + p.spots.map(s => '<button type="button" class="hf-spot' + (s === cur ? ' on' : '') + '" data-card="' + p.img + '" data-spot="' + esc(s) + '" aria-pressed="' + (s === cur) + '">' + esc(s) + '</button>').join('') + '</div>') +
        '<div class="hf-info" id="hfinfo-' + p.img + '">' + infoHtml(p, cur) + '</div>' +
        (p.nophoto ? '<p class="hf-note">Photo coming soon.</p>' : p.own ? '' : '<p class="hf-note">Photo shows the town; spots here share it.</p>') + '</div></article>';
    }).join('');
  }
  const photo = p => p.src || 'img/' + p.img + '.jpg';
  const lowName = v => String(v == null ? '' : v).toLowerCase();
  // What the admin did in admin.html > Spots (kept in localStorage "taratol_admin_catalog"): hidden names, edits to built-in spots, spots added.
  function adminSpots() {
    let sp = {}; try { sp = (JSON.parse(localStorage.getItem('taratol_admin_catalog')) || {}).spots || {}; } catch (e) { sp = {}; }
    return { hid: new Set((Array.isArray(sp.hidden) ? sp.hidden : []).map(lowName)), ed: sp.edits && typeof sp.edits === 'object' ? sp.edits : {}, added: Array.isArray(sp.added) ? sp.added : [] };
  }
  function mergeSpots(d, a) {
    const KEYS = ['categories', 'about', 'culture', 'image'];
    const good = (k, v) => k === 'categories' ? Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string') : typeof v === 'string';
    const patch = (s, e) => { const o = Object.assign({}, s); if (e && typeof e === 'object') KEYS.forEach(k => { if (k in e && good(k, e[k])) { if (e[k] === '') delete o[k]; else o[k] = e[k]; } }); return o; };
    d.forEach(t => { t.spots = (t.spots || []).filter(s => !a.hid.has(lowName(s.name))).map(s => patch(s, a.ed[s.name])); });
    a.added.forEach(x => {
      const t = x && d.find(y => y.id === x.town);
      if (t && typeof x.name === 'string' && x.name && !a.hid.has(lowName(x.name)) && !d.some(y => y.spots.some(s => lowName(s.name) === lowName(x.name)))) t.spots.push(patch({ name: x.name, categories: [] }, x));
    });
  }
  function buildCards(d, a) {
    const cards = PLACES.map(p => Object.assign({}, p, { spots: p.spots.filter(n => !a.hid.has(lowName(n))), cats: p.cats.slice() })).filter(p => p.spots.length);
    if (!d) return cards;
    const meta = {}; d.forEach(t => t.spots.forEach(s => { meta[lowName(s.name)] = { s, town: t.name }; }));
    const used = new Set();
    cards.forEach(p => p.spots.forEach(n => { used.add(lowName(n)); const m = meta[lowName(n)]; if (m) (m.s.categories || []).forEach(c => { if (!p.cats.includes(c)) p.cats.push(c); }); }));
    let n = 0;
    d.forEach(t => t.spots.forEach(s => {
      if (used.has(lowName(s.name)) || !(s.about || s.culture)) return;
      cards.push({ img: 'x' + (n++), src: s.image ? (/^data:image\//.test(s.image) ? s.image : 'img/' + s.image + '.jpg') : 'img/camarines_norte_map.png', title: s.name, town: t.name, cats: (s.categories || []).slice(), spots: [s.name], own: true });
    }));
    return cards;
  }
  async function loadInfo() {
    const a = adminSpots();
    try {
      const r = await fetch('municipalities.json'); const d = await r.json();
      mergeSpots(d, a);
      d.forEach(t => (t.spots || []).forEach(s => { INFO[s.name] = { about: s.about, culture: s.culture }; }));
      CARDS = buildCards(d, a);
    } catch (e) { CARDS = buildCards(null, a); /* offline and not cached yet: panels say "not added yet" */ }
  }

  // ================= viewer + wiring =================
  function view(src, cap) { $('hfViewImg').src = src; $('hfViewImg').alt = cap || ''; $('hfViewCap').textContent = cap || ''; $('hfView').hidden = false; }
  function start() {
    if (!$('hfGrid')) return;
    drawChips(); loadInfo().then(() => { drawChips(); drawPlaces(); });
    if ($('hfMore')) $('hfMore').addEventListener('click', () => { showMore = !showMore; drawChips(); drawPlaces(); });
    $('hfChips').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; filter = b.dataset.c; drawChips(); drawPlaces(); });
    document.addEventListener('click', e => {
      const sp = e.target.closest('.hf-spot');
      if (sp) {
        const p = CARDS.find(x => x.img === sp.dataset.card); PICK[p.img] = sp.dataset.spot;
        sp.parentNode.querySelectorAll('.hf-spot').forEach(b => { const on = b === sp; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        $('hfinfo-' + p.img).innerHTML = infoHtml(p, sp.dataset.spot); return;
      }
      const ph = e.target.closest('.hf-photo'); if (ph) view(ph.dataset.img, ph.dataset.cap);
    });
    $('hfClose').onclick = () => { $('hfView').hidden = true; };
    $('hfView').addEventListener('click', e => { if (e.target === $('hfView')) $('hfView').hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') $('hfView').hidden = true; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
