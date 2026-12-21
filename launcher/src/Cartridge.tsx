import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as THREE from 'three'
import { gsap } from 'gsap'
import model from './cart.glb?url'

const webgl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
})()

// The printed label uses its original sRGB colours with a moving foil highlight.
const vertexShader = `
  varying vec2 tex;
  void main() {
    tex = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`
const fragmentShader = `
  uniform sampler2D cover;
  uniform float tilt;
  varying vec2 tex;
  void main() {
    vec2 p = abs(tex - .5) - .46;
    float edge = length(max(p,0.)) - .04;
    if (edge > 0.) discard;
    vec3 ink = texture2D(cover, tex).rgb;
    float beam = 1. - smoothstep(.0,.24,abs(tex.x + .55 * tex.y - tilt));
    gl_FragColor = vec4(ink + beam * vec3(.105,.09,.13),1.);
    #include <colorspace_fragment>
  }`

type Props = { cover: string; motion: boolean }
function Model({
  cover,
  motion,
  drag,
}: Props & { drag: { angle: number; down: boolean } }) {
  const { scene } = useLoader(GLTFLoader, model)
  const group = useRef<THREE.Group>(null)
  const spin = useRef({ value: 0 })
  const [foil] = useState(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { cover: { value: null }, tilt: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
  )
  useEffect(() => {
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      if (obj.name === 'Cover') obj.material = foil
      if (['Ink', 'Power'].includes(obj.material.name)) {
        obj.material.emissive.copy(obj.material.color)
        obj.material.emissiveIntensity = 0.72
      }
    })
    return () => foil.dispose()
  }, [scene, foil])
  useEffect(() => {
    let cancelled = false
    const tex = new THREE.TextureLoader().load(cover, (t) => {
      if (cancelled) return
      t.flipY = false
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
      if (motion && foil.uniforms.cover.value)
        gsap.fromTo(
          spin.current,
          { value: -0.75 },
          { value: 0, duration: 0.58, ease: 'power3.out', overwrite: true },
        )
      foil.uniforms.cover.value = t
    })
    const rotation = spin.current
    return () => {
      cancelled = true
      gsap.killTweensOf(rotation)
      rotation.value = 0
      tex.dispose()
    }
  }, [cover, motion, foil])
  useFrame(({ clock, pointer }, dt) => {
    const o = group.current!
    const time = motion ? clock.elapsedTime : 0
    if (!drag.down) drag.angle = THREE.MathUtils.damp(drag.angle, 0, 6, dt)
    o.position.y = 0.065 * Math.sin(time * 1.52)
    o.rotation.x =
      -0.11 + 0.045 * Math.cos(time) - (motion ? pointer.y * 0.1 : 0)
    o.rotation.z = -0.155 + 0.023 * Math.sin(time)
    o.rotation.y =
      -0.32 +
      0.07 * Math.sin(time * 0.85) +
      drag.angle +
      spin.current.value +
      (motion ? pointer.x * 0.14 : 0)
    foil.uniforms.tilt.value = 0.37 + 1.6 * (o.rotation.y + 0.36)
  })
  return (
    <group ref={group}>
      <primitive object={scene} dispose={null} />
    </group>
  )
}

export default function Cartridge({ cover, motion }: Props) {
  const drag = useRef({ angle: 0, down: false, start: 0 })
  const [lost, setLost] = useState(false)
  const fallback = (
    <div className="flat">
      <b>▰ ARCADE</b>
      <img alt="" src={cover} />
    </div>
  )
  return (
    <div
      className="cartridge"
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        Object.assign(drag.current, { down: true, start: e.clientX })
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (d.down) d.angle = (e.clientX - d.start) * 0.018
      }}
      onLostPointerCapture={() => {
        drag.current.down = false
      }}
    >
      {webgl && !lost ? (
        <Canvas
          camera={{ position: [0, 0, 8.5], fov: 31 }}
          dpr={[1, 1.8]}
          gl={{ alpha: true, antialias: true }}
          fallback={fallback}
          onCreated={({ gl }) =>
            gl.domElement.addEventListener('webglcontextlost', () =>
              setLost(true),
            )
          }
        >
          <hemisphereLight args={['#fff2ff', '#76649b', 1.45]} />
          <directionalLight position={[4, 5, 5]} intensity={2.25} />
          <directionalLight
            color="#ff70f7"
            position={[-5, 2, -2]}
            intensity={4.9}
          />
          <directionalLight
            color="#998aff"
            position={[4, -1, 0]}
            intensity={3.6}
          />
          <Model cover={cover} motion={motion} drag={drag.current} />
        </Canvas>
      ) : (
        fallback
      )}
    </div>
  )
}
