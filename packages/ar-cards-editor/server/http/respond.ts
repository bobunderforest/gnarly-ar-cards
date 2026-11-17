import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ApiError } from '../../../shared/api/contract.ts'
import { HttpError, badRequest } from './http-error.ts'

export const sendJson = (
  res: ServerResponse,
  status: number,
  body: unknown,
) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

export const sendNoContent = (res: ServerResponse) => {
  res.writeHead(204)
  res.end()
}

export const sendError = (res: ServerResponse, error: unknown) => {
  const status = error instanceof HttpError ? error.status : 500
  const message = error instanceof Error ? error.message : String(error)
  if (status === 500) console.error(error)
  const body: ApiError = { error: message }
  if (res.headersSent) res.end()
  else sendJson(res, status, body)
}

export const readBody = async (req: IncomingMessage, maxBytes: number) => {
  const chunks: Buffer[] = []
  let receivedBytes = 0
  for await (const chunk of req) {
    receivedBytes += chunk.length
    if (receivedBytes > maxBytes)
      throw new HttpError(413, `Body larger than ${maxBytes} bytes`)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export const readJsonBody = async (req: IncomingMessage, maxBytes: number) => {
  const body = await readBody(req, maxBytes)
  try {
    return JSON.parse(body.toString('utf8')) as unknown
  } catch {
    throw badRequest('Body is not valid JSON')
  }
}
