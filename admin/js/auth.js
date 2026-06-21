// ===== AUTH GUARD =====
(async function() {
  // Only run guard on admin/index.html, not login page
  const isAdminPage = !window.location.pathname.includes('login');
  if (!isAdminPage) return;

  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) {
      window.location.href = 'login.html';
    }
  } catch(e) {
    window.location.href = 'login.html';
  }
})();

// ===== LOGIN FORM =====
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  // Toggle password visibility
  const togglePass = document.getElementById('togglePass');
  const passInput = document.getElementById('loginPassword');
  if (togglePass) {
    togglePass.addEventListener('click', () => {
      const type = passInput.type === 'password' ? 'text' : 'password';
      passInput.type = type;
      togglePass.innerHTML = type === 'password' ? '<i class="fa fa-eye"></i>' : '<i class="fa fa-eye-slash"></i>';
    });
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errEl = document.getElementById('loginErr');
    const btn = loginForm.querySelector('button[type=submit]');

    btn.disabled = true;
    btn.textContent = 'Logging in...';
    errEl.textContent = '';

    try {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.href = 'index.html';
    } catch(err) {
      errEl.textContent = err.message || 'Invalid credentials. Please try again.';
      btn.disabled = false;
      btn.innerHTML = 'Login <i class="fa fa-arrow-right"></i>';
    }
  });
}

// ===== LOGOUT =====
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    await sb.auth.signOut();
    window.location.href = 'login.html';
  });
}
