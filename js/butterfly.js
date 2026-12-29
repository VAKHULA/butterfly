// A blue morpho made in code: painted wings that bend, and a furry body.
// It looks along +z, its back is up (+y) and its wings reach 1.2 to each side.
import * as THREE from 'three'
import { createRandom, softly } from './paint.js'

const TAU = Math.PI * 2

export const FLIGHT_LOOP = 10 // seconds until the flight repeats
const BEATS = 8 // wing beats in one loop
const TIP_LAG = 0.85 // how much later the wing tips move, in radians of a beat
const TAIL_LAG = 0.55 // the same for each step from the head to the tail

const TEXTURE_SIZE = 1024
const GRID = 24 // the bend is worked out on a grid of this many steps
const RINGS = 9 // a wing is made of rings from the middle to the outline

// Outlines seen from above: x goes away from the body, z towards the head.
// `veins` end on the outer edge; `cell` is the closed area they start from.
const WINGS = {
  fore: {
    size: 1.3,
    back: -0.42,
    outline: [
      [0.02, 0.1], [0.2, 0.27], [0.5, 0.5], [0.82, 0.69], [1.06, 0.75], [1.17, 0.7], [1.19, 0.6], [1.13, 0.44],
      [1.07, 0.27], [1.02, 0.09], [0.95, -0.07], [0.83, -0.16], [0.6, -0.17], [0.32, -0.13], [0.08, -0.07], [0.01, 0]
    ],
    root: [0.03, 0.05],
    cell: [[0.52, 0.42], [0.6, 0.29], [0.5, 0.13]],
    veins: [[1.12, 0.75], [1.19, 0.63], [1.15, 0.48], [1.1, 0.33], [1.05, 0.18], [0.99, 0.02], [0.88, -0.13], [0.6, -0.17]],
    margin: 0.15,
    spots: [[0.42, 0.22, 0.05], [0.8, 0.45, 0.045], [0.84, 0.28, 0.055], [0.83, 0.11, 0.075]]
  },
  hind: {
    size: 1.3,
    back: -1.1,
    outline: [
      [0.01, 0.04], [0.2, 0.1], [0.48, 0.09], [0.74, 0], [0.89, -0.15], [0.94, -0.33], [0.87, -0.45], [0.84, -0.58],
      [0.73, -0.66], [0.66, -0.78], [0.52, -0.82], [0.43, -0.93], [0.31, -0.89], [0.2, -0.8], [0.12, -0.6], [0.06, -0.3]
    ],
    root: [0.02, 0],
    cell: [[0.38, -0.1], [0.42, -0.27], [0.26, -0.34]],
    veins: [[0.76, -0.02], [0.92, -0.2], [0.92, -0.38], [0.83, -0.58], [0.67, -0.76], [0.47, -0.89], [0.27, -0.87], [0.14, -0.64]],
    margin: 0.11,
    spots: [[0.66, -0.16, 0.085], [0.62, -0.42, 0.07], [0.46, -0.58, 0.08], [0.27, -0.62, 0.05]]
  }
}

// Rounds the corners: a list of points on a smooth closed line.
function smoothOutline(corners) {
  return corners.flatMap(([x, y], i) => {
    const before = corners.at(i - 1)
    const after = corners[(i + 1) % corners.length]
    const from = [(before[0] + x) / 2, (before[1] + y) / 2]
    const to = [(after[0] + x) / 2, (after[1] + y) / 2]
    return Array.from({ length: 10 }, (_, step) => {
      const t = step / 10
      return [0, 1].map((axis) => from[axis] * (1 - t) ** 2 + corners[i][axis] * 2 * t * (1 - t) + to[axis] * t ** 2)
    })
  })
}

function outlinePath(wing) {
  const path = new Path2D()
  for (const point of smoothOutline(wing.outline)) path.lineTo(...point)
  path.closePath()
  return path
}

function veinPath({ root, cell, veins }) {
  const path = new Path2D()
  // The cell: two strong veins from the body, joined at the far end
  const [front, middle, rear] = cell
  path.moveTo(...root)
  path.quadraticCurveTo(front[0] * 0.5, front[1] * 0.62 + root[1] * 0.4, ...front)
  path.quadraticCurveTo(...middle, ...rear)
  path.quadraticCurveTo(rear[0] * 0.5, rear[1] * 0.4 + root[1] * 0.4, ...root)
  veins.forEach(([x, y], i) => {
    const position = (i / (veins.length - 1)) * 2
    const [a, b] = position < 1 ? [front, middle] : [middle, rear]
    const mix = position < 1 ? position : position - 1
    const start = [a[0] + (b[0] - a[0]) * mix, a[1] + (b[1] - a[1]) * mix]
    path.moveTo(...start)
    path.quadraticCurveTo(start[0] + (x - start[0]) * 0.55, start[1] + (y - start[1]) * 0.42, x, y)
  })
  return path
}

// A canvas that is painted in wing coordinates.
function paintWing(wing, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEXTURE_SIZE
  const context = canvas.getContext('2d')
  const scale = TEXTURE_SIZE / wing.size
  context.setTransform(scale, 0, 0, -scale, 0, TEXTURE_SIZE + wing.back * scale)
  context.lineCap = context.lineJoin = 'round'
  paint(context, outlinePath(wing))

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// Rows of tiny scales, so that the colour is never flat.
function paintScales(context, wing, random, colors, count) {
  for (let i = 0; i < count; i++) {
    const x = random() * wing.size
    const y = wing.back + random() * wing.size
    const angle = Math.atan2(y - wing.root[1], x - wing.root[0])
    const length = random.between(0.008, 0.026)
    context.strokeStyle = colors[Math.floor(random() * colors.length)]
    context.lineWidth = random.between(0.0015, 0.004)
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    context.stroke()
  }
}

// A strip along the outer edge: thick at the tip of the wing, thin near the body.
function strokeMargin(context, outline, color, width, blur) {
  softly(context, blur, (soft) => {
    soft.strokeStyle = color
    soft.lineWidth = width * 2
    soft.stroke(outline)
  })
}

function between(a, b, mix) {
  return [a[0] + (b[0] - a[0]) * mix, a[1] + (b[1] - a[1]) * mix]
}

function paintTop(wing, random) {
  return paintWing(wing, (context, outline) => {
    const [x, y] = wing.root
    const blue = context.createRadialGradient(x, y, 0.02, x, y, 1.25)
    blue.addColorStop(0, '#0a1a4a')
    blue.addColorStop(0.16, '#0c49b8')
    blue.addColorStop(0.42, '#1483f2')
    blue.addColorStop(0.66, '#2cb4ff')
    blue.addColorStop(0.85, '#1470dc')
    blue.addColorStop(1, '#0a2f86')
    context.fillStyle = blue
    context.fillRect(0, wing.back, wing.size, wing.size)
    paintScales(context, wing, random, ['#7fe0ff40', '#0a4fc050', '#5ac8ff45', '#0b3aa045', '#b9f3ff2a'], 16000)

    const veins = veinPath(wing)
    softly(context, 5, (soft) => {
      soft.strokeStyle = '#052a7a90'
      soft.lineWidth = 0.022
      soft.stroke(veins)
    })
    context.strokeStyle = '#04123ae0'
    context.lineWidth = 0.0065
    context.stroke(veins)

    // The dark margin runs inwards along the veins
    softly(context, 5, (soft) => {
      soft.fillStyle = '#04060f'
      for (const vein of wing.veins) {
        const [vx, vy] = vein
        const inner = between(vein, wing.cell[1], 0.42)
        const bend = between(vein, inner, 0.3)
        const across = [(inner[1] - vy) * 0.17, (vx - inner[0]) * 0.17]
        soft.beginPath()
        soft.moveTo(vx + across[0], vy + across[1])
        soft.quadraticCurveTo(...bend, ...inner)
        soft.quadraticCurveTo(...bend, vx - across[0], vy - across[1])
        soft.fill()
      }
    })
    strokeMargin(context, outline, '#04060fd0', wing.margin * 0.75, 9)
    strokeMargin(context, outline, '#04060f', wing.margin * 0.42, 5)

    // Pale spots between the veins
    for (let i = 0; i < wing.veins.length - 2; i++) {
      const edge = between(wing.veins[i], wing.veins[i + 1], 0.5)
      for (const [depth, size, color] of [[0.09, 0.0105, '#f4fbff'], [0.2, 0.0075, '#a9d8ff']]) {
        const [sx, sy] = between(edge, wing.cell[1], depth)
        context.fillStyle = color
        context.beginPath()
        context.ellipse(sx, sy, size * random.between(0.9, 1.5), size * random.between(0.7, 1), random() * 3, 0, TAU)
        context.fill()
      }
    }
    // Fur near the body
    paintFur(context, wing, random, ['#0b1533', '#16295c', '#2a4a8c'])
  })
}

function paintUnderside(wing, random) {
  return paintWing(wing, (context, outline) => {
    const [x, y] = wing.root
    const brown = context.createRadialGradient(x, y, 0.02, x, y, 1.25)
    brown.addColorStop(0, '#5b422c')
    brown.addColorStop(0.35, '#7a5a3a')
    brown.addColorStop(0.7, '#5d4129')
    brown.addColorStop(1, '#8a6a48')
    context.fillStyle = brown
    context.fillRect(0, wing.back, wing.size, wing.size)
    paintScales(context, wing, random, ['#d8b98a35', '#2c1c1045', '#a98a5e40', '#6f8fa030'], 14000)

    // Wavy bands
    softly(context, 2.5, (soft) => {
      for (const [part, width, color] of [[0.95, 0.03, '#d9bf94'], [0.86, 0.016, '#3a2415'], [0.56, 0.026, '#c9ab7c'], [0.3, 0.02, '#b8976a']]) {
        soft.save()
        soft.strokeStyle = color
        soft.lineWidth = width
        soft.translate(x, y)
        soft.scale(part, part)
        soft.translate(-x, -y)
        soft.stroke(outline)
        soft.restore()
      }
    })

    context.strokeStyle = '#2b1a0fc0'
    context.lineWidth = 0.007
    context.stroke(veinPath(wing))

    for (const [sx, sy, size] of wing.spots) {
      const rings = [[1.25, '#2a1a10'], [1.1, '#d6a744'], [0.82, '#15100d'], [0.42, '#3f6ea8'], [0.16, '#f3f6f2']]
      for (const [radius, color] of rings) {
        context.fillStyle = color
        context.beginPath()
        context.ellipse(sx, sy, size * radius, size * radius * 0.88, 0.5, 0, TAU)
        context.fill()
      }
    }
    strokeMargin(context, outline, '#24160d', 0.016, 2)
    paintFur(context, wing, random, ['#3a2a1c', '#6b5238', '#8d7050'])
  })
}

function paintFur(context, wing, random, colors) {
  for (let i = 0; i < 1500; i++) {
    const x = random() ** 2 * 0.26
    const y = wing.root[1] + random.between(-0.5, 0.16) * (wing.back < -1 ? 1 : 0.4)
    const length = random.between(0.02, 0.07)
    const angle = random.between(-0.5, 0.2)
    context.strokeStyle = `${colors[i % colors.length]}b0`
    context.lineWidth = random.between(0.0015, 0.004)
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    context.stroke()
  }
}

// White veins and noise on black: the wing gets a relief from them.
function paintRelief(wing, random) {
  const texture = paintWing(wing, (context) => {
    context.fillStyle = '#606060'
    context.fillRect(0, wing.back, wing.size, wing.size)
    paintScales(context, wing, random, ['#8a8a8a80', '#40404080'], 9000)
    softly(context, 2, (soft) => {
      soft.strokeStyle = '#fff'
      soft.lineWidth = 0.012
      soft.stroke(veinPath(wing))
    })
  })
  texture.colorSpace = THREE.NoColorSpace
  return texture
}

// Rings of points around the middle of the wing. The last ring is the outline,
// so the edge is as smooth as the edge of any other model.
function createWingGeometry(wing) {
  const outline = smoothOutline(wing.outline)
  const count = outline.length
  const middle = wing.cell[1]
  const places = [middle]
  const faces = []
  for (let ring = 1; ring <= RINGS; ring++) {
    outline.forEach((point, i) => {
      const next = (i + 1) % count
      const outer = 1 + (ring - 1) * count
      const inner = outer - count
      places.push(between(middle, point, ring / RINGS))
      if (ring === 1) faces.push(0, outer + i, outer + next)
      else faces.push(inner + i, outer + i, outer + next, inner + i, outer + next, inner + next)
    })
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(places.length * 3), 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(places.flatMap(([x, z]) => [x / wing.size, (z - wing.back) / wing.size]), 2))
  geometry.setIndex(faces)
  geometry.userData.places = places
  return geometry
}

function createWing(wing, random) {
  const geometry = createWingGeometry(wing)
  const relief = paintRelief(wing, random)
  const shared = { bumpMap: relief, bumpScale: 0.6 }
  const top = paintTop(wing, random)
  const underside = paintUnderside(wing, random)
  const materials = [
    new THREE.MeshPhysicalMaterial({
      ...shared,
      map: top,
      emissiveMap: top,
      emissive: 0xffffff,
      emissiveIntensity: 0.2,
      metalness: 0.62, // the shine takes the colour of the scales
      roughness: 0.48,
      specularIntensity: 0.4,
      sheen: 0.15,
      sheenColor: new THREE.Color(0x1f6dff),
      sheenRoughness: 0.35,
    }),
    new THREE.MeshStandardMaterial({
      ...shared,
      map: underside,
      emissiveMap: underside,
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
      roughness: 0.8,
      side: THREE.BackSide
    })
  ]
  const pivot = new THREE.Group()
  pivot.add(...materials.map((material) => new THREE.Mesh(geometry, material)))
  return { wing, geometry, pivot }
}

// Wing beat: down fast, up slower.
const flap = (phase) => Math.sin(phase + 0.35 * Math.sin(phase))

// Each part of the wing repeats what the part closer to the head and the body
// did a moment before, so a wave runs to the tips. The wing keeps its length.
// Both wings of one side bend by the same rule and never cut through each other.
function bendWing({ wing, geometry }, phase, amplitude) {
  const { position } = geometry.attributes
  const step = wing.size / GRID
  const now = flap(phase)
  const grid = []
  for (let row = 0; row <= GRID; row++) {
    const z = wing.back + row * step
    const late = Math.max(0, 0.8 - z) * TAIL_LAG
    let x = 0
    let y = 0
    for (let column = 0; column <= GRID; column++) {
      const out = column * step
      const angle = amplitude * (flap(phase - out * (TIP_LAG + late)) - now) - 0.09 * out + 0.05 * Math.sin(z * 9 + out * 6) * out
      if (column > 0) {
        x += Math.cos(angle) * step
        y += Math.sin(angle) * step
      }
      grid.push([x, y])
    }
  }

  // Every point of the wing goes to its place between four points of the grid
  geometry.userData.places.forEach(([flat, z], i) => {
    const [column, row] = [Math.max(0, flat / step), (z - wing.back) / step]
    const [left, low] = [Math.floor(column), Math.floor(row)]
    const corner = low * (GRID + 1) + left
    const [x, y] = between(
      between(grid[corner], grid[corner + 1], column - left),
      between(grid[corner + GRID + 1], grid[corner + GRID + 2], column - left),
      row - low
    )
    position.setXYZ(i, x, y, z)
  })
  position.needsUpdate = true
  geometry.computeVertexNormals()
}

function createBody(random) {
  const body = new THREE.Group()
  const skin = new THREE.MeshStandardMaterial({ color: 0x15161f, roughness: 0.75 })
  const shiny = new THREE.MeshPhysicalMaterial({ color: 0x1c1209, roughness: 0.18, clearcoat: 1 })
  const add = (geometry, material, position = [0, 0, 0], scale = [1, 1, 1]) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    body.add(mesh)
    return mesh
  }

  const ball = new THREE.SphereGeometry(1, 24, 16)
  add(ball, skin, [0, 0, 0.03], [0.085, 0.09, 0.17])
  add(ball, skin, [0, 0.005, 0.235], [0.058, 0.055, 0.052])
  for (const side of [1, -1]) add(ball, shiny, [side * 0.045, 0.012, 0.25], [0.03, 0.036, 0.034])

  // Abdomen: rings that get narrower, slightly hanging
  const profile = []
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const thickness = 0.066 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.62
    profile.push(new THREE.Vector2(thickness * (1 - 0.09 * Math.abs(Math.cos(t * 7 * Math.PI)) ** 8), -t * 0.56))
  }
  const abdomen = new THREE.LatheGeometry(profile, 20)
  abdomen.rotateX(Math.PI / 2)
  const points = abdomen.attributes.position
  for (let i = 0; i < points.count; i++) points.setY(i, points.getY(i) - points.getZ(i) ** 2 * 0.3)
  abdomen.computeVertexNormals()
  add(abdomen, skin, [0, -0.005, -0.06])

  // Antennae with thicker ends, a rolled proboscis and folded legs
  const tube = (list, radius) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(list.map((p) => new THREE.Vector3(...p))), 24, radius, 6)
  for (const side of [1, -1]) {
    add(tube([[side * 0.02, 0.045, 0.27], [side * 0.09, 0.11, 0.42], [side * 0.2, 0.14, 0.6], [side * 0.31, 0.12, 0.74]], 0.0042), skin)
    const club = add(ball, skin, [side * 0.322, 0.117, 0.755], [0.009, 0.009, 0.034])
    club.rotation.set(0.1, side * 0.66, 0)
    for (const [z, reach] of [[0.13, 0.11], [0.05, 0.13], [-0.03, 0.12]]) {
      add(tube([[side * 0.04, -0.06, z], [side * reach, -0.11, z + 0.03], [side * reach * 0.8, -0.16, z - 0.09], [side * reach * 0.9, -0.17, z - 0.17]], 0.0055), skin)
    }
  }
  const roll = Array.from({ length: 20 }, (_, i) => {
    const turn = i * 0.55
    const radius = 0.03 * (1 - i / 24)
    return [0, -0.05 - Math.sin(turn) * radius, 0.262 + Math.cos(turn) * radius]
  })
  add(tube(roll, 0.0035), skin)

  body.add(
    createFur(random, { count: 1500, center: [0, 0, 0.03], radius: [0.085, 0.09, 0.17], length: 0.075, colors: [0x0e1322, 0x22345c, 0x3b5a8c] }),
    createFur(random, { count: 420, center: [0, 0.005, 0.235], radius: [0.05, 0.052, 0.045], length: 0.036, colors: [0x141722, 0x2c3852] }),
    createFur(random, { count: 900, center: [0, -0.03, -0.31], radius: [0.056, 0.056, 0.29], length: 0.034, colors: [0x0f111b, 0x1f2a44, 0x33405e] })
  )
  return body
}

// Hairs on an ellipsoid, combed towards the tail.
function createFur(random, { count, center, radius, length, colors }) {
  const hair = new THREE.ConeGeometry(0.0032, 1, 3)
  hair.translate(0, 0.5, 0)
  const fur = new THREE.InstancedMesh(hair, new THREE.MeshStandardMaterial({ roughness: 1 }), count)
  const dummy = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  const color = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const height = random.between(-1, 1)
    const around = random() * TAU
    const ring = Math.sqrt(1 - height * height)
    const normal = new THREE.Vector3(Math.cos(around) * ring, Math.sin(around) * ring, height)
    dummy.position.set(center[0] + normal.x * radius[0], center[1] + normal.y * radius[1], center[2] + normal.z * radius[2])
    normal.set(normal.x / radius[0], normal.y / radius[1], normal.z / radius[2]).normalize()
    normal.add(new THREE.Vector3(random.between(-0.25, 0.25), random.between(-0.25, 0.25), -0.75)).normalize()
    dummy.quaternion.setFromUnitVectors(up, normal)
    dummy.scale.set(1, length * random.between(0.5, 1.15), 1)
    dummy.updateMatrix()
    fur.setMatrixAt(i, dummy.matrix)
    fur.setColorAt(i, color.set(colors[Math.floor(random() * colors.length)]))
  }
  return fur
}

export function createButterfly() {
  const random = createRandom(7)
  const butterfly = new THREE.Group()
  const inner = new THREE.Group() // moves with the wing beats
  butterfly.add(inner)
  inner.add(createBody(random))

  const wings = {}
  for (const [name, wing] of Object.entries(WINGS)) {
    const right = createWing(wing, random)
    right.pivot.position.set(0.04, name === 'fore' ? 0.045 : 0.03, 0.05)
    const left = new THREE.Group() // the same wing in a mirror
    left.scale.x = -1
    const pivot = right.pivot.clone()
    left.add(pivot)
    inner.add(right.pivot, left)
    wings[name] = { ...right, pivots: [right.pivot, pivot] }
  }

  // All the waves fit into the loop a whole number of times.
  function update(time) {
    const loop = (time / FLIGHT_LOOP) * TAU
    const phase = loop * BEATS + 0.7 * Math.sin(loop) + 0.35 * Math.sin(loop * 2 + 1)
    const strength = 1 + 0.16 * Math.sin(loop + 2) + 0.1 * Math.sin(loop * 3)
    const amplitude = 0.7 * strength

    for (const [name, wing] of Object.entries(wings)) {
      const under = name === 'hind' ? 0.035 : 0 // the hind wing stays under the front one
      for (const pivot of wing.pivots) pivot.rotation.z = 0.36 - under + amplitude * flap(phase)
      bendWing(wing, phase, amplitude)
    }

    // The body goes up when the wings go down
    inner.position.y = -0.055 * strength * Math.sin(phase - 0.5) + 0.05 * Math.sin(loop * 2)
    inner.position.x = 0.04 * Math.sin(loop + 1)
    inner.rotation.x = 0.07 * Math.sin(phase - 1.2)
    inner.rotation.z = 0.06 * Math.sin(loop * 2 + 0.5)
  }

  update(0)
  return { object: butterfly, update }
}
