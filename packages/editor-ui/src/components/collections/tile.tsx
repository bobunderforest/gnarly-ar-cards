import type { LiHTMLAttributes, ReactNode } from 'react'
import { cns } from '../../utils/classnames.ts'

type Props = Omit<LiHTMLAttributes<HTMLLIElement>, 'children'> & {
  icon: ReactNode
  iconClassName?: string
  name: string
  caption?: ReactNode
  actions?: ReactNode
}

export function Tile({
  icon,
  iconClassName,
  name,
  caption,
  actions,
  className,
  ...itemProps
}: Props) {
  return (
    <li
      className={cns(
        `
          group relative flex flex-col items-center gap-2 rounded-md border
          border-edge bg-panel-raised px-6 pt-10 pb-6 select-none
          hover:border-muted
        `,
        itemProps.draggable && 'cursor-grab',
        className,
      )}
      {...itemProps}
    >
      <span className={cns('text-icon leading-[1.2]', iconClassName)}>
        {icon}
      </span>
      <span className="max-w-full truncate">{name}</span>
      {caption && <span className="text-caption text-muted">{caption}</span>}
      {actions && (
        <span
          className="
            absolute top-2 right-2 flex opacity-0
            group-hover:opacity-100
          "
        >
          {actions}
        </span>
      )}
    </li>
  )
}
