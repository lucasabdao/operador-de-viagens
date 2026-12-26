import type { Cabin, FlightForm, TripType } from '../types';
import { flightLinks } from './links';

export type OfferSource = 'google_flights' | 'travelpayouts' | 'amadeus';

export interface UnifiedOffer {
  id: string;
  source: OfferSource;
  sourceLabel: string;
  sourceColor: string;
  airline: string;
  departTime: string;
  arriveTime: string;
  durationMinutes: number;
  stops: number;
  price: number;
  currency: string;
  deepLink: string;
  /** Data real de ida devolvida pela fonte (YYYY-MM-DD), quando disponível. */
  departureAt?: string;
  /** Data real de volta devolvida pela fonte (YYYY-MM-DD), quando disponível. */
  returnAt?: string;
  /** true quando a oferta é de uma data diferente da pesquisada (datas próximas no mês). */
  isFlexibleDate?: boolean;
}

export interface FlightProviderLink {
  id: 'google' | 'sky' | 'kayak' | 'kiwi';
  name: string;
  sourceLabel: string;
  sourceColor: string;
  url: string;
}

export interface FlightSearchQuery {
  origin: string;
  destination: string;
  departDate: string;
  returnDate: string;
  tripType: TripType;
  adults: number;
  children: number;
  infants: number;
  cabin: Cabin;
  currency: string;
}

export interface FlightSearchResponse {
  liveProviders: OfferSource[];
  offers: UnifiedOffer[];
  providers: FlightProviderLink[];
}

export const SOURCE_META: Record<OfferSource, { label: string; color: string }> = {
  google_flights: { label: 'Google Flights', color: '#4285F4' },
  travelpayouts: { label: 'Aviasales / Travelpayouts', color: '#FF6D00' },
  amadeus: { label: 'Amadeus', color: '#1B4DFF' },
};

const PROVIDER_META: Record<FlightProviderLink['id'], { label: string; color: string }> = {
  google: { label: 'Google Flights', color: '#4285F4' },
  sky: { label: 'Skyscanner', color: '#0770E3' },
  kayak: { label: 'Kayak', color: '#FF690F' },
  kiwi: { label: 'Kiwi.com', color: '#00A991' },
};

/** Nomes de exibição das companhias a partir do código IATA (Travelpayouts/Amadeus devolvem só a sigla). */
export const AIRLINE_NAMES: Record<string, string> = {
  LA: 'LATAM',
  JJ: 'LATAM',
  G3: 'GOL',
  AD: 'Azul',
  TP: 'TAP Air Portugal',
  KL: 'KLM',
  AF: 'Air France',
  AA: 'American Airlines',
  DL: 'Delta',
  UA: 'United',
  B6: 'JetBlue',
  CM: 'Copa Airlines',
  AV: 'Avianca',
  IB: 'Iberia',
  LH: 'Lufthansa',
  BA: 'British Airways',
  AC: 'Air Canada',
  AM: 'Aeroméxico',
  AR: 'Aerolíneas Argentinas',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  TK: 'Turkish Airlines',
  LX: 'SWISS',
  AZ: 'ITA Airways',
  UX: 'Air Europa',
  '2Z': 'Voepass',
  H2: 'SKY Airline',
  JA: 'JetSMART',
  NK: 'Spirit',
  WN: 'Southwest',
  AS: 'Alaska Airlines',
  F9: 'Frontier',
  WS: 'WestJet',
  EY: 'Etihad',
  SQ: 'Singapore Airlines',
  DT: 'TAAG Angola Airlines',
};

/** Variações de nome que as fontes devolvem e que devem aparecer padronizadas. */
const AIRLINE_ALIASES: Record<string, string> = {
  COPA: 'Copa Airlines',
  GOL: 'GOL',
  'TAP AIR PORTUGAL': 'TAP Air Portugal',
};

/** Troca a sigla pelo nome completo e padroniza variações conhecidas; os demais nomes passam direto. */
export function airlineDisplayName(value: string): string {
  const raw = (value || '').trim();
  const code = raw.toUpperCase();
  if (/^[A-Z0-9]{2}$/.test(code) && AIRLINE_NAMES[code]) return AIRLINE_NAMES[code];
  if (AIRLINE_ALIASES[code]) return AIRLINE_ALIASES[code];
  return raw;
}

/** Inteiro >= 0 limitado a max; ausente ou inválido vira 0. */
function clampCount(raw: string | null, max: number): number {
  const n = Math.floor(Number(raw || '0'));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, n);
}

const IATA = /^[A-Z]{3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseFlightQuery(params: URLSearchParams): FlightSearchQuery | null {
  const origin = (params.get('origin') || '').toUpperCase();
  const destination = (params.get('destination') || '').toUpperCase();
  const departDate = params.get('departDate') || '';
  const tripType = params.get('tripType') === 'oneway' ? 'oneway' : 'round';
  const returnDate = tripType === 'oneway' ? '' : (params.get('returnDate') || '');
  const adults = Math.min(9, Math.max(1, Math.floor(Number(params.get('adults') || '1')) || 1));
  const children = clampCount(params.get('children'), 8);
  const infants = Math.min(clampCount(params.get('infants'), 4), adults);
  const cabinRaw = params.get('cabin') || 'economy';
  const cabin: Cabin = cabinRaw === 'business' || cabinRaw === 'premium' ? cabinRaw : 'economy';
  const currency = (params.get('currency') || 'BRL').toUpperCase();
  if (!IATA.test(origin) || !IATA.test(destination) || !ISO_DATE.test(departDate)) return null;
  if (tripType === 'round' && !ISO_DATE.test(returnDate)) return null;
  return { origin, destination, departDate, returnDate, tripType, adults, children, infants, cabin, currency };
}

export function queryToFlightForm(query: FlightSearchQuery): FlightForm {
  return {
    tripType: query.tripType,
    origin: query.origin,
    destination: query.destination,
    departDate: query.departDate,
    returnDate: query.returnDate,
    adults: query.adults,
    children: query.children || 0,
    infants: query.infants || 0,
    cabin: query.cabin,
    currency: query.currency === 'USD' ? 'USD' : 'BRL',
    thirdPartyCard: false,
    connectionUS: false,
    connectionCA: false,
  };
}

export function providerLinksFor(query: FlightSearchQuery): FlightProviderLink[] {
  return flightLinks(queryToFlightForm(query)).map((link) => {
    const id = link.id as FlightProviderLink['id'];
    const meta = PROVIDER_META[id];
    return { id, name: link.name, sourceLabel: meta.label, sourceColor: meta.color, url: link.url };
  });
}

export function emptyFlightSearch(query: FlightSearchQuery): FlightSearchResponse {
  return { liveProviders: [], offers: [], providers: providerLinksFor(query) };
}

function realPrice(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function clock(value: unknown): string {
  if (typeof value !== 'string' || !value) return '';
  const match = value.match(/(\d{2}:\d{2})/);
  return match ? match[1] : '';
}

function httpsLink(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.startsWith('https://')) return value;
  return fallback;
}

export function sortOffers(offers: UnifiedOffer[]): UnifiedOffer[] {
  return [...offers].sort((a, b) => a.price - b.price || a.durationMinutes - b.durationMinutes);
}

export function filterOffers(offers: UnifiedOffer[], source: OfferSource | 'all', by: OfferSort): UnifiedOffer[] {
  const scoped = source === 'all' ? offers : offers.filter((offer) => offer.source === source);
  return sortOffersBy(scoped, by);
}

export function normalizeSerpApi(payload: unknown, query: FlightSearchQuery, fallbackLink: string): UnifiedOffer[] {
  if (!payload || typeof payload !== 'object') return [];
  const data = payload as { best_flights?: unknown; other_flights?: unknown };
  const rows = [...(Array.isArray(data.best_flights) ? data.best_flights : []), ...(Array.isArray(data.other_flights) ? data.other_flights : [])];
  const offers: UnifiedOffer[] = [];
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;
    const item = row as { price?: unknown; total_duration?: unknown; flights?: unknown; booking_token?: unknown };
    const price = realPrice(item.price);
    const legs = Array.isArray(item.flights) ? item.flights : [];
    if (price == null || legs.length === 0) return;
    const first = legs[0] as { airline?: unknown; departure_airport?: { time?: unknown }; arrival_airport?: { time?: unknown } };
    const last = legs[legs.length - 1] as { arrival_airport?: { time?: unknown } };
    const airline = typeof first.airline === 'string' && first.airline ? first.airline : '';
    if (!airline) return;
    const offer: UnifiedOffer = {
      id: 'google-' + index + '-' + price,
      source: 'google_flights',
      sourceLabel: SOURCE_META.google_flights.label,
      sourceColor: SOURCE_META.google_flights.color,
      airline,
      departTime: clock(first.departure_airport?.time),
      arriveTime: clock(last.arrival_airport?.time),
      durationMinutes: typeof item.total_duration === 'number' ? item.total_duration : 0,
      stops: Math.max(0, legs.length - 1),
      price,
      currency: query.currency,
      deepLink: fallbackLink,
      departureAt: query.departDate,
      isFlexibleDate: false,
    };
    if (query.tripType === 'round' && query.returnDate) offer.returnAt = query.returnDate;
    offers.push(offer);
  });
  return offers;
}

/**
 * SearchApi.io (Google Flights ao vivo). Mesmo formato de best_flights/other_flights do SerpApi,
 * com o link da busca em search_metadata.google_flights_url.
 */
export function normalizeSearchApi(payload: unknown, query: FlightSearchQuery, fallbackLink: string): UnifiedOffer[] {
  if (!payload || typeof payload !== 'object') return [];
  const data = payload as { best_flights?: unknown; other_flights?: unknown; search_metadata?: { google_flights_url?: unknown } };
  const rows = [...(Array.isArray(data.best_flights) ? data.best_flights : []), ...(Array.isArray(data.other_flights) ? data.other_flights : [])];
  const metaLink = data.search_metadata && typeof data.search_metadata.google_flights_url === 'string' ? data.search_metadata.google_flights_url : '';
  const deepLink = httpsLink(metaLink, fallbackLink);
  const offers: UnifiedOffer[] = [];
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;
    const item = row as { price?: unknown; total_duration?: unknown; flights?: unknown };
    const price = realPrice(item.price);
    const legs = Array.isArray(item.flights) ? item.flights : [];
    if (price == null || legs.length === 0) return;
    const first = (legs[0] || {}) as { airline?: unknown; airline_logo?: unknown; departure_airport?: { time?: unknown } };
    const last = (legs[legs.length - 1] || {}) as { arrival_airport?: { time?: unknown } };
    let airline = typeof first.airline === 'string' ? first.airline.trim() : '';
    if (!airline && typeof first.airline_logo === 'string') {
      const m = first.airline_logo.match(/\/([A-Z0-9]{2})\.png/);
      if (m) airline = m[1];
    }
    if (!airline) return;
    const offer: UnifiedOffer = {
      id: 'searchapi-' + index + '-' + price,
      source: 'google_flights',
      sourceLabel: SOURCE_META.google_flights.label,
      sourceColor: SOURCE_META.google_flights.color,
      airline: airlineDisplayName(airline),
      departTime: clock(first.departure_airport?.time),
      arriveTime: clock(last.arrival_airport?.time),
      durationMinutes: typeof item.total_duration === 'number' ? item.total_duration : 0,
      stops: Math.max(0, legs.length - 1),
      price,
      currency: 'BRL',
      deepLink,
      departureAt: query.departDate,
      isFlexibleDate: false,
    };
    if (query.tripType === 'round' && query.returnDate) offer.returnAt = query.returnDate;
    offers.push(offer);
  });
  return offers;
}

function isoDay(value: unknown): string {
  if (typeof value !== 'string') return '';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

export function normalizeTravelpayouts(
  payload: unknown,
  query: FlightSearchQuery,
  marker: string,
  options: { flexible?: boolean } = {},
): UnifiedOffer[] {
  if (!payload || typeof payload !== 'object') return [];
  const rows = (payload as { data?: unknown }).data;
  if (!Array.isArray(rows)) return [];
  const offers: UnifiedOffer[] = [];
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;
    const item = row as { price?: unknown; airline?: unknown; departure_at?: unknown; return_at?: unknown; duration?: unknown; transfers?: unknown; link?: unknown };
    const price = realPrice(item.price);
    const airline = typeof item.airline === 'string' ? item.airline : '';
    if (price == null || !airline) return;
    const path = typeof item.link === 'string' ? item.link : '';
    const markerQs = marker ? (path.includes('?') ? '&' : '?') + 'marker=' + encodeURIComponent(marker) : '';
    const deepLink = path.startsWith('/') ? 'https://www.aviasales.com' + path + markerQs : '';
    if (!deepLink.startsWith('https://')) return;
    const departureAt = isoDay(item.departure_at);
    const returnAt = isoDay(item.return_at);
    const offer: UnifiedOffer = {
      id: 'travelpayouts-' + index + '-' + price,
      source: 'travelpayouts',
      sourceLabel: SOURCE_META.travelpayouts.label,
      sourceColor: SOURCE_META.travelpayouts.color,
      airline,
      departTime: clock(item.departure_at),
      arriveTime: '',
      durationMinutes: typeof item.duration === 'number' ? item.duration : 0,
      stops: typeof item.transfers === 'number' ? item.transfers : 0,
      price,
      currency: query.currency,
      deepLink,
    };
    if (departureAt) offer.departureAt = departureAt;
    if (returnAt) offer.returnAt = returnAt;
    if (options.flexible) {
      const sameDepart = departureAt === query.departDate;
      const sameReturn = query.tripType === 'oneway' ? !returnAt : returnAt === query.returnDate;
      offer.isFlexibleDate = !(sameDepart && sameReturn);
    }
    offers.push(offer);
  });
  return offers;
}

function amadeusMinutes(duration: unknown): number {
  if (typeof duration !== 'string') return 0;
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  return Number(match[1] || 0) * 60 + Number(match[2] || 0);
}

export function normalizeAmadeus(payload: unknown, query: FlightSearchQuery, fallbackLink: string): UnifiedOffer[] {
  if (!payload || typeof payload !== 'object') return [];
  const rows = (payload as { data?: unknown }).data;
  if (!Array.isArray(rows)) return [];
  const offers: UnifiedOffer[] = [];
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;
    const item = row as {
      price?: { grandTotal?: unknown; total?: unknown; currency?: unknown };
      itineraries?: { duration?: unknown; segments?: { carrierCode?: unknown; departure?: { at?: unknown }; arrival?: { at?: unknown } }[] }[];
      validatingAirlineCodes?: unknown;
    };
    const price = realPrice(item.price?.grandTotal ?? item.price?.total);
    const itinerary = Array.isArray(item.itineraries) ? item.itineraries[0] : undefined;
    const segments = itinerary && Array.isArray(itinerary.segments) ? itinerary.segments : [];
    if (price == null || segments.length === 0) return;
    const airlineCode = Array.isArray(item.validatingAirlineCodes) && typeof item.validatingAirlineCodes[0] === 'string'
      ? item.validatingAirlineCodes[0]
      : (typeof segments[0].carrierCode === 'string' ? segments[0].carrierCode : '');
    if (!airlineCode) return;
    const currency = typeof item.price?.currency === 'string' ? item.price.currency : query.currency;
    const departureAt = isoDay(segments[0].departure?.at) || query.departDate;
    const back = Array.isArray(item.itineraries) && item.itineraries[1] && Array.isArray(item.itineraries[1].segments)
      ? item.itineraries[1].segments[0]
      : undefined;
    const offer: UnifiedOffer = {
      id: 'amadeus-' + index + '-' + price,
      source: 'amadeus',
      sourceLabel: SOURCE_META.amadeus.label,
      sourceColor: SOURCE_META.amadeus.color,
      airline: airlineCode,
      departTime: clock(segments[0].departure?.at),
      arriveTime: clock(segments[segments.length - 1].arrival?.at),
      durationMinutes: amadeusMinutes(itinerary?.duration),
      stops: Math.max(0, segments.length - 1),
      price,
      currency,
      deepLink: httpsLink(null, fallbackLink),
      departureAt,
      isFlexibleDate: false,
    };
    if (query.tripType === 'round' && query.returnDate) offer.returnAt = isoDay(back?.departure?.at) || query.returnDate;
    offers.push(offer);
  });
  return offers;
}

function dedupeKey(offer: UnifiedOffer): string {
  return [
    airlineDisplayName(offer.airline).toLowerCase(),
    Math.round(offer.price),
    offer.departureAt || '',
    offer.returnAt || '',
    offer.departTime || '',
    offer.stops,
  ].join('|');
}

/** Remove duplicatas óbvias (mesma companhia, preço, datas, horário e escalas), mantendo a primeira. */
export function dedupeOffers(offers: UnifiedOffer[]): UnifiedOffer[] {
  const seen = new Set<string>();
  const out: UnifiedOffer[] = [];
  for (const offer of offers) {
    const key = dedupeKey(offer);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(offer);
  }
  return out;
}


/** Mantém só ofertas da data pedida. Ida e volta exige também a volta exata. */
export function isExactDateOffer(offer: UnifiedOffer, query: FlightSearchQuery): boolean {
  if (offer.isFlexibleDate) return false;
  if (!offer.departureAt || offer.departureAt !== query.departDate) return false;
  if (query.tripType === 'round') return offer.returnAt === query.returnDate;
  return !offer.returnAt;
}

export function filterExactDateOffers(offers: UnifiedOffer[], query: FlightSearchQuery): UnifiedOffer[] {
  return offers.filter((offer) => isExactDateOffer(offer, query));
}

export function assembleFlightSearch(
  query: FlightSearchQuery,
  parts: { source: OfferSource; offers: UnifiedOffer[] }[],
): FlightSearchResponse {
  const liveProviders = [...new Set(parts.map((part) => part.source))];
  const merged = parts
    .flatMap((part) => part.offers)
    .filter((offer) => offer.price > 0 && offer.deepLink.startsWith('https://'))
    .map((offer) => ({ ...offer, airline: airlineDisplayName(offer.airline) }));
  const offers = sortOffers(dedupeOffers(filterExactDateOffers(merged, query)));
  const kept = new Set(offers.map((offer) => offer.source));
  return { liveProviders: liveProviders.filter((source) => kept.has(source)), offers, providers: providerLinksFor(query) };
}

export type OfferSort = 'price' | 'stops' | 'balance';

function norm(value: number, min: number, max: number): number {
  return max > min ? (value - min) / (max - min) : 0;
}

/**
 * Nota de equilíbrio (menor = melhor): 55% preço, 30% duração total, 15% escalas, cada um normalizado
 * entre o menor e o maior valor desta busca. Ofertas sem duração informada usam a maior duração conhecida.
 */
export function balanceScores(offers: UnifiedOffer[]): Map<string, number> {
  const scores = new Map<string, number>();
  if (offers.length === 0) return scores;
  const known = offers.map((o) => o.durationMinutes).filter((d) => d > 0);
  const fallbackDuration = known.length ? Math.max(...known) : 0;
  const durationOf = (o: UnifiedOffer) => (o.durationMinutes > 0 ? o.durationMinutes : fallbackDuration);
  const prices = offers.map((o) => o.price);
  const durations = offers.map(durationOf);
  const stops = offers.map((o) => o.stops);
  const [pMin, pMax] = [Math.min(...prices), Math.max(...prices)];
  const [dMin, dMax] = [Math.min(...durations), Math.max(...durations)];
  const [sMin, sMax] = [Math.min(...stops), Math.max(...stops)];
  for (const o of offers) {
    scores.set(o.id, 0.55 * norm(o.price, pMin, pMax) + 0.3 * norm(durationOf(o), dMin, dMax) + 0.15 * norm(o.stops, sMin, sMax));
  }
  return scores;
}

export function sortOffersBy(offers: UnifiedOffer[], by: OfferSort): UnifiedOffer[] {
  if (by === 'balance') {
    const scores = balanceScores(offers);
    return [...offers].sort((a, b) => (scores.get(a.id) ?? 0) - (scores.get(b.id) ?? 0) || a.price - b.price || a.durationMinutes - b.durationMinutes);
  }
  return [...offers].sort((a, b) => (by === 'stops' ? a.stops - b.stops || a.price - b.price : a.price - b.price || a.durationMinutes - b.durationMinutes));
}

export interface OfferBadges {
  cheapestId: string | null;
  bestId: string | null;
  sameOffer: boolean;
}

/** Menor preço e melhor equilíbrio. Empate no menor preço: vence a de menor duração. */
export function offerBadges(offers: UnifiedOffer[]): OfferBadges {
  if (offers.length === 0) return { cheapestId: null, bestId: null, sameOffer: false };
  const cheapest = [...offers].sort((a, b) => a.price - b.price || a.durationMinutes - b.durationMinutes)[0];
  const best = sortOffersBy(offers, 'balance')[0];
  return { cheapestId: cheapest.id, bestId: best.id, sameOffer: cheapest.id === best.id };
}

export function medianPrice(offers: UnifiedOffer[]): number {
  const prices = offers.map((o) => o.price).sort((a, b) => a - b);
  if (prices.length === 0) return 0;
  const mid = Math.floor(prices.length / 2);
  return prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
}

function formatMoney(price: number, currency: string): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: currency || 'BRL', maximumFractionDigits: 0 }).format(price);
}

/** Contexto calculado só com as ofertas retornadas. Null quando há menos de 3 ofertas. */
export function priceContext(offers: UnifiedOffer[]): string | null {
  if (offers.length < 3) return null;
  const currency = offers[0].currency || 'BRL';
  const prices = offers.map((o) => o.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const median = medianPrice(offers);
  const pct = median > 0 ? Math.round(((median - min) / median) * 100) : 0;
  if (pct >= 5) return 'Menor tarifa ' + pct + '% abaixo da mediana desta busca (' + formatMoney(median, currency) + ')';
  return 'Faixa desta busca: ' + formatMoney(min, currency) + ' a ' + formatMoney(max, currency);
}
