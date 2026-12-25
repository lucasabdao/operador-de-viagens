import { useState } from 'react';
import type { AppState, Currency, Quote, QuoteKind } from '../types';
import { convert, money, parseNumber } from '../lib/format';
import { uid } from '../lib/storage';
import { Icon } from './icons';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}

interface Draft {
  kind: QuoteKind;
  name: string;
  price: string;
  currency: Currency;
  stops: string;
  bagIncluded: boolean;
  notes: string;
}

const emptyDraft = (kind: QuoteKind, currency: Currency): Draft => ({ kind, name: '', price: '', currency, stops: '', bagIncluded: false, notes: '' });

export function quoteValueBRL(q: Quote, rate: number): number {
  return convert(q.price, q.currency, 'BRL', rate);
}

export function bestValueId(quotes: Quote[], rate: number): string | null {
  if (quotes.length === 0) return null;
  const vals = quotes.map((q) => quoteValueBRL(q, rate));
  if (vals.some((v) => !Number.isFinite(v))) return null;
  const min = Math.min(...vals);
  // custo-benefício: mala despachada incluída vale até ~12% do menor preço
  let best: string | null = null;
  let bestScore = Infinity;
  quotes.forEach((q, i) => {
    const score = vals[i] - (q.kind === 'voo' && q.bagIncluded ? min * 0.12 : 0);
    if (score < bestScore) { bestScore = score; best = q.id; }
  });
  return best;
}

export function cheapestId(quotes: Quote[], rate: number): string | null {
  if (quotes.length === 0) return null;
  let best: string | null = null;
  let min = Infinity;
  for (const q of quotes) {
    const v = quoteValueBRL(q, rate);
    if (Number.isFinite(v) && v < min) { min = v; best = q.id; }
  }
  return best;
}

export default function ComparePanel({ state, setState }: Props) {
  const [draft, setDraft] = useState<Draft>(emptyDraft('voo', state.flight.currency));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const quotes = state.quotes;
  const rate = state.budget.rate;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = parseNumber(draft.price);
    if (!draft.name.trim()) { setError('Informe o nome da companhia, agência ou hotel.'); return; }
    if (!(price > 0)) { setError('Informe o preço TOTAL para todos os passageiros.'); return; }
    if (!editingId && quotes.length >= 4) { setError('Você pode comparar até 4 opções. Remova uma antes de adicionar outra.'); return; }
    setError('');
    const q: Quote = { id: editingId ?? uid(), kind: draft.kind, name: draft.name.trim(), price, currency: draft.currency, stops: draft.stops.trim(), bagIncluded: draft.bagIncluded, notes: draft.notes.trim() };
    setState((s) => ({ ...s, quotes: editingId ? s.quotes.map((x) => (x.id === editingId ? q : x)) : [...s.quotes, q] }));
    setEditingId(null);
    setDraft(emptyDraft(draft.kind, draft.currency));
  }

  function edit(q: Quote) {
    setEditingId(q.id);
    setDraft({ kind: q.kind, name: q.name, price: String(q.price).replace('.', ','), currency: q.currency, stops: q.stops, bagIncluded: q.bagIncluded, notes: q.notes });
  }

  function remove(id: string) {
    setState((s) => ({ ...s, quotes: s.quotes.filter((q) => q.id !== id) }));
    if (editingId === id) { setEditingId(null); setDraft(emptyDraft('voo', draft.currency)); }
  }

  const cheapest = cheapestId(quotes, rate);
  const best = bestValueId(quotes, rate);
  const mixed = new Set(quotes.map((q) => q.currency)).size > 1;

  return (
    <section className="stack">
      <div className="hero">
        <h1>Comparador de opções</h1>
        <p>Anote de 2 a 4 cotações vistas nos sites e compare lado a lado. Sempre use o <strong>preço total para todos os passageiros</strong>.</p>
      </div>

      <form className="card" onSubmit={submit}>
        <div className="card-title"><h2>{editingId ? 'Editar opção' : 'Adicionar opção'} <span className="muted">({quotes.length}/4)</span></h2></div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="qk">Tipo</label>
            <select id="qk" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as QuoteKind })}>
              <option value="voo">Voo</option>
              <option value="hotel">Hotel</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="qn">{draft.kind === 'voo' ? 'Companhia / agência' : 'Hotel / site'}</label>
            <input id="qn" type="text" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={draft.kind === 'voo' ? 'Ex.: Companhia A (via site X)' : 'Ex.: Hotel Centro'} />
          </div>
        </div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="qp">Preço total</label>
            <input id="qp" type="text" inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="Ex.: 4.850,00" />
          </div>
          <div className="field">
            <label htmlFor="qc">Moeda</label>
            <select id="qc" value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value as Currency })}>
              <option value="BRL">BRL (R$)</option>
              <option value="USD">USD (US$)</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="qs">{draft.kind === 'voo' ? 'Escalas / duração' : 'Localização / tipo de quarto'}</label>
          <input id="qs" type="text" value={draft.stops} onChange={(e) => setDraft({ ...draft, stops: e.target.value })} placeholder={draft.kind === 'voo' ? 'Ex.: 1 escala · 12h40' : 'Ex.: Centro · quarto família'} />
        </div>
        <label className="check-inline">
          <input type="checkbox" checked={draft.bagIncluded} onChange={(e) => setDraft({ ...draft, bagIncluded: e.target.checked })} />
          {draft.kind === 'voo' ? 'Mala despachada incluída' : 'Café da manhã / taxas incluídas'}
        </label>
        <div className="field">
          <label htmlFor="qo">Observações</label>
          <textarea id="qo" rows={2} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Regras de alteração, horários, conexão..." />
        </div>
        {error && <p className="error">{error}</p>}
        <div className="btn-row">
          <button type="submit" className="btn btn-primary">{editingId ? 'Salvar alterações' : <><Icon name="plus" size={16} /> Adicionar ao comparador</>}</button>
          {editingId && <button type="button" className="btn" onClick={() => { setEditingId(null); setDraft(emptyDraft('voo', draft.currency)); }}>Cancelar</button>}
        </div>
      </form>

      {quotes.length > 0 && (
        <div className="card">
          <div className="card-title">
            <h2>Lado a lado</h2>
            {mixed && <span className="muted">Conversão: US$ 1 = R$ {rate.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>}
          </div>
          <div className="compare-scroll">
            <div className="compare-grid" style={{ gridTemplateColumns: `repeat(${quotes.length}, minmax(190px, 1fr))` }}>
              {quotes.map((q) => {
                const brl = quoteValueBRL(q, rate);
                const other = q.currency === 'BRL' ? convert(q.price, 'BRL', 'USD', rate) : brl;
                return (
                  <div key={q.id} className={`quote ${q.id === cheapest ? 'quote-cheap' : ''}`}>
                    <div className="badges">
                      {q.id === cheapest && <span className="badge badge-green"><Icon name="tag" size={12} /> Mais barato</span>}
                      {q.id === best && <span className="badge badge-sky"><Icon name="sparkles" size={12} /> Melhor custo-benefício</span>}
                    </div>
                    <span className="quote-kind"><Icon name={q.kind === 'voo' ? 'plane' : 'hotel'} size={14} /> {q.kind === 'voo' ? 'Voo' : 'Hotel'}</span>
                    <strong className="quote-name">{q.name}</strong>
                    <div className="quote-price">{money(q.price, q.currency)}</div>
                    {Number.isFinite(other) && <div className="muted small">≈ {money(other, q.currency === 'BRL' ? 'USD' : 'BRL')}</div>}
                    <dl>
                      <dt>{q.kind === 'voo' ? 'Escalas / duração' : 'Localização'}</dt>
                      <dd>{q.stops || '—'}</dd>
                      <dt>{q.kind === 'voo' ? 'Mala despachada' : 'Café / taxas'}</dt>
                      <dd className={q.bagIncluded ? 'incl-yes' : 'incl-no'}><Icon name={q.bagIncluded ? 'check' : 'x'} size={14} /> {q.bagIncluded ? 'Incluída' : 'Não incluída'}</dd>
                      <dt>Observações</dt>
                      <dd>{q.notes || '—'}</dd>
                    </dl>
                    <div className="btn-row">
                      <button type="button" className="btn btn-sm" onClick={() => edit(q)}>Editar</button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(q.id)}>Remover</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {quotes.length > 1 && <p className="muted small compare-hint show"><Icon name="chevronLeft" size={14} /> Deslize para o lado para ver todas as opções <Icon name="chevronRight" size={14} /></p>}
          {quotes.length < 2 && <p className="muted">Adicione pelo menos mais uma opção para comparar.</p>}
          <p className="muted small">"Melhor Custo-Benefício" considera o preço e se a mala despachada está incluída (voos). Confira sempre as regras da tarifa antes de decidir.</p>
        </div>
      )}
    </section>
  );
}
