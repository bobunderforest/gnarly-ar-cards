import { useSyncExternalStore } from 'react'

export type EditorRoute =
  { page: 'catalogue' } | { page: 'card'; cardId: string }

const CARD_ROUTE = /^#\/cards\/([^/]+)$/

export const catalogueHref = '#/'

export const cardEditorHref = (cardId: string) =>
  `#/cards/${encodeURIComponent(cardId)}`

export const navigateTo = (href: string) => {
  location.hash = href
}

const subscribeToHash = (onChange: () => void) => {
  addEventListener('hashchange', onChange)
  return () => removeEventListener('hashchange', onChange)
}

const currentHash = () => location.hash

const routeOf = (hash: string): EditorRoute => {
  const cardId = hash.match(CARD_ROUTE)?.[1]
  return cardId
    ? { page: 'card', cardId: decodeURIComponent(cardId) }
    : { page: 'catalogue' }
}

export const useEditorRoute = () =>
  routeOf(useSyncExternalStore(subscribeToHash, currentHash))
