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
  storeConfig,
  storeLinkFor,
  type StoreChannel,
  type StoreProduct,
} from '../config/store';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onGoPlans: () => void;
}

export default function StorePanel({ setState, onGoPlans }: Props) {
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
    ? buildStoreLeadMessage({ product: modalProduct, preferredChannel: channel, name, email, whatsapp })
    : '';
  const waUrl = modalProduct ? whatsappLeadUrl(message) : null;
  const mailUrl = modalProduct
    ? mailtoLeadUrl(message, paymentsConfig.contact.email, 'Lista de espera — Loja Operador: ' + modalProduct.name)
    : null;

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
        <span className="eyebrow"><Icon name="bag" size={14} /> Loja Operador · Onda 1</span>
        <h1>Essenciais de bordo com<br className="br-desk" /> design minimalista.</h1>
        <p>Curadoria de organização para mala de mão e documentos — peças funcionais, sem excesso e prontas para viajar leve.</p>
      </div>

      <div className="checkout-banner" role="note">
        <Icon name="lock" size={15} />
        <span>Compras redirecionam para Loja Própria ou Mercado Livre assim que os links estiverem ativos. Nenhum dado de cartão é coletado neste site.</span>
      </div>

      <div className="store-grid" data-testid="store-grid">
        {storeConfig.products.map((product) => {
          const ownUrl = storeLinkFor(product, 'ownStore');
          const mlUrl = storeLinkFor(product, 'mercadoLivre');
          const hasAnyLink = !!ownUrl || !!mlUrl;

          return (
            <article key={product.id} className="store-card" data-testid={'store-sku-' + product.id}>
              <div className="store-media" aria-hidden="true">
                <span className="store-cat">{product.category}</span>
                <div className="store-icon-stage">
                  <Icon name={product.icon} size={34} />
                </div>
              </div>

              <div className="store-body">
                <header className="store-head">
                  <h2>{product.name}</h2>
                  <strong className="store-price">{formatPrice(product.priceBrl, 'BRL')}</strong>
                </header>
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

                  {!hasAnyLink && (
                    <button
                      type="button"
                      className="btn btn-primary btn-block"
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

      <div className="trust store-founder-banner">
        <div className="trust-icon"><Icon name="radar" size={26} /></div>
        <div>
          <span className="eyebrow">Edição Fundador</span>
          <h2>Quer rastreador de bagagem + 1 ano de Operador Pro?</h2>
          <p>O lote Pro Anual Fundador + Rastreador inclui Apple AirTag ou Moto Tag 2 (Android) + porta-tag personalizado da marca, limitado a 100 vagas sob demanda.</p>
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onGoPlans}>
              Ver Pro Fundador em #planos <Icon name="arrowRight" size={15} />
            </button>
          </div>
        </div>
      </div>

      {modalProduct && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setModalProduct(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="store-modal-title" ref={dialogRef} data-testid="store-modal">
            <button type="button" className="icon-round modal-close" onClick={() => setModalProduct(null)} aria-label="Fechar">
              <Icon name="x" size={18} />
            </button>
            <span className="eyebrow"><Icon name="bag" size={14} /> Lista de espera · Concierge</span>
            <h2 id="store-modal-title">{modalProduct.name}</h2>
            <p className="modal-lead">
              Valor de referência: <strong>{formatPrice(modalProduct.priceBrl, 'BRL')}</strong>. Deixe seu contato para avisarmos assim que o link da Loja Própria ou Mercado Livre abrir.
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
