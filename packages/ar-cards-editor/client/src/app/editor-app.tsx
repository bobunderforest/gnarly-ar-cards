import { CataloguePage } from '../catalogue/catalogue-page'
import { CardEditorPage } from '../card-editor/card-editor-page'
import { useEditorRoute } from './routes'

export function EditorApp() {
  const route = useEditorRoute()
  return route.page === 'card' ? (
    <CardEditorPage key={route.cardId} cardId={route.cardId} />
  ) : (
    <CataloguePage />
  )
}
