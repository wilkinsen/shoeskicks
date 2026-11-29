import { supabase, supabaseConfigured } from './supabase.js';
import { getCurrentUser } from './auth.js';

const list = document.querySelector('#history-list');
const message = document.querySelector('#history-message');

async function loadHistory() {
  if (!supabaseConfigured || !supabase) {
    list.innerHTML = '<div class="empty-state"><h2>Koneksi belum tersedia</h2><p>Silakan coba lagi nanti.</p><a href="index.html">Kembali ke beranda</a></div>';
    return;
  }
  const user = await getCurrentUser();
  if (!user) {
    location.href = `login.html?next=${encodeURIComponent('history.html')}`;
    return;
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('id,booking_code,customer_name,customer_phone,shoe_brand_model,quantity,preferred_date,preferred_time,total_price,status,created_at,branches(name,address),services(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[ShoesKicks] History error:', error);
    list.innerHTML = `<div class="empty-state"><h2>Riwayat belum dapat dimuat</h2><p>${escapeHtml(error.message)}</p><a href="index.html#booking">Buat booking</a></div>`;
    return;
  }

  if (!data?.length) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✧</div>
        <h2>Belum ada booking</h2>
        <p>Kamu belum memiliki permintaan perawatan. Pilih layanan ShoesKicks untuk memulai.</p>
        <a class="header-cta" href="index.html#booking">Buat Booking Pertama ↗</a>
      </div>`;
    return;
  }

  list.innerHTML = data.map(item => `
    <article class="history-card">
      <div class="history-card-top">
        <span class="booking-code">${escapeHtml(item.booking_code)}</span>
        <span class="status-pill">${escapeHtml(item.status || 'Menunggu Konfirmasi')}</span>
      </div>
      <h2>${escapeHtml(item.services?.name || 'Layanan ShoesKicks')}</h2>
      <p>${escapeHtml(item.shoe_brand_model)} · ${Number(item.quantity)} pasang</p>
      <div class="history-meta">
        <span>Cabang: <strong>${escapeHtml(item.branches?.name || '-')}</strong></span>
        <span>Tanggal: <strong>${formatDate(item.preferred_date)}</strong></span>
        <span>Total: <strong>${rupiah(item.total_price)}</strong></span>
      </div>
    </article>
  `).join('');
}
function formatDate(value) {
  return value ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' }) : '-';
}
function rupiah(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
loadHistory();
