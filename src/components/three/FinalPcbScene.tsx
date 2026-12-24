import {
  Component,
  Suspense,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type JSX,
  type ReactNode,
} from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { assetUrl } from '../../utils/assetUrl';
import { isAnyModalOpen, subscribeModalOpen } from '../../utils/proximityEngine';

export type PcbHotspotId =
  | 'rf-stage'
  | 'audio-c15'
  | 'protection-diodes'
  | 'blue-ref-r11'
  | 'led-ladder';

export interface PcbHotspotMetadata {
  id: PcbHotspotId;
  label: string;
  shortSpec: string;
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
  anchorPos: [number, number, number];
  accentColor: string;
}

export interface FinalPcbSceneProps {
  mode?: 'hero' | 'interactive';
  signalLevel?: number; // 0..4 (illuminates D6..D9 sequentially alongside D5 Blue)
  onSignalLevelChange?: (level: number) => void;
  activeHotspot?: PcbHotspotId | null;
  onSelectHotspot?: (id: PcbHotspotId | null) => void;
  paused?: boolean;
  seamless?: boolean;
  fullscreen?: boolean;
  fillContainer?: boolean;
  className?: string;
}

export const PCB_MODEL_URL = assetUrl('models/final-pcb.glb');

export const PCB_HOTSPOTS: readonly PcbHotspotMetadata[] = [
  {
    id: 'rf-stage',
    label: '3-Wire Ferrite Tank',
    shortSpec: 'L1 (75T→VC1), Shared GND & L2 (6T→ANT/RV1) + 2× 2N3904',
    cameraPos: [-0.074, 0.068, 0.058],
    targetPos: [-0.032, 0.006, -0.010],
    anchorPos: [-0.038, 0.011, -0.002],
    accentColor: '#F97316',
  },
  {
    id: 'audio-c15',
    label: 'LM386 + C15 (220µF)',
    shortSpec: 'Added C15 220 µF Pin-6 Reservoir · LM386 (Av=200) · L3 100 µH',
    cameraPos: [0.074, 0.054, 0.064],
    targetPos: [0.028, 0.006, 0.006],
    anchorPos: [0.023, 0.015, 0.009],
    accentColor: '#EAB308',
  },
  {
    id: 'protection-diodes',
    label: 'D1/D3/D4 Protection',
    shortSpec: 'Per-Stage Isolation Diodes + J1/J2 Unified 9 V Rail Jumpers',
    cameraPos: [0.015, 0.064, 0.058],
    targetPos: [0.008, 0.004, 0.000],
    anchorPos: [0.008, 0.009, -0.001],
    accentColor: '#EF4444',
  },
  {
    id: 'blue-ref-r11',
    label: 'Blue D5 + R11 (10kΩ)',
    shortSpec: '2.6 V Reference LED · R11 Lowered 15→10 kΩ (+71% LEVEL Window)',
    cameraPos: [-0.068, 0.056, 0.022],
    targetPos: [-0.030, 0.006, -0.026],
    anchorPos: [-0.032, 0.012, -0.031],
    accentColor: '#38BDF8',
  },
  {
    id: 'led-ladder',
    label: 'LM339 4-LED Meter',
    shortSpec: 'Quad Comparator Ladder · D6 Red → D7 Orange → D8 Yellow → D9 Green',
    cameraPos: [0.076, 0.052, 0.034],
    targetPos: [0.026, 0.006, -0.018],
    anchorPos: [0.035, 0.013, -0.018],
    accentColor: '#22C55E',
  },
] as const;

interface SignalStepSpec {
  level: number;
  label: string;
  color: string;
}

const SIGNAL_STEPS: readonly SignalStepSpec[] = [
  { level: 0, label: '0 · D5', color: '#38BDF8' },
  { level: 1, label: '1 · D6 Red', color: '#EF4444' },
  { level: 2, label: '2 · D7 Orange', color: '#F97316' },
  { level: 3, label: '3 · D8 Yellow', color: '#EAB308' },
  { level: 4, label: '4 · D9 Green', color: '#22C55E' },
] as const;

const DEFAULT_HERO_CAM: [number, number, number] = [0.088, 0.114, 0.132];
const DEFAULT_HERO_TARGET: [number, number, number] = [-0.005, 0.002, 0.002];

const DEFAULT_INTERACTIVE_CAM: [number, number, number] = [0.076, 0.126, 0.138];
const DEFAULT_INTERACTIVE_TARGET: [number, number, number] = [-0.004, 0.002, -0.002];

interface LedRuntimeConfig {
  nodeName: 'LED_D5_BLUE' | 'LED_D6_RED' | 'LED_D7_ORANGE' | 'LED_D8_YELLOW' | 'LED_D9_GREEN';
  emissiveHex: string;
  baseLitColor: THREE.Color;
  baseOffColor: THREE.Color;
  litIntensity: number;
  thresholdLevel: number;
}

const LED_CONFIGS: readonly LedRuntimeConfig[] = [
  {
    nodeName: 'LED_D5_BLUE',
    emissiveHex: '#28B8FF',
    baseLitColor: new THREE.Color('#52CCFF'),
    baseOffColor: new THREE.Color('#0F2E44'),
    litIntensity: 3.1,
    thresholdLevel: 0,
  },
  {
    nodeName: 'LED_D6_RED',
    emissiveHex: '#FF2A2A',
    baseLitColor: new THREE.Color('#FF4B4B'),
    baseOffColor: new THREE.Color('#3B1113'),
    litIntensity: 2.8,
    thresholdLevel: 1,
  },
  {
    nodeName: 'LED_D7_ORANGE',
    emissiveHex: '#FF6B14',
    baseLitColor: new THREE.Color('#FF8636'),
    baseOffColor: new THREE.Color('#3F1D0A'),
    litIntensity: 2.75,
    thresholdLevel: 2,
  },
  {
    nodeName: 'LED_D8_YELLOW',
    emissiveHex: '#FACC15',
    baseLitColor: new THREE.Color('#FDE047'),
    baseOffColor: new THREE.Color('#3C3008'),
    litIntensity: 2.65,
    thresholdLevel: 3,
  },
  {
    nodeName: 'LED_D9_GREEN',
    emissiveHex: '#22E564',
    baseLitColor: new THREE.Color('#4ADE80'),
    baseOffColor: new THREE.Color('#0E331B'),
    litIntensity: 3.05,
    thresholdLevel: 4,
  },
] as const;

// Preload cleanly offline with standard binary GLB
useGLTF.preload(PCB_MODEL_URL, false);

// =============================================================================
// REDUCED MOTION & WEBGL DETECTION HELPERS
// =============================================================================

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return reduced;
}

let cachedWebGLSupport: boolean | null = null;

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    cachedWebGLSupport = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

// =============================================================================
// ERROR BOUNDARY & FALLBACK UI
// =============================================================================

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful degradation to static studio PCB render
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function PcbStaticFallback({
  mode,
  reason,
}: {
  mode: 'hero' | 'interactive';
  reason: string;
}) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#000000] p-6 text-center">
      <img
        src={assetUrl('media/home/hero-pcb-macro.webp')}
        alt="Team 23 Final Unified 9V AM Radio PCB Studio Render"
        className="relative z-10 max-h-[76%] max-w-[88%] rounded-xl border border-white/[0.08] object-contain opacity-95 shadow-2xl"
      />
      <div className="relative z-10 mt-3 flex flex-col items-center gap-1">
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#A1A1AA]">
          {mode === 'hero' ? 'Unified 9 V AM Radio PCB' : '3D Hardware Viewer Fallback'}
        </span>
        <span className="font-mono text-xs text-[#71717A]">{reason}</span>
      </div>
    </div>
  );
}

function PcbLoadingOverlay({ fading = false }: { fading?: boolean }) {
  return (
    <div
      aria-live="polite"
      className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#09090B] transition-opacity duration-200 ease-out ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80]"
          style={{ boxShadow: '0 0 8px rgba(74, 222, 128, 0.75)' }}
          aria-hidden="true"
        />
        <span className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-400">
          LOADING 3D PCB...
        </span>
      </div>
      <div className="h-[1px] w-36 overflow-hidden bg-white/[0.08]">
        <div className="h-full w-1/2 animate-pulse bg-[#4ADE80]/80" />
      </div>
    </div>
  );
}

function PcbLoadingSkeleton() {
  return <div className="h-full w-full bg-[#09090B]" />;
}

// =============================================================================
// 3D SCENE INTERNALS (ZERO FLOATING DOTS + SINGLE ACTIVE HTML LEADER CALLOUT)
// =============================================================================

interface PcbBoardModelProps {
  mode: 'hero' | 'interactive';
  signalLevel: number;
  reducedMotion: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  activeSpotMeta: PcbHotspotMetadata | null;
  calloutOverlayRef: React.RefObject<HTMLDivElement | null>;
  onFirstFrame?: () => void;
}

const _projVec = new THREE.Vector3();

function PcbBoardModel({
  mode,
  signalLevel,
  reducedMotion,
  pointerRef,
  activeSpotMeta,
  calloutOverlayRef,
  onFirstFrame,
}: PcbBoardModelProps) {
  const { scene } = useGLTF(PCB_MODEL_URL, false);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const rootGroupRef = useRef<THREE.Group>(null);
  const firstFrameEmittedRef = useRef(false);
  const lastCalloutPosRef = useRef<{ x: number; y: number; visible: boolean }>({
    x: Number.NaN,
    y: Number.NaN,
    visible: false,
  });

  // Clone scene, isolate LED materials, and replace costly transmissive acrylic
  // with crisp glossy physical transparency (eliminates per-frame 4x MSAA transmission pass)
  const { clonedScene, ledMaterials, extraClonedMaterials } = useMemo(() => {
    const clone = scene.clone(true);
    const matMap = new Map<
      LedRuntimeConfig['nodeName'],
      { mat: THREE.MeshStandardMaterial; cfg: LedRuntimeConfig; curIntensity: number }
    >();
    const extras: THREE.Material[] = [];

    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      const ledCfg = LED_CONFIGS.find((c) => c.nodeName === obj.name);
      if (ledCfg && obj.material instanceof THREE.MeshStandardMaterial) {
        const isolatedMat = obj.material.clone();
        isolatedMat.toneMapped = false;
        isolatedMat.emissive = new THREE.Color(ledCfg.emissiveHex);
        isolatedMat.emissiveIntensity = ledCfg.thresholdLevel === 0 ? ledCfg.litIntensity : 0.08;
        isolatedMat.roughness = 0.08;
        isolatedMat.metalness = 0.0;
        isolatedMat.needsUpdate = true;
        obj.material = isolatedMat;
        matMap.set(ledCfg.nodeName, {
          mat: isolatedMat,
          cfg: ledCfg,
          curIntensity: isolatedMat.emissiveIntensity,
        });
        return;
      }

      if (
        obj.material instanceof THREE.MeshPhysicalMaterial &&
        (obj.name === 'PCB_VC1_Acrylic_Housing' ||
          obj.material.name === 'MAT_VC1_Acrylic' ||
          obj.material.transmission > 0)
      ) {
        const acrylicMat = obj.material.clone();
        acrylicMat.transmission = 0;
        acrylicMat.opacity = 0.24;
        acrylicMat.transparent = true;
        acrylicMat.depthWrite = false;
        acrylicMat.side = THREE.FrontSide;
        acrylicMat.needsUpdate = true;
        obj.material = acrylicMat;
        extras.push(acrylicMat);
      }
    });

    return {
      clonedScene: clone,
      ledMaterials: matMap,
      extraClonedMaterials: extras,
    };
  }, [scene]);

  // Cleanly dispose cloned LED & acrylic materials on unmount
  useEffect(() => {
    return () => {
      ledMaterials.forEach(({ mat }) => mat.dispose());
      extraClonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [ledMaterials, extraClonedMaterials]);

  // Bake static directional shadow map once after GLB mounts in interactive mode
  // (nothing casting shadows moves in interactive mode; hero mode keeps autoUpdate=true)
  useEffect(() => {
    if (mode !== 'interactive') {
      gl.shadowMap.autoUpdate = true;
      gl.shadowMap.needsUpdate = true;
      return;
    }

    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();

    const canvas = gl.domElement;
    const onRestored = () => {
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
      invalidate();
    };
    canvas.addEventListener('webglcontextrestored', onRestored, false);

    return () => {
      canvas.removeEventListener('webglcontextrestored', onRestored, false);
      gl.shadowMap.autoUpdate = true;
      gl.shadowMap.needsUpdate = true;
    };
  }, [clonedScene, mode, gl, invalidate]);

  const signalRef = useRef(signalLevel);
  signalRef.current = signalLevel;

  // Trigger smooth 60fps LED transition frames immediately when signalLevel changes
  useEffect(() => {
    invalidate();
  }, [signalLevel, invalidate]);

  // Reset cached screen projection when active hotspot changes and trigger frame
  useEffect(() => {
    lastCalloutPosRef.current = { x: Number.NaN, y: Number.NaN, visible: false };
    invalidate();
  }, [activeSpotMeta, invalidate]);

  useFrame((state, delta) => {
    if (!firstFrameEmittedRef.current) {
      firstFrameEmittedRef.current = true;
      onFirstFrame?.();
    }
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const lvl = Math.max(0, Math.min(4, signalRef.current));
    let needsFastRampFrame = false;

    // Smoothly damp all 5 LED emissive intensities (zero React setState in useFrame)
    ledMaterials.forEach((entry) => {
      const { mat, cfg } = entry;
      const isLit = cfg.thresholdLevel === 0 || lvl >= cfg.thresholdLevel;
      let targetIntensity = 0.08;
      let isPulsing = false;

      if (isLit) {
        if (cfg.nodeName === 'LED_D5_BLUE') {
          const pulse = reducedMotion ? 0 : Math.sin(t * 2.1) * 0.42;
          targetIntensity = cfg.litIntensity + pulse;
          isPulsing = !reducedMotion;
        } else if (cfg.nodeName === 'LED_D9_GREEN' && lvl >= 4) {
          const peakPulse = reducedMotion ? 0 : Math.sin(t * 3.0) * 0.35;
          targetIntensity = cfg.litIntensity + peakPulse;
          isPulsing = !reducedMotion;
        } else {
          targetIntensity = cfg.litIntensity;
        }
      }

      const prevIntensity = entry.curIntensity;
      entry.curIntensity = THREE.MathUtils.damp(prevIntensity, targetIntensity, 10, dt);
      mat.emissiveIntensity = entry.curIntensity;
      mat.color.copy(isLit ? cfg.baseLitColor : cfg.baseOffColor);

      // Keep full 60fps while an LED is actively ramping on/off after a signalLevel change;
      // once settled, pulsing LEDs are driven cleanly by the 15fps IdlePulseScheduler.
      const remaining = Math.abs(targetIntensity - entry.curIntensity);
      if ((!isPulsing && remaining > 0.015) || (isPulsing && remaining > 0.45)) {
        needsFastRampFrame = true;
      }
    });

    if (mode === 'interactive' && needsFastRampFrame) {
      state.invalidate();
    }

    // Project active hotspot anchor to 2D stage coordinates (zero nested ReactDOM root)
    if (mode === 'interactive' && activeSpotMeta && calloutOverlayRef.current) {
      _projVec.set(
        activeSpotMeta.anchorPos[0],
        activeSpotMeta.anchorPos[1],
        activeSpotMeta.anchorPos[2],
      );
      _projVec.project(state.camera);
      const isVisible = _projVec.z >= -1 && _projVec.z <= 1;
      const px = (_projVec.x * 0.5 + 0.5) * state.size.width;
      const py = (-_projVec.y * 0.5 + 0.5) * state.size.height;
      const last = lastCalloutPosRef.current;

      if (
        last.visible !== isVisible ||
        Math.abs(last.x - px) > 0.5 ||
        Math.abs(last.y - py) > 0.5
      ) {
        last.visible = isVisible;
        last.x = px;
        last.y = py;
        const overlay = calloutOverlayRef.current;
        overlay.style.opacity = isVisible ? '1' : '0';
        overlay.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    }

    // Subtle damped parallax if rendered in hero mode
    if (mode === 'hero' && rootGroupRef.current) {
      const targetRotY = reducedMotion
        ? 0.06
        : 0.06 + pointerRef.current.x * 0.16 + Math.sin(t * 0.45) * 0.03;
      const targetRotX = reducedMotion
        ? 0.04
        : 0.04 - pointerRef.current.y * 0.10 + Math.cos(t * 0.38) * 0.015;
      const targetPosY = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.0016;

      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        4.5,
        dt,
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.x,
        targetRotX,
        4.5,
        dt,
      );
      rootGroupRef.current.position.y = THREE.MathUtils.damp(
        rootGroupRef.current.position.y,
        targetPosY,
        4.5,
        dt,
      );
    }
  });

  return (
    <group ref={rootGroupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

/**
 * Low-power ~15 fps pulse scheduler for interactive `frameloop="demand"` mode:
 * - Full 60 fps is driven automatically by OrbitControls / CameraController / LED ramp invalidations.
 * - When idle and visible, triggers ~15 fps (66 ms) solely for the subtle D5/D9 LED sine breathing.
 * - Stops completely (0 calls) when offscreen, hidden on schematic tabs, behind modals, or in background tabs.
 */
function IdlePulseScheduler({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (!active) return;
    invalidate();
    if (reducedMotion) return;

    const timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        invalidate();
      }
    }, 66);

    return () => {
      window.clearInterval(timerId);
    };
  }, [active, reducedMotion, invalidate]);

  return null;
}

// =============================================================================
// CAMERA RIG & DAMPED HOTSPOT TRANSITIONS (DISMISSES CALLOUT ON MANUAL ORBIT)
// =============================================================================

function CameraController({
  mode,
  activeHotspot,
  resetCounter,
  reducedMotion,
  onUserOrbitStart,
}: {
  mode: 'hero' | 'interactive';
  activeHotspot: PcbHotspotId | null;
  resetCounter: number;
  reducedMotion: boolean;
  onUserOrbitStart: () => void;
}) {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const desiredCamPos = useRef(new THREE.Vector3(...DEFAULT_INTERACTIVE_CAM));
  const desiredTarget = useRef(new THREE.Vector3(...DEFAULT_INTERACTIVE_TARGET));
  const isTransitioning = useRef(false);

  // Hero camera lock
  useEffect(() => {
    if (mode !== 'hero') return;
    camera.position.set(...DEFAULT_HERO_CAM);
    camera.lookAt(...DEFAULT_HERO_TARGET);
  }, [mode, camera]);

  // Smooth damped camera fly-to when a Component Inspector button or Free Orbit is clicked
  useEffect(() => {
    if (mode !== 'interactive') return;
    const found = activeHotspot
      ? PCB_HOTSPOTS.find((h) => h.id === activeHotspot)
      : null;

    if (found) {
      desiredCamPos.current.set(...found.cameraPos);
      desiredTarget.current.set(...found.targetPos);
    } else if (resetCounter > 0) {
      desiredCamPos.current.set(...DEFAULT_INTERACTIVE_CAM);
      desiredTarget.current.set(...DEFAULT_INTERACTIVE_TARGET);
    } else {
      // Initial mount or user-dragged dismissal: do not yank the user's current camera angle
      return;
    }

    if (reducedMotion) {
      camera.position.copy(desiredCamPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      } else {
        camera.lookAt(desiredTarget.current);
      }
      isTransitioning.current = false;
      invalidate();
    } else {
      isTransitioning.current = true;
      invalidate();
    }
  }, [mode, activeHotspot, resetCounter, reducedMotion, camera, invalidate]);

  useFrame((state, delta) => {
    if (mode !== 'interactive' || !isTransitioning.current) return;
    const dt = Math.min(delta, 0.05);
    const lambda = 5.5;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.current.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.current.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.current.z, lambda, dt);

    if (controlsRef.current) {
      const tgt = controlsRef.current.target;
      tgt.x = THREE.MathUtils.damp(tgt.x, desiredTarget.current.x, lambda, dt);
      tgt.y = THREE.MathUtils.damp(tgt.y, desiredTarget.current.y, lambda, dt);
      tgt.z = THREE.MathUtils.damp(tgt.z, desiredTarget.current.z, lambda, dt);
      controlsRef.current.update();
    }

    if (
      camera.position.distanceTo(desiredCamPos.current) < 0.0008 &&
      (!controlsRef.current ||
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.0008)
    ) {
      isTransitioning.current = false;
    } else {
      state.invalidate();
    }
  });

  if (mode === 'hero') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={0.052}
      maxDistance={0.34}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI * 0.94}
      onStart={() => {
        isTransitioning.current = false;
        onUserOrbitStart();
      }}
    />
  );
}

// =============================================================================
// PROCEDURAL STUDIO LIGHTING (100% OFFLINE — ZERO EXTERNAL HDR FETCHES!)
// =============================================================================

const StudioLightingRig = memo(function StudioLightingRig() {
  return (
    <>
      <ambientLight intensity={0.28} color="#DCE6F5" />
      <directionalLight
        position={[0.25, 0.36, 0.28]}
        intensity={1.75}
        color="#FFF8EE"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-0.28, 0.18, -0.22]} intensity={0.75} color="#CBE0FF" />
      <directionalLight position={[0.06, -0.28, -0.10]} intensity={0.85} color="#E6F2FF" />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#FFFBF5"
          position={[0.12, 0.35, 0.18]}
          rotation={[-Math.PI / 2.4, 0, 0]}
          scale={[0.45, 0.28, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#BAE6FD"
          position={[-0.3, 0.16, -0.28]}
          rotation={[0, Math.PI / 4, 0]}
          scale={[0.42, 0.14, 1]}
        />
        <Lightformer
          form="circle"
          intensity={1.3}
          color="#FDE68A"
          position={[0.32, 0.14, 0.08]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={0.24}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#E4E4E7"
          position={[0, -0.35, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.5, 0.4, 1]}
        />
      </Environment>

      <ContactShadows
        position={[0, -0.012, 0]}
        opacity={0.48}
        scale={0.32}
        blur={2.4}
        far={0.12}
        frames={1}
        color="#000000"
      />
    </>
  );
});

const PostProcessingRig = memo(function PostProcessingRig() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.08}
        luminanceSmoothing={0.28}
        intensity={0.75}
      />
    </EffectComposer>
  );
});

// =============================================================================
// MAIN EXPORTED COMPONENT (M4 INTERACTIVE PCB INSPECTOR + CLEAN TEARDOWN)
// =============================================================================

export function FinalPcbScene({
  mode = 'interactive',
  signalLevel = 0,
  onSignalLevelChange,
  activeHotspot: controlledHotspot,
  onSelectHotspot,
  paused = false,
  seamless = true,
  fullscreen = false,
  fillContainer = false,
  className = '',
}: FinalPcbSceneProps): JSX.Element {
  const [internalHotspot, setInternalHotspot] = useState<PcbHotspotId | null>(null);
  const [internalSignal, setInternalSignal] = useState<number>(signalLevel);
  const [resetCounter, setResetCounter] = useState(0);
  const [contextLost, setContextLost] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [modalPaused, setModalPaused] = useState(() => !fullscreen && isAnyModalOpen());
  const [sceneReady, setSceneReady] = useState(false);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);
  const [webglReady] = useState<boolean>(() => detectWebGLSupport());
  const reducedMotion = usePrefersReducedMotion();

  const handleFirstFrame = useCallback(() => {
    setSceneReady(true);
  }, []);

  // Fade out loading overlay over 200ms after first 3D frame, then remove from DOM
  useEffect(() => {
    if (!sceneReady) return;
    const timer = window.setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [sceneReady]);

  const stageContainerRef = useRef<HTMLDivElement>(null);
  const calloutOverlayRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const glCleanupRef = useRef<(() => void) | null>(null);

  // Keep internal signal synced if parent updates controlled signalLevel prop
  useEffect(() => {
    setInternalSignal(signalLevel);
  }, [signalLevel]);

  const effectiveSignalLevel = onSignalLevelChange ? signalLevel : internalSignal;

  const handleSetSignalLevel = useCallback(
    (level: number) => {
      setInternalSignal(level);
      onSignalLevelChange?.(level);
    },
    [onSignalLevelChange],
  );

  // Auto-pause inline 3D rendering whenever any full-screen modal or lightbox is open over it
  useEffect(() => {
    if (fullscreen) {
      setModalPaused(false);
      return;
    }
    setModalPaused(isAnyModalOpen());
    return subscribeModalOpen(setModalPaused);
  }, [fullscreen]);

  // Pause continuous WebGL rendering automatically when scrolled out of viewport
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: '120px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Ensure clean WebGL renderer & listener disposal on unmount
  useEffect(() => {
    return () => {
      glCleanupRef.current?.();
      glCleanupRef.current = null;
    };
  }, []);

  const isControlled = controlledHotspot !== undefined;
  const activeHotspot = isControlled ? controlledHotspot : internalHotspot;

  const handleSelectHotspot = useCallback(
    (id: PcbHotspotId | null) => {
      if (!isControlled) {
        setInternalHotspot(id);
      }
      onSelectHotspot?.(id);
    },
    [isControlled, onSelectHotspot],
  );

  const handleFreeOrbit = useCallback(() => {
    handleSelectHotspot(null);
    setResetCounter((c) => c + 1);
  }, [handleSelectHotspot]);

  // Dismiss active callout cleanly when user starts dragging the 3D board
  const handleUserOrbitStart = useCallback(() => {
    if (activeHotspot !== null) {
      handleSelectHotspot(null);
    }
  }, [activeHotspot, handleSelectHotspot]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (mode !== 'hero' || reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    },
    [mode, reducedMotion],
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  }, []);

  const activeSpotMeta = useMemo(
    () => (activeHotspot ? PCB_HOTSPOTS.find((h) => h.id === activeHotspot) ?? null : null),
    [activeHotspot],
  );

  const frameRadius = seamless ? '' : 'rounded-2xl border border-white/[0.09]';
  const isStretchLayout = fullscreen || fillContainer || mode === 'hero';
  const canvasHeightClass = fullscreen
    ? 'min-h-[380px] flex-1'
    : fillContainer
      ? 'min-h-0 flex-1'
      : mode === 'hero'
        ? 'min-h-[260px] flex-1'
        : 'h-[340px] sm:h-[380px] lg:h-[370px] shrink-0';

  if (!webglReady || contextLost) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[#000000] ${
          isStretchLayout ? 'h-full' : 'h-[340px] sm:h-[380px] lg:h-[370px]'
        } ${frameRadius} ${className}`}
      >
        <PcbStaticFallback
          mode={mode}
          reason={
            contextLost
              ? 'WebGL context paused — displaying high-resolution PCB render'
              : 'WebGL unavailable — displaying high-resolution PCB render'
          }
        />
      </div>
    );
  }

  return (
    <div
      ref={stageContainerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative flex w-full flex-col overflow-hidden bg-[#09090B] ${
        isStretchLayout ? 'h-full' : ''
      } ${frameRadius} ${className}`}
    >
      {/* 3D WebGL Canvas Stage */}
      <div className={`relative w-full bg-[#09090B] ${canvasHeightClass}`}>
        {showLoadingOverlay && <PcbLoadingOverlay fading={sceneReady} />}
        {/* Projected 3D hotspot callout overlay (zero nested ReactDOM root, pixel-locked to anchorPos) */}
        {mode === 'interactive' && activeSpotMeta && (
          <div
            ref={calloutOverlayRef}
            className="pointer-events-none absolute top-0 left-0 z-30"
            style={{ opacity: 0, willChange: 'transform' }}
          >
            <div className="pointer-events-none flex -translate-x-1/2 -translate-y-full flex-col items-center">
              <div className="w-max max-w-[280px] rounded-lg border border-white/15 bg-[#09090B]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: activeSpotMeta.accentColor,
                      boxShadow: `0 0 8px ${activeSpotMeta.accentColor}`,
                    }}
                  />
                  <span className="font-display text-xs font-semibold tracking-[-0.01em] text-[#FAFAFA]">
                    {activeSpotMeta.label}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] leading-snug text-[#A1A1AA]">
                  {activeSpotMeta.shortSpec}
                </p>
              </div>

              {/* Clean vertical leader line pointing directly to the 3D component anchor */}
              <div
                className="h-7 w-px"
                style={{
                  background: `linear-gradient(to bottom, rgba(255,255,255,0.45), ${activeSpotMeta.accentColor}66)`,
                }}
              />
              <span
                className="h-2 w-2 rounded-full border border-white/80"
                style={{
                  backgroundColor: activeSpotMeta.accentColor,
                  boxShadow: `0 0 10px ${activeSpotMeta.accentColor}`,
                }}
              />
            </div>
          </div>
        )}
        <CanvasErrorBoundary
          fallback={
            <PcbStaticFallback
              mode={mode}
              reason="3D hardware viewer recovered via static studio PCB render"
            />
          }
        >
          <Suspense fallback={<PcbLoadingSkeleton />}>
            <div
              className={`h-full w-full ${
                mode === 'hero' ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              <Canvas
                frameloop={
                  isInView && !paused && !modalPaused
                    ? mode === 'hero'
                      ? 'always'
                      : 'demand'
                    : 'never'
                }
                shadows
                dpr={[1, 2]}
                camera={{
                  position: mode === 'hero' ? DEFAULT_HERO_CAM : DEFAULT_INTERACTIVE_CAM,
                  fov: mode === 'hero' ? 34 : 36,
                  near: 0.004,
                  far: 6,
                }}
                gl={{
                  antialias: false,
                  alpha: true,
                  powerPreference: 'high-performance',
                }}
                onCreated={({ gl }) => {
                  const canvas = gl.domElement;
                  const onLost = (ev: Event) => {
                    ev.preventDefault();
                    setContextLost(true);
                  };
                  const onRestored = () => setContextLost(false);
                  canvas.addEventListener('webglcontextlost', onLost, false);
                  canvas.addEventListener('webglcontextrestored', onRestored, false);

                  glCleanupRef.current = () => {
                    canvas.removeEventListener('webglcontextlost', onLost, false);
                    canvas.removeEventListener('webglcontextrestored', onRestored, false);
                  };
                }}
              >
                <StudioLightingRig />

                <PcbBoardModel
                  mode={mode}
                  signalLevel={effectiveSignalLevel}
                  reducedMotion={reducedMotion}
                  pointerRef={pointerRef}
                  activeSpotMeta={activeSpotMeta}
                  calloutOverlayRef={calloutOverlayRef}
                  onFirstFrame={handleFirstFrame}
                />

                {mode === 'interactive' && (
                  <IdlePulseScheduler
                    active={isInView && !paused && !modalPaused}
                    reducedMotion={reducedMotion}
                  />
                )}

                <CameraController
                  mode={mode}
                  activeHotspot={activeHotspot}
                  resetCounter={resetCounter}
                  reducedMotion={reducedMotion}
                  onUserOrbitStart={handleUserOrbitStart}
                />

                <PostProcessingRig />
              </Canvas>
            </div>
          </Suspense>
        </CanvasErrorBoundary>
      </div>

      {/* Single Ultra-Slim Footer Bar: Camera Presets + 5-LED Hardware Switcher */}
      {mode === 'interactive' && (
        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/[0.08] bg-[#09090B] ${
            fullscreen ? 'min-h-[52px] px-5 py-2.5' : 'min-h-[44px] px-4 py-2'
          }`}
        >
          {/* Left: Borderless Camera Preset Tabs */}
          <div
            role="group"
            aria-label="Inspect 3D PCB Components"
            className={`flex flex-wrap items-center ${
              fullscreen ? 'gap-x-5 gap-y-1.5' : 'gap-x-3.5 gap-y-1.5'
            }`}
          >
            <button
              type="button"
              onClick={handleFreeOrbit}
              aria-pressed={activeHotspot === null}
              className={`cursor-pointer bg-transparent font-mono whitespace-nowrap transition-colors ${
                fullscreen
                  ? 'pb-1 text-[13px] tracking-[0.02em]'
                  : 'pb-0.5 text-xs'
              } ${
                activeHotspot === null
                  ? fullscreen
                    ? 'border-b-2 border-[#4ADE80] font-semibold text-[#4ADE80]'
                    : 'border-b border-[#4ADE80] font-medium text-[#4ADE80]'
                  : fullscreen
                    ? 'border-b-2 border-transparent text-zinc-300 hover:text-[#F4F1EA]'
                    : 'border-b border-transparent text-zinc-400 hover:text-[#F4F1EA]'
              }`}
            >
              Free Orbit
            </button>

            {(
              [
                { id: 'rf-stage', label: 'Ferrite 3-Wire' },
                { id: 'audio-c15', label: 'LM386 + C15' },
                { id: 'protection-diodes', label: 'D1/D3/D4' },
                { id: 'blue-ref-r11', label: 'Blue D5 + R11' },
                { id: 'led-ladder', label: '4-LED Meter' },
              ] as const
            ).map((tab) => {
              const isSelected = activeHotspot === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectHotspot(isSelected ? null : tab.id)}
                  aria-pressed={isSelected}
                  className={`cursor-pointer bg-transparent font-mono whitespace-nowrap transition-colors ${
                    fullscreen
                      ? 'pb-1 text-[13px] tracking-[0.02em]'
                      : 'pb-0.5 text-xs'
                  } ${
                    isSelected
                      ? fullscreen
                        ? 'border-b-2 border-[#4ADE80] font-semibold text-[#4ADE80]'
                        : 'border-b border-[#4ADE80] font-medium text-[#4ADE80]'
                      : fullscreen
                        ? 'border-b-2 border-transparent text-zinc-300 hover:text-[#F4F1EA]'
                        : 'border-b border-transparent text-zinc-400 hover:text-[#F4F1EA]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Right: Pure 5-LED Hardware Switcher */}
          <div
            role="group"
            aria-label="Live Signal LED Test from level 0 to 4"
            className="flex shrink-0 items-center gap-2.5"
          >
            <span
              className={`font-mono uppercase tracking-[0.1em] ${
                fullscreen ? 'text-xs text-zinc-300' : 'text-[11px] text-zinc-400'
              }`}
            >
              LEDs
            </span>
            <div className="flex items-center gap-2">
              {SIGNAL_STEPS.map((step) => {
                const isSelected = effectiveSignalLevel === step.level;
                const isLit = effectiveSignalLevel >= step.level;
                return (
                  <button
                    key={step.level}
                    type="button"
                    onClick={() => handleSetSignalLevel(step.level)}
                    aria-pressed={isSelected}
                    aria-label={`Set signal level ${step.level} (${step.label})`}
                    title={`Level ${step.level} · ${step.label}`}
                    className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-transparent transition-transform hover:scale-125 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/40"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full transition-all duration-150"
                      style={{
                        backgroundColor: step.color,
                        opacity: isLit ? 1 : 0.22,
                        boxShadow: isLit ? `0 0 8px ${step.color}` : 'none',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FinalPcbScene;
