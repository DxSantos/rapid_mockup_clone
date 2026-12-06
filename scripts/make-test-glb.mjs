// Gera um GLB próprio mínimo (glTF 2.0, um triângulo) sem dependências/DOM.
import { promises as fs } from "node:fs";

function chunk4(buf) {
  const pad = (4 - (buf.length % 4)) % 4;
  return Buffer.concat([buf, Buffer.alloc(pad, 0)]);
}

const positions = new Float32Array([
  0.0, 1.0, 0.0,   // topo
  -1.0, -1.0, 0.0, // baixo-esquerda
  1.0, -1.0, 0.0,  // baixo-direita
]);
const bin = Buffer.from(positions.buffer);

const min = [-1, -1, 0];
const max = [1, 1, 0];

const json = Buffer.from(
  JSON.stringify({
    asset: { version: "2.0", generator: "DL Mockups test" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: "DL_TestTriangle" }],
    meshes: [{ name: "DL_TestTriangle", primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min, max }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: bin.length, target: 34962 }],
    buffers: [{ byteLength: bin.length }],
  }),
  "utf8",
);

const jsonPadded = chunk4(json);
const binPadded = chunk4(bin);

const total = 12 + 8 + jsonPadded.length + 8 + binPadded.length;
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); // glTF
header.writeUInt32LE(2, 4); // version
header.writeUInt32LE(total, 8);

const jsonHeader = Buffer.alloc(8);
jsonHeader.writeUInt32LE(jsonPadded.length, 0);
jsonHeader.writeUInt32LE(0x4e4f534a, 4); // JSON

const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(binPadded.length, 0);
binHeader.writeUInt32LE(0x004e4942, 4); // BIN

const glb = Buffer.concat([header, jsonHeader, jsonPadded, binHeader, binPadded]);

await fs.mkdir("public", { recursive: true });
await fs.writeFile("public/dl-test-triangle.glb", glb);
console.log("OK public/dl-test-triangle.glb", glb.length, "bytes");
