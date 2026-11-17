import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { cardQrUrl } from '../../../../shared/settings/app-settings'
import { useAppSettings } from '../settings/app-settings-store'

const QR_IMAGE_PX = 1024
const QR_QUIET_ZONE_MODULES = 2

type QrImages = { png: string; svg: string }

const renderQr = async (url: string): Promise<QrImages> => {
  const options = {
    margin: QR_QUIET_ZONE_MODULES,
    errorCorrectionLevel: 'M',
  } as const
  const [png, svgMarkup] = await Promise.all([
    QRCode.toDataURL(url, { ...options, width: QR_IMAGE_PX }),
    QRCode.toString(url, { ...options, type: 'svg' }),
  ])
  return {
    png,
    svg: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
  }
}

export function CardQrSection({ cardId }: { cardId: string }) {
  const settings = useAppSettings()
  const url = settings ? cardQrUrl(settings, cardId) : null
  const [images, setImages] = useState<QrImages | null>(null)

  useEffect(() => {
    setImages(null)
    if (!url) return
    let current = true
    renderQr(url).then((rendered) => current && setImages(rendered))
    return () => {
      current = false
    }
  }, [url])

  return (
    <section className="inspector-section">
      <h3>QR code</h3>
      {!settings && <p className="muted">Loading settings…</p>}
      {settings && !url && (
        <p className="muted">
          Set the app URL in settings (gear icon, top right) to generate this
          card's QR code.
        </p>
      )}
      {url && images && (
        <>
          <img
            className="qr-preview"
            src={images.png}
            alt={`QR code for ${url}`}
          />
          <a className="qr-url" href={url} target="_blank" rel="noreferrer">
            {url}
          </a>
          <div className="button-row">
            <a
              className="button"
              href={images.png}
              download={`${cardId}-qr.png`}
            >
              PNG
            </a>
            <a
              className="button"
              href={images.svg}
              download={`${cardId}-qr.svg`}
            >
              SVG
            </a>
            <button onClick={() => navigator.clipboard.writeText(url)}>
              Copy link
            </button>
          </div>
        </>
      )}
    </section>
  )
}
