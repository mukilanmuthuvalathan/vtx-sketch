// Vercel Serverless Function: Zero-API text-to-speech MP3 synthesizer for VTX Sketch
// Splits long text cleanly at sentence/word boundaries and returns real audio/mpeg bytes.

function splitIntoChunks(text, maxLen = 175) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const chunks = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxLen) {
      cur += ' ' + w;
    } else {
      chunks.push(cur);
      cur = w;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const body = req.method === 'POST' ? req.body || {} : req.query || {};
    const text = String(body.text || '').trim();
    const lang = /^[a-z]{2}(-[A-Z]{2})?$/.test(String(body.lang || ''))
      ? String(body.lang)
      : 'en';

    if (!text) {
      return res.status(400).json({ error: 'Missing text parameter' });
    }

    const chunks = splitIntoChunks(text.slice(0, 1500), 175);
    const buffers = [];

    for (const chunk of chunks) {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
        lang
      )}&q=${encodeURIComponent(chunk)}`;

      const upstream = await fetch(ttsUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });

      if (!upstream.ok) {
        return res.status(502).json({ error: `TTS upstream HTTP ${upstream.status}` });
      }
      const arr = await upstream.arrayBuffer();
      buffers.push(Buffer.from(arr));
    }

    const merged = Buffer.concat(buffers);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(merged);
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
