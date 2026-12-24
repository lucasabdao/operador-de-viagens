import type { FlightForm } from '../types';
import { AIRPORT_BY_IATA } from '../data/airports';

export type AlertLevel = 'danger' | 'warning' | 'info' | 'success';

export interface TravelAlert {
  id: string;
  level: AlertLevel;
  icon: string;
  title: string;
  points: string[];
}

export function buildFlightAlerts(f: FlightForm): TravelAlert[] {
  const alerts: TravelAlert[] = [];
  const o = AIRPORT_BY_IATA[f.origin];
  const d = AIRPORT_BY_IATA[f.destination];
  const hasRoute = !!o && !!d;

  if (hasRoute && o.iata === d.iata) {
    alerts.push({ id: 'same', level: 'danger', icon: '⛔', title: 'Origem e destino iguais', points: ['Escolha aeroportos diferentes para origem e destino.'] });
  }

  if (hasRoute) {
    const touchesUS = o.country === 'US' || d.country === 'US' || f.connectionUS;
    const touchesCA = o.country === 'CA' || d.country === 'CA' || f.connectionCA;
    const international = o.country !== d.country;

    if (touchesUS) {
      alerts.push({
        id: 'visa-us', level: 'danger', icon: '🛂', title: 'Visto americano obrigatório (mesmo em trânsito)',
        points: [
          'Brasileiros precisam de visto B1/B2 válido para entrar OU apenas fazer conexão nos EUA — não existe trânsito sem visto.',
          'Confira a validade do visto de todos os passageiros, inclusive crianças e bebês, antes de emitir.',
          'Se a conexão for nos EUA, some tempo extra para imigração, alfândega e possível troca de terminal.',
        ],
      });
    }
    if (touchesCA) {
      alerts.push({
        id: 'visa-ca', level: 'danger', icon: '🛂', title: 'Canadá: eTA ou visto também em conexão',
        points: [
          'Quem tem passaporte brasileiro precisa de visto canadense; o eTA vale para brasileiros apenas em casos específicos (ex.: visto americano válido) — confirme no site oficial do governo do Canadá (canada.ca) antes de emitir.',
          'Conexões no Canadá exigem autorização de entrada, mesmo sem sair do aeroporto.',
        ],
      });
    }
    if (international) {
      alerts.push({
        id: 'docs', level: 'info', icon: '📄', title: 'Documentos para viagem internacional',
        points: [
          'Passaporte válido durante toda a viagem para todos os passageiros (alguns países exigem 6 meses de validade).',
          'Verifique exigências do destino: visto, autorização eletrônica, vacinas e seguro saúde.',
        ],
      });
    }
    if (international || touchesUS || touchesCA) {
      alerts.push({
        id: 'connection', level: 'warning', icon: '⏱️', title: 'Conexões e self-transfer',
        points: [
          'Prefira conexões internacionais de 2h30 ou mais, principalmente quando houver imigração.',
          'Troca de aeroporto na conexão (ex.: chegar em um aeroporto e sair de outro) exige muito mais tempo.',
          'Bilhetes separados (self-transfer): se o primeiro voo atrasar, a segunda companhia não é obrigada a reacomodar — e a mala pode precisar ser retirada e despachada de novo.',
        ],
      });
    } else {
      alerts.push({
        id: 'connection-dom', level: 'info', icon: '⏱️', title: 'Conexões',
        points: ['Em voos domésticos, evite conexões muito curtas e confira se há troca de aeroporto (ex.: GRU ↔ CGH em São Paulo).'],
      });
    }
  }

  if (f.thirdPartyCard) {
    alerts.push({
      id: 'card', level: 'warning', icon: '💳', title: 'Cartão de pagamento em nome de terceiro (antifraude)',
      points: [
        'Algumas companhias podem pedir o cartão físico e o documento do titular no check-in ou no embarque, e negar o embarque se não forem apresentados.',
        'Confirme a regra da companhia antes de pagar e, se possível, leve uma autorização/declaração do titular.',
        'Alternativas mais seguras: pagar com cartão de um dos passageiros, usar uma agência online (OTA) confiável ou carteiras digitais aceitas.',
        'Use exatamente o endereço de cobrança (billing address) do titular do cartão.',
      ],
    });
  }

  if (f.infants > 0) {
    alerts.push({
      id: 'infants', level: 'info', icon: '👶', title: `${f.infants} bebê${f.infants > 1 ? 's' : ''} de colo`,
      points: [
        'Bebê de colo (menos de 2 anos) paga tarifa reduzida, mas taxas podem ser cobradas — confira o valor total.',
        'Regra geral: no máximo 1 bebê de colo por adulto.',
        'Peça o berço de bordo (bassinet) com antecedência, se disponível no voo.',
        'Em viagem internacional, o bebê precisa de passaporte próprio.',
      ],
    });
    if (f.infants > f.adults) {
      alerts.push({ id: 'infants-count', level: 'danger', icon: '⛔', title: 'Mais bebês de colo do que adultos', points: ['Normalmente cada bebê de colo precisa de um adulto responsável. Adicione um assento para o bebê ou ajuste a quantidade.'] });
    }
  }

  if (f.children > 0 || f.infants > 0) {
    alerts.push({
      id: 'minors', level: 'info', icon: '🧒', title: 'Crianças e menores de idade',
      points: [
        'Menor viajando desacompanhado ou com apenas um dos pais pode precisar de autorização de viagem (regras variam por país — no Brasil, confira as regras do CNJ).',
        'Crianças de 2 a 11 anos pagam passagem com assento próprio; confira a franquia de bagagem delas.',
        'Leve certidão de nascimento ou documento com foto de cada menor.',
      ],
    });
  }

  if (f.tripType === 'round' && f.departDate && f.returnDate && f.returnDate < f.departDate) {
    alerts.push({ id: 'dates', level: 'danger', icon: '⛔', title: 'Data de volta antes da ida', points: ['Ajuste a data de volta para depois da data de ida.'] });
  }

  return alerts;
}

export function flightFormReady(f: FlightForm): boolean {
  return !!AIRPORT_BY_IATA[f.origin] && !!AIRPORT_BY_IATA[f.destination] && !!f.departDate && (f.tripType === 'oneway' || !!f.returnDate) && f.adults >= 1;
}
