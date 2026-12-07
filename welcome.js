// Welcome card: shown once, on the dashboard, the first time a brand-new account opens TaraTol.
// login.html sets  taratol_new:<username>  when the account is created; this script shows the card and clears the flag.
(function () {
  'use strict';
  var user = null; try { user = localStorage.getItem('taratol_session'); } catch (e) { return; }
  if (!user) return;
  var KEY = 'taratol_new:' + user; try { if (!localStorage.getItem(KEY)) return; } catch (e) { return; }
  var css = '.tw-back{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top,0px)) 12px max(12px,env(safe-area-inset-bottom,0px));background:rgba(4,40,52,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);animation:twFade .2s ease}' +
    '.tw-box{width:min(560px,100%);max-height:min(94vh,860px);display:flex;flex-direction:column;background:#fff;border-radius:24px;box-shadow:0 28px 70px rgba(4,40,52,.5);overflow:hidden;font-family:Inter,system-ui,sans-serif;animation:twPop .24s ease}' +
    '.tw-head{padding:24px 22px 18px;text-align:center;color:#fff;background:linear-gradient(135deg,#063B46 0%,#0b6a74 55%,#16a34a 140%)}' +
    '.tw-ic{width:58px;height:58px;border-radius:50%;background:#dcfce7;color:#15803d;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;box-shadow:0 0 0 6px rgba(220,252,231,.25)}.tw-ic svg{width:32px;height:32px}' +
    '.tw-head h2{margin:0;font:700 24px/1.2 "Playfair Display",Georgia,serif;color:#fff!important;text-shadow:none!important}' +
    '.tw-head p{margin:8px 0 0;font-size:14px;line-height:1.5;color:#D6EEF0}' +
    '.tw-body{padding:16px 20px 6px;overflow-y:auto;-webkit-overflow-scrolling:touch}' +
    '.tw-body h3{margin:0 0 10px;font:700 13px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#05535f}' +
    '.tw-grid{display:grid;grid-template-columns:1fr;gap:10px;margin:0 0 16px}@media(min-width:520px){.tw-grid{grid-template-columns:1fr 1fr}}' +
    '.tw-item{display:flex;gap:11px;align-items:flex-start;padding:11px 12px;border:1px solid #D8E3E6;border-radius:14px;background:#F6FAFB}' +
    '.tw-item i{flex:0 0 34px;height:34px;border-radius:10px;background:#E0F4F6;color:#05535f;display:flex;align-items:center;justify-content:center}.tw-item i svg{width:19px;height:19px}' +
    '.tw-item b{display:block;font-size:14px;color:#063B46}.tw-item span{display:block;font-size:12.5px;line-height:1.45;color:#334155;margin-top:1px}' +
    '.tw-tips{margin:0 0 14px;padding:12px 14px;border-radius:14px;background:#FFF8E1;border:1px solid #F3DC8B;font-size:13px;line-height:1.55;color:#4a3b00}.tw-tips b{color:#3b2f00}' +
    '.tw-foot{padding:12px 20px 18px;border-top:1px solid #E6EEF0;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;background:#fff}' +
    '.tw-foot a{color:#05535f;font-size:13px;font-weight:600}' +
    '.tw-go{border:0;border-radius:999px;padding:13px 26px;background:#0e7c86;color:#fff;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;flex:1 1 180px}.tw-go:hover{filter:brightness(1.1)}.tw-go:focus-visible{outline:3px solid #38C5C8;outline-offset:2px}' +
    '@keyframes twFade{from{opacity:0}to{opacity:1}}@keyframes twPop{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.tw-back,.tw-box{animation:none}}';
  var P = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ITEMS = [
    ['Province map', 'The 12 municipalities, featured spots, resorts, terminals and ports in one map.', P('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>')],
    ['Start Navigation', 'Distance, travel time and a fare estimate for tricycle, jeepney, bus and van.', P('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>')],
    ['Diary and Photo Dump', 'Private travel notes, and photos organized into albums, saved to your account.', P('<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM5 17a3 3 0 013-3h11"/>')],
    ['Community feed', 'Share moments and see other travelers\u2019 posts. Posts disappear after 30 days.', P('<path d="M21 11.5c0 4.1-4 7.5-9 7.5-1 0-2.1-.15-3-.44L4 20l1.4-3.6C3.9 15.1 3 13.4 3 11.5 3 7.4 7 4 12 4s9 3.4 9 7.5z"/>')],
    ['Transparency', 'Fare updates and what riders paid. Share the fare you paid to help others.', P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>')],
    ['Achievements', 'Earn Bronze to Diamond milestones as you write, save photos and explore.', P('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>')],
    ['Tara assistant', 'Ask for the nearest hospital, terminal or beach. It works even offline.', P('<rect x="4" y="6" width="16" height="12" rx="4"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><path d="M12 6V3"/>')],
    ['Your profile', 'Change your password, email or recovery question, or request account deletion.', P('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')]
  ];
  function show() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var back = document.createElement('div'); back.className = 'tw-back';
    back.innerHTML = '<div class="tw-box" role="dialog" aria-modal="true" aria-labelledby="twT" aria-describedby="twD">' +
      '<div class="tw-head"><div class="tw-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></div>' +
      '<h2 id="twT"></h2><p id="twD">Your account was created and you are logged in. Here is a quick look at what TaraTol can do.</p></div>' +
      '<div class="tw-body"><h3>What you can do</h3><div class="tw-grid">' + ITEMS.map(function (i) { return '<div class="tw-item"><i>' + i[2] + '</i><div><b>' + i[0] + '</b><span>' + i[1] + '</span></div></div>'; }).join('') + '</div>' +
      '<div class="tw-tips"><b>Good to know</b><br>\u2022 Pages and map areas you have viewed are saved on your device, so they keep working with a weak signal.<br>\u2022 Fares and routes are estimates. Confirm with the driver or local office.<br>\u2022 Your recovery question is set. You can change it in Profile.</div></div>' +
      '<div class="tw-foot"><a href="terms.html" target="_blank" rel="noopener">Terms and Conditions</a><button type="button" class="tw-go">Start exploring</button></div></div>';
    back.querySelector('#twT').textContent = 'Welcome to TaraTol, ' + user + '!';
    var prev = document.activeElement;
    function close() { document.removeEventListener('keydown', key, true); back.remove(); try { if (prev && prev.focus) prev.focus(); } catch (e) { /* gone */ } }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { var f = back.querySelectorAll('button, a[href]'), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } }
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    back.querySelector('.tw-go').onclick = close;
    document.addEventListener('keydown', key, true);
    document.body.appendChild(back); back.querySelector('.tw-go').focus();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }   // once only
  }
  var go = function () { setTimeout(show, 500); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
