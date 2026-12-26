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

const IATA = /^[A-Z]{3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parseFlightQuery(params: URLSearchParams): FlightSearchQuery | null {
  const origin = (params.get('origin') || '').toUpperCase();
  const destination = (params.get('destination') || '').toUpperCase();
  const departDate = params.get('departDate') || '';
  const tripType = params.get('tripType') === 'oneway' ? 'oneway' : 'round';
  const returnDate = tripType === 'oneway' ? '' : (params.get('returnDate') || '');
  const adults = Math.max(1, Number(params.get('adults') || '1') || 1);
  const cabinRaw = params.get('cabin') || 'economy';
  const cabin: Cabin = cabinRaw === 'business' || cabinRaw === 'premium' ? cabinRaw : 'economy';
  const currency = (params.get('currency') || 'BRL').toUpperCase();
  if (!IATA.test(origin) || !IATA.test(destination) || !ISO_DATE.test(departDate)) return null;
  if (tripType === 'round' && !ISO_DATE.test(returnDate)) return null;
  return { origin, destination, departDate, returnDate, tripType, adults, cabin, currency };
}

export function queryToFlightForm(query: FlightSearchQuery): FlightForm {
  return {
    tripType: query.tripType,
    origin: query.origin,
    destination: query.destination,
    departDate: query.departDate,
    returnDate: query.returnDate,
    adults: query.adults,
    children: 0,
    infants: 0,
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

export function filterOffers(offers: UnifiedOffer[], source: OfferSource | 'all', by: 'price' | 'stops'): UnifiedOffer[] {
  const scoped = source === 'all' ? offers : offers.filter((offer) => offer.source === source);
  return [...scoped].sort((a, b) => (by === 'stops' ? a.stops - b.stops || a.price - b.price : a.price - b.price));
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
    offers.push({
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
    });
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
    offers.push({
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
    });
  });
  return offers;
}

export function assembleFlightSearch(
  query: FlightSearchQuery,
  parts: { source: OfferSource; offers: UnifiedOffer[] }[],
): FlightSearchResponse {
  const liveProviders = parts.map((part) => part.source);
  const offers = sortOffers(parts.flatMap((part) => part.offers).filter((offer) => offer.price > 0 && offer.deepLink.startsWith('https://')));
  return { liveProviders, offers, providers: providerLinksFor(query) };
}
