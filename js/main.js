import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const FLIGHT_TIME = 3 // seconds from one section to the next
const FLAP_SPEED = 0.6 // 1 = the speed recorded in the model
const WIDE_SCREEN = 16 / 9 // narrower screens pull the butterfly towards the centre

// Where the butterfly is while each section is on screen.
const POSES = {
  section1: { position: [0, 0, -5], rotation: [-0.5, -0.5, 0] },
  section2: { position: [2, -1, 0], rotation: [-0.5, 0.5, 0.5] },
  section3: { position: [1, 0, -5], rotation: [1, -3, 0] },
  section4: { position: [-2, 0, -5], rotation: [-0.3, 0, 0] }
}

const sections = document.querySelectorAll('.section')

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(15, 1, 0.1, 1000)
camera.position.z = 13

const renderer = new THREE.WebGLRenderer({ alpha: true })
document.getElementById('scene').append(renderer.domElement)

scene.add(new THREE.AmbientLight(0xffffff, 3))

const topLight = new THREE.DirectionalLight(0xffffff, 1)
topLight.position.set(500, 500, 500)
scene.add(topLight)

let butterfly
let mixer
let currentSection
let flight

// The last section whose top has come into view.
function findSection() {
  let id = sections[0].id
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= window.innerHeight - 100) id = section.id
  }
  return id
}

function flyTo(id) {
  currentSection = id
  const [x, y, z] = POSES[id].position
  flight = {
    time: 0,
    fromPosition: butterfly.position.clone(),
    toPosition: new THREE.Vector3(x * Math.min(1, camera.aspect / WIDE_SCREEN), y, z),
    fromRotation: new THREE.Vector3().setFromEuler(butterfly.rotation),
    toRotation: new THREE.Vector3(...POSES[id].rotation)
  }
}

const rotation = new THREE.Vector3()

function moveButterfly(delta) {
  if (!flight) return
  flight.time = Math.min(flight.time + delta, FLIGHT_TIME)
  const progress = Math.sin((flight.time / FLIGHT_TIME) * (Math.PI / 2)) // ease out
  butterfly.position.lerpVectors(flight.fromPosition, flight.toPosition, progress)
  butterfly.rotation.setFromVector3(rotation.lerpVectors(flight.fromRotation, flight.toRotation, progress))
  if (flight.time === FLIGHT_TIME) flight = null
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  if (butterfly) flyTo(findSection())
}

window.addEventListener('resize', resize)
resize()

window.addEventListener('scroll', () => {
  if (!butterfly) return
  const id = findSection()
  if (id !== currentSection) flyTo(id)
}, { passive: true })

const clock = new THREE.Clock()

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.1) // no jump after the tab was in the background
  mixer?.update(delta * FLAP_SPEED)
  moveButterfly(delta)
  renderer.render(scene, camera)
})

try {
  const gltf = await new GLTFLoader().loadAsync('assets/butterfly.glb')
  butterfly = gltf.scene
  scene.add(butterfly)
  mixer = new THREE.AnimationMixer(butterfly)
  mixer.clipAction(gltf.animations[0]).play()
  flyTo(findSection())
} catch (error) {
  console.error('Could not load the butterfly:', error)
}
