import "server-only";
import { contentTypeFor, readFile, saveBytes } from "@/lib/storage";
import type { TryOnProvider } from "./index";

// MOCK provider — costs $0 and needs no API key.
//  - Photo: makes a placeholder image (SVG) showing your photo with the chosen
//    garments pinned on the side and a "MOCK" banner.
//  - Video: returns your own clip unchanged; the page overlays the garments.
// A real provider would return your photo/video actually wearing the clothes.

async function dataUri(key: string) {
  const bytes = await readFile(key);
  return `data:${contentTypeFor(key)};base64,${bytes.toString("base64")}`;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const mockProvider: TryOnProvider = {
  name: "mock",
  supports: ["image", "video"],

  async generate({ mediaType, personMediaKey, garments }) {
    // Pretend the AI takes a moment.
    await new Promise((r) => setTimeout(r, 800));

    if (mediaType === "video") {
      const copy = await saveBytes("results", await readFile(personMediaKey), contentTypeFor(personMediaKey));
      return { resultMediaKey: copy, costUsd: 0, isMock: true };
    }

    const W = 768;
    const H = 1024;
    const person = await dataUri(personMediaKey);
    const thumbs = await Promise.all(garments.slice(0, 4).map((g) => dataUri(g.imageKey)));
    const thumbSvg = thumbs
      .map(
        (uri, i) => `
      <g transform="translate(${W - 196}, ${96 + i * 196})">
        <rect width="176" height="176" rx="16" fill="#fff" stroke="#e4e4e7" stroke-width="2"/>
        <image href="${uri}" x="8" y="8" width="160" height="136" preserveAspectRatio="xMidYMid meet"/>
        <text x="88" y="164" font-family="sans-serif" font-size="13" fill="#3f3f46" text-anchor="middle">${esc(
          garments[i].brandName.slice(0, 20),
        )}</text>
      </g>`,
      )
      .join("");

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#18181b"/>
  <image href="${person}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>
  ${thumbSvg}
  <rect y="0" width="${W}" height="64" fill="#000" fill-opacity="0.6"/>
  <text x="24" y="41" font-family="sans-serif" font-size="22" font-weight="bold" fill="#fde047">MOCK TRY-ON · real AI result will appear here</text>
</svg>`;

    const key = await saveBytes("results", Buffer.from(svg), "image/svg+xml");
    return { resultMediaKey: key, costUsd: 0, isMock: true };
  },
};
