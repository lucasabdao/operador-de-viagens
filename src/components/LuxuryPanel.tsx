import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Icon } from './icons';
import {
  luxuryMailtoUrl,
  luxuryWhatsAppUrl,
  paymentsConfig,
} from '../config/payments';

const ROUTES = [
  { region: 'Estados Unidos', note: 'Nova York, Miami, Los Angeles' },
  { region: 'Europa', note: 'Lisboa, Madri, Paris, Londres' },
  { region: 'Oriente Médio', note: 'Doha, Dubai, Abu Dhabi' },
  { region: 'Ásia', note: 'Tóquio, Seul, Singapura' },
];

export default function LuxuryPanel() {
  const [vipOpen, setVipOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const waUrl = luxuryWhatsAppUrl();
  const mailUrl = luxuryMailtoUrl();
  const email = paymentsConfig.contact.email;

  useEffect(() => {
    if (!vipOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setVipOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [vipOpen]);

  function onPrimaryClick(e: MouseEvent<HTMLAnchorElement>) {
    if (waUrl) return;
    e.preventDefault();
    setVipOpen(true);
  }

  return (
    <section className="stack luxury-page" data-testid="luxury-page">
      <div className="plans-hero luxury-hero">
        <span className="eyebrow"><Icon name="plane" size={14} /> Passagens de luxo</span>
        <h1>Primeira Classe e Executiva<br className="br-desk" /> com até 70% de desconto.</h1>
        <p>Cabine premium. Conferência Erro Zero.</p>
      </div>

      <div className="luxury-cta-block" data-testid="luxury-cta-block">
        <div>
          <span className="eyebrow">Atendimento direto</span>
          <h2>Cote com o operador.</h2>
          <p>Rota, datas e cabine.</p>
        </div>
        <div className="luxury-cta-actions">
          {waUrl ? (
            <a
              className="btn btn-primary btn-lg"
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="luxury-whatsapp"
            >
              <Icon name="message" size={18} /> Cotar Primeira Classe no WhatsApp
            </a>
          ) : (
            <a
              className="btn btn-primary btn-lg"
              href={mailUrl ?? '#luxo'}
              onClick={onPrimaryClick}
              data-testid="luxury-whatsapp"
            >
              <Icon name="message" size={18} /> Falar com o operador
            </a>
          )}
          {mailUrl && (
            <a className="btn btn-secondary" href={mailUrl} data-testid="luxury-email">
              Escrever para {email}
            </a>
          )}
        </div>
      </div>

      <div className="luxury-grid" data-testid="luxury-routes">
        {ROUTES.map((route) => (
          <article key={route.region} className="luxury-card">
            <span className="eyebrow">{route.region}</span>
            <p>{route.note}</p>
          </article>
        ))}
      </div>

      <div className="trust">
        <div className="trust-icon"><Icon name="shield" size={26} /></div>
        <div>
          <span className="eyebrow">Conferência Erro Zero</span>
          <h2>Conferido antes de emitir.</h2>
          <p>Nome, regra, conexão e visto.</p>
        </div>
      </div>

      {vipOpen && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setVipOpen(false); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="luxury-vip-title" ref={dialogRef} data-testid="luxury-vip-modal">
            <button type="button" className="icon-round modal-close" onClick={() => setVipOpen(false)} aria-label="Fechar">
              <Icon name="x" size={18} />
            </button>
            <span className="eyebrow"><Icon name="concierge" size={14} /> Atendimento VIP</span>
            <h2 id="luxury-vip-title">Cotar Primeira Classe ou Executiva</h2>
            <p className="modal-lead">
              O WhatsApp do operador ainda não está publicado neste site. Envie a cotação para <strong>{email}</strong> com rota, datas, cabine e número de passageiros. A mensagem já sai preenchida.
            </p>
            {mailUrl && (
              <a className="btn btn-primary btn-block" href={mailUrl} data-testid="luxury-vip-email">
                Pedir cotação por e-mail
              </a>
            )}
            <p className="muted small">Nenhuma cobrança ocorre sem confirmação explícita do valor. Nenhum dado de cartão é solicitado aqui.</p>
          </div>
        </div>
      )}
    </section>
  );
}
