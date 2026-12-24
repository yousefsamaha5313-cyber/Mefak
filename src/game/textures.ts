import * as THREE from 'three';
import { MEFAK_BRAND } from '../data/branding';

export interface ProceduralTextures {
  // Existing SRGB albedo maps (preserved for full compatibility)
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  tileFloor: THREE.CanvasTexture;
  kitchenTile: THREE.CanvasTexture;
  workshopFloor: THREE.CanvasTexture;
  walnutWood: THREE.CanvasTexture;
  workbenchWood: THREE.CanvasTexture;
  plasterOchre: THREE.CanvasTexture;
  plasterWarm: THREE.CanvasTexture;
  plasterTeal: THREE.CanvasTexture;
  plasterTerracotta: THREE.CanvasTexture;
  egyptianRug: THREE.CanvasTexture;
  pcbBoard: THREE.CanvasTexture;
  radioDial: THREE.CanvasTexture;
  speakerGrille: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  signWorkshop: THREE.CanvasTexture;
  signAhwa: THREE.CanvasTexture;
  signGrocery: THREE.CanvasTexture;
  signBakery: THREE.CanvasTexture;
  officialLogo: THREE.Texture;

  // New PBR normal / roughness / detail maps
  asphaltNormal: THREE.DataTexture;
  asphaltRough: THREE.CanvasTexture;
  sidewalkNormal: THREE.DataTexture;
  plasterNormal: THREE.DataTexture;
  plasterRough: THREE.CanvasTexture;
  tileNormal: THREE.DataTexture;
  woodNormal: THREE.DataTexture;
  brickAlbedo: THREE.CanvasTexture;
  brickNormal: THREE.DataTexture;
  corrugatedAlbedo: THREE.CanvasTexture;
  corrugatedNormal: THREE.DataTexture;
  railingAlpha: THREE.CanvasTexture;
  curbStripe: THREE.CanvasTexture;
  menuChalkboard: THREE.CanvasTexture;
  tvBroadcast: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  palmBark: THREE.CanvasTexture;
  palmBarkNormal: THREE.DataTexture;
  faceToneA: THREE.CanvasTexture;
  faceToneB: THREE.CanvasTexture;
  faceToneC: THREE.CanvasTexture;
  posterEgypt: THREE.CanvasTexture;
  speakerNormal: THREE.DataTexture;
  licensePlate: THREE.CanvasTexture;
  shutterAlbedo: THREE.CanvasTexture;
  shutterNormal: THREE.DataTexture;
  dispose: () => void;
}

// Deterministic pseudo-random so textures look consistent and richly layered
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeSRGB(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function finalizeLinear(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Sobel heightfield-to-tangent-space normal map generator (linear space). */
function heightCanvasToNormal(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);

      const i = (y * w + x) * 4;
      out[i] = Math.round((dX * invLen * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createWeatheredPlaster(
  baseRgb: [number, number, number],
  seed: number,
  size = 256
): { albedo: HTMLCanvasElement; height: HTMLCanvasElement; rough: HTMLCanvasElement } {
  const rand = mulberry32(seed);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d4d4d4'; // matte stucco ~0.83
  rctx.fillRect(0, 0, size, size);

  // Broad stucco trowel blotches
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 8 + rand() * 34;
    const delta = (rand() - 0.5) * 32;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, delta > 0 ? `rgba(255,248,232,0.09)` : `rgba(38,28,18,0.1)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const hv = Math.round(128 + delta * 1.4);
    hctx.fillStyle = `rgba(${hv},${hv},${hv},0.22)`;
    hctx.beginPath();
    hctx.arc(x, y, rad * 0.65, 0, Math.PI * 2);
    hctx.fill();
  }

  // Fine sand/cement grit
  for (let i = 0; i < size * 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(20,16,12,0.09)';
    ctx.fillRect(x, y, s, s);
    const rv = rand() > 0.5 ? 235 : 195;
    rctx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
    rctx.fillRect(x, y, s + 1, s + 1);
  }

  // Vertical rainwater drip streaks & Egyptian street dust near bottom
  for (let i = 0; i < 22; i++) {
    const x = rand() * size;
    const hLen = 28 + rand() * 110;
    const w = 3 + rand() * 11;
    const grad = ctx.createLinearGradient(x, 0, x, hLen);
    grad.addColorStop(0, 'rgba(50,38,28,0.18)');
    grad.addColorStop(1, 'rgba(50,38,28,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, hLen);
  }
  const dustGrad = ctx.createLinearGradient(0, size * 0.65, 0, size);
  dustGrad.addColorStop(0, 'rgba(92,74,52,0)');
  dustGrad.addColorStop(1, 'rgba(72,56,38,0.28)');
  ctx.fillStyle = dustGrad;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  // Subtle hairline plaster cracks
  ctx.strokeStyle = 'rgba(42,30,22,0.28)';
  hctx.strokeStyle = 'rgba(35,35,35,0.6)';
  for (let i = 0; i < 6; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.lineWidth = 0.8 + rand() * 0.9;
    hctx.lineWidth = 1.6;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(cx, cy);
    hctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (rand() - 0.5) * 26;
      cy += rand() * 22;
      ctx.lineTo(cx, cy);
      hctx.lineTo(cx, cy);
    }
    ctx.stroke();
    hctx.stroke();
  }

  return { albedo: c, height: hc, rough: rc };
}

function createExposedBrick(size = 256): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const rand = mulberry32(4411);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  // Mortar background
  ctx.fillStyle = '#9c9284';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#404040';
  hctx.fillRect(0, 0, size, size);

  const rows = 12;
  const cols = 6;
  const bh = size / rows;
  const bw = size / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + off + 2;
      const by = r * bh + 2;
      const rr = 148 + Math.floor((rand() - 0.5) * 46);
      const gg = 74 + Math.floor((rand() - 0.5) * 26);
      const bb = 50 + Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(bx, by, bw - 4, bh - 4);
      const hv = 175 + Math.floor((rand() - 0.5) * 45);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(bx, by, bw - 4, bh - 4);
      // Slight chip
      if (rand() < 0.25) {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(bx + rand() * (bw - 12), by + rand() * (bh - 8), 8, 4);
      }
    }
  }
  return { albedo: c, height: hc };
}

function createAsphaltSet(size = 512): {
  albedo: HTMLCanvasElement;
  height: HTMLCanvasElement;
  rough: HTMLCanvasElement;
} {
  const rand = mulberry32(991);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e0e0e0';
  rctx.fillRect(0, 0, size, size);

  // Subtle dusty edges + darker tire tracks
  const edgeL = ctx.createLinearGradient(0, 0, 95, 0);
  edgeL.addColorStop(0, 'rgba(138,118,88,0.45)');
  edgeL.addColorStop(1, 'rgba(138,118,88,0)');
  ctx.fillStyle = edgeL;
  ctx.fillRect(0, 0, 95, size);
  const edgeR = ctx.createLinearGradient(size, 0, size - 95, 0);
  edgeR.addColorStop(0, 'rgba(138,118,88,0.45)');
  edgeR.addColorStop(1, 'rgba(138,118,88,0)');
  ctx.fillStyle = edgeR;
  ctx.fillRect(size - 95, 0, 95, size);

  // Subtle tire polish paths (lower roughness)
  [125, 195, 315, 385].forEach((tx) => {
    ctx.fillStyle = 'rgba(12,14,18,0.16)';
    ctx.fillRect(tx - 18, 0, 36, size);
    rctx.fillStyle = 'rgba(145,145,145,0.45)';
    rctx.fillRect(tx - 18, 0, 36, size);
  });

  // Aggregate stone speckle
  for (let i = 0; i < size * 55; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2;
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(210,205,195,0.085)' : 'rgba(10,12,16,0.14)';
    ctx.fillRect(x, y, s, s);
    const hv = light ? 158 : 102;
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, y, s, s);
  }

  // Tar cracks
  ctx.strokeStyle = 'rgba(14,15,18,0.65)';
  hctx.strokeStyle = '#1d1d1d';
  for (let i = 0; i < 8; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.lineWidth = 1.6;
    hctx.lineWidth = 2.4;
    ctx.beginPath();
    hctx.beginPath();
    ctx.moveTo(x, y);
    hctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (rand() - 0.5) * 42;
      y += (rand() - 0.3) * 46;
      ctx.lineTo(x, y);
      hctx.lineTo(x, y);
    }
    ctx.stroke();
    hctx.stroke();
  }

  // Organic damp/puddle roughness patches for realistic rain & specular variation
  for (let i = 0; i < 14; i++) {
    const px = 65 + rand() * (size - 130);
    const py = rand() * size;
    const pr = 22 + rand() * 52;
    const pg = rctx.createRadialGradient(px, py, 2, px, py, pr);
    pg.addColorStop(0, 'rgba(38,38,38,0.68)');
    pg.addColorStop(0.65, 'rgba(92,92,92,0.38)');
    pg.addColorStop(1, 'rgba(200,200,200,0)');
    rctx.fillStyle = pg;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  // Faded Egyptian road dashed centerline
  ctx.fillStyle = 'rgba(232, 192, 92, 0.62)';
  for (let dy = 20; dy < size; dy += 160) {
    ctx.fillRect(248, dy, 16, 86);
  }
  return { albedo: c, height: hc, rough: rc };
}

function createSidewalkSet(size = 256): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const rand = mulberry32(3321);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const grid = 4;
  const cell = size / grid;
  ctx.fillStyle = '#6f6557';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#383838';
  hctx.fillRect(0, 0, size, size);

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const tint = Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${176 + tint},${164 + tint},${146 + tint})`;
      ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
      const hv = 195 + Math.floor((rand() - 0.5) * 18);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    }
  }
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,238,0.08)' : 'rgba(42,35,28,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }
  return { albedo: c, height: hc };
}

function createWoodSet(baseHex: string, darkHex: string, seed = 77): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const rand = mulberry32(seed);
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#909090';
  hctx.fillRect(0, 0, size, size);

  // Subtle plank seams
  for (let py = 0; py < size; py += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, py, size, 2);
    hctx.fillStyle = '#252525';
    hctx.fillRect(0, py, size, 3);
  }

  for (let i = 0; i < 85; i++) {
    const y = (i / 85) * size;
    const w = 1 + rand() * 3.2;
    ctx.strokeStyle = darkHex;
    ctx.lineWidth = w;
    ctx.globalAlpha = 0.14 + rand() * 0.25;
    hctx.strokeStyle = rand() > 0.5 ? '#6e6e6e' : '#b2b2b2';
    hctx.lineWidth = w;
    const cy1 = y + (rand() - 0.5) * 14;
    const cy2 = y + (rand() - 0.5) * 14;
    const ey = y + (rand() - 0.5) * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, cy1, size * 0.66, cy2, size, ey);
    ctx.stroke();
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.bezierCurveTo(size * 0.33, cy1, size * 0.66, cy2, size, ey);
    hctx.stroke();
  }
  ctx.globalAlpha = 1;
  return { albedo: c, height: hc };
}

function createTileSet(c1: string, c2: string, grout: string, grid = 4): {
  albedo: HTMLCanvasElement;
  height: HTMLCanvasElement;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;
  const cell = size / grid;
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#2c2c2c';
  hctx.fillRect(0, 0, size, size);
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
      // Subtle ceramic sheen diagonal
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.moveTo(x * cell + 3, y * cell + 3);
      ctx.lineTo(x * cell + cell * 0.6, y * cell + 3);
      ctx.lineTo(x * cell + 3, y * cell + cell * 0.6);
      ctx.closePath();
      ctx.fill();
      hctx.fillStyle = '#dadada';
      hctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);
    }
  }
  return { albedo: c, height: hc };
}

function createCorrugatedMetal(): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const hImg = hctx.createImageData(size, size);
  const rand = mulberry32(501);
  for (let y = 0; y < size; y++) {
    const wave = Math.sin((y / size) * Math.PI * 2 * 18) * 0.5 + 0.5;
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const rust = rand() < 0.015 ? 25 : 0;
      const v = Math.round(92 + wave * 52 + (rand() - 0.5) * 10);
      img.data[i] = Math.min(255, v + rust);
      img.data[i + 1] = Math.max(0, v - Math.floor(rust * 0.3));
      img.data[i + 2] = Math.max(0, v + 4 - rust);
      img.data[i + 3] = 255;
      const hv = Math.round(wave * 255);
      hImg.data[i] = hv;
      hImg.data[i + 1] = hv;
      hImg.data[i + 2] = hv;
      hImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  hctx.putImageData(hImg, 0, 0);
  return { albedo: c, height: hc };
}

function createRailingAlpha(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = '#1f2937';
  // Top & bottom iron bars
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 114, 256, 14);
  // Vertical pickets & classic Egyptian diamond scrollwork
  for (let x = 16; x < 256; x += 32) {
    ctx.fillRect(x - 4, 0, 8, 128);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 16, 22);
    ctx.lineTo(x + 28, 64);
    ctx.lineTo(x + 16, 106);
    ctx.lineTo(x + 4, 64);
    ctx.closePath();
    ctx.stroke();
  }
  return c;
}

function createCurbStripe(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#18181b' : '#eab308';
    ctx.fillRect(i * 64, 0, 64, 64);
  }
  // Dust scuffing so it looks authentically Egyptian
  const g = ctx.createLinearGradient(0, 32, 0, 64);
  g.addColorStop(0, 'rgba(130,108,76,0)');
  g.addColorStop(1, 'rgba(92,74,52,0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 32, 256, 32);
  return c;
}

function createAwningStripe(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#991b1b' : '#f3e7cf';
    ctx.fillRect(i * 32, 0, 32, 256);
  }
  const weave = ctx.createLinearGradient(0, 0, 0, 256);
  weave.addColorStop(0, 'rgba(0,0,0,0.2)');
  weave.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  weave.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = weave;
  ctx.fillRect(0, 0, 256, 256);
  return c;
}

function createPalmBark(): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const rand = mulberry32(2048);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = 128;
  hc.height = 256;
  const hctx = hc.getContext('2d')!;

  ctx.fillStyle = '#5c4028';
  ctx.fillRect(0, 0, 128, 256);
  hctx.fillStyle = '#555555';
  hctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? '#6e4e32' : '#4a321e';
    ctx.fillRect(0, y, 128, 12);
    ctx.fillStyle = 'rgba(20,12,6,0.5)';
    ctx.fillRect(0, y + 12, 128, 4);
    hctx.fillStyle = '#d0d0d0';
    hctx.fillRect(0, y, 128, 10);
    // Diamond bark stubs
    for (let x = (y % 32) / 2; x < 128; x += 24) {
      ctx.fillStyle = `rgba(140,108,74,${0.3 + rand() * 0.3})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12, y + 6);
      ctx.lineTo(x, y + 14);
      ctx.lineTo(x - 10, y + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  return { albedo: c, height: hc };
}

function createMenuChalkboard(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#182420';
  ctx.fillRect(0, 0, 384, 512);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 366, 494);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 332, 460);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 38px Cairo, sans-serif';
  ctx.fillText('قائمة المشروبات', 192, 82);

  const items = [
    ['شاي كشري / بالنعناع', '10 ج'],
    ['قهوة تركي سادة/مظبوط', '15 ج'],
    ['سحلب سخن بالمكسرات', '25 ج'],
    ['كركديه ساقع', '15 ج'],
    ['ينسون / قرفة', '12 ج'],
    ['مية ساقعة', '8 ج'],
  ];
  ctx.font = '600 24px Cairo, sans-serif';
  items.forEach(([name, price], i) => {
    const y = 148 + i * 54;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(name, 332, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(price, 52, y);
  });
  return c;
}

function createTvBroadcast(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 180;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 180);
  g.addColorStop(0, '#0f294a');
  g.addColorStop(0.55, '#1d4ed8');
  g.addColorStop(1, '#091529');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 320, 180);
  // Subtle Nile skyline silhouettes on screen
  ctx.fillStyle = 'rgba(255,212,120,0.22)';
  ctx.beginPath();
  ctx.arc(240, 62, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#07111e';
  [20, 60, 110, 165, 200, 260].forEach((bx, idx) => {
    ctx.fillRect(bx, 75 + (idx % 3) * 14, 28, 75);
  });
  // News ticker band
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 146, 320, 34);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('سهرة القاهرة — أحلى مساء', 160, 169);
  return c;
}

function createEgyptPoster(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 304);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(22, 22, 212, 82);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 34px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('شاي العروسة', 128, 75);
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.arc(128, 195, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px Cairo, sans-serif';
  ctx.fillText('أصل المزاج', 128, 204);
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 20px Cairo, sans-serif';
  ctx.fillText('متوفر في البقالة', 128, 286);
  return c;
}

function createFaceTexture(skinHex: string, hasMustache: boolean, hasBeard: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // Warm cheek & forehead shading
  const cheekL = ctx.createRadialGradient(90, 152, 4, 90, 152, 34);
  cheekL.addColorStop(0, 'rgba(165,78,56,0.22)');
  cheekL.addColorStop(1, 'rgba(165,78,56,0)');
  ctx.fillStyle = cheekL;
  ctx.fillRect(50, 118, 80, 70);
  const cheekR = ctx.createRadialGradient(166, 152, 4, 166, 152, 34);
  cheekR.addColorStop(0, 'rgba(165,78,56,0.22)');
  cheekR.addColorStop(1, 'rgba(165,78,56,0)');
  ctx.fillStyle = cheekR;
  ctx.fillRect(126, 118, 80, 70);

  // Eyebrows
  ctx.fillStyle = '#1d1612';
  ctx.fillRect(78, 96, 36, 9);
  ctx.fillRect(142, 96, 36, 9);

  // Eyes (sclera + dark iris + glint)
  [96, 160].forEach((ex) => {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, 119, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d1e14';
    ctx.beginPath();
    ctx.arc(ex, 119, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 119, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 2.5, 116.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,18,12,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(ex, 119, 15, 9, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  });

  // Subtle nose bridge shadow
  ctx.fillStyle = 'rgba(85,48,30,0.25)';
  ctx.beginPath();
  ctx.moveTo(128, 114);
  ctx.lineTo(118, 155);
  ctx.lineTo(138, 155);
  ctx.closePath();
  ctx.fill();

  // Lips
  ctx.fillStyle = '#8b4e42';
  ctx.beginPath();
  ctx.ellipse(128, 180, 22, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42,18,14,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(106, 180);
  ctx.lineTo(150, 180);
  ctx.stroke();

  if (hasMustache) {
    ctx.fillStyle = '#1b1410';
    ctx.beginPath();
    ctx.moveTo(128, 162);
    ctx.quadraticCurveTo(106, 158, 96, 174);
    ctx.quadraticCurveTo(112, 172, 128, 170);
    ctx.quadraticCurveTo(144, 172, 160, 174);
    ctx.quadraticCurveTo(150, 158, 128, 162);
    ctx.fill();
  }

  if (hasBeard) {
    ctx.fillStyle = 'rgba(28,22,18,0.68)';
    ctx.beginPath();
    ctx.arc(128, 186, 54, 0.15, Math.PI - 0.15);
    ctx.fill();
  }
  return c;
}

function createShopSign(
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  textColor: string,
  subColor: string
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#0c0d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, c.width - 44, c.height - 44);

  // Subtle corner screws
  ctx.fillStyle = '#cbd5e1';
  [[32, 32], [480, 32], [32, 128], [480, 128]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.font = 'bold 54px Cairo, sans-serif';
  ctx.fillText(title, c.width / 2, 66);

  ctx.fillStyle = subColor;
  ctx.font = '600 24px Cairo, sans-serif';
  ctx.fillText(subtitle, c.width / 2, 118);
  return c;
}

function createPcbCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(1978);
  ctx.fillStyle = '#0e5b32';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  for (let y = 0; y < 384; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#3cb371';
  ctx.lineWidth = 5;
  for (let i = 0; i < 28; i++) {
    const x1 = 30 + rand() * 440;
    const y1 = 30 + rand() * 320;
    const x2 = x1 + (rand() - 0.5) * 180;
    const y2 = y1 + (rand() - 0.5) * 120;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(x1, y1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x2, y2, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('MEFAK-RD78 REV.B', 24, 38);
  ctx.font = '16px monospace';
  ctx.fillText('C104  1000uF 25V', 260, 120);
  ctx.fillText('R12   SPK-OUT', 48, 330);
  ctx.fillText('BAT+  6V DC', 330, 330);
  return c;
}

function createRadioDialCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#12151a';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#927038';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FM', 22, 42);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('MW', 22, 92);

  for (let x = 72; x < 480; x += 10) {
    const tall = (x - 72) % 50 === 0;
    ctx.strokeStyle = tall ? '#fbbf24' : '#94a3b8';
    ctx.lineWidth = tall ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, tall ? 26 : 36);
    ctx.lineTo(x, 54);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, tall ? 76 : 86);
    ctx.lineTo(x, 102);
    ctx.stroke();
  }

  ctx.fillStyle = '#fde68a';
  ctx.font = '14px monospace';
  ['88', '92', '96', '100', '104', '108'].forEach((n, idx) => {
    ctx.fillText(n, 72 + idx * 78, 22);
  });
  ctx.fillStyle = '#cbd5e1';
  ['530', '700', '900', '1100', '1400', '1600'].forEach((n, idx) => {
    ctx.fillText(n, 68 + idx * 76, 118);
  });

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(280, 12, 5, 104);
  return c;
}

function createSpeakerGrilleSet(): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = 256;
  hc.height = 256;
  const hctx = hc.getContext('2d')!;

  ctx.fillStyle = '#202226';
  ctx.fillRect(0, 0, 256, 256);
  hctx.fillStyle = '#e0e0e0';
  hctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#08080a';
  hctx.fillStyle = '#181818';
  for (let y = 12; y < 256; y += 14) {
    for (let x = 12; x < 256; x += 14) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      hctx.beginPath();
      hctx.arc(x, y, 4.5, 0, Math.PI * 2);
      hctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(217,156,58,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  return { albedo: c, height: hc };
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.24)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function createLicensePlate(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  // Classic Egyptian blue top strip
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(4, 4, 248, 42);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('مـصـر   EGYPT', 128, 33);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px Cairo, monospace';
  ctx.fillText('ق ن ط  ٤٨٢', 128, 96);
  return c;
}

function createShutterSet(): { albedo: HTMLCanvasElement; height: HTMLCanvasElement } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;
  const slats = 18;
  const sh = size / slats;
  const rand = mulberry32(707);
  for (let i = 0; i < slats; i++) {
    const y = i * sh;
    const tone = 82 + Math.floor((rand() - 0.5) * 16);
    const g = ctx.createLinearGradient(0, y, 0, y + sh);
    g.addColorStop(0, `rgb(${tone + 18},${tone + 20},${tone + 24})`);
    g.addColorStop(0.55, `rgb(${tone},${tone + 3},${tone + 8})`);
    g.addColorStop(1, `rgb(${tone - 28},${tone - 26},${tone - 22})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, size, sh);
    const hg = hctx.createLinearGradient(0, y, 0, y + sh);
    hg.addColorStop(0, '#c8c8c8');
    hg.addColorStop(0.8, '#888888');
    hg.addColorStop(1, '#262626');
    hctx.fillStyle = hg;
    hctx.fillRect(0, y, size, sh);
  }
  return { albedo: c, height: hc };
}

function createRugCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, 476, 348);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 6;
  ctx.strokeRect(44, 44, 424, 296);

  for (let i = 0; i < 3; i++) {
    const cx = 136 + i * 120;
    const cy = 192;
    ctx.fillStyle = i === 1 ? '#1e3a5f' : '#b45309';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 82);
    ctx.lineTo(cx + 58, cy);
    ctx.lineTo(cx, cy + 82);
    ctx.lineTo(cx - 58, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 32);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 32);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.fill();
  }
  // Subtle woven thread lines
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }
  return c;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextures {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const all: THREE.Texture[] = [];
  const reg = <T extends THREE.Texture>(t: T): T => {
    all.push(t);
    return t;
  };

  const asphaltSet = createAsphaltSet(512);
  const sidewalkSet = createSidewalkSet(256);
  const homeTileSet = createTileSet('#d9c7ab', '#cbb494', '#8f7d64', 4);
  const kitchenTileSet = createTileSet('#dde4ea', '#b6cbd9', '#5f7082', 4);
  const workshopTileSet = createSidewalkSet(256);
  const walnutSet = createWoodSet('#5c341a', '#2b1508', 77);
  const benchSet = createWoodSet('#8f5930', '#4a2a11', 91);
  const ochreSet = createWeatheredPlaster([202, 162, 108], 101);
  const warmSet = createWeatheredPlaster([216, 189, 148], 202);
  const tealSet = createWeatheredPlaster([108, 144, 148], 303);
  const terraSet = createWeatheredPlaster([184, 112, 82], 404);
  const brickSet = createExposedBrick(256);
  const corrSet = createCorrugatedMetal();
  const palmSet = createPalmBark();
  const spkSet = createSpeakerGrilleSet();

  // Slightly darken workshop concrete albedo
  const wCtx = workshopTileSet.albedo.getContext('2d')!;
  wCtx.fillStyle = 'rgba(42,38,34,0.62)';
  wCtx.fillRect(0, 0, 256, 256);

  return {
    asphalt: reg(finalizeSRGB(asphaltSet.albedo, aniso, 1, 8)),
    asphaltNormal: reg(heightCanvasToNormal(asphaltSet.height, 2.2, 1, 8)),
    asphaltRough: reg(finalizeLinear(asphaltSet.rough, aniso, 1, 8)),

    sidewalk: reg(finalizeSRGB(sidewalkSet.albedo, aniso, 3, 14)),
    sidewalkNormal: reg(heightCanvasToNormal(sidewalkSet.height, 2.6, 3, 14)),

    tileFloor: reg(finalizeSRGB(homeTileSet.albedo, aniso, 3, 3)),
    tileNormal: reg(heightCanvasToNormal(homeTileSet.height, 2.0, 3, 3)),
    kitchenTile: reg(finalizeSRGB(kitchenTileSet.albedo, aniso, 3, 3)),
    workshopFloor: reg(finalizeSRGB(workshopTileSet.albedo, aniso, 3, 3)),

    walnutWood: reg(finalizeSRGB(walnutSet.albedo, aniso)),
    woodNormal: reg(heightCanvasToNormal(walnutSet.height, 1.8)),
    workbenchWood: reg(finalizeSRGB(benchSet.albedo, aniso, 2, 1)),

    plasterOchre: reg(finalizeSRGB(ochreSet.albedo, aniso, 2, 2)),
    plasterWarm: reg(finalizeSRGB(warmSet.albedo, aniso, 2, 2)),
    plasterTeal: reg(finalizeSRGB(tealSet.albedo, aniso, 2, 2)),
    plasterTerracotta: reg(finalizeSRGB(terraSet.albedo, aniso, 2, 2)),
    plasterNormal: reg(heightCanvasToNormal(ochreSet.height, 2.2, 2, 2)),
    plasterRough: reg(finalizeLinear(ochreSet.rough, aniso, 2, 2)),

    brickAlbedo: reg(finalizeSRGB(brickSet.albedo, aniso, 3, 2)),
    brickNormal: reg(heightCanvasToNormal(brickSet.height, 3.0, 3, 2)),

    corrugatedAlbedo: reg(finalizeSRGB(corrSet.albedo, aniso, 1, 1)),
    corrugatedNormal: reg(heightCanvasToNormal(corrSet.height, 3.4, 1, 1)),

    railingAlpha: reg(finalizeSRGB(createRailingAlpha(), aniso, 2, 1)),
    curbStripe: reg(finalizeSRGB(createCurbStripe(), aniso, 18, 1)),
    menuChalkboard: reg(finalizeSRGB(createMenuChalkboard(), aniso)),
    tvBroadcast: reg(finalizeSRGB(createTvBroadcast(), aniso)),
    awningStripe: reg(finalizeSRGB(createAwningStripe(), aniso, 2, 1)),
    palmBark: reg(finalizeSRGB(palmSet.albedo, aniso, 1, 3)),
    palmBarkNormal: reg(heightCanvasToNormal(palmSet.height, 2.8, 1, 3)),

    faceToneA: reg(finalizeSRGB(createFaceTexture('#c68c60', true, false), aniso)),
    faceToneB: reg(finalizeSRGB(createFaceTexture('#b37a50', false, true), aniso)),
    faceToneC: reg(finalizeSRGB(createFaceTexture('#cf9a70', false, false), aniso)),
    posterEgypt: reg(finalizeSRGB(createEgyptPoster(), aniso)),

    egyptianRug: reg(finalizeSRGB(createRugCanvas(), aniso)),
    pcbBoard: reg(finalizeSRGB(createPcbCanvas(), aniso)),
    radioDial: reg(finalizeSRGB(createRadioDialCanvas(), aniso)),
    speakerGrille: reg(finalizeSRGB(spkSet.albedo, aniso)),
    speakerNormal: reg(heightCanvasToNormal(spkSet.height, 2.6)),
    contactShadow: reg(finalizeSRGB(createContactShadowCanvas(), aniso)),
    licensePlate: reg(finalizeSRGB(createLicensePlate(), aniso)),
    shutterAlbedo: (() => {
      const s = createShutterSet();
      return reg(finalizeSRGB(s.albedo, aniso));
    })(),
    shutterNormal: (() => {
      const s = createShutterSet();
      return reg(heightCanvasToNormal(s.height, 3.0));
    })(),
    signWorkshop: reg(
      finalizeSRGB(
        createShopSign('#080a0f', '#f5a623', 'ورشة مِفَك', 'تصليح راديو وإلكترونيات', '#fbbf24', '#f8fafc'),
        aniso
      )
    ),
    officialLogo: (() => {
      const tex = new THREE.TextureLoader().load(MEFAK_BRAND.logoUrl);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = aniso;
      return reg(tex);
    })(),
    signAhwa: reg(
      finalizeSRGB(
        createShopSign('#4a1c11', '#eab308', 'قهوة المعلم', 'شاي • قهوة • سحلب • كركديه', '#fde68a', '#fef3c7'),
        aniso
      )
    ),
    signGrocery: reg(
      finalizeSRGB(
        createShopSign('#14532d', '#facc15', 'بقالة البركة', 'جبن • فول • عيش • مشروبات', '#ffffff', '#fde047'),
        aniso
      )
    ),
    signBakery: reg(
      finalizeSRGB(
        createShopSign('#78350f', '#fbbf24', 'فرن بلدي', 'عيش طازة سخن', '#fef3c7', '#fde68a'),
        aniso
      )
    ),
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
