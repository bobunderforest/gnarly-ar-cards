import { createServer } from 'node:http'
import { handleApiRequest, isApiPath } from './api/card-api.ts'
import { createClientDevServer } from './client-dev-server.ts'
import { serveContent } from './http/static-content.ts'
import { sendError } from './http/respond.ts'
import { projectConfig, projectRoot } from '../project/current-project.ts'

const LOCAL_ONLY_HOST = 'localhost'

export const startEditor = async () => {
  const httpServer = createServer()
  const vite = await createClientDevServer(httpServer)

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

  const { port } = projectConfig.editor
  httpServer.listen(port, LOCAL_ONLY_HOST, () => {
    console.log(
      `Card editor: http://localhost:${port} (project: ${projectRoot})`,
    )
  })
}
