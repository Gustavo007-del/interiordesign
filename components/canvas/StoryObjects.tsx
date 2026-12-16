import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Box3,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Vector3,
} from "three";
import { useExperience } from "@/lib/store/experience";
import { materials } from "@/lib/content";
import { releaseRoom, type RoomLoader } from "./room";

const route = new CatmullRomCurve3([
  new Vector3(-7.65, 1.49, 3.48),
  new Vector3(-5.45, 1.42, 2.88),
  new Vector3(-2.2, 1.32, 2.97),
  new Vector3(0, 1.47, 3.55),
  new Vector3(2.24, 1.51, 3.18),
  new Vector3(4.41, 1.61, 3.32),
  new Vector3(6.23, 1.36, 2.56),
]);
const focus = new CatmullRomCurve3([
  new Vector3(-5.75, 1.18, -1),
  new Vector3(-5.42, 1.2, -1),
  new Vector3(-0.41, 1.13, -0.1),
  new Vector3(0.2, 1.11, -1),
  new Vector3(3.32, 1.3, 0),
  new Vector3(6, 1.24, -1),
  new Vector3(6.53, 1.14, -0.87),
]);
const charcoal = new Color("#221d17");
const floor = new Color("#d2c4ad");
const daylight = new Color("#fff2d5");
const sunset = new Color("#ffa35c");
const scratch = new Vector3();
const progress = (n: number) => MathUtils.smoothstep(n, 0, 1);

function centerSamples(model: Object3D) {
  const holder = new Group();
  for (const sample of [...model.children]) {
    const pivot = new Group();
    pivot.name = sample.name;
    pivot.add(sample);
    const center = new Box3().setFromObject(sample).getCenter(new Vector3());
    sample.position.sub(center);
    holder.add(pivot);
  }
  return holder;
}

export function StoryObjects({ lounge, loader }: { lounge: Object3D; loader: RoomLoader }) {
  const shadowSize = useExperience((s) => (s.quality === "lite" ? 1024 : 2048));
  const gl = useThree((s) => s.gl);
  const [models, setModels] = useState<Record<string, Object3D>>({});
  const light = useRef<DirectionalLight>(null);
  const previous = useRef("");
  const lastAssembly = useRef(-1);
  const look = useMemo(() => new Vector3(), []);
  useEffect(() => {
    let active = true;
    const cache = new Map<string, Awaited<ReturnType<RoomLoader["load"]>>>();
    const requested = new Set<string>();
    async function ensure(key: "lab" | "office") {
      if (requested.has(key)) return;
      requested.add(key);
      try {
        const data = await loader.load(key);
        if (!active) {
          releaseRoom(data);
          return;
        }
        if (key === "lab") data.model = centerSamples(data.model) as typeof data.model;
        cache.set(key, data);
        setModels((m) => ({ ...m, [key]: data.model }));
      } catch (error) {
        console.error("Using still for " + key, error);
      }
    }
    // Start streaming the next room during the preceding chapter.
    const prepare = () => {
      const { live, scene } = useExperience.getState();
      if (!live) return;
      if (scene === "hero" || scene === "lab") void ensure("lab");
      if (scene !== "hero") void ensure("office");
    };
    prepare();
    const unsubscribe = useExperience.subscribe((state, last) => {
      if (state.scene !== last.scene || state.live !== last.live) prepare();
    });
    return () => {
      active = false;
      unsubscribe();
      cache.forEach(releaseRoom);
    };
  }, [loader]);
  useFrame(({ camera, scene, size, clock }, dt) => {
    const state = useExperience.getState();
    const { scene: key, chapter: t, pointer, sample, turn } = state;
    const portrait = size.width <= 680;
    const aspect = size.width / size.height;
    const office = models.office;
    const lab = models.lab;
    const plan = key === "maquette";
    const next = key === "hero" ? lounge : key === "lab" ? lab : office;
    lounge.visible = next === lounge;
    if (lab) lab.visible = next === lab;
    if (office) office.visible = next === office;
    const loaded = next ? key : "";
    if (state.loaded !== loaded) useExperience.setState({ loaded });
    if (!next || !light.current || !(camera instanceof PerspectiveCamera)) return;
    if (previous.current !== key) {
      gl.shadowMap.needsUpdate = true;
      previous.current = key;
    }
    const sun = light.current;
    sun.intensity = 1.6;
    sun.color.copy(daylight);
    gl.toneMappingExposure = 1.12;
    scene.environmentIntensity = key === "office" ? 0.66 - 0.17 * t : 0.38;
    scene.environmentRotation.y = 0;
    // Shift the projection rather than looking away from the subject. This
    // keeps samples centred within their drag target on narrow displays.
    if (key === "lab" || plan) {
      const dx = portrait ? 0 : plan ? -0.19 : -0.21;
      const dy = portrait ? (plan ? 0.235 : 0.275) : 0;
      camera.setViewOffset(
        size.width,
        size.height,
        size.width * dx,
        size.height * dy,
        size.width,
        size.height,
      );
    } else if (camera.view?.enabled) camera.clearViewOffset();
    if (key === "hero") {
      camera.position.set(
        (portrait ? -0.6 : -1.94) + t * 0.92,
        1.39 - 0.22 * t,
        (portrait ? 4.95 : 3.52) - 0.8 * t,
      );
      look.set(portrait ? -0.32 : 0.1, 1.15, -1.21);
    } else if (key === "lab" && lab) {
      scene.background = charcoal;
      scene.environmentRotation.y = sample * 0.78 + turn * 0.24;
      const distance = portrait ? Math.max(1.12, 0.63 / aspect) : Math.max(1, 0.99 / aspect);
      camera.position.set(0, 0.29 * distance, distance);
      look.set(0, 0, 0);
      for (const part of lab.children) {
        part.visible = part.name.includes(materials[sample][0]);
        if (!part.visible) continue;
        part.rotation.x = 0.84 + 0.09 * Math.sin(clock.elapsedTime * 0.72);
        part.rotation.y = MathUtils.damp(
          part.rotation.y,
          turn + 0.26 * Math.sin(clock.elapsedTime * 0.6),
          6,
          dt,
        );
        part.position.y = 0.02 * Math.sin(clock.elapsedTime);
        part.scale.setScalar(portrait ? 0.93 : 1.28);
      }
    } else if (office) {
      if (plan) {
        scene.background = floor;
        const distance = Math.max(17, (portrait ? 23 : 38) / aspect + 2);
        look.set(0, 1, 0);
        camera.position
          .set(0.18 + 0.25 * t, 0.93, 1)
          .setLength(distance)
          .add(look);
        if (lastAssembly.current !== t) gl.shadowMap.needsUpdate = true;
        lastAssembly.current = t;
      } else {
        route.getPointAt(t, camera.position);
        focus.getPointAt(t, look);
        sun.intensity = 2.65 - 1.6 * t;
        sun.color.lerp(sunset, t);
        gl.toneMappingExposure = 1.25 - 0.13 * t;
      }
      office.children.forEach((obj) => {
        obj.visible = !plan || !obj.name.startsWith("Roof");
        obj.scale.y =
          plan && obj.name.startsWith("Design") ? Math.max(0.001, progress((t - 0.13) * 5)) : 1;
        if (obj.name.startsWith("Craft")) {
          obj.visible = !plan || t > 0.39;
          obj.position.y = plan ? 2.8 * (1 - progress((t - 0.39) * 6)) : 0;
        }
        if (obj.name.startsWith("Deliver") && obj instanceof Mesh) {
          obj.visible = !plan || t > 0.68;
          obj.material.emissiveIntensity = plan ? progress((t - 0.68) * 5) * 2 : 0.3 + t * 2;
        }
      });
    }
    scratch.set(pointer.x * 0.065, pointer.y * 0.038, 0);
    camera.position.add(scratch);
    camera.lookAt(look);
  }, -1);
  return (
    <>
      {Object.entries(models).map(([key, model]) => (
        <primitive key={key} object={model} dispose={null} />
      ))}
      <directionalLight
        key={shadowSize}
        ref={light}
        position={[4.2, 3.9, 1.6]}
        color="#ffe0b3"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-normalBias={0.016}
        shadow-bias={-0.0003}
        shadow-radius={5}
      />
    </>
  );
}
