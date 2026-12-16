import { useState, type DragEvent } from 'react'
import { cns } from '../utils/classnames.ts'

type Options = {
  accepts: (event: DragEvent) => boolean
  onDrop: (event: DragEvent) => void
}

export const useDropTarget = ({ accepts, onDrop }: Options) => {
  const [over, setOver] = useState(false)

  const allowDrop = (event: DragEvent) => {
    if (!accepts(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setOver(true)
  }

  const handlers = {
    onDragEnter: allowDrop,
    onDragOver: allowDrop,
    onDragLeave: () => setOver(false),
    onDrop: (event: DragEvent) => {
      setOver(false)
      if (!accepts(event)) return
      event.preventDefault()
      onDrop(event)
    },
  }

  return { over, handlers }
}

export const dropOutlineClass = ({
  over,
  armed,
}: {
  over: boolean
  armed: boolean
}) =>
  cns(
    (over || armed) && '[&_select]:pointer-events-none',
    over && 'outline-2 outline-offset-2 outline-accent',
    armed &&
      !over &&
      'outline-1 outline-offset-2 outline-accent outline-dashed',
  )
