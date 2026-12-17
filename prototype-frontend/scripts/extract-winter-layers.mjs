import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const ROOT = process.cwd();
const HERO_SRC = path.join(ROOT, 'src/assets/images/hero_winter_mountain_1796912841026.jpg');
const FOOTER_SRC = path.join(ROOT, 'src/assets/images/footer_snowy_field_1796912843203.jpg');

const HERO_OUT = path.join(ROOT, 'public/winter/hero');
const HERO_OPT = path.join(HERO_OUT, 'optimized');
const FOOTER_OUT = path.join(ROOT, 'public/winter/footer');

fs.mkdirSync(HERO_OPT, { recursive: true });
fs.mkdirSync(FOOTER_OUT, { recursive: true });

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function isSnowOrIce(r, g, b) {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const isAurora = r < 115 && g > r + 20;
  // Slightly wider snow/ice shadow acceptance so shaded blue mountain ridges never create drops
  return !isAurora && r > 105 && g > 145 && b > 185 && lum > 142;
}

function isDarkPineOrCabin(r, g, b) {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const isWarmCabin = r > 110 && r > b + 20;
  const isDarkBluePine = lum < 132 && b > r + 15;
  return isWarmCabin || isDarkBluePine;
}

function medianFilter(arr, radius) {
  const out = new Float32Array(arr.length);
  const win = [];
  for (let i = 0; i < arr.length; i++) {
    win.length = 0;
    for (let d = -radius; d <= radius; d++) {
      win.push(arr[clamp(i + d, 0, arr.length - 1)]);
    }
    win.sort((a, b) => a - b);
    out[i] = win[Math.floor(win.length / 2)];
  }
  return out;
}

async function run() {
  const { data, info } = await sharp(HERO_SRC)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const idx = (x, y) => (y * W + x) * 4;

  // 1. Save master.png & optimized master.webp
  await sharp(HERO_SRC).png({ compressionLevel: 9 }).toFile(path.join(HERO_OUT, 'master.png'));
  await sharp(HERO_SRC).webp({ quality: 86 }).toFile(path.join(HERO_OPT, 'master.webp'));

  // 2. Trace exact mountain skyline Y for every column x
  const rawSkyline = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    let foundY = H * 0.58;
    for (let y = 140; y < H * 0.72; y++) {
      const i = idx(x, y);
      if (isSnowOrIce(data[i], data[i + 1], data[i + 2])) {
        let count = 0;
        for (let dy = 0; dy < 12 && y + dy < H; dy++) {
          const j = idx(x, y + dy);
          if (isSnowOrIce(data[j], data[j + 1], data[j + 2])) count++;
        }
        if (count >= 9) {
          foundY = y;
          break;
        }
      }
    }
    rawSkyline[x] = foundY;
  }

  // Median-7 removes any 1–3px vertical drops while preserving crisp alpine summits
  const skyline = medianFilter(rawSkyline, 3);

  let minSkyY = H;
  let peakX = Math.floor(W / 2);
  for (let x = Math.floor(W * 0.3); x < Math.floor(W * 0.7); x++) {
    if (skyline[x] < minSkyY) {
      minSkyY = skyline[x];
      peakX = x;
    }
  }
  console.log(`Peak detected at x=${peakX}, y=${minSkyY}`);

  // 3. Trace village & pine-tree silhouette top Y for every column x (strictly bounded)
  const rawVillageTop = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const edgeFactor = Math.max(
      smoothstep(W * 0.21, W * 0.13, x),
      smoothstep(W * 0.79, W * 0.87, x)
    );
    const minAllowedY = Math.floor(H * (0.67 - 0.13 * edgeFactor));
    const startY = Math.floor(clamp(Math.max(skyline[x] + 45, minAllowedY), H * 0.54, H * 0.80));
    let foundY = H * 0.79;
    for (let y = startY; y < H * 0.86; y++) {
      const i = idx(x, y);
      if (isDarkPineOrCabin(data[i], data[i + 1], data[i + 2])) {
        let count = 0;
        for (let dy = 0; dy < 6 && y + dy < H; dy++) {
          const j = idx(x, y + dy);
          if (isDarkPineOrCabin(data[j], data[j + 1], data[j + 2])) count++;
        }
        if (count >= 3) {
          foundY = y;
          break;
        }
      }
    }
    rawVillageTop[x] = clamp(foundY, H * 0.54, H * 0.84);
  }

  // Expand cleanly above wooden cabin walls to keep their snow-capped roofs intact
  const villageWithRoofs = new Float32Array(rawVillageTop);
  for (let x = Math.floor(W * 0.22); x < Math.floor(W * 0.78); x++) {
    let minWarmY = H;
    for (let y = Math.floor(H * 0.70); y < Math.floor(H * 0.88); y++) {
      const i = idx(x, y);
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r > 115 && r > b + 28) {
        minWarmY = y;
        break;
      }
    }
    if (minWarmY < H) {
      villageWithRoofs[x] = Math.min(villageWithRoofs[x], Math.max(H * 0.70, minWarmY - 36));
    }
  }

  // Median-3 prevents any stray column spike while preserving sharp pine tips
  const cleanVillageTop = medianFilter(villageWithRoofs, 2);

  // 4. Foreground snowdrift curve (graceful rolling drift along bottom 12-18%)
  const fgSnowTop = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const u = x / W;
    const leftHill = Math.pow(Math.max(0, 1 - u / 0.44), 1.55) * 0.088;
    const rightHill = Math.pow(Math.max(0, (u - 0.60) / 0.40), 1.55) * 0.095;
    const subtleWave = Math.sin(u * Math.PI * 2.4 + 0.4) * 0.008;
    fgSnowTop[x] = H * (0.892 - leftHill - rightHill + subtleWave);
  }

  // Helper: sample guaranteed pure night-sky color above skyline[x]
  function sampleSkyColor(x, sy) {
    // Look 22..45px above ridge and take the darkest navy/aurora pixel so stars or snow edges never bleed in
    let bestR = 10, bestG = 32, bestB = 96;
    let bestLum = 999;
    for (let off = 18; off <= 42; off += 4) {
      const y = clamp(Math.floor(sy) - off, 12, H - 1);
      const i = idx(x, y);
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < bestLum) {
        bestLum = lum;
        bestR = r;
        bestG = g;
        bestB = b;
      }
    }
    return [bestR, bestG, bestB];
  }

  // --- LAYER 01: Sky & Aurora (clean background plate) ---
  const skyBuf = Buffer.alloc(W * H * 4);
  for (let x = 0; x < W; x++) {
    const sy = skyline[x];
    const [sr, sg, sb] = sampleSkyColor(x, sy);

    for (let y = 0; y < H; y++) {
      const di = idx(x, y);
      if (y < sy - 4) {
        skyBuf[di] = data[di];
        skyBuf[di + 1] = data[di + 1];
        skyBuf[di + 2] = data[di + 2];
        skyBuf[di + 3] = 255;
      } else {
        const t = smoothstep(sy - 4, sy + 42, y);
        const depthT = smoothstep(sy, H, y);
        const targetR = 8 * (1 - depthT) + 7 * depthT;
        const targetG = 28 * (1 - depthT) + 25 * depthT;
        const targetB = 88 * (1 - depthT) + 77 * depthT;
        skyBuf[di] = Math.round(sr * (1 - t) + targetR * t);
        skyBuf[di + 1] = Math.round(sg * (1 - t) + targetG * t);
        skyBuf[di + 2] = Math.round(sb * (1 - t) + targetB * t);
        skyBuf[di + 3] = 255;
      }
    }
  }

  await sharp(skyBuf, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(HERO_OUT, '01-sky-aurora.png'));
  await sharp(skyBuf, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(HERO_OUT, 'background-clean.png'));
  await sharp(skyBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(HERO_OPT, '01-sky-aurora.webp'));

  // Helper: smooth pale mountain-valley snow color right above villageTop[x]
  const rawValR = new Float32Array(W);
  const rawValG = new Float32Array(W);
  const rawValB = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const vy = Math.floor(cleanVillageTop[x]);
    const sy = Math.floor(skyline[x]);
    const sampleY = clamp(Math.max(sy + 14, vy - 26), 0, H - 1);
    const si = idx(x, sampleY);
    const r = data[si], g = data[si + 1], b = data[si + 2];
    if (isSnowOrIce(r, g, b)) {
      rawValR[x] = r;
      rawValG[x] = g;
      rawValB[x] = b;
    } else {
      rawValR[x] = 188;
      rawValG[x] = 228;
      rawValB[x] = 249;
    }
  }
  const valleyColorR = new Uint8Array(W);
  const valleyColorG = new Uint8Array(W);
  const valleyColorB = new Uint8Array(W);
  for (let x = 0; x < W; x++) {
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let dx = -24; dx <= 24; dx++) {
      const nx = clamp(x + dx, 0, W - 1);
      sr += rawValR[nx];
      sg += rawValG[nx];
      sb += rawValB[nx];
      cnt++;
    }
    valleyColorR[x] = Math.round(sr / cnt);
    valleyColorG[x] = Math.round(sg / cnt);
    valleyColorB[x] = Math.round(sb / cnt);
  }

  // --- LAYER 02: Distant Flanking Mountains (zero trees/cabins, zero central peak duplication) ---
  const distantBuf = Buffer.alloc(W * H * 4);
  for (let x = 0; x < W; x++) {
    const sy = skyline[x];
    const vy = cleanVillageTop[x];
    const leftMask = 1 - smoothstep(W * 0.25, W * 0.35, x);
    const rightMask = smoothstep(W * 0.65, W * 0.75, x);
    const flankMask = Math.max(leftMask, rightMask);

    for (let y = 0; y < H; y++) {
      const di = idx(x, y);
      const ridgeAlpha = smoothstep(sy - 1.5, sy + 1.5, y);
      const bottomMask = 1 - smoothstep(H * 0.80, H * 0.92, y);
      const alpha = Math.round(255 * flankMask * ridgeAlpha * bottomMask);

      if (y < vy - 14) {
        distantBuf[di] = data[di];
        distantBuf[di + 1] = data[di + 1];
        distantBuf[di + 2] = data[di + 2];
      } else {
        const t = smoothstep(vy - 14, vy + 4, y);
        const mistT = smoothstep(vy, H * 0.9, y);
        const tr = valleyColorR[x] * (1 - mistT * 0.35) + 216 * (mistT * 0.35);
        const tg = valleyColorG[x] * (1 - mistT * 0.35) + 241 * (mistT * 0.35);
        const tb = valleyColorB[x] * (1 - mistT * 0.35) + 253 * (mistT * 0.35);
        distantBuf[di] = Math.round(data[di] * (1 - t) + tr * t);
        distantBuf[di + 1] = Math.round(data[di + 1] * (1 - t) + tg * t);
        distantBuf[di + 2] = Math.round(data[di + 2] * (1 - t) + tb * t);
      }
      distantBuf[di + 3] = alpha;
    }
  }

  await sharp(distantBuf, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(HERO_OUT, '02-distant-mountains.png'));
  await sharp(distantBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(path.join(HERO_OPT, '02-distant-mountains.webp'));

  // --- LAYER 03: Monumental Central Mountain Range (occludes headline, zero trees/cabins) ---
  const mainMtnBuf = Buffer.alloc(W * H * 4);
  for (let x = 0; x < W; x++) {
    const sy = skyline[x];
    const vy = cleanVillageTop[x];
    const centerMask =
      smoothstep(W * 0.22, W * 0.34, x) * (1 - smoothstep(W * 0.66, W * 0.78, x));

    for (let y = 0; y < H; y++) {
      const di = idx(x, y);
      const ridgeAlpha = smoothstep(sy - 1.2, sy + 1.2, y);
      const valleyFloorSupport = smoothstep(H * 0.64, H * 0.78, y);
      const horizMask = Math.max(centerMask, valleyFloorSupport);
      const alpha = Math.round(255 * ridgeAlpha * horizMask);

      if (y < vy - 14) {
        mainMtnBuf[di] = data[di];
        mainMtnBuf[di + 1] = data[di + 1];
        mainMtnBuf[di + 2] = data[di + 2];
      } else {
        const t = smoothstep(vy - 14, vy + 4, y);
        const mistT = smoothstep(vy, H, y);
        const targetR = valleyColorR[x] * (1 - mistT * 0.45) + 224 * (mistT * 0.45);
        const targetG = valleyColorG[x] * (1 - mistT * 0.45) + 244 * (mistT * 0.45);
        const targetB = valleyColorB[x] * (1 - mistT * 0.45) + 254 * (mistT * 0.45);
        mainMtnBuf[di] = Math.round(data[di] * (1 - t) + targetR * t);
        mainMtnBuf[di + 1] = Math.round(data[di + 1] * (1 - t) + targetG * t);
        mainMtnBuf[di + 2] = Math.round(data[di + 2] * (1 - t) + targetB * t);
      }
      mainMtnBuf[di + 3] = alpha;
    }
  }

  await sharp(mainMtnBuf, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(HERO_OUT, '03-main-mountains.png'));
  await sharp(mainMtnBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 98 })
    .toFile(path.join(HERO_OPT, '03-main-mountains.webp'));

  // --- LAYER 04: Winter Village & Snow-Covered Pine Trees ---
  const villageBuf = Buffer.alloc(W * H * 4);
  for (let x = 0; x < W; x++) {
    const vy = cleanVillageTop[x];
    for (let y = 0; y < H; y++) {
      const di = idx(x, y);
      const alpha = Math.round(255 * smoothstep(vy - 2, vy + 2.5, y));
      villageBuf[di] = data[di];
      villageBuf[di + 1] = data[di + 1];
      villageBuf[di + 2] = data[di + 2];
      villageBuf[di + 3] = alpha;
    }
  }

  await sharp(villageBuf, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(HERO_OUT, '04-village-trees.png'));
  await sharp(villageBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(path.join(HERO_OPT, '04-village-trees.webp'));

  // --- LAYER 05: Foreground Rolling Snowdrift ---
  const fgBuf = Buffer.alloc(W * H * 4);
  for (let x = 0; x < W; x++) {
    const fy = fgSnowTop[x];
    for (let y = 0; y < H; y++) {
      const di = idx(x, y);
      const alpha = Math.round(255 * smoothstep(fy - 4, fy + 6, y));
      fgBuf[di] = data[di];
      fgBuf[di + 1] = data[di + 1];
      fgBuf[di + 2] = data[di + 2];
      fgBuf[di + 3] = alpha;
    }
  }

  await sharp(fgBuf, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(HERO_OUT, '05-foreground-snow.png'));
  await sharp(fgBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(path.join(HERO_OPT, '05-foreground-snow.webp'));

  // --- FOOTER ASSET ---
  await sharp(FOOTER_SRC)
    .webp({ quality: 86 })
    .toFile(path.join(FOOTER_OUT, 'snowy-fields.webp'));
  await sharp(FOOTER_SRC)
    .png({ compressionLevel: 9 })
    .toFile(path.join(FOOTER_OUT, 'snowy-fields.png'));

  console.log('Re-extracted all 5 clean alpha layers + footer WebP!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
