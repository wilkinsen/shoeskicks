(() => {
  const panel = document.querySelector("#chat-panel");
  const toggle = document.querySelector("#chat-toggle");
  const close = document.querySelector("#chat-close");
  const form = document.querySelector("#chat-form");
  const input = document.querySelector("#chat-message");
  const messages = document.querySelector("#chat-messages");
  const send = document.querySelector("#chat-send");
  if (!panel || !toggle || !form || !input || !messages) return;

  const storageKey = "shoeskicks_chat_session_v1";
  let sessionId = "";
  try {
    sessionId = sessionStorage.getItem(storageKey) || "";
    if (!sessionId) {
      sessionId = (crypto.randomUUID ? crypto.randomUUID() : `sk-${Date.now()}-${Math.random().toString(16).slice(2)}`);
      sessionStorage.setItem(storageKey, sessionId);
    }
  } catch {
    sessionId = `sk-${Date.now()}`;
  }

  function addMessage(text, role) {
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${role}`;
    bubble.textContent = text;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
    return bubble;
  }

  function setBusy(busy) {
    send.disabled = busy;
    input.disabled = busy;
    send.textContent = busy ? "..." : "Kirim";
  }

  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) input.focus();
  });
  close?.addEventListener("click", () => { panel.hidden = true; });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || send.disabled) return;

    addMessage(message, "user");
    input.value = "";
    setBusy(true);
    const loading = addMessage("KicksBot sedang mengetik…", "bot loading");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, session_id: sessionId })
      });
      const data = await response.json().catch(() => ({}));
      loading.remove();

      if (!response.ok) {
        addMessage([data.error, data.detail].filter(Boolean).join(" "), "bot");
        if (data.detail) console.error("KicksBot detail:", data.detail);
      } else {
        addMessage(data.reply || "Maaf, jawaban belum tersedia.", "bot");
      }
    } catch (error) {
      loading.remove();
      addMessage("Tidak dapat terhubung ke server. Periksa koneksi internet dan coba kembali.", "bot");
      console.error(error);
    } finally {
      setBusy(false);
      input.focus();
    }
  });
})();
