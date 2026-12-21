'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Desktop: the section pins and vertical scrolling moves the track sideways (GSAP ScrollTrigger),
 * with a progress line. Touch / small screens / reduced motion: a native swipe row with snap points.
 */
export const HorizontalGallery = ({ children, header }: { children: ReactNode; header: ReactNode }) => {
  const section = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = section.current
    const mq = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)')
    if (!mq.matches) return
    let ctx: { revert: () => void } | undefined
    let cancelled = false
    ;(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      if (cancelled || !section.current || !track.current) return
      gsap.registerPlugin(ScrollTrigger)
      section.current.dataset.pinned = ''
      ctx = gsap.context(() => {
        const distance = () => Math.max(0, (track.current?.scrollWidth ?? 0) - window.innerWidth)
        gsap.to(track.current, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section.current,
            start: 'top top',
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            refreshPriority: 1,
            onUpdate: (st) => {
              if (bar.current) bar.current.style.transform = `scaleX(${st.progress})`
            },
          },
        })
      }, section)
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })()
    return () => {
      cancelled = true
      ctx?.revert()
      if (el) delete el.dataset.pinned
    }
  }, [])

  return (
    <section ref={section} className="group/gal relative overflow-hidden bg-[#0b0b0b] py-24 text-white lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:pb-6 lg:pt-24" aria-labelledby="brands-heading">
      <div className="container-site relative z-10 mb-12 lg:mb-10">{header}</div>
      <div
        ref={track}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.25rem,4vw,3rem)] pb-4 [scrollbar-width:none] lg:snap-none lg:gap-6 lg:overflow-visible lg:pb-0 lg:will-change-transform [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <div className="container-site mt-8 hidden lg:block">
        <div className="relative h-px w-full bg-white/10">
          <div ref={bar} className="absolute inset-0 origin-left bg-red" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>
    </section>
  )
}
