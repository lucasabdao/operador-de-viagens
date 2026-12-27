interface Env {
  XAI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const VOICE_ID = 'eve';
const MAX_CHARS = 900;
const MAX_BODY_CHARS = 20_000;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...CORS_HEADERS, ...extra } });
}

export function sanitizeTtsText(input: unknown): string {
  if (typeof input !== 'string') return '';
  let text = input
    .replace(/\u0060\u0060\u0060[\s\S]*?\u0060\u0060\u0060/g, ' ')
    .replace(/\u0060([^\u0060]*)\u0060/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/[*_~#>`]+/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/[\uFE0F\u200D]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS);
    const cut = text.lastIndexOf(' ');
    if (cut > 600) text = text.slice(0, cut);
    text = text.trim();
  }
  return text;
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: { ...CORS_HEADERS, 'Cache-Control': 'no-store' } });
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  let body: { text?: unknown; lang?: unknown; voice_id?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) return json({ error: 'text_too_long' }, 400);
    body = JSON.parse(raw) as { text?: unknown; lang?: unknown; voice_id?: unknown };
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }

  const text = sanitizeTtsText(body && body.text);
  if (!text) return json({ error: 'empty_text' }, 400);

  const key = typeof env.XAI_API_KEY === 'string' ? env.XAI_API_KEY.trim() : '';
  if (!key) return json({ error: 'tts_not_configured' }, 503);

  const lang = body.lang === 'en' ? 'en' : 'pt-BR';
  const requested = typeof body.voice_id === 'string' ? body.voice_id.trim().toLowerCase() : '';
  const voice = requested === VOICE_ID ? VOICE_ID : VOICE_ID;

  let upstream: Response;
  try {
    upstream = await fetch('https://api.x.ai/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, voice_id: voice, language: lang }),
    });
  } catch {
    return json({ error: 'tts_unavailable' }, 502);
  }

  if (!upstream.ok) return json({ error: 'tts_unavailable' }, 502);
  const audio = await upstream.arrayBuffer();
  if (!audio.byteLength) return json({ error: 'tts_unavailable' }, 502);

  return new Response(audio, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

export async function onRequest(context: PagesContext): Promise<Response> {
  if (context.request.method === 'OPTIONS') return onRequestOptions();
  if (context.request.method === 'POST') return onRequestPost(context);
  return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST, OPTIONS' });
}
