/* The canvas is only as large as the figure and the presents it sets down. */
(function () {
  'use strict';
  window.createHolidaySanta = function () {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const width = 126;
    const height = 88;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;z-index:9998;width:126px;height:88px';
    canvas.setAttribute('aria-hidden', 'true');
    ctx.scale(scale, scale);

    // Normalized waypoints keep the figure on screen even on narrow layouts.
    const route = [[0, .8], [.3, .64], [.88, .43], [.58, .08], [.06, .25], [0, .8]];
    const walkTime = 6500;
    const stopTime = 5700;
    const cycle = walkTime + stopTime;
    const start = performance.now();

    function stroke(points, color, size) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    function shape(points, color) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    function circle(x, y, radius, color) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }

    function draw() {
      const elapsed = performance.now() - start;
      const segment = Math.floor(elapsed / cycle) % (route.length - 1);
      const time = elapsed % cycle;
      const progress = Math.min(time / walkTime, 1);
      const from = route[segment];
      const to = route[segment + 1];
      const x = (from[0] + (to[0] - from[0]) * progress) * Math.max(0, window.innerWidth - width);
      const y = (from[1] + (to[1] - from[1]) * progress) * Math.max(0, window.innerHeight - height);
      canvas.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';

      const rest = time - walkTime;
      const sit = Math.max(0, Math.min(1, rest / 450, (stopTime - rest) / 550));
      const stride = rest < 0 ? Math.sin(time / 95) : 0;
      const open = rest > 1200 && rest < 5000;
      const reach = open ? 6 * Math.sin(rest / 210) : 0;
      const hip = 52 + 13 * sit;
      const head = 21 + 13 * sit - Math.abs(stride) * 2;
      const ink = '#25283b';
      const trim = '#fff5e3';
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(63, 0);
      ctx.scale(to[0] < from[0] ? -1 : 1, 1);

      // Presents appear one by one while the sack is open.
      for (let gift = 0; gift < 3; gift++) {
        const age = rest - 2000 - gift * 640;
        if (age < 0) continue;
        ctx.globalAlpha = Math.min(1, age / 220, Math.max(0, (stopTime - rest) / 600));
        const left = 18 + gift * 13;
        const top = 71 - Math.max(0, 1 - age / 400) * 22;
        ctx.fillStyle = ['#d74559', '#248473', '#466caf'][gift];
        ctx.fillRect(left, top, 11, 10);
        stroke([[left + 5.5, top], [left + 5.5, top + 10]], '#ffd577', 2);
        stroke([[left, top + 4], [left + 11, top + 4]], '#ffd577', 2);
      }
      ctx.globalAlpha = 1;

      const sackX = open ? 20 : -15;
      const sackY = open ? 65 : hip - 13;
      circle(sackX, sackY, 12, '#a76839');
      if (open) {
        ctx.beginPath();
        ctx.ellipse(sackX, sackY - 9, 9, 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#532e22';
        ctx.fill();
      } else {
        stroke([[sackX - 2, sackY - 11], [-2, head + 14]], '#ffd577', 3);
      }

      // Each limb is a jointed line with a boot or mitten at its end.
      for (const side of [-1, 1]) {
        const knee = side * stride * 9 + sit * (10 + side * 4);
        const foot = side * stride * 16 + sit * (12 + side * 4);
        stroke([[0, hip], [knee, hip + 11 - sit * 7], [foot, 78]], trim, 5);
        stroke([[0, hip], [knee, hip + 11 - sit * 7], [foot, 78]], ink, 2.5);
        stroke([[foot, 78], [foot + 5, 78]], ink, 4);
      }
      stroke([[0, head + 10], [0, hip]], trim, 7);
      stroke([[0, head + 10], [0, hip]], '#bd3047', 4);
      stroke([[0, head + 14], [-8 - stride * 5, head + 21], [-10 - stride * 8, head + 27]], trim, 3);
      const hand = open ? 21 + reach : 11 + stride * 8;
      stroke([[0, head + 14], [9, head + 19], [hand, open ? 59 - Math.abs(reach) : head + 26]], '#bd3047', 3);
      circle(hand, open ? 59 - Math.abs(reach) : head + 26, 2.8, trim);

      circle(0, head, 10.5, ink);
      circle(0, head, 9.5, '#ffc5a0');
      shape([[-9, head + 2], [-5, head + 4], [1, head + 2], [9, head + 2], [7, head + 10], [2, head + 15], [-5, head + 12]], trim);
      circle(4, head - 1, 1.15, ink);
      circle(9, head + 2, 2.2, '#f4a987');
      shape([[-11, head - 5], [-8, head - 14], [-3, head - 19], [7, head - 16], [11, head - 5]], '#c92d47');
      stroke([[-11, head - 5], [10, head - 5]], trim, 3.5);
      circle(7, head - 16, 3.2, trim);
      ctx.restore();
    }

    draw();
    const timer = window.setInterval(draw, 50);
    return {element: canvas, stop() {window.clearInterval(timer); canvas.remove();}};
  };
})();
