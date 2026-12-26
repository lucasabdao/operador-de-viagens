# Programa de Parceiros Influenciadores — Operador de Viagens

## Como funciona

Cada parceiro recebe um cupom próprio e um link oficial. O site lê `?ref=` e `?cupom=` tanto antes do hash (`?ref=...&cupom=...#planos`) quanto depois (`#planos?ref=...&cupom=...`), sem diferenciar maiúsculas de minúsculas. Só códigos cadastrados em `src/config/affiliates.ts` são aceitos; valores desconhecidos ou com caracteres estranhos são ignorados.

A indicação validada fica salva no navegador (`localStorage` e `sessionStorage`) e acompanha o visitante entre as abas (`#planos`, `#loja` etc.). Um selo discreto mostra o cupom ativo, com a opção **Remover**. O cupom e a indicação entram automaticamente nas mensagens de acesso antecipado, WhatsApp e Concierge.

Para incluir um novo parceiro, basta adicionar um item em `src/config/affiliates.ts`. A interface não precisa ser alterada.

## Benefício para o cliente (cupom de 10%)

| Item | Sem cupom | Com cupom |
| --- | --- | --- |
| Pro Anual | R$ 239,00 | **R$ 215,10** (10% off) |
| Loja (#loja) — Tech Pouch | R$ 59,90 | R$ 53,91 |
| Loja (#loja) — Kit organizador 6 peças | R$ 69,90 | R$ 62,91 |
| Loja (#loja) — Kit necessaire 3 peças | R$ 64,90 | R$ 58,41 |
| Loja (#loja) — Porta-passaporte PU | R$ 89,90 | R$ 80,91 |
| Lote Fundador (Pro Anual Fundador + Rastreador) | R$ 499,00/ano (até 12x de R$ 41,58) | **R$ 499,00 — sem desconto**, com **prioridade nas 10 vagas** |

O Lote Fundador inclui hardware (rastreador + porta-tag). Por isso o cupom não reduz esse preço: a margem do hardware é preservada, e o benefício do cupom nesse lote é a prioridade nas 10 vagas.

## Remuneração do parceiro

- Percentual padrão definido pelo Lucas: **20%** sobre a venda atribuída ao cupom.
- A remuneração é validada depois do prazo de arrependimento de 7 dias do CDC.
- O pagamento acontece no fechamento mensal.
- Base de cálculo: no **Pro Anual** (assinatura digital, sem brinde físico), a remuneração incide sobre a margem da assinatura. No **Lote Fundador**, o preço permanece integral (R$ 499) justamente para preservar a margem do hardware; a regra de margem do hardware vale para esse lote e não se confunde com a margem do Pro Anual puro. O percentual aplicado ao Lote Fundador, se houver, deve ser confirmado pelo Lucas antes do primeiro fechamento.

## Piloto #1 — @vanessaabdao

- Cupom: `VANESSA`
- Indicação: `ref=vanessaabdao`
- Instagram: https://www.instagram.com/vanessaabdao
- Link oficial (domínio próprio): https://operadordeviagens.com.br/#planos?ref=vanessaabdao&cupom=VANESSA
- Enquanto o DNS não apontar para o Cloudflare Pages, o mesmo caminho funciona em https://lucasabdao.github.io/operador-de-viagens/#planos?ref=vanessaabdao&cupom=VANESSA

## Cartão QR Code (encarte)

- Cupom: `VIAJANTE`
- Link (domínio próprio): https://operadordeviagens.com.br/?utm_source=embalagem&cupom=VIAJANTE#planos
- Enquanto o DNS não apontar para o Cloudflare Pages, o mesmo caminho funciona em https://lucasabdao.github.io/operador-de-viagens/?utm_source=embalagem&cupom=VIAJANTE#planos
