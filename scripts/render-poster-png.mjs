#!/usr/bin/env node
// AI Wrapped 2026 — Spotify-Wrapped-style 1080×1920 PNG poster (zero-dep: SVG → rsvg-convert).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync, mkdtempSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateWrapped } from '../engine/analyzer.mjs';
import { getDemoConversations } from '../engine/demo-data.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DEFAULT_OUT = join(ROOT, 'ai-wrapped-2026-wrapped.png');

const C = {
  bg: '#07080F', ink: '#F5F7FF', mute: '#8A90A6', lime: '#C8FF00', orange: '#D97757',
  muse: '#004BE0', gBlue: '#4992EA', gViolet: '#8E75FF', card: '#10131F', line: '#1C2033',
};
const SANS = "'Adwaita Sans', 'Noto Sans', sans-serif";
const MONO = "'JetBrainsMono NF', 'JetBrains Mono', monospace";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtTok = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n);
const usd = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const t = (x, y, s, { size = 24, w = 700, fill = C.ink, font = SANS, ls = 0, anchor = 'start', extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${w}" fill="${fill}" letter-spacing="${ls}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>`;

// ---------- Vector brand icons (drawn in a 100×100 box, placed with translate/scale) ----------
const place = (x, y, size, inner) => `<g transform="translate(${x} ${y}) scale(${size / 100})">${inner}</g>`;

const MUSE_PNG_B64 = readFileSync(join(ROOT, 'public/assets/muse-logo.png')).toString('base64');

const CLAUDE_PNG_B64 = readFileSync(join(ROOT, 'public/assets/claude-logo.png')).toString('base64');
let claudeSeq = 0;
// Exact uploaded Claude logo, clipped to a rounded tile. framed=true adds a dark #0A0B12 pad/border (for orange cards).
function claudeIcon(framed = false) {
  const id = `claudeClip${claudeSeq++}`;
  const img = (o, sz, r) => `<defs><clipPath id="${id}"><rect x="${o}" y="${o}" width="${sz}" height="${sz}" rx="${r}"/></clipPath></defs>
    <g clip-path="url(#${id})"><image href="data:image/png;base64,${CLAUDE_PNG_B64}" x="${o}" y="${o}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid slice"/></g>`;
  if (!framed) return img(0, 100, 24);
  return `<rect width="100" height="100" rx="26" fill="#0A0B12"/>${img(7, 86, 20)}
    <rect x="7" y="7" width="86" height="86" rx="20" fill="none" stroke="#FFFFFF" stroke-opacity="0.12" stroke-width="1.5"/>`;
}
const OPENAI_PATH = 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z';
function openaiIcon() {
  return `<rect x="1.5" y="1.5" width="97" height="97" rx="23" fill="#18191D" stroke="#6B7280" stroke-width="3"/>
    <g transform="translate(20 20) scale(2.5)"><path d="${OPENAI_PATH}" fill="#FFFFFF"/></g>`;
}
function geminiIcon(id) {
  return `<defs>
      <linearGradient id="${id}L" gradientUnits="userSpaceOnUse" x1="12" y1="108" x2="108" y2="12">
        <stop offset="0" stop-color="#4285F4"/><stop offset="0.35" stop-color="#6B8CFF"/><stop offset="0.7" stop-color="#D96570"/><stop offset="1" stop-color="#FBBC05"/></linearGradient>
      <radialGradient id="${id}G" gradientUnits="userSpaceOnUse" cx="24" cy="96" r="52"><stop offset="0" stop-color="#34A853"/><stop offset="1" stop-color="#34A853" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}B" gradientUnits="userSpaceOnUse" cx="24" cy="24" r="48"><stop offset="0" stop-color="#4285F4"/><stop offset="1" stop-color="#4285F4" stop-opacity="0"/></radialGradient>
      <clipPath id="${id}C"><path d="M60 12 C60 40 40 60 12 60 C40 60 60 80 60 108 C60 80 80 60 108 60 C80 60 60 40 60 12 Z"/></clipPath></defs>
    <rect x="1.5" y="1.5" width="97" height="97" rx="23" fill="#101528" stroke="#4285F4" stroke-width="3"/>
    <g transform="translate(14 14) scale(0.6)"><g clip-path="url(#${id}C)">
      <rect width="120" height="120" fill="url(#${id}L)"/><rect width="120" height="120" fill="url(#${id}G)"/><rect width="120" height="120" fill="url(#${id}B)"/></g></g>`;
}
function museIcon(id) {
  return `<defs><clipPath id="${id}"><rect width="100" height="100" rx="24"/></clipPath></defs>
    <g clip-path="url(#${id})"><rect width="100" height="100" fill="#FFFFFF"/>
    <image href="data:image/png;base64,${MUSE_PNG_B64}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet"/></g>`;
}
// Original AI Wrapped app icon: W ribbon + acid-lime spark (120 box).
function wrappedIcon(id) {
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="24" y1="60" x2="96" y2="60">
      <stop offset="0" stop-color="#C8FF00"/><stop offset="0.5" stop-color="#00F0FF"/><stop offset="1" stop-color="#8E75FF"/></linearGradient></defs>
    <g transform="scale(${100 / 120})">
    <rect x="3" y="3" width="114" height="114" rx="28" fill="#11131D" stroke="#C8FF00" stroke-width="4"/>
    <path d="M24 38 L38 84 L60 52 L82 84 L96 38" fill="none" stroke="url(#${id})" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M60 16 C61 25 65 29 74 30 C65 31 61 35 60 44 C59 35 55 31 46 30 C55 29 59 25 60 16 Z" fill="#C8FF00"/></g>`;
}
const brandIcon = (p, id) => p === 'claude' ? claudeIcon() : p === 'chatgpt' ? openaiIcon() : p === 'gemini' ? geminiIcon(id) : museIcon(id);

// ---------- Category / misc icons (stroke style, 100 box) ----------
const ic = {
  css: (c) => `<rect x="14" y="14" width="72" height="72" rx="10" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="14 9"/><rect x="38" y="30" width="34" height="30" rx="5" fill="${c}"/><path d="M28 74 L46 74 M37 65 L37 83" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`,
  comma: (c) => `<circle cx="50" cy="40" r="17" fill="${c}"/><path d="M62 46 C64 64 54 78 38 86" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/>`,
  food: (c) => `<path d="M14 58 C14 30 86 30 86 58 Z" fill="${c}"/><path d="M14 58 L86 58" stroke="${c}" stroke-width="6"/><path d="M22 58 L28 66 L34 58 L40 66 L46 58 L52 66 L58 58 L64 66 L70 58 L76 66 L82 58" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><ellipse cx="50" cy="80" rx="24" ry="8" fill="none" stroke="${c}" stroke-width="6"/>`,
  clock: (c) => `<circle cx="50" cy="52" r="34" fill="none" stroke="${c}" stroke-width="8"/><path d="M50 32 L50 52 L64 62" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 14 L14 26 M74 14 L86 26" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`,
  chaos: (c) => `<path d="M50 50 m0 0 C50 40 62 40 62 50 C62 64 40 64 40 50 C40 30 72 30 72 50 C72 76 30 76 30 50 C30 18 84 18 84 50" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><circle cx="84" cy="50" r="7" fill="${c}"/>`,
  book: (c) => `<path d="M50 26 C38 18 22 18 12 22 L12 80 C22 76 38 76 50 84 C62 76 78 76 88 80 L88 22 C78 18 62 18 50 26 Z" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round"/><path d="M50 26 L50 84" stroke="${c}" stroke-width="7"/>`,
  coffee: (c) => `<path d="M16 38 L72 38 L66 82 C65 88 60 90 56 90 L32 90 C28 90 23 88 22 82 Z" fill="${c}"/><path d="M72 46 C90 46 90 70 68 70" fill="none" stroke="${c}" stroke-width="7"/><path d="M32 26 C28 18 38 14 34 6 M48 26 C44 18 54 14 50 6" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  paper: (c) => `<path d="M24 10 L62 10 L80 28 L80 90 L24 90 Z" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round"/><path d="M60 10 L60 30 L80 30" fill="none" stroke="${c}" stroke-width="6"/><path d="M34 50 L70 50 M34 64 L70 64 M34 78 L58 78" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
  wand: (c) => `<path d="M18 84 L62 40" stroke="${c}" stroke-width="10" stroke-linecap="round"/><path d="M72 10 L76 24 L90 28 L76 32 L72 46 L68 32 L54 28 L68 24 Z" fill="${c}"/><circle cx="40" cy="20" r="5" fill="${c}"/><circle cx="86" cy="62" r="4" fill="${c}"/>`,
  flame: (c) => `<path d="M50 8 C58 30 80 40 80 64 C80 82 66 94 50 94 C34 94 20 82 20 64 C20 48 30 40 36 28 C40 40 44 44 50 46 C50 34 46 22 50 8 Z" fill="${c}"/>`,
};
const iconAt = (x, y, s, fn, c) => place(x, y, s, ic[fn](c));

export function buildPosterSvg(w) {
  const T = w.totals;
  const W = 1080, H = 1920, M = 60;
  const peak = [...w.schedule.monthlyDistribution].sort((a, b) => b.tokens - a.tokens)[0];
  const providers = [...w.providers].sort((a, b) => b.percentage - a.percentage).slice(0, 4);
  const big = w.biggestTokenMessage;
  const rage = w.burradas[0];
  const arche = w.archetype;
  const eq = w.highlights.funComparisons;
  const barColor = { claude: C.orange, chatgpt: '#9CA3AF', gemini: 'url(#gBar)', muse: 'url(#mBar)' };
  const out = [];

  // ---------- Background ----------
  out.push(`<defs>
    <linearGradient id="gBar" x1="0" x2="1"><stop offset="0" stop-color="${C.gBlue}"/><stop offset="1" stop-color="${C.gViolet}"/></linearGradient>
    <linearGradient id="mBar" x1="0" x2="1"><stop offset="0" stop-color="#0040DC"/><stop offset="1" stop-color="#1E40AF"/></linearGradient>
    <linearGradient id="gemRibbon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.gBlue}"/><stop offset="1" stop-color="${C.gViolet}"/></linearGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#FFFFFF" fill-opacity="0.09"/></pattern>
    <clipPath id="page"><rect width="${W}" height="${H}"/></clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  <g clip-path="url(#page)">
    <rect width="${W}" height="${H}" fill="url(#dots)"/>
    <circle cx="1080" cy="0" r="330" fill="${C.muse}"/>
    <circle cx="1080" cy="0" r="230" fill="${C.bg}"/>
    <circle cx="1080" cy="0" r="150" fill="${C.orange}"/>
    <path d="M-40 640 L1120 560 L1120 600 L-40 680 Z" fill="url(#gemRibbon)" opacity="0.9"/>
    <circle cx="0" cy="1460" r="200" fill="none" stroke="${C.lime}" stroke-width="28" opacity="0.9"/>
  </g>`);

  // ---------- Header ----------
  out.push(`<rect x="${M}" y="60" width="320" height="54" rx="27" fill="${C.lime}"/>`);
  out.push(place(M + 14, 71, 32, `<circle cx="50" cy="50" r="46" fill="${C.bg}"/><path d="M50 18 C53 40 60 47 82 50 C60 53 53 60 50 82 C47 60 40 53 18 50 C40 47 47 40 50 18 Z" fill="${C.lime}"/>`));
  out.push(t(M + 58, 97, 'AI WRAPPED · 2026', { size: 22, w: 800, fill: C.bg, ls: 2 }));
  out.push(t(M - 4, 236, 'TU AÑO CON', { size: 104, w: 900, ls: -4 }));
  out.push(t(M - 4, 338, 'LA IA', { size: 104, w: 900, ls: -4, fill: C.lime }));
  out.push(place(M + 300, 262, 82, wrappedIcon('awHead')));
  out.push(t(M, 396, `${T.totalConversations} CHATS · ${T.totalMessages} MENSAJES · ${T.longestStreakDays} DÍAS DE RACHA`, { size: 24, w: 700, font: MONO, fill: C.mute, ls: 1 }));

  // ---------- Hero stat band ----------
  const hy = 430;
  out.push(`<rect x="${M}" y="${hy}" width="${W - 2 * M}" height="320" rx="36" fill="${C.lime}"/>`);
  out.push(`<path d="M${W - M - 260} ${hy} L${W - M - 36} ${hy} A36 36 0 0 1 ${W - M} ${hy + 36} L${W - M} ${hy + 320 - 36} A36 36 0 0 1 ${W - M - 36} ${hy + 320} L${W - M - 120} ${hy + 320} Z" fill="${C.bg}" opacity="0.08"/>`);
  out.push(t(M + 36, hy + 62, 'TOKENS QUEMADOS', { size: 28, w: 800, fill: C.bg, ls: 3 }));
  out.push(iconAt(W - M - 100, hy + 28, 64, 'flame', C.bg));
  out.push(t(M + 26, hy + 228, fmtTok(T.totalTokens), { size: 168, w: 900, fill: C.bg, ls: -10 }));
  const badges = [[`ROI ${T.roiMultiplier}×`, C.bg, C.lime], [`${usd(T.estimatedApiValueUsd)} VALOR API`, C.orange, C.bg], [`PICO: ${peak.label.toUpperCase()}`, C.muse, '#FFFFFF']];
  let bx = M + 36;
  for (const [label, bg, fg] of badges) {
    const bw = label.length * 14.6 + 40;
    out.push(`<rect x="${bx}" y="${hy + 252}" width="${bw}" height="44" rx="22" fill="${bg}"/>`);
    out.push(t(bx + bw / 2, hy + 282, label, { size: 21, w: 800, fill: fg, anchor: 'middle', font: MONO }));
    bx += bw + 14;
  }

  // ---------- Ranked split ----------
  const ry = 800, colW = (W - 2 * M - 30) / 2, rx2 = M + colW + 30;
  out.push(t(M, ry, 'TOP MODELOS', { size: 30, w: 900, ls: 2, fill: C.lime }));
  out.push(t(rx2, ry, 'TOP BURRADAS', { size: 30, w: 900, ls: 2, fill: C.orange }));
  providers.forEach((p, i) => {
    const y = ry + 30 + i * 92;
    out.push(t(M, y + 50, `#${i + 1}`, { size: 30, w: 900, fill: C.mute, font: MONO }));
    out.push(place(M + 56, y + 6, 64, brandIcon(p.id, `ic${p.id}${i}`)));
    out.push(t(M + 136, y + 34, p.topModel, { size: 27, w: 800 }));
    const bw = colW - 136;
    out.push(`<rect x="${M + 136}" y="${y + 50}" width="${bw}" height="14" rx="7" fill="${C.line}"/>`);
    out.push(`<rect x="${M + 136}" y="${y + 50}" width="${(bw * p.percentage) / 32}" height="14" rx="7" fill="${barColor[p.id]}"/>`);
    out.push(t(M + colW, y + 34, `${p.percentage.toFixed(1)}%`, { size: 22, w: 700, font: MONO, anchor: 'end', fill: C.ink }));
  });
  const burr = [
    ['CSS que no centra', 99, 'css', C.muse], ['LA COMA QUE SOBRA', 96, 'comma', C.orange],
    ['Empanadillas vs. croquetas', 94, 'food', C.lime], ['Excusa viernes 17:58', 92, 'clock', C.gViolet],
  ];
  burr.forEach(([label, score, icon, col], i) => {
    const y = ry + 30 + i * 92;
    out.push(t(rx2, y + 50, `#${i + 1}`, { size: 30, w: 900, fill: C.mute, font: MONO }));
    out.push(`<rect x="${rx2 + 56}" y="${y + 6}" width="64" height="64" rx="16" fill="${C.card}" stroke="${col}" stroke-width="2.5"/>`);
    out.push(iconAt(rx2 + 68, y + 18, 40, icon, col));
    out.push(t(rx2 + 136, y + 34, label, { size: label.length > 20 ? 23 : 26, w: 800 }));
    out.push(t(rx2 + 136, y + 64, `${score}/100`, { size: 21, w: 700, font: MONO, fill: col === C.muse ? '#5B8CFF' : col }));
    out.push(`<rect x="${rx2 + 240}" y="${y + 52}" width="${(colW - 240) * score / 100}" height="10" rx="5" fill="${col === C.muse ? '#3B6CFF' : col}" opacity="0.85"/>`);
  });

  // ---------- Spotlight cards ----------
  const sy = 1190, sh = 330;
  // Card A: most expensive message
  out.push(`<rect x="${M}" y="${sy}" width="${colW}" height="${sh}" rx="30" fill="${C.orange}"/>`);
  out.push(t(M + 30, sy + 50, 'MENSAJE MÁS CARO', { size: 20, w: 800, fill: C.bg, ls: 3, font: MONO }));
  out.push(place(M + colW - 94, sy + 24, 64, claudeIcon(true)));
  out.push(t(M + 30, sy + 116, 'LA COMA', { size: 46, w: 900, fill: C.bg, ls: -1.5 }));
  out.push(t(M + 30, sy + 162, 'QUE SOBRA', { size: 46, w: 900, fill: C.bg, ls: -1.5 }));
  out.push(t(M + 30, sy + 200, `${fmtTok(big.totalTokens)} tok · ${usd(big.estimatedCostUsd)}`, { size: 22, w: 800, fill: '#FFFFFF', font: MONO }));
  const segW = colW - 60, segs = [[big.inputTokens, '#FFFFFF', 'Entrada'], [big.outputTokens, C.bg, 'Salida'], [big.reasoningTokens, '#7A2E14', 'Razonamiento']];
  let sx = M + 30;
  out.push(`<clipPath id="segClip"><rect x="${M + 30}" y="${sy + 220}" width="${segW}" height="20" rx="10"/></clipPath><g clip-path="url(#segClip)">`);
  for (const [v, col] of segs) { const ww = segW * v / big.totalTokens; out.push(`<rect x="${sx}" y="${sy + 220}" width="${ww}" height="20" fill="${col}"/>`); sx += ww; }
  out.push('</g>');
  let lx = M + 30;
  for (const [, col, lab] of segs) { out.push(`<rect x="${lx}" y="${sy + 254}" width="14" height="14" rx="3" fill="${col}"/>`); out.push(t(lx + 20, sy + 267, lab, { size: 16, w: 700, fill: C.bg, font: MONO })); lx += lab.length * 10 + 44; }
  out.push(t(M + 30, sy + 302, '«1.85M tokens pensando en silencio.»', { size: 18, w: 600, fill: C.bg, extra: 'font-style="italic"' }));

  // Card B: biggest burrada
  out.push(`<rect x="${rx2}" y="${sy}" width="${colW}" height="${sh}" rx="30" fill="${C.muse}"/>`);
  out.push(t(rx2 + 30, sy + 50, 'MAYOR BURRADA #1', { size: 20, w: 800, fill: C.lime, ls: 3, font: MONO }));
  out.push(place(rx2 + colW - 94, sy + 24, 64, museIcon('mCard')));
  out.push(t(rx2 + 30, sy + 116, 'CSS QUE', { size: 46, w: 900, fill: '#FFFFFF', ls: -1.5 }));
  out.push(t(rx2 + 30, sy + 162, 'NO CENTRA', { size: 46, w: 900, fill: '#FFFFFF', ls: -1.5 }));
  out.push(`<rect x="${rx2 + 30}" y="${sy + 178}" width="232" height="36" rx="18" fill="${C.lime}"/>`);
  out.push(t(rx2 + 146, sy + 203, rage.metricsBadge.replace(' seguidos', ''), { size: 18, w: 800, fill: C.bg, anchor: 'middle', font: MONO }));
  out.push(t(rx2 + 30, sy + 248, '"sigue fallando el CSS"', { size: 19, w: 600, fill: '#DCE6FF', font: MONO }));
  out.push(t(rx2 + 30, sy + 274, '→ "ARREGLA ESTO YA"', { size: 19, w: 800, fill: '#FFFFFF', font: MONO }));
  out.push(t(rx2 + 30, sy + 310, '«Locura: pedir 7 veces el mismo CSS.»', { size: 17, w: 600, fill: '#DCE6FF', extra: 'font-style="italic"' }));

  // ---------- Archetype band ----------
  const ay = 1552, ah = 210;
  out.push(`<rect x="${M}" y="${ay}" width="${W - 2 * M}" height="${ah}" rx="30" fill="${C.card}" stroke="${C.line}" stroke-width="2"/>`);
  out.push(`<path d="M${M} ${ay + 30} A30 30 0 0 1 ${M + 30} ${ay} L${M + 300} ${ay} L${M + 220} ${ay + ah} L${M + 30} ${ay + ah} A30 30 0 0 1 ${M} ${ay + ah - 30} Z" fill="${C.gViolet}"/>`);
  out.push(iconAt(M + 26, ay + 22, 92, 'chaos', C.bg));
  out.push(t(M + 28, ay + 160, `TOP ${arche.rarePercentage}%`, { size: 40, w: 900, fill: C.bg, ls: -1 }));
  out.push(t(M + 28, ay + 190, 'ARQUETIPO', { size: 16, w: 800, fill: C.bg, ls: 3, font: MONO }));
  out.push(t(M + 300, ay + 62, arche.title.toUpperCase(), { size: 42, w: 900, ls: -1 }));
  const eqIcons = { quijote: ['book', C.lime, 'Quijotes'], coffee: ['coffee', C.orange, 'Cafés'], a4: ['paper', '#FFFFFF', 'A4'], harrypotter: ['wand', C.gViolet, 'Sagas HP'] };
  eq.slice(0, 4).forEach((e, i) => {
    const [icn, col, lab] = eqIcons[e.id] || ['paper', C.ink, e.label];
    const ex = M + 284 + i * 168, ey = ay + 94;
    out.push(`<rect x="${ex}" y="${ey}" width="152" height="92" rx="18" fill="${C.bg}" stroke="${col}" stroke-width="2"/>`);
    out.push(iconAt(ex + 12, ey + 14, 36, icn, col));
    out.push(t(ex + 54, ey + 44, e.value, { size: 27, w: 900, fill: col === '#FFFFFF' ? C.ink : col }));
    out.push(t(ex + 14, ey + 78, lab.toUpperCase(), { size: 16, w: 700, fill: C.mute, font: MONO, ls: 1 }));
  });

  // ---------- Footer ----------
  const fy = 1800;
  out.push(t(M, fy + 50, 'AI WRAPPED 2026', { size: 34, w: 900, ls: -0.5 }));
  out.push(t(M, fy + 84, 'wrapped · tokens · burradas', { size: 17, w: 500, fill: C.mute, font: MONO }));
  const md = w.schedule.monthlyDistribution, mx = Math.max(...md.map((m) => m.tokens));
  const wcols = [C.lime, C.orange, C.gBlue, C.gViolet];
  md.forEach((m, i) => {
    const h = 10 + 70 * Math.sqrt(m.tokens / mx);
    out.push(`<rect x="${400 + i * 20}" y="${fy + 90 - h}" width="12" height="${h}" rx="6" fill="${wcols[i % 4]}"/>`);
  });
  ['claude', 'chatgpt', 'gemini', 'muse'].forEach((p, i) => out.push(place(W - M - 4 * 58 + i * 58 + 6, fy + 38, 50, brandIcon(p, `ft${p}`))));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join('\n')}</svg>`;
}

export function renderPosterPng(outPath = DEFAULT_OUT) {
  const wrapped = generateWrapped(getDemoConversations());
  const svg = buildPosterSvg(wrapped);
  const dir = mkdtempSync(join(tmpdir(), 'ai-wrapped-'));
  const tmpSvgPath = join(dir, 'poster.svg');
  writeFileSync(tmpSvgPath, svg);
  try {
    execFileSync('rsvg-convert', ['-w', '1080', '-h', '1920', '-o', outPath, tmpSvgPath]);
  } finally {
    unlinkSync(tmpSvgPath);
    rmdirSync(dir);
  }
  return outPath;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = renderPosterPng(process.argv[2] ? resolve(process.argv[2]) : DEFAULT_OUT);
  console.log(`✓ Poster PNG → ${out}`);
}
