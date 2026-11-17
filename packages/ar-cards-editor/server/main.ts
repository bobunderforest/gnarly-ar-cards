import { createServer } from 'node:http'
import { createServer as createViteServer } from 'vite'
import { editorServerConfig } from '../../config/editor-server.ts'
import { handleApiRequest, isApiPath } from './api/card-api.ts'
import { serveContent } from './http/static-content.ts'
import { sendError } from './http/respond.ts'
import { absolutePath } from './paths.ts'

const LOCAL_ONLY_HOST = 'localhost'

const httpServer = createServer()

const vite = await createViteServer({
  configFile: absolutePath('editor/client/vite.config.ts'),
  server: { middlewareMode: true, hmr: { server: httpServer } },
  appType: 'spa',
})

httpServer.on('request', async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://editor')
  try {
    if (isApiPath(pathname)) await handleApiRequest(req, res, pathname)
    else if (!(await serveContent(req, res, pathname)))
      vite.middlewares(req, res)
  } catch (error) {
    sendError(res, error)
  }
})

httpServer.listen(editorServerConfig.port, LOCAL_ONLY_HOST, () => {
  console.log(`Card editor: http://localhost:${editorServerConfig.port}`)
})
