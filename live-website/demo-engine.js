// A bundle of strands that follows the page as the visitor scrolls.
// The process stays fully readable without the canvas.
function drawWeave(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const colors = ctx.createLinearGradient(0, 0, width, 0);
  colors.addColorStop(0, '#ec4311');
  colors.addColorStop(0.3, '#ff6c24');
  colors.addColorStop(0.55, '#ff6926');
  colors.addColorStop(0.78, '#ff5914');
  colors.addColorStop(1, '#f74d0b');

  function paint(phase) {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors;
    const { sin, cos } = Math;
    for (let i = 0; i <= 36; i++) {
      const offset = i / 18 - 1;
      ctx.globalAlpha = 0.7 + 0.17 * cos(offset * 2 + phase);
      ctx.beginPath();
      for (let j = 0; j <= 120; j++) {
        const x = j / 120;
        const u = x * 2 * Math.PI;
        const y =
          height * 0.48 +
          42 * sin(u * 1.1 - 0.9 + phase) +
          17 * cos(2 * u + phase) +
          100 * offset * cos(1.06 * u + phase + offset * 0.72) +
          12 * sin(2 * u + offset * 2);
        ctx.lineTo(x * width, y);
      }
      ctx.stroke();
    }
  }
  canvas.hidden = false;

  let scheduled = false;
  function shift() {
    scheduled = false;
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const progress = 1 - (box.top + box.height * 0.5) / innerHeight;
    paint(reducedMotion.matches ? 0 : 2 * (progress - 0.5));
  }
  function update() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(shift);
    }
  }
  function syncMotion() {
    if (reducedMotion.matches) {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      paint(0);
    } else {
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    }
  }
  reducedMotion.addEventListener('change', syncMotion);
  syncMotion();
}
drawWeave(document.querySelector('.weave'));
