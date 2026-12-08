// Snappy Sounds spinning globe: draws a shaded, rotating Earth on each
// <canvas class="ss-globe"> using an equirectangular texture.
(function () {
  var TEX_URL = (document.currentScript && document.currentScript.dataset.texture) || 'logo/earth.jpg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start(tex) {
    var tw = tex.width, th = tex.height;
    var c = document.createElement('canvas');
    c.width = tw; c.height = th;
    var tctx = c.getContext('2d');
    tctx.drawImage(tex, 0, 0);
    var tdata = tctx.getImageData(0, 0, tw, th).data;
    var globes = Array.prototype.map.call(document.querySelectorAll('canvas.ss-globe'), setup);
    function setup(canvas) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var size = Math.max(32, Math.min(360, Math.round(canvas.clientWidth * dpr)));
      canvas.width = size; canvas.height = size;
      var ctx = canvas.getContext('2d');
      var img = ctx.createImageData(size, size);
      var n = size * size, R = size / 2;
      var lonB = new Float32Array(n), row = new Int32Array(n), shade = new Float32Array(n), alpha = new Uint8Array(n);
      var tilt = 0.32, ct = Math.cos(tilt), st = Math.sin(tilt);
      var lx = -0.5, ly = -0.55, lz = 0.67;
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) {
          var i = y * size + x;
          var nx = (x + 0.5 - R) / R, ny = (y + 0.5 - R) / R, r2 = nx * nx + ny * ny;
          var edge = (1 - Math.sqrt(r2)) * R;
          if (edge <= -0.5) continue;
          alpha[i] = Math.round(255 * Math.min(1, edge + 0.5));
          var nz = Math.sqrt(Math.max(0, 1 - r2));
          var y2 = ny * ct - nz * st, z2 = ny * st + nz * ct;
          var lat = Math.asin(Math.max(-1, Math.min(1, -y2)));
          lonB[i] = Math.atan2(nx, z2);
          row[i] = Math.min(th - 1, Math.max(0, Math.floor((0.5 - lat / Math.PI) * th))) * tw;
          var d = nx * lx + ny * ly + nz * lz;
          var spec = Math.pow(Math.max(0, d), 24) * 0.35;
          shade[i] = (0.32 + 0.95 * Math.max(0, d)) * (0.75 + 0.25 * nz) + spec;
        }
      }
      return { canvas: canvas, ctx: ctx, img: img, n: n, lonB: lonB, row: row, shade: shade, alpha: alpha };
    }
    function draw(g, rot) {
      var p = g.img.data, TWO_PI = Math.PI * 2;
      for (var i = 0; i < g.n; i++) {
        var a = g.alpha[i], k = i * 4;
        if (!a) { p[k + 3] = 0; continue; }
        var u = (g.lonB[i] + rot) / TWO_PI + 0.5;
        u -= Math.floor(u);
        var t = (g.row[i] + Math.floor(u * tw)) * 4, s = g.shade[i];
        p[k] = Math.min(255, tdata[t] * s);
        p[k + 1] = Math.min(255, tdata[t + 1] * s);
        p[k + 2] = Math.min(255, tdata[t + 2] * s);
        p[k + 3] = a;
      }
      g.ctx.putImageData(g.img, 0, 0);
      g.canvas.style.backgroundImage = 'none';
    }
    var t0 = performance.now(), last = 0, base = -0.35;
    function frame(now) {
      if (now - last > 33) {
        last = now;
        var rot = base + (now - t0) / 1000 * 0.45;
        globes.forEach(function (g) { draw(g, rot); });
      }
      requestAnimationFrame(frame);
    }
    if (reduce) globes.forEach(function (g) { draw(g, base); });
    else requestAnimationFrame(frame);
  }
  var tex = new Image();
  tex.onload = function () { try { start(tex); } catch (e) {} };
  tex.src = TEX_URL;
})();
