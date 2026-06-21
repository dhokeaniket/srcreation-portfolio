// ===== CUSTOM CURSOR (shared for all pages) =====
(function() {
  // Disable on touch/mobile
  if (window.matchMedia('(max-width: 768px)').matches) return;

  const dot  = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  if (!dot || !ring) return;

  let mouseX = -300, mouseY = -300;
  let ringX  = -300, ringY  = -300;
  let visible = false;

  // Dot follows instantly
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top  = mouseY + 'px';
    // Gold glow (only on main page)
    const glow = document.getElementById('goldGlow');
    if (glow) { glow.style.left = mouseX + 'px'; glow.style.top = mouseY + 'px'; }
    // Show on first move
    if (!visible) {
      visible = true;
      dot.classList.add('active');
      ring.classList.add('active');
    }
  });

  // Hide when mouse exits window
  document.addEventListener('mouseleave', () => {
    dot.classList.remove('active');
    ring.classList.remove('active');
  });
  document.addEventListener('mouseenter', () => {
    if (visible) { dot.classList.add('active'); ring.classList.add('active'); }
  });

  // Ring lags behind smoothly
  function tick() {
    ringX += (mouseX - ringX) * 0.13;
    ringY += (mouseY - ringY) * 0.13;
    ring.style.left = ringX + 'px';
    ring.style.top  = ringY + 'px';
    requestAnimationFrame(tick);
  }
  tick();

  // Grow cursor on hover over interactive elements
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest('a, button, input, textarea, select, label, .gallery-item, .filter-btn, .service-card, .admin-gallery-item, .admin-list-item, .nav-item, .upload-tab, .file-drop-zone, .back-top, .whatsapp-float')) {
      dot.classList.add('hovered');
      ring.classList.add('hovered');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('a, button, input, textarea, select, label, .gallery-item, .filter-btn, .service-card, .admin-gallery-item, .admin-list-item, .nav-item, .upload-tab, .file-drop-zone, .back-top, .whatsapp-float')) {
      dot.classList.remove('hovered');
      ring.classList.remove('hovered');
    }
  });

  // Gold ripple on every click
  document.addEventListener('click', (e) => {
    const r = document.createElement('div');
    r.className = 'ripple';
    r.style.cssText = `width:72px;height:72px;left:${e.clientX}px;top:${e.clientY}px;`;
    document.body.appendChild(r);
    setTimeout(() => r.remove(), 650);
  });
})();
