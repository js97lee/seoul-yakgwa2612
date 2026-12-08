(() => {
  const section = document.querySelector('#creators');
  const viewport = section.querySelector('.reel-window');
  const track = section.querySelector('.reel-track');
  const firstSet = track.firstElementChild;
  const setTemplate = firstSet.cloneNode(true);
  const viewer = section.querySelector('#creator-view');
  const player = viewer.querySelector('video');
  const closeButton = viewer.querySelector('button');
  const motionButton = section.querySelector('#reel-motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visibleCards = new Set();
  const autoPixelsPerSecond = 96;
  let auto = !reduced.matches;
  let onScreen = false;
  let activeCard = null;
  let returnFocus = null;
  let cycle = 0;
  let hover = false;
  let drag = null;
  let frame = 0;
  let lastFrame = 0;
  let remainder = 0;
  let holdUntil = 0;
  let suppressClick = false;

  function preview(card, play) {
    const video = card.querySelector('.creator-preview');
    if (!play || document.hidden || activeCard || reduced.matches) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = 'media/creators/' + card.dataset.clip + '-preview.mp4';
    video.muted = true;
    video.play().catch(() => {});
  }

  function stopFullVideo(focus = false) {
    if (!activeCard) return;
    player.pause();
    player.removeAttribute('src');
    player.load();
    viewer.hidden = true;
    section.append(viewer);
    activeCard = null;
    if (focus && returnFocus) returnFocus.focus({preventScroll:true});
    returnFocus = null;
    for (const card of visibleCards) preview(card, true);
    schedule();
  }

  const observeCards = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target;
      const visible = entry.isIntersecting && entry.intersectionRatio > 0;
      card.querySelector('.creator-open').tabIndex = entry.intersectionRatio >= .5 ? 0 : -1;
      if (visible) visibleCards.add(card);
      else visibleCards.delete(card);
      if (!visible && activeCard === card) stopFullVideo();
      preview(card, visible);
    }
  }, {threshold:[0,.01,.5]});

  function watchSet(set) {
    for (const card of set.children) observeCards.observe(card);
  }

  function layout() {
    const width = firstSet.getBoundingClientRect().width;
    if (!width) return;
    const fractionalOffset = cycle ? (viewport.scrollLeft % cycle) / cycle : 0;
    const setsNeeded = Math.ceil(viewport.clientWidth / width) + 3;
    while (track.children.length < setsNeeded) {
      const copy = setTemplate.cloneNode(true);
      track.append(copy);
      watchSet(copy);
    }
    cycle = width;
    if (!activeCard) viewport.scrollLeft = cycle + cycle * fractionalOffset;
  }

  function wrapScroll() {
    if (!cycle || activeCard) return;
    const x = viewport.scrollLeft;
    if (x < cycle - 1 || x >= 2 * cycle) {
      viewport.scrollLeft = cycle + ((x % cycle) + cycle) % cycle;
    }
  }
  viewport.addEventListener('scroll', wrapScroll, {passive:true});

  function animate(now) {
    frame = 0;
    if (!auto || !onScreen || document.hidden || activeCard) return;
    const elapsed = lastFrame ? Math.min(now - lastFrame, 60) : 0;
    lastFrame = now;
    if (!hover && !drag && now >= holdUntil && !viewport.contains(document.activeElement)) {
      remainder += elapsed * autoPixelsPerSecond / 1000;
      const pixels = Math.floor(remainder);
      if (pixels) {
        viewport.scrollLeft += pixels;
        remainder -= pixels;
        wrapScroll();
      }
    }
    frame = requestAnimationFrame(animate);
  }
  function schedule() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (auto && onScreen && !document.hidden && !activeCard) frame = requestAnimationFrame(animate);
  }
  function updateMotion() {
    motionButton.setAttribute('aria-label', auto ? '영상 목록 자동 스크롤 일시정지' : '영상 목록 자동 스크롤 재생');
    motionButton.querySelector('use').setAttribute('href', auto ? '#pause' : '#play');
    schedule();
  }
  motionButton.addEventListener('click', () => { auto = !auto; updateMotion(); });
  reduced.addEventListener('change', () => {
    auto = !reduced.matches;
    for (const card of visibleCards) preview(card, true);
    updateMotion();
  });

  function step(direction) {
    stopFullVideo();
    holdUntil = performance.now() + 800;
    viewport.scrollLeft += direction * firstSet.firstElementChild.getBoundingClientRect().width;
    wrapScroll();
  }
  section.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => step(Number(button.dataset.step)));
  });
  viewport.addEventListener('keydown', event => {
    if (event.target === player) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewport.addEventListener('pointerenter', event => { hover = event.pointerType === 'mouse'; });
  viewport.addEventListener('pointerleave', () => { hover = false; });
  viewport.addEventListener('wheel', () => { holdUntil = performance.now()+1200; }, {passive:true});
  viewport.addEventListener('pointerdown', event => {
    if (viewer.contains(event.target)) return;
    holdUntil = performance.now()+1200;
    if (event.pointerType === 'mouse' && event.button === 0) drag = {id:event.pointerId,x:event.clientX,moved:false};
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const delta = drag.x - event.clientX;
    if (!drag.moved && Math.abs(delta) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('dragging');
    }
    viewport.scrollLeft += delta;
    drag.x = event.clientX;
    wrapScroll();
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    suppressClick = drag.moved;
    drag = null;
    viewport.classList.remove('dragging');
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    setTimeout(() => { suppressClick = false; }, 0);
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  viewport.addEventListener('click', event => {
    const button = event.target.closest('.creator-open');
    if (!button || suppressClick) return;
    stopFullVideo();
    activeCard = button.closest('.creator-card');
    returnFocus = button;
    for (const card of visibleCards) preview(card, false);
    document.querySelector('#sound-player').pause();
    document.querySelector('#background-music').pause();
    player.src = 'media/creators/' + activeCard.dataset.clip + '.mp4';
    player.setAttribute('aria-label', button.getAttribute('aria-label'));
    activeCard.append(viewer);
    viewer.hidden = false;
    closeButton.focus({preventScroll:true});
    player.play().catch(() => {});
    schedule();
  });
  closeButton.addEventListener('click', () => stopFullVideo(true));
  viewer.addEventListener('keydown', event => { if (event.key === 'Escape') stopFullVideo(true); });
  player.addEventListener('ended', () => stopFullVideo(true));
  document.querySelector('#sound-player').addEventListener('play', () => stopFullVideo());
  document.querySelector('[data-film]').addEventListener('click', () => stopFullVideo());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFullVideo();
    for (const card of visibleCards) preview(card, true);
    schedule();
  });
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; schedule(); }).observe(viewport);
  watchSet(firstSet);
  layout();
  new ResizeObserver(layout).observe(viewport);
  updateMotion();
})();
