import Fuse from 'fuse.js';
import WORLD from './airports-world.json';

export interface Airport {
  iata: string;
  city: string;
  name: string;
  country: string; // ISO2
  countryName: string;
}

// Base offline de aeroportos (códigos IATA reais).
export const AIRPORTS: Airport[] = [
  // Brasil
  { iata: 'GRU', city: 'São Paulo', name: 'Guarulhos – Gov. André Franco Montoro', country: 'BR', countryName: 'Brasil' },
  { iata: 'CGH', city: 'São Paulo', name: 'Congonhas', country: 'BR', countryName: 'Brasil' },
  { iata: 'VCP', city: 'Campinas', name: 'Viracopos', country: 'BR', countryName: 'Brasil' },
  { iata: 'GIG', city: 'Rio de Janeiro', name: 'Galeão – Tom Jobim', country: 'BR', countryName: 'Brasil' },
  { iata: 'SDU', city: 'Rio de Janeiro', name: 'Santos Dumont', country: 'BR', countryName: 'Brasil' },
  { iata: 'CNF', city: 'Belo Horizonte', name: 'Confins – Tancredo Neves', country: 'BR', countryName: 'Brasil' },
  { iata: 'PLU', city: 'Belo Horizonte', name: 'Pampulha', country: 'BR', countryName: 'Brasil' },
  { iata: 'BSB', city: 'Brasília', name: 'Pres. Juscelino Kubitschek', country: 'BR', countryName: 'Brasil' },
  { iata: 'REC', city: 'Recife', name: 'Guararapes – Gilberto Freyre', country: 'BR', countryName: 'Brasil' },
  { iata: 'SSA', city: 'Salvador', name: 'Dep. Luís Eduardo Magalhães', country: 'BR', countryName: 'Brasil' },
  { iata: 'POA', city: 'Porto Alegre', name: 'Salgado Filho', country: 'BR', countryName: 'Brasil' },
  { iata: 'FLN', city: 'Florianópolis', name: 'Hercílio Luz', country: 'BR', countryName: 'Brasil' },
  { iata: 'CWB', city: 'Curitiba', name: 'Afonso Pena', country: 'BR', countryName: 'Brasil' },
  { iata: 'FOR', city: 'Fortaleza', name: 'Pinto Martins', country: 'BR', countryName: 'Brasil' },
  { iata: 'BEL', city: 'Belém', name: 'Val de Cans', country: 'BR', countryName: 'Brasil' },
  { iata: 'MAO', city: 'Manaus', name: 'Eduardo Gomes', country: 'BR', countryName: 'Brasil' },
  { iata: 'NAT', city: 'Natal', name: 'São Gonçalo do Amarante', country: 'BR', countryName: 'Brasil' },
  { iata: 'MCZ', city: 'Maceió', name: 'Zumbi dos Palmares', country: 'BR', countryName: 'Brasil' },
  { iata: 'VIX', city: 'Vitória', name: 'Eurico de Aguiar Salles', country: 'BR', countryName: 'Brasil' },
  { iata: 'GYN', city: 'Goiânia', name: 'Santa Genoveva', country: 'BR', countryName: 'Brasil' },
  { iata: 'CGB', city: 'Cuiabá', name: 'Marechal Rondon', country: 'BR', countryName: 'Brasil' },
  { iata: 'CGR', city: 'Campo Grande', name: 'Campo Grande', country: 'BR', countryName: 'Brasil' },
  { iata: 'SLZ', city: 'São Luís', name: 'Marechal Cunha Machado', country: 'BR', countryName: 'Brasil' },
  { iata: 'THE', city: 'Teresina', name: 'Senador Petrônio Portella', country: 'BR', countryName: 'Brasil' },
  { iata: 'AJU', city: 'Aracaju', name: 'Santa Maria', country: 'BR', countryName: 'Brasil' },
  { iata: 'JPA', city: 'João Pessoa', name: 'Pres. Castro Pinto', country: 'BR', countryName: 'Brasil' },
  { iata: 'IGU', city: 'Foz do Iguaçu', name: 'Cataratas', country: 'BR', countryName: 'Brasil' },
  { iata: 'NVT', city: 'Navegantes', name: 'Ministro Victor Konder', country: 'BR', countryName: 'Brasil' },
  { iata: 'JOI', city: 'Joinville', name: 'Lauro Carneiro de Loyola', country: 'BR', countryName: 'Brasil' },
  { iata: 'LDB', city: 'Londrina', name: 'Gov. José Richa', country: 'BR', countryName: 'Brasil' },
  { iata: 'MGF', city: 'Maringá', name: 'Silvio Name Júnior', country: 'BR', countryName: 'Brasil' },
  { iata: 'RAO', city: 'Ribeirão Preto', name: 'Leite Lopes', country: 'BR', countryName: 'Brasil' },
  { iata: 'SJP', city: 'São José do Rio Preto', name: 'Prof. Eribelto Manoel Reino', country: 'BR', countryName: 'Brasil' },
  { iata: 'UDI', city: 'Uberlândia', name: 'Ten. Cel. Aviador César Bombonato', country: 'BR', countryName: 'Brasil' },
  { iata: 'IOS', city: 'Ilhéus', name: 'Jorge Amado', country: 'BR', countryName: 'Brasil' },
  { iata: 'BPS', city: 'Porto Seguro', name: 'Porto Seguro', country: 'BR', countryName: 'Brasil' },
  { iata: 'PMW', city: 'Palmas', name: 'Brigadeiro Lysias Rodrigues', country: 'BR', countryName: 'Brasil' },
  { iata: 'PVH', city: 'Porto Velho', name: 'Gov. Jorge Teixeira', country: 'BR', countryName: 'Brasil' },
  { iata: 'RBR', city: 'Rio Branco', name: 'Plácido de Castro', country: 'BR', countryName: 'Brasil' },
  { iata: 'BVB', city: 'Boa Vista', name: 'Atlas Brasil Cantanhede', country: 'BR', countryName: 'Brasil' },
  { iata: 'MCP', city: 'Macapá', name: 'Alberto Alcolumbre', country: 'BR', countryName: 'Brasil' },
  { iata: 'STM', city: 'Santarém', name: 'Maestro Wilson Fonseca', country: 'BR', countryName: 'Brasil' },
  { iata: 'JDO', city: 'Juazeiro do Norte', name: 'Orlando Bezerra de Menezes', country: 'BR', countryName: 'Brasil' },
  { iata: 'PNZ', city: 'Petrolina', name: 'Senador Nilo Coelho', country: 'BR', countryName: 'Brasil' },
  { iata: 'CXJ', city: 'Caxias do Sul', name: 'Hugo Cantergiani', country: 'BR', countryName: 'Brasil' },
  { iata: 'XAP', city: 'Chapecó', name: 'Serafin Enoss Bertaso', country: 'BR', countryName: 'Brasil' },
  { iata: 'PPB', city: 'Presidente Prudente', name: 'Presidente Prudente', country: 'BR', countryName: 'Brasil' },
  { iata: 'IMP', city: 'Imperatriz', name: 'Prefeito Renato Moreira', country: 'BR', countryName: 'Brasil' },
  { iata: 'FEN', city: 'Fernando de Noronha', name: 'Fernando de Noronha', country: 'BR', countryName: 'Brasil' },
  { iata: 'JJD', city: 'Jericoacoara', name: 'Comandante Ariston Pessoa', country: 'BR', countryName: 'Brasil' },
  // Estados Unidos
  { iata: 'BOS', city: 'Boston', name: 'Logan', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'JFK', city: 'Nova York', name: 'John F. Kennedy', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'EWR', city: 'Nova York / Newark', name: 'Newark Liberty', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'LGA', city: 'Nova York', name: 'LaGuardia', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'MIA', city: 'Miami', name: 'Miami International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'FLL', city: 'Fort Lauderdale', name: 'Fort Lauderdale-Hollywood', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'MCO', city: 'Orlando', name: 'Orlando International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'SFB', city: 'Orlando', name: 'Orlando Sanford', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'TPA', city: 'Tampa', name: 'Tampa International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'ATL', city: 'Atlanta', name: 'Hartsfield-Jackson', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'ORD', city: "Chicago", name: "O'Hare", country: 'US', countryName: 'Estados Unidos' },
  { iata: 'MDW', city: 'Chicago', name: 'Midway', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'LAX', city: 'Los Angeles', name: 'Los Angeles International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'SFO', city: 'São Francisco', name: 'San Francisco International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'DFW', city: 'Dallas', name: 'Dallas/Fort Worth', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'IAH', city: 'Houston', name: 'George Bush Intercontinental', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'HOU', city: 'Houston', name: 'William P. Hobby', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'IAD', city: 'Washington', name: 'Dulles', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'DCA', city: 'Washington', name: 'Reagan National', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'BWI', city: 'Baltimore', name: 'Baltimore/Washington', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'CLT', city: 'Charlotte', name: 'Charlotte Douglas', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'LAS', city: 'Las Vegas', name: 'Harry Reid', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'SEA', city: 'Seattle', name: 'Seattle-Tacoma', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'PHL', city: 'Filadélfia', name: 'Philadelphia International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'DTW', city: 'Detroit', name: 'Detroit Metropolitan', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'MSP', city: 'Minneapolis', name: 'Minneapolis-St. Paul', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'DEN', city: 'Denver', name: 'Denver International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'PHX', city: 'Phoenix', name: 'Sky Harbor', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'SAN', city: 'San Diego', name: 'San Diego International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'AUS', city: 'Austin', name: 'Austin-Bergstrom', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'BNA', city: 'Nashville', name: 'Nashville International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'SLC', city: 'Salt Lake City', name: 'Salt Lake City International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'RSW', city: 'Fort Myers', name: 'Southwest Florida', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'PBI', city: 'West Palm Beach', name: 'Palm Beach International', country: 'US', countryName: 'Estados Unidos' },
  { iata: 'HNL', city: 'Honolulu', name: 'Daniel K. Inouye', country: 'US', countryName: 'Estados Unidos' },
  // Canadá
  { iata: 'YYZ', city: 'Toronto', name: 'Pearson', country: 'CA', countryName: 'Canadá' },
  { iata: 'YUL', city: 'Montreal', name: 'Pierre Elliott Trudeau', country: 'CA', countryName: 'Canadá' },
  { iata: 'YVR', city: 'Vancouver', name: 'Vancouver International', country: 'CA', countryName: 'Canadá' },
  { iata: 'YYC', city: 'Calgary', name: 'Calgary International', country: 'CA', countryName: 'Canadá' },
  // Europa
  { iata: 'LIS', city: 'Lisboa', name: 'Humberto Delgado', country: 'PT', countryName: 'Portugal' },
  { iata: 'OPO', city: 'Porto', name: 'Francisco Sá Carneiro', country: 'PT', countryName: 'Portugal' },
  { iata: 'FAO', city: 'Faro', name: 'Faro', country: 'PT', countryName: 'Portugal' },
  { iata: 'FNC', city: 'Funchal (Madeira)', name: 'Cristiano Ronaldo', country: 'PT', countryName: 'Portugal' },
  { iata: 'MAD', city: 'Madri', name: 'Adolfo Suárez Barajas', country: 'ES', countryName: 'Espanha' },
  { iata: 'BCN', city: 'Barcelona', name: 'El Prat', country: 'ES', countryName: 'Espanha' },
  { iata: 'AGP', city: 'Málaga', name: 'Málaga-Costa del Sol', country: 'ES', countryName: 'Espanha' },
  { iata: 'CDG', city: 'Paris', name: 'Charles de Gaulle', country: 'FR', countryName: 'França' },
  { iata: 'ORY', city: 'Paris', name: 'Orly', country: 'FR', countryName: 'França' },
  { iata: 'LHR', city: 'Londres', name: 'Heathrow', country: 'GB', countryName: 'Reino Unido' },
  { iata: 'LGW', city: 'Londres', name: 'Gatwick', country: 'GB', countryName: 'Reino Unido' },
  { iata: 'FCO', city: 'Roma', name: 'Fiumicino', country: 'IT', countryName: 'Itália' },
  { iata: 'MXP', city: 'Milão', name: 'Malpensa', country: 'IT', countryName: 'Itália' },
  { iata: 'LIN', city: 'Milão', name: 'Linate', country: 'IT', countryName: 'Itália' },
  { iata: 'VCE', city: 'Veneza', name: 'Marco Polo', country: 'IT', countryName: 'Itália' },
  { iata: 'AMS', city: 'Amsterdã', name: 'Schiphol', country: 'NL', countryName: 'Países Baixos' },
  { iata: 'FRA', city: 'Frankfurt', name: 'Frankfurt am Main', country: 'DE', countryName: 'Alemanha' },
  { iata: 'MUC', city: 'Munique', name: 'Franz Josef Strauss', country: 'DE', countryName: 'Alemanha' },
  { iata: 'ZRH', city: 'Zurique', name: 'Zurique', country: 'CH', countryName: 'Suíça' },
  { iata: 'GVA', city: 'Genebra', name: 'Genebra', country: 'CH', countryName: 'Suíça' },
  { iata: 'VIE', city: 'Viena', name: 'Viena', country: 'AT', countryName: 'Áustria' },
  { iata: 'BRU', city: 'Bruxelas', name: 'Bruxelas', country: 'BE', countryName: 'Bélgica' },
  { iata: 'DUB', city: 'Dublin', name: 'Dublin', country: 'IE', countryName: 'Irlanda' },
  { iata: 'CPH', city: 'Copenhague', name: 'Copenhague', country: 'DK', countryName: 'Dinamarca' },
  { iata: 'ATH', city: 'Atenas', name: 'Eleftherios Venizelos', country: 'GR', countryName: 'Grécia' },
  { iata: 'IST', city: 'Istambul', name: 'Istambul', country: 'TR', countryName: 'Turquia' },
  // América Latina e Caribe
  { iata: 'PTY', city: 'Cidade do Panamá', name: 'Tocumen', country: 'PA', countryName: 'Panamá' },
  { iata: 'BOG', city: 'Bogotá', name: 'El Dorado', country: 'CO', countryName: 'Colômbia' },
  { iata: 'MDE', city: 'Medellín', name: 'José María Córdova', country: 'CO', countryName: 'Colômbia' },
  { iata: 'SCL', city: 'Santiago', name: 'Arturo Merino Benítez', country: 'CL', countryName: 'Chile' },
  { iata: 'EZE', city: 'Buenos Aires', name: 'Ezeiza – Ministro Pistarini', country: 'AR', countryName: 'Argentina' },
  { iata: 'AEP', city: 'Buenos Aires', name: 'Aeroparque Jorge Newbery', country: 'AR', countryName: 'Argentina' },
  { iata: 'MVD', city: 'Montevidéu', name: 'Carrasco', country: 'UY', countryName: 'Uruguai' },
  { iata: 'ASU', city: 'Assunção', name: 'Silvio Pettirossi', country: 'PY', countryName: 'Paraguai' },
  { iata: 'LIM', city: 'Lima', name: 'Jorge Chávez', country: 'PE', countryName: 'Peru' },
  { iata: 'UIO', city: 'Quito', name: 'Mariscal Sucre', country: 'EC', countryName: 'Equador' },
  { iata: 'MEX', city: 'Cidade do México', name: 'Benito Juárez', country: 'MX', countryName: 'México' },
  { iata: 'CUN', city: 'Cancún', name: 'Cancún', country: 'MX', countryName: 'México' },
  { iata: 'SJO', city: 'San José', name: 'Juan Santamaría', country: 'CR', countryName: 'Costa Rica' },
  { iata: 'PUJ', city: 'Punta Cana', name: 'Punta Cana', country: 'DO', countryName: 'República Dominicana' },
  { iata: 'SDQ', city: 'Santo Domingo', name: 'Las Américas', country: 'DO', countryName: 'República Dominicana' },
  { iata: 'AUA', city: 'Oranjestad', name: 'Queen Beatrix', country: 'AW', countryName: 'Aruba' },
  { iata: 'CUR', city: 'Willemstad', name: 'Hato', country: 'CW', countryName: 'Curaçao' },
  // Oriente Médio, África e Ásia
  { iata: 'DXB', city: 'Dubai', name: 'Dubai International', country: 'AE', countryName: 'Emirados Árabes' },
  { iata: 'AUH', city: 'Abu Dhabi', name: 'Zayed International', country: 'AE', countryName: 'Emirados Árabes' },
  { iata: 'DOH', city: 'Doha', name: 'Hamad International', country: 'QA', countryName: 'Catar' },
  { iata: 'JNB', city: 'Joanesburgo', name: 'O. R. Tambo', country: 'ZA', countryName: 'África do Sul' },
  { iata: 'CPT', city: 'Cidade do Cabo', name: 'Cidade do Cabo', country: 'ZA', countryName: 'África do Sul' },
  { iata: 'NRT', city: 'Tóquio', name: 'Narita', country: 'JP', countryName: 'Japão' },
  { iata: 'HND', city: 'Tóquio', name: 'Haneda', country: 'JP', countryName: 'Japão' },
];

type WorldRow = [string, string, string, string];

const COUNTRY_PT = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['pt-BR'], { type: 'region' }) : null;

function countryNamePT(code: string): string {
  try {
    return (COUNTRY_PT && COUNTRY_PT.of(code)) || code;
  } catch {
    return code;
  }
}

/** Aeroportos comerciais do mundo (OurAirports: large/medium com voos regulares), sem repetir os curados. */
const WORLD_AIRPORTS: Airport[] = (WORLD as WorldRow[]).map(([iata, city, name, country]) => ({
  iata,
  city,
  name: name || city,
  country,
  countryName: countryNamePT(country),
}));

const CURATED_COUNT = AIRPORTS.length;

/** Base completa: os curados em português primeiro, depois o restante do mundo. */
export const ALL_AIRPORTS: Airport[] = [...AIRPORTS, ...WORLD_AIRPORTS];

export const AIRPORT_BY_IATA: Record<string, Airport> = Object.fromEntries(ALL_AIRPORTS.map((a) => [a.iata, a]));

export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

interface IndexedAirport extends Airport {
  curated: boolean;
  nCity: string;
  nName: string;
  nCountry: string;
}

const INDEX: IndexedAirport[] = ALL_AIRPORTS.map((a, i) => ({
  ...a,
  curated: i < CURATED_COUNT,
  nCity: normalize(a.city),
  nName: normalize(a.name),
  nCountry: normalize(a.countryName),
}));

let fuse: Fuse<IndexedAirport> | null = null;
function getFuse(): Fuse<IndexedAirport> {
  if (!fuse) {
    fuse = new Fuse(INDEX, {
      includeScore: true,
      ignoreLocation: true,
      threshold: 0.34,
      minMatchCharLength: 2,
      keys: [
        { name: 'nCity', weight: 0.5 },
        { name: 'iata', weight: 0.25 },
        { name: 'nName', weight: 0.2 },
        { name: 'nCountry', weight: 0.05 },
      ],
    });
  }
  return fuse;
}

export function searchAirports(query: string, limit = 8): Airport[] {
  const q = normalize(query);
  if (!q) return [];
  const upper = q.toUpperCase();
  const scored = new Map<string, { a: IndexedAirport; score: number }>();
  const put = (a: IndexedAirport, score: number) => {
    const prev = scored.get(a.iata);
    if (!prev || score > prev.score) scored.set(a.iata, { a, score });
  };

  for (const a of INDEX) {
    let score = -1;
    if (a.iata === upper) score = 1000;
    else if (a.iata.startsWith(upper) && q.length <= 3) score = 900;
    else if (a.nCity === q) score = 800;
    else if (a.nCity.startsWith(q)) score = 700;
    else if (a.nCity.split(/[\s/(),-]+/).some((w) => w.startsWith(q))) score = 640;
    else if (a.nName.startsWith(q)) score = 600;
    else if (a.nCity.includes(q) || a.nName.includes(q)) score = 520;
    else if (a.nCountry.startsWith(q)) score = 300;
    if (score >= 0) put(a, score + (a.curated ? 40 : 0));
  }

  if (q.length >= 3) {
    for (const hit of getFuse().search(q, { limit: 40 })) {
      const a = hit.item;
      const fuzzy = 480 - (hit.score ?? 1) * 300;
      put(a, fuzzy + (a.curated ? 40 : 0));
    }
  }

  return [...scored.values()]
    .sort((x, y) => y.score - x.score || Number(y.a.curated) - Number(x.a.curated) || x.a.city.localeCompare(y.a.city, 'pt-BR'))
    .slice(0, limit)
    .map(({ a }) => ({ iata: a.iata, city: a.city, name: a.name, country: a.country, countryName: a.countryName }));
}

export function airportLabel(iata: string): string {
  const a = AIRPORT_BY_IATA[iata];
  return a ? `${a.iata} · ${a.city}` : iata;
}
