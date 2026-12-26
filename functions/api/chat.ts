import {
  CHAT_FALLBACK_MODEL,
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

async function runModel(ai: AiBinding, model: string, messages: ChatMessage[], lang: ChatLang): Promise<string> {
  const output = await ai.run(model, {
    messages: [
      { role: 'system', content: OPERADOR_SYSTEM_PROMPT + '\n\n' + languageInstruction(lang) },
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

  if (!env.AI || typeof env.AI.run !== 'function') {
    return json({ error: lang === 'en' ? 'The assistant is unavailable right now. Please try again shortly or write to direto@operadordeviagens.com.' : 'O Operador está indisponível agora. Tente de novo em instantes ou escreva para direto@operadordeviagens.com.' }, 503);
  }

  let model = CHAT_PRIMARY_MODEL;
  let reply = '';
  try {
    reply = await runModel(env.AI, model, sanitized.messages, lang);
  } catch {
    reply = '';
  }

  if (!reply) {
    model = CHAT_FALLBACK_MODEL;
    try {
      reply = await runModel(env.AI, model, sanitized.messages, lang);
    } catch {
      reply = '';
    }
  }

  if (!reply) {
    return json({ error: lang === 'en' ? 'I could not reply right now. Please try again shortly.' : 'Não consegui responder agora. Tente novamente em instantes.' }, 502);
  }

  const memberCode = readMemberCode(body);
  const member = memberCode ? verifyMemberCode(memberCode, env.MEMBER_ACCESS_CODES) : false;
  return json({ reply, model, lang, member });
}
