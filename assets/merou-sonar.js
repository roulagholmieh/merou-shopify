/* merou-sonar.js — Optimized Mobile Submarine
 * High-performance draggable and flickable sub with fluid physics.
 */
(() => {
  const container = document.querySelector('[data-merou-sonar]');
  if (!container) return;

  const hasFine = window.matchMedia('(pointer: fine)').matches;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!hasTouch || hasFine) return;

  const BRAND_BLACK = '#080810';
  const CHROME_LIGHT = '#8B6FE8';
  const CHROME_MID = '#4A2FB0';
  const CHROME_DARK = '#1A0A4F';
  const CHROME_HIGHLIGHT = '#C4A8FF';

  const canvas = document.createElement('canvas');
  canvas.className = 'merou-sonar__sub';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0;
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const r = container.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // --- Physics Variables ---
  let subX = W * 0.5, subY = H * 0.35;
  let targetX = subX, targetY = subY;
  let vx = 0, vy = 0;
  let drag = false;
  let lastTouchX = 0, lastTouchY = 0, lastTouchTime = 0;
  let propAngle = 0, breathPhase = 0;
  let pSubX = subX, pSubY = subY;

  function drawChromeSub(s, propAng) {
    const grad = ctx.createLinearGradient(-22*s, -18*s, -22*s, 18*s);
    grad.addColorStop(0,   '#B090E8'); // pale violet rim
    grad.addColorStop(0.2, '#8B6FE8'); // soft violet
    grad.addColorStop(0.5, '#4A2FB0'); // true indigo
    grad.addColorStop(0.8, '#1A0A4F'); // deep space
    grad.addColorStop(1,   '#1A0A60'); // deep indigo (not black)

    const shaftW = 1.6*s, hubX = 27*s, hubR = 2.8*s;
    const bladeLen = 6*s, bladeW = 1.6*s;

    // Propeller Shaft
    ctx.fillStyle = CHROME_DARK;
    ctx.beginPath(); ctx.roundRect(16*s, -shaftW/2, hubX-16*s, shaftW, shaftW/2); ctx.fill();

    // Blades
    for (let i = 0; i < 3; i++) {
      const a = propAng + (i * Math.PI * 2 / 3);
      ctx.save(); ctx.translate(hubX, 0); ctx.rotate(a);
      const bg = ctx.createLinearGradient(-bladeW, -bladeLen*0.55, bladeW, bladeLen*0.55);
      bg.addColorStop(0, CHROME_MID);
      bg.addColorStop(0.6, CHROME_DARK);
      bg.addColorStop(1, BRAND_BLACK);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, -bladeLen*0.55, bladeW, bladeLen, 0, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    }

    // Hub
    ctx.fillStyle = CHROME_MID;
    ctx.beginPath(); ctx.arc(hubX, 0, hubR, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = BRAND_BLACK;
    ctx.beginPath(); ctx.arc(hubX, 0, hubR*0.35, 0, Math.PI*2); ctx.fill();

    // Body
    ctx.fillStyle = grad; ctx.beginPath();
    ctx.moveTo(18*s, 0);
    ctx.bezierCurveTo(18*s,-12*s, 6*s,-18*s, -6*s,-18*s);
    ctx.bezierCurveTo(-16*s,-18*s, -22*s,-10*s, -22*s, 0);
    ctx.bezierCurveTo(-22*s,10*s, -16*s,18*s, -6*s,18*s);
    ctx.bezierCurveTo(6*s,18*s, 18*s,12*s, 18*s, 0);
    ctx.closePath(); ctx.fill();

    // Eye/Porthole
    const ex = -9*s, ey = -4*s, er = 5*s;
    ctx.fillStyle = BRAND_BLACK;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = CHROME_MID;
    ctx.beginPath(); ctx.arc(ex, ey, er * 0.5, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = CHROME_MID; ctx.lineWidth = 0.8*s;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI*2); ctx.stroke();
  }

  // --- Input Handling ---
  function onStart(e) {
    const rect = container.getBoundingClientRect();
    const tx = e.touches[0].clientX - rect.left;
    const ty = e.touches[0].clientY - rect.top;

    // Detect if touch is near the sub (hit radius 70 for easier mobile grab)
    if (Math.sqrt((tx - subX)**2 + (ty - subY)**2) < 70) {
      drag = true;
      vx = 0; vy = 0;
      targetX = tx; targetY = ty;
      lastTouchX = tx; lastTouchY = ty;
      lastTouchTime = performance.now();
      if (e.cancelable) e.preventDefault();
    }
  }

  function onMove(e) {
    if (!drag) return;
    const rect = container.getBoundingClientRect();
    const tx = e.touches[0].clientX - rect.left;
    const ty = e.touches[0].clientY - rect.top;
    const now = performance.now();
    const dt = now - lastTouchTime;

    if (dt > 0) {
      // Velocity = Distance / Time. Multiply by ~16ms to normalize for 60fps physics
      vx = (tx - lastTouchX) / dt * 16.6;
      vy = (ty - lastTouchY) / dt * 16.6;
    }

    targetX = tx;
    targetY = ty;
    lastTouchX = tx;
    lastTouchY = ty;
    lastTouchTime = now;
    if (e.cancelable) e.preventDefault();
  }

  function onEnd() {
    drag = false;
    // Add a small multiplier for a more energetic "flick"
    vx *= 1.15;
    vy *= 1.15;
  }

  container.addEventListener('touchstart', onStart, { passive: false });
  container.addEventListener('touchmove', onMove, { passive: false });
  container.addEventListener('touchend', onEnd);

  // --- Main Loop ---
  function animate() {
    requestAnimationFrame(animate);

    if (drag) {
      // Smoothly track to finger using Lerp (gives it mass)
      subX += (targetX - subX) * 0.45;
      subY += (targetY - subY) * 0.45;
    } else {
      // Physics: Movement + Friction (0.97 feels like water)
      subX += vx; subY += vy;
      vx *= 0.97; vy *= 0.97;

      // Idle drift when velocity is low
      if (Math.abs(vx) < 0.2 && Math.abs(vy) < 0.2) {
        breathPhase += 0.02;
        vx += Math.sin(breathPhase * 0.7) * 0.008;
        vy += Math.cos(breathPhase) * 0.006;
      }

      // Boundaries with energy loss (bounce)
      const m = 35;
      if (subX < m) { subX = m; vx = Math.abs(vx) * 0.6; }
      if (subX > W - m) { subX = W - m; vx = -Math.abs(vx) * 0.6; }
      if (subY < m) { subY = m; vy = Math.abs(vy) * 0.6; }
      if (subY > H - m) { subY = H - m; vy = -Math.abs(vy) * 0.6; }
    }

    // Propeller Speed: base speed + movement speed
    const dx = subX - pSubX;
    const dy = subY - pSubY;
    const currentSpd = Math.sqrt(dx*dx + dy*dy);
    propAngle += currentSpd * 0.15 + 0.02;
    pSubX = subX; pSubY = subY;
    window.__merouSonar = { subX, subY }; // consumed by merou-torch.js

    // Render
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(subX, subY);
    drawChromeSub(0.65, propAngle);
    ctx.restore();
  }

  requestAnimationFrame(animate);
})();