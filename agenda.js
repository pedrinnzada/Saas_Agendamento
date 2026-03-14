// ============================================================
// agenda.js — Booking flow logic
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const { loadDB, saveDB, showToast, showLoading, hideLoading,
          formatBRL, formatDate, isSlotAvailable } = window.BladeCuts;

  const db = loadDB();
  let booking = { name: '', phone: '', serviceId: '', barberId: '', date: '', time: '' };
  let currentStep = 1;
  const TOTAL_STEPS = 5;

  // ─── DOM refs ──────────────────────────────────────
  const stepsEl = document.querySelectorAll('.booking-step-item');
  const formSections = document.querySelectorAll('.form-section');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  // ─── Step navigation ───────────────────────────────
  function goToStep(n) {
    currentStep = Math.max(1, Math.min(n, TOTAL_STEPS));
    stepsEl.forEach((el, i) => {
      el.classList.toggle('active', i + 1 === currentStep);
      el.classList.toggle('done', i + 1 < currentStep);
    });
    formSections.forEach((el, i) => {
      el.classList.toggle('active', i + 1 === currentStep);
    });
    if (currentStep === TOTAL_STEPS) renderConfirmation();
    prevBtn.style.display = currentStep === 1 ? 'none' : '';
    nextBtn.textContent = currentStep === TOTAL_STEPS - 1 ? 'Revisar ➜' : currentStep === TOTAL_STEPS ? '' : 'Próximo ➜';
    nextBtn.style.display = currentStep === TOTAL_STEPS ? 'none' : '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ─── Validation ────────────────────────────────────
  function validateStep(step) {
    switch (step) {
      case 1:
        const name = document.getElementById('clientName')?.value.trim();
        const phone = document.getElementById('clientPhone')?.value.trim();
        if (!name || name.length < 2) { showToast('Informe seu nome completo', 'error'); return false; }
        if (!phone || phone.length < 8) { showToast('Informe um telefone válido', 'error'); return false; }
        booking.name = name;
        booking.phone = phone;
        return true;
      case 2:
        if (!booking.serviceId) { showToast('Selecione um serviço', 'error'); return false; }
        return true;
      case 3:
        if (!booking.barberId) { showToast('Selecione um barbeiro', 'error'); return false; }
        return true;
      case 4:
        if (!booking.date) { showToast('Selecione uma data', 'error'); return false; }
        if (!booking.time) { showToast('Selecione um horário', 'error'); return false; }
        return true;
      default: return true;
    }
  }

  prevBtn?.addEventListener('click', () => goToStep(currentStep - 1));
  nextBtn?.addEventListener('click', () => {
    if (validateStep(currentStep)) goToStep(currentStep + 1);
  });

  // ─── Step 1: Personal info ─────────────────────────
  // (handled inline via inputs)

  // ─── Step 2: Services ─────────────────────────────
  const servicesGrid = document.getElementById('servicesGrid');
  if (servicesGrid) {
    const fresh = loadDB();
    servicesGrid.innerHTML = fresh.services.map(s => `
      <div class="select-option" data-id="${s.id}" onclick="selectService('${s.id}')">
        <div class="select-option-icon">${s.icon}</div>
        <div class="select-option-name">${s.name}</div>
        <div class="select-option-price">${window.BladeCuts.formatBRL(s.price)}</div>
        <div class="select-option-info">${s.duration}</div>
      </div>
    `).join('');
  }

  window.selectService = function (id) {
    booking.serviceId = id;
    document.querySelectorAll('#servicesGrid .select-option').forEach(el => {
      el.classList.toggle('selected', el.dataset.id === id);
    });
  };

  // ─── Step 3: Barbers ──────────────────────────────
  const barbersGrid = document.getElementById('barbersGrid');
  if (barbersGrid) {
    const fresh = loadDB();
    barbersGrid.innerHTML = fresh.barbers.map(b => `
      <div class="select-option" data-id="${b.id}" onclick="selectBarber('${b.id}')">
        <div class="select-option-icon">${b.name.split(' ')[0][0]}${b.name.split(' ')[1]?.[0] || ''}</div>
        <div class="select-option-name">${b.name}</div>
        <div class="select-option-info">${b.title}</div>
        <div class="select-option-info" style="color:var(--purple-light)">${b.specialty}</div>
      </div>
    `).join('');
  }

  window.selectBarber = function (id) {
    booking.barberId = id;
    document.querySelectorAll('#barbersGrid .select-option').forEach(el => {
      el.classList.toggle('selected', el.dataset.id === id);
    });
    // refresh time slots if date already chosen
    if (booking.date) renderTimeSlots();
  };

  // ─── Step 4: Date & time ──────────────────────────
  const dateInput = document.getElementById('dateInput');
  if (dateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
    dateInput.addEventListener('change', () => {
      booking.date = dateInput.value;
      booking.time = '';
      renderTimeSlots();
    });
  }

  function renderTimeSlots() {
    const grid = document.getElementById('timeGrid');
    if (!grid) return;
    const hours = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00'];
    grid.innerHTML = hours.map(h => {
      const unavailable = booking.barberId && booking.date
        ? !isSlotAvailable(booking.barberId, booking.date, h)
        : false;
      return `<div class="time-slot${unavailable ? ' unavailable' : ''}" 
                   data-time="${h}" onclick="selectTime('${h}', ${unavailable})">
        ${h}${unavailable ? '<br><small>Ocupado</small>' : ''}
      </div>`;
    }).join('');
  }
  renderTimeSlots();

  window.selectTime = function (time, unavailable) {
    if (unavailable) { showToast('Horário indisponível para este barbeiro', 'error'); return; }
    booking.time = time;
    document.querySelectorAll('.time-slot').forEach(el => {
      el.classList.toggle('selected', el.dataset.time === time);
    });
  };

  // ─── Step 5: Confirmation ─────────────────────────
  function renderConfirmation() {
    const fresh = loadDB();
    const service = fresh.services.find(s => s.id === booking.serviceId);
    const barber = fresh.barbers.find(b => b.id === booking.barberId);

    const rows = [
      ['Cliente', booking.name],
      ['Telefone', booking.phone],
      ['Serviço', service ? `${service.icon} ${service.name} — ${formatBRL(service.price)}` : '-'],
      ['Barbeiro', barber ? barber.name : '-'],
      ['Data', formatDate(booking.date)],
      ['Horário', booking.time]
    ];

    const confirmCard = document.getElementById('confirmCard');
    if (confirmCard) {
      confirmCard.innerHTML = rows.map(([label, val]) => `
        <div class="confirmation-row">
          <label>${label}</label>
          <span>${val}</span>
        </div>
      `).join('');
    }
  }

  // ─── Confirm booking ─────────────────────────────
  const confirmBtn = document.getElementById('confirmBtn');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', async () => {
      showLoading('Confirmando agendamento...');
      await new Promise(r => setTimeout(r, 1600));

      const fresh = loadDB();
      const service = fresh.services.find(s => s.id === booking.serviceId);
      const barber = fresh.barbers.find(b => b.id === booking.barberId);

      const appt = {
        id: 'a' + Date.now(),
        clientName: booking.name,
        clientPhone: booking.phone,
        serviceId: booking.serviceId,
        serviceName: service?.name || '',
        servicePrice: service?.price || 0,
        barberId: booking.barberId,
        barberName: barber?.name || '',
        date: booking.date,
        time: booking.time,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      fresh.appointments.push(appt);
      saveDB(fresh);
      hideLoading();

      // Show success screen
      const formEl = document.getElementById('bookingForm');
      const successEl = document.getElementById('bookingSuccess');
      if (formEl && successEl) {
        formEl.classList.add('hidden');
        successEl.classList.remove('hidden');
        document.getElementById('successName').textContent = booking.name;
        document.getElementById('successDate').textContent = formatDate(booking.date);
        document.getElementById('successTime').textContent = booking.time;
      }
      showToast('Agendamento realizado com sucesso! 🎉', 'success');
    });
  }

  // init step
  goToStep(1);
});
