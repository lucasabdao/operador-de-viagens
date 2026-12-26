import { luxuryMailtoUrl, luxuryWhatsAppUrl } from '../config/payments';
import Reveal from './Reveal';

interface Props {
  onGoPlans: () => void;
  onGoLuxo: () => void;
  onGoAirTag: () => void;
}

const BASE = import.meta.env.BASE_URL;

export default function HomePanel({ onGoPlans, onGoLuxo, onGoAirTag }: Props) {
  const waUrl = luxuryWhatsAppUrl();
  const mailUrl = luxuryMailtoUrl();
  const luxoHref = waUrl ?? mailUrl ?? '#primeira-classe';

  return (
    <div className="showcase" data-testid="home-showcase">
      <section className="story story-hero" data-testid="home-hero-visual">
        <img src={BASE + 'images/hero-asa-nuvens.webp'} alt="Asa de avião acima das nuvens ao pôr do sol" width={2400} height={1604} fetchPriority="high" />
        <div className="story-scrim" />
        <div className="story-copy story-copy-top">
          <h1>Seu Operador de Viagens.</h1>
          <p>Monitoramento 24h, emissão inteligente e suporte real quando o voo muda.</p>
        </div>
        <div className="story-actions">
          <button type="button" className="btn-tesla btn-tesla-solid" onClick={onGoPlans} data-testid="hero-cta-planos">Assinar Founder</button>
          <button type="button" className="btn-tesla btn-tesla-glass" onClick={onGoLuxo} data-testid="hero-cta-luxo">Primeira Classe</button>
        </div>
      </section>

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
            <p>Orientação prática e encaminhamento para parceiro independente sem custo inicial.</p>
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
            </p>
            <p>50% OFF no Apple AirTag no anual à vista.</p>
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
    </div>
  );
}
