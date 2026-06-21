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
  uploadedFileType = file.type.startsWith('video') ? 'video' : 'image';
  const preview = document.getElementById('filePreview');
  const previewImg = document.getElementById('previewImg');
  const previewName = document.getElementById('previewName');
  if (uploadedFileType === 'image') {
    previewImg.src = URL.createObjectURL(file);
    previewImg.style.display = 'block';
  } else {
    previewImg.style.display = 'none';
  }
  previewName.textContent = file.name + ' (' + (file.size / 1024 / 1024).toFixed(2) + ' MB)';
  preview.style.display = 'block';
  // store file reference
  dropZone._pendingFile = file;
}

async function uploadFileToSupabase(file) {
  const ext = file.name.split('.').pop();
  const fileName = `gallery/${Date.now()}_${Math.random().toString(36).substr(2,6)}.${ext}`;
  const bar = document.getElementById('uploadProgressBar');
  const progressWrap = document.getElementById('uploadProgress');
  const progressText = document.getElementById('uploadProgressText');
  progressWrap.style.display = 'block';
  progressText.textContent = 'Uploading...';
  bar.style.setProperty('--w', '0%');
  bar.querySelector ? null : null;

  // Animate bar manually
  let fakeProgress = 0;
  const fakeTimer = setInterval(() => {
    fakeProgress = Math.min(fakeProgress + 8, 85);
    bar.style.width = fakeProgress + '%';
    // use after pseudo but we set style directly
    bar.style.cssText = `height:3px;background:rgba(255,255,255,0.1);border-radius:2px;overflow:hidden;margin-bottom:0.4rem;`;
    // inner fill
    bar.innerHTML = `<div style="height:100%;background:#c9a84c;width:${fakeProgress}%;transition:width 0.3s;"></div>`;
  }, 120);

  const { data, error } = await sb.storage.from('portfolio').upload(fileName, file, { upsert: true });
  clearInterval(fakeTimer);
  bar.innerHTML = `<div style="height:100%;background:#c9a84c;width:100%;"></div>`;
  progressText.textContent = error ? 'Upload failed!' : 'Upload complete!';

  if (error) throw new Error('Storage upload failed: ' + error.message);
  const { data: urlData } = sb.storage.from('portfolio').getPublicUrl(fileName);
  return urlData.publicUrl;
}

document.getElementById('addItemBtn').addEventListener('click', () => {
  editingItemId = null;
  uploadedFileUrl = null;
  document.getElementById('itemTitle').value = '';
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

    if (editingItemId) {
      const { error } = await sb.from('gallery').update({ title, category, media_url, media_type }).eq('id', editingItemId);
      if (error) throw error;
    } else {
      const { error } = await sb.from('gallery').insert([{ title, category, media_url, media_type }]);
      if (error) throw error;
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

async function loadAdminGallery() {
  const grid = document.getElementById('adminGalleryGrid');
  grid.innerHTML = '<div class="gallery-loading"><i class="fa fa-spinner fa-spin"></i> Loading...</div>';
  try {
    const { data, error } = await sb.from('gallery').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    if (!data || !data.length) { grid.innerHTML = '<p style="color:#888;">No gallery items yet.</p>'; return; }
    grid.innerHTML = data.map(item => `
      <div class="admin-gallery-item">
        ${item.media_type === 'video'
          ? `<video src="${item.media_url}" muted style="width:100%;height:140px;object-fit:cover;"></video>`
          : `<img src="${item.media_url}" alt="${item.title}"/>`}
        <div class="admin-gallery-info">
          <h4>${item.title}</h4>
          <span>${item.category}</span>
        </div>
        <div class="admin-item-actions">
          <button onclick="editGalleryItem('${item.id}','${item.title}','${item.category}','${item.media_url}','${item.media_type}')"><i class="fa fa-edit"></i></button>
          <button class="del" onclick="deleteGalleryItem('${item.id}')"><i class="fa fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  } catch(e) { grid.innerHTML = `<p style="color:#f44336;">${e.message}</p>`; }
}

function editGalleryItem(id, title, category, url, type) {
  editingItemId = id;
  document.getElementById('itemTitle').value = title;
  document.getElementById('itemCategory').value = category;
  document.getElementById('itemUrl').value = url;
  document.getElementById('itemType').value = type;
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

document.getElementById('addServiceBtn').addEventListener('click', () => {
  editingServiceId = null;
  document.getElementById('serviceFormTitle').textContent = 'Add Service';
  document.getElementById('svcTitle').value = '';
  document.getElementById('svcIcon').value = '';
  document.getElementById('svcDesc').value = '';
  document.getElementById('svcPrice').value = '';
  document.getElementById('serviceEditId').value = '';
  document.getElementById('serviceForm').style.display = 'block';
});
document.getElementById('cancelServiceBtn').addEventListener('click', () => document.getElementById('serviceForm').style.display = 'none');
document.getElementById('saveServiceBtn').addEventListener('click', async () => {
  const title = document.getElementById('svcTitle').value.trim();
  const icon = document.getElementById('svcIcon').value.trim();
  const description = document.getElementById('svcDesc').value.trim();
  const price = document.getElementById('svcPrice').value.trim();
  if (!title) { showMsg('serviceMsg', 'Title is required.', 'error'); return; }
  try {
    const id = document.getElementById('serviceEditId').value;
    if (id) {
      await sb.from('services').update({ title, icon, description, price }).eq('id', id);
    } else {
      await sb.from('services').insert([{ title, icon, description, price }]);
    }
    showMsg('serviceMsg', 'Service saved!', 'success');
    document.getElementById('serviceForm').style.display = 'none';
    loadAdminServices();
  } catch(e) { showMsg('serviceMsg', e.message, 'error'); }
});

async function loadAdminServices() {
  const list = document.getElementById('servicesAdminList');
  list.innerHTML = '<p style="color:#888;"><i class="fa fa-spinner fa-spin"></i> Loading...</p>';
  try {
    const { data, error } = await sb.from('services').select('*').order('sort_order');
    if (error) throw error;
    if (!data || !data.length) { list.innerHTML = '<p style="color:#888;">No services yet.</p>'; return; }
    list.innerHTML = data.map(s => `
      <div class="admin-list-item">
        <div class="admin-list-info">
          <h4><i class="fa-solid ${s.icon || 'fa-camera'}" style="color:#c9a84c;margin-right:0.5rem;"></i>${s.title}</h4>
          <p>${(s.description || '').substring(0, 80)}...</p>
          <span class="tag">${s.price || ''}</span>
        </div>
        <div class="admin-list-actions">
          <button onclick="editService('${s.id}','${s.title}','${s.icon}',\`${s.description}\`,'${s.price}')"><i class="fa fa-edit"></i></button>
          <button class="del" onclick="deleteService('${s.id}')"><i class="fa fa-trash"></i></button>
        </div>
      </div>
    `).join('');
  } catch(e) { list.innerHTML = `<p style="color:#f44336;">${e.message}</p>`; }
}

function editService(id, title, icon, desc, price) {
  document.getElementById('serviceFormTitle').textContent = 'Edit Service';
  document.getElementById('serviceEditId').value = id;
  document.getElementById('svcTitle').value = title;
  document.getElementById('svcIcon').value = icon;
  document.getElementById('svcDesc').value = desc;
  document.getElementById('svcPrice').value = price;
  document.getElementById('serviceForm').style.display = 'block';
  document.getElementById('serviceForm').scrollIntoView({ behavior: 'smooth' });
}

async function deleteService(id) {
  if (!confirm('Delete this service?')) return;
  await sb.from('services').delete().eq('id', id);
  loadAdminServices();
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
