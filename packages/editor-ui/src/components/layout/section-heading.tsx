import type { HTMLAttributes } from 'react'
import { cns } from '../../utils/classnames.ts'

export function SectionHeading({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cns(
        'm-0 mb-6 rounded-sm text-label transition-colors duration-150',
        className,
      )}
      {...props}
    />
  )
}
