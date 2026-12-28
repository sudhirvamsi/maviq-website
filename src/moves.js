import { useEffect } from 'react'
import { still } from './motion.js'

const spin = (axis, d = 360) => [{ transform: `rotate${axis}(0)` }, { transform: `rotate${axis}(${d}deg)` }]
const steps = (...list) => list.map((transform) => ({ transform }))
/** Every service has a movement of its own, after what it does. */
const moves = {
  expenses: steps('none', 'rotateX(60deg) translateY(-4px)', 'rotateX(-20deg)', 'none'), // a wallet opens
  accounts: steps('translateY(-40px) scale(1.2)', 'translateY(0) scaleY(0.75)', 'none'),
  tracker: steps('translateX(-40px)', 'translateX(6px) skewX(-14deg)', 'none'),
  messages: steps('scale(0)', 'scale(1.25) rotate(-8deg)', 'rotate(6deg)', 'none'),
  payments: spin('X'),
  budgets: spin('Z'),
  savings: steps('none', 'translateY(-16px) rotateY(180deg)', 'translateY(0) rotateY(360deg)'),
  loans: steps('rotate(-14deg)', 'rotate(12deg)', 'rotate(-7deg)', 'none'),
  reports: steps('scaleY(0)', 'scaleY(1.3)', 'scaleY(0.9)', 'none'),
  notes: steps('rotateY(-90deg)', 'rotateY(24deg)', 'none'),
  shopping: steps('none', 'translateY(-14px) rotate(-10deg)', 'translateY(0) rotate(7deg)', 'none'),
  todo: steps('scale(1)', 'scale(0.7)', 'scale(1.3)', 'scale(1)'),
  birthdays: steps('none', 'translateY(-18px) scaleY(1.15)', 'scale(1.2, 0.75)', 'none'),
  medicine: steps('translate(-30px, 0) rotate(-540deg)', 'none'),
  walking: steps('translate(-22px, 0)', 'translate(-15px, -8px) rotate(-8deg)', 'translate(-8px, 0)', 'translate(-3px, -8px) rotate(8deg)', 'none'),
  water: steps('translateY(-44px) scale(0.6, 1.3)', 'translateY(6px) scale(1.35, 0.6)', 'scale(0.9, 1.15)', 'none'),
  weight: steps('none', 'translateY(7px) scaleY(0.82)', 'translateY(-3px)', 'none'),
  bmi: steps('none', 'translateY(-14px) rotateY(180deg) scale(1.1)', 'rotateY(360deg)'),
  health_notes: steps('scale(1)', 'scale(1.22)', 'scale(1)', 'scale(1.22)', 'scale(1)'), // a heartbeat
  emi: steps('perspective(160px) translateZ(-300px)', 'perspective(160px) translateZ(34px)', 'perspective(160px) translateZ(0)'),
  gst: steps('skewX(24deg)', 'skewX(-18deg)', 'skewX(8deg)', 'none'),
  interest: steps('translate(-14px, 16px) scale(0.5)', 'translate(4px, -8px) scale(1.15)', 'none'),
  discount: steps('rotate(0)', 'rotate(35deg)', 'rotate(-24deg)', 'rotate(12deg)', 'none'),
  percentage: spin('Z', -360),
  age: steps('scale(0.2) rotate(-90deg)', 'scale(1.2) rotate(10deg)', 'none'),
  date_difference: steps('translateX(-16px)', 'translateX(16px)', 'translateX(-6px)', 'none'),
}

/** They move when they come into view, and again under the pointer. */
export function useMoves() {
  useEffect(() => {
    if (still()) return
    const items = [...document.querySelectorAll('[data-move]')]
    const play = (li, delay = 0) => {
      const img = li.firstElementChild
      if (img.getAnimations().length) return
      img.animate(moves[li.dataset.move], { duration: 900, delay, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' })
    }
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return
      seen.unobserve(e.target)
      play(e.target, 350 + (items.indexOf(e.target) % 9) * 110)
    }), { rootMargin: '0px 0px -10% 0px' })
    const over = (e) => play(e.currentTarget)
    items.forEach((li) => { seen.observe(li); li.addEventListener('pointerenter', over) })
    return () => { seen.disconnect(); items.forEach((li) => li.removeEventListener('pointerenter', over)) }
  }, [])
}
