/* =============================================
   NurtureAI — Frontend API Client
   
   This file talks to YOUR Node.js server (server.js).
   Your server then talks to Supabase.
   This way your Supabase keys are never in the browser.

   HOW IT WORKS:
   Browser → your server (server.js) → Supabase database

   SETUP: After you deploy to Railway, replace
   the API_BASE below with your Railway URL.
   ============================================= */

// ── Where your server lives ────────────────────
// Automatically uses localhost in dev, live URL in production
const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:3000'
  : window.location.origin;

// ── Token storage ──────────────────────────────
const TokenStore = {
  get:    ()      => localStorage.getItem('nurture_token'),
  set:    (token) => localStorage.setItem('nurture_token', token),
  remove: ()      => localStorage.removeItem('nurture_token'),
  exists: ()      => !!localStorage.getItem('nurture_token')
};

// ── Base fetch helper ──────────────────────────
async function apiFetch(path, options = {}) {
  const token = TokenStore.get();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

/* =============================================
   AUTH
   ============================================= */
async function authSignUp({ fullName, email, phone, password }) {
  return await apiFetch('/api/auth/signup', { method: 'POST', body: { fullName, email, phone, password } });
}

async function authLogin({ email, password }) {
  const data = await apiFetch('/api/auth/login', { method: 'POST', body: { email, password } });
  TokenStore.set(data.token);
  if (data.user?.fullName) localStorage.setItem('nurture_name', data.user.fullName);
  return data;
}

async function authLogout() {
  TokenStore.remove();
  localStorage.removeItem('nurture_name');
  window.location.href = 'index.html';
}

function isLoggedIn()       { return TokenStore.exists(); }
function getLocalUserName() { return localStorage.getItem('nurture_name') || 'there'; }

function requireAuth() {
  if (!isLoggedIn()) window.location.href = 'login.html';
}

/* =============================================
   PROFILE
   ============================================= */
async function getUserProfile()                    { return await apiFetch('/api/profile'); }
async function updateUserProfile({ fullName, phone }) {
  return await apiFetch('/api/profile', { method: 'PUT', body: { fullName, phone } });
}

/* =============================================
   CHILDREN
   ============================================= */
async function getChildren()                { return await apiFetch('/api/children'); }
async function addChild({ name, age, grade }) {
  return await apiFetch('/api/children', { method: 'POST', body: { name, age, grade } });
}
async function removeChild(childId)         { return await apiFetch(`/api/children/${childId}`, { method: 'DELETE' }); }

/* =============================================
   SAVED ACTIVITIES
   ============================================= */
async function getSavedActivities()                           { return await apiFetch('/api/activities'); }
async function saveActivity({ topic, subject, content, childId }) {
  return await apiFetch('/api/activities', { method: 'POST', body: { topic, subject, content, childId } });
}
async function deleteSavedActivity(id) { return await apiFetch(`/api/activities/${id}`, { method: 'DELETE' }); }

/* =============================================
   PROGRESS
   ============================================= */
async function getProgressHistory(childId = null) {
  return await apiFetch(childId ? `/api/progress?childId=${childId}` : '/api/progress');
}
async function logProgress({ childId, subject, topic, score, durationMin }) {
  return await apiFetch('/api/progress', { method: 'POST', body: { childId, subject, topic, score, durationMin } });
}
async function getProgressStats() { return await apiFetch('/api/progress/stats'); }

/* =============================================
   UI HELPERS
   ============================================= */
async function loadTopBarData() {
  const titleEl = document.querySelector('.topbar__title');
  if (titleEl) titleEl.textContent = `Hello, ${getLocalUserName().split(' ')[0]}!`;
  try {
    const stats = await getProgressStats();
    const el = document.querySelector('.topbar__streak');
    if (el && stats.streak > 0) el.textContent = `🔥 ${stats.streak}-day streak`;
  } catch (e) {}
}

async function loadRecentActivities() {
  const container = document.querySelector('.recent-activities');
  if (!container) return;
  try {
    const history = await getProgressHistory();
    if (!history.length) return;
    container.innerHTML = history.slice(0, 4).map(item => {
      const seed = item.children?.name || 'User';
      return `
        <div class="recent-item">
          <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&backgroundColor=ffd5dc" alt="${seed}" class="recent-avatar"/>
          <div class="recent-info">
            <div class="recent-name">${item.subject}</div>
            <div class="recent-sub">${item.topic}</div>
          </div>
          <div class="recent-score">
            <div class="score-num">${item.score != null ? item.score + '/35' : '✓'}</div>
            <div class="score-when">${timeAgo(item.completed_at)}</div>
          </div>
        </div>`;
    }).join('');
  } catch (e) {}
}

async function loadSavedActivities() {
  const row = document.querySelector('.saved-activities-row');
  if (!row) return;
  try {
    const saved = await getSavedActivities();
    if (!saved.length) return;
    const icons = { Math:'➕✖️', Reading:'📖', Plants:'🌱', Art:'🎨', World:'🌍', Measurement:'📏' };
    const bgs   = { Math:'#FFF3E0', Reading:'#E3F2FD', Plants:'#E8F5E9', Art:'#FCE4EC', World:'#E8EAF6', Measurement:'#FFF8E1' };
    row.innerHTML = saved.slice(0, 3).map(item => `
      <div class="saved-card">
        <button class="saved-card__menu" onclick="handleDeleteSaved('${item.id}')">⋮</button>
        <div class="saved-card__icon" style="background:${bgs[item.subject]||'#F5F5F5'}">${icons[item.subject]||'📋'}</div>
        <div class="saved-card__name">${item.subject}</div>
        <div class="saved-card__sub">${item.topic}</div>
      </div>`).join('');
  } catch (e) {}
}

async function handleDeleteSaved(id) {
  try { await deleteSavedActivity(id); showToast('Removed from saved'); await loadSavedActivities(); }
  catch (e) { showToast('Could not remove — please try again'); }
}

async function loadChildren(onSelect) {
  const sel = document.querySelector('.child-selector');
  if (!sel) return;
  try {
    const children = await getChildren();
    if (!children.length) return;
    const addBtn = sel.querySelector('.child-btn--add');
    children.forEach((child, i) => {
      const btn = document.createElement('button');
      btn.className = `child-btn${i === 0 ? ' child-btn--active' : ''}`;
      btn.dataset.childId = child.id;
      btn.innerHTML = `
        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=${child.name}&backgroundColor=ffd5dc" alt="${child.name}"/>
        <div>
          <div class="child-btn__name">${child.name}</div>
          <div class="child-btn__meta">Age ${child.age||'?'}, Grade ${child.grade||'?'}</div>
        </div>`;
      btn.addEventListener('click', () => {
        document.querySelectorAll('.child-btn').forEach(b => b.classList.remove('child-btn--active'));
        btn.classList.add('child-btn--active');
        if (onSelect) onSelect(child.id, child.name);
      });
      sel.insertBefore(btn, addBtn);
      if (i === 0 && onSelect) onSelect(child.id, child.name);
    });
  } catch (e) {}
}

function timeAgo(iso) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

window.NurtureDB = {
  authSignUp, authLogin, authLogout, isLoggedIn, requireAuth, getLocalUserName,
  getUserProfile, updateUserProfile,
  getChildren, addChild, removeChild,
  getSavedActivities, saveActivity, deleteSavedActivity,
  getProgressHistory, logProgress, getProgressStats,
  loadTopBarData, loadRecentActivities, loadSavedActivities, loadChildren,
  timeAgo
};