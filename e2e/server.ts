import { build, preview } from 'vite'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'

export default async function setup() {
  const outDir = await mkdtemp(join(tmpdir(), 'nexus-e2e-'))
  try {
    await build({
      define: { 'import.meta.env.VITE_WORKSPACE_MODE': JSON.stringify('demo') },
      build: { outDir, emptyOutDir: false },
      logLevel: 'error',
    })
    const server = await preview({
      build: { outDir },
      preview: { host: '127.0.0.1', port: 4175, strictPort: true },
      logLevel: 'error',
    })
    return async () => {
      if ('closeAllConnections' in server.httpServer) server.httpServer.closeAllConnections()
      await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
      await rm(outDir, { recursive: true, force: true })
    }
  } catch (error) {
    await rm(outDir, { recursive: true, force: true })
    throw error
  }
}
