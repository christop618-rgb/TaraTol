// TaraTol <-> Supabase (plain script, no library). Accounts use a REAL email address (Supabase Auth) plus a unique
// username (public.profiles). Needs, in the Supabase dashboard:
//   1) the profiles table, username_available() and the handle_new_user trigger (SQL Editor, see supabase-setup.sql)
//   2) Authentication > URL Configuration: Site URL + Redirect URLs = the address the site is hosted at
// The publishable key below is public by design (access is limited by Row Level Security). NEVER put a secret key here.
(function () {
  'use strict';
  var BASE = 'https://aizdihiiruasgcppjfnw.supabase.co';
  var KEY = 'sb_publishable_u7AvHEMZkLN_sk4mlwcvlw_7-2YPYfW';
  var TIMEOUT = 8000;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var here = function (page) { return location.origin + location.pathname.replace(/[^\/]*$/, '') + page; };   // e.g. https://site/login.html

  function call(path, opts) {
    opts = opts || {};
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, TIMEOUT);
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    for (var k in (opts.headers || {})) headers[k] = opts.headers[k];
    return fetch(BASE + path, { method: opts.method || 'POST', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: ctl.signal })
      .then(function (r) {
        return r.text().then(function (txt) {
          clearTimeout(timer);
          var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* not json */ }
          return { status: r.status, ok: r.ok, json: j };
        });
      }, function (e) { clearTimeout(timer); throw e; });
  }
  var bearer = function (token) { return { Authorization: 'Bearer ' + token }; };
  var code = function (r) { return (r.json && (r.json.error_code || r.json.code || r.json.error)) || ''; };
  var text = function (r) { return (r.json && (r.json.msg || r.json.message || r.json.error_description)) || ''; };
  var nameOf = function (user) { return user && user.user_metadata && user.user_metadata.username ? String(user.user_metadata.username).toLowerCase() : ''; };

  // true = the username is free on the server. Throws when the server cannot be asked (offline, function missing).
  function available(name) {
    return call('/rest/v1/rpc/username_available', { body: { name: name } }).then(function (r) {
      if (!r.ok || typeof r.json !== 'boolean') throw new Error('username check failed (' + r.status + ')');
      return r.json;
    });
  }

  // -> { ok:true, token, id, username } | { ok:false, reason: 'invalid' | 'unconfirmed' | 'offline' | 'error' }
  // byName = true: `email` holds a USERNAME and the Edge Function "login-by-username" does the lookup on the server
  function login(email, pw, byName) {
    var req = byName ? call('/functions/v1/login-by-username', { body: { username: email, password: pw } })
                     : call('/auth/v1/token?grant_type=password', { body: { email: email, password: pw } });
    return req.then(function (r) {
      if (r.ok && r.json && r.json.access_token) {
        var res = { ok: true, token: r.json.access_token, refresh: r.json.refresh_token, expires: r.json.expires_at || (Math.floor(Date.now() / 1000) + (r.json.expires_in || 3600)), id: r.json.user && r.json.user.id, username: nameOf(r.json.user) };
        // in parallel: the member number + join date, "I was here" (last activity), and the person's own deletion request.
        // Each one is skipped quietly if the matching part of supabase-setup.sql has not been run yet.
        var soft = function (p) { return p.catch(function () { return null; }); };
        return Promise.all([
          soft(call('/rest/v1/profiles?id=eq.' + encodeURIComponent(res.id) + '&select=member_no,created_at', { method: 'GET', headers: bearer(res.token) })),
          soft(call('/rest/v1/rpc/touch_profile', { headers: bearer(res.token), body: {} })),
          soft(call('/rest/v1/rpc/my_deletion_request', { headers: bearer(res.token), body: {} }))
        ]).then(function (x) {
          var p = x[0], d = x[2];
          if (p && p.ok && p.json && p.json[0]) { res.memberNo = p.json[0].member_no; res.joined = p.json[0].created_at; }
          if (d && d.ok) res.del = d.json ? { status: d.json.status, scheduled_for: d.json.scheduled_for, requested_at: d.json.requested_at } : null;   // null = no request
          return res;
        });
      }
      var c = code(r);
      if (byName && (r.status === 404 || c === 'NOT_FOUND')) return { ok: false, reason: 'nofunction' };   // the function is not deployed yet
      if (c === 'email_not_confirmed') return { ok: false, reason: 'unconfirmed' };
      if (r.status === 400 || c === 'invalid_credentials') return { ok: false, reason: 'invalid' };
      return { ok: false, reason: 'error' };
    }, function () { return { ok: false, reason: 'offline' }; });
  }

  // -> { ok:true, session:bool } | { ok:false, reason: 'taken' | 'email-taken' | 'offline' | 'error', msg }
  //    session:false = "Confirm email" is on, so a link was emailed and the person must click it before logging in.
  function signup(name, email, pw) {
    return available(name).then(function (free) {
      if (!free) return { ok: false, reason: 'taken' };
      return call('/auth/v1/signup?redirect_to=' + encodeURIComponent(here('login.html')), { body: { email: email, password: pw, data: { username: name } } }).then(function (r) {
        var c = code(r), msg = text(r);
        if (!r.ok) {
          if (c === 'user_already_exists' || /already registered/i.test(msg)) return { ok: false, reason: 'email-taken' };
          if (/database error/i.test(msg)) return { ok: false, reason: 'taken' };          // the unique-username trigger refused it
          return { ok: false, reason: 'error', msg: msg };
        }
        var u = (r.json && r.json.user) || r.json || {};
        // an email that already has an account looks exactly like a new sign-up on purpose (nobody can use this form to find out who has an account)
        return { ok: true, session: !!(r.json && r.json.access_token) };
      });
    }).catch(function () { return { ok: false, reason: 'offline' }; });
  }

  function resend(email) {
    return call('/auth/v1/resend', { body: { type: 'signup', email: email, options: { emailRedirectTo: here('login.html') } } }).then(function (r) { return r.ok; }, function () { return false; });
  }

  // Emails a password-reset link that opens recover.html (always answers "sent" so nobody can probe which emails exist).
  function recover(email) {
    return call('/auth/v1/recover?redirect_to=' + encodeURIComponent(here('recover.html')), { body: { email: email } }).then(function (r) { return r.ok || r.status === 429 ? (r.status === 429 ? 'wait' : 'sent') : 'error'; }, function () { return 'offline'; });
  }

  // The tokens Supabase puts after "#" when someone clicks a link in an email.
  function fromHash() {
    var h = (location.hash || '').replace(/^#/, ''), o = {};
    h.split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) o[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' ')); });
    return o;
  }
  function user(token) {
    return call('/auth/v1/user', { method: 'GET', headers: bearer(token) }).then(function (r) { return r.ok && r.json ? { id: r.json.id, email: r.json.email, username: nameOf(r.json) } : null; }, function () { return null; });
  }
  function updatePassword(token, pw) {
    return call('/auth/v1/user', { method: 'PUT', headers: bearer(token), body: { password: pw } }).then(function (r) { return r.ok ? { ok: true } : { ok: false, msg: text(r), same: code(r) === 'same_password' }; }, function () { return { ok: false, msg: 'offline' }; });
  }
  // After the password was changed on this device, change it on the server too (needs the old password to sign in).
  function changePassword(email, oldPw, newPw) {
    return login(email, oldPw).then(function (r) { return r.ok ? updatePassword(r.token, newPw).then(function (u) { return u.ok; }) : false; }).catch(function () { return false; });
  }

  // ----- keeping a person signed in to the server (for syncing diary, photos and settings) -----
  // After an online log-in the tokens are kept on this device under taratol_sb:<username> (removed on log out / account deletion).
  var SKEY = function (name) { return 'taratol_sb:' + name; };
  function saveSession(name, r) { try { if (name && r && r.refresh) localStorage.setItem(SKEY(name), JSON.stringify({ at: r.token, rt: r.refresh, exp: r.expires, uid: r.id })); } catch (e) { /* private mode */ } }
  function clearSession(name) { try { localStorage.removeItem(SKEY(name)); } catch (e) { /* ignore */ } }
  function readSession(name) { try { return JSON.parse(localStorage.getItem(SKEY(name)) || 'null'); } catch (e) { return null; } }
  var fresh = function (s) { return !!(s && s.at && s.exp && s.exp * 1000 > Date.now() + 60000); };
  function refreshSession(name, s) {
    return call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.rt } }).then(function (r) {
      if (r.ok && r.json && r.json.access_token) {
        var n = { at: r.json.access_token, rt: r.json.refresh_token || s.rt, exp: r.json.expires_at || (Math.floor(Date.now() / 1000) + (r.json.expires_in || 3600)), uid: (r.json.user && r.json.user.id) || s.uid };
        try { localStorage.setItem(SKEY(name), JSON.stringify(n)); } catch (e) { /* ignore */ }
        return { token: n.at, uid: n.uid };
      }
      if (r.status === 400 || r.status === 401) clearSession(name);        // the refresh token is no longer valid: the person must log in again
      return null;
    }, function () { return null; });                                        // offline: try again later
  }
  // -> { token, uid } with a valid access token (refreshed when it is about to expire), or null when the person must log in online again.
  function session(name) {
    var s = readSession(name); if (!s || !s.rt) return Promise.resolve(null);
    if (fresh(s)) return Promise.resolve({ token: s.at, uid: s.uid });
    var run = function () { var s2 = readSession(name); return fresh(s2) ? { token: s2.at, uid: s2.uid } : (s2 && s2.rt ? refreshSession(name, s2) : null); };   // one tab refreshes, the others reuse it
    return (navigator.locks && navigator.locks.request) ? navigator.locks.request('taratol-sb-' + name, run) : Promise.resolve(run());
  }
  // Plain fetch to the project (for files in Storage). Timeout covers the wait for the answer, not the file transfer.
  function raw(path, opts) {
    opts = opts || {};
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, opts.timeout || 30000);
    var headers = { apikey: KEY }; if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
    for (var k in (opts.headers || {})) headers[k] = opts.headers[k];
    return fetch(BASE + path, { method: opts.method || 'GET', headers: headers, body: opts.body, signal: ctl.signal }).then(function (r) { clearTimeout(timer); return r; }, function (e) { clearTimeout(timer); throw e; });
  }
  // Is the database awake? (used by the admin dashboard's remote and its keep-awake timer)
  function ping() {
    var t = Date.now();
    return call('/rest/v1/rpc/username_available', { body: { name: 'ping' } }).then(function (r) { return { ok: r.ok, status: r.status, ms: Date.now() - t }; }, function (e) { return { ok: false, status: 0, ms: Date.now() - t, error: String((e && e.message) || e) }; });
  }

  // Any database function, called with a signed-in person's token.
  function rpc(name, args, token) { return call('/rest/v1/rpc/' + name, { headers: token ? bearer(token) : {}, body: args || {} }); }

  // Ask for the account to be deleted (an admin approves it), or take the request back. Both need the password.
  // -> { ok:true, del:{status,scheduled_for}|null } | { ok:false, reason: 'invalid' | 'unconfirmed' | 'offline' | 'error' }
  function requestDeletion(email, pw, reason) {
    return login(email, pw).then(function (r) {
      if (!r.ok) return r;
      return rpc('request_account_deletion', { reason: reason || null }, r.token).then(function (x) {
        return x.ok && x.json ? { ok: true, del: { status: x.json.status, scheduled_for: x.json.scheduled_for } } : { ok: false, reason: 'error' };
      });
    });
  }
  function cancelDeletion(email, pw) {
    return login(email, pw).then(function (r) {
      if (!r.ok) return r;
      return rpc('cancel_deletion_request', {}, r.token).then(function (x) { return x.ok ? { ok: true, del: null } : { ok: false, reason: 'error' }; });
    });
  }

  window.TTSupa = { url: function (p) { return BASE + p; }, saveSession: saveSession, clearSession: clearSession, session: session, raw: raw, ping: ping, ref: BASE.replace(/^https:\/\/|\.supabase\.co.*$/g, ''), rpc: rpc, requestDeletion: requestDeletion, cancelDeletion: cancelDeletion, available: available, login: login, loginByUsername: function (name, pw) { return login(name, pw, true); }, signup: signup, resend: resend, recover: recover, fromHash: fromHash, user: user, updatePassword: updatePassword, changePassword: changePassword, validEmail: function (e) { return EMAIL_RE.test(String(e || '').trim()); } };
  if (window.TTAuth) window.TTAuth.remoteUsernameTaken = function (name) { return available(name).then(function (free) { return !free; }); };   // used by the live username check
})();
