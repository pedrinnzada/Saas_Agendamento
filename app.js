// ============================================================
// app.js — Core utilities & shared state
// ============================================================

const DB_KEY = 'bladecuts_data';

const DEFAULT_DATA = {
  services: [
    { id: 's1', name: 'Corte Tradicional', price: 35, duration: '30 min', icon: '✂️', desc: 'Corte clássico e bem acabado' },
    { id: 's2', name: 'Degradê',           price: 45, duration: '40 min', icon: '💈', desc: 'Fade moderno e preciso' },
    { id: 's3', name: 'Barba',             price: 30, duration: '25 min', icon: '🪒', desc: 'Modelagem e hidratação' },
    { id: 's4', name: 'Corte + Barba',     price: 65, duration: '60 min', icon: '⭐', desc: 'Combo completo' },
    { id: 's5', name: 'Corte Premium',     price: 80, duration: '60 min', icon: '👑', desc: 'Com ritual de acabamento' }
  ],
  barbers: [
    { id: 'b1', name: 'João Silva',   title: 'Mestre Barbeiro',    specialty: 'Degradê & Afro' },
    { id: 'b2', name: 'Rafael Melo',  title: 'Barbeiro Sênior',    specialty: 'Corte Clássico' },
    { id: 'b3', name: 'Diego Costa',  title: 'Barbeiro Especialista', specialty: 'Barba & Navalha' }
  ],
  appointments: [],
  admin: { user: 'admin', pass: 'admin123' }
};

// ─── Storage helpers ─────────────────────────────
function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) { saveDB(DEFAULT_DATA); return DEFAULT_DATA; }
    const data = JSON.parse(raw);
    // merge defaults for new keys
    if (!data.services?.length) data.services = DEFAULT_DATA.services;
    if (!data.barbers?.length)  data.barbers  = DEFAULT_DATA.barbers;
    if (!data.appointments)     data.appointments = [];
    if (!data.admin)            data.admin = DEFAULT_DATA.admin;
    return data;
  } catch { return { ...DEFAULT_DATA }; }
}
function saveDB(data) {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

// ─── Toast notifications ─────────────────────────
function showToast(msg, type = 'info', duration = 4000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}

// ─── Loading overlay ──────────────────────────────
function showLoading(text = 'Carregando...') {
  let el = document.getElementById('loadingOverlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'loadingOverlay';
    el.className = 'loading-overlay';
    el.innerHTML = `<div class="loading-spinner"></div><p class="loading-text">${text}</p>`;
    document.body.appendChild(el);
  } else {
    el.querySelector('.loading-text').textContent = text;
    el.classList.remove('hidden');
  }
}
function hideLoading() {
  const el = document.getElementById('loadingOverlay');
  if (el) el.classList.add('hidden');
}

// ─── Navbar scroll effect ─────────────────────────
const navbar = document.querySelector('.navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  });
}

// ─── Mobile hamburger ────────────────────────────
const hamburger = document.querySelector('.hamburger');
const mobileMenu = document.querySelector('.mobile-menu');
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    mobileMenu.classList.toggle('open');
  });
  mobileMenu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('active');
      mobileMenu.classList.remove('open');
    });
  });
}

// ─── Smooth scroll for anchor links ──────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ─── Intersection Observer fade-in ───────────────
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.service-card, .barber-card, .step-card, .metric-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  observer.observe(el);
});

// ─── Format currency ─────────────────────────────
function formatBRL(value) {
  return 'R$ ' + Number(value).toFixed(2).replace('.', ',');
}

// ─── Format date ──────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

// ─── Check if slot is available ──────────────────
function isSlotAvailable(barberId, date, time) {
  const db = loadDB();
  return !db.appointments.some(a =>
    a.barberId === barberId &&
    a.date     === date     &&
    a.time     === time     &&
    a.status   !== 'cancelled'
  );
}

// ─── Expose globally ─────────────────────────────
window.BladeCuts = {
  loadDB, saveDB, showToast, showLoading, hideLoading,
  formatBRL, formatDate, isSlotAvailable, DEFAULT_DATA
};
