// Live block strip for the fare ledger (window.TTChain, see fare-engine.js). Plain script, no rebuild needed.
// Put <div data-fare-live data-count="5" data-live="1" data-link="transparencies.html"></div> on a page and this draws
// the newest blocks as a linked chain (each block shows the hash of the one before it) and adds a new block
// about every 30 s while the page is open (setInterval, only when data-live="1").
// IT IS A SIMULATION: the blocks are made by this browser and kept on this device. There is no public network and no
// shared ledger, and nothing recorded here is an official fare. The page shows a SIMULATION label so nobody is misled.
(function () {
  'use strict';
  const E = window.TTChain;
  const HEARTBEAT_MS = 30000;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = h => h.slice(0, 6) + '\u2026' + h.slice(-4);
  const peso = n => '\u20b1' + Number(n).toFixed(2);
  const ago = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + 's ago' : Math.floor(s / 60) + 'm ' + (s % 60) + 's ago'; };
  const label = b => {
    const t = b.txs && b.txs[0]; if (!t) return 'Update';
    return t.type === 'fare-table' ? (b.index === 0 ? 'Records started' : 'Fare rates updated') : t.type === 'attestation' ? 'Rates checked, no change' : t.type === 'fare-report' ? 'Rider paid ' + peso(t.amount) : 'Update';
  };
  const timeOf = iso => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  function addCss() {
    if (document.getElementById('flCss')) return;
    const st = document.createElement('style'); st.id = 'flCss';
    st.textContent =
      '.fl-sim{display:inline-block;font:800 10px Inter,system-ui,sans-serif;letter-spacing:.1em;padding:3px 9px;border-radius:9999px;color:#7a4100;background:linear-gradient(135deg,#FFE48A,#FFC15A);border:1px solid rgba(122,65,0,.35);vertical-align:middle;white-space:nowrap}' +
      '.fl-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin-bottom:10px}' +
      '.fl-live{display:inline-flex;align-items:center;gap:6px;font:700 11px Inter,system-ui,sans-serif;letter-spacing:.06em;color:#065f46}' +
      '.fl-live i{width:8px;height:8px;border-radius:50%;background:#10b981;animation:flPulse 1.6s ease-out infinite}' +
      '@keyframes flPulse{0%{box-shadow:0 0 0 0 rgba(16,185,129,.7)}100%{box-shadow:0 0 0 9px rgba(16,185,129,0)}}' +
      '.fl-age{font:500 11px Inter,system-ui,sans-serif;color:#475569}' +
      '.fl-strip{display:flex;align-items:stretch;gap:0;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:thin}' +
      '.fl-blk{flex:0 0 auto;width:132px;border-radius:14px;padding:9px 10px;background:rgba(255,255,255,.55);border:1px solid rgba(6,59,70,.18);font:600 11px Inter,system-ui,sans-serif;color:#0f2a33}' +
      '.fl-blk b{display:block;font-size:14px;color:#063B46}' +
      '.fl-blk .fl-h,.fl-blk .fl-p{display:block;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:10px;margin-top:3px;overflow-wrap:anywhere}' +
      '.fl-blk .fl-h{color:#0e7c86}.fl-blk .fl-p{color:#475569}' +
      '.fl-blk .fl-t{display:block;margin-top:5px;font-weight:700;color:#334155}' +
      '.fl-blk.fl-new{border-color:#10b981;box-shadow:0 0 0 2px rgba(16,185,129,.35);animation:flIn .6s ease-out}' +
      '@keyframes flIn{from{transform:translateX(14px);opacity:0}to{transform:none;opacity:1}}' +
      '.fl-arrow{flex:0 0 auto;align-self:center;padding:0 5px;font:700 16px Inter,system-ui,sans-serif;color:#0a5560}' +
      '.fl-note{font:500 11px/1.5 Inter,system-ui,sans-serif;color:#475569;margin:2px 0 0}' +
      '.fl-note b{color:#7a4100}' +
      '.fl-link{display:inline-block;margin:12px 0 0;padding:10px 18px;border-radius:999px;font:700 13px Inter,system-ui,sans-serif;color:#0a5560;text-decoration:none}' +
      '@media (prefers-reduced-motion:reduce){.fl-blk.fl-new,.fl-live i{animation:none}}';
    document.head.appendChild(st);
  }

  function mount(el) {
    const count = Math.max(2, parseInt(el.getAttribute('data-count'), 10) || 5);
    const live = el.getAttribute('data-live') === '1';
    const link = el.getAttribute('data-link');
    let lastIndex = null, chain = null;
    el.innerHTML =
      '<div class="fl-bar">' +
      '<span class="fl-live" id="flLive"><i></i>LIVE</span><span class="fl-age"></span></div>' +
      '<div class="fl-strip" role="list" aria-label="Latest fare updates"></div>' +
      '<p class="fl-note">Updates are saved on this device. What riders report is not an official fare.</p>' +
      (link ? '<a class="fl-link" href="' + esc(link) + '">Open the full ledger &rarr;</a>' : '');
    if (el.getAttribute('data-bar') === '0') el.querySelector('.fl-bar').style.display = 'none';      // the page already shows its own LIVE badge
    if (el.getAttribute('data-note') === '0') el.querySelector('.fl-note').style.display = 'none';    // ...and its own explanation
    const strip = el.querySelector('.fl-strip'), ageEl = el.querySelector('.fl-age'), liveEl = el.querySelector('#flLive');

    function draw() {
      chain = E.getChain(); if (!chain) return;
      const all = chain.checkpoint ? chain.blocks : [chain.genesis].concat(chain.blocks);
      const recent = all.slice(-count), tip = E.tip(chain), fresh = lastIndex !== null && tip.index !== lastIndex;
      strip.innerHTML = recent.map((b, i) =>
        (i ? '<span class="fl-arrow" aria-hidden="true">\u2192</span>' : '') +
        '<div class="fl-blk' + (fresh && b.index === tip.index ? ' fl-new' : '') + '" role="listitem">' +
        '<b>Update ' + b.index + '</b><span class="fl-t">' + label(b) + '</span>' +
        '<span class="fl-p">' + esc(timeOf(b.time)) + '</span></div>').join('');
      lastIndex = tip.index;
      strip.scrollLeft = strip.scrollWidth;
      const bad = E.getStatus().ok === false, mining = E.isMining();
      liveEl.innerHTML = bad ? 'Problem found with the records' : '<i></i>LIVE' + (mining ? ' \u2022 saving\u2026' : '');
      liveEl.style.color = bad ? '#991b1b' : '';
      tick();
    }
    function tick() { if (chain) ageEl.textContent = 'Last update ' + ago(Date.now() - new Date(E.tip(chain).time).getTime()); }
    const due = () => chain && !E.isMining() && !document.hidden && Date.now() - new Date(E.tip(chain).time).getTime() >= HEARTBEAT_MS;

    E.onUpdate(draw);
    setInterval(tick, 1000);
    if (live) setInterval(() => { if (due()) E.attest(); }, 5000);    // the simulated "live" part: a new block every ~30 s
    window.addEventListener('storage', async e => { if (e.key !== E.KEY) return; const c = E.load(); if (c) await E.adopt(c); });
    E.ready.then(draw);
  }

  function start() {
    addCss();
    const els = document.querySelectorAll('[data-fare-live]'); if (!els.length) return;
    if (!E || !(window.crypto && crypto.subtle)) {
      els.forEach(el => { el.innerHTML = '<p class="fl-note">Fare updates need a secure page (https or localhost).</p>'; });
      return;
    }
    els.forEach(mount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
