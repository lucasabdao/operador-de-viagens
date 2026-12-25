import type { AppState, BudgetForm, Currency } from '../types';
import { convert, money, parseNumber } from '../lib/format';
import { Segmented } from './ui';
import { Icon } from './icons';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}

function NumField({ label, value, onChange, currency, onCurrency, suffix }: { label: string; value: number; onChange: (v: number) => void; currency?: Currency; onCurrency?: (c: Currency) => void; suffix?: string }) {
  return (
    <div className="field">
      <label>{label}</label>
      <div className="input-group">
        <input type="text" inputMode="decimal" value={value ? String(value).replace('.', ',') : ''} placeholder="0" onChange={(e) => onChange(parseNumber(e.target.value))} />
        {currency && onCurrency && (
          <select aria-label={`Moeda de ${label}`} value={currency} onChange={(e) => onCurrency(e.target.value as Currency)}>
            <option value="BRL">R$</option>
            <option value="USD">US$</option>
          </select>
        )}
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
    </div>
  );
}

export interface BudgetResult {
  items: { label: string; value: number }[]; // na moeda de exibição
  total: number;
  people: number;
  perPerson: number;
}

export function computeBudget(b: BudgetForm, people: number): BudgetResult {
  const to = (v: number, from: Currency) => convert(v, from, b.currency, b.rate);
  const items = [
    { label: 'Passagens', value: to(b.flights, b.flightsCurrency) },
    { label: 'Malas extras', value: to(b.bags, b.bagsCurrency) },
    { label: `Hotel (${b.hotelNights || 0} noite${b.hotelNights === 1 ? '' : 's'})`, value: to(b.hotelNightly * b.hotelNights, b.hotelCurrency) },
    { label: 'Carro', value: to(b.car, b.carCurrency) },
    { label: `Alimentação (${b.foodDays || 0} dia${b.foodDays === 1 ? '' : 's'} × ${b.foodPeople || 0} pessoa${b.foodPeople === 1 ? '' : 's'})`, value: to(b.foodPerDay * b.foodDays * b.foodPeople, b.foodCurrency) },
    { label: 'Seguro viagem', value: to(b.insurance, b.insuranceCurrency) },
  ];
  const total = items.reduce((acc, i) => acc + (Number.isFinite(i.value) ? i.value : 0), 0);
  return { items, total, people, perPerson: people > 0 ? total / people : total };
}

export default function BudgetPanel({ state, setState }: Props) {
  const b = state.budget;
  const set = (patch: Partial<BudgetForm>) => setState((s) => ({ ...s, budget: { ...s.budget, ...patch } }));
  const people = state.flight.adults + state.flight.children + state.flight.infants;
  const r = computeBudget(b, people);
  const pct = b.target > 0 ? (r.total / b.target) * 100 : 0;
  const over = b.target > 0 && r.total > b.target;
  const barClass = b.target <= 0 ? '' : over ? 'bar-over' : pct > 85 ? 'bar-warn' : 'bar-ok';

  return (
    <section className="stack">
      <div className="hero">
        <h1>Simulador de orçamento</h1>
        <p>Some passagens, malas, hotel, carro, alimentação e seguro. Veja o total do grupo e o custo por pessoa.</p>
      </div>

      <div className="card">
        <div className="grid-2">
          <div className="field">
            <label>Mostrar valores em</label>
            <Segmented<Currency> ariaLabel="Moeda de exibição" value={b.currency} onChange={(v) => set({ currency: v })} options={[{ value: 'BRL', label: 'BRL (R$)' }, { value: 'USD', label: 'USD (US$)' }]} />
          </div>
          <NumField label="Câmbio: quantos R$ por US$ 1" value={b.rate} onChange={(v) => set({ rate: v })} />
        </div>
        <p className="muted small">O câmbio é editável — confira a cotação do dia antes de fechar a conta. O app não busca cotação ao vivo.</p>
      </div>

      <div className="card">
        <div className="grid-2">
          <NumField label="Passagens (total do grupo)" value={b.flights} onChange={(v) => set({ flights: v })} currency={b.flightsCurrency} onCurrency={(c) => set({ flightsCurrency: c })} />
          <NumField label="Malas extras (total)" value={b.bags} onChange={(v) => set({ bags: v })} currency={b.bagsCurrency} onCurrency={(c) => set({ bagsCurrency: c })} />
          <NumField label="Hotel (valor por noite)" value={b.hotelNightly} onChange={(v) => set({ hotelNightly: v })} currency={b.hotelCurrency} onCurrency={(c) => set({ hotelCurrency: c })} />
          <NumField label="Noites de hotel" value={b.hotelNights} onChange={(v) => set({ hotelNights: Math.round(v) })} suffix="noites" />
          <NumField label="Carro (total)" value={b.car} onChange={(v) => set({ car: v })} currency={b.carCurrency} onCurrency={(c) => set({ carCurrency: c })} />
          <NumField label="Seguro viagem (total)" value={b.insurance} onChange={(v) => set({ insurance: v })} currency={b.insuranceCurrency} onCurrency={(c) => set({ insuranceCurrency: c })} />
          <NumField label="Alimentação por pessoa/dia" value={b.foodPerDay} onChange={(v) => set({ foodPerDay: v })} currency={b.foodCurrency} onCurrency={(c) => set({ foodCurrency: c })} />
          <NumField label="Dias de alimentação" value={b.foodDays} onChange={(v) => set({ foodDays: Math.round(v) })} suffix="dias" />
          <NumField label="Pessoas na alimentação" value={b.foodPeople} onChange={(v) => set({ foodPeople: Math.round(v) })} suffix="pessoas" />
          <NumField label={`Orçamento alvo (${b.currency})`} value={b.target} onChange={(v) => set({ target: v })} />
        </div>
        <p className="muted small">Passageiros considerados: {people} (definidos na aba Buscar: {state.flight.adults} adulto(s), {state.flight.children} criança(s), {state.flight.infants} bebê(s)).</p>
      </div>

      <div className="card results">
        <div className="result-grid">
          <div className="result-box primary">
            <span>Total do Grupo</span>
            <strong>{money(r.total, b.currency)}</strong>
          </div>
          <div className="result-box">
            <span>Custo por Pessoa</span>
            <strong>{money(r.perPerson, b.currency)}</strong>
          </div>
          <div className="result-box">
            <span>Em {b.currency === 'BRL' ? 'dólares' : 'reais'}</span>
            <strong>{money(convert(r.total, b.currency, b.currency === 'BRL' ? 'USD' : 'BRL', b.rate), b.currency === 'BRL' ? 'USD' : 'BRL')}</strong>
          </div>
        </div>

        <ul className="breakdown">
          {r.items.map((i) => (
            <li key={i.label}><span>{i.label}</span><strong>{money(i.value, b.currency)}</strong></li>
          ))}
        </ul>

        <div className="budget-bar-wrap">
          <div className="budget-bar-head">
            <span>Orçamento alvo: {b.target > 0 ? money(b.target, b.currency) : 'não definido'}</span>
            {b.target > 0 && <span className={over ? 'text-over' : 'text-ok'}>{pct.toFixed(0)}% usado</span>}
          </div>
          <div className="budget-bar" role="progressbar" aria-valuenow={Math.round(Math.min(pct, 100))} aria-valuemin={0} aria-valuemax={100}>
            <div className={`budget-fill ${barClass}`} style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          {b.target > 0 && (
            <p className={over ? 'text-over' : 'text-ok'}>
              <Icon name={over ? 'alert' : 'check'} size={16} /> {over ? `Acima do orçamento em ${money(r.total - b.target, b.currency)}.` : `Dentro do orçamento — sobram ${money(b.target - r.total, b.currency)}.`}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
