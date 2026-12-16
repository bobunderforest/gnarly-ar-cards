import type { ButtonHTMLAttributes } from 'react'
import { cns } from '../../utils/classnames.ts'

export const buttonLookClass =
  'inline-block cursor-pointer rounded-md border border-edge bg-panel-raised px-10 py-4 hover:border-muted'

export type ButtonVariant = 'default' | 'primary' | 'danger'

const variantClasses: Record<ButtonVariant, string | undefined> = {
  default: undefined,
  primary: 'border-accent bg-accent text-white',
  danger: 'text-danger',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  active?: boolean
}

export function Button({
  variant = 'default',
  active = false,
  className,
  ...props
}: Props) {
  return (
    <button
      className={cns(
        variantClasses[variant],
        active && 'border-accent text-accent',
        className,
      )}
      {...props}
    />
  )
}
