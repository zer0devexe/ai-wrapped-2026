#!/usr/bin/env node
// Zero-dependency static build for Vercel: assembles dist/ from public/, shared/, engine/.
import { existsSync, rmSync, mkdirSync, cpSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const red = (s) => `\x1b[31m${s}\x1b[0m`;
const copied = [];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

function copyDir(src, dest) {
  const from = join(root, src);
  if (!existsSync(from)) throw new Error(`Missing required directory: ${src}`);
  cpSync(from, join(dist, dest), { recursive: true });
  copied.push(`${src}/ -> dist/${dest}`);
}
function copyOptional(src, dest) {
  const from = join(root, src);
  if (!existsSync(from)) return;
  copyFileSync(from, join(dist, dest));
  copied.push(`${src} -> dist/${dest}`);
}

try {
  copyDir('public', '');
  copyDir('shared', 'shared');
  copyDir('engine', 'engine');
  copyOptional('ai-wrapped-2026-wrapped.png', 'ai-wrapped-2026-wrapped.png');
  copyOptional('ai-wrapped.html', 'standalone.html');

  const required = [
    'index.html', 'js/app.js', 'js/icons.js',
    'assets/claude-logo.png', 'assets/muse-logo.png',
    'shared/contracts.mjs', 'engine/analyzer.mjs',
  ];
  const missing = required.filter((f) => !existsSync(join(dist, f)));
  if (missing.length) throw new Error(`Missing output files:\n  - ${missing.map((f) => 'dist/' + f).join('\n  - ')}`);

  console.log(green('✔ Vercel build complete'));
  for (const c of copied) console.log(green(`  • ${c}`));
  console.log(green(`  ✔ verified ${required.length} key output files`));
} catch (err) {
  console.error(red(`✖ Build failed: ${err.message}`));
  process.exit(1);
}
