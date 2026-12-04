/**
 * @fileoverview Contratos congelados, definiciones de proveedores, precios de modelos,
 * categorías de burradas y utilidades compartidas para AI Wrapped 2026 (Node + Browser ESM).
 */

export const WRAPPED_YEAR = 2026;

/**
 * Orden canónico de proveedores en la UI y reportes.
 */
export const PROVIDER_ORDER = ['chatgpt', 'claude', 'muse', 'gemini', 'local'];

/**
 * Catálogo de proveedores, modelos 2026, precios por 1M de tokens y guías de exportación.
 */
export const PROVIDERS = {
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT / OpenAI',
    shortName: 'ChatGPT',
    color: '#9CA3AF',
    secondaryColor: '#E5E7EB',
    badgeBg: 'rgba(156, 163, 175, 0.16)',
    defaultSubscriptionUsd: 20,
    apiEndpointHint: 'https://api.openai.com/v1/models',
    exportGuide: [
      'Abre ChatGPT → Configuración → Controles de datos → Exportar datos.',
      'Descarga el ZIP que te llega por correo y descomprímelo.',
      'Sube aquí el archivo conversations.json.'
    ],
    models: [
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', inputPer1M: 3.5, outputPer1M: 14.0, reasoningPer1M: 16.0 },
      { id: 'gpt-5.4', label: 'GPT-5.4', inputPer1M: 2.5, outputPer1M: 10.0, reasoningPer1M: 12.0 },
      { id: 'gpt-4o', label: 'GPT-4o', inputPer1M: 2.5, outputPer1M: 10.0, reasoningPer1M: 10.0 },
      { id: 'o3-pro', label: 'o3-pro', inputPer1M: 15.0, outputPer1M: 60.0, reasoningPer1M: 60.0 }
    ]
  },
  claude: {
    id: 'claude',
    name: 'Claude / Anthropic',
    shortName: 'Claude',
    color: '#D97757',
    secondaryColor: '#F29979',
    badgeBg: 'rgba(217, 119, 87, 0.16)',
    defaultSubscriptionUsd: 20,
    apiEndpointHint: 'https://api.anthropic.com/v1/models',
    exportGuide: [
      'Entra en claude.ai → Configuración → Privacidad → Exportar datos.',
      'Descarga el paquete exportado desde tu email.',
      'Sube el archivo conversations.json en la zona de carga.'
    ],
    models: [
      { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', inputPer1M: 15.0, outputPer1M: 75.0, reasoningPer1M: 75.0 },
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', inputPer1M: 3.0, outputPer1M: 15.0, reasoningPer1M: 15.0 },
      { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', inputPer1M: 0.8, outputPer1M: 4.0, reasoningPer1M: 4.0 }
    ]
  },
  muse: {
    id: 'muse',
    name: 'Muse AI / Muse Code',
    shortName: 'Muse',
    color: '#1E40AF',
    secondaryColor: '#3B82F6',
    badgeBg: 'rgba(30, 64, 175, 0.22)',
    defaultSubscriptionUsd: 20,
    apiEndpointHint: 'https://api.muse.ai/v1/models',
    exportGuide: [
      'Abre Muse → Perfil / Workspace → Historial y Exportación.',
      'Exporta tus sesiones en formato JSON o JSONL.',
      'Arrastra el archivo exportado aquí para analizar tus tokens y burradas.'
    ],
    models: [
      { id: 'muse-2-pro', label: 'Muse 2 Pro', inputPer1M: 4.0, outputPer1M: 16.0, reasoningPer1M: 18.0 },
      { id: 'muse-code', label: 'Muse Code', inputPer1M: 2.0, outputPer1M: 8.0, reasoningPer1M: 10.0 }
    ]
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini / Google AI',
    shortName: 'Gemini',
    color: '#4992EA',
    secondaryColor: '#8E75FF',
    badgeBg: 'rgba(73, 146, 234, 0.18)',
    defaultSubscriptionUsd: 20,
    apiEndpointHint: 'https://generativelanguage.googleapis.com/v1beta/models',
    exportGuide: [
      'Ve a Google Takeout (takeout.google.com) o Google AI Studio.',
      'Selecciona Actividad de Gemini Apps (JSON) o exporta tu prompt JSON.',
      'Sube el archivo JSON descargado aquí.'
    ],
    models: [
      { id: 'gemini-4-neon', label: 'Gemini 4 Neon', inputPer1M: 2.0, outputPer1M: 10.0, reasoningPer1M: 12.0 },
      { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', inputPer1M: 1.25, outputPer1M: 5.0, reasoningPer1M: 6.0 },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', inputPer1M: 1.25, outputPer1M: 10.0, reasoningPer1M: 10.0 }
    ]
  },
  local: {
    id: 'local',
    name: 'CLI Local / Otros',
    shortName: 'CLI Local',
    color: '#22C55E',
    secondaryColor: '#86EFAC',
    badgeBg: 'rgba(34, 197, 94, 0.16)',
    defaultSubscriptionUsd: 0,
    apiEndpointHint: 'local://sessions.jsonl',
    exportGuide: [
      'Localiza tus logs JSONL de Codex, Claude Code, Muse CLI o tu cliente local.',
      'Cada línea debe ser un evento JSON con role, content y timestamp.',
      'Sube el archivo .jsonl directamente.'
    ],
    models: [
      { id: 'local-cli', label: 'CLI Local / Mixto', inputPer1M: 1.5, outputPer1M: 6.0, reasoningPer1M: 6.0 }
    ]
  }
};

/**
 * Categorías oficiales del Hall of Shame de Burradas.
 */
export const BURRADA_CATEGORIES = {
  googleable: {
    id: 'googleable',
    label: 'Búsqueda de Google con Supercomputador',
    emoji: '🔍',
    color: '#00f0ff'
  },
  rage_loop: {
    id: 'rage_loop',
    label: 'Bucle de Furia con la IA',
    emoji: '🤬',
    color: '#ff2e93'
  },
  late_night_3am: {
    id: 'late_night_3am',
    label: 'Delirio de las 3 AM',
    emoji: '🌙',
    color: '#3b5bff'
  },
  bible_monologue: {
    id: 'bible_monologue',
    label: 'Biblia sin Párrafos',
    emoji: '📜',
    color: '#ff6b1a'
  },
  overkill_model: {
    id: 'overkill_model',
    label: 'Cañonazo a un Mosquito',
    emoji: '🚀',
    color: '#c8ff00'
  },
  existential_chaos: {
    id: 'existential_chaos',
    label: 'Caos Existencial Puro',
    emoji: '🫠',
    color: '#ffd166'
  }
};

/**
 * Normaliza alias de proveedores a un ID canónico.
 * @param {string} raw
 * @returns {'chatgpt'|'claude'|'muse'|'gemini'|'local'}
 */
export function normalizeProviderId(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return 'local';
  if (['chatgpt', 'openai', 'gpt', 'oai', 'codex'].includes(val) || val.startsWith('gpt-') || val.startsWith('o3')) {
    return 'chatgpt';
  }
  if (['claude', 'anthropic', 'claudeagent', 'claude-code', 'opus', 'sonnet', 'haiku'].includes(val) || val.includes('claude')) {
    return 'claude';
  }
  if (['muse', 'museai', 'muse-code', 'muse_code'].includes(val) || val.includes('muse')) {
    return 'muse';
  }
  if (['gemini', 'google', 'bard', 'aistudio', 'google-ai', 'antigravity'].includes(val) || val.includes('gemini')) {
    return 'gemini';
  }
  return 'local';
}

/**
 * Enmascara una clave API para no exponer ni persistir secretos reales.
 * @param {string} secret
 * @returns {string}
 */
export function maskSecret(secret) {
  const clean = String(secret || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) {
    return `${clean.slice(0, 2)}***${clean.slice(-2)}`;
  }
  const prefixMatch = clean.match(/^[a-zA-Z0-9_-]{2,6}-/);
  const prefix = prefixMatch ? prefixMatch[0] : clean.slice(0, 3);
  const suffix = clean.slice(-4);
  return `${prefix}***${suffix}`;
}

/**
 * Acota un número entre min y max.
 * @param {number} num
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(num, min, max) {
  const n = Number(num);
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}

/**
 * Formatea números grandes de manera compacta (ej. 1.4M, 42.5K, 850).
 * @param {number} n
 * @returns {string}
 */
export function formatCompactNumber(n) {
  const num = Number(n) || 0;
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  }
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.round(num));
}

/**
 * Formatea un importe en USD.
 * @param {number} amount
 * @returns {string}
 */
export function formatUsd(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return `$${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

/**
 * Escapa HTML para evitar XSS al renderizar prompts o títulos de usuario.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Obtiene las tarifas por 1M de tokens de un modelo con fallback por proveedor.
 * @param {string} providerId
 * @param {string} [modelId]
 * @returns {{ inputPer1M: number, outputPer1M: number, reasoningPer1M: number }}
 */
export function getModelPricing(providerId, modelId = '') {
  const pid = normalizeProviderId(providerId);
  const provider = PROVIDERS[pid] || PROVIDERS.local;
  const normalizedModel = String(modelId || '').toLowerCase();

  if (normalizedModel) {
    const exact = provider.models.find((m) => m.id.toLowerCase() === normalizedModel);
    if (exact) {
      return {
        inputPer1M: exact.inputPer1M,
        outputPer1M: exact.outputPer1M,
        reasoningPer1M: exact.reasoningPer1M ?? exact.outputPer1M
      };
    }
    const partial = provider.models.find((m) => normalizedModel.includes(m.id.toLowerCase()) || m.id.toLowerCase().includes(normalizedModel));
    if (partial) {
      return {
        inputPer1M: partial.inputPer1M,
        outputPer1M: partial.outputPer1M,
        reasoningPer1M: partial.reasoningPer1M ?? partial.outputPer1M
      };
    }
  }

  const fallback = provider.models[0];
  return {
    inputPer1M: fallback.inputPer1M,
    outputPer1M: fallback.outputPer1M,
    reasoningPer1M: fallback.reasoningPer1M ?? fallback.outputPer1M
  };
}

/**
 * @typedef {Object} NormalizedMessage
 * @property {string} id
 * @property {'user'|'assistant'|'system'|'tool'} role
 * @property {string} content
 * @property {string} timestamp - ISO-8601
 * @property {string} model
 * @property {string} [provider]
 * @property {number} [inputTokens]
 * @property {number} [outputTokens]
 * @property {number} [reasoningTokens]
 * @property {number} [totalTokens]
 * @property {number} [costUsd]
 */

/**
 * @typedef {Object} NormalizedConversation
 * @property {string} id
 * @property {string} accountId
 * @property {'chatgpt'|'claude'|'muse'|'gemini'|'local'} provider
 * @property {string} title
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {string} [model]
 * @property {NormalizedMessage[]} messages
 */

/**
 * @typedef {Object} ConnectedAccount
 * @property {string} id
 * @property {'chatgpt'|'claude'|'muse'|'gemini'|'local'} provider
 * @property {'demo'|'api'|'export'} mode
 * @property {string} label
 * @property {string} handle
 * @property {number} subscriptionMonthlyUsd
 * @property {string} maskedKey
 * @property {string} connectedAt
 * @property {number} conversationCount
 * @property {number} messageCount
 * @property {number} totalTokens
 * @property {boolean} [verifiedOnline]
 * @property {string} [note]
 */

/**
 * @typedef {Object} BurradasCategoryMeta
 * @property {'googleable'|'rage_loop'|'late_night_3am'|'bible_monologue'|'overkill_model'|'existential_chaos'} id
 * @property {string} label
 * @property {string} emoji
 * @property {string} color
 */

/**
 * @typedef {Object} BurradaItem
 * @property {string} id
 * @property {'googleable'|'rage_loop'|'late_night_3am'|'bible_monologue'|'overkill_model'|'existential_chaos'} category
 * @property {string} categoryLabel
 * @property {string} emoji
 * @property {number} severityScore
 * @property {string} provider
 * @property {string} model
 * @property {string} conversationTitle
 * @property {string} promptExcerpt
 * @property {string} fullPrompt
 * @property {string} timestamp
 * @property {number} tokensWasted
 * @property {number} estimatedCostUsd
 * @property {string} roast
 * @property {string} metricsBadge
 */

/**
 * @typedef {Object} TokenHighlightMessage
 * @property {string} conversationId
 * @property {string} conversationTitle
 * @property {string} provider
 * @property {string} model
 * @property {string} timestamp
 * @property {string} promptExcerpt
 * @property {string} fullPrompt
 * @property {number} inputTokens
 * @property {number} outputTokens
 * @property {number} reasoningTokens
 * @property {number} totalTokens
 * @property {number} estimatedCostUsd
 * @property {string} roast
 */

/**
 * @typedef {Object} WrappedReport
 * @property {number} year
 * @property {string} generatedAt
 * @property {string} userName
 * @property {boolean} isEmpty
 * @property {{
 *   totalTokens: number,
 *   inputTokens: number,
 *   outputTokens: number,
 *   reasoningTokens: number,
 *   totalConversations: number,
 *   totalMessages: number,
 *   userMessages: number,
 *   assistantMessages: number,
 *   estimatedApiValueUsd: number,
 *   estimatedSubscriptionCostUsd: number,
 *   roiMultiplier: number,
 *   activeDays: number,
 *   averageTokensPerConversation: number,
 *   longestStreakDays: number
 * }} totals
 * @property {Array<{
 *   id: string,
 *   name: string,
 *   shortName: string,
 *   color: string,
 *   conversations: number,
 *   messages: number,
 *   tokens: number,
 *   inputTokens: number,
 *   outputTokens: number,
 *   reasoningTokens: number,
 *   percentage: number,
 *   estimatedApiValueUsd: number,
 *   topModel: string
 * }>} providers
 * @property {Array<{
 *   id: string,
 *   label: string,
 *   provider: string,
 *   messages: number,
 *   tokens: number,
 *   percentage: number,
 *   estimatedApiValueUsd: number
 * }>} models
 * @property {{
 *   id: string,
 *   label: string,
 *   provider: string,
 *   messages: number,
 *   tokens: number,
 *   percentage: number,
 *   estimatedApiValueUsd: number
 * } | null} topModel
 * @property {TokenHighlightMessage | null} biggestTokenMessage
 * @property {TokenHighlightMessage[]} topTokenMessages
 * @property {BurradaItem | null} topBurrada
 * @property {BurradaItem[]} burradas
 * @property {{
 *   hourlyDistribution: number[],
 *   monthlyDistribution: Array<{ monthIndex: number, label: string, shortLabel: string, tokens: number, messages: number, conversations: number }>,
 *   peakHour: number,
 *   peakHourLabel: string,
 *   peakMonth: { monthIndex: number, label: string, tokens: number, messages: number },
 *   lateNightPercentage: number,
 *   lateNightMessages: number,
 *   weekendPercentage: number,
 *   longestStreakDays: number
 * }} schedule
 * @property {{
 *   politeCount: number,
 *   bossyCount: number,
 *   allCapsShouts: number,
 *   score: number,
 *   verdict: string,
 *   topPoliteWord: { word: string, count: number },
 *   topFrustratedPhrase: { phrase: string, count: number }
 * }} politeness
 * @property {{
 *   id: string,
 *   title: string,
 *   subtitle: string,
 *   description: string,
 *   traits: string[],
 *   auraColors: [string, string, string],
 *   rarePercentage: number,
 *   emoji: string
 * }} archetype
 * @property {{
 *   funComparisons: Array<{ id: string, label: string, value: string, detail: string, emoji: string }>,
 *   topWords: Array<{ word: string, count: number }>
 * }} highlights
 */
