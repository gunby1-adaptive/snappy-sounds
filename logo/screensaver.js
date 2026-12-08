// Snappy Sounds screensaver: after a few idle minutes (or from the
// "Screensaver mode" button) the page goes black and the logo drifts
// slowly around the screen. Constant motion, a dark background and
// nothing else on screen protect displays from burn-in.
// Any key, click, touch or real mouse movement brings the site back.
(function () {
  var IDLE_MS = 2 * 60 * 1000;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '#ss-saver{position:fixed;inset:0;z-index:9999;background:#000;opacity:0;visibility:hidden;transition:opacity 1.2s ease,visibility 0s linear 1.2s;cursor:none;overflow:hidden}' +
    '#ss-saver.on{opacity:1;visibility:visible;transition:opacity 1.2s ease}' +
    '#ss-saver .ss-move{position:absolute;left:0;top:0;will-change:transform}' +
    '#ss-saver .ss-logo{position:relative;display:block;width:clamp(260px,34vw,620px);aspect-ratio:850.83/343.23;opacity:.88}' +
    '#ss-saver .ss-logo img{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#ss-saver .ss-logo canvas{position:absolute;left:16.667%;top:56.17%;width:16.596%;height:41.14%;border-radius:50%}' +
    '#ss-saver .ss-line{margin-top:18px;text-align:center;font:800 clamp(13px,1.3vw,20px)/1.2 Archivo,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#F9BC30;opacity:.8}' +
    '#ss-saver .ss-hint{margin-top:10px;text-align:center;font:600 14px Archivo,sans-serif;color:#8A8A8A;transition:opacity 1s;opacity:0}' +
    '#ss-saver.hint .ss-hint{opacity:1}';
  document.head.appendChild(css);

  var root = document.createElement('div');
  root.id = 'ss-saver';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="ss-move"><span class="ss-logo">' +
    '<img src="logo/wave.png" alt=""><img src="logo/type.png" alt="">' +
    '<canvas class="ss-globe"></canvas><img src="logo/wave-front.png" alt=""></span>' +
    '<div class="ss-line">Mobile PA &amp; Audio Services</div>' +
    '<div class="ss-hint">Move the mouse or tap to return</div></div>';
  document.body.appendChild(root);
  var mover = root.querySelector('.ss-move');

  var on = false, raf = 0, last = 0, x = 0, y = 0, vx = 0, vy = 0, jumpAt = 0, wake = null, idleTimer = 0, armedAt = 0, stoppedAt = -1e9;

  function bounds() {
    return { w: Math.max(0, innerWidth - mover.offsetWidth), h: Math.max(0, innerHeight - mover.offsetHeight) };
  }
  function place() { mover.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }
  function randomSpot() { var b = bounds(); x = Math.random() * b.w; y = Math.random() * b.h; place(); }

  function step(now) {
    if (!on) return;
    var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (reduce) {
      // No gliding for reduced-motion users: fade to a new spot every 20 s instead.
      if (now > jumpAt) {
        jumpAt = now + 20000;
        mover.style.transition = 'opacity .8s'; mover.style.opacity = '0';
        setTimeout(function () { randomSpot(); mover.style.opacity = '1'; }, 800);
      }
    } else {
      var b = bounds();
      x += vx * dt; y += vy * dt;
      if (x <= 0) { x = 0; vx = Math.abs(vx); } else if (x >= b.w) { x = b.w; vx = -Math.abs(vx); }
      if (y <= 0) { y = 0; vy = Math.abs(vy); } else if (y >= b.h) { y = b.h; vy = -Math.abs(vy); }
      place();
    }
    raf = requestAnimationFrame(step);
  }

  function start(manual) {
    if (on) return;
    on = true; armedAt = performance.now(); lastPt = null;
    randomSpot();
    var speed = Math.max(28, Math.min(innerWidth, innerHeight) / 18), ang = Math.random() * Math.PI * 2;
    vx = Math.cos(ang) * speed; vy = Math.sin(ang) * speed;
    if (Math.abs(vx) < speed * 0.35) vx = speed * 0.35 * (vx < 0 ? -1 : 1);
    if (Math.abs(vy) < speed * 0.35) vy = speed * 0.35 * (vy < 0 ? -1 : 1);
    root.classList.add('on'); root.classList.add('hint');
    setTimeout(function () { root.classList.remove('hint'); }, 4000);
    last = 0; jumpAt = 0; raf = requestAnimationFrame(step);
    if (manual) {
      if (root.requestFullscreen) root.requestFullscreen().catch(function () {});
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { wake = l; }).catch(function () {});
    }
  }
  function stop() {
    if (!on) return;
    on = false; stoppedAt = performance.now(); cancelAnimationFrame(raf);
    root.classList.remove('on');
    if (document.fullscreenElement === root && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    if (wake) { wake.release().catch(function () {}); wake = null; }
    resetIdle();
  }
  function resetIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { if (!document.hidden) start(false); }, IDLE_MS);
  }

  var lastPt = null;
  function activity(e) {
    if (on) {
      // Ignore the first moment after starting (the click that launched it) and tiny mouse jitter.
      if (performance.now() - armedAt < 800) return;
      if (e.type === 'pointermove') {
        if (!lastPt) { lastPt = [e.clientX, e.clientY]; return; }
        if (Math.abs(e.clientX - lastPt[0]) + Math.abs(e.clientY - lastPt[1]) < 12) return;
      }
      if (e.type === 'pointerdown' || e.type === 'keydown') e.preventDefault();
      lastPt = null;
      stop();
      return;
    }
    resetIdle();
  }
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (t) {
    addEventListener(t, activity, { passive: t !== 'keydown' && t !== 'pointerdown' });
  });
  document.addEventListener('fullscreenchange', function () { if (on && !document.fullscreenElement && wake) stop(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) resetIdle(); });

  document.addEventListener('click', function (e) {
    if (on || performance.now() - stoppedAt < 500) { e.preventDefault(); e.stopPropagation(); return; }
    var t = e.target.closest && e.target.closest('[data-screensaver]');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    start(true);
  }, true);

  resetIdle();
})();
