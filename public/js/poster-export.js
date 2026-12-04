import { formatCompactNumber } from '../../shared/contracts.mjs';

// BEGIN STANDALONE POSTER
const themes = {
  acid: { base: '#15132a', accent: '#dcff62', ribbon: '#ad98ff', pop: '#ff805b' },
  magenta: { base: '#260b23', accent: '#ff9cdb', ribbon: '#a94bff', pop: '#ffc260' },
  obsidian: { base: '#15171d', accent: '#e1edf9', ribbon: '#718296', pop: '#b8f5de' },
  cobalt: { base: '#101844', accent: '#a8d1ff', ribbon: '#5369ff', pop: '#ff91d9' }
};

const museBrush = 'M65 259 C49 259 40 242 50 222 C63 195 102 145 121 127 C136 113 153 109 164 119 C178 130 177 147 173 176 L155 294 C178 250 210 184 230 154 C241 137 251 132 264 134 C282 137 288 149 286 177 L275 300 C299 258 326 207 340 192 C351 179 363 175 375 182 C387 188 390 199 389 214 L381 343 C397 321 415 291 428 272 C439 255 453 255 461 265 C471 277 465 292 455 310 C438 339 414 373 395 388 C377 402 357 401 346 390 C335 379 336 363 338 339 L346 255 C321 300 288 361 272 382 C262 395 251 398 239 394 C226 390 224 376 226 355 L243 208 C214 268 169 366 151 384 C138 397 126 398 115 393 C103 387 101 373 104 350 C109 305 125 213 132 175 C117 197 99 229 84 248 C78 255 72 259 65 259Z';
const openaiMark = 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z';
const claudeMark = 'M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z';
const sparkle = 'M16 3C17.3 10.1 21.9 14.7 29 16C21.9 17.3 17.3 21.9 16 29C14.7 21.9 10.1 17.3 3 16C10.1 14.7 14.7 10.1 16 3Z';

const wrappedRibbon = 'M5 10h4l3.1 9.5 2.5-6.2h3.1l2.7 6.2 3.4-9.5H28l-5.4 15h-4l-2.5-6-2.5 6h-4Z';
const wrappedSpark = 'M24 3q.7 3.3 4 4-3.3.7-4 4-.7-3.3-4-4 3.3-.7 4-4Z';
const iconTiles = {
  wrapped: '#11131D', claude: '#D97757', chatgpt: '#18191D', gemini: '#101528',
  muse: '#FFFFFF', local: '#12321f'
};
const geminiStops = [[0, '#4285F4'], [.32, '#6B8CFF'], [.59, '#D96570'], [.81, '#FBBC05'], [1, '#34A853']];

function posterIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 32, size / 32);
  ctx.fillStyle = iconTiles[id] ?? iconTiles.local;
  ctx.beginPath();
  ctx.roundRect(1, 1, 30, 30, 7);
  ctx.fill();

  if (id === 'wrapped') {
    ctx.strokeStyle = '#C8FF00';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  if (typeof Path2D !== 'function') {
    ctx.restore();
    return;
  }

  if (id === 'wrapped') {
    const gradient = ctx.createLinearGradient(5, 10, 28, 25);
    gradient.addColorStop(0, '#C8FF00');
    gradient.addColorStop(.5, '#00F0FF');
    gradient.addColorStop(1, '#8E75FF');
    ctx.fillStyle = gradient;
    ctx.fill(new Path2D(wrappedRibbon));
    ctx.fillStyle = '#C8FF00';
    ctx.fill(new Path2D(wrappedSpark));
  } else if (id === 'muse') {
    ctx.translate(2, 2);
    ctx.scale(28 / 512, 28 / 512);
    const gradient = ctx.createLinearGradient(46, 114, 466, 399);
    gradient.addColorStop(0, '#0046DE');
    gradient.addColorStop(1, '#0086FF');
    ctx.fillStyle = gradient;
    ctx.fill(new Path2D(museBrush));
  } else if (id === 'gemini') {
    const gradient = ctx.createLinearGradient(6, 24, 25, 4);
    for (const [offset, color] of geminiStops) gradient.addColorStop(offset, color);
    ctx.fillStyle = gradient;
    ctx.fill(new Path2D(sparkle));
  } else if (id === 'claude' || id === 'chatgpt') {
    ctx.translate(5, 5);
    ctx.scale(22 / 24, 22 / 24);
    ctx.fillStyle = id === 'claude' ? '#FAF6F2' : '#FFFFFF';
    ctx.fill(new Path2D(id === 'chatgpt' ? openaiMark : claudeMark), id === 'chatgpt' ? 'nonzero' : 'evenodd');
  } else {
    ctx.fillStyle = '#22C55E';
    ctx.fill(new Path2D('m8 10 7.3 6L8 22l-1.5-1.8 5-4.2-5-4.2ZM16 20h9v2.4h-9Z'));
  }
  ctx.restore();
}

function posterText(ctx, value, x, y, size, color, width, weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  let label = String(value ?? '');
  if (width && ctx.measureText(label).width > width) {
    const characters = Array.from(label);
    while (characters.length && ctx.measureText(characters.join('') + '…').width > width) characters.pop();
    label = characters.join('').trimEnd() + '…';
  }
  ctx.fillText(label, x, y);
}

function posterGraphics(ctx, width, height, palette, story) {
  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width * (story ? .79 : .32), story ? 210 : 128);
  ctx.rotate(-Math.PI / 4);
  [palette.ribbon, palette.pop, palette.accent].forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(-135, index * 64, width, 54);
  });
  ctx.restore();

  ctx.save();
  ctx.translate(width - (story ? 38 : 8), height);
  ctx.strokeStyle = palette.ribbon;
  ctx.lineWidth = story ? 18 : 10;
  for (let radius = 70; radius <= (story ? 350 : 180); radius += story ? 44 : 26) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, Math.PI, 1.5 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

function renderWrappedPosterCanvas(report, { format = 'story', theme = 'acid' } = {}) {
  const story = format === 'story';
  if (!story && format !== 'card') throw new RangeError('Formato de póster desconocido.');
  if (!Object.hasOwn(themes, theme)) throw new RangeError('Tema de póster desconocido.');
  const palette = themes[theme];
  const canvas = document.createElement('canvas');
  canvas.width = story ? 1080 : 1200;
  canvas.height = story ? 1920 : 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo iniciar el lienzo 2D.');
  ctx.textBaseline = 'top';
  posterGraphics(ctx, canvas.width, canvas.height, palette, story);

  const { totals, providers, biggestTokenMessage, topBurrada, archetype } = report;
  const models = report.models?.length ? report.models : (providers ?? []).map(provider => ({
    provider: provider.id, label: provider.topModel || provider.shortName || provider.name, tokens: provider.tokens
  }));
  const burradas = report.burradas?.length ? report.burradas : [topBurrada].filter(Boolean);
  const x = story ? 64 : 34;
  const year = report.year ?? 2026;
  const headerIconSize = story ? 42 : 30;
  posterIcon(ctx, 'wrapped', x, story ? 62 : 33, headerIconSize);
  posterText(ctx, `AI WRAPPED / ${year}`, x + headerIconSize + 10, story ? 66 : 36, story ? 34 : 24, palette.accent);
  if (report.userName) posterText(ctx, report.userName, x, story ? 123 : 79, story ? 28 : 19, '#fff', story ? 590 : 325);
  const hero = formatCompactNumber(totals?.totalTokens);
  const heroSize = (story ? 225 : 113) * Math.min(1, 5 / hero.length);
  posterText(ctx, hero, x - 8, story ? 220 : 125, heroSize, '#fff', undefined, 950);
  posterText(ctx, 'TOKENS EN TOTAL', x, story ? 470 : 255, story ? 38 : 24, palette.accent);
  posterText(ctx, `ROI · ${Number(totals?.roiMultiplier ?? 0).toFixed(2)}×`, x, story ? 536 : 299, story ? 30 : 19, '#fff');
  const brandSize = story ? 54 : 39;
  (providers ?? []).slice(0, 5).forEach(({ id }, index) => {
    posterIcon(ctx, id, x + index * (brandSize + 10), story ? 610 : 347, brandSize);
  });

  const listX = story ? x : 442;
  const listY = story ? 725 : 38;
  const listWidth = story ? 462 : 351;
  const listGap = story ? 28 : 18;
  const listHeight = story ? 457 : 291;
  const inset = story ? 26 : 16;
  const row = story ? 65 : 43;
  const icon = story ? 38 : 26;
  for (const [column, items] of [models, burradas].entries()) {
    const left = listX + column * (listWidth + listGap);
    const swatch = column ? palette.pop : palette.accent;
    ctx.fillStyle = swatch;
    ctx.fillRect(left, listY, listWidth, listHeight);
    posterText(ctx, column ? 'Top Burradas' : 'Top Modelos', left + inset, listY + inset,
      story ? 39 : 27, palette.base, listWidth - 2 * inset, 950);
    if (!items.length) posterText(ctx, 'Sin datos', left + inset, listY + (story ? 105 : 70), story ? 25 : 17, palette.base);
    items.slice(0, 5).forEach((item, index) => {
      const y = listY + (story ? 103 : 68) + index * row;
      const labelX = left + inset + icon + (story ? 49 : 34);
      const labelWidth = left + listWidth - inset - labelX;
      posterText(ctx, String(index + 1).padStart(2, '0'), left + inset, y + 3, story ? 23 : 15, palette.base);
      posterIcon(ctx, item.provider, left + inset + (story ? 36 : 24), y, icon);
      posterText(ctx, item.title || item.label || item.categoryLabel || item.id || 'Sin título', labelX, y - 3,
        story ? 24 : 16, palette.base, labelWidth);
      posterText(ctx, column ? `${Math.round(item.severityScore ?? 0)}/100` : `${formatCompactNumber(item.tokens)} tokens`,
        labelX, y + (story ? 27 : 17), story ? 18 : 12, palette.base, labelWidth, 650);
    });
  }

  const detailX = story ? x : listX;
  const detailY = story ? 1244 : 362;
  const detailGap = story ? 169 : 83;
  [
    ['#1 Token Burner', biggestTokenMessage, palette.accent],
    ['#1 Burrada', topBurrada ?? burradas[0], palette.pop]
  ].forEach(([title, item, color], index) => {
    const y = detailY + index * detailGap;
    const label = item?.title || item?.categoryLabel || item?.modelLabel || item?.promptExcerpt || 'Sin datos';
    if (item?.provider) posterIcon(ctx, item.provider, detailX, y + 1, story ? 40 : 25);
    posterText(ctx, title, detailX + (item?.provider ? (story ? 54 : 34) : 0), y, story ? 35 : 22, color);
    const summary = index === 0 && item?.totalTokens != null ? `${formatCompactNumber(item.totalTokens)} tokens · ${label}` : label;
    const detailWidth = story ? 935 : 694;
    posterText(ctx, summary, detailX, y + (story ? 55 : 30), story ? 30 : 18, '#fff', detailWidth);
    if (item?.promptExcerpt && item.promptExcerpt !== label) {
      posterText(ctx, `«${item.promptExcerpt}»`, detailX, y + (story ? 96 : 56), story ? 24 : 15, '#dedbec', detailWidth, 550);
    }
  });

  const footerY = story ? 1650 : 545;
  ctx.fillStyle = palette.ribbon;
  ctx.fillRect(x, footerY, story ? 776 : 741, story ? 204 : 64);
  posterText(ctx, 'TU ARQUETIPO', x + inset, footerY + (story ? 26 : 8), story ? 29 : 14, '#100b20');
  posterText(ctx, archetype?.title || 'Por descubrir', x + inset, footerY + (story ? 91 : 26),
    story ? 53 : 25, '#100b20', story ? 718 : 700, 950);
  return canvas;
}

function downloadWrappedPoster(report, { format = 'story', theme = 'acid' } = {}) {
  const canvas = renderWrappedPosterCanvas(report, { format, theme });
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `ai-wrapped-${report.year ?? 2026}-${format}-${theme}.png`;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
  }
}
// END STANDALONE POSTER

export { renderWrappedPosterCanvas, downloadWrappedPoster };
