# Programa de Parceiros Influenciadores — Operador de Viagens

## Como funciona

Cada parceiro recebe um cupom próprio e um link oficial. O site lê `?ref=` e `?cupom=` tanto antes do hash (`?ref=...&cupom=...#planos`) quanto depois (`#planos?ref=...&cupom=...`), sem diferenciar maiúsculas de minúsculas. Só códigos cadastrados em `src/config/affiliates.ts` são aceitos; valores desconhecidos ou com caracteres estranhos são ignorados.

A indicação validada fica salva no navegador (`localStorage` e `sessionStorage`) e acompanha o visitante entre as abas (`#planos`, `#loja` etc.). Um selo discreto mostra o cupom ativo, com a opção **Remover**. O cupom e a indicação entram automaticamente nas mensagens de acesso antecipado, WhatsApp e Concierge.

Para incluir um novo parceiro, basta adicionar um item em `src/config/affiliates.ts`. A interface não precisa ser alterada.

## Benefício para o cliente (cupom de 10%)

| Item | Sem cupom | Com cupom |
| --- | --- | --- |
| Pro Anual | R$ 239,00 | **R$ 215,10** (10% off) |
| Founder (100 primeiros no Pro Anual à vista) | R$ 239,00 | **R$ 215,10** (10% off na anuidade) |
| Loja (#loja) — Tech Pouch | R$ 59,90 | R$ 53,91 |
| Loja (#loja) — Kit organizador 6 peças | R$ 69,90 | R$ 62,91 |
| Loja (#loja) — Kit necessaire 3 peças | R$ 64,90 | R$ 58,41 |
| Loja (#loja) — Porta-passaporte PU | R$ 89,90 | R$ 80,91 |
| Apple AirTag (1 unidade) | R$ 299,00 | R$ 299,00 (cupom de 10% não se aplica) |
| Apple AirTag (kit com 4) | R$ 999,00 | R$ 999,00 (cupom de 10% não se aplica) |

O **50% OFF no Apple AirTag** (1 unidade por **R$ 149,50** ou kit com 4 por **R$ 499,50**) é exclusivo dos **100 primeiros Founder**, isto é, dos 100 primeiros que fecharem o Pro Anual à vista de R$ 239,00 nessa condição. O AirTag é comprado à parte na Loja.

## Remuneração do parceiro

- Percentual padrão definido pelo Lucas: **20%** sobre a venda atribuída ao cupom.
- A remuneração é validada depois do prazo de arrependimento de 7 dias do CDC.
- O pagamento acontece no fechamento mensal.
- Base de cálculo: no **Pro Anual** e no **Founder**, a remuneração incide sobre a margem da assinatura. O Apple AirTag segue a regra comercial própria da Loja e o 50% OFF Founder; o percentual de parceiro sobre o AirTag, se houver, deve ser confirmado pelo Lucas antes do primeiro fechamento.

## Piloto #1 — @vanessaabdao

- Cupom: `VANESSA`
- Indicação: `ref=vanessaabdao`
- Instagram: https://www.instagram.com/vanessaabdao
- Link oficial: https://lucasabdao.github.io/operador-de-viagens/#planos?ref=vanessaabdao&cupom=VANESSA

## Cartão QR Code (encarte)

- Cupom: `VIAJANTE`
- Link: https://lucasabdao.github.io/operador-de-viagens/?utm_source=embalagem&cupom=VIAJANTE#planos
