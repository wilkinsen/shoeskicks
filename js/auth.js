import { supabase, supabaseConfigured } from './supabase.js';

export async function getCurrentUser() {
  if (!supabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    console.warn('[ShoesKicks] Gagal membaca sesi:', error.message);
    return null;
  }
  return data.user || null;
}

export async function renderAuthLinks() {
  const slot = document.querySelector('[data-auth-links]');
  if (!slot) return;

  if (!supabaseConfigured || !supabase) {
    slot.innerHTML = '<a href="login.html">Masuk</a>';
    return;
  }

  const user = await getCurrentUser();
  if (!user) {
    slot.innerHTML = '<a href="login.html">Masuk</a>';
    return;
  }

  slot.innerHTML = `
    <a href="history.html">Booking Saya</a>
    <button type="button" class="nav-logout" id="logout-button">Keluar</button>
  `;

  slot.querySelector('#logout-button')?.addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('[ShoesKicks] Logout gagal:', error);
      return;
    }
    location.href = 'index.html';
  });
}

export function showNotice(target, message, isError = false) {
  if (!target) return;
  target.textContent = message;
  target.classList.toggle('is-error', isError);
  target.classList.toggle('is-success', !isError);
}
