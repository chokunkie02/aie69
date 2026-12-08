import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'

// ตอนรันในเครื่อง (npm run dev) ให้ /api/game วิ่งเข้าไฟล์ api/game.ts เหมือนบน Vercel
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use('/api/game', async (req: IncomingMessage, res: ServerResponse) => {
        const mod = await server.ssrLoadModule('/api/game.ts')
        const url = new URL(req.url ?? '/', 'http://localhost')
        let raw = ''
        for await (const chunk of req) raw += chunk
        const vreq = Object.assign(req, {
          query: Object.fromEntries(url.searchParams),
          body: raw ? JSON.parse(raw) : {},
        })
        const vres = Object.assign(res, {
          status(code: number) { res.statusCode = code; return vres },
          json(data: unknown) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)) },
        })
        await mod.default(vreq, vres)
      })
    },
  }
}

export default defineConfig({ plugins: [react(), localApi()] })
