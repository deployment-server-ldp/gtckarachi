'use client'

import { LazyMotion, domAnimation, m, useScroll, useSpring } from 'framer-motion'
import { useRef } from 'react'

type Step = { title: string; text?: string | null; image?: { url: string; alt: string } | null }

/** Vertical timeline whose red progress line is drawn as the visitor scrolls. */
export const ProcessTimeline = ({ steps }: { steps: Step[] }) => {
  const ref = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })

  return (
    <LazyMotion features={domAnimation}>
      <ol ref={ref} className="relative">
        <div className="absolute bottom-0 left-[1.15rem] top-0 w-px bg-white/10 md:left-1/2" aria-hidden />
        <m.div style={{ scaleY }} className="absolute bottom-0 left-[1.15rem] top-0 w-px origin-top bg-red md:left-1/2" aria-hidden />
        {steps.map((s, i) => {
          const right = i % 2 === 1
          return (
            <li key={i} className="relative grid gap-6 pb-16 pl-14 last:pb-0 md:grid-cols-2 md:gap-20 md:pl-0">
              <span className="absolute left-0 top-0 grid size-[2.3rem] place-items-center rounded-full border border-white/20 bg-ink text-xs font-semibold tabular-nums text-white md:left-1/2 md:-translate-x-1/2">
                {String(i + 1).padStart(2, '0')}
              </span>
              <m.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-15% 0px' }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className={right ? 'md:col-start-2' : 'md:pr-4 md:text-right'}
              >
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-red">Stage {String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-3 text-2xl font-semibold text-white">{s.title}</h3>
                {s.text && <p className={`mt-3 max-w-md text-[0.95rem] leading-relaxed text-white/60 ${right ? '' : 'md:ml-auto'}`}>{s.text}</p>}
              </m.div>
              {s.image && (
                <m.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9 }}
                  className={`relative hidden aspect-[16/10] overflow-hidden rounded-[3px] md:block ${right ? 'md:col-start-1 md:row-start-1' : ''}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image.url} alt={s.image.alt} loading="lazy" className="h-full w-full object-cover" />
                </m.div>
              )}
            </li>
          )
        })}
      </ol>
    </LazyMotion>
  )
}
