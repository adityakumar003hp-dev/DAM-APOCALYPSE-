import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  CentralPerformanceCoordinator,
  MASTER_PROFILE_LABELS,
  evaluatePredictiveWorkload,
  type MasterPerformanceProfile,
} from '../performanceCoordinator';
import {
  CreatureAIScheduler,
  EcosystemBudgetOptimizer,
  InputResponseManager,
  MotionStabilityManager,
  NetworkTelemetryOptimizer,
  PhysicsStabilityManager,
  WorldStreamingManager,
} from '../gameplaySmoothnessManagers';
import { WorldSpatialIndex } from '../worldSpatialIndex';
import type { AdaptiveFpsTarget } from '../smartOptimizer';

const BASE_PREDICTIVE = {
  bloodMoonActive: false,
  titanDuelActive: false,
  activeDisasters: 0,
  stormActive: false,
  inVehicle: false,
  inHelicopter: false,
  underwater: false,
  peerCount: 1,
  activeCreatures: 80,
  heavyParticlesActive: false,
};

test('CentralPerformanceCoordinator defaults to Smart Adaptive and supports all 4 master profiles', () => {
  const coord = new CentralPerformanceCoordinator();
  assert.equal(coord.getMasterProfile(), 'smart_adaptive');
  assert.equal(coord.getSnapshot().masterProfileLabel, 'Smart Adaptive');
  assert.equal(coord.smartOptimizer.mode, 'full_auto');

  const profiles: MasterPerformanceProfile[] = [
    'ultra_realism',
    'balanced',
    'high_performance',
    'smart_adaptive',
  ];

  for (const profile of profiles) {
    const budget = coord.setMasterProfile(profile, 5);
    assert.equal(coord.getMasterProfile(), profile);
    assert.equal(budget.profile, profile);
    assert.equal(coord.getSnapshot().masterProfileLabel, MASTER_PROFILE_LABELS[profile]);
  }
  assert.equal(coord.smartOptimizer.mode, 'full_auto');
});

test('Coordinator supports FPS targets 30/60/120/144/240/360/500/unlimited', () => {
  const coord = new CentralPerformanceCoordinator();
  const targets: AdaptiveFpsTarget[] = [30, 60, 120, 144, 240, 360, 500, 'unlimited'];
  for (const target of targets) {
    coord.setManualFpsTarget(target, 1);
    assert.equal(coord.getSnapshot().fpsTarget, target);
  }
});

test('Predictive workload engine scores Blood Moon, Titan Duel, storms, disasters, aerial, underwater, peers, and 210 creatures', () => {
  const calm = evaluatePredictiveWorkload(BASE_PREDICTIVE);
  assert.equal(calm.level, 'low');
  assert.equal(calm.preemptiveScaleDelta, 0);

  const extreme = evaluatePredictiveWorkload({
    bloodMoonActive: true,
    titanDuelActive: true,
    activeDisasters: 3,
    stormActive: true,
    inVehicle: true,
    inHelicopter: true,
    underwater: true,
    peerCount: 6,
    activeCreatures: 210,
    heavyParticlesActive: true,
  });
  assert.equal(extreme.level, 'extreme');
  assert.equal(extreme.score, 100);
  assert.ok(extreme.preemptiveScaleDelta < 0);
  assert.ok(extreme.recommendedShadowInterval >= 3);
  assert.ok(extreme.recommendedFarLodInterval >= 5);
  assert.ok(extreme.activeDrivers.includes('Blood Moon'));
  assert.ok(extreme.activeDrivers.includes('Titan Duel'));
  assert.ok(extreme.activeDrivers.includes('210 Creatures'));
});

test('Coordinator engages GPU guard on sustained slow frames, releases on recovery, classifies bottlenecks, and tracks stability', () => {
  const coord = new CentralPerformanceCoordinator();

  // Push sustained heavy frames (>28ms EMA)
  let res = coord.stepFrame({
    elapsedSec: 1,
    rawFrameMs: 42,
    cpuFrameMs: 12,
    drawCalls: 420,
    triangles: 480000,
    geometries: 500,
    textures: 80,
    currentRenderScale: 1.0,
    preset: 'high_performance',
    realisticMode: false,
    adaptiveResolutionEnabled: true,
    isMobileDevice: false,
    isSoftwareGl: false,
    predictive: { ...BASE_PREDICTIVE, titanDuelActive: true, bloodMoonActive: true },
    networkRttMs: 45,
    networkJitterMs: 65,
  });

  for (let i = 2; i <= 40; i++) {
    res = coord.stepFrame({
      elapsedSec: 1 + i * 0.1,
      rawFrameMs: 42,
      cpuFrameMs: 12,
      drawCalls: 420,
      triangles: 480000,
      geometries: 500,
      textures: 80,
      currentRenderScale: res.renderScale,
      preset: 'high_performance',
      realisticMode: false,
      adaptiveResolutionEnabled: true,
      isMobileDevice: false,
      isSoftwareGl: false,
      predictive: { ...BASE_PREDICTIVE, titanDuelActive: true, bloodMoonActive: true },
      networkRttMs: 45,
      networkJitterMs: 65,
    });
  }

  assert.equal(res.gpuGuardActive, true);
  assert.equal(res.budget.bloomEnabled, false);
  assert.equal(res.bottleneck, 'network_jitter');

  // Recover with smooth 8ms frames
  for (let i = 1; i <= 80; i++) {
    res = coord.stepFrame({
      elapsedSec: 6 + i * 0.05,
      rawFrameMs: 8,
      cpuFrameMs: 2.5,
      drawCalls: 140,
      triangles: 120000,
      geometries: 300,
      textures: 60,
      currentRenderScale: res.renderScale,
      preset: 'high_performance',
      realisticMode: false,
      adaptiveResolutionEnabled: true,
      isMobileDevice: false,
      isSoftwareGl: false,
      predictive: BASE_PREDICTIVE,
      networkRttMs: 18,
      networkJitterMs: 3,
    });
  }

  assert.equal(res.gpuGuardActive, false);
  const snap = coord.getSnapshot();
  assert.ok(snap.onePctLowFps !== null);
  assert.ok(snap.frameHistoryMs.length >= 10);

  // Stability tracking
  coord.recordContextLost(12);
  assert.equal(coord.getSnapshot().stability.webglContextLostCount, 1);
  assert.equal(coord.getSnapshot().stability.health, 'degraded');
  coord.recordContextRestored(13);
  assert.equal(coord.getSnapshot().stability.webglContextRestoredCount, 1);
  assert.equal(coord.getSnapshot().stability.health, 'recovering');
  coord.recordMemoryCleanup(14, 12);
  assert.equal(coord.getSnapshot().memory.cleanupsPerformed, 1);

  // Reset restores Smart Adaptive
  coord.resetDefaults(15);
  assert.equal(coord.getMasterProfile(), 'smart_adaptive');
});

test('InputResponseManager deduplicates key repeats, tracks latency EMA, and clears keys', () => {
  const input = new InputResponseManager();
  assert.equal(input.recordKeyDown('KeyW', 100), true);
  assert.equal(input.recordKeyDown('KeyW', 105), false); // repeat suppressed
  assert.equal(input.consumeFrameLatency(104), 4);
  input.recordKeyUp('KeyW', 120);
  assert.equal(input.recordKeyDown('KeyW', 125), true);
  assert.equal(input.getStats().deduplicatedEvents, 1);
  input.clearAllKeys();
  assert.equal(input.recordKeyDown('KeyW', 150), true);
});

test('MotionStabilityManager provides frame-rate-independent damping', () => {
  const motion = new MotionStabilityManager();
  let a = 0;
  for (let i = 0; i < 60; i++) a = motion.damp(a, 10, 6, 1 / 60);
  let b = 0;
  for (let i = 0; i < 240; i++) b = motion.damp(b, 10, 6, 1 / 240);
  assert.ok(Math.abs(a - b) < 0.05, `Expected frame-rate independence: 60Hz=${a}, 240Hz=${b}`);

  const wrapped = motion.dampAngle(Math.PI - 0.1, -Math.PI + 0.1, 10, 0.05);
  assert.ok(Math.abs(wrapped) > 2.9, 'Angle damping should cross +-PI cleanly');

  const v = { x: 0, y: 0, z: 0 };
  motion.dampVec3Into(v, { x: 10, y: -10, z: 5 }, 10, 0.1);
  assert.ok(v.x > 0 && v.y < 0 && v.z > 0);
});

test('PhysicsStabilityManager accumulates fixed 60Hz steps consistently across 30/60/144/240 FPS and caps overflow', () => {
  for (const fps of [30, 60, 144, 240]) {
    const physics = new PhysicsStabilityManager(60, 4);
    let steps = 0;
    for (let i = 0; i < fps; i++) {
      physics.advance(1 / fps, () => {
        steps++;
      });
    }
    assert.ok(steps >= 58 && steps <= 61, `Expected ~60 steps at ${fps} FPS, got ${steps}`);
  }

  // Huge frame stall must not trigger spiral-of-death
  const stallPhysics = new PhysicsStabilityManager(60, 4);
  let stallSteps = 0;
  stallPhysics.advance(0.5, () => {
    stallSteps++;
  });
  assert.ok(stallSteps <= 4);
});

test('CreatureAIScheduler distributes all 210 species across distance tiers with zero drops', () => {
  const scheduler = new CreatureAIScheduler(115, 340);
  const updatedCounts = new Int32Array(210);
  let t0 = 0;
  let t1 = 0;
  let t2 = 0;

  for (let frame = 0; frame < 4; frame++) {
    t0 = 0;
    t1 = 0;
    t2 = 0;
    for (let i = 0; i < 210; i++) {
      const dist = i < 30 ? 50 : i < 100 ? 220 : 500;
      const decision = scheduler.shouldUpdateThisFrame(i, dist * dist, frame, 4);
      if (decision.tier === 0) t0++;
      else if (decision.tier === 1) t1++;
      else t2++;
      if (decision.update) updatedCounts[i]++;
    }
  }
  scheduler.recordBatchStats(210, t0, t1, t2);
  assert.equal(t0 + t1 + t2, 210);
  assert.equal(scheduler.getStats().totalSpeciesScheduled, 210);
  // Every single species updated at least once over 4 frames (zero dropped)
  for (let i = 0; i < 210; i++) {
    assert.ok(updatedCounts[i] >= 1, `Species ${i} was never updated`);
  }
});

test('EcosystemBudgetOptimizer prioritizes the occupied ecosystem', () => {
  const opt = new EcosystemBudgetOptimizer();
  const surface = opt.compute({
    waterDetailScale: 0.8,
    foliageDistanceScale: 0.8,
    cloudStepScale: 0.7,
    shadowUpdateIntervalFrames: 2,
    farCreatureLodInterval: 4,
    particleDensityScale: 0.7,
    underwater: false,
    inHelicopter: false,
  });
  const underwater = opt.compute({
    waterDetailScale: 0.8,
    foliageDistanceScale: 0.8,
    cloudStepScale: 0.7,
    shadowUpdateIntervalFrames: 2,
    farCreatureLodInterval: 4,
    particleDensityScale: 0.7,
    underwater: true,
    inHelicopter: false,
  });
  const aerial = opt.compute({
    waterDetailScale: 0.8,
    foliageDistanceScale: 0.8,
    cloudStepScale: 0.7,
    shadowUpdateIntervalFrames: 2,
    farCreatureLodInterval: 4,
    particleDensityScale: 0.7,
    underwater: false,
    inHelicopter: true,
  });
  assert.ok(underwater.aquaticParticleScale > surface.aquaticParticleScale);
  assert.ok(underwater.aquaticLodInterval < surface.aquaticLodInterval);
  assert.ok(aerial.aerialCloudStepScale > surface.aerialCloudStepScale);
  assert.ok(aerial.aerialLodInterval < surface.aerialLodInterval);
});

test('WorldStreamingManager respects priority order, concurrency cap, and retry recovery', async () => {
  const manager = new WorldStreamingManager(2);
  const order: string[] = [];
  let flakyAttempts = 0;

  manager.enqueue({
    key: 'low',
    priority: 1,
    loader: async () => {
      order.push('low');
    },
  });
  manager.enqueue({
    key: 'high',
    priority: 10,
    loader: async () => {
      order.push('high');
    },
  });
  manager.enqueue({
    key: 'flaky',
    priority: 5,
    retriesRemaining: 2,
    loader: async () => {
      flakyAttempts++;
      if (flakyAttempts === 1) throw new Error('transient');
      order.push('flaky');
    },
  });

  await new Promise((r) => setTimeout(r, 40));
  const stats = manager.getStats();
  assert.equal(stats.completed, 3);
  assert.equal(stats.failed, 0);
  assert.equal(flakyAttempts, 2);
  assert.ok(order.includes('high') && order.includes('low') && order.includes('flaky'));
});

test('NetworkTelemetryOptimizer suppresses redundant packets, guarantees heartbeat, and tracks RTT/jitter', () => {
  const net = new NetworkTelemetryOptimizer();
  net.recordRttSample(20);
  net.recordRttSample(30);
  assert.ok(net.getStats().jitterMs > 0);

  const idleState = {
    x: 10,
    y: 2,
    z: 30,
    yaw: 0.5,
    tool: 'wrench',
    health: 100,
    isAlive: true,
    isSwimming: false,
  };

  assert.equal(net.shouldSendMove(idleState, 1000, 500), true); // initial
  assert.equal(net.shouldSendMove(idleState, 1100, 500), false); // unchanged -> suppressed
  assert.equal(net.shouldSendMove(idleState, 1200, 500), false); // unchanged -> suppressed
  assert.equal(net.shouldSendMove(idleState, 1500, 500), true); // heartbeat guaranteed
  assert.equal(net.shouldSendMove({ ...idleState, x: 10.5 }, 1600, 500), true); // meaningful move
  assert.equal(net.getStats().suppressedRedundantPackets, 2);
});

test('Real micro-benchmarks: AI scheduling, packet suppression, and spatial hash lookup', () => {
  // 1) 210-species full update vs distance-tiered CreatureAIScheduler (1200 frames)
  const scheduler = new CreatureAIScheduler(115, 340);
  const distsSq = Array.from({ length: 210 }, (_, i) => {
    const d = i < 30 ? 50 : i < 95 ? 210 : 480;
    return d * d;
  });
  let unscheduledTicks = 0;
  const tFullStart = performance.now();
  for (let f = 0; f < 1200; f++) {
    for (let i = 0; i < 210; i++) {
      unscheduledTicks++;
      Math.sin(i * 0.1 + f * 0.01);
    }
  }
  const tFullMs = performance.now() - tFullStart;

  let scheduledTicks = 0;
  const tSchedStart = performance.now();
  for (let f = 0; f < 1200; f++) {
    for (let i = 0; i < 210; i++) {
      if (scheduler.shouldUpdate(i, distsSq[i], f, 4)) {
        scheduledTicks++;
        Math.sin(i * 0.1 + f * 0.01);
      }
    }
  }
  const tSchedMs = performance.now() - tSchedStart;
  const aiReductionPct = Math.round((1 - scheduledTicks / unscheduledTicks) * 100);

  // 2) Unthrottled move packets vs NetworkTelemetryOptimizer (2000 ticks at 20Hz)
  const net = new NetworkTelemetryOptimizer();
  for (let i = 0; i < 2000; i++) {
    const moving = i % 10 < 3; // 30% moving, 70% stationary/aiming steady
    net.shouldSendMove(
      {
        x: moving ? i * 0.2 : Math.floor(i / 10) * 2.0,
        y: 2,
        z: 10,
        yaw: 0.4,
        tool: 'wrench',
        health: 100,
        isAlive: true,
        isSwimming: false,
      },
      i * 50,
      500
    );
  }
  const netStats = net.getStats();

  // 3) Linear wall collision scan vs WorldSpatialIndex 2D hash (2400 walls, 5000 queries)
  const walls = Array.from({ length: 2400 }, (_, i) => {
    const x = ((i * 37) % 1000) - 500;
    const z = ((i * 53) % 1000) - 500;
    return { minX: x, maxX: x + 4, minY: 0, maxY: 6, minZ: z, maxZ: z + 4 };
  });
  const spatial = new WorldSpatialIndex(walls, [], []);

  let linearHits = 0;
  const tLinStart = performance.now();
  for (let q = 0; q < 5000; q++) {
    const px = ((q * 29) % 900) - 450;
    const pz = ((q * 41) % 900) - 450;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (1.6 > w.minY && 0.3 < w.maxY && px + 0.45 > w.minX && px - 0.45 < w.maxX && pz + 0.45 > w.minZ && pz - 0.45 < w.maxZ) {
        linearHits++;
        break;
      }
    }
  }
  const tLinMs = performance.now() - tLinStart;

  let hashHits = 0;
  const tHashStart = performance.now();
  for (let q = 0; q < 5000; q++) {
    const px = ((q * 29) % 900) - 450;
    const pz = ((q * 41) % 900) - 450;
    if (spatial.hitsWall(px, 0, pz, 0.45)) hashHits++;
  }
  const tHashMs = performance.now() - tHashStart;

  assert.equal(hashHits, linearHits);
  assert.ok(aiReductionPct >= 50);
  assert.ok(netStats.bandwidthSavedPct >= 50);
  assert.ok(tHashMs < tLinMs);

  console.log(
    JSON.stringify({
      benchmark: 'dam_disaster_2_perf_coordinator',
      aiScheduler: {
        unscheduledTicks,
        scheduledTicks,
        reductionPct: aiReductionPct,
        fullMs: Number(tFullMs.toFixed(2)),
        scheduledMs: Number(tSchedMs.toFixed(2)),
      },
      networkOptimizer: {
        sentPackets: netStats.sentPackets,
        suppressedPackets: netStats.suppressedRedundantPackets,
        bandwidthSavedPct: netStats.bandwidthSavedPct,
      },
      spatialIndex: {
        wallCount: walls.length,
        queries: 5000,
        hitsMatched: hashHits,
        linearMs: Number(tLinMs.toFixed(2)),
        spatialHashMs: Number(tHashMs.toFixed(2)),
        speedupX: Number((tLinMs / Math.max(0.01, tHashMs)).toFixed(1)),
      },
    })
  );
});
