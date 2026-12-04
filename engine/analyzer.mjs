/**
 * @fileoverview Motor principal: genera el WrappedReport de AI Wrapped 2026.
 */
import { WRAPPED_YEAR, PROVIDERS, PROVIDER_ORDER, normalizeProviderId } from '../shared/contracts.mjs';
import { estimateMessageTokens, calculateMessageCostUsd } from './tokenizer.mjs';
import { detectBurradas, getWallClockHour } from './burradas.mjs';
import { analyzePoliteness, classifyArchetype, buildFunComparisons } from './personas.mjs';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const STOPWORDS = new Set('que de la el en y a los las un una por con para no es se lo me mi te como del al pero mas más este esta esto eso si sí ya o le su sus son hay muy todo the to and of is it you i in for on with ahora tu tú yo hacer ser porque cuando sin sobre entre también fue era'.split(' '));

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const r4 = (n) => Math.round((Number(n) || 0) * 10000) / 10000;
const safeDiv = (a, b) => (b ? a / b : 0);

function excerpt(text, max = 160) {
  const c = String(text || '').replace(/\s+/g, ' ').trim();
  return c.length > max ? `${c.slice(0, max - 1)}…` : c;
}

function dateParts(ts) {
  const s = String(ts || '');
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { year: +m[1], month: +m[2] - 1, day: m[3], key: `${m[1]}-${m[2]}-${m[3]}`, weekday: new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay() };
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return { year: d.getFullYear(), month: d.getMonth(), key: d.toISOString().slice(0, 10), weekday: d.getDay() };
}

function modelLabel(pid, modelId) {
  const p = PROVIDERS[pid] || PROVIDERS.local;
  const m = p.models.find((x) => x.id === String(modelId || '').toLowerCase());
  return m ? m.label : modelId || 'Desconocido';
}

function highlightRoast(t) {
  if (t.reasoningTokens > 15000) return `El modelo pensó ${Math.round(t.reasoningTokens / 1000)}K tokens en silencio. Ni un monje tibetano medita tanto.`;
  if (t.inputTokens > 8000) return 'Pegaste medio GitHub en el chat y esperaste un milagro. Y casi.';
  if (t.outputTokens > 2500) return 'Pediste una respuesta y te devolvieron un TFG.';
  return 'Este intercambio calentó un rack entero de GPUs. Enhorabuena.';
}

function emptySchedule() {
  return {
    hourlyDistribution: Array(24).fill(0),
    monthlyDistribution: MONTHS.map((label, i) => ({ monthIndex: i, label, shortLabel: label.slice(0, 3), tokens: 0, messages: 0, conversations: 0 })),
    peakHour: 0,
    peakHourLabel: '00:00',
    peakMonth: { monthIndex: 0, label: MONTHS[0], tokens: 0, messages: 0 },
    lateNightPercentage: 0,
    lateNightMessages: 0,
    weekendPercentage: 0,
    longestStreakDays: 0
  };
}

function longestStreak(dayKeys) {
  const days = [...dayKeys].sort().map((k) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 86_400_000);
  let best = 0, cur = 0, prev = null;
  for (const d of days) {
    cur = prev !== null && d - prev === 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

/**
 * @param {import('../shared/contracts.mjs').NormalizedConversation[]} conversations
 * @param {{ year?: number, userName?: string, accounts?: Array<{provider:string, subscriptionMonthlyUsd:number}>, now?: string|Date }} [options]
 * @returns {import('../shared/contracts.mjs').WrappedReport}
 */
export function generateWrapped(conversations, options = {}) {
  const opts = options || {};
  const year = Number(opts.year) || WRAPPED_YEAR;
  const convs = (Array.isArray(conversations) ? conversations : []).filter((c) => c && Array.isArray(c.messages));
  const generatedAt = (opts.now ? new Date(opts.now) : new Date()).toISOString();
  const userName = String(opts.userName || 'Humano Promptero');

  const totals = {
    totalTokens: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0,
    totalConversations: 0, totalMessages: 0, userMessages: 0, assistantMessages: 0,
    estimatedApiValueUsd: 0, estimatedSubscriptionCostUsd: 0, roiMultiplier: 0,
    activeDays: 0, averageTokensPerConversation: 0, longestStreakDays: 0
  };
  const schedule = emptySchedule();
  const provAgg = {};
  const modelAgg = {};
  const dayKeys = new Set();
  const providerMonths = {};
  const wordCounts = {};
  const turns = [];
  let weekendMsgs = 0, datedMsgs = 0;

  for (const conv of convs) {
    const pid = normalizeProviderId(conv.provider);
    totals.totalConversations++;
    const pa = (provAgg[pid] ||= { conversations: 0, messages: 0, tokens: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, usd: 0, models: {} });
    pa.conversations++;
    const convMonth = dateParts(conv.createdAt || conv.messages[0]?.timestamp);
    if (convMonth) schedule.monthlyDistribution[convMonth.month].conversations++;

    let pendingUser = null;
    for (const m of conv.messages) {
      if (!m) continue;
      const tk = estimateMessageTokens(m);
      const model = m.model || conv.model || '';
      const cost = calculateMessageCostUsd({ ...m, model }, pid);
      totals.totalMessages++;
      totals.totalTokens += tk.totalTokens;
      totals.inputTokens += tk.inputTokens;
      totals.outputTokens += tk.outputTokens;
      totals.reasoningTokens += tk.reasoningTokens;
      totals.estimatedApiValueUsd += cost;
      pa.messages++; pa.tokens += tk.totalTokens; pa.inputTokens += tk.inputTokens; pa.outputTokens += tk.outputTokens; pa.reasoningTokens += tk.reasoningTokens; pa.usd += cost;
      const mKey = `${pid}::${String(model || 'desconocido').toLowerCase()}`;
      const ma = (modelAgg[mKey] ||= { id: String(model || 'desconocido').toLowerCase(), label: modelLabel(pid, model), provider: pid, messages: 0, tokens: 0, usd: 0 });
      ma.messages++; ma.tokens += tk.totalTokens; ma.usd += cost;
      pa.models[ma.id] = (pa.models[ma.id] || 0) + tk.totalTokens;

      const dp = dateParts(m.timestamp);
      if (dp) {
        dayKeys.add(dp.key);
        (providerMonths[pid] ||= new Set()).add(`${dp.year}-${dp.month}`);
        schedule.monthlyDistribution[dp.month].tokens += tk.totalTokens;
        schedule.monthlyDistribution[dp.month].messages++;
        datedMsgs++;
        if (dp.weekday === 0 || dp.weekday === 6) weekendMsgs++;
      }

      if (m.role === 'user') {
        totals.userMessages++;
        const h = getWallClockHour(m.timestamp);
        if (h >= 0) {
          schedule.hourlyDistribution[Math.floor(h) % 24]++;
          if (h >= 0 && h < 5.5) schedule.lateNightMessages++;
        }
        for (const w of String(m.content || '').toLowerCase().match(/[a-záéíóúñü]{4,}/g) || []) {
          if (!STOPWORDS.has(w)) wordCounts[w] = (wordCounts[w] || 0) + 1;
        }
        pendingUser = { msg: m, tk, cost, model };
        turns.push({ conv, pid, model, user: m, userTk: tk, reply: null, replyTk: null, cost });
      } else if (m.role === 'assistant') {
        totals.assistantMessages++;
        const last = turns[turns.length - 1];
        if (pendingUser && last && last.user === pendingUser.msg && !last.reply) {
          last.reply = m; last.replyTk = tk; last.cost += cost; last.model = model || last.model;
        } else {
          turns.push({ conv, pid, model, user: null, userTk: null, reply: m, replyTk: tk, cost });
        }
        pendingUser = null;
      }
    }
  }

  const isEmpty = totals.totalMessages === 0;

  // Totales derivados
  totals.activeDays = dayKeys.size;
  totals.longestStreakDays = longestStreak(dayKeys);
  totals.averageTokensPerConversation = Math.round(safeDiv(totals.totalTokens, totals.totalConversations));
  if (Array.isArray(opts.accounts) && opts.accounts.length) {
    for (const acc of opts.accounts) {
      const pid = normalizeProviderId(acc?.provider);
      const months = providerMonths[pid]?.size || 0;
      totals.estimatedSubscriptionCostUsd += (Number(acc?.subscriptionMonthlyUsd) || 0) * months;
    }
  } else {
    for (const [pid, set] of Object.entries(providerMonths)) {
      totals.estimatedSubscriptionCostUsd += (PROVIDERS[pid]?.defaultSubscriptionUsd || 0) * set.size;
    }
  }
  totals.estimatedApiValueUsd = r2(totals.estimatedApiValueUsd);
  totals.estimatedSubscriptionCostUsd = r2(totals.estimatedSubscriptionCostUsd);
  totals.roiMultiplier = r2(safeDiv(totals.estimatedApiValueUsd, totals.estimatedSubscriptionCostUsd));

  // Proveedores
  const providers = PROVIDER_ORDER.filter((pid) => provAgg[pid]).map((pid) => {
    const a = provAgg[pid];
    const p = PROVIDERS[pid];
    const topModelId = Object.entries(a.models).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
    return {
      id: pid, name: p.name, shortName: p.shortName, color: p.color,
      conversations: a.conversations, messages: a.messages, tokens: a.tokens,
      inputTokens: a.inputTokens, outputTokens: a.outputTokens, reasoningTokens: a.reasoningTokens,
      percentage: r2(safeDiv(a.tokens, totals.totalTokens) * 100),
      estimatedApiValueUsd: r2(a.usd),
      topModel: modelLabel(pid, topModelId)
    };
  }).sort((a, b) => b.tokens - a.tokens);

  // Modelos
  const models = Object.values(modelAgg).map((m) => ({
    id: m.id, label: m.label, provider: m.provider, messages: m.messages, tokens: m.tokens,
    percentage: r2(safeDiv(m.tokens, totals.totalTokens) * 100), estimatedApiValueUsd: r2(m.usd)
  })).sort((a, b) => b.tokens - a.tokens);
  const topModel = models[0] ? { ...models[0] } : null;

  // Mensajes/turnos más caros (prompt + respuesta que lo provocó)
  const highlights = turns.map((t) => {
    const u = t.userTk || { inputTokens: 0, outputTokens: 0, reasoningTokens: 0, totalTokens: 0 };
    const r = t.replyTk || { inputTokens: 0, outputTokens: 0, reasoningTokens: 0, totalTokens: 0 };
    const prompt = t.user ? String(t.user.content || '') : `(respuesta del asistente) ${String(t.reply?.content || '')}`;
    const h = {
      conversationId: String(t.conv.id || ''),
      conversationTitle: String(t.conv.title || 'Conversación sin título'),
      provider: t.pid,
      model: String(t.model || ''),
      timestamp: String(t.user?.timestamp || t.reply?.timestamp || ''),
      promptExcerpt: excerpt(prompt),
      fullPrompt: prompt,
      inputTokens: u.inputTokens + r.inputTokens,
      outputTokens: u.outputTokens + r.outputTokens,
      reasoningTokens: u.reasoningTokens + r.reasoningTokens,
      totalTokens: u.totalTokens + r.totalTokens,
      estimatedCostUsd: r4(t.cost),
      roast: ''
    };
    h.roast = highlightRoast(h);
    return h;
  }).sort((a, b) => b.totalTokens - a.totalTokens);
  const topTokenMessages = highlights.slice(0, 5);
  const biggestTokenMessage = topTokenMessages[0] || null;

  // Horario
  if (!isEmpty) {
    const hd = schedule.hourlyDistribution;
    schedule.peakHour = hd.reduce((best, v, i) => (v > hd[best] ? i : best), 0);
    schedule.peakHourLabel = `${String(schedule.peakHour).padStart(2, '0')}:00`;
    const md = schedule.monthlyDistribution;
    const pm = md.reduce((best, m) => (m.tokens > best.tokens ? m : best), md[0]);
    schedule.peakMonth = { monthIndex: pm.monthIndex, label: pm.label, tokens: pm.tokens, messages: pm.messages };
    schedule.lateNightPercentage = r2(safeDiv(schedule.lateNightMessages, totals.userMessages) * 100);
    schedule.weekendPercentage = r2(safeDiv(weekendMsgs, datedMsgs) * 100);
    schedule.longestStreakDays = totals.longestStreakDays;
  }

  const burradas = isEmpty ? [] : detectBurradas(convs);
  const politeness = analyzePoliteness(convs);
  const burradaCounts = {};
  for (const b of burradas) burradaCounts[b.category] = (burradaCounts[b.category] || 0) + 1;

  const archetype = classifyArchetype({
    lateNightPercentage: schedule.lateNightPercentage,
    politenessScore: politeness.score,
    allCapsShouts: politeness.allCapsShouts,
    providerCount: providers.length,
    averageTokensPerConversation: totals.averageTokensPerConversation,
    totalTokens: totals.totalTokens,
    burradaCounts,
    userMessages: totals.userMessages
  });

  const topWords = Object.entries(wordCounts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word, count]) => ({ word, count }));

  return {
    year,
    generatedAt,
    userName,
    isEmpty,
    totals,
    providers,
    models,
    topModel,
    biggestTokenMessage,
    topTokenMessages,
    topBurrada: burradas[0] || null,
    burradas,
    schedule,
    politeness,
    archetype,
    highlights: {
      funComparisons: buildFunComparisons(totals.totalTokens, totals.estimatedApiValueUsd),
      topWords
    }
  };
}
