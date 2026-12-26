import { useMemo, useState } from 'react';
import { airlineDisplayName, filterOffers, type FlightSearchResponse } from '../lib/flightOffers';

interface Props {
  result: FlightSearchResponse;
  routeLabel: string;
  tripLabel: string;
}

function money(price: number, currency: string): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: currency || 'BRL' }).format(price);
}

function duration(minutes: number): string {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h + 'h' + String(m).padStart(2, '0');
}

function shortDate(iso: string | undefined): string {
  if (!iso) return '';
  const match = iso.match(/^\d{4}-(\d{2})-(\d{2})$/);
  return match ? match[2] + '/' + match[1] : '';
}

function offerDates(offer: FlightSearchResponse['offers'][number], tripLabel: string): string {
  const depart = shortDate(offer.departureAt);
  if (!depart) return '';
  const back = shortDate(offer.returnAt);
  if (back) return depart + ' → ' + back;
  return offer.isFlexibleDate && tripLabel === 'Ida e volta' ? depart + ' · só ida' : depart;
}

export default function UnifiedFlightResults({ result, routeLabel, tripLabel }: Props) {
  const [sort, setSort] = useState<'price' | 'stops'>('price');
  const offers = useMemo(() => filterOffers(result.offers, 'all', sort), [result.offers, sort]);
  const hasOffers = result.offers.length > 0;
  const hasFlexible = result.offers.some((offer) => offer.isFlexibleDate);

  const providerPanel = (
    <div className="provider-panel" data-testid="hero-search-links">
      {result.providers.map((provider) => (
        <a key={provider.id} className="provider-card" href={provider.url} target="_blank" rel="noopener noreferrer">
          <span>{provider.name}</span>
          <span>Abrir busca preenchida</span>
        </a>
      ))}
    </div>
  );

  return (
    <div className="unified-results" data-testid="unified-flight-results">
      <p className="unified-route">{routeLabel} · {tripLabel}</p>
      {hasFlexible && (
        <p className="unified-flexible-note" data-testid="unified-flexible-note">Datas próximas no mês · confira a data de cada oferta</p>
      )}

      {hasOffers && (
        <div className="unified-offers" data-testid="unified-offers">
          <div className="unified-filters">
            <button type="button" className={sort === 'price' ? 'active' : ''} onClick={() => setSort('price')}>Menor preço</button>
            <button type="button" className={sort === 'stops' ? 'active' : ''} onClick={() => setSort('stops')}>Menos escalas</button>
          </div>
          {offers.map((offer) => {
            const dates = offerDates(offer, tripLabel);
            const stops = offer.stops === 0 ? 'Direto' : offer.stops + ' escala' + (offer.stops > 1 ? 's' : '');
            const time = offer.departTime ? offer.departTime + (offer.arriveTime ? ' – ' + offer.arriveTime : '') : '';
            const detail = [dates, time, stops + (duration(offer.durationMinutes) ? ' · ' + duration(offer.durationMinutes) : '')].filter(Boolean).join(' · ');
            return (
              <article key={offer.id} className="unified-offer" data-testid="unified-offer">
                <div className="unified-offer-main">
                  <strong>{airlineDisplayName(offer.airline)}</strong>
                  <span>{detail}</span>
                  {offer.isFlexibleDate && <span className="unified-date-tag" data-testid="unified-date-tag">Data próxima</span>}
                </div>
                <strong className="unified-price">{money(offer.price, offer.currency)}</strong>
                <a className="unified-offer-link" href={offer.deepLink} target="_blank" rel="noopener noreferrer">Ver oferta</a>
              </article>
            );
          })}
        </div>
      )}

      {hasOffers ? (
        <details className="unified-external" data-testid="unified-external">
          <summary>Comparar também fora do site</summary>
          {providerPanel}
        </details>
      ) : providerPanel}
    </div>
  );
}
