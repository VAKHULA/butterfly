// Paints the rainforest around the page on three canvases. While the page
// scrolls, near plants move faster than far ones: from the crowns to the ground.
import { drawFrond, drawLeaf, drawLiana } from './leaves.js'
import { createRandom, hsl, softly } from './paint.js'

const TAU = Math.PI * 2

const SUN = 0.56 // where the light comes from, 0 is the left edge

// Rows of trees, from the far ones to the near ones
const TREES = [
  { count: 11, size: 0.022, color: '#3f7562', light: '#568d76', crown: '#4a836c80', mist: '#6fa88c', blur: 4 },
  { count: 7, size: 0.04, color: '#285747', light: '#3d7460', crown: '#2b5e4bb0', mist: '#4f8a72', blur: 2.5 },
  { count: 5, size: 0.07, color: '#173e33', light: '#2a5a49', crown: '#184234d8', mist: '#2f6653', blur: 1.5 }
]

// [distance from the left edge (negative: from the right), height, size, hue]
const FLOWERS = [
  [-0.17, 0.215, 0.034, 330], [-0.11, 0.235, 0.028, 330], [-0.215, 0.24, 0.024, 332],
  [0.15, 0.455, 0.032, 18], [0.09, 0.475, 0.026, 18],
  [-0.2, 0.63, 0.032, 318], [-0.14, 0.65, 0.026, 318],
  [0.16, 0.8, 0.034, 8], [0.22, 0.815, 0.026, 8], [0.1, 0.825, 0.026, 10]
]

const TONES = {
  shade: { hue: 158, saturation: 38, lightness: 13, contrast: 0.7 },
  deep: { hue: 148, saturation: 42, lightness: 19, contrast: 0.9 },
  leaf: { hue: 134, saturation: 44, lightness: 27, contrast: 1 },
  sunny: { hue: 108, saturation: 48, lightness: 35, contrast: 1 },
  near: { hue: 160, saturation: 45, lightness: 7, contrast: 0.8 }
}

function place(context, x, y, angle, paint) {
  context.save()
  context.translate(x, y)
  context.rotate(angle)
  paint()
  context.restore()
}

// Leaves that spread like a fan from one point. `direction` is the middle of the fan.
function drawPlant(context, random, { kind, x, y, size, direction, spread = 1.5, count, tones }) {
  const fronds = kind === 'fern' || kind === 'palm'
  for (let i = 0; i < count; i++) {
    // The outer leaves first, the middle ones above them
    const order = i % 2 ? 1 : -1
    const share = 1 - Math.floor(i / 2) / Math.max(1, Math.ceil(count / 2) - 0.5)
    const angle = direction + order * share * (spread / 2) + random.between(-0.12, 0.12)
    const falling = Math.cos(angle) >= 0 ? 1 : -1 // leaves bend to the ground
    const tone = tones[Math.min(tones.length - 1, Math.floor((i / count) * tones.length))]
    const length = size * random.between(0.78, 1.1)
    place(context, x, y, angle, () => {
      if (fronds) return drawFrond(context, random, { kind, length, bend: falling * random.between(0.5, 1.15), tone })
      const [ratio, stalk] = { monstera: [0.98, 0.55], heart: [0.82, 0.6], banana: [0.3, 0.12], lance: [0.34, 0.08] }[kind]
      const blade = length * (1 - stalk * 0.45)
      context.strokeStyle = hsl(tone.hue - 16, tone.saturation, tone.lightness * 0.95)
      context.lineWidth = Math.max(1.5, length * 0.016)
      context.lineCap = 'round'
      context.beginPath()
      context.moveTo(0, 0)
      const end = [length * stalk, falling * length * stalk * 0.12]
      context.quadraticCurveTo(length * stalk * 0.5, -falling * length * 0.04, ...end)
      context.stroke()
      place(context, ...end, falling * random.between(0.2, 0.7) * (stalk > 0.3 ? 1 : 0.3), () => {
        drawLeaf(context, random, { shape: kind, length: blade, width: blade * ratio, bend: falling * random.between(0.2, 0.8), tone })
      })
    })
  }
}

// An orchid: a small warm point in the green.
function drawOrchid(context, random, x, y, size, hue) {
  place(context, x, y, random.between(-0.4, 0.4), () => {
    const petals = [[-1.57, 1, 0.5], [-0.35, 1, 0.8], [3.5, 1, 0.8], [0.95, 0.85, 0.45], [2.2, 0.85, 0.45]]
    for (const [angle, length, width] of petals) {
      place(context, 0, 0, angle, () =>
        drawLeaf(context, random, {
          shape: 'lance',
          length: size * length,
          width: size * width,
          bend: random.between(-0.2, 0.2),
          tone: { hue, saturation: 62, lightness: 70, contrast: 0.45 }
        })
      )
    }
    for (const [radius, color] of [[0.24, hsl(hue - 12, 75, 42)], [0.13, hsl(44, 90, 62)]]) {
      context.fillStyle = color
      context.beginPath()
      context.ellipse(0, size * 0.08, size * radius * 0.8, size * radius, 0, 0, TAU)
      context.fill()
    }
  })
}

// A trunk with roots like walls at its foot, and light on one side.
function drawTrunk(context, random, { x, top, bottom, width, color, light }) {
  const lean = random.between(-0.4, 0.4) * width
  const flare = bottom - (bottom - top) * 0.2
  const trunk = new Path2D()
  trunk.moveTo(x + lean - width * 0.4, top)
  trunk.bezierCurveTo(x - width * 0.5, top + (flare - top) * 0.5, x - width * 0.5, flare, x - width * 1.7, bottom)
  trunk.quadraticCurveTo(x - width * 0.5, bottom - width * 0.3, x - width * 0.2, bottom)
  trunk.quadraticCurveTo(x + width * 0.5, bottom - width * 0.4, x + width * 1.5, bottom)
  trunk.bezierCurveTo(x + width * 0.55, flare, x + width * 0.5, top + (flare - top) * 0.5, x + lean + width * 0.4, top)
  trunk.closePath()
  const shading = context.createLinearGradient(x - width * 0.6, 0, x + width * 0.6, 0)
  shading.addColorStop(0, color)
  shading.addColorStop(0.3, light)
  shading.addColorStop(0.65, color)
  shading.addColorStop(1, color)
  context.fillStyle = shading
  context.fill(trunk)
}

// Clouds of leaves that hang from the crowns, far away.
function drawCrown(context, random, { x, y, radius, color, count = 150 }) {
  context.fillStyle = color
  context.beginPath()
  for (let i = 0; i < count; i++) {
    const angle = random() * TAU
    const distance = Math.sqrt(random()) * radius
    const size = radius * random.between(0.05, 0.12)
    const px = x + Math.cos(angle) * distance
    const py = y + Math.sin(angle) * distance * 0.5
    const turn = random.between(0.4, 2.6)
    context.moveTo(px, py)
    context.ellipse(px, py, size * 1.7, size * 0.62, turn, 0, TAU)
  }
  context.fill()
}

function paintFar({ context, width, height, unit }) {
  const random = createRandom(21)
  const air = context.createLinearGradient(0, 0, 0, height)
  air.addColorStop(0, '#6aa883')
  air.addColorStop(0.2, '#357058')
  air.addColorStop(0.48, '#19463a')
  air.addColorStop(0.75, '#0f2f27')
  air.addColorStop(1, '#081c17')
  context.fillStyle = air
  context.fillRect(0, 0, width, height)

  // Light falls through a hole between the crowns
  const sun = context.createRadialGradient(width * SUN, -unit * 0.1, 0, width * SUN, -unit * 0.1, unit * 1.15)
  sun.addColorStop(0, '#fbffdcff')
  sun.addColorStop(0.22, '#e4f7b4b0')
  sun.addColorStop(0.55, '#a6dca052')
  sun.addColorStop(1, '#8fd0a000')
  context.fillStyle = sun
  context.fillRect(0, 0, width, height)

  // Three rows of trees, with mist between them
  for (const { count, size, color, light, crown, mist, blur } of TREES) {
    softly(context, blur, (soft) => {
      for (let i = 0; i < count; i++) {
        drawTrunk(soft, random, {
          x: ((i + random.between(0.15, 0.85)) / count) * width,
          top: -20,
          bottom: height * random.between(0.86, 1.02),
          width: unit * size * random.between(0.7, 1.3),
          color,
          light
        })
      }
      for (let i = 0; i < 9; i++) {
        const open = 1 - Math.exp(-(((i / 8 - SUN) / 0.16) ** 2)) // no leaves in front of the sun
        drawCrown(soft, random, {
          x: (i / 8) * width,
          y: unit * random.between(-0.08, 0.06),
          radius: unit * (0.1 + 0.16 * open),
          color: crown
        })
      }
      for (let i = 0; i < 4; i++) {
        place(soft, random() * width, -10, 0, () =>
          drawLiana(soft, random, {
            x: random.between(-0.12, 0.12) * unit,
            y: height * 1.05,
            sag: random.between(-0.14, 0.14) * unit,
            width: unit * size * 0.1,
            tone: { hue: 156, saturation: 32, lightness: 40 - size * 380 }
          })
        )
      }
    })
    const haze = context.createLinearGradient(0, 0, 0, height)
    haze.addColorStop(0, `${mist}3c`)
    haze.addColorStop(0.5, `${mist}22`)
    haze.addColorStop(1, `${mist}00`)
    context.fillStyle = haze
    context.fillRect(0, 0, width, height)
  }

  // Dusk below, and a glow of the sun over the trunks
  const dusk = context.createLinearGradient(0, 0, 0, height)
  dusk.addColorStop(0.15, '#06201a00')
  dusk.addColorStop(0.6, '#06201a88')
  dusk.addColorStop(1, '#04150fcc')
  context.fillStyle = dusk
  context.fillRect(0, 0, width, height)
  context.globalAlpha = 0.45
  context.fillStyle = sun
  context.fillRect(0, 0, width, height)
  context.globalAlpha = 1

  // Undergrowth at the foot of the trees
  softly(context, 2, (soft) => {
    for (let i = 0; i < 16; i++) {
      drawPlant(soft, random, {
        kind: random() > 0.45 ? 'fern' : 'palm',
        x: ((i + random()) / 16) * width,
        y: height * random.between(0.95, 1.04),
        size: unit * random.between(0.2, 0.38),
        direction: -Math.PI / 2,
        spread: 2.4,
        count: 7,
        tones: [{ hue: 160, saturation: 40, lightness: 11, contrast: 0.6 }, { hue: 154, saturation: 40, lightness: 15, contrast: 0.7 }]
      })
    }
  })
}

// Plants along both sides, from the crowns down to the ground. `at` is the
// height in the layer. They are small where the text of a section is.
const BORDER = [
  { at: 0.0, side: 'left', kind: 'banana', size: 0.5, count: 5 },
  { at: 0.0, side: 'right', kind: 'palm', size: 0.62, count: 6 },
  { at: 0.12, side: 'left', kind: 'palm', size: 0.36, count: 5 },
  { at: 0.17, side: 'right', kind: 'monstera', size: 0.44, count: 5 },
  { at: 0.27, side: 'left', kind: 'fern', size: 0.2, count: 5 },
  { at: 0.33, side: 'right', kind: 'banana', size: 0.44, count: 5 },
  { at: 0.4, side: 'left', kind: 'monstera', size: 0.46, count: 5 },
  { at: 0.44, side: 'right', kind: 'heart', size: 0.2, count: 6 },
  { at: 0.52, side: 'left', kind: 'lance', size: 0.32, count: 7 },
  { at: 0.58, side: 'right', kind: 'fern', size: 0.46, count: 7 },
  { at: 0.61, side: 'left', kind: 'heart', size: 0.2, count: 6 },
  { at: 0.7, side: 'right', kind: 'lance', size: 0.26, count: 6 },
  { at: 0.74, side: 'left', kind: 'palm', size: 0.5, count: 6 },
  { at: 0.8, side: 'right', kind: 'heart', size: 0.24, count: 6 },
  { at: 0.88, side: 'left', kind: 'monstera', size: 0.42, count: 6 },
  { at: 0.92, side: 'right', kind: 'fern', size: 0.44, count: 8 }
]

function paintMiddle({ context, width, height, unit }) {
  const random = createRandom(5)

  // Old trees at the edges, their bark is mossy
  for (const [x, size] of [[-0.005, 0.1], [1.01, 0.13]]) {
    drawTrunk(context, random, { x: x * width, top: -20, bottom: height * 1.02, width: unit * size, color: '#0c2119', light: '#1d4030' })
  }
  for (const [x, length, sag, leaf] of [[0.07, 0.3, 0.03, 0.055], [0.86, 0.5, -0.05, 0.06], [0.95, 0.78, 0.04, 0.07], [0.02, 0.7, 0.05, 0.075], [0.71, 0.13, 0.02, 0.045]]) {
    place(context, x * width, -10, 0, () =>
      drawLiana(context, random, { x: sag * unit, y: height * length, sag: sag * 2 * unit, width: unit * 0.007, leaf: leaf * unit, every: unit * 0.075, tone: TONES.deep })
    )
  }

  // A row of dark plants behind, then the plants in the light
  for (const back of [true, false]) {
    for (const { at, side, kind, size, count } of BORDER) {
      const fall = 0.65 - at * 1.6 // crowns hang down, the undergrowth reaches up
      drawPlant(context, random, {
        kind: back ? (kind === 'palm' ? 'banana' : 'palm') : kind,
        x: side === 'left' ? -0.03 * unit : width + 0.03 * unit,
        y: at * height + (back ? 0.09 * unit : 0),
        size: size * unit * (back ? 1.08 : 1),
        direction: side === 'left' ? fall : Math.PI - fall,
        spread: 1.9,
        count,
        tones: back ? [TONES.shade] : [TONES.deep, TONES.leaf, TONES.leaf, TONES.sunny]
      })
    }
  }

  // The ground is covered with plants from side to side
  for (let i = 0; i < 13; i++) {
    const x = (i + random.between(0.1, 0.9)) / 13
    const low = Math.sin(x * Math.PI)
    drawPlant(context, random, {
      kind: ['fern', 'lance', 'fern', 'heart'][i % 4],
      x: x * width,
      y: height * 1.01,
      size: unit * (0.34 - 0.17 * low) * random.between(0.85, 1.15),
      direction: -Math.PI / 2,
      spread: 2.3,
      count: 7,
      tones: [TONES.shade, TONES.deep, TONES.leaf]
    })
  }

  // Sunlight from above and from the middle, shadow at the edges and below
  context.globalCompositeOperation = 'source-atop'
  const fromTop = context.createLinearGradient(0, 0, 0, height)
  fromTop.addColorStop(0, '#e2f58a1c')
  fromTop.addColorStop(0.3, '#7fc08a08')
  fromTop.addColorStop(0.6, '#0a231b20')
  fromTop.addColorStop(1, '#061711a0')
  context.fillStyle = fromTop
  context.fillRect(0, 0, width, height)
  const fromMiddle = context.createLinearGradient(0, 0, width, 0)
  fromMiddle.addColorStop(0, '#04120dd0')
  fromMiddle.addColorStop(0.16, '#04120d20')
  fromMiddle.addColorStop(0.5, '#e4f7b018')
  fromMiddle.addColorStop(0.84, '#04120d20')
  fromMiddle.addColorStop(1, '#04120dd0')
  context.fillStyle = fromMiddle
  context.fillRect(0, 0, width, height)
  for (let i = 0; i < 70; i++) {
    const x = random() * width
    const y = random() ** 1.5 * height
    const radius = unit * random.between(0.02, 0.07)
    const spot = context.createRadialGradient(x, y, 0, x, y, radius)
    spot.addColorStop(0, '#d6ff5c3a')
    spot.addColorStop(1, '#d6ff5c00')
    context.fillStyle = spot
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  context.globalCompositeOperation = 'source-over'

  for (const [x, at, size, hue] of FLOWERS) {
    drawOrchid(context, random, x < 0 ? width + x * unit : x * unit, at * height, size * unit, hue)
  }
}

// Dark leaves right in front of the eyes
const FRONT = [
  { at: 0.0, side: 'right', kind: 'monstera', size: 0.44 },
  { at: -0.01, side: 'left', kind: 'palm', size: 0.4 },
  { at: 0.37, side: 'left', kind: 'banana', size: 0.46 },
  { at: 0.57, side: 'right', kind: 'palm', size: 0.46 },
  { at: 0.79, side: 'left', kind: 'banana', size: 0.44 },
  { at: 1.0, side: 'left', kind: 'fern', size: 0.46 },
  { at: 1.0, side: 'right', kind: 'monstera', size: 0.42 }
]

function paintNear({ context, width, height, unit }) {
  const random = createRandom(12)
  const outside = unit * (width > height ? 0.12 : 0.24)
  for (const { at, side, kind, size } of FRONT) {
    const fall = 0.75 - at * 1.6
    drawPlant(context, random, {
      kind,
      x: side === 'left' ? -outside : width + outside,
      y: at * height,
      size: size * unit,
      direction: side === 'left' ? fall : Math.PI - fall,
      spread: 1.3,
      count: 4,
      tones: [TONES.near]
    })
  }
}

const LAYERS = [
  { name: 'far', depth: 0.3, detail: 1, paint: paintFar },
  { name: 'middle', depth: 0.9, detail: 1.5, paint: paintMiddle },
  { name: 'near', depth: 1.7, detail: 0.5, paint: paintNear }
]

// Each layer is painted on the canvas with its name: <canvas data-layer="far">
export function createJungle() {
  const layers = LAYERS.map((layer) => ({ ...layer, canvas: document.querySelector(`[data-layer="${layer.name}"]`) }))
  let width = 0
  let height = 0

  function paint() {
    const { clientWidth, clientHeight } = layers[0].canvas.parentElement
    if (clientWidth === width && clientHeight === height) return
    width = clientWidth
    height = clientHeight
    for (const { canvas, depth, detail, paint: paintLayer } of layers) {
      const scale = Math.min(window.devicePixelRatio, detail)
      const layerHeight = height * (1 + depth)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(layerHeight * scale)
      canvas.style.height = `${layerHeight}px`
      const context = canvas.getContext('2d')
      context.scale(scale, scale)
      paintLayer({ context, width, height: layerHeight, unit: Math.min(height, width * 1.05) })
    }
  }

  // progress: 0 is the top of the page, 1 is the bottom
  function scroll(progress) {
    for (const { canvas, depth } of layers) {
      canvas.style.transform = `translate3d(0, ${-progress * depth * height}px, 0)`
    }
  }

  paint()
  return { paint, scroll }
}
