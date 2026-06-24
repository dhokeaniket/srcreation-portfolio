// ===== NAVIGATION =====
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.admin-section');
const pageTitle = document.getElementById('pageTitle');

navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const section = item.dataset.section;
    navItems.forEach(n => n.classList.remove('active'));
    sections.forEach(s => s.classList.remove('active'));
    item.classList.add('active');
    document.getElementById(`section-${section}`).classList.add('active');
    pageTitle.textContent = item.querySelector('span:not(.badge)').textContent;
    // close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
  });
});

// ===== SIDEBAR TOGGLE =====
document.getElementById('sidebarToggle').addEventListener('click', () => {
  const sidebar = document.getElementById('sidebar');
  const main = document.querySelector('.admin-main');
  if (window.innerWidth <= 768) {
    sidebar.classList.toggle('open');
  } else {
    sidebar.classList.toggle('collapsed');
    main.classList.toggle('expanded');
  }
});

// ===== HELPERS =====
function showMsg(elId, msg, type = 'success') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = msg;
  el.className = `form-msg ${type}`;
  setTimeout(() => el.textContent = '', 4000);
}

// ===== DASHBOARD LOAD =====
async function loadDashboard() {
  try {
    const [g, c, t, s] = await Promise.all([
      sb.from('gallery').select('id', { count: 'exact', head: true }),
      sb.from('contacts').select('id', { count: 'exact', head: true }),
      sb.from('testimonials').select('id', { count: 'exact', head: true }),
      sb.from('services').select('id', { count: 'exact', head: true }),
    ]);
    document.getElementById('dashGallery').textContent = g.count || 0;
    document.getElementById('dashMessages').textContent = c.count || 0;
    document.getElementById('dashTestimonials').textContent = t.count || 0;
    document.getElementById('dashServices').textContent = s.count || 0;

    // unread badge
    const { count: unread } = await sb.from('contacts').select('id', { count: 'exact', head: true }).eq('read', false);
    const badge = document.getElementById('msgBadge');
    if (unread > 0) { badge.textContent = unread; badge.style.display = 'inline'; }

    // recent messages
    const { data: msgs } = await sb.from('contacts').select('*').order('created_at', { ascending: false }).limit(5);
    const container = document.getElementById('recentMessages');
    if (msgs && msgs.length) {
      container.innerHTML = msgs.map(m => `
        <div class="admin-list-item">
          <div class="admin-list-info">
            <h4>${m.name} ${!m.read ? '<span class="unread-badge">NEW</span>' : ''}</h4>
            <p>${m.email} · ${m.subject || 'No subject'}</p>
            <p style="margin-top:0.3rem;color:#aaa;">${(m.message || '').substring(0,80)}...</p>
          </div>
          <span class="tag">${new Date(m.created_at).toLocaleDateString()}</span>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<p style="color:#888;font-size:0.85rem;">No messages yet.</p>';
    }
  } catch(e) {}
}

// ===== GALLERY =====
let editingItemId = null;
let uploadedFileUrl = null;
let uploadedFileType = 'image';

// Tab switching
document.querySelectorAll('.upload-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.upload-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.upload-tab-content').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1)).classList.add('active');
  });
});

// File input & drag-drop
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => { e.preventDefault(); dropZone.classList.remove('dragover'); handleFileSelect(e.dataTransfer.files[0]); });
fileInput.addEventListener('change', () => handleFileSelect(fileInput.files[0]));

function handleFileSelect(file) {
  if (!file) return;

  // Check file size — warn if over 1GB
  const sizeMB = file.size / 1024 / 1024;
  if (sizeMB > 1024) {
    showMsg('galleryMsg', `File is ${sizeMB.toFixed(0)}MB — max allowed is 1GB. Use a compressed version.`, 'error');
    return;
  }

  uploadedFileType = (file.type && file.type.startsWith('video')) ? 'video' : 'image';
  const preview = document.getElementById('filePreview');
  const previewImg = document.getElementById('previewImg');
  const previewName = document.getElementById('previewName');

  // Ensure any existing video preview is removed if we select a new file
  const existing = document.getElementById('previewVideo');
  if (existing) existing.remove();

  if (uploadedFileType === 'image') {
    previewImg.src = URL.createObjectURL(file);
    previewImg.style.display = 'block';
  } else {
    // For video show a simple video preview
    previewImg.style.display = 'none';
    const vid = document.createElement('video');
    vid.id = 'previewVideo';
    vid.src = URL.createObjectURL(file);
    vid.controls = true;
    vid.muted = true;
    vid.style.cssText = 'max-height:120px;width:100%;margin:0.5rem auto;display:block;background:#000;';
    previewImg.parentNode.insertBefore(vid, previewImg.nextSibling);
  }

  const nameText = file.name || 'Selected File';
  const sizeLabel = sizeMB > 1 ? sizeMB.toFixed(1) + ' MB' : (file.size/1024).toFixed(0) + ' KB';
  previewName.textContent = `${nameText}  ·  ${sizeLabel}`;
  preview.style.display = 'block';
  document.getElementById('uploadProgress').style.display = 'none';
  dropZone._pendingFile = file;
}

async function uploadFileToSupabase(file) {
  let ext = 'jpg';
  if (file.name && file.name.includes('.')) {
    ext = file.name.split('.').pop().toLowerCase();
  } else if (file.type) {
    ext = file.type.split('/').pop().toLowerCase() || 'jpg';
  }
  const fileName = `gallery/${Date.now()}_${Math.random().toString(36).substr(2,6)}.${ext}`;
  const progressWrap = document.getElementById('uploadProgress');
  const progressText = document.getElementById('uploadProgressText');
  const bar = document.getElementById('uploadProgressBar');
  const uploadTimeoutMs = 30 * 60 * 1000;

  progressWrap.style.display = 'block';
  progressText.textContent = 'Uploading...';

  function setBar(pct) {
    bar.innerHTML = `<div style="height:100%;background:#c9a84c;width:${pct}%;transition:width 0.2s;border-radius:2px;"></div>`;
  }
  setBar(0);

  let fake = 0;
  const fakeTimer = setInterval(() => {
    fake = Math.min(fake + 8, 90);
    setBar(fake);
  }, 180);

  const timeoutId = setTimeout(() => {
    progressText.textContent = '✗ Upload timed out. Please try again.';
  }, uploadTimeoutMs);

  try {
    const uploadPromise = sb.storage.from('portfolio').upload(fileName, file, {
      upsert: true,
      contentType: file.type || 'image/jpeg',
    });
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Upload timed out. Please try again.')), uploadTimeoutMs);
    });

    const { error } = await Promise.race([uploadPromise, timeoutPromise]);

    if (error) {
      throw new Error(error.message);
    }

    setBar(100);
    progressText.textContent = '✓ Upload complete!';

    const { data: urlData } = sb.storage.from('portfolio').getPublicUrl(fileName);
    return urlData.publicUrl;
  } finally {
    clearInterval(fakeTimer);
    clearTimeout(timeoutId);
  }
}

document.getElementById('addItemBtn').addEventListener('click', () => {
  editingItemId = null;
  uploadedFileUrl = null;
  document.getElementById('itemTitle').value = '';
  document.getElementById('itemCategory').value = 'portrait';
  document.getElementById('itemDesc').value = '';
  document.getElementById('itemUrl').value = '';
  document.getElementById('filePreview').style.display = 'none';
  document.getElementById('uploadProgress').style.display = 'none';
  if (dropZone) dropZone._pendingFile = null;
  document.getElementById('uploadForm').style.display = 'block';
});
document.getElementById('cancelItemBtn').addEventListener('click', () => {
  document.getElementById('uploadForm').style.display = 'none';
});

document.getElementById('saveItemBtn').addEventListener('click', async () => {
  const title = document.getElementById('itemTitle').value.trim();
  const category = document.getElementById('itemCategory').value;
  const description = document.getElementById('itemDesc').value.trim();
  const btn = document.getElementById('saveItemBtn');
  if (!title) { showMsg('galleryMsg', 'Title is required.', 'error'); return; }

  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    let media_url = '';
    let media_type = 'image';
    const activeTab = document.querySelector('.upload-tab.active')?.dataset.tab;

    if (activeTab === 'file' && dropZone._pendingFile) {
      media_url = await uploadFileToSupabase(dropZone._pendingFile);
      media_type = uploadedFileType;
    } else {
      media_url = document.getElementById('itemUrl').value.trim();
      media_type = document.getElementById('itemType').value;
    }

    if (!media_url) { showMsg('galleryMsg', 'Please upload a file or paste a URL.', 'error'); btn.disabled = false; btn.textContent = 'Save Item'; return; }

    const payload = { title, category, media_url, media_type, description };

    if (editingItemId) {
      let { error } = await sb.from('gallery').update(payload).eq('id', editingItemId);
      if (error && error.message.includes('column') && error.message.includes('description')) {
        // Retry without description column
        delete payload.description;
        const retry = await sb.from('gallery').update(payload).eq('id', editingItemId);
        if (retry.error) throw retry.error;
      } else if (error) {
        throw error;
      }
    } else {
      let { error } = await sb.from('gallery').insert([payload]);
      if (error && error.message.includes('column') && error.message.includes('description')) {
        // Retry without description column
        delete payload.description;
        const retry = await sb.from('gallery').insert([payload]);
        if (retry.error) throw retry.error;
      } else if (error) {
        throw error;
      }
    }
    showMsg('galleryMsg', 'Saved successfully!', 'success');
    document.getElementById('uploadForm').style.display = 'none';
    loadAdminGallery();
  } catch(e) {
    showMsg('galleryMsg', e.message, 'error');
  }
  btn.disabled = false;
  btn.textContent = 'Save Item';
});

let adminGalleryItems = [];

async function loadAdminGallery() {
  const grid = document.getElementById('adminGalleryGrid');
  grid.innerHTML = '<div class="gallery-loading"><i class="fa fa-spinner fa-spin"></i> Loading...</div>';
  try {
    const { data, error } = await sb.from('gallery').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    adminGalleryItems = data || [];
    if (!adminGalleryItems.length) { grid.innerHTML = '<p style="color:#888;">No gallery items yet.</p>'; return; }
    grid.innerHTML = adminGalleryItems.map((item, idx) => `
      <div class="admin-gallery-item">
        ${item.media_type === 'video'
          ? `<video src="${item.media_url}" muted playsinline preload="metadata" poster="${pickVideoPoster(item.id, item.title)}" style="width:100%;height:140px;object-fit:cover;"></video>`
          : `<img src="${item.media_url}" alt="${item.title}"/>`}
        <div class="admin-gallery-info">
          <h4>${item.title}</h4>
          <span>${item.category}</span>
          ${item.description ? `<p style="font-size:0.7rem;color:#888;margin-top:0.2rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${item.description}</p>` : ''}
        </div>
        <div class="admin-item-actions">
          <button onclick="editGalleryItemByIndex(${idx})"><i class="fa fa-edit"></i></button>
          <button class="del" onclick="deleteGalleryItem('${item.id}')"><i class="fa fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  } catch(e) { grid.innerHTML = `<p style="color:#f44336;">${e.message}</p>`; }
}

const videoPosters = [
  'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800&q=80',
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&q=80',
  'https://images.unsplash.com/photo-1520637836862-4d197d17c5b6?w=800&q=80',
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&q=80',
  'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80',
];

function pickVideoPoster(seed, title) {
  const value = `${seed || ''}:${title || ''}`;
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % videoPosters.length;
  return videoPosters[index];
}

function editGalleryItemByIndex(index) {
  const item = adminGalleryItems[index];
  if (!item) return;
  editingItemId = item.id;
  document.getElementById('itemTitle').value = item.title || '';
  document.getElementById('itemCategory').value = item.category || 'portrait';
  document.getElementById('itemDesc').value = item.description || '';
  document.getElementById('itemUrl').value = item.media_url || '';
  document.getElementById('itemType').value = item.media_type || 'image';
  document.getElementById('uploadForm').style.display = 'block';
  document.getElementById('uploadForm').scrollIntoView({ behavior: 'smooth' });
}

async function deleteGalleryItem(id) {
  if (!confirm('Delete this item?')) return;
  try {
    await sb.from('gallery').delete().eq('id', id);
    loadAdminGallery();
  } catch(e) { alert(e.message); }
}

// ===== SERVICES =====
let editingServiceId = null;

function pickIcon(cls) {
  document.getElementById('svcIcon').value = cls;
  document.querySelectorAll('.icon-picker span').forEach(s => s.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
  previewSvcIcon(cls);
}

function previewSvcIcon(cls) {
  const el = document.getElementById('svcPreviewIcon');
  if (el) { el.className = `fa-solid ${cls || 'fa-camera'}`; }
}

// Live preview updates as user types
['svcTitle','svcPrice'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', () => {
    if (id === 'svcTitle') document.getElementById('svcPreviewTitle').textContent = el.value || 'Service Title';
    if (id === 'svcPrice') document.getElementById('svcPreviewPrice').textContent = el.value || 'Price';
  });
});

document.getElementById('addServiceBtn').addEventListener('click', () => {
  editingServiceId = null;
  document.getElementById('serviceFormTitle').textContent = 'Add Service';
  document.getElementById('serviceEditId').value = '';
  document.getElementById('svcTitle').value = '';
  document.getElementById('svcIcon').value = 'fa-camera';
  document.getElementById('svcDesc').value = '';
  document.getElementById('svcPrice').value = '';
  document.getElementById('svcOrder').value = '';
  document.getElementById('svcPreviewTitle').textContent = 'Service Title';
  document.getElementById('svcPreviewPrice').textContent = 'Price';
  document.getElementById('svcPreviewIcon').className = 'fa-solid fa-camera';
  document.querySelectorAll('.icon-picker span').forEach(s => s.classList.remove('selected'));
  document.getElementById('serviceForm').style.display = 'block';
  document.getElementById('serviceForm').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('cancelServiceBtn').addEventListener('click', () => {
  document.getElementById('serviceForm').style.display = 'none';
});

document.getElementById('saveServiceBtn').addEventListener('click', async () => {
  const title       = document.getElementById('svcTitle').value.trim();
  const icon        = document.getElementById('svcIcon').value.trim() || 'fa-camera';
  const description = document.getElementById('svcDesc').value.trim();
  const price       = document.getElementById('svcPrice').value.trim();
  const sort_order  = parseInt(document.getElementById('svcOrder').value) || 0;

  if (!title)       { showMsg('serviceMsg', 'Title is required.', 'error'); return; }
  if (!description) { showMsg('serviceMsg', 'Description is required.', 'error'); return; }

  const btn = document.getElementById('saveServiceBtn');
  btn.disabled = true; btn.textContent = 'Saving...';

  try {
    const id = document.getElementById('serviceEditId').value;
    const payload = { title, icon, description, price, sort_order };
    if (id) {
      const { error } = await sb.from('services').update(payload).eq('id', id);
      if (error) throw error;
    } else {
      const { error } = await sb.from('services').insert([payload]);
      if (error) throw error;
    }
    showMsg('serviceMsg', '✓ Service saved!', 'success');
    document.getElementById('serviceForm').style.display = 'none';
    loadAdminServices();
  } catch(e) { showMsg('serviceMsg', e.message, 'error'); }

  btn.disabled = false;
  btn.innerHTML = '<i class="fa fa-save"></i> Save Service';
});

async function loadAdminServices() {
  const list = document.getElementById('servicesAdminList');
  list.innerHTML = '<p style="color:#888;padding:1rem;"><i class="fa fa-spinner fa-spin"></i> Loading...</p>';
  try {
    const { data, error } = await sb.from('services').select('*').order('sort_order');
    if (error) throw error;
    if (!data || !data.length) {
      list.innerHTML = `<div style="text-align:center;padding:3rem;color:#666;">
        <i class="fa fa-camera" style="font-size:2rem;color:#c9a84c;margin-bottom:1rem;display:block;"></i>
        No services yet. Click "Add Service" to create one.
      </div>`;
      return;
    }
    list.innerHTML = data.map(s => `
      <div class="admin-list-item">
        <div style="display:flex;align-items:center;gap:1rem;flex:1;min-width:0;">
          <div style="width:44px;height:44px;border:1px solid rgba(201,168,76,0.3);border-radius:4px;display:flex;align-items:center;justify-content:center;color:#c9a84c;font-size:1.2rem;flex-shrink:0;">
            <i class="fa-solid ${s.icon || 'fa-camera'}"></i>
          </div>
          <div class="admin-list-info" style="min-width:0;">
            <h4>${s.title}</h4>
            <p style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${s.description || ''}</p>
            <span class="tag">${s.price || '—'} &nbsp;·&nbsp; order: ${s.sort_order ?? '—'}</span>
          </div>
        </div>
        <div class="admin-list-actions">
          <button onclick="editService(${JSON.stringify(s).replace(/"/g,'&quot;')})"><i class="fa fa-edit"></i></button>
          <button class="del" onclick="deleteService('${s.id}')"><i class="fa fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  } catch(e) {
    list.innerHTML = `<p style="color:#f44336;padding:1rem;">${e.message}</p>`;
  }
}

function editService(s) {
  editingServiceId = s.id;
  document.getElementById('serviceFormTitle').textContent = 'Edit Service';
  document.getElementById('serviceEditId').value = s.id;
  document.getElementById('svcTitle').value       = s.title || '';
  document.getElementById('svcIcon').value        = s.icon  || 'fa-camera';
  document.getElementById('svcDesc').value        = s.description || '';
  document.getElementById('svcPrice').value       = s.price || '';
  document.getElementById('svcOrder').value       = s.sort_order ?? '';
  document.getElementById('svcPreviewTitle').textContent = s.title || 'Service Title';
  document.getElementById('svcPreviewPrice').textContent = s.price || 'Price';
  document.getElementById('svcPreviewIcon').className    = `fa-solid ${s.icon || 'fa-camera'}`;
  // highlight matching icon in picker
  document.querySelectorAll('.icon-picker span').forEach(el => {
    el.classList.toggle('selected', el.querySelector('i')?.className.includes(s.icon));
  });
  document.getElementById('serviceForm').style.display = 'block';
  document.getElementById('serviceForm').scrollIntoView({ behavior: 'smooth' });
}

async function deleteService(id) {
  if (!confirm('Delete this service? This cannot be undone.')) return;
  try {
    const { error } = await sb.from('services').delete().eq('id', id);
    if (error) throw error;
    loadAdminServices();
  } catch(e) { alert(e.message); }
}

// ===== TESTIMONIALS =====
document.getElementById('addTestimonialBtn').addEventListener('click', () => {
  document.getElementById('testimonialEditId').value = '';
  document.getElementById('tName').value = '';
  document.getElementById('tRole').value = '';
  document.getElementById('tAvatar').value = '';
  document.getElementById('tMessage').value = '';
  document.getElementById('tStars').value = '5';
  document.getElementById('testimonialForm').style.display = 'block';
});
document.getElementById('cancelTestimonialBtn').addEventListener('click', () => document.getElementById('testimonialForm').style.display = 'none');
document.getElementById('saveTestimonialBtn').addEventListener('click', async () => {
  const name = document.getElementById('tName').value.trim();
  const role = document.getElementById('tRole').value.trim();
  const avatar_url = document.getElementById('tAvatar').value.trim();
  const message = document.getElementById('tMessage').value.trim();
  const stars = +document.getElementById('tStars').value;
  if (!name || !message) { showMsg('testimonialMsg', 'Name and message required.', 'error'); return; }
  try {
    const id = document.getElementById('testimonialEditId').value;
    if (id) {
      await sb.from('testimonials').update({ name, role, avatar_url, message, stars }).eq('id', id);
    } else {
      await sb.from('testimonials').insert([{ name, role, avatar_url, message, stars }]);
    }
    showMsg('testimonialMsg', 'Saved!', 'success');
    document.getElementById('testimonialForm').style.display = 'none';
    loadAdminTestimonials();
  } catch(e) { showMsg('testimonialMsg', e.message, 'error'); }
});

async function loadAdminTestimonials() {
  const list = document.getElementById('testimonialsAdminList');
  list.innerHTML = '<p style="color:#888;"><i class="fa fa-spinner fa-spin"></i> Loading...</p>';
  try {
    const { data, error } = await sb.from('testimonials').select('*');
    if (error) throw error;
    if (!data || !data.length) { list.innerHTML = '<p style="color:#888;">No testimonials yet.</p>'; return; }
    list.innerHTML = data.map(t => `
      <div class="admin-list-item">
        <div class="admin-list-info">
          <h4>${t.name} <span style="color:#c9a84c;">${'★'.repeat(t.stars||5)}</span></h4>
          <p>${t.role}</p>
          <p style="color:#aaa;margin-top:0.3rem;">"${(t.message||'').substring(0,80)}..."</p>
        </div>
        <div class="admin-list-actions">
          <button onclick="editTestimonial('${t.id}','${t.name}','${t.role}','${t.avatar_url||''}',\`${t.message}\`,'${t.stars}')"><i class="fa fa-edit"></i></button>
          <button class="del" onclick="deleteTestimonial('${t.id}')"><i class="fa fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  } catch(e) { list.innerHTML = `<p style="color:#f44336;">${e.message}</p>`; }
}

function editTestimonial(id, name, role, avatar, message, stars) {
  document.getElementById('testimonialEditId').value = id;
  document.getElementById('tName').value = name;
  document.getElementById('tRole').value = role;
  document.getElementById('tAvatar').value = avatar;
  document.getElementById('tMessage').value = message;
  document.getElementById('tStars').value = stars;
  document.getElementById('testimonialForm').style.display = 'block';
  document.getElementById('testimonialForm').scrollIntoView({ behavior: 'smooth' });
}

async function deleteTestimonial(id) {
  if (!confirm('Delete this testimonial?')) return;
  await sb.from('testimonials').delete().eq('id', id);
  loadAdminTestimonials();
}

// ===== CONTACTS/MESSAGES =====
async function loadContacts() {
  const list = document.getElementById('contactsList');
  list.innerHTML = '<p style="color:#888;"><i class="fa fa-spinner fa-spin"></i> Loading...</p>';
  try {
    const { data, error } = await sb.from('contacts').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    if (!data || !data.length) { list.innerHTML = '<p style="color:#888;">No messages yet.</p>'; return; }
    list.innerHTML = data.map(m => `
      <div class="admin-list-item" style="${!m.read ? 'border-color:rgba(201,168,76,0.3)' : ''}">
        <div class="admin-list-info">
          <h4>${m.name} ${!m.read ? '<span class="unread-badge">NEW</span>' : ''}</h4>
          <p>${m.email} · ${m.service || ''}</p>
          <p style="font-weight:600;margin-top:0.3rem;">${m.subject || ''}</p>
          <p style="color:#aaa;margin-top:0.2rem;">${m.message || ''}</p>
          <span class="tag">${new Date(m.created_at).toLocaleString()}</span>
        </div>
        <div class="admin-list-actions" style="flex-direction:column;">
          ${!m.read ? `<button onclick="markRead('${m.id}')"><i class="fa fa-check"></i> Read</button>` : ''}
          <button class="del" onclick="deleteContact('${m.id}')"><i class="fa fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  } catch(e) { list.innerHTML = `<p style="color:#f44336;">${e.message}</p>`; }
}

async function markRead(id) {
  await sb.from('contacts').update({ read: true }).eq('id', id);
  loadContacts();
  loadDashboard();
}

async function deleteContact(id) {
  if (!confirm('Delete this message?')) return;
  await sb.from('contacts').delete().eq('id', id);
  loadContacts();
}

// ===== SETTINGS =====
async function loadSettingsForm() {
  try {
    const { data } = await sb.from('settings').select('*');
    if (!data) return;
    const map = {};
    data.forEach(r => map[r.key] = r.value);
    const fields = {
      setAboutTitle: 'about_title', setAboutBio: 'about_bio', setAboutPhoto: 'about_photo',
      setEmail: 'email', setPhone: 'phone', setLocation: 'location',
      setInsta: 'instagram', setYoutube: 'youtube', setFacebook: 'facebook'
    };
    Object.entries(fields).forEach(([elId, key]) => {
      const el = document.getElementById(elId);
      if (el && map[key]) el.value = map[key];
    });
  } catch(e) {}
}

document.getElementById('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fields = {
    about_title: document.getElementById('setAboutTitle').value,
    about_bio: document.getElementById('setAboutBio').value,
    about_photo: document.getElementById('setAboutPhoto').value,
    email: document.getElementById('setEmail').value,
    phone: document.getElementById('setPhone').value,
    location: document.getElementById('setLocation').value,
    instagram: document.getElementById('setInsta').value,
    youtube: document.getElementById('setYoutube').value,
    facebook: document.getElementById('setFacebook').value,
  };
  try {
    for (const [key, value] of Object.entries(fields)) {
      await sb.from('settings').upsert({ key, value }, { onConflict: 'key' });
    }
    showMsg('settingsMsg', 'Settings saved successfully!', 'success');
  } catch(e) { showMsg('settingsMsg', e.message, 'error'); }
});

// ===== INIT =====
loadDashboard();
loadAdminGallery();
loadAdminServices();
loadAdminTestimonials();
loadContacts();
loadSettingsForm();
