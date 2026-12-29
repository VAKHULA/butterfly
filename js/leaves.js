// Rainforest plants for a 2D canvas. Every plant grows from (0, 0) along the
// x axis, so to place one, move and turn the context first.

import { hsl } from './paint.js'

const TAU = Math.PI * 2

// A line that bends more and more, like a stem under its own weight.
function createStem(length, bend) {
  const steps = 60
  const points = [{ x: 0, y: 0, angle: 0 }]
  for (let i = 1; i <= steps; i++) {
    const last = points[i - 1]
    const angle = bend * (i / steps) ** 1.4
    points.push({
      x: last.x + (Math.cos(angle) * length) / steps,
      y: last.y + (Math.sin(angle) * length) / steps,
      angle
    })
  }

  // The point at t (0 is the start, 1 is the end), moved sideways.
  return (t, side = 0) => {
    const position = Math.min(Math.max(t, 0), 1) * steps
    const i = Math.min(Math.floor(position), steps - 1)
    const [a, b] = [points[i], points[i + 1]]
    const mix = position - i
    const angle = a.angle + (b.angle - a.angle) * mix
    const before = Math.min(t, 0) * length // hearts reach behind the start
    return {
      x: a.x + (b.x - a.x) * mix + before - Math.sin(angle) * side,
      y: a.y + (b.y - a.y) * mix + Math.cos(angle) * side,
      angle
    }
  }
}

function smoothPath(path, points) {
  const middle = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2]
  path.moveTo(...middle(points.at(-1), points[0]))
  points.forEach((point, i) => {
    path.quadraticCurveTo(point.x, point.y, ...middle(point, points[(i + 1) % points.length]))
  })
  path.closePath()
}

// Half of an outline: [distance along the leaf, distance from the middle]
const BANANA = [[0, 0.02], [0.03, 0.3], [0.12, 0.46], [0.3, 0.5], [0.52, 0.48], [0.72, 0.4], [0.88, 0.24], [0.97, 0.08], [1, 0]]
const HEART = [[0.02, 0.02], [-0.1, 0.12], [-0.15, 0.28], [-0.08, 0.43], [0.08, 0.5], [0.28, 0.46], [0.5, 0.35], [0.72, 0.2], [0.9, 0.07], [1, 0]]
const LANCE = [[0, 0.02], [0.08, 0.24], [0.25, 0.46], [0.42, 0.5], [0.6, 0.42], [0.78, 0.25], [0.92, 0.09], [1, 0]]

// The heart with deep cuts between the side veins.
function monsteraHalf(random, cuts = 5) {
  const edge = (t) => {
    const i = Math.max(1, HEART.findIndex(([at], n) => n > 3 && at >= t))
    const [a, b] = [HEART[i - 1], HEART[i]]
    return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0] || 1)
  }
  const half = [[0.02, 0.02], [-0.1, 0.12], [-0.15, 0.28], [-0.1, 0.42], [0, 0.49]]
  for (let i = 0; i < cuts; i++) {
    const t = 0.1 + i * 0.155 + random.between(-0.015, 0.015)
    const depth = edge(t) * random.between(0.26, 0.42)
    half.push([t, edge(t) * 0.98], [t + 0.022, edge(t) * 0.8], [t - 0.02, depth], [t - 0.012, depth * 0.9])
    half.push([t + 0.022, depth * 1.15], [t + 0.06, edge(t) * 0.82], [t + 0.075, edge(t + 0.07) * 1.02])
  }
  half.push([0.9, 0.08], [1, 0])
  return half
}

const SHAPES = {
  banana: { half: () => BANANA, veins: 26, sweep: 0.1, veinAlpha: 0.16 },
  heart: { half: () => HEART, veins: 8, sweep: 0.2, veinAlpha: 0.3 },
  lance: { half: () => LANCE, veins: 11, sweep: 0.16, veinAlpha: 0.24 },
  monstera: { half: monsteraHalf, veins: 6, sweep: 0.13, veinAlpha: 0.36, holes: true }
}

// tone: { hue, saturation, lightness, contrast }
export function drawLeaf(context, random, { shape, length, width, bend = 0.4, tone }) {
  const { half, veins, sweep, veinAlpha, holes } = SHAPES[shape]
  const { hue, saturation, lightness, contrast = 1 } = tone
  const stem = createStem(length, bend)
  const wave = random.between(0, TAU)
  const wobble = (t) => 1 + 0.035 * Math.sin(t * 17 + wave) + 0.02 * Math.sin(t * 41 + wave)
  const side = (points, sign) => points.map(([t, s]) => stem(t, sign * s * width * wobble(t)))

  const blade = new Path2D()
  smoothPath(blade, [...side(half(random), 1), ...side(half(random), -1).reverse()])
  if (holes) {
    for (let i = 0; i < 7; i++) {
      const hole = stem(0.14 + Math.floor(i / 2) * 0.15 + random.between(0, 0.03), (i % 2 ? 1 : -1) * width * random.between(0.07, 0.11))
      const size = width * random.between(0.02, 0.035)
      const turn = hole.angle + (i % 2 ? 0.7 : -0.7)
      blade.moveTo(hole.x + Math.cos(turn) * size * 1.9, hole.y + Math.sin(turn) * size * 1.9)
      blade.ellipse(hole.x, hole.y, size * 1.9, size, turn, 0, TAU)
    }
  }

  const [start, end] = [stem(0), stem(1)]
  const along = context.createLinearGradient(start.x, start.y, end.x, end.y)
  along.addColorStop(0, hsl(hue + 8, saturation, lightness * (1 - 0.35 * contrast)))
  along.addColorStop(0.45, hsl(hue, saturation, lightness))
  along.addColorStop(1, hsl(hue - 14, saturation + 6, lightness * (1 + 0.3 * contrast)))

  context.save()
  context.fillStyle = along
  context.fill(blade, 'evenodd')
  context.clip(blade, 'evenodd')

  // One half of the blade faces away from the light.
  const shade = new Path2D()
  const points = Array.from({ length: 21 }, (_, i) => i / 20)
  points.forEach((t) => {
    const { x, y } = stem(t * 1.3 - 0.2)
    shade.lineTo(x, y)
  })
  points.reverse().forEach((t) => {
    const { x, y } = stem(t * 1.3 - 0.2, width)
    shade.lineTo(x, y)
  })
  context.fillStyle = hsl(hue + 18, saturation, lightness * 0.25, 0.42 * contrast)
  context.fill(shade)

  // Side veins: a soft dark furrow and a thin light line in it
  context.lineCap = 'round'
  for (const sign of [1, -1]) {
    for (let i = 0; i < veins; i++) {
      const t = 0.02 + (i / veins) * 0.92
      const from = stem(t)
      const control = stem(t + sweep * 0.35, sign * width * 0.24)
      const to = stem(t + sweep, sign * width * 0.55)
      const vein = new Path2D()
      vein.moveTo(from.x, from.y)
      vein.quadraticCurveTo(control.x, control.y, to.x, to.y)
      context.strokeStyle = hsl(hue + 20, saturation, lightness * 0.3, 0.2 * contrast)
      context.lineWidth = (length / veins) * 0.3
      context.stroke(vein)
      context.strokeStyle = hsl(hue - 12, saturation, lightness + 24, veinAlpha * contrast)
      context.lineWidth = Math.max(0.6, width * 0.008)
      context.stroke(vein)
    }
  }

  // Light on the edge, midrib
  context.strokeStyle = hsl(hue - 18, saturation + 8, lightness + 22, 0.3 * contrast)
  context.lineWidth = Math.max(1, width * 0.018)
  context.stroke(blade)
  context.restore()
  drawTapered(context, stem, 0.97, width * 0.035, hsl(hue - 14, saturation, lightness + 22, 0.75))
}

function drawTapered(context, stem, end, width, color) {
  const steps = 24
  context.beginPath()
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * end
    const { x, y } = stem(t, (width / 2) * (1 - t))
    context.lineTo(x, y)
  }
  for (let i = steps; i >= 0; i--) {
    const t = (i / steps) * end
    const { x, y } = stem(t, (-width / 2) * (1 - t))
    context.lineTo(x, y)
  }
  context.fillStyle = color
  context.fill()
}

// A narrow leaflet of a fern or a palm: two halves, light and dark.
function drawLeaflet(context, length, width, droop, light, dark) {
  const tipY = droop * length
  context.fillStyle = light
  context.beginPath()
  context.moveTo(0, 0)
  context.quadraticCurveTo(length * 0.35, -width, length, tipY)
  context.quadraticCurveTo(length * 0.45, droop * length * 0.25, 0, 0)
  context.fill()
  context.fillStyle = dark
  context.beginPath()
  context.moveTo(0, 0)
  context.quadraticCurveTo(length * 0.35, width * 0.9 + droop * length * 0.2, length, tipY)
  context.quadraticCurveTo(length * 0.45, droop * length * 0.25, 0, 0)
  context.fill()
}

// Feathered leaves. A fern has many short leaflets, a palm fewer long ones.
export function drawFrond(context, random, { kind = 'fern', length, bend = 0.9, tone }) {
  const { hue, saturation, lightness, contrast = 1 } = tone
  const stem = createStem(length, bend)
  const fern = kind === 'fern'
  const pairs = fern ? 34 : 24
  const reach = length * (fern ? 0.24 : 0.42)

  drawTapered(context, stem, 1, length * 0.016, hsl(hue - 30, saturation * 0.8, lightness * 0.8))
  for (let i = 0; i < pairs; i++) {
    const t = (fern ? 0.1 : 0.16) + (i / pairs) * (fern ? 0.89 : 0.83)
    const profile = fern ? Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.12)) ** 0.8 : Math.sin(Math.PI * (t * 0.78 + 0.17)) ** 0.7
    const leaflet = Math.max(reach * 0.06, reach * profile) * random.between(0.9, 1.08)
    const at = stem(t)
    for (const sign of [1, -1]) {
      const glow = lightness * (1 + 0.28 * contrast * t) * random.between(0.92, 1.08) * (sign > 0 ? 0.82 : 1)
      context.save()
      context.translate(at.x, at.y)
      context.rotate(at.angle + sign * (fern ? 1.18 - t * 0.35 : 0.95 - t * 0.5))
      if (sign > 0) context.scale(1, -1)
      drawLeaflet(
        context,
        leaflet,
        leaflet * (fern ? 0.17 : 0.07),
        (fern ? 0.12 : 0.22) * random.between(0.7, 1.4) * (sign > 0 ? -1 : 1),
        hsl(hue - 6 * t, saturation, glow),
        hsl(hue + 8, saturation, glow * (1 - 0.32 * contrast))
      )
      context.restore()
    }
  }
}

// A vine hanging from (0, 0) down to (x, y), with leaves along it.
export function drawLiana(context, random, { x, y, sag, width, tone, leaf = 0, every = 60 }) {
  const { hue, saturation, lightness } = tone
  const point = (t) => ({
    x: x * t + Math.sin(t * Math.PI) * sag + Math.sin(t * 9 + sag) * width * 1.2,
    y: y * t
  })
  const path = new Path2D()
  for (let i = 0; i <= 40; i++) {
    const { x: px, y: py } = point(i / 40)
    path.lineTo(px, py)
  }
  context.lineCap = context.lineJoin = 'round'
  context.strokeStyle = hsl(hue - 40, saturation * 0.7, lightness * 0.55)
  context.lineWidth = width
  context.stroke(path)
  context.strokeStyle = hsl(hue - 30, saturation * 0.8, lightness * 1.15, 0.6)
  context.lineWidth = width * 0.3
  context.stroke(path)

  if (!leaf) return
  const count = Math.floor(y / every)
  for (let i = 1; i <= count; i++) {
    const at = point((i + random.between(-0.3, 0.3)) / (count + 0.4))
    const length = leaf * random.between(0.65, 1.15)
    context.save()
    context.translate(at.x, at.y)
    context.rotate((i % 2 ? 0.75 : Math.PI - 0.75) + random.between(-0.35, 0.35))
    drawLeaf(context, random, {
      shape: 'heart',
      length,
      width: length * 0.8,
      bend: random.between(-0.5, 0.5),
      tone: { ...tone, lightness: lightness * random.between(0.85, 1.2) }
    })
    context.restore()
  }
}
