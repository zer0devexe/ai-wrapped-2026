import test from 'node:test';
import assert from 'node:assert/strict';
import { BURRADA_CATEGORIES } from '../shared/contracts.mjs';
import { estimateTokens, estimateMessageTokens, calculateMessageCostUsd } from '../engine/tokenizer.mjs';
import { detectBurradas } from '../engine/burradas.mjs';
import { analyzePoliteness, classifyArchetype } from '../engine/personas.mjs';
import { getDemoConversations } from '../engine/demo-data.mjs';
import { generateWrapped } from '../engine/analyzer.mjs';

const providers = ['chatgpt', 'claude', 'gemini', 'muse'];
const timestamp = '2026-03-10T12:00:00Z';
const user = (content, attributes = {}) => ({ role: 'user', content, timestamp, ...attributes });
const conversation = (id, messages, model = 'gpt-4o') => ({
  id, provider: 'chatgpt', title: id, model, createdAt: timestamp, messages
});

test('estimateTokens handles whitespace, prose, code and Unicode', () => {
  assert.equal(estimateTokens(' \n\t'), 0);
  assert.equal(estimateTokens('hola mundo'), 3);
  assert.ok(estimateTokens('漢字 🦉') >= 4);
  assert.ok(estimateTokens('const x = [1, 2];') > estimateTokens('const x'));
});

test('estimateMessageTokens accounts for role and explicit usage', () => {
  assert.deepEqual(estimateMessageTokens(user('hola mundo')), {
    inputTokens: 3, outputTokens: 0, reasoningTokens: 0, totalTokens: 3
  });
  assert.deepEqual(estimateMessageTokens({ role: 'assistant', content: 'hola mundo' }), {
    inputTokens: 0, outputTokens: 3, reasoningTokens: 0, totalTokens: 3
  });
  assert.deepEqual(estimateMessageTokens({ role: 'assistant', totalTokens: 142 }), {
    inputTokens: 0, outputTokens: 142, reasoningTokens: 0, totalTokens: 142
  });
  assert.deepEqual(estimateMessageTokens({ inputTokens: 0, outputTokens: 6, reasoningTokens: 14, totalTokens: 4 }), {
    inputTokens: 0, outputTokens: 6, reasoningTokens: 14, totalTokens: 20
  });
});

test('calculateMessageCostUsd applies model rates and honors recorded cost', () => {
  const message = {
    provider: 'chatgpt', model: 'gpt-4o',
    inputTokens: 1_000_000, outputTokens: 1_000_000, reasoningTokens: 1_000_000
  };
  assert.equal(calculateMessageCostUsd(message), 22.5);
  assert.equal(calculateMessageCostUsd({ ...message, costUsd: 4.12 }), 4.12);
});

const cases = {
  googleable: conversation('capital', [user('¿Cuál es la capital de Francia?')]),
  rage_loop: conversation('furia', [user('Sigue sin funcionar'), user('Otra vez mal'), user('NO FUNCIONA!!')]),
  late_night_3am: conversation('madrugada', [user('Revisemos el resumen', { timestamp: '2026-03-10T03:20:00+01:00' })]),
  bible_monologue: conversation('monólogo', [user('necesito los datos del informe mensual con todos los totales '.repeat(20))]),
  overkill_model: conversation('exceso', [user('Resume el título'), { role: 'assistant', outputTokens: 3001 }], 'o3-pro'),
  existential_chaos: conversation('caos', [user('Finge que eres mi gato')])
};
for (const category of Object.keys(BURRADA_CATEGORIES)) {
  test(`detectBurradas recognizes ${category}`, () => {
    const item = detectBurradas([cases[category]]).find(entry => entry.category === category);
    assert.ok(item);
    assert.equal(item.categoryLabel, BURRADA_CATEGORIES[category].label);
    assert.ok(item.severityScore > 25 && item.severityScore <= 100);
    assert.ok(item.tokensWasted > 0);
  });
}

test('detectBurradas handles empty input and a single polite prompt', () => {
  assert.deepEqual(detectBurradas([]), []);
  const [honor, extra] = detectBurradas([conversation('cortesía', [user('Gracias, por favor revisa el resumen.')])]);
  assert.equal(honor.metricsBadge, 'La Burrada de Honor');
  assert.equal(honor.severityScore, 25);
  assert.equal(extra, undefined);
});

test('analyzePoliteness counts user messages and identifies repeated phrases', () => {
  const result = analyzePoliteness([conversation('cortesía', [
    user('Por favor, por favor revisa el resumen. Gracias.'),
    user('Arregla esto'),
    user('NO FUNCIONA!!'),
    { role: 'assistant', content: 'Gracias, gracias, gracias.' }
  ])]);
  assert.equal(result.politeCount, 1);
  assert.equal(result.bossyCount, 2);
  assert.equal(result.allCapsShouts, 1);
  assert.deepEqual(result.topPoliteWord, { word: 'por favor', count: 2 });
  assert.equal(result.topFrustratedPhrase.count, 1);
  assert.equal(result.score, 0);
  assert.equal(analyzePoliteness([]).score, 50);
});

test('classifyArchetype selects profiles from report metrics', () => {
  assert.equal(classifyArchetype().id, 'explorer');
  assert.equal(classifyArchetype({ politenessScore: 90 }).id, 'diplomat');
  assert.equal(classifyArchetype({ lateNightPercentage: 80 }).id, 'owl');
  assert.equal(classifyArchetype({ providerCount: 4 }).id, 'polygamist');
  assert.equal(classifyArchetype({ politenessScore: 5, allCapsShouts: 3, userMessages: 3 }).id, 'dictator');
});

test('getDemoConversations supports all four providers and provider aliases', () => {
  const all = getDemoConversations();
  assert.deepEqual([...new Set(all.map(item => item.provider))].sort(), providers);
  const claude = all.filter(item => item.provider === 'claude');
  assert.deepEqual(getDemoConversations('anthropic'), claude);
  assert.ok(claude.every(item => item.messages.length > 0));
});

function assertFiniteNumbers(value) {
  if (typeof value === 'number') assert.ok(Number.isFinite(value));
  else if (value && typeof value === 'object') Object.values(value).forEach(assertFiniteNumbers);
}

test('generateWrapped produces a complete report from the demo', () => {
  const report = generateWrapped(getDemoConversations(), { now: timestamp, userName: 'Alba' });
  assert.equal(report.isEmpty, false);
  assert.equal(report.year, 2026);
  assert.equal(report.userName, 'Alba');
  assert.deepEqual(report.providers.map(item => item.id).sort(), providers);
  assert.ok(report.biggestTokenMessage.promptExcerpt);
  assert.ok(report.biggestTokenMessage.totalTokens > 0);
  assert.deepEqual(report.biggestTokenMessage, report.topTokenMessages[0]);
  assert.ok(report.topBurrada.promptExcerpt);
  assert.deepEqual(report.topBurrada, report.burradas[0]);
  assert.ok(report.totals.roiMultiplier > 1);
  assert.equal(report.totals.totalTokens, report.providers.reduce((sum, item) => sum + item.tokens, 0));
  assertFiniteNumbers(report);
});

test('generateWrapped returns stable empty totals and highlights', () => {
  const report = generateWrapped([], { now: timestamp });
  assert.equal(report.isEmpty, true);
  assert.equal(report.totals.totalTokens, 0);
  assert.deepEqual(report.providers, []);
  assert.equal(report.biggestTokenMessage, null);
  assert.equal(report.topBurrada, null);
  assertFiniteNumbers(report);
});
