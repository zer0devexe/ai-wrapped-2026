import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { detectProviderFormat, parseExportPayload, verifyApiConnection } from '../server/connectors/index.mjs';

const fixtures = {
  chatgpt: conversation => {
    assert.equal(conversation.createdAt, '2026-04-17T03:12:00.000Z');
    assert.equal(conversation.model, 'o3-pro');
    assert.equal(conversation.messages[1].id, 'respuesta-final');
    assert.match(conversation.messages[0].content, /ranking de croquetas/);
  },
  claude: conversation => {
    assert.match(conversation.title, /huerto comunitario/);
    assert.match(conversation.messages[1].content, /equipo\.\nApunta/);
  },
  muse: conversation => {
    const [prompt, reply] = conversation.messages;
    assert.equal(prompt.inputTokens, 43);
    assert.equal(reply.outputTokens, 74);
    assert.equal(reply.reasoningTokens, 159);
    assert.equal(reply.totalTokens, 233);
  },
  gemini: conversation => {
    assert.match(conversation.messages[0].content, /melocotones/);
    assert.equal(conversation.messages[1].reasoningTokens, 42);
    assert.equal(conversation.messages[1].totalTokens, 97);
  }
};

for (const [provider, verify] of Object.entries(fixtures)) {
  test(`auto-detects and normalizes the ${provider} JSON export`, async () => {
    const filename = `${provider}-export.json`;
    const payload = await readFile(new URL(`../fixtures/${filename}`, import.meta.url), 'utf8');
    assert.equal(detectProviderFormat(payload), provider);
    const parsed = parseExportPayload('auto', payload, { filename, accountId: 'fixture-account' });
    assert.equal(parsed.provider, provider);
    assert.equal(parsed.conversations.length, 1);
    const [conversation] = parsed.conversations;
    assert.equal(conversation.provider, provider);
    assert.equal(conversation.accountId, 'fixture-account');
    assert.deepEqual(conversation.messages.map(message => message.role), ['user', 'assistant']);
    assert.ok(conversation.messages.every(message => message.totalTokens > 0 && message.provider === provider));
    verify(conversation);
  });
}

test('normalizes CLI JSONL sessions and attaches token usage events', () => {
  const timestamp = '2026-07-14T11:00:00.000Z';
  const lines = [
    { type: 'session_meta', payload: { id: 'terminal-42' } },
    { type: 'turn_context', payload: { model: 'local-cli' } },
    { type: 'event_msg', timestamp, payload: { type: 'user_message', message: 'Revisa la tabla de turnos.' } },
    { type: 'response_item', timestamp, payload: { role: 'assistant', content: [{ type: 'output_text', text: 'Hay dos turnos solapados.' }] } },
    { type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { output_tokens: 15, reasoning_tokens: 8, total_tokens: 23 } } } }
  ];
  const payload = '\uFEFF' + lines.map(line => JSON.stringify(line)).join('\r\n') + '\r\n';
  assert.equal(detectProviderFormat(payload, 'terminal.jsonl'), 'local');
  const parsed = parseExportPayload('auto', payload, { filename: 'terminal.jsonl' });
  assert.equal(parsed.provider, 'local');
  assert.equal(parsed.conversations.length, 1);
  const [conversation] = parsed.conversations;
  assert.equal(conversation.id, 'terminal-42');
  assert.equal(conversation.createdAt, timestamp);
  assert.deepEqual(conversation.messages.map(message => message.role), ['user', 'assistant']);
  assert.equal(conversation.messages[1].totalTokens, 23);
});

test('verifyApiConnection validates synthetic secrets without returning them', async () => {
  const examples = {
    chatgpt: 'sk-test-EXAMPLE-2026',
    claude: 'sk-ant-test-EXAMPLE-2026',
    muse: 'muse-test-EXAMPLE-2026',
    gemini: 'AIzaSyntheticTestExample2026'
  };
  for (const [provider, apiKey] of Object.entries(examples)) {
    const result = await verifyApiConnection(provider, { apiKey: ` ${apiKey} ` });
    assert.equal(result.ok, true, provider);
    assert.equal(result.verifiedOnline, false, provider);
    assert.ok(!JSON.stringify(result).includes(apiKey), provider);
  }
  const apiKey = 'invalid-synthetic-credential';
  for (const provider of ['chatgpt', 'local']) {
    const result = await verifyApiConnection(provider, { apiKey });
    assert.equal(result.ok, false, provider);
    assert.ok(!JSON.stringify(result).includes(apiKey), provider);
  }
});
