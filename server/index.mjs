import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { PROVIDERS, PROVIDER_ORDER, normalizeProviderId, maskSecret, WRAPPED_YEAR } from '../shared/contracts.mjs';
import { generateWrapped } from '../engine/analyzer.mjs';
import { getDemoConversations, getDemoAccountMetadata } from '../engine/demo-data.mjs';
import { estimateMessageTokens } from '../engine/tokenizer.mjs';
import { parseExportPayload, verifyApiConnection } from './connectors/index.mjs';
import { createStore } from './store.mjs';

const BODY_LIMIT = 25 * 1024 * 1024;
const demoProviders = PROVIDER_ORDER.filter(provider => provider !== 'local');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

function readBody(request) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    let exceeded = Number(request.headers['content-length']) > BODY_LIMIT;
    const tooLarge = () => reject(httpError(413, 'El cuerpo supera el límite de 25 MB.'));
    if (exceeded) tooLarge();
    request.on('data', chunk => {
      if (exceeded) return;
      size += chunk.length;
      if (size > BODY_LIMIT) {
        exceeded = true;
        chunks.length = 0;
        tooLarge();
      } else {
        chunks.push(chunk);
      }
    });
    request.on('error', () => reject(httpError(400, 'No se pudo leer el cuerpo.')));
    request.on('end', () => {
      if (exceeded) return;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
        resolveBody(body);
      } catch {
        reject(httpError(400, 'El cuerpo debe ser un objeto JSON válido.'));
      }
    });
  });
}

function providerId(value, special) {
  if (value === special) return value;
  const provider = normalizeProviderId(value);
  if (provider === 'local' && value !== 'local') throw httpError(400, 'Proveedor no válido.');
  return provider;
}

function accountSummary(account, conversations) {
  const stats = { conversationCount: conversations.length, messageCount: 0, totalTokens: 0 };
  for (const conversation of conversations) {
    stats.messageCount += conversation.messages.length;
    for (const message of conversation.messages) stats.totalTokens += message.totalTokens ?? estimateMessageTokens(message).totalTokens;
  }
  return { ...account, ...stats };
}

function accountFor(provider, mode, body, details = {}) {
  const subscription = Number(body.subscriptionMonthlyUsd ?? details.subscriptionMonthlyUsd ?? PROVIDERS[provider].defaultSubscriptionUsd);
  if (!Number.isFinite(subscription) || subscription < 0) throw httpError(400, 'El coste de suscripción no es válido.');
  const key = typeof body.apiKey === 'string' && mode === 'api' ? body.apiKey.trim() : '';
  const safeText = value => String(value ?? '').replaceAll(key || '\u0000', key ? maskSecret(key) : '');
  return {
    id: mode === 'demo' ? (details.id ?? `demo-${provider}`) : randomUUID(),
    provider, mode,
    label: safeText(body.label ?? details.label ?? PROVIDERS[provider].shortName),
    handle: safeText(body.handle ?? details.handle ?? ''),
    subscriptionMonthlyUsd: subscription,
    maskedKey: maskSecret(key),
    connectedAt: new Date().toISOString(),
    ...(details.verifiedOnline === undefined ? {} : { verifiedOnline: details.verifiedOnline }),
    ...(details.note === undefined ? {} : { note: safeText(details.note) })
  };
}

function contained(directory, candidate) {
  const fromRoot = relative(directory, candidate);
  return fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot);
}

async function serveStatic(response, root, pathname, headOnly) {
  const section = pathname.split('/')[1];
  const shared = section === 'engine' || section === 'shared';
  const allowed = ['css', 'js', 'assets', 'engine', 'shared'];
  if (pathname !== '/' && !allowed.includes(section)) throw httpError(404, 'Recurso no encontrado.');
  const directory = resolve(root, pathname === '/' ? 'public' : shared ? section : `public/${section}`);
  const target = resolve(directory, pathname === '/' ? 'index.html' : pathname.slice(section.length + 2));
  if (!contained(directory, target)) throw httpError(403, 'Ruta no permitida.');
  try {
    const [actualRoot, actualDirectory, actualTarget] = await Promise.all([realpath(root), realpath(directory), realpath(target)]);
    if (!contained(actualRoot, actualDirectory) || !contained(actualDirectory, actualTarget)) throw httpError(403, 'Ruta no permitida.');
    const contents = await readFile(actualTarget);
    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(target)] ?? 'application/octet-stream',
      'Content-Length': contents.length
    });
    response.end(headOnly ? undefined : contents);
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw httpError(404, 'Recurso no encontrado.');
    throw error;
  }
}

export function createServer({ store, stateFilePath, inMemory, rootDir } = {}) {
  const root = resolve(rootDir ?? fileURLToPath(new URL('../', import.meta.url)));
  const db = store ?? createStore({ stateFilePath: stateFilePath ?? resolve(root, '.data/state.json'), inMemory });

  async function connectDemo(provider, body = {}) {
    const account = accountFor(provider, 'demo', body, getDemoAccountMetadata(provider));
    const conversations = getDemoConversations(provider);
    const summary = accountSummary(account, conversations);
    await db.upsertAccount(summary, conversations);
    return summary;
  }

  return http.createServer(async (request, response) => {
    try {
      const [rawPath, ...query] = request.url.split('?');
      let pathname;
      try {
        pathname = decodeURIComponent(rawPath);
      } catch {
        throw httpError(400, 'Ruta no válida.');
      }
      if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\u0000')) throw httpError(400, 'Ruta no válida.');
      if (pathname.split('/').some(part => part === '..')) throw httpError(403, 'Ruta no permitida.');
      const params = new URLSearchParams(query.join('?'));
      const method = request.method;
      if (!pathname.startsWith('/api/')) {
        if (method !== 'GET' && method !== 'HEAD') throw httpError(404, 'Recurso no encontrado.');
        await serveStatic(response, root, pathname, method === 'HEAD');
        return;
      }
      if (method === 'GET' && pathname === '/api/health') {
        return json(response, 200, { ok: true, year: WRAPPED_YEAR });
      }
      if (method === 'GET' && pathname === '/api/providers') {
        return json(response, 200, { providers: PROVIDER_ORDER.map(id => PROVIDERS[id]) });
      }
      await db.load();
      if (method === 'GET' && pathname === '/api/accounts') {
        return json(response, 200, { accounts: db.getAccounts() });
      }
      if (method === 'POST' && pathname === '/api/accounts/connect') {
        const body = await readBody(request);
        const provider = providerId(body.provider, 'all');
        if (body.mode === 'demo') {
          const accounts = [];
          for (const id of provider === 'all' ? demoProviders : [provider]) accounts.push(await connectDemo(id, body));
          return json(response, 200, { accounts, account: accounts.length === 1 ? accounts[0] : undefined });
        }
        if (body.mode !== 'api' || provider === 'all') throw httpError(400, 'Selecciona un modo y proveedor válidos.');
        const verification = await verifyApiConnection(provider, { apiKey: body.apiKey });
        if (!verification.ok) throw httpError(400, verification.note);
        const account = accountFor(provider, 'api', body, verification);
        const conversations = body.includeSampleSync === true ? getDemoConversations(provider) : [];
        const summary = accountSummary(account, conversations);
        await db.upsertAccount(summary, conversations);
        return json(response, 200, { account: summary, accounts: [summary] });
      }
      if (method === 'DELETE' && /^\/api\/accounts\/[^/]+$/.test(pathname)) {
        const removed = await db.removeAccount(pathname.slice('/api/accounts/'.length));
        if (removed === false) throw httpError(404, 'Cuenta no encontrada.');
        return json(response, 200, { ok: true, accounts: db.getAccounts() });
      }
      if (method === 'POST' && pathname === '/api/import') {
        const body = await readBody(request);
        const provider = providerId(body.provider ?? 'auto', 'auto');
        const accountId = randomUUID();
        let parsed;
        try {
          parsed = parseExportPayload(provider, body.payload, { accountId, filename: String(body.filename ?? '') });
        } catch {
          throw httpError(400, 'No se pudo leer la exportación JSON o JSONL.');
        }
        if (!parsed.conversations.length) throw httpError(400, 'La exportación no contiene conversaciones válidas.');
        const account = accountSummary({
          ...accountFor(parsed.provider, 'export', body, { label: body.filename }),
          id: accountId
        }, parsed.conversations);
        await db.upsertAccount(account, parsed.conversations);
        return json(response, 200, { provider: parsed.provider, account, conversationCount: account.conversationCount });
      }
      if (method === 'POST' && pathname === '/api/demo/load-all') {
        await readBody(request);
        const accounts = [];
        for (const provider of demoProviders) accounts.push(await connectDemo(provider));
        return json(response, 200, { accounts });
      }
      if (method === 'POST' && pathname === '/api/reset') {
        await readBody(request);
        await db.reset();
        return json(response, 200, { ok: true, accounts: [] });
      }
      if (method === 'GET' && pathname === '/api/wrapped') {
        const provider = providerId(params.get('provider') ?? 'all', 'all');
        const year = Number(params.get('year') ?? WRAPPED_YEAR);
        if (!Number.isInteger(year) || year < 1 || year > 9999) throw httpError(400, 'Año no válido.');
        const conversations = db.getConversations({ provider });
        const accounts = db.getAccounts().filter(account => provider === 'all' || account.provider === provider);
        return json(response, 200, generateWrapped(conversations, { provider, year, userName: params.get('userName') ?? undefined, accounts }));
      }
      if (method === 'GET' && pathname === '/api/conversations') {
        const provider = providerId(params.get('provider') ?? 'all', 'all');
        const limit = Number(params.get('limit') ?? 50);
        if (!Number.isSafeInteger(limit) || limit < 0) throw httpError(400, 'Límite no válido.');
        return json(response, 200, { conversations: db.getConversations({ provider, limit, search: params.get('search') }) });
      }
      throw httpError(404, 'Recurso no encontrado.');
    } catch (error) {
      const status = error.status ?? (error.code === 'EACCES' ? 403 : 500);
      json(response, status, { error: error.status ? error.message : 'No se pudo procesar la solicitud.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createServer().listen(Number(process.env.PORT) || 3456, '127.0.0.1');
}
