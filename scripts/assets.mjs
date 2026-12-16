import { cp, mkdir } from "node:fs/promises";
import sharp from "sharp";

const libs = "node_modules/three/examples/jsm/libs/";
await Promise.all([
  cp(libs + "draco/gltf", "public/draco", { recursive: true }),
  cp(libs + "basis", "public/basis", { recursive: true }),
  cp("node_modules/detect-gpu/dist/benchmarks", "public/benchmarks", { recursive: true }),
  mkdir("public/posters", { recursive: true })
]);
await sharp("blender/hero/wide.png").webp({quality: 89}).toFile("public/posters/hero.webp");
