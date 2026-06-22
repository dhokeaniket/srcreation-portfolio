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
  let cursorFramePending = false;

  function updateCursor() {
    cursorFramePending = false;
    dot.style.left = mouseX + 'px';
    dot.style.top  = mouseY + 'px';
    const glow = document.getElementById('goldGlow');
    if (glow) { glow.style.left = mouseX + 'px'; glow.style.top = mouseY + 'px'; }
    if (!visible) {
      visible = true;
      dot.classList.add('active');
      ring.classList.add('active');
    }
  }

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (cursorFramePending) return;
    cursorFramePending = true;
    requestAnimationFrame(updateCursor);
  });

  document.addEventListener('mouseenter', () => {
    if (visible) { dot.classList.add('active'); ring.classList.add('active'); }
  });

  // Hide when mouse exits window
  document.addEventListener('mouseleave', () => {
    dot.classList.remove('active');
    ring.classList.remove('active');
  });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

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

})();
