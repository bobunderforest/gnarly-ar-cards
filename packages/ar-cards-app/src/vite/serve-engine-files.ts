import { createReadStream, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname } from 'node:path'
import type { EngineFile } from './engine-files.ts'

const contentTypes: Record<string, string> = {
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.glb': 'model/gltf-binary',
}
const FALLBACK_CONTENT_TYPE = 'application/octet-stream'

const requestedPath = (request: IncomingMessage) =>
  decodeURIComponent(
    new URL(request.url ?? '/', 'http://localhost').pathname,
  ).slice(1)

const versionTagOf = (path: string) => {
  const { size, mtimeMs } = statSync(path)
  return `W/"${size}-${mtimeMs}"`
}

export const serveEngineFiles = (files: EngineFile[]) => {
  const sourcePaths = new Map(
    files.map(({ servedPath, sourcePath }) => [servedPath, sourcePath]),
  )

  return (
    request: IncomingMessage,
    response: ServerResponse,
    next: () => void,
  ) => {
    const sourcePath = sourcePaths.get(requestedPath(request))
    if (!sourcePath) return next()

    const versionTag = versionTagOf(sourcePath)
    response.setHeader('ETag', versionTag)
    response.setHeader('Cache-Control', 'no-cache')
    if (request.headers['if-none-match'] === versionTag) {
      response.statusCode = 304
      response.end()
      return
    }

    response.setHeader(
      'Content-Type',
      contentTypes[extname(sourcePath)] ?? FALLBACK_CONTENT_TYPE,
    )
    createReadStream(sourcePath).pipe(response)
  }
}
