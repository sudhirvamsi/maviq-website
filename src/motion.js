import { useEffect } from 'react'

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Things marked data-reveal glide in the first time they are scrolled to. */
export function useReveal() {
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        e.target.classList.add('seen')
        seen.unobserve(e.target)
      }
    }, { rootMargin: '0px 0px -12% 0px' })
    document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el))
    return () => seen.disconnect()
  }, [])
}
