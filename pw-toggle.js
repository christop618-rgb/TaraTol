// Show/hide button for every password box on the page (login, sign up, recover, change password). Plain script, no rebuild.
// The password is only revealed on this screen while the eye is on; it is hidden again when the page is left or the tab is hidden.
(function () {
  'use strict';
  var EYE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.4 0-10-7-10-7a18 18 0 0 1 4.1-5M9.9 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  var css = document.createElement('style');
  css.textContent = '.pw-wrap{position:relative;display:block;width:100%}.pw-wrap>input{width:100%;padding-right:52px!important;box-sizing:border-box}' +
    /* eye is centred with top/bottom/margin (NOT transform) so the site-wide hover/press transforms in glass.css can never move it */
    '.pw-eye,.pw-eye:hover,.pw-eye:active,.pw-eye:focus{position:absolute;right:5px;top:0;bottom:0;margin:auto 0;width:40px;height:40px;display:flex;align-items:center;justify-content:center;padding:0;background:none;border:0;border-radius:50%;color:#9ca3af;cursor:pointer;transform:none!important;box-shadow:none!important;filter:none!important;z-index:2}' +
    '.pw-eye:hover,.pw-eye:focus-visible{color:#38C5C8;background:rgba(56,197,200,.14)}.pw-eye:focus-visible{outline:2px solid #38C5C8;outline-offset:-2px}.pw-eye[aria-pressed="true"]{color:#38C5C8}' +
    /* hide the browsers own reveal / clear / autofill icons so only one eye is ever drawn */
    '.pw-wrap input::-ms-reveal,.pw-wrap input::-ms-clear{display:none!important}.pw-wrap input::-webkit-credentials-auto-fill-button,.pw-wrap input::-webkit-contacts-auto-fill-button{visibility:hidden!important;display:none!important;pointer-events:none;position:absolute;right:0}';
  document.head.appendChild(css);
  var all = [];
  function add(input) {
    if (input.dataset.pwDone) return; input.dataset.pwDone = '1';
    var wrap = document.createElement('div'); wrap.className = 'pw-wrap';
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pw-eye'; b.innerHTML = EYE;
    var label = (input.getAttribute('aria-label') || 'password').toLowerCase();
    function set(show) { input.type = show ? 'text' : 'password'; b.innerHTML = show ? EYE_OFF : EYE; b.setAttribute('aria-pressed', show); b.setAttribute('aria-label', (show ? 'Hide ' : 'Show ') + label); b.title = (show ? 'Hide ' : 'Show ') + label; }
    b.addEventListener('click', function () { var pos = input.selectionStart; set(input.type === 'password'); input.focus(); try { input.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } });
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the keyboard open on phones
    wrap.appendChild(b); set(false); all.push(set);
  }
  function hideAll() { all.forEach(function (s) { s(false); }); }
  document.querySelectorAll('input[type="password"]').forEach(add);
  document.addEventListener('visibilitychange', function () { if (document.hidden) hideAll(); });
  window.addEventListener('pagehide', hideAll);
})();
