import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function toTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export function createPcbTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#111a17';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle diagonal copper trace bundles
  ctx.strokeStyle = '#1d362e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const y = i * 12;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(180, y);
    ctx.lineTo(240, y + 36);
    ctx.lineTo(512, y + 36);
    ctx.stroke();
  }
  // Vertical bus lines
  ctx.strokeStyle = '#24473c';
  ctx.lineWidth = 1.5;
  for (let x = 24; x < 512; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  // Tiny SMD pads & vias
  for (let i = 0; i < 160; i++) {
    const px = (i * 73) % 496 + 8;
    const py = (i * 137) % 496 + 8;
    ctx.fillStyle = i % 3 === 0 ? '#c8a45e' : '#3a6658';
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Silkscreen markings
  ctx.strokeStyle = 'rgba(220,214,200,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.fillStyle = 'rgba(216,179,111,0.45)';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('YEMEN SIYANA · ATX-PRO', 34, 482);
  return toTex(c);
}

export function createCpuIhsTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#cfd4d8');
  grad.addColorStop(0.5, '#9ea5ab');
  grad.addColorStop(1, '#c3c8cd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#6f777d';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#25292e';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CORE PRO', 128, 86);
  ctx.font = 'bold 15px monospace';
  ctx.fillText('LGA1700 / AM5', 128, 118);
  ctx.font = '13px monospace';
  ctx.fillText('181W PL2 · 16-CORE', 128, 146);
  ctx.fillStyle = '#8b6d34';
  ctx.fillRect(88, 168, 80, 4);

  // Corner pin-1 alignment triangle
  ctx.fillStyle = '#d8b36f';
  ctx.beginPath();
  ctx.moveTo(22, 234);
  ctx.lineTo(48, 234);
  ctx.lineTo(22, 208);
  ctx.closePath();
  ctx.fill();
  return toTex(c);
}

export function createRamTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  const g = ctx.createLinearGradient(0, 0, 512, 160);
  g.addColorStop(0, '#2a2623');
  g.addColorStop(0.5, '#191715');
  g.addColorStop(1, '#2f2924');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 160);

  // Diagonal brushed accents
  ctx.strokeStyle = '#d8b36f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 160);
  ctx.lineTo(140, 0);
  ctx.moveTo(440, 160);
  ctx.lineTo(490, 0);
  ctx.stroke();

  ctx.fillStyle = '#e5dccb';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('DDR5 · 5600MHz', 145, 76);
  ctx.fillStyle = '#d8b36f';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('32GB DUAL CHANNEL · 1.1V', 145, 108);
  return toTex(c);
}

export function createNvmeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#151817';
  ctx.fillRect(0, 0, 512, 128);

  // Label sticker
  ctx.fillStyle = '#22201d';
  ctx.fillRect(64, 16, 390, 96);
  ctx.strokeStyle = '#d8b36f';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 16, 390, 96);

  ctx.fillStyle = '#ebd29e';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('NVMe PCIe 4.0 x4', 88, 58);
  ctx.fillStyle = '#8ec7bc';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('M.2 2280 · 1TB · 7400MB/s', 88, 88);

  // Gold M-key edge fingers on left
  ctx.fillStyle = '#d8b36f';
  for (let y = 12; y < 118; y += 10) {
    if (y > 82 && y < 98) continue;
    ctx.fillRect(0, y, 22, 6);
  }
  return toTex(c);
}

export function createGpuBackplateTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 512, 256);
  g.addColorStop(0, '#2c2723');
  g.addColorStop(0.5, '#1d1a18');
  g.addColorStop(1, '#26211e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Flow-through vent slats on right side
  ctx.fillStyle = '#0e0c0b';
  for (let x = 335; x < 478; x += 14) {
    ctx.fillRect(x, 34, 8, 188);
  }
  ctx.strokeStyle = '#d8b36f';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, 476, 220);

  ctx.fillStyle = '#ebd29e';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('RTX GRAPHICS', 42, 118);
  ctx.fillStyle = '#9aa0a6';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('PCIe x16 · 12GB GDDR6X', 42, 148);
  return toTex(c);
}

export function createPsuLabelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#1b1917';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#d8b36f';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 480, 224);

  ctx.fillStyle = '#d8b36f';
  ctx.font = 'bold 58px monospace';
  ctx.fillText('850W', 44, 115);
  ctx.fillStyle = '#e5dccb';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('80+ GOLD · ATX 3.0', 44, 155);
  ctx.fillStyle = '#2b8c7d';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('CONTINUOUS POWER · 12V-2x6 READY', 44, 192);
  return toTex(c);
}

export function createKeyboardTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#181615';
  ctx.fillRect(0, 0, 512, 256);

  const rows = 5;
  const cols = 14;
  const gap = 5;
  const kw = (492 - gap * (cols - 1)) / cols;
  const kh = (224 - gap * (rows - 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      // Spacebar merge on bottom row
      if (r === 4 && col >= 4 && col <= 8) {
        if (col === 4) {
          ctx.fillStyle = '#262320';
          ctx.fillRect(10 + col * (kw + gap), 16 + r * (kh + gap), kw * 5 + gap * 4, kh);
          ctx.strokeStyle = 'rgba(216,179,111,0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(10 + col * (kw + gap), 16 + r * (kh + gap), kw * 5 + gap * 4, kh);
        }
        continue;
      }
      const x = 10 + col * (kw + gap);
      const y = 16 + r * (kh + gap);
      ctx.fillStyle = '#262320';
      ctx.fillRect(x, y, kw, kh);
      ctx.strokeStyle = 'rgba(216,179,111,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, kw, kh);
      // Keycap backlight glyph dot
      ctx.fillStyle = 'rgba(235,210,158,0.45)';
      ctx.fillRect(x + kw * 0.35, y + kh * 0.32, kw * 0.3, 3);
    }
  }
  return toTex(c);
}

export function createScreenTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  const g = ctx.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#0f1716');
  g.addColorStop(1, '#191410');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle top bar
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillStyle = '#d8b36f';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('YEMEN SIYANA · UEFI DIAGNOSTICS v2.0', 14, 17);

  // Telemetry cards
  const metrics = [
    ['CPU TEMP', '48 °C', '#2b8c7d'],
    ['GPU TEMP', '44 °C', '#2b8c7d'],
    ['RAM OK', '32 GB', '#d8b36f'],
    ['NVMe SMART', '99%', '#d8b36f'],
  ];
  metrics.forEach(([label, val, col], idx) => {
    const x = 18 + (idx % 2) * 242;
    const y = 46 + Math.floor(idx / 2) * 102;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, y, 226, 84);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 226, 84);
    ctx.fillStyle = 'rgba(246,240,229,0.65)';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(label, x + 14, y + 28);
    ctx.fillStyle = col;
    ctx.font = 'bold 28px monospace';
    ctx.fillText(val, x + 14, y + 66);
  });

  // Footer status
  ctx.fillStyle = '#2b8c7d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('● POST PASSED · ALL HARDWARE RAILS NOMINAL', 18, 286);
  return toTex(c);
}

export function createBatteryTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = '#141414';
  ctx.fillRect(0, 0, 512, 160);

  // 4 cell divisions
  ctx.strokeStyle = '#33302c';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 128, 12);
    ctx.lineTo(i * 128, 148);
    ctx.stroke();
  }
  ctx.fillStyle = '#d8b36f';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('Li-Polymer · 86Wh', 30, 68);
  ctx.fillStyle = '#c8c0b4';
  ctx.font = '15px monospace';
  ctx.fillText('11.4V · 7540mAh · BMS PROTECTED', 30, 100);
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('⚠ DO NOT PUNCTURE OR BEND', 30, 128);
  return toTex(c);
}
