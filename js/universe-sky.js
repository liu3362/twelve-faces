/* The sky behind the orbits and the universe ball. Build the distant layers
 * once from a fixed seed. Only the near stars need to twinkle every frame. */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function bell(x) { return Math.exp(-x * x); }

  // A repeating cloud of coarse wisps and fine dust, sampled at different
  // scales and warped below to break up the grid and the arms of the galaxy.
  function clouds(random) {
    var size = 512, field = new Float32Array(size * size);
    for (var step = 128, gain = 1; step >= 1; step /= 2, gain *= 0.67) {
      var n = size / step, grid = new Float32Array(n * n);
      for (var i = 0; i < grid.length; i++) grid[i] = (random() * 2 - 1) * gain;
      var blend = new Float32Array(step);
      for (i = 0; i < step; i++) { var t = i / step; blend[i] = t * t * (3 - 2 * t); }
      for (var y = 0; y < size; y++) {
        var top = Math.floor(y / step) * n, bottom = (top + n) % grid.length, v = blend[y % step];
        var left = (1 - v) * grid[top] + v * grid[bottom], offset = y * size;
        for (var col = 0; col < n; col++) {
          var next = (col + 1) % n, right = (1 - v) * grid[top + next] + v * grid[bottom + next];
          for (var j = 0; j < step; j++) field[offset++] += left + (right - left) * blend[j];
          left = right;
        }
      }
    }
    return function (x, y) {
      var ix = Math.floor(x), iy = Math.floor(y), row = (iy & 511) * size, next = ((iy + 1) & 511) * size;
      var a = ix & 511, b = (ix + 1) & 511, u = x - ix, v = y - iy;
      return (1 - v) * ((1 - u) * field[row + a] + u * field[row + b])
             + v * ((1 - u) * field[next + a] + u * field[next + b]);
    };
  }

  function band(u) { return 0.79 - 0.66 * u + 0.045 * Math.sin(7 * u + 0.5); }

  // The luminous band, with cooler gas on one side and a broken lane of
  // dust in front. Keep the space behind the ball and the timeline dark.
  function nebula(noise, width) {
    var height = Math.round(width * 0.6), c = canvas(width, height), g = c.getContext('2d');
    var img = g.createImageData(width, height), p = img.data, k = 0;
    var mid = new Float32Array(width), shade = new Float32Array(width), violet = new Float32Array(width);
    for (var x = 0; x < width; x++) {
      var u = x / width;
      mid[x] = band(u); shade[x] = bell((u - 0.35) * 4.35); violet[x] = bell((u - 0.9) * 4);
    }
    for (var y = 0; y < height; y++) {
      var v = y / height, Y = 610 * v, centre = 0.94 * bell((v - 0.5) * 2.95), bottom = 1 - 0.78 * bell((v - 1) * 8);
      for (x = 0; x < width; x++) {
        u = x / width;
        var X = 1060 * u;
        var flow = noise(0.47 * X, 0.56 * Y + 265), drift = noise(Y * 0.48 - 50, X * 0.43);
        var a = X + 40 * drift, b = Y + 30 * flow;
        var gas = noise(a, b), dust = noise(1.76 * a + 160, 1.9 * b + 22 * gas);
        var fine = noise(3.7 * X + 9 * gas, 3.7 * Y - 5 * dust);
        var d = v - mid[x] + 0.083 * flow + 0.047 * gas + 0.01 * dust;
        var cloud = Math.max(0, 0.77 + 0.44 * gas + 0.27 * dust + 0.11 * fine);
        var lane = 1 - 0.88 * bell((d + 0.016 * dust + 0.012 * drift) * 27);
        var weight = (1 - centre * shade[x]) * bottom;
        var haze = (0.62 + 0.2 * flow + 0.16 * gas) * bell(d * 2.7);
        var mist = cloud * cloud * lane * (0.28 * bell(d * 4.8) + 0.58 * bell(d * 10));
        var ice = bell((u - 0.72) * 3.9 + 0.36 * flow) * (0.85 + 0.12 * dust);
        var rose = bell((d - 0.053) * 14) * cloud * Math.max(0, 0.55 + drift * 0.6);
        var glow = (0.56 + 0.3 * flow) * violet[x] * bell((v - 0.86 - 0.08 * dust) * 5);
        p[k++] = 4 + 4 * v + 32 * glow + weight * (16 * haze + (69 - 46 * ice) * mist + 78 * rose);
        p[k++] = 7 + 5 * v + 18 * glow + weight * (22 * haze + (49 + 55 * ice) * mist + 21 * rose);
        p[k++] = 23 + 13 * v + 64 * glow + weight * (52 * haze + 123 * mist + 38 * rose);
        p[k++] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // An inclined disk. The spiral winds around a warm bulge, with a narrow
  // dark lane just inside each blue arm and denser star clusters along it.
  function galaxy(noise, random) {
    var c = canvas(512, 256), g = c.getContext('2d'), img = g.createImageData(512, 256), p = img.data;
    for (var y = 0, k = 0; y < 256; y++) {
      for (var x = 0; x < 512; x++, k += 4) {
        var u = x / 256 - 1, v = (y - 128) / 114, r = Math.sqrt(u * u + v * v);
        if (r >= 1) continue;
        var n = noise(1.8 * x, 3.5 * y), grain = noise(5 * x, 8 * y);
        var angle = Math.atan2(v, u) * 2 + 8.6 * Math.log(r + 0.14) + 0.58 * n;
        var arm = Math.pow(0.5 + 0.5 * Math.cos(angle), 3);
        var dust = 1 - 0.78 * Math.pow(0.5 + 0.5 * Math.cos(angle + 1.25 + grain * 0.45), 9);
        var fall = (1 - r) * (1 - r), disk = fall * Math.max(0, 0.87 + 0.48 * n + 0.26 * grain) * dust;
        var blue = disk * (0.29 + 1.48 * arm) * (0.65 + random());
        var star = random() < 0.06 * disk * (1 + 3 * arm) ? 140 * random() : 0;
        var core = 165 * bell(6.8 * r) + 190 * bell(25 * r) + 52 * disk + 48 * bell(3.7 * r);
        p[k] = core + 95 * blue + star;
        p[k + 1] = 0.77 * core + 125 * blue + star;
        p[k + 2] = 0.48 * core + 204 * blue + star;
        p[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function spark(rgb) {
    var c = canvas(80, 80), g = c.getContext('2d');
    var glow = g.createRadialGradient(40, 40, 0, 40, 40, 40);
    glow.addColorStop(0, '#fff'); glow.addColorStop(0.055, 'rgb(' + rgb + ')');
    glow.addColorStop(0.16, 'rgba(' + rgb + ',.34)'); glow.addColorStop(0.44, 'rgba(' + rgb + ',.09)');
    glow.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = glow; g.fillRect(0, 0, 80, 80);
    g.translate(40, 40); g.fillStyle = 'rgba(245,249,255,.62)';
    for (var i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(-1.4, 0); g.lineTo(0, i % 2 ? 34 : 25); g.lineTo(1.4, 0); g.fill(); g.rotate(TAU / 4);
    }
    return c;
  }

  function create(w, h, dpr) {
    var seed = 71209;
    function random() { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; }
    var noise = clouds(random), size = Math.min(2400, Math.max(1200, Math.round(Math.max(w, h) * dpr)));
    var sky = canvas(size, Math.round(size * 0.6)), g = sky.getContext('2d');
    g.drawImage(nebula(noise, Math.min(912, Math.ceil(size * 0.6))), 0, 0, sky.width, sky.height);
    // The right edge becomes the bottom on phones, under the time slider.
    var fade = g.createLinearGradient(size * 0.76, 0, size, 0);
    fade.addColorStop(0, 'rgba(5,9,29,0)'); fade.addColorStop(0.55, 'rgba(5,9,29,.22)'); fade.addColorStop(1, 'rgba(5,9,29,.74)');
    g.fillStyle = fade; g.fillRect(0, 0, sky.width, sky.height);
    var spiral = galaxy(noise, random);
    var sparks = [spark('138,188,255'), spark('205,189,255'), spark('255,214,168')];
    var stars = [], i;
    g.scale(size / 1500, size / 1500);
    g.fillStyle = '#d9e6ff';
    for (i = 0; i < 9500; i++) {
      var x = random(), y = i < 4100 ? random() : band(x) + (random() + random() + random() - 1.5) * 0.22;
      var f = Math.pow(random(), 5), s = 0.48 + 1.08 * f;
      g.globalAlpha = (i < 4100 ? 0.9 : 0.64) * (0.13 + random() * 0.47 + f * 0.36);
      g.fillRect(x * 1500, y * 900, s, s);
    }
    for (i = 0; i < 155; i++) {
      stars.push({ x: random(), y: random(), size: 6 + 23 * Math.pow(random(), 5), phase: TAU * random(),
        img: sparks[random() < 0.15 ? 2 : random() < 0.28 ? 1 : 0] });
    }

    return function draw(ctx, W, H, time, travel, zoom) {
      var S = Math.min(W, H), tall = H > W, dx = -S * 0.012 * travel;
      var margin = S * (0.017 + 0.035 * (zoom - 1));
      ctx.save();
      if (tall) ctx.transform(0, 1, 1, 0, 0, 0);
      ctx.drawImage(sky, -margin + (tall ? 0 : dx), -margin + (tall ? dx : 0), Math.max(W, H) + 2 * margin, S + 2 * margin);
      ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      function disk(x, y, width, height, rotation, alpha) {
        ctx.save(); ctx.translate(W * x + dx * 1.6, H * y);
        ctx.rotate(rotation + 0.024 * Math.sin(time * 0.07));
        ctx.globalAlpha = alpha;
        ctx.drawImage(spiral, -width * S / 2, -height * S / 2, width * S, height * S);
        ctx.restore();
      }
      // The ball nearly fills the left pane on landscape tablets. Keep the
      // bright core clear of its rim as the available sky narrows.
      var room = Math.max(0, Math.min(1, (W / H - 1.32) / 0.4));
      var portrait = H > W * 1.2, scale = portrait ? 1 : 0.68 + 0.32 * room;
      disk(portrait ? 0.24 : 0.087 + 0.038 * room, portrait ? 0.22 : 0.19 + 0.045 * room,
        0.42 * scale, 0.17 * scale, -0.36, 0.76);
      disk(tall ? 0.8 : 0.85, tall ? 0.767 : 0.71, 0.25, 0.047, 0.49, 0.53);
      if (W >= 1140 && room > 0) disk(0.62, 0.765, 0.095, 0.061, -0.65, 0.36 * room);
      var starScale = Math.min(1.25, S / 680) * (1 + 0.18 * (zoom - 1));
      for (var j = 0; j < stars.length; j++) {
        var st = stars[j], r = st.size * starScale;
        var sx = W * st.x + dx * (2 + st.size / 22), sy = H * st.y;
        ctx.globalAlpha = 0.69 + 0.24 * Math.sin(time * (0.53 + st.x * 0.8) + st.phase);
        ctx.drawImage(st.img, sx - r / 2, sy - r / 2, r, r);
      }
      ctx.restore();
    };
  }
  global.UniverseSky = { create: create };
})(window);
