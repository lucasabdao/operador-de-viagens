import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import { Icon } from './icons';
import {
  formatPrice,
  isValidEmail,
  mailtoLeadUrl,
  paymentsConfig,
  whatsappLeadUrl,
} from '../config/payments';
import {
  buildStoreLeadMessage,
  founderAirTagPrice,
  storeConfig,
  storeDisplayPrice,
  storeLinkFor,
  type StoreChannel,
  type StoreProduct,
} from '../config/store';
import { type Affiliate } from '../config/affiliates';

const BASE = import.meta.env.BASE_URL;
const SKU_IMAGES: Record<string, { src: string; alt: string }> = {
  'tech-pouch': { src: 'images/sku-tech-pouch.webp', alt: 'Tech Pouch preto fosco aberto com cabos USB-C trançados e carregador, em foto de estúdio' },
  'kit-mala-6': { src: 'images/sku-kit-organizador-6p.webp', alt: 'Kit organizador com 6 packing cubes pretos foscos empilhados, em foto de estúdio' },
  'kit-necessaire-3': { src: 'images/sku-kit-necessaire-3p.webp', alt: 'Kit necessaire com 3 nécessaires, uma preta fosca e duas translúcidas, em foto de estúdio' },
  'porta-passaporte': { src: 'images/sku-porta-passaporte.webp', alt: 'Porta-passaporte slim em PU preto fosco com cartão no bolso frontal, em foto de estúdio' },
};

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onGoPlans: () => void;
  affiliate?: Affiliate | null;
}

export default function StorePanel({ setState, onGoPlans, affiliate = null }: Props) {
  const [modalProduct, setModalProduct] = useState<StoreProduct | null>(null);
  const [channel, setChannel] = useState<StoreChannel>('ownStore');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!modalProduct) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModalProduct(null); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('input, button, a')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [modalProduct]);

  function openWaitlist(product: StoreProduct) {
    setError('');
    setCopied(false);
    setChannel('ownStore');
    setModalProduct(product);
  }

  const message = modalProduct
    ? buildStoreLeadMessage({ product: modalProduct, preferredChannel: channel, name, email, whatsapp, coupon: affiliate?.code ?? null, ref: affiliate?.ref ?? null })
    : '';
  const waUrl = modalProduct ? whatsappLeadUrl(message) : null;
  const mailUrl = modalProduct
    ? mailtoLeadUrl(message, paymentsConfig.contact.email, 'Lista de espera — Loja Operador: ' + modalProduct.name)
    : null;
  const modalFounderPrice = modalProduct ? founderAirTagPrice(modalProduct) : null;
  const modalDisplayPrice = modalProduct ? storeDisplayPrice(modalProduct, affiliate?.code ?? null) : 0;

  function validateLead(): boolean {
    if (!name.trim()) { setError('Informe seu nome.'); return false; }
    if (!isValidEmail(email)) { setError('Informe um e-mail válido.'); return false; }
    setError('');
    if (modalProduct) {
      setState((s) => ({
        ...s,
        waitlist: [
          ...(Array.isArray(s.waitlist) ? s.waitlist : []),
          {
            name: name.trim(),
            email: email.trim(),
            whatsapp: whatsapp.trim(),
            plan: 'store',
            item: modalProduct.id,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    }
    return true;
  }

  async function copyMessage() {
    if (!validateLead()) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
      setError('Não foi possível copiar automaticamente. Selecione e copie a mensagem abaixo.');
    }
  }

  return (
    <section className="stack store-page">
      <div className="plans-hero store-hero">
        <span className="eyebrow"><Icon name="bag" size={14} /> Loja Operador</span>
        <h1>Essenciais de bordo com<br className="br-desk" /> design minimalista.</h1>
        <p>Curadoria de organização para mala de mão e documentos, mais Apple AirTag. O 50% OFF no AirTag é exclusivo dos 100 primeiros Founder.</p>
      </div>

      <figure className="store-hero-visual">
        <img
          src={BASE + 'images/loja-hero.webp'}
          alt="Coleção minimalista da Loja Operador: tech pouch, kit organizador de 6 peças, kit necessaire de 3 peças e porta-passaporte em preto fosco"
          width={1280}
          height={720}
          loading="eager"
          decoding="async"
        />
      </figure>

      <div className="checkout-banner" role="note">
        <Icon name="lock" size={15} />
        <span>Compras redirecionam para Loja Própria ou Mercado Livre assim que os links estiverem ativos. Nenhum dado de cartão é coletado neste site.</span>
      </div>

      <div className="store-founder-note" data-testid="store-founder-note" role="note">
        <Icon name="award" size={16} />
        <p>
          <strong>Founder · 100 primeiros:</strong> quem fechar o Pro Anual à vista de R$ 239,00 no lote Founder tem 50% OFF no Apple AirTag.
          1 unidade cai de R$ 299,00 para R$ 149,50. O kit com 4 cai de R$ 999,00 para R$ 499,50.
          Fora desse lote, o AirTag permanece no preço de tabela.
        </p>
      </div>

      <div className="store-grid" data-testid="store-grid">
        {storeConfig.products.map((product) => {
          const ownUrl = storeLinkFor(product, 'ownStore');
          const mlUrl = storeLinkFor(product, 'mercadoLivre');
          const hasAnyLink = !!ownUrl || !!mlUrl;
          const founderPrice = founderAirTagPrice(product);
          const couponPrice = !product.founderDiscount && affiliate ? storeDisplayPrice(product, affiliate.code) : null;

          return (
            <article key={product.id} className="store-card" data-testid={'store-sku-' + product.id}>
              <div className="store-media store-media-photo">
                <span className="store-cat">{product.category}</span>
                {SKU_IMAGES[product.id] ? (
                  <img
                    className="store-photo"
                    src={BASE + SKU_IMAGES[product.id].src}
                    alt={SKU_IMAGES[product.id].alt}
                    width={1152}
                    height={864}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="store-icon-stage" aria-hidden="true">
                    <Icon name={product.icon} size={34} />
                  </div>
                )}
              </div>

              <div className="store-body">
                <header className={'store-head' + (founderPrice != null ? ' store-head-anchor' : '')}>
                  <h2>{product.name}</h2>
                  {founderPrice != null ? (
                    <strong className="store-price store-price-anchor" data-testid={'store-price-' + product.id}>
                      <s className="price-was">{formatPrice(product.priceBrl, 'BRL')}</s>
                      <span>{formatPrice(founderPrice, 'BRL')}</span>
                      <small>no Pro Anual Founder</small>
                    </strong>
                  ) : couponPrice != null && affiliate ? (
                    <strong className="store-price store-price-coupon" data-testid={'store-price-' + product.id}>
                      <s className="price-was">{formatPrice(product.priceBrl, 'BRL')}</s>
                      <span>{formatPrice(couponPrice, 'BRL')}</span>
                      <small className="coupon-off">−{affiliate.discountPercent}% cupom {affiliate.code}</small>
                    </strong>
                  ) : (
                    <strong className="store-price" data-testid={'store-price-' + product.id}>{formatPrice(product.priceBrl, 'BRL')}</strong>
                  )}
                </header>
                {founderPrice != null && (
                  <p className="store-scarcity" data-testid={'store-founder-price-' + product.id}>
                    Exclusivo para os 100 primeiros Founder
                  </p>
                )}
                <p className="store-sub">{product.subtitle}</p>
                <ul className="store-specs">
                  {product.specs.map((spec) => (
                    <li key={spec}><Icon name="check" size={15} /><span>{spec}</span></li>
                  ))}
                </ul>

                <div className="store-actions">
                  <div className="store-channels">
                    {ownUrl ? (
                      <a className="btn btn-primary btn-sm" href={ownUrl} target="_blank" rel="noopener noreferrer">
                        Loja Própria <Icon name="arrowUpRight" size={15} />
                      </a>
                    ) : (
                      <button type="button" className="btn btn-secondary btn-sm store-btn-disabled" disabled aria-disabled="true">
                        Loja Própria · indisponível
                      </button>
                    )}

                    {mlUrl ? (
                      <a className="btn btn-secondary btn-sm" href={mlUrl} target="_blank" rel="noopener noreferrer">
                        Mercado Livre <Icon name="arrowUpRight" size={15} />
                      </a>
                    ) : (
                      <button type="button" className="btn btn-secondary btn-sm store-btn-disabled" disabled aria-disabled="true">
                        Mercado Livre · indisponível
                      </button>
                    )}
                  </div>

                  {founderPrice != null && (
                    <button
                      type="button"
                      className="btn btn-primary btn-block"
                      onClick={onGoPlans}
                      data-testid={'store-founder-cta-' + product.id}
                    >
                      Garantir a anuidade Founder <Icon name="arrowRight" size={16} />
                    </button>
                  )}

                  {!hasAnyLink && (
                    <button
                      type="button"
                      className={'btn btn-block ' + (founderPrice != null ? 'btn-secondary' : 'btn-primary')}
                      onClick={() => openWaitlist(product)}
                      data-testid={'store-cta-' + product.id}
                    >
                      Entrar na lista de espera / Concierge <Icon name="arrowRight" size={16} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="trust store-founder-banner" data-testid="store-founder-banner">
        <div>
          <span className="eyebrow">Lote Founder · 100 vagas</span>
          <h2>Pro Anual à vista de R$ 239,00 com 50% OFF no Apple AirTag</h2>
          <p>O benefício é exclusivo dos 100 primeiros Founder. 1 unidade por R$ 149,50 (de R$ 299,00) ou kit com 4 por R$ 499,50 (de R$ 999,00). O AirTag é comprado à parte na Loja.</p>
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onGoPlans}>
              Ver condição Founder em #planos <Icon name="arrowRight" size={15} />
            </button>
          </div>
        </div>
      </div>

      <aside className="store-qr-note" data-testid="store-qr-note">
        <img
          src={BASE + 'images/cartao-qr-frente-verso.webp'}
          alt="Cartão Operador de Viagens, frente e verso, com QR Code para ativar o guia do viajante e ganhar o Checklist Erro Zero"
          width={2600}
          height={1060}
          loading="lazy"
          decoding="async"
        />
        <div>
          <span className="eyebrow">Na embalagem</span>
          <p>Cada pedido pode acompanhar o cartão Operador de Viagens com QR Code: aponte a câmera e ative o guia do viajante com o Checklist Erro Zero.</p>
        </div>
      </aside>

      {modalProduct && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setModalProduct(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="store-modal-title" ref={dialogRef} data-testid="store-modal">
            <button type="button" className="icon-round modal-close" onClick={() => setModalProduct(null)} aria-label="Fechar">
              <Icon name="x" size={18} />
            </button>
            <span className="eyebrow"><Icon name="bag" size={14} /> Lista de espera · Concierge</span>
            <h2 id="store-modal-title">{modalProduct.name}</h2>
            <p className="modal-lead">
              Valor de referência: <strong>{formatPrice(modalDisplayPrice, 'BRL')}</strong>
              {modalFounderPrice != null && (
                <> · Founder (100 primeiros no Pro Anual à vista de R$ 239,00): <strong>{formatPrice(modalFounderPrice, 'BRL')}</strong> com 50% OFF exclusivo</>
              )}
              . Deixe seu contato para avisarmos assim que o link da Loja Própria ou Mercado Livre abrir.
            </p>

            <div className="field">
              <label htmlFor="sc">Onde prefere comprar?</label>
              <select id="sc" value={channel} onChange={(e) => setChannel(e.target.value as StoreChannel)}>
                <option value="ownStore">Loja Própria</option>
                <option value="mercadoLivre">Mercado Livre</option>
              </select>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="sn">Nome</label>
                <input id="sn" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
              <div className="field">
                <label htmlFor="se">E-mail</label>
                <input id="se" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="sw">WhatsApp (opcional)</label>
              <input id="sw" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} autoComplete="tel" placeholder="(DDD) número" />
            </div>
            {error && <p className="error" role="alert">{error}</p>}

            <div className="modal-actions">
              {waUrl && (
                <a className="btn btn-primary btn-block" href={waUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (!validateLead()) e.preventDefault(); }}>
                  <Icon name="message" size={18} /> Enviar pelo WhatsApp
                </a>
              )}
              {mailUrl && (
                <a className="btn btn-secondary btn-block" href={mailUrl} onClick={(e) => { if (!validateLead()) e.preventDefault(); }}>
                  Enviar por e-mail
                </a>
              )}
              {!waUrl && !mailUrl && (
                <button type="button" className="btn btn-primary btn-block" onClick={copyMessage} data-testid="store-lead-copy">
                  <Icon name={copied ? 'check' : 'copy'} size={18} /> {copied ? 'Pedido copiado' : 'Copiar meu pedido'}
                </button>
              )}
            </div>
            {copied && <p className="text-ok">Pronto! Cole a mensagem no seu canal de contato preferido para falar com o Concierge.</p>}
            <details className="lead-preview">
              <summary>Ver mensagem do pedido</summary>
              <pre>{message}</pre>
            </details>
            <p className="muted small">Sem cobrança agora. Nenhum dado de cartão é solicitado neste formulário.</p>
          </div>
        </div>
      )}
    </section>
  );
}
