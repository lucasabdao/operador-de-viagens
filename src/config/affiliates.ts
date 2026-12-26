/**
 * ============================================================================
 *  PROGRAMA DE PARCEIROS / CUPONS DE AFILIADOS — edite somente este arquivo.
 * ============================================================================
 *
 *  Para adicionar um novo influenciador, acrescente um item em `affiliates`.
 *  A interface, o rastreamento (?ref= / ?cupom=) e as mensagens do Concierge
 *  leem esta lista automaticamente.
 *  Os links oficiais usam a origem atual + BASE_URL, então acompanham o
 *  domínio em que o app estiver publicado.
 *
 *  Regras comerciais (definidas pelo Lucas):
 *   - Desconto para o cliente: 10% no Pro Anual e nos SKUs da #loja.
 *   - Lote Fundador (R$ 499/ano, com rastreador físico): SEM desconto —
 *     a margem do hardware é preservada; o cupom dá prioridade nas 10 vagas.
 *   - Remuneração do parceiro: ver PARCERIAS.md.
 */

import { publicAppUrl } from '../lib/site';

export interface Affiliate {
  /** Código do cupom, sempre em maiúsculas. */
  code: string;
  /** Identificador de indicação usado em ?ref=, sempre em minúsculas. */
  ref: string;
  /** Nome de exibição do parceiro. */
  name: string;
  /** @ do parceiro, quando houver. */
  handle?: string;
  /** Perfil público do parceiro. */
  profileUrl?: string;
  /** Link oficial de divulgação. */
  officialLink: string;
  /** Desconto do cliente em % (Pro Anual e #loja). */
  discountPercent: number;
  kind: 'influencer' | 'qr-insert';
}

export const affiliates: Affiliate[] = [
  {
    code: 'VANESSA',
    ref: 'vanessaabdao',
    name: 'Vanessa Abdão',
    handle: '@vanessaabdao',
    profileUrl: 'https://www.instagram.com/vanessaabdao',
    officialLink: publicAppUrl('#planos?ref=vanessaabdao&cupom=VANESSA'),
    discountPercent: 10,
    kind: 'influencer',
  },
  {
    code: 'VIAJANTE',
    ref: 'viajante',
    name: 'Cartão QR Code (encarte na embalagem)',
    officialLink: publicAppUrl('?utm_source=embalagem&cupom=VIAJANTE#planos'),
    discountPercent: 10,
    kind: 'qr-insert',
  },
];

export interface Attribution {
  code: string;
  ref: string;
}

export const ATTRIBUTION_KEY = 'odv-affiliate-attribution';

/** Sanitiza um token de URL: apenas letras, números, _ e -, até 32 caracteres. */
export function sanitizeAffiliateToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = String(raw).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  return cleaned || null;
}

export function findByCode(code: string | null | undefined): Affiliate | null {
  const c = sanitizeAffiliateToken(code)?.toUpperCase();
  if (!c) return null;
  return affiliates.find((a) => a.code === c) ?? null;
}

export function findByRef(ref: string | null | undefined): Affiliate | null {
  const r = sanitizeAffiliateToken(ref)?.toLowerCase();
  if (!r) return null;
  return affiliates.find((a) => a.ref === r) ?? null;
}

function queryFromHash(hash: string): string {
  const clean = (hash || '').replace(/^#/, '');
  const i = clean.indexOf('?');
  return i === -1 ? '' : clean.slice(i + 1);
}

/**
 * Lê ?ref= e ?cupom= tanto antes do hash (`?ref=...&cupom=...#planos`)
 * quanto depois (`#planos?ref=...&cupom=...`). Só retorna parceiros da lista.
 * O cupom tem prioridade; se só o ref for válido, usa o parceiro do ref.
 */
export function parseAttribution(search: string, hash: string): Attribution | null {
  const sp = new URLSearchParams(search || '');
  const hp = new URLSearchParams(queryFromHash(hash));
  const rawCoupon = hp.get('cupom') ?? hp.get('coupon') ?? sp.get('cupom') ?? sp.get('coupon');
  const rawRef = hp.get('ref') ?? sp.get('ref');
  const byCode = findByCode(rawCoupon);
  if (byCode) return { code: byCode.code, ref: byCode.ref };
  const byRef = findByRef(rawRef);
  if (byRef) return { code: byRef.code, ref: byRef.ref };
  return null;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function safeParse(raw: string | null): Attribution | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as { code?: unknown };
    const a = typeof obj?.code === 'string' ? findByCode(obj.code) : null;
    return a ? { code: a.code, ref: a.ref } : null;
  } catch {
    return null;
  }
}

export function readStoredAttribution(local?: StorageLike | null, session?: StorageLike | null): Attribution | null {
  for (const s of [session, local]) {
    try {
      const a = safeParse(s ? s.getItem(ATTRIBUTION_KEY) : null);
      if (a) return a;
    } catch {
      /* armazenamento indisponível */
    }
  }
  return null;
}

export function storeAttribution(attr: Attribution | null, local?: StorageLike | null, session?: StorageLike | null): void {
  for (const s of [local, session]) {
    if (!s) continue;
    try {
      if (attr) s.setItem(ATTRIBUTION_KEY, JSON.stringify(attr));
      else s.removeItem(ATTRIBUTION_KEY);
    } catch {
      /* armazenamento indisponível */
    }
  }
}

/** Atribuição ativa: URL válida vence; senão, a salva no navegador. */
export function resolveAttribution(
  search: string,
  hash: string,
  local?: StorageLike | null,
  session?: StorageLike | null,
): Attribution | null {
  const fromUrl = parseAttribution(search, hash);
  if (fromUrl) {
    storeAttribution(fromUrl, local, session);
    return fromUrl;
  }
  return readStoredAttribution(local, session);
}

export function affiliateFor(attr: Attribution | null | undefined): Affiliate | null {
  return attr ? findByCode(attr.code) : null;
}

/** Aplica o desconto do parceiro e arredonda para centavos. */
export function applyAffiliateDiscount(price: number, affiliate: Affiliate | null): number {
  if (!affiliate || !(affiliate.discountPercent > 0)) return price;
  return Math.round(price * (1 - affiliate.discountPercent / 100) * 100) / 100;
}

/** Texto do selo de cupom ativo. */
export function couponBadgeText(affiliate: Affiliate): string {
  const base = 'Cupom ' + affiliate.code + ' aplicado';
  return affiliate.handle ? base + ' · Indicação ' + affiliate.handle : base;
}

/** Linhas de atribuição para mensagens de acesso antecipado / Concierge / WhatsApp. */
export function attributionLines(affiliate: Affiliate | null): string[] {
  if (!affiliate) return [];
  const lines = ['Cupom: ' + affiliate.code + ' (' + affiliate.discountPercent + '% no Pro Anual e na Loja; Lote Fundador mantém o valor com prioridade nas vagas)'];
  lines.push('Indicação: ' + (affiliate.handle ?? affiliate.name) + ' (ref=' + affiliate.ref + ')');
  return lines;
}
