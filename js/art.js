/* Пиксельная графика. Всё рисуется кодом на холсте 192×256 и растягивается без сглаживания.
   Свет: сцена притемняется целиком, потом в темноте «вырезаются» ступенчатые пятна света,
   а неоновые объекты добавляют свечение поверх (режим lighter). */
E13.art = (() => {
  const W = 192, H = 256;
  const FONT = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111',
    '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001111', ':': '000010000010000', '?': '111001011000010',
    'I': '111010010010111', 'V': '101101101101010', 'X': '101101010101101', '-': '000000111000000',
    'N': '101111111111101', 'A': '010101111101101', 'B': '110101110101110', 'L': '100100100100111', 'E': '111100111100111',
    'T': '111010010010010', 'O': '010101101101010', 'K': '101101110101101', 'C': '011100100100011',
    'U': '101101101101111', ' ': '000000000000000'
  };

  let ctx, lights = [], glows = [];
  const mask = document.createElement('canvas');
  mask.width = W; mask.height = H;
  const mx = mask.getContext('2d');

  const p = {
    W, H,
    r(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); },
    frame(x, y, w, h, c) { this.r(x, y, w, 1, c); this.r(x, y + h - 1, w, 1, c); this.r(x, y, 1, h, c); this.r(x + w - 1, y, 1, h, c); },
    /* объёмный блок: светлая кромка сверху-слева, тень снизу-справа */
    box(x, y, w, h, c, hi, lo) {
      this.r(x, y, w, h, c);
      this.r(x, y, w, 1, hi); this.r(x, y, 1, h, hi);
      this.r(x, y + h - 1, w, 1, lo); this.r(x + w - 1, y, 1, h, lo);
    },
    circ(cx, cy, rad, c) {
      for (let y = -rad; y <= rad; y++) {
        const half = Math.floor(Math.sqrt(rad * rad - y * y));
        this.r(cx - half, cy + y, half * 2 + 1, 1, c);
      }
    },
    ring(cx, cy, rad, c) {
      for (let a = 0; a < 6.29; a += 1 / (rad * 1.4)) this.r(Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), 1, 1, c);
    },
    line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) this.r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, c);
    },
    txt(x, y, str, c, s = 1) {
      [...String(str)].forEach((ch, i) => {
        const g = FONT[ch] || FONT['?'];
        for (let k = 0; k < 15; k++) if (g[k] === '1') this.r(x + i * 4 * s + (k % 3) * s, y + Math.floor(k / 3) * s, s, s, c);
      });
    },
    /* детерминированный «шум», чтобы текстуры не мерцали между кадрами */
    speckle(x, y, w, h, c, density, seed = 1) {
      let n = seed * 9301;
      const count = Math.floor(w * h * density);
      for (let i = 0; i < count; i++) {
        n = (n * 16807 + 7) % 2147483647;
        const px = x + (n % w);
        n = (n * 16807 + 7) % 2147483647;
        this.r(px, y + (n % h), 1, 1, c);
      }
    },
    image(img, x, y) { ctx.drawImage(img, x, y); },
    light(x, y, rad, power = 1) { lights.push({ x, y, rad, power }); },
    glow(x, y, rad, rgb, a = 0.25) { glows.push({ x, y, rad, rgb, a }); },

    /* ---------- общие детали интерьера ---------- */
    wall(base, seam, dark, style = 'brick') {
      this.r(0, 0, W, 184, base);
      if (style === 'brick') {
        for (let y = 0; y < 184; y += 12) {
          this.r(0, y, W, 1, seam);
          for (let x = (y / 12) % 2 ? 0 : 12; x < W; x += 24) this.r(x, y, 1, 12, seam);
        }
      } else if (style === 'panel') {
        for (let x = 0; x < W; x += 32) { this.r(x, 0, 2, 184, seam); this.r(x + 2, 0, 1, 184, dark); }
        this.r(0, 40, W, 2, seam); this.r(0, 134, W, 3, seam);
        for (let x = 4; x < W; x += 32) { this.r(x, 44, 1, 1, dark); this.r(x + 24, 44, 1, 1, dark); }
      } else if (style === 'paper') {
        for (let x = 4; x < W; x += 16) {
          this.r(x, 0, 6, 184, seam);
          for (let y = 8; y < 184; y += 18) this.r(x + 2, y, 2, 2, dark);
        }
      }
      this.speckle(0, 0, W, 184, dark, 0.035, 3);
      this.r(0, 0, W, 8, dark);
      this.r(0, 180, W, 4, dark);
    },
    floor(a, b, line) {
      this.r(0, 184, W, 72, a);
      for (let y = 184, h = 9, row = 0; y < 256; y += h, h += 4, row++) {
        const step = 28 + row * 10;
        for (let i = -5; i < 6; i++) if ((i + row) % 2 === 0) this.r(96 + i * step - step / 2, y, step, h, b);
        this.r(0, y, W, 1, line);
      }
      this.speckle(0, 184, W, 72, line, 0.03, 9);
    },
    door(x, y, w, h, open, accent = '#5ff2e0') {
      this.r(x - 4, y - 4, w + 8, h + 4, '#0b101c');
      this.frame(x - 3, y - 3, w + 6, h + 3, '#3d5578');
      if (open) {
        this.r(x, y, w, h, '#0e3b46');
        this.r(x + 4, y + 4, w - 8, h - 4, '#1a6c72');
        this.r(x + 9, y + 10, w - 18, h - 10, '#8ff8ea');
        this.r(x, y, 4, h, '#1c2942');
        this.glow(x + w / 2, y + h / 2, w, '95,242,224', 0.35);
        this.light(x + w / 2, y + h / 2, w * 1.7);
      } else {
        this.box(x, y, w, h, '#26375a', '#48639a', '#121a2d');
        this.box(x + 4, y + 5, w - 8, h / 2 - 8, '#1f2d4b', '#121a2d', '#3d5578');
        this.box(x + 4, y + h / 2 + 2, w - 8, h / 2 - 7, '#1f2d4b', '#121a2d', '#3d5578');
        this.r(x + w - 8, y + h / 2 - 3, 4, 5, '#c9d6ee');
      }
      const led = open ? accent : '#ff4d6d';
      this.r(x + w / 2 - 3, y - 9, 6, 3, led);
      this.glow(x + w / 2, y - 8, 12, open ? '95,242,224' : '255,77,109', 0.4);
    },
    lamp(x, y, rgb = '255,194,103', on = true) {
      this.r(x, 0, 1, y, '#0b101c');
      this.r(x - 6, y, 13, 3, '#3d5578'); this.r(x - 4, y - 2, 9, 2, '#26375a');
      this.r(x - 3, y + 3, 7, 2, on ? '#fff1cf' : '#3a3f4d');
      if (on) { this.glow(x, y + 5, 26, rgb, 0.22); this.light(x, y + 40, 92, 0.9); }
    },
    table(x, y, w, h) {
      this.box(x, y, w, 6, '#5a4636', '#836750', '#2e2119');
      this.r(x + 3, y + 6, 4, h - 6, '#3d2e23'); this.r(x + w - 7, y + 6, 4, h - 6, '#3d2e23');
      this.r(x, y + h, w, 2, 'rgba(0,0,0,.4)');
    },
    paper(x, y, w = 10, h = 12) {
      this.r(x + 1, y + 1, w, h, 'rgba(0,0,0,.45)');
      this.r(x, y, w, h, '#cfd8e6');
      for (let i = 3; i < h - 2; i += 2) this.r(x + 2, y + i, w - 4 - (i % 3), 1, '#63708a');
      this.glow(x + w / 2, y + h / 2, 9, '200,225,255', 0.12);
    }
  };

  /* Мигающий маркер на важных объектах (скрытые предметы его не получают) */
  function glint(x, y, t, seed) {
    const k = (Math.floor(t / 180) + seed * 3) % 11;
    if (k > 3) return;
    const s = k === 1 || k === 2 ? 2 : 1;
    ctx.fillStyle = '#bffff6';
    ctx.fillRect(x - s, y, s * 2 + 1, 1);
    ctx.fillRect(x, y - s, 1, s * 2 + 1);
  }

  function render(canvas, room, state, t) {
    ctx = canvas.getContext('2d');
    lights = []; glows = [];
    ctx.imageSmoothingEnabled = false;
    room.paint(p, state, t);

    mx.globalCompositeOperation = 'source-over';
    mx.clearRect(0, 0, W, H);
    mx.fillStyle = `rgba(3,5,16,${typeof room.dark === 'function' ? room.dark(state) : room.dark || 0.55})`;
    mx.fillRect(0, 0, W, H);
    mx.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const flick = 1 + Math.sin(t / 137 + l.x) * 0.012;
      for (let i = 0; i < 5; i++) {
        mx.fillStyle = `rgba(0,0,0,${0.26 * l.power})`;
        mx.beginPath();
        mx.arc(l.x, l.y, l.rad * flick * (1 - i * 0.17), 0, 6.2832);
        mx.fill();
      }
    }
    ctx.drawImage(mask, 0, 0);

    ctx.globalCompositeOperation = 'lighter';
    for (const g of glows) {
      const pulse = 0.85 + Math.sin(t / 600 + g.x * 0.1) * 0.15;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = `rgba(${g.rgb},${g.a * pulse * 0.3})`;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.rad * (1 - i * 0.3), 0, 6.2832);
        ctx.fill();
      }
    }
    /* пылинки в воздухе */
    ctx.fillStyle = 'rgba(170,200,255,.22)';
    for (let i = 0; i < 22; i++) {
      const x = (i * 47 + Math.sin(t / 2300 + i) * 9 + 192) % W;
      const y = (i * 89 + t / (130 + i * 9)) % H;
      ctx.fillRect(x | 0, y | 0, 1, 1);
    }
    ctx.globalCompositeOperation = 'source-over';

    room.spots.forEach((s, i) => {
      if (!s.glint || (s.show && !s.show(state))) return;
      const [x, y, w] = s.r;
      glint(x + w - 4, y + 4, t, i);
    });
  }

  return { W, H, render, painter: p, useContext(c) { ctx = c; } };
})();
