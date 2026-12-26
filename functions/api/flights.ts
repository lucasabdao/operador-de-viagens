import {
  assembleFlightSearch,
  emptyFlightSearch,
  normalizeAmadeus,
  normalizeSerpApi,
  normalizeTravelpayouts,
  parseFlightQuery,
  providerLinksFor,
  type FlightSearchQuery,
  type OfferSource,
  type UnifiedOffer,
} from '../../src/lib/flightOffers';

interface Env {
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

async function searchTravelpayouts(query: FlightSearchQuery, token: string, marker: string): Promise<UnifiedOffer[]> {
  const params = new URLSearchParams({
    origin: query.origin,
    destination: query.destination,
    departure_at: query.departDate,
    currency: query.currency.toLowerCase(),
    token,
    sorting: 'price',
    limit: '20',
  });
  if (query.tripType === 'round') params.set('return_at', query.returnDate);
  const payload = await readJson('https://api.travelpayouts.com/aviasales/v3/prices_for_dates?' + params.toString());
  return normalizeTravelpayouts(payload, query, marker);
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
  const providers = providerLinksFor(query);
  const googleLink = providers.find((provider) => provider.id === 'google')?.url || providers[0]?.url || '';
  const jobs: Promise<{ source: OfferSource; offers: UnifiedOffer[] }>[] = [];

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
  return Response.json(assembleFlightSearch(query, parts));
}
