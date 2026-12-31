import { useEffect, useState } from 'react';
import { partnerLink, recommendedPartners, type RecommendedPartner } from '../config/partners';
import { Icon } from './icons';

type CopyState = 'idle' | 'ok' | 'fail';

function PartnerCard({ partner }: { partner: RecommendedPartner }) {
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const website = partnerLink(partner.website);
  const instagram = partnerLink(partner.instagram);
  const whatsapp = partnerLink(partner.whatsappUrl);

  useEffect(() => {
    if (copyState === 'idle') return;
    const t = window.setTimeout(() => setCopyState('idle'), 2500);
    return () => window.clearTimeout(t);
  }, [copyState]);

  async function copyCoupon() {
    const code = partner.coupon.code;
    try {
      await navigator.clipboard.writeText(code);
      setCopyState('ok');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        setCopyState(ok ? 'ok' : 'fail');
      } catch {
        setCopyState('fail');
      }
    }
  }

  return (
    <article className="partner-card" data-testid={'partner-' + partner.id}>
      <header className="partner-head">
        <span className="eyebrow partner-badge" data-testid="partner-badge">
          <Icon name="award" size={14} /> {partner.badge}
        </span>
        <div className="partner-title">
          <h2>{partner.name}</h2>
          {instagram ? (
            <a className="partner-handle" href={instagram} target="_blank" rel="noopener noreferrer" data-testid="partner-instagram">
              {partner.handle}
            </a>
          ) : (
            <span className="partner-handle">{partner.handle}</span>
          )}
        </div>
        <p className="partner-region"><Icon name="route" size={15} /> <span>{partner.region}</span></p>
      </header>

      <div className="partner-body">
        <ul className="premium-brands" aria-label="Marcas e experiências">
          {partner.brands.map((brand) => {
            const href = partnerLink(brand.href);
            if (!href) return null;
            return (
              <li key={brand.id}>
                <a
                  className="premium-brand"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={'premium-brand-' + brand.id}
                >
                  <strong>{brand.name}</strong>
                  <span>{brand.line}</span>
                </a>
              </li>
            );
          })}
        </ul>

        <div className="partner-coupon" data-testid="partner-coupon">
          <div className="partner-coupon-row">
            <span className="partner-coupon-label">Cupom</span>
            <code className="partner-coupon-code" data-testid="partner-coupon-code">{partner.coupon.code}</code>
            <button type="button" className="btn btn-sm partner-coupon-btn" onClick={copyCoupon} data-testid="partner-coupon-copy">
              <Icon name={copyState === 'ok' ? 'check' : 'copy'} size={15} />
              {copyState === 'ok' ? 'Copiado!' : 'Copiar cupom ' + partner.coupon.code}
            </button>
          </div>
          <p className="partner-coupon-note">{partner.coupon.note}</p>
          <span className="sr-only" role="status" aria-live="polite">
            {copyState === 'ok' ? 'Cupom ' + partner.coupon.code + ' copiado' : copyState === 'fail' ? 'Não foi possível copiar. Copie o código ' + partner.coupon.code + ' manualmente.' : ''}
          </span>
          {copyState === 'fail' && <p className="muted small">Não foi possível copiar automaticamente. Copie o código {partner.coupon.code} manualmente.</p>}
        </div>

        <div className="partner-actions">
          {whatsapp && (
            <a className="btn btn-primary" href={whatsapp} target="_blank" rel="noopener noreferrer" data-testid="partner-whatsapp">
              <Icon name="message" size={17} /> Falar no WhatsApp
            </a>
          )}
          {website && (
            <a className="btn btn-secondary" href={website} target="_blank" rel="noopener noreferrer" data-testid="partner-website">
              Visitar site <Icon name="arrowUpRight" size={15} />
            </a>
          )}
        </div>
        {whatsapp && <p className="partner-wa muted small">WhatsApp {partner.whatsappDisplay}</p>}

        <p className="partner-disclaimer" data-testid="partner-disclaimer">
          <Icon name="shield" size={15} /> <span>{partner.disclaimer}</span>
        </p>
      </div>
    </article>
  );
}

export default function PartnerSpotlight() {
  if (recommendedPartners.length === 0) return null;
  return (
    <section className="partner-section premium-page" aria-labelledby="partner-section-title" data-testid="partner-section">
      <div className="page-lead">
        <h1 id="partner-section-title">Premium.</h1>
        <p className="muted">Parceiro Recomendado. Miami e Orlando.</p>
      </div>
      {recommendedPartners.map((p) => (
        <PartnerCard key={p.id} partner={p} />
      ))}
    </section>
  );
}
