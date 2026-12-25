import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import { Icon, XLogo, type IconName } from './icons';
import {
  annualMonthlyEquivalent,
  annualSavingsPercent,
  buildLeadMessage,
  checkoutUrlFor,
  formatPrice,
  founderCheckoutUrlFor,
  founderInstallmentValue,
  hasActiveCheckout,
  isValidEmail,
  mailtoLeadUrl,
  paymentsConfig,
  whatsappLeadUrl,
  type BillingCycle,
  type PaymentMethodId,
  type PlanTier,
  type PriceCurrency,
  type PromoContext,
  type TrackerChoice,
} from '../config/payments';
import { applyAffiliateDiscount, type Affiliate } from '../config/affiliates';

const BASE = import.meta.env.BASE_URL;

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onStart: () => void;
  promo: PromoContext;
  affiliate?: Affiliate | null;
}

const FREE_FEATURES = [
  'Buscador multi-fonte de voos, hotéis e carros',
  'Alertas Erro Zero: vistos, conexões, cartão de terceiros e menores',
  'Comparador de até 4 cotações lado a lado',
  'Simulador de orçamento do grupo e por pessoa',
  'Roteiro dia a dia com checklist Erro Zero',
  'Resumo pronto para WhatsApp e PDF',
];

const PRO_FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'bell', title: 'Alertas de queda de preço', text: 'Monitoramos a rota por você e avisamos quando o valor cair abaixo do seu alvo.' },
  { icon: 'message', title: 'Avisos direto no WhatsApp', text: 'Receba o alerta onde você já conversa, sem precisar abrir o app.' },
  { icon: 'zap', title: 'Busca ao vivo e câmbio automático', text: 'Resultados dentro do app e conversão BRL/USD atualizada todo dia.' },
  { icon: 'cloud', title: 'Viagens salvas na nuvem', text: 'Viagens e cotações ilimitadas, sincronizadas entre celular e computador.' },
  { icon: 'concierge', title: 'Concierge de emissão Erro Zero', text: 'Um especialista confere nomes, datas, bagagem e regras antes de emitir.' },
  { icon: 'share', title: 'Roteiro compartilhável', text: 'Link somente leitura para a família e exportação avançada em PDF.' },
  {
    icon: 'shield',
    title: 'Apoio em problemas com o voo',
    text: 'Se o seu voo atrasar, for cancelado, tiver embarque negado ou a bagagem for extraviada, ajudamos você a organizar os documentos e entender os próximos passos. Se quiser, você pode pedir o contato de um parceiro independente, que atende sem custo inicial. O Operador de Viagens não presta serviços jurídicos.',
  },
];

const FOUNDER_SPOTS = paymentsConfig.founder.maxSpots;

const FOUNDER_HIGHLIGHTS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'radar',
    title: 'Apple AirTag ou Moto Tag 2 (Android)',
    text: 'Você escolhe o rastreador compatível com o seu aparelho + porta-tag personalizado da marca Operador de Viagens.',
  },
  {
    icon: 'award',
    title: 'Lote limitado a ' + FOUNDER_SPOTS + ' vagas sob demanda',
    text: 'Edição de fundadores com acompanhamento prioritário e limite de 1 kit por CPF/assinatura.',
  },
  {
    icon: 'clock',
    title: 'Envio a partir do 8º dia corrido',
    text: 'Despacho após o prazo legal de 7 dias do CDC, com frete pago pelo cliente na confirmação do endereço.',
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
  { label: 'Apoio em problemas com o voo e indicação de parceiro independente', free: false, pro: 'Incluído', founder: 'Incluído' },
  { label: 'Kit rastreador (Apple AirTag ou Moto Tag 2 + porta-tag)', free: false, pro: 'Sem brinde', founder: '1 kit/CPF' },
];

const FAQ: { q: string; a: string }[] = [
  { q: 'O plano gratuito deixa de funcionar?', a: 'Não. Buscador, alertas Erro Zero, comparador, orçamento e roteiro continuam gratuitos. O Pro adiciona automação, nuvem e atendimento especializado.' },
  { q: 'Como funciona o apoio em problemas com o voo?', a: 'Se você tiver atraso, cancelamento, embarque negado ou problema com a bagagem, o Concierge ajuda a reunir bilhete, cartões de embarque, comunicações da companhia e comprovantes de gastos. Se você quiser, indicamos um parceiro independente que avalia o seu caso. O contato é sempre iniciado por você, e qualquer contratação é feita diretamente entre você e o parceiro, nas condições que ele informar por escrito. O Operador de Viagens não cobra nada por essa indicação, não recebe qualquer repasse ou remuneração do parceiro e não interfere no atendimento. Ter direito a compensação depende de cada caso e das regras aplicáveis, e nenhum resultado é garantido.' },
  { q: 'Como funciona o envio do rastreador no plano Pro Fundador?', a: 'O plano Pro Anual Fundador + Rastreador (R$ 499,00/ano ou em até 12x de R$ 41,58 sem juros) é limitado a ' + FOUNDER_SPOTS + ' vagas sob demanda, com limite de 1 kit por CPF/assinatura. Você escolhe entre Apple AirTag ou Moto Tag 2 (Android) acompanhado de porta-tag personalizado da marca. O frete é pago pelo cliente e o envio acontece a partir do 8º dia corrido após a confirmação da assinatura, respeitando o prazo legal de 7 dias do CDC.' },
  { q: 'Como funciona o acesso antecipado e o checkout?', a: 'Enquanto o pagamento online não estiver ativo, os botões de cobrança direta ficam desabilitados e nenhum dado de cartão é coletado neste site. Você pode solicitar acesso antecipado pelo Concierge: nossa equipe confirma valor, forma de pagamento e ativação antes de qualquer cobrança.' },
  { q: 'Quais formas de pagamento vocês aceitam?', a: 'No Brasil, checkout hospedado via Asaas e Mercado Pago (Pix, boleto e cartão — com até 12x sem juros no Lote Fundador), além de opções previstas em cripto (USDC, BTC, ETH e SOL) e Pay with 𝕏 pelo X Money. Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout.' },
  { q: 'Posso cancelar quando quiser?', a: 'Sim. A assinatura pode ser cancelada a qualquer momento e continua ativa até o fim do período já pago.' },
  { q: 'Meus dados de viagem ficam seguros?', a: 'Hoje suas buscas, cotações e roteiros ficam salvos apenas no seu navegador. No Pro, a sincronização na nuvem usa acesso protegido por login e os dados só são compartilhados com um parceiro independente mediante o seu consentimento específico.' },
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
  const [tracker, setTracker] = useState<TrackerChoice>('airtag');
  const [modal, setModal] = useState<{ tier: PlanTier; method: PaymentMethodId | null } | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const prices = paymentsConfig.pricing[currency];
  const savings = annualSavingsPercent(prices);
  const proPrice = cycle === 'monthly' ? prices.monthly : annualMonthlyEquivalent(prices);
  const founderPrice = paymentsConfig.founder.pricing[currency];
  const founderInstallment = founderInstallmentValue('BRL');
  const proCheckoutActive = hasActiveCheckout('pro', cycle);
  const founderCheckoutActive = hasActiveCheckout('founder', 'annual');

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
    tracker,
    promo: affiliate ? { ...promo, coupon: affiliate.code, ref: affiliate.ref } : promo,
  };
  const message = buildLeadMessage(lead);
  const waUrl = whatsappLeadUrl(message);
  const mailUrl = mailtoLeadUrl(
    message,
    paymentsConfig.contact.email,
    activeTier === 'founder'
      ? 'Acesso antecipado — Operador de Viagens Pro Fundador + Rastreador'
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
          item: activeTier === 'founder' ? tracker : undefined,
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
        <span className="eyebrow"><Icon name="sparkles" size={14} /> Operador de Viagens Pro</span>
        <h1>Viaje com a tranquilidade<br className="br-desk" /> de quem confere tudo.</h1>
        <p>O Pro vigia os preços por você, guarda suas viagens na nuvem e coloca um especialista ao seu lado na hora de emitir. Menos dúvida, menos erro, mais viagem.</p>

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
        {/* 1. GRATUITO */}
        <article className="plan" data-testid="plan-free">
          <header className="plan-head">
            <h2>Gratuito</h2>
            <p className="plan-sub">Para planejar sua próxima viagem com erro zero.</p>
          </header>
          <div className="plan-price"><strong>{formatPrice(0, currency)}</strong><span>para sempre</span></div>
          <button type="button" className="btn btn-secondary btn-block" onClick={onStart}>Começar grátis</button>
          <ul className="feature-list">
            {FREE_FEATURES.map((f) => <li key={f}><Icon name="check" size={17} /><span>{f}</span></li>)}
          </ul>
        </article>

        {/* 2. PRO (SEM BRINDE FÍSICO) */}
        <article className="plan plan-pro" data-testid="plan-pro">
          <span className="plan-badge"><Icon name="sparkles" size={13} /> Mais escolhido</span>
          <header className="plan-head">
            <h2>Pro</h2>
            <p className="plan-sub">Assinatura digital completa — sem brinde físico.</p>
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
              ? <>{currency === 'BRL' ? <>{formatPrice(prices.annual, currency)} à vista</> : <>{formatPrice(prices.annual, currency)}/ano</>}{savings > 0 && <> · economia de {savings}%</>} · sem brinde físico</>
              : <>Cobrado mensalmente · no anual sai por {formatPrice(prices.annual, currency)}{currency === 'BRL' ? ' à vista' : '/ano'} · sem brinde físico</>}
          </p>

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
              <li key={f.title}><Icon name={f.icon} size={17} /><span><strong>{f.title}</strong><small>{f.text}</small></span></li>
            ))}
          </ul>
        </article>

        {/* 3. PRO ANUAL FUNDADOR + RASTREADOR */}
        <article className="plan plan-founder" data-testid="plan-founder">
          <span className="plan-badge plan-badge-founder"><Icon name="award" size={13} /> Fundador · {FOUNDER_SPOTS} vagas</span>
          <figure className="founder-tag-visual founder-tag-visual-plan">
            <img
              src={BASE + 'images/founder-kit-mala-rastreador.webp'}
              alt="Mala de bordo preta com porta-tag de couro e rastreador circular do kit do Lote Fundador, em sala VIP de aeroporto"
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
            />
          </figure>
          <header className="plan-head">
            <h2>Pro Fundador + Rastreador</h2>
            <p className="plan-sub">Lote limitado a {FOUNDER_SPOTS} vagas sob demanda com rastreador de bagagem.</p>
          </header>
          <div className="plan-price" data-testid="founder-price">
            <strong>{formatPrice(founderPrice, currency)}</strong><span>/ano</span>
          </div>
          {affiliate && (
            <p className="coupon-priority-note" data-testid="founder-coupon-priority">
              <Icon name="award" size={14} /> Cupom {affiliate.code}: prioridade nas {paymentsConfig.founder.maxSpots} vagas · valor integral mantido
            </p>
          )}
          <p className="plan-billing-note" data-testid="founder-installments">
            {currency === 'BRL'
              ? <>Em até {paymentsConfig.founder.installments}x de {formatPrice(founderInstallment, 'BRL')} sem juros · 1 kit por CPF/assinatura</>
              : <>Cobrança anual · lote de {paymentsConfig.founder.maxSpots} vagas sob demanda · 1 kit por CPF/assinatura</>}
          </p>

          <div className="pay-block">
            {!founderCheckoutActive && (
              <p className="pay-inactive-notice" data-testid="founder-payment-inactive">
                <Icon name="info" size={14} /> Pagamento online ainda não está ativo
              </p>
            )}
            <div className="pay-methods" aria-label="Formas de pagamento do plano Pro Fundador">
              {paymentsConfig.founder.methods.map((m) => {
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
              Solicitar acesso antecipado · Fundador <Icon name="arrowRight" size={18} />
            </button>
            <p className="plan-secure"><Icon name="lock" size={14} /> Frete pago pelo cliente · envio a partir do 8º dia corrido (pós-CDC).</p>
          </div>

          <ul className="feature-list feature-list-pro">
            <li className="feature-lead"><Icon name="check" size={17} /><span>Tudo do plano Pro Anual (incluindo Apoio em problemas com o voo), e mais:</span></li>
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
        <div className="matrix matrix-4" role="table" aria-label="Comparação entre os planos Gratuito, Pro e Fundador">
          <div className="matrix-row matrix-head" role="row">
            <span role="columnheader">Recurso</span>
            <span role="columnheader">Gratuito</span>
            <span role="columnheader" className="mx-pro">Pro</span>
            <span role="columnheader" className="mx-pro">Fundador</span>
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
          <h2>Conferido antes de emitir. Sem surpresa no embarque.</h2>
          <p>Cada etapa do Operador de Viagens nasce do mesmo checklist usado em emissões reais: nomes iguais ao passaporte, vistos e conexões, regras de bagagem, cartão de terceiros e confirmação final do valor total antes de pagar.</p>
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
      </div>

      <aside className="oab-footer" aria-label="Aviso legal" data-testid="oab-disclaimer">
        <p>
          <strong>Aviso legal:</strong> O Operador de Viagens é uma plataforma de planejamento e apoio em viagens. Não é escritório de advocacia, não presta serviços jurídicos e não substitui a orientação de um advogado. O apoio em problemas com o voo é informativo e organizacional. Eventual análise ou atuação jurídica é realizada exclusivamente por parceiros independentes, sob responsabilidade deles e mediante contratação direta com o cliente. Não garantimos indenização, compensação ou qualquer resultado. Seus dados só são compartilhados com um parceiro mediante o seu consentimento específico.
        </p>
      </aside>

      {modal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={dialogRef} data-testid="concierge-modal">
            <button type="button" className="icon-round modal-close" onClick={() => setModal(null)} aria-label="Fechar">
              <Icon name="x" size={18} />
            </button>
            <span className="eyebrow"><Icon name="concierge" size={14} /> Acesso antecipado · Concierge</span>
            <h2 id="modal-title">
              {activeTier === 'founder' ? 'Reservar vaga Pro Fundador' : 'Ative seu Operador Pro'}
            </h2>
            <p className="modal-lead">
              {activeTier === 'founder' ? (
                <>
                  <strong>Pro Anual Fundador + Rastreador</strong> — <strong>{formatPrice(founderPrice, currency)}/ano</strong>
                  {currency === 'BRL' && <> (em até 12x de {formatPrice(founderInstallment, 'BRL')} sem juros)</>}.
                  {' '}Lote limitado a {FOUNDER_SPOTS} vagas sob demanda, frete pago pelo cliente, envio a partir do 8º dia corrido (pós-CDC) e limite de 1 kit por CPF/assinatura.
                </>
              ) : (
                <>
                  Plano <strong>Pro {cycleWord}</strong> —{' '}
                  <strong>{formatPrice(cycle === 'monthly' ? prices.monthly : applyAffiliateDiscount(prices.annual, affiliate), currency)}{cycle === 'monthly' ? '/mês' : (currency === 'BRL' ? ' à vista' : '/ano')}</strong>
                  {affiliate && cycle === 'annual' && <> (cupom {affiliate.code}: −{affiliate.discountPercent}%, de {formatPrice(prices.annual, currency)})</>}
                  {' '}(sem brinde físico). O pagamento online ainda não está ativo: nossa equipe confirma tudo com você antes de qualquer cobrança.
                </>
              )}
            </p>

            {promo.coupon && (
              <div className="promo-pill promo-pill-inline">
                <Icon name="ticket" size={14} /> Cupom <strong>{promo.coupon}</strong> incluído no pedido
              </div>
            )}

            {activeTier === 'founder' && (
              <div className="field">
                <label htmlFor="wt">Rastreador preferido (+ porta-tag personalizado)</label>
                <select id="wt" value={tracker} onChange={(e) => setTracker(e.target.value as TrackerChoice)}>
                  {paymentsConfig.founder.trackers.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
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
                <a className="btn btn-secondary btn-block" href={mailUrl} onClick={(e) => { if (!validateLead()) e.preventDefault(); }}>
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
