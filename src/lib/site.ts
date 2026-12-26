const GITHUB_PAGES_FALLBACK = 'https://lucasabdao.github.io/operador-de-viagens/'
const CUSTOM_DOMAIN_FALLBACK = 'https://operadordeviagens.com.br/'

export function normalizeBaseUrl(base: string | undefined): string {
  const raw = (base || '/').trim() || '/'
  if (raw === '/') return '/'
  const lead = raw.startsWith('/') ? raw : `/${raw}`
  return lead.endsWith('/') ? lead : `${lead}/`
}

/** URL pública do app: origem atual + BASE_URL. Fora do navegador, usa o host do alvo de build. */
export function publicSiteBaseUrl(
  origin: string | undefined = typeof window !== 'undefined' ? window.location?.origin : undefined,
  base: string | undefined = import.meta.env.BASE_URL,
): string {
  const normalized = normalizeBaseUrl(base)
  if (origin) return origin.replace(/\/$/, '') + (normalized === '/' ? '/' : normalized)
  return normalized === '/' ? CUSTOM_DOMAIN_FALLBACK : GITHUB_PAGES_FALLBACK
}

/** Monta um link compartilhável a partir da origem atual (cupons, UTM, hash). */
export function publicAppUrl(path = ''): string {
  const root = publicSiteBaseUrl()
  if (!path) return root
  if (path.startsWith('#') || path.startsWith('?')) return root + path
  return root + path.replace(/^\//, '')
}
