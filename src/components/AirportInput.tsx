import { useEffect, useId, useRef, useState } from 'react';
import { AIRPORT_BY_IATA, searchAirports, type Airport } from '../data/airports';

interface Props {
  label: string;
  value: string; // IATA
  onChange: (iata: string) => void;
  placeholder?: string;
}

function display(iata: string): string {
  const a = AIRPORT_BY_IATA[iata];
  return a ? `${a.city} (${a.iata})` : iata;
}

export default function AirportInput({ label, value, onChange, placeholder }: Props) {
  const id = useId();
  const [text, setText] = useState(display(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [results, setResults] = useState<Airport[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) setText(display(value));
  }, [value, open]);

  function update(q: string) {
    setText(q);
    const r = searchAirports(q);
    setResults(r);
    setActive(0);
    setOpen(true);
    // Se digitou exatamente um código IATA válido, já seleciona
    const up = q.trim().toUpperCase();
    if (up.length === 3 && AIRPORT_BY_IATA[up]) onChange(up);
    else if (value) onChange('');
  }

  function pick(a: Airport) {
    onChange(a.iata);
    setText(`${a.city} (${a.iata})`);
    setOpen(false);
  }

  function onBlur() {
    setTimeout(() => {
      setOpen(false);
      const up = text.trim().toUpperCase();
      if (AIRPORT_BY_IATA[up]) onChange(up);
      else if (!value && results.length === 1 && text.trim()) pick(results[0]);
    }, 150);
  }

  return (
    <div className="field autocomplete" ref={wrapRef}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        inputMode="text"
        placeholder={placeholder ?? 'Cidade ou código (ex.: CNF)'}
        value={text}
        onChange={(e) => update(e.target.value)}
        onFocus={() => {
          if (text) {
            setResults(searchAirports(value || text));
          }
        }}
        onBlur={onBlur}
        onKeyDown={(e) => {
          if (!open || results.length === 0) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(results[active]); }
          else if (e.key === 'Escape') setOpen(false);
        }}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />
      {value && AIRPORT_BY_IATA[value] && <span className="iata-pill">{value}</span>}
      {open && results.length > 0 && (
        <ul className="suggestions" role="listbox">
          {results.map((a, i) => (
            <li
              key={a.iata}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseDown={(e) => { e.preventDefault(); pick(a); }}
            >
              <span className="sug-iata">{a.iata}</span>
              <span className="sug-text">
                <strong>{a.city}</strong>
                <small>{a.name} · {a.countryName}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
