// node pack.mjs <web folder of export.py>: writes public/media/district/*.glb (quantised, meshopt) and copies the pictures.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { Document, NodeIO } from "@gltf-transform/core"; import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions"; import { quantize, reorder, weld } from "@gltf-transform/functions"; import { MeshoptEncoder } from "meshoptimizer";
const SRC = process.argv[2] ?? "/tmp/bl/out/web", OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../public/media/district"); fs.mkdirSync(OUT, { recursive: true });
const parts = JSON.parse(fs.readFileSync(path.join(SRC, "parts.json"))), bin = fs.readFileSync(path.join(SRC, "geometry.bin")), T = { uint32: Uint32Array, float32: Float32Array, uint8: Uint8Array, int8: Int8Array };
const arr = ([o, n, t]) => { const b = bin.subarray(o, o + n * T[t].BYTES_PER_ELEMENT); return new T[t](b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
await MeshoptEncoder.ready;
async function write(name, list) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(name), acc = (a, type, norm = false) => doc.createAccessor().setArray(a).setType(type).setNormalized(norm).setBuffer(buf);
  for (const p of list) {
    const prim = doc.createPrimitive().setIndices(acc(arr(p.index), "SCALAR")).setAttribute("POSITION", acc(arr(p.position), "VEC3"));
    if (p.normal) prim.setAttribute("NORMAL", acc(arr(p.normal), "VEC3", true));
    if (p.uv) prim.setAttribute("TEXCOORD_0", acc(arr(p.uv), "VEC2"));
    if (p.day) prim.setAttribute("COLOR_0", acc(arr(p.day), "VEC4", true)); if (p.sky) prim.setAttribute("COLOR_2", acc(arr(p.sky), "VEC4", true)); if (p.night) prim.setAttribute("COLOR_1", acc(arr(p.night), "VEC4", true));
    scene.addChild(doc.createNode(`${p.node}|${p.kind}`).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 16, quantizeTexcoord: 16, quantizeColor: 8, quantizationVolume: "mesh" })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const f = path.join(OUT, `${name}.glb`); await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ "meshopt.encoder": MeshoptEncoder }).write(f, doc); console.log(name, (fs.statSync(f).size / 1024).toFixed(0), "kB");
}
await write("district", parts.filter((p) => !p.node.startsWith("prop:"))); await write("props", parts.filter((p) => p.node.startsWith("prop:")));
for (const f of fs.readdirSync(SRC)) if (/\.webp$|district\.json$/.test(f)) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
