import type { AppState } from '../types';
import { addDaysISO, todayISO } from './format';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function isPast(iso: string | undefined, today: string): boolean {
  return !!iso && ISO.test(iso) && iso < today;
}

/**
 * Datas salvas envelhecem: se o viajante volta semanas depois, a ida/volta,
 * check-in/check-out ou retirada/devolução podem estar no passado.
 * Quando a data de início está no passado, o par volta para o padrão
 * (hoje + 30 / hoje + 40). Quando só a data final está no passado (ou antes
 * do início), ela é empurrada para depois do início.
 */
export function normalizeStaleDates(state: AppState, today: string = todayISO()): AppState {
  const freshStart = addDaysISO(today, 30);
  const freshEnd = addDaysISO(today, 40);

  function fixPair(start: string, end: string): [string, string] {
    if (isPast(start, today)) return [freshStart, freshEnd];
    if (isPast(end, today) || (start && end && ISO.test(start) && ISO.test(end) && end < start)) {
      const candidate = start && ISO.test(start) ? addDaysISO(start, 10) : freshEnd;
      return [start, candidate > today ? candidate : freshEnd];
    }
    return [start, end];
  }

  const [departDate, returnDate] = fixPair(state.flight.departDate, state.flight.returnDate);
  const [checkin, checkout] = fixPair(state.hotel.checkin, state.hotel.checkout);
  const [pickupDate, dropoffDate] = fixPair(state.car.pickupDate, state.car.dropoffDate);

  const unchanged =
    departDate === state.flight.departDate && returnDate === state.flight.returnDate &&
    checkin === state.hotel.checkin && checkout === state.hotel.checkout &&
    pickupDate === state.car.pickupDate && dropoffDate === state.car.dropoffDate;
  if (unchanged) return state;

  return {
    ...state,
    flight: { ...state.flight, departDate, returnDate },
    hotel: { ...state.hotel, checkin, checkout },
    car: { ...state.car, pickupDate, dropoffDate },
  };
}
