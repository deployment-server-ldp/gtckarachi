import * as THREE from 'three'

export type GlobeMarker = { lat: number; lon: number; kind: 'origin' | 'region' }
export type MarkerScreen = { x: number; y: number; front: boolean }

export type GlobeHandle = { dispose: () => void; focus: (index: number | null) => void }

const RADIUS = 1

const toVec = (lat: number, lon: number, r = RADIUS) => {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta))
}

const dotTexture = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.beginPath()
  g.arc(32, 32, 26, 0, Math.PI * 2)
  g.fillStyle = '#fff'
  g.fill()
  return new THREE.CanvasTexture(c)
}

/**
 * Dot-matrix globe. Land points come from src/data/globe-dots.json (packed lat/lon × 100).
 * Markers are projected to screen space every frame so HTML labels (real links) can follow them.
 */
export const createGlobe = (
  canvas: HTMLCanvasElement,
  packed: number[],
  markers: GlobeMarker[],
  onFrame: (screens: MarkerScreen[]) => void,
  quality: 'high' | 'low',
): GlobeHandle => {
  const high = quality === 'high'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 2 : 1.5))
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
  camera.position.set(0, 0, 4.3)

  const globe = new THREE.Group()
  // Start with Pakistan facing the viewer.
  globe.rotation.y = -((67 + 90) * Math.PI) / 180
  globe.rotation.x = 0.32
  scene.add(globe)

  const disposables: { dispose: () => void }[] = []

  // Occluding core so back-side dots read as depth, not noise.
  const core = new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 0.985, 64, 64), new THREE.MeshBasicMaterial({ color: '#0d0d0d' }))
  globe.add(core)
  disposables.push(core.geometry, core.material as THREE.Material)

  // Land dots
  const n = packed.length / 2
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const v = toVec(packed[i * 2] / 100, packed[i * 2 + 1] / 100, RADIUS * 1.002)
    pos.set([v.x, v.y, v.z], i * 3)
  }
  const dotGeo = new THREE.BufferGeometry()
  dotGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dotTex = dotTexture()
  const dotMat = new THREE.PointsMaterial({ size: 0.019, map: dotTex, transparent: true, color: '#ececec', opacity: 0.9, depthWrite: false, alphaTest: 0.3 })
  globe.add(new THREE.Points(dotGeo, dotMat))
  disposables.push(dotGeo, dotTex, dotMat)

  // Fresnel atmosphere (brand red)
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS * 1.09, 64, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color('#C4161C') } },
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      // Back faces: brightest just outside the globe's edge, fading to nothing at the outer shell.
      fragmentShader: `uniform vec3 uColor; varying vec3 vN; void main(){ float i = pow(clamp(-vN.z, 0.0, 1.0), 2.4) * 0.55; gl_FragColor = vec4(uColor * i, i); }`,
    }),
  )
  scene.add(atmo)
  disposables.push(atmo.geometry, atmo.material as THREE.Material)

  // Orbit ring for a sense of scale
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(RADIUS * 1.42, 0.0015, 8, 200),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.14 }),
  )
  ring.rotation.x = Math.PI / 2.25
  scene.add(ring)
  disposables.push(ring.geometry, ring.material as THREE.Material)

  // Markers
  const markerVecs = markers.map((m) => toVec(m.lat, m.lon, RADIUS * 1.01))
  const pulses: THREE.Mesh[] = []
  markers.forEach((m, i) => {
    const color = m.kind === 'origin' ? '#ff2a31' : '#ffffff'
    const dot = new THREE.Mesh(new THREE.CircleGeometry(m.kind === 'origin' ? 0.022 : 0.014, 24), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))
    dot.position.copy(markerVecs[i])
    dot.lookAt(markerVecs[i].clone().multiplyScalar(2))
    globe.add(dot)
    const pulse = new THREE.Mesh(
      new THREE.RingGeometry(0.02, 0.026, 32),
      new THREE.MeshBasicMaterial({ color: m.kind === 'origin' ? '#ff2a31' : '#C4161C', transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    )
    pulse.position.copy(markerVecs[i])
    pulse.lookAt(markerVecs[i].clone().multiplyScalar(2))
    pulse.userData.offset = i * 0.37
    globe.add(pulse)
    pulses.push(pulse)
    disposables.push(dot.geometry, dot.material as THREE.Material, pulse.geometry, pulse.material as THREE.Material)
  })

  // Interaction: drag to spin, inertia, gentle auto-rotation.
  let velY = 0
  let dragging = false
  let lastX = 0
  let lastY = 0
  let focusTarget: number | null = null
  const onDown = (e: PointerEvent) => {
    dragging = true
    focusTarget = null
    lastX = e.clientX
    lastY = e.clientY
    canvas.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    velY = (e.clientX - lastX) * 0.005
    globe.rotation.y += velY
    globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + (e.clientY - lastY) * 0.003, -0.6, 0.9)
    lastX = e.clientX
    lastY = e.clientY
  }
  const onUp = () => {
    dragging = false
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  let visible = true
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) start()
  })
  io.observe(canvas)

  const timer = new THREE.Timer()
  const tmp = new THREE.Vector3()
  const normal = new THREE.Vector3()
  const toCam = new THREE.Vector3()
  const screens: MarkerScreen[] = markers.map(() => ({ x: 0, y: 0, front: false }))
  let raf = 0

  const frame = () => {
    raf = 0
    if (!visible || document.hidden) return
    timer.update()
    const dt = Math.min(timer.getDelta(), 0.05)
    const t = timer.getElapsed()
    if (!dragging) {
      if (focusTarget !== null) {
        // Turn the chosen marker towards the viewer.
        const m = markers[focusTarget]
        const targetY = -((m.lon + 90) * Math.PI) / 180
        let diff = targetY - globe.rotation.y
        diff = Math.atan2(Math.sin(diff), Math.cos(diff))
        globe.rotation.y += diff * Math.min(1, dt * 3)
        globe.rotation.x += (THREE.MathUtils.clamp((m.lat * Math.PI) / 180, -0.6, 0.9) - globe.rotation.x) * Math.min(1, dt * 3)
      } else {
        velY *= 0.95
        globe.rotation.y += velY + dt * 0.06
      }
    }
    ring.rotation.z += dt * 0.05
    pulses.forEach((p) => {
      const k = (t * 0.6 + (p.userData.offset as number)) % 1
      p.scale.setScalar(1 + k * 2.6)
      ;(p.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9
    })

    globe.updateMatrixWorld()
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    markerVecs.forEach((v, i) => {
      tmp.copy(v).applyMatrix4(globe.matrixWorld)
      normal.copy(tmp).normalize()
      toCam.copy(camera.position).sub(tmp).normalize()
      screens[i].front = normal.dot(toCam) > 0.12
      tmp.project(camera)
      screens[i].x = (tmp.x * 0.5 + 0.5) * w
      screens[i].y = (-tmp.y * 0.5 + 0.5) * h
    })
    onFrame(screens)
    renderer.render(scene, camera)
    start()
  }
  function start() {
    if (!raf) raf = requestAnimationFrame(frame)
  }
  const onVis = () => {
    if (!document.hidden) {
      timer.reset()
      start()
    }
  }
  document.addEventListener('visibilitychange', onVis)
  start()

  return {
    focus: (i) => {
      focusTarget = i
    },
    dispose: () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
    },
  }
}
