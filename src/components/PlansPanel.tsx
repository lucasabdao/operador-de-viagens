import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import { Icon, AppleLogo, XLogo, type IconName } from './icons';
import {
  annualMonthlyEquivalent,
  annualSavingsPercent,
  buildLeadMessage,
  checkoutUrlFor,
  formatPrice,
  isValidEmail,
  mailtoLeadUrl,
  paymentsConfig,
  whatsappLeadUrl,
  type BillingCycle,
  type PaymentMethodId,
  type PriceCurrency,
} from '../config/payments';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onStart: () => void;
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
];

type Cell = boolean | string;
const MATRIX: { label: string; free: Cell; pro: Cell }[] = [
  { label: 'Buscador multi-fonte (voos, hotéis e carros)', free: true, pro: true },
  { label: 'Alertas Erro Zero', free: true, pro: true },
  { label: 'Comparador de cotações', free: 'Até 4', pro: 'Ilimitado' },
  { label: 'Simulador de orçamento BRL/USD', free: true, pro: true },
  { label: 'Roteiro e checklist Erro Zero', free: true, pro: true },
  { label: 'Viagens salvas', free: 'Neste aparelho', pro: 'Na nuvem, ilimitadas' },
  { label: 'Busca ao vivo dentro do app', free: false, pro: true },
  { label: 'Câmbio automático', free: false, pro: true },
  { label: 'Alertas de queda de preço por e-mail e WhatsApp', free: false, pro: true },
  { label: 'Concierge de emissão com conferência Erro Zero', free: false, pro: true },
  { label: 'Link compartilhável do roteiro e PDF avançado', free: false, pro: true },
];

const FAQ: { q: string; a: string }[] = [
  { q: 'O plano gratuito deixa de funcionar?', a: 'Não. Buscador, alertas Erro Zero, comparador, orçamento e roteiro continuam gratuitos. O Pro adiciona automação, nuvem e atendimento especializado.' },
  { q: 'Como funciona o acesso antecipado?', a: 'Escolha o plano e a forma de pagamento. Se o checkout ainda não estiver liberado para você, abrimos o atendimento Concierge: você envia seu pedido e nossa equipe confirma valor, forma de pagamento e ativação antes de qualquer cobrança.' },
  { q: 'Quais formas de pagamento vocês aceitam?', a: 'Cartão de crédito e débito, Apple Pay, cripto (USDC, BTC, ETH e SOL) e Pay with 𝕏 pelo X Money. Você escolhe a que preferir na hora de assinar.' },
  { q: 'Posso cancelar quando quiser?', a: 'Sim. A assinatura pode ser cancelada a qualquer momento e continua ativa até o fim do período já pago.' },
  { q: 'O Pro compra a passagem por mim?', a: 'O app continua abrindo as buscas nas plataformas externas. No Concierge, um especialista acompanha a emissão com você e confere cada detalhe pela metodologia Erro Zero antes da compra.' },
  { q: 'Meus dados de viagem ficam seguros?', a: 'Hoje suas buscas, cotações e roteiros ficam salvos apenas no seu navegador. No Pro, a sincronização na nuvem usa acesso protegido por login.' },
];

function CellView({ value }: { value: Cell }) {
  if (value === true) return <span className="mx-yes"><Icon name="check" size={17} /><span className="sr-only">Incluído</span></span>;
  if (value === false) return <span className="mx-no"><Icon name="x" size={15} /><span className="sr-only">Não incluído</span></span>;
  return <span className="mx-text">{value}</span>;
}

function MethodIcon({ id }: { id: PaymentMethodId }) {
  if (id === 'xmoney') return <XLogo size={15} />;
  if (id === 'crypto') return <Icon name="coin" size={18} />;
  return <Icon name="card" size={18} />;
}

export default function PlansPanel({ setState, onStart }: Props) {
  const [cycle, setCycle] = useState<BillingCycle>('annual');
  const [currency, setCurrency] = useState<PriceCurrency>(paymentsConfig.defaultCurrency);
  const [modal, setModal] = useState<{ method: PaymentMethodId | null } | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const prices = paymentsConfig.pricing[currency];
  const savings = annualSavingsPercent(prices);
  const proPrice = cycle === 'monthly' ? prices.monthly : annualMonthlyEquivalent(prices);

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

  function choose(method: PaymentMethodId | null) {
    if (method) {
      const url = checkoutUrlFor(method, cycle);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }
    }
    setError('');
    setCopied(false);
    setModal({ method });
  }

  const lead = { name, email, whatsapp, cycle, currency, method: modal?.method ?? null };
  const message = buildLeadMessage(lead);
  const waUrl = whatsappLeadUrl(message);
  const mailUrl = mailtoLeadUrl(message);

  function validateLead(): boolean {
    if (!name.trim()) { setError('Informe seu nome.'); return false; }
    if (!isValidEmail(email)) { setError('Informe um e-mail válido.'); return false; }
    setError('');
    setState((s) => ({ ...s, waitlist: [...(Array.isArray(s.waitlist) ? s.waitlist : []), { name: name.trim(), email: email.trim(), whatsapp: whatsapp.trim(), plan: 'pro', createdAt: new Date().toISOString() }] }));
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

      <div className="plans">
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

        <article className="plan plan-pro" data-testid="plan-pro">
          <span className="plan-badge"><Icon name="sparkles" size={13} /> Mais escolhido</span>
          <header className="plan-head">
            <h2>Pro</h2>
            <p className="plan-sub">Para quem quer o melhor preço e zero surpresa na emissão.</p>
          </header>
          <div className="plan-price" data-testid="pro-price">
            <strong>{formatPrice(proPrice, currency)}</strong><span>/mês</span>
          </div>
          <p className="plan-billing-note">
            {cycle === 'annual'
              ? <>Cobrado anualmente: {formatPrice(prices.annual, currency)}/ano{savings > 0 && <> · economia de {savings}%</>}</>
              : <>Cobrado mensalmente · no anual sai por {formatPrice(annualMonthlyEquivalent(prices), currency)}/mês</>}
          </p>

          <div className="pay-methods" aria-label="Formas de pagamento">
            {paymentsConfig.methods.map((m) => (
              <button key={m.id} type="button" className={'pay-btn pay-' + m.id} onClick={() => choose(m.id)} data-testid={'pay-' + m.id}>
                <span className="pay-btn-main">
                  {m.id === 'card' ? <><Icon name="card" size={18} /><AppleLogo size={17} /></> : <MethodIcon id={m.id} />}
                  <span>{m.id === 'xmoney' ? <>Pay with <XLogo size={13} /></> : m.label}</span>
                </span>
                <small>{m.detail}</small>
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => choose(null)} data-testid="pro-cta">
            Quero o Pro {cycleWord} <Icon name="arrowRight" size={18} />
          </button>
          <p className="plan-secure"><Icon name="lock" size={14} /> Pagamento seguro. Você confirma o valor antes de qualquer cobrança.</p>

          <ul className="feature-list feature-list-pro">
            <li className="feature-lead"><Icon name="check" size={17} /><span>Tudo do plano Gratuito, e mais:</span></li>
            {PRO_FEATURES.map((f) => (
              <li key={f.title}><Icon name={f.icon} size={17} /><span><strong>{f.title}</strong><small>{f.text}</small></span></li>
            ))}
          </ul>
        </article>
      </div>

      <div className="pay-strip" aria-label="Formas de pagamento aceitas">
        <span className="pay-strip-label">Pague do seu jeito</span>
        <span className="pay-chip"><Icon name="card" size={16} /> Cartão</span>
        <span className="pay-chip"><AppleLogo size={15} /> Apple Pay</span>
        <span className="pay-chip"><Icon name="coin" size={16} /> USDC · BTC · ETH · SOL</span>
        <span className="pay-chip"><XLogo size={13} /> Pay</span>
      </div>

      <div className="card matrix-card">
        <div className="card-title"><h2>Compare os planos</h2></div>
        <div className="matrix" role="table" aria-label="Comparação entre os planos Gratuito e Pro">
          <div className="matrix-row matrix-head" role="row">
            <span role="columnheader">Recurso</span>
            <span role="columnheader">Gratuito</span>
            <span role="columnheader" className="mx-pro">Pro</span>
          </div>
          {MATRIX.map((row) => (
            <div className="matrix-row" role="row" key={row.label}>
              <span role="cell">{row.label}</span>
              <span role="cell"><CellView value={row.free} /></span>
              <span role="cell" className="mx-pro"><CellView value={row.pro} /></span>
            </div>
          ))}
        </div>
      </div>

      <div className="trust">
        <div className="trust-icon"><Icon name="shield" size={26} /></div>
        <div>
          <span className="eyebrow">Metodologia Erro Zero</span>
          <h2>Cada detalhe conferido antes de pagar.</h2>
          <p>Nomes iguais ao documento, datas e fusos, bagagem, regras da tarifa, vistos e pagamento: o checklist que evita prejuízo está no coração do Operador de Viagens — e no Pro, um especialista revisa com você.</p>
          <ul className="trust-points">
            <li><Icon name="check" size={16} /> Conferência antes da emissão</li>
            <li><Icon name="check" size={16} /> Confirmação do bilhete emitido</li>
            <li><Icon name="check" size={16} /> Check-in acompanhado</li>
          </ul>
        </div>
      </div>

      <div className="card faq">
        <div className="card-title"><h2>Perguntas frequentes</h2></div>
        {FAQ.map((item) => (
          <details key={item.q} className="faq-item">
            <summary>{item.q}<Icon name="chevronDown" size={18} /></summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>

      {modal && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={dialogRef} data-testid="concierge-modal">
            <button type="button" className="icon-round modal-close" onClick={() => setModal(null)} aria-label="Fechar"><Icon name="x" size={18} /></button>
            <span className="eyebrow"><Icon name="concierge" size={14} /> Acesso antecipado · Concierge</span>
            <h2 id="modal-title">Garanta seu Pro {cycleWord}</h2>
            <p className="modal-lead">
              {modal.method
                ? <>Você escolheu pagar com <strong>{paymentsConfig.methods.find((m) => m.id === modal.method)?.label}</strong>. </>
                : null}
              Deixe seu contato e nossa equipe confirma com você o valor de <strong>{formatPrice(cycle === 'monthly' ? prices.monthly : prices.annual, currency)}</strong> ({cycleWord}) e ativa seu acesso.
            </p>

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
            <p className="muted small">Sem cobrança agora. Nada é pago sem a sua confirmação.</p>
          </div>
        </div>
      )}
    </section>
  );
}
