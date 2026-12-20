// Runs automatically after `npm install`.
// Puts the files the live AR mirror needs into public/mediapipe/ so the browser
// loads them from our own site:
//  - the MediaPipe engine (WebAssembly), copied from node_modules
//  - the body-tracking model "pose_landmarker_lite" (~5 MB, free, Apache-2.0),
//    downloaded once from Google's public model storage
import { copyFile, mkdir, readdir, stat, writeFile } from "fs/promises";
import path from "path";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "public", "mediapipe");
const wasmSrc = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";

await mkdir(path.join(outDir, "wasm"), { recursive: true });
for (const f of await readdir(wasmSrc)) {
  if (f.startsWith("vision_wasm")) await copyFile(path.join(wasmSrc, f), path.join(outDir, "wasm", f));
}

const modelPath = path.join(outDir, "pose_landmarker_lite.task");
const exists = await stat(modelPath).then((s) => s.size > 1_000_000, () => false);
if (!exists) {
  console.log("Downloading body-tracking model (~5 MB)…");
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`Model download failed: ${res.status}`);
  await writeFile(modelPath, Buffer.from(await res.arrayBuffer()));
}
console.log("MediaPipe files ready in public/mediapipe/");
