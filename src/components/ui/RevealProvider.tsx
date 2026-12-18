'use client'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** One shared IntersectionObserver reveals every [data-reveal] element as it enters the viewport. */
export const RevealProvider = () => {
  const pathname = usePathname()
  useEffect(() => {
    document.documentElement.classList.add('js')
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)'))
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [pathname])
  return null
}
