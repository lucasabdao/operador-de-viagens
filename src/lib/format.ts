import type { Currency } from '../types';

export function money(value: number, currency: Currency): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
}

export function convert(value: number, from: Currency, to: Currency, brlPerUsd: number): number {
  if (from === to) return value;
  if (!brlPerUsd || brlPerUsd <= 0) return NaN;
  return from === 'USD' ? value * brlPerUsd : value / brlPerUsd;
}

export function formatDateBR(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function nightsBetween(a: string, b: string): number {
  if (!a || !b) return 0;
  const da = new Date(a + 'T12:00:00');
  const db = new Date(b + 'T12:00:00');
  const n = Math.round((db.getTime() - da.getTime()) / 86400000);
  return n > 0 ? n : 0;
}

export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + days);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseNumber(s: string): number {
  if (!s) return 0;
  // Formato brasileiro: "1.234,56", "6.100" (milhar), "6100", "12,5". Também aceita "1234.56".
  const cleaned = s.replace(/[^\d,.-]/g, '');
  let normalized = cleaned;
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}
