import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, normalize } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { contentLayout } from '../../../config/content-layout.ts'
import { absolutePath, isInsideDir } from '../paths.ts'

const contentTypes: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.m4a': 'audio/mp4',
}

const contentUrlPrefix = `/${contentLayout.root}/`
const contentRoot = absolutePath(contentLayout.root)

const isReadRequest = (req: IncomingMessage) =>
  req.method === 'GET' || req.method === 'HEAD'

const existingFileSize = async (path: string) => {
  const info = await stat(path).catch(() => null)
  return info?.isFile() ? info.size : null
}

export const serveContent = async (
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
) => {
  if (!isReadRequest(req) || !pathname.startsWith(contentUrlPrefix))
    return false

  const filePath = normalize(
    absolutePath(decodeURIComponent(pathname.slice(1))),
  )
  const size = isInsideDir(contentRoot, filePath)
    ? await existingFileSize(filePath)
    : null
  if (size === null) {
    res.writeHead(404)
    res.end()
    return true
  }

  res.writeHead(200, {
    'Content-Type':
      contentTypes[extname(filePath).toLowerCase()] ??
      'application/octet-stream',
    'Content-Length': size,
    'Cache-Control': 'no-cache',
  })
  if (req.method === 'HEAD') res.end()
  else createReadStream(filePath).pipe(res)
  return true
}
