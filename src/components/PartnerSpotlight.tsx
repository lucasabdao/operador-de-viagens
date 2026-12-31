import { useEffect, useState } from 'react';
import { partnerLink, recommendedPartners, type RecommendedPartner } from '../config/partners';
import { Icon } from './icons';

type CopyState = 'idle' | 'ok' | 'fail';

function PartnerCard({ partner }: { partner: RecommendedPartner }) {
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const instagram = partnerLink(partner.instagram);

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
    <article className="premium-hero" data-testid={'partner-' + partner.id}>
      <div className="premium-hero-media">
        <img src="/images/hero-asa-nuvens.webp" alt="" width={1280} height={853} data-testid="premium-hero-image" />
        <div className="premium-hero-copy">
          <h1 id="partner-section-title">{partner.name}</h1>
          <p>Carros e iates de luxo em Miami e Orlando.</p>
        </div>
      </div>
      <div className="premium-hero-body">
        <div className="premium-hero-coupon" data-testid="partner-coupon">
          <div>
            <span className="premium-hero-coupon-label">Seu cupom</span>
            <code data-testid="partner-coupon-code">{partner.coupon.code}</code>
          </div>
          <button type="button" className="premium-hero-copy-btn" onClick={copyCoupon} data-testid="partner-coupon-copy">
            <Icon name={copyState === 'ok' ? 'check' : 'copy'} size={16} />
            {copyState === 'ok' ? 'Copiado!' : 'Copiar'}
            <span className="sr-only"> cupom {partner.coupon.code}</span>
          </button>
          <span className="sr-only" role="status" aria-live="polite">
            {copyState === 'ok' ? 'Cupom ' + partner.coupon.code + ' copiado' : copyState === 'fail' ? 'Não foi possível copiar. Copie o código ' + partner.coupon.code + ' manualmente.' : ''}
          </span>
        </div>
        {copyState === 'fail' && <p className="premium-hero-error">Não foi possível copiar automaticamente.</p>}
        {instagram && (
          <a className="premium-hero-cta" href={instagram} target="_blank" rel="noopener noreferrer" data-testid="partner-instagram">
            Ver no Instagram <Icon name="arrowUpRight" size={18} />
          </a>
        )}
        <p className="premium-hero-disclaimer" data-testid="partner-disclaimer">
          Parceiro independente. Disponibilidade e condições confirmadas diretamente com a Premium Lifestyle.
        </p>
      </div>
    </article>
  );
}

export default function PartnerSpotlight() {
  if (recommendedPartners.length === 0) return null;
  return (
    <section className="partner-section premium-page" aria-labelledby="partner-section-title" data-testid="partner-section">
      {recommendedPartners.map((p) => (
        <PartnerCard key={p.id} partner={p} />
      ))}
    </section>
  );
}
