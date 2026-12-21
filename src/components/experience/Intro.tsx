/**
 * Opening title sequence, shown once per browser session.
 * Server-rendered and driven by CSS, so it never flashes in late and always clears itself,
 * even without JavaScript. The inline script hides it on repeat visits and for reduced motion.
 */
const SKIP_SCRIPT = `try{var d=document.documentElement;if(sessionStorage.getItem('gtk-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('intro-skip')}else{sessionStorage.setItem('gtk-intro','1')}}catch(e){document.documentElement.classList.add('intro-skip')}`

export const Intro = ({ siteName, tagline }: { siteName: string; tagline?: string | null }) => {
  const words = (siteName || 'General Tobacco Karachi').split(' ')
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div className="intro fixed inset-0 z-[150] flex flex-col justify-between bg-[#0b0b0b] p-6 text-white lg:p-12" aria-hidden>
        <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.35em] text-white/45">
          <span>Karachi · Pakistan</span>
          <span className="intro-count tabular-nums" />
        </div>
        <div>
          <p className="text-[clamp(2.6rem,9vw,9rem)] font-semibold leading-[0.9] tracking-[-0.045em]">
            {words.map((w, i) => (
              <span key={i} className="intro-line block overflow-hidden">
                <span className="block" style={{ animationDelay: `${120 + i * 110}ms` }}>
                  {w}
                  {i === words.length - 1 && <span className="text-red">.</span>}
                </span>
              </span>
            ))}
          </p>
          {tagline && <p className="intro-tag mt-6 text-xs uppercase tracking-[0.4em] text-white/55">{tagline}</p>}
        </div>
        <div className="relative h-px w-full overflow-hidden bg-white/10">
          <div className="intro-bar absolute inset-0 origin-left bg-red" />
        </div>
      </div>
    </>
  )
}
