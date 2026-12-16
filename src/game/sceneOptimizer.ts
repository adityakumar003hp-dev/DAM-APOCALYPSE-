import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface SceneOptimizationOptions {
  dynamicRoots: ReadonlySet<THREE.Object3D>;
  /**
   * Materials whose `onBeforeCompile` operates strictly in world space
   * (e.g. `applyRealisticSurfaceWeathering` using modelMatrix).
   */
  worldSpaceMaterials?: ReadonlySet<THREE.Material>;
  /** Scope roots whose subtree visibility toggles independently (biomes). */
  biomeRoots?: ReadonlyArray<THREE.Object3D>;
  chunkSize?: number;
  maxVerticesPerBatch?: number;
}

export interface SceneOptimizationReport {
  mergedMeshes: THREE.Mesh[];
  mergedGeometries: THREE.BufferGeometry[];
  candidatesConsidered: number;
  meshesBatched: number;
  batchesCreated: number;
  drawCallsSaved: number;
  culledShadowCasters: number;
  dispose: () => void;
}

const _worldBox = new THREE.Box3();
const _worldCenter = new THREE.Vector3();
const _worldScale = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();

function hasAncestorInSet(obj: THREE.Object3D, set: ReadonlySet<THREE.Object3D>): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (set.has(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

function isBranchVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

function findBiomeScopeRoot(
  obj: THREE.Object3D,
  biomeRoots: ReadonlyArray<THREE.Object3D>
): THREE.Object3D | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    for (let i = 0; i < biomeRoots.length; i++) {
      if (cur === biomeRoots[i]) return cur;
    }
    cur = cur.parent;
  }
  return null;
}

function getGeometrySignature(geo: THREE.BufferGeometry): string | null {
  const pos = geo.getAttribute('position');
  if (!pos || pos.count === 0) return null;
  if (geo.morphAttributes && Object.keys(geo.morphAttributes).length > 0) return null;
  const hasNorm = Boolean(geo.getAttribute('normal'));
  const hasUv = Boolean(geo.getAttribute('uv'));
  const hasColor = Boolean(geo.getAttribute('color'));
  return `p${hasNorm ? 'n' : ''}${hasUv ? 'u' : ''}${hasColor ? 'c' : ''}`;
}

export function optimizeStaticWorldRendering(
  scene: THREE.Scene,
  options: SceneOptimizationOptions
): SceneOptimizationReport {
  const chunkSize = Math.max(24, options.chunkSize ?? 85);
  const maxVerts = Math.max(4000, options.maxVerticesPerBatch ?? 36000);
  const worldSpaceMats = options.worldSpaceMaterials;
  const biomeRoots = options.biomeRoots ?? [];

  scene.updateMatrixWorld(true);

  // Track geometry reference counts across the entire scene so shared geos are never prematurely disposed
  const geoRefCounts = new Map<THREE.BufferGeometry, number>();
  scene.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      geoRefCounts.set(m.geometry, (geoRefCounts.get(m.geometry) ?? 0) + 1);
    }
  });

  // Ensure scene has an explicit container for world-scope batched chunks
  const worldBatchGroup = new THREE.Group();
  worldBatchGroup.name = 'StaticWorldBatches';
  worldBatchGroup.matrixAutoUpdate = false;
  worldBatchGroup.updateMatrix();
  scene.add(worldBatchGroup);

  const biomeBatchGroupMap = new Map<THREE.Object3D, THREE.Group>();
  for (let i = 0; i < biomeRoots.length; i++) {
    const bRoot = biomeRoots[i];
    const bGrp = new THREE.Group();
    bGrp.name = 'StaticBiomeBatches';
    bGrp.matrixAutoUpdate = false;
    bGrp.updateMatrix();
    bRoot.add(bGrp);
    biomeBatchGroupMap.set(bRoot, bGrp);
  }

  let culledShadowCasters = 0;
  let candidatesConsidered = 0;

  interface CandidateEntry {
    mesh: THREE.Mesh;
    material: THREE.Material;
    scopeRoot: THREE.Object3D | null;
    sig: string;
    vertCount: number;
    chunkX: number;
    chunkZ: number;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
  }

  const buckets = new Map<string, CandidateEntry[]>();
  const scopeIds = new Map<THREE.Object3D | null, number>();
  scopeIds.set(null, 0);
  let nextScopeId = 1;
  const matIds = new Map<THREE.Material, number>();
  let nextMatId = 1;

  scene.traverse((obj) => {
    if (obj === worldBatchGroup) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh) return;
    if ((mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (!isBranchVisible(mesh)) return;

    // Deep subterranean geometry cannot be lit by surface sunLight directional shadows: disable castShadow
    _worldBox.setFromObject(mesh);
    if (mesh.castShadow && _worldBox.max.y < -5.5) {
      mesh.castShadow = false;
      culledShadowCasters++;
    }

    if (hasAncestorInSet(mesh, options.dynamicRoots)) return;
    if (mesh.matrixAutoUpdate) return;
    if (Array.isArray(mesh.material)) return;

    const mat = mesh.material;
    if (!mat || mat.transparent || (mat as THREE.MeshStandardMaterial).wireframe) return;
    if ((mat as THREE.ShaderMaterial).isShaderMaterial) return;
    // Allow materials without custom shaders, OR known world-space weathering materials
    const hasCustomHook = typeof mat.onBeforeCompile === 'function' && mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile;
    if (hasCustomHook && !worldSpaceMats?.has(mat)) return;

    const geo = mesh.geometry;
    if (!geo) return;
    const sig = getGeometrySignature(geo);
    if (!sig) return;

    const posAttr = geo.getAttribute('position');
    const approxVerts = geo.index ? geo.index.count : posAttr.count;
    if (approxVerts > 18000) return; // Already heavy / terrain tile, keep standalone for fine frustum culling

    candidatesConsidered++;
    _worldBox.getCenter(_worldCenter);
    const chunkX = Math.floor(_worldCenter.x / chunkSize);
    const chunkZ = Math.floor(_worldCenter.z / chunkSize);

    const scopeRoot = findBiomeScopeRoot(mesh, biomeRoots);
    if (!scopeIds.has(scopeRoot)) scopeIds.set(scopeRoot, nextScopeId++);
    if (!matIds.has(mat)) matIds.set(mat, nextMatId++);

    const key = `${scopeIds.get(scopeRoot)}|${matIds.get(mat)}|${sig}|${chunkX},${chunkZ}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${mesh.renderOrder}`;
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push({
      mesh,
      material: mat,
      scopeRoot,
      sig,
      vertCount: approxVerts,
      chunkX,
      chunkZ,
      castShadow: mesh.castShadow,
      receiveShadow: mesh.receiveShadow,
      renderOrder: mesh.renderOrder,
    });
  });

  const mergedMeshes: THREE.Mesh[] = [];
  const mergedGeometries: THREE.BufferGeometry[] = [];
  let meshesBatched = 0;
  let batchesCreated = 0;

  const inverseParentMat = new THREE.Matrix4();
  const relMat = new THREE.Matrix4();

  for (const entries of buckets.values()) {
    if (entries.length < 2) continue;

    let cursor = 0;
    while (cursor < entries.length) {
      const subBatch: CandidateEntry[] = [];
      let subVerts = 0;
      while (cursor < entries.length) {
        const entry = entries[cursor];
        if (subBatch.length > 0 && subVerts + entry.vertCount > maxVerts) break;
        subBatch.push(entry);
        subVerts += entry.vertCount;
        cursor++;
      }

      if (subBatch.length < 2) continue;

      const sample = subBatch[0];
      const targetParent = sample.scopeRoot
        ? biomeBatchGroupMap.get(sample.scopeRoot) ?? worldBatchGroup
        : worldBatchGroup;
      inverseParentMat.copy(targetParent.matrixWorld).invert();

      const preparedGeos: THREE.BufferGeometry[] = [];
      const mergedSources: CandidateEntry[] = [];
      const wantedAttrs = new Set<string>(['position']);
      if (sample.sig.includes('n')) wantedAttrs.add('normal');
      if (sample.sig.includes('u')) wantedAttrs.add('uv');
      if (sample.sig.includes('c')) wantedAttrs.add('color');

      for (let i = 0; i < subBatch.length; i++) {
        const item = subBatch[i];
        const srcGeo = item.mesh.geometry;
        const flat = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();

        // Strip extra non-common attributes (like uv1/tangent) so mergeGeometries succeeds cleanly
        for (const attrName of Object.keys(flat.attributes)) {
          if (!wantedAttrs.has(attrName)) {
            flat.deleteAttribute(attrName);
          }
        }

        relMat.multiplyMatrices(inverseParentMat, item.mesh.matrixWorld);
        flat.applyMatrix4(relMat);

        // Preserve winding if negative determinant mirror scale was applied
        item.mesh.matrixWorld.decompose(_worldPos, _worldQuat, _worldScale);
        if (_worldScale.x * _worldScale.y * _worldScale.z < 0) {
          const p = flat.getAttribute('position');
          const n = flat.getAttribute('normal');
          if (p) {
            for (let v = 0; v + 2 < p.count; v += 3) {
              const x1 = p.getX(v + 1), y1 = p.getY(v + 1), z1 = p.getZ(v + 1);
              p.setXYZ(v + 1, p.getX(v + 2), p.getY(v + 2), p.getZ(v + 2));
              p.setXYZ(v + 2, x1, y1, z1);
              if (n) {
                const nx1 = n.getX(v + 1), ny1 = n.getY(v + 1), nz1 = n.getZ(v + 1);
                n.setXYZ(v + 1, n.getX(v + 2), n.getY(v + 2), n.getZ(v + 2));
                n.setXYZ(v + 2, nx1, ny1, nz1);
              }
            }
          }
        }

        preparedGeos.push(flat);
        mergedSources.push(item);
      }

      const mergedGeo = mergeGeometries(preparedGeos, false);
      for (let i = 0; i < preparedGeos.length; i++) {
        preparedGeos[i].dispose();
      }
      if (!mergedGeo) continue;

      mergedGeo.computeBoundingBox();
      mergedGeo.computeBoundingSphere();

      const mergedMesh = new THREE.Mesh(mergedGeo, sample.material);
      mergedMesh.name = `StaticBatch_${batchesCreated}`;
      mergedMesh.castShadow = sample.castShadow;
      mergedMesh.receiveShadow = sample.receiveShadow;
      mergedMesh.renderOrder = sample.renderOrder;
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();

      targetParent.add(mergedMesh);
      mergedMeshes.push(mergedMesh);
      mergedGeometries.push(mergedGeo);
      batchesCreated++;

      // Hide & detach merged source meshes (leave parent Group hierarchy intact so nothing breaks)
      for (let i = 0; i < mergedSources.length; i++) {
        const srcMesh = mergedSources[i].mesh;
        const oldGeo = srcMesh.geometry;
        srcMesh.visible = false;
        srcMesh.parent?.remove(srcMesh);

        const prevCount = geoRefCounts.get(oldGeo) ?? 1;
        if (prevCount <= 1) {
          oldGeo.dispose();
          geoRefCounts.delete(oldGeo);
        } else {
          geoRefCounts.set(oldGeo, prevCount - 1);
        }
        meshesBatched++;
      }
    }
  }

  return {
    mergedMeshes,
    mergedGeometries,
    candidatesConsidered,
    meshesBatched,
    batchesCreated,
    drawCallsSaved: Math.max(0, meshesBatched - batchesCreated),
    culledShadowCasters,
    dispose: () => {
      for (let i = 0; i < mergedMeshes.length; i++) {
        mergedMeshes[i].parent?.remove(mergedMeshes[i]);
      }
      for (let i = 0; i < mergedGeometries.length; i++) {
        mergedGeometries[i].dispose();
      }
      worldBatchGroup.parent?.remove(worldBatchGroup);
      for (const bGrp of biomeBatchGroupMap.values()) {
        bGrp.parent?.remove(bGrp);
      }
      mergedMeshes.length = 0;
      mergedGeometries.length = 0;
    },
  };
}
