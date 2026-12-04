import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { createServer } from '../server/index.mjs';

const server = createServer({ inMemory: true });
const providers = ['chatgpt', 'claude', 'gemini', 'muse'];
let origin;

before(async () => {
  try {
    await new Promise((resolve, reject) => {
      const onError = error => reject(error);
      server.once('error', onError);
      server.listen(0, '127.0.0.1', () => {
        server.off('error', onError);
        resolve();
      });
    });
    origin = `http://127.0.0.1:${server.address().port}`;
  } catch (error) {
    if (!['EPERM', 'EACCES'].includes(error.code)) throw error;
  }
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close(error => {
      if (error && error.code !== 'ERR_SERVER_NOT_RUNNING') reject(error);
      else resolve();
    });
    server.closeIdleConnections?.();
  });
});

async function request(path, { method = 'GET', body } = {}) {
  const serialized = body === undefined ? undefined : JSON.stringify(body);
  const headers = serialized === undefined ? {} : { 'content-type': 'application/json' };
  if (origin) {
    const response = await fetch(origin + path, { method, headers, body: serialized });
    return { status: response.status, type: response.headers.get('content-type'), text: await response.text() };
  }
  const req = Object.assign(Readable.from(serialized === undefined ? [] : [Buffer.from(serialized)]), {
    method, url: path, headers
  });
  const result = {};
  const res = {
    writeHead(status, responseHeaders) {
      result.status = status;
      result.type = responseHeaders['Content-Type'];
    },
    end(content) {
      result.text = content?.toString() ?? '';
    }
  };
  await server.listeners('request')[0](req, res);
  assert.ok(result.status, 'The request handler must produce a response');
  return result;
}

async function json(path, options) {
  const response = await request(path, options);
  assert.equal(response.status, 200, `${path}: ${response.text}`);
  assert.match(response.type, /^application\/json/);
  return JSON.parse(response.text);
}

test('health and provider catalog are available before accounts are added', async () => {
  assert.deepEqual(await json('/api/health'), { ok: true, year: 2026 });
  const catalog = await json('/api/providers');
  assert.deepEqual(catalog.providers.map(provider => provider.id).sort(), [...providers, 'local'].sort());
  assert.deepEqual(await json('/api/accounts'), { accounts: [] });
});

test('load-all adds four demo accounts and wrapped reports support provider filtering', async () => {
  const loaded = await json('/api/demo/load-all', { method: 'POST' });
  assert.deepEqual(loaded.accounts.map(account => account.provider).sort(), providers);
  assert.ok(loaded.accounts.every(account => account.mode === 'demo' && account.conversationCount > 0));
  assert.deepEqual((await json('/api/accounts')).accounts, loaded.accounts);

  const full = await json('/api/wrapped');
  assert.equal(full.isEmpty, false);
  assert.deepEqual(full.providers.map(provider => provider.id).sort(), providers);
  assert.ok(full.biggestTokenMessage && full.topBurrada);
  const claude = await json('/api/wrapped?provider=claude');
  assert.deepEqual(claude.providers.map(provider => provider.id), ['claude']);
  assert.ok(claude.totals.totalTokens > 0 && claude.totals.totalTokens < full.totals.totalTokens);
  assert.equal(claude.biggestTokenMessage.provider, 'claude');
});

test('imports ChatGPT and Claude exports and searches conversations by message content', async () => {
  for (const provider of ['chatgpt', 'claude']) {
    const filename = `${provider}-export.json`;
    const payload = await readFile(new URL(`../fixtures/${filename}`, import.meta.url), 'utf8');
    const imported = await json('/api/import', { method: 'POST', body: { provider: 'auto', filename, payload } });
    assert.equal(imported.provider, provider);
    assert.equal(imported.account.provider, provider);
    assert.equal(imported.account.mode, 'export');
    assert.equal(imported.conversationCount, 1);
    assert.equal(imported.account.messageCount, 2);
    assert.ok(imported.account.totalTokens > 0);
  }
  const { conversations } = await json('/api/conversations?search=presidir%20el%20jurado');
  assert.equal(conversations.length, 1);
  assert.equal(conversations[0].title, 'Croquetómetro de madrugada');
  assert.deepEqual(await json('/api/conversations?search=sin-coincidencias-5294'), { conversations: [] });
});

test('API connection redacts a synthetic key and account deletion removes it from the store', async () => {
  const apiKey = 'sk-test-EXAMPLE-2026';
  const response = await request('/api/accounts/connect', {
    method: 'POST',
    body: { provider: 'chatgpt', mode: 'api', apiKey, label: `Pruebas ${apiKey}`, handle: apiKey, includeSampleSync: true }
  });
  assert.ok(!response.text.includes(apiKey), 'The response must redact the API key');
  assert.equal(response.status, 200);
  const { account } = JSON.parse(response.text);
  assert.equal(account.mode, 'api');
  assert.equal(account.maskedKey, 'sk-***2026');
  assert.ok(account.conversationCount > 0);
  const list = await request('/api/accounts');
  assert.ok(!list.text.includes(apiKey), 'The account list must redact the API key');
  assert.ok(JSON.parse(list.text).accounts.some(entry => entry.id === account.id));

  const removed = await json(`/api/accounts/${account.id}`, { method: 'DELETE' });
  assert.equal(removed.ok, true);
  assert.ok(removed.accounts.every(entry => entry.id !== account.id));
  const { conversations } = await json('/api/conversations?provider=chatgpt&limit=1000');
  assert.ok(conversations.length > 0);
  assert.ok(conversations.every(entry => entry.accountId !== account.id));
  assert.equal((await request(`/api/accounts/${account.id}`, { method: 'DELETE' })).status, 404);
});

test('serves the entry point and ESM modules', async () => {
  const index = await request('/');
  assert.equal(index.status, 200);
  assert.match(index.type, /^text\/html/);
  assert.match(index.text, /AI Wrapped 2026/i);
  for (const [path, content] of [
    ['/shared/contracts.mjs', 'export const WRAPPED_YEAR'],
    ['/engine/analyzer.mjs', 'export function generateWrapped']
  ]) {
    const module = await request(path);
    assert.equal(module.status, 200);
    assert.match(module.type, /javascript/);
    assert.ok(module.text.includes(content));
  }
});

test('blocks literal and encoded attempts to traverse into package.json', async () => {
  // WHATWG URL normalizes /../ before fetch sends it. The encoded slash reaches the server.
  const literal = await request('/../package.json');
  assert.ok([400, 403, 404].includes(literal.status));
  const encoded = await request('/js/..%2f..%2fpackage.json');
  assert.ok([400, 403, 404].includes(encoded.status));
  assert.ok(!encoded.text.includes('"scripts"'));
});
