import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { newId } from "@/lib/ids";

// The file storage "adapter". Today: files in .data/uploads/. Later: a private
// S3 bucket, where fileUrl() returns a short-lived signed link instead.

const ROOT = path.join(process.cwd(), ".data", "uploads");

// Keys look like "people/1f3a...c2.jpg". This pattern blocks "../" tricks.
const KEY_PATTERN = /^[a-z]+\/[a-z0-9-]+\.[a-z0-9]+$/;

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

export function contentTypeFor(key: string) {
  return CONTENT_TYPES[key.split(".").pop() ?? ""] ?? "application/octet-stream";
}

function extFor(contentType: string) {
  return Object.entries(CONTENT_TYPES).find(([, t]) => t === contentType)?.[0] ?? "bin";
}

function fullPath(key: string) {
  if (!KEY_PATTERN.test(key)) throw new Error("Invalid file key");
  return path.join(ROOT, key);
}

export async function saveBytes(folder: string, bytes: Buffer, contentType: string) {
  const key = `${folder}/${newId()}.${extFor(contentType)}`;
  await fs.mkdir(path.join(ROOT, folder), { recursive: true });
  await fs.writeFile(fullPath(key), bytes);
  return key;
}

// Save a file from a form upload, checking its type and size.
export async function saveUpload(
  folder: string,
  file: File,
  allowed: string[],
  maxMb: number,
): Promise<string> {
  if (!file || file.size === 0) throw new Error("Please choose a file.");
  if (!allowed.includes(file.type)) throw new Error(`File type ${file.type || "unknown"} is not allowed.`);
  if (file.size > maxMb * 1024 * 1024) throw new Error(`File is larger than ${maxMb} MB.`);
  return saveBytes(folder, Buffer.from(await file.arrayBuffer()), file.type);
}

export async function readFile(key: string) {
  return fs.readFile(fullPath(key));
}

export async function fileSize(key: string) {
  return (await fs.stat(fullPath(key))).size;
}

export function fileUrl(key: string) {
  return `/api/files/${key}`;
}
