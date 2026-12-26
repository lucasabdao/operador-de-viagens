import { useEffect, useRef, useState } from 'react';
import AnacCalculatorModal from './AnacCalculatorModal';
import type { AppState } from '../types';
import { Icon, XLogo, type IconName } from './icons';
import {
  annualCashSavings,
  annualMonthlyEquivalent,
  annualSavingsPercent,
  buildLeadMessage,
  checkoutUrlFor,
  formatPrice,
  founderCheckoutUrlFor,
  hasActiveCheckout,
  isValidEmail,
  mailtoLeadUrl,
  monthlyYearTotal,
  paymentsConfig,
  whatsappLeadUrl,
  type BillingCycle,
  type PaymentMethodId,
  type PlanTier,
  type PriceCurrency,
  type PromoContext,
} from '../config/payments';
import { applyAffiliateDiscount, type Affiliate } from '../config/affiliates';
import { founderAirTagPrice, storeConfig } from '../config/store';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onStart: () => void;
  promo: PromoContext;
  affiliate?: Affiliate | null;
}

const FREE_FEATURES = [
  'Busca multi-fonte',
  'Alertas Erro Zero',
  'Comparador',
  'Orçamento',
  'Roteiro',
];

const APOIO_TEXT =
  'Se o seu voo atrasar, for cancelado, tiver embarque negado ou a bagagem for extraviada, ajudamos você a organizar provas e documentos conforme a Resolução ANAC 400 e a entender os próximos passos. Atendimento direto com advogado parceiro dedicado aos membros em casos de atraso, cancelamento ou bagagem. O Operador de Viagens não é escritório de advocacia e não presta serviços jurídicos. Nenhum resultado ou indenização é garantido.';

const PRO_FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'bell', title: 'Alertas de queda', text: 'Aviso quando o preço cair.' },
  { icon: 'message', title: 'WhatsApp', text: 'Alerta no chat.' },
  { icon: 'zap', title: 'Busca ao vivo', text: 'Câmbio do dia.' },
  { icon: 'cloud', title: 'Nuvem', text: 'Celular e computador.' },
  { icon: 'concierge', title: 'Concierge Erro Zero', text: 'Conferência antes de emitir.' },
  { icon: 'share', title: 'Roteiro compartilhado', text: 'Link e PDF.' },
  { icon: 'shield', title: 'Apoio em problemas com o voo', text: APOIO_TEXT },
];

const FOUNDER_HIGHLIGHTS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'award',
    title: '100 vagas',
    text: 'Pro Anual à vista de R$ 239,00.',
  },
  {
    icon: 'radar',
    title: '50% OFF no Apple AirTag',
    text: '1 un. R$ 149,50 · kit 4 R$ 499,50.',
  },
  {
    icon: 'shield',
    title: 'Apoio em problemas com o voo',
    text: APOIO_TEXT,
  },
];

type Cell = boolean | string;
const MATRIX: { label: string; free: Cell; pro: Cell; founder: Cell }[] = [
  { label: 'Buscador multi-fonte (voos, hotéis e carros)', free: true, pro: true, founder: true },
  { label: 'Alertas Erro Zero', free: true, pro: true, founder: true },
  { label: 'Comparador de cotações', free: 'Até 4', pro: 'Ilimitado', founder: 'Ilimitado' },
  { label: 'Simulador de orçamento BRL/USD', free: true, pro: true, founder: true },
  { label: 'Roteiro e checklist Erro Zero', free: true, pro: true, founder: true },
  { label: 'Viagens salvas', free: 'Neste aparelho', pro: 'Na nuvem', founder: 'Na nuvem' },
  { label: 'Busca ao vivo e câmbio automático', free: false, pro: true, founder: true },
  { label: 'Alertas de queda de preço (e-mail e WhatsApp)', free: false, pro: true, founder: true },
  { label: 'Concierge de emissão Erro Zero', free: false, pro: true, founder: true },
  { label: 'Apoio em problemas com o voo com advogado parceiro dedicado aos membros', free: false, pro: 'Pro Anual', founder: 'Incluído' },
  { label: '50% OFF no Apple AirTag da Loja (1 un. R$ 149,50 · kit 4 R$ 499,50)', free: false, pro: false, founder: '100 primeiros' },
];

const FAQ: { q: string; a: string }[] = [
  { q: 'O gratuito continua?', a: 'Sim. Busca, alertas, comparador, orçamento e roteiro seguem grátis.' },
  { q: 'Como funciona o apoio em problemas com o voo?', a: 'No Pro Anual e no Founder, o Concierge ajuda a reunir provas e documentos conforme a Resolução ANAC 400. Atendimento direto com advogado parceiro dedicado aos membros em casos de atraso, cancelamento ou bagagem. O Operador de Viagens não é escritório de advocacia e não presta serviços jurídicos. Nenhum resultado ou indenização é garantido.' },
  { q: 'Quem tem 50% OFF no Apple AirTag?', a: 'Os 100 primeiros Founder, no Pro Anual à vista de R$ 239,00. 1 unidade R$ 149,50. Kit com 4 R$ 499,50. Compra à parte na Loja.' },
  { q: 'Como funciona o Founder?', a: '100 primeiros no Pro Anual à vista. Em vez de R$ 358,80, R$ 239,00 (33% OFF). Inclui Apoio em problemas com o voo e 50% OFF no Apple AirTag. Só o desconto do kit já supera mais de 2x o valor da anuidade.' },
  { q: 'O checkout já está ativo?', a: 'Ainda não. Os botões de cobrança ficam desabilitados. Nenhum dado de cartão é coletado neste site.' },
  { q: 'Quais formas de pagamento?', a: 'Asaas, Mercado Pago, cripto e Pay with 𝕏. Nenhuma cobrança sem confirmação explícita.' },
  { q: 'Posso cancelar?', a: 'Sim. Vale até o fim do período pago.' },
  { q: 'Onde ficam meus dados?', a: 'Neste navegador. No Pro, nuvem com login.' },
];

function CellView({ value }: { value: Cell }) {
  if (value === true) return <span className="mx-yes"><Icon name="check" size={17} /><span className="sr-only">Incluído</span></span>;
  if (value === false) return <span className="mx-no"><Icon name="x" size={15} /><span className="sr-only">Não incluído</span></span>;
  return <span className="mx-text">{value}</span>;
}

function MethodIcon({ id }: { id: PaymentMethodId }) {
  if (id === 'xmoney') return <XLogo size={15} />;
  if (id === 'crypto') return <Icon name="coin" size={18} />;
  if (id === 'mercadopago') return <Icon name="wallet" size={18} />;
  return <Icon name="card" size={18} />;
}

export default function PlansPanel({ setState, onStart, promo, affiliate = null }: Props) {
  const [cycle, setCycle] = useState<BillingCycle>('annual');
  const [currency, setCurrency] = useState<PriceCurrency>(paymentsConfig.defaultCurrency);
  const [anacOpen, setAnacOpen] = useState(false);
  const [modal, setModal] = useState<{ tier: PlanTier; method: PaymentMethodId | null } | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const prices = paymentsConfig.pricing[currency];
  const savings = annualSavingsPercent(prices);
  const yearAnchor = monthlyYearTotal(prices);
  const cashSavings = annualCashSavings(prices);
  const proPrice = cycle === 'monthly' ? prices.monthly : annualMonthlyEquivalent(prices);
  const founderPrice = applyAffiliateDiscount(prices.annual, affiliate);
  const proCheckoutActive = hasActiveCheckout('pro', cycle);
  const founderCheckoutActive = hasActiveCheckout('founder', 'annual');
  const airTagOne = storeConfig.products.find((p) => p.id === 'airtag-1');
  const airTagKit = storeConfig.products.find((p) => p.id === 'airtag-4');
  const airTagOneFounder = airTagOne ? founderAirTagPrice(airTagOne) : 149.5;
  const airTagKitFounder = airTagKit ? founderAirTagPrice(airTagKit) : 499.5;
  const airTagOneSave = (airTagOne?.priceBrl ?? 299) - (airTagOneFounder ?? 149.5);
  const airTagKitSave = (airTagKit?.priceBrl ?? 999) - (airTagKitFounder ?? 499.5);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModal(null); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('input, button, a')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [modal]);

  function openCheckout(tier: PlanTier, method: PaymentMethodId) {
    const url = tier === 'founder' ? founderCheckoutUrlFor(method) : checkoutUrlFor(method, cycle);
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function openConcierge(tier: PlanTier) {
    setError('');
    setCopied(false);
    setModal({ tier, method: null });
  }

  const activeTier: PlanTier = modal?.tier ?? 'pro';
  const lead = {
    name,
    email,
    whatsapp,
    tier: activeTier,
    cycle: activeTier === 'founder' ? 'annual' as BillingCycle : cycle,
    currency,
    method: modal?.method ?? null,
    promo: affiliate ? { ...promo, coupon: affiliate.code, ref: affiliate.ref } : promo,
  };
  const message = buildLeadMessage(lead);
  const waUrl = whatsappLeadUrl(message);
  const mailUrl = mailtoLeadUrl(
    message,
    paymentsConfig.contact.email,
    activeTier === 'founder'
      ? 'Acesso antecipado — Operador de Viagens Founder'
      : 'Acesso antecipado — Operador de Viagens Pro'
  );

  function validateLead(): boolean {
    if (!name.trim()) { setError('Informe seu nome.'); return false; }
    if (!isValidEmail(email)) { setError('Informe um e-mail válido.'); return false; }
    setError('');
    setState((s) => ({
      ...s,
      waitlist: [
        ...(Array.isArray(s.waitlist) ? s.waitlist : []),
        {
          name: name.trim(),
          email: email.trim(),
          whatsapp: whatsapp.trim(),
          plan: activeTier,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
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

  const cycleWord = cycle === 'monthly' ? 'mensal' : 'anual';

  return (
    <section className="stack plans-page">
      <div className="plans-hero">
        <h1>Planos.</h1>

        {(promo.coupon || promo.utmSource) && (
          <div className="promo-pill" role="status" data-testid="promo-pill">
            <Icon name="ticket" size={15} />
            <span>
              {promo.coupon && <>Cupom <strong>{promo.coupon}</strong> reconhecido</>}
              {promo.coupon && promo.utmSource && ' · '}
              {promo.utmSource && <>origem: {promo.utmSource}</>}
            </span>
          </div>
        )}
      </div>

      <div className="billing-controls">
        <div className="billing-toggle" role="radiogroup" aria-label="Ciclo de cobrança" data-testid="billing-toggle">
          <button type="button" role="radio" aria-checked={cycle === 'monthly'} className={cycle === 'monthly' ? 'active' : ''} onClick={() => setCycle('monthly')} data-testid="cycle-monthly">Mensal</button>
          <button type="button" role="radio" aria-checked={cycle === 'annual'} className={cycle === 'annual' ? 'active' : ''} onClick={() => setCycle('annual')} data-testid="cycle-annual">
            Anual {savings > 0 && <span className="save-badge" data-testid="save-badge">−{savings}%</span>}
          </button>
        </div>
        <div className="currency-toggle" role="radiogroup" aria-label="Moeda dos preços">
          {(['BRL', 'USD'] as PriceCurrency[]).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={currency === c} className={currency === c ? 'active' : ''} onClick={() => setCurrency(c)}>{c === 'BRL' ? 'R$' : 'US$'}</button>
          ))}
        </div>
      </div>

      <div className="checkout-banner" role="note" data-testid="checkout-confirmation-notice">
        <Icon name="lock" size={15} />
        <span>Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout. Nenhum dado de cartão é coletado neste site.</span>
      </div>

      <div className="plans plans-3">
        <article className="plan" data-testid="plan-free">
          <header className="plan-head">
            <h2>Gratuito</h2>
            <p className="plan-sub">Comece agora.</p>
          </header>
          <div className="plan-price"><strong>{formatPrice(0, currency)}</strong><span>para sempre</span></div>
          <button type="button" className="btn btn-secondary btn-block" onClick={onStart}>Começar grátis</button>
          <ul className="feature-list">
            {FREE_FEATURES.map((f) => <li key={f}><Icon name="check" size={17} /><span>{f}</span></li>)}
          </ul>
        </article>

        <article className="plan plan-pro" data-testid="plan-pro">
          <span className="plan-badge"><Icon name="sparkles" size={13} /> Mais escolhido</span>
          <header className="plan-head">
            <h2>Pro</h2>
            <p className="plan-sub">Anual inclui Apoio em problemas com o voo.</p>
          </header>
          <div className="plan-price" data-testid="pro-price">
            <strong>{formatPrice(affiliate && cycle === 'annual' ? annualMonthlyEquivalent({ monthly: prices.monthly, annual: applyAffiliateDiscount(prices.annual, affiliate) }) : proPrice, currency)}</strong><span>/mês</span>
          </div>
          {affiliate && cycle === 'annual' && (
            <p className="coupon-price-note" data-testid="pro-annual-coupon-price">
              <s className="price-was">{formatPrice(prices.annual, currency)}</s>{' '}
              <strong>{formatPrice(applyAffiliateDiscount(prices.annual, affiliate), currency)}</strong>
              {currency === 'BRL' ? ' à vista' : '/ano'} · −{affiliate.discountPercent}% com cupom {affiliate.code}
            </p>
          )}
          <p className="plan-billing-note">
            {cycle === 'annual'
              ? <>{currency === 'BRL' ? <>{formatPrice(prices.annual, currency)} à vista</> : <>{formatPrice(prices.annual, currency)}/ano</>}{savings > 0 && <> · economia de {savings}%</>}</>
              : <>Cobrado mensalmente · no anual sai por {formatPrice(prices.annual, currency)}{currency === 'BRL' ? ' à vista' : '/ano'}</>}
          </p>

          {cycle === 'annual' && (
            <div className="plan-annual-highlight" data-testid="pro-annual-apoio">
              <Icon name="shield" size={16} />
              <div>
                <strong>Apoio em problemas com o voo</strong>
                <small>Benefício do Pro Anual: organização de provas e documentos conforme a Resolução ANAC 400. Atendimento direto com advogado parceiro dedicado aos membros em casos de atraso, cancelamento ou bagagem. O Operador não é escritório de advocacia.</small>
              </div>
            </div>
          )}

          <div className="pay-block">
            {!proCheckoutActive && (
              <p className="pay-inactive-notice" data-testid="online-payment-inactive">
                <Icon name="info" size={14} /> Pagamento online ainda não está ativo
              </p>
            )}
            <div className="pay-methods" aria-label="Formas de pagamento do plano Pro">
              {paymentsConfig.methods.map((m) => {
                const url = checkoutUrlFor(m.id, cycle);
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={'pay-btn pay-' + m.id}
                    disabled={!url}
                    aria-disabled={!url}
                    onClick={() => openCheckout('pro', m.id)}
                    data-testid={'pay-' + m.id}
                    title={!url ? 'Pagamento online ainda não está ativo' : m.label}
                  >
                    <span className="pay-btn-main">
                      <MethodIcon id={m.id} />
                      <span>{m.id === 'xmoney' ? <>Pay with <XLogo size={13} /></> : m.label}</span>
                    </span>
                    <small>{url ? m.detail : 'Indisponível'}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="concierge-sep">
            <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => openConcierge('pro')} data-testid="pro-cta">
              Solicitar acesso antecipado ({cycleWord}) <Icon name="arrowRight" size={18} />
            </button>
            <p className="plan-secure"><Icon name="lock" size={14} /> Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout.</p>
          </div>

          <ul className="feature-list feature-list-pro">
            <li className="feature-lead"><Icon name="check" size={17} /><span>Tudo do plano Gratuito, e mais:</span></li>
            {PRO_FEATURES.map((f) => (
              <li key={f.title}><Icon name={f.icon} size={17} /><span><strong>{f.title}</strong><small>{f.title === 'Apoio em problemas com o voo' ? (cycle === 'annual' ? f.text : 'Incluído no Pro Anual. ' + f.text) : f.text}</small></span></li>
            ))}
          </ul>
        </article>

        <section className="separate-cost" data-testid="separate-cost">
          <h3>Quanto custaria contratar separado</h3>
          <ul>
            <li><span>Buscador de tarifas e alertas de queda</span><strong>R$ 192 a R$ 550/ano</strong></li>
            <li><span>Proteção anual para problemas de voo</span><strong>R$ 229 a R$ 469/ano</strong></li>
            <li><span>Desconto de 50% no Apple AirTag (1 un.)</span><strong>R$ 149,50</strong></li>
          </ul>
          <p className="separate-cost-total">
            <span>Mais de R$ 570/ano separado</span>
            <strong>R$ 239/ano no Lote Fundador (12x R$ 19,92)</strong>
          </p>
        </section>

        <article className="plan plan-founder" data-testid="plan-founder">
          <p className="founder-guarantee" data-testid="founder-guarantee">Lote Fundador · 100 vagas com preço congelado · 7 dias de garantia incondicional</p>
          <span className="plan-badge plan-badge-founder"><Icon name="award" size={13} /> Founder · 100 vagas</span>
          <header className="plan-head">
            <h2>Founder</h2>
            <p className="plan-sub">100 primeiros. Pro Anual à vista.</p>
          </header>
          <div className="price-anchor" data-testid="founder-anchor">
            <s className="price-was" data-testid="founder-anchor-was">{formatPrice(yearAnchor, currency)}</s>
            <span className="price-anchor-arrow" aria-hidden="true">→</span>
            <div className="plan-price" data-testid="founder-price">
              <strong>{formatPrice(prices.annual, currency)}</strong><span>{currency === 'BRL' ? 'à vista' : '/ano'}</span>
            </div>
          </div>
          <p className="price-anchor-save" data-testid="founder-anchor-save">
            Economia de {formatPrice(cashSavings, currency)} · {savings}% OFF vs 12x o mensal
          </p>
          {affiliate && (
            <p className="coupon-price-note" data-testid="founder-coupon-price">
              <s className="price-was">{formatPrice(prices.annual, currency)}</s>{' '}
              <strong>{formatPrice(founderPrice, currency)}</strong>
              {currency === 'BRL' ? ' à vista' : '/ano'} · −{affiliate.discountPercent}% com cupom {affiliate.code}
            </p>
          )}
          <p className="plan-billing-note" data-testid="founder-spots">
            Pro Anual Founder à vista · lote limitado a {paymentsConfig.founder.maxSpots} vagas
          </p>

          <div className="founder-impact" data-testid="founder-airtag-benefit">
            <span className="eyebrow">Vantagem somada do Lote Founder</span>
            <h3>Apoio em problemas com o voo + 50% OFF no Apple AirTag</h3>
            <p>
              Além do Apoio em problemas com o voo, o Founder destrava 50% OFF no Apple AirTag da Loja:
              economia de {formatPrice(airTagOneSave, 'BRL')} no unitário ou <strong>{formatPrice(airTagKitSave, 'BRL')} no Kit 4</strong>.
              Só o desconto do kit já supera mais de 2x o valor da anuidade.
            </p>
            <ul>
              <li>1 unidade: <s>{formatPrice(airTagOne?.priceBrl ?? 299, 'BRL')}</s> → <strong>{formatPrice(airTagOneFounder ?? 149.5, 'BRL')}</strong></li>
              <li>Kit com 4: <s>{formatPrice(airTagKit?.priceBrl ?? 999, 'BRL')}</s> → <strong>{formatPrice(airTagKitFounder ?? 499.5, 'BRL')}</strong></li>
            </ul>
            <small>Exclusivo para os 100 primeiros Founder. O AirTag é comprado à parte na Loja. O Apoio em problemas com o voo organiza provas e documentos conforme a Resolução ANAC 400; o Operador não é escritório de advocacia.</small>
          </div>

          <div className="pay-block">
            {!founderCheckoutActive && (
              <p className="pay-inactive-notice" data-testid="founder-payment-inactive">
                <Icon name="info" size={14} /> Pagamento online ainda não está ativo
              </p>
            )}
            <div className="pay-methods" aria-label="Formas de pagamento do plano Founder">
              {paymentsConfig.methods.map((m) => {
                const url = founderCheckoutUrlFor(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={'pay-btn pay-' + m.id}
                    disabled={!url}
                    aria-disabled={!url}
                    onClick={() => openCheckout('founder', m.id)}
                    data-testid={'founder-pay-' + m.id}
                    title={!url ? 'Pagamento online ainda não está ativo' : m.label}
                  >
                    <span className="pay-btn-main">
                      <MethodIcon id={m.id} />
                      <span>{m.id === 'xmoney' ? <>Pay with <XLogo size={13} /></> : m.label}</span>
                    </span>
                    <small>{url ? m.detail : 'Indisponível'}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="concierge-sep">
            <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => openConcierge('founder')} data-testid="founder-cta">
              Solicitar vaga Founder <Icon name="arrowRight" size={18} />
            </button>
            <p className="plan-secure"><Icon name="lock" size={14} /> Vaga confirmada pelo Concierge antes de qualquer cobrança.</p>
          </div>

          <ul className="feature-list feature-list-pro">
            <li className="feature-lead"><Icon name="check" size={17} /><span>Tudo do Pro Anual, e o benefício exclusivo:</span></li>
            {FOUNDER_HIGHLIGHTS.map((f) => (
              <li key={f.title}><Icon name={f.icon} size={17} /><span><strong>{f.title}</strong><small>{f.text}</small></span></li>
            ))}
          </ul>
        </article>
      </div>

      <div className="pay-strip" aria-label="Gateways de pagamento previstos">
        <span className="pay-strip-label">Checkout hospedado externo</span>
        <span className="pay-chip"><Icon name="card" size={16} /> Asaas</span>
        <span className="pay-chip"><Icon name="wallet" size={16} /> Mercado Pago</span>
        <span className="pay-chip"><Icon name="coin" size={16} /> USDC · BTC · ETH · SOL</span>
        <span className="pay-chip"><XLogo size={13} /> Pay</span>
      </div>

      <div className="card matrix-card">
        <div className="card-title"><h2>Compare os planos</h2></div>
        <div className="matrix matrix-4" role="table" aria-label="Comparação entre os planos Gratuito, Pro e Founder">
          <div className="matrix-row matrix-head" role="row">
            <span role="columnheader">Recurso</span>
            <span role="columnheader">Gratuito</span>
            <span role="columnheader" className="mx-pro">Pro</span>
            <span role="columnheader" className="mx-pro">Founder</span>
          </div>
          {MATRIX.map((row) => (
            <div className="matrix-row" role="row" key={row.label}>
              <span role="cell">{row.label}</span>
              <span role="cell"><CellView value={row.free} /></span>
              <span role="cell" className="mx-pro"><CellView value={row.pro} /></span>
              <span role="cell" className="mx-pro"><CellView value={row.founder} /></span>
            </div>
          ))}
        </div>
      </div>

      <div className="trust">
        <div className="trust-icon"><Icon name="shield" size={26} /></div>
        <div>
          <span className="eyebrow">Metodologia Erro Zero</span>
          <h2>Conferido antes de emitir.</h2>
          <p>Nomes, vistos, bagagem e valor total.</p>
          <ul className="trust-points">
            <li><Icon name="check" size={15} /> Nenhuma cobrança sem confirmação explícita</li>
            <li><Icon name="check" size={15} /> Zero coleta de dados de cartão neste site</li>
            <li><Icon name="check" size={15} /> Cancelamento simples a qualquer momento</li>
          </ul>
        </div>
      </div>

      <div className="card faq">
        <div className="card-title"><h2>Perguntas frequentes</h2></div>
        {FAQ.map((item) => (
          <details key={item.q} className="faq-item">
            <summary><span>{item.q}</span><Icon name="chevronDown" size={18} /></summary>
            <p>{item.a}</p>
          </details>
        ))}
        <button type="button" className="anac-inline-trigger" data-testid="plans-anac-trigger" onClick={() => setAnacOpen(true)}>Simular direitos ANAC</button>
      </div>

      <aside className="oab-footer" aria-label="Aviso legal" data-testid="oab-disclaimer">
        <p>
          <strong>Aviso legal:</strong> O Operador de Viagens é uma plataforma de planejamento e apoio em viagens. Não é escritório de advocacia, não presta serviços jurídicos e não substitui a orientação de um advogado. O apoio em problemas com o voo é informativo e organizacional, com ajuda para reunir provas e documentos conforme a Resolução ANAC 400. Quando o cliente solicitar, há atendimento direto com advogado parceiro dedicado aos membros em casos de atraso, cancelamento ou bagagem. Eventual análise ou atuação jurídica é realizada exclusivamente por esse advogado parceiro, sob responsabilidade dele e mediante contratação direta com o cliente. Não garantimos indenização, compensação ou qualquer resultado. Seus dados só são compartilhados com um parceiro mediante o seu consentimento específico.
        </p>
      </aside>

      <AnacCalculatorModal open={anacOpen} onClose={() => setAnacOpen(false)} onGoPlans={() => { setAnacOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />

      {modal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={dialogRef} data-testid="concierge-modal">
            <button type="button" className="icon-round modal-close" onClick={() => setModal(null)} aria-label="Fechar">
              <Icon name="x" size={18} />
            </button>
            <span className="eyebrow"><Icon name="concierge" size={14} /> Acesso antecipado · Concierge</span>
            <h2 id="modal-title">
              {activeTier === 'founder' ? 'Reservar vaga Founder' : 'Ative seu Operador Pro'}
            </h2>
            <p className="modal-lead">
              {activeTier === 'founder' ? (
                <>
                  <strong>Founder · Pro Anual</strong> — <strong>{formatPrice(founderPrice, currency)}{currency === 'BRL' ? ' à vista' : '/ano'}</strong>
                  {affiliate && <> (cupom {affiliate.code}: −{affiliate.discountPercent}%, de {formatPrice(prices.annual, currency)})</>}.
                  {' '}Lote limitado a {paymentsConfig.founder.maxSpots} vagas. Benefício exclusivo: 50% OFF no Apple AirTag da Loja
                  (1 unidade {formatPrice(airTagOneFounder ?? 149.5, 'BRL')} · kit com 4 {formatPrice(airTagKitFounder ?? 499.5, 'BRL')}).
                </>
              ) : (
                <>
                  Plano <strong>Pro {cycleWord}</strong> —{' '}
                  <strong>{formatPrice(cycle === 'monthly' ? prices.monthly : applyAffiliateDiscount(prices.annual, affiliate), currency)}{cycle === 'monthly' ? '/mês' : (currency === 'BRL' ? ' à vista' : '/ano')}</strong>
                  {affiliate && cycle === 'annual' && <> (cupom {affiliate.code}: −{affiliate.discountPercent}%, de {formatPrice(prices.annual, currency)})</>}
                  {cycle === 'annual' && <> Inclui Apoio em problemas com o voo.</>}
                  {' '}O 50% OFF no Apple AirTag é exclusivo dos 100 primeiros Founder.
                  {' '}O pagamento online ainda não está ativo: nossa equipe confirma tudo com você antes de qualquer cobrança.
                </>
              )}
            </p>

            {promo.coupon && (
              <div className="promo-pill promo-pill-inline">
                <Icon name="ticket" size={14} /> Cupom <strong>{promo.coupon}</strong> incluído no pedido
              </div>
            )}

            <div className="grid-2">
              <div className="field">
                <label htmlFor="wn">Nome</label>
                <input id="wn" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
              <div className="field">
                <label htmlFor="we">E-mail</label>
                <input id="we" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ww">WhatsApp (opcional)</label>
              <input id="ww" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} autoComplete="tel" placeholder="(DDD) número" />
            </div>
            {error && <p className="error" role="alert">{error}</p>}

            <div className="modal-actions">
              {waUrl && (
                <a className="btn btn-primary btn-block" href={waUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (!validateLead()) e.preventDefault(); }} data-testid="lead-whatsapp">
                  <Icon name="message" size={18} /> Enviar pelo WhatsApp
                </a>
              )}
              {mailUrl && (
                <a className="btn btn-secondary btn-block" href={mailUrl} onClick={(e) => { if (!validateLead()) e.preventDefault(); }} data-testid="lead-email">
                  Enviar por e-mail
                </a>
              )}
              {!waUrl && !mailUrl && (
                <button type="button" className="btn btn-primary btn-block" onClick={copyMessage} data-testid="lead-copy">
                  <Icon name={copied ? 'check' : 'copy'} size={18} /> {copied ? 'Pedido copiado' : 'Copiar meu pedido'}
                </button>
              )}
            </div>
            {copied && <p className="text-ok">Pronto! Cole a mensagem no seu canal de contato preferido para falar com o Concierge.</p>}
            <details className="lead-preview">
              <summary>Ver mensagem do pedido</summary>
              <pre>{message}</pre>
            </details>
            <p className="muted small">Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout. Nenhum dado de cartão é solicitado aqui.</p>
          </div>
        </div>
      )}
    </section>
  );
}
