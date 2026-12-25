import { useState } from 'react';
import type { AppState, Cabin, Currency, FlightForm, HotelForm, CarForm, SearchMode } from '../types';
import AirportInput from './AirportInput';
import PartnerSpotlight from './PartnerSpotlight';
import { Segmented, Stepper, Toggle } from './ui';
import { Icon } from './icons';
import { buildFlightAlerts, flightFormReady } from '../lib/alerts';
import { carLinks, flightLinks, hotelLinks, type LauncherLink } from '../lib/links';
import { AIRPORT_BY_IATA } from '../data/airports';
import { formatDateBR, nightsBetween, todayISO } from '../lib/format';
import { luxuryMailtoUrl, luxuryWhatsAppUrl } from '../config/payments';

type Profile = 'pro' | 'luxo' | 'free';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onGoLuxo?: () => void;
  onGoPlans?: () => void;
}

const ALERT_ICON: Record<string, 'alert' | 'passport' | 'info' | 'clock' | 'card' | 'baby' | 'users' | 'calendar'> = {
  same: 'alert',
  'visa-us': 'passport',
  'visa-ca': 'passport',
  docs: 'passport',
  connection: 'clock',
  'connection-dom': 'clock',
  card: 'card',
  infants: 'baby',
  'infants-count': 'alert',
  minors: 'users',
  dates: 'calendar',
};

const EXAMPLES: { label: string; origin: string; destination: string }[] = [
  { label: 'CNF → BOS', origin: 'CNF', destination: 'BOS' },
  { label: 'GRU → LIS', origin: 'GRU', destination: 'LIS' },
  { label: 'BSB → MCO', origin: 'BSB', destination: 'MCO' },
];

function LinkCards({ links }: { links: LauncherLink[] }) {
  return (
    <div className="launcher-grid">
      {links.map((l) => (
        <a key={l.id} className="launcher-card" href={l.url} target="_blank" rel="noopener noreferrer">
          <div className="launcher-head">
            <strong>{l.name}</strong>
            <span className={`tag ${l.prefilled ? 'tag-ok' : 'tag-muted'}`}>{l.prefilled ? 'Busca preenchida' : 'Página inicial'}</span>
          </div>
          <p>{l.note}</p>
          {l.warning && <p className="launcher-warning"><Icon name="alert" size={16} /> <span>{l.warning}</span></p>}
          <span className="launcher-cta">Abrir busca <Icon name="arrowUpRight" size={15} /></span>
        </a>
      ))}
    </div>
  );
}

export default function SearchPanel({ state, setState, onGoLuxo, onGoPlans }: Props) {
  const [profile, setProfile] = useState<Profile>('pro');
  const waUrl = luxuryWhatsAppUrl();
  const mailUrl = luxuryMailtoUrl();
  const f = state.flight;
  const h = state.hotel;
  const c = state.car;
  const setFlight = (patch: Partial<FlightForm>) => setState((s) => ({ ...s, flight: { ...s.flight, ...patch } }));
  const setHotel = (patch: Partial<HotelForm>) => setState((s) => ({ ...s, hotel: { ...s.hotel, ...patch } }));
  const setCar = (patch: Partial<CarForm>) => setState((s) => ({ ...s, car: { ...s.car, ...patch } }));
  const setMode = (m: SearchMode) => setState((s) => ({ ...s, searchMode: m }));

  const alerts = buildFlightAlerts(f);
  const ready = flightFormReady(f);
  const totalPax = f.adults + f.children + f.infants;
  const today = todayISO();

  function applyExample(ex: { origin: string; destination: string }) {
    if (state.searchMode === 'voos') setFlight({ origin: ex.origin, destination: ex.destination });
    else if (state.searchMode === 'hoteis') setHotel({ city: AIRPORT_BY_IATA[ex.destination]?.city ?? ex.destination });
    else setCar({ pickup: ex.destination });
  }

  return (
    <section className="stack landing">
      <figure className="home-hero-visual" data-testid="home-hero-visual">
        <img
          src={import.meta.env.BASE_URL + 'images/hero-viagem-premium.webp'}
          alt="Janela de primeira classe ao pôr do sol, acima das nuvens"
          width={1280}
          height={720}
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
        <figcaption className="home-hero-caption">
          <h1>Viaje com tudo conferido.</h1>
          <p>Do planejamento ao embarque.</p>
          <a className="btn btn-primary" href="#perfis" data-testid="hero-cta">Ver vantagens</a>
        </figcaption>
      </figure>

      <div className="profile-block" id="perfis">
        <h2 className="profile-heading">Qual é o seu perfil?</h2>
        <div className="profile-tabs" role="tablist" aria-label="Perfis de viagem" data-testid="profile-tabs">
          <button type="button" role="tab" aria-selected={profile === 'pro'} className={profile === 'pro' ? 'active' : ''} onClick={() => setProfile('pro')} data-testid="profile-pro">Frequente / Família</button>
          <button type="button" role="tab" aria-selected={profile === 'luxo'} className={profile === 'luxo' ? 'active' : ''} onClick={() => setProfile('luxo')} data-testid="profile-luxo">Primeira Classe</button>
          <button type="button" role="tab" aria-selected={profile === 'free'} className={profile === 'free' ? 'active' : ''} onClick={() => setProfile('free')} data-testid="profile-free">Explorar grátis</button>
        </div>

        {profile === 'pro' && (
          <article className="profile-panel" data-testid="profile-panel-pro">
            <h2>Pro Founder</h2>
            <p>100 primeiros. Viagem conferida.</p>
            <ul>
              <li>Conferência Erro Zero</li>
              <li>Alertas de queda</li>
              <li>Apoio em problemas com o voo</li>
              <li>AirTag 50% OFF</li>
            </ul>
            <p className="profile-price" data-testid="landing-founder-anchor">
              <s>R$ 358,80</s> → <strong>R$ 239/ano</strong>
              <small>33% OFF</small>
            </p>
            <button type="button" className="btn btn-primary btn-block" onClick={onGoPlans} data-testid="profile-cta-pro">Ver planos</button>
          </article>
        )}

        {profile === 'luxo' && (
          <article className="profile-panel" data-testid="profile-panel-luxo">
            <h2>Linha Luxo</h2>
            <p>Cabine premium com até 70% OFF.</p>
            <ul>
              <li>Tarifas privadas</li>
              <li>Rotas internacionais</li>
              <li>Conferência Erro Zero</li>
            </ul>
            {waUrl ? (
              <a className="btn btn-primary btn-block" href={waUrl} target="_blank" rel="noopener noreferrer" data-testid="landing-luxury-cta">Cotar no WhatsApp</a>
            ) : (
              <a className="btn btn-primary btn-block" href={mailUrl ?? '#luxo'} data-testid="landing-luxury-cta">Falar com o operador</a>
            )}
            <button type="button" className="btn btn-secondary btn-block" onClick={onGoLuxo} data-testid="home-luxury-teaser">Ver Linha Luxo</button>
          </article>
        )}

        {profile === 'free' && (
          <article className="profile-panel" data-testid="profile-panel-free">
            <h2>Explorar grátis</h2>
            <p>Busque e compare sem compromisso.</p>
            <ul>
              <li>Busca multi-fonte</li>
              <li>Alertas Erro Zero</li>
              <li>Comparador lado a lado</li>
            </ul>
          </article>
        )}
      </div>

      {profile !== 'free' ? null : (
      <>
      <Segmented<SearchMode>
        ariaLabel="Tipo de busca"
        value={state.searchMode}
        onChange={setMode}
        options={[
          { value: 'voos', label: <><Icon name="plane" size={17} /> Voos</> },
          { value: 'hoteis', label: <><Icon name="hotel" size={17} /> Hotéis</> },
          { value: 'carros', label: <><Icon name="car" size={17} /> Carros</> },
        ]}
      />

      <div className="card">
        <div className="examples">
          <span>Testar rápido:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.label} type="button" className="chip" onClick={() => applyExample(ex)}>{ex.label}</button>
          ))}
        </div>

        {state.searchMode === 'voos' && (
          <>
            <Segmented
              ariaLabel="Tipo de viagem"
              value={f.tripType}
              onChange={(v) => setFlight({ tripType: v })}
              options={[{ value: 'round', label: 'Ida e volta' }, { value: 'oneway', label: 'Só ida' }]}
            />
            <div className="grid-2">
              <AirportInput label="Origem" value={f.origin} onChange={(v) => setFlight({ origin: v })} />
              <AirportInput label="Destino" value={f.destination} onChange={(v) => setFlight({ destination: v })} />
            </div>
            <div className="swap-row">
              <button type="button" className="btn-ghost" onClick={() => setFlight({ origin: f.destination, destination: f.origin })}><Icon name="swap" size={15} /> Inverter origem/destino</button>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="dep">Data de ida</label>
                <input id="dep" type="date" min={today} value={f.departDate} onChange={(e) => setFlight({ departDate: e.target.value })} />
              </div>
              {f.tripType === 'round' && (
                <div className="field">
                  <label htmlFor="ret">Data de volta</label>
                  <input id="ret" type="date" min={f.departDate || today} value={f.returnDate} onChange={(e) => setFlight({ returnDate: e.target.value })} />
                </div>
              )}
            </div>
            <div className="steppers">
              <Stepper label="Adultos" hint="12 anos ou mais" value={f.adults} min={1} onChange={(v) => setFlight({ adults: v })} />
              <Stepper label="Crianças" hint="2 a 11 anos" value={f.children} onChange={(v) => setFlight({ children: v })} />
              <Stepper label="Bebês de colo" hint="menos de 2 anos" value={f.infants} max={4} onChange={(v) => setFlight({ infants: v })} />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="cabin">Classe</label>
                <select id="cabin" value={f.cabin} onChange={(e) => setFlight({ cabin: e.target.value as Cabin })}>
                  <option value="economy">Econômica</option>
                  <option value="premium">Econômica Premium</option>
                  <option value="business">Executiva</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="cur">Moeda</label>
                <select id="cur" value={f.currency} onChange={(e) => setFlight({ currency: e.target.value as Currency })}>
                  <option value="BRL">BRL (R$)</option>
                  <option value="USD">USD (US$)</option>
                </select>
              </div>
            </div>
            <div className="toggles">
              <Toggle checked={f.thirdPartyCard} onChange={(v) => setFlight({ thirdPartyCard: v })} label="Cartão de pagamento está em nome de terceiro?" hint="Ativa o alerta antifraude" />
              <Toggle checked={f.connectionUS} onChange={(v) => setFlight({ connectionUS: v })} label="Vou fazer conexão nos EUA" />
              <Toggle checked={f.connectionCA} onChange={(v) => setFlight({ connectionCA: v })} label="Vou fazer conexão no Canadá" />
            </div>
          </>
        )}

        {state.searchMode === 'hoteis' && (
          <>
            <div className="field">
              <label htmlFor="city">Cidade ou destino</label>
              <input id="city" type="text" placeholder="Ex.: Boston, Lisboa, Orlando" value={h.city} onChange={(e) => setHotel({ city: e.target.value })} />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="cin">Check-in</label>
                <input id="cin" type="date" min={today} value={h.checkin} onChange={(e) => setHotel({ checkin: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="cout">Check-out</label>
                <input id="cout" type="date" min={h.checkin || today} value={h.checkout} onChange={(e) => setHotel({ checkout: e.target.value })} />
              </div>
            </div>
            <div className="steppers">
              <Stepper label="Adultos" value={h.adults} min={1} onChange={(v) => setHotel({ adults: v })} />
              <Stepper label="Crianças" value={h.children} onChange={(v) => setHotel({ children: v })} />
              <Stepper label="Quartos" value={h.rooms} min={1} max={5} onChange={(v) => setHotel({ rooms: v })} />
            </div>
            <div className="field">
              <label htmlFor="hcur">Moeda</label>
              <select id="hcur" value={h.currency} onChange={(e) => setHotel({ currency: e.target.value as Currency })}>
                <option value="BRL">BRL (R$)</option>
                <option value="USD">USD (US$)</option>
              </select>
            </div>
            {nightsBetween(h.checkin, h.checkout) > 0 && <p className="muted">{nightsBetween(h.checkin, h.checkout)} noite(s)</p>}
          </>
        )}

        {state.searchMode === 'carros' && (
          <>
            <AirportInput label="Local de retirada (aeroporto)" value={c.pickup} onChange={(v) => setCar({ pickup: v })} />
            <div className="grid-2">
              <div className="field">
                <label htmlFor="cpd">Data de retirada</label>
                <input id="cpd" type="date" min={today} value={c.pickupDate} onChange={(e) => setCar({ pickupDate: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="cpt">Hora</label>
                <input id="cpt" type="time" value={c.pickupTime} onChange={(e) => setCar({ pickupTime: e.target.value })} />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="cdd">Data de devolução</label>
                <input id="cdd" type="date" min={c.pickupDate || today} value={c.dropoffDate} onChange={(e) => setCar({ dropoffDate: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="cdt">Hora</label>
                <input id="cdt" type="time" value={c.dropoffTime} onChange={(e) => setCar({ dropoffTime: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ccur">Moeda</label>
              <select id="ccur" value={c.currency} onChange={(e) => setCar({ currency: e.target.value as Currency })}>
                <option value="BRL">BRL (R$)</option>
                <option value="USD">USD (US$)</option>
              </select>
            </div>
          </>
        )}
      </div>

      {state.searchMode === 'voos' && (
        <>
          <div className="card">
            <div className="card-title">
              <h2 className="title-icon"><Icon name="shield" size={19} /> Alertas Erro Zero</h2>
              <span className="muted">automático</span>
            </div>
            {alerts.length === 0 ? (
              <p className="muted">Escolha origem e destino para ver os alertas de visto, conexões, crianças e pagamento.</p>
            ) : (
              <div className="alerts">
                {alerts.map((a) => (
                  <div key={a.id} className={`alert alert-${a.level}`}>
                    <div className="alert-title"><Icon name={ALERT_ICON[a.id] ?? (a.level === 'info' ? 'info' : 'alert')} size={17} /> <span>{a.title}</span></div>
                    <ul>{a.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">
              <h2>Abrir busca ao vivo</h2>
              {ready && <span className="muted">{f.origin} → {f.destination} · {formatDateBR(f.departDate)}{f.tripType === 'round' ? ' – ' + formatDateBR(f.returnDate) : ''} · {totalPax} passageiro(s)</span>}
            </div>
            {ready ? <LinkCards links={flightLinks(f)} /> : <p className="muted">Preencha origem, destino e datas (ou toque em uma rota de exemplo) para gerar os links.</p>}
          </div>
        </>
      )}

      {state.searchMode === 'hoteis' && (
        <div className="card">
          <div className="card-title"><h2>Abrir busca ao vivo</h2></div>
          {h.city.trim() ? <LinkCards links={hotelLinks(h)} /> : <p className="muted">Informe a cidade para gerar os links de hotéis.</p>}
        </div>
      )}

      {state.searchMode === 'carros' && (
        <div className="card">
          <div className="card-title"><h2>Abrir busca ao vivo</h2></div>
          {c.pickup && c.pickupDate && c.dropoffDate ? <LinkCards links={carLinks(c)} /> : <p className="muted">Informe o aeroporto de retirada e as datas para gerar os links.</p>}
        </div>
      )}

      <PartnerSpotlight />
      </>
      )}
    </section>
  );
}
