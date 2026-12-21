import { Fragment } from 'react'

/**
 * Splits a heading into masked words for kinetic reveals.
 * The words stay real text inside the heading, so screen readers and search engines read the sentence normally.
 * - mode "reveal": words rise when the closest [data-reveal] parent scrolls into view
 * - mode "load": words rise on page load (above-the-fold heroes), CSS only
 */
export const SplitText = ({ text, mode = 'reveal' }: { text?: string | null; mode?: 'reveal' | 'load' }) => {
  if (!text) return null
  const words = text.split(/\s+/).filter(Boolean)
  return (
    <span className={mode === 'load' ? 'split-load' : undefined}>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="split-word" style={{ ['--i' as string]: i }}>
              <span>{w}</span>
            </span>
            {i < words.length - 1 && ' '}
          </Fragment>
        ))}
    </span>
  )
}
