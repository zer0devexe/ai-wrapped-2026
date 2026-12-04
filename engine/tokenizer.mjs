/**
 * @fileoverview Estimador heurístico de tokens y costes (Node + Browser ESM, sin dependencias).
 */
import { getModelPricing } from '../shared/contracts.mjs';

const CJK_RE = /[぀-ヿ㐀-䶿一-鿿가-힯豈-﫿]/g;
const ACCENT_RE = /[áéíóúüñÁÉÍÓÚÜÑàèìòùâêîôûçÀÈÌÒÙÂÊÎÔÛÇ¿¡]/g;
const CODE_PUNCT_RE = /[{}()[\];<>=+\-*/\\|&^%$#@!~`"':,.?]/g;
const EMOJI_RE = /\p{Extended_Pictographic}/gu;

/**
 * Estima tokens de un texto con una heurística tipo BPE.
 * @param {string} text
 * @returns {number}
 */
export function estimateTokens(text) {
  const str = String(text ?? '');
  if (!str.trim()) return 0;
  const cjk = (str.match(CJK_RE) || []).length;
  const emoji = (str.match(EMOJI_RE) || []).length;
  const accents = (str.match(ACCENT_RE) || []).length;
  const punct = (str.match(CODE_PUNCT_RE) || []).length;
  const rest = str.replace(CJK_RE, '').replace(EMOJI_RE, '');
  const words = rest.split(/\s+/).filter(Boolean);
  let wordTokens = 0;
  for (const w of words) {
    const letters = w.replace(CODE_PUNCT_RE, '');
    if (!letters) continue;
    // ~4 chars por token en inglés; palabras largas/no ingleses se fragmentan más.
    wordTokens += Math.max(1, Math.ceil(letters.length / 4));
  }
  const longWhitespace = (str.match(/\s{4,}/g) || []).length; // indentación de código
  const newlines = (str.match(/\n/g) || []).length;
  const total =
    wordTokens +
    punct * 0.8 +
    accents * 0.35 +
    cjk * 1.1 +
    emoji * 2 +
    longWhitespace * 0.5 +
    newlines * 0.3;
  return Math.max(1, Math.round(total));
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

/**
 * @param {import('../shared/contracts.mjs').NormalizedMessage} message
 * @returns {{ inputTokens: number, outputTokens: number, reasoningTokens: number, totalTokens: number }}
 */
export function estimateMessageTokens(message) {
  const m = message || {};
  let input = num(m.inputTokens);
  let output = num(m.outputTokens);
  let reasoning = num(m.reasoningTokens);
  const explicitTotal = num(m.totalTokens);
  if (input === null && output === null && reasoning === null && explicitTotal !== null) {
    if (m.role === 'assistant') output = explicitTotal;
    else input = explicitTotal;
  }
  if (input === null && output === null) {
    const est = estimateTokens(m.content);
    if (m.role === 'assistant') output = est;
    else input = est; // user, system, tool → contexto de entrada
  }
  input = input ?? 0;
  output = output ?? 0;
  reasoning = reasoning ?? 0;
  const sum = input + output + reasoning;
  return {
    inputTokens: input,
    outputTokens: output,
    reasoningTokens: reasoning,
    totalTokens: Math.max(sum, explicitTotal ?? 0)
  };
}

/**
 * @param {import('../shared/contracts.mjs').NormalizedMessage} message
 * @param {string} providerId
 * @returns {number}
 */
export function calculateMessageCostUsd(message, providerId) {
  const m = message || {};
  if (Number.isFinite(Number(m.costUsd)) && Number(m.costUsd) > 0) return Number(m.costUsd);
  const t = estimateMessageTokens(m);
  const p = getModelPricing(providerId || m.provider, m.model);
  const cost =
    (t.inputTokens * p.inputPer1M + t.outputTokens * p.outputPer1M + t.reasoningTokens * p.reasoningPer1M) / 1_000_000;
  return Number.isFinite(cost) ? cost : 0;
}
