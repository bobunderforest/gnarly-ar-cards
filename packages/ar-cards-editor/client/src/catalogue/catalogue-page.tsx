import { useEffect, useState, type FormEvent } from 'react'
import {
  isValidCardId,
  suggestNextCardId,
} from '../../../../shared/card/document'
import type { CardSummary } from '../../../../shared/card/schema'
import type { AssetLibrary } from '../../../../shared/api/contract'
import { ContentDrawer } from '../content-drawer/content-drawer'
import { SettingsButton } from '../settings/settings-button'
import { editorApi } from '../api-client'
import { cardEditorHref, navigateTo } from '../routes'

export function CataloguePage() {
  const [cards, setCards] = useState<CardSummary[] | null>(null)
  const [assets, setAssets] = useState<AssetLibrary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = () =>
    Promise.all([editorApi.listCards(), editorApi.listAssets()])
      .then(([cardList, assetLibrary]) => {
        setCards(cardList)
        setAssets(assetLibrary)
      })
      .catch((reason: Error) => setError(reason.message))

  useEffect(() => {
    reload()
  }, [])

  const removeCard = async (card: CardSummary) => {
    const confirmed = confirm(
      `Delete "${card.title}" (${card.id})? Its marker and scene are removed from disk.`,
    )
    if (!confirmed) return
    try {
      await editorApi.deleteCard(card.id)
      await reload()
    } catch (reason) {
      setError((reason as Error).message)
    }
  }

  return (
    <div className="catalogue">
      <header className="catalogue-header">
        <h1>Cards</h1>
        {cards && (
          <NewCardForm
            suggestedId={suggestNextCardId(cards.map((card) => card.id))}
            onError={setError}
          />
        )}
        <SettingsButton />
      </header>
      {error && <p className="error-banner">{error}</p>}
      {!cards && !error && <p className="muted">Loading…</p>}
      {cards?.length === 0 && <p className="muted">No cards yet.</p>}
      <ul className="card-grid">
        {cards?.map((card) => (
          <CardTile key={card.id} card={card} onRemove={removeCard} />
        ))}
      </ul>
      {assets && (
        <>
          <h2 className="section-title">Assets</h2>
          <ContentDrawer assets={assets} onAssetsChange={setAssets} />
        </>
      )}
    </div>
  )
}

function CardTile({
  card,
  onRemove,
}: {
  card: CardSummary
  onRemove: (card: CardSummary) => void
}) {
  return (
    <li className="card-tile">
      <a className="card-tile-preview" href={cardEditorHref(card.id)}>
        {card.marker ? (
          <img src={card.marker.thumbnailUrl} alt={card.title} />
        ) : (
          <span className="muted">No marker</span>
        )}
      </a>
      <div className="card-tile-info">
        <a href={cardEditorHref(card.id)}>
          <strong>{card.title}</strong>
        </a>
        <span className="muted">
          {card.id} · {card.objectCount} objects
        </span>
      </div>
      <button className="danger" onClick={() => onRemove(card)}>
        Delete
      </button>
    </li>
  )
}

function NewCardForm({
  suggestedId,
  onError,
}: {
  suggestedId: string
  onError: (message: string) => void
}) {
  const [id, setId] = useState(suggestedId)
  const [title, setTitle] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => setId(suggestedId), [suggestedId])

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setCreating(true)
    try {
      const created = await editorApi.createCard({ id, title })
      navigateTo(cardEditorHref(created.document.id))
    } catch (reason) {
      onError((reason as Error).message)
      setCreating(false)
    }
  }

  return (
    <form className="new-card-form" onSubmit={create}>
      <input
        value={id}
        onChange={(event) => setId(event.target.value.toLowerCase())}
        placeholder="card-4"
        aria-label="Card id"
      />
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Title (optional)"
        aria-label="Card title"
      />
      <button type="submit" disabled={creating || !isValidCardId(id)}>
        Add card
      </button>
    </form>
  )
}
