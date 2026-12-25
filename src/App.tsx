import { useEffect, useState } from 'react';
import type { AppState, ChecklistItem } from './types';
import { usePersistentState } from './lib/storage';
import { addDaysISO, todayISO } from './lib/format';
import { normalizeStaleDates } from './lib/dates';
import { parseRouteAndPromo, type PromoContext } from './config/payments';
import {
  affiliateFor,
  couponBadgeText,
  resolveAttribution,
  storeAttribution,
  type Attribution,
} from './config/affiliates';
import { Icon, type IconName } from './components/icons';
import SearchPanel from './components/SearchPanel';
import ComparePanel from './components/ComparePanel';
import BudgetPanel from './components/BudgetPanel';
import ItineraryPanel from './components/ItineraryPanel';
import StorePanel from './components/StorePanel';
import PlansPanel from './components/PlansPanel';
import LuxuryPanel from './components/LuxuryPanel';
import { paymentsConfig } from './config/payments';

type Tab = 'buscar' | 'comparar' | 'orcamento' | 'roteiro' | 'loja' | 'planos' | 'luxo';
type Theme = 'dark' | 'light';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'buscar', label: 'Buscar', icon: 'search' },
  { id: 'comparar', label: 'Comparar', icon: 'scale' },
  { id: 'orcamento', label: 'Orçamento', icon: 'wallet' },
  { id: 'roteiro', label: 'Roteiro', icon: 'calendar' },
  { id: 'loja', label: 'Loja', icon: 'bag' },
  { id: 'planos', label: 'Planos', icon: 'sparkles' },
  { id: 'luxo', label: 'Luxo', icon: 'plane' },
];

function isTab(id: string): id is Tab {
  return TABS.some((t) => t.id === id);
}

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
const THEME_KEY = 'odv:theme';

function mergeChecklist(saved: ChecklistItem[] | undefined): ChecklistItem[] {
  if (!Array.isArray(saved)) return DEFAULT_CHECKLIST;
  return DEFAULT_CHECKLIST.map((d) => ({ ...d, done: !!saved.find((s) => s.id === d.id)?.done }));
}

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* armazenamento indisponível */
  }
  return 'dark';
}

export default function App() {
  const [state, setState] = usePersistentState<AppState>(STORAGE_KEY, defaultState());
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [confirmReset, setConfirmReset] = useState(false);

  const initialRoute = parseRouteAndPromo(window.location.search, window.location.hash);
  const [tab, setTab] = useState<Tab>(() => (isTab(initialRoute.tabId) ? initialRoute.tabId : 'buscar'));
  const [promo, setPromo] = useState<PromoContext>(() => initialRoute.promo);
  const [attribution, setAttribution] = useState<Attribution | null>(() => {
    try {
      return resolveAttribution(window.location.search, window.location.hash, window.localStorage, window.sessionStorage);
    } catch {
      return resolveAttribution(window.location.search, window.location.hash);
    }
  });
  const affiliate = affiliateFor(attribution);

  // garante checklist completo mesmo se vier de versão antiga
  useEffect(() => {
    if (!Array.isArray(state.checklist) || state.checklist.length !== DEFAULT_CHECKLIST.length) {
      setState((s) => ({ ...s, checklist: mergeChecklist(s.checklist) }));
    }
  }, [state.checklist, setState]);

  // datas salvas no passado voltam para hoje + 30 / hoje + 40
  useEffect(() => {
    setState((s) => normalizeStaleDates(s));
  }, [setState]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#f5f5f7');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* armazenamento indisponível */
    }
  }, [theme]);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseRouteAndPromo(window.location.search, window.location.hash);
      if (isTab(parsed.tabId)) setTab(parsed.tabId);
      if (parsed.promo.coupon || parsed.promo.utmSource) setPromo(parsed.promo);
      try {
        setAttribution(resolveAttribution(window.location.search, window.location.hash, window.localStorage, window.sessionStorage));
      } catch {
        setAttribution(resolveAttribution(window.location.search, window.location.hash));
      }
    };
    window.addEventListener('popstate', onHash);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('popstate', onHash);
    };
  }, []);

  function go(t: Tab) {
    setTab(t);
    history.replaceState(null, '', '#' + t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function clearCoupon() {
    try {
      storeAttribution(null, window.localStorage, window.sessionStorage);
    } catch {
      /* armazenamento indisponível */
    }
    setAttribution(null);
    setPromo((p) => ({ ...p, coupon: null }));
  }

  function resetAll() {
    setState(defaultState());
    setConfirmReset(false);
  }

  return (
    <div className="app">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <header className="topbar">
        <div className="topbar-inner">
          <button type="button" className="brand" onClick={() => go('buscar')} aria-label="Operador de Viagens — ir para Buscar">
            <span className="logo" aria-hidden="true"><Icon name="plane" size={20} /></span>
            <span className="brand-text">
              <strong>Operador de Viagens</strong>
              <small>Planeje com erro zero</small>
            </span>
          </button>
          <nav className="topnav" aria-label="Navegação principal">
            {TABS.map((t) => (
              <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
                <Icon name={t.icon} size={17} /> {t.label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            className="icon-round no-print"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            data-testid="theme-toggle"
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
          </button>
        </div>
      </header>

      <main className="content" id="conteudo">
        {affiliate && (
          <div className="coupon-badge" role="status" data-testid="coupon-badge">
            <Icon name="ticket" size={15} />
            <span>{couponBadgeText(affiliate)}</span>
            <button type="button" className="coupon-badge-clear" onClick={clearCoupon} aria-label="Remover cupom" data-testid="coupon-clear">
              Remover
            </button>
          </div>
        )}
        {tab === 'buscar' && <SearchPanel state={state} setState={setState} onGoLuxo={() => go('luxo')} onGoPlans={() => go('planos')} />}
        {tab === 'comparar' && <ComparePanel state={state} setState={setState} />}
        {tab === 'orcamento' && <BudgetPanel state={state} setState={setState} />}
        {tab === 'roteiro' && <ItineraryPanel state={state} setState={setState} />}
        {tab === 'loja' && <StorePanel state={state} setState={setState} onGoPlans={() => go('planos')} affiliate={affiliate} />}
        {tab === 'planos' && <PlansPanel state={state} setState={setState} onStart={() => go('buscar')} promo={promo} affiliate={affiliate} />}
        {tab === 'luxo' && <LuxuryPanel />}
      </main>

      <footer className="footer no-print">
        <p>Preços e regras ficam nos sites de busca. Seus dados ficam neste navegador.</p>
        <p className="footer-contact" data-testid="footer-contact">
          Contato oficial:{' '}
          <a href={'mailto:' + paymentsConfig.contact.email}>{paymentsConfig.contact.email}</a>
          {' · '}
          <button type="button" className="link-subtle" onClick={() => go('luxo')}>Passagens de luxo</button>
        </p>
        <div className="footer-actions">
          {!confirmReset ? (
            <button type="button" className="link-subtle" onClick={() => setConfirmReset(true)} data-testid="reset-open">
              <Icon name="trash" size={15} /> Limpar dados desta viagem
            </button>
          ) : (
            <div className="reset-confirm" role="alertdialog" aria-labelledby="reset-q">
              <span id="reset-q">Apagar buscas, cotações, orçamento, roteiro e checklist deste navegador?</span>
              <div className="btn-row">
                <button type="button" className="btn btn-sm btn-danger" onClick={resetAll} data-testid="reset-confirm">Sim, apagar tudo</button>
                <button type="button" className="btn btn-sm" onClick={() => setConfirmReset(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </div>
      </footer>

      <nav className="bottomnav no-print" aria-label="Navegação principal (celular)">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <Icon name={t.icon} size={19} />
            <small>{t.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
