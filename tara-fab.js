// Draggable "Tara" chat button + "Ask Tara AI" opener. Plain script (not part of bundle.js), so no rebuild needed.
//
// The button can be dragged anywhere, but when you let go it snaps to the LEFT or RIGHT edge (whichever is
// closer) and keeps the height you dropped it at. The left edge is the edge of the page content, i.e. just
// right of the navigation rail/sidebar.
// On phones (like Messenger chat heads) the Tara button, the "+" (new entry) button made by nav-early.js and an
// "Ask Tara" chat button are ONE floating bubble: drag it and everything moves as one; tap it to fan the
// two actions out, tap again (or anywhere else) to tuck them back in.
(function () {
    const KEY = 'taratol_fab_pos';          // saved as { side: 'left' | 'right', y: 0..1 }
    const EDGE = 16, TOP = (window.innerWidth < 768 ? 64 : 12), BOTTOM = 24, GAP = 12, DRAG_PX = 6;
    const PLUS = 44;                         // diameter of #newFab / #askFab (see responsive.css)
    const phone = window.matchMedia('(max-width: 639px)');

    function init() {
        const fab = document.getElementById('taraFab');
        if (!fab) return;
        const plus = document.getElementById('newFab');
        let ask = null, open = false;
        if (plus) {                           // second mini button, shown only while the bubble is fanned out
            ask = document.createElement('button');
            ask.id = 'askFab'; ask.type = 'button'; ask.className = 'new-fab bg-turquoise text-white';
            ask.title = 'Ask Tara'; ask.setAttribute('aria-label', 'Ask Tara');
            ask.innerHTML = '<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"/></svg>';
            document.body.appendChild(ask);
        }
        const chatOpen = () => { const c = document.getElementById('chatPanel'); return !!c && !c.classList.contains('hidden'); };

        let side = 'right';                  // which edge it is stuck to
        let yFrac = 1;                       // 0 = top of the allowed range, 1 = bottom (the default spot)

        const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
        const navRight = () => { const n = document.getElementById('sideNav'); return n ? n.getBoundingClientRect().right : 0; };
        const plusOn = () => !!plus && phone.matches;

        function range() {
            const w = fab.offsetWidth, h = fab.offsetHeight;
            const minY = TOP;
            const maxY = Math.max(minY, window.innerHeight - h - BOTTOM);
            return { w, h, minY, maxY };
        }
        const edgeX = (s, w) => s === 'left' ? navRight() + EDGE : window.innerWidth - w - EDGE;

        // Satellites ("+" and "Ask Tara") sit exactly behind the bubble when collapsed, and fan out above it
        // (or below it when the bubble is in the top half of the screen) when open.
        function put(left, top, forceCollapsed) {
            const w = fab.offsetWidth, h = fab.offsetHeight;
            fab.style.left = left + 'px'; fab.style.top = top + 'px';
            fab.style.right = 'auto'; fab.style.bottom = 'auto';
            if (!plus) return;
            const show = open && !forceCollapsed && plusOn();
            const dir = (top + h / 2) > window.innerHeight / 2 ? -1 : 1;     // -1 = fan upward
            const cx = left + (w - PLUS) / 2, cy = top + (h - PLUS) / 2;
            [plus, ask].forEach((el, i) => {
                if (!el) return;
                const off = show ? dir * (i + 1) * (PLUS + GAP) : 0;
                el.style.left = cx + 'px'; el.style.top = (cy + off) + 'px';
                el.style.right = 'auto'; el.style.bottom = 'auto';
                el.classList.toggle('tucked', !show);
            });
            fab.classList.toggle('fab-open', show);
        }
        function setOpen(v) { open = !!v && plusOn() && !chatOpen(); layout(); }

        // Put the button on its edge at its remembered height (also used after resize / rotate)
        function layout() {
            const r = range();
            put(edgeX(side, r.w), r.minY + yFrac * (r.maxY - r.minY));
        }

        // Restore the last spot. Old saves were { x, y } fractions of the whole screen: x decides the side.
        try {
            const p = JSON.parse(localStorage.getItem(KEY));
            if (p && typeof p.y === 'number') {
                yFrac = clamp(p.y, 0, 1);
                if (p.side === 'left' || p.side === 'right') side = p.side;
                else if (typeof p.x === 'number') side = p.x < 0.5 ? 'left' : 'right';
            }
        } catch (e) {}
        layout();

        function save() { try { localStorage.setItem(KEY, JSON.stringify({ side, y: Math.round(yFrac * 1000) / 1000 })); } catch (e) {} }

        let start = null, moved = false, suppressClick = false;

        fab.addEventListener('pointerdown', e => {
            if (e.button !== undefined && e.button !== 0) return;
            // With a mouse, stop the browser from starting a native image/link drag of whatever is under the
            // button (e.g. the featured photos), which would cancel our drag. A tap still fires "click".
            if (e.pointerType === 'mouse') e.preventDefault();
            fab.classList.remove('snap'); plus && plus.classList.remove('snap'); ask && ask.classList.remove('snap');
            const r = fab.getBoundingClientRect();
            start = { px: e.clientX, py: e.clientY, left: r.left, top: r.top, id: e.pointerId };
            moved = false;
            try { fab.setPointerCapture(e.pointerId); } catch (err) {}
        });

        fab.addEventListener('pointermove', e => {
            if (!start || e.pointerId !== start.id) return;
            const dx = e.clientX - start.px, dy = e.clientY - start.py;
            if (!moved && Math.hypot(dx, dy) < DRAG_PX) return;
            if (!moved) { moved = true; open = false; fab.classList.add('dragging'); }   // dragging collapses everything into one bubble
            const r = range();       // while dragging it moves freely over the whole screen
            put(clamp(start.left + dx, EDGE, window.innerWidth - r.w - EDGE), clamp(start.top + dy, r.minY, r.maxY), true);
            e.preventDefault();
        });

        function end(e) {
            if (!start || (e && e.pointerId !== start.id)) return;
            try { fab.releasePointerCapture(start.id); } catch (err) {}
            start = null;
            fab.classList.remove('dragging');
            if (!moved) return;
            suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);

            // Snap: nearest edge of the content area, same height
            const b = fab.getBoundingClientRect(), r = range();
            const contentLeft = navRight();
            side = (b.left + b.width / 2) < contentLeft + (window.innerWidth - contentLeft) / 2 ? 'left' : 'right';
            yFrac = r.maxY > r.minY ? clamp((b.top - r.minY) / (r.maxY - r.minY), 0, 1) : 1;
            save();
            fab.classList.add('snap'); plus && plus.classList.add('snap'); ask && ask.classList.add('snap');
            layout();
            setTimeout(() => { fab.classList.remove('snap'); plus && plus.classList.remove('snap'); ask && ask.classList.remove('snap'); }, 320);
        }
        fab.addEventListener('pointerup', end);
        fab.addEventListener('pointercancel', end);

        // A drag must not also open/close the chat
        fab.addEventListener('click', e => {
            if (suppressClick) { e.preventDefault(); e.stopImmediatePropagation(); return; }
            if (plusOn() && !chatOpen()) {          // phone: tap = fan out / tuck in (chat opens from "Ask Tara")
                e.preventDefault(); e.stopImmediatePropagation(); setOpen(!open);
            }
        }, true);
        if (ask) ask.addEventListener('click', () => { open = false; layout(); window.openTara && window.openTara(); });
        if (plus) plus.addEventListener('click', () => { open = false; });
        // Tap anywhere else to tuck the buttons back in
        document.addEventListener('pointerdown', e => {
            if (open && !e.target.closest('#taraFab, #newFab, #askFab')) setOpen(false);
        }, true);

        document.addEventListener('dragstart', e => { if (start) e.preventDefault(); }, true);

        window.addEventListener('resize', layout);
        if (phone.addEventListener) phone.addEventListener('change', () => { open = false; layout(); });
        // Keep the satellites hidden while the chat panel is open
        const cp = document.getElementById('chatPanel');
        if (cp && window.MutationObserver) new MutationObserver(() => { if (chatOpen()) { open = false; layout(); } }).observe(cp, { attributes: true, attributeFilter: ['class'] });
    }

    // "Ask Tara AI": open the chat (never closes it) and focus the box
    window.openTara = function () {
        const p = document.getElementById('chatPanel');
        if (!p) return;
        if (p.classList.contains('hidden') && typeof window.toggleChat === 'function') window.toggleChat();
        const i = document.getElementById('chatInput');
        if (i) setTimeout(() => i.focus(), 50);
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
