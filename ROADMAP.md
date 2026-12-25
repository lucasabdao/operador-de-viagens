# Roadmap de Produto — Operador de Viagens

Guia prático para evoluir este MVP estático (GitHub Pages) para um produto SaaS com login, assinatura recorrente e busca ao vivo usando o **Cursor**.

---

## Estado Atual (v0 — MVP de Validação)
- **Live:** `https://lucasabdao.github.io/operador-de-viagens/`
- **Stack:** Vite + React + TypeScript com CSS próprio (design system Apple + Tesla, tema escuro padrão e modo claro), hospedado gratuitamente no GitHub Pages.
- **O que já entrega:**
  - Buscador multi-fonte (Voos, Hotéis, Carros) com 139 aeroportos e deep links preenchidos (incluindo `tfs` protobuf no Google Flights).
  - Motor automático de alertas **Erro Zero** (visto EUA mesmo em trânsito, eTA/visto Canadá, cartão de terceiros, bebês de colo, self-transfer).
  - Comparador de até 4 cotações + simulador de orçamento total do grupo e por pessoa (BRL/USD).
  - Roteiro dia a dia + checklist Erro Zero de 11 itens salvo em `localStorage`, exportação para WhatsApp e impressão/PDF.
  - Página **Planos** (#planos) redesenhada: alternância mensal/anual, Gratuito x Pro, comparativo de recursos, FAQ e botões de pagamento (Cartão / Apple Pay, Cripto e Pay with 𝕏). Preços e links ficam em src/config/payments.ts; enquanto um link não estiver configurado, o botão abre o fluxo "Acesso antecipado / Concierge".

---

## Fase 1 — Validação Real (Custo Zero)
Antes de escrever backend ou pagar APIs:
1. Enviar o link atual para 3 a 5 viajantes reais testarem uma viagem de verdade.
2. Observar:
   - Quais abas mais usam (Buscador, Alertas, Comparador, Orçamento ou Roteiro)?
   - Onde travam no celular?
   - Pagariam mensalidade por **alertas automáticos de queda de preço** e **busca unificada ao vivo**?
3. Registrar os 3 ajustes mais pedidos e subir direto neste repositório.

---

## Fase 2 — Arquitetura de Produto (Abrir no Cursor)
Quando validar a demanda, migrar de site estático para web app com backend, login e banco de dados:

| Camada | Stack Recomendada | Por quê |
| --- | --- | --- |
| **Frontend + API** | Vercel (migrar para Next.js App Router ou manter Vite + Vercel Functions) | Deploy automático a cada push no GitHub, SSL e domínio próprio |
| **Auth + Banco** | **Supabase** (Auth + PostgreSQL + Row Level Security) | Login com Google/Magic Link, salva viagens, cotações, roteiros e checklists na nuvem |
| **Assinaturas** | **Stripe** (Checkout + Customer Portal + Webhooks) | Cobrança recorrente (BRL ou USD), cancelamento self-service e controle de acesso Pro |
| **Domínio** | Domínio próprio (ex.: `operadordeviagens.com` / `.com.br`) | Credibilidade de produto independente |

### Tabelas iniciais sugeridas no Supabase
- `profiles` (`id`, `email`, `plan`: `free` | `pro`, `stripe_customer_id`, `stripe_subscription_status`, `home_airport`, `default_currency`)
- `trips` (`id`, `user_id`, `title`, `origin`, `destination`, `depart_date`, `return_date`, `passengers_json`, `budget_target`, `currency`)
- `quotes` (`id`, `trip_id`, `provider`, `total_price`, `currency`, `stops`, `baggage_included`, `notes`)
- `itinerary_days` (`id`, `trip_id`, `day_number`, `date`, `activities_json`)
- `price_watches` (`id`, `user_id`, `origin`, `destination`, `depart_date`, `return_date`, `target_price`, `active`, `last_checked_at`, `last_lowest_price`)

---

## Fase 3 — Dados Ao Vivo & Diferenciais do Plano Pro
1. **Câmbio BRL/USD ao vivo:** substituir o placeholder editável por endpoint em cache diário (ex.: Frankfurter / AwesomeAPI / ExchangeRate-API).
2. **Busca de voos ao vivo dentro do app:**
   - **Duffel API** (mais moderna, transparente, excelente para busca real e até emissão futura) ou **Amadeus Self-Service API** (camada gratuita inicial para testes).
   - Sempre chamar a API pelo backend (nunca expor chaves no frontend) e aplicar cache curto por rota/data para controlar custo.
3. **Monitoramento automático de preços (Cron):**
   - Job agendado (Vercel Cron ou Supabase Edge Functions) verifica `price_watches` ativos 1–2x por dia.
   - Dispara alerta por e-mail (**Resend**) ou WhatsApp quando o preço baixar do alvo.
4. **Compartilhamento de viagem por link:**
   - Link somente leitura (`/v/:slug`) para enviar roteiro + resumo do voo para família ou quem vai buscar no aeroporto.

---

## Fase 4 — Modelo de Monetização
- **Plano Gratuito:** buscador multi-fonte com deep links, alertas Erro Zero, comparador de até 4 cotações, simulador de orçamento, roteiro e checklist salvos no aparelho, resumo WhatsApp e PDF.
- **Plano Pro (Assinatura Mensal/Anual)** — mesmo escopo exibido na página #planos:
  - Tudo do plano Gratuito.
  - Alertas automáticos de queda de preço (e-mail/WhatsApp).
  - Busca ao vivo dentro do app + câmbio automático.
  - Viagens e cotações ilimitadas salvas na nuvem.
  - Concierge de emissão com conferência Erro Zero.
  - Link compartilhável do roteiro e exportação avançada em PDF.
- **Formas de pagamento previstas:**
  - **Cartão / Apple Pay:** Stripe Payment Links (mensal e anual) — funcionam direto no site estático.
  - **Cripto (USDC, BTC, ETH, SOL):** link de checkout em cripto (ex.: Stripe stablecoins ou MoonPay Commerce).
  - **Pay with 𝕏 (X Money):** exige conta de empresa verificada e uma função serverless para criar a sessão e receber o webhook.
- **Onde configurar:** src/config/payments.ts — preços em BRL/USD (mensal/anual), links de cada forma de pagamento por ciclo e contato do Concierge (WhatsApp/e-mail). Links vazios levam ao fluxo de acesso antecipado.
- **Checklist mínimo Stripe (quando houver backend):**
  - Criar produto + preço mensal/anual no Stripe (Modo Teste primeiro).
  - Implementar /api/stripe/checkout, /api/stripe/portal e /api/stripe/webhook.
  - Atualizar profiles.plan exclusivamente via webhook verificado (checkout.session.completed, customer.subscription.updated, customer.subscription.deleted).

---

## Prompt Pronto para Começar no Cursor
Ao abrir este repositório no Cursor, você pode colar:

> "Leia o `ROADMAP.md` e a estrutura atual em `src/`. Vamos iniciar a Fase 2 mantendo toda a UI atual funcionando: configure Supabase Auth (Google + e-mail) e sincronize `trips`, `quotes` e `checklist` que hoje ficam em `localStorage`, com fallback seguro para usuários não logados. Crie um plano passo a passo antes de editar."
