/* =============================================================
   merou-torch.js — Torch reveal + cycling phrase tagline

   Phrases cycle on cursor movement (every DISTANCE_PER_PHRASE px).
   Fades between lines smoothly.
   ============================================================= */

(() => {

  // ============================================================
  //  TUNE THESE
  // ============================================================
  const TORCH_RADIUS_DESKTOP = 160;
  const TORCH_RADIUS_MOBILE  = 130;
  const TORCH_EDGE   = 0.45;
  const DARK_ALPHA   = 0.97;
  const DARK_HEIGHT  = 0.60;
  const BG_R = 18; const BG_G = 18; const BG_B = 18;

  const FONT_SIZE_DESKTOP = '14px';
  const FONT_SIZE_MOBILE  = '14px';

  const FADE_DURATION_MS    = 1000;   // ms to fade between phrases
  const DISTANCE_PER_PHRASE_DESKTOP = 2500; // px of cursor travel to trigger next phrase
  const DISTANCE_PER_PHRASE_MOBILE  = 1200;   // px of sonar travel to trigger next phrase

const PHRASES = [
  'We move with intent. We notice everything.',
  'Sea air. Long walks. Good light.',
  'Good food. Big Fish. Better conversations.',
  'Cats welcome. Curiosity, even more so.',
  'Kindness first. Craft follows.',
  'We question the brief — then the world around it.',
  'Sound on. Distractions off.',
  'Timing. Touch. Placement.',
  'Clay underfoot. Consistency.',
  'We build with soul — and with tools that learn.',
];
  // ============================================================

  function init() {
    const hero = document.querySelector('[data-merou-sonar]');
    if (!hero) return;

    const hasFine  = window.matchMedia('(pointer: fine)').matches;
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isMobile = hasTouch && !hasFine;
    const TORCH_RADIUS = isMobile ? TORCH_RADIUS_MOBILE : TORCH_RADIUS_DESKTOP;
    const DISTANCE_PER_PHRASE = isMobile ? DISTANCE_PER_PHRASE_MOBILE : DISTANCE_PER_PHRASE_DESKTOP;

    // ── Phrase display ─────────────────────────────────
    const wrapper = document.createElement('div');
    wrapper.style.cssText = [
      'position:absolute',
      'top:0',
      'left:0',
      'right:0',
      'height:' + (DARK_HEIGHT * 100) + '%',
      'display:flex',
      isMobile ? 'align-items:flex-start' : 'align-items:center',
      isMobile ? 'padding-top:75%' : '',
      'justify-content:center',
      'pointer-events:none',
      'user-select:none',
      'z-index:1',
    ].join(';');
    hero.appendChild(wrapper);

    // Two overlapping spans for crossfade
    const makeSpan = () => {
      const s = document.createElement('p');
      s.style.cssText = [
        isMobile ? 'width:100%' : 'width:33.333%',
        isMobile ? 'padding:0 20px' : 'padding:0 40px',
        'box-sizing:border-box',
        'text-align:center',
        'font-family:inherit',
        'font-size:' + (isMobile ? FONT_SIZE_MOBILE : FONT_SIZE_DESKTOP),
        'line-height:1.5',
        'color:var(--color-foreground,#F6F7F2)',
        'margin:0',
        'position:absolute',
        'transition:opacity ' + FADE_DURATION_MS + 'ms ease',
        'opacity:0',
      ].join(';');
      return s;
    };

    const spanA = makeSpan();
    const spanB = makeSpan();
    wrapper.appendChild(spanA);
    wrapper.appendChild(spanB);

    // Make wrapper relative so absolute children stack
    wrapper.style.position = 'absolute';

    let currentIndex = 0;
    let activeSpan   = spanA;
    let inactiveSpan = spanB;
    let isFirstShow  = true;

    function showPhrase(index) {
      const text = PHRASES[index % PHRASES.length];
      inactiveSpan.textContent = text;
      inactiveSpan.style.opacity = '0';

      // Force reflow
      void inactiveSpan.offsetHeight;

      // Fade in new, fade out old
      inactiveSpan.style.opacity = '0.75';
      if (!isFirstShow) activeSpan.style.opacity = '0';
      isFirstShow = false;

      // Swap
      const tmp  = activeSpan;
      activeSpan   = inactiveSpan;
      inactiveSpan = tmp;
    }

    // Show first phrase immediately
    showPhrase(0);

    // ── Darkness canvas ────────────────────────────────
    const darkCanvas = document.createElement('canvas');
    darkCanvas.style.cssText = [
      'position:absolute',
      'top:0',
      'left:0',
      'pointer-events:none',
      'z-index:4',
    ].join(';');
    hero.appendChild(darkCanvas);
    const dCtx = darkCanvas.getContext('2d');
    let dW = 0, dH = 0;

    function resizeTorch() {
      const dpr = window.devicePixelRatio || 1;
      const r   = hero.getBoundingClientRect();
      dW = r.width;
      dH = r.height * DARK_HEIGHT;
      darkCanvas.width        = Math.round(dW * dpr);
      darkCanvas.height       = Math.round(dH * dpr);
      darkCanvas.style.width  = dW + 'px';
      darkCanvas.style.height = dH + 'px';
      dCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawTorch(-9999, -9999);
    }

    function drawTorch(lx, ly) {
      dCtx.clearRect(0, 0, dW, dH);
      dCtx.fillStyle = `rgba(${BG_R},${BG_G},${BG_B},${DARK_ALPHA})`;
      dCtx.fillRect(0, 0, dW, dH);
      dCtx.save();
      dCtx.globalCompositeOperation = 'destination-out';
      const g = dCtx.createRadialGradient(lx, ly, 0, lx, ly, TORCH_RADIUS);
      g.addColorStop(0,              `rgba(0,0,0,${DARK_ALPHA})`);
      g.addColorStop(1 - TORCH_EDGE, `rgba(0,0,0,${DARK_ALPHA})`);
      g.addColorStop(1,               'rgba(0,0,0,0)');
      dCtx.fillStyle = g;
      dCtx.beginPath();
      dCtx.arc(lx, ly, TORCH_RADIUS, 0, Math.PI * 2);
      dCtx.fill();
      dCtx.restore();
    }

    requestAnimationFrame(resizeTorch);
    window.addEventListener('resize', resizeTorch);

    // ── Movement tracking ──────────────────────────────
    let distanceAccum = 0;
    let lastX = null, lastY = null;

    function trackMovement(lx, ly) {
      if (lastX !== null) {
        const dx = lx - lastX;
        const dy = ly - lastY;
        distanceAccum += Math.sqrt(dx * dx + dy * dy);

        if (distanceAccum >= DISTANCE_PER_PHRASE) {
          distanceAccum = 0;
          currentIndex++;
          showPhrase(currentIndex);
        }
      }
      lastX = lx;
      lastY = ly;
    }

    // ── Animation loops ────────────────────────────────
    if (!isMobile) {
      (function tick() {
        requestAnimationFrame(tick);
        const pos = window.__merouCursor;
        if (!pos || pos.subX < -900) return;
        const rect = hero.getBoundingClientRect();
        const lx = pos.subX - rect.left;
        const ly = pos.subY - rect.top;
        drawTorch(lx, ly);
        trackMovement(lx, ly);
      })();
    } else {
      (function tick() {
        requestAnimationFrame(tick);
        const pos = window.__merouSonar;
        if (!pos) return;
        drawTorch(pos.subX, pos.subY);
        trackMovement(pos.subX, pos.subY);
      })();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
