import * as THREE from 'three';
import { DamTelemetry } from './types';

const HASH_LUT_SIZE = 256;
const HASH_LUT = new Float32Array(HASH_LUT_SIZE * HASH_LUT_SIZE);
for (let ly = 0; ly < HASH_LUT_SIZE; ly++) {
  for (let lx = 0; lx < HASH_LUT_SIZE; lx++) {
    const n = Math.sin(lx * 127.1 + ly * 311.7) * 43758.5453123;
    HASH_LUT[(ly << 8) | lx] = n - Math.floor(n);
  }
}

function hash2D(x: number, y: number): number {
  let h =
    Math.imul(Math.floor(x * 1024) ^ 0x9e3779b9, 0x85ebca6b) ^
    Math.imul(Math.floor(y * 1024) ^ 0xc2b2ae35, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return ((h >>> 0) & 0xffffff) / 16777216;
}

function seamlessNoise2D(x: number, y: number, period: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const p = period > 0 ? period : 256;
  const x0 = ((ix % p) + p) % p;
  const x1 = (x0 + 1) % p;
  const y0 = ((iy % p) + p) % p;
  const y1 = (y0 + 1) % p;
  const x0m = x0 & 255;
  const x1m = x1 & 255;
  const y0m = (y0 & 255) << 8;
  const y1m = (y1 & 255) << 8;
  const a = HASH_LUT[y0m | x0m];
  const b = HASH_LUT[y0m | x1m];
  const c = HASH_LUT[y1m | x0m];
  const d = HASH_LUT[y1m | x1m];
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function seamlessFbm2D(u: number, v: number, baseFreq: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.52;
  let freq = baseFreq;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * seamlessNoise2D(u * freq, v * freq, freq);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / Math.max(0.0001, norm);
}

function createHeightToNormalMap(
  heightData: Float32Array,
  size: number,
  strength: number
): THREE.DataTexture {
  // 3x3 Sobel gradient kernel produces smoother, alias-free tangent-space normals across every PBR surface
  const data = new Uint8Array(size * size * 4);
  const scale = strength * 0.25;
  for (let y = 0; y < size; y++) {
    const ym = ((y - 1 + size) % size) * size;
    const yp = ((y + 1) % size) * size;
    const yRow = y * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = heightData[ym + xm];
      const t = heightData[ym + x];
      const tr = heightData[ym + xp];
      const l = heightData[yRow + xm];
      const r = heightData[yRow + xp];
      const bl = heightData[yp + xm];
      const b = heightData[yp + x];
      const br = heightData[yp + xp];

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * scale;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * scale;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const nx = -dx * invLen * 0.5 + 0.5;
      const ny = -dy * invLen * 0.5 + 0.5;
      const nz = invLen * 0.5 + 0.5;

      const idx = (yRow + x) * 4;
      data[idx] = (nx * 255 + 0.5) | 0;
      data[idx + 1] = (ny * 255 + 0.5) | 0;
      data[idx + 2] = (nz * 255 + 0.5) | 0;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createHeightToAOMap(
  heightData: Float32Array,
  size: number,
  strength: number
): THREE.DataTexture {
  // Compute soft crevice AO on a downsampled <=256 grid (~16x-25x faster boot synthesis with smoother low-freq occlusion)
  const aoSize = Math.min(256, size);
  const stepRatio = size / aoSize;
  const sampledH =
    aoSize === size
      ? heightData
      : (() => {
          const buf = new Float32Array(aoSize * aoSize);
          for (let y = 0; y < aoSize; y++) {
            const sy = Math.min(size - 1, Math.floor(y * stepRatio)) * size;
            const dRow = y * aoSize;
            for (let x = 0; x < aoSize; x++) {
              buf[dRow + x] = heightData[sy + Math.min(size - 1, Math.floor(x * stepRatio))];
            }
          }
          return buf;
        })();

  const data = new Uint8Array(aoSize * aoSize * 4);
  const radii = aoSize >= 256 ? [1, 2, 4] : [1, 2, 3];
  const dirs: ReadonlyArray<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  for (let y = 0; y < aoSize; y++) {
    const yRow = y * aoSize;
    for (let x = 0; x < aoSize; x++) {
      const hCenter = sampledH[yRow + x];
      let occlusion = 0;
      let weightSum = 0;
      for (let ri = 0; ri < radii.length; ri++) {
        const r = radii[ri];
        const w = 1 / (ri + 1);
        for (let di = 0; di < dirs.length; di++) {
          const sx = (x + dirs[di][0] * r + aoSize) % aoSize;
          const sy = (y + dirs[di][1] * r + aoSize) % aoSize;
          const diff = sampledH[sy * aoSize + sx] - hCenter;
          if (diff > 0) {
            const clampedDiff = diff * strength;
            occlusion += (clampedDiff > 1 ? 1 : clampedDiff) * w;
          }
          weightSum += w;
        }
      }
      const rawAo = 1.0 - (occlusion / Math.max(0.001, weightSum)) * 2.15;
      const ao = rawAo < 0.32 ? 0.32 : rawAo > 1.0 ? 1.0 : rawAo;
      const byteVal = (ao * 255 + 0.5) | 0;
      const idx = (yRow + x) * 4;
      data[idx] = byteVal;
      data[idx + 1] = byteVal;
      data[idx + 2] = byteVal;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, aoSize, aoSize, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.channel = 0;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PBRTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap?: THREE.Texture;
}

export class TextureLibrary {
  private maxAniso: number;
  private disposables: THREE.Texture[] = [];

  public concreteDam: PBRTextureSet;
  public concreteClean: PBRTextureSet;
  public rockCliff: PBRTextureSet;
  public brushedMetal: PBRTextureSet;
  public asphaltRoad: PBRTextureSet;
  public floorTile: PBRTextureSet;
  public ceilingGrid: PBRTextureSet;
  public woodPlank: PBRTextureSet;
  public diamondPlate: PBRTextureSet;
  public ironGrate: PBRTextureSet;
  public brickWall: PBRTextureSet;
  public riverbedSubstrate: PBRTextureSet;
  public sandGravel: PBRTextureSet;
  public crocSkin: PBRTextureSet;
  public vaultDoorTex: THREE.CanvasTexture;
  public hazardStripe: THREE.CanvasTexture;
  public arrowRed: THREE.CanvasTexture;
  public arrowGreen: THREE.CanvasTexture;
  public buoyStripe: THREE.CanvasTexture;
  public louverVent: THREE.CanvasTexture;
  public buyPointsBoard: THREE.CanvasTexture;
  public loadoutBoard: THREE.CanvasTexture;
  public cautionPlaque: THREE.CanvasTexture;
  public elevatorSign: THREE.CanvasTexture;
  public pcScreenTex: THREE.CanvasTexture;
  public agendaBoard: THREE.CanvasTexture;
  public fireExitSign: THREE.CanvasTexture;
  public firePointSign: THREE.CanvasTexture;
  public serverRackTex: THREE.CanvasTexture;
  public crackDecal: THREE.CanvasTexture;
  public crackVariants: THREE.CanvasTexture[];
  public oilIncSign: THREE.CanvasTexture;
  public nukeConsoleTex: THREE.CanvasTexture;
  public selfDestructTex: THREE.CanvasTexture;
  public operatorNoteTex: THREE.CanvasTexture;
  public warningPlaqueTex: THREE.CanvasTexture;
  public securityNoticeTex: THREE.CanvasTexture;
  public creatorsPlaqueTex: THREE.CanvasTexture;
  public evacGoHereTex: THREE.CanvasTexture;
  public garageUnitTex: THREE.CanvasTexture;
  public clickToggleTex: THREE.CanvasTexture;
  public sideMonitorTex: THREE.CanvasTexture;
  public redBoomStripe: THREE.CanvasTexture;
  public primaryWaterVortexTex: THREE.CanvasTexture;
  public secondaryWaterCascadeTex: THREE.CanvasTexture;

  constructor(maxAnisotropy: number, highDetail: boolean) {
    this.maxAniso = Math.min(highDetail ? 16 : 4, Math.max(1, maxAnisotropy));
    const size = highDetail ? 768 : 384;
    const ultraSize = highDetail ? 1024 : 512;
    const detailSize = highDetail ? 512 : 256;

    this.concreteDam = this.buildConcretePBR(ultraSize, true);
    this.concreteClean = this.buildConcretePBR(size, false);
    this.rockCliff = this.buildRockCliffPBR(ultraSize);
    this.brushedMetal = this.buildBrushedMetalPBR(size);
    this.asphaltRoad = this.buildAsphaltPBR(ultraSize);
    this.floorTile = this.buildTilePBR(size, '#1a2332', '#0b1220', 8);
    this.ceilingGrid = this.buildTilePBR(size, '#101826', '#060c14', 6);
    this.woodPlank = this.buildWoodPBR(size);
    this.diamondPlate = this.buildDiamondPlatePBR(detailSize);
    this.ironGrate = this.buildIronGratePBR(detailSize);
    this.brickWall = this.buildBrickPBR(detailSize);
    this.riverbedSubstrate = this.buildRiverbedSubstratePBR(size);
    this.sandGravel = this.buildSandGravelPBR(size);
    this.crocSkin = this.buildCrocSkinPBR(detailSize);
    this.vaultDoorTex = this.buildVaultDoorTexture();
    this.hazardStripe = this.buildHazardStripe();
    this.arrowRed = this.buildArrowLane('#dc2626', 'up');
    this.arrowGreen = this.buildArrowLane('#16a34a', 'down');
    this.buoyStripe = this.buildBuoyTexture();
    this.louverVent = this.buildLouverVent();
    this.buyPointsBoard = this.buildBuyPointsBoard();
    this.loadoutBoard = this.buildLoadoutBoard();
    this.cautionPlaque = this.buildCautionPlaque();
    this.elevatorSign = this.buildElevatorSign();
    this.pcScreenTex = this.buildPcScreenTexture();
    this.agendaBoard = this.buildAgendaBoard();
    this.fireExitSign = this.buildFireExitSign();
    this.firePointSign = this.buildFirePointSign();
    this.serverRackTex = this.buildServerRackTexture();
    this.crackDecal = this.buildCrackDecalTexture(0);
    this.crackVariants = [
      this.crackDecal,
      this.buildCrackDecalTexture(17),
      this.buildCrackDecalTexture(43),
      this.buildCrackDecalTexture(89),
    ];
    this.oilIncSign = this.buildOilIncSignTexture();
    this.nukeConsoleTex = this.buildNukeConsoleTexture();
    this.selfDestructTex = this.buildSelfDestructTexture();
    this.operatorNoteTex = this.buildNoticePlaque('OPERATOR NOTE', '#0284c7', [
      'Turn on the turbines to generate',
      'electricity. Turning them off will',
      'cause the waterlevel to rise.',
      'Maintain an optimal waterlevel',
      'for best performance!',
    ]);
    this.warningPlaqueTex = this.buildNoticePlaque('WARNING', '#eab308', [
      'Failure to abide the safety protocol',
      'will result in serious injury and/or',
      'death. Report any suspicious activity',
      'at the Indestructible Dam Powerplant.',
    ], true);
    this.securityNoticeTex = this.buildNoticePlaque('SECURITY NOTICE', '#0ea5e9', [
      'Raiders are constantly infiltrating',
      'the premises of the Indestructible',
      'Dam Powerplant. Report any',
      'suspicious activities immediately.',
    ]);
    this.creatorsPlaqueTex = this.buildCreatorsPlaqueTexture();
    this.evacGoHereTex = this.buildEvacGoHereTexture();
    this.garageUnitTex = this.buildGarageUnitTexture();
    this.clickToggleTex = this.buildClickToggleTexture();
    this.sideMonitorTex = this.buildSideMonitorTexture();
    this.redBoomStripe = this.buildRedBoomStripe();
    this.primaryWaterVortexTex = this.buildPrimaryWaterVortexTexture();
    this.secondaryWaterCascadeTex = this.buildSecondaryWaterCascadeTexture();
  }

  private register<T extends THREE.Texture>(tex: T, isColor: boolean, repeatX = 1, repeatY = 1): T {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.maxAniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    this.disposables.push(tex);
    return tex;
  }

  private registerStaticCanvas(c: HTMLCanvasElement): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.maxAniso;
    tex.needsUpdate = true;
    this.disposables.push(tex);
    return tex;
  }

  private buildConcretePBR(size: number, weathered: boolean): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d')!;

    const height = new Float32Array(size * size);

    // Sunlit monumental architectural hydro-concrete (crisp light-medium slate gray)
    ctx.fillStyle = weathered ? '#9ca4ae' : '#b4bcc5';
    ctx.fillRect(0, 0, size, size);

    rCtx.fillStyle = weathered ? '#b4b4b4' : '#969696';
    rCtx.fillRect(0, 0, size, size);

    const img = ctx.getImageData(0, 0, size, size);
    const rImg = rCtx.getImageData(0, 0, size, size);
    const px = img.data;
    const rPx = rImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const verticalDamp = Math.pow(v, 2.0) * (weathered ? 14 : 4);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const macro = seamlessFbm2D(u, v, 8, 3);
        const micro = hash2D(x * 0.87, y * 0.87);
        const aggregate = seamlessNoise2D(u * 64, v * 64, 64);
        const pore = aggregate < 0.14 ? -15 : aggregate > 0.87 ? 11 : 0;
        const fineSpeck = seamlessNoise2D(u * 128, v * 128, 128);
        const hairline = weathered
          ? Math.abs(Math.sin((u * 3 + v * 2 + macro * 1.45) * Math.PI * 2))
          : 1.0;
        const microCrack = weathered && hairline < 0.022 ? (0.022 - hairline) * 950 : 0;
        const grain =
          (macro - 0.5) * (weathered ? 28 : 18) +
          (micro - 0.5) * 9 +
          (fineSpeck - 0.5) * 10 +
          pore * (weathered ? 0.92 : 0.48);

        // Subtle horizontal steel/timber formwork shuttering bands + vertical rainwater runoff & calcite efflorescence
        const shutterBand = Math.sin(v * Math.PI * 24) * (weathered ? 3.6 : 2.0);
        const streakNoise = seamlessNoise2D(u * 24, v * 3, 24);
        const streakMask = Math.max(0, streakNoise - 0.58);
        const calciteNoise = seamlessNoise2D(u * 18 + 0.35, v * 4, 18);
        const calciteMask = weathered ? Math.max(0, calciteNoise - 0.72) * 32 : 0;
        const streak = weathered
          ? Math.sin(u * Math.PI * 16 + macro * 3.8) * 4.2 - streakMask * 30 - verticalDamp + shutterBand + calciteMask
          : -verticalDamp + shutterBand;

        const idx = (y * size + x) * 4;
        px[idx] = THREE.MathUtils.clamp(px[idx] + grain + streak - microCrack, 46, 238);
        px[idx + 1] = THREE.MathUtils.clamp(px[idx + 1] + grain + streak + 2 + calciteMask * 0.16 - microCrack * 0.96, 50, 242);
        px[idx + 2] = THREE.MathUtils.clamp(px[idx + 2] + grain + streak * 0.92 + 5 + calciteMask * 0.22 - microCrack * 0.92, 56, 246);

        const rVal = THREE.MathUtils.clamp(
          (weathered ? 184 : 148) - streak * 0.95 + grain * 0.65 - verticalDamp * 1.2 + microCrack * 0.9,
          60,
          242
        );
        rPx[idx] = rVal;
        rPx[idx + 1] = rVal;
        rPx[idx + 2] = rVal;

        height[y * size + x] =
          (macro * 0.54 + aggregate * 0.24 + fineSpeck * 0.10 + micro * 0.12 + shutterBand * 0.018) *
            (weathered ? 1.2 : 0.78) -
          microCrack * 0.012;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Authentic slip-formed concrete pour lift joints, highlight bevels, calcite drips & rusted form-tie pockets
    const step = size / 4;
    const seamLineW = Math.max(1.5, size / 205);
    for (let i = 0; i < 4; i++) {
      const p = i * step;
      ctx.strokeStyle = weathered ? 'rgba(28, 36, 46, 0.48)' : 'rgba(44, 54, 66, 0.32)';
      ctx.lineWidth = seamLineW;
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      // Subtle sunlit chamfer lip just below each horizontal pour lift seam
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.28)';
      ctx.lineWidth = Math.max(1, size / 300);
      ctx.beginPath();
      ctx.moveTo(0, p + seamLineW + 1);
      ctx.lineTo(size, p + seamLineW + 1);
      ctx.stroke();

      // Calcite efflorescence drips beneath lift seams on weathered concrete
      if (weathered) {
        for (let d = 0; d < 6; d++) {
          const dx = (i * 0.25 + (d + 0.5) / 24) * size;
          const dripH = (0.09 + hash2D(i * 13 + d, 91) * 0.18) * step;
          const dripGrad = ctx.createLinearGradient(dx, p, dx, p + dripH);
          dripGrad.addColorStop(0, 'rgba(226, 232, 240, 0.24)');
          dripGrad.addColorStop(1, 'rgba(226, 232, 240, 0)');
          ctx.fillStyle = dripGrad;
          ctx.fillRect(dx - 2, p + 1, 4, dripH);
        }
      }

      // Formwork tie-rod cone pockets + subtle iron-oxide weep trail on weathered concrete
      const tieR = Math.max(1.5, size / 138);
      for (let j = 0; j < 4; j++) {
        const cy = j * step + step * 0.22;
        for (const cx of [p + step * 0.2, p + step * 0.8]) {
          if (weathered) {
            const rustH = tieR * (5.0 + hash2D(cx * 0.1, cy * 0.1) * 5.0);
            const rustGrad = ctx.createLinearGradient(cx, cy + tieR * 0.4, cx, cy + rustH);
            rustGrad.addColorStop(0, 'rgba(116, 66, 38, 0.30)');
            rustGrad.addColorStop(1, 'rgba(116, 66, 38, 0)');
            ctx.fillStyle = rustGrad;
            ctx.fillRect(cx - tieR * 0.65, cy + tieR * 0.4, tieR * 1.3, rustH);
          }
          ctx.fillStyle = 'rgba(34, 42, 54, 0.52)';
          ctx.beginPath();
          ctx.arc(cx, cy, tieR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(226, 232, 240, 0.32)';
          ctx.beginPath();
          ctx.arc(cx, cy + tieR * 0.5, tieR * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const map = this.register(new THREE.CanvasTexture(canvas), true);
    const roughnessMap = this.register(new THREE.CanvasTexture(roughCanvas), false);
    const normalMap = this.register(createHeightToNormalMap(height, size, weathered ? 3.8 : 2.35), false);
    const aoMap = this.register(createHeightToAOMap(height, size, weathered ? 3.2 : 2.1), false);
    aoMap.channel = 0;
    return { map, normalMap, roughnessMap, aoMap };
  }

  private buildBrushedMetalPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    const img = ctx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const px = img.data;
    const rPx = rImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const row = (hash2D(y, 17) - 0.5) * 24 + (seamlessNoise2D(0, v * 56, 56) - 0.5) * 16;
      const edgeY = Math.min(v, 1 - v);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const edgeDist = Math.min(edgeY, Math.min(u, 1 - u));
        const patina = edgeDist < 0.08 ? (0.08 - edgeDist) * 12.5 : 0;
        const oilSmudge = seamlessFbm2D(u, v, 4, 2);
        const fineBrush = (hash2D(x * 0.14, y) - 0.5) * 14 + (hash2D(x * 0.04, y * 1.1) - 0.5) * 6;
        const grainWave = Math.sin(u * Math.PI * 6 + v * Math.PI * 2) * 3.8;
        const vCol = THREE.MathUtils.clamp(88 + row + fineBrush + grainWave - patina * 18, 34, 168);
        const rv = THREE.MathUtils.clamp(82 - (row + fineBrush) * 0.72 + (oilSmudge - 0.5) * 44 + patina * 36, 30, 178);
        const idx = (y * size + x) * 4;
        px[idx] = THREE.MathUtils.clamp(vCol + patina * 8, 34, 172);
        px[idx + 1] = THREE.MathUtils.clamp(vCol + 8 - patina * 2, 38, 178);
        px[idx + 2] = THREE.MathUtils.clamp(vCol + 19 - patina * 10, 44, 194);
        px[idx + 3] = 255;

        rPx[idx] = rv;
        rPx[idx + 1] = rv;
        rPx[idx + 2] = rv;
        rPx[idx + 3] = 255;

        height[y * size + x] = (vCol / 255) * 0.6 + hash2D(x * 0.14, y) * 0.22 - patina * 0.08;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Heavy structural steel gate weld seam, beveled trim & embossed rivet heads in both albedo + normal height
    ctx.strokeStyle = 'rgba(15, 23, 36, 0.76)';
    ctx.lineWidth = Math.max(2, size / 118);
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(6, 6, size - 12, size - 12);
    const rivetStep = size / 8;
    const rivetR = Math.max(2.3, size / 190);
    ctx.fillStyle = 'rgba(215, 224, 235, 0.54)';
    for (let r = rivetStep * 0.5; r < size; r += rivetStep) {
      for (const rx of [11, size - 11]) {
        ctx.beginPath();
        ctx.arc(rx, r, rivetR, 0, Math.PI * 2);
        ctx.fill();
        const iy = Math.min(size - 1, Math.max(0, Math.round(r)));
        for (let oy = -2; oy <= 2; oy++) {
          for (let ox = -2; ox <= 2; ox++) {
            const pxX = Math.min(size - 1, Math.max(0, Math.round(rx) + ox));
            const pxY = Math.min(size - 1, Math.max(0, iy + oy));
            const dist = Math.sqrt(ox * ox + oy * oy);
            if (dist <= 2.4) height[pxY * size + pxX] += (1 - dist / 2.5) * 0.48;
          }
        }
      }
    }

    return {
      map: this.register(new THREE.CanvasTexture(canvas), true),
      normalMap: this.register(createHeightToNormalMap(height, size, 3.1), false),
      roughnessMap: this.register(new THREE.CanvasTexture(rCanvas), false),
      aoMap: this.register(createHeightToAOMap(height, size, 2.4), false),
    };
  }

  private buildAsphaltPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    ctx.fillStyle = '#141923';
    ctx.fillRect(0, 0, size, size);
    const img = ctx.getImageData(0, 0, size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const grit = hash2D(x * 0.72, y * 0.72);
        const aggregate = seamlessNoise2D(u * 96, v * 96, 96);
        const quartzGlint = aggregate > 0.90 ? (aggregate - 0.90) * 140 : 0;
        const macro = seamlessFbm2D(u, v, 6, 3);
        const puddle = macro > 0.63 ? 1 : 0;
        // Polished tire wear tracks along both lanes
        const tireWear =
          Math.exp(-Math.pow((u - 0.27) * 12, 2)) + Math.exp(-Math.pow((u - 0.73) * 12, 2));
        // Subtle serpentine tar-sealed thermal crack
        const crackWave = Math.abs(Math.sin((u * 2.0 + v * 0.65 + macro * 0.9) * Math.PI * 2));
        const tarCrack = crackWave < 0.015 ? (0.015 - crackWave) * 42 : 0;
        const delta =
          (grit - 0.5) * 19 +
          (macro - 0.5) * 14 +
          (aggregate - 0.5) * 12 +
          quartzGlint * 0.45 -
          puddle * 9 -
          tarCrack * 10 -
          tireWear * 5;
        const idx = (y * size + x) * 4;
        img.data[idx] = THREE.MathUtils.clamp(22 + delta, 8, 68);
        img.data[idx + 1] = THREE.MathUtils.clamp(27 + delta, 12, 74);
        img.data[idx + 2] = THREE.MathUtils.clamp(37 + delta, 18, 88);

        // Slick graphene-tarmac + wheel-polish tracks + tar cracks + mineral sparkle roughness variation
        const rough = puddle
          ? 28
          : tarCrack > 0.08
          ? 44
          : THREE.MathUtils.clamp(
              148 + (grit - 0.5) * 42 - tireWear * 36 - quartzGlint * 0.55,
              72,
              216
            );
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;

        height[y * size + x] = grit * 0.48 + aggregate * 0.28 + macro * 0.24 - tarCrack * 0.45;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Cyber inductive cyan lane edges & central guide pulses
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(size * 0.045, 0, size * 0.022, size);
    ctx.fillRect(size * 0.933, 0, size * 0.022, size);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(size * 0.486, size * 0.08, size * 0.028, size * 0.34);
    ctx.fillRect(size * 0.486, size * 0.58, size * 0.028, size * 0.34);

    return {
      map: this.register(new THREE.CanvasTexture(canvas), true),
      normalMap: this.register(createHeightToNormalMap(height, size, 2.9), false),
      roughnessMap: this.register(new THREE.CanvasTexture(rCanvas), false),
      aoMap: this.register(createHeightToAOMap(height, size, 2.2), false),
    };
  }

  private buildTilePBR(size: number, baseHex: string, groutHex: string, gridCount: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#888888';
    rCtx.fillRect(0, 0, size, size);

    const step = size / gridCount;
    for (let gy = 0; gy < gridCount; gy++) {
      for (let gx = 0; gx < gridCount; gx++) {
        const tint = (hash2D(gx, gy) - 0.5) * 16;
        ctx.fillStyle = `rgba(${tint > 0 ? 255 : 0},${tint > 0 ? 255 : 0},${tint > 0 ? 255 : 0},${Math.abs(tint) / 255})`;
        ctx.fillRect(gx * step, gy * step, step, step);
        const rShade = Math.round(120 + (hash2D(gx + 11, gy + 7) - 0.5) * 38);
        rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
        rCtx.fillRect(gx * step, gy * step, step, step);
      }
    }

    ctx.strokeStyle = groutHex;
    ctx.lineWidth = Math.max(2, size / 128);
    rCtx.strokeStyle = '#e0e0e0';
    rCtx.lineWidth = Math.max(2, size / 128);
    for (let i = 0; i <= gridCount; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(0, p);
      rCtx.lineTo(size, p);
      rCtx.moveTo(p, 0);
      rCtx.lineTo(p, size);
      rCtx.stroke();
    }

    const bevelW = Math.max(2, step * 0.06);
    for (let y = 0; y < size; y++) {
      const ly = y % step;
      const dEdgeY = Math.min(ly, step - ly);
      for (let x = 0; x < size; x++) {
        const lx = x % step;
        const dEdge = Math.min(dEdgeY, Math.min(lx, step - lx));
        const chamfer = dEdge < 2.2 ? 0 : Math.min(1, (dEdge - 2.2) / bevelW);
        height[y * size + x] = chamfer * 0.78 + hash2D(x, y) * 0.09;
      }
    }

    return {
      map: this.register(new THREE.CanvasTexture(canvas), true),
      normalMap: this.register(createHeightToNormalMap(height, size, 2.9), false),
      roughnessMap: this.register(new THREE.CanvasTexture(rCanvas), false),
      aoMap: this.register(createHeightToAOMap(height, size, 2.6), false),
    };
  }

  private buildWoodPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    const planks = 8;
    const pw = size / planks;
    for (let p = 0; p < planks; p++) {
      const shade = (hash2D(p, 9) - 0.5) * 28;
      ctx.fillStyle = `rgb(${155 + shade}, ${105 + shade * 0.7}, ${36 + shade * 0.3})`;
      ctx.fillRect(p * pw, 0, pw, size);
      rCtx.fillStyle = '#909090';
      rCtx.fillRect(p * pw, 0, pw, size);

      ctx.strokeStyle = 'rgba(70, 40, 10, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(p * pw, 0, pw, size);
    }

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const seam = x % pw < 2 ? 0 : 1;
        const grain = Math.sin(x * 0.35 + Math.sin(y * 0.04) * 3) * 0.5 + 0.5;
        height[y * size + x] = seam * (0.5 + grain * 0.3);
      }
    }

    return {
      map: this.register(new THREE.CanvasTexture(canvas), true),
      normalMap: this.register(createHeightToNormalMap(height, size, 2.0), false),
      roughnessMap: this.register(new THREE.CanvasTexture(rCanvas), false),
      aoMap: this.register(createHeightToAOMap(height, size, 2.2), false),
    };
  }

  private buildDiamondPlatePBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    ctx.fillStyle = '#474f59';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#6f7985';
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.save();
        ctx.translate(x + step / 2, y + step / 2);
        ctx.rotate(((x + y) / step) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
        ctx.fillRect(-5, -1.5, 10, 3);
        ctx.restore();
      }
    }
    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < size * size; i++) {
      height[i] = img.data[i * 4] / 255;
    }

    const map = this.register(new THREE.CanvasTexture(canvas), true);
    const normalMap = this.register(createHeightToNormalMap(height, size, 3.0), false);
    const aoMap = this.register(createHeightToAOMap(height, size, 2.5), false);
    return { map, normalMap, roughnessMap: map, aoMap };
  }

  private buildIronGratePBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    ctx.clearRect(0, 0, size, size);
    const cell = 32;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        // Thick rusted dark iron frame bars with see-through mesh holes
        ctx.fillStyle = '#333942';
        ctx.fillRect(x, y, cell, 6);
        ctx.fillRect(x, y, 6, cell);
        // Inner wire crossbars
        ctx.fillStyle = '#525b68';
        ctx.fillRect(x, y + cell / 2 - 2, cell, 3);
        ctx.fillRect(x + cell / 2 - 2, y, 3, cell);
        // Subtle rust specks
        ctx.fillStyle = 'rgba(124, 62, 24, 0.35)';
        ctx.fillRect(x + 2, y + 1, 5, 4);
      }
    }

    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < size * size; i++) {
      height[i] = img.data[i * 4 + 3] > 20 ? 0.9 : 0.0;
    }

    const map = this.register(new THREE.CanvasTexture(canvas), true, 6, 2);
    const normalMap = this.register(createHeightToNormalMap(height, size, 2.8), false, 6, 2);
    return { map, normalMap, roughnessMap: map };
  }

  private buildVaultDoorTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext('2d')!;

    // Dark hyper-tech carbon-titanium armored airlock bulkhead
    ctx.fillStyle = '#151e2c';
    ctx.fillRect(0, 0, 256, 384);

    // Chamfered outer frame & neon cyan trim hairline
    ctx.strokeStyle = '#0b111c';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 370);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 220, 348);

    // Center vertical airlock seam & horizontal blast ribs
    ctx.fillStyle = '#0b111c';
    ctx.fillRect(125, 18, 6, 348);
    ctx.fillRect(22, 92, 212, 8);
    ctx.fillRect(22, 284, 212, 8);

    // Glowing octagonal Quantum Iris Lock Ring in center
    const cx = 128;
    const cy = 192;
    ctx.fillStyle = '#09101a';
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
      ctx.lineTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
      ctx.stroke();
    }

    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();

    // Biometric telemetry status LEDs
    ctx.fillStyle = '#22d3ee';
    ctx.font = '800 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AIRLOCK MK.IX', 128, 56);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('BIOMETRIC SEAL', 128, 336);

    return this.registerStaticCanvas(c);
  }

  private buildHazardStripe(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#18181b';
    for (let i = -256; i < 512; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 24, 0);
      ctx.lineTo(i + 280, 256);
      ctx.lineTo(i + 256, 256);
      ctx.closePath();
      ctx.fill();
    }
    return this.register(new THREE.CanvasTexture(c), true);
  }

  private buildArrowLane(bg: string, dir: 'up' | 'down'): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    if (dir === 'up') {
      ctx.moveTo(128, 48);
      ctx.lineTo(206, 175);
      ctx.lineTo(50, 175);
    } else {
      ctx.moveTo(128, 208);
      ctx.lineTo(206, 81);
      ctx.lineTo(50, 81);
    }
    ctx.closePath();
    ctx.fill();
    return this.register(new THREE.CanvasTexture(c), true);
  }

  private buildBuoyTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(44, 0, 40, 64);
    return this.register(new THREE.CanvasTexture(c), true);
  }

  private buildBrickPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    ctx.fillStyle = '#aeb4bc';
    ctx.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = Math.round(188 + (hash2D(c + r * 7, r) - 0.5) * 30);
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
        ctx.fillRect(c * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < size * size; i++) {
      height[i] = img.data[i * 4] / 255;
    }
    const map = this.register(new THREE.CanvasTexture(canvas), true, 1, 3);
    const normalMap = this.register(createHeightToNormalMap(height, size, 2.6), false, 1, 3);
    const aoMap = this.register(createHeightToAOMap(height, size, 2.6), false, 1, 3);
    return { map, normalMap, roughnessMap: map, aoMap };
  }

  private buildRockCliffPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    const img = ctx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const px = img.data;
    const rPx = rImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const warp = seamlessFbm2D(u, v, 4, 2) * 0.16;
        const strata = Math.sin((v + warp) * Math.PI * 10) * 0.5 + 0.5;
        const fbm = seamlessFbm2D(u, v, 10, 4);
        const ridge = 1.0 - Math.abs(fbm * 2.0 - 1.0);
        const micro = hash2D(x * 0.73, y * 0.73);
        const mica = seamlessNoise2D(u * 120, v * 120, 120);
        const micaGlint = mica > 0.91 ? (mica - 0.91) * 580 : 0;
        const fissure = Math.abs(Math.sin((u * 4 + v * 1.6 + warp * 3.5) * Math.PI));
        const crack = fissure < 0.065 ? (0.065 - fissure) * 8.6 : 0;
        const ironBand = Math.max(0, Math.sin((v * 2.0 + warp * 0.9) * Math.PI * 3.0) - 0.55) * 28;
        const crag = THREE.MathUtils.clamp(
          strata * 0.34 + fbm * 0.36 + ridge * 0.16 + micro * 0.14 - crack * 0.32,
          0,
          1
        );
        const mossSpot = fbm > 0.67 ? (fbm - 0.67) * 2.2 : 0;

        const base = 150 + (crag - 0.5) * 104;
        const idx = (y * size + x) * 4;
        px[idx] = THREE.MathUtils.clamp(base + ironBand * 0.72 - mossSpot * 24 - crack * 30 + micaGlint * 0.25, 30, 240);
        px[idx + 1] = THREE.MathUtils.clamp(base + ironBand * 0.24 + mossSpot * 24 - crack * 26 + micaGlint * 0.25, 34, 242);
        px[idx + 2] = THREE.MathUtils.clamp(base + 6 - ironBand * 0.20 - mossSpot * 28 - crack * 22 + micaGlint * 0.28, 38, 245);
        px[idx + 3] = 255;

        const rVal = THREE.MathUtils.clamp(216 - crag * 50 + mossSpot * 24 - micaGlint * 0.95, 92, 248);
        rPx[idx] = rVal;
        rPx[idx + 1] = rVal;
        rPx[idx + 2] = rVal;
        rPx[idx + 3] = 255;

        height[y * size + x] = crag;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const map = this.register(new THREE.CanvasTexture(canvas), true, 12, 12);
    const roughnessMap = this.register(new THREE.CanvasTexture(rCanvas), false, 12, 12);
    const normalMap = this.register(createHeightToNormalMap(height, size, 4.7), false, 12, 12);
    const aoMap = this.register(createHeightToAOMap(height, size, 3.4), false, 12, 12);
    return { map, normalMap, roughnessMap, aoMap };
  }

  private buildRiverbedSubstratePBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    const img = ctx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const px = img.data;
    const rPx = rImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const sandWave =
          Math.sin((u * 14 + seamlessNoise2D(u * 5, v * 5, 5) * 1.45) * Math.PI * 2) * 0.5 + 0.5;
        const gravelPatch = seamlessFbm2D(u, v, 14, 3);
        const fineSand = seamlessNoise2D(u * 68, v * 68, 68);
        const pebble = seamlessNoise2D(u * 32, v * 32, 32);
        const shellSpeck = fineSand > 0.87 ? (fineSand - 0.87) * 5.2 : 0;
        const gravelMask = THREE.MathUtils.smoothstep(gravelPatch, 0.44, 0.72);
        const h = THREE.MathUtils.clamp(
          sandWave * (1 - gravelMask * 0.45) * 0.42 + gravelPatch * 0.34 + pebble * gravelMask * 0.34 + fineSand * 0.1,
          0,
          1
        );

        const idx = (y * size + x) * 4;
        // Golden quartz sand (#c4a976) blended with multi-tone river gravel pebbles (#807360 -> #57524c) + pale shell flecks
        const sandR = 178 + sandWave * 28 + fineSand * 16;
        const sandG = 152 + sandWave * 24 + fineSand * 12;
        const sandB = 104 + sandWave * 18 + fineSand * 8;
        const gravR = 92 + pebble * 68 + shellSpeck * 55;
        const gravG = 86 + pebble * 58 + shellSpeck * 52;
        const gravB = 76 + pebble * 52 + shellSpeck * 48;

        px[idx] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(sandR, gravR, gravelMask), 46, 232);
        px[idx + 1] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(sandG, gravG, gravelMask), 44, 224);
        px[idx + 2] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(sandB, gravB, gravelMask), 38, 198);
        px[idx + 3] = 255;

        const rVal = THREE.MathUtils.clamp(192 - gravelMask * 48 - pebble * 28 + sandWave * 18, 92, 234);
        rPx[idx] = rVal;
        rPx[idx + 1] = rVal;
        rPx[idx + 2] = rVal;
        rPx[idx + 3] = 255;

        height[y * size + x] = h;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const map = this.register(new THREE.CanvasTexture(canvas), true, 6, 6);
    const roughnessMap = this.register(new THREE.CanvasTexture(rCanvas), false, 6, 6);
    const normalMap = this.register(createHeightToNormalMap(height, size, 4.0), false, 6, 6);
    const aoMap = this.register(createHeightToAOMap(height, size, 2.8), false, 6, 6);
    return { map, normalMap, roughnessMap, aoMap };
  }

  private buildSandGravelPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    const img = ctx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const px = img.data;
    const rPx = rImg.data;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const ripple =
          Math.sin((u * 18 + seamlessNoise2D(u * 4, v * 4, 4) * 1.15) * Math.PI * 2) * 0.5 + 0.5;
        const macro = seamlessFbm2D(u, v, 10, 3);
        const pebble = seamlessNoise2D(u * 38, v * 38, 38);
        const microGrain = seamlessNoise2D(u * 96, v * 96, 96);
        const shinglePocket = THREE.MathUtils.smoothstep(macro, 0.52, 0.78);
        const h = THREE.MathUtils.clamp(
          ripple * 0.45 * (1 - shinglePocket * 0.6) + pebble * (0.18 + shinglePocket * 0.42) + microGrain * 0.14,
          0,
          1
        );

        const idx = (y * size + x) * 4;
        const quartzR = 204 + ripple * 24 + microGrain * 18;
        const quartzG = 184 + ripple * 20 + microGrain * 14;
        const quartzB = 136 + ripple * 16 + microGrain * 12;
        const gravTone = 98 + pebble * 74;

        px[idx] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(quartzR, gravTone * 1.06, shinglePocket), 64, 240);
        px[idx + 1] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(quartzG, gravTone * 0.99, shinglePocket), 60, 228);
        px[idx + 2] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(quartzB, gravTone * 0.88, shinglePocket), 52, 206);
        px[idx + 3] = 255;

        const rVal = THREE.MathUtils.clamp(212 - shinglePocket * 56 - pebble * 22, 102, 242);
        rPx[idx] = rVal;
        rPx[idx + 1] = rVal;
        rPx[idx + 2] = rVal;
        rPx[idx + 3] = 255;

        height[y * size + x] = h;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const map = this.register(new THREE.CanvasTexture(canvas), true, 16, 14);
    const roughnessMap = this.register(new THREE.CanvasTexture(rCanvas), false, 16, 14);
    const normalMap = this.register(createHeightToNormalMap(height, size, 3.8), false, 16, 14);
    const aoMap = this.register(createHeightToAOMap(height, size, 2.6), false, 16, 14);
    return { map, normalMap, roughnessMap, aoMap };
  }

  private buildCrocSkinPBR(size: number): PBRTextureSet {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d')!;
    const height = new Float32Array(size * size);

    const img = ctx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const px = img.data;
    const rPx = rImg.data;

    const cellsX = 12;
    const cellsY = 16;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      const gy = (v * cellsY) % 1;
      const row = Math.floor(v * cellsY);
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const gx = ((u * cellsX) + (row % 2) * 0.5) % 1;
        const dx = (gx - 0.5) * 2;
        const dy = (gy - 0.5) * 2;
        const distSq = dx * dx + dy * dy;
        const scuteDome = Math.max(0, 1 - distSq * 1.15);
        const ridge = Math.max(0, 1 - Math.abs(dx) * 3.5) * Math.max(0, 1 - Math.abs(dy) * 1.4) * 0.45;
        const micro = hash2D(x * 0.9, y * 0.9) * 0.12;
        const h = THREE.MathUtils.clamp(scuteDome * 0.72 + ridge + micro, 0, 1);

        const idx = (y * size + x) * 4;
        const crevice = scuteDome < 0.14 ? 0.58 : 1.0;
        px[idx] = THREE.MathUtils.clamp((44 + h * 34) * crevice, 16, 120);
        px[idx + 1] = THREE.MathUtils.clamp((58 + h * 40) * crevice, 20, 140);
        px[idx + 2] = THREE.MathUtils.clamp((40 + h * 26) * crevice, 16, 110);
        px[idx + 3] = 255;

        // Wet armored scales glisten on crests, matte inside crevices
        const rVal = THREE.MathUtils.clamp(165 - h * 92, 58, 225);
        rPx[idx] = rVal;
        rPx[idx + 1] = rVal;
        rPx[idx + 2] = rVal;
        rPx[idx + 3] = 255;

        height[y * size + x] = h;
      }
    }
    ctx.putImageData(img, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const map = this.register(new THREE.CanvasTexture(canvas), true, 2, 3);
    const roughnessMap = this.register(new THREE.CanvasTexture(rCanvas), false, 2, 3);
    const normalMap = this.register(createHeightToNormalMap(height, size, 3.8), false, 2, 3);
    const aoMap = this.register(createHeightToAOMap(height, size, 3.0), false, 2, 3);
    return { map, normalMap, roughnessMap, aoMap };
  }

  private buildLouverVent(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    for (let y = 26; y < 236; y += 22) {
      ctx.fillStyle = '#374151';
      ctx.fillRect(20, y, 216, 10);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(20, y + 10, 216, 4);
    }
    return this.register(new THREE.CanvasTexture(c), true);
  }

  private buildBuyPointsBoard(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 246);

    ctx.fillStyle = '#a3e635';
    ctx.font = '900 42px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUY POINTS', 256, 52);

    const cards = [
      { label: '+10', x: 56, c1: '#38bdf8', c2: '#0284c7' },
      { label: '+50', x: 196, c1: '#c084fc', c2: '#7e22ce' },
      { label: '+100', x: 336, c1: '#4ade80', c2: '#15803d' },
    ];
    cards.forEach((cd) => {
      const g = ctx.createLinearGradient(cd.x, 86, cd.x + 120, 224);
      g.addColorStop(0, cd.c1);
      g.addColorStop(1, cd.c2);
      ctx.fillStyle = g;
      ctx.fillRect(cd.x, 86, 120, 138);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.strokeRect(cd.x, 86, 120, 138);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 34px "Chakra Petch", sans-serif';
      ctx.fillText('P', cd.x + 60, 142);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px "JetBrains Mono", monospace';
      ctx.fillText(cd.label, cd.x + 60, 196);
    });
    return this.registerStaticCanvas(c);
  }

  private buildLoadoutBoard(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#334155';
    ctx.fillRect(10, 10, 492, 236);

    ctx.fillStyle = '#facc15';
    ctx.font = '900 36px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ADVANCED LOADOUT', 256, 48);

    const slots = [
      { label: 'RPG', bg: '#38bdf8', x: 86 },
      { label: 'MINIGUN', bg: '#f97316', x: 256 },
      { label: 'GRENADE', bg: '#4ade80', x: 426 },
    ];
    slots.forEach((s) => {
      ctx.fillStyle = s.bg;
      ctx.beginPath();
      ctx.arc(s.x, 140, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 22px "Chakra Petch", sans-serif';
      ctx.fillText(s.label, s.x, 148);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.fillText(s.label, s.x, 224);
    });
    return this.registerStaticCanvas(c);
  }

  private buildCautionPlaque(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 176);
    ctx.fillStyle = '#18181b';
    ctx.textAlign = 'center';
    ctx.font = '900 40px "Chakra Petch", sans-serif';
    ctx.fillText('CAUTION', 128, 108);
    return this.registerStaticCanvas(c);
  }

  private buildElevatorSign(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 304);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 62px "Chakra Petch", sans-serif';
    ctx.fillText('↑ ↓', 128, 86);
    ctx.strokeRect(48, 114, 160, 112);
    ctx.font = '800 32px "Chakra Petch", sans-serif';
    ctx.fillText('ELEVATOR', 128, 276);
    return this.registerStaticCanvas(c);
  }

  private buildPcScreenTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 256, 160);
    g.addColorStop(0, '#0284c7');
    g.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(18, 20, 130, 88);
    ctx.fillStyle = 'rgba(56,189,248,0.45)';
    ctx.fillRect(160, 20, 78, 52);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 140, 256, 20);
    return this.registerStaticCanvas(c);
  }

  private buildAgendaBoard(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 308);
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.font = '800 32px "Chakra Petch", sans-serif';
    ctx.fillText("Today's", 128, 54);
    ctx.fillText('Agenda', 128, 90);
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('• Check Turbines', 24, 146);
    ctx.fillText('• Monitor Flow', 24, 186);
    ctx.fillText('• Open Valves', 24, 226);
    ctx.fillText('• Guard Control', 24, 266);
    return this.registerStaticCanvas(c);
  }

  private buildFireExitSign(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 30px "Chakra Petch", sans-serif';
    ctx.fillText('EMERGENCY', 128, 52);
    ctx.fillText('EXIT', 128, 94);
    return this.registerStaticCanvas(c);
  }

  private buildFirePointSign(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(10, 10, 120, 172);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(136, 10, 110, 172);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 22px "Chakra Petch", sans-serif';
    ctx.fillText('FIRE', 70, 86);
    ctx.fillText('POINT', 70, 116);
    ctx.fillText('EXT.', 191, 102);
    return this.registerStaticCanvas(c);
  }

  private buildServerRackTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 512);
    for (let y = 14; y < 498; y += 26) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, y, 228, 18);
      ctx.fillStyle = y % 52 === 14 ? '#38bdf8' : '#22c55e';
      ctx.fillRect(24, y + 6, 8, 6);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(42, y + 6, 8, 6);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(66, y + 5, 160, 8);
    }
    return this.registerStaticCanvas(c);
  }

  public createSignTexture(
    lines: string[],
    opts?: {
      bg?: string;
      fg?: string;
      accent?: string;
      fontSize?: number;
      width?: number;
      height?: number;
      arrowDown?: boolean;
      dangerHeader?: boolean;
      transparentBg?: boolean;
    }
  ): THREE.CanvasTexture {
    const w = opts?.width ?? 512;
    const h = opts?.height ?? 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;

    if (!opts?.transparentBg) {
      ctx.fillStyle = opts?.bg ?? '#272a30';
      ctx.fillRect(0, 0, w, h);
    }

    if (opts?.dangerHeader) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, h * 0.34);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }

    ctx.fillStyle = opts?.fg ?? '#18181b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const baseSize = opts?.fontSize ?? Math.floor(h / (lines.length + 1.4));
    ctx.font = `900 ${baseSize}px "Chakra Petch", sans-serif`;

    const startY = opts?.arrowDown ? h * 0.32 : h * 0.5 - ((lines.length - 1) * baseSize * 1.15) / 2;
    lines.forEach((line, idx) => {
      if (opts?.dangerHeader && idx === 0) {
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = opts?.fg ?? '#18181b';
      }
      ctx.fillText(line, w / 2, startY + idx * baseSize * 1.15);
    });

    if (opts?.arrowDown) {
      const bx = w / 2 - 36;
      const by = h * 0.6;
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(bx, by, 72, 72);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(w / 2, by + 56);
      ctx.lineTo(w / 2 + 22, by + 30);
      ctx.lineTo(w / 2 + 8, by + 30);
      ctx.lineTo(w / 2 + 8, by + 14);
      ctx.lineTo(w / 2 - 8, by + 14);
      ctx.lineTo(w / 2 - 8, by + 30);
      ctx.lineTo(w / 2 - 22, by + 30);
      ctx.closePath();
      ctx.fill();
    }

    return this.registerStaticCanvas(c);
  }

  private buildCrackDecalTexture(seed = 0): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);

    // Subtle damp concrete seepage ring around stress fracture core
    const seep = ctx.createRadialGradient(128, 128, 8, 128, 128, 110);
    seep.addColorStop(0, 'rgba(15, 23, 34, 0.72)');
    seep.addColorStop(0.52, 'rgba(20, 32, 46, 0.32)');
    seep.addColorStop(1, 'rgba(20, 32, 46, 0)');
    ctx.fillStyle = seep;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.fill();

    // Procedurally seeded spider-web concrete fractures with secondary branching fissures
    const branches = 7 + (seed % 5);
    for (let i = 0; i < branches; i++) {
      let ang = (i / branches) * Math.PI * 2 + (hash2D(i + seed, 3 + seed) - 0.5) * 0.55;
      let cx = 128;
      let cy = 128;
      const maxSteps = 5 + Math.floor(hash2D(i, seed + 5) * 4);
      for (let s = 0; s < maxSteps; s++) {
        const w = Math.max(1.2, 5.2 - s * 0.65);
        ctx.strokeStyle = s < 3 ? 'rgba(12, 16, 22, 0.96)' : 'rgba(18, 24, 32, 0.84)';
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ang += (hash2D(i * 13 + s + seed, 7 + seed) - 0.5) * 0.72;
        const step = 11 + hash2D(s + seed, i * 3) * 11;
        cx += Math.cos(ang) * step;
        cy += Math.sin(ang) * step;
        ctx.lineTo(cx, cy);
        ctx.stroke();

        // Secondary fork crack at mid-arm
        if (s === 2 && hash2D(i, seed + 19) > 0.35) {
          let subAng = ang + (hash2D(seed + i, 29) > 0.5 ? 0.65 : -0.65);
          let sx = cx;
          let sy = cy;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          for (let k = 0; k < 3; k++) {
            subAng += (hash2D(k + seed, i) - 0.5) * 0.45;
            sx += Math.cos(subAng) * 11;
            sy += Math.sin(subAng) * 11;
            ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
      }
    }
    const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 30);
    g.addColorStop(0, 'rgba(6, 10, 14, 0.98)');
    g.addColorStop(0.55, 'rgba(20, 26, 34, 0.72)');
    g.addColorStop(1, 'rgba(20, 26, 34, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 32, 0, Math.PI * 2);
    ctx.fill();

    return this.registerStaticCanvas(c);
  }

  private buildOilIncSignTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(0, 0, 768, 384);

    // Oil droplet badge circle at top center (Screenshot 7)
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(384, 118, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#d1d5db';
    ctx.beginPath();
    ctx.moveTo(384, 72);
    ctx.bezierCurveTo(422, 118, 422, 160, 384, 162);
    ctx.bezierCurveTo(346, 160, 346, 118, 384, 72);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 42px "Chakra Petch", sans-serif';
    ctx.fillText('SPECIAL UNIT BASE OF OIL INC.', 384, 246);

    ctx.fillStyle = '#eab308';
    ctx.font = 'italic 700 22px "Chakra Petch", sans-serif';
    ctx.fillText('OIL RAIDER GAMEPASS REQUIRED', 384, 294);

    return this.registerStaticCanvas(c);
  }

  private buildNukeConsoleTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '900 40px "Chakra Petch", sans-serif';
    ctx.fillText('NUKE ALL', 178, 92);
    ctx.fillText('PLAYERS', 178, 138);
    ctx.fillStyle = '#ea580c';
    ctx.font = '900 22px "Chakra Petch", sans-serif';
    ctx.fillText('ONE TIME USE ONLY', 178, 184);

    // Radioactive trefoil yellow circle on right (Screenshots 9, 10, 13)
    const cx = 408;
    const cy = 128;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    for (let k = 0; k < 3; k++) {
      const a0 = (k * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 56, a0 - 0.45, a0 + 0.45);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();

    return this.registerStaticCanvas(c);
  }

  private buildSelfDestructTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 312);

    ctx.fillStyle = '#09090b';
    ctx.textAlign = 'center';
    ctx.font = '900 32px "Chakra Petch", sans-serif';
    ctx.fillText('SELF', 128, 44);
    ctx.fillText('DESTRUCTION', 128, 78);
    ctx.fillStyle = '#dc2626';
    ctx.font = '800 18px "Chakra Petch", sans-serif';
    ctx.fillText('ONE TIME USE ONLY', 128, 108);

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(128, 200, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 8;
    ctx.stroke();

    return this.registerStaticCanvas(c);
  }

  private buildNoticePlaque(title: string, accent: string, body: string[], yellowWarn = false): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0b101b';
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 376, 248);

    ctx.fillStyle = yellowWarn ? '#facc15' : accent;
    ctx.textAlign = 'center';
    ctx.font = '900 28px "Chakra Petch", sans-serif';
    ctx.fillText(yellowWarn ? `${title} ⚠` : title, 192, 42);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    body.forEach((line, idx) => {
      ctx.fillText(line, 192, 86 + idx * 32);
    });

    return this.registerStaticCanvas(c);
  }

  private buildCreatorsPlaqueTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, 384, 320);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 376, 312);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '800 24px "Chakra Petch", sans-serif';
    ctx.fillText('Indestructible Dam', 192, 48);
    ctx.fillStyle = '#facc15';
    ctx.font = '700 22px "Chakra Petch", sans-serif';
    ctx.fillText('Chief Builder & Ops', 192, 118);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Hydro Control Lead', 192, 198);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PBR Physics & Fluid Core', 192, 232);

    return this.registerStaticCanvas(c);
  }

  private buildEvacGoHereTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 448;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0b1422';
    ctx.fillRect(0, 0, 384, 448);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 368, 432);

    ctx.fillStyle = '#0369a1';
    ctx.fillRect(102, 26, 180, 166);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.strokeRect(106, 30, 172, 158);
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.font = '900 42px "Chakra Petch", sans-serif';
    ctx.fillText('▲ ▼', 192, 86);
    ctx.strokeRect(142, 104, 100, 66);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '900 30px "Chakra Petch", sans-serif';
    ctx.fillText('MAG-LIFT', 192, 250);
    ctx.fillText('EVACUATION:', 192, 290);
    ctx.fillStyle = '#00f0ff';
    ctx.font = '900 36px "Chakra Petch", sans-serif';
    ctx.fillText('AIRLOCK POD', 192, 344);

    return this.registerStaticCanvas(c);
  }

  private buildGarageUnitTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#09111e';
    ctx.fillRect(0, 0, 384, 128);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 376, 120);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '900 34px "Chakra Petch", sans-serif';
    ctx.fillText('MECH BAY // UNIT-01', 192, 56);
    ctx.fillStyle = '#22d3ee';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('HYDRO-FLEET PRESSURIZED DOCK', 192, 96);

    return this.registerStaticCanvas(c);
  }

  private buildClickToggleTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0b1420';
    ctx.fillRect(0, 0, 192, 256);
    ctx.fillStyle = '#0f293a';
    ctx.fillRect(24, 20, 144, 138);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 20, 144, 138);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(96, 89, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#111c2d';
    ctx.fillRect(14, 174, 164, 66);
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.font = '800 22px "Chakra Petch", sans-serif';
    ctx.fillText('CYBER-LOCK', 96, 200);
    ctx.fillText('ACTUATE [E]', 96, 226);

    return this.registerStaticCanvas(c);
  }

  private buildSideMonitorTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#040914';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 246);

    ctx.save();
    ctx.translate(256, 128);
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.restore();

    return this.registerStaticCanvas(c);
  }

  private buildRedBoomStripe(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#00f0ff' : '#0b1424';
      ctx.fillRect(x, 0, 32, 64);
    }
    return this.register(new THREE.CanvasTexture(c), true);
  }

  private buildPrimaryWaterVortexTexture(): THREE.CanvasTexture {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    // Deep sapphire-indigo pressurized jet base
    const bg = ctx.createLinearGradient(0, 0, size, 0);
    bg.addColorStop(0, '#072a5e');
    bg.addColorStop(0.5, '#0369a1');
    bg.addColorStop(1, '#072a5e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Helical high-velocity laminar cyan-electric filaments wrapping seamlessly
    for (let f = 0; f < 28; f++) {
      const baseX = (f / 28) * size;
      const bright = f % 3 === 0;
      ctx.strokeStyle = bright
        ? 'rgba(186, 246, 255, 0.85)'
        : f % 2 === 0
        ? 'rgba(34, 211, 238, 0.62)'
        : 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = bright ? 5.5 : 3.2;
      for (const wrapOff of [-size, 0, size]) {
        ctx.beginPath();
        for (let y = 0; y <= size; y += 16) {
          const t = y / size;
          const px = baseX + wrapOff + t * size * 0.5 + Math.sin(t * Math.PI * 4 + f) * 14;
          if (y === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      }
    }

    // Periodic Mach pressure bands & sharp cavitation bubble micro-clusters
    for (let band = 0; band < 8; band++) {
      const by = (band / 8) * size;
      const g = ctx.createLinearGradient(0, by, 0, by + 44);
      g.addColorStop(0, 'rgba(224, 249, 255, 0)');
      g.addColorStop(0.5, 'rgba(224, 249, 255, 0.42)');
      g.addColorStop(1, 'rgba(224, 249, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, by, size, 44);
    }

    for (let i = 0; i < 420; i++) {
      const rx = hash2D(i * 1.7, 13.3) * size;
      const ry = hash2D(29.1, i * 2.3) * size;
      const r = 1.2 + hash2D(i, i * 0.7) * 3.8;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.82)' : 'rgba(103,232,249,0.58)';
      ctx.beginPath();
      ctx.ellipse(rx, ry, r * 0.65, r * 2.4, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    return this.register(new THREE.CanvasTexture(c), true, 1, 1);
  }

  private buildSecondaryWaterCascadeTexture(): THREE.CanvasTexture {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    // Rich emerald-aqua turbulent cascade base
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#047857');
    bg.addColorStop(0.45, '#0d9488');
    bg.addColorStop(1, '#0f766e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Braided sinuous whitewater cascade ribbons
    for (let s = 0; s < 22; s++) {
      const sx = (s / 22) * size;
      ctx.strokeStyle =
        s % 2 === 0 ? 'rgba(236, 254, 255, 0.72)' : 'rgba(153, 246, 228, 0.52)';
      ctx.lineWidth = s % 3 === 0 ? 11 : 6;
      for (const wrapOff of [-size, 0, size]) {
        ctx.beginPath();
        for (let y = 0; y <= size; y += 16) {
          const t = y / size;
          const wave = Math.sin(t * Math.PI * 6 + s * 1.3) * 24 + Math.cos(t * Math.PI * 2 - s) * 10;
          const px = sx + wrapOff + wave;
          if (y === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      }
    }

    // Cellular honeycomb aerated foam patches (distinct organic froth look)
    for (let i = 0; i < 360; i++) {
      const fx = hash2D(i * 3.1, 71.9) * size;
      const fy = hash2D(19.7, i * 4.3) * size;
      const rad = 3.5 + hash2D(i * 0.9, 5.1) * 11.5;
      const fg = ctx.createRadialGradient(fx, fy, rad * 0.15, fx, fy, rad);
      fg.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
      fg.addColorStop(0.6, 'rgba(204, 251, 241, 0.45)');
      fg.addColorStop(1, 'rgba(204, 251, 241, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    return this.register(new THREE.CanvasTexture(c), true, 1, 1);
  }

  public dispose(): void {
    this.disposables.forEach((t) => t.dispose());
    this.disposables = [];
  }
}

export class MonitorScreenRenderer {
  public waterScreenTex: THREE.CanvasTexture;
  public statusScreenTex: THREE.CanvasTexture;
  public turbineScreenTex: THREE.CanvasTexture;
  public flowScreenTex: THREE.CanvasTexture;
  public quotaScreenTex: THREE.CanvasTexture;
  public primaryScreenTex: THREE.CanvasTexture;

  private waterCanvas: HTMLCanvasElement;
  private statusCanvas: HTMLCanvasElement;
  private turbineCanvas: HTMLCanvasElement;
  private flowCanvas: HTMLCanvasElement;
  private quotaCanvas: HTMLCanvasElement;
  private primaryCanvas: HTMLCanvasElement;
  private lastDraw = 0;

  constructor(maxAnisotropy: number) {
    // Power-of-two canvases eliminate WebGL2 NPOT resize conversions and dynamic mipmap rebuild stalls
    this.waterCanvas = this.makeCanvas(512, 256);
    this.statusCanvas = this.makeCanvas(512, 256);
    this.turbineCanvas = this.makeCanvas(512, 256);
    this.flowCanvas = this.makeCanvas(256, 256);
    this.quotaCanvas = this.makeCanvas(512, 256);
    this.primaryCanvas = this.makeCanvas(512, 256);

    this.waterScreenTex = this.makeTex(this.waterCanvas, maxAnisotropy);
    this.statusScreenTex = this.makeTex(this.statusCanvas, maxAnisotropy);
    this.turbineScreenTex = this.makeTex(this.turbineCanvas, maxAnisotropy);
    this.flowScreenTex = this.makeTex(this.flowCanvas, maxAnisotropy);
    this.quotaScreenTex = this.makeTex(this.quotaCanvas, maxAnisotropy);
    this.primaryScreenTex = this.makeTex(this.primaryCanvas, maxAnisotropy);
  }

  private makeCanvas(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  private makeTex(c: HTMLCanvasElement, aniso: number): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(4, Math.max(1, aniso));
    return tex;
  }

  private screenIndex = 0;

  public update(t: DamTelemetry, nowSec: number): void {
    if (nowSec - this.lastDraw < 0.14) return;
    this.lastDraw = nowSec;
    const slot = this.screenIndex % 6;
    this.screenIndex++;

    if (slot === 0) {
      const ctx = this.waterCanvas.getContext('2d')!;
      ctx.fillStyle = '#030812';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 504, 248);
      ctx.fillStyle = '#0a1628';
      ctx.fillRect(22, 22, 224, 212);
      ctx.fillRect(266, 22, 224, 212);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 26px "Chakra Petch", sans-serif';
      ctx.fillText('HYDRO', 134, 62);
      ctx.fillText('HEAD LVL', 134, 94);
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('CRITICAL', 378, 62);
      ctx.fillText('LIMIT', 378, 94);

      ctx.font = '700 60px "JetBrains Mono", monospace';
      ctx.fillStyle = t.waterLevel > t.criticalLevel - 35 ? '#fb923c' : '#00f0ff';
      ctx.fillText(Math.round(t.waterLevel).toString(), 134, 178);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(Math.round(t.criticalLevel).toString(), 378, 178);
      this.waterScreenTex.needsUpdate = true;
    } else if (slot === 1) {
      const ctx = this.statusCanvas.getContext('2d')!;
      ctx.fillStyle = '#030916';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#0c1f36';
      ctx.fillRect(0, 0, 512, 54);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 508, 252);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.font = '800 32px "Chakra Petch", sans-serif';
      ctx.fillText('CORE TELEMETRY // MK.IX', 256, 39);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('SYSTEM MATRIX STATUS', 256, 86);

      const isDanger = t.status === 'CRITICAL' || t.status === 'BREACHED' || t.waterLevel >= 325;
      const isUnstable = t.status === 'UNSTABLE' || (t.status === 'RISING' && t.waterLevel >= 285);
      ctx.fillStyle = isDanger ? '#f43f5e' : isUnstable ? '#f59e0b' : '#00f0ff';
      ctx.font = '800 46px "Chakra Petch", sans-serif';
      ctx.fillText(isDanger ? 'CRITICAL ⚠' : isUnstable ? 'UNSTABLE ⚠' : 'NOMINAL', 256, 152);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(
        `6-ROOM WING OK · VISION: ${t.visionMode?.enabled ? 'BIO-SONAR ON' : 'STD'}`,
        256,
        196
      );
      ctx.fillStyle = t.tiamatPrime?.exclusionBreached || (t.tiamatPrime?.turbineIrritationPct ?? 0) >= 52 ? '#f43f5e' : '#a78bfa';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(
        `TIAMAT-PRIME: ${t.tiamatPrime?.seismicPulseHz ?? 4.4}Hz · ${t.tiamatPrime?.behaviorState ?? 'ABYSSAL_DORMANCY'}`,
        256,
        226
      );
      this.statusScreenTex.needsUpdate = true;
    } else if (slot === 2) {
      const ctx = this.turbineCanvas.getContext('2d')!;
      ctx.save();
      ctx.scale(512 / 640, 256 / 360);
      ctx.fillStyle = '#030812';
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = '#0b1e33';
      ctx.fillRect(0, 0, 640, 48);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 636, 356);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.font = '800 26px "Chakra Petch", sans-serif';
      ctx.fillText('MAG-LEV HYDRO TURBINE ARRAY [1-5]', 320, 34);

      const highWater = t.waterLevel > t.safetyLevel - 15;
      if (highWater) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(0, 48, 640, 32);
        ctx.fillStyle = '#09090b';
        ctx.font = '900 18px "Chakra Petch", sans-serif';
        ctx.fillText('WARNING ⚠ HIGH HEAD PRESSURE - DISCHARGE REQUIRED!', 320, 70);
      }

      for (let idx = 0; idx < t.turbines.length; idx++) {
        const tb = t.turbines[idx];
        const cx = 64 + idx * 128;
        const cy = 192;
        const rpmRatio = tb.rpmRatio ?? (tb.active && tb.health > 20 ? 1 : 0);
        const status =
          tb.status ??
          (tb.health <= 20 || tb.jammed ? 'JAMMED' : tb.active ? 'RUNNING' : 'STOPPED');
        const accentHex =
          status === 'RUNNING'
            ? '#00f0ff'
            : status === 'RESTARTING'
            ? '#34d399'
            : status === 'SHUTTING_DOWN'
            ? '#f59e0b'
            : status === 'JAMMED'
            ? '#f43f5e'
            : '#64748b';
        const bladeHex =
          status === 'RUNNING'
            ? '#38bdf8'
            : status === 'RESTARTING'
            ? '#6ee7b7'
            : status === 'SHUTTING_DOWN'
            ? '#fbbf24'
            : status === 'JAMMED'
            ? '#fda4af'
            : '#475569';
        const spinPhase = rpmRatio > 0.001 ? nowSec * (1.2 + rpmRatio * 5.2) + idx * 0.7 : idx * 0.7;

        ctx.fillStyle = '#e0f2fe';
        ctx.font = '800 19px "Chakra Petch", sans-serif';
        ctx.fillText(`BAY-0${tb.id}`, cx, 118);

        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = bladeHex;
        for (let b = 0; b < 7; b++) {
          const a = spinPhase + (b / 7) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
          ctx.quadraticCurveTo(
            cx + Math.cos(a + 0.5) * 32,
            cy + Math.sin(a + 0.5) * 32,
            cx + Math.cos(a + 0.15) * 38,
            cy + Math.sin(a + 0.15) * 38
          );
          ctx.lineTo(cx + Math.cos(a + 0.42) * 34, cy + Math.sin(a + 0.42) * 34);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#030812';
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();

        const shortLabel =
          status === 'SHUTTING_DOWN' ? 'COASTING' : status === 'RESTARTING' ? 'SPIN UP' : status;
        ctx.fillStyle = accentHex;
        ctx.font = '900 18px "Chakra Petch", sans-serif';
        ctx.fillText(shortLabel, cx, 290);
      }
      ctx.restore();
      this.turbineScreenTex.needsUpdate = true;
    } else if (slot === 3) {
      const ctx = this.flowCanvas.getContext('2d')!;
      ctx.save();
      ctx.scale(256 / 320, 256 / 360);
      ctx.fillStyle = '#030812';
      ctx.fillRect(0, 0, 320, 360);
      ctx.fillStyle = '#0b1e33';
      ctx.fillRect(0, 0, 320, 48);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.font = '800 22px "Chakra Petch", sans-serif';
      ctx.fillText('FLUX VECTOR FLOW', 160, 33);

      ctx.save();
      ctx.translate(82, 122);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#0369a1';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 4;
      ctx.fillRect(-26, -26, 52, 52);
      ctx.strokeRect(-26, -26, 52, 52);
      ctx.restore();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 30px sans-serif';
      ctx.fillText('⚡', 82, 134);

      ctx.fillStyle = t.flowRate >= 0 ? '#38bdf8' : '#34d399';
      ctx.font = '800 30px "Chakra Petch", sans-serif';
      ctx.fillText(t.flowRate >= 0 ? 'RISING' : 'VENTING', 214, 132);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('HYDRO FLUX', 160, 204);
      ctx.fillText('DISCHARGE', 160, 232);

      ctx.fillStyle = '#0a1c30';
      ctx.fillRect(46, 272, 228, 56);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(46, 272, 228, 56);
      ctx.fillStyle = '#00f0ff';
      ctx.font = '800 38px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(Math.abs(t.flowRate) * 2.5)}`, 160, 314);
      ctx.restore();
      this.flowScreenTex.needsUpdate = true;
    } else if (slot === 4) {
      const ctx = this.quotaCanvas.getContext('2d')!;
      ctx.save();
      ctx.scale(512 / 448, 256 / 280);
      ctx.fillStyle = '#030812';
      ctx.fillRect(0, 0, 448, 280);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, 442, 274);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.font = '700 30px "Chakra Petch", sans-serif';
      ctx.fillText('QUANTUM GRID QUOTA', 224, 48);

      const rem = Math.max(0, Math.round(t.quotaTimeLeft ?? 44));
      const mm = String(Math.floor(rem / 60)).padStart(2, '0');
      const ss = String(rem % 60).padStart(2, '0');
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`Cycle T-Minus: ${mm}:${ss}`, 224, 88);

      const pct = Math.round(t.energyQuota);
      const mwh = Math.round((pct / 100) * 10568);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`${mwh.toLocaleString()} / 10,568 MWh (${pct}%)`, 224, 122);

      ctx.fillStyle = '#0c1624';
      ctx.fillRect(28, 142, 392, 46);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(28, 142, Math.max(0, 392 * (t.energyQuota / 100)), 46);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 142, 392, 46);

      ctx.fillStyle = '#34d399';
      ctx.font = '800 32px "Chakra Petch", sans-serif';
      ctx.fillText('100% = +30 CREDITS', 224, 242);
      ctx.restore();
      this.quotaScreenTex.needsUpdate = true;
    } else {
      const ctx = this.primaryCanvas.getContext('2d')!;
      ctx.save();
      ctx.scale(1, 256 / 280);
      ctx.fillStyle = '#030812';
      ctx.fillRect(0, 0, 512, 280);
      ctx.fillStyle = '#0b1e33';
      ctx.fillRect(0, 0, 512, 48);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 508, 276);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00f0ff';
      ctx.font = '900 24px "Chakra Petch", sans-serif';
      ctx.fillText('PRIMARY DAM · 5-TURBINE & SEISMIC CORE', 256, 33);

      const pTurbines = t.primaryDam.turbines;
      const totalP = Math.max(1, pTurbines.length);
      let pActive = 0;
      let pMw = 0;
      for (let i = 0; i < pTurbines.length; i++) {
        if (pTurbines[i].active) pActive++;
        pMw += pTurbines[i].powerOutput;
      }
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`LAKE HEAD ${t.primaryDam.upperReservoirLevel.toFixed(1)}m · GORGE ${t.connectingRiverFlowM3s.toFixed(1)} m³/s · NO GATES`, 256, 86);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 26px "Chakra Petch", sans-serif';
      ctx.fillText(`FRONT TURBINES (PT-1..5): ${pActive}/${totalP}`, 256, 134);

      ctx.fillStyle = pActive > 0 ? '#34d399' : '#fb923c';
      ctx.font = '900 38px "JetBrains Mono", monospace';
      ctx.fillText(`${pMw} MW ACTIVE`, 256, 188);

      const irr = t.tiamatPrime?.turbineIrritationPct ?? 8;
      ctx.fillStyle = irr >= 52 ? '#f43f5e' : '#c084fc';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(
        `TIAMAT-PRIME: ${t.tiamatPrime?.simulatedDepthM ?? 760}m · IRRIT ${irr}% · ${t.tiamatPrime?.seismicPulseHz ?? 4.4}Hz`,
        256,
        242
      );
      ctx.restore();
      this.primaryScreenTex.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.waterScreenTex.dispose();
    this.statusScreenTex.dispose();
    this.turbineScreenTex.dispose();
    this.flowScreenTex.dispose();
    this.quotaScreenTex.dispose();
    this.primaryScreenTex.dispose();
  }
}
