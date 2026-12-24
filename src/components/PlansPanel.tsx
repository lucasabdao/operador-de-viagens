import { useState } from 'react';
import type { AppState } from '../types';

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}

export default function PlansPanel({ state, setState }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const joined = state.waitlist.length > 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setMsg({ type: 'err', text: 'Informe seu nome.' }); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setMsg({ type: 'err', text: 'Informe um e-mail válido.' }); return; }
    setState((s) => ({ ...s, waitlist: [...s.waitlist, { name: name.trim(), email: email.trim(), whatsapp: whatsapp.trim(), plan: 'pro', createdAt: new Date().toISOString() }] }));
    setMsg({ type: 'ok', text: 'Pronto! Seu interesse foi registrado neste dispositivo (prévia).' });
    setName(''); setEmail(''); setWhatsapp('');
  }

  return (
    <section className="stack">
      <div className="hero">
        <span className="tag tag-sky">Prévia · Em breve</span>
        <h1>Planos & Assinatura</h1>
        <p>Hoje todas as ferramentas do site são gratuitas. O Plano Pro está em desenvolvimento.</p>
      </div>

      <div className="plans">
        <div className="plan">
          <h2>Plano Gratuito</h2>
          <div className="plan-price">R$ 0</div>
          <ul>
            <li>✅ Buscador multi-fonte (voos, hotéis e carros)</li>
            <li>✅ Alertas Erro Zero (vistos, cartão de terceiros, crianças, conexões)</li>
            <li>✅ Comparador de até 4 opções</li>
            <li>✅ Simulador de orçamento total</li>
            <li>✅ Roteiro dia a dia e checklist</li>
            <li>✅ Resumo para WhatsApp e PDF</li>
          </ul>
          <span className="tag tag-ok">Disponível agora</span>
        </div>
        <div className="plan plan-pro">
          <h2>Plano Pro <span className="tag tag-sky">Em breve</span></h2>
          <div className="plan-price">A definir</div>
          <ul>
            <li>🔔 Monitoramento automático de quedas de preço</li>
            <li>💬 Alertas no WhatsApp</li>
            <li>🧑‍💼 Concierge de emissão com conferência Erro Zero</li>
            <li>📁 Roteiros salvos na nuvem</li>
          </ul>
          <span className="tag tag-muted">Lista de espera aberta</span>
        </div>
      </div>

      <form className="card" onSubmit={submit}>
        <div className="card-title"><h2>Entrar na lista de espera do Pro</h2></div>
        <p className="notice">Modo prévia/demonstração: os dados ficam salvos apenas neste navegador (localStorage) e não são enviados a nenhum servidor. A cobrança por assinatura (ex.: Stripe) será conectada futuramente.</p>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="wn">Nome</label>
            <input id="wn" type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="we">E-mail</label>
            <input id="we" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="ww">WhatsApp (opcional)</label>
          <input id="ww" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} autoComplete="tel" />
        </div>
        {msg && <p className={msg.type === 'ok' ? 'text-ok' : 'error'}>{msg.text}</p>}
        <div className="btn-row">
          <button type="submit" className="btn btn-primary">Quero ser avisado</button>
          {joined && <button type="button" className="btn" onClick={() => { setState((s) => ({ ...s, waitlist: [] })); setMsg(null); }}>Apagar meus dados deste dispositivo</button>}
        </div>
        {joined && <p className="muted small">{state.waitlist.length} inscrição(ões) salva(s) neste navegador.</p>}
      </form>
    </section>
  );
}
