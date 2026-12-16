export type Easing = (t: number) => number

const BACK_OVERSHOOT = 1.70158
const BACK_OVERSHOOT_PLUS_ONE = BACK_OVERSHOOT + 1
const BOUNCE_STRENGTH = 7.5625
const BOUNCE_SEGMENT = 2.75

export const linear: Easing = (t) => t
export const easeInSine: Easing = (x) => 1 - Math.cos((x * Math.PI) / 2)
export const easeOutSine: Easing = (x) => Math.sin((x * Math.PI) / 2)
export const easeInOutSine: Easing = (x) => -(Math.cos(Math.PI * x) - 1) / 2
export const easeInQuad: Easing = (t) => t * t
export const easeOutQuad: Easing = (t) => t * (2 - t)
export const easeInOutQuad: Easing = (t) =>
  t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
export const easeInCubic: Easing = (t) => t * t * t
export const easeOutCubic: Easing = (t) => --t * t * t + 1
export const easeInOutCubic: Easing = (t) =>
  t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1
export const easeInQuart: Easing = (t) => t * t * t * t
export const easeOutQuart: Easing = (t) => 1 - --t * t * t * t
export const easeInOutQuart: Easing = (t) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - 8 * --t * t * t * t
export const easeInQuint: Easing = (t) => t * t * t * t * t
export const easeOutQuint: Easing = (t) => 1 + --t * t * t * t * t
export const easeInOutQuint: Easing = (t) =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * --t * t * t * t * t

export const easeInBack: Easing = (t) =>
  BACK_OVERSHOOT_PLUS_ONE * t * t * t - BACK_OVERSHOOT * t * t
export const easeOutBack: Easing = (t) =>
  1 +
  BACK_OVERSHOOT_PLUS_ONE * Math.pow(t - 1, 3) +
  BACK_OVERSHOOT * Math.pow(t - 1, 2)

export const easeOutBounce: Easing = (t) => {
  if (t < 1 / BOUNCE_SEGMENT) return BOUNCE_STRENGTH * t * t
  if (t < 2 / BOUNCE_SEGMENT) {
    const u = t - 1.5 / BOUNCE_SEGMENT
    return BOUNCE_STRENGTH * u * u + 0.75
  }
  if (t < 2.5 / BOUNCE_SEGMENT) {
    const u = t - 2.25 / BOUNCE_SEGMENT
    return BOUNCE_STRENGTH * u * u + 0.9375
  }
  const u = t - 2.625 / BOUNCE_SEGMENT
  return BOUNCE_STRENGTH * u * u + 0.984375
}
export const easeInBounce: Easing = (t) => 1 - easeOutBounce(1 - t)
