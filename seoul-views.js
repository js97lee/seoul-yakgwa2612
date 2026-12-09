(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const grid = document.querySelector('.value-grid');
  const cards = [...grid.children];
  let cardFrame = 0;
  let nearCards = false;
  function updateCards() {
    cardFrame = 0;
    if (!nearCards || motion.matches) return;
    const bounds = grid.getBoundingClientRect();
    const h = window.innerHeight;
    // Use layout coordinates so the animated transform never feeds back into the scroll position.
    const metrics = cards.map(card => ({
      top: bounds.top + card.offsetTop,
      delay: (card.offsetLeft / bounds.width) * Math.min(105,h * .12),
      travel: Math.min(h * .43, card.offsetHeight * .80)
    }));
    cards.forEach((card,i) => {
      const {top,delay,travel} = metrics[i];
      const progress = Math.max(0, Math.min(1, (h - top - delay - 10) / travel));
      const left = (1 - progress) ** 2;
      card.style.setProperty('--card-rise', (left * Math.min(h * .13,100)).toFixed(1) + 'px');
      card.style.setProperty('--card-opacity', (1 - .88 * left).toFixed(3));
    });
  }
  function queueCards() {
    if (nearCards && !motion.matches && !cardFrame) cardFrame = requestAnimationFrame(updateCards);
  }
  new IntersectionObserver(([entry]) => {
    nearCards = entry.isIntersecting;
    if (nearCards) updateCards();
  }, {rootMargin:'180px 0px'}).observe(grid);
  window.addEventListener('scroll',queueCards,{passive:true});
  window.addEventListener('resize',queueCards);
  motion.addEventListener('change',queueCards);

  const section = document.querySelector('#seoul-views');
  const buttons = [...section.querySelectorAll('.view-place')];
  const stage = section.querySelector('.place-stage');
  const viewport = section.querySelector('.place-viewport');
  const canvas = viewport.querySelector('canvas');
  const poster = viewport.querySelector('img');
  const hint = section.querySelector('.view-hint');
  const controls = stage.querySelector('.view-tools');
  const zoomButtons = [...controls.querySelectorAll('[data-zoom]')];
  const staticHint = hint.textContent;
  const hoverDevice = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let selection = buttons[0], viewer, loading, viewVisible = false;
  let version = 0, zoom = 0, hoverPoint = null, unavailable = false;

  function updateHint() {
    if (!stage.classList.contains('is-spatial')) hint.textContent = staticHint;
    else if (motion.matches || !hoverDevice.matches) hint.textContent = '고글 속 보고 싶은 곳을 눌러보세요.';
    else hint.textContent = '고글 위에서 마우스를 움직여 풍경을 둘러보세요.';
  }

  function aimAtPoint(clientX, clientY) {
    const bounds = viewport.getBoundingClientRect();
    const x = (clientX - bounds.left) / bounds.width;
    const y = (clientY - bounds.top) / bounds.height;
    viewer.aim(x * 2 - 1, 1 - y * 2);
  }

  function spatialMode(ready) {
    stage.classList.toggle('is-spatial',ready);
    controls.hidden = !ready;
    viewport.tabIndex = ready ? 0 : -1;
    updateHint();
    if (ready && hoverPoint && !motion.matches) aimAtPoint(hoverPoint.x, hoverPoint.y);
  }
  function setZoom(level) {
    zoom = Math.max(0, Math.min(3, level));
    viewer?.zoom(zoom);
    zoomButtons[0].disabled = zoom === 0;
    zoomButtons[1].disabled = zoom === 3;
  }
  async function showSelection() {
    const current = ++version;
    spatialMode(false);
    if (!viewer || !viewVisible) return;
    const key = selection.dataset.place;
    try {
      const drawn = await viewer.show(selection.querySelector('img').src, 'media/landmarks/depth/' + key + '.png');
      if (current === version && drawn) {
        setZoom(0);
        spatialMode(true);
      }
    } catch {
      if (current === version) spatialMode(false);
    }
  }
  function select(button) {
    if (button === selection) return;
    selection = button;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    const name = button.querySelector('strong').textContent;
    poster.src = button.querySelector('img').src;
    poster.alt = button.dataset.photoAlt;
    section.querySelector('.view-caption h3').textContent = name;
    section.querySelector('.view-caption p').textContent = button.dataset.caption;
    viewport.setAttribute('aria-label', name + ' 풍경');
    showSelection();
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button)));
  async function prepare() {
    if (loading || unavailable) return;
    if (viewer) {
      if (!stage.classList.contains('is-spatial')) showSelection();
      return;
    }
    loading = true;
    try {
      const {createViewer} = await import('./landscape-view.js?v=5b3c94635a63');
      viewer = createViewer(canvas,motion);
      viewer.setVisible(viewVisible);
      await showSelection();
    } catch {
      unavailable = true;
      spatialMode(false);
    } finally {
      loading = false;
    }
  }
  let inRange = false;
  function syncVisibility() {
    viewVisible = inRange && !document.hidden;
    viewer?.setVisible(viewVisible);
    if (viewVisible) prepare();
  }
  new IntersectionObserver(([entry]) => {
    inRange = entry.isIntersecting;
    syncVisibility();
  }, {rootMargin:'120px 0px'}).observe(stage);
  document.addEventListener('visibilitychange',syncVisibility);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    unavailable = true;
    version++;
    viewer?.dispose();
    viewer = null;
    spatialMode(false);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    unavailable = false;
    if (viewVisible) prepare();
  });
  function followPointer(e) {
    if (!e.isPrimary || e.pointerType === 'touch' || e.buttons || motion.matches) return;
    hoverPoint = {x:e.clientX, y:e.clientY};
    if (stage.classList.contains('is-spatial')) aimAtPoint(e.clientX, e.clientY);
  }
  function leaveView() {
    if (hoverPoint) viewer?.aim(0, 0);
    hoverPoint = null;
  }
  viewport.addEventListener('pointerenter', followPointer);
  viewport.addEventListener('pointermove', followPointer);
  viewport.addEventListener('pointerleave', leaveView);
  viewport.addEventListener('pointerup', e => {
    if (e.isPrimary && stage.classList.contains('is-spatial') &&
        (e.pointerType !== 'mouse' || motion.matches || !hoverDevice.matches)) {
      aimAtPoint(e.clientX, e.clientY);
    }
  });
  hoverDevice.addEventListener('change', updateHint);
  motion.addEventListener('change', () => { leaveView(); updateHint(); });
  viewport.addEventListener('keydown', e => {
    const direction = {ArrowLeft:[-.28,0], ArrowRight:[.28,0], ArrowDown:[0,-.28], ArrowUp:[0,.28]}[e.key];
    if (direction && viewer) {
      e.preventDefault();
      viewer.move(...direction);
    }
  });
  zoomButtons.forEach(b => b.addEventListener('click', () => setZoom(zoom + Number(b.dataset.zoom))));
  controls.querySelector('.view-reset').addEventListener('click', () => {
    setZoom(0);
    viewer?.reset();
  });
})();
