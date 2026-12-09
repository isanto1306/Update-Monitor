(function () {
  'use strict';

  window.createHolidaySanta = function () {
    const element = document.createElement('div');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const width = 550;
    const height = 172;
    const crossingTime = 20000;
    const pauseTime = 2300;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    ctx.scale(pixelRatio, pixelRatio);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    element.setAttribute('aria-hidden', 'true');
    element.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:9998';
    canvas.style.cssText = 'position:absolute;left:0;top:0;width:clamp(240px,58vw,550px);height:auto;visibility:hidden';
    element.appendChild(canvas);

    const dark = '#151515';
    const white = '#ffffff';
    const paint = (path, fill, stroke = dark, lineWidth = 1.8) => {
      const shape = new Path2D(path);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(shape);
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke(shape);
      }
    };
    function ellipse(x, y, rx, ry, fill, stroke = null) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    function joint([x, y], length, angle) {
      return [x + Math.sin(angle) * length, y + Math.cos(angle) * length];
    }

    function leg(x, y, phase, behind, hind) {
      const swing = Math.sin(phase);
      const tuck = Math.max(0, Math.cos(phase));
      const root = [x, y];
      const upperAngle = (hind ? -.47 : -.08) + swing * .62;
      const knee = joint(root, hind ? 11 : 13, upperAngle);
      const ankleAngle = hind ? .54 + swing * .38 + tuck * .86 : upperAngle + .06 + tuck * .85;
      const ankle = joint(knee, hind ? 13 : 10, ankleAngle);
      const hoofAngle = hind ? -.14 + swing * .7 - tuck * .95 : ankleAngle + tuck * .69;
      const hoof = joint(ankle, 9, hoofAngle);
      const color = behind ? '#dedede' : white;

      // Broad upper leg, a visible bend at each joint, and a narrow lower leg.
      paint('M' + root + ' L' + knee, null, dark, hind ? 9 : 7.5);
      paint('M' + root + ' L' + knee, null, color, hind ? 7 : 5.5);
      paint('M' + knee + ' L' + ankle, null, dark, 6);
      paint('M' + knee + ' L' + ankle, null, color, 4);
      paint('M' + ankle + ' L' + hoof, null, dark, 4.2);
      paint('M' + ankle + ' L' + hoof, null, color, 2.4);
      ctx.save();
      ctx.translate(...hoof);
      ctx.rotate(-hoofAngle * .56);
      paint('M-3.7 -2.2 L1 -2.7 L2.1 1.8 L-4 2.1Z', dark, null);
      ctx.restore();
    }

    function reindeer(x, y, phase) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(phase) * .045);
      leg(26, 6, phase + 1.45, true, false);
      leg(66, 6, phase + 3.8, true, true);
      paint('M69 0 Q81 -9 83 -5 Q81 2 72 6', white);
      paint('M19 -8 Q30 -13 45 -9 Q59 -13 72 -8 Q79 -3 73 7 Q64 14 49 11 Q37 16 21 9 Q14 4 19 -8Z', white);
      paint('M21 7 Q17 1 16 -10 L9 -21 L12 -30 Q20 -25 24 -13 L32 -4 Q31 4 21 7Z', white);
      paint('M8 -24 Q5 -26 0 -25 L-9 -21 Q-11 -18 -6 -16 L4 -16 Q11 -16 15 -23 L13 -29Z', white);
      paint('M7 -28 Q0 -33 1 -37 Q8 -37 12 -30 M11 -27 Q17 -34 22 -32 Q22 -27 13 -25', white);
      paint('M7 -30 Q3 -39 7 -47 Q10 -50 9 -55 M6 -44 Q0 -46 1 -52 M13 -31 Q18 -40 16 -48 M16 -41 Q22 -45 22 -50', null, dark, 2);
      ellipse(1, -22, 1.6, 1.6, dark);
      ellipse(-8, -20, 2.4, 1.8, dark);
      paint('M20 -14 L13 -4 M54 -9 Q49 1 54 11', null, dark, 1.8);
      ellipse(52, 4, 2, 2, dark);
      ellipse(19, -8, 2, 2, dark);
      leg(25, 7, phase, false, false);
      leg(67, 7, phase + 2.5, false, true);
      ctx.restore();
    }

    function sleigh(x, y, phase, wave) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(phase) * .035);
      paint('M21 22 L25 40 M58 29 L57 42 M107 23 L108 38', null, dark, 4.5);
      paint('M124 37 L15 43 C-13 45 -11 27 3 21 C13 17 20 24 13 30', null, dark, 5);
      paint('M124 37 L15 43', null, white, 1.4);

      ctx.save();
      ctx.translate(94, -21);
      ctx.rotate(Math.sin(phase + .5) * .08);
      paint('M-16 13 Q-28 -3 -20 -17 Q-13 -26 -4 -21 L1 -23 L4 -29 L11 -26 L7 -21 Q18 -19 20 -10 Q24 4 18 15Z', white);
      paint('M-4 -21 Q4 -19 11 -23 M-12 -13 Q-20 -8 -15 2', null, dark, 2);
      ctx.restore();

      paint('M33 12 Q39 -6 51 -17 L63 -19 Q75 -12 77 5 L74 15Z', white);
      paint('M47 -12 L61 10', null, white, 3.5);
      ellipse(53, -28, 9.5, 11, white, dark);
      paint('M46 -28 Q48 -24 51 -25 Q59 -27 62 -22 Q62 -13 55 -9 Q50 -12 48 -15 Q41 -16 42 -23Z', white);
      paint('M44 -32 Q43 -42 50 -46 Q60 -46 65 -36 L61 -32Z', white);
      paint('M43 -32 Q53 -37 63 -34 L63 -31 Q51 -31 45 -28Z', white);
      ellipse(64, -36, 3.1, 3.1, white, dark);
      ellipse(47, -28, 1, 1, dark);

      const shoulder = [48, -12];
      const elbow = [37 - wave * 2, -8 - wave * 2];
      const wrist = [elbow[0] - 9 + wave * 3, elbow[1] - wave * 13];
      paint('M' + shoulder + ' Q43 -11 ' + elbow, null, dark, 10);
      paint('M' + shoulder + ' Q43 -11 ' + elbow, null, white, 8);
      paint('M' + elbow + ' L' + wrist, null, dark, 9);
      paint('M' + elbow + ' L' + wrist, null, white, 7);
      ctx.save();
      ctx.translate(...wrist);
      ctx.rotate(-.8 + wave * .6);
      paint('M-3.7 2 L3.7 2 L3.7 -.6 L-3.7 -.6Z', white);
      paint('M-2.6 -.5 Q-4.9 -2.8 -4.4 -4.1 Q-3.8 -5.3 -2.4 -3.4 ' +
        'L-2.2 -7 Q-1.6 -8.3 -.5 -7.3 Q.4 -9.1 1.5 -7.7 ' +
        'Q2.7 -8.1 3.2 -6.5 L3.1 -3.1 Q3.2 -.8 2.5 -.4Z', white, dark, 1.15);
      ctx.restore();

      const body = 'M0 1 Q10 -7 17 7 Q23 19 39 15 Q57 12 70 1 Q88 -13 120 -12 Q127 13 113 23 Q95 34 29 28 Q15 27 12 17 Q7 9 2 9 Q-5 10 0 15 Q-8 15 -8 8 Q-8 3 0 1Z';
      paint(body, white);
      paint('M-4 5 Q9 -4 17 10 Q22 22 41 17 Q57 15 71 3 Q89 -12 120 -10', null, dark, 2.4);
      paint('M30 23 Q75 30 108 18 M28 18 Q43 11 56 19 Q63 24 72 16 ' +
        'Q80 8 89 12 Q97 17 106 9 Q111 4 116 5', null, dark, 1.4);
      paint('M36 21 Q43 15 48 20 M58 21 Q62 15 67 19 M77 17 Q82 12 86 15 ' +
        'M94 14 Q97 8 102 11', null, dark, 1.2);
      ctx.restore();
    }

    let start;
    let lastDraw = -Infinity;
    let frame;
    let pause;
    function animate(now) {
      if (start === undefined) start = now;
      const elapsed = now - start;
      if (elapsed >= crossingTime) {
        canvas.style.visibility = 'hidden';
        start = undefined;
        pause = window.setTimeout(() => { frame = window.requestAnimationFrame(animate); }, pauseTime);
        return;
      }
      if (now - lastDraw >= 32) {
        lastDraw = now;
        const progress = elapsed / crossingTime;
        const phase = elapsed * .008;
        const flightWidth = canvas.offsetWidth;
        const x = -flightWidth + (window.innerWidth + flightWidth) * progress;
        const y = window.innerHeight * (.22 + .1 * Math.sin(progress * Math.PI * 2));
        canvas.style.visibility = 'visible';
        canvas.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
        ctx.clearRect(0, 0, width, height);

        ctx.save();
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        const deer = Array.from({length: 3}, (_, i) => ({
          x: 25 + i * 110, y: 101 - i * 2.5 + Math.sin(phase + i * .8) * 4
        }));
        const sledX = 409;
        const sledY = 95 + Math.sin(phase * .52) * 4;
        for (let i = 0; i < deer.length; i++) {
          const from = deer[i];
          const target = deer[i + 1];
          const endX = target ? target.x + 15 : sledX;
          const endY = target ? target.y - 7 : sledY + 9;
          paint('M' + (from.x + 55) + ' ' + from.y +
            ' Q' + (endX - 17) + ' ' + (endY + 7 + Math.sin(phase + i) * 2) +
            ' ' + endX + ' ' + endY, null, dark, 1.5);
        }
        deer.forEach(({x, y}, i) => reindeer(x, y, phase + i * .8));
        const greeting = Math.max(0, Math.min(1, (progress - .39) / .2));
        const wave = Math.sin(Math.PI * greeting) *
          (.86 + .24 * Math.sin(greeting * Math.PI * 8));
        sleigh(sledX, sledY, phase, wave);
        ctx.restore();
      }
      frame = window.requestAnimationFrame(animate);
    }
    frame = window.requestAnimationFrame(animate);
    return {
      element,
      stop() {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(pause);
        element.remove();
      }
    };
  };
})();
