// Live fare ledger page for Camarines Norte (Bicol Region V), shown on transparencies.html.
// The ledger itself (hash chain, proof-of-work, verification, fare table) lives in fare-engine.js (window.TTChain),
// which the map's Start Navigation fare estimate also uses. This file only draws the page and wires its buttons.
// Plain script (not part of bundle.js), so no rebuild needed.
(function () {
  'use strict';
  const E = window.TTChain;
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const HEARTBEAT_MS = 30000;               // a new "fare table unchanged" block while the page is open
  const TOWNS = ['Daet', 'Labo', 'Paracale', 'Mercedes', 'Jose Panganiban', 'Vinzons', 'San Vicente', 'Talisay', 'San Lorenzo Ruiz', 'Basud', 'Santa Elena', 'Capalonga'];
  const MODES = E.MODES, canon = E.canon;
  const peso = n => '\u20b1' + Number(n).toFixed(2);
  const fareText = f => f.min === f.max ? peso(f.min) : peso(f.min) + ' - ' + peso(f.max);
  let chain = null;
  const tip = c => E.tip(c);

  // ---------- rendering ----------
  const ago = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + ' sec ago' : s < 3600 ? Math.floor(s / 60) + ' min ago' : Math.floor(s / 3600) + ' hr ago'; };
  const short = h => h.slice(0, 8) + '\u2026' + h.slice(-6);
  const dayTime = iso => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const clock = iso => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const txLabel = t => t.type === 'fare-table' ? 'Reference fare table' : t.type === 'attestation' ? 'Fare table unchanged' : t.type === 'fare-report' ? 'Reported: ' + esc(t.mode) + ' ' + peso(t.amount) : esc(t.type);

  const rejected = (() => { try { return new Set(JSON.parse(localStorage.getItem('taratol_admin_rejected')) || []); } catch (e) { return new Set(); } })();   // set in admin.html > Fares
  // Fare reports are shared online (table fare_reports, an append-only ledger whose rows are chained by hashes).
  // The averages, trend graph and route table below use those shared reports; this device's own block chain stays as the tamper-evident demo.
  let serverReports = null;                                  // null = not loaded (offline), then the device's own chain is used
  async function loadServer() {
    try {
      if (!window.TTSupa) return;
      const q = cols => '/rest/v1/fare_reports?select=' + cols + '&rejected=eq.false&order=id.desc&limit=2000';
      let r = await window.TTSupa.raw(q('id,mode,amount,from_town,to_town,from_place,to_place,km,created_at'), { timeout: 15000 });
      if (!r.ok) r = await window.TTSupa.raw(q('id,mode,amount,from_town,to_town,km,created_at'), { timeout: 15000 });   // the place columns are not added yet
      if (r.ok) serverReports = ((await r.json()) || []).reverse().map(x => ({ mode: x.mode, from: x.from_town, to: x.to_town, fromPlace: x.from_place || '', toPlace: x.to_place || '', amount: Number(x.amount), index: x.id, time: new Date(x.created_at).toISOString() }));
    } catch (e) { /* stay on the device chain */ }
  }
  async function sendServer(rep) {
    try {
      const n = localStorage.getItem('taratol_session'), se = n && window.TTSupa ? await window.TTSupa.session(n) : null; if (!se) return;
      const r = await window.TTSupa.raw('/rest/v1/fare_reports', { method: 'POST', token: se.token, headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(Object.assign({ user_id: se.uid, mode: rep.mode, amount: rep.amount, from_town: rep.from, to_town: rep.to, km: routeKm(rep.from, rep.to) || null }, rep.fromPlace ? { from_place: rep.fromPlace, to_place: rep.toPlace } : {})), timeout: 15000 });
      if (r.ok) { await loadServer(); render(); }
    } catch (e) { /* the report is still on this device's chain */ }
  }
  const place = t => (t && t.from && t.from === t.to && t.fromPlace && t.toPlace) ? ' (' + t.fromPlace + ' to ' + t.toPlace + ')' : '';   // same town: say which places
  const eachReport = fn => {
    if (serverReports !== null) return serverReports.forEach(t => fn(t, t));
    chain.blocks.forEach(b => b.txs.forEach(t => { if (t.type === 'fare-report' && !rejected.has(b.index)) fn(t, b); }));
  };
  function renderStats() {
    const agg = {};
    if (serverReports === null) Object.keys(chain.archive).forEach(m => { const c = canon(m), a = agg[c] || (agg[c] = { n: 0, sum: 0 }); a.n += chain.archive[m].n; a.sum += chain.archive[m].sum; });
    eachReport(t => { const c = canon(t.mode), a = agg[c] || (agg[c] = { n: 0, sum: 0 }); a.n++; a.sum += t.amount; });
    const rows = MODES.filter(m => agg[m]).map(m => `<div class="fx-row"><span>${esc(m)}</span><span><i class="fx-avgsw"></i><b>${peso(agg[m].sum / agg[m].n)}</b> <span class="fx-muted">on average (${agg[m].n} report${agg[m].n > 1 ? 's' : ''})</span></span></div>`);
    $('fxReports').innerHTML = rows.length ? rows.join('') : '<p class="fx-muted">Nobody has shared a fare yet. Be the first!</p>';
  }


  // ---------- fare trend line graph ----------
  let chartModes = null;                     // vehicles shown on the graph (one or more)
  const PALETTE = ['#0e7c86', '#d9480f', '#2b8a3e', '#c2255c', '#7c5e10', '#495057'];     // one colour per vehicle
  const colorOf = m => PALETTE[Math.max(0, MODES.indexOf(m)) % PALETTE.length];
  // Town centers (approximate, for estimating the distance between municipalities); road km = straight line x 1.2, to the nearest 0.5 km.
  const TOWN_XY = { 'Daet': [14.1117, 122.9553], 'Labo': [14.1506, 122.8285], 'Paracale': [14.2833, 122.7833], 'Mercedes': [14.1089, 123.0106], 'Jose Panganiban': [14.2958, 122.6489], 'Vinzons': [14.17, 122.9069],
    'San Vicente': [14.1, 122.8833], 'Talisay': [14.1366, 122.9201], 'San Lorenzo Ruiz': [14.0368, 122.8681], 'Basud': [14.0583, 122.9625], 'Santa Elena': [14.1833, 122.3833], 'Capalonga': [14.3333, 122.5] };
  function routeKm(a, b) {
    const A = TOWN_XY[a], B = TOWN_XY[b]; if (!A || !B || a === b) return 0;
    const r = x => x * Math.PI / 180, dLa = r(B[0] - A[0]), dLo = r(B[1] - A[1]);
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(A[0])) * Math.cos(r(B[0])) * Math.sin(dLo / 2) ** 2;
    return Math.max(1, Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.2 * 2) / 2);
  }
  const routeFilter = () => ({ from: $('fxRtFrom') ? $('fxRtFrom').value : '', to: $('fxRtTo') ? $('fxRtTo').value : '' });
  const matches = (t, f) => (!f.from && !f.to) || (f.from && f.to ? ((t.from === f.from && t.to === f.to) || (t.from === f.to && t.to === f.from)) : (t.from === (f.from || f.to) || t.to === (f.from || f.to)));
  const MAX_POINTS = 30;
  function reportsFor(mode, flt) {
    const out = [];
    eachReport((t, b) => { if (canon(t.mode) === mode && matches(t, flt || {})) out.push({ amount: t.amount, from: t.from, to: t.to, fromPlace: t.fromPlace, toPlace: t.toPlace, index: b.index, time: b.time }); });
    return out.slice(-MAX_POINTS);
  }
  function niceTicks(lo, hi) {
    const span = Math.max(hi - lo, 1), raw = span / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || mag * 10;
    const start = Math.floor(lo / step) * step, ticks = [];
    for (let v = start; v <= hi + step * .999; v += step) ticks.push(Math.round(v * 100) / 100);
    return ticks;
  }
  function renderChart() {
    if (!$('fxChart')) return;
    if (!chartModes || !chartModes.length) chartModes = [MODES[0]];
    const multi = chartModes.length > 1;
    $('fxChips').innerHTML = MODES.map(m => { const on = chartModes.indexOf(m) > -1; return `<button type="button" class="fx-chip${on ? ' on' : ''}" data-mode="${esc(m)}" aria-pressed="${on}" style="--c:${colorOf(m)}"><i class="fx-csw"></i>${esc(m)}</button>`; }).join('');
    const flt = routeFilter();
    let kmNote = '', where = 'all routes', km = 0;
    if (flt.from && flt.to && flt.from !== flt.to) { km = routeKm(flt.from, flt.to); kmNote = flt.from + ' to ' + flt.to + ' is about ' + km + ' km. '; where = flt.from + ' to ' + flt.to; }
    else if (flt.from && flt.to && flt.from === flt.to) { kmNote = 'Trips within ' + flt.from + '. Tap a circle to see which places the rider went between. '; where = 'trips within ' + flt.from; }
    else if (flt.from || flt.to) { kmNote = 'Showing every route with ' + (flt.from || flt.to) + '. '; where = 'routes with ' + (flt.from || flt.to); }
    const series = chartModes.map(m => {
      const ref = E.fares().find(f => f.mode === m);
      let refMin = ref ? ref.min : null, refText = ref ? 'Starting fare ' + peso(ref.min) : '';
      if (km) { const q = E.quote(km), row = q.ok && q.rows.find(r => r.mode === m); if (row) { refMin = row.min; refText = 'Fare guide for about ' + km + ' km: ' + (row.min === row.max ? peso(row.min) : peso(row.min) + ' to ' + peso(row.max)); } }
      return { mode: m, color: colorOf(m), pts: reportsFor(m, flt), refMin, refText };
    });
    $('fxCaption').textContent = 'Showing: ' + chartModes.join(', ') + ' fares for ' + where;
    const any = series.some(s => s.pts.length);
    const box = (l, v) => `<div class="fx-sbox"><div class="fx-slbl">${l}</div><div class="fx-sval">${v}</div></div>`;
    const avgOf = a => a.reduce((x, y) => x + y, 0) / a.length;
    if (!multi) {
      const amts = series[0].pts.map(p => p.amount);
      const avgBox = a => {   // the average gets its own mark: the same dashed line as on the graph, and an arrow for how it moved with the newest report
        const m = avgOf(a); let tr = '';
        if (a.length > 1) { const pm = avgOf(a.slice(0, -1)), dm = m - pm; tr = Math.abs(dm) < 0.005 ? '<div class="fx-trend">&#9679; steady</div>' : '<div class="fx-trend ' + (dm > 0 ? 'up' : 'down') + '">' + (dm > 0 ? '&#9650; up ' : '&#9660; down ') + peso(Math.abs(dm)) + '</div>'; }
        return '<div class="fx-sbox fx-avgbox"><div class="fx-slbl"><i class="fx-avgsw"></i>Usual (average)</div><div class="fx-sval">' + peso(m) + '</div>' + tr + '</div>';
      };
      $('fxSummary').innerHTML = amts.length ? box('Lowest', peso(Math.min.apply(null, amts))) + avgBox(amts) + box('Highest', peso(Math.max.apply(null, amts))) + box('Latest', peso(amts[amts.length - 1])) : '';
    } else {
      $('fxSummary').innerHTML = '<div class="fx-multi">' + series.map(s => { const a = s.pts.map(p => p.amount);
        return `<div class="fx-mrow" style="--c:${s.color}"><b><i class="fx-csw"></i>${esc(s.mode)}</b>` + (a.length ? `<span>Lowest <b>${peso(Math.min.apply(null, a))}</b></span><span>Usual <b>${peso(avgOf(a))}</b></span><span>Highest <b>${peso(Math.max.apply(null, a))}</b></span><span>Latest <b>${peso(a[a.length - 1])}</b></span><span class="fx-muted">${a.length} report${a.length > 1 ? 's' : ''}</span>` : '<span class="fx-muted">no reports yet</span>') + '</div>'; }).join('') + '</div>';
    }

    const W = 640, H = 300, P = { l: 66, r: 18, t: 16, b: 58 }, iw = W - P.l - P.r, ih = H - P.t - P.b;
    const vals = [].concat.apply([], series.map(s => s.pts.map(p => p.amount).concat(s.refMin != null ? [s.refMin] : [])));
    const lo0 = Math.min.apply(null, vals.length ? vals : [0]), hi0 = Math.max.apply(null, vals.length ? vals : [10]);
    const ticks = niceTicks(Math.max(0, lo0 - (hi0 - lo0) * .15), hi0 + (hi0 - lo0) * .15 + .5);
    const yMin = ticks[0], yMax = ticks[ticks.length - 1];
    const Y = v => P.t + ih - (v - yMin) / (yMax - yMin || 1) * ih;
    // one vehicle: reports are spaced evenly, oldest to newest. Several vehicles: spaced by the date they were shared, so the lines can be compared.
    const times = [].concat.apply([], series.map(s => s.pts.map(p => new Date(p.time).getTime()))).filter(isFinite);
    const t0 = Math.min.apply(null, times.length ? times : [0]), t1 = Math.max.apply(null, times.length ? times : [0]);
    const byTime = multi && t1 - t0 > 1000;
    const X = (p, i, n) => byTime ? P.l + (new Date(p.time).getTime() - t0) / (t1 - t0) * iw : P.l + (n < 2 ? iw / 2 : i * iw / (n - 1));
    const s0 = series[0];
    let s = `<svg class="fx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Graph of fares riders paid for ${esc(chartModes.join(', '))}"><defs><linearGradient id="fxArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s0.color}" stop-opacity=".28"/><stop offset="1" stop-color="${s0.color}" stop-opacity="0"/></linearGradient></defs>`;
    ticks.forEach(v => { s += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${P.l - 8}" y="${Y(v) + 4}" text-anchor="end">${peso(v).replace('.00', '')}</text>`; });
    s += `<text transform="rotate(-90)" x="${-(P.t + ih / 2)}" y="13" text-anchor="middle" style="font-size:12px;font-weight:700">Fare paid (pesos)</text>`;
    s += `<text x="${P.l + iw / 2}" y="${H - 6}" text-anchor="middle" style="font-size:12px;font-weight:700">${byTime ? 'Date the fare was shared' : 'Riders&#8217; reports: oldest on the left, newest on the right'}</text>`;
    series.forEach(r => { if (r.refMin != null) s += `<line class="ref" style="stroke:${r.color}" x1="${P.l}" x2="${W - P.r}" y1="${Y(r.refMin)}" y2="${Y(r.refMin)}"/>`; });
    const flat = [];
    if (any) {
      series.forEach(r => {
        const n = r.pts.length; if (!n) return;
        const amts = r.pts.map(p => p.amount), line = r.pts.map((p, i) => X(p, i, n).toFixed(1) + ',' + Y(p.amount).toFixed(1)).join(' ');
        if (!multi && n > 1) {
          s += `<polygon class="area" points="${X(r.pts[0], 0, n).toFixed(1)},${P.t + ih} ${line} ${X(r.pts[n - 1], n - 1, n).toFixed(1)},${P.t + ih}"/>`;
          let run = 0; const avg = r.pts.map((p, i) => { run += p.amount; return X(p, i, n).toFixed(1) + ',' + Y(run / (i + 1)).toFixed(1); }).join(' ');
          s += `<polyline class="avg" points="${avg}"/>`;
        }
        if (n > 1) s += `<polyline class="line" style="stroke:${r.color}" points="${line}"/>`;
        if (!multi && n > 1) { const am = avgOf(amts), ax = X(r.pts[n - 1], n - 1, n), ay = Y(am), lastY = Y(amts[n - 1]); s += `<circle class="avgdot" cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="7"/><text class="albl" x="${(ax - 12).toFixed(1)}" y="${(lastY < ay ? ay + 20 : ay - 12).toFixed(1)}" text-anchor="end">Avg ${peso(am).replace('.00', '')}</text>`; }
        r.pts.forEach((p, i) => { flat.push(Object.assign({ mode: r.mode }, p)); s += `<circle class="dot" style="--c:${r.color}" tabindex="0" role="button" data-i="${flat.length - 1}" cx="${X(p, i, n).toFixed(1)}" cy="${Y(p.amount).toFixed(1)}" r="5"><title>${multi ? esc(r.mode) + ': ' : ''}${esc(p.from)} to ${esc(p.to)}${esc(place(p))}: ${peso(p.amount)}</title></circle>`; });
        // the fare written on the circles: every one for a single vehicle (every other one when crowded); only the newest for each vehicle when several are shown
        const hi = Math.max.apply(null, amts), lo = Math.min.apply(null, amts), every = n > 14 ? 2 : 1;
        r.pts.forEach((p, i) => {
          if (!(multi ? i === n - 1 : (i % every === 0 || i === n - 1 || p.amount === hi || p.amount === lo))) return;
          const cy = Y(p.amount), below = cy < P.t + 14;
          s += `<text class="dlbl" x="${X(p, i, n).toFixed(1)}" y="${(below ? cy + 20 : cy - 11).toFixed(1)}" text-anchor="middle" ${multi ? `style="fill:${r.color}"` : ''}>${peso(p.amount).replace('.00', '')}</text>`;
        });
      });
      if (byTime) {
        for (let k = 0; k < 5; k++) { const tt = t0 + (t1 - t0) * k / 4; s += `<text x="${(P.l + iw * k / 4).toFixed(1)}" y="${H - 28}" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}">${new Date(tt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</text>`; }
      } else {
        const r = series.reduce((a, b) => b.pts.length > a.pts.length ? b : a, series[0]), n = r.pts.length, step = Math.max(1, Math.ceil(n / 8));
        r.pts.forEach((p, i) => { if (i % step === 0 || i === n - 1) s += `<text x="${X(p, i, n)}" y="${H - 28}" text-anchor="middle">${i === 0 && n > 1 ? 'Oldest' : i === n - 1 ? 'Newest' : i + 1}</text>`; });
      }
    } else {
      s += `<text x="${W / 2}" y="${H / 2 - 6}" text-anchor="middle" style="font-size:14px">Nobody has shared a ${esc(chartModes.join(' or '))} fare${flt.from || flt.to ? ' for this route' : ''} yet</text><text x="${W / 2}" y="${H / 2 + 14}" text-anchor="middle" style="font-size:12px">You can be the first: see &#8220;Share the fare you paid&#8221; below.</text>`;
    }
    $('fxChart').innerHTML = s + '</svg>';
    $('fxLegend').innerHTML = series.map(r => (r.pts.length ? `<span><i style="border-color:${r.color}"></i>${multi ? esc(r.mode) + ': ' : ''}Fare a rider paid</span>` : '') + (r.refMin != null ? `<span><i style="border-color:${r.color};border-top-style:dotted"></i>${multi ? esc(r.mode) + ': ' : ''}${esc(r.refText)}</span>` : '')).join('') + (!multi && s0.pts.length > 1 ? '<span><i style="border-color:#6366f1;border-top-style:dashed"></i>Usual fare so far (average)</span>' : '');
    const info = $('fxInfo');
    if (multi) {
      const none = series.filter(r => !r.pts.length).map(r => r.mode);
      info.textContent = kmNote + 'Each colour is one vehicle. Tap a circle to see who paid it and when.' + (none.length && any ? ' No reports yet for ' + none.join(', ') + '.' : '');
    } else {
      const amts = s0.pts.map(p => p.amount);
      if (amts.length > 1) { const d = amts[amts.length - 1] - amts[amts.length - 2]; info.textContent = kmNote + 'The latest rider paid ' + peso(amts[amts.length - 1]) + (d === 0 ? ', the same as the one before.' : ', which is ' + peso(Math.abs(d)) + (d > 0 ? ' more' : ' less') + ' than the one before.') + ' Tap a circle to see who paid it and when.'; }
      else info.textContent = kmNote + (amts.length ? 'Only one rider has shared a fare so far: ' + peso(amts[0]) + '.' : 'Nobody has shared a fare for this yet.');
    }
    window.__fxPts = flat;
  }

  // ---------- fare guide for each route: a stack of cards, a few per page ----------
  const ROUTE_PER_PAGE = 3;
  let routePage = 0;
  function renderRoutes() {
    const box = $('fxRoutes'); if (!box) return;
    if (!chartModes || !chartModes.length) chartModes = [MODES[0]];
    const modes = chartModes, flt = routeFilter(), key = (a, b) => [a, b].sort().join('|');
    const stats = {}, order = [];
    const add = (a, b) => { const k = key(a, b); if (!stats[k]) { stats[k] = { a, b, per: {}, total: 0 }; modes.forEach(m => { stats[k].per[m] = { n: 0, sum: 0 }; }); order.push(k); } return stats[k]; };
    for (let i = 0; i < TOWNS.length; i++) for (let j = i + 1; j < TOWNS.length; j++) add(TOWNS[i], TOWNS[j]);     // every pair of municipalities, not only the ones from Daet
    eachReport(t => { const m = canon(t.mode); if (modes.indexOf(m) > -1 && TOWN_XY[t.from] && TOWN_XY[t.to]) { const r = add(t.from, t.to); r.per[m].n++; r.per[m].sum += t.amount; r.total++; } });
    const rows = order.map(k => stats[k]).map(r => Object.assign(r, { km: routeKm(r.a, r.b) }));
    rows.sort((x, y) => (y.total - x.total) || (x.km - y.km) || (x.a + x.b < y.a + y.b ? -1 : 1));     // routes riders have reported come first, then the shortest
    const pages = Math.max(1, Math.ceil(rows.length / ROUTE_PER_PAGE));
    routePage = Math.min(Math.max(0, routePage), pages - 1);
    box.innerHTML = rows.slice(routePage * ROUTE_PER_PAGE, (routePage + 1) * ROUTE_PER_PAGE).map(r => {
      const on = flt.from && flt.to && key(flt.from, flt.to) === key(r.a, r.b), q = E.quote(r.km);
      const lines = modes.map(m => {
        const row = q.ok && q.rows.find(x => x.mode === m), exp = row ? row.min : null, p = r.per[m], avg = p.n ? p.sum / p.n : null, d = avg != null && exp != null ? avg - exp : null;
        return `<div class="rt-mode" style="--c:${colorOf(m)}"><div class="rt-mname"><i class="fx-csw"></i>${esc(m)}</div><div class="rt-stats"><div><span>Fare guide</span><b>${exp != null ? peso(exp) : '-'}</b></div><div><span>Riders paid (average)</span><b>${avg != null ? peso(avg) : 'no reports yet'}</b>${p.n ? '<small>' + p.n + ' report' + (p.n > 1 ? 's' : '') + '</small>' : ''}</div><div><span>Higher or lower</span><b class="${d == null ? '' : d > 0.004 ? 'fx-up' : d < -0.004 ? 'fx-down' : ''}">${d == null ? '-' : (d > 0 ? '+' : d < 0 ? '-' : '') + peso(Math.abs(d))}</b></div></div></div>`;
      }).join('');
      return `<div class="rt-card${on ? ' on' : ''}" tabindex="0" role="button" data-a="${esc(r.a)}" data-b="${esc(r.b)}" aria-label="Show ${esc(r.a)} to ${esc(r.b)} in the graph"><div class="rt-top"><b>${esc(r.a)} to ${esc(r.b)}${r.a === r.b ? ' <span class="fx-muted">(within town)</span>' : ''}</b><span class="fx-muted">${r.a === r.b ? '' : 'about ' + r.km + ' km'}</span></div>${lines}</div>`;
    }).join('');
    if ($('fxPageNo')) $('fxPageNo').textContent = 'Page ' + (routePage + 1) + ' of ' + pages;
    if ($('fxPrev')) $('fxPrev').disabled = routePage <= 0;
    if ($('fxNext')) $('fxNext').disabled = routePage >= pages - 1;
  }

  function render() {
    chain = E.getChain();
    if (!chain) return;
    const status = E.getStatus(), mining = E.isMining();
    const t = tip(chain);
    const live = $('fxLive');
    live.className = 'fx-badge ' + (status.ok === false ? 'bad' : 'ok');
    live.innerHTML = status.ok === false ? 'A problem was found with the records' : '<span class="fx-dot"></span> Live' + (mining ? ' \u2022 saving\u2026' : '');
    $('fxHeight').textContent = 'No. ' + t.index;
    $('fxCount').textContent = String(chain.blocks.length + 1);
    $('fxVerified').textContent = status.ok === null ? '\u2026' : status.ok ? 'Yes' : 'Check';
    $('fxVerified').className = 'fx-big ' + (status.ok === false ? 'fx-red' : '');
    $('fxFares').innerHTML = E.fares().map(f => `<div class="fx-row"><span>${esc(f.mode)}<br><span class="fx-muted">${esc(f.basis)}${f.perKm != null ? ' \u2022 then ' + peso(f.perKm) + ' per km' : ''}${f.discMin != null ? ' \u2022 student/senior/PWD minimum ' + peso(f.discMin) : ''}</span></span><b class="fx-fare">${fareText(f)}</b></div>`).join('');
    renderStats();
    renderChart();
    renderRoutes();
    const recent = [...chain.blocks].filter(b => !(b.txs[0] && b.txs[0].type === 'fare-report' && rejected.has(b.index))).reverse().slice(0, 10);
    if (chain.blocks.length <= 10) recent.push(chain.genesis);
    $('fxBlocks').innerHTML = recent.map(b => {
      const t = b.txs[0] || {}; let head = 'Update', body = '';
      if (t.type === 'fare-report') { head = 'A rider shared a fare'; body = 'Paid ' + peso(t.amount) + ' for ' + esc(canon(t.mode)) + ' from ' + esc(t.from) + ' to ' + esc(t.to) + esc(place(t)) + '.'; }
      else if (t.type === 'attestation') { head = 'Routine check'; body = 'The fare rates were checked and stayed the same.'; }
      else if (t.type === 'fare-table') { head = b.index === 0 ? 'Records started' : 'Fare rates updated'; body = (t.fares || []).map(f => esc(f.mode) + ': ' + fareText(f)).join(' \u2022 '); }
      return '<div class="fx-upd"><div class="fx-upd-top"><b>Update ' + b.index + '</b><span>' + (b.index === 0 ? 'First record' : esc(dayTime(b.time))) + '</span></div><div class="fx-upd-head">' + head + '</div>' + (body ? '<div class="fx-muted">' + body + '</div>' : '') + '</div>';
    }).join('');
    tickAge();
  }
  function tickAge() { if (chain) $('fxAge').textContent = ago(Date.now() - new Date(tip(chain).time).getTime()); }

  // ---------- controls ----------
  const say = (id, msg, cls) => { const el = $(id); el.textContent = msg; el.className = 'fx-msg ' + (cls || '');
    if (cls === 'fx-red' && id === 'fxReportMsg') TTErr((/town/.test(msg) || /must be different/.test(msg) ? ['fxPlaceFrom', 'fxPlaceTo'] : /fare you paid/.test(msg) ? ['fxAmount'] : []).map($), 'Fare not shared', msg); };

  function wire() {
    $('fxFrom').innerHTML = $('fxTo').innerHTML = TOWNS.map(n => `<option>${n}</option>`).join('');
    $('fxTo').selectedIndex = 1;
    let placesLoaded = false;
    const loadPlaces = () => {   // suggestions for the place fields come from the map's places, loaded only when they are needed
      if (placesLoaded) return; placesLoaded = true;
      const add = src => new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = res; document.head.appendChild(s); });
      if (window.TTAllPlaces) { window.TTAllPlaces.watch(l => { allP = l; paintPlaces(); }); return; }
      (window.TT_PLACES ? Promise.resolve() : add('places.js')).then(() => paintPlaces());
    };
    let allP = null;
    const paintPlaces = () => {
      const town = $('fxFrom').value, all = (allP || [].concat(window.TT_PLACES || [], window.TT_EXTRA || [])).filter(p => p && p.town === town && p.name && p.name !== town), seen = {};
      $('fxPlaces').innerHTML = all.filter(p => { const k = p.name.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }).map(p => '<option value="' + esc(p.name) + '"></option>').join('');
    };
    const syncSame = () => {
      const same = $('fxFrom').value === $('fxTo').value;
      ['fxSameHint', 'fxPFWrap', 'fxPTWrap'].forEach(id => { $(id).hidden = !same; });
      if (same) { $('fxPFLbl').textContent = 'Starting place in ' + $('fxFrom').value; $('fxPTLbl').textContent = 'Where you went in ' + $('fxFrom').value; loadPlaces(); paintPlaces(); }
    };
    $('fxFrom').addEventListener('change', syncSame); $('fxTo').addEventListener('change', syncSame); syncSame();
    $('fxMode').innerHTML = MODES.map(m => `<option>${m}</option>`).join('');

    $('fxReport').addEventListener('submit', async e => {
      e.preventDefault();
      const from = $('fxFrom').value, to = $('fxTo').value, mode = $('fxMode').value, amount = Math.round(parseFloat($('fxAmount').value) * 100) / 100;
      const fromPlace = from === to ? $('fxPlaceFrom').value.trim() : '', toPlace = from === to ? $('fxPlaceTo').value.trim() : '';
      if (from === to) {
        if (fromPlace.length < 2 || toPlace.length < 2) return say('fxReportMsg', 'You chose the same town for both. Please type the place you started from and the place you went to in ' + from + '.', 'fx-red');
        if (fromPlace.toLowerCase() === toPlace.toLowerCase()) return say('fxReportMsg', 'The starting place and the place you went to must be different.', 'fx-red');
      }
      if (!(amount > 0) || !isFinite(amount)) return say('fxReportMsg', 'Please type the fare you paid (any amount above \u20b10).', 'fx-red');
      const btn = $('fxSubmit'); btn.disabled = true; $('fxSpin').hidden = false; $('fxSubmitLbl').textContent = 'Saving...'; say('fxReportMsg', '');
      try {
        await Promise.all([E.append([Object.assign({ type: 'fare-report', from, to, mode, amount, note: 'Community report (not an official fare)' }, from === to ? { fromPlace, toPlace } : {})]), new Promise(r => setTimeout(r, 700))]);   // the short wait lets the spinner be seen
        await sendServer({ from, to, mode, amount, fromPlace, toPlace });                       // also add it to the shared online ledger
        $('fxAmount').value = ''; $('fxPlaceFrom').value = ''; $('fxPlaceTo').value = '';
        $('fxDoneText').textContent = 'Thank you! Your ' + mode + ' fare of ' + peso(amount) + ' from ' + from + ' to ' + to + (from === to ? ' (' + fromPlace + ' to ' + toPlace + ')' : '') + ' was saved. It cannot be changed afterwards.';
        $('fxDone').hidden = false; $('fxDoneOk').focus();
      } catch (err) { say('fxReportMsg', 'Sorry, your fare could not be saved. Please try again.', 'fx-red'); }
      btn.disabled = false; $('fxSpin').hidden = true; $('fxSubmitLbl').textContent = 'Share my fare';
    });

    const closeDone = () => { $('fxDone').hidden = true; $('fxAmount').focus(); };
    $('fxDoneOk').addEventListener('click', closeDone);
    $('fxDone').addEventListener('mousedown', e => { if (e.target === $('fxDone')) closeDone(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('fxDone').hidden) closeDone(); });
    $('fxVerify').addEventListener('click', async () => {
      say('fxVerifyMsg', 'Checking the records\u2026');
      await E.refreshStatus(); render(); const status = E.getStatus();
      say('fxVerifyMsg', status.ok ? '\u2713 All ' + status.count + ' updates were checked. Nothing has been changed.' : '\u2717 A problem was found in update ' + status.index + '. Please refresh the page.', status.ok ? 'fx-green' : 'fx-red');
    });

    $('fxRtFrom').innerHTML = $('fxRtTo').innerHTML = '<option value="">Any</option>' + TOWNS.map(n => `<option>${n}</option>`).join('');
    const redraw = () => { renderChart(); renderRoutes(); };
    $('fxRtFrom').addEventListener('change', redraw); $('fxRtTo').addEventListener('change', redraw);
    const pickRoute = e => { const r = e.target.closest && e.target.closest('.rt-card'); if (!r) return; $('fxRtFrom').value = r.dataset.a; $('fxRtTo').value = r.dataset.b; redraw(); $('fxChart').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    $('fxRoutes').addEventListener('click', pickRoute);
    $('fxRoutes').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickRoute(e); } });
    $('fxChips').addEventListener('click', e => {      // tap a vehicle to add it to the graph or take it off; at least one stays on
      const b = e.target.closest('[data-mode]'); if (!b) return;
      const m = b.dataset.mode, i = chartModes.indexOf(m);
      if (i > -1) { if (chartModes.length > 1) chartModes.splice(i, 1); } else { chartModes.push(m); chartModes.sort((x, y) => MODES.indexOf(x) - MODES.indexOf(y)); }
      routePage = 0; renderChart(); renderRoutes();
    });
    const turn = d => { routePage += d; renderRoutes(); };
    $('fxPrev').addEventListener('click', () => turn(-1)); $('fxNext').addEventListener('click', () => turn(1));
    $('fxRoutesWrap').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); } });
    const pick = e => { const d = e.target.closest && e.target.closest('.dot'); if (!d) return; const p = (window.__fxPts || [])[+d.dataset.i]; if (!p) return;
      document.querySelectorAll('#fxChart .dot.sel').forEach(x => x.classList.remove('sel')); d.classList.add('sel');
      $('fxInfo').textContent = 'A rider paid ' + peso(p.amount) + (p.mode ? ' for ' + p.mode : '') + ' from ' + p.from + ' to ' + p.to + place(p) + ' on ' + dayTime(p.time) + '.'; };
    $('fxChart').addEventListener('click', pick);
    $('fxChart').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
    window.addEventListener('storage', async e => {
      if (e.key !== E.KEY) return;
      const c = E.load(); if (!c) return;
      await E.adopt(c);
    });
    setInterval(tickAge, 1000);
    setInterval(() => { if (chain && !E.isMining() && !document.hidden && Date.now() - new Date(tip(chain).time).getTime() >= HEARTBEAT_MS) E.attest(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && chain && !E.isMining() && Date.now() - new Date(tip(chain).time).getTime() >= HEARTBEAT_MS) E.attest(); });
  }

  async function start() {
    if (!E || !(window.crypto && crypto.subtle)) {
      $('fxLive').className = 'fx-badge bad'; $('fxLive').textContent = 'Unavailable';
      $('fxBlocks').innerHTML = '<p class="fx-red">The ledger needs a secure page. Open this site over https or from localhost.</p>';
      return;
    }
    wire();
    E.onUpdate(render);
    await E.ready; render(); loadServer().then(render); setInterval(() => { if (!document.hidden) loadServer().then(render); }, 60000);
    E.attest();                                                        // a fresh block on every visit
  }
  document.addEventListener('DOMContentLoaded', start);
})();
