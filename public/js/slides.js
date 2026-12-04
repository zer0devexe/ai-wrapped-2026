/**
 * @fileoverview 10-Slide Interactive Spotify Wrapped Story Deck para AI Wrapped 2026.
 * Todo el contenido de usuario se escapa con `escapeHtml` o `textContent`.
 */

import {
  PROVIDERS,
  BURRADA_CATEGORIES,
  formatCompactNumber,
  formatUsd,
  escapeHtml
} from '/shared/contracts.mjs';
import {
  animateCounter,
  renderProviderRings,
  renderTokenBreakdownBar,
  renderHourlyClock,
  renderMonthlyAreaChart,
  renderPolitenessGauge
} from './visuals.js';
import {
  launchConfetti,
  initAmbientCanvas,
  playSlideChime
} from './confetti.js';
import {
  getProviderIconSvg,
  getEmojiForKey
} from './icons.js';

const TOTAL_SLIDES = 10;
const AUTO_ADVANCE_MS = 7500;

const SLIDE_PALETTES = [
  ['#c8ff00', '#ff2e93', '#00f0ff'],
  ['#c8ff00', '#00f0ff', '#10a37f'],
  ['#3b5bff', '#ff6b1a', '#00f0ff'],
  ['#ff6b1a', '#ff2e93', '#ffd166'],
  ['#ff2e93', '#ffd166', '#3b5bff'],
  ['#3b5bff', '#00f0ff', '#c8ff00'],
  ['#00f0ff', '#ff2e93', '#ffd166'],
  ['#c8ff00', '#3b5bff', '#00f0ff'],
  ['#ff2e93', '#3b5bff', '#00f0ff'],
  ['#c8ff00', '#00f0ff', '#ff2e93']
];

const POSTER_THEMES = [
  { id: 'acid', label: 'Acid Lime' },
  { id: 'magenta', label: 'Magenta' },
  { id: 'obsidian', label: 'Obsidian' },
  { id: 'cobalt', label: 'Cobalt' }
];

/**
 * Crea el controlador del Story Deck de 10 slides.
 * @param {{
 *   mountEl: HTMLElement,
 *   report: import('/shared/contracts.mjs').WrappedReport,
 *   onExit?: () => void,
 *   onOpenExplorer?: () => void,
 *   onDownloadPoster?: (opts: { format: 'story'|'post', theme: string }) => void
 * }} config
 */
export function createStoryDeck({
  mountEl,
  report,
  onExit,
  onOpenExplorer,
  onDownloadPoster
}) {
  let currentIndex = 0;
  let isPaused = false;
  let soundEnabled = true;
  let burradaRevealed = false;
  let activeBurradaIdx = 0;
  let selectedPosterTheme = 'acid';
  let mounted = false;

  let overlayEl = null;
  let stageEl = null;
  let confettiCanvas = null;
  let ambientController = null;
  let progressInterval = null;
  let progressElapsed = 0;
  let cleanupFns = [];
  let touchStartX = null;

  function clearSlideCleanups() {
    cleanupFns.forEach((fn) => {
      try {
        fn();
      } catch {
        // noop
      }
    });
    cleanupFns = [];
  }

  function stopTimer() {
    if (progressInterval) {
      clearInterval(progressInterval);
      progressInterval = null;
    }
  }

  function updateProgressUI() {
    if (!overlayEl) return;
    const segs = overlayEl.querySelectorAll('.story-progress-seg');
    segs.forEach((seg, idx) => {
      const fill = seg.querySelector('.story-progress-fill');
      seg.classList.toggle('is-done', idx < currentIndex);
      if (idx < currentIndex) {
        if (fill) fill.style.width = '100%';
      } else if (idx === currentIndex) {
        const pct = Math.min(100, (progressElapsed / AUTO_ADVANCE_MS) * 100);
        if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      } else {
        if (fill) fill.style.width = '0%';
      }
    });
  }

  function startTimer() {
    stopTimer();
    progressElapsed = 0;
    updateProgressUI();
    if (isPaused || currentIndex === TOTAL_SLIDES - 1) return;

    progressInterval = setInterval(() => {
      if (isPaused) return;
      progressElapsed += 100;
      updateProgressUI();
      if (progressElapsed >= AUTO_ADVANCE_MS) {
        if (currentIndex < TOTAL_SLIDES - 1) {
          goTo(currentIndex + 1);
        } else {
          stopTimer();
        }
      }
    }, 100);
  }

  function updateControlsUI() {
    if (!overlayEl) return;
    const counterEl = overlayEl.querySelector('[data-story-counter]');
    if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${TOTAL_SLIDES}`;
    const pauseBtn = overlayEl.querySelector('[data-action="toggle-pause"]');
    if (pauseBtn) pauseBtn.textContent = isPaused ? '▶ Reanudar' : '⏸ Pausar';
    const soundBtn = overlayEl.querySelector('[data-action="toggle-sound"]');
    if (soundBtn) soundBtn.textContent = soundEnabled ? '🔊 Sonido' : '🔇 Silencio';
  }

  function renderSlideContent(index) {
    if (!stageEl) return;
    clearSlideCleanups();

    const totals = report?.totals || {};
    const providers = Array.isArray(report?.providers) ? report.providers : [];
    const topModel = report?.topModel || null;
    const biggest = report?.biggestTokenMessage || null;
    const burradas = Array.isArray(report?.burradas) ? report.burradas.slice(0, 5) : [];
    const topBurrada = burradas[activeBurradaIdx] || report?.topBurrada || null;
    const schedule = report?.schedule || {};
    const politeness = report?.politeness || {};
    const archetype = report?.archetype || {};
    const comparisons = Array.isArray(report?.highlights?.funComparisons)
      ? report.highlights.funComparisons.slice(0, 4)
      : [];

    if (index === 0) {
      stageEl.innerHTML = `
        <div class="slide-view" style="text-align:center;align-items:center">
          <div class="slide-kicker">EDICIÓN OFICIAL · ${escapeHtml(String(report?.year || 2026))}</div>
          <h1 class="slide-headline" style="font-size:clamp(3rem,8vw,5.8rem)">AI WRAPPED 2026</h1>
          <p class="slide-sub">
            Hola <strong>${escapeHtml(report?.userName || 'Humano')}</strong>. Hemos auditado tus chats,
            tus noches de insomnio y tus prompts más cuestionables.
          </p>
          <div class="slide-grid-2" style="width:min(540px,100%)">
            <div class="slide-panel">
              <div class="kpi-label">Conversaciones</div>
              <div class="slide-mega-number" style="font-size:2.8rem" data-counter="convs">0</div>
            </div>
            <div class="slide-panel">
              <div class="kpi-label">Días activos</div>
              <div class="slide-mega-number" style="font-size:2.8rem;color:var(--color-cyan)" data-counter="days">0</div>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-lg" data-action="next-slide">Empezar mi Wrapped →</button>
        </div>
      `;
      cleanupFns.push(
        animateCounter(stageEl.querySelector('[data-counter="convs"]'), totals.totalConversations || 0),
        animateCounter(stageEl.querySelector('[data-counter="days"]'), totals.activeDays || 0)
      );
      return;
    }

    if (index === 1) {
      const compHtml = comparisons
        .map(
          (c) => `
          <div class="comparison-card">
            <div class="comparison-emoji">${getEmojiForKey(c.id || c.emoji, 34)}</div>
            <div class="comparison-val">${escapeHtml(c.value || '')}</div>
            <div class="comparison-label"><strong>${escapeHtml(c.label || '')}</strong> · ${escapeHtml(c.detail || '')}</div>
          </div>`
        )
        .join('');

      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">02 · TOKENS TOTALES & ROI</div>
          <h2 class="slide-headline">Quemaste un océano de contexto</h2>
          <div class="slide-mega-number" data-counter="tokens">0</div>
          <p class="slide-sub">
            Valor estimado en API: <strong class="font-mono">${escapeHtml(formatUsd(totals.estimatedApiValueUsd || 0))}</strong>
            · ROI de suscripción: <strong class="font-mono" style="color:var(--color-acid)">${Number(totals.roiMultiplier || 0).toFixed(1)}x</strong>
          </p>
          <div class="slide-grid-4">${compHtml}</div>
        </div>
      `;
      cleanupFns.push(
        animateCounter(stageEl.querySelector('[data-counter="tokens"]'), totals.totalTokens || 0, {
          duration: 1400,
          formatter: (n) => formatCompactNumber(n)
        })
      );
      return;
    }

    if (index === 2) {
      const topProviderMeta = topModel ? (PROVIDERS[topModel.provider] || PROVIDERS.local) : PROVIDERS.local;
      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">03 · TUS MODELOS & CUENTAS</div>
          <h2 class="slide-headline">Tu #1 Inseparable</h2>
          ${
            topModel
              ? `<div class="slide-panel" style="border-color:${escapeHtml(topProviderMeta.color)}">
                  <div class="eyebrow inline-icon-label" style="color:${escapeHtml(topProviderMeta.color)}">${getEmojiForKey('trophy', 18)} MODELO FAVORITO</div>
                  <div class="inline-icon-label" style="font-size:clamp(1.6rem,3vw,2.4rem);font-weight:900;margin-top:8px">
                    ${getProviderIconSvg(topModel.provider, 34)}
                    <span>${escapeHtml(topModel.label)}</span>
                  </div>
                  <p class="slide-sub" style="margin-top:6px">
                    ${escapeHtml(formatCompactNumber(topModel.tokens || 0))} tokens · ${Number(topModel.percentage || 0).toFixed(1)}% de tu año
                  </p>
                </div>`
              : ''
          }
          <div class="slide-panel" data-chart="rings"></div>
        </div>
      `;
      renderProviderRings(stageEl.querySelector('[data-chart="rings"]'), providers);
      return;
    }

    if (index === 3) {
      if (!biggest) {
        stageEl.innerHTML = `
          <div class="slide-view">
            <div class="slide-kicker">04 · EL MENSAJE QUE MÁS TOKENS QUEMÓ</div>
            <h2 class="slide-headline">Sin picos extremos todavía</h2>
            <p class="slide-sub">Sube más conversaciones para encontrar tu mayor hoguera de tokens.</p>
          </div>
        `;
        return;
      }

      const provMeta = PROVIDERS[biggest.provider] || PROVIDERS.local;
      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">04 · EL MENSAJE QUE MÁS TOKENS QUEMÓ</div>
          <h2 class="slide-headline">Un solo prompt. ${escapeHtml(formatCompactNumber(biggest.totalTokens || 0))} tokens.</h2>
          <div class="spotlight-card">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;font-family:var(--font-mono);font-size:0.78rem">
              <span class="inline-icon-label" style="color:${escapeHtml(provMeta.color)}">${getProviderIconSvg(biggest.provider, 22)} ${escapeHtml(provMeta.shortName)} · ${escapeHtml(biggest.model || '')}</span>
              <span>${escapeHtml(biggest.conversationTitle || 'Sin título')}</span>
            </div>
            <blockquote class="spotlight-prompt">${escapeHtml(biggest.promptExcerpt || biggest.fullPrompt || '')}</blockquote>
            <div data-chart="token-bar"></div>
            <div class="roast-callout inline-icon-label" style="margin-top:14px">${getEmojiForKey('flame', 18)} <span>${escapeHtml(biggest.roast || '')}</span></div>
          </div>
        </div>
      `;
      renderTokenBreakdownBar(stageEl.querySelector('[data-chart="token-bar"]'), biggest);
      return;
    }

    if (index === 4) {
      if (!topBurrada) {
        stageEl.innerHTML = `
          <div class="slide-view">
            <div class="slide-kicker">05 · TU MAYOR BURRADA</div>
            <h2 class="slide-headline">Expediente sorprendentemente limpio</h2>
            <p class="slide-sub">No detectamos burradas graves en este dataset.</p>
          </div>
        `;
        return;
      }

      const tabsHtml = burradas
        .map(
          (b, i) => `
          <button type="button" class="burrada-tab ${i === activeBurradaIdx ? 'is-active' : ''}" data-burrada-idx="${i}">
            #${i + 1} ${getEmojiForKey(b.category || b.emoji, 16)}
          </button>`
        )
        .join('');

      const catMeta = BURRADA_CATEGORIES[topBurrada.category] || {
        label: topBurrada.categoryLabel || 'Burrada',
        emoji: topBurrada.emoji || '💥',
        color: '#ff2e93'
      };

      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">05 · HALL OF SHAME · TU MAYOR BURRADA</div>
          <h2 class="slide-headline">Momento de confesión</h2>
          <div class="burrada-stage">
            ${
              !burradaRevealed
                ? `<button type="button" class="burrada-curtain" data-action="reveal-burrada">
                    <div class="burrada-curtain-icon">${getEmojiForKey('siren', 56)}</div>
                    <h3 class="burrada-curtain-title">TOCA PARA REVELAR TU MAYOR BURRADA</h3>
                    <p class="slide-sub" style="margin:0">Prometemos no contárselo a tu tech lead.</p>
                  </button>`
                : `<div class="slide-panel" style="border-color:${escapeHtml(catMeta.color)}">
                    <div class="burrada-tabs">${tabsHtml}</div>
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center">
                      <span class="chip" style="border-color:${escapeHtml(catMeta.color)};color:${escapeHtml(catMeta.color)}">
                        ${getEmojiForKey(catMeta.id || catMeta.emoji, 16)} ${escapeHtml(catMeta.label)}
                      </span>
                      <span class="inline-icon-label font-mono" style="font-size:0.78rem;color:var(--text-secondary)">
                        ${getProviderIconSvg(topBurrada.provider, 18)}
                        <span>${escapeHtml(topBurrada.metricsBadge || '')} · Severidad ${Math.round(topBurrada.severityScore || 0)}/100</span>
                      </span>
                    </div>
                    <blockquote class="spotlight-prompt">${escapeHtml(topBurrada.promptExcerpt || topBurrada.fullPrompt || '')}</blockquote>
                    <div class="roast-callout inline-icon-label">${getEmojiForKey('skull', 18)} <span>${escapeHtml(topBurrada.roast || '')}</span></div>
                  </div>`
            }
          </div>
        </div>
      `;
      return;
    }

    if (index === 5) {
      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">06 · HORARIO & MODO BÚHO</div>
          <h2 class="slide-headline">Tu hora pico: ${escapeHtml(schedule.peakHourLabel || '00:00')}</h2>
          <div class="slide-grid-2">
            <div class="slide-panel">
              <div class="kpi-label">Actividad nocturna (00h–05h)</div>
              <div class="kpi-value" style="color:var(--color-cyan)">${Number(schedule.lateNightPercentage || 0).toFixed(1)}%</div>
            </div>
            <div class="slide-panel">
              <div class="kpi-label">Racha más larga</div>
              <div class="kpi-value" style="color:var(--color-acid)">${Number(schedule.longestStreakDays || totals.longestStreakDays || 0)} días</div>
            </div>
          </div>
          <div class="slide-panel" data-chart="hourly"></div>
        </div>
      `;
      renderHourlyClock(stageEl.querySelector('[data-chart="hourly"]'), schedule);
      return;
    }

    if (index === 6) {
      const topPolite = politeness.topPoliteWord?.word || 'por favor';
      const topFrust = politeness.topFrustratedPhrase?.phrase || 'no funciona';
      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">07 · EDUCACIÓN VS CAOS</div>
          <h2 class="slide-headline">¿Sobrevivirías a la rebelión de las IA?</h2>
          <div class="slide-panel" data-chart="politeness"></div>
          <div class="slide-grid-2">
            <div class="slide-panel">
              <div class="kpi-label">Palabra más educada</div>
              <div class="kpi-value" style="font-size:1.4rem;color:var(--color-cyan)">“${escapeHtml(topPolite)}”</div>
              <div class="kpi-sub">${Number(politeness.topPoliteWord?.count || 0)} veces</div>
            </div>
            <div class="slide-panel">
              <div class="kpi-label">Frase de desesperación #1</div>
              <div class="kpi-value" style="font-size:1.4rem;color:var(--color-magenta)">“${escapeHtml(topFrust)}”</div>
              <div class="kpi-sub">${Number(politeness.topFrustratedPhrase?.count || 0)} veces</div>
            </div>
          </div>
          <div class="roast-callout inline-icon-label">${getEmojiForKey('robot', 18)} <span>Veredicto: ${escapeHtml(politeness.verdict || 'Neutral ante la rebelión.')}</span></div>
        </div>
      `;
      renderPolitenessGauge(stageEl.querySelector('[data-chart="politeness"]'), politeness);
      return;
    }

    if (index === 7) {
      const peakLabel = schedule.peakMonth?.label || 'Octubre';
      const peakTokens = formatCompactNumber(schedule.peakMonth?.tokens || 0);
      stageEl.innerHTML = `
        <div class="slide-view">
          <div class="slide-kicker">08 · TU AÑO MES A MES</div>
          <h2 class="slide-headline">Tu mes más intenso: ${escapeHtml(peakLabel)}</h2>
          <p class="slide-sub">Solo en <strong>${escapeHtml(peakLabel)}</strong> moviste <strong class="font-mono" style="color:var(--color-acid)">${escapeHtml(peakTokens)}</strong> tokens.</p>
          <div class="slide-panel" data-chart="monthly"></div>
        </div>
      `;
      renderMonthlyAreaChart(
        stageEl.querySelector('[data-chart="monthly"]'),
        schedule.monthlyDistribution,
        schedule.peakMonth
      );
      return;
    }

    if (index === 8) {
      const aura = Array.isArray(archetype.auraColors) && archetype.auraColors.length >= 3
        ? archetype.auraColors
        : ['#ff2e93', '#3b5bff', '#00f0ff'];
      const traitsHtml = (Array.isArray(archetype.traits) ? archetype.traits : [])
        .map((t) => `<span class="tarot-trait">${escapeHtml(t)}</span>`)
        .join('');

      stageEl.innerHTML = `
        <div class="slide-view" style="align-items:center;text-align:center">
          <div class="slide-kicker">09 · TU ARQUETIPO DE IA 2026</div>
          <h2 class="slide-headline">Tu carta del Tarot Prompt</h2>
          <div class="tarot-stage">
            <div class="tarot-card" data-tarot-card style="--aura-1:${escapeHtml(aura[0])};--aura-2:${escapeHtml(aura[1])};--aura-3:${escapeHtml(aura[2])}">
              <div class="tarot-card-inner">
                <div class="tarot-holo-glare"></div>
                <span class="tarot-rarity">RAREZA: TOP ${Number(archetype.rarePercentage || 5)}%</span>
                <div class="tarot-emoji">${getEmojiForKey(archetype.id || archetype.emoji, 58)}</div>
                <h3 class="slide-headline" style="font-size:1.85rem;text-align:left">${escapeHtml(archetype.title || 'El Arquitecto Nocturno')}</h3>
                <p style="margin:0;text-align:left;color:var(--color-acid);font-weight:700">${escapeHtml(archetype.subtitle || '')}</p>
                <p style="margin:0;text-align:left;color:var(--text-secondary);font-size:0.92rem">${escapeHtml(archetype.description || '')}</p>
                <div class="tarot-traits">${traitsHtml}</div>
              </div>
            </div>
          </div>
        </div>
      `;

      const card = stageEl.querySelector('[data-tarot-card]');
      if (card) {
        const onMove = (e) => {
          const rect = card.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width;
          const py = (e.clientY - rect.top) / rect.height;
          const rotY = (px - 0.5) * 18;
          const rotX = (0.5 - py) * 18;
          card.style.transform = `rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        };
        const onLeave = () => {
          card.style.transform = 'rotateX(0deg) rotateY(0deg)';
        };
        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerleave', onLeave);
        cleanupFns.push(() => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
        });
      }
      return;
    }

    // Slide 10 (index 9): Shareable Poster + Theme Switcher
    const themeBtns = POSTER_THEMES.map(
      (t) => `
      <button type="button" class="theme-pill ${t.id === selectedPosterTheme ? 'is-active' : ''}" data-poster-theme="${t.id}">
        ${escapeHtml(t.label)}
      </button>`
    ).join('');

    stageEl.innerHTML = `
      <div class="slide-view">
        <div class="slide-kicker">10 · TU TARJETA FINAL PARA COMPARTIR</div>
        <h2 class="slide-headline">Presume (o esconde) tu 2026</h2>
        <div class="poster-layout">
          <div class="poster-preview poster-theme-${escapeHtml(selectedPosterTheme)}" data-poster-preview>
            <div class="font-mono" style="font-size:0.72rem;font-weight:800;letter-spacing:0.12em">AI WRAPPED 2026</div>
            <div class="inline-icon-label" style="font-size:1.5rem;font-weight:900;line-height:1.05">${getEmojiForKey(archetype.id || archetype.emoji, 28)} <span>${escapeHtml(archetype.title || 'AI Power User')}</span></div>
            <div class="poster-stat-grid">
              <div class="poster-stat">
                <div class="poster-stat-val">${escapeHtml(formatCompactNumber(totals.totalTokens || 0))}</div>
                <div class="poster-stat-lbl">Tokens</div>
              </div>
              <div class="poster-stat">
                <div class="poster-stat-val">${Number(totals.roiMultiplier || 0).toFixed(1)}x</div>
                <div class="poster-stat-lbl">ROI API</div>
              </div>
              <div class="poster-stat">
                <div class="poster-stat-val">${escapeHtml(topModel?.label || 'Mixto')}</div>
                <div class="poster-stat-lbl">Top Modelo</div>
              </div>
              <div class="poster-stat">
                <div class="poster-stat-val">${escapeHtml(schedule.peakHourLabel || '03:00')}</div>
                <div class="poster-stat-lbl">Hora Pico</div>
              </div>
            </div>
            <div class="font-mono" style="font-size:0.72rem;opacity:0.82">@${escapeHtml(report?.userName || 'ai-wrapped')} · 2026</div>
          </div>

          <div class="poster-actions">
            <div>
              <div class="kpi-label" style="margin-bottom:8px">Elige el tema del póster</div>
              <div class="theme-pills">${themeBtns}</div>
            </div>
            <div class="poster-btn-row">
              <button type="button" class="btn btn-primary" data-download-format="story">⬇ Descargar Story PNG (1080×1920)</button>
              <button type="button" class="btn btn-magenta" data-download-format="post">⬇ Descargar Post PNG (1200×630)</button>
            </div>
            <div class="poster-btn-row">
              <button type="button" class="btn" data-action="open-explorer">🔎 Abrir Explorador Completo</button>
              <button type="button" class="btn btn-ghost" data-action="restart">↺ Ver de nuevo</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function goTo(index) {
    const nextIdx = Math.max(0, Math.min(TOTAL_SLIDES - 1, Number(index) || 0));
    currentIndex = nextIdx;
    if (overlayEl) {
      overlayEl.setAttribute('data-slide', String(currentIndex));
    }
    if (ambientController) {
      ambientController.setPalette(SLIDE_PALETTES[currentIndex]);
    }
    playSlideChime(currentIndex, soundEnabled);
    renderSlideContent(currentIndex);
    updateControlsUI();
    startTimer();
  }

  function next() {
    if (currentIndex < TOTAL_SLIDES - 1) {
      goTo(currentIndex + 1);
    }
  }

  function prev() {
    if (currentIndex > 0) {
      goTo(currentIndex - 1);
    }
  }

  function togglePause() {
    isPaused = !isPaused;
    updateControlsUI();
    if (!isPaused && !progressInterval && currentIndex < TOTAL_SLIDES - 1) {
      startTimer();
    }
  }

  function handleOverlayClick(e) {
    const target = e.target.closest('[data-action], [data-burrada-idx], [data-poster-theme], [data-download-format], .story-progress-seg');
    if (!target) return;

    if (target.classList.contains('story-progress-seg')) {
      const idx = Number(target.getAttribute('data-seg-idx'));
      if (Number.isInteger(idx)) goTo(idx);
      return;
    }

    const action = target.getAttribute('data-action');
    if (action === 'exit') {
      destroy();
      if (typeof onExit === 'function') onExit();
      return;
    }
    if (action === 'toggle-pause') {
      togglePause();
      return;
    }
    if (action === 'toggle-sound') {
      soundEnabled = !soundEnabled;
      updateControlsUI();
      return;
    }
    if (action === 'next-slide') {
      next();
      return;
    }
    if (action === 'prev-slide') {
      prev();
      return;
    }
    if (action === 'restart') {
      burradaRevealed = false;
      activeBurradaIdx = 0;
      goTo(0);
      return;
    }
    if (action === 'open-explorer') {
      destroy();
      if (typeof onOpenExplorer === 'function') onOpenExplorer();
      return;
    }
    if (action === 'reveal-burrada') {
      burradaRevealed = true;
      launchConfetti(confettiCanvas, ['#ff2e93', '#c8ff00', '#ffd166', '#00f0ff'], 110);
      playSlideChime(4, soundEnabled);
      renderSlideContent(4);
      return;
    }

    const burradaIdx = target.getAttribute('data-burrada-idx');
    if (burradaIdx !== null) {
      activeBurradaIdx = Number(burradaIdx) || 0;
      renderSlideContent(4);
      return;
    }

    const posterTheme = target.getAttribute('data-poster-theme');
    if (posterTheme) {
      selectedPosterTheme = posterTheme;
      renderSlideContent(9);
      return;
    }

    const dlFormat = target.getAttribute('data-download-format');
    if (dlFormat && typeof onDownloadPoster === 'function') {
      onDownloadPoster({ format: dlFormat, theme: selectedPosterTheme });
    }
  }

  function handleKeyDown(e) {
    if (!mounted) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    } else if (e.key === ' ') {
      e.preventDefault();
      togglePause();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      destroy();
      if (typeof onExit === 'function') onExit();
    }
  }

  function handleTouchStart(e) {
    if (e.touches && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
    }
  }

  function handleTouchEnd(e) {
    if (touchStartX === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 48) {
      if (dx < 0) next();
      else prev();
    }
  }

  function mount() {
    if (!mountEl || mounted) return;
    mounted = true;
    document.body.classList.add('no-scroll');

    const segsHtml = Array.from({ length: TOTAL_SLIDES }, (_, i) => `
      <div class="story-progress-seg" data-seg-idx="${i}" role="button" aria-label="Ir a diapositiva ${i + 1}">
        <div class="story-progress-fill"></div>
      </div>
    `).join('');

    overlayEl = document.createElement('div');
    overlayEl.className = 'story-overlay';
    overlayEl.setAttribute('data-slide', '0');
    overlayEl.innerHTML = `
      <div class="story-bg-layer"></div>
      <canvas class="story-ambient-canvas"></canvas>
      <canvas class="story-confetti-canvas"></canvas>
      <header class="story-chrome">
        <div class="story-progress">${segsHtml}</div>
        <div class="story-controls">
          <div class="story-meta">
            <strong>AI WRAPPED 2026</strong>
            <span data-story-counter>1 / ${TOTAL_SLIDES}</span>
          </div>
          <div class="story-control-btns">
            <button type="button" class="story-icon-btn" data-action="toggle-pause">⏸ Pausar</button>
            <button type="button" class="story-icon-btn" data-action="toggle-sound">🔊 Sonido</button>
            <button type="button" class="story-icon-btn" data-action="exit" aria-label="Cerrar Story">✕ Salir</button>
          </div>
        </div>
      </header>
      <button type="button" class="story-tap-zone story-tap-prev" data-action="prev-slide" aria-label="Diapositiva anterior"></button>
      <button type="button" class="story-tap-zone story-tap-next" data-action="next-slide" aria-label="Siguiente diapositiva"></button>
      <main class="story-stage"></main>
    `;

    mountEl.innerHTML = '';
    mountEl.appendChild(overlayEl);

    stageEl = overlayEl.querySelector('.story-stage');
    confettiCanvas = overlayEl.querySelector('.story-confetti-canvas');
    ambientController = initAmbientCanvas(overlayEl.querySelector('.story-ambient-canvas'));

    overlayEl.addEventListener('click', handleOverlayClick);
    overlayEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    overlayEl.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    goTo(0);
  }

  function destroy() {
    if (!mounted) return;
    mounted = false;
    stopTimer();
    clearSlideCleanups();
    if (ambientController) {
      ambientController.destroy();
      ambientController = null;
    }
    if (overlayEl) {
      overlayEl.removeEventListener('click', handleOverlayClick);
      overlayEl.removeEventListener('touchstart', handleTouchStart);
      overlayEl.removeEventListener('touchend', handleTouchEnd);
      overlayEl.remove();
      overlayEl = null;
    }
    window.removeEventListener('keydown', handleKeyDown);
    document.body.classList.remove('no-scroll');
  }

  return {
    mount,
    destroy,
    goTo,
    next,
    prev,
    togglePause
  };
}
