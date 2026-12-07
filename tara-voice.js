// TaraTol shared speaking helper (plain script, no rebuild). Used by Tara's chat (tara-ai.js), the navigation voice guide
// (nav-guide.js) and the "Hear Tara" button in Settings.
// Filipino, in this order:
//   1) a real fil/tl voice installed on the device (native, works offline);
//   2) otherwise a native Tagalog voice streamed from the online text-to-speech service (needs internet). It plays through ONE
//      shared audio element that is unlocked by the first tap/keypress, so the phone's autoplay rule no longer blocks it when
//      Tara speaks on her own (navigation directions, replies). Three web addresses are tried before giving up;
//   3) only if all of that fails: the closest installed voice (Indonesian / Malay / Spanish), then the device default, and a
//      one-time note tells the person how to install the Filipino voice (so an English voice reading Tagalog is never silent news).
// English: the device's English (Philippines) voice.
(function () {
    'use strict';
    var SS = window.speechSynthesis || null;
    var isFilVoice = function (v) { return /^(fil|tl)([-_]|$)/i.test(v.lang) || /filipino|tagalog/i.test(v.name); };
    function voices() { try { return SS ? (SS.getVoices() || []) : []; } catch (e) { return []; } }
    function filSetting() {
        try { return (JSON.parse(localStorage.getItem('taratol_set:' + (localStorage.getItem('taratol_session') || 'guest'))) || {}).voice === 'fil-PH'; } catch (e) { return false; }
    }
    function deviceVoice(fil) {
        var vs = voices();
        if (fil) return vs.find(isFilVoice) || null;
        return vs.find(function (v) { return /^en[-_]PH/i.test(v.lang); }) || vs.find(function (v) { return /^en[-_]/i.test(v.lang); }) || null;
    }
    function closestVoice() {
        var vs = voices();
        return vs.find(function (v) { return /^id[-_]/i.test(v.lang); }) || vs.find(function (v) { return /^ms[-_]/i.test(v.lang); }) || vs.find(function (v) { return /^es[-_]/i.test(v.lang); }) || null;
    }

    // ---------- one-time help note ----------
    var warned = false;
    function notice() {
        if (warned) return; warned = true;
        try {
            var d = document.createElement('div');
            d.setAttribute('role', 'status');
            d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:99;background:#063B46;color:#fff;font:600 13px/1.45 Inter,system-ui,sans-serif;padding:12px 14px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.3)';
            d.textContent = 'Walang Filipino voice na magagamit ngayon. Kumonekta sa internet, o i-install ang voice: Settings ng phone > Text-to-speech > Google > Install voice data > Filipino.';
            document.body.appendChild(d);
            setTimeout(function () { try { d.remove(); } catch (e) { /* ignore */ } }, 14000);
        } catch (e) { /* ignore */ }
    }

    // ---------- shared audio element, unlocked by the first user gesture ----------
    var AUD = null, unlocked = false, busy = false, queue = [], token = 0;
    var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
    function audio() { if (!AUD) { AUD = new Audio(); AUD.preload = 'auto'; } return AUD; }
    function unlock() {
        if (unlocked) return;
        if (busy) { unlocked = true; return; }               // real speech is already playing from this gesture
        try {
            var a = audio(); a.src = SILENT;
            var p = a.play();
            if (p && p.then) p.then(function () { unlocked = true; if (!busy) a.pause(); }).catch(function () { /* try again on the next gesture */ });
            else unlocked = true;
        } catch (e) { /* ignore */ }
    }
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });

    // the online voice takes short pieces: split at sentence ends. Tried in order; the first that plays wins.
    var ENDPOINTS = [
        function (q) { return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=tl&q=' + encodeURIComponent(q); },
        function (q) { return 'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=tl&q=' + encodeURIComponent(q); },
        function (q) { return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fil&q=' + encodeURIComponent(q); }
    ];
    function chunks(text) {
        var out = [], parts = String(text).replace(/\s*\n\s*/g, '. ').match(/[^.!?]+[.!?]*/g) || [String(text)];
        parts.forEach(function (p) {
            p = p.trim(); if (!p) return;
            while (p.length > 170) { var cut = p.lastIndexOf(' ', 170); if (cut < 40) cut = 170; out.push(p.slice(0, cut)); p = p.slice(cut).trim(); }
            if (p) out.push(p);
        });
        return out;
    }
    function deviceSpeak(text, fil, onEnd) {
        if (!SS) { onEnd && onEnd(); return; }
        try {
            var u = new SpeechSynthesisUtterance(text), v = deviceVoice(fil) || (fil ? closestVoice() : null);
            if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); } else u.lang = fil ? 'fil-PH' : 'en-PH';
            if (fil && !deviceVoice(true)) notice();           // not a native Filipino voice: say how to get one
            u.rate = 1; u.onend = u.onerror = function () { onEnd && onEnd(); };
            SS.speak(u);
        } catch (e) { onEnd && onEnd(); }
    }
    function playChunk(text, myToken, done) {
        var a = audio(), tries = ENDPOINTS.slice();
        (function attempt() {
            if (myToken !== token) return;
            var mk = tries.shift();
            if (!mk) { a.onended = a.onerror = a.onplaying = null; deviceSpeak(text, true, done); return; }   // every online address failed
            var settled = false, timer;
            var fail = function () { if (settled) return; settled = true; clearTimeout(timer); attempt(); };
            a.onended = function () { if (settled) return; settled = true; clearTimeout(timer); done(); };
            a.onerror = fail;
            a.onplaying = function () { clearTimeout(timer); };
            timer = setTimeout(fail, 8000);                    // did not start playing in time: next address
            try { a.src = mk(text); var p = a.play(); if (p && p.catch) p.catch(fail); } catch (e) { fail(); }
        })();
    }
    function next(myToken) {
        if (myToken !== token) return;
        var item = queue.shift(); if (!item) { busy = false; return; }
        busy = true;
        playChunk(item, myToken, function () { next(myToken); });
    }

    var TV = {
        // is a native Filipino voice going to be used right now, and which one
        status: function () {
            var fil = filSetting(), dv = deviceVoice(fil);
            if (!fil) return { fil: false, mode: dv ? 'device' : 'default', name: dv ? dv.name : '' };
            if (dv) return { fil: true, mode: 'device', name: dv.name };
            if (navigator.onLine === false) { var c = closestVoice(); return { fil: true, mode: 'offline', name: c ? c.name : '' }; }
            return { fil: true, mode: 'online', name: 'online Filipino voice' };
        },
        speak: function (text, urgent, waited) {
            text = String(text || '').trim(); if (!text) return;
            var fil = filSetting();
            if (urgent) TV.cancel();
            // Android Chrome often returns an EMPTY voice list on the first call and fills it a moment later. Without this wait the
            // installed Filipino voice is "not found" and the online / default (American) voice speaks instead.
            if (fil && SS && !waited && !voices().length) {
                var go = function () { if (go.done) return; go.done = true; TV.speak(text, false, true); };
                try { SS.addEventListener('voiceschanged', go, { once: true }); } catch (e) { /* ignore */ }
                setTimeout(go, 1500); return;
            }
            if (!fil || deviceVoice(true) || navigator.onLine === false) { deviceSpeak(text, fil); return; }   // English, a real device voice, or offline
            var wasIdle = !busy && !queue.length;
            queue = queue.concat(chunks(text));
            if (wasIdle) next(token);
        },
        unlock: unlock,
        voices: function () { return voices().map(function (v) { return { name: v.name, lang: v.lang, fil: isFilVoice(v) }; }); },
        cancel: function () {
            token++; queue = []; busy = false;
            if (AUD) { AUD.onended = AUD.onerror = AUD.onplaying = null; try { AUD.pause(); } catch (e) { /* ignore */ } }
            try { SS && SS.cancel(); } catch (e) { /* ignore */ }
        }
    };
    try { if (SS) { SS.getVoices(); SS.onvoiceschanged = function () { /* read fresh on every sentence */ }; } } catch (e) { /* ignore */ }
    window.TaraVoice = TV;
})();
