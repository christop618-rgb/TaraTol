// TaraTol dialogs and busy layer (loaded on every page).
//  1) Themed replacements for native confirm()/alert():
//       await TTDialog.confirm('Delete this photo?', { title: 'Delete photo', ok: 'Delete', cancel: 'Keep', danger: true })  -> true / false
//       await TTDialog.alert('Could not save.', { title: 'Something went wrong' })
//       await TTDialog.done('Your photo was deleted.', { title: 'Deleted' })        green "success" card, closes by itself after a few seconds
//       TTDialog.doneAfterReload('Saved.', 'Saved')                                  shows the success card after the next page load
//  2) TTBusy: every button that starts a request to the database gets a spinner while it waits, a live % for uploads, a
//     "slow connection" note when the network is slow, then a success card (or a clear error card) when it finishes.
(function () {
  'use strict';
  if (window.TTDialog) return;
  var css = '.ttd-back{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(4,40,52,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:ttdFade .15s ease}' +
    '.ttd-box{width:min(380px,100%);background:#fff;border-radius:20px;box-shadow:0 24px 60px rgba(4,40,52,.4);overflow:hidden;font-family:Inter,system-ui,sans-serif;animation:ttdPop .18s ease}' +
    '.ttd-bar{height:5px;background:linear-gradient(90deg,#38C5C8,#f6d365)}.ttd-box.danger .ttd-bar{background:linear-gradient(90deg,#b91c1c,#f59e0b)}.ttd-box.success .ttd-bar{background:linear-gradient(90deg,#16a34a,#38C5C8)}' +
    '.ttd-in{padding:20px 22px 8px}' +
    '.ttd-ic{width:46px;height:46px;border-radius:50%;background:#dcfce7;color:#15803d;display:flex;align-items:center;justify-content:center;margin:0 0 12px}.ttd-ic svg{width:26px;height:26px}' +
    '.ttd-box .ttd-t{margin:0 0 8px;font:700 19px "Playfair Display",Georgia,serif;color:#063B46!important;text-shadow:none!important}' +
    '.ttd-box .ttd-m{margin:0;font-size:14px;line-height:1.55;color:#334155!important;text-shadow:none!important;white-space:pre-line;word-break:break-word}' +
    '.ttd-b{display:flex;gap:10px;justify-content:flex-end;padding:16px 22px 20px}' +
    '.ttd-b button{border:0;border-radius:999px;padding:10px 20px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;transition:filter .15s,transform .12s}' +
    '.ttd-b button:active{transform:scale(.97)}.ttd-b button:focus-visible{outline:3px solid #38C5C8;outline-offset:2px}' +
    '.ttd-cancel{background:#E6EEF0;color:#063B46}.ttd-cancel:hover{filter:brightness(.96)}' +
    '.ttd-ok{background:#0e7c86;color:#fff}.ttd-ok:hover{filter:brightness(1.1)}.ttd-box.danger .ttd-ok{background:#b91c1c}' +
    '@keyframes ttdFade{from{opacity:0}to{opacity:1}}@keyframes ttdPop{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.ttd-back,.ttd-box{animation:none}}';
  function ensureCss() { if (document.getElementById('ttdCss')) return; var s = document.createElement('style'); s.id = 'ttdCss'; s.textContent = css; document.head.appendChild(s); }
  var CHECK = '<div class="ttd-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></div>';
  function show(message, o, withCancel) {
    o = o || {}; ensureCss();
    return new Promise(function (resolve) {
      var prev = document.activeElement, back = document.createElement('div'), id = 'ttd' + Date.now();
      back.className = 'ttd-back';
      back.innerHTML = '<div class="ttd-box' + (o.danger ? ' danger' : '') + (o.success ? ' success' : '') + '" role="' + (withCancel ? 'alertdialog' : 'dialog') + '" aria-modal="true" aria-labelledby="' + id + 't" aria-describedby="' + id + 'm"><div class="ttd-bar"></div>' +
        '<div class="ttd-in">' + (o.success ? CHECK : '') + '<div class="ttd-t" role="heading" aria-level="2" id="' + id + 't"></div><p class="ttd-m" id="' + id + 'm"></p></div>' +
        '<div class="ttd-b">' + (withCancel ? '<button type="button" class="ttd-cancel"></button>' : '') + '<button type="button" class="ttd-ok"></button></div></div>';
      back.querySelector('.ttd-t').textContent = o.title || (withCancel ? 'Are you sure?' : 'Notice');
      back.querySelector('.ttd-m').textContent = message == null ? '' : String(message);
      back.querySelector('.ttd-ok').textContent = o.ok || (withCancel ? 'OK' : 'Got it');
      if (withCancel) back.querySelector('.ttd-cancel').textContent = o.cancel || 'Cancel';
      var done = false, timer = 0;
      function finish(v) { if (done) return; done = true; clearTimeout(timer); document.removeEventListener('keydown', key, true); back.remove(); try { if (prev && prev.focus) prev.focus(); } catch (e) { /* gone */ } resolve(v); }
      function key(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
        else if (e.key === 'Tab') { var b = back.querySelectorAll('button'), f = b[0], l = b[b.length - 1]; if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); } }
      }
      back.addEventListener('click', function (e) { if (e.target === back) finish(false); });
      back.querySelector('.ttd-ok').onclick = function () { finish(true); };
      if (withCancel) back.querySelector('.ttd-cancel').onclick = function () { finish(false); };
      document.addEventListener('keydown', key, true);
      document.body.appendChild(back);
      (withCancel && o.danger ? back.querySelector('.ttd-cancel') : back.querySelector('.ttd-ok')).focus();   // a destructive action is never the default
      if (o.auto) timer = setTimeout(function () { finish(true); }, o.auto);
    });
  }
  var AFTER = 'taratol_done_after_reload';
  window.TTDialog = {
    confirm: function (message, o) { return show(message, o, true); },
    alert: function (message, o) { return show(message, o, false).then(function () { return undefined; }); },
    done: function (message, o) { o = o || {}; return show(message, { title: o.title || 'Done', ok: o.ok || 'OK', success: true, auto: o.auto === undefined ? 4500 : o.auto }, false).then(function () { return undefined; }); },
    doneAfterReload: function (message, title) { try { sessionStorage.setItem(AFTER, JSON.stringify({ m: message, t: title || 'Done' })); } catch (e) { /* private mode */ } }
  };
  function showAfterReload() {
    var v = null; try { v = JSON.parse(sessionStorage.getItem(AFTER) || 'null'); sessionStorage.removeItem(AFTER); } catch (e) { v = null; }
    if (v && v.m) window.TTDialog.done(v.m, { title: v.t });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showAfterReload); else showAfterReload();
})();

// ------------------------------------------------------------------------------------------------ TTBusy
(function () {
  'use strict';
  if (window.TTBusy || !window.fetch) return;
  var isAdmin = /(^|\/)admin(\.html)?$/.test(location.pathname);
  var BTN = 'button, input[type=submit], input[type=button], [role=button]';
  var DB = /\.supabase\.co\//;
  // calls that are not "the person pressed a button to do something": sign-in has its own screens, likes toggle on the spot, background sync runs by itself
  var NO_RESULT = /\/auth\/v1\/|\/rpc\/(ping|username_available|touch_profile|admin_log_add)|feed_likes|user_docs|diary_entries|\/photos(\?|\/)|site_docs/i;
  // Database functions are always called with POST, even the ones that only read (my_reactions, my_notices, is_admin ...).
  // Only functions that change something count as a "process"; anything else is treated as a read and never gets a success card.
  var RPC_WRITE = /(^|_)(set|delete|dismiss|request|cancel|notify|reset|approve|reject|submit|add|create|remove|import|publish|save|update)_/i;
  var css = '.tt-busy{pointer-events:none;cursor:progress}' +
    '.tt-ring{display:inline-block;width:1em;height:1em;margin-right:.5em;vertical-align:-.14em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ttRing .7s linear infinite;flex-shrink:0}' +
    '.tt-pct{font-variant-numeric:tabular-nums;margin-left:.4em;font-weight:700}' +
    '@keyframes ttRing{to{transform:rotate(360deg)}}' +
    'button:not(:disabled):active,[role=button]:active{transform:scale(.97)}' +
    '#ttNet{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translate(-50%,12px);z-index:99990;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 28px);padding:10px 16px;border-radius:999px;background:#063B46;color:#fff;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 10px 28px rgba(4,40,52,.35);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}' +
    '#ttNet.on{opacity:1;transform:translate(-50%,0)}#ttNet .tt-ring{margin:0}#ttNet .bar{display:none;width:84px;height:6px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden}#ttNet .bar i{display:block;height:100%;width:0;background:#38C5C8;border-radius:99px;transition:width .15s}#ttNet.up .bar{display:block}' +
    '@media (prefers-reduced-motion:reduce){.tt-ring{animation-duration:1.6s}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  var actor = null, sess = null, quietUntil = 0, net = null, tick = 0;
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest(BTN) : null;
    if (b && !b.closest('.ttd-back, .tt-bell, [data-no-feedback]')) actor = { el: b, t: Date.now() };   // the bell only opens a list
  }, true);
  document.addEventListener('submit', function (e) {
    var b = e.submitter || (e.target && e.target.querySelector && e.target.querySelector('[type=submit]'));
    if (b) actor = { el: b, t: Date.now() };
  }, true);

  function sizeOf(b) {
    if (b == null) return 0;
    if (typeof b === 'string') return b.length;
    if (typeof Blob !== 'undefined' && b instanceof Blob) return b.size;
    if (b.byteLength != null) return b.byteLength;
    return 1e6;   // FormData and the like: size unknown, treat as large
  }
  function netPill() {
    if (net) return net;
    net = document.createElement('div'); net.id = 'ttNet'; net.setAttribute('role', 'status'); net.setAttribute('aria-live', 'polite');
    net.innerHTML = '<span class="tt-ring"></span><span class="tx"></span><span class="bar"><i></i></span>';
    document.body.appendChild(net); return net;
  }
  function paint() {
    var s = sess; if (!s || s.ended) return;
    var el = Date.now() - s.t0, slow = el > 7000, off = navigator.onLine === false;
    if (el < 1200 && !off) return;
    var p = netPill(), tx = p.querySelector('.tx'), bar = p.querySelector('.bar i');
    var msg = off ? 'Waiting for your connection\u2026' : s.pct != null ? (slow ? 'Slow connection. Uploading ' : 'Uploading ') + s.pct + '%' : (slow ? 'Slow connection. Still working\u2026' : 'Working\u2026');
    tx.textContent = msg; p.classList.toggle('up', s.pct != null && !off); if (s.pct != null) bar.style.width = s.pct + '%';
    p.classList.add('on');
    if (s.pctEl) s.pctEl.textContent = s.pct != null ? s.pct + '%' : '';
  }
  function begin(s) {
    var el = s.el;
    if (el.isConnected && !s.light) {   // likes and background sync stay quiet: no spinner on the button
      el.classList.add('tt-busy'); el.setAttribute('aria-busy', 'true');
      if (!/^input$/i.test(el.tagName) && el.textContent.trim() && !el.querySelector('.tt-spin')) {   // buttons with their own spinner keep it
        s.ring = document.createElement('span'); s.ring.className = 'tt-ring'; s.ring.setAttribute('aria-hidden', 'true'); el.insertBefore(s.ring, el.firstChild);
        s.pctEl = document.createElement('span'); s.pctEl.className = 'tt-pct'; el.appendChild(s.pctEl);
      }
    }
    clearInterval(tick); tick = setInterval(paint, 250);
  }
  function end(s) {
    s.ended = true; clearInterval(tick);
    var el = s.el; el.classList.remove('tt-busy'); el.removeAttribute('aria-busy');
    if (s.ring) s.ring.remove(); if (s.pctEl) s.pctEl.remove();
    if (net) net.classList.remove('on');
    if (sess === s) sess = null;
    if (!s.writes) return;
    var label = (el.textContent || el.value || '').replace(/\s+/g, ' ').trim();
    if (s.failNet || s.failSrv) {
      if (isAdmin || el.closest('[data-no-result]')) return;   // those screens show their own card
      var why = s.failNet ? (navigator.onLine === false ? 'You are offline. Connect to the internet and try again.' : 'The connection was too slow or was lost, so it did not finish. Please try again.') : 'The server had a problem (error ' + s.failSrv + '). Please try again in a moment.';
      window.TTDialog.alert((label ? '\u201c' + label + '\u201d did not go through.\n' : '') + why, { title: 'Could not finish' });
    } else if (s.writeOK && !s.noResult && !isAdmin && !el.closest('[data-no-result]') && Date.now() > quietUntil && (el.closest('[data-done]') || /[a-z]/i.test(label))) {   // a label with no letters (a badge number, an icon) is not an action
      var d = el.closest('[data-done]'), verb = /delet|remov/i.test(label) ? 'Deleted' : /post|publish|share/i.test(label) ? 'Posted' : /save|update|apply/i.test(label) ? 'Saved' : /send|submit|report/i.test(label) ? 'Sent' : /add|create|import|upload/i.test(label) ? 'Added' : 'Done';
      window.TTDialog.done(d ? d.getAttribute('data-done') : (label && label.length <= 36 ? '\u201c' + label + '\u201d was completed successfully.' : 'Your request was completed successfully.'), { title: verb });
    }
  }
  function schedule(s) { clearTimeout(s.timer); if (s.inflight === 0) s.timer = setTimeout(function () { if (s.inflight === 0 && !s.ended) end(s); }, 450); }   // short pause so back-to-back requests count as one action
  function attach(url) {
    if (sess && !sess.ended) { clearTimeout(sess.timer); return sess; }
    if (!actor || Date.now() - actor.t > 3000) return null;
    sess = { el: actor.el, t0: Date.now(), inflight: 0, writes: 0, writeOK: true, noResult: false, failNet: false, failSrv: 0, pct: null, ended: false, timer: 0, light: NO_RESULT.test(url) };
    begin(sess); return sess;
  }
  function xhrFetch(url, init, method, body, s) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest(); x.open(method, url, true); x.responseType = 'arraybuffer';
      var h = init.headers || {}; if (typeof Headers !== 'undefined' && h instanceof Headers) h.forEach(function (v, k) { x.setRequestHeader(k, v); }); else Object.keys(h).forEach(function (k) { x.setRequestHeader(k, h[k]); });
      x.upload.onprogress = function (e) { if (e.lengthComputable && e.total) { s.pct = Math.min(99, Math.round(e.loaded * 100 / e.total)); paint(); } };
      x.onload = function () {
        var hd = new Headers(); (x.getAllResponseHeaders() || '').trim().split(/\r?\n/).forEach(function (l) { var i = l.indexOf(':'); if (i > 0) { try { hd.append(l.slice(0, i).trim(), l.slice(i + 1).trim()); } catch (e) { /* skip */ } } });
        var nb = (x.status === 204 || x.status === 205 || x.status === 304) ? null : x.response;
        resolve(new Response(nb, { status: x.status || 200, statusText: x.statusText, headers: hd }));
      };
      x.onerror = function () { reject(new TypeError('Network request failed')); };
      x.ontimeout = function () { reject(new TypeError('Network request timed out')); };
      x.onabort = function () { reject(new DOMException('Aborted', 'AbortError')); };
      if (init.signal) { if (init.signal.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; } init.signal.addEventListener('abort', function () { x.abort(); }); }
      x.send(body);
    });
  }
  var native = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!DB.test(url)) return native.apply(this, arguments);
    var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase(), write = method !== 'GET' && method !== 'HEAD', body = init && init.body;
    var rpc = /\/rest\/v1\/rpc\/([a-z0-9_]+)/i.exec(url); if (write && rpc && !RPC_WRITE.test(rpc[1])) write = false;   // a read-only function
    var s = attach(url), args = arguments, self = this, p;
    if (s) { s.inflight++; if (write) { s.writes++; if (NO_RESULT.test(url)) s.noResult = true; } }
    try {
      p = (s && write && body && sizeOf(body) > 30000 && window.XMLHttpRequest) ? xhrFetch(url, init, method, body, s) : native.apply(self, args);
    } catch (e) { if (s) { s.inflight--; schedule(s); } throw e; }
    if (!s) return p;
    return p.then(function (r) {
      s.inflight--; if (write && !r.ok) { s.writeOK = false; if (r.status >= 500) s.failSrv = r.status; } schedule(s); return r;
    }, function (e) {
      s.inflight--; if (write) { s.writeOK = false; s.failNet = true; } schedule(s); throw e;
    });
  };
  window.TTBusy = {
    quiet: function (ms) { quietUntil = Date.now() + (ms || 6000); },   // call before showing your own success card, so the automatic one stays away
    isBusy: function () { return !!(sess && !sess.ended); },
    run: function (el, fn) {   // the same spinner for work that happens on the device (compressing and saving photos, for example)
      var ring = null;
      if (el) { el.classList.add('tt-busy'); el.setAttribute('aria-busy', 'true'); if (!/^input$/i.test(el.tagName) && el.textContent.trim() && !el.querySelector('.tt-spin')) { ring = document.createElement('span'); ring.className = 'tt-ring'; ring.setAttribute('aria-hidden', 'true'); el.insertBefore(ring, el.firstChild); } }
      var fin = function () { if (el) { el.classList.remove('tt-busy'); el.removeAttribute('aria-busy'); if (ring) ring.remove(); } };
      return Promise.resolve().then(fn).then(function (v) { fin(); return v; }, function (e) { fin(); throw e; });
    }
  };
})();

// Error card + red fields, both cleared after 3 seconds
(function(){
 var c=document.createElement('style');c.textContent='.tt-bad{border:2px solid #ef4444!important;box-shadow:0 0 0 3px rgba(239,68,68,.3)!important}#ttErr{position:fixed;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));z-index:100001;width:min(360px,calc(100vw - 28px));box-sizing:border-box;background:#fef2f2;border:1px solid #fca5a5;border-left:6px solid #dc2626;border-radius:14px;padding:12px 16px;box-shadow:0 12px 30px rgba(0,0,0,.3);font:500 13px/1.45 Inter,sans-serif;color:#7f1d1d}#ttErr b{display:block;font-size:15px}';document.head.appendChild(c);
 var t,marked=[];
 window.TTErr=function(f,title,text){
  clearTimeout(t);marked.forEach(function(e){e.classList.remove('tt-bad')});marked=(f||[]).filter(Boolean);
  marked.forEach(function(e){e.classList.add('tt-bad')});
  var b=document.getElementById('ttErr');if(!b){b=document.createElement('div');b.id='ttErr';b.setAttribute('role','alert');document.body.appendChild(b);}
  b.innerHTML='<b></b><span></span>';b.firstChild.textContent=title;b.lastChild.textContent=text;
  t=setTimeout(function(){b.remove();marked.forEach(function(e){e.classList.remove('tt-bad')})},3000);
 };
 var seen=function(e){return e.offsetParent!==null&&!e.disabled};
 var name=function(e){return e.getAttribute('aria-label')||(e.labels&&e.labels[0]&&e.labels[0].textContent)||e.placeholder||'this field'};
 document.addEventListener('submit',function(ev){
  var f=ev.target,all=[].filter.call(f.querySelectorAll('input,textarea,select'),seen);
  var empty=all.filter(function(e){return !/checkbox|radio|file|hidden/.test(e.type)&&!/optional/i.test(name(e)+e.placeholder)&&!e.value.trim()});
  if(empty.length){ev.preventDefault();ev.stopImmediatePropagation();TTErr(empty,'Missing information','Please fill in: '+empty.map(name).join(', ')+'.');return;}
  // messages the form shows after its own checks
  [].forEach.call(f.querySelectorAll('[role=alert]:not(.fc-warn)'),function(p){if(p.ttw)return;p.ttw=1;new MutationObserver(function(){var m=p.textContent.trim();if(!m)return;
   var k=/email/i.test(m)?/email/i:/match/i.test(m)?/confirm/i:/password/i.test(m)?/password/i:/user/i.test(m)?/user/i:/answer/i.test(m)?/answer/i:null;
   TTErr(k?[].filter.call(f.querySelectorAll('input'),function(e){return seen(e)&&k.test(name(e))}):[],'Please check your details',m)}).observe(p,{childList:true,subtree:true,characterData:true})});
 },true);
 document.addEventListener('click',function(ev){
  var b=ev.target.closest&&ev.target.closest('#nfPost,#albumCreate');if(!b)return;
  var g=function(i){return document.getElementById(i)},a=b.id==='nfPost'?g('nfText'):g('albumName');
  if(a&&!a.value.trim()&&!(b.id==='nfPost'&&g('nfPrev').children.length)){ev.preventDefault();ev.stopImmediatePropagation();TTErr([a],'Nothing to save yet',b.id==='nfPost'?'Write something or add a photo or video.':'Type a name for the album.');}
 },true);
})();

// tell the person when the device cannot save
addEventListener('error', function (e) { if (e.error && /Quota/i.test(e.error.name) && window.TTErr) TTErr([], 'Not saved', 'This device storage is full. Free some space and try again.'); });

// success / progress card for in-page actions, gone after 3 seconds (errors use TTErr)
(function(){
 var t, st=document.createElement('style');
 st.textContent='#ttOk{position:fixed;left:50%;transform:translateX(-50%);top:calc(14px + env(safe-area-inset-top,0px));z-index:100000;width:min(360px,calc(100vw - 28px));box-sizing:border-box;background:#ecfdf5;border:1px solid #6ee7b7;border-left:6px solid #059669;border-radius:14px;padding:12px 16px;box-shadow:0 12px 30px rgba(0,0,0,.3);font:500 13px/1.45 Inter,sans-serif;color:#064e3b}#ttOk b{display:block;font-size:15px;color:#064e3b}#ttOk span{color:#064e3b}';
 document.head.appendChild(st);
 window.TTOk=function(title,text){
  clearTimeout(t);var e=document.getElementById('ttErr');if(e)e.remove();
  var b=document.getElementById('ttOk');if(!b){b=document.createElement('div');b.id='ttOk';b.setAttribute('role','status');b.setAttribute('data-ttc-skip','');document.body.appendChild(b);}
  b.innerHTML='<b></b><span></span>';b.firstChild.textContent=title;b.lastChild.textContent=text;
  t=setTimeout(function(){b.remove()},3000);
 };
 var err=window.TTErr;window.TTErr=function(){var o=document.getElementById('ttOk');if(o)o.remove();return err.apply(this,arguments)};
})();

// spinner on the tapped button while it is uploading to or downloading from the database
(function () {
  if (!window.fetch) return;
  var st = document.createElement('style');
  st.textContent = '.tt-wait{pointer-events:none!important;cursor:progress;opacity:1!important}.tt-wait::after{content:"";display:inline-block;width:1em;height:1em;margin-left:8px;vertical-align:-.15em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ttWait .7s linear infinite}.tt-busy.tt-wait::after,.tt-wait:has(.tt-ring)::after,.tt-wait:has(.tt-spin)::after{display:none}@keyframes ttWait{to{transform:rotate(360deg)}}';
  document.head.appendChild(st);
  var btn = null, at = 0, count = 0;
  function mark(b) { if (!b || b.closest('#topNav,#sideNav,#pp,#ttsHear')) return; if (btn && btn !== b) btn.classList.remove('tt-wait'); btn = b; at = Date.now(); count = 0; }
  addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button,input[type=submit],[role=button]'); if (b && !b.classList.contains('tt-wait')) mark(b); }, true);
  addEventListener('submit', function (e) { mark(e.submitter || e.target.querySelector('button:not([type=button])')); }, true);
  var real = window.fetch;
  window.fetch = function (input) {
    var url = String(input && input.url || input), b = btn;
    var mine = b && /supabase\.co\//.test(url) && (count > 0 || Date.now() - at < 1500);
    if (!mine) return real.apply(this, arguments);
    count++; b.classList.add('tt-wait'); b.setAttribute('aria-busy', 'true');
    var end = function () { if (b !== btn) return; count--; at = Date.now(); setTimeout(function () { if (b === btn && count <= 0) { b.classList.remove('tt-wait'); b.removeAttribute('aria-busy'); } }, 350); };
    return real.apply(this, arguments).then(function (r) { end(); return r; }, function (err) { end(); throw err; });
  };
})();

// real suggestion dropdowns in place of the browser's datalist arrows
(function () {
  var st = document.createElement('style');
  st.textContent = '#ttDrop{position:fixed;z-index:99990;max-height:230px;overflow-y:auto;background:#fff;border:2px solid #0e5f68;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.35)}#ttDrop button{display:block;width:100%;text-align:left;padding:12px 14px;border:0;border-bottom:1px solid #e2e8f0;background:#fff;color:#0f2a33!important;font:600 14px Inter,sans-serif}#ttDrop p{padding:12px 14px;color:#475569!important;font:14px Inter,sans-serif}html[data-theme=dark] #ttDrop,html[data-theme=dark] #ttDrop button{background:#13262d;color:#e8f4f5!important;border-color:#38C5C8}';
  document.head.appendChild(st);
  var box = null, owner = null;
  function close() { if (box) box.remove(); box = owner = null; }
  function open(i) {
    var list = document.getElementById(i.dataset.drop); if (!list) return;
    var q = i.value.trim().toLowerCase(), all = [].map.call(list.querySelectorAll('option'), function (o) { return o.value; });
    var hit = all.filter(function (v, n) { return all.indexOf(v) === n && (all.indexOf(i.value) > -1 || v.toLowerCase().indexOf(q) > -1); });
    close(); owner = i; box = document.createElement('div'); box.id = 'ttDrop'; box.setAttribute('data-ttc-skip', '');
    hit.forEach(function (v) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-no-result', ''); b.textContent = v; b.onpointerdown = function (e) { e.preventDefault(); }; b.onclick = function (e) { e.stopPropagation(); i.value = v; close(); i.dispatchEvent(new Event('change', { bubbles: true })); }; box.appendChild(b); });
    if (!hit.length) box.innerHTML = '<p>No matching spot</p>';
    var r = i.getBoundingClientRect(); box.style.left = r.left + 'px'; box.style.width = r.width + 'px'; box.style.top = (r.bottom + 4) + 'px';
    box.style.maxHeight = Math.max(120, Math.min(230, innerHeight - r.bottom - 12)) + 'px'; document.body.appendChild(box);
  }
  function upgrade() { [].forEach.call(document.querySelectorAll('input[list]'), function (i) { i.dataset.drop = i.getAttribute('list'); i.removeAttribute('list'); i.setAttribute('autocomplete', 'off'); i.setAttribute('role', 'combobox'); }); }
  ['focusin', 'input', 'click'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.target.dataset && e.target.dataset.drop) open(e.target); else if (n !== 'input' && box && !box.contains(e.target)) close(); }); });
  document.addEventListener('scroll', function (e) { if (box && e.target !== box) close(); }, true);
  addEventListener('resize', function () { if (owner) open(owner); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  addEventListener('load', function () { upgrade(); new MutationObserver(upgrade).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['list'] }); });
})();

// offline copy of the app: start the service worker on any page (needs https or localhost)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  // "New version available" bar: shown when a newer site version has taken over while this page was already open
  var hadController = !!navigator.serviceWorker.controller;   // false on the very first visit, so no bar then
  var updShown = false;
  function showUpdateBar() {
    if (updShown || document.getElementById('ttUpdBar')) return;
    updShown = true;
    var bar = document.createElement('div'); bar.id = 'ttUpdBar'; bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:76px;z-index:80;max-width:420px;margin:0 auto;background:#063B46;color:#fff;border:1px solid #38C5C8;border-radius:14px;padding:10px 14px;font:600 14px Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    bar.innerHTML = '<span>A new version of TaraTol is available.</span><span style="white-space:nowrap"><button type="button" id="ttUpdGo" style="background:#38C5C8;color:#063B46;border:0;border-radius:999px;padding:6px 14px;font-weight:700">Refresh</button> <button type="button" id="ttUpdX" aria-label="Dismiss" style="background:transparent;color:#fff;border:0;padding:6px 8px;font-size:16px">&times;</button></span>';
    document.body.appendChild(bar);
    document.getElementById('ttUpdGo').onclick = function () { location.reload(); };
    document.getElementById('ttUpdX').onclick = function () { bar.remove(); };
  }
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadController) showUpdateBar(); });
  addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      // look for a new version when the tab is shown again and every 30 minutes while it stays open
      var check = function () { reg.update().catch(function () {}); };
      document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(function () { /* offline copy is a bonus */ });
  });
}
