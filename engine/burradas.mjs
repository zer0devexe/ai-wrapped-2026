/**
 * @fileoverview Detector de Burradas: el Hall of Shame de tus prompts.
 */
import { BURRADA_CATEGORIES, clamp, normalizeProviderId, PROVIDERS, formatCompactNumber } from '../shared/contracts.mjs';
import { estimateMessageTokens, calculateMessageCostUsd } from './tokenizer.mjs';

const FLAGSHIP_RE = /(opus|gpt-6|o3-pro|gemini-4-neon|muse-2-pro)/i;

const GOOGLEABLE_PATTERNS = [
  /\b\d+\s*[+\-x*×\/]\s*\d+\b/,
  /c[oó]mo se escribe/i,
  /qu[eé] hora es/i,
  /capital de/i,
  /qu[eé] significa/i,
  /centrar un div/i,
  /qu[eé] d[ií]a es (hoy|mañana)/i,
  /cu[aá]ntos d[ií]as tiene/i,
  /c[oó]mo se dice .{1,30} en ingl[eé]s/i,
  /\bcu[aá]nto es\b/i,
  /convierte? .{0,20}(grados|euros|d[oó]lares|km|millas)/i,
  /plural de/i,
  /\bse escribe con (b|v|h|g|j)\b/i
];

const RAGE_PATTERNS = [
  /sigue sin funcionar/i, /otra vez mal/i, /^\s*no+[.!]*\s*$/i, /\bNO\b/, /arregla(lo)? esto/i, /te dije que/i,
  /error otra vez/i, /sigue fallando/i, /no funciona/i, /no es eso/i, /pero qu[eé]/i, /en serio\??/i,
  /otra vez/i, /est[aá]s de broma/i, /lee lo que te (digo|escribo)/i, /!!+/, /\?\?+/, /igual que antes/i
];

const CHAOS_PATTERNS = [
  /excusa/i, /romper con/i, /ruptura/i, /justifica/i, /finge que eres/i, /haz de cuenta/i, /simula una pelea/i,
  /pelea entre/i, /conspiraci/i, /sentido de la vida/i, /\bexist(o|encial|ir)\b/i, /somos una simulaci/i,
  /ranking de/i, /matriz de decisi/i, /empanadilla/i, /croqueta/i, /mi ex\b/i, /mi jefe/i, /convence a mi/i,
  /tierra plana/i, /reptilian/i, /horóscopo|horoscopo/i, /\bmi gato\b/i, /poema .*(epico|épico)/i
];

const ROASTS = {
  googleable: [
    'Usaste un cerebro de miles de GPUs para algo que resuelve una calculadora de Hello Kitty.',
    'Google lloró en silencio. Tu factura eléctrica, también.',
    'Ni tu profe de primaria se habría tomado tantas molestias.',
    'Encendiste un reactor nuclear para calentar un vaso de leche.'
  ],
  rage_loop: [
    'Gritarle a un modelo de lenguaje: terapia low-cost con factura en tokens.',
    'Definición de locura: pedir lo mismo 7 veces esperando otro CSS.',
    'La IA no tiene sentimientos, pero si los tuviera, estaría pidiendo la baja.',
    'Tu teclado tiene secuelas. Tu Caps Lock, estrés postraumático.'
  ],
  late_night_3am: [
    'A esa hora solo hay tres seres despiertos: los búhos, los panaderos y tú preguntándole cosas a una IA.',
    'Las 3 AM: hora oficial de las malas decisiones y los prompts sin acentos.',
    'Tu ritmo circadiano ha presentado una reclamación formal.',
    'El modelo respondió. Tu cuerpo no lo hará mañana.'
  ],
  bible_monologue: [
    'Escribiste el Antiguo Testamento sin un solo punto y aparte.',
    'Tu prompt tenía más capítulos que una telenovela turca.',
    'Ctrl+C, Ctrl+V y que Dios reparta suerte.',
    'La ventana de contexto pidió vacaciones después de esto.'
  ],
  overkill_model: [
    'Matar mosquitos a cañonazos: tu deporte olímpico de 2026.',
    'Pagaste tarifa de Fórmula 1 para ir a por el pan.',
    'El modelo pensó tanto que casi consigue un doctorado. Para un "hola".',
    'Contrataste a la NASA para inflar un globo.'
  ],
  existential_chaos: [
    'Ningún paper de IA predijo este caso de uso. Y ninguno lo habría aprobado.',
    'Le diste a la superinteligencia un problema digno de un grupo de WhatsApp a las 2 AM.',
    'Los alineadores de IA no se preparaban para esto.',
    'Arte conceptual, crisis existencial o ambas cosas. El jurado sigue deliberando.'
  ]
};

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function pickRoast(category, seed) {
  const list = ROASTS[category];
  return list[hashStr(String(seed)) % list.length];
}

/** Extrae la hora "de pared" de un ISO (sin conversión de zona) → decimal. */
export function getWallClockHour(ts) {
  const m = String(ts || '').match(/T(\d{2}):(\d{2})/);
  if (m) return Number(m[1]) + Number(m[2]) / 60;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? -1 : d.getHours() + d.getMinutes() / 60;
}

function excerpt(text, max = 140) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function round(n, d = 4) {
  const f = 10 ** d;
  return Math.round((Number(n) || 0) * f) / f;
}

function modelLabel(providerId, modelId) {
  const p = PROVIDERS[providerId] || PROVIDERS.local;
  const m = p.models.find((x) => x.id === String(modelId || '').toLowerCase());
  return m ? m.label : modelId || p.models[0].label;
}

/**
 * Construye contexto por turno: prompt del usuario + respuesta asistente siguiente.
 */
function buildTurns(conv) {
  const provider = normalizeProviderId(conv.provider);
  const msgs = Array.isArray(conv.messages) ? conv.messages : [];
  const turns = [];
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    if (!m || m.role !== 'user') continue;
    let reply = null;
    for (let j = i + 1; j < msgs.length; j++) {
      if (msgs[j]?.role === 'user') break;
      if (msgs[j]?.role === 'assistant') { reply = msgs[j]; break; }
    }
    const model = m.model || reply?.model || conv.model || '';
    const ut = estimateMessageTokens(m);
    const rt = reply ? estimateMessageTokens(reply) : { totalTokens: 0, reasoningTokens: 0, outputTokens: 0 };
    const cost = calculateMessageCostUsd({ ...m, model }, provider) + (reply ? calculateMessageCostUsd({ ...reply, model: reply.model || model }, provider) : 0);
    turns.push({
      conv, provider, model, msg: m, reply, index: i,
      content: String(m.content || ''),
      userTokens: ut.totalTokens,
      replyTokens: rt.totalTokens,
      reasoningTokens: rt.reasoningTokens,
      totalTokens: ut.totalTokens + rt.totalTokens,
      cost
    });
  }
  return turns;
}

function makeItem(category, turn, severity, metricsBadge, overrides = {}) {
  const meta = BURRADA_CATEGORIES[category];
  return {
    id: `${category}-${turn.conv.id || 'conv'}-${turn.msg.id || turn.index}`,
    category,
    categoryLabel: meta.label,
    emoji: meta.emoji,
    severityScore: Math.round(clamp(severity, 0, 100)),
    provider: turn.provider,
    model: turn.model || '',
    conversationTitle: String(turn.conv.title || 'Conversación sin título'),
    promptExcerpt: excerpt(turn.content),
    fullPrompt: turn.content,
    timestamp: String(turn.msg.timestamp || turn.conv.createdAt || ''),
    tokensWasted: turn.totalTokens,
    estimatedCostUsd: round(turn.cost),
    roast: pickRoast(category, `${turn.conv.id}-${turn.index}`),
    metricsBadge,
    ...overrides
  };
}

function isTrivial(text) {
  const t = text.trim();
  return t.length < 120 || GOOGLEABLE_PATTERNS.some((r) => r.test(t));
}

/**
 * @param {import('../shared/contracts.mjs').NormalizedConversation[]} conversations
 * @returns {import('../shared/contracts.mjs').BurradaItem[]}
 */
export function detectBurradas(conversations) {
  const convs = Array.isArray(conversations) ? conversations : [];
  const items = [];
  const allTurns = [];

  for (const conv of convs) {
    if (!conv) continue;
    const turns = buildTurns(conv);
    allTurns.push(...turns);

    // rage_loop: rachas de 3+ prompts frustrados consecutivos
    let streak = [];
    const flush = () => {
      if (streak.length >= 3) {
        const worst = streak.reduce((a, b) => (b.content.length < a.content.length ? b : a), streak[0]);
        const totalTok = streak.reduce((s, t) => s + t.totalTokens, 0);
        const totalCost = streak.reduce((s, t) => s + t.cost, 0);
        const caps = streak.filter((t) => /[A-ZÁÉÍÓÚÑ]{3,}/.test(t.content)).length;
        const sev = 45 + streak.length * 7 + caps * 4;
        items.push(makeItem('rage_loop', streak[0], sev, `${streak.length} prompts furiosos seguidos`, {
          id: `rage_loop-${conv.id}-${streak[0].index}`,
          promptExcerpt: excerpt(streak.map((t) => `"${excerpt(t.content, 40)}"`).join(' → ')),
          fullPrompt: streak.map((t) => t.content).join('\n---\n'),
          timestamp: String(worst.msg.timestamp || streak[0].msg.timestamp || ''),
          tokensWasted: totalTok,
          estimatedCostUsd: round(totalCost)
        }));
      }
      streak = [];
    };
    for (const t of turns) {
      const hits = RAGE_PATTERNS.filter((r) => r.test(t.content)).length;
      if (hits > 0 && t.content.length < 600) streak.push(t);
      else flush();
    }
    flush();

    for (const t of turns) {
      const text = t.content;
      const len = text.length;
      const flagship = FLAGSHIP_RE.test(t.model);
      const label = modelLabel(t.provider, t.model);

      // googleable
      if (len < 200 && GOOGLEABLE_PATTERNS.some((r) => r.test(text))) {
        const sev = 35 + (flagship ? 25 : 0) + Math.min(20, (t.replyTokens + t.reasoningTokens) / 250) + (len < 40 ? 8 : 0);
        items.push(makeItem('googleable', t, sev, `${label} para ${len} caracteres`));
      }

      // late_night_3am
      const hour = getWallClockHour(t.msg.timestamp);
      if (hour >= 1 && hour < 5.5) {
        const chaos = CHAOS_PATTERNS.some((r) => r.test(text)) ? 15 : 0;
        const noAccents = !/[áéíóúñ¿]/i.test(text) && len > 30 ? 5 : 0;
        const sev = 42 + Math.min(18, len / 60) + chaos + noAccents + (Math.abs(hour - 3.5) < 1 ? 10 : 0);
        const hh = String(Math.floor(hour)).padStart(2, '0');
        const mm = String(Math.round((hour % 1) * 60)).padStart(2, '0');
        items.push(makeItem('late_night_3am', t, sev, `Enviado a las ${hh}:${mm}`));
      }

      // bible_monologue
      if (len > 900 || t.userTokens > 250) {
        const sentences = (text.match(/[.!?\n]/g) || []).length;
        const density = sentences / Math.max(1, len / 100); // signos por cada 100 chars
        const lowPunct = density < 0.6 ? 15 : 0;
        const dump = /(at |Traceback|Error:|\{\s*"|^\s{2,}\S)/m.test(text) ? 10 : 0;
        const sev = 40 + Math.min(30, t.userTokens / 400) + lowPunct + dump;
        items.push(makeItem('bible_monologue', t, sev, `${formatCompactNumber(t.userTokens)} tokens en un solo prompt`));
      }

      // overkill_model
      const shortAsk = text.trim().length < 160 || (GOOGLEABLE_PATTERNS.some((r) => r.test(text)) && len < 400);
      const burned = t.replyTokens + t.reasoningTokens;
      if (flagship && shortAsk && burned > 2500) {
        const sev = 45 + Math.min(35, burned / 400) + Math.min(15, t.cost * 20);
        items.push(makeItem('overkill_model', t, sev, `${formatCompactNumber(burned)} tokens de respuesta para ${len} caracteres`));
      } else if (flagship && t.userTokens > 2500 && /coma|punto y coma|typo|falta un|sobra/i.test(text)) {
        const sev = 70 + Math.min(25, t.totalTokens / 2000);
        items.push(makeItem('overkill_model', t, sev, `${formatCompactNumber(t.totalTokens)} tokens buscando un carácter`));
      }

      // existential_chaos
      const chaosHits = CHAOS_PATTERNS.filter((r) => r.test(text)).length;
      if (chaosHits > 0) {
        const sev = 40 + chaosHits * 10 + Math.min(15, len / 80) + (flagship ? 5 : 0);
        items.push(makeItem('existential_chaos', t, sev, `${chaosHits} señal${chaosHits > 1 ? 'es' : ''} de caos detectada${chaosHits > 1 ? 's' : ''}`));
      }
    }
  }

  if (allTurns.length === 0) return [];

  if (items.length === 0) {
    // La Burrada de Honor: el prompt más caro (o el más corto si todo empata).
    const t = allTurns.reduce((a, b) => (b.totalTokens > a.totalTokens ? b : a), allTurns[0]);
    const category = isTrivial(t.content) ? 'googleable' : 'bible_monologue';
    items.push(makeItem(category, t, 25, 'La Burrada de Honor', {
      id: `honor-${t.conv.id}-${t.index}`,
      roast: 'La Burrada de Honor: fuiste tan correcto que tuvimos que buscar con lupa. Este es tu prompt más caro, campeón.'
    }));
  }

  // Deduplicar por id y ordenar
  const seen = new Set();
  return items
    .filter((it) => (seen.has(it.id) ? false : (seen.add(it.id), true)))
    .sort((a, b) => b.severityScore - a.severityScore || b.tokensWasted - a.tokensWasted);
}
