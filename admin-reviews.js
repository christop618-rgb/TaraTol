// Review list for the admin dashboard
(function () {
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var token = function () { return window.TTAdminAuth && TTAdminAuth.token && TTAdminAuth.token(); };
  var css = document.createElement('style'); css.textContent = '#arBox h2{font-size:22px;font-weight:700;margin-top:12px}#arBox button{padding:9px 16px;border:0;border-radius:99px;background:#0e5f68;color:#fff;font-weight:700;margin-top:8px}#arBox button[data-del]{background:#b91c1c}'; document.head.appendChild(css);
  var btn = document.createElement('button'), box = document.createElement('div');
  btn.type = 'button'; btn.textContent = 'Reviews'; btn.hidden = true;
  btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9000;padding:12px 18px;border:0;border-radius:99px;background:#0e5f68;color:#fff;font-weight:700';
  box.id = 'arBox'; box.setAttribute('data-no-result', ''); box.hidden = true; box.style.cssText = 'position:fixed;inset:0;z-index:9001;overflow:auto;background:#eef4f5;color:#0f2a33;font:14px/1.5 Inter,sans-serif;padding:16px max(16px,calc(50vw - 360px))';
  document.body.append(btn, box);
  setInterval(function () { btn.hidden = !token(); if (!token()) box.hidden = true; }, 1500);
  function fail(r) { box.querySelector('[role=status]').textContent = r && r.status === 404 ? 'Run the latest reviews SQL in Supabase first.' : 'Could not complete that. Check your connection and admin sign-in.'; }
  function load() {
    box.innerHTML = '<button type="button" data-close>Close</button><h2>All reviews</h2><p role="status">Loading…</p>';
    TTSupa.rpc('admin_reviews', {}, token()).then(function (r) {
      if (!r.ok) throw r;
      box.querySelector('[role=status]').textContent = (r.json || []).length ? '' : 'No reviews yet';
      box.insertAdjacentHTML('beforeend', (r.json || []).map(function (x) {
        var img = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x.photo || '') ? '<img src="' + x.photo + '" alt="Review photo" style="max-width:200px;display:block">' : '';
        return '<div style="background:#fff;border-radius:16px;padding:16px;margin-top:12px;box-shadow:0 4px 14px #063b4620"><b>' + esc(x.spot) + '</b><p>' + esc(x.username) + ' · ' + (+x.rating) + ' of 5 · reported ' + (+x.reports) + '</p><p>' + esc(x.tip) + '</p>' + img + '<button type="button" data-no-result data-del="' + (+x.id) + '">Delete</button></div>';
      }).join(''));
    }).catch(fail);
  }
  btn.onclick = function () { box.hidden = false; load(); };
  box.onclick = function (e) {
    if (e.target.hasAttribute('data-close')) box.hidden = true;
    var id = e.target.getAttribute('data-del');
    if (id && confirm('Delete this review?')) TTSupa.raw('/rest/v1/place_reviews?id=eq.' + (+id), { method: 'DELETE', token: token() }).then(function (r) { if (!r.ok) throw r; window.TTOk && TTOk('Review deleted', 'The list was updated.'); load(); }).catch(fail);
  };
})();
