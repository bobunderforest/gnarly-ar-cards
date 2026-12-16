import { contentLayout, type AssetKind } from '../config/content-layout.ts'

export const CONTENT_MODULE_ID = 'virtual:ar-cards/content'
const resolvedContentModuleId = `\0${CONTENT_MODULE_ID}`

const LUMINANCE_FILE_PATTERN = '*_luminance.*'
const EAGER_JSON = "{ eager: true, import: 'default' }"
const EAGER_URL = "{ eager: true, query: '?url', import: 'default' }"

const fromRoot = (...segments: string[]) => `/${segments.join('/')}`

const globOf = (patterns: string[], options: string) =>
  `import.meta.glob(${JSON.stringify(patterns)}, ${options})`

const cardPattern = (...segments: string[]) =>
  fromRoot(contentLayout.cardsDir, '*', ...segments)

const assetPatterns = (kind: AssetKind) =>
  contentLayout.assets[kind].extensions.map((extension) =>
    fromRoot(contentLayout.assets[kind].dir, `*${extension}`),
  )

const assetUrlEntries = (Object.keys(contentLayout.assets) as AssetKind[])
  .map((kind) => `  ${kind}: ${globOf(assetPatterns(kind), EAGER_URL)},`)
  .join('\n')

const contentModuleSource = `
export const cardDocumentsByPath = ${globOf([cardPattern(contentLayout.cardDocumentFile)], EAGER_JSON)}
export const markerTargetsByPath = ${globOf([cardPattern(contentLayout.markerDir, '*.json')], EAGER_JSON)}
export const luminanceUrlsByPath = ${globOf([cardPattern(contentLayout.markerDir, LUMINANCE_FILE_PATTERN)], EAGER_URL)}
export const assetUrlsByPath = {
${assetUrlEntries}
}
export const storedAppSettings = Object.values(${globOf([fromRoot(contentLayout.appSettingsFile)], EAGER_JSON)})[0] ?? {}
`

export type ContentPlugin = {
  name: string
  resolveId: (id: string) => string | null
  load: (id: string) => string | null
}

export const arCardsContent = (): ContentPlugin => ({
  name: 'ar-cards-content',
  resolveId: (id) =>
    id === CONTENT_MODULE_ID ? resolvedContentModuleId : null,
  load: (id) => (id === resolvedContentModuleId ? contentModuleSource : null),
})
