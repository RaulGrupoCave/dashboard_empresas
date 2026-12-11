import { Buffer } from 'node:buffer'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import netlify from '@netlify/vite-plugin'

/**
 * Solo en desarrollo (`pnpm dev`): atiende /api/* ejecutando la misma función
 * que Netlify usa en producción (netlify/functions/api.mts).
 * Se hace así porque el emulador de Functions de Netlify necesita crear enlaces
 * simbólicos, y Windows los bloquea si no está activo el "Modo de desarrollador".
 */
function apiLocal(): Plugin {
  return {
    name: 'api-local',
    apply: 'serve',
    config(_, { mode }) {
      // Pasa a la función las claves del archivo .env (en Netlify vienen del panel).
      const env = loadEnv(mode, process.cwd(), '')
      for (const k of ['AUTH_SECRET', 'ADMIN_PASSWORD', 'EMPRESA1_PASSWORD', 'EMPRESA2_PASSWORD'])
        if (env[k] && !process.env[k]) process.env[k] = env[k]
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        try {
          // Si se edita este archivo con el servidor encendido, el emulador pierde su contexto.
          if (!process.env.NETLIFY_BLOBS_CONTEXT) throw new Error('Almacenamiento local no disponible: detenga y vuelva a ejecutar `pnpm dev`.')
          const mod = await server.ssrLoadModule('/netlify/functions/api.mts')
          const partes: Buffer[] = []
          for await (const c of req) partes.push(c as Buffer)
          const cuerpo = Buffer.concat(partes)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v)
          const conCuerpo = req.method !== 'GET' && req.method !== 'HEAD' && cuerpo.length > 0
          const r: Response = await mod.default(
            new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: conCuerpo ? cuerpo : undefined }),
          )
          res.statusCode = r.status
          r.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await r.arrayBuffer()))
        } catch (e) {
          console.error('[api-local]', e)
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end('{"error":"ERROR DEL SERVIDOR LOCAL"}')
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    apiLocal(),
    // Emula en local lo que usa el proyecto de Netlify: Blobs (los datos),
    // las variables del archivo .env y los encabezados de netlify.toml.
    netlify({
      functions: { enabled: false },
      edgeFunctions: { enabled: false },
      images: { enabled: false },
      database: { enabled: false },
      aiGateway: { enabled: false },
      geolocation: { enabled: false },
    }),
  ],
})
