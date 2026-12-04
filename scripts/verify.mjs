#!/usr/bin/env node
// Verificación integral zero-dep de AI Wrapped 2026.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const G = '\x1b[32m', R = '\x1b[31m', Y = '\x1b[33m', B = '\x1b[1m', X = '\x1b[0m';
const results = [];
const ok = (name, detail = '') => results.push({ pass: true, name, detail });
const fail = (name, detail = '') => results.push({ pass: false, name, detail });
const warn = (name, detail = '') => results.push({ pass: true, warn: true, name, detail });

async function step(name, fn) {
  try { const d = await fn(); ok(name, d ?? ''); }
  catch (error) { fail(name, error?.message ?? String(error)); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

function collect(dir) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return [];
  const out = [];
  for (const entry of readdirSync(abs)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const p = join(abs, entry);
    if (statSync(p).isDirectory()) out.push(...collect(relative(ROOT, p)));
    else if (/\.(mjs|js)$/.test(entry)) out.push(relative(ROOT, p));
  }
  return out;
}

// a. Sintaxis
const files = ['shared', 'engine', 'server', 'public/js', 'scripts', 'tests'].flatMap(collect);
let syntaxErrors = 0;
for (const file of files) {
  try { execFileSync(process.execPath, ['--check', join(ROOT, file)], { stdio: 'pipe' }); }
  catch (error) { syntaxErrors++; fail(`node --check ${file}`, String(error.stderr || error.message).split('\n').slice(0, 4).join(' ')); }
}
if (!syntaxErrors) ok(`Sintaxis OK en ${files.length} archivos JS/MJS`);

// b. Motor
await step('Motor: generateWrapped con datos demo', async () => {
  const { generateWrapped } = await import('../engine/analyzer.mjs');
  const { getDemoConversations } = await import('../engine/demo-data.mjs');
  const w = generateWrapped(getDemoConversations('all'));
  const providers = (w.providers ?? []).filter(p => (p.totalTokens ?? p.tokens ?? 1) > 0);
  assert(providers.length >= 4, `se esperaban 4 proveedores, hay ${providers.length}`);
  assert(w.biggestTokenMessage?.totalTokens > 0, 'biggestTokenMessage.totalTokens debe ser > 0');
  assert(w.burradas?.length >= 5, `burradas.length=${w.burradas?.length} (< 5)`);
  assert(w.totals?.roiMultiplier > 1, `roiMultiplier=${w.totals?.roiMultiplier} (<= 1)`);
  const s = JSON.stringify(w);
  assert(!/\bNaN\b/.test(s), 'el JSON serializado contiene NaN');
  return `${providers.length} proveedores · ${w.burradas.length} burradas · ROI x${w.totals.roiMultiplier}`;
});

// c. index.html
await step('index.html: recursos locales existen', async () => {
  const indexPath = join(ROOT, 'public/index.html');
  assert(existsSync(indexPath), 'FALTA public/index.html');
  const html = readFileSync(indexPath, 'utf8');
  const refs = [...html.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)].map(m => m[1])
    .filter(u => !/^(https?:|\/\/|data:|#|mailto:)/i.test(u));
  const missing = [];
  for (const ref of refs) {
    const clean = ref.split(/[?#]/)[0].replace(/^\.?\//, '');
    const candidates = clean.startsWith('shared/') || clean.startsWith('engine/') ? [join(ROOT, clean)] : [join(ROOT, 'public', clean)];
    if (!candidates.some(existsSync)) missing.push(ref);
  }
  assert(!missing.length, `faltan: ${missing.join(', ')}`);
  return `${refs.length} referencias locales`;
});

// d. Servidor
const STATIC = ['/', '/css/tokens.css', '/css/styles.css', '/css/slides.css', '/js/app.js', '/js/icons.js', '/js/slides.js', '/js/poster-export.js', '/shared/contracts.mjs', '/engine/analyzer.mjs'];

async function viaHandler(server, method, path, body) {
  // Fallback sin socket: invoca el listener 'request' con objetos simulados.
  const { Readable, Writable } = await import('node:stream');
  const payload = body ? Buffer.from(JSON.stringify(body)) : Buffer.alloc(0);
  const req = Readable.from(payload.length ? [payload] : []);
  Object.assign(req, { method, url: path, headers: { 'content-length': String(payload.length) } });
  return new Promise(res => {
    const chunks = []; let status = 0;
    const out = new Writable({ write(c, _e, cb) { chunks.push(Buffer.from(c)); cb(); } });
    out.writeHead = (s) => { status = s; return out; };
    const end = out.end.bind(out);
    out.end = (c) => { if (c) chunks.push(Buffer.from(c)); end(); res({ status, text: Buffer.concat(chunks).toString('utf8') }); };
    server.emit('request', req, out);
  });
}

await step('Servidor: estáticos + demo/load-all → wrapped', async () => {
  const { createServer } = await import('../server/index.mjs');
  const server = createServer({ inMemory: true });
  let request;
  let mode = 'HTTP';
  try {
    await new Promise((res, rej) => { server.once('error', rej); server.listen(0, '127.0.0.1', res); });
    const base = `http://127.0.0.1:${server.address().port}`;
    request = async (method, path, body) => {
      const r = await fetch(base + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, text: await r.text() };
    };
  } catch (error) {
    if (!['EPERM', 'EACCES'].includes(error.code)) throw error;
    warn(`No se pudo abrir puerto (${error.code}); usando handler directo`);
    mode = 'handler';
    request = (m, p, b) => viaHandler(server, m, p, b);
  }
  try {
    const bad = [];
    for (const path of STATIC) { const r = await request('GET', path); if (r.status !== 200) bad.push(`${path}→${r.status}`); }
    assert(!bad.length, `estáticos fallidos: ${bad.join(', ')}`);
    const load = await request('POST', '/api/demo/load-all', {});
    assert(load.status === 200, `load-all → ${load.status}`);
    const wr = await request('GET', '/api/wrapped');
    assert(wr.status === 200, `wrapped → ${wr.status}`);
    const data = JSON.parse(wr.text);
    assert(data.totals?.totalTokens > 0, 'wrapped sin tokens tras load-all');
    return `${mode}: ${STATIC.length} estáticos + roundtrip API`;
  } finally {
    if (server.listening) await new Promise(res => server.close(res));
  }
});

// e. Resumen
console.log(`\n${B}AI Wrapped 2026 — verificación${X}\n`);
for (const r of results) {
  const icon = r.pass ? (r.warn ? `${Y}⚠${X}` : `${G}✔${X}`) : `${R}✘${X}`;
  console.log(` ${icon} ${r.name}${r.detail ? `  ${r.pass ? '\x1b[2m' : R}${r.detail}${X}` : ''}`);
}
const failed = results.filter(r => !r.pass).length;
console.log(failed ? `\n${R}${B}${failed} comprobación(es) fallida(s)${X}\n` : `\n${G}${B}Todo verde ✔${X}\n`);
process.exit(failed ? 1 : 0);
