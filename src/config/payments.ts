/**
 * ============================================================================
 *  CONFIGURAÇÃO DE PREÇOS E PAGAMENTOS — edite somente este arquivo.
 * ============================================================================
 *
 *  1. PREÇOS: ajuste pricing.BRL e pricing.USD (mensal e anual).
 *     Os valores abaixo são SUGESTÕES para revisão — troque pelos preços finais.
 *
 *  2. LINKS DE PAGAMENTO: cole a URL de cada checkout (sempre começando com https://).
 *     - Cartão / Apple Pay  → Payment Link do Stripe (um para mensal, outro para anual)
 *     - Cripto              → link/checkout em cripto (Stripe stablecoins, MoonPay Commerce etc.)
 *     - Pay with 𝕏          → checkout do X Money (quando a conta de empresa estiver aprovada)
 *     Enquanto um link estiver vazio (''), o botão abre o atendimento
 *     "Acesso antecipado / Concierge" (WhatsApp, se configurado, ou pedido por mensagem).
 *
 *  3. CONTATO: informe o WhatsApp comercial (somente números, com código do país,
 *     ex.: 15551234567) e/ou um e-mail para receber os pedidos de acesso antecipado.
 *
 *  Nunca coloque chaves secretas (sk_..., tokens) aqui — este arquivo vai para o navegador.
 *  Use apenas links públicos de checkout.
 */

export type BillingCycle = 'monthly' | 'annual';
export type PriceCurrency = 'BRL' | 'USD';
export type PaymentMethodId = 'card' | 'crypto' | 'xmoney';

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

export const paymentsConfig = {
  /** Moeda exibida primeiro na página de planos. */
  defaultCurrency: 'BRL' as PriceCurrency,

  /** PREÇOS PADRÃO PARA REVISÃO — substitua pelos valores finais. */
  pricing: {
    BRL: { monthly: 29.9, annual: 239.0 },
    USD: { monthly: 5.9, annual: 49.0 },
  } as Record<PriceCurrency, CyclePrices>,

  methods: [
    {
      id: 'card',
      label: 'Cartão / Apple Pay',
      detail: 'Crédito, débito e Apple Pay',
      links: { monthly: '', annual: '' }, // ← cole aqui os Payment Links do Stripe
    },
    {
      id: 'crypto',
      label: 'Cripto',
      detail: 'USDC · BTC · ETH · SOL',
      links: { monthly: '', annual: '' }, // ← cole aqui o link de pagamento em cripto
    },
    {
      id: 'xmoney',
      label: 'Pay with 𝕏',
      detail: 'X Money',
      links: { monthly: '', annual: '' }, // ← cole aqui o checkout do X Money
    },
  ] as PaymentMethodConfig[],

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

export interface LeadInfo {
  name: string;
  email: string;
  whatsapp: string;
  cycle: BillingCycle;
  currency: PriceCurrency;
  method: PaymentMethodId | null;
}

export function buildLeadMessage(lead: LeadInfo, config = paymentsConfig): string {
  const price = config.pricing[lead.currency][lead.cycle];
  const method = lead.method ? config.methods.find((m) => m.id === lead.method)?.label : null;
  const lines = [
    'Olá! Quero o acesso antecipado ao Operador de Viagens Pro.',
    'Plano: Pro ' + cycleLabel(lead.cycle) + ' (' + formatPrice(price, lead.currency) + (lead.cycle === 'monthly' ? '/mês' : '/ano') + ')',
  ];
  if (method) lines.push('Forma de pagamento preferida: ' + method);
  if (lead.name.trim()) lines.push('Nome: ' + lead.name.trim());
  if (lead.email.trim()) lines.push('E-mail: ' + lead.email.trim());
  if (lead.whatsapp.trim()) lines.push('WhatsApp: ' + lead.whatsapp.trim());
  return lines.join('\n');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
