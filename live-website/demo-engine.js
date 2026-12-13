// The artwork is part of the section. Mouse motion anywhere in view can
// steer it without capturing clicks or scroll gestures on the page.
function mountPassage(stage) {
  let canvas = stage.querySelector('canvas');
  const sheetURL = new URL('whale-poses.webp', stage.querySelector('img').src);
  const meeting = document.querySelector('#demoModal');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const swimmer = createSwimmer();
  let scene,
    visible = false,
    started = false,
    paused = false,
    lightweight = false;
  let frame = 0,
    last = 0,
    slow = 0,
    pointer = null;
  let pose = swimmer.step(0);
  let targetX = 0,
    targetY = 0;

  function inView() {
    return visible && !document.hidden && !meeting.open;
  }
  function animate(now) {
    frame = 0;
    if (!scene || !inView() || paused || motion.matches) return;
    const elapsed = now - last;
    if (elapsed >= 1000 / 60 - 1) {
      slow = elapsed > 74 ? slow + 1 : 0;
      if (slow >= 6 && !lightweight) return useSheet();
      last = now;
      pose = swimmer.step(Math.min(elapsed, 100) * 0.001);
      scene.draw(pose);
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    if (scene && inView() && !paused && !motion.matches) {
      if (frame) return;
      last = performance.now();
      slow = 0;
      frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function resize() {
    if (!scene) return;
    const width = Math.min(
      lightweight ? 960 : 1440,
      Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)),
    );
    if (width && width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * 0.625);
    }
    scene.draw(pose);
  }
  function ready(art) {
    scene = art;
    canvas.hidden = false;
    canvas.tabIndex = 0;
    resize();
    stage.classList.add('is-interactive');
    sync();
  }
  async function useSheet() {
    if (lightweight) return;
    lightweight = true;
    scene = null;
    sync();
    try {
      const img = new Image();
      img.src = sheetURL;
      await img.decode();
      // A canvas with an existing WebGL context can't switch to 2D.
      const replacement = canvas.cloneNode(false);
      const focused = canvas === document.activeElement;
      canvas.replaceWith(replacement);
      canvas = replacement;
      ready(createCanvasPassage(canvas, img));
      if (focused) canvas.focus({ preventScroll: true });
    } catch (error) {
      scene = null;
      stage.classList.remove('is-interactive');
      canvas.hidden = true;
      console.warn('Using the still whale artwork.', error);
    }
  }
  function start() {
    started = true;
    try {
      const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        failIfMajorPerformanceCaveat: true,
      });
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      if (
        !gl ||
        (info &&
          /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
      )
        return useSheet();
      canvas.addEventListener('webglcontextlost', useSheet, { once: true });
      ready(createPassage(gl));
    } catch {
      useSheet();
    }
  }
  function aim(x, y) {
    if (paused || !inView()) return;
    targetX = Math.max(-1, Math.min(1, x));
    targetY = Math.max(-1, Math.min(1, y));
    swimmer.steer(targetX, targetY);
    // Direct input still works without drift or animated transitions.
    if (motion.matches) {
      pose = swimmer.step(0, true);
      scene?.draw(pose);
    }
  }
  function point(e) {
    const rect = stage.querySelector('.passage-art').getBoundingClientRect();
    aim((2 * (e.clientX - rect.left)) / rect.width - 1, 1 - (2 * (e.clientY - rect.top)) / rect.height);
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!inView() || !e.isPrimary || paused) return;
      if (e.pointerType === 'mouse') {
        if (!motion.matches || stage.contains(e.target)) point(e);
      } else if (e.pointerId === pointer) point(e);
    },
    { passive: true },
  );
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target !== canvas) return;
    point(e);
    if (e.pointerType !== 'mouse') {
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
    }
  });
  stage.addEventListener('lostpointercapture', () => {
    pointer = null;
  });
  stage.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowLeft':
        aim(-0.9, targetY);
        break;
      case 'ArrowRight':
        aim(0.9, targetY);
        break;
      case 'ArrowUp':
        aim(targetX, 0.9);
        break;
      case 'ArrowDown':
        aim(targetX, -0.9);
        break;
      case ' ':
        if (!e.repeat) {
          paused = !paused;
          stage.classList.toggle('is-paused', paused);
          sync();
        }
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !started) start();
    if (!visible) swimmer.reset();
    sync();
  }).observe(stage);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(meeting, { attributes: true, attributeFilter: ['open'] });
}
mountPassage(document.querySelector('.passage'));
