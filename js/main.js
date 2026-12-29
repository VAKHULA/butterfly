import * as THREE from 'three'
import { createButterfly, FLIGHT_LOOP } from './butterfly.js'
import { createJungle } from './jungle.js'
import { createPollen } from './pollen.js'

const AGILITY = 2.1 // how fast the butterfly gets to the next section
const WIDE_SCREEN = 16 / 9 // narrower screens pull the butterfly towards the centre

// Where the butterfly is while each section is on screen.
const POSES = {
  section1: { position: [1.1, -0.1, -5], rotation: [0.95, 2.75, 0] },
  section2: { position: [-1.4, -0.2, -3.6], rotation: [0.55, 0.5, 0.15] },
  section3: { position: [1.2, 0, -4], rotation: [1.05, 3.6, 0] },
  section4: { position: [-1.3, 0, -4], rotation: [0.35, 0.95, 0.1] }
}

const sections = document.querySelectorAll('.section')
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const jungle = createJungle()

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(15, 1, 0.1, 1000)
camera.position.z = 13

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
document.getElementById('scene').append(renderer.domElement)

// Light of the forest: green from all sides, the sun from above, a cool edge from behind
scene.add(new THREE.HemisphereLight(0xe6fff2, 0x31553c, 2.6))
const sun = new THREE.DirectionalLight(0xfff1d0, 3.4)
sun.position.set(-2, 5, 4)
const edge = new THREE.DirectionalLight(0x9fe8ff, 1.6)
edge.position.set(3, 2, -4)
scene.add(sun, edge)

const butterfly = createButterfly()
const pollen = createPollen({ loop: FLIGHT_LOOP })
scene.add(butterfly.object, pollen.object)

// The last section whose top has come into view.
function findSection() {
  let id = sections[0].id
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= window.innerHeight * 0.6) id = section.id
  }
  return id
}

// 1 on wide screens, less on narrow ones
const narrow = () => Math.min(1, camera.aspect / WIDE_SCREEN)

const flight = {
  position: new THREE.Vector3(),
  rotation: new THREE.Vector3(),
  speed: new THREE.Vector3(),
  turn: new THREE.Vector3(),
  toPosition: new THREE.Vector3(),
  toRotation: new THREE.Vector3()
}

function chooseTarget() {
  const { position, rotation } = POSES[findSection()]
  const [x, y, z] = position
  flight.toPosition.set(x * narrow() ** 1.5, y, z)
  flight.toRotation.set(...rotation)
}

// Pulls a value to its target like a soft spring: no sudden start or stop.
const pull = new THREE.Vector3()

function follow(value, speed, target, delta) {
  pull.subVectors(target, value).multiplyScalar(AGILITY ** 2)
  pull.addScaledVector(speed, -2 * AGILITY)
  speed.addScaledVector(pull, delta)
  value.addScaledVector(speed, delta)
}

function moveButterfly(delta) {
  follow(flight.position, flight.speed, flight.toPosition, delta)
  follow(flight.rotation, flight.turn, flight.toRotation, delta)
  const { object } = butterfly
  object.position.copy(flight.position)
  object.rotation.setFromVector3(flight.rotation)
  object.rotation.z -= flight.speed.x * 0.12 // leans into the turn
}

function readProgress() {
  const distance = document.documentElement.scrollHeight - window.innerHeight
  return calm.matches || distance <= 0 ? 0 : Math.min(Math.max(window.scrollY / distance, 0), 1)
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  butterfly.object.scale.setScalar(0.55 + 0.45 * narrow())
  chooseTarget()
}

let repaint
window.addEventListener('resize', () => {
  resize()
  clearTimeout(repaint)
  repaint = setTimeout(jungle.paint, 200) // once, when the size stops changing
})
window.addEventListener('scroll', chooseTarget, { passive: true })

resize()
flight.position.copy(flight.toPosition)
flight.rotation.copy(flight.toRotation)

let progress = readProgress()
let time = 0
let last = performance.now()

renderer.setAnimationLoop((now) => {
  const delta = Math.min(Math.max(now - last, 0) / 1000, 0.1) // no jump after the tab was in the background
  last = now
  time = (time + delta) % FLIGHT_LOOP

  progress += (readProgress() - progress) * (1 - Math.exp(-delta * 9))
  jungle.scroll(progress)
  butterfly.update(time)
  pollen.update(time)
  moveButterfly(delta)
  renderer.render(scene, camera)
})
