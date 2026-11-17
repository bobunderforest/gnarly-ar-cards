import type { AssetKind } from '../../../config/content-layout'
import {
  apiRoutes,
  fillRoute,
  type ApiError,
  type ApiResponses,
  type CreateCardRequest,
  UPLOAD_FILE_NAME_HEADER,
} from '../../../shared/api/contract'
import { assetPath, contentUrl } from '../../../shared/card/content-paths'
import type { CardDocument } from '../../../shared/card/schema'
import type { AppSettings } from '../../../shared/settings/app-settings'

const NO_CONTENT = 204

const jsonRequest = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, init)
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiError | null
    throw new Error(body?.error ?? `${response.status} ${response.statusText}`)
  }
  return response.status === NO_CONTENT
    ? (undefined as T)
    : ((await response.json()) as T)
}

const cardPath = (cardId: string) => fillRoute(apiRoutes.card, { cardId })

export const editorApi = {
  listCards: () => request<ApiResponses['listCards']>(apiRoutes.cards),
  createCard: (card: CreateCardRequest) =>
    request<ApiResponses['createCard']>(
      apiRoutes.cards,
      jsonRequest('POST', card),
    ),
  getCard: (cardId: string) =>
    request<ApiResponses['getCard']>(cardPath(cardId)),
  saveCard: (card: CardDocument) =>
    request<ApiResponses['saveCard']>(
      cardPath(card.id),
      jsonRequest('PUT', card),
    ),
  deleteCard: (cardId: string) =>
    request<void>(cardPath(cardId), { method: 'DELETE' }),
  uploadMarker: (cardId: string, image: File) =>
    request<ApiResponses['uploadMarker']>(
      fillRoute(apiRoutes.marker, { cardId }),
      { method: 'POST', headers: { 'Content-Type': image.type }, body: image },
    ),
  listAssets: () => request<ApiResponses['listAssets']>(apiRoutes.assets),
  uploadAsset: (kind: AssetKind, file: File) =>
    request<ApiResponses['uploadAsset']>(
      fillRoute(apiRoutes.assetsOfKind, { kind }),
      {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          [UPLOAD_FILE_NAME_HEADER]: encodeURIComponent(file.name),
        },
        body: file,
      },
    ),
  renameCard: (cardId: string, newId: string) =>
    request<ApiResponses['renameCard']>(
      fillRoute(apiRoutes.renameCard, { cardId }),
      jsonRequest('POST', { newId }),
    ),
  getSettings: () => request<ApiResponses['getSettings']>(apiRoutes.settings),
  saveSettings: (settings: AppSettings) =>
    request<ApiResponses['saveSettings']>(
      apiRoutes.settings,
      jsonRequest('PUT', settings),
    ),
  deleteAsset: (kind: AssetKind, file: string) =>
    request<ApiResponses['deleteAsset']>(
      fillRoute(apiRoutes.asset, { kind, file }),
      { method: 'DELETE' },
    ),
}

export const assetUrl = (kind: AssetKind, file: string) =>
  contentUrl(assetPath(kind, file))
