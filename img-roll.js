// Login / profile brand panel: the three photos take turns in the left, centre and right slots (they roll left to right).
// Plain script, no rebuild needed. Standing still when the person prefers reduced motion or the tab is hidden.
(function () {
  'use strict';
  var box = document.getElementById('imgRoll'); if (!box) return;
  var css = document.createElement('style');
  css.textContent = '#imgRoll .roll-img{position:absolute;object-fit:cover;box-shadow:0 18px 40px rgba(0,0,0,.35);will-change:left,top,width,height,transform;' +
    'transition:left .9s cubic-bezier(.65,0,.35,1),top .9s cubic-bezier(.65,0,.35,1),width .9s cubic-bezier(.65,0,.35,1),height .9s cubic-bezier(.65,0,.35,1),transform .9s cubic-bezier(.65,0,.35,1),opacity .9s ease,border-radius .9s ease}' +
    '#imgRoll .roll-img[data-slot="0"]{left:0;top:40px;width:128px;height:176px;transform:rotate(-6deg);opacity:.9;z-index:1;border-radius:16px}' +
    '#imgRoll .roll-img[data-slot="1"]{left:90px;top:0;width:160px;height:224px;transform:rotate(0);opacity:1;z-index:3;border-radius:24px;box-shadow:0 24px 50px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.12)}' +
    '#imgRoll .roll-img[data-slot="2"]{left:212px;top:32px;width:128px;height:176px;transform:rotate(6deg);opacity:.9;z-index:2;border-radius:16px}' +
    '@media (prefers-reduced-motion:reduce){#imgRoll .roll-img{transition:none}}';
  document.head.appendChild(css);
  var imgs = Array.prototype.slice.call(box.querySelectorAll('.roll-img'));
  var step = 0;
  function place() { imgs.forEach(function (im, i) { im.setAttribute('data-slot', String((i + step) % imgs.length)); }); }
  place();
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  setInterval(function () { if (!document.hidden) { step++; place(); } }, 3200);
})();
