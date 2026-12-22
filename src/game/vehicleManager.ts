import type { VehicleType } from './types';
import {
  ALL_VEHICLE_IDS,
  DEFAULT_MOBILE_LAYOUT,
  DEFAULT_VEHICLE_INPUT_SETTINGS,
  VEHICLE_SPECS,
  attemptCobraCreatureRecovery,
  buildCobraEquipmentMounts,
  createInitialAtvState,
  createInitialBathyscapheState,
  createInitialCobraState,
  createInitialCyberSubState,
  createInitialDeepLakeBoatState,
  createInitialExcavatorState,
  createInitialForkliftState,
  createInitialHelicopterState,
  createInitialMicroSubState,
  createInitialOceanInterceptorState,
  createInitialPrimaryBoatState,
  createInitialSecondaryBoatState,
  createInitialTruckState,
  createInitialUniversalState,
  resetVehicleInputSettings,
  stepAtvController,
  stepBathyscapheController,
  stepCobraController,
  stepCyberSubController,
  stepDeepLakeBoatController,
  stepExcavatorController,
  stepForkliftController,
  stepHelicopterController,
  stepMicroSubController,
  stepOceanInterceptorController,
  stepPrimaryBoatController,
  stepSecondaryBoatController,
  stepTruckController,
} from './vehicleControllers';
import type {
  AtvSubsystemState,
  AtvTerrainMode,
  AtvSuspensionMode,
  BathyscapheSubsystemState,
  BoatPowerMode,
  CobraCreatureScanEntry,
  CobraDashboardPanel,
  CobraEquipmentPreset,
  CobraSubsystemState,
  CyberSubSubsystemState,
  DeepLakeBoatSubsystemState,
  ExcavatorSubsystemState,
  ForkliftSubsystemState,
  HelicopterSubsystemState,
  MicroSubSubsystemState,
  MobileVehicleLayoutSettings,
  OceanHandlingMode,
  OceanInterceptorSubsystemState,
  PrimaryBoatSubsystemState,
  SecondaryBoatSubsystemState,
  TruckSubsystemState,
  UniversalVehicleState,
  VehicleCameraView,
  VehicleControlBindings,
  VehicleInputSettings,
  VehicleOperatingLevel,
  VehicleStepContext,
  VehicleTelemetrySnapshot,
} from './vehicleTypes';

const STORAGE_INPUT_KEY = 'dd2_vehicle_input_v1';
const STORAGE_MOBILE_KEY = 'dd2_vehicle_mobile_v1';

export interface VehicleActionFeedback {
  alert?: string;
  sound?:
    | 'engine_on'
    | 'engine_off'
    | 'gear_shift'
    | 'hydraulic'
    | 'warning'
    | 'anchor'
    | 'sonar'
    | 'sample'
    | 'winch_down'
    | 'winch_up'
    | 'chime';
  triggerRecovery?: boolean;
  triggerExcavateLandslide?: boolean;
  triggerEmergencyReturn?: boolean;
  toggleCanopy?: boolean;
}

export class VehicleSystemManager {
  public operatingLevel: VehicleOperatingLevel = 'advanced';
  public inputSettings: VehicleInputSettings = this.loadInputSettings();
  public mobileLayout: MobileVehicleLayoutSettings = this.loadMobileLayout();

  public universal: Record<VehicleType, UniversalVehicleState>;
  public atv: AtvSubsystemState = createInitialAtvState();
  public truck: TruckSubsystemState = createInitialTruckState();
  public forklift: ForkliftSubsystemState = createInitialForkliftState();
  public excavator: ExcavatorSubsystemState = createInitialExcavatorState();
  public helicopter: HelicopterSubsystemState = createInitialHelicopterState();
  public cobra: CobraSubsystemState = createInitialCobraState();
  public cyberSub: CyberSubSubsystemState = createInitialCyberSubState();
  public bathyscaphe: BathyscapheSubsystemState = createInitialBathyscapheState();
  public microSub: MicroSubSubsystemState = createInitialMicroSubState();
  public secondaryBoat: SecondaryBoatSubsystemState = createInitialSecondaryBoatState();
  public primaryBoat: PrimaryBoatSubsystemState = createInitialPrimaryBoatState();
  public deepLakeBoat: DeepLakeBoatSubsystemState = createInitialDeepLakeBoatState();
  public oceanInterceptor: OceanInterceptorSubsystemState = createInitialOceanInterceptorState();

  constructor() {
    this.universal = {} as Record<VehicleType, UniversalVehicleState>;
    for (const id of ALL_VEHICLE_IDS) {
      this.universal[id] = createInitialUniversalState(id);
    }
  }

  private loadInputSettings(): VehicleInputSettings {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return resetVehicleInputSettings();
      }
      const raw = window.localStorage.getItem(STORAGE_INPUT_KEY);
      if (!raw) return resetVehicleInputSettings();
      const parsed = JSON.parse(raw) as Partial<VehicleInputSettings>;
      return {
        ...DEFAULT_VEHICLE_INPUT_SETTINGS,
        ...parsed,
        bindings: {
          ...DEFAULT_VEHICLE_INPUT_SETTINGS.bindings,
          ...(parsed.bindings ?? {}),
        },
      };
    } catch {
      return resetVehicleInputSettings();
    }
  }

  private loadMobileLayout(): MobileVehicleLayoutSettings {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return { ...DEFAULT_MOBILE_LAYOUT };
      }
      const raw = window.localStorage.getItem(STORAGE_MOBILE_KEY);
      if (!raw) return { ...DEFAULT_MOBILE_LAYOUT };
      return { ...DEFAULT_MOBILE_LAYOUT, ...(JSON.parse(raw) as Partial<MobileVehicleLayoutSettings>) };
    } catch {
      return { ...DEFAULT_MOBILE_LAYOUT };
    }
  }

  private persistInput(): void {
    try {
      window?.localStorage?.setItem(STORAGE_INPUT_KEY, JSON.stringify(this.inputSettings));
    } catch {
      // Ignore storage quota errors
    }
  }

  private persistMobile(): void {
    try {
      window?.localStorage?.setItem(STORAGE_MOBILE_KEY, JSON.stringify(this.mobileLayout));
    } catch {
      // Ignore storage quota errors
    }
  }

  public setOperatingLevel(level: VehicleOperatingLevel): void {
    this.operatingLevel = level;
  }

  public updateInputSettings(next: Partial<VehicleInputSettings>): void {
    this.inputSettings = {
      ...this.inputSettings,
      ...next,
      bindings: next.bindings
        ? { ...this.inputSettings.bindings, ...next.bindings }
        : this.inputSettings.bindings,
    };
    this.persistInput();
  }

  public updateBinding(action: keyof VehicleControlBindings, code: string): void {
    this.inputSettings.bindings = { ...this.inputSettings.bindings, [action]: code };
    this.persistInput();
  }

  public resetControls(): void {
    this.inputSettings = resetVehicleInputSettings();
    this.persistInput();
  }

  public updateMobileLayout(next: Partial<MobileVehicleLayoutSettings>): void {
    this.mobileLayout = { ...this.mobileLayout, ...next };
    this.persistMobile();
  }

  public onEnterVehicle(id: VehicleType): void {
    const u = this.universal[id];
    u.entryAnimTimer = 1.0;
    u.exitAnimTimer = 0;
  }

  public onExitVehicle(id: VehicleType): void {
    const u = this.universal[id];
    u.exitAnimTimer = 1.0;
    u.throttle = 0;
    u.steering = 0;
  }

  public repairVehicle(id: VehicleType): VehicleActionFeedback {
    const u = this.universal[id];
    u.conditionPct = 100;
    u.fuelPct = 100;
    u.batteryPct = 100;
    u.engineTempC = 42;
    u.engineRunning = true;
    return { alert: `${VEHICLE_SPECS[id].shortName} serviced: Condition 100%, Energy 100%.`, sound: 'chime' };
  }

  public recoverVehicle(id: VehicleType): VehicleActionFeedback {
    const u = this.universal[id];
    if (u.recoveryCooldownSec > 0) {
      return { alert: `Recovery tow cooling down (${Math.ceil(u.recoveryCooldownSec)}s).`, sound: 'warning' };
    }
    u.recoveryCooldownSec = 10;
    u.speedMs = 0;
    u.speedKmh = 0;
    return {
      alert: `${VEHICLE_SPECS[id].shortName} recovered & towed safely to nearest bay.`,
      sound: 'chime',
      triggerRecovery: true,
    };
  }

  public cycleCameraView(id: VehicleType): VehicleCameraView {
    const views: VehicleCameraView[] = ['third_person', 'cockpit', 'chase_close', 'cinematic'];
    const u = this.universal[id];
    const idx = views.indexOf(u.cameraView);
    u.cameraView = views[(idx + 1) % views.length];
    return u.cameraView;
  }

  public stepVehicle(
    id: VehicleType,
    ctx: VehicleStepContext,
    nearbyCreatures: CobraCreatureScanEntry[] = [],
    locationLabel = 'Primary Reservoir'
  ): {
    speedFactor: number;
    turnFactor: number;
    verticalBias: number;
    pitchRad: number;
    offsetY: number;
    driftWindX: number;
    sampleCompleted?: boolean;
  } {
    const u = this.universal[id];
    if (id === 'atv') {
      const r = stepAtvController(u, this.atv, ctx);
      return {
        speedFactor: r.speedFactor,
        turnFactor: r.turnFactor,
        verticalBias: 0,
        pitchRad: r.wheeliePitchRad,
        offsetY: r.suspensionOffsetY,
        driftWindX: 0,
      };
    }
    if (id === 'truck') {
      const r = stepTruckController(u, this.truck, ctx);
      return { speedFactor: r.speedFactor, turnFactor: 1, verticalBias: 0, pitchRad: 0, offsetY: -r.suspensionSagM * 0.4, driftWindX: 0 };
    }
    if (id === 'forklift') {
      const r = stepForkliftController(u, this.forklift, ctx);
      return { speedFactor: r.speedFactor, turnFactor: r.turnFactor, verticalBias: 0, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'excavator') {
      const r = stepExcavatorController(u, this.excavator, ctx);
      return { speedFactor: r.speedFactor, turnFactor: 1, verticalBias: 0, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'helicopter') {
      const r = stepHelicopterController(u, this.helicopter, ctx, 0);
      return { speedFactor: r.stabilityScale, turnFactor: 1, verticalBias: r.climbBias, pitchRad: 0, offsetY: 0, driftWindX: r.driftWindX };
    }
    if (id === 'cobra_primary') {
      stepCobraController(u, this.cobra, ctx, nearbyCreatures);
      return { speedFactor: this.cobra.rescue.stabilityCheckOk ? 1 : 0.72, turnFactor: 1, verticalBias: 0, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'submarine') {
      const r = stepCyberSubController(u, this.cyberSub, ctx);
      return { speedFactor: r.speedScale, turnFactor: 1, verticalBias: r.verticalBias, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'submarine_deep') {
      const r = stepBathyscapheController(u, this.bathyscaphe, ctx);
      return { speedFactor: r.speedScale, turnFactor: 1, verticalBias: r.verticalBias, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'submarine_secondary') {
      const r = stepMicroSubController(u, this.microSub, ctx);
      return { speedFactor: r.speedScale, turnFactor: 1, verticalBias: r.verticalBias, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'boat') {
      const r = stepSecondaryBoatController(u, this.secondaryBoat, ctx);
      return { speedFactor: r.speedFactor, turnFactor: r.turnFactor, verticalBias: 0, pitchRad: 0, offsetY: 0, driftWindX: 0 };
    }
    if (id === 'boat_primary') {
      const r = stepPrimaryBoatController(u, this.primaryBoat, ctx, locationLabel);
      return { speedFactor: r.speedFactor, turnFactor: r.turnFactor, verticalBias: 0, pitchRad: 0, offsetY: 0, driftWindX: 0, sampleCompleted: r.sampleCompleted };
    }
    if (id === 'boat_deep_lake') {
      const r = stepDeepLakeBoatController(u, this.deepLakeBoat, ctx);
      return { speedFactor: r.speedFactor, turnFactor: r.turnFactor, verticalBias: 0, pitchRad: 0, offsetY: r.waveBobBoost, driftWindX: 0 };
    }
    const r = stepOceanInterceptorController(u, this.oceanInterceptor, ctx);
    return { speedFactor: r.speedFactor, turnFactor: r.turnFactor, verticalBias: 0, pitchRad: r.pitchTrimRad, offsetY: 0, driftWindX: 0 };
  }

  public syncKinematics(id: VehicleType, speedMs: number): void {
    const u = this.universal[id];
    u.speedMs = speedMs;
    u.speedKmh = Math.round(Math.abs(speedMs) * 3.6);
  }

  public handleVehicleKeyDown(id: VehicleType, code: string): VehicleActionFeedback | null {
    // Universal quick actions
    if (code === 'KeyI') {
      return this.triggerAction(id, 'toggle_engine');
    }
    if (code === 'KeyL' && id !== 'helicopter' && id !== 'cobra_primary') {
      return this.triggerAction(id, 'toggle_lights');
    }

    if (id === 'atv') {
      if (code === 'KeyG') return this.triggerAction(id, 'atv_toggle_drift');
      if (code === 'KeyB') return this.triggerAction(id, 'atv_cycle_suspension');
      if (code === 'KeyV') return this.triggerAction(id, 'atv_toggle_wheelie');
      if (code === 'KeyM') return this.triggerAction(id, 'atv_cycle_terrain');
      if (code === 'Space' && Math.abs(this.universal.atv.speedMs) > 9 && !this.atv.airborne) {
        return this.triggerAction(id, 'atv_jump');
      }
    } else if (id === 'truck') {
      if (code === 'Space') return this.triggerAction(id, 'truck_toggle_parking_brake');
      if (code === 'KeyQ') return this.triggerAction(id, 'truck_gear_down');
      if (code === 'KeyR') return this.triggerAction(id, 'truck_gear_up');
      if (code === 'KeyG') return this.triggerAction(id, 'truck_toggle_4wd');
      if (code === 'KeyH') return this.triggerAction(id, 'truck_toggle_diff');
      if (code === 'KeyK') return this.triggerAction(id, 'truck_toggle_cruise');
    } else if (id === 'forklift') {
      if (code === 'KeyG') return this.triggerAction(id, 'forklift_toggle_precision');
      if (code === 'KeyP') return this.triggerAction(id, 'forklift_toggle_cargo');
    } else if (id === 'excavator') {
      if (code === 'KeyP') return this.triggerAction(id, 'excavator_toggle_precision');
      if (code === 'ShiftLeft' || code === 'ShiftRight') return this.triggerAction(id, 'excavator_toggle_boost');
    } else if (id === 'helicopter' || id === 'cobra_primary') {
      if (code === 'KeyH') return this.triggerAction(id, 'heli_toggle_hover');
      if (code === 'KeyG') return this.triggerAction(id, 'heli_toggle_alt_hold');
      if (code === 'KeyL') return this.triggerAction(id, 'heli_toggle_landing_assist');
      if (code === 'KeyU') return this.triggerAction(id, 'heli_toggle_gear');
    } else if (id === 'submarine') {
      if (code === 'KeyH') return this.triggerAction(id, 'sub_toggle_depth_lock');
      if (code === 'KeyJ') return this.triggerAction(id, 'sub_toggle_silent');
      if (code === 'KeyU') return this.triggerAction(id, 'sub_emergency_surface');
      if (code === 'KeyN') return this.triggerAction(id, 'sub_toggle_sonar');
    } else if (id === 'submarine_deep') {
      if (code === 'KeyH') return this.triggerAction(id, 'bathy_toggle_stabilize');
      if (code === 'KeyG') return this.triggerAction(id, 'bathy_scientific_scan');
      if (code === 'KeyU') return this.triggerAction(id, 'bathy_emergency_ascent');
    } else if (id === 'submarine_secondary') {
      if (code === 'KeyH') return this.triggerAction(id, 'micro_toggle_silent');
      if (code === 'KeyG') return this.triggerAction(id, 'micro_toggle_dock');
      if (code === 'KeyN') return this.triggerAction(id, 'micro_toggle_sonar');
    } else if (id === 'boat') {
      if (code === 'Space') return this.triggerAction(id, 'boat_toggle_anchor');
      if (code === 'KeyK') return this.triggerAction(id, 'boat_toggle_cruise');
      if (code === 'KeyG') return this.triggerAction(id, 'boat_toggle_dock');
    } else if (id === 'boat_primary') {
      if (code === 'Space') return this.triggerAction(id, 'pboat_toggle_anchor');
      if (code === 'KeyG') return this.triggerAction(id, 'pboat_start_sample');
      if (code === 'KeyJ') return this.triggerAction(id, 'pboat_toggle_precision');
    } else if (id === 'boat_deep_lake') {
      if (code === 'KeyG') return this.triggerAction(id, 'dlboat_cycle_power');
      if (code === 'KeyK') return this.triggerAction(id, 'dlboat_toggle_cruise');
      if (code === 'KeyH') return this.triggerAction(id, 'dlboat_emergency_return');
    } else if (id === 'boat_ocean') {
      if (code === 'KeyG') return this.triggerAction(id, 'ocean_toggle_mode');
      if (code === 'KeyR') return this.triggerAction(id, 'ocean_trim_up');
      if (code === 'KeyF') return this.triggerAction(id, 'ocean_trim_down');
    }
    return null;
  }

  public triggerAction(id: VehicleType, action: string, payload?: string): VehicleActionFeedback {
    const u = this.universal[id];
    switch (action) {
      case 'toggle_engine':
        u.engineRunning = !u.engineRunning;
        return {
          alert: `${VEHICLE_SPECS[id].shortName} Engine ${u.engineRunning ? 'STARTED' : 'STOPPED'}.`,
          sound: u.engineRunning ? 'engine_on' : 'engine_off',
        };
      case 'toggle_lights':
        u.lightsOn = !u.lightsOn;
        return { alert: `${VEHICLE_SPECS[id].shortName} Lights ${u.lightsOn ? 'ON' : 'OFF'}.`, sound: 'chime' };
      case 'repair':
        return this.repairVehicle(id);
      case 'recover':
        return this.recoverVehicle(id);
      case 'cycle_camera': {
        const view = this.cycleCameraView(id);
        return { alert: `Camera View: ${view.replace('_', ' ').toUpperCase()}` };
      }

      // ATV
      case 'atv_cycle_terrain': {
        const order: AtvTerrainMode[] = ['road', 'mud', 'sand', 'rock'];
        this.atv.terrainMode = order[(order.indexOf(this.atv.terrainMode) + 1) % order.length];
        return { alert: `ATV Terrain Mode: ${this.atv.terrainMode.toUpperCase()}`, sound: 'gear_shift' };
      }
      case 'atv_cycle_suspension': {
        const order: AtvSuspensionMode[] = ['soft', 'sport', 'offroad'];
        this.atv.suspensionMode = order[(order.indexOf(this.atv.suspensionMode) + 1) % order.length];
        return { alert: `ATV Suspension: ${this.atv.suspensionMode.toUpperCase()}`, sound: 'hydraulic' };
      }
      case 'atv_toggle_wheelie':
        this.atv.wheelieActive = !this.atv.wheelieActive;
        return { alert: `ATV Wheelie ${this.atv.wheelieActive ? 'ARMED (Hold W)' : 'OFF'}.` };
      case 'atv_toggle_drift':
        this.atv.driftActive = !this.atv.driftActive;
        return { alert: `ATV Drift Assist ${this.atv.driftActive ? 'ACTIVE' : 'OFF'}.` };
      case 'atv_jump':
        if (!this.atv.airborne) {
          this.atv.airborne = true;
          this.atv.verticalVelMs = 8.4;
          return { alert: 'ATV Jump!', sound: 'hydraulic' };
        }
        return {};

      // Truck
      case 'truck_toggle_parking_brake':
        this.truck.parkingBrake = !this.truck.parkingBrake;
        return { alert: `Truck Parking Brake ${this.truck.parkingBrake ? 'ENGAGED' : 'RELEASED'}.`, sound: 'gear_shift' };
      case 'truck_toggle_transmission':
        this.truck.transmission = this.truck.transmission === 'auto' ? 'manual' : 'auto';
        return { alert: `Truck Transmission: ${this.truck.transmission.toUpperCase()}`, sound: 'gear_shift' };
      case 'truck_gear_up':
        this.truck.transmission = 'manual';
        this.truck.gear = Math.min(6, this.truck.gear + 1);
        return { alert: `Truck Gear: ${this.truck.gear === -1 ? 'R' : this.truck.gear === 0 ? 'N' : this.truck.gear}`, sound: 'gear_shift' };
      case 'truck_gear_down':
        this.truck.transmission = 'manual';
        this.truck.gear = Math.max(-1, this.truck.gear - 1);
        return { alert: `Truck Gear: ${this.truck.gear === -1 ? 'R' : this.truck.gear === 0 ? 'N' : this.truck.gear}`, sound: 'gear_shift' };
      case 'truck_toggle_4wd':
        this.truck.driveMode = this.truck.driveMode === '4wd' ? '2wd' : '4wd';
        return { alert: `Truck Drive Mode: ${this.truck.driveMode.toUpperCase()}`, sound: 'gear_shift' };
      case 'truck_toggle_diff':
        this.truck.diffLock = !this.truck.diffLock;
        return { alert: `Truck Diff-Lock ${this.truck.diffLock ? 'LOCKED' : 'OPEN'}.`, sound: 'gear_shift' };
      case 'truck_toggle_cruise':
        this.truck.cruiseControl = !this.truck.cruiseControl;
        this.truck.cruiseTargetMs = this.truck.cruiseControl ? Math.max(8, Math.abs(u.speedMs)) : 0;
        return { alert: `Truck Cruise Control ${this.truck.cruiseControl ? `SET (${Math.round(this.truck.cruiseTargetMs * 3.6)} km/h)` : 'OFF'}.` };
      case 'truck_load_cargo':
        if (this.truck.cargoUnits < 8) {
          this.truck.cargoUnits += 1;
          this.truck.cargoWeightKg = this.truck.cargoUnits * 1750;
          return { alert: `Loaded Cargo Unit (${this.truck.cargoUnits}/8 · ${this.truck.cargoWeightKg} kg).`, sound: 'hydraulic' };
        }
        return { alert: 'Truck bed at max capacity (8/8).', sound: 'warning' };
      case 'truck_unload_cargo':
        if (this.truck.cargoUnits > 0) {
          this.truck.cargoUnits -= 1;
          this.truck.cargoWeightKg = this.truck.cargoUnits * 1750;
          return { alert: `Unloaded Cargo Unit (${this.truck.cargoUnits}/8 · ${this.truck.cargoWeightKg} kg).`, sound: 'hydraulic' };
        }
        return { alert: 'Truck bed is empty.' };
      case 'truck_toggle_trailer':
        this.truck.trailerAttached = !this.truck.trailerAttached;
        return { alert: `Heavy Trailer ${this.truck.trailerAttached ? 'ATTACHED (+4,200 kg)' : 'DETACHED'}.`, sound: 'gear_shift' };

      // Forklift
      case 'forklift_toggle_precision':
        this.forklift.precisionMode = !this.forklift.precisionMode;
        return { alert: `Forklift Precision Mode ${this.forklift.precisionMode ? 'ON' : 'OFF'}.` };
      case 'forklift_raise':
        this.forklift.forkHeightM = Math.min(3.6, this.forklift.forkHeightM + 0.35);
        return { sound: 'hydraulic' };
      case 'forklift_lower':
        this.forklift.forkHeightM = Math.max(0.15, this.forklift.forkHeightM - 0.35);
        return { sound: 'hydraulic' };
      case 'forklift_tilt_up':
        this.forklift.forkTiltDeg = Math.min(12, this.forklift.forkTiltDeg + 2.5);
        return { sound: 'hydraulic' };
      case 'forklift_tilt_down':
        this.forklift.forkTiltDeg = Math.max(-8, this.forklift.forkTiltDeg - 2.5);
        return { sound: 'hydraulic' };
      case 'forklift_space_wide':
        this.forklift.tineSpacingM = Math.min(1.25, this.forklift.tineSpacingM + 0.12);
        return { sound: 'hydraulic' };
      case 'forklift_space_narrow':
        this.forklift.tineSpacingM = Math.max(0.45, this.forklift.tineSpacingM - 0.12);
        return { sound: 'hydraulic' };
      case 'forklift_toggle_cargo':
        if (this.forklift.carryingCargo) {
          this.forklift.carryingCargo = false;
          this.forklift.loadWeightKg = 0;
          this.forklift.cargoLabel = 'EMPTY';
          return { alert: 'Cargo placed precisely.', sound: 'hydraulic' };
        }
        this.forklift.carryingCargo = true;
        this.forklift.loadWeightKg = 1480;
        this.forklift.cargoLabel = 'HYDRO VALVE CRATE (1,480 kg)';
        return { alert: 'Cargo secured on forks (1,480 kg).', sound: 'hydraulic' };

      // Excavator
      case 'excavator_toggle_precision':
        this.excavator.precisionDig = !this.excavator.precisionDig;
        return { alert: `Excavator Precision Dig ${this.excavator.precisionDig ? 'ON' : 'OFF'}.` };
      case 'excavator_toggle_boost':
        this.excavator.hydraulicPowerBoost = !this.excavator.hydraulicPowerBoost;
        return { alert: `Hydraulic Power Boost ${this.excavator.hydraulicPowerBoost ? 'ON' : 'OFF'}.`, sound: 'hydraulic' };
      case 'excavator_dig':
        this.excavator.boomAngleDeg = Math.max(-10, this.excavator.boomAngleDeg - 14);
        this.excavator.bucketAngleDeg = Math.min(20, this.excavator.bucketAngleDeg - 18);
        this.excavator.bucketLoadPct = Math.min(100, this.excavator.bucketLoadPct + 35);
        this.excavator.bucketSoilKg = Math.round((this.excavator.bucketLoadPct / 100) * 3200);
        return { alert: `Excavating soil (${Math.round(this.excavator.bucketLoadPct)}% bucket).`, sound: 'hydraulic', triggerExcavateLandslide: true };
      case 'excavator_dump':
        this.excavator.totalDebrisClearedM3 = Number((this.excavator.totalDebrisClearedM3 + this.excavator.bucketLoadPct * 0.04).toFixed(2));
        this.excavator.bucketLoadPct = 0;
        this.excavator.bucketSoilKg = 0;
        this.excavator.bucketAngleDeg = 74;
        return { alert: `Debris dumped! Total cleared: ${this.excavator.totalDebrisClearedM3} m³`, sound: 'hydraulic' };

      // Helicopter & Cobra Shared Flight
      case 'heli_toggle_hover': {
        const h = id === 'cobra_primary' ? this.cobra.flight : this.helicopter;
        h.hoverStabilization = !h.hoverStabilization;
        return { alert: `Hover Stabilization ${h.hoverStabilization ? 'ON' : 'OFF'}.` };
      }
      case 'heli_toggle_alt_hold': {
        const h = id === 'cobra_primary' ? this.cobra.flight : this.helicopter;
        h.altitudeHold = !h.altitudeHold;
        return { alert: `Altitude Hold ${h.altitudeHold ? 'LOCKED' : 'OFF'}.` };
      }
      case 'heli_toggle_landing_assist': {
        const h = id === 'cobra_primary' ? this.cobra.flight : this.helicopter;
        h.landingAssist = !h.landingAssist;
        return { alert: `Landing Assistance ${h.landingAssist ? 'ACTIVE' : 'OFF'}.` };
      }
      case 'heli_toggle_gear': {
        const h = id === 'cobra_primary' ? this.cobra.flight : this.helicopter;
        h.landingGearDown = !h.landingGearDown;
        return { alert: `Landing Gear ${h.landingGearDown ? 'DEPLOYED' : 'RETRACTED'}.`, sound: 'gear_shift' };
      }
      case 'heli_toggle_winch': {
        const h = id === 'cobra_primary' ? this.cobra.flight : this.helicopter;
        h.winchDeployed = !h.winchDeployed;
        return { alert: `Rescue Winch ${h.winchDeployed ? 'DEPLOYING' : 'RETRACTING'}.`, sound: h.winchDeployed ? 'winch_down' : 'winch_up' };
      }

      // Cobra 7-Panel Dedicated Actions
      case 'cobra_set_panel':
        this.cobra.activePanel = (payload as CobraDashboardPanel) || 'flight';
        return {};
      case 'cobra_set_preset': {
        const preset = (payload as CobraEquipmentPreset) || 'balanced';
        this.cobra.equipmentPreset = preset;
        this.cobra.mounts = buildCobraEquipmentMounts(preset);
        this.cobra.payloadWeightKg = this.cobra.mounts.reduce((s, m) => s + m.weightKg, 0);
        return { alert: `Cobra External Preset: ${preset.replace('_', ' ').toUpperCase()} (${this.cobra.payloadWeightKg} kg).`, sound: 'gear_shift' };
      }
      case 'cobra_reload_sim_pod': {
        const item = this.cobra.ammoInventory.find((x) => x.id === payload) ?? this.cobra.ammoInventory[0];
        if (item && !item.reloading) {
          item.reloading = true;
          item.reloadProgressPct = 4;
          return { alert: `Reloading presentation sequence: ${item.label}.`, sound: 'hydraulic' };
        }
        return {};
      }
      case 'cobra_cycle_sim_seq': {
        this.cobra.cinematicSeqActive = true;
        this.cobra.cinematicSeqTimer = 1.6;
        const item = this.cobra.ammoInventory.find((x) => x.id === (payload || 'pod_sim_l'));
        if (item && item.count > 0) item.count = Math.max(0, item.count - 1);
        return { alert: 'Cinematic non-operational pod presentation triggered.', sound: 'chime' };
      }
      case 'cobra_toggle_target_display':
        this.cobra.targeting.active = !this.cobra.targeting.active;
        this.cobra.targeting.mode = this.cobra.targeting.active ? 'SIM_RETICLE' : 'OFF';
        return { alert: `Visual Targeting Display ${this.cobra.targeting.active ? 'ON (Visual Only)' : 'OFF'}.` };
      case 'cobra_toggle_canopy':
        this.cobra.canopyOpen = !this.cobra.canopyOpen;
        return { toggleCanopy: true };
      case 'cobra_set_rescue_mode':
        if (payload === 'soft_net' || payload === 'rescue_sling' || payload === 'titan_beacon') {
          this.cobra.rescue.equipmentMode = payload;
        }
        return { alert: `Rescue Mode: ${this.cobra.rescue.equipmentMode.replace('_', ' ').toUpperCase()}.` };
      case 'cobra_toggle_cable':
        this.cobra.rescue.cableDeployed = !this.cobra.rescue.cableDeployed;
        return {
          alert: `Rescue Cable ${this.cobra.rescue.cableDeployed ? 'DEPLOYED' : 'RETRACTED'}.`,
          sound: this.cobra.rescue.cableDeployed ? 'winch_down' : 'winch_up',
        };
      case 'cobra_scan_creature': {
        const nearest = this.cobra.nearbyCreatures[0] ?? null;
        if (!nearest) {
          return { alert: 'No creatures detected within Cobra bio-scanner range (340m).' };
        }
        nearest.status = 'SCANNED';
        this.cobra.rescue.scannedCreature = nearest;
        return { alert: `Scanned: ${nearest.name} [${nearest.recoveryClass}] · ${nearest.estimatedMassKg.toLocaleString()} kg`, sound: 'sonar' };
      }
      case 'cobra_recover_creature': {
        const target = this.cobra.rescue.scannedCreature ?? this.cobra.nearbyCreatures[0];
        if (!target) return { alert: 'Scan a nearby creature first.' };
        const res = attemptCobraCreatureRecovery(this.cobra, target);
        return { alert: res.message, sound: res.ok ? 'winch_up' : res.isTitanSpecial ? 'sonar' : 'warning' };
      }
      case 'cobra_release_creature': {
        const carried = this.cobra.rescue.carriedCreature;
        if (!carried) return { alert: 'Rescue sling is currently empty.' };
        this.cobra.rescue.releasesLog.unshift(`Released ${carried.name} safely`);
        if (this.cobra.rescue.releasesLog.length > 5) this.cobra.rescue.releasesLog.pop();
        this.cobra.rescue.carriedCreature = null;
        this.cobra.rescue.loadWeightKg = 0;
        this.cobra.rescue.cableDeployed = false;
        return { alert: `${carried.name} safely released back to habitat!`, sound: 'chime' };
      }

      // Primary Cyber-Submarine
      case 'sub_toggle_depth_lock':
        this.cyberSub.depthLock = !this.cyberSub.depthLock;
        this.cyberSub.targetDepthM = this.cyberSub.depthM;
        return { alert: `Depth Lock ${this.cyberSub.depthLock ? `SET (${this.cyberSub.targetDepthM}m)` : 'OFF'}.` };
      case 'sub_toggle_silent':
        this.cyberSub.silentCruise = !this.cyberSub.silentCruise;
        return { alert: `Silent Cruise ${this.cyberSub.silentCruise ? 'ON' : 'OFF'}.` };
      case 'sub_emergency_surface':
        this.cyberSub.emergencySurfacing = true;
        return { alert: 'EMERGENCY SURFACING BLOW!', sound: 'warning' };
      case 'sub_toggle_sonar':
        this.cyberSub.sonarActive = !this.cyberSub.sonarActive;
        return { alert: `Active Sonar ${this.cyberSub.sonarActive ? 'ONLINE' : 'OFF'}.`, sound: 'sonar' };

      // Deep Lake Bathyscaphe
      case 'bathy_toggle_stabilize':
        this.bathyscaphe.depthStabilized = !this.bathyscaphe.depthStabilized;
        this.bathyscaphe.targetDepthM = this.bathyscaphe.depthM;
        return { alert: `Depth Stabilization ${this.bathyscaphe.depthStabilized ? 'ON' : 'OFF'}.` };
      case 'bathy_scientific_scan':
        this.bathyscaphe.scientificScanCount += 1;
        this.bathyscaphe.lastScanNote = `Scan #${this.bathyscaphe.scientificScanCount}: ${this.bathyscaphe.depthM}m · ${this.bathyscaphe.pressureAtm} atm`;
        return { alert: this.bathyscaphe.lastScanNote, sound: 'sonar' };
      case 'bathy_emergency_ascent':
        this.bathyscaphe.emergencyAscent = true;
        return { alert: 'Bathyscaphe Emergency Ascent Assist ACTIVE!', sound: 'warning' };

      // Littoral Micro-Sub
      case 'micro_toggle_silent':
        this.microSub.silentCruise = !this.microSub.silentCruise;
        return { alert: `Micro-Sub Silent Mode ${this.microSub.silentCruise ? 'ON' : 'OFF'}.` };
      case 'micro_toggle_dock':
        this.microSub.dockingAssist = !this.microSub.dockingAssist;
        return { alert: `Docking Assistance ${this.microSub.dockingAssist ? 'ON' : 'OFF'}.` };
      case 'micro_toggle_sonar':
        this.microSub.compactSonarActive = !this.microSub.compactSonarActive;
        return { alert: `Compact Sonar ${this.microSub.compactSonarActive ? 'ON' : 'OFF'}.`, sound: 'sonar' };
      case 'micro_trim_up':
        this.microSub.fineDepthTrim = Math.min(1, Number((this.microSub.fineDepthTrim + 0.25).toFixed(2)));
        return {};
      case 'micro_trim_down':
        this.microSub.fineDepthTrim = Math.max(-1, Number((this.microSub.fineDepthTrim - 0.25).toFixed(2)));
        return {};

      // Secondary Boat
      case 'boat_toggle_anchor':
        this.secondaryBoat.anchorDeployed = !this.secondaryBoat.anchorDeployed;
        return { alert: `Anchor ${this.secondaryBoat.anchorDeployed ? 'DROPPED' : 'RAISED'}.`, sound: 'anchor' };
      case 'boat_toggle_cruise':
        this.secondaryBoat.cruiseControl = !this.secondaryBoat.cruiseControl;
        this.secondaryBoat.cruiseSpeedMs = this.secondaryBoat.cruiseControl ? Math.max(8, Math.abs(u.speedMs)) : 0;
        return { alert: `Cruise Control ${this.secondaryBoat.cruiseControl ? 'ON' : 'OFF'}.` };
      case 'boat_toggle_dock':
        this.secondaryBoat.dockingAssist = !this.secondaryBoat.dockingAssist;
        return { alert: `Docking Assist ${this.secondaryBoat.dockingAssist ? 'ON' : 'OFF'}.` };

      // Primary Reservoir Boat
      case 'pboat_toggle_anchor':
        this.primaryBoat.anchorDeployed = !this.primaryBoat.anchorDeployed;
        return { alert: `Anchor ${this.primaryBoat.anchorDeployed ? 'DROPPED' : 'RAISED'}.`, sound: 'anchor' };
      case 'pboat_toggle_precision':
        this.primaryBoat.precisionMode = !this.primaryBoat.precisionMode;
        return { alert: `Precision Mode ${this.primaryBoat.precisionMode ? 'ON' : 'OFF'}.` };
      case 'pboat_toggle_searchlight':
        this.primaryBoat.searchlightOn = !this.primaryBoat.searchlightOn;
        u.lightsOn = this.primaryBoat.searchlightOn;
        return { alert: `Searchlight ${this.primaryBoat.searchlightOn ? 'ON' : 'OFF'}.` };
      case 'pboat_start_sample':
        if (this.primaryBoat.samplingActive) return {};
        this.primaryBoat.samplingActive = true;
        this.primaryBoat.samplingProgressPct = 5;
        return { alert: 'Collecting water quality sample...', sound: 'sample' };

      // Deep Lake Boat
      case 'dlboat_cycle_power': {
        const modes: BoatPowerMode[] = ['eco', 'cruise', 'sport'];
        this.deepLakeBoat.powerMode = modes[(modes.indexOf(this.deepLakeBoat.powerMode) + 1) % modes.length];
        return { alert: `Engine Power Mode: ${this.deepLakeBoat.powerMode.toUpperCase()}`, sound: 'gear_shift' };
      }
      case 'dlboat_toggle_cruise':
        this.deepLakeBoat.cruiseControl = !this.deepLakeBoat.cruiseControl;
        return { alert: `Cruise Control ${this.deepLakeBoat.cruiseControl ? 'ON' : 'OFF'}.` };
      case 'dlboat_emergency_return':
        this.deepLakeBoat.emergencyReturnActive = !this.deepLakeBoat.emergencyReturnActive;
        return { alert: `Emergency Return Assist ${this.deepLakeBoat.emergencyReturnActive ? 'ACTIVE' : 'OFF'}.`, triggerEmergencyReturn: this.deepLakeBoat.emergencyReturnActive };

      // Ocean Interceptor
      case 'ocean_toggle_mode': {
        const next: OceanHandlingMode = this.oceanInterceptor.handlingMode === 'normal' ? 'sport' : 'normal';
        this.oceanInterceptor.handlingMode = next;
        return { alert: `Interceptor Handling: ${next.toUpperCase()}`, sound: 'gear_shift' };
      }
      case 'ocean_trim_up':
        this.oceanInterceptor.waterTrimDeg = Math.min(10, Number((this.oceanInterceptor.waterTrimDeg + 1.5).toFixed(1)));
        return { sound: 'hydraulic' };
      case 'ocean_trim_down':
        this.oceanInterceptor.waterTrimDeg = Math.max(-6, Number((this.oceanInterceptor.waterTrimDeg - 1.5).toFixed(1)));
        return { sound: 'hydraulic' };
      default:
        return {};
    }
  }

  public getSnapshot(id: VehicleType): VehicleTelemetrySnapshot {
    const base: VehicleTelemetrySnapshot = {
      activeVehicleId: id,
      spec: VEHICLE_SPECS[id],
      operatingLevel: this.operatingLevel,
      universal: { ...this.universal[id], warnings: [...this.universal[id].warnings] },
      controls: {
        inputSettings: this.inputSettings,
        mobileLayout: this.mobileLayout,
      },
    };
    switch (id) {
      case 'atv':
        base.atv = { ...this.atv };
        break;
      case 'truck':
        base.truck = { ...this.truck };
        break;
      case 'forklift':
        base.forklift = { ...this.forklift };
        break;
      case 'excavator':
        base.excavator = { ...this.excavator };
        break;
      case 'helicopter':
        base.helicopter = { ...this.helicopter };
        break;
      case 'cobra_primary':
        base.cobra = {
          ...this.cobra,
          flight: { ...this.cobra.flight },
          mounts: this.cobra.mounts.map((m) => ({ ...m })),
          ammoInventory: this.cobra.ammoInventory.map((a) => ({ ...a })),
          targeting: { ...this.cobra.targeting },
          rescue: {
            ...this.cobra.rescue,
            releasesLog: [...this.cobra.rescue.releasesLog],
          },
          nearbyCreatures: this.cobra.nearbyCreatures.map((c) => ({ ...c })),
        };
        break;
      case 'submarine':
        base.cyberSub = { ...this.cyberSub };
        break;
      case 'submarine_deep':
        base.bathyscaphe = { ...this.bathyscaphe, depthHistoryM: [...this.bathyscaphe.depthHistoryM] };
        break;
      case 'submarine_secondary':
        base.microSub = { ...this.microSub };
        break;
      case 'boat':
        base.secondaryBoat = { ...this.secondaryBoat };
        break;
      case 'boat_primary':
        base.primaryBoat = { ...this.primaryBoat, samples: [...this.primaryBoat.samples] };
        break;
      case 'boat_deep_lake':
        base.deepLakeBoat = { ...this.deepLakeBoat };
        break;
      case 'boat_ocean':
        base.oceanInterceptor = { ...this.oceanInterceptor };
        break;
    }
    return base;
  }
}
