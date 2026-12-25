interface Props {
  onGoPlans: () => void;
  onGoSearch: () => void;
  onGoLuxo: () => void;
  onGoStore: () => void;
}

const BASE = import.meta.env.BASE_URL;

export default function HomePanel({ onGoPlans, onGoSearch, onGoLuxo, onGoStore }: Props) {
  return (
    <section className="showcase" data-testid="home-showcase">
      <article className="fold fold-hero" data-testid="home-hero-visual">
        <img
          src={BASE + 'images/hero-viagem-premium.webp'}
          alt="Janela de primeira classe ao pôr do sol, acima das nuvens"
          width={1280}
          height={720}
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
        <div className="fold-copy">
          <h1>Viaje com tudo conferido.</h1>
          <div className="fold-actions">
            <button type="button" className="btn btn-primary" onClick={onGoPlans} data-testid="hero-cta-planos">Explorar planos</button>
            <button type="button" className="btn btn-secondary fold-btn-ghost" onClick={onGoSearch} data-testid="hero-cta-buscar">Buscar voos</button>
          </div>
        </div>
      </article>

      <article className="fold" data-testid="home-fold-founder">
        <img
          src={BASE + 'images/porta-tag-operador.webp'}
          alt=""
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
        />
        <div className="fold-copy">
          <h2>Pro Founder.</h2>
          <p data-testid="landing-founder-anchor">
            <s>R$ 358,80</s> R$ 239/ano · 100 vagas.
          </p>
          <div className="fold-actions">
            <button type="button" className="btn btn-primary" onClick={onGoPlans} data-testid="home-cta-pro">Ver Pro</button>
          </div>
        </div>
      </article>

      <article className="fold" data-testid="home-fold-luxo">
        <img
          src={BASE + 'images/hero-viagem-premium.webp'}
          alt=""
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
        />
        <div className="fold-copy">
          <h2>Primeira Classe. Até 70% OFF.</h2>
          <p>Tarifas privadas em cabines premium.</p>
          <div className="fold-actions">
            <button type="button" className="btn btn-primary" onClick={onGoLuxo} data-testid="home-luxury-teaser">Cotar no WhatsApp</button>
          </div>
        </div>
      </article>

      <article className="fold" data-testid="home-fold-loja">
        <img
          src={BASE + 'images/founder-kit-mala-rastreador.webp'}
          alt=""
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
        />
        <div className="fold-copy">
          <h2>AirTag. 50% OFF no Founder.</h2>
          <div className="fold-actions">
            <button type="button" className="btn btn-primary" onClick={onGoStore} data-testid="home-cta-loja">Abrir Loja</button>
          </div>
        </div>
      </article>
    </section>
  );
}
