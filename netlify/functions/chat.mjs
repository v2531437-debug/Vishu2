const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
const reply = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

export const handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405, { error: "Use POST." });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return reply(500, { error: "GEMINI_API_KEY सेट नहीं है।" });

  try {
    const { contents } = JSON.parse(event.body || "{}");
    if (!Array.isArray(contents) || !contents.length) return reply(400, { error: "सवाल खाली है।" });

    let status = 500, error = "Gemini से जवाब नहीं मिला।";
    for (const model of MODELS) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({ contents: contents.slice(-21) })
      });
      const data = await res.json();
      if (res.ok) {
        const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
        return reply(200, { reply: text || "जवाब नहीं मिला, सवाल बदलकर पूछें।" });
      }
      status = res.status;
      error = data.error?.message || error;
      if (![404, 429, 503].includes(status)) break;
    }
    return reply(status, { error });
  } catch (err) {
    return reply(500, { error: err.message });
  }
};
