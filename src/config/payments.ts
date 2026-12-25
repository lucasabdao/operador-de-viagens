import { applyAffiliateDiscount, findByCode } from './affiliates';
/**
 * ============================================================================
 *  CONFIGURAÇÃO DE PREÇOS E PAGAMENTOS — edite somente este arquivo.
 * ============================================================================
 *
 *  1. PREÇOS:
 *     - Pro Mensal (sem brinde físico): R$ 29,90/mês | US$ 5,90/mês
 *     - Pro Anual (sem brinde físico): R$ 239,00 à vista | US$ 49,00/ano
 *     - Pro Anual Fundador + Rastreador: R$ 499,00/ano (em até 12x de R$ 41,58
 *       sem juros) | US$ 99,00/ano — lote limitado a 100 vagas sob demanda
 *
 *  2. GATEWAYS BRASIL (checkout hospedado, sempre começando com https://):
 *     - Asaas         → link de pagamento (7–12x: 3,99% + R$ 0,49, mês a mês c/ opção de antecipação)
 *     - Mercado Pago  → link de pagamento em até 12x sem juros (recebimento D0/D14/D30 conforme simulação no app)
 *     - Cripto        → link de pagamento em cripto (opcional)
 *     - Pay with 𝕏    → checkout do X Money (quando a conta de empresa estiver aprovada)
 *     (Stripe fica fora / não conectado por enquanto.)
 *
 *  3. SEGURANÇA & LIQUIDAÇÃO:
 *     - Enquanto os links estiverem vazios (''), os botões de pagamento online
 *       ficam explicitamente desabilitados ("Pagamento online ainda não está ativo").
 *     - Nenhum dado de cartão é coletado neste app (somente redirecionamento https://).
 *     - Não há escrow nem retenção intermediária: o pagamento vai direto para a
 *       conta do gateway conectado no momento da compra.
 *     - Nunca coloque chaves secretas (sk_..., whsec_..., tokens) aqui.
 */

export type BillingCycle = 'monthly' | 'annual';
export type PriceCurrency = 'BRL' | 'USD';
export type PaymentMethodId = 'asaas' | 'mercadopago' | 'crypto' | 'xmoney';
export type PlanTier = 'pro' | 'founder';
export type TrackerChoice = 'airtag' | 'mototag2';

export interface CyclePrices {
  monthly: number;
  annual: number;
}

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  label: string;
  detail: string;
  links: Record<BillingCycle, string>;
}

export interface FounderMethodConfig {
  id: PaymentMethodId;
  label: string;
  detail: string;
  link: string;
}

export interface PromoContext {
  utmSource: string | null;
  coupon: string | null;
  /** ref= validado na lista de parceiros (src/config/affiliates.ts). */
  ref?: string | null;
}

export const paymentsConfig = {
  /** Moeda exibida primeiro na página de planos. */
  defaultCurrency: 'BRL' as PriceCurrency,

  /** Gateways ativos no Brasil: Asaas e Mercado Pago (Stripe não conectado por enquanto). */
  gateways: {
    brazil: ['asaas', 'mercadopago'] as const,
    stripeConnected: false,
  },

  /** Pro (somente assinatura digital, sem brinde físico). */
  pricing: {
    BRL: { monthly: 29.9, annual: 239.0 },
    USD: { monthly: 5.9, annual: 49.0 },
  } as Record<PriceCurrency, CyclePrices>,

  methods: [
    {
      id: 'asaas',
      label: 'Asaas',
      detail: 'Pix, boleto ou cartão',
      links: { monthly: '', annual: '' }, // ← cole aqui os links de pagamento do Asaas (https://)
    },
    {
      id: 'mercadopago',
      label: 'Mercado Pago',
      detail: 'Link de pagamento · cartão e Pix',
      links: { monthly: '', annual: '' }, // ← cole aqui os links do Mercado Pago (https://)
    },
    {
      id: 'crypto',
      label: 'Cripto',
      detail: 'USDC · BTC · ETH · SOL',
      links: { monthly: '', annual: '' }, // ← cole aqui o link de pagamento em cripto (https://)
    },
    {
      id: 'xmoney',
      label: 'Pay with 𝕏',
      detail: 'X Money',
      links: { monthly: '', annual: '' }, // ← cole aqui o checkout do X Money (https://)
    },
  ] as PaymentMethodConfig[],

  /** Tier Pro Anual Fundador + Rastreador (lote limitado sob demanda). */
  founder: {
    maxSpots: 100,
    dispatchAfterDays: 8,
    limitPerCpf: 1,
    shippingPaidByCustomer: true,
    installments: 12,
    pricing: {
      BRL: 499.0,
      USD: 99.0,
    } as Record<PriceCurrency, number>,
    trackers: [
      { id: 'airtag' as TrackerChoice, label: 'Apple AirTag' },
      { id: 'mototag2' as TrackerChoice, label: 'Moto Tag 2 (Android)' },
    ],
    methods: [
      {
        id: 'asaas',
        label: 'Asaas',
        detail: 'Até 12x de R$ 41,58 sem juros',
        link: '', // ← cole aqui o link de pagamento Asaas do Fundador (https://)
      },
      {
        id: 'mercadopago',
        label: 'Mercado Pago',
        detail: 'Até 12x de R$ 41,58 sem juros',
        link: '', // ← cole aqui o link Mercado Pago do Fundador (https://)
      },
      {
        id: 'crypto',
        label: 'Cripto',
        detail: 'USDC · BTC · ETH · SOL',
        link: '', // ← cole aqui o link de pagamento em cripto do Fundador (https://)
      },
      {
        id: 'xmoney',
        label: 'Pay with 𝕏',
        detail: 'X Money',
        link: '', // ← cole aqui o checkout do X Money do Fundador (https://)
      },
    ] as FounderMethodConfig[],
  },

  contact: {
    whatsapp: '', // ← ex.: '15551234567' (somente números, com código do país)
    email: '', // ← ex.: 'contato@seudominio.com'
  },
};

/** Aceita apenas links https:// válidos (evita javascript:, http inseguro etc.). */
export function safeCheckoutUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!/^https:\/\//i.test(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export function checkoutUrlFor(method: PaymentMethodId, cycle: BillingCycle, config = paymentsConfig): string | null {
  const m = config.methods.find((x) => x.id === method);
  return m ? safeCheckoutUrl(m.links[cycle]) : null;
}

export function founderCheckoutUrlFor(method: PaymentMethodId, config = paymentsConfig): string | null {
  const m = config.founder.methods.find((x) => x.id === method);
  return m ? safeCheckoutUrl(m.link) : null;
}

export function hasActiveCheckout(tier: PlanTier, cycle: BillingCycle, config = paymentsConfig): boolean {
  if (tier === 'founder') {
    return config.founder.methods.some((m) => !!safeCheckoutUrl(m.link));
  }
  return config.methods.some((m) => !!safeCheckoutUrl(m.links[cycle]));
}

/** Percentual de economia do plano anual em relação a 12 mensalidades (arredondado). */
export function annualSavingsPercent(prices: CyclePrices): number {
  const full = prices.monthly * 12;
  if (!(full > 0) || !(prices.annual >= 0) || prices.annual >= full) return 0;
  return Math.round(((full - prices.annual) / full) * 100);
}

/** Valor mensal equivalente do plano anual. */
export function annualMonthlyEquivalent(prices: CyclePrices): number {
  return prices.annual / 12;
}

/** Valor de cada parcela (12x sem juros) do plano Fundador em BRL. */
export function founderInstallmentValue(currency: PriceCurrency, config = paymentsConfig): number {
  return Math.floor((config.founder.pricing[currency] / config.founder.installments) * 100) / 100;
}

export function formatPrice(value: number, currency: PriceCurrency): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function cycleLabel(cycle: BillingCycle): string {
  return cycle === 'monthly' ? 'mensal' : 'anual';
}

export function whatsappDigits(raw: string): string {
  return (raw || '').replace(/\D/g, '');
}

/** Monta o link wa.me com a mensagem pronta; retorna null se não houver número configurado. */
export function whatsappLeadUrl(message: string, raw: string = paymentsConfig.contact.whatsapp): string | null {
  const digits = whatsappDigits(raw);
  if (digits.length < 10 || digits.length > 15) return null;
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
}

export function mailtoLeadUrl(message: string, email: string = paymentsConfig.contact.email, subject = 'Acesso antecipado ao Operador de Viagens Pro'): string | null {
  const e = (email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return null;
  return 'mailto:' + e + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
}

function sanitizeToken(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  return cleaned || null;
}

/**
 * Extrai a aba e parâmetros UTM/cupom tanto de `?utm_source=...&cupom=...#planos`
 * quanto de `#planos?utm_source=...&cupom=...`, sem quebrar o roteamento por hash.
 */
export function parseRouteAndPromo(search: string, hash: string): { tabId: string; promo: PromoContext } {
  const cleanHash = (hash || '').replace(/^#/, '');
  const qIndex = cleanHash.indexOf('?');
  const tabId = (qIndex === -1 ? cleanHash : cleanHash.slice(0, qIndex)).toLowerCase();
  const hashQuery = qIndex === -1 ? '' : cleanHash.slice(qIndex + 1);

  const searchParams = new URLSearchParams(search || '');
  const hashParams = new URLSearchParams(hashQuery);

  const rawUtm = hashParams.get('utm_source') ?? searchParams.get('utm_source');
  const rawCoupon = hashParams.get('cupom') ?? hashParams.get('coupon') ?? searchParams.get('cupom') ?? searchParams.get('coupon');

  const utmSource = sanitizeToken(rawUtm)?.toLowerCase() ?? null;
  const coupon = sanitizeToken(rawCoupon)?.toUpperCase() ?? null;

  return { tabId, promo: { utmSource, coupon } };
}

export interface LeadInfo {
  name: string;
  email: string;
  whatsapp: string;
  tier?: PlanTier;
  cycle: BillingCycle;
  currency: PriceCurrency;
  method: PaymentMethodId | null;
  tracker?: TrackerChoice;
  promo?: PromoContext;
}

export function buildLeadMessage(lead: LeadInfo, config = paymentsConfig): string {
  const tier: PlanTier = lead.tier ?? 'pro';
  const method = lead.method ? config.methods.find((m) => m.id === lead.method)?.label : null;
  const lines: string[] = [];

  if (tier === 'founder') {
    const price = config.founder.pricing[lead.currency];
    const trackerLabel = config.founder.trackers.find((t) => t.id === lead.tracker)?.label ?? 'Apple AirTag';
    const instText = lead.currency === 'BRL'
      ? ' (em até ' + config.founder.installments + 'x de ' + formatPrice(founderInstallmentValue('BRL', config), 'BRL') + ' sem juros)'
      : '';
    lines.push('Olá! Quero garantir uma vaga no Operador de Viagens Pro Anual Fundador + Rastreador.');
    lines.push('Plano: Pro Anual Fundador + Rastreador (' + formatPrice(price, lead.currency) + '/ano' + instText + ' · lote de ' + config.founder.maxSpots + ' vagas sob demanda)');
    lines.push('Rastreador preferido: ' + trackerLabel + ' + porta-tag personalizado');
  } else {
    const basePrice = config.pricing[lead.currency][lead.cycle];
    const price = lead.cycle === 'annual' && lead.promo?.coupon ? applyAffiliateDiscount(basePrice, findByCode(lead.promo.coupon)) : basePrice;
    const suffix = lead.cycle === 'monthly' ? '/mês' : (lead.currency === 'BRL' ? ' à vista' : '/ano');
    lines.push('Olá! Quero o acesso antecipado ao Operador de Viagens Pro.');
    lines.push('Plano: Pro ' + cycleLabel(lead.cycle) + ' (' + formatPrice(price, lead.currency) + suffix + ' · sem brinde físico)');
  }

  if (method) lines.push('Forma de pagamento preferida: ' + method);
  if (lead.promo?.coupon) lines.push('Cupom informado: ' + lead.promo.coupon);
  if (lead.promo?.ref) lines.push('Indicação (ref): ' + lead.promo.ref);
  if (lead.promo?.utmSource) lines.push('Origem: ' + lead.promo.utmSource);
  if (lead.name.trim()) lines.push('Nome: ' + lead.name.trim());
  if (lead.email.trim()) lines.push('E-mail: ' + lead.email.trim());
  if (lead.whatsapp.trim()) lines.push('WhatsApp: ' + lead.whatsapp.trim());
  return lines.join('\n');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
