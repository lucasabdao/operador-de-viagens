import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  onClose: () => void;
  onGoPlans: () => void;
}

const SCENARIOS: { id: string; label: string; rights: string[] }[] = [
  {
    id: 'delay-2-4',
    label: 'Atraso de 2h a 4h',
    rights: [
      'Alimentação adequada (voucher, crédito ou refeição), conforme a Resolução ANAC 400.',
      'Comunicação para avisar família ou compromissos.',
    ],
  },
  {
    id: 'delay-4',
    label: 'Atraso acima de 4h',
    rights: [
      'Alimentação e, se houver pernoite, hospedagem com transporte.',
      'Escolha entre reacomodação, reembolso integral ou outro meio de transporte.',
      'Possível indenização judicial, conforme o impacto sofrido.',
    ],
  },
  {
    id: 'cancel',
    label: 'Voo cancelado / Overbooking',
    rights: [
      'Reacomodação imediata, reembolso integral ou remarcação.',
      'Assistência material conforme o tempo de espera.',
      'Avaliação de indenização por danos morais e materiais.',
    ],
  },
  {
    id: 'baggage',
    label: 'Bagagem extraviada / atrasada',
    rights: [
      'Registro imediato do RIB (Registro de Irregularidade de Bagagem) no aeroporto.',
      'Ressarcimento de despesas emergenciais.',
      'Prazo legal para devolução e avaliação de indenização.',
    ],
  },
];

export default function AnacCalculatorModal({ open, onClose, onGoPlans }: Props) {
  const [scenario, setScenario] = useState(SCENARIOS[0].id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  const current = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[0];

  return createPortal(
    <div className="anac-backdrop" data-testid="anac-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="anac-sheet" role="dialog" aria-modal="true" aria-labelledby="anac-title" data-testid="anac-modal">
        <div className="anac-head">
          <div>
            <small>Resolução ANAC 400</small>
            <h2 id="anac-title">Direitos do voo</h2>
          </div>
          <button type="button" className="anac-close" aria-label="Fechar" data-testid="anac-close" onClick={onClose}>×</button>
        </div>

        <div className="anac-pills" role="radiogroup" aria-label="O que aconteceu com o voo">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={scenario === s.id}
              className={scenario === s.id ? 'active' : ''}
              data-testid={'anac-scenario-' + s.id}
              onClick={() => setScenario(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <ul className="anac-rights" data-testid="anac-rights" aria-live="polite">
          {current.rights.map((r) => <li key={r}>{r}</li>)}
        </ul>

        <div className="anac-cta">
          <p>Membros do Operador de Viagens têm atendimento direto com advogado parceiro dedicado — sem custo inicial.</p>
          <button
            type="button"
            className="btn-tesla btn-tesla-solid anac-cta-btn"
            data-testid="anac-founder-cta"
            onClick={() => { onClose(); onGoPlans(); }}
          >
            Garantir Lote Fundador (R$ 239/ano)
          </button>
          <small>Informativo geral com base na Resolução ANAC 400. O Operador de Viagens não é escritório de advocacia; a análise jurídica é feita diretamente pelo advogado parceiro.</small>
        </div>
      </div>
    </div>,
    document.body,
  );
}
