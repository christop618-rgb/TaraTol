// Tourism Passport, "+ Tag spot" in Feed, and the Local Guide
(function () {
  var $ = function (i) { return document.getElementById(i); };
  var me = localStorage.getItem('taratol_session') || '';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var el = function (tag, html) { var e = document.createElement(tag); e.innerHTML = html; return e; };
  function km(a, b, c, d) { var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); }
  var card = 'bg-cardSurface ex-card';

  var PPCSS = "#pp .stage{width:min(100%,380px);height:300px;margin:8px 0 8px;perspective:1400px}#pp .book{position:relative;width:100%;height:100%;transform-style:preserve-3d;transform:translateX(-25%) scale(1);transition:transform .9s cubic-bezier(.4,.1,.2,1)}#pp .stage{display:flex}#pp .open .book{transform:none}#pp .half,#pp .leaf{position:absolute;top:0;width:50%;height:100%}#pp .L{left:0}#pp .R,#pp .leaf{left:50%}#pp .book>.L{opacity:0;transition:opacity .2s .45s}#pp .open>.book>.L{opacity:1}#pp .pg{position:absolute;inset:0;background:#f8f0dc radial-gradient(#0e5f6820 1px,transparent 1.5px) 0 0/9px 9px;display:flex;flex-direction:column;align-items:center;justify-content:space-around;padding:8px 4px 22px;font-family:Georgia,serif;color:#6f6348}#pp .pg.l{border-radius:10px 0 0 10px;box-shadow:inset -22px 0 22px -16px #0008}#pp .pg.r{border-radius:0 10px 10px 0;box-shadow:inset 22px 0 22px -16px #0008}#pp .pg h4{font-size:11px;letter-spacing:4px}#pp .pg em{position:absolute;bottom:7px;font-size:12px}#pp .ink,#pp .slot{width:88%;height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:10px}#pp .slot{border:1.5px dashed #a39574;border-radius:14px}#pp .slot b{font-size:14px}#pp .ink{border:4px double;border-radius:50%;transform:rotate(var(--r))}#pp .ink b{font-size:17px}#pp .new{animation:ppStamp .7s cubic-bezier(.3,1.6,.5,1)}@keyframes ppStamp{0%{transform:scale(2.6) rotate(-35deg);opacity:0}60%{transform:scale(.9) rotate(var(--r));opacity:1}100%{transform:scale(1) rotate(var(--r))}}#pp .leaf{transform-style:preserve-3d;transform-origin:left center;transition:transform .9s cubic-bezier(.45,.05,.25,1);z-index:3}#pp .face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}#pp .back{transform:rotateY(180deg)}#pp .face:after{content:\"\";position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;border-radius:10px}#pp .turning .face:after{animation:ppShade .9s}@keyframes ppShade{50%{opacity:.28}}#pp .cover{cursor:pointer;border-radius:4px 16px 16px 4px;background:linear-gradient(90deg,#021b22 0 12px,#0b4f5c 13px,#063b46 20px);box-shadow:6px 8px 0 -1px #d8cba8,0 18px 30px #0008;padding:10px 10px 10px 22px}#pp .stitch{height:100%;border:1px dashed #e8c76699;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:space-around;color:#e8c766;font:11px Georgia,serif;letter-spacing:2px;text-align:center}#pp .stitch big{font-size:18px;letter-spacing:3px;font-weight:700}#pp .star{width:60px;height:60px;border:3px double;border-radius:50%;font-size:32px;display:flex;align-items:center;justify-content:center}#pp .inside{border-radius:10px 0 0 10px;background:#063b46}#pp .bar{position:relative;z-index:9;display:flex;gap:10px;width:min(100%,380px)}#pp button{flex:1;padding:13px 6px;border:0;border-radius:14px;font-weight:700;font-size:14px;background:#38C5C8;color:#063b46}#pp{display:flex;flex-direction:column;align-items:center;flex-shrink:0;margin-bottom:22px}#pp .pg{color:#6f6348!important}#pp .pg :is(h4,em,.slot,.slot b){color:#6f6348!important}#pp .ink b{color:inherit!important}#pp .stitch,#pp .stitch *{color:#e8c766!important}#pp .stage{display:flex;max-width:380px}#pp .book{flex-shrink:0}#pp .bar{position:relative;z-index:9;display:flex;gap:8px;width:100%;max-width:380px}#pp .bar button{flex:1;padding:12px 4px;border:0;border-radius:14px;font-weight:700;background:#38C5C8;color:#063b46}#pp .pg,#pp .pg *{text-shadow:none}@media(prefers-reduced-motion:reduce){#pp *{transition-duration:.01s!important;animation:none!important}}";
  function passport(spots) {
    var KEY = 'taratol_passport:' + me, DK = 'taratol_passport_dates:' + me, list = $('achievementsList');
    var read = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
    const T = spots.map(s => s.town).filter((t, i, a) => a.indexOf(t) === i).sort(), C = ['#8b1e3f', '#1d4e89', '#0e5f68'], G = {};
    const dates = read(DK, {}); read(KEY, []).forEach(t => { G[t] = esc(dates[t] || ''); });
    const last = Math.max(0, Math.ceil(T.length / 6) - 1);
    var box = el('section', '<div class="stage"><div class="book"><div class="half L"></div><div class="half R"></div></div></div><div class="bar"><button type="button" data-p="prev">‹ Back</button><button type="button" id="exCheck">Check in here</button><button type="button" data-p="next">Open ›</button></div>');
    box.id = 'pp'; box.setAttribute('data-no-result', ''); list.parentElement.prepend(box);
    // the floating Tara button steps aside whenever it would cover the passport controls
    var dodge = function () {
      var tara = [].find.call(document.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'Tara'; }); if (!tara) return;
      var a = box.querySelector('.bar').getBoundingClientRect(), t = tara.getBoundingClientRect();
      tara.style.visibility = t.top < a.bottom + 6 && t.bottom > a.top - 6 && t.left < a.right && t.right > a.left ? 'hidden' : '';
    };
    document.addEventListener('scroll', dodge, true); addEventListener('resize', dodge); setInterval(dodge, 700);
    const q = s => box.querySelector(s), $$ = i => ({ L: q('.book>.L'), R: q('.book>.R'), book: q('.book'), stage: q('.stage'), next: q('[data-p=next]') })[i];
    let spread = -1, busy = false, fresh = '';
    const page=(n,side)=>`<div class="pg ${side}"><h4>STAMPS</h4>${T.slice(n*3,n*3+3).map((t,i)=>G[t]!==undefined?`<div class="ink ${fresh===t?'new':''}" style="--r:${[-10,7,-5][i]}deg;color:${C[(n+i)%3]} !important">★ VISITED ★<b>${t}</b>${G[t]}</div>`:`<div class="slot"><b>${t}</b>Awaiting stamp</div>`).join('')}<em>${n+1}</em></div>`;
const cover=`<div class="face cover"><div class="stitch">TOURISM<div class="star">★</div><big>PASSPORT</big>TARATOL</div></div>`;
function draw(){$$('L').innerHTML=spread<0?'':page(spread*2,'l');$$('R').innerHTML=spread<0?'':page(spread*2+1,'r');$$('next').textContent=spread<0?'Open ›':'Turn ›'}
function leaf(front,back,from,to,done){busy=true;const e=document.createElement('div');e.className='leaf';e.innerHTML=front+back;e.style.transform=`rotateY(${from}deg)`;$$('book').appendChild(e);e.offsetWidth;e.classList.add('turning');e.style.transform=`rotateY(${to}deg)`;setTimeout(()=>{done();e.remove();busy=false},930)}
const face=(h,c='')=>`<div class="face ${c}">${h}</div>`;
function go(d){if(busy)return;const n=spread+d;if(n<-1||n>last)return;fresh='';
 if(spread<0){$$('stage').classList.add('open');spread=0;$$('R').innerHTML=page(1,'r');$$('L').innerHTML='';leaf(cover,face(page(0,'l'),'back'),0,-180,draw)}
 else if(n<0){$$('stage').classList.remove('open');$$('L').innerHTML='';leaf(cover,face(page(0,'l'),'back'),-180,0,()=>{spread=-1;closed()})}
 else if(d>0){$$('R').innerHTML=page(n*2+1,'r');leaf(face(page(spread*2+1,'r')),face(page(n*2,'l'),'back'),0,-180,()=>{spread=n;draw()})}
 else{$$('L').innerHTML=page(n*2,'l');leaf(face(page(n*2+1,'r')),face(page(spread*2,'l'),'back'),-180,0,()=>{spread=n;draw()})}}
function closed(){draw();$$('R').innerHTML=cover;$$('R').firstChild.onclick=()=>go(1)}

    q('[data-p=next]').onclick = () => go(1); q('[data-p=prev]').onclick = () => go(-1);
    let sx = null; $$('stage').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); $$('stage').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1); });
    q('#exCheck').onclick = function () {
      var btn = q('#exCheck'), done = function () { btn.disabled = false; btn.textContent = 'Check in here'; };
      var fail = function (m) { done(); TTErr([btn], 'Not stamped', m); };
      if (!navigator.geolocation) return fail('This browser cannot share your location.');
      btn.disabled = true; btn.textContent = 'Checking…';
      navigator.geolocation.getCurrentPosition(function (p) {
        var best = null, bd = 1e9;
        spots.forEach(function (s) { var d = km(p.coords.latitude, p.coords.longitude, +(s.lat != null ? s.lat : s.townLat), +(s.lon != null ? s.lon : s.townLon)); if (d < bd) { bd = d; best = s; } });
        if (!best || bd > 2 || p.coords.accuracy > 1000) return fail('Move within 2 km of a listed spot, with a clear location signal.');
        var t = best.town, a = read(KEY, []);
        if (G[t] !== undefined) { done(); window.TTOk&&TTOk('Already stamped', t + ' is already in your passport.'); return; }
        a.push(t); dates[t] = new Date().toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
        localStorage.setItem(KEY, JSON.stringify(a)); localStorage.setItem(DK, JSON.stringify(dates)); G[t] = esc(dates[t]); done(); window.TTOk&&TTOk('New stamp', t + ' was added to your passport.');
        var target = Math.floor(T.indexOf(t) / 6);
        if (busy) return;
        if (spread < 0) $$('stage').classList.add('open');
        spread = target; fresh = t; draw();
      }, function () { fail('Allow location access, then try again.'); }, { enableHighAccuracy: true, timeout: 15000 });
    };
    closed();
    document.head.appendChild(el('style', PPCSS + '#pp .bar{order:-1}#pp .cover{box-shadow:6px 0 0 -1px #d8cba8,0 0 22px #0007!important}#pp{margin-bottom:14px!important}#pp .stage{height:clamp(190px,calc(100dvh - 440px),270px)!important}#pp .pg{padding:5px 3px 18px!important}#pp .pg h4{font-size:9px}#pp .pg em{bottom:4px;font-size:10px}#pp .ink,#pp .slot{height:26%!important;font-size:8px!important;line-height:1.25}#pp .ink b,#pp .slot b{font-size:12px!important}#pp .ink{width:82%}#pp .star{width:42px;height:42px;font-size:22px}#pp .stitch{font-size:9px}#pp .stitch big{font-size:15px}'));
  }

  function feed(spots) {
    var place = $('nfPlace'), post = $('nfPost');
    var dl = el('datalist', spots.map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join('')); dl.id = 'exSpots'; document.body.appendChild(dl);
    if (window.TTAllPlaces) window.TTAllPlaces.watch(function (l) { dl.innerHTML = l.map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join(''); });   // every place, not only the tourist spots
    place.setAttribute('list', 'exSpots'); place.placeholder = 'Tag a spot (optional)'; place.setAttribute('aria-label', 'Tag a spot (optional)');
    function link() {
      [].forEach.call(document.querySelectorAll('.nf-who span'), function (sp) {
        if (sp.querySelector('a')) return;
        var s = spots.find(function (x) { return sp.textContent.trim().endsWith(x.name); }); if (!s) return;
        var last = sp.lastChild, a = el('a', esc(s.name)); a.href = 'detail.html#spot=' + encodeURIComponent(s.name) + '&town=' + encodeURIComponent(s.town); a.style.textDecoration = 'underline';
        if (last && last.nodeType === 3) last.replaceWith(a);
      });
    }
    new MutationObserver(link).observe($('nfFeed'), { childList: true, subtree: true }); link();
  }

  function destination() {
    var spot = new URLSearchParams(location.hash.slice(1)).get('spot');
    if (!spot || !window.TTSupa) return;
    TTSupa.session(me).then(function (s) {
      if (!s) return;
      return TTSupa.raw('/rest/v1/feed_posts?select=author,body&order=created_at.desc&limit=5&place=eq.' + encodeURIComponent(spot), { token: s.token }).then(function (r) {
        if (!r.ok) return; return r.json().then(function (rows) {
          if (!rows || !rows.length) return;
          var d = el('details', '<summary><b>Traveler posts</b> (' + rows.length + ' latest)</summary>' + rows.map(function (p) { return '<p><b>' + esc(p.author) + '</b> ' + esc(p.body) + '</p>'; }).join(''));
          d.className = 'dp-c bg-cardSurface'; $('dRow').after(d);
        });
      });
    }).catch(function () { /* posts are optional */ });
  }

  function guide() {
    var box = $('lgList'), token = '', admin = false, rows = [], editing = 0;
    var KINDS = { festival: 'Festivals', food: 'Food and pasalubong', hotline: 'Emergency hotlines' };
    function paint() {
      var lc = function (v) { return String(v || '').trim().toLowerCase(); };
      var built = (window.TT_GUIDE_BUILTIN || []).filter(function (b) { return !rows.some(function (r) { return r.kind === b.kind && lc(r.title) === lc(b.title) && lc(r.town) === lc(b.town); }); });   // an admin entry with the same name replaces the built-in one
      var rank = function (t) { return t === 'Province-wide' ? '' : lc(t); };
      box.innerHTML = Object.keys(KINDS).map(function (k) {
        var l = rows.filter(function (x) { return x.kind === k; }).concat(built.filter(function (x) { return x.kind === k; }));
        l.sort(function (a, b) { return rank(a.town) < rank(b.town) ? -1 : rank(a.town) > rank(b.town) ? 1 : (a.id ? 1 : 0) - (b.id ? 1 : 0); });   // province-wide first, then by town
        return '<h2 class="font-serif text-lg font-bold ex-h">' + KINDS[k] + '</h2>' + (l.map(function (x) {
          var calls = (x.phones || []).map(function (p) { return '<a class="ex-btn" href="tel:' + String(p.num).replace(/[^\d+]/g, '') + '">Call ' + esc(p.label) + '</a>'; }).join('');
          var tel = String(x.phone || '').replace(/[^\d+]/g, '');
          if (tel) calls += '<a class="ex-btn" href="tel:' + tel + '">Call ' + esc(x.phone) + '</a>';
          return '<div class="' + card + '"><b>' + esc(x.title) + '</b><p class="text-xs">' + esc(x.town) + (x.detail ? ' · ' + esc(x.detail) : '') + '</p>' + calls + (admin && x.id ? '<button type="button" class="ex-del" data-edit="' + (+x.id) + '">Edit</button> <button type="button" class="ex-del" data-no-result data-del="' + (+x.id) + '">Delete</button>' : '') + '</div>';
        }).join('') || '<div class="' + card + '">Not yet added</div>');
      }).join('') + '<p class="text-xs ex-h" style="font-weight:400;margin:6px 0 16px">Built-in hotline numbers come from the Provincial Government of Camarines Norte (camsnorte.com, 2024). Numbers can change, so confirm them when you can. Festival dates can shift from year to year.</p>';
    }
    function load() { return TTSupa.raw('/rest/v1/local_guide?select=*&order=town', token ? { token: token } : {}).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (j) { rows = j || []; paint(); }); }
    function fail(r) { paint(); TTErr([], 'Local Guide', r && r.status === 404 ? 'Run the Local Guide SQL in Supabase first.' : 'Could not complete that. Check your connection and try again.'); }
    function send(path, method, body) { return TTSupa.raw(path, { method: method, token: token, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(function (r) { if (!r.ok) throw r; return load(); }); }
    paint();
    function adminTok() { try { var r = JSON.parse(localStorage.getItem('taratol_admin_auth') || sessionStorage.getItem('taratol_admin_auth') || 'null'); return r && r.exp * 1000 > Date.now() + 5000 ? r.at : ''; } catch (e) { return ''; } }   // the admin sign-in made on admin.html
    TTSupa.session(me).then(function (s) {
      token = (s && s.token) || adminTok(); if (!token) return;
      return TTSupa.rpc('is_admin', {}, token).then(function (r) { admin = r.ok && r.json === true; $('lgForm').hidden = !admin; });
    }).then(load).catch(fail);
    $('lgForm').onsubmit = function (e) { e.preventDefault(); send('/rest/v1/local_guide' + (editing ? '?id=eq.' + editing : ''), editing ? 'PATCH' : 'POST', { kind: $('lgKind').value, town: $('lgTown').value.trim(), title: $('lgTitle').value.trim(), detail: $('lgDetail').value.trim(), phone: $('lgPhone').value.trim() }).then(function () { window.TTOk&&TTOk(editing ? 'Changes saved' : 'Entry added', 'The Local Guide was updated.'); $('lgForm').reset(); editing = 0; $('lgForm').querySelector('.ex-btn').textContent = 'Add'; }).catch(fail); };
    box.onclick = function (e) { var x = rows.find(function (r) { return String(r.id) === e.target.dataset.edit; });
      if (x) { editing = +x.id; $('lgKind').value = x.kind; ['town', 'title', 'detail', 'phone'].forEach(function (k) { $('lg' + k[0].toUpperCase() + k.slice(1)).value = x[k] || ''; }); $('lgForm').querySelector('.ex-btn').textContent = 'Save changes'; window.TTOk&&TTOk('Editing entry', 'Change the fields, then tap Save changes.'); return $('lgForm').scrollIntoView(); }
      var id = e.target.dataset.del; if (id && confirm('Delete this entry?')) send('/rest/v1/local_guide?id=eq.' + (+id), 'DELETE').then(function () { window.TTOk&&TTOk('Entry deleted', 'The Local Guide was updated.'); }).catch(fail); };
  }

  var css = el('style', '#lgForm[hidden]{display:none}.ex-card{display:block;padding:14px;border-radius:18px;color:#1e293b;margin-bottom:10px;flex-shrink:0}html[data-theme=dark] .ex-card{color:#e8f4f5}.ex-card summary{cursor:pointer}.ex-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.ex-grid .on{font-weight:700}.ex-btn{display:block;width:100%;text-align:center;margin-top:8px;padding:11px;border-radius:14px;font-weight:700;background:#0e5f68;color:#fff}.ex-del{margin-top:8px;font-weight:700;text-decoration:underline}.ex-h{color:#fff}html[data-theme=light][data-style=solid] .ex-h{color:#0f2a33}#lgForm input,#lgForm select{width:100%;margin-top:8px;padding:10px;border-radius:12px;border:1px solid #94a3b8;color:#0f2a33;background:#fff}');
  document.head.appendChild(css);
  addEventListener('load', function () {
    if ($('lgList')) guide();
    if ($('dRow')) destination();
    if (window.TTSpots && ($('achievementsList') || $('nfPlace'))) window.TTSpots().then($('nfPlace') ? feed : passport);
    var trip = /trip\.html/.test(location.pathname) && $('tpList');
    if (trip) trip.before(Object.assign(el('a', 'Open Local Guide'), { href: 'guide.html', className: 'ex-btn' }));
  });
})();
