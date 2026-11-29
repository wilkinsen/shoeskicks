import { supabase, supabaseConfigured } from './supabase.js';
import { getCurrentUser, renderAuthLinks, showNotice } from './auth.js';

const form = document.querySelector('#booking-form');
if (form) initBooking();

async function initBooking() {
  const notice = document.querySelector('#form-message');
  const branchSelect = document.querySelector('#branch-select');
  const serviceSelect = document.querySelector('#service-select');
  const qtyInput = document.querySelector('#shoe-qty');
  const estimate = document.querySelector('#booking-estimate');
  const estimateNote = document.querySelector('#estimate-note');
  const dateInput = document.querySelector('#booking-date');
  const timeInput = document.querySelector('#booking-time');
  const hoursNote = document.querySelector('#branch-hours-note');

  // Login menu updates independently; catalog loading never waits for login.
  renderAuthLinks();

  // Do not show bookings/history placeholders on the public dashboard.
  const resultPanel = document.querySelector('#booking-result');
  if (resultPanel) resultPanel.hidden = true;

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  dateInput.min = today.toISOString().slice(0, 10);

  function setHoursForDate() {
    if (!dateInput.value) {
      timeInput.min = '09:00';
      timeInput.max = '20:00';
      if (hoursNote) hoursNote.textContent =
        'Jam operasional: Senin–Sabtu 09.00–20.00 WIB; Minggu 10.00–18.00 WIB. Pilih tanggal untuk menyesuaikan rentang waktu.';
      return;
    }
    const selectedDate = new Date(`${dateInput.value}T12:00:00`);
    const sunday = selectedDate.getDay() === 0;
    const min = sunday ? '10:00' : '09:00';
    const max = sunday ? '18:00' : '20:00';
    timeInput.min = min;
    timeInput.max = max;
    if (timeInput.value && (timeInput.value < min || timeInput.value > max)) {
      timeInput.value = '';
    }
    if (hoursNote) {
      hoursNote.textContent = sunday
        ? 'Jam operasional cabang hari Minggu: 10.00–18.00 WIB.'
        : 'Jam operasional cabang Senin–Sabtu: 09.00–20.00 WIB.';
    }
  }
  dateInput.addEventListener('change', setHoursForDate);
  setHoursForDate();

  // Service-card click handler is attached before the database request.
  // This avoids dead buttons while catalog data is loading.
  let services = [];
  let pendingServiceName = null;
  document.querySelectorAll('.choose-service').forEach(button => {
    button.addEventListener('click', () => {
      const name = button.dataset.service;
      const match = services.find(item => item.name === name);
      if (match) {
        serviceSelect.value = match.id;
        updateEstimate();
      } else {
        pendingServiceName = name;
      }
      document.querySelector('#booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  if (!supabaseConfigured || !supabase) {
    setSelect(branchSelect, 'Koneksi database belum tersedia');
    setSelect(serviceSelect, 'Koneksi database belum tersedia');
    showNotice(notice, 'Koneksi Supabase belum aktif. Periksa URL dan Publishable key di js/supabase.js.', true);
    return;
  }

  branchSelect.innerHTML = '<option value="">Memuat cabang...</option>';
  serviceSelect.innerHTML = '<option value="">Memuat layanan...</option>';

  let branches = [];
  const [branchResponse, serviceResponse] = await Promise.allSettled([
    supabase.from('branches')
      .select('id,name,address,operating_hours,is_active')
      .eq('is_active', true)
      .order('name'),
    supabase.from('services')
      .select('id,name,price,estimated_days_min,estimated_days_max,sort_order,is_active')
      .eq('is_active', true)
      .order('sort_order')
  ]);

  if (branchResponse.status === 'fulfilled' && !branchResponse.value.error) {
    branches = branchResponse.value.data || [];
    if (branches.length) {
      branchSelect.innerHTML = '<option value="">Pilih cabang ShoesKicks</option>' +
        branches.map(b => `<option value="${b.id}">${escapeHtml(b.name)} — ${escapeHtml(b.address || '')}</option>`).join('');
    } else {
      setSelect(branchSelect, 'Belum ada cabang aktif');
      showNotice(notice, 'Data cabang belum tersedia. Periksa tabel branches di Supabase.', true);
    }
  } else {
    const err = branchResponse.status === 'rejected' ? branchResponse.reason : branchResponse.value.error;
    console.error('[ShoesKicks] Branch query:', err);
    // Backward compatibility if operating_hours column is not yet added.
    const fallback = await supabase.from('branches')
      .select('id,name,address,is_active')
      .eq('is_active', true)
      .order('name');
    if (!fallback.error && (fallback.data || []).length) {
      branches = fallback.data;
      branchSelect.innerHTML = '<option value="">Pilih cabang ShoesKicks</option>' +
        branches.map(b => `<option value="${b.id}">${escapeHtml(b.name)} — ${escapeHtml(b.address || '')}</option>`).join('');
    } else {
      setSelect(branchSelect, 'Cabang gagal dimuat');
      showNotice(notice, `Cabang gagal dimuat: ${fallback.error?.message || err?.message || 'Periksa koneksi Supabase'}`, true);
    }
  }

  if (serviceResponse.status === 'fulfilled' && !serviceResponse.value.error) {
    services = serviceResponse.value.data || [];
    if (services.length) {
      serviceSelect.innerHTML = '<option value="">Pilih layanan</option>' +
        services.map(s => `<option value="${s.id}">${escapeHtml(s.name)} — ${rupiah(s.price)} / pasang</option>`).join('');
    } else {
      setSelect(serviceSelect, 'Belum ada layanan aktif');
      showNotice(notice, 'Data layanan belum tersedia. Periksa tabel services di Supabase.', true);
    }
  } else {
    const err = serviceResponse.status === 'rejected' ? serviceResponse.reason : serviceResponse.value.error;
    console.error('[ShoesKicks] Service query:', err);
    setSelect(serviceSelect, 'Layanan gagal dimuat');
    showNotice(notice, `Layanan gagal dimuat: ${err?.message || 'Periksa akses tabel services'}`, true);
  }

  function updateEstimate() {
    const service = services.find(item => item.id === serviceSelect.value);
    const quantity = Math.max(1, Math.min(10, Number(qtyInput.value) || 1));
    if (!service) {
      estimate.textContent = '—';
      estimateNote.textContent = 'Pilih layanan untuk melihat estimasi.';
      return;
    }
    estimate.textContent = rupiah(Number(service.price) * quantity);
    estimateNote.textContent = `${rupiah(service.price)} per pasang × ${quantity} pasang. Estimasi ${service.estimated_days_min}–${service.estimated_days_max} hari kerja setelah sepatu diterima dan diperiksa.`;
  }
  serviceSelect.addEventListener('change', updateEstimate);
  qtyInput.addEventListener('input', updateEstimate);

  if (pendingServiceName) {
    const pending = services.find(item => item.name === pendingServiceName);
    if (pending) {
      serviceSelect.value = pending.id;
      updateEstimate();
    }
  }
  updateEstimate();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const user = await getCurrentUser();
    if (!user) {
      const values = {};
      for (const [key, value] of new FormData(form).entries()) {
        if (typeof value === 'string') values[key] = value;
      }
      sessionStorage.setItem('shoeskicksPendingBooking', JSON.stringify(values));
      location.href = `login.html?next=${encodeURIComponent('index.html#booking')}`;
      return;
    }

    const data = new FormData(form);
    const service = services.find(item => item.id === data.get('service'));
    const quantity = Number(data.get('quantity'));
    const phone = String(data.get('phone') || '').replace(/[\s()-]/g, '');
    if (!service || !data.get('branch_id')) {
      showNotice(notice, 'Pilih cabang dan layanan terlebih dahulu.', true);
      return;
    }
    if (!/^\+?[0-9]{9,16}$/.test(phone)) {
      showNotice(notice, 'Nomor WhatsApp tidak valid. Gunakan 9–16 digit.', true);
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      showNotice(notice, 'Jumlah sepatu harus 1 sampai 10 pasang.', true);
      return;
    }
    if (data.get('time')) {
      const chosenDate = new Date(`${data.get('date')}T12:00:00`);
      const sunday = chosenDate.getDay() === 0;
      const min = sunday ? '10:00' : '09:00';
      const max = sunday ? '18:00' : '20:00';
      if (data.get('time') < min || data.get('time') > max) {
        showNotice(notice, `Waktu booking harus berada dalam jam operasional ${min}–${max} WIB.`, true);
        return;
      }
    }

    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    showNotice(notice, 'Menyimpan permintaan booking...');

    try {
      let photoPath = null;
      const photo = form.elements.photo?.files?.[0];
      let photoWarning = '';
      if (photo) {
        if (!photo.type.startsWith('image/')) throw new Error('File foto harus berupa gambar.');
        if (photo.size > 5 * 1024 * 1024) throw new Error('Ukuran foto maksimal 5 MB.');
        const extension = (photo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const candidatePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('shoe-photos').upload(candidatePath, photo, {
          upsert: false, contentType: photo.type
        });
        if (uploadError) {
          if (/bucket not found|not found/i.test(uploadError.message || '')) {
            photoWarning = ' Bucket foto belum tersedia, jadi booking akan disimpan tanpa foto. Admin perlu menjalankan SQL storage setup.';
          } else {
            throw uploadError;
          }
        } else {
          photoPath = candidatePath;
        }
      }

      const { data: saved, error } = await supabase.from('bookings').insert({
        user_id: user.id,
        branch_id: data.get('branch_id'),
        service_id: service.id,
        customer_name: String(data.get('name') || '').trim(),
        customer_phone: phone,
        shoe_brand_model: String(data.get('shoe') || '').trim(),
        shoe_material: data.get('material') || null,
        quantity,
        preferred_date: data.get('date'),
        preferred_time: data.get('time') || null,
        notes: String(data.get('notes') || '').trim() || null,
        photo_path: photoPath,
        unit_price: service.price,
        total_price: Number(service.price) * quantity,
        estimated_days_min: service.estimated_days_min,
        estimated_days_max: service.estimated_days_max,
        status: 'pending'
      }).select('booking_code,estimated_completion_date').single();
      if (error) throw error;

      const result = document.querySelector('#booking-result');
      document.querySelector('#booking-result-text').textContent =
        `Booking ${saved.booking_code} berhasil dikirim. Tim ShoesKicks akan menghubungi kamu untuk konfirmasi.`;
      document.querySelector('#booking-result-code').textContent = saved.booking_code;
      document.querySelector('#booking-result-estimate').textContent = saved.estimated_completion_date
        ? new Date(`${saved.estimated_completion_date}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' })
        : `${service.estimated_days_min}–${service.estimated_days_max} hari kerja`;
      if (result) result.hidden = false;
      form.hidden = true;
      showNotice(notice, photoWarning || 'Booking berhasil disimpan.', Boolean(photoWarning));
      result?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) {
      console.error('[ShoesKicks] Booking error:', error);
      showNotice(notice, error.message || 'Booking gagal disimpan. Coba lagi.', true);
    } finally {
      submit.disabled = false;
    }
  });

  document.querySelector('#new-booking')?.addEventListener('click', () => {
    form.reset();
    form.hidden = false;
    if (resultPanel) resultPanel.hidden = true;
    setHoursForDate();
    updateEstimate();
  });
}

function setSelect(select, message) {
  if (select) select.innerHTML = `<option value="">${escapeHtml(message)}</option>`;
}
function rupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}
