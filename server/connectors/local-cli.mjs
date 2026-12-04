import { normalizeProviderId } from '../../shared/contracts.mjs';
import { decode, makeConversation, makeMessage, records } from './index.mjs';

export function parseLocalCliJsonl(rawText, accountId, hintProvider) {
  const provider = normalizeProviderId(hintProvider);
  const sessions = new Map();
  let currentId = 'session-1';
  for (const entry of records(decode(rawText), ['events']).filter(Boolean)) {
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
