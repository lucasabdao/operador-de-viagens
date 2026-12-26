import { useState } from 'react';
import type { AppState, FlightForm, HotelForm } from '../types';
import { AIRPORT_BY_IATA } from '../data/airports';
import { flightFormReady } from '../lib/alerts';
import { hotelLinks } from '../lib/links';
import { compareFlights } from '../lib/flightSearchClient';
import type { FlightSearchResponse } from '../lib/flightOffers';
import { todayISO } from '../lib/format';
import AirportInput from './AirportInput';
import UnifiedFlightResults from './UnifiedFlightResults';

type HeroMode = 'voos' | 'hoteis' | 'roteiro';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onGoRoteiro: () => void;
}

const EXAMPLES = [
  { label: 'CNF → BOS', origin: 'CNF', destination: 'BOS' },
  { label: 'GRU → LIS', origin: 'GRU', destination: 'LIS' },
  { label: 'BSB → MCO', origin: 'BSB', destination: 'MCO' },
];

export default function HeroSearch({ state, setState, onGoRoteiro }: Props) {
  const [mode, setMode] = useState<HeroMode>('voos');
  const [showLinks, setShowLinks] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [flightResult, setFlightResult] = useState<FlightSearchResponse | null>(null);
  const f = state.flight;
  const h = state.hotel;
  const today = todayISO();

  const setFlight = (patch: Partial<FlightForm>) => setState((s) => ({ ...s, flight: { ...s.flight, ...patch }, searchMode: 'voos' }));
  const setHotel = (patch: Partial<HotelForm>) => setState((s) => ({ ...s, hotel: { ...s.hotel, ...patch }, searchMode: 'hoteis' }));

  async function runFlightCompare(next: FlightForm) {
    if (!flightFormReady(next)) {
      setFlightResult(null);
      setShowLinks(true);
      return;
    }
    setComparing(true);
    setShowLinks(true);
    try {
      setFlightResult(await compareFlights(next));
    } finally {
      setComparing(false);
    }
  }

  function applyExample(ex: { origin: string; destination: string }) {
    if (mode === 'hoteis') {
      setHotel({ city: AIRPORT_BY_IATA[ex.destination]?.city ?? ex.destination });
      setShowLinks(true);
      return;
    }
    const next = { ...f, origin: ex.origin, destination: ex.destination };
    setFlight({ origin: ex.origin, destination: ex.destination });
    void runFlightCompare(next);
  }

  const flightReady = flightFormReady(f);
  const hotelReady = h.city.trim().length > 0 && !!h.checkin && !!h.checkout;
  const links = mode === 'hoteis' && hotelReady ? hotelLinks(h) : [];

  return (
    <div className="hero-search" data-testid="hero-search">
      <div className="hero-search-tabs" role="tablist" aria-label="Assistente Buscador">
        {([
          ['voos', 'Voos'],
          ['hoteis', 'Hotéis'],
          ['roteiro', 'Roteiro'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={mode === id ? 'active' : ''}
            onClick={() => { setMode(id); setShowLinks(false); setFlightResult(null); }}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'voos' && (
        <div className="hero-search-fields">
          <div className="hero-trip" role="radiogroup" aria-label="Tipo de viagem">
            <button
              type="button"
              role="radio"
              aria-checked={f.tripType === 'round'}
              className={f.tripType === 'round' ? 'active' : ''}
              onClick={() => setFlight({ tripType: 'round' })}
            >
              Ida e volta
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={f.tripType === 'oneway'}
              className={f.tripType === 'oneway' ? 'active' : ''}
              data-testid="hero-trip-oneway"
              onClick={() => setFlight({ tripType: 'oneway' })}
            >
              Só ida
            </button>
          </div>
          <div className="hero-search-row hero-search-airports">
            <AirportInput label="Origem" value={f.origin} onChange={(v) => setFlight({ origin: v })} />
            <AirportInput label="Destino" value={f.destination} onChange={(v) => setFlight({ destination: v })} />
          </div>
          <div className={'hero-search-row' + (f.tripType === 'oneway' ? ' is-oneway' : '')}>
            <div className="field">
              <label htmlFor="hero-dep">Ida</label>
              <input id="hero-dep" type="date" min={today} value={f.departDate} onChange={(e) => setFlight({ departDate: e.target.value })} />
            </div>
            {f.tripType === 'round' && (
              <div className="field">
                <label htmlFor="hero-ret">Volta</label>
                <input id="hero-ret" type="date" min={f.departDate || today} value={f.returnDate} onChange={(e) => setFlight({ returnDate: e.target.value })} />
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'hoteis' && (
        <div className="hero-search-fields">
          <div className="field">
            <label htmlFor="hero-city">Cidade</label>
            <input id="hero-city" type="text" placeholder="Lisboa, Boston, Orlando" value={h.city} onChange={(e) => setHotel({ city: e.target.value })} />
          </div>
          <div className="hero-search-row">
            <div className="field">
              <label htmlFor="hero-cin">Check-in</label>
              <input id="hero-cin" type="date" min={today} value={h.checkin} onChange={(e) => setHotel({ checkin: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="hero-cout">Check-out</label>
              <input id="hero-cout" type="date" min={h.checkin || today} value={h.checkout} onChange={(e) => setHotel({ checkout: e.target.value })} />
            </div>
          </div>
        </div>
      )}

      {mode === 'roteiro' && (
        <div className="hero-search-roteiro">
          <p>Monte o dia a dia e o checklist da viagem.</p>
          <button type="button" className="btn-tesla btn-tesla-solid" onClick={onGoRoteiro} data-testid="hero-roteiro">Abrir roteiro</button>
        </div>
      )}

      {mode !== 'roteiro' && (
        <>
          <div className="hero-search-chips">
            {EXAMPLES.map((ex) => (
              <button key={ex.label} type="button" className="hero-chip" onClick={() => applyExample(ex)}>{ex.label}</button>
            ))}
          </div>
          <button
            type="button"
            className="btn-tesla btn-tesla-solid hero-search-go"
            data-testid="hero-search-go"
            onClick={() => { if (mode === 'voos') void runFlightCompare(f); else setShowLinks(true); }}
          >
            {mode === 'voos' ? (comparing ? 'Comparando…' : 'Comparar em todos') : 'Buscar'}
          </button>
          {mode === 'voos' && showLinks && flightResult && !comparing && (
            <UnifiedFlightResults
              result={flightResult}
              routeLabel={f.origin + ' → ' + f.destination}
              tripLabel={f.tripType === 'oneway' ? 'Só ida' : 'Ida e volta'}
            />
          )}
          {mode === 'hoteis' && showLinks && links.length > 0 && (
            <div className="hero-search-links" data-testid="hero-search-links">
              {links.map((link) => (
                <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer">{link.name}</a>
              ))}
            </div>
          )}
          {showLinks && !comparing && ((mode === 'voos' && !flightReady) || (mode === 'hoteis' && links.length === 0)) && (
            <p className="hero-search-hint">{mode === 'voos' ? (f.tripType === 'oneway' ? 'Informe origem, destino e a data de ida.' : 'Informe origem, destino e datas.') : 'Informe a cidade e as datas.'}</p>
          )}
        </>
      )}
    </div>
  );
}
