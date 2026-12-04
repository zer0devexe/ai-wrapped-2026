/**
 * Importación local de exportaciones JSON y JSONL en el navegador.
 * Mantener la detección y normalización alineadas con server/connectors.
 */
import { PROVIDERS, normalizeProviderId } from '/shared/contracts.mjs';
import { estimateMessageTokens } from '/engine/tokenizer.mjs';

function decode(payload) {
  if (typeof payload !== 'string') return payload;
  const source = payload.replace(/^\uFEFF/, '').trim();
  try {
    return JSON.parse(source);
  } catch {
    return source.split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line));
  }
}

function records(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return data && typeof data === 'object' ? [data] : [];
}

function asText(value) {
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

function makeMessage(raw, content = raw.content ?? raw.text ?? raw.parts) {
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

function makeConversation(raw, messages, accountId, provider, index) {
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

function activeMessages(mapping, currentNode) {
  if (currentNode != null && Object.hasOwn(mapping, currentNode) && mapping[currentNode]) {
    const branch = [];
    const seen = new Set();
    for (let id = currentNode; Object.hasOwn(mapping, id) && mapping[id] && !seen.has(id); id = mapping[id].parent) {
      seen.add(id);
      branch.push(mapping[id].message);
      if (mapping[id].parent == null) break;
    }
    return branch.reverse();
  }
  const childrenByParent = new Map();
  for (const [id, node] of Object.entries(mapping)) {
    if (!node) continue;
    const siblings = childrenByParent.get(node.parent) ?? [];
    siblings.push(id);
    childrenByParent.set(node.parent, siblings);
  }
  const root = Object.keys(mapping).find(id => mapping[id] && (mapping[id].parent == null || !Object.hasOwn(mapping, mapping[id].parent)));
  const branch = [];
  const seen = new Set();
  for (let id = root; id != null && Object.hasOwn(mapping, id) && mapping[id] && !seen.has(id);) {
    seen.add(id);
    const node = mapping[id];
    branch.push(node.message);
    const children = Array.isArray(node.children) && node.children.length ? node.children : childrenByParent.get(id) ?? [];
    id = children.findLast(child => Object.hasOwn(mapping, child) && !seen.has(child));
  }
  return branch;
}

function parseOpenAIExport(rawData, accountId) {
  return records(rawData, ['conversations']).filter(Boolean).map((item, index) => {
    const messages = item.mapping ? activeMessages(item.mapping, item.current_node) : item.messages ?? [];
    return makeConversation(item, Array.isArray(messages) ? messages.filter(Boolean).map(message => makeMessage(message)) : [], accountId, 'chatgpt', index);
  }).filter(Boolean);
}

function parseClaudeExport(rawData, accountId) {
  return records(rawData, ['conversations']).filter(Boolean).map((item, index) => {
    const source = item.chat_messages ?? item.messages;
    const messages = (Array.isArray(source) ? source : []).filter(Boolean)
      .map(message => makeMessage(message, asText(message.text) || message.content));
    return makeConversation(item, messages, accountId, 'claude', index);
  }).filter(Boolean);
}

function parseLocalCliJsonl(data, accountId, hintProvider) {
  const provider = normalizeProviderId(hintProvider);
  const sessions = new Map();
  let currentId = 'session-1';
  for (const entry of records(data, ['events']).filter(Boolean)) {
    const payload = entry.payload ?? entry;
    if (entry.type === 'session_meta' && payload.id) currentId = String(payload.id);
    const id = String(entry.sessionId ?? entry.session_id ?? payload.sessionId ?? payload.session_id ?? entry.conversationId ?? currentId);
    if (!sessions.has(id)) sessions.set(id, { id, messages: [] });
    const session = sessions.get(id);
    session.title ??= entry.title ?? payload.title;
    if (entry.type === 'turn_context') session.model = payload.model ?? session.model;
    if (entry.type === 'event_msg' && payload.type === 'token_count') {
      const usage = payload.info?.last_token_usage;
      const previous = session.messages.findLast(message => message.role === 'assistant');
      if (usage && previous) {
        const updated = makeMessage({ ...previous, usage });
        Object.assign(previous, updated);
      }
      continue;
    }
    const raw = payload.message && typeof payload.message === 'object' ? payload.message : payload;
    const fallbackRole = { user_message: 'user', agent_message: 'assistant', user: 'user', assistant: 'assistant' }[payload.type];
    const message = makeMessage({
      ...raw,
      id: raw.id ?? entry.uuid,
      role: raw.role ?? raw.sender ?? fallbackRole,
      timestamp: raw.timestamp ?? entry.timestamp ?? payload.timestamp,
      model: raw.model ?? entry.model ?? payload.model ?? session.model,
      usage: raw.usage ?? entry.usage ?? payload.usage
    }, raw.content ?? raw.text ?? raw.parts ?? (typeof payload.message === 'string' ? payload.message : undefined));
    if (!message) continue;
    const previous = session.messages.at(-1);
    const isCodexEvent = entry.type === 'event_msg' || entry.type === 'response_item';
    if (isCodexEvent && previous?.role === message.role && previous.content === message.content) continue;
    session.messages.push(message);
  }
  return [...sessions.values()].map((session, index) =>
    makeConversation(session, session.messages, accountId, provider, index)
  ).filter(Boolean);
}

function parseMuseExport(rawData, accountId) {
  const items = records(rawData, ['sessions', 'conversations', 'threads']).filter(Boolean);
  if (items.length && items.every(item => !item.messages && !item.turns)) {
    return parseLocalCliJsonl(items, accountId, 'muse');
  }
  return items.map((item, index) => {
    const source = item.turns ?? item.messages;
    const messages = (Array.isArray(source) ? source : []).filter(Boolean).flatMap(turn => {
      if (turn.role || turn.sender || turn.author?.role) return [makeMessage(turn)];
      return [
        makeMessage({
          role: 'user',
          timestamp: turn.timestamp ?? turn.createdAt ?? turn.created_at,
          model: turn.model
        }, turn.prompt ?? turn.input),
        makeMessage({ ...turn, role: 'assistant' }, turn.response ?? turn.output)
      ];
    });
    return makeConversation(item, messages, accountId, 'muse', index);
  }).filter(Boolean);
}

function stripHtml(value) {
  return value.replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&(amp|quot|apos|lt|gt|nbsp|#39);/g, (_, entity) => ({
      amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', '#39': "'"
    })[entity]);
}

function parseGeminiExport(rawData, accountId) {
  return records(rawData, ['conversations', 'activity', 'items']).filter(Boolean).map((item, index) => {
    const chunks = item.chunkedPrompt?.chunks ?? item.messages ?? item.contents ?? item.chunks;
    const messages = Array.isArray(chunks)
      ? chunks.filter(Boolean).map(chunk => makeMessage(chunk))
      : [
          makeMessage({ role: 'user', time: item.time }, String(item.title ?? '').replace(/^(Prompted|Asked)\s+/i, '')),
          makeMessage({ role: 'assistant', time: item.time }, stripHtml(
            asText(item.safeHtmlItem?.html ?? item.safeHtmlItem?.safeHtml ?? item.safeHtmlItem?.htmlContent ?? item.safeHtmlItem)
            || asText(item.subtitles?.map(value => value?.name ?? value))
          ))
        ];
    return makeConversation(item, messages, accountId, 'gemini', index);
  }).filter(Boolean);
}

function detectProviderFormat(data, filename) {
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

const parsers = {
  chatgpt: parseOpenAIExport,
  claude: parseClaudeExport,
  muse: parseMuseExport,
  gemini: parseGeminiExport,
  local: parseLocalCliJsonl
};

export function detectBrowserProvider(rawText, filename = '') {
  return detectProviderFormat(decode(rawText), filename);
}

export function parseBrowserExport(providerHint, rawText, { accountId = 'local-import', filename = '' } = {}) {
  let data;
  try {
    data = decode(rawText);
  } catch {
    throw new Error('El archivo no contiene un JSON o JSONL válido.');
  }
  const provider = !providerHint || providerHint === 'auto'
    ? detectProviderFormat(data, filename)
    : normalizeProviderId(providerHint);
  const conversations = parsers[provider](data, accountId);
  if (!conversations.length) {
    throw new Error('No se encontraron conversaciones válidas en el archivo.');
  }
  return {
    provider,
    conversations: conversations.map(conversation => ({
      ...conversation,
      messages: conversation.messages.map(message => ({ ...message, ...estimateMessageTokens(message) }))
    }))
  };
}
