import {
  BufferAttribute, Mesh, MeshStandardMaterial, Object3D, Texture, Vector3, Matrix3,
} from "three";

type Plane = {
  blenderWorldMin: number[];
  blenderWorldMax: number[];
  normalAxis: number;
  normalSign: number;
  projectionAxes: number[];
  uvRect: number[];
};
export type Atlas = { size: number[]; surfaces: Record<string, Plane> };

// The atlas stores only inward-facing planes. The third component masks bevels
// and reverse faces. Preserve the embedded small-scale material occlusion.
export function bindArchitecture(room: Object3D, atlas: Atlas, map: Texture) {
  map.generateMipmaps = false;
  const clones = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  const position = new Vector3();
  const normal = new Vector3();
  room.updateMatrixWorld(true);
  for (const [name, plane] of Object.entries(atlas.surfaces)) {
    const mesh = room.getObjectByName(name.replaceAll(".", ""));
    if (!(mesh instanceof Mesh) || !(mesh.material instanceof MeshStandardMaterial)) {
      throw new Error("AO surface missing: " + name);
    }
    const { position: points, normal: normals } = mesh.geometry.attributes;
    const uv = new BufferAttribute(new Float32Array(points.count * 3), 3);
    const matrix = new Matrix3().getNormalMatrix(mesh.matrixWorld);
    const { blenderWorldMin: min, blenderWorldMax: max, projectionAxes, uvRect } = plane;
    function project(channel: number) {
      const axis = projectionAxes[channel];
      const t = (position.getComponent(axis) - min[axis]) / (max[axis] - min[axis]);
      const inset = 0.5 / atlas.size[channel];
      return uvRect[channel] + inset + t * (uvRect[channel + 2] - uvRect[channel] - 2 * inset);
    }
    for (let i = 0; i < points.count; i++) {
      position.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld);
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(matrix);
      // glTF Y-up to the Blender Z-up coordinates used during the bake.
      position.set(position.x, -position.z, position.y);
      normal.set(normal.x, -normal.z, normal.y);
      const facing = normal.getComponent(plane.normalAxis) * plane.normalSign;
      uv.setXYZ(i, project(0), project(1), facing > 0.98 ? 1 : 0);
    }
    mesh.geometry.setAttribute("architectureUV", uv);
    const original = mesh.material;
    let material = clones.get(original);
    if (!material) {
      material = original.clone();
      material.onBeforeCompile = shader => {
        shader.uniforms.architectureAO = { value: map };
        shader.vertexShader = "attribute vec3 architectureUV; varying vec3 vArchitecture;\n" +
          shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvArchitecture = architectureUV;");
        shader.fragmentShader = "uniform sampler2D architectureAO; varying vec3 vArchitecture;\n" +
          shader.fragmentShader.replace("#include <aomap_fragment>", `
            #include <aomap_fragment>
            float roomAO = texture2D(architectureAO, vArchitecture.xy).r;
            reflectedLight.indirectDiffuse *= mix(1.0, roomAO, vArchitecture.z);
          `);
      };
      clones.set(original, material);
    }
    mesh.material = material;
  }
}
