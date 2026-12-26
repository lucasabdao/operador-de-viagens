import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  'Checklist antes de emitir',
  'Voo atrasou — quais meus direitos?',
  'Vale a pena o Lote Fundador?',
];

const ERROR_FALLBACK = 'Não consegui responder agora. Tente novamente em instantes.';

export default function OperadorChatWidget() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, busy, error, open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(text: string) {
    const content = text.trim().slice(0, 1000);
    if (!content || busy) return;
    const next: ChatTurn[] = [...turns, { role: 'user', content }];
    setTurns(next);
    setDraft('');
    setError('');
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-10) }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as { reply?: unknown; error?: unknown } | null;
      if (!res.ok || !data || typeof data.reply !== 'string' || !data.reply.trim()) {
        setError(data && typeof data.error === 'string' ? data.error : ERROR_FALLBACK);
        return;
      }
      setTurns((prev) => [...prev, { role: 'assistant', content: data.reply as string }]);
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') setError(ERROR_FALLBACK);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function reset() {
    abortRef.current?.abort();
    setTurns([]);
    setDraft('');
    setError('');
    setBusy(false);
  }

  return createPortal(
    <div className="odv-chat no-print">
      {!open && (
        <button
          type="button"
          className="odv-chat-fab"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={false}
          aria-label="Abrir o chat do Operador de Viagens"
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
            <div>
              <h2 id="odv-chat-title">Operador de Viagens</h2>
              <small>Método Erro Zero</small>
            </div>
            <div className="odv-chat-actions">
              <button type="button" className="odv-chat-icon" onClick={reset} aria-label="Recomeçar conversa" title="Recomeçar conversa" data-testid="operador-chat-reset">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7" />
                  <path d="M3 4v5h5" />
                </svg>
              </button>
              <button type="button" className="odv-chat-icon" onClick={() => setOpen(false)} aria-label="Fechar" data-testid="operador-chat-close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </header>

          <div className="odv-chat-list" ref={listRef} aria-live="polite" data-testid="operador-chat-list">
            {turns.length === 0 && (
              <div className="odv-chat-empty">
                <p>Olá, sou o Operador de Viagens. Como posso ajudar na sua próxima viagem?</p>
                <div className="odv-chat-chips">
                  {QUICK_PROMPTS.map((q) => (
                    <button key={q} type="button" className="odv-chat-chip" onClick={() => send(q)} disabled={busy} data-testid="operador-chat-chip">
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} className={'odv-chat-msg ' + t.role} data-testid={'operador-chat-' + t.role}>
                {t.content}
              </div>
            ))}
            {busy && <div className="odv-chat-thinking" data-testid="operador-chat-thinking">Pensando...</div>}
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
              placeholder="Escreva sua pergunta"
              aria-label="Mensagem para o Operador de Viagens"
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
            <button type="submit" className="odv-chat-send" disabled={busy || !draft.trim()} aria-label="Enviar" data-testid="operador-chat-send">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </form>
        </section>
      )}
    </div>,
    document.body,
  );
}
