(() => {
  const root = document.documentElement;
  if (!root.classList.contains('eyewear-enter')) return;

  const stage = document.querySelector('.walk-frame');
  const object = stage.querySelector('.eyewear-object');
  const canvas = object.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const atlas = new Image();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  let frameRequest = 0;
  let lastFrame = -1;
  let start;

  function finish() {
    cancelAnimationFrame(frameRequest);
    root.classList.remove('eyewear-enter');
    events.abort();
    canvas.width = canvas.height = 0;
    atlas.removeAttribute('src');
  }
  if (!ctx) { finish(); return; }
  window.addEventListener('pagehide', finish, {signal:events.signal});
  window.addEventListener('hashchange', finish, {signal:events.signal});
  stage.addEventListener('focusin', finish, {signal:events.signal});
  stage.addEventListener('pointerdown', finish, {signal:events.signal});
  motion.addEventListener('change', finish, {signal:events.signal});
  // Smooth the turn and hold the front view briefly before entering the lens.
  function ease(t) {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
  }
  function draw(now) {
    if (!root.classList.contains('eyewear-enter') || (!document.hidden && stage.getBoundingClientRect().bottom < 0)) {
      finish(); return;
    }
    start ??= now;
    const elapsed = now - start;
    const turn = ease((elapsed - 170) / 1730);
    const approach = ease((elapsed - 2030) / 1240);
    const reveal = ease((elapsed - 2180) / 1320);
    const frame = Math.round(44 * turn);
    if (frame !== lastFrame) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(atlas, (frame % 5) * 736, Math.floor(frame / 5) * 308, 736, 308, 0, 0, canvas.width, canvas.height);
      object.style.backgroundImage = 'none';
      lastFrame = frame;
    }
    object.style.transform = 'scale(' + (0.88 + turn * 0.12 + approach * 0.87) + ')';
    object.style.opacity = String(1 - ease((elapsed - 2240) / 980));
    stage.style.setProperty('--view-opacity', reveal);
    stage.style.setProperty('--view-light', 0.32 + 0.68 * reveal);
    stage.style.setProperty('--hud-opacity', ease((elapsed - 2950) / 550));
    if (elapsed >= 3500) finish();
    else frameRequest = requestAnimationFrame(draw);
  }
  atlas.src = 'media/eyewear-turn.webp';
  atlas.decode().then(() => {
    if (events.signal.aborted || !root.classList.contains('eyewear-enter')) return;
    frameRequest = requestAnimationFrame(draw);
  }).catch(finish);
})();
