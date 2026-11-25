export const decimalsOf = (step: number) =>
  Math.max(0, -Math.floor(Math.log10(step)) + 1)

export const roundTo = (value: number, decimals: number) =>
  Number(value.toFixed(decimals))

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
