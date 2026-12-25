/**
 * ============================================================================
 *  CONFIGURAÇÃO DA LOJA (#loja)
 * ============================================================================
 *
 *  Links de compra: cole URLs públicas começando com https:// em ownStore ou
 *  mercadoLivre. Enquanto vazios (''), o visitante pode entrar na lista de
 *  espera / atendimento Concierge sem nenhuma coleta de dados de cartão.
 *
 *  Apple AirTag: preço de tabela para o público geral. O 50% OFF
 *  (1 un. R$ 149,50 · kit 4 un. R$ 499,50) é exclusivo dos 100 primeiros
 *  do lote Founder (Pro Anual à vista de R$ 239,00).
 */
import type { IconName } from '../components/icons';
import { formatPrice, paymentsConfig, safeCheckoutUrl } from './payments';
import { applyAffiliateDiscount, findByCode } from './affiliates';

export type StoreChannel = 'ownStore' | 'mercadoLivre';

export interface StoreProduct {
  id: string;
  name: string;
  category: string;
  priceBrl: number;
  subtitle: string;
  specs: string[];
  icon: IconName;
  links: Record<StoreChannel, string>;
  /** 50% OFF exclusivo do lote Founder (100 primeiros no Pro Anual à vista). */
  founderDiscount?: boolean;
}

export const storeConfig = {
  products: [
    {
      id: 'tech-pouch',
      name: 'Tech Pouch organizador de cabos',
      category: 'Organização',
      priceBrl: 59.9,
      subtitle: 'Cabos, carregadores, adaptadores e power bank organizados sem emaranhado.',
      specs: [
        'Divisórias elásticas de acesso rápido',
        'Tecido estruturado resistente a respingos',
        'Formato compacto para mochila de bordo',
      ],
      icon: 'package',
      links: { ownStore: '', mercadoLivre: '' },
    },
    {
      id: 'kit-mala-6',
      name: 'Kit organizador de mala (6 peças)',
      category: 'Bagagem',
      priceBrl: 69.9,
      subtitle: 'Cubos leves e respiráveis para separar roupas, calçados e itens essenciais.',
      specs: [
        '6 peças em tamanhos complementares',
        'Tela superior para visualizar sem desfazer a mala',
        'Otimizado para mala de bordo 10 kg',
      ],
      icon: 'layers',
      links: { ownStore: '', mercadoLivre: '' },
    },
    {
      id: 'kit-necessaire-3',
      name: 'Kit necessaire impermeável (3 peças)',
      category: 'Higiene',
      priceBrl: 64.9,
      subtitle: 'Proteção contra vazamentos para líquidos, higiene pessoal e itens de voo.',
      specs: [
        'Conjunto com 3 tamanhos (P, M e G)',
        'Acabamento impermeável e fácil de limpar',
        'Prático para inspeção de bagagem de mão',
      ],
      icon: 'droplet',
      links: { ownStore: '', mercadoLivre: '' },
    },
    {
      id: 'porta-passaporte',
      name: 'Porta-passaporte PU minimalista',
      category: 'Documentos',
      priceBrl: 89.9,
      subtitle: 'Passaporte, cartões de embarque e chip internacional protegidos em um só lugar.',
      specs: [
        'Acabamento PU fosco de toque suave',
        'Compartimentos dedicados para passaporte e cartões',
        'Perfil fino para bolso ou bolsa de bordo',
      ],
      icon: 'passport',
      links: { ownStore: '', mercadoLivre: '' },
    },
    {
      id: 'airtag-1',
      name: 'Apple AirTag (1 unidade)',
      category: 'Rastreamento',
      priceBrl: 299.0,
      founderDiscount: true,
      subtitle: 'Rastreador Apple para mala, mochila ou chaveiro. Preço Founder exclusivo para os 100 primeiros.',
      specs: [
        '1 unidade Apple AirTag',
        'Preço de tabela: R$ 299,00',
        'Founder (100 primeiros no Pro Anual à vista): R$ 149,50',
      ],
      icon: 'radar',
      links: { ownStore: '', mercadoLivre: '' },
    },
    {
      id: 'airtag-4',
      name: 'Apple AirTag (kit com 4 unidades)',
      category: 'Rastreamento',
      priceBrl: 999.0,
      founderDiscount: true,
      subtitle: 'Kit com 4 AirTags para família ou várias malas. Preço Founder exclusivo para os 100 primeiros.',
      specs: [
        'Kit com 4 unidades Apple AirTag',
        'Preço de tabela: R$ 999,00',
        'Founder (100 primeiros no Pro Anual à vista): R$ 499,50',
      ],
      icon: 'radar',
      links: { ownStore: '', mercadoLivre: '' },
    },
  ] as StoreProduct[],
};

export function storeLinkFor(product: StoreProduct, channel: StoreChannel): string | null {
  return safeCheckoutUrl(product.links[channel]);
}

export function hasActiveStoreLink(product: StoreProduct): boolean {
  return !!storeLinkFor(product, 'ownStore') || !!storeLinkFor(product, 'mercadoLivre');
}

export function isFounderAirTag(product: StoreProduct): boolean {
  return !!product.founderDiscount;
}

/** Preço Founder com 50% OFF, arredondado para centavos. */
export function founderAirTagPrice(product: StoreProduct): number | null {
  if (!product.founderDiscount) return null;
  return Math.round(product.priceBrl * (1 - paymentsConfig.founder.airTagDiscountPercent / 100) * 100) / 100;
}

export function storeDisplayPrice(product: StoreProduct, couponCode?: string | null): number {
  if (product.founderDiscount) return product.priceBrl;
  return couponCode ? applyAffiliateDiscount(product.priceBrl, findByCode(couponCode)) : product.priceBrl;
}

export interface StoreLeadInfo {
  product: StoreProduct;
  preferredChannel: StoreChannel;
  name: string;
  email: string;
  whatsapp: string;
  coupon?: string | null;
  ref?: string | null;
}

export function buildStoreLeadMessage(lead: StoreLeadInfo): string {
  const channelLabel = lead.preferredChannel === 'ownStore' ? 'Loja Própria' : 'Mercado Livre';
  const founderPrice = founderAirTagPrice(lead.product);
  const price = storeDisplayPrice(lead.product, lead.coupon);
  const couponNote = !lead.product.founderDiscount && lead.coupon ? ' com cupom ' + lead.coupon : '';
  const lines = [
    'Olá! Quero reservar / entrar na lista de espera de um item da Loja Operador.',
    'Produto: ' + lead.product.name + ' (' + formatPrice(price, 'BRL') + couponNote + ')',
    'Canal preferido: ' + channelLabel,
  ];
  if (founderPrice != null) {
    lines.push(
      'Preço Founder (exclusivo dos ' + paymentsConfig.founder.maxSpots + ' primeiros no Pro Anual à vista de R$ 239,00): ' + formatPrice(founderPrice, 'BRL') + ' · 50% OFF',
    );
  }
  if (lead.coupon) lines.push('Cupom informado: ' + lead.coupon);
  if (lead.ref) lines.push('Indicação (ref): ' + lead.ref);
  if (lead.name.trim()) lines.push('Nome: ' + lead.name.trim());
  if (lead.email.trim()) lines.push('E-mail: ' + lead.email.trim());
  if (lead.whatsapp.trim()) lines.push('WhatsApp: ' + lead.whatsapp.trim());
  return lines.join('\n');
}
