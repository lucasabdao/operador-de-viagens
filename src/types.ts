export type Currency = 'BRL' | 'USD';
export type TripType = 'round' | 'oneway';
export type Cabin = 'economy' | 'premium' | 'business';
export type SearchMode = 'voos' | 'hoteis' | 'carros';

export interface FlightForm {
  tripType: TripType;
  origin: string; // IATA or ''
  destination: string;
  departDate: string; // YYYY-MM-DD
  returnDate: string;
  adults: number;
  children: number; // 2-11
  infants: number; // <2 colo
  cabin: Cabin;
  currency: Currency;
  thirdPartyCard: boolean;
  connectionUS: boolean;
  connectionCA: boolean;
}

export interface HotelForm {
  city: string;
  checkin: string;
  checkout: string;
  adults: number;
  children: number;
  rooms: number;
  currency: Currency;
}

export interface CarForm {
  pickup: string; // IATA
  pickupDate: string;
  pickupTime: string;
  dropoffDate: string;
  dropoffTime: string;
  currency: Currency;
}

export type QuoteKind = 'voo' | 'hotel';

export interface Quote {
  id: string;
  kind: QuoteKind;
  name: string;
  price: number;
  currency: Currency;
  stops: string; // escalas / duração (voo) ou localização (hotel)
  bagIncluded: boolean;
  notes: string;
}

export interface BudgetForm {
  currency: Currency; // moeda de exibição
  rate: number; // quantos BRL por 1 USD
  target: number; // na moeda de exibição
  flights: number;
  flightsCurrency: Currency;
  bags: number;
  bagsCurrency: Currency;
  hotelNightly: number;
  hotelNights: number;
  hotelCurrency: Currency;
  car: number;
  carCurrency: Currency;
  foodPerDay: number;
  foodDays: number;
  foodPeople: number;
  foodCurrency: Currency;
  insurance: number;
  insuranceCurrency: Currency;
}

export interface Activity {
  id: string;
  time: string;
  text: string;
}

export interface ItineraryDay {
  id: string;
  date: string;
  title: string;
  activities: Activity[];
}

export interface ChecklistItem {
  id: string;
  label: string;
  hint: string;
  phase: 'pre' | 'pos';
  done: boolean;
}

export interface WaitlistEntry {
  name: string;
  email: string;
  whatsapp: string;
  plan: 'pro' | 'founder' | 'store';
  item?: string;
  createdAt: string;
}

export interface AppState {
  searchMode: SearchMode;
  flight: FlightForm;
  hotel: HotelForm;
  car: CarForm;
  quotes: Quote[];
  budget: BudgetForm;
  days: ItineraryDay[];
  checklist: ChecklistItem[];
  tripTitle: string;
  waitlist: WaitlistEntry[];
}
