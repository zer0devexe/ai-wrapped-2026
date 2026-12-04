import { asText, checkApiKey, decode, makeConversation, makeMessage, records } from './index.mjs';

export function parseClaudeExport(rawData, accountId) {
  return records(decode(rawData), ['conversations']).filter(Boolean).map((item, index) => {
    const messages = (item.chat_messages ?? item.messages ?? []).filter(Boolean)
      .map(message => makeMessage(message, asText(message.text) || message.content));
    return makeConversation(item, messages, accountId, 'claude', index);
  }).filter(Boolean);
}

export function verifyClaudeApiKey(apiKey, baseUrl) {
  return checkApiKey(apiKey, baseUrl, 'claude', /^sk-ant-[A-Za-z0-9_-]{10,}$/, key => ({
    'x-api-key': key, 'anthropic-version': '2023-06-01'
  }));
}
