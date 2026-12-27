import { useEffect, useRef, useState } from 'react';
import type { AppState, FlightForm, HotelForm } from '../types';
import { AIRPORT_BY_IATA } from '../data/airports';
import { flightFormReady } from '../lib/alerts';
import { hotelLinks } from '../lib/links';
import { compareFlights } from '../lib/flightSearchClient';
import type { FlightSearchResponse } from '../lib/flightOffers';
import DateRangePicker from './DateRangePicker';
import AirportInput from './AirportInput';
import { Stepper } from './ui';
import UnifiedFlightResults from './UnifiedFlightResults';
import { flightQueryFromForm } from '../lib/flightSearchClient';

type HeroMode = 'voos' | 'hoteis' | 'roteiro';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onGoRoteiro: () => void;
}


function plural(n: number, one: string, many: string) {
  return n + ' ' + (n === 1 ? one : many);
}

function flightPaxLabel(f: FlightForm) {
  if (f.children === 0 && f.infants === 0) return plural(f.adults, 'passageiro', 'passageiros');
  const parts = [plural(f.adults, 'adulto', 'adultos')];
  if (f.children > 0) parts.push(plural(f.children, 'criança', 'crianças'));
  if (f.infants > 0) parts.push(plural(f.infants, 'bebê', 'bebês'));
  return parts.join(' · ');
}

function hotelGuestLabel(h: HotelForm) {
  const guests = h.adults + h.children;
  return plural(guests, 'hóspede', 'hóspedes') + ' · ' + plural(h.rooms, 'quarto', 'quartos');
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
  const [paxOpen, setPaxOpen] = useState(false);
  const paxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!paxOpen) return;
    const onDown = (e: PointerEvent) => {
      if (paxRef.current && !paxRef.current.contains(e.target as Node)) setPaxOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPaxOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [paxOpen]);
  const f = state.flight;
  const h = state.hotel;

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
            onClick={() => { setMode(id); setShowLinks(false); setFlightResult(null); setPaxOpen(false); if (id === 'voos' || id === 'hoteis') setState((s) => ({ ...s, searchMode: id })); }}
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
          <DateRangePicker
            mode={f.tripType === 'oneway' ? 'single' : 'range'}
            start={f.departDate}
            end={f.returnDate}
            startLabel="Ida"
            endLabel="Volta"
            startId="hero-dep"
            endId="hero-ret"
            tone="hero"
            onChange={(departDate, returnDate) => setFlight(f.tripType === 'oneway' ? { departDate } : { departDate, returnDate })}
          />
          <div className="pax" ref={paxRef}>
            <button
              type="button"
              className="pax-trigger"
              aria-expanded={paxOpen}
              aria-haspopup="dialog"
              data-testid="hero-pax-trigger"
              onClick={() => setPaxOpen((v) => !v)}
            >
              <span>{flightPaxLabel(f)}</span>
              <span className="pax-caret" aria-hidden="true" />
            </button>
            {paxOpen && (
              <div className="pax-panel" role="dialog" aria-label="Passageiros" data-testid="hero-pax-panel">
                <Stepper label="Adultos" hint="12 anos ou mais" value={f.adults} min={1} max={9} onChange={(v) => setFlight({ adults: v, infants: Math.min(f.infants, v) })} />
                <Stepper label="Crianças" hint="2 a 11 anos" value={f.children} min={0} max={8} onChange={(v) => setFlight({ children: v })} />
                <Stepper label="Bebês de colo" hint="menos de 2 anos" value={f.infants} min={0} max={Math.min(4, f.adults)} onChange={(v) => setFlight({ infants: Math.min(v, f.adults) })} />
                {f.infants >= f.adults && <p className="pax-note">Cada bebê de colo precisa de um adulto.</p>}
                <button type="button" className="pax-done" onClick={() => setPaxOpen(false)}>Concluir</button>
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
          <DateRangePicker
            mode="range"
            start={h.checkin}
            end={h.checkout}
            startLabel="Check-in"
            endLabel="Check-out"
            startId="hero-cin"
            endId="hero-cout"
            minNights={1}
            tone="hero"
            onChange={(checkin, checkout) => setHotel({ checkin, checkout })}
          />
          <div className="pax" ref={paxRef}>
            <button
              type="button"
              className="pax-trigger"
              aria-expanded={paxOpen}
              aria-haspopup="dialog"
              data-testid="hero-guests-trigger"
              onClick={() => setPaxOpen((v) => !v)}
            >
              <span>{hotelGuestLabel(h)}</span>
              <span className="pax-caret" aria-hidden="true" />
            </button>
            {paxOpen && (
              <div className="pax-panel" role="dialog" aria-label="Hóspedes e quartos" data-testid="hero-guests-panel">
                <Stepper label="Adultos" value={h.adults} min={1} max={9} onChange={(v) => setHotel({ adults: v })} />
                <Stepper label="Crianças" value={h.children} min={0} max={8} onChange={(v) => setHotel({ children: v })} />
                <Stepper label="Quartos" value={h.rooms} min={1} max={5} onChange={(v) => setHotel({ rooms: v })} />
                <button type="button" className="pax-done" onClick={() => setPaxOpen(false)}>Concluir</button>
              </div>
            )}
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
              query={flightQueryFromForm(f)}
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
