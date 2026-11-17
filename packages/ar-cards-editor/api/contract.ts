import { editorServerConfig } from '../../config/editor-server.ts'
import type { AssetKind } from '../../config/content-layout.ts'
import type { CardDetails, CardDocument, CardSummary } from '../card/schema.ts'
import type { AppSettings } from '../settings/app-settings.ts'

const api = editorServerConfig.apiPrefix

export const apiRoutes = {
  cards: `${api}/cards`,
  card: `${api}/cards/:cardId`,
  marker: `${api}/cards/:cardId/marker`,
  renameCard: `${api}/cards/:cardId/rename`,
  settings: `${api}/settings`,
  assets: `${api}/assets`,
  assetsOfKind: `${api}/assets/:kind`,
  asset: `${api}/assets/:kind/:file`,
} as const

export const UPLOAD_FILE_NAME_HEADER = 'x-file-name'

export type ApiRoute = (typeof apiRoutes)[keyof typeof apiRoutes]

export type RouteParams = Record<string, string>

export const fillRoute = (route: ApiRoute, params: RouteParams = {}) =>
  route.replace(/:(\w+)/g, (_, name: string) => {
    const value = params[name]
    if (value === undefined) throw new Error(`Missing route param ${name}`)
    return encodeURIComponent(value)
  })

export const matchRoute = (
  route: ApiRoute,
  pathname: string,
): RouteParams | null => {
  const routeParts = route.split('/')
  const pathParts = pathname.split('/')
  if (routeParts.length !== pathParts.length) return null
  const params: RouteParams = {}
  for (const [index, routePart] of routeParts.entries()) {
    const pathPart = pathParts[index]!
    if (routePart.startsWith(':'))
      params[routePart.slice(1)] = decodeURIComponent(pathPart)
    else if (routePart !== pathPart) return null
  }
  return params
}

export type CreateCardRequest = { id: string; title?: string }

export type RenameCardRequest = { newId: string }

export type AssetInfo = {
  file: string
  sizeBytes: number
  usedByCardIds: string[]
}

export type AssetLibrary = Record<AssetKind, AssetInfo[]>

export type ApiError = { error: string }

export type ApiResponses = {
  listCards: CardSummary[]
  createCard: CardDetails
  getCard: CardDetails
  saveCard: CardDetails
  uploadMarker: CardDetails
  listAssets: AssetLibrary
  uploadAsset: AssetLibrary
  deleteAsset: AssetLibrary
  renameCard: CardDetails
  getSettings: AppSettings
  saveSettings: AppSettings
}

export type SaveCardRequest = CardDocument
