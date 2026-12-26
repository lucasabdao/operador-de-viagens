import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { stripMarkdownForSpeech } from '../lib/operadorChat';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

type Lang = 'pt' | 'en';

const FREE_LIMIT = 3;
const USAGE_KEY = 'odv:robo:usage';
const MEMBER_KEY = 'odv:robo:member';
const LANG_KEY = 'odv:robo:lang';

const COPY = {
  pt: {
    subtitle: 'Método Erro Zero',
    welcome: 'Olá, sou o Robô Operador. Como posso ajudar na sua próxima viagem?',
    chips: ['Checklist antes de emitir', 'Voo atrasou — quais meus direitos?', 'Vale a pena o Lote Fundador?'],
    placeholder: 'Escreva sua pergunta',
    thinking: 'Pensando...',
    error: 'Não consegui responder agora. Tente novamente em instantes.',
    open: 'Abrir o chat do Robô Operador',
    reset: 'Recomeçar conversa',
    close: 'Fechar',
    send: 'Enviar',
    input: 'Mensagem para o Robô Operador',
    voice: 'Voz',
    listen: 'Ouvir',
    stop: 'Parar',
    mic: 'Falar',
    listening: 'Ouvindo...',
    member: 'Já sou membro',
    memberPlaceholder: 'Digite seu código de membro',
    memberSubmit: 'Liberar',
    memberInvalid: 'Código não reconhecido.',
    memberBadge: 'Membro ilimitado',
    signOut: 'Sair',
    paywall: 'Você usou sua palinha grátis de hoje (3 perguntas). No Lote Fundador (R$ 239/ano), o Robô Operador fica ilimitado em texto e voz, além de 50% off no AirTag e advogado parceiro dedicado.',
    cta: 'Liberar Robô ilimitado (Lote Fundador)',
    counter: (n: number) => n + ' de 3 perguntas grátis hoje',
  },
  en: {
    subtitle: 'Zero-Error Method',
    welcome: 'Hi, I am Robô Operador. How can I help with your next trip?',
    chips: ['Pre-booking checklist', 'Flight delayed — my rights?', 'Is the Founder Plan worth it?'],
    placeholder: 'Write your question',
    thinking: 'Thinking...',
    error: 'I could not reply right now. Please try again shortly.',
    open: 'Open the Robô Operador chat',
    reset: 'Restart conversation',
    close: 'Close',
    send: 'Send',
    input: 'Message for Robô Operador',
    voice: 'Voice',
    listen: 'Listen',
    stop: 'Stop',
    mic: 'Speak',
    listening: 'Listening...',
    member: 'Already a member',
    memberPlaceholder: 'Enter member code',
    memberSubmit: 'Unlock',
    memberInvalid: 'Code not recognized.',
    memberBadge: 'Unlimited member',
    signOut: 'Sign out',
    paywall: "You've used today's 3 free questions. With the Founder Plan (R$ 239/yr), you get unlimited Robô Operador in text & voice, plus 50% off Apple AirTag and a dedicated partner lawyer.",
    cta: 'Unlock unlimited Robô (Founder Plan)',
    counter: (n: number) => n + ' of 3 free questions left today',
  },
} as const;

function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

function readUsage(): number {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date !== todayKey()) return 0;
    return Math.max(0, Math.min(FREE_LIMIT, Number(parsed.count) || 0));
  } catch {
    return 0;
  }
}

function writeUsage(count: number) {
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify({ date: todayKey(), count }));
  } catch {
    /* armazenamento indisponível */
  }
}

function readMember(): string {
  try {
    return localStorage.getItem(MEMBER_KEY) || '';
  } catch {
    return '';
  }
}

function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function recognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function OperadorChatWidget() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'pt';
    } catch {
      return 'pt';
    }
  });
  const [used, setUsed] = useState(() => readUsage());
  const [memberCode, setMemberCode] = useState(() => readMember());
  const [memberOpen, setMemberOpen] = useState(false);
  const [memberDraft, setMemberDraft] = useState('');
  const [memberError, setMemberError] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [micOk] = useState(() => Boolean(recognitionCtor()));
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);

  const t = COPY[lang];
  const member = Boolean(memberCode);
  const remaining = Math.max(0, FREE_LIMIT - used);
  const locked = !member && used >= FREE_LIMIT;
  const speechLang = lang === 'en' ? 'en-US' : 'pt-BR';

  useEffect(() => {
    if (!open) {
      stopSpeech();
      return;
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeChat(); };
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, busy, error, open, locked]);

  useEffect(() => () => {
    abortRef.current?.abort();
    stopSpeech();
  }, []);

  function stopSpeech() {
    if (speechSupported()) window.speechSynthesis.cancel();
    setSpeakingIndex(null);
  }

  function speak(text: string, index: number) {
    if (!speechSupported()) return;
    window.speechSynthesis.cancel();
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = speechLang;
    utter.onend = () => setSpeakingIndex((cur) => (cur === index ? null : cur));
    utter.onerror = () => setSpeakingIndex((cur) => (cur === index ? null : cur));
    setSpeakingIndex(index);
    window.speechSynthesis.speak(utter);
  }

  function toggleVoice() {
    if (!speechSupported()) return;
    if (voiceOn) {
      setVoiceOn(false);
      stopSpeech();
      return;
    }
    // Prime speech on the user gesture so iOS Safari allows later playback.
    const prime = new SpeechSynthesisUtterance(' ');
    prime.volume = 0;
    prime.lang = speechLang;
    window.speechSynthesis.speak(prime);
    setVoiceOn(true);
  }

  function closeChat() {
    stopSpeech();
    recogRef.current?.stop();
    setOpen(false);
  }

  function changeLang(next: Lang) {
    setLang(next);
    try { localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
  }

  async function send(text: string) {
    const content = text.trim().slice(0, 1000);
    if (!content || busy || locked) return;
    const next: ChatTurn[] = [...turns, { role: 'user', content }];
    setTurns(next);
    setDraft('');
    setError('');
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const payload: Record<string, unknown> = { messages: next.slice(-10), lang };
      if (memberCode) payload.memberCode = memberCode;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as { reply?: unknown; error?: unknown } | null;
      if (!res.ok || !data || typeof data.reply !== 'string' || !data.reply.trim()) {
        setError(data && typeof data.error === 'string' ? data.error : t.error);
        return;
      }
      const reply = data.reply;
      setTurns((prev) => {
        const updated = [...prev, { role: 'assistant' as const, content: reply }];
        if (voiceOn) speak(reply, updated.length - 1);
        return updated;
      });
      if (!member) {
        const nextUsed = Math.min(FREE_LIMIT, readUsage() + 1);
        writeUsage(nextUsed);
        setUsed(nextUsed);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') setError(t.error);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function reset() {
    abortRef.current?.abort();
    stopSpeech();
    setTurns([]);
    setDraft('');
    setError('');
    setBusy(false);
  }

  async function verifyMember() {
    const code = memberDraft.trim();
    if (!code) return;
    setMemberError('');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_member', memberCode: code }),
      });
      const data = (await res.json().catch(() => null)) as { valid?: unknown } | null;
      if (!data || data.valid !== true) {
        setMemberError(t.memberInvalid);
        return;
      }
      try { localStorage.setItem(MEMBER_KEY, code); } catch { /* ignore */ }
      setMemberCode(code);
      setMemberOpen(false);
      setMemberDraft('');
    } catch {
      setMemberError(t.memberInvalid);
    }
  }

  function signOut() {
    try { localStorage.removeItem(MEMBER_KEY); } catch { /* ignore */ }
    setMemberCode('');
  }

  function goPlans() {
    closeChat();
    if (window.location.hash !== '#planos') window.location.hash = '#planos';
    else window.dispatchEvent(new HashChangeEvent('hashchange'));
  }

  function toggleMic() {
    const Ctor = recognitionCtor();
    if (!Ctor || locked || busy) return;
    if (listening) {
      recogRef.current?.stop();
      return;
    }
    const recog = new Ctor();
    recog.lang = speechLang;
    recog.interimResults = false;
    recog.continuous = false;
    recog.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript?.trim();
      if (said) void send(said);
    };
    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);
    recogRef.current = recog;
    setListening(true);
    try { recog.start(); } catch { setListening(false); }
  }

  const memberForm = memberOpen && !member && (
    <form
      className="odv-chat-member-form"
      onSubmit={(e) => { e.preventDefault(); void verifyMember(); }}
    >
      <input
        value={memberDraft}
        onChange={(e) => setMemberDraft(e.target.value)}
        placeholder={t.memberPlaceholder}
        aria-label={t.memberPlaceholder}
        autoComplete="off"
        data-testid="operador-chat-member-input"
      />
      <button type="submit" data-testid="operador-chat-member-submit">{t.memberSubmit}</button>
    </form>
  );

  return createPortal(
    <div className="odv-chat no-print">
      {!open && (
        <button
          type="button"
          className="odv-chat-fab"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={false}
          aria-label={t.open}
          data-testid="operador-chat-open"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.4-4.2A8 8 0 1 1 21 12z" />
          </svg>
          <span>Robô Operador</span>
        </button>
      )}

      {open && (
        <section className="odv-chat-panel" role="dialog" aria-modal="false" aria-labelledby="odv-chat-title" data-testid="operador-chat-panel">
          <header className="odv-chat-head">
            <div className="odv-chat-title">
              <h2 id="odv-chat-title">Operador de Viagens</h2>
              <small>{t.subtitle}</small>
            </div>
            <div className="odv-chat-actions">
              <div className="odv-chat-lang" role="group" aria-label="PT | EN" data-testid="operador-chat-lang">
                <button type="button" className={lang === 'pt' ? 'active' : ''} onClick={() => changeLang('pt')} aria-pressed={lang === 'pt'}>PT</button>
                <span aria-hidden="true">|</span>
                <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => changeLang('en')} aria-pressed={lang === 'en'}>EN</button>
              </div>
              <button
                type="button"
                className={'odv-chat-voice' + (voiceOn ? ' active' : '')}
                onClick={toggleVoice}
                aria-pressed={voiceOn}
                data-testid="operador-chat-voice"
              >
                {t.voice}
              </button>
              <button type="button" className="odv-chat-icon" onClick={reset} aria-label={t.reset} title={t.reset} data-testid="operador-chat-reset">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7" />
                  <path d="M3 4v5h5" />
                </svg>
              </button>
              <button type="button" className="odv-chat-icon" onClick={closeChat} aria-label={t.close} data-testid="operador-chat-close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </header>

          <div className="odv-chat-list" ref={listRef} aria-live="polite" data-testid="operador-chat-list">
            {turns.length === 0 && (
              <div className="odv-chat-empty">
                <p>{t.welcome}</p>
                <div className="odv-chat-chips">
                  {t.chips.map((q) => (
                    <button key={q} type="button" className="odv-chat-chip" onClick={() => send(q)} disabled={busy || locked} data-testid="operador-chat-chip">
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((turn, i) => (
              <div key={i} className={'odv-chat-row ' + turn.role}>
                <div className={'odv-chat-msg ' + turn.role} data-testid={'operador-chat-' + turn.role}>
                  {turn.content}
                </div>
                {turn.role === 'assistant' && speechSupported() && (
                  <button
                    type="button"
                    className="odv-chat-listen"
                    onClick={() => (speakingIndex === i ? stopSpeech() : speak(turn.content, i))}
                    aria-label={speakingIndex === i ? t.stop : t.listen}
                    data-testid="operador-chat-listen"
                  >
                    {speakingIndex === i ? t.stop : t.listen}
                  </button>
                )}
              </div>
            ))}
            {busy && <div className="odv-chat-thinking" data-testid="operador-chat-thinking">{t.thinking}</div>}
            {error && <div className="odv-chat-error" role="alert" data-testid="operador-chat-error">{error}</div>}
            {locked && (
              <div className="odv-chat-paywall" data-testid="operador-chat-paywall">
                <p>{t.paywall}</p>
                <button type="button" className="odv-chat-cta" onClick={goPlans} data-testid="operador-chat-cta">{t.cta}</button>
                <button type="button" className="odv-chat-member-link" onClick={() => setMemberOpen(true)} data-testid="operador-chat-member">{t.member}</button>
                {memberForm}
                {memberError && <small className="odv-chat-error">{memberError}</small>}
              </div>
            )}
          </div>

          <div className="odv-chat-meta">
            {member ? (
              <span data-testid="operador-chat-member-badge">
                {t.memberBadge}
                <button type="button" className="odv-chat-member-link" onClick={signOut}>{t.signOut}</button>
              </span>
            ) : (
              <span data-testid="operador-chat-counter">{t.counter(remaining)}</span>
            )}
            {!member && !locked && (
              <button type="button" className="odv-chat-member-link" onClick={() => setMemberOpen((v) => !v)} data-testid="operador-chat-member">{t.member}</button>
            )}
          </div>
          {!locked && memberForm}
          {!locked && memberError && <small className="odv-chat-error odv-chat-member-error">{memberError}</small>}

          <form
            className="odv-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              void send(draft);
            }}
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={1000}
              placeholder={t.placeholder}
              aria-label={t.input}
              disabled={busy || locked}
              data-testid="operador-chat-input"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(draft);
                }
              }}
            />
            {micOk && (
              <button
                type="button"
                className={'odv-chat-mic' + (listening ? ' listening' : '')}
                onClick={toggleMic}
                disabled={locked || busy}
                aria-label={listening ? t.listening : t.mic}
                aria-pressed={listening}
                data-testid="operador-chat-mic"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
            )}
            <button type="submit" className="odv-chat-send" disabled={busy || locked || !draft.trim()} aria-label={t.send} data-testid="operador-chat-send">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </form>
          {listening && <div className="odv-chat-listening" data-testid="operador-chat-listening">{t.listening}</div>}
        </section>
      )}
    </div>,
    document.body,
  );
}
