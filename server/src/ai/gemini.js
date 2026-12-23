export async function askGemini(system, user, { maxTokens = 300, timeout = 4000 } = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': process.env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { maxOutputTokens: maxTokens },
    }),
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);

  const data = await res.json();
  // Gemini's own safety filter can refuse abusive input
  if (data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason === 'SAFETY') {
    return 'BLOCK';
  }
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
}