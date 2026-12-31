import { Icon, type IconName } from './icons';

export type ToolTab = 'buscar' | 'comparar' | 'orcamento' | 'roteiro' | 'premium';

const TOOLS: { id: ToolTab; label: string; icon: IconName }[] = [
  { id: 'buscar', label: 'Buscar', icon: 'search' },
  { id: 'comparar', label: 'Comparar', icon: 'scale' },
  { id: 'orcamento', label: 'Orçamento', icon: 'wallet' },
  { id: 'roteiro', label: 'Roteiro', icon: 'calendar' },
  { id: 'premium', label: 'Premium', icon: 'sparkles' },
];

export default function ToolNav({ tab, onGo }: { tab: ToolTab; onGo: (t: ToolTab) => void }) {
  return (
    <div className="segmented tool-nav" role="tablist" aria-label="Ferramentas da viagem" data-testid="tool-nav">
      {TOOLS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={tab === t.id}
          className={tab === t.id ? 'active' : ''}
          onClick={() => onGo(t.id)}
          data-testid={'tool-' + t.id}
        >
          <Icon name={t.icon} size={16} /> {t.label}
        </button>
      ))}
    </div>
  );
}
