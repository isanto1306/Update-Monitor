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

    const ink = '#000000';
    const white = '#ffffff';
    const christmasRed = '#c91e33';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function line(points) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.save();
      ctx.shadowColor = white;
      ctx.shadowBlur = 1.5 * scale;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.35;
      ctx.stroke();
      ctx.restore();
    }

    function outlined(fill = white) {
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    function circle(x, y, radius, fill = white) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      outlined(fill);
    }

    function drawHand(x, y, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-2.2, 0);
      ctx.quadraticCurveTo(-2.5, -2, -.5, -2.6);
      ctx.quadraticCurveTo(1, -4.8, 2, -3.2);
      ctx.lineTo(1.7, -2.1);
      ctx.bezierCurveTo(5.5, -1.6, 4.1, 2.8, 1.3, 2.8);
      ctx.quadraticCurveTo(-2, 2.8, -2.2, 0);
      ctx.closePath();
      outlined();
      ctx.beginPath();
      ctx.moveTo(2.2, -.6);
      ctx.lineTo(4, 0);
      ctx.moveTo(1.9, .8);
      ctx.lineTo(3.4, 1.5);
      ctx.lineWidth = .65;
      ctx.stroke();
      ctx.restore();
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
        ctx.beginPath();
        ctx.rect(left, top, 11, 10);
        outlined();
        ctx.beginPath();
        ctx.moveTo(left + 5.5, top);
        ctx.lineTo(left + 5.5, top + 10);
        ctx.moveTo(left, top + 4);
        ctx.lineTo(left + 11, top + 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const shoulder = head + 14;
      const knotX = open ? 22 : -10;
      const knotY = open ? 59 : shoulder - 2;
      ctx.beginPath();
      ctx.moveTo(knotX, knotY);
      if (open) {
        ctx.bezierCurveTo(6, 62, 8, 78, 20, 79);
        ctx.bezierCurveTo(34, 80, 36, 64, 30, 59);
        ctx.lineTo(knotX, knotY);
      } else {
        ctx.bezierCurveTo(-31, knotY + 1, -39, knotY + 24, -23, knotY + 27);
        ctx.bezierCurveTo(-8, knotY + 31, -5, knotY + 14, knotX, knotY);
      }
      ctx.closePath();
      outlined(christmasRed);
      ctx.beginPath();
      if (open) {
        ctx.ellipse(26, knotY, 6, 2.8, 0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(knotX, knotY);
        ctx.quadraticCurveTo(-28, knotY - 5, -19, knotY - 9);
        ctx.quadraticCurveTo(-15, knotY - 13, knotX, knotY);
      }
      outlined(open ? ink : christmasRed);

      for (const side of [-1, 1]) {
        const knee = side * stride * 10 + sit * (10 + side * 4);
        const foot = side * stride * 16 + sit * (12 + side * 4);
        const footY = 78 - Math.max(0, side * stride) * 5;
        line([[0, hip], [knee, hip + 11 - sit * 7], [foot, footY], [foot + 4, footY + 2]]);
      }
      line([[2, head + 8], [0, hip]]);
      const grip = open ? 20 : knotX;
      line([[1, shoulder], [-4, shoulder + 8], [grip, knotY]]);
      drawHand(grip, knotY, open ? 0 : -1.7);
      const hand = open ? 26 + reach : 14 + stride * 7;
      const handY = open ? 57 - Math.abs(reach) : shoulder + 12;
      line([[1, shoulder], [8, shoulder + 7], [hand, handY]]);
      drawHand(hand, handY, open ? 1 : .25);

      circle(2, head, 9.5);
      ctx.beginPath();
      ctx.moveTo(-2, head + 3);
      ctx.bezierCurveTo(0, head - 1, 4, head + 4, 7, head + 1);
      ctx.bezierCurveTo(13, head - 2, 15, head + 4, 11, head + 6);
      ctx.bezierCurveTo(15, head + 12, 8, head + 16, 5, head + 12);
      ctx.bezierCurveTo(1, head + 14, -3, head + 10, -2, head + 7);
      ctx.quadraticCurveTo(-5, head + 5, -2, head + 3);
      outlined();
      circle(7, head - 3, 0.8, ink);

      ctx.beginPath();
      ctx.moveTo(-8, head - 6);
      ctx.bezierCurveTo(-15, head - 8, -16, head - 13, -20, head - 11);
      ctx.bezierCurveTo(-13, head - 23, -4, head - 22, 7, head - 12);
      ctx.closePath();
      outlined(christmasRed);
      ctx.beginPath();
      ctx.moveTo(-9, head - 7);
      ctx.quadraticCurveTo(-4, head - 13, 7, head - 13);
      ctx.quadraticCurveTo(11, head - 12, 11, head - 9);
      ctx.quadraticCurveTo(0, head - 9, -6, head - 3);
      ctx.quadraticCurveTo(-9, head - 3, -9, head - 7);
      outlined();
      circle(-20, head - 11, 3.2);
      ctx.restore();
    }

    draw();
    const timer = window.setInterval(draw, 50);
    return {element: canvas, stop() {window.clearInterval(timer); canvas.remove();}};
  };
})();
