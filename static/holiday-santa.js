(function () {
  'use strict';

  const originalUrl = '/holiday-scene-original.webp';
  const skyUrl = '/holiday-scene-sky.webp';

  function loadImage(url) {
    const image = new Image();
    image.src = url;
    return image.decode().then(() => image);
  }

  function drawTeam(canvas, original) {
    // Sample the supplied photograph itself so the sled and poses stay intact.
    const left = 54;
    const top = 88;
    canvas.width = 658;
    canvas.height = 190;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(original, left, top, canvas.width, canvas.height,
      0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const santaTrim = new Path2D(
      'M595 104 L612 105 L625 98 L633 94 L648 95 L655 104 ' +
      'L650 114 L642 123 L635 137 L627 154 L617 158 L614 151 ' +
      'L624 129 L613 127 L603 119 L594 119 Z'
    );
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const offset = (y * canvas.width + x) * 4;
        const [red, green, blue] = pixels.data.subarray(offset, offset + 3);
        const luminance = .21 * red + .72 * green + .07 * blue;
        const trim = x + left > 590 && y + top < 160 &&
          ctx.isPointInPath(santaTrim, x + left, y + top);
        // Keep the pale beard and fur trim, along with warm fabric and dark outlines.
        const alpha = trim ? 1 : Math.max(0, Math.min(1,
          Math.max((164 - luminance) / 35, (red - blue - 21) / 24)));
        pixels.data[offset + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }

  window.createHolidaySanta = function () {
    const element = document.createElement('div');
    element.style.display = 'contents';
    element.setAttribute('aria-hidden', 'true');
    const style = document.createElement('style');
    style.textContent = `
      body.um-holiday-scene { isolation:isolate; }
      .um-holiday-scenery { position:fixed; inset:0; z-index:-1; pointer-events:none;
        background:center / 100% 100% no-repeat url(${skyUrl}); }
      .um-holiday-scenery::after { content:''; position:absolute; inset:0;
        background:center / 100% 100% no-repeat url(${originalUrl});
        mask-image:linear-gradient(to bottom,#000 13%,transparent 18%,transparent 57%,#000 62%); }
      .um-holiday-team-flight { position:fixed; inset:0; overflow:hidden; z-index:9998;
        pointer-events:none; }
      .um-holiday-team { position:absolute; left:100%; top:13%; height:auto;
        width:clamp(210px,55vw,658px);
        animation:um-holiday-team-cross 26s linear infinite; }
      @keyframes um-holiday-team-cross {
        0% { transform:translate3d(0,9vh,0); }
        25% { transform:translate3d(calc((-100vw - 100%) * .25),3vh,0); }
        50% { transform:translate3d(calc((-100vw - 100%) * .5),16vh,0); }
        75% { transform:translate3d(calc((-100vw - 100%) * .75),25vh,0); }
        100% { transform:translate3d(calc(-100vw - 100%),14vh,0); }
      }
    `;
    const scenery = document.createElement('div');
    scenery.className = 'um-holiday-scenery';
    const flight = document.createElement('div');
    flight.className = 'um-holiday-team-flight';
    const team = document.createElement('canvas');
    team.className = 'um-holiday-team';
    Promise.all([loadImage(originalUrl), loadImage(skyUrl)]).then(([original]) => {
      if (!element.isConnected) return;
      drawTeam(team, original);
      flight.appendChild(team);
      element.append(style, scenery, flight);
      document.body.classList.add('um-holiday-scene');
    }).catch(() => { /* Keep the dashboard visible if an image cannot load. */ });
    return {
      element,
      stop() {
        element.remove();
        document.body.classList.remove('um-holiday-scene');
      }
    };
  };
})();
