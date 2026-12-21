'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import type { PackSceneHandle, ScenePack } from '../three/packScene'

/**
 * Interactive product stage: drag to rotate (photos tilt only), with embers and accent lighting.
 * The server-rendered image (children) is shown first and stays as the fallback.
 */
export const ProductViewer = ({ pack, enabled, children }: { pack: ScenePack; enabled: boolean; children: ReactNode }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<PackSceneHandle | null>(null)
  const [ready, setReady] = useState(false)
  const packKey = JSON.stringify(pack)

  useEffect(() => {
    if (!enabled || !canvas.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let disposed = false
    ;(async () => {
      const mod = await import('../three/packScene')
      if (disposed || !canvas.current || !mod.supportsWebGL()) return
      const mobile = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) < 6
      scene.current = mod.createPackScene(canvas.current, [JSON.parse(packKey) as ScenePack], { mode: 'viewer', quality: mobile ? 'low' : 'high' })
      setReady(true)
    })()
    return () => {
      disposed = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [enabled, packKey])

  return (
    <div className="relative mx-auto aspect-square max-w-xl">
      <div className={ready ? 'opacity-0 transition-opacity duration-700' : 'transition-opacity duration-700'}>{children}</div>
      {enabled && (
        <canvas
          ref={canvas}
          className={`absolute -inset-[8%] h-[116%] w-[116%] touch-pan-y transition-opacity duration-1000 [mask-image:radial-gradient(ellipse_50%_50%_at_center,black_60%,transparent_100%)] ${ready ? 'cursor-grab opacity-100 active:cursor-grabbing' : 'opacity-0'}`}
          aria-hidden
        />
      )}
      {ready && (
        <p className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.62rem] uppercase tracking-[0.3em] text-white/40">
          Drag to explore
        </p>
      )}
    </div>
  )
}
