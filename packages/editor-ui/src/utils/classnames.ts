import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['caption', 'label', 'body', 'title', 'heading', 'icon'],
    },
  },
})

export const cns = (...classes: ClassValue[]) => twMerge(clsx(...classes))
