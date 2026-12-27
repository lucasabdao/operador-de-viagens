import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { DayPicker } from 'react-day-picker';
import { ptBR } from 'react-day-picker/locale';
import { format, parseISO } from 'date-fns';
import { ptBR as ptBRDate } from 'date-fns/locale';
import 'react-day-picker/style.css';
import { todayISO } from '../lib/format';

interface Props {
  mode: 'range' | 'single';
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
  startLabel: string;
  endLabel?: string;
  startId: string;
  endId?: string;
  /** Hotéis: o check-out precisa ser depois do check-in. Voos: volta pode ser no mesmo dia. */
  minNights?: 0 | 1;
  tone?: 'hero' | 'panel';
}

function toDate(iso: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const d = parseISO(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function toISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

export function formatDayShort(iso: string): string {
  const d = toDate(iso);
  if (!d) return 'Escolher';
  return format(d, 'd MMM yyyy', { locale: ptBRDate }).replace(/\./g, '');
}

export default function DateRangePicker({ mode, start, end, onChange, startLabel, endLabel, startId, endId, minNights = 0, tone = 'hero' }: Props) {
  const [open, setOpen] = useState(false);
  const [focusEnd, setFocusEnd] = useState(false);
  const [draftStart, setDraftStart] = useState(start);
  const [draftEnd, setDraftEnd] = useState(end);
  const today = todayISO();
  const todayDate = useMemo(() => toDate(today)!, [today]);

  function openPicker(endFocused: boolean) {
    setDraftStart(start);
    setDraftEnd(end);
    setFocusEnd(endFocused);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  function pick(day: Date) {
    const iso = toISO(day);
    if (iso < today) return;
    if (mode === 'single') {
      setDraftStart(iso);
      return;
    }
    const complete = !!draftStart && !!draftEnd;
    const invalidEnd = iso < draftStart || (minNights === 1 && iso === draftStart);
    if (!draftStart || complete || invalidEnd) {
      setDraftStart(iso);
      setDraftEnd('');
      return;
    }
    setDraftEnd(iso);
  }

  const rangeReady = mode === 'single' ? !!draftStart : !!draftStart && !!draftEnd && (minNights === 1 ? draftEnd > draftStart : draftEnd >= draftStart);

  function apply() {
    if (!rangeReady) return;
    onChange(draftStart, mode === 'single' ? end : draftEnd);
    setOpen(false);
  }

  const from = toDate(draftStart);
  const to = toDate(draftEnd);
  const selectedRange = from ? { from, to: to && draftEnd >= draftStart ? to : undefined } : undefined;

  const summary = mode === 'single'
    ? (draftStart ? startLabel + ': ' + formatDayShort(draftStart) : 'Escolha a data')
    : draftStart && draftEnd
      ? formatDayShort(draftStart) + ' → ' + formatDayShort(draftEnd)
      : draftStart
        ? formatDayShort(draftStart) + ' → escolha ' + (endLabel || 'a volta').toLowerCase()
        : 'Escolha ' + startLabel.toLowerCase();

  const defaultMonth = (focusEnd && to) || from || todayDate;

  const sheet = open ? createPortal(
    <div className="drp-backdrop" data-testid="date-picker-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="drp-sheet" role="dialog" aria-modal="true" aria-label={mode === 'single' ? startLabel : startLabel + ' e ' + endLabel} data-testid="date-picker">
        <div className="drp-head">
          <div className="drp-head-dates">
            <span className={'drp-head-item' + (!draftEnd || mode === 'single' ? ' active' : '')}>
              <small>{startLabel}</small>
              <strong>{draftStart ? formatDayShort(draftStart) : '—'}</strong>
            </span>
            {mode === 'range' && (
              <span className={'drp-head-item' + (draftStart && !draftEnd ? ' active' : '')}>
                <small>{endLabel}</small>
                <strong>{draftEnd ? formatDayShort(draftEnd) : '—'}</strong>
              </span>
            )}
          </div>
          <button type="button" className="drp-close" aria-label="Fechar" onClick={() => setOpen(false)}>×</button>
        </div>
        {mode === 'single' ? (
          <DayPicker
            mode="single"
            locale={ptBR}
            defaultMonth={defaultMonth}
            startMonth={todayDate}
            disabled={{ before: todayDate }}
            selected={from}
            onDayClick={(day, modifiers) => { if (!modifiers.disabled) pick(day); }}
            showOutsideDays={false}
          />
        ) : (
          <DayPicker
            mode="range"
            locale={ptBR}
            defaultMonth={defaultMonth}
            startMonth={todayDate}
            disabled={{ before: todayDate }}
            selected={selectedRange}
            onDayClick={(day, modifiers) => { if (!modifiers.disabled) pick(day); }}
            showOutsideDays={false}
          />
        )}
        <div className="drp-foot">
          <span className="drp-summary" data-testid="date-picker-summary">{summary}</span>
          <div className="drp-actions">
            <button type="button" className="drp-secondary" onClick={() => setOpen(false)}>Fechar</button>
            <button type="button" className="drp-apply" data-testid="date-picker-apply" disabled={!rangeReady} onClick={apply}>Aplicar</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  ) : null;

  return (
    <div className={'drp drp-' + tone + (mode === 'single' ? ' is-single' : '')}>
      <div className="field">
        <label htmlFor={startId}>{startLabel}</label>
        <button type="button" id={startId} className="drp-trigger" data-value={start} data-testid={startId} onClick={() => openPicker(false)}>
          {formatDayShort(start)}
        </button>
      </div>
      {mode === 'range' && endId && (
        <div className="field">
          <label htmlFor={endId}>{endLabel}</label>
          <button type="button" id={endId} className="drp-trigger" data-value={end} data-testid={endId} onClick={() => openPicker(true)}>
            {formatDayShort(end)}
          </button>
        </div>
      )}
      {sheet}
    </div>
  );
}
