#!/usr/bin/env node
/**
 * Writes the placeholder art in public/art/placeholder/: gradient scenes for the lifestyle
 * photo slots and SVG product renders. Final photos replace these by editing
 * public/art/manifest.json; this script never touches the manifest.
 *
 *   node scripts/generate-art.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "../public/art/placeholder");
mkdirSync(out, { recursive: true });

const C = { navy: "#14173A", dawn: "#FFB23E", cream: "#FBF8F5", sand: "#EAD9C2", clay: "#CF8A6B", teal: "#0F4A48", paper: "#FFFFFF" };
const svg = (w, h, body, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>\n`;
const lin = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const glow = (id, c) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const shadow = (cx, cy, rx, ry, o = 0.28) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${C.navy}" opacity="${o}" filter="url(#blur)"/>`;
const blur = `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>`;

/* ---------- product renders: transparent, 400x400 ---------- */
const glass = lin("glass", "#ffffff", "#dfe6f0", 1, 0);

const vial = (x = 200, y = 200, s = 1, label = C.dawn) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 128, 70, 14)}
  <rect x="-52" y="-70" width="104" height="190" rx="22" fill="url(#glass)" stroke="#c9d2de" stroke-width="2"/>
  <rect x="-52" y="20" width="104" height="100" rx="22" fill="${C.teal}" opacity=".14"/>
  <rect x="-52" y="-20" width="104" height="62" fill="${label}"/>
  <rect x="-36" y="-6" width="52" height="8" rx="4" fill="${C.navy}" opacity=".85"/>
  <rect x="-36" y="10" width="34" height="6" rx="3" fill="${C.navy}" opacity=".45"/>
  <rect x="-40" y="-104" width="80" height="40" rx="10" fill="${C.navy}"/>
  <rect x="-32" y="-118" width="64" height="18" rx="6" fill="#2b3070"/>
  <rect x="-36" y="-62" width="12" height="150" rx="6" fill="#fff" opacity=".7"/>
</g>`;

const dropper = (x = 200, y = 210, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 118, 76, 14)}
  <rect x="-62" y="-40" width="124" height="150" rx="30" fill="${C.clay}"/>
  <rect x="-62" y="-40" width="124" height="150" rx="30" fill="url(#shine)"/>
  <rect x="-44" y="10" width="88" height="56" rx="10" fill="${C.cream}"/>
  <rect x="-30" y="26" width="48" height="8" rx="4" fill="${C.navy}"/>
  <rect x="-30" y="42" width="30" height="6" rx="3" fill="${C.navy}" opacity=".45"/>
  <rect x="-30" y="-74" width="60" height="38" rx="8" fill="${C.navy}"/>
  <path d="M-22 -74 C-22 -150 22 -150 22 -74 Z" fill="#2b3070"/>
</g>`;

const tablets = (x = 200, y = 220, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 70, 120, 14)}
  <g transform="rotate(-18 -50 10)"><rect x="-100" y="-10" width="96" height="46" rx="23" fill="${C.cream}" stroke="#d9cbb7" stroke-width="2"/><rect x="-52" y="-10" width="48" height="46" rx="0" fill="${C.dawn}"/><rect x="-28" y="-10" width="24" height="46" rx="23" fill="${C.dawn}"/></g>
  <ellipse cx="40" cy="30" rx="44" ry="20" fill="${C.paper}" stroke="#d5dbe3" stroke-width="2"/><ellipse cx="40" cy="22" rx="44" ry="20" fill="${C.paper}"/><path d="M8 22 H72" stroke="#d5dbe3" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="90" cy="-30" rx="34" ry="16" fill="${C.sand}"/><ellipse cx="90" cy="-36" rx="34" ry="16" fill="#f4e8d6"/>
  <g transform="rotate(24 -20 -60)"><rect x="-60" y="-80" width="80" height="38" rx="19" fill="${C.teal}"/><rect x="-60" y="-80" width="40" height="38" rx="19" fill="#2f7a76"/></g>
</g>`;

const cream = (x = 200, y = 220, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 70, 110, 14)}
  <rect x="-100" y="-40" width="200" height="108" rx="28" fill="${C.cream}" stroke="#e3d6c3" stroke-width="2"/>
  <rect x="-100" y="-40" width="200" height="108" rx="28" fill="url(#shine)"/>
  <rect x="-60" y="0" width="120" height="34" rx="8" fill="${C.teal}"/>
  <rect x="-44" y="12" width="56" height="8" rx="4" fill="${C.cream}"/>
  <rect x="-108" y="-80" width="216" height="46" rx="18" fill="${C.navy}"/>
  <rect x="-96" y="-72" width="140" height="8" rx="4" fill="#fff" opacity=".2"/>
</g>`;

const nasal = (x = 200, y = 200, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 124, 64, 13)}
  <rect x="-50" y="-30" width="100" height="148" rx="26" fill="${C.paper}" stroke="#d5dbe3" stroke-width="2"/>
  <rect x="-50" y="20" width="100" height="56" fill="${C.teal}"/>
  <rect x="-34" y="38" width="46" height="8" rx="4" fill="${C.cream}"/>
  <rect x="-40" y="-56" width="80" height="30" rx="8" fill="${C.navy}"/>
  <path d="M-16 -56 L-10 -130 Q0 -142 10 -130 L16 -56 Z" fill="${C.dawn}"/>
  <rect x="-38" y="-24" width="10" height="136" rx="5" fill="#fff" opacity=".8"/>
</g>`;

const labkit = (x = 200, y = 215, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 92, 140, 16)}
  <path d="M-130 -30 L0 -80 L130 -30 L0 20 Z" fill="${C.paper}"/>
  <path d="M-130 -30 L0 20 L0 100 L-130 50 Z" fill="${C.cream}" stroke="#e3d6c3" stroke-width="2"/>
  <path d="M130 -30 L0 20 L0 100 L130 50 Z" fill="${C.navy}"/>
  <path d="M30 18 L72 2 L72 30 L30 46 Z" fill="${C.dawn}"/>
  <path d="M-110 -18 L-30 -48" stroke="${C.dawn}" stroke-width="8" stroke-linecap="round"/>
  <g transform="translate(60 -120) rotate(14)"><rect x="-14" y="0" width="28" height="96" rx="14" fill="url(#glass)" stroke="#c9d2de" stroke-width="2"/><rect x="-14" y="54" width="28" height="42" rx="14" fill="${C.clay}"/><rect x="-16" y="-14" width="32" height="20" rx="6" fill="${C.teal}"/></g>
</g>`;

const tubes = (x = 200, y = 215, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  ${shadow(0, 96, 120, 14)}
  ${[-60, 0, 60].map((dx, i) => `<g transform="translate(${dx} 0)"><rect x="-16" y="-110" width="32" height="170" rx="16" fill="url(#glass)" stroke="#c9d2de" stroke-width="2"/><rect x="-16" y="${-10 + i * 12}" width="32" height="${70 - i * 12}" rx="16" fill="${C.clay}"/><rect x="-19" y="-128" width="38" height="26" rx="7" fill="${[C.navy, C.teal, C.dawn][i]}"/></g>`).join("")}
  <rect x="-100" y="20" width="200" height="22" rx="8" fill="${C.navy}"/><rect x="-100" y="70" width="200" height="22" rx="8" fill="${C.navy}"/>
  <rect x="-92" y="20" width="10" height="72" fill="${C.navy}"/><rect x="82" y="20" width="10" height="72" fill="${C.navy}"/>
</g>`;

const renderDefs = `${glass}${lin("shine", "rgba(255,255,255,.35)", "rgba(255,255,255,0)", 1, 0)}${blur}`;
const renders = {
  "render-vial": vial(),
  "render-dropper": dropper(),
  "render-tablets": tablets(),
  "render-cream": cream(),
  "render-nasal": nasal(),
  "render-labkit": labkit(),
  "render-tubes": tubes(),
};
for (const [name, body] of Object.entries(renders)) writeFileSync(path.join(out, `${name}.svg`), svg(400, 400, body, renderDefs));

/* ---------- scenes: full-bleed backgrounds ---------- */
const hills = (y, color, o = 1) =>
  `<path d="M0 ${y} C 140 ${y - 60} 260 ${y - 20} 400 ${y - 50} S 680 ${y - 10} 800 ${y - 70} V 600 H 0 Z" fill="${color}" opacity="${o}"/>`;

const scenes = {
  "goal-recovery": svg(800, 600, `
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="560" cy="210" r="150" fill="url(#sun)"/><circle cx="560" cy="210" r="70" fill="${C.dawn}" opacity=".9"/>
    ${hills(430, "#b96b50")}${hills(500, "#a25a42")}
    <g transform="translate(180 360)">${shadow(0, 110, 80, 14, 0.35)}<circle cx="0" cy="40" r="70" fill="${C.navy}"/><path d="M-40 -20 C-40 -90 40 -90 40 -20" fill="none" stroke="${C.navy}" stroke-width="22" stroke-linecap="round"/><circle cx="-22" cy="20" r="10" fill="#fff" opacity=".18"/></g>
    <g transform="translate(400 470) rotate(-8)">${shadow(0, 60, 120, 12, 0.3)}<rect x="-130" y="-34" width="260" height="68" rx="34" fill="${C.cream}"/><path d="M-90 -34 V34 M-40 -34 V34 M10 -34 V34 M60 -34 V34" stroke="${C.sand}" stroke-width="6"/></g>`,
    `${lin("bg", "#eab196", "#c0714f")}${glow("sun", C.dawn)}${blur}`),
  "goal-sleep": svg(800, 600, `
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="590" cy="170" r="190" fill="url(#halo)"/>
    <circle cx="590" cy="170" r="72" fill="${C.cream}"/><circle cx="622" cy="148" r="64" fill="#1b1f4c"/>
    ${[[120, 90], [220, 160], [330, 70], [420, 200], [700, 330], [80, 260], [500, 110], [260, 300]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 2.5 : 4}" fill="${C.cream}" opacity=".8"/>`).join("")}
    <path d="M0 440 C 200 380 380 470 800 400 V600 H0 Z" fill="#2a2f66"/>
    <path d="M0 500 C 220 450 460 540 800 480 V600 H0 Z" fill="${C.sand}" opacity=".9"/>
    <rect x="90" y="430" width="250" height="70" rx="35" fill="${C.cream}"/>`,
    `${lin("bg", "#262b62", "#0b0d24")}${glow("halo", "#8e95ff")}`),
  "goal-energy": svg(800, 600, `
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="400" cy="330" r="260" fill="url(#sun)"/><circle cx="400" cy="330" r="120" fill="${C.dawn}"/>
    <path d="M0 330 H800" stroke="${C.cream}" stroke-width="3" opacity=".6"/>
    <path d="M0 330 H800 V600 H0 Z" fill="${C.sand}"/>
    <path d="M360 330 L120 600 H680 L440 330 Z" fill="#d9c3a5"/>
    <path d="M400 350 V380 M400 410 V450 M400 490 V550" stroke="${C.cream}" stroke-width="10" stroke-linecap="round"/>
    ${[160, 230, 300].map((y, i) => `<path d="M${110 + i * 30} ${y} q12 -10 24 0 q12 -10 24 0" fill="none" stroke="${C.navy}" stroke-width="4" stroke-linecap="round" opacity=".7"/>`).join("")}`,
    `${lin("bg", "#ffd9a0", "#f6c27a")}${glow("sun", "#ffe2a8")}`),
  "goal-longevity": svg(800, 600, `
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="250" cy="200" r="160" fill="url(#sun)"/><circle cx="250" cy="200" r="60" fill="${C.dawn}"/>
    <path d="M0 400 L180 220 L300 330 L460 150 L640 340 L800 230 V600 H0 Z" fill="#1d6a66"/>
    <path d="M460 150 L410 205 L445 195 L470 215 L500 190 Z" fill="${C.cream}" opacity=".85"/>
    <path d="M0 470 C 200 420 420 500 800 430 V600 H0 Z" fill="#0b3533"/>
    <path d="M120 600 C 260 540 340 520 420 470 S 560 420 620 380" fill="none" stroke="${C.sand}" stroke-width="6" stroke-dasharray="2 18" stroke-linecap="round"/>`,
    `${lin("bg", "#5fa29a", "#0f4a48")}${glow("sun", C.dawn)}`),
  "tracker-bg": svg(800, 600, `
    <rect width="800" height="600" fill="url(#bg)"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 68}" y="0" width="64" height="600" fill="${i % 2 ? "#b77a52" : "#c38960"}"/><rect x="${i * 68 + 64}" y="0" width="4" height="600" fill="#8f5a3a" opacity=".6"/>`).join("")}
    <rect y="420" width="800" height="40" fill="#8f5a3a"/><rect y="420" width="800" height="8" fill="#d8a27a"/>
    <circle cx="200" cy="200" r="160" fill="url(#steam)"/><circle cx="560" cy="140" r="200" fill="url(#steam)"/><circle cx="420" cy="320" r="140" fill="url(#steam)"/>
    <rect width="800" height="600" fill="${C.navy}" opacity=".18"/>`,
    `${lin("bg", "#c38960", "#9a6240")}${glow("steam", C.cream)}`),
  "hero-quiz": svg(400, 500, `
    <rect width="400" height="500" fill="url(#bg)"/>
    <circle cx="300" cy="90" r="170" fill="url(#halo)"/>
    ${[["Recovery", 120, false], ["Sleep", 200, true], ["Energy", 280, true], ["Longevity", 360, false]]
      .map(([t, y, on], i) => `<g transform="translate(${60 + (i % 2) * 14} ${y}) rotate(${i % 2 ? 3 : -3})">${shadow(140, 66, 120, 10, 0.4)}<rect width="280" height="64" rx="18" fill="${on ? C.cream : "#262b62"}" stroke="${on ? C.cream : "#3a4080"}" stroke-width="2"/><rect x="22" y="24" width="${String(t).length * 11}" height="14" rx="7" fill="${on ? C.navy : "#555c9e"}"/><rect x="232" y="20" width="26" height="26" rx="8" fill="${on ? C.dawn : "none"}" stroke="${on ? C.dawn : "#555c9e"}" stroke-width="3"/>${on ? `<path d="M238 33 l6 6 l10 -12" fill="none" stroke="${C.navy}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</g>`)
      .join("")}`,
    `${lin("bg", "#262b62", "#14173A")}${glow("halo", C.dawn)}${blur}`),
  "hero-catalog": svg(400, 500, `
    <rect width="400" height="500" fill="url(#bg)"/>
    <circle cx="200" cy="230" r="190" fill="url(#halo)"/>
    ${dropper(110, 300, 0.72)}${vial(230, 250, 0.95)}${tablets(250, 420, 0.6)}`,
    `${lin("bg", "#f3e6d4", "#e2b79d")}${glow("halo", "#fff6e8")}${glass}${lin("shine", "rgba(255,255,255,.35)", "rgba(255,255,255,0)", 1, 0)}${blur}`),
  "how-quiz": svg(400, 400, `
    <rect width="400" height="400" fill="url(#bg)"/>
    <g transform="translate(120 50)">${shadow(80, 296, 90, 12, 0.3)}<rect width="160" height="290" rx="28" fill="${C.navy}"/><rect x="10" y="12" width="140" height="266" rx="20" fill="${C.cream}"/>
    ${[0, 1, 2].map((i) => `<rect x="24" y="${70 + i * 56}" width="112" height="42" rx="12" fill="${i === 1 ? C.navy : C.paper}" stroke="#d5dbe3"/><rect x="${i === 1 ? 110 : 112}" y="${82 + i * 56}" width="16" height="16" rx="5" fill="${i === 1 ? C.dawn : "none"}" stroke="${i === 1 ? C.dawn : "#d5dbe3"}" stroke-width="2"/>`).join("")}
    <rect x="24" y="36" width="80" height="10" rx="5" fill="${C.navy}"/></g>`,
    `${lin("bg", "#f6ebdd", C.sand)}${blur}`),
  "how-provider": svg(400, 400, `
    <rect width="400" height="400" fill="url(#bg)"/>
    <g transform="translate(70 80)">${shadow(130, 250, 130, 12, 0.3)}
    <rect width="230" height="150" rx="24" fill="${C.cream}"/><rect x="24" y="30" width="150" height="12" rx="6" fill="${C.navy}"/><rect x="24" y="56" width="180" height="10" rx="5" fill="#c9bfb3"/><rect x="24" y="76" width="120" height="10" rx="5" fill="#c9bfb3"/>
    <path d="M40 150 L40 186 L80 150 Z" fill="${C.cream}"/>
    <g transform="translate(150 120)"><circle r="56" fill="${C.dawn}"/><path d="M-22 2 l14 14 l30 -32" fill="none" stroke="${C.navy}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g></g>`,
    `${lin("bg", "#2f7a76", C.teal)}${blur}`),
  "how-ship": svg(400, 400, `
    <rect width="400" height="400" fill="url(#bg)"/>
    ${[110, 150, 190].map((y, i) => `<path d="M30 ${y + 40} H${110 - i * 20}" stroke="${C.cream}" stroke-width="8" stroke-linecap="round" opacity="${0.8 - i * 0.2}"/>`).join("")}
    <g transform="translate(230 220)">${shadow(0, 110, 130, 14, 0.35)}
    <path d="M-120 -40 L0 -90 L120 -40 L0 10 Z" fill="#f0c9b3"/><path d="M-120 -40 L0 10 L0 110 L-120 60 Z" fill="${C.cream}"/><path d="M120 -40 L0 10 L0 110 L120 60 Z" fill="#e7b89c"/>
    <path d="M-60 -65 L60 -15" stroke="${C.dawn}" stroke-width="14"/>
    <g transform="translate(-60 40) skewY(22) scale(.5)"><path d="M-30 40 V-30 L30 40 V5" fill="none" stroke="${C.navy}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="-30" r="12" fill="${C.dawn}"/></g></g>`,
    `${lin("bg", "#e7a688", C.clay)}${blur}`),
};
for (const [name, body] of Object.entries(scenes)) writeFileSync(path.join(out, `${name}.svg`), body);

console.log(`Wrote ${Object.keys(renders).length + Object.keys(scenes).length} placeholders to ${path.relative(process.cwd(), out)}`);
