# Deploy no Cloudflare Pages

Guia curto para publicar o Operador de Viagens no Cloudflare Pages com os domínios `operadordeviagens.com.br` e `operadordeviagens.com`, sem quebrar o GitHub Pages (`/operador-de-viagens/`) até a troca de DNS.

## Build no Cloudflare Pages

No dashboard: **Workers & Pages → Create → Pages → Connect to Git** e escolha `lucasabdao/operador-de-viagens`.

| Campo | Valor |
| --- | --- |
| Framework preset | Vite (React) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` (raiz do repositório) |
| Variável de ambiente | `VITE_BASE_PATH` = `/` |

O Pages já injeta `CF_PAGES=1` no build. Com isso, ou com `VITE_BASE_PATH=/`, o Vite gera o site na raiz `/`. Sem essas variáveis, `npm run build` continua usando `/operador-de-viagens/` para o GitHub Pages.

Node: use a versão LTS atual do Pages (18+). O `package-lock.json` deve permanecer no repositório.

Pré-visualização local do alvo Cloudflare:

```bash
CF_PAGES=1 npm run build
npx vite preview --base /
```

## Domínios próprios

Os dois nomes (`operadordeviagens.com.br` e `operadordeviagens.com`) são apex. No Cloudflare Pages, domínio apex exige a zona no mesmo account, com nameservers apontando para o Cloudflare.

1. Adicione cada domínio em **Cloudflare DNS** (Add a site) e troque os nameservers no registrador (Registro.br para `.com.br`; o registrador do `.com`).
2. Espere a zona ficar **Active**.
3. No projeto Pages: **Custom domains → Set up a custom domain**.
4. Informe `operadordeviagens.com.br` e confirme. O Cloudflare cria o CNAME interno.
5. Repita para `operadordeviagens.com`.
6. Opcional: em **Rules → Redirect Rules**, redirecione `operadordeviagens.com/*` para `https://operadordeviagens.com.br/${1}` (HTTPS, 301), para um único endereço canônico.
7. Só então desligue ou deixe de divulgar o GitHub Pages. Até lá, o deploy antigo em `https://lucasabdao.github.io/operador-de-viagens/` continua válido.

Não crie o CNAME manualmente antes de associar o domínio no Pages: isso gera erro 522.

Canonical e Open Graph do build Cloudflare usam `https://operadordeviagens.com.br/`. Os links de cupom no app usam `window.location.origin` + `BASE_URL`, então passam a mostrar o domínio em que a pessoa abriu o site.

## Arquivos estáticos do Pages

- `public/_headers`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` e CSP que permite só a própria origem, estilos inline do React e imagens locais.
- `public/_redirects`: o app usa hash (`#planos`, `#loja`). Sem `404.html` na raiz, o Pages já devolve `index.html` nas rotas sem arquivo. A regra `/* /index.html 200` **não** entra no repositório: no Pages, `_redirects` vale mesmo quando o arquivo estático existe e quebraria JS, CSS e imagens.

## Conferência depois do deploy

- `https://operadordeviagens.com.br/` abre a home e as imagens em `/images/*.webp`.
- `https://operadordeviagens.com.br/#planos?cupom=VANESSA` aplica o cupom.
- O preview de WhatsApp / Instagram / X mostra `og-image.jpg` (1200×630).
- `https://lucasabdao.github.io/operador-de-viagens/` segue no ar com o build de base `/operador-de-viagens/`.
