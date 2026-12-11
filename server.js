import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasEnvKey: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/openrouter/chat', async (req, res) => {
  const headerKey = req.headers['x-openrouter-key'];
  const apiKey = (typeof headerKey === 'string' && headerKey.trim()) || process.env.OPENROUTER_API_KEY?.trim();

  if (!apiKey) {
    return res.status(401).json({
      error: 'Missing OpenRouter API key. Add it in Settings or set OPENROUTER_API_KEY in .env.',
    });
  }

  const { model, messages, temperature = 0.1, max_tokens = 4096, response_format } = req.body || {};

  if (!model || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Request must include "model" and non-empty "messages" array.' });
  }

  const callUpstream = async (targetModel) => {
    const payload = {
      model: targetModel,
      messages,
      temperature,
      max_tokens,
    };
    if (response_format) {
      payload.response_format = response_format;
    }
    const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(35000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'AutoAxis Root-Cause Summariser',
      },
      body: JSON.stringify(payload),
    });
    const data = await upstream.json();
    return { upstream, data };
  };

  const start = performance.now();
  try {
    let { upstream, data } = await callUpstream(model);

    // If a specific :free provider fails or rate-limits, automatically fall back to openrouter/free
    if (!upstream.ok && model.endsWith(':free') && model !== 'openrouter/free') {
      const retry = await callUpstream('openrouter/free');
      if (retry.upstream.ok) {
        upstream = retry.upstream;
        data = retry.data;
      }
    }

    const latencyMs = Math.round(performance.now() - start);

    if (!upstream.ok) {
      const rawDetail = data?.error?.metadata?.raw ? ` (${data.error.metadata.raw})` : '';
      return res.status(upstream.status).json({
        error: `${data?.error?.message || `OpenRouter HTTP ${upstream.status}`}${rawDetail}`,
        details: data,
        latencyMs,
      });
    }

    const content = data?.choices?.[0]?.message?.content ?? '';
    return res.json({
      content,
      model: data?.model || model,
      usage: data?.usage || null,
      latencyMs,
    });
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to reach OpenRouter API',
      latencyMs,
    });
  }
});

app.listen(PORT, () => {
  console.log(`AutoAxis OpenRouter proxy running at http://localhost:${PORT}`);
});
