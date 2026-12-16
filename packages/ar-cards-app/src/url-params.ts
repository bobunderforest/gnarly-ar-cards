import { PRELOAD_PARAM } from '@gnarlycode/ar-cards'

const params = new URLSearchParams(location.search)

export const preloadParam = params.get(PRELOAD_PARAM)
