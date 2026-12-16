import type { HTMLAttributes } from 'react'
import { cns } from '../../utils/classnames.ts'

export function PanelTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cns(
        'mt-4 mb-8 text-label tracking-[0.05em] text-muted uppercase',
        className,
      )}
      {...props}
    />
  )
}
