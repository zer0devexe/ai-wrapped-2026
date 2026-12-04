import { checkApiKey, decode, makeConversation, makeMessage, records } from './index.mjs';
import { parseLocalCliJsonl } from './local-cli.mjs';

export function parseMuseExport(rawData, accountId) {
  const items = records(decode(rawData), ['sessions', 'conversations', 'threads']).filter(Boolean);
  if (items.length && items.every(item => !item.messages && !item.turns)) {
    return parseLocalCliJsonl(items, accountId, 'muse');
  }
  return items.map((item, index) => {
    const messages = (item.turns ?? item.messages ?? []).filter(Boolean).flatMap(turn => {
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

export function verifyMuseApiKey(apiKey, baseUrl) {
  return checkApiKey(apiKey, baseUrl, 'muse', /^[A-Za-z0-9_-]{16,}$/, key => ({ Authorization: `Bearer ${key}` }));
}
