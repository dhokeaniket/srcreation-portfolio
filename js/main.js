// ===== PAGE TRANSITION =====
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hide');
    document.querySelector('.hero-bg').classList.add('zoomed');
  }, 1400);
});

// ===== CUSTOM CURSOR =====
// Handled by js/cursor.js

// ===== CLICK RIPPLE =====
document.addEventListener('click', (e) => {
  const ripple = document.createElement('div');
  ripple.className = 'ripple';
  const size = 80;
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX}px;top:${e.clientY}px;`;
  document.body.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);
});

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
  document.getElementById('backTop').classList.toggle('visible', window.scrollY > 400);
});

// ===== HAMBURGER =====
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
hamburger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileMenu.classList.remove('open')));

// ===== BACK TO TOP =====
document.getElementById('backTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ===== FOOTER YEAR =====
document.getElementById('footerYear').textContent = new Date().getFullYear();

// ===== PARTICLES =====
function initParticles() {
  const canvas = document.getElementById('particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = Array.from({ length: 55 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3,
    dx: (Math.random() - 0.5) * 0.4,
    dy: (Math.random() - 0.5) * 0.4,
    o: Math.random() * 0.5 + 0.1,
  }));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201,168,76,${p.o})`;
      ctx.fill();
      p.x += p.dx; p.y += p.dy;
      if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
    });
    requestAnimationFrame(draw);
  }
  draw();
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}
initParticles();

// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      // trigger underline on section headers
      if (entry.target.classList.contains('section-header')) {
        entry.target.classList.add('visible');
      }
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal, .section-header').forEach(el => revealObserver.observe(el));

// ===== COUNTER ANIMATION =====
const counters = document.querySelectorAll('.stat-num');
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = +el.dataset.target;
      let count = 0;
      const step = target / 70;
      const timer = setInterval(() => {
        count += step;
        if (count >= target) { el.textContent = target; clearInterval(timer); }
        else { el.textContent = Math.floor(count); }
      }, 20);
      counterObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });
counters.forEach(c => counterObserver.observe(c));

// ===== GALLERY =====
let galleryItems = [];
let currentLightboxIndex = 0;

async function loadGallery() {
  const grid = document.getElementById('galleryGrid');
  try {
    const { data, error } = await sb.from('gallery').select('*').order('created_at', { ascending: false });
    if (error || !data || data.length === 0) { renderDefaultGallery(grid); return; }
    galleryItems = data;
    renderGallery(data, grid);
  } catch(e) { renderDefaultGallery(grid); }
}

function renderDefaultGallery(grid) {
  galleryItems = [
    { id:1, title:'Golden Hour', category:'landscape', media_url:'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80', media_type:'image' },
    { id:2, title:'Portrait Study', category:'portrait', media_url:'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&q=80', media_type:'image' },
    { id:3, title:'Love Story', category:'couple', media_url:'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80', media_type:'image' },
    { id:4, title:'Urban Silhouette', category:'portrait', media_url:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&q=80', media_type:'image' },
    { id:5, title:'Misty Mountains', category:'landscape', media_url:'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80', media_type:'image' },
    { id:6, title:'Wedding Bliss', category:'couple', media_url:'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80', media_type:'image' },
    { id:7, title:'City Lights', category:'event', media_url:'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80', media_type:'image' },
    { id:8, title:'Studio Art', category:'portrait', media_url:'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=800&q=80', media_type:'image' },
    { id:9, title:'Ocean Breeze', category:'landscape', media_url:'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=800&q=80', media_type:'image' },
  ];
  renderGallery(galleryItems, grid);
}

function renderGallery(items, grid) {
  if (!items.length) { grid.innerHTML = '<div class="gallery-loading">No items found.</div>'; return; }
  grid.innerHTML = items.map((item, i) => `
    <div class="gallery-item reveal reveal-delay-${(i % 3) + 1}" data-category="${item.category}" data-index="${i}" onclick="openLightbox(${i})">
      ${item.media_type === 'video'
        ? `<video src="${item.media_url}" muted loop></video><div class="video-badge"><i class="fa fa-play"></i></div>`
        : `<img src="${item.media_url}" alt="${item.title}" loading="lazy"/>`}
      <div class="overlay">
        <div class="overlay-content"><span>${item.category}</span><h4>${item.title}</h4></div>
      </div>
    </div>
  `).join('');
  // re-observe new items
  document.querySelectorAll('.gallery-item.reveal').forEach(el => revealObserver.observe(el));
}

// ===== GALLERY FILTER =====
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    const filtered = filter === 'all' ? galleryItems : galleryItems.filter(i => i.category === filter);
    renderGallery(filtered, document.getElementById('galleryGrid'));
  });
});

// ===== LIGHTBOX =====
function openLightbox(index) {
  currentLightboxIndex = index;
  updateLightbox();
  document.getElementById('lightbox').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  document.getElementById('lightbox').classList.remove('open');
  document.body.style.overflow = '';
}
function updateLightbox() {
  const item = galleryItems[currentLightboxIndex];
  const media = document.getElementById('lightboxMedia');
  media.innerHTML = item.media_type === 'video'
    ? `<video src="${item.media_url}" controls autoplay style="max-width:85vw;max-height:80vh;"></video>`
    : `<img src="${item.media_url}" alt="${item.title}" style="max-width:85vw;max-height:80vh;object-fit:contain;"/>`;
  document.getElementById('lightboxTitle').textContent = item.title;
  document.getElementById('lightboxCategory').textContent = item.category;
}
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
document.getElementById('lightboxOverlay').addEventListener('click', closeLightbox);
document.getElementById('lightboxPrev').addEventListener('click', () => { currentLightboxIndex = (currentLightboxIndex - 1 + galleryItems.length) % galleryItems.length; updateLightbox(); });
document.getElementById('lightboxNext').addEventListener('click', () => { currentLightboxIndex = (currentLightboxIndex + 1) % galleryItems.length; updateLightbox(); });
document.addEventListener('keydown', (e) => {
  if (!document.getElementById('lightbox').classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') { currentLightboxIndex = (currentLightboxIndex - 1 + galleryItems.length) % galleryItems.length; updateLightbox(); }
  if (e.key === 'ArrowRight') { currentLightboxIndex = (currentLightboxIndex + 1) % galleryItems.length; updateLightbox(); }
});

// ===== SERVICES =====
async function loadServices() {
  const grid = document.getElementById('servicesGrid');
  const defaults = [
    { icon: 'fa-camera', title: 'Portrait Photography', description: 'Professional portrait sessions with cinematic lighting and natural poses that tell your unique story.', price: 'Starting ₹5,000' },
    { icon: 'fa-mountain', title: 'Landscape Photography', description: "Breathtaking landscape captures that frame nature's beauty in its most majestic form.", price: 'Starting ₹8,000' },
    { icon: 'fa-heart', title: 'Couple Photography', description: 'Romantic couple sessions and pre-wedding shoots filled with genuine emotion and love.', price: 'Starting ₹10,000' },
    { icon: 'fa-calendar-star', title: 'Event Photography', description: 'Complete event coverage — from corporate events to private parties and cultural celebrations.', price: 'Starting ₹15,000' },
    { icon: 'fa-film', title: 'Cinematic Videography', description: 'Cinematic video production with professional color grading, music, and storytelling.', price: 'Starting ₹20,000' },
    { icon: 'fa-photo-film', title: 'Wedding Package', description: 'Full wedding coverage with photo + video combo package. Memories that last forever.', price: 'Starting ₹35,000' },
  ];
  try {
    const { data, error } = await sb.from('services').select('*').order('sort_order');
    const services = (data && !error && data.length) ? data : defaults;
    renderServices(services, grid);
  } catch(e) { renderServices(defaults, grid); }
}

function renderServices(services, grid) {
  grid.innerHTML = services.map((s, i) => `
    <div class="service-card reveal reveal-delay-${(i % 3) + 1}">
      <div class="service-icon"><i class="fa-solid ${s.icon || 'fa-camera'}"></i></div>
      <h3>${s.title}</h3>
      <p>${s.description}</p>
      <div class="service-price">${s.price || ''}</div>
    </div>
  `).join('');
  document.querySelectorAll('.service-card.reveal').forEach(el => revealObserver.observe(el));
}

// ===== ABOUT / SETTINGS =====
async function loadSettings() {
  try {
    const { data, error } = await sb.from('settings').select('*');
    if (error || !data) return;
    const map = {};
    data.forEach(row => map[row.key] = row.value);
    if (map.about_title) document.getElementById('aboutTitle').textContent = map.about_title;
    if (map.about_bio) document.getElementById('aboutBio').textContent = map.about_bio;
    if (map.about_photo) document.getElementById('aboutPhoto').src = map.about_photo;
    if (map.email) document.getElementById('contactEmail').textContent = map.email;
    if (map.phone) document.getElementById('contactPhone').textContent = map.phone;
    if (map.location) document.getElementById('contactLocation').textContent = map.location;
    if (map.instagram) document.getElementById('socialInsta').href = 'https://www.instagram.com/' + map.instagram.replace('@','');
    if (map.youtube) document.getElementById('socialYt').href = map.youtube;
    if (map.facebook) document.getElementById('socialFb').href = map.facebook;
  } catch(e) {}
}

// ===== TESTIMONIALS =====
async function loadTestimonials() {
  const track = document.getElementById('testimonialsTrack');
  const defaults = [
    { name: 'Priya Sharma', role: 'Bride', message: 'SR Creation captured our wedding day perfectly. Every emotion, every moment frozen in time. Absolutely stunning work!', stars: 5, avatar_url: 'https://i.pravatar.cc/100?img=1' },
    { name: 'Rahul Verma', role: 'Corporate Client', message: 'Professional, creative, and delivered beyond expectations. Our event photos were absolutely brilliant!', stars: 5, avatar_url: 'https://i.pravatar.cc/100?img=3' },
    { name: 'Sneha Patel', role: 'Model', message: 'My portfolio shoot was incredible. The lighting, direction, and final edits were world-class quality.', stars: 5, avatar_url: 'https://i.pravatar.cc/100?img=5' },
    { name: 'Arjun Mehta', role: 'Couple Shoot', message: "The pre-wedding shoot exceeded every expectation. The photos are pure magic — we still can't believe they're us!", stars: 5, avatar_url: 'https://i.pravatar.cc/100?img=7' },
  ];
  try {
    const { data, error } = await sb.from('testimonials').select('*');
    const items = (data && !error && data.length) ? data : defaults;
    track.innerHTML = items.map(t => `
      <div class="testimonial-card">
        <div class="testimonial-stars">${'★'.repeat(t.stars || 5)}</div>
        <p>"${t.message}"</p>
        <div class="testimonial-author">
          <img src="${t.avatar_url || 'https://i.pravatar.cc/100'}" alt="${t.name}" class="testimonial-avatar"/>
          <div><div class="testimonial-name">${t.name}</div><div class="testimonial-role">${t.role}</div></div>
        </div>
      </div>
    `).join('');
  } catch(e) {
    track.innerHTML = defaults.map(t => `
      <div class="testimonial-card">
        <div class="testimonial-stars">${'★'.repeat(t.stars)}</div>
        <p>"${t.message}"</p>
        <div class="testimonial-author">
          <img src="${t.avatar_url}" alt="${t.name}" class="testimonial-avatar"/>
          <div><div class="testimonial-name">${t.name}</div><div class="testimonial-role">${t.role}</div></div>
        </div>
      </div>
    `).join('');
  }
}

// ===== CONTACT FORM =====
document.getElementById('contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  const msg = document.getElementById('formMsg');
  btn.disabled = true;
  btn.textContent = 'Sending...';
  const payload = {
    name: document.getElementById('cfName').value,
    email: document.getElementById('cfEmail').value,
    subject: document.getElementById('cfSubject').value,
    service: document.getElementById('cfService').value,
    message: document.getElementById('cfMessage').value,
  };
  try {
    const { error } = await sb.from('contacts').insert([payload]);
    if (error) throw error;
    msg.textContent = "✓ Message sent! I'll get back to you soon.";
    msg.className = 'form-msg success';
    e.target.reset();
  } catch(err) {
    msg.textContent = '✗ Failed to send. Please try emailing directly.';
    msg.className = 'form-msg error';
  }
  btn.disabled = false;
  btn.innerHTML = 'Send Message <i class="fa fa-paper-plane"></i>';
  setTimeout(() => msg.textContent = '', 5000);
});

// ===== INIT =====
loadGallery();
loadServices();
loadSettings();
loadTestimonials();
