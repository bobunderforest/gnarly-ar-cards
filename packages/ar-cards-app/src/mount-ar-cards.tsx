import { createRoot } from 'react-dom/client'
import { parseAppSettings, type StoredContent } from '@gnarlycode/ar-cards'
import { App } from './app.tsx'
import { createCardAssets } from './cards/card-assets.ts'
import { createCardRegistry } from './cards/card-registry.ts'
import { preloadCardFromQuery } from './cards/preload-card.ts'
import { DevPanel } from './dev/dev-panel.tsx'

const APP_ELEMENT_ID = 'app'

export type ArCardsOptions = {
  content: StoredContent
}

const findAppElement = () => {
  const element = document.getElementById(APP_ELEMENT_ID)
  if (!element) throw new Error(`[ar-cards-app] missing #${APP_ELEMENT_ID}`)
  return element
}

export const mountArCards = ({ content }: ArCardsOptions) => {
  const registry = createCardRegistry(content)
  const assets = createCardAssets(content)
  const { environment } = parseAppSettings(content.storedAppSettings)

  preloadCardFromQuery(registry, assets)

  createRoot(findAppElement()).render(
    <>
      <App registry={registry} assets={assets} environment={environment} />
      {import.meta.env.DEV && <DevPanel />}
    </>,
  )
}
