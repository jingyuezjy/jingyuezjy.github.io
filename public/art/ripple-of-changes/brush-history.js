// The score records the sketch's wave births and a sample of its connection
// curves up to the opening event. To reproduce the score, restart with seed
// 6256, skip all stampPaint calls, and run advancePainting(125 / 60) until
// event 883 and an empty scheduler. Log each Wave's birth frame, type, rounded
// center, RGB, maxR, speed and wobbleSeed, and every eighth Conn's birth frame,
// type (3), rounded endpoints, RGB and signed bend (percent of chord length).
// Repaint the history on fresh paper at startup, then let the sketch carry on.
function paintBrushHistory(layer, state) {
  const ctx = layer.drawingContext;
  const width = layer.width;
  const height = layer.height;
  const paper = ctx.createImageData(width, height);
  const pixels = paper.data;
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 252;
    pixels[i + 1] = 248;
    pixels[i + 2] = 242;
    pixels[i + 3] = 255;
  }

  let seed = 6256;
  function roll() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  let red, green, blue;

  // Scan along the long axis of an elliptical brush. The narrow end caps and
  // soft, subpixel edges keep the small strokes legible on a high-DPI display.
  function dab(x, y, dx, dy, length, thickness, opacity) {
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const major = horizontal ? dx : dy;
    const slope = (horizontal ? dy : dx) / major;
    const center = horizontal ? x : y;
    const cross = horizontal ? y : x;
    const radius = Math.max(0.5, Math.abs(major) * length * 0.5);
    const half = thickness * 0.5 / Math.abs(major);
    const start = Math.max(0, Math.ceil(center - radius));
    const end = Math.min((horizontal ? width : height) - 1, Math.floor(center + radius));
    for (let u = start; u <= end; u++) {
      const t = (u - center) / radius;
      const v = cross + (u - center) * slope;
      const span = half * Math.sqrt(1 - t * t);
      const lo = Math.max(0, Math.ceil(v - span - 0.5));
      const hi = Math.min((horizontal ? height : width) - 1, Math.floor(v + span + 0.5));
      let index = (horizontal ? lo * width + u : u * width + lo) * 4;
      const stride = horizontal ? width * 4 : 4;
      for (let k = lo; k <= hi; k++, index += stride) {
        const a = opacity * Math.min(1, 2 * span, span + 0.5 - Math.abs(k - v));
        pixels[index] += (red - pixels[index]) * a;
        pixels[index + 1] += (green - pixels[index + 1]) * a;
        pixels[index + 2] += (blue - pixels[index + 2]) * a;
      }
    }
  }

  for (const [frame, kind, x, y, hex, a, b, c] of state.score) {
    const pigment = parseInt(hex, 16);
    // A little neutral pigment gives the accumulated brushwork a softer tone.
    const ink = 0.79;
    red = (pigment >> 16) * ink + 158 * (1 - ink);
    green = ((pigment >> 8) & 255) * ink + 151 * (1 - ink);
    blue = (pigment & 255) * ink + 149 * (1 - ink);
    const age = state.frame - frame;
    if (kind === 3) {
      // A sampled co-activity curve bundles the deposited paint from its
      // lifetime. Sample the actual quadratic and align the brush to its slope.
      const vx = a - x, vy = b - y;
      const bendX = -vy * c / 100, bendY = vx * c / 100;
      const count = Math.min(110, age);
      for (let n = 0; n < count; n++) {
        const t = roll();
        const bow = 2 * t * (1 - t);
        // The live nodes travel during a curve's lifetime. Scatter the dry
        // dabs around its initial path so neighboring deposits blend together.
        const drift = 16 * bow;
        const px = x + t * vx + bow * bendX + (roll() - 0.5) * drift;
        const py = y + t * vy + bow * bendY + (roll() - 0.5) * drift;
        const tx = vx + (2 - 4 * t) * bendX, ty = vy + (2 - 4 * t) * bendY;
        const magnitude = Math.sqrt(tx * tx + ty * ty);
        if (magnitude < 0.01) continue;
        const size = (1 + 2.8 * Math.sin(t * Math.PI)) * (0.4 + 0.6 * roll());
        dab(px, py, tx / magnitude, ty / magnitude, size * (3 + 2 * roll()), size * 0.65, 0.12 + 0.16 * roll());
      }
    } else {
      // Waves expand at the same radial speed as Wave.update. Bursts alternate
      // long and short radii; issue events wobble as in Wave.stampPaint.
      const maxR = a, radialSpeed = b * 1.8, wobbleSeed = c;
      const end = Math.min(maxR, radialSpeed * age);
      for (let r = 8; r < end; r += radialSpeed * 0.88) {
        const life = 1 - r / maxR;
        const count = Math.floor(3 + 4 * life);
        for (let n = 0; n < count; n++) {
          const angle = roll() * 2 * Math.PI;
          const dx = Math.cos(angle), dy = Math.sin(angle);
          let radius = r + (roll() - 0.5) * 3;
          if (kind === 1) radius = r * (Math.floor(angle * 10) % 2 === 0 ? 1.08 : 0.92);
          if (kind === 2) radius += Math.sin(angle * 5 + (frame + r / radialSpeed) * 0.08 + wobbleSeed) * r * 0.12;
          const size = 2 + 2 * life;
          dab(x + dx * radius, y + dy * radius, -dy, dx, size * (3 + 2 * roll()), size * (0.4 + 0.4 * roll()), life * 0.34);
        }
      }
    }
  }
  ctx.putImageData(paper, 0, 0);
}
