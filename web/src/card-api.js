import '../../site/card-analysis.js';

const { local, normalize, thumbnailData } = globalThis.TheiaCardAnalysis;
const MAX_BODY = 126_000;
const json = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});

async function readPayload(request) {
  if (!request.body || Number(request.headers.get('Content-Length')) > MAX_BODY) return null;
  const reader = request.body.getReader();
  let content = '';
  let length = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY) {
        void reader.cancel().catch(() => {});
        return null;
      }
      content += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(content + decoder.decode());
    return data && typeof data === 'object' && !Array.isArray(data) ? data : false;
  } catch {
    return false;
  } finally {
    reader.releaseLock();
  }
}

export async function analyzeCardRequest(request, env) {
  const url = new URL(request.url);
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const origin = request.headers.get('Origin');
  const site = request.headers.get('Sec-Fetch-Site');
  if ((origin && origin !== url.origin) || (site && site !== 'same-origin')) return json({ error: 'origin' }, 403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json({ error: 'content_type' }, 415);
  }
  const input = await readPayload(request);
  if (input === null) return json({ error: 'size' }, 413);
  if (!input) return json({ error: 'json' }, 400);
  const details = normalize(input);
  const image = thumbnailData(input.thumbnail);
  let hints = null;
  if (image && origin === url.origin && typeof env?.analyzeCardImage === 'function') {
    try {
      hints = await env.analyzeCardImage(image);
    } catch {
      // The built-in recommendation still works without a running local model.
    }
  }
  return json({ ...local(details, hints), source: hints ? 'ollama' : 'api' });
}
