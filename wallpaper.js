// Pure helpers for the desktop wallpaper colours (no Electron needed, so they can be tested).

// bmp is a BGRA bitmap. box is [x0, x1, y0, y1] as fractions of the width and height.
function average(bmp, w, h, box) {
  const x0 = Math.floor(box[0] * w), x1 = Math.max(x0 + 1, Math.ceil(box[1] * w));
  const y0 = Math.floor(box[2] * h), y1 = Math.max(y0 + 1, Math.ceil(box[3] * h));
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = y0; y < Math.min(y1, h); y++) {
    for (let x = x0; x < Math.min(x1, w); x++) {
      const k = (y * w + x) * 4;
      b += bmp[k]; g += bmp[k + 1]; r += bmp[k + 2]; n++;
    }
  }
  return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : [20, 22, 34];
}

// The three colours behind the left, middle and right of the island (top centre of the screen).
function islandColors(bmp, w, h) {
  return [average(bmp, w, h, [0.26, 0.40, 0, 0.1]), average(bmp, w, h, [0.44, 0.56, 0, 0.1]), average(bmp, w, h, [0.60, 0.74, 0, 0.1])];
}

module.exports = { average, islandColors };
