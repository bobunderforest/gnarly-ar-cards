import type { Server } from 'node:http'
import { sep } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import {
  createServer as createViteServer,
  defaultClientConditions,
  searchForWorkspaceRoot,
} from 'vite'
import { absolutePath, editorPackagePath } from '../project/paths.ts'
import { projectRoot } from '../project/current-project.ts'

const SOURCE_CONDITION = 'source'

const isInstalledFromRegistry = (path: string) =>
  path.split(sep).includes('node_modules')

export const createClientDevServer = (httpServer: Server) => {
  const clientRoot = editorPackagePath('client')
  const readsPackageSource = !isInstalledFromRegistry(clientRoot)
  return createViteServer({
    configFile: false,
    root: clientRoot,
    cacheDir: absolutePath('node_modules/.vite-ar-cards-editor'),
    plugins: [react(), tailwindcss()],
    resolve: {
      conditions: readsPackageSource
        ? [SOURCE_CONDITION, ...defaultClientConditions]
        : [...defaultClientConditions],
    },
    server: {
      middlewareMode: true,
      hmr: { server: httpServer },
      fs: { allow: [searchForWorkspaceRoot(clientRoot), projectRoot] },
    },
    appType: 'spa',
  })
}
