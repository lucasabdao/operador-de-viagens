import { useEffect, useState } from 'react';
import type { AppState, ChecklistItem } from './types';
import { usePersistentState } from './lib/storage';
import { addDaysISO, todayISO } from './lib/format';
import SearchPanel from './components/SearchPanel';
import ComparePanel from './components/ComparePanel';
import BudgetPanel from './components/BudgetPanel';
import ItineraryPanel from './components/ItineraryPanel';
import PlansPanel from './components/PlansPanel';

type Tab = 'buscar' | 'comparar' | 'orcamento' | 'roteiro' | 'planos';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'buscar', label: 'Buscar', icon: '🔎' },
  { id: 'comparar', label: 'Comparar', icon: '⚖️' },
  { id: 'orcamento', label: 'Orçamento', icon: '💰' },
  { id: 'roteiro', label: 'Roteiro', icon: '🗓️' },
  { id: 'planos', label: 'Planos', icon: '⭐' },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'names', phase: 'pre', label: 'Nomes iguais ao passaporte/documento', hint: 'Confira nome e sobrenome de todos os passageiros, letra por letra.', done: false },
  { id: 'pax', phase: 'pre', label: 'Quantidade e idades dos passageiros', hint: 'Adultos, crianças (2–11) e bebês de colo (<2) exatamente como vão viajar.', done: false },
  { id: 'dates', phase: 'pre', label: 'Datas, aeroportos e fusos locais', hint: 'Código IATA certo, data certa e atenção a chegadas no dia seguinte (+1).', done: false },
  { id: 'price', phase: 'pre', label: 'Preço total conferido', hint: 'Valor total para todo o grupo, com taxas, e dentro do orçamento.', done: false },
  { id: 'bags', phase: 'pre', label: 'Bagagem de mão vs despachada', hint: 'O que está incluído na tarifa e o custo de malas extras.', done: false },
  { id: 'rules', phase: 'pre', label: 'Regra de alteração e reembolso', hint: 'Tarifa remarcável? Reembolsável? Quais multas?', done: false },
  { id: 'payment', phase: 'pre', label: 'Pagamento e antifraude', hint: 'Se o cartão não estiver no nome de quem viaja, confirme as regras da companhia.', done: false },
  { id: 'approval', phase: 'pre', label: 'Aprovação final do valor e das regras', hint: 'Nada é pago ou emitido sem confirmação explícita do valor total.', done: false },
  { id: 'ticket', phase: 'pos', label: 'Bilhete realmente emitido (número de e-ticket)', hint: 'Confirme o e-mail de bilhete emitido com os números de e-ticket — não apenas reserva pendente.', done: false },
  { id: 'locator', phase: 'pos', label: 'Localizador e itinerário registrados', hint: 'Guarde o código da reserva e o itinerário completo.', done: false },
  { id: 'checkin', phase: 'pos', label: 'Check-in 24h antes', hint: 'Acompanhe a abertura do check-in online e baixe os cartões de embarque.', done: false },
];

function defaultState(): AppState {
  const dep = addDaysISO(todayISO(), 30);
  const ret = addDaysISO(todayISO(), 40);
  return {
    searchMode: 'voos',
    flight: { tripType: 'round', origin: '', destination: '', departDate: dep, returnDate: ret, adults: 1, children: 0, infants: 0, cabin: 'economy', currency: 'BRL', thirdPartyCard: false, connectionUS: false, connectionCA: false },
    hotel: { city: '', checkin: dep, checkout: ret, adults: 2, children: 0, rooms: 1, currency: 'BRL' },
    car: { pickup: '', pickupDate: dep, dropoffDate: ret, pickupTime: '10:00', dropoffTime: '10:00', currency: 'BRL' },
    quotes: [],
    budget: { currency: 'BRL', rate: 5.5, target: 0, flights: 0, flightsCurrency: 'BRL', bags: 0, bagsCurrency: 'BRL', hotelNightly: 0, hotelNights: 0, hotelCurrency: 'BRL', car: 0, carCurrency: 'BRL', foodPerDay: 0, foodDays: 0, foodPeople: 1, foodCurrency: 'BRL', insurance: 0, insuranceCurrency: 'BRL' },
    days: [],
    checklist: DEFAULT_CHECKLIST,
    tripTitle: '',
    waitlist: [],
  };
}

const STORAGE_KEY = 'odv:state:v1';

function mergeChecklist(saved: ChecklistItem[] | undefined): ChecklistItem[] {
  if (!Array.isArray(saved)) return DEFAULT_CHECKLIST;
  return DEFAULT_CHECKLIST.map((d) => ({ ...d, done: !!saved.find((s) => s.id === d.id)?.done }));
}

export default function App() {
  const [state, setState] = usePersistentState<AppState>(STORAGE_KEY, defaultState());
  const [tab, setTab] = useState<Tab>(() => {
    const h = window.location.hash.replace('#', '') as Tab;
    return TABS.some((t) => t.id === h) ? h : 'buscar';
  });

  // garante checklist completo mesmo se vier de versão antiga
  useEffect(() => {
    if (!Array.isArray(state.checklist) || state.checklist.length !== DEFAULT_CHECKLIST.length) {
      setState((s) => ({ ...s, checklist: mergeChecklist(s.checklist) }));
    }
  }, [state.checklist, setState]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '') as Tab;
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function go(t: Tab) {
    setTab(t);
    history.replaceState(null, '', '#' + t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetAll() {
    if (window.confirm('Apagar todos os dados salvos neste navegador (buscas, cotações, orçamento, roteiro e checklist)?')) {
      setState(defaultState());
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">🛫</span>
          <div>
            <strong>Operador de Viagens</strong>
            <small>Planeje com erro zero</small>
          </div>
        </div>
        <nav className="topnav" aria-label="Navegação principal">
          {TABS.map((t) => (
            <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
              <span aria-hidden="true">{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>
        <button type="button" className="btn btn-sm no-print" onClick={resetAll} title="Apagar dados salvos">Limpar</button>
      </header>

      <main className="content">
        {tab === 'buscar' && <SearchPanel state={state} setState={setState} />}
        {tab === 'comparar' && <ComparePanel state={state} setState={setState} />}
        {tab === 'orcamento' && <BudgetPanel state={state} setState={setState} />}
        {tab === 'roteiro' && <ItineraryPanel state={state} setState={setState} />}
        {tab === 'planos' && <PlansPanel state={state} setState={setState} />}
      </main>

      <footer className="footer no-print">
        <p>Os links abrem buscas ao vivo nos sites parceiros. Preços, horários e regras devem ser conferidos diretamente em cada site antes de comprar. Dados salvos apenas neste navegador.</p>
      </footer>

      <nav className="bottomnav no-print" aria-label="Navegação principal (celular)">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <span aria-hidden="true">{t.icon}</span>
            <small>{t.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
