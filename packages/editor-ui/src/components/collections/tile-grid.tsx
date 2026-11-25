import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  empty?: ReactNode
}

export function TileGrid({ children, empty }: Props) {
  return (
    <ul
      className="
        m-0 grid flex-1 list-none auto-rows-min
        grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-8 overflow-y-auto
        p-8
      "
    >
      {children}
      {empty && <li className="col-span-full p-16 text-muted">{empty}</li>}
    </ul>
  )
}
