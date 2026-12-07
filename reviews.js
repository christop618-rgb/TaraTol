// Ratings and short tips on a destination page (online accounts)
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var photo = '';
  var me = localStorage.getItem('taratol_session') || '', stars = 0, admin = false, token = '';
  var spot = new URLSearchParams(location.hash.slice(1)).get('spot');
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var star = function (n) { return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); };
  function fail(text, fields) { window.TTErr(fields || [], 'Reviews', text); }
  function why(r) { return r && r.status === 404 ? 'Reviews are not set up yet. Run the reviews SQL in Supabase.' : 'Could not reach reviews. Check your connection and try again.'; }
  function api(path, method, body, prefer) {
    var h = { 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    return TTSupa.raw(path, { method: method, token: token, headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (!r.ok) throw r; return r; });
  }
  function load() {
    return TTSupa.rpc('list_reviews', { p_spot: spot }, token).then(function (r) {
      if (!r.ok) throw r;
      var list = r.json || [], sum = list.reduce(function (a, x) { return a + x.rating; }, 0);
      $('rvSum').textContent = list.length ? '★ ' + (sum / list.length).toFixed(1) + ' · ' + list.length + ' review(s)' : 'No reviews yet';
      $('rvList').innerHTML = list.map(function (x) {
        if (x.mine) { photo = x.photo || ''; stars = x.rating; $('rvTip').value = x.tip || ''; $('rvPost').textContent = 'Update review'; }
        return '<div class="rv-item">' + (/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x.photo || '') ? '<img src="' + x.photo + '" alt="Review photo" style="max-width:100%;border-radius:12px">' : '') + '<b>' + esc(x.username) + '</b> <span class="rv-s">' + star(x.rating) + '</span><p>' + esc(x.tip) + '</p>' +
          (admin && x.reports ? '<p><b>Reported ' + (+x.reports) + ' time(s)</b></p>' : '') +
          (x.mine || admin ? '<button type="button" data-no-result data-del="' + (+x.id) + '">Delete</button>' : '<button type="button" data-rep="' + (+x.id) + '">Report</button>') + '</div>';
      }).join('');
      paint();
    });
  }
  function paint() { [].forEach.call(document.querySelectorAll('[data-star]'), function (b) { var on = +b.dataset.star <= stars; b.textContent = on ? '★' : '☆'; b.setAttribute('aria-pressed', on); }); }
  function click(e) {
    var d = e.target.dataset;
    if (d.star) { stars = +d.star; return paint(); }
    if (!token) { if (e.target.id === 'rvPost' || d.rep || d.del) fail('Log in to your online account to use reviews.'); return; }
    if (e.target.id === 'rvPost') {
      if (!stars) return fail('Tap a star to choose your rating.', [$('rvStars')]);
      var was = e.target.textContent; e.target.disabled = true; e.target.textContent = 'Posting…';
      api('/rest/v1/place_reviews?on_conflict=spot,user_id', 'POST', { spot: spot, rating: stars, tip: $('rvTip').value.trim(), photo: photo }, 'resolution=merge-duplicates,return=minimal')
        .then(function () { was = 'Update review'; window.TTOk&&TTOk('Review saved', 'Your rating is now on this destination.'); return load(); }).catch(function (r) { fail(why(r)); }).then(function () { $('rvPost').disabled = false; $('rvPost').textContent = was; });
    }
    if (d.rep) api('/rest/v1/review_reports', 'POST', { review_id: +d.rep }, 'return=minimal').then(function () { e.target.textContent = 'Reported'; window.TTOk&&TTOk('Report sent', 'The admin can now review it.'); })
      .catch(function (r) { if (r.status === 409) e.target.textContent = 'Reported'; else fail(why(r)); });
    if (d.del && confirm('Delete this review?')) api('/rest/v1/place_reviews?id=eq.' + (+d.del), 'DELETE')
      .then(function () { stars = 0; photo = ''; $('rvPhoto').value = ''; $('rvTip').value = ''; $('rvPost').textContent = 'Post review'; window.TTOk&&TTOk('Review deleted', 'It was removed from this destination.'); return load(); }).catch(function (r) { fail(why(r)); });
  }
  addEventListener('load', function () {
    var row = $('dRow'); if (!row || !spot) return;
    var box = document.createElement('details'); box.id = 'rvBox'; box.setAttribute('data-no-result', ''); box.className = 'dp-c bg-cardSurface';
    box.innerHTML = '<summary><b>Reviews</b> <span id="rvSum">Open to view</span></summary><div id="rvList"></div><div id="rvStars" role="group" aria-label="Your rating">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-star="' + n + '" aria-label="' + n + ' stars">☆</button>'; }).join('') +
      '</div><textarea id="rvTip" maxlength="300" rows="2" aria-label="Short tip" placeholder="Share a short tip (optional)"></textarea><label style="display:block;margin-top:8px">Photo (optional) <input type="file" id="rvPhoto" accept="image/*"></label><button type="button" id="rvPost" class="dp-btn">Post review</button>';
    row.after(box); box.addEventListener('click', click);
    $('rvPhoto').onchange = function () {
      var file = this.files[0], img = new Image(); if (!file) return;
      img.onload = function () {
        var k = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); var out = c.toDataURL('image/jpeg', 0.65); URL.revokeObjectURL(img.src);
        if (out.length > 200000) return fail('That photo is too large. Choose another.', [$('rvPhoto')]); photo = out;
      };
      img.onerror = function () { fail('That file is not a readable photo.', [$('rvPhoto')]); };
      img.src = URL.createObjectURL(file);
    };
    var css = document.createElement('style');
    css.textContent = '#rvBox summary{cursor:pointer}.rv-item{padding:10px 0;border-bottom:1px solid rgba(100,116,139,.35)}.rv-item button{font-weight:700;text-decoration:underline}.rv-s,#rvStars button{color:#b45309}html[data-theme=dark] .rv-s,html[data-theme=dark] #rvStars button{color:#fbbf24!important}#rvStars{margin-top:8px;border-radius:10px}#rvStars button{font-size:30px;padding:0 5px}#rvBox label,#rvBox input[type=file]{display:block;max-width:100%;width:100%;box-sizing:border-box}#rvTip{width:100%;border-radius:12px;padding:10px;border:1px solid #94a3b8;color:#0f2a33;background:#fff}';
    document.head.appendChild(css);
    if (!window.TTSupa || !me) { $('rvSum').textContent = 'Log in online to view'; return; }
    TTSupa.session(me).then(function (s) {
      if (!s) { $('rvSum').textContent = 'Log in online to view'; return; }
      token = s.token;
      return TTSupa.rpc('is_admin', {}, token).then(function (r) { admin = r.ok && r.json === true; return load(); });
    }).catch(function (r) { $('rvSum').textContent = 'Unavailable'; fail(why(r)); });
  });
})();
