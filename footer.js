// Universal footer, added to every page. Plain script (not part of bundle.js), so no rebuild needed.
// On pages with the sidebar the footer sits flush against the sidebar's right edge and shares its glass colour/blur,
// so the two read as onecontinuous surface. On pages without a sidebar (landing, login...) it runs edge to edge.
(function () {
  if (document.getElementById('ttFooter')) return;
  var st = document.createElement('style');
  st.textContent = '#ttFooter{flex-shrink:0;width:100%;margin:auto 0 0;text-align:center;padding:8px 12px;font:500 11px Inter,system-ui,sans-serif;letter-spacing:.02em;color:rgba(255,255,255,.9);' +
    'background:var(--g-dark,rgba(6,59,70,.5));-webkit-backdrop-filter:blur(20px) saturate(150%);backdrop-filter:blur(20px) saturate(150%);' +
    'border:0;border-top:1px solid rgba(255,255,255,.22);border-radius:0;box-shadow:none;position:relative;z-index:31}' +
    'body:not(.has-nav) #ttFooter{width:100vw;max-width:100vw}';
  document.head.appendChild(st);
  var f = document.createElement('footer');
  f.id = 'ttFooter';
  f.innerHTML = 'TaraTol \u2022 All Rights Reserved \u2022 BigBrewCrewmates@2026 \u2022 <a href="terms.html" style="color:inherit;text-decoration:underline;display:inline-block;padding:8px 4px;margin:-8px -4px">Terms</a>';
  document.body.appendChild(f);
})();
