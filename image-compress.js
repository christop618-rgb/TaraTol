// Shrinks photos before they are saved (smaller files = faster uploads, less phone storage, less database space).
//   TTCompress.image(file, {targetKB}) -> Promise<File>
// Long edge at most 1600 px, JPEG, upright (phone rotation applied). It keeps lowering quality, then size, until the photo is
// under the target (default 450 KB) so uploads can never fill the free storage quickly.
// Left alone: videos, GIF/SVG (animation / vector), files that are already small, and any photo that would not get smaller.
(function () {
  'use strict';
  var MAX = 1600, SKIP_BELOW = 120 * 1024, DEFAULT_KB = 450, QUALITIES = [0.8, 0.7, 0.6, 0.5, 0.4], MIN_EDGE = 640;

  function load(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); });   // 2nd try: browsers that reject the option
    }
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); res(img); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image decode failed')); };
      img.src = url;
    });
  }
  var toBlob = function (c, q) { return new Promise(function (res) { c.toBlob(res, 'image/jpeg', q); }); };

  function image(file, opts) {
    opts = opts || {};
    var target = (opts.targetKB === 0 ? 0 : (opts.targetKB || DEFAULT_KB)) * 1024;
    if (!file || !file.type || file.type.indexOf('image/') !== 0 || /gif|svg/.test(file.type)) return Promise.resolve(file);
    return load(file).then(function (src) {
      var w = src.width, h = src.height, scale = Math.min(1, (opts.max || MAX) / Math.max(w, h));
      if (scale === 1 && file.size < SKIP_BELOW && /jpe?g/.test(file.type) && (!target || file.size <= target)) { if (src.close) src.close(); return file; }   // already small
      var c = document.createElement('canvas'), ctx = c.getContext('2d'), cw = Math.round(w * scale), ch = Math.round(h * scale), blob = null;
      function attempt(pass) {
        c.width = cw; c.height = ch; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);                  // JPEG has no transparency
        ctx.drawImage(src, 0, 0, cw, ch);
        var i = 0;
        function next() {
          return toBlob(c, QUALITIES[i]).then(function (b) {
            blob = b || blob;
            if (!b || !target || b.size <= target || ++i >= QUALITIES.length) return;                     // fits (or nothing more to try at this size)
            return next();
          });
        }
        return next().then(function () {
          if (target && blob && blob.size > target && pass < 4 && Math.max(cw, ch) * 0.8 >= MIN_EDGE) {    // still too big: make the picture smaller and try again
            cw = Math.round(cw * 0.8); ch = Math.round(ch * 0.8); return attempt(pass + 1);
          }
        });
      }
      return attempt(0).then(function () {
        if (src.close) src.close(); c.width = c.height = 0;                                                // free the canvas memory (matters on phones)
        if (!blob || (scale === 1 && blob.size >= file.size)) return file;                                // no gain: keep the original
        var name = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
        return new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
      });
    }).catch(function () { return file; });                                                               // never block an upload because of compression
  }

  window.TTCompress = { image: image };
})();
