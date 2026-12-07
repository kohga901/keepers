(() => {
  'use strict';

  const canvas = document.createElement('canvas');
  canvas.className = 'wardrobe-background';
  // Keep the bitmap out of page layout even when an older stylesheet is cached.
  canvas.style.cssText = 'position:fixed;inset:0;display:block;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.style.isolation = 'isolate';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'motion-toggle';
  const icon = document.createElement('span');
  icon.className = 'motion-toggle-icon';
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);
  document.body.prepend(canvas);
  document.querySelector('.site-nav').append(button);

  // The shirt and heart use the same outlines as the site's feature icons.
  const shirt = new Path2D('M8 4 12 6 16 4 21 8 18 12 16 11V21H8V11L6 12 3 8Z');
  const heart = new Path2D('M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z');
  const hanger = new Path2D('M10 6a2 2 0 1 1 3 1.7L12 8.5V10L3 16a1.2 1.2 0 0 0 .7 2.2h16.6A1.2 1.2 0 0 0 21 16l-9-6');
  const shapes = [shirt, hanger, heart, hanger, shirt];
  const positions = [
    [.04, .14], [.25, .04], [.57, .15], [.94, .08],
    [.12, .43], [.43, .37], [.80, .42], [.98, .60],
    [.03, .77], [.31, .69], [.63, .78], [.88, .88],
    [.19, .97], [.51, .98],
  ];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let width = 0;
  let height = 0;
  let textAreas = [];
  const storageKey = 'keepers:background-motion';

  function restoreMotion() {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(storageKey));
      if (!saved || !Number.isFinite(saved.elapsed) || saved.elapsed < 0 ||
          !Number.isFinite(saved.savedAt) || typeof saved.paused !== 'boolean') return;
      paused = saved.paused;
      elapsed = saved.elapsed + (paused ? 0 : Math.max(0, Date.now() - saved.savedAt));
    } catch { /* Animation also works when browser storage is unavailable. */ }
  }

  function saveMotion() {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ elapsed, paused, savedAt: Date.now() }));
    } catch { /* Storage is optional. */ }
  }

  function measureText() {
    textAreas = [...document.querySelectorAll('h1, h2, h3, p, li, summary, th, td, .site-nav, .wordmark')].map(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left - 5, top: rect.top + window.scrollY - 5, width: rect.width + 10, height: rect.height + 10 };
    });
    draw();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const compact = width < 700;
    positions.forEach(([x, y], index) => {
      if (compact && index % 2) return;
      const phase = elapsed / (7600 + index * 380) + index * 1.7;
      const size = (compact ? 48 : 68) + (index % 3) * 12;
      const driftX = Math.sin(phase) * 30;
      const driftY = Math.cos(phase * .7) * 34;
      const centerX = x * width + driftX;
      const centerY = y * height + driftY;
      let proximity = 0;
      for (const area of textAreas) {
        const top = area.top - window.scrollY;
        const dx = Math.max(area.left - centerX, 0, centerX - area.left - area.width);
        const dy = Math.max(top - centerY, 0, centerY - top - area.height);
        const distance = Math.hypot(dx, dy) - size * .65;
        proximity = Math.max(proximity, 1 - Math.min(1, Math.max(0, distance / 40)));
      }
      // Fade each complete outline gently near copy, preserving its shape.
      const fade = proximity * proximity * (3 - 2 * proximity);
      context.save();
      context.translate(centerX, centerY);
      context.rotate(Math.sin(phase * .6) * .18 + (index % 2 ? .18 : -.18));
      context.scale(size / 24, size / 24);
      context.translate(-12, -12);
      context.strokeStyle = index % 5 === 2 ? '#B46617' : '#6D9773';
      context.globalAlpha = (compact ? .25 : .32) * (1 - .45 * fade);
      context.lineWidth = .4;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.stroke(shapes[index % shapes.length]);
      context.restore();
    });
  }

  function animate(time) {
    frame = requestAnimationFrame(animate);
    if (previousTime) elapsed += time - previousTime;
    previousTime = time;
    draw();
  }

  function updateMotion() {
    cancelAnimationFrame(frame);
    previousTime = 0;
    button.hidden = reducedMotion.matches;
    const action = paused ? 'Play' : 'Pause';
    button.setAttribute('aria-label', `${action} background animation`);
    button.title = `${action} background animation`;
    button.dataset.paused = String(paused);
    draw();
    if (!paused && !reducedMotion.matches && !document.hidden) frame = requestAnimationFrame(animate);
  }

  function resize() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    measureText();
  }

  button.addEventListener('click', () => {
    paused = !paused;
    saveMotion();
    updateMotion();
  });
  window.addEventListener('pagehide', () => {
    saveMotion();
    cancelAnimationFrame(frame);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      restoreMotion();
      updateMotion();
    }
  });
  reducedMotion.addEventListener('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', () => {
    if (paused || reducedMotion.matches) draw();
  }, { passive: true });
  new ResizeObserver(measureText).observe(document.body);
  restoreMotion();
  resize();
  updateMotion();
})();
