import type { FlightForm } from '../types';
import { emptyFlightSearch, filterExactDateOffers, type FlightSearchQuery, type FlightSearchResponse } from './flightOffers';

export function flightQueryFromForm(form: FlightForm): FlightSearchQuery {
  return {
    origin: form.origin,
    destination: form.destination,
    departDate: form.departDate,
    returnDate: form.tripType === 'oneway' ? '' : form.returnDate,
    tripType: form.tripType,
    adults: form.adults,
    children: form.children,
    infants: form.infants,
    cabin: form.cabin,
    currency: form.currency,
  };
}

export async function compareFlights(form: FlightForm): Promise<FlightSearchResponse> {
  const query = flightQueryFromForm(form);
  const fallback = emptyFlightSearch(query);
  const params = new URLSearchParams({
    origin: query.origin,
    destination: query.destination,
    departDate: query.departDate,
    tripType: query.tripType,
    adults: String(query.adults),
    children: String(query.children || 0),
    infants: String(query.infants || 0),
    cabin: query.cabin,
    currency: query.currency,
  });
  if (query.tripType === 'round') params.set('returnDate', query.returnDate);
  try {
    const response = await fetch('/api/flights?' + params.toString());
    if (!response.ok) return fallback;
    const data = await response.json() as FlightSearchResponse;
    if (!data || !Array.isArray(data.providers) || data.providers.length === 0) return fallback;
    return {
      liveProviders: Array.isArray(data.liveProviders) ? data.liveProviders : [],
      offers: filterExactDateOffers(
        Array.isArray(data.offers) ? data.offers.filter((offer) => offer && offer.price > 0 && typeof offer.deepLink === 'string' && offer.deepLink.startsWith('https://')) : [],
        query,
      ),
      providers: data.providers,
    };
  } catch {
    return fallback;
  }
}
