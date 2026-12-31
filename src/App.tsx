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
import { Icon } from './components/icons';
import HomePanel from './components/HomePanel';
import SearchPanel from './components/SearchPanel';
import ComparePanel from './components/ComparePanel';
import BudgetPanel from './components/BudgetPanel';
import ItineraryPanel from './components/ItineraryPanel';
import StorePanel from './components/StorePanel';
import PlansPanel from './components/PlansPanel';
import LuxuryPanel from './components/LuxuryPanel';
import PartnerSpotlight from './components/PartnerSpotlight';
import ToolNav, { type ToolTab } from './components/ToolNav';
import { paymentsConfig } from './config/payments';
import OperadorChatWidget from './components/OperadorChatWidget';
import InstallHint from './components/InstallHint';

type Tab = 'home' | 'primeira-classe' | 'planos' | 'airtag' | 'ferramentas' | 'comparar' | 'orcamento' | 'roteiro' | 'premium';
type Theme = 'dark' | 'light';

const NAV: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Operador' },
  { id: 'primeira-classe', label: 'Primeira Classe' },
  { id: 'planos', label: 'Planos' },
  { id: 'airtag', label: 'AirTag' },
];

function normalizeTab(id: string): Tab {
  if (!id || id === 'home' || id === 'inicio') return 'home';
  if (id === 'primeira-classe' || id === 'luxo') return 'primeira-classe';
  if (id === 'airtag' || id === 'loja') return 'airtag';
  if (id === 'planos') return 'planos';
  if (id === 'ferramentas' || id === 'buscar') return 'ferramentas';
  if (id === 'comparar' || id === 'orcamento' || id === 'roteiro' || id === 'premium') return id;
  return 'home';
}

function isToolTab(tab: Tab): boolean {
  return tab === 'ferramentas' || tab === 'comparar' || tab === 'orcamento' || tab === 'roteiro' || tab === 'premium';
}

function toolTabOf(tab: Tab): ToolTab {
  if (tab === 'comparar' || tab === 'orcamento' || tab === 'roteiro' || tab === 'premium') return tab;
  return 'buscar';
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

function hashFor(tab: Tab): string {
  if (tab === 'ferramentas') return '#ferramentas';
  return '#' + tab;
}

export default function App() {
  const [state, setState] = usePersistentState<AppState>(STORAGE_KEY, defaultState());
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [confirmReset, setConfirmReset] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const initialRoute = parseRouteAndPromo(window.location.search, window.location.hash);
  const [tab, setTab] = useState<Tab>(() => normalizeTab(initialRoute.tabId));
  const [promo, setPromo] = useState<PromoContext>(() => initialRoute.promo);
  const [attribution, setAttribution] = useState<Attribution | null>(() => {
    try {
      return resolveAttribution(window.location.search, window.location.hash, window.localStorage, window.sessionStorage);
    } catch {
      return resolveAttribution(window.location.search, window.location.hash);
    }
  });
  const affiliate = affiliateFor(attribution);

  useEffect(() => {
    if (!Array.isArray(state.checklist) || state.checklist.length !== DEFAULT_CHECKLIST.length) {
      setState((s) => ({ ...s, checklist: mergeChecklist(s.checklist) }));
    }
  }, [state.checklist, setState]);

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
    const sync = () => {
      const parsed = parseRouteAndPromo(window.location.search, window.location.hash);
      setTab(normalizeTab(parsed.tabId));
      setMenuOpen(false);
      if (parsed.promo.coupon || parsed.promo.utmSource) setPromo(parsed.promo);
      try {
        setAttribution(resolveAttribution(window.location.search, window.location.hash, window.localStorage, window.sessionStorage));
      } catch {
        setAttribution(resolveAttribution(window.location.search, window.location.hash));
      }
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  function go(next: Tab) {
    const hash = hashFor(next);
    if (window.location.hash !== hash) history.pushState(null, '', hash);
    setTab(next);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goTool(tool: ToolTab) {
    go(tool === 'buscar' ? 'ferramentas' : tool);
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

  const home = tab === 'home';

  return (
    <div className={'app' + (home ? ' app-home' : '')}>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <header className="topbar">
        <div className="topbar-inner">
          <button type="button" className="brand" onClick={() => go('home')} aria-label="Operador de Viagens — ir para o início">
            <span className="brand-text">
              <strong>Operador de Viagens</strong>
            </span>
          </button>
          <nav className="topnav" aria-label="Navegação principal">
            {NAV.map((t) => (
              <button key={t.id} type="button" className={tab === t.id ? 'active' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
                {t.label}
              </button>
            ))}
          </nav>
          <div className="topbar-actions">
            <button type="button" className="nav-cta" onClick={() => go('planos')} data-testid="nav-assinar">Assinar</button>
            <button
              type="button"
              className="icon-round no-print"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
              data-testid="theme-toggle"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
            <button
              type="button"
              className="menu-toggle no-print"
              aria-expanded={menuOpen}
              aria-controls="menu-drawer"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setMenuOpen((v) => !v)}
              data-testid="nav-menu"
            >
              <span className={'menu-bars' + (menuOpen ? ' is-open' : '')} aria-hidden="true"><i /><i /></span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="menu-drawer no-print" id="menu-drawer" data-testid="menu-drawer">
          {NAV.map((t) => (
            <button key={t.id} type="button" onClick={() => go(t.id)}>{t.label}</button>
          ))}
          <button type="button" className="nav-cta" onClick={() => go('planos')}>Assinar</button>
        </div>
      )}

      <main className={'content' + (home ? ' content-home' : '')} id="conteudo">
        {affiliate && (
          <div className="coupon-badge" role="status" data-testid="coupon-badge">
            <Icon name="ticket" size={15} />
            <span>{couponBadgeText(affiliate)}</span>
            <button type="button" className="coupon-badge-clear" onClick={clearCoupon} aria-label="Remover cupom" data-testid="coupon-clear">
              Remover
            </button>
          </div>
        )}
        {isToolTab(tab) && <ToolNav tab={toolTabOf(tab)} onGo={goTool} />}
        {tab === 'home' && (
          <HomePanel
            state={state}
            setState={setState}
            onGoPlans={() => go('planos')}
            onGoLuxo={() => go('primeira-classe')}
            onGoAirTag={() => go('airtag')}
            onGoRoteiro={() => go('roteiro')}
          />
        )}
        {tab === 'ferramentas' && <SearchPanel state={state} setState={setState} />}
        {tab === 'comparar' && <ComparePanel state={state} setState={setState} />}
        {tab === 'orcamento' && <BudgetPanel state={state} setState={setState} />}
        {tab === 'roteiro' && <ItineraryPanel state={state} setState={setState} />}
        {tab === 'premium' && <PartnerSpotlight />}
        {tab === 'airtag' && <StorePanel state={state} setState={setState} onGoPlans={() => go('planos')} affiliate={affiliate} />}
        {tab === 'planos' && <PlansPanel state={state} setState={setState} onStart={() => go('ferramentas')} promo={promo} affiliate={affiliate} />}
        {tab === 'primeira-classe' && <LuxuryPanel />}
      </main>

      <footer className="footer no-print">
        <p className="footer-contact" data-testid="footer-contact">
          <a href={'mailto:' + paymentsConfig.contact.email}>{paymentsConfig.contact.email}</a>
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
      <InstallHint />
      <OperadorChatWidget />
    </div>
  );
}
