import * as THREE from 'three';
import { FLAVORS } from '../game/flavors';
import type { BaseFlavorId } from '../game/types';

/**
 * Procedural CanvasTexture generator for ice cream scoops, toppings, obstacles, and board trays.
 * Zero external files, guaranteed sRGB color space for albedo maps and linear space for bump maps.
 */

export interface TextureLibrary {
  scoopAlbedo: Record<BaseFlavorId, THREE.CanvasTexture>;
  rainbowAlbedo: THREE.CanvasTexture;
  scoopBump: THREE.CanvasTexture;
  waffleAlbedo: THREE.CanvasTexture;
  waffleBump: THREE.CanvasTexture;
  chocolateBarrierAlbedo: THREE.CanvasTexture;
  iceAlbedo: THREE.CanvasTexture;
  caramelAlbedo: THREE.CanvasTexture;
  marbleAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeColorTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function buildScoopBump(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rng = makeRng(4242);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle hand-scooped swirl bands
  for (let i = 0; i < 28; i++) {
    const y = (i / 28) * size;
    const grad = ctx.createLinearGradient(0, y, 0, y + 12);
    const v = 110 + Math.floor(rng() * 38);
    grad.addColorStop(0, `rgb(${v},${v},${v})`);
    grad.addColorStop(0.5, 'rgb(160,160,160)');
    grad.addColorStop(1, `rgb(${v},${v},${v})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) {
      ctx.lineTo(x, y + Math.sin((x / size) * Math.PI * 4 + i * 0.7) * 5);
    }
    ctx.lineTo(size, y + 10);
    ctx.lineTo(0, y + 10);
    ctx.closePath();
    ctx.fill();
  }

  // Soft aerated cream dimples
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.5 + rng() * 5;
    const shade = rng() > 0.5 ? 185 : 90;
    const grad = ctx.createRadialGradient(x, y, 0.2, x, y, r);
    grad.addColorStop(0, `rgba(${shade},${shade},${shade},0.22)`);
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeDataTex(c, maxAniso);
}

function buildFlavorAlbedo(flavor: BaseFlavorId, maxAniso: number): THREE.CanvasTexture {
  const info = FLAVORS[flavor];
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rng = makeRng(flavor.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17));

  // Base creamy gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, info.color);
  grad.addColorStop(0.55, info.color);
  grad.addColorStop(1, info.secondaryColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle marble swirl ribbons
  ctx.save();
  ctx.globalAlpha = flavor === 'caramel' || flavor === 'raspberry' || flavor === 'mango' ? 0.52 : 0.28;
  ctx.strokeStyle = info.secondaryColor;
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 5 + rng() * 9;
    ctx.beginPath();
    const baseY = (i / 7) * size;
    for (let x = 0; x <= size; x += 8) {
      const y = baseY + Math.sin((x / size) * Math.PI * 2 * 2 + i * 1.4) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Flavor-specific inclusions
  if (flavor === 'vanilla') {
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = 'rgba(72, 46, 30, 0.55)';
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, 0.8 + rng() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (flavor === 'mint') {
    for (let i = 0; i < 110; i++) {
      ctx.save();
      ctx.translate(rng() * size, rng() * size);
      ctx.rotate(rng() * Math.PI);
      ctx.fillStyle = '#361E14';
      ctx.fillRect(-3 - rng() * 3, -1.5, 6 + rng() * 5, 3 + rng() * 2);
      ctx.restore();
    }
  } else if (flavor === 'cookies') {
    for (let i = 0; i < 130; i++) {
      ctx.save();
      ctx.translate(rng() * size, rng() * size);
      ctx.rotate(rng() * Math.PI);
      ctx.fillStyle = rng() > 0.25 ? '#2B1F1B' : '#4E3D37';
      const w = 4 + rng() * 9;
      const h = 4 + rng() * 7;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
  } else if (flavor === 'strawberry' || flavor === 'raspberry') {
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = flavor === 'strawberry' ? 'rgba(255, 232, 238, 0.45)' : 'rgba(130, 12, 48, 0.35)';
      ctx.beginPath();
      ctx.ellipse(rng() * size, rng() * size, 1.5, 2.5, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (flavor === 'pistachio' || flavor === 'matcha') {
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(65, 95, 35, 0.4)' : 'rgba(235, 245, 210, 0.35)';
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, 1 + rng() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (flavor === 'bubblegum') {
    const dots = ['#8BE9FD', '#FFE66D', '#FFFFFF', '#FF6B9E'];
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = dots[i % dots.length];
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, 2 + rng() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (flavor === 'chocolate') {
    ctx.strokeStyle = '#331A11';
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 10; i++) {
      ctx.lineWidth = 4 + rng() * 5;
      ctx.beginPath();
      const x0 = rng() * size;
      ctx.moveTo(x0, 0);
      ctx.bezierCurveTo(x0 + 40, 80, x0 - 40, 170, x0 + 20, size);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (flavor === 'blueberry') {
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = 'rgba(42, 52, 128, 0.38)';
      ctx.beginPath();
      ctx.arc(rng() * size, rng() * size, 2.5 + rng() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (flavor === 'caramel' || flavor === 'mango') {
    ctx.strokeStyle = info.accentColor;
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < 8; i++) {
      ctx.lineWidth = 3 + rng() * 4;
      ctx.beginPath();
      const y0 = rng() * size;
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(85, y0 - 25, 170, y0 + 25, size, y0 - 10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  return finalizeColorTex(c, maxAniso);
}

function buildRainbowAlbedo(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const stripes = ['#FF6B8A', '#FFB84D', '#FFE066', '#69D6B0', '#6BA8FF', '#B784F7'];
  const h = size / stripes.length;
  for (let i = 0; i < stripes.length; i++) {
    ctx.fillStyle = stripes[i];
    ctx.fillRect(0, i * h, size, h + 2);
  }
  // White cream highlights
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(size * 0.5, i * h + h * 0.5, size * 0.55, 4, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTex(c, maxAniso);
}

function buildWaffleTextures(maxAniso: number): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const cA = document.createElement('canvas');
  cA.width = size; cA.height = size;
  const ctxA = cA.getContext('2d')!;

  const cB = document.createElement('canvas');
  cB.width = size; cB.height = size;
  const ctxB = cB.getContext('2d')!;

  ctxA.fillStyle = '#D99E60';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#F0F0F0';
  ctxB.fillRect(0, 0, size, size);

  const cells = 6;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let col = 0; col < cells; col++) {
      const x = col * step + 5;
      const y = r * step + 5;
      const w = step - 10;
      const h = step - 10;
      const grad = ctxA.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#9E612B');
      grad.addColorStop(1, '#BC7C3E');
      ctxA.fillStyle = grad;
      ctxA.fillRect(x, y, w, h);

      ctxB.fillStyle = '#383838';
      ctxB.fillRect(x, y, w, h);
    }
  }
  return {
    albedo: finalizeColorTex(cA, maxAniso),
    bump: finalizeDataTex(cB, maxAniso),
  };
}

function buildChocolateBarrierAlbedo(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4B281B';
  ctx.fillRect(0, 0, size, size);

  // Embossed chocolate squares
  const step = size / 2;
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      const x = col * step + 10;
      const y = r * step + 10;
      const s = step - 20;
      const grad = ctx.createLinearGradient(x, y, x + s, y + s);
      grad.addColorStop(0, '#734431');
      grad.addColorStop(0.5, '#593122');
      grad.addColorStop(1, '#3D1E13');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, s, s);
      ctx.strokeStyle = '#8C5942';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
    }
  }
  return finalizeColorTex(c, maxAniso);
}

function buildIceAlbedo(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#E8F7FF');
  grad.addColorStop(0.5, '#B2E2F8');
  grad.addColorStop(1, '#85CAEE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, 40); ctx.lineTo(130, 120); ctx.lineTo(220, 60);
  ctx.moveTo(60, 220); ctx.lineTo(175, 160);
  ctx.stroke();

  return finalizeColorTex(c, maxAniso);
}

function buildCaramelAlbedo(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#E8A44C');
  grad.addColorStop(0.5, '#C77826');
  grad.addColorStop(1, '#9E5614');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.38)';
  ctx.beginPath();
  ctx.ellipse(90, 70, 50, 16, -0.3, 0, Math.PI * 2);
  ctx.fill();
  return finalizeColorTex(c, maxAniso);
}

function buildMarbleAlbedo(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  const rng = makeRng(9911);
  ctx.strokeStyle = 'rgba(180, 160, 155, 0.22)';
  for (let i = 0; i < 8; i++) {
    ctx.lineWidth = 1.5 + rng() * 4;
    ctx.beginPath();
    const y0 = rng() * size;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(size * 0.33, y0 + (rng() - 0.5) * 60, size * 0.66, y0 + (rng() - 0.5) * 60, size, y0 + (rng() - 0.5) * 40);
    ctx.stroke();
  }
  return finalizeColorTex(c, maxAniso);
}

function buildContactShadow(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(62, 32, 24, 0.42)');
  grad.addColorStop(0.55, 'rgba(62, 32, 24, 0.16)');
  grad.addColorStop(1, 'rgba(62, 32, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTextureLibrary(maxAniso: number): TextureLibrary {
  const scoopAlbedo = {} as Record<BaseFlavorId, THREE.CanvasTexture>;
  for (const key of Object.keys(FLAVORS) as BaseFlavorId[]) {
    scoopAlbedo[key] = buildFlavorAlbedo(key, maxAniso);
  }
  const rainbowAlbedo = buildRainbowAlbedo(maxAniso);
  const scoopBump = buildScoopBump(maxAniso);
  const waffle = buildWaffleTextures(maxAniso);
  const chocolateBarrierAlbedo = buildChocolateBarrierAlbedo(maxAniso);
  const iceAlbedo = buildIceAlbedo(maxAniso);
  const caramelAlbedo = buildCaramelAlbedo(maxAniso);
  const marbleAlbedo = buildMarbleAlbedo(maxAniso);
  const contactShadow = buildContactShadow();

  return {
    scoopAlbedo,
    rainbowAlbedo,
    scoopBump,
    waffleAlbedo: waffle.albedo,
    waffleBump: waffle.bump,
    chocolateBarrierAlbedo,
    iceAlbedo,
    caramelAlbedo,
    marbleAlbedo,
    contactShadow,
    dispose: () => {
      Object.values(scoopAlbedo).forEach((t) => t.dispose());
      rainbowAlbedo.dispose();
      scoopBump.dispose();
      waffle.albedo.dispose();
      waffle.bump.dispose();
      chocolateBarrierAlbedo.dispose();
      iceAlbedo.dispose();
      caramelAlbedo.dispose();
      marbleAlbedo.dispose();
      contactShadow.dispose();
    },
  };
}
