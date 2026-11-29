(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const rupiah = value => new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  }).format(value);

  // Mobile navigation
  const menuButton = $("#menu-toggle");
  const nav = $("#main-nav");
  menuButton?.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Tutup navigasi" : "Buka navigasi");
    menuButton.textContent = isOpen ? "×" : "☰";
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
    if (menuButton) menuButton.textContent = "☰";
  }));

  // Booking catalogue: values follow the prices currently displayed on the page.
  const prices = {
    "Fast Cleaning": 35000,
    "Deep Cleaning": 60000,
    "Whitening Treatment": 55000,
    "Unyellowing Treatment": 75000,
    "Suede & Nubuck Care": 65000,
    "Leather Care": 70000
  };

  const form = $("#booking-form");
  const serviceSelect = $("#service-select");
  const quantityInput = $("#shoe-qty");
  const estimate = $("#booking-estimate");
  const estimateNote = $("#estimate-note");
  const message = $("#form-message");
  const result = $("#booking-result");
  const summary = $("#booking-summary");
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  const todayString = today.toISOString().slice(0, 10);
  const dateInput = $("#booking-date");
  if (dateInput) dateInput.min = todayString;

  function calculateTotal() {
    const service = serviceSelect?.value || "";
    const qty = Math.max(1, Math.min(10, Number(quantityInput?.value || 1)));
    const unitPrice = prices[service];
    if (!unitPrice) {
      estimate.textContent = "—";
      estimateNote.textContent = "Pilih layanan untuk melihat estimasi.";
      return null;
    }
    const total = unitPrice * qty;
    estimate.textContent = rupiah(total);
    estimateNote.textContent = `${rupiah(unitPrice)} × ${qty} pasang`;
    return { unitPrice, qty, total };
  }

  serviceSelect?.addEventListener("change", calculateTotal);
  quantityInput?.addEventListener("input", calculateTotal);

  // Select a service from the service cards and move to the booking form.
  document.querySelectorAll(".choose-service").forEach(button => {
    button.addEventListener("click", () => {
      if (serviceSelect) {
        serviceSelect.value = button.dataset.service || "";
        calculateTotal();
      }
      $("#booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
      serviceSelect?.focus({ preventScroll: true });
    });
  });

  function showMessage(text, type = "") {
    message.textContent = text;
    message.className = `form-message ${type}`.trim();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  form?.addEventListener("submit", event => {
    event.preventDefault();
    showMessage("");

    if (!form.checkValidity()) {
      form.reportValidity();
      showMessage("Mohon periksa kembali kolom yang wajib diisi.", "error");
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const phone = data.phone.replace(/[^\d+]/g, "");
    if (!/^\+?\d{9,16}$/.test(phone)) {
      $("#customer-phone").setCustomValidity("Masukkan nomor WhatsApp yang valid (9–16 digit).");
      $("#customer-phone").reportValidity();
      $("#customer-phone").setCustomValidity("");
      return;
    }

    const price = calculateTotal();
    if (!price) {
      showMessage("Pilih layanan terlebih dahulu.", "error");
      serviceSelect.focus();
      return;
    }

    const booking = {
      bookingId: `SK-${Date.now().toString().slice(-8)}`,
      createdAt: new Date().toISOString(),
      ...data,
      phone,
      quantity: price.qty,
      unitPrice: price.unitPrice,
      total: price.total,
      status: "Menunggu konfirmasi"
    };

    // Local browser storage is for prototype/demo only; this is not a server-side booking.
    try {
      const saved = JSON.parse(localStorage.getItem("shoeskicks_booking_requests") || "[]");
      saved.unshift(booking);
      localStorage.setItem("shoeskicks_booking_requests", JSON.stringify(saved.slice(0, 20)));
    } catch (error) {
      console.warn("Booking could not be saved in browser storage:", error);
    }

    summary.innerHTML = `
      <div><span>ID permintaan</span><strong>${escapeHtml(booking.bookingId)}</strong></div>
      <div><span>Nama</span><strong>${escapeHtml(booking.name)}</strong></div>
      <div><span>WhatsApp</span><strong>${escapeHtml(booking.phone)}</strong></div>
      <div><span>Sepatu</span><strong>${escapeHtml(booking.shoe)}</strong></div>
      <div><span>Material</span><strong>${escapeHtml(booking.material || "Belum dipilih")}</strong></div>
      <div><span>Layanan</span><strong>${escapeHtml(booking.service)}</strong></div>
      <div><span>Jumlah</span><strong>${booking.quantity} pasang</strong></div>
      <div><span>Tanggal rencana</span><strong>${escapeHtml(booking.date)}${booking.time ? " · " + escapeHtml(booking.time) : ""}</strong></div>
      <div><span>Estimasi biaya</span><strong>${rupiah(booking.total)}</strong></div>
      <div><span>Catatan</span><strong>${escapeHtml(booking.notes || "-")}</strong></div>
      <div><span>Status</span><strong class="status-pending">Menunggu konfirmasi</strong></div>
    `;
    $("#booking-result-text").textContent = `Terima kasih, ${booking.name}. Berikut ringkasan permintaan kamu.`;
    result.hidden = false;
    form.hidden = true;
    result.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  $("#new-booking")?.addEventListener("click", () => {
    form.reset();
    form.hidden = false;
    result.hidden = true;
    calculateTotal();
    $("#booking")?.scrollIntoView({ behavior: "smooth" });
  });

  $("#print-booking")?.addEventListener("click", () => window.print());

  // Open the existing chatbot UI; chatbot implementation itself is intentionally unchanged.
  const openBot = () => {
    const panel = $("#chat-panel");
    if (panel) panel.hidden = false;
    $("#chat-message")?.focus();
  };
  $("#open-bot")?.addEventListener("click", openBot);
  $("#footer-chat")?.addEventListener("click", openBot);

  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
  calculateTotal();
})();