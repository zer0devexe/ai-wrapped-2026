/**
 * @fileoverview Visualizaciones SVG, barras animadas y contadores cinéticos
 * para AI Wrapped 2026 (Vanilla ES Modules, sin dependencias externas).
 */

import {
  PROVIDERS,
  formatCompactNumber,
  formatUsd,
  escapeHtml,
  clamp
} from '/shared/contracts.mjs';
import { getProviderIconSvg } from './icons.js';

/**
 * Anima un número desde 0 hasta `target` con ease-out exponencial.
 * @param {HTMLElement | null} el
 * @param {number} target
 * @param {{ duration?: number, prefix?: string, suffix?: string, formatter?: (n: number) => string }} [options]
 */
export function animateCounter(
  el,
  target,
  { duration = 1200, prefix = '', suffix = '', formatter } = {}
) {
  if (!el) return () => {};
  const end = Number.isFinite(Number(target)) ? Number(target) : 0;
  const fmt = typeof formatter === 'function'
    ? formatter
    : (n) => Math.round(n).toLocaleString('es-ES');

  if (duration <= 0) {
    el.textContent = `${prefix}${fmt(end)}${suffix}`;
    return () => {};
  }

  let rafId = 0;
  const start = performance.now();

  const tick = (now) => {
    const elapsed = now - start;
    const progress = clamp(elapsed / duration, 0, 1);
    const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
    const current = end * eased;
    el.textContent = `${prefix}${fmt(current)}${suffix}`;
    if (progress < 1) {
      rafId = requestAnimationFrame(tick);
    }
  };

  rafId = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(rafId);
}

/**
 * Renderiza un gráfico SVG de anillo/donut + barras de leyenda por proveedor.
 * @param {HTMLElement | null} container
 * @param {Array<{ id: string, name?: string, shortName?: string, color?: string, tokens?: number, percentage?: number, conversations?: number }>} providers
 */
export function renderProviderRings(container, providers = []) {
  if (!container) return;
  const list = Array.isArray(providers) && providers.length > 0
    ? providers.filter((p) => (p.tokens || 0) > 0 || (p.percentage || 0) > 0)
    : [];

  if (list.length === 0) {
    container.innerHTML = `<p class="slide-sub">Sin actividad registrada por proveedor todavía.</p>`;
    return;
  }

  const totalTokens = list.reduce((acc, p) => acc + (Number(p.tokens) || 0), 0);
  const size = 210;
  const stroke = 24;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = list.map((p) => {
    const meta = PROVIDERS[p.id] || PROVIDERS.local;
    const color = p.color || meta.color;
    const pct = totalTokens > 0
      ? ((Number(p.tokens) || 0) / totalTokens) * 100
      : clamp(p.percentage || 0, 0, 100);
    const segLen = (pct / 100) * circumference;
    const dashArray = `${Math.max(segLen - 2, 0).toFixed(2)} ${circumference.toFixed(2)}`;
    const dashOffset = (-offset).toFixed(2);
    offset += segLen;

    return {
      ...p,
      shortName: p.shortName || meta.shortName,
      color,
      pct,
      dashArray,
      dashOffset
    };
  });

  const circlesSvg = segments
    .map(
      (seg) => `
      <circle
        cx="${size / 2}"
        cy="${size / 2}"
        r="${radius}"
        fill="none"
        stroke="${escapeHtml(seg.color)}"
        stroke-width="${stroke}"
        stroke-dasharray="${seg.dashArray}"
        stroke-dashoffset="${seg.dashOffset}"
        stroke-linecap="butt"
        transform="rotate(-90 ${size / 2} ${size / 2})"
      />`
    )
    .join('');

  const legendHtml = segments
    .map(
      (seg) => `
      <div class="rings-legend-item">
        <div class="rings-legend-row">
          <span class="inline-icon-label">
            ${getProviderIconSvg(seg.id, 22)}
            <strong>${escapeHtml(seg.shortName)}</strong>
          </span>
          <span class="font-mono">${seg.pct.toFixed(1)}% · ${escapeHtml(formatCompactNumber(seg.tokens || 0))}</span>
        </div>
        <div class="rings-bar-track">
          <div class="rings-bar-fill" style="width:${clamp(seg.pct, 2, 100).toFixed(1)}%; background:${escapeHtml(seg.color)}"></div>
        </div>
      </div>`
    )
    .join('');

  container.innerHTML = `
    <div class="rings-layout">
      <div class="rings-svg-wrap">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Distribución de tokens por proveedor">
          <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${stroke}" />
          ${circlesSvg}
        </svg>
        <div class="rings-center-label">
          <div class="font-mono" style="font-size:1.35rem;font-weight:900">${escapeHtml(formatCompactNumber(totalTokens))}</div>
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase">Tokens</div>
        </div>
      </div>
      <div class="rings-legend">${legendHtml}</div>
    </div>
  `;
}

/**
 * Renderiza barra apilada horizontal: tokens de entrada vs salida vs razonamiento.
 * @param {HTMLElement | null} container
 * @param {{ inputTokens?: number, outputTokens?: number, reasoningTokens?: number, totalTokens?: number, estimatedCostUsd?: number }} msg
 */
export function renderTokenBreakdownBar(container, msg) {
  if (!container || !msg) return;
  const input = Math.max(0, Number(msg.inputTokens) || 0);
  const output = Math.max(0, Number(msg.outputTokens) || 0);
  const reasoning = Math.max(0, Number(msg.reasoningTokens) || 0);
  const total = Math.max(1, input + output + reasoning, Number(msg.totalTokens) || 0);

  const inPct = (input / total) * 100;
  const outPct = (output / total) * 100;
  const reasPct = (reasoning / total) * 100;

  container.innerHTML = `
    <div>
      <div class="token-bar-track" role="img" aria-label="Desglose de tokens de entrada, salida y razonamiento">
        <div class="token-bar-seg" style="width:${inPct.toFixed(1)}%;background:#00f0ff" title="Entrada"></div>
        <div class="token-bar-seg" style="width:${outPct.toFixed(1)}%;background:#ff6b1a" title="Salida"></div>
        <div class="token-bar-seg" style="width:${reasPct.toFixed(1)}%;background:#ff2e93" title="Razonamiento"></div>
      </div>
      <div class="token-bar-legend">
        <span><strong style="color:#00f0ff">■</strong> Entrada: ${escapeHtml(formatCompactNumber(input))}</span>
        <span><strong style="color:#ff6b1a">■</strong> Salida: ${escapeHtml(formatCompactNumber(output))}</span>
        <span><strong style="color:#ff2e93">■</strong> Razonamiento: ${escapeHtml(formatCompactNumber(reasoning))}</span>
        <span><strong style="color:#c8ff00">●</strong> Coste est.: ${escapeHtml(formatUsd(msg.estimatedCostUsd || 0))}</span>
      </div>
    </div>
  `;
}

/**
 * Renderiza mapa de calor horario de 24h destacando el caos nocturno (00h-05h) y la hora pico.
 * @param {HTMLElement | null} container
 * @param {{ hourlyDistribution?: number[], peakHour?: number }} schedule
 */
export function renderHourlyClock(container, schedule) {
  if (!container) return;
  const hours = Array.isArray(schedule?.hourlyDistribution) && schedule.hourlyDistribution.length === 24
    ? schedule.hourlyDistribution
    : Array(24).fill(0);
  const peakHour = Number.isInteger(schedule?.peakHour) ? schedule.peakHour : 0;
  const maxVal = Math.max(1, ...hours);

  const barsHtml = hours
    .map((val, hour) => {
      const pct = Math.max(4, Math.round((val / maxVal) * 100));
      const isNight = hour >= 0 && hour <= 5;
      const isPeak = hour === peakHour;
      const cls = ['hourly-bar', isNight ? 'is-night' : '', isPeak ? 'is-peak' : '']
        .filter(Boolean)
        .join(' ');
      const showLabel = hour % 3 === 0 || isPeak;
      const label = showLabel ? `${String(hour).padStart(2, '0')}h` : '';

      return `
        <div class="hourly-col" title="${String(hour).padStart(2, '0')}:00 — ${val} mensajes">
          <div class="${cls}" style="height:${pct}%"></div>
          <span class="hourly-label">${label}</span>
        </div>`;
    })
    .join('');

  container.innerHTML = `
    <div class="hourly-bars" role="img" aria-label="Actividad por hora del día">${barsHtml}</div>
    <div class="token-bar-legend" style="margin-top:8px">
      <span><strong style="color:var(--color-acid)">■</strong> Hora pico</span>
      <span><strong style="color:var(--color-cyan)">■</strong> Modo Búho (00h–05h)</span>
      <span><strong style="color:rgba(255,255,255,0.45)">■</strong> Horario diurno</span>
    </div>
  `;
}

/**
 * Renderiza un gráfico SVG de área mensual (Ene–Dic) destacando el mes pico.
 * @param {HTMLElement | null} container
 * @param {Array<{ monthIndex: number, label?: string, shortLabel?: string, tokens?: number, messages?: number }>} monthly
 * @param {{ monthIndex?: number, label?: string, tokens?: number } | null} peakMonth
 */
export function renderMonthlyAreaChart(container, monthly = [], peakMonth = null) {
  if (!container) return;
  const data = Array.isArray(monthly) && monthly.length > 0
    ? monthly
    : Array.from({ length: 12 }, (_, i) => ({
        monthIndex: i,
        shortLabel: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][i],
        tokens: 0
      }));

  const width = 760;
  const height = 210;
  const padX = 28;
  const padTop = 24;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const maxTokens = Math.max(1, ...data.map((d) => Number(d.tokens) || 0));

  const points = data.map((d, idx) => {
    const x = padX + (idx / Math.max(1, data.length - 1)) * plotW;
    const y = padTop + plotH - ((Number(d.tokens) || 0) / maxTokens) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const peakIdx = Number.isInteger(peakMonth?.monthIndex) ? peakMonth.monthIndex : -1;

  const dotsSvg = points
    .map((p) => {
      const isPeak = p.monthIndex === peakIdx;
      return `
        <circle
          cx="${p.x.toFixed(1)}"
          cy="${p.y.toFixed(1)}"
          r="${isPeak ? 7 : 4}"
          fill="${isPeak ? '#c8ff00' : '#00f0ff'}"
          stroke="#0a0a0f"
          stroke-width="2"
        />
        <text
          x="${p.x.toFixed(1)}"
          y="${height - 10}"
          text-anchor="middle"
          fill="${isPeak ? '#c8ff00' : 'rgba(248,249,252,0.62)'}"
          font-size="11"
          font-family="ui-monospace, monospace"
          font-weight="${isPeak ? '700' : '400'}"
        >${escapeHtml(p.shortLabel || '')}</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block" role="img" aria-label="Evolución mensual de tokens en 2026">
      <defs>
        <linearGradient id="monthlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c8ff00" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#3b5bff" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#monthlyAreaGrad)" />
      <path d="${linePath}" fill="none" stroke="#c8ff00" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" />
      ${dotsSvg}
    </svg>
  `;
}

/**
 * Renderiza el medidor bipolar de educación: Dictador (0) vs Diplomático (100).
 * @param {HTMLElement | null} container
 * @param {{ score?: number, politeCount?: number, bossyCount?: number, allCapsShouts?: number }} politeness
 */
export function renderPolitenessGauge(container, politeness) {
  if (!container) return;
  const score = clamp(Number(politeness?.score ?? 50), 0, 100);
  const politeCount = Number(politeness?.politeCount) || 0;
  const bossyCount = Number(politeness?.bossyCount) || 0;
  const shouts = Number(politeness?.allCapsShouts) || 0;

  container.innerHTML = `
    <div>
      <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:0.76rem;text-transform:uppercase">
        <span style="color:var(--color-magenta)">🤬 Dictador (0)</span>
        <strong style="color:var(--color-acid)">Índice: ${Math.round(score)}/100</strong>
        <span style="color:var(--color-cyan)">🤝 Diplomático (100)</span>
      </div>
      <div class="politeness-track" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(score)}">
        <div class="politeness-marker" style="left:${score.toFixed(1)}%"></div>
      </div>
      <div class="token-bar-legend">
        <span>🙏 Cortesías: ${politeCount}</span>
        <span>⚡ Órdenes secas: ${bossyCount}</span>
        <span>📢 Gritos en MAYÚSCULAS: ${shouts}</span>
      </div>
    </div>
  `;
}
