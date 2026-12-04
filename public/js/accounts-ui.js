/**
 * @fileoverview Gestión de la UI del Hub de Cuentas, Modal de conexión (3 pestañas)
 * y zona Drag & Drop de archivos JSON/JSONL para AI Wrapped 2026.
 */

import {
  PROVIDERS,
  PROVIDER_ORDER,
  formatCompactNumber,
  escapeHtml,
  maskSecret
} from '/shared/contracts.mjs';
import { getDemoConversations } from '/engine/demo-data.mjs';
import { estimateMessageTokens } from '/engine/tokenizer.mjs';
import { parseBrowserExport } from './browser-import.js';
import { getProviderIconSvg } from './icons.js';

const MODE_LABELS = {
  demo: 'Demo',
  api: 'API Key',
  export: 'Export Oficial'
};

/**
 * Envía una petición JSON al backend local y lanza un Error legible si falla.
 * @param {string} url
 * @param {RequestInit} [options]
 */
async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `Error HTTP ${res.status}`);
  }
  return data;
}

/**
 * Inicializa el controlador del Hub de Cuentas, Modal y Dropzone.
 * @param {{
 *   onAccountsChanged: () => Promise<void> | void,
 *   showToast: (msg: string, type?: 'info' | 'success' | 'error') => void,
 *   isOffline: () => boolean,
 *   onOfflineDemo?: (providerId: string) => void,
 *   onOfflineImport?: (payload: { account: object, conversations: object[] }) => void,
 *   onOfflineApiConnect?: (payload: { account: object, conversations: object[] }) => void,
 *   onOfflineDisconnect?: (providerId: string) => void
 * }} callbacks
 */
export function initAccountsUI({
  onAccountsChanged,
  showToast,
  isOffline,
  onOfflineDemo,
  onOfflineImport,
  onOfflineApiConnect,
  onOfflineDisconnect
}) {
  const gridEl = document.getElementById('accounts-grid');
  const dropzoneEl = document.getElementById('import-dropzone');
  const dropzoneInput = document.getElementById('dropzone-file-input');

  // Modal elements
  const modalBackdrop = document.getElementById('connect-modal-backdrop');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalEyebrow = document.getElementById('modal-provider-eyebrow');
  const modalTitle = document.getElementById('modal-provider-title');
  const modalTabs = Array.from(document.querySelectorAll('[data-modal-tab]'));
  const modalPanels = Array.from(document.querySelectorAll('[data-modal-panel]'));

  const exportForm = document.getElementById('modal-panel-export');
  const exportGuideEl = document.getElementById('modal-export-guide');
  const exportFileInput = document.getElementById('modal-export-file');
  const exportSubInput = document.getElementById('modal-export-sub');
  const exportSubmitBtn = document.getElementById('btn-modal-export-submit');

  const apiForm = document.getElementById('modal-panel-api');
  const apiKeyInput = document.getElementById('modal-api-key');
  const apiHandleInput = document.getElementById('modal-api-handle');
  const apiSubInput = document.getElementById('modal-api-sub');
  const apiSampleCheck = document.getElementById('modal-api-sample');
  const apiSubmitBtn = document.getElementById('btn-modal-api-submit');

  const demoProviderNameEl = document.getElementById('modal-demo-provider-name');
  const demoSubmitBtn = document.getElementById('btn-modal-demo-submit');

  let currentAccounts = [];
  let activeProviderId = 'chatgpt';

  function setModalTab(tabName) {
    modalTabs.forEach((btn) => {
      const isMatch = btn.getAttribute('data-modal-tab') === tabName;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
    modalPanels.forEach((panel) => {
      const isMatch = panel.getAttribute('data-modal-panel') === tabName;
      panel.hidden = !isMatch;
    });
  }

  function openModal(providerId, defaultTab = 'export') {
    const provider = PROVIDERS[providerId] || PROVIDERS.chatgpt;
    activeProviderId = provider.id;

    if (modalEyebrow) {
      modalEyebrow.textContent = `CONECTAR · ${provider.shortName.toUpperCase()}`;
      modalEyebrow.style.color = provider.color;
    }
    if (modalTitle) {
      modalTitle.innerHTML = `<span class="inline-icon-label">${getProviderIconSvg(provider.id, 28)}<span>${escapeHtml(provider.name)}</span></span>`;
    }
    if (demoProviderNameEl) {
      demoProviderNameEl.textContent = provider.name;
    }

    if (exportGuideEl) {
      const steps = Array.isArray(provider.exportGuide) ? provider.exportGuide : [];
      exportGuideEl.innerHTML = steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('');
    }

    if (exportForm) exportForm.reset();
    if (apiForm) apiForm.reset();

    if (exportSubInput) exportSubInput.value = String(provider.defaultSubscriptionUsd ?? 20);
    if (apiSubInput) apiSubInput.value = String(provider.defaultSubscriptionUsd ?? 20);
    if (apiSampleCheck) apiSampleCheck.checked = true;

    setModalTab(defaultTab);
    if (modalBackdrop) {
      modalBackdrop.hidden = false;
      document.body.classList.add('no-scroll');
    }
  }

  function closeModal() {
    if (modalBackdrop) {
      modalBackdrop.hidden = true;
    }
    document.body.classList.remove('no-scroll');
  }

  function renderAccounts(accounts = []) {
    currentAccounts = Array.isArray(accounts) ? accounts : [];
    if (!gridEl) return;

    const cardsHtml = PROVIDER_ORDER.map((providerId) => {
      const meta = PROVIDERS[providerId];
      const linked = currentAccounts.filter((acc) => acc.provider === providerId);
      const isConnected = linked.length > 0;

      const totalConvs = linked.reduce((sum, a) => sum + (Number(a.conversationCount) || 0), 0);
      const totalTokens = linked.reduce((sum, a) => sum + (Number(a.totalTokens) || 0), 0);
      const primary = linked[0] || null;

      let handleLine = 'Sin historial cargado';
      if (primary) {
        const modeText = MODE_LABELS[primary.mode] || primary.mode || 'Conectada';
        const handleText = primary.handle || primary.maskedKey || primary.label || meta.shortName;
        handleLine = linked.length > 1
          ? `${linked.length} fuentes · ${modeText}`
          : `${modeText} · ${handleText}`;
      }

      const disconnectBtn = isConnected
        ? `<button type="button" class="btn btn-danger btn-sm" data-disconnect-provider="${escapeHtml(providerId)}">Desconectar</button>`
        : '';

      return `
        <article class="account-card ${isConnected ? 'is-connected' : ''}" style="--card-accent: ${escapeHtml(meta.color)}">
          <div class="account-head">
            <div class="account-brand">
              ${getProviderIconSvg(providerId, 36)}
              <div>
                <h3 class="account-name">${escapeHtml(meta.shortName)}</h3>
                <div class="account-handle">${escapeHtml(handleLine)}</div>
              </div>
            </div>
            <span class="status-badge ${isConnected ? 'is-connected' : ''}">
              <span class="status-dot"></span>
              ${isConnected ? 'Activa' : 'Libre'}
            </span>
          </div>

          <div class="account-metrics">
            <div>
              <span class="account-metric-label">Chats</span>
              <span class="account-metric-value">${escapeHtml(formatCompactNumber(totalConvs))}</span>
            </div>
            <div>
              <span class="account-metric-label">Tokens</span>
              <span class="account-metric-value">${escapeHtml(formatCompactNumber(totalTokens))}</span>
            </div>
          </div>

          <div class="account-actions">
            <button type="button" class="btn ${isConnected ? 'btn-ghost' : 'btn-primary'} btn-sm" data-open-connect="${escapeHtml(providerId)}">
              ${isConnected ? '+ Añadir / Editar' : 'Conectar'}
            </button>
            ${disconnectBtn}
          </div>
        </article>
      `;
    }).join('');

    gridEl.innerHTML = cardsHtml;
  }

  async function importFileList(files, provider = 'auto', subscriptionMonthlyUsd) {
    const fileArr = Array.from(files || []);
    if (fileArr.length === 0) return;

    if (isOffline()) {
      for (const file of fileArr) {
        try {
          const text = await file.text();
          const accountId = `browser-export-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          const parsed = parseBrowserExport(provider, text, { accountId, filename: file.name });
          const detectedProvider = parsed?.provider || (provider !== 'auto' ? provider : 'local');
          const conversations = Array.isArray(parsed?.conversations) ? parsed.conversations : [];

          let messageCount = 0;
          let totalTokens = 0;
          for (const c of conversations) {
            const msgs = Array.isArray(c.messages) ? c.messages : [];
            messageCount += msgs.length;
            for (const m of msgs) {
              totalTokens += Number(m.totalTokens) || estimateMessageTokens(m).totalTokens;
            }
          }

          const provMeta = PROVIDERS[detectedProvider] || PROVIDERS.local;
          const account = {
            id: accountId,
            provider: detectedProvider,
            mode: 'export',
            label: provMeta?.shortName || detectedProvider,
            handle: file.name,
            subscriptionMonthlyUsd:
              Number.isFinite(subscriptionMonthlyUsd) && subscriptionMonthlyUsd >= 0
                ? subscriptionMonthlyUsd
                : (provMeta?.defaultSubscriptionUsd ?? 20),
            maskedKey: '',
            connectedAt: new Date().toISOString(),
            conversationCount: conversations.length,
            messageCount,
            totalTokens
          };

          if (typeof onOfflineImport === 'function') {
            onOfflineImport({ account, conversations });
          }

          const provLabel = provMeta?.shortName || detectedProvider || 'IA';
          showToast(
            `Importado ${file.name} (${conversations.length} chats en ${provLabel}).`,
            'success'
          );
        } catch (err) {
          showToast(`Error al importar ${file.name}: ${err.message}`, 'error');
        }
      }
      return;
    }

    let importedCount = 0;
    for (const file of fileArr) {
      try {
        const text = await file.text();
        const body = {
          provider,
          filename: file.name,
          payload: text
        };
        if (Number.isFinite(subscriptionMonthlyUsd) && subscriptionMonthlyUsd >= 0) {
          body.subscriptionMonthlyUsd = subscriptionMonthlyUsd;
        }
        const res = await apiJson('/api/import', {
          method: 'POST',
          body: JSON.stringify(body)
        });
        importedCount += 1;
        const provLabel = PROVIDERS[res.provider]?.shortName || res.provider || 'IA';
        showToast(
          `Importado ${file.name} (${res.conversationCount || 0} chats en ${provLabel}).`,
          'success'
        );
      } catch (err) {
        showToast(`Error al importar ${file.name}: ${err.message}`, 'error');
      }
    }

    if (importedCount > 0) {
      await onAccountsChanged();
    }
  }

  async function connectDemoProvider(providerId) {
    if (isOffline()) {
      if (typeof onOfflineDemo === 'function') onOfflineDemo(providerId);
      closeModal();
      return;
    }

    try {
      await apiJson('/api/accounts/connect', {
        method: 'POST',
        body: JSON.stringify({ provider: providerId, mode: 'demo' })
      });
      const label = providerId === 'all' ? 'todos los proveedores' : (PROVIDERS[providerId]?.shortName || providerId);
      showToast(`Demo cargada para ${label}.`, 'success');
      closeModal();
      await onAccountsChanged();
    } catch (err) {
      showToast(`No se pudo cargar la demo: ${err.message}`, 'error');
    }
  }

  async function loadFullDemo() {
    if (isOffline()) {
      if (typeof onOfflineDemo === 'function') onOfflineDemo('all');
      return;
    }

    try {
      await apiJson('/api/demo/load-all', {
        method: 'POST',
        body: JSON.stringify({})
      });
      showToast('Demo completa cargada: ChatGPT + Claude + Muse + Gemini listos.', 'success');
      await onAccountsChanged();
    } catch (err) {
      showToast(`Error cargando demo completa: ${err.message}`, 'error');
    }
  }

  async function disconnectProvider(providerId) {
    if (isOffline()) {
      if (typeof onOfflineDisconnect === 'function') {
        onOfflineDisconnect(providerId);
      }
      showToast(`Cuenta ${PROVIDERS[providerId]?.shortName || providerId} desconectada.`, 'info');
      return;
    }

    const targets = currentAccounts.filter((a) => a.provider === providerId);
    if (targets.length === 0) return;

    try {
      for (const acc of targets) {
        await apiJson(`/api/accounts/${encodeURIComponent(acc.id)}`, {
          method: 'DELETE'
        });
      }
      showToast(`Cuenta ${PROVIDERS[providerId]?.shortName || providerId} desconectada.`, 'info');
      await onAccountsChanged();
    } catch (err) {
      showToast(`No se pudo desconectar: ${err.message}`, 'error');
    }
  }

  // Event Listeners: Account Grid
  if (gridEl) {
    gridEl.addEventListener('click', (e) => {
      const connectBtn = e.target.closest('[data-open-connect]');
      if (connectBtn) {
        openModal(connectBtn.getAttribute('data-open-connect'), 'export');
        return;
      }
      const disconnectBtn = e.target.closest('[data-disconnect-provider]');
      if (disconnectBtn) {
        disconnectProvider(disconnectBtn.getAttribute('data-disconnect-provider'));
      }
    });
  }

  // Event Listeners: Modal Chrome & Tabs
  modalTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      setModalTab(btn.getAttribute('data-modal-tab'));
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop && !modalBackdrop.hidden) {
      closeModal();
    }
  });

  // Modal Tab 1: Official Export Submit
  if (exportForm) {
    exportForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const files = exportFileInput?.files;
      if (!files || files.length === 0) {
        showToast('Selecciona un archivo JSON o JSONL primero.', 'error');
        return;
      }
      if (exportSubmitBtn) exportSubmitBtn.disabled = true;
      try {
        const subUsd = Number(exportSubInput?.value);
        await importFileList(files, activeProviderId, Number.isFinite(subUsd) ? subUsd : undefined);
        closeModal();
      } finally {
        if (exportSubmitBtn) exportSubmitBtn.disabled = false;
      }
    });
  }

  // Modal Tab 2: API Key Submit
  if (apiForm) {
    apiForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const apiKey = (apiKeyInput?.value || '').trim();
      if (!apiKey) {
        showToast('Introduce una API Key válida.', 'error');
        return;
      }

      if (isOffline()) {
        const subUsd = Number(apiSubInput?.value ?? 20);
        const handle = (apiHandleInput?.value || '').trim();
        const includeSampleSync = Boolean(apiSampleCheck?.checked);
        const maskedKey = maskSecret(apiKey);
        const provMeta = PROVIDERS[activeProviderId] || PROVIDERS.local;
        const accountId = `browser-api-${activeProviderId}-${Date.now()}`;

        const conversations = includeSampleSync && activeProviderId !== 'local'
          ? getDemoConversations(activeProviderId)
          : [];

        let messageCount = 0;
        let totalTokens = 0;
        for (const c of conversations) {
          const msgs = Array.isArray(c.messages) ? c.messages : [];
          messageCount += msgs.length;
          for (const m of msgs) {
            totalTokens += Number(m.totalTokens) || estimateMessageTokens(m).totalTokens;
          }
        }

        const account = {
          id: accountId,
          provider: activeProviderId,
          mode: 'api',
          label: provMeta?.shortName || activeProviderId,
          handle: handle || maskedKey,
          subscriptionMonthlyUsd:
            Number.isFinite(subUsd) && subUsd >= 0
              ? subUsd
              : (provMeta?.defaultSubscriptionUsd ?? 20),
          maskedKey,
          connectedAt: new Date().toISOString(),
          conversationCount: conversations.length,
          messageCount,
          totalTokens
        };

        if (typeof onOfflineApiConnect === 'function') {
          onOfflineApiConnect({ account, conversations });
        }
        showToast(`Cuenta ${provMeta?.shortName || activeProviderId} vinculada (${maskedKey}).`, 'success');
        closeModal();
        return;
      }

      if (apiSubmitBtn) apiSubmitBtn.disabled = true;
      try {
        const subUsd = Number(apiSubInput?.value ?? 20);
        const res = await apiJson('/api/accounts/connect', {
          method: 'POST',
          body: JSON.stringify({
            provider: activeProviderId,
            mode: 'api',
            apiKey,
            handle: (apiHandleInput?.value || '').trim(),
            subscriptionMonthlyUsd: Number.isFinite(subUsd) && subUsd >= 0 ? subUsd : 20,
            includeSampleSync: Boolean(apiSampleCheck?.checked)
          })
        });
        const note = res?.account?.note ? ` ${res.account.note}` : '';
        showToast(`Cuenta ${PROVIDERS[activeProviderId]?.shortName || activeProviderId} vinculada.${note}`, 'success');
        closeModal();
        await onAccountsChanged();
      } catch (err) {
        showToast(`Error conectando API Key: ${err.message}`, 'error');
      } finally {
        if (apiSubmitBtn) apiSubmitBtn.disabled = false;
      }
    });
  }

  // Modal Tab 3: Demo Submit
  if (demoSubmitBtn) {
    demoSubmitBtn.addEventListener('click', async () => {
      demoSubmitBtn.disabled = true;
      try {
        await connectDemoProvider(activeProviderId);
      } finally {
        demoSubmitBtn.disabled = false;
      }
    });
  }

  // Drag & Drop Zone
  if (dropzoneEl && dropzoneInput) {
    dropzoneEl.addEventListener('click', () => dropzoneInput.click());
    dropzoneEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dropzoneInput.click();
      }
    });

    dropzoneInput.addEventListener('change', async () => {
      if (dropzoneInput.files && dropzoneInput.files.length > 0) {
        await importFileList(dropzoneInput.files, 'auto');
        dropzoneInput.value = '';
      }
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      dropzoneEl.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzoneEl.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      dropzoneEl.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzoneEl.classList.remove('is-dragover');
      });
    });

    dropzoneEl.addEventListener('drop', async (e) => {
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        await importFileList(files, 'auto');
      }
    });
  }

  return {
    renderAccounts,
    openModal,
    closeModal,
    loadFullDemo
  };
}
