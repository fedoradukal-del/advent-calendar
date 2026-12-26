/* =========================================================
   VISUAL & AUDIO EFFECTS: Snow, Confetti, Tilt, Spoiler Shimmer, Chimes
   ========================================================= */
window.AdventEffects = (() => {
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. Ambient Snow + Golden Dust Canvas
     --------------------------------------------------------- */
  let ambientRaf = null;
  let snowEnabled = true;

  function initAmbient(canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0;
    const flakes = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      flakes.length = 0;
      const count = Math.min(68, Math.max(26, Math.floor((window.innerWidth * window.innerHeight) / 22000)));
      for (let i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: Math.random() * 2.2 + 0.6,
          vy: Math.random() * 0.42 + 0.14,
          vx: (Math.random() - 0.5) * 0.25,
          phase: Math.random() * Math.PI * 2,
          gold: Math.random() < 0.28,
          alpha: Math.random() * 0.48 + 0.18
        });
      }
    }

    resize();
    seed();
    window.addEventListener('resize', () => { resize(); seed(); });

    function tick(t) {
      ctx.clearRect(0, 0, w, h);
      if (snowEnabled && !prefersReduced()) {
        const isLight = document.documentElement.dataset.theme === 'silk';
        for (const f of flakes) {
          f.y += f.vy;
          f.x += f.vx + Math.sin(t * 0.0007 + f.phase) * 0.2;
          if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
          if (f.x > w + 10) f.x = -10;
          if (f.x < -10) f.x = w + 10;

          const twinkle = 0.72 + Math.sin(t * 0.002 + f.phase) * 0.28;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          if (f.gold) {
            ctx.fillStyle = isLight
              ? `rgba(196, 134, 72, ${(f.alpha * twinkle * 0.7).toFixed(3)})`
              : `rgba(242, 200, 140, ${(f.alpha * twinkle).toFixed(3)})`;
          } else {
            ctx.fillStyle = isLight
              ? `rgba(186, 118, 128, ${(f.alpha * twinkle * 0.42).toFixed(3)})`
              : `rgba(255, 246, 240, ${(f.alpha * twinkle * 0.85).toFixed(3)})`;
          }
          ctx.fill();
        }
      }
      ambientRaf = requestAnimationFrame(tick);
    }

    if (ambientRaf) cancelAnimationFrame(ambientRaf);
    ambientRaf = requestAnimationFrame(tick);
  }

  function setSnowEnabled(flag) {
    snowEnabled = !!flag;
  }

  /* ---------------------------------------------------------
     2. Celebration Confetti / Hearts / Sparkles Burst
     --------------------------------------------------------- */
  let fxCanvas = null;
  let fxCtx = null;
  const particles = [];
  let fxRaf = null;

  function initFx(canvas) {
    fxCanvas = canvas;
    fxCtx = canvas.getContext('2d');
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
  }

  function burst(x = window.innerWidth / 2, y = window.innerHeight / 2, palette) {
    if (!fxCtx || prefersReduced()) return;
    const colors = palette || ['#f5d09b', '#e68aa2', '#fff4e6', '#d9a466', '#9cd4f5'];
    const count = 88;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3.2 + Math.random() * 10.5;
      const shape = Math.random() < 0.24 ? 'heart' : Math.random() < 0.55 ? 'petal' : 'spark';
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (2.8 + Math.random() * 2.5),
        g: 0.19 + Math.random() * 0.08,
        size: shape === 'spark' ? 3 + Math.random() * 3.5 : 6 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        life: 1,
        decay: 0.0085 + Math.random() * 0.011,
        color: colors[i % colors.length],
        shape
      });
    }
    if (!fxRaf) fxRaf = requestAnimationFrame(stepFx);
  }

  function drawHeart(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.65, -s * 0.2, -s * 0.55, -s * 0.8, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.55, -s * 0.8, s * 0.65, -s * 0.2, 0, s * 0.35);
    ctx.fill();
  }

  function stepFx() {
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += p.g;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;
      if (p.shape === 'heart') {
        drawHeart(fxCtx, p.size);
      } else if (p.shape === 'petal') {
        fxCtx.fillRect(-p.size * 0.55, -p.size * 0.25, p.size * 1.1, p.size * 0.5);
      } else {
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }
    if (particles.length > 0) {
      fxRaf = requestAnimationFrame(stepFx);
    } else {
      fxRaf = null;
    }
  }

  /* ---------------------------------------------------------
     3. Telegram-like Sparkling Spoiler Canvas Animator
     --------------------------------------------------------- */
  function attachSpoilerShimmer(canvas) {
    const ctx = canvas.getContext('2d');
    let dots = [];
    let raf = null;
    let alive = true;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      canvas.width = Math.round(rect.width);
      canvas.height = Math.round(rect.height);
      const count = Math.min(260, Math.max(90, Math.round((rect.width * rect.height) / 900)));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
        r: Math.random() * 1.9 + 0.7,
        p: Math.random() * Math.PI * 2
      }));
    }

    function draw(t) {
      if (!alive || canvas.classList.contains('hidden')) {
        raf = requestAnimationFrame(draw);
        return;
      }
      if (!canvas.width) resize();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(20, 14, 26, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0) d.x = canvas.width;
        if (d.x > canvas.width) d.x = 0;
        if (d.y < 0) d.y = canvas.height;
        if (d.y > canvas.height) d.y = 0;
        const a = 0.28 + (Math.sin(t * 0.005 + d.p) + 1) * 0.34;
        ctx.fillStyle = `rgba(255, 250, 245, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    }

    resize();
    raf = requestAnimationFrame(draw);

    return {
      resize,
      stop() {
        alive = false;
        if (raf) cancelAnimationFrame(raf);
      }
    };
  }

  /* ---------------------------------------------------------
     4. Pointer 3D Tilt + Glare on Cards
     --------------------------------------------------------- */
  function attachTilt(el) {
    if (prefersReduced()) return;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--ry', `${((px - 0.5) * 9).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - py) * 9).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  }

  /* ---------------------------------------------------------
     5. Delicate Web Audio Chimes (no external audio files)
     --------------------------------------------------------- */
  let soundEnabled = true;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, delay = 0, duration = 0.45, vol = 0.055, type = 'sine') {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function playUnwrap() {
    playTone(523.25, 0.0, 0.65, 0.06, 'triangle');
    playTone(659.25, 0.09, 0.72, 0.055, 'sine');
    playTone(783.99, 0.18, 0.85, 0.05, 'sine');
    playTone(1046.5, 0.28, 1.05, 0.045, 'sine');
  }

  function playSendTg() {
    playTone(587.33, 0, 0.22, 0.04, 'sine');
    playTone(880, 0.08, 0.35, 0.045, 'triangle');
  }

  function playLocked() {
    playTone(220, 0, 0.16, 0.04, 'triangle');
    playTone(185, 0.07, 0.18, 0.035, 'triangle');
  }

  return {
    initAmbient,
    setSnowEnabled,
    initFx,
    burst,
    attachSpoilerShimmer,
    attachTilt,
    setSoundEnabled(flag) { soundEnabled = !!flag; },
    playUnwrap,
    playSendTg,
    playLocked
  };
})();
