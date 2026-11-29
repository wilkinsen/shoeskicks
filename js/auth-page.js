import { supabase, supabaseConfigured } from './supabase.js';
import { showNotice } from './auth.js';

const form = document.querySelector('#auth-form');
const notice = document.querySelector('#auth-message');
const mode = document.body.dataset.authMode;

function safeNext() {
  const raw = new URLSearchParams(location.search).get('next') || 'index.html';
  // Batasi redirect ke halaman internal website ini.
  if (raw.startsWith('//') || raw.includes('://')) return 'index.html';
  return raw.startsWith('/') ? raw.slice(1) : raw;
}

if (form) {
  form.addEventListener('submit', async event => {
    event.preventDefault();

    if (!supabaseConfigured || !supabase) {
      showNotice(notice, 'Supabase belum siap. Masukkan Publishable key yang benar di js/supabase.js.', true);
      return;
    }

    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;

    try {
      if (mode === 'signup') {
        const fullName = form.elements.full_name.value.trim();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } }
        });
        if (error) throw error;

        if (data.session) {
          showNotice(notice, 'Akun berhasil dibuat. Mengembalikan kamu ke ShoesKicks...');
          setTimeout(() => { location.href = safeNext(); }, 700);
        } else {
          showNotice(notice, 'Pendaftaran berhasil. Periksa email verifikasi, lalu masuk untuk melanjutkan booking.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        location.href = safeNext();
      }
    } catch (error) {
      showNotice(notice, error.message || 'Proses autentikasi gagal.', true);
    } finally {
      submit.disabled = false;
    }
  });
}
