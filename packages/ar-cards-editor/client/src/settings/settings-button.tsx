import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  defaultAppSettings,
  isValidAppUrl,
} from '../../../../shared/settings/app-settings'
import { saveAppSettings, useAppSettings } from './app-settings-store'

export function SettingsButton() {
  const [open, setOpen] = useState(false)
  useAppSettings()
  return (
    <>
      <button
        className="icon-button gear-button"
        title="App settings"
        aria-label="App settings"
        onClick={() => setOpen(true)}
      >
        <GearIcon />
      </button>
      {open && <SettingsModal onClose={() => setOpen(false)} />}
    </>
  )
}

function SettingsModal({ onClose }: { onClose: () => void }) {
  const settings = useAppSettings() ?? defaultAppSettings
  const [appUrl, setAppUrl] = useState(settings.appUrl)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const urlInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    dialog.current?.showModal()
    urlInput.current?.focus()
  }, [])

  const urlProblem =
    appUrl.trim() && !isValidAppUrl(appUrl.trim())
      ? 'Must start with https:// or http://'
      : null

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await saveAppSettings({ ...settings, appUrl: appUrl.trim() })
      onClose()
    } catch (reason) {
      setError((reason as Error).message)
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="modal"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <form onSubmit={save}>
        <header className="modal-header">
          <h2>App settings</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <label className="modal-field">
          <span>App URL</span>
          <input
            ref={urlInput}
            value={appUrl}
            placeholder="https://cards.example.com/"
            onChange={(event) => setAppUrl(event.target.value)}
          />
          <span className="muted small">
            Deployed AR app address. Card QR codes open it and preload the
            card's models.
          </span>
          {urlProblem && <span className="error-text">{urlProblem}</span>}
        </label>
        {error && <p className="error-text">{error}</p>}
        <footer className="modal-footer">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="primary"
            disabled={saving || urlProblem !== null}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}

function GearIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
        transform="translate(-1 0)"
      />
    </svg>
  )
}
