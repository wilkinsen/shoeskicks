require("dotenv").config({
  path: require("path").resolve(process.cwd(), ".env.local")
});

function extractText(payload) {
  const candidates = [
    payload?.outputs?.[0]?.outputs?.[0]?.results?.message?.text,
    payload?.outputs?.[0]?.outputs?.[0]?.results?.text?.text,
    payload?.outputs?.[0]?.outputs?.[0]?.artifacts?.message,
    payload?.outputs?.[0]?.outputs?.[0]?.outputs?.message,
    payload?.outputs?.[0]?.outputs?.[0]?.results?.message?.data?.text,
    payload?.outputs?.[0]?.outputs?.[0]?.results?.message?.data?.content
  ];
  for (const value of candidates) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { LANGFLOW_BASE_URL, LANGFLOW_FLOW_ID, LANGFLOW_API_KEY } = process.env;
    const missing = [
      !LANGFLOW_BASE_URL && "LANGFLOW_BASE_URL",
      !LANGFLOW_FLOW_ID && "LANGFLOW_FLOW_ID",
      !LANGFLOW_API_KEY && "LANGFLOW_API_KEY"
    ].filter(Boolean);

    if (missing.length) {
      return res.status(500).json({
        error: "Konfigurasi KicksBot belum lengkap.",
        detail: `Variabel belum diisi: ${missing.join(", ")}`
      });
    }

    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const sessionId = typeof req.body?.session_id === "string" ? req.body.session_id : "";
    if (!message) return res.status(400).json({ error: "Pesan tidak boleh kosong." });

    const baseUrl = LANGFLOW_BASE_URL.replace(/\/+$/, "");
    const endpoint = `${baseUrl}/api/v1/run/${encodeURIComponent(LANGFLOW_FLOW_ID)}`;
    const timeoutMs = Math.min(Math.max(Number(process.env.LANGFLOW_TIMEOUT_MS) || 55000, 5000), 120000);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": LANGFLOW_API_KEY },
        body: JSON.stringify({
          input_value: message,
          input_type: "chat",
          output_type: "chat",
          session_id: sessionId,
          tweaks: {}
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Langflow HTTP error:", response.status, payload);
      return res.status(502).json({
        error: "KicksBot tidak dapat menghubungi flow Langflow.",
        detail: `Langflow HTTP ${response.status}. Pastikan Langflow berjalan dan Flow ID/API key benar.`
      });
    }

    const reply = extractText(payload);
    if (!reply) {
      console.error("Langflow response format:", payload);
      return res.status(502).json({
        error: "KicksBot menerima respons, tetapi format jawaban tidak dikenali.",
        detail: "Periksa output node terakhir pada flow Langflow."
      });
    }

    return res.status(200).json({ reply, session_id: payload.session_id || sessionId });
  } catch (error) {
    console.error("ShoesKicks chatbot error:", error);
    return res.status(error.name === "AbortError" ? 504 : 500).json({
      error: error.name === "AbortError" ? "KicksBot terlalu lama merespons." : "Server KicksBot mengalami kesalahan.",
      detail: error.message || "Unknown server error"
    });
  }
};
