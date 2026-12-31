# Operador de Viagens

App web independente (funciona direto no navegador, sem cadastro) para planejar viagens com **erro zero**: buscar voos, hotéis e carros em várias fontes, receber alertas automáticos, comparar cotações, simular o orçamento total, montar o roteiro dia a dia e explorar os essenciais de bordo da loja.

**Acesse:** https://operadordeviagens.com

## Funcionalidades

- **Buscador multi-fonte** com abas Voos, Hotéis e Aluguel de Carros.
  - Autocompletar inteligente de aeroportos (código IATA, cidade ou nome) com base offline de mais de 130 aeroportos.
  - Voos: ida e volta / só ida, origem, destino, datas, adultos, crianças (2–11), bebês de colo (<2), classe, moeda BRL/USD e opção "cartão em nome de terceiro".
  - Links que abrem buscas já preenchidas: Google Flights, Skyscanner, Kayak, Kiwi.com (com aviso de self-transfer), Google Hotels, Booking.com, Airbnb, Kayak Carros e Rentcars.
  - Botões de exemplo: CNF → BOS, GRU → LIS, BSB → MCO.
- **Alertas Erro Zero** automáticos: visto americano (inclusive em trânsito), Canadá (eTA/visto), cartão de terceiros (antifraude), bebês de colo e crianças/menores, conexões e self-transfer.
- **Comparador lado a lado** de 2 a 4 cotações, com selos "Mais Barato" e "Melhor Custo-Benefício".
- **Simulador de orçamento**: passagens, malas extras, hotel, carro, alimentação e seguro; conversão BRL/USD com câmbio editável; total do grupo, custo por pessoa e barra contra o orçamento alvo.
- **Roteiro dia a dia** editável e **Checklist Erro Zero** (pré e pós-emissão) com barra de progresso.
- **Copiar resumo para WhatsApp** e **Imprimir / Salvar PDF**.
- **Loja (`#loja`)**: Tech Pouch organizador de cabos (R$ 59,90), Kit organizador de mala 6 peças (R$ 69,90), Kit necessaire impermeável 3 peças (R$ 64,90), Porta-passaporte PU minimalista (R$ 89,90), Apple AirTag 1 unidade (R$ 299,00) e kit com 4 AirTags (R$ 999,00), com links configuráveis para Loja Própria e Mercado Livre em `src/config/store.ts`. O 50% OFF no AirTag (1 un. **R$ 149,50** · kit 4 un. **R$ 499,50**) é exclusivo dos **100 primeiros Founder**.
- **Planos (`#planos`)**:
  - **Gratuito** (R$ 0,00)
  - **Pro** — Mensal (**R$ 29,90/mês**) ou Anual (**R$ 239,00 à vista**)
  - **Founder** — os **100 primeiros** no **Pro Anual à vista de R$ 239,00** (ancoragem: ~~R$ 358,80~~ em 12 mensalidades, economia de R$ 119,80 / 33% OFF), com benefício exclusivo de 50% OFF no Apple AirTag da Loja (comprado à parte)
  - Posicionamento **OAB-safe** ("Apoio em problemas com o voo" no Pro Anual e no Founder: apoio informativo e organizacional, com organização de provas e documentos conforme a Resolução ANAC 400 e, quando o cliente solicitar, contato de parceiro independente com atendimento sem custo inicial, sem prestação de serviços jurídicos pelo Operador).
  - Suporte a parâmetros UTM e cupom em `#planos` (ex.: `?utm_source=embalagem&cupom=VIAJANTE`).
- **Passagens de luxo (`#luxo`)**: Primeira Classe e Executiva com até 70% de desconto em rotas internacionais (EUA, Europa, Oriente Médio e Ásia), com conferência Erro Zero e CTA para o operador. Contato oficial: `direto@operadordeviagens.com`.
- **Design**: tema escuro padrão (Apple + Tesla) com modo claro, ícones SVG, navegação inferior flutuante no celular e datas salvas no passado atualizadas automaticamente.
- **PWA instalável**: manifesto `Operador de Viagens`, ícones 192/512, service worker com casca offline. Resultados de voo e `/api/*` nunca entram no cache. No Chrome/Android use Instalar; no iPhone, Safari → Compartilhar → Adicionar à Tela de Início.

## Pagamentos, Gateways e Segurança

- **Gateways Brasil configurados em `src/config/payments.ts`:**
  - **Asaas:** taxa para parcelamento em 7–12x de **3,99% + R$ 0,49**, com recebimento mês a mês e opção de antecipação.
  - **Mercado Pago:** link de pagamento em até **12x sem juros**, com recebimento **D0 / D14 / D30** conforme simulação no app.
  - **Stripe:** mantido fora / não conectado por enquanto (será avaliado posteriormente).
- **Sem escrow / liquidação direta:** **não há escrow nem retenção intermediária: o pagamento vai direto para a conta do gateway conectado no momento da compra.**
- **Zero coleta de cartão:** nenhum dado de cartão (número, validade ou CVV) é coletado neste app — o pagamento ocorre exclusivamente via redirecionamento `https://` para checkout hospedado externo.
- **Trava de checkout inativo:** enquanto os links dos gateways estiverem vazios (`''`), os botões de pagamento online permanecem explicitamente desabilitados com o aviso *"Pagamento online ainda não está ativo"*, mantendo o botão *"Solicitar acesso antecipado"* separado. Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout.

Os dados de viagem ficam salvos somente no navegador. Preços de passagem só aparecem quando uma API real responde. Sem `SERPAPI_KEY`, `TRAVELPAYOUTS_TOKEN` ou `AMADEUS_CLIENT_ID`/`AMADEUS_CLIENT_SECRET` no Cloudflare Pages, a busca unificada mostra apenas os links preenchidos de Google Flights, Skyscanner, Kayak e Kiwi.com, sem preço inventado. O endpoint é `GET /api/flights` em `functions/api/flights.ts`.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local
npm run build    # gera dist/
npm run preview  # serve dist/ localmente
npm run lint     # oxlint
npm test         # testes de unidade + verificação no navegador (Playwright)
```

Stack: React + TypeScript + Vite. O `base` do Vite é `/` para `operadordeviagens.com`.

Busca unificada: no Cloudflare Pages, cadastre as variáveis `SERPAPI_KEY`, `TRAVELPAYOUTS_TOKEN` (e opcionalmente `TRAVELPAYOUTS_MARKER`) e `AMADEUS_CLIENT_ID` + `AMADEUS_CLIENT_SECRET` (`AMADEUS_ENV=test` ou `prod`). Fora do Pages Functions, o site usa os links locais dos quatro buscadores.

## Deploy

O conteúdo de `dist/` é publicado no branch `gh-pages`:

```bash
npm run build
cd dist && git init -b gh-pages && git add -A && git commit -m "Deploy" \
  && git push -f https://github.com/lucasabdao/operador-de-viagens.git gh-pages
```
