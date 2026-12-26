# Operador de Viagens

App web independente (funciona direto no navegador, sem cadastro) para planejar viagens com **erro zero**: buscar voos, hotéis e carros em várias fontes, receber alertas automáticos, comparar cotações, simular o orçamento total, montar o roteiro dia a dia e explorar os essenciais de bordo da loja.

**Acesse:** https://lucasabdao.github.io/operador-de-viagens/  
**Domínio próprio (Cloudflare Pages):** https://operadordeviagens.com.br/ e https://operadordeviagens.com/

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
- **Loja (`#loja`)**: curadoria minimalista com os 4 SKUs da Onda 1 (sem itens sujeitos à homologação ANATEL): Tech Pouch organizador de cabos (R$ 59,90), Kit organizador de mala 6 peças (R$ 69,90), Kit necessaire impermeável 3 peças (R$ 64,90) e Porta-passaporte PU minimalista (R$ 89,90), com links configuráveis para Loja Própria e Mercado Livre em `src/config/store.ts`.
- **Planos (`#planos`)**:
  - **Gratuito** (R$ 0,00)
  - **Pro** — Mensal (**R$ 29,90/mês**) ou Anual (**R$ 239,00 à vista**), sem brinde físico
  - **Pro Anual Fundador + Rastreador** — **R$ 499,00/ano** (**em até 12x de R$ 41,58 sem juros**), lote limitado a 10 vagas sob demanda, escolha entre Apple AirTag ou Moto Tag 2 (Android) + porta-tag personalizado da marca, frete pago pelo cliente, envio a partir do 8º dia corrido (após prazo legal de 7 dias do CDC), limite de 1 kit por CPF/assinatura.
  - Posicionamento **OAB-safe** ("Apoio em problemas com o voo" informativo e organizacional, com parceiro independente contratado diretamente pelo cliente, sem prestação de serviços jurídicos pelo Operador).
  - Suporte a parâmetros UTM e cupom em `#planos` (ex.: `?utm_source=embalagem&cupom=VIAJANTE`).
- **Design**: tema escuro padrão (Apple + Tesla) com modo claro, ícones SVG, navegação inferior flutuante no celular (6 abas) e datas salvas no passado atualizadas automaticamente.

## Pagamentos, Gateways e Segurança

- **Gateways Brasil configurados em `src/config/payments.ts`:**
  - **Asaas:** taxa para parcelamento em 7–12x de **3,99% + R$ 0,49**, com recebimento mês a mês e opção de antecipação.
  - **Mercado Pago:** link de pagamento em até **12x sem juros**, com recebimento **D0 / D14 / D30** conforme simulação no app.
  - **Stripe:** mantido fora / não conectado por enquanto (será avaliado posteriormente).
- **Sem escrow / liquidação direta:** **não há escrow nem retenção intermediária: o pagamento vai direto para a conta do gateway conectado no momento da compra.**
- **Zero coleta de cartão:** nenhum dado de cartão (número, validade ou CVV) é coletado neste app — o pagamento ocorre exclusivamente via redirecionamento `https://` para checkout hospedado externo.
- **Trava de checkout inativo:** enquanto os links dos gateways estiverem vazios (`''`), os botões de pagamento online permanecem explicitamente desabilitados com o aviso *"Pagamento online ainda não está ativo"*, mantendo o botão *"Solicitar acesso antecipado"* separado. Nenhuma cobrança ocorre sem confirmação explícita do valor no checkout.

Os dados de viagem ficam salvos somente no navegador. O app não exibe preços próprios de passagens: os valores aparecem nos sites de busca abertos pelos links.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local
npm run build    # gera dist/
npm run preview  # serve dist/ localmente
npm run lint     # oxlint
npm test         # testes de unidade + verificação no navegador (Playwright)
```

Stack: React + TypeScript + Vite. O `base` padrão do Vite é `/operador-de-viagens/` para o GitHub Pages. No Cloudflare Pages (`CF_PAGES=1` ou `VITE_BASE_PATH=/`) o build sai na raiz `/`.

## Deploy

GitHub Pages (compatível até a troca de DNS). O conteúdo de `dist/` é publicado no branch `gh-pages`:

```bash
npm run build
cd dist && git init -b gh-pages && git add -A && git commit -m "Deploy" \
  && git push -f https://github.com/lucasabdao/operador-de-viagens.git gh-pages
```

Cloudflare Pages (produção no domínio próprio): veja o guia em [`DEPLOY_CLOUDFLARE.md`](./DEPLOY_CLOUDFLARE.md).
