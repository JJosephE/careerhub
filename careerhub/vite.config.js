import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Content-Security-Policy delivered as a <meta> tag in the production build.
 *
 * Why a meta tag: the CloudFront Free plan doesn't allow custom response
 * headers policies, and the managed SecurityHeadersPolicy has no CSP.
 * Limits of a meta CSP: browsers ignore `frame-ancestors`, `report-uri` and
 * `sandbox` there, so framing protection comes from the X-Frame-Options
 * header sent by CloudFront's managed policy.
 *
 * Production build only: the Vite dev server injects inline scripts (React
 * Fast Refresh) that this policy would block.
 *
 * If VITE_API_BASE_URL is set at build time, its origin is added to
 * `connect-src` so the app can call the API.
 */
function buildCsp(apiBaseUrl) {
  const connectSrc = ["'self'"]
  if (apiBaseUrl) connectSrc.push(new URL(apiBaseUrl).origin)

  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    `connect-src ${connectSrc.join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ')
}

function cspMetaPlugin(csp) {
  return {
    name: 'careerhub-csp-meta',
    apply: 'build',
    transformIndexHtml() {
      // head-prepend: the policy must appear before any script or stylesheet.
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    base: './',
    plugins: [react(), cspMetaPlugin(buildCsp(env.VITE_API_BASE_URL))],
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
    },
  }
})
