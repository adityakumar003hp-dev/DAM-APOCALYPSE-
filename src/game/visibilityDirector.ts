import * as THREE from 'three';

export interface BiomeVisibilityState {
  hadalCavernVisible: boolean;
  primordialExpanseVisible: boolean;
  deepLakeSurfaceVisible: boolean;
  oceanEcosystemVisible: boolean;
  benthicEcosystemVisible: boolean;
  vortarixIslandVisible: boolean;
  secondaryFacilityLightsVisible: boolean;
  chernobogRigVisible: boolean;
  voraxisRigVisible: boolean;
  activeZones: number;
  culledZones: number;
}

export interface BiomeVisibilityInput {
  cameraPos: THREE.Vector3;
  pipActive: boolean;
  pipCameraPos?: THREE.Vector3 | null;
  chernobogPos: { x: number; y: number; z: number };
  chernobogAwakened: boolean;
  voraxisPos: { x: number; y: number; z: number };
  voraxisAwakened: boolean;
  voraxisDuelPhase: string;
}

function anyObserverMatches(
  cam: THREE.Vector3,
  pipActive: boolean,
  pipCam: THREE.Vector3 | null | undefined,
  pred: (p: THREE.Vector3) => boolean
): boolean {
  if (pred(cam)) return true;
  if (pipActive && pipCam && pred(pipCam)) return true;
  return false;
}

export function evaluateBiomeVisibility(
  input: BiomeVisibilityInput,
  out: BiomeVisibilityState = {
    hadalCavernVisible: true,
    primordialExpanseVisible: true,
    deepLakeSurfaceVisible: true,
    oceanEcosystemVisible: true,
    benthicEcosystemVisible: true,
    vortarixIslandVisible: true,
    secondaryFacilityLightsVisible: true,
    chernobogRigVisible: true,
    voraxisRigVisible: true,
    activeZones: 0,
    culledZones: 0,
  }
): BiomeVisibilityState {
  const { cameraPos: cam, pipActive, pipCameraPos: pip } = input;

  // 1. Hadal Cavern (900ft sunken plain at Y<52, shaft down to -425m)
  const hadalVis = anyObserverMatches(cam, pipActive, pip, (p) => {
    if (p.z <= -320 && p.y < 52) return true;
    if (input.chernobogAwakened && p.z <= -210 && p.y < 140) return true;
    return false;
  });

  // 2. Primordial Expanse & Rift Tunnel
  const primordialVis = anyObserverMatches(cam, pipActive, pip, (p) => p.z < -680);

  // 3. Deep Lake biome (visible when north of Secondary Dam or above Primordial roof, hidden deep inside ocean or deep Primordial cave)
  const deepLakeVis = anyObserverMatches(cam, pipActive, pip, (p) => {
    if (p.z <= -1090 && p.y < -110) return false;
    if (p.z > 420 && p.y < 40) return false;
    return p.z <= 80 || p.y >= 75;
  });

  // 4. Giant Marine Ocean Ecosystem (south coastal barrier -> +995)
  const oceanVis = anyObserverMatches(cam, pipActive, pip, (p) => p.z >= -220);

  // 5. Benthic Flora/Fauna (Secondary river Z=357 north into reservoirs/Primordial; culled deep inside distant Ocean)
  const benthicVis = anyObserverMatches(cam, pipActive, pip, (p) => p.z <= 470);

  // 6. Vortarix Island (surface & alpine lake biome; culled when deep underground or far southern ocean)
  const vortarixVis = anyObserverMatches(cam, pipActive, pip, (p) => {
    if (p.y < -45) return false;
    if (p.z > 480) return false;
    return true;
  });

  // 7. Secondary Dam Interior PointLights (around Z = -45..+35)
  const secLightsVis = anyObserverMatches(
    cam,
    pipActive,
    pip,
    (p) => p.z >= -260 && p.z <= 280 && p.y >= -30 && p.y <= 150
  );

  // 8. Aether-Chernobog rig visibility: culled when deep underground asleep & observer is on surface/other zone
  const chernDeepDormant = !input.chernobogAwakened && input.chernobogPos.y < -120;
  const chernVis = chernDeepDormant
    ? anyObserverMatches(cam, pipActive, pip, (p) => p.z <= -320 && p.y < 30)
    : anyObserverMatches(
        cam,
        pipActive,
        pip,
        (p) =>
          (p.x - input.chernobogPos.x) ** 2 +
            (p.y - input.chernobogPos.y) ** 2 +
            (p.z - input.chernobogPos.z) ** 2 <=
          1850 * 1850
      );

  // 9. Voraxis rig visibility: culled when deep inside Primordial Expanse while all observers are south of rift
  const voraxisInSanctuary =
    !input.voraxisAwakened &&
    input.voraxisDuelPhase === 'idle' &&
    input.voraxisPos.z <= -1080;
  const voraxisVis = voraxisInSanctuary
    ? primordialVis
    : input.voraxisDuelPhase !== 'idle' ||
      anyObserverMatches(
        cam,
        pipActive,
        pip,
        (p) =>
          (p.x - input.voraxisPos.x) ** 2 +
            (p.y - input.voraxisPos.y) ** 2 +
            (p.z - input.voraxisPos.z) ** 2 <=
          2400 * 2400
      );

  out.hadalCavernVisible = hadalVis;
  out.primordialExpanseVisible = primordialVis;
  out.deepLakeSurfaceVisible = deepLakeVis;
  out.oceanEcosystemVisible = oceanVis;
  out.benthicEcosystemVisible = benthicVis;
  out.vortarixIslandVisible = vortarixVis;
  out.secondaryFacilityLightsVisible = secLightsVis;
  out.chernobogRigVisible = chernVis;
  out.voraxisRigVisible = voraxisVis;

  const zoneFlags = [
    hadalVis,
    primordialVis,
    deepLakeVis,
    oceanVis,
    benthicVis,
    vortarixVis,
    secLightsVis,
    chernVis,
    voraxisVis,
  ];
  let active = 0;
  let culled = 0;
  for (let i = 0; i < zoneFlags.length; i++) {
    if (zoneFlags[i]) active++;
    else culled++;
  }
  out.activeZones = active;
  out.culledZones = culled;

  return out;
}

/**
 * Selects the nearest observer position (between main camera and active PiP camera)
 * relative to a target coordinate, with zero heap allocation.
 */
export function writeNearestObserver(
  cam: THREE.Vector3,
  pipActive: boolean,
  pipCam: THREE.Vector3 | null | undefined,
  refZ: number,
  out: THREE.Vector3
): THREE.Vector3 {
  if (!pipActive || !pipCam) {
    return out.copy(cam);
  }
  const dCam = Math.abs(cam.z - refZ);
  const dPip = Math.abs(pipCam.z - refZ);
  return out.copy(dPip < dCam ? pipCam : cam);
}
