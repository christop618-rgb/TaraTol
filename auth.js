// Shared helpers for login.html and recover.html. Demo accounts live only in this browser (localStorage).
(function () {
  const K = { users: 'taratol_users', last: 'taratol_last_user', session: 'taratol_session', remember: 'taratol_remember_user', tries: 'taratol_recover_tries' };
  const QUESTIONS = [
    'What was the name of your first pet?',
    'In what town were you born?',
    "What is your mother's maiden name?",
    'What was the name of your first school?',
    'What is your favorite place in Camarines Norte?'
  ];
  // Names nobody can sign up with on the site: the built-in admin account is created by the admin page only.
  const RESERVED = ['taratol.admin', 'admin', 'administrator'];
  const users = () => { try { return JSON.parse(localStorage.getItem(K.users)) || {}; } catch { return {}; } };
  const saveUsers = u => localStorage.setItem(K.users, JSON.stringify(u));
  const norm = s => String(s || '').trim().toLowerCase();
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const newSalt = () => 'p2$' + hex(crypto.getRandomValues(new Uint8Array(16)));
  async function hashPw(pw, salt) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Open this page over https or localhost to sign in.');
    const enc = new TextEncoder();
    if (String(salt).startsWith('p2$')) {
      const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210000 }, key, 256));
    }
    return hex(await crypto.subtle.digest('SHA-256', enc.encode(salt + pw)));
  }
  // Recovery answers are compared ignoring case and extra spaces
  const hashAnswer = (a, salt) => hashPw(norm(a).replace(/\s+/g, ' '), salt);
  // Shared lock-out for admin accounts: 5 wrong tries in a row lock that name for 5 minutes (admin page, public log-in page, recovery).
  const TRIES = 'taratol_admin_tries', MAX_TRIES = 5, LOCK_MS = 5 * 60 * 1000;
  const triesAll = () => { try { return JSON.parse(localStorage.getItem(TRIES)) || {}; } catch { return {}; } };
  const lock = {
    max: MAX_TRIES,
    left(key) { const r = triesAll()[key]; return r && r.until > Date.now() ? r.until - Date.now() : 0; },
    fail(key) { const t = triesAll(), r = t[key] || { n: 0, until: 0 }; r.n += 1; if (r.n >= MAX_TRIES) { r.n = 0; r.until = Date.now() + LOCK_MS; } t[key] = r; localStorage.setItem(TRIES, JSON.stringify(t)); return { locked: r.until > Date.now(), remaining: MAX_TRIES - r.n }; },
    clear(key) { const t = triesAll(); delete t[key]; localStorage.setItem(TRIES, JSON.stringify(t)); },
    msg(ms) { return 'Too many wrong tries. Try again in ' + Math.max(1, Math.ceil(ms / 60000)) + ' min.'; }
  };
  window.TTAuth = { K, QUESTIONS, RESERVED, users, saveUsers, norm, newSalt, hashPw, hashAnswer, lock };
})();
