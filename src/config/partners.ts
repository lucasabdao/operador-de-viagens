/**
 * ============================================================================
 *  PARCEIROS RECOMENDADOS — aba Premium em Ferramentas.
 * ============================================================================
 *
 *  Use apenas fatos verificados no site do parceiro. Não invente preços,
 *  percentuais ou valores de desconto: a condição do cupom é confirmada
 *  diretamente pelo parceiro na cotação.
 *
 *  Links de marca: Instagram oficial quando o site da marca aponta para ele.
 *  Sem confirmação no site oficial, o link cai no site da marca.
 */
import { safeCheckoutUrl } from './payments';

export interface PremiumBrand {
  id: string;
  name: string;
  line: string;
  href: string;
  kind: 'instagram' | 'site';
}

export interface RecommendedPartner {
  id: string;
  name: string;
  handle: string;
  badge: string;
  region: string;
  website: string;
  instagram: string;
  whatsappDisplay: string;
  whatsappUrl: string;
  services: string[];
  highlights: string[];
  brands: PremiumBrand[];
  coupon: {
    code: string;
    note: string;
  };
  disclaimer: string;
}

export const recommendedPartners: RecommendedPartner[] = [
  {
    id: 'premium-lifestyle',
    name: 'Premium Lifestyle',
    handle: '@premiumlifestyle.us',
    badge: 'Parceiro Recomendado · Miami & Orlando',
    region: 'Miami, Fort Lauderdale, West Palm Beach e Orlando',
    website: 'https://www.premiumlifestyle.us/',
    instagram: 'https://www.instagram.com/premiumlifestyle.us/',
    whatsappDisplay: '+1 (786) 940-9613',
    whatsappUrl:
      'https://wa.me/17869409613?text=Ol%C3%A1!%20Vim%20pelo%20Operador%20de%20Viagens%20(cupom%20OPERADOR)%20e%20gostaria%20de%20cotar%20em%20Miami%2FOrlando.',
    services: [
      'Aluguel de carros de luxo e esportivos (ex.: Audi Q8, Porsche 911, Mercedes AMG SL55, Mustang V8, Lamborghini Urus)',
      'Iates em Miami',
      'Villa Playita',
    ],
    highlights: [
      'Atendimento em português, inglês e espanhol.',
      'Seguro internacional disponível para visitantes e residentes sem cobertura (franquia US$ 1.000–US$ 10.000; vidros, pneus, rodas, riscos e interior não cobertos).',
      'Entrega grátis em Miami e Fort Lauderdale em locações de 6+ dias (e US$ 100 off na entrega em Palm Beach/Orlando).',
      'Pagamento em cartão, dinheiro, transferência, cripto, Klarna, Zelle e Cash App.',
    ],
    brands: [
      { id: 'audi', name: 'Audi Q8', line: 'Instagram', href: 'https://www.instagram.com/audi/', kind: 'instagram' },
      { id: 'porsche', name: 'Porsche 911', line: 'Site oficial', href: 'https://www.porsche.com/', kind: 'site' },
      { id: 'amg', name: 'Mercedes AMG SL55', line: 'Site oficial', href: 'https://www.mercedes-amg.com/', kind: 'site' },
      { id: 'mustang', name: 'Mustang V8', line: 'Site oficial', href: 'https://www.ford.com/cars/mustang/', kind: 'site' },
      { id: 'lamborghini', name: 'Lamborghini Urus', line: 'Instagram', href: 'https://www.instagram.com/lamborghini/', kind: 'instagram' },
      { id: 'iates', name: 'Iates em Miami', line: 'Instagram', href: 'https://www.instagram.com/premiumlifestyle.us/', kind: 'instagram' },
      { id: 'villa', name: 'Villa Playita', line: 'Site oficial', href: 'https://www.premiumlifestyle.us/', kind: 'site' },
    ],
    coupon: {
      code: 'OPERADOR',
      note: 'Informe o cupom OPERADOR no WhatsApp para condição especial de parceiro confirmada na cotação.',
    },
    disclaimer:
      'A Premium Lifestyle é um parceiro independente indicado pelo Operador de Viagens. Disponibilidade, valores, condições de seguro e contratação são confirmados diretamente com a Premium Lifestyle.',
  },
];

/** Link externo do parceiro: somente https:// (mesma validação do checkout). */
export function partnerLink(url: string | undefined | null): string | null {
  return safeCheckoutUrl(url);
}
