/**
 * The pictures of the printed guide (print-user-guide.mjs): a neighborhood, the small drawings of the website, and a
 * code to scan. Each picture stands next to words that say the same, so screen readers skip it.
 */
import { readFileSync } from "node:fs";

/** The website's own drawings, so that paper and screen show the same sign for the same thing. */
const DRAWINGS = Object.fromEntries(
  [...readFileSync(new URL("../src/components/Icon.tsx", import.meta.url), "utf8").matchAll(/^ {2}(\w+): "(M[^"]+)",$/gm)].map((m) => [m[1], m[2]]),
);

export function icon(name) {
  if (!DRAWINGS[name]) throw new Error(`src/components/Icon.tsx has no drawing "${name}".`);
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${DRAWINGS[name]}"/></svg>`;
}

/** A QR code for https://seniors.dougdevitre.org, with nothing after the address, so nobody can count who scans it. */
const QR_SIZE = 29;
const QR_PATH =
  "M0 0h7v1h-7zM16 0h3v1h-3zM20 0h1v1h-1zM22 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM13 1h2v1h-2zM16 1h2v1h-2zM19 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h3v1h-3zM12 2h1v1h-1zM15 2h3v1h-3zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h3v1h-3zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM11 3h5v1h-5zM18 3h1v1h-1zM22 3h1v1h-1zM24 3h3v1h-3zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM12 4h1v1h-1zM14 4h2v1h-2zM17 4h2v1h-2zM22 4h1v1h-1zM24 4h3v1h-3zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h2v1h-2zM12 5h3v1h-3zM17 5h1v1h-1zM19 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h7v1h-7zM9 7h2v1h-2zM12 7h1v1h-1zM17 7h1v1h-1zM20 7h1v1h-1zM1 8h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM8 8h2v1h-2zM11 8h4v1h-4zM16 8h2v1h-2zM19 8h3v1h-3zM23 8h2v1h-2zM26 8h1v1h-1zM0 9h3v1h-3zM4 9h2v1h-2zM9 9h2v1h-2zM12 9h4v1h-4zM17 9h2v1h-2zM21 9h4v1h-4zM27 9h2v1h-2zM2 10h2v1h-2zM6 10h2v1h-2zM10 10h3v1h-3zM14 10h2v1h-2zM17 10h1v1h-1zM21 10h1v1h-1zM25 10h2v1h-2zM28 10h1v1h-1zM0 11h2v1h-2zM4 11h2v1h-2zM8 11h1v1h-1zM12 11h1v1h-1zM14 11h1v1h-1zM17 11h3v1h-3zM21 11h1v1h-1zM25 11h1v1h-1zM27 11h2v1h-2zM3 12h1v1h-1zM6 12h2v1h-2zM11 12h2v1h-2zM14 12h1v1h-1zM17 12h1v1h-1zM19 12h2v1h-2zM23 12h1v1h-1zM28 12h1v1h-1zM1 13h2v1h-2zM5 13h1v1h-1zM7 13h1v1h-1zM9 13h2v1h-2zM12 13h3v1h-3zM17 13h2v1h-2zM22 13h1v1h-1zM24 13h1v1h-1zM26 13h1v1h-1zM28 13h1v1h-1zM2 14h2v1h-2zM6 14h1v1h-1zM9 14h1v1h-1zM12 14h1v1h-1zM14 14h3v1h-3zM18 14h1v1h-1zM20 14h1v1h-1zM22 14h1v1h-1zM24 14h1v1h-1zM28 14h1v1h-1zM0 15h3v1h-3zM4 15h2v1h-2zM9 15h7v1h-7zM17 15h3v1h-3zM21 15h1v1h-1zM23 15h1v1h-1zM25 15h1v1h-1zM27 15h2v1h-2zM0 16h1v1h-1zM3 16h9v1h-9zM17 16h1v1h-1zM19 16h1v1h-1zM21 16h1v1h-1zM27 16h1v1h-1zM0 17h2v1h-2zM8 17h4v1h-4zM16 17h2v1h-2zM22 17h3v1h-3zM26 17h1v1h-1zM28 17h1v1h-1zM2 18h2v1h-2zM6 18h2v1h-2zM10 18h1v1h-1zM12 18h2v1h-2zM16 18h1v1h-1zM18 18h1v1h-1zM23 18h1v1h-1zM25 18h1v1h-1zM28 18h1v1h-1zM2 19h1v1h-1zM5 19h1v1h-1zM8 19h1v1h-1zM17 19h2v1h-2zM20 19h1v1h-1zM25 19h1v1h-1zM0 20h2v1h-2zM4 20h3v1h-3zM8 20h3v1h-3zM15 20h1v1h-1zM17 20h1v1h-1zM19 20h7v1h-7zM27 20h2v1h-2zM8 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM15 21h1v1h-1zM20 21h1v1h-1zM24 21h1v1h-1zM26 21h1v1h-1zM28 21h1v1h-1zM0 22h7v1h-7zM9 22h1v1h-1zM12 22h1v1h-1zM15 22h1v1h-1zM19 22h2v1h-2zM22 22h1v1h-1zM24 22h1v1h-1zM28 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM9 23h2v1h-2zM14 23h1v1h-1zM16 23h2v1h-2zM19 23h2v1h-2zM24 23h2v1h-2zM27 23h1v1h-1zM0 24h1v1h-1zM2 24h3v1h-3zM6 24h1v1h-1zM8 24h4v1h-4zM13 24h1v1h-1zM17 24h1v1h-1zM19 24h6v1h-6zM27 24h2v1h-2zM0 25h1v1h-1zM2 25h3v1h-3zM6 25h1v1h-1zM9 25h1v1h-1zM11 25h1v1h-1zM13 25h2v1h-2zM18 25h1v1h-1zM23 25h1v1h-1zM26 25h2v1h-2zM0 26h1v1h-1zM2 26h3v1h-3zM6 26h1v1h-1zM9 26h1v1h-1zM11 26h1v1h-1zM13 26h1v1h-1zM15 26h1v1h-1zM19 26h3v1h-3zM25 26h4v1h-4zM0 27h1v1h-1zM6 27h1v1h-1zM8 27h1v1h-1zM12 27h1v1h-1zM17 27h1v1h-1zM19 27h3v1h-3zM23 27h1v1h-1zM25 27h1v1h-1zM27 27h2v1h-2zM0 28h7v1h-7zM11 28h1v1h-1zM14 28h1v1h-1zM16 28h2v1h-2zM20 28h2v1h-2zM24 28h2v1h-2zM27 28h1v1h-1z";
export const qr = `<svg class="qr" viewBox="-3 -3 ${QR_SIZE + 6} ${QR_SIZE + 6}" aria-hidden="true"><path d="M-3-3h${QR_SIZE + 6}v${QR_SIZE + 6}h-${QR_SIZE + 6}z" fill="#fff"/><path d="${QR_PATH}" fill="#14283f"/></svg>`;

const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, scale, ...parts) => `<g transform="translate(${x} ${y}) scale(${scale})">${parts.join("")}</g>`;

/** A window with light behind it. */
const lit = (x, y, w = 24, h = 28) => rect(x, y, w, h, "#fff7e0", 2) + rect(x + 2.5, y + 2.5, w - 5, h - 5, "#ffd166", 1) + line(`M${x + w / 2} ${y + 2}v${h - 4}M${x + 2} ${y + h / 2}h${w - 4}`, "#fff7e0", 2.5);
const door = (x, y, fill) => rect(x, y - 46, 26, 46, fill, 3) + circle(x + 20, y - 22, 2, "#ffd166");
/** Houses and trees stand on y = 0. */
const cottage = (wall, roof, front) => rect(82, -128, 16, 40, "#8a4b38") + rect(0, -76, 120, 76, wall) + shape("M-12-74 60-126 132-74z", roof) + lit(14, -56) + lit(82, -56) + door(47, 0, front) + circle(60, -94, 8, "#fff7e0");
const tall = (wall, roof, front) => rect(0, -150, 96, 150, wall) + shape("M-9-148 48-194 105-148z", roof) + [-134, -92].map((y) => lit(14, y) + lit(58, y)).join("") + lit(58, -48) + door(16, 0, front);
const tree = (light, dark) => rect(-5, -46, 10, 46, "#7a4b32", 3) + circle(0, -78, 38, dark) + circle(-9, -88, 27, light);
const bush = (fill) => circle(-16, -12, 16, fill) + circle(4, -18, 20, fill) + circle(24, -11, 14, fill);
const flower = (x, y, fill) => line(`M${x} ${y}v-12`, "#2f6b4f", 2.5) + circle(x, y - 15, 5, fill) + circle(x, y - 15, 2, "#fff7e0");

/** Two people talking on a bench: one with white hair and a cane, one younger. */
const bench =
  line("M-68-44H68M-68-58H68", "#8a5a3a", 7) + line("M-56-22V0M56-22V0", "#5b3a26", 7) +
  // legs, body, arm, head, hair
  line("M-26-26h-22v26M-22-24h-10v24", "#33475f", 11) + shape("M-42-24c-3-32 4-46 18-46s21 14 18 46z", "#b5523f") + line("M-30-52l-18 20-12-3", "#b5523f", 9) + circle(-24, -84, 14, "#f0c7a4") + shape("M-39-82c-3-15 5-22 15-22s18 7 15 21c-3-8-7-11-14-11s-13 3-16 12z", "#ffffff") + circle(-11, -87, 7, "#ffffff") + circle(-60, -35, 4.5, "#f0c7a4") + line("M-61-36L-66 0", "#5b3a26", 4) +
  line("M26-26h22v26M22-24h12v24", "#4a3b57", 11) + shape("M8-24c-3-34 4-48 18-48s21 14 18 48z", "#2c7a7b") + line("M18-54L0-36l-10 3", "#2c7a7b", 9) + circle(-12, -33, 4.5, "#a8704a") + circle(24, -86, 14, "#a8704a") + shape("M9-84c-2-16 6-23 16-23 11 0 18 8 15 24-3-8-8-12-15-12s-12 3-16 11z", "#2b1d18") +
  line("M-68-22H68", "#8a5a3a", 8);

const heart = (x, y, scale, fill) => at(x, y, scale, shape("M0 12S-13 4-13-5A7.2 7.2 0 0 1 0-9 7.2 7.2 0 0 1 13-5C13 4 0 12 0 12z", fill));
const cloud = (x, y, scale) => at(x, y, scale, `<path d="M-50 0a18 18 0 0 1 8-34 26 26 0 0 1 48-8 22 22 0 0 1 38 16 14 14 0 0 1 6 26z" fill="#fffdf8"/>`);

/** The street, on a strip of 816 by 330: the hills reach its edges, and the sky behind it is up to the page. */
const street =
  shape("M0 150c120-70 250-76 400-24s290 30 416-34v240H0z", "#bcd7b4") +
  shape("M0 212c150-50 300-46 440-14s260 22 376-10v144H0z", "#8fbf8f") +
  at(38, 212, 0.95, tree("#5c9a6b", "#3f7f57")) + at(92, 224, 1, cottage("#f7dcc0", "#b5523f", "#1e3a5f")) + at(236, 226, 0.8, bush("#3f7f57")) +
  at(276, 226, 1, tall("#cfe0ee", "#1e3a5f", "#b5523f")) + at(414, 226, 1.1, tree("#6aa878", "#3f7f57")) +
  at(474, 226, 1, cottage("#fbeec9", "#2c7a7b", "#7a3b69")) + at(632, 224, 0.92, tall("#f0cfc4", "#7a3b69", "#2c7a7b")) + at(768, 222, 1, tree("#5c9a6b", "#3f7f57")) +
  shape("M0 240c140-22 300-24 430-14s270 10 386-6v112H0z", "#5c9a6b") +
  shape("M150 232c12 0 16 2 14 8-10 30-60 40-92 92h110c10-50 20-74 18-92-1-7-8-8-22-8z", "#f3e2bd") +
  at(420, 300, 1.05, bench) +
  [[262, 306, "#ffd166"], [286, 318, "#f28f79"], [312, 304, "#fffdf8"], [540, 310, "#f28f79"], [566, 300, "#ffd166"], [592, 316, "#fffdf8"], [700, 304, "#ffd166"], [728, 314, "#f28f79"], [30, 300, "#f28f79"], [54, 312, "#ffd166"]].map((f) => flower(...f)).join("");

const svg = (name, box, ...parts) => `<svg class="${name}" viewBox="${box}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${parts.join("")}</svg>`;
/** For the cover: evening sun, clouds and the street. */
export const scene = svg("scene", "0 0 816 500", circle(612, 178, 92, "#ffd166"), circle(612, 178, 120, "#ffd16655"), cloud(120, 120, 0.9), cloud(720, 92, 0.75), heart(420, 212, 1.5, "#d9573f"), `<g transform="translate(0 170)">${street}</g>`);
/** For the pages with the contents: the street alone. */
export const strip = svg("strip", "0 20 816 312", street);
/** For the colored top of a part: two houses and a tree. */
export const corner = svg("corner", "0 -200 300 200", at(58, 0, 0.9, tree("#8fbf8f", "#5c9a6b")), at(96, 0, 0.9, cottage("#fbeec9", "#d9573f", "#1e3a5f")), at(226, 0, 0.72, tall("#cfe0ee", "#f3b23e", "#7a3b69")), heart(150, -140, 1.1, "#ffd166"));
