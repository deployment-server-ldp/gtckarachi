import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type ScenePack = {
  name: string
  series: string
  accent: string
  image: { url: string } | null
  /** photo: the image is shown as-is on a floating plate. pack: flat front artwork on a 3D pack. */
  presentation?: 'photo' | 'pack'
}

export type PackSceneOptions = {
  /** carousel: packs on an arc driven by setProgress(); viewer: one pack the visitor can rotate. */
  mode: 'carousel' | 'viewer'
  quality: 'high' | 'low'
}

export type PackSceneHandle = {
  setProgress: (v: number) => void
  setPointer: (x: number, y: number) => void
  dispose: () => void
}

const PACK_W = 1
const PACK_D = 0.36
const DEFAULT_ASPECT = 7 / 5

/** Procedural face used only while no artwork has been uploaded. Clearly labelled as pending. */
const placeholderFace = (p: ScenePack) => {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round(512 * DEFAULT_ASPECT)
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, c.width, c.height)
  grad.addColorStop(0, '#2a2a2a')
  grad.addColorStop(0.55, '#151515')
  grad.addColorStop(1, '#0b0b0b')
  g.fillStyle = grad
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = p.accent
  g.fillRect(0, 0, c.width, c.height * 0.2)
  g.fillStyle = 'rgba(255,255,255,0.22)'
  g.fillRect(c.width * 0.14, c.height * 0.36, c.width * 0.72, 2)
  g.textAlign = 'center'
  g.fillStyle = 'rgba(255,255,255,0.9)'
  g.font = '600 44px Poppins, system-ui, sans-serif'
  g.fillText(p.name.toUpperCase(), c.width / 2, c.height * 0.45)
  g.fillStyle = 'rgba(255,255,255,0.45)'
  g.font = '500 22px Poppins, system-ui, sans-serif'
  g.fillText(p.series.toUpperCase(), c.width / 2, c.height * 0.51)
  g.fillStyle = 'rgba(255,255,255,0.3)'
  g.font = '500 18px Poppins, system-ui, sans-serif'
  g.fillText('ARTWORK PENDING UPLOAD', c.width / 2, c.height * 0.9)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Soft round sprite for embers and the floor shadow. */
const radialTexture = (inner: string, outer: string) => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, inner)
  grad.addColorStop(1, outer)
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Wispy fog texture built from layered soft circles, faded to nothing at the edges (no hard borders). */
const fogTexture = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  for (let i = 0; i < 40; i++) {
    const x = 128 + (Math.random() - 0.5) * 110
    const y = 128 + (Math.random() - 0.5) * 110
    const r = 24 + Math.random() * 44
    const grad = g.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, 'rgba(255,255,255,0.06)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
  }
  // Edge falloff
  g.globalCompositeOperation = 'destination-in'
  const mask = g.createRadialGradient(128, 128, 20, 128, 128, 128)
  mask.addColorStop(0, 'rgba(0,0,0,1)')
  mask.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = mask
  g.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

export const supportsWebGL = () => {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Cinematic product stage.
 * Uploaded artwork is shown exactly as supplied: it is drawn on the pack front with an unlit,
 * non-tone-mapped material, and the pack is sized to the image's own aspect ratio (never cropped or stretched).
 */
export const createPackScene = (canvas: HTMLCanvasElement, packs: ScenePack[], opts: PackSceneOptions): PackSceneHandle => {
  const high = opts.quality === 'high'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: high, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1.25))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex
  scene.environmentIntensity = 0.35

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
  camera.position.set(0, 0.15, opts.mode === 'viewer' ? 4.4 : 5.2)

  // Lighting: cool key, accent rim (follows the active product), warm low fill.
  const key = new THREE.DirectionalLight('#ffffff', 2.2)
  key.position.set(-2.5, 3, 4)
  const rim = new THREE.PointLight('#C4161C', 26, 12, 1.6)
  rim.position.set(2.4, 1.2, -1.6)
  const rim2 = new THREE.PointLight('#C4161C', 10, 10, 1.8)
  rim2.position.set(-2.6, -0.8, -1.2)
  const fill = new THREE.HemisphereLight('#ffffff', '#1a0b0b', 0.35)
  scene.add(key, rim, rim2, fill)

  const loader = new THREE.TextureLoader()
  loader.setCrossOrigin('anonymous')
  const disposables: { dispose: () => void }[] = [envTex, pmrem]

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#141414',
    roughness: 0.38,
    metalness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
  })
  disposables.push(bodyMat)

  type PackObj = { group: THREE.Group; body: THREE.Mesh; face: THREE.Mesh; accent: THREE.Color; flat: { v: boolean } }
  const objs: PackObj[] = packs.map((p) => {
    const group = new THREE.Group()
    const flat = { v: false }
    const h = PACK_W * DEFAULT_ASPECT
    const bodyGeo = new RoundedBoxGeometry(PACK_W, h, PACK_D, 4, 0.035)
    const body = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(bodyGeo, bodyMat)
    const faceGeo = new THREE.PlaneGeometry(PACK_W, h)
    const placeholder = placeholderFace(p)
    const faceMat = new THREE.MeshStandardMaterial({ map: placeholder, roughness: 0.45, metalness: 0.1 })
    const face = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(faceGeo, faceMat)
    face.position.z = PACK_D / 2 + 0.002
    group.add(body, face)
    // Thin accent seam around the pack — a lighting cue, not part of the artwork.
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(PACK_W + 0.004, 0.012, PACK_D + 0.004),
      new THREE.MeshBasicMaterial({ color: p.accent, toneMapped: false }),
    )
    seam.position.y = -h / 2 + 0.06
    group.add(seam)
    disposables.push(bodyGeo, faceGeo, faceMat, placeholder, seam.geometry, seam.material as THREE.Material)

    if (p.image?.url) {
      loader.load(
        p.image.url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
          const img = tex.image as { width: number; height: number }
          const aspect = img.height / img.width
          // Resize the pack to the artwork's proportions so nothing is cropped or stretched.
          const newH = PACK_W * aspect
          body.geometry.dispose()
          body.geometry = new RoundedBoxGeometry(PACK_W, newH, PACK_D, 4, 0.035)
          face.geometry.dispose()
          face.geometry = new THREE.PlaneGeometry(PACK_W, newH)
          seam.position.y = -newH / 2 + 0.06
          seam.visible = false
          if (p.presentation !== 'pack') {
            // Photo of a pack: show the picture itself, with no box around it.
            body.visible = false
            face.position.z = 0
            flat.v = true
          }
          const exact = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true })
          ;(face.material as THREE.Material).dispose()
          face.material = exact
          disposables.push(tex, exact, body.geometry, face.geometry)
        },
        undefined,
        () => {
          /* keep the placeholder if the image cannot be loaded */
        },
      )
    }
    scene.add(group)
    return { group, body, face, accent: new THREE.Color(p.accent), flat }
  })

  // Floor shadow
  const shadowTex = radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)')
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -1.08
  scene.add(shadow)
  disposables.push(shadowTex, shadow.geometry, shadow.material as THREE.Material)

  // Embers: slow rising sparks.
  const EMBERS = high ? 420 : 140
  const emberGeo = new THREE.BufferGeometry()
  const pos = new Float32Array(EMBERS * 3)
  const speed = new Float32Array(EMBERS)
  for (let i = 0; i < EMBERS; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 9
    pos[i * 3 + 1] = (Math.random() - 0.5) * 5
    pos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1
    speed[i] = 0.08 + Math.random() * 0.25
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const emberTex = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)')
  const emberMat = new THREE.PointsMaterial({
    size: high ? 0.045 : 0.06,
    map: emberTex,
    color: '#ff5a3c',
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const embers = new THREE.Points(emberGeo, emberMat)
  scene.add(embers)
  disposables.push(emberGeo, emberTex, emberMat)

  // Drifting fog planes
  const fogTex = fogTexture()
  const fogs: THREE.Mesh[] = []
  for (let i = 0; i < (high ? 7 : 3); i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 6),
      new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }),
    )
    m.position.set((Math.random() - 0.5) * 6, -0.6 + Math.random() * 1.2, -2 - Math.random() * 2)
    m.rotation.z = Math.random() * Math.PI
    scene.add(m)
    fogs.push(m)
    disposables.push(m.geometry, m.material as THREE.Material)
  }
  disposables.push(fogTex)

  // ── State ───────────────────────────────────────────────────
  let progress = 0
  let smoothProgress = 0
  const pointer = new THREE.Vector2()
  const smoothPointer = new THREE.Vector2()
  const accentNow = new THREE.Color(packs[0]?.accent || '#C4161C')

  // Viewer: drag to rotate with inertia.
  let rotY = -0.35
  let rotX = 0
  let velY = 0
  let dragging = false
  let lastX = 0
  let lastY = 0
  const onDown = (e: PointerEvent) => {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    canvas.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - lastX
    const dy = e.clientY - lastY
    lastX = e.clientX
    lastY = e.clientY
    velY = dx * 0.008
    rotY += velY
    rotX = THREE.MathUtils.clamp(rotX + dy * 0.004, -0.45, 0.45)
  }
  const onUp = () => {
    dragging = false
  }
  if (opts.mode === 'viewer') {
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
  }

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

  // Render only while on screen and the tab is visible.
  let visible = true
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible) start()
  })
  io.observe(canvas)

  const timer = new THREE.Timer()
  let raf = 0
  const frame = () => {
    raf = 0
    if (!visible || document.hidden) return
    timer.update()
    const dt = Math.min(timer.getDelta(), 0.05)
    const t = timer.getElapsed()
    smoothProgress += (progress - smoothProgress) * Math.min(1, dt * 7)
    smoothPointer.lerp(pointer, Math.min(1, dt * 4))

    if (opts.mode === 'carousel') {
      objs.forEach((o, i) => {
        const d = i - smoothProgress
        const ad = Math.abs(d)
        o.group.visible = ad < 2.6
        o.group.position.set(d * 1.6, Math.sin(t * 0.9 + i) * 0.04 - ad * 0.05, -ad * 1.25)
        const k = o.flat.v ? 0.35 : 1
        o.group.rotation.set(
          (0.04 + (ad < 0.5 ? smoothPointer.y * 0.18 : 0)) * k,
          (-d * 0.62 + Math.sin(t * 0.5 + i) * 0.05 + (ad < 0.5 ? smoothPointer.x * 0.35 : 0)) * k,
          Math.sin(t * 0.7 + i) * 0.015,
        )
        const s = 1 - Math.min(ad, 2) * 0.12
        o.group.scale.setScalar(s)
      })
      const idx = Math.max(0, Math.min(objs.length - 1, Math.round(smoothProgress)))
      accentNow.lerp(objs[idx]?.accent ?? accentNow, Math.min(1, dt * 3))
      camera.position.x = smoothPointer.x * 0.25
      camera.position.y = 0.15 + smoothPointer.y * 0.12
      camera.lookAt(0, 0, 0)
    } else {
      const o = objs[0]
      if (o) {
        if (!dragging) {
          velY *= 0.94
          rotY += velY + (o.flat.v ? 0 : dt * 0.18)
          rotX *= 0.96
        }
        if (o.flat.v) {
          // A photo has no back: allow a gentle tilt only, easing back to the front.
          rotY = THREE.MathUtils.clamp(rotY, -0.5, 0.5)
          if (!dragging) rotY *= 0.97
          o.group.rotation.set(rotX * 0.6, rotY + Math.sin(t * 0.6) * 0.04, 0)
        } else {
          o.group.rotation.set(rotX, rotY, 0)
        }
        o.group.position.y = Math.sin(t * 0.9) * 0.05
        accentNow.copy(o.accent)
      }
    }

    rim.color.copy(accentNow)
    rim2.color.copy(accentNow)
    emberMat.color.copy(accentNow).lerp(new THREE.Color('#ffb199'), 0.35)

    const arr = emberGeo.attributes.position.array as Float32Array
    for (let i = 0; i < EMBERS; i++) {
      arr[i * 3 + 1] += speed[i] * dt
      arr[i * 3] += Math.sin(t * 0.6 + i) * 0.0015
      if (arr[i * 3 + 1] > 2.6) arr[i * 3 + 1] = -2.6
    }
    emberGeo.attributes.position.needsUpdate = true
    fogs.forEach((f, i) => {
      f.rotation.z += dt * (0.02 + i * 0.004) * (i % 2 ? 1 : -1)
      f.position.x += Math.sin(t * 0.1 + i) * 0.0015
    })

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
    setProgress: (v) => {
      progress = v
    },
    setPointer: (x, y) => pointer.set(x, y),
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
