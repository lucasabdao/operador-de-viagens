import {
  assembleFlightSearch,
  emptyFlightSearch,
  normalizeAmadeus,
  normalizeSearchApi,
  normalizeSerpApi,
  normalizeTravelpayouts,
  parseFlightQuery,
  providerLinksFor,
  type FlightSearchQuery,
  type OfferSource,
  type UnifiedOffer,
} from '../../src/lib/flightOffers';

interface Env {
  SEARCHAPI_KEY?: string;
  SERPAPI_KEY?: string;
  TRAVELPAYOUTS_TOKEN?: string;
  TRAVELPAYOUTS_MARKER?: string;
  AMADEUS_CLIENT_ID?: string;
  AMADEUS_CLIENT_SECRET?: string;
  AMADEUS_ENV?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
  waitUntil?: (promise: Promise<unknown>) => void;
}

interface CacheLike {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

const CACHE_SECONDS = 1800;

/** Cache API do Cloudflare, quando disponível (não existe no Node/Vitest). */
function edgeCache(): CacheLike | null {
  const store = (globalThis as { caches?: { default?: CacheLike } }).caches;
  return store && store.default ? store.default : null;
}

const CACHE_PARAMS = ['origin', 'destination', 'departDate', 'returnDate', 'tripType', 'adults', 'children', 'infants', 'cabin', 'currency'];

function cacheKeyFor(query: FlightSearchQuery, requestUrl: string): Request {
  const url = new URL('/api/flights', requestUrl);
  const values: Record<string, string> = {
    origin: query.origin,
    destination: query.destination,
    departDate: query.departDate,
    returnDate: query.returnDate,
    tripType: query.tripType,
    adults: String(query.adults),
    children: String(query.children || 0),
    infants: String(query.infants || 0),
    cabin: query.cabin,
    currency: query.currency,
  };
  for (const key of CACHE_PARAMS) if (values[key]) url.searchParams.set(key, values[key]);
  return new Request(url.toString(), { method: 'GET' });
}

const CABIN_SERP: Record<FlightSearchQuery['cabin'], string> = {
  economy: '1',
  premium: '2',
  business: '3',
};

const CABIN_AMADEUS: Record<FlightSearchQuery['cabin'], string> = {
  economy: 'ECONOMY',
  premium: 'PREMIUM_ECONOMY',
  business: 'BUSINESS',
};

async function readJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('provider ' + response.status);
  return response.json();
}

async function searchSerpApi(query: FlightSearchQuery, key: string, fallbackLink: string): Promise<UnifiedOffer[]> {
  const params = new URLSearchParams({
    engine: 'google_flights',
    departure_id: query.origin,
    arrival_id: query.destination,
    outbound_date: query.departDate,
    currency: query.currency,
    adults: String(query.adults),
    travel_class: CABIN_SERP[query.cabin],
    type: query.tripType === 'oneway' ? '2' : '1',
    api_key: key,
    hl: 'pt-BR',
  });
  if (query.tripType === 'round') params.set('return_date', query.returnDate);
  const payload = await readJson('https://serpapi.com/search.json?' + params.toString());
  return normalizeSerpApi(payload, query, fallbackLink);
}

const TRAVELPAYOUTS_URL = 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates';

async function travelpayoutsQuery(params: URLSearchParams): Promise<unknown> {
  return readJson(TRAVELPAYOUTS_URL + '?' + params.toString());
}

function baseTravelpayoutsParams(query: FlightSearchQuery, token: string): URLSearchParams {
  return new URLSearchParams({
    origin: query.origin,
    destination: query.destination,
    currency: query.currency.toLowerCase(),
    token,
    sorting: 'price',
    limit: '20',
  });
}

/**
 * Travelpayouts guarda preços vistos por usuários nas últimas 48h, então a data exata
 * muitas vezes volta vazia. Quando isso acontece, buscamos o mesmo mês (departure_at=YYYY-MM)
 * e devolvemos as ofertas reais com as datas reais, marcadas como isFlexibleDate.
 */
async function searchTravelpayouts(query: FlightSearchQuery, token: string, marker: string): Promise<UnifiedOffer[]> {
  const exact = baseTravelpayoutsParams(query, token);
  exact.set('departure_at', query.departDate);
  if (query.tripType === 'round') exact.set('return_at', query.returnDate);
  else exact.set('one_way', 'true');
  const exactOffers = normalizeTravelpayouts(await travelpayoutsQuery(exact), query, marker);
  if (exactOffers.length > 0) return exactOffers;

  const departMonth = query.departDate.slice(0, 7);
  const attempts: URLSearchParams[] = [];
  if (query.tripType === 'round') {
    const roundMonth = baseTravelpayoutsParams(query, token);
    roundMonth.set('departure_at', departMonth);
    roundMonth.set('return_at', (query.returnDate || query.departDate).slice(0, 7));
    roundMonth.set('one_way', 'false');
    roundMonth.set('unique', 'false');
    attempts.push(roundMonth);
  }
  const monthAny = baseTravelpayoutsParams(query, token);
  monthAny.set('departure_at', departMonth);
  monthAny.set('one_way', query.tripType === 'round' ? 'false' : 'true');
  monthAny.set('unique', 'false');
  attempts.push(monthAny);
  if (query.tripType === 'round') {
    const monthOneWay = baseTravelpayoutsParams(query, token);
    monthOneWay.set('departure_at', departMonth);
    monthOneWay.set('one_way', 'true');
    monthOneWay.set('unique', 'false');
    attempts.push(monthOneWay);
  }

  for (const params of attempts) {
    let payload: unknown;
    try {
      payload = await travelpayoutsQuery(params);
    } catch {
      continue;
    }
    const offers = normalizeTravelpayouts(payload, query, marker, { flexible: true });
    if (offers.length > 0) return offers;
  }
  return [];
}

/** SearchApi.io: Google Flights ao vivo, qualquer rota e data exata. */
async function fetchSearchApiOffers(query: FlightSearchQuery, key: string, fallbackLink: string): Promise<UnifiedOffer[]> {
  const roundTrip = query.tripType === 'round' && !!query.returnDate;
  const params = new URLSearchParams({
    engine: 'google_flights',
    departure_id: query.origin,
    arrival_id: query.destination,
    outbound_date: query.departDate,
    flight_type: roundTrip ? 'round_trip' : 'one_way',
    currency: 'BRL',
    hl: 'pt-BR',
    gl: 'br',
    adults: String(query.adults),
    api_key: key,
  });
  if (query.children > 0) params.set('children', String(query.children));
  if (query.infants > 0) params.set('infants_on_lap', String(query.infants));
  if (roundTrip) params.set('return_date', query.returnDate);
  const payload = await readJson('https://www.searchapi.io/api/v1/search?' + params.toString());
  return normalizeSearchApi(payload, query, fallbackLink);
}

async function searchAmadeus(query: FlightSearchQuery, env: Env, fallbackLink: string): Promise<UnifiedOffer[]> {
  const host = env.AMADEUS_ENV === 'prod' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com';
  const tokenResponse = await fetch(host + '/v1/security/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: env.AMADEUS_CLIENT_ID || '',
      client_secret: env.AMADEUS_CLIENT_SECRET || '',
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!tokenResponse.ok) throw new Error('amadeus auth');
  const tokenJson = await tokenResponse.json() as { access_token?: string };
  if (!tokenJson.access_token) throw new Error('amadeus token');
  const params = new URLSearchParams({
    originLocationCode: query.origin,
    destinationLocationCode: query.destination,
    departureDate: query.departDate,
    adults: String(query.adults),
    travelClass: CABIN_AMADEUS[query.cabin],
    currencyCode: query.currency,
    max: '12',
  });
  if (query.tripType === 'round') params.set('returnDate', query.returnDate);
  const payload = await readJson(host + '/v2/shopping/flight-offers?' + params.toString(), {
    headers: { Authorization: 'Bearer ' + tokenJson.access_token },
  });
  return normalizeAmadeus(payload, query, fallbackLink);
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const query = parseFlightQuery(url.searchParams);
  if (!query) {
    return Response.json({ error: 'Informe origem, destino e datas válidas.' }, { status: 400 });
  }

  const env = context.env || {};
  const cache = edgeCache();
  const cacheKey = cacheKeyFor(query, context.request.url);
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch {
      // cache indisponível: segue para as fontes
    }
  }

  const providers = providerLinksFor(query);
  const googleLink = providers.find((provider) => provider.id === 'google')?.url || providers[0]?.url || '';
  const jobs: Promise<{ source: OfferSource; offers: UnifiedOffer[] }>[] = [];

  if (env.SEARCHAPI_KEY) {
    jobs.push(fetchSearchApiOffers(query, env.SEARCHAPI_KEY, googleLink).then((offers) => ({ source: 'google_flights' as const, offers })));
  }
  if (env.SERPAPI_KEY) {
    jobs.push(searchSerpApi(query, env.SERPAPI_KEY, googleLink).then((offers) => ({ source: 'google_flights' as const, offers })));
  }
  if (env.TRAVELPAYOUTS_TOKEN) {
    jobs.push(searchTravelpayouts(query, env.TRAVELPAYOUTS_TOKEN, env.TRAVELPAYOUTS_MARKER || '').then((offers) => ({ source: 'travelpayouts' as const, offers })));
  }
  if (env.AMADEUS_CLIENT_ID && env.AMADEUS_CLIENT_SECRET) {
    jobs.push(searchAmadeus(query, env, googleLink).then((offers) => ({ source: 'amadeus' as const, offers })));
  }

  if (jobs.length === 0) {
    return Response.json(emptyFlightSearch(query));
  }

  const settled = await Promise.allSettled(jobs);
  const parts = settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  const body = assembleFlightSearch(query, parts);
  const response = Response.json(body, {
    headers: { 'Cache-Control': body.offers.length > 0 ? 'public, max-age=' + CACHE_SECONDS : 'no-store' },
  });

  // Guarda só respostas com ofertas reais por 30 min, para não gastar créditos repetindo a mesma busca.
  if (cache && body.offers.length > 0) {
    try {
      const put = cache.put(cacheKey, response.clone());
      if (typeof context.waitUntil === 'function') context.waitUntil(put);
      else await put;
    } catch {
      // sem cache: a resposta segue normalmente
    }
  }
  return response;
}
