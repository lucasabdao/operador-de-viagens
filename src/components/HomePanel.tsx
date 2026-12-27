import { useEffect, useState } from 'react';
import type { AppState } from '../types';
import { luxuryMailtoUrl, luxuryWhatsAppUrl } from '../config/payments';
import HeroSearch from './HeroSearch';
import Reveal from './Reveal';
import AnacCalculatorModal from './AnacCalculatorModal';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onGoPlans: () => void;
  onGoLuxo: () => void;
  onGoAirTag: () => void;
  onGoRoteiro: () => void;
}


const CALLOUT = {
  pt: {
    ask: 'Prefere falar por voz ou texto?',
    open: 'Abrir Robô Operador',
    tag: 'IA com voz · Ilimitado e grátis',
  },
  en: {
    ask: 'Prefer voice or text?',
    open: 'Open Robô Operador',
    tag: 'AI voice · Unlimited and free',
  },
} as const;

function RoboOperadorCallout() {
  const [lang, setLang] = useState<'pt' | 'en'>(() => {
    try {
      return localStorage.getItem('odv:robo:lang') === 'en' ? 'en' : 'pt';
    } catch {
      return 'pt';
    }
  });

  useEffect(() => {
    const onLang = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (next === 'en' || next === 'pt') setLang(next);
    };
    window.addEventListener('odv:robo-lang', onLang);
    return () => window.removeEventListener('odv:robo-lang', onLang);
  }, []);

  const copy = CALLOUT[lang];
  return (
    <section className="odv-robo-callout-wrap" data-testid="operador-chat-callout">
      <div className="odv-robo-callout">
        <p>{copy.ask}</p>
        <button
          type="button"
          className="odv-robo-callout-btn"
          onClick={() => window.dispatchEvent(new CustomEvent('odv:open-robo'))}
        >
          {copy.open}
        </button>
        <span>{copy.tag}</span>
      </div>
    </section>
  );
}

const BASE = import.meta.env.BASE_URL;

export default function HomePanel({ state, setState, onGoPlans, onGoLuxo, onGoAirTag, onGoRoteiro }: Props) {
  const waUrl = luxuryWhatsAppUrl();
  const mailUrl = luxuryMailtoUrl();
  const luxoHref = waUrl ?? mailUrl ?? '#primeira-classe';
  const [anacOpen, setAnacOpen] = useState(false);

  return (
    <div className="showcase" data-testid="home-showcase">
      <section className="story story-hero" data-testid="home-hero-visual">
        <div className="story-media">
          <img src={BASE + 'images/hero-asa-nuvens.webp'} alt="Asa de avião acima das nuvens ao pôr do sol" width={2400} height={1604} fetchPriority="high" />
          <div className="story-scrim" />
        </div>
        <div className="story-copy story-copy-top">
          <h1>Seu Operador de Viagens.</h1>
          <p>Assistente Buscador. Voos, hotéis e roteiro em um só lugar.</p>
        </div>

        <HeroSearch state={state} setState={setState} onGoRoteiro={onGoRoteiro} />
      </section>

      <RoboOperadorCallout />

      <section className="story" data-testid="home-fold-luxo">
        <img src={BASE + 'images/primeira-classe-cabine.webp'} alt="Cabine de primeira classe com poltronas de couro" width={2400} height={1800} loading="lazy" />
        <div className="story-scrim" />
        <div className="story-copy story-copy-top">
          <h2>Primeira Classe.</h2>
          <p>Até 70% OFF em emissões de luxo. Atendimento direto.</p>
        </div>
        <div className="story-actions">
          <a
            className="btn-tesla btn-tesla-solid"
            href={luxoHref}
            target={waUrl ? '_blank' : undefined}
            rel={waUrl ? 'noopener noreferrer' : undefined}
          >
            Falar no WhatsApp
          </a>
          <button type="button" className="btn-tesla btn-tesla-glass" onClick={onGoLuxo} data-testid="home-luxury-teaser">Ver detalhes</button>
        </div>
      </section>

      <section className="bento-section" data-testid="home-bento">
        <Reveal>
          <h2>Menos abas. Mais controle.</h2>
        </Reveal>
        <div className="bento-grid">
          <Reveal className="bento-card">
            <img src={BASE + 'images/alerta-ceu.webp'} alt="" width={2400} height={1594} loading="lazy" />
            <h3>Alerta antes da companhia</h3>
            <p>Atrasos, portões e conexões acompanhados em tempo real.</p>
          </Reveal>
          <Reveal className="bento-card">
            <img src={BASE + 'images/primeira-classe-servico.webp'} alt="" width={1600} height={2844} loading="lazy" />
            <h3>Apoio em problemas com o voo</h3>
            <p>Atendimento direto com advogado parceiro dedicado aos membros em casos de atraso, cancelamento ou bagagem.</p>
            <button type="button" className="bento-link" data-testid="home-anac-trigger" onClick={() => setAnacOpen(true)}>Simular direitos do voo</button>
          </Reveal>
          <Reveal className="bento-card">
            <img src={BASE + 'images/conversa-asa.webp'} alt="" width={2400} height={1600} loading="lazy" />
            <h3>Tudo na conversa</h3>
            <p>Pesquisa, comparação e organização sem abrir dez sites.</p>
          </Reveal>
        </div>
      </section>

      <section className="plans-showcase" data-testid="home-plans">
        <Reveal>
          <h2>Planos.</h2>
        </Reveal>
        <div className="plans-showcase-grid">
          <Reveal className="plan-tile plan-tile-founder">
            <span className="plan-kicker">100 primeiros</span>
            <h3>Founder</h3>
            <p className="plan-anchor" data-testid="landing-founder-anchor">
              <s>R$ 358,80</s>
              <strong>R$ 239/ano</strong>
              <span className="plan-installments">12x de R$ 19,92</span>
            </p>
            <p className="plan-value-line" data-testid="home-founder-value">Com 50% off no AirTag (economiza R$ 149,50), o 1º ano sai na prática por R$ 89,50. Lote Fundador limitado a 100 vagas · 7 dias de garantia.</p>
            <button type="button" className="btn-tesla btn-tesla-solid" onClick={onGoPlans} data-testid="home-cta-pro">Assinar Founder</button>
          </Reveal>
          <Reveal className="plan-tile">
            <span className="plan-kicker">Sem fidelidade</span>
            <h3>Mensal</h3>
            <p className="plan-anchor"><strong>R$ 29,90/mês</strong></p>
            <p>Cancele quando quiser.</p>
            <button type="button" className="btn-tesla btn-tesla-glass-dark" onClick={onGoPlans}>Ver planos</button>
          </Reveal>
        </div>
      </section>

      <section className="airtag-hero" data-testid="home-fold-loja">
        <Reveal>
          <img src={BASE + 'images/founder-kit-mala-rastreador.webp'} alt="Apple AirTag na etiqueta de uma mala" width={1280} height={720} loading="lazy" />
          <h2>Apple AirTag.</h2>
          <p>R$ 299 (1 un.) · R$ 999 (pack 4). 50% OFF exclusivo para os 100 primeiros no plano Founder.</p>
          <div className="story-actions story-actions-inline">
            <button type="button" className="btn-tesla btn-tesla-dark" onClick={onGoPlans}>Garantir com 50% OFF</button>
            <button type="button" className="btn-tesla btn-tesla-outline" onClick={onGoAirTag} data-testid="home-cta-loja">Ver na Loja</button>
          </div>
        </Reveal>
      </section>
      <AnacCalculatorModal open={anacOpen} onClose={() => setAnacOpen(false)} onGoPlans={onGoPlans} />
    </div>
  );
}
