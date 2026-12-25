# Roadmap de Produto — Operador de Viagens

Guia prático para evoluir este MVP estático (GitHub Pages) para um produto SaaS com login, assinatura recorrente, loja física e busca ao vivo usando o **Cursor**.

---

## Estado Atual (v0 — MVP + Onda 2)
- **Live:** `https://lucasabdao.github.io/operador-de-viagens/`
- **Stack:** Vite + React + TypeScript com CSS próprio (design system Apple + Tesla, tema escuro padrão e modo claro), hospedado gratuitamente no GitHub Pages.
- **O que já entrega:**
  - Buscador multi-fonte (Voos, Hotéis, Carros) com 139 aeroportos e deep links preenchidos (incluindo `tfs` protobuf no Google Flights).
  - Motor automático de alertas **Erro Zero** (visto EUA mesmo em trânsito, eTA/visto Canadá, cartão de terceiros, bebês de colo, self-transfer).
  - Comparador de até 4 cotações + simulador de orçamento total do grupo e por pessoa (BRL/USD).
  - Roteiro dia a dia + checklist Erro Zero de 11 itens salvo em `localStorage`, exportação para WhatsApp e impressão/PDF.
  - **Página Planos (`#planos`) — Gratuito, Pro e Founder:**
    - **Gratuito** (R$ 0,00)
    - **Pro** — **R$ 29,90/mês** ou **R$ 239,00 à vista** no anual
    - **Founder** — os **100 primeiros** no **Pro Anual à vista de R$ 239,00** (preço de ancoragem: 12x o mensal = R$ 358,80; economia de R$ 119,80 / 33% OFF). Benefício exclusivo: **50% OFF** no Apple AirTag da Loja (1 unidade de R$ 299,00 por **R$ 149,50**; kit com 4 de R$ 999,00 por **R$ 499,50**). Só o desconto do kit já supera mais de 2x o valor da anuidade. O AirTag é comprado à parte, sem brinde embutido na anuidade.
  - **Posicionamento OAB-safe (`#planos`):** bloco **"Apoio em problemas com o voo"** no Pro Anual e no Founder, linha na tabela comparativa, item no FAQ e aviso legal no rodapé. O Operador ajuda a organizar provas e documentos conforme a Resolução ANAC 400; quando o cliente solicitar, disponibiliza o contato de um parceiro independente com atendimento sem custo inicial. Sem promessa de indenização e sem prestação de advocacia.
  - **Seção Loja (`#loja`)** em `src/config/store.ts`:
    1. **Tech Pouch organizador de cabos** — R$ 59,90
    2. **Kit organizador de mala (6 peças)** — R$ 69,90
    3. **Kit necessaire impermeável (3 peças)** — R$ 64,90
    4. **Porta-passaporte PU minimalista** — R$ 89,90
    5. **Apple AirTag (1 unidade)** — R$ 299,00 (Founder: **R$ 149,50**)
    6. **Apple AirTag (kit com 4 unidades)** — R$ 999,00 (Founder: **R$ 499,50**)
    Links configuráveis para **Loja Própria** e **Mercado Livre** (`https://`), com fallback limpo para lista de espera / Concierge enquanto vazios. O 50% OFF no AirTag vale só para os 100 primeiros Founder.
  - **Rastreamento de embalagem/cupom:** suporte a parâmetros UTM e cupom em `#planos` (ex.: `?utm_source=embalagem&cupom=VIAJANTE`).

---

## Gateways de Pagamento & Regra de Liquidação (Sem Escrow)

- **Não há escrow nem retenção intermediária: o pagamento vai direto para a conta do gateway conectado no momento da compra.**
- **Zero coleta de dados de cartão:** o app nunca coleta número de cartão, validade ou CVV; apenas redireciona via `safeCheckoutUrl` (`https://`) para checkout hospedado externo.
- **Gateways Brasil (Onda 2 — `src/config/payments.ts`):**
  - **Asaas:** parcelamento em 7–12x com taxa de **3,99% + R$ 0,49**, recebimento mês a mês com opção de antecipação.
  - **Mercado Pago:** link de pagamento em até **12x sem juros**, com recebimento **D0 / D14 / D30** conforme simulação no app.
  - **Stripe:** deixado fora / não conectado por enquanto (avaliado em etapa futura para expansão internacional).
  - **Cripto (USDC, BTC, ETH, SOL) e Pay with 𝕏 (X Money):** slots preparados em `src/config/payments.ts` para ativação posterior.
- **Travas obrigatórias no frontend:**
  - Botões de pagamento direto permanecem `disabled` enquanto os links estiverem vazios, exibindo *"Pagamento online ainda não está ativo"*.
  - Botão de *"Solicitar acesso antecipado"* claramente separado dos botões de pagamento desabilitados.
  - Aviso visível em `#planos`: *"Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout."*

---

## Checklist P0 de Auditoria Independente (Pré-Produção Backend)

Antes de ativar backend, login, banco de dados ou cobrança automatizada em produção, todo item **P0** abaixo precisa de **Pass** por auditor independente:

### A. Pagamentos, Webhooks e Segredos (Asaas / Mercado Pago / futuro Stripe)
- [ ] **A1 (P0) Assinatura do webhook:** validação de assinatura/token do gateway sobre o corpo bruto; assinatura inválida retorna `400`/`401`.
- [ ] **A2 (P0) Idempotência:** `event.id` persistido; reenvio do mesmo evento não duplica ativação, cobrança ou e-mail.
- [ ] **A3 (P0) Ordem dos eventos:** reconciliação de status consultando a assinatura/cobrança na API oficial do gateway.
- [ ] **A4 (P0) Fonte da verdade:** `profiles.plan` muda exclusivamente via webhook verificado no servidor — nunca por parâmetro de URL ou cliente.
- [ ] **A5 (P0) Dados de cartão:** zero número de cartão, CVV ou validade passando ou armazenados no Operador (checkout hospedado por redirecionamento).
- [ ] **A7 (P0) Segregação de chaves:** chaves `live` e `test` separadas; nenhum `sk_`, `whsec_` ou token de API no repositório, bundle ou navegador.

### B. Isolamento de Dados — Supabase RLS, Storage e LGPD
- [ ] **B1–B2 (P0) RLS ativo:** 100% das tabelas com dados de clientes em schema exposto têm RLS habilitado com políticas explícitas por `auth.uid()`.
- [ ] **B3 (P0) Teste negativo (IDOR):** usuário A não consegue ler, alterar ou apagar registros/arquivos do usuário B; usuário anônimo bloqueado.
- [ ] **B4 (P0) Views e funções:** nenhuma view ou função `security definer` contorna RLS indevidamente.
- [ ] **B5 (P0) `service_role`:** existe somente no servidor (ausente do git, bundle e variáveis `VITE_`).
- [ ] **B6 (P0) Storage privado:** buckets de bilhetes e comprovantes privados, acesso apenas por `createSignedUrl` de curta duração.
- [ ] **LGPD (P0):** base legal documentada, consentimento específico e destacado para compartilhamento com parceiro independente, canal gratuito para direitos do titular (art. 18) e política de retenção/descarte.

### C. Compliance OAB
- [ ] **C1–C2 (P0) Superfície pública:** título **"Apoio em problemas com o voo"**, zero uso de "Assessoria Jurídica", zero promessa de indenização/valores, zero prestação de advocacia pelo Operador, aviso legal presente em `#planos`.
- [ ] **C3–C4 (P0) Termos e contratos:** independência do parceiro explícita; ausência de repasse ou participação financeira ao Operador por caso.
- [ ] **C5–C6 (P0) Fluxo e revisão:** contato sempre iniciado pelo cliente (sem captação ativa) e revisão por advogado inscrito na OAB antes da assinatura de parceria.

### D. Antifraude e Consentimento
- [ ] **D5 (P0) Log de consentimento append-only:** registro imutável com titular, timestamp, IP, versão do termo e parceiro antes de qualquer envio de documentos.
- [ ] **D1–D4, D6 (P1):** conferência de titularidade do bilhete, detecção de duplicidade, limite de tipo/tamanho de upload, rate limiting e MFA para administradores.

---

## Fase 1 — Validação Real (Custo Zero)
1. Enviar o link atual para viajantes reais testarem uma viagem completa e a navegação entre `#planos` e `#loja`.
2. Validar interesse no lote Founder (100 primeiros no Pro Anual à vista de R$ 239,00, com 50% OFF exclusivo no Apple AirTag) e nos SKUs da Loja.
3. Ativar links de pagamento no **Asaas** e **Mercado Pago** assim que as contas estiverem liberadas.

---

## Fase 2 — Arquitetura de Produto (Backend + Nuvem)

| Camada | Stack Recomendada | Por quê |
| --- | --- | --- |
| **Frontend + API** | Vercel (Vite + Vercel Functions ou Next.js App Router) | Deploy automático, SSL e domínio próprio |
| **Auth + Banco** | **Supabase** (Auth + PostgreSQL + Row Level Security) | Login com Google/Magic Link, viagens e checklists na nuvem |
| **Pagamentos Brasil** | **Asaas** e **Mercado Pago** (checkout hospedado + webhooks) | Pix, boleto e parcelamento em até 12x sem juros com liquidação direta |
| **Domínio** | Domínio próprio (ex.: `operadordeviagens.com.br`) | Credibilidade de produto independente |

---

## Fase 3 — Dados Ao Vivo & Diferenciais do Plano Pro
1. **Câmbio BRL/USD ao vivo** com cache diário.
2. **Busca de voos ao vivo** via backend (Duffel API ou Amadeus Self-Service API).
3. **Monitoramento automático de preços (Cron)** com alertas por e-mail (Resend) e WhatsApp.
4. **Compartilhamento de viagem por link** somente leitura (`/v/:slug`).
