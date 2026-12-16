import { arCardsContent } from '@gnarlycode/ar-cards/vite'
import { arCardsEngine } from './engine-plugin.ts'

export const arCardsApp = () => [arCardsContent(), arCardsEngine()]
