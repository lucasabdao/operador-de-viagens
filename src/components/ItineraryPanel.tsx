import { useState } from 'react';
import type { AppState, ItineraryDay } from '../types';
import { uid } from '../lib/storage';
import { addDaysISO, formatDateBR, money } from '../lib/format';
import { airportLabel } from '../data/airports';
import { bestValueId, cheapestId } from './ComparePanel';
import { computeBudget } from './BudgetPanel';
import { Icon } from './icons';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}

export function buildSummary(s: AppState): string {
  const f = s.flight;
  const lines: string[] = [];
  lines.push(`✈️ *${s.tripTitle || 'Resumo da viagem'}* — Operador de Viagens`);
  if (f.origin || f.destination) {
    lines.push('');
    lines.push(`*Voo:* ${f.origin ? airportLabel(f.origin) : '?'} → ${f.destination ? airportLabel(f.destination) : '?'} (${f.tripType === 'round' ? 'ida e volta' : 'só ida'})`);
    if (f.departDate) lines.push(`*Ida:* ${formatDateBR(f.departDate)}${f.tripType === 'round' && f.returnDate ? `  |  *Volta:* ${formatDateBR(f.returnDate)}` : ''}`);
    lines.push(`*Passageiros:* ${f.adults} adulto(s), ${f.children} criança(s), ${f.infants} bebê(s) de colo`);
  }
  if (s.quotes.length) {
    const cheap = cheapestId(s.quotes, s.budget.rate);
    const best = bestValueId(s.quotes, s.budget.rate);
    lines.push('');
    lines.push('*Cotações comparadas:*');
    s.quotes.forEach((q, i) => {
      const tags = [q.id === cheap ? '💰 Mais barato' : '', q.id === best ? '⭐ Melhor custo-benefício' : ''].filter(Boolean).join(' · ');
      lines.push(`${i + 1}. ${q.kind === 'voo' ? 'Voo' : 'Hotel'} — ${q.name}: ${money(q.price, q.currency)}${q.stops ? ' · ' + q.stops : ''} · ${q.kind === 'voo' ? 'mala despachada' : 'café/taxas'}: ${q.bagIncluded ? 'incluída' : 'não incluída'}${q.notes ? ' · ' + q.notes : ''}${tags ? ' [' + tags + ']' : ''}`);
    });
  }
  const people = f.adults + f.children + f.infants;
  const b = computeBudget(s.budget, people);
  if (b.total > 0) {
    lines.push('');
    lines.push(`*Orçamento estimado:* ${money(b.total, s.budget.currency)} (grupo) · ${money(b.perPerson, s.budget.currency)} por pessoa`);
    if (s.budget.target > 0) lines.push(`*Orçamento alvo:* ${money(s.budget.target, s.budget.currency)} — ${b.total > s.budget.target ? 'acima' : 'dentro'} do alvo`);
  }
  if (s.days.length) {
    lines.push('');
    lines.push('*Roteiro:*');
    s.days.forEach((d, i) => {
      lines.push(`Dia ${i + 1}${d.date ? ' (' + formatDateBR(d.date) + ')' : ''}${d.title ? ' — ' + d.title : ''}`);
      d.activities.forEach((a) => lines.push(`  • ${a.time ? a.time + ' ' : ''}${a.text}`));
    });
  }
  const done = s.checklist.filter((c) => c.done).length;
  lines.push('');
  lines.push(`*Checklist Erro Zero:* ${done}/${s.checklist.length}`);
  s.checklist.forEach((c) => lines.push(`${c.done ? '✅' : '⬜'} ${c.label}`));
  return lines.join('\n');
}

export default function ItineraryPanel({ state, setState }: Props) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const days = state.days;

  const setDays = (fn: (d: ItineraryDay[]) => ItineraryDay[]) => setState((s) => ({ ...s, days: fn(s.days) }));

  function addDay() {
    setDays((ds) => {
      const last = ds[ds.length - 1];
      const base = last?.date || state.flight.departDate;
      const date = last?.date ? addDaysISO(last.date, 1) : base;
      return [...ds, { id: uid(), date, title: '', activities: [] }];
    });
  }

  async function copySummary() {
    const text = buildSummary(state);
    try {
      await navigator.clipboard.writeText(text);
      setCopied('ok');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied('ok');
      } catch {
        setCopied('fail');
      }
    }
    setTimeout(() => setCopied(null), 3000);
  }

  const done = state.checklist.filter((c) => c.done).length;
  const pct = state.checklist.length ? (done / state.checklist.length) * 100 : 0;

  return (
    <section className="stack">
      <div className="hero">
        <h1>Roteiro & Checklist Erro Zero</h1>
        <p>Monte o dia a dia, confira cada item antes e depois da emissão e compartilhe o resumo.</p>
      </div>

      <div className="card no-print">
        <div className="field">
          <label htmlFor="tt">Nome da viagem</label>
          <input id="tt" type="text" value={state.tripTitle} placeholder="Ex.: Férias em família" onChange={(e) => setState((s) => ({ ...s, tripTitle: e.target.value }))} />
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-whats" onClick={copySummary}><Icon name="copy" size={17} /> Copiar resumo para WhatsApp</button>
          <button type="button" className="btn" onClick={() => window.print()}><Icon name="printer" size={17} /> Imprimir / Salvar PDF</button>
        </div>
        {copied === 'ok' && <p className="text-ok"><Icon name="check" size={16} /> Resumo copiado! Cole no WhatsApp.</p>}
        {copied === 'fail' && <p className="error">Não foi possível copiar automaticamente. Use Imprimir / Salvar PDF.</p>}
      </div>

      <div className="print-only print-header">
        <h1>{state.tripTitle || 'Resumo da viagem'} — Operador de Viagens</h1>
        <pre>{buildSummary(state)}</pre>
      </div>

      <div className="card">
        <div className="card-title">
          <h2 className="title-icon"><Icon name="calendar" size={19} /> Roteiro dia a dia</h2>
          <button type="button" className="btn btn-sm btn-primary no-print" onClick={addDay}><Icon name="plus" size={15} /> Adicionar dia</button>
        </div>
        {days.length === 0 && <p className="muted">Nenhum dia ainda. Toque em "Adicionar dia".</p>}
        <div className="days">
          {days.map((d, idx) => (
            <div key={d.id} className="day">
              <div className="day-head">
                <span className="day-num">Dia {idx + 1}</span>
                <input type="date" aria-label="Data do dia" value={d.date} onChange={(e) => setDays((ds) => ds.map((x) => (x.id === d.id ? { ...x, date: e.target.value } : x)))} />
                <input type="text" aria-label="Título do dia" placeholder="Título (ex.: Chegada)" value={d.title} onChange={(e) => setDays((ds) => ds.map((x) => (x.id === d.id ? { ...x, title: e.target.value } : x)))} />
                <div className="day-actions no-print">
                  <button type="button" className="icon-btn" aria-label="Mover dia para cima" disabled={idx === 0} onClick={() => setDays((ds) => { const n = [...ds]; [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; return n; })}><Icon name="chevronUp" size={16} /></button>
                  <button type="button" className="icon-btn" aria-label="Mover dia para baixo" disabled={idx === days.length - 1} onClick={() => setDays((ds) => { const n = [...ds]; [n[idx + 1], n[idx]] = [n[idx], n[idx + 1]]; return n; })}><Icon name="chevronDown" size={16} /></button>
                  <button type="button" className="icon-btn danger" aria-label="Excluir dia" onClick={() => setDays((ds) => ds.filter((x) => x.id !== d.id))}><Icon name="trash" size={16} /></button>
                </div>
              </div>
              <ul className="activities">
                {d.activities.map((a) => (
                  <li key={a.id}>
                    <input type="time" aria-label="Horário" value={a.time} onChange={(e) => setDays((ds) => ds.map((x) => (x.id === d.id ? { ...x, activities: x.activities.map((y) => (y.id === a.id ? { ...y, time: e.target.value } : y)) } : x)))} />
                    <input type="text" aria-label="Atividade" placeholder="Atividade, passeio, voo..." value={a.text} onChange={(e) => setDays((ds) => ds.map((x) => (x.id === d.id ? { ...x, activities: x.activities.map((y) => (y.id === a.id ? { ...y, text: e.target.value } : y)) } : x)))} />
                    <button type="button" className="icon-btn danger no-print" aria-label="Excluir atividade" onClick={() => setDays((ds) => ds.map((x) => (x.id === d.id ? { ...x, activities: x.activities.filter((y) => y.id !== a.id) } : x)))}><Icon name="x" size={15} /></button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-sm no-print" onClick={() => setDays((ds) => ds.map((x) => (x.id === d.id ? { ...x, activities: [...x.activities, { id: uid(), time: '', text: '' }] } : x)))}><Icon name="plus" size={15} /> Atividade</button>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <h2 className="title-icon"><Icon name="shield" size={19} /> Checklist Erro Zero</h2>
          <span className="muted">{done}/{state.checklist.length}</span>
        </div>
        <div className="budget-bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="budget-fill bar-ok" style={{ width: `${pct}%` }} />
        </div>
        {(['pre', 'pos'] as const).map((phase) => (
          <div key={phase} className="checklist-group">
            <h3>{phase === 'pre' ? 'Antes da emissão' : 'Depois da emissão'}</h3>
            {state.checklist.filter((c) => c.phase === phase).map((c) => (
              <label key={c.id} className={`check-item ${c.done ? 'done' : ''}`}>
                <input type="checkbox" checked={c.done} onChange={() => setState((s) => ({ ...s, checklist: s.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) }))} />
                <span>
                  <strong>{c.label}</strong>
                  <small>{c.hint}</small>
                </span>
              </label>
            ))}
          </div>
        ))}
        <button type="button" className="btn btn-sm no-print" onClick={() => setState((s) => ({ ...s, checklist: s.checklist.map((c) => ({ ...c, done: false })) }))}>Desmarcar tudo</button>
      </div>
    </section>
  );
}
