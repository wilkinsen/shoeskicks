// Script navigasi dan interaksi umum. Booking/catalog ditangani oleh booking.js.
(() => {
  const menuButton = document.querySelector('#menu-toggle');
  const nav = document.querySelector('#main-nav');

  menuButton?.addEventListener('click', () => {
    const open = nav?.classList.toggle('open') || false;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.textContent = open ? '×' : '☰';
  });

  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    if (menuButton) menuButton.textContent = '☰';
  }));

  const date = document.querySelector('#booking-date');
  if (date) {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    date.min = today.toISOString().slice(0, 10);
  }

  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();

  const openChat = () => {
    const panel = document.querySelector('#chat-panel');
    if (panel) panel.hidden = false;
    document.querySelector('#chat-message')?.focus();
  };
  document.querySelector('#open-bot')?.addEventListener('click', openChat);
  document.querySelector('#footer-chat')?.addEventListener('click', openChat);
})();
