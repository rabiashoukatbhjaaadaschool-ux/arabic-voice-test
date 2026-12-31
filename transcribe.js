// The key lives only on the server (Vercel environment variable GROQ_API_KEY)
export default async function handler(req, res) {
  const { audio, type } = req.body || {};
  if (req.method !== 'POST' || typeof audio !== 'string' || audio.length > 700000) return res.status(400).end();
  const auth = { Authorization: `Bearer ${process.env.GROQ_API_KEY}` };
  const base = 'https://api.groq.com/openai/v1/';
  try {
    const list = await (await fetch(base + 'models', { headers: auth })).json();
    const ids = list.data.map(m => m.id).filter(id => /whisper/i.test(id));
    const form = new FormData();
    form.append('file', new Blob([Buffer.from(audio, 'base64')], { type }), String(type).includes('mp4') ? 'a.mp4' : 'a.webm');
    form.append('model', ids.find(id => !/turbo/i.test(id)) || ids[0]);
    form.append('language', 'ar');
    const r = await fetch(base + 'audio/transcriptions', { method: 'POST', headers: auth, body: form });
    if (!r.ok) throw new Error(r.status);
    res.json({ text: (await r.json()).text });
  } catch (error) {
    console.error(error.message);
    res.status(502).end();
  }
}
