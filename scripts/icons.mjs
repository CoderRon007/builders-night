// Generates PWA icons from the official Coder shorthand mark (run once: node scripts/icons.mjs).
import fs from "node:fs";
import sharp from "sharp";

const mark = fs.readFileSync("public/brand/mark-white.svg", "utf8").replace(/<\?xml[^>]*>/, "");
const inner = mark.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const icon = (markW, rx) => {
  const h = (markW * 200) / 425.93;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rx}" fill="#090B0B"/><svg x="${(512 - markW) / 2}" y="${(512 - h) / 2}" width="${markW}" height="${h}" viewBox="0 0 425.93 200">${inner}</svg></svg>`;
};
fs.mkdirSync("public/icons", { recursive: true });
const any = icon(300, 112);
const maskable = icon(250, 0);
fs.writeFileSync("public/icons/favicon.svg", any);
await sharp(Buffer.from(any)).resize(192, 192).png().toFile("public/icons/icon-192.png");
await sharp(Buffer.from(any)).resize(512, 512).png().toFile("public/icons/icon-512.png");
await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile("public/icons/maskable-512.png");
await sharp(Buffer.from(icon(300, 0))).resize(180, 180).png().toFile("public/icons/apple-touch-icon.png");
console.log("icons written");
