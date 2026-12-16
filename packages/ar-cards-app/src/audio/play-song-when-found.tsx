import { useEffect } from 'react'
import { useImageTarget } from '../xr8/image-target.tsx'
import { cardWithSongFound, cardWithSongLost } from './song-player.ts'

export function PlaySongWhenFound({ url }: { url: string }) {
  const { isFound } = useImageTarget()

  useEffect(() => {
    if (!isFound) return
    cardWithSongFound(url)
    return () => cardWithSongLost(url)
  }, [isFound, url])

  return null
}
