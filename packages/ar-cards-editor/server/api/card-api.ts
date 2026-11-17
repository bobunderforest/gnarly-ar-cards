import type { IncomingMessage, ServerResponse } from 'node:http'
import { editorServerConfig } from '../../../config/editor-server.ts'
import {
  apiRoutes,
  matchRoute,
  type ApiResponses,
  type ApiRoute,
  type CreateCardRequest,
  type RouteParams,
  UPLOAD_FILE_NAME_HEADER,
} from '../../../shared/api/contract.ts'
import {
  deleteAsset,
  importAsset,
  listAssetLibrary,
  parseAssetKind,
} from '../content/asset-library.ts'
import { assetPipelineConfig } from '../../../config/asset-pipeline.ts'
import {
  assertCardExists,
  createCard,
  deleteCard,
  listCardSummaries,
  readCardDetails,
  renameCard,
  saveCardDocument,
} from '../content/card-store.ts'
import {
  readAppSettings,
  saveAppSettings,
} from '../content/app-settings-store.ts'
import { processMarkerImage } from '../content/marker-processing.ts'
import { badRequest, HttpError } from '../http/http-error.ts'
import {
  readBody,
  readJsonBody,
  sendJson,
  sendNoContent,
} from '../http/respond.ts'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

type Handler = (
  req: IncomingMessage,
  params: RouteParams,
) => Promise<ApiResponses[keyof ApiResponses] | void>

type Endpoint = { method: HttpMethod; route: ApiRoute; handle: Handler }

const { maxDocumentBytes, maxMarkerUploadBytes } = editorServerConfig

const readCreateRequest = async (
  req: IncomingMessage,
): Promise<CreateCardRequest> => {
  const body = await readJsonBody(req, maxDocumentBytes)
  const request = body as Partial<CreateCardRequest> | null
  if (typeof request?.id !== 'string') throw badRequest('Missing card id')
  return { id: request.id, title: request.title }
}

const uploadedFileName = (req: IncomingMessage) => {
  const header = req.headers[UPLOAD_FILE_NAME_HEADER]
  if (typeof header !== 'string') throw badRequest('Missing file name header')
  return decodeURIComponent(header)
}

const isImageUpload = (req: IncomingMessage) =>
  req.headers['content-type']?.startsWith('image/') ?? false

const endpoints: Endpoint[] = [
  { method: 'GET', route: apiRoutes.cards, handle: () => listCardSummaries() },
  {
    method: 'POST',
    route: apiRoutes.cards,
    handle: async (req) => {
      const { id, title } = await readCreateRequest(req)
      return createCard(id, title)
    },
  },
  {
    method: 'GET',
    route: apiRoutes.card,
    handle: (_, { cardId }) => readCardDetails(cardId!),
  },
  {
    method: 'PUT',
    route: apiRoutes.card,
    handle: async (req, { cardId }) =>
      saveCardDocument(cardId!, await readJsonBody(req, maxDocumentBytes)),
  },
  {
    method: 'DELETE',
    route: apiRoutes.card,
    handle: (_, { cardId }) => deleteCard(cardId!),
  },
  {
    method: 'POST',
    route: apiRoutes.marker,
    handle: async (req, { cardId }) => {
      await assertCardExists(cardId!)
      if (!isImageUpload(req)) throw badRequest('Send the image as the body')
      await processMarkerImage(
        cardId!,
        await readBody(req, maxMarkerUploadBytes),
      )
      return readCardDetails(cardId!)
    },
  },
  {
    method: 'POST',
    route: apiRoutes.renameCard,
    handle: async (req, { cardId }) => {
      const body = (await readJsonBody(req, maxDocumentBytes)) as {
        newId?: unknown
      } | null
      if (typeof body?.newId !== 'string') throw badRequest('Missing newId')
      return renameCard(cardId!, body.newId.trim())
    },
  },
  { method: 'GET', route: apiRoutes.settings, handle: () => readAppSettings() },
  {
    method: 'PUT',
    route: apiRoutes.settings,
    handle: async (req) =>
      saveAppSettings(await readJsonBody(req, maxDocumentBytes)),
  },
  { method: 'GET', route: apiRoutes.assets, handle: () => listAssetLibrary() },
  {
    method: 'POST',
    route: apiRoutes.assetsOfKind,
    handle: async (req, { kind }) =>
      importAsset(
        parseAssetKind(kind!),
        uploadedFileName(req),
        await readBody(req, assetPipelineConfig.maxUploadBytes),
      ),
  },
  {
    method: 'DELETE',
    route: apiRoutes.asset,
    handle: (_, { kind, file }) => deleteAsset(parseAssetKind(kind!), file!),
  },
]

const findEndpoint = (method: string, pathname: string) => {
  let routeExists = false
  for (const endpoint of endpoints) {
    const params = matchRoute(endpoint.route, pathname)
    if (!params) continue
    routeExists = true
    if (endpoint.method === method) return { endpoint, params }
  }
  if (routeExists) throw new HttpError(405, `${method} not allowed`)
  return null
}

export const isApiPath = (pathname: string) =>
  pathname === editorServerConfig.apiPrefix ||
  pathname.startsWith(`${editorServerConfig.apiPrefix}/`)

export const handleApiRequest = async (
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
) => {
  const match = findEndpoint(req.method ?? 'GET', pathname)
  if (!match) throw new HttpError(404, `No API route ${pathname}`)
  const result = await match.endpoint.handle(req, match.params)
  if (result === undefined) sendNoContent(res)
  else sendJson(res, 200, result)
}
