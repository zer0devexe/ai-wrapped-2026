/**
 * @fileoverview Punto de entrada principal y controlador de vistas para AI Wrapped 2026.
 * Gestiona bootstrap, detección online/offline, routing (hub | story | explorer),
 * filtros, gráficas, galería de burradas y exportación de pósters PNG.
 */

import {
  PROVIDERS,
  PROVIDER_ORDER,
  BURRADA_CATEGORIES,
  WRAPPED_YEAR,
  formatCompactNumber,
  formatUsd,
  escapeHtml
} from '/shared/contracts.mjs';
import { generateWrapped } from '/engine/analyzer.mjs';
import { getDemoConversations, getDemoAccountMetadata } from '/engine/demo-data.mjs';
import { estimateMessageTokens } from '/engine/tokenizer.mjs';
import { initAmbientCanvas } from './confetti.js';
import {
  renderProviderRings,
  renderHourlyClock,
  renderMonthlyAreaChart,
  renderPolitenessGauge
} from './visuals.js';
import { createStoryDeck } from './slides.js';
import { downloadWrappedPoster } from './poster-export.js';
import { initAccountsUI } from './accounts-ui.js';
import { getProviderIconSvg, getEmojiForKey } from './icons.js';

const DEMO_PROVIDERS = PROVIDER_ORDER.filter((id) => id !== 'local');

const state = {
  online: false,
  view: 'hub',
  lastNonStoryView: 'hub',
  providerFilter: 'all',
  burradaCategory: 'all',
  searchQuery: '',
  explorerPosterTheme: 'acid',
  accounts: [],
  report: null,
  conversations: [],
  offlineConversations: []
};

let activeStoryDeck = null;
let accountsController = null;
let searchTimer = null;

// DOM References
const statusBadgeEl = document.getElementById('server-status-badge');
const statusTextEl = document.getElementById('server-status-text');
const navTabs = Array.from(document.querySelectorAll('.nav-tab[data-view]'));
const viewPanels = Array.from(document.querySelectorAll('[data-view-panel]'));
const storyMountEl = document.getElementById('story-mount');
const toastContainerEl = document.getElementById('toast-container');

// Hub counters & CTAs
const hubStatAccounts = document.getElementById('hub-stat-accounts');
const hubStatConvs = document.getElementById('hub-stat-conversations');
const hubStatTokens = document.getElementById('hub-stat-tokens');
const hubStatRoi = document.getElementById('hub-stat-roi');
const btnLoadFullDemo = document.getElementById('btn-load-full-demo');
const btnLaunchWrapped = document.getElementById('btn-launch-wrapped');
const btnResetAll = document.getElementById('btn-reset-all');
const brandHomeLink = document.getElementById('brand-home-link');

// Explorer elements
const btnExplorerStory = document.getElementById('btn-explorer-story');
const providerFilterPillsEl = document.getElementById('provider-filter-pills');
const explorerSearchInput = document.getElementById('explorer-search');
const explorerKpiGrid = document.getElementById('explorer-kpi-grid');
const chartProviderRings = document.getElementById('chart-provider-rings');
const chartHourlyClock = document.getElementById('chart-hourly-clock');
const chartMonthlyArea = document.getElementById('chart-monthly-area');
const chartPolitenessGauge = document.getElementById('chart-politeness-gauge');
const burnersGrid = document.getElementById('burners-grid');
const burradaCategoryFiltersEl = document.getElementById('burrada-category-filters');
const burradasGrid = document.getElementById('burradas-grid');
const conversationsTbody = document.getElementById('conversations-tbody');
const conversationsCountLabel = document.getElementById('conversations-count-label');
const explorerPosterThemesEl = document.getElementById('explorer-poster-themes');
const btnExportStory = document.getElementById('btn-export-story');
const btnExportCard = document.getElementById('btn-export-card');

/**
 * Muestra una notificación toast temporal.
 * @param {string} message
 * @param {'info'|'success'|'error'} [type='info']
 */
function showToast(message, type = 'info') {
  if (!toastContainerEl) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
  toast.textContent = message;
  toastContainerEl.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 220ms ease, transform 220ms ease';
    setTimeout(() => toast.remove(), 240);
  }, 3600);
}

/**
 * Actualiza el indicador de conexión en la barra superior.
 */
function updateConnectionBadge() {
  if (!statusBadgeEl || !statusTextEl) return;
  statusBadgeEl.classList.add('is-connected');
  statusTextEl.textContent = state.online ? 'Servidor Local' : '100% Privado · En Navegador';
}

/**
 * Construye datos demo en el cliente cuando no hay servidor disponible.
 * @param {string} [providerId='all']
 */
function loadOfflineDemoData(providerId = 'all') {
  const targets = providerId === 'all' ? DEMO_PROVIDERS : [providerId];
  const existingByProvider = new Map(state.accounts.map((a) => [a.provider, a]));
  const keptConvs = state.offlineConversations.filter((c) => !targets.includes(c.provider));

  for (const pid of targets) {
    const convs = getDemoConversations(pid);
    keptConvs.push(...convs);
    const meta = getDemoAccountMetadata(pid);
    let messageCount = 0;
    let totalTokens = 0;
    for (const c of convs) {
      messageCount += c.messages.length;
      for (const m of c.messages) {
        totalTokens += Number(m.totalTokens) || estimateMessageTokens(m).totalTokens;
      }
    }
    existingByProvider.set(pid, {
      id: meta.id || `demo-${pid}`,
      provider: pid,
      mode: 'demo',
      label: meta.label || PROVIDERS[pid]?.shortName || pid,
      handle: meta.handle || '@demo-local',
      subscriptionMonthlyUsd: meta.subscriptionMonthlyUsd ?? PROVIDERS[pid]?.defaultSubscriptionUsd ?? 20,
      maskedKey: '',
      connectedAt: new Date().toISOString(),
      conversationCount: convs.length,
      messageCount,
      totalTokens
    });
  }

  state.offlineConversations = keptConvs;
  state.accounts = Array.from(existingByProvider.values());
  refreshOfflineReport();
}

/**
 * Recalcula el reporte y la lista de conversaciones en modo offline.
 */
function refreshOfflineReport() {
  const filteredConvs = state.providerFilter === 'all'
    ? state.offlineConversations
    : state.offlineConversations.filter((c) => c.provider === state.providerFilter);

  const filteredAccounts = state.providerFilter === 'all'
    ? state.accounts
    : state.accounts.filter((a) => a.provider === state.providerFilter);

  state.report = generateWrapped(filteredConvs, {
    provider: state.providerFilter,
    year: WRAPPED_YEAR,
    accounts: filteredAccounts
  });

  const q = state.searchQuery.trim().toLowerCase();
  state.conversations = filteredConvs
    .filter((c) => {
      if (!q) return true;
      const inTitle = (c.title || '').toLowerCase().includes(q);
      const inModel = (c.model || '').toLowerCase().includes(q);
      const inMsg = Array.isArray(c.messages) && c.messages.some((m) => (m.content || '').toLowerCase().includes(q));
      return inTitle || inModel || inMsg;
    })
    .slice(0, 80);

  renderAll();
}

/**
 * Carga cuentas, reporte Wrapped y conversaciones desde el backend local.
 */
async function syncFromServer() {
  if (!state.online) {
    refreshOfflineReport();
    return;
  }

  try {
    const providerParam = encodeURIComponent(state.providerFilter);
    const searchParam = encodeURIComponent(state.searchQuery.trim());

    const [accRes, wrappedRes, convsRes] = await Promise.all([
      fetch('/api/accounts'),
      fetch(`/api/wrapped?provider=${providerParam}&year=${WRAPPED_YEAR}`),
      fetch(`/api/conversations?provider=${providerParam}&limit=80&search=${searchParam}`)
    ]);

    if (!accRes.ok || !wrappedRes.ok || !convsRes.ok) {
      throw new Error('Error sincronizando con el servidor.');
    }

    const [accData, wrappedData, convsData] = await Promise.all([
      accRes.json(),
      wrappedRes.json(),
      convsRes.json()
    ]);

    state.accounts = Array.isArray(accData.accounts) ? accData.accounts : [];
    state.report = wrappedData;
    state.conversations = Array.isArray(convsData.conversations) ? convsData.conversations : [];
    renderAll();
  } catch (err) {
    showToast(`No se pudo actualizar los datos: ${err.message}`, 'error');
  }
}

/**
 * Actualiza los contadores en vivo del Hub y la cuadrícula de cuentas.
 */
function renderHub() {
  if (accountsController) {
    accountsController.renderAccounts(state.accounts);
  }

  const totalAccounts = state.accounts.length;
  const totalConvs = state.accounts.reduce((s, a) => s + (Number(a.conversationCount) || 0), 0);
  const totalTokens = state.accounts.reduce((s, a) => s + (Number(a.totalTokens) || 0), 0);
  const roi = Number(state.report?.totals?.roiMultiplier || 0);

  if (hubStatAccounts) hubStatAccounts.textContent = String(totalAccounts);
  if (hubStatConvs) hubStatConvs.textContent = formatCompactNumber(totalConvs);
  if (hubStatTokens) hubStatTokens.textContent = formatCompactNumber(totalTokens);
  if (hubStatRoi) hubStatRoi.textContent = `${roi.toFixed(1)}x`;
}

/**
 * Formatea una fecha ISO en español legible.
 * @param {string} iso
 */
function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * Renderiza el Dashboard Explorador completo (KPIs, gráficas, burners, burradas, tabla).
 */
function renderExplorer() {
  const report = state.report;
  const totals = report?.totals || {};
  const schedule = report?.schedule || {};

  // 1. KPI Grid
  if (explorerKpiGrid) {
    explorerKpiGrid.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Tokens Totales</div>
        <div class="kpi-value">${escapeHtml(formatCompactNumber(totals.totalTokens || 0))}</div>
        <div class="kpi-sub">${escapeHtml(formatCompactNumber(totals.averageTokensPerConversation || 0))} / chat</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Valor API vs Suscripción</div>
        <div class="kpi-value" style="color:var(--color-acid)">${escapeHtml(formatUsd(totals.estimatedApiValueUsd || 0))}</div>
        <div class="kpi-sub">ROI ${Number(totals.roiMultiplier || 0).toFixed(1)}x · Plan ${escapeHtml(formatUsd(totals.estimatedSubscriptionCostUsd || 0))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Conversaciones &amp; Mensajes</div>
        <div class="kpi-value">${escapeHtml(formatCompactNumber(totals.totalConversations || 0))}</div>
        <div class="kpi-sub">${escapeHtml(formatCompactNumber(totals.totalMessages || 0))} mensajes · ${Number(totals.activeDays || 0)} días</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Hora Pico &amp; Racha</div>
        <div class="kpi-value" style="color:var(--color-cyan)">${escapeHtml(schedule.peakHourLabel || '00:00')}</div>
        <div class="kpi-sub">Racha máx.: ${Number(schedule.longestStreakDays || totals.longestStreakDays || 0)} días</div>
      </div>
    `;
  }

  // 2. Charts (reutilizando visuals.js)
  renderProviderRings(chartProviderRings, report?.providers || []);
  renderHourlyClock(chartHourlyClock, schedule);
  renderMonthlyAreaChart(chartMonthlyArea, schedule.monthlyDistribution || [], schedule.peakMonth || null);
  renderPolitenessGauge(chartPolitenessGauge, report?.politeness || {});

  // 3. Top Token Burners
  if (burnersGrid) {
    const burners = Array.isArray(report?.topTokenMessages) ? report.topTokenMessages.slice(0, 6) : [];
    if (burners.length === 0) {
      burnersGrid.innerHTML = `<div class="card"><p class="section-desc">Sin picos de tokens en este filtro. Carga una demo o importa tus chats.</p></div>`;
    } else {
      burnersGrid.innerHTML = burners.map((item, idx) => {
        const prov = PROVIDERS[item.provider] || PROVIDERS.local;
        return `
          <article class="burner-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="chip" style="border-color:${escapeHtml(prov.color)};color:${escapeHtml(prov.color)}">
                ${getProviderIconSvg(item.provider, 18)}
                <span>#${idx + 1} · ${escapeHtml(prov.shortName)} · ${escapeHtml(item.model || 'Modelo')}</span>
              </span>
              <strong class="font-mono" style="color:var(--color-acid)">
                ${escapeHtml(formatCompactNumber(item.totalTokens || 0))} tok · ${escapeHtml(formatUsd(item.estimatedCostUsd || 0))}
              </strong>
            </div>
            <div style="font-weight:700;font-size:0.95rem">${escapeHtml(item.conversationTitle || 'Conversación sin título')}</div>
            <blockquote class="prompt-quote">${escapeHtml(item.promptExcerpt || item.fullPrompt || '')}</blockquote>
            <div class="roast-box">${getEmojiForKey('flame', 16)} <span>${escapeHtml(item.roast || '')}</span></div>
          </article>
        `;
      }).join('');
    }
  }

  // 4. Hall of Shame Burradas Category Filters + Gallery
  const allBurradas = Array.isArray(report?.burradas) ? report.burradas : [];
  if (burradaCategoryFiltersEl) {
    const counts = new Map();
    allBurradas.forEach((b) => counts.set(b.category, (counts.get(b.category) || 0) + 1));

    const pills = [
      `<button type="button" class="filter-pill ${state.burradaCategory === 'all' ? 'is-active' : ''}" data-burrada-cat="all">Todas (${allBurradas.length})</button>`
    ];
    for (const cat of Object.values(BURRADA_CATEGORIES)) {
      const count = counts.get(cat.id) || 0;
      if (count > 0) {
        pills.push(`
          <button type="button" class="filter-pill ${state.burradaCategory === cat.id ? 'is-active' : ''}" data-burrada-cat="${escapeHtml(cat.id)}">
            ${getEmojiForKey(cat.id, 15)} <span>${escapeHtml(cat.label)} (${count})</span>
          </button>
        `);
      }
    }
    burradaCategoryFiltersEl.innerHTML = pills.join('');
  }

  if (burradasGrid) {
    const visibleBurradas = state.burradaCategory === 'all'
      ? allBurradas
      : allBurradas.filter((b) => b.category === state.burradaCategory);

    if (visibleBurradas.length === 0) {
      burradasGrid.innerHTML = `<div class="card"><p class="section-desc">No se encontraron burradas en esta categoría.</p></div>`;
    } else {
      burradasGrid.innerHTML = visibleBurradas.map((b) => {
        const cat = BURRADA_CATEGORIES[b.category] || { label: b.categoryLabel || 'Burrada', emoji: b.emoji || '💥', color: '#ff2e93' };
        const prov = PROVIDERS[b.provider] || PROVIDERS.local;
        return `
          <article class="burrada-card" style="--burrada-color: ${escapeHtml(cat.color)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="chip" style="border-color:${escapeHtml(cat.color)};color:${escapeHtml(cat.color)}">
                ${getEmojiForKey(cat.id || cat.emoji, 16)} <span>${escapeHtml(cat.label)}</span>
              </span>
              <span class="font-mono" style="font-size:0.75rem;color:var(--text-secondary)">
                ${escapeHtml(b.metricsBadge || '')} · ${Math.round(b.severityScore || 0)}/100
              </span>
            </div>
            <div class="inline-icon-label" style="font-size:0.82rem;color:var(--text-muted)">
              ${getProviderIconSvg(b.provider, 18)}
              <span>${escapeHtml(prov.shortName)} · ${escapeHtml(b.conversationTitle || 'Sin título')}</span>
            </div>
            <blockquote class="prompt-quote">${escapeHtml(b.promptExcerpt || b.fullPrompt || '')}</blockquote>
            <div class="roast-box">${getEmojiForKey('skull', 16)} <span>${escapeHtml(b.roast || '')}</span></div>
          </article>
        `;
      }).join('');
    }
  }

  // 5. Conversations Table
  if (conversationsCountLabel) {
    conversationsCountLabel.textContent = `${state.conversations.length} conversaciones`;
  }
  if (conversationsTbody) {
    if (state.conversations.length === 0) {
      conversationsTbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center;color:var(--text-muted);padding:28px">
            No hay conversaciones que coincidan con el filtro actual.
          </td>
        </tr>
      `;
    } else {
      conversationsTbody.innerHTML = state.conversations.map((conv) => {
        const prov = PROVIDERS[conv.provider] || PROVIDERS.local;
        const modelLabel = conv.model || conv.messages?.find((m) => m.model)?.model || '—';
        const msgCount = Array.isArray(conv.messages) ? conv.messages.length : 0;
        return `
          <tr>
            <td>
              <span class="chip" style="border-color:${escapeHtml(prov.color)};color:${escapeHtml(prov.color)}">
                ${getProviderIconSvg(conv.provider, 16)}
                <span>${escapeHtml(prov.shortName)}</span>
              </span>
            </td>
            <td style="font-weight:600">${escapeHtml(conv.title || 'Conversación sin título')}</td>
            <td class="font-mono" style="font-size:0.8rem;color:var(--text-secondary)">${escapeHtml(modelLabel)}</td>
            <td class="font-mono">${msgCount}</td>
            <td class="font-mono" style="font-size:0.8rem;color:var(--text-muted)">${escapeHtml(formatShortDate(conv.updatedAt || conv.createdAt))}</td>
          </tr>
        `;
      }).join('');
    }
  }
}

function renderAll() {
  renderHub();
  if (state.view === 'explorer') {
    renderExplorer();
  }
}

/**
 * Exporta el póster PNG normalizando el formato ('post' -> 'card').
 * @param {{ format: 'story'|'card'|'post', theme: 'acid'|'magenta'|'obsidian'|'cobalt' }} opts
 */
async function handleDownloadPoster({ format, theme }) {
  if (!state.report || state.report.isEmpty) {
    showToast('Carga primero una cuenta o la Demo Completa para generar tu póster.', 'error');
    return;
  }
  const normalizedFormat = format === 'post' ? 'card' : format;
  try {
    await downloadWrappedPoster(state.report, { format: normalizedFormat, theme });
    showToast(`Póster PNG (${normalizedFormat === 'story' ? 'Story 9:16' : 'Post 16:9'}) descargado.`, 'success');
  } catch (err) {
    showToast(`Error generando póster PNG: ${err.message}`, 'error');
  }
}

/**
 * Cambia la vista activa (`hub` | `story` | `explorer`).
 * @param {'hub'|'story'|'explorer'} nextView
 */
function setView(nextView) {
  if (nextView === 'story') {
    if (!state.report || state.report.isEmpty) {
      showToast('Conecta una cuenta o pulsa "Probar Demo Completa" para lanzar tu Story.', 'info');
      return;
    }
    if (activeStoryDeck) {
      activeStoryDeck.destroy();
      activeStoryDeck = null;
    }
    state.view = 'story';
    navTabs.forEach((tab) => tab.classList.toggle('is-active', tab.getAttribute('data-view') === 'story'));

    activeStoryDeck = createStoryDeck({
      mountEl: storyMountEl,
      report: state.report,
      onExit: () => {
        activeStoryDeck = null;
        setView(state.lastNonStoryView || 'hub');
      },
      onOpenExplorer: () => {
        activeStoryDeck = null;
        setView('explorer');
      },
      onDownloadPoster: (opts) => handleDownloadPoster(opts)
    });
    activeStoryDeck.mount();
    return;
  }

  if (activeStoryDeck) {
    activeStoryDeck.destroy();
    activeStoryDeck = null;
  }

  state.view = nextView;
  state.lastNonStoryView = nextView;

  navTabs.forEach((tab) => tab.classList.toggle('is-active', tab.getAttribute('data-view') === nextView));
  viewPanels.forEach((panel) => {
    panel.hidden = panel.getAttribute('data-view-panel') !== nextView;
  });

  if (nextView === 'explorer') {
    renderExplorer();
  } else {
    renderHub();
  }
}

/**
 * Reinicia todas las cuentas y datos cargados.
 */
async function handleResetAll() {
  if (state.online) {
    try {
      await fetch('/api/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      state.providerFilter = 'all';
      state.burradaCategory = 'all';
      state.searchQuery = '';
      if (explorerSearchInput) explorerSearchInput.value = '';
      await syncFromServer();
      showToast('Todos los datos se han reiniciado.', 'info');
    } catch (err) {
      showToast(`No se pudo reiniciar: ${err.message}`, 'error');
    }
  } else {
    state.accounts = [];
    state.offlineConversations = [];
    state.providerFilter = 'all';
    state.burradaCategory = 'all';
    state.searchQuery = '';
    if (explorerSearchInput) explorerSearchInput.value = '';
    refreshOfflineReport();
    showToast('Estado local reiniciado.', 'info');
  }
}

function bindEvents() {
  navTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setView(tab.getAttribute('data-view'));
    });
  });

  if (brandHomeLink) {
    brandHomeLink.addEventListener('click', (e) => {
      e.preventDefault();
      setView('hub');
    });
  }

  if (btnLoadFullDemo) {
    btnLoadFullDemo.addEventListener('click', async () => {
      btnLoadFullDemo.disabled = true;
      try {
        await accountsController.loadFullDemo();
      } finally {
        btnLoadFullDemo.disabled = false;
      }
    });
  }

  if (btnLaunchWrapped) {
    btnLaunchWrapped.addEventListener('click', async () => {
      if (!state.report || state.report.isEmpty) {
        await accountsController.loadFullDemo();
      }
      setView('story');
    });
  }

  if (btnExplorerStory) {
    btnExplorerStory.addEventListener('click', () => setView('story'));
  }

  if (btnResetAll) {
    btnResetAll.addEventListener('click', handleResetAll);
  }

  // Provider Filter Pills
  if (providerFilterPillsEl) {
    providerFilterPillsEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-provider-filter]');
      if (!btn) return;
      state.providerFilter = btn.getAttribute('data-provider-filter') || 'all';
      state.burradaCategory = 'all';
      providerFilterPillsEl.querySelectorAll('[data-provider-filter]').forEach((el) => {
        el.classList.toggle('is-active', el === btn);
      });
      await syncFromServer();
    });
  }

  // Burrada Category Filters
  if (burradaCategoryFiltersEl) {
    burradaCategoryFiltersEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-burrada-cat]');
      if (!btn) return;
      state.burradaCategory = btn.getAttribute('data-burrada-cat') || 'all';
      renderExplorer();
    });
  }

  // Explorer Search (debounced)
  if (explorerSearchInput) {
    explorerSearchInput.addEventListener('input', () => {
      state.searchQuery = explorerSearchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        syncFromServer();
      }, 220);
    });
  }

  // Explorer Poster Theme & Export Buttons
  if (explorerPosterThemesEl) {
    explorerPosterThemesEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-explorer-theme]');
      if (!btn) return;
      state.explorerPosterTheme = btn.getAttribute('data-explorer-theme') || 'acid';
      explorerPosterThemesEl.querySelectorAll('[data-explorer-theme]').forEach((el) => {
        el.classList.toggle('is-active', el === btn);
      });
    });
  }

  if (btnExportStory) {
    btnExportStory.addEventListener('click', () => {
      handleDownloadPoster({ format: 'story', theme: state.explorerPosterTheme });
    });
  }

  if (btnExportCard) {
    btnExportCard.addEventListener('click', () => {
      handleDownloadPoster({ format: 'card', theme: state.explorerPosterTheme });
    });
  }
}

async function bootstrap() {
  initAmbientCanvas(document.getElementById('ambient-canvas'));

  if (providerFilterPillsEl) {
    providerFilterPillsEl.querySelectorAll('[data-provider-filter]').forEach((btn) => {
      const pid = btn.getAttribute('data-provider-filter');
      if (pid && pid !== 'all') {
        const label = btn.textContent.trim();
        btn.innerHTML = `${getProviderIconSvg(pid, 16)} <span>${escapeHtml(label)}</span>`;
      }
    });
  }

  accountsController = initAccountsUI({
    onAccountsChanged: syncFromServer,
    showToast,
    isOffline: () => !state.online,
    onOfflineDemo: (providerId) => {
      loadOfflineDemoData(providerId);
      showToast('Demo local cargada en el navegador.', 'success');
    },
    onOfflineImport: ({ account, conversations }) => {
      if (account) {
        state.accounts = [...state.accounts.filter((a) => a.id !== account.id), account];
      }
      if (Array.isArray(conversations) && conversations.length > 0) {
        const incomingIds = new Set(conversations.map((c) => c.id).filter(Boolean));
        const kept = state.offlineConversations.filter((c) => !c.id || !incomingIds.has(c.id));
        state.offlineConversations = [...kept, ...conversations];
      }
      refreshOfflineReport();
    },
    onOfflineApiConnect: ({ account, conversations }) => {
      if (account) {
        state.accounts = [...state.accounts.filter((a) => a.id !== account.id), account];
      }
      if (Array.isArray(conversations) && conversations.length > 0) {
        const incomingIds = new Set(conversations.map((c) => c.id).filter(Boolean));
        const kept = state.offlineConversations.filter((c) => !c.id || !incomingIds.has(c.id));
        state.offlineConversations = [...kept, ...conversations];
      }
      refreshOfflineReport();
    },
    onOfflineDisconnect: (providerId) => {
      state.accounts = state.accounts.filter((a) => a.provider !== providerId);
      state.offlineConversations = state.offlineConversations.filter((c) => c.provider !== providerId);
      refreshOfflineReport();
    }
  });

  bindEvents();

  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    state.online = res.ok;
  } catch {
    state.online = false;
  }

  updateConnectionBadge();

  if (state.online) {
    await syncFromServer();
  } else {
    loadOfflineDemoData('all');
  }
}

bootstrap();
