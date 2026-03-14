// ============================================================
// admin.js — Admin dashboard logic
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  // ─── Auth guard ─────────────────────────────────
  if (!sessionStorage.getItem('bladecuts_admin')) {
    window.location.href = 'admin-login.html';
    return;
  }

  const { loadDB, saveDB, showToast, formatBRL, formatDate } = window.BladeCuts;

  // ─── Sidebar nav ────────────────────────────────
  const sidebarLinks = document.querySelectorAll('.sidebar-link[data-section]');
  const sections = document.querySelectorAll('.admin-section');

  function showSection(id) {
    sections.forEach(s => s.classList.toggle('active', s.id === id));
    sidebarLinks.forEach(l => l.classList.toggle('active', l.dataset.section === id));
    if (id === 'sec-dashboard') renderDashboard();
    if (id === 'sec-appointments') renderAppointments();
    if (id === 'sec-barbers') renderBarbers();
    if (id === 'sec-services') renderServices();
    // close mobile sidebar
    document.querySelector('.sidebar')?.classList.remove('open');
  }

  sidebarLinks.forEach(l => {
    l.addEventListener('click', () => showSection(l.dataset.section));
  });

  // Sidebar mobile toggle
  const sidebarToggle = document.querySelector('.sidebar-toggle');
  const sidebar = document.querySelector('.sidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  // Logout
  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    sessionStorage.removeItem('bladecuts_admin');
    window.location.href = 'admin-login.html';
  });

  // ─── Dashboard ──────────────────────────────────
  function renderDashboard() {
    const db = loadDB();
    const appts = db.appointments;
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

    const todayAppts = appts.filter(a => a.date === today && a.status !== 'cancelled');
    const weekAppts  = appts.filter(a => a.date >= weekAgo && a.status !== 'cancelled');
    const upcoming   = appts.filter(a => a.date >= today && a.status !== 'cancelled').sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    setMetric('metricTotal',   appts.filter(a => a.status !== 'cancelled').length);
    setMetric('metricToday',   todayAppts.length);
    setMetric('metricWeek',    weekAppts.length);
    setMetric('metricRevenue', formatBRL(weekAppts.reduce((s,a) => s + (a.servicePrice || 0), 0)));

    // Upcoming list
    const upcomingEl = document.getElementById('upcomingList');
    if (upcomingEl) {
      if (upcoming.length === 0) {
        upcomingEl.innerHTML = '<p style="color:var(--gray-600);font-size:.85rem;padding:20px 0">Nenhum agendamento próximo.</p>';
      } else {
        upcomingEl.innerHTML = upcoming.slice(0, 5).map(a => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border-subtle)">
            <div>
              <div style="font-weight:600;font-size:.88rem">${a.clientName}</div>
              <div style="font-size:.75rem;color:var(--gray-600)">${a.serviceName} · ${a.barberName}</div>
            </div>
            <div style="text-align:right">
              <div style="font-size:.82rem;color:var(--purple-light);font-weight:600">${formatDate(a.date)}</div>
              <div style="font-size:.75rem;color:var(--gray-600)">${a.time}</div>
            </div>
          </div>
        `).join('');
      }
    }

    renderChart(appts);
  }

  function setMetric(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function renderChart(appts) {
    const chartEl = document.getElementById('appointmentsChart');
    if (!chartEl) return;
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      const label = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d.getDay()];
      const count = appts.filter(a => a.date === dateStr && a.status !== 'cancelled').length;
      days.push({ label, count });
    }
    const max = Math.max(...days.map(d => d.count), 1);
    chartEl.innerHTML = days.map(d => `
      <div class="bar-item">
        <div class="bar-value">${d.count}</div>
        <div class="bar" style="height:${Math.max((d.count / max) * 130, 4)}px" title="${d.count} agendamentos"></div>
        <div class="bar-label">${d.label}</div>
      </div>
    `).join('');
  }

  // ─── Appointments ───────────────────────────────
  function renderAppointments(filter = '') {
    const db = loadDB();
    let appts = [...db.appointments].sort((a,b) => b.createdAt?.localeCompare(a.createdAt || '') || 0);
    if (filter === 'today') {
      const today = new Date().toISOString().split('T')[0];
      appts = appts.filter(a => a.date === today);
    }

    const tbody = document.getElementById('appointmentsBody');
    if (!tbody) return;

    if (appts.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--gray-600)">Nenhum agendamento encontrado.</td></tr>`;
      return;
    }

    tbody.innerHTML = appts.map(a => `
      <tr>
        <td style="color:var(--white);font-weight:600">${a.clientName}</td>
        <td>${a.barberName}</td>
        <td>${a.serviceName}</td>
        <td>${formatDate(a.date)}</td>
        <td>${a.time}</td>
        <td><span class="status-badge ${a.status}">${statusLabel(a.status)}</span></td>
        <td>
          <div class="action-btns">
            ${a.status === 'pending' ? `<button class="btn btn-success btn-sm" onclick="confirmAppt('${a.id}')">✓</button>` : ''}
            ${a.status !== 'cancelled' ? `<button class="btn btn-danger btn-sm" onclick="cancelAppt('${a.id}')">✕</button>` : ''}
            <button class="btn btn-ghost btn-sm" onclick="removeAppt('${a.id}')">🗑</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  function statusLabel(s) {
    return { pending: 'Pendente', confirmed: 'Confirmado', cancelled: 'Cancelado' }[s] || s;
  }

  window.confirmAppt = function (id) {
    const db = loadDB();
    const a = db.appointments.find(x => x.id === id);
    if (a) { a.status = 'confirmed'; saveDB(db); renderAppointments(); showToast('Agendamento confirmado ✅', 'success'); }
  };
  window.cancelAppt = function (id) {
    const db = loadDB();
    const a = db.appointments.find(x => x.id === id);
    if (a) { a.status = 'cancelled'; saveDB(db); renderAppointments(); showToast('Agendamento cancelado', 'error'); }
  };
  window.removeAppt = function (id) {
    if (!confirm('Remover agendamento?')) return;
    const db = loadDB();
    db.appointments = db.appointments.filter(x => x.id !== id);
    saveDB(db); renderAppointments(); showToast('Agendamento removido', 'info');
  };

  // Filter buttons
  document.getElementById('filterAll')?.addEventListener('click', () => renderAppointments(''));
  document.getElementById('filterToday')?.addEventListener('click', () => renderAppointments('today'));
  document.getElementById('searchInput')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#appointmentsBody tr').forEach(tr => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });

  // ─── Barbers ────────────────────────────────────
  function renderBarbers() {
    const db = loadDB();
    const grid = document.getElementById('barbersAdminGrid');
    if (!grid) return;
    grid.innerHTML = db.barbers.map(b => `
      <div class="barber-card">
        <div class="barber-avatar">${b.name.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>
        <div class="barber-name">${b.name}</div>
        <div class="barber-title">${b.title}</div>
        <div class="barber-specialty">${b.specialty}</div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:16px">
          <button class="btn btn-outline btn-sm" onclick="editBarber('${b.id}')">✏️ Editar</button>
          <button class="btn btn-danger btn-sm" onclick="removeBarber('${b.id}')">🗑 Remover</button>
        </div>
      </div>
    `).join('');
  }

  window.removeBarber = function (id) {
    if (!confirm('Remover barbeiro?')) return;
    const db = loadDB();
    db.barbers = db.barbers.filter(b => b.id !== id);
    saveDB(db); renderBarbers(); showToast('Barbeiro removido', 'info');
  };

  window.editBarber = function (id) {
    const db = loadDB();
    const b = db.barbers.find(x => x.id === id);
    if (!b) return;
    document.getElementById('barberModalId').value = b.id;
    document.getElementById('barberName').value = b.name;
    document.getElementById('barberTitle').value = b.title;
    document.getElementById('barberSpecialty').value = b.specialty;
    document.getElementById('barberModalTitle').textContent = 'Editar Barbeiro';
    openModal('barberModal');
  };

  document.getElementById('addBarberBtn')?.addEventListener('click', () => {
    document.getElementById('barberModalId').value = '';
    document.getElementById('barberName').value = '';
    document.getElementById('barberTitle').value = '';
    document.getElementById('barberSpecialty').value = '';
    document.getElementById('barberModalTitle').textContent = 'Adicionar Barbeiro';
    openModal('barberModal');
  });

  document.getElementById('saveBarberBtn')?.addEventListener('click', () => {
    const id = document.getElementById('barberModalId').value;
    const name = document.getElementById('barberName').value.trim();
    const title = document.getElementById('barberTitle').value.trim();
    const specialty = document.getElementById('barberSpecialty').value.trim();
    if (!name) { showToast('Informe o nome', 'error'); return; }
    const db = loadDB();
    if (id) {
      const b = db.barbers.find(x => x.id === id);
      if (b) { b.name = name; b.title = title; b.specialty = specialty; }
    } else {
      db.barbers.push({ id: 'b' + Date.now(), name, title, specialty });
    }
    saveDB(db); closeModal('barberModal'); renderBarbers();
    showToast('Barbeiro salvo ✅', 'success');
  });

  // ─── Services ────────────────────────────────────
  function renderServices() {
    const db = loadDB();
    const tbody = document.getElementById('servicesBody');
    if (!tbody) return;
    tbody.innerHTML = db.services.map(s => `
      <tr>
        <td style="font-size:1.4rem">${s.icon}</td>
        <td style="color:var(--white);font-weight:600">${s.name}</td>
        <td style="color:var(--purple-light)">${formatBRL(s.price)}</td>
        <td>${s.duration}</td>
        <td>${s.desc}</td>
        <td>
          <div class="action-btns">
            <button class="btn btn-outline btn-sm" onclick="editService('${s.id}')">✏️</button>
            <button class="btn btn-danger btn-sm" onclick="removeService('${s.id}')">🗑</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  window.removeService = function (id) {
    if (!confirm('Remover serviço?')) return;
    const db = loadDB();
    db.services = db.services.filter(s => s.id !== id);
    saveDB(db); renderServices(); showToast('Serviço removido', 'info');
  };

  window.editService = function (id) {
    const db = loadDB();
    const s = db.services.find(x => x.id === id);
    if (!s) return;
    document.getElementById('serviceModalId').value = s.id;
    document.getElementById('serviceIcon').value = s.icon;
    document.getElementById('serviceName').value = s.name;
    document.getElementById('servicePrice').value = s.price;
    document.getElementById('serviceDuration').value = s.duration;
    document.getElementById('serviceDesc').value = s.desc;
    document.getElementById('serviceModalTitle').textContent = 'Editar Serviço';
    openModal('serviceModal');
  };

  document.getElementById('addServiceBtn')?.addEventListener('click', () => {
    document.getElementById('serviceModalId').value = '';
    document.getElementById('serviceIcon').value = '✂️';
    document.getElementById('serviceName').value = '';
    document.getElementById('servicePrice').value = '';
    document.getElementById('serviceDuration').value = '';
    document.getElementById('serviceDesc').value = '';
    document.getElementById('serviceModalTitle').textContent = 'Adicionar Serviço';
    openModal('serviceModal');
  });

  document.getElementById('saveServiceBtn')?.addEventListener('click', () => {
    const id = document.getElementById('serviceModalId').value;
    const icon = document.getElementById('serviceIcon').value.trim() || '✂️';
    const name = document.getElementById('serviceName').value.trim();
    const price = parseFloat(document.getElementById('servicePrice').value);
    const duration = document.getElementById('serviceDuration').value.trim();
    const desc = document.getElementById('serviceDesc').value.trim();
    if (!name) { showToast('Informe o nome do serviço', 'error'); return; }
    if (isNaN(price) || price <= 0) { showToast('Preço inválido', 'error'); return; }
    const db = loadDB();
    if (id) {
      const s = db.services.find(x => x.id === id);
      if (s) { s.icon = icon; s.name = name; s.price = price; s.duration = duration; s.desc = desc; }
    } else {
      db.services.push({ id: 's' + Date.now(), icon, name, price, duration, desc });
    }
    saveDB(db); closeModal('serviceModal'); renderServices();
    showToast('Serviço salvo ✅', 'success');
  });

  // ─── Modal helpers ───────────────────────────────
  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.add('hidden');
    document.body.style.overflow = '';
  }
  window.closeModal = closeModal;

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay')?.classList.add('hidden');
      document.body.style.overflow = '';
    });
  });
  document.querySelectorAll('.modal-overlay').forEach(ov => {
    ov.addEventListener('click', e => {
      if (e.target === ov) { ov.classList.add('hidden'); document.body.style.overflow = ''; }
    });
  });

  // ─── Init ────────────────────────────────────────
  showSection('sec-dashboard');
});
