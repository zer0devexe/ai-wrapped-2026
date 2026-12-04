import { PROVIDERS, normalizeProviderId } from '../../shared/contracts.mjs';
import { estimateMessageTokens } from '../../engine/tokenizer.mjs';
import { parseOpenAIExport, verifyOpenAIApiKey } from './openai.mjs';
import { parseClaudeExport, verifyClaudeApiKey } from './claude.mjs';
import { parseMuseExport, verifyMuseApiKey } from './muse.mjs';
import { parseGeminiExport, verifyGeminiApiKey } from './gemini.mjs';
import { parseLocalCliJsonl } from './local-cli.mjs';

export const CONNECTORS = Object.freeze({
  chatgpt: { parse: parseOpenAIExport, verify: verifyOpenAIApiKey },
  claude: { parse: parseClaudeExport, verify: verifyClaudeApiKey },
  muse: { parse: parseMuseExport, verify: verifyMuseApiKey },
  gemini: { parse: parseGeminiExport, verify: verifyGeminiApiKey },
  local: { parse: parseLocalCliJsonl }
});

export function decode(payload) {
  if (typeof payload !== 'string') return payload;
  const source = payload.replace(/^\uFEFF/, '').trim();
  try {
    return JSON.parse(source);
  } catch {
    return source.split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line));
  }
}

export function records(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return data && typeof data === 'object' ? [data] : [];
}

export function asText(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(asText).filter(Boolean).join('\n');
  return asTextField(value);
}

function asTextField(value) {
  const field = value?.text ?? value?.parts ?? value?.content ?? value?.message ?? value?.value;
  return field == null ? '' : asText(field);
}

function date(value) {
  if (value == null || value === '') return undefined;
  const number = typeof value === 'number' || /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
  const parsed = new Date(Number.isFinite(number) ? (Math.abs(number) < 1e12 ? number * 1000 : number) : value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : undefined;
}

export function makeMessage(raw, content = raw.content ?? raw.text ?? raw.parts) {
  const role = String(raw.role ?? raw.sender ?? raw.author?.role ?? '').toLowerCase();
  const normalizedRole = { human: 'user', model: 'assistant', ai: 'assistant', bot: 'assistant', developer: 'system', function: 'tool' }[role] ?? role;
  const body = asText(content);
  if (!['user', 'assistant', 'system', 'tool'].includes(normalizedRole) || !body.trim()) return null;
  const usage = raw.usage ?? raw.usageMetadata ?? raw.token_usage ?? raw.metadata?.usage ?? raw;
  const message = {
    id: raw.id ?? raw.uuid,
    role: normalizedRole,
    content: body,
    timestamp: date(raw.timestamp ?? raw.created_at ?? raw.create_time ?? raw.createdAt ?? raw.time),
    model: raw.model?.id ?? raw.model ?? raw.modelVersion ?? raw.metadata?.model_slug
  };
  const counts = {
    inputTokens: raw.inputTokens ?? usage.inputTokens ?? usage.input_tokens ?? usage.prompt_tokens ?? usage.promptTokenCount,
    outputTokens: raw.outputTokens ?? usage.outputTokens ?? usage.output_tokens ?? usage.completion_tokens ?? usage.candidatesTokenCount,
    reasoningTokens: raw.reasoningTokens ?? usage.reasoningTokens ?? usage.reasoning_tokens ?? usage.thoughtsTokenCount ?? usage.completion_tokens_details?.reasoning_tokens,
    totalTokens: raw.totalTokens ?? usage.totalTokens ?? usage.total_tokens ?? usage.totalTokenCount,
    costUsd: raw.costUsd ?? usage.costUsd
  };
  for (const [key, value] of Object.entries(counts)) {
    if (value != null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0) message[key] = Number(value);
  }
  return message;
}

export function makeConversation(raw, messages, accountId, provider, index) {
  const usable = messages.filter(Boolean);
  if (!usable.length) return null;
  const id = String(raw.id ?? raw.uuid ?? raw.conversation_id ?? raw.sessionId ?? raw.session_id ?? index + 1);
  const model = String(raw.model?.id ?? raw.model ?? raw.default_model_slug ?? usable.find(message => message.role === 'assistant' && message.model)?.model ?? PROVIDERS[provider].models[0].id);
  const createdAt = date(raw.createdAt ?? raw.created_at ?? raw.create_time ?? raw.timestamp ?? raw.time)
    ?? usable.find(message => message.timestamp)?.timestamp ?? new Date(0).toISOString();
  const updatedAt = date(raw.updatedAt ?? raw.updated_at ?? raw.update_time)
    ?? usable.reduce((latest, message) => message.timestamp > latest ? message.timestamp : latest, createdAt);
  return {
    id, accountId, provider, model, createdAt, updatedAt,
    title: String(raw.title ?? raw.name ?? usable[0].content.slice(0, 100)),
    messages: usable.map((message, offset) => ({
      ...message, provider,
      id: String(message.id ?? `${id}-${offset + 1}`),
      timestamp: message.timestamp ?? createdAt,
      model: String(message.model ?? model)
    }))
  };
}

export async function checkApiKey(apiKey, baseUrl, provider, pattern, headers) {
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (!pattern.test(key)) return { ok: false, verifiedOnline: false, note: 'Formato de clave API inválido.', handle: '' };
  const result = { ok: true, verifiedOnline: false, note: 'Clave validada por formato.', handle: PROVIDERS[provider].shortName };
  if (!baseUrl) return result;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const url = new URL(baseUrl);
    const endpoint = new URL(PROVIDERS[provider].apiEndpointHint);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return result;
    const pathname = url.pathname.replace(/\/+$/, '');
    if (!pathname.endsWith('/models')) {
      const version = endpoint.pathname.split('/')[1];
      url.pathname = pathname.endsWith(`/${version}`) ? `${pathname}/models` : `${pathname}${endpoint.pathname}`;
    }
    const response = await fetch(url, { headers: headers(key), signal: controller.signal, redirect: 'error' });
    response.body?.cancel().catch(() => {});
    return {
      ...result,
      verifiedOnline: response.ok,
      note: response.ok ? 'Clave verificada en línea.' : 'El proveedor no confirmó la clave.'
    };
  } catch {
    return { ...result, note: 'Verificación en línea no disponible.' };
  } finally {
    clearTimeout(timeout);
  }
}

export function detectProviderFormat(payload, filename = '') {
  const data = decode(payload);
  const sample = records(data, ['conversations', 'sessions', 'threads', 'activity', 'items']).find(Boolean);
  if (sample?.mapping) return 'chatgpt';
  if (sample?.chat_messages) return 'claude';
  if (sample?.chunkedPrompt || sample?.safeHtmlItem || sample?.subtitles || sample?.contents
    || sample?.messages?.some?.(message => message?.role === 'model')
    || (/^(prompted|asked)\b/i.test(sample?.title ?? '') && sample?.time)) return 'gemini';
  const declared = normalizeProviderId(data?.provider ?? sample?.provider ?? sample?.model);
  if (sample?.turns || data?.sessions || data?.threads) return declared === 'local' ? 'muse' : declared;
  if (/takeout|gemini|aistudio|myactivity/i.test(filename)) return 'gemini';
  if (/muse/i.test(filename)) return 'muse';
  if (/\.jsonl$/i.test(filename) || sample?.role || sample?.type && !sample?.messages) return 'local';
  if (declared !== 'local') return declared;
  if (/claude|anthropic/i.test(filename)) return 'claude';
  if (sample?.messages || /chatgpt|openai/i.test(filename)) return 'chatgpt';
  return 'local';
}

export function parseExportPayload(provider, payload, options = {}) {
  const detected = !provider || provider === 'auto' ? detectProviderFormat(payload, options.filename) : normalizeProviderId(provider);
  const conversations = CONNECTORS[detected].parse(payload, options.accountId ?? detected, options.hintProvider);
  return {
    provider: detected,
    conversations: conversations.map(conversation => ({
      ...conversation,
      messages: conversation.messages.map(message => ({ ...message, ...estimateMessageTokens(message) }))
    }))
  };
}

export async function verifyApiConnection(provider, credentials = {}) {
  const verify = CONNECTORS[normalizeProviderId(provider)].verify;
  return verify
    ? verify(credentials.apiKey, credentials.baseUrl)
    : { ok: false, verifiedOnline: false, note: 'Este proveedor no admite claves API.', handle: '' };
}
