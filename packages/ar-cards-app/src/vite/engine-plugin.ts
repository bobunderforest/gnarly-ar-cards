import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { ENGINE_BASE_URL, engineUrls } from '../engine-urls.ts'
import { listEngineFiles } from './engine-files.ts'
import { serveEngineFiles } from './serve-engine-files.ts'

type RequestHandler = (
  request: IncomingMessage,
  response: ServerResponse,
  next: () => void,
) => void

type DevServer = {
  middlewares: { use: (route: string, handler: RequestHandler) => unknown }
}

type EmittedAsset = { type: 'asset'; fileName: string; source: Uint8Array }

type BundleContext = { emitFile: (asset: EmittedAsset) => string }

type ScriptTag = {
  tag: 'script'
  attrs: { src: string; async?: boolean }
  injectTo: 'head'
}

export type EnginePlugin = {
  name: string
  configureServer: (server: DevServer) => void
  generateBundle: (this: BundleContext) => void
  transformIndexHtml: () => ScriptTag[]
}

const engineOutputFolder = ENGINE_BASE_URL.slice(1)

export const arCardsEngine = (): EnginePlugin => ({
  name: 'ar-cards-engine',
  configureServer: (server) => {
    server.middlewares.use(ENGINE_BASE_URL, serveEngineFiles(listEngineFiles()))
  },
  generateBundle() {
    for (const { servedPath, sourcePath } of listEngineFiles()) {
      this.emitFile({
        type: 'asset',
        fileName: `${engineOutputFolder}/${servedPath}`,
        source: readFileSync(sourcePath),
      })
    }
  },
  transformIndexHtml: () => [
    {
      tag: 'script',
      attrs: { src: engineUrls.engineScript, async: true },
      injectTo: 'head',
    },
    {
      tag: 'script',
      attrs: { src: engineUrls.extrasScript },
      injectTo: 'head',
    },
  ],
})
