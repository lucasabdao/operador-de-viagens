// Codificador do parâmetro `tfs` do Google Flights (protobuf + base64url), puro navegador.

export type TfsCabin = 'economy' | 'premium' | 'business' | 'first';
export type TfsPax = 'adult' | 'child' | 'infant_on_lap';

export interface TfsInput {
  oneway: boolean;
  origin: string;
  dest: string;
  depart: string;
  ret?: string;
  cabin: TfsCabin;
  pax: TfsPax[];
}

function varint(n: number): number[] {
  const out: number[] = [];
  let v = n >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
  return out;
}

function tag(field: number, wire: number): number[] {
  return varint((field << 3) | wire);
}

const utf8 = (s: string) => Array.from(new TextEncoder().encode(s));

function varintField(field: number, value: number): number[] {
  return [...tag(field, 0), ...varint(value)];
}

function bytesField(field: number, bytes: number[]): number[] {
  return [...tag(field, 2), ...varint(bytes.length), ...bytes];
}

function stringField(field: number, s: string): number[] {
  return bytesField(field, utf8(s));
}

function airport(field: number, code: string): number[] {
  return bytesField(field, [...varintField(1, 1), ...stringField(2, code.trim().toUpperCase())]);
}

function leg(date: string, from: string, to: string): number[] {
  return [...stringField(2, date), ...airport(13, from), ...airport(14, to)];
}

const PAX_CODE: Record<TfsPax, number> = { adult: 1, child: 2, infant_on_lap: 3 };
const CABIN_CODE: Record<TfsCabin, number> = { economy: 1, premium: 2, business: 3, first: 4 };

export function encodeTfsBytes(i: TfsInput): Uint8Array {
  const out: number[] = [];
  out.push(...varintField(1, 28));
  out.push(...varintField(2, 2));
  out.push(...bytesField(3, leg(i.depart, i.origin, i.dest)));
  const roundTrip = !i.oneway && !!i.ret;
  if (roundTrip) out.push(...bytesField(3, leg(i.ret as string, i.dest, i.origin)));
  const pax = i.pax.length ? i.pax : (['adult'] as TfsPax[]);
  for (const p of pax) out.push(...varintField(8, PAX_CODE[p]));
  out.push(...varintField(9, CABIN_CODE[i.cabin] ?? 1));
  out.push(...varintField(14, 1));
  out.push(...bytesField(16, [8, 255, 255, 255, 255, 255, 255, 255, 255, 255, 1]));
  out.push(...varintField(19, roundTrip ? 1 : 2));
  return Uint8Array.from(out);
}

export function base64url(bytes: Uint8Array): string {
  let bin = '';
  for (let k = 0; k < bytes.length; k += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function encodeTfs(i: TfsInput): string {
  return base64url(encodeTfsBytes(i));
}

export function googleFlightsUrl(i: TfsInput, currency: 'BRL' | 'USD'): string {
  return `https://www.google.com/travel/flights/search?tfs=${encodeTfs(i)}&curr=${currency}&hl=pt-BR`;
}
