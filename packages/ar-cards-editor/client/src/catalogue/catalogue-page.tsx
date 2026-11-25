import { useEffect, useState, type FormEvent } from 'react'
import {
  isValidCardId,
  suggestNextCardId,
  type CardSummary,
} from '@gnarlycode/ar-cards'
import type { AssetLibrary } from '../../../api/contract'
import { ContentDrawer } from '../content-drawer/content-drawer'
import { SettingsButton } from '../settings/settings-button'
import { editorApi } from '../app/api-client'
import { cardEditorHref, navigateTo } from '../app/routes'
import { Button, ErrorBanner } from '@gnarlycode/editor-ui'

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
    <div className="mx-auto max-w-[1100px] px-16 py-24">
      <header className="flex flex-wrap items-center justify-between gap-16">
        <h1>Cards</h1>
        {cards && (
          <NewCardForm
            key={suggestNextCardId(cards.map((card) => card.id))}
            suggestedId={suggestNextCardId(cards.map((card) => card.id))}
            onError={setError}
          />
        )}
        <SettingsButton />
      </header>
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {!cards && !error && <p className="text-muted">Loading…</p>}
      {cards?.length === 0 && <p className="text-muted">No cards yet.</p>}
      <ul
        className="
          grid list-none grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-16
          p-0
        "
      >
        {cards?.map((card) => (
          <CardTile key={card.id} card={card} onRemove={removeCard} />
        ))}
      </ul>
      {assets && (
        <>
          <h2 className="mt-32 text-heading">Assets</h2>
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
    <li className="flex flex-col gap-8 rounded-lg border border-edge bg-panel p-8">
      <a
        className="
          grid aspect-3/4 place-items-center overflow-hidden rounded-md bg-bg
        "
        href={cardEditorHref(card.id)}
      >
        {card.marker ? (
          <img
            className="size-full object-contain"
            src={card.marker.thumbnailUrl}
            alt={card.title}
          />
        ) : (
          <span className="text-muted">No marker</span>
        )}
      </a>
      <div className="flex flex-col">
        <a href={cardEditorHref(card.id)}>
          <strong>{card.title}</strong>
        </a>
        <span className="text-muted">
          {card.id} · {card.objectCount} objects
        </span>
      </div>
      <Button variant="danger" onClick={() => onRemove(card)}>
        Delete
      </Button>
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
    <form className="flex gap-8" onSubmit={create}>
      <input
        value={id}
        onChange={(event) => setId(event.target.value.toLowerCase())}
        className="w-160"
        placeholder="card-4"
        aria-label="Card id"
      />
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="w-160"
        placeholder="Title (optional)"
        aria-label="Card title"
      />
      <button type="submit" disabled={creating || !isValidCardId(id)}>
        Add card
      </button>
    </form>
  )
}
