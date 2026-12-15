(() => {
  const pane = document.querySelector('.daylight');
  const canvas = pane.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Sample the silver edge, diffuse shade and white reflection of a single
  // flute once. The clear portions let the sky colors show through.
  const profile = new ImageData(256, 1);
  const bell = (t) => Math.exp(-t * t);
  for (let i = 0; i < 256; i++) {
    const u = i / 256;
    const shadow =
      0.045 * bell((u - 0.33) * 4.5) + 0.052 * bell((u - 0.22) * 10) + 0.092 * bell((u - 0.164) * 29);
    const shine = 0.3 * bell((u - 0.75) * 6) + 0.7 * bell((u - 0.071) * 16) + 0.45 * bell((u - 0.105) * 32);
    const opacity = shine + shadow;
    const light = shine / opacity;
    profile.data.set([42 + 213 * light, 102 + 153 * light, 161 + 94 * light, 255 * opacity], 4 * i);
  }
  const colors = new Uint32Array(profile.data.buffer);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const dialog = document.querySelector('#demoModal');
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let w,
    h,
    x = 0,
    y = 0,
    scroll = 0,
    mouseX = 0,
    mouseY = 0,
    pending = 0,
    last = 0;

  // Paint the curved ridges only when the viewport changes. Moving the
  // glass and the light separately gives depth without a second 3D scene.
  function resize() {
    if (w === pane.clientWidth && h === pane.clientHeight) return;
    w = pane.clientWidth;
    h = pane.clientHeight;
    if (!w || !h) return;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    // Keep the texture under 2.65 megapixels, including the edges beyond the viewport.
    const ratio = Math.min(2, Math.max(1.5, devicePixelRatio), Math.sqrt(2650000 / (width * height)));
    const cols = Math.round(width * ratio);
    const rows = Math.round(height * ratio);
    canvas.width = cols;
    canvas.height = rows;
    const field = ctx.createImageData(cols, rows);
    const pixels = new Uint32Array(field.data.buffer);
    const mobile = w <= 730;
    // Bend the grooves around the balloon. On a phone it sits below the copy.
    const cx = cols / 2 + (mobile ? 0.02 : 0.225) * w * ratio;
    const cy = rows / 2 + (mobile ? 0.205 : -0.135) * h * ratio;
    const r = Math.min(w * (mobile ? 0.51 : 0.25), h * 0.45) * ratio;
    const scale = 256 / (Math.min(32, Math.max(19, w / 55)) * ratio);
    const curve = new Float32Array(cols);
    for (let i = 0; i < cols; i++) curve[i] = (i - cx) * 0.54 * bell((i - cx) / r);
    for (let j = 0; j < rows; j++) {
      const bend = bell((j - cy) / r);
      const offset = 74 * Math.sin((5 * j) / rows);
      for (let i = 0; i < cols; i++) {
        const phase = (i - curve[i] * bend) * scale + offset;
        pixels[j * cols + i] = colors[Math.round(phase) & 255];
      }
    }
    ctx.putImageData(field, 0, 0);
  }

  function tick(now) {
    pending = 0;
    if (!h || motion.matches || dialog?.open || document.hidden) return;
    const goal = clamp(scrollY / h);
    const k = 1 - Math.exp(-Math.min(now - last, 50) * 0.006);
    last = now;
    x += (mouseX - x) * k;
    y += (mouseY - y) * k;
    scroll += (goal - scroll) * k;
    canvas.style.transform = `translate3d(${x * 0.74 - scroll * 0.84}%,${y * 4 - scroll * 5.4}%,0)`;
    pane.style.setProperty('--light-x', x * 18 - scroll * 13 + '%');
    pane.style.setProperty('--light-y', y * 18 + scroll * 9 + '%');
    if (Math.abs(mouseX - x) + Math.abs(mouseY - y) + Math.abs(goal - scroll) > 0.002) queue();
  }
  function queue() {
    if (!pending && !motion.matches && !document.hidden) pending = requestAnimationFrame(tick);
  }
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!w || !h || !fine.matches || motion.matches || e.pointerType !== 'mouse') return;
      mouseX = clamp(e.clientX / w) * 2 - 1;
      mouseY = clamp(e.clientY / h) * 2 - 1;
      queue();
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    mouseX = mouseY = 0;
    queue();
  });
  window.addEventListener('scroll', queue, { passive: true });
  motion.addEventListener('change', () => {
    cancelAnimationFrame(pending);
    pending = x = y = mouseX = mouseY = scroll = 0;
    canvas.style.transform = '';
    pane.style.removeProperty('--light-x');
    pane.style.removeProperty('--light-y');
  });
  resize();
  new ResizeObserver(resize).observe(pane);
})();
