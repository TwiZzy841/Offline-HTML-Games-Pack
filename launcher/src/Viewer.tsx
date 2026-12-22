import { useState, useEffect, useRef } from 'react'
import {
  Box3,
  DoubleSide,
  Group,
  Mesh,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
  ACESFilmicToneMapping,
  HemisphereLight,
  DirectionalLight,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Pause,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { piece, collection, type Id } from './exhibits'

function dispose(object: Group) {
  object.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose()
      for (const m of [o.material].flat()) m.dispose()
    }
  })
}

type Stage = ReturnType<typeof setup>
function setup(canvas: HTMLCanvasElement, failed: () => void) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.05, 60)
  const generator = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = generator.fromScene(room, 0.035)
  scene.environment = env.texture
  room.dispose()
  generator.dispose()
  const softbox = new DirectionalLight(0xfff9f2, 1.9)
  softbox.position.set(-5, 7, 3)
  const rim = new DirectionalLight(0xc3deff, 2.1)
  rim.position.set(1, 4, -5)
  scene.add(softbox, rim, new HemisphereLight(0xe4eeff, 0xd1d7ed, 0.73))
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.085
  controls.autoRotateSpeed = 1.15
  controls.minDistance = 1.65
  controls.maxDistance = 10
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  let model: Group | undefined,
    token = 0,
    frame = 0,
    last = 0
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!h || !w) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  function loop(t: number) {
    frame = requestAnimationFrame(loop)
    if (!model || document.hidden) return
    const dt = Math.min(0.05, (t - last) / 1000)
    if (controls.update(dt) || last === 0 || dirty)
      renderer.render(scene, camera)
    last = t
    dirty = false
  }
  let dirty = true
  const invalidate = () => {
    dirty = true
  }
  controls.addEventListener('change', invalidate)
  const redraw = new ResizeObserver(invalidate)
  redraw.observe(canvas)
  canvas.addEventListener('webglcontextlost', failed)
  frame = requestAnimationFrame(loop)
  return {
    controls,
    zoom(factor: number) {
      camera.position.multiplyScalar(factor)
      controls.update()
    },
    load(id: Id, ready: () => void) {
      const n = ++token
      const { src, yaw, elev } = piece(id)
      loader.load(
        src,
        (data) => {
          if (n !== token) {
            dispose(data.scene)
            return
          }
          if (model) {
            scene.remove(model)
            dispose(model)
          }
          model = data.scene
          const { center, radius } = new Box3()
            .setFromObject(model)
            .getBoundingSphere(new Sphere())
          const s = 1 / Math.max(radius, 0.001)
          model.scale.multiplyScalar(s)
          model.position.sub(center.multiplyScalar(s))
          model.traverse((o) => {
            if (o instanceof Mesh)
              for (const m of [o.material].flat()) m.side = DoubleSide
          })
          scene.add(model)
          const rad = Math.PI / 180
          controls.reset()
          camera.position.setFromSphericalCoords(
            4.85 / Math.min(1, camera.aspect),
            (90 - elev) * rad,
            yaw * rad,
          )
          camera.lookAt(new Vector3())
          controls.update()
          controls.saveState()
          last = 0
          ready()
        },
        undefined,
        () => {
          if (n === token) failed()
        },
      )
    },
    stop() {
      ++token
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', failed)
      observer.disconnect()
      redraw.disconnect()
      controls.dispose()
      if (model) dispose(model)
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

export default function Viewer({
  initial,
  close,
  motion,
}: {
  initial: Id
  close: () => void
  motion: boolean
}) {
  const [id, select] = useState(initial)
  const [spin, setSpin] = useState(motion)
  const [status, setStatus] = useState('loading')
  const stage = useRef<Stage | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const item = piece(id)
  const i = collection.indexOf(id)
  function next(delta: number) {
    select(
      (old) =>
        collection[
          (collection.indexOf(old) + delta + collection.length) %
            collection.length
        ],
    )
  }
  useEffect(() => {
    try {
      const s = setup(canvas.current!, () => setStatus('failed'))
      stage.current = s
      return () => {
        stage.current = null
        s.stop()
      }
    } catch {
      setStatus('failed')
    }
  }, [])
  useEffect(() => {
    if (!stage.current) return
    setStatus('loading')
    stage.current.load(id, () => setStatus('ready'))
  }, [id])
  useEffect(() => {
    if (stage.current) stage.current.controls.autoRotate = spin
  }, [spin])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next(1)
      if (e.key === 'ArrowLeft') next(-1)
      if (e.key === '+' || e.key === 'ArrowUp') stage.current?.zoom(0.87)
      if (e.key === '-' || e.key === 'ArrowDown') stage.current?.zoom(1.15)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div
      className="viewer"
      style={{
        background:
          'radial-gradient(ellipse at 56% 38%, ' +
          item.color +
          ', #101623 82%)',
      }}
    >
      <canvas
        ref={canvas}
        aria-label={item.title}
        style={{ opacity: status === 'ready' ? 1 : 0 }}
      />
      {status === 'failed' && <img src={item.photo} alt={item.title} />}
      <div className="viewTitle">
        <div>
          <small>
            Galerie 3D　{String(i + 1).padStart(2, '0')} / {collection.length}
          </small>
          <h2>{item.title}</h2>
        </div>
        <button title="Fermer" onClick={close}>
          <X />
        </button>
      </div>
      <button
        className="vleft"
        title="Modèle précédent"
        onClick={() => next(-1)}
      >
        <ChevronLeft />
      </button>
      <button className="vright" title="Modèle suivant" onClick={() => next(1)}>
        <ChevronRight />
      </button>
      <div className="viewBottom">
        {status === 'failed' ? (
          <p>Vue fixe · La 3D est indisponible sur cet appareil.</p>
        ) : (
          <>
            <div className="tools">
              <button
                title={spin ? 'Mettre en pause' : 'Faire tourner'}
                onClick={() => setSpin(!spin)}
              >
                {spin ? <Pause /> : <Play />}
              </button>
              <button
                title="Zoom arrière"
                onClick={() => stage.current?.zoom(1.15)}
              >
                <ZoomOut />
              </button>
              <button
                title="Zoom avant"
                onClick={() => stage.current?.zoom(0.87)}
              >
                <ZoomIn />
              </button>
              <button
                title="Vue initiale"
                onClick={() => stage.current?.controls.reset()}
              >
                <RotateCcw />
              </button>
            </div>
            <p role="status">
              {status === 'loading'
                ? 'Chargement…'
                : 'Fais glisser pour tourner · Utilise la molette pour zoomer'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
