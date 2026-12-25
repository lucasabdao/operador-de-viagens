# Operador de Viagens

App web independente (funciona direto no navegador, sem cadastro) para planejar viagens com **erro zero**: buscar voos, hotéis e carros em várias fontes, receber alertas automáticos, comparar cotações, simular o orçamento total e montar o roteiro dia a dia.

**Acesse:** https://lucasabdao.github.io/operador-de-viagens/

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
- **Planos**: página #planos com alternância mensal/anual, planos Gratuito e Pro, comparativo de recursos, bloco Metodologia Erro Zero, FAQ e botões de pagamento (Cartão / Apple Pay via Stripe, Cripto e Pay with 𝕏). Preços, links de checkout e contato do Concierge são configurados em src/config/payments.ts.
- **Design**: tema escuro padrão (Apple + Tesla) com modo claro, ícones SVG, navegação inferior flutuante no celular e datas salvas no passado atualizadas automaticamente.

Os dados ficam salvos somente no navegador. O app não exibe preços próprios: os valores aparecem nos sites de busca abertos pelos links.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local
npm run build    # gera dist/
npm run preview  # serve dist/ localmente
npm run lint     # oxlint
npm test         # testes de unidade + verificação no navegador (Playwright)
```

Stack: React + TypeScript + Vite. O `base` do Vite é `/operador-de-viagens/` para o GitHub Pages.

## Deploy

O conteúdo de `dist/` é publicado no branch `gh-pages`:

```bash
npm run build
cd dist && git init -b gh-pages && git add -A && git commit -m "Deploy" \
  && git push -f https://github.com/lucasabdao/operador-de-viagens.git gh-pages
```
