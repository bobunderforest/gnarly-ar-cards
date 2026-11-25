type DragSource = { dataTransfer: DataTransfer }
type DragProbe = { dataTransfer: DataTransfer | null }

export type DragChannel = {
  start: (event: DragSource, payload: string) => void
  isDragging: (event: DragProbe) => boolean
  read: (event: DragProbe) => string | null
}

export const createDragChannel = (mimeType: string): DragChannel => ({
  start: (event, payload) => {
    event.dataTransfer.setData(mimeType, payload)
    event.dataTransfer.setData('text/plain', payload)
    event.dataTransfer.effectAllowed = 'copy'
  },
  isDragging: (event) => event.dataTransfer?.types.includes(mimeType) ?? false,
  read: (event) => event.dataTransfer?.getData(mimeType) || null,
})

export const isDraggingFiles = (event: DragProbe) =>
  event.dataTransfer?.types.includes('Files') ?? false
