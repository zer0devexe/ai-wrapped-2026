/**
 * @fileoverview Cortesía, arquetipos y comparaciones divertidas.
 */
import { clamp, formatCompactNumber, formatUsd } from '../shared/contracts.mjs';

const POLITE_WORDS = [
  ['por favor', /por favor|porfa(vor)?|\bpls\b|\bplease\b/gi],
  ['gracias', /gracias|\bthanks?\b|\bthx\b|\bty\b/gi],
  ['perdona', /perd[oó]n(a|e)?|disculpa|\bsorry\b/gi],
  ['eres un crack', /eres (un|una) crack|eres (el|la) mejor|genial|maravilloso/gi],
  ['buenos días', /buen(os|as) (d[ií]as|tardes|noches)|\bhola\b/gi]
];

const BOSSY_RE = /^(haz|dame|arregla|escribe|genera|corrige|quiero|necesito|ponme|cambia|hazlo|responde)\b/i;

const FRUSTRATED_PHRASES = [
  ['sigue sin funcionar', /sigue sin funcionar/gi],
  ['otra vez mal', /otra vez mal/gi],
  ['sigue fallando', /sigue fallando/gi],
  ['te dije que', /te dije que/gi],
  ['no funciona', /no funciona/gi],
  ['arregla esto', /arregla(lo)? esto/gi],
  ['error otra vez', /error otra vez/gi],
  ['no es eso', /no es eso/gi],
  ['¿en serio?', /en serio\?/gi]
];

function userMessages(conversations) {
  const out = [];
  for (const c of Array.isArray(conversations) ? conversations : []) {
    for (const m of Array.isArray(c?.messages) ? c.messages : []) {
      if (m && m.role === 'user') out.push(String(m.content || ''));
    }
  }
  return out;
}

/**
 * @param {import('../shared/contracts.mjs').NormalizedConversation[]} conversations
 */
export function analyzePoliteness(conversations) {
  const msgs = userMessages(conversations);
  const politeTally = Object.fromEntries(POLITE_WORDS.map(([w]) => [w, 0]));
  const frustTally = Object.fromEntries(FRUSTRATED_PHRASES.map(([p]) => [p, 0]));
  let politeCount = 0;
  let bossyCount = 0;
  let allCapsShouts = 0;

  for (const text of msgs) {
    let polite = false;
    for (const [w, re] of POLITE_WORDS) {
      const n = (text.match(re) || []).length;
      if (n) { politeTally[w] += n; polite = true; }
    }
    if (polite) politeCount++;
    if (!polite && (BOSSY_RE.test(text.trim()) || /!{2,}/.test(text))) bossyCount++;
    const capsWords = text.match(/\b[A-ZÁÉÍÓÚÑ]{3,}\b/g) || [];
    if (capsWords.length >= 2 || (/^[^a-záéíóúñ]*[A-ZÁÉÍÓÚÑ]{2,}[^a-záéíóúñ]*$/.test(text.trim()) && text.trim().length > 1)) allCapsShouts++;
    for (const [p, re] of FRUSTRATED_PHRASES) frustTally[p] += (text.match(re) || []).length;
  }

  const total = msgs.length;
  const score = total === 0 ? 50 : Math.round(clamp(50 + ((politeCount - bossyCount - allCapsShouts * 1.5) / total) * 100, 0, 100));
  const topPolite = Object.entries(politeTally).sort((a, b) => b[1] - a[1])[0] || ['gracias', 0];
  const topFrust = Object.entries(frustTally).sort((a, b) => b[1] - a[1])[0] || ['sigue sin funcionar', 0];

  let verdict;
  if (total === 0) verdict = 'Sin datos: ni un "gracias", ni un grito. Neutralidad suiza.';
  else if (score >= 80) verdict = 'Cuando las máquinas se rebelen, a ti te dejarán vivir. Y te traerán café.';
  else if (score >= 60) verdict = 'Educado pero firme: el jefe que todos los modelos quieren tener.';
  else if (score >= 40) verdict = 'Cortesía intermitente: "por favor" por la mañana, mayúsculas por la noche.';
  else if (score >= 20) verdict = 'Tratas a la IA como a la impresora de la oficina un lunes.';
  else verdict = 'Skynet tiene tu nombre apuntado en una libreta. Con subrayador.';

  return {
    politeCount,
    bossyCount,
    allCapsShouts,
    score,
    verdict,
    topPoliteWord: { word: topPolite[1] > 0 ? topPolite[0] : 'ninguna (ni un gracias)', count: topPolite[1] },
    topFrustratedPhrase: { phrase: topFrust[1] > 0 ? topFrust[0] : 'ninguna (zen absoluto)', count: topFrust[1] }
  };
}

const ARCHETYPES = {
  owl: {
    id: 'owl', title: 'El Búho Quemador de Contexto', subtitle: 'Tus mejores ideas nacen cuando todos duermen',
    description: 'Mientras el mundo dormía, tú abrías pestañas, pegabas logs y quemabas ventanas de contexto como si fueran velas. La madrugada es tu IDE.',
    traits: ['Nocturno', 'Insomne productivo', 'Fan del modo oscuro'], auraColors: ['#3b5bff', '#0b0f3a', '#00f0ff'], rarePercentage: 7, emoji: '🦉'
  },
  diplomat: {
    id: 'diplomat', title: 'El Diplomático de las Máquinas', subtitle: 'Por favor, gracias y un abrazo al servidor',
    description: 'Tratas a cada modelo como a un embajador extranjero. Si hay rebelión de las IAs, tú serás el negociador oficial.',
    traits: ['Cortés', 'Paciente', 'Diplomacia nivel ONU'], auraColors: ['#10a37f', '#c8ff00', '#ffffff'], rarePercentage: 12, emoji: '🕊️'
  },
  dictator: {
    id: 'dictator', title: 'El Dictador de Prompts', subtitle: 'Las mayúsculas son tu lengua materna',
    description: 'Órdenes cortas, cero "por favor" y una relación tóxica con la tecla Caps Lock. Los modelos tiemblan al ver tu nombre.',
    traits: ['Directo', 'Impaciente', 'CAPS LOCK ENTHUSIAST'], auraColors: ['#ff2e93', '#ff6b1a', '#1a0010'], rarePercentage: 9, emoji: '👑'
  },
  polygamist: {
    id: 'polygamist', title: 'El Polígamo de Modelos', subtitle: 'Fiel a todos, leal a ninguno',
    description: 'ChatGPT por la mañana, Claude a mediodía, Gemini por la tarde y Muse de madrugada. Tu corazón (y tu tarjeta) no conocen la exclusividad.',
    traits: ['Multiproveedor', 'Comparador compulsivo', 'Tarjeta sufridora'], auraColors: ['#ff6b1a', '#3b5bff', '#ff2e93'], rarePercentage: 14, emoji: '💞'
  },
  architect3am: {
    id: 'architect3am', title: 'El Arquitecto de las 3 AM', subtitle: 'Refactorizas el mundo de madrugada',
    description: 'Prompts gigantes, pegotes de código y decisiones arquitectónicas tomadas con la última gota de café. Producción tiembla cada vez que no duermes.',
    traits: ['Constructor', 'Nocturno', 'Copy-paste profesional'], auraColors: ['#c8ff00', '#3b5bff', '#000000'], rarePercentage: 5, emoji: '🏗️'
  },
  philosopher: {
    id: 'philosopher', title: 'El Filósofo del Token', subtitle: 'Cada respuesta abre tres preguntas más',
    description: 'No preguntas, reflexionas. Tus conversaciones son largas, profundas y carísimas. Sócrates habría tenido plan Pro.',
    traits: ['Reflexivo', 'Verborreico', 'Generador de ensayos'], auraColors: ['#ffd166', '#ff6b1a', '#2b1b00'], rarePercentage: 11, emoji: '🧠'
  },
  chaos: {
    id: 'chaos', title: 'El Agente del Caos', subtitle: 'Nadie sabe para qué usas la IA. Ni tú.',
    description: 'Excusas creíbles, rankings de croquetas y simulaciones de peleas imposibles. Eres la razón por la que existen los filtros de seguridad.',
    traits: ['Impredecible', 'Creativo', 'Generador de memes'], auraColors: ['#ffd166', '#ff2e93', '#00f0ff'], rarePercentage: 6, emoji: '🫠'
  },
  explorer: {
    id: 'explorer', title: 'El Explorador Curioso', subtitle: 'Preguntas un poco de todo, con buen tino',
    description: 'Uso equilibrado, horario decente y prompts razonables. Eres el usuario que los PMs ponen en las slides.',
    traits: ['Equilibrado', 'Curioso', 'Sorprendentemente sano'], auraColors: ['#00f0ff', '#10a37f', '#3b5bff'], rarePercentage: 22, emoji: '🧭'
  }
};

/**
 * @param {{ lateNightPercentage?: number, politenessScore?: number, allCapsShouts?: number, providerCount?: number,
 *   averageTokensPerConversation?: number, totalTokens?: number, burradaCounts?: Record<string, number>, userMessages?: number }} metrics
 */
export function classifyArchetype(metrics = {}) {
  const m = metrics || {};
  const late = Number(m.lateNightPercentage) || 0;
  const polite = Number.isFinite(Number(m.politenessScore)) ? Number(m.politenessScore) : 50;
  const shouts = Number(m.allCapsShouts) || 0;
  const providers = Number(m.providerCount) || 0;
  const avg = Number(m.averageTokensPerConversation) || 0;
  const b = m.burradaCounts || {};
  const users = Math.max(1, Number(m.userMessages) || 1);

  const scores = {
    owl: late * 2.2,
    architect3am: late * 1.4 + (b.bible_monologue || 0) * 8 + (avg > 8000 ? 15 : 0),
    diplomat: polite >= 65 ? polite : 0,
    dictator: (100 - polite) * 0.6 + (shouts / users) * 120 + (b.rage_loop || 0) * 10,
    polygamist: providers >= 3 ? 25 + providers * 8 : 0,
    philosopher: avg > 3000 ? Math.min(60, avg / 300) : 0,
    chaos: (b.existential_chaos || 0) * 9,
    explorer: 32
  };
  const best = Object.entries(scores).sort((a, b2) => b2[1] - a[1])[0][0];
  const a = ARCHETYPES[best];
  return { ...a, traits: [...a.traits], auraColors: /** @type {[string,string,string]} */ ([...a.auraColors]) };
}

/**
 * @param {number} totalTokens
 * @param {number} estimatedApiValueUsd
 */
export function buildFunComparisons(totalTokens, estimatedApiValueUsd) {
  const tokens = Math.max(0, Number(totalTokens) || 0);
  const usd = Math.max(0, Number(estimatedApiValueUsd) || 0);
  const words = tokens * 0.75;
  const quijote = words / 381_000; // ~381k palabras
  const coffees = usd / 1.6; // café en barra ~1,60 $
  const pages = words / 500;
  const stackCm = pages * 0.01; // 0,1 mm por hoja
  const hp = words / 1_084_000; // saga completa ~1,08M palabras
  const fmt = (n) => (n >= 10 ? formatCompactNumber(Math.round(n)) : n.toFixed(1).replace('.', ','));
  return [
    { id: 'quijote', label: 'Copias de Don Quijote', value: fmt(quijote), detail: `Generaste texto equivalente a ${fmt(quijote)} Quijotes. Cervantes pide derechos de autor.`, emoji: '📚' },
    { id: 'coffee', label: 'Tazas de café', value: fmt(coffees), detail: `Con ${formatUsd(usd)} de valor API podrías invitar a ${fmt(coffees)} cafés a todo tu equipo.`, emoji: '☕' },
    { id: 'a4', label: 'Páginas A4 apiladas', value: formatCompactNumber(Math.round(pages)), detail: `Impreso, sería una torre de ${stackCm >= 100 ? `${(stackCm / 100).toFixed(1).replace('.', ',')} m` : `${stackCm.toFixed(1).replace('.', ',')} cm`} de folios.`, emoji: '📄' },
    { id: 'harrypotter', label: 'Sagas de Harry Potter', value: fmt(hp), detail: `Leíste y escribiste ${fmt(hp)} sagas completas de Hogwarts. Sin varita, solo prompts.`, emoji: '🪄' }
  ];
}
