# AI Wrapped 2026 🎁

Tu año con la IA, contado al estilo *Wrapped*: conecta tus cuentas de ChatGPT, Claude, Muse, Gemini y tus CLIs locales, y descubre cuántos tokens quemaste, cuál fue tu mensaje más caro y qué burradas le preguntaste a una máquina a las 3 de la mañana.

Cero dependencias: Node.js ≥ 20 y un navegador.

## Funcionalidades

- **Cuentas conectadas** — modo demo, clave API (enmascarada, nunca se guarda en claro) o importación de exportaciones JSON/JSONL.
- **Tokens quemados** — entrada, salida y razonamiento por proveedor y modelo, con valor estimado en API frente a lo que pagas de suscripción (ROI).
- **El mensaje más caro** — el prompt que más tokens se llevó por delante.
- **Hall of Shame de burradas** — detección de monólogos, preguntas a deshoras, insultos a la IA y otras joyas.
- **Modo story de 10 slides** — navegación con teclado/táctil, auto-avance, confeti y sonido.
- **Pósters PNG descargables** — exporta tus slides favoritas para compartir.

## Inicio rápido

```bash
node server/index.mjs        # o: npm start
# abre http://127.0.0.1:3456
```

Pulsa **Cargar demo** para ver el Wrapped con datos de ejemplo. Puerto configurable con `PORT=4000`. El estado se guarda en `.data/state.json`.

## Tests y verificación

```bash
node --test tests/*.test.mjs   # tests unitarios
node scripts/verify.mjs        # sintaxis, motor, index.html, servidor y API end-to-end
```

`verify.mjs` sale con código `0` si todo está en verde y `1` en cualquier fallo.

## Exportar tu historial real

| Proveedor | Cómo exportar | Archivo a importar |
|---|---|---|
| **ChatGPT** | Ajustes → Controles de datos → Exportar datos; descarga el ZIP del email | `conversations.json` |
| **Claude** | Ajustes → Privacidad → Exportar datos; descarga el paquete del email | `conversations.json` |
| **Muse** | Ajustes → Cuenta → Exportar historial | JSON exportado |
| **Gemini** | [Google Takeout](https://takeout.google.com) → *Actividad de Gemini Apps* en formato JSON | `MyActivity.json` |
| **CLI Local** | Logs de sesión JSONL de tus CLIs (p. ej. `~/.claude/projects/**/*.jsonl`, `~/.codex/sessions/**/*.jsonl`) | `*.jsonl` |

Arrastra el archivo a la app; el proveedor se detecta automáticamente. Todo se procesa en local: nada sale de tu máquina.

## Créditos — orquestación multi-modelo

Construido por un equipo de 6 subagentes orquestados (todos en modo `low`):

- **Gemini 4 Neon (low) × 2** — Sistema visual estilo Spotify Wrapped, CSS, gráficas SVG, deck de 10 slides + App Shell, Hub de cuentas y Explorador.
- **Claude Opus 5.5 (low) × 2** — Motor de analítica, tokenizador, detector de burradas, arquetipos y datos demo + auditoría de integración, script de verificación y documentación.
- **GPT 6.2 Sol (low) × 2** — Servidor HTTP, persistencia segura sin secretos, 5 conectores/importadores + exportador de pósters PNG en Canvas 2D, fixtures reales y suite de 27 tests.
