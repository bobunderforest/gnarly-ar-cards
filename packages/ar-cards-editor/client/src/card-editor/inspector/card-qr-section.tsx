import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { cardQrUrl } from '@gnarlycode/ar-cards'
import { useAppSettings } from '../../settings/app-settings-store'
import {
  buttonLookClass,
  InspectorSection,
  SectionHeading,
} from '@gnarlycode/editor-ui'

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
  const [rendered, setRendered] = useState<{
    url: string
    images: QrImages
  } | null>(null)
  const images = rendered?.url === url ? rendered.images : null

  useEffect(() => {
    if (!url) return
    let current = true
    renderQr(url).then(
      (qrImages) => current && setRendered({ url, images: qrImages }),
    )
    return () => {
      current = false
    }
  }, [url])

  return (
    <InspectorSection>
      <SectionHeading>QR code</SectionHeading>
      {!settings && <p className="text-muted">Loading settings…</p>}
      {settings && !url && (
        <p className="text-muted">
          Set the app URL in settings (gear icon, top right) to generate this
          card's QR code.
        </p>
      )}
      {url && images && (
        <>
          <img
            className="
              mb-6 block size-160 rounded-md [image-rendering:pixelated]
            "
            src={images.png}
            alt={`QR code for ${url}`}
          />
          <a
            className="mb-8 block text-caption break-all"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            {url}
          </a>
          <div className="flex gap-6">
            <a
              className={buttonLookClass}
              href={images.png}
              download={`${cardId}-qr.png`}
            >
              PNG
            </a>
            <a
              className={buttonLookClass}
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
    </InspectorSection>
  )
}
