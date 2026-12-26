// Procedural PBR texture generator inside Baku Psychoscript.
// Generates tileable Albedo (sRGB), Roughness (linear), and Sobel Normal (linear)
// Float32 buffers packed straight into Blender images so export.glb embeds real PNGs.

import bpy from 'bpy';

function hash2(x, y, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u, v, freq, seed) {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const wrap = (i) => ((i % freq) + freq) % freq;
  const n00 = hash2(wrap(x0), wrap(y0), seed);
  const n10 = hash2(wrap(x0 + 1), wrap(y0), seed);
  const n01 = hash2(wrap(x0), wrap(y0 + 1), seed);
  const n11 = hash2(wrap(x0 + 1), wrap(y0 + 1), seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTile(u, v, seed) {
  return (
    tileNoise(u, v, 8, seed) * 0.5 +
    tileNoise(u, v, 16, seed + 17) * 0.28 +
    tileNoise(u, v, 32, seed + 43) * 0.14 +
    tileNoise(u, v, 64, seed + 89) * 0.08
  );
}

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function createImage(name, size, floatData, isColor) {
  const existing = bpy.data.images.get(name);
  if (existing) bpy.data.images.remove(existing);
  const img = bpy.data.images.new(name, { width: size, height: size, alpha: true, float_buffer: false });
  img.colorspace_settings.name = isColor ? 'sRGB' : 'Non-Color';
  img.pixels.foreach_set(floatData);
  img.pack();
  return img;
}

function buildNormalFromHeight(height, size, strength) {
  const out = new Float32Array(size * size * 4);
  const at = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * size + x) * 4;
      out[idx] = nx * 0.5 + 0.5;
      out[idx + 1] = ny * 0.5 + 0.5;
      out[idx + 2] = nz * 0.5 + 0.5;
      out[idx + 3] = 1.0;
    }
  }
  return out;
}

export function generateTextureSet(prefix, size, opts) {
  const {
    baseRgb,
    varRgb,
    roughBase,
    roughRange,
    seed,
    panelGrid = 0,
    brushed = false,
    foil = false,
    rivetCorners = false,
    normalScale = 2.0,
  } = opts;

  const albedo = new Float32Array(size * size * 4);
  const rough = new Float32Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let n = fbmTile(u, v, seed);
      if (brushed) {
        const streak = tileNoise(u * 0.25, v * 4.0, 32, seed + 101) * 0.7 + tileNoise(u, v * 12, 8, seed + 211) * 0.3;
        n = n * 0.25 + streak * 0.75;
      }
      if (foil) {
        const crinkle = Math.abs(fbmTile(u, v, seed + 55) - 0.5) * 2.0;
        const fine = Math.abs(tileNoise(u, v, 24, seed + 99) - 0.5) * 2.0;
        n = clamp01(1.0 - (crinkle * 0.7 + fine * 0.3) * 1.45);
      }

      let seamMask = 0;
      let rivetMask = 0;
      if (panelGrid > 0) {
        const pu = (u * panelGrid) % 1;
        const pv = (v * panelGrid) % 1;
        const du = Math.min(pu, 1 - pu);
        const dv = Math.min(pv, 1 - pv);
        const d = Math.min(du, dv);
        if (d < 0.018) {
          seamMask = clamp01(1.0 - d / 0.018);
        }
        if (rivetCorners) {
          const rx = Math.abs(du - 0.055);
          const ry = Math.abs(dv - 0.055);
          const rd = Math.sqrt(rx * rx + ry * ry);
          if (rd < 0.016) rivetMask = clamp01(1.0 - rd / 0.016);
        }
      }

      const noiseAmp = foil ? 0.65 : brushed ? 0.14 : 0.16;
      const seamDepth = 0.42;
      const hVal = clamp01(0.5 + (n - 0.5) * noiseAmp - seamMask * seamDepth - rivetMask * 0.24);
      height[y * size + x] = hVal;

      const grime = seamMask * 0.20 + rivetMask * 0.10;
      const t = (n - 0.5) * 2.0;
      const r = clamp01(baseRgb[0] + varRgb[0] * t - grime);
      const g = clamp01(baseRgb[1] + varRgb[1] * t - grime * 0.96);
      const b = clamp01(baseRgb[2] + varRgb[2] * t - grime * 0.92);

      const idx = (y * size + x) * 4;
      albedo[idx] = r;
      albedo[idx + 1] = g;
      albedo[idx + 2] = b;
      albedo[idx + 3] = 1.0;

      const rv = clamp01(roughBase + (n - 0.5) * roughRange + seamMask * 0.22);
      rough[idx] = rv;
      rough[idx + 1] = rv;
      rough[idx + 2] = rv;
      rough[idx + 3] = 1.0;
    }
  }

  const normal = buildNormalFromHeight(height, size, normalScale);

  return {
    albedo: createImage(`${prefix}_albedo`, size, albedo, true),
    roughness: createImage(`${prefix}_roughness`, size, rough, false),
    normal: createImage(`${prefix}_normal`, size, normal, false),
  };
}
