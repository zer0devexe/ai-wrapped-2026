/**
 * @fileoverview Datos demo: un año 2026 entero de burradas con IA (español / spanglish).
 */
import { normalizeProviderId, PROVIDERS } from '../shared/contracts.mjs';

const TZ = '+01:00';

function pad(n) { return String(n).padStart(2, '0'); }

function addMinutes(iso, minutes) {
  // Trabajamos sobre la hora "de pared" para que el ISO resultante conserve la zona.
  const [date, time] = iso.split('T');
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const base = Date.UTC(y, mo - 1, d, h, mi) + minutes * 60_000;
  const t = new Date(base);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:00${TZ}`;
}

function bigStacktrace(lines) {
  const frames = [];
  for (let i = 0; i < lines; i++) {
    frames.push(`    at Object.<anonymous> (/app/node_modules/.pnpm/webpack@5.9${i % 10}.0/node_modules/webpack/lib/Compilation.js:${1000 + i * 7}:${(i * 13) % 80})`);
  }
  return frames.join('\n');
}

function bigConfig(keys) {
  const obj = {};
  for (let i = 0; i < keys; i++) obj[`feature_flag_${i}`] = { enabled: i % 3 === 0, rollout: (i * 7) % 100, owner: `team-${i % 9}` };
  return JSON.stringify(obj, null, 2);
}

const MONOLOGUE = 'vale te cuento todo desde el principio porque creo que si no tienes contexto no vas a entender nada y la ultima vez me diste una respuesta que no tenia nada que ver asi que resulta que en el trabajo tenemos un monolito de 2014 que nadie entiende y mi jefe quiere migrarlo a microservicios pero el CTO dice que mejor serverless y el de infra dice que kubernetes y yo estoy en medio y encima el lunes hay demo con el cliente y el cliente quiere que el boton de exportar a excel funcione pero el boton llama a un endpoint que llama a otro endpoint que llama a un cron que escribe en un FTP que nadie sabe donde esta fisicamente y la persona que lo monto se fue a vivir a Bali a hacer surf y no contesta los whatsapps y yo lo unico que quiero es que el excel salga con las columnas en el orden correcto y que la fecha no salga en formato americano porque el cliente es de Albacete y se enfada mucho cuando ve 12/04 y piensa que es abril cuando es diciembre o al reves ya ni lo se y ademas el excel pesa 400 megas y ';

/**
 * Definición compacta: [provider, model, title, startIso(sin zona), turns[]]
 * turn = [userText, assistantText, opts?] ; opts = { gap, input, output, reasoning }
 */
const SPEC = [
  // ── ENERO ──
  ['chatgpt', 'gpt-6.2-sol', 'Propósitos de año nuevo realistas', '2026-01-02T11:15', [
    ['Hola! Ayúdame a hacer una lista de propósitos de año nuevo realistas por favor', 'Claro: 1) Ir al gimnasio 2 días/semana, 2) Leer 12 libros, 3) Dormir antes de las 00:30...', { output: 620 }],
    ['quita lo de dormir antes de las 00:30, seamos serios', 'Hecho. Nuevo propósito: "dormir en algún momento".', { output: 140 }]
  ]],
  ['claude', 'claude-sonnet-5-5', 'Refactor del servicio de pagos', '2026-01-13T10:02', [
    ['Tengo este servicio de pagos en TypeScript, ¿me ayudas a separarlo en capas? Gracias!', 'Propongo: dominio, aplicación, infraestructura. Te muestro el esqueleto...', { output: 2400, reasoning: 900 }],
    ['perfecto, ahora los tests por favor', 'Aquí tienes 14 tests con vitest cubriendo los casos de reembolso...', { output: 3100 }]
  ]],
  ['gemini', 'gemini-4-carbon', 'Receta roscón sobrante', '2026-01-07T20:40', [
    ['qué hago con medio roscón de reyes que nadie quiere', 'Torrijas de roscón, pudin o bread pudding con chocolate.', { output: 380 }]
  ]],
  ['muse', 'muse-code', 'Setup del monorepo', '2026-01-21T16:30', [
    ['configura turborepo con pnpm y dos apps next', 'Aquí tienes turbo.json, pnpm-workspace.yaml y los scripts...', { output: 1800 }],
    ['gracias crack', '¡A ti! Si quieres añado caché remota.', { output: 60 }]
  ]],
  // ── FEBRERO ──
  ['claude', 'claude-opus-5-5', 'Mensaje San Valentín', '2026-02-13T23:50', [
    ['escribe un poema épico de San Valentín para mi gato, que sea en verso alejandrino', 'Oh, Michi, soberano de sofás y de almohadas, tu desdén me ilumina en las madrugadas...', { output: 900, reasoning: 1400 }]
  ]],
  ['chatgpt', 'gpt-5.4', 'Migración a Postgres 18', '2026-02-05T09:20', [
    ['Plan de migración de MySQL 5.7 a Postgres 18 con downtime mínimo', 'Fase 1: dual-write. Fase 2: backfill con pgloader. Fase 3: cutover...', { output: 2600, reasoning: 1200 }],
    ['y para los triggers?', 'Hay que reescribirlos en PL/pgSQL. Te paso los equivalentes...', { output: 1500 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Ortografía urgente', '2026-02-19T12:05', [
    ['como se escribe, haber o a ver', '"A ver" si es "veamos"; "haber" es verbo. Ejemplo: "A ver si va a haber pizza".', { output: 1400, reasoning: 2200 }]
  ]],
  ['muse', 'muse-2-pro', 'Landing page startup', '2026-02-24T18:10', [
    ['necesito copy para una landing de una startup de IA para gatos', 'Hero: "Tu gato ya te ignora. Ahora con machine learning."', { output: 700 }],
    ['jajaja perfecto, gracias', '¡Miau!', { output: 20 }]
  ]],
  // ── MARZO ──
  ['claude', 'claude-opus-5-5', 'Matemáticas de madrugada', '2026-03-14T03:42', [
    ['cuánto es 17+28', '17 + 28 = 45. Si quieres, también puedo explicarte el método de descomposición decimal, verificar con aritmética modular y...', { output: 1650, reasoning: 3800 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Excusa de producción', '2026-03-20T17:58', [
    ['redacta una excusa creíble de por qué rompí producción un viernes a las 17:58, que suene técnica y que culpe sutilmente a DNS', 'Asunto: Incidente de resolución DNS intermitente. Durante la ventana de despliegue se detectó una propagación inconsistente de registros...', { output: 1900, reasoning: 2600 }],
    ['ahora una versión para mi madre', '"Mamá, el ordenador se enfadó, pero ya está mejor."', { output: 90 }]
  ]],
  ['gemini', 'gemini-2.5-pro', 'Resumen paper RAG', '2026-03-09T15:30', [
    ['resúmeme este paper sobre RAG híbrido en 5 bullets', '1) Combina BM25 con embeddings densos 2) Re-ranking cruzado...', { output: 800 }]
  ]],
  ['muse', 'muse-code', 'Script de backups', '2026-03-27T11:00', [
    ['bash script para backup incremental con rsync y rotación de 7 días', 'Aquí tienes backup.sh con --link-dest y find -mtime +7 -delete...', { output: 1100 }]
  ]],
  // ── ABRIL ──
  ['claude', 'claude-opus-5-5', 'LA COMA QUE SOBRA', '2026-04-03T02:17', [
    [`encuentra la coma que sobra, el build peta y no sé por qué\n\nTypeError: Cannot read properties of undefined (reading 'tap')\n${bigStacktrace(140)}\n\n--- webpack.config.js + flags ---\n${bigConfig(90)}`,
      'Tras analizar las 140 trazas y los 90 feature flags: la coma sobrante está en la línea 412 de webpack.config.js, después del último plugin: `new DefinePlugin({...}),` → elimina la coma final dentro del array de `optimization.minimizer`.',
      { input: 950_000, output: 420_000, reasoning: 1_850_000 }],
    ['era eso. 40 minutos para una coma. gracias supongo', 'De nada. La coma ha sido neutralizada. 🫡', { output: 40 }]
  ]],
  ['muse', 'muse-2-pro', 'CSS que no centra', '2026-04-15T19:05', [
    ['como centrar un div', 'display:flex; justify-content:center; align-items:center;', { output: 320 }],
    ['sigue fallando el CSS', 'Asegúrate de que el contenedor tenga height definido: height: 100vh;', { output: 280 }],
    ['sigue sin funcionar', 'Puede que un padre tenga position absolute. Prueba place-items:center con grid.', { output: 310 }],
    ['NO. otra vez mal', 'Revisemos: ¿hay algún margin negativo heredado de Bootstrap?', { output: 260 }],
    ['te dije que no uso bootstrap!!', 'Perdona. ¿Podrías pegar el HTML completo?', { output: 120 }],
    ['ARREGLA ESTO YA', 'Sin ver el HTML es difícil. Probemos un reset: * { box-sizing: border-box; margin: 0 }', { output: 230 }],
    ['error otra vez. sigue fallando el CSS. en serio??', 'El problema era un `display: inline` en el padre. Cámbialo a block.', { output: 210 }],
    ['ah vale era eso. gracias', '¡Por fin! 🎉', { output: 15 }]
  ]],
  ['chatgpt', 'gpt-4o', 'Traducción email cliente', '2026-04-22T10:45', [
    ['traduce al inglés formal: "os mandamos la factura cuando podamos"', '"We will send the invoice at our earliest convenience."', { output: 60 }]
  ]],
  ['gemini', 'gemini-4-carbon', 'Plan Semana Santa', '2026-04-01T13:20', [
    ['planazo de 4 días por Asturias en Semana Santa', 'Día 1: Oviedo y sidrería. Día 2: Lagos de Covadonga...', { output: 950 }]
  ]],
  // ── MAYO ──
  ['gemini', 'gemini-4-neon', 'Empanadillas vs croquetas', '2026-05-09T22:14', [
    ['haz un ranking de empanadillas vs croquetas con matriz de decisión ponderada, criterios: crujiente, nostalgia, dificultad, potencial de resaca', '| Criterio | Peso | Empanadilla | Croqueta |\n|---|---|---|---|\n| Crujiente | 0.3 | 8 | 9 |... Veredicto: la croqueta gana por 0.4 puntos de nostalgia.', { output: 2300, reasoning: 4100 }],
    ['ahora justifica por qué la croqueta de jamón es superior moralmente', 'La croqueta de jamón representa la economía circular de la abuela...', { output: 1200 }]
  ]],
  ['claude', 'claude-sonnet-5-5', 'Code review PR #482', '2026-05-12T11:30', [
    ['revisa este PR, me preocupan las race conditions en el worker', 'Hay una carrera en el acceso a `jobQueue` entre `claim()` y `ack()`. Usa SELECT ... FOR UPDATE SKIP LOCKED.', { output: 1800, reasoning: 2500 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Capital de Australia', '2026-05-18T16:02', [
    ['capital de australia', 'Canberra. (No, no es Sídney. Tranquilo, le pasa a todo el mundo.)', { output: 1300, reasoning: 1900 }]
  ]],
  ['muse', 'muse-code', 'Migrar tests a vitest', '2026-05-27T09:50', [
    ['migra estos 30 tests de jest a vitest', 'Hecho: cambia jest.fn() por vi.fn(), y el config...', { output: 2200 }]
  ]],
  // ── JUNIO ──
  ['claude', 'claude-opus-5-5', 'La biblia del excel', '2026-06-04T01:48', [
    [MONOLOGUE.repeat(3) + 'ayudame', 'Vale. Respira. Prioridad 1: formato de fecha dd/mm/yyyy en el export. Prioridad 2: localizar el FTP. Prioridad 3: no responder al CTO hasta el lunes.', { output: 2400, reasoning: 5200 }]
  ]],
  ['chatgpt', 'gpt-5.4', 'Optimizar query lenta', '2026-06-11T12:15', [
    ['esta query tarda 14s, ayuda porfa', 'Falta índice compuesto en (user_id, created_at). Con él baja a ~40ms.', { output: 900, reasoning: 700 }],
    ['bajó a 38ms, eres un crack gracias!!', '¡Brutal! Los índices son la magia más barata que existe.', { output: 50 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Hora mundial', '2026-06-20T08:30', [
    ['que hora es en tokio ahora', 'Ahora mismo en Tokio son las 15:30 (JST, UTC+9).', { output: 900, reasoning: 1800 }]
  ]],
  ['muse', 'muse-2-pro', 'Gadget inútil', '2026-06-28T21:40', [
    ['justifica por qué necesito comprarme un tostador con wifi de 349€', 'Argumento 1: telemetría de tus tostadas. Argumento 2: actualizaciones OTA de crujiente...', { output: 1100, reasoning: 600 }]
  ]],
  // ── JULIO ──
  ['chatgpt', 'gpt-6.2-sol', 'Finge que eres mi jefe', '2026-07-03T14:20', [
    ['finge que eres mi jefe y dime que puedo irme de vacaciones 3 semanas en agosto', 'Como tu jefe: "Por supuesto, tómate 3 semanas. Y llévate el portátil." Ah, no.', { output: 400 }],
    ['sin lo del portátil por favor', '"Tómate 3 semanas. Desconecta. Te lo has ganado." (Esto no es vinculante legalmente.)', { output: 120 }]
  ]],
  ['claude', 'claude-haiku-5-5', 'Lista de la compra', '2026-07-10T19:00', [
    ['lista de la compra para gazpacho para 6', 'Tomate pera 1,5kg, pepino, pimiento verde, ajo, AOVE, vinagre de Jerez, pan del día anterior.', { output: 150 }]
  ]],
  ['gemini', 'gemini-4-carbon', 'Itinerario Japón', '2026-07-22T17:30', [
    ['itinerario de 14 días por Japón con JR pass', 'Tokio (4) → Hakone (1) → Kioto (4) → Nara (1) → Osaka (2) → Hiroshima (2)...', { output: 1600 }]
  ]],
  ['muse', 'muse-code', 'Fix CI rojo', '2026-07-29T03:05', [
    ['el CI esta rojo y no se pq a las 3am pls ayuda', 'El job falla por el cache de node_modules corrupto. Añade `--frozen-lockfile` y limpia la cache.', { output: 700 }]
  ]],
  // ── AGOSTO ──
  ['claude', 'claude-opus-5-5', '¿Somos una simulación?', '2026-08-08T04:11', [
    ['en serio crees que somos una simulacion? porque yo creo que el sentido de la vida es un bug del render', 'Es una hipótesis filosófica interesante (Bostrom, 2003). Si fuera un bug del render, al menos sería un bug con playa.', { output: 1900, reasoning: 2800 }],
    ['y si existo solo cuando te escribo', 'Entonces escribe más a menudo. Pero duerme también.', { output: 300 }]
  ]],
  ['chatgpt', 'gpt-4o', 'Postal de vacaciones', '2026-08-15T12:00', [
    ['escribe una postal graciosa desde Benidorm para la oficina', '¡Hola equipo! Aquí sigo, broncéandome a nivel producción. Los rollbacks, para septiembre.', { output: 200 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Pelea imposible', '2026-08-19T23:30', [
    ['simula una pelea entre 100 patos del tamaño de un gato y 1 gato del tamaño de un pato, narrada como El Clásico', '¡Y arranca el partido! Los patos salen en formación 4-4-2...', { output: 2100, reasoning: 1600 }]
  ]],
  // ── SEPTIEMBRE ──
  ['claude', 'claude-sonnet-5-5', 'Arquitectura event sourcing', '2026-09-03T10:10', [
    ['diseña un sistema de event sourcing para inventario multi-almacén', 'Agregados: Stock, Reserva. Eventos: StockAdded, StockReserved, ReservationExpired...', { output: 3200, reasoning: 4200 }],
    ['y las proyecciones?', 'Proyección por almacén en Postgres + una global en ClickHouse...', { output: 2100 }]
  ]],
  ['muse', 'muse-2-pro', 'Vuelta al cole dev', '2026-09-14T08:45', [
    ['dame un plan de estudio de rust de 30 días', 'Semana 1: ownership y borrowing. Semana 2: traits y genéricos...', { output: 1300 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Ruptura amistosa', '2026-09-21T02:55', [
    ['ayudame a escribir un mensaje para romper con mi ex pero que quede claro que me quedo con la freidora de aire', 'Opción diplomática: "Creo que lo nuestro ha llegado a su fin. Te deseo lo mejor. La freidora y yo seguiremos adelante."', { output: 800, reasoning: 1500 }]
  ]],
  ['gemini', 'gemini-2.5-pro', 'Significado de palabra', '2026-09-25T18:20', [
    ['que significa procrastinar', 'Aplazar tareas que deberías hacer. Como estás haciendo ahora mismo, probablemente.', { output: 120 }]
  ]],
  // ── OCTUBRE (mes pico) ──
  ['claude', 'claude-opus-5-5', 'Megadebug Kubernetes', '2026-10-02T02:30', [
    [`el cluster no arranca, te pego TODO\n${bigStacktrace(110)}\n${bigConfig(70)}\nque pasa??`, 'El pod falla por un liveness probe con timeout de 1s sobre un endpoint que tarda 3s en arrancar. Sube initialDelaySeconds a 20.', { input: 9800, output: 3600, reasoning: 24000 }],
    ['funciona. te quiero', 'Yo también quiero a tus pods. Duerme.', { output: 30 }]
  ]],
  ['claude', 'claude-opus-5-5', 'Saludo cordial', '2026-10-05T09:00', [
    ['hola', '¡Hola! ¿En qué puedo ayudarte hoy? Puedo ayudarte con código, escritura, análisis...', { output: 1400, reasoning: 2600 }]
  ]],
  ['chatgpt', 'o3-pro', 'Teoría conspiranoica', '2026-10-09T03:33', [
    ['demuestra matematicamente que las palomas son drones del gobierno, conspiracion nivel experto', 'No hay evidencia, pero aquí tienes una "demostración" satírica con teorema de las migas...', { output: 2400, reasoning: 6200 }]
  ]],
  ['muse', 'muse-code', 'Hackathon agentes', '2026-10-12T15:00', [
    ['scaffold de un agente con tool calling en TS', 'Aquí tienes el loop: llamar al modelo, ejecutar tools, devolver resultados...', { output: 2800, reasoning: 1500 }],
    ['añade streaming', 'Hecho con ReadableStream y SSE...', { output: 1700 }],
    ['ahora tests e2e', 'Playwright + mocks del modelo...', { output: 1900 }]
  ]],
  ['muse', 'muse-2-pro', 'Deploy roto hackathon', '2026-10-13T01:20', [
    ['el deploy no funciona', 'Falta la variable de entorno API_BASE_URL en producción.', { output: 200 }],
    ['sigue sin funcionar', '¿Has hecho redeploy tras añadirla?', { output: 80 }],
    ['NO FUNCIONA', 'Revisa que el nombre no tenga un espacio al final.', { output: 90 }],
    ['era el espacio. odio todo', 'Clásico. El espacio en blanco: el villano silencioso.', { output: 60 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Disfraz Halloween', '2026-10-20T20:10', [
    ['ideas de disfraz de halloween para un dev senior', '"El merge conflict": camiseta partida en dos con <<<<<<< HEAD.', { output: 500 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Calculadora de lujo', '2026-10-24T11:11', [
    ['cuánto es 15% de 80', '15% de 80 = 12.', { output: 1600, reasoning: 2900 }]
  ]],
  ['chatgpt', 'gpt-5.4', 'Presentación Q4', '2026-10-28T16:40', [
    ['estructura para una presentación de resultados Q4 en 10 slides', '1) Portada 2) Highlights 3) Métricas clave...', { output: 900 }],
    ['gracias!', '¡Suerte!', { output: 10 }]
  ]],
  ['claude', 'claude-sonnet-5-5', 'Refactor legacy PHP', '2026-10-30T14:00', [
    ['tengo un archivo PHP de 6000 líneas llamado utils_final_v2_DEFINITIVO.php, por dónde empiezo', 'Primero, respira. Luego tests de caracterización y extrae por responsabilidades...', { output: 2600, reasoning: 1800 }]
  ]],
  // ── NOVIEMBRE ──
  ['muse', 'muse-code', 'Black Friday cache', '2026-11-27T22:30', [
    ['el redis se cae en black friday, que hago', 'Activa maxmemory-policy allkeys-lru y añade réplicas de lectura.', { output: 1200 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Convence a mi pareja', '2026-11-08T21:00', [
    ['convence a mi pareja de que necesitamos un tercer monitor en el salón', 'Argumento ergonómico, argumento de productividad y argumento de "es para ver recetas".', { output: 700 }]
  ]],
  ['claude', 'claude-opus-5-5', 'Insomnio de noviembre', '2026-11-15T03:58', [
    ['no puedo dormir. explicame la mecanica cuantica como si fuera mi abuela pero en verso', 'Abuela, la partícula es como tu nieto: está en todas partes hasta que la miras...', { output: 1100, reasoning: 1700 }]
  ]],
  ['gemini', 'gemini-4-carbon', 'Días de noviembre', '2026-11-20T10:00', [
    ['cuantos dias tiene noviembre', '30 días.', { output: 20 }]
  ]],
  // ── DICIEMBRE ──
  ['chatgpt', 'gpt-6.2-sol', 'Discurso cena de empresa', '2026-12-01T18:30', [
    ['escribe un brindis para la cena de empresa sin mencionar los 3 despliegues fallidos', '"Brindo por un año de aprendizaje continuo, resiliencia y rollbacks... perdón, por los retos."', { output: 600 }]
  ]],
  ['claude', 'claude-sonnet-5-5', 'Wrapped de mis prompts', '2026-12-03T12:00', [
    ['oye, ¿he sido muy pesado este año contigo? sé sincero', 'Digamos que la coma de abril y el CSS de abril forman parte de nuestra historia compartida.', { output: 300 }]
  ]],
  // ── Hilos largos extra ──
  ['chatgpt', 'gpt-5.4', 'Mudanza a Lisboa', '2026-06-15T19:00', [
    ['me mudo a Lisboa en septiembre, checklist por favor', 'NIF, NISS, cuenta bancaria, contrato de alquiler, empadronamiento...', { output: 900 }],
    ['y lo del NIF como va', 'Puedes pedirlo en Finanças con pasaporte y dirección. O vía representante fiscal.', { output: 500 }],
    ['barrios para vivir siendo dev remoto', 'Arroios, Alvalade, Campo de Ourique... Evita Bairro Alto si quieres dormir.', { output: 600 }],
    ['gracias! eres un crack', '¡Boa sorte! 🇵🇹', { output: 20 }]
  ]],
  ['claude', 'claude-sonnet-5-5', 'Entrevista técnica', '2026-09-10T18:00', [
    ['simula una entrevista técnica de system design, tú eres el entrevistador', 'Perfecto. Diseña un acortador de URLs para 100M usuarios diarios.', { output: 300 }],
    ['vale, empezaría con una API REST y una base de datos', '¿Qué base de datos y por qué? ¿Cómo generas los IDs?', { output: 200 }],
    ['postgres y un hash de la url', '¿Y las colisiones? ¿Y la lectura a 100k RPS?', { output: 180 }],
    ['cache en redis delante y base62 con un contador distribuido', 'Mucho mejor. Feedback: buena evolución, menciona antes el cálculo de capacidad.', { output: 900, reasoning: 800 }],
    ['gracias, muy útil', '¡Mucha suerte en la real!', { output: 30 }]
  ]],
  ['muse', 'muse-code', 'Pipeline de datos', '2026-10-16T10:30', [
    ['pipeline ETL de S3 a ClickHouse con dbt', 'Arquitectura: S3 → Airbyte → ClickHouse → dbt models...', { output: 2200, reasoning: 1100 }],
    ['añade tests de calidad de datos', 'dbt tests: not_null, unique, relationships, más dbt-expectations...', { output: 1400 }],
    ['y alertas en slack', 'Usa dbt Cloud webhooks o un job de Airflow con SlackWebhookOperator.', { output: 700 }],
    ['perfecto gracias', '¡Data feliz!', { output: 15 }]
  ]],
  ['gemini', 'gemini-4-carbon', 'Plan de entreno', '2026-01-25T08:00', [
    ['plan para correr mi primera media maratón en 12 semanas', 'Semana 1-4: base aeróbica 3 días/semana...', { output: 1300 }],
    ['me duele la rodilla en la semana 3', 'Reduce volumen, fortalece glúteo medio y consulta a un fisio.', { output: 500 }],
    ['vale y que zapatillas', 'Busca amortiguación neutra con buen drop; pruébalas en tienda.', { output: 400 }],
    ['gracias!!', '¡A por esos 21K!', { output: 15 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Debug React re-renders', '2026-10-22T02:40', [
    ['mi componente se re-renderiza 400 veces por segundo', 'Probablemente un objeto nuevo en cada render en las deps de useEffect.', { output: 800, reasoning: 1200 }],
    ['no es eso', '¿Usas un contexto que cambia en cada render? Memoiza el value con useMemo.', { output: 600 }],
    ['sigue sin funcionar', 'Pega el componente y el provider, por favor.', { output: 100 }],
    ['otra vez mal, te dije que no uso context', 'Entonces revisa el setState dentro del render: es un bucle.', { output: 300 }],
    ['era eso. perdona por los gritos', 'Sin rencor. Los re-renders sacan lo peor de todos.', { output: 40 }]
  ]],
  ['claude', 'claude-haiku-5-5', 'Correo de baja', '2026-11-03T09:15', [
    ['email para darme de baja del gimnasio sin que me intenten retener', 'Asunto: Solicitud de baja. Texto breve, firme y con referencia a tu número de socio.', { output: 300 }],
    ['más firme', 'Añade: "No deseo recibir ofertas de retención. Solicito confirmación por escrito."', { output: 150 }],
    ['perfecto gracias', '¡Libertad!', { output: 10 }]
  ]],
  // ── MARATONES DE ARQUITECTURA Y RACHA DE OCTUBRE (10-17 OCT) ──
  ['claude', 'claude-opus-5-5', 'Sesión maratón: motor de facturación distribuido', '2026-10-10T10:15', [
    ['Necesito diseñar un motor de facturación idempotente en TypeScript con eventos outbox en Postgres, reintentos exponenciales y conciliación nocturna con Stripe. Dame el esquema de tablas y los contratos de dominio completos.', 'Te propongo un esquema con tablas `billing_outbox`, `ledger_entries` y `idempotency_keys`, además de máquinas de estado estrictas para cada factura...', { asstInput: 980_000, output: 695_000, reasoning: 1_120_000 }],
    ['Ahora añade el worker de procesamiento concurrente usando SKIP LOCKED, manejo de webhooks duplicados fuera de orden y una batería completa de pruebas de integración simulando caídas de red.', 'Aquí tienes el worker con bloqueo optimista, validación HMAC de firmas, tabla de deduplicación y suite de 18 casos límite...', { asstInput: 1_110_000, output: 720_000, reasoning: 990_000 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Sesión maratón: compilador DSL de reglas', '2026-10-11T11:40', [
    ['Quiero construir un pequeño compilador de reglas de negocio en JavaScript puro que parsee expresiones booleanas, valide tipos en tiempo de compilación y emita funciones optimizadas sin usar eval ni dependencias externas.', 'Diseñamos lexer, parser descendente recursivo con precedencia de operadores, comprobador de AST y generador de bytecode seguro...', { asstInput: 1_220_000, output: 810_000, reasoning: 910_000 }],
    ['Extiende la gramática para soportar listas, operadores temporales, diagnósticos con número de línea y columna exactos, y benchmarks comparando contra evaluación interpretada.', 'Incluyo los spans en cada token del AST, mensajes de error contextuales y un evaluador compilado mediante closures tipados...', { asstInput: 1_240_000, output: 830_000, reasoning: 900_000 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Sesión maratón: pipeline RAG multimodal', '2026-10-12T15:20', [
    ['Ayúdame a estructurar un pipeline de ingesta documental capaz de indexar PDFs técnicos con tablas complejas, diagramas de arquitectura y fragmentos de código, manteniendo citas verificables por párrafo en cada respuesta.', 'Dividimos la ingesta en segmentación semántica por jerarquía de encabezados, extracción tabular estructurada e índices híbridos BM25 + densos...', { asstInput: 1_360_000, output: 740_000, reasoning: 890_000 }],
    ['Detalla la estrategia de re-ranking cruzado, evaluación automática de alucinaciones sobre citas y caché semántica para reducir latencia por debajo de 450ms en producción.', 'Definimos métricas faithfulness/relevance, caché por similitud coseno con TTL adaptativo y trazabilidad completa por chunk...', { asstInput: 1_380_000, output: 750_000, reasoning: 880_000 }]
  ]],
  ['muse', 'muse-2-pro', 'Sesión maratón: design system multi-tema', '2026-10-13T18:05', [
    ['Necesitamos un sistema de diseño accesible en CSS moderno y Web Components sin frameworks, con soporte para alto contraste, navegación por teclado completa, transiciones suaves y tokens semánticos exportables.', 'Estructuramos tres capas de tokens (primitivos, semánticos y de componente), gestión de foco roving tabindex y primitives WCAG AA...', { asstInput: 1_190_000, output: 705_000, reasoning: 870_000 }],
    ['Añade los componentes de tabla virtualizada para cincuenta mil filas, selector de comandos tipo spotlight y pruebas automatizadas de contraste y atributos ARIA.', 'Implementamos virtualización por ventana de scroll con ResizeObserver, combobox accesible y verificador de ratios de contraste...', { asstInput: 1_230_000, output: 725_000, reasoning: 860_000 }]
  ]],
  ['chatgpt', 'o3-pro', 'Sesión maratón: optimización de consultas analíticas', '2026-10-14T14:10', [
    ['Tenemos una tabla particionada de cuatro mil millones de eventos en Postgres donde las consultas de cohortes mensuales tardan cuarenta segundos. Analiza índices BRIN, vistas materializadas incrementales y particionado óptimo.', 'Revisamos selectividad de filtros temporales, índices compuestos parciales, preagregaciones por rollup horario y planes EXPLAIN ANALYZE...', { asstInput: 960_000, output: 690_000, reasoning: 1_040_000 }],
    ['Propón también el plan de backfill sin bloquear escrituras activas, políticas de retención automatizadas con pg_partman y alertas de bloat en índices.', 'Detallo migración en lotes acotados por clave primaria, monitoreo de autovacuum y rotación automática de particiones antiguas...', { asstInput: 970_000, output: 695_000, reasoning: 1_030_000 }]
  ]],
  ['claude', 'claude-opus-5-5', 'Sesión maratón: protocolo de sincronización offline', '2026-10-15T16:45', [
    ['Diseña un motor de sincronización local-first con IndexedDB y CRDTs basado en relojes vectoriales híbridos para resolver ediciones concurrentes en documentos colaborativos sin perder cambios offline.', 'Modelamos operaciones LWW-Element-Set y RGA para secuencias de texto, compactación periódica de historial y protocolo delta-state...', { asstInput: 1_095_000, output: 715_000, reasoning: 1_035_000 }],
    ['Incluye la estrategia de reconexión por WebSockets con backoff, verificación de integridad mediante árboles de Merkle y recuperación ante corrupción de almacenamiento local.', 'Añadimos sincronización por rangos de hash para minimizar ancho de banda y snapshots firmados en IndexedDB...', { asstInput: 1_105_000, output: 710_000, reasoning: 1_015_000 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Sesión maratón: observabilidad OpenTelemetry', '2026-10-16T12:30', [
    ['Queremos instrumentar una malla de doce microservicios con OpenTelemetry manteniendo trazas distribuidas de extremo a extremo, muestreo basado en colas de latencia y correlación automática con logs estructurados.', 'Configuramos OTel Collector con tail-based sampling, propagación W3C TraceContext y exportación eficiente hacia almacenamiento columnar...', { asstInput: 1_350_000, output: 730_000, reasoning: 870_000 }]
  ]],
  ['muse', 'muse-2-pro', 'Sesión maratón: editor visual de flujos', '2026-10-17T19:00', [
    ['Construye la arquitectura de un lienzo interactivo SVG/Canvas para editar grafos dirigidos acíclicos con zoom fluido, selección múltiple por lazo, deshacer/rehacer ilimitado y detección de ciclos en tiempo real.', 'Implementamos grafo inmutable con patrón command para undo/redo, cálculo espacial R-tree para hit-testing y validación topológica incremental...', { asstInput: 1_210_000, output: 720_000, reasoning: 865_000 }]
  ]],
  ['chatgpt', 'gpt-6.2-sol', 'Sesión maratón: hardening de contenedores', '2026-07-19T11:20', [
    ['Audita esta arquitectura de despliegue en Kubernetes: quiero políticas zero-trust con NetworkPolicies, imágenes distroless firmadas con cosign, rotación de secretos y límites estrictos de seccomp y AppArmor.', 'Definimos manifiestos base con rootfs de solo lectura, drop ALL capabilities, políticas egress mínimas y verificación en admission controller...', { asstInput: 1_240_000, output: 735_000, reasoning: 895_000 }]
  ]],
  ['claude', 'claude-opus-5-5', 'Sesión maratón: refactor de cola de trabajos', '2026-08-24T17:15', [
    ['Necesito transformar un sistema frágil de colas en memoria en una arquitectura resiliente con dead-letter queues, aislamiento por tenant, backpressure adaptativo y métricas de saturación en tiempo real.', 'Planteamos colas particionadas por prioridad, algoritmo token bucket por tenant, drenaje controlado en apagado limpio y observabilidad completa...', { asstInput: 1_085_000, output: 705_000, reasoning: 1_025_000 }]
  ]],
  ['gemini', 'gemini-4-neon', 'Sesión maratón: buscador full-text en cliente', '2026-09-14T10:50', [
    ['Diseña un motor de búsqueda instantánea en navegador capaz de indexar treinta mil notas en español con lematización ligera, tolerancia a errores tipográficos mediante distancia de Levenshtein y resaltado.', 'Creamos un índice invertido compacto con trigramas, normalización diacrítica, ranking BM25 en Web Worker y fragmentos resaltados...', { asstInput: 1_370_000, output: 745_000, reasoning: 875_000 }]
  ]],
  ['muse', 'muse-2-pro', 'Sesión maratón: streaming de audio WebRTC', '2026-11-18T16:10', [
    ['Implementa la arquitectura de sala de audio de baja latencia sobre WebRTC con servidor SFU, cancelación adaptativa de eco, indicador de hablante activo y reconexión transparente al cambiar de red WiFi a 5G.', 'Detallamos negociación SDP, simulación ICE restart sin corte percibido, análisis de niveles vía Web Audio API y control dinámico de bitrate...', { asstInput: 1_225_000, output: 725_000, reasoning: 860_000 }]
  ]],
  ['chatgpt', 'o3-pro', 'Sesión maratón: auditoría de rendimiento Node', '2026-12-02T11:05', [
    ['Nuestro servicio HTTP en Node procesa tráfico alto pero sufre picos de latencia P99 cada minuto. Guía paso a paso con flamegraphs, perf_hooks, análisis de GC y optimización de serialización JSON.', 'Analizamos presión de asignación en objetos temporales, event loop delay con monitorEventLoopDelay, streams de respuesta y pooling de buffers...', { asstInput: 975_000, output: 695_000, reasoning: 1_045_000 }]
  ]]
];

function buildConversations() {
  const out = [];
  SPEC.forEach(([provider, model, title, start, turns], ci) => {
    const convId = `demo-${provider}-${pad(ci + 1)}`;
    const messages = [];
    let ts = `${start}:00${TZ}`;
    turns.forEach(([u, a, opts = {}], ti) => {
      if (ti > 0) ts = addMinutes(ts, opts.gap ?? 3 + ((ci + ti) % 5));
      const userMsg = { id: `${convId}-u${ti + 1}`, role: 'user', content: u, timestamp: ts, model, provider };
      if (opts.input) userMsg.inputTokens = opts.input;
      messages.push(userMsg);
      const replyTs = addMinutes(ts, 1);
      const asst = { id: `${convId}-a${ti + 1}`, role: 'assistant', content: a, timestamp: replyTs, model, provider };
      if (opts.output) asst.outputTokens = opts.output;
      if (opts.reasoning) asst.reasoningTokens = opts.reasoning;
      if (opts.asstInput !== undefined) asst.inputTokens = opts.asstInput;
      else if (opts.output || opts.reasoning) asst.inputTokens = 0;
      messages.push(asst);
      ts = replyTs;
    });
    out.push({
      id: convId,
      accountId: `demo-${provider}`,
      provider,
      title,
      createdAt: messages[0].timestamp,
      updatedAt: messages[messages.length - 1].timestamp,
      model,
      messages
    });
  });
  return out;
}

/**
 * @param {'all'|'chatgpt'|'claude'|'muse'|'gemini'|string} [provider]
 * @returns {import('../shared/contracts.mjs').NormalizedConversation[]}
 */
export function getDemoConversations(provider = 'all') {
  const all = buildConversations();
  if (!provider || provider === 'all') return all;
  const pid = normalizeProviderId(provider);
  return all.filter((c) => c.provider === pid);
}

const HANDLES = {
  chatgpt: '@promptlord_gpt',
  claude: '@opus_enjoyer',
  muse: '@css_sufridor',
  gemini: '@croqueta_analyst',
  local: '@terminal_goblin'
};

/**
 * @param {string} provider
 */
export function getDemoAccountMetadata(provider) {
  const pid = normalizeProviderId(provider);
  const p = PROVIDERS[pid] || PROVIDERS.local;
  return {
    id: `demo-${pid}`,
    provider: pid,
    mode: 'demo',
    label: `${p.shortName} (Demo)`,
    handle: HANDLES[pid] || '@demo',
    subscriptionMonthlyUsd: p.defaultSubscriptionUsd
  };
}
