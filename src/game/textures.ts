import * as THREE from 'three';

export interface ProceduralTextures {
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
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createNoiseCanvas(
  baseHex: string,
  grainAlpha: number,
  size = 256,
  stripes = false
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < size * 18; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 2 + Math.random() * 6;
    const h = 2 + Math.random() * 6;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${grainAlpha})` : `rgba(0,0,0,${grainAlpha * 1.3})`;
    ctx.fillRect(x, y, w, h);
  }

  if (stripes) {
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }
  return c;
}

function createWoodCanvas(baseHex: string, darkHex: string, size = 256): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = darkHex;
  for (let i = 0; i < 65; i++) {
    const y = (i / 65) * size;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.globalAlpha = 0.16 + Math.random() * 0.25;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + (Math.random() - 0.5) * 14,
      size * 0.66,
      y + (Math.random() - 0.5) * 14,
      size,
      y + (Math.random() - 0.5) * 6
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return c;
}

function createTileCanvas(c1: string, c2: string, grout: string, grid = 4): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cell = size / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x * cell, y * cell, cell, cell);
      ctx.strokeStyle = grout;
      ctx.lineWidth = 3;
      ctx.strokeRect(x * cell, y * cell, cell, cell);
    }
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
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, c.width - 44, c.height - 44);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.font = 'bold 54px Cairo, sans-serif';
  ctx.fillText(title, c.width / 2, 68);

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
  ctx.fillStyle = '#0f5c31';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle fiberglass grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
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

  // Copper traces
  ctx.strokeStyle = '#3cb371';
  ctx.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    const x1 = 30 + Math.random() * 440;
    const y1 = 30 + Math.random() * 320;
    const x2 = x1 + (Math.random() - 0.5) * 180;
    const y2 = y1 + (Math.random() - 0.5) * 120;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Gold solder pads
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(x1, y1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x2, y2, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen markings
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('MEFAK-RD78', 24, 38);
  ctx.font = '16px monospace';
  ctx.fillText('C104  1000uF', 280, 120);
  ctx.fillText('R12   SPK-OUT', 48, 330);
  ctx.fillText('BAT+  6V DC', 330, 330);
  return c;
}

function createRadioDialCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, c.width, c.height);

  // Warm amber backlight frame
  ctx.strokeStyle = '#6b4f2b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  // FM / AM bands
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

  // Tuning needle
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(280, 12, 5, 104);
  return c;
}

function createSpeakerGrilleCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#09090b';
  for (let y = 12; y < 256; y += 14) {
    for (let x = 12; x < 256; x += 14) {
      ctx.beginPath();
      ctx.arc(x, y, 4.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(245, 166, 35, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  return c;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return c;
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

  // Geometric Egyptian kilim diamonds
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
  return c;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextures {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const all: THREE.CanvasTexture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // Asphalt with subtle Egyptian road lane dashes
  const asphaltCanvas = createNoiseCanvas('#2b2f36', 0.06, 512);
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = 'rgba(245, 200, 90, 0.45)';
  actx.fillRect(246, 20, 20, 120);
  actx.fillRect(246, 280, 20, 120);

  return {
    asphalt: reg(finalizeTexture(asphaltCanvas, aniso, 1, 6)),
    sidewalk: reg(finalizeTexture(createNoiseCanvas('#a89b87', 0.055, 256, true), aniso, 4, 8)),
    tileFloor: reg(finalizeTexture(createTileCanvas('#d8c7ad', '#cdb99b', '#9c8b73', 4), aniso, 3, 3)),
    kitchenTile: reg(finalizeTexture(createTileCanvas('#e2e8f0', '#b8cdd9', '#64748b', 4), aniso, 3, 3)),
    workshopFloor: reg(finalizeTexture(createNoiseCanvas('#57534e', 0.07, 256, true), aniso, 3, 3)),
    walnutWood: reg(finalizeTexture(createWoodCanvas('#5a321a', '#2c1508'), aniso)),
    workbenchWood: reg(finalizeTexture(createWoodCanvas('#8c582e', '#4d2c12'), aniso, 2, 1)),
    plasterOchre: reg(finalizeTexture(createNoiseCanvas('#c9a26d', 0.065, 256), aniso, 2, 2)),
    plasterWarm: reg(finalizeTexture(createNoiseCanvas('#d6b992', 0.055, 256), aniso, 2, 2)),
    plasterTeal: reg(finalizeTexture(createNoiseCanvas('#6b8f94', 0.06, 256), aniso, 2, 2)),
    plasterTerracotta: reg(finalizeTexture(createNoiseCanvas('#b86f52', 0.065, 256), aniso, 2, 2)),
    egyptianRug: reg(finalizeTexture(createRugCanvas(), aniso)),
    pcbBoard: reg(finalizeTexture(createPcbCanvas(), aniso)),
    radioDial: reg(finalizeTexture(createRadioDialCanvas(), aniso)),
    speakerGrille: reg(finalizeTexture(createSpeakerGrilleCanvas(), aniso)),
    contactShadow: reg(finalizeTexture(createContactShadowCanvas(), aniso)),
    signWorkshop: reg(
      finalizeTexture(
        createShopSign('#0f2342', '#f5a623', 'ورشة مِفَك', 'تصليح راديو وإلكترونيات', '#fbbf24', '#f8fafc'),
        aniso
      )
    ),
    signAhwa: reg(
      finalizeTexture(
        createShopSign('#4a1c11', '#eab308', 'قهوة المعلم', 'شاي • قهوة • سحلب • كركديه', '#fde68a', '#fef3c7'),
        aniso
      )
    ),
    signGrocery: reg(
      finalizeTexture(
        createShopSign('#14532d', '#facc15', 'بقالة البركة', 'جبن • فول • عيش • مشروبات', '#ffffff', '#fde047'),
        aniso
      )
    ),
    signBakery: reg(
      finalizeTexture(
        createShopSign('#78350f', '#fbbf24', 'فرن بلدي', 'عيش طازة سخن', '#fef3c7', '#fde68a'),
        aniso
      )
    ),
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
