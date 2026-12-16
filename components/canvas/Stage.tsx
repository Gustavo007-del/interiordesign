"use client";

import { Suspense, use, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import { getGPUTier } from "detect-gpu";
import { ACESFilmicToneMapping, Mesh, PCFShadowMap, SRGBColorSpace } from "three";
import { gsap } from "@/lib/gsap";
import { useExperience } from "@/lib/store/experience";
import { createRoomLoader, releaseRoom, type RoomLoader } from "./room";
import { StoryObjects } from "./StoryObjects";

function LoadMeter() {
  const progress = useProgress((s) => s.progress);
  useEffect(() => {
    useExperience.setState((s) => ({
      progress: Math.max(s.progress, Math.min(99, Math.floor(progress))),
    }));
  }, [progress]);
  return null;
}

type Assets = ReturnType<RoomLoader["load"]>;

function Room({ assets, loader }: { assets: Assets; loader: RoomLoader }) {
  const { model, hdr } = use(assets);
  const lamp = useExperience((s) => s.lamp);
  const quality = useExperience((s) => s.quality);
  const high = quality === "high";
  const ready = useRef(false);
  const scene = useThree((s) => s.scene);
  const renderer = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);

  useLayoutEffect(() => {
    scene.environment = hdr;
    scene.environmentIntensity = 0.34;
    scene.background = hdr;
    scene.backgroundBlurriness = 0.48;
    scene.backgroundIntensity = 0.8;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    return () => {
      scene.environment = null;
      scene.background = null;
    };
  }, [scene, hdr, renderer]);

  useLayoutEffect(() => {
    const shade = model.getObjectByName("Lamp_Floor_Emissive");
    if (shade instanceof Mesh) {
      const separate = shade.material.clone();
      const original = shade.material;
      separate.emissiveIntensity = lamp ? 1.5 : 0;
      shade.material = separate;
      return () => {
        shade.material = original;
        separate.dispose();
      };
    }
  }, [model, lamp]);

  useLayoutEffect(() => {
    const cap = high ? (size.width < 820 ? 1.5 : 1.75) : 1;
    setDpr(Math.min(window.devicePixelRatio, cap));
    renderer.shadowMap.needsUpdate = true;
    renderer.domElement.dataset.quality = quality;
  }, [high, size.width, setDpr, renderer, quality]);

  useFrame(({ camera, gl, scene }) => {
    const key = useExperience.getState().scene;
    if (key === "hero" || key === "office") scene.background = hdr;
    gl.render(scene, camera);
    if (!ready.current) {
      ready.current = true;
      useExperience.setState({ phase: "ready", progress: 100 });
    }
  }, 1);

  return (
    <>
      <primitive object={model} dispose={null} />
      <hemisphereLight args={["#fae5cd", "#a07d62", 0.46]} />
      <StoryObjects lounge={model} loader={loader} />
      <pointLight
        position={[2.65, 1.23, -1.81]}
        color="#ffae66"
        intensity={lamp ? 3 : 0}
        distance={3.5}
      />
      <pointLight position={[0, 2.82, -2.65]} color="#ffcd8d" intensity={0.72} distance={3.6} />
      <PerformanceMonitor
        iterations={6}
        bounds={() => [48, 57]}
        onDecline={() => useExperience.setState({ quality: "lite" })}
      />
    </>
  );
}

function Renderer() {
  const gl = useThree((s) => s.gl);
  const advance = useThree((s) => s.advance);
  const [room, setRoom] = useState<{ assets: Assets; loader: RoomLoader } | null>(null);
  useEffect(() => {
    let active = true;
    let request: Assets | undefined;
    let loader: RoomLoader | undefined;
    const fallback = () => useExperience.setState({ phase: "poster" });
    gl.domElement.addEventListener("webglcontextlost", fallback);
    // Defer allocation through React's development mount/cleanup cycle.
    queueMicrotask(() => {
      if (!active) return;
      loader = createRoomLoader(gl);
      request = loader.load("hero");
      setRoom({ assets: request, loader });
      const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
      getGPUTier({ glContext: gl.getContext(), benchmarksURL: "/benchmarks" })
        .then(({ tier }) => {
          if (!active) return;
          const high = tier >= 2 && navigator.hardwareConcurrency > 4 && (memory ?? 8) > 4;
          useExperience.setState({ quality: high ? "high" : "lite" });
        })
        .catch(() => {
          /* Retain lite settings if capability detection fails. */
        });
    });
    const tick = (seconds: number) => {
      const state = useExperience.getState();
      if (document.hidden || (!state.live && state.phase === "ready")) return;
      try {
        advance(seconds, false);
      } catch (error) {
        console.error(error);
        fallback();
      }
    };
    gsap.ticker.add(tick);
    return () => {
      active = false;
      gsap.ticker.remove(tick);
      gl.domElement.removeEventListener("webglcontextlost", fallback);
      request?.then(releaseRoom, () => {});
      void loader?.dispose();
    };
  }, [gl, advance]);
  return <Suspense fallback={null}>{room && <Room {...room} />}</Suspense>;
}

export default function Stage() {
  return (
    <>
      <LoadMeter />
      <Canvas
        frameloop="never"
        shadows={{ type: PCFShadowMap, enabled: true }}
        dpr={1}
        camera={{ position: [-1.94, 1.39, 3.52], fov: 50, near: 0.05, far: 160 }}
        gl={{
          antialias: false,
          alpha: false,
          toneMapping: ACESFilmicToneMapping,
          outputColorSpace: SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.12;
        }}
      >
        <Renderer />
      </Canvas>
    </>
  );
}
