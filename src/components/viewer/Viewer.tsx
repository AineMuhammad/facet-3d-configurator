"use client";

import {
  AdaptiveDpr,
  CameraControls,
  ContactShadows,
  Environment,
  Html,
  PerformanceMonitor,
  useGLTF,
  useProgress,
} from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { NeutralToneMapping, type Object3D, Vector3 } from "three";
import { USDZExporter } from "three/examples/jsm/exporters/USDZExporter.js";
import type { Appearance } from "@/lib/config/appearance";
import { getEnvironmentPreset } from "@/lib/config/environments";
import type { CameraPreset, Hotspot, ProductConfig } from "@/lib/config/schema";
import { type ModelInfo, ProductModel } from "./ProductModel";

export interface CameraView {
  position: [number, number, number];
  target: [number, number, number];
}

export interface ViewerHandle {
  setCameraPreset(id: string): boolean;
  getCameraView(): CameraView | null;
  captureScreenshot(): Promise<Blob>;
  exportUsdz(): Promise<Blob>;
  getModelRoot(): Object3D | null;
}

export interface ViewerProps {
  config: ProductConfig;
  appearance: Appearance;
  environmentId: string;
  background: boolean;
  showHotspots: boolean;
  handleRef: RefObject<ViewerHandle | null>;
  highlight?: string[];
  onModelLoaded?: (info: ModelInfo) => void;
  onPick?: (point: [number, number, number], objectName: string) => void;
}

export function clearModelCache(url: string) {
  useGLTF.clear(url);
}

function LoadingOverlay({ loaded }: { loaded: boolean }) {
  const { progress, active } = useProgress();
  if (loaded && !active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-live="polite">
      <div className="glass flex w-48 flex-col gap-2.5 rounded-2xl px-4 py-3 text-xs font-medium text-muted">
        <span className="flex justify-between">
          <span>Loading model</span>
          <span className="tabular-nums text-foreground">{Math.round(progress)}%</span>
        </span>
        <span className="h-1 overflow-hidden rounded-full bg-black/5" aria-hidden>
          <span className="block h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.max(4, progress)}%` }} />
        </span>
      </div>
    </div>
  );
}

const round = (v: Vector3) => [v.x, v.y, v.z].map((n) => Math.round(n * 1000) / 1000) as [number, number, number];

function Bridge({
  handleRef,
  controlsRef,
  modelRef,
  presets,
  placement,
}: {
  handleRef: RefObject<ViewerHandle | null>;
  controlsRef: RefObject<CameraControls | null>;
  modelRef: RefObject<Object3D | null>;
  presets: CameraPreset[];
  placement: "floor" | "wall";
}) {
  const { gl, scene, camera } = useThree();

  // Runs inside the canvas reconciler, so the controls ref is already attached.
  const initial = presets[0];
  useEffect(() => {
    void controlsRef.current?.setLookAt(...initial.position, ...initial.target, false);
  }, [controlsRef, initial]);

  useImperativeHandle(handleRef, () => ({
    setCameraPreset(id) {
      const preset = presets.find((p) => p.id === id);
      if (!preset || !controlsRef.current) return false;
      void controlsRef.current.setLookAt(...preset.position, ...preset.target, true);
      return true;
    },
    getCameraView() {
      const controls = controlsRef.current;
      if (!controls) return null;
      return {
        position: round(controls.getPosition(new Vector3())),
        target: round(controls.getTarget(new Vector3())),
      };
    },
    captureScreenshot() {
      // Render synchronously so the drawing buffer is populated without preserveDrawingBuffer.
      gl.render(scene, camera);
      return new Promise((resolve, reject) =>
        gl.domElement.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Screenshot failed"))), "image/png"),
      );
    },
    async exportUsdz() {
      if (!modelRef.current) throw new Error("Model is not loaded yet");
      const buffer = await new USDZExporter().parseAsync(modelRef.current, {
        quickLookCompatible: true,
        ar: {
          anchoring: { type: "plane" },
          planeAnchoring: { alignment: placement === "wall" ? "vertical" : "horizontal" },
        },
      });
      return new Blob([buffer as BlobPart], { type: "model/vnd.usdz+zip" });
    },
    getModelRoot() {
      return modelRef.current;
    },
  }));
  return null;
}

function HotspotMarker({
  hotspot,
  index,
  open,
  onToggle,
}: {
  hotspot: Hotspot;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <Html position={hotspot.position} center zIndexRange={[30, 10]}>
      <div className="relative">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-label={`${hotspot.label}${open ? "" : " (show details)"}`}
          className="relative grid size-7 place-items-center rounded-full bg-accent text-[0.6875rem] font-semibold text-accent-foreground shadow-[0_0_0_3px_rgb(255_255_255/0.85),0_4px_12px_-2px_rgb(13_13_18/0.35)] transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {index + 1}
        </button>
        {open && (
          <div
            role="note"
            className="glass absolute left-1/2 top-10 w-56 -translate-x-1/2 rounded-xl p-3.5 text-left text-sm text-foreground"
          >
            <p className="font-semibold">{hotspot.label}</p>
            {hotspot.description && <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{hotspot.description}</p>}
          </div>
        )}
      </div>
    </Html>
  );
}

export default function Viewer({
  config,
  appearance,
  environmentId,
  background,
  showHotspots,
  handleRef,
  highlight,
  onModelLoaded,
  onPick,
}: ViewerProps) {
  const controlsRef = useRef<CameraControls>(null);
  const modelRef = useRef<Object3D | null>(null);
  const [maxDpr, setMaxDpr] = useState(2);
  const [radius, setRadius] = useState(1);
  const [openHotspot, setOpenHotspot] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const environment = getEnvironmentPreset(environmentId);
  const initial = config.cameraPresets[0];

  const handleLoaded = useCallback(
    (info: ModelInfo) => {
      modelRef.current = info.root;
      setRadius(info.bounds.radius || 1);
      setLoaded(true);
      onModelLoaded?.(info);
    },
    [onModelLoaded],
  );

  const toggleHotspot = (hotspot: Hotspot) => {
    const next = openHotspot === hotspot.id ? null : hotspot.id;
    setOpenHotspot(next);
    if (next && hotspot.cameraPresetId) handleRef.current?.setCameraPreset(hotspot.cameraPresetId);
  };

  return (
    <>
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      performance={{ min: 0.6 }}
      gl={{ antialias: true, toneMapping: NeutralToneMapping, alpha: true }}
      camera={{ position: initial.position, fov: 35, near: 0.01, far: 200 }}
      aria-label={`Interactive 3D view of ${config.name}`}
      role="img"
    >
      <PerformanceMonitor onIncline={() => setMaxDpr(2)} onDecline={() => setMaxDpr(1)} flipflops={3} onFallback={() => setMaxDpr(1)} />
      <AdaptiveDpr />
      <Suspense fallback={null}>
        <Environment
          files={environment.file}
          background={background}
          backgroundBlurriness={0.35}
          environmentIntensity={environment.intensity}
        />
      </Suspense>
      <Suspense fallback={null}>
        <ProductModel
          url={config.model.url}
          scale={config.model.scale}
          position={config.model.position}
          appearance={appearance}
          highlight={highlight}
          onLoaded={handleLoaded}
          onPick={onPick}
        />
        <ContactShadows position={[0, 0, 0]} scale={radius * 4} opacity={0.45} blur={2.4} far={radius * 2} resolution={512} />
        {showHotspots &&
          config.hotspots.map((h, i) => (
            <HotspotMarker key={h.id} hotspot={h} index={i} open={openHotspot === h.id} onToggle={() => toggleHotspot(h)} />
          ))}
      </Suspense>
      <CameraControls
        ref={controlsRef}
        makeDefault
        regress
        minDistance={radius * 0.4}
        maxDistance={radius * 8}
        maxPolarAngle={Math.PI * 0.55}
        smoothTime={0.35}
      />
      <Bridge
        handleRef={handleRef}
        controlsRef={controlsRef}
        modelRef={modelRef}
        presets={config.cameraPresets}
        placement={config.ar.placement}
      />
    </Canvas>
    <LoadingOverlay loaded={loaded} />
    </>
  );
}
