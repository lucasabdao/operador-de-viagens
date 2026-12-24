import type { CarForm, FlightForm, HotelForm } from '../types';
import { AIRPORT_BY_IATA } from '../data/airports';

export interface LauncherLink {
  id: string;
  name: string;
  url: string;
  note: string;
  warning?: string;
  prefilled: boolean;
}

const enc = encodeURIComponent;

function yymmdd(iso: string): string {
  return iso.replace(/-/g, '').slice(2);
}

export function flightLinks(f: FlightForm): LauncherLink[] {
  const o = f.origin.toUpperCase();
  const d = f.destination.toUpperCase();
  const rt = f.tripType === 'round' && !!f.returnDate;
  const pax = f.adults + f.children + f.infants;

  // Google Flights — busca por texto em linguagem natural (preenche rota, datas e passageiros)
  const paxText = `${f.adults} adult${f.adults > 1 ? 's' : ''}${f.children ? ` ${f.children} child${f.children > 1 ? 'ren' : ''}` : ''}${f.infants ? ` ${f.infants} infant${f.infants > 1 ? 's' : ''} on lap` : ''}`;
  const cabinText = f.cabin === 'business' ? ' business class' : f.cabin === 'premium' ? ' premium economy' : '';
  const gq = rt
    ? `Flights from ${o} to ${d} on ${f.departDate} returning ${f.returnDate}${cabinText} for ${paxText}`
    : `One way flights from ${o} to ${d} on ${f.departDate}${cabinText} for ${paxText}`;
  const google = `https://www.google.com/travel/flights?hl=pt-BR&curr=${f.currency}&q=${enc(gq)}`;

  // Skyscanner
  const skyCabin = f.cabin === 'business' ? 'business' : f.cabin === 'premium' ? 'premiumeconomy' : 'economy';
  const childAges = [...Array(f.children).fill('8'), ...Array(f.infants).fill('1')].join('|');
  const skyParams = new URLSearchParams({ adultsv2: String(f.adults), cabinclass: skyCabin, rtn: rt ? '1' : '0', currency: f.currency });
  if (childAges) skyParams.set('childrenv2', childAges);
  const sky = `https://www.skyscanner.com.br/transporte/passagens-aereas/${o.toLowerCase()}/${d.toLowerCase()}/${yymmdd(f.departDate)}${rt ? '/' + yymmdd(f.returnDate) : ''}/?${skyParams.toString()}`;

  // Kayak
  const kayakCabin = f.cabin === 'business' ? '/business' : f.cabin === 'premium' ? '/premium' : '';
  const kayakPax = `${f.adults > 1 ? `/${f.adults}adults` : ''}${f.children ? `/children-${Array(f.children).fill('8').join('-')}` : ''}${f.infants ? `/${f.infants}infants` : ''}`;
  const kayak = `https://www.kayak.com.br/flights/${o}-${d}/${f.departDate}${rt ? '/' + f.returnDate : ''}${kayakPax}${kayakCabin}?sort=bestflight_a&currency=${f.currency}`;

  // Kiwi.com
  const kiwiParams = new URLSearchParams({ from: o, to: d, departure: f.departDate, adults: String(f.adults), children: String(f.children), infants: String(f.infants), currency: f.currency });
  if (rt) kiwiParams.set('return', f.returnDate);
  if (f.cabin === 'business') kiwiParams.set('cabinClass', 'business');
  if (f.cabin === 'premium') kiwiParams.set('cabinClass', 'premiumEconomy');
  const kiwi = `https://www.kiwi.com/deep?${kiwiParams.toString()}`;

  return [
    { id: 'google', name: 'Google Flights', url: google, prefilled: true, note: 'Compare datas e veja o gráfico de preços. Confira passageiros e classe antes de buscar.' },
    { id: 'sky', name: 'Skyscanner', url: sky, prefilled: true, note: 'Boa para "mês inteiro" e comparar companhias e agências. Crianças entram como 8 anos e bebês como 1 ano — ajuste as idades reais.' },
    { id: 'kayak', name: 'Kayak', url: kayak, prefilled: true, note: 'Filtros fortes por horário, escalas e companhia.' + (pax > 1 ? ' Confira o total para todos os passageiros.' : '') },
    { id: 'kiwi', name: 'Kiwi.com', url: kiwi, prefilled: true, note: 'Às vezes mostra tarifas mais baixas combinando companhias.', warning: 'Atenção: pode oferecer self-transfer (bilhetes separados). Se perder a conexão, a próxima companhia não é obrigada a reacomodar você e pode ser preciso retirar e redespachar a mala.' },
  ];
}

export function hotelLinks(h: HotelForm): LauncherLink[] {
  const city = h.city.trim();
  const g = new URLSearchParams({ hl: 'pt-BR', curr: h.currency, q: `hotéis em ${city}` });
  if (h.checkin) g.set('checkin', h.checkin);
  if (h.checkout) g.set('checkout', h.checkout);
  const google = `https://www.google.com/travel/search?${g.toString()}`;

  const b = new URLSearchParams({ ss: city, group_adults: String(h.adults), group_children: String(h.children), no_rooms: String(h.rooms), selected_currency: h.currency });
  if (h.checkin) b.set('checkin', h.checkin);
  if (h.checkout) b.set('checkout', h.checkout);
  if (h.children) b.set('age', Array(h.children).fill('8').join(','));
  const booking = `https://www.booking.com/searchresults.pt-br.html?${b.toString()}`;

  const a = new URLSearchParams({ adults: String(h.adults), children: String(h.children) });
  if (h.checkin) a.set('checkin', h.checkin);
  if (h.checkout) a.set('checkout', h.checkout);
  const airbnb = `https://www.airbnb.com.br/s/${enc(city)}/homes?${a.toString()}`;

  return [
    { id: 'ghotels', name: 'Google Hotels', url: google, prefilled: true, note: 'Compara preços de vários sites para o mesmo hotel.' },
    { id: 'booking', name: 'Booking.com', url: booking, prefilled: true, note: 'Veja a política de cancelamento e se café da manhã e taxas estão incluídos.' + (h.children ? ' Crianças entram com 8 anos — ajuste a idade real.' : '') },
    { id: 'airbnb', name: 'Airbnb', url: airbnb, prefilled: true, note: 'Casas e apartamentos — bom para famílias. Confira taxa de limpeza e regras da casa.' },
  ];
}

function hhmm(t: string): string {
  const [h, m] = (t || '10:00').split(':');
  return m && m !== '00' ? `${h}h${m}` : `${h}h`;
}

export function carLinks(c: CarForm): LauncherLink[] {
  const p = c.pickup.toUpperCase();
  const ap = AIRPORT_BY_IATA[p];
  const place = p;
  const kayak = `https://www.kayak.com.br/cars/${place}/${c.pickupDate}-${hhmm(c.pickupTime)}/${c.dropoffDate}-${hhmm(c.dropoffTime)}?currency=${c.currency}`;
  const rentcars = 'https://www.rentcars.com/pt-br/';
  return [
    { id: 'kayakcars', name: 'Kayak Carros', url: kayak, prefilled: true, note: 'Compara locadoras no aeroporto escolhido, com datas e horários preenchidos.' },
    { id: 'rentcars', name: 'Rentcars', url: rentcars, prefilled: false, note: `Abre a página inicial da Rentcars. Busque por "${ap ? ap.city + ' (' + p + ')' : p}" com retirada e devolução nas datas escolhidas.` },
  ];
}
