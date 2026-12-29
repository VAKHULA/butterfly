// Pollen that floats in the light. Everything returns to its place after `loop` seconds.
import * as THREE from 'three'
import { createRandom } from './paint.js'

const TAU = Math.PI * 2

function createGlow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(0.25, '#f4ffc8aa')
  glow.addColorStop(1, '#d8ff9000')
  context.fillStyle = glow
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

export function createPollen({ count = 90, loop }) {
  const random = createRandom(3)
  const grains = Array.from({ length: count }, () => ({
    home: [random.between(-5, 5), random.between(-2.6, 2.6), random.between(-7, 3)],
    reach: [random.between(0.1, 0.5), random.between(0.1, 0.35), random.between(0.1, 0.4)],
    turns: [1, 1, 2].map((turns) => (random() > 0.5 ? turns : -turns)),
    start: [random() * TAU, random() * TAU, random() * TAU]
  }))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(grains.flatMap(({ home }) => home), 3))
  const material = new THREE.PointsMaterial({
    map: createGlow(),
    size: 0.13,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const object = new THREE.Points(geometry, material)
  object.frustumCulled = false

  function update(time) {
    const { position } = geometry.attributes
    grains.forEach(({ home, reach, turns, start }, i) => {
      const [x, y, z] = home.map((value, axis) => value + reach[axis] * Math.sin((time / loop) * TAU * turns[axis] + start[axis]))
      position.setXYZ(i, x, y, z)
    })
    position.needsUpdate = true
  }

  return { object, update }
}
