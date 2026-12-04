import { asText, checkApiKey, decode, makeConversation, makeMessage, records } from './index.mjs';

function stripHtml(value) {
  return value.replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&(amp|quot|apos|lt|gt|nbsp|#39);/g, (_, entity) => ({
      amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', '#39': "'"
    })[entity]);
}

export function parseGeminiExport(rawData, accountId) {
  return records(decode(rawData), ['conversations', 'activity', 'items']).filter(Boolean).map((item, index) => {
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

export function verifyGeminiApiKey(apiKey, baseUrl) {
  return checkApiKey(apiKey, baseUrl, 'gemini', /^AIza[A-Za-z0-9_-]{20,}$/, key => ({ 'x-goog-api-key': key }));
}
