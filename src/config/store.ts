/**
 * ============================================================================
 *  CONFIGURAÇÃO DA LOJA (#loja) — 4 SKUs aprovados na Onda 1 (sem ANATEL).
 * ============================================================================
 *
 *  Links de compra: cole URLs públicas começando com https:// em ownStore ou
 *  mercadoLivre. Enquanto vazios (''), o visitante pode entrar na lista de
 *  espera / atendimento Concierge sem nenhuma coleta de dados de cartão.
 */
import type { IconName } from '../components/icons';
import { formatPrice, safeCheckoutUrl } from './payments';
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
  ] as StoreProduct[],
};

export function storeLinkFor(product: StoreProduct, channel: StoreChannel): string | null {
  return safeCheckoutUrl(product.links[channel]);
}

export function hasActiveStoreLink(product: StoreProduct): boolean {
  return !!storeLinkFor(product, 'ownStore') || !!storeLinkFor(product, 'mercadoLivre');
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
  const lines = [
    'Olá! Quero reservar / entrar na lista de espera de um item da Loja Operador.',
    'Produto: ' + lead.product.name + ' (' + formatPrice(lead.coupon ? applyAffiliateDiscount(lead.product.priceBrl, findByCode(lead.coupon)) : lead.product.priceBrl, 'BRL') + (lead.coupon ? ' com cupom ' + lead.coupon : '') + ')',
    'Canal preferido: ' + channelLabel,
  ];
  if (lead.coupon) lines.push('Cupom informado: ' + lead.coupon);
  if (lead.ref) lines.push('Indicação (ref): ' + lead.ref);
  if (lead.name.trim()) lines.push('Nome: ' + lead.name.trim());
  if (lead.email.trim()) lines.push('E-mail: ' + lead.email.trim());
  if (lead.whatsapp.trim()) lines.push('WhatsApp: ' + lead.whatsapp.trim());
  return lines.join('\n');
}
