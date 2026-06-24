// ===== PAGE TRANSITION =====
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hide');
    document.querySelector('.hero-bg').classList.add('zoomed');
  }, 1400);
});

// ===== CUSTOM CURSOR =====
// Handled by js/cursor.js

// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
  document.getElementById('backTop').classList.toggle('visible', window.scrollY > 400);
});

// Global handler for internal section links (including navbar links)
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (href && href.startsWith('#')) {
      const targetId = href.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.classList.remove('hidden-section');
      }
    }
  });
});

// ===== THREE-DOT OVERLAY MENU =====
const threeDotBtn = document.getElementById('threeDotBtn');
const menuOverlay = document.getElementById('menuOverlay');
const menuCloseBtn = document.getElementById('menuCloseBtn');
const menuOverlayBg = document.getElementById('menuOverlayBg');

if (threeDotBtn && menuOverlay) { // added ESC key handler for overlay
  const openMenu = () => {
    menuOverlay.classList.add('open');
    threeDotBtn.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    menuOverlay.classList.remove('open');
    threeDotBtn.classList.remove('open');
    document.body.style.overflow = '';
  };

  threeDotBtn.addEventListener('click', () => {
    if (menuOverlay.classList.contains('open')) closeMenu();
    else openMenu();
  });
  if (menuCloseBtn) menuCloseBtn.addEventListener('click', closeMenu);
  if (menuOverlayBg) menuOverlayBg.addEventListener('click', closeMenu);

  // ESC key to close overlay
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOverlay.classList.contains('open')) {
      closeMenu();
    }
  });

  // Ensure overlay links also close menu when clicked
  menuOverlay.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => closeMenu());
  });
 // added ESC key handler for overlay
  const openMenu = () => {
    menuOverlay.classList.add('open');
    threeDotBtn.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    menuOverlay.classList.remove('open');
    threeDotBtn.classList.remove('open');
    document.body.style.overflow = '';
  };

  threeDotBtn.addEventListener('click', () => {
    if (menuOverlay.classList.contains('open')) closeMenu();
    else openMenu();
  });
  if (menuCloseBtn) menuCloseBtn.addEventListener('click', closeMenu);
  if (menuOverlayBg) menuOverlayBg.addEventListener('click', closeMenu);

  menuOverlay.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', (e) => {
      // Close the overlay menu
      closeMenu();
      // Reveal the target section indicated by the link's href
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const targetId = href.slice(1);
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.classList.remove('hidden-section');
        }
      }
    });
  });
}

// ===== BACK TO TOP =====
document.getElementById('backTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ===== FOOTER YEAR =====
document.getElementById('footerYear').textContent = new Date().getFullYear();

// ===== PARTICLES =====
function initParticles() {
  const canvas = document.getElementById('particles');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const particles = Array.from({ length: 18 }, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3,
    dx: (Math.random() - 0.5) * 0.18, dy: (Math.random() - 0.5) * 0.18,
    o: Math.random() * 0.5 + 0.1,
  }));
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201,168,76,${p.o})`; ctx.fill();
      p.x += p.dx; p.y += p.dy;
      if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
    });
    requestAnimationFrame(draw);
  }
  draw();
  window.addEventListener('resize', () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; });
}
initParticles();

// ===== SCROLL REVEAL =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('visible'); });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal, .section-header').forEach(el => revealObserver.observe(el));

// ===== COUNTER ANIMATION =====
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target, target = +el.dataset.target;
    let count = 0, step = target / 70;
    const t = setInterval(() => {
      count += step;
      if (count >= target) { el.textContent = target; clearInterval(t); }
      else el.textContent = Math.floor(count);
    }, 20);
    counterObserver.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-num').forEach(c => counterObserver.observe(c));

// ===== GALLERY — HORIZONTAL SLIDER =====
let galleryItems = [];
let currentLightboxIndex = 0;

async function loadGallery() {
  const slider = document.getElementById('gallerySlider');
  slider.innerHTML = '<div class="gallery-loading"><i class="fa fa-spinner fa-spin"></i> Loading...</div>';
  try {
    const { data, error } = await sb.from('gallery').select('*').order('created_at', { ascending: false });
    // filter to photos only — exclude anything marked as video by media_type OR category
    const photos = (data && !error && data.length)
      ? data.filter(i => i.media_type !== 'video' && i.category !== 'video')
      : [];
    if (photos.length === 0) { renderDefaultGallery(); return; }
    galleryItems = photos;
    renderSlider();
  } catch(e) { renderDefaultGallery(); }
}

function renderDefaultGallery() {
  galleryItems = [
    { id:1,  title:'Golden Hour',      category:'landscape', media_url:'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80', media_type:'image' },
    { id:2,  title:'Portrait Study',   category:'portrait',  media_url:'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&q=80', media_type:'image' },
    { id:3,  title:'Love Story',       category:'couple',    media_url:'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80', media_type:'image' },
    { id:4,  title:'Urban Silhouette', category:'portrait',  media_url:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&q=80', media_type:'image' },
    { id:5,  title:'Misty Mountains',  category:'landscape', media_url:'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80', media_type:'image' },
    { id:6,  title:'Wedding Bliss',    category:'couple',    media_url:'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80', media_type:'image' },
    { id:7,  title:'City Lights',      category:'event',     media_url:'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80', media_type:'image' },
    { id:8,  title:'Studio Art',       category:'portrait',  media_url:'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=800&q=80', media_type:'image' },
    { id:9,  title:'Ocean Breeze',     category:'landscape', media_url:'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=800&q=80', media_type:'image' },
    { id:10, title:'Candid Moment',    category:'event',     media_url:'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80', media_type:'image' },
    { id:11, title:'Romantic Walk',    category:'couple',    media_url:'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=800&q=80', media_type:'image' },
    { id:12, title:'Desert Light',     category:'landscape', media_url:'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=80', media_type:'image' },
  ];
  renderSlider();
}

function getDisplayDescription(item) {
  if (item.description) return item.description;
  const cat = item.category || 'portrait';
  const title = item.title || 'Portfolio Shoot';
  const prefix = cat.charAt(0).toUpperCase() + cat.slice(1);
  return `${prefix} shoot: "${title}", captured with artistic lighting and expert storytelling by SR Creation.`;
}

function renderSlider(list) {
  const slider = document.getElementById('gallerySlider');
  let items = list || galleryItems;
  if (!showAll && items.length > 8) items = items.slice(0, 8);
  if (!items.length) {
    slider.innerHTML = '<div class="gallery-loading">No photos found.</div>';
    return;
  }
  slider.innerHTML = items.map((item, i) => `
    <div class="gallery-item" data-index="${i}" onclick="openLightbox(${i}, event)">
      <img src="${item.media_url}" alt="${item.title}" loading="lazy"/>
      <div class="overlay">
        <div class="overlay-content">
          <span>${item.category}</span>
          <h4>${item.title}</h4>
          <p class="gallery-item-desc" style="font-size:0.72rem;color:#ddd;margin-top:0.4rem;line-height:1.4;max-height:4.2em;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;">${getDisplayDescription(item)}</p>
        </div>
      </div>
    </div>`).join('');

  slider.querySelectorAll('.gallery-item').forEach((el, i) => {
    setTimeout(() => el.classList.add('visible'), 80 + i * 60);
  });
}

// ===== FILTER =====
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    const filtered = f === 'all' ? galleryItems : galleryItems.filter(i => i.category === f);
    showAll = f === 'all'; // Show all items when 'All' filter selected
    renderSlider(filtered);
    document.getElementById('gallerySlider').scrollLeft = 0;
  });
});

// ===== SLIDER ARROWS =====
const slider = document.getElementById('gallerySlider');
const scrollAmt = 340;
document.getElementById('sliderPrev').addEventListener('click', () => {
  slider.scrollBy({ left: -scrollAmt, behavior: 'smooth' });
});
document.getElementById('sliderNext').addEventListener('click', () => {
  slider.scrollBy({ left: scrollAmt, behavior: 'smooth' });
});

// ===== DRAG TO SCROLL =====
let isDragging = false, startX = 0, scrollStart = 0;
slider.addEventListener('mousedown', (e) => {
  isDragging = true; startX = e.pageX; scrollStart = slider.scrollLeft;
  slider.style.userSelect = 'none';
});
slider.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const dx = e.pageX - startX;
  slider.scrollLeft = scrollStart - dx;
});
slider.addEventListener('mouseup',   () => { isDragging = false; slider.style.userSelect = ''; });
slider.addEventListener('mouseleave',() => { isDragging = false; slider.style.userSelect = ''; });

// ===== PHOTO LIGHTBOX =====
function openLightbox(index, e) {
  if (e) e.stopPropagation();
  currentLightboxIndex = index;
  setLightboxMedia();
  document.getElementById('lightbox').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  document.getElementById('lightbox').classList.remove('open');
  document.body.style.overflow = '';
}
function setLightboxMedia(direction) {
  const item = galleryItems[currentLightboxIndex];
  const mediaEl = document.getElementById('lightboxMedia');
  // remove old direction classes
  mediaEl.classList.remove('slide-left', 'slide-right');
  if (direction) {
    // force reflow so animation re-triggers
    void mediaEl.offsetWidth;
    mediaEl.classList.add(direction === 'next' ? 'slide-left' : 'slide-right');
  }
  mediaEl.innerHTML = `<img src="${item.media_url}" alt="${item.title}"/>`;
  document.getElementById('lightboxTitle').textContent = item.title;
  document.getElementById('lightboxCategory').textContent = item.category;

  let descEl = document.getElementById('lightboxDesc');
  if (!descEl) {
    descEl = document.createElement('p');
    descEl.id = 'lightboxDesc';
    descEl.style.cssText = 'font-size:0.85rem;color:#ccc;margin-top:0.5rem;line-height:1.5;max-width:600px;margin-left:auto;margin-right:auto;';
    document.querySelector('#lightbox .lightbox-info').appendChild(descEl);
  }
  descEl.textContent = getDisplayDescription(item);
}
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
document.getElementById('lightboxOverlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('lightboxOverlay') || e.target.classList.contains('lightbox-content')) closeLightbox();
});
document.getElementById('lightboxPrev').addEventListener('click', () => {
  currentLightboxIndex = (currentLightboxIndex - 1 + galleryItems.length) % galleryItems.length;
  setLightboxMedia('prev');
});
document.getElementById('lightboxNext').addEventListener('click', () => {
  currentLightboxIndex = (currentLightboxIndex + 1) % galleryItems.length;
  setLightboxMedia('next');
});
document.addEventListener('keydown', (e) => {
  if (!document.getElementById('lightbox').classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft')  { currentLightboxIndex = (currentLightboxIndex - 1 + galleryItems.length) % galleryItems.length; setLightboxMedia('prev'); }
  if (e.key === 'ArrowRight') { currentLightboxIndex = (currentLightboxIndex + 1) % galleryItems.length; setLightboxMedia('next'); }
});
// Touch swipe support for lightbox
let lbTouchStartX = 0;
document.getElementById('lightbox').addEventListener('touchstart', e => { lbTouchStartX = e.touches[0].clientX; });
document.getElementById('lightbox').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - lbTouchStartX;
  if (Math.abs(dx) < 40) return;
  if (dx < 0) { currentLightboxIndex = (currentLightboxIndex + 1) % galleryItems.length; setLightboxMedia('next'); }
  else        { currentLightboxIndex = (currentLightboxIndex - 1 + galleryItems.length) % galleryItems.length; setLightboxMedia('prev'); }
});

// ===== VIDEO SECTION — load from Supabase + sample =====
let videoItems = [];
let currentVideoLightboxIndex = 0;

async function loadVideos() {
  const grid = document.getElementById('videoGrid');
  const sample = {
    media_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    title: 'Sample Cinematic Reel',
    duration: '0:32',
    category: 'Cinematic · SR Creation',
    description: 'A beautiful cinematic showcase reel of nature and aesthetic details captured by SR Creation.'
  };

  try {
    // Fetch videos: match by media_type=video OR category=video
    const { data, error } = await sb
      .from('gallery')
      .select('*')
      .or('media_type.eq.video,category.eq.video')
      .order('created_at', { ascending: false });

    const dbVideos = (data && !error && data.length) ? data : [];

    // Combine sample and db videos into videoItems array
    videoItems = [
      {
        id: 'sample',
        media_url: sample.media_url,
        title: sample.title,
        category: sample.category,
        description: sample.description,
        duration: sample.duration
      },
      ...dbVideos.map(v => ({
        id: v.id,
        media_url: v.media_url,
        title: v.title,
        category: v.category || 'Cinematic · SR Creation',
        description: v.description || 'Cinematic video shoot capturing the essence of storytelling.',
        duration: ''
      }))
    ];

    renderVideoGrid();

  } catch(e) {
    videoItems = [
      {
        id: 'sample',
        media_url: sample.media_url,
        title: sample.title,
        category: sample.category,
        description: sample.description,
        duration: sample.duration
      }
    ];
    renderVideoGrid();
  }
}

function renderVideoGrid() {
  const grid = document.getElementById('videoGrid');
  if (!grid) return;

  grid.innerHTML = videoItems.map((v, index) => renderVideoCard(v, index)).join('');
  
  // Make cards visible with staggered animation (no IntersectionObserver needed)
  grid.querySelectorAll('.video-card').forEach((card, i) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    setTimeout(() => {
      card.style.opacity = '1';
      card.style.transform = 'translateY(0)';
    }, 100 + i * 120);
  });

  hydrateVideoThumbnails(grid);

  grid.querySelectorAll('.video-card').forEach((card, index) => {
    card.addEventListener('click', () => openVideoLightbox(index));
  });
}

const videoPosters = [
  'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800&q=80',
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&q=80',
  'https://images.unsplash.com/photo-1520637836862-4d197d17c5b6?w=800&q=80',
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&q=80',
  'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80',
];

function pickVideoPoster(src) {
  let hash = 0;
  for (let i = 0; i < src.length; i++) {
    hash = ((hash << 5) - hash + src.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % videoPosters.length;
  return videoPosters[index];
}

const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const videoThumbnailCache = new Map();

function buildVideoPoster(src) {
  if (videoThumbnailCache.has(src)) {
    return videoThumbnailCache.get(src);
  }

  const promise = new Promise(resolve => {
    const video = document.createElement('video');
    const fallback = pickVideoPoster(src);
    const timeoutId = setTimeout(() => resolve(fallback), 6000);

    const cleanup = () => {
      clearTimeout(timeoutId);
      video.removeAttribute('src');
      video.load();
    };

    const captureFrame = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const poster = canvas.toDataURL('image/jpeg', 0.84);
        cleanup();
        resolve(poster);
      } catch (error) {
        cleanup();
        resolve(fallback);
      }
    };

    video.crossOrigin = 'anonymous';
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.src = src;

    video.addEventListener('loadedmetadata', () => {
      try {
        const targetTime = video.duration ? Math.min(Math.max(video.duration * 0.12, 0.1), Math.max(video.duration - 0.1, 0.1)) : 0.1;
        video.currentTime = targetTime;
      } catch (error) {
        captureFrame();
      }
    }, { once: true });

    video.addEventListener('seeked', captureFrame, { once: true });
    video.addEventListener('error', () => {
      cleanup();
      resolve(fallback);
    }, { once: true });
  });

  videoThumbnailCache.set(src, promise);
  return promise;
}

async function hydrateVideoThumbnails(root) {
  const thumbs = Array.from(root.querySelectorAll('.video-thumb-img[data-video-src]'));
  await Promise.all(thumbs.map(async (img) => {
    const src = img.dataset.videoSrc;
    if (!src) return;
    const poster = await buildVideoPoster(src);
    img.src = poster;
    img.classList.add('loaded');
    const card = img.closest('.video-card');
    if (card) card.dataset.poster = poster;

    const idx = parseInt(card.dataset.index);
    if (!isNaN(idx) && videoItems[idx]) {
      videoItems[idx].poster = poster;
    }

    const previewVideo = card?.querySelector('.video-thumb-video');
    if (previewVideo) previewVideo.src = src;
  }));

  root.querySelectorAll('.video-card').forEach(card => {
    const previewVideo = card.querySelector('.video-thumb-video');
    if (!previewVideo) return;

    const startPreview = () => {
      previewVideo.currentTime = 0;
      previewVideo.play().catch(() => {});
      card.classList.add('is-playing');
    };

    const stopPreview = () => {
      previewVideo.pause();
      previewVideo.currentTime = 0;
      card.classList.remove('is-playing');
    };

    card.addEventListener('mouseenter', startPreview);
    card.addEventListener('mouseleave', stopPreview);
    card.addEventListener('focusin', startPreview);
    card.addEventListener('focusout', stopPreview);
  });
}

function renderVideoCard(v, index = 0) {
  const fallback = pickVideoPoster(v.media_url);
  return `
  <div class="video-card" data-src="${v.media_url}" data-title="${v.title}" data-poster="${fallback}" data-index="${index}" style="--card-index:${index};">
    <div class="video-thumb">
      <img class="video-thumb-img" src="${fallback}" data-video-src="${v.media_url}" alt="${v.title}" loading="lazy"/>
      <video class="video-thumb-video" muted playsinline loop preload="metadata" aria-hidden="true"></video>
      <div class="video-play-btn"><i class="fa fa-play"></i></div>
      ${v.duration ? `<div class="video-duration">${v.duration}</div>` : ''}
    </div>
    <div class="video-info">
      <h4>${v.title}</h4>
      <p style="font-size:0.75rem;color:#888;margin:0.2rem 0;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${v.description || ''}</p>
      <span>${v.category}</span>
    </div>
  </div>`;
}
}

const videoGrid = document.getElementById('videoGrid');
if (videoGrid) {
  videoGrid.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    videoGrid.scrollBy({ left: e.deltaY * 1.15, behavior: 'smooth' });
  }, { passive: false });
}

// ===== VIDEO LIGHTBOX =====
async function openVideoLightbox(index) {
  const lb = document.getElementById('videoLightbox');
  currentVideoLightboxIndex = index;
  await setVideoLightboxMedia();
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}

async function setVideoLightboxMedia(direction) {
  const item = videoItems[currentVideoLightboxIndex];
  if (!item) return;
  const mediaEl = document.getElementById('videoLbMedia');
  
  mediaEl.classList.remove('slide-left', 'slide-right');
  if (direction) {
    void mediaEl.offsetWidth;
    mediaEl.classList.add(direction === 'next' ? 'slide-left' : 'slide-right');
  }

  const poster = item.poster || pickVideoPoster(item.media_url);
  mediaEl.innerHTML = `<video src="${item.media_url}" poster="${poster}" controls autoplay muted playsinline preload="auto" style="width:100%;max-height:70vh;display:block;background:#000;"></video>`;
  document.getElementById('videoLbTitle').textContent = item.title;
  
  let descEl = document.getElementById('videoLbDesc');
  if (!descEl) {
    descEl = document.createElement('p');
    descEl.id = 'videoLbDesc';
    descEl.style.cssText = 'font-size:0.85rem;color:#ccc;margin-top:0.5rem;line-height:1.5;max-width:600px;margin-left:auto;margin-right:auto;';
    document.querySelector('#videoLightbox .lightbox-info').appendChild(descEl);
  }
  descEl.textContent = item.description || 'Cinematic video shoot capturing the essence of storytelling.';
}

function closeVideoLightbox() {
  const lb = document.getElementById('videoLightbox');
  lb.classList.remove('open');
  const v = lb.querySelector('video');
  if (v) { v.pause(); v.src = ''; }
  document.body.style.overflow = '';
}

document.getElementById('videoLbClose').addEventListener('click', closeVideoLightbox);
document.getElementById('videoLbOverlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('videoLbOverlay') || e.target.classList.contains('lightbox-content')) closeVideoLightbox();
});

const prevVideoBtn = document.getElementById('videoLbPrev');
const nextVideoBtn = document.getElementById('videoLbNext');

if (prevVideoBtn) {
  prevVideoBtn.addEventListener('click', () => {
    currentVideoLightboxIndex = (currentVideoLightboxIndex - 1 + videoItems.length) % videoItems.length;
    setVideoLightboxMedia('prev');
  });
}
if (nextVideoBtn) {
  nextVideoBtn.addEventListener('click', () => {
    currentVideoLightboxIndex = (currentVideoLightboxIndex + 1) % videoItems.length;
    setVideoLightboxMedia('next');
  });
}

document.addEventListener('keydown', (e) => {
  const lb = document.getElementById('videoLightbox');
  if (!lb.classList.contains('open')) return;
  if (e.key === 'Escape') closeVideoLightbox();
  if (e.key === 'ArrowLeft') {
    currentVideoLightboxIndex = (currentVideoLightboxIndex - 1 + videoItems.length) % videoItems.length;
    setVideoLightboxMedia('prev');
  }
  if (e.key === 'ArrowRight') {
    currentVideoLightboxIndex = (currentVideoLightboxIndex + 1) % videoItems.length;
    setVideoLightboxMedia('next');
  }
});

// Touch swipe support for video lightbox
let vLbTouchStartX = 0;
document.getElementById('videoLightbox').addEventListener('touchstart', e => { vLbTouchStartX = e.touches[0].clientX; });
document.getElementById('videoLightbox').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - vLbTouchStartX;
  if (Math.abs(dx) < 40) return;
  if (dx < 0) {
    currentVideoLightboxIndex = (currentVideoLightboxIndex + 1) % videoItems.length;
    setVideoLightboxMedia('next');
  } else {
    currentVideoLightboxIndex = (currentVideoLightboxIndex - 1 + videoItems.length) % videoItems.length;
    setVideoLightboxMedia('prev');
  }
});

// ===== SERVICES =====
async function loadServices() {
  const grid = document.getElementById('servicesGrid');
  const defaults = [
    { icon:'fa-camera',      title:'Portrait Photography',  description:'Professional portrait sessions with cinematic lighting and natural poses that tell your unique story.',    price:'Starting ₹5,000' },
    { icon:'fa-mountain',    title:'Landscape Photography', description:"Breathtaking landscape captures that frame nature's beauty in its most majestic form.",                    price:'Starting ₹8,000' },
    { icon:'fa-heart',       title:'Couple Photography',    description:'Romantic couple sessions and pre-wedding shoots filled with genuine emotion and love.',                   price:'Starting ₹10,000' },
    { icon:'fa-calendar-star',title:'Event Photography',   description:'Complete event coverage — corporate events to private parties and cultural celebrations.',                 price:'Starting ₹15,000' },
    { icon:'fa-film',        title:'Cinematic Videography', description:'Cinematic video production with professional color grading, music, and storytelling.',                    price:'Starting ₹20,000' },
    { icon:'fa-photo-film',  title:'Wedding Package',       description:'Full wedding coverage with photo + video combo package. Memories that last forever.',                    price:'Starting ₹35,000' },
  ];
  try {
    const { data, error } = await sb.from('services').select('*').order('sort_order');
    renderServices((data && !error && data.length) ? data : defaults, grid);
  } catch(e) { renderServices(defaults, grid); }
}
function renderServices(services, grid) {
  grid.innerHTML = services.map((s, i) => `
    <div class="service-card reveal reveal-delay-${(i % 3) + 1}">
      <div class="service-icon"><i class="fa-solid ${s.icon || 'fa-camera'}"></i></div>
      <h3>${s.title}</h3><p>${s.description}</p>
      <div class="service-price">${s.price || ''}</div>
    </div>`).join('');
  grid.querySelectorAll('.service-card.reveal').forEach(el => revealObserver.observe(el));
}

// ===== SETTINGS =====
async function loadSettings() {
  try {
    const { data, error } = await sb.from('settings').select('*');
    if (error || !data) return;
    const map = {};
    data.forEach(r => map[r.key] = r.value);
    if (map.about_title) document.getElementById('aboutTitle').textContent = map.about_title;
    if (map.about_bio)   document.getElementById('aboutBio').textContent   = map.about_bio;
    if (map.about_photo) document.getElementById('aboutPhoto').src         = map.about_photo;
    if (map.email)       document.getElementById('contactEmail').textContent = map.email;
    if (map.phone)       document.getElementById('contactPhone').textContent = map.phone;
    if (map.location)    document.getElementById('contactLocation').textContent = map.location;
    if (map.instagram)   document.getElementById('socialInsta').href = 'https://www.instagram.com/' + map.instagram.replace('@','');
    if (map.youtube)     document.getElementById('socialYt').href   = map.youtube;
    if (map.facebook)    document.getElementById('socialFb').href   = map.facebook;
  } catch(e) {}
}

// ===== TESTIMONIALS =====
async function loadTestimonials() {
  const track = document.getElementById('testimonialsTrack');
  const defaults = [
    { name:'Priya Sharma',  role:'Bride',            stars:5, avatar_url:'https://i.pravatar.cc/100?img=1', message:'SR Creation captured our wedding day perfectly. Every emotion, every moment frozen in time. Absolutely stunning work!' },
    { name:'Rahul Verma',   role:'Corporate Client', stars:5, avatar_url:'https://i.pravatar.cc/100?img=3', message:'Professional, creative, and delivered beyond expectations. Our event photos were absolutely brilliant!' },
    { name:'Sneha Patel',   role:'Model',            stars:5, avatar_url:'https://i.pravatar.cc/100?img=5', message:'My portfolio shoot was incredible. The lighting, direction, and final edits were world-class quality.' },
    { name:'Arjun Mehta',   role:'Couple Shoot',     stars:5, avatar_url:'https://i.pravatar.cc/100?img=7', message:"The pre-wedding shoot exceeded every expectation. The photos are pure magic — we still can't believe they're us!" },
  ];
  const tmpl = t => `
    <div class="testimonial-card">
      <div class="testimonial-stars">${'★'.repeat(t.stars||5)}</div>
      <p>"${t.message}"</p>
      <div class="testimonial-author">
        <img src="${t.avatar_url||'https://i.pravatar.cc/100'}" alt="${t.name}" class="testimonial-avatar"/>
        <div><div class="testimonial-name">${t.name}</div><div class="testimonial-role">${t.role}</div></div>
      </div>
    </div>`;
  try {
    const { data, error } = await sb.from('testimonials').select('*');
    track.innerHTML = ((data && !error && data.length) ? data : defaults).map(tmpl).join('');
  } catch(e) { track.innerHTML = defaults.map(tmpl).join(''); }
}

// ===== CONTACT FORM =====
document.getElementById('contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type=submit]');
  const msg = document.getElementById('formMsg');
  btn.disabled = true; btn.textContent = 'Sending...';
  const payload = {
    name:    document.getElementById('cfName').value,
    email:   document.getElementById('cfEmail').value,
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

// ===== HERO SLIDESHOW =====
async function initHeroSlideshow() {
  let slides = [];
  try {
    const { data } = await sb.from('gallery').select('*').eq('featured', true).limit(5);
    if (data && data.length > 0) {
      slides = data.map(item => ({ title: item.title, url: item.media_url }));
    }
  } catch (e) {}

  if (slides.length === 0) {
    slides = [
      { title: 'Aesthetic Portraits', url: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=1600&q=80' },
      { title: 'Majestic Landscapes', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600&q=80' },
      { title: 'Candid Love Stories', url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&q=80' },
      { title: 'Cinematic Moments', url: 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=1600&q=80' }
    ];
  }

  const nav = document.getElementById('bestShootsNav');
  const heroBg = document.getElementById('heroBg');
  const heroBgNext = document.getElementById('heroBgNext');
  if (!nav || !heroBg) return;

  // Set initial background
  heroBg.style.backgroundImage = `url('${slides[0].url}')`;

  // Render navigation items
  nav.innerHTML = slides.map((slide, i) => `
    <div class="best-shoot-item ${i === 0 ? 'active' : ''}" data-index="${i}">
      <span class="shoot-num">0${i + 1}</span>
      <span class="shoot-title">${slide.title}</span>
    </div>
  `).join('');

  let currentIndex = 0;
  let timer = null;

  function goToSlide(index) {
    if (index === currentIndex) return;
    const items = nav.querySelectorAll('.best-shoot-item');
    items.forEach(el => el.classList.remove('active'));
    items[index].classList.add('active');

    // Crossfade background image
    const oldBg = heroBg.classList.contains('active') ? heroBg : heroBgNext;
    const newBg = heroBg.classList.contains('active') ? heroBgNext : heroBg;

    newBg.style.backgroundImage = `url('${slides[index].url}')`;
    newBg.classList.add('active');
    oldBg.classList.remove('active');

    currentIndex = index;
    resetTimer();
  }

  function resetTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      const nextIndex = (currentIndex + 1) % slides.length;
      goToSlide(nextIndex);
    }, 6000);
  }

  // Bind clicks and hovers to indicators
  nav.querySelectorAll('.best-shoot-item').forEach(item => {
    const idx = parseInt(item.dataset.index);
    item.addEventListener('click', () => goToSlide(idx));
    item.addEventListener('mouseenter', () => goToSlide(idx));
  });

  resetTimer();
}

// ===== INIT =====
loadGallery();
loadVideos();
loadServices();
loadSettings();
loadTestimonials();
initHeroSlideshow();
