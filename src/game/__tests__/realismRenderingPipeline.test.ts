import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MonitorScreenRenderer, TextureLibrary } from '../textures';
import {
  createAtmosphericParticleMaterial,
  createGpuRainMaterial,
  createReservoirWaterMaterial,
  createSkyDomeMaterial,
  createVolumetricShaftMaterial,
} from '../materials';
import { buildDamWorld, DamWorld } from '../worldBuilder';

function createMockCanvas2dContext(): Record<string, unknown> {
  const noop = () => undefined;
  const grad = { addColorStop: noop };
  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    arcTo: noop,
    ellipse: noop,
    rect: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    fillText: noop,
    strokeText: noop,
    measureText: (text: string) => ({ width: text.length * 7 }),
    setLineDash: noop,
    getLineDash: () => [],
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createPattern: () => ({}),
    drawImage: noop,
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: noop,
  };
}

describe('Ultra-Realism Rendering, Crevice AO, Scattering, Planar Water Reflections & Volumetric Particles', () => {
  const prevDocument = (globalThis as { document?: unknown }).document;
  let tex!: TextureLibrary;
  let world!: DamWorld;

  before(() => {
    (globalThis as { document?: unknown }).document = {
      createElement: (tag: string) => {
        if (tag === 'canvas') {
          return {
            width: 512,
            height: 512,
            getContext: () => createMockCanvas2dContext(),
          };
        }
        return {};
      },
    };
    tex = new TextureLibrary(8, true);
    const monitors = new MonitorScreenRenderer(4);
    const scene = new THREE.Scene();
    const water = createReservoirWaterMaterial();
    world = buildDamWorld(scene, tex, monitors, water.material, new THREE.MeshBasicMaterial());
  });

  after(() => {
    tex?.dispose();
    if (prevDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDocument;
    }
  });

  it('generates high-resolution procedural PBR maps and UV-channel-0 crevice ambient occlusion maps', () => {
    assert.equal((tex.concreteDam.map.image as { width: number }).width, 1024);
    assert.equal((tex.rockCliff.map.image as { width: number }).width, 1024);
    assert.equal((tex.brushedMetal.map.image as { width: number }).width, 768);

    const setsWithAO = [
      tex.concreteDam,
      tex.concreteClean,
      tex.rockCliff,
      tex.brushedMetal,
      tex.asphaltRoad,
      tex.floorTile,
      tex.woodPlank,
      tex.diamondPlate,
      tex.brickWall,
      tex.riverbedSubstrate,
      tex.sandGravel,
      tex.crocSkin,
    ];
    for (const set of setsWithAO) {
      assert.ok(set.aoMap, 'Expected crevice aoMap to be generated');
      assert.equal(set.aoMap!.channel, 0, 'aoMap must sample UV channel 0 for procedural box/plane geometry');
      assert.equal(set.aoMap!.colorSpace, THREE.NoColorSpace);
      assert.equal(set.normalMap.colorSpace, THREE.NoColorSpace);
    }
  });

  it('builds DamWorld with MeshPhysicalMaterial wet-film clearcoat, anisotropic steel, and bound aoMaps', () => {
    const mats = world.damMaterials;
    assert.ok(mats.damConcrete instanceof THREE.MeshPhysicalMaterial);
    assert.ok(mats.cleanConcrete instanceof THREE.MeshPhysicalMaterial);
    assert.ok(mats.road instanceof THREE.MeshPhysicalMaterial);
    assert.ok(mats.steel instanceof THREE.MeshPhysicalMaterial);
    assert.ok(mats.terrain instanceof THREE.MeshPhysicalMaterial);
    assert.ok(mats.floorTile instanceof THREE.MeshPhysicalMaterial);

    assert.ok(mats.damConcrete.aoMap);
    assert.ok(mats.terrain.aoMap);
    assert.ok((mats.steel as THREE.MeshPhysicalMaterial).anisotropy > 0.5);
    assert.ok((mats.road as THREE.MeshPhysicalMaterial).clearcoat > 0);
  });

  it('provides Rayleigh + Henyey-Greenstein Mie scattering and Beer-Powder volumetric clouds in SkyDome', () => {
    const sky = createSkyDomeMaterial();
    assert.ok(sky.material.fragmentShader.includes('hgPhase'));
    assert.ok(sky.material.fragmentShader.includes('opticalAirMass'));
    assert.ok(sky.material.fragmentShader.includes('powder'));
    assert.ok(sky.material.fragmentShader.includes('uLightningFlash'));
  });

  it('supports real-time oblique planar reflection sampling and mobile fallback in reservoir water shader', () => {
    const water = createReservoirWaterMaterial();
    assert.equal(water.material.transparent, true);
    assert.equal(water.material.depthWrite, false);
    assert.ok('uHasPlanarRefl' in water.uniforms);
    assert.ok('uPlanarReflTex' in water.uniforms);
    assert.ok('uPlanarReflMatrix' in water.uniforms);
    assert.ok('uPlanarPlaneY' in water.uniforms);
    assert.ok(water.material.vertexShader.includes('vPlanarCoord'));
    assert.ok(water.material.fragmentShader.includes('uHasPlanarRefl > 0.5'));
    assert.ok(water.material.fragmentShader.includes('uMobileMode > 0.5'));
    assert.ok(water.material.fragmentShader.includes('uHasEnvMap > 0.5'));
    assert.ok(water.material.fragmentShader.includes('shallowProximity'));
    assert.equal(/\bfloat\s+active\b/.test(water.material.fragmentShader), false);
  });

  it('constructs wind-streaked GPU rain, volumetric light shafts, and atmospheric dust/marine snow shaders', () => {
    const rain = createGpuRainMaterial();
    assert.ok('uWindVec' in rain.uniforms);
    assert.ok('uSunColor' in rain.uniforms);
    assert.ok('uLightningFlash' in rain.uniforms);
    assert.ok(rain.material.fragmentShader.includes('uWindVec'));

    const shaft = createVolumetricShaftMaterial(0x7dd3fc, 0.12);
    assert.equal(shaft.material.transparent, true);
    assert.equal(shaft.material.depthWrite, false);
    assert.equal(shaft.material.blending, THREE.AdditiveBlending);
    assert.ok(shaft.material.fragmentShader.includes('edgeFade'));

    const dust = createAtmosphericParticleMaterial({
      colorHex: 0xffe8c2,
      intensity: 0.35,
      riseSpeed: 0.6,
      pointScale: 130,
    });
    assert.ok('uAnchorPos' in dust.uniforms);
    assert.ok('uRiseSpeed' in dust.uniforms);
    assert.equal(dust.material.blending, THREE.AdditiveBlending);
    assert.equal(dust.material.depthWrite, false);
  });
});
