// Small helpers for painting on a 2D canvas.

// The same seed always gives the same numbers, so the forest never changes.
export function createRandom(seed) {
  let state = seed
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  random.between = (min, max) => min + random() * (max - min)
  return random
}

export const hsl = (hue, saturation, lightness, alpha = 1) => `hsl(${hue} ${saturation}% ${lightness}% / ${alpha})`

// Paints something blurred: small first, then enlarged. Works in every browser.
export function softly(context, strength, paint) {
  const { canvas } = context
  const small = document.createElement('canvas')
  small.width = Math.ceil(canvas.width / strength)
  small.height = Math.ceil(canvas.height / strength)
  const smallContext = small.getContext('2d')
  const { a, b, c, d, e, f } = context.getTransform()
  smallContext.setTransform(a / strength, b / strength, c / strength, d / strength, e / strength, f / strength)
  smallContext.lineCap = smallContext.lineJoin = 'round'
  paint(smallContext)

  context.save()
  context.resetTransform()
  context.imageSmoothingQuality = 'high'
  context.drawImage(small, 0, 0, small.width * strength, small.height * strength)
  context.restore()
}
