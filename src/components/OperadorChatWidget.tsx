import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { stripMarkdownForSpeech } from '../lib/operadorChat';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

type Lang = 'pt' | 'en';

const LANG_KEY = 'odv:robo:lang';
const OPEN_EVENT = 'odv:open-robo';
const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YAQAAAAAAA==';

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
    speaking: 'Falando...',
    generating: 'Gerando voz...',
    mic: 'Falar',
    listening: 'Ouvindo...',
    fabDesktop: 'Falar com o Robô Operador',
    fabMobile: 'Robô Operador · Voz',
    fabSub: 'Voz IA · Grátis',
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
    speaking: 'Speaking...',
    generating: 'Generating voice...',
    mic: 'Speak',
    listening: 'Listening...',
    fabDesktop: 'Talk to Robô Operador',
    fabMobile: 'Robô Operador · Voice',
    fabSub: 'AI voice · Free',
  },
} as const;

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
  const [voiceOn, setVoiceOn] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [speechPhase, setSpeechPhase] = useState<'idle' | 'loading' | 'speaking'>('idle');
  const [listening, setListening] = useState(false);
  const [micOk] = useState(() => Boolean(recognitionCtor()));
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speakTimerRef = useRef<number | null>(null);
  const speakGenRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);
  const unlockingRef = useRef(false);
  const blobUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;

  const t = COPY[lang];
  const speechLang = lang === 'en' ? 'en-US' : 'pt-BR';

  useEffect(() => {
    const openFromPage = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, openFromPage);
    return () => window.removeEventListener(OPEN_EVENT, openFromPage);
  }, []);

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
  }, [turns, busy, error, open]);

  useEffect(() => {
    if (!speechSupported()) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
  }, []);

  useEffect(() => () => {
    abortRef.current?.abort();
    stopSpeech();
  }, []);

  function pickVoice(langCode: string): SpeechSynthesisVoice | null {
    const voices = voicesRef.current.length ? voicesRef.current : (speechSupported() ? window.speechSynthesis.getVoices() : []);
    if (!voices.length) return null;
    const norm = (value: string) => value.toLowerCase().replace('_', '-');
    const wanted = norm(langCode);
    const prefix = wanted.split('-')[0];
    const preferred = prefix === 'pt' ? 'luciana' : 'samantha';
    const named = voices.find((voice) => voice.name.toLowerCase().includes(preferred) && norm(voice.lang).startsWith(prefix));
    if (named) return named;
    const exact = voices.find((voice) => norm(voice.lang) === wanted);
    if (exact) return exact;
    return voices.find((voice) => norm(voice.lang).startsWith(prefix)) || null;
  }

  function primeSpeech() {
    if (!speechSupported()) return;
    const prime = new SpeechSynthesisUtterance(' ');
    prime.volume = 0;
    prime.rate = 10;
    prime.lang = speechLang;
    const voice = pickVoice(speechLang);
    if (voice) prime.voice = voice;
    utteranceRef.current = prime;
    window.speechSynthesis.speak(prime);
  }

  function getAudio(): HTMLAudioElement {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.setAttribute('playsinline', 'true');
      audioRef.current = audio;
    }
    return audioRef.current;
  }

  function unlockAudio() {
    const audio = getAudio();
    if (audioUnlockedRef.current || unlockingRef.current) return;
    unlockingRef.current = true;
    const gen = speakGenRef.current;
    try {
      audio.src = SILENT_WAV;
      const played = audio.play();
      const done = () => {
        unlockingRef.current = false;
        audioUnlockedRef.current = true;
        if (speakGenRef.current === gen) {
          try { audio.pause(); } catch { /* ignore */ }
        }
      };
      if (played && typeof played.then === 'function') {
        played.then(done).catch(() => { unlockingRef.current = false; });
      } else {
        done();
      }
    } catch {
      unlockingRef.current = false;
    }
  }

  function revokeBlob() {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }

  function stopSpeech() {
    speakGenRef.current += 1;
    if (speakTimerRef.current != null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try { audio.pause(); } catch { /* ignore */ }
    }
    revokeBlob();
    if (speechSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setSpeakingIndex(null);
    setSpeechPhase('idle');
  }

  function speakWithBrowser(clean: string, index: number, gen: number) {
    if (!speechSupported()) {
      if (speakGenRef.current === gen) {
        setSpeakingIndex(null);
        setSpeechPhase('idle');
      }
      return;
    }
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = speechLang;
    const voice = pickVoice(speechLang);
    if (voice) utter.voice = voice;
    utter.onend = () => {
      if (utteranceRef.current === utter) utteranceRef.current = null;
      if (speakGenRef.current !== gen) return;
      setSpeakingIndex((cur) => (cur === index ? null : cur));
      setSpeechPhase('idle');
    };
    utter.onerror = () => {
      if (utteranceRef.current === utter) utteranceRef.current = null;
      if (speakGenRef.current !== gen) return;
      setSpeakingIndex((cur) => (cur === index ? null : cur));
      setSpeechPhase('idle');
    };
    utteranceRef.current = utter;
    setSpeakingIndex(index);
    setSpeechPhase('speaking');

    const start = () => {
      if (speakGenRef.current !== gen) return;
      try { window.speechSynthesis.resume(); } catch { /* iOS may not expose resume */ }
      window.speechSynthesis.speak(utter);
    };

    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
      speakTimerRef.current = window.setTimeout(start, 80);
    } else {
      start();
    }
  }

  async function speak(text: string, index: number) {
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;
    unlockAudio();
    stopSpeech();
    const gen = speakGenRef.current;
    setSpeakingIndex(index);
    setSpeechPhase('loading');
    const controller = new AbortController();
    ttsAbortRef.current = controller;
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, lang: langRef.current }),
        signal: controller.signal,
      });
      if (speakGenRef.current !== gen) return;
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !type.includes('audio')) {
        speakWithBrowser(clean, index, gen);
        return;
      }
      const blob = await res.blob();
      if (speakGenRef.current !== gen) return;
      if (!blob.size) {
        speakWithBrowser(clean, index, gen);
        return;
      }
      const url = URL.createObjectURL(blob);
      revokeBlob();
      blobUrlRef.current = url;
      const audio = getAudio();
      audio.onended = () => {
        if (speakGenRef.current !== gen) return;
        revokeBlob();
        setSpeakingIndex((cur) => (cur === index ? null : cur));
        setSpeechPhase('idle');
      };
      audio.onerror = () => {
        if (speakGenRef.current !== gen) return;
        revokeBlob();
        speakWithBrowser(clean, index, gen);
      };
      audio.src = url;
      setSpeechPhase('speaking');
      try {
        await audio.play();
      } catch {
        if (speakGenRef.current !== gen) return;
        speakWithBrowser(clean, index, gen);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (speakGenRef.current !== gen) return;
      speakWithBrowser(clean, index, gen);
    } finally {
      if (ttsAbortRef.current === controller) ttsAbortRef.current = null;
    }
  }

  function toggleVoice() {
    unlockAudio();
    if (voiceOn) {
      setVoiceOn(false);
      stopSpeech();
      return;
    }
    // Prime speech on the user gesture so iOS Safari allows later playback.
    primeSpeech();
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
    window.dispatchEvent(new CustomEvent('odv:robo-lang', { detail: next }));
  }

  async function send(text: string) {
    const content = text.trim().slice(0, 1000);
    if (!content || busy) return;
    unlockAudio();
    if (voiceOn && speechSupported()) primeSpeech();
    const next: ChatTurn[] = [...turns, { role: 'user', content }];
    setTurns(next);
    setDraft('');
    setError('');
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const payload: Record<string, unknown> = { messages: next.slice(-10), lang };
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
      const replyIndex = turns.length + 1;
      setTurns((prev) => [...prev, { role: 'assistant' as const, content: reply }]);
      setBusy(false);
      if (voiceOn) void speak(reply, replyIndex);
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

  function toggleMic() {
    const Ctor = recognitionCtor();
    if (!Ctor || busy) return;
    if (listening) {
      recogRef.current?.stop();
      return;
    }
    unlockAudio();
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

  return createPortal(
    <div className="odv-chat no-print">
      {!open && (
        <button
          type="button"
          className="odv-chat-fab"
          onClick={() => { unlockAudio(); setOpen(true); }}
          aria-haspopup="dialog"
          aria-expanded={false}
          aria-label={t.open}
          data-testid="operador-chat-open"
        >
          <span className="odv-chat-live" aria-hidden="true" />
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v10" />
            <path d="M8 7v2a4 4 0 0 0 8 0V7" />
            <path d="M5 11a7 7 0 0 0 14 0" />
            <path d="M12 18v3" />
            <path d="M19 4.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
          </svg>
          <span className="odv-chat-fab-copy">
            <span className="odv-chat-fab-desktop">{t.fabDesktop}</span>
            <span className="odv-chat-fab-mobile">{t.fabMobile}</span>
            <small className="odv-chat-fab-sub">{t.fabSub}</small>
          </span>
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
                    <button key={q} type="button" className="odv-chat-chip" onClick={() => send(q)} disabled={busy} data-testid="operador-chat-chip">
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
                {turn.role === 'assistant' && (
                  <button
                    type="button"
                    className="odv-chat-listen"
                    onClick={() => {
                      unlockAudio();
                      if (speakingIndex === i) stopSpeech();
                      else void speak(turn.content, i);
                    }}
                    aria-label={speakingIndex === i ? t.stop : t.listen}
                    data-testid="operador-chat-listen"
                  >
                    {speakingIndex === i
                      ? (speechPhase === 'loading' ? t.generating : t.speaking + ' · ' + t.stop)
                      : t.listen}
                  </button>
                )}
              </div>
            ))}
            {busy && <div className="odv-chat-thinking" data-testid="operador-chat-thinking">{t.thinking}</div>}
            {error && <div className="odv-chat-error" role="alert" data-testid="operador-chat-error">{error}</div>}
          </div>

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
              disabled={busy}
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
                disabled={busy}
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
            <button type="submit" className="odv-chat-send" disabled={busy || !draft.trim()} aria-label={t.send} data-testid="operador-chat-send">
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
