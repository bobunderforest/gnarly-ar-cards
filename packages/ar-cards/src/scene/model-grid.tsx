import { Model } from './model'

const PER_ROW = 3
const CELL_SIZE = 0.25
const MODEL_SIZE = 0.8

type Props = {
  url: string
  count: number
}

const gridPositions = (count: number): [number, number, number][] => {
  const rows = Math.ceil(count / PER_ROW)
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / PER_ROW)
    const modelsInRow = Math.min(PER_ROW, count - row * PER_ROW)
    const column = index % PER_ROW
    const x = (column - (modelsInRow - 1) / 2) * CELL_SIZE
    const y = ((rows - 1) / 2 - row) * CELL_SIZE
    return [x, y, 0]
  })
}

export function ModelGrid({ url, count }: Props) {
  return (
    <group>
      {gridPositions(count).map((position, index) => (
        <group key={index} position={position}>
          <Model url={url} largestDimension={MODEL_SIZE} />
        </group>
      ))}
    </group>
  )
}
