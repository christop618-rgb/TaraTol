// Shared engine for the TaraTol fare ledger (window.TTChain). Used by transparencies.html (fare-chain.js draws the
// ledger page) and by map.html (nav-guide.js asks it for fare quotes).
//
// The ledger is a real hash chain that runs in this browser: every block holds the SHA-256 of the block before it plus a
// small proof-of-work, so editing an old record breaks every block after it. It is saved on this device (localStorage).
// It is NOT a public network.
//
// FARE QUOTES COME ONLY FROM THE LEDGER. quote(km) first checks that the whole chain verifies, then reads the newest
// "fare-table" record on it and applies that record's base fare, base distance and per-km rate. If the chain is broken or
// the table is missing, no fare is shown. To change a rate, edit REF_FARES below: the next visit appends a new
// "fare-table" block (old blocks are never rewritten).
// Plain script (not part of bundle.js), so no rebuild needed.
(function () {
  'use strict';

  const KEY = 'taratol_fare_chain_v1';
  const DIFF = '000';                       // a block hash must start with this (about 4,000 tries per block)
  const MAX_BLOCKS = 200, DROP = 100;       // older blocks are folded into a checkpoint to keep storage small
  const ZERO = '0'.repeat(64);
  const GENESIS_TIME = '2026-01-01T00:00:00.000Z';

  // Fare rules written into the ledger. min/max = fare for the first baseKm kilometres; perKm = charge for each
  // started kilometre after that; discMin (when present) = the minimum for students, senior citizens and PWD.
  // These are the local rules TaraTol uses (set by the project owner, Nov 2026). They are NOT the LTFRB national matrix
  // (LTFRB, 28 Sep 2026: traditional jeepney P14 for 4 km + P2/km); tricycle fares are set by each LGU and taxis run on the meter.
  // The taxi row is the older standard flag-down + per-km figure; ask the operator for the current rate.
  const DEFAULT_FARES = [
    { mode: 'Municipal Tricycle', basis: 'First 2 km', min: 20, max: 20, baseKm: 2, perKm: 5, discMin: 15 },
    { mode: 'Jeepney / Multicab', basis: 'First 4 km', min: 15, max: 15, baseKm: 4, perKm: 2 },
    { mode: 'Provincial Bus', basis: 'First 4 km', min: 15, max: 15, baseKm: 4, perKm: 2 },
    { mode: 'Modern Bus', basis: 'First 3 km', min: 20, max: 20, baseKm: 3, perKm: 5 },
    { mode: 'Taxi (metered)', basis: 'Flag-down, then per km', min: 45, max: 45, baseKm: 0, perKm: 13.5 }
  ];
  // The web admin (admin.html > Fares) can replace the table; it is kept in localStorage "taratol_admin_fares".
  const REF_FARES = (() => {
    try {
      const a = JSON.parse(localStorage.getItem('taratol_admin_fares'));
      if (Array.isArray(a) && a.length && a.every(x => x && x.mode && isFinite(x.min) && isFinite(x.max) && isFinite(x.baseKm) && isFinite(x.perKm))) return a;
    } catch (e) { /* use the defaults */ }
    return DEFAULT_FARES;
  })();
  const MODES = REF_FARES.map(f => f.mode).concat(['Van / UV Express']);   // modes people can report a fare for
  // Reports filed under the earlier mode names are counted under the current ones.
  const MODE_ALIAS = { 'Traditional Jeepney': 'Jeepney / Multicab', 'Ordinary Bus': 'Provincial Bus' };
  const canon = m => MODE_ALIAS[m] || m;
  const fareTableTx = note => ({ type: 'fare-table', scope: 'Camarines Norte, Region V (Bicol)', source: note, fares: REF_FARES });

  // ---------- hashing + mining ----------
  const enc = new TextEncoder();
  async function sha(str) {
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const headerOf = (b, root, nonce) => b.index + '|' + b.time + '|' + b.prev + '|' + root + '|' + nonce;
  async function mine(index, time, prev, txs) {
    const root = await sha(JSON.stringify(txs));
    let nonce = 0, hash;
    for (;;) {
      hash = await sha(headerOf({ index, time, prev }, root, nonce));
      if (hash.startsWith(DIFF)) break;
      nonce++;
      if (nonce % 300 === 0) await new Promise(r => setTimeout(r));   // keep the page responsive
    }
    return { index, time, prev, root, nonce, hash, txs };
  }

  // ---------- storage ----------
  let chain = null, status = { ok: null }, mining = false;
  const listeners = [];
  const notify = () => listeners.forEach(f => { try { f(); } catch (e) { /* a listener must not break the ledger */ } });
  function load() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.genesis && Array.isArray(c.blocks)) { c.archive = c.archive || {}; return c; }
    } catch (e) { /* fall through */ }
    return null;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(chain)); } catch (e) { /* storage full or blocked: keep running in memory */ } }
  const tip = c => c.blocks.length ? c.blocks[c.blocks.length - 1] : c.genesis;

  async function createChain() {
    return { genesis: await mine(0, GENESIS_TIME, ZERO, [fareTableTx('Baseline LTFRB fares for reference, with per-km rates')]), checkpoint: null, archive: {}, blocks: [] };
  }

  // ---------- verification ----------
  async function verify(c) {
    const own = async b => {                       // a block checked on its own: records, hash and proof-of-work
      if (await sha(JSON.stringify(b.txs)) !== b.root) return 'records were changed (root does not match)';
      if (await sha(headerOf(b, b.root, b.nonce)) !== b.hash) return 'block contents do not match its hash';
      if (!b.hash.startsWith(DIFF)) return 'proof-of-work is missing';
      return null;
    };
    const check = async (b, prev, index) => {
      if (b.index !== index) return 'wrong block number';
      if (b.prev !== prev) return 'link to the previous block is broken';
      return own(b);
    };
    let bad = await check(c.genesis, ZERO, 0);
    if (bad) return { ok: false, index: 0, reason: bad };
    if (c.fareBlock) {                             // the newest fare table, kept after its block was folded into the checkpoint
      bad = (!c.checkpoint || c.fareBlock.index > c.checkpoint.index) ? 'saved fare table does not match the checkpoint' : await own(c.fareBlock);
      if (bad) return { ok: false, index: c.fareBlock.index, reason: bad };
    }
    let prev = c.checkpoint ? c.checkpoint.hash : c.genesis.hash;
    let next = c.checkpoint ? c.checkpoint.index + 1 : 1;
    for (const b of c.blocks) {
      bad = await check(b, prev, next);
      if (bad) return { ok: false, index: b.index, reason: bad };
      prev = b.hash; next++;
    }
    return { ok: true, count: c.blocks.length + 1 };
  }
  async function refreshStatus() { try { status = await verify(chain); } catch (e) { status = { ok: false, index: -1, reason: 'could not verify' }; } }

  // ---------- the fare table currently in force ----------
  const hasRates = t => t && t.type === 'fare-table' && Array.isArray(t.fares) && t.fares.length && t.fares.every(f => isFinite(f.perKm) && isFinite(f.baseKm));
  function activeTable(c) {
    for (let i = c.blocks.length - 1; i >= 0; i--) { const t = c.blocks[i].txs.find(hasRates); if (t) return { tx: t, block: c.blocks[i] }; }
    if (c.fareBlock) { const t = c.fareBlock.txs.find(hasRates); if (t) return { tx: t, block: c.fareBlock }; }
    const g = c.genesis.txs.find(hasRates);
    return g ? { tx: g, block: c.genesis } : null;
  }
  const activeFares = () => { const a = chain && activeTable(chain); return a ? a.tx.fares : REF_FARES; };

  // ---------- appending blocks ----------
  let queue = Promise.resolve();
  function append(txs) {
    queue = queue.then(async () => {
      mining = true; notify();
      try {
        for (let attempt = 0; attempt < 3; attempt++) {
          chain = load() || chain;                                   // pick up blocks another tab may have added
          const last = tip(chain);
          const blk = await mine(last.index + 1, new Date().toISOString(), last.hash, txs);
          const now = load();
          if (now && tip(now).hash !== last.hash) continue;          // another tab got there first: mine again on top of it
          chain.blocks.push(blk);
          if (chain.blocks.length > MAX_BLOCKS) {
            const gone = chain.blocks.splice(0, DROP);
            gone.forEach(b => b.txs.forEach(t => {
              if (t.type === 'fare-report') { const a = chain.archive[t.mode] || (chain.archive[t.mode] = { n: 0, sum: 0 }); a.n++; a.sum += t.amount; }
              if (hasRates(t)) chain.fareBlock = b;                  // keep the newest fare table even though its block is folded away
            }));
            const edge = gone[gone.length - 1];
            chain.checkpoint = { index: edge.index, hash: edge.hash };
          }
          save();
          break;
        }
      } finally { mining = false; }
      await refreshStatus();
      notify();
    }).catch(() => { mining = false; });
    return queue;
  }
  const attest = async () => append([{ type: 'attestation', fareTableHash: await sha(JSON.stringify(activeFares())), note: 'Fare table unchanged' }]);

  // ---------- start-up: load or create the chain, and make sure it carries the current fare table ----------
  async function ensure() {
    if (!(window.crypto && crypto.subtle)) throw new Error('The ledger needs a secure page (https or localhost).');
    chain = load();
    if (!chain) { chain = await createChain(); save(); }
    await refreshStatus();
    const a = activeTable(chain);
    if (status.ok && (!a || await sha(JSON.stringify(a.tx.fares)) !== await sha(JSON.stringify(REF_FARES)))) {
      await append([fareTableTx(a ? 'Fare table updated (per-km rates)' : 'Fare table')]);   // add a block; old blocks are never rewritten
    } else notify();
    return status;
  }
  const ready = ensure().catch(e => { status = { ok: false, index: -1, reason: e.message }; return status; });

  // ---------- fare quote: ledger data only ----------
  const r2 = n => Math.round(n * 100) / 100;
  function quote(km) {
    if (!chain || status.ok !== true) return { ok: false, reason: status.ok === false ? 'Fare unavailable: the fare ledger did not verify (' + status.reason + ').' : 'The fare ledger is still starting. Try again in a moment.' };
    const a = activeTable(chain);
    if (!a) return { ok: false, reason: 'Fare unavailable: no fare table with per-km rates is recorded on the ledger.' };
    const d = Math.max(0, +km || 0);
    const rows = a.tx.fares.map(f => {
      const extraKm = Math.max(0, Math.ceil(d - f.baseKm - 1e-9));       // each started km after the base distance
      return { mode: f.mode, baseKm: f.baseKm, perKm: f.perKm, extraKm, baseMin: f.min, baseMax: f.max, min: r2(f.min + extraKm * f.perKm), max: r2(f.max + extraKm * f.perKm), discMin: f.discMin != null ? r2(f.discMin + extraKm * f.perKm) : null };
    });
    return { ok: true, km: d, rows, block: { index: a.block.index, hash: a.block.hash } };
  }

  window.TTChain = {
    KEY, REF_FARES, MODES, canon, ready, quote, load, tip, sha, verify, append, attest, refreshStatus, fares: activeFares,
    getChain: () => chain, getStatus: () => status, isMining: () => mining,
    adopt: async c => { chain = c; await refreshStatus(); notify(); },     // another tab changed the ledger
    onUpdate: fn => { listeners.push(fn); }
  };
})();
