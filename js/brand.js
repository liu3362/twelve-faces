/* The road's twelve stars, facing forward at rest. */
(function () {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const front = Math.PI / 5;
  document.querySelectorAll('canvas.brand-stars').forEach(canvas => {
    const ctx = canvas.getContext('2d');
    const size = 32, scale = canvas.width / size;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    let visible = false, frame, spin = front, last;

    function paint() {
      ctx.clearRect(0, 0, size, size);
      Dodeca.paint(ctx, {
        style: 'E', smallMark: true, x: size / 2, y: size / 2, r: size * .39,
        spin, lit: 0, light: !Theme.isDark()
      });
    }
    function turn(now) {
      spin += (now - last) * .00032;
      last = now;
      paint();
      frame = requestAnimationFrame(turn);
    }
    function update() {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (reduced.matches) spin = front;
      paint();
      last = performance.now();
      if (!reduced.matches) frame = requestAnimationFrame(turn);
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(canvas);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    Theme.onChange(update);
  });
})();
