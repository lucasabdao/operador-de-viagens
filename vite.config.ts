import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const GITHUB_PAGES_BASE = '/operador-de-viagens/'
const GITHUB_PAGES_SITE_URL = 'https://lucasabdao.github.io/operador-de-viagens/'
const CUSTOM_DOMAIN_SITE_URL = 'https://operadordeviagens.com.br/'

function normalizeBasePath(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '/') return '/'
  const withLead = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return withLead.endsWith('/') ? withLead : `${withLead}/`
}

/** GitHub Pages keeps `/operador-de-viagens/`. Cloudflare Pages (`CF_PAGES=1`) or `VITE_BASE_PATH=/` serve from `/`. */
export function resolveBasePath(env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.VITE_BASE_PATH
  if (explicit != null && explicit.trim() !== '') return normalizeBasePath(explicit)
  if (env.CF_PAGES) return '/'
  return GITHUB_PAGES_BASE
}

export function resolveSiteUrl(base: string, env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.VITE_PUBLIC_SITE_URL?.trim()
  if (explicit) return explicit.endsWith('/') ? explicit : `${explicit}/`
  return base === '/' ? CUSTOM_DOMAIN_SITE_URL : GITHUB_PAGES_SITE_URL
}

function siteMetaPlugin(siteUrl: string): Plugin {
  return {
    name: 'odv-site-meta',
    transformIndexHtml(html) {
      return html.replaceAll('%SITE_URL%', siteUrl)
    },
  }
}

export default defineConfig(() => {
  const base = resolveBasePath()
  const siteUrl = resolveSiteUrl(base)
  return {
    base,
    plugins: [react(), siteMetaPlugin(siteUrl)],
  }
})
