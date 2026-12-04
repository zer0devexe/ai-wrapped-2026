/**
 * @fileoverview Iconos SVG personalizados de apps de IA (ChatGPT, Claude, Gemini, Muse, CLI Local)
 * y stickers SVG cyber-editorial personalizados que reemplazan los emojis planos del sistema.
 * Todos los gradientes usan gradientUnits="userSpaceOnUse" o rellenos sólidos hex para garantizar
 * visibilidad 100% nítida en Chromium a 16px, 24px, 28px y 36px.
 */

let svgUid = 0;
function nextId(prefix) {
  svgUid += 1;
  return `${prefix}-${svgUid}`;
}

/**
 * Devuelve el icono original de marca de AI Wrapped (tile oscuro con W neón + destello acid-lime).
 * @param {number} [size=28]
 * @returns {string}
 */
export function getWrappedBrandIconSvg(size = 28) {
  const s = Number(size) || 28;
  const gBg = nextId('wrapped-bg');
  const gRibbon = nextId('wrapped-ribbon');

  return `
    <svg class="brand-icon brand-icon-wrapped" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="${gBg}" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="30" y2="30">
          <stop offset="0%" stop-color="#171B2A"/>
          <stop offset="100%" stop-color="#0B0E17"/>
        </linearGradient>
        <linearGradient id="${gRibbon}" gradientUnits="userSpaceOnUse" x1="6" y1="10" x2="26" y2="23">
          <stop offset="0%" stop-color="#C8FF00"/>
          <stop offset="52%" stop-color="#00F0FF"/>
          <stop offset="100%" stop-color="#8E75FF"/>
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#${gBg})" stroke="#C8FF00" stroke-width="1.4"/>
      <path d="M6.4 10.2 L10.2 22.4 L16 13.8 L21.8 22.4 L25.6 10.2" fill="none" stroke="url(#${gRibbon})" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 4.2 C16.3 6.6 17.4 7.7 19.8 8 C17.4 8.3 16.3 9.4 16 11.8 C15.7 9.4 14.6 8.3 12.2 8 C14.6 7.7 15.7 6.6 16 4.2 Z" fill="#C8FF00"/>
    </svg>`;
}

/**
 * Devuelve un icono SVG estilo app tile (rx=8) reconocible para cada proveedor.
 * @param {string} providerId
 * @param {number} [size=24]
 * @returns {string}
 */
export function getProviderIconSvg(providerId, size = 24) {
  const id = String(providerId || 'local').toLowerCase();
  const s = Number(size) || 24;

  if (id === 'claude' || id === 'anthropic') {
    const clipClaude = nextId('claude-clip');
    return `
      <svg class="app-icon app-icon-claude" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <clipPath id="${clipClaude}">
            <rect x="1" y="1" width="30" height="30" rx="8"/>
          </clipPath>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#D97757"/>
        <image href="/assets/claude-logo.png" x="1" y="1" width="30" height="30" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipClaude})"/>
      </svg>`;
  }

  if (id === 'chatgpt' || id === 'openai') {
    return `
      <svg class="app-icon app-icon-chatgpt" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#18191D" stroke="#6B7280" stroke-width="1.4"/>
        <g transform="translate(5.5 5.5) scale(0.875)">
          <path fill="#FFFFFF" d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/>
        </g>
      </svg>`;
  }

  if (id === 'muse') {
    const clipMuse = nextId('muse-clip');
    return `
      <svg class="app-icon app-icon-muse" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <clipPath id="${clipMuse}">
            <rect x="2" y="2" width="28" height="28" rx="7"/>
          </clipPath>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#FFFFFF" stroke="#1E40AF" stroke-width="1.4"/>
        <image href="/assets/muse-logo.png" x="2.5" y="2.5" width="27" height="27" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clipMuse})"/>
      </svg>`;
  }

  if (id === 'gemini' || id === 'google') {
    const gLin = nextId('gemini-lin');
    const gGreen = nextId('gemini-green');
    const gBlue = nextId('gemini-blue');
    return `
      <svg class="app-icon app-icon-gemini" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="${gLin}" gradientUnits="userSpaceOnUse" x1="5" y1="5" x2="27" y2="27">
            <stop offset="0%" stop-color="#4285F4"/>
            <stop offset="35%" stop-color="#6B8CFF"/>
            <stop offset="70%" stop-color="#D96570"/>
            <stop offset="100%" stop-color="#FBBC05"/>
          </linearGradient>
          <radialGradient id="${gGreen}" gradientUnits="userSpaceOnUse" cx="10" cy="23" r="12">
            <stop offset="0%" stop-color="#34A853" stop-opacity="0.92"/>
            <stop offset="100%" stop-color="#34A853" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${gBlue}" gradientUnits="userSpaceOnUse" cx="23" cy="9" r="12">
            <stop offset="0%" stop-color="#4285F4" stop-opacity="0.9"/>
            <stop offset="100%" stop-color="#4285F4" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#101528" stroke="#4285F4" stroke-width="1.4"/>
        <path d="M16 4.5C16 11.2 11.2 16 4.5 16C11.2 16 16 20.8 16 27.5C16 20.8 20.8 16 27.5 16C20.8 16 16 11.2 16 4.5Z" fill="url(#${gLin})"/>
        <path d="M16 4.5C16 11.2 11.2 16 4.5 16C11.2 16 16 20.8 16 27.5C16 20.8 20.8 16 27.5 16C20.8 16 16 11.2 16 4.5Z" fill="url(#${gGreen})"/>
        <path d="M16 4.5C16 11.2 11.2 16 4.5 16C11.2 16 16 20.8 16 27.5C16 20.8 20.8 16 27.5 16C20.8 16 16 11.2 16 4.5Z" fill="url(#${gBlue})"/>
      </svg>`;
  }

  return `
    <svg class="app-icon app-icon-local" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#0F1A12" stroke="#22C55E" stroke-width="1.4"/>
      <path d="M8.8 10.4L15.4 16L8.8 21.6L7.2 19.7L11.6 16L7.2 12.3L8.8 10.4Z" fill="#4ADE80"/>
      <rect x="16.2" y="19.3" width="8.2" height="2.6" rx="1.3" fill="#A7F3D0"/>
    </svg>`;
}

/**
 * Devuelve un sticker SVG estilizado (duotone/neon) por clave semántica.
 * @param {string} name
 * @param {number} [size=20]
 * @returns {string}
 */
export function getCustomEmojiSvg(name, size = 20) {
  const s = Number(size) || 20;
  const g1 = nextId('emo-a');
  const g2 = nextId('emo-b');

  switch (name) {
    case 'flame':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="16" y1="28" x2="16" y2="3">
              <stop offset="0%" stop-color="#ff2e93"/>
              <stop offset="50%" stop-color="#ff6b1a"/>
              <stop offset="100%" stop-color="#ffd166"/>
            </linearGradient>
            <linearGradient id="${g2}" gradientUnits="userSpaceOnUse" x1="16" y1="26" x2="16" y2="14">
              <stop offset="0%" stop-color="#ff9f1c"/>
              <stop offset="100%" stop-color="#c8ff00"/>
            </linearGradient>
          </defs>
          <path d="M16.8 3.2C18 8 22.8 9.6 24.4 14.8C25.8 19.6 22.8 27 16 28.4C9.2 27 6.8 20.8 8 15.6C8.8 12.2 11 10.6 11.8 8.6C12.8 10.2 14.2 10.8 14.8 9.6C15.5 8 15.4 5.4 16.8 3.2Z" fill="url(#${g1})"/>
          <path d="M16 14C18.5 16.5 20.2 19 19.4 22.6C18.8 25 17.2 26.2 16 26.4C14.2 26.2 12.4 24.4 12.6 21.4C12.8 18.6 14.8 16.6 16 14Z" fill="url(#${g2})"/>
          <circle cx="24.5" cy="7.5" r="1.4" fill="#c8ff00"/>
        </svg>`;

    case 'rage':
    case 'rage_loop':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="5" y1="5" x2="27" y2="28">
              <stop offset="0%" stop-color="#ff2e93"/>
              <stop offset="100%" stop-color="#d90429"/>
            </linearGradient>
          </defs>
          <circle cx="16" cy="17" r="11.5" fill="url(#${g1})" stroke="#ff8fb1" stroke-width="1.2"/>
          <path d="M10 13L14.5 15M22 13L17.5 15" stroke="#0a0a0f" stroke-width="2.1" stroke-linecap="round"/>
          <circle cx="11.8" cy="16.2" r="1.4" fill="#ffffff"/>
          <circle cx="20.2" cy="16.2" r="1.4" fill="#ffffff"/>
          <rect x="9.5" y="19.5" width="13" height="4.8" rx="2.2" fill="#0a0a0f"/>
          <path d="M12 21.9H14.5M16.5 21.9H18.5M19.8 20.8V23" stroke="#c8ff00" stroke-width="1.4" stroke-linecap="round"/>
          <path d="M7 8.5L9.5 6.5M25 8.5L22.5 6.5" stroke="#ff6b1a" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;

    case 'chaos':
    case 'existential_chaos':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="16" y1="4" x2="16" y2="28">
              <stop offset="0%" stop-color="#ffe066"/>
              <stop offset="100%" stop-color="#ff6b1a"/>
            </linearGradient>
          </defs>
          <path d="M5 15.5C5 9.2 9.9 4.5 16 4.5C22.1 4.5 27 9.2 27 15.5C27 19.8 25.1 22.8 22.8 24.4C21.5 25.3 21.2 28.4 19.2 28.4C17.6 28.4 17.5 25.8 15.6 25.8C13.8 25.8 13.5 27.9 11.8 27.8C10 27.7 10.2 25 8.5 24C6.2 22.4 5 19.4 5 15.5Z" fill="url(#${g1})" stroke="#fff3b0" stroke-width="1.1"/>
          <circle cx="11.5" cy="13.5" r="2.1" fill="#0a0a0f"/>
          <circle cx="20.2" cy="14.6" r="1.6" fill="#0a0a0f"/>
          <path d="M11 19.8C13.4 21.5 18 19.2 21 20.8" fill="none" stroke="#0a0a0f" stroke-width="2" stroke-linecap="round"/>
        </svg>`;

    case 'skull':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 4.5C9.8 4.5 6 8.8 6 14.5C6 18.2 7.8 20.8 10 22.2V26.2C10 27 10.7 27.5 11.5 27.5H20.5C21.3 27.5 22 27 22 26.2V22.2C24.2 20.8 26 18.2 26 14.5C26 8.8 22.2 4.5 16 4.5Z" fill="#e9e4ff" stroke="#ff2e93" stroke-width="1.3"/>
          <circle cx="12" cy="15" r="2.5" fill="#0a0a0f"/>
          <circle cx="20" cy="15" r="2.5" fill="#0a0a0f"/>
          <circle cx="12" cy="15" r="1" fill="#00f0ff"/>
          <circle cx="20" cy="15" r="1" fill="#00f0ff"/>
          <path d="M15 19.5L16 17.5L17 19.5Z" fill="#0a0a0f"/>
          <path d="M13 24V27.5M16 24V27.5M19 24V27.5" stroke="#0a0a0f" stroke-width="1.5"/>
        </svg>`;

    case 'trophy':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="9" y1="6" x2="23" y2="20">
              <stop offset="0%" stop-color="#ffe66d"/>
              <stop offset="100%" stop-color="#ff9f1c"/>
            </linearGradient>
          </defs>
          <path d="M9 6H23V12.5C23 16.8 19.9 20 16 20C12.1 20 9 16.8 9 12.5V6Z" fill="url(#${g1})" stroke="#fff3b0" stroke-width="1.1"/>
          <path d="M9 8.5H6C6 12.5 7.4 14.2 9 14.5M23 8.5H26C26 12.5 24.6 14.2 23 14.5" fill="none" stroke="#ffd166" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M16 20V25M11.5 25.5H20.5" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="16" cy="11.5" r="1.5" fill="#0a0a0f"/>
        </svg>`;

    case 'siren':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="10" y1="8" x2="22" y2="22">
              <stop offset="0%" stop-color="#ff2e93"/>
              <stop offset="100%" stop-color="#ff6b1a"/>
            </linearGradient>
          </defs>
          <path d="M16 4V7M7 8L9.2 10.2M25 8L22.8 10.2" stroke="#c8ff00" stroke-width="2" stroke-linecap="round"/>
          <path d="M10 22V14.5C10 11.2 12.7 8.5 16 8.5C19.3 8.5 22 11.2 22 14.5V22H10Z" fill="url(#${g1})" stroke="#ffb3d9" stroke-width="1.2"/>
          <rect x="7.5" y="22" width="17" height="4.5" rx="2" fill="#1e2235" stroke="#00f0ff" stroke-width="1.2"/>
          <path d="M13.5 13C14 11.8 15 11.2 16 11.2" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;

    case 'robot':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="15" y="4.5" width="2" height="4.5" rx="1" fill="#00f0ff"/>
          <circle cx="16" cy="4.2" r="1.8" fill="#c8ff00"/>
          <rect x="6.5" y="9" width="19" height="16.5" rx="5" fill="#181c2e" stroke="#00f0ff" stroke-width="1.4"/>
          <rect x="9.5" y="13" width="13" height="5" rx="2.5" fill="#090b14"/>
          <circle cx="13" cy="15.5" r="1.5" fill="#c8ff00"/>
          <circle cx="19" cy="15.5" r="1.5" fill="#ff2e93"/>
          <rect x="11.5" y="20.6" width="9" height="1.8" rx="0.9" fill="#7c87b5"/>
        </svg>`;

    case 'googleable':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="14" cy="14" r="7.5" fill="rgba(0,240,255,0.16)" stroke="#00f0ff" stroke-width="2.2"/>
          <path d="M19.5 19.5L26.5 26.5" stroke="#c8ff00" stroke-width="3" stroke-linecap="round"/>
          <path d="M14 10.5L14.8 13.2L17.5 14L14.8 14.8L14 17.5L13.2 14.8L10.5 14L13.2 13.2Z" fill="#ffffff"/>
        </svg>`;

    case 'late_night_3am':
    case 'owl':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="5" y1="5" x2="26" y2="26">
              <stop offset="0%" stop-color="#c8ff00"/>
              <stop offset="100%" stop-color="#00f0ff"/>
            </linearGradient>
          </defs>
          <path d="M21.5 21.8C16.2 21.8 12 17.5 12 12.2C12 9.4 13.2 6.8 15.2 5.1C9.8 5.6 5.5 10.2 5.5 15.8C5.5 21.7 10.3 26.5 16.2 26.5C20.7 26.5 24.5 23.8 26.1 19.9C24.7 21.1 23.2 21.8 21.5 21.8Z" fill="url(#${g1})"/>
          <circle cx="22.5" cy="8.5" r="1.5" fill="#ffd166"/>
          <circle cx="26" cy="13.5" r="1.1" fill="#ffffff"/>
        </svg>`;

    case 'bible_monologue':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="7" y="5.5" width="18" height="21" rx="3.5" fill="#2c1d11" stroke="#ff6b1a" stroke-width="1.5"/>
          <path d="M11 11H21M11 15H21M11 19H18" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/>
          <circle cx="23" cy="23" r="4" fill="#ff6b1a"/>
          <path d="M21.5 23H24.5" stroke="#0a0a0f" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;

    case 'overkill_model':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M17.5 4.5C22.5 5.2 26.2 8.8 26.8 13.8L18.5 22L10 13.5L17.5 4.5Z" fill="#c8ff00" stroke="#ffffff" stroke-width="1.2"/>
          <circle cx="19.5" cy="11.5" r="2.2" fill="#0a0a0f"/>
          <path d="M10 13.5L6.5 14.5L9.5 18M18.5 22L17.5 25.5L14 22.5" stroke="#ff2e93" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M8 24L5 27" stroke="#ff6b1a" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`;

    case 'quijote':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="6" y="7" width="18" height="6" rx="2" fill="#3b5bff" stroke="#a5b4fc" stroke-width="1.1"/>
          <rect x="8" y="13" width="18" height="6" rx="2" fill="#ff2e93" stroke="#fbcfe8" stroke-width="1.1"/>
          <rect x="6" y="19" width="18" height="6" rx="2" fill="#22c55e" stroke="#a7f3d0" stroke-width="1.1"/>
          <path d="M19 19V27L21 25.4L23 27V19Z" fill="#c8ff00"/>
        </svg>`;

    case 'coffee':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M11 6.5C11 8 12.5 8.5 12.5 10M16 5.5C16 7 17.5 7.5 17.5 9M21 6.5C21 8 22.5 8.5 22.5 10" fill="none" stroke="#c8ff00" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M7.5 12.5H22.5V19.5C22.5 23.4 19.3 26.5 15 26.5C10.7 26.5 7.5 23.4 7.5 19.5V12.5Z" fill="#2c1d14" stroke="#ff6b1a" stroke-width="1.5"/>
          <path d="M22.5 14.5H24.8C26.2 14.5 27 15.5 27 17C27 18.5 26.2 19.5 24.8 19.5H22.5" fill="none" stroke="#ff6b1a" stroke-width="1.6"/>
        </svg>`;

    case 'a4':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <rect x="9" y="5" width="16" height="20" rx="2.5" fill="#182038" stroke="#3b5bff" stroke-width="1.3"/>
          <rect x="6.5" y="7.5" width="16" height="20" rx="2.5" fill="#101524" stroke="#00f0ff" stroke-width="1.4"/>
          <path d="M10 13H19M10 17H19M10 21H15" stroke="#c8ff00" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;

    case 'harrypotter':
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M6.5 25.5L20.5 11.5" stroke="#ff6b1a" stroke-width="3" stroke-linecap="round"/>
          <path d="M17.5 14.5L20.5 11.5" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
          <path d="M23.5 5L24.5 8.5L28 9.5L24.5 10.5L23.5 14L22.5 10.5L19 9.5L22.5 8.5Z" fill="#c8ff00"/>
          <circle cx="13" cy="8.5" r="1.3" fill="#00f0ff"/>
          <circle cx="25.5" cy="18.5" r="1.2" fill="#ff2e93"/>
        </svg>`;

    default:
      return `
        <svg class="custom-emoji" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="${g1}" gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="28" y2="28">
              <stop offset="0%" stop-color="#c8ff00"/>
              <stop offset="100%" stop-color="#00f0ff"/>
            </linearGradient>
          </defs>
          <path d="M16 4L18.8 13.2L28 16L18.8 18.8L16 28L13.2 18.8L4 16L13.2 13.2Z" fill="url(#${g1})"/>
        </svg>`;
  }
}

const KEY_TO_EMOJI = {
  '🔥': 'flame',
  flame: 'flame',
  '🤬': 'rage',
  rage: 'rage',
  rage_loop: 'rage',
  '🫠': 'chaos',
  chaos: 'chaos',
  existential_chaos: 'chaos',
  '💀': 'skull',
  skull: 'skull',
  '🏆': 'trophy',
  trophy: 'trophy',
  '🚨': 'siren',
  siren: 'siren',
  '🤖': 'robot',
  robot: 'robot',
  '🔍': 'googleable',
  googleable: 'googleable',
  '🌙': 'late_night_3am',
  '🦉': 'late_night_3am',
  late_night_3am: 'late_night_3am',
  owl: 'late_night_3am',
  '📜': 'bible_monologue',
  bible_monologue: 'bible_monologue',
  '🚀': 'overkill_model',
  overkill_model: 'overkill_model',
  '📚': 'quijote',
  quijote: 'quijote',
  '☕': 'coffee',
  coffee: 'coffee',
  '📄': 'a4',
  a4: 'a4',
  '🪄': 'harrypotter',
  harrypotter: 'harrypotter'
};

/**
 * Resuelve un emoji Unicode o clave de categoría/arquetipo a su sticker SVG personalizado.
 * @param {string} keyOrEmoji
 * @param {number} [size=20]
 * @returns {string}
 */
export function getEmojiForKey(keyOrEmoji, size = 20) {
  const mapped = KEY_TO_EMOJI[String(keyOrEmoji || '').trim()] || 'spark';
  return getCustomEmojiSvg(mapped, size);
}
