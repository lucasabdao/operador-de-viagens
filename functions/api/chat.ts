import {
  CHAT_FALLBACK_MODEL,
  CHAT_GROK_MODEL,
  CHAT_PRIMARY_MODEL,
  OPERADOR_SYSTEM_PROMPT,
  extractAssistantText,
  isMemberVerifyRequest,
  languageInstruction,
  parseChatLang,
  readMemberCode,
  sanitizeChatPayload,
  tidyReply,
  verifyMemberCode,
  type ChatLang,
  type ChatMessage,
} from '../../src/lib/operadorChat';

interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

interface Env {
  AI?: AiBinding;
  MEMBER_ACCESS_CODES?: string;
  XAI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const MAX_BODY_CHARS = 40_000;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

function systemPrompt(lang: ChatLang): string {
  return OPERADOR_SYSTEM_PROMPT + '\n\n' + languageInstruction(lang);
}

async function runGrok(apiKey: string, messages: ChatMessage[], lang: ChatLang): Promise<string> {
  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: CHAT_GROK_MODEL,
      messages: [
        { role: 'system', content: systemPrompt(lang) },
        ...messages,
      ],
      max_tokens: 180,
      temperature: 0.45,
      stream: false,
    }),
  });
  if (!response.ok) return '';
  const data = await response.json().catch(() => null);
  return tidyReply(extractAssistantText(data));
}

async function runModel(ai: AiBinding, model: string, messages: ChatMessage[], lang: ChatLang): Promise<string> {
  const output = await ai.run(model, {
    messages: [
      { role: 'system', content: systemPrompt(lang) },
      ...messages,
    ],
    max_tokens: 550,
    temperature: 0.35,
  });
  return tidyReply(extractAssistantText(output));
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (request.method !== 'POST') {
    return json({ error: 'Método não permitido. Use POST.' }, 405, { Allow: 'POST' });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return json({ error: 'Mensagem muito longa.' }, 400);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Não consegui ler a mensagem. Tente novamente.' }, 400);
  }

  if (isMemberVerifyRequest(body)) {
    const valid = verifyMemberCode(readMemberCode(body), env.MEMBER_ACCESS_CODES);
    return json({ valid });
  }

  const lang = parseChatLang(body);
  const sanitized = sanitizeChatPayload(body);
  if (!sanitized.ok) return json({ error: sanitized.error }, 400);

  const xaiKey = typeof env.XAI_API_KEY === 'string' ? env.XAI_API_KEY.trim() : '';
  let model = '';
  let reply = '';

  if (xaiKey) {
    model = CHAT_GROK_MODEL;
    try {
      reply = await runGrok(xaiKey, sanitized.messages, lang);
    } catch {
      reply = '';
    }
  }

  const ai = env.AI;
  if (!reply && ai && typeof ai.run === 'function') {
    model = CHAT_PRIMARY_MODEL;
    try {
      reply = await runModel(ai, model, sanitized.messages, lang);
    } catch {
      reply = '';
    }
    if (!reply) {
      model = CHAT_FALLBACK_MODEL;
      try {
        reply = await runModel(ai, model, sanitized.messages, lang);
      } catch {
        reply = '';
      }
    }
  }

  if (!reply) {
    if (!xaiKey && (!ai || typeof ai.run !== 'function')) {
      return json({ error: lang === 'en' ? 'The assistant is unavailable right now. Please try again shortly or write to direto@operadordeviagens.com.' : 'O Operador está indisponível agora. Tente de novo em instantes ou escreva para direto@operadordeviagens.com.' }, 503);
    }
    return json({ error: lang === 'en' ? 'I could not reply right now. Please try again shortly.' : 'Não consegui responder agora. Tente novamente em instantes.' }, 502);
  }

  const memberCode = readMemberCode(body);
  const member = memberCode ? verifyMemberCode(memberCode, env.MEMBER_ACCESS_CODES) : false;
  return json({ reply, model, lang, member });
}
