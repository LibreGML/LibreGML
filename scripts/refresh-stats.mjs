#!/usr/bin/env node
// Refresh profile dashboard SVG from public GitHub API data.
import { writeFileSync } from "node:fs";

const LOGIN = "LibreGML";
const API = "https://api.github.com";
const FONT = "'Segoe UI', -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";

const LANG_COLORS = {
  Kotlin: "#7F52FF", Java: "#ED8B00", JavaScript: "#F7DF1E", TypeScript: "#3178C6",
  Vue: "#41B883", CSS: "#663399", HTML: "#E34C26", Rust: "#DEA584", Go: "#00ADD8",
  Python: "#3572A5", Shell: "#89E051", "C++": "#F34B7D", C: "#555555", Swift: "#F05138",
};
const FALLBACK = ["#22d3ee", "#a78bfa", "#f0abfc", "#38bdf8", "#818cf8", "#67e8f9"];

const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-refresh" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(path) {
  const res = await fetch(API + path, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

const user = await get(`/users/${LOGIN}`);
const repos = await get(`/users/${LOGIN}/repos?per_page=100&sort=updated`);
const own = repos.filter((r) => !r.fork);
const stars = own.reduce((s, r) => s + r.stargazers_count, 0);

const langs = {};
for (const r of own) if (r.language) langs[r.language] = (langs[r.language] || 0) + 1;
const entries = Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 6);
const total = entries.reduce((s, [, n]) => s + n, 0) || 1;

const stats = [
  { value: stars, label: "STARS" },
  { value: user.public_repos, label: "REPOS" },
  { value: user.followers, label: "FOLLOWERS" },
  { value: user.following, label: "FOLLOWING" },
];

function render(mode) {
  const dark = mode === "dark";
  const bgA = dark ? "#05070d" : "#f8fafc";
  const bgB = dark ? "#0e1730" : "#e8edff";
  const border = dark ? "#1e293b" : "#dbe3f3";
  const num = dark ? "#e2e8f0" : "#0f172a";
  const label = dark ? "#64748b" : "#64748b";
  const line = dark ? "#1e293b" : "#e2e8f0";

  const numColors = dark ? ["#67e8f9", "#a78bfa", "#f0abfc", "#7dd3fc"] : ["#0891b2", "#6d28d9", "#be185d", "#0369a1"];

  let x = 100;
  const bars = [];
  const legends = [];
  const cell = 1380 / Math.max(entries.length, 1);
  entries.forEach(([name, count], i) => {
    const w = (1320 * count) / total;
    const color = LANG_COLORS[name] || FALLBACK[i % FALLBACK.length];
    bars.push(`<rect x="${x.toFixed(1)}" y="196" width="${w.toFixed(1)}" height="10" rx="5" fill="${color}"/>`);
    const cx = 140 + i * cell;
    legends.push(
      `<circle cx="${(cx - 8).toFixed(1)}" cy="236" r="4" fill="${color}"/>` +
      `<text x="${cx.toFixed(1)}" y="241" font-family="${FONT}" font-size="13" fill="${label}" letter-spacing="0.3">${name} ${count}</text>`,
    );
    x += w;
  });

  const nums = stats.map((s, i) => {
    const cx = 200 + i * 400;
    const sep = i > 0 ? `<line x1="${cx - 200}" y1="56" x2="${cx - 200}" y2="150" stroke="${line}" stroke-width="1" stroke-opacity="0.9"/>` : "";
    return `${sep}<text x="${cx}" y="118" text-anchor="middle" font-family="${FONT}" font-size="58" font-weight="800" fill="${numColors[i]}" letter-spacing="-1">${s.value}</text>` +
      `<text x="${cx}" y="148" text-anchor="middle" font-family="${FONT}" font-size="12" letter-spacing="3.5" fill="${label}">${s.label}</text>`;
  }).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="280" viewBox="0 0 1600 280" fill="none" role="img" aria-label="GitHub stats">
  <defs>
    <linearGradient id="dbg" x1="0" y1="0" x2="1600" y2="280" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${bgA}"/><stop offset="1" stop-color="${bgB}"/>
    </linearGradient>
    <linearGradient id="dline" x1="0" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#22d3ee" stop-opacity="0"/><stop offset="0.3" stop-color="#22d3ee" stop-opacity="0.7"/>
      <stop offset="0.7" stop-color="#a78bfa" stop-opacity="0.7"/><stop offset="1" stop-color="#f0abfc" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="1598" height="278" rx="20" fill="url(#dbg)" stroke="${border}" stroke-width="1.5"/>
  ${nums}
  <text x="100" y="186" font-family="${FONT}" font-size="11" letter-spacing="4" fill="${label}">LANGUAGE FOCUS</text>
  ${bars.join("\n  ")}
  ${legends.join("\n  ")}
  <rect x="0" y="276" width="1600" height="4" fill="url(#dline)"/>
</svg>`;
}

writeFileSync("assets/dashboard-dark.svg", render("dark"));
writeFileSync("assets/dashboard-light.svg", render("light"));
console.log("stats:", JSON.stringify(stats), "langs:", JSON.stringify(entries));
