import {
  EquirectangularReflectionMapping,
  FileLoader,
  LinearFilter,
  Mesh,
  Object3D,
  FrontSide,
  DoubleSide,
  Texture,
  TextureLoader,
  WebGLRenderer,
  MeshPhysicalMaterial,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bindArchitecture, type Atlas } from "@/lib/shaders/architecture";
import type { SceneName } from "@/lib/store/experience";

type Manifest = { materialSlots: { name: string; linearTint?: number[] }[] };

// Keep the animated props separate. Static sets share one draw per material,
// with the original component names retained for pick/inspection tooling.
function batchFixtures(model: Object3D) {
  const buckets = new Map<string, Mesh[]>();
  model.traverse((ob) => {
    if (!(ob instanceof Mesh)) return;
    const group = ob.name.match(
      /^(Plant|Parquet|Gallery|Shelf|Artwork|Window|Console|Curtain|Sofa|Table|Chair)_/,
    )?.[1];
    if (!group) return;
    const key = group + "_" + ob.material.uuid;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(ob);
  });
  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;
    const first = meshes[0];
    const geometry = mergeGeometries(
      meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)),
    );
    const batch = new Mesh(geometry, first.material);
    batch.name = meshes.find((mesh) => mesh.name === "Sofa_Main")?.name ?? first.name + "_Batch";
    batch.userData.parts = meshes.map((mesh) => mesh.name);
    batch.receiveShadow = first.receiveShadow;
    batch.castShadow = first.castShadow;
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    model.add(batch);
  }
}

// One renderer owns the decoders and environment, including while multiple
// chapters are loading during a long anchor jump.
export function createRoomLoader(renderer: WebGLRenderer) {
  const draco = new DRACOLoader().setDecoderPath("/draco/").setWorkerLimit(2);
  const basis = new KTX2Loader().setTranscoderPath("/basis/").setWorkerLimit(2).detectSupport(renderer);
  const loader = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(basis);
  const environment = new HDRLoader().loadAsync("/textures/lebombo.hdr").then((hdr) => {
    hdr.mapping = EquirectangularReflectionMapping;
    return hdr;
  });
  const pending = new Set<Promise<unknown>>();
  return {
    load(room: SceneName) {
      const task = loadRoom(loader, room, environment);
      pending.add(task);
      const done = () => pending.delete(task);
      task.then(done, done);
      return task;
    },
    async dispose() {
      await Promise.allSettled(pending);
      draco.dispose();
      basis.dispose();
      environment.then(
        (hdr) => hdr.dispose(),
        () => {},
      );
    },
  };
}

export type RoomLoader = ReturnType<typeof createRoomLoader>;
async function loadRoom(loader: GLTFLoader, room: SceneName, environment: Promise<Texture>) {
  const path = "/models/" + room;
  const baked = room === "hero" || room === "kitchen" || room === "bedroom";
  const [model, atlas, metadata, hdr, manifest] = await Promise.all([
    loader.loadAsync(path + ".glb"),
    baked ? new TextureLoader().loadAsync(path + ".ao.png") : new Texture(),
    baked ? new FileLoader().setResponseType("json").loadAsync(path + ".ao.json") : null,
    environment,
    new FileLoader().setResponseType("json").loadAsync(path + ".manifest.json"),
  ]);
  atlas.minFilter = LinearFilter;
  if (metadata) bindArchitecture(model.scene, metadata as unknown as Atlas, atlas);
  const slots = (manifest as unknown as Manifest).materialSlots;
  model.scene.traverse((ob) => {
    if (!(ob instanceof Mesh)) return;
    const tint = slots.find((slot) => slot.name === ob.material.name)?.linearTint;
    if (tint) ob.material.color.fromArray(tint);
    if (room === "lab" && ob.name.startsWith("Sample_Glass")) {
      const original = ob.material;
      const glass = new MeshPhysicalMaterial({
        name: "Glass | green edge",
        color: 0xd6efe6,
        transmission: 0.91,
        ior: 1.52,
        thickness: 0.042,
        roughness: 0.095,
        roughnessMap: original.roughnessMap,
        normalMap: original.normalMap,
        side: DoubleSide,
      });
      glass.normalScale.setScalar(0.035);
      ob.material = glass;
      original.dispose();
    }
    // The curtains are single sheets and share their linen with the artwork.
    ob.material.side = /^(Linen|Glass)/.test(ob.material.name) ? DoubleSide : FrontSide;
    ob.receiveShadow = true;
    ob.castShadow = !/^(Roof|Wall|Ceiling|Floor|Parquet|Window|Curtain|Cove|Lamp_Floor_Emissive)/.test(
      ob.name,
    );
  });
  if (room === "hero") batchFixtures(model.scene);
  return { model: model.scene, hdr, atlas };
}

export function releaseRoom(room: { model: Object3D; hdr: Texture; atlas: Texture }) {
  const resources = new Set<{ dispose(): void }>([room.atlas]);
  room.model.traverse((ob) => {
    if (!(ob instanceof Mesh)) return;
    resources.add(ob.geometry);
    for (const material of [ob.material].flat()) {
      resources.add(material);
      for (const value of Object.values(material)) if (value instanceof Texture) resources.add(value);
    }
  });
  resources.forEach((item) => item.dispose());
}
