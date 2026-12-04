/**
 * @fileoverview Confetti 2D, fondo orgánico animado (mesh blobs) y sintetizador
 * Web Audio sutil para AI Wrapped 2026.
 */

const DEFAULT_PALETTE = ['#c8ff00', '#ff2e93', '#3b5bff', '#00f0ff', '#ff6b1a'];

/**
 * Dispara una explosión de confeti en un <canvas> 2D.
 * @param {HTMLCanvasElement | null} canvas
 * @param {string[]} [colors]
 * @param {number} [count=90]
 */
export function launchConfetti(canvas, colors = DEFAULT_PALETTE, count = 90) {
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const palette = Array.isArray(colors) && colors.length > 0 ? colors : DEFAULT_PALETTE;
  const originX = width * 0.5;
  const originY = height * 0.42;

  const particles = Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 11;
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4.5,
      size: 6 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 1,
      shape: Math.random() > 0.35 ? 'rect' : 'circle'
    };
  });

  let frame = 0;
  const maxFrames = 135;

  const step = () => {
    frame += 1;
    ctx.clearRect(0, 0, width, height);

    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gravedad
      p.vx *= 0.99;
      p.rot += p.vRot;
      if (frame > 80) {
        p.alpha = Math.max(0, p.alpha - 0.02);
      }
      if (p.alpha > 0.01 && p.y < height + 40) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    if (alive && frame < maxFrames) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  };

  requestAnimationFrame(step);
}

/**
 * Inicializa un fondo orgánico animado con blobs radiales suaves.
 * @param {HTMLCanvasElement | null} canvas
 * @returns {{ setPalette: (colors: string[]) => void, destroy: () => void }}
 */
export function initAmbientCanvas(canvas) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return { setPalette() {}, destroy() {} };
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { setPalette() {}, destroy() {} };
  }

  let palette = ['#c8ff00', '#3b5bff', '#ff2e93'];
  let rafId = 0;
  let destroyed = false;

  const blobs = [
    { x: 0.2, y: 0.25, r: 0.38, dx: 0.0005, dy: 0.00035, phase: 0 },
    { x: 0.8, y: 0.72, r: 0.42, dx: -0.00042, dy: 0.0003, phase: 2.1 },
    { x: 0.5, y: 0.5, r: 0.34, dx: 0.0003, dy: -0.0004, phase: 4.2 }
  ];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();
  window.addEventListener('resize', resize);

  const render = (time) => {
    if (destroyed) return;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    blobs.forEach((b, idx) => {
      const t = time * 0.00025 + b.phase;
      const cx = (0.5 + Math.sin(t + idx) * 0.32) * w;
      const cy = (0.5 + Math.cos(t * 0.85 + idx) * 0.28) * h;
      const radius = Math.max(w, h) * b.r;
      const color = palette[idx % palette.length];

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `${color}33`);
      grad.addColorStop(1, `${color}00`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    });

    rafId = requestAnimationFrame(render);
  };

  rafId = requestAnimationFrame(render);

  return {
    setPalette(colors) {
      if (Array.isArray(colors) && colors.length > 0) {
        palette = colors.slice(0, 3);
      }
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    }
  };
}

let sharedAudioCtx = null;

/**
 * Reproduce un acorde/campana sintética sutil al cambiar de slide.
 * Falla en silencio si el navegador bloquea Web Audio.
 * @param {number} slideIndex
 * @param {boolean} [enabled=true]
 */
export function playSlideChime(slideIndex, enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const freq = scale[Math.abs(Number(slideIndex) || 0) % scale.length];
    const now = sharedAudioCtx.currentTime;

    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.02, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    // Silencioso si el navegador bloquea el audio
  }
}
