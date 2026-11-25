import { useLayoutEffect, useState, type RefObject } from 'react'

const VIEWPORT_MARGIN_PX = 8
const ANCHOR_GAP_PX = 4

type Position = { top: number; left: number }

const placeBeside = (anchor: DOMRect, floating: DOMRect): Position => {
  const fitsBelow =
    anchor.bottom + ANCHOR_GAP_PX + floating.height <=
    innerHeight - VIEWPORT_MARGIN_PX
  const top = fitsBelow
    ? anchor.bottom + ANCHOR_GAP_PX
    : Math.max(VIEWPORT_MARGIN_PX, anchor.top - ANCHOR_GAP_PX - floating.height)
  const left = Math.min(
    Math.max(VIEWPORT_MARGIN_PX, anchor.left),
    innerWidth - VIEWPORT_MARGIN_PX - floating.width,
  )
  return { top, left }
}

export const useAnchoredPosition = (
  anchorRef: RefObject<HTMLElement | null>,
  floatingRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
) => {
  const [position, setPosition] = useState<Position | null>(null)

  useLayoutEffect(() => {
    if (!isOpen) return
    const follow = () => {
      const anchor = anchorRef.current?.getBoundingClientRect()
      const floating = floatingRef.current?.getBoundingClientRect()
      if (anchor && floating) setPosition(placeBeside(anchor, floating))
    }
    follow()
    addEventListener('resize', follow)
    addEventListener('scroll', follow, true)
    return () => {
      removeEventListener('resize', follow)
      removeEventListener('scroll', follow, true)
    }
  }, [anchorRef, floatingRef, isOpen])

  return isOpen ? position : null
}
