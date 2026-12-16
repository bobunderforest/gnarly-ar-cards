import type { ButtonHTMLAttributes } from 'react'
import { cns } from '../../utils/classnames.ts'

export function IconButton({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cns('border-0 bg-transparent px-6 py-0', className)}
      {...props}
    />
  )
}
